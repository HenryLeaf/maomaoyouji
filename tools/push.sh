#!/usr/bin/env bash
# Publish scoped changes, then integrate and check them in a detached worktree.
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
usage() {
    echo 'bash tools/push.sh [--preserve | --reviewed SHA256] { --pending HEAD全码 | [--subject "提交主题"] [--include-pending HEAD全码] -- 文件... }'
    echo '省略 --subject 时按本次实际变更自动生成主题。--pending 保留原提交。'
}
bad_args() { usage >&2; exit 2; }
if [[ ${1:-} == --help ]]; then usage; exit 0; fi
audit=(--routine)
case ${1:-} in
    --preserve) audit=(); shift ;;
    --reviewed) [[ ${2:-} =~ ^[a-f0-9]{64}$ ]] || bad_args
                audit+=(--reviewed "$2"); shift 2 ;;
esac
subject=
if [[ ${1:-} == --subject ]]; then
    subject=${2:-}
    if [[ ! $subject =~ [^[:space:]] || $subject =~ [[:cntrl:]] ]]; then
        echo '提交主题须为非空单行文本' >&2
        exit 2
    fi
    shift 2
fi
pending=
mode=${1:-}
if [[ $mode == --pending || $mode == --include-pending ]]; then
    pending=${2:-}
    [[ -n $pending ]] || bad_args
    shift 2
fi
if [[ $mode == --pending ]]; then
    [[ -z $subject ]] || bad_args
    (($# == 0)) || bad_args
else
    [[ ${1:-} == -- && $# -ge 2 ]] || bad_args
    shift
fi
export GIT_TERMINAL_PROMPT=0 GIT_MERGE_AUTOEDIT=no
gitdir=$(git rev-parse --absolute-git-dir)
exec 9>"$gitdir/agent-push.lock"
flock -n 9 || { echo BUSY >&2; exit 1; }
exec 3>&1 >>"$gitdir/agent-push.log" 2>&1
stage=检查
auto_main=${MM_AUTO_MAIN:-}
unset MM_AUTO_MAIN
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
stage=本地快照
python3 tools/vault.py save
stage=核对待交付提交
git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main
before=$(git rev-parse HEAD)
if [[ -n $pending ]]; then
    [[ $pending == "$before" ]] || { echo '待推提交号已变化' >&3; exit 1; }
elif [[ -n $(git rev-list -1 origin/main..HEAD) ]]; then
    echo '存在历史待推提交，请先核对 git log origin/main..HEAD' >&3
    exit 1
fi
local_commit=$before
candidate=$before
if [[ -n $pending && $# -gt 0 && -n $(git rev-list -1 origin/main..HEAD) ]]; then
    echo '待推历史与新修改不可合并交付，请先独立核对待推历史' >&3
    exit 1
fi
if (($#)); then
    stage=保存指定文件
    for path in "$@"; do
        if ! git --literal-pathspecs diff --cached --quiet -- "$path" &&
           ! git --literal-pathspecs diff --quiet -- "$path"; then
            echo "选中文件含两版修改，请先核对暂存区 $path" >&3
            exit 1
        fi
    done
    original_index=$(git write-tree)
    if ! git diff --cached --quiet; then
        checkpoint=$(git commit-tree "$(git write-tree)" -p HEAD -m '保存暂存区')
        git update-ref "refs/agent-backups/index/$checkpoint" "$checkpoint"
    fi
    index=$(mktemp -d "$gitdir/scoped-index.XXXXXXXX")/index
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
    if [[ $auto_main == 1 ]]; then python3 tools/auto_main.py verify "$@"; fi
    tree=$(git write-tree)
    unset GIT_INDEX_FILE
    if [[ $tree != "$(git rev-parse "$before^{tree}")" ]]; then
        if [[ -z $subject ]]; then
            subject=$(python3 tools/commit_subject.py "$before" "$tree")
        fi
        commit=$(git commit-tree "$tree" -p "$before" -m "$subject")
        [[ "$(git symbolic-ref --quiet --short HEAD)" == "$branch" &&
           "$(git write-tree)" == "$original_index" ]] || { echo '分支或暂存区已变化' >&3; exit 1; }
        candidate=$commit
    fi
    rm -- "$index"
    rmdir -- "$(dirname -- "$index")"
fi

stage=拉取
git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main
remote=$(git rev-parse refs/remotes/origin/main)
[[ $(git rev-parse HEAD) == "$local_commit" ]]
if [[ $local_commit == "$remote" && $# == 0 ]]; then
    node tools/sync-skills.mjs
    echo OK >&3
    exit 0
fi
stage=准备交付工作树
if [[ -z $subject ]]; then
    subject=$(git show -s --format=%s "$candidate")
fi
workspace=$(mktemp -d "$gitdir/delivery.XXXXXXXX")
git worktree add --detach "$workspace" "$candidate"
for attempt in 1 2 3; do
    stage=合并
    git -C "$workspace" merge --no-overwrite-ignore --no-edit --ff -m "合并主线 · ${subject:-同步待推修改}" "$remote"
    stage=维护与检查
    (
        cd -- "$workspace"
        python3 tools/maintain.py check --base "$remote" --delivery "$candidate"
        if [[ -f 02_作品/README.md ]]; then git add -- 02_作品/README.md; fi
        if ! git diff --quiet HEAD; then
            git add -u
            git commit -m "维护索引和引用 · ${subject:-同步待推修改}"
        fi
        python3 tools/maintain.py check --verify
        python3 tools/preserve.py "$remote" "${audit[@]}"
        git diff --check "$remote" HEAD
        if ! git diff --quiet "$remote" HEAD; then
            PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tools/tests
        fi
        git diff --exit-code HEAD
        [[ -z $(git status --porcelain) ]]
    )
    stage=更新本地提交
    checked=$(git -C "$workspace" rev-parse HEAD)
    # Only publish the checked tree. The disposable candidate is never a parent.
    # On a concurrent push retry, keep the already checked local commit and its subject.
    if [[ $candidate == "$local_commit" ]]; then
        head=$checked
    else
        git merge-base --is-ancestor "$before" "$remote"
        head=$(git commit-tree "$(git rev-parse "$checked^{tree}")" -p "$remote" -m "$subject")
    fi
    [[ "$(git rev-parse HEAD)" == "$local_commit" ]]
    [[ $(git symbolic-ref --quiet --short HEAD) == "$branch" ]]
    python3 tools/guard.py "$head" "$@"
    if (($#)); then
        [[ "$(git write-tree)" == "$original_index" ]] || exit 1
        # Rebuild from disk so new, removed and tracked files receive identical checks.
        verify_index=$(mktemp -d "$gitdir/verify-index.XXXXXXXX")/index
        (
            export GIT_INDEX_FILE="$verify_index"
            git read-tree "$before"
            git --literal-pathspecs add -A -- "$@"
            [[ $(git write-tree) == "$tree" ]] || { echo '交付期间文件已变化' >&3; exit 1; }
        )
        rm -- "$verify_index"
        rmdir -- "$(dirname -- "$verify_index")"
        git --literal-pathspecs restore --staged --source="$candidate" -- "$@"
        # restore --staged leaves stat data empty. Refresh without staging disk changes.
        git update-index --refresh || [[ $? == 1 ]]
        if ! git read-tree -m -u "$candidate" "$head"; then
            git --literal-pathspecs restore --staged --source="$original_index" -- "$@"
            exit 1
        fi
        git update-ref "refs/heads/$branch" "$head" "$before"
    else
        git merge --ff-only --no-overwrite-ignore "$head"
    fi
    local_commit=$head
    candidate=$head
    git -C "$workspace" switch --detach "$head"
    set --
    stage=技能同步
    node tools/sync-skills.mjs
    if [[ -n $(git status --porcelain -- skill/) ]] && ! git diff --quiet "$remote" HEAD -- skill/; then
        echo '技能有未交付修改，请核对 skill/ 和待推提交' >&3
        exit 1
    fi
    if [[ $auto_main == 1 ]]; then
        printf '%s\n' "$head" > "$gitdir/auto-main/pending.tmp"
        mv "$gitdir/auto-main/pending.tmp" "$gitdir/auto-main/pending"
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
