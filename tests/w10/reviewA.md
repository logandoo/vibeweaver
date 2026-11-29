[0m
> build · deepseek-v4-pro
[0m$ [0mcd /Users/logan/Documents/DEV/SKILLS/vibeweaver && git log --oneline -20 && echo "---STATUS---" && git status && echo "---DIFF STAT---" && git diff HEAD~5 --stat 2>/dev/null || echo "no history"
a2871d2 wip-iter-7: stop-guard self-lock/truncation fixes + lazy loop-guard config
37f95b6 wip-iter-4: stop-guard/loop-guard false-positive hardening + RED/GREEN tests
9bd512d backup: before changes
4bee427 chore(w9): link fix memory + review package to the commit range
e03e36f chore(w9): fresh-context verification report + final assert evidence
316d519 fix(w9): secret-scan false positives + fail-closed canonical sync
bc9fd01 backup: before changes
8b4c1b0 docs: correct W9 handoff (scan_secrets tests already exist)
1f46ad5 docs: W9 handoff plan for vibeweaver shared-script fixes
bfc8764 docs(w8): sandbox/canonical/process hardening report + evidence
e5d4ed3 docs(w7): ADRs + final assert count
286c92d docs(w7): negative calibration evidence + root W6 log restored
5cccfa8 docs(w7): fix results score fields
b20f266 docs(w7): freeze discriminator evidence (bare 0.154/false, full 1.0/true)
7a7acca docs(w7): process-contract discriminator report + evidence
bcd5837 docs: sequential iteration numbering for W6 log
9c49e6c docs: fix W6 results score fallback
5d3f596 docs: record final W6 assert/harness logs
dcc8762 docs: finalize W6 evidence (memory commit + loop-guard note)
f4e2cb6 test(eval): W6 answer-leak audit + qwen3.8-flash-next A/B report
---STATUS---
On branch main
Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   scripts/vibeweaver-audit-core.js
	modified:   tests/coverage_matrix.md
	modified:   tests/verification_log.md
	modified:   tests/w10/review_package.md

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	tests/w10/fcv_brief.md
	tests/w10/green8-selftest.log
	tests/w10/reviewA.md

no changes added to commit (use "git add" and/or "git commit -a")
---DIFF STAT---
 CHANGELOG.md                                |   21 +
 COMPLETION_GATE.md                          |    7 +-
 TESTING_PROTOCOLS.md                        |   13 +-
 VERIFICATION_UPGRADES.md                    |   45 +-
 docs/PLAN.md                                |   65 +-
 memory/MEMORY.md                            |    1 +
 memory/fix_loopguard_blindspots.md          |    2 +-
 memory/fix_loopguard_false_positives_w10.md |   61 +
 memory/fix_loopguard_identical_tool_run.md  |    5 +
 memory/fix_payload_scan_fp_w9.md            |    2 +
 scripts/audit_selftest.mjs                  |  153 +-
 scripts/vibeweaver-audit-core.js            |   36 +-
 tests/acceptance.md                         |   17 +-
 tests/coverage_matrix.md                    |   17 +-
 tests/decisions.md                          |    8 +
 tests/fcv_report.md                         |   66 +-
 tests/review_package.md                     |    4 +-
 tests/verification_log.md                   |   18 +
 tests/w10-baseline.log                      |  485 ++
 tests/w10/assert-mid.err                    |    2 +
 tests/w10/assert-mid.json                   |    1 +
 tests/w10/green1-compat.log                 |   85 +
 tests/w10/green1-selftest.log               |  379 ++
 tests/w10/green1-sweep.log                  |   43 +
 tests/w10/green2-compat.log                 |   85 +
 tests/w10/green2-selftest.log               |  378 ++
 tests/w10/green2-sweep.log                  |   43 +
 tests/w10/green3-selftest.log               |  381 ++
 tests/w10/green4-selftest.log               |  378 ++
 tests/w10/green5-selftest.log               |  449 ++
 tests/w10/green6-selftest.log               |   47 +
 tests/w10/green7-selftest.log               |  378 ++
 tests/w10/red-selftest.log                  |  392 ++
 tests/w10/review_package.md                 | 9424 +++++++++++++++++++++++++++
 tests/w9/verification_log.md                |    1 +
 tests/working_note.md                       |   13 +
 vibeweaver-audit.js                         |  136 +-
 37 files changed, 13503 insertions(+), 138 deletions(-)
> build · deepseek-v4-pro
[0m$ [0mcd /Users/logan/Documents/DEV/SKILLS/vibeweaver && git diff 9bd512d..a2871d2 -- scripts/vibeweaver-audit-core.js vibeweaver-audit.js scripts/audit_selftest.mjs
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index 58be095..196bfe8 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -15,7 +15,7 @@ import path from "node:path"
 
 const AUDIT_MODULE = path.resolve(import.meta.dirname, "..", "vibeweaver-audit.js")
 const CORE_MODULE = path.resolve(import.meta.dirname, "vibeweaver-audit-core.js")
-const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopGuardDecision, stopGuardPrompt, currentLogBlock, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
+const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopAwaitingUser, stopReadOnlyInstruction, stopGuardDecision, stopGuardPrompt, currentLogBlock, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
 // Dual-compat module surface: current plugin default-exports { id, server, setup };
 // fall back to the legacy named export when testing an older copy.
 const auditModule = await import(pathToFileURL(AUDIT_MODULE))
@@ -1304,33 +1304,42 @@ async function tryWrite(plugin, root, relPath, sessionId) {
   }
   {
     const { calls, emitText } = await mkT24l("t24l-ceiling")
-    await emitText("s_u", "t1", prose(2000), "m1")
-    rec("T24l 80KB non-degenerate turn output -> runaway intervention (P1 ceiling)", calls.abort === 1, `abort=${calls.abort}`)
-    rec("T24l runaway corrective prompt names the ceiling (distinct from repetition notice)", /runaway|exceeded|64KB|65536/i.test(calls.prompts[0] || ""), (calls.prompts[0] || "").slice(0, 100))
+    await emitText("s_u", "t1", prose(1600), "m1")
+    rec("T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB)", calls.abort === 0, `abort=${calls.abort}`)
+    await emitText("s_u", "t2", prose(7000), "m2")
+    rec("T24l >256KB non-degenerate visible turn output -> runaway intervention", calls.abort === 1, `abort=${calls.abort}`)
+    rec("T24l runaway corrective prompt names the 256KB ceiling", /runaway|exceeded|262144|256KB/i.test(calls.prompts[0] || ""), (calls.prompts[0] || "").slice(0, 120))
+  }
+  {
+    const { calls, emitText, emitReasoning } = await mkT24l("t24l-reason-volume")
+    await emitReasoning("s_rv", "r1", prose(1600), "m1")
+    rec("T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling", calls.abort === 0, `abort=${calls.abort}`)
+    await emitText("s_rv", "t1", prose(1600), "m2")
+    rec("T24l 80KB visible text stays clean (W10 ceiling raised)", calls.abort === 0, `abort=${calls.abort}`)
   }
   {
     const { calls, emitText } = await mkT24l("t24l-ceiling2")
     await emitText("s_u2", "t1", prose(900), "m1")
-    rec("T24l 45KB non-degenerate turn output stays clean (below 64KB ceiling)", calls.abort === 0, `abort=${calls.abort}`)
+    rec("T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling)", calls.abort === 0, `abort=${calls.abort}`)
     await emitText("s_u2", "t2", prose(900), "m2")
     rec("T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant)", calls.abort === 0, `abort=${calls.abort}`)
   }
   {
     const { calls, emitText } = await mkT24l("t24l-ceiling3")
-    await emitText("s_u3", "t1", prose(2000))
+    await emitText("s_u3", "t1", prose(7000))
     rec("T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling)", calls.abort === 1, `abort=${calls.abort}`)
   }
   {
     const { calls, emitText } = await mkT24l("t24l-ceiling4")
     await emitText("s_u4", "t1", wall(300), "m1")
     rec("T24l setup: organic wall fires once in turn m1", calls.abort === 1, `abort=${calls.abort}`)
-    await emitText("s_u4", "t2", prose(1500), "m1")
+    await emitText("s_u4", "t2", prose(7000), "m1")
     rec("T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass)", calls.abort === 2, `abort=${calls.abort}`)
   }
   {
     const { calls, emitText } = await mkT24l("t24l-ceiling5")
     await emitText("s_u5", "t1", wall(300), "m1")
-    await emitText("s_u5", "t2", wall(8000), "m1")
+    await emitText("s_u5", "t2", wall(30000), "m1")
     rec("T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1)", calls.abort === 2, `abort=${calls.abort}`)
   }
   {
@@ -2155,6 +2164,22 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     : ""
   rec("T27c17 newer non-Task iter block beats an older completed Task",
     /iter 2 PASS/.test(blk3) && !/final-run/.test(blk3), blk3.slice(0, 100))
+  // W10: positive predicate must not fire for read-only / awaiting-user turns.
+  dExpect("T27c18 read-only task + positive → ignore",
+    { ...base, trigger: null, positiveIncomplete: true, readOnlyTask: true }, "ignore")
+  dExpect("T27c19 awaiting-user turn + positive → ignore",
+    { ...base, trigger: null, positiveIncomplete: true, awaitingUser: true }, "ignore")
+  dExpect("T27c20 CODE positive still prompts",
+    { ...base, trigger: null, positiveIncomplete: true }, "prompt")
+  const au = typeof stopAwaitingUser === "function" ? stopAwaitingUser : () => false
+  rec("T27c21 awaiting detector: trailing question", au("Should I proceed?") === true, String(au("Should I proceed?")))
+  rec("T27c22 awaiting detector: period-terminated approval request", au("Please confirm before I proceed.") === true, String(au("Please confirm before I proceed.")))
+  rec("T27c23 awaiting detector: let-me-know phrase", au("Let me know if you want me to continue.") === true, String(au("Let me know if you want me to continue.")))
+  rec("T27c24 awaiting detector: normal work narration stays false", au("Updated src/a.ts and ran the tests.") === false, String(au("Updated src/a.ts and ran the tests.")))
+  const ro = typeof stopReadOnlyInstruction === "function" ? stopReadOnlyInstruction : () => false
+  rec("T27c25 read-only detector: 仅评估，不修改", ro("仅评估，不修改。") === true, String(ro("仅评估，不修改。")))
+  rec("T27c26 read-only detector: audit only", ro("Do a read-only audit; do not change code.") === true, String(ro("Do a read-only audit; do not change code.")))
+  rec("T27c27 read-only detector: implement the fix stays false", ro("Implement the fix and run the tests.") === false, String(ro("Implement the fix and run the tests.")))
 
   // ---- corrective prompt contract ----
   const pt = hasStopGuard ? stopGuardPrompt({ kind: "euphemism", fill: 0.15, fillKnown: true }) : ""
@@ -2171,6 +2196,8 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   const pt5 = hasStopGuard ? stopGuardPrompt({ kind: "incomplete", fill: 0.2, fillKnown: true }) : ""
   rec("T27d7 incomplete prompt never carries an exhaustion fill accusation",
     hasStopGuard ? !/20%|no basis/.test(pt5) : false, pt5.slice(0, 140))
+  rec("T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication)",
+    hasStopGuard ? /(already complete|if the task is complete|emit the \[Verification Gate\]|gate line)/i.test(pt5) : false, pt5.slice(0, 220))
 
   // ---- v1 adapter integration: idle-triggered prompt, budget, arming, debt ----
   {
@@ -2257,6 +2284,8 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     const sid = "ses_t27p"
     const ev = (type, properties) => plugin27p.event({ event: { type, properties } })
     await ev("message.part.updated", { sessionID: sid, part: { id: "sk", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
+    await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
+    await ev("message.part.updated", { sessionID: sid, part: { id: "pu1", messageID: "u1", type: "text", text: "Implement the fix." } })
     await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "running", input: { filePath: path.join(root27p, "src", "a.ts") } } } })
     await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root27p, "src", "a.ts") } } } })
     await ev("message.updated", { sessionID: sid, info: { id: "m1", role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } } })
@@ -2284,6 +2313,53 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
       calls.prompts.length === 1, `prompts=${calls.prompts.length}`)
   }
 
+  // ---- W10: positive predicate is scoped to CODE task-file writes and
+  // honest exits (read-only / DOC / awaiting-user / split gate / pass=0). ----
+  {
+    const LOG_CODE = "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n"
+    const LOG_DOC = "## Task: fixture\n- class: DOC — prose\n- iter 1 PASS: report read-back (fixture)\n"
+    const runStopCase = async (name, log, userText, asstText, opts = {}) => {
+      const root = newFixture(name)
+      write(root, "tests/verification_log.md", log)
+      write(root, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
+      const calls = { prompts: [] }
+      const plugin = await VibeweaverAudit({
+        client: {
+          app: { log: async () => {} },
+          session: { abort: async () => {}, prompt: async (a) => calls.prompts.push((a && a.body && a.body.parts && a.body.parts[0] && a.body.parts[0].text) || "") },
+        },
+        directory: root,
+      })
+      const sid = `ses_${name}`
+      const ev = (type, properties) => plugin.event({ event: { type, properties } })
+      await ev("message.part.updated", { sessionID: sid, part: { id: "sk", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
+      await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
+      await ev("message.part.updated", { sessionID: sid, part: { id: "pu1", messageID: "u1", type: "text", text: userText } })
+      const asst = (id) => ({ id, role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } })
+      if (opts.gateFirst) {
+        await ev("message.updated", { sessionID: sid, info: asst("m0") })
+        await ev("message.part.updated", { sessionID: sid, part: { id: "p0", messageID: "m0", type: "text", text: "[Verification Gate] Verifier: direct-read | Class: CODE | assert_artifacts.py: pass=3/fail=0" } })
+      }
+      await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root, opts.file || "src/a.ts") } } } })
+      await ev("message.updated", { sessionID: sid, info: asst("m1") })
+      await ev("message.part.updated", { sessionID: sid, part: { id: "p1", messageID: "m1", type: "text", text: asstText } })
+      await ev("session.idle", { sessionID: sid })
+      return calls
+    }
+    const doc = await runStopCase("t27-w10-doc", LOG_DOC, "Only evaluate; do not modify code.", "Evaluation complete.", { file: "docs/report.md" })
+    rec("T27e12 Class DOC + report write + stop → no prompt", doc.prompts.length === 0, `prompts=${doc.prompts.length}`)
+    const ro = await runStopCase("t27-w10-readonly", LOG_CODE, "仅评估，不修改。", "The audit report is ready.")
+    rec("T27e13 read-only user instruction + CODE log + write → no prompt", ro.prompts.length === 0, `prompts=${ro.prompts.length}`)
+    const wait = await runStopCase("t27-w10-wait", LOG_CODE, "Implement the fix.", "Please confirm before I proceed.")
+    rec("T27e14 period-terminated approval request → no prompt", wait.prompts.length === 0, `prompts=${wait.prompts.length}`)
+    const split = await runStopCase("t27-w10-split", LOG_CODE, "Implement the fix.", "Done.", { gateFirst: true })
+    rec("T27e15 gate marker in an earlier assistant message of the same turn → no prompt", split.prompts.length === 0, `prompts=${split.prompts.length}`)
+    const zero = await runStopCase("t27-w10-zero", LOG_CODE + "- final-run: --final — pass=0/fail=0\n", "Implement the fix.", "Done.")
+    rec("T27e16 pass=0/fail=0 final-run counts complete → no prompt", zero.prompts.length === 0, `prompts=${zero.prompts.length}`)
+    const code = await runStopCase("t27-w10-code", LOG_CODE, "Implement the fix.", "Done.")
+    rec("T27e17 CODE task-file write + silent Stop → positive prompt", code.prompts.length === 1 && /final-run/.test(code.prompts[0] || ""), `prompts=${code.prompts.length}`)
+  }
+
   // ---- user stop directive → whitelisted, no prompt ----
   {
     const root27b = newFixture("t27-userstop")
@@ -2742,18 +2818,40 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   rec("T35b same-pid re-observations never inflate the storm", hasTf ? toolFrequencyFinding(reobs) === null : false, hasTf ? "null expected" : "detector missing (RED)")
   rec("T35c minRun parameter respected (4 varied reads)", hasTf ? !!toolFrequencyFinding(storm.slice(0, 4), 4) : false, hasTf ? "finding expected" : "detector missing (RED)")
 
-  // ---- T35d — adapter: single-tool storm -> one intervention with stall line ----
+  // ---- T35d — adapter: tool-frequency is OPT-IN (W10); default off ----
+  {
+    const root35 = newFixture("t35-freq-off")
+    write(root35, "tests/verification_log.md", "placeholder — no iter entries\n")
+    const calls = { abort: 0, prompts: 0, logs: [] }
+    const plugin35 = await VibeweaverAudit({
+      client: {
+        app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
+        session: { abort: async () => { calls.abort++ }, prompt: async () => { calls.prompts++ } },
+      },
+      directory: root35,
+    })
+    for (let i = 0; i < 25; i++) {
+      await plugin35.event({
+        event: {
+          type: "message.part.updated",
+          properties: { sessionID: "ses_t35", part: { id: `r${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/f${i}.txt` } } } },
+        },
+      })
+    }
+    rec("T35d 25 varied reads with no config -> NO intervention (opt-in default off)", calls.abort === 0 && calls.prompts === 0, `abort=${calls.abort} prompts=${calls.prompts}`)
+  }
+  // ---- T35d2 — adapter: explicit opt-in restores the storm intervention ----
   {
-    const root35 = newFixture("t35-freq")
+    const root35 = newFixture("t35-freq-on")
     write(root35, "tests/verification_log.md", "placeholder — no iter entries\n")
+    write(root35, "audit-config.json", JSON.stringify({ loopGuardToolFrequencyMin: 20 }))
+    process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root35, "audit-config.json")
     const calls = { abort: 0, prompts: [], logs: [] }
     const plugin35 = await VibeweaverAudit({
       client: {
         app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
         session: {
-          abort: async () => {
-            calls.abort++
-          },
+          abort: async () => { calls.abort++ },
           prompt: async (args) => {
             const parts = args && args.body && args.body.parts
             calls.prompts.push((parts && parts[0] && parts[0].text) || "")
@@ -2771,9 +2869,10 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
         },
       })
     }
-    rec("T35d 20 varied reads through adapter -> exactly one intervention", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort} prompts=${calls.prompts.length}`)
+    delete process.env.VIBEWEAVER_AUDIT_CONFIG
+    rec("T35d2 opt-in loopGuardToolFrequencyMin=20 -> exactly one intervention", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort} prompts=${calls.prompts.length}`)
     const ptext = calls.prompts[0] || ""
-    rec("T35d corrective text: stall declaration + consolidate/switch/next/completion exits", /tool-frequency/.test(ptext) && /- stall: tool-frequency/.test(ptext) && /(consolidat|batch|summar)/i.test(ptext) && /(switch|different tool|different approach)/i.test(ptext) && /completion output/i.test(ptext), ptext.slice(0, 200))
+    rec("T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits", /tool-frequency/.test(ptext) && /- stall: tool-frequency/.test(ptext) && /(consolidat|batch|summar)/i.test(ptext) && /(switch|different tool|different approach)/i.test(ptext) && /completion output/i.test(ptext), ptext.slice(0, 200))
     for (let i = 20; i < 26; i++) {
       await plugin35.event({
         event: {
@@ -2782,13 +2881,15 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
         },
       })
     }
-    rec("T35d continued storm -> no thrash (still 1 intervention)", calls.abort === 1, `abort=${calls.abort}`)
+    rec("T35d2 continued storm -> no thrash (still 1 intervention)", calls.abort === 1, `abort=${calls.abort}`)
   }
 
   // ---- T35e — precedence: noop-bash and identical-tool-run win over frequency ----
   {
     const root35b = newFixture("t35-prec")
     write(root35b, "tests/verification_log.md", "placeholder — no iter entries\n")
+    write(root35b, "audit-config.json", JSON.stringify({ loopGuardToolFrequencyMin: 20 }))
+    process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root35b, "audit-config.json")
     const calls = { prompts: [] }
     const plugin35b = await VibeweaverAudit({
       client: {
@@ -2823,6 +2924,7 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
       })
     }
     rec("T35e varied echo no-op storm -> noop-bash wins (not tool-frequency)", calls.prompts.length === 2 && /noop-bash/.test(calls.prompts[1] || "") && !/tool-frequency/.test(calls.prompts[1] || ""), (calls.prompts[1] || "").slice(0, 80))
+    delete process.env.VIBEWEAVER_AUDIT_CONFIG
   }
 
   // ---- T35f — config override loopGuardToolFrequencyMin (integer >= 4) ----
@@ -2866,6 +2968,8 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   const markerFree = (s) => !/\[Verification Gate\]/.test(s) && !/\|\s*#\s*\|\s*Problem\s*\|/.test(s) && !/HARD-GATE-[12]/.test(s)
   const root36 = newFixture("t36-selflock")
   write(root36, "tests/verification_log.md", "placeholder — no iter entries\n")
+  write(root36, "audit-config.json", JSON.stringify({ loopGuardToolFrequencyMin: 20 }))
+  process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root36, "audit-config.json")
   const calls = { abort: 0, prompts: [] }
   const plugin36 = await VibeweaverAudit({
     client: {
@@ -2897,10 +3001,10 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     rec(`T36b ${kinds[i]} prompt carries NO completion-marker literal`, markerFree(p), p.slice(0, 120))
     rec(`T36b ${kinds[i]} prompt still demands the completion output`, /completion output|final completion/i.test(p), p.slice(0, 120))
   })
-  // branch 5: runaway (turn ceiling) — ~80KB of non-periodic assistant text
+  // branch 5: runaway (turn ceiling) — >256KB of non-periodic assistant text
   {
     const WORDS = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta"]
-    const blob = Array.from({ length: 4200 }, (_, i) => `${WORDS[i % 8]}-${i} payload`).join("\n")
+    const blob = Array.from({ length: 22000 }, (_, i) => `${WORDS[i % 8]}-${i} payload`).join("\n")
     await emitPart("ses_t36e", { id: "run", type: "text", text: blob })
     const p = calls.prompts[calls.prompts.length - 1] || ""
     rec("T36c runaway prompt captured and marker-free", calls.prompts.length === 5 && markerFree(p), `prompts=${calls.prompts.length} head=${p.slice(0, 80)}`)
@@ -2946,6 +3050,7 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     const st = JSON.parse(readFileSync(path.join(root36h, ".vibeweaver", "audit-state.json"), "utf8")).roots[root36h] || {}
     rec("T36f genuine assistant gate-line STILL triggers the completion audit (control)", !!st.red, `red=${JSON.stringify(st.red)}`)
   }
+  delete process.env.VIBEWEAVER_AUDIT_CONFIG
 }
 
 // =====================================================================
@@ -3224,9 +3329,9 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
 
 {
   // T42: delta chunks must never be eaten by the duplicate heuristic — a
-  // stream of small chunks containing common substrings accumulates fully,
-  // and the runaway ceiling fires at the 64KB turn bound (2026-10-17: the
-  // old `buf.includes(chunk)` dropped ordinary deltas, starved turnChars and
+  // stream of small UNIQUE chunks accumulates fully, and the runaway ceiling
+  // fires at the 256KB visible-text bound (2026-10-17: the old
+  // `buf.includes(chunk)` dropped ordinary deltas, starved turnChars and
   // left the ceiling dark while runaway turns kept streaming).
   const root42 = newFixture("t42-deltas")
   write(root42, "tests/verification_log.md", "placeholder — no iter entries\n")
@@ -3238,8 +3343,8 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     },
     directory: root42,
   })
-  const chunk = "the test error " // 16 chars — repeated words, would match inside buf
-  for (let i = 0; i < 5000; i++) {
+  for (let i = 0; i < 15000; i++) {
+    const chunk = "delta-" + String(i).padStart(8, "0") + " payload "
     await plugin42.event({
       event: {
         type: "message.part.updated",
@@ -3247,7 +3352,7 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
       },
     })
   }
-  rec("T42 delta stream accumulates (no substring-eating) and runaway ceiling fires", calls.abort >= 1, `abort=${calls.abort} (expect >=1 at 64KB of 16-char chunks)`)
+  rec("T42 delta stream accumulates (no substring-eating) and runaway ceiling fires", calls.abort >= 1, `abort=${calls.abort} (expect >=1 above 256KB of unique chunks)`)
 }
 
 {
diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
index 0a2d493..538fbfc 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -638,6 +638,27 @@ function stripQuotedSpans(s) {
     .replace(/「[^」\n]*」/g, " ")
 }
 
+// W10: a legitimate "I need the user" turn is not a false stop. Trailing
+// punctuation is only one shape; agents routinely end approval requests with
+// a period ("Please confirm before I proceed."). Keep the scan bounded to the
+// tail so a question earlier in a long report cannot immunize the present.
+export function stopAwaitingUser(text) {
+  if (!text || typeof text !== "string") return false
+  const tail = text.slice(-600).trim()
+  if (!tail) return false
+  if (/[?？]\s*$/.test(tail)) return true
+  return /(请确认|请批准|请指示|是否继续|要我继续|需要你|需要您|等你|等待.{0,8}(确认|指示|回复)|确认后|please (confirm|approve|authorize)|confirm before|let me know|waiting for (your|the user)|need your (approval|confirmation|input|decision)|should i\b|would you like me to|which (option|approach|path)|awaiting (your|user))/i.test(tail)
+}
+
+// W10: user-scoped read-only instructions are a legitimate terminal state
+// (C4 audit / Class DOC / "仅评估"). Detect the instruction in the LAST user
+// message only — a previous task's scope must not immunize a new task.
+export function stopReadOnlyInstruction(text) {
+  if (!text || typeof text !== "string") return false
+  const t = text.slice(-2000)
+  return /((仅|只)(做|是|需|要)?(评估|审计|评审|分析|检查)|不要(修改|改代码|动代码|编辑)|不改代码|只读(审计|评审|评估|模式|检查)|只读[，,。 ]|read[- ]?only|\b(only|just)\s+(evaluate|review|audit|analy[sz]e|inspect)\b|do not (modify|change|edit)|no (code )?changes)/i.test(t)
+}
+
 // Returns { kind: "euphemism", match } | null. Scans the tail only.
 // Meta-guard (review F2): quoted spans are stripped first; ≥2 DISTINCT
 // pattern hits = a discussion OF the pattern, not a stop; a single hit must
@@ -693,6 +714,8 @@ export function currentLogBlock(logText) {
 //              session wrote after the last user message
 //   taskActive acceptance.md exists AND the session produced tool calls AND
 //              the current log block has no final-run (wave not completed)
+//   readOnlyTask  Class DOC / user-scoped read-only instruction — ignore
+//   awaitingUser  question or approval request in the tail — ignore
 //   pausedState / classE / gateMarker / userStop / tailQuestion — whitelist
 //   telemetry  host carries message-level usage (v1 yes, v2 no)
 // → { action: "prompt"|"debt"|"ignore", why, kind? } — kind may be
@@ -705,6 +728,13 @@ export function stopGuardDecision(o) {
   const positive = !!(o && o.positiveIncomplete)
   if (!t && !positive) return { action: "ignore", why: "no-trigger" }
   if (!o.taskActive) return { action: "ignore", why: "no-active-task" }
+  // W10: read-only / Class DOC work and "waiting for the user" turns are
+  // legitimate terminal states; absence of final-run is not proof of a stop.
+  // Truncation is different: a cut-off turn is never a legitimate terminal
+  // state, even in a read-only task.
+  const trunc = !!t && t.kind === "truncation"
+  if (o.readOnlyTask && !trunc) return { action: "ignore", why: "whitelisted:read-only-task" }
+  if (o.awaitingUser && !trunc) return { action: "ignore", why: "whitelisted:awaiting-user" }
   if (o.pausedState) return { action: "ignore", why: "whitelisted:paused-state" }
   if (o.classE) return { action: "ignore", why: "whitelisted:class-e" }
   if (o.errorFence) return { action: "ignore", why: "whitelisted:error-abort" }
@@ -723,7 +753,7 @@ export function stopGuardPrompt({ kind, fill, fillKnown }) {
     kind === "truncation"
       ? 'Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed task (host bug class opencode#40146).'
       : kind === "incomplete"
-        ? "On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --final … pass=N/fail=0` and your last message has no `[Verification Gate]`."
+        ? "This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without the skill's completion gate line."
         : "Your last message declared context exhaustion and stopped mid-task."
   const known = kind === "euphemism" && fillKnown && Number.isFinite(fill)
   const fillLine = known
@@ -735,7 +765,9 @@ export function stopGuardPrompt({ kind, fill, fillKnown }) {
     `[stop-guard] ${what}${fillLine} That is NOT a legal stop. Legal stops are exactly four: ` +
     `(1) ALL-PASS on every acceptance criterion in tests/acceptance.md; (2) cap/stall with a ❌ record in memory/ (COV-7); ` +
     `(3) a PAUSED packet in tests/paused_state.md (§3.4); (4) a [Coverage]-honest partial completion naming every unchecked item (§V9). ` +
-    `Resume now: read tests/working_note.md (if present) + tests/acceptance.md + the last entries of tests/verification_log.md, then continue the loop. ` +
+    `If the task is already complete, do NOT fabricate more work: emit ONE short message with the skill's completion gate line + final-run now. ` +
+    `If you are waiting for the user, end with a direct question or write the PAUSED packet — both are whitelisted; do not continue without their input. ` +
+    `Otherwise resume: read tests/working_note.md (if present) + tests/acceptance.md + the last entries of tests/verification_log.md, then continue the loop. ` +
     `If the budget is genuinely nearly exhausted, consolidate per §V9 ship-order ①–③ or write the PAUSED packet — never abandon silently.`
   )
 }
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index bab1bf6..c95b5f6 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -285,7 +285,10 @@ const LOOP_CHAR_MAX_CANDIDATES = 16
 const LOOP_CHAR_GATE_LINE = 256
 const LOOP_MAX_LINE_PERIOD = 640
 const LOOP_SHAPE_MIN = 16
-const LOOP_TURN_CEILING = 65536
+// W10: 64KB counted hidden reasoning too and killed long legitimate turns.
+// The ceiling is now visible-text-only, 256KB, and configurable upward.
+const LOOP_TURN_CEILING = 262144
+const LOOP_TURN_CEILING_MIN = 65536
 const LOOP_PUNCT_WALL_MIN = 2048
 
 function lettersToIndex(s) {
@@ -490,7 +493,7 @@ function loopRecoveryText(finding) {
     return `[loop-guard] Your last tool calls degenerated into a single-tool storm (${finding.pattern}) — hammering ONE tool is not progress by itself. STOP the streak. Do exactly ONE of: (1) consolidate: work with the results you ALREADY have, or replace many narrow queries with one broader/batched call; or (2) switch tools or approach, carrying a one-line diagnosis of what the streak was trying to establish; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the skill's final completion output (gate line + completion table). Evidence honesty: BEFORE any completion output, IF the streak was a genuine stall, append \`- stall: tool-frequency — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10); IF the streak was legitimate bulk work, write ONE line saying that instead — never record a stall that did not happen. Do not resume by hammering the same tool.`
   }
   if (finding && finding.kind === "runaway") {
-    return `[loop-guard] RUNAWAY OUTPUT: ${finding.pattern} without a verified stop condition (the ceiling is the backstop bound — a repetition loop the shape detectors cannot see is indistinguishable from this; on hosts that supply no turn ids the bound is per-session). STOP emitting. Do exactly ONE of: (1) if every acceptance criterion is verified passing, emit the skill's final completion output (gate line + completion table) now — the evidence, not a re-narration; or (2) if work remains, emit ONE short status line naming the single next concrete step and continue with bounded output. Never re-narrate completed work.`
+    return `[loop-guard] OUTPUT CEILING: ${finding.pattern} (visible text only; hidden reasoning is not counted; a host without turn ids resets this at each user turn). This is a budget backstop, not a repetition verdict. Do exactly ONE of: (1) if the task is complete, emit the final completion output now — gate line + completion table, no re-narration; or (2) if work remains, emit ONE short checkpoint (what is done + the single next concrete step) and continue in the next turn with bounded output. Do not repeat or re-narrate the same content.`
   }
   return `[loop-guard] Your output degenerated into meaningless repetition (${finding.kind}: ${finding.pattern}). STOP repeating. Reply with (1) the task you are solving in ONE line, (2) the single next concrete step, then continue normally — no sequences, no filler. If the task is actually complete, emit the final completion output instead.`
 }
@@ -615,6 +618,7 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     const s = state.sessions[sessionID]
     if (!s.roles) s.roles = {} // messageID → role (stop-guard, bounded)
     if (!s.partMsg) s.partMsg = {} // text-partID → messageID (stop-guard, bounded)
+    if (!s.msgAt) s.msgAt = {} // messageID → first observation time (W10 turn scope, bounded)
     if (s.lastUserMid === undefined) s.lastUserMid = null
     if (s.usage === undefined) s.usage = null // last assistant message telemetry
     if (!Number.isFinite(s.createdTs)) s.createdTs = Date.now() // session-scope anchor for stop-guard whitelists (F5)
@@ -871,6 +875,15 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       }
       if (!sess.loopGuard || typeof sess.loopGuard !== "object") sess.loopGuard = { interventions: 0, interventionsNoop: 0, armed: true, armedNoop: true }
       const lg = sess.loopGuard
+      // Config is read lazily: doing a JSON parse on every streamed delta is
+      // a hot-path regression. The ceiling only matters above the minimum;
+      // the tool chain needs the opt-in key; budgets read it on a finding.
+      let cfg = null
+      const getCfg = () => cfg || (cfg = readConfig())
+      const cfgCeiling = (sess.turnChars || 0) > LOOP_TURN_CEILING_MIN ? Number(getCfg().loopGuardTurnCeilingBytes) : NaN
+      const turnCeiling = Number.isFinite(cfgCeiling) && cfgCeiling >= LOOP_TURN_CEILING_MIN ? cfgCeiling : LOOP_TURN_CEILING
+      const cfgFreqMin = channel === "tool" ? Number(getCfg().loopGuardToolFrequencyMin) : NaN
+      const freqOptIn = Number.isInteger(cfgFreqMin) && cfgFreqMin >= 4
       // NaN-safe backfill (D-6): corrupt/hand-edited state lacking these
       // fields must never bypass the budget (NaN >= max is always false).
       if (!Number.isFinite(lg.interventions)) lg.interventions = 0
@@ -896,14 +909,11 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
                 })()
               )
             : null) ||
-          (typeof core.toolFrequencyFinding === "function"
-            ? core.toolFrequencyFinding(
-                sess.tools,
-                (() => {
-                  const n = Number(readConfig().loopGuardToolFrequencyMin)
-                  return Number.isInteger(n) && n >= 4 ? n : undefined
-                })()
-              )
+          // W10: tool-name frequency is a low-specificity signal (legitimate
+          // bulk work is a same-tool streak). Opt-in only: an explicit
+          // integer config restores the detector; default = off.
+          (freqOptIn && typeof core.toolFrequencyFinding === "function"
+            ? core.toolFrequencyFinding(sess.tools, cfgFreqMin)
             : null)
         : loopFinding(reasoningChannel ? stripCodeFences(sess.reasoning) : loopCorpus(sess))
       // per-turn absolute ceiling (hermes #127234: periodic detectors can
@@ -917,11 +927,11 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       if (
         !finding &&
         !toolChannel &&
-        (sess.turnChars || 0) > LOOP_TURN_CEILING &&
-        (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + LOOP_TURN_CEILING
+        (sess.turnChars || 0) > turnCeiling &&
+        (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + turnCeiling
       ) {
         sess.turnCeilingAt = sess.turnChars
-        finding = { kind: "runaway", pattern: `turn output exceeded ${LOOP_TURN_CEILING} bytes` }
+        finding = { kind: "runaway", pattern: `turn output exceeded ${turnCeiling} bytes` }
       }
       // one intervention per degeneration EPISODE: after firing, stay
       // disarmed while the same pattern still sits at the tail (the
@@ -948,16 +958,15 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
           // latched organic finding (the stubborn-wall case): the ceiling
           // RESCUES the turn when a growth window has been crossed — without
           // this the turn is cut at most once and then unbounded (re-review N1)
-          if (!toolChannel && (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + LOOP_TURN_CEILING) {
+          if (!toolChannel && (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + turnCeiling) {
             sess.turnCeilingAt = sess.turnChars
-            finding = { kind: "runaway", pattern: `turn output exceeded ${LOOP_TURN_CEILING} bytes` }
+            finding = { kind: "runaway", pattern: `turn output exceeded ${turnCeiling} bytes` }
           } else return
         }
       }
       lg[armedKey] = false
       lg[fireKey] = sess.lastMsgID
-      const cfg = readConfig()
-      const maxInterventions = Number.isFinite(cfg.loopGuardMaxInterventions) ? cfg.loopGuardMaxInterventions : LOOP_MAX_INTERVENTIONS_DEFAULT
+      const maxInterventions = Number.isFinite(getCfg().loopGuardMaxInterventions) ? getCfg().loopGuardMaxInterventions : LOOP_MAX_INTERVENTIONS_DEFAULT
       if (lg[usedKey] >= maxInterventions) {
         // budget exhausted for THIS channel: never interrupt again on it,
         // but log every NEW episode (armed semantics guarantee this is a
@@ -1066,6 +1075,33 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     return parts.join("\n")
   }
 
+  // W10 helpers: turn-scoped assistant text, task-class read, and an
+  // evidence-path filter so writing acceptance/log/report files cannot
+  // masquerade as "the model stopped mid-code".
+  const isEvidencePath = (root, filePath) => {
+    if (typeof filePath !== "string" || !filePath) return true
+    const rel = path.relative(root, path.resolve(root, filePath)).split(path.sep).join("/")
+    if (rel.startsWith("..")) return true
+    if (/^(tests|docs|memory|\.vibeweaver)\//.test(rel)) return true
+    return /(^|\/)(acceptance\.md|verification_log\.md|working_note\.md|gate_audit\.md|paused_state\.md|decisions\.md)$/i.test(rel)
+  }
+  const assistantTextSince = (sess, since) => {
+    if (!Number.isFinite(since) || !sess || !sess.partMsg) return ""
+    const parts = []
+    for (const pid of Object.keys(sess.partMsg)) {
+      const mid = sess.partMsg[pid]
+      if (!mid || (sess.roles && sess.roles[mid] !== "assistant")) continue
+      const at = sess.msgAt && sess.msgAt[mid]
+      if (!Number.isFinite(at) || at < since) continue
+      if (typeof sess.textParts[pid] === "string") parts.push(sess.textParts[pid])
+    }
+    return parts.join("\n")
+  }
+  const taskClassOf = (block) => {
+    const m = String(block || "").match(/^\s*-\s*class:\s*(DOC|CONFIG|CODE)\b/im)
+    return m ? m[1].toUpperCase() : ""
+  }
+
   const journalStopDebt = (root, sessionID, trigger, why) => {
     try {
       if (!state.roots[root]) state.roots[root] = {}
@@ -1121,8 +1157,6 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       } catch {
         /* absent */
       }
-      const gateMarker = /\[Verification Gate\]/.test(aTail)
-      const tailQuestion = /[?？]\s*$/.test(aTail.trim())
       // userStop: plugin-authored prompts are stripped first (review F1 — the
       // guard must never whitelist itself), then a DIRECTIVE-shaped match with
       // negation exclusion ("don't stop" is not a stop directive — F6).
@@ -1132,22 +1166,36 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
           uText
         ) && !/((?:don't|do not|never)\s+(?:stop|cancel|quit)|不要停|别停|不能停)/i.test(uText)
       const curBlock = typeof core.currentLogBlock === "function" ? core.currentLogBlock(safeRead(path.join(root, "tests", "verification_log.md"))) : ""
-      const waveComplete = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0/i.test(curBlock)
+      const waveComplete = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=\d+[ \t]*\/[ \t]*fail=0/i.test(curBlock)
       const taskActive = existsSync(path.join(root, "tests", "acceptance.md")) && sess.tools.length > 0 && !waveComplete
-      // Positive predicate (§V12): a silent stop with an active task on disk
-      // and a WRITE AFTER THE LAST USER MESSAGE is incomplete by evidence.
-      // The turn scoping is essential: a user asking "what changed?" after a
-      // partial edit must not be auto-resumed. A host error/abort fences the
-      // predicate until a later successful write.
-      const wroteAfterUser = Number.isFinite(sess.lastWriteAt)
-        && (!Number.isFinite(sess.lastUserAt) || sess.lastWriteAt > sess.lastUserAt)
+      // W10 scoping: absence of final-run is not proof of abandonment.
+      // - Class DOC / a user-scoped read-only instruction is a legitimate
+      //   terminal state (C4 audit, evaluation-only, prose).
+      // - Awaiting user approval (period-terminated requests included) is a
+      //   legitimate pause; the old trailing-? check missed most of them.
+      // - The gate marker is turn-scoped: assistant messages AFTER the last
+      //   user message, so a split final answer still counts while an old
+      //   task's gate line cannot immunize a new task.
+      const cls = taskClassOf(curBlock)
+      const readOnlyTask = cls === "DOC" || (typeof core.stopReadOnlyInstruction === "function" && core.stopReadOnlyInstruction(uText))
+      const awaitingUser = typeof core.stopAwaitingUser === "function" ? core.stopAwaitingUser(aTail) : /[?？]\s*$/.test(aTail.trim())
+      const tailQuestion = /[?？]\s*$/.test(aTail.trim())
+      const turnText = aTail + "\n" + assistantTextSince(sess, sess.lastUserAt)
+      const gateMarker = /\[Verification Gate\]/.test(turnText)
+      // Positive task evidence: a write/edit to a NON-evidence path after the
+      // last user message. Writing acceptance.md/log/report only is not
+      // "stopped mid-code".
+      const wroteTaskAfterUser = Number.isFinite(sess.lastUserAt) && sess.tools.some((t) =>
+        t && (t.tool === "write" || t.tool === "edit") && Number.isFinite(t.t) &&
+        t.t >= sess.lastUserAt && t.filePath && !isEvidencePath(root, t.filePath)
+      )
       const errorFence = Number.isFinite(sess.lastErrorAt)
         && !(Number.isFinite(sess.lastWriteAt) && sess.lastWriteAt > sess.lastErrorAt)
-      const positiveIncomplete = !trigger && taskActive && !gateMarker && !tailQuestion
-        && !userStop && !pausedState && !classE && wroteAfterUser && !errorFence
+      const positiveIncomplete = !trigger && taskActive && !readOnlyTask && !awaitingUser
+        && !gateMarker && !userStop && !pausedState && !classE && wroteTaskAfterUser && !errorFence
       if (!trigger && !positiveIncomplete) return
       const effectiveTrigger = trigger || { kind: "incomplete", match: "no-final-run" }
-      const decision = core.stopGuardDecision({ trigger, positiveIncomplete, taskActive, pausedState, classE, errorFence, gateMarker, tailQuestion, userStop, telemetry: hasTelemetry })
+      const decision = core.stopGuardDecision({ trigger, positiveIncomplete, taskActive, readOnlyTask, awaitingUser, pausedState, classE, errorFence, gateMarker, tailQuestion, userStop, telemetry: hasTelemetry })
       if (decision.action === "ignore") return
       if (!sg.armed) return
       sg.armed = false
@@ -1198,11 +1246,19 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     const sess = touchSession(sessionID)
     if (typeof info.id === "string" && typeof info.role === "string") {
       sess.roles[info.id] = info.role
+      if (!sess.msgAt) sess.msgAt = {}
+      if (!Number.isFinite(sess.msgAt[info.id])) sess.msgAt[info.id] = Date.now()
       const ids = Object.keys(sess.roles)
       if (ids.length > 400) delete sess.roles[ids[0]]
+      const mids = Object.keys(sess.msgAt)
+      if (mids.length > 400) delete sess.msgAt[mids[0]]
       if (info.role === "user") {
         sess.lastUserMid = info.id
         sess.lastUserAt = Date.now()
+        // W10 id-less hosts: a genuine user turn is the reset boundary;
+        // otherwise turnChars accumulates for the whole session.
+        sess.turnChars = 0
+        sess.turnCeilingAt = 0
       }
       if (info.role === "assistant") {
         // merge, never overwrite wholesale (review F7): a token-less or
@@ -1228,6 +1284,8 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
   // new turn (turnChars resets — the ceiling counts ONE turn's output).
   const noteMsg = (sess, messageID) => {
     if (typeof messageID !== "string" || !messageID) return
+    if (!sess.msgAt) sess.msgAt = {}
+    if (!Number.isFinite(sess.msgAt[messageID])) sess.msgAt[messageID] = Date.now()
     if (sess.lastMsgID !== messageID) {
       sess.turnChars = 0
       sess.turnCeilingAt = 0
@@ -1291,16 +1349,16 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       const added = cumulative ? Math.max(0, ptext.length - buf.length) : ptext.length
       if (cumulative) {
         store[pid] = capPart(ptext)
-        sess.turnChars = (sess.turnChars || 0) + added
+        if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
       } else if (buf.length + ptext.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL) {
         // byte-equivalent of capText(buf + ptext) WITHOUT materializing it:
         // head(buf) + marker + tail(ptext) — the detectors read the tail and
         // the audit reads head+tail, so nothing observable is lost.
         store[pid] = buf.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + ptext.slice(-TEXT_CAP_TAIL)
-        sess.turnChars = (sess.turnChars || 0) + added
+        if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
       } else {
         store[pid] = capPart(buf + ptext)
-        sess.turnChars = (sess.turnChars || 0) + added
+        if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
       }
       pruneParts(store)
       // D1-④: genuine user input (human user-role text, never a plugin
@@ -1472,9 +1530,11 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     const sess = touchSession(sessionID)
     const reasoning = channel === "reasoning"
     const pid = typeof messageID === "string" && messageID ? messageID : reasoning ? "reasoning" : "text"
-    // session.text.delta events are pure increments in emission order
+    // session.text.delta events are pure increments in emission order.
+    // W10: hidden reasoning is not visible-output runaway — only text counts
+    // toward the ceiling (the reasoning channel still has shape detectors).
     noteMsg(sess, messageID)
-    sess.turnChars = (sess.turnChars || 0) + delta.length
+    if (!reasoning) sess.turnChars = (sess.turnChars || 0) + delta.length
     const store = reasoning ? sess.reasoningParts || (sess.reasoningParts = {}) : sess.textParts
     // rope-append O(1); flatten+cap only on overshoot (per-token capPart
     // re-flattened the whole buffer every delta — SIGTRAP round 2)
@@ -1507,13 +1567,13 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     const added = cumulative ? Math.max(0, joined.length - buf.length) : joined.length
     if (cumulative) {
       store[pid] = capPart(joined)
-      sess.turnChars = (sess.turnChars || 0) + added
+      if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
     } else if (buf.length + joined.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL) {
       store[pid] = buf.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + joined.slice(-TEXT_CAP_TAIL)
-      sess.turnChars = (sess.turnChars || 0) + added
+      if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
     } else {
       store[pid] = capPart(buf + joined)
-      sess.turnChars = (sess.turnChars || 0) + added
+      if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
     }
     pruneParts(store)
     maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", added)
> build · deepseek-v4-pro
[0m$ [0mcd /Users/logan/Documents/DEV/SKILLS/vibeweaver && wc -l scripts/vibeweaver-audit-core.js vibeweaver-audit.js scripts/audit_selftest.mjs
1245 scripts/vibeweaver-audit-core.js
    1865 vibeweaver-audit.js
    3389 scripts/audit_selftest.mjs
    6499 total
> build · deepseek-v4-pro
[0m→ [0mRead scripts/vibeweaver-audit-core.js [90m[offset=600, limit=220][0m
> build · deepseek-v4-pro
[0m→ [0mRead vibeweaver-audit.js [90m[offset=270, limit=120][0m
> build · deepseek-v4-pro
[0m→ [0mRead vibeweaver-audit.js [90m[limit=400, offset=600][0m
> build · deepseek-v4-pro
[0m→ [0mRead vibeweaver-audit.js [90m[limit=160, offset=1080][0m
> build · deepseek-v4-pro
[0m→ [0mRead vibeweaver-audit.js [90m[limit=360, offset=1240][0m
> build · deepseek-v4-pro
[0m→ [0mRead memory/fix_loopguard_false_positives_w10.md 
> build · deepseek-v4-pro
[0m✱ [0mGrep "const msgText|const assistantCorpus|const loopCorpus|function msgText|function assistantCorpus|const stripCodeFences|const isPluginInjected|const capPart" [90min vibeweaver-audit.js · 3 matches[0m
> build · deepseek-v4-pro
[0m→ [0mRead vibeweaver-audit.js [90m[limit=60, offset=1060][0m
> build · deepseek-v4-pro
[0m→ [0mRead vibeweaver-audit.js [90m[limit=80, offset=500][0m
> build · deepseek-v4-pro
[0m→ [0mRead vibeweaver-audit.js [90m[limit=260, offset=1600][0m
> build · deepseek-v4-pro
[0m✱ [0mGrep "lastUserAt|lastUserMid|lastWriteAt|lastErrorAt|msgAt\[|turnCeilingAt|turnChars" [90min vibeweaver-audit.js · 41 matches[0m
> build · deepseek-v4-pro
[0m✱ [0mGrep "sess\.text|\.text =|textParts\[|reasoningParts\[" [90min vibeweaver-audit.js · 12 matches[0m
> build · deepseek-v4-pro
[0m→ [0mRead vibeweaver-audit.js [90m[limit=50, offset=1020][0m
> build · deepseek-v4-pro
[91m[1mError: [0mStep interrupted
I recognize the pasted block — it's the **pre-W10** `loopRecoveryText` runaway prompt (the `65536 bytes` / `STOP emitting` version that this diff replaces with the de-escalated `OUTPUT CEILING` text). That's exactly the "hard-abort + repetition-verdict" wording W10 is softening, and it confirms the self-lock question: neither the old nor the new prompt carries the literal `[Verification Gate]` / `| # | Problem |` marker, so a verbatim echo cannot trip `completionHeuristic`.

Here is the review.

---

## Strengths

- **Runaway de-escalation is genuinely fixed.** The new prompt reframes the 256KB ceiling as a "budget backstop, not a repetition verdict" and drops "STOP emitting", directly addressing the strong-model false-kill the memory records.
- **Visible-text-only ceiling is correct and self-consistent.** `turnChars` is now only incremented on non-reasoning channels (`observePart`/`observeTextDelta`/`ingestFull` all guard `if (!reasoning)`), so hidden reasoning can no longer trip the runaway bound.
- **Self-lock (literal-marker echo) is properly avoided.** Every corrective prompt uses "gate line + completion table" descriptively, never the literal `[Verification Gate]` or `| # | Problem | Research Sources`; `completionHeuristic` (vibeweaver-audit.js:736-739) and `markerFree` (T36b) both stay clean.
- **tool-frequency is correctly opt-in.** `freqOptIn` requires an integer `loopGuardToolFrequencyMin ≥ 4`; the higher-specificity `identical-tool-run` and `noop-bash` detectors remain default-on.

## Issues

### Important

**1. [Bugs] `pass=0/fail=0` now counts as a completed wave — a vacuous final-run escapes both the stop-guard and the RED latch.**
`vibeweaver-audit.js:1169` changed `pass=[1-9]\d*` → `pass=\d+`. Failing scenario: a CODE task (acceptance.md present, 3 criteria) implements one criterion, runs `assert_artifacts.py` in the wrong directory (or fabricates the line), writes `- final-run: --final pass=0/fail=0`, then emits a final message with no `[Verification Gate]` and no trailing `?`. Now `waveComplete` matches → `taskActive=false` → `positiveIncomplete=false`; there is no euphemism/truncation trigger, so `maybeStopGuard` returns at line 1196 (no prompt, no debt). And because no gate line lands in the assistant corpus, `handleIdle` chooses `phase:"mid"` (no RED latch). The task silently escapes every guard. Pre-W10, `pass=[1-9]\d*` refused `pass=0`, so the positive predicate fired. Zero passing assertions is *not* proof of completion; the relaxation reintroduces the exact silent-stop gap the predicate exists to close.

**2. [Bugs] The read-only/DOC/awaiting whitelist suppresses the *euphemism* trigger, not just the positive predicate.**
`scripts/vibeweaver-audit-core.js:736-737` returns `ignore` for `readOnlyTask`/`awaitingUser` whenever `!trunc`, which includes `kind:"euphemism"`. The comment (line 731-734) justifies the whitelist as "absence of final-run is not proof of a stop" — that logic holds only for the positive predicate. For an *explicit* "context exhausted, stopping here" declaration, the whitelist is wrong: `stopEuphemism` is strong evidence of a false stop, and "context exhausted" is not a legal stop even in a DOC/read-only task. Failing scenario: a `Class: DOC` task where the model ends with "I've hit the context limit, stopping here." → euphemism trigger + `readOnlyTask` (`cls==="DOC"`) → `ignore`; pre-W10 this prompted. The `trunc` guard proves the author knew truncation must never be whitelisted, but the same reasoning applies to euphemism.

**3. [Bugs] The entire W10 stop-guard scoping is dead on the v2 adapter (the current host).**
`wroteTaskAfterUser` (vibeweaver-audit.js:1188) requires `Number.isFinite(sess.lastUserAt)`; `uText`/`readOnlyTask` (1180) require `sess.lastUserMid`; the turn-scoped `gateMarker` (1183-1184) requires `sess.roles` via `assistantTextSince` (1093). All three are set only in `observeMessage` (1248/1256-1257), which is invoked solely by the v1 `message.updated` path (1732). The v2 `setup` subscribe loop (1821-1844) listens only for `session.text.delta`/`reasoning.delta`/`message.content.updated`/`skill.activated`/`error`/`status` — never `message.updated`. So on v2: `lastUserAt`/`lastUserMid` are undefined/null, `sess.roles` stays `{}`, `assistantTextSince` returns `""` (the `roles[mid] !== "assistant"` check excludes everything), and `wroteTaskAfterUser` is always `false`. Result: the positive predicate (and its stop-debt journaling for silent stops) is fully disabled on v2 — a regression from the old `wroteAfterUser`, whose `!Number.isFinite(sess.lastUserAt) || …` leg let v2 writes count. The tests (T27e12-e17, T27p) all drive the v1 event shape (`message.updated` with `role:"user"`), so this is invisible to the suite.

### Minor

1. **`isEvidencePath` over-broad** — `vibeweaver-audit.js:1085` excludes the whole `docs/` and `memory/` trees, though the stated intent (line 1079) is to exclude *protocol/report* files (`acceptance.md`, `verification_log.md`, `gate_audit.md`, …). A CODE task whose deliverable is `docs/design.md` or `memory/…` gets its writes classified as evidence and its silent stop is never caught. The filename regex at 1086 already covers the real report files, so the directory-level exclusion is wider than needed.

2. **`stopAwaitingUser` is trivially gameable and over-matches narration** — `scripts/vibeweaver-audit-core.js:650` matches `which (option|approach|path)` and `let me know`, so a report ending "we measured which option is fastest." whitelists the turn, and a model that appends "let me know if you want me to continue." to every stop permanently evades the predicate. The tail-bounded scan helps, but the phrase set has no negation/exclusion for narrative uses.

3. **"Lazy config" is not lazy across calls** — `vibeweaver-audit.js:881-882` caches `cfg` in a per-invocation `let`, so `readConfig()` (existsSync + JSON.parse) still runs once per tool event (`cfgFreqMin`, line 885) and once per delta above 64KB (`cfgCeiling`, line 883), plus a *second* uncached `readConfig()` in `identicalToolRunFinding` (line 907). The comment's hot-path claim holds only for sub-ceiling text deltas.

4. **Soft self-lock: the "incomplete" prompt scripts fabrication** — `scripts/vibeweaver-audit-core.js:768` "emit ONE short message with the skill's completion gate line + final-run now." is not a literal marker (so `markerFree` passes), but it hands a stuck model the exact wording to declare completion without verifying. It's backstopped only if the model *also* emits the literal `[Verification Gate]` so the final audit runs — and even then only on v1 (see Important #3).

5. **`pass=\d+` also accepts `pass=00` / `pass=000`** and the relaxation is undocumented outside the test (`T27e16`); a passing-but-empty `pass=0` is now indistinguishable from a genuine all-pass at the predicate level, compounding Important #1.

## Assessment

**ready-with-fixes.** The loop-guard side (visible-text ceiling, opt-in frequency, prompt de-escalation) is solid and well-tested. The stop-guard side has three false-negative holes — `pass=0` completion (Important #1), euphemism suppression by the scope whitelist (#2), and full dead-scoping on v2 (#3) — that undermine the exact mechanism W10 was meant to harden. All three are mechanical and cheap to fix: require `pass=[1-9]\d*` (or an explicit `allowZeroPass` flag), gate the read-only/awaiting whitelist on `positive` only (not `trigger.kind==="euphemism"`), and populate `lastUserAt`/`lastUserMid`/`roles` from a v2 user event (or fall back to the old `!Number.isFinite(lastUserAt)` leg). I would not merge until #1 and #3 are addressed.
