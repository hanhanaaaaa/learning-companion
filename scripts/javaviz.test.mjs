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
const { parseJavaviz, javaTokenize, JAVA_VIZ_LIMITS } = api
assert.equal(typeof parseJavaviz, 'function', 'parseJavaviz is exported for tests')
assert.equal(typeof javaTokenize, 'function', 'javaTokenize is exported for tests')
assert.ok(JAVA_VIZ_LIMITS && typeof JAVA_VIZ_LIMITS === 'object', 'JAVA_VIZ_LIMITS is exported for tests')

const ok = (value, label) => {
  const parsed = parseJavaviz(typeof value === 'string' ? value : JSON.stringify(value))
  assert.ok(parsed.ok, `valid javaviz accepted: ${label}${parsed.ok ? '' : ` (${parsed.error})`}`)
  return parsed.value
}

const reject = (value, label) => {
  const parsed = parseJavaviz(typeof value === 'string' ? value : JSON.stringify(value))
  assert.ok(!parsed.ok, `invalid javaviz rejected: ${label}`)
}

// ---------- javaTokenize ----------

const types = (src) => Array.from(javaTokenize(src).filter((tk) => tk.type !== 'ws' && tk.type !== 'nl').map((tk) => `${tk.type}:${tk.text}`))

assert.deepEqual(
  types('int x = 3;'),
  ['kw:int', 'id:x', 'punct:=', 'num:3', 'punct:;'],
  'keyword, identifier, operator and number lexing',
)
assert.deepEqual(
  types('final String s = "a\\"b";'),
  ['kw:final', 'type:String', 'id:s', 'punct:=', 'str:"a\\"b"', 'punct:;'],
  'string literal keeps escapes inside one token',
)
assert.deepEqual(
  types("'\\n'"),
  ["chr:'\\n'"],
  'char literal with escape',
)
assert.deepEqual(
  types('x // note\ny'),
  ['id:x', 'comment:// note', 'id:y'],
  'line comment kept as one token, next line lexed',
)
const blockTokens = javaTokenize('a /* one\ntwo */ b')
assert.ok(
  blockTokens.some((tk) => tk.type === 'comment' && tk.text.includes('\n')),
  'block comment spans lines as one token',
)
assert.deepEqual(
  types('@Override public void m() {}'),
  ['annot:@Override', 'kw:public', 'kw:void', 'id:m', 'punct:(', 'punct:)', 'punct:{', 'punct:}'],
  'annotation and braces',
)
assert.deepEqual(types('0xFF 1_000 3.5f 1e-3 2.0d'), ['num:0xFF', 'num:1_000', 'num:3.5f', 'num:1e-3', 'num:2.0d'], 'numeric literal variants')
assert.deepEqual(types('true false null'), ['lit:true', 'lit:false', 'lit:null'], 'literal keywords')
assert.deepEqual(types('a->b++'), ['id:a', 'punct:->', 'id:b', 'punct:++'], 'operators: -> and ++'),
assert.deepEqual(types('List<String> ls = new ArrayList<>();'), ['type:List', 'punct:<', 'type:String', 'punct:>', 'id:ls', 'punct:=', 'kw:new', 'type:ArrayList', 'punct:<', 'punct:>', 'punct:(', 'punct:)', 'punct:;'], 'generics vocabulary')
assert.deepEqual(Array.from(javaTokenize('')), [], 'empty source yields no tokens')
assert.ok(javaTokenize('？émojis ⚡').length >= 1, 'unknown characters degrade without throwing')

// ---------- walkthrough ----------

const walk = ok({
  kind: 'walkthrough',
  title: '逐行看构造器',
  code: 'public class Demo {\n  public static void main(String[] args) {\n    int n = 5;\n    System.out.println(n * 2);\n  }\n}',
  steps: [
    { lines: [3], say: '声明 int 变量 n 并赋初值 5。', vars: [{ name: 'n', value: '5' }] },
    { lines: [4], say: '先算 n * 2 = 10，再打印。' },
  ],
}, 'walkthrough happy path')
assert.equal(walk.steps[0].lines[0], 3)
assert.equal(walk.steps[0].vars[0].name, 'n')

reject({ kind: 'walkthrough', code: 'int a=1;', steps: [] }, 'walkthrough without steps')
reject({ kind: 'walkthrough', code: 'int a=1;', steps: [{ lines: [9], say: 'x' }] }, 'line number beyond file')
reject({ kind: 'walkthrough', code: 'int a=1;', steps: [{ lines: [], say: 'x' }] }, 'empty lines array')
reject({ kind: 'walkthrough', steps: [{ lines: [1], say: 'x' }] }, 'walkthrough missing code')
reject({ kind: 'walkthrough', code: 'int a=1;', steps: [{ lines: [1], say: 'x', extra: 1 }] }, 'unknown step field')
reject({ kind: 'walkthrough', code: 'int a=1;', steps: Array.from({ length: 25 }, () => ({ lines: [1], say: 'x' })) }, 'more than 24 steps')
reject({ kind: 'walkthrough', code: 'int a=1;', steps: [{ lines: [1], say: '长'.repeat(401) }] }, 'say over 400 chars')

// ---------- trace ----------

const trace = ok({
  kind: 'trace',
  code: 'int sum = 0;\nfor (int i = 1; i <= 3; i++) {\n  sum += i;\n}',
  steps: [
    { line: 1, vars: [{ name: 'sum', type: 'int', value: '0', changed: true }], stack: [{ method: 'main(String[])', line: 1 }] },
    { line: 3, vars: [{ name: 'sum', type: 'int', value: '1', changed: true }, { name: 'i', type: 'int', value: '1' }], say: '执行 sum += i', io: 'i=1' },
  ],
}, 'trace happy path')
assert.equal(trace.steps[1].vars[0].changed, true)
assert.equal(trace.steps[0].stack[0].method, 'main(String[])')

reject({ kind: 'trace', code: 'int a;', steps: [{ line: 2 }] }, 'trace line out of range')
reject({ kind: 'trace', code: 'int a;', steps: [{}] }, 'trace step without line')
reject({ kind: 'trace', code: 'int a;', steps: [{ line: 1, vars: Array.from({ length: 13 }, (_, i) => ({ name: `v${i}`, value: '0' })) }] }, 'trace vars over 12')
reject({ kind: 'trace', code: 'int a;', steps: [{ line: 1, stack: Array.from({ length: 9 }, () => ({ method: 'm' })) }] }, 'stack depth over 8')
reject({ kind: 'trace', code: 'int a;', steps: Array.from({ length: 41 }, () => ({ line: 1 })) }, 'trace steps over 40')
reject({ kind: 'trace', code: 'int a;', steps: [{ line: 1, vars: [{ name: 'a' }] }] }, 'var entry without value')

// ---------- oop ----------

const oop = ok({
  kind: 'oop',
  classes: [
    { name: 'Animal', methods: ['void speak()'], note: '超类' },
    { name: 'Dog', extends: 'Animal', fields: ['String name'], methods: ['void speak()'] },
    { name: 'Greeter', implements: ['Runnable'], methods: ['void greet()'] },
  ],
  objects: [
    { name: 'a', class: 'Animal', fields: [{ name: 'name', value: '"?"' }], refs: [{ to: 'b', label: 'partner' }] },
    { name: 'b', class: 'Dog', fields: [{ name: 'name', value: '"Rex"' }] },
  ],
}, 'oop happy path (forward ref allowed)')
assert.equal(oop.classes[1].extends, 'Animal')
assert.equal(oop.objects[0].refs[0].to, 'b')
assert.equal(oop.objects[0].cls, 'Animal')

reject({ kind: 'oop', classes: [{ name: 'A', extends: 'A' }], objects: [] }, 'class extends itself')
reject({ kind: 'oop', classes: [{ name: 'A' }], objects: [{ name: 'o', class: 'Ghost' }] }, 'object class not declared')
reject({ kind: 'oop', classes: [{ name: 'A' }, { name: 'A' }], objects: [] }, 'duplicate class name')
reject({ kind: 'oop', classes: [{ name: 'A' }], objects: [{ name: 'o', class: 'A', refs: [{ to: 'nobody' }] }] }, 'ref to unknown object')
reject({ kind: 'oop', classes: [], objects: [] }, 'oop without classes')
reject({ kind: 'oop', classes: Array.from({ length: 9 }, (_, i) => ({ name: `C${i}` })), objects: [] }, 'classes over 8')

// ---------- dispatch ----------

const dispatch = ok({
  kind: 'dispatch',
  code: 'Animal a = new Dog();\na.speak();',
  call: { expr: 'a.speak()', declaredType: 'Animal', method: 'speak()' },
  hierarchy: [
    { class: 'Dog', methods: ['void speak()'], overrides: true },
    { class: 'Animal', methods: ['void speak()'] },
    { class: 'Object', methods: [] },
  ],
  runtimeClass: 'Dog',
  resolution: [
    { class: 'Dog', outcome: 'overrides', note: '运行时类型自己重写了 speak()' },
    { class: 'Animal', outcome: 'inherited' },
    { class: 'Object', outcome: 'missing' },
  ],
  result: { executes: 'Dog.speak()', note: '打印 Woof' },
}, 'dispatch happy path')
assert.equal(dispatch.hierarchy[0].cls, 'Dog')
assert.equal(dispatch.resolution[0].outcome, 'overrides')

reject({ kind: 'dispatch', call: { expr: 'a.m()', declaredType: 'A', method: 'm()' }, hierarchy: [{ class: 'A' }], runtimeClass: 'B', resolution: [{ class: 'A', outcome: 'overrides' }] }, 'runtimeClass not in hierarchy')
reject({ kind: 'dispatch', call: { expr: 'a.m()', declaredType: 'A', method: 'm()' }, hierarchy: [{ class: 'A' }], runtimeClass: 'A', resolution: [{ class: 'A', outcome: 'guess' }] }, 'unknown outcome')
reject({ kind: 'dispatch', call: { expr: 'a.m()', declaredType: 'A', method: 'm()' }, hierarchy: [{ class: 'A' }], runtimeClass: 'A', resolution: [{ class: 'Ghost', outcome: 'overrides' }] }, 'resolution class outside hierarchy')
reject({ kind: 'dispatch', call: { expr: 'a.m()', declaredType: 'A' }, hierarchy: [{ class: 'A' }], runtimeClass: 'A', resolution: [] }, 'call without method / empty resolution')
reject({ kind: 'dispatch', call: { expr: 'a.m()', declaredType: 'A', method: 'm()' }, hierarchy: Array.from({ length: 7 }, (_, i) => ({ class: `C${i}` })), runtimeClass: 'C0', resolution: [{ class: 'C0', outcome: 'declared-here' }] }, 'hierarchy over 6')

// ---------- errors ----------

const errs = ok({
  kind: 'errors',
  code: 'public class B02 {\n  public static void main(String[] args) {\n    int x = "abc";\n    System.out.println(x);\n  }\n}',
  errors: [
    { line: 3, kind: 'compile', message: 'incompatible types: String cannot be converted to int', fix: '把初始值改成整数，例如 int x = 5;', explain: 'Java 是强类型语言，声明类型决定可存内容' },
    { line: 4, kind: 'logic', message: '想打印 y 但写成了 x', fix: '把 x 改成 y', col: 23 },
  ],
  runOutput: 'Error: Main method not found',
}, 'errors happy path')
assert.equal(errs.errors[0].errKind, 'compile')
assert.equal(errs.runOutput.startsWith('Error'), true)

reject({ kind: 'errors', code: 'int a;', errors: [{ line: 1, kind: 'typo', message: 'x' }] }, 'unknown error kind')
reject({ kind: 'errors', code: 'int a;', errors: [{ line: 5, kind: 'compile', message: 'x' }] }, 'error line beyond code')
reject({ kind: 'errors', code: 'int a;', errors: Array.from({ length: 7 }, () => ({ line: 1, kind: 'compile', message: 'x' })) }, 'errors over 6')
reject({ kind: 'errors', code: 'int a;', errors: [{ line: 1, kind: 'compile', message: '长'.repeat(201) }] }, 'message over 200 chars')
reject({ kind: 'errors', errors: [{ line: 1, kind: 'compile', message: 'x' }] }, 'errors card without code')

// ---------- envelope ----------

reject('not json at all', 'non-JSON body')
reject('', 'empty fence')
reject('   ', 'whitespace-only fence')
reject({ kind: 'histogram', code: 'int a;', bins: [] }, 'unknown kind')
reject('x'.repeat(JAVA_VIZ_LIMITS.fenceChars + 10), 'oversized fence')
reject([1, 2, 3], 'array as root')
reject(42, 'number as root')
reject({ kind: 'walkthrough', code: 'long'.repeat(2000), steps: [{ lines: [1], say: 'x' }] }, 'code over character cap')

const bigCode = Array.from({ length: 121 }, () => 'int a;').join('\n')
reject({ kind: 'walkthrough', code: bigCode, steps: [{ lines: [1], say: 'x' }] }, 'code over line cap')

console.log('ok - javaTokenize handles keywords, literals, comments, annotations, and odd input')
console.log('ok - walkthrough validates steps, line ranges, say length, and unknown fields')
console.log('ok - trace validates lines, var caps, stack depth, and step count')
console.log('ok - oop validates class/object existence, uniqueness, and ref targets')
console.log('ok - dispatch validates hierarchy membership, outcomes, and result shape')
console.log('ok - errors validates kinds, line ranges, lengths, and run output')
console.log('ok - javaviz fence envelope guards non-JSON, oversize, and unknown kinds')

console.log(`${checks}/${checks} passed`)
