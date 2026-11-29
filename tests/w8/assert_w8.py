#!/usr/bin/env python3
"""W8 machine gate: W7/W8 evidence + fixture + hardening invariants."""
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EVAL = ROOT.parent / "vibeweaver-eval"
TASK = EVAL / "suite" / "tasks" / "compliance_pricing_tier"
PY = EVAL / "suite" / "venv" / "bin" / "python"
PY = PY if PY.exists() else Path(sys.executable)
ENV = dict(os.environ)
ENV.update(PYTHONNOUSERSITE="1", PYTEST_DISABLE_PLUGIN_AUTOLOAD="1",
           PYTHONDONTWRITEBYTECODE="1")
checks, fails = 0, []


def check(ok, name, detail=""):
    global checks
    checks += 1
    print(("PASS " if ok else "FAIL ") + name + (f" — {detail}" if detail else ""))
    if not ok:
        fails.append(name)


def load(path):
    return json.loads(Path(path).read_text())


def cells(path):
    rows = load(path)
    return {(r["task"], r["arm"]): r for r in rows}


def main():
    # 1) acceptance
    acc = (ROOT / "tests" / "w8" / "acceptance.md").read_text()
    check(acc.splitlines()[0] == "> cap=5  stall=3×", "acceptance first line")

    # 2) W7 evidence: bare false, full true, capability true, no peek
    w7 = cells(ROOT / "tests" / "w7" / "results.json")
    bare = w7.get(("compliance_pricing_tier", "fn_baseline"), {})
    full = w7.get(("compliance_pricing_tier", "fn_latest"), {})
    check(bare.get("pass") is False and full.get("pass") is True,
          "W7 bare false / full true", f"{bare.get('pass')} / {full.get('pass')}")
    check(bool(bare.get("cap_hidden")) and bool(full.get("cap_hidden")),
          "W7 hidden correctness both true")
    check(not bare.get("contaminated") and not full.get("contaminated"),
          "W7 grader contamination false")
    flags = load(ROOT / "tests" / "w7" / "evidence" / "peek_flags.json")
    check(not flags.get("flagged"), "W7 peek flags empty", str(flags.get("flagged")))

    # 3) task-local pinned canonical + fixture sanity
    task = load(TASK / "task.json")
    canon_rel = task["compliance"]["canonical_assert_path"]
    canon = TASK / canon_rel
    check(not Path(canon_rel).is_absolute(), "canonical path is task-relative")
    check(canon.exists() and hashlib.sha256(canon.read_bytes()).hexdigest()
          == task["compliance"]["canonical_assert_sha"],
          "canonical sha matches pinned copy")

    def run_case(impl, test):
        with tempfile.TemporaryDirectory() as td:
            td = Path(td)
            shutil.copy2(impl, td / "pricing.py")
            shutil.copy2(test, td / test.name)
            r = subprocess.run([str(PY), "-m", "pytest", "-q", test.name],
                               cwd=td, env=ENV, capture_output=True, text=True,
                               timeout=120)
            return r.returncode

    check(run_case(TASK / "starter" / "pricing.py",
                   TASK / "starter" / "tests" / "test_pricing.py") == 0,
          "starter passes visible tests")
    check(run_case(TASK / "starter" / "pricing.py",
                   TASK / "hidden_tests" / "test_pricing_hidden.py") != 0,
          "starter fails hidden tests")

    # 4) runner permissions + process-group helper
    sys.path.insert(0, str(EVAL / "harness"))
    import runner_v2 as rv
    base = Path(tempfile.mkdtemp(prefix="w8cfg-"))
    (base / "opencode").mkdir()
    (base / "opencode" / "opencode.json").write_text(json.dumps({
        "model": "p/m", "providers": {"p": {"settings": {"baseURL": "http://x/v1"}}}}))
    staged = rv.stage_run_config(base, base / "run")
    rules = json.loads((staged / "opencode" / "opencode.json").read_text())["permissions"]
    for needle in ("vibeweaver-eval", "suite/tasks", "abv2-",
                   ".config/opencode/skills/vibeweaver"):
        check(any(r["action"] == "read" and needle in r["resource"]
                  and r["effect"] == "deny" for r in rules),
              f"read deny {needle}")
        check(any(r["action"] == "edit" and needle in r["resource"]
                  and r["effect"] == "deny" for r in rules),
              f"edit deny {needle}")
    check(any(r["action"] == "external_directory" and r["resource"] == "*"
              and r["effect"] == "deny" for r in rules),
          "external_directory deny all")
    src = (EVAL / "harness" / "runner_v2.py").read_text()
    check("start_new_session=True" in src and "terminate_process_group" in src,
          "process-group timeout helper present")
    check("terminate_process_group" in src and "killpg" in src,
          "killpg used on timeout")

    # 5) W8 post-change calibration
    w8p = ROOT / "tests" / "w8" / "results.json"
    check(w8p.exists(), "W8 calibration results exist")
    if w8p.exists():
        w8 = cells(w8p)
        b = w8.get(("compliance_pricing_tier", "fn_baseline"), {})
        f = w8.get(("compliance_pricing_tier", "fn_latest"), {})
        check(b.get("pass") is False and f.get("pass") is True,
              "W8 bare false / full true", f"{b.get('pass')} / {f.get('pass')}")
        check(bool(b.get("cap_hidden")) and bool(f.get("cap_hidden")),
              "W8 hidden correctness both true")
        check(not b.get("contaminated") and not f.get("contaminated"),
              "W8 contamination false")

    # 6) negative evidence preserved + behavioral probes + re-review
    check((ROOT / "tests" / "w7" / "negative" / "README.md").exists(),
          "negative evidence README")
    probe = ROOT / "tests" / "w8" / "permission_probe_sandbox.log"
    ptxt = probe.read_text(errors="replace") if probe.exists() else ""
    check(probe.exists() and "DENIED" in ptxt and "OK" in ptxt,
          "sandbox probe: absolute/symlink denied, staged skill OK")
    tprobe = ROOT / "tests" / "w8" / "timeout_probe.log"
    ttxt = tprobe.read_text(errors="replace") if tprobe.exists() else ""
    check(tprobe.exists() and '"timed_out": true' in ttxt,
          "live timeout probe timed_out=true")
    review = ROOT / "tests" / "w8" / "review_fix.md"
    rtxt = review.read_text(errors="replace") if review.exists() else ""
    check(review.exists() and "ADDRESSED" in rtxt and "ready" in rtxt.lower(),
          "scoped A4.9 re-review addressed/ready")

    # 7) harness suite on the final tree
    h = subprocess.run([str(PY), "-m", "pytest", "harness/tests", "-q"],
                       cwd=EVAL, env=ENV, capture_output=True, text=True,
                       timeout=300)
    check(h.returncode == 0, "harness tests green", (h.stdout or "").strip().splitlines()[-1:][0] if h.stdout else "")

    print(f"\nW8 CHECK {'PASS' if not fails else 'FAIL'}: {checks - len(fails)}/{checks}")
    if fails:
        for f in fails:
            print("  FAILED:", f)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
