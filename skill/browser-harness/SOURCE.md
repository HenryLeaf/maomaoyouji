# browser-harness｜来源与安装记录

- 来源：https://github.com/browser-use/browser-harness （Browser Use，MIT License）
- 版本：commit `7e378be413d4d16eefd72b7592453b8d5cafea17`（2026-12-08）
- 取入日期：2026-12-21
- 取入内容：`skills/browser-harness/SKILL.md`、`skills/browser-harness/references/install.md`、`interaction-skills/`（21 篇）、`install.md`（存为 `references/install-full.md`）、`LICENSE`
- 未改动原文；如需更新，按上游仓库重新取入并更新本记录。

## 一次性安装（CLI 前置，需在本机执行）

```bash
uv tool install --python 3.12 --upgrade --force browser-harness
command -v browser-harness
```

验证：

```bash
browser-harness <<'PY'
print(page_info())
PY
```

## 连接浏览器

- 方式 1（真实 Chrome）：Chrome 打开 `chrome://inspect/#remote-debugging`，勾选 "Allow remote debugging for this browser instance"。
- 方式 2（隔离 profile）：`google-chrome --remote-debugging-port=9222 --user-data-dir=/tmp/chrome-debug`，再设 `BU_CDP_URL=http://127.0.0.1:9222`。

详细步骤见 `references/install.md`、`references/install-full.md`。
