# Scoped Re-Review Package — wave7 r1 (fix range a2d4542..HEAD)

Open findings from the first review: C1 (checker glob misses nested test_*.py), I1 (hash guard bypassable + overstated), I2 (greenfield/TDD cert path missing + label not actionable), I3 (mini shipped != tested; README stale; not committed), I4 (A/B cannot validate the feature; no w7 decision rule on disk). Minors: §A1–§A9 stale, §A10 overloaded, triplication, qualify sketch robustness, checker pytest/timeout notes.

Mini repo files changed: /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/vibeweaver-mini/{SKILL.md,scripts/vw_check.py,README_zh.md,README_en.md}

b872091 wave7 r1: A4.9 fixes — recursive checker glob + fail-closed hash guard + timeout, greenfield oracle path + tier log line, §A11 rename, mini kit path/README sync, A/B scope recorded (D-2)

 APPENDIX.md                    |  70 +++++--
 SKILL.md                       |  15 +-
 TESTING_PROTOCOLS.md           |  16 +-
 tests/acceptance.md            |  25 ++-
 tests/decisions.md             |   8 +
 tests/review_package_w7.md     | 437 +++++++++++++++++++++++++++++++++++++++++
 tests/vw-w7-iter2-selftest.log |  41 ++++
 tests/vw-w7-iter2-sweep.log    |  29 +++
 tests/w7-run-ds.log            | 102 ++++++++++
 9 files changed, 698 insertions(+), 45 deletions(-)
```diff
diff --git a/APPENDIX.md b/APPENDIX.md
index 46cca89..66bec92 100644
--- a/APPENDIX.md
+++ b/APPENDIX.md
@@ -716,21 +716,21 @@ check that re-runs whenever agent-steering config changes (CLAUDE.md,
 .claude/**, skill rule files) — see REFERENCE.md C2 Step 6>
 ````
 
 **Closing the loop:** an incident is not closed when the fix merges but when
 (1) its regression test exists and was watched failing on the buggy code,
 (2) its lesson is in memory, and (3) any standing eval above is wired to
 re-run. Until then the postmortem stays in the owner's triage queue.
 
 ---
 
-## §A10. Trusted Oracle & Deterministic Checker (Universal)
+## §A11. Trusted Oracle & Deterministic Checker (Universal)
 
 **Oracle hierarchy — what may certify a task:**
 
 | Tier | What it is | May certify? |
 |---|---|---|
 | 1. Project / external acceptance tests | the requester's suite, the project's existing tests, executable acceptance criteria | ✅ the only certifying tier |
 | 2. Independently generated + qualified tests | a different author/model writes them from the spec; they pass qualification (below) | ⚠ weak — catches gross errors, never certifies |
 | 3. Self-written tests | the same agent that wrote the code | ⚠ weakest — a RED/GREEN driver; label it in the completion evidence |
 
 **Qualification (required before a generated suite may serve as loop feedback):**
@@ -745,61 +745,80 @@ behaviors that appear nowhere in the visible contract. Only tier 1 closes that
 gap; when the contract is under-specified, flag it as an open question instead
 of inventing an interface (A4.8).
 
 **Checker contract:**
 - The project exposes ONE deterministic entry point: `script/check.sh` or
   `tests/check.py` (or `python3 vw_check.py` when the checker is dropped in).
 - The loop runs it, fixes the FIRST failure, re-runs — until it prints
   `ALL CHECKS PASS` (or the project's documented pass line).
 - Quote the pass line verbatim in the completion evidence; log the checker
   output to `tests/check_<wave>.log`.
-- Test files are hash-guarded during the wave: the checker refuses to run if a
-  test present at first run was modified. Fix the code, never the tests.
+- Test files are hash-guarded during the wave: the checker refuses to run if the
+  test set changed since the first run. This is a discipline aid, NOT a security
+  boundary — the checker and its hash record are agent-writable; any edit is a
+  test-change event and must be recorded. Fix the code, never the tests.
 
 **Repair packet (VeriHarness):** feedback must carry location + observed +
 expected, plus admissible alternatives when they can be enumerated. A raw
 rejection message ("failed") is not actionable; the template below prints the
 failing tests and the first observed-vs-expected pair.
 
-**`vw_check.py` template (stdlib only — drop into the project root):**
+**`vw_check.py` template (drop into the project root; requires pytest):**
 
 ```python
 #!/usr/bin/env python3
-"""Deterministic completion checker — run me until I print ALL CHECKS PASS."""
+"""Deterministic completion checker — run me until I print ALL CHECKS PASS.
+
+Fails closed: an unreadable hash record or a changed test set refuses to run.
+Requires pytest. Fix the CODE, never the tests.
+"""
 import glob, hashlib, json, os, re, subprocess, sys
 
 HASH_FILE = ".vw_test_hashes.json"
 
 def sha(p):
     with open(p, "rb") as f:
         return hashlib.sha256(f.read()).hexdigest()
 
-tests = sorted(set(t for pat in ("*_test.py", "test_*.py", "**/*_test.py")
+tests = sorted(set(t for pat in ("**/*_test.py", "**/test_*.py")
                    for t in glob.glob(pat, recursive=True) if os.path.isfile(t)))
 if not tests:
     print("NO TESTS FOUND.")
     print("NEXT ACTION: write spec_test.py from the spec's own examples, then re-run.")
+    print("NOTE: a suite you wrote yourself is weak evidence — say so in your report.")
     sys.exit(1)
 
 hashes = {t: sha(t) for t in tests}
 if os.path.exists(HASH_FILE):
-    old = json.load(open(HASH_FILE))
-    changed = [t for t in old if t not in hashes or hashes[t] != old[t]]
+    try:
+        old = json.load(open(HASH_FILE))
+        if not isinstance(old, dict):
+            raise ValueError("bad record")
+    except Exception:
+        print("HASH RECORD UNREADABLE — refusing to run (fail-closed).")
+        print("NEXT ACTION: if the tests are unchanged, delete .vw_test_hashes.json to re-baseline.")
+        sys.exit(1)
+    changed = sorted((set(old) ^ set(hashes)) | {t for t in old if t in hashes and hashes[t] != old[t]})
     if changed:
-        print("TEST FILES MODIFIED — refusing to run: " + ", ".join(changed))
-        print("NEXT ACTION: restore the tests; fix the CODE, not the tests.")
+        print("TEST SET CHANGED since first run — refusing to run: " + ", ".join(changed))
+        print("NEXT ACTION: restore the tests and fix the CODE; if the change is")
+        print("intentional, record it and delete .vw_test_hashes.json to re-baseline.")
         sys.exit(1)
 else:
     json.dump(hashes, open(HASH_FILE, "w"), indent=1)
 
-r = subprocess.run([sys.executable, "-m", "pytest", "-q", *tests],
-                   capture_output=True, text=True)
+try:
+    r = subprocess.run([sys.executable, "-m", "pytest", "-q", *tests],
+                       capture_output=True, text=True, timeout=900)
+except subprocess.TimeoutExpired:
+    print("TIMEOUT — the test suite hung. Fix the hang, then re-run.")
+    sys.exit(1)
 out = (r.stdout + r.stderr).strip()
 print(out[-2500:])
 if r.returncode == 0:
     print("\nALL CHECKS PASS")
     sys.exit(0)
 failing = re.findall(r"^(FAILED\s+\S+)", out, re.M)
 if failing:
     print("\nFAILING TESTS:")
     for f in failing[:8]:
         print("  " + f)
@@ -809,33 +828,46 @@ if m:
 print("\nNOT DONE.")
 print("NEXT ACTION: make the observed value equal the expected value for the first")
 print("failing test, then run `python3 vw_check.py` again.")
 sys.exit(1)
 ```
 
 **`qualify_tests.py` sketch (run before trusting a generated suite):**
 
 ```python
 #!/usr/bin/env python3
-"""Qualify a generated test suite: stub fails, gold passes, faulty fails."""
-import pathlib, subprocess, sys, tempfile, shutil
+"""Qualify a generated suite: stub fails, gold passes, faulty fails.
+Usage: python3 qualify_tests.py <stub.py> <gold.py> <faulty.py> <test_file.py>
+"""
+import pathlib, shutil, subprocess, sys, tempfile
+
+if len(sys.argv) != 5:
+    print(__doc__)
+    sys.exit(2)
 
-def suite_result(solution: pathlib.Path, test_file: pathlib.Path) -> bool:
+def suite_passes(solution: pathlib.Path, test_file: pathlib.Path) -> bool:
     with tempfile.TemporaryDirectory() as td:
         td = pathlib.Path(td)
-        shutil.copy2(solution, td / solution.name)
+        src_dir = solution.parent if solution.parent != pathlib.Path(".") else None
+        files = src_dir.iterdir() if src_dir else [solution]
+        for f in files:
+            if f.is_file() and f.name != test_file.name:
+                shutil.copy2(f, td / f.name)
         shutil.copy2(test_file, td / test_file.name)
-        r = subprocess.run([sys.executable, "-m", "pytest", "-q", test_file.name],
-                           cwd=td, capture_output=True, text=True, timeout=300)
+        try:
+            r = subprocess.run([sys.executable, "-m", "pytest", "-q", test_file.name],
+                               cwd=td, capture_output=True, text=True, timeout=900)
+        except subprocess.TimeoutExpired:
+            return False
         return r.returncode == 0
 
 stub, gold, faulty, tests = (pathlib.Path(p) for p in sys.argv[1:5])
-ok = (not suite_result(stub, tests)) and suite_result(gold, tests) and (not suite_result(faulty, tests))
+ok = (not suite_passes(stub, tests)) and suite_passes(gold, tests) and (not suite_passes(faulty, tests))
 print("QUALIFIED" if ok else "REJECTED — fix or discard this suite")
 sys.exit(0 if ok else 1)
 ```
 
 **When no checker exists:** build the feedback first — list every required
 function/class/method/error message from the spec, write `spec_test.py` from
 the spec's own examples, and treat it as tier 2/3 evidence (label it); a
 missing checker is itself a finding. Under-specified contract items are
 recorded as open questions, never invented.
diff --git a/SKILL.md b/SKILL.md
index f750182..0d3fb5c 100644
--- a/SKILL.md
+++ b/SKILL.md
@@ -460,26 +460,27 @@ scenarios**: 1-3 flows, clean start state, state-transition asserts, REAL HTTP
 traces to `tests/workflows/*.trace.log`; `E2E depth` in the gate line. Full
 text: TESTING_PROTOCOLS.md §A4.7 / §A4.7b.
 
 #### A4.8 TDD for logic-bearing code ★
 Logic-bearing code (services/repositories/utils/transforms/validation/state) is
 test-first: **RED** — ONE failing behavior test, RUN it, WATCH it fail (paste
 the output into `verification_log.md`) → **GREEN** — minimal code (YAGNI),
 watch it pass + suite green → commit. Code before the test? Delete it, start
 from the test. Regression tests complete the revert-and-fail cycle. UI/E2E
 stays test-after via §A4.1; config/markup/docs exempt (state the reason).
-**Trusted oracle:** only project/external acceptance tests certify; generated
-tests must be qualified (stub-fail + gold-pass + wrong-solution-fail) and are
-weak evidence; self-written tests are weakest — label them. A required
-behavior whose contract is not visible is flagged as an open question, never
-invented. A project checker (`script/check.sh` / `tests/check.py`) is the
-loop's feedback. Full text: TESTING_PROTOCOLS §A4.8 · templates: APPENDIX §A10.
+**Trusted oracle:** only project/external acceptance tests (or executable
+acceptance criteria) certify; qualified generated tests are weak evidence;
+self-written tests are weakest. Record the tier in the log: `- oracle:
+project-tests | executable-acceptance | qualified-generated | self-tests
+(weak)`. An invisible contract is flagged as an open question, never invented.
+A project checker (`script/check.sh` / `tests/check.py`) is the loop's
+feedback. Full text: TESTING_PROTOCOLS §A4.8 · templates: APPENDIX §A11.
 
 #### A4.9 Independent code review (major changes) ★
 Canonical text of COV-8. Trigger ANY of: new feature · ≥3 files changed (EVERY
 path in `git diff --stat`) · schema/API-surface change · security-sensitive
 area · risk-tier paths (auth/security/payment/billing/crypto/migration/
 permission/acl — non-skippable) · behavior-semantic change. BEFORE the A4.4
 table: write log/diff to ONE file, dispatch a READ-ONLY reviewer subagent
 (verdict: Strengths · Critical/Important/Minor tagged Bugs/Security/Compliance
 with file:line + why · Assessment). Fix Critical/Important (+ covering tests +
 scoped re-review; max 5 rounds, stall 3× → §A4.10); defer Minors to memory;
@@ -665,17 +666,17 @@ un-truncated.
 - [COMPLETION_GATE.md](COMPLETION_GATE.md) — **R1b.** §A4.4 (self-audit ·
   Gate Function · gate-line semantics + E2E ladder · 8-column spec) ·
   §A4.4.1 (16-assertion table) · §A4.4.2 (physical gate) · §AUDIT · §PRE-OUTPUT.
 - [REFERENCE.md](REFERENCE.md) — **R2/R3/R4/R5.** Full Part B/C workflow
   steps · §A5.1 gate mechanics · checklists · anti-patterns.
 - [WORKFLOWS_EXTENDED.md](WORKFLOWS_EXTENDED.md) — **R9.** §M modes
   (AUTO/GUIDED) + Class-E list + ADR/PAUSED formats · C4 audit · C5 deploy ·
   C6 ops · C7 non-web · S1 spike · project-profile reference.
 - [ENGINEERING_STD.md](ENGINEERING_STD.md) — §A6–§A9 full text ·
   [CODING_PRINCIPLES.md](CODING_PRINCIPLES.md) 4 iron rules.
-- [APPENDIX.md](APPENDIX.md) — executable templates §A1–§A9.
+- [APPENDIX.md](APPENDIX.md) — executable templates §A1–§A11.
 - [MEMORY_RULES.md](MEMORY_RULES.md) §A7.1–§A7.14 ·
   [MEMORY_TEMPLATES.md](MEMORY_TEMPLATES.md) templates.
 - `scripts/assert_artifacts.py` — canonical artifact-assertion script; copy
   into a project's `tests/` (A4.4.1), never retype it.
 - `scripts/mm_probe.py` — model-native multimodality probe (`--generate` /
   `--check`); §A4.1 Step 0a probe.
diff --git a/TESTING_PROTOCOLS.md b/TESTING_PROTOCOLS.md
index 81c4483..cc7e26d 100644
--- a/TESTING_PROTOCOLS.md
+++ b/TESTING_PROTOCOLS.md
@@ -535,31 +535,35 @@ change.
 tests the right thing.** A test written after the code passes immediately —
 it may test the wrong thing, the implementation instead of the behavior, or
 miss the edge case you didn't think of.
 
 **Scope:** logic-bearing code (services/repositories/utils, transforms,
 validation, state) — test-first · UI/E2E rendering — §A4.1 screenshot loop ·
 backend API — §A4.7 (NEW endpoints test-first) · pure config/markup/docs,
 generated code — exempt (state the reason).
 
 **Trusted oracle (what may certify a task, in order):** ① project/external
-acceptance tests — the only certifying tier; ② independently generated +
-**qualified** tests (fail on the stub, pass on a known-correct solution, fail
-on a plausible wrong solution) — weak tier: catches gross errors, never
-certifies; ③ self-written tests — weakest; label them when used.
+acceptance tests — the only certifying tier (greenfield: render the acceptance
+criteria executable; if that is impossible the task cannot be certified — the
+log records `- oracle: self-tests (weak)` and the claim is flagged);
+② independently generated + **qualified** tests (fail on the stub, pass on a
+known-correct solution, fail on a plausible wrong solution) — weak tier:
+catches gross errors, never certifies; ③ self-written tests — weakest. Record
+the tier in `verification_log.md`: `- oracle: project-tests |
+executable-acceptance | qualified-generated | self-tests (weak)`.
 **Under-specified contract:** a required behavior whose interface/semantics are
 not visible in the spec/starter is NOT invented — record it as an open question
 and resolve it (GUIDED) or mark the criterion unverified (AUTO ADR); a test
 that invents an interface is a false oracle. **Checker contract:** a project
 checker (`script/check.sh` / `tests/check.py`) is the loop's feedback — quote
-its pass line, hash-guard the tests, never edit tests to pass. Templates:
-APPENDIX.md §A10.
+its pass line, hash-guard the tests (a discipline aid, not a security
+boundary), never edit tests to pass. Templates: APPENDIX.md §A11.
 
 **The cycle (RED → GREEN → minimal):**
 1. **RED — write ONE failing test** for the next small behavior. One
    behavior per test, clear name, real code (mocks only when unavoidable).
 2. **Verify RED — run it and WATCH it fail:** it fails (not errors), for the
    expected reason (missing feature, not a typo). A test passing immediately
    tests existing behavior — fix it. **Paste the failing output into
    `tests/verification_log.md`** (the RED evidence for COV-1 / Gate 1).
 3. **GREEN — minimal code to pass** (YAGNI, nothing beyond the test).
 4. **Verify GREEN — it passes**, and the rest of the suite stays green.
diff --git a/tests/acceptance.md b/tests/acceptance.md
index 091848f..d82abc3 100644
--- a/tests/acceptance.md
+++ b/tests/acceptance.md
@@ -1,17 +1,16 @@
 > cap=5  stall=3×
 
-# Acceptance Criteria — wave6: trust hardening + A/B-gated SKILL compression | 2026-09-14
+# Acceptance Criteria — wave7: trusted oracle + checker contract | 2026-09-14
 
-Task (user): implement the modification plan, A/B-test content changes with
-forced injection on qwen3.6-35B @ http://biklimax.cn:18002 and deepseek-flash,
-and implement ONLY Pareto improvements. Source: user request 2026-09-14 +
-plan WP1-WP6 (dev tree).
+Task (user): implement all three follow-ups (oracle hierarchy · checker contract +
+repair packet · mutation-style qualification), mind the length budget, then run a
+forced-injection A/B on deepseek-flash and qwen3.6-35B.
 
-1. WP4 consistency fixes: `COMPLETION_GATE.md` contains "all 12 covenants" and no "all 11"; `node scripts/audit_selftest.mjs` exits 0 (36 checks, 0 failures, T6 SKIP when calibration data absent); `node scripts/mutation_sweep.mjs` = 27/27; `python3 tests/assert_artifacts.py --existing` exit 0.
-2. Candidate generated deterministically by `tests/w6/make_candidate.py`; untouched blocks byte-identical to the source SKILL.md; contains every machine token (T11 gate-line fields, `[Covenant Recall]`, `cap=5  stall=3×`, 8-column header); links all 9 companion files (one-level-deep rule); size < 49,000 B and < source size. Generator reproduces the A/B-tested bytes from base commit `8c68545` and asserts the cap/recall literals against the source.
-3. A/B executed: forced injection (`--force-skill`); every run leaves `result_*.json` + `run.log` on disk under `vibeweaver-eval/workspace/iteration-1/runs/`; grading JSON per run under `.../graded/`; qwen arms use `http://biklimax.cn:18002/v1`, ds arms use `api.deepseek.com` (deepseek-v4-flash).
-   - ds arm: 16 tasks × 2 arms (complete).
-   - qwen arm AMENDED 2026-09-14 02:15 (scope reduction, before results seen only for 6 of 16): 8-task paired subset — `polyglot_grade_school, polyglot_list_ops, polyglot_phone_number, polyglot_pig_latin, polyglot_transpose, polyglot_two_bucket, swebench_pallets_flask_4045, swebench_pytest_dev_pytest_6116` — at concurrency 1; the 5 pre-existing before-runs for that subset (concurrency 3, zero timeouts) are reused. Reason: concurrency-3 queueing on the single llama.cpp server inflated per-task wall 3-5× (toward the 2400 s timeout), making the full 16×2 qwen run infeasible in the session budget; the subset keeps the before/after comparison on identical tasks.
-4. Pareto gate (decision rule, fixed BEFORE results): implement the candidate iff `after_pass >= before_pass - 1` on BOTH models AND `after_timeouts <= before_timeouts` on BOTH models AND candidate bytes < source bytes. Otherwise REJECT and record the failed hypothesis. (1 task = stated task-level noise margin, consistent with prior waves.)
-5. If implemented: dev `SKILL.md` replaced by the candidate; selftest + sweep + assert green on the final tree; 4-copy propagation byte-identical (dev→system/open-source/repo) + dsh port with its unit suite; A4.9 independent review dispatched and adjudicated; memory + CHANGELOG updated.
-6. Evidence: all orchestration logs under `tests/`; `tests/w6/AB_REPORT_wave6_*.md` with per-task table, per-model totals, and the Pareto verdict; `tests/verification_log.md` carries baseline + iter entries + audit-fix entries.
+1. SKILL.md A4.8 carries the trusted-oracle rule + the oracle-tier log line + pointer to TESTING_PROTOCOLS §A4.8 and APPENDIX §A11; SKILL.md < 49,000 B with net change ≤ +250 B vs 41,554 (compensating trims applied).
+2. TESTING_PROTOCOLS.md carries the canonical oracle hierarchy, the greenfield resolution path, and the oracle-tier log line; ≤ 45 KiB.
+3. APPENDIX.md §A11 carries the oracle hierarchy, the qualification triple (stub-fail / gold-pass / faulty-fail), the checker contract, the `vw_check.py` + `qualify_tests.py` templates (recursive test glob, fail-closed hash guard, timeout, pytest noted), and the repair-packet format; ≤ 45 KiB.
+4. Mini kit: `vibeweaver-mini/SKILL.md` deterministic-first (≤ 1,800 B) + `scripts/vw_check.py` (v2 checker) + both READMEs matching the new kit; committed in the mini repo.
+5. A4.9: first round `ready-with-fixes` (1 Critical + 4 Important); Critical/Important fixed with covering checks; scoped re-review verdicts all ADDRESSED; Minors adjudicated with rulings.
+6. A/B — **non-inferiority of the SKILL.md text change only** (forced injection): deepseek-flash 16 tasks × before/after; qwen3.6-35B 8-task subset × before/after; implement iff `after ≥ before − 1` on both models and timeouts do not increase. Explicit limitation: forced injection exercises the SKILL.md prompt text only — the checker/oracle machinery is validated by the w6 spike experiments (arms A–I), not by this A/B.
+7. Propagation: payload (SKILL.md, TESTING_PROTOCOLS.md, APPENDIX.md) byte-identical dev → system → open-source → repo + repo `verify_skill.py` + unittest; mini repo committed; dsh checked for a contract delta.
+8. Evidence: all logs under `tests/`; wave7 entries in `verification_log.md`; memory + CHANGELOG updated.
diff --git a/tests/decisions.md b/tests/decisions.md
index 5f38e83..163f5fb 100644
--- a/tests/decisions.md
+++ b/tests/decisions.md
@@ -1,8 +1,16 @@
 # Decisions — wave6 (2026-09-14)
 
 ## D-1 | 2026-09-14T02:15+08:00 | qwen A/B mid-flight
 trigger: I5 — mid-loop criterion edit (qwen arm scope reduced from 16×2 to an 8-task paired subset, concurrency 3 → 1)
 options: (a) keep the full 16×2 qwen run at concurrency 3 (est. 3.5-4 h, 40-min-timeout risk on bowling-class tasks) (b) reduced paired subset at concurrency 1 (est. ~1 h)
 chosen: (b) — 8 fixed tasks, both arms, concurrency 1; reuse the 5 existing before-runs of that subset (zero timeouts)
 why: the single llama.cpp server serializes requests, so concurrency 3 only queues — per-task wall inflated to 792-1018 s vs 95 s solo; bowling was heading into the 2400 s timeout, which would have scored a false FAIL against the before arm
 revisit-if: the qwen subset shows |Δ| ≥ 2 or the full 16-task comparison is later required for publication — rerun the full suite overnight
+
+## D-2 | 2026-09-14T11:20+08:00 | wave7 A/B protocol
+trigger: I5 — A/B scope definition for a text-only change
+options: (a) run the w7 A/B as "feature validation" (b) run it as a non-inferiority check of the SKILL.md text, with the feature validated by the w6 spike experiments
+chosen: (b) — the forced-injection harness injects only SKILL.md; the checker/oracle machinery (TESTING_PROTOCOLS §A4.8, APPENDIX §A11, the mini kit) is not exercised in the eval workspace
+why: the w6 record shows the eval arms carry no mechanical gates; a Δ0 can only mean "the +217 B summary did not regress forced-injection scores", not "the feature works"
+revisit-if: a harness mode that loads the full skill package (companions + checker) is built — then run a feature-level A/B
+
```
