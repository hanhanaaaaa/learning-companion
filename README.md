# Learning Companion

面向 DeepSeek Harness 的原生教学增强插件。**第六阶段：Java 编程教学可视化（javaviz）已完成开发与真实对话验收（2026-12-30，368/368 单测）**，等待审查；第五阶段互动练习卡已验收通过；学习记录尚未开始。

- 插件 ID：`@local/learning-companion`
- 当前版本：`0.6.0`（第五阶段 `0.5.0`，第四阶段 `0.4.0`，第三阶段 `0.3.0`）
- 目标宿主：DeepSeek Harness `0.3.0-rc.5`
- 当前状态：[PROJECT_STATUS.md](PROJECT_STATUS.md)
- 第六阶段实测：[SIXTH_STAGE_VERIFICATION.md](SIXTH_STAGE_VERIFICATION.md)
- 第五阶段实测：[FIFTH_STAGE_VERIFICATION.md](FIFTH_STAGE_VERIFICATION.md)
- 第四阶段实测：[FOURTH_STAGE_VERIFICATION.md](FOURTH_STAGE_VERIFICATION.md)
- 第三阶段实测（保留）：[THIRD_STAGE_VERIFICATION.md](THIRD_STAGE_VERIFICATION.md)
- 技术报告：[TECHNICAL_REPORT.md](TECHNICAL_REPORT.md) · 开发日志：[DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) · 待办：[TODO.md](TODO.md)

## 现在能做什么

- 底部状态栏的「学习伴侣」入口打开设置弹层。
- 开关**教学模式**，选择**自然引导 / 简明直接 / 严格循序**；保存可视化讲解、互动练习偏好。
- 教学开启时，每次模型请求注入当前设置对应的教学人格；风格切换在**下一次请求**生效，无需重启。
- 教学开启时，原生 Skill `teaching-companion` 出现在技能目录中；教学关闭或插件卸载时教学提示词与 Skill 注册被释放。
- **第四阶段新增**：打开「可视化讲解」后，模型可以在合适的数学讲解中使用 ` ```mathviz ` 围栏；插件用官方 `conversation.chat.markdown.fence` 把它渲染成真正可交互的本地图卡：
  - 可编辑矩阵（秩、行列式实时更新、恢复原值）；
  - 高斯消元逐步演示（行变换说明、主元高亮、上一步 / 重播 / 下一步 / 暂停、无解与秩分析）；
  - 行列式按第一行展开的逐步过程；
  - 二维向量与坐标系；
  - 2×2 线性变换（单位正方形、基向量的像、行列式与面积缩放、可编辑）；
  - 函数图像（可改表达式、自动 y 范围、刻度）；
  - 分步数学推导；
  - 7 种图（matrix、gaussian、determinant、vector、transform、function、derivation）共享严格 JSON allow-list 与尺寸/数字上限；畸形数据只显示错误卡和原文，不执行。
- 关闭「可视化讲解」时，本轮提示词明确禁止 `mathviz`，回到文字 + LaTeX；但这目前是提示词层控制，fence 始终注册（详见限制）。
- 普通闲聊、翻译、润色、生文件、要求简短答案等不强行进入教学。
- 本机 `storageDomain` 保存偏好；设置界面适配深浅色主题。
- **第五阶段新增**：打开「互动练习」后，模型可以在教学节奏中使用 ` ```quiz ` 围栏；插件把它渲染成真正可作答、本地即时判分的练习卡：
  - 四种题型：单选（A–F 选项）、判断（✓/✗）、填空（文本，NFKC/大小写/空白/标点归一，可列多个可接受答案）、计算（数字或算式 `3/4`、`2^10`、`sin(pi/2)`，复用无 `eval` 的 AST 求值，支持容差）；
  - 提交后显示对错与作答次数；答错后可 再试一次 / 看提示 / 看参考答案与解析（参考答案仅答错后显示，避免泄漏）；揭示解析时正确选项高亮；
  - 无法解析的计算输入只提示、不计次；严格 allow-list 校验，未知字段/超限直接显示错误卡与原文，不执行任何模型生成的代码；
  - 出题时机（讲一个概念只做一题、一题一停）由提示词契约约束，实测四种题型逐个出卡。
- 关闭「互动练习」时，本轮提示词明确禁止 `quiz` 围栏、改用文字提问；但这也是提示词层控制，fence 始终注册（与可视化一致，详见限制）。
- **第六阶段新增**：打开「Java 可视化」后，模型可以在 Java 教学时使用 ` ```javaviz ` 围栏，插件把它渲染成五种本地演示卡（**不编译、不运行 Java，内容标注为人工推演的演示数据**）：
  - 逐行讲解（walkthrough：代码 + 步骤行高亮 + 变量快照）；
  - 执行轨迹（trace：1–40 步，变量变化高亮、调用栈、输入输出，复用 上一步 / 下一步 / 重播 步进器）；
  - 类与对象（oop：类框 + 继承连线 + 对象字段与引用）；
  - 多态分派（dispatch：声明类型 / 运行时类型、自下而上查找链、命中与跳过、实际执行结论）；
  - 错误诊断（errors：编译/运行时/逻辑错误定位到行、修复建议、原理讲解，代码内错误行高亮）；
  - Java 语法高亮由本地词法 tokenizer 完成（关键字/类型/字面量/字符串/注释/注解/运算符），不引入高亮库、不执行模型生成的代码；五种 kind 共享严格 JSON allow-list 与尺寸上限，畸形数据只显示错误卡和原文。
- 关闭「Java 可视化」时，本轮提示词明确禁止 `javaviz` 围栏、改用普通代码块加文字讲解（实测提示词随开关双向切换）；同样是提示词层控制，fence 始终注册。
- **尚未开始**：学习记录/进度、Mermaid/思维导图等通用图库、多选题/代码练习题型。

## 目录

```text
learning-companion/
├─ index.js                 Host：存储 + 同源 HTTP + systemPrompt + skills + 生命周期
├─ prompt.js                纯函数：教学人格、三风格、可视化开/关提示词
├─ skill.js                 读取/校验 SKILL.md，组装原生 Skill 注册对象
├─ client.js                Client：dock/settings + mathviz、quiz、javaviz 解析、组件、交互、fence 注册
├─ teaching-companion/      原生教学 Skill：SKILL.md + references/ + examples/
├─ cordis.patch.yml         Host 插件声明
├─ package.json             Bundle 清单（Host、Client、skill.js、Skill 目录、locale、icon）
├─ icon.svg                 原创图标
├─ locale/                  插件管理器的中英文标题与说明
├─ PROJECT_STATUS.md        当前状态 / 测试结论 / 已知问题
├─ SIXTH_STAGE_VERIFICATION.md   第六阶段实测、缺陷复盘、证据索引
├─ FIFTH_STAGE_VERIFICATION.md   第五阶段实测、缺陷复盘、证据索引
├─ FOURTH_STAGE_VERIFICATION.md  第四阶段实测、缺陷复盘、证据索引
├─ THIRD_STAGE_VERIFICATION.md   第三阶段实测与证据索引
├─ TECHNICAL_REPORT.md      实现与接口说明（第三、四、五、六阶段）
├─ DEVELOPMENT_LOG.md       分阶段开发日志
├─ TODO.md                  后续待办与未验证项
├─ docs/DETAIL.md           插件详情页
├─ docs/VERIFICATION.md     第二阶段实测记录（保留）
├─ docs/evidence/sixth-stage/   第六阶段转录、原始日志、8 张截图、SHA-256
├─ docs/evidence/fifth-stage/   第五阶段转录、原始日志、21 张截图、SHA-256
├─ docs/evidence/fourth-stage/  第四阶段转录、原始日志、20 张截图、SHA-256
├─ docs/evidence/third-stage/   第三阶段转录、原始日志、截图、SHA-256
├─ docs/stage-1-feasibility.md  第一阶段技术可行性报告
├─ scripts/                 prompt / skill / host / mathviz / quiz / javaviz 测试 + 会话证据抽取脚本
├─ .research/               调查副本与中间材料（不发布）
└─ .tools/                  便携 Node（仅开发/测试，不发布）
```

## 数据与接口

Host 使用 DSH 的 `storageDomain`（`learning_companion`，版本 1）保存一条设置记录。浏览器只访问同源接口：

- `GET /learning-companion/api` → `{ ok, ready, settings }`
- `POST /learning-companion/api`，`Content-Type: application/json`
  - `{ "action": "update", "patch": { "teachingEnabled": false } }`
  - `{ "action": "update", "patch": { "style": "concise" } }`
  - `{ "action": "update", "patch": { "visualizationEnabled": false } }`
  - `{ "action": "reset" }`

只接受五个偏好字段，写入前做类型 / 枚举 / 大小校验。提示词只读取 `teachingEnabled`、`style`、`visualizationEnabled`、`interactiveEnabled`、`javaVizEnabled`；不把聊天内容、Cookie、密码或无关设置放进提示词，也不发起外部网络请求。

`mathviz` 的图数据、`quiz` 的题目数据与 `javaviz` 的演示数据都只来自模型输出的围栏正文（或用户在聊天输入里手写围栏），解析后以纯文本/SVG/表单呈现，不执行模型生成的 JavaScript、Java、HTML、SVG 或样式。函数表达式与计算答案的算式由本地 AST 解析器求值；quiz 判分全部在本地完成；javaviz 的 Java 代码只做词法高亮、绝不运行。以上均不发起任何网络请求。详见 [SIXTH_STAGE_VERIFICATION.md](SIXTH_STAGE_VERIFICATION.md)、[FIFTH_STAGE_VERIFICATION.md](FIFTH_STAGE_VERIFICATION.md)、[FOURTH_STAGE_VERIFICATION.md](FOURTH_STAGE_VERIFICATION.md) 与 [TECHNICAL_REPORT.md](TECHNICAL_REPORT.md)。

本机保存位置由 DSH 决定，为 `C:\Users\lenovo\.dsh\storages\learning_companion.json`。项目源码、文档、Skill、截图与原始会话复本都在 F 盘。

## 安装与重载

在 DSH 中通过插件管理器安装本地目录：

```text
plugin_manager install_bundle  target = F:\整个工具人\learning-companion
```

安装后可在「插件」里看到 **学习伴侣**。

> 改过本地文件或 `teaching-companion/` 目录后，请用**禁用 → 等待 → 启用**来确保重载。实测中只对已启用条目调用 `set_plugin(enabled:true)` 可能返回 `changed:false, application:"applied"`，不保证新旧注册/Skill 已切换。修改客户端 `client.js` 后若界面未变，可刷新窗口或重启应用。

## 测试

```powershell
cd 'F:\整个工具人\learning-companion'
$node = '.\.tools\node-v24.24.0-win-x64\node.exe'
& $node --check index.js
& $node --check prompt.js
& $node --check skill.js
& $node --check client.js
& $node scripts\prompt.test.mjs   # 14/14 passed
& $node scripts\skill.test.mjs    # 7/7 passed
& $node scripts\host.test.mjs     # 18/18 passed
& $node scripts\mathviz.test.mjs  # 165/165 passed（计数为动态汇总；历史文档手写 28 为低估）
& $node scripts\quiz.test.mjs     # 94/94 passed
& $node scripts\javaviz.test.mjs  # 70/70 passed
```

合计 **368/368**。真实读写 / 禁用 / 样式切换 / Skill 降级记录见 [THIRD_STAGE_VERIFICATION.md](THIRD_STAGE_VERIFICATION.md)；矩阵编辑、高斯消元、行列式、向量、变换、函数图、推导、关闭与异常回退的真实测试见 [FOURTH_STAGE_VERIFICATION.md](FOURTH_STAGE_VERIFICATION.md)；四种题型作答、判分、提示/解析揭示、容差、错误卡与开关回退的真实测试见 [FIFTH_STAGE_VERIFICATION.md](FIFTH_STAGE_VERIFICATION.md)；五种 Java 卡片、语法高亮、步进交互、畸形围栏降级与开关回退的真实测试见 [SIXTH_STAGE_VERIFICATION.md](SIXTH_STAGE_VERIFICATION.md)。

查看某次会话：

```powershell
& $node scripts\session-report.mjs <session.v4.jsonl.zstd>
```

已知限制（没有整机重启、单一模型、关闭可视化/互动仅为提示词层控制、函数定义域不可编辑、练习状态不持久、部分模型口误等）写在实测报告末尾与 [TODO.md](TODO.md)，没有把尚未验证的内容宣称为通过。
