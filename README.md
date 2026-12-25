# 猫猫游记

猫「三更」在猫猫世界里的见闻与风物记录。仓库以文字、设定、脚本和技能资料为主；除[世界书角色原图](03_素材/角色/世界书/)外，图片 / 视频 / 模型等大文件只存本地，由 `.gitignore` 排除。

---

## 🤖 所有平台 Agent 的启动步骤（必读）

**无论你是哪个平台（WorkBuddy / Claude Code / CodeBuddy / Codex / Cursor / Gemini CLI / GitHub Copilot 等），进入本仓库修改项目前，先完成以下步骤：**

**第 1 步：读完本 README。** 各平台会自动读取的入口文件（`AGENTS.md`、`CLAUDE.md`、`GEMINI.md`、`.github/copilot-instructions.md`）都指向这里。

**修改前的红线：确认五分钟自动推送正常运行。** 在 Linux 云环境的仓库根目录运行：

```bash
bash tools/ensure-auto-push.sh
```

此命令检查监视进程的锁，未运行时启动它，并检查当前 GitHub 连接与同步结果。检查或启动失败时停止项目修改，保留现有工作并向用户说明原因。每次修改前都检查；自动推送会提交所有未忽略的工作区改动。修改过程应及时保存，避免将密钥或不该提交的文件放进仓库。

自动同步依赖云环境保持运行、网络及 GitHub 写权限。环境停止或重启后要重新检查并启动。远端领先、存在合并或变基状态时，不强推、不自动覆盖；保留本地提交，检查并妥善整合后重新验证。日志位于 Git 目录中的 `maomaoyouji-auto-push.log`。其他平台应先建立等效的独立定时任务并验证，无法确保运行时报告阻碍。

**第 2 步：在仓库根目录执行一次技能双向同步：**

```bash
node tools/sync-skills.mjs
```

- 只预览、不落盘：`node tools/sync-skills.mjs --dry-run`
- Windows 也可双击 `tools\sync-skills.bat`
- 输出「两边已一致」或列出变更都属正常；有变更时脚本已自动改好，直接继续工作即可
- **运行环境**：Node.js 16+，只用内置模块，无第三方依赖，Windows / macOS / Linux 通用

执行完同步后，以 `skill/` 为唯一真源继续工作。**改动了 `skill/` 或任一平台入口副本后，必须再执行一次同步。**

---

## 🔁 技能同步是「双向」的（重点）

不是单向把 `skill/` 拷贝到各平台，而是 **`skill/` 与各平台入口互为真身、双向同步**：

- **唯一真源**：`skill/mm/`、`skill/mm-dashi/`、`skill/mm-voice/`（git 跟踪）。
- **各平台加载入口**（真实目录副本，不用软链 / 联接）：
  - WorkBuddy 桌面版：`.workbuddy/skills/`
  - Claude Code：`.claude/skills/`
  - CodeBuddy / CLI：`.codebuddy/skills/`（入库的符号链接，直接指向 `skill/`，**不参与同步**）
- **双向流动**：
  - `skill/` 有新增 / 修改 / 删除 → 自动同步到所有平台入口；
  - **任一平台入口**里新增 / 修改 / 删除了文件 → 先**回写 `skill/`**，再自动分发到其他平台入口；
  - 一次执行会自动多轮收敛，直到 `skill/` 与所有入口完全一致。

**同步规则**（脚本内写死，无需人工确认）：

| 情况 | 行为 |
|---|---|
| 任意一边新增文件 | 自动复制到另一边 |
| 两边都有、内容不同 | 修改时间（mtime）较新的一方覆盖较旧的一方 |
| 两边都改过、mtime 完全相同 | 强制以 `skill/` 为准，并报告冲突 |
| 一边删除、另一边自上次同步后未改 | 同步删除 |
| 两边内容一致 | 无动作 |

**必须在这些时候执行同步**：

1. **每个会话 / 每个平台 Agent 开始工作时**（启动步骤第 2 步）；
2. 修改了 `skill/` 下任何文件之后；
3. 修改了 `.workbuddy/skills/` 或 `.claude/skills/` 下任何文件之后；
4. `git pull` 之后（`skill/` 可能更新；`拉取最新代码.bat` 已内置自动同步）；
5. 发现副本与 `skill/` 不一致时（先 `--dry-run` 看一眼再执行）。

**注意**：

- 不要手动复制 / 删除入口副本目录；只用同步脚本。
- `.workbuddy/`、`.claude/` 是本地环境目录，已在 `.gitignore` 忽略：**不要提交，也不要删**（删了对应平台的技能会消失）。
- 同步状态记录在 `.workbuddy/sync-state.json`、`.claude/sync-state.json`（记住上次同步的哈希，用于判断新增 / 删除），同样不入库。
- **新增平台入口**：在 `tools/sync-skills.mjs` 顶部的 `TARGETS` 数组加一行 `{ name, dir, state }` 即可，规则自动生效。

---

## 各平台自动读取的入口文件

| 平台 | 入口文件 |
|---|---|
| WorkBuddy、Codex、Cursor 等通用 | `AGENTS.md` → 指向本 README |
| Claude Code | `CLAUDE.md`（导入本 README） |
| Gemini CLI | `GEMINI.md` → 指向本 README |
| GitHub Copilot | `.github/copilot-instructions.md` → 指向本 README |
| CodeBuddy / CLI | `.codebuddy/skills/` 软链 + `AGENTS.md` |

---

## 目录速览

| 路径 | 内容 |
|---|---|
| `skill/` | 技能真源：`mm/`（世界观、审稿口径）、`mm-dashi/`（电影级生图 / 视频流程）、`mm-voice/`（声音创作与审听） |
| `tools/` | 维护脚本：`sync-skills.mjs`（技能双向同步） |
| [00_导航](00_导航/项目总览.md) | [对象索引](00_导航/对象索引.md)、[创作进度](00_导航/创作进度.md)、文档职责与规划 |
| [01_世界](01_世界/) | 世界书、风物志、彩蛋、角色和地理档案 |
| [02_作品](02_作品/) | 故事主线、风物志短视频、番外 |
| [03_素材](03_素材/) | 场景和生成批次，见[本地素材迁移说明](03_素材/素材索引.md) |
| [99_归档](99_归档/) | 彩蛋及互动旧稿，查阅时核对版本 |

## 工作口径

- 成片规范与维护约定：`02_作品/风物志/制作规范/00_总纲与维护约定.md`（改文档后按约定更新头部版本号和日期）。
- 世界观与设定：`01_世界/`（以 Markdown 原文为准，另有 `02_作品/风物志/` 系列 md 为工作稿）。
- 做生图 / 视频 / 剧本 / 审稿前，先打开相关技能的入口。剧本与审稿用 `skill/mm/SKILL.md`，视觉制作与分镜用 `skill/mm-dashi/SKILL.md`，声线、音效、环境声、配乐与混音用 `skill/mm-voice/SKILL.md`。按入口读取当前阶段对应的章节与必读引用。
- 修改既有结论前，先给逐条「原文 → 改后」提案，经用户确认再落盘（见 `skill/mm` 的约定）。

## Git 约定

- `.gitignore` 排除了除[世界书角色原图](03_素材/角色/世界书/)外，图片 / 视频 / 模型等大文件，另可提交文字、代码、配置、技能资料。
- 拉取远程：双击 `拉取最新代码.bat` 或执行 `git pull --ff-only`（bat 拉取后会自动跑技能同步）。
- 不要提交：`.workbuddy/`、`.claude/`（含 `sync-state.json`）、`_备份/`、媒体大文件。
