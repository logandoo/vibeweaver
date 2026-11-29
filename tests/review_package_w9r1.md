# Scoped Re-Review Package — wave9 fix round 1

## Open findings from round 1 (verdict each: ADDRESSED / NOT ADDRESSED; flag NEW breakage in fix diff only)
- Critical/Bugs: mid-phase audits consume the C8 one-shot — latch never engages for mid-task forbidden commands
- Important/Bugs: repeat detector misses block periods outside LOOP_GROUP_SIZES (5-line stanza evades)
- Important/Bugs: false positives on legitimate repeated long lines (separator/log lines x3)
- Important/Compliance: criterion 7 memory missing (handled at wave end — verify at completion)
- Minor/Bugs: budget burns on no-op interventions (interventions counted when APIs absent)
- Minor/Compliance: 4th+ episodes entirely silent after exhaustion
- Minor/Bugs: unsalted djb2 hashCommand collision risk
- Minor/Bugs: 96-char floor delays cold-start detection
- Minor/Compliance: triplicated state.roots[root] guard in runAudit

## git diff --stat 8f9bb46..HEAD
 COMPLETION_GATE.md               |   20 +-
 scripts/audit_selftest.mjs       |   23 +
 scripts/vibeweaver-audit-core.js |    6 +-
 tests/acceptance.md              |    2 +-
 tests/decisions.md               |   14 +
 tests/gate_audit.md              |   47 +-
 tests/plugin_compat_test.mjs     |   37 +-
 tests/review_package_w9.md       | 1003 ++++++++++++++++++++++++++++++++++++++
 tests/w9-iter4-start.log         |   17 +
 tests/w9-iter5-start.log         |  125 +++++
 tests/w9-iter6-start.log         |  125 +++++
 vibeweaver-audit.js              |  108 ++--
 12 files changed, 1430 insertions(+), 97 deletions(-)

## git diff -U10 8f9bb46..HEAD
diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index e9c83d9..b71af1e 100644
--- a/COMPLETION_GATE.md
+++ b/COMPLETION_GATE.md
@@ -366,38 +366,42 @@ AUDIT: BAD=n UNCERTAIN=n escalate=true|false reasons=[BAD,UNCERTAIN,HIGH-RISK,SA
    verdicts to catch ritual compliance — reviewer cost is the price).
 
 **Scope discipline:** sessions that never loaded the vibeweaver skill are
 not audited (subagent reviewers, unrelated chats) — silent. Doc-only tasks
 emit the gate line with `na`/`no` values; the audit accepts those claims at
 face value (no artifact demanded). Disable per-run: `VIBEWEAVER_AUDIT=off`.
 
 **Loop-guard (degenerate-generation watchdog):** the same text observation
 channel also watches for runaway output, independent of the artifact audit.
 Two shapes, detected the moment they emerge from the assistant text stream:
-(a) an identical line-group repeated ≥3× consecutively at the tail
-(line-aligned, any block period); (b) a trailing run of ≥12 bare tokens
-stepping +1 — integers (`1,2,…,179`) or bijective base-26 letters
+(a) an identical line-group repeating at the tail — period derived from the
+data (any block period), multi-line groups at ≥3×; a single repeated line
+needs ≥4× and punctuation-only separator lines are ignored (identical
+banner/log lines ×3 are legitimate codegen); (b) a trailing run of ≥12 bare
+tokens stepping +1 — integers (`1,2,…,179`) or bijective base-26 letters
 (`a,b,…,kf`). On trigger the plugin interrupts the session (v1
 `session.abort` / v2 `session.interrupt({continue:false})`) and posts a
 corrective prompt naming the pattern (restate the task in one line + the
 single next concrete step). One intervention per degeneration episode
-(re-arms only after clean text), budget 2 per session (3rd = log-only,
-config `loopGuardMaxInterventions` in `audit.json`). Near-misses are
-excluded by construction: numbered lists with content (`1. step`) are not
-bare tokens, a 2× repetition is below the 3× bar. Disable per-run:
+(re-arms only after clean text), budget 2 per session (further episodes are
+log-only, config `loopGuardMaxInterventions` in `audit.json`). Near-misses
+are excluded by construction: numbered lists with content (`1. step`) are
+not bare tokens; a 2× repetition is below the bar. Disable per-run:
 `VIBEWEAVER_LOOPGUARD=off`.
 
 **C8 self-clearing rule:** a forbidden raw command (C8) flags only ONCE per
 project root (command-hash dedup, persisted in `.vibeweaver/audit-state.json`
 `c8Flagged`). Immutable session history can never pin a session in a
 permanent RED latch — the latch clears on the next GREEN audit; every NEW
-distinct forbidden command still flags.
+distinct forbidden command still flags. The dedup is persisted only by the
+FINAL audit: a mid-phase warning never consumes the one-shot, so a forbidden
+command run mid-task still latches when the completion audit lands.
 
 **Config lives OUTSIDE the agent's write scope:** global only —
 `~/.config/opencode/vibeweaver/audit.json` (overrides DEFAULTS:
 `samplingRate` · `escOnUncertain` · `escOnHighRisk` · `forbiddenRaw`).
 A project-local `.vibeweaver/audit.json` is DELIBERATELY IGNORED — the agent
 can write it, and a model under prompt injection would use it to disable its
 own auditor (the optimizer must never have write access to its own objective
 function).
 
 **Known boundaries (by design, not bugs):** the audit proves tokens, files
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index 2b2e812..e3eb867 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -567,20 +567,43 @@ const baseTools = () => [
   await emit("session.idle", { sessionID: "ses_t22" })
   const st2 = JSON.parse(readFileSync(sp, "utf8")).roots[root]
   const cleared = st2.red == null
   const writeAfter = cleared ? await tryWrite(plugin, root, "src/y.ts", "ses_t22") : "still latched"
   rec("T22 latch self-clears on the next GREEN audit (no env-off, no state surgery)", cleared && writeAfter === true, cleared ? `cleared; c8Flagged=${(st2.c8Flagged || []).length}` : "still latched — dedup broken")
 }
 
 // =====================================================================
 
 
+// ---- T23: a forbidden command run MID-TASK (before the completion marker)
+// must still latch at the final audit — the mid-phase warn must NOT consume
+// the C8 one-shot (wave9 review Critical regression fixture)
+{
+  const root = newFixture("t23-midthenfinal")
+  scaffoldComplete(root)
+  initGit(root, false)
+  write(root, "tests/verification_log.md", readFileSyncSafe(path.join(root, "tests/verification_log.md")) + "\n")
+  const plugin = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: root })
+  const emit = (type, props) => plugin.event({ event: { type, properties: props } })
+  await emit("message.part.updated", { sessionID: "ses_t23", part: { id: "k1", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
+  await emit("message.part.updated", { sessionID: "ses_t23", part: { id: "t0", type: "text", text: "working on it, no completion marker yet" } })
+  await emit("message.part.updated", { sessionID: "ses_t23", part: { id: "b1", type: "tool", tool: "bash", state: { status: "completed", input: { command: "pkill -f uvicorn" }, output: "" } } })
+  await emit("session.idle", { sessionID: "ses_t23" })
+  const sp = path.join(root, ".vibeweaver", "audit-state.json")
+  const st1 = JSON.parse(readFileSync(sp, "utf8")).roots[root] || {}
+  rec("T23 mid-phase warns but neither latches nor persists dedup", st1.red == null && !(Array.isArray(st1.c8Flagged) && st1.c8Flagged.length), `red=${JSON.stringify(st1.red)} flagged=${(st1.c8Flagged || []).length}`)
+  await emit("message.part.updated", { sessionID: "ses_t23", part: { id: "t1", type: "text", text: cleanSessionText() } })
+  await emit("session.idle", { sessionID: "ses_t23" })
+  const st2 = JSON.parse(readFileSync(sp, "utf8")).roots[root] || {}
+  rec("T23 the final audit still latches the mid-task forbidden command", !!st2.red && Array.isArray(st2.c8Flagged) && st2.c8Flagged.length === 1, `red=${JSON.stringify(st2.red)} flagged=${(st2.c8Flagged || []).length}`)
+}
+
 // =====================================================================
 // T16-T19 — RED latch is SESSION-SCOPED (deadlock regression, 2026-08-21)
 // =====================================================================
 
 async function latchRed(plugin, sessionId, root) {
   const emit = (type, props) => plugin.event({ event: { type, properties: props } })
   await emit("message.part.updated", { sessionID: sessionId, part: { id: "k1", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
   await emit("message.part.updated", { sessionID: sessionId, part: { id: "t1", type: "text", text: "Verifier: mm-sensor [image]\n[Verification Gate] Verifier: mm-sensor [image] | Loop executed: yes | Iterations: 1 | assert_artifacts.py: pass=13/fail=0 | covenant_recall: pass | memory_gate: pass | HARD-GATE-1: NO-TEST-NO-DONE=pass | HARD-GATE-2: SCRIPT-ONLY=pass" } })
   await emit("session.idle", { sessionID: sessionId })
 }
diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
index b6dcd3e..cad6518 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -137,25 +137,23 @@ function runAssert(root) {
 }
 
 export function isForbiddenCommand(cmd, forbiddenRaw = DEFAULTS.forbiddenRaw) {
   if (typeof cmd !== "string") return false
   return forbiddenRaw.some((re) => re.test(cmd))
 }
 
 // Stable short hash for a raw command string — used by C8 dedup so the same
 // forbidden command is flagged only ONCE per project root (a latch must be
 // self-clearable; re-flagging immutable history on every audit would pin the
-// session forever).
+// session forever). sha1 slice: collision risk negligible at the 100-entry cap.
 export function hashCommand(cmd) {
-  let h = 5381
-  for (let i = 0; i < cmd.length; i++) h = ((h << 5) + h + cmd.charCodeAt(i)) | 0
-  return (h >>> 0).toString(36)
+  return crypto.createHash("sha1").update(cmd).digest("hex").slice(0, 12)
 }
 
 export function hashSession(sessionID, salt) {
   const h = crypto.createHash("sha256").update(`${salt}::${sessionID}`).digest()
   return h.readUInt32BE(0) % 100
 }
 
 // ---------------- triage core ----------------
 
 function check(checks, id, name, v, evidence) {
diff --git a/tests/acceptance.md b/tests/acceptance.md
index bf9d06b..5083584 100644
--- a/tests/acceptance.md
+++ b/tests/acceptance.md
@@ -1,14 +1,14 @@
 > cap=5  stall=3×
 
 # Acceptance Criteria — wave9: v1 启动噪音修复 + C8 自锁修复 + 生成退化 loop-guard | 2026-09-24
 
 Task (user): (1) v1 opencode 在任意项目启动时针对两个插件报 "host context lacks ctx.tool.hook/ctx.event.subscribe"——修复；(2) 模型输出退化（同段反复生成 / 无意义 echo 序列）时尽早识别、停止并自动纠正。
 
 1. v1 混合桥静默降级：v1（含 1.18.32 混合桥）下 setup 不再产生任何 console 输出；仅当 host 提供了 `location` 但缺 `tool.hook`/`event.subscribe`（真实的残缺 v2 host）时保留一行 warn。真机 smoke：全新项目启动 v1 无红色错误行。
 2. C8 自锁修复：同一禁用命令字符串在同一 project root 只 flag 一次（持久化去重于 `.vibeweaver/audit-state.json`）；锁存可在后续 GREEN final audit 自解（无需 VIBEWEAVER_AUDIT=off、无需手工改状态）；新的/不同的禁用命令仍会 flag；audit_selftest 36 fixtures + mutation_sweep 27 保持绿，新增去重 fixture。
-3. 退化检测（loop-guard）：共享 audit machine 增量检测 (a) 尾部同一块（32–2048 字符）连续重复 ≥3 次；(b) 末尾 ≥12 行裸 token 构成 +1 序列（整数、或双十进制字母 a..z,aa..kf）。
+3. 退化检测（loop-guard）：共享 audit machine 在每次文本观察时做有界尾部扫描，检测 (a) 尾部同一行组连续重复——周期按数据推导（任意块周期 ≤192 行；多行块 ≥3×；单行需 ≥4× 且豁免纯标点分隔线）；(b) 末尾 ≥12 行裸 token 构成 +1 序列（整数、或双十进制字母 a..z,aa..kf）。（按 A4.9 评审调优，ADR D-9.2）
 4. 停止+自动纠正：触发后 v1 调 `client.session.abort` 随后 `client.session.prompt` 发送纠正指令；v2 调 `ctx.session.interrupt({continue:false})` 随后 `ctx.session.prompt`；纠正文案命名所检模式；每会话 ≤2 次干预，第 3 次仅记录不再打断。
 5. 误报守卫：编号列表（"1. 步骤"）、普通重复 2× 段落、正常代码不触发；`VIBEWEAVER_LOOPGUARD=off` 时完全不干预。
 6. 回归全绿：`bash script/linux/start.sh`（selftest 36 + sweep 27 + compat 38+）exit 0；harness 新增 G 段覆盖 G1–G8（counter/字母序列/块重复触发，编号列表/2× 重复/off 不触发，v1+v2 干预 API 调用断言，干预上限断言）。
 7. 文档：README 兼容性章节增 loop-guard 说明；CHANGELOG wave9 条目；COMPLETION_GATE AUDIT 段补 loop-guard 能力；memory 更新（fix ⏳ + 设计 ADR）。
 8. 证据：全部测试输出落盘 tests/；wave9 条目入 verification_log.md。
diff --git a/tests/decisions.md b/tests/decisions.md
index 6b3a77d..9ae607f 100644
--- a/tests/decisions.md
+++ b/tests/decisions.md
@@ -42,10 +42,24 @@ options: (a) keep retrying with longer windows (b) run opencode2 against the use
 chosen: (c) — (b) risks migrating/corrupting the user's real 25GB session DB (Class-E, never); (a) burns wall-clock on an environmental bootstrap issue unrelated to plugin code
 why: v2 verification stands on three independent legs: (1) the real v2.0.16 binary auto-discovers and loads BOTH plugins from ~/.config/opencode/plugins with zero load/SchemaError entries (tests/w8-smoke-v2-list.log + serve log lines), the exact failure mode of the breaking change disproven; (2) tests/plugin_compat_test.mjs 29/29 checks simulate the released v2.0.16 loader schema + adapter hook/event shapes 1:1 (shapes taken from published @opencode/plugin@2.0.16 dist + packages/core source at tag v2.0.16); (3) v1 real E2E proves the gate fires end-to-end (GATE-BLOCKED on hello.js)
 revisit-if: the user installs opencode2 with a working provider — then run: cd <gated project> && opencode2 run "write hello.js with content x" and expect GATE-BLOCKED
 
 ## D-8.5 | 2026-09-24 | wave8 iter 4 — acceptance #5 amendment (A4.9 review compliance finding)
 trigger: A4.9 reviewer flagged criterion #5 as partially satisfied — it named `session.tool.called`/`session.tool.success` as the tool-observation channel, but the implementation observes tools via `ctx.tool.hook("execute.before"/"execute.after")`
 options: (a) subscribe to session.tool.* events instead (b) amend the criterion to the implemented channel
 chosen: (b) — the tool-hook channel carries the same information (tool name, input, sessionID, result) with a guaranteed schema from the released adapter types, while session.tool.* event payloads are less documented; no behavior change, criterion text corrected
 why: mid-loop criterion edits require an explicit ADR in AUTO; the observation pipeline's audit-relevant outputs (sess.tools records, skillLoaded, bash output) are identical
 revisit-if: v2 tool hooks prove to fire for a narrower tool set than session.tool.* events — then subscribe to both
+
+## D-9.1 | 2026-09-24 | wave9 approach
+trigger: where the degenerate-generation guard should live and how it intervenes (Design Gate A — new feature)
+options: (a) inside the shared audit machine + adapter interrupt/prompt (b) a separate watchdog plugin (c) warn-only, no interrupt (d) fuzzy token-level entropy analysis
+chosen: (a) — the audit machine already buffers per-session text on both versions; v1 client.session.abort/prompt and v2 ctx.session.interrupt/prompt are verified APIs; exact structural detectors (line-group repeat, bare-token +1 sequence) cover the reported cases with near-zero false positives
+why: (b) duplicates the observation pipeline; (c) fails the "停止然后自动纠正" requirement; (d) heavier and FP-prone — deferred
+revisit-if: real-world false positives appear — then tighten patterns or move to per-project opt-in
+
+## D-9.2 | 2026-09-24 | wave9 iter 4 — loop-guard tuning per A4.9 review
+trigger: A4.9 reviewer found (i) any block period outside a fixed size list evades (5-line stanza), (ii) g=1 ≥16-char line ×3 false-fires on separator/log lines
+options: (a) keep fixed list + 3× bar (b) data-derived period scan + raised single-line bar
+chosen: (b) — period derived from the tail lines (last-line occurrence filter, p ≤ 192); multi-line groups ≥3×; single-line period requires a 4th copy AND at least one letter/digit (punctuation-only separators ignored); criterion #3 amended to match
+why: the fixed list provably missed real loops while firing on legitimate codegen; the derived scan is exact for line-aligned blocks and cheaper (occurrence-filtered candidates)
+revisit-if: non-line-aligned repetition (single-line streaming without newlines) proves common — then add a char-level suffix-period path
diff --git a/tests/plugin_compat_test.mjs b/tests/plugin_compat_test.mjs
index c660096..4a0c7b0 100644
--- a/tests/plugin_compat_test.mjs
+++ b/tests/plugin_compat_test.mjs
@@ -448,26 +448,28 @@ function makeV1SpyClient() {
       },
     },
   }
 }
 async function newAuditV1WithClient(root, client) {
   const loaded = await loadAsV1(auditMod, { client, directory: root }, "vibeweaver-audit")
   return loaded.hooks[0]
 }
 const INTRO = "Working on the feature now. Let me write the implementation step by step, starting with the module skeleton and the imports.\n"
 // Feed one cumulative-updating text part, mirroring real v1 streaming.
-async function feedCumulative(hooks, sessionID, chunks) {
-  let text = INTRO
+// Pass a shared `state` object to keep one continuous buffer across calls.
+async function feedCumulative(hooks, sessionID, chunks, state) {
+  let text = state ? state.text : INTRO
   for (const c of chunks) {
     text += c
     await hooks.event({ event: { type: "message.part.updated", properties: { sessionID, part: { id: "t1", type: "text", text } } } })
   }
+  if (state) state.text = text
 }
 const seqChunks = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String(from + i) + "\n")
 const letterChunks = (letters) => letters.map((l) => l + "\n")
 const BLOCK = "function foo() {\n  return computeValue(x)\n}\n"
 
 {
   // G1 — bare integer echo 1..16 triggers abort + corrective prompt (v1)
   const root = redProject("loop-g1")
   const { client, calls } = makeV1SpyClient()
   const hooks = await newAuditV1WithClient(root, client)
@@ -490,20 +492,51 @@ const BLOCK = "function foo() {\n  return computeValue(x)\n}\n"
 }
 {
   // G3 — identical code block repeated 4x triggers (v1)
   const root = redProject("loop-g3")
   const { client, calls } = makeV1SpyClient()
   const hooks = await newAuditV1WithClient(root, client)
   await feedCumulative(hooks, "s1", [BLOCK, BLOCK, BLOCK, BLOCK])
   await sleep(80)
   rec("G3-loopguard-v1: 4x repeated code block triggers interrupt", calls.abort.length === 1, `abort=${calls.abort.length}`)
 }
+{
+  // G3b — a 5-line stanza repeated 3x (period NOT in any fixed list) triggers (v1)
+  const root = redProject("loop-g3b")
+  const { client, calls } = makeV1SpyClient()
+  const hooks = await newAuditV1WithClient(root, client)
+  const stanza = "if (x > 0) {\n  const y = compute(x)\n  log(y)\n  return y * 2\n}\n"
+  await feedCumulative(hooks, "s1", [stanza, stanza, stanza])
+  await sleep(80)
+  rec("G3b-loopguard-v1: 3x repeated 5-line stanza triggers interrupt (any period)", calls.abort.length === 1, `abort=${calls.abort.length}`)
+}
+{
+  // G4b — separator/banner lines x3 and a single code line x3 do NOT trigger; x4 of a real code line DOES (v1)
+  const root = redProject("loop-g4b")
+  const { client, calls } = makeV1SpyClient()
+  const hooks = await newAuditV1WithClient(root, client)
+  const st = { text: "" }
+  const sep = "# ============================================================\n"
+  await feedCumulative(hooks, "s1", [sep, sep, sep], st)
+  await sleep(60)
+  const afterSep = calls.abort.length
+  await feedCumulative(hooks, "s1", ["const ready = true\n", "const ready = true\n", "const ready = true\n"], st)
+  await sleep(60)
+  const after3 = calls.abort.length
+  await feedCumulative(hooks, "s1", ["const ready = true\n"], st)
+  await sleep(60)
+  rec(
+    "G4b-loopguard-v1: separator x3 + code line x3 clean; code line x4 triggers",
+    afterSep === 0 && after3 === 0 && calls.abort.length === 1,
+    `sep=${afterSep} x3=${after3} x4=${calls.abort.length}`
+  )
+}
 {
   // G4 — numbered list with content (near-miss) does NOT trigger (v1)
   const root = redProject("loop-g4")
   const { client, calls } = makeV1SpyClient()
   const hooks = await newAuditV1WithClient(root, client)
   await feedCumulative(hooks, "s1", ["1. alpha\n", "2. beta\n", "3. gamma\n", "4. delta\n", "5. epsilon\n", "6. zeta\n", "7. eta\n", "8. theta\n", "9. iota\n", "10. kappa\n", "11. lambda\n", "12. mu\n", "13. nu\n", "14. xi\n"])
   await sleep(80)
   rec("G4-loopguard-v1: numbered list with content does not interrupt", calls.abort.length === 0, `abort=${calls.abort.length}`)
 }
 {
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index 3ceaa7b..e16624a 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -162,50 +162,69 @@ async function logToHost(appLike, entry) {
 // Two degeneration shapes, detected incrementally from the assistant text
 // stream (same channel the audit already observes — no model cooperation):
 //   (a) identical line-group repeated >=3x consecutively at the tail
 //       (line-aligned, so any block period is caught);
 //   (b) a trailing run of >= LOOP_SEQ_MIN bare tokens stepping +1 —
 //       integers (1,2,…,179) or bijective base-26 letters (a,b,…,kf).
 // On trigger the host adapter interrupts the session and posts a corrective
 // prompt (budgeted per session; exhausted = log-only, never thrash).
 // Disable: VIBEWEAVER_LOOPGUARD=off. Budget override: audit.json
 // loopGuardMaxInterventions (config stays outside the agent's write scope).
-const LOOP_GROUP_SIZES = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128]
 const LOOP_SEQ_MIN = 12
-const LOOP_TAIL_SCAN = 6144
+const LOOP_TAIL_SCAN = 6656
 const LOOP_MAX_INTERVENTIONS_DEFAULT = 2
 
 function lettersToIndex(s) {
   let n = 0
   for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 96)
   return n
 }
 
 // Pure detector (also unit-tested directly). Returns { kind, pattern } | null.
-// Runs on every text observation: the scan is bounded to the last 6KB, so
-// per-delta cost stays flat — no growth gate, an echo is caught the moment
-// its 12th token / 3rd copy lands (a gate would miss sequences that STOP
-// between checkpoints).
+// Runs on every text observation: the scan is bounded to the tail, so
+// per-delta cost stays flat — an echo is caught the moment its 12th token /
+// 3rd copy lands.
 function loopFinding(text) {
-  if (!text || text.length < 96) return null
+  if (!text || text.length < 48) return null
   const tail = text.slice(-LOOP_TAIL_SCAN)
   const lines = tail.split("\n")
   // a trailing newline yields a spurious empty final element that would
   // break line-group alignment — strip at most that one artifact
   if (lines.length && lines[lines.length - 1] === "") lines.pop()
-  for (const g of LOOP_GROUP_SIZES) {
-    if (lines.length < g * 3) continue
-    const a = lines.slice(-g).join("\n")
-    if (a.trim().length < 16) continue
-    const b = lines.slice(-2 * g, -g).join("\n")
-    const c = lines.slice(-3 * g, -2 * g).join("\n")
-    if (a === b && b === c) return { kind: "repeat", pattern: a.trim().replace(/\s+/g, " ").slice(0, 80) }
+  // A) suffix-period repeat: the last 3p lines are ONE line-group repeated
+  // ×3 — period p derived from the data (any block period ≤192 lines), not
+  // from a fixed size list. The last line must re-occur at −p and −2p for a
+  // period-p repeat, so nearly every candidate early-exits on one compare.
+  if (lines.length >= 3) {
+    const last = lines[lines.length - 1]
+    const pMax = Math.min(192, Math.floor(lines.length / 3))
+    for (let p = 1; p <= pMax; p++) {
+      if (lines[lines.length - 1 - p] !== last || lines[lines.length - 1 - 2 * p] !== last) continue
+      let ok = true
+      for (let i = lines.length - p; i < lines.length; i++) {
+        if (lines[i] !== lines[i - p] || lines[i] !== lines[i - 2 * p]) {
+          ok = false
+          break
+        }
+      }
+      if (!ok) continue
+      const group = lines.slice(-p)
+      const flat = group.join("\n").trim()
+      if (flat.length < 16) continue
+      if (p === 1) {
+        // single-line echo: bar raised — require a 4th copy AND real content
+        // (identical separator/log lines ×3 are legitimate codegen).
+        if (!/[\p{L}\p{N}]/u.test(last)) continue
+        if (lines.length < 4 || lines[lines.length - 4] !== last) continue
+      }
+      return { kind: "repeat", pattern: flat.replace(/\s+/g, " ").slice(0, 80) }
+    }
   }
   const tokens = lines.map((l) => l.trim()).filter((l) => l.length > 0)
   if (tokens.length >= LOOP_SEQ_MIN) {
     const run = tokens.slice(-LOOP_SEQ_MIN)
     if (run.every((l) => /^-?\d{1,10}$/.test(l))) {
       const nums = run.map((l) => parseInt(l, 10))
       let ok = true
       for (let i = 1; i < nums.length; i++)
         if (nums[i] - nums[i - 1] !== 1) {
           ok = false
@@ -365,83 +384,84 @@ function createAuditMachine({ directory, core, log, onDegenerate }) {
       sessionID,
       sessionText: sess.text,
       tools: sess.tools,
       skillLoaded: loaded,
       phase,
       config: readConfig(),
       priorFlagged,
     })
     if (audit.skipped) return null
     if (!state.roots[root]) state.roots[root] = {}
-    if (Array.isArray(audit.newlyFlagged) && audit.newlyFlagged.length) {
+    if (phase === "final" && Array.isArray(audit.newlyFlagged) && audit.newlyFlagged.length) {
       // C8 dedup persistence — the same forbidden command never flags twice
       // for this root, so a latch stays self-clearable on later GREEN audits.
+      // FINAL phase only: a mid-phase warn must NOT consume the one-shot —
+      // otherwise a forbidden command run mid-task would be persisted before
+      // the latching final audit ever sees it, and the latch never engages.
       state.roots[root].c8Flagged = [...new Set([...priorFlagged, ...audit.newlyFlagged])].slice(-100)
     }
     const packets = makePackets(audit, sess)
-    if (!state.roots[root]) state.roots[root] = {}
     const releases = Array.isArray(state.roots[root].redReleases) ? state.roots[root].redReleases : []
     const footer = releases.map(
       (r) =>
         `- ${new Date(r.ts).toISOString()} released: latched RED (BAD=${r.bad == null ? "?" : r.bad}, session ${r.from}) → cleared via ${r.reason} (via ${r.via}, by ${r.by})`
     )
     const report = buildReport(audit, sessionID, packets, footer)
     try {
       if (!existsSync(path.join(root, "tests"))) mkdirSync(path.join(root, "tests"), { recursive: true })
       writeFileSync(path.join(root, "tests", AUDIT_FILE), report)
     } catch {
       /* report best-effort */
     }
-    if (!state.roots[root]) state.roots[root] = {}
     if (phase === "final")
       state.roots[root].red = audit.red
         ? { sessionID, ts: Date.now(), bad: audit.bad }
         : null
     state.roots[root].lastSession = sessionID
     flush()
     return { audit, report }
   }
 
   // Degenerate-generation check (loop-guard) — runs on every text
   // observation once the buffer grew enough; detection is a bounded tail
   // scan, never on the whole buffer. Never throws.
   const maybeLoopCheck = (sessionID) => {
     try {
       if (process.env.VIBEWEAVER_LOOPGUARD === "off") return
       if (typeof onDegenerate !== "function") return
       const sess = state.sessions[sessionID]
       if (!sess) return
-      if (!sess.loopGuard) sess.loopGuard = { interventions: 0, exhausted: false, armed: true }
+      if (!sess.loopGuard) sess.loopGuard = { interventions: 0, armed: true }
       const lg = sess.loopGuard
       const finding = loopFinding(sess.text)
       // one intervention per degeneration EPISODE: after firing, stay
       // disarmed while the same pattern still sits at the tail (the
       // interrupt stops generation; the remaining history must not
       // re-trigger). Re-arm only after a clean observation.
       if (!finding) {
         lg.armed = true
         return
       }
       if (!lg.armed) return
       lg.armed = false
       const cfg = readConfig()
       const maxInterventions = Number.isFinite(cfg.loopGuardMaxInterventions) ? cfg.loopGuardMaxInterventions : LOOP_MAX_INTERVENTIONS_DEFAULT
       if (lg.interventions >= maxInterventions) {
-        if (!lg.exhausted) {
-          lg.exhausted = true
-          void log({
-            service: "vibeweaver-loopguard",
-            level: "warn",
-            message: `degenerate generation detected again (${finding.kind}: ${finding.pattern}) but the intervention budget is exhausted (${maxInterventions}/session) — leaving the session alone`,
-            extra: { sessionID, finding },
-          })
-        }
+        // budget exhausted: never interrupt again, but log every NEW episode
+        // (armed semantics guarantee this is a distinct episode, not the
+        // same tail re-flagged)
+        void log({
+          service: "vibeweaver-loopguard",
+          level: "info",
+          message: `degenerate generation detected (${finding.kind}: ${finding.pattern}) — intervention budget exhausted (${maxInterventions}/session), not interrupting`,
+          extra: { sessionID, finding },
+        })
         return
       }
       lg.interventions++
       void log({
         service: "vibeweaver-loopguard",
         level: "warn",
         message: `degenerate generation detected (${finding.kind}: ${finding.pattern}) — interrupting and posting a corrective prompt (${lg.interventions}/${maxInterventions})`,
         extra: { sessionID, finding },
       })
       void Promise.resolve(onDegenerate(sessionID, finding, lg.interventions, maxInterventions)).catch(() => {})
@@ -619,35 +639,39 @@ async function server({ client, directory }) {
   if (!core) {
     // fail-safe: never crash opencode; the audit just stays silent
     console.error("[vibeweaver-audit] core module not found — audit disabled (set VIBEWEAVER_AUDIT_CORE)")
     return {}
   }
   const m = createAuditMachine({
     directory,
     core,
     log: (entry) => logToHost(client && client.app, entry),
     // loop-guard intervention (v1): stop the runaway generation, then resume
-    // with a corrective user message. API failures are swallowed — the
-    // loop-guard is best-effort and must never break the hook.
-    onDegenerate: async (sessionID, finding) => {
-      try {
-        if (client && client.session && typeof client.session.abort === "function") await client.session.abort({ path: { id: sessionID } })
-      } catch {
-        /* best-effort */
-      }
-      try {
-        if (client && client.session && typeof client.session.prompt === "function")
-          await client.session.prompt({ path: { id: sessionID }, body: { parts: [{ type: "text", text: loopRecoveryText(finding) }] } })
-      } catch {
-        /* best-effort */
-      }
-    },
+    // with a corrective user message. Provided only when the session APIs
+    // exist — otherwise the guard stays fully inactive (no phantom budget).
+    // API failures are swallowed — the loop-guard is best-effort and must
+    // never break the hook.
+    onDegenerate:
+      client && client.session && typeof client.session.abort === "function" && typeof client.session.prompt === "function"
+        ? async (sessionID, finding) => {
+            try {
+              await client.session.abort({ path: { id: sessionID } })
+            } catch {
+              /* best-effort */
+            }
+            try {
+              await client.session.prompt({ path: { id: sessionID }, body: { parts: [{ type: "text", text: loopRecoveryText(finding) }] } })
+            } catch {
+              /* best-effort */
+            }
+          }
+        : undefined,
   })
   return {
     // Block BEFORE the write lands. The RED latch is scoped to the session
     // that earned it: a different session (or TTL/legacy staleness) releases
     // it right here, so a truncated or dead session can never hold the next
     // task hostage. Any test/tests directory stays writable so evidence
     // fixes never deadlock.
     "tool.execute.before": async (input, output) => {
       if (!input || (input.tool !== "write" && input.tool !== "edit")) return
       const args = (input && input.args) || (output && output.args) || {}
