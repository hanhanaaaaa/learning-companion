# Learning Companion 项目状态

- 更新时间：2026-12-29（Asia/Shanghai）
- 宿主：DeepSeek Harness `0.3.0-rc.5`（桌面端 profile `desktop`）
- 插件：`@local/learning-companion`，版本 `0.4.0`
- 当前阶段：**第四阶段已通过 ChatGPT 审查验收；正在进行文档一致性修正，随后进入第五阶段（互动教学）。**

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

详细测试和截图见 [`FOURTH_STAGE_VERIFICATION.md`](FOURTH_STAGE_VERIFICATION.md)；第三阶段记录仍保留在 [`THIRD_STAGE_VERIFICATION.md`](THIRD_STAGE_VERIFICATION.md)。

## 当前实测结论

| 验证 | 结果 | 依据 |
| --- | --- | --- |
| 单元测试 | **60/60 通过** | prompt 10/10、skill 5/5、host 17/17、mathviz 28/28；四个 JS 文件 `--check` 通过 |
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

1. 矩阵括号被 `margin: 0 auto` 撑到卡片两侧 → 改 `margin: 0` 后紧凑显示。
2. DSH 输入框全局大写样式把 `sin(x)` 变成 `SIN(X)` → 对表达式 / 单元格输入显式 `text-transform: none !important`。
3. 关闭可视化时，仅移除开启指导不够，模型会沿用上文 mathviz 习惯 → 增加 `VISUAL_OFF_GUIDANCE`，单测 10/10，真实复测通过。
4. 证据脚本 `session-report.mjs` 只保留一个 assistant text part，会漏掉 mathviz 代码块 → 改为拼接全部 text parts 后重新导出；属于证据工具问题，不是产品功能。

## 证据与文档

- 第四阶段实测报告：[`FOURTH_STAGE_VERIFICATION.md`](FOURTH_STAGE_VERIFICATION.md)
- 真实会话转录：[`docs/evidence/fourth-stage/mathviz-session.md`](docs/evidence/fourth-stage/mathviz-session.md)
- 原始日志、20 张截图与 SHA-256：[`docs/evidence/fourth-stage/`](docs/evidence/fourth-stage/)
- 第三阶段实测（保留）：[`THIRD_STAGE_VERIFICATION.md`](THIRD_STAGE_VERIFICATION.md)、[`docs/evidence/third-stage/`](docs/evidence/third-stage/)
- 技术报告：[`TECHNICAL_REPORT.md`](TECHNICAL_REPORT.md) · 开发日志：[`DEVELOPMENT_LOG.md`](DEVELOPMENT_LOG.md) · 待办：[`TODO.md`](TODO.md)
- 第二阶段记录（保留）：[`docs/VERIFICATION.md`](docs/VERIFICATION.md)
- 第一阶段可行性报告（保留）：[`docs/stage-1-feasibility.md`](docs/stage-1-feasibility.md)

## 当前运行状态

- 插件已启用并重载最终 `0.4.0` 源码。
- 设置已恢复默认：教学开启、自然引导、可视化讲解开、互动练习开。
- DSH 外观恢复「跟随系统」。
- 没有修改 DSH 核心；没有写入 / 导出密码或 Cookie；没有把聊天内容发给外部服务；插件没有新增外部网络请求。
- 当前没有任何第五阶段的互动答题卡 / 判题功能、第六阶段 Java 可视化或第七阶段学习进度代码。

## 已知限制与观察

1. **关闭可视化是提示词层行为控制**：提示词会明确禁止本轮输出 `mathviz`，但 fence 渲染器始终注册；若模型不遵守或用户手写 `mathviz` 围栏，仍会渲染。本阶段没有加硬性拦截。
2. **函数定义域不可编辑**：表达式可在卡片内改；定义域由生成图时的 `domain` 指定，换区间需模型重新生成图。
3. 第 4 项真实回答里，模型口述“定义域固定为 `[0,5]` 之外的 `[-5,5]`”，`[0,5]` 是模型笔误；卡片实际为 `[-5,5]`。
4. 行列式 3×3 的 1/4 步，模型在正文中已给出最终值 4；图与讲解的独立性还有改进空间。
5. 测试模型（`DeepSeek-V4.1-Flash` Low）在生成函数图前额外调用过 `dsh-doc` 并尝试查 `mathviz` 文档；未导致用户可见错误。
6. 只在单一模型、`standard` 预设、单个真实会话中验证；没有做跨模型、长对话、多窗口并发或真正退出重启 Harness（计划第八阶段）。
7. 第三阶段保留意见仍在：答错的提示梯度、严格模式额外加载学习方法类 Skill 等，可在后续继续收紧。

## 下一步

- 等待 ChatGPT 对第四阶段的代码、真实对话、证据与限制进行审查。
- 审查通过后才进入第五阶段（互动教学）；当前不提前开发。
