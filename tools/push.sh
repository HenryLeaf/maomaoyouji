#!/usr/bin/env bash
# Publish scoped changes, then integrate and check them in a detached worktree.
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
if [[ ${1:-} == --help ]]; then
    echo '用法 bash tools/push.sh [--preserve|--reviewed-removal] [--include-pending] -- 文件 [文件...]；无参数仅交付已有提交'
    exit 0
fi
preserve=auto
if [[ ${1:-} == --preserve ]]; then
    preserve=yes
    shift
elif [[ ${1:-} == --reviewed-removal ]]; then
    preserve=no
    shift
fi
include_pending=false
if [[ ${1:-} == --include-pending ]]; then
    include_pending=true
    shift
fi
if (($#)); then
    [[ $1 == -- ]] || { echo '请在文件参数前加 --' >&2; exit 2; }
    shift
    (($#)) || { echo '请指定文件路径' >&2; exit 2; }
fi
export GIT_TERMINAL_PROMPT=0 GIT_MERGE_AUTOEDIT=no
gitdir=$(git rev-parse --absolute-git-dir)
exec 9>"$gitdir/agent-push.lock"
flock -n 9 || { echo BUSY >&2; exit 1; }
exec 3>&1 >>"$gitdir/agent-push.log" 2>&1
stage=检查
workspace=
finish() {
    local rc=$?
    if ((rc)); then
        printf '失败 %s · 详见 Git 目录 agent-push.log\n' "$stage" >&3
        if [[ -n $workspace ]]; then printf '保留交付工作树 %s\n' "$workspace" >&3; fi
    fi
}
trap finish EXIT
branch=$(git symbolic-ref --quiet --short HEAD)
[[ $branch == work || $branch == main ]]
for state in MERGE_HEAD CHERRY_PICK_HEAD REVERT_HEAD rebase-merge rebase-apply sequencer; do
    if [[ -e "$gitdir/$state" ]]; then stage="未完成 $state"; exit 1; fi
done
remote_url=https://github.com/HenryLeaf/maomaoyouji.git
[[ "$(git remote get-url origin)" == "$remote_url" && "$(git remote get-url --push --all origin)" == "$remote_url" ]]
if (($#)); then
    stage=本地快照
    python3 tools/vault.py save
    stage=核对待交付提交
    git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main
    if [[ $include_pending == false && -n $(git rev-list -1 origin/main..HEAD) ]]; then
        echo '存在历史待推提交，请先核对 git log origin/main..HEAD' >&3
        exit 1
    fi
    stage=保存指定文件
    for path in "$@"; do
        if ! git --literal-pathspecs diff --cached --quiet -- "$path" &&
           ! git --literal-pathspecs diff --quiet -- "$path"; then
            echo "选中文件含两版修改，请先核对暂存区 $path" >&3
            exit 1
        fi
    done
    if ! git diff --cached --quiet; then
        checkpoint=$(git commit-tree "$(git write-tree)" -p HEAD -m '保存暂存区')
        git update-ref "refs/agent-backups/index/$checkpoint" "$checkpoint"
    fi
    index=$(mktemp -d "$gitdir/scoped-index.XXXXXXXX")/index
    before=$(git rev-parse HEAD)
    export GIT_INDEX_FILE="$index"
    git read-tree "$before"
    for path in "$@"; do
        # Exact file paths keep unrelated changes in the working tree.
        [[ -n $path && $path != /* && ! -d $path ]] || { echo "请指定单个文件 $path"; exit 2; }
        if [[ ! -f $path && ! -L $path ]]; then
            [[ "$(git cat-file -t "$before:$path" 2>/dev/null)" == blob ]] || {
                echo "找不到指定文件或路径指向目录 $path"; exit 2;
            }
        fi
        if ! git --literal-pathspecs diff --cached --quiet -- "$path"; then
            echo "重复指定 $path"; exit 2
        fi
        git --literal-pathspecs add -A -- "$path"
    done
    tree=$(git write-tree)
    unset GIT_INDEX_FILE
    if [[ $tree != "$(git rev-parse "$before^{tree}")" ]]; then
        commit=$(git commit-tree "$tree" -p "$before" -m "保存指定修改 $(date -u +%FT%TZ)")
        git update-ref "refs/heads/$branch" "$commit" "$before"
        # Reconcile only the selected entries, leaving other staged files intact.
        git --literal-pathspecs reset -q "$commit" -- "$@"
    fi
    rm -- "$index"
    rmdir -- "$(dirname -- "$index")"
fi

stage=拉取
git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main
remote=$(git rev-parse refs/remotes/origin/main)
local_commit=$(git rev-parse HEAD)
if [[ $local_commit == "$remote" && $# == 0 ]]; then
    node tools/sync-skills.mjs
    echo OK >&3
    exit 0
fi
stage=准备交付工作树
workspace=$(mktemp -d "$gitdir/delivery.XXXXXXXX")
git worktree add --detach "$workspace" "$local_commit"
for attempt in 1 2 3; do
    stage=合并
    git -C "$workspace" merge --no-edit --ff "$remote"
    stage=维护与检查
    (
        cd -- "$workspace"
        python3 tools/maintain.py check --base "$remote"
        if ! git diff --quiet; then
            git add -u
            git commit -m '维护本次交付的索引和引用'
        fi
        python3 tools/maintain.py check --verify
        if [[ $preserve == yes ]] || { [[ $preserve == auto ]] &&
            ! git diff --quiet --diff-filter=D --no-renames "$remote" HEAD -- 00_导航 01_世界 02_作品 03_素材 04_bad_case 99_归档 skill; }; then
            python3 tools/preserve.py "$remote"
        fi
        git diff --check "$remote" HEAD
        if ! git diff --quiet "$remote" HEAD; then
            PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tools/tests
        fi
    )
    stage=更新本地提交
    head=$(git -C "$workspace" rev-parse HEAD)
    [[ "$(git rev-parse HEAD)" == "$local_commit" ]]
    git merge --ff-only "$head"
    local_commit=$head
    stage=技能同步
    node tools/sync-skills.mjs
    if [[ -n $(git status --porcelain -- skill/) ]] && ! git diff --quiet "$remote" HEAD -- skill/; then
        echo '技能有未交付修改，请核对 skill/ 和待推提交' >&3
        exit 1
    fi
    stage=推送
    if git -c push.followTags=false push --no-follow-tags origin "$head:refs/heads/main"; then
        stage=核验
        latest=$(git ls-remote --exit-code origin refs/heads/main)
        if [[ "${latest%%$'\t'*}" == "$head" ]]; then
            git worktree remove "$workspace"
            workspace=
            echo OK >&3
            exit 0
        fi
    fi
    stage=拉取并发提交
    git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main
    latest=$(git rev-parse refs/remotes/origin/main)
    [[ $latest != "$remote" ]]
    remote=$latest
done
stage=远端持续变化
exit 1
