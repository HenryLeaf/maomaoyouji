# GEMINI.md

**“写一个故事”也走创作入口。** 首次创作、换模型、创作中压缩或丢失上下文、从维护或评审转创作，先用 `python3 tools/inherit.py --begin --role mm`，逐页按完整页尾 --next 通读本岗 core 至末页。编剧 mm，画面 mm-dashi，声音 mm-voice，三岗总审才用 --role all --layer full。用 `python3 tools/inherit.py --case 症状` 对照有关原案，再用 `--create --receipt 末页回执` 回读原初和本场依据，按末页校准。仅通读途中压缩可凭同岗同卷完整页尾续读。无终端通读对应合卷并手查原案。

**正片与长期实践并行。** 接手、改设定、改稿、交付与归档按[创作 SOP](00_导航/创作SOP.md)，先查[作品接续](00_导航/作品接续.md)和[版本依赖](00_导航/版本依赖.md)。普通新稿只交原稿，push.sh 自动登记和留版。上游变动查待核，见[最短操作](00_导航/创作SOP.md#先用最短路径)。开写不代表旧稿获准。

请先完整阅读仓库根目录的 **`README.md`**，然后执行一次技能双向同步：

```bash
node tools/sync-skills.mjs
```

所有规则与说明都在 `README.md`（`skill/` 是唯一真源，与 `.workbuddy/skills/`、`.claude/skills/` **双向同步**；改完技能务必再执行一次同步）。

**创作留底红线** 每次定名、纠正或确认设定后，转题和压缩前先用 dialogue.py 保存可见原话及推断边界。仅将授权公开的结论追加至 00_导航/公开定稿记录.md，同时回填正文并核对旧名与引用。已启用世界备份时执行 python3 tools/world_backup.py once 并查 status。明确区分本地、恢复分支和 main。获准推送后从远端回读逐项对照，未验证不得称完成。
