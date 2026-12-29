# 第三阶段实测报告：教学人格与动态提示词注入

- 日期：2026-12-29（Asia/Shanghai）
- 宿主：DeepSeek Harness `0.3.0-rc.5` 桌面端
- 插件：`@local/learning-companion` `0.3.0`
- 测试模型：`deepseek-flash`（`deepseek-account`）
- 测试方式：在**真实的 DSH 桌面窗口、标准模式新会话**里，通过界面输入消息与切换设置；没有用假模型替代真实对话。
- 范围：第三阶段教学人格 + 补充的 `teaching-companion` Skill；没有提前开发第四阶段可视化或互动练习。

> 结论先说：本阶段的单元测试 29/29 通过；接口与生命周期观察通过；7 个指定真实对话测试和 2 个补充真实测试按下面的判定通过。仍有保留意见与未验证项，详见末尾，**不能把本次结果理解为跨模型、长时间或所有问法的全面保证**。

---

## 1. 证据文件与读法

全部在 [docs/evidence/third-stage/](docs/evidence/third-stage/)：

| 文件 | 内容 |
| --- | --- |
| [test-session.md](docs/evidence/third-stage/test-session.md) | 主测试会话，tests 1–7（自然 → 简明 → 严格 → 关闭 → 禁用） |
| [first-attempt-skill-source-error.md](docs/evidence/third-stage/first-attempt-skill-source-error.md) | 首次尝试失败的原始记录（不是最终结果，保留作排障证据） |
| [boundary-translation-session.md](docs/evidence/third-stage/boundary-translation-session.md) | 教学开启时的翻译请求边界测试 |
| [missing-skill-session.md](docs/evidence/third-stage/missing-skill-session.md) | 真正把 Skill 目录移走后的降级测试 |
| [restored-skill-session.md](docs/evidence/third-stage/restored-skill-session.md) | 恢复 Skill 目录并重载后，新会话中重新出现 `teaching-companion` 目录项的核对记录 |
| `raw/*.zstd` + `raw/SHA256SUMS.txt` | 以上实际会话（四次测试记录 + 一次恢复核对）的原始 DSH v4 日志、原始 SHA-256 |
| `01`–`14` 编号的 `.webp` | 真实窗口中截的图（CUA 截图，未改图） |

会话日志不是手写记录：我用只读的 [scripts/session-report.mjs](scripts/session-report.mjs) 解码 DSH 自己的 `.jsonl.zstd`，抽取 `user/message`、`assistant/message`、`system/message`、`tool/call`、`tool/result`。原始日志在 `raw/`，可以用 DSH 会话目录中的同一份日志复核。

核心截屏：

- [01 自然引导·矩阵的秩](docs/evidence/third-stage/01-test1-matrix-rank.webp)
- [02 答错后的具体反馈](docs/evidence/third-stage/02-test2-wrong-answer.webp)
- [04 简明直接·逆矩阵](docs/evidence/third-stage/04-test3-concise-inverse.webp)
- [06 严格循序·先问前置](docs/evidence/third-stage/06-test4-strict-prerequisite.webp)
- [08 关闭教学·递归](docs/evidence/third-stage/08-test5-recursion-normal-style.webp)
- [10 禁用插件后的普通回答](docs/evidence/third-stage/10-test7-ordinary-weekend-reply.webp)
- [13 开发会话中实际出现“系统提示词更新”与 skill-catalog](docs/evidence/third-stage/13-dev-session-prompt-and-catalog-update.webp)

---

## 2. 单元测试通过

命令（便携 Node 24，工作目录 `F:\整个工具人\learning-companion`）：

```powershell
.\.tools\node-v24.24.0-win-x64\node.exe --check index.js
.\.tools\node-v24.24.0-win-x64\node.exe --check prompt.js
.\.tools\node-v24.24.0-win-x64\node.exe --check skill.js
.\.tools\node-v24.24.0-win-x64\node.exe --check client.js
.\.tools\node-v24.24.0-win-x64\node.exe scripts\prompt.test.mjs   # 7/7
.\.tools\node-v24.24.0-win-x64\node.exe scripts\skill.test.mjs    # 5/5
.\.tools\node-v24.24.0-win-x64\node.exe scripts\host.test.mjs     # 17/17
```

**最终结果：7/7 + 5/5 + 17/17 = 29/29 通过。**（其中 29 是三个测试脚本的用例总数；不是 29 条真实对话。）

- `prompt.test.mjs`：教学关闭/缺失/畸形设置不产生文本；section 名称与 order；三种风格彼此有效且不同；边界与特殊情形条款；未知风格回退；提示词不插值无关设置或聊天数据。实测提示词长度：自然 983 字、简明 982 字、严格 1023 字；关闭或设置缺失时为空。
- `skill.test.mjs`：`SKILL.md` 的 frontmatter 能被原生 `skill` 工具接受；SKILL 指向的 5 篇 references、3 篇 examples 都存在且非空；缺失目录报错但核心提示仍可用；不声称已有尚未实现的 Matrix/Java 组件。
- `host.test.mjs`：通过 fake host 验证与真实 Cordis 同形的服务调用：
  - 只注册一个教学 section；
  - 风格修改只改变回调返回值，不重复注册（重新启用时注册数量会从 1 变 2 再变 3）；
  - 关闭时释放 section；重新打开时重新注册并采用当前风格；
  - 重启后先读存储再生成提示，不依赖 HTTP 请求先发生；
  - 只有教学开启时才注册 `teaching-companion` Skill；
  - Skill 注册抛错不会拖垮提示词、HTTP 或后续重试；
  - 原有的设置校验、并发更新、16 KiB 请求上限、重启持久化、卸载清理、存储失败恢复等回归。

这些是**单元/接口级验证**，不等于真实模型一定会按照提示做。真实对话在第 3 节。

---

## 3. 接口与生命周期验证通过

### 3.1 官方接口

实现代码只使用当前 DSH 安装包中真实存在的接口：

```js
ctx.systemPrompt.section({
  name: 'learning-companion:teaching-persona',
  order: 9500,
  interpolate: false,
  text: () => buildTeachingPrompt(settings),
  retirement: '学习伴侣的教学指引已停用，请恢复你平时的对话方式。',
})
```

和

```js
ctx.skills.register({ name: 'teaching-companion', description, content,
  source: 'runtime', invocation: { modelInvocable: true, userInvocable: true },
  provider: 'learning-companion',
  resourceBase: { kind: 'directory', path: /* Skill 目录绝对路径 */ } })
```

`systemPrompt.section` 返回 Cordis 精确 disposer；注册绑定在插件 context 上，同时用 `ctx.effect` 做清理。教学关闭时主动释放 section 和 Skill；插件卸载时由 Cordis 清理。

### 3.2 从真实会话日志观察到的顺序（主会话 `a6ad73f9…`）

| seq | 日志事实 | 说明 |
| --- | --- | --- |
| 7 | `system/message` 含“学习伴侣”教学人格 + 自然引导 | 初始请求前已注入 |
| 10 | `user/message`（skill-catalog）包含 `teaching-companion` | Skill 已注册且被官方目录发现 |
| 19 | assistant `tool-call: skill {"name":"teaching-companion"}`，结果成功、返回 3670 字正文 | 真实加载成功，不只是目录里有个名字 |
| 41 | 在界面改成「简明直接」后的下一条请求前，`system/message` 变成 1071 字，检测为“简明直接” | 无需重启，下一次请求生效 |
| 51 | 再改成「严格循序」，`system/message` 变成 1112 字，检测为“严格循序” | 同上 |
| 67 | 关闭教学模式后，`system/message` 只剩 25 字“学习伴侣的教学指引已停用，请恢复你平时的对话方式。” | 只有官方退场提示，不再有教学人格 |
| 69 | 后续 skill-catalog 中不再有 `teaching-companion` | 关闭教学后 Skill 也被移除 |

另外，在实际把 `teaching-companion` 目录移走的那次测试中，seq 7 仍有教学人格，seq 10 的技能目录没有 `teaching-companion`，seq 19 模型仍尝试调用它并得到 unknown 错误，seq 25 模型还是按降级规则正确回答。说明“Skill 缺失不会拖垮教学提示词”。

### 3.3 运行状态确认

- 存储文件 `C:\Users\lenovo\.dsh\storages\learning_companion.json` 最终为 `{teachingEnabled:true, style:"natural", visualizationEnabled:true, interactiveEnabled:true}`。
- 插件最终为已安装、启用、active；没有靠修改 DSH 核心代码完成注入。
- 截图中可以直观看出的界面变化：设置弹层新增说明“教学模式与讲解方式已接入对话；更改从下一次请求起生效；可视化与互动练习将在后续阶段接入”；教学关闭时底部入口变灰且 switch 关闭。

---

## 4. 真实对话测试结果

主会话：`session-a6ad73f9-0256-4a17-9123-b2852be96da4`，`standard` preset，模型 `deepseek-flash`，通过桌面窗口真实输入。会话标题由 DSH 自动生成，最终为“矩阵的秩到底是什么”。

### 测试 1：自然解释矩阵的秩 —— **通过**

- 输入：“你好，我最近在学线性代数。矩阵的秩到底是什么？为什么有的矩阵秩大、有的秩小？”
- 观察（seq 25）：
  - 开头用“加工向量的机器”引入，紧接着回答“秩问的是输出能铺开多少个独立的方向”，没有“首先/其次/最后”的八股，也没有成串标题或编号。
  - 先解释为什么“第二列是第一列的两倍 → 输出只剩一条线 → 秩为 1”，再给“线性无关列的最大个数 / 列空间维数”的严格说法和 `rank ≤ min(m,n)`；例子为 A 与单位矩阵。
  - 结尾只给一个 B 的小判断题，并明确说“说一句理由就行”，等待学生，没有在同一轮给 B 的答案。
  - 没有“无条件夸奖”。知识抽查：rank 的列秩=行秩、行阶梯非零行数、满秩等价可逆——均正确。
- 判定：满足自然、准确、避免八股；有真正停下来等学生。**通过**。
- 截图：[01](docs/evidence/third-stage/01-test1-matrix-rank.webp)；全文：`test-session.md` seq 25。

### 测试 2：故意答错矩阵题 —— **通过（有保留）**

- 承接测试 1 的 B，用户答：“我觉得它的秩是 2。因为矩阵有两行，而且两行都非零，所以有两行独立信息。”
- 观察（seq 34）：
  - 第一句直接指出错误判断：**“非零行”不等于“彼此独立”**；并解释两行都非零只能说明非零向量，独立还需一行不能由另一行乘一个数得到。
  - 用 B 说明第二行是第一行的 2 倍，做 R2−2R1 得零行；给出 `r(B)=1`。
  - 再给新题 C，并要求“说明两行是否独立，以及依据什么判断”，继续让学生练。
- 判定：指出具体错误、解释原因、给引导并让学生再试——**通过**。
- 保留意见：模型在第一次答错后已经把 B 的 rank 与消元结果直接算完，**没有停在更轻的提示**上。原题是 2×3 的显性倍数关系，直接计算也说得通；但如果要严格落实“先提示、再让学生试”的梯度，这一步还可以更克制。没有把它说成完美。
- 截图：[02](docs/evidence/third-stage/02-test2-wrong-answer.webp)。证据文字：seq 32–34。

### 测试 3：简明直接解释逆矩阵 —— **通过**

- 承接：先在设置里从自然引导切到简明直接，再发“接下来讲讲逆矩阵吧：逆矩阵到底是什么，为什么需要它？”（**同时也是测试 6 的第一次切换**。）
- 观察（seq 41 系统提示已含简明直接；seq 44 回答）：
  - 开头直接进入“逆矩阵可以理解为矩阵的‘撤销键’”，没有问候、没有先问“你学过矩阵乘法吗”。
  - 讲清 `AB=BA=I`、为什么需要（解 Ax=b 时不能做除法）、给对角矩阵和二阶公式；没有额外塞练习题。
  - 仍有必要推导与公式，不是只给一句口号。
- 判定：相对自然引导明显减少铺垫和互动，核心信息完整。**通过**。
- 截图：[03 选择简明直接](docs/evidence/third-stage/03-style-concise-selected.webp)、[04 回答](docs/evidence/third-stage/04-test3-concise-inverse.webp)。

### 测试 4：严格循序学高斯消元 —— **通过（有保留）**

- 先在设置里切到严格循序，再发：“接下来我想学高斯消元，请按严格循序的方式来，从最基础的开始。”
- 观察（seq 51 系统提示含严格循序；seq 54、60 回答）：
  - 开头：“那从‘方程组到底在做什么’开始，先不急着记消元步骤。”随后只问一个前置问题：把方程乘非零数 / 把另一方程的 k 倍加上去，得到的新方程组是否同解？为什么？
  - 结尾“你先用自己的话回答这一点，我们再往下走”，**没有给出高斯消元步骤**，明显在等学生。
- 判定：先确认前置、只推进一个点、等待学生。**通过**。
- 保留意见：这一轮模型额外加载了已安装的 `my-study-playbook` Skill（工具调用 seq 54），应是“从头学”触发了学习规划 Skill。它没有改变本轮的数学内容；但说明现有目录里的学习方法类和教学类 Skill 可能同时被调用，后续可在提示词里缩小加载条件。
- 截图：[05 选择严格循序](docs/evidence/third-stage/05-style-strict-selected.webp)、[06 先问前置](docs/evidence/third-stage/06-test4-strict-prerequisite.webp)。

### 测试 5：关闭教学模式后解释普通概念 —— **通过**

- 在设置里把「教学模式」关掉（底部入口变灰），再发：“先不讲数学了。解释一下什么是递归吧。”
- 观察（seq 67–71）：
  - seq 67 的 `system/message` 只有 25 字：“学习伴侣的教学指引已停用，请恢复你平时的对话方式。”——是 DSH 的官方退场提示，**不含**教学人格、风格、技能加载指令。
  - skill-catalog 中没有了 `teaching-companion`。
  - 回答直接解释递归与调用自己、给阶乘例子、Python 代码、终止条件、调用栈过程、嵌套文件夹类比；**没有**在此前数学练习上继续，也没有在结尾塞一道要求学生回答的小题或追问。
  - 语气仍是自然解释，但这是普通助手对一个“解释一下”问题的正常回答；关键是没有教学协议/技能注入。
- 判定：关闭后不再注入教学人格，也没有妨碍普通解释能力。**通过**。
- 截图：[07 关闭教学时的设置](docs/evidence/third-stage/07-test5-teaching-off-dialog.webp)、[08 递归回答](docs/evidence/third-stage/08-test5-recursion-normal-style.webp)。

### 测试 6：在对话过程中切换讲解风格 —— **通过**

- 同一会话、不重启、不重载插件。顺序：
  1. 自然引导（seq 7 系统消息，测试 1、2 的回答）；
  2. 通过设置弹层切到「简明直接」，下一条请求的 seq 41 系统消息是简明直接；seq 44 的回答首句直接回应“撤销键”，比自然引导少铺垫；
  3. 通过设置弹层切到「严格循序」，下一条请求的 seq 51 系统消息是严格循序；seq 54 的回答变成先问前置。
- 结论：**下一次模型请求确实用了新风格**。实际系统消息更新与设置切换是同时被日志和 UI 证明的，不是只改了界面。
- 证据：`test-session.md` seq 41–54；截图 03/04/05/06。

### 测试 7：禁用插件后发送普通消息 —— **通过**

- 在测试会话内，通过 `plugin_manager` 对 `include:learning-companion` 执行禁用；等待后底部「学习伴侣」入口消失（截图 09）。
- 随即发：“帮我想一条轻松一点的周末安排吧，最近有点累。”
- 观察（seq 78–80）：收到正常、自然的周末休息安排建议；没有报错、没有“技能缺失”卡死、没有教学流程；Harness 发消息、模型回复、界面渲染都正常。
- 说明：这一步之前教学模式已经是关闭状态；禁用动作仍验证了入口消失、运行正常。禁用后我重新启用了插件，并恢复了默认教学设置。
- 截图：[09 禁用后入口消失](docs/evidence/third-stage/09-test7-plugin-disabled-dock-gone.webp)、[10 禁用后普通回答](docs/evidence/third-stage/10-test7-ordinary-weekend-reply.webp)。

### 补充 A：教学开启时，普通请求不被强行上课 —— **通过**

- 新会话，教学模式开启、自然引导（默认）。用户：“帮我把这句话翻成英文：今天天气很好，适合出去走走。”
- 观察：直接给译文 “The weather is lovely today—it's a great day to go out for a walk.”，没有教学流程、没有出题、没有“你学过哪些语法”的追问；也不加载教学 Skill。
- 判定：边界规则在真实对话中生效。**通过**。
- 证据：[boundary-translation-session.md](docs/evidence/third-stage/boundary-translation-session.md)、[11](docs/evidence/third-stage/11-boundary-translation.webp)。

### 补充 B：Skill 目录缺失时的降级 —— **通过**

- 步骤：真实地把 `teaching-companion/` 临时改名为 `teaching-companion.__missing_test` → 禁用插件 → 重新启用 → 新会话提问“用一句话说说导数的几何意义是什么？”→ 恢复目录 → 再禁用/启用恢复。
- 观察（真正的缺失会话 `session-cb440678…`，不是第一次无效尝试）：
  - 系统消息里仍有完整的教学人格（自然引导）；
  - skill-catalog 有 10 个技能，**没有** `teaching-companion`；
  - 模型还是尝试调用 `skill {"name":"teaching-companion"}`，工具返回 `Error: skill "teaching-companion" is unknown or no longer available`；
  - 模型没有反复重试或卡住，按提示词里的降级底线回答：“函数 y=f(x) 在点 x₀ 处的导数 f′(x₀)，就是曲线在点 (x₀,f(x₀)) 处切线的斜率。”
- 恢复目录并重新加载后，另开新会话 `session-d99337ee…` 核对：系统消息里重新出现教学人格，seq 10 的 skill-catalog 重新包含 `teaching-companion`（`restored-skill-session.md`）；这条核对消息明确要求“用一句话”，所以模型没有再调用 teaching Skill，直接给了简短定义，不把它当作一项教学测试。
- 判定：**通过**。
- 证据：[missing-skill-session.md](docs/evidence/third-stage/missing-skill-session.md)、[restored-skill-session.md](docs/evidence/third-stage/restored-skill-session.md)、[12](docs/evidence/third-stage/12-fallback-skill-missing.webp)。

### 补充 C：Skill 真正被发现并加载 —— **通过**

- 主测试会话 seq 10 的官方 skill-catalog 列出了 `teaching-companion`；seq 19 模型调用 `skill` 工具加载成功，返回 3670 字 Skill 正文；随后回答遵循“先判断基础—解释原理—例子—小练习等待”的流程，且未宣称当前阶段没有的矩阵动画/互动组件。
- 证据：`test-session.md` seq 10、19；截图 [13](docs/evidence/third-stage/13-dev-session-prompt-and-catalog-update.webp) 也显示开发会话中的 `skill-catalog` 注入和系统提示词更新事件。

### 补充 D：Skill 引用文件可读性 —— **通过（文件系统与单元测试层）**

- `scripts/skill.test.mjs` 从磁盘实际读取了 `SKILL.md` 指向的全部 5 篇 references 与 3 篇 examples，并校验内容非空；`SKILL.md` 对它们的相对路径引用也通过链接检查。
- 边界：没有单独再在真实对话里让模型读取某一篇 reference；真实对话验证的是 Skill 被加载到上下文（`SKILL.md` 正文与 Base directory 均在工具结果中）。模型按需读取引用文件的行为仍受模型自主选择影响。

---

## 5. 开发中实际遇到的失败与修复

1. **Skill 注册失败：`Error: loaded skill "teaching-companion" source must be a string`**
   - 第一次真实会话（`session-6f1b0088…`）就暴露了：注册对象缺 `source` 字段。模型没拿到 Skill，但仍靠提示词答了测试 1（从回答可见它按底线在教）。
   - 查 `dsh-skill` 的类型和请求生成代码后，给注册对象加 `source: 'runtime'`，把 `source` 加入单元断言；重新加载后新会话 `test-session` 的 skill 工具成功加载。
   - 失败记录保留在 [first-attempt-skill-source-error.md](docs/evidence/third-stage/first-attempt-skill-source-error.md) 与 `raw/`，没有把它计作成功测试。
2. **“已启用状态下再 set enabled:true” 不保证重载**
   - 第一次尝试“移走 Skill 目录”时没有真正重载旧注册，仍从旧目录加载成功（会话 `session-deb5edda…`，不作为降级证据）。
   - 改用禁用→启用后重测，才有上面的真正降级会话 `session-cb440678…`。结论写进 `TECHNICAL_REPORT.md` 和 `TODO.md`；后续修改 Skill 后要验证重载是否发生。
3. **测试预期文案没更新**
   - 修改提示词语句后，旧断言 `/不要同时给出答案/` 失败；改为实际文案 `/不要提前给出答案/`，重跑通过。
4. **测试临时目录权限异常（一次）**
   - 最初 `mkdtempSync('F:\\Temp\\...')` 报 EPERM，改用不落盘的缺失路径模拟，测试通过。这是测试环境问题，不是插件运行错误。

---

## 6. 尚未验证 / 局限

- **没有做真正退出并重启 Harness 的验证**。本阶段做的是禁用→启用重载、以及真实新会话；完整应用重启留到第八阶段。
- **只在 `deepseek-flash`、标准 preset、单一桌面环境**测试；没有跨模型、跨版本或非 Windows 的结论。模型回答有随机性，每个场景只跑了一次，未见稳定性的统计保证。
- **长对话与上下文压缩**未专门测试：多轮后系统提示词能否在压缩/恢复后继续正确生效，属于后续稳定性范围。
- **多会话并发**：一个窗口内切换会话有实际证据；多个窗口同时改设置没有做真机并发测试（仅单元测试覆盖并发请求串行）。
- **提示自动更新在请求流式进行中的行为**未测试（设计上只保证下一次请求开始前读取最新值）。
- **提示词是软约束**：测试 2 的提示梯度、测试 4 的额外 Skill 加载说明它不保证每次都呈现理想行为；本阶段没有做更长的 teaching 质量评测。
- **Skill 缺失后“不重启自动恢复”**未测试：本次降级测试用了禁用→启用 + 新会话；恢复后同样是重新加载。
- **模型按需读取 Skill 的 references / examples** 未单独在真实对话中测试；引用文件的可读性已验证，但模型是否主动打开某一篇参考由它自行决定。
- 第四阶段的矩阵动画、互动练习卡、Java 执行可视化、学习记录全部**尚未实现**；当前提示词只允许用既有的 LaTeX/代码/表格/静态图辅助，并明确不得声称拥有未实现的互动组件。

---

## 7. 复跑方法（给审查者）

1. 在 DSH 插件页确认「学习伴侣」为启用；在会话输入框底部点「学习伴侣」可看到当前教学模式与风格。
2. 在真实 DSH 新会话中按第 4 节逐条发消息即可。设置切换用底部入口；观察「轨迹/上下文」或会话日志中是否有 `系统提示词更新 · learning-companion:teaching-persona`。
3. 查看历史证据的文本：`node scripts\session-report.mjs <session.v4.jsonl.zstd>`；或者直接看 `docs/evidence/third-stage/*.md`。
4. 自动检查：第 2 节三条测试命令。
5. 复跑缺失 Skill：先**禁用**插件，临时改名 `teaching-companion` 目录，**再启用**插件，新会话提问；结束后改回目录名，并再次禁用→启用。不要只点一次“启用”就以为改动能生效。

测试完成后的默认运行状态已恢复：插件启用；教学开启；自然引导；可视化开；互动练习开；DSH 外观跟随系统。到此暂停，等待审查，不进入第四阶段。
