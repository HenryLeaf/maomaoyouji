"""离线检查 mm 的任务入口与世界书之间易漂移的事实。"""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MM = ROOT / "skill/mm"
REF = MM / "references"
WORLD = (ROOT / "01_世界/《猫猫游记》世界书.md").read_text(encoding="utf-8")
QUICK = (REF / "世界速查.md").read_text(encoding="utf-8")


class WritingSkill(unittest.TestCase):
    def test_routes(self):
        todo = [MM / "SKILL.md"]
        seen = set()
        while todo:
            path = todo.pop()
            if path in seen:
                continue
            seen.add(path)
            body = path.read_text(encoding="utf-8")
            self.assertEqual(body.count("```") % 2, 0, path)
            for href in re.findall(r"\]\(([^)]+)\)", body):
                if "://" in href:
                    continue
                target = (path.parent / href.split("#")[0]).resolve()
                self.assertTrue(target.exists(), target)
                if MM in target.parents and target.suffix == ".md":
                    todo.append(target)
        self.assertEqual(seen, set(MM.rglob("*.md")))

    def test_calendar(self):
        names = re.search(r"十二月为一年，按序叫(.*?)。", WORLD).group(1).split("、")
        rows = re.findall(r"^\| \S+月 \| (\S+) \|", QUICK, re.M)
        self.assertEqual(len(names), 12)
        self.assertEqual(rows, names)
        self.assertIn("闰月称多睡月", QUICK)
        self.assertIn("闰月叫“多睡月”", WORLD)

    def test_provinces(self):
        def provinces(text):
            return re.findall(r"^### (\S+州)$", text, re.M)

        river, elsewhere = WORLD.split("## 其余诸州\n")
        along, others = provinces(river), provinces(elsewhere)
        states = along + others
        self.assertEqual(len(states), 19)
        self.assertEqual(len(set(states)), 19)
        self.assertEqual(along, ["云山州", "长夏州", "合水州", "未晞州", "扑蝶州", "蝉州"])
        self.assertIn("呼噜州", others)
        self.assertIn("含烟州", others)
        self.assertNotIn("烟州", states)
        books = ROOT / "01_世界"
        self.assertEqual(provinces((books / "风物志·顺水六州.md").read_text(encoding="utf-8")), along)
        self.assertEqual(provinces((books / "《猫猫游记》风物志.md").read_text(encoding="utf-8")), others)
        route = next(line for line in QUICK.splitlines() if "**顺水六州**" in line)
        rest = next(line for line in QUICK.splitlines() if "**其余诸州**" in line)
        self.assertEqual([s for s in states if s in route], along)
        self.assertEqual([s for s in states if s in rest], others)
        self.assertIn("云山州、长夏州", (REF / "地理方位表.md").read_text(encoding="utf-8"))

    def test_scope(self):
        entry = (MM / "SKILL.md").read_text(encoding="utf-8")
        for rule in ("禁止编造自然机制", "安全性不明就不用", "拟人化不豁免"):
            self.assertIn(rule, entry)
        for leaf in ("声线演示.md", "声线卡与交接.md", "教训日志.md"):
            self.assertNotIn(leaf, entry)
        story = (REF / "guide/新故事.md").read_text(encoding="utf-8")
        self.assertIn("不佩剑", story)
        self.assertIn("表现层候选", story)
