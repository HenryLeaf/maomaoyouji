#!/usr/bin/env python3
"""四会话、两版两题的本地盲读工具。无网络依赖。"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import secrets
import sys

GUIDE = """请在独立新会话里完整阅读 material.md，按 question.md 作答。
只使用本次提供的文件，不调取其他会话、仓库或外部资料。资料里的启动、联网、写回、交付脚本本次不执行。
如有文件缺失、截断或无法读完，请先告知主持人，暂停写作。
第一次交付只交首稿正文，不附身份、版本、收稿号或创作说明。
主持人确认收妥后，另交一份说明，写明平台、实际可知的模型版本、阅读情况、是否压缩或补读、是否接触过题目或其他稿件。不确定的写未知。请勿重写首稿。
""".encode()
RNG = secrets.SystemRandom()


def check(ok, msg):
    if not ok:
        raise ValueError(msg)


def markdown(path):
    check(path.suffix.lower() == ".md", "输入须为 .md 文件")
    data = path.read_bytes()
    check(data.decode("utf-8-sig").strip() and b"\x00" not in data, "文件为空或含空字符")
    return data


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(path, data):
    with path.open("xb") as f:  # 即使重复执行也不能截断旧稿
        f.write(data)


def lock(path, data):
    side = path.with_suffix(".sha256")
    check(not path.exists() and not side.exists(), f"已锁定或残缺，拒绝覆盖 {path}")
    save(path, data)
    save(side, sha(data).encode())
    print(path.name, sha(data))


def read_locked(path):
    data = path.read_bytes()
    check(sha(data) == path.with_suffix(".sha256").read_text("ascii"), f"内容变化 {path}")
    return data


def freeze(path, obj):
    lock(path, json.dumps(obj, sort_keys=True, indent=2).encode())


def check_folder(directory, hashes):
    check({p.name for p in directory.iterdir()} == hashes.keys(), f"目录内容变化 {directory}")
    for name, digest in hashes.items():
        f = directory / name
        check(not f.is_symlink() and sha(f.read_bytes()) == digest, f"内容变化 {f}")


def init(run, packs, tasks):
    versions = dict(zip("AB", map(markdown, packs)))
    questions = dict(zip("12", map(markdown, tasks)))
    check(versions["A"] != versions["B"], "两份材料完全相同，不能比较版本")
    run.mkdir(mode=0o700)
    private = run / "private"
    private.mkdir(mode=0o700)
    (run / "send").mkdir()
    pairs = [(v, q) for v in versions for q in questions]
    RNG.shuffle(pairs)
    slots = {}
    for v, q in pairs:
        key = secrets.token_hex(4)
        folder = run / "send" / key
        folder.mkdir()
        (private / key).mkdir()
        files = {"README.md": GUIDE, "material.md": versions[v], "question.md": questions[q]}
        for name, data in files.items():
            save(folder / name, data)
        slots[key] = dict(version=v, question=q, hashes={n: sha(d) for n, d in files.items()})
    freeze(private / "plan.json", dict(schema=1, tool=sha(Path(__file__).read_bytes()), slots=slots))
    print("收稿号", *sorted(slots))


def verified(run):
    plan = json.loads(read_locked(run / "private" / "plan.json"))
    check(plan["schema"] == 1 and plan["tool"] == sha(Path(__file__).read_bytes()), "工具版本变化")
    slots = plan["slots"]
    check(len(slots) == 4, "应有四个会话")
    for key, item in slots.items():
        check_folder(run / "send" / key, item["hashes"])
    return slots


def seal(run, key, kind, source):
    slots = verified(run)
    check(key in slots, "收稿号不存在")
    folder = run / "private" / key
    if kind == "note":
        draft = read_locked(folder / "draft.md")
    data = markdown(source)
    if kind == "note":
        check(data != draft, "说明与首稿完全相同")
    lock(folder / (kind + ".md"), data)


def manuscripts(private, slots):
    drafts = {}
    for key in slots:
        drafts[key] = read_locked(private / key / "draft.md")
        read_locked(private / key / "note.md")
    return drafts


def export(run):
    private = run / "private"
    drafts = manuscripts(private, verified(run))
    keys = list(drafts)
    RNG.shuffle(keys)
    mapping = {f"{i:02d}.md": key for i, key in enumerate(keys, 1)}
    out = run / "read"
    check(not out.exists(), "已有盲读目录")
    freeze(private / "order.json", mapping)
    out.mkdir()
    for name, key in mapping.items():
        save(out / name, drafts[key])
    print("只把 read 内四份正文交给盲读者。")


def reveal(run, read_all):
    check(read_all, "须在读完四篇并记录判断后显式传入 --read-all")
    private = run / "private"
    slots = verified(run)
    drafts = manuscripts(private, slots)
    order = json.loads(read_locked(private / "order.json"))
    check(len(order) == 4 and set(order.values()) == slots.keys(), "映射异常")
    check_folder(run / "read", {name: sha(drafts[k]) for name, k in order.items()})
    rows = ["| 盲读稿 | 材料 | 题目 | 收稿号 |", "|---|---|---|---|"]
    for name, k in order.items():
        item = slots[k]
        rows.append(f"| {name} | {item['version']} | {item['question']} | {k} |")
    lock(private / "reveal.md", ("\n".join(rows) + "\n").encode())
    print("请主持人查看 private/reveal.md。")


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="cmd", required=True)
    for name in ("init", "seal", "export", "reveal"):
        p = commands.add_parser(name)
        p.add_argument("run", type=Path)
        if name == "init":
            p.add_argument("packs", type=Path, nargs=2, metavar="PACK")
            p.add_argument("tasks", type=Path, nargs=2, metavar="TASK")
        if name == "seal":
            p.add_argument("key")
            p.add_argument("kind", choices=("draft", "note"))
            p.add_argument("source", type=Path)
        if name == "reveal":
            p.add_argument("--read-all", action="store_true")
    args = vars(parser.parse_args())
    command = args.pop("cmd")
    try:
        {"init": init, "seal": seal, "export": export, "reveal": reveal}[command](**args)
    except (OSError, ValueError, KeyError) as e:
        sys.exit(f"未完成，保留现有文件。{e}")


if __name__ == "__main__":
    main()
