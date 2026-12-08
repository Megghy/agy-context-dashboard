# Install with an agent / 让 Agent 帮你安装

[English](#english) · [简体中文](#简体中文)

The one-line prompt in the [README](../README.en.md#install) is enough for most cases. Use this full prompt when you want the agent to confirm the target, verify SHA256 and report what it checked.

[README](../README.md#安装) 里的一句话提示适用于大多数情况。需要让 Agent 先确认安装目标、校验 SHA256 并汇报实际检查时，使用下面的完整提示词。

## English

```text
Install and enable Antigravity Dashboard on this computer.
Repository: https://github.com/wycocoyu/agy-context-dashboard
1. Read README.md, COMPATIBILITY.md, docs/CLI.md and ide/README.md. Inspect the OS,
   available executables, host versions and existing dashboard configuration with
   read-only checks. Distinguish desktop App, Antigravity CLI (agy) and standalone
   Antigravity IDE. The OS alone does not identify the target.
2. Before downloading an installation package or changing settings, summarize the
   detected hosts and ask me to confirm the target: App, CLI or standalone IDE.
   If several are present, let me choose one or more; if none is identified, ask
   for its executable path. Do not guess App when I say Linux or terminal.
3. Fetch the latest stable release metadata and report its plugin version, the
   host version/path and the selected adapter. The App and CLI share a ZIP, but
   their installation commands differ. The standalone IDE uses a separate VSIX.
   Download only assets for the confirmed target and verify SHA256. Keep the
   extracted source in a permanent standalone directory outside ~/.gemini/config/plugins/
   (never extract or clone inside plugins/, which causes duplicate plugin conflicts).
   Do not install the host itself or upgrade, downgrade or replace it without separate confirmation.
4. Use Python 3.10+ (python3 on Linux/macOS) and the selected instructions:
   - App: check python manage.py status, then python manage.py install (on
     Antigravity 2.33.0+, pass --with-launcher if a desktop debug launcher is
     wanted and start via that launcher or python3 manage.py launch --relaunch).
   - CLI: check agy --version and Node.js 20+, then python manage.py install-cli.
     Do not run manage.py install. Preserve any existing statusLine using the
     documented backup/override flow. CLI cache percentage is conditional; check
     docs/CLI.md for tested models/versions and unavailable values. Do not claim
     CLI tok/s or local usage charts: they are not available through this adapter.
   - Standalone IDE: install the release VSIX through Install from VSIX... or
     ide/manage.py install --exe <verified-IDE-executable> --vsix <release-VSIX>.
     It does not require the desktop App; do not run the App installer.
5. Preserve unrelated settings and saved data. If a restart or login is needed,
   tell me first and do not forcibly interrupt running tasks. For IDE launches,
   follow its documented loopback debugging flags. For CLI, start a new session.
6. Verify the selected adapter in its real host, and report plugin/host versions,
   target, path, checks actually performed, remaining steps and how to disable or
   uninstall that adapter. Never treat installing a ZIP as proof of CLI success.
```

## 简体中文

```text
请帮我安装并启用 Antigravity Dashboard。
仓库：https://github.com/wycocoyu/agy-context-dashboard
1. 读取 README.md、COMPATIBILITY.md、docs/CLI.md 和 ide/README.md。先用只读检查
   分析系统、可执行文件、宿主版本和已有插件配置，区分桌面 App、Antigravity CLI
   （agy）和独立 Antigravity IDE；不能仅凭系统判断安装目标。
2. 下载安装包或修改配置前，向我说明检测到哪些宿主，并让我明确确认要安装
   App、CLI 还是独立 IDE 适配。如同时安装了多个，让我选一个或多个；无法识别
   则询问可执行文件路径。不要因为我是 Linux 或在终端里就默认安装桌面端。
3. 查询最新稳定发布，说明插件版本、宿主版本和路径、选定适配器。App 与 CLI
   共用 ZIP，但安装命令不同；独立 IDE 使用单独 VSIX。只下载已确认目标需要的
   文件并校验 SHA256，将源码解压到 ~/.gemini/config/plugins/ 之外的固定独立目录
   （如 ~/src/agy-context-dashboard，切勿放入 plugins 目录以免产生同名冲突）。
   不要未经单独确认安装、升级、降级或替换 Antigravity 宿主。
4. 使用 Python 3.10+（Linux/macOS 通常用 python3），按确认的目标执行：
   - App：先 python manage.py status，再 python manage.py install（若宿主为
     Antigravity 2.33.0+ 且用户希望保留原生桌面入口，追加 --with-launcher 生成
     调试启动器，之后用调试启动器或 python3 manage.py launch --relaunch 启动）。
   - CLI：检查 agy --version 和 Node.js 20+，执行 python manage.py install-cli，
     不要执行 manage.py install。已有 statusLine 按 CLI 文档备份／覆盖流程处理。
     CLI 缓存率有适用条件，按 docs/CLI.md 核对实测模型／版本及不可用情况。
     不承诺 CLI 展示 tok/s 或本地用量图表，这些不在 CLI 适配范围内。
   - 独立 IDE：通过 Install from VSIX... 安装发布版 VSIX，或使用
     ide/manage.py install --exe <已核实的IDE可执行文件> --vsix <发布版VSIX>。
     不需要桌面 App，不要执行 App 安装器。
5. 保留其他设置和已保存数据。需要重启或登录时先告知，不强制结束正在执行的
   任务。IDE 按文档保留本机回环调试启动参数；CLI 在新会话中验证。
6. 在选定的真实宿主中验证，报告插件／宿主版本、安装目标和路径、实际完成的
   检查、剩余步骤，以及该适配器的停用／卸载方法。下载 ZIP 不代表 CLI 已安装成功。
```
