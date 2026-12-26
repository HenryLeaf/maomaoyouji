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
stage=保存
git add -A
if ! git diff --cached --quiet; then
    git commit -m "保存修改 $(date -u +%FT%TZ)"
fi
stage=检查远端
repo=https://github.com/HenryLeaf/maomaoyouji.git
[[ "$(git remote get-url origin)" == "$repo" && "$(git remote get-url --push --all origin)" == "$repo" ]]
for attempt in 1 2 3; do
    stage=拉取
    before=$(git rev-parse HEAD)
    git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main
    remote=$(git rev-parse refs/remotes/origin/main)
    stage=合并
    if ! git merge --no-edit --ff "$remote"; then
        if [[ -f "$gitdir/MERGE_HEAD" ]]; then stage=合并冲突; fi
        exit 1
    fi
    stage=同步技能
    if ! git diff --quiet "$before" HEAD -- skill/ tools/sync-skills.mjs; then
        node tools/sync-skills.mjs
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
