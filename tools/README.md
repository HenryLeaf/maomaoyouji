# 维护工具使用手册

所有命令从仓库根目录执行。需要 Git、Node.js 16+、Python 3.9+，以及 Bash 与 `flock`。Windows 的拉取批处理依赖 WSL，请在 WSL 内配置上述依赖、Git 身份和 HTTPS 凭据，确认支持符号链接及大小写区分。媒体质检还需要 `ffprobe`，完整解码和响度检测需要 `ffmpeg`。发布及远端备份需要已有的 GitHub 访问权限。

## 按场景选命令

| 场景 | 可复制的例子 | 结果与下一步 |
|---|---|---|
| 开始一次仓库任务 | `bash tools/start.sh` | 同步技能。收到 `OK` 后按角色入口工作。 |
| 只查夜鹭的设定 | `python3 tools/context.py mm "Night Heron" --limit 3` | 返回夜鹭相关原文及行号。打开原文核对，查询任务到此即可。 |
| 改完三更角色页 | `bash tools/push.sh -- "01_世界/角色/三更.md"` | 只把该路径的工作区修改纳入本次新提交。收到 `OK` 后结束交付。 |
| 返修前保留三更的未提交手记 | `python3 tools/maintain.py snapshot "/tmp/三更手记.md"` | 返回本地原稿副本路径。记下路径后再继续返修。 |
| 把「等待被写成积怨」类试稿归档 | `python3 tools/maintain.py archive 文本 人物塑造 从表现草率推定动机 "等人试稿" "/tmp/等人原稿.md" "/tmp/等人复盘.md"` | 返回案例编号，写入原稿、案例文档和索引。按下文列出这些文件交付。 |
| 排查文档链接或重建案例索引 | `python3 tools/maintain.py check` | 更新生成索引并检查 Markdown 链接和锚点。退出码为零时完成，成功可能没有文字输出。 |
| 换机前备份一份已授权上传的手记 | `python3 tools/recovery.py save "/tmp/三更手记.md"` | 保存远端恢复分支，返回完整备份编号。将编号记到任务记录中。 |
| 检查样音的响度和解码 | `python3 tools/media.py "/tmp/三更样音.wav" "/tmp/三更样音清单.json" --loudness --decode` | 写入 JSON 清单。收到 `OK` 表示对该次输入检查通过。 |

示例中的 `/tmp` 文件需要换成手头已有的文件。仓库内路径以当前检出的文件为准。涉及作者原稿、外部发布或覆盖风险时，先确认当前任务对该文件的授权范围。

## 1. 启动与技能同步

启动先留本地快照，再获取远端。仅在 work 或 main 干净且可快进时更新，有分歧先留现场。无网络可用 `bash tools/start.sh --offline`，不代表与远端一致。启动后即使关闭对话，只要本机和进程存活就继续检查。新环境需要重新启动。

### 找回未交付的稿子

- `python3 tools/vault.py status` 核对监视锁、最近检查和快照指针。异常看 Git 目录的 vault.log，重新运行启动命令。重要修改前可立即执行 `python3 tools/vault.py save`，返回快照提交号。
- `python3 tools/vault.py log` 查本工作树快照。升级前历史仍可用 `git log refs/agent-backups/workspace` 找回。用 `python3 tools/vault.py restore 提交号 "01_世界/角色/三更.md" "/tmp/三更找回.md"` 恢复到尚不存在的文件，核对后再合并。符号链接恢复为链接目标的文字。
- 本地快照按原始字节保存已跟踪文件与未忽略的新文件，共享相同 Git 对象，不修改暂存区，不自动删历史。另存暂存区各阶段。无法覆盖未保存编辑、两次快照之间的丢失、暂停和磁盘故障。正在写入的多文件没有事务保证。快照含私有草稿，勿镜像推送整个 Git 目录。媒体、平台副本、忽略文件和跨机恢复另行管理。
- `bash tools/check.sh` 核对索引、Markdown 文件链接与锚点、技能副本、快照状态、Git 对象完整性、空白错误和离线测试。失败看 Git 目录 agent-check.log。加基准号如 `bash tools/check.sh 5adcf0c` 同时核对创作内容。
- `python3 tools/preserve.py HEAD` 对照当前提交和工作区。严格模式检查创作目录非空行的内容、次数与顺序，保留链接和标题，仅规范更新行中的版本与日期归一化。非 Markdown 原件按字节比对。同一顶层目录内的纯移动按新增目标逐一抵扣。跨目录合并、拆分、链接改写都可能需人工核对。原初、创作对谈、作者偏好、原稿在严格模式要求字节一致，常规模式允许末尾追加。检查无法证明语义等价，也无法找回基准之前未保存的资料。

### 恢复与故障处理

- 运行 `git rev-parse --absolute-git-dir` 找到当前工作树的日志目录。监视每轮后等 300 秒，异常写 vault.log 后约 15 秒重试。锁已释放、心跳超过 360 秒或快照历史不连续时状态失败。网络或技能同步失败后单独核对 `python3 tools/vault.py status`。离线启动不拉取，联网后重新启动。在线拉取和交付要求 origin 为 `https://github.com/HenryLeaf/maomaoyouji.git`。
- 每个工作树有独立的 vault.id 和私有引用。用 `python3 tools/vault.py restore-index 提交号 路径 新文件` 取正常暂存版。用 `python3 tools/vault.py export 提交号 /tmp/新目录` 导出整份。disk 为工作区，index/0 为正常暂存，冲突的 1、2、3 依次为基准、我方、对方。旧快照只有 disk。导出逐文件回读，成功才有 COMPLETE，未完成时保留现场并换新目录重试。链接按文本导出，权限仅保留可执行标志，不还原 Git 索引特殊标志。不能直接覆盖原仓库。
- 发生同名、大小写、Unicode、目录与链接冲突时，先在仓库外另存并核对双方，再手工整理。被忽略的媒体须另外备份，不能靠 Git 找回。磁盘或 inode 不足时暂停写入，查 `df -h .` 和 `df -i .`，保留 Git 目录并扩容。指针或对象损坏时保留整份目录，查 `git fsck --full` 和 `git for-each-ref refs/agent-backups`，在新目录从已验证备份恢复。不要强制重置或清理对象。

### 同步技能

1. 从仓库根目录运行 `bash tools/start.sh`。看到 `OK` 后进入任务。查看技能同步计划时可用 `node tools/sync-skills.mjs --dry-run`。
2. 编辑技能时，优先改 `skill/` 里的原文件。若修改发生在平台副本，先再跑一次启动脚本，核对回写到 `skill/` 的文件，然后按路径交付。
3. 平台副本缺文件时会从现存版本补齐。确需删除技能文件时，从 `skill/` 发起。如果其他副本还有独立修改，脚本会报告冲突并保留内容。

启动报错时，查看 Git 目录下的 `agent-start.log`。技能冲突清单和内容副本在同一 Git 目录的 `skill-sync/` 中。读冲突报告列出的路径和各端文件，确定合并内容后，将冲突文件的各端改成同一版本，再运行启动脚本。CodeBuddy 直接读取 `skill/` 的链接。

## 2. 修改后交付

目录迁移用 `bash tools/push.sh --preserve -- 旧路径 新路径`。每次交付均对照远端。常规检查拦截未匹配删除、清空、创作文件字节或有效行显著缩减、部分目录的原有行换序、核心原文改写、二进制及链接异常。它不能识别所有小改动。迁移时选严格模式。

失败可能已创建本地提交。先执行 `git fetch origin main`、`git log origin/main..HEAD`、`git diff origin/main HEAD` 和 `git rev-parse HEAD`，另查回执所列工作树及其中的自动维护差异。若误删，找回后用 `--include-pending 完整提交号 -- 修复文件` 一起交付。只有确认有意改写且有授权时才可用 `bash tools/push.sh --reviewed 差异核对码 --pending 完整提交号`。核对码来自 agent-push.log，绑定检查时变更的路径和前后内容。改动后需重新核对。严格模式不能同时使用核对码。核对码是防误操作提示，不替代权限审核。

假设本次只修改了三更角色页，而同一工作区还有别人的夜鹭草稿。先用 `git diff HEAD -- "01_世界/角色/三更.md"` 核对三更这份文件的改动，再按下表交付。指定路径会保存该文件**当前的工作区内容**，因此同一个文件里混有其他任务的改动时，先把各自改动放到独立工作树，再交付。

将本次任务的具体文件写在 `--` 后。删除传原路径，重命名同时传旧路径和新路径。含空格的路径加引号。

| 本次实际修改 | 命令 | 交付范围 |
|---|---|---|
| 只改三更角色页 | `bash tools/push.sh -- "01_世界/角色/三更.md"` | 这一份角色页。 |
| 同一任务同时改了两份角色页 | `bash tools/push.sh -- "01_世界/角色/三更.md" "01_世界/角色/夜鹭.md"` | 这两份角色页。 |
| 同一任务重命名了一个待审稿 | `bash tools/push.sh -- "02_作品/旧试稿.md" "02_作品/新试稿.md"` | 旧路径的删除和新路径的内容。两条路径换成本次实际路径。 |
| 文件已保存为提交，只需重试远端交付 | `bash tools/push.sh --pending 完整提交号` | 当前分支上待推送的提交。未提交的工作区修改需要再指定路径。 |

交付支持 `work` 或 `main` 分支，向项目的 `origin/main` 推送。按路径交付遇到历史待推提交会停止。同一文件同时有已暂存和未暂存修改也会停止。核对后若确需合并交付，显式使用 `bash tools/push.sh --include-pending 完整提交号 -- 文件`。空参数、仅选项或提交号不符均拒绝交付，重试前也必须先核对。如果分支由不同任务共用，先查看 `git log --oneline origin/main..HEAD`，确认待推提交都在授权范围内。这里的 `origin/main` 是本地上次获取的远端记录。脚本先在本地保存指定文件，再用独立工作树合并远端提交、维护文档并按变更跑检查。交付还可能生成相关的索引、引用和版本更新。它会核验远端提交，成功只回 `OK`，收到后结束同步。只读任务跳过此步骤。

| 回执或日志线索 | 处理实例 |
|---|---|
| `BUSY` | 等同仓库里正在运行的启动、归档或交付命令结束，再调用一次。 |
| `失败 保存指定文件` | 核对是否从仓库根目录运行、路径是否对应单个文件。重命名时补上漏传的旧路径。 |
| `失败 拉取`、`推送` 或 `核验` | 查看 Git 目录的 `agent-push.log`。连接或权限恢复后，如果日志显示修改已保存为提交，运行 `bash tools/push.sh --pending 完整提交号` 重试。 |
| `失败 合并` 并附工作树路径 | 先在回执给出的路径执行 `git -C "交付工作树路径" status --short`，查看冲突，再决定应保留或合并的内容。确认该工作树有进行中的合并后，按下方步骤恢复。 |
| `失败 维护与检查` | 从日志定位报错。比如 `#某个标题` 已失效，先打开被引用的文档查到实际标题，修原工作区里的引用后，核对本地提交，再按上文合并修复文件重试。 |

### 实例：两端同时改了三更角色页

假设回执显示 `失败 合并`，并给出一条以 `delivery.` 开头的工作树路径。从原仓库根目录开始。

1. 把回执里的完整路径填入 `delivery`。运行 `status`，确认冲突文件，再检查是否确有未完成的合并。

   ```bash
   delivery='/回执给出的完整工作树路径'
   git -C "$delivery" status --short
   git -C "$delivery" rev-parse --verify MERGE_HEAD
   ```

2. 若上一步确认是合并冲突，编辑**交付工作树里**的文件。假设冲突只有三更角色页，核对双方改动后按下面提交。若还有其他冲突文件，逐个处理并加入暂存。若 `MERGE_HEAD` 不存在，根据日志追查原错误。

   ```bash
   git -C "$delivery" add -- "01_世界/角色/三更.md"
   git -C "$delivery" diff --name-only --diff-filter=U
   ```

3. 第二条命令没有输出时，完成合并并接回当前分支。用 `&&` 确保中途失败就停止，保留两边工作树。

   ```bash
   git -C "$delivery" commit --no-edit &&
     resolved=$(git -C "$delivery" rev-parse HEAD) &&
     python3 tools/guard.py "$resolved" &&
     git merge --ff-only --no-overwrite-ignore "$resolved"
   git log origin/main..HEAD
   git diff origin/main HEAD
   git rev-parse HEAD
   # 核对无误后另行执行 bash tools/push.sh --pending 完整提交号
   ```

若快进被阻止，先检查原分支是否有新提交，或原工作区是否有重叠的未提交修改。保留双方文件，直至确认恢复并收到 `OK`。

需要人工排查时，用 `git rev-parse --absolute-git-dir` 找到日志目录。它可能因工作树而与仓库根目录下的 `.git` 文件不同。

## 3. 返修留底与 badcase 归档

1. 在返修前确定要保留的原稿。如果是未提交的文件，先运行下面的快照命令。快照只写当前环境的 Git 目录，也不改动输入文件。标准输出是精确副本路径。需要取回时，先将副本复制到一个新路径。
2. 准备两份文件，一份是当时的原稿，一份是复盘说明。复盘说明可记录作者原话、哪里误判、哪些地方应保留和下一次怎么验证。按内容选媒材、领域、失败类型。先查项目的[复盘规则](../04_bad_case/00_规则.md)和[案例索引](../04_bad_case/00_索引.md)。
3. 同一种误判已经建案时，在原编号下续记。下面的命令适合第一次建案。

```bash
python3 tools/maintain.py snapshot "/tmp/等人原稿.md"
python3 tools/maintain.py archive 文本 人物塑造 从表现草率推定动机 \
  "等人试稿" "/tmp/等人原稿.md" "/tmp/等人复盘.md"
```

| 参数 | 示例里的值 | 怎么填 |
|---|---|---|
| 媒材 | `文本` | 选 `文本`、`图片`、`音频` 或 `视频`。媒体案例的原稿参数填保存提示词、参数和素材出处的 Markdown。 |
| 领域 | `人物塑造` | 用既有分类名。 |
| 失败类型 | `从表现草率推定动机` | 对应领域下的案例文档名，不带 `.md`。 |
| 标题 | `等人试稿` | 本次失败现场的简短名称。 |
| 原稿 | `/tmp/等人原稿.md` | 返修前的文件。脚本按字节保存其内容。 |
| 复盘 | `/tmp/等人复盘.md` | 本次说明。请先写完再调用。 |

归档返回类似 `TXT-20261226-15` 的编号。脚本会写入失败类型文档和它旁边的 `原稿/<内容校验值>.md`，并更新相应索引。用 `git status --short --untracked-files=all -- 04_bad_case` 展开原稿目录。案例文档、原稿文件和本次有变化的索引都逐一传给 `push.sh --`。下面以同一条等人试稿为例。若归档中断，用原参数重试。已写入的原稿会被复用，已经完成时会返回原编号。若提示同一案例有不同复盘内容，应把新增内容续记到提示的原案。

```bash
# 先确认显示的路径确实属于本次归档。
git status --short --untracked-files=all -- 04_bad_case
raw_name="$(sha256sum "/tmp/等人原稿.md" | cut -d ' ' -f1).md"
bash tools/push.sh -- \
  "04_bad_case/文本/人物塑造/从表现草率推定动机.md" \
  "04_bad_case/文本/人物塑造/原稿/$raw_name" \
  "04_bad_case/文本/00_索引.md" \
  "04_bad_case/00_索引.md"
```

手工检查可执行 `python3 tools/maintain.py check`。只重建索引可加 `--indexes-only`。有明确基准提交且准备在暂存区检查重命名时，可用 `check --base HEAD`。它会读取该基准与暂存区之间的变更，并有可能修改工作区的链接和版本头。常规交付由 `push.sh` 在独立工作树里代跑。模糊引用和断锚按报错的文件与行号人工核对。

## 4. 跨环境备份与恢复

本地快照适合同一环境里的返修。需要跨环境取回、且该文件允许上传到 GitHub 时，使用远端备份。恢复分支与项目仓库共享可见性，上传前确认文件可以对仓库读者公开。凭据、个人文件和授权范围外的素材不要传给此命令。

```bash
# 保存时的输入示例
python3 tools/recovery.py save "/tmp/等人原稿.md"
# 在新克隆的仓库中恢复。把示例变量值替换成 save 最后一行的完整编号。
backup_id='<save 返回的 64 位编号>'
python3 tools/recovery.py restore "$backup_id" "/tmp/恢复的等人原稿.md"
```

保存会将指定文件写入独立的恢复分支并核验内容，只要保有备份编号和仓库访问权限，就能在新克隆中取回。恢复成功输出 `OK`，目标文件已存在时会报错并保留它。改用另一个文件名即可重试。恢复文件经核对后，再由 Agent 决定是否纳入作品交付。

### 私有整库迁移

在可信的独立磁盘上选择全新文件名。此包包含当前 HEAD 历史和当前工作树的快照历史，可能含私稿，不可公开。其他工作树、旧版引用、忽略素材、Git 目录里的独立原稿和平台冲突记录须另存。将包和记录的编号一起保管。

```bash
umask 077
bundle=/mnt/backup/maomao-new.bundle
test ! -e "$bundle" &&
  snap=$(python3 tools/vault.py save) &&
  ref=$(python3 tools/vault.py ref) &&
  git bundle create "$bundle" HEAD "$ref" &&
  git bundle verify "$bundle" &&
  printf '%s\n' "$snap" "$ref"
```

在另一台机器设好同样的 bundle、ref、snap 变量，使用全新的目录。完成后核对 COMPLETE 与快照号，并与已知原件比对。

```bash
git clone "$bundle" /tmp/maomao-restore &&
  cd /tmp/maomao-restore &&
  git fetch "$bundle" "$ref:refs/recovered/vault" &&
  git fsck --full &&
  python3 tools/vault.py export "$snap" /tmp/maomao-export
```

## 5. 检索创作资料

默认查询供创作定位，优先匹配角色页、作品标题和世界书章节。可用 `--intent facts` 提高世界设定排名，work、research、case、voice、visual 分别提高作品、导航对谈、案例、声音技能和视觉技能排名。选对应角色再查该角色技能。偏好仅影响排序。缓存按内容刷新，按角色控制范围，未截取的内容仍在原文。完整模式直接读取工作区，含未忽略新稿、旧稿、引用、代码、表格及素材文字清单，跨角色。每个命中行保留路径、行号及全文。

- `python3 tools/context.py mm 旧篓 --limit 1` 找当前另稿。
- `python3 tools/context.py mm 旧篓 --count` 仅看覆盖和命中行数。加 `--all` 取代 `--count` 输出全部。多词按任一词命中、不分大小写，默认不改写查询，`--aliases` 才展开别名。
- 全量是当前磁盘 UTF-8 普通文件逐行字面匹配。跳过软链接与 Git 忽略的未跟踪文件，非 UTF-8 或含 NUL 另列。没有 OCR、跨行、历史提交或语义召回保证。不要将全量结果直接灌入对话。


| 想查什么 | 示例 | 如何使用输出 |
|---|---|---|
| 三更的人物塑造 | `python3 tools/context.py mm 三更 人物塑造 --limit 4` | 按输出中的路径和行号阅读作者原话与案例。 |
| 夜鹭的英文别名 | `python3 tools/context.py mm "Night Heron" --limit 3` | 别名会一起参与匹配。项目别名表在 `tools/context-aliases.json`。 |
| 夜鹭的声线 | `python3 tools/context.py mm-voice 夜鹭 声线 --chars 1800` | `--chars` 限制摘录篇幅，按输出链接回到声线资料。 |

三个角色参数为 `mm`（编剧）、`mm-dashi`（视觉）、`mm-voice`（声音）。检索输出是按词召回的原文摘录。有歧义或没有结果时可换官方名称，或按角色入口直接打开引用。创作仍按技能入口阅读必读材料。

## 6. 素材登记与技术质检

先确认素材路径真实存在。下列例子分别对单个视频、单个音频和目录执行检查。清单一般放在 `/tmp`，需要提交清单时再单独检查它是否包含本地敏感路径。

| 场景 | 示例 | 结果 |
|---|---|---|
| 检查一条竖屏样片 | `python3 tools/media.py "/tmp/雪地样片.mp4" "/tmp/雪地清单.json" --aspect 9/16 --max-duration 15 --decode` | 检查画幅、时长上限并解码检测。阈值按实际交付要求填写。 |
| 检查一条夜鹭样音 | `python3 tools/media.py "/tmp/夜鹭样音.wav" "/tmp/夜鹭样音清单.json" --loudness --decode` | 测量响度并检查解码。需限制最大综合响度时，按交付标准加 `--max-lufs`。 |
| 登记一批图和音视频并分类复制 | `python3 tools/media.py "/tmp/待检素材" "/tmp/素材清单.json" --copy-to "/tmp/分类素材"` | 清单记录内容散列与重复指向。通过检查的文件按类型复制，原文件留在原处。归档目录须位于输入目录之外。 |

清单中 `errors` 为空表示该条通过，`duplicate_of` 指向同内容的首个路径。整批失败时仍会尽可能留下清单，先看失败条目的 `errors`。重新运行如果指定同一个清单路径，旧清单会以带内容校验值的 `.bak` 文件保存。技术达标后，仍需按作品规范复核叙事、画面和听感。
