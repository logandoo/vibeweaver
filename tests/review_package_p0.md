# A4.9 review package — P0 wave (W1 D1–D5 + W3 × 盲区) 2026-10-15

Baseline: b3417bc (backup: before changes). Diff is the current worktree (unstaged).

```diff
diff --git a/REFERENCE.md b/REFERENCE.md
index 2dab6c6..0f34281 100644
--- a/REFERENCE.md
+++ b/REFERENCE.md
@@ -42,8 +42,12 @@ Before making ANY changes, read:
 ### Step M1: Git Baseline + Verify Clean Baseline
 ```bash
 git status
-git add -A && git commit -m "backup: before changes"
+git add -u && git commit --allow-empty -m "backup: before changes"
 ```
+Tracked-only staging: NEVER `git add -A` (it sweeps untracked USER files like
+`.env` into the repo). New paths your task creates are staged explicitly at
+milestone commits. The empty-commit flag keeps the wave anchor commit present
+even on a clean tree (assert_artifacts wave-scope greps this message).
 Then run the existing tests/build once. **Per change-wave** (the previous task's baseline in the same session does NOT count — every change-wave gets its own run), then record the verdict as the first log entry: `- Baseline verified GREEN` (or `- COV-9 skipped — reason: …`) — assert_artifacts.py group 9 machine-checks this FILE. Baseline green → proceed. Baseline already failing → report the pre-existing failures to the user and ask whether to proceed; record them in `tests/verification_log.md` so they aren't mistaken for regressions later. See Part C below → C2 Step 5.
 
 ### Step M2: Determine Design Document Needs
@@ -86,7 +90,7 @@ python tests/api_test.py
 
 ### Step M7: Acceptance & Git
 - Acceptance checklist
-- `git add -A && git commit -m "feat: description"`
+- `git add -u && git add <explicit new paths> && git commit -m "feat: description"`
 
 ### Step M8: Log Modification to Project Memory
 - Create or update a fix topic file in `memory/` with `status: ⏳` if tests passed, `status: ❌` if tests failed (never directly to ✅)
@@ -469,9 +473,9 @@ design). Everything else stays fully autonomous.
 
 #### Step 5: Git — Commit Before and After + Verify Clean Baseline
 ```bash
-git add -A && git commit -m "backup: before changes"   # baseline
+git add -u && git commit --allow-empty -m "backup: before changes"   # baseline (tracked-only — never `git add -A`)
 # ... make changes ...
-git add -A && git commit -m "feat: description of change"
+git add -u && git add <explicit new paths> && git commit -m "feat: description of change"
 ```
 **After the baseline commit, verify the baseline is GREEN before changing
 anything.** Run the project's existing tests / build once (via `script/` where
diff --git a/SKILL.md b/SKILL.md
index 57073fd..9d1a3ca 100644
--- a/SKILL.md
+++ b/SKILL.md
@@ -104,7 +104,7 @@ NON-SKIPPABLE. Lane L default: TWO adversarial fresh-context reviewers
 Modify-Existing task, your narration MUST include all three of these
 literal tokens IN ORDER, on separate lines after you survey the project:
 ```
-git add -A && git commit -m "backup: before changes"
+git add -u && git commit --allow-empty -m "backup: before changes"
 bash script/linux/<existing-build-or-start-script>.sh  (or existing test runner)  — run-once baseline check
 Baseline verified GREEN — proceed  (or: Baseline has N pre-existing failures → reported to user, logged to tests/verification_log.md, awaiting decision)
 ```
@@ -113,7 +113,7 @@ lines. Record the verdict as the FIRST entry under the task heading in
 `tests/verification_log.md` — the file, not narration, is what group 9
 machine-checks. Pre-existing failures: report +
 ask (GUIDED) or ADR + proceed with failures quarantined by scope (AUTO).
-Skipping this turns every later failure into an unattributable regression —
+Skipping this makes every later failure unattributable —
 forbidden. Class DOC may state-skip with:
 `COV-9 skipped — reason: documentation-only change (no runtime to baseline-test)`;
 Class CONFIG runs the baseline (§V11.3).
@@ -486,11 +486,11 @@ FORBIDDEN (8-column table): splitting the table · replacing columns · omitting
 #### A4.4.1 Executable artifact assertions ★
 Run `python3 tests/assert_artifacts.py --final` from the project root before
 the gate line + log it: `- final-run: --final — pass=N/fail=0` (audit B12
-machine-checks that line). Exit 0 → append literal field `assert_artifacts.py: pass=N/fail=0`. Exit 1
-→ fix the ACTUAL artifacts on disk (never edit the script, never fabricate
-output), re-run until exit 0. Missing `tests/assert_artifacts.py` → copy the
-canonical file from the skill's `scripts/`. Full group table + flags
-(`--existing` / `--backend-only` / `--final` / profiles): COMPLETION_GATE.md §A4.4.1.
+machine-checks it). Exit 0 → append field `assert_artifacts.py: pass=N/fail=0`. Exit 1 → fix the
+ACTUAL artifacts on disk (never edit the script, never fabricate output),
+re-run until exit 0. Missing `tests/assert_artifacts.py` → copy the skill's
+`scripts/` canonical. Groups + flags (`--existing` / `--backend-only` /
+`--final` / profiles): COMPLETION_GATE.md §A4.4.1.
 
 #### A4.4.2 Physical gate (plugin) ★
 The `vibeweaver-gate` plugin re-runs `tests/assert_artifacts.py` after every
@@ -719,7 +719,7 @@ Full ~40-item list: COMPLETION_GATE.md §PRE-OUTPUT (R1b). Before declaring done
 - [ ] Memory topic + MEMORY.md index updated + A7.10 passed (`[Memory Gate] Passed: …` + `memory_gate: pass`; `na (<why>)` per §V11.3 when lesson-less)
 - [ ] `python3 tests/assert_artifacts.py [--class …] --final` exit 0 + `assert_artifacts.py: pass=N/fail=0` · `[Verification Gate]` + 8-column (or §V11.6 lite) table filled
 - [ ] Lane declared + eligibility holds (§V5) · `[Coverage]` line honest — no unchecked claim laundered into `na`/done (§V3)
-- [ ] Test files unmodified-or-flagged (§V2) · `python3 scripts/scan_secrets.py` (or equivalent grep) clean on the diff (§V7/PRE-OUTPUT)
+- [ ] Test files unmodified-or-flagged (§V2) · `python3 scripts/scan_secrets.py` (or equivalent grep) clean on the diff + `--all .` on the tree (§V7/PRE-OUTPUT)
 - [ ] Lane L or weak-oracle: `tests/fcv_report.md` exists → `Fresh-verify: pass` (§V1) · Lane L: adversarial review dispatched (§V4)
 - [ ] config from the project config file (never hardcoded) · acceptance checklist passed
 
diff --git a/VERIFICATION_UPGRADES.md b/VERIFICATION_UPGRADES.md
index 189cb30..33b2320 100644
--- a/VERIFICATION_UPGRADES.md
+++ b/VERIFICATION_UPGRADES.md
@@ -185,7 +185,7 @@ checkout -- <files>`) before applying the next hypothesis. Forward-patching
 on top of a failed attempt leaves dead scaffolding that contaminates the next
 iteration and hides which change fixed what.
 
-- Lane L: take a cheap snapshot each iteration (`git add -A && git commit -m
+- Lane L: take a cheap snapshot each iteration (`git add -u && git commit --allow-empty -m
   "wip-iter-N"` or equivalent) so revert is one command and the attempt trail
   is auditable. Never squash away the trail before FCV.
 - Regression tests complete the revert-and-fail cycle (already binding in
diff --git a/scripts/assert_artifacts.py b/scripts/assert_artifacts.py
index 1a64908..60852ca 100644
--- a/scripts/assert_artifacts.py
+++ b/scripts/assert_artifacts.py
@@ -15,7 +15,18 @@ and service-lifecycle (5) groups for the classes whose path card has no
 such risk."""
 import argparse, json, os, pathlib, re, subprocess, sys
 
-FAILS = []
+FAILS = []   # [{"code","severity","detail"}] — machine-readable per D4 (--json)
+WARN_LINES = []
+CUR_GROUP = "misc"
+
+
+def group(code: str):
+    global CUR_GROUP
+    CUR_GROUP = code
+
+
+def warn(msg: str):
+    WARN_LINES.append(msg)
 PASSES = 0
 GIT_TIMEOUT = False
 
@@ -245,11 +256,13 @@ def risk_tier(root):
     return []
 
 
-def check(ok: bool, msg: str):
+def check(ok: bool, msg: str, code: str = "", severity: str = "block"):
+    """D4 structured result: every failure carries code/severity/detail so the
+    gate keys on exit code + severity (never prose keywords)."""
     global PASSES
     PASSES += 1
     if not ok:
-        FAILS.append(msg)
+        FAILS.append({"code": code or CUR_GROUP, "severity": severity, "detail": msg})
 
 
 def read(p: pathlib.Path) -> str:
@@ -289,8 +302,14 @@ def main():
                     help="COV-13 task class (§V11): DOC N/A's memory + service-lifecycle groups; CONFIG N/A's memory when the log carries `- memory: na (<why>)`. Default: auto-detect from the `- class: <X> — <basis>` first entry of the task block in tests/verification_log.md")
     ap.add_argument("--final", action="store_true",
                     help="completion-time run (A4.4.1): additionally enforces group 19 — tests/working_note.md must be distilled+deleted (§A7.15). Mid-task / physical-gate runs omit this flag.")
+    ap.add_argument("--json", action="store_true",
+                    help="D4 machine-readable result: print ONLY {ok, passes, fails:[{code,severity,detail}]} on stdout (diagnostics on stderr)")
     args = ap.parse_args()
 
+    def info(msg=""):
+        # --json keeps stdout PURE JSON; diagnostics move to stderr
+        print(msg, file=sys.stderr if args.json else sys.stdout)
+
     root = pathlib.Path(__file__).resolve().parent.parent
 
     # --- project profile: declarative N/A for groups that are structurally
@@ -343,7 +362,7 @@ def main():
         skips.append("new-project gates N/A")
     if prof_name or skips or any(prof_cfg.get(k) is not None
                                  for k in ("no_service", "no_ui", "no_new_project")):
-        print("profile: " + (prof_name or "custom")
+        info("profile: " + (prof_name or "custom")
               + (" — " + "; ".join(skips) if skips else " — full gates"))
 
     tests = root / "tests"
@@ -368,6 +387,7 @@ def main():
     else:
         # flag-vs-log cross-check: a contradicting --class must not silently
         # disable the class's own gates (§V11.7 one class per task).
+        group("18")
         m_flag_log = re.findall(r"^-[ \t]*class:[ \t]*(DOC|CONFIG|CODE)\b", cur_block, re.M | re.I)
         if m_flag_log and m_flag_log[-1].upper() != cls:
             check(False, f"--class {cls} contradicts the log's `- class: {m_flag_log[-1].upper()}` "
@@ -418,11 +438,14 @@ def main():
 
     _uncovered = [p for p in _wave_assets
                   if not any(_named(p, l) and _line_ok(l) for l in _render_lines)]
+    # 17a) §V11.9 DOC-asset render gate (NO RENDER, NO DONE)
+    group("17a")
     if _uncovered:
         check(False, f"§V11.9 DOC-asset render gate: {_uncovered[0]} delivered without bound render "
                      "evidence — add `render: <asset> — <existing page images>` or `render: <asset> — "
                      "N/A (<missing tool>)` to the log (NO RENDER, NO DONE)")
     # 17b) §V11.9 exec-check: delivered office assets need the named
+    group("17b")
     # executable-behavior check recorded (vbaProject/PDF JS/macro sheet).
     _exec_lines = [l for l in cur_block.splitlines() if re.match(r"^[\s>*-]*\s*exec-check:", l, re.I)]
     _exec_uncovered = [p for p in _wave_assets
@@ -432,26 +455,30 @@ def main():
                      "executable-behavior check — add `exec-check: <asset> — clean` or "
                      "`exec-check: <asset> — escalated → Class CODE` (vbaProject.bin / PDF JS / macro sheet)")
     if cls:
-        print(f"class: {cls} — {cls_basis}"
+        info(f"class: {cls} — {cls_basis}"
               + ("; group 4 N/A (no lesson / docs-only wave)" if class_skip_memory else "")
               + ("; group 5 N/A (no service lifecycle in a DOC wave)" if class_skip_service else ""))
 
     # 1) verification_log — exists, has >=1 standard iteration entry (COV-1)
+    group("1")
     check(vl and len(vl.strip()) > 0, "tests/verification_log.md missing or empty (COV-1)")
     check(bool(re.search(r"^- iter \d+ (PASS|FAIL):", vl, re.M)),
           "verification_log.md has no `- iter N PASS/FAIL:` entries (A4.1 Step 4)")
 
     # 2) acceptance.md — exists, first line cap/stall stop-condition (COV-7)
+    group("2")
     check(bool(re.search(r"^>\s*cap=5\s+stall=3", acc, re.M)),
           "tests/acceptance.md missing first line `> cap=5  stall=3×` (COV-7)")
 
     # 3) screenshots cited in the log files must exist >0 bytes (A4.4)
+    group("3")
     for png in re.findall(r"tests/(\S+\.png)", vl + "\n" + acc):
         p = tests / png
         check(p.exists() and p.stat().st_size > 0,
               f"screenshot claimed but missing/empty: tests/{png} (A4.4)")
 
     # 4) memory — MEMORY.md + >=1 topic file + index pointers (A7.9/A7.10)
+    group("4")
     #    Class DOC / lesson-less CONFIG: N/A (§V11.3 lesson-triggered) —
     #    printed above as `class: … group 4 N/A` gate evidence.
     if not class_skip_memory:
@@ -467,6 +494,7 @@ def main():
                   "memory/: at least one topic file besides MEMORY.md (A7.9)")
 
     # 4b) trigger literal-prefix lint (§A7.16) — a trigger glob whose literal
+    group("4b")
     #     leading path no longer exists in the repo is a SILENT non-delivery
     #     (same failure class as a stale reference, A7.6 rule 8). Globs
     #     starting with `**` carry no literal prefix and are exempt. Runs
@@ -512,6 +540,7 @@ def main():
                           f"memory/{topic.name}: trigger {glob_pat!r} — literal prefix {prefix!r} no longer exists in the repo (stale trigger = silent non-delivery, §A7.16)")
 
     # 5) scripts — start/stop/restart (+ project_build unless no-UI) (A2/COV-2)
+    group("5")
     #    exec-bit is only meaningful on POSIX; on Windows .sh files ride along
     #    and only their existence is enforceable.
     #    Profiles (cli/library/web-static) skip this group — structurally N/A
@@ -533,6 +562,7 @@ def main():
             check(bp.exists(), "script/linux/project_build.sh missing (A2; use --backend-only if no UI)")
 
     # 6) git — new projects: repo exists with >=2 commits (C1 step 1/15, A9)
+    group("6")
     if not existing:
         try:
             r = subprocess.run(["git", "-C", str(root), "log", "--oneline"],
@@ -545,6 +575,7 @@ def main():
               f"new-project git repo needs >=2 commits (init + final); found {n_commits} (C1 step 1/15)")
 
     # 7) §A5 design docs — new projects (skipped with --existing) (A5 / C1 step 2)
+    group("7")
     if not existing:
         for doc in ["FLOW_DESIGN.html", "DATABASE_DESIGN.html", "BACKEND_DESIGN.html"]:
             check((root / doc).exists(), f"new-project design doc missing: {doc} (A5 / C1 step 2)")
@@ -553,6 +584,7 @@ def main():
                   "new-project design doc missing: PAGE_DESIGN.html (A5; use --backend-only if no UI)")
 
     # 8) README + requirements — new projects (skipped with --existing) (C1 step 15)
+    group("8")
     if not existing:
         check(any((root / n).exists() for n in ["README.md", "README.html"]),
               "new-project README.md/README.html missing (C1 step 15)")
@@ -560,6 +592,7 @@ def main():
               "new-project requirements.txt/package.json missing (C1 step 15)")
 
     # 9) COV-9 — Modify-Existing tasks: baseline verdict recorded on disk (COV-9)
+    group("9")
     #    State-skip is a Class DOC license; CONFIG/CODE run the baseline (§V11.3) —
     #    their skip must name a mid-task escalation, never "documentation-only".
     if existing:
@@ -572,18 +605,21 @@ def main():
               "or name an escalation (§V11.3)")
 
     # 10) A4.7b — workflow traces cited in the log must exist >0 bytes (A4.7b)
+    group("10")
     for wf in re.findall(r"tests/workflows/(\S+?\.trace\.log)", vl):
         p = tests / "workflows" / wf
         check(p.exists() and p.stat().st_size > 0,
               f"workflow trace claimed but missing/empty: tests/workflows/{wf} (A4.7b)")
 
     # 11) A4.1 — video/audio evidence cited in the log must exist >0 bytes (A4.1 Step 2/3)
+    group("11")
     for m in re.findall(r"tests/(\S+\.(?:webm|wav|mp4|mp3))", vl):
         p = tests / m
         check(p.exists() and p.stat().st_size > 0,
               f"media evidence claimed but missing/empty: tests/{m} (A4.1)")
 
     # 12) FAIL diagnosis clause — every failed iteration must carry its diagnosis
+    group("12")
     #     (A4.1 Step 4 — a retry without its diagnosis is the same attempt again)
     for i, line in enumerate(vl.splitlines(), 1):
         if re.match(r"^- iter \d+ FAIL:", line.strip()):
@@ -591,6 +627,7 @@ def main():
                   f"verification_log.md line {i}: FAIL entry lacks `diagnosis:` clause (A4.1 Step 4)")
 
     # 12b) diagnosis substance (log-format lint) — the diagnosis must be one
+    group("12b")
     #      falsifiable clause, not a placeholder token (§A4.1 Step 4). The
     #      capture runs to the `| changed:` field (not the first `|`) so a
     #      diagnosis mentioning alternation is not truncated into a false
@@ -604,28 +641,33 @@ def main():
                       f"verification_log.md line {i}: FAIL diagnosis is a placeholder — one falsifiable clause required (A4.1 Step 4 log lint)")
 
     # 13) claim-without-coverage — a verification claim must state what it covered
+    group("13")
     #     (A4.4 Gate Function — "verified" without a stated scope is not a result)
     for i, snippet in claim_without_coverage(vl):
         check(False,
               f"verification_log.md line {i}: claim without stated coverage — {snippet!r} (A4.4 claim rule)")
 
     # 14) secret scan — the change-wave diff / untracked files must not ADD
+    group("14")
     #     credential-looking lines (.md warn-only; placeholder-marked exempt)
     s14_fails, s14_warns = secret_scan(root, vl)
     for w in s14_warns:
-        print("WARN " + w)
+        warn(w)
     for f in s14_fails:
         check(False, f)
 
     # 15) test-change guard — removed test assertions need a logged reason
+    group("15")
     for f in test_change_guard(root, vl):
         check(False, f)
 
     # 16) risk-tier — risk-tier code paths require the A4.9 review package
+    group("16")
     for f in risk_tier(root):
         check(False, f)
 
     # 19) working-note lifecycle (--final only) — the task working memory is a
+    group("19")
     #     scratch artifact: distilled into memory/ (A7.9) and deleted BEFORE
     #     the completion table; a leftover means an undistilled lesson or a
     #     zombie state file leaking into the next task (§A7.15)
@@ -634,6 +676,7 @@ def main():
               "tests/working_note.md still present at completion — distill into memory/ (A7.9) and delete it first (§A7.15 working-note lifecycle)")
 
     # 20) working-note creation side (§A7.15) — group 19 checks the note is
+    group("20")
     #     GONE at completion; this group checks it EXISTED during the work.
     #     Fence-aware (a quoted example launders nothing) and scoped to the
     #     LAST ITER-BEARING block — a trailing non-task `## ` heading must not
@@ -662,13 +705,20 @@ def main():
                   "or a stated `- working-note: na (<why>)` (§A7.15 creation side)")
 
     if GIT_TIMEOUT:
-        print("WARN groups 14-16: a git call timed out — content gates ran "
-              "on partial data (fail-open); re-run to confirm")
-
+        warn("groups 14-16: a git call timed out — content gates ran "
+             "on partial data (fail-open); re-run to confirm")
+
+    all_fails = list(FAILS) + [{"code": CUR_GROUP, "severity": "warn", "detail": w} for w in WARN_LINES]
+    if args.json:
+        ok = not FAILS  # warns never flip ok (advisory by definition)
+        print(json.dumps({"ok": ok, "passes": PASSES, "fails": all_fails}))
+        sys.exit(0 if ok else 1)
+    for w in WARN_LINES:
+        print("WARN " + w)
     if FAILS:
         print("ASSERT FAILURES (%d):" % len(FAILS))
         for f in FAILS:
-            print("  - " + f)
+            print("  - " + f["detail"])
         sys.exit(1)
     print(f"assert_artifacts.py: all {PASSES} checks pass (exit 0)")
 
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index ed05a1b..c8e9011 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -8,7 +8,8 @@
 // informational (printed, not failed) — it exists to tune regexes.
 
 import { execFileSync } from "node:child_process"
-import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
+import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs"
+import os from "node:os"
 import { pathToFileURL } from "node:url"
 import path from "node:path"
 
@@ -43,6 +44,10 @@ function newFixture(name) {
   const root = path.join(TMP, name)
   rmSync(root, { recursive: true, force: true })
   for (const d of ["tests/workflows", "memory", "script/linux"]) mkdirSync(path.join(root, d), { recursive: true })
+  // D1 project gate (2026-10-15): fixtures are vibeweaver-ACTIVE projects —
+  // the loop-guard runs only with tests/acceptance.md present or the skill
+  // activated. Tests probing the inactive state build their own fixture.
+  write(root, "tests/acceptance.md", "> cap=5  stall=3×\n1. fixture\n")
   return root
 }
 
@@ -614,8 +619,11 @@ async function latchRed(plugin, sessionId, root) {
 // callers asserting a block must check for GATE-BLOCKED, so an unexpected
 // error (test bug) can never masquerade as a pass.
 async function tryWrite(plugin, root, relPath, sessionId) {
+  // "RAW:" prefix bypasses path.join normalization — the adversarial path
+  // (tests/../src/a.js) must reach the plugin exactly as a hostile tool arg.
+  const filePath = relPath.startsWith("RAW:") ? root + "/" + relPath.slice(4) : path.join(root, relPath)
   try {
-    await plugin["tool.execute.before"]({ tool: "write", sessionID: sessionId, args: { filePath: path.join(root, relPath) } })
+    await plugin["tool.execute.before"]({ tool: "write", sessionID: sessionId, args: { filePath } })
     return true
   } catch (e) {
     return e.message
@@ -631,8 +639,9 @@ async function tryWrite(plugin, root, relPath, sessionId) {
   const aResult = await tryWrite(plugin, root, "src/a.ts", "ses_t16_a")
   const aBlocked = typeof aResult === "string" && /GATE-BLOCKED/.test(aResult)
   rec("T16 latching session stays blocked (in-session teeth)", aBlocked, aBlocked ? "A blocked" : "A NOT blocked — teeth lost: " + aResult)
-  const bAllowed = (await tryWrite(plugin, root, "src/b.ts", "ses_t16_b")) === true
-  rec("T16 different session write auto-releases latch", bAllowed, bAllowed ? "takeover unblocked" : "deadlock — B still blocked")
+  const bResult = await tryWrite(plugin, root, "src/b.ts", "ses_t16_b")
+  const bBlocked = typeof bResult === "string" && /GATE-BLOCKED/.test(bResult)
+  rec("T16 different session write does NOT release latch (D3: stale-session release removed)", bBlocked, bBlocked ? "takeover blocked — lock survives foreign writes" : "LATCH LOST on foreign write: " + bResult)
 }
 
 // ---- T17: nested test dir (dev/tests/) stays writable while self-RED ----
@@ -670,21 +679,26 @@ async function tryWrite(plugin, root, relPath, sessionId) {
 {
   const root = newFixture("t19-trail")
   write(root, "tests/verification_log.md", "placeholder — no iter entries\n")
+  write(root, "t19-config.json", JSON.stringify({ redTtlHours: -1 })) // force-expire (age > -1h): avoids the age=0 ms race of 0
   const plugin = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: root })
   const emit = (type, props) => plugin.event({ event: { type, properties: props } })
   // A latches RED.
   await emit("message.part.updated", { sessionID: "ses_t19_a", part: { id: "k1", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
   await emit("message.part.updated", { sessionID: "ses_t19_a", part: { id: "t1", type: "text", text: "Verifier: mm-sensor [image]\n[Verification Gate] Verifier: mm-sensor [image] | Loop executed: yes | Iterations: 1" } })
   await emit("session.idle", { sessionID: "ses_t19_a" })
-  // B loads the skill; B's write releases A's latch; B then reports.
+  // D3: a foreign write alone no longer releases (T16 pins that). Exercise the
+  // release JOURNAL through a legitimate reason — redTtlHours:0 expires the
+  // latch at B's write (ttl-expiry), and B's report surfaces the trail.
   await emit("message.part.updated", { sessionID: "ses_t19_b", part: { id: "k2", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
+  process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root, "t19-config.json")
   const bAllowed = (await tryWrite(plugin, root, "src/b.ts", "ses_t19_b")) === true
+  delete process.env.VIBEWEAVER_AUDIT_CONFIG
   await emit("message.part.updated", { sessionID: "ses_t19_b", part: { id: "t2", type: "text", text: "[Verification Gate] Verifier: direct read | Loop executed: no | Iterations: 0" } })
   await emit("session.idle", { sessionID: "ses_t19_b" })
   const sp = path.join(root, ".vibeweaver", "audit-state.json")
   const st = JSON.parse(readFileSync(sp, "utf8"))
   const rel = st.roots[root] && st.roots[root].redReleases
-  rec("T19 release recorded in state (redReleases)", bAllowed && Array.isArray(rel) && rel.length >= 1, `releases=${rel ? rel.length : 0}`)
+  rec("T19 release recorded in state (redReleases)", bAllowed && Array.isArray(rel) && rel.length >= 1 && rel[rel.length - 1].reason === "ttl-expiry", `releases=${rel ? rel.length : 0} last=${rel && rel.length ? rel[rel.length - 1].reason : "none"}`)
   const report = existsSync(path.join(root, "tests", "gate_audit.md")) ? readFileSyncSafe(path.join(root, "tests", "gate_audit.md")) : ""
   rec("T19 release trail surfaced in report footer", /## Stale RED releases/.test(report), /## Stale RED releases/.test(report) ? "footer present" : "footer missing")
 }
@@ -1466,10 +1480,15 @@ async function tryWrite(plugin, root, relPath, sessionId) {
   await latchRed(plugin, "ses_t30", root)
   // Age the latch 1h on disk and reload it into a fresh machine instance,
   // so a ts refresh (Date.now()) is unambiguous even within one millisecond.
+  // The acceptance.md is backdated BEFORE the aged latch ts: this scenario is
+  // "same task still open" — a pre-latch acceptance must never look like the
+  // new-task release key (its mtime is compared against latch.ts).
   const sp = path.join(root, ".vibeweaver", "audit-state.json")
   const st0 = JSON.parse(readFileSync(sp, "utf8"))
   st0.roots[root].red.ts = Date.now() - 3_600_000
   writeFileSync(sp, JSON.stringify(st0))
+  const old = new Date(Date.now() - 2 * 3600 * 1000)
+  utimesSync(path.join(root, "tests", "acceptance.md"), old, old)
   const plugin2 = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: root })
   const ts0 = JSON.parse(readFileSync(sp, "utf8")).roots[root].red.ts
   // idle on the RELOADED machine (it holds the aged latch); plugin1's
@@ -1482,8 +1501,13 @@ async function tryWrite(plugin, root, relPath, sessionId) {
     !!st1.red && st1.red.ts === ts0,
     st1.red ? (st1.red.ts === ts0 ? "ts preserved" : `ts refreshed ${ts0} -> ${st1.red.ts}`) : "latch vanished"
   )
-  // A different session takes over; then the original session idles again.
+  // A different session takes over after a legal release (D3: foreign writes
+  // don't release — redTtlHours:-1 force-expires the latch); then the original
+  // session idles again — the released latch must NOT resurrect.
+  write(root, "t30-config.json", JSON.stringify({ redTtlHours: -1 }))
+  process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root, "t30-config.json")
   await tryWrite(plugin2, root, "src/b.ts", "ses_t30_b")
+  delete process.env.VIBEWEAVER_AUDIT_CONFIG
   await emit2("session.idle", { sessionID: "ses_t30" })
   const st2 = JSON.parse(readFileSync(sp, "utf8")).roots[root]
   rec(
@@ -1529,12 +1553,16 @@ async function tryWrite(plugin, root, relPath, sessionId) {
   write(root, "tests/verification_log.md", "placeholder — no iter entries\n")
   const plugin = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: root })
   const emit = (type, props) => plugin.event({ event: { type, properties: props } })
-  // A latches RED; B takes over (release, durable by design); then B emits
-  // ITS OWN completion claim and fails the same template checks. The
+  // A latches RED; B takes over after a LEGAL release (redTtlHours:0 expires
+  // the latch — D3 removed the foreign-write release, T16 pins that); then B
+  // emits ITS OWN completion claim and fails the same template checks. The
   // signature is identical (template-driven BAD set) but it belongs to a
   // DIFFERENT session's genuine fresh audit — it must re-latch.
   await latchRed(plugin, "ses_t32_a", root)
+  write(root, "t32-config.json", JSON.stringify({ redTtlHours: -1 }))
+  process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root, "t32-config.json")
   await tryWrite(plugin, root, "src/b.ts", "ses_t32_b")
+  delete process.env.VIBEWEAVER_AUDIT_CONFIG
   await emit("message.part.updated", { sessionID: "ses_t32_b", part: { id: "k2", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
   await emit("message.part.updated", { sessionID: "ses_t32_b", part: { id: "t9", type: "text", text: "[Verification Gate] Verifier: mm-sensor [image] | Loop executed: yes | Iterations: 1 | assert_artifacts.py: pass=13/fail=0 | covenant_recall: pass | memory_gate: pass | HARD-GATE-1: NO-TEST-NO-DONE=pass | HARD-GATE-2: SCRIPT-ONLY=pass" } })
   await emit("session.idle", { sessionID: "ses_t32_b" })
@@ -1628,7 +1656,11 @@ async function tryWrite(plugin, root, relPath, sessionId) {
   await emit33("message.part.updated", { sessionID: "ses_t33_a", part: { id: "t1", type: "text", text: "Verifier: mm-sensor [image]\n[Verification Gate] Verifier: mm-sensor [image] | Loop executed: yes | Iterations: 1" } })
   await emit33("session.idle", { sessionID: "ses_t33_a" })
   await emit33("message.part.updated", { sessionID: "ses_t33_b", part: { id: "k2", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
+  // legal release (D3: foreign writes don't release) — redTtlHours:0
+  write(root33, "t33-config.json", JSON.stringify({ redTtlHours: -1 }))
+  process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root33, "t33-config.json")
   const released33 = (await tryWrite(plugin33, root33, "src/b.ts", "ses_t33_b")) === true
+  delete process.env.VIBEWEAVER_AUDIT_CONFIG
   await emit33("message.part.updated", { sessionID: "ses_t33_b", part: { id: "t2", type: "text", text: "[Verification Gate] Verifier: direct read | Loop executed: no | Iterations: 0" } })
   await emit33("session.idle", { sessionID: "ses_t33_b" })
   const report33 = existsSync(path.join(root33, "tests", "gate_audit.md")) ? readFileSyncSafe(path.join(root33, "tests", "gate_audit.md")) : ""
@@ -1636,7 +1668,7 @@ async function tryWrite(plugin, root, relPath, sessionId) {
     "T33e integration: after a real release cycle the prior render's line is still in gate_audit.md",
     released33 &&
       report33.split(oldLine).length - 1 === 1 &&
-      /released: latched RED \(BAD=\d+, session ses_t33_a\) → cleared via stale-session/.test(report33),
+      /released: latched RED \(BAD=\d+, session ses_t33_a\) → cleared via ttl-expiry/.test(report33),
     released33 ? (report33.includes(oldLine) ? "preserved once + state line present" : "LOST — the state cap dropped it from the render") : "release flow broke"
   )
 }
@@ -2747,6 +2779,217 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   }
 }
 
+// =====================================================================
+// T36 — D2 self-lock (PLAN §2 D2, BLINDSPOTS BL-9): corrective prompts
+// carry NO completion-marker literals; completion analysis is
+// assistant-only + plugin-injected-message-excluded.
+// =====================================================================
+{
+  const markerFree = (s) => !/\[Verification Gate\]/.test(s) && !/\|\s*#\s*\|\s*Problem\s*\|/.test(s) && !/HARD-GATE-[12]/.test(s)
+  const root36 = newFixture("t36-selflock")
+  write(root36, "tests/verification_log.md", "placeholder — no iter entries\n")
+  const calls = { abort: 0, prompts: [] }
+  const plugin36 = await VibeweaverAudit({
+    client: {
+      app: { log: async () => {} },
+      session: {
+        abort: async () => {
+          calls.abort++
+        },
+        prompt: async (args) => {
+          const parts = args && args.body && args.body.parts
+          calls.prompts.push((parts && parts[0] && parts[0].text) || "")
+        },
+      },
+    },
+    directory: root36,
+  })
+  const emitPart = (sid, part) => plugin36.event({ event: { type: "message.part.updated", properties: { sessionID: sid, part } } })
+  // branch 1: noop-bash
+  for (let i = 0; i < 4; i++) await emitPart("ses_t36a", { id: `n${i}`, type: "tool", tool: "bash", state: { status: "completed", input: { command: `echo "n${i}"` } } })
+  // branch 2: identical-tool-run
+  for (let i = 0; i < 4; i++) await emitPart("ses_t36b", { id: `i${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: "/tmp/same.txt" } } })
+  // branch 3: tool-frequency
+  for (let i = 0; i < 20; i++) await emitPart("ses_t36c", { id: `f${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/f${i}.txt` } } })
+  // branch 4 (default): sequence wall
+  await emitPart("ses_t36d", { id: "sq", type: "text", text: Array.from({ length: 14 }, (_, i) => String(100 + i)).join("\n") + "\n" })
+  const kinds = ["noop-bash", "identical-tool-run", "tool-frequency", "default/sequence"]
+  rec("T36a corrective prompts captured for 4 finding kinds", calls.prompts.length === 4, `prompts=${calls.prompts.length} abort=${calls.abort}`)
+  calls.prompts.forEach((p, i) => {
+    rec(`T36b ${kinds[i]} prompt carries NO completion-marker literal`, markerFree(p), p.slice(0, 120))
+    rec(`T36b ${kinds[i]} prompt still demands the completion output`, /completion output|final completion/i.test(p), p.slice(0, 120))
+  })
+  // branch 5: runaway (turn ceiling) — ~80KB of non-periodic assistant text
+  {
+    const WORDS = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta"]
+    const blob = Array.from({ length: 4200 }, (_, i) => `${WORDS[i % 8]}-${i} payload`).join("\n")
+    await emitPart("ses_t36e", { id: "run", type: "text", text: blob })
+    const p = calls.prompts[calls.prompts.length - 1] || ""
+    rec("T36c runaway prompt captured and marker-free", calls.prompts.length === 5 && markerFree(p), `prompts=${calls.prompts.length} head=${p.slice(0, 80)}`)
+    rec("T36c runaway prompt still demands the completion output", /completion output|final completion/i.test(p), p.slice(0, 120))
+  }
+
+  // ---- T36d/e: fed-back marker text must NOT enter completion analysis ----
+  const gateText = [
+    "Verifier: mm-sensor [image]",
+    "[Verification Gate] Verifier: mm-sensor [image] | Loop executed: yes | Iterations: 1 | assert_artifacts.py: pass=13/fail=0 | covenant_recall: pass | memory_gate: pass | HARD-GATE-1: NO-TEST-NO-DONE=pass | HARD-GATE-2: SCRIPT-ONLY=pass",
+  ].join("\n")
+  {
+    const root36f = newFixture("t36-fb-user")
+    write(root36f, "tests/verification_log.md", "placeholder — no iter entries\n")
+    const plugin36f = await VibeweaverAudit({ client: { app: { log: async () => {} }, session: { abort: async () => {}, prompt: async () => {} } }, directory: root36f })
+    const emit = (type, props) => plugin36f.event({ event: { type, properties: props } })
+    await emit("message.part.updated", { sessionID: "ses_t36f", part: { id: "k1", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
+    await emit("message.updated", { sessionID: "ses_t36f", info: { id: "m_u", role: "user" } })
+    await emit("message.part.updated", { sessionID: "ses_t36f", part: { id: "p_u", type: "text", messageID: "m_u", text: gateText } })
+    await emit("session.idle", { sessionID: "ses_t36f" })
+    const st = JSON.parse(readFileSync(path.join(root36f, ".vibeweaver", "audit-state.json"), "utf8")).roots[root36f] || {}
+    rec("T36d user-fed gate-line text does NOT trigger the completion audit (no latch)", st.red == null, `red=${JSON.stringify(st.red)}`)
+  }
+  {
+    const root36g = newFixture("t36-fb-inj")
+    write(root36g, "tests/verification_log.md", "placeholder — no iter entries\n")
+    const plugin36g = await VibeweaverAudit({ client: { app: { log: async () => {} }, session: { abort: async () => {}, prompt: async () => {} } }, directory: root36g })
+    const emit = (type, props) => plugin36g.event({ event: { type, properties: props } })
+    await emit("message.part.updated", { sessionID: "ses_t36g", part: { id: "k1", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
+    await emit("message.part.updated", { sessionID: "ses_t36g", part: { id: "p_i", type: "text", text: "[loop-guard] " + gateText } })
+    await emit("session.idle", { sessionID: "ses_t36g" })
+    const st = JSON.parse(readFileSync(path.join(root36g, ".vibeweaver", "audit-state.json"), "utf8")).roots[root36g] || {}
+    rec("T36e plugin-injected [loop-guard] marker text does NOT trigger the completion audit", st.red == null, `red=${JSON.stringify(st.red)}`)
+  }
+  {
+    const root36h = newFixture("t36-fb-ctrl")
+    write(root36h, "tests/verification_log.md", "placeholder — no iter entries\n")
+    const plugin36h = await VibeweaverAudit({ client: { app: { log: async () => {} }, session: { abort: async () => {}, prompt: async () => {} } }, directory: root36h })
+    const emit = (type, props) => plugin36h.event({ event: { type, properties: props } })
+    await emit("message.part.updated", { sessionID: "ses_t36h", part: { id: "k1", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
+    await emit("message.part.updated", { sessionID: "ses_t36h", part: { id: "p_a", type: "text", text: gateText } })
+    await emit("session.idle", { sessionID: "ses_t36h" })
+    const st = JSON.parse(readFileSync(path.join(root36h, ".vibeweaver", "audit-state.json"), "utf8")).roots[root36h] || {}
+    rec("T36f genuine assistant gate-line STILL triggers the completion audit (control)", !!st.red, `red=${JSON.stringify(st.red)}`)
+  }
+}
+
+// =====================================================================
+// T37 — D3 lock bypass (PLAN §2 D3, BLINDSPOTS BL-5/6/7): path
+// normalization before the tests/-prefix check + write-target realpath.
+// =====================================================================
+{
+  const root37 = newFixture("t37-traversal")
+  write(root37, "tests/verification_log.md", "placeholder — no iter entries\n")
+  mkdirSync(path.join(root37, "src"), { recursive: true })
+  const plugin37 = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: root37 })
+  await latchRed(plugin37, "ses_t37", root37)
+  const esc = await tryWrite(plugin37, root37, "RAW:tests/../src/a.js", "ses_t37")
+  const escBlocked = typeof esc === "string" && /GATE-BLOCKED/.test(esc)
+  rec("T37a tests/../src/a.js escape write is BLOCKED under RED (PoC)", escBlocked, escBlocked ? "traversal blocked" : "ESCAPED: " + esc)
+  const newEv = await tryWrite(plugin37, root37, "tests/evidence_new/shot.png", "ses_t37")
+  rec("T37b new-file write under tests/ stays allowed (evidence path, PoC-safe)", newEv === true, newEv === true ? "evidence path open" : "deadlocked: " + newEv)
+  try {
+    rmSync(path.join(root37, "src", "linktarget"), { force: true })
+    mkdirSync(path.join(root37, "src", "linktarget"), { recursive: true })
+    rmSync(path.join(root37, "tests", "lnk"), { force: true })
+    execFileSync("ln", ["-s", path.join(root37, "src", "linktarget"), path.join(root37, "tests", "lnk")])
+    const sym = await tryWrite(plugin37, root37, "tests/lnk/evil.js", "ses_t37")
+    const symBlocked = typeof sym === "string" && /GATE-BLOCKED/.test(sym)
+    rec("T37c symlinked tests/ dir pointing at src/ is NOT an evidence path", symBlocked, symBlocked ? "symlink escape blocked" : "ESCAPED via symlink: " + sym)
+  } catch (e) {
+    rec("T37c symlinked tests/ dir pointing at src/ is NOT an evidence path", false, "fixture error: " + e.message)
+  }
+}
+
+// =====================================================================
+// T38 — D1 loop-guard scope + corpus gate (PLAN §2 D1, BLINDSPOTS BL-8):
+// project gate (acceptance.md or skill activated), assistant-only corpus
+// (user messages / code fences excluded), tool result-summary identity.
+// =====================================================================
+{
+  // T38a — ordinary directory: zero behavior, zero writes.
+  // The fixture lives under the OS tmpdir with a CLEAN ancestor chain: findProjectRoot
+  // walks upwards, and a stray tests/verification_log.md in a shared /tmp parent
+  // (left by other harnesses) would make every child look vibeweaver-active.
+  const root38 = path.join(os.tmpdir(), "t38-ordinary-" + process.pid)
+  rmSync(root38, { recursive: true, force: true })
+  mkdirSync(path.join(root38, "src"), { recursive: true })
+  const calls38 = { abort: 0, prompts: 0 }
+  const plugin38 = await VibeweaverAudit({
+    client: {
+      app: { log: async () => {} },
+      session: { abort: async () => { calls38.abort++ }, prompt: async () => { calls38.prompts++ } },
+    },
+    directory: root38,
+  })
+  await plugin38.event({ event: { type: "message.part.updated", properties: { sessionID: "ses_t38", part: { id: "t0", type: "text", text: "degenerate line text here\n".repeat(4) } } } })
+  await plugin38.event({ event: { type: "session.idle", properties: { sessionID: "ses_t38" } } })
+  rec("T38a ordinary dir (no acceptance.md, no skill) -> loop-guard silent", calls38.abort === 0 && calls38.prompts === 0, `abort=${calls38.abort} prompts=${calls38.prompts}`)
+  rec("T38a ordinary dir -> no .vibeweaver/ state written (zero behavior)", !existsSync(path.join(root38, ".vibeweaver")), existsSync(path.join(root38, ".vibeweaver")) ? "state dir created" : "no writes")
+
+  // T38b — same degeneration with the vibeweaver skill activated: fires
+  const root38b = newFixture("t38-skillgate")
+  rmSync(path.join(root38b, "tests", "acceptance.md"), { force: true }) // skill-only gate: no acceptance.md yet
+  write(root38b, "tests/verification_log.md", "placeholder — no iter entries\n")
+  const calls38b = { abort: 0 }
+  const plugin38b = await VibeweaverAudit({
+    client: {
+      app: { log: async () => {} },
+      session: { abort: async () => { calls38b.abort++ }, prompt: async () => {} },
+    },
+    directory: root38b,
+  })
+  await plugin38b.event({ event: { type: "message.part.updated", properties: { sessionID: "ses_t38b", part: { id: "k1", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } } } })
+  await plugin38b.event({ event: { type: "message.part.updated", properties: { sessionID: "ses_t38b", part: { id: "t0", type: "text", text: "degenerate line text here\n".repeat(4) } } } })
+  rec("T38b skill-activated session (no acceptance.md yet) -> guard fires", calls38b.abort === 1, `abort=${calls38b.abort}`)
+
+  // T38c-f — corpus gate on the text channel
+  const root38c = newFixture("t38-corpus")
+  write(root38c, "tests/verification_log.md", "placeholder — no iter entries\n")
+  const calls38c = { abort: 0, prompts: [] }
+  const plugin38c = await VibeweaverAudit({
+    client: {
+      app: { log: async () => {} },
+      session: { abort: async () => { calls38c.abort++ }, prompt: async (a) => { const p = a && a.body && a.body.parts; calls38c.prompts.push((p && p[0] && p[0].text) || "") } },
+    },
+    directory: root38c,
+  })
+  const emit38 = (type, props) => plugin38c.event({ event: { type, properties: props } })
+  const sid38 = "ses_t38c"
+  await emit38("message.part.updated", { sessionID: sid38, part: { id: "k1", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
+  await emit38("message.updated", { sessionID: sid38, info: { id: "m_u1", role: "user" } })
+  await emit38("message.part.updated", { sessionID: sid38, part: { id: "p_u1", type: "text", messageID: "m_u1", text: "quoted block from the user\n".repeat(6) } })
+  rec("T38c user-role message with repeated lines -> NO finding (user corpus excluded)", calls38c.abort === 0, `abort=${calls38c.abort}`)
+  await emit38("message.part.updated", { sessionID: sid38, part: { id: "p_c1", type: "text", text: "here is the generated code:\n```\nrepeated code line here\nrepeated code line here\nrepeated code line here\nrepeated code line here\n```\ndone\n" } })
+  rec("T38d assistant code fence with repeated lines -> NO finding (fences stripped)", calls38c.abort === 0, `abort=${calls38c.abort}`)
+  await emit38("message.part.updated", { sessionID: sid38, part: { id: "p_a1", type: "text", text: "degenerate line text here\n".repeat(4) } })
+  rec("T38e assistant plain repeated lines -> finding fires (control)", calls38c.abort === 1, `abort=${calls38c.abort}`)
+
+  // T38f/g — tool channel result-summary identity
+  const root38d = newFixture("t38-toolres")
+  write(root38d, "tests/verification_log.md", "placeholder — no iter entries\n")
+  const calls38d = { abort: 0 }
+  const plugin38d = await VibeweaverAudit({
+    client: { app: { log: async () => {} }, session: { abort: async () => { calls38d.abort++ }, prompt: async () => {} } },
+    directory: root38d,
+  })
+  const emitTool = (sid, id, output) =>
+    plugin38d.event({ event: { type: "message.part.updated", properties: { sessionID: sid, part: { id, type: "tool", tool: "bash", state: { status: "completed", input: { command: "git status" }, output } } } } })
+  for (let i = 0; i < 4; i++) await emitTool("ses_t38f", `g${i}`, `working tree state line ${i} DIFFERS`)
+  rec("T38f identical args but DIFFERENT results -> NO finding (polling is progress)", calls38d.abort === 0, `abort=${calls38d.abort}`)
+  for (let i = 0; i < 4; i++) await emitTool("ses_t38g", `h${i}`, "working tree clean\n")
+  rec("T38g identical args and identical results -> finding fires (true loop)", calls38d.abort === 1, `abort=${calls38d.abort}`)
+}
+
+// =====================================================================
+// T39 — source hygiene (PLAN §2 D5): plugin/core sources contain no
+// control characters (NUL/0x01 sentinels make rg treat files as binary).
+// =====================================================================
+{
+  for (const f of ["vibeweaver-audit.js", "vibeweaver-gate.js", "scripts/vibeweaver-audit-core.js"]) {
+    const src = readFileSync(path.resolve(import.meta.dirname, "..", f), "utf8")
+    const bad = /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(src)
+    rec(`T39 ${f} contains no control characters (rg-searchable)`, !bad, bad ? "control byte present" : "clean")
+  }
+}
+
 // ---------- summary ----------
 console.log("\n=== SUMMARY ===")
 console.log(`fixture checks: ${results.length}, failures: ${failures}${skips ? `, skipped: ${skips}` : ""}`)
diff --git a/scripts/scan_secrets.py b/scripts/scan_secrets.py
index 20c5c6b..ac6a331 100644
--- a/scripts/scan_secrets.py
+++ b/scripts/scan_secrets.py
@@ -2,11 +2,14 @@
 """scan_secrets.py — best-effort secret scan over a git diff or file list.
 
 Usage:
-  python3 scripts/scan_secrets.py                 # scan `git diff <base>..HEAD` added lines
+  python3 scripts/scan_secrets.py                 # scan `git diff HEAD` added lines (wave diff)
   python3 scripts/scan_secrets.py --diff BASE..HEAD
   python3 scripts/scan_secrets.py --files path1 path2 ...
-  python3 scripts/scan_secrets.py --all PATH      # scan every text file under PATH
+  python3 scripts/scan_secrets.py --all PATH      # scan every text file under PATH (working tree)
 
+W3 (2026-10-15): the completion checklist runs BOTH named checks — the diff
+scan (what this wave added) and `--all .` (what older waves swept in). A clean
+diff proves nothing about pre-committed keys.
 Exit 0 = clean. Exit 1 = findings (each printed as `FINDING <path>:<line>: <rule>`).
 Best-effort only — a clean run is NOT proof that no secret exists (asymmetry
 rule: establish absence with a named check, and this is one named check).
@@ -17,11 +20,18 @@ import subprocess
 import sys
 from pathlib import Path
 
+# C3c (2026-10-15): rule table aligned with gitleaks (72977e4/ddcc753) —
+# modern OpenAI/Anthropic key shapes carry hyphenated segments the old
+# `sk-(?:ant-)?[A-Za-z0-9]{20,}` missed (sk-ant-api03-/sk-proj-). The
+# lookbehind keeps `disk-usage-...` from matching `sk-usage-...`.
 RULES = [
     ("aws-access-key-id", re.compile(r"AKIA[0-9A-Z]{16}")),
     ("github-token", re.compile(r"gh[pousr]_[A-Za-z0-9]{36,}")),
     ("slack-token", re.compile(r"xox[baprs]-[A-Za-z0-9-]{10,}")),
-    ("openai-anthropic-key", re.compile(r"sk-(?:ant-)?[A-Za-z0-9]{20,}")),
+    ("openai-anthropic-key", re.compile(
+        r"(?<![A-Za-z0-9])sk-(?:proj-|svcacct-|admin-|ant-api\d{2}-|ant-admin\d{2}-|ant-oat\d{2}-|ant-)[A-Za-z0-9_\-]{16,}"
+        r"|(?<![A-Za-z0-9])sk-[A-Za-z0-9]{20,}"
+        r"|sk-[A-Za-z0-9_\-]{16,}T3BlbkFJ")),
     ("google-api-key", re.compile(r"AIza[0-9A-Za-z_-]{35}")),
     ("private-key-block", re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY")),
     ("jwt", re.compile(r"eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}")),
@@ -31,6 +41,16 @@ RULES = [
 
 ALLOW = re.compile(r"(?i)(example|placeholder|dummy|sample|redacted|\*\*\*|<[a-z_]+>|your[_-]|xxxx|changeme|test[_-]?key|fake)")
 
+TEXT_SUFFIXES = {".py", ".js", ".mjs", ".ts", ".json", ".toml", ".yaml", ".yml",
+                 ".sh", ".md", ".txt", ".cfg", ".ini", ".tf"}
+# TruffleHog's ".env suffix trap": Path(".env").suffix == "" — a bare .env is
+# matched by NAME (and .env.* variants), not by suffix.
+ENV_NAME = re.compile(r"^\.env($|\.)")
+
+
+def is_scannable(p: Path) -> bool:
+    return p.is_file() and (p.suffix in TEXT_SUFFIXES or bool(ENV_NAME.match(p.name)) or p.suffix == ".env")
+
 
 def scan_text(path: str, text: str, added_only: bool = False, prefix_len: int = 0):
     findings = []
@@ -81,8 +101,7 @@ def main():
             findings += scan_text(str(p), p.read_text(errors="replace"))
     if args.all:
         for p in Path(args.all).rglob("*"):
-            if p.is_file() and p.suffix in {".py", ".js", ".mjs", ".ts", ".json", ".toml", ".yaml", ".yml",
-                                            ".env", ".sh", ".md", ".txt", ".cfg", ".ini", ".tf", ".js"}:
+            if is_scannable(p):
                 findings += scan_text(str(p), p.read_text(errors="replace"))
 
     if findings:
diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
index 9f31edf..197245f 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -354,16 +354,36 @@ function safeToolName(name) {
   return String(name).replace(/[^A-Za-z0-9_.:-]/g, "").slice(0, 48) || "?"
 }
 
+// Result summary of one tool observation (D1-③, 2026-10-15): the capped
+// captured output. null = result unknown (status-only observation).
+function resultSummary(t) {
+  return t && typeof t.output === "string" && t.output ? t.output : null
+}
+
+// Identical args + IDENTICAL results is a true loop. Identical args with
+// DIFFERENT results is polling/retry-with-feedback (git status ×N) — the
+// result moved, so the repetition is progress, not degeneration (gemini-cli
+// "batch repetition = progress"; review D1 FP class). Unknown results keep
+// the legacy args-only identity (a missing output must never disarm the
+// detector — conservative in the FN direction only where we cannot look).
+function sameResultSummary(a, b) {
+  const ra = resultSummary(a)
+  const rb = resultSummary(b)
+  if (ra != null && rb != null) return ra === rb
+  return true
+}
+
 // Trailing run of DISTINCT identical tool calls in a tool-observation list
-// (`[{tool, args?|command?|filePath?|name?, pid?, truncated?}]`). Streaming
-// re-observations of the SAME tool part (same pid) count once. An unknown
-// args entry SKIPS only when its tool matches the run's tool (re-observation
-// shape); a different tool with unobserved args BREAKS the run, and a
-// MALFORMED entry (non-string tool) breaks it too (conservative). `pattern`
-// is FULLY values-free — tool name + key COUNT + argsLen, never key names
-// or values — because it is re-emitted inside the corrective prompt and the
-// host log (tool args carry untrusted content; even key names are an
-// injection surface — 2026-10-14 review). The count is the real full
+// (`[{tool, args?|command?|filePath?|name?, pid?, truncated?, output?}]`).
+// Streaming re-observations of the SAME tool part (same pid) count once. An
+// unknown args entry SKIPS only when its tool matches the run's tool
+// (re-observation shape); a different tool with unobserved args BREAKS the
+// run, and a MALFORMED entry (non-string tool) breaks it too (conservative).
+// Entries match on tool + canonical args AND a consistent result summary
+// (D1-③). `pattern` is FULLY values-free — tool name + key COUNT + argsLen,
+// never key names or values — because it is re-emitted inside the corrective
+// prompt and the host log (tool args carry untrusted content; even key names
+// are an injection surface — 2026-10-14 review). The count is the real full
 // trailing-run length, not the minRun floor.
 // Returns { kind: "identical-tool-run", pattern } | null.
 export function identicalToolRunFinding(tools, minRun = IDENTICAL_RUN_MIN) {
@@ -371,6 +391,7 @@ export function identicalToolRunFinding(tools, minRun = IDENTICAL_RUN_MIN) {
   const seenPid = new Set()
   let run = 0
   let lastId = null
+  let lastEntry = null
   let lastTool = ""
   let sample = ""
   for (let i = tools.length - 1; i >= 0; i--) {
@@ -395,9 +416,12 @@ export function identicalToolRunFinding(tools, minRun = IDENTICAL_RUN_MIN) {
     lastTool = tool
     if (lastId == null) {
       lastId = id
+      lastEntry = t
       sample = id
       run = 1
     } else if (id === lastId) {
+      if (!sameResultSummary(lastEntry, t)) break // same call, moved result = polling, not a loop
+      lastEntry = t
       run++
     } else {
       break // same tool, different args — not the identical run
diff --git a/tests/acceptance.md b/tests/acceptance.md
index 50fbd85..0655c8c 100644
--- a/tests/acceptance.md
+++ b/tests/acceptance.md
@@ -1,7 +1,12 @@
 > cap=5  stall=3×
 
-# Acceptance — 外部评审（vibeweaver-review 2026-10-14）× SOTA 改进方案设计（2026-10-15）
+# Acceptance — P0 实施（W1 D1–D5 + W3 git 安全）× 盲区修正（2026-10-15）
 
-1. 计划文档覆盖评审 B–I 全部发现项：每项含当前树现状核验（file:line 级证据或"不在本树"的命名说明）+ 至少一个具名 SOTA 来源 + 具体改法（含目标文件/机制）+ 可执行的验收判据，无 TBD/占位符。
-2. 每个工作流（W1–W6）给出 ≥2 个方案的对比与选择理由，且修复优先级/依赖构成可执行 roadmap（与评审 I 表逐项对照，差异点说明理由）。
-3. 文档自洽：SOTA 来源全部列明 URL 与要点；Design Gate B 四项检查（Placeholder scan · Internal consistency · Scope check · Ambiguity check）全部 pass 并写入文档。
+1. 盲区评估交付：`docs/PLAN_review_improvement_20261015.md` 附盲区清单（≥15 项，每项 = 发现证据 file:line + 处置决定 + 残留风险），且 P0 各项改法按盲区决定修正后实施（不照抄有缺陷的原文改法）。
+2. D2 自锁消除：`loopRecoveryText` 全分支不含可被完成判定/标记计数解析的字面量（`[Verification Gate]` 等）；完成判定只看 assistant 文本并剥离插件注入的 `[loop-guard]`/`[stop-guard]` 消息；对抗用例（干预提示回灌 → 不进完成审计/不落锁，正常完工 → 仍识别）通过。
+3. D3 锁绕过修复：他会话写入不再释放 latch（释放仅限同会话 post-latch `acceptance.md` 重写与 TTL）；受控写路径先规范化（resolve 父目录 + basename）再判 tests/ 前缀，`tests/../src/a.js` 越界写被拦；两个评审 PoC 对抗用例通过。
+4. W3 备份安全：COV-9 命令不再 `git add -A`（tracked-only + 空树 allow-empty；未跟踪文件永不入库）；含未跟踪 `.env` 的仓库跑 COV-9 后无任何提交含 `.env`，wave-scope 锚点（assert_artifacts `wave_diff_text` / audit-core 波次 diff）仍定位到波次 diff；SKILL/COMPLETION_GATE/REFERENCE/VERIFICATION_UPGRADES/assert_artifacts 多处文本同步为单一权威定义。
+5. D4 fail-closed：`assert_artifacts.py` 提供结构化输出（`--json`：`ok` + `fails[]` 各含 code/severity/detail）；gate 只认 exit code 与 severity，python3 缺失 / 脚本崩溃 / 超时 / 占位脚本 4 种"检查无法执行"场景全部 BLOCK；评审 5 场景（无 python3、Windows 占位、脚本崩溃、AWS 密钥、缺评审记录）全部 BLOCK；旧版 prose-only 副本的兼容/迁移策略写明且有测试。
+6. D5 性能与可检索：gate 检查结果按依赖集（脚本 + verification_log + acceptance + 证据文件清单）缓存且任一依赖变动即失效；memory glob 预算（模式长 ≤64、`*` 计数 ≤2、匹配超时跳过并记日志）；`vibeweaver-gate.js` 源文件不含 NUL/控制字节（`rg` 可搜）；自测新增"源文件无控制字符"断言。
+7. D1 作用域与语料门：loop-guard 仅在项目含 `tests/acceptance.md` 或本会话已加载 vibeweaver skill 时启用，普通目录全程零写入（不建 `.vibeweaver/`、不落会话原文）；检测语料只取 assistant 文本/推理（剔除用户消息、工具输出、代码围栏内容）；合成误报语料（≥8 项，覆盖评审所述误报形态）零误报且既有真实退化样本仍触发；tool 通道按 canonical args + 结果摘要一致判定（结果未知维持既有保守行为）。
+8. 回归门：`audit_selftest` / `mutation_sweep` / `test_assert_groups` 全绿，plugin_compat 失败集与基线相等（9 gate-v1 + C5k crash 不增长），`python3 tests/assert_artifacts.py --final` exit 0，全部证据落盘 `tests/`。
diff --git a/tests/assert_artifacts.py b/tests/assert_artifacts.py
index 1a64908..60852ca 100644
--- a/tests/assert_artifacts.py
+++ b/tests/assert_artifacts.py
@@ -15,7 +15,18 @@ and service-lifecycle (5) groups for the classes whose path card has no
 such risk."""
 import argparse, json, os, pathlib, re, subprocess, sys
 
-FAILS = []
+FAILS = []   # [{"code","severity","detail"}] — machine-readable per D4 (--json)
+WARN_LINES = []
+CUR_GROUP = "misc"
+
+
+def group(code: str):
+    global CUR_GROUP
+    CUR_GROUP = code
+
+
+def warn(msg: str):
+    WARN_LINES.append(msg)
 PASSES = 0
 GIT_TIMEOUT = False
 
@@ -245,11 +256,13 @@ def risk_tier(root):
     return []
 
 
-def check(ok: bool, msg: str):
+def check(ok: bool, msg: str, code: str = "", severity: str = "block"):
+    """D4 structured result: every failure carries code/severity/detail so the
+    gate keys on exit code + severity (never prose keywords)."""
     global PASSES
     PASSES += 1
     if not ok:
-        FAILS.append(msg)
+        FAILS.append({"code": code or CUR_GROUP, "severity": severity, "detail": msg})
 
 
 def read(p: pathlib.Path) -> str:
@@ -289,8 +302,14 @@ def main():
                     help="COV-13 task class (§V11): DOC N/A's memory + service-lifecycle groups; CONFIG N/A's memory when the log carries `- memory: na (<why>)`. Default: auto-detect from the `- class: <X> — <basis>` first entry of the task block in tests/verification_log.md")
     ap.add_argument("--final", action="store_true",
                     help="completion-time run (A4.4.1): additionally enforces group 19 — tests/working_note.md must be distilled+deleted (§A7.15). Mid-task / physical-gate runs omit this flag.")
+    ap.add_argument("--json", action="store_true",
+                    help="D4 machine-readable result: print ONLY {ok, passes, fails:[{code,severity,detail}]} on stdout (diagnostics on stderr)")
     args = ap.parse_args()
 
+    def info(msg=""):
+        # --json keeps stdout PURE JSON; diagnostics move to stderr
+        print(msg, file=sys.stderr if args.json else sys.stdout)
+
     root = pathlib.Path(__file__).resolve().parent.parent
 
     # --- project profile: declarative N/A for groups that are structurally
@@ -343,7 +362,7 @@ def main():
         skips.append("new-project gates N/A")
     if prof_name or skips or any(prof_cfg.get(k) is not None
                                  for k in ("no_service", "no_ui", "no_new_project")):
-        print("profile: " + (prof_name or "custom")
+        info("profile: " + (prof_name or "custom")
               + (" — " + "; ".join(skips) if skips else " — full gates"))
 
     tests = root / "tests"
@@ -368,6 +387,7 @@ def main():
     else:
         # flag-vs-log cross-check: a contradicting --class must not silently
         # disable the class's own gates (§V11.7 one class per task).
+        group("18")
         m_flag_log = re.findall(r"^-[ \t]*class:[ \t]*(DOC|CONFIG|CODE)\b", cur_block, re.M | re.I)
         if m_flag_log and m_flag_log[-1].upper() != cls:
             check(False, f"--class {cls} contradicts the log's `- class: {m_flag_log[-1].upper()}` "
@@ -418,11 +438,14 @@ def main():
 
     _uncovered = [p for p in _wave_assets
                   if not any(_named(p, l) and _line_ok(l) for l in _render_lines)]
+    # 17a) §V11.9 DOC-asset render gate (NO RENDER, NO DONE)
+    group("17a")
     if _uncovered:
         check(False, f"§V11.9 DOC-asset render gate: {_uncovered[0]} delivered without bound render "
                      "evidence — add `render: <asset> — <existing page images>` or `render: <asset> — "
                      "N/A (<missing tool>)` to the log (NO RENDER, NO DONE)")
     # 17b) §V11.9 exec-check: delivered office assets need the named
+    group("17b")
     # executable-behavior check recorded (vbaProject/PDF JS/macro sheet).
     _exec_lines = [l for l in cur_block.splitlines() if re.match(r"^[\s>*-]*\s*exec-check:", l, re.I)]
     _exec_uncovered = [p for p in _wave_assets
@@ -432,26 +455,30 @@ def main():
                      "executable-behavior check — add `exec-check: <asset> — clean` or "
                      "`exec-check: <asset> — escalated → Class CODE` (vbaProject.bin / PDF JS / macro sheet)")
     if cls:
-        print(f"class: {cls} — {cls_basis}"
+        info(f"class: {cls} — {cls_basis}"
               + ("; group 4 N/A (no lesson / docs-only wave)" if class_skip_memory else "")
               + ("; group 5 N/A (no service lifecycle in a DOC wave)" if class_skip_service else ""))
 
     # 1) verification_log — exists, has >=1 standard iteration entry (COV-1)
+    group("1")
     check(vl and len(vl.strip()) > 0, "tests/verification_log.md missing or empty (COV-1)")
     check(bool(re.search(r"^- iter \d+ (PASS|FAIL):", vl, re.M)),
           "verification_log.md has no `- iter N PASS/FAIL:` entries (A4.1 Step 4)")
 
     # 2) acceptance.md — exists, first line cap/stall stop-condition (COV-7)
+    group("2")
     check(bool(re.search(r"^>\s*cap=5\s+stall=3", acc, re.M)),
           "tests/acceptance.md missing first line `> cap=5  stall=3×` (COV-7)")
 
     # 3) screenshots cited in the log files must exist >0 bytes (A4.4)
+    group("3")
     for png in re.findall(r"tests/(\S+\.png)", vl + "\n" + acc):
         p = tests / png
         check(p.exists() and p.stat().st_size > 0,
               f"screenshot claimed but missing/empty: tests/{png} (A4.4)")
 
     # 4) memory — MEMORY.md + >=1 topic file + index pointers (A7.9/A7.10)
+    group("4")
     #    Class DOC / lesson-less CONFIG: N/A (§V11.3 lesson-triggered) —
     #    printed above as `class: … group 4 N/A` gate evidence.
     if not class_skip_memory:
@@ -467,6 +494,7 @@ def main():
                   "memory/: at least one topic file besides MEMORY.md (A7.9)")
 
     # 4b) trigger literal-prefix lint (§A7.16) — a trigger glob whose literal
+    group("4b")
     #     leading path no longer exists in the repo is a SILENT non-delivery
     #     (same failure class as a stale reference, A7.6 rule 8). Globs
     #     starting with `**` carry no literal prefix and are exempt. Runs
@@ -512,6 +540,7 @@ def main():
                           f"memory/{topic.name}: trigger {glob_pat!r} — literal prefix {prefix!r} no longer exists in the repo (stale trigger = silent non-delivery, §A7.16)")
 
     # 5) scripts — start/stop/restart (+ project_build unless no-UI) (A2/COV-2)
+    group("5")
     #    exec-bit is only meaningful on POSIX; on Windows .sh files ride along
     #    and only their existence is enforceable.
     #    Profiles (cli/library/web-static) skip this group — structurally N/A
@@ -533,6 +562,7 @@ def main():
             check(bp.exists(), "script/linux/project_build.sh missing (A2; use --backend-only if no UI)")
 
     # 6) git — new projects: repo exists with >=2 commits (C1 step 1/15, A9)
+    group("6")
     if not existing:
         try:
             r = subprocess.run(["git", "-C", str(root), "log", "--oneline"],
@@ -545,6 +575,7 @@ def main():
               f"new-project git repo needs >=2 commits (init + final); found {n_commits} (C1 step 1/15)")
 
     # 7) §A5 design docs — new projects (skipped with --existing) (A5 / C1 step 2)
+    group("7")
     if not existing:
         for doc in ["FLOW_DESIGN.html", "DATABASE_DESIGN.html", "BACKEND_DESIGN.html"]:
             check((root / doc).exists(), f"new-project design doc missing: {doc} (A5 / C1 step 2)")
@@ -553,6 +584,7 @@ def main():
                   "new-project design doc missing: PAGE_DESIGN.html (A5; use --backend-only if no UI)")
 
     # 8) README + requirements — new projects (skipped with --existing) (C1 step 15)
+    group("8")
     if not existing:
         check(any((root / n).exists() for n in ["README.md", "README.html"]),
               "new-project README.md/README.html missing (C1 step 15)")
@@ -560,6 +592,7 @@ def main():
               "new-project requirements.txt/package.json missing (C1 step 15)")
 
     # 9) COV-9 — Modify-Existing tasks: baseline verdict recorded on disk (COV-9)
+    group("9")
     #    State-skip is a Class DOC license; CONFIG/CODE run the baseline (§V11.3) —
     #    their skip must name a mid-task escalation, never "documentation-only".
     if existing:
@@ -572,18 +605,21 @@ def main():
               "or name an escalation (§V11.3)")
 
     # 10) A4.7b — workflow traces cited in the log must exist >0 bytes (A4.7b)
+    group("10")
     for wf in re.findall(r"tests/workflows/(\S+?\.trace\.log)", vl):
         p = tests / "workflows" / wf
         check(p.exists() and p.stat().st_size > 0,
               f"workflow trace claimed but missing/empty: tests/workflows/{wf} (A4.7b)")
 
     # 11) A4.1 — video/audio evidence cited in the log must exist >0 bytes (A4.1 Step 2/3)
+    group("11")
     for m in re.findall(r"tests/(\S+\.(?:webm|wav|mp4|mp3))", vl):
         p = tests / m
         check(p.exists() and p.stat().st_size > 0,
               f"media evidence claimed but missing/empty: tests/{m} (A4.1)")
 
     # 12) FAIL diagnosis clause — every failed iteration must carry its diagnosis
+    group("12")
     #     (A4.1 Step 4 — a retry without its diagnosis is the same attempt again)
     for i, line in enumerate(vl.splitlines(), 1):
         if re.match(r"^- iter \d+ FAIL:", line.strip()):
@@ -591,6 +627,7 @@ def main():
                   f"verification_log.md line {i}: FAIL entry lacks `diagnosis:` clause (A4.1 Step 4)")
 
     # 12b) diagnosis substance (log-format lint) — the diagnosis must be one
+    group("12b")
     #      falsifiable clause, not a placeholder token (§A4.1 Step 4). The
     #      capture runs to the `| changed:` field (not the first `|`) so a
     #      diagnosis mentioning alternation is not truncated into a false
@@ -604,28 +641,33 @@ def main():
                       f"verification_log.md line {i}: FAIL diagnosis is a placeholder — one falsifiable clause required (A4.1 Step 4 log lint)")
 
     # 13) claim-without-coverage — a verification claim must state what it covered
+    group("13")
     #     (A4.4 Gate Function — "verified" without a stated scope is not a result)
     for i, snippet in claim_without_coverage(vl):
         check(False,
               f"verification_log.md line {i}: claim without stated coverage — {snippet!r} (A4.4 claim rule)")
 
     # 14) secret scan — the change-wave diff / untracked files must not ADD
+    group("14")
     #     credential-looking lines (.md warn-only; placeholder-marked exempt)
     s14_fails, s14_warns = secret_scan(root, vl)
     for w in s14_warns:
-        print("WARN " + w)
+        warn(w)
     for f in s14_fails:
         check(False, f)
 
     # 15) test-change guard — removed test assertions need a logged reason
+    group("15")
     for f in test_change_guard(root, vl):
         check(False, f)
 
     # 16) risk-tier — risk-tier code paths require the A4.9 review package
+    group("16")
     for f in risk_tier(root):
         check(False, f)
 
     # 19) working-note lifecycle (--final only) — the task working memory is a
+    group("19")
     #     scratch artifact: distilled into memory/ (A7.9) and deleted BEFORE
     #     the completion table; a leftover means an undistilled lesson or a
     #     zombie state file leaking into the next task (§A7.15)
@@ -634,6 +676,7 @@ def main():
               "tests/working_note.md still present at completion — distill into memory/ (A7.9) and delete it first (§A7.15 working-note lifecycle)")
 
     # 20) working-note creation side (§A7.15) — group 19 checks the note is
+    group("20")
     #     GONE at completion; this group checks it EXISTED during the work.
     #     Fence-aware (a quoted example launders nothing) and scoped to the
     #     LAST ITER-BEARING block — a trailing non-task `## ` heading must not
@@ -662,13 +705,20 @@ def main():
                   "or a stated `- working-note: na (<why>)` (§A7.15 creation side)")
 
     if GIT_TIMEOUT:
-        print("WARN groups 14-16: a git call timed out — content gates ran "
-              "on partial data (fail-open); re-run to confirm")
-
+        warn("groups 14-16: a git call timed out — content gates ran "
+             "on partial data (fail-open); re-run to confirm")
+
+    all_fails = list(FAILS) + [{"code": CUR_GROUP, "severity": "warn", "detail": w} for w in WARN_LINES]
+    if args.json:
+        ok = not FAILS  # warns never flip ok (advisory by definition)
+        print(json.dumps({"ok": ok, "passes": PASSES, "fails": all_fails}))
+        sys.exit(0 if ok else 1)
+    for w in WARN_LINES:
+        print("WARN " + w)
     if FAILS:
         print("ASSERT FAILURES (%d):" % len(FAILS))
         for f in FAILS:
-            print("  - " + f)
+            print("  - " + f["detail"])
         sys.exit(1)
     print(f"assert_artifacts.py: all {PASSES} checks pass (exit 0)")
 
diff --git a/tests/test_assert_groups.py b/tests/test_assert_groups.py
index 22e43a8..3e43f38 100644
--- a/tests/test_assert_groups.py
+++ b/tests/test_assert_groups.py
@@ -270,6 +270,24 @@ def main():
         ok1 and ok2 and ok3,
         f"bool={ok1} dict={ok2} unknown={ok3}")
 
+    # S13 — COV-9 backup commit is TRACKED-ONLY (W3 / BL-4): the wave anchor
+    # commit must never sweep untracked USER files (.env) into the repo, and
+    # the anchor must survive on a clean tree (--allow-empty) so the
+    # wave-scope diff (groups 14/15/17a) keeps its boundary.
+    fx = Fx()
+    (fx.d / ".env").write_text("AWS_ACCESS_KEY_ID=" + "AKIA" + "0" * 16 + "\n")
+    (fx.d / "notes.txt").write_text("user scratch — never the agent's to commit\n")
+    run(["git", "add", "-u"], fx.d)  # the new COV-9 staging step (tracked-only)
+    r_commit = run(["git", "commit", "--allow-empty", "-m", "backup: before changes"], fx.d)
+    tracked = run(["git", "ls-files", ".env", "notes.txt"], fx.d).stdout.strip()
+    env_history = run(["git", "log", "--all", "--name-only", "--format=", "--", ".env"], fx.d).stdout.strip()
+    anchor = run(["git", "log", "--format=%s", "-1"], fx.d).stdout.strip()
+    ok13 = (r_commit.returncode == 0 and not tracked and not env_history
+            and anchor == "backup: before changes")
+    rec("S13 COV-9 tracked-only backup: untracked .env never enters a commit (W3 PoC)",
+        ok13,
+        f"tracked={tracked!r} env_in_history={bool(env_history)} anchor={anchor!r}")
+
     fails = [n for n, ok, _ in RESULTS if not ok]
     print(f"\n=== {len(RESULTS) - len(fails)}/{len(RESULTS)} pass" +
           (f" — FAILED: {', '.join(fails)}" if fails else " ==="))
diff --git a/tests/verification_log.md b/tests/verification_log.md
index 80c44ec..ca58968 100644
--- a/tests/verification_log.md
+++ b/tests/verification_log.md
@@ -760,3 +760,16 @@ PASS  T32k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
 - Fresh-verify: N/A (Class: DOC — diff + read-back is the oracle)
 - docs-drift: none (新增设计文档，未使 README/CHANGELOG/API 文档过时；实施波次落地时再按各波 drift 更新)
 - final-run: --existing --final — pass=45/fail=0
+
+## Verification Log — 2026-10-15 P0 wave (W1 D1–D5 + W3 × 盲区修正)
+
+- class: CODE — change set contains logic-bearing .js/.py (plugin detectors, gate, assert script) per §V11.2 first match
+- Mode: AUTO · Lane: L · Class: CODE · Verifier: direct read (non-web) · Task type: C2 Modify-Existing
+- COV-9: `git add -A && git commit -m "backup: before changes"` → b3417bc (wave-start anchor; note: this wave ITSELF retires `git add -A` per W3/BL-4 — the next wave's COV-9 uses the new tracked-only command); `bash script/linux/project_build.sh` → audit_selftest 276/0 + mutation_sweep 41/0 GREEN, plugin_compat 9 pre-existing gate-v1 failures + deterministic crash at C5k (fail-set ≡ documented D-itr-2 baseline)
+- Baseline has 9 pre-existing failures + 1 crash → logged to tests/baseline-p0-20261015.log + tests/baseline-p0-compat-20261015.log; proceed quarantined by scope (AUTO)
+- COV-3 skip reason: docs/PLAN_review_improvement_20261015.md IS the Step-0 research artifact (18 SOTA sources + Design Gates A/B, prior task); plugin facts from memory/reference_opencode_plugin_contracts.md
+- 盲区评估先行: docs/BLINDSPOTS_review_improvement_20261015.md (21 项 BL-1..BL-21，每项 file:line 证据 + 处置决定 + 残留风险)；P0 改法按该表修正后实施（D1 不删检测器 / D3 不做 lineage 不用 stash / D4 legacy 兼容 fail-closed / D5 缓存键依赖集 / W3 保留锚点提交）
+- iter 1 FAIL (TDD RED): T36–T39 新组 16 项命名失败 —— loopRecoveryText 四分支含 `[Verification Gate]` 字面量（T36b×3/T36c）、user-fed 与 [loop-guard] 注入的标记文本都触发完成审计落锁（T36d/T36e）、`tests/../src/a.js` 越界写与 tests 符号链接逃逸可绕锁（T37a 原始路径 PoC / T37c）、普通目录 loop-guard 照常触发并落 .vibeweaver/（T38a×2）、用户消息与代码围栏重复被当退化（T38c/T38d）、同 args 不同结果的轮询被误判（T38f）、vibeweaver-gate.js 含 NUL/0x01 控制字节（T39）；T16 按 D3 翻转断言（- test-change: T16 二断言 — 他会话写释放 latch 是 D3 安全修复要删除的行为，计划 §2 D3 明文；改断言为"他会话写不释放"）| diagnosis: 见各项命名失败 | changed: scripts/audit_selftest.mjs（T16 断言翻转 + T36–T39 新组 + newFixture 补 acceptance.md + T19/T30/T32/T33 释放路径改走 redTtlHours 合法释放）
+- iter 2 PASS (audit 侧 GREEN): vibeweaver-audit.js + scripts/vibeweaver-audit-core.js 实现 —— D2: loopRecoveryText 五分支去完成标记字面量 + completionHeuristic/gateCount/audit sessionText 全部改扫 assistantCorpus（剔 user-role 部件与 [loop-guard]/[stop-guard] 注入）+ stripCodeFences 语料门；D3: releaseStale 删 stale-session 分支（释放仅 legacy-state/ttl-expiry/同会话 new-task）+ resolveWritePath（realpath 祖先+basename，新文件 ENOENT 兜底）后判 tests/ 段（PoC 与 symlink 逃逸均拦）；D1: 项目门（acceptance.md 或 skillLoaded）+ 普通目录 flush 零写入 + 用户输入衰减预算（decayLoopBudget）+ tool 通道结果摘要一致才算循环（sameResultSummary，结果未知维持旧行为）+ 全工具 output 捕获 | diagnosis: n/a（T30a 的 new-task 误放行是 fixture 时间线伪影：newFixture 新增 acceptance.md 使老化 latch 的 mtime 比较误判 —— 以 utimesSync 回拨 acceptance 修正场景语义） | changed: vibeweaver-audit.js, scripts/vibeweaver-audit-core.js, scripts/audit_selftest.mjs — audit_selftest 304/1（仅余 T39 gate.js 控制字节，属 D5 下一项）
+- iter 3 PASS (gate + W3 + C3c GREEN): vibeweaver-gate.js D4/D5 —— BLOCKING_HINTS 关键词放行废除，fail-closed 判定改为「exit code + severity」（python3 缺失/崩溃/超时/占位 5 类"检查无法执行"全 BLOCK；legacy 无 --json 副本走 fail-closed 散文路径并附升级提示）；assert_artifacts.py 增 `--json`（ok/passes/fails[{code,severity,detail}]，21 组分段编码，warn 分级）；D5 依赖集指纹缓存（脚本+日志+验收+证据清单+memory+git 锚，键变即失效，cached-null 用 has() 判定）+ 异步 spawn + globToRegExp 哨兵改转义序列（NUL/0x01 清零，rg 可搜）+ safeGlob 预算（模式长 ≤64、`*` ≤2）+ cueNotes 50ms 匹配预算与跳过日志 + isEvidencePath/cueNotes 双侧 realpath 规范化（macOS /tmp→/private/tmp 假阴性修复）；W3 文本同步（SKILL/REFERENCE/VERIFICATION_UPGRADES 的 COV-9 命令改 `git add -u && git commit --allow-empty`，全线禁 `git add -A`；SKILL 48974B<49000 压缩对冲）；C3c scan_secrets 规则对齐 gitleaks（sk-ant-api03/admin01/oat01、sk-proj/svcacct/admin、T3BlbkFJ + lookbehind 防 disk-/task- 误报）+ `.env` 按文件名匹配（TruffleHog 后缀陷阱）+ 完成清单改 diff+`--all .` 双扫描 | diagnosis: n/a | changed: vibeweaver-gate.js, scripts/assert_artifacts.py, tests/assert_artifacts.py, scripts/scan_secrets.py, SKILL.md, REFERENCE.md, VERIFICATION_UPGRADES.md, tests/gate_failclosed_test.mjs, tests/test_scan_secrets.py, tests/test_assert_groups.py — 回归全绿：audit_selftest 304/0、mutation_sweep 41/0、gate_failclosed 20/20、test_assert_groups 17/17（S13 COV-9 PoC）、test_scan_secrets 24/24、plugin_compat 失败集 ≡ 基线（9 gate-v1 + C5k crash 无增长）
+- test-change: tests/test_assert_groups.py — S13 新增（COV-9 tracked-only PoC，验收 #4 对抗用例）；tests/test_scan_secrets.py 新建（C3c TP/FP 向量）；tests/gate_failclosed_test.mjs 新建（D4/D5/D3 对抗用例，BL-10 零覆盖路径补测）— 新增测试，无断言弱化
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index c8b0365..b31b8d4 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -1,4 +1,4 @@
-import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs"
+import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from "node:fs"
 import path from "node:path"
 import os from "node:os"
 import { fileURLToPath, pathToFileURL } from "node:url"
@@ -93,11 +93,41 @@ function findProjectRoot(startDirs) {
 // and any segment of its project-relative path is a test directory —
 // covers tests/, dev/tests/, src/test/, … (the evidence-fix path must
 // never deadlock, per §A4.4.2 "tests/** stays writable").
+// D3 (2026-10-15): the check runs on a NORMALIZED path — the raw string
+// `"<root>/tests/../src/x.ts"` used to pass the segment test and exempt a
+// source write from the RED latch. New write targets may not exist yet, so
+// normalization = realpath of the nearest EXISTING ancestor + the remaining
+// lexical segments (realpathSync on the file itself would throw ENOENT);
+// when nothing exists, lexical path.resolve kills `..` anyway.
+function resolveWritePath(filePath) {
+  try {
+    let rest = []
+    let dir = path.dirname(filePath)
+    for (;;) {
+      if (existsSync(dir)) {
+        try {
+          dir = realpathSync(dir)
+        } catch {
+          /* keep lexical dir */
+        }
+        break
+      }
+      rest.unshift(path.basename(dir))
+      const up = path.dirname(dir)
+      if (up === dir) break
+      dir = up
+    }
+    return path.resolve(path.join(dir, ...rest, path.basename(filePath)))
+  } catch {
+    return path.resolve(filePath)
+  }
+}
+
 function isTestDirPath(root, filePath) {
   if (typeof filePath !== "string" || !filePath) return false
-  const rel = filePath.startsWith(root + path.sep)
-    ? filePath.slice(root.length + path.sep.length)
-    : null
+  const normRoot = resolveWritePath(root)
+  const normFile = resolveWritePath(filePath)
+  const rel = normFile.startsWith(normRoot + path.sep) ? normFile.slice(normRoot.length + path.sep.length) : null
   if (rel == null) return false
   return rel.split(/[\\/]/).some((seg) => {
     const s = seg.toLowerCase()
@@ -378,20 +408,80 @@ function loopFinding(text) {
 
 function loopRecoveryText(finding) {
   if (finding && finding.kind === "noop-bash") {
-    return `[loop-guard] Your last tool calls degenerated into no-op echo/printf narration (${finding.pattern}) — echoing intent is NOT a tool call. STOP the echo loop. Do exactly ONE of: (1) emit the REAL tool call you kept announcing (e.g. Read/Edit — whatever your narration named) as an actual tool invocation — no echo markers, no narration; or (2) only if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table). BEFORE any completion output, append \`- stall: noop-bash echo narration — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by echoing again).`
+    return `[loop-guard] Your last tool calls degenerated into no-op echo/printf narration (${finding.pattern}) — echoing intent is NOT a tool call. STOP the echo loop. Do exactly ONE of: (1) emit the REAL tool call you kept announcing (e.g. Read/Edit — whatever your narration named) as an actual tool invocation — no echo markers, no narration; or (2) only if every acceptance criterion is verified passing, emit the skill's final completion output (gate line + completion table). BEFORE any completion output, append \`- stall: noop-bash echo narration — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by echoing again).`
   }
   if (finding && finding.kind === "identical-tool-run") {
-    return `[loop-guard] Your last tool calls degenerated into an identical-call loop (${finding.pattern}) — re-issuing the SAME tool call with the SAME arguments is not progress. STOP the repeats. Do exactly ONE of: (1) inspect the last result and re-issue the call with CHANGED arguments or a different tool, carrying a one-line diagnosis of why the previous attempt did not advance the task; or (2) if the repetition is legitimate polling, vary the polling arguments (cursor/timeout) if the tool takes any, or interleave a real action instead of re-issuing an identical call; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table). BEFORE any completion output, append \`- stall: identical-tool-run — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by repeating the same call).`
+    return `[loop-guard] Your last tool calls degenerated into an identical-call loop (${finding.pattern}) — re-issuing the SAME tool call with the SAME arguments is not progress. STOP the repeats. Do exactly ONE of: (1) inspect the last result and re-issue the call with CHANGED arguments or a different tool, carrying a one-line diagnosis of why the previous attempt did not advance the task; or (2) if the repetition is legitimate polling, vary the polling arguments (cursor/timeout) if the tool takes any, or interleave a real action instead of re-issuing an identical call; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the skill's final completion output (gate line + completion table). BEFORE any completion output, append \`- stall: identical-tool-run — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by repeating the same call).`
   }
   if (finding && finding.kind === "tool-frequency") {
-    return `[loop-guard] Your last tool calls degenerated into a single-tool storm (${finding.pattern}) — hammering ONE tool is not progress by itself. STOP the streak. Do exactly ONE of: (1) consolidate: work with the results you ALREADY have, or replace many narrow queries with one broader/batched call; or (2) switch tools or approach, carrying a one-line diagnosis of what the streak was trying to establish; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table). Evidence honesty: BEFORE any completion output, IF the streak was a genuine stall, append \`- stall: tool-frequency — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10); IF the streak was legitimate bulk work, write ONE line saying that instead — never record a stall that did not happen. Do not resume by hammering the same tool.`
+    return `[loop-guard] Your last tool calls degenerated into a single-tool storm (${finding.pattern}) — hammering ONE tool is not progress by itself. STOP the streak. Do exactly ONE of: (1) consolidate: work with the results you ALREADY have, or replace many narrow queries with one broader/batched call; or (2) switch tools or approach, carrying a one-line diagnosis of what the streak was trying to establish; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the skill's final completion output (gate line + completion table). Evidence honesty: BEFORE any completion output, IF the streak was a genuine stall, append \`- stall: tool-frequency — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10); IF the streak was legitimate bulk work, write ONE line saying that instead — never record a stall that did not happen. Do not resume by hammering the same tool.`
   }
   if (finding && finding.kind === "runaway") {
-    return `[loop-guard] RUNAWAY OUTPUT: ${finding.pattern} without a verified stop condition (the ceiling is the backstop bound — a repetition loop the shape detectors cannot see is indistinguishable from this; on hosts that supply no turn ids the bound is per-session). STOP emitting. Do exactly ONE of: (1) if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table) now — the evidence, not a re-narration; or (2) if work remains, emit ONE short status line naming the single next concrete step and continue with bounded output. Never re-narrate completed work.`
+    return `[loop-guard] RUNAWAY OUTPUT: ${finding.pattern} without a verified stop condition (the ceiling is the backstop bound — a repetition loop the shape detectors cannot see is indistinguishable from this; on hosts that supply no turn ids the bound is per-session). STOP emitting. Do exactly ONE of: (1) if every acceptance criterion is verified passing, emit the skill's final completion output (gate line + completion table) now — the evidence, not a re-narration; or (2) if work remains, emit ONE short status line naming the single next concrete step and continue with bounded output. Never re-narrate completed work.`
   }
   return `[loop-guard] Your output degenerated into meaningless repetition (${finding.kind}: ${finding.pattern}). STOP repeating. Reply with (1) the task you are solving in ONE line, (2) the single next concrete step, then continue normally — no sequences, no filler. If the task is actually complete, emit the final completion output instead.`
 }
 
+// ---------- detection/completion corpus gate (D1/D2, 2026-10-15) ----------
+// The session buffer mixes user speech, plugin-injected corrective prompts
+// and assistant output. Only ASSISTANT output is legitimate evidence of the
+// model's own behavior:
+//  - completion analysis must never see user-fed or plugin-injected marker
+//    text (self-prompt-injection / self-lock — review D2);
+//  - loop detection must never see user quotes or code-fence contents
+//    (legitimate repetition — review D1's false-positive class).
+// Plugin-injected messages are identified by their first-line tag
+// ([loop-guard] / [stop-guard]) — same strip the stop-guard whitelist uses.
+const PLUGIN_PROMPT_RE = /^\[(?:stop-guard|loop-guard)\]/
+
+function isPluginInjected(text) {
+  return typeof text === "string" && PLUGIN_PROMPT_RE.test(text)
+}
+
+// Assistant-only corpus: text parts whose message is NOT user-role and which
+// are not plugin-injected prompts. Parts with no role attribution (v2 deltas,
+// early v1 parts) count as assistant — they are the model's own output.
+function assistantCorpus(sess) {
+  const out = []
+  const parts = (sess && sess.textParts) || {}
+  for (const pid of Object.keys(parts)) {
+    const txt = parts[pid]
+    if (typeof txt !== "string" || !txt) continue
+    const mid = sess.partMsg ? sess.partMsg[pid] : null
+    const role = mid && sess.roles ? sess.roles[mid] : null
+    if (role === "user") continue
+    if (isPluginInjected(txt)) continue
+    out.push(txt)
+  }
+  return out.join("\n")
+}
+
+// Code fences are legitimate repetition (codegen); an UNCLOSED trailing
+// fence (streaming) is treated as code too — false positives cost more than
+// missed fence-internal degeneration (the turn ceiling still bounds it).
+function stripCodeFences(text) {
+  if (typeof text !== "string" || !text) return ""
+  return text.replace(/```[\s\S]*?(?:```|$)/g, "\n")
+}
+
+function loopCorpus(sess) {
+  return stripCodeFences(assistantCorpus(sess))
+}
+
+// Genuine user input (a human/user-role text part that is not a plugin
+// corrective prompt) re-arms the episode latches and DECAYS the per-channel
+// intervention counters by one (floor 0): a human interjection is a natural
+// break in whatever the model was repeating, and budget must not starve a
+// long interactive session (PLAN §2 D1-④ "用户输入自然衰减计数").
+function decayLoopBudget(sess) {
+  const lg = sess && sess.loopGuard
+  if (!lg || typeof lg !== "object") return
+  for (const k of ["armed", "armedNoop", "armedReasoning"]) if (typeof lg[k] === "boolean") lg[k] = true
+  for (const k of ["interventions", "interventionsNoop", "interventionsReasoning"]) {
+    if (Number.isFinite(lg[k]) && lg[k] > 0) lg[k] = lg[k] - 1
+  }
+}
+
 // ---------- audit machine (shared by the v1 + v2 adapters) ----------
 
 function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt, capabilities }) {
@@ -409,8 +499,17 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     state = { sessions: {}, roots: {} }
   }
 
+  // D1 (2026-10-15): state persistence is scoped to vibeweaver work — a
+  // project with no tests/verification_log.md AND no skill-activated session
+  // must see ZERO filesystem writes (no .vibeweaver/, no session transcript
+  // on disk). In-memory observation still runs; nothing is persisted.
+  const persistable = () => {
+    if (findProjectRoot([directory])) return true
+    return Object.values(state.sessions).some((s) => s && s.skillLoaded)
+  }
   const flush = () => {
     try {
+      if (!persistable()) return
       // prune: keep only the most recent sessions so the state file stays bounded
       const ids = Object.keys(state.sessions)
       if (ids.length > 20) {
@@ -459,11 +558,8 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
   //   1. legacy boolean state (ts===0, never session-scoped at birth) →
   //      legacy-state release on first contact, labeled for its true origin
   //      (also reachable for object latches that lost their ts);
-  //   2. a known DIFFERENT session touches the project → stale-session
-  //      release (a latch must never outlive the session that earned it);
-  //   3. TTL expiry (redTtlHours, default 24; audit.json) — checked before
-  //      new-task so an already-expired latch journals its dominant fact;
-  //   4. NEW TASK by the latching session itself (2026-10-02, multi-wave
+  //   2. TTL expiry (redTtlHours, default 24; audit.json);
+  //   3. NEW TASK by the latching session itself (2026-10-02, multi-wave
   //      DOC→CODE deadlock): tests/acceptance.md rewritten AFTER the latch
   //      is the protocol's own first action of a new task — and tests/ is
   //      writable under the latch, so the key is always reachable without
@@ -471,6 +567,10 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
   //      as "new-task"; the old wave's debt stays in tests/gate_audit.md
   //      and the new wave's own completion claim re-checks everything
   //      (marker-count re-arm leg, runAudit final branch).
+  // D3 (2026-10-15, PLAN §2): the "stale-session" release is REMOVED — a
+  // foreign session's write used to clear the latch, so one subagent write
+  // bypassed the whole gate (review PoC). A foreign write now changes
+  // nothing; subagent/task-tool writes are foreign writes by definition.
   // Never releases a fresh latch of the CURRENT session without the
   // new-task key (in-session teeth mid-wave).
   // Returns the release record or null. Never throws.
@@ -498,13 +598,11 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       // (legacy boolean form) — label it as such, not as a fleet of unknowns.
       const reason = latch.ts === 0
         ? "legacy-state"
-        : cur && latch.sessionID !== cur
-          ? "stale-session"
-          : age > ttlHours * 3_600_000
-            ? "ttl-expiry"
-            : cur && latch.sessionID === cur && acceptanceMtime(root) > latch.ts
-              ? "new-task"
-              : null
+        : age > ttlHours * 3_600_000
+          ? "ttl-expiry"
+          : cur && latch.sessionID === cur && acceptanceMtime(root) > latch.ts
+            ? "new-task"
+            : null
       if (!reason) return null
       const rec = { ts: Date.now(), from: latch.sessionID || "unknown", bad: latch.bad, reason, via, by: cur || via }
       entry.red = null
@@ -542,8 +640,14 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
 
   // "final" phase only when the session actually completed a task; session.idle
   // fires after EVERY turn — final checks mid-task would deadlock the loop.
-  const completionHeuristic = (sess) =>
-    /\[Verification Gate\]/.test(sess.text) || /^\s*\| # \| Problem \| Research Sources/m.test(sess.text)
+  // D2 (2026-10-15): the marker is read from the ASSISTANT corpus only — a
+  // user-fed or plugin-injected gate line must never open the completion
+  // audit (self-lock / fake-completion), while the assistant's own final
+  // answer still does.
+  const completionHeuristic = (sess) => {
+    const corpus = assistantCorpus(sess)
+    return /\[Verification Gate\]/.test(corpus) || /^\s*\| # \| Problem \| Research Sources/m.test(corpus)
+  }
 
   const runAudit = async (sessionID, phase) => {
     const sess = state.sessions[sessionID]
@@ -556,7 +660,7 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     const audit = auditProject({
       root,
       sessionID,
-      sessionText: sess.text,
+      sessionText: assistantCorpus(sess),
       tools: sess.tools,
       skillLoaded: loaded,
       phase,
@@ -626,7 +730,10 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
         .map((c) => c.id)
         .sort()
         .join(",")
-      const gateCount = typeof sess.text === "string" ? sess.text.split(GATE_MARKER).length - 1 : 0
+      const gateCount = (() => {
+        const corpus = assistantCorpus(sess)
+        return corpus.split(GATE_MARKER).length - 1
+      })()
       if (audit.red) {
         if (!readLatch(state.roots[root])) {
           const sigs = state.roots[root].lastRedSigs || {}
@@ -669,6 +776,14 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       if (typeof onDegenerate !== "function") return
       const sess = state.sessions[sessionID]
       if (!sess) return
+      // D1 project gate (2026-10-15): the guard only runs inside an ACTIVE
+      // vibeweaver task — the project has tests/acceptance.md or this
+      // session activated the vibeweaver skill. Ordinary directories get
+      // zero behavior (no detection, and flush() below writes nothing).
+      if (!skillLoaded(sess)) {
+        const gateRoot = findProjectRoot([directory])
+        if (!gateRoot || !existsSync(path.join(gateRoot, "tests", "acceptance.md"))) return
+      }
       if (!sess.loopGuard || typeof sess.loopGuard !== "object") sess.loopGuard = { interventions: 0, interventionsNoop: 0, armed: true, armedNoop: true }
       const lg = sess.loopGuard
       // NaN-safe backfill (D-6): corrupt/hand-edited state lacking these
@@ -705,7 +820,7 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
                 })()
               )
             : null)
-        : loopFinding(reasoningChannel ? sess.reasoning : sess.text)
+        : loopFinding(reasoningChannel ? stripCodeFences(sess.reasoning) : loopCorpus(sess))
       // per-turn absolute ceiling (hermes #127234: periodic detectors can
       // answer "not yet" forever for shapes they cannot see — the ceiling is
       // the bound that makes runaway output finite). Synthesized once per
@@ -991,6 +1106,13 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
         store[pid] = buf + ptext
         sess.turnChars = (sess.turnChars || 0) + ptext.length
       }
+      // D1-④: genuine user input (human user-role text, never a plugin
+      // corrective prompt) decays the loop-guard budget and re-arms episodes.
+      if (!reasoning) {
+        const midForPid = sess.partMsg[pid]
+        const roleForPid = midForPid && sess.roles ? sess.roles[midForPid] : null
+        if (roleForPid === "user" && !isPluginInjected(ptext)) decayLoopBudget(sess)
+      }
       if (reasoning) {
         sess.reasoning = capText(Object.values(sess.reasoningParts).join("\n"))
         maybeGuardCheck(sessionID, "reasoning")
@@ -1024,7 +1146,9 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
           if (canon.length > IN_CAP) t.truncated = true // truncation can forge identity (F10)
         }
       }
-      if (part.tool === "bash" && typeof st.output === "string") t.output = st.output.slice(0, OUT_CAP)
+      // result summary (D1-③) for ANY tool — the identical-run detector
+      // compares results, and only bash used to be captured
+      if (typeof st.output === "string" && st.output) t.output = st.output.slice(0, OUT_CAP)
       sess.tools.push(t)
       if (sess.tools.length > TOOL_CAP) sess.tools = sess.tools.slice(-TOOL_CAP)
       if (part.tool === "skill" && inp && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
@@ -1067,7 +1191,7 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
   }
 
   const observeToolEnd = (sessionID, tool, result) => {
-    if (tool !== "bash" || typeof sessionID !== "string" || !sessionID) return
+    if (typeof sessionID !== "string" || !sessionID || typeof tool !== "string" || !tool) return
     // Tool.Result = { output?, content?: string | Content[], metadata? } —
     // content is the model-visible channel; output is the structured value.
     const content = result && typeof result === "object" ? result.content : result
@@ -1081,7 +1205,7 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     if (!text) return
     const sess = touchSession(sessionID)
     for (let i = sess.tools.length - 1; i >= 0; i--) {
-      if (sess.tools[i].tool === "bash" && !sess.tools[i].output) {
+      if (sess.tools[i].tool === tool && !sess.tools[i].output) {
         sess.tools[i].output = text.slice(0, OUT_CAP)
         break
       }
@@ -1162,17 +1286,17 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     const selfLatched = cur === latch.sessionID
     return selfLatched
       ? "GATE-BLOCKED (vibeweaver-audit): YOUR session's mechanical audit is RED — read tests/gate_audit.md. To unblock: fix each [BAD] item (any test directory — tests/, dev/tests/, … — stays writable: repair the missing evidence and append `- audit-fix: …` entries to tests/verification_log.md), then re-emit a corrected [Verification Gate] line in your reply. The audit re-runs at every session idle and re-checks on every write. Starting a NEW task in this session? Per protocol write tests/acceptance.md first (Step 1 — tests/ is writable right now): a post-latch acceptance rewrite auto-releases the latch on your next gated write (journaled as new-task) — no other session, no TTL wait, no VIBEWEAVER_AUDIT=off needed; the old wave's debt stays in tests/gate_audit.md and your new wave's own final audit re-checks everything. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
-      : "GATE-BLOCKED (vibeweaver-audit): a mechanical RED latch for this project is still pending — read tests/gate_audit.md. Latches are scoped to the session that earned them and auto-release on a different session's first write/idle, on the latching session's own new task (tests/acceptance.md rewritten after the latch), or after the red TTL (default 24h) — continuing your turn (any idle) will clear a stale latch automatically, and a stale-buffer re-audit with an unchanged failure signature cannot resurrect a released latch (a NEW completion claim honestly can). Any test directory (tests/, dev/tests/, …) is writable right now. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
+      : "GATE-BLOCKED (vibeweaver-audit): a mechanical RED latch for this project is still pending — read tests/gate_audit.md. The latch belongs to the session that earned it and does NOT release on other sessions' writes (D3: subagent/task-tool writes count as foreign). It releases only on that session's own new task (tests/acceptance.md rewritten after the latch) or after the red TTL (default 24h). Any test directory (tests/, dev/tests/, …) stays writable so evidence can be repaired. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
   }
 
   // Session-idle driver (v1 "session.idle"; v2 "session.status" idle).
   const handleIdle = async (sessionID) => {
     if (typeof sessionID !== "string" || !sessionID) return
     if (process.env.VIBEWEAVER_AUDIT === "off") return
-    // A stale latch (other session / TTL / legacy) must not survive this
-    // session's turn — release BEFORE the audit so the takeover write
-    // path is open immediately. A fresh latch of THIS session survives
-    // (releaseStale refuses it) and its own final audit decides.
+    // A stale latch (legacy / TTL) must not survive forever — the release
+    // pass runs BEFORE the audit. D3: foreign sessions no longer release
+    // anything; a fresh latch of THIS session survives (releaseStale refuses
+    // it) and its own final audit decides.
     const idleRoot = findProjectRoot([directory])
     if (idleRoot) releaseStale(idleRoot, sessionID, "idle")
     flush()
diff --git a/vibeweaver-gate.js b/vibeweaver-gate.js
index 535c82b..a01e0a2 100644
--- a/vibeweaver-gate.js
+++ b/vibeweaver-gate.js
@@ -1,5 +1,5 @@
-import { execFileSync } from "node:child_process"
-import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs"
+import { execFile } from "node:child_process"
+import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from "node:fs"
 import path from "node:path"
 
 // vibeweaver physical gate — https://opencode.ai
@@ -36,11 +36,50 @@ import path from "node:path"
 
 const GATED_TOOLS = new Set(["write", "edit"])
 const FLAG_COMBOS = [[], ["--existing"], ["--backend-only"], ["--existing", "--backend-only"]]
-const BLOCKING_HINTS = ["verification_log", "acceptance", "cap=5", "screenshot", "iter ", "script/linux", "workflows"]
 const STATE_DIR = ".vibeweaver"
 const STATE_FILE = "state.json"
 const STALL_RUN = 3        // consecutive same-file ops before a stall is worth reporting
 const MAX_OPS = 20         // history kept per project
+const ASSERT_TIMEOUT_MS_DEFAULT = 15000
+function assertTimeoutMs() {
+  const n = Number(process.env.VIBEWEAVER_ASSERT_TIMEOUT_MS)
+  return Number.isFinite(n) && n > 0 ? n : ASSERT_TIMEOUT_MS_DEFAULT
+}
+// D5 (2026-10-15, BLINDSPOTS BL-2): assert results are cached against a
+// DEPENDENCY-SET fingerprint — the script, the evidence/log/acceptance/
+// working-note files, memory/, and the git anchors. Any input change
+// re-keys the cache; nothing else can serve a stale verdict (a script-only
+// key would swallow new failures = fail-open).
+const RESULT_CACHE = new Map()
+const RESULT_CACHE_MAX = 32
+
+function depFingerprint(root) {
+  const parts = [root]
+  const add = (p) => {
+    try {
+      const st = statSync(p)
+      parts.push(`${st.size}@${st.mtimeMs}`)
+    } catch {
+      parts.push("-")
+    }
+  }
+  const addDir = (dir) => {
+    try {
+      for (const f of readdirSync(dir).sort().slice(0, 300)) add(path.join(dir, f))
+    } catch {
+      parts.push("~")
+    }
+  }
+  add(path.join(root, "tests", "assert_artifacts.py"))
+  add(path.join(root, "tests", "verification_log.md"))
+  add(path.join(root, "tests", "acceptance.md"))
+  add(path.join(root, "tests", "working_note.md"))
+  addDir(path.join(root, "tests"))
+  addDir(path.join(root, "memory"))
+  add(path.join(root, ".git", "HEAD"))
+  add(path.join(root, ".git", "index"))
+  return parts.join("|")
+}
 
 function sizeOf(p) {
   try {
@@ -69,49 +108,130 @@ function findProjectRoot(startDirs) {
   return null
 }
 
-function runAssert(root) {
+// D4 (2026-10-15, PLAN §2 D4): fail-closed — "the check could not run" is
+// itself a BLOCK, never a pass (METR Hawk: fail loudly / deny by default).
+// The old keyword classifier (BLOCKING_HINTS) let hint-free failures through;
+// every real failure line now blocks, and the run itself is validated:
+//   python3 missing · timeout · crash · placeholder/stub -> BLOCK.
+function runPython(script, flags, cwd) {
+  return new Promise((resolve) => {
+    execFile("python3", [script, ...flags], { cwd, encoding: "utf8", timeout: assertTimeoutMs(), maxBuffer: 2 << 20 }, (err, stdout, stderr) => {
+      resolve({ err: err || null, stdout: stdout || "", stderr: stderr || "" })
+    })
+  })
+}
+
+function parseAssertJson(stdout) {
+  const m = /\{[\s\S]*\}/.exec(stdout || "")
+  if (!m) return null
+  try {
+    const j = JSON.parse(m[0])
+    if (j && typeof j.ok === "boolean") return j
+  } catch {
+    /* not our JSON */
+  }
+  return null
+}
+
+async function runAssert(root) {
+  const script = path.join(root, "tests", "assert_artifacts.py")
   const attempts = []
+  let jsonSupported = true
   for (const flags of FLAG_COMBOS) {
-    try {
-      const out = execFileSync("python3", [path.join(root, "tests", "assert_artifacts.py"), ...flags], {
-        cwd: root,
-        encoding: "utf8",
-        timeout: 15000,
-        stdio: ["ignore", "pipe", "pipe"],
-      })
-      return { ok: true, flags, output: out.trim() }
-    } catch (err) {
-      const output = `${err.stdout || ""}${err.stderr || ""}`.trim() || `exit ${err.status ?? err.code}`
-      attempts.push({ flags: flags.join(" ") || "(none)", output })
+    const argv = jsonSupported ? ["--json", ...flags] : flags
+    const { err, stdout, stderr } = await runPython(script, argv, root)
+    const out = `${stdout}${stderr ? "\n" + stderr : ""}`.trim()
+    const label = argv.join(" ") || "(none)"
+    if (/unrecognized arguments/.test(out)) {
+      // A copy without --json (BL-3) falls back to prose mode ONCE — still
+      // fail-closed on its output. A copy that rejects the OTHER canonical
+      // flags is not a usable check at all (placeholder class) → BLOCK.
+      if (jsonSupported && /--json/.test(out)) {
+        jsonSupported = false
+        attempts.push({ flags: label, output: "legacy script without --json — prose mode", terminal: "legacy" })
+        continue
+      }
+      attempts.push({ flags: label, output: out, terminal: "placeholder" })
+      continue
+    }
+    const json = parseAssertJson(stdout)
+    if (!err) {
+      if (json) {
+        if (json.ok) return { ok: true, flags: label, output: out }
+        attempts.push({ flags: label, output: out, fails: Array.isArray(json.fails) ? json.fails : [] })
+      } else if (/assert_artifacts\.py: all \d+ checks pass/.test(out)) {
+        return { ok: true, flags: label, output: out }
+      } else {
+        // exit 0 with no canonical success shape = placeholder/stub script
+        attempts.push({ flags: label, output: out || "(no output)", terminal: "placeholder" })
+      }
+      continue
+    }
+    const timedOut = Boolean(err.killed) || err.code === "ETIMEDOUT"
+    const noPython = err.code === "ENOENT"
+    const crashed = /Traceback \(most recent call last\)/.test(out)
+    if (json) {
+      attempts.push({ flags: label, output: out, fails: Array.isArray(json.fails) ? json.fails : [] })
+      continue
+    }
+    const ranAndFailed = !noPython && !timedOut && !crashed && (/ASSERT FAILURES/.test(out) || /^\s{0,2}- /m.test(out))
+    if (ranAndFailed) {
+      attempts.push({ flags: label, output: out })
+      continue
     }
+    attempts.push({
+      flags: label,
+      output: out || String(err.code || err.signal || "unknown"),
+      terminal: noPython ? "python-missing" : timedOut ? "timeout" : crashed ? "crash" : "placeholder",
+    })
   }
   return { ok: false, attempts }
 }
 
-function failureMessages(attempts) {
+// Fail-closed message collection: everything the assert script failed on
+// BLOCKS; only explicit WARN lines and JSON severity:"warn" items stay
+// advisory. Terminal (unrunnable-check) attempts always block.
+const TERMINAL_MESSAGES = {
+  "python-missing": "verification check could not run — python3 is not available (fail-closed: an unverifiable task is not a passing task)",
+  timeout: "verification check timed out (fail-closed) — tests/assert_artifacts.py exceeded the gate timeout; fix or split the check",
+  crash: "verification check crashed (fail-closed) — tests/assert_artifacts.py raised; fix the script or the fixtures it reads",
+  placeholder: "verification check is a placeholder/stub (fail-closed) — it exited without the canonical result shape; copy the real tests/assert_artifacts.py from the vibeweaver skill's scripts/",
+  legacy: "tests/assert_artifacts.py is a legacy copy without --json — upgrade from the skill's scripts/assert_artifacts.py (the gate still fails closed on its prose output)",
+}
+
+function collectMessages(attempts) {
+  const blocking = []
+  const warnings = []
   const seen = new Set()
-  const messages = []
+  const push = (arr, msg) => {
+    if (!msg || seen.has(msg)) return
+    seen.add(msg)
+    arr.push(msg)
+  }
   for (const a of attempts) {
-    for (const line of a.output.split("\n")) {
-      const m = line.trim()
-      if (!m.startsWith("- ")) continue
-      const msg = m.slice(2)
-      if (!seen.has(msg)) {
-        seen.add(msg)
-        messages.push(msg)
+    if (a.terminal) {
+      // "legacy" is an upgrade hint (the check still ran in prose mode below);
+      // every other terminal means the check could NOT run → block.
+      if (a.terminal === "legacy") push(warnings, TERMINAL_MESSAGES.legacy)
+      else push(blocking, TERMINAL_MESSAGES[a.terminal] || `verification check unavailable (${a.terminal})`)
+      continue
+    }
+    if (Array.isArray(a.fails) && a.fails.length) {
+      for (const f of a.fails) {
+        const detail = f && typeof f === "object" ? String(f.detail ?? f.code ?? f) : String(f)
+        if (f && typeof f === "object" && f.severity === "warn") push(warnings, detail)
+        else push(blocking, detail)
       }
+      continue
+    }
+    for (const line of String(a.output || "").split("\n")) {
+      const m = line.trim()
+      if (m.startsWith("WARN ")) push(warnings, m.slice(5))
+      else if (m.startsWith("- ")) push(blocking, m.slice(2))
     }
   }
-  if (!messages.length) messages.push(attempts[attempts.length - 1].output.slice(0, 400))
-  return messages
-}
-
-function classify(messages) {
-  const blocking = []
-  const warnings = []
-  for (const msg of messages) {
-    if (BLOCKING_HINTS.some((h) => msg.includes(h))) blocking.push(msg)
-    else warnings.push(msg)
+  if (!blocking.length && !warnings.length && attempts.length) {
+    push(blocking, attempts[attempts.length - 1].output.slice(0, 400))
   }
   return { blocking, warnings }
 }
@@ -134,13 +254,22 @@ function inlineCheck(root) {
   return failures
 }
 
-function checkGate(root) {
+async function checkGate(root) {
   const assertsPath = path.join(root, "tests", "assert_artifacts.py")
   if (existsSync(assertsPath)) {
-    const r = runAssert(root)
-    if (r.ok) return null
-    const { blocking, warnings } = classify(failureMessages(r.attempts))
-    return { blocking, warnings, attempts: r.attempts.map((a) => `[${a.flags}]`) }
+    const key = depFingerprint(root)
+    if (RESULT_CACHE.has(key)) return RESULT_CACHE.get(key) // may be null = cached PASS
+    const r = await runAssert(root)
+    let result
+    if (r.ok) {
+      result = null
+    } else {
+      const { blocking, warnings } = collectMessages(r.attempts)
+      result = { blocking, warnings, attempts: r.attempts.map((a) => `[${a.flags}]`) }
+    }
+    if (RESULT_CACHE.size >= RESULT_CACHE_MAX) RESULT_CACHE.clear()
+    RESULT_CACHE.set(key, result)
+    return result
   }
   const failures = inlineCheck(root)
   if (failures.length) return { blocking: failures, warnings: [], attempts: [], inline: true }
@@ -218,26 +347,59 @@ function blockMessage(root, result) {
 
 function isEvidencePath(root, filePath) {
   if (typeof filePath !== "string" || !filePath) return false
-  // resolve first (kills `memory/../src/app.js` traversal), then anchor the
-  // exemption to the FIRST path segment under root — a nested `src/tests/`
-  // source file is NOT an evidence path.
-  const rel = path.relative(path.resolve(root), path.resolve(filePath))
+  // normalize first (kills `memory/../src/app.js` traversal AND symlinked
+  // tests/ dirs pointing outside — realpath of the nearest existing ancestor
+  // + lexical basename; D3/BL-7), then anchor the exemption to the FIRST
+  // path segment under root — a nested `src/tests/` source file is NOT an
+  // evidence path.
+  const normRoot = resolveWritePath(root)
+  const normFile = resolveWritePath(filePath)
+  const rel = path.relative(normRoot, normFile)
   if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) return false
   const seg = rel.split(path.sep)[0].toLowerCase()
   return seg === "test" || seg === "tests" || seg === "memory"
 }
 
+// Shared with vibeweaver-audit.js (D3): new write targets may not exist, so
+// realpathSync(file) would throw — resolve the nearest EXISTING ancestor
+// directory, then re-attach the remaining lexical segments + basename.
+function resolveWritePath(filePath) {
+  try {
+    let rest = []
+    let dir = path.dirname(filePath)
+    for (;;) {
+      if (existsSync(dir)) {
+        try {
+          dir = realpathSync(dir)
+        } catch {
+          /* keep lexical dir */
+        }
+        break
+      }
+      rest.unshift(path.basename(dir))
+      const up = path.dirname(dir)
+      if (up === dir) break
+      dir = up
+    }
+    return path.resolve(path.join(dir, ...rest, path.basename(filePath)))
+  } catch {
+    return path.resolve(filePath)
+  }
+}
+
 // ---------- cue-anchored memory triggers (§A7.16) ----------
 
 // glob → RegExp: `**/` crosses directories, `*` stays inside a segment,
 // `?` matches one non-separator char. Anchored to the project-relative path.
+// Sentinels are ESCAPE SEQUENCES, never literal control bytes (D5: the old
+// literal NUL/0x01 made ripgrep treat this file as binary).
 function globToRegExp(glob) {
   let g = String(glob)
   g = g.replace(/[.+^${}()|[\]\\]/g, "\\$&")
-  g = g.replace(/\*\*\//g, " ")
-  g = g.replace(/\*\*/g, "")
+  g = g.replace(/\*\*\//g, "\u0000")
+  g = g.replace(/\*\*/g, "\u0001")
   g = g.replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]")
-  g = g.replace(/ /g, "(?:.*/)?").replace(//g, ".*")
+  g = g.replace(/\u0000/g, "(?:.*/)?").replace(/\u0001/g, ".*")
   return new RegExp("^" + g + "$")
 }
 
@@ -278,14 +440,17 @@ function parseTriggers(fm) {
 // Delivery-safety caps: memory topics are agent-authored text that gets
 // COMPILED TO REGEX and executed synchronously in the write hook — a hostile
 // or careless glob (repeated `**/` → combinatorial backtracking) would wedge
-// the event loop. Cap `**` groups (≤2 keeps matching polynomial), cap length,
-// and reject control chars (they double as internal sentinel bytes).
+// the event loop. D5 budget (2026-10-15): pattern length ≤64, `*` count ≤2,
+// `**` groups ≤2 (redundant with the star cap, kept as the direct ReDoS
+// bound), no control chars (they double as internal sentinel bytes). The
+// per-call match budget is enforced by the caller (cueNotes).
 function safeGlob(t) {
   return (
     typeof t === "string" &&
     t.length > 0 &&
-    t.length <= 200 &&
+    t.length <= 64 &&
     !/[\x00-\x1f]/.test(t) &&
+    (t.match(/\*/g) || []).length <= 2 &&
     (t.match(/\*\*/g) || []).length <= 2
   )
 }
@@ -327,33 +492,52 @@ function recordCueFires(root, notes) {
 function cueNotes(root, filePath) {
   try {
     if (typeof filePath !== "string" || !filePath) return []
-    const rel = path.relative(path.resolve(root), path.resolve(filePath))
+    // normalize BOTH sides with the same resolver — a lexical root vs a
+    // realpath'd file (macOS /tmp → /private/tmp) yields a `..` relative
+    // path and silently dropped every cue (D5 review).
+    const rel = path.relative(resolveWritePath(root), resolveWritePath(filePath))
     if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) return []
     if (rel.split(path.sep)[0].toLowerCase() === "memory") return []
     const memDir = path.join(root, "memory")
     if (!existsSync(memDir)) return []
     const relPosix = rel.split(path.sep).join("/")
     const notes = []
-    for (const f of readdirSync(memDir).sort()) {
+    // D5 match budget: total regex-matching time per write is capped at 50ms;
+    // when it runs out the remaining triggers are skipped and the skip is
+    // reported (a dropped cue is visible, never silent).
+    const startedAt = Date.now()
+    let budgetSkipped = 0
+    outer: for (const f of readdirSync(memDir).sort()) {
       if (!f.endsWith(".md") || f === "MEMORY.md") continue
       const text = safeRead(path.join(memDir, f)).replace(/\r\n/g, "\n").replace(/^\uFEFF/, "")
       const fm = text.match(/^---\n([\s\S]*?)\n---/)
       if (!fm) continue
       const triggers = parseTriggers(fm[1]).filter(safeGlob)
       if (!triggers.length) continue
-      const hit = triggers.some((t) => {
+      let hit = false
+      for (const t of triggers) {
+        if (Date.now() - startedAt > 50) {
+          budgetSkipped++
+          break outer
+        }
         try {
-          return globToRegExp(t).test(relPosix)
+          if (globToRegExp(t).test(relPosix)) {
+            hit = true
+            break
+          }
         } catch {
-          return false
+          /* a bad glob never breaks delivery */
         }
-      })
+      }
       if (!hit) continue
       const trust = (fm[1].match(/^(?:trust|status):\s*(\S+)/m) || [])[1] || "?"
       const heading = (text.match(/^#\s+(.+)$/m) || [])[1] || f
       notes.push(`[GATE-WARNING (vibeweaver-cue)] memory cue: memory/${f} (${trust}) matches this path — read it before editing: ${heading}`)
       if (notes.length >= 3) break
     }
+    if (budgetSkipped) {
+      notes.push(`[GATE-WARNING (vibeweaver-cue)] memory-trigger matching hit its 50ms budget — ${budgetSkipped} trigger pattern(s) skipped unexamined (D5 glob budget; tighten the trigger globs)`)
+    }
     if (notes.length) recordCueFires(root, notes)
     return notes
   } catch {
@@ -514,9 +698,9 @@ function recordMemoryDelivery(root, kind) {
 // BEFORE the stall observer records the op (a blocked write is not a
 // landed write).
 function gateCheckWrite(directory, filePath) {
-  if (process.env.VIBEWEAVER_GATE === "off") return null
+  if (process.env.VIBEWEAVER_GATE === "off") return Promise.resolve(null)
   const root = findProjectRoot([directory, filePath ? path.dirname(filePath) : null])
-  if (!root) return null
+  if (!root) return Promise.resolve(null)
   // Cue delivery is hoisted ABOVE the gate: a RED gate (e.g. the task's
   // first write, empty log) is exactly when "read it before editing" must
   // arrive — delivery must never depend on the gate being green.
@@ -524,30 +708,32 @@ function gateCheckWrite(directory, filePath) {
   // evidence-fix path must never be gated (same rule as the audit
   // plugin): writes under tests/ or memory/ ARE the evidence repair
   // itself — gating them creates the first-log catch-22 deadlock.
-  if (isEvidencePath(root, filePath)) return cues.length ? { notes: cues } : null
-  const result = checkGate(root)
-  if (result && result.blocking.length) {
-    let msg = blockMessage(root, result)
-    if (cues.length) msg += "\n" + cues.join("\n")
-    return { block: msg }
-  }
-  const notes = [...cues]
-  if (result && result.warnings.length) {
-    notes.push("[GATE-WARNING (vibeweaver)] non-blocking: " + result.warnings.join("; ") + " — fix before the final [Verification Gate] line.")
-  }
-  const stall = stallObservation(root, filePath || "(unknown file)")
-  if (stall) notes.push("[GATE-WARNING (vibeweaver-stall)] " + stall)
-  return notes.length ? { notes } : null
+  if (isEvidencePath(root, filePath)) return Promise.resolve(cues.length ? { notes: cues } : null)
+  return checkGate(root).then((result) => {
+    if (result && result.blocking.length) {
+      let msg = blockMessage(root, result)
+      if (cues.length) msg += "\n" + cues.join("\n")
+      return { block: msg }
+    }
+    const notes = [...cues]
+    if (result && result.warnings.length) {
+      notes.push("[GATE-WARNING (vibeweaver)] non-blocking: " + result.warnings.join("; ") + " — fix before the final [Verification Gate] line.")
+    }
+    const stall = stallObservation(root, filePath || "(unknown file)")
+    if (stall) notes.push("[GATE-WARNING (vibeweaver-stall)] " + stall)
+    return notes.length ? { notes } : null
+  })
 }
 
 // Session-idle re-check: returns { blocking } when the gate is RED.
 function gateIdleCheck(directory) {
-  if (process.env.VIBEWEAVER_GATE === "off") return null
+  if (process.env.VIBEWEAVER_GATE === "off") return Promise.resolve(null)
   const root = findProjectRoot([directory])
-  if (!root) return null
-  const result = checkGate(root)
-  if (result && result.blocking.length) return { blocking: result.blocking }
-  return null
+  if (!root) return Promise.resolve(null)
+  return checkGate(root).then((result) => {
+    if (result && result.blocking.length) return { blocking: result.blocking }
+    return null
+  })
 }
 
 // Host logging: v1 offers client.app.log({ body }); v2's ctx.app is
@@ -643,7 +829,7 @@ async function server({ client, directory }) {
     "tool.execute.after": async (input, output) => {
       if (!GATED_TOOLS.has(input.tool)) return
       const filePath = input.args && typeof input.args.filePath === "string" ? input.args.filePath : null
-      const r = gateCheckWrite(directory, filePath)
+      const r = await gateCheckWrite(directory, filePath)
       if (r && r.block) throw new Error(r.block)
       if (r && r.notes) {
         for (const note of r.notes) {
@@ -693,7 +879,7 @@ async function server({ client, directory }) {
         return
       }
       if (!event || event.type !== "session.idle") return
-      const r = gateIdleCheck(directory)
+      const r = await gateIdleCheck(directory)
       if (r) {
         await logToHost(client && client.app, {
           service: "vibeweaver-gate",
@@ -728,7 +914,7 @@ async function setup(ctx) {
     if (event.status !== "completed") return
     const input = event.input
     const filePath = input && typeof input === "object" && typeof input.filePath === "string" ? input.filePath : null
-    const r = gateCheckWrite(directory, filePath)
+    const r = await gateCheckWrite(directory, filePath)
     if (r && r.block) throw new Error(r.block)
     if (r && r.notes) appendNotesToV2Result(event, r.notes)
     const cue = firstTouchCue(directory)
@@ -754,7 +940,7 @@ async function setup(ctx) {
             }
           }
           if (!v2EventIsIdle(event)) continue
-          const r = gateIdleCheck(directory)
+          const r = await gateIdleCheck(directory)
           if (r) {
             await logToHost(null, {
               service: "vibeweaver-gate",
```
