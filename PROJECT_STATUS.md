# Learning Companion 项目状态

- 更新时间：2026-12-30（Asia/Shanghai）
- 宿主：DeepSeek Harness `0.3.0-rc.5`（桌面端 profile `desktop`）
- 插件：`@local/learning-companion`，版本 `0.6.0`
- 当前阶段：**第六阶段（Java 编程教学可视化 javaviz）已完成开发与真实对话验收（2026-12-30），等待审查；第五阶段已通过验收。**

## 当前可用能力

### 第二、三阶段保留

- 输入框下方状态栏的「学习伴侣」入口与设置弹层；教学模式、三种讲解风格（自然引导 / 简明直接 / 严格循序）、可视化讲解 / 互动练习偏好、本地持久化、恢复默认、禁用 / 启用与卸载清理。
- 教学开启时，经 `ctx.systemPrompt.section` 注入 `learning-companion:teaching-persona`，按当前风格生成；风格变更下一次模型请求生效，无需重启。
- 教学开启且 Skill 文件可读时，经 `ctx.skills.register` 注册原生 `teaching-companion` Skill。教学关闭或插件卸载时释放提示词和 Skill；Skill 缺失时核心提示词仍可用。
- 深浅色主题适配。测试后恢复为「跟随系统」。

### 第四阶段新增：数学可视化

- 设置中的**可视化讲解**开关现在真正生效：开启时提示词要求模型在合适场景使用 `mathviz` 围栏；关闭时本轮提示词明确禁止输出 `mathviz`，改用文字与 LaTeX。
- 通过官方 **`conversation.chat.markdown.fence`**（key `mathviz`）渲染，不注入 DOM、不改 Harness 核心。
- 7 种受校验的图：
  - `matrix`：可编辑矩阵，实时显示秩、行列式，恢复原值。
  - `gaussian`：高斯消元逐步行变换；上一步 / 重播 / 下一步 / 暂停；结束给出秩、矛盾判断、主元列。
  - `determinant`：按第一行展开；每一步的符号、元素、余子式与部分和。
  - `vector`：二维坐标系中的向量。
  - `transform`：2×2 线性变换；单位正方形、基向量像、面积缩放；矩阵可编辑。
  - `function`：可改表达式、自动 y 范围、坐标轴与刻度；定义域由 spec 指定，**不可在卡片内编辑**。
  - `derivation`：1–20 步的逐步推导。
  - 通用 `title` / `note`。
- 输入为严格 allow-list 的 JSON；数字、长度、尺寸、步数有限制。无效数据只显示错误卡与可展开的原文，不执行。函数表达式由本地解析器按 AST 求值，无 `eval` / `new Function` / `innerHTML` / `dangerouslySetInnerHTML`。
- LaTeX 使用 DSH 自带 Markdown 渲染；数学图由本地 React/SVG 绘制，未引入 CDN 或第三方图库。

### 第五阶段新增：互动练习卡（quiz）

- 设置中的**互动练习**开关接入提示词：开启时注入 `quiz` 围栏契约（到检查理解的时刻用卡片题，一次一题，出卡后停下等作答，不复述答案）；关闭时本轮明确禁止输出 `quiz`，改用文字提问。
- 通过官方 **`conversation.chat.markdown.fence`**（key `quiz`）渲染，与 mathviz 同一机制，不注入 DOM。
- 4 种题型，严格 allow-list JSON 校验（未知字段直接报错卡，不静默丢弃）：
  - `single`：2–6 个选项，`answer` 为下标；选项显示 A–F 字母标。
  - `boolean`：✓ 对 / ✗ 错。
  - `blank`：1–5 个可接受答案；判分做 NFKC、大小写、首尾与多余空白、句末标点归一。
  - `calc`：答案与学生作答都支持数字或算式（复用 mathviz 的无 eval AST 求值器），按数值比较，默认极小误差，`tolerance`（0–1）可放宽。
- 卡片交互：作答 → 自动判对错（✗ 显示"第 N 次作答"）→ 再试一次 / 看提示（仅答错后）/ 看参考答案与解析（答错显示参考答案，答对只给解析）；无法识别的作答只提示、不计次；流式生成中显示"正在生成练习卡…"；畸形 JSON 显示错误卡 + 可展开原文；`title` / `note` 可选。
- 解析与判分为纯函数（`parseQuiz` / `gradeQuizAnswer` 等），全部经 `quiz.test.mjs` 覆盖；组件不使用任何裸 React 钩子名。

### 第六阶段新增：Java 编程教学可视化（javaviz）

- 设置新增**Java 可视化**开关：开启时提示词注入 `javaviz` 围栏契约（五种 kind、一次一卡、行号对应真实代码、标注演示数据）；关闭时本轮明确禁止输出 `javaviz`，改用普通代码块 + 文字讲解（实测提示词双向切换生效）。
- 通过官方 **`conversation.chat.markdown.fence`**（key `javaviz`）渲染，与 mathviz / quiz 同一机制；Host 偏好字段扩为五个（`javaVizEnabled` 贯通存储 / HTTP 校验 / 设置 UI / 提示词）。
- 五种卡片，严格 allow-list JSON 校验（未知字段/超限/非法枚举 → 错误卡）：
  - `walkthrough`：≤120 行代码 + 1–24 步逐行讲解（行号区间高亮 + 说明 + 变量快照）。
  - `trace`：1–40 步执行轨迹：当前行高亮、变量表变化高亮、调用栈（栈底→栈顶）、输入输出行；复用 上一步 / 下一步 / 重播 步进器。
  - `oop`：1–8 个类（字段/方法/继承连线）+ ≤6 个对象（字段值、引用）。
  - `dispatch`：调用表达式 + 声明类型 / 运行时类型 + 自下而上查找链（命中/跳过）+「实际执行 X.m()」结论；outcome ∈ overrides / inherited / declared-here / missing。
  - `errors`：编译 / 运行时 / 逻辑错误定位到行（行号必须在代码范围内）、修复建议、原理讲解，错误行高亮。
- Java 语法高亮由本地词法 tokenizer（`javaTokenize`）完成：关键字/类型/字面量/字符串（转义容错）/数字（hex、下划线、指数、后缀）/注解/注释/运算符（最长匹配，含 `->`、`::`）；**不编译、不运行、不调试 Java**，卡片脚注固定声明内容为人工推演的演示数据；无 `eval`、无第三方高亮库。
- 纯函数解析（`parseJavaviz`）与组件（`Jv*Card`）由 `javaviz.test.mjs` 70 项覆盖；流式占位、错误卡、错误边界、主题与 reduced-motion、中英文词典齐备。

详细测试和截图见 [`SIXTH_STAGE_VERIFICATION.md`](SIXTH_STAGE_VERIFICATION.md)（第六阶段）、[`FOURTH_STAGE_VERIFICATION.md`](FOURTH_STAGE_VERIFICATION.md)（第四阶段）；第五阶段以本文件与 `scripts/quiz.test.mjs`、下方实测结论为准；第三阶段记录仍保留在 [`THIRD_STAGE_VERIFICATION.md`](THIRD_STAGE_VERIFICATION.md)。

## 当前实测结论

| 验证 | 结果 | 依据 |
| --- | --- | --- |
| 审查 | 第六阶段待审（开发完成） | 实测报告 [`SIXTH_STAGE_VERIFICATION.md`](SIXTH_STAGE_VERIFICATION.md)；368/368 单测 + 7 轮真实对话验收 |
| 单元测试 | **368/368 通过** | javaviz 70/70、quiz 94/94、prompt 14/14、skill 7/7、host 18/18、mathviz 165/165（计数改动态汇总，历史文档手写 28 为低估） |
| 真实对话：oop + dispatch | 通过 | `Animal a = new Dog(); a.shout();` 同轮出双卡并附 quiz 回归；查找链 Dog 命中→Animal/Object 跳过，「实际执行 Dog.shout()」（`docs/evidence/sixth-stage/03-*.png`） |
| 真实对话：trace 步进 | 通过 | while 求和 18 步：下一步 →「步骤 2 / 18」、变量 i 高亮、上一步起始禁用、重播可用（04） |
| 真实对话：errors | 通过 | 三处坏代码（类型错误/缺分号/越界）逐条定位 行号 + 修复建议，错误行高亮（05、06） |
| 真实对话：畸形围栏 | 通过 | 模型原样复述残缺 JSON → 「这张卡片暂时无法显示」错误卡 + JSON 解析失败原因 + 可展开原文，无崩溃（07） |
| 真实对话：关闭 Java 可视化 | 通过 | 本轮 system 提示词实测携带禁用文案；回答改用普通 java 代码块 + 文字，无 javaviz 卡；同轮 quiz 判分回归通过（08） |
| 真实对话：重新开启 | 通过 | 提示词恢复完整 javaviz 契约；测试后设置恢复全开 |
| 第四、五阶段回归 | 保留 | quiz 同轮出卡/错答计次回归通过；mathviz 单测全绿；数学问题仍走 mathviz |
| 审查 | 第五阶段通过验收（2026-12-30） | 审查意见 4 条非阻断问题已转入 TODO（判分回传列为第七阶段重点）；文档入口已统一 |
| 单元测试 | **158/158 通过** | quiz 94/94、prompt 13/13、skill 6/6、host 17/17、mathviz 28/28 |
| 真实对话：四种题型 | 通过 | 新会话中自然出题：single（一元二次）、boolean（0 是偶数）、blank（H₂O）、calc（1÷3，tolerance 0.01）全部渲染为卡片，教学节奏一题一停 |
| 真实对话：判分与重试闭环 | 通过 | single 先错后对（第 2 次作答）；提示块、解析块、答错后参考答案、答对后隐藏参考答案均正确；boolean 错答后 ✓ 参考答案高亮正确选项 |
| 真实对话：calc 容差与无效输入 | 通过 | `abc` 只提示"无法识别"不计次；`0.33` 对 `1/3` 判正确；blank 重试后 `H2O` 判正确 |
| 真实对话：畸形 quiz | 通过 | 原样输出含未知字段 `泄露` 的 JSON，显示错误卡与原因，无崩溃、无执行 |
| 真实对话：关闭互动练习 | 通过 | 开关关闭后本轮请求的提示词携带"互动练习已关闭"；教师明确改用文字出题，无 quiz 卡 |
| 真实对话：重新开启 | 通过 | 恢复开启，提示词恢复 quiz 契约 |
| 第四阶段回归 | 保留 | mathviz 各卡与开关行为未回退 |
| 接口 / 生命周期 | 通过 | `systemPrompt.section` 随可视化开关更新；教学 Skill 首轮真实加载成功；fence 注册存在；禁用/启用清理正常 |
| 真实对话：高斯消元 | 通过 | 2×3 增广矩阵 `[[1,1,2],[2,2,5]]`，`R2←R2−2R1` → `[1 1\|2; 0 0\|1]`；判定无解；下一步 / 上一步 / 重播实测 |
| 真实对话：矩阵编辑 | 通过 | `[[1,2],[3,4]]` 初始 rank 2、det −2；改左上角为 2 后 det 2；恢复原值回 −2 |
| 真实对话：行列式 / 向量 / 变换 | 通过 | 3×3 行列式 1/4→2/4；向量 a、b 正确；变换初始旋转 90°，改一处后图形、e₁ 像与行列式同步变化 |
| 真实对话：函数 / 推导 | 通过 | `f(x)=x^2*sin(x)` 图与表达式编辑；`(a+b)^2` 推导 1/5→2/5；有非阻断观察 |
| 真实对话：畸形数据 | 通过 | 原样输出畸形 JSON 后显示错误卡，无崩溃或代码执行 |
| 真实对话：关闭可视化 | 修复后通过 | 发现“删除指导后模型仍用 mathviz”的 Bug；加入明确关闭说明并重载后，只用 LaTeX 文字 |
| 真实对话：恢复默认后重新开启 | 通过 | 默认值恢复；`[[5,6],[7,8]]` 再次以 mathviz 矩阵卡显示 rank 2、det −2 |
| 第三阶段回归 | 保留 | 旧记录与早期会话仍可查；未回退教学人格、边界和 Skill 功能 |

## 本阶段发现并修复

第六阶段：

1. `prompt.js` 契约初版含未转义反引号致语法错误（apply_patch 不解释 `\n` 转义，需按字面书写）；已修复并回归。
2. `javaviz.test.mjs` 首版断言跨 realm 失败：`node --test` 下 client 模块与原生构造的原型不同名 → 统一 JSON 序列化比较（沿用第四阶段教训）。
3. mathviz 套件尾部计数 28/28 为手写常量，真实执行 165 项 → 改为动态汇总并更正 README / 本文档；历史报告按当时真实执行结果保留。
4. CUA 验收误点陈旧节点 id（native 标题栏「关闭」）导致主窗关闭：`Start-Process` 重开即恢复，会话与设置无损；教训已记入实测报告（不影响产品代码）。

第五阶段：

1. QuizCard 里 `inputNotice` 用了裸 `useState`（模块内只有 `React.useState` 可用）→ 真实渲染抛 "useState is not defined"，被错误边界兜住显示为错误卡；改为 `React.useState` 后正常。教训：组件钩子一律走 `React.` 前缀，已全文 grep 确认无残留。
2. 单选题/判断题最初漏了提交按钮（只有文本题型有表单）→ 选项下方补"提交答案"行，未选择时禁用。

第四阶段（保留）：

1. 矩阵括号被 `margin: 0 auto` 撑到卡片两侧 → 改 `margin: 0` 后紧凑显示。
2. DSH 输入框全局大写样式把 `sin(x)` 变成 `SIN(X)` → 对表达式 / 单元格输入显式 `text-transform: none !important`。
3. 关闭可视化时，仅移除开启指导不够，模型会沿用上文 mathviz 习惯 → 增加 `VISUAL_OFF_GUIDANCE`，单测 10/10，真实复测通过。
4. 证据脚本 `session-report.mjs` 只保留一个 assistant text part，会漏掉 mathviz 代码块 → 改为拼接全部 text parts 后重新导出；属于证据工具问题，不是产品功能。

## 证据与文档

- 第六阶段实测报告：[`SIXTH_STAGE_VERIFICATION.md`](SIXTH_STAGE_VERIFICATION.md)
- 真实会话转录、原始日志、8 张截图与 SHA-256：[`docs/evidence/sixth-stage/`](docs/evidence/sixth-stage/)
- 第五阶段实测报告：[`FIFTH_STAGE_VERIFICATION.md`](FIFTH_STAGE_VERIFICATION.md)
- 真实会话转录、原始日志、21 张截图与 SHA-256：[`docs/evidence/fifth-stage/`](docs/evidence/fifth-stage/)
- 第四阶段实测报告：[`FOURTH_STAGE_VERIFICATION.md`](FOURTH_STAGE_VERIFICATION.md)
- 真实会话转录：[`docs/evidence/fourth-stage/mathviz-session.md`](docs/evidence/fourth-stage/mathviz-session.md)
- 原始日志、20 张截图与 SHA-256：[`docs/evidence/fourth-stage/`](docs/evidence/fourth-stage/)
- 第三阶段实测（保留）：[`THIRD_STAGE_VERIFICATION.md`](THIRD_STAGE_VERIFICATION.md)、[`docs/evidence/third-stage/`](docs/evidence/third-stage/)
- 技术报告：[`TECHNICAL_REPORT.md`](TECHNICAL_REPORT.md) · 开发日志：[`DEVELOPMENT_LOG.md`](DEVELOPMENT_LOG.md) · 待办：[`TODO.md`](TODO.md)
- 第二阶段记录（保留）：[`docs/VERIFICATION.md`](docs/VERIFICATION.md)
- 第一阶段可行性报告（保留）：[`docs/stage-1-feasibility.md`](docs/stage-1-feasibility.md)

## 当前运行状态

- 插件已启用并重载最终 `0.6.0` 源码（验收中经 禁用→启用 重载两次，注册与渲染正常）。
- 设置已恢复默认：教学开启、自然引导、可视化讲解开、互动练习开、Java 可视化开。
- DSH 外观恢复「跟随系统」。
- 没有修改 DSH 核心；没有写入 / 导出密码或 Cookie；没有把聊天内容发给外部服务；插件没有新增外部网络请求；不执行任何模型生成的代码。
- 第五阶段互动练习卡与第六阶段 Java 可视化均已可用；当前没有第七阶段学习进度代码。

## 已知限制与观察

1. **关闭可视化是提示词层行为控制**：提示词会明确禁止本轮输出 `mathviz`，但 fence 渲染器始终注册；若模型不遵守或用户手写 `mathviz` 围栏，仍会渲染。本阶段没有加硬性拦截。
2. **函数定义域不可编辑**：表达式可在卡片内改；定义域由生成图时的 `domain` 指定，换区间需模型重新生成图。
3. 第 4 项真实回答里，模型口述“定义域固定为 `[0,5]` 之外的 `[-5,5]`”，`[0,5]` 是模型笔误；卡片实际为 `[-5,5]`。
4. 行列式 3×3 的 1/4 步，模型在正文中已给出最终值 4；图与讲解的独立性还有改进空间。
5. 测试模型（`DeepSeek-V4.1-Flash` Low）在生成函数图前额外调用过 `dsh-doc` 并尝试查 `mathviz` 文档；未导致用户可见错误。
6. 只在单一模型、`standard` 预设、单个真实会话中验证；没有做跨模型、长对话、多窗口并发或真正退出重启 Harness（计划第八阶段）。
7. 第三阶段保留意见仍在：答错的提示梯度、严格模式额外加载学习方法类 Skill 等，可在后续继续收紧。

第五阶段补充：

8. **关闭互动练习同样是提示词层控制**：fence 渲染器始终注册，用户手写 `quiz` 围栏仍会渲染成卡。
9. 提示词契约要求 `explanation` 必填，客户端校验把它当可选（缺失时"看解析"按钮不出现）——宽容处理，不报错。
10. blank 判分对**内部空格**敏感（"北京 大学" ≠ "北京大学"），依赖模型把常见写法列全；这是有意的保守设计。
11. 卡片作答状态（尝试次数、判分结果）只活在组件里，刷新页面即重置；不做持久化。
12. 英文界面词典（`quiz*` 键）已就位，但本阶段未做英文 UI 实测。

第六阶段补充：

13. **关闭 Java 可视化同样是提示词层控制**：fence 始终注册，硬拦截方案与 quiz/mathviz 一起列 TODO。
14. **演示数据不是真实执行**：轨迹/分派/报错内容由模型推演，可能与真实 JVM 行为有出入；插件只能校验行号对应关系，无法校验语义正确性。
15. 用户消息气泡不渲染围栏（DSH 行为），错误徽标只能由助手回复触发。
16. dispatch 未覆盖 `super` 多级链与接口默认方法冲突；高亮为词法级（`var`/泛型/record 按标识符着色）；walkthrough 真实对话中模型更倾向选 trace（同管线），卡片形态由单测覆盖。
17. 单模型、单会话验证；英文 UI 未实测。

## 下一步

- 等待第六阶段审查验收。
- 第七阶段候选：**学习记录与判分回传**——把卡片作答结果与演示步骤变成模型可读的诊断数据（审查意见：判分结果不回传模型为高优先项），并覆盖错题重练。
- 持续边界：做"看懂执行过程"的可视化，不做完整 Java IDE；不做真实代码执行。
