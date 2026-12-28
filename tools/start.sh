#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
[[ $# == 0 || ( $# == 1 && $1 == --offline ) ]] || exit 2
gitdir=$(git rev-parse --absolute-git-dir)
exec 9>"$gitdir/agent-push.lock"
flock -n 9 || { echo BUSY >&2; exit 1; }
exec 3>&1 >>"$gitdir/agent-start.log" 2>&1
trap 'echo "启动失败 · 详见 Git 目录 agent-start.log" >&3' ERR
if ! python3 tools/vault.py status; then
    nohup python3 tools/vault.py watch 9>&- 3>&- </dev/null >>"$gitdir/vault.log" 2>&1 &
    for i in {1..60}; do
        sleep 0.25
        if python3 tools/vault.py status; then break; fi
    done
    python3 tools/vault.py status
fi
python3 tools/vault.py save
if [[ ${1:-} != --offline ]]; then
    if [[ -f "$gitdir/auto-main/enabled" ]]; then python3 tools/auto_main.py start; fi
    if [[ -f "$gitdir/world-backup/enabled" ]]; then python3 tools/world_backup.py start; fi
    case $(git symbolic-ref -q --short HEAD) in
        work|main) ;;
        *) echo '其他分支用 --offline' >&3; exit 1 ;;
    esac
    [[ "$(git remote get-url origin)" == https://github.com/HenryLeaf/maomaoyouji.git ]] || {
        echo 'origin 地址不符，已留本地快照' >&3
        exit 1
    }
    GIT_TERMINAL_PROMPT=0 git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main
    if ! git merge-base --is-ancestor origin/main HEAD; then
        if [[ -n $(git status --porcelain) ]]; then
            echo '远端有更新，本地有修改。已留快照，未合并。' >&3
            exit 1
        fi
        python3 tools/guard.py origin/main
        git merge --ff-only --no-overwrite-ignore origin/main
    fi
fi
node tools/sync-skills.mjs
echo OK >&3
