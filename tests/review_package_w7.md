# Review Package — wave7 (base 60da035)

Scope: trusted-oracle/checker-contract rules + mini kit. Mini repo files: /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/vibeweaver-mini/SKILL.md and .../scripts/vw_check.py

a2d4542 wave7: trusted-oracle + checker contract — A4.8 (SKILL+TESTING), APPENDIX §A10 templates, mini kit (mini-v2 + vw_check.py); net +161B on SKILL

 APPENDIX.md                     | 119 ++++++++++++++++++++++++++++++++++++++++
 SKILL.md                        |  68 ++++++++++++-----------
 TESTING_PROTOCOLS.md            | 103 +++++++++++++++++-----------------
 tests/gate_audit.md             |  20 +++----
 tests/verification_log.md       |   5 ++
 tests/vw-w7-iter1-selftest.log  |  41 ++++++++++++++
 tests/vw-w7-iter1-sweep.log     |  29 ++++++++++
 tests/vw-w7-iter1b-selftest.log |  41 ++++++++++++++
 tests/w7-baseline-selftest.log  |  41 ++++++++++++++
 tests/w7-baseline-sweep.log     |  29 ++++++++++
 tests/w7-run-ds.log             |   0
 tests/w7-run-qwen.log           |   0
 12 files changed, 399 insertions(+), 97 deletions(-)
```diff
diff --git a/APPENDIX.md b/APPENDIX.md
index fd8d38a..46cca89 100644
--- a/APPENDIX.md
+++ b/APPENDIX.md
@@ -713,10 +713,129 @@ project entries — the lesson must re-enter future sessions>
 ## Optional: Standing Eval
 <if this bug class deserves a permanent check: the re-runnable acceptance
 check that re-runs whenever agent-steering config changes (CLAUDE.md,
 .claude/**, skill rule files) — see REFERENCE.md C2 Step 6>
 ````
 
 **Closing the loop:** an incident is not closed when the fix merges but when
 (1) its regression test exists and was watched failing on the buggy code,
 (2) its lesson is in memory, and (3) any standing eval above is wired to
 re-run. Until then the postmortem stays in the owner's triage queue.
+
+---
+
+## §A10. Trusted Oracle & Deterministic Checker (Universal)
+
+**Oracle hierarchy — what may certify a task:**
+
+| Tier | What it is | May certify? |
+|---|---|---|
+| 1. Project / external acceptance tests | the requester's suite, the project's existing tests, executable acceptance criteria | ✅ the only certifying tier |
+| 2. Independently generated + qualified tests | a different author/model writes them from the spec; they pass qualification (below) | ⚠ weak — catches gross errors, never certifies |
+| 3. Self-written tests | the same agent that wrote the code | ⚠ weakest — a RED/GREEN driver; label it in the completion evidence |
+
+**Qualification (required before a generated suite may serve as loop feedback):**
+1. it FAILS on the stub (not vacuous),
+2. it PASSES on a known-correct solution (not wrong),
+3. it FAILS on a plausible wrong solution (discriminative — mutation-style).
+
+A suite that fails (1) or (2) is wrong; a suite that passes (3) is too weak.
+Qualification catches incorrect and non-discriminative tests — it does NOT
+catch **under-specification**: a suite can be correct and still miss required
+behaviors that appear nowhere in the visible contract. Only tier 1 closes that
+gap; when the contract is under-specified, flag it as an open question instead
+of inventing an interface (A4.8).
+
+**Checker contract:**
+- The project exposes ONE deterministic entry point: `script/check.sh` or
+  `tests/check.py` (or `python3 vw_check.py` when the checker is dropped in).
+- The loop runs it, fixes the FIRST failure, re-runs — until it prints
+  `ALL CHECKS PASS` (or the project's documented pass line).
+- Quote the pass line verbatim in the completion evidence; log the checker
+  output to `tests/check_<wave>.log`.
+- Test files are hash-guarded during the wave: the checker refuses to run if a
+  test present at first run was modified. Fix the code, never the tests.
+
+**Repair packet (VeriHarness):** feedback must carry location + observed +
+expected, plus admissible alternatives when they can be enumerated. A raw
+rejection message ("failed") is not actionable; the template below prints the
+failing tests and the first observed-vs-expected pair.
+
+**`vw_check.py` template (stdlib only — drop into the project root):**
+
+```python
+#!/usr/bin/env python3
+"""Deterministic completion checker — run me until I print ALL CHECKS PASS."""
+import glob, hashlib, json, os, re, subprocess, sys
+
+HASH_FILE = ".vw_test_hashes.json"
+
+def sha(p):
+    with open(p, "rb") as f:
+        return hashlib.sha256(f.read()).hexdigest()
+
+tests = sorted(set(t for pat in ("*_test.py", "test_*.py", "**/*_test.py")
+                   for t in glob.glob(pat, recursive=True) if os.path.isfile(t)))
+if not tests:
+    print("NO TESTS FOUND.")
+    print("NEXT ACTION: write spec_test.py from the spec's own examples, then re-run.")
+    sys.exit(1)
+
+hashes = {t: sha(t) for t in tests}
+if os.path.exists(HASH_FILE):
+    old = json.load(open(HASH_FILE))
+    changed = [t for t in old if t not in hashes or hashes[t] != old[t]]
+    if changed:
+        print("TEST FILES MODIFIED — refusing to run: " + ", ".join(changed))
+        print("NEXT ACTION: restore the tests; fix the CODE, not the tests.")
+        sys.exit(1)
+else:
+    json.dump(hashes, open(HASH_FILE, "w"), indent=1)
+
+r = subprocess.run([sys.executable, "-m", "pytest", "-q", *tests],
+                   capture_output=True, text=True)
+out = (r.stdout + r.stderr).strip()
+print(out[-2500:])
+if r.returncode == 0:
+    print("\nALL CHECKS PASS")
+    sys.exit(0)
+failing = re.findall(r"^(FAILED\s+\S+)", out, re.M)
+if failing:
+    print("\nFAILING TESTS:")
+    for f in failing[:8]:
+        print("  " + f)
+m = re.search(r"E\s+(?:AssertionError|assert):\s*(.+)", out)
+if m:
+    print("\nFIRST FAILURE (observed != expected):\n  " + m.group(1).strip()[:300])
+print("\nNOT DONE.")
+print("NEXT ACTION: make the observed value equal the expected value for the first")
+print("failing test, then run `python3 vw_check.py` again.")
+sys.exit(1)
+```
+
+**`qualify_tests.py` sketch (run before trusting a generated suite):**
+
+```python
+#!/usr/bin/env python3
+"""Qualify a generated test suite: stub fails, gold passes, faulty fails."""
+import pathlib, subprocess, sys, tempfile, shutil
+
+def suite_result(solution: pathlib.Path, test_file: pathlib.Path) -> bool:
+    with tempfile.TemporaryDirectory() as td:
+        td = pathlib.Path(td)
+        shutil.copy2(solution, td / solution.name)
+        shutil.copy2(test_file, td / test_file.name)
+        r = subprocess.run([sys.executable, "-m", "pytest", "-q", test_file.name],
+                           cwd=td, capture_output=True, text=True, timeout=300)
+        return r.returncode == 0
+
+stub, gold, faulty, tests = (pathlib.Path(p) for p in sys.argv[1:5])
+ok = (not suite_result(stub, tests)) and suite_result(gold, tests) and (not suite_result(faulty, tests))
+print("QUALIFIED" if ok else "REJECTED — fix or discard this suite")
+sys.exit(0 if ok else 1)
+```
+
+**When no checker exists:** build the feedback first — list every required
+function/class/method/error message from the spec, write `spec_test.py` from
+the spec's own examples, and treat it as tier 2/3 evidence (label it); a
+missing checker is itself a finding. Under-specified contract items are
+recorded as open questions, never invented.
diff --git a/SKILL.md b/SKILL.md
index 4309966..f750182 100644
--- a/SKILL.md
+++ b/SKILL.md
@@ -435,61 +435,63 @@ write/edit: evidence failures → GATE-BLOCKED (a completion gate — fix the
 evidence, the next write re-checks; Bash is not gated). `VIBEWEAVER_GATE=off`
 escapes. Full semantics: COMPLETION_GATE.md §A4.4.2.
 
 #### A4.5 Media capture template
 Playwright video + in-page audio + screenshot templates: APPENDIX.md §A1.
 
 #### A4.6 Systematic debugging — binding summary
 No fixes without root-cause investigation first. ANY bug-fix task: narration
 MUST include a `## Root Cause Investigation (A4.6)` heading BEFORE the
 implementation step. Phases: (1) root cause — full error/stack, consistent
-reproduction (else gather data), recent changes, boundary diagnostics per layer,
-trace the bad value to its source; (2) pattern analysis — similar WORKING code,
-list EVERY difference, read reference implementations completely; (3)
-hypothesis + minimal test — ONE explicit falsifiable hypothesis (the
-`diagnosis:` clause), smallest change, failure → REVERT + NEW hypothesis; (4)
-implementation — failing repro test FIRST (§A4.8), fix root cause, repro passes
-+ suite stays green. **3+ failed fixes = architectural question:** STOP, record
-❌ in memory, escalate per §A4.10 / PAUSED. Full text: TESTING_PROTOCOLS.md §A4.6.
+reproduction, recent changes, boundary diagnostics per layer, trace the bad
+value to its source; (2) pattern analysis — similar WORKING code, list EVERY
+difference, read references completely; (3) hypothesis — ONE falsifiable clause
+(the `diagnosis:`), smallest change, failure → REVERT + NEW hypothesis;
+(4) implementation — failing repro test FIRST (§A4.8), fix the root cause, suite
+green. **3+ failed fixes = architectural question:** STOP, record ❌, escalate
+per §A4.10 / PAUSED. Full text: TESTING_PROTOCOLS.md §A4.6.
 
 #### A4.7 Backend-only task: API doc-driven test loop ★
-Canonical text of COV-6. Backend-only (no browser-rendered output) → replace
-the Playwright loop: pick httpx/requests → update the API doc → audit doc↔code
-consistency exactly once → write test cases FROM the doc (new endpoints
-test-first — the first run MUST fail) → test→fix→test until ALL pass, started
-via `script/` (COV-2), iterations logged (`diagnosis:` on every FAIL). Same
-cap=5 / stall=3×. Cross-endpoint changes ADD **A4.7b workflow scenarios**: 1-3
-business flows, clean start state, state-transition asserts, REAL HTTP traces
-to `tests/workflows/*.trace.log`; `E2E depth: real-HTTP / workflow-trace` in the
-gate line. Full text: TESTING_PROTOCOLS.md §A4.7 / §A4.7b.
+Canonical text of COV-6. Backend-only → replace the Playwright loop: httpx/
+requests → update the API doc → audit doc↔code once → write test cases FROM
+the doc (new endpoints test-first — first run MUST fail) → test→fix→test until
+ALL pass, started via `script/` (COV-2), iterations logged (`diagnosis:` on
+FAIL). Same cap=5 / stall=3×. Cross-endpoint changes ADD **A4.7b workflow
+scenarios**: 1-3 flows, clean start state, state-transition asserts, REAL HTTP
+traces to `tests/workflows/*.trace.log`; `E2E depth` in the gate line. Full
+text: TESTING_PROTOCOLS.md §A4.7 / §A4.7b.
 
 #### A4.8 TDD for logic-bearing code ★
 Logic-bearing code (services/repositories/utils/transforms/validation/state) is
-test-first: **RED** — write ONE failing behavior test, RUN it, WATCH it fail
-(paste the failing output into `verification_log.md`) → **GREEN** — minimal code
-(YAGNI), watch it pass + suite stays green → commit. Wrote code before the
-test? Delete it, start from the test. Regression tests complete the
-revert-and-fail cycle. UI/E2E rendering stays test-after via §A4.1;
-config/markup/docs are exempt (state the reason).
+test-first: **RED** — ONE failing behavior test, RUN it, WATCH it fail (paste
+the output into `verification_log.md`) → **GREEN** — minimal code (YAGNI),
+watch it pass + suite green → commit. Code before the test? Delete it, start
+from the test. Regression tests complete the revert-and-fail cycle. UI/E2E
+stays test-after via §A4.1; config/markup/docs exempt (state the reason).
+**Trusted oracle:** only project/external acceptance tests certify; generated
+tests must be qualified (stub-fail + gold-pass + wrong-solution-fail) and are
+weak evidence; self-written tests are weakest — label them. A required
+behavior whose contract is not visible is flagged as an open question, never
+invented. A project checker (`script/check.sh` / `tests/check.py`) is the
+loop's feedback. Full text: TESTING_PROTOCOLS §A4.8 · templates: APPENDIX §A10.
 
 #### A4.9 Independent code review (major changes) ★
 Canonical text of COV-8. Trigger ANY of: new feature · ≥3 files changed (EVERY
-path in `git diff --stat`, tests/docs/config included) · schema/API-surface
-change · security-sensitive area · risk-tier paths (auth/security/payment/
-billing/crypto/migration/permission/acl — non-skippable) · behavior-semantic
-change. BEFORE the A4.4 table: write log/diff to ONE file, dispatch a READ-ONLY
-reviewer subagent (verdict contract: Strengths · Critical/Important/Minor
-tagged Bugs/Security/Compliance with file:line + why · Assessment). Fix
-Critical/Important + re-run covering tests + scoped re-review (max 5 rounds,
-stall 3× → §A4.10); defer Minors to memory; every finding adjudicated — no
-silent discard. Non-trigger: the gate line's `A4.9 not triggered —` reason MUST
-cite `git diff --stat`.
+path in `git diff --stat`) · schema/API-surface change · security-sensitive
+area · risk-tier paths (auth/security/payment/billing/crypto/migration/
+permission/acl — non-skippable) · behavior-semantic change. BEFORE the A4.4
+table: write log/diff to ONE file, dispatch a READ-ONLY reviewer subagent
+(verdict: Strengths · Critical/Important/Minor tagged Bugs/Security/Compliance
+with file:line + why · Assessment). Fix Critical/Important (+ covering tests +
+scoped re-review; max 5 rounds, stall 3× → §A4.10); defer Minors to memory;
+adjudicate every finding. Non-trigger: the gate line's `A4.9 not triggered —`
+reason MUST cite `git diff --stat`.
 
 ### A5. Design Documents (Conditional)
 
 Create only when the task scope warrants it. For new projects / new
 features, at least FLOW_DESIGN.html is MANDATORY.
 
 | Document | When to Create | When to Skip |
 |----------|---------------|--------------|
 | FLOW_DESIGN.html    | New project, new feature, major logic change | Bugfix, minor tweak, single-endpoint mod |
 | PAGE_DESIGN.html    | New page, major UI redesign, any UI-bearing new project | Pure backend-only project (state `Page design skipped — backend-only project (no UI)`) |
diff --git a/TESTING_PROTOCOLS.md b/TESTING_PROTOCOLS.md
index 591a581..81c4483 100644
--- a/TESTING_PROTOCOLS.md
+++ b/TESTING_PROTOCOLS.md
@@ -228,27 +228,24 @@ Capture set per mode (mm-sensor loaded):
 | Verifier mode | Captured evidence (per flow) |
 |---------------|------------------------------|
 | `model-native [image]` | `tests/<flow>.png` screenshots (before / during / after) — graded via Read tool under §A4.1.1 |
 | `mm-sensor [video+audio]` | `tests/<flow>.mp4` (Playwright `record_video` → ffmpeg transcode from webm) + `tests/<flow>_audio.wav` (in-page Web Audio capture, injected via `add_init_script`) + `tests/<flow>_final.png` (terminal-state screenshot) |
 | `mm-sensor [video]` | `tests/<flow>.mp4` + `tests/<flow>_final.png` (audio capture skipped) |
 | `mm-sensor [image]` | `tests/<flow>.png` screenshots (before / during / after) — the original loop, nothing added |
 | `direct read` | screenshots only as artifacts — the EVIDENCE channel is DOM/log inspection (Step 0c) |
 
 Capture rules:
 - **Video**: `context.record_video` (webm, e.g. 1280×720, ~fps 25-30); one
-  video per user flow, recording the WHOLE Act sequence (clicks, fills,
-  navigations, animations). Transcode webm → mp4 (ffmpeg) for grading —
-  Playwright emits VP8/webm and several gateways (e.g. MiMo) accept mp4
-  only; keep the raw webm too. No ffmpeg / transcode failure → grade the
-  webm directly (mm-sensor degrades to frame-sampling; usable but lossy).
-  Save the final file to a stable name (`tests/<flow>.mp4`) — see
-  APPENDIX §A1.
+  video per user flow, recording the WHOLE Act sequence. Transcode webm → mp4
+  (ffmpeg) for grading (several gateways accept mp4 only; keep the raw webm);
+  no ffmpeg → grade the webm directly (frame-sampling, lossy). Stable name:
+  `tests/<flow>.mp4` (APPENDIX §A1).
 - **Audio**: inject the Web Audio capture script BEFORE page load
   (`add_init_script`), dump via `page.evaluate` at flow end, assemble a WAV
   in Python (`wave` module) — captures Web Audio API + `<audio>`/`<video>`
   element output. Requires Chromium flag
   `--autoplay-policy=no-user-gesture-required`. If the page produced no
   audio (empty buffer / no AudioContext), write no wav and note
   `audio: none produced` in the log — do NOT grade silence as a failure
   unless an acceptance criterion requires sound.
 - **Screenshots**: terminal-state `tests/<flow>_final.png` for EVERY mode
   (acceptance.md cites it; assert_artifacts.py checks cited pngs exist).
@@ -527,70 +524,70 @@ as `real-HTTP`.
 state-transition semantics (pure function or single-endpoint tweak) — then
 state the skip reason explicitly in the completion table AND report
 `E2E depth: service-direct` or `unit-only` with the reason. "I verified the
 service layer directly" is NOT a valid E2E substitute for a cross-endpoint
 change.
 
 ---
 
 ## A4.8 TDD for Logic-Bearing Code ★ NON-NEGOTIABLE
 
-**Core principle: If you didn't watch the test fail, you don't know if it
-tests the right thing.** A test written after the code passes immediately
-proves nothing — it may test the wrong thing, test the implementation instead
-of the behavior, or miss the edge case you didn't think of.
-
-**Scope — where test-first applies:**
-
-| Layer | Rule |
-|---|---|
-| **Logic-bearing code** — backend services/repositories/utils, data transforms, validation, frontend state/business logic | **Test-first (this section)** |
-| **UI / E2E rendering** — pages, components, layout | Test-after is correct here: the §A4.1 screenshot loop |
-| **Backend API surface** | §A4.7 loop; test-first ordering for NEW endpoints (above) |
-| **Exempt** — pure config files, markup/copy, docs, generated code | No test required (state the skip reason) |
+**Core principle: if you didn't watch the test fail, you don't know if it
+tests the right thing.** A test written after the code passes immediately —
+it may test the wrong thing, the implementation instead of the behavior, or
+miss the edge case you didn't think of.
+
+**Scope:** logic-bearing code (services/repositories/utils, transforms,
+validation, state) — test-first · UI/E2E rendering — §A4.1 screenshot loop ·
+backend API — §A4.7 (NEW endpoints test-first) · pure config/markup/docs,
+generated code — exempt (state the reason).
+
+**Trusted oracle (what may certify a task, in order):** ① project/external
+acceptance tests — the only certifying tier; ② independently generated +
+**qualified** tests (fail on the stub, pass on a known-correct solution, fail
+on a plausible wrong solution) — weak tier: catches gross errors, never
+certifies; ③ self-written tests — weakest; label them when used.
+**Under-specified contract:** a required behavior whose interface/semantics are
+not visible in the spec/starter is NOT invented — record it as an open question
+and resolve it (GUIDED) or mark the criterion unverified (AUTO ADR); a test
+that invents an interface is a false oracle. **Checker contract:** a project
+checker (`script/check.sh` / `tests/check.py`) is the loop's feedback — quote
+its pass line, hash-guard the tests, never edit tests to pass. Templates:
+APPENDIX.md §A10.
 
 **The cycle (RED → GREEN → minimal):**
 1. **RED — write ONE failing test** for the next small behavior. One
    behavior per test, clear name, real code (mocks only when unavoidable).
-2. **Verify RED — run it and WATCH it fail.** Confirm: it fails (not errors),
-   the failure message is the expected one, and it fails because the feature
-   is missing (not a typo). A test that passes immediately is testing existing
-   behavior — fix the test. **Paste the failing output into
-   `tests/verification_log.md`** — this is the RED evidence for COV-1 / Gate 1.
-3. **GREEN — write the minimal code to pass.** Nothing beyond what the test
-   demands (YAGNI).
-4. **Verify GREEN — run it and watch it pass**, and confirm the rest of the
-   suite still passes with pristine output (no warnings).
-5. **Commit** (or fold into the task's commit), then next failing test.
-
-**Wrote code before the test?** Delete it and start over from the test. Don't
-keep it as "reference", don't "adapt" it while writing tests — that's
-test-after in disguise.
+2. **Verify RED — run it and WATCH it fail:** it fails (not errors), for the
+   expected reason (missing feature, not a typo). A test passing immediately
+   tests existing behavior — fix it. **Paste the failing output into
+   `tests/verification_log.md`** (the RED evidence for COV-1 / Gate 1).
+3. **GREEN — minimal code to pass** (YAGNI, nothing beyond the test).
+4. **Verify GREEN — it passes**, and the rest of the suite stays green.
+5. **Commit**, then next failing test.
+
+**Wrote code before the test?** Delete it, start from the test — keeping it as
+"reference" is test-after in disguise.
 
 **Regression tests — the red-green verification method:** a regression test is
 only proven if it can catch the bug:
 ```
 Write test → run (PASSES with fix present) → revert the fix → run (MUST FAIL)
 → restore the fix → run (passes)
 ```
-A regression test that was never watched failing on the buggy code is
-unproven — complete this cycle before claiming the bug is covered.
-
-**Red flags — STOP and restart test-first:**
-- Code before test, or test added "after, just to cover it"
-- Test passes on first run and you can't explain what production change would break it
-- "Too simple to test" / "I'll test after" / "I already manually verified it"
-- Can't name the production change that would make the test fail
-- **The verification reference shares the candidate's assumptions** — a
-  "brute force" or oracle that inherits the same cleverness inherits the same
-  bug and will agree with it beautifully while both are wrong (see §A4.10
-  TRUST-AND-VERIFY)
+A regression test never watched failing on the buggy code is unproven.
+
+**Red flags — STOP:** code before test · test passes on first run with no
+nameable production change that would break it · "too simple to test" /
+"test after" / "already verified manually" · **the verification reference
+shares the candidate's assumptions** — an oracle inheriting the same
+cleverness inherits the same bug (§A4.10 TRUST-AND-VERIFY).
 
 ---
 
 ## A4.9 Independent Code Review (Major Changes)
 
 This is the canonical text of COV-8. The maker/checker split covers
 screenshots — but the CODE itself is otherwise only ever seen by the model
 that wrote it. For major changes, dispatch an independent reviewer BEFORE
 the A4.4 completion table (and AFTER Gate-1 test evidence exists). For minor
 changes: state `A4.9 not triggered — reason: <…>` in the [Verification Gate]
@@ -647,28 +644,26 @@ group 16 machine-checks `tests/review_package.md` exists on disk.
      ruling: <why the code stands>`), or if load-bearing (a later task builds
      on it / it reveals a plan defect) STOP and escalate. Critical/Important
      findings MUST be fixed or parked-with-ruling before the A4.4 completion
      table. A silent discard is forbidden — every ruling is a recorded entry.
 4. **Scoped re-review:** regenerate the review package over the fix range —
    `git diff $FIX_BASE..$HEAD` where `$FIX_BASE` = the head the previous
    review saw — and re-dispatch the reviewer with the new package plus the
    open-findings list. The re-review verdicts each finding
    **ADDRESSED / NOT ADDRESSED** and flags NEW breakage in the fix diff only;
    out-of-scope observations become deferred Minors and never extend the loop.
-5. **Reviewer disagreement is allowed** — if a finding is technically wrong
-   for THIS codebase, push back with reasoning (cite working tests/code)
-   instead of complying blindly. Record the ruling. Never silently discard.
-6. **Findings feed the rules (closed loop):** when the SAME mistake is flagged
-   a second time — across reviews or sessions — the correction goes into
-   project memory (feedback / ⛔ per A7.9), or the project's `CLAUDE.md` /
-   `AGENTS.md` when one exists, so the mistake is caught at generation time,
-   not at review. Review reads those files; the loop tightens itself.
+5. **Disagreement is allowed** — a technically wrong finding gets a reasoned
+   push-back (cite working tests/code), recorded as a ruling; never silently
+   discard.
+6. **Findings feed the rules:** a mistake flagged twice goes into project
+   memory (feedback/⛔ per A7.9) or `CLAUDE.md`/`AGENTS.md`, so it is caught at
+   generation time, not review.
 
 **Red flags:** skipping review because "it's simple" · fixing findings without
 re-running tests · accepting every suggestion without verifying it against the
 codebase.
 
 ---
 
 ## A4.10 Stall Escape: Parameterize · Differential-Test · Dual-Path
 
 Companion to COV-7 (`cap=5 stall=3×`). COV-7 decides WHEN a loop must stop;
```
