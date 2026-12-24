> 历史案例与当时的工具条件，仅作排查线索。旧授权、价格与路径不可沿用。当前制作依[入口](../SKILL.md)和[授权与执行](guide/生成与质检.md)。

# 即梦 CLI / Seedream 5.5 实操（2026-12-20 · v1.6.0）

> 与 `jimeng-web-5.5.md` 的 0积分网页操作互补：本条只记 CLI 付费通道的已实测命令、计费与回执。

## CLI 生成的图片必须放这里（2026-12-20 用户硬要求）

- **归档真身：`F:\猫猫世界漫游\03_素材\生成归档\<批次名>_AI生成_<YYYYMMDD>\`**。CLI 生成并 `resource download` 后的 PNG，要复制一份到这个目录（可保留提示词、逐猫卡、回执、总览、评审）；交付时给 F 盘完整路径。
- **workspace 只是工作副本**：如 `maomao_new20\images_lively\` 内的 prompts/receipts 可留作施工底稿，但**不能算交付位置**。
- **绝不能放 `WorkBuddy\...\out\`**，也不要只放 Downloads/临时目录；2026-12-20 曾因误放 `out\` 让用户找不到归档，已纠正。
- 现有两批示例：`F:\猫猫世界漫游\03_素材\生成归档\猫猫世界新二十景_AI生成图全量_20261220\`（32 张：15 `_可用` + 17 `_废图`，另清单/浏览页/总览）；`F:\猫猫世界漫游\03_素材\生成归档\猫猫世界灵动五景_AI生成_20261220\`（5 张 PNG + `L00_灵动五景总览.jpg` + prompts + cards.md + 评审 + receipts）。新批开新目录，不覆盖旧图。
- 交付前最后一步：用 `Test-Path` 复核 F 盘文件存在，并在答复里给出 F 盘绝对路径和可打开的浏览/总览文件。

- 安装（用户明确要求时）：`irm https://jimeng.jianying.com/canvas-cli/install.ps1 | iex`；配套官方 skill 在 `C:\Users\ASUS\.agents\skills\dreamina-canvas-cli`，先读它再调用。Windows 二进制 `C:\Users\ASUS\bin\dreamina-canvas.exe`。
- 设备流程授权完成后，`auth account --format json` 可读余额和登录状态；不要假设余额未变，每次批量前后读一次。
- 已确认的画布：`2c2ac7cd-5b92-4cf5-a10c-629991b5a7bd`（`猫猫世界·新二十景`）；每次写入带 `--project-id`。
- **文生图模板**：

```powershell
& $cli --format json node create image --project-id $project --mode t2i --model seedream_5.5 --ratio 16:9 --resolution 1.5K --count 1 --prompt $promptText --title $title --run --credit-ceiling 4 --non-interactive
```

- **计费/尺寸**：2026-12-20 实测 `1.5K` = 1920×1080、`maxCredits=4`、`credit-ceiling 4` 成功；`2K` = 2560×1440、`maxCredits=6`。用户 15:58 明确后续一律 1.5K/4 分；此前已提交的 19 张 2K 全部成功，不重复交。
- **回执**：保存命令 stdout 的整行 JSON，至少含 `data.node.nodeId`、`data.submission.submitId`、`data.submission.resources[0].resourceId`、`data.quote.maxCredits`。提交成功但等待未完成时保留 nodeId/submitId，用 `operation wait <submitId> --project-id $project --format json` 续等；`operation status` 可轮询。
- **下载**：`resource download <resourceId> --project-id $project --output <绝对路径>`，结果 JSON 的 `data.size`/`sha256` 核对文件。把 1.5K PNG 用 Pillow 缩成 1024×576 JPEG 逐张看，再拼总览。
- **回执/文件分层**：`receipts\` 存提交；`receipts_r2\` 存返修。失败版、原稿提示词、返修提示词分开，别覆盖；最终文件夹只放验收通过的文件。
- **不要一次批完不了单变量验证**：先出 1 张验证姿态/服饰，阅图通过后再批量并发（用户明确允许付费 CLI 多并发）。每批提交后保留提交日志，避免重复扣分。
- **本轮实测的模型行为**见 `learnings.md` 的「Seedream 5.5 新二十景：去拟人化返修实测」；对应失败见 `failure-log.md` F-51。核心：首版长词 + 披风 + 手操作产生拟人猫；返修改为短硬结构、四足/伏卧/仰躺、小方麻鞍布，正文不反复用“披风”。

## 0积分 UI 与 CLI 并用

- 内置即梦网页的 `0积分畅用` 开关打开时标注 `0/张 5/张`；一次仅可 1 个并发、常排队（“当前无限生成使用人数较多，生成队列拥挤，请稍候”）。用户明确要求继续使用 0 积分通道，不能因为付费快就忽略它。
- UIA 的 `Edit "提示词"` 可用 ValuePattern.SetValue 一次灌入整段中文，已实测；灌入后回读开头/结尾确认。点 `"生成"` 后必须看到 `生成中...` / `等待提交中` / 队列提示再认为已受理。
- 后台 PowerShell UIAutomation watcher 只读 `Document "即梦AI - 一站式AI创作平台"` 子树，等生成/排队指示连续消失 3 次；聊天区正文会含“生成中”，不可扫全窗。页面隐藏在别的会话时 watcher 应报 WAITING，不可误判完成。
- 0 积分与付费 CLI 是两套记账：网页免费成功不以 CLI 余额减少体现；最终成本台账必须分开写。
