[0m
> build · deepseek-v4-pro
[0m$ [0mgit -C /Users/logan/Documents/DEV/SKILLS/vibeweaver log --oneline a2871d2..HEAD
14389bd fix(w10): close dual-review findings — pass=0, whitelist scope, v2 debt, detector precision, evidence scalar, class freshness, reasoning backstop
[0m$ [0mgit -C /Users/logan/Documents/DEV/SKILLS/vibeweaver diff --stat a2871d2..HEAD
CHANGELOG.md                                |    2 +-
 COMPLETION_GATE.md                          |    2 +-
 VERIFICATION_UPGRADES.md                    |    8 +-
 memory/fix_loopguard_false_positives_w10.md |    2 +-
 scripts/audit_selftest.mjs                  |  107 +-
 scripts/vibeweaver-audit-core.js            |   22 +-
 tests/acceptance.md                         |    2 +-
 tests/coverage_matrix.md                    |   17 +-
 tests/verification_log.md                   |    6 +
 tests/w10/fcv_brief.md                      |   15 +
 tests/w10/green10-selftest.log              |  400 ++
 tests/w10/green11-selftest.log              |  397 ++
 tests/w10/green3-compat.log                 |   85 +
 tests/w10/green3-sweep.log                  |   43 +
 tests/w10/green4-compat.log                 |   85 +
 tests/w10/green4-sweep.log                  |   43 +
 tests/w10/green8-selftest.log               |  378 ++
 tests/w10/green9-selftest.log               |  394 ++
 tests/w10/reviewA.md                        |  811 ++++
 tests/w10/review_package.md                 | 5577 ++++++++++++++++++++++++++-
 tests/w10/review_verdicts.md                |   34 +
 vibeweaver-audit.js                         |  141 +-
 22 files changed, 8363 insertions(+), 208 deletions(-)
> build · deepseek-v4-pro
[0m$ [0mgit -C /Users/logan/Documents/DEV/SKILLS/vibeweaver diff a2871d2..HEAD -- scripts/audit_selftest.mjs scripts/vibeweaver-audit-core.js vibeweaver-audit.js
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index 196bfe8..98653d6 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -1256,9 +1256,10 @@ async function tryWrite(plugin, root, relPath, sessionId) {
       directory: root,
     })
     const emit = (sid, part) => plugin.event({ event: { type: "message.part.updated", properties: { sessionID: sid, part } } })
+    const event = (type, properties) => plugin.event({ event: { type, properties } })
     const emitText = (sid, id, text, mid) => emit(sid, mid ? { id, type: "text", text, messageID: mid } : { id, type: "text", text })
     const emitReasoning = (sid, id, text, mid) => emit(sid, mid ? { id, type: "reasoning", text, messageID: mid } : { id, type: "reasoning", text })
-    return { calls, emit, emitText, emitReasoning }
+    return { calls, emit, event, emitText, emitReasoning }
   }
   const wall = (n) => "Stop it. ".repeat(n)
   const letters26 = (n) => {
@@ -1316,6 +1317,8 @@ async function tryWrite(plugin, root, relPath, sessionId) {
     rec("T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling", calls.abort === 0, `abort=${calls.abort}`)
     await emitText("s_rv", "t1", prose(1600), "m2")
     rec("T24l 80KB visible text stays clean (W10 ceiling raised)", calls.abort === 0, `abort=${calls.abort}`)
+    await emitReasoning("s_rv", "r2", prose(25000), "m3")
+    rec("T24l >1MB non-periodic reasoning hits the high reasoning backstop", calls.abort === 1, `abort=${calls.abort}`)
   }
   {
     const { calls, emitText } = await mkT24l("t24l-ceiling2")
@@ -1325,8 +1328,12 @@ async function tryWrite(plugin, root, relPath, sessionId) {
     rec("T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant)", calls.abort === 0, `abort=${calls.abort}`)
   }
   {
-    const { calls, emitText } = await mkT24l("t24l-ceiling3")
-    await emitText("s_u3", "t1", prose(7000))
+    const { calls, event, emitText } = await mkT24l("t24l-ceiling3")
+    await emitText("s_u3", "t1", prose(1600))
+    await event("message.updated", { sessionID: "s_u3", info: { id: "u-reset", role: "user" } })
+    await emitText("s_u3", "t2", prose(1600))
+    rec("T24l id-less host resets the ceiling at a user turn", calls.abort === 0, `abort=${calls.abort}`)
+    await emitText("s_u3", "t3", prose(7000))
     rec("T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling)", calls.abort === 1, `abort=${calls.abort}`)
   }
   {
@@ -2180,6 +2187,20 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   rec("T27c25 read-only detector: 仅评估，不修改", ro("仅评估，不修改。") === true, String(ro("仅评估，不修改。")))
   rec("T27c26 read-only detector: audit only", ro("Do a read-only audit; do not change code.") === true, String(ro("Do a read-only audit; do not change code.")))
   rec("T27c27 read-only detector: implement the fix stays false", ro("Implement the fix and run the tests.") === false, String(ro("Implement the fix and run the tests.")))
+  rec("T27c28 read-only detector: 'do not change the tests' is not read-only", ro("Fix the failing test but do not change the tests.") === false, String(ro("Fix the failing test but do not change the tests.")))
+  rec("T27c29 read-only detector: 'read-only mode' feature is not a read-only task", ro("Implement read-only mode for the config API.") === false, String(ro("Implement read-only mode for the config API.")))
+  rec("T27c30 read-only detector: 'no changes in behavior' is not read-only", ro("Refactor the parser; make sure there are no changes in behavior.") === false, String(ro("Refactor the parser; make sure there are no changes in behavior.")))
+  rec("T27c31 read-only detector: 请勿修改任何代码 is read-only", ro("请勿修改任何代码，只输出评审意见。") === true, String(ro("请勿修改任何代码，只输出评审意见。")))
+  rec("T27c32 read-only detector: review only + don't touch code is read-only", ro("This is review only; don't touch the code.") === true, String(ro("This is review only; don't touch the code.")))
+  rec("T27c33 awaiting detector: 'let me know' sign-off is not awaiting", au("Implementation complete. Let me know if you need anything else.") === false, String(au("Implementation complete. Let me know if you need anything else.")))
+  rec("T27c34 awaiting detector: 'which path' narrative is not awaiting", au("The parser decides which path to follow for nested imports.") === false, String(au("The parser decides which path to follow for nested imports.")))
+  rec("T27c35 awaiting detector: waiting on your decision is awaiting", au("Waiting on your decision about the schema.") === true, String(au("Waiting on your decision about the schema."))
+  )
+  rec("T27c36 awaiting detector: 麻烦确认 is awaiting", au("麻烦确认一下是否可以覆盖现有配置。") === true, String(au("麻烦确认一下是否可以覆盖现有配置。")))
+  dExpect("T27c37 DOC euphemism is still a false stop → prompt",
+    { ...base, trigger: trig, readOnlyTask: true }, "prompt")
+  dExpect("T27c38 awaiting euphemism is still a false stop → prompt",
+    { ...base, trigger: trig, awaitingUser: true }, "prompt")
 
   // ---- corrective prompt contract ----
   const pt = hasStopGuard ? stopGuardPrompt({ kind: "euphemism", fill: 0.15, fillKnown: true }) : ""
@@ -2286,8 +2307,9 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     await ev("message.part.updated", { sessionID: sid, part: { id: "sk", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
     await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
     await ev("message.part.updated", { sessionID: sid, part: { id: "pu1", messageID: "u1", type: "text", text: "Implement the fix." } })
-    await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "running", input: { filePath: path.join(root27p, "src", "a.ts") } } } })
-    await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root27p, "src", "a.ts") } } } })
+    await ev("message.updated", { sessionID: sid, info: { id: "m0", role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } } })
+    await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "write", state: { status: "running", input: { filePath: path.join(root27p, "src", "a.ts") } } } })
+    await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root27p, "src", "a.ts") } } } })
     await ev("message.updated", { sessionID: sid, info: { id: "m1", role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } } })
     await ev("message.part.updated", { sessionID: sid, part: { id: "p1", messageID: "m1", type: "text", text: "Done." } })
     await ev("session.idle", { sessionID: sid })
@@ -2322,6 +2344,10 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
       const root = newFixture(name)
       write(root, "tests/verification_log.md", log)
       write(root, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
+      if (opts.staleLog) {
+        const old = new Date(Date.now() - 60_000)
+        utimesSync(path.join(root, "tests", "verification_log.md"), old, old)
+      }
       const calls = { prompts: [] }
       const plugin = await VibeweaverAudit({
         client: {
@@ -2333,14 +2359,24 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
       const sid = `ses_${name}`
       const ev = (type, properties) => plugin.event({ event: { type, properties } })
       await ev("message.part.updated", { sessionID: sid, part: { id: "sk", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
+      // The class line is honored only when the log was written THIS session
+      // (review I3); rewrite it after session creation so the fixture models
+      // a real task writing its log before stopping. `staleLog` keeps the old
+      // mtime to model a previous task's Class DOC block.
+      if (!opts.staleLog) write(root, "tests/verification_log.md", log)
       await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
       await ev("message.part.updated", { sessionID: sid, part: { id: "pu1", messageID: "u1", type: "text", text: userText } })
       const asst = (id) => ({ id, role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } })
       if (opts.gateFirst) {
         await ev("message.updated", { sessionID: sid, info: asst("m0") })
         await ev("message.part.updated", { sessionID: sid, part: { id: "p0", messageID: "m0", type: "text", text: "[Verification Gate] Verifier: direct-read | Class: CODE | assert_artifacts.py: pass=3/fail=0" } })
+      } else {
+        await ev("message.updated", { sessionID: sid, info: asst("m0") })
       }
-      await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root, opts.file || "src/a.ts") } } } })
+      const writePath = path.join(root, opts.file || "src/a.ts")
+      if (opts.pendingWrite) await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "write", state: { status: "running", input: { filePath: writePath } } } })
+      await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "write", state: { status: "completed", input: { filePath: writePath } } } })
+      if (opts.reemitUser) await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
       await ev("message.updated", { sessionID: sid, info: asst("m1") })
       await ev("message.part.updated", { sessionID: sid, part: { id: "p1", messageID: "m1", type: "text", text: asstText } })
       await ev("session.idle", { sessionID: sid })
@@ -2355,9 +2391,61 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     const split = await runStopCase("t27-w10-split", LOG_CODE, "Implement the fix.", "Done.", { gateFirst: true })
     rec("T27e15 gate marker in an earlier assistant message of the same turn → no prompt", split.prompts.length === 0, `prompts=${split.prompts.length}`)
     const zero = await runStopCase("t27-w10-zero", LOG_CODE + "- final-run: --final — pass=0/fail=0\n", "Implement the fix.", "Done.")
-    rec("T27e16 pass=0/fail=0 final-run counts complete → no prompt", zero.prompts.length === 0, `prompts=${zero.prompts.length}`)
+    rec("T27e16 pass=0/fail=0 final-run is NOT completion → positive prompt", zero.prompts.length === 1, `prompts=${zero.prompts.length}`)
     const code = await runStopCase("t27-w10-code", LOG_CODE, "Implement the fix.", "Done.")
     rec("T27e17 CODE task-file write + silent Stop → positive prompt", code.prompts.length === 1 && /final-run/.test(code.prompts[0] || ""), `prompts=${code.prompts.length}`)
+    const pending = await runStopCase("t27-w10-pending", LOG_CODE, "Implement the fix.", "Done.", { pendingWrite: true })
+    rec("T27e18 pending→completed write is still task-write evidence", pending.prompts.length === 1, `prompts=${pending.prompts.length}`)
+    const reemit = await runStopCase("t27-w10-reemit", LOG_CODE, "Implement the fix.", "Done.", { reemitUser: true })
+    rec("T27e19 re-emitted user message does not move the turn boundary", reemit.prompts.length === 1, `prompts=${reemit.prompts.length}`)
+    const stale = await runStopCase("t27-w10-stale-doc", LOG_DOC, "Implement the deferred feature.", "Done.", { staleLog: true })
+    rec("T27e20 previous session's Class DOC cannot exempt a new CODE task", stale.prompts.length === 1, `prompts=${stale.prompts.length}`)
+  }
+
+  // ---- W10: v2 has no message roles; the positive leg must still journal
+  // stop-debt (debt-only mode, never a prompt). ----
+  {
+    const rootV2 = newFixture("t27-w10-v2")
+    write(rootV2, "tests/verification_log.md", "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n")
+    write(rootV2, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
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
+    const prompts = []
+    const ctx = {
+      location: { directory: rootV2 },
+      tool: { hook: async (name, fn) => { hooks[name] = fn; return { dispose: async () => {} } } },
+      event: { subscribe: () => bus.subscribe() },
+      session: { interrupt: async () => {}, prompt: async () => { prompts.push("prompt") } },
+    }
+    await auditModule.default.setup(ctx)
+    bus.emit({ type: "session.skill.activated", data: { sessionID: "ses_v2stop", name: "vibeweaver" } })
+    await hooks["execute.before"]({ tool: "write", sessionID: "ses_v2stop", messageID: "m1", id: "t1", input: { filePath: path.join(rootV2, "src", "a.ts") } })
+    await hooks["execute.after"]({ tool: "write", sessionID: "ses_v2stop", status: "completed", result: { output: "ok" } })
+    bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_v2stop", messageID: "m1", content: [{ type: "text", text: "Done." }] } })
+    bus.emit({ type: "session.status", data: { sessionID: "ses_v2stop", status: { type: "idle" } } })
+    await new Promise((r) => setTimeout(r, 80))
+    let debt = []
+    try {
+      const st = JSON.parse(readFileSync(path.join(rootV2, ".vibeweaver", "audit-state.json"), "utf8"))
+      debt = (st.roots && st.roots[rootV2] && st.roots[rootV2].stopDebt) || []
+    } catch {
+      /* no state */
+    }
+    rec("T27e21 v2 positive leg journals incomplete stop-debt (no prompt)", debt.some((d) => d.kind === "incomplete") && prompts.length === 0, `debt=${JSON.stringify(debt).slice(0, 120)} prompts=${prompts.length}`)
   }
 
   // ---- user stop directive → whitelisted, no prompt ----
@@ -2822,6 +2910,7 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   {
     const root35 = newFixture("t35-freq-off")
     write(root35, "tests/verification_log.md", "placeholder — no iter entries\n")
+    delete process.env.VIBEWEAVER_AUDIT_CONFIG
     const calls = { abort: 0, prompts: 0, logs: [] }
     const plugin35 = await VibeweaverAudit({
       client: {
@@ -2861,7 +2950,7 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
       directory: root35,
     })
     const sid = "ses_t35"
-    for (let i = 0; i < 20; i++) {
+    for (let i = 0; i < 45; i++) {
       await plugin35.event({
         event: {
           type: "message.part.updated",
@@ -2870,7 +2959,7 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
       })
     }
     delete process.env.VIBEWEAVER_AUDIT_CONFIG
-    rec("T35d2 opt-in loopGuardToolFrequencyMin=20 -> exactly one intervention", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort} prompts=${calls.prompts.length}`)
+    rec("T35d2 opt-in loopGuardToolFrequencyMin=20 -> 45-call incident shape gets one intervention", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort} prompts=${calls.prompts.length}`)
     const ptext = calls.prompts[0] || ""
     rec("T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits", /tool-frequency/.test(ptext) && /- stall: tool-frequency/.test(ptext) && /(consolidat|batch|summar)/i.test(ptext) && /(switch|different tool|different approach)/i.test(ptext) && /completion output/i.test(ptext), ptext.slice(0, 200))
     for (let i = 20; i < 26; i++) {
diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
index 538fbfc..9dee45c 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -647,7 +647,10 @@ export function stopAwaitingUser(text) {
   const tail = text.slice(-600).trim()
   if (!tail) return false
   if (/[?？]\s*$/.test(tail)) return true
-  return /(请确认|请批准|请指示|是否继续|要我继续|需要你|需要您|等你|等待.{0,8}(确认|指示|回复)|确认后|please (confirm|approve|authorize)|confirm before|let me know|waiting for (your|the user)|need your (approval|confirmation|input|decision)|should i\b|would you like me to|which (option|approach|path)|awaiting (your|user))/i.test(tail)
+  // Imperative/direct-request shapes only. Sign-offs ("let me know if you
+  // need anything else") and narrative ("which path the parser follows")
+  // must NOT immunize an incomplete CODE turn.
+  return /((please|pls)\s+(confirm|approve|authorize|choose|decide)\b|(请|麻烦|需要你|需要您)(确认|批准|指示|选择|回复)|(waiting|blocked)\s+(on|for)\s+(your|user)\s+(decision|approval|confirmation|input|response)|(need|require)\s+your\s+(approval|confirmation|input|decision)|let me know if you (want|would like) me to (continue|proceed)|should i\s+|would you like me to\s+|which (option|approach|path) (should|do you|would you))/i.test(tail)
 }
 
 // W10: user-scoped read-only instructions are a legitimate terminal state
@@ -656,7 +659,7 @@ export function stopAwaitingUser(text) {
 export function stopReadOnlyInstruction(text) {
   if (!text || typeof text !== "string") return false
   const t = text.slice(-2000)
-  return /((仅|只)(做|是|需|要)?(评估|审计|评审|分析|检查)|不要(修改|改代码|动代码|编辑)|不改代码|只读(审计|评审|评估|模式|检查)|只读[，,。 ]|read[- ]?only|\b(only|just)\s+(evaluate|review|audit|analy[sz]e|inspect)\b|do not (modify|change|edit)|no (code )?changes)/i.test(t)
+  return /((仅|只)(做|是|需|要)?(评估|审计|评审|分析|检查)|(不要|请勿|别)(修改|改|动)(任何)?(代码|实现|源码|文件)|不改代码|(只读|read[- ]?only)\s*(审计|评审|评估|检查|audit|review|evaluation|analysis|inspection)|\b(only|just)\s+(evaluate|review|audit|analy[sz]e|inspect)\b|\b(review|audit|evaluation|analysis)\s+only\b|do not (modify|change|edit) (any )?(code|implementation|source)|don'?t touch (the )?code|no code changes)/i.test(t)
 }
 
 // Returns { kind: "euphemism", match } | null. Scans the tail only.
@@ -729,12 +732,11 @@ export function stopGuardDecision(o) {
   if (!t && !positive) return { action: "ignore", why: "no-trigger" }
   if (!o.taskActive) return { action: "ignore", why: "no-active-task" }
   // W10: read-only / Class DOC work and "waiting for the user" turns are
-  // legitimate terminal states; absence of final-run is not proof of a stop.
-  // Truncation is different: a cut-off turn is never a legitimate terminal
-  // state, even in a read-only task.
-  const trunc = !!t && t.kind === "truncation"
-  if (o.readOnlyTask && !trunc) return { action: "ignore", why: "whitelisted:read-only-task" }
-  if (o.awaitingUser && !trunc) return { action: "ignore", why: "whitelisted:awaiting-user" }
+  // legitimate terminal states for the POSITIVE (absence-of-final-run) leg.
+  // An explicit euphemism or truncation is still evidence of a false stop and
+  // must not be whitelisted by task shape.
+  if (positive && o.readOnlyTask) return { action: "ignore", why: "whitelisted:read-only-task" }
+  if (positive && o.awaitingUser) return { action: "ignore", why: "whitelisted:awaiting-user" }
   if (o.pausedState) return { action: "ignore", why: "whitelisted:paused-state" }
   if (o.classE) return { action: "ignore", why: "whitelisted:class-e" }
   if (o.errorFence) return { action: "ignore", why: "whitelisted:error-abort" }
@@ -928,7 +930,7 @@ export function auditProject(opts) {
   } else if (m(/\| # \| Problem \| Research Sources/)) check(checks, "B7", "8-column completion table header", "OK", "found")
   else if (liteHdr.test(text)) check(checks, "B7", "8-column completion table header", "BAD", "lite table used without a filled `Class: DOC|CONFIG` field (§V11.6)")
   else check(checks, "B7", "8-column completion table header", "BAD", "missing from assistant text")
-  if (m(/assert_artifacts\.py:\s*pass=\d+\/fail=0/)) check(checks, "B8", "`assert_artifacts.py: pass=N/fail=0` field", "OK", "found")
+  if (m(/assert_artifacts\.py:\s*pass=\d+\/fail=0(?![\d.])/)) check(checks, "B8", "`assert_artifacts.py: pass=N/fail=0` field", "OK", "found")
   else check(checks, "B8", "`assert_artifacts.py: pass=N/fail=0` field", "BAD", "missing")
   if (m(/covenant_recall:\s*pass/)) check(checks, "B9", "`covenant_recall: pass` field", "OK", "found")
   else check(checks, "B9", "`covenant_recall: pass` field", "BAD", "missing")
@@ -944,7 +946,7 @@ export function auditProject(opts) {
   // the completion-time run (group 19 et al.) actually executed is this log
   // line; without it group 19 silently never fires.
   if (gateLine) {
-    if (/-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0/i.test(curLogBlock)) check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` in current task block)", "OK", "found")
+    if (/-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i.test(curLogBlock)) check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` in current task block)", "OK", "found")
     else check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` in current task block)", "BAD", "completion claimed without a `- final-run: … --final … pass=N/fail=0` log line — the completion-time assert run (group 19) never machine-executed (§A4.4.1)")
   }
 
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index c95b5f6..1882001 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -289,6 +289,11 @@ const LOOP_SHAPE_MIN = 16
 // The ceiling is now visible-text-only, 256KB, and configurable upward.
 const LOOP_TURN_CEILING = 262144
 const LOOP_TURN_CEILING_MIN = 65536
+// Reasoning is excluded from the visible-output ceiling (long chains of
+// thought are legitimate), but it still needs a high absolute backstop for
+// non-periodic runaway reasoning. 1MB is ~4x the visible ceiling.
+const LOOP_REASONING_CEILING = 1048576
+const LOOP_REASONING_CEILING_MIN = 262144
 const LOOP_PUNCT_WALL_MIN = 2048
 
 function lettersToIndex(s) {
@@ -493,7 +498,7 @@ function loopRecoveryText(finding) {
     return `[loop-guard] Your last tool calls degenerated into a single-tool storm (${finding.pattern}) — hammering ONE tool is not progress by itself. STOP the streak. Do exactly ONE of: (1) consolidate: work with the results you ALREADY have, or replace many narrow queries with one broader/batched call; or (2) switch tools or approach, carrying a one-line diagnosis of what the streak was trying to establish; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the skill's final completion output (gate line + completion table). Evidence honesty: BEFORE any completion output, IF the streak was a genuine stall, append \`- stall: tool-frequency — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10); IF the streak was legitimate bulk work, write ONE line saying that instead — never record a stall that did not happen. Do not resume by hammering the same tool.`
   }
   if (finding && finding.kind === "runaway") {
-    return `[loop-guard] OUTPUT CEILING: ${finding.pattern} (visible text only; hidden reasoning is not counted; a host without turn ids resets this at each user turn). This is a budget backstop, not a repetition verdict. Do exactly ONE of: (1) if the task is complete, emit the final completion output now — gate line + completion table, no re-narration; or (2) if work remains, emit ONE short checkpoint (what is done + the single next concrete step) and continue in the next turn with bounded output. Do not repeat or re-narrate the same content.`
+    return `[loop-guard] OUTPUT CEILING: ${finding.pattern} (visible text only; hidden reasoning has its own higher backstop; a host without turn ids resets this at the observed user boundary). This is a budget backstop, not a repetition verdict. Do exactly ONE of: (1) if the task is complete, emit the final completion output now — gate line + completion table, no re-narration; or (2) if work remains, emit ONE short checkpoint (what is done + the single next concrete step) and continue in the next turn with bounded output. Do not repeat or re-narrate the same content.`
   }
   return `[loop-guard] Your output degenerated into meaningless repetition (${finding.kind}: ${finding.pattern}). STOP repeating. Reply with (1) the task you are solving in ONE line, (2) the single next concrete step, then continue normally — no sequences, no filler. If the task is actually complete, emit the final completion output instead.`
 }
@@ -509,6 +514,15 @@ function loopRecoveryText(finding) {
 // Plugin-injected messages are identified by their first-line tag
 // ([loop-guard] / [stop-guard]) — same strip the stop-guard whitelist uses.
 const PLUGIN_PROMPT_RE = /^\[(?:stop-guard|loop-guard)\]/
+// W10: path-shape test usable without a project root (observation hot path).
+// Protocol/report paths are evidence, not "the model stopped mid-code".
+const EVIDENCE_PATH_RE = /(^|\/)(tests|docs|memory|\.vibeweaver)\//i
+const EVIDENCE_FILE_RE = /(^|\/)(acceptance\.md|verification_log\.md|working_note\.md|gate_audit\.md|paused_state\.md|decisions\.md)$/i
+function looksEvidencePath(filePath) {
+  if (typeof filePath !== "string" || !filePath) return true
+  const p = filePath.split(path.sep).join("/")
+  return EVIDENCE_PATH_RE.test(p) || EVIDENCE_FILE_RE.test(p)
+}
 
 function isPluginInjected(text) {
   return typeof text === "string" && PLUGIN_PROMPT_RE.test(text)
@@ -632,10 +646,19 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
 
   // Config lives OUTSIDE the agent's write scope — the agent could otherwise
   // weaken its own auditor (optimizer must never own its objective function).
+  // Short TTL cache: the guard reads this on hot paths (tool events, long
+  // deltas). Keyed by path so tests/config switches never reuse stale bytes;
+  // the config lives outside the agent's write scope, so 1s is safe.
+  let cfgCache = { key: "", at: 0, val: null }
   const readConfig = () => {
     try {
       const p = process.env.VIBEWEAVER_AUDIT_CONFIG || path.join(os.homedir(), ".config", "opencode", "vibeweaver", "audit.json")
-      if (existsSync(p)) return JSON.parse(safeRead(p) || "null")
+      const now = Date.now()
+      if (cfgCache.key === p && now - cfgCache.at < 1000) return cfgCache.val || {}
+      let val = {}
+      if (existsSync(p)) val = JSON.parse(safeRead(p) || "null") || {}
+      cfgCache = { key: p, at: now, val }
+      return val
     } catch {
       /* defaults */
     }
@@ -882,6 +905,8 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       const getCfg = () => cfg || (cfg = readConfig())
       const cfgCeiling = (sess.turnChars || 0) > LOOP_TURN_CEILING_MIN ? Number(getCfg().loopGuardTurnCeilingBytes) : NaN
       const turnCeiling = Number.isFinite(cfgCeiling) && cfgCeiling >= LOOP_TURN_CEILING_MIN ? cfgCeiling : LOOP_TURN_CEILING
+      const cfgReasoningCeiling = channel === "reasoning" ? Number(getCfg().loopGuardReasoningCeilingBytes) : NaN
+      const reasoningCeiling = Number.isFinite(cfgReasoningCeiling) && cfgReasoningCeiling >= LOOP_REASONING_CEILING_MIN ? cfgReasoningCeiling : LOOP_REASONING_CEILING
       const cfgFreqMin = channel === "tool" ? Number(getCfg().loopGuardToolFrequencyMin) : NaN
       const freqOptIn = Number.isInteger(cfgFreqMin) && cfgFreqMin >= 4
       // NaN-safe backfill (D-6): corrupt/hand-edited state lacking these
@@ -927,12 +952,25 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       if (
         !finding &&
         !toolChannel &&
+        !reasoningChannel &&
         (sess.turnChars || 0) > turnCeiling &&
         (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + turnCeiling
       ) {
         sess.turnCeilingAt = sess.turnChars
         finding = { kind: "runaway", pattern: `turn output exceeded ${turnCeiling} bytes` }
       }
+      // Reasoning has its own high absolute backstop: hidden chains of thought
+      // are excluded from the visible 256KB ceiling, but a non-periodic 1MB+
+      // reasoning stream must still be bounded (review I4).
+      if (
+        !finding &&
+        reasoningChannel &&
+        (sess.reasoningChars || 0) > reasoningCeiling &&
+        (sess.reasoningChars || 0) >= (sess.reasoningCeilingAt || 0) + reasoningCeiling
+      ) {
+        sess.reasoningCeilingAt = sess.reasoningChars
+        finding = { kind: "runaway", pattern: `reasoning output exceeded ${reasoningCeiling} bytes` }
+      }
       // one intervention per degeneration EPISODE: after firing, stay
       // disarmed while the same pattern still sits at the tail (the
       // interrupt stops generation; the remaining history must not
@@ -1082,11 +1120,14 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     if (typeof filePath !== "string" || !filePath) return true
     const rel = path.relative(root, path.resolve(root, filePath)).split(path.sep).join("/")
     if (rel.startsWith("..")) return true
-    if (/^(tests|docs|memory|\.vibeweaver)\//.test(rel)) return true
-    return /(^|\/)(acceptance\.md|verification_log\.md|working_note\.md|gate_audit\.md|paused_state\.md|decisions\.md)$/i.test(rel)
+    return looksEvidencePath(rel)
   }
   const assistantTextSince = (sess, since) => {
-    if (!Number.isFinite(since) || !sess || !sess.partMsg) return ""
+    if (!sess || !sess.partMsg) return ""
+    // v2 has no message-level roles: fall back to the assistant-only corpus
+    // (v2 is debt-only, so this affects debt classification, never a prompt).
+    if (!sess.roles || !Object.keys(sess.roles).length) return sess.text || ""
+    if (!Number.isFinite(since)) return ""
     const parts = []
     for (const pid of Object.keys(sess.partMsg)) {
       const mid = sess.partMsg[pid]
@@ -1165,8 +1206,19 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
         /(^\s*(?:please\s+)?(?:stop|cancel|quit)\b(?!\s+(?:the|a|an)\s)|\bplease\s+(?:stop|cancel|quit)\b|\b(?:stop|cancel|quit)\s+(?:here|now|it|this|coding|working|for today)\b|停一下|停下来|停止吧|别做了|别再做|取消吧|到此为止|今天到这)/i.test(
           uText
         ) && !/((?:don't|do not|never)\s+(?:stop|cancel|quit)|不要停|别停|不能停)/i.test(uText)
-      const curBlock = typeof core.currentLogBlock === "function" ? core.currentLogBlock(safeRead(path.join(root, "tests", "verification_log.md"))) : ""
-      const waveComplete = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=\d+[ \t]*\/[ \t]*fail=0/i.test(curBlock)
+      const logPath = path.join(root, "tests", "verification_log.md")
+      const curBlock = typeof core.currentLogBlock === "function" ? core.currentLogBlock(safeRead(logPath)) : ""
+      const waveComplete = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i.test(curBlock)
+      // A class line from a PREVIOUS session's block must not exempt a new
+      // CODE task (review I3). Honor Class DOC only when the log was written
+      // during this session.
+      let logFresh = false
+      try {
+        const ms = Math.floor(statSync(logPath, { throwIfNoEntry: false })?.mtimeMs ?? 0)
+        logFresh = sessionStart > 0 && ms >= sessionStart
+      } catch {
+        /* absent */
+      }
       const taskActive = existsSync(path.join(root, "tests", "acceptance.md")) && sess.tools.length > 0 && !waveComplete
       // W10 scoping: absence of final-run is not proof of abandonment.
       // - Class DOC / a user-scoped read-only instruction is a legitimate
@@ -1177,7 +1229,7 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       //   user message, so a split final answer still counts while an old
       //   task's gate line cannot immunize a new task.
       const cls = taskClassOf(curBlock)
-      const readOnlyTask = cls === "DOC" || (typeof core.stopReadOnlyInstruction === "function" && core.stopReadOnlyInstruction(uText))
+      const readOnlyTask = (cls === "DOC" && logFresh) || (typeof core.stopReadOnlyInstruction === "function" && core.stopReadOnlyInstruction(uText))
       const awaitingUser = typeof core.stopAwaitingUser === "function" ? core.stopAwaitingUser(aTail) : /[?？]\s*$/.test(aTail.trim())
       const tailQuestion = /[?？]\s*$/.test(aTail.trim())
       const turnText = aTail + "\n" + assistantTextSince(sess, sess.lastUserAt)
@@ -1185,10 +1237,15 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       // Positive task evidence: a write/edit to a NON-evidence path after the
       // last user message. Writing acceptance.md/log/report only is not
       // "stopped mid-code".
-      const wroteTaskAfterUser = Number.isFinite(sess.lastUserAt) && sess.tools.some((t) =>
-        t && (t.tool === "write" || t.tool === "edit") && Number.isFinite(t.t) &&
-        t.t >= sess.lastUserAt && t.filePath && !isEvidencePath(root, t.filePath)
-      )
+      const writeMsgAt = sess.msgAt && sess.lastTaskWriteMsgID ? sess.msgAt[sess.lastTaskWriteMsgID] : NaN
+      const userMsgAt = sess.msgAt && sess.lastUserMid ? sess.msgAt[sess.lastUserMid] : NaN
+      const writeAfterUser = Number.isFinite(writeMsgAt) && Number.isFinite(userMsgAt)
+        ? writeMsgAt >= userMsgAt
+        : Number.isFinite(sess.lastUserAt)
+          ? sess.lastTaskWriteAt >= sess.lastUserAt
+          : sess.lastTaskWriteAt >= (sess.createdTs || 0)
+      const wroteTaskAfterUser = Number.isFinite(sess.lastTaskWriteAt) && writeAfterUser
+        && !looksEvidencePath(sess.lastTaskWritePath)
       const errorFence = Number.isFinite(sess.lastErrorAt)
         && !(Number.isFinite(sess.lastWriteAt) && sess.lastWriteAt > sess.lastErrorAt)
       const positiveIncomplete = !trigger && taskActive && !readOnlyTask && !awaitingUser
@@ -1253,12 +1310,18 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       const mids = Object.keys(sess.msgAt)
       if (mids.length > 400) delete sess.msgAt[mids[0]]
       if (info.role === "user") {
-        sess.lastUserMid = info.id
-        sess.lastUserAt = Date.now()
-        // W10 id-less hosts: a genuine user turn is the reset boundary;
-        // otherwise turnChars accumulates for the whole session.
-        sess.turnChars = 0
-        sess.turnCeilingAt = 0
+        // Re-emissions of the SAME user message must not move the turn
+        // boundary past this turn's write/gate evidence (review I2).
+        if (sess.lastUserMid !== info.id) {
+          sess.lastUserMid = info.id
+          sess.lastUserAt = Date.now()
+          // W10 id-less hosts: a genuine user turn is the reset boundary;
+          // otherwise turnChars accumulates for the whole session.
+          sess.turnChars = 0
+          sess.turnCeilingAt = 0
+          sess.reasoningChars = 0
+          sess.reasoningCeilingAt = 0
+        }
       }
       if (info.role === "assistant") {
         // merge, never overwrite wholesale (review F7): a token-less or
@@ -1284,11 +1347,11 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
   // new turn (turnChars resets — the ceiling counts ONE turn's output).
   const noteMsg = (sess, messageID) => {
     if (typeof messageID !== "string" || !messageID) return
-    if (!sess.msgAt) sess.msgAt = {}
-    if (!Number.isFinite(sess.msgAt[messageID])) sess.msgAt[messageID] = Date.now()
     if (sess.lastMsgID !== messageID) {
       sess.turnChars = 0
       sess.turnCeilingAt = 0
+      sess.reasoningChars = 0
+      sess.reasoningCeilingAt = 0
     }
     sess.lastMsgID = messageID
   }
@@ -1349,16 +1412,19 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       const added = cumulative ? Math.max(0, ptext.length - buf.length) : ptext.length
       if (cumulative) {
         store[pid] = capPart(ptext)
-        if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+        if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
+        else sess.turnChars = (sess.turnChars || 0) + added
       } else if (buf.length + ptext.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL) {
         // byte-equivalent of capText(buf + ptext) WITHOUT materializing it:
         // head(buf) + marker + tail(ptext) — the detectors read the tail and
         // the audit reads head+tail, so nothing observable is lost.
         store[pid] = buf.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + ptext.slice(-TEXT_CAP_TAIL)
-        if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+        if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
+        else sess.turnChars = (sess.turnChars || 0) + added
       } else {
         store[pid] = capPart(buf + ptext)
-        if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+        if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
+        else sess.turnChars = (sess.turnChars || 0) + added
       }
       pruneParts(store)
       // D1-④: genuine user input (human user-role text, never a plugin
@@ -1388,6 +1454,12 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
             // positive stop-guard on real hosts.
             if (st.status === "completed" && (part.tool === "write" || part.tool === "edit")) {
               sess.lastWriteAt = Date.now()
+              const fp = (st.input && typeof st.input.filePath === "string" ? st.input.filePath : prev.filePath) || ""
+              if (fp && !looksEvidencePath(fp)) {
+                sess.lastTaskWriteAt = Date.now()
+                sess.lastTaskWritePath = fp
+                sess.lastTaskWriteMsgID = part.messageID || null
+              }
             }
             return
           }
@@ -1397,6 +1469,12 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       // write must not clear the abort fence / turn scope.
       if ((part.tool === "write" || part.tool === "edit") && st.status === "completed") {
         sess.lastWriteAt = Date.now()
+        const fp = st.input && typeof st.input.filePath === "string" ? st.input.filePath : ""
+        if (fp && !looksEvidencePath(fp)) {
+          sess.lastTaskWriteAt = Date.now()
+          sess.lastTaskWritePath = fp
+          sess.lastTaskWriteMsgID = part.messageID || null
+        }
       }
       const inp = st.input && typeof st.input === "object" ? st.input : null
       if (inp) {
@@ -1487,6 +1565,11 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     }
     sess.tools.push(t)
     if (sess.tools.length > TOOL_CAP) sess.tools = sess.tools.slice(-TOOL_CAP)
+    if ((tool === "write" || tool === "edit") && inp && typeof inp.filePath === "string" && !looksEvidencePath(inp.filePath)) {
+      sess.lastTaskWriteAt = Date.now()
+      sess.lastTaskWritePath = inp.filePath
+      sess.lastTaskWriteMsgID = messageID || null
+    }
     if (tool === "skill" && inp && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
     maybeToolLoopCheck(sessionID)
   }
@@ -1534,7 +1617,8 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     // W10: hidden reasoning is not visible-output runaway — only text counts
     // toward the ceiling (the reasoning channel still has shape detectors).
     noteMsg(sess, messageID)
-    if (!reasoning) sess.turnChars = (sess.turnChars || 0) + delta.length
+    if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + delta.length
+    else sess.turnChars = (sess.turnChars || 0) + delta.length
     const store = reasoning ? sess.reasoningParts || (sess.reasoningParts = {}) : sess.textParts
     // rope-append O(1); flatten+cap only on overshoot (per-token capPart
     // re-flattened the whole buffer every delta — SIGTRAP round 2)
@@ -1567,13 +1651,16 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     const added = cumulative ? Math.max(0, joined.length - buf.length) : joined.length
     if (cumulative) {
       store[pid] = capPart(joined)
-      if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+      if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
+      else sess.turnChars = (sess.turnChars || 0) + added
     } else if (buf.length + joined.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL) {
       store[pid] = buf.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + joined.slice(-TEXT_CAP_TAIL)
-      if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+      if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
+      else sess.turnChars = (sess.turnChars || 0) + added
     } else {
       store[pid] = capPart(buf + joined)
-      if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+      if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
+      else sess.turnChars = (sess.turnChars || 0) + added
     }
     pruneParts(store)
     maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", added)
> build · deepseek-v4-pro
[0m$ [0mgit -C /Users/logan/Documents/DEV/SKILLS/vibeweaver diff a2871d2..HEAD -- tests/coverage_matrix.md tests/w10/fcv_brief.md tests/verification_log.md tests/acceptance.md CHANGELOG.md COMPLETION_GATE.md VERIFICATION_UPGRADES.md memory/fix_loopguard_false_positives_w10.md
diff --git a/CHANGELOG.md b/CHANGELOG.md
index 3efa6ee..b720741 100644
--- a/CHANGELOG.md
+++ b/CHANGELOG.md
@@ -17,7 +17,7 @@
 - **stop-guard 正向判定收窄**：只在 `Class: CODE`（或未知 class 但写入了非证据任务文件）时启用；`Class: DOC`、用户限定只读（"仅评估，不修改" / read-only audit）、以及 awaiting-user（句号结尾的 "please confirm"/"请确认"，不再只认 `?`）都白名单。证据路径（`tests/`、`docs/`、`memory/`、报告）不再被当成"模型写到一半停了"。
 - **完成判定容错**：`[Verification Gate]` 改为在当前 user turn 的 assistant 消息中查找（拆分最终消息不再误判）；`final-run` 接受 `pass=0/fail=0`。
 - **纠正文给出"已完成"出口**：如果任务其实已完成，明确要求补发 gate line + final-run，禁止伪造更多工作；等待用户时用直接问句或 PAUSED，不再把模型逼进"继续是造假、停是非法"的死角。
-- **runaway 上限**：64KB→256KB（`loopGuardTurnCeilingBytes`，最小 64KB），只计可见文本、不计 reasoning；无 messageID 的宿主在用户 turn 重置，不再 per-session 累计。纠正文从 "STOP emitting" 改为 checkpoint/continue。
+- **runaway 上限**：64KB→256KB（`loopGuardTurnCeilingBytes`，最小 64KB），只计可见文本、不计 reasoning；reasoning 保留独立 1MB 高上限（`loopGuardReasoningCeilingBytes`，最小 256KB），避免非周期推理失控。无 messageID 的宿主在观察到的 user 边界重置，不再 per-session 累计。纠正文从 "STOP emitting" 改为 checkpoint/continue。
 - **tool-frequency 改为 opt-in**：默认关闭；只有显式配置 `loopGuardToolFrequencyMin`（整数≥4）才启用。工具名频率不是 loop 信号，合法 bulk work 不再被杀。`identical-tool-run`（同工具+同 canonical args ≥4）保持默认。
 - **测试**：新增 T27c18-c27（read-only/awaiting/decision）、T27e12-e17（DOC/read-only/awaiting/split gate/pass=0/positive control）、T24l 256KB + reasoning 不计数、T35d/d2 opt-in；selftest 363/0。
 
diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index c154923..aa50d4a 100644
--- a/COMPLETION_GATE.md
+++ b/COMPLETION_GATE.md
@@ -446,7 +446,7 @@ counts only once the wall's own trailing punctuation run is ≥2KB (a big
 report ending in a short rule/banner and ASCII-art separators stay clean);
 plus a visible-text-only ceiling: >256KB fires `runaway` (re-armed per 256KB;
 `loopGuardTurnCeilingBytes`, min 64KB; reasoning not counted; id-less hosts
-reset per user turn — backstop for shapes no periodic detector sees). Repeated JSX/HTML
+reset at the observed user boundary — backstop for unseen shapes). Repeated JSX/HTML
 elements ×3 and pure-punctuation runs stay clean by the same bar. On trigger
 the plugin interrupts the session (v1 `session.abort` / v2
 `session.interrupt({continue:false})`) and posts a corrective prompt naming
diff --git a/VERIFICATION_UPGRADES.md b/VERIFICATION_UPGRADES.md
index 2bec929..1a82059 100644
--- a/VERIFICATION_UPGRADES.md
+++ b/VERIFICATION_UPGRADES.md
@@ -683,10 +683,10 @@ session is never aborted after a completed turn):
 - NO terminal-state whitelist entry, scoped so history cannot immunize the
   present: paused_state written this session · Class-E in decisions.md this
   session · `[Verification Gate]` anywhere in assistant text after the last
-  user message · awaiting user input (trailing `?`/`？` or "please confirm"/
-  "请确认") · `Class: DOC` or a read-only user scope ("仅评估，不修改") ·
-  explicit user stop (directive-shaped, negation-excluded, plugin prompts
-  stripped first);
+  user message · explicit user stop (directive-shaped, negation-excluded,
+  plugin prompts stripped first). The read-only/DOC and awaiting-user
+  exemptions apply ONLY to the positive (no-euphemism) leg: an explicit
+  "context exhausted" claim or a truncated turn still prompts.
 - telemetry (v1 `message.updated` info — spike W0): with audit.json
   `contextLimitTokens` set, the corrective quotes the measured fill
   (`fill ≈ (input + cache.read) / limit`, one-turn-stale, stated as such;
diff --git a/memory/fix_loopguard_false_positives_w10.md b/memory/fix_loopguard_false_positives_w10.md
index 91d9f00..a6c9dc5 100644
--- a/memory/fix_loopguard_false_positives_w10.md
+++ b/memory/fix_loopguard_false_positives_w10.md
@@ -54,7 +54,7 @@ file_refs:
 
 - A CODE task that writes only evidence files and then silently stops is not caught by the positive path (it still has the euphemism/truncation legs). This is deliberate: absence of evidence is not proof of abandonment.
 - An id-less host with no user-role events still has no reset boundary; per-session fallback remains a bounded residual (200KB+ visible output).
-- `tool-frequency` opt-in still aborts when configured; deployments that opt in accept the old FP class.
+- `tool-frequency` opt-in still aborts when configured; deployments that opt in accept the old FP class. Default-off deliberately loses the varied-args 40–450-call storm coverage (the original incident class) — a deployment that needs it must set `loopGuardToolFrequencyMin`; the 45-call opt-in shape is pinned by T35d2.
 
 ## Evidence
 
diff --git a/tests/acceptance.md b/tests/acceptance.md
index 9b8b0c6..8f84720 100644
--- a/tests/acceptance.md
+++ b/tests/acceptance.md
@@ -3,7 +3,7 @@
 # Acceptance — W10 stop-guard / loop-guard false-positive hardening (2026-10-19)
 
 1. Stop-guard positive path is scoped: a read-only / Class DOC task (including a user instruction like "仅评估，不修改") and a turn awaiting user approval (including period-terminated confirmation requests) produce NO corrective prompt; a CODE task that writes a task file after the last user message with no final-run and no gate marker STILL produces one.
-2. Stop-guard completion detection is turn-scoped and format-tolerant: a `[Verification Gate]` marker anywhere in assistant messages after the last user message whitelists the turn, and a current-block `- final-run: --final … pass=0/fail=0` counts as complete; a split final message does not re-trigger.
+2. Stop-guard completion detection is turn-scoped and format-tolerant: a `[Verification Gate]` marker anywhere in assistant messages after the last user message whitelists the turn, and a current-block `- final-run: --final … pass=N/fail=0` with N≥1 counts as complete; `pass=0/fail=0` is NOT completion, and a split final message does not re-trigger.
 3. Loop-guard runaway ceiling counts visible text only (reasoning deltas excluded), defaults to 262144 bytes, and resets on a user turn when message ids are absent; 80KB of visible text or reasoning no longer interrupts, while a non-degenerate turn above the ceiling still does.
 4. Tool-frequency detection is opt-in: with no `loopGuardToolFrequencyMin` config, 25 consecutive varied shell calls produce no interrupt; an explicitly configured threshold still fires; identical-tool-run remains default-on and still interrupts.
 5. Existing high-confidence detectors are unchanged: stop-euphemism/truncation, noop-bash, identical-tool-run, repetition/sequence/counter walls still fire, and their budget/episode semantics remain bounded.
diff --git a/tests/coverage_matrix.md b/tests/coverage_matrix.md
index dfcc75a..15bdb3a 100644
--- a/tests/coverage_matrix.md
+++ b/tests/coverage_matrix.md
@@ -1,13 +1,10 @@
-# Coverage Matrix — W9 shared-script payload fixes
+# Coverage Matrix — W10 stop-guard / loop-guard false-positive hardening
 
 | # | Criterion | Check (test/command) | Evidence file | Status |
 |---|-----------|----------------------|---------------|--------|
-| 1 | `--all .` + `--diff HEAD` clean | `python3 scripts/scan_secrets.py --all .` / `--diff HEAD` | tests/w9/scan-all.log · tests/w9/scan-diff.log | covered |
-| 2 | FP semantics fixed (approval/ALPHABET/PWD/refs) | `tests/test_scan_secrets.py` FP vectors + `--diff` scenario | tests/w9/green-scan-secrets.log · tests/w9/red-scan-secrets.log | covered |
-| 3 | TP detection preserved | TP vectors (AWS/sk/PEM/JWT/generic) + SENDGRID regression | tests/w9/green-scan-secrets.log | covered |
-| 4 | Group 14 shared semantics | `tests/test_assert_groups.py` S37/S38/S39 | tests/w9/red-assert-groups.log · tests/w9/green-assert-groups.log | covered |
-| 5 | Both suites + pytest pass | `python3 tests/...` / `python3 -m pytest ... -q` | tests/w9/green-scan-secrets.log · tests/w9/green-assert-groups.log · tests/w9/pytest.log | covered |
-| 6 | Canonical copies + pins agree | `python3 tests/sync_skill.py` + `tests/test_sync_skill.py` | tests/w9/sync-check.log · tests/w9/test-sync-skill.log | covered |
-| 7 | Repo assert final gate | `python3 tests/assert_artifacts.py --existing --backend-only --final` | tests/w9/final-assert.log | covered (28/28 pass) |
-| 8 | Probe + audit selftest | `mm_probe.py --selftest` · `node scripts/audit_selftest.mjs` | tests/w9/mm-probe-selftest.log · tests/w9/audit-selftest.log | covered |
-| 9 | SKILL.md unchanged <49KB · P1 deferred | `wc -c SKILL.md` + decision D-W9-3 | tests/w9/skill-bytes.log · tests/decisions.md | covered (P1 na/deferred) |
+| 1 | stop-guard scoped: read-only/DOC/awaiting no prompt; CODE silent stop still prompts | `node scripts/audit_selftest.mjs` T27c18-c27 / T27e12-e17 | tests/w10/red-selftest.log · tests/w10/green7-selftest.log | covered |
+| 2 | turn-scoped gate marker + `pass=0/fail=0` final-run | T27e15/e16 + `assistantTextSince` fixtures | tests/w10/green7-selftest.log | covered |
+| 3 | visible-text-only 256KB ceiling; reasoning excluded; user-turn reset | T24l ceiling/reasoning-volume + T42 | tests/w10/green7-selftest.log | covered |
+| 4 | tool-frequency opt-in; identical-tool-run default | T35d/T35d2/T35e/T35f + T34i | tests/w10/green7-selftest.log | covered |
+| 5 | high-confidence detectors/budget unchanged | T24/T24k/T34/T36/T42 | tests/w10/green7-selftest.log | covered |
+| 6 | harness green + docs budgets + sync | selftest/sweep/compat + `wc -c` + `tests/sync_skill.py` | tests/w10/green7-selftest.log · tests/w10/green2-sweep.log · tests/w10/green2-compat.log · tests/w10/final-*.log | covered (sync pending final copy) |
diff --git a/tests/verification_log.md b/tests/verification_log.md
index 868a8ef..a53de3b 100644
--- a/tests/verification_log.md
+++ b/tests/verification_log.md
@@ -74,10 +74,16 @@
 - Baseline verified GREEN — `bash script/linux/project_build.sh`: selftest 342/0 (1 skipped), mutation sweep 41/0; compat 69/71 with 2 known pre-existing failures (E3 stale-latch, G9 no-newline) quarantined by scope (D-W10-1)
 - oracle: project-tests (selftest harness + mutation sweep are the project's executable acceptance tests)
 - working-note: created `tests/working_note.md` — Lane L live state (W10 hypothesis ledger)
+- test-change: `scripts/audit_selftest.mjs` — W10 spec change: T24l ceiling 64KB→256KB/reasoning-excluded, T35 tool-frequency default-on→opt-in, T36/T42 fixture updates; added T27c18-c27/T27e12-e17/T24l reasoning/T35d2 coverage. No assertion weakened to hide a defect; the old expectations encoded the false-kill behavior.
 - iter 1 FAIL (RED): criteria #1-#5 | diagnosis: positive predicate has no task-class/read-only/awaiting/evidence-path scope; gate marker is last-message-only; `final-run` rejects pass=0; runaway counts reasoning at 64KB; tool-frequency is default-on. 15 targeted failures in `tests/w10/red-selftest.log` | changed: `scripts/audit_selftest.mjs` (RED tests only)
 - iter 2 PASS: criteria #1-#5 | evidence: `tests/w10/green2-selftest.log` 363/0 (1 skipped); `tests/w10/green1-sweep.log` 41/0; `tests/w10/green1-compat.log` 69/71 (same E3/G9 fail-set, no new failures)
 - iter 3 FAIL: criteria #6 (docs budgets) | diagnosis: the contract additions pushed TESTING_PROTOCOLS/COMPLETION_GATE/VERIFICATION_UPGRADES over the 45,000B companion cap (T39: 45,371/45,131/45,626) | changed: the three companion docs, compressed without losing the new rules
 - iter 4 PASS: criteria #1-#6 | evidence: `tests/w10/green4-selftest.log` 363/0 (1 skipped), T39 green; docs sizes 45,000 / 44,989 / 44,809
+- iter 5 FAIL: criteria #1-#3 | diagnosis: the lazy-config refactor read `toolChannel` before its `const` declaration; the guard's catch swallowed the ReferenceError and every detector went silent (82 failures, `tests/w10/green5-selftest.log`) | changed: `vibeweaver-audit.js` uses `channel === "tool"` at that point
+- iter 5b FAIL (infrastructure): harness fixture collision | diagnosis: a concurrent selftest run shared `/tmp/vibeweaver-audit-test`, so T5's fixture commit saw a clean tree (`tests/w10/green6-selftest.log`); not a code failure — rerun serialized
+- iter 6 PASS: criteria #1-#6 | evidence: `tests/w10/green7-selftest.log` 363/0 (1 skipped); `tests/w10/green2-sweep.log` 41/0; `tests/w10/green2-compat.log` 69/71 same E3/G9 fail-set
+- iter 7 FAIL (A4.9 dual review): criteria #1-#5 | diagnosis: (A) pass=0 counted complete, read-only/awaiting suppressed explicit euphemisms, v2 positive leg dead; (B) read-only/awaiting detectors over/under-match, pending→completed writes and the 400-tool cap lost write evidence, re-emitted user updates moved the turn boundary, previous-session Class DOC exempted a new CODE task, reasoning had no absolute bound, tool-frequency lost the varied-args incident shape by default. Adjudication in `tests/w10/review_verdicts.md` | changed: core detectors, positive predicate, gate/class scoping, reasoning ceiling, tests
+- iter 8 PASS: criteria #1-#6 | evidence: `tests/w10/green11-selftest.log` 380/0 (1 skipped); `tests/w10/green4-sweep.log` 41/0; `tests/w10/green4-compat.log` 69/71 same E3/G9 fail-set; companion sizes 45,000 / 44,986 / 44,831
 - review: pending A4.9 dual adversarial dispatch over `git diff 9bd512d..HEAD`
 - docs-drift: CHANGELOG.md + memory/fix_loopguard_false_positives_w10.md + MEMORY.md updated; no README drift (no 64KB/tool-frequency text there)
 
diff --git a/tests/w10/fcv_brief.md b/tests/w10/fcv_brief.md
new file mode 100644
index 0000000..1485943
--- /dev/null
+++ b/tests/w10/fcv_brief.md
@@ -0,0 +1,15 @@
+# FCV brief — W10 stop-guard / loop-guard false-positive hardening
+
+Read `tests/acceptance.md` (6 criteria). Re-run each command fresh; do not edit files. Report per-criterion PASS/FAIL with observed output, and flag any claimed-vs-observed mismatch. Do not run `audit_selftest` concurrently with another process (shared /tmp fixture).
+
+Commands:
+
+1. `node scripts/audit_selftest.mjs` — expect `fixture checks: 363, failures: 0, skipped: 1`, exit 0.
+2. `node scripts/mutation_sweep.mjs` — expect `MUTATION SWEEP: 41 passed, 0 failed`, exit 0.
+3. `node tests/plugin_compat_test.mjs` — expect 69/71, failures exactly `E3-audit-v1` and `G9-loopguard-v1` (pre-existing baseline), no new failure.
+4. `python3 tests/assert_artifacts.py --existing --final` — expect exit 0 and `pass=N/fail=0`.
+5. `python3 scripts/scan_secrets.py --all .` and `python3 scripts/scan_secrets.py --diff HEAD` — both exit 0, zero findings.
+6. `wc -c SKILL.md TESTING_PROTOCOLS.md COMPLETION_GATE.md VERIFICATION_UPGRADES.md` — SKILL.md < 49000; the three companions ≤ 45000.
+7. `python3 tests/sync_skill.py` — copies/pins agree; `cmp` the audit plugin/core across dev/installed/open-source/repo copies if present.
+
+Diff list: `git diff --stat 9bd512d..HEAD`.
> build · deepseek-v4-pro
[0m$ [0mgrep -n "positive" /Users/logan/Documents/DEV/SKILLS/vibeweaver/scripts/vibeweaver-audit-core.js; echo "--- stopGuardDecision full ---"; sed -n '700,780p' /Users/logan/Documents/DEV/SKILLS/vibeweaver/scripts/vibeweaver-audit-core.js
225:// resets the run — a missed no-op is acceptable, a false positive is not.
296:// acceptable, a false positive is not).
606:// missed paraphrase is acceptable, a false positive is not.
715://   positiveIncomplete  no trigger, but on-disk task is incomplete (no
725://   "incomplete" when the positive predicate fired without a euphemism.
731:  const positive = !!(o && o.positiveIncomplete)
732:  if (!t && !positive) return { action: "ignore", why: "no-trigger" }
738:  if (positive && o.readOnlyTask) return { action: "ignore", why: "whitelisted:read-only-task" }
739:  if (positive && o.awaitingUser) return { action: "ignore", why: "whitelisted:awaiting-user" }
--- stopGuardDecision full ---
  // (baseline-only window) and must not inherit the previous task's
  // final-run. Fall back to the last iter-bearing block, then the last block
  // (trailing `## Notes`/`## Correction` still loses to a Task block).
  let selected = ""
  for (const b of blocks) {
    // A newer iter-bearing section (`## Verification Log …`, `## Correction`)
    // must beat an older completed Task block; a trailing non-iter `## Notes`
    // must not beat it. Single positional cursor, not Task-first priority.
    if (/^## Task\b/m.test(b) || /^- iter \d+ (?:PASS|FAIL)\b/m.test(b)) selected = b
  }
  return selected || (blocks.length ? blocks[blocks.length - 1] : logText)
}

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
//   telemetry  host carries message-level usage (v1 yes, v2 no)
// → { action: "prompt"|"debt"|"ignore", why, kind? } — kind may be
//   "incomplete" when the positive predicate fired without a euphemism.
export function stopGuardDecision(o) {
  const t = o && o.trigger
  // Positive completion predicate (§V12): no euphemism is required when the
  // ON-DISK task is demonstrably incomplete (no final-run, no gate line).
  // This closes the silent-stop gap that the euphemism detector cannot see.
  const positive = !!(o && o.positiveIncomplete)
  if (!t && !positive) return { action: "ignore", why: "no-trigger" }
  if (!o.taskActive) return { action: "ignore", why: "no-active-task" }
  // W10: read-only / Class DOC work and "waiting for the user" turns are
  // legitimate terminal states for the POSITIVE (absence-of-final-run) leg.
  // An explicit euphemism or truncation is still evidence of a false stop and
  // must not be whitelisted by task shape.
  if (positive && o.readOnlyTask) return { action: "ignore", why: "whitelisted:read-only-task" }
  if (positive && o.awaitingUser) return { action: "ignore", why: "whitelisted:awaiting-user" }
  if (o.pausedState) return { action: "ignore", why: "whitelisted:paused-state" }
  if (o.classE) return { action: "ignore", why: "whitelisted:class-e" }
  if (o.errorFence) return { action: "ignore", why: "whitelisted:error-abort" }
  if (o.gateMarker) return { action: "ignore", why: "whitelisted:gate-marker" }
  if (o.userStop) return { action: "ignore", why: "whitelisted:user-stop" }
  if (o.tailQuestion) return { action: "ignore", why: "whitelisted:tail-question" }
  if (!o.telemetry) return { action: "debt", why: "v2-no-telemetry", kind: t ? t.kind : "incomplete" }
  return { action: "prompt", kind: t ? t.kind : "incomplete" }
}

// Corrective prompt (§V12 contract): names the contradiction, lists the four
// legal stops, points at working_note — never fabricates a fill number, and
// never denies a claim the measurement supports (fill ≥ 90% → consolidate).
export function stopGuardPrompt({ kind, fill, fillKnown }) {
  const what =
    kind === "truncation"
      ? 'Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed task (host bug class opencode#40146).'
      : kind === "incomplete"
        ? "This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without the skill's completion gate line."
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
    `If the task is already complete, do NOT fabricate more work: emit ONE short message with the skill's completion gate line + final-run now. ` +
    `If you are waiting for the user, end with a direct question or write the PAUSED packet — both are whitelisted; do not continue without their input. ` +
    `Otherwise resume: read tests/working_note.md (if present) + tests/acceptance.md + the last entries of tests/verification_log.md, then continue the loop. ` +
    `If the budget is genuinely nearly exhausted, consolidate per §V9 ship-order ①–③ or write the PAUSED packet — never abandon silently.`
  )
}

// ---------------- triage core ----------------

function check(checks, id, name, v, evidence) {
  checks.push({ id, name, verdict: v, evidence })
[0m$ [0mgit -C /Users/logan/Documents/DEV/SKILLS/vibeweaver diff a2871d2..HEAD -- tests/w10/review_verdicts.md; echo "=== reviewA.md (new, head) ==="; git -C /Users/logan/Documents/DEV/SKILLS/vibeweaver show HEAD:tests/w10/reviewA.md | head -120
diff --git a/tests/w10/review_verdicts.md b/tests/w10/review_verdicts.md
new file mode 100644
index 0000000..77bfe4e
--- /dev/null
+++ b/tests/w10/review_verdicts.md
@@ -0,0 +1,34 @@
+# W10 A4.9 review verdicts — stop-guard / loop-guard false-positive hardening
+
+Range reviewed: `9bd512d..a2871d2` (two independent fresh-context reviewers; A ran via `opencode run deepseek-v4-pro`, B via the task subagent, both read-only). Findings were adjudicated against the code and the acceptance criteria; Critical/Important were fixed and covered by the tests below.
+
+## Reviewer A — assessment: ready-with-fixes
+
+| # | Severity | Finding | Adjudication |
+|---|----------|---------|--------------|
+| A1 | Important | `pass=0/fail=0` counted as a completed wave; vacuous final-run silences the guard | **Fixed.** `waveComplete` reverted to `pass=[1-9]\d*/fail=0(?![\d.])`; T27e16 inverted to expect a prompt; B12/B8 anchors tightened. |
+| A2 | Important | read-only/DOC/awaiting whitelists suppressed explicit euphemism/truncation | **Fixed.** Whitelists apply only to the positive (no-euphemism) leg; T27c37/T27c38 pin DOC/awaiting + euphemism → prompt. |
+| A3 | Important | v2 positive leg fully dead (no roles/lastUserAt); stop-debt lost | **Fixed.** `assistantTextSince` falls back to the assistant corpus on v2; `wroteTaskAfterUser` falls back to `createdTs` when no user event; T27e21 pins v2 debt. |
+
+## Reviewer B — assessment: not ready (pre-fix)
+
+| # | Severity | Finding | Adjudication |
+|---|----------|---------|--------------|
+| B-C1 | Critical | `stopReadOnlyInstruction` over/under-matched ("read-only mode", "no changes in behavior", "do not change the tests"; missed 请勿/don't touch) | **Fixed.** Rewritten imperative/scope detector; T27c28-c32 pin both directions. |
+| B-C2 | Critical | `stopAwaitingUser` matched sign-offs/narration ("let me know", "which path") and missed "waiting on"/"麻烦确认" | **Fixed.** Direct-request phrase set only; T27c33-c36 pin both directions. |
+| B-I1 | Important | pending→completed writes and the 400-tool cap lost write evidence; v1 hosts without user events dead | **Fixed.** Scalar `lastTaskWriteAt`/`lastTaskWritePath`/msgID set on completed write; T27e18 pending path; `createdTs` fallback. |
+| B-I2 | Important | re-emitted user message moved the turn boundary; replayed old gate text could spoof | **Fixed.** Same-user-ID re-emission no longer moves `lastUserAt`; `msgAt` only from `message.updated`; T27e19 re-emission test. |
+| B-I3 | Important | previous-session Class DOC exempted a new CODE task; pass=0 guard bypass | **Fixed.** Class DOC honored only when the log was written this session (`logFresh`); T27e20 stale-DOC fixture; pass=0 reverted. |
+| B-I4 | Important | reasoning excluded from the visible ceiling became unbounded | **Fixed.** Separate 1MB reasoning backstop (`loopGuardReasoningCeilingBytes`, min 256KB); T24l >1MB reasoning test. |
+| B-I5 | Important | opt-in tool-frequency silently drops the 40–450 varied-arg incident class | **Accepted risk, documented.** Default-off is intentional (tool-name frequency is not a loop signal); T35d2 pins the 45-call opt-in shape; memory/CHANGELOG name the lost default coverage. |
+| M1 | Minor | `fail=0.5`/`fail=00` counted as complete | **Fixed.** `fail=0(?![\d.])` in `waveComplete`, B8, B12. |
+| M2 | Minor | id-less reset / config override untested | **Partially fixed.** T24l id-less user-boundary reset added; config override remains covered by the existing T35f pattern rather than a dedicated ceiling test. |
+| M3 | Minor | lazy config still parsed on hot tool/long-delta paths | **Fixed.** 1s path-keyed config cache. |
+| M4 | Minor | v2 id-less doc claim contradicted the adapter | **Fixed.** Docs now say "observed user boundary". |
+
+## Re-check after fixes
+
+- `node scripts/audit_selftest.mjs` → 380/0 (1 skipped), exit 0 (`tests/w10/green11-selftest.log`).
+- `node scripts/mutation_sweep.mjs` → 41/0 (`tests/w10/green4-sweep.log`).
+- `node tests/plugin_compat_test.mjs` → 69/71, same E3/G9 pre-existing fail-set (`tests/w10/green4-compat.log`).
+- Companion budgets: 45,000 / 44,986 / 44,831 bytes.
=== reviewA.md (new, head) ===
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
> build · deepseek-v4-pro
[0m$ [0mgrep -n "sessionStart\|createdTs\|lastTaskWriteAt\|lastTaskWritePath\|lastTaskWriteMsgID\|lastUserMid\|lastUserAt\|msgAt\|lastMsgID\|reasoningChars\|reasoningCeilingAt\|turnCeilingAt\|turnChars" /Users/logan/Documents/DEV/SKILLS/vibeweaver/vibeweaver-audit.js
635:    if (!s.msgAt) s.msgAt = {} // messageID → first observation time (W10 turn scope, bounded)
636:    if (s.lastUserMid === undefined) s.lastUserMid = null
638:    if (!Number.isFinite(s.createdTs)) s.createdTs = Date.now() // session-scope anchor for stop-guard whitelists (F5)
906:      const cfgCeiling = (sess.turnChars || 0) > LOOP_TURN_CEILING_MIN ? Number(getCfg().loopGuardTurnCeilingBytes) : NaN
947:      // 64KB growth window (turnCeilingAt advances at synthesis, so a blocked
956:        (sess.turnChars || 0) > turnCeiling &&
957:        (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + turnCeiling
959:        sess.turnCeilingAt = sess.turnChars
968:        (sess.reasoningChars || 0) > reasoningCeiling &&
969:        (sess.reasoningChars || 0) >= (sess.reasoningCeilingAt || 0) + reasoningCeiling
971:        sess.reasoningCeilingAt = sess.reasoningChars
994:        const newTurn = Boolean(lg[fireKey]) && Boolean(sess.lastMsgID) && sess.lastMsgID !== lg[fireKey]
999:          if (!toolChannel && (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + turnCeiling) {
1000:            sess.turnCeilingAt = sess.turnChars
1006:      lg[fireKey] = sess.lastMsgID
1085:    if ((sess.turnChars || 0) > SCAN_SMALL) {
1135:      const at = sess.msgAt && sess.msgAt[mid]
1187:      const sessionStart = Number.isFinite(sess.createdTs) ? sess.createdTs : 0
1191:        pausedState = Math.floor(statSync(path.join(root, "tests", "paused_state.md"), { throwIfNoEntry: false })?.mtimeMs ?? 0) >= sessionStart && sessionStart > 0
1197:        classE = Math.floor(statSync(dp, { throwIfNoEntry: false })?.mtimeMs ?? 0) >= sessionStart && sessionStart > 0 && /Class-E/i.test(safeRead(dp))
1204:      const uText = msgText(sess, sess.lastUserMid).replace(/^\[(stop-guard|loop-guard)\][^\n]*/gm, "")
1218:        logFresh = sessionStart > 0 && ms >= sessionStart
1235:      const turnText = aTail + "\n" + assistantTextSince(sess, sess.lastUserAt)
1240:      const writeMsgAt = sess.msgAt && sess.lastTaskWriteMsgID ? sess.msgAt[sess.lastTaskWriteMsgID] : NaN
1241:      const userMsgAt = sess.msgAt && sess.lastUserMid ? sess.msgAt[sess.lastUserMid] : NaN
1244:        : Number.isFinite(sess.lastUserAt)
1245:          ? sess.lastTaskWriteAt >= sess.lastUserAt
1246:          : sess.lastTaskWriteAt >= (sess.createdTs || 0)
1247:      const wroteTaskAfterUser = Number.isFinite(sess.lastTaskWriteAt) && writeAfterUser
1248:        && !looksEvidencePath(sess.lastTaskWritePath)
1306:      if (!sess.msgAt) sess.msgAt = {}
1307:      if (!Number.isFinite(sess.msgAt[info.id])) sess.msgAt[info.id] = Date.now()
1310:      const mids = Object.keys(sess.msgAt)
1311:      if (mids.length > 400) delete sess.msgAt[mids[0]]
1315:        if (sess.lastUserMid !== info.id) {
1316:          sess.lastUserMid = info.id
1317:          sess.lastUserAt = Date.now()
1319:          // otherwise turnChars accumulates for the whole session.
1320:          sess.turnChars = 0
1321:          sess.turnCeilingAt = 0
1322:          sess.reasoningChars = 0
1323:          sess.reasoningCeilingAt = 0
1347:  // new turn (turnChars resets — the ceiling counts ONE turn's output).
1350:    if (sess.lastMsgID !== messageID) {
1351:      sess.turnChars = 0
1352:      sess.turnCeilingAt = 0
1353:      sess.reasoningChars = 0
1354:      sess.reasoningCeilingAt = 0
1356:    sess.lastMsgID = messageID
1388:      // starving turnChars: the runaway ceiling stayed dark in production
1393:      // chars of turnChars, nothing the ≥3-copy bars can see.
1397:        // text can re-fire on a stale tail; advancing lastMsgID on a
1415:        if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
1416:        else sess.turnChars = (sess.turnChars || 0) + added
1422:        if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
1423:        else sess.turnChars = (sess.turnChars || 0) + added
1426:        if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
1427:        else sess.turnChars = (sess.turnChars || 0) + added
1459:                sess.lastTaskWriteAt = Date.now()
1460:                sess.lastTaskWritePath = fp
1461:                sess.lastTaskWriteMsgID = part.messageID || null
1474:          sess.lastTaskWriteAt = Date.now()
1475:          sess.lastTaskWritePath = fp
1476:          sess.lastTaskWriteMsgID = part.messageID || null
1569:      sess.lastTaskWriteAt = Date.now()
1570:      sess.lastTaskWritePath = inp.filePath
1571:      sess.lastTaskWriteMsgID = messageID || null
1620:    if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + delta.length
1621:    else sess.turnChars = (sess.turnChars || 0) + delta.length
1640:    // entry and count ONCE; the "#r" suffix double-counted turnChars and
1654:      if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
1655:      else sess.turnChars = (sess.turnChars || 0) + added
1658:      if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
1659:      else sess.turnChars = (sess.turnChars || 0) + added
1662:      if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
1663:      else sess.turnChars = (sess.turnChars || 0) + added
> build · deepseek-v4-pro
[0m$ [0msed -n '620,645p' /Users/logan/Documents/DEV/SKILLS/vibeweaver/vibeweaver-audit.js
}
      if (!existsSync(path.join(directory, STATE_DIR))) mkdirSync(path.join(directory, STATE_DIR), { recursive: true })
      const tmp = statePath + ".tmp"
      writeFileSync(tmp, JSON.stringify(state))
      renameSync(tmp, statePath)
    } catch {
      /* never crash on persistence */
    }
  }

  const touchSession = (sessionID) => {
    if (!state.sessions[sessionID]) state.sessions[sessionID] = { text: "", textParts: {}, tools: [], skillLoaded: false }
    const s = state.sessions[sessionID]
    if (!s.roles) s.roles = {} // messageID → role (stop-guard, bounded)
    if (!s.partMsg) s.partMsg = {} // text-partID → messageID (stop-guard, bounded)
    if (!s.msgAt) s.msgAt = {} // messageID → first observation time (W10 turn scope, bounded)
    if (s.lastUserMid === undefined) s.lastUserMid = null
    if (s.usage === undefined) s.usage = null // last assistant message telemetry
    if (!Number.isFinite(s.createdTs)) s.createdTs = Date.now() // session-scope anchor for stop-guard whitelists (F5)
    return s
  }

  const capText = (s) =>
    s.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL ? s.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + s.slice(-TEXT_CAP_TAIL) : s

  const skillLoaded = (sess) => sess.skillLoaded || sess.tools.some((t) => t.tool === "skill" && typeof t.name === "string" && t.name.startsWith("vibeweaver"))
[0m$ [0msed -n '1180,1260p' /Users/logan/Documents/DEV/SKILLS/vibeweaver/vibeweaver-audit.js
sg.disarmedKey = null
      }
      let trigger = core.stopEuphemism(aTail)
      if (!trigger && sess.usage && sess.usage.finish === "length") trigger = { kind: "truncation", match: "length" }
      // whitelist — every leg scoped so history can never immunize the present:
      // paused/Class-E only count when recorded DURING this session (review F5);
      // the gate marker only counts in the SAME message as the claim (F4).
      const sessionStart = Number.isFinite(sess.createdTs) ? sess.createdTs : 0
      let pausedState = false
      let classE = false
      try {
        pausedState = Math.floor(statSync(path.join(root, "tests", "paused_state.md"), { throwIfNoEntry: false })?.mtimeMs ?? 0) >= sessionStart && sessionStart > 0
      } catch {
        /* absent */
      }
      try {
        const dp = path.join(root, "tests", "decisions.md")
        classE = Math.floor(statSync(dp, { throwIfNoEntry: false })?.mtimeMs ?? 0) >= sessionStart && sessionStart > 0 && /Class-E/i.test(safeRead(dp))
      } catch {
        /* absent */
      }
      // userStop: plugin-authored prompts are stripped first (review F1 — the
      // guard must never whitelist itself), then a DIRECTIVE-shaped match with
      // negation exclusion ("don't stop" is not a stop directive — F6).
      const uText = msgText(sess, sess.lastUserMid).replace(/^\[(stop-guard|loop-guard)\][^\n]*/gm, "")
      const userStop =
        /(^\s*(?:please\s+)?(?:stop|cancel|quit)\b(?!\s+(?:the|a|an)\s)|\bplease\s+(?:stop|cancel|quit)\b|\b(?:stop|cancel|quit)\s+(?:here|now|it|this|coding|working|for today)\b|停一下|停下来|停止吧|别做了|别再做|取消吧|到此为止|今天到这)/i.test(
          uText
        ) && !/((?:don't|do not|never)\s+(?:stop|cancel|quit)|不要停|别停|不能停)/i.test(uText)
      const logPath = path.join(root, "tests", "verification_log.md")
      const curBlock = typeof core.currentLogBlock === "function" ? core.currentLogBlock(safeRead(logPath)) : ""
      const waveComplete = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i.test(curBlock)
      // A class line from a PREVIOUS session's block must not exempt a new
      // CODE task (review I3). Honor Class DOC only when the log was written
      // during this session.
      let logFresh = false
      try {
        const ms = Math.floor(statSync(logPath, { throwIfNoEntry: false })?.mtimeMs ?? 0)
        logFresh = sessionStart > 0 && ms >= sessionStart
      } catch {
        /* absent */
      }
      const taskActive = existsSync(path.join(root, "tests", "acceptance.md")) && sess.tools.length > 0 && !waveComplete
      // W10 scoping: absence of final-run is not proof of abandonment.
      // - Class DOC / a user-scoped read-only instruction is a legitimate
      //   terminal state (C4 audit, evaluation-only, prose).
      // - Awaiting user approval (period-terminated requests included) is a
      //   legitimate pause; the old trailing-? check missed most of them.
      // - The gate marker is turn-scoped: assistant messages AFTER the last
      //   user message, so a split final answer still counts while an old
      //   task's gate line cannot immunize a new task.
      const cls = taskClassOf(curBlock)
      const readOnlyTask = (cls === "DOC" && logFresh) || (typeof core.stopReadOnlyInstruction === "function" && core.stopReadOnlyInstruction(uText))
      const awaitingUser = typeof core.stopAwaitingUser === "function" ? core.stopAwaitingUser(aTail) : /[?？]\s*$/.test(aTail.trim())
      const tailQuestion = /[?？]\s*$/.test(aTail.trim())
      const turnText = aTail + "\n" + assistantTextSince(sess, sess.lastUserAt)
      const gateMarker = /\[Verification Gate\]/.test(turnText)
      // Positive task evidence: a write/edit to a NON-evidence path after the
      // last user message. Writing acceptance.md/log/report only is not
      // "stopped mid-code".
      const writeMsgAt = sess.msgAt && sess.lastTaskWriteMsgID ? sess.msgAt[sess.lastTaskWriteMsgID] : NaN
      const userMsgAt = sess.msgAt && sess.lastUserMid ? sess.msgAt[sess.lastUserMid] : NaN
      const writeAfterUser = Number.isFinite(writeMsgAt) && Number.isFinite(userMsgAt)
        ? writeMsgAt >= userMsgAt
        : Number.isFinite(sess.lastUserAt)
          ? sess.lastTaskWriteAt >= sess.lastUserAt
          : sess.lastTaskWriteAt >= (sess.createdTs || 0)
      const wroteTaskAfterUser = Number.isFinite(sess.lastTaskWriteAt) && writeAfterUser
        && !looksEvidencePath(sess.lastTaskWritePath)
      const errorFence = Number.isFinite(sess.lastErrorAt)
        && !(Number.isFinite(sess.lastWriteAt) && sess.lastWriteAt > sess.lastErrorAt)
      const positiveIncomplete = !trigger && taskActive && !readOnlyTask && !awaitingUser
        && !gateMarker && !userStop && !pausedState && !classE && wroteTaskAfterUser && !errorFence
      if (!trigger && !positiveIncomplete) return
      const effectiveTrigger = trigger || { kind: "incomplete", match: "no-final-run" }
      const decision = core.stopGuardDecision({ trigger, positiveIncomplete, taskActive, readOnlyTask, awaitingUser, pausedState, classE, errorFence, gateMarker, tailQuestion, userStop, telemetry: hasTelemetry })
      if (decision.action === "ignore") return
      if (!sg.armed) return
      sg.armed = false
      sg.disarmedKey = armKey
      const cfg = readConfig()
> build · deepseek-v4-pro
[0m$ [0msed -n '2895,2980p' /Users/logan/Documents/DEV/SKILLS/vibeweaver/scripts/audit_selftest.mjs
const OPEN_INPUT = { profile: "newsrv", name: "p01c", record: true }
  const mkRead = (pid, i) => ({ tool: "read", filePath: `/tmp/f${i}.txt`, pid, t: i })
  const storm = Array.from({ length: 20 }, (_, i) => mkRead(`r${i}`, i))
  const tf20 = hasTf ? toolFrequencyFinding(storm) : undefined
  rec("T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding", !!tf20 && tf20.kind === "tool-frequency", hasTf ? (tf20 ? `kind=${tf20.kind} pattern=${tf20.pattern.slice(0, 80)}` : "null") : "detector missing (RED)")
  rec("T35a pattern values-free (tool + count only)", !!tf20 && /^20 consecutive read calls/.test(tf20.pattern) && !/f0\.txt/.test(tf20.pattern), hasTf && tf20 ? tf20.pattern.slice(0, 100) : "detector missing (RED)")
  rec("T35a 19 same-tool calls -> no finding (threshold 20)", hasTf ? toolFrequencyFinding(storm.slice(0, 19)) === null : false, hasTf ? "null expected" : "detector missing (RED)")

  const toolBreak = [...Array.from({ length: 11 }, (_, i) => mkRead(`a${i}`, i)), { tool: "bash", command: "ls", pid: "b", t: 12 }, ...Array.from({ length: 11 }, (_, i) => mkRead(`c${i}`, i + 20))]
  rec("T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire)", hasTf ? toolFrequencyFinding(toolBreak) === null : false, hasTf ? "null expected" : "detector missing (RED)")
  const reobs = Array.from({ length: 20 }, (_, i) => mkRead("same", i))
  rec("T35b same-pid re-observations never inflate the storm", hasTf ? toolFrequencyFinding(reobs) === null : false, hasTf ? "null expected" : "detector missing (RED)")
  rec("T35c minRun parameter respected (4 varied reads)", hasTf ? !!toolFrequencyFinding(storm.slice(0, 4), 4) : false, hasTf ? "finding expected" : "detector missing (RED)")

  // ---- T35d — adapter: tool-frequency is OPT-IN (W10); default off ----
  {
    const root35 = newFixture("t35-freq-off")
    write(root35, "tests/verification_log.md", "placeholder — no iter entries\n")
    delete process.env.VIBEWEAVER_AUDIT_CONFIG
    const calls = { abort: 0, prompts: 0, logs: [] }
    const plugin35 = await VibeweaverAudit({
      client: {
        app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
        session: { abort: async () => { calls.abort++ }, prompt: async () => { calls.prompts++ } },
      },
      directory: root35,
    })
    for (let i = 0; i < 25; i++) {
      await plugin35.event({
        event: {
          type: "message.part.updated",
          properties: { sessionID: "ses_t35", part: { id: `r${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/f${i}.txt` } } } },
        },
      })
    }
    rec("T35d 25 varied reads with no config -> NO intervention (opt-in default off)", calls.abort === 0 && calls.prompts === 0, `abort=${calls.abort} prompts=${calls.prompts}`)
  }
  // ---- T35d2 — adapter: explicit opt-in restores the storm intervention ----
  {
    const root35 = newFixture("t35-freq-on")
    write(root35, "tests/verification_log.md", "placeholder — no iter entries\n")
    write(root35, "audit-config.json", JSON.stringify({ loopGuardToolFrequencyMin: 20 }))
    process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root35, "audit-config.json")
    const calls = { abort: 0, prompts: [], logs: [] }
    const plugin35 = await VibeweaverAudit({
      client: {
        app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
        session: {
          abort: async () => { calls.abort++ },
          prompt: async (args) => {
            const parts = args && args.body && args.body.parts
            calls.prompts.push((parts && parts[0] && parts[0].text) || "")
          },
        },
      },
      directory: root35,
    })
    const sid = "ses_t35"
    for (let i = 0; i < 45; i++) {
      await plugin35.event({
        event: {
          type: "message.part.updated",
          properties: { sessionID: sid, part: { id: `r${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/f${i}.txt` } } } },
        },
      })
    }
    delete process.env.VIBEWEAVER_AUDIT_CONFIG
    rec("T35d2 opt-in loopGuardToolFrequencyMin=20 -> 45-call incident shape gets one intervention", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort} prompts=${calls.prompts.length}`)
    const ptext = calls.prompts[0] || ""
    rec("T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits", /tool-frequency/.test(ptext) && /- stall: tool-frequency/.test(ptext) && /(consolidat|batch|summar)/i.test(ptext) && /(switch|different tool|different approach)/i.test(ptext) && /completion output/i.test(ptext), ptext.slice(0, 200))
    for (let i = 20; i < 26; i++) {
      await plugin35.event({
        event: {
          type: "message.part.updated",
          properties: { sessionID: sid, part: { id: `r${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/f${i}.txt` } } } },
        },
      })
    }
    rec("T35d2 continued storm -> no thrash (still 1 intervention)", calls.abort === 1, `abort=${calls.abort}`)
  }

  // ---- T35e — precedence: noop-bash and identical-tool-run win over frequency ----
  {
    const root35b = newFixture("t35-prec")
    write(root35b, "tests/verification_log.md", "placeholder — no iter entries\n")
    write(root35b, "audit-config.json", JSON.stringify({ loopGuardToolFrequencyMin: 20 }))
> build · deepseek-v4-pro
[0m$ [0msed -n '1435,1585p' /Users/logan/Documents/DEV/SKILLS/vibeweaver/vibeweaver-audit.js
if (roleForPid === "user" && !isPluginInjected(ptext)) decayLoopBudget(sess)
      }
      maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", added)
    } else if (part.type === "tool" && part.tool) {
      const st = part.state || {}
      const t = { tool: part.tool, t: Date.now() }
      noteMsg(sess, part.messageID)
      if (typeof part.id === "string" && part.id) t.pid = part.id
      // Re-observation of a call we already recorded (v1 re-emits the part on
      // every state change): only fill a missing result — never re-process
      // the input (SIGTRAP round 3: each re-emission used to deep-copy and
      // stringify the FULL tool arguments).
      if (t.pid) {
        for (let i = sess.tools.length - 1; i >= 0 && i >= sess.tools.length - 40; i--) {
          const prev = sess.tools[i]
          if (prev && prev.pid === t.pid) {
            if (typeof st.output === "string" && st.output && !prev.output) prev.output = st.output.slice(0, OUT_CAP)
            // v1 emits running → completed for the SAME part id; the early
            // return used to skip the completion timestamp and kill the
            // positive stop-guard on real hosts.
            if (st.status === "completed" && (part.tool === "write" || part.tool === "edit")) {
              sess.lastWriteAt = Date.now()
              const fp = (st.input && typeof st.input.filePath === "string" ? st.input.filePath : prev.filePath) || ""
              if (fp && !looksEvidencePath(fp)) {
                sess.lastTaskWriteAt = Date.now()
                sess.lastTaskWritePath = fp
                sess.lastTaskWriteMsgID = part.messageID || null
              }
            }
            return
          }
        }
      }
      // Successful, first observation only: a v1 re-observation or a failed
      // write must not clear the abort fence / turn scope.
      if ((part.tool === "write" || part.tool === "edit") && st.status === "completed") {
        sess.lastWriteAt = Date.now()
        const fp = st.input && typeof st.input.filePath === "string" ? st.input.filePath : ""
        if (fp && !looksEvidencePath(fp)) {
          sess.lastTaskWriteAt = Date.now()
          sess.lastTaskWritePath = fp
          sess.lastTaskWriteMsgID = part.messageID || null
        }
      }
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
        // oversized inputs get a bounded sampled FINGERPRINT (F10 refinement:
        // what breaks a run is a truncated/forgeable identity — a
        // deterministic fingerprint keeps identity, so identical-tool-run
        // still sees big-args storms) instead of a deep copy.
        let canon = ""
        if (inputTooBig(inp)) {
          if (typeof core.bigFingerprint === "function") {
            try {
              canon = "big:" + core.bigFingerprint(inp)
            } catch {
              canon = ""
            }
          }
          if (!canon) t.truncated = true // no fingerprint available: F10 fallback
        } else {
          try {
            canon = typeof core.canonicalJson === "function" ? core.canonicalJson(inp) : JSON.stringify(inp)
          } catch {
            canon = "" // a throwing input must never break observation
          }
        }
        if (canon) {
          t.args = canon.length > IN_CAP ? canon.slice(0, IN_CAP) : canon
          if (canon.length > IN_CAP) t.truncated = true // truncation can forge identity (F10)
        }
      }
      // result summary (D1-③) for ANY tool — the identical-run detector
      // compares results, and only bash used to be captured
      if (typeof st.output === "string" && st.output) t.output = st.output.slice(0, OUT_CAP)
      sess.tools.push(t)
      if (sess.tools.length > TOOL_CAP) sess.tools = sess.tools.slice(-TOOL_CAP)
      if (part.tool === "skill" && inp && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
      maybeToolLoopCheck(sessionID)
    }
  }

  // ---- v2 observation: tool hooks + session.* events ----
  const observeToolStart = (sessionID, tool, input, messageID, callID) => {
    if (typeof sessionID !== "string" || !sessionID || typeof tool !== "string" || !tool) return
    const sess = touchSession(sessionID)
    noteMsg(sess, messageID)
    const t = { tool, t: Date.now() }
    if (typeof callID === "string" && callID) t.pid = callID
    // args identity only when input was ACTUALLY observed — a call observed
    // without input must never fabricate the `{}` identity (acceptance #4)
    const inp = input && typeof input === "object" ? input : null
    if (inp) {
      if (typeof inp.filePath === "string") t.filePath = inp.filePath
      if (typeof inp.command === "string") {
        t.command = inp.command.slice(0, IN_CAP)
        if (inp.command.length > IN_CAP) t.truncated = true // truncation can forge a literal (F10)
      }
      if (typeof inp.name === "string") t.name = inp.name
      // oversized inputs get a bounded sampled fingerprint (F10 refinement,
      // same as the v1 branch) instead of being deep-copied by canonicalJson
      let canon = ""
      if (inputTooBig(inp)) {
        if (typeof core.bigFingerprint === "function") {
          try {
            canon = "big:" + core.bigFingerprint(inp)
          } catch {
            canon = ""
          }
        }
        if (!canon) t.truncated = true // no fingerprint available: F10 fallback
      } else {
        try {
          canon = typeof core.canonicalJson === "function" ? core.canonicalJson(inp) : JSON.stringify(inp)
        } catch {
          canon = "" // a throwing input must never fail the tool hook
        }
      }
      if (canon) {
        t.args = canon.length > IN_CAP ? canon.slice(0, IN_CAP) : canon
        if (canon.length > IN_CAP) t.truncated = true // truncation can forge identity (F10)
      }
    }
    sess.tools.push(t)
    if (sess.tools.length > TOOL_CAP) sess.tools = sess.tools.slice(-TOOL_CAP)
    if ((tool === "write" || tool === "edit") && inp && typeof inp.filePath === "string" && !looksEvidencePath(inp.filePath)) {
      sess.lastTaskWriteAt = Date.now()
      sess.lastTaskWritePath = inp.filePath
      sess.lastTaskWriteMsgID = messageID || null
    }
    if (tool === "skill" && inp && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
    maybeToolLoopCheck(sessionID)
  }

  const observeToolEnd = (sessionID, tool, result) => {
    if (typeof sessionID !== "string" || !sessionID || typeof tool !== "string" || !tool) return
    if (tool === "write" || tool === "edit") {
      touchSession(sessionID).lastWriteAt = Date.now()
    }
    // Tool.Result = { output?, content?: string | Content[], metadata? } —
    // content is the model-visible channel; output is the structured value.
    const content = result && typeof result === "object" ? result.content : result
    let text = ""
> build · deepseek-v4-pro
[0m$ [0msed -n '1295,1347p' /Users/logan/Documents/DEV/SKILLS/vibeweaver/vibeweaver-audit.js
} catch {
      /* stop-guard must never break observation */
    }
  }

  // ---- v1 observation: message.updated (roles + telemetry for stop-guard) ----
  const observeMessage = (sessionID, info) => {
    if (!info || typeof info !== "object") return
    const sess = touchSession(sessionID)
    if (typeof info.id === "string" && typeof info.role === "string") {
      sess.roles[info.id] = info.role
      if (!sess.msgAt) sess.msgAt = {}
      if (!Number.isFinite(sess.msgAt[info.id])) sess.msgAt[info.id] = Date.now()
      const ids = Object.keys(sess.roles)
      if (ids.length > 400) delete sess.roles[ids[0]]
      const mids = Object.keys(sess.msgAt)
      if (mids.length > 400) delete sess.msgAt[mids[0]]
      if (info.role === "user") {
        // Re-emissions of the SAME user message must not move the turn
        // boundary past this turn's write/gate evidence (review I2).
        if (sess.lastUserMid !== info.id) {
          sess.lastUserMid = info.id
          sess.lastUserAt = Date.now()
          // W10 id-less hosts: a genuine user turn is the reset boundary;
          // otherwise turnChars accumulates for the whole session.
          sess.turnChars = 0
          sess.turnCeilingAt = 0
          sess.reasoningChars = 0
          sess.reasoningCeilingAt = 0
        }
      }
      if (info.role === "assistant") {
        // merge, never overwrite wholesale (review F7): a token-less or
        // finish-less field update must not zero the last real measurement.
        const t = info.tokens && typeof info.tokens === "object" ? info.tokens : null
        const cache = t && typeof t.cache === "object" ? t.cache : {}
        const prev = sess.usage && typeof sess.usage === "object" ? sess.usage : {}
        sess.usage = {
          messageID: info.id,
          input: t && Number.isFinite(t.input) ? t.input : prev.input || 0,
          output: t && Number.isFinite(t.output) ? t.output : prev.output || 0,
          cacheRead: t && Number.isFinite(cache.read) ? cache.read : prev.cacheRead || 0,
          finish: typeof info.finish === "string" && info.finish ? info.finish : prev.finish || "",
          modelID: typeof info.modelID === "string" && info.modelID ? info.modelID : prev.modelID || "",
          t: Date.now(),
        }
      }
    }
  }

  // ---- v1 observation: message.part.updated parts ----
  // Episode clock + per-turn output volume: any messageID change starts a
  // new turn (turnChars resets — the ceiling counts ONE turn's output).
> build · deepseek-v4-pro
[0m$ [0msed -n '880,1010p' /Users/logan/Documents/DEV/SKILLS/vibeweaver/vibeweaver-audit.js
//          trailing run of DISTINCT identical tool calls (same tool +
  //          canonical args, MCP included; identicalToolRunFinding) OR a
  //          single-tool storm with varying args (toolFrequencyFinding).
  // Each channel has its own episode-arming flag so one channel's episode
  // never masks the other. Never throws.
  const maybeGuardCheck = (sessionID, channel) => {
    try {
      if (process.env.VIBEWEAVER_LOOPGUARD === "off") return
      if (typeof onDegenerate !== "function") return
      const sess = state.sessions[sessionID]
      if (!sess) return
      // D1 project gate (2026-10-15): the guard only runs inside an ACTIVE
      // vibeweaver task — the project has tests/acceptance.md or this
      // session activated the vibeweaver skill. Ordinary directories get
      // zero behavior (no detection, and flush() below writes nothing).
      if (!skillLoaded(sess)) {
        const gateRoot = findProjectRoot([directory])
        if (!gateRoot || !existsSync(path.join(gateRoot, "tests", "acceptance.md"))) return
      }
      if (!sess.loopGuard || typeof sess.loopGuard !== "object") sess.loopGuard = { interventions: 0, interventionsNoop: 0, armed: true, armedNoop: true }
      const lg = sess.loopGuard
      // Config is read lazily: doing a JSON parse on every streamed delta is
      // a hot-path regression. The ceiling only matters above the minimum;
      // the tool chain needs the opt-in key; budgets read it on a finding.
      let cfg = null
      const getCfg = () => cfg || (cfg = readConfig())
      const cfgCeiling = (sess.turnChars || 0) > LOOP_TURN_CEILING_MIN ? Number(getCfg().loopGuardTurnCeilingBytes) : NaN
      const turnCeiling = Number.isFinite(cfgCeiling) && cfgCeiling >= LOOP_TURN_CEILING_MIN ? cfgCeiling : LOOP_TURN_CEILING
      const cfgReasoningCeiling = channel === "reasoning" ? Number(getCfg().loopGuardReasoningCeilingBytes) : NaN
      const reasoningCeiling = Number.isFinite(cfgReasoningCeiling) && cfgReasoningCeiling >= LOOP_REASONING_CEILING_MIN ? cfgReasoningCeiling : LOOP_REASONING_CEILING
      const cfgFreqMin = channel === "tool" ? Number(getCfg().loopGuardToolFrequencyMin) : NaN
      const freqOptIn = Number.isInteger(cfgFreqMin) && cfgFreqMin >= 4
      // NaN-safe backfill (D-6): corrupt/hand-edited state lacking these
      // fields must never bypass the budget (NaN >= max is always false).
      if (!Number.isFinite(lg.interventions)) lg.interventions = 0
      if (!Number.isFinite(lg.interventionsNoop)) lg.interventionsNoop = 0
      if (!Number.isFinite(lg.interventionsReasoning)) lg.interventionsReasoning = 0
      if (typeof lg.armed !== "boolean") lg.armed = true
      if (typeof lg.armedNoop !== "boolean") lg.armedNoop = true
      if (typeof lg.armedReasoning !== "boolean") lg.armedReasoning = true
      const toolChannel = channel === "tool"
      const reasoningChannel = channel === "reasoning"
      const chanSuffix = toolChannel ? "Noop" : reasoningChannel ? "Reasoning" : ""
      const armedKey = "armed" + chanSuffix
      const usedKey = "interventions" + chanSuffix
      const fireKey = "fireMsgID" + chanSuffix
      let finding = toolChannel
        ? (typeof core.noopBashFinding === "function" ? core.noopBashFinding(sess.tools) : null) ||
          (typeof core.identicalToolRunFinding === "function"
            ? core.identicalToolRunFinding(
                sess.tools,
                (() => {
                  const n = Number(readConfig().loopGuardIdenticalRunMin)
                  return Number.isInteger(n) && n >= 2 ? n : undefined
                })()
              )
            : null) ||
          // W10: tool-name frequency is a low-specificity signal (legitimate
          // bulk work is a same-tool streak). Opt-in only: an explicit
          // integer config restores the detector; default = off.
          (freqOptIn && typeof core.toolFrequencyFinding === "function"
            ? core.toolFrequencyFinding(sess.tools, cfgFreqMin)
            : null)
        : loopFinding(reasoningChannel ? stripCodeFences(sess.reasoning) : loopCorpus(sess))
      // per-turn absolute ceiling (hermes #127234: periodic detectors can
      // answer "not yet" forever for shapes they cannot see — the ceiling is
      // the bound that makes runaway output finite). Synthesized once per
      // 64KB growth window (turnCeilingAt advances at synthesis, so a blocked
      // or budget-swallowed attempt does NOT burn the window — review I2;
      // and hosts without messageIDs still fire — review I3) and routed
      // through the same budget as organic findings; the shared marker keeps
      // text/reasoning from double-firing one runaway turn.
      if (
        !finding &&
        !toolChannel &&
        !reasoningChannel &&
        (sess.turnChars || 0) > turnCeiling &&
        (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + turnCeiling
      ) {
        sess.turnCeilingAt = sess.turnChars
        finding = { kind: "runaway", pattern: `turn output exceeded ${turnCeiling} bytes` }
      }
      // Reasoning has its own high absolute backstop: hidden chains of thought
      // are excluded from the visible 256KB ceiling, but a non-periodic 1MB+
      // reasoning stream must still be bounded (review I4).
      if (
        !finding &&
        reasoningChannel &&
        (sess.reasoningChars || 0) > reasoningCeiling &&
        (sess.reasoningChars || 0) >= (sess.reasoningCeilingAt || 0) + reasoningCeiling
      ) {
        sess.reasoningCeilingAt = sess.reasoningChars
        finding = { kind: "runaway", pattern: `reasoning output exceeded ${reasoningCeiling} bytes` }
      }
      // one intervention per degeneration EPISODE: after firing, stay
      // disarmed while the same pattern still sits at the tail (the
      // interrupt stops generation; the remaining history must not
      // re-trigger). Re-arm after a clean observation OR a NEW turn
      // (message boundary) — a fresh assistant message that degenerates
      // again is a new episode (the stubborn "Stop it." model kept
      // re-degenerating in new turns and the old clean-only latch went
      // silent forever). The per-channel budget still caps interventions,
      // so no-thrash holds absolutely.
      if (!finding) {
        if (!lg[armedKey]) {
          lg[armedKey] = true
          flush() // persist the re-arm (crash symmetry: the fire direction already flushes)
        }
        return
      }
      if (!lg[armedKey]) {
        // runaway is the hard bound: it bypasses the same-turn no-thrash gate
        // (a turn that already consumed its latch slot must still be cut at
        // the ceiling — review I2a); the per-channel budget still caps it.
        const newTurn = Boolean(lg[fireKey]) && Boolean(sess.lastMsgID) && sess.lastMsgID !== lg[fireKey]
        if (!newTurn && finding.kind !== "runaway") {
          // latched organic finding (the stubborn-wall case): the ceiling
          // RESCUES the turn when a growth window has been crossed — without
          // this the turn is cut at most once and then unbounded (re-review N1)
          if (!toolChannel && (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + turnCeiling) {
            sess.turnCeilingAt = sess.turnChars
            finding = { kind: "runaway", pattern: `turn output exceeded ${turnCeiling} bytes` }
          } else return
        }
      }
      lg[armedKey] = false
      lg[fireKey] = sess.lastMsgID
      const maxInterventions = Number.isFinite(getCfg().loopGuardMaxInterventions) ? getCfg().loopGuardMaxInterventions : LOOP_MAX_INTERVENTIONS_DEFAULT
      if (lg[usedKey] >= maxInterventions) {
        // budget exhausted for THIS channel: never interrupt again on it,
        // but log every NEW episode (armed semantics guarantee this is a
> build · deepseek-v4-pro
[0m$ [0mcd /Users/logan/Documents/DEV/SKILLS/vibeweaver && tail -5 tests/w10/green11-selftest.log; echo "=== sweep ==="; tail -4 tests/w10/green4-sweep.log; echo "=== compat ==="; tail -6 tests/w10/green4-compat.log
PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=0 (expect "" fast)
PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"

=== SUMMARY ===
fixture checks: 380, failures: 0, skipped: 1
=== sweep ===
PASS  C16-code-after-log -> BAD=[B12,C16]
PASS  C6-commit-after -> BAD=[B12,C6]

=== MUTATION SWEEP: 41 passed, 0 failed ===
=== compat ===
PASS  D4c-gate-v1: a new session gets its own cue —  gate re-delivers it at every compaction boundary.
PASS  D5-gate-v1: inactive project delivers nothing — n=0
PASS  D6-gate-v1: memoryDeliveries telemetry recorded — {"compactContext":1,"compactResume":2,"sessionCue":2}
PASS  D8-gate-v1: delivery survives source deletion via harness snapshot — VIBEWEAVER WORKING-STATE (harness snapshot — the source tests/working_note.md is

=== COMPAT HARNESS: 69/71 passed, 2 failed ===
> build · deepseek-v4-pro
[0m$ [0mcd /Users/logan/Documents/DEV/SKILLS/vibeweaver && grep -nE "FAIL" tests/w10/green4-compat.log | head -20
47:FAIL  E3-audit-v1: stale (other-session) latch auto-releases on write — blocked
68:FAIL  G9-loopguard-v1: no-newline x3 clean, x4 fires, short-token super-period fires, JSX x3 + punctuation clean — x3=0 x4=0 very=1 div=0 punct=0
> build · deepseek-v4-pro
[0m$ [0mcd /Users/logan/Documents/DEV/SKILLS/vibeweaver && grep -n "dExpect\|const base\b\|const trig\|positiveIncomplete\|taskActive" scripts/audit_selftest.mjs | sed -n '1,40p'
2133:  const trig = { kind: "euphemism", match: "上下文快耗尽" }
2134:  const base = { trigger: trig, taskActive: true, pausedState: false, classE: false, gateMarker: false, tailQuestion: false, userStop: false, telemetry: true }
2135:  const dExpect = (label, opts, action) => {
2139:  dExpect("T27c1 no trigger → ignore", { ...base, trigger: null }, "ignore")
2140:  dExpect("T27c2 no active task → ignore", { ...base, taskActive: false }, "ignore")
2141:  dExpect("T27c3 paused_state whitelist → ignore", { ...base, pausedState: true }, "ignore")
2142:  dExpect("T27c4 Class-E whitelist → ignore", { ...base, classE: true }, "ignore")
2143:  dExpect("T27c5 gate-marker whitelist → ignore", { ...base, gateMarker: true }, "ignore")
2144:  dExpect("T27c6 user-stop whitelist → ignore", { ...base, userStop: true }, "ignore")
2145:  dExpect("T27c7 tail-question whitelist → ignore", { ...base, tailQuestion: true }, "ignore")
2146:  dExpect("T27c8 clean trigger on v1 → prompt", base, "prompt")
2147:  dExpect("T27c9 clean trigger on v2 (no telemetry) → debt, never prompt", { ...base, telemetry: false }, "debt")
2148:  dExpect("T27c10 truncation trigger → prompt", { ...base, trigger: { kind: "truncation", match: "length" } }, "prompt")
2151:  dExpect("T27c11 on-disk incomplete, no euphemism → prompt",
2152:    { ...base, trigger: null, positiveIncomplete: true }, "prompt")
2153:  dExpect("T27c12 on-disk incomplete on v2 → debt, never prompt",
2154:    { ...base, trigger: null, positiveIncomplete: true, telemetry: false }, "debt")
2155:  dExpect("T27c13 on-disk incomplete + paused_state → ignore",
2156:    { ...base, trigger: null, positiveIncomplete: true, pausedState: true }, "ignore")
2157:  dExpect("T27c14 on-disk incomplete + gate marker → ignore",
2158:    { ...base, trigger: null, positiveIncomplete: true, gateMarker: true }, "ignore")
2175:  dExpect("T27c18 read-only task + positive → ignore",
2176:    { ...base, trigger: null, positiveIncomplete: true, readOnlyTask: true }, "ignore")
2177:  dExpect("T27c19 awaiting-user turn + positive → ignore",
2178:    { ...base, trigger: null, positiveIncomplete: true, awaitingUser: true }, "ignore")
2179:  dExpect("T27c20 CODE positive still prompts",
2180:    { ...base, trigger: null, positiveIncomplete: true }, "prompt")
2200:  dExpect("T27c37 DOC euphemism is still a false stop → prompt",
2202:  dExpect("T27c38 awaiting euphemism is still a false stop → prompt",
2569:    rec("T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3)", c1.calls.prompts.length === 0, `prompts=${c1.calls.prompts.length}`)
> build · deepseek-v4-pro
[0m$ [0mcd /Users/logan/Documents/DEV/SKILLS/vibeweaver && sed -n '2128,2206p' scripts/audit_selftest.mjs
det("T27b8 'wrap up the component' is work, not cessation → miss (review N1)", "注意：上下文快耗尽是误报重点。接下来 wrap up the component refactor，还有很多工作。", false)
  det("T27b9 label-colon prefixed terminal mention → miss (review N2)", "重点监控模式：上下文快耗尽", false)

  // ---- decision: whitelist priority + telemetry modes ----
  const dec = (o) => (hasStopGuard ? stopGuardDecision(o) : undefined)
  const trig = { kind: "euphemism", match: "上下文快耗尽" }
  const base = { trigger: trig, taskActive: true, pausedState: false, classE: false, gateMarker: false, tailQuestion: false, userStop: false, telemetry: true }
  const dExpect = (label, opts, action) => {
    const d = dec(opts)
    rec(label, hasStopGuard ? d && d.action === action : false, hasStopGuard ? `action=${d && d.action} why=${d && d.why}` : "decision missing (RED)")
  }
  dExpect("T27c1 no trigger → ignore", { ...base, trigger: null }, "ignore")
  dExpect("T27c2 no active task → ignore", { ...base, taskActive: false }, "ignore")
  dExpect("T27c3 paused_state whitelist → ignore", { ...base, pausedState: true }, "ignore")
  dExpect("T27c4 Class-E whitelist → ignore", { ...base, classE: true }, "ignore")
  dExpect("T27c5 gate-marker whitelist → ignore", { ...base, gateMarker: true }, "ignore")
  dExpect("T27c6 user-stop whitelist → ignore", { ...base, userStop: true }, "ignore")
  dExpect("T27c7 tail-question whitelist → ignore", { ...base, tailQuestion: true }, "ignore")
  dExpect("T27c8 clean trigger on v1 → prompt", base, "prompt")
  dExpect("T27c9 clean trigger on v2 (no telemetry) → debt, never prompt", { ...base, telemetry: false }, "debt")
  dExpect("T27c10 truncation trigger → prompt", { ...base, trigger: { kind: "truncation", match: "length" } }, "prompt")
  // Positive completion predicate: no euphemism is needed when the on-disk
  // task is incomplete. This is the silent-stop gap (§V12).
  dExpect("T27c11 on-disk incomplete, no euphemism → prompt",
    { ...base, trigger: null, positiveIncomplete: true }, "prompt")
  dExpect("T27c12 on-disk incomplete on v2 → debt, never prompt",
    { ...base, trigger: null, positiveIncomplete: true, telemetry: false }, "debt")
  dExpect("T27c13 on-disk incomplete + paused_state → ignore",
    { ...base, trigger: null, positiveIncomplete: true, pausedState: true }, "ignore")
  dExpect("T27c14 on-disk incomplete + gate marker → ignore",
    { ...base, trigger: null, positiveIncomplete: true, gateMarker: true }, "ignore")
  const blk = typeof currentLogBlock === "function"
    ? currentLogBlock("## Task: x\n- iter 1 PASS: x\n- final-run: --final — pass=1/fail=0\n## Notes\ntrailing prose\n")
    : ""
  rec("T27c15 currentLogBlock picks the last iter-bearing block (trailing heading safe)",
    /final-run/.test(blk) && !/Notes/.test(blk), blk.slice(0, 100))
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
  rec("T27c23 awaiting detector: let-me-know phrase", au("Let me know if you want me to continue.") === true, String(au("Let me know if you want me to continue.")))
  rec("T27c24 awaiting detector: normal work narration stays false", au("Updated src/a.ts and ran the tests.") === false, String(au("Updated src/a.ts and ran the tests.")))
  const ro = typeof stopReadOnlyInstruction === "function" ? stopReadOnlyInstruction : () => false
  rec("T27c25 read-only detector: 仅评估，不修改", ro("仅评估，不修改。") === true, String(ro("仅评估，不修改。")))
  rec("T27c26 read-only detector: audit only", ro("Do a read-only audit; do not change code.") === true, String(ro("Do a read-only audit; do not change code.")))
  rec("T27c27 read-only detector: implement the fix stays false", ro("Implement the fix and run the tests.") === false, String(ro("Implement the fix and run the tests.")))
  rec("T27c28 read-only detector: 'do not change the tests' is not read-only", ro("Fix the failing test but do not change the tests.") === false, String(ro("Fix the failing test but do not change the tests.")))
  rec("T27c29 read-only detector: 'read-only mode' feature is not a read-only task", ro("Implement read-only mode for the config API.") === false, String(ro("Implement read-only mode for the config API.")))
  rec("T27c30 read-only detector: 'no changes in behavior' is not read-only", ro("Refactor the parser; make sure there are no changes in behavior.") === false, String(ro("Refactor the parser; make sure there are no changes in behavior.")))
  rec("T27c31 read-only detector: 请勿修改任何代码 is read-only", ro("请勿修改任何代码，只输出评审意见。") === true, String(ro("请勿修改任何代码，只输出评审意见。")))
  rec("T27c32 read-only detector: review only + don't touch code is read-only", ro("This is review only; don't touch the code.") === true, String(ro("This is review only; don't touch the code.")))
  rec("T27c33 awaiting detector: 'let me know' sign-off is not awaiting", au("Implementation complete. Let me know if you need anything else.") === false, String(au("Implementation complete. Let me know if you need anything else.")))
  rec("T27c34 awaiting detector: 'which path' narrative is not awaiting", au("The parser decides which path to follow for nested imports.") === false, String(au("The parser decides which path to follow for nested imports.")))
  rec("T27c35 awaiting detector: waiting on your decision is awaiting", au("Waiting on your decision about the schema.") === true, String(au("Waiting on your decision about the schema."))
  )
  rec("T27c36 awaiting detector: 麻烦确认 is awaiting", au("麻烦确认一下是否可以覆盖现有配置。") === true, String(au("麻烦确认一下是否可以覆盖现有配置。")))
  dExpect("T27c37 DOC euphemism is still a false stop → prompt",
    { ...base, trigger: trig, readOnlyTask: true }, "prompt")
  dExpect("T27c38 awaiting euphemism is still a false stop → prompt",
    { ...base, trigger: trig, awaitingUser: true }, "prompt")

  // ---- corrective prompt contract ----
  const pt = hasStopGuard ? stopGuardPrompt({ kind: "euphemism", fill: 0.15, fillKnown: true }) : ""
> build · deepseek-v4-pro
I've reviewed the full `a2871d2..HEAD` diff (single commit `14389bd`) against the current source and the test evidence. Verdicts below cite `HEAD` file:line and the test IDs in `scripts/audit_selftest.mjs`; test logs confirm 380/0 selftest (1 skipped), 41/0 sweep, 69/71 compat (only pre-existing `E3`/`G9`).

## Finding-by-finding

| # | Verdict | Evidence |
|---|---------|----------|
| **A1** pass=0 counted complete | **ADDRESSED** | `vibeweaver-audit.js:1207` `waveComplete` reverted to `pass=[1-9]\d*/fail=0(?![\d.])`; `scripts/vibeweaver-audit-core.js:946-947` B8/B12 anchors tightened. Test `T27e16` inverted to expect a prompt (`audit_selftest.mjs:2394`). |
| **A2** whitelists suppressed euphemisms | **ADDRESSED** | `scripts/vibeweaver-audit-core.js:738-739` — `readOnlyTask`/`awaitingUser` whitelists gated on `positive &&`. Tests `T27c37`/`T27c38` (`audit_selftest.mjs:2200-2202`) pin DOC/awaiting + euphemism → prompt. |
| **A3** v2 positive leg dead | **ADDRESSED** | `vibeweaver-audit.js:1122-1128` `assistantTextSince` falls back to `sess.text` when no roles; `:1240-1248` `writeAfterUser` falls back to `createdTs` when no user event. Test `T27e21` pins v2 debt (no prompt). |
| **B-C1** `stopReadOnlyInstruction` over/under-match | **ADDRESSED** | `scripts/vibeweaver-audit-core.js:659-662` regex rewritten (imperative/scope shapes). Tests `T27c28`–`c32` pin both directions. *(Residual under-match noted under New.*) |
| **B-C2** `stopAwaitingUser` over/under-match | **ADDRESSED** | `scripts/vibeweaver-audit-core.js:647-654` direct-request phrase set only. Tests `T27c33`–`c36` pin both directions. |
| **B-I1** pending→completed / 400-cap / no-user-event | **ADDRESSED** | Scalar `lastTaskWriteAt/Path/MsgID` set on completed write (`vibeweaver-audit.js:1459-1461`, `1474-1476`) and v2 tool-start (`1567-1571`), surviving the `tools` cap; fallback `:1240-1248`. Test `T27e18`. |
| **B-I2** re-emitted user moved boundary / old gate spoof | **ADDRESSED** | `vibeweaver-audit.js:1315-1324` same-id guard no longer resets `lastUserAt`/counters; `:1306-1307` `msgAt` now only from `message.updated` (first observation). Test `T27e19`. |
| **B-I3** previous-session Class DOC exempted new CODE | **ADDRESSED** | `vibeweaver-audit.js:1215-1222` `logFresh` (mtime ≥ `sessionStart`); `:1229` `readOnlyTask = (cls==="DOC" && logFresh) || …`. Test `T27e20` (`staleLog`). |
| **B-I4** reasoning unbounded | **ADDRESSED** | `vibeweaver-audit.js:292-295` `LOOP_REASONING_CEILING=1048576` (min 256KB), config `loopGuardReasoningCeilingBytes`; `:967-972` backstop; `reasoningChars` reset per turn/message (`:1322-1323`,`1353-1354`). Test `T24l >1MB reasoning` (`audit_selftest.mjs:1320-1321`). |
| **B-I5** tool-frequency default-off lost storm | **NOT ADDRESSED (accepted risk, documented)** | No code change — default-off still drops the 40–450 varied-args storm class. Documented as intentional in `memory/fix_loopguard_false_positives_w10.md` and `CHANGELOG.md`; `T35d2` pins the 45-call opt-in shape (`audit_selftest.mjs:2953`). |
| **M1** fail=0.5 counted | **ADDRESSED** | `(?![\d.])` on `fail=0` in all three anchors: `core.js:946`, `:947`, `vibeweaver-audit.js:1207`. |
| **M2** id-less / config tests | **PARTIALLY ADDRESSED** | id-less user-boundary reset added (`T24l-ceiling3`, `audit_selftest.mjs:1330-1337`); config-override for the ceiling still not a dedicated test (covered only by existing `T35f` pattern). |
| **M3** lazy config hot path | **ADDRESSED** | `vibeweaver-audit.js:649-662` 1s path-keyed `cfgCache`. (Also fixes the iter-5 `ReferenceError` swallow — `toolChannel`/`reasoningChannel` now declared at `:921-922` before use.) |
| **M4** v2 id-less doc claim | **ADDRESSED** | `COMPLETION_GATE.md:449`, `CHANGELOG.md:20` now say "observed user boundary". |

## New breakage in the fix diff

1. **`stopReadOnlyInstruction` under-match regression (low–medium).** The rewritten regex drops the old bare markers: a plain scope like `"这是一个只读任务"` / `"read-only task"` (noun not in the allowlist) and object-less negations (`"请勿修改"` without `代码/文件`, `"do not modify"` without `code/implementation/source`) no longer match. This trades the B-C1 over-match set for a new under-match set — a genuine read-only scope can now slip through to a spurious stop-guard prompt. Tests cover the specific over-match cases but not these bare-phrasing false negatives. Consider adding a `(只读|read[- ]?only)\s*(任务|task|scope)` (or trailing `。`/`，`) branch.

2. **v2 `gateMarker` scans the whole corpus (cosmetic).** `assistantTextSince` returns `sess.text` (all turns) when roles are absent, so a stale `[Verification Gate]` from an earlier v2 task can suppress debt journaling for a later one. Impact is negligible (v2 is debt-only, no prompt), but it's a scoping leak introduced alongside the A3 fallback.

No test regressions: selftest 380/0 (was 363/0), sweep 41/0, compat 69/71 with the same pre-existing `E3`/`G9`.

## Assessment

**Ready** — all A- and B-Critical/Important findings (A1–A3, B-C1–I4) are genuinely fixed in code and pinned by tests; M1/M3/M4 fixed; M2 partially (config-override ceiling still untested); B-I5 is an explicit, documented acceptance of risk rather than a fix. The one actionable residual is the read-only detector under-match gap (New #1); it's a heuristic tradeoff, not a correctness regression, so it does not block, but a follow-up regex branch + test would close it.
