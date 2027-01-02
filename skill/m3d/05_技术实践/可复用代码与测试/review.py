"""核对三卷原表和成品身份，只读，无自动打分。"""
import argparse
from hashlib import sha256
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
RUBRIC = ROOT / "06_三只猫猫试住" / "独立评分表.md"
ROLES = ("mm", "mm-dashi", "mm-voice")


def table(text):
    rows = [s.strip()[1:-1].split("|") for s in text.splitlines()
            if s.strip().startswith("|") and s.strip().endswith("|")]
    return [[c.strip() for c in row] for row in rows]


def read(path, role, digest):
    text = path.read_text(encoding="utf-8")
    lines = text.splitlines()
    if len(lines) < 3 or not lines[0].startswith(f"# {role} · ") or lines[1].strip() != "构建 " + digest:
        raise ValueError(f"{role} 署名或构建不符")
    if re.fullmatch(r"R[0-9]+", path.parent.name) and lines[0] != f"# {role} · {path.parent.name}":
        raise ValueError(f"{role} 所署轮次与档案目录不符")
    expected = table(RUBRIC.read_text(encoding="utf-8"))
    got = table(text)
    if len(got) != 17 or got[:2] != expected[:2] or [r[0] for r in got] != [r[0] for r in expected]:
        raise ValueError(f"{role} 表头、项目或次序不符")
    first_table = next(i for i, line in enumerate(lines) if line.strip().startswith("|"))
    if not any(s.strip() and not s.strip().startswith(("#", "|")) for s in lines[2:first_table]):
        raise ValueError(f"{role} 缺日记")
    scores = {}
    for row in got[2:]:
        if len(row) != 4 or not all(row) or not re.fullmatch(r"(?:[0-9]|10|待验)", row[1]):
            raise ValueError(f"{role} 检查 {row[0]} 的分数和理由")
        scores[row[0]] = row[1]
    return scores


def load_round(build, folder):
    digest = sha256(build.read_bytes()).hexdigest()
    return digest, [read(folder / (role + ".md"), role, digest) for role in ROLES]


def changes(previous, current):
    for role, before, after in zip(ROLES, previous, current):
        for item, old in before.items():
            new = after[item]
            if old == new:
                continue
            if "待验" in (old, new):
                kind = "补证" if old == "待验" else "待验"
            else:
                kind = "回落" if int(new) < int(old) else "提高"
            yield f"{kind} {role} {item} {old} → {new}"


def meets(score, minimum):
    return score != "待验" and int(score) >= minimum


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("build", type=Path)
    parser.add_argument("round", type=Path)
    parser.add_argument("--previous", type=Path, nargs=2, metavar=("旧地图", "旧卷目录"),
                        help="分别核对两轮构建和原卷，逐人列出变化")
    parser.add_argument("--minimum", type=int, choices=range(1, 11), default=10,
                        help="逐格下限，默认十分。待验始终列为缺口")
    args = parser.parse_args()
    try:
        digest, sheets = load_round(args.build, args.round)
        if args.previous:
            old_hash, previous = load_round(*args.previous)
            print("对照构建", old_hash)
            print(*changes(previous, sheets), sep=chr(10))
    except (ValueError, OSError) as exc:
        parser.error(str(exc))
    print(digest, *ROLES)
    gaps = 0
    for item in sheets[0]:
        scores = [s[item] for s in sheets]
        print(item, *scores)
        gaps += sum(not meets(x, args.minimum) for x in scores)
    label = "未满" if args.minimum == 10 else f"低于 {args.minimum} 分"
    print(f"{label}或待验 {gaps}/45")
    return int(bool(gaps))


if __name__ == "__main__":
    raise SystemExit(main())
