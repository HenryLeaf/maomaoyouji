#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
gitdir=$(git rev-parse --absolute-git-dir)
exec 9>"$gitdir/agent-push.lock"
flock -n 9 || { echo BUSY >&2; exit 1; }
if node tools/sync-skills.mjs >>"$gitdir/agent-start.log" 2>&1; then
    echo OK
else
    echo '启动失败 · 详见 Git 目录 agent-start.log' >&2
    exit 1
fi
