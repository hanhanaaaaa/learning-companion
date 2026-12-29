# 第二阶段实测记录

测试时间：2026-12-29 20:50–21:08（Asia/Shanghai）
环境：Windows 11；DeepSeek Harness 0.3.0-rc.5；桌面端 profile `desktop`；插件 `@local/learning-companion@0.2.0`。

这一阶段只实现**最小可用插件与基本设置**。下面只记录实际观察到或实际运行得到的结果；没有测过的项目单独列在「尚未验证」里。

## 1. 静态检查与 Host 冒烟测试

```powershell
& '.\.tools\node-v24.24.0-win-x64\node.exe' --check index.js
& '.\.tools\node-v24.24.0-win-x64\node.exe' --check client.js
& '.\.tools\node-v24.24.0-win-x64\node.exe' scripts/host.test.mjs
```

- 两个 `--check` 均通过。
- `package.json`、`locale/zh.json`、`locale/en.json` 均可被 JSON 解析。
- `scripts/host.test.mjs` 是内存假宿主测试（不写入真实 profile，也不读取聊天内容），结果为 **11/11 passed**：
  - Host 导出正确的 `inject`，注册一条精确匹配的接口并预热存储；
  - GET 返回完整默认值，首次读取会落盘；
  - POST update 经校验后保存，GET 可读回；
  - 并发更新按顺序串行执行，字段不会互相覆盖；
  - reset 恢复全部偏好；
  - 拒绝未知字段、非法 style、空 patch、坏 JSON、错误 Content-Type；
  - 请求体上限 16 KiB；
  - Host 重启后状态仍在，清理会释放路由和存储句柄；
  - 存储打开失败时不拖垮插件激活，重试可恢复；
  - Host 关闭后拒绝继续工作。

## 2. 真实安装与启停

通过 DSH 自带的 `plugin_manager` 安装本地目录 `F:\整个工具人\learning-companion`：

- 结果：`stage: enable`, `target: @local/learning-companion`, `enabled: true`, `changed: true`, `application: applied`，版本 `0.2.0`，无 warnings。
- 插件出现在已安装列表中，状态为 enabled / active，来源为本机目录（`link:F:\整个工具人\learning-companion`）。
- **禁用**：目标为精确 entryId `include:learning-companion`，结果 `enabled: false`, `changed: true`, `application: applied`；随后列表显示 `enabled: false`, `fiberPhase: null`。界面截图里，底部状态栏的「学习伴侣」入口消失，原聊天界面和输入框仍正常显示（见 `verification/disabled-plugin.webp`）。
- **重新启用**：结果 `enabled: true`, `changed: true`, `application: applied`；底部入口重新出现，设置弹层能再次打开。
- 快速禁用-启用来回操作两次，没有崩溃或残留弹层。

说明：这验证的是插件级启停和 UI 生命周期。**完整退出并重新启动 Harness** 的验收属于第八阶段，本阶段没有实际重启应用。

## 3. 界面操作实测（CUA）

使用 `computer-use` 对正在运行的 DeepSeek Harness 窗口做后台点击并截图，未激活到前台、未使用系统级输入。

实际验证过的操作与结果：

1. 点击底部「学习伴侣」入口，设置弹层正常打开；有遮罩、标题、教学模式、三种讲解方式、两个课堂工具开关、恢复默认与完成按钮。（`verification/dock-default.webp`、`verification/dark-default-open.webp`）
2. 关闭教学模式：开关变灰、状态徽标从「已开启」变成「已关闭」，底部入口变为「教学已关闭」。
3. 切换到「简明直接」：单选卡片高亮切换到该项。
4. 关闭「可视化讲解」和「互动练习」：两个开关都变为关闭状态。
5. 立即读取 DSH 的 `storageDomain` 文件，确认保存结果为：

   ```json
   {"teachingEnabled":false,"style":"concise","visualizationEnabled":false,"interactiveEnabled":false}
   ```

6. 点「完成」关闭弹层，再打开：四项值保持不变，说明读取的是已保存设置而不是每次重置默认值。
7. 点「恢复默认」：界面恢复为教学开启、自然引导、两个工具都开启；存储文件也恢复默认值，`updatedAt` 更新。
8. 按 `Esc` 关闭弹层：成功，底部入口出现键盘焦点轮廓。
9. 点击弹层外的遮罩区域：弹层关闭，原界面恢复可操作。
10. **跨插件重载的持久化**：改成「严格循序」并关闭可视化，确认文件为 `style: "strict", visualizationEnabled: false`；禁用后再启用插件，重新打开弹层，仍是「严格循序」选中、可视化关闭（`verification/dark-reload-persisted.webp`）。
11. 最后重置为默认设置并关闭弹层；再次读取文件为教学开启、`style: "natural"`、可视化开启、互动练习开启。

测试期间发现的一个**测试脚本问题**（不是插件问题）：CUA 返回的归一化截图是 1806×959，而窗口是 1920×1020；相对坐标应按截图约 959 的高度换算，开始误按 600 当作 Y 像素导致点到行背景而不是开关。修正换算后两个开关均一次切换成功。

## 4. 深色 / 浅色主题

- 在 DSH「设置 → 通用设置 → 外观」中临时切到「浅色」，再打开学习伴侣弹层并截图（`verification/light-theme-open.webp`）：浅色背景、卡片、文字、开关、单选与页脚均能正常辨认，没有出现深色块或看不清的按钮。
- 深色主题下截图见 `verification/dark-default-open.webp`。
- 验证后已把 DSH 外观恢复为原先的「跟随系统」；当时系统回到深色，界面正常。
- 最后把学习伴侣设置恢复为默认，弹层关闭，插件保持启用。

## 5. 数据位置与安装副作用

- 学习设置由 DSH 的 `storageDomain` 写在 `C:\Users\lenovo\.dsh\storages\learning_companion.json`。这是 DSH 自己的本地数据目录，不在项目中另写一份；不记录聊天内容，不发送到第三方。项目代码、文档、截图与便携 Node 都在 F 盘。
- 安装时插件管理器运行的 pnpm 顺带把已有依赖 `billion-context` 从 `0.1.216` 升到 `0.1.219`（包管理器解析结果，不是本插件代码修改的）。当前会话运行正常；如要固定回旧版，应另行处理。
- 首次尝试用包名调用 `set_plugin` 得到 `unknown-plugin`；改用精确 entryId `include:learning-companion` 成功。这是测试调用方式问题，不是插件安装失败。

## 6. 尚未验证 / 当前边界

- 在教学对话中改变模型行为、注入教学提示词（第三阶段）——当前四个开关只保存偏好。
- 数学/编程可视化（第四、六阶段）与互动练习（第五阶段）。
- 学习进度与错题记录（第七阶段）。
- 完整退出并重启 Harness 后的恢复（第八阶段）。
- 禁用插件后继续发消息、长对话等完整回归（第八阶段）；本阶段只确认禁用后入口消失、聊天界面仍显示正常。

截图均为本次实际窗口截图，存放在 `docs/verification/`：

- `dock-default.webp`
- `dark-default-open.webp`
- `dark-reload-persisted.webp`
- `disabled-plugin.webp`
- `light-theme-open.webp`
- `dark-defaults-after-reset.webp`
