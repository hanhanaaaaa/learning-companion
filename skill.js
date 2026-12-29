/**
 * Learning Companion — native Skill loader (stage 3).
 *
 * The skill is authored as an ordinary `SKILL.md` with YAML frontmatter, but
 * is published through DSH's official `ctx.skills.register()` runtime API.
 * No filesystem scanning or Harness-core changes are involved.
 */
import { readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const SKILL_NAME = 'teaching-companion'
export const SKILL_DIRECTORY = path.resolve(
  fileURLToPath(new URL('./teaching-companion/', import.meta.url)),
)
export const SKILL_FILE = path.join(SKILL_DIRECTORY, 'SKILL.md')

function unquote(value) {
  if (value.length >= 2) {
    const first = value[0]
    const last = value[value.length - 1]
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      return value.slice(1, -1)
    }
  }
  return value
}

/**
 * Minimal frontmatter reader for the two fields this plugin owns.
 * Unknown keys are ignored on purpose so ordinary authoring metadata can be
 * added to SKILL.md without changing code.
 *
 * @param {string} raw
 * @returns {{ name: string, description: string, content: string }}
 */
export function parseSkillMarkdown(raw) {
  if (typeof raw !== 'string') throw new TypeError('SKILL.md must be text')
  const text = raw.replace(/^\uFEFF/, '')
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/)
  if (!match) throw new Error('SKILL.md is missing frontmatter between --- markers')

  /** @type {Record<string, string>} */
  const fields = {}
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue
    const field = line.match(/^([A-Za-z0-9_-]+):[ \t]*(.*)$/)
    if (!field) continue
    fields[field[1]] = unquote(field[2].trim())
  }

  const name = fields.name || ''
  const description = fields.description || ''
  const content = text.slice(match[0].length).trim()
  if (name !== SKILL_NAME) {
    throw new Error(`SKILL.md name must be "${SKILL_NAME}", got "${name}"`)
  }
  if (!description) throw new Error('SKILL.md frontmatter is missing description')
  if (description.length > 500) throw new Error('SKILL.md description must be <= 500 characters')
  if (!content) throw new Error('SKILL.md has no instructions body')
  return { name, description, content }
}

/**
 * Read and validate the teaching skill. Throws with a readable message when
 * the skill folder is incomplete; the host plugin catches this and keeps the
 * rest of Learning Companion working without a skill registration.
 */
export function loadTeachingSkill(directory = SKILL_DIRECTORY) {
  const folder = path.resolve(directory)
  let info
  try {
    info = statSync(folder)
  } catch (error) {
    throw new Error(`teaching skill directory not found: ${folder}`, { cause: error })
  }
  if (!info.isDirectory()) {
    throw new Error(`teaching skill directory not found: ${folder}`)
  }
  const file = path.join(folder, 'SKILL.md')
  let raw
  try {
    raw = readFileSync(file, 'utf8')
  } catch (error) {
    throw new Error(`teaching skill file not readable: ${file}`, { cause: error })
  }
  const skill = parseSkillMarkdown(raw)
  return {
    name: SKILL_NAME,
    description: skill.description,
    content: skill.content,
    source: 'runtime',
    resourceBase: { kind: 'directory', path: folder },
    invocation: { modelInvocable: true, userInvocable: true },
    provider: 'learning-companion',
    metadata: { origin: 'learning-companion', stage: '3', version: '1' },
  }
}
