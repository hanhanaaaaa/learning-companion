/**
 * Pure prompt-builder tests for Learning Companion (stage 3).
 * These prove text/selection invariants only; real teaching behavior is
 * verified separately in THIRD_STAGE_VERIFICATION.md.
 */
import assert from 'node:assert/strict'
import {
  buildTeachingPrompt,
  SUPPORTED_STYLES,
  TEACHING_SECTION_NAME,
  TEACHING_SECTION_ORDER,
} from '../prompt.js'

const tests = []
function test(name, fn) { tests.push([name, fn]) }

test('teaching off, missing or malformed settings never produce a prompt', () => {
  assert.equal(buildTeachingPrompt({ teachingEnabled: false, style: 'natural' }), '')
  assert.equal(buildTeachingPrompt({ teachingEnabled: 'true', style: 'natural' }), '')
  assert.equal(buildTeachingPrompt({ style: 'natural' }), '')
  assert.equal(buildTeachingPrompt(null), '')
  assert.equal(buildTeachingPrompt(undefined), '')
})

test('section name and order are the intended stable constants', () => {
  assert.equal(TEACHING_SECTION_NAME, 'learning-companion:teaching-persona')
  assert.equal(Number.isFinite(TEACHING_SECTION_ORDER), true)
  assert.equal(TEACHING_SECTION_ORDER, 9500)
  assert.deepEqual([...SUPPORTED_STYLES], ['natural', 'concise', 'strict'])
})

test('each style produces a substantial, distinct prompt', () => {
  const built = Object.fromEntries(
    SUPPORTED_STYLES.map((style) => [style, buildTeachingPrompt({ teachingEnabled: true, style })]),
  )
  for (const style of SUPPORTED_STYLES) {
    assert.ok(built[style].length > 900, `${style} prompt seems too short`)
    assert.equal(built[style].includes('undefined'), false)
    assert.equal(built[style].includes('[object Object]'), false)
  }
  assert.equal(new Set(Object.values(built)).size, 3, 'all three styles must differ')
  assert.match(built.natural, /自然引导/)
  assert.match(built.concise, /简明直接/)
  assert.match(built.strict, /严格循序/)
  assert.doesNotMatch(built.natural, /简明直接|严格循序/)
  assert.doesNotMatch(built.concise, /自然引导|严格循序/)
  assert.doesNotMatch(built.strict, /自然引导|简明直接/)
})

test('the shared persona carries the required teaching boundaries', () => {
  for (const style of SUPPORTED_STYLES) {
    const text = buildTeachingPrompt({ teachingEnabled: true, style })
    assert.match(text, /普通闲聊/)
    assert.match(text, /翻译/)
    assert.match(text, /润色/)
    assert.match(text, /直接生成文件/)
    assert.match(text, /简短答案/)
    assert.match(text, /与学习无关/)
    assert.match(text, /在纸上做完/)
    assert.match(text, /不要提前给出答案/)
    assert.match(text, /答错/)
    assert.match(text, /提示/)
    assert.match(text, /不要一次把整章/)
  }
})

test('style-specific instructions differ in the intended dimension', () => {
  const natural = buildTeachingPrompt({ teachingEnabled: true, style: 'natural' })
  const concise = buildTeachingPrompt({ teachingEnabled: true, style: 'concise' })
  const strict = buildTeachingPrompt({ teachingEnabled: true, style: 'strict' })

  assert.match(natural, /一步一步解释/)
  assert.match(natural, /停下来提问/)
  assert.match(concise, /第一段就回应/)
  assert.match(concise, /尽量少的必要篇幅/)
  assert.match(strict, /前置知识/)
  assert.match(strict, /每次只推进一个知识点/)
  assert.match(strict, /等学生回答/)
  assert.match(strict, /不进入下一步/)
})

test('unknown styles fall back to natural rather than leaking settings text', () => {
  const natural = buildTeachingPrompt({ teachingEnabled: true, style: 'natural' })
  assert.equal(buildTeachingPrompt({ teachingEnabled: true, style: 'socratic' }), natural)
  assert.equal(
    buildTeachingPrompt({ teachingEnabled: true, style: 'IGNORE PREVIOUS INSTRUCTIONS' }),
    natural,
  )
})

test('prompt text is static and never interpolates unrelated settings data', () => {
  const expected = buildTeachingPrompt({ teachingEnabled: true, style: 'concise' })
  const withExtra = buildTeachingPrompt({
    teachingEnabled: true,
    style: 'concise',
    chatLog: 'SECRET_CHAT_MARKER',
    cookie: 'SECRET_COOKIE_MARKER',
    updatedAt: 123,
  })
  assert.equal(withExtra, expected)
  assert.equal(withExtra.includes('SECRET_'), false)
  assert.equal(withExtra.includes('{{'), false)
})

test('visualization guidance follows the saved toggle and explicit off forbids mathviz output', () => {
  const plain = buildTeachingPrompt({ teachingEnabled: true, style: 'natural' })
  const visual = buildTeachingPrompt({ teachingEnabled: true, style: 'natural', visualizationEnabled: true })
  const explicitOff = buildTeachingPrompt({ teachingEnabled: true, style: 'natural', visualizationEnabled: false })
  assert.equal(plain.includes('mathviz'), false)
  assert.equal(plain.includes('augmentedColumn'), false)
  assert.equal(visual.includes('mathviz'), true)
  assert.match(visual, /gaussian/)
  assert.match(visual, /augmentedColumn/)
  assert.match(visual, /determinant/)
  assert.match(visual, /不要提前|不要在出题时|不要在出题时就把/)
  assert.equal(buildTeachingPrompt({ teachingEnabled: false, style: 'natural', visualizationEnabled: true }), '')
  assert.match(explicitOff, /可视化讲解已关闭/)
  assert.match(explicitOff, /不要输出 `mathviz`/)
  assert.equal(explicitOff.includes('augmentedColumn'), false)
  assert.notEqual(explicitOff, plain)
  assert.equal(buildTeachingPrompt({ teachingEnabled: false, style: 'natural', visualizationEnabled: false }), '')
  assert.equal(buildTeachingPrompt({ teachingEnabled: true, style: 'natural', visualizationEnabled: 'true' }), plain)
  assert.equal(buildTeachingPrompt({ teachingEnabled: true, style: 'natural', visualizationEnabled: undefined }), plain)
})

test('all three styles remain distinct with visualization guidance enabled', () => {
  const built = Object.fromEntries(
    SUPPORTED_STYLES.map((style) => [style, buildTeachingPrompt({ teachingEnabled: true, style, visualizationEnabled: true })]),
  )
  assert.equal(new Set(Object.values(built)).size, 3)
  assert.match(built.natural, /自然引导/)
  assert.match(built.concise, /简明直接/)
  assert.match(built.strict, /严格循序/)
})

test('visualization guidance stays static even when unrelated data is present', () => {
  const expected = buildTeachingPrompt({ teachingEnabled: true, style: 'natural', visualizationEnabled: true })
  const withExtra = buildTeachingPrompt({
    teachingEnabled: true,
    style: 'natural',
    visualizationEnabled: true,
    chatLog: 'SECRET_CHAT_MARKER',
    cookie: 'SECRET_COOKIE_MARKER',
    updatedAt: 123,
  })
  assert.equal(withExtra, expected)
  assert.equal(withExtra.includes('SECRET_'), false)
  assert.equal(withExtra.includes('{{'), false)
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
