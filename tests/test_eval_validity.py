#!/usr/bin/env python3
"""W2 Task 12/12.5/13 — lab, power, prereg, honest not-run status."""
import hashlib
import json
import pathlib
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]


class EvalValidityTest(unittest.TestCase):
    def test_power_mde(self):
        r = subprocess.run([sys.executable, str(ROOT / "scripts" / "eval_power.py"), "--n", "16", "--seeds", "3", "--json"],
                           capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        d = json.loads(r.stdout)
        self.assertAlmostEqual(d["mde"], 0.286, places=3)
        self.assertEqual(d["n"], 16)

    def test_prereg_hash(self):
        doc = (ROOT / "docs" / "EVAL_G3_PREREG.md").read_bytes()
        want = (ROOT / "tests" / "eval" / "g3" / "prereg.sha256").read_text().split()[0]
        self.assertEqual(hashlib.sha256(doc).hexdigest(), want)

    def test_summary_honest_status(self):
        """诚实性不变量（原 test_summary_is_not_run 的意图：summary 不得伪造结果）。

        pilot 已实际执行（58/96，prereg 预算停止规则 → status=incomplete），
        断言从「必须是 not_run 占位」重锚为「status 诚实 + 非 not_run 必有实际运行」：
          - status ∈ {not_run, complete, incomplete}（不接受自造状态）
          - not_run 保留占位形状（n/seeds 为 None）
          - complete/incomplete 必须 observed_runs ≥ 1 且声明 indeterminate 单列
          - incomplete 必须 observed < planned（不得用超时任务凑成 complete）
        """
        d = json.loads((ROOT / "tests" / "eval" / "g3" / "summary.json")
                       .read_text(encoding="utf-8"))
        self.assertIn(d["status"], ("not_run", "complete", "incomplete"))
        if d["status"] == "not_run":
            self.assertIsNone(d.get("n"))
            self.assertIsNone(d.get("seeds"))
        else:
            self.assertGreaterEqual(d.get("observed_runs") or 0, 1)
            self.assertTrue(d.get("indeterminate_excluded_from_pass"))
            if d["status"] == "incomplete":
                self.assertLess(d.get("observed_runs") or 0, d.get("planned_runs") or 0)

    def test_mock_smoke_and_report(self):
        tmp = pathlib.Path(tempfile.mkdtemp(prefix="vw-eval-test-"))
        out = tmp / "run"
        r = subprocess.run([sys.executable, str(ROOT / "scripts" / "eval_run.py"), "--scenario", "smoke",
                            "--agent", "mock", "--out", str(out)], capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertEqual(json.loads((out / "verdict.json").read_text())["verdict"], "pass")
        rep = subprocess.run([sys.executable, str(ROOT / "scripts" / "eval_report.py"),
                              "--runs", str(tmp), "--out", str(tmp / "summary.json")],
                             capture_output=True, text=True)
        self.assertEqual(rep.returncode, 0, rep.stderr)
        s = json.loads((tmp / "summary.json").read_text())
        self.assertEqual(s["n"], 1)
        self.assertEqual(s["pass_rate"], 1.0)
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    unittest.main()
