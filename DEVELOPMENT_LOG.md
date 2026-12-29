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
