"""将指定文件备份到独立的 Git 分支，或恢复到新文件。"""
import argparse
from hashlib import sha256
import os
from pathlib import Path
import re
import subprocess
import tempfile

from maintain import write_bytes


def git(*args, data=None, env=None):
    return subprocess.check_output(["git", *args], input=data, env=env)


def fetch_snapshot(remote, identifier):
    with tempfile.TemporaryDirectory(prefix="cat-restore-") as location:
        git("init", "--bare", "-q", location)
        git("-C", location, "fetch", "--no-tags", remote, "refs/heads/recovery/" + identifier)
        return git("-C", location, "show", "FETCH_HEAD:content")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    commands = cli.add_subparsers(dest="command", required=True)
    save = commands.add_parser("save", help="将指定文件上传到 origin，分支可见性与仓库一致")
    save.add_argument("source", type=Path)
    restore = commands.add_parser("restore", help="恢复到尚不存在的文件")
    restore.add_argument("id")
    restore.add_argument("destination", type=Path)
    args = cli.parse_args()
    os.environ["GIT_TERMINAL_PROMPT"] = "0"
    expected = "https://github.com/HenryLeaf/maomaoyouji.git"
    for options in [[], ["--push", "--all"]]:
        if git("remote", "get-url", *options, "origin").decode().strip() != expected:
            cli.error("origin 与项目仓库不一致")
    if args.command == "save":
        raw = args.source.read_bytes()
        identifier = sha256(raw).hexdigest()
        ref = "refs/heads/recovery/" + identifier
        snapshot = Path(git("rev-parse", "--absolute-git-dir").decode().strip()) / "originals" / identifier / "content"
        if snapshot.exists() and snapshot.read_bytes() != raw:
            cli.error("本地快照校验失败")
        write_bytes(snapshot, raw)
        blob = git("hash-object", "-w", "--stdin", data=raw).strip()
        tree = git("mktree", data=b"100644 blob " + blob + b"\tcontent\n").strip().decode()
        # Each immutable backup contains one explicitly selected file.
        existing = git("ls-remote", "origin", ref).split()
        if not existing:
            commit = git("commit-tree", tree, "-m", "保存独立恢复快照").strip().decode()
            subprocess.run(["git", "push", "origin", f"{commit}:{ref}"], check=False)
        if sha256(fetch_snapshot(expected, identifier)).hexdigest() != identifier:
            cli.error("远端备份校验失败")
        print(identifier)
        return
    if not re.fullmatch(r"[0-9a-f]{64}", args.id):
        cli.error("需要完整的备份编号")
    raw = fetch_snapshot(expected, args.id)
    if sha256(raw).hexdigest() != args.id:
        cli.error("备份校验失败")
    args.destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=args.destination.parent) as recovered:
        recovered.write(raw)
        recovered.flush()
        os.fsync(recovered.fileno())
        os.link(recovered.name, args.destination)
    print("OK")


if __name__ == "__main__":
    try:
        main()
    except (OSError, subprocess.CalledProcessError) as error:
        raise SystemExit(str(error))
