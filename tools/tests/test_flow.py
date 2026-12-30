"""Cross-file production and research checks, without mutating the repository."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
import flow


class Production(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(tmp.name)
        self.files = set()
        self.board = self.put(str(flow.BOARD))
        self.deps = self.put(str(flow.DEPS))
        self.a = self.put("02_作品/风物志/第一集/山 路(一).md", "旧")
        self.b = self.put("05_寻道/实践/出山/声.md", "纸稿")
        self.world = self.put("01_世界/角色/猫.md", "原设")
        self.entry("A", self.a)
        self.entry("B", self.b)

    def test_only_travel_is_active(self):
        self.a.write_text("三更把一尺剑放进背篓。")
        with self.assertRaisesRegex(ValueError, "风物志红线"):
            flow.inventory(self.files)
        with self.assertRaisesRegex(ValueError, "只在风物志"):
            flow.check_story(Path("02_作品/其他/第一集.md"), "候选")
        flow.check_story(Path("02_作品/旧稿对照/第一集.md"), "封存")

    def put(self, name, body=""):
        p = Path(name)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(body)
        self.files.add(p)
        return p

    def entry(self, key, p, state="试作", proof="待核"):
        with self.board.open("a") as f:
            f.write(f"| {key} | {state} | {flow.ref(p)} | {proof} | 待实听 |\n")

    def bind(self, key, p, state="跟踪"):
        with self.deps.open("a") as f:
            f.write(f"| {key} | {flow.ref(p)} | {flow.fingerprint(p)} | {state} | 声音 |\n")

    def test_version_chain(self):
        self.bind("B", self.a)
        self.bind("A", self.world)
        self.assertFalse(flow.audit(self.files)[1])
        self.world.write_text("新设")
        with self.assertRaisesRegex(ValueError, "上游已变"):
            flow.audit(self.files)
        rows = self.deps.read_text().splitlines(keepends=True)
        self.deps.write_text(rows[0] + rows[1].replace("跟踪", "待核"))
        self.assertEqual(flow.audit(self.files)[1], {"A", "B"})

    def test_missing_and_duplicate(self):
        new = self.put("02_作品/风物志/试稿.md")
        with self.assertRaisesRegex(ValueError, "缺归属"):
            flow.audit(self.files)
        self.entry("C", new)
        self.entry("D", new)
        with self.assertRaisesRegex(ValueError, "重复归属"):
            flow.audit(self.files)

    def test_approval_and_lock(self):
        self.board.write_text("")
        self.entry("A", self.a, "选入")
        self.entry("B", self.b)
        with self.assertRaisesRegex(ValueError, "作者依据"):
            flow.audit(self.files)
        proof = self.put("00_导航/创作对谈_样本.md")
        self.board.write_text(self.board.read_text().replace("待核", flow.ref(proof), 1))
        with self.assertRaisesRegex(ValueError, "缺留版"):
            flow.audit(self.files)
        self.bind("A", self.a, "留版")
        flow.audit(self.files)
        self.a.write_text("被改")
        with self.assertRaisesRegex(ValueError, "留版不符"):
            flow.audit(self.files)

    def test_cycle(self):
        self.bind("B", self.a)
        self.bind("A", self.b)
        with self.assertRaisesRegex(ValueError, "循环"):
            flow.audit(self.files)

    def test_real_inventory(self):
        self.assertTrue((ROOT / flow.NAV / "创作SOP.md").is_file())
        subprocess.run([sys.executable, str(ROOT / "tools/flow.py"), "check"], cwd=ROOT,
                       check=True, stdout=subprocess.PIPE)
