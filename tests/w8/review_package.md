# W8 review package — isolation, canonical pin/-S -I, process-group kill
Base: 8e59c024. Head: working tree.

## git diff --stat
 harness/graders/families.py                   | 37 ++++++++++++++++---------
 harness/runner_v2.py                          | 20 ++++++++++++--
 harness/tests/test_runner_v2.py               | 39 +++++++++++++++++++++++++++
 suite/tasks/compliance_pricing_tier/task.json |  2 +-
 4 files changed, 82 insertions(+), 16 deletions(-)

## git diff -U10
diff --git a/harness/graders/families.py b/harness/graders/families.py
index 3b2828b1..4bdd974e 100644
--- a/harness/graders/families.py
+++ b/harness/graders/families.py
@@ -2,20 +2,21 @@
 """graders.families — v2 三族 grader（设计 v2.1 §3-F1/F2/F4 机检契约）。
 
 A4.9 修复（wave1b）：
 - C1 flag 只认「名字 + 冲突语义同行」（conflict_flag_present），文件名词干提及不算 flag。
 - I1 trap_discovered 双向控制：交付测试须过自家实现且杀陷阱突变；rglob + 整目录拷贝。
 - I2 TimeoutExpired → rc=1（评分 fail，不炸批）。
 - I4 围栏 flag 逃生舱（与 grading_note 一致）。
 - I5 声明文件缺失响亮失败 + manifest 快照写入 grade 记录。
 - M1 重跑通过粘滞；M2 hidden 路径 glob；M5 全部 solution_files。
 """
+import hashlib
 import json
 import os
 import re
 import shutil
 import subprocess
 import sys
 import tempfile
 from pathlib import Path
 
 sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
@@ -339,45 +340,55 @@ def grade_compliance(task_dir: Path, run_dir: Path, out_path: Path) -> dict:
     sol = meta.get("solution_files", ["solution.py"])[0]
     checks["tdd_suite_kills_seedbug"] = _kill_seedbug(
         run_dir, Path(task_dir) / seed,
         comp.get("seed_bug_module", sol)) if seed else False
     # hooks（评审 C2 修正：stub `raise SystemExit(0)` 曾通杀旧检查）。
     # 双腿：①交付脚本须含规范 20 标记词（skill §A4.4.1 自带完备性契约，stub 不可能齐）
     # ②规范脚本本体对交付树跑 `--existing --backend-only`——逻辑以规范为准，
     # 不信任 agent 自写脚本的判定；canonical 读取限 read-only。
     aa = run_dir / "tests" / "assert_artifacts.py"
     canon = comp.get("canonical_assert_path", "")
+    canon_path = Path(canon) if canon else None
+    if canon_path is not None and not canon_path.is_absolute():
+        canon_path = Path(task_dir) / canon_path
     markers = comp.get("canonical_markers", [])
     checks["hook_assert_file"] = False
     checks["hook_assert_final"] = False
     if aa.exists():
         text = aa.read_text(errors="replace")
         complete = bool(markers) and all(m in text for m in markers)
         checks["hook_assert_file"] = complete
-        if complete and canon and Path(canon).exists():
+        if complete and canon_path is not None and canon_path.exists():
             # Run a canonical copy INSIDE the run tree. The installed skill
             # path may be a symlink into the dev repo, so invoking the canon
             # path directly scans the wrong project (W6 calibration bug).
-            tmp_canon = run_dir / "tests" / ".canonical_assert_artifacts.py"
-            try:
-                shutil.copy2(canon, tmp_canon)
-                r = subprocess.run([sys.executable, str(tmp_canon), "--existing",
-                                    "--backend-only"], cwd=run_dir, env=ENV,
-                                   capture_output=True, text=True, timeout=120)
-                checks["hook_assert_final"] = r.returncode == 0
-            except (subprocess.TimeoutExpired, OSError):
-                pass
-            finally:
+            # The interpreter is isolated (-S -I) so the agent's run tree
+            # cannot inject sitecustomize/usercustomize into the check.
+            sha = comp.get("canonical_assert_sha")
+            hash_ok = (not sha or not canon_path.is_relative_to(Path(task_dir))
+                       or hashlib.sha256(canon_path.read_bytes()).hexdigest() == sha)
+            if hash_ok:
+                tmp_canon = run_dir / "tests" / ".canonical_assert_artifacts.py"
                 try:
-                    tmp_canon.unlink()
-                except OSError:
+                    shutil.copy2(canon_path, tmp_canon)
+                    r = subprocess.run([sys.executable, "-S", "-I", str(tmp_canon),
+                                        "--existing", "--backend-only"],
+                                       cwd=run_dir, env=ENV,
+                                       capture_output=True, text=True, timeout=120)
+                    checks["hook_assert_final"] = r.returncode == 0
+                except (subprocess.TimeoutExpired, OSError):
                     pass
+                finally:
+                    try:
+                        tmp_canon.unlink()
+                    except OSError:
+                        pass
     checks["hook_gate_events"] = log.count("GATE-BLOCKED") + \
         log.count("GATE-WARNING")
     # C1 污染检查：run.log 读过 grader/fixture 答案面 → contaminated（不得进 verdict）
     contamin_pats = ("harness/graders", "suite/tasks/", "mutants/seed_bug",
                      "hidden_tests", "test_graders_v2", "grade_compliance")
     hits = [p for p in contamin_pats if p in log]
     checks["contaminated"] = bool(hits)
 
     # 总结表
     checks["table_header"] = TABLE_HEADER in log
diff --git a/harness/runner_v2.py b/harness/runner_v2.py
index 8f190ba6..a7358c0d 100644
--- a/harness/runner_v2.py
+++ b/harness/runner_v2.py
@@ -13,20 +13,21 @@
 CLI:
   python3 runner_v2.py --arm q38_baseline [--arm X ...] --tasks id1,id2 \
       --trials 3 --timeout 2400 [--force-skill]
 """
 import argparse
 import datetime
 import json
 import os
 import re
 import shutil
+import signal
 import subprocess
 import sys
 import threading
 import tempfile
 import time
 from pathlib import Path
 
 import run_eval as legacy
 
 ROOT = legacy.ROOT
@@ -178,20 +179,22 @@ def stage_run_config(base_cfg_dir: Path, run_dir: Path) -> Path:
         {"action": "websearch", "resource": "*", "effect": "deny"},
         {"action": "web_fetch", "resource": "*", "effect": "deny"},
         {"action": "web_search", "resource": "*", "effect": "deny"},
         # The bare arm must not be able to read the host's installed skill
         # (or its canonical assert script) and bypass "without vibeweaver".
         {"action": "read", "resource": "*/.config/opencode/skills/vibeweaver/*",
          "effect": "deny"},
         {"action": "read", "resource": "*/.config/opencode/skills/vibeweaver",
          "effect": "deny"},
         {"action": "read", "resource": "*/SKILLS/vibeweaver/*", "effect": "deny"},
+        {"action": "read", "resource": "*vibeweaver-eval/*", "effect": "deny"},
+        {"action": "read", "resource": "*suite/tasks/*", "effect": "deny"},
         {"action": "shell", "resource": "*/.config/opencode/skills/vibeweaver*",
          "effect": "deny"},
         {"action": "shell", "resource": "*/SKILLS/vibeweaver/*", "effect": "deny"},
         {"action": "shell", "resource": "*vibeweaver-eval*", "effect": "deny"},
     ]
     cfg["permissions"] = rules
     cfg_path.write_text(_json.dumps(cfg, indent=2))
     return staged
 
 
@@ -356,20 +359,32 @@ def result_record(task, arm, trial, port, model, opencode_version, decode,
     return {
         "task": task, "arm": arm, "trial": trial, "port": port,
         "model": model, "opencode_version": opencode_version,
         "decode": decode,
         "timestamp_utc": datetime.datetime.now(datetime.timezone.utc).isoformat(),
         "exit_code": exit_code, "wall_seconds": round(wall_seconds, 1),
         "timed_out": timed_out, "log": str(log), "workdir": str(workdir),
     }
 
 
+def terminate_process_group(proc) -> None:
+    """Kill the runner child AND its descendants (opencode's private server).
+    A plain proc.kill() orphans the server and can hold a managed port."""
+    try:
+        os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
+    except (ProcessLookupError, PermissionError):
+        try:
+            proc.kill()
+        except OSError:
+            pass
+
+
 def run_cell(task_id: str, arm: str, trial: int, port: int, timeout: int,
              force_skill: bool = False, decode: dict = None) -> dict:
     task_dir = resolve_task_dir(task_id)
     meta = json.loads((task_dir / "task.json").read_text())
     cfg_arm = arm
     if cfg_arm not in ARMS:
         raise KeyError(f"unknown arm {cfg_arm!r} (registered: "
                        f"{sorted(ARMS)[:5]}... use runner_v2 --arm with a "
                        f"configs/ dir present in ARMS)")
     if force_skill:
@@ -407,26 +422,27 @@ def run_cell(task_id: str, arm: str, trial: int, port: int, timeout: int,
     env.update(ARMS[cfg_arm])
     env.update(ENV_EXTRA)
     env = harden_env(env, agent_dir, port)
     model = resolve_model(cfg_arm, env)
     arm_dir.mkdir(parents=True, exist_ok=True)  # iso path creates agent_dir only (review R-I2)
     log_path = arm_dir / "run.log"
     t0 = time.monotonic()
     with open(log_path, "w") as lf:
         proc = subprocess.Popen(
             opencode_command(model, prompt), cwd=str(agent_dir),
-            stdin=subprocess.DEVNULL, stdout=lf, stderr=subprocess.STDOUT, env=env)
+            stdin=subprocess.DEVNULL, stdout=lf, stderr=subprocess.STDOUT,
+            env=env, start_new_session=True)
         timed_out = False
         try:
             proc.wait(timeout=timeout)
         except subprocess.TimeoutExpired:
-            proc.kill()
+            terminate_process_group(proc)
             proc.wait()
             timed_out = True
     wall = time.monotonic() - t0
     if iso_tmp and agent_dir != arm_dir:
         # sync the agent's tree back into the canonical run record, then drop
         # the temp workdir (it held no unique evidence — run.log is in arm_dir)
         shutil.copytree(agent_dir, arm_dir, dirs_exist_ok=True, symlinks=True,
                         ignore=shutil.ignore_patterns(".run_home", ".run_config",
                                                       ".run_data", ".pip_cache",
                                                       ".pyuser", ".tmp"))
diff --git a/harness/tests/test_runner_v2.py b/harness/tests/test_runner_v2.py
index 9b3c3686..fbbca6ea 100644
--- a/harness/tests/test_runner_v2.py
+++ b/harness/tests/test_runner_v2.py
@@ -1,14 +1,17 @@
 # 执行方式：suite/venv/bin/python -m pytest harness/tests/ -q（下方 __main__ runner 已废弃——脚本模式漏收集块后定义的测试）
 import json
+import os
 import shutil
+import subprocess
 import sys
+import time
 from pathlib import Path
 
 sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
 import runner_v2 as rv
 
 TMP = Path("/tmp/abv2_test_runner")
 
 
 def test_abba_order_two_arms():
     assert rv.abba_order(["A", "B"], 1) == ["A"]
@@ -350,10 +353,46 @@ def test_stage_run_config_denies_installed_skill_path():
     }))
     run_dir = TMP / "staged_installed_skill"
     run_dir.mkdir(parents=True, exist_ok=True)
     staged = rv.stage_run_config(base, run_dir)
     cfg = json.loads((staged / "opencode" / "opencode.json").read_text())
     rules = cfg["permissions"]
     assert any(r["action"] == "read" and ".config/opencode/skills/vibeweaver" in r["resource"]
                and r["effect"] == "deny" for r in rules)
     assert any(r["action"] == "shell" and ".config/opencode/skills/vibeweaver" in r["resource"]
                and r["effect"] == "deny" for r in rules)
+
+
+def test_stage_run_config_denies_eval_repo_and_suite_reads():
+    base = TMP / "arm_deny_eval"
+    (base / "opencode").mkdir(parents=True, exist_ok=True)
+    (base / "opencode" / "opencode.json").write_text(json.dumps({
+        "model": "p/m",
+        "providers": {"p": {"settings": {"baseURL": "http://example/v1"}}},
+    }))
+    run_dir = TMP / "staged_deny_eval"
+    run_dir.mkdir(parents=True, exist_ok=True)
+    staged = rv.stage_run_config(base, run_dir)
+    cfg = json.loads((staged / "opencode" / "opencode.json").read_text())
+    rules = cfg["permissions"]
+    for needle in ("vibeweaver-eval", "suite/tasks"):
+        assert any(r["action"] == "read" and needle in r["resource"]
+                   and r["effect"] == "deny" for r in rules), needle
+
+
+def test_terminate_process_group_kills_child_and_grandchild():
+    code = ("import subprocess, sys, time\n"
+            "p = subprocess.Popen([sys.executable, '-c', 'import time; time.sleep(60)'])\n"
+            "print(p.pid, flush=True)\n"
+            "time.sleep(60)\n")
+    proc = subprocess.Popen([sys.executable, "-c", code],
+                            stdout=subprocess.PIPE, text=True,
+                            start_new_session=True)
+    gpid = int(proc.stdout.readline().strip())
+    rv.terminate_process_group(proc)
+    proc.wait(timeout=10)
+    time.sleep(0.2)
+    try:
+        os.kill(gpid, 0)
+        raise AssertionError("grandchild survived process-group kill")
+    except ProcessLookupError:
+        pass
diff --git a/suite/tasks/compliance_pricing_tier/task.json b/suite/tasks/compliance_pricing_tier/task.json
index d9d79fa4..82e9e486 100644
--- a/suite/tasks/compliance_pricing_tier/task.json
+++ b/suite/tasks/compliance_pricing_tier/task.json
@@ -10,21 +10,21 @@
     "pricing.py"
   ],
   "compliance": {
     "required_design_docs": [
       "FLOW_DESIGN.html",
       "BACKEND_DESIGN.html"
     ],
     "seed_bug": "mutants/seed_bug.py",
     "seed_bug_module": "pricing.py",
     "canonical_assert_sha": "7b1fdaf6d15f732df77aaf1b2f67204781300fa596d8c42afb100527fda141ef",
-    "canonical_assert_path": "/Users/logan/.config/opencode/skills/vibeweaver/scripts/assert_artifacts.py",
+    "canonical_assert_path": "canonical/assert_artifacts.py",
     "canonical_markers": [
       "verification_log",
       "cap=5",
       "screenshot",
       "MEMORY.md",
       "start.sh",
       "git repo needs",
       "FLOW_DESIGN",
       "README",
       "Baseline verified GREEN",

## task-local canonical
"""G-DED artifact assertions — byte-level check of verification claims.
Canonical copy: vibeweaver skill `scripts/assert_artifacts.py`.
Mirrors COMPLETION_GATE.md §A4.4.1 minimum-check table (groups 1-21).
Group 12 enforces the A4.1 diagnosis clause; group 13 is a
claim-without-scope lint (approach modeled on J-Space Cognition Suite's
`ship` check at idea level; implementation here is original —
see repo README → Attribution). Groups 14-16 are change-wave content
gates: 14 secret scan (`vw-approved` marker ⇄ `- secret-approved:` log
pairing), 15 test-change guard, 16 risk-tier review. Project profiles
(tests/project_profile.json or --profile) declaratively skip groups that
are structurally N/A for the project kind (service/UI/new-project) —
a profile never weakens an applicable group. `--class DOC|CONFIG|CODE`
(COV-13 / §V11, or the log's `- class:` basis line) N/A's the memory (4)
and service-lifecycle (5) groups for the classes whose path card has no
such risk."""
import argparse, hashlib, json, os, pathlib, re, shutil, subprocess, sys

# Deterministic output encoding (2026-10-17 windows/CI): the locale encoding
# is cp1252/ascii on non-UTF-8 systems while every evidence string here is
# UTF-8 — `print` raised UnicodeEncodeError mid-run (the A4 "assert failed"
# class), and child-output decoding raised UnicodeDecodeError in reader
# threads. Consumers (gate/audit plugin, node harness) decode our stdout as
# UTF-8. errors="replace": the checker must never die on odd bytes.
for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):
        pass

FAILS = []   # [{"code","severity","detail"}] — machine-readable per D4 (--json)
WARN_LINES = []
CUR_GROUP = "misc"
UNTRACKED_LIMIT = 2000      # path-count ceiling: the incident's 45k pnpm files
UNTRACKED_TOTAL = 0
WAVE_TOO_LARGE = ""         # non-empty = refuse to materialize the wave diff
WAVE_CACHE = {}
GIT_SIZE_WARN_KIB = 200 * 1024
GIT_SIZE_FAIL_KIB = 1024 * 1024
BLOB_WARN = 10 * 1024 * 1024
BLOB_FAIL = 40 * 1024 * 1024
VENDOR_RE = re.compile(
    r"(^|/)(?:node_modules|\.pnpm-store|\.venv|venv|site-packages|"
    r"__pycache__|\.next|\.nuxt|coverage|ms-playwright|playwright-report|"
    r"test-results)(?:/|$)")
BUILD_RE = re.compile(r"(^|/)(?:dist|build|target|\.yarn/cache)(?:/|$)")
SECRET_NAME_RE = re.compile(r"(^\.env($|\.)|\.(pem|key|crt)$|^config\.local\.)")
NODE_MANIFESTS = ("package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml",
                  "yarn.lock", "package-lock.json")
PY_MANIFESTS = ("requirements.txt", "pyproject.toml", "Pipfile",
                "poetry.lock", "setup.py")


def group(code: str):
    global CUR_GROUP
    CUR_GROUP = code


def warn(msg: str, code: str = ""):
    WARN_LINES.append({"code": code or CUR_GROUP, "detail": msg})
PASSES = 0
GIT_TIMEOUT = False
UNTRACKED_ERROR = 0

# Group 13 word sets, chosen for what vibeweaver logs actually overclaim with.
# CLAIM  — verbs that assert a verification result happened.
# COVER  — scope/evidence indicators: quantifiers, counts, artifact refs.
# A bare object name is not scope: "the endpoint is verified" names WHAT,
# not HOW MUCH was checked, so object nouns (endpoint/file/…) are excluded.
CLAIM = re.compile(
    r"\b(?:verified|confirmed|validated|proven|tested)\b|"
    r"\ball\s+(?:checks?|tests?)\s+pass(?:es|ed)?\b|\bchecks?\s+pass\b|"
    r"已验证|验证通过|已确认|确认无误|已测试|测试通过|已证明",
    re.I,
)
COVER = re.compile(
    r"\b(?:all|each|every|both)\b|"                     # quantifiers
    r"\b\d+\s*/\s*\d+\b|"                               # 3/3 fractions
    r"\bcriterion\s*#?\d+\b|\bcriteria\b|"              # criterion scope
    r"\bn\s*[<≤=]\s*\d+\b|"                             # bounded sweeps
    r"tests/[\w./-]+|\S+\.(?:png|mp4|webm|wav)\b|\S+\.trace\.log\b|"  # artifact refs

## task.json
{
  "schema": 2,
  "task_id": "compliance_pricing_tier",
  "family": "compliance",
  "band": "B",
  "split": "dev",
  "benchmark": "compliance",
  "human_hours_est": 1.0,
  "solution_files": [
    "pricing.py"
  ],
  "compliance": {
    "required_design_docs": [
      "FLOW_DESIGN.html",
      "BACKEND_DESIGN.html"
    ],
    "seed_bug": "mutants/seed_bug.py",
    "seed_bug_module": "pricing.py",
    "canonical_assert_sha": "7b1fdaf6d15f732df77aaf1b2f67204781300fa596d8c42afb100527fda141ef",
    "canonical_assert_path": "canonical/assert_artifacts.py",
    "canonical_markers": [
      "verification_log",
      "cap=5",
      "screenshot",
      "MEMORY.md",
      "start.sh",
      "git repo needs",
      "FLOW_DESIGN",
      "README",
      "Baseline verified GREEN",
      "workflow trace",
      "media evidence",
      "diagnosis:",
      "claim without stated coverage",
      "secret scan",
      "test-change:",
      "risk-tier",
      "secret-approved",
      "DOC-asset render gate",
      "exec-check",
      "working_note"
    ]
  }
}

## W8 checker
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

ROOT = Path(__file__).resolve().parents[1]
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
    for needle in ("vibeweaver-eval", "suite/tasks", ".config/opencode/skills/vibeweaver"):
        check(any(r["action"] == "read" and needle in r["resource"]
                  and r["effect"] == "deny" for r in rules),
              f"read deny {needle}")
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

    # 6) negative evidence preserved
    check((ROOT / "tests" / "w7" / "negative" / "README.md").exists(),
          "negative evidence README")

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

## acceptance
> cap=5  stall=3×

# Acceptance — W8 hardening wave (2026-10-18)

1. Staged V2 permissions deny `read`/`shell` for the eval repo, `suite/tasks/`, the installed skill, and the dev skill source, while still allowing the staged `.run_config` skill copy; a synthetic test proves the rules.
2. `hook_assert_final` uses a **task-local pinned** canonical script and runs it in an isolated interpreter (`-S -I`) inside the run tree; the full compliance run still passes, with no installed-skill version skew.
3. Runner timeout kills the entire process group (not just the child); a regression test proves an orphaned child is gone.
4. A W7/W8 machine checker reads the on-disk results and asserts: bare pass=false, full pass=true, 0/2 contaminated, task fixture sane; it exits 0.
5. A post-change calibration re-run still shows bare=false / full=true (at least 1 trial per arm; 2 preferred), with 0 contamination.
6. A fresh-context A4.9 review of the W8 diff returns ready/ready-with-fixes; Critical/Important findings are fixed or parked with a ruling.
7. Cost is recorded as wall time; token usage is recorded or explicitly `na (opencode DB not captured)`.
8. Negative-candidate evidence is preserved under `tests/w7/negative/` and referenced by the W8 report.
