# Learning Companion 项目状态

- 更新时间：2026-12-30（Asia/Shanghai）
- 宿主：DeepSeek Harness `0.3.0-rc.5`（桌面端 profile `desktop`）
- 插件：`@local/learning-companion`，版本 `0.5.0`
- 当前阶段：**第五阶段已通过审查验收（2026-12-30）；正在开发第六阶段：Java 编程教学可视化与代码执行过程分析。**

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

详细测试和截图见 [`FOURTH_STAGE_VERIFICATION.md`](FOURTH_STAGE_VERIFICATION.md)（第四阶段）；第五阶段以本文件与 `scripts/quiz.test.mjs`、下方实测结论为准；第三阶段记录仍保留在 [`THIRD_STAGE_VERIFICATION.md`](THIRD_STAGE_VERIFICATION.md)。

## 当前实测结论

| 验证 | 结果 | 依据 |
| --- | --- | --- |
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

第五阶段：

1. QuizCard 里 `inputNotice` 用了裸 `useState`（模块内只有 `React.useState` 可用）→ 真实渲染抛 "useState is not defined"，被错误边界兜住显示为错误卡；改为 `React.useState` 后正常。教训：组件钩子一律走 `React.` 前缀，已全文 grep 确认无残留。
2. 单选题/判断题最初漏了提交按钮（只有文本题型有表单）→ 选项下方补"提交答案"行，未选择时禁用。

第四阶段（保留）：

1. 矩阵括号被 `margin: 0 auto` 撑到卡片两侧 → 改 `margin: 0` 后紧凑显示。
2. DSH 输入框全局大写样式把 `sin(x)` 变成 `SIN(X)` → 对表达式 / 单元格输入显式 `text-transform: none !important`。
3. 关闭可视化时，仅移除开启指导不够，模型会沿用上文 mathviz 习惯 → 增加 `VISUAL_OFF_GUIDANCE`，单测 10/10，真实复测通过。
4. 证据脚本 `session-report.mjs` 只保留一个 assistant text part，会漏掉 mathviz 代码块 → 改为拼接全部 text parts 后重新导出；属于证据工具问题，不是产品功能。

## 证据与文档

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

- 插件已启用并重载最终 `0.5.0` 源码。
- 设置已恢复默认：教学开启、自然引导、可视化讲解开、互动练习开。
- DSH 外观恢复「跟随系统」。
- 没有修改 DSH 核心；没有写入 / 导出密码或 Cookie；没有把聊天内容发给外部服务；插件没有新增外部网络请求。
- 第五阶段互动练习卡已可用；当前没有第六阶段 Java 可视化或第七阶段学习进度代码。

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

## 下一步

- 第六阶段开发中：**Java 编程教学可视化与代码执行过程分析**（语法高亮与逐行讲解、变量与表达式变化、方法调用与调用栈、类与对象关系、继承 / super / 重写、多态与运行时方法、错误定位、算法执行过程）。
- 边界（审查意见）：做"看懂执行过程"的可视化，不做完整 Java IDE；不做真实代码执行。
- 审查意见遗留项跟进：判分结果回传对话（高优先，并入第七阶段）、quiz/可视化关闭硬拦截（中）、explanation 校验一致性（中）、作答状态持久化（低）。
