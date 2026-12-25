#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
lock_file=$(git rev-parse --git-path maomaoyouji-auto-push-watch.lock)
log_file=$(git rev-parse --git-path maomaoyouji-auto-push.log)
if flock -n "$lock_file" true; then
    nohup bash tools/auto-push.sh --watch >>"$log_file" 2>&1 </dev/null &
    for attempt in 1 2 3 4 5; do
        sleep 1
        if ! flock -n "$lock_file" true; then break; fi
    done
fi
if flock -n "$lock_file" true; then
    printf '自动同步未能启动，请检查 %s\n' "$log_file" >&2
    exit 1
fi
printf '自动同步监视进程正在运行，五分钟检查一次。日志：%s\n' "$log_file"
