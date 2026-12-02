# Antigrative Dashboard v1.0.12

## v1.0.12 更新内容

- **桌面端内联状态栏断连恢复加固（[#56](https://github.com/wycocoyu/agy-context-dashboard/issues/56)）**：区分桥接瞬时失败与主动卸载不再误发 `enabled: false`，`inflight >= 8` 时立即返回状态不静默挂死，新增单次 CDP 心跳超时宽限并在桌面连接断开时走无损重连。
- **上下文趋势联动审计、双 `20K` 配置预算与审计信号增强（[#168](https://github.com/wycocoyu/agy-context-dashboard/issues/168)）**：点击上下文趋势柱/点可直接跳转对应 Session Audit 步骤，将规则与技能/子代理/MCP 拆分为独立 `20K + 20K`（合计 `40K`）预算并展示被截断配置项，并在会话审计中展示重复读文件次数、命令 Token 权重与缓存骤降突增标记。
- **移除 Smart `/compact` 建议与同模型误报（[#140](https://github.com/wycocoyu/agy-context-dashboard/issues/140)）**：移除 `compactAdvisor` 功能并忽略未实际换模型的 Orchestrator 切换计数。
- **Windows 非 ASCII 用户名 Sidecar 运行时适配（[#166](https://github.com/wycocoyu/agy-context-dashboard/pull/166)）**：在安装与自动更新流程中适配并保留针对 Windows 非 ASCII 用户名及损坏 `agy-node.cmd` 的 sidecar 启动封装。

## 安装与升级

- **桌面端扩展包**：下载 `antigrative-dashboard-1.0.12.zip`，运行 `python3 manage.py install` 或 `python3 manage.py upgrade`（详情见 [README.md](README.md)）。
- **IDE 扩展包**：下载 `antigrative-dashboard-ide-1.0.12.vsix`，在 IDE 扩展视图选择「从 VSIX 安装」。

---

## What changed in v1.0.12

- **Inline bar resilience on bridge timeout, inflight cap & heartbeat hiccups ([#56](https://github.com/wycocoyu/agy-context-dashboard/issues/56))**: Avoid returning `enabled: false` on transient `rendererBridge` failures, reply immediately when `inflight >= 8`, tolerate single missed CDP heartbeats, and trigger non-destructive `reconnect()` on desktop `detach`.
- **Context trend click-to-audit, dual `20K` budgets & Session Audit signals ([#168](https://github.com/wycocoyu/agy-context-dashboard/issues/168))**: Linked trend bars and points to Session Audit steps, split Rules (`20K`) and Skills/Subagents/MCP (`20K`) customization budgets (`40K` combined) with truncated config reporting, and added file churn counts, command token weights, and cache-drop spike annotations.
- **Remove Smart `/compact` Advisor & ignore same-model Orchestrator switches ([#140](https://github.com/wycocoyu/agy-context-dashboard/issues/140))**: Removed `compactAdvisor` and stopped flagging same-model runs as multi-model Orchestrator switches.
- **Windows non-ASCII sidecar runtime adaptation ([#166](https://github.com/wycocoyu/agy-context-dashboard/pull/166))**: Adapted and preserved sidecar runtime shims across installs and updates on Windows accounts with non-ASCII usernames or broken `agy-node.cmd` launchers.

## Install or update

- **Desktop App bundle**: Download `antigrative-dashboard-1.0.12.zip` and run `python3 manage.py install` or `python3 manage.py upgrade` (see [README.en.md](README.en.md)).
- **IDE extension**: Download `antigrative-dashboard-ide-1.0.12.vsix` and choose **Install from VSIX…** in the IDE Extensions view.
