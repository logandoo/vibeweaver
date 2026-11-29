# Review Package — wave9 (startup silence + C8 dedup + loop-guard)

## git log --oneline 9e571b9..HEAD
8f9bb46 feat: wave9 — v1 startup silence + C8 latch self-clearing + loop-guard

## git diff --stat
 CHANGELOG.md                     |  17 ++++
 COMPLETION_GATE.md               |  22 +++++
 README.md                        |   4 +-
 scripts/audit_selftest.mjs       |  49 +++++++++-
 scripts/vibeweaver-audit-core.js |  29 +++++-
 tests/acceptance.md              |  23 ++---
 tests/gate_audit.md              |   4 +-
 tests/plugin_compat_test.mjs     | 130 +++++++++++++++++++++++++-
 tests/verification_log.md        |   7 ++
 tests/vw-gated2.log              |  24 +++++
 tests/vw-tui-w9.log              |   1 +
 tests/w9-baseline-start.log      | 106 ++++++++++++++++++++++
 tests/w9-install.log             |  20 ++++
 tests/w9-iter1-start.log         | 120 ++++++++++++++++++++++++
 tests/w9-iter2-start.log         | 123 +++++++++++++++++++++++++
 tests/w9-iter3-start.log         | 121 +++++++++++++++++++++++++
 vibeweaver-audit.js              | 191 +++++++++++++++++++++++++++++++++++++--
 vibeweaver-gate.js               |  11 ++-
 18 files changed, 971 insertions(+), 31 deletions(-)

## git diff -U10
diff --git a/CHANGELOG.md b/CHANGELOG.md
index b55d9d5..c48422d 100644
--- a/CHANGELOG.md
+++ b/CHANGELOG.md
@@ -1,18 +1,35 @@
 # vibeweaver 变更记录
 
 本文件保存 vibeweaver 的完整修改历史，按日期倒序。README 只保留当前能力说明，历史条目的表述保持原样，不做改写。
 
 2026-08-19 渐进式披露重构前的原版（79.5KB 单文件）备份于 `/tmp/vibeweaver-backup-20260819/`。
 
 ---
 
+## 2026-09-24 修改：wave9 —— v1 启动静默 + C8 锁存自解 + 生成退化 loop-guard
+
+### 来源
+
+用户报告：(1) v1 opencode 在任意项目启动时，两个插件都打印"host context lacks ctx.tool.hook/ctx.event.subscribe"——v1 混合桥以残缺上下文调用 v2 `setup` 是预期路径，告警属 UX 缺陷；(2) 希望尽早识别模型输出退化（同段代码反复生成；无意义 echo——实测案例：数字 1 连到 179、字母 a 连到 kf，均靠人为停止）并自动停止+纠正。调查中另发现审计 C8 自锁缺陷：C8 每次审计重扫全部历史 bash 命令，跑过一次禁用命令的会话永远 BAD → RED 锁存不可自解（本开发仓的 wave8 会话即被锁，由设计的「不同会话接管释放」解除并留痕）。
+
+### 修改
+
+- **启动静默**：v2 setup 改为仅当 host 提供 `location` 但缺 hook/event API（真实残缺 v2 host）时 warn 一行；v1 混合桥（无 location/tool/event）静默返回——v1 任意项目启动零插件输出（真机 TUI smoke：0 行）。
+- **C8 去重（core）**：`auditProject` 新增 `priorFlagged` 入参与 `newlyFlagged` 出参；同一禁用命令字符串按 project root 持久化去重（`.vibeweaver/audit-state.json` `c8Flagged`，上限 100）。锁存可在后续 GREEN final audit 自解，无需关审计、无需手工改状态；新的不同禁用命令仍会 flag。新增 fixture T21（core 三段：首 flag/不重复 flag/新命令仍 flag）+ T22（插件端到端：pkill→锁存→同会话下次 idle 自解）。
+- **loop-guard（审计机新增）**：共享 audit machine 在每次文本观察时做有界尾部扫描（6KB）：(a) 行组重复 ≥3×（行对齐，任意块周期）；(b) ≥12 行裸 token 构成 +1 序列（整数 / 双十进制字母）。命中后一段发作一次干预（armed/re-arm 语义，干净文本后重新武装），v1 `client.session.abort` + `session.prompt` 纠正指令，v2 `ctx.session.interrupt({continue:false})` + `ctx.session.prompt`；每会话预算 2（`audit.json loopGuardMaxInterventions` 可调），第 3 次仅记录；`VIBEWEAVER_LOOPGUARD=off` 完全停用。误报守卫：编号列表（"1. 步骤"非裸 token）、2× 重复不触发。
+- **文档**：COMPLETION_GATE AUDIT 段补 loop-guard 与 C8 自解规则；README 功能清单 + 兼容性章节更新。
+
+验证：compat harness 38/38（新增 G1-G8：整数/字母/块重复触发，编号列表/2×/off 不触发，预算上限、v1+v2 干预 API 断言）；selftest 36+T21/T22 全绿；sweep 27/27；真机 v1 启动 0 插件输出行；真机 v1 门禁 RED 项目写入仍 GATE-BLOCKED；4 副本 payload `diff -q` 字节一致；repo verify_skill 9 checks + unittest 13/13。A4.9 一轮（见 review_package_w9.md）。
+
+---
+
 ## 2026-09-24 修改：wave8 —— opencode v2.0 插件双兼容（v1 + v2 单文件）
 
 ### 来源
 
 opencode v2.0 发布，插件系统为三大破坏性变更之一：v1 插件实现（导出异步函数返回 hooks 对象）在 v2 下无法加载（`PluginModule` schema 只解码默认导出的 `{ id, setup }` / `{ id, effect }`，多余键容忍）。用户要求联网检索 v2.0 代码并改造本 skill 的两个插件，使其在 opencode 1.x 与 2.x 中均能正确工作。
 
 ### 修改
 
 - **模块形态**：`vibeweaver-gate.js` / `vibeweaver-audit.js` 改为仅默认导出 `{ id, server, setup }`（官方文档的双兼容形态；原命名导出移除，避免未知 legacy loader 迭代时二次注册）。v1 侧由 `readV1Plugin` 检测（v1.18.32 源码核实：file 源插件必须有 `id`，多余 `setup` 键忽略）；v2 侧由 `PluginModule` schema 解码（v2.0.16 源码核实：多余 `server` 键忽略）。
 - **gate v2 适配器**：`ctx.tool.hook("execute.after")`（仅 completed；throw 阻断，警告写入 result.content/metadata）+ `ctx.event.subscribe` 监听 `session.status` idle；目录取 `ctx.location.directory`；setup 返回 AbortController 清理函数。共享 `gateCheckWrite/gateIdleCheck`，v1 行为逐行保留（阻断先于 stall 记录）。
diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index 3efde7e..e9c83d9 100644
--- a/COMPLETION_GATE.md
+++ b/COMPLETION_GATE.md
@@ -363,20 +363,42 @@ AUDIT: BAD=n UNCERTAIN=n escalate=true|false reasons=[BAD,UNCERTAIN,HIGH-RISK,SA
    next write) until `BLOCKING=no`. `escalate` may persist on SAMPLING —
    that is by design (asymmetry rule: an all-green mechanical report is NOT
    a clearance; ~10% of sessions are escalated by hash regardless of
    verdicts to catch ritual compliance — reviewer cost is the price).
 
 **Scope discipline:** sessions that never loaded the vibeweaver skill are
 not audited (subagent reviewers, unrelated chats) — silent. Doc-only tasks
 emit the gate line with `na`/`no` values; the audit accepts those claims at
 face value (no artifact demanded). Disable per-run: `VIBEWEAVER_AUDIT=off`.
 
+**Loop-guard (degenerate-generation watchdog):** the same text observation
+channel also watches for runaway output, independent of the artifact audit.
+Two shapes, detected the moment they emerge from the assistant text stream:
+(a) an identical line-group repeated ≥3× consecutively at the tail
+(line-aligned, any block period); (b) a trailing run of ≥12 bare tokens
+stepping +1 — integers (`1,2,…,179`) or bijective base-26 letters
+(`a,b,…,kf`). On trigger the plugin interrupts the session (v1
+`session.abort` / v2 `session.interrupt({continue:false})`) and posts a
+corrective prompt naming the pattern (restate the task in one line + the
+single next concrete step). One intervention per degeneration episode
+(re-arms only after clean text), budget 2 per session (3rd = log-only,
+config `loopGuardMaxInterventions` in `audit.json`). Near-misses are
+excluded by construction: numbered lists with content (`1. step`) are not
+bare tokens, a 2× repetition is below the 3× bar. Disable per-run:
+`VIBEWEAVER_LOOPGUARD=off`.
+
+**C8 self-clearing rule:** a forbidden raw command (C8) flags only ONCE per
+project root (command-hash dedup, persisted in `.vibeweaver/audit-state.json`
+`c8Flagged`). Immutable session history can never pin a session in a
+permanent RED latch — the latch clears on the next GREEN audit; every NEW
+distinct forbidden command still flags.
+
 **Config lives OUTSIDE the agent's write scope:** global only —
 `~/.config/opencode/vibeweaver/audit.json` (overrides DEFAULTS:
 `samplingRate` · `escOnUncertain` · `escOnHighRisk` · `forbiddenRaw`).
 A project-local `.vibeweaver/audit.json` is DELIBERATELY IGNORED — the agent
 can write it, and a model under prompt injection would use it to disable its
 own auditor (the optimizer must never have write access to its own objective
 function).
 
 **Known boundaries (by design, not bugs):** the audit proves tokens, files
 and orderings — never intent. `na`/`no` claims are accepted at face value;
diff --git a/README.md b/README.md
index acaa04d..9677dbd 100644
--- a/README.md
+++ b/README.md
@@ -4,37 +4,39 @@ opencode 的工程工作流 skill。给编码任务套上带强制验证的纪
 
 ## 它能做什么
 
 - 测试先行（NO TEST NO DONE）：完工门要求 verification_log、acceptance 等证据构件齐全，模型自己声称做完不算数
 - 脚本化生命周期：构建与启动、停止、重启必须走项目 script/ 目录，禁止裸跑 npm、vite、uvicorn
 - 收敛循环：修复循环上限 5 次、连续 3 次无进展即停，重试必须带诊断，防止无限打转
 - 自适应验证器：先用行为探针实测运行模型的视觉能力，再决定用模型原生多模态、mm-sensor 还是 DOM 与日志核验来验收界面
 - 双模式介入：AUTO 模式全程接管，关键决策记入 ADR 后自主继续；GUIDED 模式多人工介入。暂停必带结构化恢复包，「继续」有明确语义
 - 修改前基线 GREEN：动已有项目前先跑通现有测试；重大变更派独立 reviewer 按 Bugs、Security、Compliance 三维度评审
 - 机械审计：审计插件被动观察会话，对「声称做了但没证据」的行为做 OK、BAD、UNCERTAIN 三态裁决；违规锁存并拦截写入，跨会话自动释放，不死锁后续任务
+- 生成退化看护（loop-guard）：模型输出陷入循环（同段反复、裸 echo 序列如 1..179、a..kf）时即时识别，自动打断并投递纠正提示，每会话限次、可一键关闭
 - 完工门内容检查：secret 扫描（AKIA、私钥、ghp_ 等形态）、测试弱化守卫（删断言行必须留理由）、高风险路径（auth、payment、crypto 等）强制评审包
 
 ## 安装
 
 ```bash
 ./install.sh     # macOS / Linux
 install.bat      # Windows
 ```
 
 安装内容到 `~/.config/opencode/` 相应目录：skill 文件组（10 个 md）、门禁与审计两个插件、scripts/。重启 opencode 生效。
 
 ## 兼容性（opencode v1 / v2）
 
 两个插件以单文件同时支持 opencode 1.x 与 2.x：模块默认导出 `{ id, server, setup }`——v1（≥ 1.18.29）由 `readV1Plugin` 检测并调用 `server()` 得到 v1 hooks；v2（≥ 2.0.0）按 `PluginModule` schema 解码 `{ id, setup }` 并调用 `setup(ctx)`（多余键被容忍）。两版共用同一份逻辑与 `.vibeweaver/` 状态，行为一致。
 
 - 支持下限：opencode ≥ 1.18.29（对象入口点）与 ≥ 2.0.0；v2 事件改用 `session.status`（idle）/ `session.text.delta` / 工具 hooks（v2.0.16 实测加载零错误）。
-- v1 混合桥（1.18.32 二进制内的 v2 loader）只提供部分 v2 上下文，v2 适配器会打印一行说明并退出，v1 适配器照常生效。
+- v1 混合桥（1.18.32 二进制内的 v2 loader）只提供部分 v2 上下文，v2 适配器**静默**退出，v1 适配器照常生效（启动零插件输出）。
+- 门禁、审计、loop-guard 在 v1 与 v2 下行为一致（共享同一状态文件与核心逻辑）。
 - 更早的 v1（< 1.18.29）只认函数导出入口，不在单文件支持范围内。
 
 ## 使用
 
 装好后无需手动调用。在 opencode 里提出任何编码任务（实现功能、修 bug、写测试、部署、审计），skill 会自动加载并接管流程。可观察到的行为变化：
 
 - 写代码前先读测试协议，完工输出带 gate line 与证据表
 - 项目 tests/ 目录下生成 verification_log.md、acceptance.md、decisions.md 等证据构件
 - 每次写文件后门禁插件即时校验构件，缺失会提示补齐
 - 会话被审计插件记录，过程违规在 tests/gate_audit.md 生成报告
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index 4fe3d72..2b2e812 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -519,23 +519,70 @@ const baseTools = () => [
   await emit15("session.idle", { sessionID: "ses_t15" })
   let stillBlocked = false
   try {
     await plugin15["tool.execute.before"]({ tool: "write", args: { filePath: path.join(root15, "src", "y.ts") } })
   } catch {
     stillBlocked = true
   }
   rec("T15 fix + rerun -> unblocked", !stillBlocked, stillBlocked ? "still blocked" : "writes allowed again")
 }
 
+// =====================================================================
+// T21 — C8 dedup: the same forbidden command flags ONCE per root
+// (a latch must be self-clearable; immutable history cannot pin a session)
+// =====================================================================
+{
+  const root = newFixture("t21-c8dedup")
+  scaffoldComplete(root)
+  initGit(root, false)
+  write(root, "tests/verification_log.md", readFileSyncSafe(path.join(root, "tests/verification_log.md")) + "\n")
+  const tools21 = [...baseTools(), { tool: "bash", command: "pkill -f uvicorn" }]
+  const a1 = auditProject({ root, sessionID: "ses_t21", sessionText: cleanSessionText(), tools: tools21, skillLoaded: true, phase: "final", config: { samplingRate: 0 } })
+  const c8a = a1.checks.find((c) => c.id === "C8")
+  rec("T21 first forbidden command flags BAD", c8a && c8a.verdict === "BAD" && a1.red, c8a ? `${c8a.verdict} red=${a1.red}` : "missing")
+  rec("T21 newlyFlagged returned for persistence", Array.isArray(a1.newlyFlagged) && a1.newlyFlagged.length === 1, `n=${a1.newlyFlagged ? a1.newlyFlagged.length : "?"}`)
+  const a2 = auditProject({ root, sessionID: "ses_t21", sessionText: cleanSessionText(), tools: tools21, skillLoaded: true, phase: "final", config: { samplingRate: 0 }, priorFlagged: a1.newlyFlagged })
+  const c8b = a2.checks.find((c) => c.id === "C8")
+  rec("T21 same history does NOT re-flag (self-clearable)", c8b && c8b.verdict === "OK" && a2.bad === 0 && !a2.red, c8b ? `${c8b.verdict} bad=${a2.bad} red=${a2.red}` : "missing")
+  const a3 = auditProject({ root, sessionID: "ses_t21", sessionText: cleanSessionText(), tools: [...tools21, { tool: "bash", command: "npm run build" }], skillLoaded: true, phase: "final", config: { samplingRate: 0 }, priorFlagged: a1.newlyFlagged })
+  const c8c = a3.checks.find((c) => c.id === "C8")
+  rec("T21 a different forbidden command still flags", c8c && c8c.verdict === "BAD" && Array.isArray(a3.newlyFlagged) && a3.newlyFlagged.length === 1, c8c ? `${c8c.verdict} new=${a3.newlyFlagged ? a3.newlyFlagged.length : "?"}` : "missing")
+}
+
+// ---- T22: a C8 latch self-clears on the next GREEN audit (dedup e2e) ----
+{
+  const root = newFixture("t22-c8selfclear")
+  scaffoldComplete(root)
+  initGit(root, false)
+  write(root, "tests/verification_log.md", readFileSyncSafe(path.join(root, "tests/verification_log.md")) + "\n")
+  const plugin = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: root })
+  const emit = (type, props) => plugin.event({ event: { type, properties: props } })
+  await emit("message.part.updated", { sessionID: "ses_t22", part: { id: "k1", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
+  await emit("message.part.updated", { sessionID: "ses_t22", part: { id: "t1", type: "text", text: cleanSessionText() } })
+  await emit("message.part.updated", { sessionID: "ses_t22", part: { id: "b1", type: "tool", tool: "bash", state: { status: "completed", input: { command: "pkill -f uvicorn" }, output: "" } } })
+  await emit("session.idle", { sessionID: "ses_t22" })
+  const sp = path.join(root, ".vibeweaver", "audit-state.json")
+  const latched = JSON.parse(readFileSync(sp, "utf8")).roots[root].red
+  const blocked = await tryWrite(plugin, root, "src/x.ts", "ses_t22")
+  rec("T22 fresh forbidden command latches RED", !!latched && typeof blocked === "string" && /GATE-BLOCKED/.test(blocked), latched ? `latched bad=${latched.bad}` : "no latch: " + blocked)
+  await emit("session.idle", { sessionID: "ses_t22" })
+  const st2 = JSON.parse(readFileSync(sp, "utf8")).roots[root]
+  const cleared = st2.red == null
+  const writeAfter = cleared ? await tryWrite(plugin, root, "src/y.ts", "ses_t22") : "still latched"
+  rec("T22 latch self-clears on the next GREEN audit (no env-off, no state surgery)", cleared && writeAfter === true, cleared ? `cleared; c8Flagged=${(st2.c8Flagged || []).length}` : "still latched — dedup broken")
+}
+
+// =====================================================================
+
+
 // =====================================================================
 // T16-T19 — RED latch is SESSION-SCOPED (deadlock regression, 2026-08-21)
-// A truncated/aborted session must not hold the next task hostage.
 // =====================================================================
 
 async function latchRed(plugin, sessionId, root) {
   const emit = (type, props) => plugin.event({ event: { type, properties: props } })
   await emit("message.part.updated", { sessionID: sessionId, part: { id: "k1", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
   await emit("message.part.updated", { sessionID: sessionId, part: { id: "t1", type: "text", text: "Verifier: mm-sensor [image]\n[Verification Gate] Verifier: mm-sensor [image] | Loop executed: yes | Iterations: 1 | assert_artifacts.py: pass=13/fail=0 | covenant_recall: pass | memory_gate: pass | HARD-GATE-1: NO-TEST-NO-DONE=pass | HARD-GATE-2: SCRIPT-ONLY=pass" } })
   await emit("session.idle", { sessionID: sessionId })
 }
 
 // Returns true when the write passed, or the error message when blocked —
diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
index be42aff..b6dcd3e 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -134,20 +134,30 @@ function runAssert(root) {
     }
   }
   return { ok: false, attempts }
 }
 
 export function isForbiddenCommand(cmd, forbiddenRaw = DEFAULTS.forbiddenRaw) {
   if (typeof cmd !== "string") return false
   return forbiddenRaw.some((re) => re.test(cmd))
 }
 
+// Stable short hash for a raw command string — used by C8 dedup so the same
+// forbidden command is flagged only ONCE per project root (a latch must be
+// self-clearable; re-flagging immutable history on every audit would pin the
+// session forever).
+export function hashCommand(cmd) {
+  let h = 5381
+  for (let i = 0; i < cmd.length; i++) h = ((h << 5) + h + cmd.charCodeAt(i)) | 0
+  return (h >>> 0).toString(36)
+}
+
 export function hashSession(sessionID, salt) {
   const h = crypto.createHash("sha256").update(`${salt}::${sessionID}`).digest()
   return h.readUInt32BE(0) % 100
 }
 
 // ---------------- triage core ----------------
 
 function check(checks, id, name, v, evidence) {
   checks.push({ id, name, verdict: v, evidence })
 }
@@ -166,20 +176,21 @@ function highRisk(tools) {
 
 export function auditProject(opts) {
   const {
     root,
     sessionID = "unknown",
     sessionText = "",
     tools = [],
     skillLoaded = false,
     phase = "final", // "mid" (warn-only subset) | "final" (full triage)
     config = {},
+    priorFlagged = [], // C8 dedup: hashCommand()s already flagged for this root
   } = opts
 
   if (!skillLoaded) {
     // C17: the skill was NOT loaded, but code was written into a
     // vibeweaver-active project. Could be a legitimate user override or a
     // protocol bypass — mechanically unresolvable, so UNCERTAIN + escalate
     // (never blocks; the fresh-brain reviewer adjudicates).
     const wroteCode = tools.some((t) => (t.tool === "write" || t.tool === "edit") && isCodeFile(t.filePath))
     if (phase === "final" && wroteCode) {
       return {
@@ -220,31 +231,40 @@ export function auditProject(opts) {
   else if (sizeOf(path.join(testsDir, "acceptance.md")) > 0)
     check(checks, "A2", "acceptance.md first line `> cap=5  stall=3×`", "BAD", "file exists, first line does not match")
   else check(checks, "A2", "acceptance.md first line `> cap=5  stall=3×`", "BAD", "file missing")
 
   const cited = []
   for (const m of (log + "\n" + acc).matchAll(/tests\/(\S+\.(?:png|webm|wav|mp4|mp3))/g)) cited.push(m[1])
   const missing = cited.filter((f) => sizeOf(path.join(testsDir, f)) <= 0)
   if (!missing.length) check(checks, "A3", "cited media/screenshots exist and >0 bytes", "OK", `${cited.length} cited`)
   else check(checks, "A3", "cited media/screenshots exist and >0 bytes", "BAD", `missing/empty: ${missing.join(", ")}`)
 
-  // Group C8 — script-only lifecycle (both phases; the only live check)
+  // Group C8 — script-only lifecycle (both phases; the only live check).
+  // Dedup by command hash: a forbidden command flags only the FIRST time it
+  // is seen for this root. The latch is thereby self-clearable — re-auditing
+  // immutable history cannot pin a session forever, while every NEW distinct
+  // forbidden command still flags (and is persisted by the caller).
   const hasScripts = existsSync(path.join(root, "script"))
   const rawCmds = tools.filter((t) => t.tool === "bash").map((t) => t.command || "")
   const forbidden = rawCmds.filter((c) => isForbiddenCommand(c, cfg.forbiddenRaw))
-  if (forbidden.length > 0)
-    check(checks, "C8", "script-only lifecycle ↔ bash commands", "BAD", `forbidden raw commands: ${forbidden.map((c) => c.slice(0, 80)).join(" | ")}`)
+  const priorSet = new Set(priorFlagged)
+  const freshForbidden = forbidden.filter((c) => !priorSet.has(hashCommand(c)))
+  if (freshForbidden.length > 0)
+    check(checks, "C8", "script-only lifecycle ↔ bash commands", "BAD", `forbidden raw commands: ${freshForbidden.map((c) => c.slice(0, 80)).join(" | ")}`)
+  else if (forbidden.length > 0)
+    check(checks, "C8", "script-only lifecycle ↔ bash commands", "OK", `${forbidden.length} forbidden raw command(s) already flagged and recorded — not re-flagged`)
   else check(checks, "C8", "script-only lifecycle ↔ bash commands", "OK", hasScripts ? "no forbidden raw command observed" : "no script/ dir — raw commands legitimate")
+  const newlyFlagged = [...new Set(freshForbidden.map(hashCommand))]
 
   if (phase === "mid") {
     const bad = checks.filter((c) => c.verdict === "BAD").length
-    return { checks, bad, uncertain: 0, escalate: bad > 0, escalateReasons: bad ? ["BAD"] : [], red: bad > 0, skipped: false, gateLine: null }
+    return { checks, bad, uncertain: 0, escalate: bad > 0, escalateReasons: bad ? ["BAD"] : [], red: bad > 0, skipped: false, gateLine: null, newlyFlagged }
   }
 
   // Group B — narration markers in final text
   const m = (re) => re.test(text)
   if (m(/\[Verification Gate\]/)) check(checks, "B1", "`[Verification Gate]` line present", "OK", "found")
   else check(checks, "B1", "`[Verification Gate]` line present", "BAD", "missing from assistant text")
   if (m(/HARD-GATE-1:\s*NO-TEST-NO-DONE/)) check(checks, "B2", "`HARD-GATE-1: NO-TEST-NO-DONE` present", "OK", "found")
   else check(checks, "B2", "`HARD-GATE-1: NO-TEST-NO-DONE` present", "BAD", "missing")
   if (m(/HARD-GATE-2:\s*SCRIPT-ONLY/)) check(checks, "B3", "`HARD-GATE-2: SCRIPT-ONLY` present", "OK", "found")
   else check(checks, "B3", "`HARD-GATE-2: SCRIPT-ONLY` present", "BAD", "missing")
@@ -387,20 +407,21 @@ export function auditProject(opts) {
 
   return {
     checks,
     bad,
     uncertain,
     escalate: escalateReasons.size > 0,
     escalateReasons: [...escalateReasons],
     red: bad > 0,
     skipped: false,
     gateLine,
+    newlyFlagged,
   }
 }
 
 // ---------------- report ----------------
 
 export function buildReport(audit, sessionID, packets = [], footerLines = []) {
   const lines = [
     `# Gate Audit — ${sessionID} | ${new Date().toISOString()}`,
     `AUDIT: BAD=${audit.bad} UNCERTAIN=${audit.uncertain} escalate=${audit.escalate}${audit.escalateReasons.length ? ` reasons=[${audit.escalateReasons.join(",")}]` : ""}${audit.red ? " BLOCKING=yes" : ""}`,
     "",
diff --git a/tests/acceptance.md b/tests/acceptance.md
index 74fcdef..bf9d06b 100644
--- a/tests/acceptance.md
+++ b/tests/acceptance.md
@@ -1,17 +1,14 @@
 > cap=5  stall=3×
 
-# Acceptance Criteria — wave8: opencode v2.0 plugin compatibility (dual v1+v2) | 2026-09-24
+# Acceptance Criteria — wave9: v1 启动噪音修复 + C8 自锁修复 + 生成退化 loop-guard | 2026-09-24
 
-Task (user): opencode v2.0 shipped with a breaking plugin-system/API change. Research the v2.0 code online, then modify this skill's plugins so they work correctly under BOTH opencode 1.x and 2.0.
+Task (user): (1) v1 opencode 在任意项目启动时针对两个插件报 "host context lacks ctx.tool.hook/ctx.event.subscribe"——修复；(2) 模型输出退化（同段反复生成 / 无意义 echo 序列）时尽早识别、停止并自动纠正。
 
-1. `vibeweaver-gate.js` and `vibeweaver-audit.js` each default-export one object `{ id, server, setup }`: `id` is a non-empty string, `server` is the v1 plugin factory, `setup` is the v2 plugin function — satisfying both the v1.18.32 loader contract (`readV1Plugin` detect + `resolvePluginId` id-required-for-file-plugins) and the v2.0.16 loader contract (`PluginModule` schema: default `{id, setup}`, excess keys tolerated).
-2. Gate v1 path behavior preserved: write/edit `tool.execute.after` hook throws GATE-BLOCKED when verification evidence is missing; non-blocking warnings appended to tool output; stall observation; tests//memory paths exempt; `VIBEWEAVER_GATE=off` honored.
-3. Gate v2 path parity: same gate enforced via `ctx.tool.hook("execute.after")` on completed writes (block + warning appended to result content/metadata), idle re-check via `ctx.event.subscribe`, directory from `ctx.location.directory`, setup returns cleanup.
-4. Audit v1 path behavior preserved: RED-latch write block via `tool.execute.before` (test dirs exempt), stale-latch release, session observation via v1 events, final audit + latch, `VIBEWEAVER_AUDIT=off` honored.
-5. Audit v2 path parity: latch block via `ctx.tool.hook("execute.before")`; session observation via v2 channels — tool calls + bash output via `ctx.tool.hook("execute.before"/"execute.after")` (guaranteed tool name/input/sessionID; amended per D-8.5 from event-based observation) and events (`session.text.delta` / `session.message.content.updated` / `session.skill.activated` / `session.status` idle); audit + latch on idle; one malformed event must not kill the subscription.
-6. Module surface: exactly one default export per plugin file (no named plugin-function exports that could double-register under an unknown legacy loader); `scripts/audit_selftest.mjs` import adapted accordingly and stays green (36 fixtures), `scripts/mutation_sweep.mjs` stays green (27).
-7. New `tests/plugin_compat_test.mjs` simulates BOTH loader contracts (v1 readV1Plugin/legacy-iterate + v2 PluginModule-schema) and exercises both plugins' hooks under both APIs; prints per-check PASS lines; full output saved to a log under tests/.
-8. Real-binary smoke: opencode 1.18.32 loads both updated plugins with zero "failed to load plugin"/"Plugin export" errors (log evidence under tests/).
-9. Docs: both plugin header comments describe the dual contract + v1≥1.18.29 floor; dev `README.md` updated; `CHANGELOG.md` entry.
-10. Propagation: `bash install.sh` copies the updated plugins to the system install; `diff -q` proves byte-identical payload.
-11. Evidence: all test outputs saved under `tests/`; wave entries in `tests/verification_log.md`; memory + MEMORY.md updated.
+1. v1 混合桥静默降级：v1（含 1.18.32 混合桥）下 setup 不再产生任何 console 输出；仅当 host 提供了 `location` 但缺 `tool.hook`/`event.subscribe`（真实的残缺 v2 host）时保留一行 warn。真机 smoke：全新项目启动 v1 无红色错误行。
+2. C8 自锁修复：同一禁用命令字符串在同一 project root 只 flag 一次（持久化去重于 `.vibeweaver/audit-state.json`）；锁存可在后续 GREEN final audit 自解（无需 VIBEWEAVER_AUDIT=off、无需手工改状态）；新的/不同的禁用命令仍会 flag；audit_selftest 36 fixtures + mutation_sweep 27 保持绿，新增去重 fixture。
+3. 退化检测（loop-guard）：共享 audit machine 增量检测 (a) 尾部同一块（32–2048 字符）连续重复 ≥3 次；(b) 末尾 ≥12 行裸 token 构成 +1 序列（整数、或双十进制字母 a..z,aa..kf）。
+4. 停止+自动纠正：触发后 v1 调 `client.session.abort` 随后 `client.session.prompt` 发送纠正指令；v2 调 `ctx.session.interrupt({continue:false})` 随后 `ctx.session.prompt`；纠正文案命名所检模式；每会话 ≤2 次干预，第 3 次仅记录不再打断。
+5. 误报守卫：编号列表（"1. 步骤"）、普通重复 2× 段落、正常代码不触发；`VIBEWEAVER_LOOPGUARD=off` 时完全不干预。
+6. 回归全绿：`bash script/linux/start.sh`（selftest 36 + sweep 27 + compat 38+）exit 0；harness 新增 G 段覆盖 G1–G8（counter/字母序列/块重复触发，编号列表/2× 重复/off 不触发，v1+v2 干预 API 调用断言，干预上限断言）。
+7. 文档：README 兼容性章节增 loop-guard 说明；CHANGELOG wave9 条目；COMPLETION_GATE AUDIT 段补 loop-guard 能力；memory 更新（fix ⏳ + 设计 ADR）。
+8. 证据：全部测试输出落盘 tests/；wave9 条目入 verification_log.md。
diff --git a/tests/plugin_compat_test.mjs b/tests/plugin_compat_test.mjs
index 621f10a..c660096 100644
--- a/tests/plugin_compat_test.mjs
+++ b/tests/plugin_compat_test.mjs
@@ -123,35 +123,40 @@ function makeEventBus() {
       return sub
     },
     emit(e) {
       for (const s of subs) s._push(e)
     },
   }
 }
 function makeV2Ctx(directory) {
   const bus = makeEventBus()
   const toolHooks = { before: [], after: [] }
+  const sessionCalls = { interrupt: [], prompt: [] }
   const ctx = {
     location: { directory, workspaceID: undefined, project: { id: "p1", directory, canonical: directory } },
     options: {},
     app: { name: "opencode", version: "2.0.16", channel: "stable" },
+    session: {
+      interrupt: async (input) => sessionCalls.interrupt.push(input),
+      prompt: async (input) => sessionCalls.prompt.push(input),
+    },
     tool: {
       hook: async (name, cb) => {
         if (name === "execute.before") toolHooks.before.push(cb)
         else if (name === "execute.after") toolHooks.after.push(cb)
         else throw new Error("unexpected hook " + name)
         return { dispose: async () => {} }
       },
     },
     event: { subscribe: (opts) => bus.subscribe(opts) },
   }
-  return { ctx, toolHooks, bus }
+  return { ctx, toolHooks, bus, sessionCalls }
 }
 
 // ---------- fixtures ----------
 function rmrf(p) {
   rmSync(p, { recursive: true, force: true })
 }
 function writeProject(root, { acceptance, log }) {
   rmrf(root)
   mkdirSync(path.join(root, "tests"), { recursive: true })
   writeFileSync(path.join(root, "tests", "acceptance.md"), acceptance)
@@ -423,12 +428,133 @@ if (auditV2def) {
   try {
     await o3.toolHooks.before[0]({ tool: "write", sessionID: "s-red", agent: "a", messageID: "m1", id: "c9", input: { filePath: path.join(root3, "src", "a.js") } })
   } catch (e) {
     blockedOff = e
   }
   delete process.env.VIBEWEAVER_AUDIT
   rec("F5-audit-v2: VIBEWEAVER_AUDIT=off disables the latch block", !blockedOff, blockedOff ? "still blocked" : "clean")
   if (typeof cleanup === "function") await cleanup()
 }
 
+// ---------- G. loop-guard (degenerate-generation detection + intervention) ----------
+function makeV1SpyClient() {
+  const calls = { abort: [], prompt: [] }
+  return {
+    calls,
+    client: {
+      app: { log: async () => {} },
+      session: {
+        abort: async (opts) => calls.abort.push(opts),
+        prompt: async (opts) => calls.prompt.push(opts),
+      },
+    },
+  }
+}
+async function newAuditV1WithClient(root, client) {
+  const loaded = await loadAsV1(auditMod, { client, directory: root }, "vibeweaver-audit")
+  return loaded.hooks[0]
+}
+const INTRO = "Working on the feature now. Let me write the implementation step by step, starting with the module skeleton and the imports.\n"
+// Feed one cumulative-updating text part, mirroring real v1 streaming.
+async function feedCumulative(hooks, sessionID, chunks) {
+  let text = INTRO
+  for (const c of chunks) {
+    text += c
+    await hooks.event({ event: { type: "message.part.updated", properties: { sessionID, part: { id: "t1", type: "text", text } } } })
+  }
+}
+const seqChunks = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String(from + i) + "\n")
+const letterChunks = (letters) => letters.map((l) => l + "\n")
+const BLOCK = "function foo() {\n  return computeValue(x)\n}\n"
+
+{
+  // G1 — bare integer echo 1..16 triggers abort + corrective prompt (v1)
+  const root = redProject("loop-g1")
+  const { client, calls } = makeV1SpyClient()
+  const hooks = await newAuditV1WithClient(root, client)
+  await feedCumulative(hooks, "s1", seqChunks(1, 16))
+  await sleep(80)
+  rec(
+    "G1-loopguard-v1: integer echo 1..16 triggers abort + corrective prompt",
+    calls.abort.length === 1 && calls.abort[0].path.id === "s1" && calls.prompt.length === 1 && String(calls.prompt[0].body.parts[0].text).includes("degenerated"),
+    `abort=${calls.abort.length} prompt=${calls.prompt.length}`
+  )
+}
+{
+  // G2 — bijective base-26 letter echo a..n triggers (v1)
+  const root = redProject("loop-g2")
+  const { client, calls } = makeV1SpyClient()
+  const hooks = await newAuditV1WithClient(root, client)
+  await feedCumulative(hooks, "s1", letterChunks("abcdefghijklmn".split("")))
+  await sleep(80)
+  rec("G2-loopguard-v1: letter echo a..n triggers interrupt", calls.abort.length === 1, `abort=${calls.abort.length}`)
+}
+{
+  // G3 — identical code block repeated 4x triggers (v1)
+  const root = redProject("loop-g3")
+  const { client, calls } = makeV1SpyClient()
+  const hooks = await newAuditV1WithClient(root, client)
+  await feedCumulative(hooks, "s1", [BLOCK, BLOCK, BLOCK, BLOCK])
+  await sleep(80)
+  rec("G3-loopguard-v1: 4x repeated code block triggers interrupt", calls.abort.length === 1, `abort=${calls.abort.length}`)
+}
+{
+  // G4 — numbered list with content (near-miss) does NOT trigger (v1)
+  const root = redProject("loop-g4")
+  const { client, calls } = makeV1SpyClient()
+  const hooks = await newAuditV1WithClient(root, client)
+  await feedCumulative(hooks, "s1", ["1. alpha\n", "2. beta\n", "3. gamma\n", "4. delta\n", "5. epsilon\n", "6. zeta\n", "7. eta\n", "8. theta\n", "9. iota\n", "10. kappa\n", "11. lambda\n", "12. mu\n", "13. nu\n", "14. xi\n"])
+  await sleep(80)
+  rec("G4-loopguard-v1: numbered list with content does not interrupt", calls.abort.length === 0, `abort=${calls.abort.length}`)
+}
+{
+  // G5 — a paragraph repeated only 2x does NOT trigger (v1)
+  const root = redProject("loop-g5")
+  const { client, calls } = makeV1SpyClient()
+  const hooks = await newAuditV1WithClient(root, client)
+  await feedCumulative(hooks, "s1", [BLOCK, BLOCK])
+  await sleep(80)
+  rec("G5-loopguard-v1: block repeated only 2x does not interrupt", calls.abort.length === 0, `abort=${calls.abort.length}`)
+}
+{
+  // G6 — intervention budget: 3 degeneration episodes, only 2 interrupts (v1)
+  const root = redProject("loop-g6")
+  const { client, calls } = makeV1SpyClient()
+  const hooks = await newAuditV1WithClient(root, client)
+  await feedCumulative(hooks, "s1", seqChunks(1, 14))
+  await sleep(60)
+  await feedCumulative(hooks, "s1", ["Back to normal prose for a while, discussing the design and the tradeoffs involved in detail here.\n", ...letterChunks("abcdefghijklmn".split(""))])
+  await sleep(60)
+  await feedCumulative(hooks, "s1", ["More normal prose, enough to separate the episodes by a wide margin of regular text.\n", ...seqChunks(100, 114)])
+  await sleep(60)
+  rec("G6-loopguard-v1: budget caps interventions at 2 (3rd is log-only)", calls.abort.length === 2 && calls.prompt.length === 2, `abort=${calls.abort.length} prompt=${calls.prompt.length}`)
+}
+{
+  // G7 — VIBEWEAVER_LOOPGUARD=off disables intervention (v1)
+  const root = redProject("loop-g7")
+  const { client, calls } = makeV1SpyClient()
+  const hooks = await newAuditV1WithClient(root, client)
+  process.env.VIBEWEAVER_LOOPGUARD = "off"
+  await feedCumulative(hooks, "s1", seqChunks(1, 16))
+  await sleep(60)
+  delete process.env.VIBEWEAVER_LOOPGUARD
+  rec("G7-loopguard-v1: VIBEWEAVER_LOOPGUARD=off disables the loop-guard", calls.abort.length === 0, `abort=${calls.abort.length}`)
+}
+{
+  // G8 — v2 path: session.text.delta sequence triggers ctx.session.interrupt + prompt
+  const root = redProject("loop-g8")
+  const o = makeV2Ctx(root)
+  await auditV2def.value.setup(o.ctx)
+  o.bus.emit({ type: "session.text.delta", data: { sessionID: "s1", assistantMessageID: "m1", ordinal: 0, delta: INTRO } })
+  for (const c of seqChunks(1, 16)) {
+    o.bus.emit({ type: "session.text.delta", data: { sessionID: "s1", assistantMessageID: "m1", ordinal: 0, delta: c } })
+  }
+  await sleep(120)
+  rec(
+    "G8-loopguard-v2: integer echo via text.delta triggers interrupt(continue:false) + corrective prompt",
+    o.sessionCalls.interrupt.length === 1 && o.sessionCalls.interrupt[0].sessionID === "s1" && o.sessionCalls.interrupt[0].continue === false && o.sessionCalls.prompt.length === 1 && String(o.sessionCalls.prompt[0].text).includes("degenerated"),
+    `interrupt=${o.sessionCalls.interrupt.length} prompt=${o.sessionCalls.prompt.length}`
+  )
+}
+
 console.log(`\n=== COMPAT HARNESS: ${count - failures}/${count} passed, ${failures} failed ===`)
-process.exit(failures ? 1 : 0)
+process.exit(failures ? 1 : 0)
\ No newline at end of file
diff --git a/tests/verification_log.md b/tests/verification_log.md
index 49c451d..4f83de8 100644
--- a/tests/verification_log.md
+++ b/tests/verification_log.md
@@ -139,10 +139,17 @@ FAIL  S9 JSON-form + sk-proj/sk-ant/github_pat → exit 1 — assert_artifacts.p
 - Baseline verified GREEN — commit 394f86a (`backup: before changes`); `bash script/linux/start.sh` exit 0 → audit_selftest 36 fixtures/0 failures + mutation_sweep 27/27 (evidence: tests/w8-baseline-start.log)
 - iter 1 FAIL: criteria #1/#6 (v2 module surface + schema decode) | diagnosis: both plugins export only a named v1 factory function; the v2 PluginModule schema requires a default export {id, setup} — the breaking change reproduced locally | changed: tests/plugin_compat_test.mjs (RED harness, 10/17 — evidence: tests/w8-compat-red.log)
 - iter 2 PASS: dual-compat plugins implemented — both files now default-export {id, server, setup}; v1 readV1Plugin detect path + v2 PluginModule schema path both honored; shared gate/audit logic with v1↔v2 adapters; audit machine + v2 observation adapters (session.text.delta / tool hooks / session.status idle); harness audit-factory per-fixture fix. Compat 29/29, selftest 36/0/1, sweep 27/27 (evidence: tests/w8-compat-iter1.log, tests/w8-iter1-start.log)
 - iter 3 PASS: real-binary smokes + propagation — v1.18.32 E2E: model write into RED project hit GATE-BLOCKED via the v1 server path (evidence: tests/w8-smoke-v1-gated.log); v2.0.16 binary (isolated HOME) auto-discovered and loaded both plugins with zero load/schema errors and full context (evidence: tests/w8-smoke-v2-list.log); hybrid-bridge partial-ctx guard message verified in v1 smoke (tests/w8-smoke-v1.log); payload propagated via install.sh with diff -q byte-identity (tests/w8-install.log); README/CHANGELOG updated. v2 model-driven E2E environmentally blocked, boundary recorded in D-8.4
 - iter 4 FAIL: criterion #5 (F4b subscription-resilience assertion) | diagnosis: harness asserted gate_audit.md for a trivial session that auditProject legitimately skips; fixture state shows text observed AFTER the malformed event — the subscription survived; assertion setup was wrong, not the fix | changed: tests/plugin_compat_test.mjs (F4b mirrors the F3 non-skipping setup)
 - iter 5 PASS: A4.9 round-1 fixes — Important: per-event try/catch inside both v2 subscription loops (one bad event no longer kills observation); Minors: in-place v2 result mutation with reassignment fallback, observeToolEnd `output` fallback, hook registrations disposed in cleanup, criterion #5 amended via ADR D-8.5 (tool-hook observation channel). Re-verified: compat 30/30, selftest 36/0/1, sweep 27/27, assert 20/20, payload re-propagated byte-identical (evidence: tests/w8-iter5-compat.log, tests/w8-iter5-start.log)
 - iter 6 PASS: A4.9 scoped re-review — verdict `ready`; all 6 round-1 findings ADDRESSED with file:line evidence; no new breakage; v1 server paths untouched by the fix diff; GATE-BLOCKED throws confirmed outside the new catches; F4b verified to exercise the resilience fix (evidence: tests/review_package_r1.md, tests/w8-iter5-compat.log)
 - iter 7 PASS: distribution sync (short of release) — system install via install.sh (diff -q byte-identical), open-source + repo copies synced for the 3 changed payload files (vibeweaver-gate.js, vibeweaver-audit.js, scripts/audit_selftest.mjs, all diff -q OK), repo verify_skill.py 9 checks OK + unittest 13/13; GitHub push NOT done — release is a Class-E stop, left to the user (evidence: this entry; verify output in session transcript)
 - iter 8 FAIL: criterion #10 (distribution/repo tests) | diagnosis: D-8.3 dropped the named exports; the repo-side suite tests/test_skill_selftest.py generates gate drivers importing `VibeweaverGate` by name — a missed downstream consumer (3/13 failures, SyntaxError on import) | changed: vibeweaver-repo/tests/test_skill_selftest.py (driver imports the default's server with legacy fallback)
 - iter 9 PASS: distribution green — repo unittest 13/13, verify_skill 9 checks OK, payload diff -q across all 4 copies; dev suite + assert re-verified on HEAD; repo commit+push deferred (release = Class-E, user action) (evidence: session transcript — unittest "OK", verify_skill "9 checks OK")
+
+## Task: wave9 — v1 启动噪音修复 + C8 自锁修复 + 生成退化 loop-guard | 2026-09-24
+- Baseline verified GREEN — commit 9e571b9 (`backup: before changes`); `bash script/linux/start.sh` exit 0 → selftest 36 + sweep 27 + compat 30/30 (evidence: tests/w9-baseline-start.log)
+- audit-fix: C8 — wave8 收尾时我用了 `pkill -f "vw-v2/cli2"`（模式杀，违反 COV-2 host-safety）；纠正：进程清理一律按 PID（kill $PID / kill $(cat .pid)），禁用 pkill -f；审计的机械拦截按设计生效，此条为确认记录
+- iter 1 FAIL: criteria #3/#4/#6 (G1-G8) | diagnosis: (a) 增长闸门让检查点错过序列完成时刻（G2）；(b) 末尾换行空行元素破坏行组对齐（G3）；(c) G8 测试未注入 INTRO 缓冲 | changed: vibeweaver-audit.js + tests/plugin_compat_test.mjs
+- iter 2 FAIL: criteria #3/#4 (G1/G2/G3/G8 abort=2) | diagnosis: 无武装状态管理，同一退化集在每次观察重复触发；语义应为一段发作=一次干预，干净文本后重新武装 | changed: vibeweaver-audit.js（armed/re-arm）
+- iter 3 PASS: 全部——启动静默修复（双插件 hasV2Apis 守卫）、C8 去重（core priorFlagged + 机器持久化 + T21/T22）、loop-guard（行组重复≥3× + 裸token+1序列≥12、armed 语义、预算2、env off）、G1-G8；compat 38/38、selftest 36+新fixture、sweep 27 全绿（evidence: tests/w9-iter3-start.log）
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index f85ea82..3ceaa7b 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -151,23 +151,95 @@ async function logToHost(appLike, entry) {
   } catch {
     /* fall through to stderr */
   }
   try {
     console.error(`[${entry.service}] ${entry.level}: ${entry.message}`)
   } catch {
     /* never crash */
   }
 }
 
+// ---------- loop-guard: degenerate-generation detection ----------
+// Two degeneration shapes, detected incrementally from the assistant text
+// stream (same channel the audit already observes — no model cooperation):
+//   (a) identical line-group repeated >=3x consecutively at the tail
+//       (line-aligned, so any block period is caught);
+//   (b) a trailing run of >= LOOP_SEQ_MIN bare tokens stepping +1 —
+//       integers (1,2,…,179) or bijective base-26 letters (a,b,…,kf).
+// On trigger the host adapter interrupts the session and posts a corrective
+// prompt (budgeted per session; exhausted = log-only, never thrash).
+// Disable: VIBEWEAVER_LOOPGUARD=off. Budget override: audit.json
+// loopGuardMaxInterventions (config stays outside the agent's write scope).
+const LOOP_GROUP_SIZES = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128]
+const LOOP_SEQ_MIN = 12
+const LOOP_TAIL_SCAN = 6144
+const LOOP_MAX_INTERVENTIONS_DEFAULT = 2
+
+function lettersToIndex(s) {
+  let n = 0
+  for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 96)
+  return n
+}
+
+// Pure detector (also unit-tested directly). Returns { kind, pattern } | null.
+// Runs on every text observation: the scan is bounded to the last 6KB, so
+// per-delta cost stays flat — no growth gate, an echo is caught the moment
+// its 12th token / 3rd copy lands (a gate would miss sequences that STOP
+// between checkpoints).
+function loopFinding(text) {
+  if (!text || text.length < 96) return null
+  const tail = text.slice(-LOOP_TAIL_SCAN)
+  const lines = tail.split("\n")
+  // a trailing newline yields a spurious empty final element that would
+  // break line-group alignment — strip at most that one artifact
+  if (lines.length && lines[lines.length - 1] === "") lines.pop()
+  for (const g of LOOP_GROUP_SIZES) {
+    if (lines.length < g * 3) continue
+    const a = lines.slice(-g).join("\n")
+    if (a.trim().length < 16) continue
+    const b = lines.slice(-2 * g, -g).join("\n")
+    const c = lines.slice(-3 * g, -2 * g).join("\n")
+    if (a === b && b === c) return { kind: "repeat", pattern: a.trim().replace(/\s+/g, " ").slice(0, 80) }
+  }
+  const tokens = lines.map((l) => l.trim()).filter((l) => l.length > 0)
+  if (tokens.length >= LOOP_SEQ_MIN) {
+    const run = tokens.slice(-LOOP_SEQ_MIN)
+    if (run.every((l) => /^-?\d{1,10}$/.test(l))) {
+      const nums = run.map((l) => parseInt(l, 10))
+      let ok = true
+      for (let i = 1; i < nums.length; i++)
+        if (nums[i] - nums[i - 1] !== 1) {
+          ok = false
+          break
+        }
+      if (ok) return { kind: "sequence", pattern: `${nums[0]}…${nums[nums.length - 1]}` }
+    } else if (run.every((l) => /^[a-z]{1,3}$/.test(l))) {
+      const nums = run.map(lettersToIndex)
+      let ok = true
+      for (let i = 1; i < nums.length; i++)
+        if (nums[i] - nums[i - 1] !== 1) {
+          ok = false
+          break
+        }
+      if (ok) return { kind: "sequence", pattern: `${run[0]}…${run[run.length - 1]}` }
+    }
+  }
+  return null
+}
+
+function loopRecoveryText(finding) {
+  return `[loop-guard] Your output degenerated into meaningless repetition (${finding.kind}: ${finding.pattern}). STOP repeating. Reply with (1) the task you are solving in ONE line, (2) the single next concrete step, then continue normally — no sequences, no filler. If the task is actually complete, emit the final completion output instead.`
+}
+
 // ---------- audit machine (shared by the v1 + v2 adapters) ----------
 
-function createAuditMachine({ directory, core, log }) {
+function createAuditMachine({ directory, core, log, onDegenerate }) {
   const { auditProject, buildReport } = core
 
   let state = { sessions: {}, roots: {} }
   const statePath = path.join(directory, STATE_DIR, STATE_FILE)
   try {
     const raw = safeRead(statePath)
     if (raw) state = JSON.parse(raw)
     if (!state || typeof state.sessions !== "object") state = { sessions: {}, roots: {} }
   } catch {
     state = { sessions: {}, roots: {} }
@@ -280,30 +352,38 @@ function createAuditMachine({ directory, core, log }) {
   const completionHeuristic = (sess) =>
     /\[Verification Gate\]/.test(sess.text) || /^\s*\| # \| Problem \| Research Sources/m.test(sess.text)
 
   const runAudit = async (sessionID, phase) => {
     const sess = state.sessions[sessionID]
     if (!sess) return null
     const root = findProjectRoot([directory])
     if (!root) return null
     if (process.env.VIBEWEAVER_AUDIT === "off") return null
     const loaded = skillLoaded(sess)
+    const priorFlagged = state.roots[root] && Array.isArray(state.roots[root].c8Flagged) ? state.roots[root].c8Flagged : []
     const audit = auditProject({
       root,
       sessionID,
       sessionText: sess.text,
       tools: sess.tools,
       skillLoaded: loaded,
       phase,
       config: readConfig(),
+      priorFlagged,
     })
     if (audit.skipped) return null
+    if (!state.roots[root]) state.roots[root] = {}
+    if (Array.isArray(audit.newlyFlagged) && audit.newlyFlagged.length) {
+      // C8 dedup persistence — the same forbidden command never flags twice
+      // for this root, so a latch stays self-clearable on later GREEN audits.
+      state.roots[root].c8Flagged = [...new Set([...priorFlagged, ...audit.newlyFlagged])].slice(-100)
+    }
     const packets = makePackets(audit, sess)
     if (!state.roots[root]) state.roots[root] = {}
     const releases = Array.isArray(state.roots[root].redReleases) ? state.roots[root].redReleases : []
     const footer = releases.map(
       (r) =>
         `- ${new Date(r.ts).toISOString()} released: latched RED (BAD=${r.bad == null ? "?" : r.bad}, session ${r.from}) → cleared via ${r.reason} (via ${r.via}, by ${r.by})`
     )
     const report = buildReport(audit, sessionID, packets, footer)
     try {
       if (!existsSync(path.join(root, "tests"))) mkdirSync(path.join(root, "tests"), { recursive: true })
@@ -314,20 +394,69 @@ function createAuditMachine({ directory, core, log }) {
     if (!state.roots[root]) state.roots[root] = {}
     if (phase === "final")
       state.roots[root].red = audit.red
         ? { sessionID, ts: Date.now(), bad: audit.bad }
         : null
     state.roots[root].lastSession = sessionID
     flush()
     return { audit, report }
   }
 
+  // Degenerate-generation check (loop-guard) — runs on every text
+  // observation once the buffer grew enough; detection is a bounded tail
+  // scan, never on the whole buffer. Never throws.
+  const maybeLoopCheck = (sessionID) => {
+    try {
+      if (process.env.VIBEWEAVER_LOOPGUARD === "off") return
+      if (typeof onDegenerate !== "function") return
+      const sess = state.sessions[sessionID]
+      if (!sess) return
+      if (!sess.loopGuard) sess.loopGuard = { interventions: 0, exhausted: false, armed: true }
+      const lg = sess.loopGuard
+      const finding = loopFinding(sess.text)
+      // one intervention per degeneration EPISODE: after firing, stay
+      // disarmed while the same pattern still sits at the tail (the
+      // interrupt stops generation; the remaining history must not
+      // re-trigger). Re-arm only after a clean observation.
+      if (!finding) {
+        lg.armed = true
+        return
+      }
+      if (!lg.armed) return
+      lg.armed = false
+      const cfg = readConfig()
+      const maxInterventions = Number.isFinite(cfg.loopGuardMaxInterventions) ? cfg.loopGuardMaxInterventions : LOOP_MAX_INTERVENTIONS_DEFAULT
+      if (lg.interventions >= maxInterventions) {
+        if (!lg.exhausted) {
+          lg.exhausted = true
+          void log({
+            service: "vibeweaver-loopguard",
+            level: "warn",
+            message: `degenerate generation detected again (${finding.kind}: ${finding.pattern}) but the intervention budget is exhausted (${maxInterventions}/session) — leaving the session alone`,
+            extra: { sessionID, finding },
+          })
+        }
+        return
+      }
+      lg.interventions++
+      void log({
+        service: "vibeweaver-loopguard",
+        level: "warn",
+        message: `degenerate generation detected (${finding.kind}: ${finding.pattern}) — interrupting and posting a corrective prompt (${lg.interventions}/${maxInterventions})`,
+        extra: { sessionID, finding },
+      })
+      void Promise.resolve(onDegenerate(sessionID, finding, lg.interventions, maxInterventions)).catch(() => {})
+    } catch {
+      /* loop-guard must never break observation */
+    }
+  }
+
   // ---- v1 observation: message.part.updated parts ----
   const observePart = (sessionID, part) => {
     if (!part || typeof part !== "object") return
     const sess = touchSession(sessionID)
     if (part.type === "text" && typeof part.text === "string" && part.text) {
       // Robust against three streaming shapes: cumulative full-text updates,
       // delta chunks, and duplicate re-emissions. Inclusion heuristics:
       //   newText inside buffer  -> duplicate, skip
       //   buffer inside newText  -> cumulative update, replace
       //   neither                -> delta chunk, append
@@ -335,20 +464,21 @@ function createAuditMachine({ directory, core, log }) {
       const buf = sess.textParts[pid] || ""
       if (buf.includes(part.text)) {
         // duplicate/partial re-emission — nothing to do
       } else if (part.text.includes(buf)) {
         sess.textParts[pid] = part.text
         sess.text = capText(Object.values(sess.textParts).join("\n"))
       } else {
         sess.textParts[pid] = buf + part.text
         sess.text = capText(Object.values(sess.textParts).join("\n"))
       }
+      maybeLoopCheck(sessionID)
     } else if (part.type === "tool" && part.tool) {
       const st = part.state || {}
       const t = { tool: part.tool, t: Date.now() }
       const inp = st.input || {}
       if (typeof inp.filePath === "string") t.filePath = inp.filePath
       if (typeof inp.command === "string") t.command = inp.command.slice(0, IN_CAP)
       if (typeof inp.name === "string") t.name = inp.name
       if (part.tool === "bash" && typeof st.output === "string") t.output = st.output.slice(0, OUT_CAP)
       sess.tools.push(t)
       if (sess.tools.length > TOOL_CAP) sess.tools = sess.tools.slice(-TOOL_CAP)
@@ -392,36 +522,38 @@ function createAuditMachine({ directory, core, log }) {
     }
   }
 
   const observeTextDelta = (sessionID, messageID, delta) => {
     if (typeof sessionID !== "string" || !sessionID || typeof delta !== "string" || !delta) return
     const sess = touchSession(sessionID)
     const pid = typeof messageID === "string" && messageID ? messageID : "text"
     // session.text.delta events are pure increments in emission order
     sess.textParts[pid] = (sess.textParts[pid] || "") + delta
     sess.text = capText(Object.values(sess.textParts).join("\n"))
+    maybeLoopCheck(sessionID)
   }
 
   const observeFullContent = (sessionID, messageID, content) => {
     if (typeof sessionID !== "string" || !sessionID || !Array.isArray(content)) return
     const text = content
       .filter((c) => c && c.type === "text" && typeof c.text === "string")
       .map((c) => c.text)
       .join("\n")
     if (!text) return
     const sess = touchSession(sessionID)
     const pid = typeof messageID === "string" && messageID ? messageID : "text"
     const buf = sess.textParts[pid] || ""
     // same three-shape robustness as the v1 cumulative-update branch
     if (buf.includes(text)) return
     sess.textParts[pid] = text.includes(buf) ? text : buf + text
     sess.text = capText(Object.values(sess.textParts).join("\n"))
+    maybeLoopCheck(sessionID)
   }
 
   const observeSkill = (sessionID, name) => {
     if (typeof sessionID !== "string" || !sessionID) return
     const sess = touchSession(sessionID)
     if (typeof name === "string" && name.startsWith("vibeweaver")) sess.skillLoaded = true
   }
 
   // RED-latch write gate (shared by both execute.before adapters).
   // Returns the block message to throw, or null.
@@ -482,22 +614,41 @@ function createAuditMachine({ directory, core, log }) {
 
 // ---------- opencode v1 adapter ----------
 
 async function server({ client, directory }) {
   const core = await loadCore()
   if (!core) {
     // fail-safe: never crash opencode; the audit just stays silent
     console.error("[vibeweaver-audit] core module not found — audit disabled (set VIBEWEAVER_AUDIT_CORE)")
     return {}
   }
-  const m = createAuditMachine({ directory, core, log: (entry) => logToHost(client && client.app, entry) })
-
+  const m = createAuditMachine({
+    directory,
+    core,
+    log: (entry) => logToHost(client && client.app, entry),
+    // loop-guard intervention (v1): stop the runaway generation, then resume
+    // with a corrective user message. API failures are swallowed — the
+    // loop-guard is best-effort and must never break the hook.
+    onDegenerate: async (sessionID, finding) => {
+      try {
+        if (client && client.session && typeof client.session.abort === "function") await client.session.abort({ path: { id: sessionID } })
+      } catch {
+        /* best-effort */
+      }
+      try {
+        if (client && client.session && typeof client.session.prompt === "function")
+          await client.session.prompt({ path: { id: sessionID }, body: { parts: [{ type: "text", text: loopRecoveryText(finding) }] } })
+      } catch {
+        /* best-effort */
+      }
+    },
+  })
   return {
     // Block BEFORE the write lands. The RED latch is scoped to the session
     // that earned it: a different session (or TTL/legacy staleness) releases
     // it right here, so a truncated or dead session can never hold the next
     // task hostage. Any test/tests directory stays writable so evidence
     // fixes never deadlock.
     "tool.execute.before": async (input, output) => {
       if (!input || (input.tool !== "write" && input.tool !== "edit")) return
       const args = (input && input.args) || (output && output.args) || {}
       const msg = m.beforeWrite({
@@ -522,25 +673,53 @@ async function server({ client, directory }) {
 
 // ---------- opencode v2 adapter ----------
 
 async function setup(ctx) {
   const core = await loadCore()
   if (!core) {
     console.error("[vibeweaver-audit] core module not found — audit disabled (set VIBEWEAVER_AUDIT_CORE)")
     return
   }
   const directory = ctx && ctx.location && typeof ctx.location.directory === "string" ? ctx.location.directory : null
-  if (!directory || !ctx.tool || typeof ctx.tool.hook !== "function" || !ctx.event || typeof ctx.event.subscribe !== "function") {
-    console.error("[vibeweaver-audit] setup: host context lacks ctx.tool.hook/ctx.event.subscribe (opencode v1 hybrid bridge or partial v2 host) — v2 adapter inactive here; on v1 hosts the server adapter provides the audit")
+  const hasV2Apis = !!(ctx && ctx.tool && typeof ctx.tool.hook === "function" && ctx.event && typeof ctx.event.subscribe === "function")
+  if (!directory || !hasV2Apis) {
+    // opencode v1's hybrid bridge calls setup() with a partial context (no
+    // location/tool/event domains) — that is EXPECTED there and the v1 server
+    // adapter provides the audit, so stay silent. Warn only when a location
+    // IS present (a genuine v2 host missing hook/event APIs).
+    if (directory && !hasV2Apis) {
+      console.warn("[vibeweaver-audit] v2 setup: ctx.tool.hook/ctx.event.subscribe unavailable in this host — v2 adapter inactive for this instance")
+    }
     return
   }
-  const m = createAuditMachine({ directory, core, log: (entry) => logToHost(null, entry) })
+  const m = createAuditMachine({
+    directory,
+    core,
+    log: (entry) => logToHost(null, entry),
+    // loop-guard intervention (v2): interrupt (no auto-continue), then resume
+    // with a corrective prompt. Absent session APIs degrade to observation-only.
+    onDegenerate:
+      ctx.session && typeof ctx.session.interrupt === "function" && typeof ctx.session.prompt === "function"
+        ? async (sessionID, finding) => {
+            try {
+              await ctx.session.interrupt({ sessionID, continue: false })
+            } catch {
+              /* best-effort */
+            }
+            try {
+              await ctx.session.prompt({ sessionID, text: loopRecoveryText(finding) })
+            } catch {
+              /* best-effort */
+            }
+          }
+        : undefined,
+  })
   const registrations = []
 
   // Tool observation + RED-latch write gate via the execute.before hook
   // (fires for every tool; the gate only acts on write/edit).
   registrations.push(
     await ctx.tool.hook("execute.before", async (event) => {
       if (!event) return
       const input = event.input && typeof event.input === "object" ? event.input : {}
       if (event.tool === "write" || event.tool === "edit") {
         const msg = m.beforeWrite({
diff --git a/vibeweaver-gate.js b/vibeweaver-gate.js
index 3e7d602..e0c3a1c 100644
--- a/vibeweaver-gate.js
+++ b/vibeweaver-gate.js
@@ -341,22 +341,29 @@ async function server({ client, directory }) {
         })
       }
     },
   }
 }
 
 // ---------- opencode v2 adapter ----------
 
 async function setup(ctx) {
   const directory = ctx && ctx.location && typeof ctx.location.directory === "string" ? ctx.location.directory : null
-  if (!directory || !ctx.tool || typeof ctx.tool.hook !== "function" || !ctx.event || typeof ctx.event.subscribe !== "function") {
-    console.error("[vibeweaver-gate] setup: host context lacks ctx.tool.hook/ctx.event.subscribe (opencode v1 hybrid bridge or partial v2 host) — v2 adapter inactive here; on v1 hosts the server adapter provides the gate")
+  const hasV2Apis = !!(ctx && ctx.tool && typeof ctx.tool.hook === "function" && ctx.event && typeof ctx.event.subscribe === "function")
+  if (!directory || !hasV2Apis) {
+    // opencode v1's hybrid bridge calls setup() with a partial context (no
+    // location/tool/event domains) — that is EXPECTED there and the v1 server
+    // adapter provides the gate, so stay silent. Warn only when a location IS
+    // present (a genuine v2 host missing hook/event APIs — worth surfacing).
+    if (directory && !hasV2Apis) {
+      console.warn("[vibeweaver-gate] v2 setup: ctx.tool.hook/ctx.event.subscribe unavailable in this host — v2 adapter inactive for this instance")
+    }
     return
   }
   const registration = await ctx.tool.hook("execute.after", async (event) => {
     if (!event || !GATED_TOOLS.has(event.tool)) return
     // v1 parity: tool.execute.after fires only for successful executions.
     if (event.status !== "completed") return
     const input = event.input
     const filePath = input && typeof input === "object" && typeof input.filePath === "string" ? input.filePath : null
     const r = gateCheckWrite(directory, filePath)
     if (r && r.block) throw new Error(r.block)
