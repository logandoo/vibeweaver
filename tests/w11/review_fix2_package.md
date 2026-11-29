# W11 scoped re-review 2 — fix range dac89a8..712c31e

## git log
712c31e fix(w11): scope completion to current task, harden v2/bash/read-only paths

## git diff --stat
 VERIFICATION_UPGRADES.md         |   5 +-
 scripts/audit_selftest.mjs       | 139 ++++++++-
 scripts/vibeweaver-audit-core.js |  84 ++++--
 tests/verification_log.md        |   3 +
 tests/w11/green10-selftest.log   | 477 ++++++++++++++++++++++++++++++
 tests/w11/green11-selftest.log   | 477 ++++++++++++++++++++++++++++++
 tests/w11/green12-selftest.log   | 483 +++++++++++++++++++++++++++++++
 tests/w11/green4-compat.log      |  85 ++++++
 tests/w11/green5-compat.log      |  85 ++++++
 tests/w11/green5-sweep.log       |  43 +++
 tests/w11/green6-build.log       | 611 +++++++++++++++++++++++++++++++++++++++
 tests/w11/green6-sweep.log       |  43 +++
 vibeweaver-audit.js              | 193 ++++++++++---
 13 files changed, 2662 insertions(+), 66 deletions(-)

## open findings being re-checked
NEW-1 Critical: whole-turn-slice finalRunEvidence trusted an earlier same-turn Task; guard selected wrong block.
NEW-2 Critical: taskClassOf read the first class in the slice, not the last Task block.
A1/A7 partial: B12 accepted old bound logs (no session floor) and fake manifests.
B1/v2: role-less/v2 used the whole log (stale completed block) and no log re-anchor at idle.
B4: single-quoted questions still whitelisted awaiting.
B5: Chinese completion nudges ("工作完成。继续吗？") and "All done. Continue?" still whitelisted.
B5: "Proceed with the fix?" / "可以继续实现吗？" accepted as awaiting.
B8/v2 gate: role-less scan read the whole text corpus, so an old gate suppressed later euphemism debt.
B10/v2: v2 bash redirects were invisible; v1 parser produced false writes from awk/quoted '>' and cp source.
B11: blanket .html prose let src/app.html hide under DOC.
A9: read-only negation stopped at the first match; document actions (update report/create test plan) misread; 8KB bound not pinned.
B3: read-only invalidated by non-prose data reports (csv/json).
Perf: stampPart scanned the full buffer on every delta.
Compliance: prompt hardcoded --existing; VERIFICATION_UPGRADES still said gate "anywhere".
Compliance: acceptance #10 final assert/final-run evidence absent at prior head.

## diff -U10
diff --git a/VERIFICATION_UPGRADES.md b/VERIFICATION_UPGRADES.md
index da3fa64..deaa113 100644
--- a/VERIFICATION_UPGRADES.md
+++ b/VERIFICATION_UPGRADES.md
@@ -673,24 +673,23 @@ session is never aborted after a completed turn):
   discussion not a declaration, a single hit must carry cessation intent or
   end the message), OR that message ended with `finish: "length"`
   (output-limit truncation ≠ completion — host bug class opencode#40146),
   OR the **positive on-disk predicate**: `acceptance.md` exists, the current
   block has no trusted `final-run`, the turn-scoped assistant text has no
   `[Verification Gate]` emitted after the last task write, a write/edit to a NON-evidence task file occurred
   after the last user message, and no whitelist holds. No euphemism needed —
   this is the silent-stop leg. Absence of final-run alone is NOT proof of
   abandonment (COV-11): DOC/read-only/awaiting-user are exempt. Error/abort
   fences until a later write; a Q&A turn after the write does not fire;
-- NO terminal-state whitelist entry, scoped so history cannot immunize the
+- NO terminal-state whitelist entry, history cannot immunize the
   present: paused_state written this session · Class-E in decisions.md this
-  session · `[Verification Gate]` anywhere in assistant text after the last
-  user message · explicit user stop (directive-shaped, negation-excluded,
+  session · `[Verification Gate]` after the last user message and last task write · explicit user stop (directive-shaped, negation-excluded,
   plugin prompts stripped first). The read-only/DOC and awaiting-user
   exemptions apply ONLY to the positive (no-euphemism) leg: an explicit
   "context exhausted" claim or a truncated turn still prompts.
 - telemetry (v1 `message.updated` info — spike W0): with audit.json
   `contextLimitTokens` set, the corrective quotes the measured fill
   (`fill ≈ (input + cache.read) / limit`, one-turn-stale, stated as such;
   fill ≥ 90% softens to "consolidate NOW" — the prompt never accuses a claim
   the measurement supports); unset → the prompt restates the legal stops
   WITHOUT a fill claim — the trigger never depends on telemetry;
 - budget 2/session (audit.json `stopGuardMaxInterventions`), exhausted =
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index 03d11fb..c2e144b 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -8,21 +8,21 @@
 // informational (printed, not failed) — it exists to tune regexes.
 
 import { execFileSync } from "node:child_process"
 import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs"
 import os from "node:os"
 import { pathToFileURL } from "node:url"
 import path from "node:path"
 
 const AUDIT_MODULE = path.resolve(import.meta.dirname, "..", "vibeweaver-audit.js")
 const CORE_MODULE = path.resolve(import.meta.dirname, "vibeweaver-audit-core.js")
-const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopAwaitingUser, stopReadOnlyInstruction, stopGuardDecision, stopGuardPrompt, currentLogBlock, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
+const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopAwaitingUser, stopReadOnlyInstruction, stopGuardDecision, stopGuardPrompt, currentLogBlock, currentEvidenceBlock, finalRunEvidence, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
 // Dual-compat module surface: current plugin default-exports { id, server, setup };
 // fall back to the legacy named export when testing an older copy.
 const auditModule = await import(pathToFileURL(AUDIT_MODULE))
 const VibeweaverAudit = auditModule.VibeweaverAudit || (auditModule.default && auditModule.default.server)
 
 const TMP = "/tmp/vibeweaver-audit-test"
 const results = []
 let failures = 0
 let skips = 0
 
@@ -2132,20 +2132,30 @@ if (existsSync(calibDir)) {
   const b12o = b12Case("t26-b12-one-line", LOG_HEAD + "- final-run: --final — pass=19/fail=0 assert_artifacts.py: all 30 checks pass\n")
   rec("T26b4 one-line final-run + assert text → B12 BAD (forged shape)", b12o && b12o.verdict === "BAD", b12o ? b12o.verdict : "missing")
   const b12z = b12Case("t26-b12-zero-checks", LOG_HEAD + "- assert-run: assert_artifacts.py: all 0 checks pass\n" + FR)
   rec("T26b5 `all 0 checks pass` is not evidence → B12 BAD", b12z && b12z.verdict === "BAD", b12z ? b12z.verdict : "missing")
   const b12l = b12Case("t26-b12-bound-log", LOG_HEAD + "- final-run: --final — pass=19/fail=0 log=tests/run.log\n", (root) => write(root, "tests/run.log", "assert_artifacts.py: all 19 checks pass (exit 0)\n"))
   rec("T26b6 final-run bound to a fresh assert log → B12 OK", b12l && b12l.verdict === "OK", b12l ? b12l.verdict : "missing")
   const b12dir = b12Case("t26-b12-dir-log", LOG_HEAD + "- final-run: --final — pass=19/fail=0 log=tests\n")
   rec("T26b7 final-run bound to a directory → B12 BAD", b12dir && b12dir.verdict === "BAD", b12dir ? b12dir.verdict : "missing")
   const b12last = b12Case("t26-b12-last-fail", LOG_HEAD + "- assert-run: assert_artifacts.py: all 19 checks pass\n" + FR + "- final-run: --final — pass=0/fail=2\n")
   rec("T26b8 later failing final-run wins over an earlier bound one → B12 BAD", b12last && b12last.verdict === "BAD", b12last ? b12last.verdict : "missing")
+  const b12old = b12Case("t26-b12-old-log", LOG_HEAD + "- final-run: --final — pass=19/fail=0 log=tests/run.log\n", (root) => {
+    write(root, "tests/run.log", "assert_artifacts.py: all 19 checks pass (exit 0)\n")
+    const old = new Date(500)
+    utimesSync(path.join(root, "tests", "run.log"), old, old)
+  })
+  rec("T26b9 artifact older than the session → B12 BAD", b12old && b12old.verdict === "BAD", b12old ? b12old.verdict : "missing")
+  const b12fake = b12Case("t26-b12-fake-manifest", LOG_HEAD + "- seal: fabricated\n" + FR, (root) => {
+    write(root, "tests/evidence_manifest.json", JSON.stringify({ version: 1, files: { "tests/x.log": { sha256: "a".repeat(64), size: 1 } }, code_fingerprint: "b".repeat(64) }))
+  })
+  rec("T26b10 manifest with unverifiable hashes → B12 BAD", b12fake && b12fake.verdict === "BAD", b12fake ? b12fake.verdict : "missing")
 
   // T26c: final-run only in a PRIOR task block ≠ current-block evidence (scoping)
   const root26c = newFixture("t26-b12-stale-block")
   scaffoldComplete(root26c)
   write(root26c, "tests/verification_log.md", [
     "## Task: old | 2026-09-01",
     "- iter 1 PASS: all",
     "- final-run: --final — pass=19/fail=0",
     "",
     "## Task: new | 2026-09-28",
@@ -2225,20 +2235,30 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   const blk2 = typeof currentLogBlock === "function"
     ? currentLogBlock("## Task: old\n- iter 1 PASS: x\n- final-run: --final — pass=1/fail=0\n## Task: new\n- Baseline verified GREEN\n")
     : ""
   rec("T27c16 currentLogBlock prefers a new Task block over the old final-run",
     /Baseline verified GREEN/.test(blk2) && !/final-run/.test(blk2), blk2.slice(0, 100))
   const blk3 = typeof currentLogBlock === "function"
     ? currentLogBlock("## Task: old\n- iter 1 PASS: x\n- final-run: --final — pass=1/fail=0\n## Verification Log — new wave\n- iter 2 PASS: y\n")
     : ""
   rec("T27c17 newer non-Task iter block beats an older completed Task",
     /iter 2 PASS/.test(blk3) && !/final-run/.test(blk3), blk3.slice(0, 100))
+  const eb1 = typeof currentEvidenceBlock === "function"
+    ? currentEvidenceBlock("- assert-run: assert_artifacts.py: all 3 checks pass\n- final-run: --final — pass=3/fail=0\n## Notes\ntrailing prose\n")
+    : ""
+  rec("T27c17b mid-block final-run survives a trailing Notes heading",
+    /final-run/.test(eb1) && !/Notes/.test(eb1), eb1.slice(0, 100))
+  const eb2 = typeof currentEvidenceBlock === "function"
+    ? currentEvidenceBlock("## Task: one\n- assert-run: assert_artifacts.py: all 3 checks pass\n- final-run: --final — pass=3/fail=0\n## Task: two\n- iter 1 FAIL: x | diagnosis: d\n")
+    : ""
+  rec("T27c17c a later Task block displaces the earlier completed one",
+    /Task: two/.test(eb2) && !/final-run/.test(eb2), eb2.slice(0, 100))
   // W10: positive predicate must not fire for read-only / awaiting-user turns.
   dExpect("T27c18 read-only task + positive → ignore",
     { ...base, trigger: null, positiveIncomplete: true, readOnlyTask: true }, "ignore")
   dExpect("T27c19 awaiting-user turn + positive → ignore",
     { ...base, trigger: null, positiveIncomplete: true, awaitingUser: true }, "ignore")
   dExpect("T27c20 CODE positive still prompts",
     { ...base, trigger: null, positiveIncomplete: true }, "prompt")
   const au = typeof stopAwaitingUser === "function" ? stopAwaitingUser : () => false
   rec("T27c21 awaiting detector: trailing question", au("Should I proceed?") === true, String(au("Should I proceed?")))
   rec("T27c22 awaiting detector: period-terminated approval request", au("Please confirm before I proceed.") === true, String(au("Please confirm before I proceed.")))
@@ -2282,21 +2302,43 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     ro("This is a read-only review; afterwards rewrite the parser.") === false, String(ro("This is a read-only review; afterwards rewrite the parser.")))
   rec("T27c55 read-only detector: 'Fix nothing.' stays read-only",
     ro("Review only. Fix nothing.") === true, String(ro("Review only. Fix nothing.")))
   rec("T27c56 read-only detector: 修复不在范围内 stays read-only",
     ro("仅评估。修复不在范围内。") === true, String(ro("仅评估。修复不在范围内。")))
   rec("T27c57 read-only detector: adding findings to a report is not implementation",
     ro("Only review the diff; add your findings to the report.") === true, String(ro("Only review the diff; add your findings to the report.")))
   rec("T27c58 read-only detector: modal 'you should implement' overrides read-only",
     ro("Do not modify code; you should implement the fix in src/cache.ts.") === false, String(ro("Do not modify code; you should implement the fix in src/cache.ts.")))
   rec("T27c59 read-only detector: long brief beyond 8KB still exempts",
-    ro("仅评估，不修改。\n" + "背景说明。".repeat(1200)) === true, "long-brief-8k")
+    ro("仅评估，不修改。\n" + "背景说明。".repeat(2000)) === true, "long-brief-10k")
+  rec("T27c60 read-only detector: a later affirmative verb defeats a negated first match",
+    ro("Fix nothing. Implement the parser.") === false, String(ro("Fix nothing. Implement the parser.")))
+  rec("T27c61 read-only detector: negated 'do not add code' stays read-only",
+    ro("Only review; do not add code.") === true, String(ro("Only review; do not add code.")))
+  rec("T27c62 read-only detector: 'update the report' is a document action",
+    ro("Only review; update the report.") === true, String(ro("Only review; update the report.")))
+  rec("T27c63 read-only detector: 'afterwards apply the patch' overrides",
+    ro("Only review; afterwards apply the patch.") === false, String(ro("Only review; afterwards apply the patch.")))
+  rec("T27c64 read-only detector: 不要修改现有代码 is read-only",
+    ro("不要修改现有代码。") === true, String(ro("不要修改现有代码。")))
+  rec("T27c65 awaiting detector: single-quoted question is not a request",
+    au("The log says 'Should I proceed?' — I did.") === false, String(au("The log says 'Should I proceed?' — I did.")))
+  rec("T27c66 awaiting detector: 'All done. Continue?' is a nudge",
+    au("All done. Continue?") === false, String(au("All done. Continue?")))
+  rec("T27c67 awaiting detector: 'The work is complete. Proceed?' is a nudge",
+    au("The work is complete. Proceed?") === false, String(au("The work is complete. Proceed?")))
+  rec("T27c68 awaiting detector: 工作完成。继续吗？ is a nudge",
+    au("工作完成。继续吗？") === false, String(au("工作完成。继续吗？")))
+  rec("T27c69 awaiting detector: 'Proceed with the fix?' is not a bare request",
+    au("Proceed with the fix?") === false, String(au("Proceed with the fix?")))
+  rec("T27c70 awaiting detector: 'Can we proceed?' is awaiting",
+    au("Can we proceed?") === true, String(au("Can we proceed?")))
   rec("T27c33 awaiting detector: 'let me know' sign-off is not awaiting", au("Implementation complete. Let me know if you need anything else.") === false, String(au("Implementation complete. Let me know if you need anything else.")))
   rec("T27c34 awaiting detector: 'which path' narrative is not awaiting", au("The parser decides which path to follow for nested imports.") === false, String(au("The parser decides which path to follow for nested imports.")))
   rec("T27c35 awaiting detector: waiting on your decision is awaiting", au("Waiting on your decision about the schema.") === true, String(au("Waiting on your decision about the schema."))
   )
   rec("T27c36 awaiting detector: 麻烦确认 is awaiting", au("麻烦确认一下是否可以覆盖现有配置。") === true, String(au("麻烦确认一下是否可以覆盖现有配置。")))
   dExpect("T27c37 DOC euphemism is still a false stop → prompt",
     { ...base, trigger: trig, readOnlyTask: true }, "prompt")
   dExpect("T27c38 awaiting euphemism is still a false stop → prompt",
     { ...base, trigger: trig, awaitingUser: true }, "prompt")
 
@@ -2474,20 +2516,22 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
         await ev("message.updated", { sessionID: sid, info: asst("m0") })
         await ev("message.part.updated", { sessionID: sid, part: { id: "p0", messageID: "m0", type: "text", text: "[Verification Gate] Verifier: direct-read | Class: CODE | assert_artifacts.py: pass=3/fail=0" } })
       } else {
         await ev("message.updated", { sessionID: sid, info: asst("m0") })
       }
       const writePath = path.join(root, opts.file || "src/a.ts")
       if (opts.statusOnlyWrite) {
         await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "completed" } } })
       } else if (opts.bashWrite) {
         await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "bash", state: { status: "completed", input: { command: `cat > ${writePath} <<'EOF'\nexport const x = 1\nEOF` } } } })
+      } else if (opts.bashOnlyCommand) {
+        await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "bash", state: { status: "completed", input: { command: opts.bashOnlyCommand } } } })
       } else {
         if (opts.pendingWrite) await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "write", state: { status: "running", input: { filePath: writePath } } } })
         await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "write", state: { status: "completed", input: { filePath: writePath } } } })
       }
       if (opts.fillerWrites) {
         for (let i = 0; i < opts.fillerWrites; i++) {
           await ev("message.part.updated", { sessionID: sid, part: { id: `f${i}`, messageID: "m0", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root, "docs", `f${i}.md`) } } } })
         }
       }
       if (opts.growGate) {
@@ -2550,20 +2594,34 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     // W11: sticky code-write flag survives >50 prose writes.
     const filler = await runStopCase("t27-w11-filler", LOG_DOC, "Implement the deferred feature.", "Done.", { file: "src/a.ts", fillerWrites: 55 })
     rec("T27e35 code write + 55 prose writes still trips the DOC cross-check", filler.prompts.length === 1, `prompts=${filler.prompts.length}`)
     // W11 P0-2: a shorter log rewrite must not resurrect an old final-run.
     const oldLog = LOG_CODE + "- assert-run: assert_artifacts.py: all 3 checks pass (exit 0)\n" + "- final-run: --final — pass=3/fail=0\n" + "- padding: " + "x".repeat(200) + "\n"
     const rewrite = await runStopCase("t27-w11-log-rewrite", oldLog, "Implement B.", "Done.", {
       preUserLog: true, file: "src/b.ts",
       rewriteLog: "## Task: old\n- assert-run: assert_artifacts.py: all 3 checks pass (exit 0)\n- final-run: --final — pass=3/fail=0\n",
     })
     rec("T27e36 shorter log rewrite does not resurrect the old final-run → prompt", rewrite.prompts.length === 1, `prompts=${rewrite.prompts.length}`)
+    // W11 re-review: a same-turn prior Task block must not authenticate a later one.
+    const twoTasks = await runStopCase("t27-w11-two-tasks", LOG_CODE + ASSERT_OK + "- final-run: --final — pass=3/fail=0\n## Task: second\n", "Implement B.", "Done.", { file: "src/b.ts" })
+    rec("T27e38 prior same-turn Task final-run does not exempt a later Task → prompt", twoTasks.prompts.length === 1, `prompts=${twoTasks.prompts.length}`)
+    const classOrder = await runStopCase("t27-w11-class-order", "## Task: docs\n- class: DOC — prose\n## Task: code\n- class: CODE — logic\n", "Implement the fix.", "Done.", { statusOnlyWrite: true })
+    rec("T27e39 class comes from the LAST task block (DOC→CODE) → prompt", classOrder.prompts.length === 1, `prompts=${classOrder.prompts.length}`)
+    // W11 re-review: shell comparisons/quoted '>' and /tmp targets are not writes.
+    const awk = await runStopCase("t27-w11-bash-awk", LOG_CODE, "仅评估，不修改。", "Done.", { bashOnlyCommand: "awk '$1 > 2 {print}' tests/data.txt" })
+    rec("T27e40 awk comparison is not a bash write → no prompt", awk.prompts.length === 0, `prompts=${awk.prompts.length}`)
+    const cpTmp = await runStopCase("t27-w11-bash-cp", LOG_CODE, "仅评估，不修改。", "Done.", { bashOnlyCommand: "cp -r src /tmp/backup" })
+    rec("T27e41 cp to /tmp is not a project write → no prompt", cpTmp.prompts.length === 0, `prompts=${cpTmp.prompts.length}`)
+    const htmlDoc = await runStopCase("t27-w11-doc-src-html", LOG_DOC, "Implement the UI.", "Done.", { file: "src/app.html" })
+    rec("T27e42 DOC claim + src/app.html write → prompt", htmlDoc.prompts.length === 1, `prompts=${htmlDoc.prompts.length}`)
+    const dataReport = await runStopCase("t27-w11-readonly-csv", LOG_CODE, "仅评估，不修改。", "The audit table is ready.", { file: "findings.csv" })
+    rec("T27e43 read-only audit + csv report → no prompt", dataReport.prompts.length === 0, `prompts=${dataReport.prompts.length}`)
     // W11 P1-1/P1-2 integration controls.
     const quotedRo = await runStopCase("t27-w11-quoted-ro", LOG_CODE, '上一版说“仅评估，不修改”，但现在实现 X。', "Done.")
     rec("T27e30 quoted historical read-only does not exempt a current implement turn", quotedRo.prompts.length === 1, `prompts=${quotedRo.prompts.length}`)
     const continueQ = await runStopCase("t27-w11-continue-q", LOG_CODE, "Implement the fix.", "Done. Continue?")
     rec("T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn", continueQ.prompts.length === 1, `prompts=${continueQ.prompts.length}`)
     const shouldQ = await runStopCase("t27-w11-should-q", LOG_CODE, "Implement the fix.", "Should I proceed?")
     rec("T27e32 'Should I proceed?' whitelists an awaiting-user turn", shouldQ.prompts.length === 0, `prompts=${shouldQ.prompts.length}`)
   }
 
   // ---- W10: v2 has no message roles; the positive leg must still journal
@@ -2699,20 +2757,97 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     let debt = []
     try {
       const st = JSON.parse(readFileSync(path.join(rootV2g, ".vibeweaver", "audit-state.json"), "utf8"))
       debt = (st.roots && st.roots[rootV2g] && st.roots[rootV2g].stopDebt) || []
     } catch {
       /* no state */
     }
     rec("T27e37 v2 last-message gate whitelists the turn (no debt)", debt.length === 0, `debt=${JSON.stringify(debt).slice(0, 120)}`)
   }
 
+  // ---- W11 re-review: v2 boundaries — an old completed block, an old gate,
+  // and a bash redirect must not suppress the current turn's debt. ----
+  {
+    const mkV2 = async (name, log) => {
+      const root = newFixture(name)
+      write(root, "tests/verification_log.md", log)
+      write(root, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
+      const q = []
+      let waiting = null
+      const bus = {
+        subscribe() {
+          return {
+            [Symbol.asyncIterator]() { return this },
+            next() {
+              if (q.length) return Promise.resolve({ done: false, value: q.shift() })
+              return new Promise((res) => { waiting = () => res(q.length ? { done: false, value: q.shift() } : { done: true }) })
+            },
+            return() { return Promise.resolve({ done: true }) },
+          }
+        },
+        emit(e) { q.push(e); if (waiting) { const w = waiting; waiting = null; w() } },
+      }
+      const hooks = {}
+      const ctx = {
+        location: { directory: root },
+        tool: { hook: async (name, fn) => { hooks[name] = fn; return { dispose: async () => {} } } },
+        event: { subscribe: () => bus.subscribe() },
+        session: { interrupt: async () => {}, prompt: async () => {} },
+      }
+      await auditModule.default.setup(ctx)
+      const debt = async () => {
+        try {
+          const st = JSON.parse(readFileSync(path.join(root, ".vibeweaver", "audit-state.json"), "utf8"))
+          return (st.roots && st.roots[root] && st.roots[root].stopDebt) || []
+        } catch { return [] }
+      }
+      return { root, bus, hooks, debt }
+    }
+    const oldBlock = "## Task: old\n- class: CODE — logic\n- assert-run: assert_artifacts.py: all 3 checks pass (exit 0)\n- final-run: --final — pass=3/fail=0\n"
+    {
+      const h = await mkV2("t27-w11-v2-stale-block", oldBlock)
+      h.bus.emit({ type: "session.skill.activated", data: { sessionID: "ses_v2old", name: "vibeweaver" } })
+      await h.hooks["execute.before"]({ tool: "write", sessionID: "ses_v2old", messageID: "m1", id: "t1", input: { filePath: path.join(h.root, "src", "a.ts") } })
+      await h.hooks["execute.after"]({ tool: "write", sessionID: "ses_v2old", status: "completed", id: "t1", result: { output: "ok" } })
+      h.bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_v2old", messageID: "m1", content: [{ type: "text", text: "Done." }] } })
+      h.bus.emit({ type: "session.status", data: { sessionID: "ses_v2old", status: { type: "idle" } } })
+      await new Promise((r) => setTimeout(r, 80))
+      const d = await h.debt()
+      rec("T27e44 v2 old completed block does not exempt a new task → debt", d.some((x) => x.kind === "incomplete"), `debt=${JSON.stringify(d).slice(0, 120)}`)
+    }
+    {
+      const h = await mkV2("t27-w11-v2-bash", "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n")
+      h.bus.emit({ type: "session.skill.activated", data: { sessionID: "ses_v2bash", name: "vibeweaver" } })
+      await h.hooks["execute.before"]({ tool: "bash", sessionID: "ses_v2bash", messageID: "m1", id: "t1", input: { command: `cat > ${path.join(h.root, "src", "a.ts")} <<'EOF'\nexport const x = 1\nEOF` } })
+      await h.hooks["execute.after"]({ tool: "bash", sessionID: "ses_v2bash", status: "completed", id: "t1", result: { output: "" } })
+      h.bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_v2bash", messageID: "m1", content: [{ type: "text", text: "Done." }] } })
+      h.bus.emit({ type: "session.status", data: { sessionID: "ses_v2bash", status: { type: "idle" } } })
+      await new Promise((r) => setTimeout(r, 80))
+      const d = await h.debt()
+      rec("T27e45 v2 bash redirect write → debt", d.some((x) => x.kind === "incomplete"), `debt=${JSON.stringify(d).slice(0, 120)}`)
+    }
+    {
+      const h = await mkV2("t27-w11-v2-old-gate", "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n")
+      h.bus.emit({ type: "session.skill.activated", data: { sessionID: "ses_v2gateold", name: "vibeweaver" } })
+      await h.hooks["execute.before"]({ tool: "bash", sessionID: "ses_v2gateold", messageID: "m0", id: "t0", input: { command: "ls" } })
+      await h.hooks["execute.after"]({ tool: "bash", sessionID: "ses_v2gateold", status: "completed", id: "t0", result: { output: "" } })
+      h.bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_v2gateold", messageID: "m1", content: [{ type: "text", text: "[Verification Gate] Verifier: direct-read | Class: CODE | assert_artifacts.py: pass=3/fail=0" }] } })
+      h.bus.emit({ type: "session.status", data: { sessionID: "ses_v2gateold", status: { type: "idle" } } })
+      await new Promise((r) => setTimeout(r, 80))
+      h.bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_v2gateold", messageID: "m2", content: [{ type: "text", text: "上下文快耗尽了，先到这里。" }] } })
+      h.bus.emit({ type: "session.status", data: { sessionID: "ses_v2gateold", status: { type: "idle" } } })
+      await new Promise((r) => setTimeout(r, 80))
+      const d = await h.debt()
+      rec("T27e46 old v2 gate does not suppress a later euphemism debt", d.some((x) => x.kind === "euphemism"), `debt=${JSON.stringify(d).slice(0, 120)}`)
+    }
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
index 6769fa5..b0b1dfd 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -629,20 +629,24 @@ const STOP_CESSATION_RES = [
 // Quoted spans (code, tests, citations) never count as a declaration.
 // Straight SINGLE quotes are NOT stripped — they'd eat contractions
 // ("We've hit the context limit, so I'll stop").
 function stripQuotedSpans(s) {
   return s
     .replace(/```[\s\S]*?```/g, " ")
     .replace(/`[^`\n]*`/g, " ")
     .replace(/"[^"\n]*"/g, " ")
     .replace(/“[^”\n]*”/g, " ")
     .replace(/「[^」\n]*」/g, " ")
+    // W11 re-review: quoted questions/single-quoted spans are data too. Only
+    // strip a real quoted phrase (>=8 chars), never a contraction (don't).
+    .replace(/(^|[^A-Za-z])'([^'\n]{8,})'(?!\w)/g, "$1 ")
+    .replace(/‘[^’\n]*’/g, " ")
 }
 
 // W10: a legitimate "I need the user" turn is not a false stop. Trailing
 // punctuation is only one shape; agents routinely end approval requests with
 // a period ("Please confirm before I proceed."). Keep the scan bounded to the
 // tail so a question earlier in a long report cannot immunize the present.
 // W11 P1-2: a trailing question is not automatically "awaiting the user".
 // "Done. Continue?" is a nudge after a claimed completion and must not
 // immunise an incomplete CODE turn; only a question addressed to the user /
 // asking for a decision counts.
@@ -655,48 +659,58 @@ export function stopAwaitingUser(text) {
   // Imperative/direct-request shapes only. Sign-offs ("let me know if you
   // need anything else") and narrative ("which path the parser follows")
   // must NOT immunize an incomplete CODE turn.
   if (/((please|pls)\s+(confirm|approve|authorize|choose|decide)\b|(请|麻烦|需要你|需要您)(确认|批准|指示|选择|回复)|(waiting|blocked)\s+(on|for)\s+(your|user)\s+(decision|approval|confirmation|input|response)|(need|require)\s+your\s+(approval|confirmation|input|decision)|let me know if you (want|would like) me to (continue|proceed)|should (i|we)\s+|would you like me to\s+|which (option|approach|path) (should|do you|would you))/i.test(tail)) return true
   if (!/[?？]\s*$/.test(tail)) return false
   // Last interrogative sentence: require a second-person addressee, a
   // decision cue, or a direct proceed/continue question. A bare question
   // after a completion claim ("Done. Continue?") is a nudge, not a pause.
   const q = tail.split(/[。.!！?？\n]/).map((s) => s.trim()).filter(Boolean).pop() || ""
   if (!q) return false
-  const completionClaim = /(?:^|[.!?。！？]\s*)(?:done|complete|completed|finished|完成|已完成)\b/i.test(raw)
-  const bareProceed = /^(?:continue|proceed|go ahead)\b/i.test(q)
+  const head = raw.replace(/[?？]\s*$/, "")
+  const completionClaim =
+    /(?:^|[.!?。！？]\s*)(?:all\s+)?(?:done|complete|completed|finished)\b/i.test(head) ||
+    /\b(?:work|task|everything)\s+is\s+(?:done|complete|completed|finished)\b/i.test(head) ||
+    /(?:完成|已完成|做完了|全部完成|工作完成)/.test(head)
+  const bareProceed = /^(?:continue|proceed|go ahead)(?:\s+now)?$/i.test(q)
   const bareProceedCn = /^(?:继续|是否继续|要不要继续|可以继续)(?:吗|么)?$/.test(q)
   if ((bareProceed || bareProceedCn) && completionClaim) return false
-  return /(\byou\b|\byour\b|\byours\b|\byourself\b|请|您|你|需要|要不要|是否|可以|继续|should (i|we)|shall (i|we)|may i|can i|could i|would you|do you want|want me to|which (option|approach|path).*(should|would|do you)|ready to proceed|any objections|proceed with|go ahead|soll ich|continúo|続けますか)/i.test(q)
+  return /(\byou\b|\byour\b|\byours\b|\byourself\b|请|您|你|需要|要不要|是否|should (i|we)|shall (i|we)|may (i|we)|can (i|we)|could i|would you|do you want|want me to|which (option|approach|path).*(should|would|do you)|ready to proceed|any objections|go ahead|soll ich|continúo|続けますか)/i.test(q)
     || bareProceed || bareProceedCn
 }
 
 // W11 P1-1: read-only scope is a user instruction, not any occurrence of the
 // word. Strip quoted spans first (a quoted historical "仅评估" is data), scan
 // a bounded head+tail of long briefs, and let an affirmative implementation
 // verb elsewhere in the brief override a read-only phrase.
-const READONLY_RES = /((仅|只)(做|是|需|要)?(评估|审计|评审|分析|检查)|(不要|请勿|别)(修改|改|动)(任何)?(代码|实现|源码|文件)|(请勿|不要|别)修改[，,。.!！]|不改代码|(只读|read[- ]?only)\s*(任务|task|scope|审计|评审|评估|检查|audit|review|evaluation|analysis|inspection)|\b(only|just)\s+(evaluate|review|audit|analy[sz]e|inspect)\b|\b(review|audit|evaluation|analysis)\s+only\b|do not (modify|change|edit|rewrite) (any )?(code|implementation|source)|do not (modify|change|edit)[.!]?\s*$|don'?t touch (the )?code|no code changes)/i
-// Affirmative implementation intent: the verb starts a clause or follows a
-// modal/sequencing word. Negated forms ("不修改", "do not change", "Fix
-// nothing") are filtered after the match.
-const IMPL_VERB_RE = /(?:^|[，,。.;；!?！？\n]\s*|\b(?:please|now|then|and|but|also|should|must|need to|will|can|could|would|afterwards|later)\s+|(?:请|现在|然后|并且|还要|再|需要|应当|应该|随后|之后|接下来)\s*)(?:implement|fix|refactor|rewrite|modify|change|update|develop|port|migrate|patch|harden|upgrade|remove|delete|replace|convert|build)\b|\b(?:add|create)\s+(?:a\s+|the\s+|your\s+)?(?:feature|endpoint|test|field|function|method|class|module|route|api|support|code|implementation|fix)\b|(?:^|[，,。.;；!?！？\n]\s*|(?:请|现在|然后|并且|还要|再|需要|应当|应该|随后|之后|接下来)\s*)(?:实现|修复|新增|重构|重写|改写|修改|删除|替换|升级|扩展|开发|移植|改造|更新|编写|落地)/i
+const READONLY_RES = /((仅|只)(做|是|需|要)?(评估|审计|评审|分析|检查)|(不要|请勿|别)(修改|改|动)(任何|现有|已有|当前)?[^，,。.\n]{0,6}(代码|实现|源码|文件)|(请勿|不要|别)修改[，,。.!！]|不改代码|(只读|read[- ]?only)\s*(任务|task|scope|审计|评审|评估|检查|audit|review|evaluation|analysis|inspection)|\b(only|just)\s+(evaluate|review|audit|analy[sz]e|inspect)\b|\b(review|audit|evaluation|analysis)\s+only\b|do not (modify|change|edit|rewrite) (any )?(code|implementation|source)|do not (modify|change|edit)[.!]?\s*$|don'?t touch (the )?code|no code changes)/i
+// Affirmative implementation intent. Generic code verbs match at a clause
+// start / after a modal or sequencing word; document actions (update the
+// report, add findings, create a test plan) do not match. Negated matches
+// are filtered per-match, not by stopping at the first one.
+const IMPL_GENERIC_RE = /(?:^|[，,。.;；!?！？\n]\s*|\b(?:please|now|then|and|but|also|should|must|need to|will|can|could|would|afterwards|later)\s+|(?:请|现在|然后|并且|还要|再|需要|应当|应该|随后|之后|接下来)\s*)(?:implement|fix|refactor|rewrite|patch|harden|develop|port|migrate|build)\b|(?:^|[，,。.;；!?！？\n]\s*|(?:请|现在|然后|并且|还要|再|需要|应当|应该|随后|之后|接下来)\s*)(?:实现|修复|重构|重写|改写|开发|移植|改造|升级|扩展|补丁)/gi
+const IMPL_OBJECT_RE = /(?:^|[，,。.;；!?！？\n]\s*|\b(?:please|now|then|and|but|also|should|must|need to|will|can|could|would|afterwards|later)\s+|(?:请|现在|然后|并且|还要|再|需要|应当|应该|随后|之后|接下来)\s*)(?:modify|change|update|remove|delete|replace|convert|add|create|apply|write)\s+(?:a\s+|the\s+|your\s+)?(?:code|implementation|source|parser|module|class|function|method|endpoint|api|route|component|service|logic|schema|database|migration|bug|fix|patch|diff|file|script)\b|(?:^|[，,。.;；!?！？\n]\s*|(?:请|现在|然后|并且|还要|再|需要|应当|应该|随后|之后|接下来)\s*)(?:修改|删除|替换|添加|更新|新增|编写|落地)\s*(?:代码|实现|源码|文件|函数|模块|类|接口|路由|组件|数据库|逻辑|配置|功能)/gi
 
 export function stopReadOnlyInstruction(text) {
   if (!text || typeof text !== "string") return false
   const bounded = text.length > 8192 ? text.slice(0, 4096) + "\n" + text.slice(-4096) : text
   const t = stripQuotedSpans(bounded)
   if (!READONLY_RES.test(t)) return false
-  const m = t.match(IMPL_VERB_RE)
-  if (!m) return true
-  const after = t.slice(m.index + m[0].length, m.index + m[0].length + 48)
-  if (/^\s*(?:nothing|none|no\b|not\b|n't\b|不在(?:本次)?范围|无需|不需要|不是|不做)/i.test(after)) return true
-  return false
+  const matches = [...t.matchAll(IMPL_GENERIC_RE), ...t.matchAll(IMPL_OBJECT_RE)]
+  if (!matches.length) return true
+  const negated = (m) => {
+    const before = t.slice(Math.max(0, m.index - 24), m.index)
+    if (/(?:not|n't|never|no need to|don't|do not|不要|请勿|别|无需|不需要|不是)\s*$/i.test(before)) return true
+    const after = t.slice(m.index + m[0].length, m.index + m[0].length + 48)
+    return /^\s*(?:nothing|none|no\b|not\b|n't\b|不在(?:本次)?范围|无需|不需要|不是|不做)/i.test(after)
+  }
+  return matches.every(negated)
 }
 
 // Returns { kind: "euphemism", match } | null. Scans the tail only.
 // Meta-guard (review F2): quoted spans are stripped first; ≥2 DISTINCT
 // pattern hits = a discussion OF the pattern, not a stop; a single hit must
 // carry cessation intent or end within 120 chars of the tail's end.
 export function stopEuphemism(text) {
   if (!text || typeof text !== "string") return null
   const tail = stripQuotedSpans(text.slice(-4096))
   let hit = null
@@ -733,20 +747,38 @@ export function currentLogBlock(logText) {
   let selected = ""
   for (const b of blocks) {
     // A newer iter-bearing section (`## Verification Log …`, `## Correction`)
     // must beat an older completed Task block; a trailing non-iter `## Notes`
     // must not beat it. Single positional cursor, not Task-first priority.
     if (/^## Task\b/m.test(b) || /^- iter \d+ (?:PASS|FAIL)\b/m.test(b)) selected = b
   }
   return selected || (blocks.length ? blocks[blocks.length - 1] : logText)
 }
 
+// W11 re-review: the turn slice may start mid-block (no `## Task` heading) and
+// may end with a non-iterating `## Notes`. This selector keeps the current
+// task block (last Task / iter-bearing block) but falls back to a block that
+// carries completion/class evidence instead of a trailing Notes block.
+export function currentEvidenceBlock(slice) {
+  if (!slice || typeof slice !== "string") return ""
+  const blocks = slice.split(/^(?=## )/m).filter(Boolean)
+  let selected = ""
+  for (const b of blocks) {
+    if (/^## Task\b/m.test(b) || /^- iter \d+ (?:PASS|FAIL)\b/m.test(b)) selected = b
+  }
+  if (selected) return selected
+  for (const b of blocks) {
+    if (/^- (?:final-run:|assert-run:|class:)/m.test(b)) return b
+  }
+  return ""
+}
+
 const FINAL_RUN_RE = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i
 const ANY_FINAL_RUN_RE = /-[ \t]*final-run:/i
 const ASSERT_OUTPUT_RE = /assert_artifacts\.py:\s*(?:all\s+[1-9]\d*\s+checks\s+pass|pass=[1-9]\d*\/fail=0)/i
 
 // W11 P0-1: a typed final-run line is not execution evidence. The LAST
 // final-run in the block must be corroborated by the command's own output on
 // a DIFFERENT line (nearby), a turn-fresh `log=<tests/...>` artifact whose
 // content contains that output, or a valid turn-fresh evidence manifest bound
 // by a `- seal:` line. Shared by the stop-guard and B12 so the two cannot
 // disagree.
@@ -781,23 +813,35 @@ export function finalRunEvidence(block, opts = {}) {
     } catch {
       /* unreadable/outside-root artifacts are untrusted */
     }
   }
   if (root && /^\s*-\s*seal:/mi.test(block)) {
     try {
       const mp = path.join(root, "tests", "evidence_manifest.json")
       const st = statSync(mp)
       if (st.isFile() && st.size > 0 && st.size <= 2_000_000 && Math.floor(st.mtimeMs) >= since) {
         const man = JSON.parse(readFileSync(mp, "utf8"))
-        const files = man && man.files && typeof man.files === "object" && Object.keys(man.files).length > 0
         const fp = man && typeof man.code_fingerprint === "string" && /^[a-f0-9]{64}$/i.test(man.code_fingerprint)
-        if (files && fp) return { trusted: true, reason: "evidence-seal" }
+        const entries = man && man.files && typeof man.files === "object" ? Object.entries(man.files) : []
+        let filesOk = entries.length > 0
+        const realRoot = filesOk ? realpathSync(root) : ""
+        for (const [rel, meta] of entries) {
+          if (!filesOk) break
+          if (typeof rel !== "string" || !rel.startsWith("tests/") || !meta || typeof meta.sha256 !== "string" || !meta.sha256) { filesOk = false; break }
+          const abs = path.resolve(realRoot, rel)
+          if (!abs.startsWith(realRoot + path.sep)) { filesOk = false; break }
+          const fsStat = statSync(abs, { throwIfNoEntry: false })
+          if (!fsStat || !fsStat.isFile() || fsStat.size > 2_000_000) { filesOk = false; break }
+          const digest = crypto.createHash("sha256").update(readFileSync(abs)).digest("hex")
+          if (digest !== meta.sha256) { filesOk = false; break }
+        }
+        if (filesOk && fp) return { trusted: true, reason: "evidence-seal" }
       }
     } catch {
       /* invalid/missing seal is untrusted */
     }
   }
   return { trusted: false, reason: "unbound-final-run" }
 }
 
 // Pure verdict over a trigger + the terminal-state whitelist. Never throws.
 //   trigger    {kind:"euphemism"|"truncation", match} | null
@@ -849,21 +893,21 @@ export function stopGuardPrompt({ kind, fill, fillKnown }) {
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
-    `If the task is already complete, do NOT fabricate: run \`python3 tests/assert_artifacts.py --existing --final\`, append \`- assert-run: assert_artifacts.py: all N checks pass (exit 0)\` and \`- final-run: --final — pass=N/fail=0\` to the current task block, then emit ONE short message with the skill's completion gate line. ` +
+    `If the task is already complete, do NOT fabricate: run \`python3 tests/assert_artifacts.py --final\` (add \`--existing\` for Modify-Existing), append \`- assert-run: assert_artifacts.py: all N checks pass (exit 0)\` and \`- final-run: --final — pass=N/fail=0\` to the current task block, then emit ONE short message with the skill's completion gate line. ` +
     `If you are waiting for the user, end with a request-cued direct question (e.g. "Should I proceed?") or write the PAUSED packet — both are whitelisted; do not continue without their input. ` +
     `Otherwise resume: read tests/working_note.md (if present) + tests/acceptance.md + the last entries of tests/verification_log.md, then continue the loop. ` +
     `If the budget is genuinely nearly exhausted, consolidate per §V9 ship-order ①–③ or write the PAUSED packet — never abandon silently.`
   )
 }
 
 // ---------------- triage core ----------------
 
 function check(checks, id, name, v, evidence) {
   checks.push({ id, name, verdict: v, evidence })
@@ -1029,22 +1073,26 @@ export function auditProject(opts) {
   if (classField && logClass && classField !== logClass) check(checks, "B11", "`Class` field", "BAD", `class mismatch: gate line ${classField} vs log ${logClass} — one class per task (COV-13)`)
   else if (classField) check(checks, "B11", "`Class: DOC|CONFIG|CODE` field", "OK", classField)
   else check(checks, "B11", "`Class: DOC|CONFIG|CODE` field", "BAD", "missing or template left unfilled (COV-13)")
   // B12 — completion requires final-run EVIDENCE: a `- final-run: --final …`
   // line in the CURRENT task block. The physical gate can never pass --final
   // (it cannot know a run is final), so the only machine-anchored proof that
   // the completion-time run (group 19 et al.) actually executed is this log
   // line; without it group 19 silently never fires.
   if (gateLine) {
     // W11 P0-1: one shared contract with the stop-guard (`finalRunEvidence`)
-    // so B12 and the guard cannot disagree about a completion claim.
-    const ev = finalRunEvidence(curLogBlock, { root })
+    // so B12 and the guard cannot disagree about a completion claim. The
+    // session's first tool observation approximates its start, so a bound
+    // artifact older than this session is not accepted.
+    const b12Block = typeof currentEvidenceBlock === "function" ? currentEvidenceBlock(log) : curLogBlock
+    const toolTimes = tools.map((t) => t && t.t).filter((t) => Number.isFinite(t))
+    const ev = finalRunEvidence(b12Block, { root, sinceMs: toolTimes.length ? Math.min(...toolTimes) : 0 })
     if (ev.trusted) check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/bound artifact/seal in current task block)", "OK", ev.reason)
     else if (ev.reason === "no-final-run") check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/bound artifact/seal in current task block)", "BAD", "completion claimed without a `- final-run: … --final … pass=N/fail=0` log line — the completion-time assert run (group 19) never machine-executed (§A4.4.1)")
     else check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/bound artifact/seal in current task block)", "BAD", `final-run line is unbound (${ev.reason}) — a typed line is not execution evidence; add the command output line \`- assert-run: assert_artifacts.py: all N checks pass\` beside it, or a turn-fresh \`log=tests/...\`/seal`)
   }
 
   // Group C — claim ↔ artifact cross-checks (triage)
   // gateLine extracted above (Group B) — shared with the Class field.
   const field = (re) => {
     const mm = gateLine.match(re)
     return mm ? mm[1] : null
diff --git a/tests/verification_log.md b/tests/verification_log.md
index 7e1d366..5b4792f 100644
--- a/tests/verification_log.md
+++ b/tests/verification_log.md
@@ -103,10 +103,13 @@
 - resumed: stale wave2 PAUSED packet archived to `tests/archive/paused_state_wave2_20261009.md` (unrelated task; D-W11-2)
 - test-change: `scripts/audit_selftest.mjs` — W11 spec change: added T27c41-48 (quoted/long read-only, request-cue awaiting), T27e22-33 (forged/stale final-run, stale/forged DOC, early vs late gate, status-only write, quoted read-only, Done.Continue?, v2 blocked write), T24l churn ceilings; flipped T27e15 from "early gate = no prompt" to the correct "early gate before a later write = prompt" (the old expectation encoded the P0-4 false negative); fixtures now bind final-run to assert output. No assertion weakened.
 - test-change: `scripts/mutation_sweep.mjs` — `lite-doc-clean` fixture now carries the assert-output line required by the strengthened B12 contract (fixture only; no sweep assertion removed).
 - w10-fcv-attempt-1 (retro-recorded): FAIL — `mutation_sweep 40/1` (lite-doc-clean C6) | diagnosis: the first FCV run collided with a concurrent selftest fixture and the report kept only the pass; rerun after serialization was 41/0 | rerun: pass (`tests/w10/fcv_report.md`)
 - iter 1 FAIL (RED): criteria #1-#9 | diagnosis: completion trusts a typed final-run line and any pre-user block; gate markers are not write-ordered; read-only accepts quoted history and any trailing `?`; ceiling resets on per-chunk messageIDs; v1 status-only writes and v2 execute.before writes have no success binding; `Class: DOC` is trusted without current-turn write cross-check. 16 targeted failures (`tests/w11/red-selftest.log`, 404 checks)
 - iter 2 PASS: criteria #1-#9 | evidence: `node scripts/audit_selftest.mjs` 404/0 (1 skipped) (`tests/w11/green2-selftest.log`); `node scripts/mutation_sweep.mjs` 41/0 (`tests/w11/green2-sweep.log`); compat 69/71 same E3/G9 fail-set (`tests/w11/green1-compat.log`); fresh project build 404/0 + 41/0 + 69/71 (`tests/w11/green3-build.log`)
 - test-change: `scripts/audit_selftest.mjs` — W11 review-round additions: T26b2-b8 (B12 unbound/fake-seal/one-line/all-0/bound-log/directory/last-failing), T27c49-c59 (quoted awaiting, proceed cues, read-only rewrite/negation/modal/8KB), T27e12b/13b/27/28/34/35/36/37 (DOC html+status-only, early-gate cumulative update, bash redirect, sticky DOC cross-check, log rewrite, v2 gate). No existing assertion weakened.
 - iter 3 FAIL (A4.9 dual review): criteria #1-#9 | diagnosis: (A) bound-artifact leg accepted directories/the log itself/outside-root/session-old files and one-line assert text; seal was text-only; the log slice fell back to the whole log on rewrite; cumulative text updates re-stamped an early gate; role-less/v2 gate was dropped; first-not-last final-run; B12 and the guard disagreed; (B) read-only was not invalidated by a code write, awaiting scanned quoted spans, DOC+status-only false-positive, DOC cross-check evictable past 50 writes, v2 never reset turn writes, and the completion contract/docs still described final-run-only. Adjudication: all Critical/Important fixed; `docs/PLAN.md` + COMPLETION_GATE + SKILL + VERIFICATION_UPGRADES updated; full detail in `tests/w11/review_verdicts.md`
 - iter 4 PASS: criteria #1-#9 | evidence: `node scripts/audit_selftest.mjs` 429/0 (1 skipped) (`tests/w11/green9-selftest.log`); `node scripts/mutation_sweep.mjs` 41/0 (`tests/w11/green4-sweep.log`); compat 69/71 same E3/G9 fail-set (`tests/w11/green3-compat.log`); B12 shared helper tests T26b2-b8; secret scan clean (`tests/w11/scan-all.log`)
 - docs-drift: COMPLETION_GATE §A4.4.1 + SKILL §A4.4.1 + VERIFICATION_UPGRADES §V12 now require `- assert-run:` beside `- final-run:` and a write-ordered gate; W10 memory stale claims corrected; SKILL net −11B (48,988B), COMPLETION_GATE 44,987B, VERIFICATION_UPGRADES 44,975B
+- iter 5 FAIL (A4.9 scoped re-review): criteria #1-#9 | diagnosis: the first fix round over-corrected the Notes case by scanning the whole turn slice — a prior same-turn Task block's final-run authenticated a later Task; `taskClassOf` took the first class in the slice; B12 still omitted the session-time floor; the bash parser treated quoted `>`/awk/cp-source as writes; `.html` was blanket prose (src/app.html hidden under DOC); single-quoted questions and Chinese completion nudges still whitelisted; v2 used the whole log and the whole text corpus for final-run/gate; `stampPart` re-scanned the full buffer per delta. Fixed: `currentEvidenceBlock`, last-class match, B12 min-tool-time, quote-aware bash parser + root filter, code-extension classifier + path-aware html, single-quote stripping, completion-claim/bare-proceed refinement, per-match negation, v2 session log anchor + last-text gate + idle re-anchor, chunk-scoped gate counting, prompt `--existing` conditional, §V12 write-ordering text
+- iter 6 PASS: criteria #1-#9 | evidence: `node scripts/audit_selftest.mjs` 453/0 (1 skipped) (`tests/w11/green12-selftest.log`); `node scripts/mutation_sweep.mjs` 41/0 (`tests/w11/green6-sweep.log`); compat 69/71 same E3/G9 fail-set (`tests/w11/green5-compat.log`); new pins T26b9/b10, T27c17b/c, T27c60-70, T27e38-46
+- review: two independent fresh-context reviews over `99ec5d9..eefb477` + scoped re-review over `eefb477..dac89a8`; all Critical/Important findings fixed (detail: `tests/w11/review_verdicts.md`)
diff --git a/tests/w11/green10-selftest.log b/tests/w11/green10-selftest.log
new file mode 100644
index 0000000..b965e1c
--- /dev/null
+++ b/tests/w11/green10-selftest.log
@@ -0,0 +1,477 @@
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792390711824,"bad":1} flagged=1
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
+PASS  T26b9 artifact older than the session → B12 BAD — BAD
+PASS  T26b10 manifest with unverifiable hashes → B12 BAD — BAD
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
+PASS  T27c59 read-only detector: long brief beyond 8KB still exempts — long-brief-10k
+PASS  T27c60 read-only detector: a later affirmative verb defeats a negated first match — false
+PASS  T27c61 read-only detector: negated 'do not add code' stays read-only — true
+PASS  T27c62 read-only detector: 'update the report' is a document action — true
+PASS  T27c63 read-only detector: 'afterwards apply the patch' overrides — false
+PASS  T27c64 read-only detector: 不要修改现有代码 is read-only — true
+PASS  T27c65 awaiting detector: single-quoted question is not a request — false
+PASS  T27c66 awaiting detector: 'All done. Continue?' is a nudge — false
+PASS  T27c67 awaiting detector: 'The work is complete. Proceed?' is a nudge — false
+PASS  T27c68 awaiting detector: 工作完成。继续吗？ is a nudge — false
+PASS  T27c69 awaiting detector: 'Proceed with the fix?' is not a bare request — false
+PASS  T27c70 awaiting detector: 'Can we proceed?' is awaiting — true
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792390715072,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T06:18:35.072Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+PASS  T27e38 prior same-turn Task final-run does not exempt a later Task → prompt — prompts=1
+PASS  T27e39 class comes from the LAST task block (DOC→CODE) → prompt — prompts=1
+PASS  T27e40 awk comparison is not a bash write → no prompt — prompts=0
+PASS  T27e41 cp to /tmp is not a project write → no prompt — prompts=0
+PASS  T27e42 DOC claim + src/app.html write → prompt — prompts=1
+PASS  T27e43 read-only audit + csv report → no prompt — prompts=0
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792390715204,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=1 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e44 v2 old completed block does not exempt a new task → debt — debt=[{"ts":1792390715453,"sessionID":"ses_v2old","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e45 v2 bash redirect write → debt — debt=[{"ts":1792390715535,"sessionID":"ses_v2bash","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+FAIL  T27e46 old v2 gate does not suppress a later euphemism debt — debt=[]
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792390715879,"bad":9}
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
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44956B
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
+fixture checks: 451, failures: 1, skipped: 1
+FAILED: T27e46 old v2 gate does not suppress a later euphemism debt — debt=[]
diff --git a/tests/w11/green11-selftest.log b/tests/w11/green11-selftest.log
new file mode 100644
index 0000000..aced9c5
--- /dev/null
+++ b/tests/w11/green11-selftest.log
@@ -0,0 +1,477 @@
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792390740474,"bad":1} flagged=1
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
+PASS  T26b9 artifact older than the session → B12 BAD — BAD
+PASS  T26b10 manifest with unverifiable hashes → B12 BAD — BAD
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
+PASS  T27c59 read-only detector: long brief beyond 8KB still exempts — long-brief-10k
+PASS  T27c60 read-only detector: a later affirmative verb defeats a negated first match — false
+PASS  T27c61 read-only detector: negated 'do not add code' stays read-only — true
+PASS  T27c62 read-only detector: 'update the report' is a document action — true
+PASS  T27c63 read-only detector: 'afterwards apply the patch' overrides — false
+PASS  T27c64 read-only detector: 不要修改现有代码 is read-only — true
+PASS  T27c65 awaiting detector: single-quoted question is not a request — false
+PASS  T27c66 awaiting detector: 'All done. Continue?' is a nudge — false
+PASS  T27c67 awaiting detector: 'The work is complete. Proceed?' is a nudge — false
+PASS  T27c68 awaiting detector: 工作完成。继续吗？ is a nudge — false
+PASS  T27c69 awaiting detector: 'Proceed with the fix?' is not a bare request — false
+PASS  T27c70 awaiting detector: 'Can we proceed?' is awaiting — true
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792390743692,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T06:19:03.692Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+PASS  T27e38 prior same-turn Task final-run does not exempt a later Task → prompt — prompts=1
+PASS  T27e39 class comes from the LAST task block (DOC→CODE) → prompt — prompts=1
+PASS  T27e40 awk comparison is not a bash write → no prompt — prompts=0
+PASS  T27e41 cp to /tmp is not a project write → no prompt — prompts=0
+PASS  T27e42 DOC claim + src/app.html write → prompt — prompts=1
+PASS  T27e43 read-only audit + csv report → no prompt — prompts=0
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792390743840,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=1 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e44 v2 old completed block does not exempt a new task → debt — debt=[{"ts":1792390744091,"sessionID":"ses_v2old","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e45 v2 bash redirect write → debt — debt=[{"ts":1792390744175,"sessionID":"ses_v2bash","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-stopguard] info: false-stop episode (euphemism: 上下文快耗尽) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e46 old v2 gate does not suppress a later euphemism debt — debt=[{"ts":1792390744358,"sessionID":"ses_v2gateold","kind":"euphemism","match":"上下文快耗尽","why":"v2-no-telemetry"}]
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792390744523,"bad":9}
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
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44956B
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
+fixture checks: 451, failures: 0, skipped: 1
diff --git a/tests/w11/green12-selftest.log b/tests/w11/green12-selftest.log
new file mode 100644
index 0000000..fffce68
--- /dev/null
+++ b/tests/w11/green12-selftest.log
@@ -0,0 +1,483 @@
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792390796878,"bad":1} flagged=1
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
+PASS  T26b9 artifact older than the session → B12 BAD — BAD
+PASS  T26b10 manifest with unverifiable hashes → B12 BAD — BAD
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
+PASS  T27c17b mid-block final-run survives a trailing Notes heading — - assert-run: assert_artifacts.py: all 3 checks pass
+- final-run: --final — pass=3/fail=0
+
+PASS  T27c17c a later Task block displaces the earlier completed one — ## Task: two
+- iter 1 FAIL: x | diagnosis: d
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
+PASS  T27c59 read-only detector: long brief beyond 8KB still exempts — long-brief-10k
+PASS  T27c60 read-only detector: a later affirmative verb defeats a negated first match — false
+PASS  T27c61 read-only detector: negated 'do not add code' stays read-only — true
+PASS  T27c62 read-only detector: 'update the report' is a document action — true
+PASS  T27c63 read-only detector: 'afterwards apply the patch' overrides — false
+PASS  T27c64 read-only detector: 不要修改现有代码 is read-only — true
+PASS  T27c65 awaiting detector: single-quoted question is not a request — false
+PASS  T27c66 awaiting detector: 'All done. Continue?' is a nudge — false
+PASS  T27c67 awaiting detector: 'The work is complete. Proceed?' is a nudge — false
+PASS  T27c68 awaiting detector: 工作完成。继续吗？ is a nudge — false
+PASS  T27c69 awaiting detector: 'Proceed with the fix?' is not a bare request — false
+PASS  T27c70 awaiting detector: 'Can we proceed?' is awaiting — true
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792390800379,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T06:20:00.379Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+PASS  T27e38 prior same-turn Task final-run does not exempt a later Task → prompt — prompts=1
+PASS  T27e39 class comes from the LAST task block (DOC→CODE) → prompt — prompts=1
+PASS  T27e40 awk comparison is not a bash write → no prompt — prompts=0
+PASS  T27e41 cp to /tmp is not a project write → no prompt — prompts=0
+PASS  T27e42 DOC claim + src/app.html write → prompt — prompts=1
+PASS  T27e43 read-only audit + csv report → no prompt — prompts=0
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792390800540,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=1 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e44 v2 old completed block does not exempt a new task → debt — debt=[{"ts":1792390800791,"sessionID":"ses_v2old","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e45 v2 bash redirect write → debt — debt=[{"ts":1792390800875,"sessionID":"ses_v2bash","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-stopguard] info: false-stop episode (euphemism: 上下文快耗尽) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e46 old v2 gate does not suppress a later euphemism debt — debt=[{"ts":1792390801061,"sessionID":"ses_v2gateold","kind":"euphemism","match":"上下文快耗尽","why":"v2-no-telemetry"}]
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792390801226,"bad":9}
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
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44956B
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
+fixture checks: 453, failures: 0, skipped: 1
diff --git a/tests/w11/green4-compat.log b/tests/w11/green4-compat.log
new file mode 100644
index 0000000..6c539bf
--- /dev/null
+++ b/tests/w11/green4-compat.log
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
+PASS  C5g-gate-v1: >2 `**` groups rejected (no cue, no wedge) — elapsed=1ms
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
+PASS  F3-audit-v2: v2 events feed observation; idle runs audit and writes tests/gate_audit.md — report=5142B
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
diff --git a/tests/w11/green5-compat.log b/tests/w11/green5-compat.log
new file mode 100644
index 0000000..6c539bf
--- /dev/null
+++ b/tests/w11/green5-compat.log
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
+PASS  C5g-gate-v1: >2 `**` groups rejected (no cue, no wedge) — elapsed=1ms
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
+PASS  F3-audit-v2: v2 events feed observation; idle runs audit and writes tests/gate_audit.md — report=5142B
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
diff --git a/tests/w11/green5-sweep.log b/tests/w11/green5-sweep.log
new file mode 100644
index 0000000..c32919a
--- /dev/null
+++ b/tests/w11/green5-sweep.log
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
diff --git a/tests/w11/green6-build.log b/tests/w11/green6-build.log
new file mode 100644
index 0000000..8d84fa6
--- /dev/null
+++ b/tests/w11/green6-build.log
@@ -0,0 +1,611 @@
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792390846768,"bad":1} flagged=1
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
+PASS  T26b9 artifact older than the session → B12 BAD — BAD
+PASS  T26b10 manifest with unverifiable hashes → B12 BAD — BAD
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
+PASS  T27c17b mid-block final-run survives a trailing Notes heading — - assert-run: assert_artifacts.py: all 3 checks pass
+- final-run: --final — pass=3/fail=0
+
+PASS  T27c17c a later Task block displaces the earlier completed one — ## Task: two
+- iter 1 FAIL: x | diagnosis: d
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
+PASS  T27c59 read-only detector: long brief beyond 8KB still exempts — long-brief-10k
+PASS  T27c60 read-only detector: a later affirmative verb defeats a negated first match — false
+PASS  T27c61 read-only detector: negated 'do not add code' stays read-only — true
+PASS  T27c62 read-only detector: 'update the report' is a document action — true
+PASS  T27c63 read-only detector: 'afterwards apply the patch' overrides — false
+PASS  T27c64 read-only detector: 不要修改现有代码 is read-only — true
+PASS  T27c65 awaiting detector: single-quoted question is not a request — false
+PASS  T27c66 awaiting detector: 'All done. Continue?' is a nudge — false
+PASS  T27c67 awaiting detector: 'The work is complete. Proceed?' is a nudge — false
+PASS  T27c68 awaiting detector: 工作完成。继续吗？ is a nudge — false
+PASS  T27c69 awaiting detector: 'Proceed with the fix?' is not a bare request — false
+PASS  T27c70 awaiting detector: 'Can we proceed?' is awaiting — true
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792390850320,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T06:20:50.320Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+PASS  T27e38 prior same-turn Task final-run does not exempt a later Task → prompt — prompts=1
+PASS  T27e39 class comes from the LAST task block (DOC→CODE) → prompt — prompts=1
+PASS  T27e40 awk comparison is not a bash write → no prompt — prompts=0
+PASS  T27e41 cp to /tmp is not a project write → no prompt — prompts=0
+PASS  T27e42 DOC claim + src/app.html write → prompt — prompts=1
+PASS  T27e43 read-only audit + csv report → no prompt — prompts=0
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792390850474,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=1 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e44 v2 old completed block does not exempt a new task → debt — debt=[{"ts":1792390850723,"sessionID":"ses_v2old","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e45 v2 bash redirect write → debt — debt=[{"ts":1792390850807,"sessionID":"ses_v2bash","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-stopguard] info: false-stop episode (euphemism: 上下文快耗尽) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e46 old v2 gate does not suppress a later euphemism debt — debt=[{"ts":1792390850991,"sessionID":"ses_v2gateold","kind":"euphemism","match":"上下文快耗尽","why":"v2-no-telemetry"}]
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792390851173,"bad":9}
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
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44956B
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
+fixture checks: 453, failures: 0, skipped: 1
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
+PASS  F3-audit-v2: v2 events feed observation; idle runs audit and writes tests/gate_audit.md — report=5142B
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
diff --git a/tests/w11/green6-sweep.log b/tests/w11/green6-sweep.log
new file mode 100644
index 0000000..a462978
--- /dev/null
+++ b/tests/w11/green6-sweep.log
@@ -0,0 +1,43 @@
+PASS  A1-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
+PASS  A2-no-cap -> BAD=[A2,B12]
+PASS  A3-missing-png -> BAD=[A3,B12,C3,C6]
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
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index a513b2a..3bb1519 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -515,20 +515,32 @@ function loopRecoveryText(finding) {
 // Plugin-injected messages are identified by their first-line tag
 // ([loop-guard] / [stop-guard]) — same strip the stop-guard whitelist uses.
 const PLUGIN_PROMPT_RE = /^\[(?:stop-guard|loop-guard)\]/
 // W10: path-shape test usable without a project root (observation hot path).
 // Protocol/report paths are evidence, not "the model stopped mid-code".
 const EVIDENCE_PATH_RE = /(^|\/)(tests|docs|memory|\.vibeweaver)\//i
 const EVIDENCE_FILE_RE = /(^|\/)(acceptance\.md|verification_log\.md|working_note\.md|gate_audit\.md|paused_state\.md|decisions\.md)$/i
 // W11: prose/asset writes are legitimate under a Class DOC claim; anything
 // else (code/config/binary data) is cross-checked as a code write.
 const PROSE_WRITE_RE = /(?:\.(md|txt|rst|log|png|webm|wav|mp4|mp3|docx|doc|xlsx|xls|pptx|ppt|pdf|odt|ods|odp|rtf|odg|epub|mht|docm|xlsm|pptm|html|htm)|(^|\/)(LICENSE|NOTICE|COPYING|README|CHANGELOG|AUTHORS))$/i
+// W11 re-review: code-write detection is extension/path based, NOT "not
+// prose" — a read-only audit writing findings.csv/report.json is not code.
+const CODE_WRITE_RE = /\.(py|js|mjs|ts|tsx|jsx|go|rs|java|c|cc|cpp|h|hpp|rb|php|cs|kt|swift|m|scala|pl|sh|bash|css|scss|sass|less|vue|svelte|astro)$/i
+const isCodeWritePath = (fp) => {
+  if (typeof fp !== "string" || !fp) return false
+  if (/\.(html?|htm)$/i.test(fp)) {
+    if (/(^|\/)(docs|tests|memory)\//i.test(fp)) return false
+    if (/(^|\/)README\.html?$/i.test(fp)) return false
+    return true
+  }
+  return CODE_WRITE_RE.test(fp)
+}
 function looksEvidencePath(filePath) {
   if (typeof filePath !== "string" || !filePath) return true
   const p = filePath.split(path.sep).join("/")
   return EVIDENCE_PATH_RE.test(p) || EVIDENCE_FILE_RE.test(p)
 }
 
 function isPluginInjected(text) {
   return typeof text === "string" && PLUGIN_PROMPT_RE.test(text)
 }
 
@@ -644,26 +656,39 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     if (!s.partSeqAt) s.partSeqAt = {} // text-partID → monotonic observation order (W11 gate ordering)
     if (!s.gateSeqAt) s.gateSeqAt = {} // text-partID → seq when the gate marker FIRST appeared
     if (!s.gateCountAt) s.gateCountAt = {} // text-partID → gate marker count (id-less part detection)
     if (!Number.isFinite(s.partSeq)) s.partSeq = 0
     if (!Number.isFinite(s.partSeqPruneAt)) s.partSeqPruneAt = 0
     if (!s.msgChurnAt) s.msgChurnAt = [] // messageID change times (W11 churn guard)
     if (!Number.isFinite(s.userLogLen)) s.userLogLen = null // verification_log length at the user turn
     if (typeof s.userLogHash !== "string") s.userLogHash = "" // sha1 of that prefix (rewrite detection)
     if (!Array.isArray(s.turnWritePaths)) s.turnWritePaths = [] // current-turn writes (bounded, audit aid)
     if (s.turnCodeWrite === undefined) s.turnCodeWrite = false // sticky: a known code write this turn
-    if (s.turnUnknownWrite === undefined) s.turnUnknownWrite = false // sticky: a completed write without a path
     if (!Number.isFinite(s.lastTaskWritePartSeq)) s.lastTaskWritePartSeq = NaN
     if (s.lastTaskWriteUnknown === undefined) s.lastTaskWriteUnknown = false
     if (s.lastUserMid === undefined) s.lastUserMid = null
     if (s.usage === undefined) s.usage = null // last assistant message telemetry
     if (!Number.isFinite(s.createdTs)) s.createdTs = Date.now() // session-scope anchor for stop-guard whitelists (F5)
+    // W11 re-review: v2/no-user-event hosts need a session-start log boundary
+    // too; otherwise an old completed block satisfies waveComplete for a new
+    // task. A v1 user turn overwrites this snapshot.
+    if (s.userLogLen === null) {
+      try {
+        const r = findProjectRoot([directory])
+        const txt = r ? safeRead(path.join(r, "tests", "verification_log.md")) : ""
+        s.userLogLen = txt.length
+        s.userLogHash = hashText(txt)
+      } catch {
+        s.userLogLen = 0
+        s.userLogHash = hashText("")
+      }
+    }
     return s
   }
 
   const capText = (s) =>
     s.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL ? s.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + s.slice(-TEXT_CAP_TAIL) : s
 
   const skillLoaded = (sess) => sess.skillLoaded || sess.tools.some((t) => t.tool === "skill" && typeof t.name === "string" && t.name.startsWith("vibeweaver"))
 
   // Config lives OUTSIDE the agent's write scope — the agent could otherwise
   // weaken its own auditor (optimizer must never own its objective function).
@@ -1140,46 +1165,61 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
   const isEvidencePath = (root, filePath) => {
     if (typeof filePath !== "string" || !filePath) return true
     const rel = path.relative(root, path.resolve(root, filePath)).split(path.sep).join("/")
     if (rel.startsWith("..")) return true
     return looksEvidencePath(rel)
   }
   const gateInfoSince = (sess, sinceAt, sinceMid) => {
     let seq = 0
     if (!sess || !sess.partMsg) return { seq }
     const roles = sess.roles && Object.keys(sess.roles).length
-    const userSeq = sinceMid && sess.msgSeqAt ? sess.msgSeqAt[sinceMid] : NaN
-    const pids = roles ? Object.keys(sess.partMsg) : Object.keys(sess.textParts || {})
-    for (const pid of pids) {
-      const mid = roles ? sess.partMsg[pid] : pid
-      if (!mid || (roles && sess.roles[mid] !== "assistant")) continue
-      if (roles) {
-        const at = sess.msgAt && sess.msgAt[mid]
-        const mseq = sess.msgSeqAt && sess.msgSeqAt[mid]
-        const after = Number.isFinite(userSeq) && Number.isFinite(mseq)
-          ? mseq >= userSeq
-          : Number.isFinite(at) && at >= sinceAt
-        if (!after) continue
+    if (!roles) {
+      // v2/role-less: only the LATEST text part may whitelist. Scanning the
+      // whole corpus lets an old gate suppress a later euphemism debt.
+      let bestPid = ""
+      let bestSeq = -1
+      for (const pid of Object.keys(sess.textParts || {})) {
+        const ps = sess.partSeqAt && sess.partSeqAt[pid]
+        const n = Number.isFinite(ps) ? ps : 0
+        if (n > bestSeq) { bestSeq = n; bestPid = pid }
       }
+      if (!bestPid) return { seq: 0 }
+      const txt = sess.textParts[bestPid]
+      if (typeof txt !== "string" || !txt.includes(GATE_MARKER)) return { seq: 0 }
+      const gs = sess.gateSeqAt && sess.gateSeqAt[bestPid]
+      return { seq: Number.isFinite(gs) ? gs : bestSeq }
+    }
+    const userSeq = sinceMid && sess.msgSeqAt ? sess.msgSeqAt[sinceMid] : NaN
+    for (const pid of Object.keys(sess.partMsg)) {
+      const mid = sess.partMsg[pid]
+      if (!mid) continue
+      // Unknown roles count as assistant (v1 parts may precede message.updated).
+      if (sess.roles[mid] && sess.roles[mid] !== "assistant") continue
+      const at = sess.msgAt && sess.msgAt[mid]
+      const mseq = sess.msgSeqAt && sess.msgSeqAt[mid]
+      const after = Number.isFinite(userSeq) && Number.isFinite(mseq)
+        ? mseq >= userSeq
+        : Number.isFinite(at) && at >= sinceAt
+      if (!after) continue
       const txt = typeof sess.textParts[pid] === "string" ? sess.textParts[pid] : ""
       if (!txt || !txt.includes(GATE_MARKER)) continue
       // First-seen gate seq (NOT the part's latest cumulative stamp).
       const gs = sess.gateSeqAt && sess.gateSeqAt[pid]
       const ps = sess.partSeqAt && sess.partSeqAt[pid]
       const order = Number.isFinite(gs) ? gs : Number.isFinite(ps) ? ps : 0
       if (order > seq) seq = order
     }
     return { seq }
   }
   const taskClassOf = (block) => {
-    const m = String(block || "").match(/^\s*-\s*class:\s*(DOC|CONFIG|CODE)\b/im)
-    return m ? m[1].toUpperCase() : ""
+    const matches = [...String(block || "").matchAll(/^\s*-\s*class:\s*(DOC|CONFIG|CODE)\b/gim)]
+    return matches.length ? matches[matches.length - 1][1].toUpperCase() : ""
   }
 
   const journalStopDebt = (root, sessionID, trigger, why) => {
     try {
       if (!state.roots[root]) state.roots[root] = {}
       const entry = state.roots[root]
       if (!Array.isArray(entry.stopDebt)) entry.stopDebt = []
       const last = entry.stopDebt[entry.stopDebt.length - 1]
       if (last && last.kind === trigger.kind && last.match === String(trigger.match || "").slice(0, 80) && last.why === why) return // episode dedup
       entry.stopDebt.push({ ts: Date.now(), sessionID, kind: trigger.kind, match: String(trigger.match || "").slice(0, 80), why })
@@ -1244,34 +1284,40 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       // W11 P0-2: a length is not an identity. Completion/class evidence is
       // read only from an APPEND-ONLY suffix; any rewrite/prepend/truncation
       // fails closed (no stale final-run resurrection).
       let appendOnly = true
       if (userLogLen !== null) {
         appendOnly = logText.length >= userLogLen
           && typeof sess.userLogHash === "string" && sess.userLogHash
           && hashText(logText.slice(0, userLogLen)) === sess.userLogHash
       }
       const turnLog = userLogLen === null ? logText : appendOnly ? logText.slice(userLogLen) : ""
-      // W11 P0-1/P0-2: the whole turn slice is scanned for the LAST final-run
-      // (a trailing `## Notes` must not hide it), and it must be corroborated.
+      // W11 re-review: scan the CURRENT task block, not the whole turn slice —
+      // a prior task in the same turn must not authenticate a later one. The
+      // selector falls back to an evidence-bearing mid-block when there is no
+      // `## Task` heading (trailing `## Notes` must not hide the final-run).
+      const curBlock = typeof core.currentEvidenceBlock === "function"
+        ? core.currentEvidenceBlock(turnLog)
+        : userLogLen === null ? logText : turnLog
+      // W11 P0-1/P0-2: the current task block's LAST final-run must be corroborated.
       const finalEv = typeof core.finalRunEvidence === "function"
-        ? core.finalRunEvidence(turnLog, { root, sinceMs: Number.isFinite(sess.lastUserAt) ? sess.lastUserAt : sessionStart })
+        ? core.finalRunEvidence(curBlock, { root, sinceMs: Number.isFinite(sess.lastUserAt) ? sess.lastUserAt : sessionStart })
         : { trusted: false, reason: "helper-missing" }
       const waveComplete = !!finalEv.trusted
       const taskActive = existsSync(path.join(root, "tests", "acceptance.md")) && sess.tools.length > 0 && !waveComplete
       // W10 scoping: absence of final-run is not proof of abandonment.
       // - Class DOC / a user-scoped read-only instruction is a legitimate
       //   terminal state (C4 audit, evaluation-only, prose).
       // - Awaiting user approval (period-terminated requests included) is a
       //   legitimate pause; the old trailing-? check missed most of them.
       // - The gate marker is turn-scoped AND write-ordered (W11 P0-4).
-      const cls = taskClassOf(turnLog)
+      const cls = taskClassOf(curBlock)
       // W11 P0-5: a DOC claim is cross-checked against KNOWN code writes this
       // turn (sticky boolean, not an evictable path list). Unknown paths are
       // NOT treated as code for a DOC claim (status-only hosts would always
       // false-positive); the CODE positive path still uses them.
       const codeWriteThisTurn = !!sess.turnCodeWrite
       const forgedClass = cls === "DOC" && codeWriteThisTurn
       const readOnlyByUser = typeof core.stopReadOnlyInstruction === "function" && core.stopReadOnlyInstruction(uText)
       // A read-only instruction is invalidated by a known code write: the
       // model did the thing the user forbade, then went silent.
       const readOnlyTask = (cls === "DOC" && !forgedClass) || (readOnlyByUser && !codeWriteThisTurn)
@@ -1379,21 +1425,20 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
           sess.turnChars = 0
           sess.turnCeilingAt = 0
           sess.reasoningChars = 0
           sess.reasoningCeilingAt = 0
           sess.msgChurnAt = []
           // W11: evidence written BEFORE this user message belongs to an
           // earlier task. Completion/class checks read only the log slice
           // appended after this point.
           sess.turnWritePaths = []
           sess.turnCodeWrite = false
-          sess.turnUnknownWrite = false
           sess.lastTaskWriteUnknown = false
           sess.lastTaskWritePartSeq = NaN
           try {
             const uRoot = findProjectRoot([directory])
             const uLog = uRoot ? safeRead(path.join(uRoot, "tests", "verification_log.md")) : ""
             sess.userLogLen = uLog.length
             sess.userLogHash = hashText(uLog)
           } catch {
             sess.userLogLen = 0
             sess.userLogHash = hashText("")
@@ -1422,37 +1467,45 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
-  const stampPart = (sess, pid, text) => {
+  const stampPart = (sess, pid, text, chunk, cumulative) => {
     if (typeof pid !== "string" || !pid) return
     if (!sess.partSeqAt) sess.partSeqAt = {}
     if (!sess.gateSeqAt) sess.gateSeqAt = {}
     if (!sess.gateCountAt) sess.gateCountAt = {}
     const seq = nextPartSeq(sess)
     sess.partSeqAt[pid] = seq
     if (typeof text === "string") {
-      const count = (text.match(/\[Verification Gate\]/g) || []).length
-      const prev = sess.gateCountAt[pid] || 0
-      // First appearance (or a new marker appended to an id-less buffer) owns
-      // the ordering. A later cumulative update must NOT re-stamp it after a
-      // write that happened in between.
-      if (count > prev) {
+      let hit = false
+      let count = 0
+      if (cumulative) {
+        count = (text.match(/\[Verification Gate\]/g) || []).length
+        hit = count > (sess.gateCountAt[pid] || 0)
+      } else {
+        // Delta path: scan only the new chunk plus a 32-char overlap (the
+        // marker is 19 chars) — never the whole cumulative buffer per token.
+        const body = typeof chunk === "string" ? chunk : text
+        const before = body.length < text.length ? text.slice(0, text.length - body.length) : ""
+        hit = (before.slice(-32) + body).includes("[Verification Gate]")
+        count = hit ? (sess.gateCountAt[pid] || 0) + 1 : sess.gateCountAt[pid] || 0
+      }
+      if (hit) {
         sess.gateSeqAt[pid] = seq
         sess.gateCountAt[pid] = count
-      } else if (count === 0) {
+      } else if (!text.includes("[Verification Gate]")) {
         delete sess.gateSeqAt[pid]
         sess.gateCountAt[pid] = 0
       }
     }
     sess.partSeqPruneAt = (sess.partSeqPruneAt || 0) + 1
     if (sess.partSeqPruneAt >= 64) {
       sess.partSeqPruneAt = 0
       const ids = Object.keys(sess.partSeqAt)
       if (ids.length > 400) {
         const drop = ids.slice(0, ids.length - 400)
@@ -1478,24 +1531,23 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
         sess.turnCeilingAt = 0
         sess.reasoningChars = 0
         sess.reasoningCeilingAt = 0
       }
     }
     sess.lastMsgID = messageID
   }
 
   const markTurnWrite = (sess, filePath, unknown) => {
     const fp = typeof filePath === "string" ? filePath : ""
-    // Sticky booleans survive the bounded path-list eviction (a DOC claim must
+    // Sticky boolean survives the bounded path-list eviction (a DOC claim must
     // not be washable by 50 later prose writes).
-    if (unknown) sess.turnUnknownWrite = true
-    else if (!PROSE_WRITE_RE.test(fp)) sess.turnCodeWrite = true
+    if (!unknown && isCodeWritePath(fp)) sess.turnCodeWrite = true
     if (!Array.isArray(sess.turnWritePaths)) sess.turnWritePaths = []
     sess.turnWritePaths.push({ path: fp, unknown: !!unknown, at: Date.now() })
     if (sess.turnWritePaths.length > 50) sess.turnWritePaths = sess.turnWritePaths.slice(-50)
   }
   // W11 P1-4: write evidence is recorded ONCE per call, and only for a
   // completed write. A missing filePath is unknown (not evidence) — the
   // positive path decides by class instead of silently losing the write.
   const recordWriteEvidence = (sess, filePath, messageID) => {
     const fp = typeof filePath === "string" ? filePath : ""
     const unknown = !fp
@@ -1509,31 +1561,60 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     sess.lastTaskWriteMsgID = messageID || null
     sess.lastTaskWriteUnknown = unknown
     sess.lastTaskWritePartSeq = nextPartSeq(sess)
   }
   // W11: v1 hosts may write files through bash (`cat > src/a.ts`). A silent
   // stop after only such a write must still be caught. Conservative parse:
   // only explicit redirects / tee / cp / mv targets; evidence paths are
   // filtered by recordWriteEvidence.
   const bashWriteTargets = (command) => {
     if (typeof command !== "string" || !command) return []
+    // A heredoc body is data, not a command line; a redirect (if any) is on
+    // the head. Scan only the head for `>` so `a > b` in a body never counts.
+    const first = command.includes("<<") ? command.slice(0, command.indexOf("<<")) : command
     const out = []
-    for (const m of command.matchAll(/(?:^|[^>])>{1,2}\s*([^\s;&|()]+)/g)) out.push(m[1])
-    for (const m of command.matchAll(/\btee\s+(?:-a\s+)?([^\s;&|()]+)/g)) out.push(m[1])
-    for (const m of command.matchAll(/\b(?:cp|mv)\s+[^\s;&|()]+\s+([^\s;&|()]+)/g)) out.push(m[1])
+    let q = null
+    let esc = false
+    for (let i = 0; i < first.length; i++) {
+      const ch = first[i]
+      if (esc) { esc = false; continue }
+      if (ch === "\\") { esc = true; continue }
+      if (q) { if (ch === q) q = null; continue }
+      if (ch === "'" || ch === '"') { q = ch; continue }
+      if (ch !== ">") continue
+      if (first[i + 1] === "&") { i++; continue } // >&1
+      if (i > 0 && /\d/.test(first[i - 1])) continue // fd redirect 2>
+      let j = i + 1
+      if (first[j] === ">") j++
+      while (j < first.length && /\s/.test(first[j])) j++
+      const start = j
+      while (j < first.length && !/[\s;&|()<>]/.test(first[j])) j++
+      const target = first.slice(start, j).replace(/^['"]+|['"]+$/g, "")
+      if (target) out.push(target)
+      i = j - 1
+    }
+    for (const m of first.matchAll(/\btee\s+((?:-[A-Za-z]+\s+)*)([^\s;&|()]+)/g)) out.push(m[2])
+    // cp/mv: the DESTINATION is the write target; the source is not.
+    for (const m of first.matchAll(/\b(?:cp|mv)\s+((?:-[A-Za-z]+\s+)*)([^\s;&|()]+)\s+([^\s;&|()]+)/g)) out.push(m[3])
     return out
       .map((p) => p.replace(/^['"]+|['"]+$/g, ""))
-      .filter((p) => p && !p.startsWith("&") && !p.startsWith("/dev/") && !p.startsWith("-"))
+      .filter((p) => p && !p.startsWith("&") && !p.startsWith("-"))
   }
   const recordBashWrites = (sess, command, messageID, holder) => {
     if (!holder || holder.writeRecorded) return
-    const targets = bashWriteTargets(command)
+    const root = findProjectRoot([directory])
+    const targets = bashWriteTargets(command).filter((p) => {
+      if (p.startsWith("/dev/")) return false
+      if (!root) return true
+      const abs = path.resolve(root, p)
+      return abs === root || abs.startsWith(root + path.sep)
+    })
     if (!targets.length) return
     for (const target of targets) recordWriteEvidence(sess, target, messageID)
     holder.writeRecorded = true
   }
 
   const observePart = (sessionID, part) => {
     if (!part || typeof part !== "object") return
     const sess = touchSession(sessionID)
     const ptext =
       typeof part.text === "string" && part.text ? part.text : part.type === "reasoning" && typeof part.content === "string" ? part.content : ""
@@ -1596,21 +1677,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
-      stampPart(sess, pid, store[pid])
+      stampPart(sess, pid, store[pid], ptext, cumulative)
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
@@ -1762,20 +1843,38 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
         for (let i = sess.tools.length - 1; i >= 0; i--) {
           if (sess.tools[i] && sess.tools[i].tool === tool && !sess.tools[i].writeRecorded) { idx = i; break }
         }
       }
       if (idx >= 0 && !sess.tools[idx].writeRecorded) {
         const entry = sess.tools[idx]
         recordWriteEvidence(sess, entry.filePath || "", entry.mid || null)
         entry.writeRecorded = true
       }
     }
+    // W11 re-review: v2 bash redirects are writes too. Match the completed
+    // call by id (or the latest unrecorded bash observation).
+    if (tool === "bash") {
+      let idx = -1
+      if (typeof callID === "string" && callID) {
+        for (let i = sess.tools.length - 1; i >= 0; i--) {
+          if (sess.tools[i] && sess.tools[i].pid === callID) { idx = i; break }
+        }
+      }
+      if (idx < 0) {
+        for (let i = sess.tools.length - 1; i >= 0; i--) {
+          if (sess.tools[i] && sess.tools[i].tool === "bash" && !sess.tools[i].writeRecorded) { idx = i; break }
+        }
+      }
+      if (idx >= 0 && sess.tools[idx].command) {
+        recordBashWrites(sess, sess.tools[idx].command, sess.tools[idx].mid || null, sess.tools[idx])
+      }
+    }
     // Tool.Result = { output?, content?: string | Content[], metadata? } —
     // content is the model-visible channel; output is the structured value.
     const content = result && typeof result === "object" ? result.content : result
     let text = ""
     if (typeof content === "string") text = content
     else if (Array.isArray(content)) {
       // bounded gather: only enough blocks to fill the OUT_CAP summary —
       // joining an unbounded block array materializes the whole result
       const parts = []
       let got = 0
@@ -1807,21 +1906,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
-    stampPart(sess, pid, store[pid])
+    stampPart(sess, pid, store[pid], delta, false)
     maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", delta.length)
   }
 
   const ingestFull = (sess, sessionID, messageID, items, reasoning) => {
     const joined = items
       .filter((c) => c && (typeof c.text === "string" || typeof c.content === "string"))
       .map((c) => (typeof c.text === "string" && c.text ? c.text : c.content))
       .join("\n")
     if (!joined) return
     noteMsg(sess, messageID)
@@ -1846,21 +1945,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
-    stampPart(sess, pid, store[pid])
+    stampPart(sess, pid, store[pid], joined, cumulative)
     maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", added)
   }
 
   const observeFullContent = (sessionID, messageID, content) => {
     if (typeof sessionID !== "string" || !sessionID || !Array.isArray(content)) return
     const sess = touchSession(sessionID)
     ingestFull(sess, sessionID, messageID, content.filter((c) => c && c.type === "text"), false)
     ingestFull(sess, sessionID, messageID, content.filter((c) => c && c.type === "reasoning"), true)
   }
 
@@ -1914,31 +2013,39 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
-    // W11: v2 has no user-role boundary; clear the turn write evidence after
-    // an idle so a later DOC turn cannot inherit an earlier CODE write.
+    // W11: v2 has no user-role boundary; clear the turn write evidence and
+    // re-anchor the log at idle so a later task cannot inherit an earlier
+    // CODE write or a completed old block. Role-less v1 hosts keep their
+    // session-start snapshot (their writes stay attributable).
     const s2 = state.sessions[sessionID]
-    if (s2 && (!s2.roles || !Object.keys(s2.roles).length)) {
+    if (s2 && !hasTelemetry) {
       s2.turnWritePaths = []
       s2.turnCodeWrite = false
-      s2.turnUnknownWrite = false
       s2.lastTaskWriteAt = 0
       s2.lastTaskWritePath = ""
       s2.lastTaskWriteUnknown = false
       s2.lastTaskWritePartSeq = NaN
+      try {
+        const txt = idleRoot ? safeRead(path.join(idleRoot, "tests", "verification_log.md")) : ""
+        s2.userLogLen = txt.length
+        s2.userLogHash = hashText(txt)
+      } catch {
+        /* keep the previous anchor */
+      }
     }
   }
 
   return {
     observePart,
     observeMessage,
     observeToolStart,
     observeToolEnd,
     observeTextDelta,
     observeFullContent,
