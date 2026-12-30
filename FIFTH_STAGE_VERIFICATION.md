# 第五阶段实测报告：互动练习卡（quiz）

- 更新时间：2026-12-29（Asia/Shanghai）
- 宿主：DeepSeek Harness `0.3.0-rc.5` 桌面端，`standard` 预设
- 插件：`@local/learning-companion` `0.5.0`
- 测试模型：界面默认的 `Qwen3.8 Flash`（Max），真实新会话 `session-d25a1757-3e69-45a5-8e25-be76c1211ec3`
- 范围：只做第五阶段互动练习；Java 可视化、学习进度没有开发。第四阶段可视化全部保留并回归。

> 结论：单元测试 **158/158** 通过；在真实 Harness 桌面对话里，四种题型全部按教学节奏逐个出卡、渲染为可作答卡片，本地即时判分；答错→提示→重试→答对、参考答案与解析、容差计算、无效输入不计次、畸形 JSON 错误卡、关闭开关后改文字出题，均实测通过。过程中发现并修复 2 个真实缺陷（裸 `useState` 渲染崩溃、选择题缺提交按钮），修复后复测通过。**不能把本报告理解为**所有模型、跨语言界面、整机重启后的长期稳定性已经验证；未验证项列在末尾。

## 1. 本阶段实现

### 1.1 接入方式

- 复用官方 UI Slot **`conversation.chat.markdown.fence`**，新注册语言键 `quiz`（id `@local/learning-companion/fence/quiz`），与 `mathviz` 同一机制；只接管 ` ```quiz ` 围栏，不注入 DOM，不改 Harness 核心。
- 提示词协议在 `prompt.js` 的 `INTERACTIVE_GUIDANCE`（开启）/ `INTERACTIVE_OFF_GUIDANCE`（关闭），按 `teachingEnabled && interactiveEnabled` 拼接；关闭段明确要求"本轮不要输出 quiz 围栏，改用文字提问"。
- 判分全部在客户端本地完成，无网络请求；题目数据是严格 allow-list 校验后的 JSON，未知字段直接拒绝（错误卡显示具体字段名），不静默丢弃。
- `calc` 的表达式求值复用第四阶段的无 `eval` AST 解析器；代码中不存在 `eval` / `new Function` / `innerHTML` / `dangerouslySetInnerHTML`。

### 1.2 支持的题型

| kind | 作答方式 | 判分 | 上限 |
| --- | --- | --- | --- |
| `single` 单选 | A–F 选项按钮 + 提交 | 下标相等 | 2–6 个选项，每项 ≤160 字 |
| `boolean` 判断 | ✓ 对 / ✗ 错 + 提交 | 布尔严格相等 | — |
| `blank` 填空 | 文本输入，Enter 提交 | NFKC、大小写、首尾/多余空白、句末标点归一后与 1–5 个可接受答案比对 | 答案 ≤80 字/个 |
| `calc` 计算 | 数字或算式（`3/4`、`2^10`、`sqrt(2)`…） | 数值差 ≤ max(tolerance, |answer|×1e-9)；无法解析→提示不计次 | tolerance ∈ [1e-9, 1]，默认 1e-6 |

通用字段：`question`（≤600）、`explanation`（≤800）、`hint`（≤200）、`title`（≤80）、`note`（≤240）。围栏代码 ≤12000 字符。

### 1.3 卡片交互

- 提交后即时判分：✓ 回答正确 / ✗ 回答错误 + "第 N 次作答"。
- 答错后出现：再试一次（解锁重置）、看提示（仅当有 hint）、看参考答案与解析（参考答案仅答错后显示；答对只给解析）。
- 选项锁定与高亮：提交后禁选；揭示解析时正确选项绿框、错选红框。
- 流式生成中显示"正在生成练习卡…"占位；畸形 JSON 显示错误卡（含具体拒绝原因）+ 可展开原文。
- 底部提示"把作答过程或疑问直接回复给老师"，衔接聊天侧讲解。
- 深浅色主题、`prefers-reduced-motion`、中英文词典（`quiz*` 键）齐备。

### 1.4 源代码位置

- `client.js`：quiz 纯函数核心（`parseQuiz` / `quizNormalize` / `quizParseConstant` / `normalizeBlankText` / `gradeQuizAnswer` / `quizReferenceText` / `quizInputDisplay`）、`QuizCard` / `QuizChoiceBody` / `QuizFenceLayer` 组件、`.lc-quiz*` 样式、fence 注册、locale 键。
- `prompt.js`：`INTERACTIVE_GUIDANCE` / `INTERACTIVE_OFF_GUIDANCE` 与拼接。
- `teaching-companion/SKILL.md`：quiz 真实协议、出题时机与边界。
- `scripts/quiz.test.mjs`：引擎全量单测；`scripts/prompt.test.mjs`、`scripts/skill.test.mjs` 同步扩展。

## 2. 验证分类

### 2.1 单元测试通过

最终一次全量运行（全部修复之后）：

| 测试套件 | 结果 | 覆盖内容 |
| --- | --- | --- |
| `scripts/quiz.test.mjs` | **94/94** | 四题型合法形态；20+ 拒绝路径（未知字段/越界/超限/非数组/非 JSON）；常量求值（`3/4`、`2^10`、`sin(pi/2)`、拒绝 `x`/`pi +`/空串）；归一化（全角、大小写、标点）；判分（下标、布尔严格、null 路径、容差边界、零附近绝对容差、默认容差）；参考文本与显示文本 |
| `scripts/prompt.test.mjs` | **13/13** | 新增：互动开关注入契约/显式关闭禁止；interactive 与 visualization 独立可叠加；开启时三风格仍不同且文本静态 |
| `scripts/skill.test.mjs` | **6/6** | 新增：SKILL.md 描述真实 quiz 界面、不过度承诺 |
| `scripts/host.test.mjs` | **17/17** | 回归 + `interactiveEnabled` 持久化/校验 |
| `scripts/mathviz.test.mjs` | **28/28** | 回归，含 fence 注册断言更新 |

合计 **158/158**（13 + 6 + 17 + 28 + 94），退出码 0。

### 2.2 真实对话验收（21 张截图，`docs/evidence/fifth-stage/`）

| # | 验证 | 结果 | 证据 |
| --- | --- | --- | --- |
| 1 | 四种题型逐个出卡、一题一停 | 通过 | `quiz-session.md` 4 个围栏原文；02/09/12/15 |
| 2 | single 错选 C → "回答错误 · 第 1 次作答" | 通过 | 03、04 |
| 3 | 看提示 → 提示块；再试一次 → 解锁重置 | 通过 | 05、06 |
| 4 | 改选 A → "回答正确 · 第 2 次作答"；答对后只给解析不给参考答案 | 通过 | 07、08 |
| 5 | boolean 错答 → 揭示时 ✓ 参考答案 + 正确按钮绿框高亮 | 通过 | 10、11 |
| 6 | blank 全角带空格作答判错（归一后不同，符合设计）→ 重试 `H2O` 判对 | 通过 | 13、14 |
| 7 | calc `abc` → 仅"无法识别"提示，不计次；`0.33` 对 `1/3`（tolerance 0.01）判对 | 通过 | 16、17 |
| 8 | 模型原样输出含未知字段 `泄露` 的畸形 JSON → 错误卡显示"不支持的字段: 泄露" + 可展开原文，无崩溃 | 通过 | 18 |
| 9 | 设置中关闭互动练习 → 本轮提示词携带关闭段，教师改用文字出题（矩阵的秩），无 quiz 卡 | 通过 | 19、20 |
| 10 | 重新开启 → 契约恢复 | 通过 | 21 |

### 2.3 过程中发现并修复的真实缺陷

1. **裸 `useState`**：`QuizCard` 中 `inputNotice` 写成 `useState('')`，模块内只有 `React.useState` 可用；真实渲染抛 "useState is not defined"，被错误边界兜住显示为错误卡（截图 01 保留了失败现场）。修复为 `React.useState`，全文 grep 确认无其它裸钩子。单元测试不渲染组件，覆盖不到此类问题——真实 UI 验收不可省。
2. **选择题缺提交按钮**：初版只有文本题型带表单；补"提交答案"行（未选择时禁用）。

## 3. 已知限制

1. 关闭互动练习是提示词层控制，fence 渲染器始终注册（与可视化一致，非硬拦截）。
2. 提示词契约要求 `explanation` 必填，客户端按可选处理（缺失时无"看解析"入口）——宽容不对称。
3. blank 判分对内部空格敏感（"北京 大学" ≠ "北京大学"），依赖模型列全常见写法。
4. 卡片作答状态不持久化，刷新即重置；判分结果不回传对话（模型只能听学生转述）。
5. 多选、代码练习题型未做（见 TODO 第五阶段可选改进）。
6. 英文界面词典已就位但未做英文 UI 实测。

## 4. 未验证（留给后续阶段）

- 真正退出重启 Harness 后的插件/Skill/设置恢复（第八阶段）。
- 跨模型、跨预设对 quiz 契约的遵循度；长对话与上下文压缩后的稳定性。
- 多窗口并发、窄屏与无障碍专项。

## 5. 证据清单

- 会话转录：`docs/evidence/fifth-stage/quiz-session.md`（由 `scripts/session-report.mjs` 导出）
- 原始日志：`docs/evidence/fifth-stage/quiz-session.v4.jsonl.zstd`
- 截图 21 张 + `SHA256SUMS.txt`：`docs/evidence/fifth-stage/`

## 6. 审查结论（2026-12-30）

**第五阶段通过验收，允许进入第六阶段。**审查确认：四种题型均有真实对话验证、答错→提示→重试→答对流程正常、畸形数据安全降级、第四阶段可视化保留、158/158 单测、版本 `0.5.0`、提交 `eba9111` 已推送。审查认可本地判分（含"无法解析不计次"的三值设计）与提示词/开关接入方式。

审查记录的 4 条非阻断意见（不返工，转入 TODO）：

1. 关闭互动练习不是硬拦截——中优先，与可视化同病；
2. `explanation` 提示词要求必填、客户端按可选——中优先，两边应统一；
3. 作答状态不持久化——低优先；
4. 判分结果不回传模型，教师无法自动诊断作答情况——**高优先，定为第七阶段重要目标**。

审查同时决定：第六阶段命名为"Java 编程教学可视化与代码执行过程分析"，重点是帮学生看懂执行过程，不做完整 Java IDE、不做真实代码执行。
