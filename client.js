/**
 * Learning Companion — Client half (stage 3).
 *
 * A quiet pill under the composer opens a compact, theme-aware settings dialog.
 * Everything here is a normal DSH Client contribution: no DOM mounting, no
 * document-level styling and no imports of Harness client internals.
 */
window.__ModuleLoader__.load({
  id: '@local/learning-companion',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const API = '/learning-companion/api'
    const REQUEST_TIMEOUT_MS = 8000

    const DEFAULTS = {
      teachingEnabled: true,
      style: 'natural',
      visualizationEnabled: true,
      interactiveEnabled: true,
      javaVizEnabled: true,
      updatedAt: 0,
    }
    const STYLES = [
      { key: 'natural', name: 'styleNatural', desc: 'styleNaturalDesc' },
      { key: 'concise', name: 'styleConcise', desc: 'styleConciseDesc' },
      { key: 'strict', name: 'styleStrict', desc: 'styleStrictDesc' },
    ]

    const zh = {
      brand: '学习伴侣',
      dockSettings: '打开学习伴侣设置',
      dockOn: '教学已开启',
      dockOff: '教学已关闭',
      dockLoading: '正在读取…',
      dockError: '设置不可用',
      dialogIntro: '把讲解的节奏、图示和练习调到适合你的样子。',
      close: '关闭设置',
      loading: '正在读取本地设置…',
      loadFailedTitle: '暂时读不到设置',
      loadFailedDesc: '本地存储还没有准备好。你的聊天不受影响，稍后再试一次。',
      retry: '重试',
      masterTitle: '教学模式',
      masterDesc: '让学习伴侣在对话里陪你理解知识，而不是直接甩出答案。',
      stateOn: '已开启',
      stateOff: '已关闭',
      stylesTitle: '讲解方式',
      stylesHint: '选择你更舒服的节奏',
      styleNatural: '自然引导',
      styleNaturalDesc: '先问清卡在哪里，再顺着你的理解讲。',
      styleConcise: '简明直接',
      styleConciseDesc: '少一些铺垫，先抓住关键结论和步骤。',
      styleStrict: '严格循序',
      styleStrictDesc: '一次只推进一个知识点，确认后再继续。',
      toolsTitle: '课堂工具',
      toolsHint: '可视化与互动练习均已接入对话',
      vizTitle: '可视化讲解',
      vizDesc: '在需要时用矩阵、图像和关系图把抽象知识展开。',
      practiceTitle: '互动练习',
      practiceDesc: '把知识点变成能作答、能订正的小练习。',
      laterNote: '教学模式、讲解方式、数学可视化、互动练习与 Java 可视化已接入对话，更改从下一次请求起生效。',
      localOnly: '仅保存在本机',
      saving: '正在保存…',
      saveFailed: '保存失败，请再试一次',
      reset: '恢复默认',
      done: '完成',
      vizInvalidTitle: '这个图示暂时无法显示',
      vizInvalidDesc: '图示数据格式不正确。可以查看源代码，或让 AI 按图示规范重新生成。',
      vizSource: '查看图示源代码',
      vizPrev: '上一步',
      vizNext: '下一步',
      vizReplay: '重播',
      vizPause: '暂停',
      vizStep: '步骤',
      vizReset: '恢复原值',
      vizOriginalMatrix: '原矩阵',
      vizRowOp: '行变换',
      vizKindMatrix: '矩阵',
      vizKindGaussian: '高斯消元',
      vizKindDeterminant: '行列式',
      vizKindVector: '向量与坐标系',
      vizKindTransform: '线性变换',
      vizKindFunction: '函数图像',
      vizKindDerivation: '推导过程',
      vizRank: '秩',
      vizDet: '行列式',
      vizAnalysis: '结果分析',
      vizPivotCols: '主元列',
      vizFreeVars: '自由变量个数',
      vizNoSolution: '方程组无解。',
      vizUniqueSolution: '方程组有唯一解。',
      vizInfiniteSolutions: '方程组有无穷多解。',
      vizMatrixRankLine: '矩阵的秩为',
      vizNoPivot: '没有主元列。',
      vizEditable: '可以直接修改数字；下方信息会随之更新。',
      vizCell: '矩阵元素',
      vizInvalidNumber: '请输入 1000000 以内的有效数字。',
      vizTerm: '项',
      vizMinor: '余子式',
      vizPartialSum: '部分和',
      vizTotal: '总和',
      vizDetHint: '按第一行展开：每一步给出正负号、元素、余子式与部分和。',
      vizVectorAria: '向量坐标图',
      vizTransformArea: '面积缩放',
      vizOriginalSquare: '原单位正方形',
      vizImageSquare: '变换后的图形',
      vizBasisE1: 'e₁ 的像',
      vizBasisE2: 'e₂ 的像',
      vizFunctionExpr: 'f(x) =',
      vizFunctionHint: '可直接修改表达式，图像会随之更新。',
      vizFunctionDomain: '定义域',
      vizFunctionError: '这个表达式暂时画不出来：',
      vizFunctionEmpty: '这个定义域内没有可绘制的点。',
      vizDerivationHint: '一次只展开一步；也可以重播整个过程。',
      quizKindSingle: '单选题',
      quizKindBoolean: '判断题',
      quizKindBlank: '填空题',
      quizKindCalc: '计算题',
      quizSubmit: '提交答案',
      quizRetry: '再试一次',
      quizShowHint: '看提示',
      quizShowReveal: '看参考答案与解析',
      quizCorrect: '回答正确',
      quizIncorrect: '回答错误',
      quizAttemptPrefix: '第',
      quizAttemptSuffix: '次作答',
      quizYourAnswer: '你的作答',
      quizReferenceAnswer: '参考答案',
      quizExplanation: '解析',
      quizHintLabel: '提示',
      quizBooleanTrue: '对',
      quizBooleanFalse: '错',
      quizInputPlaceholder: '输入答案',
      quizCalcHint: '可输入数字或算式，如 3/4、0.75、2^0.5。',
      quizMalformedInput: '无法识别这个作答，请再检查一下。',
      quizFooterNote: '把作答过程或疑问直接回复给老师，可获得针对错误步骤的讲解。',
      quizInvalidTitle: '这道题暂时无法显示',
      quizInvalidDesc: '题目数据格式不正确。可以查看源代码，或让 AI 按 quiz 规范重新出题。',
      quizSource: '查看题目源代码',
      javaVizTitle: 'Java 可视化',
      javaVizDesc: '讲解 Java 代码时展示逐行执行、调用栈、类与对象、多态分派和报错定位卡片。',
      javavizKindWalkthrough: '逐行讲解',
      javavizKindTrace: '执行轨迹',
      javavizKindOop: '类与对象',
      javavizKindDispatch: '多态分派',
      javavizKindErrors: '错误定位',
      javavizInvalidTitle: '这张卡片暂时无法显示',
      javavizInvalidDesc: 'Java 演示数据格式不正确。可以查看源代码，或让 AI 按 javaviz 规范重新生成。',
      javavizSource: '查看卡片源代码',
      javavizDemoNote: '演示数据：卡片不会运行代码，步骤来自老师的人工推演。',
      javavizCode: '代码',
      javavizVars: '变量',
      javavizStack: '调用栈',
      javavizOutput: '程序输出',
      javavizClasses: '类',
      javavizObjects: '对象',
      javavizFields: '字段',
      javavizMethods: '方法',
      javavizExtends: '继承自',
      javavizDeclared: '声明类型',
      javavizRuntime: '运行时类型',
      javavizSearchOrder: '从运行时类型往上查找',
      javavizHit: '命中',
      javavizExecutes: '实际执行',
      javavizErrCompile: '编译错误',
      javavizErrRuntime: '运行时错误',
      javavizErrLogic: '逻辑错误',
      javavizErrLine: '第',
      javavizErrLineSuffix: '行',
      javavizFix: '修复建议',
      javavizWhy: '原因',
      javavizRunOutput: '运行输出',
    }

    const en = {
      brand: 'Learning Companion',
      dockSettings: 'Open Learning Companion settings',
      dockOn: 'Teaching on',
      dockOff: 'Teaching off',
      dockLoading: 'Loading…',
      dockError: 'Settings unavailable',
      dialogIntro: 'Tune the pace, visuals, and practice to fit how you learn.',
      close: 'Close settings',
      loading: 'Loading local settings…',
      loadFailedTitle: 'Settings are not available yet',
      loadFailedDesc: 'Local storage is not ready. Your chats are unaffected—try again in a moment.',
      retry: 'Try again',
      masterTitle: 'Teaching mode',
      masterDesc: 'Let Learning Companion guide you through ideas instead of handing over answers.',
      stateOn: 'On',
      stateOff: 'Off',
      stylesTitle: 'Teaching style',
      stylesHint: 'Choose the pace that suits you',
      styleNatural: 'Guided',
      styleNaturalDesc: 'Find the sticking point first, then explain from where you are.',
      styleConcise: 'Concise',
      styleConciseDesc: 'Less warm-up; lead with the key idea and steps.',
      styleStrict: 'Step by step',
      styleStrictDesc: 'One idea at a time, moving on after a check.',
      toolsTitle: 'Classroom tools',
      toolsHint: 'Visual explanations and interactive practice are live',
      vizTitle: 'Visual explanations',
      vizDesc: 'Open up abstract ideas with matrices, graphs, and diagrams when they help.',
      practiceTitle: 'Interactive practice',
      practiceDesc: 'Turn ideas into exercises you can answer and correct.',
      laterNote: 'Teaching mode, style, math visuals, interactive practice, and Java visuals now shape replies, starting with your next request.',
      localOnly: 'Stored only on this computer',
      saving: 'Saving…',
      saveFailed: 'Couldn’t save. Please try again.',
      reset: 'Reset to defaults',
      done: 'Done',
      vizInvalidTitle: 'This visual cannot be shown yet',
      vizInvalidDesc: 'The visual data is not valid. You can inspect the source or ask the AI to regenerate it using the mathviz format.',
      vizSource: 'Show visual source',
      vizPrev: 'Previous',
      vizNext: 'Next',
      vizReplay: 'Replay',
      vizPause: 'Pause',
      vizStep: 'Step',
      vizReset: 'Reset values',
      vizOriginalMatrix: 'Original matrix',
      vizRowOp: 'Row operation',
      vizKindMatrix: 'Matrix',
      vizKindGaussian: 'Gaussian elimination',
      vizKindDeterminant: 'Determinant',
      vizKindVector: 'Vectors and coordinates',
      vizKindTransform: 'Linear transformation',
      vizKindFunction: 'Function graph',
      vizKindDerivation: 'Derivation',
      vizRank: 'Rank',
      vizDet: 'Determinant',
      vizAnalysis: 'Result',
      vizPivotCols: 'Pivot columns',
      vizFreeVars: 'Free variables',
      vizNoSolution: 'The system has no solution.',
      vizUniqueSolution: 'The system has a unique solution.',
      vizInfiniteSolutions: 'The system has infinitely many solutions.',
      vizMatrixRankLine: 'The matrix rank is',
      vizNoPivot: 'No pivot columns.',
      vizEditable: 'Edit the numbers; the information below updates with them.',
      vizCell: 'Matrix entry',
      vizInvalidNumber: 'Enter a valid number between -1000000 and 1000000.',
      vizTerm: 'Term',
      vizMinor: 'Minor',
      vizPartialSum: 'Partial sum',
      vizTotal: 'Total',
      vizDetHint: 'Expand along the first row: each step shows the sign, entry, minor, and partial sum.',
      vizVectorAria: 'Vector coordinate plot',
      vizTransformArea: 'Area scale',
      vizOriginalSquare: 'Original unit square',
      vizImageSquare: 'Transformed shape',
      vizBasisE1: 'Image of e₁',
      vizBasisE2: 'Image of e₂',
      vizFunctionExpr: 'f(x) =',
      vizFunctionHint: 'Edit the expression; the graph updates as you type.',
      vizFunctionDomain: 'Domain',
      vizFunctionError: 'This expression cannot be plotted yet:',
      vizFunctionEmpty: 'There are no plottable points in this domain.',
      vizDerivationHint: 'Reveal one step at a time, or replay the whole derivation.',
      quizKindSingle: 'Single choice',
      quizKindBoolean: 'True or false',
      quizKindBlank: 'Fill in the blank',
      quizKindCalc: 'Calculation',
      quizSubmit: 'Submit answer',
      quizRetry: 'Try again',
      quizShowHint: 'Show hint',
      quizShowReveal: 'Show answer & explanation',
      quizCorrect: 'Correct',
      quizIncorrect: 'Not quite',
      quizAttemptPrefix: 'Attempt ',
      quizAttemptSuffix: '',
      quizYourAnswer: 'Your answer',
      quizReferenceAnswer: 'Reference answer',
      quizExplanation: 'Explanation',
      quizHintLabel: 'Hint',
      quizBooleanTrue: 'True',
      quizBooleanFalse: 'False',
      quizInputPlaceholder: 'Type your answer',
      quizCalcHint: 'Numbers and expressions like 3/4, 0.75, 2^0.5 are accepted.',
      quizMalformedInput: 'That answer could not be read—please check it.',
      quizFooterNote: 'Reply in the chat about your steps and the teacher will address the exact mistake.',
      quizInvalidTitle: 'This exercise cannot be shown yet',
      quizInvalidDesc: 'The exercise data is not valid. You can inspect the source or ask the AI to regenerate it using the quiz format.',
      quizSource: 'Show exercise source',
      javaVizTitle: 'Java visuals',
      javaVizDesc: 'Step-through execution, call stack, classes & objects, dispatch, and error-finding cards when explaining Java code.',
      javavizKindWalkthrough: 'Line-by-line',
      javavizKindTrace: 'Execution trace',
      javavizKindOop: 'Classes & objects',
      javavizKindDispatch: 'Method dispatch',
      javavizKindErrors: 'Error finder',
      javavizInvalidTitle: 'This card cannot be shown yet',
      javavizInvalidDesc: 'The Java demo data is not valid. You can inspect the source or ask the AI to regenerate it using the javaviz format.',
      javavizSource: 'Show card source',
      javavizDemoNote: 'Demo data: this card never runs code — steps come from the teacher’s walkthrough.',
      javavizCode: 'Code',
      javavizVars: 'Variables',
      javavizStack: 'Call stack',
      javavizOutput: 'Program output',
      javavizClasses: 'Classes',
      javavizObjects: 'Objects',
      javavizFields: 'Fields',
      javavizMethods: 'Methods',
      javavizExtends: 'extends',
      javavizDeclared: 'Declared type',
      javavizRuntime: 'Runtime type',
      javavizSearchOrder: 'Lookup goes up from the runtime type',
      javavizHit: 'hit',
      javavizExecutes: 'Actually runs',
      javavizErrCompile: 'Compile error',
      javavizErrRuntime: 'Runtime error',
      javavizErrLogic: 'Logic error',
      javavizErrLine: 'Line ',
      javavizErrLineSuffix: '',
      javavizFix: 'Fix',
      javavizWhy: 'Why',
      javavizRunOutput: 'Run output',
    }

    const CSS = `
.lc-dock { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; padding: 5px 2px 0; }
.lc-dockButton { appearance: none; display: inline-flex; align-items: center; gap: 6px; max-width: 100%; min-height: 26px; padding: 3px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 82%, transparent); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer; transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease; }
.lc-dockButton:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l3); }
.lc-dockButton:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.lc-dockName { font-weight: 600; color: var(--dsw-alias-label-primary); white-space: nowrap; }
.lc-dockDivider { flex: none; width: 1px; height: 10px; background: var(--dsw-alias-border-l3); }
.lc-dockState { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lc-dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-label-tertiary); }
.lc-dot[data-state="on"] { background: var(--dsw-alias-state-success-primary); }
.lc-dot[data-state="off"] { background: var(--dsw-alias-label-tertiary); }
.lc-dot[data-state="loading"] { background: var(--dsw-alias-state-warn-primary); animation: lcPulse 1.2s ease-in-out infinite; }
.lc-dot[data-state="error"] { background: var(--dsw-alias-state-error-primary); }

.lc-scrim { box-sizing: border-box; position: fixed; inset: 0; z-index: 5000; display: flex; align-items: center; justify-content: center; padding: 24px; overflow-y: auto; pointer-events: auto; background: var(--dsw-alias-bg-mask-1); animation: lcFade 130ms ease-out; }
.lc-dialog, .lc-dialog * { box-sizing: border-box; }
.lc-dialog { width: min(468px, 100%); max-height: calc(100vh - 48px); overflow-y: auto; padding: 22px 22px 18px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 18px; background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); box-shadow: 0 22px 64px rgba(0, 0, 0, 0.24), 0 2px 8px rgba(0, 0, 0, 0.08); font: inherit; animation: lcRise 160ms ease-out; outline: none; }
.lc-header { display: flex; align-items: flex-start; gap: 12px; }
.lc-logo { flex: none; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 12px; background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary-foreground); }
.lc-heading { flex: 1; min-width: 0; padding-top: 1px; }
.lc-title { margin: 0; font-size: 17px; line-height: 24px; font-weight: 650; letter-spacing: -0.01em; }
.lc-intro { margin: 4px 0 0; font-size: 12.5px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.lc-close { appearance: none; flex: none; display: grid; place-items: center; width: 30px; height: 30px; margin: -3px -6px 0 0; padding: 0; border: 0; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 20px; line-height: 1; cursor: pointer; }
.lc-close:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.lc-close:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.lc-body { display: flex; flex-direction: column; gap: 18px; margin-top: 20px; }
.lc-row { display: flex; align-items: flex-start; gap: 14px; padding: 13px 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 13px; background: var(--dsw-alias-bg-layer-1); }
.lc-rowCopy { flex: 1; min-width: 0; }
.lc-rowTitle { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin: 0; font-size: 13.5px; line-height: 1.4; font-weight: 600; color: var(--dsw-alias-label-primary); }
.lc-rowDesc { margin: 3px 0 0; font-size: 12px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.lc-badge { display: inline-flex; align-items: center; padding: 1px 7px; border-radius: 999px; font-size: 11px; line-height: 17px; font-weight: 500; color: var(--dsw-alias-label-secondary); background: color-mix(in srgb, var(--dsw-alias-label-secondary) 10%, transparent); }
.lc-badge[data-on="true"] { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); }

.lc-switch { appearance: none; position: relative; flex: 0 0 auto; width: 36px; height: 20px; margin-top: 1px; padding: 2px; border: 0; border-radius: 999px; background: var(--dsw-alias-border-l3); cursor: pointer; transition: background-color 140ms ease; }
.lc-switch[aria-checked="true"] { background: var(--dsw-alias-brand-primary); }
.lc-switch:disabled { cursor: default; opacity: 0.5; }
.lc-switch:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.lc-switchThumb { display: block; width: 16px; height: 16px; border-radius: 50%; background: var(--dsw-alias-switch-thumb); transition: transform 140ms ease; }
.lc-switch[aria-checked="true"] .lc-switchThumb { background: var(--dsw-alias-label-primary-foreground); transform: translateX(16px); }

.lc-sectionHead { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin: 0 0 8px; }
.lc-sectionTitle { margin: 0; font-size: 12px; line-height: 18px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.lc-sectionHint { font-size: 11.5px; line-height: 18px; color: var(--dsw-alias-label-secondary); text-align: right; }
.lc-styleList { display: flex; flex-direction: column; gap: 6px; }
.lc-styleCard { position: relative; display: flex; align-items: flex-start; gap: 10px; padding: 9px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 11px; background: transparent; cursor: pointer; transition: border-color 120ms ease, background-color 120ms ease; }
.lc-styleCard:hover { background: var(--dsw-alias-bg-layer-1); }
.lc-styleCard:has(input:checked) { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, transparent); }
.lc-styleCard:has(input:focus-visible) { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.lc-styleCard[data-disabled="true"] { cursor: default; opacity: 0.55; }
.lc-sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.lc-radio { flex: none; display: grid; place-items: center; width: 16px; height: 16px; margin-top: 1px; border: 1.5px solid var(--dsw-alias-border-l3); border-radius: 50%; background: var(--dsw-alias-bg-layer-1); transition: border-color 120ms ease; }
.lc-styleCard input:checked ~ .lc-radio { border-color: var(--dsw-alias-brand-primary); }
.lc-styleCard input:checked ~ .lc-radio::after { content: ''; width: 8px; height: 8px; border-radius: 50%; background: var(--dsw-alias-brand-primary); }
.lc-styleCopy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.lc-styleName { font-size: 13px; line-height: 18px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.lc-styleDesc { font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.lc-tools { display: flex; flex-direction: column; gap: 6px; }
.lc-note { display: flex; gap: 8px; margin: 0; padding: 10px 12px; border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 72%, transparent); font-size: 11.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.lc-noteMark { flex: none; color: var(--dsw-alias-label-tertiary); font-weight: 600; }
.lc-state { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 26px 16px 22px; text-align: center; }
.lc-stateTitle { margin: 0; font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.lc-stateDesc { max-width: 300px; margin: 0; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.lc-spinner { width: 18px; height: 18px; border: 2px solid var(--dsw-alias-border-l2); border-top-color: var(--dsw-alias-brand-primary); border-radius: 50%; animation: lcSpin 800ms linear infinite; }
.lc-footer { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--dsw-alias-border-l1); }
.lc-status { display: inline-flex; align-items: center; gap: 6px; margin-right: auto; font-size: 11.5px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.lc-statusMark { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-label-tertiary); }
.lc-status[data-state="ok"] .lc-statusMark { background: var(--dsw-alias-state-success-primary); }
.lc-status[data-state="saving"] .lc-statusMark { background: var(--dsw-alias-state-warn-primary); }
.lc-status[data-state="error"] { color: var(--dsw-alias-state-error-primary); }
.lc-status[data-state="error"] .lc-statusMark { background: var(--dsw-alias-state-error-primary); }
.lc-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; min-height: 28px; padding: 0 11px; border: 0; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer; transition: background-color 120ms ease, color 120ms ease; }
.lc-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.lc-btn:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.lc-btn:disabled { cursor: default; opacity: 0.45; }
.lc-btnPrimary { background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); font-weight: 500; }
.lc-btnPrimary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); color: var(--dsw-alias-label-primary-foreground); }

@keyframes lcFade { from { opacity: 0; } to { opacity: 1; } }
@keyframes lcRise { from { opacity: 0; transform: translateY(6px) scale(0.99); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes lcPulse { 0%, 100% { opacity: 0.45; } 50% { opacity: 1; } }
@keyframes lcSpin { to { transform: rotate(360deg); } }
@media (max-width: 560px) {
  .lc-scrim { align-items: flex-end; padding: 0; }
  .lc-dialog { width: 100%; max-height: 90vh; border-radius: 18px 18px 0 0; padding: 20px 18px 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .lc-scrim, .lc-dialog, .lc-dot, .lc-spinner { animation: none; }
  .lc-dockButton, .lc-switch, .lc-switchThumb, .lc-radio, .lc-btn, .lc-styleCard { transition: none; }
}
`

    const VIZ_CSS = `
.lc-viz { box-sizing: border-box; margin: 0; padding: 14px 16px 13px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13.5px; line-height: 1.6; overflow: hidden; }
.lc-viz, .lc-viz * { box-sizing: border-box; }
.lc-vizHead { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; margin: 0 0 8px; }
.lc-vizBadge { flex: none; padding: 1px 7px; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 11%, transparent); color: var(--dsw-alias-state-business-primary); font-size: 11px; line-height: 18px; font-weight: 600; }
.lc-vizTitle { margin: 0; font-size: 13.5px; line-height: 1.45; font-weight: 650; color: var(--dsw-alias-label-primary); }
.lc-vizNote { margin: 0 0 10px; font-size: 12.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.lc-vizBody { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.lc-vizDesc { margin: 0; font-size: 12.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.lc-vizHint { margin: 0; font-size: 12px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.lc-vizInlineError { margin: 0; padding: 7px 9px; border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, transparent); color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 1.5; }

.lc-vizMatrixWrap { display: flex; align-items: stretch; justify-content: center; gap: 3px; max-width: 100%; overflow-x: auto; padding: 4px 2px; color: var(--dsw-alias-label-primary); }
.lc-vizBracket { flex: none; width: 8px; min-height: 26px; border-top: 2px solid currentColor; border-bottom: 2px solid currentColor; opacity: 0.8; }
.lc-vizBracketL { border-left: 2px solid currentColor; border-radius: 4px 0 0 4px; }
.lc-vizBracketR { border-right: 2px solid currentColor; border-radius: 0 4px 4px 0; }
  .lc-vizMatrix { border-collapse: separate; border-spacing: 3px 2px; margin: 0; font-variant-numeric: tabular-nums; font-family: var(--dsw-font-mono, ui-monospace, 'SFMono-Regular', Consolas, monospace); font-size: 13px; line-height: 1.5; }
.lc-vizMatrix td { padding: 1px 4px; text-align: center; vertical-align: middle; border-radius: 5px; }
.lc-vizMatrix td[data-active="true"] { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 11%, transparent); }
.lc-vizMatrix td[data-pivot="true"] { color: var(--dsw-alias-state-business-primary); font-weight: 700; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-state-business-primary) 50%, transparent); }
.lc-vizMatrixSep { padding: 0 1px !important; color: var(--dsw-alias-label-tertiary) !important; font-weight: 400 !important; box-shadow: none !important; }
.lc-vizMinorRow { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px 12px; }
.lc-vizCellInput { width: 4.2em; min-width: 38px; padding: 2px 4px; border: 1px solid transparent; border-radius: 5px; background: transparent; color: inherit; font: inherit; text-align: center; text-transform: none !important; outline: none; }
.lc-vizCellInput:hover { border-color: var(--dsw-alias-border-l2); }
.lc-vizCellInput:focus { border-color: var(--dsw-alias-state-business-primary); background: var(--dsw-alias-bg-layer-1); outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }

.lc-vizControls { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px; padding-top: 2px; }
.lc-vizBtn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-height: 28px; padding: 0 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer; transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease; }
.lc-vizBtn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l3); }
.lc-vizBtn:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.lc-vizBtn:disabled { cursor: default; opacity: 0.42; }
.lc-vizBtn.lc-vizBtnPrimary { background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); }
.lc-vizBtn.lc-vizBtnPrimary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); color: var(--dsw-alias-label-primary-foreground); border-color: transparent; }
.lc-vizStepLabel { min-width: 76px; text-align: center; font-size: 12px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.lc-vizResetRow { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }

.lc-vizOpRow { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; min-height: 28px; padding: 6px 9px; border-radius: 9px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 7%, transparent); }
.lc-vizOpTag { flex: none; font-size: 11px; font-weight: 600; color: var(--dsw-alias-label-secondary); }
.lc-vizOp { font-family: var(--dsw-font-mono, ui-monospace, 'SFMono-Regular', Consolas, monospace); font-size: 12.5px; line-height: 1.5; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.lc-vizAnalysis { padding-top: 9px; border-top: 1px solid var(--dsw-alias-border-l1); display: flex; flex-direction: column; gap: 5px; }
.lc-vizSubhead { margin: 0; font-size: 12px; line-height: 1.5; font-weight: 650; color: var(--dsw-alias-label-secondary); }
.lc-vizList { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 3px; }
.lc-vizList li { margin: 0; font-size: 12.5px; line-height: 1.55; color: var(--dsw-alias-label-primary); }
.lc-vizMetrics { display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: baseline; font-size: 12.5px; line-height: 1.55; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.lc-vizMetric b { color: var(--dsw-alias-label-primary); font-weight: 650; }
.lc-vizEquation { font-family: var(--dsw-font-mono, ui-monospace, 'SFMono-Regular', Consolas, monospace); font-size: 12.5px; line-height: 1.55; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.lc-vizTag { display: inline-block; margin-right: 6px; padding: 0 6px; border-radius: 5px; background: color-mix(in srgb, var(--dsw-alias-label-secondary) 10%, transparent); color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 18px; }

.lc-vizLegend { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 14px; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.lc-vizLegendItem { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
.lc-vizSwatch { flex: none; display: inline-block; width: 11px; height: 11px; border-radius: 3px; background: currentColor; }
.lc-vizSwatchLine { height: 0; width: 15px; border-top: 2px dashed currentColor; background: transparent; border-radius: 0; }
.lc-vizSwatchFill { opacity: 0.5; }
.lc-vizSeries1 { color: var(--dsw-alias-state-business-primary); }
.lc-vizSeries2 { color: var(--dsw-alias-state-success-primary); }
.lc-vizSeries3 { color: var(--dsw-alias-state-warn-primary); }
.lc-vizSeries4 { color: var(--dsw-alias-state-error-primary); }

.lc-vizSvg { display: block; width: 100%; max-width: 440px; height: auto; margin: 0 auto; overflow: visible; }
.lc-vizSvg text { font-family: inherit; }
.lc-vizGridLine { stroke: var(--dsw-alias-border-l1); stroke-width: 1; }
.lc-vizAxisLine { stroke: var(--dsw-alias-label-tertiary); stroke-width: 1.4; opacity: 0.8; }
.lc-vizAxisText { fill: var(--dsw-alias-label-tertiary); font-size: 10px; font-variant-numeric: tabular-nums; }
.lc-vizPlotFrame { fill: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 72%, transparent); stroke: var(--dsw-alias-border-l1); stroke-width: 1; }
.lc-vizPlotPath { fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.lc-vizDash { stroke-dasharray: 5 4; }
.lc-vizSquare { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linejoin: round; }
.lc-vizSquareImage { fill: currentColor; fill-opacity: 0.16; stroke-width: 2.2; }
.lc-vizVectorLine { stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; }
.lc-vizVectorHead { fill: currentColor; }
.lc-vizVectorLabel { fill: currentColor; font-size: 12px; font-weight: 600; }
.lc-vizOriginDot { fill: var(--dsw-alias-label-secondary); }

.lc-vizExprRow { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.lc-vizExprLabel { flex: none; font-family: var(--dsw-font-mono, ui-monospace, 'SFMono-Regular', Consolas, monospace); font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
.lc-vizExprInput { flex: 1; min-width: 150px; padding: 5px 8px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 7px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-mono, ui-monospace, 'SFMono-Regular', Consolas, monospace); font-size: 12.5px; line-height: 1.5; text-transform: none !important; outline: none; }
.lc-vizExprInput:focus { border-color: var(--dsw-alias-state-business-primary); outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.lc-vizExprInfo { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }

.lc-vizSteps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 7px; }
.lc-vizStepItem { margin: 0; padding: 8px 10px; border-left: 2px solid var(--dsw-alias-border-l3); background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 70%, transparent); border-radius: 0 8px 8px 0; }
.lc-vizStepNo { float: left; min-width: 20px; margin-right: 4px; font-size: 11px; line-height: 22px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.lc-vizStepFormula { margin: 0; font-family: var(--dsw-font-mono, ui-monospace, 'SFMono-Regular', Consolas, monospace); font-size: 12.5px; line-height: 1.65; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.lc-vizStepNote { margin: 3px 0 0 24px; font-size: 12px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }

.lc-vizBad { padding: 12px 14px; }
.lc-vizBadHead { display: flex; align-items: baseline; gap: 8px; }
.lc-vizBadTitle { margin: 0; font-size: 13px; line-height: 1.5; font-weight: 650; color: var(--dsw-alias-label-primary); }
.lc-vizBadDesc { margin: 4px 0 0; font-size: 12px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.lc-vizBadDetail { margin: 5px 0 0; font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-state-error-primary); overflow-wrap: anywhere; }
.lc-vizSource { margin: 8px 0 0; font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.lc-vizSource summary { cursor: pointer; }
.lc-vizSource pre { margin: 6px 0 0; padding: 8px; max-height: 180px; overflow: auto; border-radius: 7px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-mono, ui-monospace, 'SFMono-Regular', Consolas, monospace); font-size: 11.5px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }

.lc-quizQuestion { margin: 0; font-size: 13.5px; line-height: 1.75; color: var(--dsw-alias-label-primary); white-space: pre-wrap; overflow-wrap: anywhere; }
.lc-quizOptions { display: flex; flex-direction: column; gap: 6px; }
.lc-quizOption { position: relative; display: flex; align-items: flex-start; gap: 9px; padding: 8px 11px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: transparent; cursor: pointer; transition: border-color 120ms ease, background-color 120ms ease; }
.lc-quizOption:hover { background: var(--dsw-alias-bg-layer-1); }
.lc-quizOption:has(input:checked) { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, transparent); }
.lc-quizOption:has(input:focus-visible) { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.lc-quizOption[data-locked="true"] { cursor: default; }
.lc-quizOption[data-locked="true"]:hover { background: transparent; }
.lc-quizOption[data-reveal="correct"] { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 55%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, transparent); }
.lc-quizOption[data-reveal="wrong"] { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 55%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, transparent); }
.lc-quizLetter { flex: none; display: grid; place-items: center; width: 20px; height: 20px; margin-top: 1px; border: 1.5px solid var(--dsw-alias-border-l3); border-radius: 50%; font-size: 11.5px; font-weight: 650; color: var(--dsw-alias-label-secondary); transition: border-color 120ms ease, color 120ms ease; }
.lc-quizOption:has(input:checked) .lc-quizLetter { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
.lc-quizOptionText { min-width: 0; font-size: 13px; line-height: 1.6; color: var(--dsw-alias-label-primary); white-space: pre-wrap; overflow-wrap: anywhere; }
.lc-quizTFRow { display: flex; flex-wrap: wrap; gap: 8px; }
.lc-quizInputRow { display: flex; align-items: stretch; gap: 8px; flex-wrap: wrap; }
.lc-quizInput { flex: 1; min-width: 180px; padding: 6px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 1.55; text-transform: none !important; outline: none; }
.lc-quizInput:focus { border-color: var(--dsw-alias-state-business-primary); outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.lc-quizInput:disabled { opacity: 0.7; }
.lc-quizEcho { font-family: var(--dsw-font-mono, ui-monospace, 'SFMono-Regular', Consolas, monospace); font-size: 12.5px; line-height: 1.6; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.lc-quizResult { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px; padding: 8px 11px; border-radius: 10px; font-size: 13px; font-weight: 650; line-height: 1.6; }
.lc-quizResult[data-correct="true"] { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent); color: var(--dsw-alias-state-success-primary); }
.lc-quizResult[data-correct="false"] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, transparent); color: var(--dsw-alias-state-error-primary); }
.lc-quizResultMark { flex: none; display: grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: currentColor; color: var(--dsw-alias-label-primary-foreground); font-size: 11.5px; }
.lc-quizResultMeta { margin-left: auto; font-size: 11.5px; font-weight: 500; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.lc-quizReveal { display: flex; flex-direction: column; gap: 4px; padding: 9px 11px; border-left: 2px solid var(--dsw-alias-border-l3); border-radius: 0 9px 9px 0; background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 70%, transparent); }
.lc-quizReveal[data-tone="hint"] { border-left-color: var(--dsw-alias-state-warn-primary); }
.lc-quizReveal[data-tone="answer"] { border-left-color: var(--dsw-alias-state-success-primary); }
.lc-quizRevealLabel { font-size: 11.5px; font-weight: 650; color: var(--dsw-alias-label-secondary); }
.lc-quizRevealBody { margin: 0; font-size: 12.5px; line-height: 1.65; color: var(--dsw-alias-label-primary); white-space: pre-wrap; overflow-wrap: anywhere; }
.lc-quizActions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.lc-quizFooter { margin: 0; font-size: 11.5px; line-height: 1.55; color: var(--dsw-alias-label-tertiary); }

.lc-jv { display: flex; flex-direction: column; gap: 10px; }
.lc-jvCode { border: 1px solid var(--dsw-alias-border-l1); border-radius: 11px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 66%, transparent); overflow-x: auto; padding: 4px 0; font-family: var(--dsw-font-mono, ui-monospace, 'SFMono-Regular', Consolas, monospace); font-size: 12px; line-height: 1.65; }
.lc-jvLine { display: flex; align-items: flex-start; min-width: max-content; padding: 1px 10px 1px 0; border-left: 3px solid transparent; }
.lc-jvLine[data-hl="true"] { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 9%, transparent); border-left-color: var(--dsw-alias-state-business-primary); }
.lc-jvLine[data-cur="true"] { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 13%, transparent); border-left-color: var(--dsw-alias-state-warn-primary); }
.lc-jvLine[data-err="true"] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, transparent); border-left-color: var(--dsw-alias-state-error-primary); }
.lc-jvLine[data-err="true"][data-ekind="runtime"] { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent); border-left-color: var(--dsw-alias-state-warn-primary); }
.lc-jvLine[data-err="true"][data-ekind="logic"] { background: color-mix(in srgb, var(--dsw-alias-label-tertiary) 12%, transparent); border-left-color: var(--dsw-alias-label-tertiary); }
.lc-jvGutter { flex: none; width: 36px; padding-right: 9px; text-align: right; color: var(--dsw-alias-label-tertiary); user-select: none; }
.lc-jvText { white-space: pre; color: var(--dsw-alias-label-primary); }
.lc-jv-kw { color: var(--dsw-alias-state-business-primary); }
.lc-jv-type { color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 80%, var(--dsw-alias-label-primary)); }
.lc-jv-lit { color: var(--dsw-alias-state-warn-primary); }
.lc-jv-num { color: var(--dsw-alias-state-warn-primary); }
.lc-jv-str { color: var(--dsw-alias-state-success-primary); }
.lc-jv-chr { color: var(--dsw-alias-state-success-primary); }
.lc-jv-comment { color: var(--dsw-alias-label-tertiary); font-style: italic; }
.lc-jv-annot { color: var(--dsw-alias-state-error-primary); }
.lc-jv-punct { color: var(--dsw-alias-label-secondary); }
.lc-jvSec { display: block; margin: 0 0 5px; font-size: 11px; font-weight: 600; letter-spacing: 0.02em; color: var(--dsw-alias-label-secondary); }
.lc-jvSayPanel { display: flex; flex-direction: column; gap: 7px; padding: 9px 11px; border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, transparent); border: 1px solid var(--dsw-alias-border-l1); }
.lc-jvSay { margin: 0; font-size: 12.5px; line-height: 1.65; color: var(--dsw-alias-label-primary); white-space: pre-wrap; overflow-wrap: anywhere; }
.lc-jvVars { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.lc-jvVar { display: inline-flex; align-items: baseline; gap: 5px; margin: 0; padding: 2px 8px; border-radius: 7px; font-size: 12px; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); }
.lc-jvVar[data-changed="true"] { border-color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent); }
.lc-jvVarName { font-weight: 600; color: var(--dsw-alias-label-primary); }
.lc-jvVarType { color: var(--dsw-alias-label-tertiary); font-size: 11px; }
.lc-jvVarValue { font-family: var(--dsw-font-mono, ui-monospace, 'SFMono-Regular', Consolas, monospace); font-size: 11.5px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.lc-jvGrid { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 10px; align-items: start; }
.lc-jvSide { display: flex; flex-direction: column; gap: 8px; }
.lc-jvStack { display: flex; flex-direction: column; gap: 4px; }
.lc-jvFrame { padding: 4px 9px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; font-family: var(--dsw-font-mono, ui-monospace, 'SFMono-Regular', Consolas, monospace); font-size: 11.5px; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); }
.lc-jvFrame[data-top="true"] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary); font-weight: 600; }
.lc-jvFrameLine { color: var(--dsw-alias-label-tertiary); }
.lc-jvIo { margin: 0; padding: 7px 10px; border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 80%, transparent); border: 1px solid var(--dsw-alias-border-l1); font-family: var(--dsw-font-mono, ui-monospace, 'SFMono-Regular', Consolas, monospace); font-size: 11.5px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--dsw-alias-label-primary); }
.lc-jvClass, .lc-jvObj { padding: 8px 11px; margin: 0 0 7px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); }
.lc-jvClassName, .lc-jvObjName { font-size: 12.5px; font-weight: 650; color: var(--dsw-alias-label-primary); }
.lc-jvObjType { margin-left: 6px; font-weight: 400; font-size: 11.5px; color: var(--dsw-alias-label-tertiary); }
.lc-jvClassMeta { margin-top: 2px; font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.lc-jvMembers { margin-top: 5px; display: flex; flex-direction: column; gap: 2px; }
.lc-jvMemberSec { font-size: 11px; font-weight: 600; color: var(--dsw-alias-label-secondary); margin-bottom: 1px; }
.lc-jvMember { font-family: var(--dsw-font-mono, ui-monospace, 'SFMono-Regular', Consolas, monospace); font-size: 11.5px; line-height: 1.55; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.lc-jvClassNote { margin-top: 4px; font-size: 11.5px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.lc-jvObjFields { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 5px; }
.lc-jvRefs { display: flex; flex-direction: column; gap: 2px; margin-top: 5px; }
.lc-jvRef { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.lc-jvCallRow { display: flex; flex-wrap: wrap; align-items: baseline; gap: 7px; }
.lc-jvCall { font-family: var(--dsw-font-mono, ui-monospace, 'SFMono-Regular', Consolas, monospace); font-size: 12px; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.lc-jvCallMeta { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.lc-jvChain { display: flex; flex-direction: column; gap: 4px; }
.lc-jvChainItem { position: relative; display: flex; align-items: baseline; flex-wrap: wrap; gap: 7px; padding: 5px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 9px; }
.lc-jvChainItem::before { content: '↑'; position: absolute; left: 10px; bottom: -12px; font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.lc-jvChainItem:last-child::before { display: none; }
.lc-jvChainItem[data-hit="true"] { border-color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, transparent); }
.lc-jvChainItem[data-outcome="missing"] { opacity: 0.72; }
.lc-jvChainClass { font-family: var(--dsw-font-mono, ui-monospace, 'SFMono-Regular', Consolas, monospace); font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.lc-jvChainMethods { font-size: 11.5px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.lc-jvChainOutcome { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.lc-jvChainNote { flex: 1 1 100%; font-size: 11.5px; color: var(--dsw-alias-label-tertiary); margin: 0; }
.lc-jvChainHitMark { margin-left: auto; color: var(--dsw-alias-state-success-primary); }
.lc-jvResult { display: flex; flex-direction: column; gap: 3px; }
.lc-jvErrList { display: flex; flex-direction: column; gap: 7px; }
.lc-jvErr { padding: 8px 11px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 72%, transparent); }
.lc-jvErr[data-ekind="compile"] { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 55%, transparent); }
.lc-jvErr[data-ekind="runtime"] { border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 55%, transparent); }
.lc-jvErrHead { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; }
.lc-jvErrKind { font-size: 11px; font-weight: 650; color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 14%, transparent); padding: 1px 7px; border-radius: 999px; }
.lc-jvErr[data-ekind="runtime"] .lc-jvErrKind { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 16%, transparent); }
.lc-jvErr[data-ekind="logic"] .lc-jvErrKind { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); }
.lc-jvErrLine { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.lc-jvErrMsg { margin: 5px 0 0; font-size: 12.5px; line-height: 1.6; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.lc-jvErrFix, .lc-jvErrWhy { margin: 4px 0 0; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.lc-jvErrLabel { font-weight: 600; margin-right: 6px; color: var(--dsw-alias-label-primary); }
.lc-jvRunOut { margin-top: 2px; }
.lc-jvDemo { margin: 2px 0 0; font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-label-tertiary); }

@media (prefers-reduced-motion: reduce) {
  .lc-vizBtn { transition: none; }
  .lc-quizOption, .lc-quizLetter { transition: none; }
}
`

    function normalizeSettings(raw) {
      const out = { ...DEFAULTS }
      if (!raw || typeof raw !== 'object') return out
      for (const key of ['teachingEnabled', 'visualizationEnabled', 'interactiveEnabled', 'javaVizEnabled']) {
        if (typeof raw[key] === 'boolean') out[key] = raw[key]
      }
      if (raw.style === 'natural' || raw.style === 'concise' || raw.style === 'strict') out.style = raw.style
      if (typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)) out.updatedAt = raw.updatedAt
      return out
    }

    function asError(error, fallback) {
      if (error && typeof error.code === 'string') return error
      const wrapped = new Error(fallback)
      wrapped.code = fallback
      return wrapped
    }

    async function request(method, body) {
      const abort = new AbortController()
      const timer = setTimeout(() => abort.abort(), REQUEST_TIMEOUT_MS)
      try {
        const response = await fetch(API, {
          method,
          credentials: 'same-origin',
          cache: 'no-store',
          headers: body === undefined
            ? { Accept: 'application/json' }
            : { Accept: 'application/json', 'Content-Type': 'application/json' },
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: abort.signal,
        })
        let payload = null
        try {
          payload = await response.json()
        } catch {
          payload = null
        }
        if (!response.ok || !payload || payload.ok !== true) {
          throw asError(payload && { code: payload.error }, 'request-failed')
        }
        return payload
      } catch (error) {
        if (error && error.name === 'AbortError') {
          const timedOut = new Error('timeout')
          timedOut.code = 'timeout'
          throw timedOut
        }
        throw asError(error, 'request-failed')
      } finally {
        clearTimeout(timer)
      }
    }

    function createController() {
      let state = {
        phase: 'loading',
        settings: null,
        saving: false,
        saveError: null,
        open: false,
        error: null,
      }
      let loadPromise = null
      let mutationSeq = 0
      let disposed = false
      const listeners = new Set()

      const emit = () => {
        for (const listener of [...listeners]) {
          try {
            listener()
          } catch {
            // A subscriber must never break the controller.
          }
        }
      }
      const setState = (patch) => {
        state = { ...state, ...patch }
        emit()
      }
      const subscribe = (listener) => {
        listeners.add(listener)
        return () => listeners.delete(listener)
      }
      const getSnapshot = () => state

      const load = () => {
        if (loadPromise) return loadPromise
        setState({ phase: 'loading', error: null })
        loadPromise = request('GET')
          .then((payload) => {
            if (disposed) return
            mutationSeq += 1
            setState({ phase: 'ready', settings: normalizeSettings(payload.settings), error: null })
          })
          .catch((error) => {
            if (disposed) return
            setState({ phase: 'error', error: error.code || 'request-failed' })
          })
          .finally(() => {
            loadPromise = null
          })
        return loadPromise
      }

      const sync = async () => {
        if (disposed || state.phase !== 'ready' || state.saving) return
        const seq = mutationSeq
        try {
          const payload = await request('GET')
          if (!disposed && !state.saving && seq === mutationSeq) {
            setState({ settings: normalizeSettings(payload.settings), error: null })
          }
        } catch {
          // Keep the already-loaded settings. A later open or retry can sync again.
        }
      }

      const openSettings = () => {
        if (disposed) return
        setState({ open: true, saveError: null })
        if (state.phase === 'error') load()
        else if (state.phase === 'ready') sync()
      }
      const closeSettings = () => {
        if (disposed) return
        setState({ open: false })
      }

      const update = async (patch) => {
        if (disposed || state.phase !== 'ready' || state.saving || !state.settings) return false
        mutationSeq += 1
        const previous = state.settings
        setState({ saving: true, saveError: null, settings: { ...previous, ...patch } })
        try {
          const payload = await request('POST', { action: 'update', patch })
          if (disposed) return true
          setState({ saving: false, saveError: null, settings: normalizeSettings(payload.settings) })
          return true
        } catch (error) {
          if (disposed) return false
          setState({ saving: false, saveError: error.code || 'save-failed', settings: previous })
          return false
        }
      }

      const reset = async () => {
        if (disposed || state.phase !== 'ready' || state.saving || !state.settings) return false
        mutationSeq += 1
        const previous = state.settings
        setState({ saving: true, saveError: null, settings: { ...DEFAULTS, updatedAt: Date.now() } })
        try {
          const payload = await request('POST', { action: 'reset' })
          if (disposed) return true
          setState({ saving: false, saveError: null, settings: normalizeSettings(payload.settings) })
          return true
        } catch (error) {
          if (disposed) return false
          setState({ saving: false, saveError: error.code || 'save-failed', settings: previous })
          return false
        }
      }

      const dispose = () => {
        disposed = true
        listeners.clear()
      }

      return { subscribe, getSnapshot, load, sync, openSettings, closeSettings, update, reset, dispose }
    }

    function useSnapshot(controller) {
      return React.useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot)
    }

    function BookIcon({ size = 14 }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          'aria-hidden': 'true',
          focusable: 'false',
          style: { display: 'block', flex: 'none' },
        },
        h('path', {
          d: 'M12 6.8C10.4 5.5 8.2 4.8 4.5 5v13.2c3.7-.2 5.9.5 7.5 1.9 1.6-1.4 3.8-2.1 7.5-1.9V5c-3.7-.2-5.9.5-7.5 1.8Z',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M12 6.8v13.3',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
        }),
        h('path', {
          d: 'M8 9.3c1 .1 1.8.3 2.4.6M8 12.2c1 .1 1.8.3 2.4.6',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          opacity: 0.55,
        }),
      )
    }

    function Styles() {
      return h('style', { 'data-learning-companion': 'styles' }, CSS + VIZ_CSS)
    }

    function Dock({ t, controller }) {
      const state = useSnapshot(controller)
      React.useEffect(() => {
        controller.load()
      }, [controller])
      const ready = state.phase === 'ready' && state.settings
      const on = ready && state.settings.teachingEnabled
      const detail = state.phase === 'loading'
        ? t('dockLoading')
        : state.phase === 'error'
          ? t('dockError')
          : on ? t('dockOn') : t('dockOff')
      const dotState = state.phase === 'loading' ? 'loading' : state.phase === 'error' ? 'error' : on ? 'on' : 'off'
      return h(
        React.Fragment,
        null,
        h(Styles),
        h(
          'div',
          { className: 'lc-dock' },
          h(
            'button',
            {
              type: 'button',
              className: 'lc-dockButton',
              'aria-label': `${t('dockSettings')} — ${t('brand')}, ${detail}`,
              title: t('dockSettings'),
              onClick: () => controller.openSettings(),
            },
            h(BookIcon, { size: 14 }),
            h('span', { className: 'lc-dockName' }, t('brand')),
            h('span', { className: 'lc-dockDivider', 'aria-hidden': 'true' }),
            h('span', { className: 'lc-dot', 'data-state': dotState, 'aria-hidden': 'true' }),
            h('span', { className: 'lc-dockState' }, detail),
          ),
        ),
      )
    }

    function SwitchRow({ t, labelId, descId, title, description, checked, disabled, onChange, badge, autofocus, variant }) {
      return h(
        'div',
        { className: variant === 'tool' ? 'lc-row lc-toolRow' : 'lc-row lc-masterRow' },
        h(
          'div',
          { className: 'lc-rowCopy' },
          h(
            'div',
            { className: 'lc-rowTitle' },
            h('span', { id: labelId }, title),
            badge === undefined ? null : h('span', { className: 'lc-badge', 'data-on': checked ? 'true' : 'false' }, badge),
          ),
          h('p', { className: 'lc-rowDesc', id: descId }, description),
        ),
        h(
          'button',
          {
            type: 'button',
            role: 'switch',
            className: 'lc-switch',
            'aria-checked': checked,
            'aria-labelledby': labelId,
            'aria-describedby': descId,
            disabled: disabled,
            'data-lc-autofocus': autofocus ? '' : undefined,
            onClick: () => onChange(!checked),
          },
          h('span', { className: 'lc-switchThumb', 'aria-hidden': 'true' }),
        ),
      )
    }

    function StylePicker({ t, value, disabled, onChange }) {
      return h(
        'div',
        null,
        h(
          'div',
          { className: 'lc-sectionHead' },
          h('h3', { className: 'lc-sectionTitle', id: 'lc-style-title' }, t('stylesTitle')),
          h('span', { className: 'lc-sectionHint' }, t('stylesHint')),
        ),
        h(
          'div',
          { className: 'lc-styleList', role: 'radiogroup', 'aria-labelledby': 'lc-style-title' },
          STYLES.map((item) =>
            h(
              'label',
              { key: item.key, className: 'lc-styleCard', 'data-disabled': disabled ? 'true' : 'false' },
              h('input', {
                type: 'radio',
                className: 'lc-sr',
                name: 'lc-teaching-style',
                value: item.key,
                checked: value === item.key,
                disabled: disabled,
                onChange: () => {
                  if (!disabled) onChange(item.key)
                },
              }),
              h('span', { className: 'lc-radio', 'aria-hidden': 'true' }),
              h(
                'span',
                { className: 'lc-styleCopy' },
                h('span', { className: 'lc-styleName' }, t(item.name)),
                h('span', { className: 'lc-styleDesc' }, t(item.desc)),
              ),
            ),
          ),
        ),
      )
    }

    function getFocusable(container) {
      if (!container) return []
      return [...container.querySelectorAll(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )].filter((node) => node.getAttribute('aria-hidden') !== 'true' && node.getClientRects().length > 0)
    }

    function Overlay({ t, controller }) {
      const state = useSnapshot(controller)
      const dialogRef = React.useRef(null)
      const previousFocusRef = React.useRef(null)
      const open = state.open

      React.useEffect(() => {
        controller.load()
      }, [controller])

      React.useEffect(() => {
        if (!open) return undefined
        previousFocusRef.current = document.activeElement
        const dialog = dialogRef.current
        const preferred = dialog?.querySelector('[data-lc-autofocus]')
        const target = preferred || getFocusable(dialog)[0] || dialog
        if (target) {
          try {
            target.focus({ preventScroll: true })
          } catch {
            // Focus is best-effort on unusual embedded surfaces.
          }
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            if (event.defaultPrevented) return
            event.preventDefault()
            event.stopPropagation()
            controller.closeSettings()
            return
          }
          if (event.key !== 'Tab' || !dialog) return
          const items = getFocusable(dialog)
          if (items.length === 0) {
            event.preventDefault()
            try {
              dialog.focus()
            } catch {
              // Ignore.
            }
            return
          }
          const first = items[0]
          const last = items[items.length - 1]
          const active = document.activeElement
          if (event.shiftKey) {
            if (active === first || !dialog.contains(active)) {
              event.preventDefault()
              last.focus()
            }
          } else if (active === last || !dialog.contains(active)) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('keydown', onKeyDown, true)
          const previous = previousFocusRef.current
          if (previous && typeof previous.focus === 'function') {
            try {
              previous.focus({ preventScroll: true })
            } catch {
              // The opener may have disappeared during the dialog lifetime.
            }
          }
        }
      }, [open, controller])

      if (!open) return h(Styles)

      const phase = state.phase
      const ready = phase === 'ready' && !!state.settings
      const settings = state.settings || DEFAULTS
      const saving = state.saving
      const disabled = saving || !ready
      const status = saving
        ? { text: t('saving'), kind: 'saving' }
        : state.saveError
          ? { text: t('saveFailed'), kind: 'error' }
          : { text: t('localOnly'), kind: 'ok' }

      const body = ready
        ? h(
            React.Fragment,
            null,
            h(
              'div',
              { className: 'lc-body' },
              h(SwitchRow, {
                t,
                labelId: 'lc-teaching-label',
                descId: 'lc-teaching-desc',
                title: t('masterTitle'),
                description: t('masterDesc'),
                checked: settings.teachingEnabled,
                disabled,
                badge: settings.teachingEnabled ? t('stateOn') : t('stateOff'),
                autofocus: true,
                variant: 'master',
                onChange: (next) => controller.update({ teachingEnabled: next }),
              }),
              h(StylePicker, {
                t,
                value: settings.style,
                disabled,
                onChange: (next) => controller.update({ style: next }),
              }),
              h(
                'div',
                null,
                h(
                  'div',
                  { className: 'lc-sectionHead' },
                  h('h3', { className: 'lc-sectionTitle' }, t('toolsTitle')),
                  h('span', { className: 'lc-sectionHint' }, t('toolsHint')),
                ),
                h(
                  'div',
                  { className: 'lc-tools' },
                  h(SwitchRow, {
                    t,
                    labelId: 'lc-viz-label',
                    descId: 'lc-viz-desc',
                    title: t('vizTitle'),
                    description: t('vizDesc'),
                    checked: settings.visualizationEnabled,
                    disabled,
                    variant: 'tool',
                    onChange: (next) => controller.update({ visualizationEnabled: next }),
                  }),
                  h(SwitchRow, {
                    t,
                    labelId: 'lc-practice-label',
                    descId: 'lc-practice-desc',
                    title: t('practiceTitle'),
                    description: t('practiceDesc'),
                    checked: settings.interactiveEnabled,
                    disabled,
                    variant: 'tool',
                    onChange: (next) => controller.update({ interactiveEnabled: next }),
                  }),
                  h(SwitchRow, {
                    t,
                    labelId: 'lc-javaviz-label',
                    descId: 'lc-javaviz-desc',
                    title: t('javaVizTitle'),
                    description: t('javaVizDesc'),
                    checked: settings.javaVizEnabled,
                    disabled,
                    variant: 'tool',
                    onChange: (next) => controller.update({ javaVizEnabled: next }),
                  }),
                ),
              ),
              h(
                'p',
                { className: 'lc-note' },
                h('span', { className: 'lc-noteMark', 'aria-hidden': 'true' }, 'i'),
                h('span', null, t('laterNote')),
              ),
            ),
            h(
              'div',
              { className: 'lc-footer' },
              h(
                'span',
                { className: 'lc-status', 'data-state': status.kind, role: 'status', 'aria-live': 'polite' },
                h('span', { className: 'lc-statusMark', 'aria-hidden': 'true' }),
                h('span', null, status.text),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'lc-btn',
                  disabled: saving,
                  onClick: () => controller.reset(),
                },
                t('reset'),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'lc-btn lc-btnPrimary',
                  disabled: saving,
                  onClick: () => controller.closeSettings(),
                },
                t('done'),
              ),
            ),
          )
        : phase === 'error'
          ? h(
              'div',
              { className: 'lc-body' },
              h(
                'div',
                { className: 'lc-state', role: 'alert' },
                h('p', { className: 'lc-stateTitle' }, t('loadFailedTitle')),
                h('p', { className: 'lc-stateDesc' }, t('loadFailedDesc')),
                h(
                  'button',
                  { type: 'button', className: 'lc-btn lc-btnPrimary', onClick: () => controller.load() },
                  t('retry'),
                ),
              ),
            )
          : h(
              'div',
              { className: 'lc-body' },
              h(
                'div',
                { className: 'lc-state', role: 'status', 'aria-live': 'polite' },
                h('span', { className: 'lc-spinner', 'aria-hidden': 'true' }),
                h('p', { className: 'lc-stateDesc' }, t('loading')),
              ),
            )

      return h(
        React.Fragment,
        null,
        h(Styles),
        h(
          'div',
          {
            className: 'lc-scrim',
            onMouseDown: (event) => {
              if (event.target === event.currentTarget) controller.closeSettings()
            },
          },
          h(
            'section',
            {
              ref: dialogRef,
              className: 'lc-dialog',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-labelledby': 'lc-dialog-title',
              'aria-describedby': 'lc-dialog-desc',
              'aria-busy': saving || !ready,
              tabIndex: -1,
            },
            h(
              'div',
              { className: 'lc-header' },
              h('div', { className: 'lc-logo', 'aria-hidden': 'true' }, h(BookIcon, { size: 21 })),
              h(
                'div',
                { className: 'lc-heading' },
                h('h2', { className: 'lc-title', id: 'lc-dialog-title' }, t('brand')),
                h('p', { className: 'lc-intro', id: 'lc-dialog-desc' }, t('dialogIntro')),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'lc-close',
                  'aria-label': t('close'),
                  title: t('close'),
                  onClick: () => controller.closeSettings(),
                },
                '×',
              ),
            ),
            body,
          ),
        ),
      )
    }

    // ---------- mathviz: validated, dependency-free math visualization core ----------
    const VIZ_LIMITS = Object.freeze({
      rows: 8,
      cols: 10,
      matrixRows: 6,
      matrixCols: 8,
      detOrder: 4,
      vectors: 6,
      derivationSteps: 20,
      maxNumber: 1000000,
    })
    const VIZ_EPS = 1e-9
    const VIZ_FUNCTIONS = ['sin', 'cos', 'tan', 'exp', 'ln', 'sqrt', 'abs']

    function vizFail(message) {
      const error = new Error(message)
      error.name = 'VizDataError'
      throw error
    }

    function vizCloneMatrix(matrix) {
      return matrix.map((row) => row.slice())
    }

    function vizSnap(value) {
      if (Math.abs(value) < 1e-10) return 0
      const rounded = Math.round(value * 1e10) / 1e10
      return Object.is(rounded, -0) ? 0 : rounded
    }

    function vizFiniteNumber(value, label) {
      if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > VIZ_LIMITS.maxNumber) {
        vizFail(`${label} 必须是绝对值不超过 1000000 的有限数字`)
      }
      return value === 0 ? 0 : value
    }

    function vizOptionalText(value, label, maxLength) {
      if (value === undefined || value === null || value === '') return ''
      if (typeof value !== 'string') vizFail(`${label} 必须是文本`)
      const text = value.trim()
      if (text.length > maxLength) vizFail(`${label} 不能超过 ${maxLength} 个字符`)
      return text
    }

    function vizOptionalBoolean(value, label, fallback) {
      if (value === undefined) return fallback
      if (typeof value !== 'boolean') vizFail(`${label} 必须是 true 或 false`)
      return value
    }

    function vizMatrix(raw, maxRows, maxCols, label) {
      if (!Array.isArray(raw) || raw.length < 1 || raw.length > maxRows) {
        vizFail(`${label} 必须包含 1 到 ${maxRows} 行`)
      }
      const width = Array.isArray(raw[0]) ? raw[0].length : -1
      if (width < 1 || width > maxCols) vizFail(`${label} 每行必须包含 1 到 ${maxCols} 个数字`)
      return raw.map((row, r) => {
        if (!Array.isArray(row) || row.length !== width) vizFail(`${label} 的每一行必须一样长`)
        return row.map((value, c) => vizFiniteNumber(value, `${label}[${r + 1}][${c + 1}]`))
      })
    }

    function vizFormatNumber(value) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
      if (Math.abs(value) < 1e-10) return '0'
      const negative = value < 0
      const magnitude = Math.abs(value)
      if (Math.abs(magnitude - Math.round(magnitude)) < 1e-10) {
        return `${negative ? '-' : ''}${Math.round(magnitude)}`
      }
      let current = magnitude
      let h0 = 0
      let h1 = 1
      let k0 = 1
      let k1 = 0
      for (let i = 0; i < 24; i += 1) {
        const whole = Math.floor(current)
        const h2 = whole * h1 + h0
        const k2 = whole * k1 + k0
        h0 = h1
        h1 = h2
        k0 = k1
        k1 = k2
        if (k1 > 100) break
        if (Math.abs(magnitude - h1 / k1) < 1e-8) return `${negative ? '-' : ''}${h1}/${k1}`
        const rest = current - whole
        if (rest < 1e-12) break
        current = 1 / rest
      }
      const rounded = Number(magnitude.toPrecision(5))
      return `${negative ? '-' : ''}${rounded}`
    }

    function vizCoefficientText(value) {
      const text = vizFormatNumber(Math.abs(value))
      return text.includes('/') ? `(${text})` : text
    }

    function vizNormalize(raw) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        vizFail('图示数据必须是一个 JSON 对象')
      }
      const kind = typeof raw.kind === 'string' ? raw.kind.trim().toLowerCase() : ''
      const base = {
        kind,
        title: vizOptionalText(raw.title, 'title', 80),
        note: vizOptionalText(raw.note, 'note', 240),
      }

      if (kind === 'matrix') {
        const matrix = vizMatrix(raw.matrix, VIZ_LIMITS.matrixRows, VIZ_LIMITS.matrixCols, 'matrix')
        const editable = vizOptionalBoolean(raw.editable, 'editable', true)
        const show = []
        if (raw.show !== undefined) {
          if (!Array.isArray(raw.show)) vizFail('show 必须是数组')
          for (const item of raw.show) {
            if (item === 'rank') {
              if (!show.includes('rank')) show.push('rank')
            } else if (item === 'det') {
              if (matrix.length !== matrix[0].length) vizFail('只有方阵可以显示 det')
              if (!show.includes('det')) show.push('det')
            } else {
              vizFail('show 只支持 rank 和 det')
            }
          }
        }
        return { ...base, matrix, editable, show }
      }

      if (kind === 'gaussian') {
        const matrix = vizMatrix(raw.matrix, VIZ_LIMITS.rows, VIZ_LIMITS.cols, 'matrix')
        let augmentedColumn = null
        if (raw.augmentedColumn !== undefined && raw.augmentedColumn !== null) {
          if (!Number.isInteger(raw.augmentedColumn) || raw.augmentedColumn < 1 || raw.augmentedColumn >= matrix[0].length) {
            vizFail('augmentedColumn 必须是 1 到列数−1 的整数（增广列之前的系数列数）')
          }
          augmentedColumn = raw.augmentedColumn
        }
        const target = raw.target === undefined ? 'echelon' : raw.target
        if (target !== 'echelon' && target !== 'rref') vizFail('target 只能是 echelon 或 rref')
        return { ...base, matrix, augmentedColumn, target }
      }

      if (kind === 'determinant') {
        const matrix = vizMatrix(raw.matrix, VIZ_LIMITS.detOrder, VIZ_LIMITS.detOrder, 'matrix')
        if (matrix.length !== matrix[0].length) vizFail('det 只能用于方阵')
        return { ...base, matrix }
      }

      if (kind === 'vector') {
        if (!Array.isArray(raw.vectors) || raw.vectors.length < 1 || raw.vectors.length > VIZ_LIMITS.vectors) {
          vizFail(`vectors 必须包含 1 到 ${VIZ_LIMITS.vectors} 个向量`)
        }
        const vectors = raw.vectors.map((item, index) => {
          if (!item || typeof item !== 'object' || Array.isArray(item)) vizFail(`vectors[${index}] 必须是对象`)
          const name = vizOptionalText(item.name, `vectors[${index}].name`, 16) || `v${index + 1}`
          if (!Array.isArray(item.components) || item.components.length !== 2) {
            vizFail(`vectors[${index}].components 必须是 [x, y]`)
          }
          return {
            name,
            components: [
              vizFiniteNumber(item.components[0], `vectors[${index}].components[0]`),
              vizFiniteNumber(item.components[1], `vectors[${index}].components[1]`),
            ],
          }
        })
        return { ...base, vectors }
      }

      if (kind === 'transform') {
        const matrix = vizMatrix(raw.matrix, 2, 2, 'matrix')
        if (matrix.length !== 2) vizFail('transform 需要一个 2×2 矩阵')
        const editable = vizOptionalBoolean(raw.editable, 'editable', true)
        return { ...base, matrix, editable }
      }

      if (kind === 'function') {
        const expression = vizOptionalText(raw.expression, 'expression', 160)
        if (!expression) vizFail('expression 不能为空')
        const compiled = compileFunctionExpression(expression)
        if (!compiled.ok) vizFail(`expression 无效：${compiled.error}`)
        let domain = [-6, 6]
        if (raw.domain !== undefined) {
          if (!Array.isArray(raw.domain) || raw.domain.length !== 2) vizFail('domain 必须是 [xmin, xmax]')
          const xmin = vizFiniteNumber(raw.domain[0], 'domain[0]')
          const xmax = vizFiniteNumber(raw.domain[1], 'domain[1]')
          if (!(xmin < xmax)) vizFail('domain 必须满足 xmin < xmax')
          domain = [xmin, xmax]
        }
        let yRange = null
        if (raw.yRange !== undefined && raw.yRange !== null) {
          if (!Array.isArray(raw.yRange) || raw.yRange.length !== 2) vizFail('yRange 必须是 [ymin, ymax]')
          const ymin = vizFiniteNumber(raw.yRange[0], 'yRange[0]')
          const ymax = vizFiniteNumber(raw.yRange[1], 'yRange[1]')
          if (!(ymin < ymax)) vizFail('yRange 必须满足 ymin < ymax')
          yRange = [ymin, ymax]
        }
        return { ...base, expression, domain, yRange }
      }

      if (kind === 'derivation') {
        if (!Array.isArray(raw.steps) || raw.steps.length < 1 || raw.steps.length > VIZ_LIMITS.derivationSteps) {
          vizFail(`steps 必须包含 1 到 ${VIZ_LIMITS.derivationSteps} 步`)
        }
        const steps = raw.steps.map((item, index) => {
          if (!item || typeof item !== 'object' || Array.isArray(item)) vizFail(`steps[${index}] 必须是对象`)
          const formula = vizOptionalText(item.formula, `steps[${index}].formula`, 360)
          if (!formula) vizFail(`steps[${index}].formula 不能为空`)
          return { formula, note: vizOptionalText(item.note, `steps[${index}].note`, 240) }
        })
        return { ...base, steps }
      }

      vizFail('kind 必须是 matrix、gaussian、determinant、vector、transform、function 或 derivation')
    }

    function parseMathViz(code) {
      try {
        if (typeof code !== 'string') return { ok: false, error: '代码块内容不是文本' }
        if (code.length > 30000) return { ok: false, error: '图示数据太大了（最多 30000 个字符）' }
        let raw
        try {
          raw = JSON.parse(code)
        } catch (error) {
          return { ok: false, error: `JSON 解析失败：${error && error.message ? error.message : String(error)}` }
        }
        return { ok: true, value: vizNormalize(raw) }
      } catch (error) {
        return { ok: false, error: error && error.message ? error.message : String(error) }
      }
    }

    function vizDeterminant(matrix) {
      const n = matrix.length
      if (n === 0) return 1
      if (n === 1) return matrix[0][0]
      if (n === 2) return vizSnap(matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0])
      let total = 0
      for (let col = 0; col < n; col += 1) {
        const minor = matrix.slice(1).map((row) => row.filter((_, index) => index !== col))
        total += (col % 2 === 0 ? 1 : -1) * matrix[0][col] * vizDeterminant(minor)
      }
      return vizSnap(total)
    }

    function buildGaussianSteps(input, options) {
      const matrix = vizCloneMatrix(vizMatrix(input, VIZ_LIMITS.rows, VIZ_LIMITS.cols, 'matrix'))
      const rows = matrix.length
      const cols = matrix[0].length
      const opts = options && typeof options === 'object' ? options : {}
      const aug = opts.augmentedColumn === undefined || opts.augmentedColumn === null ? null : opts.augmentedColumn
      if (aug !== null && (!Number.isInteger(aug) || aug < 1 || aug >= cols)) {
        vizFail('augmentedColumn 必须是 1 到列数−1 的整数')
      }
      const target = opts.target === undefined ? 'echelon' : opts.target
      if (target !== 'echelon' && target !== 'rref') vizFail('target 只能是 echelon 或 rref')

      const steps = [{ matrix: vizCloneMatrix(matrix), operation: '', description: '', changedRows: [], pivot: null }]
      const pivots = []
      let pivotRow = 0

      const pushStep = (entry) => {
        steps.push({
          matrix: vizCloneMatrix(matrix),
          operation: entry.operation,
          description: entry.description || '',
          changedRows: entry.changedRows || [],
          pivot: entry.pivot || null,
        })
      }

      for (let col = 0; col < cols && pivotRow < rows; col += 1) {
        let swapRow = -1
        for (let r = pivotRow; r < rows; r += 1) {
          if (Math.abs(matrix[r][col]) > VIZ_EPS) {
            swapRow = r
            break
          }
        }
        if (swapRow === -1) continue
        if (swapRow !== pivotRow) {
          const temp = matrix[pivotRow]
          matrix[pivotRow] = matrix[swapRow]
          matrix[swapRow] = temp
          pushStep({
            operation: `R${pivotRow + 1} ↔ R${swapRow + 1}`,
            description: `交换第 ${pivotRow + 1} 行和第 ${swapRow + 1} 行，让主元移到第 ${pivotRow + 1} 行。`,
            changedRows: [pivotRow, swapRow],
            pivot: [pivotRow, col],
          })
        }

        let pivotValue = matrix[pivotRow][col]
        if (target === 'rref' && Math.abs(pivotValue - 1) > VIZ_EPS) {
          const factor = 1 / pivotValue
          for (let c = 0; c < cols; c += 1) matrix[pivotRow][c] = vizSnap(matrix[pivotRow][c] * factor)
          pushStep({
            operation: `R${pivotRow + 1} ← ${vizCoefficientText(factor)}R${pivotRow + 1}`,
            description: `把第 ${pivotRow + 1} 行除以主元 ${vizFormatNumber(pivotValue)}，让主元变成 1。`,
            changedRows: [pivotRow],
            pivot: [pivotRow, col],
          })
          pivotValue = matrix[pivotRow][col]
        }

        const firstTargetRow = target === 'rref' ? 0 : pivotRow + 1
        for (let r = firstTargetRow; r < rows; r += 1) {
          if (r === pivotRow) continue
          const value = matrix[r][col]
          if (Math.abs(value) <= VIZ_EPS) continue
          const factor = value / pivotValue
          for (let c = col; c < cols; c += 1) matrix[r][c] = vizSnap(matrix[r][c] - factor * matrix[pivotRow][c])
          matrix[r][col] = 0
          const subtract = factor > 0
          const coefficient = Math.abs(Math.abs(factor) - 1) < VIZ_EPS ? '' : vizCoefficientText(factor)
          pushStep({
            operation: `R${r + 1} ← R${r + 1} ${subtract ? '−' : '+'} ${coefficient}R${pivotRow + 1}`,
            description: `用第 ${pivotRow + 1} 行消去第 ${r + 1} 行中的第 ${col + 1} 列元素。`,
            changedRows: [r],
            pivot: [pivotRow, col],
          })
        }

        pivots.push([pivotRow, col])
        pivotRow += 1
      }

      const coefficientColumns = aug === null ? cols : aug
      const rankA = matrix.filter((row) => row.slice(0, coefficientColumns).some((value) => Math.abs(value) > VIZ_EPS)).length
      const rankAll = matrix.filter((row) => row.some((value) => Math.abs(value) > VIZ_EPS)).length
      const pivotColumns = pivots.filter(([, col]) => col < coefficientColumns).map(([, col]) => col + 1)
      const inconsistent = aug !== null && rankAll > rankA
      return {
        steps,
        result: {
          target,
          rowCount: rows,
          columnCount: cols,
          augmentedColumn: aug,
          rankA,
          rankAug: aug === null ? rankA : rankAll,
          pivotColumns,
          numVariables: coefficientColumns,
          freeVariables: Math.max(0, coefficientColumns - rankA),
          inconsistent,
          stepCount: steps.length,
        },
      }
    }

    function buildDeterminantSteps(input) {
      const matrix = vizMatrix(input, VIZ_LIMITS.detOrder, VIZ_LIMITS.detOrder, 'matrix')
      if (matrix.length !== matrix[0].length) vizFail('det 只能用于方阵')
      const n = matrix.length
      const steps = [{ kind: 'initial', matrix: vizCloneMatrix(matrix) }]
      let partial = 0
      for (let col = 0; col < n; col += 1) {
        const minor = n === 1 ? null : matrix.slice(1).map((row) => row.filter((_, index) => index !== col))
        const minorDeterminant = n === 1 ? 1 : vizDeterminant(minor)
        const sign = col % 2 === 0 ? 1 : -1
        const term = vizSnap(sign * matrix[0][col] * minorDeterminant)
        partial = vizSnap(partial + term)
        steps.push({
          kind: 'term',
          column: col,
          sign,
          entry: matrix[0][col],
          minor: minor ? vizCloneMatrix(minor) : null,
          minorDeterminant,
          term,
          partial,
        })
      }
      return { matrix, n, steps, value: partial }
    }

    function vizParseFunctionAst(source) {
      let cursor = 0
      const length = source.length
      const skip = () => {
        while (cursor < length && /\s/.test(source[cursor])) cursor += 1
      }
      const peek = () => {
        skip()
        return cursor < length ? source[cursor] : ''
      }

      const parsePrimary = () => {
        skip()
        if (cursor >= length) throw new Error('表达式不完整')
        const char = source[cursor]
        if (char === '(') {
          cursor += 1
          const node = parseExpression()
          if (peek() !== ')') throw new Error('缺少右括号')
          cursor += 1
          return node
        }
        if (/[0-9.]/.test(char)) {
          const match = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(source.slice(cursor))
          if (!match) throw new Error(`无法识别数字“${char}”`)
          cursor += match[0].length
          const value = Number(match[0])
          if (!Number.isFinite(value)) throw new Error('数字太大')
          return { type: 'num', value }
        }
        if (/[A-Za-z]/.test(char)) {
          let end = cursor + 1
          while (end < length && /[A-Za-z]/.test(source[end])) end += 1
          const word = source.slice(cursor, end).toLowerCase()
          cursor = end
          if (word === 'x') return { type: 'var' }
          if (word === 'pi') return { type: 'num', value: Math.PI }
          if (word === 'e') return { type: 'num', value: Math.E }
          if (VIZ_FUNCTIONS.includes(word)) {
            if (peek() !== '(') throw new Error(`函数 ${word} 后面需要括号，例如 ${word}(x)`)
            cursor += 1
            const arg = parseExpression()
            if (peek() !== ')') throw new Error(`函数 ${word} 缺少右括号`)
            cursor += 1
            return { type: 'call', name: word, arg }
          }
          throw new Error(`不认识的名称“${word}”`)
        }
        throw new Error(`无法识别“${char}”`)
      }

      const parsePower = () => {
        const base = parsePrimary()
        if (peek() === '^') {
          cursor += 1
          return { type: 'binary', op: '^', left: base, right: parseUnary() }
        }
        return base
      }

      const parseUnary = () => {
        const char = peek()
        if (char === '+' || char === '-') {
          cursor += 1
          return { type: 'unary', op: char, arg: parseUnary() }
        }
        return parsePower()
      }

      const parseTerm = () => {
        let node = parseUnary()
        for (;;) {
          const char = peek()
          if (char === '*' || char === '/') {
            cursor += 1
            node = { type: 'binary', op: char, left: node, right: parseUnary() }
            continue
          }
          if (char && (char === '(' || /[0-9.]/.test(char) || /[A-Za-z]/.test(char))) {
            node = { type: 'binary', op: '*', left: node, right: parseUnary() }
            continue
          }
          break
        }
        return node
      }

      const parseExpression = () => {
        let node = parseTerm()
        for (;;) {
          const char = peek()
          if (char === '+' || char === '-') {
            cursor += 1
            node = { type: 'binary', op: char, left: node, right: parseTerm() }
            continue
          }
          break
        }
        return node
      }

      const ast = parseExpression()
      if (peek() !== '') throw new Error(`无法识别“${source[cursor]}”`)
      return ast
    }

    function vizEvaluateAst(node, x) {
      if (node.type === 'num') return node.value
      if (node.type === 'var') return x
      if (node.type === 'unary') {
        const value = vizEvaluateAst(node.arg, x)
        return node.op === '-' ? -value : value
      }
      if (node.type === 'binary') {
        const left = vizEvaluateAst(node.left, x)
        const right = vizEvaluateAst(node.right, x)
        if (node.op === '+') return left + right
        if (node.op === '-') return left - right
        if (node.op === '*') return left * right
        if (node.op === '/') return left / right
        if (node.op === '^') return Math.pow(left, right)
        return NaN
      }
      if (node.type === 'call') {
        const value = vizEvaluateAst(node.arg, x)
        if (node.name === 'sin') return Math.sin(value)
        if (node.name === 'cos') return Math.cos(value)
        if (node.name === 'tan') return Math.tan(value)
        if (node.name === 'exp') return Math.exp(value)
        if (node.name === 'ln') return Math.log(value)
        if (node.name === 'sqrt') return Math.sqrt(value)
        if (node.name === 'abs') return Math.abs(value)
        return NaN
      }
      return NaN
    }

    function compileFunctionExpression(expression) {
      try {
        if (typeof expression !== 'string' || !expression.trim()) return { ok: false, error: '表达式不能为空' }
        const trimmed = expression.trim()
        if (trimmed.length > 160) return { ok: false, error: '表达式不能超过 160 个字符' }
        const ast = vizParseFunctionAst(trimmed)
        return {
          ok: true,
          expression: trimmed,
          evaluate: (x) => (Number.isFinite(x) ? vizEvaluateAst(ast, x) : NaN),
        }
      } catch (error) {
        return { ok: false, error: error && error.message ? error.message : String(error) }
      }
    }

    // ---------- quiz: validated, locally-graded interactive exercises ----------
    const QUIZ_LIMITS = Object.freeze({
      codeLength: 12000,
      question: 600,
      options: 6,
      optionLength: 160,
      explanation: 800,
      hint: 200,
      answers: 5,
      answerLength: 80,
      answerExpression: 80,
      toleranceMax: 1,
    })
    const QUIZ_DEFAULT_TOLERANCE = 1e-6
    const QUIZ_KIND_LABELS = { single: 'quizKindSingle', boolean: 'quizKindBoolean', blank: 'quizKindBlank', calc: 'quizKindCalc' }

    function quizFail(message) {
      const error = new Error(message)
      error.name = 'QuizDataError'
      throw error
    }

    function quizRequiredText(value, label, maxLength) {
      if (typeof value !== 'string') quizFail(`${label} 必须是文本`)
      const text = value.trim()
      if (!text) quizFail(`${label} 不能为空`)
      if (text.length > maxLength) quizFail(`${label} 不能超过 ${maxLength} 个字符`)
      return text
    }

    // A constant expression ("3/4", "-2", "2^0.5") evaluates without variables.
    function quizParseConstant(expression) {
      const ast = vizParseFunctionAst(expression)
      const stack = [ast]
      while (stack.length) {
        const node = stack.pop()
        if (!node || typeof node !== 'object') continue
        if (node.type === 'var') quizFail('答案算式里不能含未知数')
        if (node.arg) stack.push(node.arg)
        if (node.left) stack.push(node.left)
        if (node.right) stack.push(node.right)
      }
      const value = vizEvaluateAst(ast, 0)
      if (typeof value !== 'number' || !Number.isFinite(value)) quizFail('算式的结果不是有限数字')
      return value
    }

    function quizAnswerValue(raw, label) {
      if (typeof raw === 'number') {
        if (!Number.isFinite(raw)) quizFail(`${label} 必须是有限数字`)
        return raw
      }
      if (typeof raw === 'string') {
        const text = raw.trim()
        if (!text) quizFail(`${label} 不能为空`)
        if (text.length > QUIZ_LIMITS.answerExpression) quizFail(`${label} 的算式不能超过 ${QUIZ_LIMITS.answerExpression} 个字符`)
        try {
          return quizParseConstant(text)
        } catch (error) {
          quizFail(`${label} 必须是数值或不含未知数的算式：${error && error.message ? error.message : error}`)
        }
      }
      quizFail(`${label} 必须是数字或算式文本`)
    }

    function normalizeBlankText(value) {
      let text = String(value).normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ')
      text = text.replace(/^[。．.；;，,！!？?]+/, '').replace(/[。．.；;，,！!？?]+$/, '')
      return text
    }

    function quizNormalize(raw) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        quizFail('题目数据必须是一个 JSON 对象')
      }
      const kind = typeof raw.kind === 'string' ? raw.kind.trim().toLowerCase() : ''
      const base = {
        kind,
        title: raw.title === undefined || raw.title === null ? '' : quizRequiredText(raw.title, 'title', 80),
        note: raw.note === undefined || raw.note === null || raw.note === ''
          ? ''
          : quizRequiredText(raw.note, 'note', 240),
        question: quizRequiredText(raw.question, 'question', QUIZ_LIMITS.question),
        explanation: raw.explanation === undefined || raw.explanation === null || raw.explanation === ''
          ? ''
          : quizRequiredText(raw.explanation, 'explanation', QUIZ_LIMITS.explanation),
        hint: raw.hint === undefined || raw.hint === null || raw.hint === ''
          ? ''
          : quizRequiredText(raw.hint, 'hint', QUIZ_LIMITS.hint),
      }
      const unknown = Object.keys(raw).filter(
        (key) => !['kind', 'title', 'note', 'question', 'explanation', 'hint', 'options', 'answer', 'answers', 'tolerance', 'unit'].includes(key),
      )
      if (unknown.length) quizFail(`不支持的字段：${unknown.slice(0, 3).join('、')}`)

      if (kind === 'single') {
        if (!Array.isArray(raw.options) || raw.options.length < 2 || raw.options.length > QUIZ_LIMITS.options) {
          quizFail(`options 必须包含 2 到 ${QUIZ_LIMITS.options} 个选项`)
        }
        const options = raw.options.map((option, index) => quizRequiredText(option, `options[${index}]`, QUIZ_LIMITS.optionLength))
        if (typeof raw.answer !== 'number' || !Number.isInteger(raw.answer) || raw.answer < 0 || raw.answer >= options.length) {
          quizFail(`answer 必须是 0 到 ${options.length - 1} 之间的整数下标`)
        }
        return { ...base, options, answer: raw.answer }
      }

      if (kind === 'boolean') {
        if (typeof raw.answer !== 'boolean') quizFail('answer 必须是 true 或 false')
        return { ...base, answer: raw.answer }
      }

      if (kind === 'blank') {
        const rawAnswers = Array.isArray(raw.answers) ? raw.answers : raw.answers === undefined ? null : [raw.answers]
        if (!rawAnswers || rawAnswers.length < 1 || rawAnswers.length > QUIZ_LIMITS.answers) {
          quizFail(`answers 必须包含 1 到 ${QUIZ_LIMITS.answers} 个可接受答案`)
        }
        const answers = rawAnswers.map((item, index) => quizRequiredText(item, `answers[${index}]`, QUIZ_LIMITS.answerLength))
        const accepted = [...new Set(answers.map(normalizeBlankText))]
        if (!accepted.length) quizFail('answers 不能全是空白')
        return { ...base, answers, accepted }
      }

      if (kind === 'calc') {
        if (raw.answer === undefined || raw.answer === null) quizFail('缺少 answer')
        const value = quizAnswerValue(raw.answer, 'answer')
        let tolerance = QUIZ_DEFAULT_TOLERANCE
        if (raw.tolerance !== undefined && raw.tolerance !== null) {
          if (typeof raw.tolerance !== 'number' || !Number.isFinite(raw.tolerance) || raw.tolerance < 0 || raw.tolerance > QUIZ_LIMITS.toleranceMax) {
            quizFail(`tolerance 必须是 0 到 ${QUIZ_LIMITS.toleranceMax} 之间的有限数字`)
          }
          tolerance = Math.max(raw.tolerance, 1e-9)
        }
        const unit = raw.unit === undefined || raw.unit === null || raw.unit === ''
          ? ''
          : quizRequiredText(raw.unit, 'unit', 24)
        return { ...base, answerValue: value, answerText: typeof raw.answer === 'string' ? raw.answer.trim() : vizFormatNumber(value), tolerance, unit }
      }

      quizFail('kind 必须是 single、boolean、blank 或 calc')
    }

    function parseQuiz(code) {
      try {
        if (typeof code !== 'string') return { ok: false, error: '代码块内容不是文本' }
        if (code.length > QUIZ_LIMITS.codeLength) return { ok: false, error: `题目数据太大了（最多 ${QUIZ_LIMITS.codeLength} 个字符）` }
        let raw
        try {
          raw = JSON.parse(code)
        } catch (error) {
          return { ok: false, error: `JSON 解析失败：${error && error.message ? error.message : String(error)}` }
        }
        return { ok: true, value: quizNormalize(raw) }
      } catch (error) {
        return { ok: false, error: error && error.message ? error.message : String(error) }
      }
    }

    // Grading is synchronous and local. Returns null when the input cannot be
    // interpreted (the UI keeps the attempt open instead of calling it wrong).
    function gradeQuizAnswer(spec, input) {
      if (spec.kind === 'single') {
        if (typeof input !== 'number' || !Number.isInteger(input) || input < 0 || input >= spec.options.length) return null
        return input === spec.answer
      }
      if (spec.kind === 'boolean') {
        if (typeof input !== 'boolean') return null
        return input === spec.answer
      }
      if (spec.kind === 'blank') {
        if (typeof input !== 'string' || !input.trim()) return null
        return spec.accepted.includes(normalizeBlankText(input))
      }
      if (spec.kind === 'calc') {
        if (typeof input !== 'string' || !input.trim()) return null
        let candidate
        try {
          candidate = quizParseConstant(input.trim())
        } catch {
          return null
        }
        return Math.abs(candidate - spec.answerValue) <= Math.max(spec.tolerance, Math.abs(spec.answerValue) * 1e-9)
      }
      return null
    }

    function quizInputDisplay(spec, input) {
      if (spec.kind === 'single') return String.fromCharCode(65 + input)
      if (spec.kind === 'boolean') return input ? '✓' : '✗'
      return String(input).trim()
    }

    function quizReferenceText(spec) {
      if (spec.kind === 'single') return `${String.fromCharCode(65 + spec.answer)} · ${spec.options[spec.answer]}`
      if (spec.kind === 'boolean') return spec.answer ? '✓' : '✗'
      if (spec.kind === 'blank') return spec.answers.join(' / ')
      return spec.unit ? `${spec.answerText} ${spec.unit}` : spec.answerText
    }

    function vizNiceStep(span, target = 5) {
      const raw = Math.abs(span) / Math.max(1, target)
      if (!(raw > 0) || !Number.isFinite(raw)) return 1
      const power = Math.pow(10, Math.floor(Math.log10(raw)))
      const unit = raw / power
      let multiple = 10
      if (unit <= 1) multiple = 1
      else if (unit <= 2) multiple = 2
      else if (unit <= 5) multiple = 5
      return multiple * power
    }

    function vizTicks(min, max, target = 5) {
      const step = vizNiceStep(max - min, target)
      const out = []
      let start = Math.ceil(min / step - 1e-9) * step
      if (start < min - 1e-9) start += step
      for (let i = 0; i < 200; i += 1) {
        const value = start + i * step
        if (value > max + 1e-9) break
        const rounded = Math.abs(value) < step * 1e-9 ? 0 : Number(value.toPrecision(12))
        out.push(rounded)
      }
      return out
    }

    function vizAxisInfo(maxAbs) {
      const desired = Math.max(2, maxAbs * 1.15)
      const step = vizNiceStep(desired * 2, 6)
      const limit = Math.ceil(desired / step - 1e-9) * step
      const ticks = []
      for (let value = -limit; value <= limit + step * 1e-9; value += step) {
        ticks.push(Number(value.toPrecision(12)))
      }
      return { limit, step, ticks }
    }

    function buildFunctionPlot(compiled, domain, yRange) {
      const xMin = domain[0]
      const xMax = domain[1]
      const totalSamples = 241
      const xs = []
      const ys = []
      for (let i = 0; i < totalSamples; i += 1) {
        const x = xMin + ((xMax - xMin) * i) / (totalSamples - 1)
        xs.push(x)
        let y = NaN
        try {
          y = compiled.evaluate(x)
        } catch {
          y = NaN
        }
        ys.push(y)
      }
      const finiteYs = ys.filter((value) => Number.isFinite(value)).sort((a, b) => a - b)
      if (finiteYs.length === 0) return { ok: false, error: '这个定义域内没有可绘制的点。' }

      let yMin
      let yMax
      if (Array.isArray(yRange) && yRange.length === 2) {
        ;[yMin, yMax] = yRange
      } else {
        const quantile = (p) => finiteYs[Math.min(finiteYs.length - 1, Math.max(0, Math.floor(p * (finiteYs.length - 1))))]
        yMin = quantile(0.02)
        yMax = quantile(0.98)
        if (yMax - yMin < 1e-9) {
          yMin -= 1
          yMax += 1
        }
        const padding = (yMax - yMin) * 0.12
        yMin -= padding
        yMax += padding
      }

      const segments = []
      let segment = []
      const jumpLimit = (yMax - yMin) * 0.75
      for (let i = 0; i < totalSamples; i += 1) {
        const y = ys[i]
        if (!Number.isFinite(y) || y < yMin || y > yMax) {
          if (segment.length) {
            segments.push(segment)
            segment = []
          }
          continue
        }
        if (segment.length && Math.abs(y - segment[segment.length - 1].y) > jumpLimit) {
          segments.push(segment)
          segment = []
        }
        segment.push({ x: xs[i], y })
      }
      if (segment.length) segments.push(segment)
      return { ok: true, xMin, xMax, yMin, yMax, segments, totalSamples }
    }

    function vizDraftMatrix(matrix) {
      return matrix.map((row) => row.map((value) => String(value === 0 ? 0 : value)))
    }

    function vizParseDraftMatrix(draft, rows, cols) {
      try {
        if (!Array.isArray(draft) || draft.length !== rows) vizFail('矩阵行数不正确')
        const matrix = draft.map((row, r) => {
          if (!Array.isArray(row) || row.length !== cols) vizFail('矩阵列数不正确')
          return row.map((text, c) => {
            const trimmed = String(text).trim()
            if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(trimmed)) {
              vizFail(`第 ${r + 1} 行第 ${c + 1} 列：${'请输入有效数字'}`)
            }
            const value = Number(trimmed)
            if (!Number.isFinite(value) || Math.abs(value) > VIZ_LIMITS.maxNumber) {
              vizFail(`第 ${r + 1} 行第 ${c + 1} 列：${'请输入 1000000 以内的数字'}`)
            }
            return value === 0 ? 0 : value
          })
        })
        return { ok: true, value: matrix }
      } catch (error) {
        return { ok: false, error: error && error.message ? error.message : String(error) }
      }
    }

    function vizTranslator(t) {
      if (typeof t === 'function') return t
      return (key) => zh[key] || key
    }

    function vizSeriesClass(index) {
      return `lc-vizSeries${(index % 4) + 1}`
    }

    function vizArrowHead(x1, y1, x2, y2, size) {
      const angle = Math.atan2(y2 - y1, x2 - x1)
      const points = [
        [x2, y2],
        [x2 - size * Math.cos(angle - Math.PI / 6), y2 - size * Math.sin(angle - Math.PI / 6)],
        [x2 - size * Math.cos(angle + Math.PI / 6), y2 - size * Math.sin(angle + Math.PI / 6)],
      ]
      return points.map((point) => `${point[0].toFixed(2)},${point[1].toFixed(2)}`).join(' ')
    }

    function vizSquareFrame(axis) {
      const cx = 180
      const cy = 180
      const radius = 128
      const children = []
      const mapX = (value) => cx + (value / axis.limit) * radius
      const mapY = (value) => cy - (value / axis.limit) * radius

      for (const tick of axis.ticks) {
        children.push(h('line', { key: `gx-${tick}`, className: 'lc-vizGridLine', x1: mapX(tick), y1: cy - radius, x2: mapX(tick), y2: cy + radius }))
        children.push(h('line', { key: `gy-${tick}`, className: 'lc-vizGridLine', x1: cx - radius, y1: mapY(tick), x2: cx + radius, y2: mapY(tick) }))
      }
      children.push(h('line', { key: 'x-axis', className: 'lc-vizAxisLine', x1: cx - radius, y1: cy, x2: cx + radius, y2: cy }))
      children.push(h('line', { key: 'y-axis', className: 'lc-vizAxisLine', x1: cx, y1: cy - radius, x2: cx, y2: cy + radius }))
      for (const tick of axis.ticks) {
        if (tick === 0) continue
        children.push(h('text', { key: `tx-${tick}`, className: 'lc-vizAxisText', x: mapX(tick), y: cy + 15, textAnchor: 'middle' }, vizFormatNumber(tick)))
        children.push(h('text', { key: `ty-${tick}`, className: 'lc-vizAxisText', x: cx - 5, y: mapY(tick) + 3, textAnchor: 'end' }, vizFormatNumber(tick)))
      }
      return { children, cx, cy, radius, mapX, mapY, limit: axis.limit }
    }

    function VizErrorBoundary(props) {
      return h(VizErrorBoundaryInner, props)
    }

    class VizErrorBoundaryInner extends React.Component {
      constructor(props) {
        super(props)
        this.state = { failed: null }
      }

      static getDerivedStateFromError(error) {
        return { failed: error }
      }

      render() {
        if (this.state.failed) {
          return h(VizBadgeError, {
            t: this.props.t,
            code: this.props.code,
            error: this.state.failed,
            title: this.props.fallbackTitle,
            desc: this.props.fallbackDesc,
          })
        }
        return this.props.children
      }
    }

    function VizBadgeError({ t, code, error, title, desc }) {
      const detail = error && error.message ? error.message : error ? String(error) : ''
      return h(
        'section',
        { className: 'lc-viz lc-vizBad', role: 'group', 'aria-label': title || t('vizInvalidTitle') },
        h('div', { className: 'lc-vizBadHead' }, h('h4', { className: 'lc-vizBadTitle' }, title || t('vizInvalidTitle'))),
        h('p', { className: 'lc-vizBadDesc' }, desc || t('vizInvalidDesc')),
        detail ? h('p', { className: 'lc-vizBadDetail' }, detail) : null,
        h(
          'details',
          { className: 'lc-vizSource' },
          h('summary', null, t('vizSource')),
          h('pre', null, typeof code === 'string' ? code : ''),
        ),
      )
    }

    function useVizStepper(total) {
      const safeTotal = Math.max(1, total)
      const [index, setIndex] = React.useState(0)
      const [playing, setPlaying] = React.useState(false)

      React.useEffect(() => {
        if (!playing || safeTotal <= 1 || index >= safeTotal - 1) return undefined
        const timer = setTimeout(() => {
          setIndex((current) => Math.min(safeTotal - 1, current + 1))
        }, 1500)
        return () => clearTimeout(timer)
      }, [playing, index, safeTotal])

      React.useEffect(() => {
        if (playing && (safeTotal <= 1 || index >= safeTotal - 1)) setPlaying(false)
      }, [playing, index, safeTotal])

      const goTo = (next) => {
        setPlaying(false)
        setIndex(Math.max(0, Math.min(safeTotal - 1, next)))
      }

      const replay = () => {
        if (playing) {
          setPlaying(false)
          return
        }
        if (safeTotal <= 1) return
        setIndex(0)
        setPlaying(true)
      }

      return {
        index,
        playing,
        previous: () => goTo(index - 1),
        next: () => goTo(index + 1),
        replay,
      }
    }

    function VizStepControls({ t, index, total, playing, previous, next, replay }) {
      const multi = total > 1
      return h(
        'div',
        { className: 'lc-vizControls' },
        h('button', { type: 'button', className: 'lc-vizBtn', onClick: previous, disabled: !multi || index <= 0 }, t('vizPrev')),
        h(
          'button',
          {
            type: 'button',
            className: 'lc-vizBtn lc-vizBtnPrimary',
            onClick: replay,
            disabled: !multi,
            'aria-pressed': playing ? 'true' : 'false',
          },
          playing ? t('vizPause') : t('vizReplay'),
        ),
        h('button', { type: 'button', className: 'lc-vizBtn', onClick: next, disabled: !multi || index >= total - 1 }, t('vizNext')),
        h('span', { className: 'lc-vizStepLabel', role: 'status', 'aria-live': 'polite' }, `${t('vizStep')} ${Math.min(index + 1, total)} / ${total}`),
      )
    }

    function VizMatrix({ values, onChange, activeRows, highlight, augmentedColumn, editable, t }) {
      if (!Array.isArray(values) || values.length === 0) return null
      const active = Array.isArray(activeRows) ? activeRows : []
      const pivot = Array.isArray(highlight) ? highlight : null
      const rows = values.length
      const cols = values[0].length
      const tableRows = values.map((row, r) => {
        const cells = []
        for (let c = 0; c < cols; c += 1) {
          if (augmentedColumn !== null && augmentedColumn !== undefined && c === augmentedColumn) {
            cells.push(h('td', { key: `sep-${r}`, className: 'lc-vizMatrixSep', 'aria-hidden': 'true' }, '|'))
          }
          const isPivot = !!pivot && pivot[0] === r && pivot[1] === c
          const cellProps = {
            key: `cell-${r}-${c}`,
            'data-active': active.includes(r) ? 'true' : 'false',
            'data-pivot': isPivot ? 'true' : 'false',
          }
          if (editable) {
            cells.push(
              h(
                'td',
                cellProps,
                h('input', {
                  className: 'lc-vizCellInput',
                  type: 'text',
                  inputMode: 'decimal',
                  value: String(row[c]),
                  'aria-label': `${t('vizCell')} ${r + 1}, ${c + 1}`,
                  onChange: (event) => {
                    if (onChange) onChange(r, c, event.target.value)
                  },
                }),
              ),
            )
          } else {
            cells.push(h('td', cellProps, String(row[c])))
          }
        }
        return h('tr', { key: `row-${r}` }, ...cells)
      })

      return h(
        'div',
        { className: 'lc-vizMatrixWrap' },
        h('span', { className: 'lc-vizBracket lc-vizBracketL', 'aria-hidden': 'true' }),
        h('table', { className: 'lc-vizMatrix', 'aria-label': t('vizKindMatrix') }, h('tbody', null, ...tableRows)),
        h('span', { className: 'lc-vizBracket lc-vizBracketR', 'aria-hidden': 'true' }),
      )
    }

    function VizMatrixCard({ spec, t }) {
      const [draft, setDraft] = React.useState(() => vizDraftMatrix(spec.matrix))
      const parsed = React.useMemo(
        () => vizParseDraftMatrix(draft, spec.matrix.length, spec.matrix[0].length),
        [draft, spec],
      )
      const stats = React.useMemo(() => {
        if (!parsed.ok) return []
        const items = []
        if (spec.show.includes('rank')) {
          items.push({ label: t('vizRank'), value: String(buildGaussianSteps(parsed.value, { target: 'echelon' }).result.rankA) })
        }
        if (spec.show.includes('det')) items.push({ label: t('vizDet'), value: vizFormatNumber(vizDeterminant(parsed.value)) })
        return items
      }, [parsed, spec, t])

      const children = [
        h(VizMatrix, {
          key: 'matrix',
          values: draft,
          editable: spec.editable,
          onChange: (r, c, value) => {
            setDraft((previous) => previous.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? value : cell)) : row)))
          },
          t,
        }),
      ]
      if (!parsed.ok) children.push(h('p', { key: 'error', className: 'lc-vizInlineError', role: 'alert' }, parsed.error))
      if (stats.length > 0) {
        children.push(
          h(
            'div',
            { key: 'stats', className: 'lc-vizMetrics' },
            ...stats.map((item) => h('span', { key: item.label, className: 'lc-vizMetric' }, `${item.label}: `, h('b', null, item.value))),
          ),
        )
      }
      if (spec.editable) {
        children.push(
          h(
            'div',
            { key: 'reset', className: 'lc-vizResetRow' },
            h('p', { className: 'lc-vizHint' }, t('vizEditable')),
            h('button', { type: 'button', className: 'lc-vizBtn', onClick: () => setDraft(vizDraftMatrix(spec.matrix)) }, t('vizReset')),
          ),
        )
      }
      return h(React.Fragment, null, ...children)
    }

    function VizGaussianCard({ spec, t }) {
      const built = React.useMemo(
        () => buildGaussianSteps(spec.matrix, { augmentedColumn: spec.augmentedColumn, target: spec.target }),
        [spec],
      )
      const total = built.steps.length
      const player = useVizStepper(total)
      const step = built.steps[player.index]
      const result = built.result
      const isLast = player.index === total - 1
      const children = []

      children.push(
        h(
          'div',
          { key: 'op', className: 'lc-vizOpRow', role: 'status', 'aria-live': 'polite' },
          h('span', { className: 'lc-vizOpTag' }, t('vizRowOp')),
          h('code', { className: 'lc-vizOp' }, step.operation || t('vizOriginalMatrix')),
        ),
      )
      children.push(
        h(VizMatrix, {
          key: 'matrix',
          values: step.matrix,
          editable: false,
          activeRows: step.changedRows,
          highlight: step.pivot,
          augmentedColumn: spec.augmentedColumn,
          t,
        }),
      )
      if (step.description) children.push(h('p', { key: 'desc', className: 'lc-vizDesc' }, step.description))
      children.push(
        h(VizStepControls, {
          key: 'controls',
          t,
          index: player.index,
          total,
          playing: player.playing,
          previous: player.previous,
          next: player.next,
          replay: player.replay,
        }),
      )

      if (isLast) {
        const metrics = []
        if (spec.augmentedColumn === null) {
          metrics.push(h('span', { key: 'rank', className: 'lc-vizMetric' }, `${t('vizMatrixRankLine')} `, h('b', null, String(result.rankA))))
        } else {
          metrics.push(h('span', { key: 'rank-a', className: 'lc-vizMetric' }, 'rank(A) = ', h('b', null, String(result.rankA))))
          metrics.push(h('span', { key: 'rank-aug', className: 'lc-vizMetric' }, 'rank([A|b]) = ', h('b', null, String(result.rankAug))))
        }
        metrics.push(
          h(
            'span',
            { key: 'pivots', className: 'lc-vizMetric' },
            `${t('vizPivotCols')}: `,
            h('b', null, result.pivotColumns.length ? result.pivotColumns.join(', ') : t('vizNoPivot')),
          ),
        )
        if (spec.augmentedColumn !== null && !result.inconsistent) {
          metrics.push(
            h('span', { key: 'free', className: 'lc-vizMetric' }, `${t('vizFreeVars')}: `, h('b', null, String(result.freeVariables))),
          )
        }
        const analysisChildren = [
          h('h5', { key: 'head', className: 'lc-vizSubhead' }, t('vizAnalysis')),
          h('div', { key: 'metrics', className: 'lc-vizMetrics' }, ...metrics),
        ]
        if (spec.augmentedColumn !== null) {
          const conclusion = result.inconsistent
            ? t('vizNoSolution')
            : result.freeVariables === 0
              ? t('vizUniqueSolution')
              : t('vizInfiniteSolutions')
          analysisChildren.push(h('p', { key: 'conclusion', className: 'lc-vizEquation' }, conclusion))
        } else {
          analysisChildren.push(h('p', { key: 'conclusion', className: 'lc-vizEquation' }, `${t('vizMatrixRankLine')} ${result.rankA}`))
        }
        children.push(h('div', { key: 'analysis', className: 'lc-vizAnalysis' }, ...analysisChildren))
      }

      return h(React.Fragment, null, ...children)
    }

    function VizDeterminantCard({ spec, t }) {
      const built = React.useMemo(() => buildDeterminantSteps(spec.matrix), [spec])
      const total = built.steps.length
      const player = useVizStepper(total)
      const step = built.steps[player.index]
      const isLast = player.index === total - 1
      const children = []

      children.push(h('p', { key: 'hint', className: 'lc-vizHint' }, t('vizDetHint')))
      children.push(h(VizMatrix, { key: 'matrix', values: built.matrix, editable: false, t }))

      if (step.kind === 'term') {
        const entryText = step.entry < 0 ? `(${vizFormatNumber(step.entry)})` : vizFormatNumber(step.entry)
        const termExpr = `${step.sign > 0 ? '+' : '−'} ${entryText}${step.minor ? ` · det(M${step.column + 1})` : ''} = ${vizFormatNumber(step.term)}`
        children.push(
          h(
            'div',
            { key: 'term', className: 'lc-vizOpRow', role: 'status', 'aria-live': 'polite' },
            h('span', { className: 'lc-vizOpTag' }, t('vizTerm')),
            h('code', { className: 'lc-vizOp' }, termExpr),
          ),
        )
        if (step.minor) {
          children.push(
            h(
              'div',
              { key: 'minor', className: 'lc-vizMinorRow' },
              h('span', { className: 'lc-vizDesc' }, `${t('vizMinor')} M${step.column + 1} · det = ${vizFormatNumber(step.minorDeterminant)}`),
              h(VizMatrix, { values: step.minor, editable: false, t }),
            ),
          )
        }
        children.push(
          h(
            'div',
            { key: 'partial', className: 'lc-vizMetrics' },
            h('span', { className: 'lc-vizMetric' }, `${t('vizPartialSum')}: `, h('b', null, vizFormatNumber(step.partial))),
          ),
        )
      }

      children.push(
        h(VizStepControls, {
          key: 'controls',
          t,
          index: player.index,
          total,
          playing: player.playing,
          previous: player.previous,
          next: player.next,
          replay: player.replay,
        }),
      )

      if (isLast) {
        children.push(
          h(
            'div',
            { key: 'total', className: 'lc-vizAnalysis' },
            h('h5', { className: 'lc-vizSubhead' }, t('vizAnalysis')),
            h('p', { className: 'lc-vizEquation' }, `${t('vizTotal')}: det = ${vizFormatNumber(built.value)}`),
          ),
        )
      }

      return h(React.Fragment, null, ...children)
    }

    function VizVectorCard({ spec, t }) {
      const maxAbs = React.useMemo(() => {
        let max = 1
        for (const vector of spec.vectors) {
          max = Math.max(max, Math.abs(vector.components[0]), Math.abs(vector.components[1]))
        }
        return max
      }, [spec])
      const axis = React.useMemo(() => vizAxisInfo(maxAbs), [maxAbs])
      const frame = React.useMemo(() => vizSquareFrame(axis), [axis])
      const children = [ ...frame.children ]
      for (let index = 0; index < spec.vectors.length; index += 1) {
        const vector = spec.vectors[index]
        const x = vector.components[0]
        const y = vector.components[1]
        const x2 = frame.mapX(x)
        const y2 = frame.mapY(y)
        const dx = x2 - frame.cx
        const dy = y2 - frame.cy
        const length = Math.hypot(dx, dy)
        const series = vizSeriesClass(index)
        let labelX = frame.cx + 8
        let labelY = frame.cy - 8 - (spec.vectors.length - 1 - index) * 0
        if (length > 0.5) {
          children.push(h('line', { key: `vector-line-${index}`, className: `lc-vizVectorLine ${series}`, x1: frame.cx, y1: frame.cy, x2, y2 }))
          children.push(h('polygon', { key: `vector-head-${index}`, className: `lc-vizVectorHead ${series}`, points: vizArrowHead(frame.cx, frame.cy, x2, y2, 8) }))
          labelX = x2 + (dx / length) * 12
          labelY = y2 + (dy / length) * 12 + 4
        } else {
          children.push(h('circle', { key: `vector-dot-${index}`, className: 'lc-vizOriginDot', cx: frame.cx, cy: frame.cy, r: 3 }))
        }
        const anchor = labelX < 70 ? 'start' : labelX > 290 ? 'end' : 'middle'
        children.push(
          h(
            'text',
            { key: `vector-label-${index}`, className: `lc-vizVectorLabel ${series}`, x: labelX, y: labelY, textAnchor: anchor },
            vector.name,
          ),
        )
      }

      return h(
        React.Fragment,
        null,
        h(
          'svg',
          {
            className: 'lc-vizSvg',
            viewBox: '0 0 360 360',
            role: 'img',
            'aria-label': `${t('vizVectorAria')}: ${spec.vectors.map((vector) => `${vector.name} = (${vizFormatNumber(vector.components[0])}, ${vizFormatNumber(vector.components[1])})`).join(', ')}`,
          },
          ...children,
        ),
        h(
          'div',
          { className: 'lc-vizLegend' },
          ...spec.vectors.map((vector, index) =>
            h(
              'span',
              { key: `legend-${index}`, className: `lc-vizLegendItem ${vizSeriesClass(index)}` },
              h('span', { className: 'lc-vizSwatch' }),
              `${vector.name} = (${vizFormatNumber(vector.components[0])}, ${vizFormatNumber(vector.components[1])})`,
            ),
          ),
        ),
      )
    }

    function VizTransformCard({ spec, t }) {
      const [draft, setDraft] = React.useState(() => vizDraftMatrix(spec.matrix))
      const parsed = React.useMemo(() => vizParseDraftMatrix(draft, 2, 2), [draft])
      const scene = React.useMemo(() => {
        if (!parsed.ok) return null
        const matrix = parsed.value
        const a = matrix[0][0]
        const b = matrix[0][1]
        const c = matrix[1][0]
        const d = matrix[1][1]
        const det = a * d - b * c
        const maxAbs = Math.max(1, Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d))
        const axis = vizAxisInfo(maxAbs)
        const frame = vizSquareFrame(axis)
        const children = [...frame.children]
        const pointString = (points) => points.map(([x, y]) => `${frame.mapX(x).toFixed(2)},${frame.mapY(y).toFixed(2)}`).join(' ')
        children.push(
          h('polygon', {
            key: 'original-square',
            className: 'lc-vizSquare lc-vizDash lc-vizSeries3',
            points: pointString([[0, 0], [1, 0], [1, 1], [0, 1]]),
          }),
        )
        children.push(
          h('polygon', {
            key: 'image-square',
            className: 'lc-vizSquare lc-vizSquareImage lc-vizSeries1',
            points: pointString([[0, 0], [a, c], [a + b, c + d], [b, d]]),
          }),
        )
        for (const [index, name, image] of [[0, 'e₁', [a, c]], [1, 'e₂', [b, d]]]) {
          const x2 = frame.mapX(image[0])
          const y2 = frame.mapY(image[1])
          const dx = x2 - frame.cx
          const dy = y2 - frame.cy
          const length = Math.hypot(dx, dy)
          const series = index === 0 ? 'lc-vizSeries1' : 'lc-vizSeries2'
          if (length > 0.5) {
            children.push(h('line', { key: `basis-line-${index}`, className: `lc-vizVectorLine ${series}`, x1: frame.cx, y1: frame.cy, x2, y2 }))
            children.push(h('polygon', { key: `basis-head-${index}`, className: `lc-vizVectorHead ${series}`, points: vizArrowHead(frame.cx, frame.cy, x2, y2, 8) }))
          }
          children.push(
            h(
              'text',
              {
                key: `basis-label-${index}`,
                className: `lc-vizVectorLabel ${series}`,
                x: x2 + (length > 0.5 ? (dx / length) * 12 : index * 10 + 6),
                y: y2 + (length > 0.5 ? (dy / length) * 12 + 4 : -8),
                textAnchor: drawTextAnchor(x2, frame.cx),
              },
              name,
            ),
          )
        }
        return { matrix, a, b, c, d, det, children }
      }, [parsed])

      const children = [
        h(VizMatrix, {
          key: 'matrix',
          values: draft,
          editable: spec.editable,
          onChange: (r, c, value) => {
            setDraft((previous) => previous.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? value : cell)) : row)))
          },
          t,
        }),
      ]
      if (!parsed.ok) {
        children.push(h('p', { key: 'error', className: 'lc-vizInlineError', role: 'alert' }, parsed.error))
      } else {
        children.push(
          h(
            'svg',
            {
              key: 'plot',
              className: 'lc-vizSvg',
              viewBox: '0 0 360 360',
              role: 'img',
              'aria-label': `${t('vizKindTransform')}: e₁ → (${vizFormatNumber(scene.a)}, ${vizFormatNumber(scene.c)}), e₂ → (${vizFormatNumber(scene.b)}, ${vizFormatNumber(scene.d)})`,
            },
            ...scene.children,
          ),
        )
        children.push(
          h(
            'div',
            { key: 'legend', className: 'lc-vizLegend' },
            h('span', { className: 'lc-vizLegendItem lc-vizSeries3' }, h('span', { className: 'lc-vizSwatch lc-vizSwatchLine' }), t('vizOriginalSquare')),
            h('span', { className: 'lc-vizLegendItem lc-vizSeries1' }, h('span', { className: 'lc-vizSwatch lc-vizSwatchFill' }), t('vizImageSquare')),
            h('span', { className: 'lc-vizLegendItem lc-vizSeries1' }, `${t('vizBasisE1')}: (${vizFormatNumber(scene.a)}, ${vizFormatNumber(scene.c)})`),
            h('span', { className: 'lc-vizLegendItem lc-vizSeries2' }, `${t('vizBasisE2')}: (${vizFormatNumber(scene.b)}, ${vizFormatNumber(scene.d)})`),
          ),
        )
        children.push(
          h(
            'div',
            { key: 'metrics', className: 'lc-vizMetrics' },
            h('span', { className: 'lc-vizMetric' }, `${t('vizDet')}: `, h('b', null, vizFormatNumber(scene.det))),
            h('span', { className: 'lc-vizMetric' }, `${t('vizTransformArea')}: `, h('b', null, `× ${vizFormatNumber(Math.abs(scene.det))}`)),
          ),
        )
      }
      if (spec.editable) {
        children.push(
          h(
            'div',
            { key: 'reset', className: 'lc-vizResetRow' },
            h('p', { className: 'lc-vizHint' }, t('vizEditable')),
            h('button', { type: 'button', className: 'lc-vizBtn', onClick: () => setDraft(vizDraftMatrix(spec.matrix)) }, t('vizReset')),
          ),
        )
      }
      return h(React.Fragment, null, ...children)
    }

    function drawTextAnchor(x, cx) {
      if (x < cx - 90) return 'start'
      if (x > cx + 90) return 'end'
      return 'middle'
    }

    function VizFunctionCard({ spec, t }) {
      const [input, setInput] = React.useState(spec.expression)
      const compiled = React.useMemo(() => compileFunctionExpression(input), [input])
      const plot = React.useMemo(
        () => (compiled.ok ? buildFunctionPlot(compiled, spec.domain, spec.yRange) : null),
        [compiled, spec],
      )
      const rawId = React.useId()
      const clipId = `lc-vizclip-${String(rawId).replace(/[^a-zA-Z0-9_-]/g, '')}`
      const hasCurve = !!plot && plot.ok && plot.segments.length > 0
      const plotChildren = React.useMemo(() => {
        if (!plot || !plot.ok) return []
        const width = 480
        const height = 320
        const padLeft = 48
        const padRight = 16
        const padTop = 16
        const padBottom = 34
        const plotWidth = width - padLeft - padRight
        const plotHeight = height - padTop - padBottom
        const mapX = (value) => padLeft + ((value - plot.xMin) / (plot.xMax - plot.xMin)) * plotWidth
        const mapY = (value) => padTop + ((plot.yMax - value) / (plot.yMax - plot.yMin)) * plotHeight
        const children = [
          h('defs', { key: 'defs' }, h('clipPath', { id: clipId }, h('rect', { x: padLeft, y: padTop, width: plotWidth, height: plotHeight }))),
          h('rect', { key: 'frame', x: padLeft, y: padTop, width: plotWidth, height: plotHeight, className: 'lc-vizPlotFrame' }),
        ]
        const xTicks = vizTicks(plot.xMin, plot.xMax, 6)
        const yTicks = vizTicks(plot.yMin, plot.yMax, 5)
        for (const tick of xTicks) {
          const x = mapX(tick)
          children.push(h('line', { key: `gx-${tick}`, className: 'lc-vizGridLine', x1: x, y1: padTop, x2: x, y2: padTop + plotHeight }))
          children.push(h('text', { key: `tx-${tick}`, className: 'lc-vizAxisText', x, y: height - 11, textAnchor: 'middle' }, vizFormatNumber(tick)))
        }
        for (const tick of yTicks) {
          const y = mapY(tick)
          children.push(h('line', { key: `gy-${tick}`, className: 'lc-vizGridLine', x1: padLeft, y1: y, x2: padLeft + plotWidth, y2: y }))
          children.push(h('text', { key: `ty-${tick}`, className: 'lc-vizAxisText', x: padLeft - 7, y: y + 3, textAnchor: 'end' }, vizFormatNumber(tick)))
        }
        if (plot.yMin <= 0 && plot.yMax >= 0) {
          const y = mapY(0)
          children.push(h('line', { key: 'x-axis', className: 'lc-vizAxisLine', x1: padLeft, y1: y, x2: padLeft + plotWidth, y2: y }))
        }
        if (plot.xMin <= 0 && plot.xMax >= 0) {
          const x = mapX(0)
          children.push(h('line', { key: 'y-axis', className: 'lc-vizAxisLine', x1: x, y1: padTop, x2: x, y2: padTop + plotHeight }))
        }
        if (plot.segments.length > 0) {
          const d = plot.segments
            .map((segment) => segment.map((point, index) => `${index === 0 ? 'M' : 'L'}${mapX(point.x).toFixed(2)} ${mapY(point.y).toFixed(2)}`).join(' '))
            .join(' ')
          children.push(h('g', { key: 'curve', clipPath: `url(#${clipId})` }, h('path', { className: 'lc-vizPlotPath lc-vizSeries1', d })))
        }
        return children
      }, [plot, clipId])

      const helpers = []
      if (!compiled.ok) {
        helpers.push(h('p', { key: 'error', className: 'lc-vizInlineError', role: 'alert' }, `${t('vizFunctionError')} ${compiled.error}`))
      } else if (plot && !plot.ok) {
        helpers.push(h('p', { key: 'error', className: 'lc-vizInlineError', role: 'alert' }, `${t('vizFunctionError')} ${plot.error}`))
      } else if (!hasCurve) {
        helpers.push(h('p', { key: 'empty', className: 'lc-vizInlineError', role: 'alert' }, t('vizFunctionEmpty')))
      }
      if (hasCurve) {
        helpers.push(
          h(
            'div',
            { key: 'info', className: 'lc-vizExprInfo' },
            `${t('vizFunctionDomain')}: [${vizFormatNumber(plot.xMin)}, ${vizFormatNumber(plot.xMax)}]`,
          ),
        )
      }

      return h(
        React.Fragment,
        null,
        h(
          'div',
          { className: 'lc-vizExprRow' },
          h('label', { className: 'lc-vizExprLabel', htmlFor: clipId }, t('vizFunctionExpr')),
          h('input', {
            id: clipId,
            className: 'lc-vizExprInput',
            type: 'text',
            value: input,
            spellCheck: false,
            autoComplete: 'off',
            'aria-label': `${t('vizFunctionExpr')} ${t('vizFunctionHint')}`,
            onChange: (event) => setInput(event.target.value),
          }),
        ),
        h('p', { className: 'lc-vizHint' }, t('vizFunctionHint')),
        ...helpers,
        hasCurve
          ? h(
              'svg',
              { className: 'lc-vizSvg', viewBox: '0 0 480 320', role: 'img', 'aria-label': `${t('vizKindFunction')}: f(x) = ${input}` },
              ...plotChildren,
            )
          : null,
      )
    }

    function VizDerivationCard({ spec, t }) {
      const total = spec.steps.length
      const player = useVizStepper(total)
      const visible = spec.steps.slice(0, player.index + 1)
      return h(
        React.Fragment,
        null,
        h('p', { className: 'lc-vizHint' }, t('vizDerivationHint')),
        h(
          'ol',
          { className: 'lc-vizSteps', 'aria-live': 'polite' },
          ...visible.map((step, index) =>
            h(
              'li',
              { key: `step-${index}`, className: 'lc-vizStepItem' },
              h('span', { className: 'lc-vizStepNo' }, String(index + 1)),
              h('p', { className: 'lc-vizStepFormula' }, step.formula),
              step.note ? h('p', { className: 'lc-vizStepNote' }, step.note) : null,
            ),
          ),
        ),
        h(VizStepControls, {
          t,
          index: player.index,
          total,
          playing: player.playing,
          previous: player.previous,
          next: player.next,
          replay: player.replay,
        }),
      )
    }

    // ---------- javaviz: validated Java execution-visualisation core ----------

    const JAVA_VIZ_LIMITS = Object.freeze({
      fenceChars: 24000,
      codeChars: 6000,
      codeLines: 120,
      title: 80,
      note: 240,
      walkthroughSteps: 24,
      say: 400,
      walkVars: 8,
      traceSteps: 40,
      traceSay: 300,
      traceVars: 12,
      stackDepth: 8,
      io: 120,
      name: 32,
      value: 48,
      type: 32,
      method: 64,
      className: 40,
      classes: 8,
      objects: 6,
      members: 10,
      implements: 6,
      refs: 8,
      callExpr: 120,
      hierarchy: 6,
      resolution: 8,
      outcomeNote: 200,
      executes: 120,
      resultNote: 200,
      errors: 6,
      errMessage: 200,
      errFix: 200,
      errExplain: 400,
      runOutput: 500,
    })

    const JAVAVIZ_KINDS = ['walkthrough', 'trace', 'oop', 'dispatch', 'errors']
    const JV_OUTCOMES = ['overrides', 'inherited', 'declared-here', 'missing']
    const JV_ERROR_KINDS = ['compile', 'runtime', 'logic']

    const jvPlain = (value) => !!value && typeof value === 'object' && !Array.isArray(value)

    function jvRequired(condition, message) {
      if (!condition) throw new Error(message)
    }

    /** Trimmed non-empty string within max, or throws with the JSON path. */
    function jvText(value, path, max) {
      jvRequired(typeof value === 'string' && value.trim() !== '', `${path} 必须是非空字符串`)
      const text = value.trim()
      jvRequired(text.length <= max, `${path} 不能超过 ${max} 个字符`)
      return text
    }

    function jvOptText(value, path, max) {
      if (value === undefined || value === null) return undefined
      return jvText(value, path, max)
    }

    function jvOptBool(value, path) {
      if (value === undefined || value === null) return undefined
      jvRequired(typeof value === 'boolean', `${path} 必须是布尔值`)
      return value
    }

    function jvInt(value, path, min, max) {
      jvRequired(typeof value === 'number' && Number.isInteger(value), `${path} 必须是整数`)
      jvRequired(value >= min && (max === undefined || value <= max), `${path} 必须在 ${min} 到 ${max} 之间`)
      return value
    }

    function jvOptInt(value, path, min, max) {
      if (value === undefined || value === null) return undefined
      return jvInt(value, path, min, max)
    }

    /** Array of trimmed strings, 1..maxItems entries, each within maxLen. */
    function jvTextList(value, path, maxItems, maxLen) {
      jvRequired(Array.isArray(value) && value.length >= 1 && value.length <= maxItems,
        `${path} 必须是 1 到 ${maxItems} 项的数组`)
      return value.map((item, index) => jvText(item, `${path}[${index}]`, maxLen))
    }

    function jvOptTextList(value, path, maxItems, maxLen) {
      if (value === undefined || value === null) return undefined
      if (Array.isArray(value) && value.length === 0) return []
      return jvTextList(value, path, maxItems, maxLen)
    }

    function jvCode(value, path) {
      const code = jvText(value, path, JAVA_VIZ_LIMITS.codeChars)
      const lines = code.split(/\r\n|\r|\n/).length
      jvRequired(lines <= JAVA_VIZ_LIMITS.codeLines, `${path} 不能超过 ${JAVA_VIZ_LIMITS.codeLines} 行`)
      return code
    }

    function jvLineCount(code) {
      return code.split(/\r\n|\r|\n/).length
    }

    function jvLine(value, path, lineCount) {
      return jvInt(value, path, 1, lineCount)
    }

    function jvBase(raw, path) {
      const out = { kind: raw.kind }
      out.title = jvOptText(raw.title, `${path}.title`, JAVA_VIZ_LIMITS.title)
      out.note = jvOptText(raw.note, `${path}.note`, JAVA_VIZ_LIMITS.note)
      return out
    }

    function jvAssertNoExtras(source, allowed, path) {
      for (const key of Object.keys(source)) {
        if (!allowed.includes(key)) throw new Error(`${path} 含不支持的字段 ${key}`)
      }
    }

    function jvVarsEntry(value, path, maxName, maxValue) {
      jvRequired(jvPlain(value), `${path} 必须是对象`)
      jvAssertNoExtras(value, ['name', 'type', 'value', 'changed'], path)
      const out = { name: jvText(value.name, `${path}.name`, maxName || JAVA_VIZ_LIMITS.name) }
      const type = jvOptText(value.type, `${path}.type`, JAVA_VIZ_LIMITS.type)
      if (type !== undefined) out.type = type
      out.value = jvText(value.value, `${path}.value`, maxValue || JAVA_VIZ_LIMITS.value)
      const changed = jvOptBool(value.changed, `${path}.changed`)
      if (changed !== undefined) out.changed = changed
      return out
    }

    function javavizWalkthrough(raw, path) {
      const out = jvBase(raw, path)
      jvAssertNoExtras(raw, ['kind', 'title', 'note', 'code', 'steps'], path)
      out.code = jvCode(raw.code, `${path}.code`)
      const lineCount = jvLineCount(out.code)
      jvRequired(Array.isArray(raw.steps) && raw.steps.length >= 1 && raw.steps.length <= JAVA_VIZ_LIMITS.walkthroughSteps,
        `${path}.steps 必须是 1 到 ${JAVA_VIZ_LIMITS.walkthroughSteps} 步`)
      out.steps = raw.steps.map((step, index) => {
        const stepPath = `${path}.steps[${index}]`
        jvRequired(jvPlain(step), `${stepPath} 必须是对象`)
        jvAssertNoExtras(step, ['lines', 'say', 'vars'], stepPath)
        jvRequired(Array.isArray(step.lines) && step.lines.length >= 1 && step.lines.length <= lineCount,
          `${stepPath}.lines 必须是 1 到 ${lineCount} 个行号`)
        const lines = step.lines.map((line, i) => jvLine(line, `${stepPath}.lines[${i}]`, lineCount))
        const entry = { lines, say: jvText(step.say, `${stepPath}.say`, JAVA_VIZ_LIMITS.say) }
        if (step.vars !== undefined && step.vars !== null) {
          jvRequired(Array.isArray(step.vars) && step.vars.length <= JAVA_VIZ_LIMITS.walkVars,
            `${stepPath}.vars 最多 ${JAVA_VIZ_LIMITS.walkVars} 个`)
          entry.vars = step.vars.map((item, i) => jvVarsEntry(item, `${stepPath}.vars[${i}]`))
        }
        return entry
      })
      return out
    }

    function javavizTrace(raw, path) {
      const out = jvBase(raw, path)
      jvAssertNoExtras(raw, ['kind', 'title', 'note', 'code', 'steps'], path)
      out.code = jvCode(raw.code, `${path}.code`)
      const lineCount = jvLineCount(out.code)
      jvRequired(Array.isArray(raw.steps) && raw.steps.length >= 1 && raw.steps.length <= JAVA_VIZ_LIMITS.traceSteps,
        `${path}.steps 必须是 1 到 ${JAVA_VIZ_LIMITS.traceSteps} 步`)
      out.steps = raw.steps.map((step, index) => {
        const stepPath = `${path}.steps[${index}]`
        jvRequired(jvPlain(step), `${stepPath} 必须是对象`)
        jvAssertNoExtras(step, ['line', 'vars', 'stack', 'say', 'io'], stepPath)
        const entry = { line: jvLine(step.line, `${stepPath}.line`, lineCount) }
        if (step.vars !== undefined && step.vars !== null) {
          jvRequired(Array.isArray(step.vars) && step.vars.length <= JAVA_VIZ_LIMITS.traceVars,
            `${stepPath}.vars 最多 ${JAVA_VIZ_LIMITS.traceVars} 个`)
          entry.vars = step.vars.map((item, i) => jvVarsEntry(item, `${stepPath}.vars[${i}]`))
        }
        if (step.stack !== undefined && step.stack !== null) {
          jvRequired(Array.isArray(step.stack) && step.stack.length >= 1 && step.stack.length <= JAVA_VIZ_LIMITS.stackDepth,
            `${stepPath}.stack 必须是 1 到 ${JAVA_VIZ_LIMITS.stackDepth} 帧`)
          entry.stack = step.stack.map((frame, i) => {
            const framePath = `${stepPath}.stack[${i}]`
            jvRequired(jvPlain(frame), `${framePath} 必须是对象`)
            jvAssertNoExtras(frame, ['method', 'line'], framePath)
            const out2 = { method: jvText(frame.method, `${framePath}.method`, JAVA_VIZ_LIMITS.method) }
            const fl = jvOptInt(frame.line, `${framePath}.line`, 1)
            if (fl !== undefined) out2.line = fl
            return out2
          })
        }
        const say = jvOptText(step.say, `${stepPath}.say`, JAVA_VIZ_LIMITS.traceSay)
        if (say !== undefined) entry.say = say
        const io = jvOptText(step.io, `${stepPath}.io`, JAVA_VIZ_LIMITS.io)
        if (io !== undefined) entry.io = io
        return entry
      })
      return out
    }

    function javavizOop(raw, path) {
      const out = jvBase(raw, path)
      jvAssertNoExtras(raw, ['kind', 'title', 'note', 'classes', 'objects'], path)
      jvRequired(Array.isArray(raw.classes) && raw.classes.length >= 1 && raw.classes.length <= JAVA_VIZ_LIMITS.classes,
        `${path}.classes 必须是 1 到 ${JAVA_VIZ_LIMITS.classes} 个类`)
      const classNames = new Set()
      out.classes = raw.classes.map((cls, index) => {
        const clsPath = `${path}.classes[${index}]`
        jvRequired(jvPlain(cls), `${clsPath} 必须是对象`)
        jvAssertNoExtras(cls, ['name', 'extends', 'implements', 'fields', 'methods', 'note'], clsPath)
        const entry = { name: jvText(cls.name, `${clsPath}.name`, JAVA_VIZ_LIMITS.className) }
        jvRequired(!classNames.has(entry.name), `${clsPath}.name 重复：${entry.name}`)
        classNames.add(entry.name)
        const ext = jvOptText(cls.extends, `${clsPath}.extends`, JAVA_VIZ_LIMITS.className)
        if (ext !== undefined) {
          jvRequired(ext !== entry.name, `${clsPath}.extends 不能是自己`)
          entry.extends = ext
        }
        const impl = jvOptTextList(cls.implements, `${clsPath}.implements`, JAVA_VIZ_LIMITS.implements, JAVA_VIZ_LIMITS.className)
        if (impl !== undefined) entry.implements = impl
        const fields = jvOptTextList(cls.fields, `${clsPath}.fields`, JAVA_VIZ_LIMITS.members, JAVA_VIZ_LIMITS.method)
        if (fields !== undefined) entry.fields = fields
        const methods = jvOptTextList(cls.methods, `${clsPath}.methods`, JAVA_VIZ_LIMITS.members, JAVA_VIZ_LIMITS.method)
        if (methods !== undefined) entry.methods = methods
        const note = jvOptText(cls.note, `${clsPath}.note`, JAVA_VIZ_LIMITS.note)
        if (note !== undefined) entry.note = note
        return entry
      })
      for (const cls of out.classes) {
        if (cls.extends !== undefined) {
          jvRequired(classNames.has(cls.extends), `${cls.name} 的 extends 目标 ${cls.extends} 不在 classes 里`)
        }
      }
      if (raw.objects !== undefined && raw.objects !== null) {
        jvRequired(Array.isArray(raw.objects) && raw.objects.length >= 1 && raw.objects.length <= JAVA_VIZ_LIMITS.objects,
          `${path}.objects 必须是 1 到 ${JAVA_VIZ_LIMITS.objects} 个对象`)
        const objNames = new Set()
        out.objects = raw.objects.map((obj, index) => {
          const objPath = `${path}.objects[${index}]`
          jvRequired(jvPlain(obj), `${objPath} 必须是对象`)
          jvAssertNoExtras(obj, ['name', 'class', 'fields', 'refs'], objPath)
          const entry = {
            name: jvText(obj.name, `${objPath}.name`, JAVA_VIZ_LIMITS.name),
            cls: jvText(obj.class, `${objPath}.class`, JAVA_VIZ_LIMITS.className),
          }
          jvRequired(!objNames.has(entry.name), `${objPath}.name 重复：${entry.name}`)
          objNames.add(entry.name)
          jvRequired(classNames.has(entry.cls), `${objPath}.class ${entry.cls} 不在 classes 里`)
          if (obj.fields !== undefined && obj.fields !== null) {
            jvRequired(Array.isArray(obj.fields) && obj.fields.length <= JAVA_VIZ_LIMITS.members,
              `${objPath}.fields 最多 ${JAVA_VIZ_LIMITS.members} 个`)
            entry.fields = obj.fields.map((item, i) => jvVarsEntry(item, `${objPath}.fields[${i}]`))
          }
          if (obj.refs !== undefined && obj.refs !== null) {
            jvRequired(Array.isArray(obj.refs) && obj.refs.length <= JAVA_VIZ_LIMITS.refs,
              `${objPath}.refs 最多 ${JAVA_VIZ_LIMITS.refs} 条`)
            entry.refs = obj.refs.map((ref, i) => {
              const refPath = `${objPath}.refs[${i}]`
              jvRequired(jvPlain(ref), `${refPath} 必须是对象`)
              jvAssertNoExtras(ref, ['to', 'label'], refPath)
              const target = jvText(ref.to, `${refPath}.to`, JAVA_VIZ_LIMITS.name)
              jvRequired(objNames.has(target) || raw.objects.some((o, oi) => oi > index && jvPlain(o) && o.name === target),
                `${refPath}.to ${target} 必须是本卡片里的对象`)
              const out2 = { to: target }
              const label = jvOptText(ref.label, `${refPath}.label`, JAVA_VIZ_LIMITS.value)
              if (label !== undefined) out2.label = label
              return out2
            })
          }
          return entry
        })
        // refs may point at later objects; re-validate now all names are known
        for (const obj of out.objects) {
          for (const ref of obj.refs || []) {
            jvRequired(objNames.has(ref.to), `对象 ${obj.name} 的引用目标 ${ref.to} 不存在`)
          }
        }
      }
      return out
    }

    function javavizDispatch(raw, path) {
      const out = jvBase(raw, path)
      jvAssertNoExtras(raw, ['kind', 'title', 'note', 'code', 'call', 'hierarchy', 'runtimeClass', 'resolution', 'result'], path)
      const code = jvOptText(raw.code, `${path}.code`, JAVA_VIZ_LIMITS.codeChars)
      if (code !== undefined) {
        jvRequired(jvLineCount(code) <= JAVA_VIZ_LIMITS.codeLines, `${path}.code 不能超过 ${JAVA_VIZ_LIMITS.codeLines} 行`)
        out.code = code
      }
      jvRequired(jvPlain(raw.call), `${path}.call 必须是对象`)
      jvAssertNoExtras(raw.call, ['expr', 'declaredType', 'method'], `${path}.call`)
      out.call = {
        expr: jvText(raw.call.expr, `${path}.call.expr`, JAVA_VIZ_LIMITS.callExpr),
        declaredType: jvText(raw.call.declaredType, `${path}.call.declaredType`, JAVA_VIZ_LIMITS.className),
        method: jvText(raw.call.method, `${path}.call.method`, JAVA_VIZ_LIMITS.method),
      }
      jvRequired(Array.isArray(raw.hierarchy) && raw.hierarchy.length >= 1 && raw.hierarchy.length <= JAVA_VIZ_LIMITS.hierarchy,
        `${path}.hierarchy 必须是 1 到 ${JAVA_VIZ_LIMITS.hierarchy} 层`)
      const hierarchyNames = new Set()
      out.hierarchy = raw.hierarchy.map((layer, index) => {
        const layerPath = `${path}.hierarchy[${index}]`
        jvRequired(jvPlain(layer), `${layerPath} 必须是对象`)
        jvAssertNoExtras(layer, ['class', 'methods', 'overrides'], layerPath)
        const entry = { cls: jvText(layer.class, `${layerPath}.class`, JAVA_VIZ_LIMITS.className) }
        jvRequired(!hierarchyNames.has(entry.cls), `${layerPath}.class 重复：${entry.cls}`)
        hierarchyNames.add(entry.cls)
        const methods = jvOptTextList(layer.methods, `${layerPath}.methods`, JAVA_VIZ_LIMITS.members, JAVA_VIZ_LIMITS.method)
        if (methods !== undefined) entry.methods = methods
        const overrides = jvOptBool(layer.overrides, `${layerPath}.overrides`)
        if (overrides !== undefined) entry.overrides = overrides
        return entry
      })
      out.runtimeClass = jvText(raw.runtimeClass, `${path}.runtimeClass`, JAVA_VIZ_LIMITS.className)
      jvRequired(hierarchyNames.has(out.runtimeClass), `${path}.runtimeClass 必须出现在 hierarchy 里`)
      jvRequired(Array.isArray(raw.resolution) && raw.resolution.length >= 1 && raw.resolution.length <= JAVA_VIZ_LIMITS.resolution,
        `${path}.resolution 必须是 1 到 ${JAVA_VIZ_LIMITS.resolution} 条`)
      out.resolution = raw.resolution.map((step, index) => {
        const stepPath = `${path}.resolution[${index}]`
        jvRequired(jvPlain(step), `${stepPath} 必须是对象`)
        jvAssertNoExtras(step, ['class', 'outcome', 'note'], stepPath)
        const cls = jvText(step.class, `${stepPath}.class`, JAVA_VIZ_LIMITS.className)
        jvRequired(hierarchyNames.has(cls), `${stepPath}.class ${cls} 不在 hierarchy 里`)
        const outcome = jvText(step.outcome, `${stepPath}.outcome`, 20)
        jvRequired(JV_OUTCOMES.includes(outcome), `${stepPath}.outcome 必须是 ${JV_OUTCOMES.join(' / ')}`)
        const entry = { cls, outcome }
        const note = jvOptText(step.note, `${stepPath}.note`, JAVA_VIZ_LIMITS.outcomeNote)
        if (note !== undefined) entry.note = note
        return entry
      })
      if (raw.result !== undefined && raw.result !== null) {
        jvRequired(jvPlain(raw.result), `${path}.result 必须是对象`)
        jvAssertNoExtras(raw.result, ['executes', 'note'], `${path}.result`)
        out.result = { executes: jvText(raw.result.executes, `${path}.result.executes`, JAVA_VIZ_LIMITS.executes) }
        const note = jvOptText(raw.result.note, `${path}.result.note`, JAVA_VIZ_LIMITS.resultNote)
        if (note !== undefined) out.result.note = note
      }
      return out
    }

    function javavizErrors(raw, path) {
      const out = jvBase(raw, path)
      jvAssertNoExtras(raw, ['kind', 'title', 'note', 'code', 'errors', 'runOutput'], path)
      out.code = jvCode(raw.code, `${path}.code`)
      const lineCount = jvLineCount(out.code)
      jvRequired(Array.isArray(raw.errors) && raw.errors.length >= 1 && raw.errors.length <= JAVA_VIZ_LIMITS.errors,
        `${path}.errors 必须是 1 到 ${JAVA_VIZ_LIMITS.errors} 条`)
      out.errors = raw.errors.map((item, index) => {
        const itemPath = `${path}.errors[${index}]`
        jvRequired(jvPlain(item), `${itemPath} 必须是对象`)
        jvAssertNoExtras(item, ['line', 'col', 'kind', 'message', 'fix', 'explain'], itemPath)
        const entry = {
          line: jvLine(item.line, `${itemPath}.line`, lineCount),
          errKind: jvText(item.kind, `${itemPath}.kind`, 12),
          message: jvText(item.message, `${itemPath}.message`, JAVA_VIZ_LIMITS.errMessage),
        }
        jvRequired(JV_ERROR_KINDS.includes(entry.errKind), `${itemPath}.kind 必须是 ${JV_ERROR_KINDS.join(' / ')}`)
        const col = jvOptInt(item.col, `${itemPath}.col`, 1)
        if (col !== undefined) entry.col = col
        const fix = jvOptText(item.fix, `${itemPath}.fix`, JAVA_VIZ_LIMITS.errFix)
        if (fix !== undefined) entry.fix = fix
        const explain = jvOptText(item.explain, `${itemPath}.explain`, JAVA_VIZ_LIMITS.errExplain)
        if (explain !== undefined) entry.explain = explain
        return entry
      })
      const runOutput = jvOptText(raw.runOutput, `${path}.runOutput`, JAVA_VIZ_LIMITS.runOutput)
      if (runOutput !== undefined) out.runOutput = runOutput
      return out
    }

    function javavizNormalize(raw) {
      jvRequired(jvPlain(raw), 'javaviz 数据必须是一个 JSON 对象')
      const kind = jvText(raw.kind, 'kind', 20)
      jvRequired(JAVAVIZ_KINDS.includes(kind), `kind 必须是 ${JAVAVIZ_KINDS.join(' / ')}`)
      if (kind === 'walkthrough') return javavizWalkthrough(raw, 'walkthrough')
      if (kind === 'trace') return javavizTrace(raw, 'trace')
      if (kind === 'oop') return javavizOop(raw, 'oop')
      if (kind === 'dispatch') return javavizDispatch(raw, 'dispatch')
      return javavizErrors(raw, 'errors')
    }

    function parseJavaviz(code) {
      try {
        const text = typeof code === 'string' ? code.trim() : ''
        jvRequired(text !== '', 'javaviz 代码块是空的')
        jvRequired(text.length <= JAVA_VIZ_LIMITS.fenceChars, `javaviz 数据不能超过 ${JAVA_VIZ_LIMITS.fenceChars} 个字符`)
        let raw = null
        try {
          raw = JSON.parse(text)
        } catch (error) {
          return { ok: false, error: `JSON 解析失败：${error && error.message ? error.message : String(error)}` }
        }
        return { ok: true, value: javavizNormalize(raw) }
      } catch (error) {
        return { ok: false, error: error && error.message ? error.message : String(error) }
      }
    }

    const JV_KEYWORDS = new Set(['abstract', 'assert', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class',
      'const', 'continue', 'default', 'do', 'double', 'else', 'enum', 'extends', 'final', 'finally', 'float', 'for',
      'goto', 'if', 'implements', 'import', 'instanceof', 'int', 'interface', 'long', 'native', 'new', 'package',
      'private', 'protected', 'public', 'return', 'short', 'static', 'strictfp', 'super', 'switch', 'synchronized',
      'this', 'throw', 'throws', 'transient', 'try', 'var', 'void', 'volatile', 'while'])
    const JV_TYPES = new Set(['String', 'Object', 'Integer', 'Long', 'Double', 'Float', 'Boolean', 'Character',
      'Byte', 'Short', 'Math', 'System', 'List', 'ArrayList', 'LinkedList', 'HashMap', 'HashSet', 'Scanner',
      'Exception', 'RuntimeException', 'NullPointerException'])
    const JV_LITERALS = new Set(['true', 'false', 'null'])
    const JV_OPERATORS = ['>>>=', '...', '->', '::', '++', '--', '==', '!=', '<=', '>=', '&&', '||', '+=', '-=',
      '*=', '/=', '%=', '&=', '|=', '^=', '>>', '<<', '+', '-', '*', '/', '%', '=', '<', '>', '!', '&', '|', '^',
      '~', '?', ':', ';', ',', '.', '(', ')', '{', '}', '[', ']']

    /**
     * Tiny dependency-free Java lexer for display only. Returns flat tokens
     * {type,text}: kw, type, lit, str, chr, num, annot, comment, id, punct,
     * ws, nl. comment/string tokens may contain newlines; it never throws.
     */
    function javaTokenize(source) {
      const src = typeof source === 'string' ? source : String(source ?? '')
      const tokens = []
      const isIdentStart = (c) => /[A-Za-z_$]/.test(c)
      const isIdentPart = (c) => /[A-Za-z0-9_$]/.test(c)
      let i = 0
      while (i < src.length) {
        const ch = src[i]
        if (ch === '\n') {
          tokens.push({ type: 'nl', text: '\n' })
          i += 1
          if (src[i] === '\r') i += 1
          continue
        }
        if (ch === '\r') {
          tokens.push({ type: 'nl', text: '\r' })
          i += 1
          continue
        }
        if (ch === ' ' || ch === '\t') {
          let j = i
          while (j < src.length && (src[j] === ' ' || src[j] === '\t')) j += 1
          tokens.push({ type: 'ws', text: src.slice(i, j) })
          i = j
          continue
        }
        if (ch === '/' && src[i + 1] === '/') {
          let j = src.indexOf('\n', i)
          if (j === -1) j = src.length
          tokens.push({ type: 'comment', text: src.slice(i, j) })
          i = j
          continue
        }
        if (ch === '/' && src[i + 1] === '*') {
          let j = src.indexOf('*/', i + 2)
          j = j === -1 ? src.length : j + 2
          tokens.push({ type: 'comment', text: src.slice(i, j) })
          i = j
          continue
        }
        if (ch === '"') {
          let j = i + 1
          while (j < src.length) {
            if (src[j] === '\\') {
              j += 2
              continue
            }
            if (src[j] === '"' || src[j] === '\n') {
              j += 1
              break
            }
            j += 1
          }
          tokens.push({ type: 'str', text: src.slice(i, Math.min(j, src.length)) })
          i = j
          continue
        }
        if (ch === "'") {
          let j = i + 1
          while (j < src.length) {
            if (src[j] === '\\') {
              j += 2
              continue
            }
            if (src[j] === "'" || src[j] === '\n') {
              j += 1
              break
            }
            j += 1
          }
          tokens.push({ type: 'chr', text: src.slice(i, Math.min(j, src.length)) })
          i = j
          continue
        }
        if (ch === '@' && isIdentStart(src[i + 1] || '')) {
          let j = i + 1
          while (j < src.length && isIdentPart(src[j])) j += 1
          tokens.push({ type: 'annot', text: src.slice(i, j) })
          i = j
          continue
        }
        if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] || ''))) {
          let j = i
          if (ch === '0' && (src[j + 1] === 'x' || src[j + 1] === 'X')) {
            j += 2
            while (j < src.length && /[0-9a-fA-F_]/.test(src[j])) j += 1
          } else {
            while (j < src.length && /[0-9_]/.test(src[j])) j += 1
            if (src[j] === '.') {
              j += 1
              while (j < src.length && /[0-9_]/.test(src[j])) j += 1
            }
            if (src[j] === 'e' || src[j] === 'E') {
              let k = j + 1
              if (src[k] === '+' || src[k] === '-') k += 1
              if (/[0-9]/.test(src[k] || '')) {
                j = k
                while (j < src.length && /[0-9_]/.test(src[j])) j += 1
              }
            }
          }
          if (/[lLfFdD]/.test(src[j] || '')) j += 1
          tokens.push({ type: 'num', text: src.slice(i, j) })
          i = j
          continue
        }
        if (isIdentStart(ch)) {
          let j = i
          while (j < src.length && isIdentPart(src[j])) j += 1
          const word = src.slice(i, j)
          let type = 'id'
          if (JV_KEYWORDS.has(word)) type = 'kw'
          else if (JV_LITERALS.has(word)) type = 'lit'
          else if (JV_TYPES.has(word)) type = 'type'
          tokens.push({ type, text: word })
          i = j
          continue
        }
        let matched = ''
        for (const op of JV_OPERATORS) {
          if (src.startsWith(op, i) && op.length > matched.length) matched = op
        }
        if (matched) {
          tokens.push({ type: 'punct', text: matched })
          i += matched.length
          continue
        }
        tokens.push({ type: 'id', text: ch })
        i += 1
      }
      return tokens
    }

    function MathVizCard({ spec, t, code }) {
      const labels = {
        matrix: t('vizKindMatrix'),
        gaussian: t('vizKindGaussian'),
        determinant: t('vizKindDeterminant'),
        vector: t('vizKindVector'),
        transform: t('vizKindTransform'),
        function: t('vizKindFunction'),
        derivation: t('vizKindDerivation'),
      }
      const label = labels[spec.kind] || 'mathviz'
      const title = spec.title || label
      let Body = VizMatrixCard
      if (spec.kind === 'gaussian') Body = VizGaussianCard
      else if (spec.kind === 'determinant') Body = VizDeterminantCard
      else if (spec.kind === 'vector') Body = VizVectorCard
      else if (spec.kind === 'transform') Body = VizTransformCard
      else if (spec.kind === 'function') Body = VizFunctionCard
      else if (spec.kind === 'derivation') Body = VizDerivationCard

      return h(
        'section',
        { className: 'lc-viz', 'data-kind': spec.kind, 'aria-label': title },
        h(
          'header',
          { className: 'lc-vizHead' },
          spec.title ? h('span', { className: 'lc-vizBadge' }, label) : null,
          h('h4', { className: 'lc-vizTitle' }, title),
        ),
        spec.note ? h('p', { className: 'lc-vizNote' }, spec.note) : null,
        h('div', { className: 'lc-vizBody' }, h(Body, { key: code, spec, t })),
      )
    }

    function QuizBadgeError({ t, code, error }) {
      const detail = error && error.message ? error.message : error ? String(error) : ''
      return h(
        'section',
        { className: 'lc-viz lc-vizBad', role: 'group', 'aria-label': t('quizInvalidTitle') },
        h('div', { className: 'lc-vizBadHead' }, h('h4', { className: 'lc-vizBadTitle' }, t('quizInvalidTitle'))),
        h('p', { className: 'lc-vizBadDesc' }, t('quizInvalidDesc')),
        detail ? h('p', { className: 'lc-vizBadDetail' }, detail) : null,
        h(
          'details',
          { className: 'lc-vizSource' },
          h('summary', null, t('quizSource')),
          h('pre', null, typeof code === 'string' ? code : ''),
        ),
      )
    }

    const QUIZ_OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

    function QuizChoiceBody({ spec, t, uid, locked, selected, reveal, onSelect }) {
      const choices = spec.kind === 'single'
        ? spec.options.map((option, index) => ({ index, letter: QUIZ_OPTION_LETTERS[index], label: option }))
        : [
          { index: true, letter: '✓', label: t('quizBooleanTrue') },
          { index: false, letter: '✗', label: t('quizBooleanFalse') },
        ]
      return h(
        'div',
        { className: spec.kind === 'single' ? 'lc-quizOptions' : 'lc-quizTFRow', role: 'radiogroup', 'aria-label': spec.question },
        ...choices.map((choice) => {
          const isChosen = selected === choice.index
          let revealMark = null
          if (reveal && locked) {
            if (choice.index === spec.answer) revealMark = 'correct'
            else if (isChosen) revealMark = 'wrong'
          }
          return h(
            'label',
            {
              key: String(choice.index),
              className: 'lc-quizOption',
              'data-locked': locked ? 'true' : 'false',
              'data-reveal': revealMark || undefined,
            },
            h('input', {
              className: 'lc-sr',
              type: 'radio',
              name: `${uid}-q`,
              value: String(choice.index),
              checked: isChosen,
              disabled: locked,
              onChange: () => onSelect(choice.index),
            }),
            h('span', { className: 'lc-quizLetter', 'aria-hidden': 'true' }, choice.letter),
            h('span', { className: 'lc-quizOptionText' }, choice.label),
          )
        }),
      )
    }

    function QuizCard({ spec, t }) {
      const uid = React.useId()
      const choiceKind = spec.kind === 'single' || spec.kind === 'boolean'
      const [selected, setSelected] = React.useState(null)
      const [text, setText] = React.useState('')
      const [attempts, setAttempts] = React.useState(0)
      const [lastResult, setLastResult] = React.useState(null)
      const [showHint, setShowHint] = React.useState(false)
      const [showReveal, setShowReveal] = React.useState(false)
      const [inputNotice, setInputNotice] = React.useState('')

      const submitted = lastResult !== null
      const currentInput = choiceKind ? selected : text

      const reset = () => {
        setSelected(null)
        setText('')
        setLastResult(null)
        setShowHint(false)
        setShowReveal(false)
        setInputNotice('')
      }

      const submit = () => {
        const graded = gradeQuizAnswer(spec, currentInput)
        if (graded === null) {
          setInputNotice(t('quizMalformedInput'))
          return
        }
        setInputNotice('')
        setAttempts((count) => count + 1)
        setLastResult(graded)
      }

      const children = []
      children.push(h('p', { key: 'question', className: 'lc-quizQuestion' }, spec.question))
      if (spec.note) children.push(h('p', { key: 'note', className: 'lc-vizNote' }, spec.note))

      if (choiceKind) {
        children.push(
          h(QuizChoiceBody, {
            key: 'choices',
            spec,
            t,
            uid,
            locked: submitted,
            selected,
            reveal: showReveal,
            onSelect: (index) => {
              if (!submitted) setSelected(index)
            },
          }),
        )
        if (!submitted) {
          children.push(
            h(
              'div',
              { key: 'submitRow', className: 'lc-quizActions' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'lc-vizBtn lc-vizBtnPrimary',
                  disabled: selected === null,
                  onClick: submit,
                },
                t('quizSubmit'),
              ),
            ),
          )
        }
      } else {
        children.push(
          h(
            'form',
            {
              key: 'input',
              className: 'lc-quizInputRow',
              onSubmit: (event) => {
                event.preventDefault()
                if (!submitted) submit()
              },
            },
            h('input', {
              className: 'lc-quizInput',
              type: 'text',
              value: submitted ? quizInputDisplay(spec, currentInput) : text,
              placeholder: t('quizInputPlaceholder'),
              spellCheck: false,
              autoComplete: 'off',
              disabled: submitted,
              'aria-label': `${t(spec.kind === 'calc' ? 'quizKindCalc' : 'quizKindBlank')}: ${spec.question}`,
              onChange: (event) => {
                setText(event.target.value)
                if (inputNotice) setInputNotice('')
              },
            }),
            h(
              'button',
              { type: 'submit', className: 'lc-vizBtn lc-vizBtnPrimary', disabled: submitted || !text.trim() },
              t('quizSubmit'),
            ),
          ),
        )
        if (spec.kind === 'calc') children.push(h('p', { key: 'calchint', className: 'lc-vizHint' }, t('quizCalcHint')))
      }

      if (inputNotice) children.push(h('p', { key: 'notice', className: 'lc-vizInlineError', role: 'alert' }, inputNotice))

      if (submitted) {
        children.push(
          h(
            'div',
            { key: 'result', className: 'lc-quizResult', 'data-correct': lastResult ? 'true' : 'false', role: 'status' },
            h('span', { className: 'lc-quizResultMark', 'aria-hidden': 'true' }, lastResult ? '✓' : '✗'),
            h('span', null, lastResult ? t('quizCorrect') : t('quizIncorrect')),
            h('span', { className: 'lc-quizResultMeta' }, `${t('quizAttemptPrefix')}${attempts}${t('quizAttemptSuffix')}`),
          ),
        )
        const actionButtons = []
        actionButtons.push(
          h('button', { key: 'retry', type: 'button', className: 'lc-vizBtn', onClick: reset }, t('quizRetry')),
        )
        if (spec.hint && !lastResult && !showHint) {
          actionButtons.push(
            h('button', { key: 'hint', type: 'button', className: 'lc-vizBtn', onClick: () => setShowHint(true) }, t('quizShowHint')),
          )
        }
        if (!showReveal && (spec.explanation || !lastResult)) {
          actionButtons.push(
            h('button', { key: 'reveal', type: 'button', className: 'lc-vizBtn', onClick: () => setShowReveal(true) }, t('quizShowReveal')),
          )
        }
        children.push(h('div', { key: 'actions', className: 'lc-quizActions' }, ...actionButtons))
        if (showHint && spec.hint) {
          children.push(
            h(
              'div',
              { key: 'hint', className: 'lc-quizReveal', 'data-tone': 'hint' },
              h('span', { className: 'lc-quizRevealLabel' }, t('quizHintLabel')),
              h('p', { className: 'lc-quizRevealBody' }, spec.hint),
            ),
          )
        }
        if (showReveal) {
          if (!lastResult) {
            children.push(
              h(
                'div',
                { key: 'ref', className: 'lc-quizReveal', 'data-tone': 'answer' },
                h('span', { className: 'lc-quizRevealLabel' }, t('quizReferenceAnswer')),
                h('p', { className: 'lc-quizRevealBody' }, quizReferenceText(spec)),
              ),
            )
          }
          if (spec.explanation) {
            children.push(
              h(
                'div',
                { key: 'explain', className: 'lc-quizReveal' },
                h('span', { className: 'lc-quizRevealLabel' }, t('quizExplanation')),
                h('p', { className: 'lc-quizRevealBody' }, spec.explanation),
              ),
            )
          }
        }
      }

      children.push(h('p', { key: 'footer', className: 'lc-quizFooter' }, t('quizFooterNote')))

      const kindLabel = t(QUIZ_KIND_LABELS[spec.kind] || 'quizKindBlank')
      return h(
        'section',
        { className: 'lc-viz lc-quiz', 'data-kind': spec.kind, 'aria-label': spec.title || kindLabel },
        h(
          'header',
          { className: 'lc-vizHead' },
          h('span', { className: 'lc-vizBadge' }, kindLabel),
          spec.title ? h('h4', { className: 'lc-vizTitle' }, spec.title) : null,
        ),
        h('div', { className: 'lc-vizBody' }, ...children),
      )
    }

    function QuizFenceLayer(props) {
      const code = typeof props.code === 'string' ? props.code : ''
      const t = vizTranslator(props.t)
      const parsed = React.useMemo(() => parseQuiz(code), [code])
      if (props.streaming) return props.children
      if (!parsed.ok) return h(QuizBadgeError, { t, code, error: parsed.error })
      return h(VizErrorBoundary, { t, code, fallbackTitle: t('quizInvalidTitle'), fallbackDesc: t('quizInvalidDesc') }, h(QuizCard, { key: code, spec: parsed.value, t }))
    }

    // ---------- javaviz cards ----------

    /** Turn javaTokenize output into per-line token arrays for rendering. */
    function jvSplitLines(tokens) {
      const lines = [[]]
      for (const token of tokens) {
        if (token.type === 'nl') {
          lines.push([])
          continue
        }
        if (token.text.indexOf('\n') !== -1) {
          const parts = token.text.split(/\r\n|\r|\n/)
          parts.forEach((part, index) => {
            if (index > 0) lines.push([])
            if (part) lines[lines.length - 1].push({ type: token.type, text: part })
          })
          continue
        }
        if (token.type !== 'ws' || token.text) lines[lines.length - 1].push(token)
      }
      return lines
    }

    function JavaCodeBlock({ code, highlight, current, errorKinds, ariaLabel }) {
      const lines = React.useMemo(() => jvSplitLines(javaTokenize(code)), [code])
      const active = highlight instanceof Set ? highlight : new Set(highlight || [])
      const errMap = errorKinds instanceof Map ? errorKinds : new Map(Object.entries(errorKinds || {}))
      return h(
        'div',
        { className: 'lc-jvCode', role: 'img', 'aria-label': ariaLabel },
        ...lines.map((tokens, index) => {
          const number = index + 1
          const errKind = errMap.get(number) || errMap.get(String(number))
          return h(
            'div',
            {
              key: number,
              className: 'lc-jvLine',
              'data-hl': active.has(number) ? 'true' : 'false',
              'data-cur': current === number ? 'true' : 'false',
              'data-err': errKind ? 'true' : 'false',
              'data-ekind': errKind || undefined,
            },
            h('span', { className: 'lc-jvGutter', 'aria-hidden': 'true' }, String(number)),
            h(
              'span',
              { className: 'lc-jvText' },
              tokens.length === 0
                ? ' '
                : tokens.map((token, i) => h('span', { key: i, className: `lc-jv-${token.type}` }, token.text)),
            ),
          )
        }),
      )
    }

    function JavaVarChips({ vars, t }) {
      if (!vars || vars.length === 0) return null
      return h(
        'div',
        { className: 'lc-jvVars' },
        h('span', { className: 'lc-jvSec' }, t('javavizVars')),
        ...vars.map((item, index) => h(
          'span',
          { key: index, className: 'lc-jvVar', 'data-changed': item.changed ? 'true' : 'false' },
          h('span', { className: 'lc-jvVarName' }, item.name),
          item.type ? h('span', { className: 'lc-jvVarType' }, item.type) : null,
          h('span', { className: 'lc-jvVarValue' }, item.value),
        )),
      )
    }

    function JavaStackBar({ stack, t }) {
      if (!stack || stack.length === 0) return null
      const frames = [...stack].reverse()
      return h(
        'div',
        { className: 'lc-jvStack' },
        h('span', { className: 'lc-jvSec' }, t('javavizStack')),
        ...frames.map((frame, index) => h(
          'div',
          { key: index, className: 'lc-jvFrame', 'data-top': index === 0 ? 'true' : 'false' },
          frame.method,
          typeof frame.line === 'number' ? h('span', { className: 'lc-jvFrameLine' }, `:${frame.line}`) : null,
        )),
      )
    }

    function JvStepPlayer({ total, player, children }) {
      return h(
        React.Fragment,
        null,
        ...children,
        h(VizStepControls, {
          t: player.t,
          index: player.index,
          total,
          playing: player.playing,
          previous: player.previous,
          next: player.next,
          replay: player.replay,
        }),
      )
    }

    function JvWalkthroughCard({ spec, t }) {
      const player = useVizStepper(spec.steps.length)
      const step = spec.steps[player.index]
      return h(
        'div',
        { className: 'lc-jv' },
        h(JavaCodeBlock, {
          code: spec.code,
          highlight: new Set(step.lines),
          errorKinds: null,
          ariaLabel: t('javavizCode'),
        }),
        h(
          'div',
          { key: `s${player.index}`, className: 'lc-jvSayPanel' },
          h('p', { className: 'lc-jvSay' }, step.say),
          step.vars ? h(JavaVarChips, { vars: step.vars, t }) : null,
        ),
        h(VizStepControls, {
          t,
          index: player.index,
          total: spec.steps.length,
          playing: player.playing,
          previous: player.previous,
          next: player.next,
          replay: player.replay,
        }),
      )
    }

    function JvTraceCard({ spec, t }) {
      const player = useVizStepper(spec.steps.length)
      const step = spec.steps[player.index]
      return h(
        'div',
        { className: 'lc-jv' },
        h(
          'div',
          { key: `s${player.index}`, className: 'lc-jvGrid' },
          h(JavaCodeBlock, {
            code: spec.code,
            highlight: [step.line],
            current: step.line,
            errorKinds: null,
            ariaLabel: t('javavizCode'),
          }),
          h(
            'div',
            { className: 'lc-jvSide' },
            h(JavaVarChips, { vars: step.vars, t }),
            h(JavaStackBar, { stack: step.stack, t }),
          ),
        ),
        step.say ? h('p', { className: 'lc-jvSay' }, step.say) : null,
        step.io ? h('pre', { className: 'lc-jvIo' }, step.io) : null,
        h(VizStepControls, {
          t,
          index: player.index,
          total: spec.steps.length,
          playing: player.playing,
          previous: player.previous,
          next: player.next,
          replay: player.replay,
        }),
      )
    }

    function JvOopCard({ spec, t }) {
      const objects = spec.objects || []
      return h(
        'div',
        { className: 'lc-jv lc-jvGrid' },
        h(
          'div',
          null,
          h('p', { className: 'lc-jvSec' }, t('javavizClasses')),
          ...spec.classes.map((cls, index) => h(
            'div',
            { key: index, className: 'lc-jvClass' },
            h('div', { className: 'lc-jvClassName' }, cls.name),
            cls.extends
              ? h('div', { className: 'lc-jvClassMeta' }, `${t('javavizExtends')} ${cls.extends}`)
              : null,
            cls.implements && cls.implements.length
              ? h('div', { className: 'lc-jvClassMeta' }, `implements ${cls.implements.join(', ')}`)
              : null,
            cls.fields && cls.fields.length
              ? h('div', { className: 'lc-jvMembers' }, h('span', { className: 'lc-jvMemberSec' }, t('javavizFields')), ...cls.fields.map((m, i) => h('div', { key: `f${i}`, className: 'lc-jvMember' }, m)))
              : null,
            cls.methods && cls.methods.length
              ? h('div', { className: 'lc-jvMembers' }, h('span', { className: 'lc-jvMemberSec' }, t('javavizMethods')), ...cls.methods.map((m, i) => h('div', { key: `m${i}`, className: 'lc-jvMember' }, m)))
              : null,
            cls.note ? h('div', { className: 'lc-jvClassNote' }, cls.note) : null,
          )),
        ),
        objects.length
          ? h(
            'div',
            null,
            h('p', { className: 'lc-jvSec' }, t('javavizObjects')),
            ...objects.map((obj, index) => h(
              'div',
              { key: index, className: 'lc-jvObj' },
              h('div', { className: 'lc-jvObjName' }, obj.name, h('span', { className: 'lc-jvObjType' }, obj.cls)),
              obj.fields && obj.fields.length
                ? h('div', { className: 'lc-jvObjFields' }, ...obj.fields.map((f, i) => h('span', { key: i, className: 'lc-jvVar' }, h('span', { className: 'lc-jvVarName' }, f.name), h('span', { className: 'lc-jvVarValue' }, f.value))))
                : null,
              obj.refs && obj.refs.length
                ? h('div', { className: 'lc-jvRefs' }, ...obj.refs.map((r, i) => h('span', { key: i, className: 'lc-jvRef' }, `→ ${r.to}${r.label ? ` (${r.label})` : ''}`)))
                : null,
            )),
          )
          : null,
      )
    }

    function JvDispatchCard({ spec, t }) {
      const resolutionByClass = new Map()
      for (const item of spec.resolution) {
        if (!resolutionByClass.has(item.cls)) resolutionByClass.set(item.cls, item)
      }
      let hitClass = null
      for (const layer of spec.hierarchy) {
        const outcome = resolutionByClass.get(layer.cls)
        if (outcome && (outcome.outcome === 'overrides' || outcome.outcome === 'declared-here')) {
          hitClass = layer.cls
          break
        }
      }
      return h(
        'div',
        { className: 'lc-jv' },
        h(
          'div',
          { className: 'lc-jvCallRow' },
          h('span', { className: 'lc-jvCall' }, spec.call.expr),
          h('span', { className: 'lc-jvCallMeta' }, `${t('javavizDeclared')} ${spec.call.declaredType}`),
          h('span', { className: 'lc-jvCallMeta' }, `${t('javavizRuntime')} ${spec.runtimeClass}`),
        ),
        spec.code
          ? h(JavaCodeBlock, { code: spec.code, highlight: null, errorKinds: null, ariaLabel: t('javavizCode') })
          : null,
        h(
          'div',
          { className: 'lc-jvChain' },
          h('p', { className: 'lc-jvSec' }, t('javavizSearchOrder')),
          ...spec.hierarchy.map((layer, index) => {
            const outcome = resolutionByClass.get(layer.cls)
            const hit = layer.cls === hitClass
            return h(
              'div',
              { key: index, className: 'lc-jvChainItem', 'data-hit': hit ? 'true' : 'false', 'data-outcome': outcome ? outcome.outcome : 'missing' },
              h('span', { className: 'lc-jvChainClass' }, layer.cls),
              layer.methods && layer.methods.length ? h('span', { className: 'lc-jvChainMethods' }, layer.methods.join(' · ')) : null,
              outcome && outcome.outcome !== 'missing' ? h('span', { className: 'lc-jvChainOutcome' }, outcome.outcome === 'overrides' || outcome.outcome === 'declared-here' ? t('javavizHit') : outcome.outcome) : null,
              outcome && outcome.note ? h('span', { className: 'lc-jvChainNote' }, outcome.note) : null,
              hit ? h('span', { className: 'lc-jvChainHitMark', 'aria-hidden': 'true' }, '✓') : null,
            )
          }),
        ),
        spec.result
          ? h(
            'div',
            { className: 'lc-jvResult' },
            h('span', { className: 'lc-jvSec' }, t('javavizExecutes')),
            h('span', { className: 'lc-jvCall' }, spec.result.executes),
            spec.result.note ? h('p', { className: 'lc-jvSay' }, spec.result.note) : null,
          )
          : null,
      )
    }

    function JvErrorsCard({ spec, t }) {
      const errorKinds = new Map()
      for (const item of spec.errors) {
        if (!errorKinds.has(item.line)) errorKinds.set(item.line, item.errKind)
      }
      const kindLabel = {
        compile: t('javavizErrCompile'),
        runtime: t('javavizErrRuntime'),
        logic: t('javavizErrLogic'),
      }
      return h(
        'div',
        { className: 'lc-jv' },
        h(JavaCodeBlock, { code: spec.code, highlight: null, errorKinds, ariaLabel: t('javavizCode') }),
        h(
          'div',
          { className: 'lc-jvErrList' },
          ...spec.errors.map((item, index) => h(
            'div',
            { key: index, className: 'lc-jvErr', 'data-ekind': item.errKind },
            h(
              'div',
              { className: 'lc-jvErrHead' },
              h('span', { className: 'lc-jvErrKind' }, kindLabel[item.errKind] || item.errKind),
              h('span', { className: 'lc-jvErrLine' }, `${t('javavizErrLine')}${item.line}${t('javavizErrLineSuffix')}${item.col ? `:${item.col}` : ''}`),
            ),
            h('p', { className: 'lc-jvErrMsg' }, item.message),
            item.fix ? h('p', { className: 'lc-jvErrFix' }, h('span', { className: 'lc-jvErrLabel' }, t('javavizFix')), item.fix) : null,
            item.explain ? h('p', { className: 'lc-jvErrWhy' }, h('span', { className: 'lc-jvErrLabel' }, t('javavizWhy')), item.explain) : null,
          )),
        ),
        spec.runOutput
          ? h('div', { className: 'lc-jvRunOut' }, h('p', { className: 'lc-jvSec' }, t('javavizRunOutput')), h('pre', { className: 'lc-jvIo' }, spec.runOutput))
          : null,
      )
    }

    function JavaVizCard({ spec, t, code }) {
      const labels = {
        walkthrough: t('javavizKindWalkthrough'),
        trace: t('javavizKindTrace'),
        oop: t('javavizKindOop'),
        dispatch: t('javavizKindDispatch'),
        errors: t('javavizKindErrors'),
      }
      const label = labels[spec.kind] || 'javaviz'
      const title = spec.title || label
      let Body = JvWalkthroughCard
      if (spec.kind === 'trace') Body = JvTraceCard
      else if (spec.kind === 'oop') Body = JvOopCard
      else if (spec.kind === 'dispatch') Body = JvDispatchCard
      else if (spec.kind === 'errors') Body = JvErrorsCard

      return h(
        'section',
        { className: 'lc-viz lc-jvCard', 'data-kind': spec.kind, 'aria-label': title },
        h(
          'header',
          { className: 'lc-vizHead' },
          h('span', { className: 'lc-vizBadge' }, label),
          spec.title ? h('h4', { className: 'lc-vizTitle' }, title) : null,
        ),
        spec.note ? h('p', { className: 'lc-vizNote' }, spec.note) : null,
        h('div', { className: 'lc-vizBody' }, h(Body, { key: code, spec, t })),
        h('p', { className: 'lc-jvDemo' }, t('javavizDemoNote')),
      )
    }

    function JavavizFenceLayer(props) {
      const code = typeof props.code === 'string' ? props.code : ''
      const t = vizTranslator(props.t)
      const parsed = React.useMemo(() => parseJavaviz(code), [code])
      if (props.streaming) return props.children
      if (!parsed.ok) {
        return h(VizBadgeError, { t, code, error: parsed.error, title: t('javavizInvalidTitle'), desc: t('javavizInvalidDesc') })
      }
      return h(
        VizErrorBoundary,
        { t, code, fallbackTitle: t('javavizInvalidTitle'), fallbackDesc: t('javavizInvalidDesc') },
        h(JavaVizCard, { key: code, spec: parsed.value, t, code }),
      )
    }

    function MathVizFenceLayer(props) {
      const code = typeof props.code === 'string' ? props.code : ''
      const t = vizTranslator(props.t)
      const parsed = React.useMemo(() => parseMathViz(code), [code])
      if (props.streaming) return props.children
      if (!parsed.ok) return h(VizBadgeError, { t, code, error: parsed.error })
      return h(VizErrorBoundary, { t, code }, h(MathVizCard, { spec: parsed.value, t, code }))
    }

    const learningCompanionTestApi = {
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
      parseQuiz,
      gradeQuizAnswer,
      normalizeBlankText,
      quizParseConstant,
      quizReferenceText,
      quizInputDisplay,
      parseJavaviz,
      javaTokenize,
      JAVA_VIZ_LIMITS,
    }

    return {
      inject: ['slots', 'locale'],
      __test: learningCompanionTestApi,
      apply(ctx) {
        const NS = 'learningCompanion'
        ctx.effect(
          () => ctx.locale.register(NS, { zh, en }),
          'learning-companion: locale',
        )
        const controller = createController()
        ctx.effect(
          () => () => controller.dispose(),
          'learning-companion: controller',
        )
        ctx.slots.inject('conversation.composer.dock', () =>
          ctx.slots.register(
            {
              name: 'conversation.composer.dock',
              id: 'learning-companion',
              order: 40,
              locale: NS,
              inject: () => ({ controller }),
            },
            Dock,
          ),
        )
        ctx.slots.inject('conversation.chat.markdown.fence', () =>
          ctx.slots.register(
            {
              name: 'conversation.chat.markdown.fence',
              key: 'mathviz',
              id: '@local/learning-companion/fence/mathviz',
              locale: NS,
            },
            MathVizFenceLayer,
          ),
        )
        ctx.slots.inject('conversation.chat.markdown.fence', () =>
          ctx.slots.register(
            {
              name: 'conversation.chat.markdown.fence',
              key: 'quiz',
              id: '@local/learning-companion/fence/quiz',
              locale: NS,
            },
            QuizFenceLayer,
          ),
        )
        ctx.slots.inject('conversation.chat.markdown.fence', () =>
          ctx.slots.register(
            {
              name: 'conversation.chat.markdown.fence',
              key: 'javaviz',
              id: '@local/learning-companion/fence/javaviz',
              locale: NS,
            },
            JavavizFenceLayer,
          ),
        )
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            {
              name: 'shell.overlay',
              id: 'learning-companion-settings',
              order: 90,
              locale: NS,
              inject: () => ({ controller }),
            },
            Overlay,
          ),
        )
      },
    }
  },
})
