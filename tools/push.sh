#!/usr/bin/env bash
# One synchronous invocation per completed edit. Never overwrite remote history.
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
export GIT_TERMINAL_PROMPT=0 GIT_MERGE_AUTOEDIT=no
gitdir=$(git rev-parse --absolute-git-dir)
log="$gitdir/agent-push.log"
exec 9>"$gitdir/agent-push.lock"
flock -n 9 || { echo 'BUSY' >&2; exit 1; }
exec 3>&1 >>"$log" 2>&1
stage=检查
trap 'rc=$?; if ((rc)); then printf "失败 %s · %s · 详见 Git 目录 agent-push.log\n" "$stage" "$(git rev-parse --short HEAD)" >&3; fi' EXIT
printf '\n%s\n' "$(date -u +%FT%TZ)"
[[ $# == 0 ]]
case "$(git symbolic-ref --quiet --short HEAD)" in
    work|main) ;;
    *) echo '仅支持 work 或 main'; exit 1 ;;
esac
for state in MERGE_HEAD CHERRY_PICK_HEAD REVERT_HEAD rebase-merge rebase-apply sequencer; do
    if [[ -e "$gitdir/$state" ]]; then stage="未完成 $state"; exit 1; fi
done
save_work() {
    if ! git diff --cached --quiet; then
        # Preserve partial staging independently from the full worktree.
        index=$(git write-tree)
        checkpoint=$(git commit-tree "$index" -p HEAD -m "保存暂存区")
        git update-ref "refs/agent-backups/index/$checkpoint" "$checkpoint"
    fi
    git add -A
    if ! git diff --cached --quiet; then
        git commit -m "$1"
    fi
}
stage=保存
save_work "保存修改 $(date -u +%FT%TZ)"
stage=同步技能
node tools/sync-skills.mjs
save_work "保存技能修改"
stage=检查远端
repo=https://github.com/HenryLeaf/maomaoyouji.git
[[ "$(git remote get-url origin)" == "$repo" && "$(git remote get-url --push --all origin)" == "$repo" ]]
for attempt in 1 2 3; do
    stage=拉取
    git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main
    remote=$(git rev-parse refs/remotes/origin/main)
    stage=合并
    if ! git merge --no-edit --ff "$remote"; then
        if [[ -f "$gitdir/MERGE_HEAD" ]]; then stage=合并冲突; fi
        exit 1
    fi
    stage=同步技能
    node tools/sync-skills.mjs
    save_work "保存合并后的技能修改"
    stage=维护文档
    python3 tools/maintain.py check --base "$remote"
    save_work "更新文档索引与引用"
    stage=检查
    if ! git diff --quiet "$remote" HEAD -- skill/ 01_世界/ tools/; then
        PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tools/tests
    fi
    stage=工作区另有修改
    [[ -z "$(git status --porcelain)" ]]
    head=$(git rev-parse HEAD)
    if [[ "$remote" != "$head" ]]; then
        stage=推送
        if ! git push origin "$head:refs/heads/main"; then
            # Only retry when another writer has advanced main.
            latest=$(git ls-remote --exit-code origin refs/heads/main)
            [[ "${latest%%$'\t'*}" != "$remote" ]] || exit 1
            continue
        fi
    fi
    stage=核验
    latest=$(git ls-remote --exit-code origin refs/heads/main)
    if [[ "${latest%%$'\t'*}" == "$head" ]]; then
        stage=工作区另有修改
        [[ "$(git rev-parse HEAD)" == "$head" && -z "$(git status --porcelain)" ]]
        echo OK >&3
        exit 0
    fi
done
stage=远端持续变化
exit 1
