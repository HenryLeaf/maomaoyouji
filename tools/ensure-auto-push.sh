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
# A one-shot run fetches, integrates and pushes before reporting readiness.
bash tools/auto-push.sh --once || { printf '同步检查失败，请检查日志、网络或冲突。\n' >&2; exit 1; }
remote_ref=$(GIT_TERMINAL_PROMPT=0 git ls-remote --exit-code origin refs/heads/main) || { printf '无法验证 GitHub 连接。\n' >&2; exit 1; }
if [[ "${remote_ref%%$'\t'*}" != "$(git rev-parse HEAD)" ]]; then
    printf '本地与远端提交不同，尚未完成同步。\n' >&2
    exit 1
fi
printf '自动同步监视进程正在运行，当前提交与 GitHub 一致，五分钟检查一次。日志：%s\n' "$log_file"
