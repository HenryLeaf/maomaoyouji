# GEMINI.md

**“写一个故事”也走创作入口。** 首次创作、换模型、创作中压缩或丢失上下文、从维护或评审转创作，先用 `python3 tools/inherit.py --begin --role mm`，逐页按完整页尾 --next 通读本岗 core 至末页。编剧 mm，画面 mm-dashi，声音 mm-voice，三岗总审才用 --role all --layer full。用 `python3 tools/inherit.py --case 症状` 对照有关原案，再用 `--create --receipt 末页回执` 回读原初和本场依据，按末页校准。仅通读途中压缩可凭同岗同卷完整页尾续读。无终端通读对应合卷并手查原案。

请先完整阅读仓库根目录的 **`README.md`**，然后执行一次技能双向同步：

```bash
node tools/sync-skills.mjs
```

所有规则与说明都在 `README.md`（`skill/` 是唯一真源，与 `.workbuddy/skills/`、`.claude/skills/` **双向同步**；改完技能务必再执行一次同步）。
