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
        self.assertIn("南国辖十九州", WORLD)
        self.assertIn("十八州已定名，余下一州留空待定", QUICK)
        reserved = WORLD.count("余下一州的州名、州府和辖地留待作者确定")
        self.assertEqual(reserved, 1)
        self.assertEqual(len(states) + reserved, 19)
        self.assertEqual(len(set(states)), len(states))
        self.assertNotIn("雪姑州", states)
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
        self.assertNotIn("雪姑州", rest)
        self.assertIn("云山州、长夏州", (REF / "地理方位表.md").read_text(encoding="utf-8"))

    def test_maodong_cities(self):
        books = ROOT / "01_世界"
        travel = (books / "十九州行旅核对.md").read_text(encoding="utf-8")
        rows = re.findall(r"^\| (\S+州) · (\S+) \|", travel, re.M)
        self.assertEqual({state for state, _ in rows}, set(re.findall(r"^### (\S+州)$", WORLD, re.M)))
        for city in ("猫冬城", "白岭城"):
            self.assertEqual([state for state, place in rows if place == city], ["猫冬州"])
        north = WORLD.split("### 猫冬州\n", 1)[1].split("\n### ", 1)[0]
        self.assertIn("州府猫冬城", north)
        self.assertIn("#### 白岭城", north)
        self.assertNotIn("州府白岭城", WORLD)

    def test_scope(self):
        entry = (MM / "SKILL.md").read_text(encoding="utf-8")
        for rule in ("禁止编造自然机制", "安全性不明就不用", "拟人化不豁免"):
            self.assertIn(rule, entry)
        for leaf in ("声线演示.md", "声线卡与交接.md", "教训日志.md"):
            self.assertNotIn(leaf, entry)
        story = (REF / "guide/新故事.md").read_text(encoding="utf-8")
        self.assertIn("不佩剑", story)
        self.assertIn("表现层候选", story)
