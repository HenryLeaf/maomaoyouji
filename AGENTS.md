# AGENTS.md

先读 [README.md](README.md)，在仓库根目录执行 `bash tools/start.sh`。完成修改后执行 `bash tools/push.sh -- 路径/文件.md`。成功回执为 `OK`。

机械维护优先调用脚本。查任务实例、预期回执与异常恢复时，按需打开[维护工具使用手册](tools/README.md)对应一节。创作规则和各岗位入口见 README。

创作定位先用 `python3 tools/context.py mm 关键词 --limit 2`，按岗位替换 mm。查漏用 `--count` 后按需读取。全库目录由维护命令生成，不手改。迁移用 `--preserve`，交付前核对待推提交。

启动失败先核对快照和日志。交付被拦截时先查 `git log origin/main..HEAD` 和完整差异。仅当全部在本次授权范围内才用 `--pending 完整提交号` 重试。禁止自动填入核对码或绕开检查。

查人物动机、声线或审美时可加 `--related` 追溯来源。先核对原初、设定和岗位指南的状态，再查 `--intent case`。每次调整三只猫的创作判断，先用 `python3 tools/knowledge.py challenge 岗位名` 取题试写、试画或试听，封存首稿再用 `review 岗位名` 复核，记录证据与未通过项。缺实物时标待验。

重要创作对谈每谈透一处就把可见原话保存到私有临时文件，用 `tools/dialogue.py` 及时留底。推演与原话分列，主题延续时用 `--previous` 接续。只在授权范围内交付。没有记录的语音不补写为原话。
