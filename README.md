# Learning Companion

面向 DeepSeek Harness 的原生教学增强插件。当前完成 **第三阶段：教学人格与动态提示词注入**，按约定暂停，等待 ChatGPT 审查；数学可视化、互动练习与学习记录尚未开始。

- 插件 ID：`@local/learning-companion`
- 来源版本：`0.3.0`（第二阶段为 `0.2.0`）
- 目标宿主：DeepSeek Harness `0.3.0-rc.5`
- 当前状态：[PROJECT_STATUS.md](PROJECT_STATUS.md)
- 第三阶段实测：[THIRD_STAGE_VERIFICATION.md](THIRD_STAGE_VERIFICATION.md)
- 技术报告：[TECHNICAL_REPORT.md](TECHNICAL_REPORT.md) · 开发日志：[DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) · 待办：[TODO.md](TODO.md)

## 现在能做什么

- 底部状态栏的「学习伴侣」入口打开设置弹层。
- 开关**教学模式**，选择**自然引导 / 简明直接 / 严格循序**三种讲解方式；保存可视化、互动练习偏好。
- 教学开启时，DSH 的每次模型请求会注入当前设置对应的教学人格；风格切换在**下一次请求**生效，无需重启。
- 教学开启时，原生 Skill `teaching-companion` 会出现在模型技能目录中，包含 SKILL.md、5 篇 references、3 篇 examples。
- 教学关闭时释放教学 prompt section 与 Skill；DSH 只留下 25 字退场提示。禁用/卸载插件时入口和注册都会清理。
- 普通闲聊、翻译、润色、生文件、要求简短答案等不强行进入教学。
- 本机 `storageDomain` 保存偏好；设置界面适配深浅色主题。第二阶段功能全部保留。

第三阶段只改变模型的教学方式。可视化动画、互动题卡、Java 执行图与学习进度仍是后续阶段；当前提示词不会声称已有这些交互组件。

## 目录

```text
learning-companion/
├─ index.js                 Host：存储 + 同源 HTTP + systemPrompt + skills + 生命周期
├─ prompt.js                纯函数：教学人格与三种风格提示词
├─ skill.js                 读取/校验 SKILL.md，组装原生 Skill 注册对象
├─ client.js                Client：底部入口 + 设置弹层（DSH Slots）
├─ teaching-companion/      原生教学 Skill：SKILL.md + references/ + examples/
├─ cordis.patch.yml         Host 插件声明
├─ package.json             Bundle 清单（Host、Client、skill.js、Skill 目录、locale、icon）
├─ icon.svg                 原创图标
├─ locale/                  插件管理器的中英文标题与说明
├─ PROJECT_STATUS.md        当前状态 / 测试结论 / 已知问题
├─ THIRD_STAGE_VERIFICATION.md  第三阶段真实对话测试与证据索引
├─ TECHNICAL_REPORT.md      第三阶段实现与接口说明
├─ DEVELOPMENT_LOG.md       本阶段开发日志
├─ TODO.md                  后续待办与未验证项
├─ docs/DETAIL.md           插件详情页
├─ docs/VERIFICATION.md     第二阶段实测记录（保留）
├─ docs/evidence/third-stage/  第三阶段转录、原始日志、SHA-256、截图
├─ docs/stage-1-feasibility.md  第一阶段技术可行性报告
├─ scripts/                 prompt / skill / host 测试 + 会话证据抽取脚本
├─ .research/               调查副本与中间材料（不发布）
└─ .tools/                  便携 Node（仅开发/测试，不发布）
```

## 数据与接口

Host 使用 DSH 的 `storageDomain`（`learning_companion`，版本 1）保存一条设置记录。浏览器只访问同源接口：

- `GET /learning-companion/api` → `{ ok, ready, settings }`
- `POST /learning-companion/api`，`Content-Type: application/json`
  - `{ "action": "update", "patch": { "teachingEnabled": false } }`
  - `{ "action": "update", "patch": { "style": "concise" } }`
  - `{ "action": "reset" }`

只接受四个偏好字段，写入前做类型 / 枚举 / 大小校验。提示词只读取 `teachingEnabled` 与 `style`；不把聊天内容、Cookie、密码或无关设置放进提示词，也不发起外部网络请求。

本机保存位置由 DSH 决定，为 `C:\Users\lenovo\.dsh\storages\learning_companion.json`。项目源码、文档、Skill 与截图都在 F 盘。

## 安装与重载

在 DSH 中通过插件管理器安装本地目录：

```text
plugin_manager install_bundle  target = F:\整个工具人\learning-companion
```

安装后可在「插件」里看到 **学习伴侣**。

> 改过本地文件或 `teaching-companion/` 目录后，请用**禁用 → 等待 → 启用**来确保重载。实测中只对已启用条目调用 `set_plugin(enabled:true)` 可能返回 `changed:false, application:"applied"`，不保证新旧注册/Skill 已切换。

## 测试

```powershell
$node = '.\.tools\node-v24.24.0-win-x64\node.exe'
& $node --check index.js
& $node --check prompt.js
& $node --check skill.js
& $node --check client.js
& $node scripts\prompt.test.mjs   # 7/7 passed
& $node scripts\skill.test.mjs    # 5/5 passed
& $node scripts\host.test.mjs     # 17/17 passed
```

真实读写/禁用/样式切换与 Skill 降级记录见 [THIRD_STAGE_VERIFICATION.md](THIRD_STAGE_VERIFICATION.md)。查看某次会话：

```powershell
& $node scripts\session-report.mjs <session.v4.jsonl.zstd>
```

当前证据基线：单元测试 **29/29**；真实对话测试 1–7 与补充边界/降级均有转录、原始日志和截图。已知限制（如测试 2 的提示梯度、测试 4 额外加载 `my-study-playbook`、没有做整机重启）一并写在实测报告末尾，没有把尚未验证的内容宣称为通过。
