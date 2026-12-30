/**
 * Skill artifact tests for Learning Companion (stage 3).
 * They prove the shipped Skill is valid and its local resources exist;
 * they do not replace real Harness discovery/loading tests.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import {
  loadTeachingSkill,
  parseSkillMarkdown,
  SKILL_DIRECTORY,
  SKILL_FILE,
  SKILL_NAME,
} from '../skill.js'
import { buildTeachingPrompt } from '../prompt.js'

const tests = []
function test(name, fn) { tests.push([name, fn]) }

test('the shipped SKILL.md loads through the native registration shape', () => {
  const skill = loadTeachingSkill()
  assert.equal(skill.name, SKILL_NAME)
  assert.equal(skill.name, 'teaching-companion')
  assert.ok(skill.description.length > 20)
  assert.ok(skill.description.length <= 500)
  assert.ok(skill.content.length > 1000)
  assert.equal(skill.invocation.modelInvocable, true)
  assert.equal(skill.invocation.userInvocable, true)
  assert.equal(skill.source, 'runtime')
  assert.equal(skill.resourceBase.kind, 'directory')
  assert.equal(skill.resourceBase.path, SKILL_DIRECTORY)
  assert.equal(existsSync(SKILL_FILE), true)
  assert.match(skill.content, /不公布答案|不提前泄露/)
  assert.match(skill.content, /纸上做完/)
  assert.match(skill.content, /答错/)
  assert.match(skill.content, /三种风格/)
  assert.match(skill.content, /可视化/)
})

test('every reference and example named in SKILL.md exists, is readable and non-trivial', () => {
  const skill = loadTeachingSkill()
  const links = [...skill.content.matchAll(/`((?:references|examples)\/[\w-]+\.md)`/g)].map((m) => m[1])
  const unique = [...new Set(links)].sort()
  assert.equal(unique.length, 9, `expected 6 references + 3 examples, got ${unique.join(', ')}`)
  for (const relative of unique) {
    const absolute = path.join(SKILL_DIRECTORY, relative)
    assert.ok(absolute.startsWith(SKILL_DIRECTORY + path.sep), `${relative} escapes the skill folder`)
    assert.equal(existsSync(absolute), true, `${relative} is missing`)
    const info = statSync(absolute)
    assert.equal(info.isFile(), true)
    const text = readFileSync(absolute, 'utf8')
    assert.ok(text.length > 300, `${relative} is unexpectedly short`)
    assert.doesNotMatch(text, /\bTODO\b|\bTBD\b|待补充/)
  }
  const expected = [
    'references/teaching-personality.md',
    'references/teaching-methodology.md',
    'references/interaction-rules.md',
    'references/error-correction.md',
    'references/visualization-guidelines.md',
    'references/quiz-guidelines.md',
    'examples/mathematics-example.md',
    'examples/programming-example.md',
    'examples/bad-vs-good-teaching.md',
  ]
  for (const relative of expected) assert.ok(unique.includes(relative), `SKILL.md must point to ${relative}`)
})

test('frontmatter parser accepts the shipped document and rejects invalid Skill documents', () => {
  const parsed = parseSkillMarkdown(readFileSync(SKILL_FILE, 'utf8'))
  assert.equal(parsed.name, 'teaching-companion')
  assert.ok(parsed.content.startsWith('# 教学伴侣'))
  assert.throws(() => parseSkillMarkdown('# no frontmatter'), /missing frontmatter/)
  assert.throws(
    () => parseSkillMarkdown('---\nname: not-teaching-companion\ndescription: x\n---\nbody'),
    /name must be/,
  )
  assert.throws(
    () => parseSkillMarkdown('---\nname: teaching-companion\ndescription: x\n---\n'),
    /no instructions body/,
  )
  assert.throws(
    () => parseSkillMarkdown('---\nname: teaching-companion\n---\nbody'),
    /missing description/,
  )
  assert.throws(
    () => parseSkillMarkdown(`---\nname: teaching-companion\ndescription: ${'x'.repeat(501)}\n---\nbody`),
    /<= 500/,
  )
  const quoted = parseSkillMarkdown('---\nname: teaching-companion\ndescription: "quoted"\n---\nbody')
  assert.equal(quoted.description, 'quoted')
})

test('a missing Skill folder fails clearly, while the core prompt still works', () => {
  const missing = path.join(SKILL_DIRECTORY, '__missing_skill_directory__')
  assert.throws(() => loadTeachingSkill(missing), /teaching skill directory not found/)
  const prompt = buildTeachingPrompt({ teachingEnabled: true, style: 'natural' })
  assert.match(prompt, /当前对话里还没有 `teaching-companion` 的完整技能内容/)
  assert.match(prompt, /技能暂时不可用时/)
  assert.match(prompt, /在纸上做完/)
})

test('SKILL.md describes the real mathviz surface and does not claim missing widgets', () => {
  const skill = loadTeachingSkill()
  assert.match(skill.content, /```mathviz/)
  for (const kind of ['matrix', 'gaussian', 'determinant', 'vector', 'transform', 'function', 'derivation']) {
    assert.match(skill.content, new RegExp(kind))
  }
  assert.match(skill.content, /没有 Mermaid 图形渲染/)
  assert.match(skill.content, /不提前泄露|不要提前|不要先放出/)
  assert.doesNotMatch(skill.content, /我刚刚为你生成了一个可交互的高斯消元动画/)
})

test('SKILL.md describes the real javaviz surface and stays honest about it', () => {
  const skill = loadTeachingSkill()
  assert.match(skill.content, /```javaviz/)
  for (const kind of ['walkthrough', 'trace', 'oop', 'dispatch', 'errors']) {
    assert.match(skill.content, new RegExp(kind))
  }
  assert.match(skill.content, /不是真实运行结果|不会编译或运行 Java/)
  assert.match(skill.content, /Java 可视化已关闭/)
  const guide = readFileSync(path.join(SKILL_DIRECTORY, 'references/visualization-guidelines.md'), 'utf8')
  assert.match(guide, /javaviz/)
  assert.doesNotMatch(guide, /还不提供 Java 执行动画/)
})

test('SKILL.md describes the real quiz surface and stays honest about practice cards', () => {
  const skill = loadTeachingSkill()
  assert.match(skill.content, /```quiz/)
  for (const kind of ['single', 'boolean', 'blank', 'calc']) {
    assert.match(skill.content, new RegExp(kind))
  }
  assert.match(skill.content, /references\/quiz-guidelines\.md/)
  // the card, not the prose, waits for the student: no answer echo outside the fence
  assert.match(skill.content, /正文里绝不复述|不要再把题目文字复述/)
  assert.doesNotMatch(skill.content, /没有互动练习卡/)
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
