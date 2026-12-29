import nodeAssert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

let checks = 0
const assert = Object.create(null)
for (const key of ['ok', 'equal', 'notEqual', 'deepEqual', 'throws', 'rejects']) {
  assert[key] = (...args) => {
    checks += 1
    return nodeAssert[key](...args)
  }
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = fs.readFileSync(path.join(root, 'client.js'), 'utf8')

let definition = null
const sandbox = {
  window: {
    __ModuleLoader__: {
      load(value) {
        definition = value
      },
    },
  },
  console,
  setTimeout,
  clearTimeout,
}
vm.createContext(sandbox)
vm.runInContext(source, sandbox, { filename: 'client.js' })

assert.equal(definition?.id, '@local/learning-companion', 'client registers the expected module id')
assert.equal(typeof definition.factory, 'function', 'client exposes a module factory')

class Component {
  constructor(props) {
    this.props = props || {}
  }
}

const ReactStub = {
  Component,
  createElement() {
    return null
  },
  useState(value) {
    return [typeof value === 'function' ? value() : value, () => {}]
  },
  useEffect() {},
  useMemo(factory) {
    return factory()
  },
  useRef(value) {
    return { current: value }
  },
  useId() {
    return 'test'
  },
}

const client = definition.factory((id) => {
  if (id === 'react') return ReactStub
  throw new Error(`unexpected client require: ${id}`)
})

const api = client.__test
assert.ok(api, 'client exposes engine test hooks')
const {
  parseQuiz,
  gradeQuizAnswer,
  normalizeBlankText,
  quizParseConstant,
  quizReferenceText,
  quizInputDisplay,
} = api
assert.equal(typeof parseQuiz, 'function', 'parseQuiz is exported for tests')
assert.equal(typeof gradeQuizAnswer, 'function', 'gradeQuizAnswer is exported for tests')

const ok = (value) => {
  const parsed = parseQuiz(JSON.stringify(value))
  assert.ok(parsed.ok, `valid spec accepted: ${parsed.ok ? '' : parsed.error.message}`)
  return parsed.value
}

const reject = (value, label) => {
  const raw = typeof value === 'string' ? value : JSON.stringify(value)
  const parsed = parseQuiz(raw)
  assert.ok(!parsed.ok, `invalid spec rejected: ${label}`)
}

// --- parseQuiz: kinds & happy paths ---

const singleSpec = ok({
  kind: 'single',
  title: '一元二次',
  question: 'x² - 5x + 6 = 0 的正整数根里较小的是？',
  options: ['2', '3', '5', '6'],
  answer: 0,
  explanation: '因式分解 (x-2)(x-3)=0，较小根是 2。',
  hint: '试试因式分解。',
})
assert.equal(singleSpec.kind, 'single')
assert.equal(singleSpec.answer, 0)
assert.equal(singleSpec.options.length, 4)

const boolSpec = ok({ kind: 'boolean', question: '0 是偶数。', answer: true, explanation: '0 能被 2 整除。' })
assert.equal(boolSpec.answer, true)

const blankSpec = ok({ kind: 'blank', question: '水的化学式是____。', answers: ['H2O', 'h₂o'], explanation: '两个氢一个氧。' })
assert.equal(blankSpec.answers.length, 2)

const calcSpec = ok({ kind: 'calc', question: '0.5 × 1.5 = ?', answer: '3/4', tolerance: 0.01, unit: '' })
assert.equal(calcSpec.answerValue, 0.75)
assert.equal(calcSpec.answerText, '3/4')

// kind defaults: optional fields collapse to empty values
const minimal = ok({ kind: 'boolean', question: '1+1=2。', answer: false })
assert.equal(minimal.title, '')
assert.equal(minimal.explanation, '')
assert.equal(minimal.hint, '')
assert.equal(minimal.note, '')

// --- parseQuiz: rejections ---

reject('not json at all', 'non-JSON text')
reject('{}', 'missing kind')
reject({ kind: 'essay', question: '论述一下', answer: '任意' }, 'unknown kind')
reject({ kind: 'single', question: '缺 options', answer: 0 }, 'single without options')
reject({ kind: 'single', question: 'q', options: ['只有一项'], answer: 0 }, 'single with 1 option')
reject({ kind: 'single', question: 'q', options: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], answer: 0 }, 'single with 7 options')
reject({ kind: 'single', question: 'q', options: ['a', 'b'], answer: 2 }, 'single answer out of range')
reject({ kind: 'single', question: 'q', options: ['a', 'b'], answer: 'a' }, 'single answer not an index')
reject({ kind: 'boolean', question: 'q', answer: 'yes' }, 'boolean answer not a real boolean')
reject({ kind: 'blank', question: 'q', answers: [] }, 'blank without answers')
reject({ kind: 'blank', question: 'q', answers: ['a', 'b', 'c', 'd', 'e', 'f'] }, 'blank with 6 answers')
reject({ kind: 'calc', question: 'q', answer: 'x + 1' }, 'calc answer with unknown variable')
reject({ kind: 'calc', question: 'q', answer: 'garbage(' }, 'calc answer unparseable')
reject({ kind: 'calc', question: 'q', answer: 'nan' }, 'calc answer NaN literal rejected')
reject({ kind: 'calc', question: 'q', answer: 5, tolerance: 2 }, 'tolerance above 1')
reject({ kind: 'calc', question: 'q', answer: 5, tolerance: -1 }, 'negative tolerance')
reject({ kind: 'boolean', question: '', answer: true }, 'empty question')
reject({ kind: 'boolean', question: 'q', answer: true, 泄露: '答案在聊天里' }, 'unknown field (no silent drop)')
reject({ kind: 'boolean', question: 'x'.repeat(601), answer: true }, 'question over 600')
reject({ kind: 'boolean', question: 'q', answer: true, explanation: 'x'.repeat(801) }, 'explanation over 800')
reject({ kind: 'boolean', question: 'q', answer: true, hint: 'x'.repeat(201) }, 'hint over 200')
reject({ kind: 'single', question: 'q', options: ['x'.repeat(161), 'b'], answer: 0 }, 'option over 160')
reject('["数组不是对象"]', 'top-level array')
reject('null', 'null json')
reject(`{"kind":"boolean","question":"${'q'.repeat(5000)}","answer":true}`, 'code over length cap')

// --- quizParseConstant ---

assert.equal(quizParseConstant('3/4'), 0.75)
assert.equal(quizParseConstant(' 2^10 '), 1024)
assert.equal(quizParseConstant('-0.5 + 1.25'), 0.75)
assert.equal(quizParseConstant('sin(pi/2)'), 1)
assert.equal(quizParseConstant('sqrt(4)'), 2)
assert.equal(quizParseConstant('e'), Math.E)
assert.throws(() => quizParseConstant('x'))
assert.throws(() => quizParseConstant('pi +'))
assert.throws(() => quizParseConstant(''))

// --- normalizeBlankText ---

assert.equal(normalizeBlankText('  Hello   World。 '), 'hello world')
assert.equal(normalizeBlankText('Ｈｅｌｌｏ'), 'hello') // fullwidth via NFKC
assert.equal(normalizeBlankText('北京 大学'), '北京 大学')
assert.equal(normalizeBlankText('水。'), '水')
assert.equal(normalizeBlankText('？abc！'), 'abc')

// --- gradeQuizAnswer ---

assert.equal(gradeQuizAnswer(singleSpec, 0), true)
assert.equal(gradeQuizAnswer(singleSpec, 2), false)
assert.equal(gradeQuizAnswer(singleSpec, '0'), null, 'string index is not a real selection')
assert.equal(gradeQuizAnswer(singleSpec, 9), null, 'out-of-range index is treated as unrecognised input')
assert.equal(gradeQuizAnswer(singleSpec, null), null)

assert.equal(gradeQuizAnswer(boolSpec, true), true)
assert.equal(gradeQuizAnswer(boolSpec, false), false)
assert.equal(gradeQuizAnswer(boolSpec, 'true'), null)

const blankGrade = ok({ kind: 'blank', question: 'q', answers: ['Hello World', '你好'] })
assert.equal(gradeQuizAnswer(blankGrade, 'hello   world。'), true)
assert.equal(gradeQuizAnswer(blankGrade, ' 你好'), true)
assert.equal(gradeQuizAnswer(blankGrade, 'helloworld'), false, 'missing space is a different normalized string')
assert.equal(gradeQuizAnswer(blankGrade, '   '), null)

const calcGrade = ok({ kind: 'calc', question: 'q', answer: '1/3', tolerance: 0.01 })
assert.equal(gradeQuizAnswer(calcGrade, '0.33'), true)
assert.equal(gradeQuizAnswer(calcGrade, '1/3'), true)
assert.equal(gradeQuizAnswer(calcGrade, '0.3'), false, 'off by 0.033 beyond tolerance')
assert.equal(gradeQuizAnswer(calcGrade, '(1)/(3)'), true, 'parenthesised expression')
assert.equal(gradeQuizAnswer(calcGrade, '0.33米'), null, 'unit text makes the expression unparseable, not wrong')
assert.equal(gradeQuizAnswer(calcGrade, 'abc'), null)

const zeroGrade = ok({ kind: 'calc', question: 'q', answer: 0, tolerance: 0.01 })
assert.equal(gradeQuizAnswer(zeroGrade, '0.005'), true, 'absolute tolerance around zero')
assert.equal(gradeQuizAnswer(zeroGrade, '0.1'), false)
const tightZero = ok({ kind: 'calc', question: 'q', answer: 0 })
assert.equal(gradeQuizAnswer(tightZero, '0.001'), false, 'default tolerance is tiny')

// --- reference text & display ---

assert.equal(quizReferenceText(singleSpec), 'A · 2')
assert.equal(quizReferenceText(boolSpec), '✓')
assert.equal(quizReferenceText(blankSpec), 'H2O / h₂o')
assert.equal(quizReferenceText(calcSpec), '3/4')
assert.equal(quizReferenceText(ok({ kind: 'calc', question: 'q', answer: 2.5, unit: '米' })), '5/2 米', 'numeric answers render like engine numbers (2.5 → 5/2)')
assert.equal(quizInputDisplay(singleSpec, 2), 'C')
assert.equal(quizInputDisplay(boolSpec, true), '✓')
assert.equal(quizInputDisplay(blankGrade, ' 你好 '), '你好')

console.log(`${checks}/${checks} passed`)
