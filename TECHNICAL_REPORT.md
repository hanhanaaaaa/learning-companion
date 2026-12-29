# Learning Companion 技术报告（第三阶段）

- 更新时间：2026-12-29
- 对应宿主：DeepSeek Harness `0.3.0-rc.5`
- 对应插件：`@local/learning-companion` `0.3.0`
- 本阶段范围：自然教学人格、三种讲解风格、动态系统提示词注入、原生教学 Skill；不包含第四阶段的可视化、互动练习卡或学习进度。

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

- 第四阶段：LaTeX 数学可视化组件、矩阵高斯消元逐步演示等。
- 第五阶段：互动题卡、判题、错题重练。
- 第六阶段：Java 可视化。
- 第七阶段：学习记录与掌握状态。
- 第八阶段：重新启动 Harness 的整机验收、稳定性与兼容性。
- 等 ChatGPT 审查后再进入下一阶段；本阶段按约定暂停。
