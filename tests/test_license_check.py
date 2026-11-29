#!/usr/bin/env python3
"""tests/test_license_check.py — P3-19 license hygiene checker."""
import pathlib
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
TOOL = ROOT / "scripts" / "license_check.py"


class LicenseCheckTest(unittest.TestCase):
    def run_tool(self, root):
        r = subprocess.run([sys.executable, str(TOOL), "--root", str(root), "--json"],
                           capture_output=True, text=True, timeout=60)
        return r.returncode, r.stdout

    def make_root(self, license_text=None, notice=True, payload=""):
        tmp = pathlib.Path(tempfile.mkdtemp(prefix="lic-"))
        self.addCleanup(shutil.rmtree, tmp, True)
        if license_text is not None:
            (tmp / "LICENSE").write_text(license_text, encoding="utf-8")
        if notice:
            (tmp / "NOTICE").write_text("third-party attributions\n", encoding="utf-8")
        (tmp / "SKILL.md").write_text(payload or "# skill\n", encoding="utf-8")
        return tmp

    def test_missing_license_fails_closed(self):
        rc, out = self.run_tool(self.make_root(license_text=None))
        self.assertEqual(rc, 1)
        self.assertIn("LICENSE missing or empty", out)

    def test_valid_license_passes(self):
        root = self.make_root("MIT License\n\nCopyright (c) 2026 the authors\n")
        rc, out = self.run_tool(root)
        self.assertEqual(rc, 0, out)
        self.assertNotIn("FAIL", out)

    def test_embedded_third_party_header_fails(self):
        root = self.make_root("MIT License\n", payload="# s\n\nMIT License — Copyright (c) Someone\n")
        rc, out = self.run_tool(root)
        self.assertEqual(rc, 1)
        self.assertIn("embedded third-party header", out)

    def test_empty_license_rejected(self):
        root = self.make_root("")
        rc, _ = self.run_tool(root)
        self.assertEqual(rc, 1)

    def test_missing_notice_is_warn_not_fail(self):
        root = self.make_root("MIT License\n\nCopyright (c) 2026\n", notice=False)
        rc, out = self.run_tool(root)
        self.assertEqual(rc, 0, out)
        self.assertIn("NOTICE missing", out)

    def test_repo_root_license_hygiene(self):
        """criterion #59：checker 必须以 exit 0 面对真实 repo 根（fail-closed，
        且不得因 checker 自身的检测标记串而自指误报）。"""
        rc, out = self.run_tool(ROOT)
        self.assertEqual(rc, 0, out)
        self.assertNotIn("FAIL", out)


if __name__ == "__main__":
    unittest.main()
