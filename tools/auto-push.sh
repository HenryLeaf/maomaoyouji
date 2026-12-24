#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
export GIT_TERMINAL_PROMPT=0
expected_remote=https://github.com/HenryLeaf/maomaoyouji.git

check_and_push() (
    exec 9>"$(git rev-parse --git-path maomaoyouji-auto-push.lock)"
    flock -n 9 || exit 0
    [[ "$(git remote get-url --push --all origin)" == "$expected_remote" ]]
    [[ "$(git symbolic-ref --quiet --short HEAD)" == work ]]
    for state in MERGE_HEAD CHERRY_PICK_HEAD REVERT_HEAD rebase-merge rebase-apply sequencer; do
        [[ ! -e "$(git rev-parse --git-path "$state")" ]] || exit 1
    done

    if [[ -n "$(git status --porcelain --untracked-files=normal)" ]]; then
        git add -A
        if ! git diff --cached --quiet; then
            git commit -m "自动保存工作区 $(date -u +'%Y-%m-%dT%H:%M:%SZ')"
        fi
    fi

    remote_head=$(git ls-remote --exit-code origin refs/heads/main)
    if [[ "${remote_head%%$'\t'*}" != "$(git rev-parse HEAD)" ]]; then
        git push origin HEAD:refs/heads/main
    fi
)

case "${1:---once}" in
    --once) check_and_push ;;
    --watch)
        exec 8>"$(git rev-parse --git-path maomaoyouji-auto-push-watch.lock)"
        flock -n 8 || exit 0
        while true; do
            # A separate shell preserves errexit even when the watcher handles failure.
            if ! bash "${BASH_SOURCE[0]}" --once; then
                printf '[%s] 自动同步失败，将在下次检查时重试。\n' "$(date -Is)" >&2
            fi
            sleep 300
        done
        ;;
    *) printf '用法: %s [--once|--watch]\n' "$0" >&2; exit 2 ;;
esac
