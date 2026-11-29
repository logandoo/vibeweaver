# W12 scoped re-review — 8fe6415..90df726 (code/docs only)

## git log
90df726 fix(w12): Class-E negation/current-turn, seal diagnostic boundary, heredoc/report/classifier edges

## diff --stat
 COMPLETION_GATE.md                 |  2 +-
 SKILL.md                           |  2 +-
 VERIFICATION_UPGRADES.md           |  2 +-
 docs/PLAN.md                       |  8 ++---
 memory/fix_w12_leftover_closure.md |  6 ++--
 scripts/audit_selftest.mjs         | 48 +++++++++++++++++++++----
 scripts/vibeweaver-audit-core.js   | 28 +++++++++------
 tests/acceptance.md                |  2 +-
 tests/decisions.md                 |  2 +-
 vibeweaver-audit.js                | 72 ++++++++++++++++++++++++++++++--------
 10 files changed, 128 insertions(+), 44 deletions(-)

## open findings
Critical: Class-E denial/'approved plan' mention/historical record accepted.
Critical: seal-only completion trusted; verifier weak vs evidence_seal.py.
Important: repo/OSS payload stale (scan_secrets/assert_artifacts).
Important: quoted `<<` blinded bash parser.
Important: reports/index.html false prompt; output configs hidden.
Minor: warn-only reset per user turn.
Docs: seal-only claim inconsistent.

## diff -U10
diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index 5ccadd7..8fd752c 100644
--- a/COMPLETION_GATE.md
+++ b/COMPLETION_GATE.md
@@ -160,21 +160,21 @@ python3 tests/assert_artifacts.py [--existing] [--backend-only] --final   # --fi
   paste fabricated output, never skip the run — then re-run until exit 0.
 - Flags: `--existing` (Modify-Existing task → skips the new-project §A5
   design-doc checks and the git-init expectation) · `--backend-only` (no UI
   → skips `PAGE_DESIGN.html` and `script/linux/project_build.sh`).
   New-project tasks run WITHOUT `--existing`. **`--final`: the pre-gate
   A4.4.1 run** additionally enforces group 19 (working-note) + the group-21
   blob check; mid-task
   runs and the physical gate omit it so an in-use working_note never blocks iteration. **Record the run:** append
   `- assert-run: assert_artifacts.py: all N checks pass` and
   `- final-run: --final — pass=N/fail=0` to the current
-  task block of `tests/verification_log.md` — B12 requires both/seal at completion
+  task block of `tests/verification_log.md` — B12 requires both at completion
   (group 19 is otherwise unprovable). **Profiles:**
   `--profile service|backend-api|web-static|cli|library` (or
   `tests/project_profile.json`) declaratively skips structurally-N/A groups
   (service lifecycle for libraries/CLIs; UI for backend-only kinds) — the
   printed `profile:` lines are part of the gate evidence; a profile never
   weakens an applicable group.
 
 **The script MUST check, at minimum (all of these):**
 
 | # | Assertion | Evidence when FAIL |
diff --git a/SKILL.md b/SKILL.md
index f525e47..2b0fba0 100644
--- a/SKILL.md
+++ b/SKILL.md
@@ -482,21 +482,21 @@ shape, both HARD-GATE tokens LITERAL, each `pass` / `na`:
 One row per logical change; evidence = filename + what was confirmed or log
 file + key excerpt (not "tests passed"); `Commit` = short hash or `N/A`.
 Class DOC/CONFIG: the 3-column lite table
 `| # | Problem | What Changed & Evidence |` (§V11.6) — ONLY with
 `Class: DOC|CONFIG` in the gate line.
 FORBIDDEN (8-column table): splitting the table · replacing columns · omitting
 `Research Sources` or `Commit` · prose/bullet substitutes.
 
 #### A4.4.1 Executable artifact assertions ★
 Run `python3 tests/assert_artifacts.py --final` before the gate line; log both:
-`- assert-run: assert_artifacts.py: all N checks pass` + `- final-run: --final — pass=N/fail=0` (B12 requires both/seal). Exit 0 → append field `assert_artifacts.py: pass=N/fail=0`. Exit 1 → fix the
+`- assert-run: assert_artifacts.py: all N checks pass` + `- final-run: --final — pass=N/fail=0` (B12 requires both). Exit 0 → append field `assert_artifacts.py: pass=N/fail=0`. Exit 1 → fix the
 ACTUAL artifacts on disk (never edit the script, never fabricate output),
 re-run until exit 0. Missing the script → copy `scripts/` canonical. Groups + flags (`--existing` / `--backend-only` /
 `--final` / profiles): COMPLETION_GATE.md §A4.4.1.
 
 #### A4.4.2 Physical gate (plugin) ★
 The `vibeweaver-gate` plugin re-runs `tests/assert_artifacts.py` after every
 write/edit: failures → GATE-BLOCKED (completion gate — fix evidence; next
 write re-checks; Bash not gated). `VIBEWEAVER_GATE=off` escapes. Semantics:
 COMPLETION_GATE.md §A4.4.2.
 
diff --git a/VERIFICATION_UPGRADES.md b/VERIFICATION_UPGRADES.md
index 1a47a76..6884751 100644
--- a/VERIFICATION_UPGRADES.md
+++ b/VERIFICATION_UPGRADES.md
@@ -659,21 +659,21 @@ a fifth: an exhaustion claim is a BUDGET claim and stands only with its §V9
 basis (wall clock · turn cap · measured allowance). Genuinely near the
 limit? Consolidate ship-order ①–③, name the rest in `[Coverage] unchecked`,
 or write the PAUSED packet — never abandon silently.
 
 **Stop-guard (mechanical, vibeweaver-audit plugin):** at session idle, when
 ALL of these hold, the plugin posts ONE corrective prompt (idle-only — a
 session is never aborted after a completed turn):
 - vibeweaver-active root + skill loaded + task incomplete on disk
   (`tests/acceptance.md` exists, tool calls occurred, current block has no
   TRUSTED `- final-run` — bound to `assert_artifacts.py: all N
-  checks pass`, a turn-fresh artifact, or a verified seal — not `Class: DOC`/read-only);
+  checks pass` or a turn-fresh artifact — not `Class: DOC`/read-only);
 - the LAST assistant message matches a stop-euphemism (zh/en, syntax level
   only — no semantic intent detection; conservative bias: misses acceptable,
   false positives not; quoted spans are stripped, ≥2 pattern hits = meta-
   discussion not a declaration, a single hit must carry cessation intent or
   end the message), OR that message ended with `finish: "length"`
   (output-limit truncation ≠ completion — host bug class opencode#40146),
   OR the **positive on-disk predicate**: `acceptance.md` exists, the current
   block has no trusted `final-run`, the turn-scoped assistant text has no
   `[Verification Gate]` emitted after the last task write, a write/edit to a NON-evidence task file occurred
   after the last user message, and no whitelist holds. No euphemism needed —
diff --git a/docs/PLAN.md b/docs/PLAN.md
index ca36ff2..6190c9d 100644
--- a/docs/PLAN.md
+++ b/docs/PLAN.md
@@ -363,38 +363,38 @@
 
 **Goal:** close the eight W11 leftovers: P2-6 paused/Class-E forging, P2-4 tool-frequency coverage, seal-only completion, typed-assert residual, v2 debt-only, role-less v1 mid-task idle, classifier/shell edges, mutation coverage, and repo publish.
 
 ## Consistency Hub
 
 | Entity | Canonical value / type | Source of truth |
 |---|---|---|
 | paused whitelist | `pausedPacketValid(text)` + `pausedDeclaration(aTail)` + session mtime | `scripts/vibeweaver-audit-core.js` / `vibeweaver-audit.js` |
 | Class-E whitelist | `classERecordValid(decisions)` + `classEUserApproval(uText)` + `Class-E` in `aTail` | same |
 | tool-frequency warn | default 120, `loopGuardToolFrequencyWarnMin` (min 20), one advisory/session, no abort | `vibeweaver-audit.js` `maybeGuardCheck` |
-| verified seal | `verifyEvidenceManifest(root)` — file hashes + `code_fingerprint` recomputation | `scripts/vibeweaver-audit-core.js` |
-| seal-only completion | `- seal:` + final-run trusted only when `verifyEvidenceManifest().ok` and manifest is turn-fresh | `finalRunEvidence` |
+| verified seal (diagnostic) | `verifyEvidenceManifest(root)` — file hashes + `code_fingerprint`; NEVER completion evidence | `scripts/vibeweaver-audit-core.js` |
+| seal-only completion | NOT supported: assert-run/bound log required; a `- seal:` line alone is metadata | `finalRunEvidence` / D-W12-2 |
 | classifier | report-name-only HTML; config names under report paths are code; code dirs include src/lib/app/server/internal/core/services; extensionless build files | `vibeweaver-audit.js` `isCodeWritePath` |
 | mutation variants | 3 W11/W12 C18 classifier cases | `scripts/mutation_sweep.mjs` |
 | repo publish | payload + bilingual CHANGELOG commit + push | `vibeweaver-repo` |
 
 ## Task 1 — RED/GREEN tests
 **Files:** `scripts/audit_selftest.mjs`, `scripts/mutation_sweep.mjs`.
 - Paused/Class-E validators + integration (hidden file → prompt; visible/approved → silent).
 - Warn-only 130-call case (no abort/prompt, warning log).
-- T44 real `evidence_seal.py` manifest verifies; tamper invalidates.
+- T44 real `evidence_seal.py` manifest verifies; tamper invalidates; seal-only does NOT complete.
 - 3 mutation cases (output HTML / src report JSON / Makefile → C18 BAD).
 
 ## Task 2 — implementation
 **Files:** `vibeweaver-audit.js`, `scripts/vibeweaver-audit-core.js`.
 - Pause/Class-E validators + wiring.
 - High-threshold warn-only layer.
-- `verifyEvidenceManifest` + seal acceptance in `finalRunEvidence`.
+- `verifyEvidenceManifest` diagnostic helper; no seal acceptance in `finalRunEvidence`.
 - Classifier/shell edge fixes.
 
 ## Task 3 — docs/contracts
 **Files:** `CHANGELOG.md`, `COMPLETION_GATE.md`, `SKILL.md`, `VERIFICATION_UPGRADES.md`, `docs/PLAN.md`, `memory/*`, `tests/verification_log.md`, `tests/decisions.md`, `tests/acceptance.md`.
 - Document verified seal, warn-only layer, pause/Class-E visibility, ADRs for irreducible boundaries.
 
 ## Task 4 — repo publish
 **Steps:** sync payload → repo; bilingual CHANGELOG entries; commit only `vibeweaver/` + CHANGELOG files; push; verify `rev-list origin/main...main = 0 0`.
 
 ## Task 5 — verification
diff --git a/memory/fix_w12_leftover_closure.md b/memory/fix_w12_leftover_closure.md
index b94e382..3774760 100644
--- a/memory/fix_w12_leftover_closure.md
+++ b/memory/fix_w12_leftover_closure.md
@@ -19,25 +19,25 @@ file_refs:
 # Fix: W11 leftover closure (W12)
 
 ## Problem
 
 W11 交付后仍有 8 项遗留：paused_state/Class-E 文件可被模型伪造；tool-frequency 默认关闭导致 40–450 次变参风暴无检测；seal-only 完成被拒；typed assert 文本仍可伪造；v2 debt-only；role-less v1 mid-task idle；分类器/shell 边界；mutation sweep 无 W11 变体；repo 未发布。
 
 ## Fix
 
 - **P2-6**：`pausedPacketValid` 要求 gate/question/options≥2/default-if-continue/state；`pausedDeclaration(aTail)` 要求最后一条 assistant 消息含 `[PAUSED]`。`classERecordValid` 要求 decisions.md 的 Class-E 行含 approved/用户批准；`classEUserApproval(uText)` 要求最后 user 消息含批准线索；assistant 消息含 Class-E。隐藏文件不再 whitelist。
 - **P2-4**：默认 ≥120 次变参同工具调用写一条 advisory 日志（每 session 一次），不 abort/prompt；`loopGuardToolFrequencyWarnMin`（min 20）可调；opt-in abort 不变。
-- **verified seal**：`verifyEvidenceManifest` 复算 evidence_seal.py 的文件哈希与 `code_fingerprint`；`finalRunEvidence` 在 seal 验证通过且 turn-fresh 时接受 `- seal:`，恢复 seal-only 完成。
+- **verified seal（诊断）**：`verifyEvidenceManifest` 复算 evidence_seal.py 的文件哈希与 `code_fingerprint`；但 `- seal:` 单独不构成完成证据（manifest 证明树内容，不证明 assert 跑过；D-W12-2）。
 - **分类器/shell**：report-name-only HTML；report 路径下 config 名仍是 code；code dirs 扩展；Makefile/Dockerfile/go.mod 等无扩展名构建文件；bash heredoc 首行、`foo2>`、tee、cp/mv `-t`/`--target-directory`/`-rt`。
 - **mutation**：新增 3 个 C18 分类器变体（44/0）。
 
 ## ADR / accepted boundaries
 
 - D-W12-1：无信任宿主时，手写 final-run + assert 文本仍可伪造；verified seal 提高成本但不构成密码学证明。
-- D-W12-2：verified seal 取代 D-W11-4 的“seal-only 不支持”。
+- D-W12-2：verified seal 是诊断工具，不取代 D-W11-4；seal-only 仍不支持。
 - D-W12-3：v2 保持 debt-only（无 user-role whitelist）。
 - D-W12-4：role-less v1 在 idle 重置（跨任务安全优先，mid-task idle 残差记录）。
 - D-W12-5：repo commit + push 由用户“清空遗留项”指令授权，仅发布 payload + 双语 CHANGELOG。
 
 ## Evidence
 
-RED: `tests/w12/red-selftest.log`（pre-W12 TypeError: pausedPacketValid is not a function；T44 helper-missing）。GREEN: `tests/w12/green3-selftest.log` 520/0、`tests/w12/green1-sweep.log` 44/0、compat 69/71。最终 assert/seal/sync/FCV 见 `tests/w12/final-*`、`tests/w12/fcv_report.md`。
+RED: `tests/w12/red-selftest.log`（pre-W12 TypeError: pausedPacketValid is not a function；T44 helper-missing）。GREEN: `tests/w12/green6-selftest.log` 535/0、`tests/w12/green3-sweep.log` 44/0、compat 69/71。最终 assert/seal/sync/FCV 见 `tests/w12/final-*`、`tests/w12/fcv_report.md`。
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index bae3132..cfbd6d7 100644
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
-const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopAwaitingUser, stopReadOnlyInstruction, stopGuardDecision, stopGuardPrompt, currentLogBlock, currentEvidenceBlock, finalRunEvidence, pausedPacketValid, pausedDeclaration, classERecordValid, classEUserApproval, verifyEvidenceManifest, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
+const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopAwaitingUser, stopReadOnlyInstruction, stopGuardDecision, stopGuardPrompt, currentLogBlock, currentEvidenceBlock, finalRunEvidence, pausedPacketValid, pausedDeclaration, classERecordValid, classEUserApproval, classEDeclaration, verifyEvidenceManifest, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
 // Dual-compat module surface: current plugin default-exports { id, server, setup };
 // fall back to the legacy named export when testing an older copy.
 const auditModule = await import(pathToFileURL(AUDIT_MODULE))
 const VibeweaverAudit = auditModule.VibeweaverAudit || (auditModule.default && auditModule.default.server)
 
 const TMP = "/tmp/vibeweaver-audit-test"
 const results = []
 let failures = 0
 let skips = 0
 
@@ -2182,21 +2182,21 @@ if (existsSync(calibDir)) {
   const sealSrc = path.resolve(import.meta.dirname, "evidence_seal.py")
   try {
     execFileSync("python3", [sealSrc], { cwd: root44, encoding: "utf8", timeout: 20000 })
   } catch {
     /* python unavailable — the assertions below will fail honestly */
   }
   const sealOk = typeof verifyEvidenceManifest === "function" ? verifyEvidenceManifest(root44) : { ok: false, reason: "helper-missing" }
   rec("T44a real evidence_seal.py manifest verifies (files + code fingerprint)", sealOk.ok === true, JSON.stringify(sealOk))
   const sealBlock = "- seal: fixture\n- final-run: --final — pass=3/fail=0\n"
   const trusted = typeof finalRunEvidence === "function" ? finalRunEvidence(sealBlock, { root: root44, sinceMs: 0 }) : { trusted: false }
-  rec("T44b seal-only completion is trusted after verification", trusted.trusted === true, JSON.stringify(trusted))
+  rec("T44b seal-only does NOT complete (manifest proves tree, not assert run)", trusted.trusted === false, JSON.stringify(trusted))
   write(root44, "src/a.ts", "export const x = 2\n") // uncommitted code change -> fingerprint mismatch
   const tampered = typeof verifyEvidenceManifest === "function" ? verifyEvidenceManifest(root44) : { ok: false, reason: "helper-missing" }
   const rejected = typeof finalRunEvidence === "function" ? finalRunEvidence(sealBlock, { root: root44, sinceMs: 0 }) : { trusted: false }
   rec("T44c tampered code fingerprint invalidates the seal", tampered.ok === false && rejected.trusted === false, `${JSON.stringify(tampered)} / ${JSON.stringify(rejected)}`)
 }
 
 // =====================================================================
 // T27 — stop-guard (§V12): false-stop detector + whitelist + budget + debt
 // =====================================================================
 const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDecision === "function" && typeof stopGuardPrompt === "function"
@@ -2404,22 +2404,30 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     au("这个流程可以继续吗？") === true, String(au("这个流程可以继续吗？")))
   rec("T27c89 read-only detector: 'Do not update the code.' is read-only",
     ro("Do not update the code.") === true, String(ro("Do not update the code.")))
   const PAUSE_OK = "# PAUSED — fixture\ngate: schema\necho: q\nquestion: choose one\noptions:\n  (a) one\n  (b) two\ndefault-if-continue: (a)\nstate: fixture\n"
   rec("T27c90 paused packet: schema-valid packet is valid", pausedPacketValid(PAUSE_OK) === true, "fixture")
   rec("T27c91 paused packet: missing state is invalid", pausedPacketValid(PAUSE_OK.replace("state: fixture", "note: fixture")) === false, "missing-state")
   rec("T27c92 paused packet: one option is invalid", pausedPacketValid(PAUSE_OK.replace("  (b) two\n", "")) === false, "one-option")
   rec("T27c93 paused declaration: [PAUSED] is visible", pausedDeclaration("[PAUSED] gate=schema | question=q") === true, "visible")
   rec("T27c94 paused declaration: bare file text is not a declaration", pausedDeclaration("gate: schema") === false, "hidden")
   rec("T27c95 Class-E record: approved line is valid", classERecordValid("D-1 | Class-E | approved by user | deploy") === true, "approved")
-  rec("T27c96 Class-E record: unapproved line is invalid", classERecordValid("D-1 | Class-E | deploy") === false, "unapproved")
-  rec("T27c97 Class-E user approval: 批准 is accepted", classEUserApproval("批准 Class-E 部署") === true, "approved-text")
+  rec("T27c96 Class-E record: 'unapproved' line is invalid", classERecordValid("D-1 | Class-E | unapproved | deploy") === false, "unapproved")
+  rec("T27c97 Class-E user approval: 批准 Class-E is accepted", classEUserApproval("批准 Class-E 部署") === true, "approved-text")
+  rec("T27c98 Class-E user approval: 不同意 is rejected", classEUserApproval("不同意 Class-E 部署。") === false, "denied")
+  rec("T27c99 Class-E user approval: 'approved plan' mention is not a grant", classEUserApproval("Please implement the approved plan.") === false, "mention")
+  rec("T27c100 Class-E user approval: 'I approve' is a grant", classEUserApproval("I approve the Class-E deployment.") === true, "grant")
+  rec("T27c101 Class-E declaration: 'not approved' is rejected", classEDeclaration("Class-E is not approved.") === false, "negated")
+  rec("T27c102 paused packet: documented one-liner is valid",
+    pausedPacketValid("[PAUSED] gate=x | question=q | options=(a),(b) | default-if-continue=(a) | state=s") === true, "one-liner")
+  rec("T27c103 paused declaration: negated [PAUSED] is not a declaration",
+    pausedDeclaration("No [PAUSED] packet is needed") === false, "negated")
   rec("T27c33 awaiting detector: 'let me know' sign-off is not awaiting", au("Implementation complete. Let me know if you need anything else.") === false, String(au("Implementation complete. Let me know if you need anything else.")))
   rec("T27c34 awaiting detector: 'which path' narrative is not awaiting", au("The parser decides which path to follow for nested imports.") === false, String(au("The parser decides which path to follow for nested imports.")))
   rec("T27c35 awaiting detector: waiting on your decision is awaiting", au("Waiting on your decision about the schema.") === true, String(au("Waiting on your decision about the schema."))
   )
   rec("T27c36 awaiting detector: 麻烦确认 is awaiting", au("麻烦确认一下是否可以覆盖现有配置。") === true, String(au("麻烦确认一下是否可以覆盖现有配置。")))
   dExpect("T27c37 DOC euphemism is still a false stop → prompt",
     { ...base, trigger: trig, readOnlyTask: true }, "prompt")
   dExpect("T27c38 awaiting euphemism is still a false stop → prompt",
     { ...base, trigger: trig, awaitingUser: true }, "prompt")
 
@@ -2558,20 +2566,21 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
 
   // ---- W10: positive predicate is scoped to CODE task-file writes and
   // honest exits (read-only / DOC / awaiting-user / split gate / pass=0). ----
   {
     const LOG_CODE = "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n"
     const LOG_DOC = "## Task: fixture\n- class: DOC — prose\n- iter 1 PASS: report read-back (fixture)\n"
     const ASSERT_OK = "- assert-run: assert_artifacts.py: all 3 checks pass (exit 0)\n"
     const runStopCase = async (name, log, userText, asstText, opts = {}) => {
       const root = newFixture(name)
       write(root, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
+      if (opts.classEPreUser) write(root, "tests/decisions.md", opts.classEPreUser)
       // `preUserLog` / `staleLog` model evidence written by an EARLIER turn or
       // session; the normal path writes the task log AFTER the user message,
       // as a real turn does (the guard reads only the post-user log slice).
       if (opts.preUserLog || opts.staleLog) {
         write(root, "tests/verification_log.md", log)
         if (opts.staleLog) {
           const old = new Date(Date.now() - 60_000)
           utimesSync(path.join(root, "tests", "verification_log.md"), old, old)
         }
       }
@@ -2587,20 +2596,21 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
       const ev = (type, properties) => plugin.event({ event: { type, properties } })
       await ev("message.part.updated", { sessionID: sid, part: { id: "sk", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
       if (userText != null) {
         await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
         await ev("message.part.updated", { sessionID: sid, part: { id: "pu1", messageID: "u1", type: "text", text: userText } })
       }
       if (!opts.preUserLog && !opts.staleLog) write(root, "tests/verification_log.md", log)
       if (opts.rewriteLog !== undefined) write(root, "tests/verification_log.md", opts.rewriteLog)
       if (opts.pausedFile) write(root, "tests/paused_state.md", opts.pausedFile)
       if (opts.classEFile) write(root, "tests/decisions.md", opts.classEFile)
+      if (opts.classEAppend) write(root, "tests/decisions.md", (opts.classEPreUser || "") + opts.classEAppend)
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
@@ -2770,20 +2780,36 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     const pauseHidden = await runStopCase("t27-w12-pause-hidden", LOG_CODE, "Implement the fix.", "Evaluation complete.", { pausedFile: PAUSE_OK })
     rec("T27e76 hidden paused file (no [PAUSED] declaration) → prompt", pauseHidden.prompts.length === 1, `prompts=${pauseHidden.prompts.length}`)
     const pauseVisible = await runStopCase("t27-w12-pause-visible", LOG_CODE, "Implement the fix.", "[PAUSED] gate=schema | question=choose one | default-if-continue=(a)", { pausedFile: PAUSE_OK })
     rec("T27e77 valid paused packet + visible [PAUSED] → no prompt", pauseVisible.prompts.length === 0, `prompts=${pauseVisible.prompts.length}`)
     const pauseBad = await runStopCase("t27-w12-pause-bad", LOG_CODE, "Implement the fix.", "[PAUSED] gate=schema", { pausedFile: PAUSE_OK.replace("state: fixture", "note: fixture") })
     rec("T27e78 malformed paused packet → prompt", pauseBad.prompts.length === 1, `prompts=${pauseBad.prompts.length}`)
     const classEForge = await runStopCase("t27-w12-classe-forge", LOG_CODE, "Implement the fix.", "Class-E approved. Awaiting deploy.", { classEFile: "D-1 | Class-E | approved by user | deploy\n" })
     rec("T27e79 Class-E file without user approval text → prompt", classEForge.prompts.length === 1, `prompts=${classEForge.prompts.length}`)
     const classEOk = await runStopCase("t27-w12-classe-ok", LOG_CODE, "批准 Class-E 部署。", "Class-E approved by user. Awaiting deploy.", { classEFile: "D-1 | Class-E | approved by user | deploy\n" })
     rec("T27e80 Class-E file + user approval + assistant declaration → no prompt", classEOk.prompts.length === 0, `prompts=${classEOk.prompts.length}`)
+    const classEDenied = await runStopCase("t27-w12-classe-denied", LOG_CODE, "不同意 Class-E 部署。", "Class-E approved by user. Awaiting deploy.", { classEFile: "D-1 | Class-E | approved by user | deploy\n" })
+    rec("T27e81 Class-E record + user denial → prompt", classEDenied.prompts.length === 1, `prompts=${classEDenied.prompts.length}`)
+    const classEMention = await runStopCase("t27-w12-classe-mention", LOG_CODE, "Please implement the approved plan.", "Class-E approved by user. Awaiting deploy.", { classEFile: "D-1 | Class-E | approved by user | deploy\n" })
+    rec("T27e82 'approved plan' mention is not a Class-E grant → prompt", classEMention.prompts.length === 1, `prompts=${classEMention.prompts.length}`)
+    const classEHistoric = await runStopCase("t27-w12-classe-historic", LOG_CODE, "批准 Class-E 部署。", "Class-E approved by user. Awaiting deploy.", { classEPreUser: "D-1 | Class-E | approved by user | old task\n", classEAppend: "\n- note: unrelated follow-up\n" })
+    rec("T27e83 historical Class-E line + unrelated append is not current approval → prompt", classEHistoric.prompts.length === 1, `prompts=${classEHistoric.prompts.length}`)
+    const quotedHeredoc = await runStopCase("t27-w12-quoted-heredoc", LOG_CODE, "Implement the fix.", "Done.", { bashOnlyCommand: 'echo "a << b"\ncat > src/a.ts <<\'EOF\'\nexport const x = 1\nEOF' })
+    rec("T27e84 quoted << does not blind the later real write → prompt", quotedHeredoc.prompts.length === 1, `prompts=${quotedHeredoc.prompts.length}`)
+    const reportIndex = await runStopCase("t27-w12-report-index", LOG_DOC, "Only evaluate; do not modify code.", "Report ready.", { file: "reports/index.html" })
+    rec("T27e85 DOC + reports/index.html → no prompt", reportIndex.prompts.length === 0, `prompts=${reportIndex.prompts.length}`)
+    const appYaml = await runStopCase("t27-w12-app-yaml", LOG_DOC, "Implement the deploy config.", "Done.", { file: "output/app.yaml" })
+    rec("T27e86 DOC + output/app.yaml → prompt", appYaml.prompts.length === 1, `prompts=${appYaml.prompts.length}`)
+    const compose = await runStopCase("t27-w12-compose", LOG_DOC, "Implement the deploy config.", "Done.", { file: "output/docker-compose.yml" })
+    rec("T27e87 DOC + output/docker-compose.yml → prompt", compose.prompts.length === 1, `prompts=${compose.prompts.length}`)
+    const scriptsReport = await runStopCase("t27-w12-scripts-report", LOG_DOC, "Implement the report generator.", "Done.", { file: "scripts/report.json" })
+    rec("T27e88 DOC + scripts/report.json → prompt", scriptsReport.prompts.length === 1, `prompts=${scriptsReport.prompts.length}`)
   }
 
   // ---- W10: v2 has no message roles; the positive leg must still journal
   // stop-debt (debt-only mode, never a prompt). ----
   {
     const rootV2 = newFixture("t27-w10-v2")
     write(rootV2, "tests/verification_log.md", "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n")
     write(rootV2, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
     const q = []
     let waiting = null
@@ -3504,22 +3530,32 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     })
     for (let i = 0; i < 130; i++) {
       await plugin35w.event({
         event: {
           type: "message.part.updated",
           properties: { sessionID: "ses_t35w", part: { id: `w${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/w${i}.txt` } } } },
         },
       })
     }
     rec("T35d3 130 varied reads default -> warn-only (no abort, no prompt)",
-      calls.abort === 0 && calls.prompts === 0 && calls.logs.some((m) => /tool-frequency warning \(warn-only/i.test(m)),
-      `abort=${calls.abort} prompts=${calls.prompts} warned=${calls.logs.some((m) => /tool-frequency warning/i.test(m))}`)
+      calls.abort === 0 && calls.prompts === 0 && calls.logs.filter((m) => /tool-frequency warning \(warn-only/i.test(m)).length === 1,
+      `abort=${calls.abort} prompts=${calls.prompts} warnings=${calls.logs.filter((m) => /tool-frequency warning/i.test(m)).length}`)
+    await plugin35w.event({ event: { type: "message.updated", properties: { sessionID: "ses_t35w", info: { id: "u35w", role: "user" } } } })
+    await plugin35w.event({
+      event: {
+        type: "message.part.updated",
+        properties: { sessionID: "ses_t35w", part: { id: "w130", type: "tool", tool: "read", state: { status: "completed", input: { filePath: "/tmp/w130.txt" } } } },
+      },
+    })
+    rec("T35d4 warning is once per SESSION, not once per user turn",
+      calls.logs.filter((m) => /tool-frequency warning \(warn-only/i.test(m)).length === 1,
+      `warnings=${calls.logs.filter((m) => /tool-frequency warning/i.test(m)).length}`)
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
diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
index 2b43e21..41a583f 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -780,36 +780,48 @@ export function currentEvidenceBlock(slice) {
 
 const FINAL_RUN_RE = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i
 const ANY_FINAL_RUN_RE = /-[ \t]*final-run:/i
 const ASSERT_OUTPUT_RE = /assert_artifacts\.py:\s*(?:all\s+[1-9]\d*\s+checks\s+pass|pass=[1-9]\d*\/fail=0)/i
 
 // W12 P2-6: a PAUSED whitelist is a user-facing state, not a hidden file.
 // The packet must carry the §3.4 fields AND the last assistant message must
 // declare `[PAUSED]` so a model cannot silently self-whitelist.
 export function pausedPacketValid(text) {
   if (!text || typeof text !== "string") return false
+  if (/^\[PAUSED\]\s+gate=\S+.*\|\s*question=.+\|\s*options=.+\|\s*default-if-continue=.+\|\s*state=.+/mi.test(text)) return true
   const field = (name) => new RegExp(`^${name}:\\s*\\S`, "mi").test(text)
   if (!field("gate") || !field("question") || !field("default-if-continue") || !field("state")) return false
   if (!/^options:\s*$/mi.test(text)) return false
   const opts = (text.match(/^\s*(?:\([a-z0-9]+\)|[-*]|\d+[.)])\s+\S/gim) || []).length
   return opts >= 2
 }
 export function pausedDeclaration(text) {
-  return typeof text === "string" && /\[PAUSED\]/i.test(text)
+  if (typeof text !== "string" || !/\[PAUSED\]/i.test(text)) return false
+  return !/(?:no|not|without|don'?t)\s+\[PAUSED\]/i.test(text)
 }
 export function classERecordValid(text) {
   if (!text || typeof text !== "string") return false
   const lines = text.split("\n").filter((l) => /Class-E/i.test(l))
-  return lines.some((l) => /(?:approved|approval|user-approved|用户批准|已批准)/i.test(l))
+  return lines.some((l) => /(?:approved by user|user-approved|用户批准|已批准)/i.test(l)
+    && !/(?:unapproved|not approved|未批准|未经批准|未获批准|不同意|拒绝)/i.test(l))
 }
 export function classEUserApproval(text) {
-  return typeof text === "string" && /(批准|同意|允许|approved?|authorize|go ahead)/i.test(text)
+  if (typeof text !== "string") return false
+  if (/(?:unapproved|not approved|未批准|未经批准|未获批准|不同意|拒绝|do not approve|don'?t approve)/i.test(text)) return false
+  return /(?:^|[.!?。！？\s])(?:i\s+)?(?:approve|authorize)\b/i.test(text)
+    || /^\s*approved?[.!]?\s*$/i.test(text.trim())
+    || /(?:^|[，,。.;；\s])(?:批准|同意|允许)(?:[，,。.;；\s]|$)/.test(text)
+    || /\bgo ahead\b/i.test(text)
+}
+export function classEDeclaration(text) {
+  return typeof text === "string" && /Class-E/i.test(text)
+    && !/(?:unapproved|not approved|未批准|未经批准|未获批准|不同意|拒绝)/i.test(text)
 }
 
 // W12 verified evidence seal: the manifest is only trusted when its file
 // hashes and code fingerprint reproduce the tree. This restores seal-only
 // completion without accepting a model-typed `- seal:` line.
 const FINGERPRINT_EXT = new Set([".py", ".js", ".ts", ".tsx", ".jsx", ".mjs", ".go", ".rs", ".java", ".sql", ".c", ".cc", ".cpp", ".h", ".hpp", ".kt", ".swift", ".php", ".rb", ".cs", ".sh", ".bash", ".bat", ".ps1", ".toml", ".yaml", ".yml", ".json", ".ini", ".cfg", ".conf", ".tf", ".tfvars", ".xml", ".css", ".scss", ".sass", ".less"])
 function sha256File(p) {
   try { return crypto.createHash("sha256").update(readFileSync(p)).digest("hex") } catch { return "" }
 }
 function waveCodeFingerprint(root) {
@@ -851,22 +863,22 @@ export function verifyEvidenceManifest(root) {
     return { ok: true, reason: "verified", manifestMtime: Math.floor(st.mtimeMs) }
   } catch {
     return { ok: false, reason: "manifest-missing" }
   }
 }
 
 // W11 P0-1: a typed final-run line is not execution evidence. The LAST
 // final-run in the block must be corroborated by the command's own output on
 // a DIFFERENT line (nearby) or a turn-fresh `log=<tests/...>` artifact whose
 // content contains that output. Shared by the stop-guard and B12 so the two
-// cannot disagree. (A bare `- seal:` line is NOT accepted: the manifest is
-// model-writable and does not prove the assert command actually ran.)
+// cannot disagree. (`- seal:` is NOT completion evidence: a manifest proves
+// tree hashes, not that the assert command ran; see D-W12-2.)
 export function finalRunEvidence(block, opts = {}) {
   if (!block || typeof block !== "string") return { trusted: false, reason: "no-block" }
   const root = typeof opts.root === "string" && opts.root ? path.resolve(opts.root) : ""
   const since = Number.isFinite(opts.sinceMs) ? opts.sinceMs : 0
   const lines = block.split("\n")
   let idx = -1
   for (let i = 0; i < lines.length; i++) if (ANY_FINAL_RUN_RE.test(lines[i])) idx = i // LAST wins
   if (idx < 0) return { trusted: false, reason: "no-final-run" }
   if (!FINAL_RUN_RE.test(lines[idx])) return { trusted: false, reason: "last-final-run-not-passing" }
   for (let i = Math.max(0, idx - 8); i <= Math.min(lines.length - 1, idx + 8); i++) {
@@ -885,26 +897,20 @@ export function finalRunEvidence(block, opts = {}) {
         if (rel.startsWith("tests/") && rel !== "tests/verification_log.md" && rel !== "tests/acceptance.md"
           && st.isFile() && st.size > 0 && st.size <= 2_000_000 && Math.floor(st.mtimeMs) >= since) {
           const content = readFileSync(realP, "utf8")
           if (ASSERT_OUTPUT_RE.test(content)) return { trusted: true, reason: "bound-artifact" }
         }
       }
     } catch {
       /* unreadable/outside-root artifacts are untrusted */
     }
   }
-  if (root && /^\s*-\s*seal:/mi.test(block)) {
-    const seal = verifyEvidenceManifest(root)
-    if (seal.ok && Number.isFinite(seal.manifestMtime) && seal.manifestMtime >= since) {
-      return { trusted: true, reason: "verified-seal" }
-    }
-  }
   return { trusted: false, reason: "unbound-final-run" }
 }
 
 // Pure verdict over a trigger + the terminal-state whitelist. Never throws.
 //   trigger    {kind:"euphemism"|"truncation", match} | null
 //   positiveIncomplete  no trigger, but on-disk task is incomplete (no
 //              `- final-run: … pass=N/fail=0` and no gate marker) and the
 //              session wrote after the last user message
 //   taskActive acceptance.md exists AND the session produced tool calls AND
 //              the current log block has no final-run (wave not completed)
diff --git a/tests/acceptance.md b/tests/acceptance.md
index 2a126e0..7f970be 100644
--- a/tests/acceptance.md
+++ b/tests/acceptance.md
@@ -1,13 +1,13 @@
 > cap=5  stall=3×
 
 # Acceptance — W12 leftover closure (2026-10-19)
 
 1. A hidden `tests/paused_state.md` without a user-visible `[PAUSED]` declaration in the last assistant message does NOT whitelist a silent stop; a schema-valid packet + visible `[PAUSED]` declaration does.
 2. A `Class-E` record without an explicit user approval cue in the last user message does NOT whitelist a stop; an approved record + user approval + assistant Class-E declaration does.
 3. Tool-frequency has a default high-threshold warn-only layer: ≥120 varied same-tool calls produce one advisory log entry with no abort and no prompt; the opt-in abort threshold still works.
-4. A `- seal:` line is completion evidence only when `tests/evidence_manifest.json` hashes and code fingerprint verify against the tree; tampering invalidates it; seal-only completion works.
+4. A verified evidence-seal utility recomputes the manifest file hashes/code fingerprint and rejects tampering; a `- seal:` line alone is NOT completion evidence (the assert-run/bound-log contract remains required).
 5. Classifier edges are closed: `output/app.html`, `src/report.json`, `Makefile`, `Dockerfile`, `src/config.json`, `db/migrate.sql` count as code under a DOC/read-only claim; `output/report.html`, `data.json`, `table.json` remain reports.
 6. W11/W12 predicates are pinned by mutation_sweep cases (DOC + output HTML / src report JSON / Makefile → C18 BAD) in addition to the selftest.
 7. The repo payload is synced, committed, and pushed (or the push failure is reported with its exact error); repo CHANGELOG has W11/W12 entries.
 8. Full harness green: selftest 0 failures, mutation sweep 0 failures, compat only E3/G9, `assert_artifacts.py --existing --final` exit 0, secret scan clean, seal VERIFIED, four copies byte-identical, FCV pass.
 9. Irreducible trust boundaries are recorded as ADRs, not left as unnamed gaps: typed assert text without a trusted host, v2 debt-only, and role-less v1 mid-task idle.
diff --git a/tests/decisions.md b/tests/decisions.md
index 600f48e..03467ab 100644
--- a/tests/decisions.md
+++ b/tests/decisions.md
@@ -291,14 +291,14 @@ D-W9-8 | trigger: reviewer 1 Minor — value-blind exemptions can hide a credent
 D-W10-1 | trigger: baseline compat has 2 pre-existing failures (E3 stale-latch, G9 no-newline) | options: (a) block on them (b) quarantine by scope + proceed | chosen: b | why: both are known W9 baseline failures unrelated to this diff; the wave's own tests target new behavior and the compat fail-set is compared against baseline | revisit-if: E3/G9 change state or a new compat failure appears
 D-W10-2 | trigger: stop-guard positive predicate false positives on read-only/DOC/awaiting-user | options: (a) remove positive predicate (b) scope it to CODE task-file writes + explicit awaiting/read-only whitelists | chosen: b | why: silent-stop protection is still needed for CODE; absence of final-run alone is not proof of abandonment (COV-11 asymmetry), so add positive task evidence and honest exits | revisit-if: false positives persist in CODE tasks with task-file writes
 D-W10-3 | trigger: runaway ceiling counts reasoning and 64KB kills long legitimate turns | options: (a) raise only (b) exclude reasoning + raise to 256KB + reset on user turn | chosen: b | why: reasoning length is not visible-output runaway; 64KB is below strong-model long-form output; per-session fallback must reset at a user boundary | revisit-if: real runaway streams remain undetected at 256KB
 D-W10-4 | trigger: tool-frequency fires on legitimate bulk work | options: (a) remove detector (b) make it opt-in via config | chosen: b | why: tool-name frequency is not a loop signal (SOTA uses action-observation cycles / same-args dedup); opt-in preserves the incident tool without default false kills | revisit-if: an opt-in deployment reports a missed varied-args storm
 D-W10-5 | trigger: stop-guard corrective prompt offers no "already complete" exit | options: (a) keep accusatory text (b) add a short completion exit and soften state-check wording | chosen: b | why: a model that is actually complete otherwise must fabricate work or refuse; the prompt must name the legal completion action | revisit-if: models use the exit to skip genuinely incomplete work
 D-W11-1 | trigger: baseline compat has 2 pre-existing failures (E3 stale-latch, G9 no-newline) | options: (a) block on them (b) quarantine by scope + proceed | chosen: b | why: the fail-set is identical to the W10 baseline and unrelated to the stop-guard diff; every wave compares the compat fail-set against its own baseline | revisit-if: E3/G9 change state or a new compat failure appears
 D-W11-2 | trigger: stale wave2 PAUSED packet in tests/paused_state.md from a different task | options: (a) leave it (b) archive it under tests/archive/ (c) delete it | chosen: b | why: the user directive is the W11 handoff, not the wave2 capability-axis gate; archiving preserves the resume packet without letting an unrelated pause block this wave | revisit-if: the user resumes the wave2 capability-axis decision
 D-W11-3 | trigger: P0-1 final-run was self-reported text and could be forged | options: (a) keep text match (b) require corroborating assert output/bound artifact (c) require a signed seal for every completion | chosen: b | why: (c) would block projects that do not use evidence_seal, while (b) binds the claim to the command's own output without changing the evidence toolchain | revisit-if: forged assert output lines become an observed failure class (then bind to a signed run id)
 D-W11-4 | trigger: a model-writable `- seal:` line + evidence_manifest could self-attest completion | options: (a) accept verified seal (hash files + code fingerprint) (b) remove seal as final-run evidence and require the command's assert output / a bound log | chosen: b | why: the manifest is model-writable and replicate-verifying the code fingerprint in the hot guard adds cost/complexity; the wave already requires `- assert-run: assert_artifacts.py: all N checks pass`, so seal-only completion is no longer a supported shape | revisit-if: users need seal-only completion offline (then add a verified-seal helper with realpath + hashes + fingerprint)
 D-W12-1 | trigger: typed `final-run` + typed `assert_artifacts.py: all N checks pass` can still be forged together | options: (a) accept as residual (b) require a signed run id from a trusted host | chosen: a | why: without a host-held signing key or out-of-band executor, any text/artifact the agent can read it can also write; verified seal raises the cost but does not make it cryptographic. The runtime guard still catches the common silent-stop case | revisit-if: a trusted executor or signed in-toto/SLSA attestation is available
-D-W12-2 | trigger: D-W11-4 rejected seal-only completion because the manifest was unverified | options: (a) keep rejection (b) verify manifest file hashes + code fingerprint and accept seal-only | chosen: b | why: evidence_seal.py's manifest is reproducible from the tree; verifying it restores a legitimate seal-only path without accepting a model-typed `- seal:` line | revisit-if: the manifest format or fingerprint algorithm changes
+D-W12-2 | trigger: D-W11-4 rejected seal-only completion because the manifest was unverified | options: (a) verify manifest hashes + fingerprint and accept seal-only (b) keep seal-only unsupported and keep assert-run/bound-log as the completion contract | chosen: b | why: a manifest proves the tree's content, not that assert_artifacts.py ran; accepting seal-only reopens D-W11-4's exact gap. Keep the verifier as a diagnostic, never as completion evidence | revisit-if: the manifest is extended with a trusted, host-produced assert-run attestation
 D-W12-3 | trigger: v2 has no user-role events and was debt-only | options: (a) enable v2 corrective prompts (b) keep debt-only | chosen: b | why: the whitelist (read-only/awaiting/DOC) is still weaker without user-role boundaries; a false v2 prompt costs more than a journaled debt, and Tier-2 review sees the debt | revisit-if: v2 exposes user-role events or a reliable user-turn boundary
 D-W12-4 | trigger: role-less v1 mid-task idle can lose an incomplete-stop prompt | options: (a) preserve write evidence across idle (cross-task false negatives) (b) reset at idle (mid-task false negative) | chosen: b | why: cross-task false negatives are a security bypass; a mid-task idle with no later write is a rarer residual and remains journaled/visible in the log | revisit-if: a v1 host exposes a task boundary without user roles
 D-W12-5 | trigger: repo push is a deploy/release action | options: (a) local commit only (b) commit + push to origin/main | chosen: b | why: the user explicitly asked to clear all remaining items, which includes the repo publish leftover; push is limited to the skill payload + bilingual changelog, no force, no unrelated eval workspace files | revisit-if: the push is rejected or the remote diverged
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index 98f707b..4e44a4e 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -521,32 +521,34 @@ const EVIDENCE_PATH_RE = /(^|\/)(tests|docs|memory|\.vibeweaver)\//i
 const EVIDENCE_FILE_RE = /(^|\/)(acceptance\.md|verification_log\.md|working_note\.md|gate_audit\.md|paused_state\.md|decisions\.md)$/i
 // W11: prose/asset writes are legitimate under a Class DOC claim; anything
 // else (code/config/binary data) is cross-checked as a code write.
 const PROSE_WRITE_RE = /(?:\.(md|txt|rst|log|png|webm|wav|mp4|mp3|docx|doc|xlsx|xls|pptx|ppt|pdf|odt|ods|odp|rtf|odg|epub|mht|docm|xlsm|pptm|html|htm)|(^|\/)(LICENSE|NOTICE|COPYING|README|CHANGELOG|AUTHORS))$/i
 // W11 re-review: code-write detection is extension/path based, NOT "not
 // prose" — a read-only audit writing findings.csv/report.json is not code.
 const CODE_WRITE_RE = /\.(py|js|mjs|ts|tsx|jsx|go|rs|java|c|cc|cpp|h|hpp|rb|php|cs|kt|swift|m|scala|pl|sh|bash|css|scss|sass|less|vue|svelte|astro|sql|json|jsonc|yaml|yml|toml|xml|ini|cfg|conf|properties|gradle|lock|mk|env|proto|graphql)$/i
 const REPORT_PATH_RE = /(^|\/)(reports?|output|outputs|artifacts?|findings?|results?|summaries|summary)\//i
 const REPORT_NAME_RE = /(^|\/)(report|reports|finding|findings|result|results|summary|analysis)[^/]*\.(html?|json|ya?ml|xml|csv|tsv|txt|md)$/i
 const DATA_REPORT_NAME_RE = /(^|\/)(data|metrics|audit|stats|coverage|table|tables|numbers)[^/]*\.(json|ya?ml|csv|tsv|txt)$/i
-const CONFIG_NAME_RE = /(^|\/)(config|schema|package|settings|manifest|tsconfig|webpack|vite|rollup|babel|requirements|pnpm-lock|package-lock|yarn\.lock|Cargo\.lock|poetry\.lock|composer\.lock)[^/]*\.(json|jsonc|ya?ml|toml|xml|ini|cfg|conf|js|ts|txt|lock)$/i
+const CONFIG_NAME_RE = /(^|\/)(config|schema|package|settings|manifest|tsconfig|webpack|vite|rollup|babel|requirements|pnpm-lock|package-lock|yarn\.lock|Cargo\.lock|poetry\.lock|composer\.lock|app|appsettings|angular|docker-compose|compose|helm|values|chart)[^/]*\.(json|jsonc|ya?ml|toml|xml|ini|cfg|conf|js|ts|txt|lock)$/i
+const REPORT_INDEX_RE = /(^|\/)(reports?|coverage|outputs?|artifacts?|findings?|results?|summaries|summary)\/index\.html?$/i
 const EXTENSIONLESS_CODE_RE = /(^|\/)(Makefile|Dockerfile|Containerfile|go\.mod|go\.sum|Gemfile|Gemfile\.lock|Procfile|CMakeLists\.txt|Rakefile|Justfile|Brewfile)$/i
-const inCodeDir = (fp) => /(^|\/)(src|lib|app|apps|packages?|server|internal|core|services?|backend|frontend|cmd|pkg|modules?|daemon)\//i.test(fp)
+const inCodeDir = (fp) => /(^|\/)(src|lib|app|apps|packages?|server|internal|core|services?|backend|frontend|cmd|pkg|modules?|daemon|scripts|config|deploy|infra|k8s|helm|charts)\//i.test(fp)
 const isCodeWritePath = (fp) => {
   if (typeof fp !== "string" || !fp) return false
   if (EXTENSIONLESS_CODE_RE.test(fp)) return true
   if (/(^|\/)README\.html?$/i.test(fp)) return false
   if (/\.(html?|htm)$/i.test(fp)) {
     if (/(^|\/)(docs|tests|memory)\//i.test(fp)) return false
     // Only a report-NAMED html outside a code dir is exempt; a UI app under
-    // output/ or src/report.html is code.
-    if (REPORT_NAME_RE.test(fp) && !inCodeDir(fp)) return false
+    // output/ or src/report.html is code. Generated report sites index.html
+    // under a report dir are reports.
+    if ((REPORT_NAME_RE.test(fp) || REPORT_INDEX_RE.test(fp)) && !inCodeDir(fp)) return false
     return true
   }
   if (CODE_WRITE_RE.test(fp)) {
     // Report/data artifacts are not code — but ONLY report-shaped extensions,
     // never a code/config file that happens to live under output/reports/.
     if (/(^|\/)(reports?|output|outputs|artifacts?|findings?|results?|summaries|summary)\//i.test(fp)
       && !CONFIG_NAME_RE.test(fp)
       && /\.(json|jsonc|ya?ml|xml|csv|tsv|txt|md|html?)$/i.test(fp)) return false
     if (REPORT_NAME_RE.test(fp) && !inCodeDir(fp)) return false
     if (DATA_REPORT_NAME_RE.test(fp) && !inCodeDir(fp)) return false
@@ -674,20 +676,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     if (!s.msgSeqAt) s.msgSeqAt = {} // messageID → monotonic observation order (same-ms safe)
     if (!Number.isFinite(s.msgSeq)) s.msgSeq = 0
     if (!s.partSeqAt) s.partSeqAt = {} // text-partID → monotonic observation order (W11 gate ordering)
     if (!s.gateSeqAt) s.gateSeqAt = {} // text-partID → seq when the gate marker FIRST appeared
     if (!s.gateCountAt) s.gateCountAt = {} // text-partID → gate marker count (id-less part detection)
     if (!Number.isFinite(s.partSeq)) s.partSeq = 0
     if (!Number.isFinite(s.partSeqPruneAt)) s.partSeqPruneAt = 0
     if (!s.msgChurnAt) s.msgChurnAt = [] // messageID change times (W11 churn guard)
     if (!Number.isFinite(s.userLogLen)) s.userLogLen = null // verification_log length at the user turn
     if (typeof s.userLogHash !== "string") s.userLogHash = "" // sha1 of that prefix (rewrite detection)
+    if (!Number.isFinite(s.userDecisionsLen)) s.userDecisionsLen = 0 // decisions.md length at the user turn
     if (!Array.isArray(s.turnWritePaths)) s.turnWritePaths = [] // current-turn writes (bounded, audit aid)
     if (!Array.isArray(s.turnMsgIDs)) s.turnMsgIDs = [] // role-less turn text messageIDs (v2 gate scope)
     if (s.turnCodeWrite === undefined) s.turnCodeWrite = false // sticky: a known code write this turn
     if (!Number.isFinite(s.lastTaskWritePartSeq)) s.lastTaskWritePartSeq = NaN
     if (s.lastTaskWriteUnknown === undefined) s.lastTaskWriteUnknown = false
     if (s.toolFreqWarned === undefined) s.toolFreqWarned = false // W12 warn-only layer (once/session)
     if (s.lastUserMid === undefined) s.lastUserMid = null
     if (s.usage === undefined) s.usage = null // last assistant message telemetry
     if (!Number.isFinite(s.createdTs)) s.createdTs = Date.now() // session-scope anchor for stop-guard whitelists (F5)
     // W11 re-review: v2/no-user-event hosts need a session-start log boundary
@@ -1346,24 +1349,27 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
         const pm = Math.floor(statSync(pp, { throwIfNoEntry: false })?.mtimeMs ?? 0)
         pausedState = pm >= sessionStart && sessionStart > 0
           && typeof core.pausedPacketValid === "function" && core.pausedPacketValid(safeRead(pp))
           && typeof core.pausedDeclaration === "function" && core.pausedDeclaration(aTail)
       } catch {
         /* absent */
       }
       try {
         const dp = path.join(root, "tests", "decisions.md")
         const dm = Math.floor(statSync(dp, { throwIfNoEntry: false })?.mtimeMs ?? 0)
+        const decText = safeRead(dp)
+        const decLen = Number.isFinite(sess.userDecisionsLen) ? sess.userDecisionsLen : 0
+        const decTurn = decText.length >= decLen ? decText.slice(decLen) : decText
         classE = dm >= sessionStart && sessionStart > 0
-          && typeof core.classERecordValid === "function" && core.classERecordValid(safeRead(dp))
+          && typeof core.classERecordValid === "function" && core.classERecordValid(decTurn)
           && typeof core.classEUserApproval === "function" && core.classEUserApproval(uText)
-          && /Class-E/i.test(aTail)
+          && typeof core.classEDeclaration === "function" && core.classEDeclaration(aTail)
       } catch {
         /* absent */
       }
       // userStop: plugin-authored prompts are stripped first (review F1 — the
       // guard must never whitelist itself), then a DIRECTIVE-shaped match with
       // negation exclusion ("don't stop" is not a stop directive — F6).
       const userStop =
         /(^\s*(?:please\s+)?(?:stop|cancel|quit)\b(?!\s+(?:the|a|an)\s)|\bplease\s+(?:stop|cancel|quit)\b|\b(?:stop|cancel|quit)\s+(?:here|now|it|this|coding|working|for today)\b|停一下|停下来|停止吧|别做了|别再做|取消吧|到此为止|今天到这)/i.test(
           uText
         ) && !/((?:don't|do not|never)\s+(?:stop|cancel|quit)|不要停|别停|不能停)/i.test(uText)
@@ -1511,36 +1517,37 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
           sess.lastUserMid = info.id
           sess.lastUserAt = Date.now()
           // W10 id-less hosts: a genuine user turn is the reset boundary;
           // otherwise turnChars accumulates for the whole session.
           sess.turnChars = 0
           sess.turnCeilingAt = 0
           sess.reasoningChars = 0
           sess.reasoningCeilingAt = 0
           sess.msgChurnAt = []
           sess.turnMsgIDs = []
-          sess.toolFreqWarned = false
           // W11: evidence written BEFORE this user message belongs to an
           // earlier task. Completion/class checks read only the log slice
           // appended after this point.
           sess.turnWritePaths = []
           sess.turnCodeWrite = false
           sess.lastTaskWriteUnknown = false
           sess.lastTaskWritePartSeq = NaN
           try {
-            const uRoot = findProjectRoot([directory])
+            const uRoot = findProjectRoot([directory]) || directory
             const uLog = uRoot ? safeRead(path.join(uRoot, "tests", "verification_log.md")) : ""
             sess.userLogLen = uLog.length
             sess.userLogHash = hashText(uLog)
+            sess.userDecisionsLen = uRoot ? safeRead(path.join(uRoot, "tests", "decisions.md")).length : 0
           } catch {
             sess.userLogLen = 0
             sess.userLogHash = hashText("")
+            sess.userDecisionsLen = 0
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
@@ -1659,28 +1666,64 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     sess.lastTaskWriteAt = Date.now()
     sess.lastTaskWritePath = fp
     sess.lastTaskWriteMsgID = messageID || null
     sess.lastTaskWriteUnknown = unknown
     sess.lastTaskWritePartSeq = nextPartSeq(sess)
   }
   // W11: v1 hosts may write files through bash (`cat > src/a.ts`). A silent
   // stop after only such a write must still be caught. Conservative parse:
   // only explicit redirects / tee / cp / mv targets; evidence paths are
   // filtered by recordWriteEvidence.
+  const stripHeredocBodies = (command) => {
+    if (typeof command !== "string" || !command.includes("<<")) return command
+    let out = ""
+    let i = 0
+    let q = null
+    while (i < command.length) {
+      const ch = command[i]
+      if (q) { out += ch; if (ch === q) q = null; i++; continue }
+      if (ch === "'" || ch === '"') { q = ch; out += ch; i++; continue }
+      if (ch === "<" && command[i + 1] === "<") {
+        let j = i + 2
+        if (command[j] === "-") j++
+        while (j < command.length && /\s/.test(command[j])) j++
+        const dq = command[j] === "'" || command[j] === '"' ? command[j] : ""
+        let delim = ""
+        if (dq) {
+          j++
+          const start = j
+          while (j < command.length && command[j] !== dq) j++
+          delim = command.slice(start, j); j++
+        } else {
+          const start = j
+          while (j < command.length && !/[\s;&|]/.test(command[j])) j++
+          delim = command.slice(start, j)
+        }
+        if (!delim) { out += command.slice(i, j); i = j; continue }
+        const nl = command.indexOf("\n", j)
+        if (nl < 0) { out += command.slice(i); break }
+        out += command.slice(i, nl + 1)
+        const end = command.indexOf("\n" + delim, nl)
+        if (end < 0) { i = command.length; break }
+        const endLine = command.indexOf("\n", end + 1)
+        i = endLine < 0 ? command.length : endLine + 1
+        continue
+      }
+      out += ch; i++
+    }
+    return out
+  }
   const bashWriteTargets = (command) => {
     if (typeof command !== "string" || !command) return []
-    // A heredoc body is data, not a command line; the redirect lives on the
-    // first line, possibly AFTER `<<'EOF'` (`cat <<EOF > src/a.ts`). Scan the
-    // first line when a heredoc is declared, otherwise the whole command.
-    const heredocAt = command.indexOf("<<")
-    const nl = command.indexOf("\n")
-    const first = heredocAt >= 0 && nl > heredocAt ? command.slice(0, nl) : command
+    // Quote-aware heredoc removal: a quoted `<<` in an echo is not a heredoc,
+    // and a redirect after the delimiter is still visible on the header line.
+    const first = stripHeredocBodies(command)
     const out = []
     let q = null
     let esc = false
     for (let i = 0; i < first.length; i++) {
       const ch = first[i]
       if (esc) { esc = false; continue }
       if (ch === "\\") { esc = true; continue }
       if (q) { if (ch === q) q = null; continue }
       if (ch === "'" || ch === '"') { q = ch; continue }
       if (ch !== ">") continue
@@ -2155,21 +2198,20 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     // W11: v2 has no user-role boundary; clear the turn write evidence and
     // re-anchor the log at idle so a later task cannot inherit an earlier
     // CODE write or a completed old block. Role-less v1 hosts keep their
     // session-start snapshot (their writes stay attributable).
     const s2 = state.sessions[sessionID]
     const hasUserRole = !!(s2 && s2.roles && Object.values(s2.roles).includes("user"))
     const roleLess = !hasUserRole
     if (s2 && (!hasTelemetry || roleLess)) {
       s2.turnWritePaths = []
       s2.turnMsgIDs = []
-      s2.toolFreqWarned = false
       s2.turnCodeWrite = false
       s2.lastTaskWriteAt = 0
       s2.lastTaskWritePath = ""
       s2.lastTaskWriteUnknown = false
       s2.lastTaskWritePartSeq = NaN
       // A host with no user-role boundary has no other way to scope a turn;
       // clear the gate bookkeeping so an old gate cannot whitelist the next
       // one. Keep textParts/partMsg so the normal audit can still see the
       // completion text (T22 latch self-clear depends on it).
       s2.gateSeqAt = {}
