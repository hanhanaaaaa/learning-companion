import nodeAssert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

// Count every executed assertion so the printed total never drifts from reality.
let checks = 0
const assert = new Proxy(nodeAssert, {
  get(target, key) {
    const value = target[key]
    if (typeof value !== 'function') return value
    return (...args) => {
      checks += 1
      return value.apply(target, args)
    }
  },
  apply(target, thisArg, args) {
    checks += 1
    return target(...args)
  },
})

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
  parseMathViz,
  buildGaussianSteps,
  buildDeterminantSteps,
  vizDeterminant,
  compileFunctionExpression,
  buildFunctionPlot,
  vizFormatNumber,
  vizTicks,
  vizAxisInfo,
  vizDraftMatrix,
  vizParseDraftMatrix,
} = api

function assertFails(fn, pattern, label) {
  assert.throws(fn, pattern, label)
}

// Arrays from the vm sandbox have a different realm prototype, so compare their
// JSON form before using deepStrictEqual.
function eq(actual, expected, message) {
  assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected, message)
}

// --- normalized input and safety -------------------------------------------------

{
  const parsed = parseMathViz(JSON.stringify({
    kind: 'matrix',
    title: ' 一个矩阵 ',
    matrix: [[1, 2], [2, 4]],
    show: ['rank', 'det'],
  }))
  assert.equal(parsed.ok, true, 'valid matrix spec parses')
  assert.equal(parsed.value.title, '一个矩阵')
  assert.equal(parsed.value.editable, true)
  eq(parsed.value.show, ['rank', 'det'])

  assert.equal(parseMathViz('{not json').ok, false, 'broken JSON is reported, not thrown')
  assert.equal(parseMathViz('null').ok, false, 'null root is rejected')
  assert.equal(parseMathViz(JSON.stringify({ kind: 'matrix', matrix: [[1, 2], [2, 4]], show: ['det'] })).ok, true)
  assert.equal(parseMathViz(JSON.stringify({ kind: 'matrix', matrix: [[1, 2, 3], [2, 4, 6]], show: ['det'] })).ok, false, 'determinant requires a square matrix')
  assert.equal(parseMathViz(JSON.stringify({ kind: 'matrix', matrix: [[1, '2']] })).ok, false, 'strings are not accepted as numbers')
  assert.equal(parseMathViz(JSON.stringify({ kind: 'matrix', matrix: [[1, 2], [2, 4]], show: ['rank', 'nope'] })).ok, false, 'unknown show flags are rejected')
  assert.equal(parseMathViz(JSON.stringify({ kind: 'matrix', matrix: Array.from({ length: 7 }, () => [1]) })).ok, false, 'matrix row limit is enforced')
  assert.equal(parseMathViz(JSON.stringify({ kind: 'matrix', matrix: [[1]], title: 'x'.repeat(81) })).ok, false, 'title length is capped')
  assert.equal(parseMathViz(JSON.stringify({ kind: 'matrix', matrix: [[1]], editable: 'yes' })).ok, false, 'editable must be boolean')
  assert.equal(parseMathViz(JSON.stringify({ kind: 'matrix', matrix: [[1]], extra: 'ignored' })).ok, true, 'unknown fields are ignored')
  assert.equal(parseMathViz('x'.repeat(30001)).ok, false, 'oversized fence source is rejected')
}

{
  const vec = parseMathViz(JSON.stringify({ kind: 'vector', vectors: [{ components: [3, -2] }, { name: 'v', components: [0, 1] }] }))
  assert.equal(vec.ok, true)
  assert.equal(vec.value.vectors[0].name, 'v1')
  assert.equal(parseMathViz(JSON.stringify({ kind: 'vector', vectors: [{ components: [1, 2, 3] }] })).ok, false)
  assert.equal(parseMathViz(JSON.stringify({ kind: 'vector', vectors: [] })).ok, false)

  const tr = parseMathViz(JSON.stringify({ kind: 'transform', matrix: [[0, -1], [1, 0]] }))
  assert.equal(tr.ok, true)
  assert.equal(parseMathViz(JSON.stringify({ kind: 'transform', matrix: [[1, 0], [0, 1], [0, 0]] })).ok, false, 'transform needs exactly two rows')

  const det = parseMathViz(JSON.stringify({ kind: 'determinant', matrix: [[1, 2], [3, 4]] }))
  assert.equal(det.ok, true)
  assert.equal(parseMathViz(JSON.stringify({ kind: 'determinant', matrix: [[1, 2, 3]] })).ok, false)

  const derivation = parseMathViz(JSON.stringify({ kind: 'derivation', steps: [{ formula: 'a+b=b+a' }, { formula: 'a=b' }] }))
  assert.equal(derivation.ok, true)
  assert.equal(parseMathViz(JSON.stringify({ kind: 'derivation', steps: [] })).ok, false)
  assert.equal(parseMathViz(JSON.stringify({ kind: 'derivation', steps: [{ formula: '' }] })).ok, false)
  assert.equal(parseMathViz(JSON.stringify({ kind: 'derivation', steps: [{ formula: '<svg onload=alert(1)>' }] })).ok, true, 'formula text is treated as text, not markup')
}

// --- Gaussian elimination -------------------------------------------------------

{
  const g = buildGaussianSteps([[1, 2], [2, 4]], { target: 'echelon' })
  assert.equal(g.result.rankA, 1)
  eq(g.result.pivotColumns, [1])
  assert.equal(g.result.inconsistent, false)
  assert.equal(g.steps.length, 2)
  assert.equal(g.steps[0].operation, '')
  assert.equal(g.steps[1].operation, 'R2 ← R2 − 2R1')
  eq(g.steps[1].changedRows, [1])
  eq(g.steps[1].matrix, [[1, 2], [0, 0]])
  eq(g.steps[1].pivot, [0, 0])

  const swapped = buildGaussianSteps([[0, 1], [1, 0]], { target: 'echelon' })
  assert.equal(swapped.result.rankA, 2)
  assert.equal(swapped.steps[1].operation, 'R1 ↔ R2')
  eq(swapped.steps[1].changedRows, [0, 1])

  const rref = buildGaussianSteps([[2, 4]], { target: 'rref' })
  assert.equal(rref.steps[1].operation, 'R1 ← (1/2)R1')
  eq(rref.steps.at(-1).matrix, [[1, 2]])
  assert.equal(rref.result.rankA, 1)

  const noSolution = buildGaussianSteps([[1, 1, 2], [2, 2, 5]], { augmentedColumn: 2, target: 'echelon' })
  assert.equal(noSolution.result.rankA, 1)
  assert.equal(noSolution.result.rankAug, 2)
  assert.equal(noSolution.result.inconsistent, true)
  eq(noSolution.steps.at(-1).matrix, [[1, 1, 2], [0, 0, 1]])

  const infinite = buildGaussianSteps([[1, 2, 3]], { augmentedColumn: 2, target: 'echelon' })
  assert.equal(infinite.result.inconsistent, false)
  assert.equal(infinite.result.rankA, 1)
  assert.equal(infinite.result.rankAug, 1)
  assert.equal(infinite.result.freeVariables, 1)

  const unique = buildGaussianSteps([[1, 0, 2], [0, 1, 3]], { augmentedColumn: 2, target: 'echelon' })
  assert.equal(unique.result.inconsistent, false)
  assert.equal(unique.result.rankA, 2)
  assert.equal(unique.result.freeVariables, 0)

  const three = buildGaussianSteps([[2, 1, 1], [4, -6, 0], [-2, 7, 2]], { target: 'echelon' })
  assert.equal(three.result.rankA, 3)
  assert.equal(three.result.pivotColumns.length, 3)
  assert.ok(three.steps.length >= 4, 'three pivot elimination takes several visible steps')
  assert.equal(three.steps[0].operation, '')

  assertFails(() => buildGaussianSteps([[1, 2]], { augmentedColumn: 2 }), /augmentedColumn/, 'augmented column must leave at least one coefficient column')
  assertFails(() => buildGaussianSteps([[1, 2]], { augmentedColumn: 0 }), /augmentedColumn/, 'augmented column must have at least one coefficient column')
  assertFails(() => buildGaussianSteps([[1, 2]], { target: 'upper' }), /target/, 'unknown Gaussian target is rejected')

  for (const step of three.steps) {
    assert.ok(Array.isArray(step.matrix) && step.matrix.length === 3, 'each step carries a complete matrix')
    assert.ok(step.matrix.every((row) => row.length === 3), 'each step keeps the matrix width')
  }
}

// --- determinants ---------------------------------------------------------------

{
  const d2 = buildDeterminantSteps([[3, 8], [4, 6]])
  assert.equal(d2.value, -14)
  assert.equal(d2.steps.length, 3)
  assert.equal(d2.steps[0].kind, 'initial')
  assert.equal(d2.steps[1].kind, 'term')
  assert.equal(d2.steps[1].column, 0)
  assert.equal(d2.steps[1].sign, 1)
  assert.equal(d2.steps[1].term, 18)
  assert.equal(d2.steps[2].sign, -1)
  assert.equal(d2.steps[2].term, -32)
  assert.equal(d2.steps[2].partial, -14)
  eq(d2.steps[1].minor, [[6]])

  const d3 = buildDeterminantSteps([[1, 2, 3], [0, 4, 5], [1, 0, 6]])
  assert.equal(d3.value, 22)
  eq(d3.steps.slice(1).map((step) => step.term), [24, 10, -12])
  assert.equal(d3.steps.at(-1).partial, 22)

  const d1 = buildDeterminantSteps([[5]])
  assert.equal(d1.value, 5)
  assert.equal(d1.steps.length, 2)

  const dFloat = buildDeterminantSteps([[0.1, 0.2], [0.3, 0.4]])
  assert.equal(dFloat.value, -0.02)

  assert.equal(vizDeterminant([[1, 2, 3], [0, 4, 5], [1, 0, 6]]), 22)
  assertFails(() => buildDeterminantSteps([[1, 2, 3]]), /方阵|行/, 'determinant rejects non-square input')
  assertFails(() => buildDeterminantSteps(Array.from({ length: 5 }, () => Array(5).fill(0))), /1 到 4 行|行/, 'determinant order above four is rejected')
}

// --- safe function expressions --------------------------------------------------

{
  const f = compileFunctionExpression('x^2 - 2x + 1')
  assert.equal(f.ok, true)
  assert.equal(f.evaluate(3), 4)

  const trig = compileFunctionExpression('sin(pi/2) + cos(0)')
  assert.equal(trig.ok, true)
  assert.ok(Math.abs(trig.evaluate(0) - 2) < 1e-12)

  const exponential = compileFunctionExpression('e^x')
  assert.equal(exponential.ok, true)
  assert.ok(Math.abs(exponential.evaluate(1) - Math.E) < 1e-9)

  const logarithm = compileFunctionExpression('ln(e)')
  assert.equal(logarithm.ok, true)
  assert.ok(Math.abs(logarithm.evaluate(1) - 1) < 1e-12)

  const implicit = compileFunctionExpression('2(x+1)')
  assert.equal(implicit.ok, true)
  assert.equal(implicit.evaluate(2), 6)

  const unaryPower = compileFunctionExpression('-x^2')
  assert.equal(unaryPower.ok, true)
  assert.equal(unaryPower.evaluate(3), -9)

  for (const bad of ['', 'x^', 'sin x', 'foo(x)', 'x**2', '__proto__', 'process.exit(1)', 'x + <script>']) {
    const compiled = compileFunctionExpression(bad)
    assert.equal(compiled.ok, false, `unsafe or malformed expression is rejected: ${bad}`)
    assert.equal(typeof compiled.error, 'string')
  }

  const parserSource = String(compileFunctionExpression)
  assert.equal(/eval\s*\(|new Function/.test(parserSource), false, 'the function parser never evaluates source text')

  const plot = buildFunctionPlot(compileFunctionExpression('x^2'), [-2, 2], null)
  assert.equal(plot.ok, true)
  assert.equal(plot.segments.length, 1)
  assert.ok(plot.yMax > plot.yMin)
  assert.ok(plot.segments[0].every((point) => Number.isFinite(point.x) && Number.isFinite(point.y)))

  const reciprocal = buildFunctionPlot(compileFunctionExpression('1/x'), [-2, 2], [-4, 4])
  assert.equal(reciprocal.ok, true)
  assert.ok(reciprocal.segments.length >= 2, 'a pole splits the curve into separate path segments')

  const clipped = buildFunctionPlot(compileFunctionExpression('x^2'), [-1, 1], [10, 11])
  assert.equal(clipped.ok, true)
  assert.equal(clipped.segments.length, 0, 'out-of-range values are clipped away instead of producing invalid points')

  const noFinite = buildFunctionPlot(compileFunctionExpression('sqrt(x)'), [-4, -1], null)
  assert.equal(noFinite.ok, false, 'a domain with no real values is reported')
}

// --- formatting, ticks, drafts --------------------------------------------------

{
  assert.equal(vizFormatNumber(0), '0')
  assert.equal(vizFormatNumber(3), '3')
  assert.equal(vizFormatNumber(-3), '-3')
  assert.equal(vizFormatNumber(0.5), '1/2')
  assert.equal(vizFormatNumber(-2.5), '-5/2')
  assert.equal(vizFormatNumber(1 / 3), '1/3')
  assert.equal(vizFormatNumber(0.1), '1/10')
  assert.match(vizFormatNumber(1.41421356), /^1\.4142/)
  assert.equal(vizFormatNumber(Infinity), '—')

  eq(vizTicks(-2, 2, 4), [-2, -1, 0, 1, 2])
  const axis = vizAxisInfo(5)
  assert.ok(axis.limit >= 5)
  assert.ok(axis.ticks.includes(0))
  assert.ok(axis.ticks.length >= 3)

  eq(vizDraftMatrix([[1, 0.5], [-0, 2]]), [['1', '0.5'], ['0', '2']])
  assert.equal(vizParseDraftMatrix([['1', '0.5'], ['-2', '1e3']], 2, 2).ok, true)
  eq(vizParseDraftMatrix([['1', '0.5'], ['-2', '1e3']], 2, 2).value, [[1, 0.5], [-2, 1000]])
  assert.equal(vizParseDraftMatrix([['1', '1/2'], ['-2', '1e3']], 2, 2).ok, false, 'draft input requires plain decimals')
  assert.equal(vizParseDraftMatrix([['', '0'], ['0', '0']], 2, 2).ok, false)
}

// --- slot registration and export shape -----------------------------------------

{
  const registrations = []
  const effects = []
  let localeRegistered = false
  const ctx = {
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') effects.push(dispose)
      return () => {}
    },
    locale: {
      register(namespace, dictionaries) {
        localeRegistered = namespace === 'learningCompanion' && !!dictionaries.zh && !!dictionaries.en
        return () => {}
      },
    },
    slots: {
      inject(name, callback) {
        return callback()
      },
      register(meta, component) {
        registrations.push({ meta, component })
        return () => {}
      },
    },
  }
  client.apply(ctx)
  assert.equal(localeRegistered, true, 'the client still registers its locale namespace')
  assert.equal(registrations.length, 5, 'dock, mathviz fence, quiz fence, javaviz fence, and overlay are registered')
  const byName = Object.fromEntries(registrations.map((item) => [item.meta.name, item]))
  assert.match(byName['conversation.composer.dock'].meta.id, /learning/)
  const fences = registrations.filter((item) => item.meta.name === 'conversation.chat.markdown.fence')
  const fenceByKey = Object.fromEntries(fences.map((item) => [item.meta.key, item]))
  assert.deepEqual(Object.keys(fenceByKey).sort(), ['javaviz', 'mathviz', 'quiz'], 'all three fence languages register')
  assert.equal(fenceByKey.mathviz.meta.id, '@local/learning-companion/fence/mathviz')
  assert.equal(fenceByKey.mathviz.meta.locale, 'learningCompanion')
  assert.equal(typeof fenceByKey.mathviz.component, 'function')
  assert.equal(fenceByKey.quiz.meta.id, '@local/learning-companion/fence/quiz')
  assert.equal(fenceByKey.quiz.meta.locale, 'learningCompanion')
  assert.equal(typeof fenceByKey.quiz.component, 'function')
  assert.equal(byName['shell.overlay'].meta.id, 'learning-companion-settings')
  assert.equal(typeof fenceByKey.mathviz.component.propTypes, 'undefined', 'the layer does not rely on legacy propTypes')
  assert.equal(typeof fenceByKey.quiz.component.propTypes, 'undefined', 'the quiz layer does not rely on legacy propTypes')
  assert.equal(fenceByKey.javaviz.meta.id, '@local/learning-companion/fence/javaviz')
  assert.equal(fenceByKey.javaviz.meta.locale, 'learningCompanion')
  assert.equal(typeof fenceByKey.javaviz.component, 'function')
  assert.equal(typeof fenceByKey.javaviz.component.propTypes, 'undefined', 'the javaviz layer does not rely on legacy propTypes')
  assert.ok(effects.length >= 2, 'locale and controller effects are registered')
}

console.log('ok - mathviz specs parse through a strict allow-list')
console.log('ok - Gaussian elimination yields ordered, complete matrices and correct rank/inconsistency results')
console.log('ok - determinant expansion gives correct terms, partial sums and final values')
console.log('ok - function expressions are parsed without eval and plotted safely')
console.log('ok - number formatting, ticks and editable matrix drafts guard their inputs')
console.log('ok - client still registers dock, overlay, and all three fence layers')

console.log(`\n${checks}/${checks} passed`)
