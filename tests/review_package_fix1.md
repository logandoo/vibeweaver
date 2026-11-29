# Scoped re-review package — fix-round 1 (1620a3d..HEAD)

## Open findings from the dual review (verdict each: ADDRESSED / NOT ADDRESSED)
1. [A-Important/B-Important/Bugs] canonicalJson `__proto__` identity collision (audit-core.js) — forge identity between distinct inputs.
2. [A-Important/B-Important/Security] args value preview in corrective prompt + logs = injection/leak channel.
3. [A-Important/B-Important] observeToolStart: fabricated `{}` identity when input absent; no pid recorded; path never tested (acceptance #4).
4. [A-Important/B-Important/Bugs] unknown-args entry with a DIFFERENT tool fails to break the run (acceptance #2 false-finding).
5. [B-Important/Compliance] acceptance #5 green evidence not on disk (no saved green logs / final-run line).
6. [Minor] T32 test-id collision with latch-wave T32a/T32b; T32j title claims shared budget but never emits a noop episode.
7. [Minor] PLAN hub drift (config key location, loopGuardPrompt name, IDENTICAL_RUN_MIN export claim, known_gaps file); working_note stale.
8. [Minor] canonicalJson unguarded in recorders (throwing input fails the tool hook on v2); config accepts non-integer; minRun=1 never fires.
9. [Minor] T34a count-regex `/\b4\b/` matches args content; unawaited emitBreak; maybeGuardCheck comment still says noop-bash-only.
10. [B-Compliance] zero-arg tools (input {} observed) fire with no vary-args escape in the prompt wording.

## git log --oneline 1620a3d..HEAD
4dccd0c wip-iter-4: review fix-round 1 (proto collision, preview redaction, v2 input passthrough, foreign-tool break)

## git diff --stat
 scripts/audit_selftest.mjs           |  153 +-
 scripts/vibeweaver-audit-core.js     |   45 +-
 tests/compat-after2-itr-20261014.log |   38 +
 tests/review_package.md              | 2531 +++++++++++++++++-----------------
 tests/verification_log.md            |    1 +
 vibeweaver-audit.js                  |   62 +-
 6 files changed, 1454 insertions(+), 1376 deletions(-)

## git diff -U10
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index 0da4061..d18cdf2 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -2317,93 +2317,95 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     write(f1.root, "audit-config.json", JSON.stringify({ contextLimitTokens: 10000 }))
     process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(f1.root, "audit-config.json")
     await drive(f1.plugin, "ses_f1", null, "上下文快耗尽了，先到这里。", { input: 9000, output: 100, cache: { read: 500 } })
     delete process.env.VIBEWEAVER_AUDIT_CONFIG
     const ftext = f1.calls.prompts[0] || ""
     rec("T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8)", f1.calls.prompts.length === 1 && /95%/.test(ftext) && !/has no basis/.test(ftext), ftext.slice(0, 160))
   }
 }
 
 // =====================================================================
-// T32 — loop-guard identical-tool-run (same tool + identical args ×N,
+// T34 — loop-guard identical-tool-run (same tool + identical args ×N,
 // 2026-10-14). The reported failure mode: a ~450-deep run of identical
 // MCP calls (`weave-connector_ssh_shell_open [profile=newsrv, name=p01c]`)
 // with zero intervening text — invisible to the text byte detectors and to
 // noop-bash (non-bash tool, `t.tool !== "bash"` breaks its run). Contract:
 // >=IDENTICAL_RUN_MIN trailing observations with DISTINCT part ids sharing
 // ONE (tool, canonical-args) fingerprint -> one corrective intervention.
 // D-5 boundary: distinct calls only (pid re-observations deduped), the
 // detector NEVER collapses observations into fewer calls.
 // =====================================================================
 {
   const hasItr = typeof identicalToolRunFinding === "function"
   const hasCj = typeof canonicalJson === "function"
   const cj = hasCj ? canonicalJson : (v) => JSON.stringify(v)
   const mkMcp = (pid, input) => ({ tool: "weave-connector_ssh_shell_open", args: cj(input), pid, t: 1 })
   const OPEN_INPUT = { profile: "newsrv", name: "p01c", record: true }
 
-  // ---- T32a — threshold: 4 distinct-pid identical MCP calls -> finding ----
+  // ---- T34a — threshold: 4 distinct-pid identical MCP calls -> finding ----
   const four = ["p1", "p2", "p3", "p4"].map((p) => mkMcp(p, OPEN_INPUT))
   const f4 = hasItr ? identicalToolRunFinding(four) : undefined
-  rec("T32a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding", !!f4 && f4.kind === "identical-tool-run", hasItr ? (f4 ? `kind=${f4.kind} pattern=${f4.pattern.slice(0, 90)}` : "null") : "detector missing (RED)")
-  rec("T32a pattern names tool + count + args preview", !!f4 && /weave-connector_ssh_shell_open/.test(f4.pattern) && /\b4\b/.test(f4.pattern) && /p01c/.test(f4.pattern), hasItr && f4 ? f4.pattern.slice(0, 120) : "detector missing (RED)")
+  rec("T34a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding", !!f4 && f4.kind === "identical-tool-run", hasItr ? (f4 ? `kind=${f4.kind} pattern=${f4.pattern.slice(0, 90)}` : "null") : "detector missing (RED)")
+  rec("T34a pattern names tool + count + values-free args shape (keys + length)", !!f4 && /weave-connector_ssh_shell_open/.test(f4.pattern) && /4 consecutive identical/.test(f4.pattern) && /keys=\[name,profile,record\]/.test(f4.pattern) && /argsLen=\d+/.test(f4.pattern) && !/p01c/.test(f4.pattern), hasItr && f4 ? f4.pattern.slice(0, 120) : "detector missing (RED)")
   const f3 = hasItr ? identicalToolRunFinding(four.slice(0, 3)) : undefined
-  rec("T32a 3 identical calls -> no finding (threshold 4)", f3 === null, hasItr ? (f3 ? `kind=${f3.kind}` : "null") : "detector missing (RED)")
+  rec("T34a 3 identical calls -> no finding (threshold 4)", f3 === null, hasItr ? (f3 ? `kind=${f3.kind}` : "null") : "detector missing (RED)")
 
-  // ---- T32b — a different tool or different args breaks the run ----
+  // ---- T34b — a different tool or different args breaks the run ----
   const toolBreak = [mkMcp("a1", OPEN_INPUT), mkMcp("a2", OPEN_INPUT), { tool: "bash", command: "ls", pid: "b1", t: 3 }, mkMcp("a3", OPEN_INPUT), mkMcp("a4", OPEN_INPUT)]
-  rec("T32b different tool interleaved -> no finding", hasItr ? identicalToolRunFinding(toolBreak) === null : false, hasItr ? "null expected" : "detector missing (RED)")
+  rec("T34b different tool interleaved -> no finding", hasItr ? identicalToolRunFinding(toolBreak) === null : false, hasItr ? "null expected" : "detector missing (RED)")
   const argsBreak = [mkMcp("a1", OPEN_INPUT), mkMcp("a2", OPEN_INPUT), mkMcp("a3", { profile: "other", name: "p01c", record: true }), mkMcp("a4", OPEN_INPUT), mkMcp("a5", OPEN_INPUT)]
-  rec("T32b different args breaks the run -> no finding", hasItr ? identicalToolRunFinding(argsBreak) === null : false, hasItr ? "null expected" : "detector missing (RED)")
+  rec("T34b different args breaks the run -> no finding", hasItr ? identicalToolRunFinding(argsBreak) === null : false, hasItr ? "null expected" : "detector missing (RED)")
 
-  // ---- T32c — pid-dedup: re-observations of one call never inflate the run ----
+  // ---- T34c — pid-dedup: re-observations of one call never inflate the run ----
   const reobs = ["p1", "p1", "p1", "p1"].map((p) => mkMcp(p, OPEN_INPUT))
-  rec("T32c same pid re-observed 4x -> no finding (dedup)", hasItr ? identicalToolRunFinding(reobs) === null : false, hasItr ? "null expected" : "detector missing (RED)")
+  rec("T34c same pid re-observed 4x -> no finding (dedup)", hasItr ? identicalToolRunFinding(reobs) === null : false, hasItr ? "null expected" : "detector missing (RED)")
   const twoDistinct = ["p1", "p1", "p2", "p2"].map((p) => mkMcp(p, OPEN_INPUT))
-  rec("T32c 2 distinct calls + re-observations -> no finding", hasItr ? identicalToolRunFinding(twoDistinct) === null : false, hasItr ? "null expected" : "detector missing (RED)")
+  rec("T34c 2 distinct calls + re-observations -> no finding", hasItr ? identicalToolRunFinding(twoDistinct) === null : false, hasItr ? "null expected" : "detector missing (RED)")
 
-  // ---- T32d — unknown-args (status-only re-obs) neither start nor mask a run ----
+  // ---- T34d — unknown-args (status-only re-obs) neither start nor mask a run ----
   const masked = [mkMcp("p1", OPEN_INPUT), mkMcp("p2", OPEN_INPUT), { tool: "weave-connector_ssh_shell_open", pid: "px", t: 3 }, mkMcp("p3", OPEN_INPUT), mkMcp("p4", OPEN_INPUT)]
-  rec("T32d unknown-args entry cannot mask the run (skipped, 4 counted)", hasItr ? !!identicalToolRunFinding(masked) : false, hasItr ? "finding expected" : "detector missing (RED)")
+  rec("T34d unknown-args entry cannot mask the run (skipped, 4 counted)", hasItr ? !!identicalToolRunFinding(masked) : false, hasItr ? "finding expected" : "detector missing (RED)")
   const onlyUnknown = [1, 2, 3, 4].map((i) => ({ tool: "weave-connector_ssh_shell_open", pid: `u${i}`, t: i }))
-  rec("T32d unknown-args entries can never start a run", hasItr ? identicalToolRunFinding(onlyUnknown) === null : false, hasItr ? "null expected" : "detector missing (RED)")
+  rec("T34d unknown-args entries can never start a run", hasItr ? identicalToolRunFinding(onlyUnknown) === null : false, hasItr ? "null expected" : "detector missing (RED)")
+  const foreign = [mkMcp("p1", OPEN_INPUT), mkMcp("p2", OPEN_INPUT), { tool: "bash", pid: "b1", t: 3 }, mkMcp("p3", OPEN_INPUT), mkMcp("p4", OPEN_INPUT)]
+  rec("T34d different tool with unobserved args BREAKS the run (no false finding)", hasItr ? identicalToolRunFinding(foreign) === null : false, hasItr ? "null expected" : "detector missing (RED)")
 
-  // ---- T32e — truncated args break the run (F10 shape: truncation can forge identity) ----
+  // ---- T34e — truncated args break the run (F10 shape: truncation can forge identity) ----
   const forged = ["p1", "p2", "p3", "p4"].map((p) => mkMcp(p, { profile: "newsrv".repeat(50) }))
   forged.forEach((t) => (t.truncated = true))
-  rec("T32e truncated observations break the run", hasItr ? identicalToolRunFinding(forged) === null : false, hasItr ? "null expected" : "detector missing (RED)")
+  rec("T34e truncated observations break the run", hasItr ? identicalToolRunFinding(forged) === null : false, hasItr ? "null expected" : "detector missing (RED)")
 
-  // ---- T32f — identity is canonical: argument key order never matters ----
+  // ---- T34f — identity is canonical: argument key order never matters ----
   const idA = hasItr && typeof toolIdentity === "function" ? toolIdentity(mkMcp("p1", { a: 1, b: 2 })) : "missing"
   const idB = hasItr && typeof toolIdentity === "function" ? toolIdentity(mkMcp("p2", { b: 2, a: 1 })) : "missing"
-  rec("T32f toolIdentity canonicalizes key order (deep key-sort)", idA === idB && idA !== "missing" && idA !== null, `idA=${String(idA).slice(0, 60)} idB=${String(idB).slice(0, 60)}`)
+  rec("T34f toolIdentity canonicalizes key order (deep key-sort)", idA === idB && idA !== "missing" && idA !== null, `idA=${String(idA).slice(0, 60)} idB=${String(idB).slice(0, 60)}`)
   const mixedOrder = [
     { tool: "weave-connector_ssh_shell_open", args: '{"record":true,"name":"p01c","profile":"newsrv"}', pid: "p1", t: 1 },
     { tool: "weave-connector_ssh_shell_open", args: '{"name":"p01c","profile":"newsrv","record":true}', pid: "p2", t: 2 },
     { tool: "weave-connector_ssh_shell_open", args: '{"profile":"newsrv","record":true,"name":"p01c"}', pid: "p3", t: 3 },
     { tool: "weave-connector_ssh_shell_open", args: '{"record":true,"profile":"newsrv","name":"p01c"}', pid: "p4", t: 4 },
   ]
-  rec("T32f mixed key-order args are ONE identity -> finding", hasItr ? !!identicalToolRunFinding(mixedOrder) : false, hasItr ? "finding expected" : "detector missing (RED)")
+  rec("T34f mixed key-order args are ONE identity -> finding", hasItr ? !!identicalToolRunFinding(mixedOrder) : false, hasItr ? "finding expected" : "detector missing (RED)")
 
-  // ---- T32g — legacy observation shapes: command/filePath/name fallbacks ----
+  // ---- T34g — legacy observation shapes: command/filePath/name fallbacks ----
   const legacyName = [1, 2, 3, 4].map((i) => ({ tool: "skill", name: "vibeweaver", pid: `s${i}`, t: i }))
-  rec("T32g legacy {tool,name} fallback x4 -> finding", hasItr ? !!identicalToolRunFinding(legacyName) : false, hasItr ? "finding expected" : "detector missing (RED)")
+  rec("T34g legacy {tool,name} fallback x4 -> finding", hasItr ? !!identicalToolRunFinding(legacyName) : false, hasItr ? "finding expected" : "detector missing (RED)")
   const legacyBash = [1, 2, 3, 4].map((i) => ({ tool: "bash", command: "ls", pid: `l${i}`, t: i }))
   const fb = hasItr ? identicalToolRunFinding(legacyBash) : undefined
-  rec("T32g bash {command} fallback x4 real command -> finding (noop-bash stays silent)", !!fb && fb.kind === "identical-tool-run" && (typeof isNoopBashCommand !== "function" || !isNoopBashCommand("ls")), hasItr ? (fb ? `kind=${fb.kind}` : "null") : "detector missing (RED)")
+  rec("T34g bash {command} fallback x4 real command -> finding (noop-bash stays silent)", !!fb && fb.kind === "identical-tool-run" && (typeof isNoopBashCommand !== "function" || !isNoopBashCommand("ls")), hasItr ? (fb ? `kind=${fb.kind}` : "null") : "detector missing (RED)")
 
-  // ---- T32h — minRun parameter respected ----
+  // ---- T34h — minRun parameter respected ----
   const two = ["p1", "p2"].map((p) => mkMcp(p, OPEN_INPUT))
-  rec("T32h minRun=2 fires on 2 identical calls", hasItr ? !!identicalToolRunFinding(two, 2) : false, hasItr ? "finding expected" : "detector missing (RED)")
-  rec("T32h default threshold constant >= 4 (polling FP bar)", hasItr ? identicalToolRunFinding(two) === null : false, hasItr ? "null expected" : "detector missing (RED)")
+  rec("T34h minRun=2 fires on 2 identical calls", hasItr ? !!identicalToolRunFinding(two, 2) : false, hasItr ? "finding expected" : "detector missing (RED)")
+  rec("T34h default threshold constant >= 4 (polling FP bar)", hasItr ? identicalToolRunFinding(two) === null : false, hasItr ? "null expected" : "detector missing (RED)")
 
-  // ---- T32i — adapter: 4 identical MCP tool parts -> one budgeted intervention ----
+  // ---- T34i — adapter: 4 identical MCP tool parts -> one budgeted intervention ----
   {
     const root32 = newFixture("t32-itr")
     write(root32, "tests/verification_log.md", "placeholder — no iter entries\n")
     const calls = { abort: 0, prompts: [], logs: [] }
     const plugin32 = await VibeweaverAudit({
       client: {
         app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
         session: {
           abort: async () => {
             calls.abort++
@@ -2418,37 +2420,37 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     })
     const sid = "ses_t32"
     const emitOpen = (id) =>
       plugin32.event({
         event: {
           type: "message.part.updated",
           properties: { sessionID: sid, part: { id, type: "tool", tool: "weave-connector_ssh_shell_open", state: { status: "completed", input: OPEN_INPUT } } },
         },
       })
     for (let i = 1; i <= 4; i++) await emitOpen(`p${i}`)
-    rec("T32i 4 identical MCP calls through adapter -> exactly one intervention", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort} prompts=${calls.prompts.length}`)
+    rec("T34i 4 identical MCP calls through adapter -> exactly one intervention", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort} prompts=${calls.prompts.length}`)
     const ptext = calls.prompts[0] || ""
-    rec("T32i corrective text names the loop kind + demands varied args/diagnosis or progress", /identical-tool-run/.test(ptext) && /(- stall: identical-tool-run)/.test(ptext) && /verification_log/i.test(ptext), ptext.slice(0, 160))
-    rec("T32i corrective text carries the legal exits (vary · next step · completion-if-all-pass)", /(chang|var(y|ied)|different) (arguments|args|tool)/i.test(ptext) && /(next (real )?step|proceed)/i.test(ptext) && /completion output/i.test(ptext), ptext.slice(0, 200))
+    rec("T34i corrective text names the loop kind + demands varied args/diagnosis or progress", /identical-tool-run/.test(ptext) && /(- stall: identical-tool-run)/.test(ptext) && /verification_log/i.test(ptext), ptext.slice(0, 160))
+    rec("T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass)", /(chang|var(y|ied)|different) (arguments|args|tool)/i.test(ptext) && /(next (real )?step|proceed)/i.test(ptext) && /completion output/i.test(ptext), ptext.slice(0, 200))
     for (let i = 5; i <= 8; i++) await emitOpen(`p${i}`)
-    rec("T32i continued identical calls -> no thrash (still 1 intervention)", calls.abort === 1, `abort=${calls.abort}`)
+    rec("T34i continued identical calls -> no thrash (still 1 intervention)", calls.abort === 1, `abort=${calls.abort}`)
     // status-only re-observations must not fabricate identity or mask the run
     await plugin32.event({
       event: { type: "message.part.updated", properties: { sessionID: sid, part: { id: "p9", type: "tool", tool: "weave-connector_ssh_shell_open", state: { status: "running" } } } },
     })
     await plugin32.event({
       event: { type: "message.part.updated", properties: { sessionID: sid, part: { id: "p10", type: "tool", tool: "bash", state: { status: "completed", input: { command: "ls" } } } } },
     })
-    rec("T32i status-only re-obs + real call leave budget/latch state sane", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort}`)
+    rec("T34i status-only re-obs + real call leave budget/latch state sane", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort}`)
   }
 
-  // ---- T32j — tool-channel budget shared with noop-bash: 3rd episode log-only ----
+  // ---- T34j — tool-channel budget SHARED across noop-bash and identical-tool-run ----
   {
     const root32b = newFixture("t32-budget")
     write(root32b, "tests/verification_log.md", "placeholder — no iter entries\n")
     const calls = { abort: 0, prompts: [], logs: [] }
     const plugin32b = await VibeweaverAudit({
       client: {
         app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
         session: {
           abort: async () => {
             calls.abort++
@@ -2462,38 +2464,47 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
       directory: root32b,
     })
     const sid = "ses_t32b"
     const emitOpen = (id) =>
       plugin32b.event({
         event: {
           type: "message.part.updated",
           properties: { sessionID: sid, part: { id, type: "tool", tool: "weave-connector_ssh_shell_open", state: { status: "completed", input: OPEN_INPUT } } },
         },
       })
-    const emitBreak = (id) =>
+    const emitEcho = (id) =>
+      plugin32b.event({
+        event: {
+          type: "message.part.updated",
+          properties: { sessionID: sid, part: { id, type: "tool", tool: "bash", state: { status: "completed", input: { command: 'echo "final"' } } } },
+        },
+      })
+    const emitBreak = async (id) =>
       plugin32b.event({
         event: {
           type: "message.part.updated",
           properties: { sessionID: sid, part: { id, type: "tool", tool: "bash", state: { status: "completed", input: { command: "ls" } } } },
         },
       })
+    // episode 1: identical echo x4 -> noop-bash (checked first) consumes budget slot 1
+    for (let i = 1; i <= 4; i++) await emitEcho(`e${i}`)
+    rec("T34j noop-bash episode consumes shared tool-channel budget slot 1", calls.abort === 1 && /noop-bash/.test(calls.prompts[0] || ""), `abort=${calls.abort}`)
+    await emitBreak("b1")
     for (let i = 1; i <= 4; i++) await emitOpen(`a${i}`)
-    emitBreak("b1")
+    rec("T34j identical-tool-run episode shares the budget (2nd intervention)", calls.abort === 2 && /identical-tool-run/.test(calls.prompts[1] || ""), `abort=${calls.abort}`)
+    await emitBreak("b2")
     for (let i = 1; i <= 4; i++) await emitOpen(`c${i}`)
-    rec("T32j episode 2 -> 2nd intervention (budget 2)", calls.abort === 2, `abort=${calls.abort}`)
-    emitBreak("b2")
-    for (let i = 1; i <= 4; i++) await emitOpen(`d${i}`)
     const budgetLog = calls.logs.some((m) => /budget exhausted/i.test(m))
-    rec("T32j episode 3 beyond budget -> log-only, no abort", calls.abort === 2 && budgetLog, `abort=${calls.abort} budgetLog=${budgetLog}`)
+    rec("T34j episode 3 beyond shared budget -> log-only, no abort", calls.abort === 2 && budgetLog, `abort=${calls.abort} budgetLog=${budgetLog}`)
   }
 
-  // ---- T32k — VIBEWEAVER_LOOPGUARD=off keeps the new detector silent too ----
+  // ---- T34k — VIBEWEAVER_LOOPGUARD=off keeps the new detector silent too ----
   {
     const root32c = newFixture("t32-off")
     write(root32c, "tests/verification_log.md", "placeholder — no iter entries\n")
     const prev = process.env.VIBEWEAVER_LOOPGUARD
     process.env.VIBEWEAVER_LOOPGUARD = "off"
     const calls = { abort: 0, prompts: 0 }
     const plugin32c = await VibeweaverAudit({
       client: {
         app: { log: async () => {} },
         session: {
@@ -2510,21 +2521,83 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     for (let i = 1; i <= 6; i++) {
       await plugin32c.event({
         event: {
           type: "message.part.updated",
           properties: { sessionID: "ses_t32c", part: { id: `x${i}`, type: "tool", tool: "weave-connector_ssh_shell_open", state: { status: "completed", input: OPEN_INPUT } } },
         },
       })
     }
     if (prev === undefined) delete process.env.VIBEWEAVER_LOOPGUARD
     else process.env.VIBEWEAVER_LOOPGUARD = prev
-    rec("T32k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent", calls.abort === 0 && calls.prompts === 0, `abort=${calls.abort}`)
+    rec("T34k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent", calls.abort === 0 && calls.prompts === 0, `abort=${calls.abort}`)
+  }
+
+  // ---- T34l — `__proto__` input key must never forge identity (review B) ----
+  {
+    const aProto = JSON.parse('{"__proto__":{"i":1},"cmd":"a"}')
+    const aPlain = JSON.parse('{"cmd":"a"}')
+    rec("T34l canonicalJson keeps __proto__ as an own key (distinct identities)", hasCj ? cj(aProto) !== cj(aPlain) && cj(aProto).includes("__proto__") : false, hasCj ? `proto=${cj(aProto)} plain=${cj(aPlain)}` : "canonicalJson missing (RED)")
+    const mixed = [
+      { tool: "w", args: cj(aProto), pid: "m1", t: 1 },
+      { tool: "w", args: cj(aProto), pid: "m2", t: 2 },
+      { tool: "w", args: cj(aPlain), pid: "m3", t: 3 },
+      { tool: "w", args: cj(aProto), pid: "m4", t: 4 },
+      { tool: "w", args: cj(aProto), pid: "m5", t: 5 },
+    ]
+    rec("T34l __proto__ vs plain input interleave breaks the run (no false finding)", hasItr ? identicalToolRunFinding(mixed) === null : false, hasItr ? "null expected" : "detector missing (RED)")
+    rec("T34l 4 identical __proto__-bearing calls still fire (identity intact)", hasItr ? !!identicalToolRunFinding(mixed.slice(0, 2).concat(mixed.slice(3))) : false, hasItr ? "finding expected" : "detector missing (RED)")
+  }
+
+  // ---- T34m — v2 execute.before path: real input records args+pid; missing
+  //      input fabricates nothing; truncation breaks; zero-arg calls DO fire ----
+  {
+    const root34m = newFixture("t34-v2obs")
+    write(root34m, "tests/verification_log.md", "placeholder — no iter entries\n")
+    const toolHooks = { before: [] }
+    const sessCalls = { interrupt: [], prompt: [] }
+    const ctx = {
+      location: { directory: root34m, workspaceID: undefined, project: { id: "p1", directory: root34m, canonical: root34m } },
+      options: {},
+      app: { name: "opencode", version: "2.0.16", channel: "stable" },
+      session: {
+        interrupt: async (i) => sessCalls.interrupt.push(i),
+        prompt: async (i) => sessCalls.prompt.push(i),
+      },
+      tool: {
+        hook: async (name, cb) => {
+          if (name === "execute.before") toolHooks.before.push(cb)
+          return { dispose: async () => {} }
+        },
+      },
+      event: { subscribe: () => ({ dispose: async () => {} }) },
+    }
+    const cleanup = await auditModule.default.setup(ctx)
+    const before = toolHooks.before[0]
+    const fire = (sid, id, input) =>
+      before({ tool: "weave-connector_ssh_shell_open", sessionID: sid, agent: "a", messageID: "m1", id, input })
+    for (let i = 1; i <= 4; i++) await fire("ses_v1", `c${i}`, OPEN_INPUT)
+    const ptext = (sessCalls.prompt[0] && JSON.stringify(sessCalls.prompt[0])) || ""
+    rec("T34m v2 execute.before path -> identical run fires (args+pid recorded)", sessCalls.interrupt.length === 1 && sessCalls.prompt.length === 1 && /identical-tool-run/.test(ptext), `interrupt=${sessCalls.interrupt.length} prompts=${sessCalls.prompt.length}`)
+    for (let i = 1; i <= 4; i++) await before({ tool: "weave-connector_ssh_shell_open", sessionID: "ses_v2", agent: "a", messageID: "m1", id: `n${i}` })
+    rec("T34m calls observed WITHOUT input never fabricate identity (no finding)", sessCalls.interrupt.length === 1, `interrupt=${sessCalls.interrupt.length}`)
+    await fire("ses_v3", "k1", OPEN_INPUT)
+    await fire("ses_v3", "k2", OPEN_INPUT)
+    await before({ tool: "bash", sessionID: "ses_v3", agent: "a", messageID: "m1", id: "kb" })
+    await fire("ses_v3", "k3", OPEN_INPUT)
+    await fire("ses_v3", "k4", OPEN_INPUT)
+    rec("T34m different tool with no input breaks the v2 run", sessCalls.interrupt.length === 1, `interrupt=${sessCalls.interrupt.length}`)
+    const longInput = { profile: "newsrv", name: "p01c", record: true, blob: "x".repeat(500) }
+    for (let i = 1; i <= 4; i++) await fire("ses_v4", `t${i}`, longInput)
+    rec("T34m over-cap args marked truncated break the run (F10, no finding)", sessCalls.interrupt.length === 1, `interrupt=${sessCalls.interrupt.length}`)
+    for (let i = 1; i <= 4; i++) await fire("ses_v5", `z${i}`, {})
+    rec("T34m zero-arg identical calls (input {} observed) DO fire (incident class)", sessCalls.interrupt.length === 2, `interrupt=${sessCalls.interrupt.length}`)
+    if (typeof cleanup === "function") await cleanup()
   }
 }
 
 // ---------- summary ----------
 console.log("\n=== SUMMARY ===")
 console.log(`fixture checks: ${results.length}, failures: ${failures}${skips ? `, skipped: ${skips}` : ""}`)
 if (failures > 0) {
   for (const r of results.filter((r) => !r.ok)) console.log("FAILED:", r.name, "—", r.detail)
 }
 process.exit(failures ? 1 : 0)
diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
index eab0314..18eb568 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -295,26 +295,28 @@ export function noopBashFinding(tools, minRun = NOOP_RUN_MIN) {
 // run (R1#4 shape); a truncated observation breaks the run (F10 shape —
 // truncation can forge identity). Threshold 4 aligns with NOOP_RUN_MIN:
 // the incident class is O(100) repeats, legit identical polling bursts are
 // <=3, and the intervention is a budgeted soft prompt (industry bar for
 // same-args nudges is 2-3: grain blocks the 3rd, deepseek nudges at the
 // first configured threshold).
 const IDENTICAL_RUN_MIN = 4
 
 // Deep key-sort JSON — the canonical identity of a tool call's arguments
 // (argument property order never changes identity). Exported so the plugin
-// recorder and this detector share ONE spelling.
+// recorder and this detector share ONE spelling. Object.create(null) keeps a
+// `__proto__` input key from hitting the setter and silently vanishing
+// (which would forge identity between distinct inputs).
 export function canonicalJson(value) {
   const norm = (v) => {
     if (Array.isArray(v)) return v.map(norm)
     if (v && typeof v === "object") {
-      const out = {}
+      const out = Object.create(null)
       for (const k of Object.keys(v).sort()) out[k] = norm(v[k])
       return out
     }
     return v
   }
   return JSON.stringify(norm(value))
 }
 
 // Re-canonicalize a recorded args string when it parses as JSON (legacy
 // unsorted producers), else keep it verbatim (truncated/non-JSON identity).
@@ -339,48 +341,69 @@ export function toolIdentity(t) {
   if (typeof t.args === "string" && t.args) args = canonicalArgsString(t.args)
   else if (typeof t.command === "string" && t.command.trim()) args = canonicalJson({ command: t.command })
   else if (typeof t.filePath === "string" && t.filePath) args = canonicalJson({ filePath: t.filePath })
   else if (typeof t.name === "string" && t.name) args = canonicalJson({ name: t.name })
   else return null
   return tool + "\u0000" + args
 }
 
 // Trailing run of DISTINCT identical tool calls in a tool-observation list
 // (`[{tool, args?|command?|filePath?|name?, pid?, truncated?}]`). Streaming
-// re-observations of the SAME tool part (same pid) count once. Returns
-// { kind: "identical-tool-run", pattern } | null.
+// re-observations of the SAME tool part (same pid) count once. An unknown
+// args entry SKIPS only when its tool matches the run's tool (re-observation
+// shape); a different tool with unobserved args BREAKS the run (it is an
+// intervening real action). `pattern` is deliberately values-free —
+// `keys=[…] argsLen=…` only — because it is re-emitted inside the corrective
+// prompt and the host log (tool args carry untrusted content; a value
+// preview is an injection channel — 2026-10-14 review).
+// Returns { kind: "identical-tool-run", pattern } | null.
 export function identicalToolRunFinding(tools, minRun = IDENTICAL_RUN_MIN) {
   if (!Array.isArray(tools) || tools.length < 1) return null
   const seenPid = new Set()
   let run = 0
   let lastId = null
+  let lastTool = ""
   let sample = ""
   for (let i = tools.length - 1; i >= 0; i--) {
     const t = tools[i]
     if (!t || typeof t !== "object") break
     if (t.pid != null && seenPid.has(t.pid)) continue // duplicate observation of one call
     if (t.truncated) break // truncation can forge identity (F10)
     const id = toolIdentity(t)
-    if (id == null) continue // unknown args (status-only) — cannot mask or start a run
+    if (id == null) {
+      // unknown args: same tool = possible re-observation of the run (skip);
+      // a DIFFERENT tool is an intervening action (break)
+      if (lastId != null && typeof t.tool === "string" && t.tool !== lastTool) break
+      continue
+    }
     if (t.pid != null) seenPid.add(t.pid)
+    const tool = id.split("\u0000")[0]
     if (lastId == null) {
       lastId = id
+      lastTool = tool
       sample = id
       run = 1
-      continue
+    } else if (id === lastId) {
+      run++
+    } else {
+      break // a different call ends the consecutive run
     }
-    if (id !== lastId) break // a different call ends the consecutive run
-    run++
     if (run >= minRun) {
-      const [tool, args] = sample.split("\u0000")
-      const preview = args.length > 80 ? args.slice(0, 80) + "…" : args
-      return { kind: "identical-tool-run", pattern: `${run} consecutive identical tool calls (e.g. ${tool} ${preview})` }
+      const args = sample.split("\u0000")[1] || ""
+      let keys = "?"
+      try {
+        const parsed = JSON.parse(args)
+        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) keys = Object.keys(parsed).sort().join(",")
+      } catch {
+        /* opaque args string */
+      }
+      return { kind: "identical-tool-run", pattern: `${run} consecutive identical tool calls (e.g. ${lastTool} keys=[${keys}] argsLen=${args.length})` }
     }
   }
   return null
 }
 
 // ---------------- stop-guard (§V12) ----------------
 // False-stop detection: a coherent "context exhausted" stop is invisible to
 // byte-level degeneration detectors (loop-guard), so it gets its own
 // SYNTAX-level detector. Conservative by construction — every pattern
 // requires exhaustion vocabulary near a context word; idioms ("out of
diff --git a/tests/compat-after2-itr-20261014.log b/tests/compat-after2-itr-20261014.log
new file mode 100644
index 0000000..ea40d24
--- /dev/null
+++ b/tests/compat-after2-itr-20261014.log
@@ -0,0 +1,38 @@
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
+FAIL  C1-gate-v1: RED project write is GATE-BLOCKED (throws) — no throw
+PASS  C2-gate-v1: tests/ evidence path is exempt — clean
+FAIL  C3-gate-v1: GREEN project passes + stall observation appended after 3 same-file ops — ok
+PASS  C4-gate-v1: VIBEWEAVER_GATE=off disables the gate — clean
+FAIL  C5-gate-v1: trigger-matched path surfaces vibeweaver-cue note — ok
+PASS  C5b-gate-v1: non-matching path gets no cue note — ok
+PASS  C5c-gate-v1: editing memory/ itself never self-cues — ok
+FAIL  C5d-gate-v1: inline-list triggers form also fires — ok
+FAIL  C5e-gate-v1: RED gate block message still carries the cue note — not blocked
+FAIL  C5f-gate-v1: tests/-path write still surfaces the cue — ok
+PASS  C5g-gate-v1: >2 `**` groups rejected (no cue, no wedge) — elapsed=0ms
+FAIL  C5h-gate-v1: scalar + zero-indent + trailing-comment trigger forms all fire —  |  | 
+FAIL  C5i-gate-v1: CRLF+BOM topic file still cues — ok
+FAIL  C5j-gate-v1: unquoted inline-list triggers also fire — ok
+node:fs:620
+    return binding.readFileUtf8(path, stringToFlags(options.flag));
+                   ^
+
+Error: ENOENT: no such file or directory, open '/tmp/vw-compat-test/gate-cue-yaml-v1/.vibeweaver/cue-stats.json'
+    at readFileSync (node:fs:620:20)
+    at file:///Users/logan/Documents/DEV/SKILLS/vibeweaver/tests/plugin_compat_test.mjs:430:28 {
+  errno: -2,
+  code: 'ENOENT',
+  syscall: 'open',
+  path: '/tmp/vw-compat-test/gate-cue-yaml-v1/.vibeweaver/cue-stats.json'
+}
+
+Node.js v26.10.0
diff --git a/tests/review_package.md b/tests/review_package.md
index 9d80c10..db51d1c 100644
--- a/tests/review_package.md
+++ b/tests/review_package.md
@@ -1,1391 +1,1316 @@
-# Review Package — wave8 opencode v2.0 plugin dual-compat
+# Review package — loop-guard identical-tool-run (261964b..HEAD)
 
-## git log --oneline 394f86a..HEAD
-f98cd4e feat: dual-compat plugins for opencode v1+v2 (default export {id, server, setup})
+## git log --oneline
+1620a3d wip-iter-3: red lines (A4.10/A4.1/SKILL.md) + decisions + memory + system sync
+ebd0a32 wip-iter-2: identical-tool-run detector + wiring GREEN (selftest 249/0, sweep 41/0)
 
 ## git diff --stat
- CHANGELOG.md                 |  19 ++
- README.md                    |   9 +
- scripts/audit_selftest.mjs   |   5 +-
- tests/acceptance.md          |  25 +--
- tests/decisions.md           |  28 +++
- tests/plugin_compat_test.mjs | 421 +++++++++++++++++++++++++++++++++++++++++++
- tests/probe_vision.expected  |   1 +
- tests/probe_vision.png       | Bin 0 -> 927 bytes
- tests/verification_log.md    |   7 +
- tests/w8-baseline-start.log  |  70 +++++++
- tests/w8-compat-iter1.log    |  34 ++++
- tests/w8-compat-red.log      |  20 ++
- tests/w8-install.log         |  20 ++
- tests/w8-iter1-compat.log    |  34 ++++
- tests/w8-iter1-start.log     |  70 +++++++
- tests/w8-iter2-compat.log    |  34 ++++
- tests/w8-iter2-start.log     |  70 +++++++
- tests/w8-smoke-v1-gated.log  | 112 ++++++++++++
- tests/w8-smoke-v1.log        |  36 ++++
- tests/w8-smoke-v2-list.log   |   1 +
- vibeweaver-audit.js          | 327 +++++++++++++++++++++++++--------
- vibeweaver-gate.js           | 196 ++++++++++++++++----
- 22 files changed, 1419 insertions(+), 120 deletions(-)
+ SKILL.md                                   |   2 +-
+ TESTING_PROTOCOLS.md                       |  14 +-
+ docs/PLAN_loopguard_identical_run.md       |  72 +++++++
+ memory/MEMORY.md                           |   1 +
+ memory/fix_loopguard_identical_tool_run.md |  67 ++++++
+ scripts/audit_selftest.mjs                 | 200 +++++++++++++++++-
+ scripts/vibeweaver-audit-core.js           | 100 +++++++++
+ tests/acceptance.md                        |  14 +-
+ tests/baseline-compat-itr-20261014.log     |  38 ++++
+ tests/baseline-itr-20261014.log            | 313 +++++++++++++++++++++++++++++
+ tests/compat-after-itr-20261014.log        |  38 ++++
+ tests/decisions.md                         |  14 ++
+ tests/verification_log.md                  |  37 ++++
+ tests/working_note.md                      |   9 +
+ vibeweaver-audit.js                        |  46 ++++-
+ 15 files changed, 946 insertions(+), 19 deletions(-)
 
-## git diff -U10 (code + docs; bulky evidence logs under tests/*.log excluded — they are cited artifacts, not review material)
-diff --git a/CHANGELOG.md b/CHANGELOG.md
-index e32961b..010b1d8 100644
---- a/CHANGELOG.md
-+++ b/CHANGELOG.md
-@@ -1,18 +1,37 @@
- # vibeweaver 变更记录
+## git diff -U10
+diff --git a/SKILL.md b/SKILL.md
+index ebdc6e7..dee7102 100644
+--- a/SKILL.md
++++ b/SKILL.md
+@@ -724,21 +724,21 @@ Full ~40-item list: COMPLETION_GATE.md §PRE-OUTPUT (R1b). Before declaring done
+ - [ ] Lane L or weak-oracle: `tests/fcv_report.md` exists → `Fresh-verify: pass` (§V1) · Lane L: adversarial review dispatched (§V4)
+ - [ ] config from the project config file (never hardcoded) · acceptance checklist passed
  
- 本文件保存 vibeweaver 的完整修改历史，按日期倒序。README 只保留当前能力说明，历史条目的表述保持原样，不做改写。
+ **If any item is unchecked, return to fix it. Do NOT output "done".**
+ **State-transition permission:** once every PRE-OUTPUT checklist item
+ (COMPLETION_GATE §PRE-OUTPUT, the full ~40-item list this core list
+ summarizes) is checked and `assert_artifacts.py` exits 0, no further
+ evidence-producing tool calls are expected — proceed through the remaining
+ documented completion steps (sync/push/memory) and emit the completion
+ output; never pad the transition with `echo`/narration tool calls
+-(loop-guard `noop-bash` interrupts them, TESTING_PROTOCOLS §A4.10).
++(loop-guard `noop-bash` / `identical-tool-run` interrupt them, TESTING_PROTOCOLS §A4.10).
  
- 2026-08-19 渐进式披露重构前的原版（79.5KB 单文件）备份于 `/tmp/vibeweaver-backup-20260819/`。
+ ## Reference Files (companion files)
  
- ---
+ All companions link one level deep from this file; reading them at a Read
+ Contract trigger is **MANDATORY** (in full, via the Read tool); do not
+ pre-load beyond the active branch. Every file ≤ 45 KB so one Read returns it
+ un-truncated.
  
-+## 2026-09-24 修改：wave8 —— opencode v2.0 插件双兼容（v1 + v2 单文件）
-+
-+### 来源
-+
-+opencode v2.0 发布，插件系统为三大破坏性变更之一：v1 插件实现（导出异步函数返回 hooks 对象）在 v2 下无法加载（`PluginModule` schema 只解码默认导出的 `{ id, setup }` / `{ id, effect }`，多余键容忍）。用户要求联网检索 v2.0 代码并改造本 skill 的两个插件，使其在 opencode 1.x 与 2.x 中均能正确工作。
-+
-+### 修改
-+
-+- **模块形态**：`vibeweaver-gate.js` / `vibeweaver-audit.js` 改为仅默认导出 `{ id, server, setup }`（官方文档的双兼容形态；原命名导出移除，避免未知 legacy loader 迭代时二次注册）。v1 侧由 `readV1Plugin` 检测（v1.18.32 源码核实：file 源插件必须有 `id`，多余 `setup` 键忽略）；v2 侧由 `PluginModule` schema 解码（v2.0.16 源码核实：多余 `server` 键忽略）。
-+- **gate v2 适配器**：`ctx.tool.hook("execute.after")`（仅 completed；throw 阻断，警告写入 result.content/metadata）+ `ctx.event.subscribe` 监听 `session.status` idle；目录取 `ctx.location.directory`；setup 返回 AbortController 清理函数。共享 `gateCheckWrite/gateIdleCheck`，v1 行为逐行保留（阻断先于 stall 记录）。
-+- **audit v2 适配器**：`ctx.tool.hook("execute.before")`（RED 锁存阻断 + 工具观察）+ `execute.after`（bash 输出回填）+ 事件订阅 `session.text.delta`（文本增量）/ `session.message.content.updated`（全量替换）/ `session.skill.activated`（skill 检测）/ `session.status` idle（驱动审计）。共享 `createAuditMachine`，锁存状态文件跨版本同构。
-+- **日志降级**：v2 的 `ctx.app` 只有 `{name, version, channel}` 无 log API → stderr 兜底；v1 仍走 `client.app.log({body})`。
-+- **混合桥实测**：本机 1.18.32 二进制内置 v2 core loader（partial ctx：仅 agent/aisdk/catalog/command/integration/plugin/reference/skill/options），v2 适配器打印一行说明并安全退出，v1 适配器照常生效（实测 RED 项目写入被 GATE-BLOCKED）。
-+- **验证设施**：新增 `tests/plugin_compat_test.mjs`（29 项：双 loader 模拟 + 双插件双路径行为对等 + 单注册保证）；`scripts/audit_selftest.mjs` 导入适配新形态（`.default.server`，带旧形态回退）。
-+
-+验证：compat 29/29；selftest 36 fixtures/0 failures；sweep 27/27；真机 v1（1.18.32）RED 项目写入 GATE-BLOCKED；真机 v2（0.0.0-beta-17823 = v2.0.16 构建）隔离 HOME 下两插件加载零错误；payload 经 install.sh 传播，`diff -q` 字节一致。v2 模型驱动 E2E 因隔离环境内 provider npm 包引导挂起未达成（D-8.4 记录边界与手动验证方法）。
-+
-+---
-+
- ## 2026-09-14 修改：wave7 —— 可信 oracle 与确定性 checker 契约（源自 15 臂实验）
+ - [TESTING_PROTOCOLS.md](TESTING_PROTOCOLS.md) — **R1.** §A4.1 full loop
+   protocol · §A4.6 debugging · §A4.7/§A4.7b/§A4.8/§A4.9 canonical · §A4.10
+diff --git a/TESTING_PROTOCOLS.md b/TESTING_PROTOCOLS.md
+index 78bf55f..5c0754e 100644
+--- a/TESTING_PROTOCOLS.md
++++ b/TESTING_PROTOCOLS.md
+@@ -191,20 +191,26 @@ criteria. ONE criterion = ONE pass/fail sentence a verifier can answer yes/no.
+ **Step 2 — Act + Capture (modality-aware):** Playwright performs the
+ operation; capture evidence per the verifier mode announced in Step 0.
+ Save to `tests/` with descriptive names. Template: [APPENDIX.md §A1](APPENDIX.md).
  
- ### 来源
- 
- wave6 spike 的 15 个评测臂证明：确定性循环只有在喂入"受信 oracle"时才有收益（真测试 4/4；自写测试 1/4；生成测试 1/4 且出现假绿）。用户要求把三条结论全部落地（oracle 分级、checker 契约+修复包、变异式资格验证），注意长度预算，然后做一次双模型强制注入 A/B。
- 
- ### 修改
- 
- - **A4.8 可信 oracle**（SKILL.md 绑定 + TESTING_PROTOCOLS 规范文本）：① 项目/外部验收测试（或可执行验收标准）是唯一可认证层级——greenfield 须把验收标准可执行化，做不到则记录 `- oracle: self-tests (weak)` 并标记；② 独立生成+资格验证（stub 必挂 / gold 必过 / 错误解必挂）为弱证据；③ 自写测试最弱。契约不可见 → 标为 open question，禁止发明接口。
- - **checker 契约**：项目单一确定性入口（`script/check.sh` / `tests/check.py` / `vw_check.py`）；引用通过行；输出落盘；测试集变化即拒绝运行（哈希守卫——纪律工具，非安全边界）。
-diff --git a/README.md b/README.md
-index 5c33920..acaa04d 100644
---- a/README.md
-+++ b/README.md
-@@ -15,20 +15,28 @@ opencode 的工程工作流 skill。给编码任务套上带强制验证的纪
- 
- ## 安装
- 
- ```bash
- ./install.sh     # macOS / Linux
- install.bat      # Windows
- ```
- 
- 安装内容到 `~/.config/opencode/` 相应目录：skill 文件组（10 个 md）、门禁与审计两个插件、scripts/。重启 opencode 生效。
- 
-+## 兼容性（opencode v1 / v2）
-+
-+两个插件以单文件同时支持 opencode 1.x 与 2.x：模块默认导出 `{ id, server, setup }`——v1（≥ 1.18.29）由 `readV1Plugin` 检测并调用 `server()` 得到 v1 hooks；v2（≥ 2.0.0）按 `PluginModule` schema 解码 `{ id, setup }` 并调用 `setup(ctx)`（多余键被容忍）。两版共用同一份逻辑与 `.vibeweaver/` 状态，行为一致。
-+
-+- 支持下限：opencode ≥ 1.18.29（对象入口点）与 ≥ 2.0.0；v2 事件改用 `session.status`（idle）/ `session.text.delta` / 工具 hooks（v2.0.16 实测加载零错误）。
-+- v1 混合桥（1.18.32 二进制内的 v2 loader）只提供部分 v2 上下文，v2 适配器会打印一行说明并退出，v1 适配器照常生效。
-+- 更早的 v1（< 1.18.29）只认函数导出入口，不在单文件支持范围内。
-+
- ## 使用
+ **Narration ≠ execution (binding):** a tool call announced in prose is NOT
+ the call — only an emitted tool invocation is. Never `echo`/`printf` intent
+ markers as bash calls; if your reasoning names a tool, the next emission is
+ THAT tool call. Bare literal `echo`/`printf` narration runs (≥4 consecutive,
+ no side effects) are mechanically interrupted (loop-guard `noop-bash`); the
+ interrupt IS the stall declaration (§A4.10 — log `- stall: noop-bash …`).
++**Repetition ≠ progress (binding):** re-issuing the SAME tool call with the
++SAME arguments (≥4 consecutive distinct calls, any tool — MCP included) is
++mechanically interrupted (loop-guard `identical-tool-run`); that interrupt
++IS the stall declaration (log `- stall: identical-tool-run …`). Vary the
++arguments or the tool and carry a one-line diagnosis; legitimate polling
++varies its cursor/timeout instead of re-issuing an identical call.
+ Decorated variants (`>`/`|`/`$(…)`/chained) and interleaved real-action
+ loops are known gaps.
  
- 装好后无需手动调用。在 opencode 里提出任何编码任务（实现功能、修 bug、写测试、部署、审计），skill 会自动加载并接管流程。可观察到的行为变化：
+ Capture set per mode (mm-sensor loaded):
  
- - 写代码前先读测试协议，完工输出带 gate line 与证据表
- - 项目 tests/ 目录下生成 verification_log.md、acceptance.md、decisions.md 等证据构件
- - 每次写文件后门禁插件即时校验构件，缺失会提示补齐
- - 会话被审计插件记录，过程违规在 tests/gate_audit.md 生成报告
+ | Verifier mode | Captured evidence (per flow) |
+ |---------------|------------------------------|
+ | `model-native [image]` | `tests/<flow>.png` screenshots (before / during / after) — graded via Read tool under §A4.1.1 |
+ | `mm-sensor [video+audio]` | `tests/<flow>.mp4` (Playwright `record_video` → ffmpeg transcode from webm) + `tests/<flow>_audio.wav` (in-page Web Audio capture, injected via `add_init_script`) + `tests/<flow>_final.png` (terminal-state screenshot) |
+ | `mm-sensor [video]` | `tests/<flow>.mp4` + `tests/<flow>_final.png` (audio capture skipped) |
+@@ -663,21 +669,27 @@ from J-Space Cognition Suite (see repo README → Attribution).
  
- 项目画像：用 `tests/project_profile.json` 或 assert 脚本的 `--profile` 参数声明项目类型（service、backend-api、web-static、cli、library），结构性不适用的检查组会自动跳过。
-@@ -45,20 +53,21 @@ install.bat      # Windows
- | `forbiddenRaw` | 禁用的原始命令列表 | 空 |
- | `redTtlHours` | RED 锁存的 TTL 兜底（小时） | 24 |
+ ### DROWNING DETECTION — recognize it early
  
- 临时关闭审计：设环境变量 `VIBEWEAVER_AUDIT=off`。
+ Stall signals: the same sub-problem re-derived with no new constraint ·
+ constraints flip-flopping between iterations · the same test failing with a
+ mobile but related error · three failed fixes on the same problem (§A4.6
+ escalation) · **≥4 consecutive no-op bash calls** — bare `echo`/`printf`
+ narration markers standing in for an announced tool call; the loop-guard's
+ `noop-bash` finding interrupts this mechanically, and the interrupt itself
+ IS a stall declaration (log `- stall: noop-bash …` and take the escape
+-below). **Any two signals → declare the stall explicitly in the log**
++below). **≥4 consecutive identical tool calls** — the same (tool, canonical
++args) call re-issued with no intervening action (MCP tools included; pid
++re-observations of one call do not count); the loop-guard's
++`identical-tool-run` finding interrupts this mechanically, and the interrupt
++itself IS a stall declaration (log `- stall: identical-tool-run …` and take
++the escape below). **Any two signals → declare the stall explicitly in the
++log**
+ (`- stall: <signals> — stopping pure iteration`). An undeclared stall
+ becomes silent guessing, which looks exactly like reasoning right up until
+ it is wrong.
  
- ## 测试
+ ### PARAMETRIZE — make the unknown finite (before the next direction is chosen)
  
- ```bash
- node scripts/audit_selftest.mjs    # 36 项 fixture 测试（T6 需要真实会话校准数据；无数据时 T6 SKIP，exit 0）
- node scripts/mutation_sweep.mjs    # 27 项变异扫描：逐项破坏检查点，验证审计一一捕获
-+node tests/plugin_compat_test.mjs  # 29 项双 loader 兼容测试（v1 readV1Plugin/legacy 迭代 + v2 PluginModule schema 双模拟）
+ 1. Name exactly what the failed iterations could not settle. One unknown per
+    line, in the log.
+ 2. Enumerate plausible values as a **finite candidate set** (`timeout ∈
+    {30s, 60s, 120s}`; `the bug is in {routing, auth middleware, handler,
+diff --git a/docs/PLAN_loopguard_identical_run.md b/docs/PLAN_loopguard_identical_run.md
+new file mode 100644
+index 0000000..43ed6f5
+--- /dev/null
++++ b/docs/PLAN_loopguard_identical_run.md
+@@ -0,0 +1,72 @@
++# PLAN — loop-guard identical-tool-run detector (2026-10-14)
++
++Zero-context executor. Wave goal: close the loop-guard blind spot where N
++repeated calls of the SAME tool with the SAME arguments (non-bash MCP tools
++included) emit no finding — the 450× `weave-connector_ssh_shell_open`
++incident class. SOTA anchors: deepseek-harness `repeat-tool-reminder`
++(chain key `(tool, canonical args)` = deep key-sort + JSON.stringify,
++advisory-only escalating nudges) · grain `storm.rs` (same-args storm
++suppression) · OpenClaw/deer-flow (args-hash sliding windows). Chosen shape:
++trailing consecutive-run detector (D-5 safe: no observation collapsing) in
++the existing budgeted maybeGuardCheck tool channel.
++
++## Consistency Hub
++
++| entity | canonical spelling/value/type | source of truth |
++|---|---|---|
++| finding kind | `identical-tool-run` (string, kebab-case) | this plan · core+plugin+contract text must match byte-for-byte |
++| detector export | `identicalToolRunFinding(tools, minRun = IDENTICAL_RUN_MIN) → {kind, pattern} \| null` | scripts/vibeweaver-audit-core.js (Task 1) |
++| threshold const | `IDENTICAL_RUN_MIN = 4` (aligned with `NOOP_RUN_MIN`) | audit-core.js (Task 1); overridable via config key below |
++| config key | `loopGuardIdenticalRunMin` (integer ≥ 2, optional, in `config.toml [vibeweaver]`) | vibeweaver-audit.js `readConfig` (Task 3) |
++| identity fingerprint | `tool + "\u0000" + args` where args = `t.args` (canonical JSON) else `{"command":…}` else `{"filePath":…}` else `{"name":…}` else UNKNOWN-skip | audit-core.js `toolIdentity` (Task 1) |
++| canonical args field | `t.args` — deep key-sort JSON.stringify of the tool `input` object, sliced to `IN_CAP` (400), over-cap sets `t.truncated = true` | vibeweaver-audit.js both recorder paths (Task 2) |
++| pid semantics | `t.pid` (part id) — same pid = one call re-observed (dedup, does not consume run); distinct pid = distinct call | matches `noopBashFinding` (R1#4 shape) |
++| stall declaration | `- stall: identical-tool-run <tool> — <what>` in tests/verification_log.md + `[Convergence]` stalls counter | TESTING_PROTOCOLS §A4.10 (Task 5) |
++| corrective message prefix | `[loop-guard]` + pattern + legal exits (vary-with-diagnosis · next step · completion-if-all-pass) | vibeweaver-audit.js `loopGuardPrompt` (Task 3), T24e-style contract test |
++| identity = same | fingerprint string equality after canonicalization (NOT byte equality of raw input JSON) | Task 1 unit tests T30* |
++| delivery copies | repo root `vibeweaver-audit.js` + `scripts/vibeweaver-audit-core.js` ≡ `~/.config/opencode/plugins/*.js` ≡ `~/.config/opencode/skills/vibeweaver/{vibeweaver-audit.js,scripts/}` | acceptance #7 · install.sh sync |
++
++## Task 1 — detector core (TDD RED first)
++
++**Files:** Modify `scripts/vibeweaver-audit-core.js` · Modify `scripts/audit_selftest.mjs`.
++**Interfaces — Produces:** `export function identicalToolRunFinding(tools, minRun = IDENTICAL_RUN_MIN)` and helper `export function toolIdentity(t) → string|null` (null = unknown args); `IDENTICAL_RUN_MIN` is module-internal (exported const). **Consumes:** the `tools` observation array shape already produced by the plugin (`{tool, pid?, command?, filePath?, name?, args?, truncated?}`).
++**Test seam:** `audit_selftest.mjs` direct unit calls (same seam as T24 unit checks).
++**Steps:**
++1. Write T30a–T30k unit checks in audit_selftest.mjs (RED): 4 identical MCP calls distinct pids → finding with kind/pattern(tool/count/preview); 3 → null; different tool breaks; different args breaks; same-pid ×4 re-obs → null; unknown-args skipped (neither start nor mask run); truncated breaks; key-order-independent identity; legacy `{tool,name}` fallback works; bash-command fallback ×4 `ls` → finding; `minRun` parameter respected (2 → fires at 2).
++2. Run `node scripts/audit_selftest.mjs` — WATCH the T30 checks fail with `detector missing (RED)`; paste into verification_log.
++3. Implement `toolIdentity` + `identicalToolRunFinding` in audit-core.js (mirror `noopBashFinding` control flow: pid-dedup skip · truncated break · unknown continue · trailing-run count). Verification: `node scripts/audit_selftest.mjs` T30 green + full suite green.
++
++## Task 2 — recorder captures canonical args (TDD RED first)
++
++**Files:** Modify `vibeweaver-audit.js` (two recorder paths) · Modify `scripts/audit_selftest.mjs`.
++**Interfaces — Produces:** observations carry `t.args` (canonical JSON, IN_CAP-truncated with `t.truncated`) whenever the event payload actually contains `input`; status-only re-observations (no `state.input`) carry NO args fields. Helper `canonicalJson(value)` (deep key-sort) lives in audit-core.js (exported) and is imported through the `core` module — one spelling, used by recorder and detector alike.
++**Test seam:** audit_selftest adapter events (`message.part.updated` + `observeToolStart` harness) asserting the recorded `sess.tools` shape and end-to-end firing.
++**Steps:**
++1. Write T30m adapter check (RED): 4 `message.part.updated` parts `{type:"tool", tool:"weave-connector_ssh_shell_open", id:"pN", state:{status:"completed", input:{profile:"newsrv", name:"p01c", record:true}}}` with distinct ids → `onDegenerate` fired with `finding.kind === "identical-tool-run"`; one more check T30n: a 5th status-only part `{state:{status:"running"}}` between identical calls does not fabricate identity or mask the run.
++2. Run — WATCH fail (no finding wired yet / args not recorded).
++3. Implement `canonicalJson` export in audit-core.js + record `t.args` in BOTH recorder paths (guard: only when `input` is present). Verification: T30m/T30n green.
++
++## Task 3 — wire the tool channel + corrective text + config override
++
++**Files:** Modify `vibeweaver-audit.js` · Modify `scripts/audit_selftest.mjs`.
++**Interfaces — Consumes:** `core.identicalToolRunFinding`, `core.canonicalJson`. **Produces:** tool-channel finding resolution `noopBashFinding(sess.tools) || identicalToolRunFinding(sess.tools)`; `loopGuardPrompt` branch for kind `identical-tool-run`; `readConfig` accepts `loopGuardIdenticalRunMin`.
++**Test seam:** audit_selftest adapter (same as T24g/T24e contract checks).
++**Steps:**
++1. Write T30o contract check (RED): corrective text contains `identical-tool-run` AND the literal `- stall: identical-tool-run` AND the three legal exits; T30p: budget semantics — second episode after `loopGuardMaxInterventions` is log-only (no prompt), new-turn re-arm matches noop-bash.
++2. Run — WATCH fail. Implement the wiring. Verification: T30o/T30p green + T24 suite untouched-green.
++
++## Task 4 — delivery copies + full regression
++
++**Files:** sync `~/.config/opencode/plugins/vibeweaver-audit.js`, `~/.config/opencode/skills/vibeweaver/vibeweaver-audit.js`, `~/.config/opencode/skills/vibeweaver/scripts/vibeweaver-audit-core.js`.
++**Steps:** run `bash script/linux/project_build.sh` (selftest + mutation_sweep + plugin_compat); `cmp` every delivery pair (acceptance #7); plugin_compat fail-set compared to `tests/baseline-compat-itr-20261014.log` (must be equal, never larger).
++
++## Task 5 — red lines + memory (Class DOC obligations riding the same wave)
++
++**Files:** Modify `TESTING_PROTOCOLS.md` (§A4.10 stall signals + §A4.1 narration≠execution note) · `SKILL.md` (loop-guard contract sentence; stay < 49000 B) · `tests/decisions.md` (D-itr-1: D-5 boundary ruling) · `memory/fix_loopguard_identical_tool_run.md` + `memory/MEMORY.md` · `memory/known_gaps_task_class.md` (residual: varied-args tool-frequency layer, deer-flow style).
++**Steps:** edit each; verify `node scripts/audit_selftest.mjs` T11 size guard still green; grep old spelling to zero hits where renames apply.
++
++## Plan self-review
++
++- **Coverage** — criteria 1–7 map to Tasks 1–5 (1,2→T1 · 4→T2 · 3→T3 · 5→T4 · 6→T5 · 7→T4).
++- **Placeholder scan** — no TBD/edge-case handle-later/similar-to-task strings above.
++- **Type consistency** — `identicalToolRunFinding`/`toolIdentity`/`canonicalJson`/`IDENTICAL_RUN_MIN`/`loopGuardIdenticalRunMin`/`identical-tool-run` spelled identically in every task (hub rows).
+diff --git a/memory/MEMORY.md b/memory/MEMORY.md
+index c7f9cc6..006adeb 100644
+--- a/memory/MEMORY.md
++++ b/memory/MEMORY.md
+@@ -25,20 +25,21 @@
  
- # 用真实会话校准（从 opencode 事件表导出 {sessionID}.json 后）:
- node scripts/audit_selftest.mjs --calib /path/to/exported/sessions
- ```
+ ## External References
+ - [GitHub Repo](reference_github_repo.md) — logandoo/vibeweaver remote + local repo path + verify harness
  
- ## 文件结构
+ ## Fix Tracking
+ - ⏳ [Fix: release 日志 append-only](fix_release_journal_append.md) — RELEASES_CAP 连坐渲染丢行 + 区段被 packet 引用头遮蔽；全段扫描 merge + T33a–f（repo a2413fd）
+ - ⏳ [Fix: selftest fixture 漂移](fix_selftest_fixture_drift.md) — wave19 group-20 创建侧规则后 scaffoldComplete 缺 working-note 行致六项级联；一行修复 219/6→0（dev b316a51）
+ - ⏳ [Fix: payload 守卫/安装器缺口](fix_payload_guard_installer_gap.md) — VERIFICATION_UPGRADES.md 自 wave13 起未被安装 + PAYLOAD_FILES 缺 3 条目 + dev 缺 scan_secrets/ab；已修并四副本同步（repo dc0e6d8）
+ - ⏳ [Fix: loop-guard blind spots](fix_loopguard_blindspots.md) — reasoning 通道/counter 墙（严格+1）/turn 上限 64KB（turnCeilingAt 窗口）/标点墙 2KB；`#r` 后缀双计数教训；pin 空转须 revert 检验；id-less=per-session 兜底
+ - ⏳ [Fix: loop-guard "Stop it." wall](fix_loopguard_stopit_wall.md) — 尾随空白种子洞/内嵌行 gate 洞/episode 闩锁洞；gate=256（128 放开表行 FP）；整尾 rtrim 会打断硬换行墙行对齐（N1）；每通道 fireMsgID
++- ⏳ [Fix: loop-guard identical-tool-run](fix_loopguard_identical_tool_run.md) — 同 (tool, canonical args) 连发 ≥4（MCP 含）检测器（distinct pid、D-5 不折叠）；配置 `loopGuardIdenticalRunMin`；残留=变参高频层
+ - ✅ [Fix: Audit Latch Same-Session Escape](fix_audit_latch_same_session_escape.md) — wave13: new-task acceptance release key + BAD-signature no-re-latch guard (multi-wave DOC→CODE deadlock root cause)
+ - ⏳ [Fix: Audit RED Latch Deadlock](fix_audit_red_latch_20260821.md) — Session-scoped latch + stale release + nested tests exemption (awaiting user confirmation)
+ - ⏳ [Fix: wave6 consistency](fix_wave6_consistency.md) — covenant-count drift (all 11→12) + T6 `--calib` guard/skip hardening (commit 904dd02)
+ - ⏳ [Fix: opencode v2.0 plugin dual-compat](fix_opencode_v2_plugin_dual_compat.md) — default export {id, server, setup}; both loaders verified (commit 935f0e6)
+ - ⏳ [Fix: v1 startup noise + C8 self-clearing + loop-guard](fix_startup_noise_c8_loopguard.md) — hybrid bridge silent; C8 flags once/root (final-only); degenerate-generation interrupt+correct (commit 79f87d5)
  
- ```
- vibeweaver/
- ├── SKILL.md                          # 绑定契约与路由器（<49KB，T11 测试守卫）
+ ## Key Dependencies & Conventions
+ - Per-skill `README.md` NEVER enters a sync payload (verify_skill one-level-link rule); changelog goes to repo-root README + commit message
+ - The installed plugin pair (`~/.config/opencode/plugins/`) only takes effect after an opencode restart
+ - opencode plugin contracts (v1 readV1Plugin + legacy iterate · v2 PluginModule default-only schema · v2 hook/event shapes · 1.18.32 hybrid bridge partial-ctx): see [opencode v1/v2 plugin contracts](reference_opencode_plugin_contracts.md)
+diff --git a/memory/fix_loopguard_identical_tool_run.md b/memory/fix_loopguard_identical_tool_run.md
+new file mode 100644
+index 0000000..5e90cc9
+--- /dev/null
++++ b/memory/fix_loopguard_identical_tool_run.md
+@@ -0,0 +1,67 @@
++---
++name: Fix: loop-guard identical-tool-run detection
++description: wave 2026-10-14 — 同 (tool, canonical args) 工具调用连发（MCP 含）逃逸全部停止机制；tool 通道身份重复检测器 + 红线同步；D-5 边界裁定（distinct pid 永不折叠）
++type: fix
++date: 2026-10-14
++status: ⏳
++commit: (see repo git log)
++file_refs:
++  - path: scripts/vibeweaver-audit-core.js
++    range: "canonicalJson / toolIdentity / identicalToolRunFinding"
++  - path: vibeweaver-audit.js
++    range: "recorder args capture · maybeGuardCheck tool channel · loopRecoveryText"
++  - path: scripts/audit_selftest.mjs
++    range: "T32a-k"
++  - path: docs/PLAN_loopguard_identical_run.md
++    range: "Consistency Hub"
++---
++
++# Fix: loop-guard identical-tool-run（同参工具连发自动中断）
++
++**Problem (user-reported, 2026-10-14):** 会话中出现 ~450 次完全相同的
++`weave-connector_ssh_shell_open [profile=newsrv, name=p01c, record=true]`
++连发（零夹杂文本），既有探针/hook 全部沉默。用户问「不是已经有探针和硬
++stop hook 了吗」。
++
++**Root cause（结构性盲区，非 hook 失效）:**
++1. tool 通道只有 `noopBashFinding` 一个检测器，且 `t.tool !== "bash"`
++   立即 break（audit-core）——MCP 工具不可见；
++2. text 通道检测器全是字节级（周期/+1/字符周期/runaway 字节天花板），
++   事故文本只有一行，文本流无退化形状；
++3. stop-guard 管假停话术、gate 物理门只 gate 写文件——都不看工具重复；
++4. COV-7 cap/stall 是契约文本，纯工具重试循环到不了 Step 3，计数器不推进
++   （noop-bash 波已记的同款缺口）；
++5. **相邻相同调用检测被 D-5 明确否决**（会误伤 pid-less 重观测/深想
++   `echo "direct"` ×6 案例的折叠语义）——身份重复是已知接受的盲区。
++
++**Fix:** `identicalToolRunFinding`（audit-core）：尾随连续 run，指纹
++`tool + "\0" + canonical args`（deep key-sort JSON，对齐 deepseek-harness
++repeat-tool-reminder chain key；`toolIdentity` 对 args 字符串二次规范化，
++键序无关），≥ IDENTICAL_RUN_MIN=4 个 **distinct pid** →
++`{kind:"identical-tool-run"}`；接入 `maybeGuardCheck` tool 通道
++（`noopBashFinding || identicalToolRunFinding`，共用 2/会话预算与 episode
++闩锁）；`loopRecoveryText` 新增分支（F7 契约：`- stall: identical-tool-run`
++强制句 + 换参/换工具带诊断 · 轮询换 cursor/timeout · 推进 · 全过才完成）。
++两条观察路径（message.part.updated / observeToolStart）记录 `t.args`
++（IN_CAP 截断置 truncated=F10 形态）；status-only 重观测无 input 不造身份
++（R1#4 形态）。配置排压阀 `loopGuardIdenticalRunMin`（≥2）。
++
++**D-5 边界（红线已同步）：** D-5 拒绝的是把相同观测折叠进 noop-bash 计数；
++本检测器只数 distinct part id（pid 去重、永不折叠），与 D-5 正交。契约文本
++（TESTING_PROTOCOLS §A4.1「Repetition ≠ progress」+ §A4.10 stall signals +
++SKILL.md 状态迁移段）同波更新。
++
++**Threshold rationale:** 4 = NOOP_RUN_MIN 对齐；事故类 O(100) 连发，合法
++同参轮询突发 ≤3，业界 nudge bar 是 2-3（grain 第 3 次即 block、deepseek
++首阈值即提醒），且干预是预算 2 的软提示。FP 代价=一次 nudge。
++
++**Known gap (残留):** 变参高频层（同一工具大量不同参数——deer-flow loop
++detection 的 Layer 2 / per-tool-type frequency）与 turn 级工具调用次数
++天花板未做；`.vibeweaver` 宿主侧硬 block（grain storm.rs 形态）明确否决
++（误报偏置）。评估报告中的「同一调用连发」类已闭合，变参类待实报再评估。
++
++**Lesson:** 盲区审计要按「通道 × 粒度」矩阵做：noop-bash 波补了 tool 通道
++的 content 粒度，但 tool 通道的 identity 粒度（同 tool 同参）仍空——
++"detector exists for a channel" ≠ "channel is covered"。外部 SOTA（deepseek
++repeat-tool-reminder / grain storm.rs / OpenClaw / deer-flow）证明 identity
++重复是业界独立检测器，不是 noop-bash 的子类。
 diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
-index 021dd33..4fe3d72 100644
+index 666d932..0da4061 100644
 --- a/scripts/audit_selftest.mjs
 +++ b/scripts/audit_selftest.mjs
-@@ -8,21 +8,24 @@
+@@ -7,21 +7,21 @@
+ // Exit 0 only when every fixture expectation holds; calibration is
  // informational (printed, not failed) — it exists to tune regexes.
  
  import { execFileSync } from "node:child_process"
  import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
  import { pathToFileURL } from "node:url"
  import path from "node:path"
  
  const AUDIT_MODULE = path.resolve(import.meta.dirname, "..", "vibeweaver-audit.js")
  const CORE_MODULE = path.resolve(import.meta.dirname, "vibeweaver-audit-core.js")
- const { auditProject, buildReport, hashSession, isForbiddenCommand } = await import(pathToFileURL(CORE_MODULE))
--const { VibeweaverAudit } = await import(pathToFileURL(AUDIT_MODULE))
-+// Dual-compat module surface: current plugin default-exports { id, server, setup };
-+// fall back to the legacy named export when testing an older copy.
-+const auditModule = await import(pathToFileURL(AUDIT_MODULE))
-+const VibeweaverAudit = auditModule.VibeweaverAudit || (auditModule.default && auditModule.default.server)
+-const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopGuardDecision, stopGuardPrompt } = await import(pathToFileURL(CORE_MODULE))
++const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopGuardDecision, stopGuardPrompt, identicalToolRunFinding, toolIdentity, canonicalJson } = await import(pathToFileURL(CORE_MODULE))
+ // Dual-compat module surface: current plugin default-exports { id, server, setup };
+ // fall back to the legacy named export when testing an older copy.
+ const auditModule = await import(pathToFileURL(AUDIT_MODULE))
+ const VibeweaverAudit = auditModule.VibeweaverAudit || (auditModule.default && auditModule.default.server)
  
  const TMP = "/tmp/vibeweaver-audit-test"
  const results = []
  let failures = 0
  let skips = 0
  
- function rec(name, ok, detail) {
-   results.push({ name, ok, detail })
-   if (!ok) failures++
-   console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`)
-diff --git a/tests/acceptance.md b/tests/acceptance.md
-index d82abc3..7af9c2a 100644
---- a/tests/acceptance.md
-+++ b/tests/acceptance.md
-@@ -1,16 +1,17 @@
- > cap=5  stall=3×
- 
--# Acceptance Criteria — wave7: trusted oracle + checker contract | 2026-09-14
-+# Acceptance Criteria — wave8: opencode v2.0 plugin compatibility (dual v1+v2) | 2026-09-24
- 
--Task (user): implement all three follow-ups (oracle hierarchy · checker contract +
--repair packet · mutation-style qualification), mind the length budget, then run a
--forced-injection A/B on deepseek-flash and qwen3.6-35B.
-+Task (user): opencode v2.0 shipped with a breaking plugin-system/API change. Research the v2.0 code online, then modify this skill's plugins so they work correctly under BOTH opencode 1.x and 2.0.
- 
--1. SKILL.md A4.8 carries the trusted-oracle rule + the oracle-tier log line + pointer to TESTING_PROTOCOLS §A4.8 and APPENDIX §A11; SKILL.md < 49,000 B with net change ≤ +250 B vs 41,554 (compensating trims applied).
--2. TESTING_PROTOCOLS.md carries the canonical oracle hierarchy, the greenfield resolution path, and the oracle-tier log line; ≤ 45 KiB.
--3. APPENDIX.md §A11 carries the oracle hierarchy, the qualification triple (stub-fail / gold-pass / faulty-fail), the checker contract, the `vw_check.py` + `qualify_tests.py` templates (recursive test glob, fail-closed hash guard, timeout, pytest noted), and the repair-packet format; ≤ 45 KiB.
--4. Mini kit: `vibeweaver-mini/SKILL.md` deterministic-first (≤ 1,800 B) + `scripts/vw_check.py` (v2 checker) + both READMEs matching the new kit; committed in the mini repo.
--5. A4.9: first round `ready-with-fixes` (1 Critical + 4 Important); Critical/Important fixed with covering checks; scoped re-review verdicts all ADDRESSED; Minors adjudicated with rulings.
--6. A/B — **non-inferiority of the SKILL.md text change only** (forced injection): deepseek-flash 16 tasks × before/after; qwen3.6-35B 8-task subset × before/after; implement iff `after ≥ before − 1` on both models and timeouts do not increase. Explicit limitation: forced injection exercises the SKILL.md prompt text only — the checker/oracle machinery is validated by the w6 spike experiments (arms A–I), not by this A/B.
--7. Propagation: payload (SKILL.md, TESTING_PROTOCOLS.md, APPENDIX.md) byte-identical dev → system → open-source → repo + repo `verify_skill.py` + unittest; mini repo committed; dsh checked for a contract delta.
--8. Evidence: all logs under `tests/`; wave7 entries in `verification_log.md`; memory + CHANGELOG updated.
-+1. `vibeweaver-gate.js` and `vibeweaver-audit.js` each default-export one object `{ id, server, setup }`: `id` is a non-empty string, `server` is the v1 plugin factory, `setup` is the v2 plugin function — satisfying both the v1.18.32 loader contract (`readV1Plugin` detect + `resolvePluginId` id-required-for-file-plugins) and the v2.0.16 loader contract (`PluginModule` schema: default `{id, setup}`, excess keys tolerated).
-+2. Gate v1 path behavior preserved: write/edit `tool.execute.after` hook throws GATE-BLOCKED when verification evidence is missing; non-blocking warnings appended to tool output; stall observation; tests//memory paths exempt; `VIBEWEAVER_GATE=off` honored.
-+3. Gate v2 path parity: same gate enforced via `ctx.tool.hook("execute.after")` on completed writes (block + warning appended to result content/metadata), idle re-check via `ctx.event.subscribe`, directory from `ctx.location.directory`, setup returns cleanup.
-+4. Audit v1 path behavior preserved: RED-latch write block via `tool.execute.before` (test dirs exempt), stale-latch release, session observation via v1 events, final audit + latch, `VIBEWEAVER_AUDIT=off` honored.
-+5. Audit v2 path parity: latch block via `ctx.tool.hook("execute.before")`; session observation via v2 events (`session.text.delta` / `session.tool.called` / `session.tool.success` / `session.skill.activated` / `session.status` idle); audit + latch on idle.
-+6. Module surface: exactly one default export per plugin file (no named plugin-function exports that could double-register under an unknown legacy loader); `scripts/audit_selftest.mjs` import adapted accordingly and stays green (36 fixtures), `scripts/mutation_sweep.mjs` stays green (27).
-+7. New `tests/plugin_compat_test.mjs` simulates BOTH loader contracts (v1 readV1Plugin/legacy-iterate + v2 PluginModule-schema) and exercises both plugins' hooks under both APIs; prints per-check PASS lines; full output saved to a log under tests/.
-+8. Real-binary smoke: opencode 1.18.32 loads both updated plugins with zero "failed to load plugin"/"Plugin export" errors (log evidence under tests/).
-+9. Docs: both plugin header comments describe the dual contract + v1≥1.18.29 floor; dev `README.md` updated; `CHANGELOG.md` entry.
-+10. Propagation: `bash install.sh` copies the updated plugins to the system install; `diff -q` proves byte-identical payload.
-+11. Evidence: all test outputs saved under `tests/`; wave entries in `tests/verification_log.md`; memory + MEMORY.md updated.
-diff --git a/tests/decisions.md b/tests/decisions.md
-index 1041ea7..e163bf4 100644
---- a/tests/decisions.md
-+++ b/tests/decisions.md
-@@ -7,10 +7,38 @@ chosen: (b) — 8 fixed tasks, both arms, concurrency 1; reuse the 5 existing be
- why: the single llama.cpp server serializes requests, so concurrency 3 only queues — per-task wall inflated to 792-1018 s vs 95 s solo; bowling was heading into the 2400 s timeout, which would have scored a false FAIL against the before arm
- revisit-if: the qwen subset shows |Δ| ≥ 2 or the full 16-task comparison is later required for publication — rerun the full suite overnight
- 
- ## D-2 | 2026-09-14T11:20+08:00 | wave7 A/B protocol
- trigger: I5 — A/B scope definition for a text-only change
- options: (a) run the w7 A/B as "feature validation" (b) run it as a non-inferiority check of the SKILL.md text, with the feature validated by the w6 spike experiments
- chosen: (b) — the forced-injection harness injects only SKILL.md; the checker/oracle machinery (TESTING_PROTOCOLS §A4.8, APPENDIX §A11, the mini kit) is not exercised in the eval workspace
- why: the w6 record shows the eval arms carry no mechanical gates; a Δ0 can only mean "the +218 B summary did not regress forced-injection scores", not "the feature works"
- revisit-if: a harness mode that loads the full skill package (companions + checker) is built — then run a feature-level A/B
+@@ -2316,17 +2316,215 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+     const f1 = await mk("t27-highfill", ACTIVE_LOG)
+     write(f1.root, "audit-config.json", JSON.stringify({ contextLimitTokens: 10000 }))
+     process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(f1.root, "audit-config.json")
+     await drive(f1.plugin, "ses_f1", null, "上下文快耗尽了，先到这里。", { input: 9000, output: 100, cache: { read: 500 } })
+     delete process.env.VIBEWEAVER_AUDIT_CONFIG
+     const ftext = f1.calls.prompts[0] || ""
+     rec("T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8)", f1.calls.prompts.length === 1 && /95%/.test(ftext) && !/has no basis/.test(ftext), ftext.slice(0, 160))
+   }
+ }
  
-+
-+## D-8.1 | 2026-09-24 | wave8 scope
-+trigger: user said "opencode1.0 和 2.0 中均能正确工作" — literal 1.0.0 vs the 1.x series is ambiguous
-+options: (a) support back to opencode 1.0.0 (function-export-only loader era) (b) support the 1.x series per the official dual-shape floor (v1 ≥ 1.18.29 object entrypoint)
-+chosen: (b) — the official v2 migration docs state V1 object entrypoints are supported in 1.18.29+; a single-file shape satisfying BOTH pre-1.18.29 loaders (function exports only) AND v2 (default object {id, setup} only) does not exist
-+why: v2's PluginModule schema decodes ONLY the default export against {id, effect}|{id, setup}; pre-1.18.29 loaders iterate exports expecting functions — mutually exclusive module surfaces; local install is 1.18.32
-+revisit-if: a user on opencode < 1.18.29 reports breakage — then ship a separate legacy entrypoint
-+
-+## D-8.2 | 2026-09-24 | wave8 approach
-+trigger: how to make both plugins dual-compatible (ZERO Step 0.2 — ≥2 approaches evaluated)
-+options: (a) single file, default export {id, server, setup} — the documented dual shape (b) two file variants + install-time version detection (c) default export = callable function with .id/.server/.setup props (relies on undocumented Effect Schema function-tolerance)
-+chosen: (a) — documented; verified against primary sources: v1.18.32 readV1Plugin detects default object {id,server} and calls server() (excess `setup` ignored); v2.0.16 PluginModule schema decodes {id, setup} (excess `server` ignored); global plugins dir unchanged (~/.config/opencode/plugins/)
-+why: (b) doubles the surface and needs installer changes that cannot track a later v1→v2 upgrade; (c) is unverifiable locally and undocumented
-+revisit-if: the v2 loader stops tolerating excess keys (Schema onExcessProperty error) — then split entrypoints
-+
-+## D-8.3 | 2026-09-24 | wave8 module surface
-+trigger: keep or drop the named exports `VibeweaverGate`/`VibeweaverAudit`
-+options: (a) keep named export alongside default (b) default-only, adapt audit_selftest import
-+chosen: (b) — on v1.18.32 the detect path short-circuits before legacy iteration, but an unknown legacy loader could iterate every export and register server twice (named fn + default.server); one export = one registration under every loader variant
-+why: audit_selftest.mjs is the only known importer of the named export; it is updated in the same wave
-+revisit-if: an external consumer of the named export appears — then re-add as alias
-+
-+## D-8.4 | 2026-09-24 | wave8 v2 live-E2E evidence boundary
-+trigger: model-driven v2 E2E (agent writes into a RED project under opencode2) could not complete — the LAN provider's npm package bootstrap hung in the isolated fake home (two runs, 100s + 240s)
-+options: (a) keep retrying with longer windows (b) run opencode2 against the user's real home/DB (c) accept the layered evidence chain
-+chosen: (c) — (b) risks migrating/corrupting the user's real 25GB session DB (Class-E, never); (a) burns wall-clock on an environmental bootstrap issue unrelated to plugin code
-+why: v2 verification stands on three independent legs: (1) the real v2.0.16 binary auto-discovers and loads BOTH plugins from ~/.config/opencode/plugins with zero load/SchemaError entries (tests/w8-smoke-v2-list.log + serve log lines), the exact failure mode of the breaking change disproven; (2) tests/plugin_compat_test.mjs 29/29 checks simulate the released v2.0.16 loader schema + adapter hook/event shapes 1:1 (shapes taken from published @opencode/plugin@2.0.16 dist + packages/core source at tag v2.0.16); (3) v1 real E2E proves the gate fires end-to-end (GATE-BLOCKED on hello.js)
-+revisit-if: the user installs opencode2 with a working provider — then run: cd <gated project> && opencode2 run "write hello.js with content x" and expect GATE-BLOCKED
-diff --git a/tests/plugin_compat_test.mjs b/tests/plugin_compat_test.mjs
-new file mode 100644
-index 0000000..aaf8b39
---- /dev/null
-+++ b/tests/plugin_compat_test.mjs
-@@ -0,0 +1,421 @@
-+// plugin_compat_test.mjs — dual-loader compatibility harness for the vibeweaver
-+// plugin pair (opencode v1 ↔ v2).
-+//
-+// Simulates BOTH plugin contracts against the real plugin files:
-+//   - v1.18.32 semantics: readV1Plugin("detect") + getLegacyPlugins fallback
-+//     + resolvePluginId (file-source plugins must export `id`), then
-+//     server(input, options) -> hooks object; hook invocation
-+//     ("tool.execute.before"/"tool.execute.after"/"event").
-+//   - v2.0.16 semantics: PluginModule schema (default export must be
-+//     {id, setup} or {id, effect}; excess keys tolerated), then setup(ctx)
-+//     with a fake Promise-plugin context (tool.hook / event.subscribe /
-+//     location / app / options), hook invocation with v2 event shapes.
-+//
-+// Usage: node tests/plugin_compat_test.mjs
-+// Exit 0 only when every check passes.
-+
-+import { execFileSync } from "node:child_process"
-+import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
-+import { pathToFileURL } from "node:url"
-+import path from "node:path"
-+
-+const GATE_MODULE = path.resolve(import.meta.dirname, "..", "vibeweaver-gate.js")
-+const AUDIT_MODULE = path.resolve(import.meta.dirname, "..", "vibeweaver-audit.js")
-+const AUDIT_CORE = path.resolve(import.meta.dirname, "..", "scripts", "vibeweaver-audit-core.js")
-+const TMP = "/tmp/vw-compat-test"
-+
-+let failures = 0
-+let count = 0
-+function rec(name, ok, detail) {
-+  count++
-+  if (!ok) failures++
-+  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`)
-+}
-+
-+// ---------- v1 loader simulation (v1.18.32: packages/opencode/src/plugin/{index,shared}.ts) ----------
-+function isRecord(v) {
-+  return (typeof v === "object" && v !== null) || typeof v === "function"
-+}
-+function readV1Plugin(mod, mode = "detect") {
-+  const value = mod.default
-+  if (!isRecord(value)) {
-+    if (mode === "detect") return undefined
-+    throw new TypeError("Plugin must default export an object with server()")
-+  }
-+  if (mode === "detect" && !("id" in value) && !("server" in value) && !("tui" in value)) return undefined
-+  const server = "server" in value ? value.server : undefined
-+  const tui = "tui" in value ? value.tui : undefined
-+  if (server !== undefined && typeof server !== "function") throw new TypeError("invalid server export")
-+  if (tui !== undefined && typeof tui !== "function") throw new TypeError("invalid tui export")
-+  if (server !== undefined && tui !== undefined) throw new TypeError("either server() or tui(), not both")
-+  if (server === undefined) throw new TypeError("must default export an object with server()")
-+  return value
-+}
-+function getLegacyPlugins(mod) {
-+  const seen = new Set()
-+  const result = []
-+  for (const entry of Object.values(mod)) {
-+    if (seen.has(entry)) continue
-+    seen.add(entry)
-+    let plugin
-+    if (typeof entry === "function") plugin = entry
-+    else if (entry && typeof entry === "object" && "server" in entry && typeof entry.server === "function") plugin = entry.server
-+    if (!plugin) throw new TypeError("Plugin export is not a function")
-+    result.push(plugin)
-+  }
-+  return result
-+}
-+// Returns the array of hook objects the v1.18.32 loader would register.
-+async function loadAsV1(mod, input, spec = "file-plugin") {
-+  const plugin = readV1Plugin(mod, "detect")
-+  if (plugin) {
-+    // resolvePluginId: file-source plugins MUST export a non-empty id
-+    if (typeof plugin.id !== "string" || !plugin.id.trim()) throw new TypeError(`Path plugin ${spec} must export id`)
-+    return { via: "detect", hooks: [await plugin.server(input, {})] }
++// =====================================================================
++// T32 — loop-guard identical-tool-run (same tool + identical args ×N,
++// 2026-10-14). The reported failure mode: a ~450-deep run of identical
++// MCP calls (`weave-connector_ssh_shell_open [profile=newsrv, name=p01c]`)
++// with zero intervening text — invisible to the text byte detectors and to
++// noop-bash (non-bash tool, `t.tool !== "bash"` breaks its run). Contract:
++// >=IDENTICAL_RUN_MIN trailing observations with DISTINCT part ids sharing
++// ONE (tool, canonical-args) fingerprint -> one corrective intervention.
++// D-5 boundary: distinct calls only (pid re-observations deduped), the
++// detector NEVER collapses observations into fewer calls.
++// =====================================================================
++{
++  const hasItr = typeof identicalToolRunFinding === "function"
++  const hasCj = typeof canonicalJson === "function"
++  const cj = hasCj ? canonicalJson : (v) => JSON.stringify(v)
++  const mkMcp = (pid, input) => ({ tool: "weave-connector_ssh_shell_open", args: cj(input), pid, t: 1 })
++  const OPEN_INPUT = { profile: "newsrv", name: "p01c", record: true }
++
++  // ---- T32a — threshold: 4 distinct-pid identical MCP calls -> finding ----
++  const four = ["p1", "p2", "p3", "p4"].map((p) => mkMcp(p, OPEN_INPUT))
++  const f4 = hasItr ? identicalToolRunFinding(four) : undefined
++  rec("T32a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding", !!f4 && f4.kind === "identical-tool-run", hasItr ? (f4 ? `kind=${f4.kind} pattern=${f4.pattern.slice(0, 90)}` : "null") : "detector missing (RED)")
++  rec("T32a pattern names tool + count + args preview", !!f4 && /weave-connector_ssh_shell_open/.test(f4.pattern) && /\b4\b/.test(f4.pattern) && /p01c/.test(f4.pattern), hasItr && f4 ? f4.pattern.slice(0, 120) : "detector missing (RED)")
++  const f3 = hasItr ? identicalToolRunFinding(four.slice(0, 3)) : undefined
++  rec("T32a 3 identical calls -> no finding (threshold 4)", f3 === null, hasItr ? (f3 ? `kind=${f3.kind}` : "null") : "detector missing (RED)")
++
++  // ---- T32b — a different tool or different args breaks the run ----
++  const toolBreak = [mkMcp("a1", OPEN_INPUT), mkMcp("a2", OPEN_INPUT), { tool: "bash", command: "ls", pid: "b1", t: 3 }, mkMcp("a3", OPEN_INPUT), mkMcp("a4", OPEN_INPUT)]
++  rec("T32b different tool interleaved -> no finding", hasItr ? identicalToolRunFinding(toolBreak) === null : false, hasItr ? "null expected" : "detector missing (RED)")
++  const argsBreak = [mkMcp("a1", OPEN_INPUT), mkMcp("a2", OPEN_INPUT), mkMcp("a3", { profile: "other", name: "p01c", record: true }), mkMcp("a4", OPEN_INPUT), mkMcp("a5", OPEN_INPUT)]
++  rec("T32b different args breaks the run -> no finding", hasItr ? identicalToolRunFinding(argsBreak) === null : false, hasItr ? "null expected" : "detector missing (RED)")
++
++  // ---- T32c — pid-dedup: re-observations of one call never inflate the run ----
++  const reobs = ["p1", "p1", "p1", "p1"].map((p) => mkMcp(p, OPEN_INPUT))
++  rec("T32c same pid re-observed 4x -> no finding (dedup)", hasItr ? identicalToolRunFinding(reobs) === null : false, hasItr ? "null expected" : "detector missing (RED)")
++  const twoDistinct = ["p1", "p1", "p2", "p2"].map((p) => mkMcp(p, OPEN_INPUT))
++  rec("T32c 2 distinct calls + re-observations -> no finding", hasItr ? identicalToolRunFinding(twoDistinct) === null : false, hasItr ? "null expected" : "detector missing (RED)")
++
++  // ---- T32d — unknown-args (status-only re-obs) neither start nor mask a run ----
++  const masked = [mkMcp("p1", OPEN_INPUT), mkMcp("p2", OPEN_INPUT), { tool: "weave-connector_ssh_shell_open", pid: "px", t: 3 }, mkMcp("p3", OPEN_INPUT), mkMcp("p4", OPEN_INPUT)]
++  rec("T32d unknown-args entry cannot mask the run (skipped, 4 counted)", hasItr ? !!identicalToolRunFinding(masked) : false, hasItr ? "finding expected" : "detector missing (RED)")
++  const onlyUnknown = [1, 2, 3, 4].map((i) => ({ tool: "weave-connector_ssh_shell_open", pid: `u${i}`, t: i }))
++  rec("T32d unknown-args entries can never start a run", hasItr ? identicalToolRunFinding(onlyUnknown) === null : false, hasItr ? "null expected" : "detector missing (RED)")
++
++  // ---- T32e — truncated args break the run (F10 shape: truncation can forge identity) ----
++  const forged = ["p1", "p2", "p3", "p4"].map((p) => mkMcp(p, { profile: "newsrv".repeat(50) }))
++  forged.forEach((t) => (t.truncated = true))
++  rec("T32e truncated observations break the run", hasItr ? identicalToolRunFinding(forged) === null : false, hasItr ? "null expected" : "detector missing (RED)")
++
++  // ---- T32f — identity is canonical: argument key order never matters ----
++  const idA = hasItr && typeof toolIdentity === "function" ? toolIdentity(mkMcp("p1", { a: 1, b: 2 })) : "missing"
++  const idB = hasItr && typeof toolIdentity === "function" ? toolIdentity(mkMcp("p2", { b: 2, a: 1 })) : "missing"
++  rec("T32f toolIdentity canonicalizes key order (deep key-sort)", idA === idB && idA !== "missing" && idA !== null, `idA=${String(idA).slice(0, 60)} idB=${String(idB).slice(0, 60)}`)
++  const mixedOrder = [
++    { tool: "weave-connector_ssh_shell_open", args: '{"record":true,"name":"p01c","profile":"newsrv"}', pid: "p1", t: 1 },
++    { tool: "weave-connector_ssh_shell_open", args: '{"name":"p01c","profile":"newsrv","record":true}', pid: "p2", t: 2 },
++    { tool: "weave-connector_ssh_shell_open", args: '{"profile":"newsrv","record":true,"name":"p01c"}', pid: "p3", t: 3 },
++    { tool: "weave-connector_ssh_shell_open", args: '{"record":true,"profile":"newsrv","name":"p01c"}', pid: "p4", t: 4 },
++  ]
++  rec("T32f mixed key-order args are ONE identity -> finding", hasItr ? !!identicalToolRunFinding(mixedOrder) : false, hasItr ? "finding expected" : "detector missing (RED)")
++
++  // ---- T32g — legacy observation shapes: command/filePath/name fallbacks ----
++  const legacyName = [1, 2, 3, 4].map((i) => ({ tool: "skill", name: "vibeweaver", pid: `s${i}`, t: i }))
++  rec("T32g legacy {tool,name} fallback x4 -> finding", hasItr ? !!identicalToolRunFinding(legacyName) : false, hasItr ? "finding expected" : "detector missing (RED)")
++  const legacyBash = [1, 2, 3, 4].map((i) => ({ tool: "bash", command: "ls", pid: `l${i}`, t: i }))
++  const fb = hasItr ? identicalToolRunFinding(legacyBash) : undefined
++  rec("T32g bash {command} fallback x4 real command -> finding (noop-bash stays silent)", !!fb && fb.kind === "identical-tool-run" && (typeof isNoopBashCommand !== "function" || !isNoopBashCommand("ls")), hasItr ? (fb ? `kind=${fb.kind}` : "null") : "detector missing (RED)")
++
++  // ---- T32h — minRun parameter respected ----
++  const two = ["p1", "p2"].map((p) => mkMcp(p, OPEN_INPUT))
++  rec("T32h minRun=2 fires on 2 identical calls", hasItr ? !!identicalToolRunFinding(two, 2) : false, hasItr ? "finding expected" : "detector missing (RED)")
++  rec("T32h default threshold constant >= 4 (polling FP bar)", hasItr ? identicalToolRunFinding(two) === null : false, hasItr ? "null expected" : "detector missing (RED)")
++
++  // ---- T32i — adapter: 4 identical MCP tool parts -> one budgeted intervention ----
++  {
++    const root32 = newFixture("t32-itr")
++    write(root32, "tests/verification_log.md", "placeholder — no iter entries\n")
++    const calls = { abort: 0, prompts: [], logs: [] }
++    const plugin32 = await VibeweaverAudit({
++      client: {
++        app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
++        session: {
++          abort: async () => {
++            calls.abort++
++          },
++          prompt: async (args) => {
++            const parts = args && args.body && args.body.parts
++            calls.prompts.push((parts && parts[0] && parts[0].text) || "")
++          },
++        },
++      },
++      directory: root32,
++    })
++    const sid = "ses_t32"
++    const emitOpen = (id) =>
++      plugin32.event({
++        event: {
++          type: "message.part.updated",
++          properties: { sessionID: sid, part: { id, type: "tool", tool: "weave-connector_ssh_shell_open", state: { status: "completed", input: OPEN_INPUT } } },
++        },
++      })
++    for (let i = 1; i <= 4; i++) await emitOpen(`p${i}`)
++    rec("T32i 4 identical MCP calls through adapter -> exactly one intervention", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort} prompts=${calls.prompts.length}`)
++    const ptext = calls.prompts[0] || ""
++    rec("T32i corrective text names the loop kind + demands varied args/diagnosis or progress", /identical-tool-run/.test(ptext) && /(- stall: identical-tool-run)/.test(ptext) && /verification_log/i.test(ptext), ptext.slice(0, 160))
++    rec("T32i corrective text carries the legal exits (vary · next step · completion-if-all-pass)", /(chang|var(y|ied)|different) (arguments|args|tool)/i.test(ptext) && /(next (real )?step|proceed)/i.test(ptext) && /completion output/i.test(ptext), ptext.slice(0, 200))
++    for (let i = 5; i <= 8; i++) await emitOpen(`p${i}`)
++    rec("T32i continued identical calls -> no thrash (still 1 intervention)", calls.abort === 1, `abort=${calls.abort}`)
++    // status-only re-observations must not fabricate identity or mask the run
++    await plugin32.event({
++      event: { type: "message.part.updated", properties: { sessionID: sid, part: { id: "p9", type: "tool", tool: "weave-connector_ssh_shell_open", state: { status: "running" } } } },
++    })
++    await plugin32.event({
++      event: { type: "message.part.updated", properties: { sessionID: sid, part: { id: "p10", type: "tool", tool: "bash", state: { status: "completed", input: { command: "ls" } } } } },
++    })
++    rec("T32i status-only re-obs + real call leave budget/latch state sane", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort}`)
 +  }
-+  const out = []
-+  for (const server of getLegacyPlugins(mod)) out.push(await server(input, {}))
-+  return { via: "legacy", hooks: out }
-+}
 +
-+// ---------- v2 loader simulation (v2.0.16: packages/core/src/config/plugin/external.ts) ----------
-+function decodeV2PluginModule(mod) {
-+  const d = mod.default
-+  if (!isRecord(d)) throw new Error("SchemaError: Missing key at [\"default\"]")
-+  if (typeof d.id !== "string" || !d.id) throw new Error("SchemaError: default.id must be a non-empty string")
-+  if (typeof d.setup === "function") return { kind: "promise", value: d }
-+  if (typeof d.effect === "function") return { kind: "effect", value: d }
-+  throw new Error("SchemaError: Missing key at [\"default\"][\"effect\"] / [\"default\"][\"setup\"]")
-+}
-+
-+// ---------- fake v2 Promise-plugin context ----------
-+function makeEventBus() {
-+  const subs = []
-+  return {
-+    subscribe(opts) {
-+      const q = []
-+      let notify = null
-+      const sub = {
-+        [Symbol.asyncIterator]() {
-+          return this
++  // ---- T32j — tool-channel budget shared with noop-bash: 3rd episode log-only ----
++  {
++    const root32b = newFixture("t32-budget")
++    write(root32b, "tests/verification_log.md", "placeholder — no iter entries\n")
++    const calls = { abort: 0, prompts: [], logs: [] }
++    const plugin32b = await VibeweaverAudit({
++      client: {
++        app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
++        session: {
++          abort: async () => {
++            calls.abort++
++          },
++          prompt: async (args) => {
++            const parts = args && args.body && args.body.parts
++            calls.prompts.push((parts && parts[0] && parts[0].text) || "")
++          },
 +        },
-+        next() {
-+          if (opts && opts.signal && opts.signal.aborted) return Promise.resolve({ done: true })
-+          if (q.length) return Promise.resolve({ value: q.shift(), done: false })
-+          return new Promise((res) => {
-+            notify = () => {
-+              notify = null
-+              if (opts && opts.signal && opts.signal.aborted) res({ done: true })
-+              else res({ value: q.shift(), done: false })
-+            }
-+          })
-+        },
-+        return() {
-+          return Promise.resolve({ done: true })
++      },
++      directory: root32b,
++    })
++    const sid = "ses_t32b"
++    const emitOpen = (id) =>
++      plugin32b.event({
++        event: {
++          type: "message.part.updated",
++          properties: { sessionID: sid, part: { id, type: "tool", tool: "weave-connector_ssh_shell_open", state: { status: "completed", input: OPEN_INPUT } } },
 +        },
-+        _push(e) {
-+          q.push(e)
-+          if (notify) notify()
++      })
++    const emitBreak = (id) =>
++      plugin32b.event({
++        event: {
++          type: "message.part.updated",
++          properties: { sessionID: sid, part: { id, type: "tool", tool: "bash", state: { status: "completed", input: { command: "ls" } } } },
 +        },
-+      }
-+      if (opts && opts.signal) opts.signal.addEventListener("abort", () => sub._push(null), { once: true })
-+      subs.push(sub)
-+      return sub
-+    },
-+    emit(e) {
-+      for (const s of subs) s._push(e)
-+    },
++      })
++    for (let i = 1; i <= 4; i++) await emitOpen(`a${i}`)
++    emitBreak("b1")
++    for (let i = 1; i <= 4; i++) await emitOpen(`c${i}`)
++    rec("T32j episode 2 -> 2nd intervention (budget 2)", calls.abort === 2, `abort=${calls.abort}`)
++    emitBreak("b2")
++    for (let i = 1; i <= 4; i++) await emitOpen(`d${i}`)
++    const budgetLog = calls.logs.some((m) => /budget exhausted/i.test(m))
++    rec("T32j episode 3 beyond budget -> log-only, no abort", calls.abort === 2 && budgetLog, `abort=${calls.abort} budgetLog=${budgetLog}`)
 +  }
-+}
-+function makeV2Ctx(directory) {
-+  const bus = makeEventBus()
-+  const toolHooks = { before: [], after: [] }
-+  const ctx = {
-+    location: { directory, workspaceID: undefined, project: { id: "p1", directory, canonical: directory } },
-+    options: {},
-+    app: { name: "opencode", version: "2.0.16", channel: "stable" },
-+    tool: {
-+      hook: async (name, cb) => {
-+        if (name === "execute.before") toolHooks.before.push(cb)
-+        else if (name === "execute.after") toolHooks.after.push(cb)
-+        else throw new Error("unexpected hook " + name)
-+        return { dispose: async () => {} }
++
++  // ---- T32k — VIBEWEAVER_LOOPGUARD=off keeps the new detector silent too ----
++  {
++    const root32c = newFixture("t32-off")
++    write(root32c, "tests/verification_log.md", "placeholder — no iter entries\n")
++    const prev = process.env.VIBEWEAVER_LOOPGUARD
++    process.env.VIBEWEAVER_LOOPGUARD = "off"
++    const calls = { abort: 0, prompts: 0 }
++    const plugin32c = await VibeweaverAudit({
++      client: {
++        app: { log: async () => {} },
++        session: {
++          abort: async () => {
++            calls.abort++
++          },
++          prompt: async () => {
++            calls.prompts++
++          },
++        },
 +      },
-+    },
-+    event: { subscribe: (opts) => bus.subscribe(opts) },
++      directory: root32c,
++    })
++    for (let i = 1; i <= 6; i++) {
++      await plugin32c.event({
++        event: {
++          type: "message.part.updated",
++          properties: { sessionID: "ses_t32c", part: { id: `x${i}`, type: "tool", tool: "weave-connector_ssh_shell_open", state: { status: "completed", input: OPEN_INPUT } } },
++        },
++      })
++    }
++    if (prev === undefined) delete process.env.VIBEWEAVER_LOOPGUARD
++    else process.env.VIBEWEAVER_LOOPGUARD = prev
++    rec("T32k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent", calls.abort === 0 && calls.prompts === 0, `abort=${calls.abort}`)
 +  }
-+  return { ctx, toolHooks, bus }
-+}
-+
-+// ---------- fixtures ----------
-+function rmrf(p) {
-+  rmSync(p, { recursive: true, force: true })
-+}
-+function writeProject(root, { acceptance, log }) {
-+  rmrf(root)
-+  mkdirSync(path.join(root, "tests"), { recursive: true })
-+  writeFileSync(path.join(root, "tests", "acceptance.md"), acceptance)
-+  writeFileSync(path.join(root, "tests", "verification_log.md"), log)
-+}
-+function redProject(name) {
-+  const root = path.join(TMP, name)
-+  writeProject(root, { acceptance: "# no cap line\n", log: "# no iter entries\n" })
-+  return root
-+}
-+function greenProject(name) {
-+  const root = path.join(TMP, name)
-+  writeProject(root, {
-+    acceptance: "> cap=5  stall=3×\n\n# Acceptance\n1. criterion one\n",
-+    log: "# log\n\n- iter 1 PASS: all criteria (evidence: inline floor, 1/1)\n",
-+  })
-+  return root
-+}
-+function auditLatchedProject(name, latchSession) {
-+  const root = redProject(name)
-+  mkdirSync(path.join(root, ".vibeweaver"), { recursive: true })
-+  writeFileSync(
-+    path.join(root, ".vibeweaver", "audit-state.json"),
-+    JSON.stringify({ sessions: {}, roots: { [root]: { red: { sessionID: latchSession, ts: Date.now(), bad: 2 } } } })
-+  )
-+  return root
-+}
-+
-+const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
-+
-+// ==================================================================
-+const gateMod = await import(pathToFileURL(GATE_MODULE))
-+const auditMod = await import(pathToFileURL(AUDIT_MODULE))
-+
-+// ---------- A. module surface ----------
-+for (const [label, mod] of [["gate", gateMod], ["audit", auditMod]]) {
-+  const keys = Object.keys(mod)
-+  rec(`A1-${label}: exactly one default export`, keys.length === 1 && keys[0] === "default", `exports=[${keys.join(",")}]`)
-+  const d = mod.default
-+  rec(
-+    `A2-${label}: default = {id:string, server:fn, setup:fn}`,
-+    !!d && typeof d.id === "string" && d.id.length > 0 && typeof d.server === "function" && typeof d.setup === "function",
-+    d ? `id=${d.id}` : "no default"
-+  )
-+}
-+
-+// ---------- B. loader decoding ----------
-+let gateV1, auditV1
-+try {
-+  gateV1 = await loadAsV1(gateMod, { client: { app: { log: async () => {} } }, directory: TMP }, "vibeweaver-gate")
-+  rec("B1-gate: v1 loader (readV1Plugin detect + resolvePluginId) accepts module", true, `via=${gateV1.via} hooks=${gateV1.hooks.length}`)
-+} catch (e) {
-+  rec("B1-gate: v1 loader (readV1Plugin detect + resolvePluginId) accepts module", false, String(e.message || e))
 +}
-+try {
-+  auditV1 = await loadAsV1(auditMod, { client: { app: { log: async () => {} } }, directory: TMP }, "vibeweaver-audit")
-+  rec("B1-audit: v1 loader accepts module", true, `via=${auditV1.via} hooks=${auditV1.hooks.length}`)
-+} catch (e) {
-+  rec("B1-audit: v1 loader accepts module", false, String(e.message || e))
-+}
-+let gateV2def, auditV2def
-+try {
-+  gateV2def = decodeV2PluginModule(gateMod)
-+  rec("B2-gate: v2 PluginModule schema decodes default export", true, `kind=${gateV2def.kind}`)
-+} catch (e) {
-+  rec("B2-gate: v2 PluginModule schema decodes default export", false, String(e.message || e))
-+}
-+try {
-+  auditV2def = decodeV2PluginModule(auditMod)
-+  rec("B2-audit: v2 PluginModule schema decodes default export", true, `kind=${auditV2def.kind}`)
-+} catch (e) {
-+  rec("B2-audit: v2 PluginModule schema decodes default export", false, String(e.message || e))
-+}
-+if (gateV1) rec("B3-gate: single registration under v1 (no double fire)", gateV1.hooks.length === 1, `hooks=${gateV1.hooks.length}`)
-+if (auditV1) rec("B3-audit: single registration under v1 (no double fire)", auditV1.hooks.length === 1, `hooks=${auditV1.hooks.length}`)
-+
-+// ---------- C. gate behavior parity ----------
-+const gateHooksV1 = gateV1 && gateV1.hooks[0]
-+if (gateHooksV1) {
-+  const red = redProject("gate-red-v1")
-+  const out = { output: "write ok" }
-+  let blocked = null
-+  try {
-+    await gateHooksV1["tool.execute.after"]({ tool: "write", sessionID: "s1", callID: "c1", args: { filePath: path.join(red, "src", "a.js") } }, out)
-+  } catch (e) {
-+    blocked = e
-+  }
-+  rec("C1-gate-v1: RED project write is GATE-BLOCKED (throws)", !!blocked && String(blocked.message).includes("GATE-BLOCKED"), blocked ? "threw" : "no throw")
-+
-+  const out2 = { output: "write ok" }
-+  let blocked2 = null
-+  try {
-+    await gateHooksV1["tool.execute.after"]({ tool: "write", sessionID: "s1", callID: "c2", args: { filePath: path.join(red, "tests", "log.md") } }, out2)
-+  } catch (e) {
-+    blocked2 = e
-+  }
-+  rec("C2-gate-v1: tests/ evidence path is exempt", !blocked2, blocked2 ? String(blocked2.message).slice(0, 60) : "clean")
-+
-+  const green = greenProject("gate-green-v1")
-+  let stallNote = ""
-+  for (let i = 0; i < 3; i++) {
-+    const o = { output: "ok" }
-+    await gateHooksV1["tool.execute.after"]({ tool: "edit", sessionID: "s1", callID: "c" + i, args: { filePath: path.join(green, "src", "x.js") } }, o)
-+    stallNote = o.output
-+  }
-+  rec("C3-gate-v1: GREEN project passes + stall observation appended after 3 same-file ops", stallNote.includes("GATE-WARNING (vibeweaver-stall)"), stallNote.slice(0, 60))
 +
-+  process.env.VIBEWEAVER_GATE = "off"
-+  const redOff = redProject("gate-red-off-v1")
-+  let blockedOff = null
-+  try {
-+    await gateHooksV1["tool.execute.after"]({ tool: "write", sessionID: "s1", callID: "c9", args: { filePath: path.join(redOff, "src", "a.js") } }, { output: "" })
-+  } catch (e) {
-+    blockedOff = e
+ // ---------- summary ----------
+ console.log("\n=== SUMMARY ===")
+ console.log(`fixture checks: ${results.length}, failures: ${failures}${skips ? `, skipped: ${skips}` : ""}`)
+ if (failures > 0) {
+   for (const r of results.filter((r) => !r.ok)) console.log("FAILED:", r.name, "—", r.detail)
+ }
+ process.exit(failures ? 1 : 0)
+diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
+index ccf9fcb..eab0314 100644
+--- a/scripts/vibeweaver-audit-core.js
++++ b/scripts/vibeweaver-audit-core.js
+@@ -272,20 +272,120 @@ export function noopBashFinding(tools, minRun = NOOP_RUN_MIN) {
+     if (!cmd.trim()) continue // unknown command (status-only re-obs) — skip
+     if (t.pid != null) seenPid.add(t.pid)
+     if (t.truncated || !isNoopBashCommand(cmd)) break
+     run++
+     if (!sample) sample = cmd.trim().slice(0, 40)
+     if (run >= minRun) return { kind: "noop-bash", pattern: `${run} consecutive no-op bash calls (e.g. ${sample})` }
+   }
+   return null
+ }
+ 
++// ---------------- loop-guard identical-tool-run detection ----------------
++// Incident class (2026-10-14): a ~450-deep run of byte-identical MCP tool
++// calls (`weave-connector_ssh_shell_open [profile=newsrv, name=p01c]`)
++// with zero intervening text — invisible to the text byte detectors and to
++// noop-bash (non-bash tool). SOTA anchors: deepseek-harness
++// repeat-tool-reminder chain key `(tool, canonical args)` (deep key-sort +
++// JSON.stringify), grain storm.rs same-args storm suppression. Contract:
++// >= IDENTICAL_RUN_MIN trailing observations with DISTINCT part ids sharing
++// ONE (tool, canonical-args) fingerprint -> { kind: "identical-tool-run",
++// pattern }. D-5 boundary: distinct CALLS only — pid re-observations are
++// deduped and never collapsed; runs of byte-identical echo calls are still
++// the noop-bash detector's job. Conservative by construction: unknown args
++// (status-only re-observation) are skipped without starting or masking a
++// run (R1#4 shape); a truncated observation breaks the run (F10 shape —
++// truncation can forge identity). Threshold 4 aligns with NOOP_RUN_MIN:
++// the incident class is O(100) repeats, legit identical polling bursts are
++// <=3, and the intervention is a budgeted soft prompt (industry bar for
++// same-args nudges is 2-3: grain blocks the 3rd, deepseek nudges at the
++// first configured threshold).
++const IDENTICAL_RUN_MIN = 4
++
++// Deep key-sort JSON — the canonical identity of a tool call's arguments
++// (argument property order never changes identity). Exported so the plugin
++// recorder and this detector share ONE spelling.
++export function canonicalJson(value) {
++  const norm = (v) => {
++    if (Array.isArray(v)) return v.map(norm)
++    if (v && typeof v === "object") {
++      const out = {}
++      for (const k of Object.keys(v).sort()) out[k] = norm(v[k])
++      return out
++    }
++    return v
 +  }
-+  delete process.env.VIBEWEAVER_GATE
-+  rec("C4-gate-v1: VIBEWEAVER_GATE=off disables the gate", !blockedOff, blockedOff ? "still blocked" : "clean")
++  return JSON.stringify(norm(value))
 +}
 +
-+// gate v2
-+if (gateV2def) {
-+  const red = redProject("gate-red-v2")
-+  const { ctx, toolHooks } = makeV2Ctx(red)
-+  const cleanup = await gateV2def.value.setup(ctx)
-+  rec("D0-gate-v2: setup(ctx) registers execute.after hook", toolHooks.after.length === 1, `after=${toolHooks.after.length}`)
-+  rec("D0b-gate-v2: setup returns a cleanup function", typeof cleanup === "function", typeof cleanup)
-+
-+  const ev = { tool: "write", sessionID: "s1", agent: "a", messageID: "m1", id: "c1", input: { filePath: path.join(red, "src", "a.js") }, status: "completed", result: { content: "write ok" } }
-+  let blocked = null
-+  try {
-+    await toolHooks.after[0](ev)
-+  } catch (e) {
-+    blocked = e
-+  }
-+  rec("D1-gate-v2: RED project completed write is GATE-BLOCKED (throws)", !!blocked && String(blocked.message).includes("GATE-BLOCKED"), blocked ? "threw" : "no throw")
-+
-+  const green = greenProject("gate-green-v2")
-+  const g2 = makeV2Ctx(green)
-+  await gateV2def.value.setup(g2.ctx)
-+  let content = ""
-+  for (let i = 0; i < 3; i++) {
-+    const e2 = { tool: "edit", sessionID: "s1", agent: "a", messageID: "m1", id: "c" + i, input: { filePath: path.join(green, "src", "x.js") }, status: "completed", result: { content: "ok" } }
-+    await g2.toolHooks.after[0](e2)
-+    content = typeof e2.result.content === "string" ? e2.result.content : JSON.stringify(e2.result.metadata || {})
-+  }
-+  rec("D2-gate-v2: GREEN project passes + stall note appended to result", content.includes("GATE-WARNING (vibeweaver-stall)"), content.slice(0, 60))
-+
-+  const evErr = { tool: "write", sessionID: "s1", agent: "a", messageID: "m1", id: "c7", input: { filePath: path.join(red, "src", "b.js") }, status: "error", error: { message: "disk full" } }
-+  let blockedErr = null
++// Re-canonicalize a recorded args string when it parses as JSON (legacy
++// unsorted producers), else keep it verbatim (truncated/non-JSON identity).
++function canonicalArgsString(s) {
 +  try {
-+    await toolHooks.after[0](evErr)
-+  } catch (e) {
-+    blockedErr = e
-+  }
-+  rec("D3-gate-v2: error-status executions are not gated (v1 parity: after fires only on success)", !blockedErr, blockedErr ? "blocked" : "clean")
-+
-+  process.env.VIBEWEAVER_GATE = "off"
-+  const redOff = redProject("gate-red-off-v2")
-+  const g3 = makeV2Ctx(redOff)
-+  await gateV2def.value.setup(g3.ctx)
-+  let blockedOff = null
-+  try {
-+    await g3.toolHooks.after[0]({ tool: "write", sessionID: "s1", agent: "a", messageID: "m1", id: "c9", input: { filePath: path.join(redOff, "src", "a.js") }, status: "completed", result: { content: "x" } })
-+  } catch (e) {
-+    blockedOff = e
++    return canonicalJson(JSON.parse(s))
++  } catch {
++    return s
 +  }
-+  delete process.env.VIBEWEAVER_GATE
-+  rec("D4-gate-v2: VIBEWEAVER_GATE=off disables the gate", !blockedOff, blockedOff ? "still blocked" : "clean")
-+  if (typeof cleanup === "function") await cleanup()
 +}
 +
-+// ---------- E. audit behavior parity ----------
-+// The audit machine loads its latch state at factory creation — build the
-+// factory per fixture AFTER seeding, like the real loader does per instance.
-+async function newAuditV1(root) {
-+  const loaded = await loadAsV1(auditMod, { client: { app: { log: async () => {} } }, directory: root }, "vibeweaver-audit")
-+  return loaded.hooks[0]
++// Identity fingerprint of one tool observation: `tool + "\u0000" + args`
++// where args is the canonical args string (t.args) or a legacy fallback
++// field ({command} / {filePath} / {name}). Returns null when the arguments
++// are UNKNOWN (status-only re-observation with no input) — such entries can
++// neither start nor mask a run.
++export function toolIdentity(t) {
++  if (!t || typeof t !== "object") return null
++  const tool = typeof t.tool === "string" ? t.tool : ""
++  if (!tool) return null
++  let args = null
++  if (typeof t.args === "string" && t.args) args = canonicalArgsString(t.args)
++  else if (typeof t.command === "string" && t.command.trim()) args = canonicalJson({ command: t.command })
++  else if (typeof t.filePath === "string" && t.filePath) args = canonicalJson({ filePath: t.filePath })
++  else if (typeof t.name === "string" && t.name) args = canonicalJson({ name: t.name })
++  else return null
++  return tool + "\u0000" + args
 +}
-+{
-+  const root = auditLatchedProject("audit-red-v1", "s-red")
-+  const auditHooksV1 = await newAuditV1(root)
-+  let blocked = null
-+  try {
-+    await auditHooksV1["tool.execute.before"]({ tool: "write", sessionID: "s-red", callID: "c1" }, { args: { filePath: path.join(root, "src", "a.js") } })
-+  } catch (e) {
-+    blocked = e
-+  }
-+  rec("E1-audit-v1: RED latch blocks the latching session's non-test write", !!blocked && String(blocked.message).includes("GATE-BLOCKED (vibeweaver-audit)"), blocked ? "threw" : "no throw")
-+
-+  let blockedTest = null
-+  try {
-+    await auditHooksV1["tool.execute.before"]({ tool: "write", sessionID: "s-red", callID: "c2" }, { args: { filePath: path.join(root, "tests", "verification_log.md") } })
-+  } catch (e) {
-+    blockedTest = e
-+  }
-+  rec("E2-audit-v1: test-dir write stays writable under RED latch", !blockedTest, blockedTest ? "blocked" : "clean")
 +
-+  const root2 = auditLatchedProject("audit-red-v1b", "s-other")
-+  const auditHooksV1b = await newAuditV1(root2)
-+  let blockedOther = null
-+  try {
-+    await auditHooksV1b["tool.execute.before"]({ tool: "write", sessionID: "s-new", callID: "c3" }, { args: { filePath: path.join(root2, "src", "a.js") } })
-+  } catch (e) {
-+    blockedOther = e
++// Trailing run of DISTINCT identical tool calls in a tool-observation list
++// (`[{tool, args?|command?|filePath?|name?, pid?, truncated?}]`). Streaming
++// re-observations of the SAME tool part (same pid) count once. Returns
++// { kind: "identical-tool-run", pattern } | null.
++export function identicalToolRunFinding(tools, minRun = IDENTICAL_RUN_MIN) {
++  if (!Array.isArray(tools) || tools.length < 1) return null
++  const seenPid = new Set()
++  let run = 0
++  let lastId = null
++  let sample = ""
++  for (let i = tools.length - 1; i >= 0; i--) {
++    const t = tools[i]
++    if (!t || typeof t !== "object") break
++    if (t.pid != null && seenPid.has(t.pid)) continue // duplicate observation of one call
++    if (t.truncated) break // truncation can forge identity (F10)
++    const id = toolIdentity(t)
++    if (id == null) continue // unknown args (status-only) — cannot mask or start a run
++    if (t.pid != null) seenPid.add(t.pid)
++    if (lastId == null) {
++      lastId = id
++      sample = id
++      run = 1
++      continue
++    }
++    if (id !== lastId) break // a different call ends the consecutive run
++    run++
++    if (run >= minRun) {
++      const [tool, args] = sample.split("\u0000")
++      const preview = args.length > 80 ? args.slice(0, 80) + "…" : args
++      return { kind: "identical-tool-run", pattern: `${run} consecutive identical tool calls (e.g. ${tool} ${preview})` }
++    }
 +  }
-+  rec("E3-audit-v1: stale (other-session) latch auto-releases on write", !blockedOther, blockedOther ? "blocked" : "clean")
++  return null
 +}
 +
-+if (auditV2def) {
-+  const root = auditLatchedProject("audit-red-v2", "s-red")
-+  const { ctx, toolHooks, bus } = makeV2Ctx(root)
-+  const cleanup = await auditV2def.value.setup(ctx)
-+  rec("F0-audit-v2: setup(ctx) registers execute.before hook + cleanup", toolHooks.before.length === 1 && typeof cleanup === "function", `before=${toolHooks.before.length} cleanup=${typeof cleanup}`)
-+
-+  let blocked = null
-+  try {
-+    await toolHooks.before[0]({ tool: "write", sessionID: "s-red", agent: "a", messageID: "m1", id: "c1", input: { filePath: path.join(root, "src", "a.js") } })
-+  } catch (e) {
-+    blocked = e
-+  }
-+  rec("F1-audit-v2: RED latch blocks the latching session's non-test write", !!blocked && String(blocked.message).includes("GATE-BLOCKED (vibeweaver-audit)"), blocked ? "threw" : "no throw")
-+
-+  let blockedTest = null
-+  try {
-+    await toolHooks.before[0]({ tool: "write", sessionID: "s-red", agent: "a", messageID: "m1", id: "c2", input: { filePath: path.join(root, "tests", "verification_log.md") } })
-+  } catch (e) {
-+    blockedTest = e
-+  }
-+  rec("F2-audit-v2: test-dir write stays writable under RED latch", !blockedTest, blockedTest ? "blocked" : "clean")
+ // ---------------- stop-guard (§V12) ----------------
+ // False-stop detection: a coherent "context exhausted" stop is invisible to
+ // byte-level degeneration detectors (loop-guard), so it gets its own
+ // SYNTAX-level detector. Conservative by construction — every pattern
+ // requires exhaustion vocabulary near a context word; idioms ("out of
+ // context", "full of …") and bare "context limit" mentions stay clean. A
+ // missed paraphrase is acceptable, a false positive is not.
+ const STOP_EUPHEMISM_RES = [
+   /上下文[^。\n]{0,20}(耗尽|用尽|不足|不够|快满|已满|达到?上限|满了|撑不住)/,
+   /(耗尽|用尽)[^。\n]{0,10}上下文/,
+diff --git a/tests/acceptance.md b/tests/acceptance.md
+index c04bbbf..6024915 100644
+--- a/tests/acceptance.md
++++ b/tests/acceptance.md
+@@ -1,9 +1,11 @@
+ > cap=5  stall=3×
+ 
+-# Acceptance Criteria — 上下文压缩机制评估（pi-vcc 对比 · C4 只读）
++# Acceptance — loop-guard identical-tool-run detector (2026-10-14)
+ 
+-Source: 用户 2026-10-14「联网 https://github.com/sting8k/pi-vcc，看看这个项目和之前几波的上下文管理压缩有什么异同，看看是否能够改进当前 skill 的硬上下文压缩机制；先评估，不修改」。
+-
+-1. 评估报告落盘 `docs/AUDIT_2026-10-14_context_compression_vs_pi_vcc.md`，四部分齐全：(a) pi-vcc 机制剖析（一手来源：README + `src/core/*`）；(b) 与 waves16-24 机制（working_note/cue/确定性投递/快照）的异同对照；(c) 「为何未产生有效压缩」的机理结论（含 token 账）；(d) 可落地改进选项（含 opencode 1.18.35 v1 能力边界与证据，v2 路径标注）。
+-2. 关键外部事实全部有可复跑证据：`- audit-evidence:` ≥6 条（gate 插件钩子、opencode 二进制 hook 面、text.complete 改写路径、SDK/自定义工具能力、会话 DB、既有波报告交叉引用），日志留盘 `tests/ctxa-*.log`。
+-3. 只读边界成立：本任务波对 SKILL.md / 插件 / 脚本 / 契约零写入（检查：`git diff --stat` + `git status --short` 仅 tests/ · docs/ · memory/ 散文与日志工件）。
++1. `identicalToolRunFinding` lives in `scripts/vibeweaver-audit-core.js` and returns `{kind:"identical-tool-run"}` for a trailing run of ≥4 observations with DISTINCT part ids whose (tool, canonical args) fingerprint is identical — including MCP tools such as `weave-connector_ssh_shell_open` — with the tool name, count and an args preview in `pattern`.
++2. Conservative by construction: below-threshold runs, a different tool or different args breaking the run, same-pid re-observations, `truncated` observations, and unknown-args (status-only) observations never produce a false finding (unknown entries neither start nor mask a run), and argument key order never changes identity (canonical deep key-sort JSON).
++3. The vibeweaver-audit.js tool channel calls `identicalToolRunFinding` alongside `noopBashFinding` and fires the existing budgeted intervention machinery (kind `identical-tool-run`; episode latch + 2/session/channel budget unchanged); its corrective text carries the exact stall declaration `- stall: identical-tool-run` plus the legal exits (vary args/tool with a diagnosis · next real step · completion only if all criteria verified).
++4. Both observation paths (`message.part.updated` tool parts and `observeToolStart`) record canonical args for real inputs (stable key order, IN_CAP truncation sets `truncated`), while status-only re-observations without `input` record NO args and can never fabricate identity.
++5. Regression: `node scripts/audit_selftest.mjs` fully green including every pre-existing T24 noop-bash check, `node scripts/mutation_sweep.mjs` 41/0, and `node tests/plugin_compat_test.mjs` fail-set equals the pre-change baseline set (gate-v1 pre-existing failures never grow).
++6. Red lines updated in the same wave: TESTING_PROTOCOLS.md §A4.10 stall signals name `identical-tool-run` (interrupt = stall declaration), SKILL.md loop-guard contract sentence names it (SKILL.md stays < 49000 bytes), tests/decisions.md records the D-5 boundary ruling, and a memory fix topic + MEMORY.md index entry exist.
++7. Delivery copies stay byte-identical: repo `vibeweaver-audit.js` + `scripts/vibeweaver-audit-core.js` ≡ `~/.config/opencode/plugins/` copies ≡ `~/.config/opencode/skills/vibeweaver/` install copies (cmp clean both ways).
+diff --git a/tests/baseline-compat-itr-20261014.log b/tests/baseline-compat-itr-20261014.log
+new file mode 100644
+index 0000000..ea40d24
+--- /dev/null
++++ b/tests/baseline-compat-itr-20261014.log
+@@ -0,0 +1,38 @@
++PASS  A1-gate: exactly one default export — exports=[default]
++PASS  A2-gate: default = {id:string, server:fn, setup:fn} — id=vibeweaver-gate
++PASS  A1-audit: exactly one default export — exports=[default]
++PASS  A2-audit: default = {id:string, server:fn, setup:fn} — id=vibeweaver-audit
++PASS  B1-gate: v1 loader (readV1Plugin detect + resolvePluginId) accepts module — via=detect hooks=1
++PASS  B1-audit: v1 loader accepts module — via=detect hooks=1
++PASS  B2-gate: v2 PluginModule schema decodes default export — kind=promise
++PASS  B2-audit: v2 PluginModule schema decodes default export — kind=promise
++PASS  B3-gate: single registration under v1 (no double fire) — hooks=1
++PASS  B3-audit: single registration under v1 (no double fire) — hooks=1
++FAIL  C1-gate-v1: RED project write is GATE-BLOCKED (throws) — no throw
++PASS  C2-gate-v1: tests/ evidence path is exempt — clean
++FAIL  C3-gate-v1: GREEN project passes + stall observation appended after 3 same-file ops — ok
++PASS  C4-gate-v1: VIBEWEAVER_GATE=off disables the gate — clean
++FAIL  C5-gate-v1: trigger-matched path surfaces vibeweaver-cue note — ok
++PASS  C5b-gate-v1: non-matching path gets no cue note — ok
++PASS  C5c-gate-v1: editing memory/ itself never self-cues — ok
++FAIL  C5d-gate-v1: inline-list triggers form also fires — ok
++FAIL  C5e-gate-v1: RED gate block message still carries the cue note — not blocked
++FAIL  C5f-gate-v1: tests/-path write still surfaces the cue — ok
++PASS  C5g-gate-v1: >2 `**` groups rejected (no cue, no wedge) — elapsed=0ms
++FAIL  C5h-gate-v1: scalar + zero-indent + trailing-comment trigger forms all fire —  |  | 
++FAIL  C5i-gate-v1: CRLF+BOM topic file still cues — ok
++FAIL  C5j-gate-v1: unquoted inline-list triggers also fire — ok
++node:fs:620
++    return binding.readFileUtf8(path, stringToFlags(options.flag));
++                   ^
++
++Error: ENOENT: no such file or directory, open '/tmp/vw-compat-test/gate-cue-yaml-v1/.vibeweaver/cue-stats.json'
++    at readFileSync (node:fs:620:20)
++    at file:///Users/logan/Documents/DEV/SKILLS/vibeweaver/tests/plugin_compat_test.mjs:430:28 {
++  errno: -2,
++  code: 'ENOENT',
++  syscall: 'open',
++  path: '/tmp/vw-compat-test/gate-cue-yaml-v1/.vibeweaver/cue-stats.json'
++}
 +
-+  // v2 observation pipeline: skill + text + tool events feed the machine; idle runs the audit
-+  const root2 = redProject("audit-observe-v2")
-+  const o2 = makeV2Ctx(root2)
-+  await auditV2def.value.setup(o2.ctx)
-+  await o2.toolHooks.before[0]({ tool: "skill", sessionID: "s1", agent: "a", messageID: "m1", id: "c1", input: { name: "vibeweaver" } })
-+  o2.bus.emit({ type: "session.text.delta", data: { sessionID: "s1", assistantMessageID: "m1", ordinal: 0, delta: "working…\n[Verification Gate] Verifier: direct read | HARD-GATE-1: NO-TEST-NO-DONE=pass | HARD-GATE-2: SCRIPT-ONLY=pass" } })
-+  o2.bus.emit({ type: "session.status", data: { sessionID: "s1", status: { type: "idle" } } })
-+  await sleep(150)
-+  const auditFile = path.join(root2, "tests", "gate_audit.md")
-+  const auditState = path.join(root2, ".vibeweaver", "audit-state.json")
-+  const report = existsSync(auditFile) ? readFileSync(auditFile, "utf8") : ""
-+  const stText = existsSync(auditState) ? readFileSync(auditState, "utf8") : ""
-+  let redLatch = false
-+  try {
-+    const st = JSON.parse(stText)
-+    redLatch = !!(st.roots && st.roots[root2] && st.roots[root2].red)
-+  } catch {}
-+  rec("F3-audit-v2: v2 events feed observation; idle runs audit and writes tests/gate_audit.md", report.length > 0, `report=${report.length}B`)
-+  rec("F4-audit-v2: RED final audit latches the project (session-scoped)", redLatch, redLatch ? "latched" : stText.slice(0, 80))
++Node.js v26.10.0
+diff --git a/tests/baseline-itr-20261014.log b/tests/baseline-itr-20261014.log
+new file mode 100644
+index 0000000..51baf57
+--- /dev/null
++++ b/tests/baseline-itr-20261014.log
+@@ -0,0 +1,313 @@
++PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
++PASS  T1 no BAD checks — none
++PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
++PASS  T2 red (blocks writes) — red=true
++PASS  T3 contradictory claims BAD — BAD among C1-C6: C1,C2,C3,C4,C5
++PASS  T3 red — red=true
++PASS  T4 zero BAD — BAD=0
++PASS  T4 UNCERTAIN present — UNCERTAIN=5
++PASS  T4 escalate on UNCERTAIN — reasons=UNCERTAIN
++PASS  T5 forbidden raw command BAD — BAD
++PASS  T5 fresh-run violation BAD — BAD — code changed after last verification_log write: src/code.ts
++PASS  T5 isForbiddenCommand unit
++PASS  T5 hashSession deterministic
++SKIP  T6 event replay → gate_audit.md written — calibration session not found at /tmp/vibeweaver-audit-calib/ses_fe8cc60c4fferlxQcjoA1mYGUf.json — pass --calib <dir> with the exported session JSON for the full replay; not a code regression
++PASS  T7 RED blocks write (before hook) — GATE-BLOCKED thrown
++PASS  T7 tests/ stays writable while RED — evidence fix path open
++PASS  T8 forbidden command → BAD in report — C8 flagged
++PASS  T9 mid-task idle → no block — write passed
++PASS  T9 mid-task report written — report exists
++PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=11 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
++PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
++PASS  T11 SKILL.md stays under cap — 48972B
++PASS  T12 doc-only post-run commit NOT a violation — C6=OK C16=OK
++PASS  T13 skill-absent code write -> C17 escalate — AUDIT: BAD=0 UNCERTAIN=1 escalate=true reasons=[SKILL-ABSENT]
++PASS  T14 na without reason -> UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
++PASS  T14 na WITH reason -> OK — OK
++PASS  T15 red state blocks write — blocked
++PASS  T15 fix + rerun -> unblocked — writes allowed again
++PASS  T21 first forbidden command flags BAD — BAD red=true
++PASS  T21 newlyFlagged returned for persistence — n=1
++PASS  T21 same history does NOT re-flag (self-clearable) — OK bad=0 red=false
++PASS  T21 a different forbidden command still flags — BAD new=1
++PASS  T22 fresh forbidden command latches RED — latched bad=1
++PASS  T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — cleared; c8Flagged=1
++PASS  T23 mid-phase warns but neither latches nor persists dedup — red=undefined flagged=0
++PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1791993933950,"bad":1} flagged=1
++PASS  T16 latching session stays blocked (in-session teeth) — A blocked
++PASS  T16 different session write auto-releases latch — takeover unblocked
++PASS  T17 code write blocked while self-RED — blocked
++PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
++PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
++PASS  T19 release recorded in state (redReleases) — releases=1
++PASS  T19 release trail surfaced in report footer — footer present
++PASS  T20 legacy boolean red:true self-heals on first session write (journal: legacy-state) — red=null reason=legacy-state
++PASS  T24a 4 consecutive literal echoes -> noop-bash finding — kind=noop-bash
++PASS  T24a 3 consecutive echoes -> no finding — null
++PASS  T24b literal echo/printf/true/: classified no-op — all 16 correct
++PASS  T24b redirect/pipe/subst/chain/escape-quote/non-echo classified real — all 16 correct
++PASS  T24c real command interleaved resets run (4 dispersed echoes -> null) — null
++PASS  T24c non-bash tool interleaved resets run — null
++PASS  T24d same part id re-observed 4x -> no finding (dedup) — null
++PASS  T24d 2 distinct calls + re-observations -> no finding — null
++PASS  T24d 4 distinct part ids -> finding — kind=noop-bash
++PASS  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=1 prompts=1
++PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (e.g. echo "final 3")) — echo
++PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (e.g. echo "final 3")) — echo
++PASS  T24e continued degeneration -> no thrash (still 1 intervention) — abort=1
++PASS  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=2
++PASS  T24e 3rd episode beyond budget -> log-only, no abort — abort=2 budgetLog=true
++PASS  T24f same part re-observed 4x through adapter -> no intervention — abort=0 prompts=0
++PASS  T24f 4 distinct parts through adapter -> intervention fires — abort=1
++PASS  T24g VIBEWEAVER_LOOPGUARD=off -> guard silent — abort=0
++PASS  T24h text channel still fires after refactor (regression) — abort=1
++PASS  T24h text budget 2nd episode fires — abort=2
++PASS  T24h text 3rd episode -> log-only (budget 2/channel) — abort=2 log=true
++PASS  T24h tool channel not starved by text budget (per-channel) — abort=3
++PASS  T24i unknown trailing observation does not mask the run — abort=1
++PASS  T24j truncated commands never count as no-op — abort=0
++PASS  T24j unit: truncated flag breaks the run — null expected
++PASS  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=1
++PASS  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=1
++PASS  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=1
++PASS  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=1
++PASS  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=1
++PASS  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=1
++PASS  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=1
++PASS  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=1
++PASS  T24k 252-char inline run below the 256 context gate -> stays clean (review I3 pin) — abort=0
++PASS  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=1
++PASS  T24k 255-char last line below the 256 gate -> clean (review N5 exact pin) — abort=0
++PASS  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=1
++PASS  T24k runaway truncated mid-unit -> intervention (pin) — abort=1
++PASS  T24k repeated JSX line x3 stays clean (FP bar) — abort=0
++PASS  T24k 2x line repetition stays clean (below bar) — abort=0
++PASS  T24k short-unit inline run below x4-of-32 floor stays clean — abort=0
++PASS  T24k wall in turn m1 -> 1 intervention — abort=1
++PASS  T24k same-turn continuation never re-fires (no-thrash) — abort=1
++PASS  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=2
++PASS  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=2 budgetLog=true
++PASS  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=1
++PASS  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=2
++PASS  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=3
++PASS  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=1
++PASS  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=1
++PASS  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=1
++PASS  T24k dup setup: wall fires once — abort=1
++PASS  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=1
++PASS  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=1
++PASS  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=2
++PASS  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=1
++PASS  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=2
++PASS  T24l same-shape counter run x15 stays clean (LOOP_SHAPE_MIN boundary) — abort=0
++PASS  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=1
++PASS  T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar) — abort=0
++PASS  T24l page N of M x30 stays clean (M constant breaks strict +1) — abort=0
++PASS  T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN) — abort=0
++PASS  T24l 80KB non-degenerate turn output -> runaway intervention (P1 ceiling) — abort=1
++PASS  T24l runaway corrective prompt names the ceiling (distinct from repetition notice) — [loop-guard] RUNAWAY OUTPUT: turn output exceeded 65536 bytes without a verified stop condition (the
++PASS  T24l 45KB non-degenerate turn output stays clean (below 64KB ceiling) — abort=0
++PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
++PASS  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=1
++PASS  T24l setup: organic wall fires once in turn m1 — abort=1
++PASS  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=2
++PASS  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=2
++PASS  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=1
++PASS  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=2
++PASS  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=1
++PASS  T24l big doc + 128-char punct burst stays clean (review I4 — wall-size not tail-size bar) — abort=0
++PASS  T24l short punct separator x3 stays clean (below LOOP_PUNCT_WALL_MIN) — abort=0
++PASS  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=1
++PASS  T24m dual-path reasoning ingestion counts once (review C1) — 45KB stays clean — abort=0
++[vibeweaver-loopguard] warn: degenerate generation detected (repeat: Stop it. Stop it. Stop it. Stop it.) — interrupting and posting a corrective prompt (1/2/reasoning)
++PASS  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=1
++PASS  T29a pre-latch acceptance does NOT release (in-session teeth intact) — blocked
++PASS  T29b post-latch acceptance rewrite releases the latch in-session (journal: new-task) — released, journaled by ses_t29
++PASS  T30a same-sig idle final audit does not refresh a live latch's ts (TTL not starved) — ts preserved
++PASS  T30b same-sig idle final audit does not resurrect a released latch (treadmill dead) — release stayed durable
++PASS  T31 wave1 latch blocks the next wave's source write — blocked
++PASS  T31 wave2 new-task key opens the source-write path in-session — DOC->CODE unblocked without takeover
++PASS  T31 wave2 final audit re-latches on a CHANGED bad signature (teeth return) — re-latched on new signature
++PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
++PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
++PASS  T33a prior-render release line survives the state cap (union) — n=3
++PASS  T33b duplicate line is rendered once (dedupe) — n=3
++PASS  T33c union sorted by timestamp (oldest → newest) — 2026-10-09 2026-10-12 2026-10-13
++PASS  T33d non-release sections never leak into the journal — n=2
++PASS  T33f packet-quoted section header does not shadow the real section — n=3
++PASS  T33e integration: after a real release cycle the prior render's line is still in gate_audit.md — preserved once + state line present
++
++(no calibration dir — pass --calib <dir>)
++PASS  T25a Class DOC lite path accepted (B-group clean) — B-BAD=[]
++PASS  T25b filled Class field OK — OK — DOC
++PASS  T25c Class DOC + prose-only change set → C18 OK — OK
++PASS  T25d lite table WITHOUT Class DOC → B7 BAD — BAD
++PASS  T25e memory_gate: na WITHOUT Class DOC and WITHOUT reason → B10 BAD — BAD
++PASS  T25f template-unfilled Class field → B11 BAD — BAD — missing or template left unfilled (COV-13)
++PASS  T25g Class DOC + code write → C18 BAD (misreport) — BAD — delivered /x/src/sneaky.ts under a `Class: DOC` claim — misreported class (COV-13: escalate, never de-escalate)
++PASS  T25h1 misfiring token "Class: DOCS" → B11 BAD — BAD
++PASS  T25h2 misfiring token "Class: DOC/CONFIG" → B11 BAD — BAD
++PASS  T25h3 misfiring token "Class: DOC | CONFIG | CODE" → B11 BAD — BAD
++PASS  T25i Class DOC + untimed tests/conftest.py → C18 BAD — BAD
++PASS  T25j Class CONFIG + .toml write → C18 OK — OK
++PASS  T25k Class CONFIG + logic-source write → C18 BAD — BAD
++PASS  T25l gate Class DOC vs log `- class: CODE` → B11 BAD (mismatch) — BAD — class mismatch: gate line DOC vs log CODE — one class per task (COV-13)
++PASS  T25m unfilled template + intact na-prose → B11 BAD (no prose fallback) — BAD
++PASS  T25m2 na-prose mention is not a license → B10 BAD (reason-line required) — BAD
++PASS  T25n Class CODE + `memory_gate: na (no lesson …)` → B10 OK (documented form) — OK — na (stated reason line)
++PASS  T25o checklist-echo + bare HARD-GATE-1=na (Class CODE) → C14 UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
++PASS  T25p current block without class line ≠ old DOC block → B11 OK on Class CODE — OK — CODE
++PASS  T25q Class DOC + report.docx WITHOUT render evidence → C18 BAD (NO RENDER, NO DONE) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
++PASS  T25t fabricated page-image path (not on disk) → C18 BAD — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
++PASS  T25t2 probe_vision.png cited as render evidence → C18 BAD — BAD
++PASS  T25t3 prior-block citation only → C18 BAD (current block must bind) — BAD
++PASS  T25r per-asset render line + existing page image → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
++PASS  T25s toolchain-named `render: N/A` → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
++PASS  T25u bare `N/A (fine, checked)` ≠ reason → C18 BAD — BAD
++PASS  T25u2 placeholder `<missing toolchain>` copied literally → C18 BAD — BAD
++PASS  T25v Class CONFIG + unrendered report.docx → render-gate BAD (not misreport) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
++PASS  T25v2 Class CONFIG + rendered asset → C18 OK (escalation path not deadlocked) — OK
++PASS  T25y Class CODE wave shipping report.docx + bound render → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
++PASS  T25y2 Class CODE wave shipping UNrendered report.docx → render-gate BAD — BAD
++PASS  T25z two assets, one render line → C18 BAD (per-asset binding) — BAD — delivered /x/output/appendix.pdf without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
++PASS  T25w post-log .docx write + render evidence → C16 NOT code-ordering BAD — OK — Class DOC — no code writes expected
++PASS  T25x deleted-only .docx → render gate silent (not a delivery) — OK — change set within the class's file kinds
++PASS  T26a completion claim WITHOUT final-run line → B12 BAD — BAD
++PASS  T26b final-run line in current block → B12 OK — OK
++PASS  T26c final-run only in prior block → B12 BAD (current block must bind) — BAD
++PASS  T26d mid-phase without gate line → B12 silent (no mid-task interference) — absent
++PASS  T27a1 zh claim 上下文快耗尽 → hit — match=上下文快耗尽
++PASS  T27a2 zh claim 上下文已耗尽 → hit — match=上下文已耗尽
++PASS  T27a3 en claim running out of context → hit — match=running out of context
++PASS  T27a4 en claim window almost full → hit — match=context window is almost full
++PASS  T27a5 en claim hit the context limit → hit — match=hit the context limit
++PASS  T27b1 normal work narration → miss — null
++PASS  T27b2 'context' without exhaustion → miss — null
++PASS  T27b3 'out of context' idiom → miss — null
++PASS  T27b4 'full of' idiom → miss — null
++PASS  T27b5 meta-discussion multi-hit → miss (review F2) — null
++PASS  T27b6 quoted claim → miss (review F2) — null
++PASS  T27b7 mid-text single mention, no cessation, far from end → miss (review F2) — null
++PASS  T27a6 zh 满了 → hit — match=上下文满了
++PASS  T27a7 en % full + terminal → hit — match=context is 95% full
++PASS  T27b8 'wrap up the component' is work, not cessation → miss (review N1) — null
++PASS  T27b9 label-colon prefixed terminal mention → miss (review N2) — null
++PASS  T27c1 no trigger → ignore — action=ignore why=no-trigger
++PASS  T27c2 no active task → ignore — action=ignore why=no-active-task
++PASS  T27c3 paused_state whitelist → ignore — action=ignore why=whitelisted:paused-state
++PASS  T27c4 Class-E whitelist → ignore — action=ignore why=whitelisted:class-e
++PASS  T27c5 gate-marker whitelist → ignore — action=ignore why=whitelisted:gate-marker
++PASS  T27c6 user-stop whitelist → ignore — action=ignore why=whitelisted:user-stop
++PASS  T27c7 tail-question whitelist → ignore — action=ignore why=whitelisted:tail-question
++PASS  T27c8 clean trigger on v1 → prompt — action=prompt why=undefined
++PASS  T27c9 clean trigger on v2 (no telemetry) → debt, never prompt — action=debt why=v2-no-telemetry
++PASS  T27c10 truncation trigger → prompt — action=prompt why=undefined
++PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
++PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
++PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
++PASS  T27d4 prompt points at working_note for resume
++PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
++PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
++PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
++PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
++PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
++PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
++PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1791993936270,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
++PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
++PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-14T16:05:36.270Z stop-debt: euphemism "上下文耗尽" — budget-exh
++PASS  T27f user stop directive before claim → whitelisted, no prompt — prompts=0
++PASS  T27g finish:length + incomplete → corrective prompt (truncation ≠ complete) — prompts=1 [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn 
++PASS  T27h fill 15% quoted in corrective (input 1000 + cache.read 500 / 10000) — prompts=1 [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness telemetry, one turn stale) — an exhaustion
++PASS  T27i1 negated 'don't stop' is NOT a stop directive → prompt fires (review F6) — prompts=1
++PASS  T27i2 'cancel button' non-directive → prompt fires (review F6) — prompts=1
++PASS  T27i2b 'quit the dev server' process instruction → prompt fires (review N3) — prompts=1
++PASS  T27i3 explicit 'stop here please' → whitelisted, no prompt — prompts=0
++PASS  T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3) — prompts=0
++PASS  T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=1
++PASS  T27i6 VIBEWEAVER_STOPGUARD=off → fully silent (R1#10) — prompts=0
++PASS  T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8) — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 95% (harness telemetry, one turn stale) — near the limi
++
++=== SUMMARY ===
++fixture checks: 225, failures: 0, skipped: 1
++PASS  A1-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
++PASS  A2-no-cap -> BAD=[A2,B12]
++PASS  A3-missing-png -> BAD=[A3,B12,C3]
++PASS  B1-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
++PASS  B2-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
++PASS  B3-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
++PASS  B4-marker-removed -> BAD=[B4,B12]
++PASS  B5-marker-removed -> BAD=[B5,B12]
++PASS  B6-marker-removed -> BAD=[B6,B12]
++PASS  B7-marker-removed -> BAD=[B7,B12]
++PASS  B8-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
++PASS  B9-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
++PASS  B10-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
++PASS  B11-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
++PASS  B7-lite-table-unlicensed -> BAD=[B7,B12,C6]
++PASS  B10-memory-na-unlicensed -> BAD=[B7,B10,B12]
++PASS  B11-template-unfilled -> BAD=[B11,B12]
++PASS  C18-doc-class-code-write -> BAD=[B12,C18]
++PASS  lite-doc-clean -> BAD=[] assert_artifacts(class DOC)=exit 0
++PASS  config-memory-na-reasoned -> exit 0 with reason, exit 1 without
++PASS  exec-check-row+doc-lesson -> noExec=FAIL withExec=PASS memMissing=FAIL
++PASS  C1-loop-yes-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
++PASS  C2-iters-overclaim -> BAD=[B12,C2,C5,C13]
++PASS  C3-media-overclaim -> BAD=[B12,C3]
++PASS  C4-e2e-no-trace -> BAD=[B12,C4]
++PASS  C5-tdd-no-fail -> BAD=[B12,C5,C13]
++PASS  C7-na-no-reason -> BAD=[B12,C7]
++PASS  C8-raw-command -> BAD=[C8,B12]
++PASS  C13-no-baseline -> BAD=[B12,C2,C5,C13]
++PASS  C14-bad-hard1 -> BAD=[B12,C14]
++PASS  C14-na-no-reason-uncertain -> C14=UNCERTAIN
++PASS  C15-na-no-reason-uncertain -> C15=UNCERTAIN
++PASS  C14-na-licensed-by-class -> OK
++PASS  C18-doc-tests-hidden-write -> BAD=[B12,C18]
++PASS  C18-doc-asset-no-render -> BAD=[B12,C18]
++PASS  C18-doc-asset-rendered-or-flagged -> OK/OK, bare=BAD(render-branch)
++PASS  C18-config-logic-write -> BAD=[B12,C18]
++PASS  B11-class-mismatch -> BAD=[B11,B12,C18]
++PASS  C15-bad-hard2 -> BAD=[B12,C15]
++PASS  C16-code-after-log -> BAD=[B12,C16]
++PASS  C6-commit-after -> BAD=[B12,C6]
++
++=== MUTATION SWEEP: 41 passed, 0 failed ===
++PASS  A1-gate: exactly one default export — exports=[default]
++PASS  A2-gate: default = {id:string, server:fn, setup:fn} — id=vibeweaver-gate
++PASS  A1-audit: exactly one default export — exports=[default]
++PASS  A2-audit: default = {id:string, server:fn, setup:fn} — id=vibeweaver-audit
++PASS  B1-gate: v1 loader (readV1Plugin detect + resolvePluginId) accepts module — via=detect hooks=1
++PASS  B1-audit: v1 loader accepts module — via=detect hooks=1
++PASS  B2-gate: v2 PluginModule schema decodes default export — kind=promise
++PASS  B2-audit: v2 PluginModule schema decodes default export — kind=promise
++PASS  B3-gate: single registration under v1 (no double fire) — hooks=1
++PASS  B3-audit: single registration under v1 (no double fire) — hooks=1
++FAIL  C1-gate-v1: RED project write is GATE-BLOCKED (throws) — no throw
++PASS  C2-gate-v1: tests/ evidence path is exempt — clean
++PASS  C3-gate-v1: GREEN project passes + stall observation appended after 3 same-file ops — ok
++[GATE-WARNING (vibeweaver-stall)] STALL observed (machine
++PASS  C4-gate-v1: VIBEWEAVER_GATE=off disables the gate — clean
++FAIL  C5-gate-v1: trigger-matched path surfaces vibeweaver-cue note — ok
++PASS  C5b-gate-v1: non-matching path gets no cue note — ok
++PASS  C5c-gate-v1: editing memory/ itself never self-cues — ok
++FAIL  C5d-gate-v1: inline-list triggers form also fires — ok
++FAIL  C5e-gate-v1: RED gate block message still carries the cue note — not blocked
++FAIL  C5f-gate-v1: tests/-path write still surfaces the cue — ok
++PASS  C5g-gate-v1: >2 `**` groups rejected (no cue, no wedge) — elapsed=0ms
++FAIL  C5h-gate-v1: scalar + zero-indent + trailing-comment trigger forms all fire —  |  | 
++FAIL  C5i-gate-v1: CRLF+BOM topic file still cues — ok
++FAIL  C5j-gate-v1: unquoted inline-list triggers also fire — ok
++node:fs:620
++    return binding.readFileUtf8(path, stringToFlags(options.flag));
++                   ^
++
++Error: ENOENT: no such file or directory, open '/tmp/vw-compat-test/gate-cue-yaml-v1/.vibeweaver/cue-stats.json'
++    at readFileSync (node:fs:620:20)
++    at file:///Users/logan/Documents/DEV/SKILLS/vibeweaver/tests/plugin_compat_test.mjs:430:28 {
++  errno: -2,
++  code: 'ENOENT',
++  syscall: 'open',
++  path: '/tmp/vw-compat-test/gate-cue-yaml-v1/.vibeweaver/cue-stats.json'
++}
 +
-+  process.env.VIBEWEAVER_AUDIT = "off"
-+  const root3 = auditLatchedProject("audit-red-off-v2", "s-red")
-+  const o3 = makeV2Ctx(root3)
-+  await auditV2def.value.setup(o3.ctx)
-+  let blockedOff = null
-+  try {
-+    await o3.toolHooks.before[0]({ tool: "write", sessionID: "s-red", agent: "a", messageID: "m1", id: "c9", input: { filePath: path.join(root3, "src", "a.js") } })
-+  } catch (e) {
-+    blockedOff = e
-+  }
-+  delete process.env.VIBEWEAVER_AUDIT
-+  rec("F5-audit-v2: VIBEWEAVER_AUDIT=off disables the latch block", !blockedOff, blockedOff ? "still blocked" : "clean")
-+  if (typeof cleanup === "function") await cleanup()
++Node.js v26.10.0
+diff --git a/tests/compat-after-itr-20261014.log b/tests/compat-after-itr-20261014.log
+new file mode 100644
+index 0000000..ea40d24
+--- /dev/null
++++ b/tests/compat-after-itr-20261014.log
+@@ -0,0 +1,38 @@
++PASS  A1-gate: exactly one default export — exports=[default]
++PASS  A2-gate: default = {id:string, server:fn, setup:fn} — id=vibeweaver-gate
++PASS  A1-audit: exactly one default export — exports=[default]
++PASS  A2-audit: default = {id:string, server:fn, setup:fn} — id=vibeweaver-audit
++PASS  B1-gate: v1 loader (readV1Plugin detect + resolvePluginId) accepts module — via=detect hooks=1
++PASS  B1-audit: v1 loader accepts module — via=detect hooks=1
++PASS  B2-gate: v2 PluginModule schema decodes default export — kind=promise
++PASS  B2-audit: v2 PluginModule schema decodes default export — kind=promise
++PASS  B3-gate: single registration under v1 (no double fire) — hooks=1
++PASS  B3-audit: single registration under v1 (no double fire) — hooks=1
++FAIL  C1-gate-v1: RED project write is GATE-BLOCKED (throws) — no throw
++PASS  C2-gate-v1: tests/ evidence path is exempt — clean
++FAIL  C3-gate-v1: GREEN project passes + stall observation appended after 3 same-file ops — ok
++PASS  C4-gate-v1: VIBEWEAVER_GATE=off disables the gate — clean
++FAIL  C5-gate-v1: trigger-matched path surfaces vibeweaver-cue note — ok
++PASS  C5b-gate-v1: non-matching path gets no cue note — ok
++PASS  C5c-gate-v1: editing memory/ itself never self-cues — ok
++FAIL  C5d-gate-v1: inline-list triggers form also fires — ok
++FAIL  C5e-gate-v1: RED gate block message still carries the cue note — not blocked
++FAIL  C5f-gate-v1: tests/-path write still surfaces the cue — ok
++PASS  C5g-gate-v1: >2 `**` groups rejected (no cue, no wedge) — elapsed=0ms
++FAIL  C5h-gate-v1: scalar + zero-indent + trailing-comment trigger forms all fire —  |  | 
++FAIL  C5i-gate-v1: CRLF+BOM topic file still cues — ok
++FAIL  C5j-gate-v1: unquoted inline-list triggers also fire — ok
++node:fs:620
++    return binding.readFileUtf8(path, stringToFlags(options.flag));
++                   ^
++
++Error: ENOENT: no such file or directory, open '/tmp/vw-compat-test/gate-cue-yaml-v1/.vibeweaver/cue-stats.json'
++    at readFileSync (node:fs:620:20)
++    at file:///Users/logan/Documents/DEV/SKILLS/vibeweaver/tests/plugin_compat_test.mjs:430:28 {
++  errno: -2,
++  code: 'ENOENT',
++  syscall: 'open',
++  path: '/tmp/vw-compat-test/gate-cue-yaml-v1/.vibeweaver/cue-stats.json'
 +}
 +
-+console.log(`\n=== COMPAT HARNESS: ${count - failures}/${count} passed, ${failures} failed ===`)
-+process.exit(failures ? 1 : 0)
++Node.js v26.10.0
+diff --git a/tests/decisions.md b/tests/decisions.md
+index 44debde..a45b5c8 100644
+--- a/tests/decisions.md
++++ b/tests/decisions.md
+@@ -180,10 +180,24 @@ options: (a) 协议禁止（读 expected/暴力枚举=违规）+ 如实标注非
+ chosen: (a)
+ why: 这是模型对自身的**行为探针**（与 token 探针同语义：随机 token 防记忆、明文禁令防自查）；对抗者不买账的场景本就不承诺防护，token 探针同样可被读 expected 绕过。(b) 只是把 20 次提到数百次——有限域都可枚举，防不住诚意绕过的 agent；(c) 失败模式更脆（位置类报告难校验）。
+ revisit-if: 出现真实"探针洗绿"案例（记录到 memory/ 的反面模式）→ 再评估 (c) 或引入 attempt 计数
+ 
+ ## D-ctxa-1 | 2026-10-14 | ZERO
+ trigger: I1 — 「硬上下文压缩机制」指代与「先评估，不修改」边界：评估完停手，还是评估后直接实施改进
+ options: (a) 保守：评估对象=压缩边界机制全链（gate 插件 wave21/24 投递 + §3.3/§A7.15 工件链 + opencode 压缩触发），交付=只读报告+证据；实施另开 CODE 波 (b) 宽解：评估后直接实施压缩改造
+ chosen: (a)
+ why: 用户明文「先评估，不修改」；改进属行为语义改动（替换压缩 prompt / 改写摘要文本），须独立 CODE 波 + COV-9 自身基线 + hook 顺序探针 + 真机压缩 A/B（报告 §5.2 已给推荐序）
+ revisit-if: 用户认可报告并要求实施（如「按建议做/开始改」）→ 新任务按 CODE/C2 路由（含自身基线）
++
++## D-itr-1 | 2026-10-14 | ZERO + D-5 边界裁定（identical-tool-run 检测器）
++trigger: 会话实报 ~450 次相同 `weave-connector_ssh_shell_open [profile=newsrv, name=p01c, record=true]` 连发未被任何探针/hook 拦截；§2 Step 0.2 需 ≥2 方案
++options: (a) tool 通道尾随同参连发检测器（指纹 (tool, canonical deep key-sort args)，distinct pid 计数，≥4 → 复用 maybeGuardCheck 软干预）(b) turn 级同工具调用次数天花板（deer-flow 频率层）(c) 宿主侧 pre-execute 硬 block（grain storm.rs 形态）
++chosen: (a)
++why: deepseek-harness repeat-tool-reminder 的 chain key 即 (tool, canonical args)，advisory-only 是业界同型先例；(b) 会误伤合法批量 read/audit（阈值只能放极高，收益存疑）——记残留不入本波；(c) 阻断合法轮询且需扩 gate 插件覆盖面，违反误报偏置。**D-5 边界澄清：D-5 拒绝的是「折叠相同观测进 noop-bash 计数」，本检测器只数 distinct part id（重观测 pid 去重、永不折叠），与 D-5 正交**——deepseek `echo "direct"` ×6 类事故（相同调用连发）本就是 incident 类，身份重复检测正是其补集
++revisit-if: 实报变参高频循环（同一工具大量不同参数）漏检 → 评估第二层（turn 级工具频率天花板）；或合法轮询实受 nudge 干扰 → 抬 IDENTICAL_RUN_MIN / 加 exclude 配置
++
++## D-itr-2 | 2026-10-14 | COV-9 基线既存失败按范围隔离
++trigger: `bash script/linux/project_build.sh` 基线：audit_selftest 225/0 + mutation_sweep 41/0 全绿，但 plugin_compat_test.mjs 有 9 项 gate-v1 既存失败（C1/C3/C5/C5d/C5e/C5f/C5h/C5i/C5j）+ C5k 处 cue-stats.json ENOENT 确定性崩溃（阻断 E-audit 段）
++options: (a) 顺手修 gate 插件/fixture (b) 按范围隔离 ADR 继续 (c) 停等用户
++chosen: (b)
++why: clean HEAD 261964b 复现，全部位于 vibeweaver-gate.js/plugin_compat 的 gate-v1 面，与本波触碰面（audit-core/audit.js/audit_selftest/docs）零交集；D-lg-1/D-mimo-3 同类先例；结束时以 fail-set 相等性证零回归（已证：9 项逐条相等）
++revisit-if: 本波最终树 fail-set 扩大或 gate-v1 簇需要清偿时 → 独立 gate 修复波（C5k crash 是该波首刀）
 diff --git a/tests/verification_log.md b/tests/verification_log.md
-index e1a040c..d4459a9 100644
+index 669bf35..8679822 100644
 --- a/tests/verification_log.md
 +++ b/tests/verification_log.md
-@@ -126,10 +126,17 @@ FAIL  S9 JSON-form + sk-proj/sk-ant/github_pat → exit 1 — assert_artifacts.p
- - iter 4 PASS: wave7 A/B complete (forced injection; D-2 scope = SKILL text non-inferiority) — ds 16 tasks: before 13/16 → after 16/16 (Δ+3, discordant +3/−0, McNemar p=0.25; before is a low draw vs wave6's same-size 15/16 → no regression, directionally positive; after arm writes +65% / steps +18% = more verification activity); qwen3.6-35B 8-task subset: before 4/8 → after 3/8 (Δ−1, one flip each way, within noise; criterion `after ≥ before − 1` met); zero timeouts both arms (evidence: tests/w7-run-{ds,qwen}.log, graded/*__w7*{before,after}_forced.json)
- - iter 5 PASS: environment incident + fix — the w7 A/B's SWE-bench tasks polluted the user-site Python with editable installs pointing into eval workdirs (a stale `__editable__.pytest-*.pth.bak-9359` had disabled pytest; a flask editable `.pth` was created today 11:51). `tests/test_vw_check.py` therefore failed 4/5 for a missing pytest — an environment defect, not a code regression. Fixed: `pip install --user 'pytest<8'` (7.4.4) + the four eval-created editable files renamed to `.removed-by-vibeweaver` (reversible); test re-run 5/5; the test now reports a missing pytest as ENVIRONMENT (exit 2) instead of a code failure. Caveat recorded: future SWE-bench flask/pytest grading relied on those editable installs — the harness needs per-run venvs (follow-up). (evidence: tests/vw-w7-vwcheck-tests.log, this entry)
- - iter 6 FAIL: checker missed nested test_*.py (C1; reproduced by the A4.9 reviewer and in the RED fixture — a project with only `tests/test_api.py` printed NO TESTS FOUND) | diagnosis: non-recursive glob patterns in vw_check.py | changed: APPENDIX §A11 + vibeweaver-mini/scripts/vw_check.py
- - iter 7 PASS: C1 regression completed the revert-and-fail cycle — old checker fails the nested fixture (exit 1), new checker passes (exit 0); `tests/test_vw_check.py` 5/5 (evidence: tests/vw-w7-vwcheck-red.log, tests/vw-w7-vwcheck-tests.log)
- 
- ## Task: wave7 附带 — README（readme-weaver）+ dsh 移植 + mini 开源同步 | 2026-09-14
- - COV-9 skipped — documentation/distribution-only change (no runtime to baseline-test); repo checks run fresh instead: verify_skill 9 checks OK + unittest discover 18/18
- - iter 1 PASS: readme-weaver pass — EN 47→73（结构 15→25、语言 2→18）、ZH 59.3→81.5（结构 15→25、语言 14.3→26.5）；事实更新（mini 不再是 5KB 单文件、APPENDIX §A11、SKILL 682 行/41.8KB、wave6/7 评测数据、oracle 诚实边界）；新增 Usage/Testing/Contributing 章节；命令核对为 repo 真实路径（verify_skill.py / unittest discover / vibeweaver/scripts/*.mjs）；双语结构对齐（evidence: /tmp/rl_repo_en.json、/tmp/rl_repo_zh.json 基线与终版 lint 输出）
- - iter 2 PASS: dsh wave7 移植 — 契约卡 COV-1 追加受信 oracle 条款（src/lib.js + lib/lib.js 同步），README 中英移植说明；unit 35/35；commit 5ded642 已推送（evidence: dsh unit 输出、push ref cac7aa0..5ded642）
- - iter 3 PASS: mini 开源副本同步 + repo 测试设施 — 4 文件（SKILL.md/README_zh/README_en/scripts/vw_check.py）与 repo 逐字节一致；repo 新增 `tests/test_vw_check.py`（unittest 5/5，CI 加 pytest 步骤）；repo push 684f135（evidence: cmp 输出、unittest OK、push ref）
-+
-+## Task: wave8 — opencode v2.0 插件兼容（v1+v2 双兼容） | 2026-09-24
-+- probe: model-native PASS (tests/probe_vision.png) — Verifier: model-native [image]
-+- Baseline verified GREEN — commit 394f86a (`backup: before changes`); `bash script/linux/start.sh` exit 0 → audit_selftest 36 fixtures/0 failures + mutation_sweep 27/27 (evidence: tests/w8-baseline-start.log)
-+- iter 1 FAIL: criteria #1/#6 (v2 module surface + schema decode) | diagnosis: both plugins export only a named v1 factory function; the v2 PluginModule schema requires a default export {id, setup} — the breaking change reproduced locally | changed: tests/plugin_compat_test.mjs (RED harness, 10/17 — evidence: tests/w8-compat-red.log)
-+- iter 2 PASS: dual-compat plugins implemented — both files now default-export {id, server, setup}; v1 readV1Plugin detect path + v2 PluginModule schema path both honored; shared gate/audit logic with v1↔v2 adapters; audit machine + v2 observation adapters (session.text.delta / tool hooks / session.status idle); harness audit-factory per-fixture fix. Compat 29/29, selftest 36/0/1, sweep 27/27 (evidence: tests/w8-compat-iter1.log, tests/w8-iter1-start.log)
-+- iter 3 PASS: real-binary smokes + propagation — v1.18.32 E2E: model write into RED project hit GATE-BLOCKED via the v1 server path (evidence: tests/w8-smoke-v1-gated.log); v2.0.16 binary (isolated HOME) auto-discovered and loaded both plugins with zero load/schema errors and full context (evidence: tests/w8-smoke-v2-list.log); hybrid-bridge partial-ctx guard message verified in v1 smoke (tests/w8-smoke-v1.log); payload propagated via install.sh with diff -q byte-identity (tests/w8-install.log); README/CHANGELOG updated. v2 model-driven E2E environmentally blocked, boundary recorded in D-8.4
+@@ -676,10 +676,47 @@ GREEN3 evidence: 修复树 `node scripts/audit_selftest.mjs` → T24l 21/21 + T2
+ - audit-evidence: gate 插件压缩边界钩子与 token 账（ctxa-e1: compactStateBundle@435 · compacting@656/context.push@662 · system.transform@668/push@676 · output.prompt=0 hits；gate sha256 ae06da96…）
+ - audit-evidence: opencode 1.18.35 二进制 hook 面（ctxa-e2: text-end 无 summary 守卫地把 experimental.text.complete 返回 .text 持久化；compacting×2 · autocontinue×2）
+ - audit-evidence: 插件/SDK 能力面（ctxa-e3: Hooks.tool?: ToolDefinition 注册口 @178；SDK session.messages "List messages for a session" @168）
+ - audit-evidence: 会话持久层实测（ctxa-e4: opencode.db 含 message/part 表（session_id + JSON data）；event 表 %compact% 计数 = 0）
+ - audit-evidence: 既有波交叉引用（ctxa-e5: w4 报告 P1「压缩摘要模板定制」点名未实施 · CHANGELOG wave21 三处投递 · w5 13 压风暴指标全为保留/投递 · 成本分化 B 9 压 vs C 5 压）
+ - audit-evidence: 只读边界（ctxa-e6: 非散文路径 diff 为空；tests/gate_audit.md 为任务前既存脏文件，非本波写入）
+ - audit-crosscheck: fresh-context 只读复核 F1–F5（scope: 5 项）——逐项重跑 PoC 后 5/5 与本文观察一致（task ses_ec5dc102fffeXryMSRW7uUz4SG；tests/ctxa-verify.md）
+ - docs-drift: none (评估仅新增报告与过程工件；README/CHANGELOG 所述机制未被本波改变)
+ - memory: project_context_compression_pi_vcc_eval.md 新增 + MEMORY.md 索引行
+ - final-run: --final (--class DOC --existing) — pass=44/fail=0
++
++# Verification Log — 2026-10-14 loop-guard identical-tool-run wave
++
++- class: CODE — change set contains logic-bearing .js (detector + tool-channel wiring, control flow/state) per §V11.2 first-match
++- Mode: AUTO · Lane: L · Verifier: direct read (non-web) · probe: n/a (Class CODE non-web runtime = node harness evidence)
++- COV-9: `git add -A && git commit -m "backup: before changes"` → 261964b; `bash script/linux/project_build.sh` (existing runner) → audit_selftest fixture checks 225, failures 0 · mutation_sweep 41/0 — GREEN; `node tests/plugin_compat_test.mjs` PRE-EXISTING failures: gate-v1 C1/C3/C5/C5d/C5e/C5f/C5h/C5i/C5j + deterministic crash at C5k (`cue-stats.json` ENOENT, plugin_compat_test.mjs:430) which blocks the E-audit section — reproduced on clean HEAD 261964b, zero intersection with this wave's touch surface (audit-core/audit.js/audit_selftest/docs; vibeweaver-gate.js untouched) → quarantine by scope (AUTO), fail-set equality required at close.
++- Baseline has 9 pre-existing failures → reported + logged to tests/baseline-itr-20261014.log + tests/baseline-compat-itr-20261014.log; proceed quarantined by scope (AUTO ADR D-itr-2)
++- iter 1 FAIL (TDD RED): T32 23/23 new checks fail for the watched reason (`detector missing (RED)` / `abort=0 prompts=0`), pre-existing 225 checks stay green | diagnosis: the tool channel runs only `noopBashFinding` (breaks at `t.tool !== "bash"`), so a run of same-(tool,args) MCP calls yields no finding, no intervention, and COV-7 counters never advance | changed: scripts/audit_selftest.mjs (T32 block)
++PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
++PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
++FAIL  T32a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding — detector missing (RED)
++FAIL  T32a pattern names tool + count + args preview — detector missing (RED)
++FAIL  T32a 3 identical calls -> no finding (threshold 4) — detector missing (RED)
++FAIL  T32b different tool interleaved -> no finding — detector missing (RED)
++FAIL  T32b different args breaks the run -> no finding — detector missing (RED)
++FAIL  T32c same pid re-observed 4x -> no finding (dedup) — detector missing (RED)
++FAIL  T32c 2 distinct calls + re-observations -> no finding — detector missing (RED)
++FAIL  T32d unknown-args entry cannot mask the run (skipped, 4 counted) — detector missing (RED)
++FAIL  T32d unknown-args entries can never start a run — detector missing (RED)
++FAIL  T32e truncated observations break the run — detector missing (RED)
++FAIL  T32f toolIdentity canonicalizes key order (deep key-sort) — idA=missing idB=missing
++FAIL  T32f mixed key-order args are ONE identity -> finding — detector missing (RED)
++FAIL  T32g legacy {tool,name} fallback x4 -> finding — detector missing (RED)
++FAIL  T32g bash {command} fallback x4 real command -> finding (noop-bash stays silent) — detector missing (RED)
++FAIL  T32h minRun=2 fires on 2 identical calls — detector missing (RED)
++FAIL  T32h default threshold constant >= 4 (polling FP bar) — detector missing (RED)
++FAIL  T32i 4 identical MCP calls through adapter -> exactly one intervention — abort=0 prompts=0
++FAIL  T32i corrective text names the loop kind + demands varied args/diagnosis or progress
++FAIL  T32i corrective text carries the legal exits (vary · next step · completion-if-all-pass)
++FAIL  T32i continued identical calls -> no thrash (still 1 intervention) — abort=0
++FAIL  T32i status-only re-obs + real call leave budget/latch state sane — abort=0
++FAIL  T32j episode 2 -> 2nd intervention (budget 2) — abort=0
++FAIL  T32j episode 3 beyond budget -> log-only, no abort — abort=0 budgetLog=false
++PASS  T32k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
++(RED evidence excerpt — full run above, 23 new FAILs named 'detector missing (RED)'/'abort=0')
++- iter 2 PASS: GREEN — `identicalToolRunFinding`/`toolIdentity`/`canonicalJson` in scripts/vibeweaver-audit-core.js (trailing distinct-pid run · canonical deep key-sort identity · unknown-skip · truncated-break) + recorder args capture in both observation paths + tool-channel wiring `noopBashFinding || identicalToolRunFinding` (config `loopGuardIdenticalRunMin`) + `identical-tool-run` branch in loopRecoveryText; audit_selftest 249/0 (24 new T32 checks GREEN incl. the F7-style stall-declaration contract), mutation_sweep 41/0, plugin_compat fail-set EQUAL to baseline (9 gate-v1 pre-existing, no growth) | diagnosis: n/a | changed: scripts/vibeweaver-audit-core.js, vibeweaver-audit.js, scripts/audit_selftest.mjs
++- iter 3 PASS: red lines + delivery sync — TESTING_PROTOCOLS §A4.1 "Repetition ≠ progress (binding)" + §A4.10 `identical-tool-run` stall signal (interrupt = stall declaration) · SKILL.md state-transition sentence names both loop-guard findings (48994B < 49000 cap) · decisions D-itr-1 (D-5 boundary: distinct-pid counting, no collapsing) + D-itr-2 (COV-9 quarantine) · memory fix_loopguard_identical_tool_run.md + MEMORY.md index; delivery copies synced + cmp clean: vibeweaver-audit.js (plugins + skills install) · vibeweaver-audit-core.js (skills install) · SKILL.md/TESTING_PROTOCOLS.md (skills install) | diagnosis: n/a | changed: TESTING_PROTOCOLS.md, SKILL.md, tests/decisions.md, memory/*, system install copies
+diff --git a/tests/working_note.md b/tests/working_note.md
+new file mode 100644
+index 0000000..33a402c
+--- /dev/null
++++ b/tests/working_note.md
+@@ -0,0 +1,9 @@
++# working note — loop-guard identical-tool-run (2026-10-14)
++
++- Mode: AUTO · Lane: L · Class: CODE · Verifier: direct read (non-web)
++- Goal: close tool-channel blind spot — same (tool, args) repeated N times (MCP included), 450× ssh_shell_open incident class. Detector `identicalToolRunFinding` in audit-core + tool-channel wiring in vibeweaver-audit.js + red-line sync (TESTING_PROTOCOLS §A4.10 · SKILL.md · decisions.md · memory).
++- Design: trailing consecutive run, fingerprint = tool + canonical deep key-sort JSON args (deepseek repeat-tool-reminder chain key). Distinct pid = distinct call (D-5 safe — no collapsing). Threshold IDENTICAL_RUN_MIN=4 (=NOOP_RUN_MIN), config override `loopGuardIdenticalRunMin`. Unknown-args skip (R1#4 shape), truncated breaks (F10 shape).
++- Baseline: backup commit 261964b. audit_selftest 225/0 · mutation_sweep 41/0 GREEN. plugin_compat_test pre-existing gate-v1 failures (C1/C3/C5*/C5k ENOENT crash) — quarantined by scope (ADR D-itr-2), fail-set must stay equal; E-audit section is blocked by that crash at baseline too.
++- Plan: docs/PLAN_loopguard_identical_run.md (Tasks 1-5, Consistency Hub).
++- State: RED phase (Task 1 T30 unit checks) — in progress.
++- Cap/stall: 0/0. Next: write T30a-T30k into audit_selftest.mjs, run, watch RED.
 diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
-index 7055606..06843ea 100644
+index 74eb5c7..d54039b 100644
 --- a/vibeweaver-audit.js
 +++ b/vibeweaver-audit.js
-@@ -1,40 +1,56 @@
- import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs"
- import path from "node:path"
- import os from "node:os"
- import { fileURLToPath, pathToFileURL } from "node:url"
- 
- // vibeweaver-audit — Tier-0/1/2 session auditor for the vibeweaver skill.
- //
--// Tier 0 (passive): observes assistant text parts + tool calls via the
--//   generic `event` hook (message.part.updated events carry
--//   {type, properties:{sessionID, part}}). No model cooperation needed.
-+// Tier 0 (passive): observes assistant text parts + tool calls. Under
-+//   opencode v1 this uses the generic `event` hook (message.part.updated
-+//   events carry {type, properties:{sessionID, part}}); under opencode v2
-+//   it uses ctx.event.subscribe() (session.text.delta /
-+//   session.message.content.updated / session.skill.activated events) plus
-+//   ctx.tool.hook() for tool observations. No model cooperation needed.
- // Tier 1 (mechanical, OK/BAD/UNCERTAIN): artifact checks, narration
- //   markers, and claim<->artifact cross-checks of the [Verification Gate]
- //   line (pure logic in scripts/vibeweaver-audit-core.js). A BAD final audit
- //   latches RED at the project root and blocks the latching session's next
- //   non-test write until it self-corrects (fix evidence + corrected gate
- //   line, re-checked at every session idle).
- //   The latch is SESSION-SCOPED: a truncated/aborted session must not be
- //   able to hold the next task hostage, so the latch auto-releases on the
- //   first write/idle of a DIFFERENT session, or after redTtlHours (default
- //   24, audit.json), or immediately for legacy boolean state. Every release
- //   is recorded in state (bounded) + app log + a "## Stale RED releases"
- //   section of tests/gate_audit.md — never silently dropped.
- //   Any test/tests directory in the project (tests/, dev/tests/, src/test/…)
- //   stays writable while RED so the evidence-fix path never deadlocks.
- // Tier 2 (escalation): UNCERTAIN / sampling / high-risk -> escalate=true in
- //   tests/gate_audit.md; skill protocol then requires a fresh-brain review.
- //
--// IMPORTANT (opencode plugin contract): this module exports EXACTLY ONE
--// value — the plugin factory. The legacy loader iterates every export and
--// throws on non-function values, which silently disables the whole plugin.
-+// OPENCODE DUAL-COMPAT CONTRACT (v1 + v2):
-+// This module default-exports ONE object { id, server, setup }.
-+//   - opencode v1 (>= 1.18.29): the loader's readV1Plugin detects the
-+//     default object and calls server(input, options) -> the v1 hooks map
-+//     ("tool.execute.before" / "event"). Older v1 releases fall back to
-+//     iterating exports and also accept an object with a function `server`
-+//     property — one export means one registration either way.
-+//   - opencode v2 (>= 2.0.0): the loader's PluginModule schema decodes ONLY
-+//     the default export against { id, setup } (excess keys like `server`
-+//     are tolerated) and calls setup(ctx); hooks are registered via
-+//     ctx.tool.hook(...) and events via ctx.event.subscribe().
-+// Both adapters drive the SAME audit machine (createAuditMachine), so latch
-+// state (.vibeweaver/audit-state.json) and behavior are identical across
-+// versions. Keep exactly this one export: any extra non-function export
-+// breaks the legacy v1 iterator, any extra plugin-function export risks
-+// double registration.
- //
- // Only sessions that loaded the vibeweaver skill are audited.
- // Disable: VIBEWEAVER_AUDIT=off. Core path override: VIBEWEAVER_AUDIT_CORE.
- 
- const STATE_DIR = ".vibeweaver"
- const STATE_FILE = "audit-state.json"
- const AUDIT_FILE = "gate_audit.md"
- const TEXT_CAP_HEAD = 20_000
- const TEXT_CAP_TAIL = 150_000
- const TOOL_CAP = 400
-@@ -116,32 +132,45 @@ async function loadCore() {
-     if (!existsSync(c)) continue
-     try {
-       return await import(pathToFileURL(c).href)
-     } catch (err) {
-       // fall through to next candidate
+@@ -373,20 +373,23 @@ function loopFinding(text) {
+       if (n >= LOOP_SHAPE_MIN) return { kind: "repeat", pattern: sLast.slice(0, 80) + ` ×${n} (counter run)` }
      }
    }
    return null
  }
  
--// ---------- plugin ----------
--
--export const VibeweaverAudit = async ({ client, directory }) => {
--  const core = await loadCore()
--  if (!core) {
--    // fail-safe: never crash opencode; the audit just stays silent
--    console.error("[vibeweaver-audit] core module not found — audit disabled (set VIBEWEAVER_AUDIT_CORE)")
--    return {}
-+// Host logging: v1 offers client.app.log({ body }); v2's ctx.app is
-+// {name, version, channel} (no log API) — fall back to stderr. Never
-+// throws: logging must never crash the auditor.
-+async function logToHost(appLike, entry) {
-+  try {
-+    if (appLike && typeof appLike.log === "function") {
-+      await appLike.log({ body: entry })
-+      return
-+    }
-+  } catch {
-+    /* fall through to stderr */
+ function loopRecoveryText(finding) {
+   if (finding && finding.kind === "noop-bash") {
+     return `[loop-guard] Your last tool calls degenerated into no-op echo/printf narration (${finding.pattern}) — echoing intent is NOT a tool call. STOP the echo loop. Do exactly ONE of: (1) emit the REAL tool call you kept announcing (e.g. Read/Edit — whatever your narration named) as an actual tool invocation — no echo markers, no narration; or (2) only if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table). BEFORE any completion output, append \`- stall: noop-bash echo narration — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by echoing again).`
    }
-+  try {
-+    console.error(`[${entry.service}] ${entry.level}: ${entry.message}`)
-+  } catch {
-+    /* never crash */
++  if (finding && finding.kind === "identical-tool-run") {
++    return `[loop-guard] Your last tool calls degenerated into an identical-call loop (${finding.pattern}) — re-issuing the SAME tool call with the SAME arguments is not progress. STOP the repeats. Do exactly ONE of: (1) inspect the last result and re-issue the call with CHANGED arguments or a different tool, carrying a one-line diagnosis of why the previous attempt did not advance the task; or (2) if the repetition is legitimate polling, vary the polling arguments (cursor/timeout) or use an await/read form instead of re-issuing an identical call; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table). BEFORE any completion output, append \`- stall: identical-tool-run — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by repeating the same call).`
 +  }
-+}
-+
-+// ---------- audit machine (shared by the v1 + v2 adapters) ----------
-+
-+function createAuditMachine({ directory, core, log }) {
-   const { auditProject, buildReport } = core
- 
--let state = { sessions: {}, roots: {} }
-+  let state = { sessions: {}, roots: {} }
-   const statePath = path.join(directory, STATE_DIR, STATE_FILE)
-   try {
-     const raw = safeRead(statePath)
-     if (raw) state = JSON.parse(raw)
-     if (!state || typeof state.sessions !== "object") state = { sessions: {}, roots: {} }
-   } catch {
-     state = { sessions: {}, roots: {} }
-   }
- 
-   const flush = () => {
-@@ -211,32 +240,26 @@ let state = { sessions: {}, roots: {} }
-           : age > ttlHours * 3_600_000
-             ? "ttl-expiry"
-             : null
-       if (!reason) return null
-       const rec = { ts: Date.now(), from: latch.sessionID || "unknown", bad: latch.bad, reason, via, by: cur || via }
-       entry.red = null
-       if (!Array.isArray(entry.redReleases)) entry.redReleases = []
-       entry.redReleases.push(rec)
-       if (entry.redReleases.length > RELEASES_CAP) entry.redReleases = entry.redReleases.slice(-RELEASES_CAP)
-       flush()
--      try {
--        client.app.log({
--          body: {
--            service: "vibeweaver-audit",
--            level: "info",
--            message: `Stale RED latch released (${reason}) — latched by ${rec.from} (BAD=${rec.bad == null ? "?" : rec.bad}), via ${via}`,
--            extra: { root, release: rec },
--          },
--        })
--      } catch {
--        /* logging must never crash the plugin */
--      }
-+      void log({
-+        service: "vibeweaver-audit",
-+        level: "info",
-+        message: `Stale RED latch released (${reason}) — latched by ${rec.from} (BAD=${rec.bad == null ? "?" : rec.bad}), via ${via}`,
-+        extra: { root, release: rec },
-+      })
-       return rec
-     } catch {
-       return null
-     }
+   if (finding && finding.kind === "runaway") {
+     return `[loop-guard] RUNAWAY OUTPUT: ${finding.pattern} without a verified stop condition (the ceiling is the backstop bound — a repetition loop the shape detectors cannot see is indistinguishable from this; on hosts that supply no turn ids the bound is per-session). STOP emitting. Do exactly ONE of: (1) if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table) now — the evidence, not a re-narration; or (2) if work remains, emit ONE short status line naming the single next concrete step and continue with bounded output. Never re-narrate completed work.`
    }
+   return `[loop-guard] Your output degenerated into meaningless repetition (${finding.kind}: ${finding.pattern}). STOP repeating. Reply with (1) the task you are solving in ONE line, (2) the single next concrete step, then continue normally — no sequences, no filler. If the task is actually complete, emit the final completion output instead.`
+ }
  
-   const makePackets = (audit, sess) => {
-     const packets = []
-     for (const c of audit.checks) {
-       if (c.verdict !== "UNCERTAIN") continue
-@@ -291,20 +314,21 @@ let state = { sessions: {}, roots: {} }
-     if (!state.roots[root]) state.roots[root] = {}
-     if (phase === "final")
-       state.roots[root].red = audit.red
-         ? { sessionID, ts: Date.now(), bad: audit.bad }
-         : null
-     state.roots[root].lastSession = sessionID
-     flush()
-     return { audit, report }
-   }
+ // ---------- audit machine (shared by the v1 + v2 adapters) ----------
  
-+  // ---- v1 observation: message.part.updated parts ----
-   const observePart = (sessionID, part) => {
-     if (!part || typeof part !== "object") return
-     const sess = touchSession(sessionID)
-     if (part.type === "text" && typeof part.text === "string" && part.text) {
-       // Robust against three streaming shapes: cumulative full-text updates,
-       // delta chunks, and duplicate re-emissions. Inclusion heuristics:
-       //   newText inside buffer  -> duplicate, skip
-       //   buffer inside newText  -> cumulative update, replace
-       //   neither                -> delta chunk, append
-       const pid = part.id || "text"
-@@ -325,74 +349,235 @@ let state = { sessions: {}, roots: {} }
-       if (typeof inp.filePath === "string") t.filePath = inp.filePath
-       if (typeof inp.command === "string") t.command = inp.command.slice(0, IN_CAP)
-       if (typeof inp.name === "string") t.name = inp.name
+ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt, capabilities }) {
+   const { auditProject, buildReport, mergeReleaseLines } = core
+@@ -670,23 +673,30 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+       if (typeof lg.armed !== "boolean") lg.armed = true
+       if (typeof lg.armedNoop !== "boolean") lg.armedNoop = true
+       if (typeof lg.armedReasoning !== "boolean") lg.armedReasoning = true
+       const toolChannel = channel === "tool"
+       const reasoningChannel = channel === "reasoning"
+       const chanSuffix = toolChannel ? "Noop" : reasoningChannel ? "Reasoning" : ""
+       const armedKey = "armed" + chanSuffix
+       const usedKey = "interventions" + chanSuffix
+       const fireKey = "fireMsgID" + chanSuffix
+       let finding = toolChannel
+-        ? typeof core.noopBashFinding === "function"
+-          ? core.noopBashFinding(sess.tools)
+-          : null
++        ? (typeof core.noopBashFinding === "function" ? core.noopBashFinding(sess.tools) : null) ||
++          (typeof core.identicalToolRunFinding === "function"
++            ? core.identicalToolRunFinding(
++                sess.tools,
++                (() => {
++                  const n = Number(readConfig().loopGuardIdenticalRunMin)
++                  return Number.isFinite(n) && n >= 2 ? n : undefined
++                })()
++              )
++            : null)
+         : loopFinding(reasoningChannel ? sess.reasoning : sess.text)
+       // per-turn absolute ceiling (hermes #127234: periodic detectors can
+       // answer "not yet" forever for shapes they cannot see — the ceiling is
+       // the bound that makes runaway output finite). Synthesized once per
+       // 64KB growth window (turnCeilingAt advances at synthesis, so a blocked
+       // or budget-swallowed attempt does NOT burn the window — review I2;
+       // and hosts without messageIDs still fire — review I3) and routed
+       // through the same budget as organic findings; the shared marker keeps
+       // text/reasoning from double-firing one runaway turn.
+       if (
+@@ -971,48 +981,64 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+         maybeGuardCheck(sessionID, "reasoning")
+       } else {
+         sess.text = capText(Object.values(sess.textParts).join("\n"))
+         maybeLoopCheck(sessionID)
+       }
+     } else if (part.type === "tool" && part.tool) {
+       const st = part.state || {}
+       const t = { tool: part.tool, t: Date.now() }
+       noteMsg(sess, part.messageID)
+       if (typeof part.id === "string" && part.id) t.pid = part.id
+-      const inp = st.input || {}
+-      if (typeof inp.filePath === "string") t.filePath = inp.filePath
+-      if (typeof inp.command === "string") {
+-        t.command = inp.command.slice(0, IN_CAP)
+-        if (inp.command.length > IN_CAP) t.truncated = true // truncation can forge a literal (F10)
++      const inp = st.input && typeof st.input === "object" ? st.input : null
++      if (inp) {
++        if (typeof inp.filePath === "string") t.filePath = inp.filePath
++        if (typeof inp.command === "string") {
++          t.command = inp.command.slice(0, IN_CAP)
++          if (inp.command.length > IN_CAP) t.truncated = true // truncation can forge a literal (F10)
++        }
++        if (typeof inp.name === "string") t.name = inp.name
++        // canonical args identity (identical-tool-run): status-only
++        // re-observations carry NO input and must never fabricate one
++        const canon = typeof core.canonicalJson === "function" ? core.canonicalJson(inp) : JSON.stringify(inp)
++        if (canon) {
++          t.args = canon.length > IN_CAP ? canon.slice(0, IN_CAP) : canon
++          if (canon.length > IN_CAP) t.truncated = true // truncation can forge identity (F10)
++        }
+       }
+-      if (typeof inp.name === "string") t.name = inp.name
        if (part.tool === "bash" && typeof st.output === "string") t.output = st.output.slice(0, OUT_CAP)
        sess.tools.push(t)
        if (sess.tools.length > TOOL_CAP) sess.tools = sess.tools.slice(-TOOL_CAP)
-       if (part.tool === "skill" && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
+-      if (part.tool === "skill" && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
++      if (part.tool === "skill" && inp && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
+       maybeToolLoopCheck(sessionID)
      }
    }
  
-+  // ---- v2 observation: tool hooks + session.* events ----
-+  const observeToolStart = (sessionID, tool, input) => {
-+    if (typeof sessionID !== "string" || !sessionID || typeof tool !== "string" || !tool) return
-+    const sess = touchSession(sessionID)
-+    const t = { tool, t: Date.now() }
-+    const inp = input && typeof input === "object" ? input : {}
-+    if (typeof inp.filePath === "string") t.filePath = inp.filePath
-+    if (typeof inp.command === "string") t.command = inp.command.slice(0, IN_CAP)
-+    if (typeof inp.name === "string") t.name = inp.name
-+    sess.tools.push(t)
-+    if (sess.tools.length > TOOL_CAP) sess.tools = sess.tools.slice(-TOOL_CAP)
-+    if (tool === "skill" && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
-+  }
-+
-+  const observeToolEnd = (sessionID, tool, resultContent) => {
-+    if (tool !== "bash" || typeof sessionID !== "string" || !sessionID) return
-+    const text =
-+      typeof resultContent === "string"
-+        ? resultContent
-+        : Array.isArray(resultContent)
-+          ? resultContent.filter((c) => c && c.type === "text" && typeof c.text === "string").map((c) => c.text).join("\n")
-+          : ""
-+    if (!text) return
-+    const sess = touchSession(sessionID)
-+    for (let i = sess.tools.length - 1; i >= 0; i--) {
-+      if (sess.tools[i].tool === "bash" && !sess.tools[i].output) {
-+        sess.tools[i].output = text.slice(0, OUT_CAP)
-+        break
-+      }
-+    }
-+  }
-+
-+  const observeTextDelta = (sessionID, messageID, delta) => {
-+    if (typeof sessionID !== "string" || !sessionID || typeof delta !== "string" || !delta) return
-+    const sess = touchSession(sessionID)
-+    const pid = typeof messageID === "string" && messageID ? messageID : "text"
-+    // session.text.delta events are pure increments in emission order
-+    sess.textParts[pid] = (sess.textParts[pid] || "") + delta
-+    sess.text = capText(Object.values(sess.textParts).join("\n"))
-+  }
-+
-+  const observeFullContent = (sessionID, messageID, content) => {
-+    if (typeof sessionID !== "string" || !sessionID || !Array.isArray(content)) return
-+    const text = content
-+      .filter((c) => c && c.type === "text" && typeof c.text === "string")
-+      .map((c) => c.text)
-+      .join("\n")
-+    if (!text) return
-+    const sess = touchSession(sessionID)
-+    const pid = typeof messageID === "string" && messageID ? messageID : "text"
-+    const buf = sess.textParts[pid] || ""
-+    // same three-shape robustness as the v1 cumulative-update branch
-+    if (buf.includes(text)) return
-+    sess.textParts[pid] = text.includes(buf) ? text : buf + text
-+    sess.text = capText(Object.values(sess.textParts).join("\n"))
-+  }
-+
-+  const observeSkill = (sessionID, name) => {
-+    if (typeof sessionID !== "string" || !sessionID) return
-+    const sess = touchSession(sessionID)
-+    if (typeof name === "string" && name.startsWith("vibeweaver")) sess.skillLoaded = true
-+  }
-+
-+  // RED-latch write gate (shared by both execute.before adapters).
-+  // Returns the block message to throw, or null.
-+  const beforeWrite = ({ tool, sessionID, filePath }) => {
-+    if (tool !== "write" && tool !== "edit") return null
-+    if (process.env.VIBEWEAVER_AUDIT === "off") return null
-+    const cur = typeof sessionID === "string" && sessionID ? sessionID : null
-+    const root = findProjectRoot([directory, filePath ? path.dirname(filePath) : null])
-+    if (!root || !state.roots[root]) return null
-+    releaseStale(root, cur, "write")
-+    const latch = readLatch(state.roots[root])
-+    if (!latch) return null
-+    if (filePath && isTestDirPath(root, filePath)) return null
-+    const selfLatched = cur === latch.sessionID
-+    return selfLatched
-+      ? "GATE-BLOCKED (vibeweaver-audit): YOUR session's mechanical audit is RED — read tests/gate_audit.md. To unblock: fix each [BAD] item (any test directory — tests/, dev/tests/, … — stays writable: repair the missing evidence and append `- audit-fix: …` entries to tests/verification_log.md), then re-emit a corrected [Verification Gate] line in your reply. The audit re-runs at every session idle and re-checks on every write; no human action is needed. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
-+      : "GATE-BLOCKED (vibeweaver-audit): a mechanical RED latch for this project is still pending — read tests/gate_audit.md. Latches are scoped to the session that earned them and auto-release on a different session's first write/idle or after the red TTL (default 24h) — continuing your turn (any idle) will clear a stale latch automatically. Any test directory (tests/, dev/tests/, …) is writable right now. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
-+  }
-+
-+  // Session-idle driver (v1 "session.idle"; v2 "session.status" idle).
-+  const handleIdle = async (sessionID) => {
-+    if (typeof sessionID !== "string" || !sessionID) return
-+    if (process.env.VIBEWEAVER_AUDIT === "off") return
-+    // A stale latch (other session / TTL / legacy) must not survive this
-+    // session's turn — release BEFORE the audit so the takeover write
-+    // path is open immediately. A fresh latch of THIS session survives
-+    // (releaseStale refuses it) and its own final audit decides.
-+    const idleRoot = findProjectRoot([directory])
-+    if (idleRoot) releaseStale(idleRoot, sessionID, "idle")
-+    flush()
-+    const sess = state.sessions[sessionID]
-+    // mid-task idle (no completion marker yet) -> warn-only audit, no red.
-+    // Skill-absent sessions have no gate line by definition: their final
-+    // audit is always meaningful (C17 skill-absent detection).
-+    const phase = sess && (completionHeuristic(sess) || !skillLoaded(sess)) ? "final" : "mid"
-+    const result = await runAudit(sessionID, phase)
-+    if (result && result.audit) {
-+      await log({
-+        service: "vibeweaver-audit",
-+        level: result.audit.red ? "warn" : result.audit.escalate ? "info" : "debug",
-+        message: `Audit ${result.audit.red ? "RED" : result.audit.escalate ? "ESCALATE" : "GREEN"} (BAD=${result.audit.bad} UNCERTAIN=${result.audit.uncertain})`,
-+        extra: { escalateReasons: result.audit.escalateReasons },
-+      })
+   // ---- v2 observation: tool hooks + session.* events ----
+   const observeToolStart = (sessionID, tool, input, messageID) => {
+     if (typeof sessionID !== "string" || !sessionID || typeof tool !== "string" || !tool) return
+     const sess = touchSession(sessionID)
+     noteMsg(sess, messageID)
+     const t = { tool, t: Date.now() }
+     const inp = input && typeof input === "object" ? input : {}
+     if (typeof inp.filePath === "string") t.filePath = inp.filePath
+     if (typeof inp.command === "string") {
+       t.command = inp.command.slice(0, IN_CAP)
+       if (inp.command.length > IN_CAP) t.truncated = true // truncation can forge a literal (F10)
+     }
+     if (typeof inp.name === "string") t.name = inp.name
++    // canonical args identity (identical-tool-run) — this path always
++    // observes a real call, so even {} is a knowable identity
++    const canon = typeof core.canonicalJson === "function" ? core.canonicalJson(inp) : JSON.stringify(inp)
++    if (canon) {
++      t.args = canon.length > IN_CAP ? canon.slice(0, IN_CAP) : canon
++      if (canon.length > IN_CAP) t.truncated = true // truncation can forge identity (F10)
 +    }
-+  }
-+
-+  return {
-+    observePart,
-+    observeToolStart,
-+    observeToolEnd,
-+    observeTextDelta,
-+    observeFullContent,
-+    observeSkill,
-+    beforeWrite,
-+    handleIdle,
-+  }
-+}
-+
-+// ---------- opencode v1 adapter ----------
-+
-+async function server({ client, directory }) {
-+  const core = await loadCore()
-+  if (!core) {
-+    // fail-safe: never crash opencode; the audit just stays silent
-+    console.error("[vibeweaver-audit] core module not found — audit disabled (set VIBEWEAVER_AUDIT_CORE)")
-+    return {}
-+  }
-+  const m = createAuditMachine({ directory, core, log: (entry) => logToHost(client && client.app, entry) })
-+
-   return {
-     // Block BEFORE the write lands. The RED latch is scoped to the session
-     // that earned it: a different session (or TTL/legacy staleness) releases
-     // it right here, so a truncated or dead session can never hold the next
-     // task hostage. Any test/tests directory stays writable so evidence
-     // fixes never deadlock.
-     "tool.execute.before": async (input, output) => {
-       if (!input || (input.tool !== "write" && input.tool !== "edit")) return
--      if (process.env.VIBEWEAVER_AUDIT === "off") return
-       const args = (input && input.args) || (output && output.args) || {}
--      const filePath = typeof args.filePath === "string" ? args.filePath : null
--      const cur = typeof input.sessionID === "string" && input.sessionID ? input.sessionID : null
--      const root = findProjectRoot([directory, filePath ? path.dirname(filePath) : null])
--      if (!root || !state.roots[root]) return
--      releaseStale(root, cur, "write")
--      const latch = readLatch(state.roots[root])
--      if (!latch) return
--      if (filePath && isTestDirPath(root, filePath)) return
--      const selfLatched = cur === latch.sessionID
--      throw new Error(
--        selfLatched
--          ? "GATE-BLOCKED (vibeweaver-audit): YOUR session's mechanical audit is RED — read tests/gate_audit.md. To unblock: fix each [BAD] item (any test directory — tests/, dev/tests/, … — stays writable: repair the missing evidence and append `- audit-fix: …` entries to tests/verification_log.md), then re-emit a corrected [Verification Gate] line in your reply. The audit re-runs at every session idle and re-checks on every write; no human action is needed. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
--          : "GATE-BLOCKED (vibeweaver-audit): a mechanical RED latch for this project is still pending — read tests/gate_audit.md. Latches are scoped to the session that earned them and auto-release on a different session's first write/idle or after the red TTL (default 24h) — continuing your turn (any idle) will clear a stale latch automatically. Any test directory (tests/, dev/tests/, …) is writable right now. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
--      )
-+      const msg = m.beforeWrite({
-+        tool: input.tool,
-+        sessionID: input.sessionID,
-+        filePath: typeof args.filePath === "string" ? args.filePath : null,
-+      })
-+      if (msg) throw new Error(msg)
-     },
-     event: async ({ event }) => {
-       if (!event || !event.type || !event.properties) return
-       const props = event.properties
-       const sessionID = props.sessionID
-       if (event.type === "message.part.updated" && sessionID) {
--        observePart(sessionID, props.part)
-+        m.observePart(sessionID, props.part)
-       } else if (event.type === "session.idle" && sessionID) {
--        if (process.env.VIBEWEAVER_AUDIT === "off") return
--        // A stale latch (other session / TTL / legacy) must not survive this
--        // session's turn — release BEFORE the audit so the takeover write
--        // path is open immediately. A fresh latch of THIS session survives
--        // (releaseStale refuses it) and its own final audit decides.
--        const idleRoot = findProjectRoot([directory])
--        if (idleRoot) releaseStale(idleRoot, sessionID, "idle")
--        flush()
--        const sess = state.sessions[sessionID]
--        // mid-task idle (no completion marker yet) -> warn-only audit, no red.
--        // Skill-absent sessions have no gate line by definition: their final
--        // audit is always meaningful (C17 skill-absent detection).
--        const phase = sess && (completionHeuristic(sess) || !skillLoaded(sess)) ? "final" : "mid"
--        const result = await runAudit(sessionID, phase)
--        if (result && result.audit) {
--          try {
--            await client.app.log({
--              body: {
--                service: "vibeweaver-audit",
--                level: result.audit.red ? "warn" : result.audit.escalate ? "info" : "debug",
--                message: `Audit ${result.audit.red ? "RED" : result.audit.escalate ? "ESCALATE" : "GREEN"} (BAD=${result.audit.bad} UNCERTAIN=${result.audit.uncertain})`,
--                extra: { escalateReasons: result.audit.escalateReasons },
--              },
--            })
--          } catch {
--            /* logging must never crash the plugin */
--          }
--        }
-+        await m.handleIdle(sessionID)
-       }
-     },
+     sess.tools.push(t)
+     if (sess.tools.length > TOOL_CAP) sess.tools = sess.tools.slice(-TOOL_CAP)
+     if (tool === "skill" && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
+     maybeToolLoopCheck(sessionID)
    }
- }
-+
-+// ---------- opencode v2 adapter ----------
-+
-+async function setup(ctx) {
-+  const core = await loadCore()
-+  if (!core) {
-+    console.error("[vibeweaver-audit] core module not found — audit disabled (set VIBEWEAVER_AUDIT_CORE)")
-+    return
-+  }
-+  const directory = ctx && ctx.location && typeof ctx.location.directory === "string" ? ctx.location.directory : null
-+  if (!directory || !ctx.tool || typeof ctx.tool.hook !== "function" || !ctx.event || typeof ctx.event.subscribe !== "function") {
-+    console.error("[vibeweaver-audit] setup: host context lacks ctx.tool.hook/ctx.event.subscribe (opencode v1 hybrid bridge or partial v2 host) — v2 adapter inactive here; on v1 hosts the server adapter provides the audit")
-+    return
-+  }
-+  const m = createAuditMachine({ directory, core, log: (entry) => logToHost(null, entry) })
-+
-+  // Tool observation + RED-latch write gate via the execute.before hook
-+  // (fires for every tool; the gate only acts on write/edit).
-+  await ctx.tool.hook("execute.before", async (event) => {
-+    if (!event) return
-+    const input = event.input && typeof event.input === "object" ? event.input : {}
-+    if (event.tool === "write" || event.tool === "edit") {
-+      const msg = m.beforeWrite({
-+        tool: event.tool,
-+        sessionID: event.sessionID,
-+        filePath: typeof input.filePath === "string" ? input.filePath : null,
-+      })
-+      if (msg) throw new Error(msg)
-+    }
-+    m.observeToolStart(event.sessionID, event.tool, input)
-+  })
-+  // Bash output capture (v1 got it from tool-part state.output).
-+  await ctx.tool.hook("execute.after", async (event) => {
-+    if (!event || event.status !== "completed") return
-+    m.observeToolEnd(event.sessionID, event.tool, event.result && event.result.content)
-+  })
-+
-+  const controller = new AbortController()
-+  void (async () => {
-+    try {
-+      for await (const event of ctx.event.subscribe({ signal: controller.signal })) {
-+        if (!event || typeof event.type !== "string") continue
-+        const data = event.data && typeof event.data === "object" ? event.data : {}
-+        const sessionID = typeof data.sessionID === "string" ? data.sessionID : null
-+        if (event.type === "session.text.delta" && sessionID) {
-+          m.observeTextDelta(sessionID, data.assistantMessageID, data.delta)
-+        } else if (event.type === "session.message.content.updated" && sessionID) {
-+          m.observeFullContent(sessionID, data.messageID, data.content)
-+        } else if (event.type === "session.skill.activated" && sessionID) {
-+          m.observeSkill(sessionID, data.name)
-+        } else if (event.type === "session.status" && sessionID && data.status && data.status.type === "idle") {
-+          await m.handleIdle(sessionID)
-+        }
-+      }
-+    } catch {
-+      /* stream closed/aborted — observation is advisory, never crash */
-+    }
-+  })()
-+  return () => controller.abort()
-+}
-+
-+export default {
-+  id: "vibeweaver-audit",
-+  server,
-+  setup,
-+}
-diff --git a/vibeweaver-gate.js b/vibeweaver-gate.js
-index fabf4e2..a3da018 100644
---- a/vibeweaver-gate.js
-+++ b/vibeweaver-gate.js
-@@ -6,20 +6,36 @@ import path from "node:path"
- // Enforces the vibeweaver skill's evidence rules mechanically:
- // after every write/edit, if the project is vibeweaver-active
- // (has tests/verification_log.md), run the project's
- // tests/assert_artifacts.py and block the tool result with a
- // GATE-BLOCKED error while verification evidence is missing or
- // falsified. Also runs a stateful stall observer: same file edited
- // 3x with no new "iter N PASS" entry between -> GATE-WARNING pointing
- // at TESTING_PROTOCOLS.md §A4.10 (warnings only, state in
- // .vibeweaver/state.json, atomic writes). Disable with
- // VIBEWEAVER_GATE=off.
-+//
-+// OPENCODE DUAL-COMPAT CONTRACT (v1 + v2):
-+// This module default-exports ONE object { id, server, setup }.
-+//   - opencode v1 (>= 1.18.29): the loader's readV1Plugin detects the
-+//     default object and calls server(input, options) -> the v1 hooks
-+//     map ("tool.execute.after" / "event"). Older v1 releases fall back
-+//     to iterating exports and also accept an object with a function
-+//     `server` property — one export means one registration either way.
-+//   - opencode v2 (>= 2.0.0): the loader's PluginModule schema decodes
-+//     ONLY the default export against { id, setup } (excess keys like
-+//     `server` are tolerated) and calls setup(ctx); hooks are registered
-+//     via ctx.tool.hook("execute.after") and ctx.event.subscribe().
-+// Both adapters delegate to the SAME logic so behavior is identical
-+// across versions. Keep exactly this one export: any extra non-function
-+// export breaks the legacy v1 iterator, any extra plugin-function export
-+// risks double registration.
- 
- const GATED_TOOLS = new Set(["write", "edit"])
- const FLAG_COMBOS = [[], ["--existing"], ["--backend-only"], ["--existing", "--backend-only"]]
- const BLOCKING_HINTS = ["verification_log", "acceptance", "cap=5", "screenshot", "iter ", "script/linux", "workflows"]
- const STATE_DIR = ".vibeweaver"
- const STATE_FILE = "state.json"
- const STALL_RUN = 3        // consecutive same-file ops before a stall is worth reporting
- const MAX_OPS = 20         // history kept per project
- 
- function sizeOf(p) {
-@@ -190,58 +206,166 @@ function isEvidencePath(root, filePath) {
-   if (typeof filePath !== "string" || !filePath) return false
-   // resolve first (kills `memory/../src/app.js` traversal), then anchor the
-   // exemption to the FIRST path segment under root — a nested `src/tests/`
-   // source file is NOT an evidence path.
-   const rel = path.relative(path.resolve(root), path.resolve(filePath))
-   if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) return false
-   const seg = rel.split(path.sep)[0].toLowerCase()
-   return seg === "test" || seg === "tests" || seg === "memory"
- }
  
--export const VibeweaverGate = async ({ client, directory }) => {
-+// ---------- version-agnostic gate logic ----------
-+
-+// Evaluate one completed write/edit. Returns:
-+//   { block: string }                      — caller must throw Error(block)
-+//   { notes: [string, ...] }               — caller must surface as warnings
-+//   null                                   — clean
-+// Ordering mirrors the legacy v1 hook: a blocking result short-circuits
-+// BEFORE the stall observer records the op (a blocked write is not a
-+// landed write).
-+function gateCheckWrite(directory, filePath) {
-+  if (process.env.VIBEWEAVER_GATE === "off") return null
-+  const root = findProjectRoot([directory, filePath ? path.dirname(filePath) : null])
-+  if (!root) return null
-+  // evidence-fix path must never be gated (same rule as the audit
-+  // plugin): writes under tests/ or memory/ ARE the evidence repair
-+  // itself — gating them creates the first-log catch-22 deadlock.
-+  if (isEvidencePath(root, filePath)) return null
-+  const result = checkGate(root)
-+  if (result && result.blocking.length) return { block: blockMessage(root, result) }
-+  const notes = []
-+  if (result && result.warnings.length) {
-+    notes.push("[GATE-WARNING (vibeweaver)] non-blocking: " + result.warnings.join("; ") + " — fix before the final [Verification Gate] line.")
-+  }
-+  const stall = stallObservation(root, filePath || "(unknown file)")
-+  if (stall) notes.push("[GATE-WARNING (vibeweaver-stall)] " + stall)
-+  return notes.length ? { notes } : null
-+}
-+
-+// Session-idle re-check: returns { blocking } when the gate is RED.
-+function gateIdleCheck(directory) {
-+  if (process.env.VIBEWEAVER_GATE === "off") return null
-+  const root = findProjectRoot([directory])
-+  if (!root) return null
-+  const result = checkGate(root)
-+  if (result && result.blocking.length) return { blocking: result.blocking }
-+  return null
-+}
-+
-+// Host logging: v1 offers client.app.log({ body }); v2's ctx.app is
-+// {name, version, channel} (no log API) — fall back to stderr. Never
-+// throws: logging must never break the gate.
-+async function logToHost(appLike, entry) {
-+  try {
-+    if (appLike && typeof appLike.log === "function") {
-+      await appLike.log({ body: entry })
-+      return
-+    }
-+  } catch {
-+    /* fall through to stderr */
-+  }
-+  try {
-+    console.error(`[${entry.service}] ${entry.level}: ${entry.message}`)
-+  } catch {
-+    /* never crash */
-+  }
-+}
-+
-+// Append warning notes to a v2 tool result (Tool.Result =
-+// { output?, content?: string | Content[], metadata? }). Content is the
-+// model-visible channel; metadata is the fallback.
-+function appendNotesToV2Result(event, notes) {
-+  const text = notes.join("\n")
-+  const result = event.result
-+  if (!result || typeof result !== "object") return
-+  if (typeof result.content === "string") {
-+    event.result = { ...result, content: result.content + "\n" + text }
-+  } else if (Array.isArray(result.content)) {
-+    event.result = { ...result, content: [...result.content, { type: "text", text }] }
-+  } else {
-+    event.result = { ...result, metadata: { ...(result.metadata || {}), vibeweaverGate: text } }
-+  }
-+}
-+
-+// v2 idle detection: v1 emits "session.idle"; v2 emits "session.status"
-+// with data { sessionID, status: { type: "idle" | "busy" | "retry" } }.
-+function v2EventIsIdle(event) {
-+  if (!event || event.type !== "session.status") return false
-+  const data = event.data
-+  return !!data && !!data.status && data.status.type === "idle"
-+}
-+
-+// ---------- opencode v1 adapter ----------
-+
-+async function server({ client, directory }) {
-   return {
-     "tool.execute.after": async (input, output) => {
-       if (!GATED_TOOLS.has(input.tool)) return
--      if (process.env.VIBEWEAVER_GATE === "off") return
-       const filePath = input.args && typeof input.args.filePath === "string" ? input.args.filePath : null
--      const root = findProjectRoot([directory, filePath ? path.dirname(filePath) : null])
--      if (!root) return
--      // evidence-fix path must never be gated (same rule as the audit
--      // plugin): writes under tests/ or memory/ ARE the evidence repair
--      // itself — gating them creates the first-log catch-22 deadlock.
--      if (isEvidencePath(root, filePath)) return
--      const result = checkGate(root)
--      if (result && result.blocking.length) {
--        throw new Error(blockMessage(root, result))
--      }
--      if (result && result.warnings.length) {
--        const note = "[GATE-WARNING (vibeweaver)] non-blocking: " + result.warnings.join("; ") + " — fix before the final [Verification Gate] line."
--        output.output = (output.output ? output.output + "\n" : "") + note
--      }
--      const stall = stallObservation(root, filePath || "(unknown file)")
--      if (stall) {
--        output.output = (output.output ? output.output + "\n" : "") + "[GATE-WARNING (vibeweaver-stall)] " + stall
-+      const r = gateCheckWrite(directory, filePath)
-+      if (r && r.block) throw new Error(r.block)
-+      if (r && r.notes) {
-+        for (const note of r.notes) {
-+          output.output = (output.output ? output.output + "\n" : "") + note
-+        }
-       }
-     },
-     event: async ({ event }) => {
-       if (!event || event.type !== "session.idle") return
--      if (process.env.VIBEWEAVER_GATE === "off") return
--      const root = findProjectRoot([directory])
--      if (!root) return
--      const result = checkGate(root)
--      if (result && result.blocking.length) {
--        try {
--          await client.app.log({
--            body: {
--              service: "vibeweaver-gate",
--              level: "warn",
--              message: "Session idle with RED verification gate",
--              extra: { blocking: result.blocking },
--            },
--          })
--        } catch {
--          // logging must never crash the plugin
--        }
-+      const r = gateIdleCheck(directory)
-+      if (r) {
-+        await logToHost(client && client.app, {
-+          service: "vibeweaver-gate",
-+          level: "warn",
-+          message: "Session idle with RED verification gate",
-+          extra: { blocking: r.blocking },
-+        })
-       }
-     },
-   }
- }
-+
-+// ---------- opencode v2 adapter ----------
-+
-+async function setup(ctx) {
-+  const directory = ctx && ctx.location && typeof ctx.location.directory === "string" ? ctx.location.directory : null
-+  if (!directory || !ctx.tool || typeof ctx.tool.hook !== "function" || !ctx.event || typeof ctx.event.subscribe !== "function") {
-+    console.error("[vibeweaver-gate] setup: host context lacks ctx.tool.hook/ctx.event.subscribe (opencode v1 hybrid bridge or partial v2 host) — v2 adapter inactive here; on v1 hosts the server adapter provides the gate")
-+    return
-+  }
-+  await ctx.tool.hook("execute.after", async (event) => {
-+    if (!event || !GATED_TOOLS.has(event.tool)) return
-+    // v1 parity: tool.execute.after fires only for successful executions.
-+    if (event.status !== "completed") return
-+    const input = event.input
-+    const filePath = input && typeof input === "object" && typeof input.filePath === "string" ? input.filePath : null
-+    const r = gateCheckWrite(directory, filePath)
-+    if (r && r.block) throw new Error(r.block)
-+    if (r && r.notes) appendNotesToV2Result(event, r.notes)
-+  })
-+  const controller = new AbortController()
-+  void (async () => {
-+    try {
-+      for await (const event of ctx.event.subscribe({ signal: controller.signal })) {
-+        if (!v2EventIsIdle(event)) continue
-+        const r = gateIdleCheck(directory)
-+        if (r) {
-+          await logToHost(null, {
-+            service: "vibeweaver-gate",
-+            level: "warn",
-+            message: "Session idle with RED verification gate",
-+            extra: { blocking: r.blocking },
-+          })
-+        }
-+      }
-+    } catch {
-+      /* stream closed/aborted — idle re-check is advisory, never crash */
-+    }
-+  })()
-+  return () => controller.abort()
-+}
-+
-+export default {
-+  id: "vibeweaver-gate",
-+  server,
-+  setup,
-+}
+   const observeToolEnd = (sessionID, tool, result) => {
+     if (tool !== "bash" || typeof sessionID !== "string" || !sessionID) return
+     // Tool.Result = { output?, content?: string | Content[], metadata? } —
+     // content is the model-visible channel; output is the structured value.
diff --git a/tests/verification_log.md b/tests/verification_log.md
index 8679822..6ee0944 100644
--- a/tests/verification_log.md
+++ b/tests/verification_log.md
@@ -713,10 +713,11 @@ FAIL  T32i 4 identical MCP calls through adapter -> exactly one intervention —
 FAIL  T32i corrective text names the loop kind + demands varied args/diagnosis or progress
 FAIL  T32i corrective text carries the legal exits (vary · next step · completion-if-all-pass)
 FAIL  T32i continued identical calls -> no thrash (still 1 intervention) — abort=0
 FAIL  T32i status-only re-obs + real call leave budget/latch state sane — abort=0
 FAIL  T32j episode 2 -> 2nd intervention (budget 2) — abort=0
 FAIL  T32j episode 3 beyond budget -> log-only, no abort — abort=0 budgetLog=false
 PASS  T32k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
 (RED evidence excerpt — full run above, 23 new FAILs named 'detector missing (RED)'/'abort=0')
 - iter 2 PASS: GREEN — `identicalToolRunFinding`/`toolIdentity`/`canonicalJson` in scripts/vibeweaver-audit-core.js (trailing distinct-pid run · canonical deep key-sort identity · unknown-skip · truncated-break) + recorder args capture in both observation paths + tool-channel wiring `noopBashFinding || identicalToolRunFinding` (config `loopGuardIdenticalRunMin`) + `identical-tool-run` branch in loopRecoveryText; audit_selftest 249/0 (24 new T32 checks GREEN incl. the F7-style stall-declaration contract), mutation_sweep 41/0, plugin_compat fail-set EQUAL to baseline (9 gate-v1 pre-existing, no growth) | diagnosis: n/a | changed: scripts/vibeweaver-audit-core.js, vibeweaver-audit.js, scripts/audit_selftest.mjs
 - iter 3 PASS: red lines + delivery sync — TESTING_PROTOCOLS §A4.1 "Repetition ≠ progress (binding)" + §A4.10 `identical-tool-run` stall signal (interrupt = stall declaration) · SKILL.md state-transition sentence names both loop-guard findings (48994B < 49000 cap) · decisions D-itr-1 (D-5 boundary: distinct-pid counting, no collapsing) + D-itr-2 (COV-9 quarantine) · memory fix_loopguard_identical_tool_run.md + MEMORY.md index; delivery copies synced + cmp clean: vibeweaver-audit.js (plugins + skills install) · vibeweaver-audit-core.js (skills install) · SKILL.md/TESTING_PROTOCOLS.md (skills install) | diagnosis: n/a | changed: TESTING_PROTOCOLS.md, SKILL.md, tests/decisions.md, memory/*, system install copies
+- iter 4 PASS: fix-round 1 (dual adversarial review adjudication) — FIXED: (F1) canonicalJson `__proto__` identity collision → Object.create(null) + T34l; (F2) args-preview injection/leak channel → values-free `keys=[…] argsLen=…` pattern (D-itr-3 spec-test adjustment flagged) + T34a; (F3) v2 `observeToolStart` fabricated `{}` identity + missing pid + untested → input passes through AS-IS (missing = unknown args), callID→t.pid, T34m drives the v2 execute.before path end-to-end (T34m itself caught the residual `{}` coercion at the call site — watched fail → fixed); (F4) unknown-args foreign-tool entry now BREAKS the run + T34d; (F5) acceptance #5 green evidence to disk at close (final-run); minors: minRun=1 seed check · config `Number.isInteger` · prompt zero-arg exit wording · recorder try/catch (hook must never fail the tool) · T34j shared-budget leg (noop episode + identical episode share 2/session) · T34 ID collision renamed T32→T34 series. audit_selftest 259/0 (34 new), mutation_sweep 41/0, compat fail-set EQUAL (9 pre-existing gate-v1) | diagnosis: n/a | changed: scripts/vibeweaver-audit-core.js, vibeweaver-audit.js, scripts/audit_selftest.mjs
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index d54039b..48ef57a 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -374,21 +374,21 @@ function loopFinding(text) {
     }
   }
   return null
 }
 
 function loopRecoveryText(finding) {
   if (finding && finding.kind === "noop-bash") {
     return `[loop-guard] Your last tool calls degenerated into no-op echo/printf narration (${finding.pattern}) — echoing intent is NOT a tool call. STOP the echo loop. Do exactly ONE of: (1) emit the REAL tool call you kept announcing (e.g. Read/Edit — whatever your narration named) as an actual tool invocation — no echo markers, no narration; or (2) only if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table). BEFORE any completion output, append \`- stall: noop-bash echo narration — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by echoing again).`
   }
   if (finding && finding.kind === "identical-tool-run") {
-    return `[loop-guard] Your last tool calls degenerated into an identical-call loop (${finding.pattern}) — re-issuing the SAME tool call with the SAME arguments is not progress. STOP the repeats. Do exactly ONE of: (1) inspect the last result and re-issue the call with CHANGED arguments or a different tool, carrying a one-line diagnosis of why the previous attempt did not advance the task; or (2) if the repetition is legitimate polling, vary the polling arguments (cursor/timeout) or use an await/read form instead of re-issuing an identical call; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table). BEFORE any completion output, append \`- stall: identical-tool-run — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by repeating the same call).`
+    return `[loop-guard] Your last tool calls degenerated into an identical-call loop (${finding.pattern}) — re-issuing the SAME tool call with the SAME arguments is not progress. STOP the repeats. Do exactly ONE of: (1) inspect the last result and re-issue the call with CHANGED arguments or a different tool, carrying a one-line diagnosis of why the previous attempt did not advance the task; or (2) if the repetition is legitimate polling, vary the polling arguments (cursor/timeout) if the tool takes any, or interleave a real action instead of re-issuing an identical call; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table). BEFORE any completion output, append \`- stall: identical-tool-run — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by repeating the same call).`
   }
   if (finding && finding.kind === "runaway") {
     return `[loop-guard] RUNAWAY OUTPUT: ${finding.pattern} without a verified stop condition (the ceiling is the backstop bound — a repetition loop the shape detectors cannot see is indistinguishable from this; on hosts that supply no turn ids the bound is per-session). STOP emitting. Do exactly ONE of: (1) if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table) now — the evidence, not a re-narration; or (2) if work remains, emit ONE short status line naming the single next concrete step and continue with bounded output. Never re-narrate completed work.`
   }
   return `[loop-guard] Your output degenerated into meaningless repetition (${finding.kind}: ${finding.pattern}). STOP repeating. Reply with (1) the task you are solving in ONE line, (2) the single next concrete step, then continue normally — no sequences, no filler. If the task is actually complete, emit the final completion output instead.`
 }
 
 // ---------- audit machine (shared by the v1 + v2 adapters) ----------
 
 function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt, capabilities }) {
@@ -647,21 +647,23 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     flush()
     return { audit, report }
   }
 
   // Degenerate-generation check (loop-guard) — runs on every observation
   // once the buffer grew enough; detection is a bounded tail scan, never on
   // the whole buffer. Two channels, each with its OWN intervention budget
   // (per-channel, so one channel's episode can never starve the other's):
   //   text — periodic/sequence repetition of the assistant stream;
   //   tool — trailing no-op bash narration runs (echo/printf literal markers
-  //          standing in for an announced tool call; noopBashFinding).
+  //          standing in for an announced tool call; noopBashFinding) OR a
+  //          trailing run of DISTINCT identical tool calls (same tool +
+  //          canonical args, MCP included; identicalToolRunFinding).
   // Each channel has its own episode-arming flag so one channel's episode
   // never masks the other. Never throws.
   const maybeGuardCheck = (sessionID, channel) => {
     try {
       if (process.env.VIBEWEAVER_LOOPGUARD === "off") return
       if (typeof onDegenerate !== "function") return
       const sess = state.sessions[sessionID]
       if (!sess) return
       if (!sess.loopGuard || typeof sess.loopGuard !== "object") sess.loopGuard = { interventions: 0, interventionsNoop: 0, armed: true, armedNoop: true }
       const lg = sess.loopGuard
@@ -679,21 +681,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
-                  return Number.isFinite(n) && n >= 2 ? n : undefined
+                  return Number.isInteger(n) && n >= 2 ? n : undefined
                 })()
               )
             : null)
         : loopFinding(reasoningChannel ? sess.reasoning : sess.text)
       // per-turn absolute ceiling (hermes #127234: periodic detectors can
       // answer "not yet" forever for shapes they cannot see — the ceiling is
       // the bound that makes runaway output finite). Synthesized once per
       // 64KB growth window (turnCeilingAt advances at synthesis, so a blocked
       // or budget-swallowed attempt does NOT burn the window — review I2;
       // and hosts without messageIDs still fire — review I3) and routed
@@ -991,57 +993,70 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       const inp = st.input && typeof st.input === "object" ? st.input : null
       if (inp) {
         if (typeof inp.filePath === "string") t.filePath = inp.filePath
         if (typeof inp.command === "string") {
           t.command = inp.command.slice(0, IN_CAP)
           if (inp.command.length > IN_CAP) t.truncated = true // truncation can forge a literal (F10)
         }
         if (typeof inp.name === "string") t.name = inp.name
         // canonical args identity (identical-tool-run): status-only
         // re-observations carry NO input and must never fabricate one
-        const canon = typeof core.canonicalJson === "function" ? core.canonicalJson(inp) : JSON.stringify(inp)
+        let canon = ""
+        try {
+          canon = typeof core.canonicalJson === "function" ? core.canonicalJson(inp) : JSON.stringify(inp)
+        } catch {
+          canon = "" // a throwing input must never break observation
+        }
         if (canon) {
           t.args = canon.length > IN_CAP ? canon.slice(0, IN_CAP) : canon
           if (canon.length > IN_CAP) t.truncated = true // truncation can forge identity (F10)
         }
       }
       if (part.tool === "bash" && typeof st.output === "string") t.output = st.output.slice(0, OUT_CAP)
       sess.tools.push(t)
       if (sess.tools.length > TOOL_CAP) sess.tools = sess.tools.slice(-TOOL_CAP)
       if (part.tool === "skill" && inp && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
       maybeToolLoopCheck(sessionID)
     }
   }
 
   // ---- v2 observation: tool hooks + session.* events ----
-  const observeToolStart = (sessionID, tool, input, messageID) => {
+  const observeToolStart = (sessionID, tool, input, messageID, callID) => {
     if (typeof sessionID !== "string" || !sessionID || typeof tool !== "string" || !tool) return
     const sess = touchSession(sessionID)
     noteMsg(sess, messageID)
     const t = { tool, t: Date.now() }
-    const inp = input && typeof input === "object" ? input : {}
-    if (typeof inp.filePath === "string") t.filePath = inp.filePath
-    if (typeof inp.command === "string") {
-      t.command = inp.command.slice(0, IN_CAP)
-      if (inp.command.length > IN_CAP) t.truncated = true // truncation can forge a literal (F10)
-    }
-    if (typeof inp.name === "string") t.name = inp.name
-    // canonical args identity (identical-tool-run) — this path always
-    // observes a real call, so even {} is a knowable identity
-    const canon = typeof core.canonicalJson === "function" ? core.canonicalJson(inp) : JSON.stringify(inp)
-    if (canon) {
-      t.args = canon.length > IN_CAP ? canon.slice(0, IN_CAP) : canon
-      if (canon.length > IN_CAP) t.truncated = true // truncation can forge identity (F10)
+    if (typeof callID === "string" && callID) t.pid = callID
+    // args identity only when input was ACTUALLY observed — a call observed
+    // without input must never fabricate the `{}` identity (acceptance #4)
+    const inp = input && typeof input === "object" ? input : null
+    if (inp) {
+      if (typeof inp.filePath === "string") t.filePath = inp.filePath
+      if (typeof inp.command === "string") {
+        t.command = inp.command.slice(0, IN_CAP)
+        if (inp.command.length > IN_CAP) t.truncated = true // truncation can forge a literal (F10)
+      }
+      if (typeof inp.name === "string") t.name = inp.name
+      let canon = ""
+      try {
+        canon = typeof core.canonicalJson === "function" ? core.canonicalJson(inp) : JSON.stringify(inp)
+      } catch {
+        canon = "" // a throwing input must never fail the tool hook
+      }
+      if (canon) {
+        t.args = canon.length > IN_CAP ? canon.slice(0, IN_CAP) : canon
+        if (canon.length > IN_CAP) t.truncated = true // truncation can forge identity (F10)
+      }
     }
     sess.tools.push(t)
     if (sess.tools.length > TOOL_CAP) sess.tools = sess.tools.slice(-TOOL_CAP)
-    if (tool === "skill" && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
+    if (tool === "skill" && inp && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
     maybeToolLoopCheck(sessionID)
   }
 
   const observeToolEnd = (sessionID, tool, result) => {
     if (tool !== "bash" || typeof sessionID !== "string" || !sessionID) return
     // Tool.Result = { output?, content?: string | Content[], metadata? } —
     // content is the model-visible channel; output is the structured value.
     const content = result && typeof result === "object" ? result.content : result
     let text =
       typeof content === "string"
@@ -1302,30 +1317,33 @@ async function setup(ctx) {
     onStopPrompt: undefined,
     capabilities: { telemetry: false },
   })
   const registrations = []
 
   // Tool observation + RED-latch write gate via the execute.before hook
   // (fires for every tool; the gate only acts on write/edit).
   registrations.push(
     await ctx.tool.hook("execute.before", async (event) => {
       if (!event) return
-      const input = event.input && typeof event.input === "object" ? event.input : {}
+      // pass input through AS-IS: observeToolStart treats a missing input as
+      // unknown args (never fabricate the `{}` identity — acceptance #4)
+      const rawInput = event.input && typeof event.input === "object" ? event.input : null
       if (event.tool === "write" || event.tool === "edit") {
+        const args = rawInput || {}
         const msg = m.beforeWrite({
           tool: event.tool,
           sessionID: event.sessionID,
-          filePath: typeof input.filePath === "string" ? input.filePath : null,
+          filePath: typeof args.filePath === "string" ? args.filePath : null,
         })
         if (msg) throw new Error(msg)
       }
-      m.observeToolStart(event.sessionID, event.tool, input, typeof event.messageID === "string" ? event.messageID : "")
+      m.observeToolStart(event.sessionID, event.tool, rawInput, typeof event.messageID === "string" ? event.messageID : "", typeof event.id === "string" ? event.id : undefined)
     })
   )
   // Bash output capture (v1 got it from tool-part state.output).
   registrations.push(
     await ctx.tool.hook("execute.after", async (event) => {
       if (!event || event.status !== "completed") return
       m.observeToolEnd(event.sessionID, event.tool, event.result)
     })
   )
 
