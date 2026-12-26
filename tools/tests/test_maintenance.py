"""Exercise repository maintenance on isolated repositories."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]


class Maintenance(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.run_command("git", "init", "-q", "-b", "work")

    def run_command(self, *command, ok=True):
        env = dict(os.environ, GIT_AUTHOR_NAME="Test", GIT_AUTHOR_EMAIL="test@example.org",
                   GIT_COMMITTER_NAME="Test", GIT_COMMITTER_EMAIL="test@example.org")
        result = subprocess.run(command, cwd=self.root, env=env, capture_output=True, text=True)
        self.assertEqual(result.returncode == 0, ok, result.stdout + result.stderr)
        return result

    def put(self, name, content):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content.encode() if isinstance(content, str) else content)
        return path

    def sync(self, ok=True):
        self.run_command("node", str(ROOT / "tools/sync-skills.mjs"), "--root", str(self.root), ok=ok)

    def test_skill_merge_conflict_delete_and_recreate(self):
        master = self.put("skill/example.md", "first\n\nmiddle\n\nlast\n")
        self.sync()
        agent = self.root / ".agents/skills/example.md"
        master.write_text("first edited\n\nmiddle\n\nlast\n")
        agent.write_text("first\n\nmiddle\n\nlast edited\n")
        self.sync()
        self.assertEqual(master.read_text(), "first edited\n\nmiddle\n\nlast edited\n")
        self.assertEqual(master.read_bytes(), agent.read_bytes())
        master.write_text("one\n")
        agent.write_text("two\n")
        self.sync(ok=False)
        self.assertEqual((master.read_text(), agent.read_text()), ("one\n", "two\n"))
        self.assertEqual(len(list((self.root / ".git/skill-sync").glob("conflicts-*.json"))), 1)
        agent.write_text("one\n")
        self.sync()
        agent.unlink()
        self.sync()
        self.assertEqual(agent.read_text(), "one\n")
        master.unlink()
        self.sync()
        self.assertFalse(agent.exists())
        master.write_text("restored\n")
        self.sync()
        self.assertEqual(agent.read_text(), "restored\n")

    def test_badcase_archive_and_rename(self):
        tools = self.root / "tools"
        tools.mkdir()
        shutil.copyfile(ROOT / "tools/maintain.py", tools / "maintain.py")
        for folder in ("", "文本/", "图片/", "音频/", "视频/"):
            self.put(f"04_bad_case/{folder}00_索引.md", "# 目录\n")
        self.put("guide.md", "[old.md](old.md#intro)\n")
        self.put("old.md", "# Intro\n")
        self.run_command("git", "add", ".")
        self.run_command("git", "commit", "-qm", "baseline")
        self.run_command("git", "mv", "old.md", "new name.md")
        self.run_command("python3", "tools/maintain.py", "check", "--base", "HEAD")
        self.assertEqual((self.root / "guide.md").read_text(), "[old.md](new%20name.md#intro)\n")
        raw = b"# Draft\r\n[original](missing.md)\r\n"
        self.put("draft.md", raw)
        self.put("notes.txt", "记录作者原话\n")
        args = ("python3", "tools/maintain.py", "archive", "文本", "人物", "推断", "试稿",
                "draft.md", "notes.txt")
        # Simulate a crash immediately after the bytes were stored.
        from hashlib import sha256
        self.put(f"04_bad_case/文本/人物/原稿/{sha256(raw).hexdigest()}.md", raw)
        identifier = self.run_command(*args).stdout
        self.assertEqual(self.run_command(*args).stdout, identifier)
        saved = list(self.root.glob("04_bad_case/文本/人物/原稿/*.md"))
        self.assertEqual([path.read_bytes() for path in saved], [raw])
        self.run_command("git", "add", "04_bad_case", "guide.md")
        self.run_command("python3", "tools/maintain.py", "check")
        self.put("new name.md", "# New heading\n")
        broken = self.run_command("python3", "tools/maintain.py", "check", ok=False)
        self.assertIn("#intro", broken.stderr)


if __name__ == "__main__":
    unittest.main()
