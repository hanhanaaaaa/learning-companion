# 第六阶段开发计划：Java 编程教学可视化与代码执行过程分析

- 制定：2026-12-30（依据 m03885 审查意见）
- 目标宿主/插件：DSH `0.3.0-rc.5`；`@local/learning-companion` `0.6.0`
- 定位：帮学生**看懂执行过程**。不做完整 Java IDE；**不执行任何真实代码、不启 JVM、无外部依赖/CDN**。

## 1. 范围（审查指定）

1. Java 语法高亮与逐行讲解 → kind `walkthrough`
2. 变量、基本类型、表达式变化 → kind `trace`（含调用栈侧栏）
3. 方法调用与调用栈 → `trace` 的 `stack` 字段
4. 类与对象的关系 → kind `oop`
5. 继承 / `super` / 方法重写 → `oop` 的 `extends` 边 + `dispatch`
6. 多态与运行时方法调用 → kind `dispatch`
7. 编译 / 运行 / 逻辑错误定位 → kind `errors`
8. 简单算法执行过程 → `trace`（step 即算法步骤）

明确不做：真实编译/运行、代码编辑执行、调试器接真进程、IDE 级导航。

## 2. 协议（`javaviz` 围栏，严格 allow-list）

通用：围栏代码 ≤24000 字符；`kind/title/note/code/steps/...`；`title` ≤80、`note` ≤240、`code` ≤6000 字符且 ≤120 行。未知字段直接拒绝（与 quiz 同规则，错误卡 + 可展开原文）。

- `walkthrough`: `{kind, title?, note?, code, lang:'java', steps:[{lines:[int], say, vars?}], current?}`；steps 1–24，`say` ≤400，`lines` 每行 ∈[1, 行数]；上一步/下一步/重播；当前步高亮 lines，正文纯文本（支持行内 `code` 反引号按纯文本处理，不渲染 markdown）。
- `trace`: `{kind, title?, code, frames?  /*static*/, steps:[{line, stack:[{method,vars?}], vars:[{name,type,value,changed?}], say?, io?}], notes?}`；steps 1–40；`name` ≤32、`value` ≤48、`method` ≤64、`say` ≤300；`vars` 每步 ≤12、`stack` 深度 ≤8；渲染：左侧代码高亮 + 当前行标记，右侧变量表（变化高亮）+ 调用栈条（push/pop 动画可选），底部说明与 io（stdout 行）。
- `oop`: `{kind, title?, classes:[{name, fields?, methods?, note?}], objects:[{name, class, refs?:[{to,label}], fields?:{}}], edges?:[{from,to,kind:'extends'|'implements'|'ref', via?}], note?}`；classes 1–8、objects 1–6；每类 fields/methods ≤10、字符串上限（name ≤40、field/method ≤64）。渲染：类框（名+成员）、对象框（实例+字段值）、extends 实线箭头、implements 虚线、ref 带标签箭头；无自动布局，按数组顺序纵向摆放。
- `dispatch`: `{kind, title?, code?, call:{receiver, declaredType, method}, declared:[{class, methods:[...]}], runtime:{class, overridesAt?, via?}, resolution:[{class, hit:'override'|'inherit'|'none', note?}], result?:{executesAt, note?}}`；`declared` ≤6 类、resolution ≤8 步。渲染：声明类型 vs 运行时类型双泳道 + 自下而上查找链 + 命中高亮。
- `errors`: `{kind, title?, code, errors:[{line, col?, kind:'compile'|'runtime'|'logic', message, fix, explain?}], runOutput?}`；errors 1–6；`message/fix` ≤200、`explain` ≤400。渲染：高亮错误行（红/橙/黄按 kind）+ 逐条卡片（定位、修复建议、原理）；runOutput 原样等宽文本。

数值/字符串一律有限、非空 trim；`lines/line` 越界拒绝。

## 3. 语法高亮（纯函数，可单测）

`javaTokenize(src)` → tokens `{type:'kw'|'type'|'lit'|'str'|'chr'|'comment'|'annot'|'num'|'id'|'punct'|'nl', text, start, end}`。关键字集、修饰符、基本类型、`String/var` 视为主类型名；行注释/块注释/字符串/字符含转义；注解 `@Xxx`；数字含 `0x`、后缀 `L/f/d`、下划线。渲染为 `<span class="lc-jv-{type}">` React 节点（无任何 HTML 注入）。行号列 gutter。未知输入退化为 punct/id，不抛错。

## 4. 设置与提示词

- 第 5 个偏好 `javaVizEnabled`（默认 true；`reset` 恢复 true；host 校验沿用四字段模式扩到五字段；老记录缺省 → 不注入 javaviz 段，与 visualization 升级兼容策略一致）。
- `prompt.js`：`JAVA_VIZ_GUIDANCE`（开启：何时用哪种 kind、轨迹必须由模型人工推演、与正文代码一致、不得虚构运行结果）+ `JAVA_VIZ_OFF_GUIDANCE`（显式禁用围栏）。风格段仍在最后。
- SKILL.md + `references/java-visualization-guidelines.md` 更新真实能力/边界。
- 设置弹层新增「Java 可视化」开关（locale zh/en 键）。

## 5. 测试与验收

- `scripts/javaviz.test.mjs`：tokenize 词法用例（关键字/字符串转义/注释/注解/数字字面量）；五种 kind 解析通过与拒绝路径；trace 行号越界；dispatch 链校验；错误卡降级；fence 注册断言更新（mathviz/quiz/javaviz 三层）。
- prompt.test 扩（javaviz 开关注入/关闭/独立可叠加）；skill.test 扩（描述真实）；host.test 扩（第 5 字段持久化/校验）。目标全绿。
- 真实对话验收：新会话让模型讲一个 Java 课程相关主题（重写+super、多态分派、异常栈、排序小算法），确认各 kind 出卡、步进、高亮、错误卡与开关回退；截图入 `docs/evidence/sixth-stage/`。

## 6. 交付与流程

实现 → 全量测试 → 重启/刷新前先用单测锁行为 → 真实对话验收 → 修复 → SIXTH_STAGE_VERIFICATION.md → 文档同步（PROJECT_STATUS/README/DEVELOPMENT_LOG/TECHNICAL_REPORT/TODO/DETAIL）→ 0.6.0 → commit+push → 暂停等待审查。

## 7. 风险与决策记录

- 模型手写 trace 可能与代码不符：提示词强约束 + 卡片上标注"演示轨迹，非真实运行"；不做静态校验器（成本高、误报多），审查意见允许。
- 不做真实执行 = 不引入任何进程/JVM 依赖（本机虽有 JDK 17/21，本阶段禁用，避免安全与沙箱问题）。
- 高亮器自研（≤200 行），避免 supply-chain 与 CDN。
