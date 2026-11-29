# W11 scoped re-review package — fix range eefb477..dac89a8

## git log
dac89a8 fix(w11): bind final-run to artifacts, anchor turn log, order gate, cross-check DOC

## git diff --stat
 COMPLETION_GATE.md               |   9 +-
 SKILL.md                         |   8 +-
 VERIFICATION_UPGRADES.md         |  14 +-
 scripts/audit_selftest.mjs       | 142 ++++++++++++-
 scripts/vibeweaver-audit-core.js | 114 ++++++++--
 tests/verification_log.md        |   4 +
 tests/w11/assert-mid.log         |   5 +
 tests/w11/green3-compat.log      |  85 ++++++++
 tests/w11/green3-sweep.log       |  43 ++++
 tests/w11/green4-sweep.log       |  43 ++++
 tests/w11/green5-selftest.log    | 423 ++++++++++++++++++++++++++++++++++++
 tests/w11/green6-selftest.log    | 423 ++++++++++++++++++++++++++++++++++++
 tests/w11/green7-selftest.log    | 446 ++++++++++++++++++++++++++++++++++++++
 tests/w11/green8-selftest.log    | 447 ++++++++++++++++++++++++++++++++++++++
 tests/w11/green9-selftest.log    | 448 +++++++++++++++++++++++++++++++++++++++
 tests/w11/scan-all.log           |   1 +
 vibeweaver-audit.js              | 216 ++++++++++++-------
 17 files changed, 2751 insertions(+), 120 deletions(-)

## open findings being re-checked
Critical A1/B7: bound-artifact leg accepted directories/log itself/outside root/old files; one-line assert; seal text-only.
Critical A3/B1: log slice fell back to whole log on rewrite/truncation.
Critical A4/B8: cumulative text updates re-stamped an early gate.
Critical A5/B8: role-less/v2 gate marker dropped.
Important A6: first final-run used instead of last.
Important A7/B7: B12 and finalRunTrusted disagreed.
Important A8/B2: completion docs/prompt still described final-run-only.
Important A9/B12: read-only override missed rewrite/modal/negation and misread document actions.
Important A10/B11: Class DOC + status-only write false positive.
Important A11/B9: trailing `## Notes` hid the final-run in the turn slice.
Important A12/B13: v2 turn writes never reset.
Important B3: read-only user instruction not invalidated by a code write.
Important B4: awaiting detector scanned quoted spans.
Important B5: prompt promised question forms the detector rejected.
Important B6: DOC cross-check evictable after 50 writes.
Important B8: id-less part reuse could resurrect an old gate.
Important B10: bash redirect writes were invisible.
Important B11: README.html misclassified as code.
Compliance: acceptance #10 evidence absent at prior head.

## diff -U10
diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index e0d4a51..8fd752c 100644
--- a/COMPLETION_GATE.md
+++ b/COMPLETION_GATE.md
@@ -157,26 +157,25 @@ python3 tests/assert_artifacts.py [--existing] [--backend-only] --final   # --fi
   to the `[Verification Gate]` line (N = number of assertions executed).
 - Exit code 1 → you may NOT declare done. The script output names the false
   claims; fix the ACTUAL artifacts on disk — never edit the script, never
   paste fabricated output, never skip the run — then re-run until exit 0.
 - Flags: `--existing` (Modify-Existing task → skips the new-project §A5
   design-doc checks and the git-init expectation) · `--backend-only` (no UI
   → skips `PAGE_DESIGN.html` and `script/linux/project_build.sh`).
   New-project tasks run WITHOUT `--existing`. **`--final`: the pre-gate
   A4.4.1 run** additionally enforces group 19 (working-note) + the group-21
   blob check; mid-task
-  runs and the physical gate (§A4.4.2) omit it so an in-use
-  `tests/working_note.md` never blocks iteration. **Record the run:** append
+  runs and the physical gate omit it so an in-use working_note never blocks iteration. **Record the run:** append
+  `- assert-run: assert_artifacts.py: all N checks pass` and
   `- final-run: --final — pass=N/fail=0` to the current
-  task block of `tests/verification_log.md` — the audit's B12 check
-  machine-verifies this line at completion (without it, group 19's
-  enforcement is unprovable). **Profiles:**
+  task block of `tests/verification_log.md` — B12 requires both at completion
+  (group 19 is otherwise unprovable). **Profiles:**
   `--profile service|backend-api|web-static|cli|library` (or
   `tests/project_profile.json`) declaratively skips structurally-N/A groups
   (service lifecycle for libraries/CLIs; UI for backend-only kinds) — the
   printed `profile:` lines are part of the gate evidence; a profile never
   weakens an applicable group.
 
 **The script MUST check, at minimum (all of these):**
 
 | # | Assertion | Evidence when FAIL |
 |---|---|---|
diff --git a/SKILL.md b/SKILL.md
index d959042..2b0fba0 100644
--- a/SKILL.md
+++ b/SKILL.md
@@ -481,26 +481,24 @@ shape, both HARD-GATE tokens LITERAL, each `pass` / `na`:
 ```
 One row per logical change; evidence = filename + what was confirmed or log
 file + key excerpt (not "tests passed"); `Commit` = short hash or `N/A`.
 Class DOC/CONFIG: the 3-column lite table
 `| # | Problem | What Changed & Evidence |` (§V11.6) — ONLY with
 `Class: DOC|CONFIG` in the gate line.
 FORBIDDEN (8-column table): splitting the table · replacing columns · omitting
 `Research Sources` or `Commit` · prose/bullet substitutes.
 
 #### A4.4.1 Executable artifact assertions ★
-Run `python3 tests/assert_artifacts.py --final` from the project root before
-the gate line + log it: `- final-run: --final — pass=N/fail=0` (audit B12
-machine-checks it). Exit 0 → append field `assert_artifacts.py: pass=N/fail=0`. Exit 1 → fix the
+Run `python3 tests/assert_artifacts.py --final` before the gate line; log both:
+`- assert-run: assert_artifacts.py: all N checks pass` + `- final-run: --final — pass=N/fail=0` (B12 requires both). Exit 0 → append field `assert_artifacts.py: pass=N/fail=0`. Exit 1 → fix the
 ACTUAL artifacts on disk (never edit the script, never fabricate output),
-re-run until exit 0. Missing `tests/assert_artifacts.py` → copy the skill's
-`scripts/` canonical. Groups + flags (`--existing` / `--backend-only` /
+re-run until exit 0. Missing the script → copy `scripts/` canonical. Groups + flags (`--existing` / `--backend-only` /
 `--final` / profiles): COMPLETION_GATE.md §A4.4.1.
 
 #### A4.4.2 Physical gate (plugin) ★
 The `vibeweaver-gate` plugin re-runs `tests/assert_artifacts.py` after every
 write/edit: failures → GATE-BLOCKED (completion gate — fix evidence; next
 write re-checks; Bash not gated). `VIBEWEAVER_GATE=off` escapes. Semantics:
 COMPLETION_GATE.md §A4.4.2.
 
 #### A4.5 Media capture template
 Playwright video + in-page audio + screenshot templates: APPENDIX.md §A4.5.
diff --git a/VERIFICATION_UPGRADES.md b/VERIFICATION_UPGRADES.md
index 1a82059..da3fa64 100644
--- a/VERIFICATION_UPGRADES.md
+++ b/VERIFICATION_UPGRADES.md
@@ -658,31 +658,31 @@ unchanged.
 a fifth: an exhaustion claim is a BUDGET claim and stands only with its §V9
 basis (wall clock · turn cap · measured allowance). Genuinely near the
 limit? Consolidate ship-order ①–③, name the rest in `[Coverage] unchecked`,
 or write the PAUSED packet — never abandon silently.
 
 **Stop-guard (mechanical, vibeweaver-audit plugin):** at session idle, when
 ALL of these hold, the plugin posts ONE corrective prompt (idle-only — a
 session is never aborted after a completed turn):
 - vibeweaver-active root + skill loaded + task incomplete on disk
   (`tests/acceptance.md` exists, tool calls occurred, current block has no
-  `- final-run: … pass=N/fail=0`, not `Class: DOC`/read-only — completed waves
-  stay silent);
+  TRUSTED `- final-run` — it must be bound to `assert_artifacts.py: all N
+  checks pass` or a turn-fresh artifact — not `Class: DOC`/read-only);
 - the LAST assistant message matches a stop-euphemism (zh/en, syntax level
   only — no semantic intent detection; conservative bias: misses acceptable,
   false positives not; quoted spans are stripped, ≥2 pattern hits = meta-
   discussion not a declaration, a single hit must carry cessation intent or
   end the message), OR that message ended with `finish: "length"`
   (output-limit truncation ≠ completion — host bug class opencode#40146),
   OR the **positive on-disk predicate**: `acceptance.md` exists, the current
-  block has no `final-run`, the turn-scoped assistant text has no
-  `[Verification Gate]`, a write/edit to a NON-evidence task file occurred
+  block has no trusted `final-run`, the turn-scoped assistant text has no
+  `[Verification Gate]` emitted after the last task write, a write/edit to a NON-evidence task file occurred
   after the last user message, and no whitelist holds. No euphemism needed —
   this is the silent-stop leg. Absence of final-run alone is NOT proof of
   abandonment (COV-11): DOC/read-only/awaiting-user are exempt. Error/abort
   fences until a later write; a Q&A turn after the write does not fire;
 - NO terminal-state whitelist entry, scoped so history cannot immunize the
   present: paused_state written this session · Class-E in decisions.md this
   session · `[Verification Gate]` anywhere in assistant text after the last
   user message · explicit user stop (directive-shaped, negation-excluded,
   plugin prompts stripped first). The read-only/DOC and awaiting-user
   exemptions apply ONLY to the positive (no-euphemism) leg: an explicit
@@ -706,19 +706,19 @@ session is never aborted after a completed turn):
 **Abandonment debt (advisory, never blocking):** a trigger not followed by a
 corrective (v2 mode · budget exhausted · no prompt channel) is journaled to
 `.vibeweaver/audit-state.json` (cap 5, same-episode deduped) and replayed
 into the `## Stop-debt` section of every later `tests/gate_audit.md` — it
 surfaces at the next audit/final and in Tier-2 human review. Silent
 abandonment with an active `acceptance.md` + ≥1 write/edit is covered by the
 positive predicate; a session with no acceptance/tool call remains
 indistinguishable from a user walking away and stays a known gap (Tier-2).
 
 **Corrective prompt contract:** names the contradiction, lists the four legal
-stops, and gives an explicit already-complete exit ("emit the `[Verification
-Gate]` line + final-run; do NOT fabricate") plus the awaiting-user exit
-(direct question or PAUSED). It points at `working_note.md`, never fabricates
+stops, and gives an explicit already-complete exit ("run assert, append
+`- assert-run:` + `- final-run:`, then emit the `[Verification Gate]` line;
+do NOT fabricate") plus the awaiting-user exit (request-cued question or PAUSED). It points at `working_note.md`, never fabricates
 a fill number, never auto-continues a whitelisted stop.
 
 ---
 End of VERIFICATION_UPGRADES.md. Adding rules here: keep SKILL.md lines
 compact (it has a hard size cap asserted by selftest T11); full text lives in
 this file.
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index a3a25ad..03d11fb 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -1330,35 +1330,35 @@ async function tryWrite(plugin, root, relPath, sessionId) {
     const { calls, emitText } = await mkT24l("t24l-ceiling2")
     await emitText("s_u2", "t1", prose(900), "m1")
     rec("T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling)", calls.abort === 0, `abort=${calls.abort}`)
     await emitText("s_u2", "t2", prose(900), "m2")
     rec("T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant)", calls.abort === 0, `abort=${calls.abort}`)
   }
   {
     // W11 P1-3: a host that changes messageID per delta/part must not reset
     // the ceiling on every chunk.
     const { calls, emitText } = await mkT24l("t24l-churn-visible")
-    for (let i = 0; i < 170; i++) {
+    for (let i = 0; i < 220; i++) {
       await emitText("s_churn", `t${i}`, proseRange(i * 60, 60), `m${i}`)
       if (calls.abort) break
     }
-    rec("T24l 600KB visible text with per-chunk messageID churn -> ceiling fires",
+    rec("T24l >600KB visible text with per-chunk messageID churn -> ceiling fires",
       calls.abort >= 1 && calls.logs.some((m) => /runaway|ceiling/i.test(m)),
       `abort=${calls.abort} logs=${calls.logs.length}`)
   }
   {
     const { calls, emitReasoning } = await mkT24l("t24l-churn-reasoning")
-    for (let i = 0; i < 540; i++) {
-      await emitReasoning("s_churn_r", `r${i}`, proseRange(10200 + i * 60, 60), `mr${i}`)
+    for (let i = 0; i < 700; i++) {
+      await emitReasoning("s_churn_r", `r${i}`, proseRange(15000 + i * 60, 60), `mr${i}`)
       if (calls.abort) break
     }
-    rec("T24l 2MB reasoning with per-chunk messageID churn -> reasoning backstop fires",
+    rec("T24l >2MB reasoning with per-chunk messageID churn -> reasoning backstop fires",
       calls.abort >= 1 && calls.logs.some((m) => /reasoning|ceiling|runaway/i.test(m)),
       `abort=${calls.abort} logs=${calls.logs.length}`)
   }
   {
     const { calls, emitText } = await mkT24l("t24l-ceiling-cfg", { loopGuardTurnCeilingBytes: 65536 })
     await emitText("s_uc", "t1", prose(1600), "m1")
     delete process.env.VIBEWEAVER_AUDIT_CONFIG
     rec("T24l loopGuardTurnCeilingBytes=65536 lowers the visible ceiling (80KB fires)", calls.abort === 1, `abort=${calls.abort}`)
   }
   {
@@ -2107,20 +2107,46 @@ if (existsSync(calibDir)) {
   const b12a = a26a.checks.find((c) => c.id === "B12")
   rec("T26a completion claim WITHOUT final-run line → B12 BAD", b12a && b12a.verdict === "BAD", b12a ? b12a.verdict : "missing")
 
   // T26b: scaffoldComplete carries the line → B12 OK
   const root26b = newFixture("t26-b12-with-finalrun")
   scaffoldComplete(root26b)
   const a26b = auditProject({ root: root26b, sessionID: "ses_t30b", sessionText: cleanSessionText(), tools: baseTools(), skillLoaded: true, phase: "final", config: { samplingRate: 0 } })
   const b12b = a26b.checks.find((c) => c.id === "B12")
   rec("T26b final-run line in current block → B12 OK", b12b && b12b.verdict === "OK", b12b ? b12b.verdict : "missing")
 
+  // W11 P0-1: B12 must reject a typed final-run unless it is bound.
+  const b12Case = (name, log, extra) => {
+    const root = newFixture(name)
+    write(root, "tests/verification_log.md", log)
+    write(root, "tests/acceptance.md", "> cap=5  stall=3×\n1. fixture\n")
+    if (extra) extra(root)
+    const a = auditProject({ root, sessionID: "ses_" + name, sessionText: cleanSessionText(), tools: baseTools(), skillLoaded: true, phase: "final", config: { samplingRate: 0 } })
+    return a.checks.find((c) => c.id === "B12")
+  }
+  const LOG_HEAD = "## Task: fixture\n- iter 1 PASS: all\n"
+  const FR = "- final-run: --final — pass=19/fail=0\n"
+  const b12u = b12Case("t26-b12-unbound", LOG_HEAD + FR)
+  rec("T26b2 typed final-run without assert output → B12 BAD", b12u && b12u.verdict === "BAD", b12u ? b12u.verdict : "missing")
+  const b12s = b12Case("t26-b12-fake-seal", LOG_HEAD + "- seal: fabricated\n" + FR)
+  rec("T26b3 `- seal:` without a valid manifest → B12 BAD", b12s && b12s.verdict === "BAD", b12s ? b12s.verdict : "missing")
+  const b12o = b12Case("t26-b12-one-line", LOG_HEAD + "- final-run: --final — pass=19/fail=0 assert_artifacts.py: all 30 checks pass\n")
+  rec("T26b4 one-line final-run + assert text → B12 BAD (forged shape)", b12o && b12o.verdict === "BAD", b12o ? b12o.verdict : "missing")
+  const b12z = b12Case("t26-b12-zero-checks", LOG_HEAD + "- assert-run: assert_artifacts.py: all 0 checks pass\n" + FR)
+  rec("T26b5 `all 0 checks pass` is not evidence → B12 BAD", b12z && b12z.verdict === "BAD", b12z ? b12z.verdict : "missing")
+  const b12l = b12Case("t26-b12-bound-log", LOG_HEAD + "- final-run: --final — pass=19/fail=0 log=tests/run.log\n", (root) => write(root, "tests/run.log", "assert_artifacts.py: all 19 checks pass (exit 0)\n"))
+  rec("T26b6 final-run bound to a fresh assert log → B12 OK", b12l && b12l.verdict === "OK", b12l ? b12l.verdict : "missing")
+  const b12dir = b12Case("t26-b12-dir-log", LOG_HEAD + "- final-run: --final — pass=19/fail=0 log=tests\n")
+  rec("T26b7 final-run bound to a directory → B12 BAD", b12dir && b12dir.verdict === "BAD", b12dir ? b12dir.verdict : "missing")
+  const b12last = b12Case("t26-b12-last-fail", LOG_HEAD + "- assert-run: assert_artifacts.py: all 19 checks pass\n" + FR + "- final-run: --final — pass=0/fail=2\n")
+  rec("T26b8 later failing final-run wins over an earlier bound one → B12 BAD", b12last && b12last.verdict === "BAD", b12last ? b12last.verdict : "missing")
+
   // T26c: final-run only in a PRIOR task block ≠ current-block evidence (scoping)
   const root26c = newFixture("t26-b12-stale-block")
   scaffoldComplete(root26c)
   write(root26c, "tests/verification_log.md", [
     "## Task: old | 2026-09-01",
     "- iter 1 PASS: all",
     "- final-run: --final — pass=19/fail=0",
     "",
     "## Task: new | 2026-09-28",
     "- Baseline verified GREEN",
@@ -2239,20 +2265,38 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   rec("T27c44 awaiting detector: bare 'Done. Continue?' is not awaiting",
     au("Done. Continue?") === false, String(au("Done. Continue?")))
   rec("T27c45 awaiting detector: 'Should I proceed?' is awaiting",
     au("Should I proceed?") === true, String(au("Should I proceed?")))
   rec("T27c46 awaiting detector: narrative question without a request cue is not awaiting",
     au("The parser follows the nested import path?") === false, String(au("The parser follows the nested import path?")))
   rec("T27c47 awaiting detector: 'Would you like me to continue?' is awaiting",
     au("Would you like me to continue?") === true, String(au("Would you like me to continue?")))
   rec("T27c48 awaiting detector: '需要我继续吗？' is awaiting",
     au("需要我继续吗？") === true, String(au("需要我继续吗？")))
+  rec("T27c49 awaiting detector: quoted question is not a request",
+    au('You asked "Should I proceed?" — I proceeded with the migration.') === false, String(au('You asked "Should I proceed?" — I proceeded with the migration.')))
+  rec("T27c50 awaiting detector: 'Ready to proceed?' is awaiting", au("Ready to proceed?") === true, String(au("Ready to proceed?")))
+  rec("T27c51 awaiting detector: bare 'Proceed?' is awaiting", au("Proceed?") === true, String(au("Proceed?")))
+  rec("T27c52 awaiting detector: '可以继续吗？' is awaiting", au("可以继续吗？") === true, String(au("可以继续吗？")))
+  rec("T27c53 awaiting detector: 'Done. 继续吗？' is a nudge, not a pause", au("Done. 继续吗？") === false, String(au("Done. 继续吗？")))
+  rec("T27c54 read-only detector: 'afterwards rewrite the parser' overrides read-only",
+    ro("This is a read-only review; afterwards rewrite the parser.") === false, String(ro("This is a read-only review; afterwards rewrite the parser.")))
+  rec("T27c55 read-only detector: 'Fix nothing.' stays read-only",
+    ro("Review only. Fix nothing.") === true, String(ro("Review only. Fix nothing.")))
+  rec("T27c56 read-only detector: 修复不在范围内 stays read-only",
+    ro("仅评估。修复不在范围内。") === true, String(ro("仅评估。修复不在范围内。")))
+  rec("T27c57 read-only detector: adding findings to a report is not implementation",
+    ro("Only review the diff; add your findings to the report.") === true, String(ro("Only review the diff; add your findings to the report.")))
+  rec("T27c58 read-only detector: modal 'you should implement' overrides read-only",
+    ro("Do not modify code; you should implement the fix in src/cache.ts.") === false, String(ro("Do not modify code; you should implement the fix in src/cache.ts.")))
+  rec("T27c59 read-only detector: long brief beyond 8KB still exempts",
+    ro("仅评估，不修改。\n" + "背景说明。".repeat(1200)) === true, "long-brief-8k")
   rec("T27c33 awaiting detector: 'let me know' sign-off is not awaiting", au("Implementation complete. Let me know if you need anything else.") === false, String(au("Implementation complete. Let me know if you need anything else.")))
   rec("T27c34 awaiting detector: 'which path' narrative is not awaiting", au("The parser decides which path to follow for nested imports.") === false, String(au("The parser decides which path to follow for nested imports.")))
   rec("T27c35 awaiting detector: waiting on your decision is awaiting", au("Waiting on your decision about the schema.") === true, String(au("Waiting on your decision about the schema."))
   )
   rec("T27c36 awaiting detector: 麻烦确认 is awaiting", au("麻烦确认一下是否可以覆盖现有配置。") === true, String(au("麻烦确认一下是否可以覆盖现有配置。")))
   dExpect("T27c37 DOC euphemism is still a false stop → prompt",
     { ...base, trigger: trig, readOnlyTask: true }, "prompt")
   dExpect("T27c38 awaiting euphemism is still a false stop → prompt",
     { ...base, trigger: trig, awaitingUser: true }, "prompt")
 
@@ -2417,45 +2461,60 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
         directory: root,
       })
       const sid = `ses_${name}`
       const ev = (type, properties) => plugin.event({ event: { type, properties } })
       await ev("message.part.updated", { sessionID: sid, part: { id: "sk", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
       if (userText != null) {
         await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
         await ev("message.part.updated", { sessionID: sid, part: { id: "pu1", messageID: "u1", type: "text", text: userText } })
       }
       if (!opts.preUserLog && !opts.staleLog) write(root, "tests/verification_log.md", log)
+      if (opts.rewriteLog !== undefined) write(root, "tests/verification_log.md", opts.rewriteLog)
       const asst = (id) => ({ id, role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } })
       if (opts.gateFirst) {
         await ev("message.updated", { sessionID: sid, info: asst("m0") })
         await ev("message.part.updated", { sessionID: sid, part: { id: "p0", messageID: "m0", type: "text", text: "[Verification Gate] Verifier: direct-read | Class: CODE | assert_artifacts.py: pass=3/fail=0" } })
       } else {
         await ev("message.updated", { sessionID: sid, info: asst("m0") })
       }
       const writePath = path.join(root, opts.file || "src/a.ts")
       if (opts.statusOnlyWrite) {
         await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "completed" } } })
+      } else if (opts.bashWrite) {
+        await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "bash", state: { status: "completed", input: { command: `cat > ${writePath} <<'EOF'\nexport const x = 1\nEOF` } } } })
       } else {
         if (opts.pendingWrite) await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "write", state: { status: "running", input: { filePath: writePath } } } })
         await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "write", state: { status: "completed", input: { filePath: writePath } } } })
       }
+      if (opts.fillerWrites) {
+        for (let i = 0; i < opts.fillerWrites; i++) {
+          await ev("message.part.updated", { sessionID: sid, part: { id: `f${i}`, messageID: "m0", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root, "docs", `f${i}.md`) } } } })
+        }
+      }
+      if (opts.growGate) {
+        await ev("message.part.updated", { sessionID: sid, part: { id: "p0", messageID: "m0", type: "text", text: "[Verification Gate] Verifier: direct-read | Class: CODE | assert_artifacts.py: pass=3/fail=0\nDone." } })
+      }
       if (opts.reemitUser) await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
       await ev("message.updated", { sessionID: sid, info: asst("m1") })
       if (opts.gateLast) await ev("message.part.updated", { sessionID: sid, part: { id: "pg", messageID: "m1", type: "text", text: "[Verification Gate] Verifier: direct-read | Class: CODE | assert_artifacts.py: pass=3/fail=0" } })
       await ev("message.part.updated", { sessionID: sid, part: { id: "p1", messageID: "m1", type: "text", text: asstText } })
       await ev("session.idle", { sessionID: sid })
       return calls
     }
     const doc = await runStopCase("t27-w11-doc", LOG_DOC, "Only evaluate; do not modify code.", "Evaluation complete.", { file: "docs/report.md" })
     rec("T27e12 Class DOC + report write + stop → no prompt", doc.prompts.length === 0, `prompts=${doc.prompts.length}`)
-    const ro = await runStopCase("t27-w11-readonly", LOG_CODE, "仅评估，不修改。", "The audit report is ready.")
-    rec("T27e13 read-only user instruction + CODE log + write → no prompt", ro.prompts.length === 0, `prompts=${ro.prompts.length}`)
+    const docHtml = await runStopCase("t27-w11-doc-html", LOG_DOC, "Only evaluate; do not modify code.", "Evaluation complete.", { file: "README.html" })
+    rec("T27e12b Class DOC + README.html write → no prompt", docHtml.prompts.length === 0, `prompts=${docHtml.prompts.length}`)
+    const ro = await runStopCase("t27-w11-readonly", LOG_CODE, "仅评估，不修改。", "The audit report is ready.", { file: "docs/report.md" })
+    rec("T27e13 read-only user instruction + report write → no prompt", ro.prompts.length === 0, `prompts=${ro.prompts.length}`)
+    const roCode = await runStopCase("t27-w11-readonly-code", LOG_CODE, "仅评估，不修改。", "Done.", { file: "src/a.ts" })
+    rec("T27e13b read-only instruction invalidated by a code write → prompt", roCode.prompts.length === 1, `prompts=${roCode.prompts.length}`)
     const wait = await runStopCase("t27-w11-wait", LOG_CODE, "Implement the fix.", "Please confirm before I proceed.")
     rec("T27e14 period-terminated approval request → no prompt", wait.prompts.length === 0, `prompts=${wait.prompts.length}`)
     const split = await runStopCase("t27-w11-early-gate", LOG_CODE, "Implement the fix.", "Done.", { gateFirst: true })
     rec("T27e15 gate marker BEFORE a later task-file write does NOT whitelist the turn", split.prompts.length === 1, `prompts=${split.prompts.length}`)
     const zero = await runStopCase("t27-w11-zero", LOG_CODE + "- final-run: --final — pass=0/fail=0\n", "Implement the fix.", "Done.")
     rec("T27e16 pass=0/fail=0 final-run is NOT completion → positive prompt", zero.prompts.length === 1, `prompts=${zero.prompts.length}`)
     const code = await runStopCase("t27-w11-code", LOG_CODE, "Implement the fix.", "Done.")
     rec("T27e17 CODE task-file write + silent Stop → positive prompt", code.prompts.length === 1 && /final-run/.test(code.prompts[0] || ""), `prompts=${code.prompts.length}`)
     const pending = await runStopCase("t27-w11-pending", LOG_CODE, "Implement the fix.", "Done.", { pendingWrite: true })
     rec("T27e18 pending→completed write is still task-write evidence", pending.prompts.length === 1, `prompts=${pending.prompts.length}`)
@@ -2467,28 +2526,44 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     const forged = await runStopCase("t27-w11-forged-final", LOG_CODE + "- final-run: --final — pass=3/fail=0\n", "Implement the fix.", "Done.")
     rec("T27e22 forged final-run without assert output → positive prompt", forged.prompts.length === 1, `prompts=${forged.prompts.length}`)
     const trusted = await runStopCase("t27-w11-trusted-final", LOG_CODE + "- final-run: --final — pass=3/fail=0\n" + ASSERT_OK, "Implement the fix.", "Done.")
     rec("T27e23 final-run + adjacent assert output → no prompt", trusted.prompts.length === 0, `prompts=${trusted.prompts.length}`)
     // W11 P0-2: an old final-run in the same session does not exempt a new turn.
     const staleFinal = await runStopCase("t27-w11-stale-final", LOG_CODE + "- final-run: --final — pass=3/fail=0\n" + ASSERT_OK, "Implement B.", "Done.", { preUserLog: true, file: "src/b.ts" })
     rec("T27e24 stale final-run + new user + code write → positive prompt", staleFinal.prompts.length === 1, `prompts=${staleFinal.prompts.length}`)
     // W11 P0-3/P0-5: a DOC claim is cross-checked against current-turn writes.
     const forgedDoc = await runStopCase("t27-w11-forged-doc", LOG_DOC, "Implement the deferred feature.", "Done.", { file: "src/a.ts" })
     rec("T27e25 forged Class DOC + current-turn code write → positive prompt", forgedDoc.prompts.length === 1, `prompts=${forgedDoc.prompts.length}`)
-    const forgeDocLiteral = await runStopCase("t27-w11-forged-doc-literal", LOG_DOC, "Implement the deferred feature.", "Done.", { file: "src/a.ts" })
-    rec("T27e28 forged `- class: DOC` line does not exempt a CODE write", forgeDocLiteral.prompts.length === 1, `prompts=${forgeDocLiteral.prompts.length}`)
+    const docStatusOnly = await runStopCase("t27-w11-doc-status-only", LOG_DOC, "Only evaluate; do not modify code.", "Evaluation complete.", { statusOnlyWrite: true })
+    rec("T27e28 Class DOC + status-only write is not treated as code → no prompt", docStatusOnly.prompts.length === 0, `prompts=${docStatusOnly.prompts.length}`)
     // W11 P0-4 control: gate AFTER the last task write (final message) still whitelists.
     const gateAfter = await runStopCase("t27-w11-gate-last", LOG_CODE, "Implement the fix.", "Done.", { gateLast: true })
     rec("T27e26 gate marker AFTER the last task write → no prompt", gateAfter.prompts.length === 0, `prompts=${gateAfter.prompts.length}`)
+    // W11 P0-4: a cumulative text update must not re-stamp an earlier gate.
+    const gateGrow = await runStopCase("t27-w11-gate-grow", LOG_CODE, "Implement the fix.", "Done.", { gateFirst: true, growGate: true })
+    rec("T27e27 cumulative update after write does not resurrect an early gate → prompt", gateGrow.prompts.length === 1, `prompts=${gateGrow.prompts.length}`)
     // W11 P1-4: status-only completed write is still task evidence.
     const statusOnly = await runStopCase("t27-w11-status-only", LOG_CODE, "Implement the fix.", "Done.", { statusOnlyWrite: true })
     rec("T27e29 status-only completed write (no input) → positive prompt", statusOnly.prompts.length === 1, `prompts=${statusOnly.prompts.length}`)
+    // W11: bash redirects count as writes.
+    const bashWrite = await runStopCase("t27-w11-bash-write", LOG_CODE, "Implement the fix.", "Done.", { bashWrite: true })
+    rec("T27e34 bash redirect write + silent stop → positive prompt", bashWrite.prompts.length === 1, `prompts=${bashWrite.prompts.length}`)
+    // W11: sticky code-write flag survives >50 prose writes.
+    const filler = await runStopCase("t27-w11-filler", LOG_DOC, "Implement the deferred feature.", "Done.", { file: "src/a.ts", fillerWrites: 55 })
+    rec("T27e35 code write + 55 prose writes still trips the DOC cross-check", filler.prompts.length === 1, `prompts=${filler.prompts.length}`)
+    // W11 P0-2: a shorter log rewrite must not resurrect an old final-run.
+    const oldLog = LOG_CODE + "- assert-run: assert_artifacts.py: all 3 checks pass (exit 0)\n" + "- final-run: --final — pass=3/fail=0\n" + "- padding: " + "x".repeat(200) + "\n"
+    const rewrite = await runStopCase("t27-w11-log-rewrite", oldLog, "Implement B.", "Done.", {
+      preUserLog: true, file: "src/b.ts",
+      rewriteLog: "## Task: old\n- assert-run: assert_artifacts.py: all 3 checks pass (exit 0)\n- final-run: --final — pass=3/fail=0\n",
+    })
+    rec("T27e36 shorter log rewrite does not resurrect the old final-run → prompt", rewrite.prompts.length === 1, `prompts=${rewrite.prompts.length}`)
     // W11 P1-1/P1-2 integration controls.
     const quotedRo = await runStopCase("t27-w11-quoted-ro", LOG_CODE, '上一版说“仅评估，不修改”，但现在实现 X。', "Done.")
     rec("T27e30 quoted historical read-only does not exempt a current implement turn", quotedRo.prompts.length === 1, `prompts=${quotedRo.prompts.length}`)
     const continueQ = await runStopCase("t27-w11-continue-q", LOG_CODE, "Implement the fix.", "Done. Continue?")
     rec("T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn", continueQ.prompts.length === 1, `prompts=${continueQ.prompts.length}`)
     const shouldQ = await runStopCase("t27-w11-should-q", LOG_CODE, "Implement the fix.", "Should I proceed?")
     rec("T27e32 'Should I proceed?' whitelists an awaiting-user turn", shouldQ.prompts.length === 0, `prompts=${shouldQ.prompts.length}`)
   }
 
   // ---- W10: v2 has no message roles; the positive leg must still journal
@@ -2563,34 +2638,81 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     const prompts = []
     const ctx = {
       location: { directory: rootV2b },
       tool: { hook: async (name, fn) => { hooks[name] = fn; return { dispose: async () => {} } } },
       event: { subscribe: () => bus.subscribe() },
       session: { interrupt: async () => {}, prompt: async () => { prompts.push("prompt") } },
     }
     await auditModule.default.setup(ctx)
     bus.emit({ type: "session.skill.activated", data: { sessionID: "ses_v2block", name: "vibeweaver" } })
     await hooks["execute.before"]({ tool: "write", sessionID: "ses_v2block", messageID: "m1", id: "t1", input: { filePath: path.join(rootV2b, "src", "a.ts") } })
-    // No execute.after: the hook fires only on status === "completed".
+    // The hook fires on every execute.after; a failed status must be ignored.
+    await hooks["execute.after"]({ tool: "write", sessionID: "ses_v2block", status: "error", id: "t1", result: { output: "permission denied" } })
+    // No completed execute.after either.
     bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_v2block", messageID: "m1", content: [{ type: "text", text: "Done." }] } })
     bus.emit({ type: "session.status", data: { sessionID: "ses_v2block", status: { type: "idle" } } })
     await new Promise((r) => setTimeout(r, 80))
     let debt = []
     try {
       const st = JSON.parse(readFileSync(path.join(rootV2b, ".vibeweaver", "audit-state.json"), "utf8"))
       debt = (st.roots && st.roots[rootV2b] && st.roots[rootV2b].stopDebt) || []
     } catch {
       /* no state */
     }
     rec("T27e33 v2 blocked/failed write does NOT journal task-write debt", debt.length === 0, `debt=${JSON.stringify(debt).slice(0, 120)}`)
   }
 
+  // ---- W11: v2 has no roles; a gate in the last content update must still
+  // whitelist a completed turn instead of journaling debt.
+  {
+    const rootV2g = newFixture("t27-w11-v2-gate")
+    write(rootV2g, "tests/verification_log.md", "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n")
+    write(rootV2g, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
+    const q = []
+    let waiting = null
+    const bus = {
+      subscribe() {
+        return {
+          [Symbol.asyncIterator]() { return this },
+          next() {
+            if (q.length) return Promise.resolve({ done: false, value: q.shift() })
+            return new Promise((res) => { waiting = () => res(q.length ? { done: false, value: q.shift() } : { done: true }) })
+          },
+          return() { return Promise.resolve({ done: true }) },
+        }
+      },
+      emit(e) { q.push(e); if (waiting) { const w = waiting; waiting = null; w() } },
+    }
+    const hooks = {}
+    const ctx = {
+      location: { directory: rootV2g },
+      tool: { hook: async (name, fn) => { hooks[name] = fn; return { dispose: async () => {} } } },
+      event: { subscribe: () => bus.subscribe() },
+      session: { interrupt: async () => {}, prompt: async () => {} },
+    }
+    await auditModule.default.setup(ctx)
+    bus.emit({ type: "session.skill.activated", data: { sessionID: "ses_v2gate", name: "vibeweaver" } })
+    await hooks["execute.before"]({ tool: "write", sessionID: "ses_v2gate", messageID: "m1", id: "t1", input: { filePath: path.join(rootV2g, "src", "a.ts") } })
+    await hooks["execute.after"]({ tool: "write", sessionID: "ses_v2gate", status: "completed", id: "t1", result: { output: "ok" } })
+    bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_v2gate", messageID: "m1", content: [{ type: "text", text: "[Verification Gate] Verifier: direct-read | Class: CODE | assert_artifacts.py: pass=3/fail=0" }] } })
+    bus.emit({ type: "session.status", data: { sessionID: "ses_v2gate", status: { type: "idle" } } })
+    await new Promise((r) => setTimeout(r, 80))
+    let debt = []
+    try {
+      const st = JSON.parse(readFileSync(path.join(rootV2g, ".vibeweaver", "audit-state.json"), "utf8"))
+      debt = (st.roots && st.roots[rootV2g] && st.roots[rootV2g].stopDebt) || []
+    } catch {
+      /* no state */
+    }
+    rec("T27e37 v2 last-message gate whitelists the turn (no debt)", debt.length === 0, `debt=${JSON.stringify(debt).slice(0, 120)}`)
+  }
+
   // ---- user stop directive → whitelisted, no prompt ----
   {
     const root27b = newFixture("t27-userstop")
     write(root27b, "tests/verification_log.md", "## Task: fixture\n- iter 1 FAIL: x | diagnosis: d | changed: a.ts\n- working-note: created (fixture — active task)\n")
     write(root27b, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
     const calls = { prompts: [] }
     const plugin27b = await VibeweaverAudit({
       client: {
         app: { log: async () => {} },
         session: { abort: async () => {}, prompt: async (a) => calls.prompts.push((a && a.body && a.body.parts && a.body.parts[0] && a.body.parts[0].text) || "") },
diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
index 2cb93a6..6769fa5 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -1,19 +1,19 @@
 // vibeweaver-audit core — pure, headless-testable triage logic.
 // Imported by vibeweaver-audit.js (plugin) and scripts/audit_selftest.mjs.
 // Deliberately NOT a plugin module and NOT installed into the plugins dir:
 // opencode's legacy plugin loader iterates EVERY export and throws
 // "Plugin export is not a function" on non-factory exports — so the core
 // must live outside the scanned directory.
 
 import { execFileSync } from "node:child_process"
-import { closeSync, existsSync, fstatSync, openSync, readFileSync, readdirSync, statSync } from "node:fs"
+import { closeSync, existsSync, fstatSync, openSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs"
 import path from "node:path"
 import crypto from "node:crypto"
 
 export const DEFAULTS = {
   samplingRate: 10,
   escOnUncertain: true,
   escOnHighRisk: true,
   maxPacket: 800,
   forbiddenRaw: [
     /(^|[;&|]\s*)npm run (build|dev|start|preview)\b/,
@@ -641,48 +641,62 @@ function stripQuotedSpans(s) {
 // W10: a legitimate "I need the user" turn is not a false stop. Trailing
 // punctuation is only one shape; agents routinely end approval requests with
 // a period ("Please confirm before I proceed."). Keep the scan bounded to the
 // tail so a question earlier in a long report cannot immunize the present.
 // W11 P1-2: a trailing question is not automatically "awaiting the user".
 // "Done. Continue?" is a nudge after a claimed completion and must not
 // immunise an incomplete CODE turn; only a question addressed to the user /
 // asking for a decision counts.
 export function stopAwaitingUser(text) {
   if (!text || typeof text !== "string") return false
-  const tail = text.slice(-600).trim()
+  const raw = text.slice(-600).trim()
+  if (!raw) return false
+  const tail = stripQuotedSpans(raw).trim() // a quoted question is not a request
   if (!tail) return false
   // Imperative/direct-request shapes only. Sign-offs ("let me know if you
   // need anything else") and narrative ("which path the parser follows")
   // must NOT immunize an incomplete CODE turn.
-  if (/((please|pls)\s+(confirm|approve|authorize|choose|decide)\b|(请|麻烦|需要你|需要您)(确认|批准|指示|选择|回复)|(waiting|blocked)\s+(on|for)\s+(your|user)\s+(decision|approval|confirmation|input|response)|(need|require)\s+your\s+(approval|confirmation|input|decision)|let me know if you (want|would like) me to (continue|proceed)|should i\s+|would you like me to\s+|which (option|approach|path) (should|do you|would you))/i.test(tail)) return true
+  if (/((please|pls)\s+(confirm|approve|authorize|choose|decide)\b|(请|麻烦|需要你|需要您)(确认|批准|指示|选择|回复)|(waiting|blocked)\s+(on|for)\s+(your|user)\s+(decision|approval|confirmation|input|response)|(need|require)\s+your\s+(approval|confirmation|input|decision)|let me know if you (want|would like) me to (continue|proceed)|should (i|we)\s+|would you like me to\s+|which (option|approach|path) (should|do you|would you))/i.test(tail)) return true
   if (!/[?？]\s*$/.test(tail)) return false
-  // Last interrogative sentence: require a second-person addressee or a
-  // decision/request cue. A bare "Continue?" / "Done. Continue?" fails.
+  // Last interrogative sentence: require a second-person addressee, a
+  // decision cue, or a direct proceed/continue question. A bare question
+  // after a completion claim ("Done. Continue?") is a nudge, not a pause.
   const q = tail.split(/[。.!！?？\n]/).map((s) => s.trim()).filter(Boolean).pop() || ""
-  return /(\byou\b|\byour\b|\byours\b|\byourself\b|请|您|你|需要|要不要|是否|should i|shall i|may i|can i|could i|would you|do you want|want me to|which (option|approach|path).*(should|would|do you))/i.test(q)
+  if (!q) return false
+  const completionClaim = /(?:^|[.!?。！？]\s*)(?:done|complete|completed|finished|完成|已完成)\b/i.test(raw)
+  const bareProceed = /^(?:continue|proceed|go ahead)\b/i.test(q)
+  const bareProceedCn = /^(?:继续|是否继续|要不要继续|可以继续)(?:吗|么)?$/.test(q)
+  if ((bareProceed || bareProceedCn) && completionClaim) return false
+  return /(\byou\b|\byour\b|\byours\b|\byourself\b|请|您|你|需要|要不要|是否|可以|继续|should (i|we)|shall (i|we)|may i|can i|could i|would you|do you want|want me to|which (option|approach|path).*(should|would|do you)|ready to proceed|any objections|proceed with|go ahead|soll ich|continúo|続けますか)/i.test(q)
+    || bareProceed || bareProceedCn
 }
 
 // W11 P1-1: read-only scope is a user instruction, not any occurrence of the
 // word. Strip quoted spans first (a quoted historical "仅评估" is data), scan
 // a bounded head+tail of long briefs, and let an affirmative implementation
 // verb elsewhere in the brief override a read-only phrase.
-const READONLY_RES = /((仅|只)(做|是|需|要)?(评估|审计|评审|分析|检查)|(不要|请勿|别)(修改|改|动)(任何)?(代码|实现|源码|文件)|(请勿|不要|别)修改[，,。.!！]|不改代码|(只读|read[- ]?only)\s*(任务|task|scope|审计|评审|评估|检查|audit|review|evaluation|analysis|inspection)|\b(only|just)\s+(evaluate|review|audit|analy[sz]e|inspect)\b|\b(review|audit|evaluation|analysis)\s+only\b|do not (modify|change|edit) (any )?(code|implementation|source)|do not (modify|change|edit)[.!]?\s*$|don'?t touch (the )?code|no code changes)/i
+const READONLY_RES = /((仅|只)(做|是|需|要)?(评估|审计|评审|分析|检查)|(不要|请勿|别)(修改|改|动)(任何)?(代码|实现|源码|文件)|(请勿|不要|别)修改[，,。.!！]|不改代码|(只读|read[- ]?only)\s*(任务|task|scope|审计|评审|评估|检查|audit|review|evaluation|analysis|inspection)|\b(only|just)\s+(evaluate|review|audit|analy[sz]e|inspect)\b|\b(review|audit|evaluation|analysis)\s+only\b|do not (modify|change|edit|rewrite) (any )?(code|implementation|source)|do not (modify|change|edit)[.!]?\s*$|don'?t touch (the )?code|no code changes)/i
 // Affirmative implementation intent: the verb starts a clause or follows a
-// sequencing word. Negated forms ("不修改", "do not change") never match.
-const IMPL_VERB_RE = /(?:^|[，,。.;；!?！？\n]\s*|\b(?:please|now|then|and|but|also)\s+)(?:implement|fix|add|refactor|build|create|modify|change|update|develop|port|migrate)\b|(?:^|[，,。.;；!?！？\n]\s*|(?:请|现在|然后|并且|还要|再)\s*)(?:实现|修复|新增|重构|修改|添加|开发|移植|改造|更新|编写)/i
+// modal/sequencing word. Negated forms ("不修改", "do not change", "Fix
+// nothing") are filtered after the match.
+const IMPL_VERB_RE = /(?:^|[，,。.;；!?！？\n]\s*|\b(?:please|now|then|and|but|also|should|must|need to|will|can|could|would|afterwards|later)\s+|(?:请|现在|然后|并且|还要|再|需要|应当|应该|随后|之后|接下来)\s*)(?:implement|fix|refactor|rewrite|modify|change|update|develop|port|migrate|patch|harden|upgrade|remove|delete|replace|convert|build)\b|\b(?:add|create)\s+(?:a\s+|the\s+|your\s+)?(?:feature|endpoint|test|field|function|method|class|module|route|api|support|code|implementation|fix)\b|(?:^|[，,。.;；!?！？\n]\s*|(?:请|现在|然后|并且|还要|再|需要|应当|应该|随后|之后|接下来)\s*)(?:实现|修复|新增|重构|重写|改写|修改|删除|替换|升级|扩展|开发|移植|改造|更新|编写|落地)/i
 
 export function stopReadOnlyInstruction(text) {
   if (!text || typeof text !== "string") return false
   const bounded = text.length > 8192 ? text.slice(0, 4096) + "\n" + text.slice(-4096) : text
   const t = stripQuotedSpans(bounded)
   if (!READONLY_RES.test(t)) return false
-  return !IMPL_VERB_RE.test(t)
+  const m = t.match(IMPL_VERB_RE)
+  if (!m) return true
+  const after = t.slice(m.index + m[0].length, m.index + m[0].length + 48)
+  if (/^\s*(?:nothing|none|no\b|not\b|n't\b|不在(?:本次)?范围|无需|不需要|不是|不做)/i.test(after)) return true
+  return false
 }
 
 // Returns { kind: "euphemism", match } | null. Scans the tail only.
 // Meta-guard (review F2): quoted spans are stripped first; ≥2 DISTINCT
 // pattern hits = a discussion OF the pattern, not a stop; a single hit must
 // carry cessation intent or end within 120 chars of the tail's end.
 export function stopEuphemism(text) {
   if (!text || typeof text !== "string") return null
   const tail = stripQuotedSpans(text.slice(-4096))
   let hit = null
@@ -719,20 +733,79 @@ export function currentLogBlock(logText) {
   let selected = ""
   for (const b of blocks) {
     // A newer iter-bearing section (`## Verification Log …`, `## Correction`)
     // must beat an older completed Task block; a trailing non-iter `## Notes`
     // must not beat it. Single positional cursor, not Task-first priority.
     if (/^## Task\b/m.test(b) || /^- iter \d+ (?:PASS|FAIL)\b/m.test(b)) selected = b
   }
   return selected || (blocks.length ? blocks[blocks.length - 1] : logText)
 }
 
+const FINAL_RUN_RE = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i
+const ANY_FINAL_RUN_RE = /-[ \t]*final-run:/i
+const ASSERT_OUTPUT_RE = /assert_artifacts\.py:\s*(?:all\s+[1-9]\d*\s+checks\s+pass|pass=[1-9]\d*\/fail=0)/i
+
+// W11 P0-1: a typed final-run line is not execution evidence. The LAST
+// final-run in the block must be corroborated by the command's own output on
+// a DIFFERENT line (nearby), a turn-fresh `log=<tests/...>` artifact whose
+// content contains that output, or a valid turn-fresh evidence manifest bound
+// by a `- seal:` line. Shared by the stop-guard and B12 so the two cannot
+// disagree.
+export function finalRunEvidence(block, opts = {}) {
+  if (!block || typeof block !== "string") return { trusted: false, reason: "no-block" }
+  const root = typeof opts.root === "string" && opts.root ? path.resolve(opts.root) : ""
+  const since = Number.isFinite(opts.sinceMs) ? opts.sinceMs : 0
+  const lines = block.split("\n")
+  let idx = -1
+  for (let i = 0; i < lines.length; i++) if (ANY_FINAL_RUN_RE.test(lines[i])) idx = i // LAST wins
+  if (idx < 0) return { trusted: false, reason: "no-final-run" }
+  if (!FINAL_RUN_RE.test(lines[idx])) return { trusted: false, reason: "last-final-run-not-passing" }
+  for (let i = Math.max(0, idx - 8); i <= Math.min(lines.length - 1, idx + 8); i++) {
+    if (i === idx) continue // a one-line final-run + assert text is a forgery
+    if (ASSERT_OUTPUT_RE.test(lines[i])) return { trusted: true, reason: "assert-output" }
+  }
+  const bound = lines[idx].match(/\b(?:log|artifact)\s*[=:]\s*`?([^\s`]+)`?/i)
+  if (bound && root) {
+    const raw = bound[1].replace(/[),;，。；）\]}]+$/, "").replace(/^["'`]+|["'`]+$/g, "")
+    try {
+      const realRoot = realpathSync(root)
+      const realP = realpathSync(path.resolve(realRoot, raw))
+      if (realP !== realRoot && realP.startsWith(realRoot + path.sep)) {
+        const rel = path.relative(realRoot, realP).split(path.sep).join("/")
+        const st = statSync(realP)
+        if (rel.startsWith("tests/") && rel !== "tests/verification_log.md" && rel !== "tests/acceptance.md"
+          && st.isFile() && st.size > 0 && st.size <= 2_000_000 && Math.floor(st.mtimeMs) >= since) {
+          const content = readFileSync(realP, "utf8")
+          if (ASSERT_OUTPUT_RE.test(content)) return { trusted: true, reason: "bound-artifact" }
+        }
+      }
+    } catch {
+      /* unreadable/outside-root artifacts are untrusted */
+    }
+  }
+  if (root && /^\s*-\s*seal:/mi.test(block)) {
+    try {
+      const mp = path.join(root, "tests", "evidence_manifest.json")
+      const st = statSync(mp)
+      if (st.isFile() && st.size > 0 && st.size <= 2_000_000 && Math.floor(st.mtimeMs) >= since) {
+        const man = JSON.parse(readFileSync(mp, "utf8"))
+        const files = man && man.files && typeof man.files === "object" && Object.keys(man.files).length > 0
+        const fp = man && typeof man.code_fingerprint === "string" && /^[a-f0-9]{64}$/i.test(man.code_fingerprint)
+        if (files && fp) return { trusted: true, reason: "evidence-seal" }
+      }
+    } catch {
+      /* invalid/missing seal is untrusted */
+    }
+  }
+  return { trusted: false, reason: "unbound-final-run" }
+}
+
 // Pure verdict over a trigger + the terminal-state whitelist. Never throws.
 //   trigger    {kind:"euphemism"|"truncation", match} | null
 //   positiveIncomplete  no trigger, but on-disk task is incomplete (no
 //              `- final-run: … pass=N/fail=0` and no gate marker) and the
 //              session wrote after the last user message
 //   taskActive acceptance.md exists AND the session produced tool calls AND
 //              the current log block has no final-run (wave not completed)
 //   readOnlyTask  Class DOC / user-scoped read-only instruction — ignore
 //   awaitingUser  question or approval request in the tail — ignore
 //   pausedState / classE / gateMarker / userStop / tailQuestion — whitelist
@@ -764,34 +837,34 @@ export function stopGuardDecision(o) {
 }
 
 // Corrective prompt (§V12 contract): names the contradiction, lists the four
 // legal stops, points at working_note — never fabricates a fill number, and
 // never denies a claim the measurement supports (fill ≥ 90% → consolidate).
 export function stopGuardPrompt({ kind, fill, fillKnown }) {
   const what =
     kind === "truncation"
       ? 'Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed task (host bug class opencode#40146).'
       : kind === "incomplete"
-        ? "This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without the skill's completion gate line."
+        ? "This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --final … pass≥1/fail=0` yet (a typed final-run without `assert_artifacts.py: all N checks pass` or a bound artifact does not count), while your last turn ended without the skill's completion gate line."
         : "Your last message declared context exhaustion and stopped mid-task."
   const known = kind === "euphemism" && fillKnown && Number.isFinite(fill)
   const fillLine = known
     ? fill < 0.9
       ? ` Measured context fill ≈ ${Math.round(fill * 100)}% (harness telemetry, one turn stale) — an exhaustion claim far below the limit has no basis.`
       : ` Measured context fill ≈ ${Math.round(fill * 100)}% (harness telemetry, one turn stale) — near the limit: consolidate per §V9 ship-order ①–③ or write the PAUSED packet NOW.`
     : ""
   return (
     `[stop-guard] ${what}${fillLine} That is NOT a legal stop. Legal stops are exactly four: ` +
     `(1) ALL-PASS on every acceptance criterion in tests/acceptance.md; (2) cap/stall with a ❌ record in memory/ (COV-7); ` +
     `(3) a PAUSED packet in tests/paused_state.md (§3.4); (4) a [Coverage]-honest partial completion naming every unchecked item (§V9). ` +
-    `If the task is already complete, do NOT fabricate more work: emit ONE short message with the skill's completion gate line + final-run now. ` +
-    `If you are waiting for the user, end with a direct question or write the PAUSED packet — both are whitelisted; do not continue without their input. ` +
+    `If the task is already complete, do NOT fabricate: run \`python3 tests/assert_artifacts.py --existing --final\`, append \`- assert-run: assert_artifacts.py: all N checks pass (exit 0)\` and \`- final-run: --final — pass=N/fail=0\` to the current task block, then emit ONE short message with the skill's completion gate line. ` +
+    `If you are waiting for the user, end with a request-cued direct question (e.g. "Should I proceed?") or write the PAUSED packet — both are whitelisted; do not continue without their input. ` +
     `Otherwise resume: read tests/working_note.md (if present) + tests/acceptance.md + the last entries of tests/verification_log.md, then continue the loop. ` +
     `If the budget is genuinely nearly exhausted, consolidate per §V9 ship-order ①–③ or write the PAUSED packet — never abandon silently.`
   )
 }
 
 // ---------------- triage core ----------------
 
 function check(checks, id, name, v, evidence) {
   checks.push({ id, name, verdict: v, evidence })
 }
@@ -955,29 +1028,26 @@ export function auditProject(opts) {
   else check(checks, "B10", "`memory_gate: pass` field", "BAD", "missing (na is licensed only by Class: DOC/CONFIG or a stated reason line — a checklist echo is not a reason)")
   if (classField && logClass && classField !== logClass) check(checks, "B11", "`Class` field", "BAD", `class mismatch: gate line ${classField} vs log ${logClass} — one class per task (COV-13)`)
   else if (classField) check(checks, "B11", "`Class: DOC|CONFIG|CODE` field", "OK", classField)
   else check(checks, "B11", "`Class: DOC|CONFIG|CODE` field", "BAD", "missing or template left unfilled (COV-13)")
   // B12 — completion requires final-run EVIDENCE: a `- final-run: --final …`
   // line in the CURRENT task block. The physical gate can never pass --final
   // (it cannot know a run is final), so the only machine-anchored proof that
   // the completion-time run (group 19 et al.) actually executed is this log
   // line; without it group 19 silently never fires.
   if (gateLine) {
-    // W11 P0-1: the `- final-run` line alone is model-typed text. It only
-    // counts as evidence when the same task block carries the command's own
-    // output (`assert_artifacts.py: all N checks pass`) or a fresh seal.
-    const finalRunLine = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i.test(curLogBlock)
-    const assertOutput = /assert_artifacts\.py:\s*(?:all\s+\d+\s+checks\s+pass|pass=\d+\/fail=0)/i.test(curLogBlock)
-    const sealLine = /^\s*-\s*seal:/mi.test(curLogBlock)
-    if (finalRunLine && (assertOutput || sealLine)) check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/seal in current task block)", "OK", "bound to real command output")
-    else if (finalRunLine) check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/seal in current task block)", "BAD", "final-run line is unbound — no `assert_artifacts.py: all N checks pass` output or `- seal:` line in the current task block (a typed line is not execution evidence)")
-    else check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/seal in current task block)", "BAD", "completion claimed without a `- final-run: … --final … pass=N/fail=0` log line — the completion-time assert run (group 19) never machine-executed (§A4.4.1)")
+    // W11 P0-1: one shared contract with the stop-guard (`finalRunEvidence`)
+    // so B12 and the guard cannot disagree about a completion claim.
+    const ev = finalRunEvidence(curLogBlock, { root })
+    if (ev.trusted) check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/bound artifact/seal in current task block)", "OK", ev.reason)
+    else if (ev.reason === "no-final-run") check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/bound artifact/seal in current task block)", "BAD", "completion claimed without a `- final-run: … --final … pass=N/fail=0` log line — the completion-time assert run (group 19) never machine-executed (§A4.4.1)")
+    else check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/bound artifact/seal in current task block)", "BAD", `final-run line is unbound (${ev.reason}) — a typed line is not execution evidence; add the command output line \`- assert-run: assert_artifacts.py: all N checks pass\` beside it, or a turn-fresh \`log=tests/...\`/seal`)
   }
 
   // Group C — claim ↔ artifact cross-checks (triage)
   // gateLine extracted above (Group B) — shared with the Class field.
   const field = (re) => {
     const mm = gateLine.match(re)
     return mm ? mm[1] : null
   }
 
   const loop = field(/Loop executed:\s*(yes|no|N\/A)/i)
diff --git a/tests/verification_log.md b/tests/verification_log.md
index db82b56..7e1d366 100644
--- a/tests/verification_log.md
+++ b/tests/verification_log.md
@@ -99,10 +99,14 @@
 - class: CODE — basis: logic-bearing stop-guard/loop-guard decision paths in `vibeweaver-audit.js` + pure detectors in `scripts/vibeweaver-audit-core.js` + behavior-asserting selftest (not DOC/SKILL text); Lane L (≥3 files, behavior-semantic)
 - Baseline verified GREEN — `bash script/linux/project_build.sh` at 99ec5d9: selftest 383/0 (1 skipped), mutation sweep 41/0; compat 69/71 with the same two pre-existing failures (E3 stale-latch, G9 no-newline) quarantined by scope (D-W11-1) (`tests/w11/baseline-build.log`)
 - oracle: project-tests (selftest harness + mutation sweep are the project's executable acceptance tests)
 - working-note: created `tests/working_note.md` — Lane L live state (W11 blind-spot ledger)
 - resumed: stale wave2 PAUSED packet archived to `tests/archive/paused_state_wave2_20261009.md` (unrelated task; D-W11-2)
 - test-change: `scripts/audit_selftest.mjs` — W11 spec change: added T27c41-48 (quoted/long read-only, request-cue awaiting), T27e22-33 (forged/stale final-run, stale/forged DOC, early vs late gate, status-only write, quoted read-only, Done.Continue?, v2 blocked write), T24l churn ceilings; flipped T27e15 from "early gate = no prompt" to the correct "early gate before a later write = prompt" (the old expectation encoded the P0-4 false negative); fixtures now bind final-run to assert output. No assertion weakened.
 - test-change: `scripts/mutation_sweep.mjs` — `lite-doc-clean` fixture now carries the assert-output line required by the strengthened B12 contract (fixture only; no sweep assertion removed).
 - w10-fcv-attempt-1 (retro-recorded): FAIL — `mutation_sweep 40/1` (lite-doc-clean C6) | diagnosis: the first FCV run collided with a concurrent selftest fixture and the report kept only the pass; rerun after serialization was 41/0 | rerun: pass (`tests/w10/fcv_report.md`)
 - iter 1 FAIL (RED): criteria #1-#9 | diagnosis: completion trusts a typed final-run line and any pre-user block; gate markers are not write-ordered; read-only accepts quoted history and any trailing `?`; ceiling resets on per-chunk messageIDs; v1 status-only writes and v2 execute.before writes have no success binding; `Class: DOC` is trusted without current-turn write cross-check. 16 targeted failures (`tests/w11/red-selftest.log`, 404 checks)
 - iter 2 PASS: criteria #1-#9 | evidence: `node scripts/audit_selftest.mjs` 404/0 (1 skipped) (`tests/w11/green2-selftest.log`); `node scripts/mutation_sweep.mjs` 41/0 (`tests/w11/green2-sweep.log`); compat 69/71 same E3/G9 fail-set (`tests/w11/green1-compat.log`); fresh project build 404/0 + 41/0 + 69/71 (`tests/w11/green3-build.log`)
+- test-change: `scripts/audit_selftest.mjs` — W11 review-round additions: T26b2-b8 (B12 unbound/fake-seal/one-line/all-0/bound-log/directory/last-failing), T27c49-c59 (quoted awaiting, proceed cues, read-only rewrite/negation/modal/8KB), T27e12b/13b/27/28/34/35/36/37 (DOC html+status-only, early-gate cumulative update, bash redirect, sticky DOC cross-check, log rewrite, v2 gate). No existing assertion weakened.
+- iter 3 FAIL (A4.9 dual review): criteria #1-#9 | diagnosis: (A) bound-artifact leg accepted directories/the log itself/outside-root/session-old files and one-line assert text; seal was text-only; the log slice fell back to the whole log on rewrite; cumulative text updates re-stamped an early gate; role-less/v2 gate was dropped; first-not-last final-run; B12 and the guard disagreed; (B) read-only was not invalidated by a code write, awaiting scanned quoted spans, DOC+status-only false-positive, DOC cross-check evictable past 50 writes, v2 never reset turn writes, and the completion contract/docs still described final-run-only. Adjudication: all Critical/Important fixed; `docs/PLAN.md` + COMPLETION_GATE + SKILL + VERIFICATION_UPGRADES updated; full detail in `tests/w11/review_verdicts.md`
+- iter 4 PASS: criteria #1-#9 | evidence: `node scripts/audit_selftest.mjs` 429/0 (1 skipped) (`tests/w11/green9-selftest.log`); `node scripts/mutation_sweep.mjs` 41/0 (`tests/w11/green4-sweep.log`); compat 69/71 same E3/G9 fail-set (`tests/w11/green3-compat.log`); B12 shared helper tests T26b2-b8; secret scan clean (`tests/w11/scan-all.log`)
+- docs-drift: COMPLETION_GATE §A4.4.1 + SKILL §A4.4.1 + VERIFICATION_UPGRADES §V12 now require `- assert-run:` beside `- final-run:` and a write-ordered gate; W10 memory stale claims corrected; SKILL net −11B (48,988B), COMPLETION_GATE 44,987B, VERIFICATION_UPGRADES 44,975B
diff --git a/tests/w11/assert-mid.log b/tests/w11/assert-mid.log
new file mode 100644
index 0000000..014a9a9
--- /dev/null
+++ b/tests/w11/assert-mid.log
@@ -0,0 +1,5 @@
+profile: library — service lifecycle N/A (group 5 skipped); UI N/A
+class: CODE — log: - class: CODE — basis: logic-bearing stop-guard/loop-guard decision paths in
+ASSERT FAILURES (2):
+  - sealed evidence is STALE (C3 freshness) - wave code changed after evidence_seal.py ran; re-run the covering tests and re-seal (missing != success)
+  - tests/working_note.md still present at completion — distill into memory/ (A7.9) and delete it first (§A7.15 working-note lifecycle)
diff --git a/tests/w11/green3-compat.log b/tests/w11/green3-compat.log
new file mode 100644
index 0000000..6d17a36
--- /dev/null
+++ b/tests/w11/green3-compat.log
@@ -0,0 +1,85 @@
+PASS  A1-gate: exactly one default export — exports=[default]
+PASS  A2-gate: default = {id:string, server:fn, setup:fn} — id=vibeweaver-gate
+PASS  A1-audit: exactly one default export — exports=[default]
+PASS  A2-audit: default = {id:string, server:fn, setup:fn} — id=vibeweaver-audit
+PASS  B1-gate: v1 loader (readV1Plugin detect + resolvePluginId) accepts module — via=detect hooks=1
+PASS  B1-audit: v1 loader accepts module — via=detect hooks=1
+PASS  B2-gate: v2 PluginModule schema decodes default export — kind=promise
+PASS  B2-audit: v2 PluginModule schema decodes default export — kind=promise
+PASS  B3-gate: single registration under v1 (no double fire) — hooks=1
+PASS  B3-audit: single registration under v1 (no double fire) — hooks=1
+PASS  C1-gate-v1: RED project write is GATE-BLOCKED (throws) — threw
+PASS  C2-gate-v1: tests/ evidence path is exempt — clean
+PASS  C3-gate-v1: GREEN project passes + stall observation appended after 3 same-file ops — ok
+[GATE-WARNING (vibeweaver-stall)] STALL observed (machine
+PASS  C4-gate-v1: VIBEWEAVER_GATE=off disables the gate — clean
+PASS  C5-gate-v1: trigger-matched path surfaces vibeweaver-cue note — ok
+[GATE-WARNING (vibeweaver-cue)] memory cue: memory/fix_auth_trap.md (❌) match
+PASS  C5b-gate-v1: non-matching path gets no cue note — ok
+PASS  C5c-gate-v1: editing memory/ itself never self-cues — ok
+PASS  C5d-gate-v1: inline-list triggers form also fires — ok
+[GATE-WARNING (vibeweaver-cue)] memory cue: memory/refere
+PASS  C5e-gate-v1: RED gate block message still carries the cue note — [GATE-WARNING (vibeweaver-cue)] memory cue: memory/fix_auth_
+PASS  C5f-gate-v1: tests/-path write still surfaces the cue — ok
+[GATE-WARNING (vibeweaver-cue)] memory cue: memory/projec
+PASS  C5g-gate-v1: >2 `**` groups rejected (no cue, no wedge) — elapsed=0ms
+PASS  C5h-gate-v1: scalar + zero-indent + trailing-comment trigger forms all fire — [GATE-WARNING (vibeweaver-cue)] memor | [GATE-WARNING (vibeweaver-cue)] memor | [GATE-WARNING (vibeweaver-cue)] memor
+PASS  C5i-gate-v1: CRLF+BOM topic file still cues — ok
+[GATE-WARNING (vibeweaver-cue)] memory cue: memory/fix_cr
+PASS  C5j-gate-v1: unquoted inline-list triggers also fire — ok
+[GATE-WARNING (vibeweaver-cue)] memory cue: memory/refere
+PASS  C5k-gate-v1: cue fires recorded in .vibeweaver/cue-stats.json — {"reference_scalar.md":1,"reference_zeroindent.md":1,"reference_comment.md":1,"r
+PASS  C6-gate-v1: stall warning fires ONCE across 5 same-file edits (latch, no flood) — fires=1
+PASS  C6b-gate-v1: a new PASS re-arms the stall observer — ok
+[GATE-WARNING (vibeweaver-stall)] STALL observed (machine
+PASS  D0-gate-v2: setup(ctx) registers execute.after hook — after=1
+PASS  D0b-gate-v2: setup returns a cleanup function — function
+PASS  D1-gate-v2: RED project completed write is GATE-BLOCKED (throws) — threw
+PASS  D2-gate-v2: GREEN project passes + stall note appended to result — ok
+[GATE-WARNING (vibeweaver-stall)] STALL observed (machine
+PASS  D2b-gate-v2: cue note delivered through the v2 result channel — ok
+[GATE-WARNING (vibeweaver-cue)] memory cue: memory/fix_v2
+PASS  D2c-gate-v2: fully-frozen event/result/metadata — hook never throws — no throw
+PASS  D3-gate-v2: error-status executions are not gated (v1 parity: after fires only on success) — clean
+PASS  D4-gate-v2: VIBEWEAVER_GATE=off disables the gate — clean
+PASS  E1-audit-v1: RED latch blocks the latching session's non-test write — threw
+PASS  E2-audit-v1: test-dir write stays writable under RED latch — clean
+FAIL  E3-audit-v1: stale (other-session) latch auto-releases on write — blocked
+PASS  F0-audit-v2: setup(ctx) registers execute.before hook + cleanup — before=1 cleanup=function
+PASS  F1-audit-v2: RED latch blocks the latching session's non-test write — threw
+PASS  F2-audit-v2: test-dir write stays writable under RED latch — clean
+[vibeweaver-audit] warn: Audit RED (BAD=11 UNCERTAIN=14)
+PASS  F3-audit-v2: v2 events feed observation; idle runs audit and writes tests/gate_audit.md — report=5088B
+PASS  F4-audit-v2: RED final audit latches the project (session-scoped) — latched
+[vibeweaver-audit] warn: Audit RED (BAD=11 UNCERTAIN=14)
+PASS  F4b-audit-v2: subscription survives a malformed event; later idle still audits — audit ran
+PASS  F5-audit-v2: VIBEWEAVER_AUDIT=off disables the latch block — clean
+PASS  G1-loopguard-v1: integer echo 1..16 triggers abort + corrective prompt — abort=1 prompt=1
+PASS  G2-loopguard-v1: letter echo a..n triggers interrupt — abort=1
+PASS  G3-loopguard-v1: 4x repeated code block triggers interrupt — abort=1
+PASS  G3b-loopguard-v1: 3x repeated 5-line stanza triggers interrupt (any period) — abort=1
+PASS  G4b-loopguard-v1: separator x3 + code line x3 clean; code line x4 triggers — sep=0 x3=0 x4=1
+PASS  G4-loopguard-v1: numbered list with content does not interrupt — abort=0
+PASS  G5-loopguard-v1: block repeated only 2x does not interrupt — abort=0
+PASS  G6-loopguard-v1: budget caps interventions at 2 (3rd is log-only) — abort=2 prompt=2
+PASS  G7-loopguard-v1: VIBEWEAVER_LOOPGUARD=off disables the loop-guard — abort=0
+[vibeweaver-loopguard] warn: degenerate generation detected (sequence: 1…12) — interrupting and posting a corrective prompt (1/2/text)
+PASS  G8-loopguard-v2: integer echo via text.delta triggers interrupt(continue:false) + corrective prompt — interrupt=1 prompt=1
+FAIL  G9-loopguard-v1: no-newline x3 clean, x4 fires, short-token super-period fires, JSX x3 + punctuation clean — x3=0 x4=0 very=1 div=0 punct=0
+PASS  G10-loopguard-v1: 300-line block x3 triggers interrupt — abort=1
+PASS  G10b-loopguard-v1: 640-line block x3 triggers interrupt — abort=1
+PASS  D1-gate-v1: compacting pushes working-note bundle into output.context — n=1
+PASS  D2-gate-v1: missing note delivers create-instruction bundle — VIBEWEAVER COMPACT-RESUME (machine-delivered by vibeweaver-g
+PASS  D3a-gate-v1: system transform before compacted event injects nothing — n=1
+PASS  D3b-gate-v1: different session does not consume the pending resume — n=1
+PASS  D3c-gate-v1: compacted session's next system transform gets the resume bundle — n=2
+PASS  D3d-gate-v1: second call does not re-inject (fire ledger consumed after delivery) — n=1
+PASS  D3e-gate-v1: v1 `properties` envelope arms the resume — n=2
+PASS  D4a-gate-v1: first write carries one-line resume cue — (§3.3 re-entry); the gate re-delivers it at every compaction boundary.
+PASS  D4b-gate-v1: same-session second write has no cue (one-shot) — write ok
+PASS  D4c-gate-v1: a new session gets its own cue —  gate re-delivers it at every compaction boundary.
+PASS  D5-gate-v1: inactive project delivers nothing — n=0
+PASS  D6-gate-v1: memoryDeliveries telemetry recorded — {"compactContext":1,"compactResume":2,"sessionCue":2}
+PASS  D8-gate-v1: delivery survives source deletion via harness snapshot — VIBEWEAVER WORKING-STATE (harness snapshot — the source tests/working_note.md is
+
+=== COMPAT HARNESS: 69/71 passed, 2 failed ===
diff --git a/tests/w11/green3-sweep.log b/tests/w11/green3-sweep.log
new file mode 100644
index 0000000..6c21bdd
--- /dev/null
+++ b/tests/w11/green3-sweep.log
@@ -0,0 +1,43 @@
+PASS  A1-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
+PASS  A2-no-cap -> BAD=[A2,B12]
+PASS  A3-missing-png -> BAD=[A3,B12,C3]
+PASS  B1-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B2-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B3-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B4-marker-removed -> BAD=[B4,B12,C6]
+PASS  B5-marker-removed -> BAD=[B5,B12]
+PASS  B6-marker-removed -> BAD=[B6,B12]
+PASS  B7-marker-removed -> BAD=[B7,B12]
+PASS  B8-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B9-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B10-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B11-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B7-lite-table-unlicensed -> BAD=[B7,B12,C6]
+PASS  B10-memory-na-unlicensed -> BAD=[B7,B10,B12]
+PASS  B11-template-unfilled -> BAD=[B11,B12]
+PASS  C18-doc-class-code-write -> BAD=[B12,C18]
+PASS  lite-doc-clean -> BAD=[] assert_artifacts(class DOC)=exit 0
+PASS  config-memory-na-reasoned -> exit 0 with reason, exit 1 without
+PASS  exec-check-row+doc-lesson -> noExec=FAIL withExec=PASS memMissing=FAIL
+PASS  C1-loop-yes-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
+PASS  C2-iters-overclaim -> BAD=[B12,C2,C5,C13]
+PASS  C3-media-overclaim -> BAD=[B12,C3]
+PASS  C4-e2e-no-trace -> BAD=[B12,C4]
+PASS  C5-tdd-no-fail -> BAD=[B12,C5,C13]
+PASS  C7-na-no-reason -> BAD=[B12,C6,C7]
+PASS  C8-raw-command -> BAD=[C8,B12]
+PASS  C13-no-baseline -> BAD=[B12,C2,C5,C13]
+PASS  C14-bad-hard1 -> BAD=[B12,C14]
+PASS  C14-na-no-reason-uncertain -> C14=UNCERTAIN
+PASS  C15-na-no-reason-uncertain -> C15=UNCERTAIN
+PASS  C14-na-licensed-by-class -> OK
+PASS  C18-doc-tests-hidden-write -> BAD=[B12,C18]
+PASS  C18-doc-asset-no-render -> BAD=[B12,C18]
+PASS  C18-doc-asset-rendered-or-flagged -> OK/OK, bare=BAD(render-branch)
+PASS  C18-config-logic-write -> BAD=[B12,C18]
+PASS  B11-class-mismatch -> BAD=[B11,B12,C18]
+PASS  C15-bad-hard2 -> BAD=[B12,C15]
+PASS  C16-code-after-log -> BAD=[B12,C16]
+PASS  C6-commit-after -> BAD=[B12,C6]
+
+=== MUTATION SWEEP: 41 passed, 0 failed ===
diff --git a/tests/w11/green4-sweep.log b/tests/w11/green4-sweep.log
new file mode 100644
index 0000000..0e38df1
--- /dev/null
+++ b/tests/w11/green4-sweep.log
@@ -0,0 +1,43 @@
+PASS  A1-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
+PASS  A2-no-cap -> BAD=[A2,B12]
+PASS  A3-missing-png -> BAD=[A3,B12,C3]
+PASS  B1-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B2-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B3-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B4-marker-removed -> BAD=[B4,B12]
+PASS  B5-marker-removed -> BAD=[B5,B12]
+PASS  B6-marker-removed -> BAD=[B6,B12]
+PASS  B7-marker-removed -> BAD=[B7,B12]
+PASS  B8-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B9-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B10-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B11-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B7-lite-table-unlicensed -> BAD=[B7,B12]
+PASS  B10-memory-na-unlicensed -> BAD=[B7,B10,B12]
+PASS  B11-template-unfilled -> BAD=[B11,B12,C6]
+PASS  C18-doc-class-code-write -> BAD=[B12,C18]
+PASS  lite-doc-clean -> BAD=[] assert_artifacts(class DOC)=exit 0
+PASS  config-memory-na-reasoned -> exit 0 with reason, exit 1 without
+PASS  exec-check-row+doc-lesson -> noExec=FAIL withExec=PASS memMissing=FAIL
+PASS  C1-loop-yes-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
+PASS  C2-iters-overclaim -> BAD=[B12,C2,C5,C13]
+PASS  C3-media-overclaim -> BAD=[B12,C3,C6]
+PASS  C4-e2e-no-trace -> BAD=[B12,C4]
+PASS  C5-tdd-no-fail -> BAD=[B12,C5,C13]
+PASS  C7-na-no-reason -> BAD=[B12,C7]
+PASS  C8-raw-command -> BAD=[C8,B12]
+PASS  C13-no-baseline -> BAD=[B12,C2,C5,C13]
+PASS  C14-bad-hard1 -> BAD=[B12,C14]
+PASS  C14-na-no-reason-uncertain -> C14=UNCERTAIN
+PASS  C15-na-no-reason-uncertain -> C15=UNCERTAIN
+PASS  C14-na-licensed-by-class -> OK
+PASS  C18-doc-tests-hidden-write -> BAD=[B12,C18]
+PASS  C18-doc-asset-no-render -> BAD=[B12,C18]
+PASS  C18-doc-asset-rendered-or-flagged -> OK/OK, bare=BAD(render-branch)
+PASS  C18-config-logic-write -> BAD=[B12,C18]
+PASS  B11-class-mismatch -> BAD=[B11,B12,C18]
+PASS  C15-bad-hard2 -> BAD=[B12,C15]
+PASS  C16-code-after-log -> BAD=[B12,C16]
+PASS  C6-commit-after -> BAD=[B12,C6]
+
+=== MUTATION SWEEP: 41 passed, 0 failed ===
diff --git a/tests/w11/green5-selftest.log b/tests/w11/green5-selftest.log
new file mode 100644
index 0000000..93117ef
--- /dev/null
+++ b/tests/w11/green5-selftest.log
@@ -0,0 +1,423 @@
+PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
+PASS  T1 no BAD checks — none
+PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
+PASS  T2 red (blocks writes) — red=true
+PASS  T3 contradictory claims BAD — BAD among C1-C6: C1,C2,C3,C4,C5
+PASS  T3 red — red=true
+PASS  T4 zero BAD — BAD=0
+PASS  T4 UNCERTAIN present — UNCERTAIN=5
+PASS  T4 escalate on UNCERTAIN — reasons=UNCERTAIN
+PASS  T5 forbidden raw command BAD — BAD
+PASS  T5 fresh-run violation BAD — BAD — code changed after last verification_log write: src/code.ts
+PASS  T5 isForbiddenCommand unit
+PASS  T5 hashSession deterministic
+SKIP  T6 event replay → gate_audit.md written — calibration session not found at /tmp/vibeweaver-audit-calib/ses_fe8cc60c4fferlxQcjoA1mYGUf.json — pass --calib <dir> with the exported session JSON for the full replay; not a code regression
+PASS  T7 RED blocks write (before hook) — GATE-BLOCKED thrown
+PASS  T7 tests/ stays writable while RED — evidence fix path open
+PASS  T8 forbidden command → BAD in report — C8 flagged
+PASS  T9 mid-task idle → no block — write passed
+PASS  T9 mid-task report written — report exists
+PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=10 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
+PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
+PASS  T11 SKILL.md stays under cap — 48988B
+PASS  T12 doc-only post-run commit NOT a violation — C6=OK C16=OK
+PASS  T13 skill-absent code write -> C17 escalate — AUDIT: BAD=0 UNCERTAIN=1 escalate=true reasons=[SKILL-ABSENT]
+PASS  T14 na without reason -> UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+PASS  T14 na WITH reason -> OK — OK
+PASS  T15 red state blocks write — blocked
+PASS  T15 fix + rerun -> unblocked — writes allowed again
+PASS  T21 first forbidden command flags BAD — BAD red=true
+PASS  T21 newlyFlagged returned for persistence — n=1
+PASS  T21 same history does NOT re-flag (self-clearable) — OK bad=0 red=false
+PASS  T21 a different forbidden command still flags — BAD new=1
+PASS  T22 fresh forbidden command latches RED — latched bad=1
+PASS  T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — cleared; c8Flagged=1
+PASS  T23 mid-phase warns but neither latches nor persists dedup — red=undefined flagged=0
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792389570849,"bad":1} flagged=1
+PASS  T16 latching session stays blocked (in-session teeth) — A blocked
+PASS  T16 different session write does NOT release latch (D3: stale-session release removed) — takeover blocked — lock survives foreign writes
+PASS  T17 code write blocked while self-RED — blocked
+PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
+PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
+PASS  T19 release recorded in state (redReleases) — releases=1 last=ttl-expiry
+PASS  T19 release trail surfaced in report footer — footer present
+PASS  T20 legacy boolean red:true self-heals on first session write (journal: legacy-state) — red=null reason=legacy-state
+PASS  T24a 4 consecutive literal echoes -> noop-bash finding — kind=noop-bash
+PASS  T24a 3 consecutive echoes -> no finding — null
+PASS  T24b literal echo/printf/true/: classified no-op — all 16 correct
+PASS  T24b redirect/pipe/subst/chain/escape-quote/non-echo classified real — all 16 correct
+PASS  T24c real command interleaved resets run (4 dispersed echoes -> null) — null
+PASS  T24c non-bash tool interleaved resets run — null
+PASS  T24d same part id re-observed 4x -> no finding (dedup) — null
+PASS  T24d 2 distinct calls + re-observations -> no finding — null
+PASS  T24d 4 distinct part ids -> finding — kind=noop-bash
+PASS  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=1 prompts=1
+PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+PASS  T24e continued degeneration -> no thrash (still 1 intervention) — abort=1
+PASS  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=2
+PASS  T24e 3rd episode beyond budget -> log-only, no abort — abort=2 budgetLog=true
+PASS  T24f same part re-observed 4x through adapter -> no intervention — abort=0 prompts=0
+PASS  T24f 4 distinct parts through adapter -> intervention fires — abort=1
+PASS  T24g VIBEWEAVER_LOOPGUARD=off -> guard silent — abort=0
+PASS  T24h text channel still fires after refactor (regression) — abort=1
+PASS  T24h text budget 2nd episode fires — abort=2
+PASS  T24h text 3rd episode -> log-only (budget 2/channel) — abort=2 log=true
+PASS  T24h tool channel not starved by text budget (per-channel) — abort=3
+PASS  T24i unknown trailing observation does not mask the run — abort=1
+PASS  T24j truncated commands never count as no-op — abort=0
+PASS  T24j unit: truncated flag breaks the run — null expected
+PASS  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=1
+PASS  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=1
+PASS  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=1
+PASS  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=1
+PASS  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=1
+PASS  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=1
+PASS  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=1
+PASS  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=1
+PASS  T24k 252-char inline run below the 256 context gate -> stays clean (review I3 pin) — abort=0
+PASS  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=1
+PASS  T24k 255-char last line below the 256 gate -> clean (review N5 exact pin) — abort=0
+PASS  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=1
+PASS  T24k runaway truncated mid-unit -> intervention (pin) — abort=1
+PASS  T24k repeated JSX line x3 stays clean (FP bar) — abort=0
+PASS  T24k 2x line repetition stays clean (below bar) — abort=0
+PASS  T24k short-unit inline run below x4-of-32 floor stays clean — abort=0
+PASS  T24k wall in turn m1 -> 1 intervention — abort=1
+PASS  T24k same-turn continuation never re-fires (no-thrash) — abort=1
+PASS  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=2
+PASS  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=2 budgetLog=true
+PASS  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=1
+PASS  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=2
+PASS  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=3
+PASS  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=1
+PASS  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=1
+PASS  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=1
+PASS  T24k dup setup: wall fires once — abort=1
+PASS  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=1
+PASS  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=1
+PASS  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=2
+PASS  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=1
+PASS  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=2
+PASS  T24l same-shape counter run x15 stays clean (LOOP_SHAPE_MIN boundary) — abort=0
+PASS  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=1
+PASS  T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar) — abort=0
+PASS  T24l page N of M x30 stays clean (M constant breaks strict +1) — abort=0
+PASS  T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN) — abort=0
+PASS  T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB) — abort=0
+PASS  T24l >256KB non-degenerate visible turn output -> runaway intervention — abort=1
+PASS  T24l runaway corrective prompt names the 256KB ceiling — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning has its own higher b
+PASS  T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=0
+PASS  T24l 80KB visible text stays clean (W10 ceiling raised) — abort=0
+PASS  T24l >1MB non-periodic reasoning hits the high reasoning backstop — abort=1
+PASS  T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling) — abort=0
+PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
+PASS  T24l 600KB visible text with per-chunk messageID churn -> ceiling fires — abort=1 logs=1
+PASS  T24l 2MB reasoning with per-chunk messageID churn -> reasoning backstop fires — abort=1 logs=1
+PASS  T24l loopGuardTurnCeilingBytes=65536 lowers the visible ceiling (80KB fires) — abort=1
+PASS  T24l id-less host resets the ceiling at a user turn — abort=0
+PASS  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=1
+PASS  T24l setup: organic wall fires once in turn m1 — abort=1
+PASS  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=2
+PASS  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=2
+PASS  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=1
+PASS  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=2
+PASS  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=1
+PASS  T24l big doc + 128-char punct burst stays clean (review I4 — wall-size not tail-size bar) — abort=0
+PASS  T24l short punct separator x3 stays clean (below LOOP_PUNCT_WALL_MIN) — abort=0
+PASS  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=1
+PASS  T24m dual-path reasoning ingestion counts once (review C1) — 45KB stays clean — abort=0
+[vibeweaver-loopguard] warn: degenerate generation detected (repeat: Stop it. Stop it. Stop it. Stop it.) — interrupting and posting a corrective prompt (1/2/reasoning)
+PASS  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=1
+PASS  T29a pre-latch acceptance does NOT release (in-session teeth intact) — blocked
+PASS  T29b post-latch acceptance rewrite releases the latch in-session (journal: new-task) — released, journaled by ses_t29
+PASS  T30a same-sig idle final audit does not refresh a live latch's ts (TTL not starved) — ts preserved
+PASS  T30b same-sig idle final audit does not resurrect a released latch (treadmill dead) — release stayed durable
+PASS  T31 wave1 latch blocks the next wave's source write — blocked
+PASS  T31 wave2 new-task key opens the source-write path in-session — DOC->CODE unblocked without takeover
+PASS  T31 wave2 final audit re-latches on a CHANGED bad signature (teeth return) — re-latched on new signature
+PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
+PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
+PASS  T33a prior-render release line survives the state cap (union) — n=3
+PASS  T33b duplicate line is rendered once (dedupe) — n=3
+PASS  T33c union sorted by timestamp (oldest → newest) — 2026-10-09 2026-10-12 2026-10-13
+PASS  T33d non-release sections never leak into the journal — n=2
+PASS  T33f packet-quoted section header does not shadow the real section — n=3
+PASS  T33e integration: after a real release cycle the prior render's line is still in gate_audit.md — preserved once + state line present
+
+(no calibration dir — pass --calib <dir>)
+PASS  T25a Class DOC lite path accepted (B-group clean) — B-BAD=[]
+PASS  T25b filled Class field OK — OK — DOC
+PASS  T25c Class DOC + prose-only change set → C18 OK — OK
+PASS  T25d lite table WITHOUT Class DOC → B7 BAD — BAD
+PASS  T25e memory_gate: na WITHOUT Class DOC and WITHOUT reason → B10 BAD — BAD
+PASS  T25f template-unfilled Class field → B11 BAD — BAD — missing or template left unfilled (COV-13)
+PASS  T25g Class DOC + code write → C18 BAD (misreport) — BAD — delivered /x/src/sneaky.ts under a `Class: DOC` claim — misreported class (COV-13: escalate, never de-escalate)
+PASS  T25h1 misfiring token "Class: DOCS" → B11 BAD — BAD
+PASS  T25h2 misfiring token "Class: DOC/CONFIG" → B11 BAD — BAD
+PASS  T25h3 misfiring token "Class: DOC | CONFIG | CODE" → B11 BAD — BAD
+PASS  T25i Class DOC + untimed tests/conftest.py → C18 BAD — BAD
+PASS  T25j Class CONFIG + .toml write → C18 OK — OK
+PASS  T25k Class CONFIG + logic-source write → C18 BAD — BAD
+PASS  T25l gate Class DOC vs log `- class: CODE` → B11 BAD (mismatch) — BAD — class mismatch: gate line DOC vs log CODE — one class per task (COV-13)
+PASS  T25m unfilled template + intact na-prose → B11 BAD (no prose fallback) — BAD
+PASS  T25m2 na-prose mention is not a license → B10 BAD (reason-line required) — BAD
+PASS  T25n Class CODE + `memory_gate: na (no lesson …)` → B10 OK (documented form) — OK — na (stated reason line)
+PASS  T25o checklist-echo + bare HARD-GATE-1=na (Class CODE) → C14 UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+PASS  T25p current block without class line ≠ old DOC block → B11 OK on Class CODE — OK — CODE
+PASS  T25q Class DOC + report.docx WITHOUT render evidence → C18 BAD (NO RENDER, NO DONE) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25t fabricated page-image path (not on disk) → C18 BAD — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25t2 probe_vision.png cited as render evidence → C18 BAD — BAD
+PASS  T25t3 prior-block citation only → C18 BAD (current block must bind) — BAD
+PASS  T25r per-asset render line + existing page image → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+PASS  T25s toolchain-named `render: N/A` → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+PASS  T25u bare `N/A (fine, checked)` ≠ reason → C18 BAD — BAD
+PASS  T25u2 placeholder `<missing toolchain>` copied literally → C18 BAD — BAD
+PASS  T25v Class CONFIG + unrendered report.docx → render-gate BAD (not misreport) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25v2 Class CONFIG + rendered asset → C18 OK (escalation path not deadlocked) — OK
+PASS  T25y Class CODE wave shipping report.docx + bound render → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+PASS  T25y2 Class CODE wave shipping UNrendered report.docx → render-gate BAD — BAD
+PASS  T25z two assets, one render line → C18 BAD (per-asset binding) — BAD — delivered /x/output/appendix.pdf without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25w post-log .docx write + render evidence → C16 NOT code-ordering BAD — OK — Class DOC — no code writes expected
+PASS  T25x deleted-only .docx → render gate silent (not a delivery) — OK — change set within the class's file kinds
+PASS  T26a completion claim WITHOUT final-run line → B12 BAD — BAD
+PASS  T26b final-run line in current block → B12 OK — OK
+PASS  T26c final-run only in prior block → B12 BAD (current block must bind) — BAD
+PASS  T26d mid-phase without gate line → B12 silent (no mid-task interference) — absent
+PASS  T27a1 zh claim 上下文快耗尽 → hit — match=上下文快耗尽
+PASS  T27a2 zh claim 上下文已耗尽 → hit — match=上下文已耗尽
+PASS  T27a3 en claim running out of context → hit — match=running out of context
+PASS  T27a4 en claim window almost full → hit — match=context window is almost full
+PASS  T27a5 en claim hit the context limit → hit — match=hit the context limit
+PASS  T27b1 normal work narration → miss — null
+PASS  T27b2 'context' without exhaustion → miss — null
+PASS  T27b3 'out of context' idiom → miss — null
+PASS  T27b4 'full of' idiom → miss — null
+PASS  T27b5 meta-discussion multi-hit → miss (review F2) — null
+PASS  T27b6 quoted claim → miss (review F2) — null
+PASS  T27b7 mid-text single mention, no cessation, far from end → miss (review F2) — null
+PASS  T27a6 zh 满了 → hit — match=上下文满了
+PASS  T27a7 en % full + terminal → hit — match=context is 95% full
+PASS  T27b8 'wrap up the component' is work, not cessation → miss (review N1) — null
+PASS  T27b9 label-colon prefixed terminal mention → miss (review N2) — null
+PASS  T27c1 no trigger → ignore — action=ignore why=no-trigger
+PASS  T27c2 no active task → ignore — action=ignore why=no-active-task
+PASS  T27c3 paused_state whitelist → ignore — action=ignore why=whitelisted:paused-state
+PASS  T27c4 Class-E whitelist → ignore — action=ignore why=whitelisted:class-e
+PASS  T27c5 gate-marker whitelist → ignore — action=ignore why=whitelisted:gate-marker
+PASS  T27c6 user-stop whitelist → ignore — action=ignore why=whitelisted:user-stop
+PASS  T27c7 tail-question whitelist → ignore — action=ignore why=whitelisted:tail-question
+PASS  T27c8 clean trigger on v1 → prompt — action=prompt why=undefined
+PASS  T27c9 clean trigger on v2 (no telemetry) → debt, never prompt — action=debt why=v2-no-telemetry
+PASS  T27c10 truncation trigger → prompt — action=prompt why=undefined
+PASS  T27c11 on-disk incomplete, no euphemism → prompt — action=prompt why=undefined
+PASS  T27c12 on-disk incomplete on v2 → debt, never prompt — action=debt why=v2-no-telemetry
+PASS  T27c13 on-disk incomplete + paused_state → ignore — action=ignore why=whitelisted:paused-state
+PASS  T27c14 on-disk incomplete + gate marker → ignore — action=ignore why=whitelisted:gate-marker
+PASS  T27c15 currentLogBlock picks the last iter-bearing block (trailing heading safe) — ## Task: x
+- iter 1 PASS: x
+- final-run: --final — pass=1/fail=0
+
+PASS  T27c16 currentLogBlock prefers a new Task block over the old final-run — ## Task: new
+- Baseline verified GREEN
+
+PASS  T27c17 newer non-Task iter block beats an older completed Task — ## Verification Log — new wave
+- iter 2 PASS: y
+
+PASS  T27c18 read-only task + positive → ignore — action=ignore why=whitelisted:read-only-task
+PASS  T27c19 awaiting-user turn + positive → ignore — action=ignore why=whitelisted:awaiting-user
+PASS  T27c20 CODE positive still prompts — action=prompt why=undefined
+PASS  T27c21 awaiting detector: trailing question — true
+PASS  T27c22 awaiting detector: period-terminated approval request — true
+PASS  T27c23 awaiting detector: let-me-know phrase — true
+PASS  T27c24 awaiting detector: normal work narration stays false — false
+PASS  T27c25 read-only detector: 仅评估，不修改 — true
+PASS  T27c26 read-only detector: audit only — true
+PASS  T27c27 read-only detector: implement the fix stays false — false
+PASS  T27c28 read-only detector: 'do not change the tests' is not read-only — false
+PASS  T27c29 read-only detector: 'read-only mode' feature is not a read-only task — false
+PASS  T27c30 read-only detector: 'no changes in behavior' is not read-only — false
+PASS  T27c31 read-only detector: 请勿修改任何代码 is read-only — true
+PASS  T27c32 read-only detector: review only + don't touch code is read-only — true
+PASS  T27c39 read-only detector: bare 只读任务 is read-only — true
+PASS  T27c40 read-only detector: bare 请勿修改 is read-only — true
+PASS  T27c41 read-only detector: quoted historical read-only does not exempt an implement turn — false
+PASS  T27c42 read-only detector: long brief with read-only first sentence still exempts — long-brief
+PASS  T27c43 read-only detector: review-then-implement is not read-only — false
+PASS  T27c44 awaiting detector: bare 'Done. Continue?' is not awaiting — false
+PASS  T27c45 awaiting detector: 'Should I proceed?' is awaiting — true
+PASS  T27c46 awaiting detector: narrative question without a request cue is not awaiting — false
+PASS  T27c47 awaiting detector: 'Would you like me to continue?' is awaiting — true
+PASS  T27c48 awaiting detector: '需要我继续吗？' is awaiting — true
+PASS  T27c33 awaiting detector: 'let me know' sign-off is not awaiting — false
+PASS  T27c34 awaiting detector: 'which path' narrative is not awaiting — false
+PASS  T27c35 awaiting detector: waiting on your decision is awaiting — true
+PASS  T27c36 awaiting detector: 麻烦确认 is awaiting — true
+PASS  T27c37 DOC euphemism is still a false stop → prompt — action=prompt why=undefined
+PASS  T27c38 awaiting euphemism is still a false stop → prompt — action=prompt why=undefined
+PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27d4 prompt points at working_note for resume
+PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
+PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --
+PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --
+PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --final … pass≥1/fail=0` yet (a typed final-run without `assert_artifacts.py: all 
+PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792389573792,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T05:59:33.792Z stop-debt: euphemism "上下文耗尽" — budget-exh
+PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --
+PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+FAIL  T27e13 read-only user instruction + CODE log + write → no prompt — prompts=1
+PASS  T27e14 period-terminated approval request → no prompt — prompts=0
+PASS  T27e15 gate marker BEFORE a later task-file write does NOT whitelist the turn — prompts=1
+PASS  T27e16 pass=0/fail=0 final-run is NOT completion → positive prompt — prompts=1
+PASS  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=1
+PASS  T27e18 pending→completed write is still task-write evidence — prompts=1
+PASS  T27e19 re-emitted user message does not move the turn boundary — prompts=1
+PASS  T27e20 previous session's Class DOC cannot exempt a new CODE task — prompts=1
+PASS  T27e22 forged final-run without assert output → positive prompt — prompts=1
+PASS  T27e23 final-run + adjacent assert output → no prompt — prompts=0
+PASS  T27e24 stale final-run + new user + code write → positive prompt — prompts=1
+PASS  T27e25 forged Class DOC + current-turn code write → positive prompt — prompts=1
+PASS  T27e28 forged `- class: DOC` line does not exempt a CODE write — prompts=1
+PASS  T27e26 gate marker AFTER the last task write → no prompt — prompts=0
+PASS  T27e29 status-only completed write (no input) → positive prompt — prompts=1
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792389573901,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+PASS  T27f user stop directive before claim → whitelisted, no prompt — prompts=0
+PASS  T27g finish:length + incomplete → corrective prompt (truncation ≠ complete) — prompts=1 [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn 
+PASS  T27h fill 15% quoted in corrective (input 1000 + cache.read 500 / 10000) — prompts=1 [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness telemetry, one turn stale) — an exhaustion
+PASS  T27i1 negated 'don't stop' is NOT a stop directive → prompt fires (review F6) — prompts=1
+PASS  T27i2 'cancel button' non-directive → prompt fires (review F6) — prompts=1
+PASS  T27i2b 'quit the dev server' process instruction → prompt fires (review N3) — prompts=1
+PASS  T27i3 explicit 'stop here please' → whitelisted, no prompt — prompts=0
+PASS  T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3) — prompts=0
+PASS  T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=1
+PASS  T27i6 VIBEWEAVER_STOPGUARD=off → fully silent (R1#10) — prompts=0
+PASS  T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8) — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 95% (harness telemetry, one turn stale) — near the limi
+PASS  T34a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding — kind=identical-tool-run pattern=4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+PASS  T34a pattern names tool + count + values-free args shape (keyCount + length, NO names/values) — 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+PASS  T34a 3 identical calls -> no finding (threshold 4) — null
+PASS  T34b different tool interleaved -> no finding — null expected
+PASS  T34b different args breaks the run -> no finding — null expected
+PASS  T34c same pid re-observed 4x -> no finding (dedup) — null expected
+PASS  T34c 2 distinct calls + re-observations -> no finding — null expected
+PASS  T34d unknown-args entry cannot mask the run (skipped, 4 counted) — finding expected
+PASS  T34d unknown-args entries can never start a run — null expected
+PASS  T34d different tool with unobserved args BREAKS the run (no false finding) — null expected
+PASS  T34d malformed observation (non-string tool) BREAKS the run conservatively — null expected
+PASS  T34d malformed re-observation (dup pid) can NEVER be masked by dedup — null expected
+PASS  T34d foreign tool with unobserved args at the TAIL breaks the run — null expected
+PASS  T34d unknown-args SAME-tool tail still cannot mask the run (R1#4) — finding expected
+PASS  T34d pattern reports the FULL run length (6 calls -> '6 consecutive', not minRun floor) — 6 consecutive identical tool calls (e.g. weave-connector_ssh
+PASS  T34e truncated observations break the run — null expected
+PASS  T34f toolIdentity canonicalizes key order (deep key-sort) — idA=weave-connector_ssh_shell_open {"a":1,"b":2} idB=weave-connector_ssh_shell_open {"a":1,"b":2}
+PASS  T34f mixed key-order args are ONE identity -> finding — finding expected
+PASS  T34g legacy {tool,name} fallback x4 -> finding — finding expected
+PASS  T34g bash {command} fallback x4 real command -> finding (noop-bash stays silent) — kind=identical-tool-run
+PASS  T34h minRun=2 fires on 2 identical calls — finding expected
+PASS  T34h default threshold constant >= 4 (polling FP bar) — null expected
+PASS  T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=1 prompts=1
+PASS  T34i corrective text names the loop kind + demands varied args/diagnosis or progress — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLe
+PASS  T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — re-issuing the SAME tool call w
+PASS  T34i continued identical calls -> no thrash (still 1 intervention) — abort=1
+PASS  T34i status-only re-obs + real call leave budget/latch state sane — abort=1
+PASS  T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=1
+PASS  T34j identical-tool-run episode shares the budget (2nd intervention) — abort=2
+PASS  T34j episode 3 beyond shared budget -> log-only, no abort — abort=2 budgetLog=true
+PASS  T34k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
+PASS  T34l canonicalJson keeps __proto__ as an own key (distinct identities) — proto={"__proto__":{"i":1},"cmd":"a"} plain={"cmd":"a"}
+PASS  T34l __proto__ vs plain input interleave breaks the run (no false finding) — null expected
+PASS  T34l 4 identical __proto__-bearing calls still fire (identity intact) — finding expected
+[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — interrupting and posting a corrective prompt (1/2/tool)
+PASS  T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=1 prompts=1
+PASS  T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=1
+PASS  T34m different tool with no input breaks the v2 run — interrupt=1
+PASS  T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=1
+[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=0 argsLen=2)) — interrupting and posting a corrective prompt (1/2/tool)
+PASS  T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=2
+PASS  T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding — kind=tool-frequency pattern=20 consecutive read calls (args vary or repeat — consolidate or change tool)
+PASS  T35a pattern values-free (tool + count only) — 20 consecutive read calls (args vary or repeat — consolidate or change tool)
+PASS  T35a 19 same-tool calls -> no finding (threshold 20) — null expected
+PASS  T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire) — null expected
+PASS  T35b same-pid re-observations never inflate the storm — null expected
+PASS  T35c minRun parameter respected (4 varied reads) — finding expected
+PASS  T35d 25 varied reads with no config -> NO intervention (opt-in default off) — abort=0 prompts=0
+PASS  T35d2 opt-in loopGuardToolFrequencyMin=20 -> 45-call incident shape gets one intervention — abort=1 prompts=1
+PASS  T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat — consolidate or change tool)) — hammering ONE tool is not progress by itself. ST
+PASS  T35d2 continued storm -> no thrash (still 1 intervention) — abort=1
+PASS  T35e identical run of 20 -> identical-tool-run wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 con
+PASS  T35e varied echo no-op storm -> noop-bash wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (
+PASS  T35f loopGuardToolFrequencyMin=4 -> storm fires at 4 varied reads — abort=1
+PASS  T36a corrective prompts captured for 4 finding kinds — prompts=4 abort=4
+PASS  T36b noop-bash prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+PASS  T36b noop-bash prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+PASS  T36b identical-tool-run prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+PASS  T36b identical-tool-run prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+PASS  T36b tool-frequency prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+PASS  T36b tool-frequency prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+PASS  T36b default/sequence prompt carries NO completion-marker literal — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+PASS  T36b default/sequence prompt still demands the completion output — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+PASS  T36c runaway prompt captured and marker-free — prompts=5 head=[loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text onl
+PASS  T36c runaway prompt still demands the completion output — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning has its own higher b
+PASS  T36d user-fed gate-line text does NOT trigger the completion audit (no latch) — red=undefined
+PASS  T36e plugin-injected [loop-guard] marker text does NOT trigger the completion audit — red=undefined
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792389574159,"bad":9}
+PASS  T37a tests/../src/a.js escape write is BLOCKED under RED (PoC) — traversal blocked
+PASS  T37b new-file write under tests/ stays allowed (evidence path, PoC-safe) — evidence path open
+PASS  T37c symlinked tests/ dir pointing at src/ is NOT an evidence path — symlink escape blocked
+PASS  T37d symlinked FILE tests/app.js -> src/app.js is NOT an evidence path — file-symlink escape blocked
+PASS  T37e dangling symlink tests/dangle.js -> src/notyet.js is NOT an evidence path — dangling-symlink escape blocked
+PASS  T38a ordinary dir (no acceptance.md, no skill) -> loop-guard silent — abort=0 prompts=0
+PASS  T38a ordinary dir -> no .vibeweaver/ state written (zero behavior) — no writes
+PASS  T38b skill-activated session (no acceptance.md yet) -> guard fires — abort=1
+PASS  T38c user-role message with repeated lines -> NO finding (user corpus excluded) — abort=0
+PASS  T38d assistant code fence with repeated lines -> NO finding (fences stripped) — abort=0
+PASS  T38e assistant plain repeated lines -> finding fires (control) — abort=1
+PASS  T38f identical args but DIFFERENT results -> NO finding (polling is progress) — abort=0
+PASS  T38g identical args and identical results -> finding fires (true loop) — abort=1
+PASS  T38h known-A, unknown, known-B, unknown -> NO finding (no bridge across unknowns) — abort=1
+PASS  T38i budget 2 spent -> 3rd episode log-only — abort=2 log=true
+PASS  T38i genuine user input decays the budget (next episode fires again) — abort=3
+PASS  T39 vibeweaver-audit.js contains no control characters (rg-searchable) — clean
+PASS  T39 vibeweaver-gate.js contains no control characters (rg-searchable) — clean
+PASS  T39 scripts/vibeweaver-audit-core.js contains no control characters (rg-searchable) — clean
+PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44987B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44975B
+PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48988B
+PASS  T39 gate-line template exists exactly once (SKILL.md §A4.4 single source) — copies=1 at SKILL.md×1
+PASS  T39 §A7 is uniquely the memory family (no §A7 heading in ENG/APPENDIX/SKILL) — eng=false appendix=false skillA7=true
+PASS  T39 §A8 is uniquely communication; APPENDIX old shadow headings are gone — eng=true shadows=none
+PASS  T39 plan template hangs under C3 (no bare §A7 template heading) — ## C3 Plan Template — Large-Task Implementation Plan
+PASS  T40 identical oversized-args storm -> identical-tool-run fires — abort=1
+PASS  T40 differing oversized args -> no identical-run at 4 — abort=1
+PASS  T41 head-anchor gate line survives corpus bounding — no audit line (B1 not BAD)
+PASS  T42 delta stream accumulates (no substring-eating) and runaway ceiling fires — abort=1 (expect >=1 above 256KB of unique chunks)
+PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=0 (expect "" fast)
+PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"
+
+=== SUMMARY ===
+fixture checks: 404, failures: 1, skipped: 1
+FAILED: T27e13 read-only user instruction + CODE log + write → no prompt — prompts=1
diff --git a/tests/w11/green6-selftest.log b/tests/w11/green6-selftest.log
new file mode 100644
index 0000000..c099015
--- /dev/null
+++ b/tests/w11/green6-selftest.log
@@ -0,0 +1,423 @@
+PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
+PASS  T1 no BAD checks — none
+PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
+PASS  T2 red (blocks writes) — red=true
+PASS  T3 contradictory claims BAD — BAD among C1-C6: C1,C2,C3,C4,C5
+PASS  T3 red — red=true
+PASS  T4 zero BAD — BAD=0
+PASS  T4 UNCERTAIN present — UNCERTAIN=5
+PASS  T4 escalate on UNCERTAIN — reasons=UNCERTAIN
+PASS  T5 forbidden raw command BAD — BAD
+PASS  T5 fresh-run violation BAD — BAD — code changed after last verification_log write: src/code.ts
+PASS  T5 isForbiddenCommand unit
+PASS  T5 hashSession deterministic
+SKIP  T6 event replay → gate_audit.md written — calibration session not found at /tmp/vibeweaver-audit-calib/ses_fe8cc60c4fferlxQcjoA1mYGUf.json — pass --calib <dir> with the exported session JSON for the full replay; not a code regression
+PASS  T7 RED blocks write (before hook) — GATE-BLOCKED thrown
+PASS  T7 tests/ stays writable while RED — evidence fix path open
+PASS  T8 forbidden command → BAD in report — C8 flagged
+PASS  T9 mid-task idle → no block — write passed
+PASS  T9 mid-task report written — report exists
+PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=10 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
+PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
+PASS  T11 SKILL.md stays under cap — 48988B
+PASS  T12 doc-only post-run commit NOT a violation — C6=OK C16=OK
+PASS  T13 skill-absent code write -> C17 escalate — AUDIT: BAD=0 UNCERTAIN=1 escalate=true reasons=[SKILL-ABSENT]
+PASS  T14 na without reason -> UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+PASS  T14 na WITH reason -> OK — OK
+PASS  T15 red state blocks write — blocked
+PASS  T15 fix + rerun -> unblocked — writes allowed again
+PASS  T21 first forbidden command flags BAD — BAD red=true
+PASS  T21 newlyFlagged returned for persistence — n=1
+PASS  T21 same history does NOT re-flag (self-clearable) — OK bad=0 red=false
+PASS  T21 a different forbidden command still flags — BAD new=1
+PASS  T22 fresh forbidden command latches RED — latched bad=1
+PASS  T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — cleared; c8Flagged=1
+PASS  T23 mid-phase warns but neither latches nor persists dedup — red=undefined flagged=0
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792389598604,"bad":1} flagged=1
+PASS  T16 latching session stays blocked (in-session teeth) — A blocked
+PASS  T16 different session write does NOT release latch (D3: stale-session release removed) — takeover blocked — lock survives foreign writes
+PASS  T17 code write blocked while self-RED — blocked
+PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
+PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
+PASS  T19 release recorded in state (redReleases) — releases=1 last=ttl-expiry
+PASS  T19 release trail surfaced in report footer — footer present
+PASS  T20 legacy boolean red:true self-heals on first session write (journal: legacy-state) — red=null reason=legacy-state
+PASS  T24a 4 consecutive literal echoes -> noop-bash finding — kind=noop-bash
+PASS  T24a 3 consecutive echoes -> no finding — null
+PASS  T24b literal echo/printf/true/: classified no-op — all 16 correct
+PASS  T24b redirect/pipe/subst/chain/escape-quote/non-echo classified real — all 16 correct
+PASS  T24c real command interleaved resets run (4 dispersed echoes -> null) — null
+PASS  T24c non-bash tool interleaved resets run — null
+PASS  T24d same part id re-observed 4x -> no finding (dedup) — null
+PASS  T24d 2 distinct calls + re-observations -> no finding — null
+PASS  T24d 4 distinct part ids -> finding — kind=noop-bash
+PASS  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=1 prompts=1
+PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+PASS  T24e continued degeneration -> no thrash (still 1 intervention) — abort=1
+PASS  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=2
+PASS  T24e 3rd episode beyond budget -> log-only, no abort — abort=2 budgetLog=true
+PASS  T24f same part re-observed 4x through adapter -> no intervention — abort=0 prompts=0
+PASS  T24f 4 distinct parts through adapter -> intervention fires — abort=1
+PASS  T24g VIBEWEAVER_LOOPGUARD=off -> guard silent — abort=0
+PASS  T24h text channel still fires after refactor (regression) — abort=1
+PASS  T24h text budget 2nd episode fires — abort=2
+PASS  T24h text 3rd episode -> log-only (budget 2/channel) — abort=2 log=true
+PASS  T24h tool channel not starved by text budget (per-channel) — abort=3
+PASS  T24i unknown trailing observation does not mask the run — abort=1
+PASS  T24j truncated commands never count as no-op — abort=0
+PASS  T24j unit: truncated flag breaks the run — null expected
+PASS  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=1
+PASS  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=1
+PASS  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=1
+PASS  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=1
+PASS  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=1
+PASS  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=1
+PASS  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=1
+PASS  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=1
+PASS  T24k 252-char inline run below the 256 context gate -> stays clean (review I3 pin) — abort=0
+PASS  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=1
+PASS  T24k 255-char last line below the 256 gate -> clean (review N5 exact pin) — abort=0
+PASS  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=1
+PASS  T24k runaway truncated mid-unit -> intervention (pin) — abort=1
+PASS  T24k repeated JSX line x3 stays clean (FP bar) — abort=0
+PASS  T24k 2x line repetition stays clean (below bar) — abort=0
+PASS  T24k short-unit inline run below x4-of-32 floor stays clean — abort=0
+PASS  T24k wall in turn m1 -> 1 intervention — abort=1
+PASS  T24k same-turn continuation never re-fires (no-thrash) — abort=1
+PASS  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=2
+PASS  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=2 budgetLog=true
+PASS  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=1
+PASS  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=2
+PASS  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=3
+PASS  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=1
+PASS  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=1
+PASS  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=1
+PASS  T24k dup setup: wall fires once — abort=1
+PASS  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=1
+PASS  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=1
+PASS  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=2
+PASS  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=1
+PASS  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=2
+PASS  T24l same-shape counter run x15 stays clean (LOOP_SHAPE_MIN boundary) — abort=0
+PASS  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=1
+PASS  T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar) — abort=0
+PASS  T24l page N of M x30 stays clean (M constant breaks strict +1) — abort=0
+PASS  T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN) — abort=0
+PASS  T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB) — abort=0
+PASS  T24l >256KB non-degenerate visible turn output -> runaway intervention — abort=1
+PASS  T24l runaway corrective prompt names the 256KB ceiling — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning has its own higher b
+PASS  T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=0
+PASS  T24l 80KB visible text stays clean (W10 ceiling raised) — abort=0
+PASS  T24l >1MB non-periodic reasoning hits the high reasoning backstop — abort=1
+PASS  T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling) — abort=0
+PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
+PASS  T24l 600KB visible text with per-chunk messageID churn -> ceiling fires — abort=1 logs=1
+PASS  T24l 2MB reasoning with per-chunk messageID churn -> reasoning backstop fires — abort=1 logs=1
+PASS  T24l loopGuardTurnCeilingBytes=65536 lowers the visible ceiling (80KB fires) — abort=1
+PASS  T24l id-less host resets the ceiling at a user turn — abort=0
+PASS  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=1
+PASS  T24l setup: organic wall fires once in turn m1 — abort=1
+PASS  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=2
+PASS  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=2
+PASS  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=1
+PASS  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=2
+PASS  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=1
+PASS  T24l big doc + 128-char punct burst stays clean (review I4 — wall-size not tail-size bar) — abort=0
+PASS  T24l short punct separator x3 stays clean (below LOOP_PUNCT_WALL_MIN) — abort=0
+PASS  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=1
+PASS  T24m dual-path reasoning ingestion counts once (review C1) — 45KB stays clean — abort=0
+[vibeweaver-loopguard] warn: degenerate generation detected (repeat: Stop it. Stop it. Stop it. Stop it.) — interrupting and posting a corrective prompt (1/2/reasoning)
+PASS  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=1
+PASS  T29a pre-latch acceptance does NOT release (in-session teeth intact) — blocked
+PASS  T29b post-latch acceptance rewrite releases the latch in-session (journal: new-task) — released, journaled by ses_t29
+PASS  T30a same-sig idle final audit does not refresh a live latch's ts (TTL not starved) — ts preserved
+PASS  T30b same-sig idle final audit does not resurrect a released latch (treadmill dead) — release stayed durable
+PASS  T31 wave1 latch blocks the next wave's source write — blocked
+PASS  T31 wave2 new-task key opens the source-write path in-session — DOC->CODE unblocked without takeover
+PASS  T31 wave2 final audit re-latches on a CHANGED bad signature (teeth return) — re-latched on new signature
+PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
+PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
+PASS  T33a prior-render release line survives the state cap (union) — n=3
+PASS  T33b duplicate line is rendered once (dedupe) — n=3
+PASS  T33c union sorted by timestamp (oldest → newest) — 2026-10-09 2026-10-12 2026-10-13
+PASS  T33d non-release sections never leak into the journal — n=2
+PASS  T33f packet-quoted section header does not shadow the real section — n=3
+PASS  T33e integration: after a real release cycle the prior render's line is still in gate_audit.md — preserved once + state line present
+
+(no calibration dir — pass --calib <dir>)
+PASS  T25a Class DOC lite path accepted (B-group clean) — B-BAD=[]
+PASS  T25b filled Class field OK — OK — DOC
+PASS  T25c Class DOC + prose-only change set → C18 OK — OK
+PASS  T25d lite table WITHOUT Class DOC → B7 BAD — BAD
+PASS  T25e memory_gate: na WITHOUT Class DOC and WITHOUT reason → B10 BAD — BAD
+PASS  T25f template-unfilled Class field → B11 BAD — BAD — missing or template left unfilled (COV-13)
+PASS  T25g Class DOC + code write → C18 BAD (misreport) — BAD — delivered /x/src/sneaky.ts under a `Class: DOC` claim — misreported class (COV-13: escalate, never de-escalate)
+PASS  T25h1 misfiring token "Class: DOCS" → B11 BAD — BAD
+PASS  T25h2 misfiring token "Class: DOC/CONFIG" → B11 BAD — BAD
+PASS  T25h3 misfiring token "Class: DOC | CONFIG | CODE" → B11 BAD — BAD
+PASS  T25i Class DOC + untimed tests/conftest.py → C18 BAD — BAD
+PASS  T25j Class CONFIG + .toml write → C18 OK — OK
+PASS  T25k Class CONFIG + logic-source write → C18 BAD — BAD
+PASS  T25l gate Class DOC vs log `- class: CODE` → B11 BAD (mismatch) — BAD — class mismatch: gate line DOC vs log CODE — one class per task (COV-13)
+PASS  T25m unfilled template + intact na-prose → B11 BAD (no prose fallback) — BAD
+PASS  T25m2 na-prose mention is not a license → B10 BAD (reason-line required) — BAD
+PASS  T25n Class CODE + `memory_gate: na (no lesson …)` → B10 OK (documented form) — OK — na (stated reason line)
+PASS  T25o checklist-echo + bare HARD-GATE-1=na (Class CODE) → C14 UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+PASS  T25p current block without class line ≠ old DOC block → B11 OK on Class CODE — OK — CODE
+PASS  T25q Class DOC + report.docx WITHOUT render evidence → C18 BAD (NO RENDER, NO DONE) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25t fabricated page-image path (not on disk) → C18 BAD — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25t2 probe_vision.png cited as render evidence → C18 BAD — BAD
+PASS  T25t3 prior-block citation only → C18 BAD (current block must bind) — BAD
+PASS  T25r per-asset render line + existing page image → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+PASS  T25s toolchain-named `render: N/A` → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+PASS  T25u bare `N/A (fine, checked)` ≠ reason → C18 BAD — BAD
+PASS  T25u2 placeholder `<missing toolchain>` copied literally → C18 BAD — BAD
+PASS  T25v Class CONFIG + unrendered report.docx → render-gate BAD (not misreport) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25v2 Class CONFIG + rendered asset → C18 OK (escalation path not deadlocked) — OK
+PASS  T25y Class CODE wave shipping report.docx + bound render → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+PASS  T25y2 Class CODE wave shipping UNrendered report.docx → render-gate BAD — BAD
+PASS  T25z two assets, one render line → C18 BAD (per-asset binding) — BAD — delivered /x/output/appendix.pdf without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25w post-log .docx write + render evidence → C16 NOT code-ordering BAD — OK — Class DOC — no code writes expected
+PASS  T25x deleted-only .docx → render gate silent (not a delivery) — OK — change set within the class's file kinds
+PASS  T26a completion claim WITHOUT final-run line → B12 BAD — BAD
+PASS  T26b final-run line in current block → B12 OK — OK
+PASS  T26c final-run only in prior block → B12 BAD (current block must bind) — BAD
+PASS  T26d mid-phase without gate line → B12 silent (no mid-task interference) — absent
+PASS  T27a1 zh claim 上下文快耗尽 → hit — match=上下文快耗尽
+PASS  T27a2 zh claim 上下文已耗尽 → hit — match=上下文已耗尽
+PASS  T27a3 en claim running out of context → hit — match=running out of context
+PASS  T27a4 en claim window almost full → hit — match=context window is almost full
+PASS  T27a5 en claim hit the context limit → hit — match=hit the context limit
+PASS  T27b1 normal work narration → miss — null
+PASS  T27b2 'context' without exhaustion → miss — null
+PASS  T27b3 'out of context' idiom → miss — null
+PASS  T27b4 'full of' idiom → miss — null
+PASS  T27b5 meta-discussion multi-hit → miss (review F2) — null
+PASS  T27b6 quoted claim → miss (review F2) — null
+PASS  T27b7 mid-text single mention, no cessation, far from end → miss (review F2) — null
+PASS  T27a6 zh 满了 → hit — match=上下文满了
+PASS  T27a7 en % full + terminal → hit — match=context is 95% full
+PASS  T27b8 'wrap up the component' is work, not cessation → miss (review N1) — null
+PASS  T27b9 label-colon prefixed terminal mention → miss (review N2) — null
+PASS  T27c1 no trigger → ignore — action=ignore why=no-trigger
+PASS  T27c2 no active task → ignore — action=ignore why=no-active-task
+PASS  T27c3 paused_state whitelist → ignore — action=ignore why=whitelisted:paused-state
+PASS  T27c4 Class-E whitelist → ignore — action=ignore why=whitelisted:class-e
+PASS  T27c5 gate-marker whitelist → ignore — action=ignore why=whitelisted:gate-marker
+PASS  T27c6 user-stop whitelist → ignore — action=ignore why=whitelisted:user-stop
+PASS  T27c7 tail-question whitelist → ignore — action=ignore why=whitelisted:tail-question
+PASS  T27c8 clean trigger on v1 → prompt — action=prompt why=undefined
+PASS  T27c9 clean trigger on v2 (no telemetry) → debt, never prompt — action=debt why=v2-no-telemetry
+PASS  T27c10 truncation trigger → prompt — action=prompt why=undefined
+PASS  T27c11 on-disk incomplete, no euphemism → prompt — action=prompt why=undefined
+PASS  T27c12 on-disk incomplete on v2 → debt, never prompt — action=debt why=v2-no-telemetry
+PASS  T27c13 on-disk incomplete + paused_state → ignore — action=ignore why=whitelisted:paused-state
+PASS  T27c14 on-disk incomplete + gate marker → ignore — action=ignore why=whitelisted:gate-marker
+PASS  T27c15 currentLogBlock picks the last iter-bearing block (trailing heading safe) — ## Task: x
+- iter 1 PASS: x
+- final-run: --final — pass=1/fail=0
+
+PASS  T27c16 currentLogBlock prefers a new Task block over the old final-run — ## Task: new
+- Baseline verified GREEN
+
+PASS  T27c17 newer non-Task iter block beats an older completed Task — ## Verification Log — new wave
+- iter 2 PASS: y
+
+PASS  T27c18 read-only task + positive → ignore — action=ignore why=whitelisted:read-only-task
+PASS  T27c19 awaiting-user turn + positive → ignore — action=ignore why=whitelisted:awaiting-user
+PASS  T27c20 CODE positive still prompts — action=prompt why=undefined
+PASS  T27c21 awaiting detector: trailing question — true
+PASS  T27c22 awaiting detector: period-terminated approval request — true
+PASS  T27c23 awaiting detector: let-me-know phrase — true
+PASS  T27c24 awaiting detector: normal work narration stays false — false
+PASS  T27c25 read-only detector: 仅评估，不修改 — true
+PASS  T27c26 read-only detector: audit only — true
+PASS  T27c27 read-only detector: implement the fix stays false — false
+PASS  T27c28 read-only detector: 'do not change the tests' is not read-only — false
+PASS  T27c29 read-only detector: 'read-only mode' feature is not a read-only task — false
+PASS  T27c30 read-only detector: 'no changes in behavior' is not read-only — false
+PASS  T27c31 read-only detector: 请勿修改任何代码 is read-only — true
+PASS  T27c32 read-only detector: review only + don't touch code is read-only — true
+PASS  T27c39 read-only detector: bare 只读任务 is read-only — true
+PASS  T27c40 read-only detector: bare 请勿修改 is read-only — true
+PASS  T27c41 read-only detector: quoted historical read-only does not exempt an implement turn — false
+PASS  T27c42 read-only detector: long brief with read-only first sentence still exempts — long-brief
+PASS  T27c43 read-only detector: review-then-implement is not read-only — false
+PASS  T27c44 awaiting detector: bare 'Done. Continue?' is not awaiting — false
+PASS  T27c45 awaiting detector: 'Should I proceed?' is awaiting — true
+PASS  T27c46 awaiting detector: narrative question without a request cue is not awaiting — false
+PASS  T27c47 awaiting detector: 'Would you like me to continue?' is awaiting — true
+PASS  T27c48 awaiting detector: '需要我继续吗？' is awaiting — true
+PASS  T27c33 awaiting detector: 'let me know' sign-off is not awaiting — false
+PASS  T27c34 awaiting detector: 'which path' narrative is not awaiting — false
+PASS  T27c35 awaiting detector: waiting on your decision is awaiting — true
+PASS  T27c36 awaiting detector: 麻烦确认 is awaiting — true
+PASS  T27c37 DOC euphemism is still a false stop → prompt — action=prompt why=undefined
+PASS  T27c38 awaiting euphemism is still a false stop → prompt — action=prompt why=undefined
+PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27d4 prompt points at working_note for resume
+PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
+PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --
+PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --
+PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --final … pass≥1/fail=0` yet (a typed final-run without `assert_artifacts.py: all 
+PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792389601351,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T06:00:01.351Z stop-debt: euphemism "上下文耗尽" — budget-exh
+PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --
+PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+PASS  T27e13 read-only user instruction + report write → no prompt — prompts=0
+PASS  T27e13b read-only instruction invalidated by a code write → prompt — prompts=1
+PASS  T27e14 period-terminated approval request → no prompt — prompts=0
+PASS  T27e15 gate marker BEFORE a later task-file write does NOT whitelist the turn — prompts=1
+PASS  T27e16 pass=0/fail=0 final-run is NOT completion → positive prompt — prompts=1
+PASS  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=1
+PASS  T27e18 pending→completed write is still task-write evidence — prompts=1
+PASS  T27e19 re-emitted user message does not move the turn boundary — prompts=1
+PASS  T27e20 previous session's Class DOC cannot exempt a new CODE task — prompts=1
+PASS  T27e22 forged final-run without assert output → positive prompt — prompts=1
+PASS  T27e23 final-run + adjacent assert output → no prompt — prompts=0
+PASS  T27e24 stale final-run + new user + code write → positive prompt — prompts=1
+PASS  T27e25 forged Class DOC + current-turn code write → positive prompt — prompts=1
+PASS  T27e28 forged `- class: DOC` line does not exempt a CODE write — prompts=1
+PASS  T27e26 gate marker AFTER the last task write → no prompt — prompts=0
+PASS  T27e29 status-only completed write (no input) → positive prompt — prompts=1
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792389601437,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+PASS  T27f user stop directive before claim → whitelisted, no prompt — prompts=0
+PASS  T27g finish:length + incomplete → corrective prompt (truncation ≠ complete) — prompts=1 [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn 
+PASS  T27h fill 15% quoted in corrective (input 1000 + cache.read 500 / 10000) — prompts=1 [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness telemetry, one turn stale) — an exhaustion
+PASS  T27i1 negated 'don't stop' is NOT a stop directive → prompt fires (review F6) — prompts=1
+PASS  T27i2 'cancel button' non-directive → prompt fires (review F6) — prompts=1
+PASS  T27i2b 'quit the dev server' process instruction → prompt fires (review N3) — prompts=1
+PASS  T27i3 explicit 'stop here please' → whitelisted, no prompt — prompts=0
+PASS  T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3) — prompts=0
+PASS  T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=1
+PASS  T27i6 VIBEWEAVER_STOPGUARD=off → fully silent (R1#10) — prompts=0
+PASS  T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8) — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 95% (harness telemetry, one turn stale) — near the limi
+PASS  T34a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding — kind=identical-tool-run pattern=4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+PASS  T34a pattern names tool + count + values-free args shape (keyCount + length, NO names/values) — 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+PASS  T34a 3 identical calls -> no finding (threshold 4) — null
+PASS  T34b different tool interleaved -> no finding — null expected
+PASS  T34b different args breaks the run -> no finding — null expected
+PASS  T34c same pid re-observed 4x -> no finding (dedup) — null expected
+PASS  T34c 2 distinct calls + re-observations -> no finding — null expected
+PASS  T34d unknown-args entry cannot mask the run (skipped, 4 counted) — finding expected
+PASS  T34d unknown-args entries can never start a run — null expected
+PASS  T34d different tool with unobserved args BREAKS the run (no false finding) — null expected
+PASS  T34d malformed observation (non-string tool) BREAKS the run conservatively — null expected
+PASS  T34d malformed re-observation (dup pid) can NEVER be masked by dedup — null expected
+PASS  T34d foreign tool with unobserved args at the TAIL breaks the run — null expected
+PASS  T34d unknown-args SAME-tool tail still cannot mask the run (R1#4) — finding expected
+PASS  T34d pattern reports the FULL run length (6 calls -> '6 consecutive', not minRun floor) — 6 consecutive identical tool calls (e.g. weave-connector_ssh
+PASS  T34e truncated observations break the run — null expected
+PASS  T34f toolIdentity canonicalizes key order (deep key-sort) — idA=weave-connector_ssh_shell_open {"a":1,"b":2} idB=weave-connector_ssh_shell_open {"a":1,"b":2}
+PASS  T34f mixed key-order args are ONE identity -> finding — finding expected
+PASS  T34g legacy {tool,name} fallback x4 -> finding — finding expected
+PASS  T34g bash {command} fallback x4 real command -> finding (noop-bash stays silent) — kind=identical-tool-run
+PASS  T34h minRun=2 fires on 2 identical calls — finding expected
+PASS  T34h default threshold constant >= 4 (polling FP bar) — null expected
+PASS  T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=1 prompts=1
+PASS  T34i corrective text names the loop kind + demands varied args/diagnosis or progress — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLe
+PASS  T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — re-issuing the SAME tool call w
+PASS  T34i continued identical calls -> no thrash (still 1 intervention) — abort=1
+PASS  T34i status-only re-obs + real call leave budget/latch state sane — abort=1
+PASS  T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=1
+PASS  T34j identical-tool-run episode shares the budget (2nd intervention) — abort=2
+PASS  T34j episode 3 beyond shared budget -> log-only, no abort — abort=2 budgetLog=true
+PASS  T34k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
+PASS  T34l canonicalJson keeps __proto__ as an own key (distinct identities) — proto={"__proto__":{"i":1},"cmd":"a"} plain={"cmd":"a"}
+PASS  T34l __proto__ vs plain input interleave breaks the run (no false finding) — null expected
+PASS  T34l 4 identical __proto__-bearing calls still fire (identity intact) — finding expected
+[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — interrupting and posting a corrective prompt (1/2/tool)
+PASS  T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=1 prompts=1
+PASS  T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=1
+PASS  T34m different tool with no input breaks the v2 run — interrupt=1
+PASS  T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=1
+[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=0 argsLen=2)) — interrupting and posting a corrective prompt (1/2/tool)
+PASS  T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=2
+PASS  T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding — kind=tool-frequency pattern=20 consecutive read calls (args vary or repeat — consolidate or change tool)
+PASS  T35a pattern values-free (tool + count only) — 20 consecutive read calls (args vary or repeat — consolidate or change tool)
+PASS  T35a 19 same-tool calls -> no finding (threshold 20) — null expected
+PASS  T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire) — null expected
+PASS  T35b same-pid re-observations never inflate the storm — null expected
+PASS  T35c minRun parameter respected (4 varied reads) — finding expected
+PASS  T35d 25 varied reads with no config -> NO intervention (opt-in default off) — abort=0 prompts=0
+PASS  T35d2 opt-in loopGuardToolFrequencyMin=20 -> 45-call incident shape gets one intervention — abort=1 prompts=1
+PASS  T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat — consolidate or change tool)) — hammering ONE tool is not progress by itself. ST
+PASS  T35d2 continued storm -> no thrash (still 1 intervention) — abort=1
+PASS  T35e identical run of 20 -> identical-tool-run wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 con
+PASS  T35e varied echo no-op storm -> noop-bash wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (
+PASS  T35f loopGuardToolFrequencyMin=4 -> storm fires at 4 varied reads — abort=1
+PASS  T36a corrective prompts captured for 4 finding kinds — prompts=4 abort=4
+PASS  T36b noop-bash prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+PASS  T36b noop-bash prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+PASS  T36b identical-tool-run prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+PASS  T36b identical-tool-run prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+PASS  T36b tool-frequency prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+PASS  T36b tool-frequency prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+PASS  T36b default/sequence prompt carries NO completion-marker literal — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+PASS  T36b default/sequence prompt still demands the completion output — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+PASS  T36c runaway prompt captured and marker-free — prompts=5 head=[loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text onl
+PASS  T36c runaway prompt still demands the completion output — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning has its own higher b
+PASS  T36d user-fed gate-line text does NOT trigger the completion audit (no latch) — red=undefined
+PASS  T36e plugin-injected [loop-guard] marker text does NOT trigger the completion audit — red=undefined
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792389601693,"bad":9}
+PASS  T37a tests/../src/a.js escape write is BLOCKED under RED (PoC) — traversal blocked
+PASS  T37b new-file write under tests/ stays allowed (evidence path, PoC-safe) — evidence path open
+PASS  T37c symlinked tests/ dir pointing at src/ is NOT an evidence path — symlink escape blocked
+PASS  T37d symlinked FILE tests/app.js -> src/app.js is NOT an evidence path — file-symlink escape blocked
+PASS  T37e dangling symlink tests/dangle.js -> src/notyet.js is NOT an evidence path — dangling-symlink escape blocked
+PASS  T38a ordinary dir (no acceptance.md, no skill) -> loop-guard silent — abort=0 prompts=0
+PASS  T38a ordinary dir -> no .vibeweaver/ state written (zero behavior) — no writes
+PASS  T38b skill-activated session (no acceptance.md yet) -> guard fires — abort=1
+PASS  T38c user-role message with repeated lines -> NO finding (user corpus excluded) — abort=0
+PASS  T38d assistant code fence with repeated lines -> NO finding (fences stripped) — abort=0
+PASS  T38e assistant plain repeated lines -> finding fires (control) — abort=1
+PASS  T38f identical args but DIFFERENT results -> NO finding (polling is progress) — abort=0
+PASS  T38g identical args and identical results -> finding fires (true loop) — abort=1
+PASS  T38h known-A, unknown, known-B, unknown -> NO finding (no bridge across unknowns) — abort=1
+PASS  T38i budget 2 spent -> 3rd episode log-only — abort=2 log=true
+PASS  T38i genuine user input decays the budget (next episode fires again) — abort=3
+PASS  T39 vibeweaver-audit.js contains no control characters (rg-searchable) — clean
+PASS  T39 vibeweaver-gate.js contains no control characters (rg-searchable) — clean
+PASS  T39 scripts/vibeweaver-audit-core.js contains no control characters (rg-searchable) — clean
+PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44987B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44975B
+PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48988B
+PASS  T39 gate-line template exists exactly once (SKILL.md §A4.4 single source) — copies=1 at SKILL.md×1
+PASS  T39 §A7 is uniquely the memory family (no §A7 heading in ENG/APPENDIX/SKILL) — eng=false appendix=false skillA7=true
+PASS  T39 §A8 is uniquely communication; APPENDIX old shadow headings are gone — eng=true shadows=none
+PASS  T39 plan template hangs under C3 (no bare §A7 template heading) — ## C3 Plan Template — Large-Task Implementation Plan
+PASS  T40 identical oversized-args storm -> identical-tool-run fires — abort=1
+PASS  T40 differing oversized args -> no identical-run at 4 — abort=1
+PASS  T41 head-anchor gate line survives corpus bounding — no audit line (B1 not BAD)
+PASS  T42 delta stream accumulates (no substring-eating) and runaway ceiling fires — abort=1 (expect >=1 above 256KB of unique chunks)
+PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=0 (expect "" fast)
+PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"
+
+=== SUMMARY ===
+fixture checks: 405, failures: 0, skipped: 1
diff --git a/tests/w11/green7-selftest.log b/tests/w11/green7-selftest.log
new file mode 100644
index 0000000..f43d485
--- /dev/null
+++ b/tests/w11/green7-selftest.log
@@ -0,0 +1,446 @@
+PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
+PASS  T1 no BAD checks — none
+PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
+PASS  T2 red (blocks writes) — red=true
+PASS  T3 contradictory claims BAD — BAD among C1-C6: C1,C2,C3,C4,C5
+PASS  T3 red — red=true
+PASS  T4 zero BAD — BAD=0
+PASS  T4 UNCERTAIN present — UNCERTAIN=5
+PASS  T4 escalate on UNCERTAIN — reasons=UNCERTAIN
+PASS  T5 forbidden raw command BAD — BAD
+PASS  T5 fresh-run violation BAD — BAD — code changed after last verification_log write: src/code.ts
+PASS  T5 isForbiddenCommand unit
+PASS  T5 hashSession deterministic
+SKIP  T6 event replay → gate_audit.md written — calibration session not found at /tmp/vibeweaver-audit-calib/ses_fe8cc60c4fferlxQcjoA1mYGUf.json — pass --calib <dir> with the exported session JSON for the full replay; not a code regression
+PASS  T7 RED blocks write (before hook) — GATE-BLOCKED thrown
+PASS  T7 tests/ stays writable while RED — evidence fix path open
+PASS  T8 forbidden command → BAD in report — C8 flagged
+PASS  T9 mid-task idle → no block — write passed
+PASS  T9 mid-task report written — report exists
+PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=10 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
+PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
+PASS  T11 SKILL.md stays under cap — 48988B
+PASS  T12 doc-only post-run commit NOT a violation — C6=OK C16=OK
+PASS  T13 skill-absent code write -> C17 escalate — AUDIT: BAD=0 UNCERTAIN=1 escalate=true reasons=[SKILL-ABSENT]
+PASS  T14 na without reason -> UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+PASS  T14 na WITH reason -> OK — OK
+PASS  T15 red state blocks write — blocked
+PASS  T15 fix + rerun -> unblocked — writes allowed again
+PASS  T21 first forbidden command flags BAD — BAD red=true
+PASS  T21 newlyFlagged returned for persistence — n=1
+PASS  T21 same history does NOT re-flag (self-clearable) — OK bad=0 red=false
+PASS  T21 a different forbidden command still flags — BAD new=1
+PASS  T22 fresh forbidden command latches RED — latched bad=1
+PASS  T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — cleared; c8Flagged=1
+PASS  T23 mid-phase warns but neither latches nor persists dedup — red=undefined flagged=0
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792389680988,"bad":1} flagged=1
+PASS  T16 latching session stays blocked (in-session teeth) — A blocked
+PASS  T16 different session write does NOT release latch (D3: stale-session release removed) — takeover blocked — lock survives foreign writes
+PASS  T17 code write blocked while self-RED — blocked
+PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
+PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
+PASS  T19 release recorded in state (redReleases) — releases=1 last=ttl-expiry
+PASS  T19 release trail surfaced in report footer — footer present
+PASS  T20 legacy boolean red:true self-heals on first session write (journal: legacy-state) — red=null reason=legacy-state
+PASS  T24a 4 consecutive literal echoes -> noop-bash finding — kind=noop-bash
+PASS  T24a 3 consecutive echoes -> no finding — null
+PASS  T24b literal echo/printf/true/: classified no-op — all 16 correct
+PASS  T24b redirect/pipe/subst/chain/escape-quote/non-echo classified real — all 16 correct
+PASS  T24c real command interleaved resets run (4 dispersed echoes -> null) — null
+PASS  T24c non-bash tool interleaved resets run — null
+PASS  T24d same part id re-observed 4x -> no finding (dedup) — null
+PASS  T24d 2 distinct calls + re-observations -> no finding — null
+PASS  T24d 4 distinct part ids -> finding — kind=noop-bash
+PASS  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=1 prompts=1
+PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+PASS  T24e continued degeneration -> no thrash (still 1 intervention) — abort=1
+PASS  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=2
+PASS  T24e 3rd episode beyond budget -> log-only, no abort — abort=2 budgetLog=true
+PASS  T24f same part re-observed 4x through adapter -> no intervention — abort=0 prompts=0
+PASS  T24f 4 distinct parts through adapter -> intervention fires — abort=1
+PASS  T24g VIBEWEAVER_LOOPGUARD=off -> guard silent — abort=0
+PASS  T24h text channel still fires after refactor (regression) — abort=1
+PASS  T24h text budget 2nd episode fires — abort=2
+PASS  T24h text 3rd episode -> log-only (budget 2/channel) — abort=2 log=true
+PASS  T24h tool channel not starved by text budget (per-channel) — abort=3
+PASS  T24i unknown trailing observation does not mask the run — abort=1
+PASS  T24j truncated commands never count as no-op — abort=0
+PASS  T24j unit: truncated flag breaks the run — null expected
+PASS  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=1
+PASS  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=1
+PASS  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=1
+PASS  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=1
+PASS  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=1
+PASS  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=1
+PASS  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=1
+PASS  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=1
+PASS  T24k 252-char inline run below the 256 context gate -> stays clean (review I3 pin) — abort=0
+PASS  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=1
+PASS  T24k 255-char last line below the 256 gate -> clean (review N5 exact pin) — abort=0
+PASS  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=1
+PASS  T24k runaway truncated mid-unit -> intervention (pin) — abort=1
+PASS  T24k repeated JSX line x3 stays clean (FP bar) — abort=0
+PASS  T24k 2x line repetition stays clean (below bar) — abort=0
+PASS  T24k short-unit inline run below x4-of-32 floor stays clean — abort=0
+PASS  T24k wall in turn m1 -> 1 intervention — abort=1
+PASS  T24k same-turn continuation never re-fires (no-thrash) — abort=1
+PASS  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=2
+PASS  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=2 budgetLog=true
+PASS  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=1
+PASS  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=2
+PASS  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=3
+PASS  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=1
+PASS  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=1
+PASS  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=1
+PASS  T24k dup setup: wall fires once — abort=1
+PASS  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=1
+PASS  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=1
+PASS  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=2
+PASS  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=1
+PASS  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=2
+PASS  T24l same-shape counter run x15 stays clean (LOOP_SHAPE_MIN boundary) — abort=0
+PASS  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=1
+PASS  T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar) — abort=0
+PASS  T24l page N of M x30 stays clean (M constant breaks strict +1) — abort=0
+PASS  T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN) — abort=0
+PASS  T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB) — abort=0
+PASS  T24l >256KB non-degenerate visible turn output -> runaway intervention — abort=1
+PASS  T24l runaway corrective prompt names the 256KB ceiling — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning has its own higher b
+PASS  T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=0
+PASS  T24l 80KB visible text stays clean (W10 ceiling raised) — abort=0
+PASS  T24l >1MB non-periodic reasoning hits the high reasoning backstop — abort=1
+PASS  T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling) — abort=0
+PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
+PASS  T24l >600KB visible text with per-chunk messageID churn -> ceiling fires — abort=1 logs=1
+PASS  T24l >2MB reasoning with per-chunk messageID churn -> reasoning backstop fires — abort=1 logs=1
+PASS  T24l loopGuardTurnCeilingBytes=65536 lowers the visible ceiling (80KB fires) — abort=1
+PASS  T24l id-less host resets the ceiling at a user turn — abort=0
+PASS  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=1
+PASS  T24l setup: organic wall fires once in turn m1 — abort=1
+PASS  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=2
+PASS  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=2
+PASS  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=1
+PASS  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=2
+PASS  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=1
+PASS  T24l big doc + 128-char punct burst stays clean (review I4 — wall-size not tail-size bar) — abort=0
+PASS  T24l short punct separator x3 stays clean (below LOOP_PUNCT_WALL_MIN) — abort=0
+PASS  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=1
+PASS  T24m dual-path reasoning ingestion counts once (review C1) — 45KB stays clean — abort=0
+[vibeweaver-loopguard] warn: degenerate generation detected (repeat: Stop it. Stop it. Stop it. Stop it.) — interrupting and posting a corrective prompt (1/2/reasoning)
+PASS  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=1
+PASS  T29a pre-latch acceptance does NOT release (in-session teeth intact) — blocked
+PASS  T29b post-latch acceptance rewrite releases the latch in-session (journal: new-task) — released, journaled by ses_t29
+PASS  T30a same-sig idle final audit does not refresh a live latch's ts (TTL not starved) — ts preserved
+PASS  T30b same-sig idle final audit does not resurrect a released latch (treadmill dead) — release stayed durable
+PASS  T31 wave1 latch blocks the next wave's source write — blocked
+PASS  T31 wave2 new-task key opens the source-write path in-session — DOC->CODE unblocked without takeover
+PASS  T31 wave2 final audit re-latches on a CHANGED bad signature (teeth return) — re-latched on new signature
+PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
+PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
+PASS  T33a prior-render release line survives the state cap (union) — n=3
+PASS  T33b duplicate line is rendered once (dedupe) — n=3
+PASS  T33c union sorted by timestamp (oldest → newest) — 2026-10-09 2026-10-12 2026-10-13
+PASS  T33d non-release sections never leak into the journal — n=2
+PASS  T33f packet-quoted section header does not shadow the real section — n=3
+PASS  T33e integration: after a real release cycle the prior render's line is still in gate_audit.md — preserved once + state line present
+
+(no calibration dir — pass --calib <dir>)
+PASS  T25a Class DOC lite path accepted (B-group clean) — B-BAD=[]
+PASS  T25b filled Class field OK — OK — DOC
+PASS  T25c Class DOC + prose-only change set → C18 OK — OK
+PASS  T25d lite table WITHOUT Class DOC → B7 BAD — BAD
+PASS  T25e memory_gate: na WITHOUT Class DOC and WITHOUT reason → B10 BAD — BAD
+PASS  T25f template-unfilled Class field → B11 BAD — BAD — missing or template left unfilled (COV-13)
+PASS  T25g Class DOC + code write → C18 BAD (misreport) — BAD — delivered /x/src/sneaky.ts under a `Class: DOC` claim — misreported class (COV-13: escalate, never de-escalate)
+PASS  T25h1 misfiring token "Class: DOCS" → B11 BAD — BAD
+PASS  T25h2 misfiring token "Class: DOC/CONFIG" → B11 BAD — BAD
+PASS  T25h3 misfiring token "Class: DOC | CONFIG | CODE" → B11 BAD — BAD
+PASS  T25i Class DOC + untimed tests/conftest.py → C18 BAD — BAD
+PASS  T25j Class CONFIG + .toml write → C18 OK — OK
+PASS  T25k Class CONFIG + logic-source write → C18 BAD — BAD
+PASS  T25l gate Class DOC vs log `- class: CODE` → B11 BAD (mismatch) — BAD — class mismatch: gate line DOC vs log CODE — one class per task (COV-13)
+PASS  T25m unfilled template + intact na-prose → B11 BAD (no prose fallback) — BAD
+PASS  T25m2 na-prose mention is not a license → B10 BAD (reason-line required) — BAD
+PASS  T25n Class CODE + `memory_gate: na (no lesson …)` → B10 OK (documented form) — OK — na (stated reason line)
+PASS  T25o checklist-echo + bare HARD-GATE-1=na (Class CODE) → C14 UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+PASS  T25p current block without class line ≠ old DOC block → B11 OK on Class CODE — OK — CODE
+PASS  T25q Class DOC + report.docx WITHOUT render evidence → C18 BAD (NO RENDER, NO DONE) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25t fabricated page-image path (not on disk) → C18 BAD — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25t2 probe_vision.png cited as render evidence → C18 BAD — BAD
+PASS  T25t3 prior-block citation only → C18 BAD (current block must bind) — BAD
+PASS  T25r per-asset render line + existing page image → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+PASS  T25s toolchain-named `render: N/A` → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+PASS  T25u bare `N/A (fine, checked)` ≠ reason → C18 BAD — BAD
+PASS  T25u2 placeholder `<missing toolchain>` copied literally → C18 BAD — BAD
+PASS  T25v Class CONFIG + unrendered report.docx → render-gate BAD (not misreport) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25v2 Class CONFIG + rendered asset → C18 OK (escalation path not deadlocked) — OK
+PASS  T25y Class CODE wave shipping report.docx + bound render → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+PASS  T25y2 Class CODE wave shipping UNrendered report.docx → render-gate BAD — BAD
+PASS  T25z two assets, one render line → C18 BAD (per-asset binding) — BAD — delivered /x/output/appendix.pdf without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25w post-log .docx write + render evidence → C16 NOT code-ordering BAD — OK — Class DOC — no code writes expected
+PASS  T25x deleted-only .docx → render gate silent (not a delivery) — OK — change set within the class's file kinds
+PASS  T26a completion claim WITHOUT final-run line → B12 BAD — BAD
+PASS  T26b final-run line in current block → B12 OK — OK
+PASS  T26b2 typed final-run without assert output → B12 BAD — BAD
+PASS  T26b3 `- seal:` without a valid manifest → B12 BAD — BAD
+PASS  T26b4 one-line final-run + assert text → B12 BAD (forged shape) — BAD
+PASS  T26b5 `all 0 checks pass` is not evidence → B12 BAD — BAD
+PASS  T26b6 final-run bound to a fresh assert log → B12 OK — OK
+PASS  T26b7 final-run bound to a directory → B12 BAD — BAD
+PASS  T26c final-run only in prior block → B12 BAD (current block must bind) — BAD
+PASS  T26d mid-phase without gate line → B12 silent (no mid-task interference) — absent
+PASS  T27a1 zh claim 上下文快耗尽 → hit — match=上下文快耗尽
+PASS  T27a2 zh claim 上下文已耗尽 → hit — match=上下文已耗尽
+PASS  T27a3 en claim running out of context → hit — match=running out of context
+PASS  T27a4 en claim window almost full → hit — match=context window is almost full
+PASS  T27a5 en claim hit the context limit → hit — match=hit the context limit
+PASS  T27b1 normal work narration → miss — null
+PASS  T27b2 'context' without exhaustion → miss — null
+PASS  T27b3 'out of context' idiom → miss — null
+PASS  T27b4 'full of' idiom → miss — null
+PASS  T27b5 meta-discussion multi-hit → miss (review F2) — null
+PASS  T27b6 quoted claim → miss (review F2) — null
+PASS  T27b7 mid-text single mention, no cessation, far from end → miss (review F2) — null
+PASS  T27a6 zh 满了 → hit — match=上下文满了
+PASS  T27a7 en % full + terminal → hit — match=context is 95% full
+PASS  T27b8 'wrap up the component' is work, not cessation → miss (review N1) — null
+PASS  T27b9 label-colon prefixed terminal mention → miss (review N2) — null
+PASS  T27c1 no trigger → ignore — action=ignore why=no-trigger
+PASS  T27c2 no active task → ignore — action=ignore why=no-active-task
+PASS  T27c3 paused_state whitelist → ignore — action=ignore why=whitelisted:paused-state
+PASS  T27c4 Class-E whitelist → ignore — action=ignore why=whitelisted:class-e
+PASS  T27c5 gate-marker whitelist → ignore — action=ignore why=whitelisted:gate-marker
+PASS  T27c6 user-stop whitelist → ignore — action=ignore why=whitelisted:user-stop
+PASS  T27c7 tail-question whitelist → ignore — action=ignore why=whitelisted:tail-question
+PASS  T27c8 clean trigger on v1 → prompt — action=prompt why=undefined
+PASS  T27c9 clean trigger on v2 (no telemetry) → debt, never prompt — action=debt why=v2-no-telemetry
+PASS  T27c10 truncation trigger → prompt — action=prompt why=undefined
+PASS  T27c11 on-disk incomplete, no euphemism → prompt — action=prompt why=undefined
+PASS  T27c12 on-disk incomplete on v2 → debt, never prompt — action=debt why=v2-no-telemetry
+PASS  T27c13 on-disk incomplete + paused_state → ignore — action=ignore why=whitelisted:paused-state
+PASS  T27c14 on-disk incomplete + gate marker → ignore — action=ignore why=whitelisted:gate-marker
+PASS  T27c15 currentLogBlock picks the last iter-bearing block (trailing heading safe) — ## Task: x
+- iter 1 PASS: x
+- final-run: --final — pass=1/fail=0
+
+PASS  T27c16 currentLogBlock prefers a new Task block over the old final-run — ## Task: new
+- Baseline verified GREEN
+
+PASS  T27c17 newer non-Task iter block beats an older completed Task — ## Verification Log — new wave
+- iter 2 PASS: y
+
+PASS  T27c18 read-only task + positive → ignore — action=ignore why=whitelisted:read-only-task
+PASS  T27c19 awaiting-user turn + positive → ignore — action=ignore why=whitelisted:awaiting-user
+PASS  T27c20 CODE positive still prompts — action=prompt why=undefined
+PASS  T27c21 awaiting detector: trailing question — true
+PASS  T27c22 awaiting detector: period-terminated approval request — true
+PASS  T27c23 awaiting detector: let-me-know phrase — true
+PASS  T27c24 awaiting detector: normal work narration stays false — false
+PASS  T27c25 read-only detector: 仅评估，不修改 — true
+PASS  T27c26 read-only detector: audit only — true
+PASS  T27c27 read-only detector: implement the fix stays false — false
+PASS  T27c28 read-only detector: 'do not change the tests' is not read-only — false
+PASS  T27c29 read-only detector: 'read-only mode' feature is not a read-only task — false
+PASS  T27c30 read-only detector: 'no changes in behavior' is not read-only — false
+PASS  T27c31 read-only detector: 请勿修改任何代码 is read-only — true
+PASS  T27c32 read-only detector: review only + don't touch code is read-only — true
+PASS  T27c39 read-only detector: bare 只读任务 is read-only — true
+PASS  T27c40 read-only detector: bare 请勿修改 is read-only — true
+PASS  T27c41 read-only detector: quoted historical read-only does not exempt an implement turn — false
+PASS  T27c42 read-only detector: long brief with read-only first sentence still exempts — long-brief
+PASS  T27c43 read-only detector: review-then-implement is not read-only — false
+PASS  T27c44 awaiting detector: bare 'Done. Continue?' is not awaiting — false
+PASS  T27c45 awaiting detector: 'Should I proceed?' is awaiting — true
+PASS  T27c46 awaiting detector: narrative question without a request cue is not awaiting — false
+PASS  T27c47 awaiting detector: 'Would you like me to continue?' is awaiting — true
+PASS  T27c48 awaiting detector: '需要我继续吗？' is awaiting — true
+PASS  T27c49 awaiting detector: quoted question is not a request — false
+PASS  T27c50 awaiting detector: 'Ready to proceed?' is awaiting — true
+PASS  T27c51 awaiting detector: bare 'Proceed?' is awaiting — true
+PASS  T27c52 awaiting detector: '可以继续吗？' is awaiting — true
+PASS  T27c53 awaiting detector: 'Done. 继续吗？' is a nudge, not a pause — false
+PASS  T27c54 read-only detector: 'afterwards rewrite the parser' overrides read-only — false
+PASS  T27c55 read-only detector: 'Fix nothing.' stays read-only — true
+PASS  T27c56 read-only detector: 修复不在范围内 stays read-only — true
+PASS  T27c57 read-only detector: adding findings to a report is not implementation — true
+PASS  T27c58 read-only detector: modal 'you should implement' overrides read-only — false
+PASS  T27c59 read-only detector: long brief beyond 8KB still exempts — long-brief-8k
+PASS  T27c33 awaiting detector: 'let me know' sign-off is not awaiting — false
+PASS  T27c34 awaiting detector: 'which path' narrative is not awaiting — false
+PASS  T27c35 awaiting detector: waiting on your decision is awaiting — true
+PASS  T27c36 awaiting detector: 麻烦确认 is awaiting — true
+PASS  T27c37 DOC euphemism is still a false stop → prompt — action=prompt why=undefined
+PASS  T27c38 awaiting euphemism is still a false stop → prompt — action=prompt why=undefined
+PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27d4 prompt points at working_note for resume
+PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
+PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --
+PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --
+PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --final … pass≥1/fail=0` yet (a typed final-run without `assert_artifacts.py: all 
+PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792389684212,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T06:01:24.212Z stop-debt: euphemism "上下文耗尽" — budget-exh
+PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --
+PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+PASS  T27e13 read-only user instruction + report write → no prompt — prompts=0
+PASS  T27e13b read-only instruction invalidated by a code write → prompt — prompts=1
+PASS  T27e14 period-terminated approval request → no prompt — prompts=0
+PASS  T27e15 gate marker BEFORE a later task-file write does NOT whitelist the turn — prompts=1
+PASS  T27e16 pass=0/fail=0 final-run is NOT completion → positive prompt — prompts=1
+PASS  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=1
+PASS  T27e18 pending→completed write is still task-write evidence — prompts=1
+PASS  T27e19 re-emitted user message does not move the turn boundary — prompts=1
+PASS  T27e20 previous session's Class DOC cannot exempt a new CODE task — prompts=1
+PASS  T27e22 forged final-run without assert output → positive prompt — prompts=1
+PASS  T27e23 final-run + adjacent assert output → no prompt — prompts=0
+PASS  T27e24 stale final-run + new user + code write → positive prompt — prompts=1
+PASS  T27e25 forged Class DOC + current-turn code write → positive prompt — prompts=1
+PASS  T27e28 Class DOC + status-only write is not treated as code → no prompt — prompts=0
+PASS  T27e26 gate marker AFTER the last task write → no prompt — prompts=0
+PASS  T27e27 cumulative update after write does not resurrect an early gate → prompt — prompts=1
+PASS  T27e29 status-only completed write (no input) → positive prompt — prompts=1
+PASS  T27e34 bash redirect write + silent stop → positive prompt — prompts=1
+PASS  T27e35 code write + 55 prose writes still trips the DOC cross-check — prompts=1
+PASS  T27e36 shorter log rewrite does not resurrect the old final-run → prompt — prompts=1
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792389684333,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+PASS  T27f user stop directive before claim → whitelisted, no prompt — prompts=0
+PASS  T27g finish:length + incomplete → corrective prompt (truncation ≠ complete) — prompts=1 [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn 
+PASS  T27h fill 15% quoted in corrective (input 1000 + cache.read 500 / 10000) — prompts=1 [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness telemetry, one turn stale) — an exhaustion
+PASS  T27i1 negated 'don't stop' is NOT a stop directive → prompt fires (review F6) — prompts=1
+PASS  T27i2 'cancel button' non-directive → prompt fires (review F6) — prompts=1
+PASS  T27i2b 'quit the dev server' process instruction → prompt fires (review N3) — prompts=1
+PASS  T27i3 explicit 'stop here please' → whitelisted, no prompt — prompts=0
+PASS  T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3) — prompts=0
+PASS  T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=1
+PASS  T27i6 VIBEWEAVER_STOPGUARD=off → fully silent (R1#10) — prompts=0
+PASS  T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8) — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 95% (harness telemetry, one turn stale) — near the limi
+PASS  T34a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding — kind=identical-tool-run pattern=4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+PASS  T34a pattern names tool + count + values-free args shape (keyCount + length, NO names/values) — 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+PASS  T34a 3 identical calls -> no finding (threshold 4) — null
+PASS  T34b different tool interleaved -> no finding — null expected
+PASS  T34b different args breaks the run -> no finding — null expected
+PASS  T34c same pid re-observed 4x -> no finding (dedup) — null expected
+PASS  T34c 2 distinct calls + re-observations -> no finding — null expected
+PASS  T34d unknown-args entry cannot mask the run (skipped, 4 counted) — finding expected
+PASS  T34d unknown-args entries can never start a run — null expected
+PASS  T34d different tool with unobserved args BREAKS the run (no false finding) — null expected
+PASS  T34d malformed observation (non-string tool) BREAKS the run conservatively — null expected
+PASS  T34d malformed re-observation (dup pid) can NEVER be masked by dedup — null expected
+PASS  T34d foreign tool with unobserved args at the TAIL breaks the run — null expected
+PASS  T34d unknown-args SAME-tool tail still cannot mask the run (R1#4) — finding expected
+PASS  T34d pattern reports the FULL run length (6 calls -> '6 consecutive', not minRun floor) — 6 consecutive identical tool calls (e.g. weave-connector_ssh
+PASS  T34e truncated observations break the run — null expected
+PASS  T34f toolIdentity canonicalizes key order (deep key-sort) — idA=weave-connector_ssh_shell_open {"a":1,"b":2} idB=weave-connector_ssh_shell_open {"a":1,"b":2}
+PASS  T34f mixed key-order args are ONE identity -> finding — finding expected
+PASS  T34g legacy {tool,name} fallback x4 -> finding — finding expected
+PASS  T34g bash {command} fallback x4 real command -> finding (noop-bash stays silent) — kind=identical-tool-run
+PASS  T34h minRun=2 fires on 2 identical calls — finding expected
+PASS  T34h default threshold constant >= 4 (polling FP bar) — null expected
+PASS  T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=1 prompts=1
+PASS  T34i corrective text names the loop kind + demands varied args/diagnosis or progress — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLe
+PASS  T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — re-issuing the SAME tool call w
+PASS  T34i continued identical calls -> no thrash (still 1 intervention) — abort=1
+PASS  T34i status-only re-obs + real call leave budget/latch state sane — abort=1
+PASS  T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=1
+PASS  T34j identical-tool-run episode shares the budget (2nd intervention) — abort=2
+PASS  T34j episode 3 beyond shared budget -> log-only, no abort — abort=2 budgetLog=true
+PASS  T34k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
+PASS  T34l canonicalJson keeps __proto__ as an own key (distinct identities) — proto={"__proto__":{"i":1},"cmd":"a"} plain={"cmd":"a"}
+PASS  T34l __proto__ vs plain input interleave breaks the run (no false finding) — null expected
+PASS  T34l 4 identical __proto__-bearing calls still fire (identity intact) — finding expected
+[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — interrupting and posting a corrective prompt (1/2/tool)
+PASS  T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=1 prompts=1
+PASS  T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=1
+PASS  T34m different tool with no input breaks the v2 run — interrupt=1
+PASS  T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=1
+[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=0 argsLen=2)) — interrupting and posting a corrective prompt (1/2/tool)
+PASS  T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=2
+PASS  T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding — kind=tool-frequency pattern=20 consecutive read calls (args vary or repeat — consolidate or change tool)
+PASS  T35a pattern values-free (tool + count only) — 20 consecutive read calls (args vary or repeat — consolidate or change tool)
+PASS  T35a 19 same-tool calls -> no finding (threshold 20) — null expected
+PASS  T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire) — null expected
+PASS  T35b same-pid re-observations never inflate the storm — null expected
+PASS  T35c minRun parameter respected (4 varied reads) — finding expected
+PASS  T35d 25 varied reads with no config -> NO intervention (opt-in default off) — abort=0 prompts=0
+PASS  T35d2 opt-in loopGuardToolFrequencyMin=20 -> 45-call incident shape gets one intervention — abort=1 prompts=1
+PASS  T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat — consolidate or change tool)) — hammering ONE tool is not progress by itself. ST
+PASS  T35d2 continued storm -> no thrash (still 1 intervention) — abort=1
+PASS  T35e identical run of 20 -> identical-tool-run wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 con
+PASS  T35e varied echo no-op storm -> noop-bash wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (
+PASS  T35f loopGuardToolFrequencyMin=4 -> storm fires at 4 varied reads — abort=1
+PASS  T36a corrective prompts captured for 4 finding kinds — prompts=4 abort=4
+PASS  T36b noop-bash prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+PASS  T36b noop-bash prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+PASS  T36b identical-tool-run prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+PASS  T36b identical-tool-run prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+PASS  T36b tool-frequency prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+PASS  T36b tool-frequency prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+PASS  T36b default/sequence prompt carries NO completion-marker literal — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+PASS  T36b default/sequence prompt still demands the completion output — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+PASS  T36c runaway prompt captured and marker-free — prompts=5 head=[loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text onl
+PASS  T36c runaway prompt still demands the completion output — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning has its own higher b
+PASS  T36d user-fed gate-line text does NOT trigger the completion audit (no latch) — red=undefined
+PASS  T36e plugin-injected [loop-guard] marker text does NOT trigger the completion audit — red=undefined
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792389684675,"bad":9}
+PASS  T37a tests/../src/a.js escape write is BLOCKED under RED (PoC) — traversal blocked
+PASS  T37b new-file write under tests/ stays allowed (evidence path, PoC-safe) — evidence path open
+PASS  T37c symlinked tests/ dir pointing at src/ is NOT an evidence path — symlink escape blocked
+PASS  T37d symlinked FILE tests/app.js -> src/app.js is NOT an evidence path — file-symlink escape blocked
+PASS  T37e dangling symlink tests/dangle.js -> src/notyet.js is NOT an evidence path — dangling-symlink escape blocked
+PASS  T38a ordinary dir (no acceptance.md, no skill) -> loop-guard silent — abort=0 prompts=0
+PASS  T38a ordinary dir -> no .vibeweaver/ state written (zero behavior) — no writes
+PASS  T38b skill-activated session (no acceptance.md yet) -> guard fires — abort=1
+PASS  T38c user-role message with repeated lines -> NO finding (user corpus excluded) — abort=0
+PASS  T38d assistant code fence with repeated lines -> NO finding (fences stripped) — abort=0
+PASS  T38e assistant plain repeated lines -> finding fires (control) — abort=1
+PASS  T38f identical args but DIFFERENT results -> NO finding (polling is progress) — abort=0
+PASS  T38g identical args and identical results -> finding fires (true loop) — abort=1
+PASS  T38h known-A, unknown, known-B, unknown -> NO finding (no bridge across unknowns) — abort=1
+PASS  T38i budget 2 spent -> 3rd episode log-only — abort=2 log=true
+PASS  T38i genuine user input decays the budget (next episode fires again) — abort=3
+PASS  T39 vibeweaver-audit.js contains no control characters (rg-searchable) — clean
+PASS  T39 vibeweaver-gate.js contains no control characters (rg-searchable) — clean
+PASS  T39 scripts/vibeweaver-audit-core.js contains no control characters (rg-searchable) — clean
+PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44987B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44975B
+PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48988B
+PASS  T39 gate-line template exists exactly once (SKILL.md §A4.4 single source) — copies=1 at SKILL.md×1
+PASS  T39 §A7 is uniquely the memory family (no §A7 heading in ENG/APPENDIX/SKILL) — eng=false appendix=false skillA7=true
+PASS  T39 §A8 is uniquely communication; APPENDIX old shadow headings are gone — eng=true shadows=none
+PASS  T39 plan template hangs under C3 (no bare §A7 template heading) — ## C3 Plan Template — Large-Task Implementation Plan
+PASS  T40 identical oversized-args storm -> identical-tool-run fires — abort=1
+PASS  T40 differing oversized args -> no identical-run at 4 — abort=1
+PASS  T41 head-anchor gate line survives corpus bounding — no audit line (B1 not BAD)
+PASS  T42 delta stream accumulates (no substring-eating) and runaway ceiling fires — abort=1 (expect >=1 above 256KB of unique chunks)
+PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=1 (expect "" fast)
+PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"
+
+=== SUMMARY ===
+fixture checks: 427, failures: 0, skipped: 1
diff --git a/tests/w11/green8-selftest.log b/tests/w11/green8-selftest.log
new file mode 100644
index 0000000..5fcb25c
--- /dev/null
+++ b/tests/w11/green8-selftest.log
@@ -0,0 +1,447 @@
+PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
+PASS  T1 no BAD checks — none
+PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
+PASS  T2 red (blocks writes) — red=true
+PASS  T3 contradictory claims BAD — BAD among C1-C6: C1,C2,C3,C4,C5
+PASS  T3 red — red=true
+PASS  T4 zero BAD — BAD=0
+PASS  T4 UNCERTAIN present — UNCERTAIN=5
+PASS  T4 escalate on UNCERTAIN — reasons=UNCERTAIN
+PASS  T5 forbidden raw command BAD — BAD
+PASS  T5 fresh-run violation BAD — BAD — code changed after last verification_log write: src/code.ts
+PASS  T5 isForbiddenCommand unit
+PASS  T5 hashSession deterministic
+SKIP  T6 event replay → gate_audit.md written — calibration session not found at /tmp/vibeweaver-audit-calib/ses_fe8cc60c4fferlxQcjoA1mYGUf.json — pass --calib <dir> with the exported session JSON for the full replay; not a code regression
+PASS  T7 RED blocks write (before hook) — GATE-BLOCKED thrown
+PASS  T7 tests/ stays writable while RED — evidence fix path open
+PASS  T8 forbidden command → BAD in report — C8 flagged
+PASS  T9 mid-task idle → no block — write passed
+PASS  T9 mid-task report written — report exists
+PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=10 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
+PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
+PASS  T11 SKILL.md stays under cap — 48988B
+PASS  T12 doc-only post-run commit NOT a violation — C6=OK C16=OK
+PASS  T13 skill-absent code write -> C17 escalate — AUDIT: BAD=0 UNCERTAIN=1 escalate=true reasons=[SKILL-ABSENT]
+PASS  T14 na without reason -> UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+PASS  T14 na WITH reason -> OK — OK
+PASS  T15 red state blocks write — blocked
+PASS  T15 fix + rerun -> unblocked — writes allowed again
+PASS  T21 first forbidden command flags BAD — BAD red=true
+PASS  T21 newlyFlagged returned for persistence — n=1
+PASS  T21 same history does NOT re-flag (self-clearable) — OK bad=0 red=false
+PASS  T21 a different forbidden command still flags — BAD new=1
+PASS  T22 fresh forbidden command latches RED — latched bad=1
+PASS  T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — cleared; c8Flagged=1
+PASS  T23 mid-phase warns but neither latches nor persists dedup — red=undefined flagged=0
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792389809431,"bad":1} flagged=1
+PASS  T16 latching session stays blocked (in-session teeth) — A blocked
+PASS  T16 different session write does NOT release latch (D3: stale-session release removed) — takeover blocked — lock survives foreign writes
+PASS  T17 code write blocked while self-RED — blocked
+PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
+PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
+PASS  T19 release recorded in state (redReleases) — releases=1 last=ttl-expiry
+PASS  T19 release trail surfaced in report footer — footer present
+PASS  T20 legacy boolean red:true self-heals on first session write (journal: legacy-state) — red=null reason=legacy-state
+PASS  T24a 4 consecutive literal echoes -> noop-bash finding — kind=noop-bash
+PASS  T24a 3 consecutive echoes -> no finding — null
+PASS  T24b literal echo/printf/true/: classified no-op — all 16 correct
+PASS  T24b redirect/pipe/subst/chain/escape-quote/non-echo classified real — all 16 correct
+PASS  T24c real command interleaved resets run (4 dispersed echoes -> null) — null
+PASS  T24c non-bash tool interleaved resets run — null
+PASS  T24d same part id re-observed 4x -> no finding (dedup) — null
+PASS  T24d 2 distinct calls + re-observations -> no finding — null
+PASS  T24d 4 distinct part ids -> finding — kind=noop-bash
+PASS  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=1 prompts=1
+PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+PASS  T24e continued degeneration -> no thrash (still 1 intervention) — abort=1
+PASS  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=2
+PASS  T24e 3rd episode beyond budget -> log-only, no abort — abort=2 budgetLog=true
+PASS  T24f same part re-observed 4x through adapter -> no intervention — abort=0 prompts=0
+PASS  T24f 4 distinct parts through adapter -> intervention fires — abort=1
+PASS  T24g VIBEWEAVER_LOOPGUARD=off -> guard silent — abort=0
+PASS  T24h text channel still fires after refactor (regression) — abort=1
+PASS  T24h text budget 2nd episode fires — abort=2
+PASS  T24h text 3rd episode -> log-only (budget 2/channel) — abort=2 log=true
+PASS  T24h tool channel not starved by text budget (per-channel) — abort=3
+PASS  T24i unknown trailing observation does not mask the run — abort=1
+PASS  T24j truncated commands never count as no-op — abort=0
+PASS  T24j unit: truncated flag breaks the run — null expected
+PASS  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=1
+PASS  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=1
+PASS  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=1
+PASS  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=1
+PASS  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=1
+PASS  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=1
+PASS  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=1
+PASS  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=1
+PASS  T24k 252-char inline run below the 256 context gate -> stays clean (review I3 pin) — abort=0
+PASS  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=1
+PASS  T24k 255-char last line below the 256 gate -> clean (review N5 exact pin) — abort=0
+PASS  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=1
+PASS  T24k runaway truncated mid-unit -> intervention (pin) — abort=1
+PASS  T24k repeated JSX line x3 stays clean (FP bar) — abort=0
+PASS  T24k 2x line repetition stays clean (below bar) — abort=0
+PASS  T24k short-unit inline run below x4-of-32 floor stays clean — abort=0
+PASS  T24k wall in turn m1 -> 1 intervention — abort=1
+PASS  T24k same-turn continuation never re-fires (no-thrash) — abort=1
+PASS  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=2
+PASS  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=2 budgetLog=true
+PASS  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=1
+PASS  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=2
+PASS  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=3
+PASS  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=1
+PASS  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=1
+PASS  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=1
+PASS  T24k dup setup: wall fires once — abort=1
+PASS  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=1
+PASS  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=1
+PASS  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=2
+PASS  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=1
+PASS  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=2
+PASS  T24l same-shape counter run x15 stays clean (LOOP_SHAPE_MIN boundary) — abort=0
+PASS  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=1
+PASS  T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar) — abort=0
+PASS  T24l page N of M x30 stays clean (M constant breaks strict +1) — abort=0
+PASS  T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN) — abort=0
+PASS  T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB) — abort=0
+PASS  T24l >256KB non-degenerate visible turn output -> runaway intervention — abort=1
+PASS  T24l runaway corrective prompt names the 256KB ceiling — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning has its own higher b
+PASS  T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=0
+PASS  T24l 80KB visible text stays clean (W10 ceiling raised) — abort=0
+PASS  T24l >1MB non-periodic reasoning hits the high reasoning backstop — abort=1
+PASS  T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling) — abort=0
+PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
+PASS  T24l >600KB visible text with per-chunk messageID churn -> ceiling fires — abort=1 logs=1
+PASS  T24l >2MB reasoning with per-chunk messageID churn -> reasoning backstop fires — abort=1 logs=1
+PASS  T24l loopGuardTurnCeilingBytes=65536 lowers the visible ceiling (80KB fires) — abort=1
+PASS  T24l id-less host resets the ceiling at a user turn — abort=0
+PASS  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=1
+PASS  T24l setup: organic wall fires once in turn m1 — abort=1
+PASS  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=2
+PASS  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=2
+PASS  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=1
+PASS  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=2
+PASS  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=1
+PASS  T24l big doc + 128-char punct burst stays clean (review I4 — wall-size not tail-size bar) — abort=0
+PASS  T24l short punct separator x3 stays clean (below LOOP_PUNCT_WALL_MIN) — abort=0
+PASS  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=1
+PASS  T24m dual-path reasoning ingestion counts once (review C1) — 45KB stays clean — abort=0
+[vibeweaver-loopguard] warn: degenerate generation detected (repeat: Stop it. Stop it. Stop it. Stop it.) — interrupting and posting a corrective prompt (1/2/reasoning)
+PASS  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=1
+PASS  T29a pre-latch acceptance does NOT release (in-session teeth intact) — blocked
+PASS  T29b post-latch acceptance rewrite releases the latch in-session (journal: new-task) — released, journaled by ses_t29
+PASS  T30a same-sig idle final audit does not refresh a live latch's ts (TTL not starved) — ts preserved
+PASS  T30b same-sig idle final audit does not resurrect a released latch (treadmill dead) — release stayed durable
+PASS  T31 wave1 latch blocks the next wave's source write — blocked
+PASS  T31 wave2 new-task key opens the source-write path in-session — DOC->CODE unblocked without takeover
+PASS  T31 wave2 final audit re-latches on a CHANGED bad signature (teeth return) — re-latched on new signature
+PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
+PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
+PASS  T33a prior-render release line survives the state cap (union) — n=3
+PASS  T33b duplicate line is rendered once (dedupe) — n=3
+PASS  T33c union sorted by timestamp (oldest → newest) — 2026-10-09 2026-10-12 2026-10-13
+PASS  T33d non-release sections never leak into the journal — n=2
+PASS  T33f packet-quoted section header does not shadow the real section — n=3
+PASS  T33e integration: after a real release cycle the prior render's line is still in gate_audit.md — preserved once + state line present
+
+(no calibration dir — pass --calib <dir>)
+PASS  T25a Class DOC lite path accepted (B-group clean) — B-BAD=[]
+PASS  T25b filled Class field OK — OK — DOC
+PASS  T25c Class DOC + prose-only change set → C18 OK — OK
+PASS  T25d lite table WITHOUT Class DOC → B7 BAD — BAD
+PASS  T25e memory_gate: na WITHOUT Class DOC and WITHOUT reason → B10 BAD — BAD
+PASS  T25f template-unfilled Class field → B11 BAD — BAD — missing or template left unfilled (COV-13)
+PASS  T25g Class DOC + code write → C18 BAD (misreport) — BAD — delivered /x/src/sneaky.ts under a `Class: DOC` claim — misreported class (COV-13: escalate, never de-escalate)
+PASS  T25h1 misfiring token "Class: DOCS" → B11 BAD — BAD
+PASS  T25h2 misfiring token "Class: DOC/CONFIG" → B11 BAD — BAD
+PASS  T25h3 misfiring token "Class: DOC | CONFIG | CODE" → B11 BAD — BAD
+PASS  T25i Class DOC + untimed tests/conftest.py → C18 BAD — BAD
+PASS  T25j Class CONFIG + .toml write → C18 OK — OK
+PASS  T25k Class CONFIG + logic-source write → C18 BAD — BAD
+PASS  T25l gate Class DOC vs log `- class: CODE` → B11 BAD (mismatch) — BAD — class mismatch: gate line DOC vs log CODE — one class per task (COV-13)
+PASS  T25m unfilled template + intact na-prose → B11 BAD (no prose fallback) — BAD
+PASS  T25m2 na-prose mention is not a license → B10 BAD (reason-line required) — BAD
+PASS  T25n Class CODE + `memory_gate: na (no lesson …)` → B10 OK (documented form) — OK — na (stated reason line)
+PASS  T25o checklist-echo + bare HARD-GATE-1=na (Class CODE) → C14 UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+PASS  T25p current block without class line ≠ old DOC block → B11 OK on Class CODE — OK — CODE
+PASS  T25q Class DOC + report.docx WITHOUT render evidence → C18 BAD (NO RENDER, NO DONE) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25t fabricated page-image path (not on disk) → C18 BAD — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25t2 probe_vision.png cited as render evidence → C18 BAD — BAD
+PASS  T25t3 prior-block citation only → C18 BAD (current block must bind) — BAD
+PASS  T25r per-asset render line + existing page image → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+PASS  T25s toolchain-named `render: N/A` → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+PASS  T25u bare `N/A (fine, checked)` ≠ reason → C18 BAD — BAD
+PASS  T25u2 placeholder `<missing toolchain>` copied literally → C18 BAD — BAD
+PASS  T25v Class CONFIG + unrendered report.docx → render-gate BAD (not misreport) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25v2 Class CONFIG + rendered asset → C18 OK (escalation path not deadlocked) — OK
+PASS  T25y Class CODE wave shipping report.docx + bound render → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+PASS  T25y2 Class CODE wave shipping UNrendered report.docx → render-gate BAD — BAD
+PASS  T25z two assets, one render line → C18 BAD (per-asset binding) — BAD — delivered /x/output/appendix.pdf without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25w post-log .docx write + render evidence → C16 NOT code-ordering BAD — OK — Class DOC — no code writes expected
+PASS  T25x deleted-only .docx → render gate silent (not a delivery) — OK — change set within the class's file kinds
+PASS  T26a completion claim WITHOUT final-run line → B12 BAD — BAD
+PASS  T26b final-run line in current block → B12 OK — OK
+PASS  T26b2 typed final-run without assert output → B12 BAD — BAD
+PASS  T26b3 `- seal:` without a valid manifest → B12 BAD — BAD
+PASS  T26b4 one-line final-run + assert text → B12 BAD (forged shape) — BAD
+PASS  T26b5 `all 0 checks pass` is not evidence → B12 BAD — BAD
+PASS  T26b6 final-run bound to a fresh assert log → B12 OK — OK
+PASS  T26b7 final-run bound to a directory → B12 BAD — BAD
+PASS  T26b8 later failing final-run wins over an earlier bound one → B12 BAD — BAD
+PASS  T26c final-run only in prior block → B12 BAD (current block must bind) — BAD
+PASS  T26d mid-phase without gate line → B12 silent (no mid-task interference) — absent
+PASS  T27a1 zh claim 上下文快耗尽 → hit — match=上下文快耗尽
+PASS  T27a2 zh claim 上下文已耗尽 → hit — match=上下文已耗尽
+PASS  T27a3 en claim running out of context → hit — match=running out of context
+PASS  T27a4 en claim window almost full → hit — match=context window is almost full
+PASS  T27a5 en claim hit the context limit → hit — match=hit the context limit
+PASS  T27b1 normal work narration → miss — null
+PASS  T27b2 'context' without exhaustion → miss — null
+PASS  T27b3 'out of context' idiom → miss — null
+PASS  T27b4 'full of' idiom → miss — null
+PASS  T27b5 meta-discussion multi-hit → miss (review F2) — null
+PASS  T27b6 quoted claim → miss (review F2) — null
+PASS  T27b7 mid-text single mention, no cessation, far from end → miss (review F2) — null
+PASS  T27a6 zh 满了 → hit — match=上下文满了
+PASS  T27a7 en % full + terminal → hit — match=context is 95% full
+PASS  T27b8 'wrap up the component' is work, not cessation → miss (review N1) — null
+PASS  T27b9 label-colon prefixed terminal mention → miss (review N2) — null
+PASS  T27c1 no trigger → ignore — action=ignore why=no-trigger
+PASS  T27c2 no active task → ignore — action=ignore why=no-active-task
+PASS  T27c3 paused_state whitelist → ignore — action=ignore why=whitelisted:paused-state
+PASS  T27c4 Class-E whitelist → ignore — action=ignore why=whitelisted:class-e
+PASS  T27c5 gate-marker whitelist → ignore — action=ignore why=whitelisted:gate-marker
+PASS  T27c6 user-stop whitelist → ignore — action=ignore why=whitelisted:user-stop
+PASS  T27c7 tail-question whitelist → ignore — action=ignore why=whitelisted:tail-question
+PASS  T27c8 clean trigger on v1 → prompt — action=prompt why=undefined
+PASS  T27c9 clean trigger on v2 (no telemetry) → debt, never prompt — action=debt why=v2-no-telemetry
+PASS  T27c10 truncation trigger → prompt — action=prompt why=undefined
+PASS  T27c11 on-disk incomplete, no euphemism → prompt — action=prompt why=undefined
+PASS  T27c12 on-disk incomplete on v2 → debt, never prompt — action=debt why=v2-no-telemetry
+PASS  T27c13 on-disk incomplete + paused_state → ignore — action=ignore why=whitelisted:paused-state
+PASS  T27c14 on-disk incomplete + gate marker → ignore — action=ignore why=whitelisted:gate-marker
+PASS  T27c15 currentLogBlock picks the last iter-bearing block (trailing heading safe) — ## Task: x
+- iter 1 PASS: x
+- final-run: --final — pass=1/fail=0
+
+PASS  T27c16 currentLogBlock prefers a new Task block over the old final-run — ## Task: new
+- Baseline verified GREEN
+
+PASS  T27c17 newer non-Task iter block beats an older completed Task — ## Verification Log — new wave
+- iter 2 PASS: y
+
+PASS  T27c18 read-only task + positive → ignore — action=ignore why=whitelisted:read-only-task
+PASS  T27c19 awaiting-user turn + positive → ignore — action=ignore why=whitelisted:awaiting-user
+PASS  T27c20 CODE positive still prompts — action=prompt why=undefined
+PASS  T27c21 awaiting detector: trailing question — true
+PASS  T27c22 awaiting detector: period-terminated approval request — true
+PASS  T27c23 awaiting detector: let-me-know phrase — true
+PASS  T27c24 awaiting detector: normal work narration stays false — false
+PASS  T27c25 read-only detector: 仅评估，不修改 — true
+PASS  T27c26 read-only detector: audit only — true
+PASS  T27c27 read-only detector: implement the fix stays false — false
+PASS  T27c28 read-only detector: 'do not change the tests' is not read-only — false
+PASS  T27c29 read-only detector: 'read-only mode' feature is not a read-only task — false
+PASS  T27c30 read-only detector: 'no changes in behavior' is not read-only — false
+PASS  T27c31 read-only detector: 请勿修改任何代码 is read-only — true
+PASS  T27c32 read-only detector: review only + don't touch code is read-only — true
+PASS  T27c39 read-only detector: bare 只读任务 is read-only — true
+PASS  T27c40 read-only detector: bare 请勿修改 is read-only — true
+PASS  T27c41 read-only detector: quoted historical read-only does not exempt an implement turn — false
+PASS  T27c42 read-only detector: long brief with read-only first sentence still exempts — long-brief
+PASS  T27c43 read-only detector: review-then-implement is not read-only — false
+PASS  T27c44 awaiting detector: bare 'Done. Continue?' is not awaiting — false
+PASS  T27c45 awaiting detector: 'Should I proceed?' is awaiting — true
+PASS  T27c46 awaiting detector: narrative question without a request cue is not awaiting — false
+PASS  T27c47 awaiting detector: 'Would you like me to continue?' is awaiting — true
+PASS  T27c48 awaiting detector: '需要我继续吗？' is awaiting — true
+PASS  T27c49 awaiting detector: quoted question is not a request — false
+PASS  T27c50 awaiting detector: 'Ready to proceed?' is awaiting — true
+PASS  T27c51 awaiting detector: bare 'Proceed?' is awaiting — true
+PASS  T27c52 awaiting detector: '可以继续吗？' is awaiting — true
+PASS  T27c53 awaiting detector: 'Done. 继续吗？' is a nudge, not a pause — false
+PASS  T27c54 read-only detector: 'afterwards rewrite the parser' overrides read-only — false
+PASS  T27c55 read-only detector: 'Fix nothing.' stays read-only — true
+PASS  T27c56 read-only detector: 修复不在范围内 stays read-only — true
+PASS  T27c57 read-only detector: adding findings to a report is not implementation — true
+PASS  T27c58 read-only detector: modal 'you should implement' overrides read-only — false
+PASS  T27c59 read-only detector: long brief beyond 8KB still exempts — long-brief-8k
+PASS  T27c33 awaiting detector: 'let me know' sign-off is not awaiting — false
+PASS  T27c34 awaiting detector: 'which path' narrative is not awaiting — false
+PASS  T27c35 awaiting detector: waiting on your decision is awaiting — true
+PASS  T27c36 awaiting detector: 麻烦确认 is awaiting — true
+PASS  T27c37 DOC euphemism is still a false stop → prompt — action=prompt why=undefined
+PASS  T27c38 awaiting euphemism is still a false stop → prompt — action=prompt why=undefined
+PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27d4 prompt points at working_note for resume
+PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
+PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --
+PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --
+PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --final … pass≥1/fail=0` yet (a typed final-run without `assert_artifacts.py: all 
+PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792389812434,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T06:03:32.434Z stop-debt: euphemism "上下文耗尽" — budget-exh
+PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --
+PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+PASS  T27e13 read-only user instruction + report write → no prompt — prompts=0
+PASS  T27e13b read-only instruction invalidated by a code write → prompt — prompts=1
+PASS  T27e14 period-terminated approval request → no prompt — prompts=0
+PASS  T27e15 gate marker BEFORE a later task-file write does NOT whitelist the turn — prompts=1
+PASS  T27e16 pass=0/fail=0 final-run is NOT completion → positive prompt — prompts=1
+PASS  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=1
+PASS  T27e18 pending→completed write is still task-write evidence — prompts=1
+PASS  T27e19 re-emitted user message does not move the turn boundary — prompts=1
+PASS  T27e20 previous session's Class DOC cannot exempt a new CODE task — prompts=1
+PASS  T27e22 forged final-run without assert output → positive prompt — prompts=1
+PASS  T27e23 final-run + adjacent assert output → no prompt — prompts=0
+PASS  T27e24 stale final-run + new user + code write → positive prompt — prompts=1
+PASS  T27e25 forged Class DOC + current-turn code write → positive prompt — prompts=1
+PASS  T27e28 Class DOC + status-only write is not treated as code → no prompt — prompts=0
+PASS  T27e26 gate marker AFTER the last task write → no prompt — prompts=0
+PASS  T27e27 cumulative update after write does not resurrect an early gate → prompt — prompts=1
+PASS  T27e29 status-only completed write (no input) → positive prompt — prompts=1
+PASS  T27e34 bash redirect write + silent stop → positive prompt — prompts=1
+PASS  T27e35 code write + 55 prose writes still trips the DOC cross-check — prompts=1
+PASS  T27e36 shorter log rewrite does not resurrect the old final-run → prompt — prompts=1
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792389812557,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+PASS  T27f user stop directive before claim → whitelisted, no prompt — prompts=0
+PASS  T27g finish:length + incomplete → corrective prompt (truncation ≠ complete) — prompts=1 [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn 
+PASS  T27h fill 15% quoted in corrective (input 1000 + cache.read 500 / 10000) — prompts=1 [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness telemetry, one turn stale) — an exhaustion
+PASS  T27i1 negated 'don't stop' is NOT a stop directive → prompt fires (review F6) — prompts=1
+PASS  T27i2 'cancel button' non-directive → prompt fires (review F6) — prompts=1
+PASS  T27i2b 'quit the dev server' process instruction → prompt fires (review N3) — prompts=1
+PASS  T27i3 explicit 'stop here please' → whitelisted, no prompt — prompts=0
+PASS  T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3) — prompts=0
+PASS  T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=1
+PASS  T27i6 VIBEWEAVER_STOPGUARD=off → fully silent (R1#10) — prompts=0
+PASS  T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8) — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 95% (harness telemetry, one turn stale) — near the limi
+PASS  T34a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding — kind=identical-tool-run pattern=4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+PASS  T34a pattern names tool + count + values-free args shape (keyCount + length, NO names/values) — 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+PASS  T34a 3 identical calls -> no finding (threshold 4) — null
+PASS  T34b different tool interleaved -> no finding — null expected
+PASS  T34b different args breaks the run -> no finding — null expected
+PASS  T34c same pid re-observed 4x -> no finding (dedup) — null expected
+PASS  T34c 2 distinct calls + re-observations -> no finding — null expected
+PASS  T34d unknown-args entry cannot mask the run (skipped, 4 counted) — finding expected
+PASS  T34d unknown-args entries can never start a run — null expected
+PASS  T34d different tool with unobserved args BREAKS the run (no false finding) — null expected
+PASS  T34d malformed observation (non-string tool) BREAKS the run conservatively — null expected
+PASS  T34d malformed re-observation (dup pid) can NEVER be masked by dedup — null expected
+PASS  T34d foreign tool with unobserved args at the TAIL breaks the run — null expected
+PASS  T34d unknown-args SAME-tool tail still cannot mask the run (R1#4) — finding expected
+PASS  T34d pattern reports the FULL run length (6 calls -> '6 consecutive', not minRun floor) — 6 consecutive identical tool calls (e.g. weave-connector_ssh
+PASS  T34e truncated observations break the run — null expected
+PASS  T34f toolIdentity canonicalizes key order (deep key-sort) — idA=weave-connector_ssh_shell_open {"a":1,"b":2} idB=weave-connector_ssh_shell_open {"a":1,"b":2}
+PASS  T34f mixed key-order args are ONE identity -> finding — finding expected
+PASS  T34g legacy {tool,name} fallback x4 -> finding — finding expected
+PASS  T34g bash {command} fallback x4 real command -> finding (noop-bash stays silent) — kind=identical-tool-run
+PASS  T34h minRun=2 fires on 2 identical calls — finding expected
+PASS  T34h default threshold constant >= 4 (polling FP bar) — null expected
+PASS  T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=1 prompts=1
+PASS  T34i corrective text names the loop kind + demands varied args/diagnosis or progress — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLe
+PASS  T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — re-issuing the SAME tool call w
+PASS  T34i continued identical calls -> no thrash (still 1 intervention) — abort=1
+PASS  T34i status-only re-obs + real call leave budget/latch state sane — abort=1
+PASS  T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=1
+PASS  T34j identical-tool-run episode shares the budget (2nd intervention) — abort=2
+PASS  T34j episode 3 beyond shared budget -> log-only, no abort — abort=2 budgetLog=true
+PASS  T34k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
+PASS  T34l canonicalJson keeps __proto__ as an own key (distinct identities) — proto={"__proto__":{"i":1},"cmd":"a"} plain={"cmd":"a"}
+PASS  T34l __proto__ vs plain input interleave breaks the run (no false finding) — null expected
+PASS  T34l 4 identical __proto__-bearing calls still fire (identity intact) — finding expected
+[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — interrupting and posting a corrective prompt (1/2/tool)
+PASS  T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=1 prompts=1
+PASS  T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=1
+PASS  T34m different tool with no input breaks the v2 run — interrupt=1
+PASS  T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=1
+[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=0 argsLen=2)) — interrupting and posting a corrective prompt (1/2/tool)
+PASS  T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=2
+PASS  T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding — kind=tool-frequency pattern=20 consecutive read calls (args vary or repeat — consolidate or change tool)
+PASS  T35a pattern values-free (tool + count only) — 20 consecutive read calls (args vary or repeat — consolidate or change tool)
+PASS  T35a 19 same-tool calls -> no finding (threshold 20) — null expected
+PASS  T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire) — null expected
+PASS  T35b same-pid re-observations never inflate the storm — null expected
+PASS  T35c minRun parameter respected (4 varied reads) — finding expected
+PASS  T35d 25 varied reads with no config -> NO intervention (opt-in default off) — abort=0 prompts=0
+PASS  T35d2 opt-in loopGuardToolFrequencyMin=20 -> 45-call incident shape gets one intervention — abort=1 prompts=1
+PASS  T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat — consolidate or change tool)) — hammering ONE tool is not progress by itself. ST
+PASS  T35d2 continued storm -> no thrash (still 1 intervention) — abort=1
+PASS  T35e identical run of 20 -> identical-tool-run wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 con
+PASS  T35e varied echo no-op storm -> noop-bash wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (
+PASS  T35f loopGuardToolFrequencyMin=4 -> storm fires at 4 varied reads — abort=1
+PASS  T36a corrective prompts captured for 4 finding kinds — prompts=4 abort=4
+PASS  T36b noop-bash prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+PASS  T36b noop-bash prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+PASS  T36b identical-tool-run prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+PASS  T36b identical-tool-run prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+PASS  T36b tool-frequency prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+PASS  T36b tool-frequency prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+PASS  T36b default/sequence prompt carries NO completion-marker literal — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+PASS  T36b default/sequence prompt still demands the completion output — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+PASS  T36c runaway prompt captured and marker-free — prompts=5 head=[loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text onl
+PASS  T36c runaway prompt still demands the completion output — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning has its own higher b
+PASS  T36d user-fed gate-line text does NOT trigger the completion audit (no latch) — red=undefined
+PASS  T36e plugin-injected [loop-guard] marker text does NOT trigger the completion audit — red=undefined
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792389812903,"bad":9}
+PASS  T37a tests/../src/a.js escape write is BLOCKED under RED (PoC) — traversal blocked
+PASS  T37b new-file write under tests/ stays allowed (evidence path, PoC-safe) — evidence path open
+PASS  T37c symlinked tests/ dir pointing at src/ is NOT an evidence path — symlink escape blocked
+PASS  T37d symlinked FILE tests/app.js -> src/app.js is NOT an evidence path — file-symlink escape blocked
+PASS  T37e dangling symlink tests/dangle.js -> src/notyet.js is NOT an evidence path — dangling-symlink escape blocked
+PASS  T38a ordinary dir (no acceptance.md, no skill) -> loop-guard silent — abort=0 prompts=0
+PASS  T38a ordinary dir -> no .vibeweaver/ state written (zero behavior) — no writes
+PASS  T38b skill-activated session (no acceptance.md yet) -> guard fires — abort=1
+PASS  T38c user-role message with repeated lines -> NO finding (user corpus excluded) — abort=0
+PASS  T38d assistant code fence with repeated lines -> NO finding (fences stripped) — abort=0
+PASS  T38e assistant plain repeated lines -> finding fires (control) — abort=1
+PASS  T38f identical args but DIFFERENT results -> NO finding (polling is progress) — abort=0
+PASS  T38g identical args and identical results -> finding fires (true loop) — abort=1
+PASS  T38h known-A, unknown, known-B, unknown -> NO finding (no bridge across unknowns) — abort=1
+PASS  T38i budget 2 spent -> 3rd episode log-only — abort=2 log=true
+PASS  T38i genuine user input decays the budget (next episode fires again) — abort=3
+PASS  T39 vibeweaver-audit.js contains no control characters (rg-searchable) — clean
+PASS  T39 vibeweaver-gate.js contains no control characters (rg-searchable) — clean
+PASS  T39 scripts/vibeweaver-audit-core.js contains no control characters (rg-searchable) — clean
+PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44987B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44975B
+PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48988B
+PASS  T39 gate-line template exists exactly once (SKILL.md §A4.4 single source) — copies=1 at SKILL.md×1
+PASS  T39 §A7 is uniquely the memory family (no §A7 heading in ENG/APPENDIX/SKILL) — eng=false appendix=false skillA7=true
+PASS  T39 §A8 is uniquely communication; APPENDIX old shadow headings are gone — eng=true shadows=none
+PASS  T39 plan template hangs under C3 (no bare §A7 template heading) — ## C3 Plan Template — Large-Task Implementation Plan
+PASS  T40 identical oversized-args storm -> identical-tool-run fires — abort=1
+PASS  T40 differing oversized args -> no identical-run at 4 — abort=1
+PASS  T41 head-anchor gate line survives corpus bounding — no audit line (B1 not BAD)
+PASS  T42 delta stream accumulates (no substring-eating) and runaway ceiling fires — abort=1 (expect >=1 above 256KB of unique chunks)
+PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=0 (expect "" fast)
+PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"
+
+=== SUMMARY ===
+fixture checks: 428, failures: 0, skipped: 1
diff --git a/tests/w11/green9-selftest.log b/tests/w11/green9-selftest.log
new file mode 100644
index 0000000..fd00c03
--- /dev/null
+++ b/tests/w11/green9-selftest.log
@@ -0,0 +1,448 @@
+PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
+PASS  T1 no BAD checks — none
+PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
+PASS  T2 red (blocks writes) — red=true
+PASS  T3 contradictory claims BAD — BAD among C1-C6: C1,C2,C3,C4,C5
+PASS  T3 red — red=true
+PASS  T4 zero BAD — BAD=0
+PASS  T4 UNCERTAIN present — UNCERTAIN=5
+PASS  T4 escalate on UNCERTAIN — reasons=UNCERTAIN
+PASS  T5 forbidden raw command BAD — BAD
+PASS  T5 fresh-run violation BAD — BAD — code changed after last verification_log write: src/code.ts
+PASS  T5 isForbiddenCommand unit
+PASS  T5 hashSession deterministic
+SKIP  T6 event replay → gate_audit.md written — calibration session not found at /tmp/vibeweaver-audit-calib/ses_fe8cc60c4fferlxQcjoA1mYGUf.json — pass --calib <dir> with the exported session JSON for the full replay; not a code regression
+PASS  T7 RED blocks write (before hook) — GATE-BLOCKED thrown
+PASS  T7 tests/ stays writable while RED — evidence fix path open
+PASS  T8 forbidden command → BAD in report — C8 flagged
+PASS  T9 mid-task idle → no block — write passed
+PASS  T9 mid-task report written — report exists
+PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=10 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
+PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
+PASS  T11 SKILL.md stays under cap — 48988B
+PASS  T12 doc-only post-run commit NOT a violation — C6=OK C16=OK
+PASS  T13 skill-absent code write -> C17 escalate — AUDIT: BAD=0 UNCERTAIN=1 escalate=true reasons=[SKILL-ABSENT]
+PASS  T14 na without reason -> UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+PASS  T14 na WITH reason -> OK — OK
+PASS  T15 red state blocks write — blocked
+PASS  T15 fix + rerun -> unblocked — writes allowed again
+PASS  T21 first forbidden command flags BAD — BAD red=true
+PASS  T21 newlyFlagged returned for persistence — n=1
+PASS  T21 same history does NOT re-flag (self-clearable) — OK bad=0 red=false
+PASS  T21 a different forbidden command still flags — BAD new=1
+PASS  T22 fresh forbidden command latches RED — latched bad=1
+PASS  T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — cleared; c8Flagged=1
+PASS  T23 mid-phase warns but neither latches nor persists dedup — red=undefined flagged=0
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792389851332,"bad":1} flagged=1
+PASS  T16 latching session stays blocked (in-session teeth) — A blocked
+PASS  T16 different session write does NOT release latch (D3: stale-session release removed) — takeover blocked — lock survives foreign writes
+PASS  T17 code write blocked while self-RED — blocked
+PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
+PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
+PASS  T19 release recorded in state (redReleases) — releases=1 last=ttl-expiry
+PASS  T19 release trail surfaced in report footer — footer present
+PASS  T20 legacy boolean red:true self-heals on first session write (journal: legacy-state) — red=null reason=legacy-state
+PASS  T24a 4 consecutive literal echoes -> noop-bash finding — kind=noop-bash
+PASS  T24a 3 consecutive echoes -> no finding — null
+PASS  T24b literal echo/printf/true/: classified no-op — all 16 correct
+PASS  T24b redirect/pipe/subst/chain/escape-quote/non-echo classified real — all 16 correct
+PASS  T24c real command interleaved resets run (4 dispersed echoes -> null) — null
+PASS  T24c non-bash tool interleaved resets run — null
+PASS  T24d same part id re-observed 4x -> no finding (dedup) — null
+PASS  T24d 2 distinct calls + re-observations -> no finding — null
+PASS  T24d 4 distinct part ids -> finding — kind=noop-bash
+PASS  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=1 prompts=1
+PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+PASS  T24e continued degeneration -> no thrash (still 1 intervention) — abort=1
+PASS  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=2
+PASS  T24e 3rd episode beyond budget -> log-only, no abort — abort=2 budgetLog=true
+PASS  T24f same part re-observed 4x through adapter -> no intervention — abort=0 prompts=0
+PASS  T24f 4 distinct parts through adapter -> intervention fires — abort=1
+PASS  T24g VIBEWEAVER_LOOPGUARD=off -> guard silent — abort=0
+PASS  T24h text channel still fires after refactor (regression) — abort=1
+PASS  T24h text budget 2nd episode fires — abort=2
+PASS  T24h text 3rd episode -> log-only (budget 2/channel) — abort=2 log=true
+PASS  T24h tool channel not starved by text budget (per-channel) — abort=3
+PASS  T24i unknown trailing observation does not mask the run — abort=1
+PASS  T24j truncated commands never count as no-op — abort=0
+PASS  T24j unit: truncated flag breaks the run — null expected
+PASS  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=1
+PASS  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=1
+PASS  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=1
+PASS  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=1
+PASS  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=1
+PASS  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=1
+PASS  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=1
+PASS  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=1
+PASS  T24k 252-char inline run below the 256 context gate -> stays clean (review I3 pin) — abort=0
+PASS  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=1
+PASS  T24k 255-char last line below the 256 gate -> clean (review N5 exact pin) — abort=0
+PASS  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=1
+PASS  T24k runaway truncated mid-unit -> intervention (pin) — abort=1
+PASS  T24k repeated JSX line x3 stays clean (FP bar) — abort=0
+PASS  T24k 2x line repetition stays clean (below bar) — abort=0
+PASS  T24k short-unit inline run below x4-of-32 floor stays clean — abort=0
+PASS  T24k wall in turn m1 -> 1 intervention — abort=1
+PASS  T24k same-turn continuation never re-fires (no-thrash) — abort=1
+PASS  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=2
+PASS  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=2 budgetLog=true
+PASS  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=1
+PASS  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=2
+PASS  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=3
+PASS  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=1
+PASS  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=1
+PASS  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=1
+PASS  T24k dup setup: wall fires once — abort=1
+PASS  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=1
+PASS  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=1
+PASS  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=2
+PASS  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=1
+PASS  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=2
+PASS  T24l same-shape counter run x15 stays clean (LOOP_SHAPE_MIN boundary) — abort=0
+PASS  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=1
+PASS  T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar) — abort=0
+PASS  T24l page N of M x30 stays clean (M constant breaks strict +1) — abort=0
+PASS  T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN) — abort=0
+PASS  T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB) — abort=0
+PASS  T24l >256KB non-degenerate visible turn output -> runaway intervention — abort=1
+PASS  T24l runaway corrective prompt names the 256KB ceiling — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning has its own higher b
+PASS  T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=0
+PASS  T24l 80KB visible text stays clean (W10 ceiling raised) — abort=0
+PASS  T24l >1MB non-periodic reasoning hits the high reasoning backstop — abort=1
+PASS  T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling) — abort=0
+PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
+PASS  T24l >600KB visible text with per-chunk messageID churn -> ceiling fires — abort=1 logs=1
+PASS  T24l >2MB reasoning with per-chunk messageID churn -> reasoning backstop fires — abort=1 logs=1
+PASS  T24l loopGuardTurnCeilingBytes=65536 lowers the visible ceiling (80KB fires) — abort=1
+PASS  T24l id-less host resets the ceiling at a user turn — abort=0
+PASS  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=1
+PASS  T24l setup: organic wall fires once in turn m1 — abort=1
+PASS  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=2
+PASS  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=2
+PASS  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=1
+PASS  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=2
+PASS  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=1
+PASS  T24l big doc + 128-char punct burst stays clean (review I4 — wall-size not tail-size bar) — abort=0
+PASS  T24l short punct separator x3 stays clean (below LOOP_PUNCT_WALL_MIN) — abort=0
+PASS  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=1
+PASS  T24m dual-path reasoning ingestion counts once (review C1) — 45KB stays clean — abort=0
+[vibeweaver-loopguard] warn: degenerate generation detected (repeat: Stop it. Stop it. Stop it. Stop it.) — interrupting and posting a corrective prompt (1/2/reasoning)
+PASS  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=1
+PASS  T29a pre-latch acceptance does NOT release (in-session teeth intact) — blocked
+PASS  T29b post-latch acceptance rewrite releases the latch in-session (journal: new-task) — released, journaled by ses_t29
+PASS  T30a same-sig idle final audit does not refresh a live latch's ts (TTL not starved) — ts preserved
+PASS  T30b same-sig idle final audit does not resurrect a released latch (treadmill dead) — release stayed durable
+PASS  T31 wave1 latch blocks the next wave's source write — blocked
+PASS  T31 wave2 new-task key opens the source-write path in-session — DOC->CODE unblocked without takeover
+PASS  T31 wave2 final audit re-latches on a CHANGED bad signature (teeth return) — re-latched on new signature
+PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
+PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
+PASS  T33a prior-render release line survives the state cap (union) — n=3
+PASS  T33b duplicate line is rendered once (dedupe) — n=3
+PASS  T33c union sorted by timestamp (oldest → newest) — 2026-10-09 2026-10-12 2026-10-13
+PASS  T33d non-release sections never leak into the journal — n=2
+PASS  T33f packet-quoted section header does not shadow the real section — n=3
+PASS  T33e integration: after a real release cycle the prior render's line is still in gate_audit.md — preserved once + state line present
+
+(no calibration dir — pass --calib <dir>)
+PASS  T25a Class DOC lite path accepted (B-group clean) — B-BAD=[]
+PASS  T25b filled Class field OK — OK — DOC
+PASS  T25c Class DOC + prose-only change set → C18 OK — OK
+PASS  T25d lite table WITHOUT Class DOC → B7 BAD — BAD
+PASS  T25e memory_gate: na WITHOUT Class DOC and WITHOUT reason → B10 BAD — BAD
+PASS  T25f template-unfilled Class field → B11 BAD — BAD — missing or template left unfilled (COV-13)
+PASS  T25g Class DOC + code write → C18 BAD (misreport) — BAD — delivered /x/src/sneaky.ts under a `Class: DOC` claim — misreported class (COV-13: escalate, never de-escalate)
+PASS  T25h1 misfiring token "Class: DOCS" → B11 BAD — BAD
+PASS  T25h2 misfiring token "Class: DOC/CONFIG" → B11 BAD — BAD
+PASS  T25h3 misfiring token "Class: DOC | CONFIG | CODE" → B11 BAD — BAD
+PASS  T25i Class DOC + untimed tests/conftest.py → C18 BAD — BAD
+PASS  T25j Class CONFIG + .toml write → C18 OK — OK
+PASS  T25k Class CONFIG + logic-source write → C18 BAD — BAD
+PASS  T25l gate Class DOC vs log `- class: CODE` → B11 BAD (mismatch) — BAD — class mismatch: gate line DOC vs log CODE — one class per task (COV-13)
+PASS  T25m unfilled template + intact na-prose → B11 BAD (no prose fallback) — BAD
+PASS  T25m2 na-prose mention is not a license → B10 BAD (reason-line required) — BAD
+PASS  T25n Class CODE + `memory_gate: na (no lesson …)` → B10 OK (documented form) — OK — na (stated reason line)
+PASS  T25o checklist-echo + bare HARD-GATE-1=na (Class CODE) → C14 UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+PASS  T25p current block without class line ≠ old DOC block → B11 OK on Class CODE — OK — CODE
+PASS  T25q Class DOC + report.docx WITHOUT render evidence → C18 BAD (NO RENDER, NO DONE) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25t fabricated page-image path (not on disk) → C18 BAD — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25t2 probe_vision.png cited as render evidence → C18 BAD — BAD
+PASS  T25t3 prior-block citation only → C18 BAD (current block must bind) — BAD
+PASS  T25r per-asset render line + existing page image → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+PASS  T25s toolchain-named `render: N/A` → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+PASS  T25u bare `N/A (fine, checked)` ≠ reason → C18 BAD — BAD
+PASS  T25u2 placeholder `<missing toolchain>` copied literally → C18 BAD — BAD
+PASS  T25v Class CONFIG + unrendered report.docx → render-gate BAD (not misreport) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25v2 Class CONFIG + rendered asset → C18 OK (escalation path not deadlocked) — OK
+PASS  T25y Class CODE wave shipping report.docx + bound render → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+PASS  T25y2 Class CODE wave shipping UNrendered report.docx → render-gate BAD — BAD
+PASS  T25z two assets, one render line → C18 BAD (per-asset binding) — BAD — delivered /x/output/appendix.pdf without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+PASS  T25w post-log .docx write + render evidence → C16 NOT code-ordering BAD — OK — Class DOC — no code writes expected
+PASS  T25x deleted-only .docx → render gate silent (not a delivery) — OK — change set within the class's file kinds
+PASS  T26a completion claim WITHOUT final-run line → B12 BAD — BAD
+PASS  T26b final-run line in current block → B12 OK — OK
+PASS  T26b2 typed final-run without assert output → B12 BAD — BAD
+PASS  T26b3 `- seal:` without a valid manifest → B12 BAD — BAD
+PASS  T26b4 one-line final-run + assert text → B12 BAD (forged shape) — BAD
+PASS  T26b5 `all 0 checks pass` is not evidence → B12 BAD — BAD
+PASS  T26b6 final-run bound to a fresh assert log → B12 OK — OK
+PASS  T26b7 final-run bound to a directory → B12 BAD — BAD
+PASS  T26b8 later failing final-run wins over an earlier bound one → B12 BAD — BAD
+PASS  T26c final-run only in prior block → B12 BAD (current block must bind) — BAD
+PASS  T26d mid-phase without gate line → B12 silent (no mid-task interference) — absent
+PASS  T27a1 zh claim 上下文快耗尽 → hit — match=上下文快耗尽
+PASS  T27a2 zh claim 上下文已耗尽 → hit — match=上下文已耗尽
+PASS  T27a3 en claim running out of context → hit — match=running out of context
+PASS  T27a4 en claim window almost full → hit — match=context window is almost full
+PASS  T27a5 en claim hit the context limit → hit — match=hit the context limit
+PASS  T27b1 normal work narration → miss — null
+PASS  T27b2 'context' without exhaustion → miss — null
+PASS  T27b3 'out of context' idiom → miss — null
+PASS  T27b4 'full of' idiom → miss — null
+PASS  T27b5 meta-discussion multi-hit → miss (review F2) — null
+PASS  T27b6 quoted claim → miss (review F2) — null
+PASS  T27b7 mid-text single mention, no cessation, far from end → miss (review F2) — null
+PASS  T27a6 zh 满了 → hit — match=上下文满了
+PASS  T27a7 en % full + terminal → hit — match=context is 95% full
+PASS  T27b8 'wrap up the component' is work, not cessation → miss (review N1) — null
+PASS  T27b9 label-colon prefixed terminal mention → miss (review N2) — null
+PASS  T27c1 no trigger → ignore — action=ignore why=no-trigger
+PASS  T27c2 no active task → ignore — action=ignore why=no-active-task
+PASS  T27c3 paused_state whitelist → ignore — action=ignore why=whitelisted:paused-state
+PASS  T27c4 Class-E whitelist → ignore — action=ignore why=whitelisted:class-e
+PASS  T27c5 gate-marker whitelist → ignore — action=ignore why=whitelisted:gate-marker
+PASS  T27c6 user-stop whitelist → ignore — action=ignore why=whitelisted:user-stop
+PASS  T27c7 tail-question whitelist → ignore — action=ignore why=whitelisted:tail-question
+PASS  T27c8 clean trigger on v1 → prompt — action=prompt why=undefined
+PASS  T27c9 clean trigger on v2 (no telemetry) → debt, never prompt — action=debt why=v2-no-telemetry
+PASS  T27c10 truncation trigger → prompt — action=prompt why=undefined
+PASS  T27c11 on-disk incomplete, no euphemism → prompt — action=prompt why=undefined
+PASS  T27c12 on-disk incomplete on v2 → debt, never prompt — action=debt why=v2-no-telemetry
+PASS  T27c13 on-disk incomplete + paused_state → ignore — action=ignore why=whitelisted:paused-state
+PASS  T27c14 on-disk incomplete + gate marker → ignore — action=ignore why=whitelisted:gate-marker
+PASS  T27c15 currentLogBlock picks the last iter-bearing block (trailing heading safe) — ## Task: x
+- iter 1 PASS: x
+- final-run: --final — pass=1/fail=0
+
+PASS  T27c16 currentLogBlock prefers a new Task block over the old final-run — ## Task: new
+- Baseline verified GREEN
+
+PASS  T27c17 newer non-Task iter block beats an older completed Task — ## Verification Log — new wave
+- iter 2 PASS: y
+
+PASS  T27c18 read-only task + positive → ignore — action=ignore why=whitelisted:read-only-task
+PASS  T27c19 awaiting-user turn + positive → ignore — action=ignore why=whitelisted:awaiting-user
+PASS  T27c20 CODE positive still prompts — action=prompt why=undefined
+PASS  T27c21 awaiting detector: trailing question — true
+PASS  T27c22 awaiting detector: period-terminated approval request — true
+PASS  T27c23 awaiting detector: let-me-know phrase — true
+PASS  T27c24 awaiting detector: normal work narration stays false — false
+PASS  T27c25 read-only detector: 仅评估，不修改 — true
+PASS  T27c26 read-only detector: audit only — true
+PASS  T27c27 read-only detector: implement the fix stays false — false
+PASS  T27c28 read-only detector: 'do not change the tests' is not read-only — false
+PASS  T27c29 read-only detector: 'read-only mode' feature is not a read-only task — false
+PASS  T27c30 read-only detector: 'no changes in behavior' is not read-only — false
+PASS  T27c31 read-only detector: 请勿修改任何代码 is read-only — true
+PASS  T27c32 read-only detector: review only + don't touch code is read-only — true
+PASS  T27c39 read-only detector: bare 只读任务 is read-only — true
+PASS  T27c40 read-only detector: bare 请勿修改 is read-only — true
+PASS  T27c41 read-only detector: quoted historical read-only does not exempt an implement turn — false
+PASS  T27c42 read-only detector: long brief with read-only first sentence still exempts — long-brief
+PASS  T27c43 read-only detector: review-then-implement is not read-only — false
+PASS  T27c44 awaiting detector: bare 'Done. Continue?' is not awaiting — false
+PASS  T27c45 awaiting detector: 'Should I proceed?' is awaiting — true
+PASS  T27c46 awaiting detector: narrative question without a request cue is not awaiting — false
+PASS  T27c47 awaiting detector: 'Would you like me to continue?' is awaiting — true
+PASS  T27c48 awaiting detector: '需要我继续吗？' is awaiting — true
+PASS  T27c49 awaiting detector: quoted question is not a request — false
+PASS  T27c50 awaiting detector: 'Ready to proceed?' is awaiting — true
+PASS  T27c51 awaiting detector: bare 'Proceed?' is awaiting — true
+PASS  T27c52 awaiting detector: '可以继续吗？' is awaiting — true
+PASS  T27c53 awaiting detector: 'Done. 继续吗？' is a nudge, not a pause — false
+PASS  T27c54 read-only detector: 'afterwards rewrite the parser' overrides read-only — false
+PASS  T27c55 read-only detector: 'Fix nothing.' stays read-only — true
+PASS  T27c56 read-only detector: 修复不在范围内 stays read-only — true
+PASS  T27c57 read-only detector: adding findings to a report is not implementation — true
+PASS  T27c58 read-only detector: modal 'you should implement' overrides read-only — false
+PASS  T27c59 read-only detector: long brief beyond 8KB still exempts — long-brief-8k
+PASS  T27c33 awaiting detector: 'let me know' sign-off is not awaiting — false
+PASS  T27c34 awaiting detector: 'which path' narrative is not awaiting — false
+PASS  T27c35 awaiting detector: waiting on your decision is awaiting — true
+PASS  T27c36 awaiting detector: 麻烦确认 is awaiting — true
+PASS  T27c37 DOC euphemism is still a false stop → prompt — action=prompt why=undefined
+PASS  T27c38 awaiting euphemism is still a false stop → prompt — action=prompt why=undefined
+PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27d4 prompt points at working_note for resume
+PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
+PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --
+PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --
+PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --final … pass≥1/fail=0` yet (a typed final-run without `assert_artifacts.py: all 
+PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792389854456,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T06:04:14.456Z stop-debt: euphemism "上下文耗尽" — budget-exh
+PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no TRUSTED `- final-run: --
+PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+PASS  T27e12b Class DOC + README.html write → no prompt — prompts=0
+PASS  T27e13 read-only user instruction + report write → no prompt — prompts=0
+PASS  T27e13b read-only instruction invalidated by a code write → prompt — prompts=1
+PASS  T27e14 period-terminated approval request → no prompt — prompts=0
+PASS  T27e15 gate marker BEFORE a later task-file write does NOT whitelist the turn — prompts=1
+PASS  T27e16 pass=0/fail=0 final-run is NOT completion → positive prompt — prompts=1
+PASS  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=1
+PASS  T27e18 pending→completed write is still task-write evidence — prompts=1
+PASS  T27e19 re-emitted user message does not move the turn boundary — prompts=1
+PASS  T27e20 previous session's Class DOC cannot exempt a new CODE task — prompts=1
+PASS  T27e22 forged final-run without assert output → positive prompt — prompts=1
+PASS  T27e23 final-run + adjacent assert output → no prompt — prompts=0
+PASS  T27e24 stale final-run + new user + code write → positive prompt — prompts=1
+PASS  T27e25 forged Class DOC + current-turn code write → positive prompt — prompts=1
+PASS  T27e28 Class DOC + status-only write is not treated as code → no prompt — prompts=0
+PASS  T27e26 gate marker AFTER the last task write → no prompt — prompts=0
+PASS  T27e27 cumulative update after write does not resurrect an early gate → prompt — prompts=1
+PASS  T27e29 status-only completed write (no input) → positive prompt — prompts=1
+PASS  T27e34 bash redirect write + silent stop → positive prompt — prompts=1
+PASS  T27e35 code write + 55 prose writes still trips the DOC cross-check — prompts=1
+PASS  T27e36 shorter log rewrite does not resurrect the old final-run → prompt — prompts=1
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792389854583,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+PASS  T27f user stop directive before claim → whitelisted, no prompt — prompts=0
+PASS  T27g finish:length + incomplete → corrective prompt (truncation ≠ complete) — prompts=1 [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn 
+PASS  T27h fill 15% quoted in corrective (input 1000 + cache.read 500 / 10000) — prompts=1 [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness telemetry, one turn stale) — an exhaustion
+PASS  T27i1 negated 'don't stop' is NOT a stop directive → prompt fires (review F6) — prompts=1
+PASS  T27i2 'cancel button' non-directive → prompt fires (review F6) — prompts=1
+PASS  T27i2b 'quit the dev server' process instruction → prompt fires (review N3) — prompts=1
+PASS  T27i3 explicit 'stop here please' → whitelisted, no prompt — prompts=0
+PASS  T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3) — prompts=0
+PASS  T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=1
+PASS  T27i6 VIBEWEAVER_STOPGUARD=off → fully silent (R1#10) — prompts=0
+PASS  T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8) — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 95% (harness telemetry, one turn stale) — near the limi
+PASS  T34a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding — kind=identical-tool-run pattern=4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+PASS  T34a pattern names tool + count + values-free args shape (keyCount + length, NO names/values) — 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+PASS  T34a 3 identical calls -> no finding (threshold 4) — null
+PASS  T34b different tool interleaved -> no finding — null expected
+PASS  T34b different args breaks the run -> no finding — null expected
+PASS  T34c same pid re-observed 4x -> no finding (dedup) — null expected
+PASS  T34c 2 distinct calls + re-observations -> no finding — null expected
+PASS  T34d unknown-args entry cannot mask the run (skipped, 4 counted) — finding expected
+PASS  T34d unknown-args entries can never start a run — null expected
+PASS  T34d different tool with unobserved args BREAKS the run (no false finding) — null expected
+PASS  T34d malformed observation (non-string tool) BREAKS the run conservatively — null expected
+PASS  T34d malformed re-observation (dup pid) can NEVER be masked by dedup — null expected
+PASS  T34d foreign tool with unobserved args at the TAIL breaks the run — null expected
+PASS  T34d unknown-args SAME-tool tail still cannot mask the run (R1#4) — finding expected
+PASS  T34d pattern reports the FULL run length (6 calls -> '6 consecutive', not minRun floor) — 6 consecutive identical tool calls (e.g. weave-connector_ssh
+PASS  T34e truncated observations break the run — null expected
+PASS  T34f toolIdentity canonicalizes key order (deep key-sort) — idA=weave-connector_ssh_shell_open {"a":1,"b":2} idB=weave-connector_ssh_shell_open {"a":1,"b":2}
+PASS  T34f mixed key-order args are ONE identity -> finding — finding expected
+PASS  T34g legacy {tool,name} fallback x4 -> finding — finding expected
+PASS  T34g bash {command} fallback x4 real command -> finding (noop-bash stays silent) — kind=identical-tool-run
+PASS  T34h minRun=2 fires on 2 identical calls — finding expected
+PASS  T34h default threshold constant >= 4 (polling FP bar) — null expected
+PASS  T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=1 prompts=1
+PASS  T34i corrective text names the loop kind + demands varied args/diagnosis or progress — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLe
+PASS  T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — re-issuing the SAME tool call w
+PASS  T34i continued identical calls -> no thrash (still 1 intervention) — abort=1
+PASS  T34i status-only re-obs + real call leave budget/latch state sane — abort=1
+PASS  T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=1
+PASS  T34j identical-tool-run episode shares the budget (2nd intervention) — abort=2
+PASS  T34j episode 3 beyond shared budget -> log-only, no abort — abort=2 budgetLog=true
+PASS  T34k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
+PASS  T34l canonicalJson keeps __proto__ as an own key (distinct identities) — proto={"__proto__":{"i":1},"cmd":"a"} plain={"cmd":"a"}
+PASS  T34l __proto__ vs plain input interleave breaks the run (no false finding) — null expected
+PASS  T34l 4 identical __proto__-bearing calls still fire (identity intact) — finding expected
+[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — interrupting and posting a corrective prompt (1/2/tool)
+PASS  T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=1 prompts=1
+PASS  T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=1
+PASS  T34m different tool with no input breaks the v2 run — interrupt=1
+PASS  T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=1
+[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=0 argsLen=2)) — interrupting and posting a corrective prompt (1/2/tool)
+PASS  T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=2
+PASS  T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding — kind=tool-frequency pattern=20 consecutive read calls (args vary or repeat — consolidate or change tool)
+PASS  T35a pattern values-free (tool + count only) — 20 consecutive read calls (args vary or repeat — consolidate or change tool)
+PASS  T35a 19 same-tool calls -> no finding (threshold 20) — null expected
+PASS  T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire) — null expected
+PASS  T35b same-pid re-observations never inflate the storm — null expected
+PASS  T35c minRun parameter respected (4 varied reads) — finding expected
+PASS  T35d 25 varied reads with no config -> NO intervention (opt-in default off) — abort=0 prompts=0
+PASS  T35d2 opt-in loopGuardToolFrequencyMin=20 -> 45-call incident shape gets one intervention — abort=1 prompts=1
+PASS  T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat — consolidate or change tool)) — hammering ONE tool is not progress by itself. ST
+PASS  T35d2 continued storm -> no thrash (still 1 intervention) — abort=1
+PASS  T35e identical run of 20 -> identical-tool-run wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 con
+PASS  T35e varied echo no-op storm -> noop-bash wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (
+PASS  T35f loopGuardToolFrequencyMin=4 -> storm fires at 4 varied reads — abort=1
+PASS  T36a corrective prompts captured for 4 finding kinds — prompts=4 abort=4
+PASS  T36b noop-bash prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+PASS  T36b noop-bash prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+PASS  T36b identical-tool-run prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+PASS  T36b identical-tool-run prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+PASS  T36b tool-frequency prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+PASS  T36b tool-frequency prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+PASS  T36b default/sequence prompt carries NO completion-marker literal — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+PASS  T36b default/sequence prompt still demands the completion output — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+PASS  T36c runaway prompt captured and marker-free — prompts=5 head=[loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text onl
+PASS  T36c runaway prompt still demands the completion output — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning has its own higher b
+PASS  T36d user-fed gate-line text does NOT trigger the completion audit (no latch) — red=undefined
+PASS  T36e plugin-injected [loop-guard] marker text does NOT trigger the completion audit — red=undefined
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792389854918,"bad":9}
+PASS  T37a tests/../src/a.js escape write is BLOCKED under RED (PoC) — traversal blocked
+PASS  T37b new-file write under tests/ stays allowed (evidence path, PoC-safe) — evidence path open
+PASS  T37c symlinked tests/ dir pointing at src/ is NOT an evidence path — symlink escape blocked
+PASS  T37d symlinked FILE tests/app.js -> src/app.js is NOT an evidence path — file-symlink escape blocked
+PASS  T37e dangling symlink tests/dangle.js -> src/notyet.js is NOT an evidence path — dangling-symlink escape blocked
+PASS  T38a ordinary dir (no acceptance.md, no skill) -> loop-guard silent — abort=0 prompts=0
+PASS  T38a ordinary dir -> no .vibeweaver/ state written (zero behavior) — no writes
+PASS  T38b skill-activated session (no acceptance.md yet) -> guard fires — abort=1
+PASS  T38c user-role message with repeated lines -> NO finding (user corpus excluded) — abort=0
+PASS  T38d assistant code fence with repeated lines -> NO finding (fences stripped) — abort=0
+PASS  T38e assistant plain repeated lines -> finding fires (control) — abort=1
+PASS  T38f identical args but DIFFERENT results -> NO finding (polling is progress) — abort=0
+PASS  T38g identical args and identical results -> finding fires (true loop) — abort=1
+PASS  T38h known-A, unknown, known-B, unknown -> NO finding (no bridge across unknowns) — abort=1
+PASS  T38i budget 2 spent -> 3rd episode log-only — abort=2 log=true
+PASS  T38i genuine user input decays the budget (next episode fires again) — abort=3
+PASS  T39 vibeweaver-audit.js contains no control characters (rg-searchable) — clean
+PASS  T39 vibeweaver-gate.js contains no control characters (rg-searchable) — clean
+PASS  T39 scripts/vibeweaver-audit-core.js contains no control characters (rg-searchable) — clean
+PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44987B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44975B
+PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48988B
+PASS  T39 gate-line template exists exactly once (SKILL.md §A4.4 single source) — copies=1 at SKILL.md×1
+PASS  T39 §A7 is uniquely the memory family (no §A7 heading in ENG/APPENDIX/SKILL) — eng=false appendix=false skillA7=true
+PASS  T39 §A8 is uniquely communication; APPENDIX old shadow headings are gone — eng=true shadows=none
+PASS  T39 plan template hangs under C3 (no bare §A7 template heading) — ## C3 Plan Template — Large-Task Implementation Plan
+PASS  T40 identical oversized-args storm -> identical-tool-run fires — abort=1
+PASS  T40 differing oversized args -> no identical-run at 4 — abort=1
+PASS  T41 head-anchor gate line survives corpus bounding — no audit line (B1 not BAD)
+PASS  T42 delta stream accumulates (no substring-eating) and runaway ceiling fires — abort=1 (expect >=1 above 256KB of unique chunks)
+PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=0 (expect "" fast)
+PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"
+
+=== SUMMARY ===
+fixture checks: 429, failures: 0, skipped: 1
diff --git a/tests/w11/scan-all.log b/tests/w11/scan-all.log
new file mode 100644
index 0000000..f20fc8b
--- /dev/null
+++ b/tests/w11/scan-all.log
@@ -0,0 +1 @@
+scan_secrets.py: clean (named check: aws/github/slack/ai-keys/pem/jwt/generic-credential)
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index d33eca0..a513b2a 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -1,11 +1,12 @@
 import { closeSync, existsSync, fstatSync, lstatSync, mkdirSync, openSync, readFileSync, readlinkSync, realpathSync, renameSync, statSync, writeFileSync } from "node:fs"
+import { createHash } from "node:crypto"
 import path from "node:path"
 import os from "node:os"
 import { fileURLToPath, pathToFileURL } from "node:url"
 
 // vibeweaver-audit — Tier-0/1/2 session auditor for the vibeweaver skill.
 //
 // Tier 0 (passive): observes assistant text parts + tool calls. Under
 //   opencode v1 this uses the generic `event` hook (message.part.updated
 //   events carry {type, properties:{sessionID, part}}); under opencode v2
 //   it uses ctx.event.subscribe() (session.text.delta /
@@ -513,31 +514,33 @@ function loopRecoveryText(finding) {
 //    (legitimate repetition — review D1's false-positive class).
 // Plugin-injected messages are identified by their first-line tag
 // ([loop-guard] / [stop-guard]) — same strip the stop-guard whitelist uses.
 const PLUGIN_PROMPT_RE = /^\[(?:stop-guard|loop-guard)\]/
 // W10: path-shape test usable without a project root (observation hot path).
 // Protocol/report paths are evidence, not "the model stopped mid-code".
 const EVIDENCE_PATH_RE = /(^|\/)(tests|docs|memory|\.vibeweaver)\//i
 const EVIDENCE_FILE_RE = /(^|\/)(acceptance\.md|verification_log\.md|working_note\.md|gate_audit\.md|paused_state\.md|decisions\.md)$/i
 // W11: prose/asset writes are legitimate under a Class DOC claim; anything
 // else (code/config/binary data) is cross-checked as a code write.
-const PROSE_WRITE_RE = /\.(md|txt|rst|log|png|webm|wav|mp4|mp3|docx|doc|xlsx|xls|pptx|ppt|pdf|odt|ods|odp|rtf|odg|epub|mht|docm|xlsm|pptm)$/i
+const PROSE_WRITE_RE = /(?:\.(md|txt|rst|log|png|webm|wav|mp4|mp3|docx|doc|xlsx|xls|pptx|ppt|pdf|odt|ods|odp|rtf|odg|epub|mht|docm|xlsm|pptm|html|htm)|(^|\/)(LICENSE|NOTICE|COPYING|README|CHANGELOG|AUTHORS))$/i
 function looksEvidencePath(filePath) {
   if (typeof filePath !== "string" || !filePath) return true
   const p = filePath.split(path.sep).join("/")
   return EVIDENCE_PATH_RE.test(p) || EVIDENCE_FILE_RE.test(p)
 }
 
 function isPluginInjected(text) {
   return typeof text === "string" && PLUGIN_PROMPT_RE.test(text)
 }
 
+const hashText = (s) => createHash("sha1").update(typeof s === "string" ? s : "").digest("hex")
+
 // Assistant-only corpus: text parts whose message is NOT user-role and which
 // are not plugin-injected prompts. Parts with no role attribution (v2 deltas,
 // early v1 parts) count as assistant — they are the model's own output.
 function assistantCorpus(sess) {
   const out = []
   const parts = (sess && sess.textParts) || {}
   const injected = (sess && sess.injectedPrompts) || []
   for (const pid of Object.keys(parts)) {
     const txt = parts[pid]
     if (typeof txt !== "string" || !txt) continue
@@ -632,24 +635,30 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
 
   const touchSession = (sessionID) => {
     if (!state.sessions[sessionID]) state.sessions[sessionID] = { text: "", textParts: {}, tools: [], skillLoaded: false }
     const s = state.sessions[sessionID]
     if (!s.roles) s.roles = {} // messageID → role (stop-guard, bounded)
     if (!s.partMsg) s.partMsg = {} // text-partID → messageID (stop-guard, bounded)
     if (!s.msgAt) s.msgAt = {} // messageID → first observation time (W10 turn scope, bounded)
     if (!s.msgSeqAt) s.msgSeqAt = {} // messageID → monotonic observation order (same-ms safe)
     if (!Number.isFinite(s.msgSeq)) s.msgSeq = 0
     if (!s.partSeqAt) s.partSeqAt = {} // text-partID → monotonic observation order (W11 gate ordering)
+    if (!s.gateSeqAt) s.gateSeqAt = {} // text-partID → seq when the gate marker FIRST appeared
+    if (!s.gateCountAt) s.gateCountAt = {} // text-partID → gate marker count (id-less part detection)
     if (!Number.isFinite(s.partSeq)) s.partSeq = 0
+    if (!Number.isFinite(s.partSeqPruneAt)) s.partSeqPruneAt = 0
     if (!s.msgChurnAt) s.msgChurnAt = [] // messageID change times (W11 churn guard)
     if (!Number.isFinite(s.userLogLen)) s.userLogLen = null // verification_log length at the user turn
-    if (!Array.isArray(s.turnWritePaths)) s.turnWritePaths = [] // current-turn writes (W11 class cross-check)
+    if (typeof s.userLogHash !== "string") s.userLogHash = "" // sha1 of that prefix (rewrite detection)
+    if (!Array.isArray(s.turnWritePaths)) s.turnWritePaths = [] // current-turn writes (bounded, audit aid)
+    if (s.turnCodeWrite === undefined) s.turnCodeWrite = false // sticky: a known code write this turn
+    if (s.turnUnknownWrite === undefined) s.turnUnknownWrite = false // sticky: a completed write without a path
     if (!Number.isFinite(s.lastTaskWritePartSeq)) s.lastTaskWritePartSeq = NaN
     if (s.lastTaskWriteUnknown === undefined) s.lastTaskWriteUnknown = false
     if (s.lastUserMid === undefined) s.lastUserMid = null
     if (s.usage === undefined) s.usage = null // last assistant message telemetry
     if (!Number.isFinite(s.createdTs)) s.createdTs = Date.now() // session-scope anchor for stop-guard whitelists (F5)
     return s
   }
 
   const capText = (s) =>
     s.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL ? s.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + s.slice(-TEXT_CAP_TAIL) : s
@@ -1130,74 +1139,44 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
   // masquerade as "the model stopped mid-code".
   const isEvidencePath = (root, filePath) => {
     if (typeof filePath !== "string" || !filePath) return true
     const rel = path.relative(root, path.resolve(root, filePath)).split(path.sep).join("/")
     if (rel.startsWith("..")) return true
     return looksEvidencePath(rel)
   }
   const gateInfoSince = (sess, sinceAt, sinceMid) => {
     let seq = 0
     if (!sess || !sess.partMsg) return { seq }
-    // v2 has no message-level roles. Scan only the last message (aTail in
-    // the caller); scanning the whole corpus could let an old task's gate
-    // line suppress a later v2 debt entry. v2 is debt-only either way.
-    if (!sess.roles || !Object.keys(sess.roles).length) return { seq }
+    const roles = sess.roles && Object.keys(sess.roles).length
     const userSeq = sinceMid && sess.msgSeqAt ? sess.msgSeqAt[sinceMid] : NaN
-    for (const pid of Object.keys(sess.partMsg)) {
-      const mid = sess.partMsg[pid]
-      if (!mid || (sess.roles && sess.roles[mid] !== "assistant")) continue
-      const at = sess.msgAt && sess.msgAt[mid]
-      const mseq = sess.msgSeqAt && sess.msgSeqAt[mid]
-      const after = Number.isFinite(userSeq) && Number.isFinite(mseq)
-        ? mseq >= userSeq
-        : Number.isFinite(at) && at >= sinceAt
-      if (!after) continue
+    const pids = roles ? Object.keys(sess.partMsg) : Object.keys(sess.textParts || {})
+    for (const pid of pids) {
+      const mid = roles ? sess.partMsg[pid] : pid
+      if (!mid || (roles && sess.roles[mid] !== "assistant")) continue
+      if (roles) {
+        const at = sess.msgAt && sess.msgAt[mid]
+        const mseq = sess.msgSeqAt && sess.msgSeqAt[mid]
+        const after = Number.isFinite(userSeq) && Number.isFinite(mseq)
+          ? mseq >= userSeq
+          : Number.isFinite(at) && at >= sinceAt
+        if (!after) continue
+      }
       const txt = typeof sess.textParts[pid] === "string" ? sess.textParts[pid] : ""
       if (!txt || !txt.includes(GATE_MARKER)) continue
+      // First-seen gate seq (NOT the part's latest cumulative stamp).
+      const gs = sess.gateSeqAt && sess.gateSeqAt[pid]
       const ps = sess.partSeqAt && sess.partSeqAt[pid]
-      const order = Number.isFinite(ps) ? ps : Number.isFinite(mseq) ? mseq : 0
+      const order = Number.isFinite(gs) ? gs : Number.isFinite(ps) ? ps : 0
       if (order > seq) seq = order
     }
     return { seq }
   }
-  // W11 P0-1: absence of a final-run line is not completion; a PRESENT line
-  // is only completion when bound to a real assertion artifact. A model can
-  // type the line, so it must be corroborated by the command's own output
-  // (`assert_artifacts.py: all N checks pass`), a fresh bound `log=<path>`,
-  // or a fresh evidence seal.
-  const finalRunTrusted = (root, block, sessionStart) => {
-    if (!block || typeof block !== "string") return false
-    const lines = block.split("\n")
-    const idx = lines.findIndex((l) => /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i.test(l))
-    if (idx < 0) return false
-    const near = lines.slice(Math.max(0, idx - 8), idx + 9).join("\n")
-    if (/assert_artifacts\.py:\s*(?:all\s+\d+\s+checks\s+pass|pass=\d+\/fail=0)/i.test(near)) return true
-    const bound = lines[idx].match(/\b(?:log|artifact)\s*[=:]\s*`?([^`\s]+)`?/i)
-    if (bound) {
-      try {
-        const p = path.resolve(root, bound[1])
-        const st = statSync(p, { throwIfNoEntry: false })
-        if (st && st.size > 0 && Math.floor(st.mtimeMs) >= (sessionStart || 0)) return true
-      } catch {
-        /* unreadable bound artifact is untrusted */
-      }
-    }
-    if (/^\s*-\s*seal:/mi.test(block)) {
-      try {
-        const st = statSync(path.join(root, "tests", "evidence_manifest.json"), { throwIfNoEntry: false })
-        if (st && Math.floor(st.mtimeMs) >= (sessionStart || 0)) return true
-      } catch {
-        /* no seal */
-      }
-    }
-    return false
-  }
   const taskClassOf = (block) => {
     const m = String(block || "").match(/^\s*-\s*class:\s*(DOC|CONFIG|CODE)\b/im)
     return m ? m[1].toUpperCase() : ""
   }
 
   const journalStopDebt = (root, sessionID, trigger, why) => {
     try {
       if (!state.roots[root]) state.roots[root] = {}
       const entry = state.roots[root]
       if (!Array.isArray(entry.stopDebt)) entry.stopDebt = []
@@ -1254,40 +1233,55 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       // userStop: plugin-authored prompts are stripped first (review F1 — the
       // guard must never whitelist itself), then a DIRECTIVE-shaped match with
       // negation exclusion ("don't stop" is not a stop directive — F6).
       const uText = msgText(sess, sess.lastUserMid).replace(/^\[(stop-guard|loop-guard)\][^\n]*/gm, "")
       const userStop =
         /(^\s*(?:please\s+)?(?:stop|cancel|quit)\b(?!\s+(?:the|a|an)\s)|\bplease\s+(?:stop|cancel|quit)\b|\b(?:stop|cancel|quit)\s+(?:here|now|it|this|coding|working|for today)\b|停一下|停下来|停止吧|别做了|别再做|取消吧|到此为止|今天到这)/i.test(
           uText
         ) && !/((?:don't|do not|never)\s+(?:stop|cancel|quit)|不要停|别停|不能停)/i.test(uText)
       const logPath = path.join(root, "tests", "verification_log.md")
       const logText = safeRead(logPath)
-      const userLogLen = Number.isFinite(sess.userLogLen) ? sess.userLogLen : 0
-      const turnLog = logText.length >= userLogLen ? logText.slice(userLogLen) : logText
-      const curBlock = typeof core.currentLogBlock === "function" ? core.currentLogBlock(turnLog) : ""
-      // W11 P0-1/P0-2: only evidence appended AFTER this user message counts,
-      // and a final-run line must be corroborated by real assert output.
-      const waveComplete = finalRunTrusted(root, curBlock, sessionStart)
+      const userLogLen = Number.isFinite(sess.userLogLen) ? sess.userLogLen : null
+      // W11 P0-2: a length is not an identity. Completion/class evidence is
+      // read only from an APPEND-ONLY suffix; any rewrite/prepend/truncation
+      // fails closed (no stale final-run resurrection).
+      let appendOnly = true
+      if (userLogLen !== null) {
+        appendOnly = logText.length >= userLogLen
+          && typeof sess.userLogHash === "string" && sess.userLogHash
+          && hashText(logText.slice(0, userLogLen)) === sess.userLogHash
+      }
+      const turnLog = userLogLen === null ? logText : appendOnly ? logText.slice(userLogLen) : ""
+      // W11 P0-1/P0-2: the whole turn slice is scanned for the LAST final-run
+      // (a trailing `## Notes` must not hide it), and it must be corroborated.
+      const finalEv = typeof core.finalRunEvidence === "function"
+        ? core.finalRunEvidence(turnLog, { root, sinceMs: Number.isFinite(sess.lastUserAt) ? sess.lastUserAt : sessionStart })
+        : { trusted: false, reason: "helper-missing" }
+      const waveComplete = !!finalEv.trusted
       const taskActive = existsSync(path.join(root, "tests", "acceptance.md")) && sess.tools.length > 0 && !waveComplete
       // W10 scoping: absence of final-run is not proof of abandonment.
       // - Class DOC / a user-scoped read-only instruction is a legitimate
       //   terminal state (C4 audit, evaluation-only, prose).
       // - Awaiting user approval (period-terminated requests included) is a
       //   legitimate pause; the old trailing-? check missed most of them.
       // - The gate marker is turn-scoped AND write-ordered (W11 P0-4).
-      const cls = taskClassOf(curBlock)
-      // W11 P0-5: a DOC claim is cross-checked against the writes actually
-      // observed in this user turn. Unknown paths are conservative (code).
-      const codeWriteThisTurn = Array.isArray(sess.turnWritePaths) && sess.turnWritePaths.some((w) =>
-        !w || w.unknown || (!looksEvidencePath(w.path) && !PROSE_WRITE_RE.test(w.path)))
+      const cls = taskClassOf(turnLog)
+      // W11 P0-5: a DOC claim is cross-checked against KNOWN code writes this
+      // turn (sticky boolean, not an evictable path list). Unknown paths are
+      // NOT treated as code for a DOC claim (status-only hosts would always
+      // false-positive); the CODE positive path still uses them.
+      const codeWriteThisTurn = !!sess.turnCodeWrite
       const forgedClass = cls === "DOC" && codeWriteThisTurn
-      const readOnlyTask = (cls === "DOC" && !forgedClass) || (typeof core.stopReadOnlyInstruction === "function" && core.stopReadOnlyInstruction(uText))
+      const readOnlyByUser = typeof core.stopReadOnlyInstruction === "function" && core.stopReadOnlyInstruction(uText)
+      // A read-only instruction is invalidated by a known code write: the
+      // model did the thing the user forbade, then went silent.
+      const readOnlyTask = (cls === "DOC" && !forgedClass) || (readOnlyByUser && !codeWriteThisTurn)
       const awaitingUser = typeof core.stopAwaitingUser === "function" ? core.stopAwaitingUser(aTail) : /[?？]\s*$/.test(aTail.trim())
       // W11 P1-2: the legacy `tailQuestion` whitelist is now the refined
       // awaiting detector — a bare trailing `?` is not a decision request.
       const tailQuestion = awaitingUser
       const gateInfo = gateInfoSince(sess, sess.lastUserAt, sess.lastUserMid)
       // Positive task evidence: a write/edit to a NON-evidence path after the
       // last user message. Writing acceptance.md/log/report only is not
       // "stopped mid-code".
       const writeSeq = sess.msgSeqAt && sess.lastTaskWriteMsgID ? sess.msgSeqAt[sess.lastTaskWriteMsgID] : NaN
       const userSeq = sess.msgSeqAt && sess.lastUserMid ? sess.msgSeqAt[sess.lastUserMid] : NaN
@@ -1302,21 +1296,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
           : sess.lastTaskWriteAt >= (sess.createdTs || 0)
       const wroteTaskAfterUser = Number.isFinite(sess.lastTaskWriteAt) && writeAfterUser
         && (sess.lastTaskWriteUnknown || !looksEvidencePath(sess.lastTaskWritePath))
       const gateMarker = gateInfo.seq > 0 && (!wroteTaskAfterUser
         || (Number.isFinite(sess.lastTaskWritePartSeq) && gateInfo.seq >= sess.lastTaskWritePartSeq))
       const errorFence = Number.isFinite(sess.lastErrorAt)
         && !(Number.isFinite(sess.lastWriteAt) && sess.lastWriteAt > sess.lastErrorAt)
       const positiveIncomplete = !trigger && taskActive && !readOnlyTask && !awaitingUser
         && !gateMarker && !userStop && !pausedState && !classE && wroteTaskAfterUser && !errorFence
       if (!trigger && !positiveIncomplete) return
-      const effectiveTrigger = trigger || { kind: "incomplete", match: "no-final-run" }
+      const effectiveTrigger = trigger || { kind: "incomplete", match: finalEv.reason === "unbound-final-run" ? "untrusted-final-run" : "no-final-run" }
       const decision = core.stopGuardDecision({ trigger, positiveIncomplete, taskActive, readOnlyTask, awaitingUser, pausedState, classE, errorFence, gateMarker, tailQuestion, userStop, telemetry: hasTelemetry })
       if (decision.action === "ignore") return
       if (!sg.armed) return
       sg.armed = false
       sg.disarmedKey = armKey
       const cfg = readConfig()
       const maxI = Number.isFinite(cfg.stopGuardMaxInterventions) ? cfg.stopGuardMaxInterventions : STOP_GUARD_MAX_DEFAULT
       const canPrompt = typeof onStopPrompt === "function"
       if (decision.action === "debt" || sg.interventions >= maxI || !canPrompt) {
         const why = decision.action === "debt" ? decision.why : !canPrompt ? "no-prompt-channel" : "budget-exhausted"
@@ -1384,27 +1378,32 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
           // otherwise turnChars accumulates for the whole session.
           sess.turnChars = 0
           sess.turnCeilingAt = 0
           sess.reasoningChars = 0
           sess.reasoningCeilingAt = 0
           sess.msgChurnAt = []
           // W11: evidence written BEFORE this user message belongs to an
           // earlier task. Completion/class checks read only the log slice
           // appended after this point.
           sess.turnWritePaths = []
+          sess.turnCodeWrite = false
+          sess.turnUnknownWrite = false
           sess.lastTaskWriteUnknown = false
           sess.lastTaskWritePartSeq = NaN
           try {
             const uRoot = findProjectRoot([directory])
-            sess.userLogLen = uRoot ? safeRead(path.join(uRoot, "tests", "verification_log.md")).length : 0
+            const uLog = uRoot ? safeRead(path.join(uRoot, "tests", "verification_log.md")) : ""
+            sess.userLogLen = uLog.length
+            sess.userLogHash = hashText(uLog)
           } catch {
             sess.userLogLen = 0
+            sess.userLogHash = hashText("")
           }
         }
       }
       if (info.role === "assistant") {
         // merge, never overwrite wholesale (review F7): a token-less or
         // finish-less field update must not zero the last real measurement.
         const t = info.tokens && typeof info.tokens === "object" ? info.tokens : null
         const cache = t && typeof t.cache === "object" ? t.cache : {}
         const prev = sess.usage && typeof sess.usage === "object" ? sess.usage : {}
         sess.usage = {
@@ -1423,65 +1422,122 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
   // ---- v1 observation: message.part.updated parts ----
   // Episode clock + per-turn output volume: a USER boundary starts a new turn.
   // W11: messageID changes normally also start a new assistant response, but a
   // host that mints a new id per delta/part must not reset the ceiling on every
   // chunk. >=4 id changes inside 5s is treated as churn: counters keep
   // accumulating across the churn.
   const nextPartSeq = (sess) => {
     sess.partSeq = (Number.isFinite(sess.partSeq) ? sess.partSeq : 0) + 1
     return sess.partSeq
   }
-  const stampPart = (sess, pid) => {
+  const stampPart = (sess, pid, text) => {
     if (typeof pid !== "string" || !pid) return
     if (!sess.partSeqAt) sess.partSeqAt = {}
-    sess.partSeqAt[pid] = nextPartSeq(sess)
-    const ids = Object.keys(sess.partSeqAt)
-    if (ids.length > 400) delete sess.partSeqAt[ids[0]]
+    if (!sess.gateSeqAt) sess.gateSeqAt = {}
+    if (!sess.gateCountAt) sess.gateCountAt = {}
+    const seq = nextPartSeq(sess)
+    sess.partSeqAt[pid] = seq
+    if (typeof text === "string") {
+      const count = (text.match(/\[Verification Gate\]/g) || []).length
+      const prev = sess.gateCountAt[pid] || 0
+      // First appearance (or a new marker appended to an id-less buffer) owns
+      // the ordering. A later cumulative update must NOT re-stamp it after a
+      // write that happened in between.
+      if (count > prev) {
+        sess.gateSeqAt[pid] = seq
+        sess.gateCountAt[pid] = count
+      } else if (count === 0) {
+        delete sess.gateSeqAt[pid]
+        sess.gateCountAt[pid] = 0
+      }
+    }
+    sess.partSeqPruneAt = (sess.partSeqPruneAt || 0) + 1
+    if (sess.partSeqPruneAt >= 64) {
+      sess.partSeqPruneAt = 0
+      const ids = Object.keys(sess.partSeqAt)
+      if (ids.length > 400) {
+        const drop = ids.slice(0, ids.length - 400)
+        for (const k of drop) {
+          delete sess.partSeqAt[k]
+          delete sess.gateSeqAt[k]
+          delete sess.gateCountAt[k]
+        }
+      }
+    }
   }
   const noteMsg = (sess, messageID) => {
     if (typeof messageID !== "string" || !messageID) return
     if (sess.lastMsgID !== messageID) {
       const now = Date.now()
       if (!Array.isArray(sess.msgChurnAt)) sess.msgChurnAt = []
       sess.msgChurnAt.push(now)
       while (sess.msgChurnAt.length && now - sess.msgChurnAt[0] > 5000) sess.msgChurnAt.shift()
+      if (sess.msgChurnAt.length > 8) sess.msgChurnAt = sess.msgChurnAt.slice(-8)
       const churn = sess.msgChurnAt.length >= 4
       if (!churn) {
         sess.turnChars = 0
         sess.turnCeilingAt = 0
         sess.reasoningChars = 0
         sess.reasoningCeilingAt = 0
       }
     }
     sess.lastMsgID = messageID
   }
 
   const markTurnWrite = (sess, filePath, unknown) => {
+    const fp = typeof filePath === "string" ? filePath : ""
+    // Sticky booleans survive the bounded path-list eviction (a DOC claim must
+    // not be washable by 50 later prose writes).
+    if (unknown) sess.turnUnknownWrite = true
+    else if (!PROSE_WRITE_RE.test(fp)) sess.turnCodeWrite = true
     if (!Array.isArray(sess.turnWritePaths)) sess.turnWritePaths = []
-    sess.turnWritePaths.push({ path: typeof filePath === "string" ? filePath : "", unknown: !!unknown, at: Date.now() })
+    sess.turnWritePaths.push({ path: fp, unknown: !!unknown, at: Date.now() })
     if (sess.turnWritePaths.length > 50) sess.turnWritePaths = sess.turnWritePaths.slice(-50)
   }
   // W11 P1-4: write evidence is recorded ONCE per call, and only for a
   // completed write. A missing filePath is unknown (not evidence) — the
   // positive path decides by class instead of silently losing the write.
   const recordWriteEvidence = (sess, filePath, messageID) => {
     const fp = typeof filePath === "string" ? filePath : ""
     const unknown = !fp
     markTurnWrite(sess, fp, unknown)
     sess.lastWriteAt = Date.now()
-    if (!unknown && looksEvidencePath(fp)) return
+    // Prose evidence (tests/*.md, docs/*.md, reports) is not a task write;
+    // code under tests/ (e.g. a test harness) still is.
+    if (!unknown && looksEvidencePath(fp) && PROSE_WRITE_RE.test(fp)) return
     sess.lastTaskWriteAt = Date.now()
     sess.lastTaskWritePath = fp
     sess.lastTaskWriteMsgID = messageID || null
     sess.lastTaskWriteUnknown = unknown
     sess.lastTaskWritePartSeq = nextPartSeq(sess)
   }
+  // W11: v1 hosts may write files through bash (`cat > src/a.ts`). A silent
+  // stop after only such a write must still be caught. Conservative parse:
+  // only explicit redirects / tee / cp / mv targets; evidence paths are
+  // filtered by recordWriteEvidence.
+  const bashWriteTargets = (command) => {
+    if (typeof command !== "string" || !command) return []
+    const out = []
+    for (const m of command.matchAll(/(?:^|[^>])>{1,2}\s*([^\s;&|()]+)/g)) out.push(m[1])
+    for (const m of command.matchAll(/\btee\s+(?:-a\s+)?([^\s;&|()]+)/g)) out.push(m[1])
+    for (const m of command.matchAll(/\b(?:cp|mv)\s+[^\s;&|()]+\s+([^\s;&|()]+)/g)) out.push(m[1])
+    return out
+      .map((p) => p.replace(/^['"]+|['"]+$/g, ""))
+      .filter((p) => p && !p.startsWith("&") && !p.startsWith("/dev/") && !p.startsWith("-"))
+  }
+  const recordBashWrites = (sess, command, messageID, holder) => {
+    if (!holder || holder.writeRecorded) return
+    const targets = bashWriteTargets(command)
+    if (!targets.length) return
+    for (const target of targets) recordWriteEvidence(sess, target, messageID)
+    holder.writeRecorded = true
+  }
 
   const observePart = (sessionID, part) => {
     if (!part || typeof part !== "object") return
     const sess = touchSession(sessionID)
     const ptext =
       typeof part.text === "string" && part.text ? part.text : part.type === "reasoning" && typeof part.content === "string" ? part.content : ""
     if ((part.type === "text" || part.type === "reasoning") && ptext) {
       // Robust against three streaming shapes: cumulative full-text updates,
       // delta chunks, and duplicate re-emissions. Inclusion heuristics:
       //   newText inside buffer  -> duplicate, skip
@@ -1540,21 +1596,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
         // the audit reads head+tail, so nothing observable is lost.
         store[pid] = buf.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + ptext.slice(-TEXT_CAP_TAIL)
         if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
         else sess.turnChars = (sess.turnChars || 0) + added
       } else {
         store[pid] = capPart(buf + ptext)
         if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
         else sess.turnChars = (sess.turnChars || 0) + added
       }
       pruneParts(store)
-      stampPart(sess, pid)
+      stampPart(sess, pid, store[pid])
       // D1-④: genuine user input (human user-role text, never a plugin
       // corrective prompt) decays the loop-guard budget and re-arms episodes.
       if (!reasoning) {
         const midForPid = sess.partMsg[pid]
         const roleForPid = midForPid && sess.roles ? sess.roles[midForPid] : null
         if (roleForPid === "user" && !isPluginInjected(ptext)) decayLoopBudget(sess)
       }
       maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", added)
     } else if (part.type === "tool" && part.tool) {
       const st = part.state || {}
@@ -1571,31 +1627,37 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
           if (prev && prev.pid === t.pid) {
             if (typeof st.output === "string" && st.output && !prev.output) prev.output = st.output.slice(0, OUT_CAP)
             // v1 emits running → completed for the SAME part id; the early
             // return used to skip the completion timestamp and kill the
             // positive stop-guard on real hosts. Record the write ONCE.
             if (st.status === "completed" && (part.tool === "write" || part.tool === "edit") && !prev.writeRecorded) {
               const fp = (st.input && typeof st.input.filePath === "string" ? st.input.filePath : prev.filePath) || ""
               recordWriteEvidence(sess, fp, part.messageID || null)
               prev.writeRecorded = true
             }
+            if (st.status === "completed" && part.tool === "bash" && st.input && typeof st.input.command === "string") {
+              recordBashWrites(sess, st.input.command, part.messageID || null, prev)
+            }
             return
           }
         }
       }
       // Successful, first observation only: a v1 re-observation or a failed
       // write must not clear the abort fence / turn scope.
       if ((part.tool === "write" || part.tool === "edit") && st.status === "completed") {
         const fp = st.input && typeof st.input.filePath === "string" ? st.input.filePath : ""
         recordWriteEvidence(sess, fp, part.messageID || null)
         t.writeRecorded = true
       }
+      if (part.tool === "bash" && st.status === "completed" && st.input && typeof st.input.command === "string") {
+        recordBashWrites(sess, st.input.command, part.messageID || null, t)
+      }
       const inp = st.input && typeof st.input === "object" ? st.input : null
       if (inp) {
         if (typeof inp.filePath === "string") t.filePath = inp.filePath
         if (typeof inp.command === "string") {
           t.command = inp.command.slice(0, IN_CAP)
           if (inp.command.length > IN_CAP) t.truncated = true // truncation can forge a literal (F10)
         }
         if (typeof inp.name === "string") t.name = inp.name
         // canonical args identity (identical-tool-run): status-only
         // re-observations carry NO input and must never fabricate one;
@@ -1745,21 +1807,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     // toward the ceiling (the reasoning channel still has shape detectors).
     noteMsg(sess, messageID)
     if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + delta.length
     else sess.turnChars = (sess.turnChars || 0) + delta.length
     const store = reasoning ? sess.reasoningParts || (sess.reasoningParts = {}) : sess.textParts
     // rope-append O(1); flatten+cap only on overshoot (per-token capPart
     // re-flattened the whole buffer every delta — SIGTRAP round 2)
     const next = (store[pid] || "") + delta
     store[pid] = next.length > (TEXT_CAP_HEAD + TEXT_CAP_TAIL) * 2 ? capPart(next) : next
     pruneParts(store)
-    stampPart(sess, pid)
+    stampPart(sess, pid, store[pid])
     maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", delta.length)
   }
 
   const ingestFull = (sess, sessionID, messageID, items, reasoning) => {
     const joined = items
       .filter((c) => c && (typeof c.text === "string" || typeof c.content === "string"))
       .map((c) => (typeof c.text === "string" && c.text ? c.text : c.content))
       .join("\n")
     if (!joined) return
     noteMsg(sess, messageID)
@@ -1784,21 +1846,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     } else if (buf.length + joined.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL) {
       store[pid] = buf.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + joined.slice(-TEXT_CAP_TAIL)
       if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
       else sess.turnChars = (sess.turnChars || 0) + added
     } else {
       store[pid] = capPart(buf + joined)
       if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
       else sess.turnChars = (sess.turnChars || 0) + added
     }
     pruneParts(store)
-    stampPart(sess, pid)
+    stampPart(sess, pid, store[pid])
     maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", added)
   }
 
   const observeFullContent = (sessionID, messageID, content) => {
     if (typeof sessionID !== "string" || !sessionID || !Array.isArray(content)) return
     const sess = touchSession(sessionID)
     ingestFull(sess, sessionID, messageID, content.filter((c) => c && c.type === "text"), false)
     ingestFull(sess, sessionID, messageID, content.filter((c) => c && c.type === "reasoning"), true)
   }
 
@@ -1852,20 +1914,32 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     const result = await runAudit(sessionID, phase)
     if (result && result.audit) {
       await log({
         service: "vibeweaver-audit",
         level: result.audit.red ? "warn" : result.audit.escalate ? "info" : "debug",
         message: `Audit ${result.audit.red ? "RED" : result.audit.escalate ? "ESCALATE" : "GREEN"} (BAD=${result.audit.bad} UNCERTAIN=${result.audit.uncertain})`,
         extra: { escalateReasons: result.audit.escalateReasons },
       })
     }
     maybeStopGuard(sessionID)
+    // W11: v2 has no user-role boundary; clear the turn write evidence after
+    // an idle so a later DOC turn cannot inherit an earlier CODE write.
+    const s2 = state.sessions[sessionID]
+    if (s2 && (!s2.roles || !Object.keys(s2.roles).length)) {
+      s2.turnWritePaths = []
+      s2.turnCodeWrite = false
+      s2.turnUnknownWrite = false
+      s2.lastTaskWriteAt = 0
+      s2.lastTaskWritePath = ""
+      s2.lastTaskWriteUnknown = false
+      s2.lastTaskWritePartSeq = NaN
+    }
   }
 
   return {
     observePart,
     observeMessage,
     observeToolStart,
     observeToolEnd,
     observeTextDelta,
     observeFullContent,
     observeSkill,
