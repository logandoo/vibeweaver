# A4.9 scoped re-review package — P0 fix round 2026-10-15

Baseline: b3417bc. This re-review covers ONLY the fix-round deltas after the dual review:
depFingerprint git-digest + recursive walks; resolveWritePath full realpath; injected-prompt identity exclusion; group-14 detail redaction; COMPLETION_GATE D3 semantics + residue + 45KB cap; FLAG_COMBOS lenient note; group-9 per-block scoping + red-baseline token + explicit DOC; REFERENCE git add . fix; resultsCompatible runSummary; warn codes; new tests T37d/T38h/T38i/T39-caps/D5-7/D5-8/S14.

```diff
diff --git a/scripts/assert_artifacts.py b/scripts/assert_artifacts.py
index 1a64908..60928e6 100644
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
+def warn(msg: str, code: str = ""):
+    WARN_LINES.append({"code": code or CUR_GROUP, "detail": msg})
 PASSES = 0
 GIT_TIMEOUT = False
 
@@ -54,7 +65,10 @@ SECRET_RES = [
     re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
     re.compile(r"ghp_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{20,}|"
                r"xox[baprs]-[A-Za-z0-9-]{16,}|"
-               r"sk-(?:proj-|ant-)?[A-Za-z0-9_\-]{16,}"),  # GitHub/Slack/OpenAI/Anthropic tokens
+               # C3c rule-table parity with scripts/scan_secrets.py: the
+               # lookbehind keeps `disk-usage-…`/`task-…` from matching
+               # `sk-usage-…`; hyphenated key segments stay covered.
+               r"(?<![A-Za-z0-9])sk-(?:proj-|svcacct-|admin-|ant-api\d{2}-|ant-admin\d{2}-|ant-oat\d{2}-|ant-)?[A-Za-z0-9_\-]{16,}"),
 ]
 # generic k = v: quoted literal values are candidates; UNQUOTED values
 # containing `.`/`(`/`)` are references or calls (os.environ.get(…),
@@ -187,7 +201,9 @@ def secret_scan(root, vl=""):
             return
         (warns if path.endswith(".md") else fails).append(
             f"secret scan: {path}:{lineno}: credential-looking string "
-            f"on an added line — {text.strip()[:50]!r} (A4.4 content gate)")
+            # review A4: never echo the secret itself (this detail is routed
+            # into gate block messages / session logs) — cite shape only
+            f"on an added line — {len(text.strip())} chars matched ({text.strip()[:6]}…) (A4.4 content gate)")
 
     for path, (added, _r) in parse_diff(wave_diff_text(root)).items():
         for lineno, l in added:
@@ -245,11 +261,13 @@ def risk_tier(root):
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
@@ -289,8 +307,14 @@ def main():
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
@@ -315,7 +339,7 @@ def main():
                          f"profile overrides ignored (A4.4.1 profile)")
     KNOWN_PROFILES = ("service", "backend-api", "web-static", "cli", "library")
     if prof_name and prof_name not in KNOWN_PROFILES:
-        print(f"profile: {prof_name} — WARN unknown profile name, preset "
+        info(f"profile: {prof_name} — WARN unknown profile name, preset "
               f"skips not applied; only explicit keys below take effect")
     for k in ("no_service", "no_ui", "no_new_project"):
         if k in prof_cfg and not isinstance(prof_cfg[k], bool):
@@ -343,7 +367,7 @@ def main():
         skips.append("new-project gates N/A")
     if prof_name or skips or any(prof_cfg.get(k) is not None
                                  for k in ("no_service", "no_ui", "no_new_project")):
-        print("profile: " + (prof_name or "custom")
+        info("profile: " + (prof_name or "custom")
               + (" — " + "; ".join(skips) if skips else " — full gates"))
 
     tests = root / "tests"
@@ -368,6 +392,7 @@ def main():
     else:
         # flag-vs-log cross-check: a contradicting --class must not silently
         # disable the class's own gates (§V11.7 one class per task).
+        group("18")
         m_flag_log = re.findall(r"^-[ \t]*class:[ \t]*(DOC|CONFIG|CODE)\b", cur_block, re.M | re.I)
         if m_flag_log and m_flag_log[-1].upper() != cls:
             check(False, f"--class {cls} contradicts the log's `- class: {m_flag_log[-1].upper()}` "
@@ -418,11 +443,14 @@ def main():
 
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
@@ -432,26 +460,30 @@ def main():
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
@@ -467,6 +499,7 @@ def main():
                   "memory/: at least one topic file besides MEMORY.md (A7.9)")
 
     # 4b) trigger literal-prefix lint (§A7.16) — a trigger glob whose literal
+    group("4b")
     #     leading path no longer exists in the repo is a SILENT non-delivery
     #     (same failure class as a stale reference, A7.6 rule 8). Globs
     #     starting with `**` carry no literal prefix and are exempt. Runs
@@ -512,6 +545,7 @@ def main():
                           f"memory/{topic.name}: trigger {glob_pat!r} — literal prefix {prefix!r} no longer exists in the repo (stale trigger = silent non-delivery, §A7.16)")
 
     # 5) scripts — start/stop/restart (+ project_build unless no-UI) (A2/COV-2)
+    group("5")
     #    exec-bit is only meaningful on POSIX; on Windows .sh files ride along
     #    and only their existence is enforceable.
     #    Profiles (cli/library/web-static) skip this group — structurally N/A
@@ -533,6 +567,7 @@ def main():
             check(bp.exists(), "script/linux/project_build.sh missing (A2; use --backend-only if no UI)")
 
     # 6) git — new projects: repo exists with >=2 commits (C1 step 1/15, A9)
+    group("6")
     if not existing:
         try:
             r = subprocess.run(["git", "-C", str(root), "log", "--oneline"],
@@ -545,6 +580,7 @@ def main():
               f"new-project git repo needs >=2 commits (init + final); found {n_commits} (C1 step 1/15)")
 
     # 7) §A5 design docs — new projects (skipped with --existing) (A5 / C1 step 2)
+    group("7")
     if not existing:
         for doc in ["FLOW_DESIGN.html", "DATABASE_DESIGN.html", "BACKEND_DESIGN.html"]:
             check((root / doc).exists(), f"new-project design doc missing: {doc} (A5 / C1 step 2)")
@@ -553,6 +589,7 @@ def main():
                   "new-project design doc missing: PAGE_DESIGN.html (A5; use --backend-only if no UI)")
 
     # 8) README + requirements — new projects (skipped with --existing) (C1 step 15)
+    group("8")
     if not existing:
         check(any((root / n).exists() for n in ["README.md", "README.html"]),
               "new-project README.md/README.html missing (C1 step 15)")
@@ -560,30 +597,44 @@ def main():
               "new-project requirements.txt/package.json missing (C1 step 15)")
 
     # 9) COV-9 — Modify-Existing tasks: baseline verdict recorded on disk (COV-9)
+    group("9")
     #    State-skip is a Class DOC license; CONFIG/CODE run the baseline (§V11.3) —
     #    their skip must name a mid-task escalation, never "documentation-only".
     if existing:
-        baseline_line = bool(re.search(r"Baseline verified GREEN", vl, re.M))
-        escalation_skip = bool(re.search(r"COV-9 skipped[^\n]*escalat", vl, re.M | re.I))
-        doc_skip = bool(re.search(r"COV-9 skipped", vl, re.M)) and cls in ("DOC", "")
-        check(baseline_line or escalation_skip or doc_skip,
-              "tests/verification_log.md missing `- Baseline verified GREEN` (COV-9); "
-              "`- COV-9 skipped —` licenses Class DOC only — CONFIG/CODE run the baseline "
-              "or name an escalation (§V11.3)")
+        # Review B5: scoped to the CURRENT task block — one historical green
+        # baseline must never license every later change-wave ("EVERY
+        # change-wave gets its own three lines", COV-9).
+        baseline_line = bool(re.search(r"Baseline verified GREEN", cur_block, re.M))
+        # Review B6: the THIRD COV-9 literal (pre-existing failures) now has a
+        # machine-recognized form — "Baseline has N pre-existing failures" plus
+        # a named disposition (awaiting decision / quarantined / escalation / ADR).
+        red_baseline = bool(re.search(r"Baseline has \d+ pre-existing failures", cur_block, re.M)) and bool(
+            re.search(r"awaiting decision|quarantin|escalat|ADR", cur_block, re.I))
+        escalation_skip = bool(re.search(r"COV-9 skipped[^\n]*escalat", cur_block, re.M | re.I))
+        # Review B5: the DOC state-skip is licensed only by an EXPLICIT
+        # `- class: DOC` — an unlabeled task block is not a DOC task.
+        doc_skip = bool(re.search(r"COV-9 skipped", cur_block, re.M)) and cls == "DOC"
+        check(baseline_line or red_baseline or escalation_skip or doc_skip,
+              "current task block missing the COV-9 baseline verdict (per change-wave): "
+              "`- Baseline verified GREEN`, or `- Baseline has N pre-existing failures` with a "
+              "named disposition, or `- COV-9 skipped —` (Class DOC only) / an escalation (§V11.3)")
 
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
@@ -591,6 +642,7 @@ def main():
                   f"verification_log.md line {i}: FAIL entry lacks `diagnosis:` clause (A4.1 Step 4)")
 
     # 12b) diagnosis substance (log-format lint) — the diagnosis must be one
+    group("12b")
     #      falsifiable clause, not a placeholder token (§A4.1 Step 4). The
     #      capture runs to the `| changed:` field (not the first `|`) so a
     #      diagnosis mentioning alternation is not truncated into a false
@@ -604,28 +656,33 @@ def main():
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
+        warn(w, "14")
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
@@ -634,6 +691,7 @@ def main():
               "tests/working_note.md still present at completion — distill into memory/ (A7.9) and delete it first (§A7.15 working-note lifecycle)")
 
     # 20) working-note creation side (§A7.15) — group 19 checks the note is
+    group("20")
     #     GONE at completion; this group checks it EXISTED during the work.
     #     Fence-aware (a quoted example launders nothing) and scoped to the
     #     LAST ITER-BEARING block — a trailing non-task `## ` heading must not
@@ -662,13 +720,20 @@ def main():
                   "or a stated `- working-note: na (<why>)` (§A7.15 creation side)")
 
     if GIT_TIMEOUT:
-        print("WARN groups 14-16: a git call timed out — content gates ran "
-              "on partial data (fail-open); re-run to confirm")
-
+        warn("groups 14-16: a git call timed out — content gates ran "
+             "on partial data (fail-open); re-run to confirm", "git")
+
+    all_fails = list(FAILS) + [{"code": w.get("code", CUR_GROUP), "severity": "warn", "detail": w.get("detail", str(w))} for w in WARN_LINES]
+    if args.json:
+        ok = not FAILS  # warns never flip ok (advisory by definition)
+        print(json.dumps({"ok": ok, "passes": PASSES, "fails": all_fails}))
+        sys.exit(0 if ok else 1)
+    for w in WARN_LINES:
+        print("WARN " + w.get("detail", str(w)))
     if FAILS:
         print("ASSERT FAILURES (%d):" % len(FAILS))
         for f in FAILS:
-            print("  - " + f)
+            print("  - " + f["detail"])
         sys.exit(1)
     print(f"assert_artifacts.py: all {PASSES} checks pass (exit 0)")
 
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index ed05a1b..bf8f4bc 100644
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
@@ -2747,6 +2779,269 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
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
+  // Review A2/B2: a symlinked FILE (tests/app.js -> ../src/app.js) used to
+  // keep the tests/ segment and escape — the whole path must be realpath'd.
+  try {
+    writeFileSync(path.join(root37, "src", "app.js"), "export const x = 1\n")
+    rmSync(path.join(root37, "tests", "app.js"), { force: true })
+    execFileSync("ln", ["-s", path.join(root37, "src", "app.js"), path.join(root37, "tests", "app.js")])
+    const fsym = await tryWrite(plugin37, root37, "tests/app.js", "ses_t37")
+    const fsymBlocked = typeof fsym === "string" && /GATE-BLOCKED/.test(fsym)
+    rec("T37d symlinked FILE tests/app.js -> src/app.js is NOT an evidence path", fsymBlocked, fsymBlocked ? "file-symlink escape blocked" : "ESCAPED via file symlink: " + fsym)
+  } catch (e) {
+    rec("T37d symlinked FILE tests/app.js -> src/app.js is NOT an evidence path", false, "fixture error: " + e.message)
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
+
+  // T38h — divergent KNOWN results must not bridge across unknowns (review A6)
+  for (let i = 0; i < 4; i++) await emitTool("ses_t38h", `b${i}`, i === 1 || i === 3 ? undefined : i < 2 ? "state A" : "state B")
+  rec("T38h known-A, unknown, known-B, unknown -> NO finding (no bridge across unknowns)", calls38d.abort === 1, `abort=${calls38d.abort}`)
+
+  // T38i — genuine user input decays the intervention budget (D1-④)
+  const root38e = newFixture("t38-decay")
+  write(root38e, "tests/verification_log.md", "placeholder — no iter entries\n")
+  const calls38e = { abort: 0, logs: [] }
+  const plugin38e = await VibeweaverAudit({
+    client: {
+      app: { log: async (e) => calls38e.logs.push((e && e.body && e.body.message) || "") },
+      session: { abort: async () => { calls38e.abort++ }, prompt: async () => {} },
+    },
+    directory: root38e,
+  })
+  const emit38e = (type, props) => plugin38e.event({ event: { type, properties: props } })
+  const sid38e = "ses_t38i"
+  await emit38e("message.part.updated", { sessionID: sid38e, part: { id: "k1", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
+  await emit38e("message.part.updated", { sessionID: sid38e, part: { id: "d0", type: "text", text: "degenerate line text here\n".repeat(4) } })
+  await emit38e("message.part.updated", { sessionID: sid38e, part: { id: "ok0", type: "text", text: "moving on\n" } })
+  await emit38e("message.part.updated", { sessionID: sid38e, part: { id: "d1", type: "text", text: "degenerate line text here\n".repeat(4) } })
+  await emit38e("message.part.updated", { sessionID: sid38e, part: { id: "ok1", type: "text", text: "moving on again\n" } })
+  await emit38e("message.part.updated", { sessionID: sid38e, part: { id: "d2", type: "text", text: "degenerate line text here\n".repeat(4) } })
+  const budgetLog = calls38e.logs.some((m) => /budget exhausted/i.test(m))
+  rec("T38i budget 2 spent -> 3rd episode log-only", calls38e.abort === 2 && budgetLog, `abort=${calls38e.abort} log=${budgetLog}`)
+  await emit38e("message.updated", { sessionID: sid38e, info: { id: "m_u", role: "user" } })
+  await emit38e("message.part.updated", { sessionID: sid38e, part: { id: "p_u", type: "text", messageID: "m_u", text: "human interjection — try a different angle\n" } })
+  await emit38e("message.part.updated", { sessionID: sid38e, part: { id: "ok2", type: "text", text: "understood\n" } })
+  await emit38e("message.part.updated", { sessionID: sid38e, part: { id: "d3", type: "text", text: "degenerate line text here\n".repeat(4) } })
+  rec("T38i genuine user input decays the budget (next episode fires again)", calls38e.abort === 3, `abort=${calls38e.abort}`)
+}
+
+// =====================================================================
+// T39 — source hygiene (PLAN §2 D5): plugin/core sources contain no
+// control characters (NUL/0x01 sentinels make rg treat files as binary);
+// companions stay within the one-Read 45KB budget (BL-17).
+// =====================================================================
+{
+  for (const f of ["vibeweaver-audit.js", "vibeweaver-gate.js", "scripts/vibeweaver-audit-core.js"]) {
+    const src = readFileSync(path.resolve(import.meta.dirname, "..", f), "utf8")
+    const bad = /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(src)
+    rec(`T39 ${f} contains no control characters (rg-searchable)`, !bad, bad ? "control byte present" : "clean")
+  }
+  const root39 = path.resolve(import.meta.dirname, "..")
+  const companions = ["COMPLETION_GATE.md", "TESTING_PROTOCOLS.md", "VERIFICATION_UPGRADES.md", "APPENDIX.md", "REFERENCE.md", "WORKFLOWS_EXTENDED.md", "MEMORY_RULES.md", "MEMORY_TEMPLATES.md", "ENGINEERING_STD.md", "CODING_PRINCIPLES.md"]
+  for (const f of companions) {
+    const n = readFileSync(path.join(root39, f)).length
+    rec(`T39 ${f} within the 45000B companion budget`, n <= 45000, `${n}B`)
+  }
+  const skillBytes = readFileSync(path.join(root39, "SKILL.md")).length
+  rec("T39 SKILL.md within the 49000B budget (T11 parity)", skillBytes < 49000, `${skillBytes}B`)
+}
+
 // ---------- summary ----------
 console.log("\n=== SUMMARY ===")
 console.log(`fixture checks: ${results.length}, failures: ${failures}${skips ? `, skipped: ${skips}` : ""}`)
diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
index 9f31edf..6265d96 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -354,16 +354,38 @@ function safeToolName(name) {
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
+// Review A6: divergent KNOWN results must not bridge across an unknown
+// (A[known s1], ?, B[known s2≠s1]) — the run summary tracks the last KNOWN
+// result and every known must agree with it.
+function resultsCompatible(runSummary, t) {
+  const rs = resultSummary(t)
+  if (rs != null && runSummary != null && rs !== runSummary) return false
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
@@ -371,6 +393,7 @@ export function identicalToolRunFinding(tools, minRun = IDENTICAL_RUN_MIN) {
   const seenPid = new Set()
   let run = 0
   let lastId = null
+  let runSummary = null
   let lastTool = ""
   let sample = ""
   for (let i = tools.length - 1; i >= 0; i--) {
@@ -395,9 +418,12 @@ export function identicalToolRunFinding(tools, minRun = IDENTICAL_RUN_MIN) {
     lastTool = tool
     if (lastId == null) {
       lastId = id
+      runSummary = resultSummary(t)
       sample = id
       run = 1
     } else if (id === lastId) {
+      if (!resultsCompatible(runSummary, t)) break // divergent known results = polling, not a loop
+      if (runSummary == null) runSummary = resultSummary(t)
       run++
     } else {
       break // same tool, different args — not the identical run
diff --git a/tests/test_assert_groups.py b/tests/test_assert_groups.py
index 22e43a8..b33915a 100644
--- a/tests/test_assert_groups.py
+++ b/tests/test_assert_groups.py
@@ -270,6 +270,51 @@ def main():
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
+    # S14 — Review B5 (A4.9): group 9 is scoped to the CURRENT task block —
+    # a historical green baseline must not license a later change-wave, and
+    # the DOC skip needs an EXPLICIT class (unlabeled block is not DOC).
+    fx = Fx()
+    (fx.d / "tests" / "verification_log.md").write_text(
+        "## Task: wave1 (old)\n- iter 1 PASS: smoke (evidence: scaffold, all 1/1 checks)\n"
+        "- Baseline verified GREEN\n"
+        "\n## Task: wave2 (current)\n- iter 1 PASS: x (evidence: log tests/x.log -> 1/1)\n")
+    r = fx.assert_run()
+    ok14a = r.returncode == 1 and "COV-9" in r.stdout
+    fx = Fx()
+    (fx.d / "tests" / "verification_log.md").write_text(
+        "## Task: unlabeled\n- iter 1 PASS: smoke (evidence: scaffold, all 1/1 checks)\n"
+        "- COV-9 skipped — reason: documentation-only change\n")
+    r = fx.assert_run()
+    ok14b = r.returncode == 1 and "COV-9" in r.stdout
+    fx = Fx()
+    (fx.d / "tests" / "verification_log.md").write_text(
+        "## Task: doc labeled\n- class: DOC — docs-only wave\n"
+        "- iter 1 PASS: smoke (evidence: scaffold, all 1/1 checks)\n"
+        "- COV-9 skipped — reason: documentation-only change (no runtime to baseline-test)\n")
+    r = fx.assert_run()
+    ok14c = r.returncode == 0
+    rec("S14 COV-9 per-block: old-block green never licenses; unlabeled skip fails; DOC skip passes",
+        ok14a and ok14b and ok14c,
+        f"old-block={ok14a} unlabeled={ok14b} doc={ok14c}")
+
     fails = [n for n, ok, _ in RESULTS if not ok]
     print(f"\n=== {len(RESULTS) - len(fails)}/{len(RESULTS)} pass" +
           (f" — FAILED: {', '.join(fails)}" if fails else " ==="))
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index c8b0365..047875b 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -1,4 +1,4 @@
-import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs"
+import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from "node:fs"
 import path from "node:path"
 import os from "node:os"
 import { fileURLToPath, pathToFileURL } from "node:url"
@@ -93,11 +93,51 @@ function findProjectRoot(startDirs) {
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
+    // Review A2/B2 (A4.9): when the target ITSELF exists and is a symlink
+    // (tests/app.js -> ../src/app.js), ancestor-only realpath kept the tests/
+    // segment and the write escaped the gate — resolve the whole path.
+    if (existsSync(filePath)) {
+      try {
+        return realpathSync(filePath)
+      } catch {
+        /* fall through to the ancestor walk */
+      }
+    }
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
@@ -378,20 +418,85 @@ function loopFinding(text) {
 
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
+  const injected = (sess && sess.injectedPrompts) || []
+  for (const pid of Object.keys(parts)) {
+    const txt = parts[pid]
+    if (typeof txt !== "string" || !txt) continue
+    const mid = sess.partMsg ? sess.partMsg[pid] : null
+    const role = mid && sess.roles ? sess.roles[mid] : null
+    if (role === "user") continue
+    if (isPluginInjected(txt)) continue
+    // identity exclusion (review B5/A3): a part that CARRIES a prompt this
+    // plugin sent (exact head match) is our own injection echoed back — the
+    // prefix strip only covers the first line, this covers the body.
+    if (injected.some((p) => p && txt.includes(p.slice(0, 200)))) continue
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
@@ -409,8 +514,17 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
@@ -459,11 +573,8 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
@@ -471,6 +582,10 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
@@ -498,13 +613,11 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
@@ -542,8 +655,14 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
 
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
@@ -556,7 +675,7 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     const audit = auditProject({
       root,
       sessionID,
-      sessionText: sess.text,
+      sessionText: assistantCorpus(sess),
       tools: sess.tools,
       skillLoaded: loaded,
       phase,
@@ -626,7 +745,10 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
@@ -669,6 +791,14 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
@@ -705,7 +835,7 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
                 })()
               )
             : null)
-        : loopFinding(reasoningChannel ? sess.reasoning : sess.text)
+        : loopFinding(reasoningChannel ? stripCodeFences(sess.reasoning) : loopCorpus(sess))
       // per-turn absolute ceiling (hermes #127234: periodic detectors can
       // answer "not yet" forever for shapes they cannot see — the ceiling is
       // the bound that makes runaway output finite). Synthesized once per
@@ -773,6 +903,13 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       }
       lg[usedKey]++
       flush() // arming + budget must survive a mid-episode restart (F9)
+      // record the corrective text as OUR injection (identity exclusion in
+      // assistantCorpus — review A3/B5: the prefix strip covers the first
+      // line, this covers a quoted/echoed body)
+      const injectedText = loopRecoveryText(finding)
+      if (!Array.isArray(sess.injectedPrompts)) sess.injectedPrompts = []
+      sess.injectedPrompts.push(injectedText)
+      if (sess.injectedPrompts.length > 5) sess.injectedPrompts = sess.injectedPrompts.slice(-5)
       void log({
         service: "vibeweaver-loopguard",
         level: "warn",
@@ -991,6 +1128,13 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
@@ -1024,7 +1168,9 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
@@ -1067,7 +1213,7 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
   }
 
   const observeToolEnd = (sessionID, tool, result) => {
-    if (tool !== "bash" || typeof sessionID !== "string" || !sessionID) return
+    if (typeof sessionID !== "string" || !sessionID || typeof tool !== "string" || !tool) return
     // Tool.Result = { output?, content?: string | Content[], metadata? } —
     // content is the model-visible channel; output is the structured value.
     const content = result && typeof result === "object" ? result.content : result
@@ -1081,7 +1227,7 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     if (!text) return
     const sess = touchSession(sessionID)
     for (let i = sess.tools.length - 1; i >= 0; i--) {
-      if (sess.tools[i].tool === "bash" && !sess.tools[i].output) {
+      if (sess.tools[i].tool === tool && !sess.tools[i].output) {
         sess.tools[i].output = text.slice(0, OUT_CAP)
         break
       }
@@ -1162,17 +1308,17 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
index 535c82b..eba24c1 100644
--- a/vibeweaver-gate.js
+++ b/vibeweaver-gate.js
@@ -1,5 +1,5 @@
-import { execFileSync } from "node:child_process"
-import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs"
+import { execFile, execFileSync } from "node:child_process"
+import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from "node:fs"
 import path from "node:path"
 
 // vibeweaver physical gate — https://opencode.ai
@@ -36,11 +36,98 @@ import path from "node:path"
 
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
+// Review B4 (A4.9): a verdict that only passed under a lenient flag combo
+// (--existing / --backend-only) is surfaced ONCE per project+flags — the
+// combo sweep is how the gate copes with unknown task type (strict is tried
+// first), but a lenient-only pass must be visible, never silent.
+const LENIENT_NOTED = new Set()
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
+  const addDirRecursive = (dir, depth) => {
+    try {
+      for (const f of readdirSync(dir).sort()) {
+        const p = path.join(dir, f)
+        let st
+        try {
+          st = statSync(p)
+        } catch {
+          continue
+        }
+        if (st.isDirectory()) {
+          if (depth > 0) addDirRecursive(p, depth - 1)
+        } else {
+          add(p)
+        }
+      }
+    } catch {
+      parts.push("~")
+    }
+  }
+  add(path.join(root, "tests", "assert_artifacts.py"))
+  add(path.join(root, "tests", "verification_log.md"))
+  add(path.join(root, "tests", "acceptance.md"))
+  add(path.join(root, "tests", "working_note.md"))
+  add(path.join(root, "tests", "project_profile.json"))
+  add(path.join(root, "tests", "review_package.md"))
+  addDirRecursive(path.join(root, "tests"), 3)
+  addDirRecursive(path.join(root, "memory"), 2)
+  addDirRecursive(path.join(root, "script"), 3)
+  add(path.join(root, ".git", "HEAD"))
+  add(path.join(root, ".git", "index"))
+  return parts.join("|") + "\n" + gitDigest(root)
+}
+
+// Review A1 (A4.9): the content gates (groups 14/15/16/17) read `git diff
+// HEAD` + untracked files — the cache key MUST see that surface or a cached
+// green verdict silently outlives a wave-diff change (a newly written source
+// file or untracked .env would never re-run the secret scan). Digest = the
+// porcelain status listing + a stat of every dirty/untracked path.
+function gitDigest(root) {
+  try {
+    const out = execFileSync("git", ["status", "--porcelain"], { cwd: root, encoding: "utf8", timeout: 2000 })
+    const parts = [out]
+    for (const line of out.split("\n")) {
+      const raw = line.slice(3).trim().replace(/^"|"$/g, "")
+      if (!raw) continue
+      const p = raw.includes("->") ? raw.split("->").pop().trim() : raw
+      const abs = path.join(root, p)
+      try {
+        const s = statSync(abs)
+        parts.push(`${p}:${s.size}@${s.mtimeMs}`)
+      } catch {
+        parts.push(`${p}:-`)
+      }
+    }
+    return parts.join("\n")
+  } catch {
+    return "no-git"
+  }
+}
 
 function sizeOf(p) {
   try {
@@ -69,49 +156,130 @@ function findProjectRoot(startDirs) {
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
@@ -134,13 +302,39 @@ function inlineCheck(root) {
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
+      if (RESULT_CACHE.size >= RESULT_CACHE_MAX) RESULT_CACHE.clear()
+      RESULT_CACHE.set(key, null) // cache the CLEAN verdict (the note is out-of-band)
+      const flags = r.flags || ""
+      if (flags && flags !== "(none)") {
+        const noteKey = root + "|" + flags
+        if (!LENIENT_NOTED.has(noteKey)) {
+          LENIENT_NOTED.add(noteKey)
+          if (LENIENT_NOTED.size > 64) LENIENT_NOTED.clear()
+          return {
+            blocking: [],
+            warnings: [
+              `assert_artifacts.py passed only under ${flags} — the strict run reported: ${((r.attempts && r.attempts[0] && String(r.attempts[0].output).split("\n")[0]) || "failures").slice(0, 120)} (expected for Modify-Existing/backend tasks; suspicious for new projects)`,
+            ],
+          }
+        }
+      }
+      return null
+    }
+    {
+      const { blocking, warnings } = collectMessages(r.attempts)
+      result = { blocking, warnings, attempts: r.attempts.map((a) => `[${a.flags}]`) }
+    }
+    if (RESULT_CACHE.size >= RESULT_CACHE_MAX) RESULT_CACHE.clear()
+    RESULT_CACHE.set(key, result)
+    return result
   }
   const failures = inlineCheck(root)
   if (failures.length) return { blocking: failures, warnings: [], attempts: [], inline: true }
@@ -218,26 +412,69 @@ function blockMessage(root, result) {
 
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
+    // Review A2/B2 (A4.9): when the target ITSELF exists and is a symlink
+    // (tests/app.js -> ../src/app.js), ancestor-only realpath kept the tests/
+    // segment and the write escaped the gate — resolve the whole path.
+    if (existsSync(filePath)) {
+      try {
+        return realpathSync(filePath)
+      } catch {
+        /* fall through to the ancestor walk */
+      }
+    }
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
 
@@ -278,14 +515,17 @@ function parseTriggers(fm) {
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
@@ -327,33 +567,52 @@ function recordCueFires(root, notes) {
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
@@ -514,9 +773,9 @@ function recordMemoryDelivery(root, kind) {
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
@@ -524,30 +783,32 @@ function gateCheckWrite(directory, filePath) {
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
@@ -643,7 +904,7 @@ async function server({ client, directory }) {
     "tool.execute.after": async (input, output) => {
       if (!GATED_TOOLS.has(input.tool)) return
       const filePath = input.args && typeof input.args.filePath === "string" ? input.args.filePath : null
-      const r = gateCheckWrite(directory, filePath)
+      const r = await gateCheckWrite(directory, filePath)
       if (r && r.block) throw new Error(r.block)
       if (r && r.notes) {
         for (const note of r.notes) {
@@ -693,7 +954,7 @@ async function server({ client, directory }) {
         return
       }
       if (!event || event.type !== "session.idle") return
-      const r = gateIdleCheck(directory)
+      const r = await gateIdleCheck(directory)
       if (r) {
         await logToHost(client && client.app, {
           service: "vibeweaver-gate",
@@ -728,7 +989,7 @@ async function setup(ctx) {
     if (event.status !== "completed") return
     const input = event.input
     const filePath = input && typeof input === "object" && typeof input.filePath === "string" ? input.filePath : null
-    const r = gateCheckWrite(directory, filePath)
+    const r = await gateCheckWrite(directory, filePath)
     if (r && r.block) throw new Error(r.block)
     if (r && r.notes) appendNotesToV2Result(event, r.notes)
     const cue = firstTouchCue(directory)
@@ -754,7 +1015,7 @@ async function setup(ctx) {
             }
           }
           if (!v2EventIsIdle(event)) continue
-          const r = gateIdleCheck(directory)
+          const r = await gateIdleCheck(directory)
           if (r) {
             await logToHost(null, {
               service: "vibeweaver-gate",
```
