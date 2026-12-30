/**
 * Learning Companion — Host half (stage 3).
 *
 * Owns three small pieces of the native DSH integration:
 *   1. A local, versioned settings record in the host's storageDomain.
 *   2. A same-origin JSON endpoint that the client plugin uses to read/update it.
 *   3. A dynamic teaching-persona section in the native systemPrompt service.
 *   4. A native Skill (`teaching-companion`) registered only while teaching is on.
 *
 * No credentials, cookies, chat text, or external network calls are involved.
 */

import {
  buildTeachingPrompt,
  SUPPORTED_STYLES,
  TEACHING_SECTION_NAME,
  TEACHING_SECTION_ORDER,
} from './prompt.js'
import { loadTeachingSkill } from './skill.js'

const TABLE = 'settings'
const RECORD_KEY = 'global'
const API_PATH = '/learning-companion/api'
const MAX_BODY_BYTES = 16 * 1024
const STYLE_VALUES = new Set(SUPPORTED_STYLES)
const BOOLEAN_KEYS = ['teachingEnabled', 'visualizationEnabled', 'interactiveEnabled', 'javaVizEnabled']
const SETTING_KEYS = new Set([...BOOLEAN_KEYS, 'style'])
const TEACHING_RETIREMENT_NOTICE =
  '学习伴侣的教学指引已停用，请恢复你平时的对话方式。'

const DEFAULT_SETTINGS = Object.freeze({
  teachingEnabled: true,
  style: 'natural',
  visualizationEnabled: true,
  interactiveEnabled: true,
  javaVizEnabled: true,
})

/** Keep defaults/validation in one place so the table schema and HTTP layer agree. */
function normalizeSettings(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError('learning-companion: settings record must be an object')
  }
  const out = {
    teachingEnabled: DEFAULT_SETTINGS.teachingEnabled,
    style: DEFAULT_SETTINGS.style,
    visualizationEnabled: DEFAULT_SETTINGS.visualizationEnabled,
    interactiveEnabled: DEFAULT_SETTINGS.interactiveEnabled,
    javaVizEnabled: DEFAULT_SETTINGS.javaVizEnabled,
    updatedAt: 0,
  }
  for (const key of BOOLEAN_KEYS) {
    if (value[key] !== undefined) {
      if (typeof value[key] !== 'boolean') {
        throw new TypeError(`learning-companion: ${key} must be a boolean`)
      }
      out[key] = value[key]
    }
  }
  if (value.style !== undefined) {
    if (typeof value.style !== 'string' || !STYLE_VALUES.has(value.style)) {
      throw new TypeError('learning-companion: style must be natural, concise, or strict')
    }
    out.style = value.style
  }
  if (value.updatedAt !== undefined) {
    if (typeof value.updatedAt !== 'number' || !Number.isFinite(value.updatedAt) || value.updatedAt < 0) {
      throw new TypeError('learning-companion: updatedAt must be a non-negative finite number')
    }
    out.updatedAt = value.updatedAt
  }
  return out
}

const settingsValueSchema = { parse: normalizeSettings }

const storageSpec = {
  // Storage unit names are lowercase snake_case in the JSON backend.
  name: 'learning_companion',
  version: 1,
  tables: {
    settings: { valueSchema: settingsValueSchema },
  },
}

const failure = (status, code, cause) => {
  const error = new Error(code)
  error.status = status
  error.code = code
  if (cause !== undefined) error.cause = cause
  return error
}

const isPlainObject = (value) =>
  !!value && typeof value === 'object' && !Array.isArray(value)

function sanitizePatch(raw) {
  if (!isPlainObject(raw)) throw failure(400, 'invalid-request')
  const patch = {}
  for (const key of Object.keys(raw)) {
    if (!SETTING_KEYS.has(key)) throw failure(400, 'invalid-request')
    if (key === 'style') {
      if (typeof raw.style !== 'string' || !STYLE_VALUES.has(raw.style)) {
        throw failure(400, 'invalid-request')
      }
      patch.style = raw.style
    } else {
      if (typeof raw[key] !== 'boolean') throw failure(400, 'invalid-request')
      patch[key] = raw[key]
    }
  }
  if (Object.keys(patch).length === 0) throw failure(400, 'invalid-request')
  return patch
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    let settled = false
    const chunks = []
    const finish = (error, value) => {
      if (settled) return
      settled = true
      if (error) reject(error)
      else resolve(value)
    }
    req.on('data', (chunk) => {
      if (settled) return
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        finish(failure(413, 'payload-too-large'))
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (settled) return
      try {
        const text = Buffer.concat(chunks).toString('utf8')
        finish(null, JSON.parse(text))
      } catch (error) {
        finish(failure(400, 'invalid-json', error))
      }
    })
    req.on('error', (error) => finish(failure(400, 'invalid-request', error)))
  })
}

export const inject = ['storageDomain', 'webServer', 'systemPrompt', 'skills']

export function apply(ctx) {
  let closed = false
  /** @type {any} */
  let domain = null
  /** @type {Promise<any> | null} */
  let openPromise = null
  /** @type {ReturnType<typeof normalizeSettings> | null} */
  let settings = null
  let writeChain = Promise.resolve()
  let storageErrorLogged = false
  let releaseTeachingSection = null
  let promptErrorLogged = false
  /** @type {ReturnType<typeof loadTeachingSkill> | null} */
  let teachingSkill = null
  let skillLoadErrorLogged = false
  let skillRegistrationErrorLogged = false
  let releaseTeachingSkill = null

  const tryLoadTeachingSkill = () => {
    if (teachingSkill) return teachingSkill
    try {
      teachingSkill = loadTeachingSkill()
      skillLoadErrorLogged = false
    } catch (error) {
      if (!skillLoadErrorLogged) {
        skillLoadErrorLogged = true
        ctx.logger?.warn?.(
          'learning-companion: teaching skill unavailable; core teaching prompt still applies',
          error,
        )
      }
    }
    return teachingSkill
  }

  const releaseSkillRegistration = () => {
    const release = releaseTeachingSkill
    releaseTeachingSkill = null
    if (typeof release !== 'function') return
    try {
      release()
    } catch (error) {
      if (!skillRegistrationErrorLogged) {
        skillRegistrationErrorLogged = true
        ctx.logger?.warn?.('learning-companion: teaching skill cleanup failed', error)
      }
    }
  }

  // Keep exactly one live section and one live Skill while teaching is on.
  // The section's text is evaluated by DSH at each prompt assembly and the
  // Skill registry is read afresh for each model step, so a style change is
  // effective on the next request without restarting or re-registering.
  const syncTeaching = () => {
    if (closed) return
    const shouldTeach = !!(settings && settings.teachingEnabled === true)
    if (shouldTeach) {
      if (!releaseTeachingSection) {
        try {
          releaseTeachingSection =
            ctx.systemPrompt.section({
              name: TEACHING_SECTION_NAME,
              order: TEACHING_SECTION_ORDER,
              interpolate: false,
              text: () => buildTeachingPrompt(settings),
              retirement: TEACHING_RETIREMENT_NOTICE,
            }) || (() => {})
        } catch (error) {
          releaseTeachingSection = null
          if (!promptErrorLogged) {
            promptErrorLogged = true
            ctx.logger?.warn?.('learning-companion: teaching prompt registration unavailable', error)
          }
        }
      }
      if (!releaseTeachingSkill) {
        const skill = tryLoadTeachingSkill()
        if (skill) {
          try {
            releaseTeachingSkill = ctx.skills.register(skill) || (() => {})
            skillRegistrationErrorLogged = false
          } catch (error) {
            releaseTeachingSkill = null
            if (!skillRegistrationErrorLogged) {
              skillRegistrationErrorLogged = true
              ctx.logger?.warn?.('learning-companion: teaching skill registration unavailable', error)
            }
          }
        }
      }
      return
    }

    // Release the prompt section first: its retirement notice tells the model
    // to resume its normal style on the next assembly. Then make the Skill
    // undiscoverable again.
    if (releaseTeachingSection) {
      const releaseSection = releaseTeachingSection
      releaseTeachingSection = null
      try {
        releaseSection()
      } catch (error) {
        if (!promptErrorLogged) {
          promptErrorLogged = true
          ctx.logger?.warn?.('learning-companion: teaching prompt cleanup failed', error)
        }
      }
    }
    releaseSkillRegistration()
  }

  const ensureDomain = () => {
    if (closed) return Promise.reject(failure(503, 'storage-unavailable'))
    if (domain) return Promise.resolve(domain)
    if (openPromise) return openPromise
    openPromise = ctx.storageDomain
      .open(storageSpec)
      .then((opened) => {
        if (closed) {
          try {
            opened.close()
          } catch {
            // The plugin is already unloading.
          }
          throw failure(503, 'storage-unavailable')
        }
        domain = opened
        return opened
      })
      .catch((error) => {
        openPromise = null
        throw error
      })
    return openPromise
  }

  const readSettings = async (activeDomain) => {
    const table = activeDomain.table(TABLE)
    let record = table.get(RECORD_KEY)
    if (record === undefined) {
      record = { ...DEFAULT_SETTINGS, updatedAt: 0 }
      await table.put(RECORD_KEY, record)
    }
    return normalizeSettings(record)
  }

  const withStorage = async (work) => {
    try {
      return await work()
    } catch (error) {
      if (error && error.status) throw error
      if (!storageErrorLogged) {
        storageErrorLogged = true
        ctx.logger?.error?.('learning-companion: local settings storage unavailable', error)
      }
      throw failure(503, 'storage-unavailable', error)
    }
  }

  const load = () => {
    // Queue the initial read with writes so a concurrent update can never be
    // overwritten by a slower first load.
    const result = enqueue(() =>
      withStorage(async () => {
        const activeDomain = await ensureDomain()
        if (!settings) settings = await readSettings(activeDomain)
        return settings
      }),
    )
    result.then(syncTeaching, () => {})
    return result
  }

  const enqueue = (work) => {
    const next = writeChain.then(work, work)
    writeChain = next.then(
      () => undefined,
      () => undefined,
    )
    return next
  }

  const update = (patch) =>
    enqueue(() =>
      withStorage(async () => {
        const activeDomain = await ensureDomain()
        const current = settings || (await readSettings(activeDomain))
        const next = normalizeSettings({ ...current, ...patch, updatedAt: Date.now() })
        await activeDomain.table(TABLE).put(RECORD_KEY, next)
        settings = next
        syncTeaching()
        return next
      }),
    )

  const reset = () =>
    enqueue(() =>
      withStorage(async () => {
        const activeDomain = await ensureDomain()
        const next = normalizeSettings({ ...DEFAULT_SETTINGS, updatedAt: Date.now() })
        await activeDomain.table(TABLE).put(RECORD_KEY, next)
        settings = next
        syncTeaching()
        return next
      }),
    )

  const sendJson = (res, status, body, extraHeaders) => {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    })
    res.end(JSON.stringify(body))
  }

  const route = ctx.webServer.register({
    kind: 'exact',
    path: API_PATH,
    handler: async (req, res) => {
      try {
        if (req.method === 'GET') {
          const current = await load()
          sendJson(res, 200, { ok: true, ready: true, settings: current })
          return
        }
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' }, { Allow: 'GET, POST' })
          return
        }
        const contentType = String(req.headers['content-type'] || '').toLowerCase()
        if (!contentType.includes('application/json')) {
          throw failure(415, 'unsupported-media-type')
        }
        const body = await readJsonBody(req)
        if (!isPlainObject(body)) throw failure(400, 'invalid-request')
        if (body.action === 'update') {
          const patch = sanitizePatch(body.patch)
          const next = await update(patch)
          sendJson(res, 200, { ok: true, settings: next })
          return
        }
        if (body.action === 'reset') {
          const next = await reset()
          sendJson(res, 200, { ok: true, settings: next })
          return
        }
        throw failure(400, 'invalid-request')
      } catch (error) {
        if (error && typeof error.status === 'number' && typeof error.code === 'string') {
          if (error.cause !== undefined) {
            ctx.logger?.error?.('learning-companion: settings request failed', error.cause)
          }
          sendJson(res, error.status, { ok: false, error: error.code })
          return
        }
        ctx.logger?.error?.('learning-companion: unexpected settings request error', error)
        sendJson(res, 500, { ok: false, error: 'internal-error' })
      }
    },
  })

  ctx.effect(() => {
    const releaseRoute = typeof route === 'function' ? route : route?.dispose
    return () => {
      closed = true
      if (typeof releaseRoute === 'function') {
        try {
          releaseRoute()
        } catch {
          // The route may already have been removed by the web service.
        }
      }
      const releaseSection = releaseTeachingSection
      releaseTeachingSection = null
      if (typeof releaseSection === 'function') {
        try {
          releaseSection()
        } catch {
          // DSH's own effect cleanup also removes the section.
        }
      }
      releaseSkillRegistration()
      teachingSkill = null
      const current = domain
      domain = null
      settings = null
      openPromise = null
      if (current) {
        try {
          current.close()
        } catch {
          // Already closed while unloading.
        }
      }
    }
  })

  // Warm both the store and the in-memory settings so the teaching section is
  // ready before the first model request, and the first UI request is immediate.
  // Failure is reported by the endpoint; a failed warm-up does not break
  // plugin activation.
  load().catch((error) => {
    if (!closed) ctx.logger?.warn?.('learning-companion: settings store not ready yet', error)
  })
}
