# Antigravity Dashboard v1.0.39

## v1.0.39 更新内容

- **云端项目（Cloud Project）Token 消耗与上下文占用支持（[#386](https://github.com/wycocoyu/agy-context-dashboard/pull/386)，关联 [#191](https://github.com/wycocoyu/agy-context-dashboard/issues/191)）**：针对云端会话不在本地会话索引且 `generatorMetadata` 无 `chatModel` 导致统计归零的问题，新增基于 `steps[].metadata.modelUsage` 与窄直连投影的零配置回退，完整恢复累计 Token、缓存命中率、模型名与已用上下文 Token（如内嵌胶囊直接显示 `43.5K`、悬浮卡显示 `43.5K toks`）；同时缩短直连 RPC 刷新 TTL（运行中 `1.5s` / 空闲 `3s`），并在云端下发 `StreamAgentStateUpdates.contextWindowUsage` 时自动升级为百分比与 8 分类构成。
- **Antigravity 2.43+ 官方原生中文指引更新（[#387](https://github.com/wycocoyu/agy-context-dashboard/pull/387)）**：更新设置页全部 12 种语言提示与三份 README，明确标示主界面推荐优先使用 Antigravity 官方内置简体中文（或本插件的「原生简体中文界面」开关），DOM 词典汉化仅作旧版与漏翻兜底，Swarm 面板汉化与可选原生菜单补丁继续补齐官方盲区。
- **中文译文打磨（[#383](https://github.com/wycocoyu/agy-context-dashboard/pull/383)）**：优化本地/远程 checkout 相关的简体中文目录措辞。

## 安装与升级

- **桌面端扩展包**：将 `antigrative-dashboard-1.0.39.zip` 解压到 `~/.gemini/config/plugins/` 之外的独立目录，运行 `python3 manage.py install`（Windows 用 `python manage.py install` 或 `./install.ps1`，已安装用户也可直接在面板点击「检查更新」，详情见 [README.md](README.md)）。
- **IDE 扩展包**：下载 `antigrative-dashboard-ide-1.0.39.vsix`，在 IDE 扩展视图选择「从 VSIX 安装」。
- **CLI 状态栏**：运行 `python3 manage.py install-cli`（或 `python3 manage.py install --with-cli`）。
- **右键菜单汉化（可选）**：安装后在设置页点击安装或运行 `python3 manage.py host-menu-patch --apply`（macOS 需终端有 App 管理权限，宿主更新后 sidecar 会尝试自动重装，完全重启 Antigravity 后生效）。

---

## What changed in v1.0.39

- **Cloud Project token usage & context recovery ([#386](https://github.com/wycocoyu/agy-context-dashboard/pull/386), related [#191](https://github.com/wycocoyu/agy-context-dashboard/issues/191))**: Recovers token totals, cache hit rate, model name, and settled context usage for Antigravity Cloud Project conversations (whose `generatorMetadata` omits `chatModel`) via `steps[].metadata.modelUsage` and a narrow direct-step projection. Shows compact `usedTokens` (e.g. `43.5K` / `43.5K toks`) in the inline chip, hover card, tooltip, and side panel when host window capacity is unavailable (`maxTokens: null`), shortens direct RPC fallback refresh TTLs (`1.5s` running / `3s` idle), and automatically upgrades to full window percentage and 8-category breakdown when `StreamAgentStateUpdates` emits `contextWindowUsage`.
- **Antigravity 2.43+ native Chinese guidance ([#387](https://github.com/wycocoyu/agy-context-dashboard/pull/387))**: Updates settings hints across all 12 locales and the READMEs to recommend Antigravity's official Simplified Chinese UI (or this plugin's Native Chinese UI toggle) for the main interface while keeping DOM localization as a fallback and retaining Swarm board localization and the optional native menu patch for uncovered surfaces.
- **zh-CN wording polish ([#383](https://github.com/wycocoyu/agy-context-dashboard/pull/383))**: Rewords local/remote checkout labels as clearer directory terms.

## Install or update

- **Desktop App bundle**: Extract `antigrative-dashboard-1.0.39.zip` to a standalone folder outside `~/.gemini/config/plugins/` and run `python3 manage.py install` (`python manage.py install` or `./install.ps1` on Windows, or use **Check for updates** in the panel; see [README.en.md](README.en.md)).
- **IDE extension**: Download `antigrative-dashboard-ide-1.0.39.vsix` and choose **Install from VSIX…** in the IDE Extensions view.
- **CLI status line**: Run `python3 manage.py install-cli` (or `python3 manage.py install --with-cli`).
- **Context-menu localization (optional)**: Install from settings or run `python3 manage.py host-menu-patch --apply` (on macOS the terminal needs App Management permission; after host updates the sidecar attempts to re-apply automatically, taking effect after a full relaunch).
