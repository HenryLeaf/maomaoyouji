# Copilot instructions

**“写一个故事”也走创作入口。** 换模型、新会话、上下文丢失、从审查或维护转入创作，先用 `python3 tools/inherit.py --list` 逐页通读，再按本次问题用 `--create`。无终端时读《猫猫游记·创作接手》合卷或按仓库手册手读。创作阅读不按维护预算裁剪。

请先完整阅读仓库根目录的 **`README.md`**，然后执行一次技能双向同步：

```bash
node tools/sync-skills.mjs
```

所有规则与说明都在 `README.md`（`skill/` 是唯一真源，与 `.workbuddy/skills/`、`.claude/skills/` **双向同步**；改完技能务必再执行一次同步）。
