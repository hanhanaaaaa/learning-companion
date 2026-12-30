# 第六阶段实测报告：Java 编程教学可视化（javaviz）

- 日期：2026-12-30（Asia/Shanghai）
- 插件：`@local/learning-companion` `0.6.0`，宿主 DeepSeek Harness `0.3.0-rc.5`（桌面端）
- 测试模型：`DeepSeek-V4.1-Flash`（High），`standard` 预设，真实会话
- 快速结论：**五种卡片（walkthrough / trace / oop / dispatch / errors）全部经真实对话渲染与交互验收；本地 tokenizer 语法高亮生效；畸形围栏显示错误徽标；「Java 可视化」开关双向生效（提示词实测抓取）；第四、五阶段功能未回退；单元测试 368/368 通过。**

## 1. 本阶段实现

### 1.1 接入方式

- 复用官方槽位 `conversation.chat.markdown.fence`，新注册 `key: 'javaviz'`、id `@local/learning-companion/fence/javaviz`；与 mathviz、quiz 同机制，不注入 DOM、不改 Harness 核心。
- 设置新增第五个偏好字段 `javaVizEnabled`（默认 true）：Host `normalizeSettings` / `sanitizePatch` 同步扩为五字段；设置弹层新增「Java 可视化」开关；`buildTeachingPrompt` 按它拼接 `JAVA_VIZ_GUIDANCE`（开启契约）或 `JAVA_VIZ_OFF_GUIDANCE`（显式禁用），与可视化、互动练习开关互相独立。
- 围栏数据是**演示数据**：插件不编译、不运行、不调试 Java；卡片脚注固定显示「演示数据：卡片不会运行代码，步骤来自老师的人工推演。」

### 1.2 支持的五种 kind（严格 allow-list）

- `walkthrough`：代码（≤120 行）+ 1–24 步逐行讲解（lines 行号区间 + say + 可选 vars≤8）。
- `trace`：代码 + 1–40 步执行轨迹（line、vars≤12 含 changed 高亮、stack≤8 帧、可选 io 输出行），复用 `useVizStepper` 上一步/下一步/重播。
- `oop`：classes 1–8（extends、fields/methods 各≤10）+ objects≤6（字段值、refs 引用）。
- `dispatch`：call（expr/declaredType/method）+ hierarchy≤6（自运行时类往上）+ runtimeClass + resolution（outcome ∈ overrides/inherited/declared-here/missing）+ result。
- `errors`：code + errors 1–6（line 必须在行数内，kind ∈ compile/runtime/logic，message/fix/explain）+ 可选 runOutput。
- 通用 `title`（≤80）/ `note`（≤240）；未知字段、超限、非法枚举一律拒绝并显示错误卡；围栏正文上限 24000 字符，非法 JSON 报「JSON 解析失败：…」原文错误。
- Java 语法高亮由**本地 tokenizer**（`javaTokenize`）完成：关键字/类型/字面量/字符串/字符/数字（hex、下划线、指数、后缀）/注解/行与块注释/运算符（最长匹配，含 `->`、`::`、`>>>=`）；不引入高亮库，不执行任何模型生成的代码。

### 1.3 卡片交互

- 五类卡片共用徽标 + 标题 + note 头部；walkthrough/trace 为代码高亮 + 步进器（步骤标签「步骤 N / M」、到界禁用、重播 1.5s 自动播放）；trace 同时渲染变量表（变化行高亮）与调用栈（栈底→栈顶，当前帧高亮）。
- oop 画类框（extends 连线）与对象框（字段值、引用标签）；dispatch 画自下而上查找链（命中绿色、跳过灰色）+「实际执行」结论；errors 高亮错误行并逐条列「定位 / 修复建议 / 原理」。
- 流式生成中显示「正在生成 Java 演示卡…」占位；畸形数据显示「这张卡片暂时无法显示」错误卡 + 可展开原文；渲染异常被错误边界兜住。
- 深浅色主题与 reduced-motion 适配；中英文词典（`javaViz*` / `javaviz*` 36 键）。

### 1.4 源代码位置

- `client.js`：`JAVA_VIZ_LIMITS`、`jv*` 校验器族、`javavizWalkthrough/Trace/Oop/Dispatch/Errors`、`javavizNormalize`、`parseJavaviz`、`javaTokenize`、`JvCodeBlock/JvVarsTable/JvStack/JvCardHead`、`JvWalkthroughCard/JvTraceCard/JvOopCard/JvDispatchCard/JvErrorsCard`、`JavavizCard`、`JavavizFenceLayer`；CSS `.lc-jv*`；`__test` 新增导出。
- `prompt.js`：`JAVA_VIZ_GUIDANCE` / `JAVA_VIZ_OFF_GUIDANCE`。
- `index.js`：五字段存储与 HTTP 校验；设置弹层开关在 `client.js`。
- `scripts/javaviz.test.mjs`：70 项。

## 2. 验证分类

### 2.1 单元测试通过（368/368）

| 套件 | 数量 | 覆盖 |
| --- | --- | --- |
| javaviz | 70/70 | 五种 kind 合法/非法形态、allow-list（未知字段/类型/枚举/越界行号）、尺寸与数量上限、JSON 信封（空/超 24000/非对象/解析失败）、tokenize（关键字、字符串转义、块注释跨行、数字形态、运算符最长匹配、不抛异常） |
| quiz | 94/94 | 第五阶段回归，未改动 |
| mathviz | 165/165 | 第四阶段回归；**计数改为动态汇总**（原 28/28 为手写标签，实际 165 项，历史文档按当时真实执行结果记录） |
| host | 18/18 | 新增 javaVizEnabled 默认值、normalize/sanitizePatch 五字段、非法 patch 拒绝 |
| prompt | 14/14 | 新增开启契约注入、关闭显式禁用、与 visualization/interactive 独立 |
| skill | 7/7 | SKILL.md 含 javaviz 五 kind 协议、诚实边界（非真实运行）、关闭分支；references 同步 |

### 2.2 真实对话验收（8 张截图 + 转录，`docs/evidence/sixth-stage/`）

测试会话 `session-d817241f-d561-4838-b2ea-7bac4702d6a1`（「Java多态的方法调用解析」，7 轮学生发言）：

1. **oop + dispatch**：提问 `Animal a = new Dog(); a.shout();` 为什么调 Dog——模型同轮产出 oop 卡（Animal/Dog 类框、extends、对象 a）与 dispatch 卡（声明类型 Animal / 运行时类型 Dog、自下而上查找链 Dog 命中→Animal 跳过→Object 跳过、「实际执行 Dog.shout()」），并附变式 quiz 卡（截图 02、03）——**第五阶段 quiz 回归在同轮通过**。
2. **trace + 步进器**：`while (i <= 5)` 求和——trace 卡 18 步，CUA 实测「下一步」×2 → 「步骤 2 / 18」、say 文本同步、「上一步」起始禁用、「重播」可用；变量 i 变化高亮；最终 sum=15 与正文一致（截图 04）。
3. **errors**：三处坏代码（`int count = "abc";`、缺分号、`i <= names.length` 越界）——errors 卡逐条显示 编译错误×2 + 运行时错误×1、行号、修复建议；正文讲解与卡片不重复（截图 05、06）。
4. **畸形围栏 → 错误徽标**：要求模型原样输出残缺 JSON `{"kind":"trace","steps":[{"oops":true}`（首轮被压成行内代码，第二轮明确三行格式后成功）——界面渲染「这张卡片暂时无法显示」错误卡，附「JSON 解析失败：Expected ',' or ']' after array element…」与可展开原文，无崩溃（截图 07）。
5. **关闭「Java 可视化」**：设置弹层关闭开关后，本轮请求的 system 提示词实测携带「Java 可视化已关闭…不要输出 javaviz 围栏」；教师随后回答 for 求和改用普通 java 代码块 + 文字逐行讲解，**无新 javaviz 卡**；同轮 quiz 卡照常可用（互动练习开关独立），且卡片内提交错误答案「1」→「回答错误 · 第 1 次作答」判分回归通过（截图 08）。
6. **重新开启**：恢复开关后本轮提示词携带完整 javaviz 契约（抓取替换后的 teaching-persona 确认）。测试后设置恢复默认（全开）。
7. **walkthrough**：真实对话中模型对 for 循环讲解自然选用 trace 而非 walkthrough（两者共用同一渲染管线）；walkthrough 的卡片形态由 70 项单测覆盖（steps 行号区间高亮、vars 上限、say 长度）。

### 2.3 过程中发现并修复的真实问题

1. `prompt.js` 契约文本初版含未转义反引号导致语法错误；教训：apply_patch 不解释 `\n` 转义，长模板文本要按字面写。
2. 跨 realm 断言：`node --test` 里 client 模块的数组与测试进程 `assert` 的 realm 不同，`deepStrictEqual` 报原型差异 → 统一 JSON 序列化比较（沿用第四阶段教训）。
3. mathviz 测试尾部计数 28/28 是手写常量，与真实执行数 165 不符 → 改为 `checks` 动态汇总，README/状态文档同步更正。
4. CUA 操作教训（不影响产品）：设置弹层底部「关闭」与窗口标题栏「关闭」在可访问性树中易混淆，误点导致主窗口关闭——`Start-Process` 重新拉起即可恢复，会话与设置无损；坐标点击前必须本轮有截图；`typeText` 前必须真实聚焦（invoke Edit 不保证聚焦，坐标点击最稳）。

## 3. 已知限制

1. **演示数据不是真实执行**：轨迹/分派/报错内容由模型人工推演，可能与真实 JVM 行为有出入；卡片脚注与提示词契约都强制声明，但不能杜绝模型推演错误——依赖教师自觉与文字复核。
2. **关闭开关仍是提示词层控制**：fence 始终注册，用户手写 javaviz 围栏或模型违背指令时照常渲染（与 mathviz/quiz 同病，已列 TODO）。
3. 用户消息气泡不渲染围栏（DSH 行为），错误徽标只出现在助手回复里；实测通过让模型原样复述畸形围栏达成。
4. `dispatch` 只演示「按运行时类自下而上查找」，不覆盖 `super` 调用的多级链、接口默认方法冲突（diamond）等进阶语义；oop 的 refs 引用箭头在真实对话中未单独出卡验证（单测覆盖数据校验）。
5. 高亮是词法级（tokenizer），不做语义分析；`var`、泛型参数、record 等新语法按普通标识符着色。
6. 单一模型、单会话验证；未做重启、跨模型、并发（第八阶段）。
7. 英文界面词典就位但未做英文 UI 实测。

## 4. 未验证（留给后续阶段）

- 真正退出重启 Harness 后 javaviz 注册与设置持久性（第八阶段）。
- 跨模型遵循度（不同 provider 对五 kind 契约的产出质量）。
- 长对话 / 上下文压缩后卡片与开关行为的稳定性。
- 学习进度回传（第七阶段：把卡片作答与演示步骤变成可诊断数据）。

## 5. 证据清单

`docs/evidence/sixth-stage/`（含 `SHA256SUMS.txt`）：

- 截图 8 张：01 设置开关、02 quiz 回归、03 oop+dispatch、03b dispatch 全卡、04 trace 步进、05/06 errors 卡、07 畸形围栏错误徽标、08 关闭后代码块+文字（含 quiz 判分回归）。
- `session-javaviz-live.md`：7 轮完整转录（学生发言 7、助手正文 7、skill 调用 5、系统消息 2）。
- `session-d817241f.v4.jsonl.zstd`：原始会话日志副本。

## 6. 第四、五阶段无破坏

- quiz：同轮出卡、判分（错答计次）、提示/解析按钮回归通过（截图 02、08）。
- mathviz：165 项单测全绿；本阶段未触碰其解析与组件路径；教学会话中矩阵类问题仍走 mathviz。
- 教学人格 / 风格 / Skill / 存储：host 18/18、prompt 14/14、skill 7/7 回归通过；设置弹层原有四项 + 新开关共存。
