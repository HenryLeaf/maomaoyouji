"""仅使用临时占位字节，测试完成自动清理。"""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

HERE = Path(__file__).resolve().parent


class Workflow(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(dir=HERE)
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name)
        self.run_dir = self.base / "run"
        self.priv = self.run_dir / "private"
        self.inputs = []
        for token in ("A", "B", "1", "2"):
            path = self.base / ("hidden-" + token + ".md")
            path.write_bytes(token.encode())
            self.inputs.append(path)
        self.call("init", *self.inputs)
        self.slots = json.loads((self.priv / "plan.json").read_bytes())["slots"]

    def call(self, mode, *args, fail=False):
        reply = subprocess.run([sys.executable, "-B", HERE / "blind.py", mode, self.run_dir, *args],
                               capture_output=True)
        self.assertEqual(bool(reply.returncode), fail, reply.stderr)
        return reply.stdout

    def test_workflow(self):
        self.call("init", *self.inputs, fail=True)
        seen = set()
        file = self.base / "copy.md"
        drafts = {}
        for key in self.slots:
            folder = self.run_dir / "send" / key
            self.assertEqual({p.name for p in folder.iterdir()}, {"README.md", "material.md", "question.md"})
            seen.add(((folder / "material.md").read_bytes(), (folder / "question.md").read_bytes()))
            drafts[key] = ("D-" + key + "\r\n").encode()
            file.write_bytes(drafts[key])
            self.call("seal", key, "note", file, fail=True)
            self.call("seal", key, "draft", file)
            file.write_bytes(b"N")
            self.call("seal", key, "draft", file, fail=True)
            self.call("seal", key, "note", file)
            self.call("seal", key, "note", file, fail=True)
        self.assertEqual(seen, {(a, b) for a in [b"A", b"B"] for b in [b"1", b"2"]})
        self.call("reveal", "--read-all", fail=True)
        self.call("export")
        self.call("export", fail=True)
        self.call("reveal", fail=True)
        self.assertFalse((self.priv / "reveal.md").exists())
        order = json.loads((self.priv / "order.json").read_bytes())
        self.assertEqual(set(order.values()), self.slots.keys())
        read_dir = self.run_dir / "read"
        self.assertEqual({p.name for p in read_dir.iterdir()}, {"01.md","02.md","03.md","04.md"})
        for name, key in order.items():
            self.assertEqual((read_dir / name).read_bytes(), drafts[key])
        changed = read_dir / "01.md"
        data = changed.read_bytes()
        changed.write_bytes(b"?")
        self.call("reveal", "--read-all", fail=True)
        changed.write_bytes(data)
        self.call("reveal", "--read-all")
        self.call("reveal", "--read-all", fail=True)
        self.assertTrue((self.priv / "reveal.md").exists())

    def test_missing_and_changed(self):
        key = next(iter(self.slots))
        self.call("export", fail=True)
        self.assertFalse((self.run_dir / "read").exists())
        self.call("seal", "missing", "draft", self.inputs[0], fail=True)
        path = self.run_dir / "send" / key / "material.md"
        original = path.read_bytes()
        path.write_bytes(b"?")
        self.call("seal", key, "draft", self.inputs[0], fail=True)
        path.write_bytes(original)
        self.call("seal", key, "draft", self.inputs[0])
        (self.priv / key / "draft.md").write_bytes(b"?")
        self.call("seal", key, "note", self.inputs[1], fail=True)


if __name__ == "__main__":
    unittest.main()
