# Learning Companion 开发日志

## 2026-12-29 · 第三阶段：教学人格与动态提示词注入

> 本次只做第三阶段与用户补发的「独立教学人格 Skill」补充任务，不进入第四阶段。第二阶段功能（设置 UI、存储、接口、启停）按原样保留。

### 1. 先读现状、确认官方接口

- 新读当前源码与文档：`index.js`（321 行 → 455 行）、`client.js`（834 行，仅调整两处说明文案）、`docs/DETAIL.md`、`docs/VERIFICATION.md`、`docs/stage-1-feasibility.md`、`package.json`、`scripts/host.test.mjs`。
- 开始时项目里没有 `PROJECT_STATUS.md`、`DEVELOPMENT_LOG.md`、`TECHNICAL_REPORT.md`、`TODO.md`、`THIRD_STAGE_VERIFICATION.md`；这些文档在本阶段按实际实现新建。
- 查安装版 DSH 的 `dsh-system-prompt`、`dsh-skill`、`dsh-tool-skill` 的 README / 类型 / 实现，确认：
  - `ctx.systemPrompt.section({ name, order, text, interpolate?, retirement? })` 真实存在；`text` 回调在每次请求组装时求值；返回精确 disposer。
  - Skill 可由插件用 `ctx.skills.register(...)` 原生注册，目录由 `dsh-tool-skill` 从全局注册表生成；`source` 是必需字符串。
  - 关闭教学时应释放 section 与 Skill；DSH 的 25 字退场提示属于官方退休机制。
- 设计决定：**不开新的平台层**。Host 内只新增 `prompt.js`（纯提示词）与 `skill.js`（Skill 装载），UI 不重写；风格变更不重新注册，改回调读取的数据；关闭/卸载释放注册。

### 2. 实现教学提示词与宿主接入

- 新增 `prompt.js`：
  - `TEACHING_SECTION_NAME = 'learning-companion:teaching-persona'`，`TEACHING_SECTION_ORDER = 9500`。
  - `buildTeachingPrompt(settings)` 读取 `teachingEnabled` / `style`，只接受三个已验证风格；关闭或记录缺失时返回空字符串。
  - 共享 `COMMON_GUIDANCE`：自然教师人格、先为什么后公式、任务边界、答错/答对/纸已完成等底线、Skill 加载指引。
  - 三套 `STYLE_GUIDANCE`：自然引导、简明直接、严格循序；分别强调启发与停顿、直接与缩减铺垫、前置检查与一次一步。
- 修改 `index.js`：
  - `inject` 加入 `systemPrompt` 与 `skills`。
  - 新增 `syncTeaching()`：教学开启时注册 section；Skill 可读时注册教学 Skill；关闭时释放两者。
  - 教学关闭时释放 section，交由 DSH 的 retirement 机制显示 25 字退场提示；不自己拼提示。
  - 将启动读取纳入串行队列，使重启后第一次模型请求之前就已有当前设置；避免初始 load 与用户 update 竞态丢设置。
  - 设置更新/重置在写盘后调用 `syncTeaching()`；风格变更复用已注册 section。
- 修改 `client.js`：只改两处文案（“教学模式与讲解方式已接入对话……”“这两项将在后续阶段接入”），未重写样式/交互/存储。

### 3. 新增原生教学 Skill

- 新建 `teaching-companion/`：
  - `SKILL.md`（97 行，正文约 3.67k 字）：教学判断、主线、表达底线、三风格关系、互动/批改、纠错、可视化边界、参考索引、自检。
  - `references/` 5 篇：teaching-personality / teaching-methodology / interaction-rules / error-correction / visualization-guidelines。
  - `examples/` 3 篇：mathematics-example / programming-example / bad-vs-good-teaching；均标为写作样例，非实测记录。
- 新增 `skill.js`：读 `SKILL.md`，解析 frontmatter，检查必需字段与大小，构造 `ctx.skills.register` 对象（`source:'runtime'`、`provider:'learning-companion'`、`resourceBase` 指向 Skill 目录）。
- 教学关闭时取消 Skill 注册，使其不再出现在模型技能目录中；Skill 缺失不阻止教学提示；恢复后重新出现。

### 4. 测试编写与修复

- 新增 `scripts/prompt.test.mjs`（7 个用例）：覆盖关闭/畸形回退、名称/order、三风格差异、边界条款、未知风格、不插值聊天数据；通过。
- 新增 `scripts/skill.test.mjs`（5 个用例）：真实装载、参考/样例存在可读、frontmatter 解析、缺失降级、声明能力边界；最终通过。
- 扩展 `scripts/host.test.mjs` 到 17 个用例：新增 fake `systemPrompt` / fake `skills`，验证启动先读、实时风格、关闭释放、重开重注册、Skill 注册只在教学开、Skill 错不阻断、卸载清理。
- 过程中真实失败：
  1. 提示词文案更新后旧断言失败 → 断言改为实际文案。
  2. `mkdtempSync('F:\\Temp\\...')` 报 EPERM（测试环境权限） → 改为不落盘的缺失路径，通过。
  3. 真实会话才暴露：Skill 注册缺 `source`，`skill` 工具报 `source must be a string`。补 `source:'runtime'` 并加断言；重新加载后真实加载成功。
  4. 只对已启用插件 `set_plugin(enabled:true)` 不一定重载；缺失 Skill 的第一次尝试因此无效（原目录仍在、仍加载成功）。改为禁用→启用重测。
- 最终单元测试：`prompt 7/7`、`skill 5/5`、`host 17/17`，合计 29/29。

### 5. 实际安装与真实对话测试

- 用 `plugin_manager` 对 `include:learning-companion` 启用 / 禁用；没有手工改 DSH 核心。
- 使用真实 DSH 桌面窗口 + 标准模式新会话，CUA 输入消息与设置，未用假模型。
- 完整测试会话 `session-a6ad73f9…` 依次验证：
  - 自然引导解释矩阵的秩；实际发现新增的 Skill catalog 与“加载技能 teaching-companion”成功；
  - 故意答错 B 的秩，模型指出“非零行 ≠ 彼此独立”、给 R2−2R1 并换 C 再练；
  - 中途从自然切简明，逆矩阵回答立即更直接；
  - 切严格，高斯消元先问前置并停下；
  - 关闭教学，依次得到 25 字退场提示、无技能目录、递归的普通助手回答；
  - 禁用插件后底部入口消失，周末安排请求得到普通回答。
- 额外真实测试：
  - 教学开启时翻译请求只给译文（不上课）；
  - 临时移走 Skill 目录并禁用→启用，新会话带教学人格但无教学 Skill，模型调用得到 unknown 错误后仍按提示词正确回答；恢复目录并再次禁用→启用后技能重新出现；
  - 第一次真实会话的 `source` 错误作为失败证据保留，最终成绩用修复后的会话。
- 所有证据（转录、原始 zstd 日志、SHA-256、截图）在 `docs/evidence/third-stage/`。

### 6. 收尾与状态

- 重新启用最终版插件，恢复默认：教学开启、自然引导、可视化开、互动练习开；DSH 外观“跟随系统”。
- 新建并更新文档：`PROJECT_STATUS.md`、`DEVELOPMENT_LOG.md`、`TECHNICAL_REPORT.md`、`TODO.md`、`THIRD_STAGE_VERIFICATION.md`；更新 `README.md` 与 `docs/DETAIL.md`。
- 按约定暂时停止，不写第四阶段；等待 ChatGPT 审查。

### 尚未完成 / 留给后续

- 测试 2 的提示梯度可以更轻一点再让学生试；测试 4 额外加载 `my-study-playbook` 可进一步收紧。
- 实际退出再重启 Harness（第八阶段）、跨模型、长对话稳定性、多窗口并发、自动恢复（不重载）未验证。
- 第四至第八阶段所有功能均未开始或未完成，见 `TODO.md`。

## 2026-12-29 · 第四阶段：数学可视化引擎

> 本次只做第四阶段：数学可视化；没有提前开发互动练习、Java 可视化或学习记录。第三阶段的教学人格、风格、Skill 与第二阶段设置/存储全部保留。

### 1. 先读现状与接口

- 阅读当前 `client.js`、`prompt.js`、`skill.js`、`scripts/*.test.mjs`、`PROJECT_STATUS.md`、第三阶段实测报告及 `teaching-companion/` 边界。
- 核实安装版 `conversation.chat.markdown.fence`：keyed、transformed、list，按语言 key 包装围栏；既有 `diff` / `math` / `patch` 不覆盖。实际在 `client.js` 用 `ctx.slots.inject('conversation.chat.markdown.fence', ...)` 注册 `key: 'mathviz'`、id `@local/learning-companion/fence/mathviz`、带 `locale`。
- 读取 `skill.js` 的注册形状时发现第三阶段真实会话遗留的 `source` 要求：给 `ctx.skills.register` 的对象必须含字符串 `source`（现为 `'runtime'`）。在最终真实会话中 `teaching-companion` Skill 加载成功（此前失败会话留作证据）。

### 2. 实现范围

- **提示词**：`prompt.js` 新增 `VISUAL_GUIDANCE`（开启）与 `VISUAL_OFF_GUIDANCE`（关闭）；`buildTeachingPrompt` 按 `teachingEnabled` 与 `visualizationEnabled` 拼接。可视化开时三风格段落仍不同；关时显式禁止输出 mathviz。
- **客户端纯函数引擎**：`VIZ_LIMITS`；严格 allow-list `parseMathViz`；矩阵草稿校验 `vizDraftMatrix` / `vizParseDraftMatrix`；`buildGaussianSteps`；`buildDeterminantSteps` / `vizDeterminant`；`compileFunctionExpression` / `buildFunctionPlot`；`vizFormatNumber`、`vizAxisInfo`、`vizTicks`。
- **图组件**：矩阵（可编辑、秩/行列式、恢复原值）、高斯消元（逐步、上一步/重播/下一步/暂停、结果分析）、行列式（第一行展开的符号/元素/余子式/部分和）、二维向量、2×2 变换（单位正方形、基向量像、面积缩放、可编辑）、函数图（表达式可编辑、自动 y 范围、刻度）、分步推导。
- **交互**：`useVizStepper`（1.5s 自动播放、按钮切换暂停、按步停止）；矩阵编辑只在全部数字合法时提交；无效 spec 与运行时异常都落到错误卡 + 可展开原文。
- **安全**：不把模型输出当 HTML/SVG/JS；无 `eval` / `new Function` / `innerHTML` / `dangerouslySetInnerHTML`；函数用 AST 解析器并限制标识符与长度；所有尺寸、数字、步数有上限。
- **Skill 更新**：`teaching-companion/SKILL.md` 与 `references/visualization-guidelines.md` 从第三阶段“没有插件图形组件”更新为第四阶段真实协议、何时配图、开关边界与安全提示；旧的“不要声称有组件”的演示性描述改为与当前实现一致。

### 3. 测试编写与修复

- 新增 `scripts/mathviz.test.mjs` 28 项（解析、秩、高斯、行列式、函数 AST/绘图、格式化/草稿/注册回归）。
- 修复测试/实现中的问题：
  1. 跨 realm 的数组结构比较用 `deepStrictEqual` 不稳定 → 测试改为比较 JSON 序列化；调整对 3×3 行列式步骤数、增广列非法值、1×1 余子式的期望。
  2. 实际图形中矩阵括号被全局 `margin: 0 auto` 撑开 → `.lc-vizMatrix` 改 `margin: 0`；重载后紧凑。
  3. DSH 的全局大写样式使函数输入 `sin(x)` 显示成 `SIN(X)` → 对 `.lc-vizExprInput` / `.lc-vizCellInput` 强制 `text-transform: none !important`。
  4. 关闭可视化后仍输出 mathviz（只有移除开启指导不够） → 新增 `VISUAL_OFF_GUIDANCE` 并在真实会话复测；关闭后只用文字/LaTeX。
  5. 证据抽取脚本 `session-report.mjs` 只取一个 assistant text part，漏掉 mathviz 围栏 → 改为拼接全部 text parts，重新导出。
  6. 用 CUA 截图坐标点击上一步/重播没命中按钮 → 改用 DSH 窗口可访问性树调用对应按钮，验证步进、回退、重播。
- 最终：`node --check` 四个文件通过；`prompt 10/10`、`skill 5/5`、`host 17/17`、`mathviz 28/28`，合计 **60/60**。

### 4. 真实对话测试

- 新会话 `session-57223714-e7d2-4b2a-b336-8bed85b06d15`（标准模式，`DeepSeek-V4.1-Flash` Low），8 轮：
  1. 高斯消元 `x+y=2, 2x+2y=5`：真实输出 `gaussian`，初始矩阵、`R2←R2−2R1`、阶梯形 `[1 1|2;0 0|1]`、秩与无解判断；
  2. 可编辑矩阵 `[[1,2],[3,4]]`：rank 2、det −2；把左上角改为 2 后 det 2，恢复原值回到 −2；
  3. 一次请求的 determinant / vector / transform 三图均渲染；3×3 行列式 1/4→2/4；变换初始旋转 90°，改左上角为 1 后图形与 e₁ 像/行列式同步更新；
  4. 函数 `x^2*sin(x)` 图与表达式编辑、`(a+b)^2` 推导 1/5→2/5；
  5. 原样输出畸形 mathviz JSON → 错误卡与具体原因，无崩溃/执行；
  6. 关闭可视化后请求行列式：首测仍输出图（Bug），补上显式关闭说明并重载后仅 LaTeX，行列式 10；
  7. 恢复默认设置后再请求 `[[5,6],[7,8]]` → mathviz 矩阵卡重现，rank 2、det −2；
  8. 通过可访问性树验证高斯 `下一步`、`上一步`、`重播`、`暂停`（重播约 1.5s 后自动到 2/2）。
- 实际证据：`docs/evidence/fourth-stage/mathviz-session.md`、原始 `.zstd`、20 张截图、`SHA256SUMS.txt`。详细通过/修复/限制分类见 `FOURTH_STAGE_VERIFICATION.md`。
- 失败与口误保留：关闭开关首测仍输出 mathviz 的截图（`14-off-bug-before-fix.webp`）；模型口误 `[0,5]`；行列式正文提前给最终值；一次额外 `dsh-doc` 调用。

### 5. 收尾与状态

- 版本升为 `0.4.0`；更新 `FOURTH_STAGE_VERIFICATION.md`（新）、`PROJECT_STATUS.md`、`TECHNICAL_REPORT.md`、`TODO.md`、`README.md`、`docs/DETAIL.md`、本日志。
- 设置恢复默认：教学开、自然引导、可视化开、互动练习开；DSH 外观恢复「跟随系统」。
- 本阶段没有改动 DSH 核心，没有读/导出 Cookie、密码或聊天内容到外部；插件没有新增外部网络请求。
- **暂停，等待 ChatGPT 审查；不进入第五阶段。**

### 尚未完成 / 留给后续

- 关闭可视化目前是提示词层控制，不是硬拦截；fence 始终注册。
- 函数定义域不可在卡片内编辑；导数组 / Mermaid / Java 等通用可视化未做。
- 真实退出重启 Harness、跨模型、长对话、多窗口并发、移动端与无障碍专项未验证（计划第八阶段）。
- 互动练习、Java 可视化、学习记录等后续阶段仍未开始。

## 2026-12-29 · 第五阶段：互动练习卡（quiz）

> 本次只做第五阶段：可作答、可自动批改的练习卡片。可视化、教学人格与设置全部保留；未提前开发 Java 可视化或学习记录。

### 1. 设计与接口

- 复用第四阶段验证过的官方槽位 `conversation.chat.markdown.fence`，新注册 `key: 'quiz'`、id `@local/learning-companion/fence/quiz`；不注入 DOM、不改核心。
- 四种题型：`single`（2–6 选项，answer 下标）、`boolean`、`blank`（1–5 个可接受答案）、`calc`（数字或算式，AST 求值，`tolerance` 0–1）。
- 判分放在客户端纯函数：`parseQuiz`（严格 allow-list，未知字段直接拒绝并报错卡）、`gradeQuizAnswer`（返回 true/false/null，null=无法识别、不计次）、`normalizeBlankText`（NFKC、大小写、空白、句末标点）、`quizParseConstant`（复用 mathviz 无 eval AST 求值器，拒绝含变量的"常数"）。
- 提示词：`prompt.js` 新增 `INTERACTIVE_GUIDANCE` / `INTERACTIVE_OFF_GUIDANCE`，按 `interactiveEnabled` 拼接；契约含长度上限（question 600 / explanation 800 / hint 200 / title 80 / note 240）、"出卡后停下等作答、不复述答案、不提前泄露答案"等规则。
- 卡片交互：作答→自动判分；答错给"再试一次 / 看提示 / 看参考答案与解析"，答对只给解析；流式中显示生成占位；畸形 JSON 错误卡 + 可展开原文；`title` / `note`；深浅色与 reduced-motion 适配；中英文词典。

### 2. 实现与测试

- `client.js`：新增 quiz 核心（约 150 行纯函数）与 `QuizCard` / `QuizChoiceBody` / `QuizFenceLayer` 组件、CSS（`.lc-quiz*`）、locale 键；`__test` 导出 6 个纯函数。
- 新增 `scripts/quiz.test.mjs`：解析（每种合法形态 + 20 余种拒绝）、常量求值、归一化、四种判分（含容差边界、零附近、null 路径）、参考文本与显示文本。
- `prompt.test.mjs` 扩到 13/13（开启契约、关闭禁止、独立性）；`skill.test.mjs` 扩到 6/6（SKILL.md 描述真实 quiz 界面）；`teaching-companion/SKILL.md` 同步更新 quiz 协议与边界。
- 最终：`quiz 94/94`、`mathviz 28/28`、`prompt 13/13`、`host 17/17`、`skill 6/6`，合计 **158/158**。

### 3. 真实对话验收（新会话"验收互动练习卡出题功能"）

- 一次性要求四道题、一题一停：模型正确出 single 卡并停下；随后按聊天推进逐个出 boolean / blank / calc。
- single 完整闭环：故意选错 C → "回答错误 · 第 1 次作答" → 看提示（提示块）→ 再试一次（解锁重置）→ 选 A 提交 → "回答正确 · 第 2 次作答" → 看解析（答对不显示参考答案，只给解析）。
- boolean：错答后参考答案 ✓ 高亮正确按钮；blank：先交带全角空格的"Ｈ２Ｏ"判错（归一化后仍不同，符合设计）→ 重试 `H2O` 判对；calc：`abc` 仅提示"无法识别"不计次 → `0.33` 对 `1/3`（tolerance 0.01）判对。
- 畸形卡：模型原样输出含未知字段 `泄露` 的 JSON → 错误卡显示"不支持的字段: 泄露"与可展开原文，无崩溃。
- 开关：关闭互动练习后本轮提示词携带"互动练习已关闭"，教师改用文字出题（矩阵的秩）；重新开启后契约恢复。测试后设置恢复默认（互动练习开）。

### 4. 过程中发现并修复

1. `QuizCard` 里 `inputNotice` 误用裸 `useState`（模块只有 `React.useState`）→ 真实渲染抛错被错误边界兜住；修复并全文 grep 确认无其它裸钩子。单测不渲染组件所以未覆盖——真实 UI 验收不可省。
2. single/boolean 初版没有提交按钮（只有文本题型有表单）→ 选项下补"提交答案"行，未选择时禁用。

### 5. 收尾与状态

- 版本升为 `0.5.0`；更新 `PROJECT_STATUS.md`、本日志；`TECHNICAL_REPORT.md` / `TODO.md` / `README.md` 待审查后随第六阶段一并核对。
- 本阶段没有改动 DSH 核心，没有新增外部网络请求；卡片判分全部在本地。
- **暂停，等待审查；不进入第六阶段。**

### 6. 审查验收（2026-12-30）

- **第五阶段通过验收**：158/158 单测、四题型真实对话验证、错→提示→重试→对闭环、畸形数据安全降级、第四阶段功能未回退、版本 `0.5.0`、提交 `eba9111` 已推送——审查全部确认。
- 审查认可的设计：本地判分（三值 `gradeQuizAnswer`，无法解析不计次）、严格 allow-list、无 `eval` 的算式求值、提示词随 `interactiveEnabled` 切换且与可视化独立。
- 审查提出的 4 条非阻断意见已写入 `TODO.md`：quiz 关闭非硬拦截（中）、explanation 提示词/客户端校验不一致（中）、作答状态不持久化（低）、**判分结果不回传模型（高，并入第七阶段目标）**。不为此返工，不扩题型。
- 文档入口统一：`TECHNICAL_REPORT.md` 标题与前言扩到第五阶段（正文本已含第 10 节），`README.md` 目录树标注同步修正；本记录与实测报告补充审查结论。
- **获准进入第六阶段：Java 编程教学可视化与代码执行过程分析。**

### 尚未完成 / 留给后续

- 关闭互动练习是提示词层控制，fence 始终注册（与可视化一致）。
- 卡片作答状态不持久化；blank 对内部空格敏感；英文 UI 词典未实测。
- Java 可视化、学习记录、真实重启/跨模型/并发验证仍未开始（第六至第八阶段）。

## 2026-12-30 · 第六阶段：Java 编程教学可视化（javaviz）

### 1. 目标与边界

- 依审查定名开发"Java 编程教学可视化与代码执行过程分析"：语法高亮与逐行讲解、变量与表达式变化、方法调用与调用栈、类与对象、继承/重写、多态分派、三类错误定位、算法执行演示。
- 边界（审查特别提醒）：帮学生**看懂执行过程**，不重造 IntelliJ IDEA；不编译、不运行、不调试 Java——围栏内容全部是模型人工推演的演示数据，卡片脚注固定声明。

### 2. 实现

- 协议：`javaviz` 围栏，五种 kind（`walkthrough` / `trace` / `oop` / `dispatch` / `errors`），严格 allow-list + `JAVA_VIZ_LIMITS`（代码 ≤120 行、trace ≤40 步、classes ≤8 等，信封 ≤24000 字符）；未知字段/超限/非法枚举/行号越界一律错误卡；`extends`、`class` 等保留字字段归一化为 `cls` 等内部名。
- 高亮：本地词法 `javaTokenize`（关键字/类型/字面量/字符串转义/hex/下划线/指数/后缀数字/注解/跨行块注释/运算符最长匹配含 `->`、`::`），不引第三方库、绝不执行代码。
- 组件：`JvWalkthroughCard` / `JvTraceCard` / `JvOopCard` / `JvDispatchCard` / `JvErrorsCard`（徽标+标题+note 头共用 `JvCardHead`；walkthrough/trace 复用 `useVizStepper` 与 `VizStepControls`；trace 渲染变量表变化高亮 + 调用栈 + 输入输出；dispatch 自下而上查找链 + 结论；errors 行内高亮 + 修复/原理列表）；`JavavizFenceLayer` 流式占位 → 解析 → 错误边界；`__test` 导出纯函数。
- 贯通第五字段 `javaVizEnabled`：`index.js` `normalizeSettings`/`sanitizePatch`/默认值；`client.js` DEFAULTS / normalize / 设置弹层 `SwitchRow`「Java 可视化」；`prompt.js` `JAVA_VIZ_GUIDANCE` / `JAVA_VIZ_OFF_GUIDANCE` 按开关拼入教学人格；locale zh/en 各 36 键；CSS `.lc-jv*` 主题 token + reduced-motion。
- Skill：`teaching-companion/SKILL.md` 与 references 补 javaviz 五 kind 协议、"演示数据非真实运行"的诚实边界与关闭分支。

### 3. 测试

- 新增 `scripts/javaviz.test.mjs` 70 项（信封/五 kind 合法非法/allow-list/上限/tokenize 形态/归一化）；host +1（18/18）、prompt +1（14/14）、skill +1（7/7）。
- mathviz 套件尾部计数从手写 `28/28` 改为动态汇总，真实执行 **165/165**；历史报告按当时真实执行结果保留，README 与本日志同步更正。
- 全套 **368/368**（javaviz 70 + quiz 94 + prompt 14 + skill 7 + host 18 + mathviz 165）。

### 4. 真实对话验收（新会话"Java多态的方法调用解析"，7 轮）

- oop + dispatch 同轮产出并附 quiz 变式题（第五阶段回归）；`Animal a = new Dog()` 查找链 Dog 命中→Animal/Object 跳过、「实际执行 Dog.shout()」。
- trace：while 求和 18 步，CUA 实测 下一步→「步骤 2 / 18」、上一步起始禁用、重播可用、变量 i 高亮；errors：三处坏代码逐条 定位/修复/原理，错误行高亮。
- 畸形围栏：两轮引导模型原样输出三行残缺 JSON → 「这张卡片暂时无法显示」错误卡 + `JSON 解析失败：Expected ',' or ']'…` + 可展开原文；另记录模型主动读源码确认降级行为（不谎称截图）。
- 关闭「Java 可视化」：本轮 system 提示词实测携带禁用文案；教师改用普通 java 代码块 + 文字，**无 javaviz 卡**；同轮 quiz 错答判分回归通过。重新开启后契约恢复。
- 证据：`docs/evidence/sixth-stage/` 8 张截图 + `session-javaviz-live.md` 转录 + 原始日志 zstd + SHA256SUMS（11 条）。

### 5. 过程中发现与修复

1. `prompt.js` 契约初版未转义反引号致语法错误；教训：apply_patch 按字面写，不解释转义。
2. 跨 realm 断言：`node --test` 下 deepStrictEqual 因原型 realm 不同误报 → 统一 JSON 序列化比较（沿用第四阶段教训）。
3. mathviz 计数手写 28 与真实 165 不符 → 动态汇总（文档诚信问题，非功能问题）。
4. CUA 操作教训：陈旧节点 id 误点 native 标题栏「关闭」导致主窗关闭，`Start-Process` 重开无损恢复；坐标点击前必须本轮有截图；输入前用坐标点击保证聚焦。

### 6. 收尾与状态

- 版本升 `0.6.0`；新增 `SIXTH_STAGE_VERIFICATION.md`；更新 `PROJECT_STATUS.md`、`TECHNICAL_REPORT.md`（§11）、本日志、`TODO.md`、`README.md`。
- 插件经 禁用→启用 重载生效；设置恢复默认（Java 可视化开）；未改 DSH 核心、无新增网络请求、未执行模型代码。
- **暂停，等待第六阶段审查；不进入第七阶段。**

### 尚未完成 / 留给后续

- 三个 fence（mathviz/quiz/javaviz）关闭仍为提示词层，硬拦截方案在 TODO。
- dispatch 的 `super` 多级链与接口默认冲突、walkthrough 真实出卡、oop refs 箭头出卡、英文 UI 实测在 TODO。
- 学习进度与判分回传（第七阶段）、真实重启/跨模型/并发（第八阶段）未开始。
