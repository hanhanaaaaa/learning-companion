/**
 * Host-half smoke test for Learning Companion (stage 3).
 *
 * Uses small in-memory fakes for the three DSH services the host half needs.
 * It intentionally does NOT pretend to be an integration test: the real
 * install / reload / UI checks are recorded separately in the stage reports.
 */
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { apply, inject } from '../index.js'
import {
  TEACHING_SECTION_NAME,
  TEACHING_SECTION_ORDER,
} from '../prompt.js'

function plain(value) {
  return value === undefined ? undefined : structuredClone(value)
}

function createStorageHarness() {
  const disk = new Map()
  let openCount = 0
  let closeCount = 0
  let failOpen = false

  function open(spec) {
    if (failOpen) return Promise.reject(new Error('disk unavailable'))
    openCount += 1
    let closed = false
    let sequence = 0
    const domainKey = `${spec.name}@${spec.version}`
    if (!disk.has(domainKey)) disk.set(domainKey, new Map())
    const data = disk.get(domainKey)
    const queues = new Map()

    const table = (name) => {
      if (!(name in spec.tables)) throw new Error(`unknown table: ${name}`)
      return {
        get(key) {
          if (closed) throw new Error('domain closed')
          return plain(data.get(`${name}:${key}`))
        },
        put(key, value) {
          if (closed) return Promise.reject(new Error('domain closed'))
          const parsed = spec.tables[name].valueSchema.parse(value)
          const previous = queues.get(key) || Promise.resolve()
          const next = previous.then(() => {
            if (closed) throw new Error('domain closed')
            sequence += 1
            data.set(`${name}:${key}`, plain(parsed))
          })
          queues.set(key, next.catch(() => {}))
          return next
        },
      }
    }

    return Promise.resolve({
      table,
      close() {
        if (closed) return
        closed = true
        closeCount += 1
      },
    })
  }

  return {
    disk,
    open,
    get openCount() { return openCount },
    get closeCount() { return closeCount },
    setFailOpen(value) { failOpen = value },
  }
}

function createPromptHarness() {
  const active = new Map()
  const released = []
  let sequence = 0
  return {
    section(definition) {
      assert.equal(typeof definition.name, 'string')
      assert.ok(definition.name.length > 0)
      assert.ok(Number.isFinite(definition.order))
      const id = ++sequence
      const entry = { id, definition, disposed: false }
      active.set(id, entry)
      let done = false
      return () => {
        if (done) return
        done = true
        entry.disposed = true
        active.delete(id)
        released.push(entry)
      }
    },
    text() {
      const entry = [...active.values()][0]
      if (!entry) return undefined
      return typeof entry.definition.text === 'function' ? entry.definition.text() : entry.definition.text
    },
    get definition() {
      return [...active.values()][0]?.definition
    },
    get activeCount() { return active.size },
    get activeIds() { return [...active.keys()] },
    get lastReleased() { return released[released.length - 1] },
    get releasedCount() { return released.length },
  }
}

function createSkillsHarness() {
  /** @type {Map<string, { id: number, skill: any, disposed: boolean }>} */
  const active = new Map()
  const released = []
  let sequence = 0
  let fail = false
  return {
    register(skill) {
      if (fail) throw new Error('skills service unavailable')
      assert.equal(typeof skill.name, 'string')
      assert.match(skill.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      assert.equal(typeof skill.description, 'string')
      assert.ok(skill.description.length > 0)
      assert.ok(skill.description.length <= 500)
      assert.equal(typeof skill.content, 'string')
      assert.ok(skill.content.length > 0)
      assert.equal(active.has(skill.name), false, 'a skill must not be registered twice')
      const id = ++sequence
      const entry = { id, skill, disposed: false }
      active.set(skill.name, entry)
      let done = false
      return () => {
        if (done) return
        done = true
        entry.disposed = true
        active.delete(skill.name)
        released.push(entry)
      }
    },
    get activeCount() { return active.size },
    get names() { return [...active.keys()] },
    get current() { return [...active.values()][0]?.skill },
    get registeredCount() { return sequence },
    get releasedCount() { return released.length },
    get lastReleased() { return released[released.length - 1] },
    setFail(value) { fail = value },
  }
}

function createHost(
  storage,
  log = [],
  prompt = createPromptHarness(),
  skills = createSkillsHarness(),
) {
  const routes = new Map()
  const effects = []
  let disposed = false
  let releaseCount = 0

  const ctx = {
    logger: {
      error: (...args) => log.push(['error', ...args]),
      warn: (...args) => log.push(['warn', ...args]),
    },
    storageDomain: { open: storage.open },
    systemPrompt: {
      section: (definition) => prompt.section(definition),
    },
    skills: {
      register: (skill) => skills.register(skill),
    },
    webServer: {
      register(route) {
        assert.equal(route.kind, 'exact')
        routes.set(route.path, route)
        return () => {
          releaseCount += 1
          routes.delete(route.path)
        }
      },
    },
    effect(fn) {
      const dispose = fn()
      effects.push(dispose)
      return dispose
    },
  }
  apply(ctx)
  return {
    routes,
    prompt,
    skills,
    async dispose() {
      if (disposed) return
      disposed = true
      for (const effect of effects.reverse()) if (typeof effect === 'function') effect()
    },
    get disposed() { return disposed },
    get releaseCount() { return releaseCount },
  }
}

function createRequest(method, { body, headers = {} } = {}) {
  const req = Readable.from(body === undefined ? [] : [Buffer.from(body, 'utf8')])
  req.method = method
  req.headers = { ...headers }
  return req
}

async function callRoute(route, method, { body, headers = {}, chunkedBody } = {}) {
  const res = {
    status: 0,
    headers: null,
    text: '',
    writeHead(status, responseHeaders) {
      this.status = status
      this.headers = responseHeaders
    },
    end(text) {
      this.text = text
    },
  }
  let req
  if (chunkedBody) {
    req = Readable.from(chunkedBody.map((chunk) => Buffer.from(chunk, 'utf8')))
    req.method = method
    req.headers = { ...headers }
  } else {
    req = createRequest(method, { body, headers })
  }
  await route.handler(req, res)
  let json = null
  try { json = JSON.parse(res.text) } catch {}
  return { ...res, json }
}

const tests = []
function test(name, fn) { tests.push([name, fn]) }

test('exports the required host services', () => {
  assert.deepEqual(inject, ['storageDomain', 'webServer', 'systemPrompt', 'skills'])
  assert.equal(typeof apply, 'function')
})

test('registers one exact same-origin API route and warms storage', async () => {
  const storage = createStorageHarness()
  const host = createHost(storage)
  assert.equal(host.routes.size, 1)
  assert.ok(host.routes.has('/learning-companion/api'))
  await new Promise((resolve) => setTimeout(resolve, 10))
  assert.equal(storage.openCount, 1)
  await host.dispose()
  assert.equal(host.releaseCount, 1)
  assert.equal(storage.closeCount, 1)
})

test('registers one teaching section on warm-up and exposes natural guidance', async () => {
  const storage = createStorageHarness()
  const prompt = createPromptHarness()
  const host = createHost(storage, [], prompt)
  await new Promise((resolve) => setTimeout(resolve, 15))
  assert.equal(prompt.activeCount, 1)
  assert.equal(prompt.activeIds.length, 1)
  assert.equal(host.prompt, prompt)
  assert.equal(prompt.lastReleased, undefined)
  assert.equal(prompt.definition.name, TEACHING_SECTION_NAME)
  assert.equal(prompt.definition.order, TEACHING_SECTION_ORDER)
  assert.equal(prompt.definition.interpolate, false)
  assert.equal(typeof prompt.definition.retirement, 'string')
  assert.ok(prompt.definition.retirement.trim().length > 0)
  const text = prompt.text()
  assert.equal(typeof text, 'string')
  assert.match(text, /学习伴侣/)
  assert.match(text, /自然引导/)
  assert.doesNotMatch(text, /严格循序/)
  assert.match(text, /在纸上做完/)
  assert.match(text, /不要提前给出答案/)
  await host.dispose()
  assert.equal(prompt.activeCount, 0)
  assert.equal(prompt.releasedCount, 1)
})

test('a style change updates the section text in place for the next assembly', async () => {
  const storage = createStorageHarness()
  const prompt = createPromptHarness()
  const host = createHost(storage, [], prompt)
  const route = host.routes.get('/learning-companion/api')
  await new Promise((resolve) => setTimeout(resolve, 15))

  const post = (patch) => callRoute(route, 'POST', {
    body: JSON.stringify({ action: 'update', patch }),
    headers: { 'content-type': 'application/json' },
  })

  const firstId = prompt.activeIds[0]
  const natural = prompt.text()
  assert.match(natural, /自然引导/)

  const conciseReply = await post({ style: 'concise' })
  assert.equal(conciseReply.status, 200)
  assert.equal(prompt.activeCount, 1, 'style changes must not create a second section')
  assert.deepEqual(prompt.activeIds, [firstId], 'style changes must not re-register')
  const concise = prompt.text()
  assert.match(concise, /简明直接/)
  assert.doesNotMatch(concise, /自然引导/)
  assert.notEqual(concise, natural)

  await post({ style: 'strict' })
  assert.equal(prompt.activeCount, 1)
  assert.deepEqual(prompt.activeIds, [firstId])
  const strict = prompt.text()
  assert.match(strict, /严格循序/)
  assert.doesNotMatch(strict, /简明直接/)
  assert.notEqual(strict, concise)

  await host.dispose()
})

test('teaching off removes the registration and on re-registers with the current style', async () => {
  const storage = createStorageHarness()
  const prompt = createPromptHarness()
  const host = createHost(storage, [], prompt)
  const route = host.routes.get('/learning-companion/api')
  await new Promise((resolve) => setTimeout(resolve, 15))
  const post = (patch) => callRoute(route, 'POST', {
    body: JSON.stringify({ action: 'update', patch }),
    headers: { 'content-type': 'application/json' },
  })

  assert.equal(prompt.activeCount, 1)
  const firstId = prompt.activeIds[0]

  const off = await post({ teachingEnabled: false })
  assert.equal(off.status, 200)
  assert.equal(prompt.activeCount, 0)
  assert.equal(prompt.text(), undefined)
  assert.equal(prompt.releasedCount, 1)
  assert.equal(prompt.lastReleased.definition.name, TEACHING_SECTION_NAME)

  await post({ teachingEnabled: true, style: 'strict' })
  assert.equal(prompt.activeCount, 1)
  assert.equal(prompt.releasedCount, 1)
  assert.notDeepEqual(prompt.activeIds, [firstId])
  assert.match(prompt.text(), /严格循序/)

  await host.dispose()
  assert.equal(prompt.activeCount, 0)
  assert.equal(prompt.releasedCount, 2)
})

test('a warm restart uses persisted prompt preferences before any HTTP request', async () => {
  const storage = createStorageHarness()
  const firstPrompt = createPromptHarness()
  const first = createHost(storage, [], firstPrompt)
  const firstRoute = first.routes.get('/learning-companion/api')
  await callRoute(firstRoute, 'POST', {
    body: JSON.stringify({ action: 'update', patch: { style: 'strict' } }),
    headers: { 'content-type': 'application/json' },
  })
  await first.dispose()
  assert.equal(firstPrompt.activeCount, 0)

  const secondPrompt = createPromptHarness()
  const second = createHost(storage, [], secondPrompt)
  await new Promise((resolve) => setTimeout(resolve, 15))
  assert.equal(secondPrompt.activeCount, 1)
  assert.match(secondPrompt.text(), /严格循序/)
  await second.dispose()
  assert.equal(secondPrompt.activeCount, 0)

  const thirdStorage = createStorageHarness()
  const thirdPrompt = createPromptHarness()
  const third = createHost(thirdStorage, [], thirdPrompt)
  const thirdRoute = third.routes.get('/learning-companion/api')
  await callRoute(thirdRoute, 'POST', {
    body: JSON.stringify({ action: 'update', patch: { teachingEnabled: false } }),
    headers: { 'content-type': 'application/json' },
  })
  await third.dispose()
  assert.equal(thirdPrompt.activeCount, 0)

  const fourthPrompt = createPromptHarness()
  const fourth = createHost(thirdStorage, [], fourthPrompt)
  await new Promise((resolve) => setTimeout(resolve, 15))
  assert.equal(fourthPrompt.activeCount, 0, 'a persisted off state must not register a section')
  await fourth.dispose()
})

test('registers the native teaching-companion Skill only while teaching is on', async () => {
  const storage = createStorageHarness()
  const prompt = createPromptHarness()
  const skills = createSkillsHarness()
  const host = createHost(storage, [], prompt, skills)
  const route = host.routes.get('/learning-companion/api')
  const post = (patch) => callRoute(route, 'POST', {
    body: JSON.stringify({ action: 'update', patch }),
    headers: { 'content-type': 'application/json' },
  })
  await new Promise((resolve) => setTimeout(resolve, 15))

  assert.deepEqual(skills.names, ['teaching-companion'])
  const firstSkill = skills.current
  assert.equal(firstSkill.name, 'teaching-companion')
  assert.match(firstSkill.description, /教学模式/)
  assert.equal(firstSkill.provider, 'learning-companion')
  assert.equal(firstSkill.source, 'runtime')
  assert.equal(firstSkill.resourceBase.kind, 'directory')
  assert.ok(firstSkill.resourceBase.path.endsWith('teaching-companion'))
  assert.equal(firstSkill.invocation.modelInvocable, true)
  assert.equal(firstSkill.invocation.userInvocable, true)
  assert.ok(firstSkill.content.length > 1000)
  assert.match(firstSkill.content, /teaching-personality/)
  assert.match(firstSkill.content, /error-correction/)

  const concise = await post({ style: 'concise' })
  assert.equal(concise.status, 200)
  assert.equal(skills.activeCount, 1, 'a style change must not register a second Skill')
  assert.equal(skills.current, firstSkill, 'a style change must not re-register the Skill')
  assert.equal(skills.releasedCount, 0)
  assert.match(prompt.text(), /简明直接/)

  const off = await post({ teachingEnabled: false })
  assert.equal(off.status, 200)
  assert.equal(skills.activeCount, 0, 'teaching off must hide the Skill from discovery')
  assert.equal(prompt.activeCount, 0)
  assert.equal(skills.releasedCount, 1)
  assert.equal(skills.lastReleased.skill.name, 'teaching-companion')

  const onAgain = await post({ teachingEnabled: true, style: 'strict' })
  assert.equal(onAgain.status, 200)
  assert.equal(skills.activeCount, 1)
  assert.equal(skills.registeredCount, 2, 'turning teaching back on must register the Skill again')
  assert.equal(skills.releasedCount, 1)
  assert.match(prompt.text(), /严格循序/)

  await host.dispose()
  assert.equal(skills.activeCount, 0)
  assert.equal(prompt.activeCount, 0)
  assert.equal(skills.releasedCount, 2)
})

test('a Skill registration error does not block the prompt, HTTP or a later retry', async () => {
  const storage = createStorageHarness()
  const prompt = createPromptHarness()
  const skills = createSkillsHarness()
  const log = []
  skills.setFail(true)
  const host = createHost(storage, log, prompt, skills)
  const route = host.routes.get('/learning-companion/api')
  const post = (patch) => callRoute(route, 'POST', {
    body: JSON.stringify({ action: 'update', patch }),
    headers: { 'content-type': 'application/json' },
  })
  await new Promise((resolve) => setTimeout(resolve, 15))

  assert.equal(skills.activeCount, 0)
  assert.equal(prompt.activeCount, 1, 'core teaching prompt stays available')
  assert.match(prompt.text(), /在纸上做完/)
  assert.ok(
    log.some(([level, message]) => level === 'warn' && String(message).includes('teaching skill registration unavailable')),
  )
  assert.equal((await callRoute(route, 'GET')).status, 200)
  assert.equal((await post({ style: 'strict' })).status, 200)
  assert.equal(skills.activeCount, 0)

  skills.setFail(false)
  assert.equal((await post({ style: 'concise' })).status, 200)
  assert.equal(skills.activeCount, 1, 'a later settings sync retries the failed Skill registration')
  assert.match(prompt.text(), /简明直接/)

  await host.dispose()
  assert.equal(skills.activeCount, 0)
})

test('GET returns complete defaults and persists the first record', async () => {
  const storage = createStorageHarness()
  const host = createHost(storage)
  const route = host.routes.get('/learning-companion/api')
  const result = await callRoute(route, 'GET')
  assert.equal(result.status, 200)
  assert.equal(result.headers['Cache-Control'], 'no-store')
  assert.equal(result.headers['X-Content-Type-Options'], 'nosniff')
  assert.equal(result.json.ok, true)
  assert.deepEqual(result.json.settings, {
    teachingEnabled: true,
    style: 'natural',
    visualizationEnabled: true,
    interactiveEnabled: true,
    javaVizEnabled: true,
    updatedAt: 0,
  })
  const saved = storage.disk.get('learning_companion@1').get('settings:global')
  assert.equal(saved.teachingEnabled, true)
  assert.equal(saved.updatedAt, 0)
  await host.dispose()
})

test('POST update validates and persists, then GET reflects it', async () => {
  const storage = createStorageHarness()
  const host = createHost(storage)
  const route = host.routes.get('/learning-companion/api')
  const update = await callRoute(route, 'POST', {
    body: JSON.stringify({ action: 'update', patch: { teachingEnabled: false, style: 'strict' } }),
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
  assert.equal(update.status, 200)
  assert.equal(update.json.ok, true)
  assert.equal(update.json.settings.teachingEnabled, false)
  assert.equal(update.json.settings.style, 'strict')
  assert.equal(update.json.settings.visualizationEnabled, true)
  assert.equal(typeof update.json.settings.updatedAt, 'number')
  assert.ok(update.json.settings.updatedAt > 0)
  const get = await callRoute(route, 'GET')
  assert.deepEqual(get.json.settings, update.json.settings)
  await host.dispose()
})

test('parallel updates serialize instead of losing fields', async () => {
  const storage = createStorageHarness()
  const host = createHost(storage)
  const route = host.routes.get('/learning-companion/api')
  const post = (patch) => callRoute(route, 'POST', {
    body: JSON.stringify({ action: 'update', patch }),
    headers: { 'content-type': 'application/json' },
  })
  const [a, b] = await Promise.all([
    post({ teachingEnabled: false }),
    post({ interactiveEnabled: false }),
  ])
  assert.equal(a.status, 200)
  assert.equal(b.status, 200)
  const final = await callRoute(route, 'GET')
  assert.equal(final.json.settings.teachingEnabled, false)
  assert.equal(final.json.settings.interactiveEnabled, false)
  await host.dispose()
})

test('javaVizEnabled persists like the other booleans', async () => {
  const storage = createStorageHarness()
  const host = createHost(storage)
  const route = host.routes.get('/learning-companion/api')
  const off = await callRoute(route, 'POST', {
    body: JSON.stringify({ action: 'update', patch: { javaVizEnabled: false } }),
    headers: { 'content-type': 'application/json' },
  })
  assert.equal(off.status, 200)
  assert.equal(off.json.settings.javaVizEnabled, false)
  assert.equal(off.json.settings.interactiveEnabled, true)
  const get = await callRoute(route, 'GET')
  assert.equal(get.json.settings.javaVizEnabled, false)
  const bad = await callRoute(route, 'POST', {
    body: JSON.stringify({ action: 'update', patch: { javaVizEnabled: 'yes' } }),
    headers: { 'content-type': 'application/json' },
  })
  assert.equal(bad.status, 400)
  await host.dispose()
})

test('reset restores every preference', async () => {
  const storage = createStorageHarness()
  const host = createHost(storage)
  const route = host.routes.get('/learning-companion/api')
  await callRoute(route, 'POST', {
    body: JSON.stringify({ action: 'update', patch: { style: 'concise', visualizationEnabled: false } }),
    headers: { 'content-type': 'application/json' },
  })
  const reset = await callRoute(route, 'POST', {
    body: JSON.stringify({ action: 'reset' }),
    headers: { 'content-type': 'application/json' },
  })
  assert.equal(reset.status, 200)
  const { updatedAt, ...defaults } = reset.json.settings
  assert.deepEqual(defaults, {
    teachingEnabled: true,
    style: 'natural',
    visualizationEnabled: true,
    interactiveEnabled: true,
    javaVizEnabled: true,
  })
  assert.equal(typeof updatedAt, 'number')
  await host.dispose()
})

test('rejects unknown fields, bad styles, empty patches, bad JSON and wrong content type', async () => {
  const storage = createStorageHarness()
  const host = createHost(storage)
  const route = host.routes.get('/learning-companion/api')
  const before = (await callRoute(route, 'GET')).json.settings

  const invalidBodies = [
    [{ action: 'update', patch: { systemPrompt: 'hacked' } }, 'unknown field'],
    [{ action: 'update', patch: { style: 'socratic' } }, 'bad style'],
    [{ action: 'update', patch: { teachingEnabled: 'yes' } }, 'wrong boolean type'],
    [{ action: 'update', patch: {} }, 'empty patch'],
    [{ action: 'update' }, 'missing patch'],
    [{ action: 'delete-everything' }, 'unknown action'],
    [[], 'array body'],
    ['reset', 'string body'],
  ]
  for (const [body, label] of invalidBodies) {
    const result = await callRoute(route, 'POST', {
      body: JSON.stringify(body),
      headers: { 'content-type': 'application/json' },
    })
    assert.equal(result.status, 400, label)
    assert.equal(result.json.ok, false, label)
  }

  const malformed = await callRoute(route, 'POST', {
    body: '{not json',
    headers: { 'content-type': 'application/json' },
  })
  assert.equal(malformed.status, 400)
  assert.equal(malformed.json.error, 'invalid-json')

  const wrongType = await callRoute(route, 'POST', {
    body: JSON.stringify({ action: 'reset' }),
    headers: { 'content-type': 'text/plain' },
  })
  assert.equal(wrongType.status, 415)
  assert.equal(wrongType.json.error, 'unsupported-media-type')

  const put = await callRoute(route, 'PUT', { body: '{}' })
  assert.equal(put.status, 405)
  assert.equal(put.headers.Allow, 'GET, POST')

  const after = (await callRoute(route, 'GET')).json.settings
  assert.deepEqual(after, before, 'a rejected request must not change settings')
  await host.dispose()
})

test('caps request bodies at 16 KiB', async () => {
  const storage = createStorageHarness()
  const host = createHost(storage)
  const route = host.routes.get('/learning-companion/api')
  const huge = JSON.stringify({ action: 'update', patch: { style: 'concise' }, padding: 'x'.repeat(17000) })
  const result = await callRoute(route, 'POST', {
    body: huge,
    headers: { 'content-type': 'application/json' },
  })
  assert.equal(result.status, 413)
  assert.equal(result.json.error, 'payload-too-large')
  const current = (await callRoute(route, 'GET')).json.settings
  assert.equal(current.style, 'natural')
  await host.dispose()
})

test('state survives a host restart; cleanup releases route and domain', async () => {
  const storage = createStorageHarness()
  const first = createHost(storage)
  const route = first.routes.get('/learning-companion/api')
  await callRoute(route, 'POST', {
    body: JSON.stringify({ action: 'update', patch: { style: 'concise', visualizationEnabled: false } }),
    headers: { 'content-type': 'application/json' },
  })
  await first.dispose()
  assert.equal(first.routes.size, 0)
  assert.equal(storage.closeCount, 1)

  const second = createHost(storage)
  const nextRoute = second.routes.get('/learning-companion/api')
  const restored = await callRoute(nextRoute, 'GET')
  assert.equal(restored.status, 200)
  assert.equal(restored.json.settings.style, 'concise')
  assert.equal(restored.json.settings.visualizationEnabled, false)
  assert.equal(storage.openCount, 2)
  await second.dispose()
  assert.equal(storage.closeCount, 2)
})

test('reports storage failure without crashing activation, and recovers on retry', async () => {
  const storage = createStorageHarness()
  storage.setFailOpen(true)
  const log = []
  const host = createHost(storage, log)
  const route = host.routes.get('/learning-companion/api')
  await new Promise((resolve) => setTimeout(resolve, 10))
  const failed = await callRoute(route, 'GET')
  assert.equal(failed.status, 503)
  assert.equal(failed.json.error, 'storage-unavailable')
  assert.ok(log.some(([level]) => level === 'warn' || level === 'error'))

  storage.setFailOpen(false)
  const ok = await callRoute(route, 'GET')
  assert.equal(ok.status, 200)
  assert.equal(ok.json.settings.style, 'natural')
  await host.dispose()
})

test('a closed host refuses further work', async () => {
  const storage = createStorageHarness()
  const host = createHost(storage)
  const route = host.routes.get('/learning-companion/api')
  await host.dispose()
  const refused = await callRoute(route, 'GET')
  assert.equal(refused.status, 503)
  assert.equal(refused.json.error, 'storage-unavailable')
})

let failed = 0
for (const [name, fn] of tests) {
  try {
    await fn()
    process.stdout.write(`ok - ${name}\n`)
  } catch (error) {
    failed += 1
    process.stdout.write(`not ok - ${name}\n`)
    process.stdout.write(`${error && error.stack ? error.stack : error}\n`)
  }
}
process.stdout.write(`\n${tests.length - failed}/${tests.length} passed\n`)
if (failed > 0) process.exitCode = 1
