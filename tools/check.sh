#!/usr/bin/env bash
# Foreground audit. No network access, generation or remote changes.
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
(( $# <= 1 )) || exit 2
dir=$(git rev-parse --absolute-git-dir)
exec 9>"$dir/agent-push.lock"
flock -n 9 || { echo BUSY >&2; exit 1; }
exec 3>&1 >"$dir/agent-check.log" 2>&1
trap 'echo "检查失败 · 详见 Git 目录 agent-check.log" >&3' ERR
export PYTHONDONTWRITEBYTECODE=1
python3 tools/maintain.py check --verify
audit=("${1:-HEAD}")
if (( $# == 0 )); then audit+=(--routine); fi
python3 tools/preserve.py "${audit[@]}" --staged
python3 tools/preserve.py "${audit[@]}"
python3 tools/knowledge.py audit
python3 tools/safety.py health
python3 -m unittest discover -s tools/tests
node tools/sync-skills.mjs --dry-run | grep '^0 个文件待同步$'
git diff --check
git diff --cached --check
git fsck --full --no-dangling
python3 tools/vault.py status
echo OK >&3
