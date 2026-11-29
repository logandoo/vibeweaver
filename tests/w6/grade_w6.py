#!/usr/bin/env python3
"""wave6 batch grader — grade every finished run for the four w6 arms.

Usage: python3 tests/w6/grade_w6.py
Grades polyglot runs with grade_polyglot.py and swebench runs with
grade_swebench.py; skips runs that have not finished. Idempotent.
"""
import json
import subprocess
import sys
from pathlib import Path

EVAL = Path("/Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/vibeweaver-eval")
WS = EVAL / "workspace" / "iteration-1"
TASKS = WS / "tasks"
RUNS = WS / "runs"
GRADED = WS / "graded"
ARMS = ["w6q_before_forced", "w6q_after_forced", "w6d_before_forced", "w6d_after_forced",
        "w6q_noskill", "w6d_noskill",
        "w6q_placebo_forced", "w6d_placebo_forced",
        "w6q_mini1_forced", "w6q_mini2_forced", "w6q_mini2t_forced",
        "w6q_mini2f_forced", "w6q_slimf_forced",
        "w6q_mini2g_forced", "w6q_slimg_forced", "w6q_mini2i_forced",
        "w7d_before_forced", "w7d_after_forced", "w7q_before_forced", "w7q_after_forced"]

def main():
    graded = 0
    for task_dir in sorted(TASKS.iterdir()):
        tj = task_dir / "task.json"
        if not tj.exists():
            continue
        meta = json.loads(tj.read_text())
        bench = meta["benchmark"]
        if bench not in ("polyglot", "swebench_lite"):
            continue
        for arm in ARMS:
            run_dir = RUNS / f"{task_dir.name}__{arm}"
            result_json = RUNS / f"result_{task_dir.name}__{arm}.json"
            if not (run_dir / "run.log").exists() or not result_json.exists():
                continue
            out = GRADED / f"grade_{task_dir.name}__{arm}.json"
            if out.exists():
                continue
            if bench == "polyglot":
                cmd = [sys.executable, str(EVAL / "harness/grade_polyglot.py"),
                       str(task_dir), str(run_dir), str(out)]
            else:
                cmd = [sys.executable, str(EVAL / "harness/grade_swebench.py"),
                       task_dir.name, arm]
            r = subprocess.run(cmd, capture_output=True, text=True, cwd=str(EVAL))
            print(f"[{arm}] {task_dir.name}: rc={r.returncode} {r.stdout.strip()[:120]}")
            if r.returncode == 0:
                graded += 1
    print(f"graded {graded} new run(s)")

if __name__ == "__main__":
    main()
