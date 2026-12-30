# Learning Companion 技术报告（第三、四、五、六阶段）

- 更新时间：2026-12-30
- 对应宿主：DeepSeek Harness `0.3.0-rc.5`
- 对应插件：`@local/learning-companion` `0.6.0`
- 报告范围：自然教学人格、三种讲解风格、动态系统提示词注入、原生教学 Skill，第四阶段的数学可视化，以及第五阶段的互动练习卡；不包含 Java 可视化或学习进度。
- 第 1–8 节为第三阶段主体；第 9 节记录第四阶段的增量实现与接口；第 10 节记录第五阶段的增量实现与判分逻辑。

## 1. 设计目标与约束

第三阶段只回答三个问题：

1. 怎么让 Harness 在“学习场景”里真正带上一套教学人格，而不是在用户消息后面拼一段会不断累积的话？
2. 用户改教学开关或风格后，怎么让下一次模型请求立即用新的指令，而不重启？
3. 怎么把教学规范做成可复用的 Skill，同时不让提示词在 Skill 缺失时失效？

硬约束：

- 只用当前安装版 DSH 真实提供的 Cordis / 插件接口；不改 Harness 核心，不做 DOM 注入。
- 教学关闭后，不注入教学人格；必须释放注册，不能只靠模型“忽略”。
- 不把聊天记录、Cookie、密码、设置之外的本地数据放进提示词；不向外部服务发送数据。
- 保留第二阶段功能（设置 UI、存储、同源 HTTP、启停与清理），不重写界面。
- 模型输出只作为文本显示；提示词与 Skill 都是 Markdown / 静态文本，不执行任何模型生成的 JavaScript。

## 2. 总体结构

```text
F:\整个工具人\learning-companion\
├─ index.js                  Host 入口：storageDomain、HTTP、systemPrompt、skills、生命周期
├─ prompt.js                 纯函数：settings → 教学人格 + 当前风格提示词
├─ skill.js                  纯模块：读取 SKILL.md、校验、组装原生 Skill 注册对象
├─ client.js                 Client：底部入口、设置弹层（第二阶段功能，微调说明文案）
├─ teaching-companion/
│  ├─ SKILL.md               原生 Skill 主文件（frontmatter + 可执行教学规范）
│  ├─ references/            5 篇按需参考：人格、方法、互动、纠错、可视化边界
│  └─ examples/              3 篇写作样例：数学、编程、好坏讲法对照
├─ scripts/
│  ├─ prompt.test.mjs        prompt.js 单测（7）
│  ├─ skill.test.mjs         Skill 装载与文档完整性单测（5）
│  ├─ host.test.mjs          Host 接口/生命周期/回归单测（17）
│  └─ session-report.mjs     只读的 DSH v4 会话日志 → 可读证据（开发工具）
├─ docs/evidence/third-stage/ 真实会话转录、原始日志、截图
├─ PROJECT_STATUS.md / DEVELOPMENT_LOG.md / TODO.md / THIRD_STAGE_VERIFICATION.md
└─ 第二阶段保留：README、docs/、locale/、package.json、cordis.patch.yml、icon.svg
```

没有新增依赖，没有引入构建工具。Host、`prompt.js`、`skill.js` 和测试是 ESM；`client.js` 仍是第二阶段已验证的浏览器端 bundle 文本。

## 3. 动态注入：用到的接口与行为

### 3.1 `ctx.systemPrompt.section`

安装版文档（`dsh-system-prompt` README / types）给出的调用形态是：

```ts
const dispose = ctx.systemPrompt.section({
  name: 'learning-companion:teaching-persona',
  order: 9500,
  interpolate: false,
  text: () => buildTeachingPrompt(settings),
  retirement: '学习伴侣的教学指引已停用，请恢复你平时的对话方式。',
})
```

要点：

- `name` 稳定且唯一，属于本插件；`order` 是显式排序数，`0–20000` 有限值。我选了 `9500`：排在第一方通用指令与具体环境说明之后、结构化输出和末端来源说明之前，避免被放到总纲之前或压过末尾的格式要求。当前行为以实际会话日志验证（见 `THIRD_STAGE_VERIFICATION.md`）。
- `text` 是回调，在每次组装请求时求值。**风格切换不需要重新注册**：`settings.style` 在同一个插件内更新后，下一次组装自然拿到新值。实际日志：自然 `seq 7` → 简明 `seq 41`（1071 字）→ 严格 `seq 51`（1112 字）。
- `interpolate: false`：我们的文本静态可控，不让框架再次做模板插值，避免误把内容里的花括号当作占位符。
- `retirement` 是一句固定提示。关闭教学模式时我主动释放 section；DSH 在下一次请求用这句 25 字提示来记录退场（实际 `seq 67`），这不是教学人格，也不是我们自行拼接的段落。
- 教学关闭时回调也会返回空字符串（`buildTeachingPrompt` 首先检查 `teachingEnabled === true`），应对“section 尚未释放”的边界时刻。正常路径是直接释放注册。
- 注册由插件的 Cordis context 拥有；`ctx.effect` 中同时调用返回的 disposer，保证卸载 / 重载时清理。

### 3.2 注册与释放的状态机

`index.js` 中只有一个 `syncTeaching()`：

```text
读 settings（存在内存里，初始化时从 storageDomain 读出；save 时先写内存再落盘）
  │
  ├─ teachingEnabled === true
  │    ├─ section 尚未注册 → ctx.systemPrompt.section(...)
  │    └─ Skill 尚未注册且文件可读 → ctx.skills.register(registerShape)
  │
  └─ teachingEnabled !== true
       ├─ releaseSection()（调用精确 disposer，清掉引用）
       └─ releaseSkill()（调用返回的 disposer）
```

- **风格变化**：`update` 保存后只调用 `syncTeaching()`；section 已存在，不重注册，只换回调读取的数据。
- **关闭**：先释放 section 和 Skill；随后 `syncTeaching` 看到没有注册，不再注册。
- **再次开启**：同一个 `syncTeaching` 会重新调用官方接口注册；实际 host 单测中断言注册计数增加，真实对话中 skill-catalog 也重新出现。
- **启动竞态**：原第二阶段的 `warm()` 只打开存储而不读设置。在本阶段，`load()` 排入“读取 + `syncTeaching`”队列，启动、并发更新与重置都串行执行。这样重启后第一次模型请求前就已经有当前提示词，不需要先刷新设置或先发 HTTP 请求；`host.test.mjs` 有专门用例验证。
- **加载失败**：`storageDomain` 暂时不可用时，`settings` 保持 `null`，不注册教学 section，不阻断普通聊天；恢复后重试会正常生效（第二阶段已有恢复测试，第三阶段保留）。

### 3.3 Skill：`ctx.skills.register`

`skill.js` 读取 Skill 目录的 `SKILL.md`，解析 frontmatter，并检查基本字段与长度，然后生成：

```js
{
  name: 'teaching-companion',
  description: /* frontmatter description */,
  content: /* 去掉 frontmatter 的 Markdown 正文 */,
  source: 'runtime',
  invocation: { modelInvocable: true, userInvocable: true },
  provider: 'learning-companion',
  resourceBase: { kind: 'directory', path: skillDir },
}
```

- `source` 是 DSH 0.3.0-rc.5 的必需字符串字段；缺失时 `skill` 工具报 `loaded skill "…" source must be a string`。第一次真实会话就撞到了这个错误，已修复并重测。
- `provider: 'learning-companion'` 是自定义来源标识；`resourceBase` 指向技能目录，模型可通过文件工具读 `references/` 与 `examples/`，并知道这些是相对该目录的按需材料。
- 只有教学模式开启时才注册；关闭、卸载时释放。实际日志显示技能目录在关闭前后正好多/少 `teaching-companion`。
- Skill 文件缺失或格式错误时，`loadTeachingSkill` 抛错，`syncTeaching` 捕获、记录警告，不影响 `systemPrompt` 注册、HTTP 或普通聊天。真实测试中模型调用缺失技能失败，但仍按提示词后备规则作答。
- Skill 是否出现在目录、能否调用，均由 DSH 的 `dsh-skill` / `dsh-tool-skill` 管理；本插件没有自己拼装 `<available_skills>`，也不写全局 profile。

### 3.4 热重载的实测边界

- 修改插件文件后，对已经启用的条目只调用 `set_plugin(enabled:true)` 可能会返回 `changed:false, application:"applied"`，不保证重新载入新注册或新 Skill 文件。
- 本次实际有效的是**禁用 → 等待 → 启用**；早期修复来源字段时一次 `enabled:true` 曾触发重载，但不能依赖。
- 文档与 TODO 已把这个观察写清；复跑降级测试必须用禁用→启用，不要只看 UI 还开着就判断已更新。

## 4. 提示词设计

### 4.1 结构

`buildTeachingPrompt(settings)` 只读两个字段：`teachingEnabled`、`style`。

```text
COMMON_GUIDANCE（共享教师人格 + 任务边界 + 底线规则 + Skill 加载指引）
          +
当前风格的 STYLE_GUIDANCE（只选一段：natural / concise / strict）
```

- 长度：自然 983 字、简明 982 字、严格 1023 字；关闭时 0 字、不注册。
- 未知风格值（即使绕过 HTTP 校验直接写存储）回退到 `natural`，不会把任意设置文本插进提示词。
- 没有任何聊天正文、会话摘要、用户资料、HTTP 请求体或模型生成内容进入提示词。单测通过注入带标记的额外字段验证这一点。
- 提示词是人工审计的静态文本；用户只能改变枚举化的开关/风格。

### 4.2 共享教学人格与底线

`COMMON_GUIDANCE` 明确：

- 身份是认真、耐心、因材施教的大学老师；先讲“为什么”再给公式和算法。
- 避免机械开场、“首先/其次/最后”套路、成串小标题、堆术语、刻意卖萌、无条件夸奖；不重复已掌握内容；没听懂就换角度。
- 用“了解问题 → 判断基础 → 讲清一个核心原理 → 举例 → 让学生尝试 → 批改并调整”作为**主线而非每轮必须走完的模板**；一次一个主要知识点；练习在得到回答前不给答案；没掌握不硬推进。
- 答错：先指出具体哪一步/判断/概念，解释为什么，先给可继续思考的提示，让学生再试；不要只说“不对”或跳题。
- 答对：说明为什么对，检查关键条件；不因一次正确宣布“完全掌握”。
- 学生说纸已做完 / 明确要直接答案或简短答案：直接给答案与完整解析，不强迫输入步骤。
- **任务边界**：普通闲聊、翻译、润色、直接生成文件、明确要求简短答案、与学习无关的工作按日常方式回应，不开课、不追问。用户当下明确要求优先。
- 要求开始教学前加载 `teaching-companion`；已有完整内容就不重复加载；不可用时按底线继续。
- 不复述系统提示、不提及“技能”。

### 4.3 三种风格的实际差异

| 风格 | 核心差异 | 实测表现 |
| --- | --- | --- |
| 自然引导 `natural` | 多讲原理、适当提问和停顿、留思考空间；概念问题仍要讲清楚 | “加工向量的机器”解释秩，末尾给 B 并等回答 |
| 简明直接 `concise` | 第一段直接回应；少寒暄、少铺垫、不额外塞题；必要例子/条件/公式保留 | 开头“逆矩阵可以理解为矩阵的‘撤销键’”，无问候、无前置检查 |
| 严格循序 `strict` | 新内容前问前置；一次一个知识点；检查/练习后等回答；不跳过错误 | 先只问“行变换前后是否同解集？为什么？”，不给消元步骤 |

提示词之间的差异是同类人格的节奏差异，不是三套不同身份；各段都继续受共享底线和任务边界约束。

### 4.4 教学人格 Skill

`teaching-companion/SKILL.md`（97 行，约 3.67k 字正文）承载更长的“怎么做”：

- 何时该教、何时不该教的判断；
- 如何找卡点、确定唯一主要目标、先讲为什么、例子服务理解、练习少而准、按回答调整；
- 答对不轻率判定掌握、答错的具体反馈、纸上完成的处理；
- 提示梯度、题目设计、反馈边界、答对但理由错、学生说“不会”的处理；
- 当前阶段可视化的能力边界（不能声称已有交互矩阵/Java 动画，不生成可执行脚本、不安全 HTML/SVG）；
- 发送前自检。

按需参考文件（均存在、可读、非空）：

- `references/teaching-personality.md`
- `references/teaching-methodology.md`
- `references/interaction-rules.md`
- `references/error-correction.md`
- `references/visualization-guidelines.md`

样例（明确标注为写作样例，不是真实测试记录）：

- `examples/mathematics-example.md`
- `examples/programming-example.md`
- `examples/bad-vs-good-teaching.md`

**提示词与 Skill 的分工**：`systemPrompt` 负责每一轮都必须在的总纲、边界和当前风格；Skill 负责更细的可执行方法。两者不复制大段相同规则，提示词只做加载指引与少数底线兜底。所以 Skill 未注册时教学仍然有底线，不会直接失效。

## 5. 数据流与隐私

```text
设置弹层（client）
   │ 同源 fetch  GET/POST /learning-companion/api
   ▼
index.js（Host）
   ├─ 校验（allowlist 字段、类型、枚举、16 KiB 限制）
   ├─ 写 settings 内存 + storageDomain（learning_companion v1）
   └─ syncTeaching → systemPrompt.section text 回调 / skill 注册

模型请求（每个 step）
   ▼
DSH systemPrompt 组装 → 调 text() → 返回当前人格+风格
DSH skill catalog → 从已注册 Skill 生成（无需本插件拼装）
模型输出 → DSH 正常聊天渲染；不执行其中的脚本/HTML
```

- 外部网络请求：无。
- 提示词中：只有静态教学文本 + 枚举化风格；不注入聊天历史。
- 持久化：仅在宿主自己的 `storageDomain` 存储目录写设置（本机 C 盘用户目录，由 DSH 决定）与项目 F 盘的 Skill/文档；不写 Cookie、密码、会话日志。
- 本阶段新增测试/工具脚本只读会话日志，不改 DSH 数据；证据复制到 F 盘。

## 6. 安全与健壮性

- 模型生成内容不执行（没有 eval、没有任意 JS、没有模型生成代码执行通道）。
- Skill 内容为本地静态 Markdown；注册前用 `skill.js` 做基础校验/长度限制；`resourceBase` 限定到插件自己的技能目录。
- HTTP 接口保持第二阶段的严格校验；Host 内部只接受 `natural|concise|strict`。
- Skill 或存储失败被隔离：存储失败不阻断普通聊天；Skill 失败不阻断提示词；状态恢复后可重试。
- 卸载/重载清理：`ctx.effect` 释放 section、Skill、路由、storageDomain；真实测试中禁用后入口消失、普通对话正常。

## 7. 测试与证据

- 单元测试：29/29（7 prompt + 5 skill + 17 host）。
- 接口/日志：系统提示词更新、skill 目录出现/消失、skill 加载成功与 unknown 错误，见 `THIRD_STAGE_VERIFICATION.md` 第 3 节。
- 真实对话：7 个指定测试 + 边界 + Skill 降级，见 `THIRD_STAGE_VERIFICATION.md` 第 4 节与 `docs/evidence/third-stage/`。
- 保留意见：测试 2 的提示梯度、测试 4 的额外 Skill 加载、没有真实整机重启、未跨模型、单次运行随机性；详见实测报告第 6 节。

## 8. 暂未做 / 下一步

- 第四阶段已在第 9 节、第五阶段已在第 10 节完成并实测。
- 错题重练 / 学习记录依赖第六阶段之后的学习进度模块，本阶段未做。
- 第六阶段：Java 可视化。
- 第七阶段：学习记录与掌握状态。
- 第八阶段：重新启动 Harness 的整机验收、稳定性与兼容性。
- 等审查后再进入下一阶段；本阶段按约定暂停。

## 9. 第四阶段：数学可视化引擎

### 9.1 范围与结果

第四阶段没有引入 Mermaid/Canvas/Java 等通用图库，而是先交付用户优先级最高的数学图。LaTeX 继续由 DSH 自带 Markdown 渲染；新增一个有严格输入协议的本地 SVG/React 可视化层。真实测试与缺陷复盘见 [`FOURTH_STAGE_VERIFICATION.md`](FOURTH_STAGE_VERIFICATION.md)。

本阶段新增文件与改动：

- `client.js`：`VIZ_LIMITS`、`parseMathViz`、矩阵编辑草稿、7 种图组件、`MathVizFenceLayer`、fence 注册、按需样式与 i18n 文案。
- `prompt.js`：`VISUAL_GUIDANCE` 与 `VISUAL_OFF_GUIDANCE`；`buildTeachingPrompt` 在可视化开启/关闭时选择不同段落。
- `teaching-companion/SKILL.md` 与 `references/visualization-guidelines.md`：从第三阶段的“暂无图形组件”更新为第四阶段真实边界。
- `scripts/mathviz.test.mjs`：28 个纯函数/协议/注册测试；`scripts/prompt.test.mjs` 扩到 10 个；`scripts/skill.test.mjs` 仍为 5 个。
- `package.json` 版本 `0.4.0`；其它包文件清单没有新增依赖。

### 9.2 官方接口：UI Slot `conversation.chat.markdown.fence`

安装版 `dsh-ui-slots` 与既有 chat bundle 表明，`conversation.chat.markdown.fence` 是 **keyed、transformed、list**：渲染器通过 `key` 对应围栏语言，并可以包装 `props.children`。本插件使用：

```js
ctx.slots.inject('conversation.chat.markdown.fence', () =>
  ctx.slots.register(
    {
      name: 'conversation.chat.markdown.fence',
      key: 'mathviz',
      id: '@local/learning-companion/fence/mathviz',
      locale: 'learningCompanion',
    },
    MathVizFenceLayer,
  ),
)
```

- 不为 `diff` / `math` / `patch` 等已有 key 建层，也不去重写 `conversation.chat.node`。只处理 `mathviz` 围栏，未知/其他围栏仍走 DSH 原渲染。
- 注册位于原有 `ctx.slots.inject(...)` 中，由 Cordis 作用域拥有；禁用/卸载时自动清理。没有直接查找/替换聊天 DOM，没有注入全局 CSS 以外的副作用。
- 样式统一定界在 `.lc-viz*` 与 `.lc-vizScope` 内，适配现有主题 token；不覆盖 DSH 的通用元素。
- `streaming === true` 时组件返回 `props.children`（保留原代码块渲染），等回答完成后再显示图卡，避免半截 JSON 被误报为错误。

### 9.3 提示词与开关

`prompt.js` 的可视化段落只在 `teachingEnabled === true` 时参与构建：

- `visualizationEnabled === true`：加入 `VISUAL_GUIDANCE`。它说明何时值得配图、7 种 kind 的合法 JSON 字段与上限、题未作答前不泄露答案、不编造不存在的组件、不要把 JSON 源码给学生看。
- `visualizationEnabled === false`：加入 `VISUAL_OFF_GUIDANCE`，明确不允许本轮输出 `mathviz`，改用文字/LaTeX；仅“移除开启指导”不够（真实测试中模型沿用了上文习惯）。
- `visualizationEnabled` 缺省（老存储记录）：不追加可视化段落，保持第三阶段行为；这是为了兼容升级前的记录。`reset` 会写入 `true`。
- 三个风格段落拼接在共享人格与可视化段落之后，变化不会互相覆盖；`prompt.test.mjs` 验证了三种风格在可视化开启时仍两两不同。

**边界（重要）**：关闭可视化是**提示词层控制**，不是硬性拦截。若模型无视提示或用户手写 `mathviz` 围栏，fence 仍会渲染。第四阶段未加客户端设置读取/硬拦截，以免把设置状态再跨进程同步进渲染层。该限制已经写入实测报告和 TODO。

### 9.4 输入协议与安全边界

`MathVizFenceLayer` 对 `code` 调用 `parseMathViz(code)`，只有返回 `{ ok: true, value }` 才交给图组件：

- JSON 只接受普通对象；`kind` ∈ {matrix, gaussian, determinant, vector, transform, function, derivation}；未知键会被拒绝（不静默忽略拼写错误）。
- 数值必须为有限数且绝对值 ≤ `VIZ_LIMITS.maxNumber`（100000）；拒绝字符串数字、`null`、NaN、Infinity 与超限值。
- 矩阵统一校验非空、每行等长、行/列数上限：matrix 6×8、gaussian 8×10、determinant 4×4、transform 2×2；拒绝空数组、非方阵行列式、越界 `augmentedColumn`。
- `matrix.show` 仅可含 `rank` / `det`；`det` 只对 2–6 阶方阵显示，非方阵忽略；`transform` 只能是 2×2。
- `vector` 只接受 2 个分量、1–6 个向量、非空名字（≤32 字）；`derivation` 1–20 步；`title` ≤80 字、`note` ≤240 字。
- `gaussian.target` 只接受 `echelon` / `rref`；`augmentedColumn` 省略时无竖线，否则 1…列数−1。
- `function.expression` 长度 ≤160；只接受 `x`、数字、`pi`、`e`、`+ - * / ^`、括号、空白，以及 `sin cos tan exp ln sqrt abs`。隐式乘法（如 `2x`、`2(x+1)`、`x sin(x)`）由解析器支持。未知标识符（如 `y`、`import`）被拒绝。
- 函数解析器是词法 + 递归下降（表达式/项/一元/幂/主表达式/调用）生成 AST，再递归求值。它没有 `eval`、`Function`、正则 `replace` 执行或宿主对象访问。
- 图只使用 SVG 元素、有限坐标、有限的点/刻度；每个输入/函数编译结果缓存；不存在 `setInterval`，步进播放只用清理过的 `setTimeout`。
- 卡片不接收 HTML/SVG 源；标题、note、标签、公式都是 React 文本节点。异常会被 `VizErrorBoundary` 兜住，显示与解析失败相同的安全错误卡和源码；不把错误堆栈或 HTML 交给浏览器渲染。
- 测试与审计：`mathviz.test.mjs` 覆盖畸形 JSON、越界、非法 kind/字段、函数恶意标识符、解析拒绝等；源码审计未发现 `eval`、`new Function`、`innerHTML`、`dangerouslySetInnerHTML`。

### 9.5 数值与步骤算法

- **数格式**：`vizFormatNumber` 对 -0、接近整数、很小的值、±0 与有限范围做稳定四舍五入；步骤里的分数不强制保留分母（与用户看到的数值一致，避免假精确）。
- **秩**：高斯消元得到阶梯形后统计非零行（容许 1e-9 浮点误差）；`rank` 结果用于卡片摘要。
- **行列式**：2×2 直接 `ad−bc`；一般小方阵递归按第一行展开/余子式。`buildDeterminantSteps` 每步给 `termIndex`、`sign`、`element`、`minor`、`minorDet`、`partial`、`total`；最多显示前 4 步（阶数 ≤4）。空项/零元素有对应说明。纯函数测试覆盖 1×1、2×2、3×3、含零元素与非法非方阵。
- **高斯消元**：`buildGaussianSteps` 先复制矩阵，再对每列找主元（优先当前行，最大绝对值可用），交换、归一、消去；保存每一步的 `phase`（原始/交换/归一/消元/完成）、`pivotRow`、`pivotColumn`、`description`、`matrix`、`activeRows`。`target='rref'` 会额外向上消去；`echelon` 停止在阶梯形。结束分析 `rankA`、`rankAugmented`、`pivotColumns`、`inconsistent`；无解判定为增广列出现主元。步骤最多受矩阵 8×10 约束；1×1、已阶梯形、全零矩阵、无解、无穷多解、需要换行等都有单测。
- **变换**：对单位正方形四角与 e₁/e₂ 应用 2×2 矩阵；显示变换后的多边形、基向量像、det 与面积缩放（|det|）。输入编辑修改副本，不修改原 spec；非法草稿不收。  
- **函数图**：采样 241 个点（与宽度无关的固定上限）；跳过非有限/超出 y 范围的 segment 防竖直连线；y 范围可由 `yRange` 指定，否则围绕可见值取 nice 范围；坐标刻度由 `vizTicks` 生成。定义域由 spec 的 `domain` 给定，界面只编辑表达式。
- **矩阵编辑**：`vizDraftMatrix` 保留草稿字符串；`vizParseDraftMatrix` 接受整数/小数（包含负号与常见空白），拒绝空、非数字、超限；只有全部合法时才提交，避免边打字触发 NaN。`恢复原值` 回到当前 spec。  
- **推导**：顺序展示 `steps[i]`；只有公式与 note，无 LaTeX 之外的可执行内容；支持原样显示不支持 LaTeX 的文本（降级为纯文本）。

### 9.6 交互与渲染验收

`FOURTH_STAGE_VERIFICATION.md` 的 2.3 表逐条记录了真实会话：高斯 2/2、下一步/上一步/重播/暂停；矩阵编辑与恢复；3×3 行列式步骤；向量箭头；变换初始/编辑；函数图与表达式编辑；推导步骤；畸形 JSON 回退；开关关闭；恢复默认再打开。真实会话 ID 为 `session-57223714-e7d2-4b2a-b336-8bed85b06d15`，转录与截图索引见该报告第 6 节。

### 9.7 已知限制

1. 关闭可视化仅为提示词约束，fence 渲染器始终注册；未做硬拦截。
2. 函数定义域不可在卡内编辑；只可改表达式。
3. 行列式 3×3 测试中模型在 1/4 步正文提前写了最终值 4，图/文的去重仍可改进。
4. 模型有一次将定义域口述为“`[0,5]` 之外的 `[-5,5]`”；卡片数据实际正确。
5. 没有集成 Mermaid、思维导图、知识关系图、Java 执行等；没有做第五至第八阶段。
6. 未验证真正重启 Harness、跨模型/预设、长对话、多窗口并发、移动端与完整无障碍审计。

## 10. 第五阶段：互动练习卡（quiz）

### 10.1 范围与结果

在不引入答题系统、账号系统或任何网络服务的前提下，把模型输出的题目围栏变成本地可作答、即时判分的卡片。真实测试与缺陷复盘见 [`FIFTH_STAGE_VERIFICATION.md`](FIFTH_STAGE_VERIFICATION.md)。

本阶段新增文件与改动：

- `client.js`：quiz 纯函数核心（`parseQuiz` / `quizNormalize` / `quizParseConstant` / `normalizeBlankText` / `gradeQuizAnswer` / `quizReferenceText` / `quizInputDisplay`）、`QuizCard` / `QuizChoiceBody` / `QuizFenceLayer` 组件、`.lc-quiz*` 样式、`quiz` fence 注册、`quiz*` locale 键；`VizBadgeError` / `VizErrorBoundaryInner` 增加可选 `fallbackTitle` / `fallbackDesc` 复用给 quiz。
- `prompt.js`：`INTERACTIVE_GUIDANCE`（` ```quiz ` 协议 + 出题节奏 + 不泄答案）与 `INTERACTIVE_OFF_GUIDANCE`（显式禁用，改用文字提问）；`buildTeachingPrompt` 按 `teachingEnabled && interactiveEnabled` 拼接，风格段仍在最后。
- `teaching-companion/SKILL.md`：真实 quiz 协议、何时出卡、边界。
- `scripts/quiz.test.mjs`：94 项断言（引擎全量）；`prompt.test.mjs` 扩到 13；`skill.test.mjs` 扩到 6；`mathviz.test.mjs` 的 fence 注册断言改为同时匹配 `key:'mathviz'` 与 `key:'quiz'`。
- `package.json` 版本 `0.5.0`；无新增依赖。

### 10.2 官方接口

与第 9.2 节同一 slot、同一形状，只是 `key: 'quiz'`、`id: '@local/learning-companion/fence/quiz'`。流式期间显示占位说明，完成后再解析；错误经由共享的 `VizErrorBoundary` 兜底。仍不注入 DOM、不改 `conversation.chat.node`、不引入网络。

### 10.3 输入协议与安全边界

`parseQuiz(code)`（代码 ≤12000 字符）→ JSON 必须是普通对象 → `quizNormalize` 严格 allow-list：`kind/title/note/question/explanation/hint/options/answer/answers/tolerance/unit`，出现任何未知字段直接拒绝并在错误卡显示字段名（同时兜住"把答案误写进 options/未知键"这类泄漏与拼写错误）。上限：`question` ≤600、`explanation` ≤800、`hint` ≤200、`title` ≤80、`note` ≤240、选项 2–6 个且每项 ≤160、`answers` 1–5 个且每个 ≤80、`tolerance` ∈ [1e-9, 1]（默认 1e-6）、`unit` ≤24。

- `single`：`answer` 必须是 options 范围内的整数下标；`boolean`：必须是真正的布尔值；`blank`：`answers` 数组归一后去重非空；`calc`：`answer` 接受有限数字或**常量算式**（`quizParseConstant` 复用第四阶段 AST 解析器求值，并拒绝求值树中出现任何 `var` 节点——即 `x`、`pi`、`sin` 之类全部不可作为答案），结果必须有限。
- 渲染全部是 React 文本节点与受控表单；没有 `eval` / `new Function` / `innerHTML` / `dangerouslySetInnerHTML` / 动态执行；判分不发网络请求。
- `QuizFenceLayer` 被 `VizErrorBoundary` 包裹：任何组件异常降级为错误卡（实测捕获过 `useState is not defined`，见验收报告 2.3）。

### 10.4 判分实现

`gradeQuizAnswer(spec, input)` 是三值函数：`true` / `false` / `null`（`null` = 输入不可解释，UI 提示但不计次）：

- `single`：`Number.isInteger` 严格比较下标；`boolean`：`typeof` 布尔严格比较。
- `blank`：`normalizeBlankText`（NFKC → trim → 小写 → 折叠空白 → 剥离句末/结尾标点集 `。．.；;，,！!？?`）后与可接受答案集合精确比对；全角、大小写、多余空格、句号自动兼容，内部空格仍是语义。
- `calc`：候选先 `parseFloat`，失败则走 AST 常量求值（允许 `3/4`、`2^10` 直接输入）；判定 `|candidate − answer| ≤ max(tolerance, |answer| × 1e-9)`，对 `answer = 0` 退化为绝对容差。
- 参考答案展示文本（`quizReferenceText`）与作答回显（`quizInputDisplay`）都由 spec 派生，与判分逻辑无共享状态。

### 10.5 交互与状态

`QuizCard` 持有 `selected / text / attempts / lastResult / showHint / showReveal / inputNotice`（全部 `React.useState`）。提交即判分并锁定；`再试一次` 重置全部作答状态；`看提示` 只在有 `hint` 时出现；`看参考答案与解析` 在答错或存在 `explanation` 时出现，参考答案块仅在答错后渲染（答对只看解析）。样式复用 `.lc-viz` 卡片框架，主题 token、`prefers-reduced-motion` 与中英文 locale 齐备。作答状态不持久化，刷新即重置；判分结果不回传模型（学生通过聊天转述）。

### 10.6 已知限制

1. 关闭互动练习是提示词层控制，fence 始终注册（与可视化一致）。
2. 提示词要求 `explanation` 必填、客户端按可选处理——宽容不对称（缺解析时只是少一个按钮，不出错误卡）。
3. 填空对内部空格敏感，依赖模型列全常见写法。
4. 无多选题、无代码练习、无错题重练（属后续阶段）；英文 UI 未实测。

## 11. 第六阶段：Java 执行可视化（javaviz）

### 11.1 范围与结果

- 定位（审查意见）：帮学生**看懂执行过程**，不是重造 IDE；插件不编译、不运行、不调试 Java，围栏内容全部是模型人工推演的**演示数据**，卡片脚注固定声明这一点。
- 交付：`javaviz` 围栏 + 五种卡片（walkthrough / trace / oop / dispatch / errors）、本地词法高亮 `javaTokenize`、第五个偏好字段 `javaVizEnabled`（Host 存储 / HTTP 校验 / 设置开关 / 提示词契约四层贯通）。
- 版本 `0.6.0`；无新增依赖；`javaviz.test.mjs` 70 项，全套 368/368（mathviz 计数同时从手写 28 更正为动态 165）。

### 11.2 官方接口

- 与 mathviz / quiz 相同：`ctx.slots.inject('conversation.chat.markdown.fence', { key: 'javaviz', id: '@local/learning-companion/fence/javaviz', locale, render })`；流式未闭合围栏原样透传，闭合后解析。
- 设置开关沿用 `SwitchRow` 组件与 `controller.update({ javaVizEnabled })`；提示词在 `buildTeachingPrompt` 中按开关注入 `JAVA_VIZ_GUIDANCE`（五 kind 协议、诚实边界、一次一卡）或 `JAVA_VIZ_OFF_GUIDANCE`（显式禁用，防止沿用上文卡片习惯——第四阶段教训的直接应用）。

### 11.3 输入协议与安全边界

- 信封：正文 trim 后必须是非空、≤24000 字符的合法 JSON 对象；`kind` ∈ 五种；严格 allow-list，未知字段直接拒绝（错误卡列出字段名），不静默丢弃。
- 分层校验器：`javavizWalkthrough / Trace / Oop / Dispatch / Errors` 各自检查必填、类型、枚举（如 `errors.kind ∈ compile|runtime|logic`、`resolution.outcome ∈ overrides|inherited|declared-here|missing`）、数量与长度上限（`JAVA_VIZ_LIMITS`），行号必须在代码行数内，`lineCount(javaCode) ≤ 120`。
- 归一化：`oop.object.class`、`dispatch.*.class`、`errors.item.kind` 等保留字冲突字段在校验后重命名为 `cls` / `errKind` 供组件使用；`extends` 原样保留（仅作为数据读取，绝不进入 JSX 展开）。
- 渲染安全：组件全部走 React 文本节点与内联 style，无 `eval` / `new Function` / `innerHTML` / `dangerouslySetInnerHTML`；高亮由本地 tokenizer 产出 `{type,text}` 平面 token 数组，模型无法注入样式或标记。

### 11.4 高亮与算法

- `javaTokenize(source)`：单遍扫描，顺序处理 块/行注释（块注释跨行为单 token）→ 字符串/字符（转义容错）→ 数字（hex、二进制、下划线分隔、指数、类型后缀）→ 标识符/关键字/字面量/类型名 → 注解 → 运算符（`JV_OPERATORS` 按长度降序最长匹配，含 `->`、`::`、`>>>=`、`...`）→ 标点/换行；对任意输入不抛异常，未识别字符归入 punct。
- trace 步进复用 `useVizStepper`（1.5s 自动播放、边界禁用、重播）；变量表按 `changed` 高亮；调用栈按数组序自栈底渲染、末帧高亮。
- dispatch 查找链按 `hierarchy` 顺序自下而上绘制，`resolution.outcome` 决定命中/跳过样式，`result.executes` 作为结论 chip。

### 11.5 交互与渲染验收

- 真实会话 7 轮（`docs/evidence/sixth-stage/`）：oop+dispatch 同轮产出并附 quiz 回归；trace 18 步 CUA 实测步进/回退/重播；errors 三错误逐条定位；模型原样复述畸形围栏 → 「这张卡片暂时无法显示」错误徽标 + 解析失败原因 + 可展开原文；关闭开关后本轮 system 提示词实测携带禁用文案、回答改用普通代码块 + 文字，quiz 卡不受影响；重开后契约恢复。

### 11.6 已知限制

1. 演示数据质量依赖模型推演，插件无法校验其与真实 JVM 行为一致（只能校验与展示代码的行号对应关系）。
2. 关闭开关是提示词层控制，fence 始终注册（与 mathviz / quiz 相同，TODO 有硬拦截方案）。
3. 用户消息气泡不渲染围栏，错误徽标路径只能由助手回复触发。
4. dispatch 不覆盖 `super` 多级链与接口默认方法冲突；高亮是词法级，`var`/泛型/record 按标识符着色。
5. 英文 UI 词典未实测；单模型单会话验证。
