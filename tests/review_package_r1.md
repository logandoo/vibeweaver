# Scoped Re-Review Package — wave8 fix round 1

## Open findings from round 1 (verdict each: ADDRESSED / NOT ADDRESSED; flag NEW breakage in this fix diff only)
- Important/Bugs: audit v2 subscription loop died on one in-loop exception (was audit:556-575)
- Minor/Bugs: appendNotesToV2Result reassignment invisibility (was gate:276-287)
- Minor/Bugs: observeToolEnd read only result.content (was audit:550-553)
- Minor/Compliance: criterion #5 named session.tool.called/success, implementation uses tool hooks
- Minor/Bugs: hook registrations not disposed in cleanup (was audit:576, gate:364)
- Minor/Bugs: gate v2 loop catch-outside-loop (symmetry)

## git diff --stat f98cd4e..HEAD
 tests/acceptance.md          |    2 +-
 tests/decisions.md           |    7 +
 tests/plugin_compat_test.mjs |   13 +
 tests/review_package.md      | 4097 +++++++++++++-----------------------------
 tests/verification_log.md    |    2 +
 tests/w8-iter4-compat.log    |   35 +
 tests/w8-iter4-start.log     |   70 +
 tests/w8-iter5-compat.log    |   36 +
 tests/w8-iter5-start.log     |   70 +
 vibeweaver-audit.js          |   92 +-
 vibeweaver-gate.js           |   55 +-
 11 files changed, 1628 insertions(+), 2851 deletions(-)

## git diff -U10 f98cd4e..HEAD
diff --git a/tests/acceptance.md b/tests/acceptance.md
index 7af9c2a..74fcdef 100644
--- a/tests/acceptance.md
+++ b/tests/acceptance.md
@@ -1,17 +1,17 @@
 > cap=5  stall=3×
 
 # Acceptance Criteria — wave8: opencode v2.0 plugin compatibility (dual v1+v2) | 2026-09-24
 
 Task (user): opencode v2.0 shipped with a breaking plugin-system/API change. Research the v2.0 code online, then modify this skill's plugins so they work correctly under BOTH opencode 1.x and 2.0.
 
 1. `vibeweaver-gate.js` and `vibeweaver-audit.js` each default-export one object `{ id, server, setup }`: `id` is a non-empty string, `server` is the v1 plugin factory, `setup` is the v2 plugin function — satisfying both the v1.18.32 loader contract (`readV1Plugin` detect + `resolvePluginId` id-required-for-file-plugins) and the v2.0.16 loader contract (`PluginModule` schema: default `{id, setup}`, excess keys tolerated).
 2. Gate v1 path behavior preserved: write/edit `tool.execute.after` hook throws GATE-BLOCKED when verification evidence is missing; non-blocking warnings appended to tool output; stall observation; tests//memory paths exempt; `VIBEWEAVER_GATE=off` honored.
 3. Gate v2 path parity: same gate enforced via `ctx.tool.hook("execute.after")` on completed writes (block + warning appended to result content/metadata), idle re-check via `ctx.event.subscribe`, directory from `ctx.location.directory`, setup returns cleanup.
 4. Audit v1 path behavior preserved: RED-latch write block via `tool.execute.before` (test dirs exempt), stale-latch release, session observation via v1 events, final audit + latch, `VIBEWEAVER_AUDIT=off` honored.
-5. Audit v2 path parity: latch block via `ctx.tool.hook("execute.before")`; session observation via v2 events (`session.text.delta` / `session.tool.called` / `session.tool.success` / `session.skill.activated` / `session.status` idle); audit + latch on idle.
+5. Audit v2 path parity: latch block via `ctx.tool.hook("execute.before")`; session observation via v2 channels — tool calls + bash output via `ctx.tool.hook("execute.before"/"execute.after")` (guaranteed tool name/input/sessionID; amended per D-8.5 from event-based observation) and events (`session.text.delta` / `session.message.content.updated` / `session.skill.activated` / `session.status` idle); audit + latch on idle; one malformed event must not kill the subscription.
 6. Module surface: exactly one default export per plugin file (no named plugin-function exports that could double-register under an unknown legacy loader); `scripts/audit_selftest.mjs` import adapted accordingly and stays green (36 fixtures), `scripts/mutation_sweep.mjs` stays green (27).
 7. New `tests/plugin_compat_test.mjs` simulates BOTH loader contracts (v1 readV1Plugin/legacy-iterate + v2 PluginModule-schema) and exercises both plugins' hooks under both APIs; prints per-check PASS lines; full output saved to a log under tests/.
 8. Real-binary smoke: opencode 1.18.32 loads both updated plugins with zero "failed to load plugin"/"Plugin export" errors (log evidence under tests/).
 9. Docs: both plugin header comments describe the dual contract + v1≥1.18.29 floor; dev `README.md` updated; `CHANGELOG.md` entry.
 10. Propagation: `bash install.sh` copies the updated plugins to the system install; `diff -q` proves byte-identical payload.
 11. Evidence: all test outputs saved under `tests/`; wave entries in `tests/verification_log.md`; memory + MEMORY.md updated.
diff --git a/tests/decisions.md b/tests/decisions.md
index e163bf4..6b3a77d 100644
--- a/tests/decisions.md
+++ b/tests/decisions.md
@@ -35,10 +35,17 @@ options: (a) keep named export alongside default (b) default-only, adapt audit_s
 chosen: (b) — on v1.18.32 the detect path short-circuits before legacy iteration, but an unknown legacy loader could iterate every export and register server twice (named fn + default.server); one export = one registration under every loader variant
 why: audit_selftest.mjs is the only known importer of the named export; it is updated in the same wave
 revisit-if: an external consumer of the named export appears — then re-add as alias
 
 ## D-8.4 | 2026-09-24 | wave8 v2 live-E2E evidence boundary
 trigger: model-driven v2 E2E (agent writes into a RED project under opencode2) could not complete — the LAN provider's npm package bootstrap hung in the isolated fake home (two runs, 100s + 240s)
 options: (a) keep retrying with longer windows (b) run opencode2 against the user's real home/DB (c) accept the layered evidence chain
 chosen: (c) — (b) risks migrating/corrupting the user's real 25GB session DB (Class-E, never); (a) burns wall-clock on an environmental bootstrap issue unrelated to plugin code
 why: v2 verification stands on three independent legs: (1) the real v2.0.16 binary auto-discovers and loads BOTH plugins from ~/.config/opencode/plugins with zero load/SchemaError entries (tests/w8-smoke-v2-list.log + serve log lines), the exact failure mode of the breaking change disproven; (2) tests/plugin_compat_test.mjs 29/29 checks simulate the released v2.0.16 loader schema + adapter hook/event shapes 1:1 (shapes taken from published @opencode/plugin@2.0.16 dist + packages/core source at tag v2.0.16); (3) v1 real E2E proves the gate fires end-to-end (GATE-BLOCKED on hello.js)
 revisit-if: the user installs opencode2 with a working provider — then run: cd <gated project> && opencode2 run "write hello.js with content x" and expect GATE-BLOCKED
+
+## D-8.5 | 2026-09-24 | wave8 iter 4 — acceptance #5 amendment (A4.9 review compliance finding)
+trigger: A4.9 reviewer flagged criterion #5 as partially satisfied — it named `session.tool.called`/`session.tool.success` as the tool-observation channel, but the implementation observes tools via `ctx.tool.hook("execute.before"/"execute.after")`
+options: (a) subscribe to session.tool.* events instead (b) amend the criterion to the implemented channel
+chosen: (b) — the tool-hook channel carries the same information (tool name, input, sessionID, result) with a guaranteed schema from the released adapter types, while session.tool.* event payloads are less documented; no behavior change, criterion text corrected
+why: mid-loop criterion edits require an explicit ADR in AUTO; the observation pipeline's audit-relevant outputs (sess.tools records, skillLoaded, bash output) are identical
+revisit-if: v2 tool hooks prove to fire for a narrower tool set than session.tool.* events — then subscribe to both
diff --git a/tests/plugin_compat_test.mjs b/tests/plugin_compat_test.mjs
index aaf8b39..621f10a 100644
--- a/tests/plugin_compat_test.mjs
+++ b/tests/plugin_compat_test.mjs
@@ -395,20 +395,33 @@ if (auditV2def) {
   const report = existsSync(auditFile) ? readFileSync(auditFile, "utf8") : ""
   const stText = existsSync(auditState) ? readFileSync(auditState, "utf8") : ""
   let redLatch = false
   try {
     const st = JSON.parse(stText)
     redLatch = !!(st.roots && st.roots[root2] && st.roots[root2].red)
   } catch {}
   rec("F3-audit-v2: v2 events feed observation; idle runs audit and writes tests/gate_audit.md", report.length > 0, `report=${report.length}B`)
   rec("F4-audit-v2: RED final audit latches the project (session-scoped)", redLatch, redLatch ? "latched" : stText.slice(0, 80))
 
+  // Resilience (A4.9 review fix): a malformed event must not kill the v2
+  // subscription — a later idle must still drive the audit. Mirror the F3
+  // non-skipping setup (skill observed + full gate-line text).
+  const root2b = redProject("audit-observe-v2b")
+  const o2b = makeV2Ctx(root2b)
+  await auditV2def.value.setup(o2b.ctx)
+  await o2b.toolHooks.before[0]({ tool: "skill", sessionID: "s1", agent: "a", messageID: "m1", id: "c1", input: { name: "vibeweaver" } })
+  o2b.bus.emit(new Proxy({ type: "session.status" }, { get(t, k) { if (k === "data") throw new Error("boom"); return t[k] } }))
+  o2b.bus.emit({ type: "session.text.delta", data: { sessionID: "s1", assistantMessageID: "m1", ordinal: 0, delta: "working…\n[Verification Gate] Verifier: direct read | HARD-GATE-1: NO-TEST-NO-DONE=pass | HARD-GATE-2: SCRIPT-ONLY=pass" } })
+  o2b.bus.emit({ type: "session.status", data: { sessionID: "s1", status: { type: "idle" } } })
+  await sleep(150)
+  rec("F4b-audit-v2: subscription survives a malformed event; later idle still audits", existsSync(path.join(root2b, "tests", "gate_audit.md")), existsSync(path.join(root2b, "tests", "gate_audit.md")) ? "audit ran" : "subscription died")
+
   process.env.VIBEWEAVER_AUDIT = "off"
   const root3 = auditLatchedProject("audit-red-off-v2", "s-red")
   const o3 = makeV2Ctx(root3)
   await auditV2def.value.setup(o3.ctx)
   let blockedOff = null
   try {
     await o3.toolHooks.before[0]({ tool: "write", sessionID: "s-red", agent: "a", messageID: "m1", id: "c9", input: { filePath: path.join(root3, "src", "a.js") } })
   } catch (e) {
     blockedOff = e
   }
diff --git a/tests/verification_log.md b/tests/verification_log.md
index d4459a9..b01a7f3 100644
--- a/tests/verification_log.md
+++ b/tests/verification_log.md
@@ -133,10 +133,12 @@ FAIL  S9 JSON-form + sk-proj/sk-ant/github_pat → exit 1 — assert_artifacts.p
 - iter 1 PASS: readme-weaver pass — EN 47→73（结构 15→25、语言 2→18）、ZH 59.3→81.5（结构 15→25、语言 14.3→26.5）；事实更新（mini 不再是 5KB 单文件、APPENDIX §A11、SKILL 682 行/41.8KB、wave6/7 评测数据、oracle 诚实边界）；新增 Usage/Testing/Contributing 章节；命令核对为 repo 真实路径（verify_skill.py / unittest discover / vibeweaver/scripts/*.mjs）；双语结构对齐（evidence: /tmp/rl_repo_en.json、/tmp/rl_repo_zh.json 基线与终版 lint 输出）
 - iter 2 PASS: dsh wave7 移植 — 契约卡 COV-1 追加受信 oracle 条款（src/lib.js + lib/lib.js 同步），README 中英移植说明；unit 35/35；commit 5ded642 已推送（evidence: dsh unit 输出、push ref cac7aa0..5ded642）
 - iter 3 PASS: mini 开源副本同步 + repo 测试设施 — 4 文件（SKILL.md/README_zh/README_en/scripts/vw_check.py）与 repo 逐字节一致；repo 新增 `tests/test_vw_check.py`（unittest 5/5，CI 加 pytest 步骤）；repo push 684f135（evidence: cmp 输出、unittest OK、push ref）
 
 ## Task: wave8 — opencode v2.0 插件兼容（v1+v2 双兼容） | 2026-09-24
 - probe: model-native PASS (tests/probe_vision.png) — Verifier: model-native [image]
 - Baseline verified GREEN — commit 394f86a (`backup: before changes`); `bash script/linux/start.sh` exit 0 → audit_selftest 36 fixtures/0 failures + mutation_sweep 27/27 (evidence: tests/w8-baseline-start.log)
 - iter 1 FAIL: criteria #1/#6 (v2 module surface + schema decode) | diagnosis: both plugins export only a named v1 factory function; the v2 PluginModule schema requires a default export {id, setup} — the breaking change reproduced locally | changed: tests/plugin_compat_test.mjs (RED harness, 10/17 — evidence: tests/w8-compat-red.log)
 - iter 2 PASS: dual-compat plugins implemented — both files now default-export {id, server, setup}; v1 readV1Plugin detect path + v2 PluginModule schema path both honored; shared gate/audit logic with v1↔v2 adapters; audit machine + v2 observation adapters (session.text.delta / tool hooks / session.status idle); harness audit-factory per-fixture fix. Compat 29/29, selftest 36/0/1, sweep 27/27 (evidence: tests/w8-compat-iter1.log, tests/w8-iter1-start.log)
 - iter 3 PASS: real-binary smokes + propagation — v1.18.32 E2E: model write into RED project hit GATE-BLOCKED via the v1 server path (evidence: tests/w8-smoke-v1-gated.log); v2.0.16 binary (isolated HOME) auto-discovered and loaded both plugins with zero load/schema errors and full context (evidence: tests/w8-smoke-v2-list.log); hybrid-bridge partial-ctx guard message verified in v1 smoke (tests/w8-smoke-v1.log); payload propagated via install.sh with diff -q byte-identity (tests/w8-install.log); README/CHANGELOG updated. v2 model-driven E2E environmentally blocked, boundary recorded in D-8.4
+- iter 4 FAIL: criterion #5 (F4b subscription-resilience assertion) | diagnosis: harness asserted gate_audit.md for a trivial session that auditProject legitimately skips; fixture state shows text observed AFTER the malformed event — the subscription survived; assertion setup was wrong, not the fix | changed: tests/plugin_compat_test.mjs (F4b mirrors the F3 non-skipping setup)
+- iter 5 PASS: A4.9 round-1 fixes — Important: per-event try/catch inside both v2 subscription loops (one bad event no longer kills observation); Minors: in-place v2 result mutation with reassignment fallback, observeToolEnd `output` fallback, hook registrations disposed in cleanup, criterion #5 amended via ADR D-8.5 (tool-hook observation channel). Re-verified: compat 30/30, selftest 36/0/1, sweep 27/27, assert 20/20, payload re-propagated byte-identical (evidence: tests/w8-iter5-compat.log, tests/w8-iter5-start.log)
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index 06843ea..f85ea82 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -363,28 +363,32 @@ function createAuditMachine({ directory, core, log }) {
     const t = { tool, t: Date.now() }
     const inp = input && typeof input === "object" ? input : {}
     if (typeof inp.filePath === "string") t.filePath = inp.filePath
     if (typeof inp.command === "string") t.command = inp.command.slice(0, IN_CAP)
     if (typeof inp.name === "string") t.name = inp.name
     sess.tools.push(t)
     if (sess.tools.length > TOOL_CAP) sess.tools = sess.tools.slice(-TOOL_CAP)
     if (tool === "skill" && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
   }
 
-  const observeToolEnd = (sessionID, tool, resultContent) => {
+  const observeToolEnd = (sessionID, tool, result) => {
     if (tool !== "bash" || typeof sessionID !== "string" || !sessionID) return
-    const text =
-      typeof resultContent === "string"
-        ? resultContent
-        : Array.isArray(resultContent)
-          ? resultContent.filter((c) => c && c.type === "text" && typeof c.text === "string").map((c) => c.text).join("\n")
+    // Tool.Result = { output?, content?: string | Content[], metadata? } —
+    // content is the model-visible channel; output is the structured value.
+    const content = result && typeof result === "object" ? result.content : result
+    let text =
+      typeof content === "string"
+        ? content
+        : Array.isArray(content)
+          ? content.filter((c) => c && c.type === "text" && typeof c.text === "string").map((c) => c.text).join("\n")
           : ""
+    if (!text && result && typeof result === "object" && typeof result.output === "string") text = result.output
     if (!text) return
     const sess = touchSession(sessionID)
     for (let i = sess.tools.length - 1; i >= 0; i--) {
       if (sess.tools[i].tool === "bash" && !sess.tools[i].output) {
         sess.tools[i].output = text.slice(0, OUT_CAP)
         break
       }
     }
   }
 
@@ -523,61 +527,79 @@ async function setup(ctx) {
   if (!core) {
     console.error("[vibeweaver-audit] core module not found — audit disabled (set VIBEWEAVER_AUDIT_CORE)")
     return
   }
   const directory = ctx && ctx.location && typeof ctx.location.directory === "string" ? ctx.location.directory : null
   if (!directory || !ctx.tool || typeof ctx.tool.hook !== "function" || !ctx.event || typeof ctx.event.subscribe !== "function") {
     console.error("[vibeweaver-audit] setup: host context lacks ctx.tool.hook/ctx.event.subscribe (opencode v1 hybrid bridge or partial v2 host) — v2 adapter inactive here; on v1 hosts the server adapter provides the audit")
     return
   }
   const m = createAuditMachine({ directory, core, log: (entry) => logToHost(null, entry) })
+  const registrations = []
 
   // Tool observation + RED-latch write gate via the execute.before hook
   // (fires for every tool; the gate only acts on write/edit).
-  await ctx.tool.hook("execute.before", async (event) => {
-    if (!event) return
-    const input = event.input && typeof event.input === "object" ? event.input : {}
-    if (event.tool === "write" || event.tool === "edit") {
-      const msg = m.beforeWrite({
-        tool: event.tool,
-        sessionID: event.sessionID,
-        filePath: typeof input.filePath === "string" ? input.filePath : null,
-      })
-      if (msg) throw new Error(msg)
-    }
-    m.observeToolStart(event.sessionID, event.tool, input)
-  })
+  registrations.push(
+    await ctx.tool.hook("execute.before", async (event) => {
+      if (!event) return
+      const input = event.input && typeof event.input === "object" ? event.input : {}
+      if (event.tool === "write" || event.tool === "edit") {
+        const msg = m.beforeWrite({
+          tool: event.tool,
+          sessionID: event.sessionID,
+          filePath: typeof input.filePath === "string" ? input.filePath : null,
+        })
+        if (msg) throw new Error(msg)
+      }
+      m.observeToolStart(event.sessionID, event.tool, input)
+    })
+  )
   // Bash output capture (v1 got it from tool-part state.output).
-  await ctx.tool.hook("execute.after", async (event) => {
-    if (!event || event.status !== "completed") return
-    m.observeToolEnd(event.sessionID, event.tool, event.result && event.result.content)
-  })
+  registrations.push(
+    await ctx.tool.hook("execute.after", async (event) => {
+      if (!event || event.status !== "completed") return
+      m.observeToolEnd(event.sessionID, event.tool, event.result)
+    })
+  )
 
   const controller = new AbortController()
   void (async () => {
     try {
       for await (const event of ctx.event.subscribe({ signal: controller.signal })) {
-        if (!event || typeof event.type !== "string") continue
-        const data = event.data && typeof event.data === "object" ? event.data : {}
-        const sessionID = typeof data.sessionID === "string" ? data.sessionID : null
-        if (event.type === "session.text.delta" && sessionID) {
-          m.observeTextDelta(sessionID, data.assistantMessageID, data.delta)
-        } else if (event.type === "session.message.content.updated" && sessionID) {
-          m.observeFullContent(sessionID, data.messageID, data.content)
-        } else if (event.type === "session.skill.activated" && sessionID) {
-          m.observeSkill(sessionID, data.name)
-        } else if (event.type === "session.status" && sessionID && data.status && data.status.type === "idle") {
-          await m.handleIdle(sessionID)
+        try {
+          if (!event || typeof event.type !== "string") continue
+          const data = event.data && typeof event.data === "object" ? event.data : {}
+          const sessionID = typeof data.sessionID === "string" ? data.sessionID : null
+          if (event.type === "session.text.delta" && sessionID) {
+            m.observeTextDelta(sessionID, data.assistantMessageID, data.delta)
+          } else if (event.type === "session.message.content.updated" && sessionID) {
+            m.observeFullContent(sessionID, data.messageID, data.content)
+          } else if (event.type === "session.skill.activated" && sessionID) {
+            m.observeSkill(sessionID, data.name)
+          } else if (event.type === "session.status" && sessionID && data.status && data.status.type === "idle") {
+            await m.handleIdle(sessionID)
+          }
+        } catch {
+          /* one bad event must not kill observation — fail-safe is the audit's whole point */
         }
       }
     } catch {
       /* stream closed/aborted — observation is advisory, never crash */
     }
   })()
-  return () => controller.abort()
+  return () => {
+    controller.abort()
+    for (const r of registrations) {
+      try {
+        if (r && typeof r.dispose === "function") void r.dispose()
+      } catch {
+        /* disposal best-effort; the v2 host also scopes registrations to the plugin */
+      }
+    }
+  }
 }
 
 export default {
   id: "vibeweaver-audit",
   server,
   setup,
 }
diff --git a/vibeweaver-gate.js b/vibeweaver-gate.js
index a3da018..3e7d602 100644
--- a/vibeweaver-gate.js
+++ b/vibeweaver-gate.js
@@ -265,25 +265,45 @@ async function logToHost(appLike, entry) {
   }
   try {
     console.error(`[${entry.service}] ${entry.level}: ${entry.message}`)
   } catch {
     /* never crash */
   }
 }
 
 // Append warning notes to a v2 tool result (Tool.Result =
 // { output?, content?: string | Content[], metadata? }). Content is the
-// model-visible channel; metadata is the fallback.
+// model-visible channel; metadata is the fallback. In-place mutation first
+// (a host that captured the result reference before dispatch still sees the
+// note); reassignment as the fallback for frozen/readonly results.
 function appendNotesToV2Result(event, notes) {
   const text = notes.join("\n")
   const result = event.result
   if (!result || typeof result !== "object") return
+  try {
+    if (typeof result.content === "string") {
+      result.content = result.content + "\n" + text
+      return
+    }
+    if (Array.isArray(result.content)) {
+      result.content.push({ type: "text", text })
+      return
+    }
+    if (result.metadata && typeof result.metadata === "object") {
+      result.metadata.vibeweaverGate = text
+      return
+    }
+    result.metadata = { vibeweaverGate: text }
+    return
+  } catch {
+    /* readonly/frozen result — fall back to reassignment */
+  }
   if (typeof result.content === "string") {
     event.result = { ...result, content: result.content + "\n" + text }
   } else if (Array.isArray(result.content)) {
     event.result = { ...result, content: [...result.content, { type: "text", text }] }
   } else {
     event.result = { ...result, metadata: { ...(result.metadata || {}), vibeweaverGate: text } }
   }
 }
 
 // v2 idle detection: v1 emits "session.idle"; v2 emits "session.status"
@@ -325,47 +345,58 @@ async function server({ client, directory }) {
 }
 
 // ---------- opencode v2 adapter ----------
 
 async function setup(ctx) {
   const directory = ctx && ctx.location && typeof ctx.location.directory === "string" ? ctx.location.directory : null
   if (!directory || !ctx.tool || typeof ctx.tool.hook !== "function" || !ctx.event || typeof ctx.event.subscribe !== "function") {
     console.error("[vibeweaver-gate] setup: host context lacks ctx.tool.hook/ctx.event.subscribe (opencode v1 hybrid bridge or partial v2 host) — v2 adapter inactive here; on v1 hosts the server adapter provides the gate")
     return
   }
-  await ctx.tool.hook("execute.after", async (event) => {
+  const registration = await ctx.tool.hook("execute.after", async (event) => {
     if (!event || !GATED_TOOLS.has(event.tool)) return
     // v1 parity: tool.execute.after fires only for successful executions.
     if (event.status !== "completed") return
     const input = event.input
     const filePath = input && typeof input === "object" && typeof input.filePath === "string" ? input.filePath : null
     const r = gateCheckWrite(directory, filePath)
     if (r && r.block) throw new Error(r.block)
     if (r && r.notes) appendNotesToV2Result(event, r.notes)
   })
   const controller = new AbortController()
   void (async () => {
     try {
       for await (const event of ctx.event.subscribe({ signal: controller.signal })) {
-        if (!v2EventIsIdle(event)) continue
-        const r = gateIdleCheck(directory)
-        if (r) {
-          await logToHost(null, {
-            service: "vibeweaver-gate",
-            level: "warn",
-            message: "Session idle with RED verification gate",
-            extra: { blocking: r.blocking },
-          })
+        try {
+          if (!v2EventIsIdle(event)) continue
+          const r = gateIdleCheck(directory)
+          if (r) {
+            await logToHost(null, {
+              service: "vibeweaver-gate",
+              level: "warn",
+              message: "Session idle with RED verification gate",
+              extra: { blocking: r.blocking },
+            })
+          }
+        } catch {
+          /* one bad event must not kill the idle re-check */
         }
       }
     } catch {
       /* stream closed/aborted — idle re-check is advisory, never crash */
     }
   })()
-  return () => controller.abort()
+  return () => {
+    controller.abort()
+    try {
+      if (registration && typeof registration.dispose === "function") void registration.dispose()
+    } catch {
+      /* disposal best-effort; the v2 host also scopes registrations to the plugin */
+    }
+  }
 }
 
 export default {
   id: "vibeweaver-gate",
   server,
   setup,
 }
