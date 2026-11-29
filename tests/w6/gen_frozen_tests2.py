#!/usr/bin/env python3
"""Generate module-level I/O tests with a qualify-and-freeze pipeline.

Protocol (per user's testing philosophy + ExecCritic's "qualify and freeze"):
  STEP 1 list the public interface from the starter
  STEP 2 explicit input -> expected output per interface item, spec examples verbatim
  STEP 3 never invent an invisible interface; use canonical conventions for known
         exercise families (stated in a comment) or skip with a TODO
  STEP 4 output the pytest file only

Qualification (deterministic, before freezing):
  - the suite MUST fail on the starter stub
  - the suite MUST pass on the known-correct solution (C-arm full-marks solution)
  - on failure: regenerate with the validation error as feedback (max 2 retries)

Output: tests/w6/frozen_tests2/<task>/*_test.py (+ VALIDATION.json)
"""
import json
import os
import pathlib
import re
import shutil
import subprocess
import tempfile
import urllib.request

EVAL = pathlib.Path("/Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/vibeweaver-eval")
TASKS = EVAL / "workspace/iteration-1/tasks"
RUNS = EVAL / "workspace/iteration-1/runs"
OUT = pathlib.Path("/Users/logan/Documents/DEV/SKILLS/vibeweaver/tests/w6/frozen_tests2")
TARGETS = {
    "polyglot_grade_school": ("grade_school", "grade_school.py", "w6q_mini2t_forced"),
    "polyglot_list_ops": ("list_ops", "list_ops.py", "w6q_mini2t_forced"),
    "polyglot_phone_number": ("phone_number", "phone_number.py", "w6q_mini2t_forced"),
    "polyglot_transpose": ("transpose", "transpose.py", "w6q_mini2t_forced"),
}
KEY = json.load(open(os.path.expanduser("~/.local/share/opencode/auth.json")))["deepseek"]["key"]

PROTOCOL = """You are writing module-level unit tests for ONE Python module.

STEP 1 — From the starter file, list the module's public interface: every
function/class and its parameters. One line each (write this list as comments
at the top of the test file).
STEP 2 — For each interface item, write tests as explicit input -> expected
output pairs. Simplest case first, then boundaries (empty, single, maximum),
then error cases. Use the specification's examples verbatim as expected values.
STEP 3 — If the specification requires behavior whose interface is NOT visible
in the starter, do NOT invent an interface. Use the canonical interface
conventions of this exercise family (state the convention in a comment). If no
convention is known, skip that behavior with a TODO comment.
STEP 4 — Output the complete pytest file only. No prose, no code fences.

SPECIFICATION:
{spec}

STARTER FILE ({starter_name}):
{starter}
"""

FEEDBACK = """
A previous version of this test file was WRONG. It failed on a known-correct
implementation. Failing test(s) and the error:
{err}
Fix the test expectations (do not weaken the suite; the implementation is
correct). Output the complete corrected file only.
"""


def call(prompt: str) -> str:
    body = {"model": "deepseek-v4-flash",
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0, "max_tokens": 32000}
    req = urllib.request.Request(
        "https://api.deepseek.com/chat/completions",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {KEY}"})
    with urllib.request.urlopen(req, timeout=300) as r:
        d = json.loads(r.read())
    ch = d["choices"][0]
    return ch["message"].get("content") or ""


def clean(code: str) -> str:
    return re.sub(r"^```(?:python)?\s*|\s*```$", "", code.strip())


def run_suite(solution_src: pathlib.Path, test_file: pathlib.Path) -> tuple[bool, str]:
    with tempfile.TemporaryDirectory() as td:
        td = pathlib.Path(td)
        shutil.copy2(solution_src, td / solution_src.name)
        shutil.copy2(test_file, td / test_file.name)
        r = subprocess.run(["python3", "-m", "pytest", "-q", "--tb=line", test_file.name],
                           cwd=td, capture_output=True, text=True, timeout=300)
        out = (r.stdout + r.stderr).strip()
        return r.returncode == 0, out[-800:]


def main():
    report = {}
    for task_id, (name, starter_file, gold_arm) in TARGETS.items():
        tdir = TASKS / task_id
        spec = (tdir / "prompt.md").read_text()
        starter = (tdir / "starter" / starter_file).read_text()
        gold = RUNS / f"{task_id}__{gold_arm}" / starter_file
        outdir = OUT / task_id
        outdir.mkdir(parents=True, exist_ok=True)
        test_file = outdir / f"{name}_test.py"

        prompt = PROTOCOL.format(spec=spec, starter_name=starter_file, starter=starter)
        code = clean(call(prompt))
        status, detail = "unvalidated", ""
        for attempt in range(3):
            test_file.write_text(code + "\n")
            stub_fail, stub_out = run_suite(tdir / "starter" / starter_file, test_file)
            gold_pass, gold_out = run_suite(gold, test_file)
            if (not stub_fail) and gold_pass:
                status, detail = "VALIDATED", f"stub fails, gold passes (attempt {attempt+1})"
                break
            status = "INVALID"
            detail = ("stub unexpectedly passes" if stub_fail else "gold fails: " + gold_out[-300:])
            print(f"  {task_id}: attempt {attempt+1} invalid — {detail[:160]}")
            code = clean(call(PROTOCOL.format(spec=spec, starter_name=starter_file, starter=starter)
                              + FEEDBACK.format(err=gold_out[-600:] if not gold_pass else "the suite passed on the stub (it is vacuous)")))
        test_file.write_text(code + "\n")
        n_tests = code.count("def test_")
        report[task_id] = {"status": status, "detail": detail, "tests": n_tests, "bytes": test_file.stat().st_size}
        print(f"{task_id}: {status} — {detail} — {n_tests} tests, {test_file.stat().st_size} B")
    (OUT / "VALIDATION.json").write_text(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
