#!/usr/bin/env python3
"""tests/test_process_group_kill.py — criterion #62：超时硬化（进程组 kill）。

背景：`subprocess.run(timeout=N)` 只杀直接子进程；`opencode run` 是 CLI 壳 +
node 进程树，超时后孤儿会**继续调用模型烧额度**（W2-T14 full_forced 13/13
超时实锤：900s 后进程树残留）。这里对有孩挂起命令做可执行验证：
  1. 超时返回（不挂死）；
  2. 墙钟有界（timeout + 宽限）；
  3. 无孤儿进程存活（pgrep 查子命令特征串）。
"""
import os
import pathlib
import subprocess
import sys
import tempfile
import time
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import eval_run  # noqa: E402  (helper 从这里来)


@unittest.skipIf(os.name == "nt", "POSIX process-group semantics (sh/pgrep/setsid); "
                                   "Windows uses taskkill /T instead")
class ProcessGroupKillTest(unittest.TestCase):
    def test_timeout_kills_child_process_group(self):
        marker = "vw-pgkill-marker-8642"
        # 外层 sh 的 argv 携带 marker；后台子壳（fork 继承同一 argv）与孙进程
        # `sleep 60` 同进程组。若 kill 只命中直接子进程（subprocess.run 的旧行为），
        # 子壳必然残留 → pgrep 必命中 → 测试如实 FAIL（不会假绿）
        cmd = ["sh", "-c", "( sleep 60 & wait; : %s ) & wait" % marker]
        tmp = pathlib.Path(tempfile.mkdtemp(prefix="vw-pg-"))
        t0 = time.time()
        with self.assertRaises(eval_run.ProcessGroupTimeout):
            eval_run.run_process_group(cmd, cwd=str(tmp), env={}, timeout=2)
        elapsed = time.time() - t0
        self.assertLess(elapsed, 8, "timeout path must return quickly, took %.1fs" % elapsed)

        # 孤儿检查：给内核一点回收时间
        time.sleep(0.3)
        r = subprocess.run(["pgrep", "-f", marker], capture_output=True)
        self.assertEqual(r.returncode, 1,
                         "orphan(s) survived the timeout kill:\n" + r.stdout.decode(errors="replace"))

    def test_in_time_child_succeeds(self):
        cmd = ["sh", "-c", "echo done-mark-77"]
        out = eval_run.run_process_group(cmd, cwd="/", env={}, timeout=10)
        self.assertIn("done-mark-77", out.stdout)
        self.assertEqual(out.returncode, 0)


if __name__ == "__main__":
    unittest.main()
