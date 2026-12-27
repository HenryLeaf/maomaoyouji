# AGENTS.md

先读 [README.md](README.md)，在仓库根目录执行 `bash tools/start.sh`。完成修改后执行 `bash tools/push.sh -- 路径/文件.md`。成功回执为 `OK`。

**“写一个故事”也走创作入口。** 首次创作、换模型、创作中压缩或丢失上下文、从维护或评审转创作，先用 `python3 tools/inherit.py --begin --role mm`，逐页按完整页尾 --next 通读本岗 core 至末页。编剧 mm，画面 mm-dashi，声音 mm-voice，三岗总审才用 --role all --layer full。用 `python3 tools/inherit.py --case 症状` 对照有关原案，再用 `--create --receipt 末页回执` 回读原初和本场依据，按末页校准。仅通读途中压缩可凭同岗同卷完整页尾续读。无终端通读对应合卷并手查原案。

机械维护优先调用脚本。查任务实例、预期回执与异常恢复时，按需打开[维护工具使用手册](tools/README.md)对应一节。创作规则和各岗位入口见 README。

创作定位先用 `python3 tools/context.py mm 关键词 --limit 2`，按岗位替换 mm。查漏用 `--count` 后按需读取。全库目录由维护命令生成，不手改。迁移用 `--preserve`，交付前核对待推提交。

启动失败先核对快照和日志。交付被拦截时先查 `git log origin/main..HEAD` 和完整差异。仅当全部在本次授权范围内才用 `--pending 完整提交号` 重试。禁止自动填入核对码或绕开检查。

查人物动机、声线或审美时可加 `--related` 追溯来源。先核对原初、设定和岗位指南的状态，再查 `--intent case`。每次调整三只猫的创作判断，先用 `python3 tools/knowledge.py challenge 岗位名` 取题试写、试画或试听，封存首稿再用 `review 岗位名` 复核，记录证据与未通过项。缺实物时标待验。

重要创作对谈每谈透一处就把可见原话保存到私有临时文件，用 `tools/dialogue.py` 及时留底。推演与原话分列，主题延续时用 `--previous` 接续。只在授权范围内交付。没有记录的语音不补写为原话。

**创作红线**　新作、改稿、分镜、配音和生成提示都先读 [创作红线](skill/原初/创作红线.md)、[创作者之心](skill/原初/创作者之心.md)和[创作哲学与求证](skill/原初/创作哲学与求证.md)。检索排名不得挤掉原初。按场景对读作者反馈和原稿。忽略创作哲学时停止交付，保留原版。机械维护无需加载创作正文。

**从零构思也执行。** 每次先用 `python3 tools/context.py 岗位 "本次创作问题" --create --receipt 末页回执` 或手读上述三篇。未读或尚无具体发现，不得起稿。返修另加原稿对读。岗位中的按需检索只补充具体资料。

**创作留底红线** 每次定名、纠正或确认设定后，转题和压缩前先用 dialogue.py 保存可见原话及推断边界。仅将授权公开的结论追加至 00_导航/公开定稿记录.md，同时回填正文并核对旧名与引用。已启用世界备份时执行 python3 tools/world_backup.py once 并查 status。明确区分本地、恢复分支和 main。获准推送后从远端回读逐项对照，未验证不得称完成。
