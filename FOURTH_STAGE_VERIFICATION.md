# 第四阶段实测报告：数学可视化引擎

- 更新时间：2026-12-29（Asia/Shanghai）
- 宿主：DeepSeek Harness `0.3.0-rc.5` 桌面端，`standard` 预设
- 插件：`@local/learning-companion` `0.4.0`（测试期间工作树从 `0.3.0` 起步，所有新代码在测试后进入 `0.4.0`）
- 测试模型：界面默认的 `DeepSeek-V4.1-Flash`，Low 档
- 范围：只做第四阶段数学可视化；互动练习、Java 可视化、学习进度没有开发。

> 结论：单元测试 **60/60** 通过；官方接口与生命周期验证通过；在真实 Harness 桌面对话里，8 轮请求中的矩阵、行列式、向量、线性变换、函数图像、推导、异常回退与开关切换均有实际结果。测试中发现并修复了 3 个真实问题（矩阵括号间距、函数输入框被全局大写化、关闭可视化后仍输出 mathviz），修复后都复测通过。**不能把本报告理解为**所有模型、所有输入、整机重启后的长期稳定性已经验证；本阶段尚未验证的内容列在末尾。

## 1. 本阶段实现

### 1.1 接入方式

- 使用官方 UI Slot **`conversation.chat.markdown.fence`**，注册语言键 `mathviz`（模块 `client.js` 内）。它只接管 ` ```mathviz ` 围栏代码块；其他 Markdown 和 LaTeX 仍由 Harness 原渲染器处理。
- 模型得到的输出协议由 `prompt.js` 的可视化段落说明；该段落只在 `teachingEnabled === true` 且 `visualizationEnabled === true` 时注入。
- `visualizationEnabled === false` 时注入单独的关闭说明 `VISUAL_OFF_GUIDANCE`；教学关闭时整段教学提示都不注入。
- 所有图示数据是**严格校验后的 JSON**（allow-list、有限数字、长度/行列/步数上限），不是 HTML、SVG 源、JSX、JavaScript 或待执行代码。函数图表达式由客户端内的词法/语法分析器解析为 AST，再求值；代码中不存在 `eval`、`new Function`、`innerHTML`、`dangerouslySetInnerHTML` 或定时器注入。
- 7 种 `mathviz` 图（matrix、gaussian、determinant、vector、transform、function、derivation）都由本地 React/SVG 组件绘制。没有引入外部 CDN、网络库或第三方运行时。

### 1.2 支持的 kind

| kind | 用途 | 界面能力 | 主要上限 |
| --- | --- | --- | --- |
| `matrix` | 矩阵展示、编辑、秩与行列式 | 数值输入、恢复原值、实时重新计算 `rank` / `det`；`show` 可选 | 6 行 × 8 列 |
| `gaussian` | 高斯消元逐步演示 | 每一步展示行变换说明、完整矩阵、主元高亮；`上一步` / `重播` / `下一步` / 暂停；结束给出秩、是否矛盾、主元列 | 8 行 × 10 列（含增广列） |
| `determinant` | 按第一行展开的行列式过程 | 每一步给出符号、元素、余子式、部分和；支持上一步/下一步/重播 | 4 阶 |
| `vector` | 二维向量与坐标系 | 坐标轴、网格、带标签的箭头、图例 | 最多 6 个 |
| `transform` | 2×2 线性变换 | 原单位正方形虚线、变换后图形、基向量像、行列式/面积缩放；矩阵可改并实时重画 | 2×2 |
| `function` | 函数图像 | 可改表达式；自动 y 范围；坐标轴与刻度 | 表达式 160 字符；`[-5,5]` 等区间由 spec 指定；可改表达式，**不**可改定义域 |
| `derivation` | 分步数学推导 | 一次显示一步，上一步/下一步/重播/暂停 | 1–20 步 |
| 任意 | 可加 `title`（≤80 字）和 `note`（≤240 字） | 显示在卡片头部 | 静态文本，按纯文本渲染 |

其他通用约束：数字必须在有限且合理范围内；未知 kind/多余字段/超限/长度不符会被拒绝；拒绝或解析失败时显示错误卡与可展开的源代码，不执行任何内容。

### 1.3 源代码位置

- `client.js`：`mathviz` 协议解析、数值校验、高斯/行列式步骤生成、函数解析与绘图、矩阵/推导等 React 组件、样式和 fence 注册。
- `prompt.js`：`VISUAL_GUIDANCE`、`VISUAL_OFF_GUIDANCE`，以及 `buildTeachingPrompt` 的按开关拼接逻辑。
- `teaching-companion/SKILL.md` 与 `references/visualization-guidelines.md`：说明何时用图、怎样用 `mathviz`、安全边界与当前不支持的内容。
- `scripts/mathviz.test.mjs`：新增 28 项纯函数与注册回归测试。

## 2. 验证分类

### 2.1 单元测试通过

最终一次全量运行（在恢复默认偏好、完成全部代码修复之后）：

| 测试套件 | 结果 | 覆盖内容 |
| --- | --- | --- |
| `node --check index.js prompt.js skill.js client.js` | 通过 | 四个文件语法 |
| `scripts/prompt.test.mjs` | **10/10** | 教学关/缺记录/畸形记录返回空；section 名称与 order；三风格存在且不同；共享人格边界；未知风格回退；不插值聊天或额外设置；可视化开/关与 `VISUAL_OFF_GUIDANCE`；三风格在可视化开启时仍不同；提示文本保持静态 |
| `scripts/skill.test.mjs` | **5/5** | `SKILL.md` 以原生注册形状可装载；引用/样例存在可读且非空；frontmatter 解析；缺失 Skill 的明确失败与核心提示仍工作；Skill 声明的 mathviz 能力与真实界面一致 |
| `scripts/host.test.mjs` | **17/17** | 导出与路由；启动/热更新时注册、释放、重注册；风格即时生效；Skill 仅在教学开时注册；Skill 注册抛错不阻断；HTTP 校验/并发/16 KiB/重置；持久化与重启；卸载清理；存储失败恢复 |
| `scripts/mathviz.test.mjs` | **28/28** | 六组：严格 allow-list 解析；高斯步骤/秩/矛盾/无解、`rref` 与增广列；行列式展开项/部分和/结果；函数表达式安全解析与绘图；数字格式/刻度/可编辑草稿校验；dock/overlay/mathviz fence 注册仍在 |

合计 **60/60**，退出码 0。除上述单元外，本阶段还用真实窗口做了下面的检查。

### 2.2 接口与生命周期验证通过

- 用 `plugin_manager` 启用 / 禁用 `include:learning-companion`；未手工修改 DSH 核心。
- 打开/关闭可视化开关后，实际会话的 system prompt 更新中出现 / 移除可视化段落；`systemPrompt.section` 的 `text` 回调在**下一次模型请求**读到新值，无需重启（第三阶段已有此机制的接口/单测，本阶段新增了可视化开关分支的单测）。
- 开关为关时，补充的 `VISUAL_OFF_GUIDANCE` 明确禁止本轮输出 `mathviz`；补上这段之后，真实对话才从“仍输出 mathviz”变为“只用 LaTeX 文字”。
- 打开 Skill 目录时，`teaching-companion` 正常由 DSH 的 skill catalog 提供；真实会话首轮 `skill` 工具调用成功（4018 字正文 + `resourceBase`）。未加载的 Skill 不影响提示词工作。
- 真实控制测试使用的是最终构建：通过 DSH 的可访问性树调用 Gaussian 的按钮，`上一步`、`重播`、`下一步` 的状态转移见 2.3 的第 8 条。

### 2.3 真实对话测试通过

**会话**：`session-57223714-e7d2-4b2a-b336-8bed85b06d15`（界面标题“高斯消元法解方程组”，`standard` 预设）。完整 transcript：`docs/evidence/fourth-stage/mathviz-session.md`；原始会话日志：`docs/evidence/fourth-stage/raw/mathviz-session.session.v4.jsonl.zstd`。

| # | 真实请求 / 操作 | 实际观察 | 结论 |
| --- | --- | --- | --- |
| 1 | “请用高斯消元法一步步解这个方程组：x + y = 2, 2x + 2y = 5。我想看每一次行变换。” | 模型先加载 `teaching-companion`，输出 `gaussian` 围栏；卡片显示 1/2 的增广矩阵 `[1 1 \| 2; 2 2 \| 5]` 和“原矩阵”；下一步为 `R2 ← R2 − 2R1`，第二行变 `[0 0 \| 1]`；结果分析 `rank(A)=1`、`rank([A\|b])=2`、主元列 1、“方程组无解”。 | 通过（图 01、02、03） |
| 2 | “现在换一个例子：请展示矩阵 [[1,2],[3,4]]，我想能改里面的数字，并看到它的秩和行列式。” | 输出可编辑 `matrix`；初始 rank 2、det −2。把左上角 1 改为 2 后，界面实时显示 rank 2、det 2（即 `2×4−2×3`）；恢复原值后回到 1 与 −2。 | 通过（图 04） |
| 3 | 一次请求分别用 `determinant`、`vector`、`transform` 展示：3×3 行列式 `[[2,1,0],[1,2,1],[0,1,2]]`；向量 a=(3,2), b=(−1,2)；变换 `[[0,−1],[1,0]]` 且可改。 | 三个 `mathviz` 块都被独立渲染。行列式从 1/4（`+2·det(M1)=6` 之前）到 2/4，显示第一个非零项与部分和 6；向量图画对了 a、b 两点方向；变换初始显示单位正方形逆时针旋转 90°、e₁→(0,1)、e₂→(−1,0)。把左上角 0 改为 1 后，图形变为剪切后的平行四边形、e₁→(1,1)、行列式 1、面积缩放 ×1，说明编辑回调重新绘图。 | 通过（图 05–09） |
| 4 | 请画 `f(x)=x^2*sin(x)` 于 [-5,5] 并允许改表达式；再逐步推导 `(a+b)^2`。 | 函数图显示表达式输入框、定义域 `[-5,5]`、曲线和刻度；把表达式改为 `sin(x)` 后振幅/曲线更新。推导卡显示 1/5，下一步显示 2/5 与前两步及说明。 | 通过（图 10、11）；有两处非阻断观察，见第 4 节 |
| 5 | 要求模型**原样输出**畸形 `mathviz`：`{"kind":"matrix","matrix":[[1,2],"oops"]}`。 | 没有崩溃或执行；显示“这个图示暂时无法显示 / 图示数据格式不正确。可以查看源代码……”和具体错误“matrix 的每一行必须一样长”；可展开“查看图示源代码”，文本被当普通文本展示。 | 通过（图 12） |
| 6 | 在设置里关闭“可视化讲解”，然后继续要求“请再演示矩阵 [[3,1],[2,4]] 的行列式计算，我想看逐步过程。” | **第一次 Bug**：模型仍输出 `mathviz`（图 14），因为只删掉开启指导后模型沿用了上文习惯。修复：向 prompt 加上显式 `VISUAL_OFF_GUIDANCE`。重新加载后，同样请求（矩阵 `[[4,2],[1,3]]`）只返回 LaTeX 行列式展开与最终值 10，没有 mathviz 围栏或图卡（图 15）。 | 修复后通过；Bug 保留为证据 |
| 7 | 在设置里点“恢复默认”，使教学、自然引导、可视化再次开启；随后要求用 mathviz 展示 `[[5,6],[7,8]]`。 | 设置回到默认（图 16）；下一轮重新出现 `matrix` 卡，rank 2、det −2，文字给出 `5×8−6×7=40−42=−2`（图 17）。 | 通过 |
| 8 | 回到最终构建的 Gaussian 卡，实际点击 / 调用 `下一步`、`上一步`、`重播` | `下一步`：1/2→2/2；`上一步`：2/2→1/2（图 18）；在 1/2 点 `重播` 后按钮变“暂停”、显示 1/2（图 20），约 1.5 秒后自动到 2/2 并显示完整结果分析（图 19）。这些 UI 操作没有进入模型 transcript，由 CUA 截图与当时状态记录作证。 | 通过 |

补充：第 2 项编辑是在真实矩阵卡输入框中完成；第 3 项变换的编辑也通过真实输入完成。编辑本身不会产生新的模型轮次，所以 transcript 只记录到“模型请求”为止，交互结果以截图与人工观察记录。

## 3. 本阶段发现并修复的问题

1. **矩阵括号被拉得很远**：`.lc-vizMatrix` 继承了全局/默认 `margin: 0 auto`，在宽卡片里左右展开。改为 `margin: 0` 并重载后，矩阵紧凑、居中关系正确（对比：图 14 之前阶段的 22:34 截图不在最终证据里；修复后的图 04）。
2. **函数表达式输入框被全局大写**：DSH 输入样式把 `sin(x)` 显示成 `SIN(X)`，会误导大小写敏感的函数名。为 `.lc-vizExprInput` 和 `.lc-vizCellInput` 显式设 `text-transform: none !important`；重载后输入 `sin(x)` 正常显示且曲线正确（图 10）。
3. **关闭可视化后模型仍沿用前面的 mathviz 习惯**：见上表第 6 项。加入 `VISUAL_OFF_GUIDANCE` 后单测 10/10，并在真实对话中复测通过。
4. **测试脚本自身的问题**（不是产品 Bug）：`session-report.mjs` 原来只取 assistant 的一个 text part，导致含多个 part 的 mathviz 回答看起来只有前后两句。已改为拼接全部 text part；更新后的 transcript 包含围栏与 JSON（这是证据完整性问题）。
5. **UI 控件复核方式**：早期用截图坐标点击“上一步 / 重播”没有命中按钮（点击落在卡片空白）；换用 DSH 窗口的可访问性树按 Button 调用后验证通过。此前的“未变化”是测试动作问题，不是按钮失效。

## 4. 真实对话中的非阻断观察

- 第 4 项中，模型在解释函数图时写了“定义域目前固定为 `[0,5]` 之外的 `[-5,5]`”，其中 `[0,5]` 是它的口误；卡片实际只显示定义域 `[-5,5]`。功能未受影响。
- 函数图的**定义域目前不可在卡片内编辑**（表达式可改；若要换区间，需模型用新的 `domain` 生成新图）。本阶段不把这一点宣称为已实现。
- 第 4 项在产出图前，模型额外调用了一次 `dsh-doc` Skill 并尝试搜索 `mathviz` 的官方文档；没有导致用户可见错误，最终也正确输出。这属于模型行为，不是插件报错。
- 第 3 项中，模型在行列式卡片 1/4 的正文里已经写出了最终值 4（图和叙述有部分重复）。不影响“逐步展开”功能，但讲解与图的去重仍有改进空间。
- “关闭可视化”目前是**提示词层行为控制**：开关关闭时本轮不会收到开启指导，而会收到明确的禁止输出说明；`mathviz` fence 渲染器本身始终注册。如果模型违背指令、或用户手写 `mathviz` 围栏，卡片仍会渲染。若需要硬性禁止，应在 fence 层增加设置读取；本阶段未做，避免改动已稳定的客户端设置通道之外的状态同步。
- 模型输出的 `mathviz` JSON 若字段不合法，会显示错误卡与源码，不会尝试修复或执行。

## 5. 尚未验证 / 本阶段未做

- 没有做退出并重启 Harness 的整机验收（计划第八阶段）；本阶段的重启替代验证是 host 单测里的存储/注册恢复与界面禁用→启用重载。
- 只在一个模型（`DeepSeek-V4.1-Flash` Low）、`standard` 预设、一个真实会话里测试；未比较其他 provider/模型，也未做长对话或重复随机试验。
- 没有验证多窗口同时打开并修改可视化开关时的界面一致性与并发刷新。
- 没有做无障碍专项审计（虽然控件是可聚焦的按钮/输入框，并带 `aria-label`/`aria-live`）；没有做移动端/窄屏布局专项测试。
- 没有实现第五阶段互动答题卡、第六阶段 Java 可视化、第七阶段学习进度，也没有把“互动练习”开关接入任何模型行为（它仍只保存偏好）。
- 本阶段没有实现模型可自由提供的 SVG / Canvas / Mermaid 通用图形通道；只实现了上表的 7 种受约束数学图。LaTeX 由 DSH 自带 Markdown 渲染器提供，本插件没有另造 LaTeX 引擎。

## 6. 证据索引

- 完整真实 transcript：[`docs/evidence/fourth-stage/mathviz-session.md`](docs/evidence/fourth-stage/mathviz-session.md)
- 原始会话日志：[`docs/evidence/fourth-stage/raw/mathviz-session.session.v4.jsonl.zstd`](docs/evidence/fourth-stage/raw/mathviz-session.session.v4.jsonl.zstd)
- 文件哈希清单：[`docs/evidence/fourth-stage/SHA256SUMS.txt`](docs/evidence/fourth-stage/SHA256SUMS.txt)
- 截图（按时间）：
  - 高斯：`01-gaussian-step1.webp`、`02-gaussian-step2.webp`、`03-gaussian-result.webp`、`18-gaussian-step1-after-previous.webp`、`19-gaussian-replay-step2.webp`、`20-gaussian-replay-paused-step1.webp`
  - 矩阵：`04-matrix-default.webp`、`17-matrix-restored-on.webp`
  - 行列式：`05-determinant-step1.webp`、`06-determinant-step2.webp`
  - 向量 / 变换：`07-vector.webp`、`08-transform-initial.webp`、`09-transform-edited.webp`
  - 函数 / 推导：`10-function-after-fix.webp`、`11-derivation-step2.webp`
  - 健壮性与开关：`12-invalid-spec-fallback.webp`、`13-dialog-visualization-off.webp`、`14-off-bug-before-fix.webp`、`15-off-fixed-plain-latex.webp`、`16-dialog-defaults-restored.webp`
- 第三阶段记录（保留）：[`THIRD_STAGE_VERIFICATION.md`](THIRD_STAGE_VERIFICATION.md)；旧文档 [`docs/VERIFICATION.md`](docs/VERIFICATION.md) 是第二阶段历史记录。

## 7. 复现命令

```powershell
cd 'F:\整个工具人\learning-companion'
$node = '.\.tools\node-v24.24.0-win-x64\node.exe'
& $node --check index.js
& $node --check prompt.js
& $node --check skill.js
& $node --check client.js
& $node scripts\prompt.test.mjs   # 10/10
& $node scripts\skill.test.mjs    # 5/5
& $node scripts\host.test.mjs     # 17/17
& $node scripts\mathviz.test.mjs  # 28/28
& $node scripts\session-report.mjs docs\evidence\fourth-stage\raw\mathviz-session.session.v4.jsonl.zstd --out temp.md
```

修改本地源码或 Skill 后，仍建议用**禁用 → 等待 → 启用**重载；最终状态已恢复默认（教学开、自然引导、可视化开、互动练习开；外观“跟随系统”）。
