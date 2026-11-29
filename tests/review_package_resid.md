# Review package — residuals wave (63b5df2..HEAD)

## git log
80b3b54 closure: residuals wave — tool-frequency layer + values-free full-count patterns + four-copy propagation & release (FCV 7/7, assert 53/0)
b73f05e wip-iter-4: propagation + release (4-copy sync, CHANGELOG/README, push a302d33)
675154d wip-iter-3: red lines + tool-frequency contract + TESTING_PROTOCOLS back under 45KB (44966B)
2ca5d22 wip-iter-2: tool-frequency layer + values-free full-count patterns GREEN (272/0)

## git diff --stat
 SKILL.md                                   |   2 +-
 TESTING_PROTOCOLS.md                       |  77 +++----
 memory/MEMORY.md                           |   2 +-
 memory/fix_loopguard_identical_tool_run.md |  10 +
 scripts/audit_selftest.mjs                 | 137 +++++++++++-
 scripts/vibeweaver-audit-core.js           |  70 ++++--
 tests/acceptance.md                        |  16 +-
 tests/baseline-residuals-20261014.log      | 348 +++++++++++++++++++++++++++++
 tests/compat-residuals-20261014.log        |  38 ++++
 tests/decisions.md                         |   7 +
 tests/fcv_brief.md                         |  67 +++---
 tests/fcv_report.md                        |  22 +-
 tests/selftest-residuals-final.log         | 280 +++++++++++++++++++++++
 tests/sweep-residuals-final.log            |  43 ++++
 tests/verification_log.md                  |  14 ++
 vibeweaver-audit.js                        |  15 +-
 16 files changed, 1024 insertions(+), 124 deletions(-)

## git diff -U10
diff --git a/SKILL.md b/SKILL.md
index dee7102..e41e60c 100644
--- a/SKILL.md
+++ b/SKILL.md
@@ -724,21 +724,21 @@ Full ~40-item list: COMPLETION_GATE.md §PRE-OUTPUT (R1b). Before declaring done
 - [ ] Lane L or weak-oracle: `tests/fcv_report.md` exists → `Fresh-verify: pass` (§V1) · Lane L: adversarial review dispatched (§V4)
 - [ ] config from the project config file (never hardcoded) · acceptance checklist passed
 
 **If any item is unchecked, return to fix it. Do NOT output "done".**
 **State-transition permission:** once every PRE-OUTPUT checklist item
 (COMPLETION_GATE §PRE-OUTPUT, the full ~40-item list this core list
 summarizes) is checked and `assert_artifacts.py` exits 0, no further
 evidence-producing tool calls are expected — proceed through the remaining
 documented completion steps (sync/push/memory) and emit the completion
 output; never pad the transition with `echo`/narration tool calls
-(loop-guard `noop-bash` / `identical-tool-run` interrupt them, TESTING_PROTOCOLS §A4.10).
+(loop-guard `noop-bash`/`identical-tool-run`/`tool-frequency`, TESTING_PROTOCOLS §A4.10).
 
 ## Reference Files (companion files)
 
 All companions link one level deep from this file; reading them at a Read
 Contract trigger is **MANDATORY** (in full, via the Read tool); do not
 pre-load beyond the active branch. Every file ≤ 45 KB so one Read returns it
 un-truncated.
 
 - [TESTING_PROTOCOLS.md](TESTING_PROTOCOLS.md) — **R1.** §A4.1 full loop
   protocol · §A4.6 debugging · §A4.7/§A4.7b/§A4.8/§A4.9 canonical · §A4.10
diff --git a/TESTING_PROTOCOLS.md b/TESTING_PROTOCOLS.md
index 5c0754e..a9a664b 100644
--- a/TESTING_PROTOCOLS.md
+++ b/TESTING_PROTOCOLS.md
@@ -191,26 +191,24 @@ criteria. ONE criterion = ONE pass/fail sentence a verifier can answer yes/no.
 **Step 2 — Act + Capture (modality-aware):** Playwright performs the
 operation; capture evidence per the verifier mode announced in Step 0.
 Save to `tests/` with descriptive names. Template: [APPENDIX.md §A1](APPENDIX.md).
 
 **Narration ≠ execution (binding):** a tool call announced in prose is NOT
 the call — only an emitted tool invocation is. Never `echo`/`printf` intent
 markers as bash calls; if your reasoning names a tool, the next emission is
 THAT tool call. Bare literal `echo`/`printf` narration runs (≥4 consecutive,
 no side effects) are mechanically interrupted (loop-guard `noop-bash`); the
 interrupt IS the stall declaration (§A4.10 — log `- stall: noop-bash …`).
-**Repetition ≠ progress (binding):** re-issuing the SAME tool call with the
-SAME arguments (≥4 consecutive distinct calls, any tool — MCP included) is
-mechanically interrupted (loop-guard `identical-tool-run`); that interrupt
-IS the stall declaration (log `- stall: identical-tool-run …`). Vary the
-arguments or the tool and carry a one-line diagnosis; legitimate polling
-varies its cursor/timeout instead of re-issuing an identical call.
+**Repetition ≠ progress (binding):** re-issuing the SAME call with the SAME
+arguments (≥4 distinct calls, any tool — MCP included) is `identical-tool-run`;
+hammering ONE tool with varying args (≥20 distinct calls) is `tool-frequency`.
+Each interrupt IS the stall declaration (§A4.10).
 Decorated variants (`>`/`|`/`$(…)`/chained) and interleaved real-action
 loops are known gaps.
 
 Capture set per mode (mm-sensor loaded):
 
 | Verifier mode | Captured evidence (per flow) |
 |---------------|------------------------------|
 | `model-native [image]` | `tests/<flow>.png` screenshots (before / during / after) — graded via Read tool under §A4.1.1 |
 | `mm-sensor [video+audio]` | `tests/<flow>.mp4` (Playwright `record_video` → ffmpeg transcode from webm) + `tests/<flow>_audio.wav` (in-page Web Audio capture, injected via `add_init_script`) + `tests/<flow>_final.png` (terminal-state screenshot) |
 | `mm-sensor [video]` | `tests/<flow>.mp4` + `tests/<flow>_final.png` (audio capture skipped) |
@@ -669,27 +667,26 @@ from J-Space Cognition Suite (see repo README → Attribution).
 
 ### DROWNING DETECTION — recognize it early
 
 Stall signals: the same sub-problem re-derived with no new constraint ·
 constraints flip-flopping between iterations · the same test failing with a
 mobile but related error · three failed fixes on the same problem (§A4.6
 escalation) · **≥4 consecutive no-op bash calls** — bare `echo`/`printf`
 narration markers standing in for an announced tool call; the loop-guard's
 `noop-bash` finding interrupts this mechanically, and the interrupt itself
 IS a stall declaration (log `- stall: noop-bash …` and take the escape
-below). **≥4 consecutive identical tool calls** — the same (tool, canonical
-args) call re-issued with no intervening action (MCP tools included; pid
-re-observations of one call do not count); the loop-guard's
-`identical-tool-run` finding interrupts this mechanically, and the interrupt
-itself IS a stall declaration (log `- stall: identical-tool-run …` and take
-the escape below). **Any two signals → declare the stall explicitly in the
-log**
+below). **≥4 consecutive identical tool calls** (same tool + canonical args,
+MCP included; pid re-observations don't count) → `identical-tool-run`
+interrupt; **≥20 consecutive same-tool calls** (single-tool storm, args
+vary) → `tool-frequency` interrupt. Each interrupt IS the stall declaration
+(log `- stall: <kind> …`, take the escape below). **Any two signals → declare
+the stall explicitly in the log**
 (`- stall: <signals> — stopping pure iteration`). An undeclared stall
 becomes silent guessing, which looks exactly like reasoning right up until
 it is wrong.
 
 ### PARAMETRIZE — make the unknown finite (before the next direction is chosen)
 
 1. Name exactly what the failed iterations could not settle. One unknown per
    line, in the log.
 2. Enumerate plausible values as a **finite candidate set** (`timeout ∈
    {30s, 60s, 120s}`; `the bug is in {routing, auth middleware, handler,
@@ -749,55 +746,39 @@ After parametrizing, the next direction MUST be one of:
 
 Shifting to vagueness, to summarizing the problem, or to "let me try it
 again" is not a licensed shift. And: if the same wall returns a **third
 time**, the problem is mis-framed, not mis-solved — restate it in different
 primitives (→ §A4.6 escalation to the user).
 
 ---
 
 ## A4.11 PAUSED Protocol & Operating Modes (COV-12 companion)
 
-**Modes.** Every task declares `Mode: AUTO` (default) or `Mode: GUIDED`
-in ZERO. Modes govern ONLY Class-I interaction points; the evidence gates
-(COV-1/2/5/7, assert exit-0, A4.9, Memory Gate) are mode-invariant — neither
-mode turns a FAIL into a PASS.
-
-**Class-I points** (mode-dependent): I1 ambiguous request → GUIDED asks /
-AUTO derives the most conservative interpretation → ADR · I2 vague
-acceptance criteria → GUIDED asks / AUTO derives strict criteria from the
-request's explicit words → ADR · I3 Design Gate A/B → GUIDED confirms /
-AUTO records the approach as ADR · I4 baseline pre-existing failures →
-GUIDED awaits decision / AUTO proceeds only with failures provably out of
-task scope (named) · I5 mid-loop criterion edit → GUIDED asks / AUTO ADR
-quotes the exact edit · I6 cap/stall → GUIDED reports / AUTO shifts via
-§A4.10 first, PAUSED packet only on a SECOND capped sub-problem.
-
-**Class-E hard stops** (BOTH modes — AUTO never auto-decides): COV-11
-untrusted-content conflict · production deploy / release to real users ·
-destructive or irreversible ops outside the project tree (force-push, data
-deletion, infra mutation) · credential exposure beyond what the task
-provided · `assert_artifacts.py` exit 1 with no legal repair path ·
-anything the user asked to be consulted on.
-
+Full contract: WORKFLOWS_EXTENDED §M/§P (R9). Binding summary:
+**Modes** — every task declares `Mode: AUTO` (default) or `Mode: GUIDED` in
+ZERO; modes govern ONLY Class-I interaction points (I1 ambiguous request ·
+I2 vague acceptance criteria · I3 Design Gate A/B · I4 baseline pre-existing
+failures · I5 mid-loop criterion edit · I6 cap/stall — AUTO shifts via
+§A4.10 first, PAUSED packet only on a SECOND capped sub-problem), NEVER the
+evidence gates (COV-1/2/5/7, assert exit-0, A4.9, Memory Gate).
+**Class-E hard stops (BOTH modes, never auto-decided):** COV-11
+untrusted-content conflict · production deploy/release to real users ·
+destructive or irreversible ops outside the project tree · credential
+exposure beyond what the task provided · `assert_artifacts.py` exit 1 with
+no legal repair path · anything the user asked to be consulted on.
 **ADR format** (`tests/decisions.md`, append-only):
 ```
 ## D-3 | <ISO time> | iter 2
 trigger: <Class-I point> | options: <2-3> | chosen: <safest>
 why: <one falsifiable clause> | revisit-if: <invalidating condition>
 ```
 Completion adds `[Decisions] N auto-decisions → tests/decisions.md` before
 the table. User veto of an ADR = feedback memory (A7.9) + redo next wave.
-
-**PAUSED packet** (both modes, any stop — SKILL.md §3.4): write
-`tests/paused_state.md` AND end the turn with the same one-liner:
-```
-[PAUSED] gate=<name> | question=<one line> | options=<2-3> | default-if-continue=<option> | state=<wave, files touched, next step>
-```
-**Resume contract:** user "continue" = approval of `default-if-continue`
-(NOT a re-plan). On resume: clear `paused_state.md`, append
-`- resumed: <default> approved` to `verification_log.md`, continue from
-`state:`. Re-entry order: paused_state → acceptance.md (full) →
-verification_log tail (~40 lines) → §1 covenant.
-
+**PAUSED packet** (any stop — SKILL.md §3.4): write `tests/paused_state.md`
+AND end the turn with the same
+`[PAUSED] gate=<name> | question=<one line> | options=<2-3> | default-if-continue=<option> | state=<wave, files touched, next step>`
+one-liner. Resume: user "continue" approves `default-if-continue` (NOT a
+re-plan); clear the file, append `- resumed: <default> approved` to
+`verification_log.md`, continue from `state:`. Re-entry order: SKILL.md §3.3.
 **AUTO runaway bound:** at most ONE extra autonomous direction per stop
 type; ≥3 ADRs on the SAME sub-problem → next stop escalates to PAUSED
-regardless of mode — the mode buys autonomy, not license to spin.
+regardless of mode.
diff --git a/memory/MEMORY.md b/memory/MEMORY.md
index 006adeb..a3ccdba 100644
--- a/memory/MEMORY.md
+++ b/memory/MEMORY.md
@@ -25,21 +25,21 @@
 
 ## External References
 - [GitHub Repo](reference_github_repo.md) — logandoo/vibeweaver remote + local repo path + verify harness
 
 ## Fix Tracking
 - ⏳ [Fix: release 日志 append-only](fix_release_journal_append.md) — RELEASES_CAP 连坐渲染丢行 + 区段被 packet 引用头遮蔽；全段扫描 merge + T33a–f（repo a2413fd）
 - ⏳ [Fix: selftest fixture 漂移](fix_selftest_fixture_drift.md) — wave19 group-20 创建侧规则后 scaffoldComplete 缺 working-note 行致六项级联；一行修复 219/6→0（dev b316a51）
 - ⏳ [Fix: payload 守卫/安装器缺口](fix_payload_guard_installer_gap.md) — VERIFICATION_UPGRADES.md 自 wave13 起未被安装 + PAYLOAD_FILES 缺 3 条目 + dev 缺 scan_secrets/ab；已修并四副本同步（repo dc0e6d8）
 - ⏳ [Fix: loop-guard blind spots](fix_loopguard_blindspots.md) — reasoning 通道/counter 墙（严格+1）/turn 上限 64KB（turnCeilingAt 窗口）/标点墙 2KB；`#r` 后缀双计数教训；pin 空转须 revert 检验；id-less=per-session 兜底
 - ⏳ [Fix: loop-guard "Stop it." wall](fix_loopguard_stopit_wall.md) — 尾随空白种子洞/内嵌行 gate 洞/episode 闩锁洞；gate=256（128 放开表行 FP）；整尾 rtrim 会打断硬换行墙行对齐（N1）；每通道 fireMsgID
-- ⏳ [Fix: loop-guard identical-tool-run](fix_loopguard_identical_tool_run.md) — 同 (tool, canonical args) 连发 ≥4（MCP 含）检测器（distinct pid、D-5 不折叠）；配置 `loopGuardIdenticalRunMin`；残留=变参高频层
+- ⏳ [Fix: loop-guard identical-tool-run](fix_loopguard_identical_tool_run.md) — 同 (tool, canonical args) 连发 ≥4 + 同 tool 变参连发 ≥20（`tool-frequency`，deer-flow L2）双检测器；pattern 全值自由；配置 `loopGuardIdenticalRunMin`/`loopGuardToolFrequencyMin`；D-5 不折叠
 - ✅ [Fix: Audit Latch Same-Session Escape](fix_audit_latch_same_session_escape.md) — wave13: new-task acceptance release key + BAD-signature no-re-latch guard (multi-wave DOC→CODE deadlock root cause)
 - ⏳ [Fix: Audit RED Latch Deadlock](fix_audit_red_latch_20260821.md) — Session-scoped latch + stale release + nested tests exemption (awaiting user confirmation)
 - ⏳ [Fix: wave6 consistency](fix_wave6_consistency.md) — covenant-count drift (all 11→12) + T6 `--calib` guard/skip hardening (commit 904dd02)
 - ⏳ [Fix: opencode v2.0 plugin dual-compat](fix_opencode_v2_plugin_dual_compat.md) — default export {id, server, setup}; both loaders verified (commit 935f0e6)
 - ⏳ [Fix: v1 startup noise + C8 self-clearing + loop-guard](fix_startup_noise_c8_loopguard.md) — hybrid bridge silent; C8 flags once/root (final-only); degenerate-generation interrupt+correct (commit 79f87d5)
 
 ## Key Dependencies & Conventions
 - Per-skill `README.md` NEVER enters a sync payload (verify_skill one-level-link rule); changelog goes to repo-root README + commit message
 - The installed plugin pair (`~/.config/opencode/plugins/`) only takes effect after an opencode restart
 - opencode plugin contracts (v1 readV1Plugin + legacy iterate · v2 PluginModule default-only schema · v2 hook/event shapes · 1.18.32 hybrid bridge partial-ctx): see [opencode v1/v2 plugin contracts](reference_opencode_plugin_contracts.md)
diff --git a/memory/fix_loopguard_identical_tool_run.md b/memory/fix_loopguard_identical_tool_run.md
index f031c9e..8b3df82 100644
--- a/memory/fix_loopguard_identical_tool_run.md
+++ b/memory/fix_loopguard_identical_tool_run.md
@@ -48,20 +48,30 @@ repeat-tool-reminder chain key；`toolIdentity` 对 args 字符串二次规范
 
 **D-5 边界（红线已同步）：** D-5 拒绝的是把相同观测折叠进 noop-bash 计数；
 本检测器只数 distinct part id（pid 去重、永不折叠），与 D-5 正交。契约文本
 （TESTING_PROTOCOLS §A4.1「Repetition ≠ progress」+ §A4.10 stall signals +
 SKILL.md 状态迁移段）同波更新。
 
 **Threshold rationale:** 4 = NOOP_RUN_MIN 对齐；事故类 O(100) 连发，合法
 同参轮询突发 ≤3，业界 nudge bar 是 2-3（grain 第 3 次即 block、deepseek
 首阈值即提醒），且干预是预算 2 的软提示。FP 代价=一次 nudge。
 
+**Residuals wave (2026-10-14 同日清偿):** deferred minors 全清——pattern 全值
+自由（key 计数取代 key 名，注入面唯一闭合解）· 计数改全 run 长度 · malformed
+（非字符串 tool）保守 break · acceptance #1 措辞修订（D-itr-4）；并落地
+**tool-frequency 层**（deer-flow Layer 2）：`toolFrequencyFinding` 尾随同
+tool distinct-pid 变参连发 ≥20（config `loopGuardToolFrequencyMin`，整数≥4）
+→ `{kind:"tool-frequency"}`，接入 tool 通道第三候选（noop → identical →
+frequency），corrective 含 `- stall: tool-frequency` 契约句。阈值 20 的取舍
+见 D-itr-4。四副本传播（dev≡system≡open-source≡repo）+ repo README/CHANGELOG
+补载同波收口。
+
 **Deferred minors (review, 2026-10-14):** pattern 仍插入 key **名**（值已闭）；
 pattern 计数报告 minRun 非全 run 长；unknown-args 且 `t.tool` 非字符串时 skip
 而非 break；acceptance #1 "args preview" 措辞 vs 值自由形状（D-itr-3 已旗标）。
 
 **Known gap (残留):** 变参高频层（同一工具大量不同参数——deer-flow loop
 detection 的 Layer 2 / per-tool-type frequency）与 turn 级工具调用次数
 天花板未做；`.vibeweaver` 宿主侧硬 block（grain storm.rs 形态）明确否决
 （误报偏置）。评估报告中的「同一调用连发」类已闭合，变参类待实报再评估。
 
 **Lesson:** 盲区审计要按「通道 × 粒度」矩阵做：noop-bash 波补了 tool 通道
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index d18cdf2..d334020 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -7,21 +7,21 @@
 // Exit 0 only when every fixture expectation holds; calibration is
 // informational (printed, not failed) — it exists to tune regexes.
 
 import { execFileSync } from "node:child_process"
 import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
 import { pathToFileURL } from "node:url"
 import path from "node:path"
 
 const AUDIT_MODULE = path.resolve(import.meta.dirname, "..", "vibeweaver-audit.js")
 const CORE_MODULE = path.resolve(import.meta.dirname, "vibeweaver-audit-core.js")
-const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopGuardDecision, stopGuardPrompt, identicalToolRunFinding, toolIdentity, canonicalJson } = await import(pathToFileURL(CORE_MODULE))
+const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopGuardDecision, stopGuardPrompt, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
 // Dual-compat module surface: current plugin default-exports { id, server, setup };
 // fall back to the legacy named export when testing an older copy.
 const auditModule = await import(pathToFileURL(AUDIT_MODULE))
 const VibeweaverAudit = auditModule.VibeweaverAudit || (auditModule.default && auditModule.default.server)
 
 const TMP = "/tmp/vibeweaver-audit-test"
 const results = []
 let failures = 0
 let skips = 0
 
@@ -2338,21 +2338,21 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   const hasItr = typeof identicalToolRunFinding === "function"
   const hasCj = typeof canonicalJson === "function"
   const cj = hasCj ? canonicalJson : (v) => JSON.stringify(v)
   const mkMcp = (pid, input) => ({ tool: "weave-connector_ssh_shell_open", args: cj(input), pid, t: 1 })
   const OPEN_INPUT = { profile: "newsrv", name: "p01c", record: true }
 
   // ---- T34a — threshold: 4 distinct-pid identical MCP calls -> finding ----
   const four = ["p1", "p2", "p3", "p4"].map((p) => mkMcp(p, OPEN_INPUT))
   const f4 = hasItr ? identicalToolRunFinding(four) : undefined
   rec("T34a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding", !!f4 && f4.kind === "identical-tool-run", hasItr ? (f4 ? `kind=${f4.kind} pattern=${f4.pattern.slice(0, 90)}` : "null") : "detector missing (RED)")
-  rec("T34a pattern names tool + count + values-free args shape (keys + length)", !!f4 && /weave-connector_ssh_shell_open/.test(f4.pattern) && /4 consecutive identical/.test(f4.pattern) && /keys=\[name,profile,record\]/.test(f4.pattern) && /argsLen=\d+/.test(f4.pattern) && !/p01c/.test(f4.pattern), hasItr && f4 ? f4.pattern.slice(0, 120) : "detector missing (RED)")
+  rec("T34a pattern names tool + count + values-free args shape (keyCount + length, NO names/values)", !!f4 && /weave-connector_ssh_shell_open/.test(f4.pattern) && /4 consecutive identical/.test(f4.pattern) && /keys=3 /.test(f4.pattern) && /argsLen=\d+/.test(f4.pattern) && !/p01c/.test(f4.pattern) && !/profile/.test(f4.pattern) && !/name/.test(f4.pattern), hasItr && f4 ? f4.pattern.slice(0, 120) : "detector missing (RED)")
   const f3 = hasItr ? identicalToolRunFinding(four.slice(0, 3)) : undefined
   rec("T34a 3 identical calls -> no finding (threshold 4)", f3 === null, hasItr ? (f3 ? `kind=${f3.kind}` : "null") : "detector missing (RED)")
 
   // ---- T34b — a different tool or different args breaks the run ----
   const toolBreak = [mkMcp("a1", OPEN_INPUT), mkMcp("a2", OPEN_INPUT), { tool: "bash", command: "ls", pid: "b1", t: 3 }, mkMcp("a3", OPEN_INPUT), mkMcp("a4", OPEN_INPUT)]
   rec("T34b different tool interleaved -> no finding", hasItr ? identicalToolRunFinding(toolBreak) === null : false, hasItr ? "null expected" : "detector missing (RED)")
   const argsBreak = [mkMcp("a1", OPEN_INPUT), mkMcp("a2", OPEN_INPUT), mkMcp("a3", { profile: "other", name: "p01c", record: true }), mkMcp("a4", OPEN_INPUT), mkMcp("a5", OPEN_INPUT)]
   rec("T34b different args breaks the run -> no finding", hasItr ? identicalToolRunFinding(argsBreak) === null : false, hasItr ? "null expected" : "detector missing (RED)")
 
   // ---- T34c — pid-dedup: re-observations of one call never inflate the run ----
@@ -2361,20 +2361,25 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   const twoDistinct = ["p1", "p1", "p2", "p2"].map((p) => mkMcp(p, OPEN_INPUT))
   rec("T34c 2 distinct calls + re-observations -> no finding", hasItr ? identicalToolRunFinding(twoDistinct) === null : false, hasItr ? "null expected" : "detector missing (RED)")
 
   // ---- T34d — unknown-args (status-only re-obs) neither start nor mask a run ----
   const masked = [mkMcp("p1", OPEN_INPUT), mkMcp("p2", OPEN_INPUT), { tool: "weave-connector_ssh_shell_open", pid: "px", t: 3 }, mkMcp("p3", OPEN_INPUT), mkMcp("p4", OPEN_INPUT)]
   rec("T34d unknown-args entry cannot mask the run (skipped, 4 counted)", hasItr ? !!identicalToolRunFinding(masked) : false, hasItr ? "finding expected" : "detector missing (RED)")
   const onlyUnknown = [1, 2, 3, 4].map((i) => ({ tool: "weave-connector_ssh_shell_open", pid: `u${i}`, t: i }))
   rec("T34d unknown-args entries can never start a run", hasItr ? identicalToolRunFinding(onlyUnknown) === null : false, hasItr ? "null expected" : "detector missing (RED)")
   const foreign = [mkMcp("p1", OPEN_INPUT), mkMcp("p2", OPEN_INPUT), { tool: "bash", pid: "b1", t: 3 }, mkMcp("p3", OPEN_INPUT), mkMcp("p4", OPEN_INPUT)]
   rec("T34d different tool with unobserved args BREAKS the run (no false finding)", hasItr ? identicalToolRunFinding(foreign) === null : false, hasItr ? "null expected" : "detector missing (RED)")
+  const malformed = [mkMcp("p1", OPEN_INPUT), mkMcp("p2", OPEN_INPUT), { pid: "q", t: 3 }, mkMcp("p3", OPEN_INPUT), mkMcp("p4", OPEN_INPUT)]
+  rec("T34d malformed observation (non-string tool) BREAKS the run conservatively", hasItr ? identicalToolRunFinding(malformed) === null : false, hasItr ? "null expected" : "detector missing (RED)")
+  const six = ["p1", "p2", "p3", "p4", "p5", "p6"].map((p) => mkMcp(p, OPEN_INPUT))
+  const f6 = hasItr ? identicalToolRunFinding(six) : undefined
+  rec("T34d pattern reports the FULL run length (6 calls -> '6 consecutive', not minRun floor)", !!f6 && /^6 consecutive identical/.test(f6.pattern), hasItr && f6 ? f6.pattern.slice(0, 60) : "detector missing (RED)")
 
   // ---- T34e — truncated args break the run (F10 shape: truncation can forge identity) ----
   const forged = ["p1", "p2", "p3", "p4"].map((p) => mkMcp(p, { profile: "newsrv".repeat(50) }))
   forged.forEach((t) => (t.truncated = true))
   rec("T34e truncated observations break the run", hasItr ? identicalToolRunFinding(forged) === null : false, hasItr ? "null expected" : "detector missing (RED)")
 
   // ---- T34f — identity is canonical: argument key order never matters ----
   const idA = hasItr && typeof toolIdentity === "function" ? toolIdentity(mkMcp("p1", { a: 1, b: 2 })) : "missing"
   const idB = hasItr && typeof toolIdentity === "function" ? toolIdentity(mkMcp("p2", { b: 2, a: 1 })) : "missing"
   rec("T34f toolIdentity canonicalizes key order (deep key-sort)", idA === idB && idA !== "missing" && idA !== null, `idA=${String(idA).slice(0, 60)} idB=${String(idB).slice(0, 60)}`)
@@ -2587,17 +2592,145 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     rec("T34m different tool with no input breaks the v2 run", sessCalls.interrupt.length === 1, `interrupt=${sessCalls.interrupt.length}`)
     const longInput = { profile: "newsrv", name: "p01c", record: true, blob: "x".repeat(500) }
     for (let i = 1; i <= 4; i++) await fire("ses_v4", `t${i}`, longInput)
     rec("T34m over-cap args marked truncated break the run (F10, no finding)", sessCalls.interrupt.length === 1, `interrupt=${sessCalls.interrupt.length}`)
     for (let i = 1; i <= 4; i++) await fire("ses_v5", `z${i}`, {})
     rec("T34m zero-arg identical calls (input {} observed) DO fire (incident class)", sessCalls.interrupt.length === 2, `interrupt=${sessCalls.interrupt.length}`)
     if (typeof cleanup === "function") await cleanup()
   }
 }
 
+// =====================================================================
+// T35 — loop-guard tool-frequency (single-tool storm, deer-flow Layer 2,
+// 2026-10-14 residuals wave). Same-tool calls with VARYING args (read
+// ×N different files) evade identical-tool-run; a trailing run of
+// same-tool DISTINCT-pid observations >= TOOL_FREQ_MIN -> one corrective
+// intervention. Values-free pattern by construction (tool name + count).
+// =====================================================================
+{
+  const hasTf = typeof toolFrequencyFinding === "function"
+  const OPEN_INPUT = { profile: "newsrv", name: "p01c", record: true }
+  const mkRead = (pid, i) => ({ tool: "read", filePath: `/tmp/f${i}.txt`, pid, t: i })
+  const storm = Array.from({ length: 20 }, (_, i) => mkRead(`r${i}`, i))
+  const tf20 = hasTf ? toolFrequencyFinding(storm) : undefined
+  rec("T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding", !!tf20 && tf20.kind === "tool-frequency", hasTf ? (tf20 ? `kind=${tf20.kind} pattern=${tf20.pattern.slice(0, 80)}` : "null") : "detector missing (RED)")
+  rec("T35a pattern values-free (tool + count only)", !!tf20 && /^20 consecutive read calls/.test(tf20.pattern) && !/f0\.txt/.test(tf20.pattern), hasTf && tf20 ? tf20.pattern.slice(0, 100) : "detector missing (RED)")
+  rec("T35a 19 same-tool calls -> no finding (threshold 20)", hasTf ? toolFrequencyFinding(storm.slice(0, 19)) === null : false, hasTf ? "null expected" : "detector missing (RED)")
+
+  const toolBreak = [...storm.slice(0, 10), { tool: "bash", command: "ls", pid: "b", t: 11 }, ...storm.slice(10, 19)]
+  rec("T35b foreign tool interleaved -> no finding", hasTf ? toolFrequencyFinding(toolBreak) === null : false, hasTf ? "null expected" : "detector missing (RED)")
+  const reobs = Array.from({ length: 20 }, (_, i) => mkRead("same", i))
+  rec("T35b same-pid re-observations never inflate the storm", hasTf ? toolFrequencyFinding(reobs) === null : false, hasTf ? "null expected" : "detector missing (RED)")
+  rec("T35c minRun parameter respected (4 varied reads)", hasTf ? !!toolFrequencyFinding(storm.slice(0, 4), 4) : false, hasTf ? "finding expected" : "detector missing (RED)")
+
+  // ---- T35d — adapter: single-tool storm -> one intervention with stall line ----
+  {
+    const root35 = newFixture("t35-freq")
+    write(root35, "tests/verification_log.md", "placeholder — no iter entries\n")
+    const calls = { abort: 0, prompts: [], logs: [] }
+    const plugin35 = await VibeweaverAudit({
+      client: {
+        app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
+        session: {
+          abort: async () => {
+            calls.abort++
+          },
+          prompt: async (args) => {
+            const parts = args && args.body && args.body.parts
+            calls.prompts.push((parts && parts[0] && parts[0].text) || "")
+          },
+        },
+      },
+      directory: root35,
+    })
+    const sid = "ses_t35"
+    for (let i = 0; i < 20; i++) {
+      await plugin35.event({
+        event: {
+          type: "message.part.updated",
+          properties: { sessionID: sid, part: { id: `r${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/f${i}.txt` } } } },
+        },
+      })
+    }
+    rec("T35d 20 varied reads through adapter -> exactly one intervention", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort} prompts=${calls.prompts.length}`)
+    const ptext = calls.prompts[0] || ""
+    rec("T35d corrective text: stall declaration + consolidate/switch/next/completion exits", /tool-frequency/.test(ptext) && /- stall: tool-frequency/.test(ptext) && /(consolidat|batch|summar)/i.test(ptext) && /(switch|different tool|different approach)/i.test(ptext) && /completion output/i.test(ptext), ptext.slice(0, 200))
+    for (let i = 20; i < 26; i++) {
+      await plugin35.event({
+        event: {
+          type: "message.part.updated",
+          properties: { sessionID: sid, part: { id: `r${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/f${i}.txt` } } } },
+        },
+      })
+    }
+    rec("T35d continued storm -> no thrash (still 1 intervention)", calls.abort === 1, `abort=${calls.abort}`)
+  }
+
+  // ---- T35e — precedence: noop-bash and identical-tool-run win over frequency ----
+  {
+    const root35b = newFixture("t35-prec")
+    write(root35b, "tests/verification_log.md", "placeholder — no iter entries\n")
+    const calls = { prompts: [] }
+    const plugin35b = await VibeweaverAudit({
+      client: {
+        app: { log: async () => {} },
+        session: {
+          abort: async () => {},
+          prompt: async (args) => {
+            const parts = args && args.body && args.body.parts
+            calls.prompts.push((parts && parts[0] && parts[0].text) || "")
+          },
+        },
+      },
+      directory: root35b,
+    })
+    const sid = "ses_t35e"
+    for (let i = 0; i < 20; i++) {
+      await plugin35b.event({
+        event: {
+          type: "message.part.updated",
+          properties: { sessionID: sid, part: { id: `x${i}`, type: "tool", tool: "weave-connector_ssh_shell_open", state: { status: "completed", input: OPEN_INPUT } } },
+        },
+      })
+    }
+    rec("T35e identical run of 20 -> identical-tool-run wins (not tool-frequency)", calls.prompts.length === 1 && /identical-tool-run/.test(calls.prompts[0] || "") && !/tool-frequency/.test(calls.prompts[0] || ""), (calls.prompts[0] || "").slice(0, 80))
+  }
+
+  // ---- T35f — config override loopGuardToolFrequencyMin (integer >= 4) ----
+  {
+    const root35c = newFixture("t35-cfg")
+    write(root35c, "tests/verification_log.md", "placeholder — no iter entries\n")
+    write(root35c, "audit-config.json", JSON.stringify({ loopGuardToolFrequencyMin: 4 }))
+    process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root35c, "audit-config.json")
+    const calls = { abort: 0 }
+    const plugin35c = await VibeweaverAudit({
+      client: {
+        app: { log: async () => {} },
+        session: {
+          abort: async () => {
+            calls.abort++
+          },
+          prompt: async () => {},
+        },
+      },
+      directory: root35c,
+    })
+    for (let i = 0; i < 4; i++) {
+      await plugin35c.event({
+        event: {
+          type: "message.part.updated",
+          properties: { sessionID: "ses_t35f", part: { id: `c${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/g${i}.txt` } } } },
+        },
+      })
+    }
+    delete process.env.VIBEWEAVER_AUDIT_CONFIG
+    rec("T35f loopGuardToolFrequencyMin=4 -> storm fires at 4 varied reads", calls.abort === 1, `abort=${calls.abort}`)
+  }
+}
+
 // ---------- summary ----------
 console.log("\n=== SUMMARY ===")
 console.log(`fixture checks: ${results.length}, failures: ${failures}${skips ? `, skipped: ${skips}` : ""}`)
 if (failures > 0) {
   for (const r of results.filter((r) => !r.ok)) console.log("FAILED:", r.name, "—", r.detail)
 }
 process.exit(failures ? 1 : 0)
diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
index 18eb568..03af579 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -343,68 +343,106 @@ export function toolIdentity(t) {
   else if (typeof t.filePath === "string" && t.filePath) args = canonicalJson({ filePath: t.filePath })
   else if (typeof t.name === "string" && t.name) args = canonicalJson({ name: t.name })
   else return null
   return tool + "\u0000" + args
 }
 
 // Trailing run of DISTINCT identical tool calls in a tool-observation list
 // (`[{tool, args?|command?|filePath?|name?, pid?, truncated?}]`). Streaming
 // re-observations of the SAME tool part (same pid) count once. An unknown
 // args entry SKIPS only when its tool matches the run's tool (re-observation
-// shape); a different tool with unobserved args BREAKS the run (it is an
-// intervening real action). `pattern` is deliberately values-free —
-// `keys=[…] argsLen=…` only — because it is re-emitted inside the corrective
-// prompt and the host log (tool args carry untrusted content; a value
-// preview is an injection channel — 2026-10-14 review).
+// shape); a different tool with unobserved args BREAKS the run, and a
+// MALFORMED entry (non-string tool) breaks it too (conservative). `pattern`
+// is FULLY values-free — tool name + key COUNT + argsLen, never key names
+// or values — because it is re-emitted inside the corrective prompt and the
+// host log (tool args carry untrusted content; even key names are an
+// injection surface — 2026-10-14 review). The count is the real full
+// trailing-run length, not the minRun floor.
 // Returns { kind: "identical-tool-run", pattern } | null.
 export function identicalToolRunFinding(tools, minRun = IDENTICAL_RUN_MIN) {
   if (!Array.isArray(tools) || tools.length < 1) return null
   const seenPid = new Set()
   let run = 0
   let lastId = null
   let lastTool = ""
   let sample = ""
   for (let i = tools.length - 1; i >= 0; i--) {
     const t = tools[i]
     if (!t || typeof t !== "object") break
     if (t.pid != null && seenPid.has(t.pid)) continue // duplicate observation of one call
+    if (typeof t.tool !== "string" || !t.tool) break // malformed = intervening unknown action
     if (t.truncated) break // truncation can forge identity (F10)
     const id = toolIdentity(t)
     if (id == null) {
       // unknown args: same tool = possible re-observation of the run (skip);
       // a DIFFERENT tool is an intervening action (break)
-      if (lastId != null && typeof t.tool === "string" && t.tool !== lastTool) break
+      if (lastId != null && t.tool !== lastTool) break
       continue
     }
     if (t.pid != null) seenPid.add(t.pid)
     const tool = id.split("\u0000")[0]
     if (lastId == null) {
       lastId = id
       lastTool = tool
       sample = id
       run = 1
     } else if (id === lastId) {
       run++
     } else {
       break // a different call ends the consecutive run
     }
-    if (run >= minRun) {
-      const args = sample.split("\u0000")[1] || ""
-      let keys = "?"
-      try {
-        const parsed = JSON.parse(args)
-        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) keys = Object.keys(parsed).sort().join(",")
-      } catch {
-        /* opaque args string */
-      }
-      return { kind: "identical-tool-run", pattern: `${run} consecutive identical tool calls (e.g. ${lastTool} keys=[${keys}] argsLen=${args.length})` }
+  }
+  if (run >= minRun) {
+    const args = sample.split("\u0000")[1] || ""
+    let keyCount = "?"
+    try {
+      const parsed = JSON.parse(args)
+      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) keyCount = String(Object.keys(parsed).length)
+    } catch {
+      /* opaque args string */
     }
+    return { kind: "identical-tool-run", pattern: `${run} consecutive identical tool calls (e.g. ${lastTool} keys=${keyCount} argsLen=${args.length})` }
+  }
+  return null
+}
+
+// ---------------- loop-guard tool-frequency detection ----------------
+// deer-flow Layer 2 shape (2026-10-14 residuals wave): a single-tool storm
+// with VARYING arguments (read ×N different files) evades the identical-run
+// detector. Contract: a trailing run of SAME-tool distinct-pid observations
+// (args may vary) >= TOOL_FREQ_MIN -> { kind: "tool-frequency", pattern }.
+// Values-free by construction (tool name + count). Conservative: a different
+// tool or a malformed entry breaks the run; pid re-observations count once.
+// Threshold 20 — this skill's own bulk patterns (audit file sweeps, memory
+// loads) stay under it while the incident class (40-450 consecutive sweeps)
+// trips it; the intervention is the same budgeted soft prompt (FP cost = one
+// nudge, never a block).
+const TOOL_FREQ_MIN = 20
+
+export function toolFrequencyFinding(tools, minRun = TOOL_FREQ_MIN) {
+  if (!Array.isArray(tools) || tools.length < 1) return null
+  const seenPid = new Set()
+  let run = 0
+  let tool = ""
+  for (let i = tools.length - 1; i >= 0; i--) {
+    const t = tools[i]
+    if (!t || typeof t !== "object") break
+    if (t.pid != null && seenPid.has(t.pid)) continue // duplicate observation of one call
+    const name = typeof t.tool === "string" ? t.tool : ""
+    if (!name) break // malformed = intervening unknown action (conservative)
+    if (tool && name !== tool) break // a different tool ends the storm
+    tool = name
+    if (t.pid != null) seenPid.add(t.pid)
+    run++
+  }
+  if (run >= minRun) {
+    return { kind: "tool-frequency", pattern: `${run} consecutive ${tool} calls (args vary or repeat — consolidate or change tool)` }
   }
   return null
 }
 
 // ---------------- stop-guard (§V12) ----------------
 // False-stop detection: a coherent "context exhausted" stop is invisible to
 // byte-level degeneration detectors (loop-guard), so it gets its own
 // SYNTAX-level detector. Conservative by construction — every pattern
 // requires exhaustion vocabulary near a context word; idioms ("out of
 // context", "full of …") and bare "context limit" mentions stay clean. A
diff --git a/tests/acceptance.md b/tests/acceptance.md
index 6024915..d1ee03a 100644
--- a/tests/acceptance.md
+++ b/tests/acceptance.md
@@ -1,11 +1,11 @@
 > cap=5  stall=3×
 
-# Acceptance — loop-guard identical-tool-run detector (2026-10-14)
+# Acceptance — residuals-clear wave: identical-tool-run leftovers + tool-frequency layer (2026-10-14)
 
-1. `identicalToolRunFinding` lives in `scripts/vibeweaver-audit-core.js` and returns `{kind:"identical-tool-run"}` for a trailing run of ≥4 observations with DISTINCT part ids whose (tool, canonical args) fingerprint is identical — including MCP tools such as `weave-connector_ssh_shell_open` — with the tool name, count and an args preview in `pattern`.
-2. Conservative by construction: below-threshold runs, a different tool or different args breaking the run, same-pid re-observations, `truncated` observations, and unknown-args (status-only) observations never produce a false finding (unknown entries neither start nor mask a run), and argument key order never changes identity (canonical deep key-sort JSON).
-3. The vibeweaver-audit.js tool channel calls `identicalToolRunFinding` alongside `noopBashFinding` and fires the existing budgeted intervention machinery (kind `identical-tool-run`; episode latch + 2/session/channel budget unchanged); its corrective text carries the exact stall declaration `- stall: identical-tool-run` plus the legal exits (vary args/tool with a diagnosis · next real step · completion only if all criteria verified).
-4. Both observation paths (`message.part.updated` tool parts and `observeToolStart`) record canonical args for real inputs (stable key order, IN_CAP truncation sets `truncated`), while status-only re-observations without `input` record NO args and can never fabricate identity.
-5. Regression: `node scripts/audit_selftest.mjs` fully green including every pre-existing T24 noop-bash check, `node scripts/mutation_sweep.mjs` 41/0, and `node tests/plugin_compat_test.mjs` fail-set equals the pre-change baseline set (gate-v1 pre-existing failures never grow).
-6. Red lines updated in the same wave: TESTING_PROTOCOLS.md §A4.10 stall signals name `identical-tool-run` (interrupt = stall declaration), SKILL.md loop-guard contract sentence names it (SKILL.md stays < 49000 bytes), tests/decisions.md records the D-5 boundary ruling, and a memory fix topic + MEMORY.md index entry exist.
-7. Delivery copies stay byte-identical: repo `vibeweaver-audit.js` + `scripts/vibeweaver-audit-core.js` ≡ `~/.config/opencode/plugins/` copies ≡ `~/.config/opencode/skills/vibeweaver/` install copies (cmp clean both ways).
+1. `identicalToolRunFinding` pattern is FULLY values-free: tool name + key COUNT + argsLen only (no argument values, NO key names), and the reported count is the real full trailing-run length (not the minRun floor).
+2. A malformed observation (`t.tool` not a string) conservatively BREAKS the identical run (never skips/masks it).
+3. New `toolFrequencyFinding` in audit-core: a trailing run of same-tool DISTINCT-pid observations (args may vary) ≥ threshold (default 20, overridable via `loopGuardToolFrequencyMin` integer ≥ 4) returns `{kind:"tool-frequency"}` with a values-free pattern; a different tool breaks; pid re-observations never inflate; wired into the tool channel as the third candidate (noop-bash → identical-tool-run → tool-frequency) reusing the same budgeted intervention, whose corrective text carries the exact `- stall: tool-frequency` declaration plus legal exits (consolidate/switch+diagnosis · next step · completion-if-all-pass).
+4. tests/acceptance.md criterion #1 wording is amended to describe the values-free args-shape marker (user-authorized leftover clearance).
+5. Regression: `node scripts/audit_selftest.mjs` fully green (T24 + T34 + new T35), `node scripts/mutation_sweep.mjs` 41/0, `node tests/plugin_compat_test.mjs` fail-set equals the baseline set.
+6. Red lines updated: TESTING_PROTOCOLS.md §A4.10 names `tool-frequency` as a third stall signal (interrupt = stall declaration) and §A4.1 mentions the single-tool storm; SKILL.md loop-guard sentence names it (SKILL.md stays < 49000 bytes); the memory fix topic carries the residuals-wave entry; the INSTALLED tree's `memory/known_gaps_task_class.md` varied-args gap entry is rewritten to reflect the shipped layer; tests/decisions.md records D-itr-4 (threshold rationale + acceptance amendment).
+7. Four-copy propagation closed: payload copies byte-identical across dev ≡ system install ≡ open-source ≡ repo (cmp clean), repo README.md/CHANGELOG.md (+ zh) carry a dated `identical-tool-run`/`tool-frequency` entry, `python3 verify_skill.py` exits 0 in the repo, and `git push` lands (`git ls-remote` HEAD == local HEAD).
diff --git a/tests/baseline-residuals-20261014.log b/tests/baseline-residuals-20261014.log
new file mode 100644
index 0000000..96da5fc
--- /dev/null
+++ b/tests/baseline-residuals-20261014.log
@@ -0,0 +1,348 @@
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
+PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=11 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
+PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
+PASS  T11 SKILL.md stays under cap — 48994B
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792023404707,"bad":1} flagged=1
+PASS  T16 latching session stays blocked (in-session teeth) — A blocked
+PASS  T16 different session write auto-releases latch — takeover unblocked
+PASS  T17 code write blocked while self-RED — blocked
+PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
+PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
+PASS  T19 release recorded in state (redReleases) — releases=1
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
+PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (e.g. echo "final 3")) — echo
+PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (e.g. echo "final 3")) — echo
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
+PASS  T24l 80KB non-degenerate turn output -> runaway intervention (P1 ceiling) — abort=1
+PASS  T24l runaway corrective prompt names the ceiling (distinct from repetition notice) — [loop-guard] RUNAWAY OUTPUT: turn output exceeded 65536 bytes without a verified stop condition (the
+PASS  T24l 45KB non-degenerate turn output stays clean (below 64KB ceiling) — abort=0
+PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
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
+PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27d4 prompt points at working_note for resume
+PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
+PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792023407350,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-15T00:16:47.350Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+PASS  T34a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding — kind=identical-tool-run pattern=4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=[name,profile
+PASS  T34a pattern names tool + count + values-free args shape (keys + length) — 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=[name,profile,record] argsLen=48)
+PASS  T34a 3 identical calls -> no finding (threshold 4) — null
+PASS  T34b different tool interleaved -> no finding — null expected
+PASS  T34b different args breaks the run -> no finding — null expected
+PASS  T34c same pid re-observed 4x -> no finding (dedup) — null expected
+PASS  T34c 2 distinct calls + re-observations -> no finding — null expected
+PASS  T34d unknown-args entry cannot mask the run (skipped, 4 counted) — finding expected
+PASS  T34d unknown-args entries can never start a run — null expected
+PASS  T34d different tool with unobserved args BREAKS the run (no false finding) — null expected
+PASS  T34e truncated observations break the run — null expected
+PASS  T34f toolIdentity canonicalizes key order (deep key-sort) — idA=weave-connector_ssh_shell_open {"a":1,"b":2} idB=weave-connector_ssh_shell_open {"a":1,"b":2}
+PASS  T34f mixed key-order args are ONE identity -> finding — finding expected
+PASS  T34g legacy {tool,name} fallback x4 -> finding — finding expected
+PASS  T34g bash {command} fallback x4 real command -> finding (noop-bash stays silent) — kind=identical-tool-run
+PASS  T34h minRun=2 fires on 2 identical calls — finding expected
+PASS  T34h default threshold constant >= 4 (polling FP bar) — null expected
+PASS  T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=1 prompts=1
+PASS  T34i corrective text names the loop kind + demands varied args/diagnosis or progress — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=[name,pr
+PASS  T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=[name,profile,record] argsLen=48)) — re-issuing 
+PASS  T34i continued identical calls -> no thrash (still 1 intervention) — abort=1
+PASS  T34i status-only re-obs + real call leave budget/latch state sane — abort=1
+PASS  T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=1
+PASS  T34j identical-tool-run episode shares the budget (2nd intervention) — abort=2
+PASS  T34j episode 3 beyond shared budget -> log-only, no abort — abort=2 budgetLog=true
+PASS  T34k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
+PASS  T34l canonicalJson keeps __proto__ as an own key (distinct identities) — proto={"__proto__":{"i":1},"cmd":"a"} plain={"cmd":"a"}
+PASS  T34l __proto__ vs plain input interleave breaks the run (no false finding) — null expected
+PASS  T34l 4 identical __proto__-bearing calls still fire (identity intact) — finding expected
+[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=[name,profile,record] argsLen=48)) — interrupting and posting a corrective prompt (1/2/tool)
+PASS  T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=1 prompts=1
+PASS  T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=1
+PASS  T34m different tool with no input breaks the v2 run — interrupt=1
+PASS  T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=1
+[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=[] argsLen=2)) — interrupting and posting a corrective prompt (1/2/tool)
+PASS  T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=2
+
+=== SUMMARY ===
+fixture checks: 259, failures: 0, skipped: 1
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
+PASS  C5g-gate-v1: >2 `**` groups rejected (no cue, no wedge) — elapsed=1ms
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
diff --git a/tests/compat-residuals-20261014.log b/tests/compat-residuals-20261014.log
new file mode 100644
index 0000000..ea40d24
--- /dev/null
+++ b/tests/compat-residuals-20261014.log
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
diff --git a/tests/decisions.md b/tests/decisions.md
index 63bbc45..a699d07 100644
--- a/tests/decisions.md
+++ b/tests/decisions.md
@@ -201,10 +201,17 @@ options: (a) 顺手修 gate 插件/fixture (b) 按范围隔离 ADR 继续 (c) 
 chosen: (b)
 why: clean HEAD 261964b 复现，全部位于 vibeweaver-gate.js/plugin_compat 的 gate-v1 面，与本波触碰面（audit-core/audit.js/audit_selftest/docs）零交集；D-lg-1/D-mimo-3 同类先例；结束时以 fail-set 相等性证零回归（已证：9 项逐条相等）
 revisit-if: 本波最终树 fail-set 扩大或 gate-v1 簇需要清偿时 → 独立 gate 修复波（C5k crash 是该波首刀）
 
 ## D-itr-3 | 2026-10-14 | fix-round 1 — args 预览值自由化（spec-test 调整，§V2 旗标）
 trigger: 双评审 Important/Security — pattern 把 80 字符工具参数值插进 corrective prompt + 日志（注入/泄漏通道；write/edit 的 content 优先入预览）；而 T34a 断言 `!/p01c/` 前的原断言 `/p01c/` 与 acceptance #1 "args preview" 字面耦合
 options: (a) 保留值预览 + 转义/围栏 (b) 值自由形状 `keys=[…] argsLen=…`（key 名+长度）(c) 哈希预览
 chosen: (b)
 why: (a) 无法闭合指令注入面（"IGNORE PRIOR…" 类内容照样进上下文）；(c) 对模型不可读、调试价值低于 (b)；(b) 满足 acceptance #1 "args preview"（args 形状预览）且值永不进 prompt/log——测试断言从值断言改为形状断言属 §V2 规则 3 旗标的 AUTO 裁定（spec 词 "preview" 两可，评审裁定安全向收紧），已在 verification_log iter 4 留痕
 revisit-if: 实报调试需要参数值回溯 → 从 audit-state 的 t.args（完整保留）取，而非放宽 pattern
+
+## D-itr-4 | 2026-10-14 | residuals 波 — tool-frequency 阈值 + pattern 全值自由 + acceptance 修订
+trigger: 用户「遗留项全清」= 清 deferred minors（pattern key 名/计数、malformed skip、acceptance #1 措辞）+ 落地变参高频层（deer-flow Layer 2）+ 四副本传播/push
+options: (a) 频率层阈值 12/16/20/32 任取 (b) pattern 保留 key 名+转义 (c) acceptance 措辞不动只记旗标
+chosen: 阈值 20（config `loopGuardToolFrequencyMin` 整数≥4 可调）· pattern 全值自由（tool 名+key 计数+argsLen，key 名也不进 prompt/log）· acceptance #1 修订为值自由 marker 措辞
+why: 20 高于本 skill 自身合法批量面（audit 文件扫读/记忆加载 ≤~20 连发）而事故类 40-450 必中，干预是预算 2 软提示（FP=一次 nudge）；key 名仍是注入面（camelCase 指令串），计数是唯一闭合解，调试回溯走 audit-state 的 t.args；acceptance 修订由用户「遗留项全清」授权（§V2 规则 2），并在本 ADR 留痕
+revisit-if: 实报合法批量 >20 连发被 nudge（则抬阈值/加 per-tool 覆盖）或实报变参风暴在 20 以下即需拦截（则降阈值）
diff --git a/tests/fcv_brief.md b/tests/fcv_brief.md
index 2b78d62..3e9d31e 100644
--- a/tests/fcv_brief.md
+++ b/tests/fcv_brief.md
@@ -1,43 +1,40 @@
-# FCV brief — loop-guard identical-tool-run (2026-10-14)
+# FCV brief — residuals wave (tool-frequency + leftovers, 2026-10-14)
 
 Repo root: /Users/logan/Documents/DEV/SKILLS/vibeweaver
 
-## Acceptance criteria (from tests/acceptance.md)
-# Acceptance — loop-guard identical-tool-run detector (2026-10-14)
+## Acceptance criteria (tests/acceptance.md 1-7)
+# Acceptance — residuals-clear wave: identical-tool-run leftovers + tool-frequency layer (2026-10-14)
 
-1. `identicalToolRunFinding` lives in `scripts/vibeweaver-audit-core.js` and returns `{kind:"identical-tool-run"}` for a trailing run of ≥4 observations with DISTINCT part ids whose (tool, canonical args) fingerprint is identical — including MCP tools such as `weave-connector_ssh_shell_open` — with the tool name, count and an args preview in `pattern`.
-2. Conservative by construction: below-threshold runs, a different tool or different args breaking the run, same-pid re-observations, `truncated` observations, and unknown-args (status-only) observations never produce a false finding (unknown entries neither start nor mask a run), and argument key order never changes identity (canonical deep key-sort JSON).
-3. The vibeweaver-audit.js tool channel calls `identicalToolRunFinding` alongside `noopBashFinding` and fires the existing budgeted intervention machinery (kind `identical-tool-run`; episode latch + 2/session/channel budget unchanged); its corrective text carries the exact stall declaration `- stall: identical-tool-run` plus the legal exits (vary args/tool with a diagnosis · next real step · completion only if all criteria verified).
-4. Both observation paths (`message.part.updated` tool parts and `observeToolStart`) record canonical args for real inputs (stable key order, IN_CAP truncation sets `truncated`), while status-only re-observations without `input` record NO args and can never fabricate identity.
-5. Regression: `node scripts/audit_selftest.mjs` fully green including every pre-existing T24 noop-bash check, `node scripts/mutation_sweep.mjs` 41/0, and `node tests/plugin_compat_test.mjs` fail-set equals the pre-change baseline set (gate-v1 pre-existing failures never grow).
-6. Red lines updated in the same wave: TESTING_PROTOCOLS.md §A4.10 stall signals name `identical-tool-run` (interrupt = stall declaration), SKILL.md loop-guard contract sentence names it (SKILL.md stays < 49000 bytes), tests/decisions.md records the D-5 boundary ruling, and a memory fix topic + MEMORY.md index entry exist.
-7. Delivery copies stay byte-identical: repo `vibeweaver-audit.js` + `scripts/vibeweaver-audit-core.js` ≡ `~/.config/opencode/plugins/` copies ≡ `~/.config/opencode/skills/vibeweaver/` install copies (cmp clean both ways).
+1. `identicalToolRunFinding` pattern is FULLY values-free: tool name + key COUNT + argsLen only (no argument values, NO key names), and the reported count is the real full trailing-run length (not the minRun floor).
+2. A malformed observation (`t.tool` not a string) conservatively BREAKS the identical run (never skips/masks it).
+3. New `toolFrequencyFinding` in audit-core: a trailing run of same-tool DISTINCT-pid observations (args may vary) ≥ threshold (default 20, overridable via `loopGuardToolFrequencyMin` integer ≥ 4) returns `{kind:"tool-frequency"}` with a values-free pattern; a different tool breaks; pid re-observations never inflate; wired into the tool channel as the third candidate (noop-bash → identical-tool-run → tool-frequency) reusing the same budgeted intervention, whose corrective text carries the exact `- stall: tool-frequency` declaration plus legal exits (consolidate/switch+diagnosis · next step · completion-if-all-pass).
+4. tests/acceptance.md criterion #1 wording is amended to describe the values-free args-shape marker (user-authorized leftover clearance).
+5. Regression: `node scripts/audit_selftest.mjs` fully green (T24 + T34 + new T35), `node scripts/mutation_sweep.mjs` 41/0, `node tests/plugin_compat_test.mjs` fail-set equals the baseline set.
+6. Red lines updated: TESTING_PROTOCOLS.md §A4.10 names `tool-frequency` as a third stall signal (interrupt = stall declaration) and §A4.1 mentions the single-tool storm; SKILL.md loop-guard sentence names it (SKILL.md stays < 49000 bytes); the memory fix topic carries the residuals-wave entry; the INSTALLED tree's `memory/known_gaps_task_class.md` varied-args gap entry is rewritten to reflect the shipped layer; tests/decisions.md records D-itr-4 (threshold rationale + acceptance amendment).
+7. Four-copy propagation closed: payload copies byte-identical across dev ≡ system install ≡ open-source ≡ repo (cmp clean), repo README.md/CHANGELOG.md (+ zh) carry a dated `identical-tool-run`/`tool-frequency` entry, `python3 verify_skill.py` exits 0 in the repo, and `git push` lands (`git ls-remote` HEAD == local HEAD).
 
-## Verification commands to re-run (fresh, from the repo root)
+## Commands to re-run (fresh)
 1. node scripts/audit_selftest.mjs
 2. node scripts/mutation_sweep.mjs
-3. node tests/plugin_compat_test.mjs > /tmp/fcv-compat.log 2>&1; echo "exit=$?"; grep -c "^FAIL" /tmp/fcv-compat.log; grep "^FAIL" /tmp/fcv-compat.log | diff - <(grep "^FAIL" tests/baseline-compat-itr-20261014.log) && echo FAILSET-EQUAL
-4. cmp -s vibeweaver-audit.js "$HOME/.config/opencode/plugins/vibeweaver-audit.js" && cmp -s vibeweaver-audit.js "$HOME/.config/opencode/skills/vibeweaver/vibeweaver-audit.js" && cmp -s scripts/vibeweaver-audit-core.js "$HOME/.config/opencode/skills/vibeweaver/scripts/vibeweaver-audit-core.js" && echo CMP-CLEAN
-5. grep -n "identical-tool-run" TESTING_PROTOCOLS.md SKILL.md
-6. grep -n "Repetition ≠ progress" TESTING_PROTOCOLS.md
-7. wc -c SKILL.md
+3. node tests/plugin_compat_test.mjs > /tmp/fcv2-compat.log 2>&1; grep -c "^FAIL" /tmp/fcv2-compat.log; grep "^FAIL" /tmp/fcv2-compat.log | diff - <(grep -a "^FAIL" tests/baseline-residuals-20261014.log) && echo FAILSET-EQUAL
+4. wc -c SKILL.md TESTING_PROTOCOLS.md
+5. grep -n "tool-frequency" TESTING_PROTOCOLS.md SKILL.md | head
+6. R=/Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/vibeweaver; O=/Users/logan/Documents/DEV/SKILLS/open-source/vibeweaver; S=$HOME/.config/opencode/skills/vibeweaver; for f in SKILL.md TESTING_PROTOCOLS.md vibeweaver-audit.js scripts/vibeweaver-audit-core.js scripts/audit_selftest.mjs; do cmp -s "$f" "$R/$f" && cmp -s "$f" "$O/$f" && cmp -s "$f" "$S/$f" && echo "OK $f" || echo "MISMATCH $f"; done
+7. grep -n "identical-tool-run\|tool-frequency" /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/CHANGELOG.md /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/CHANGELOG_zh.md /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/README.md | head -8
+8. git -C /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo ls-remote origin main | cut -c1-12; git -C /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo rev-parse HEAD | cut -c1-12
+9. grep -n "tool-frequency\|变参" "$HOME/.config/opencode/skills/vibeweaver/memory/known_gaps_task_class.md"
 
-## File list (git diff --stat 261964b..HEAD)
- SKILL.md                                   |    2 +-
- TESTING_PROTOCOLS.md                       |   14 +-
- docs/PLAN_loopguard_identical_run.md       |   72 +
- memory/MEMORY.md                           |    1 +
- memory/fix_loopguard_identical_tool_run.md |   67 +
- scripts/audit_selftest.mjs                 |  273 ++-
- scripts/vibeweaver-audit-core.js           |  123 ++
- tests/acceptance.md                        |   14 +-
- tests/baseline-compat-itr-20261014.log     |   38 +
- tests/baseline-itr-20261014.log            |  313 ++++
- tests/compat-after-itr-20261014.log        |   38 +
- tests/compat-after2-itr-20261014.log       |   38 +
- tests/decisions.md                         |   14 +
- tests/review_package.md                    | 2531 ++++++++++++++--------------
- tests/verification_log.md                  |   38 +
- tests/working_note.md                      |    9 +
- vibeweaver-audit.js                        |   88 +-
- 17 files changed, 2339 insertions(+), 1334 deletions(-)
+## git diff --stat 63b5df2..HEAD
+ SKILL.md                                   |   2 +-
+ TESTING_PROTOCOLS.md                       |  77 +++----
+ memory/MEMORY.md                           |   2 +-
+ memory/fix_loopguard_identical_tool_run.md |  10 +
+ scripts/audit_selftest.mjs                 | 137 +++++++++++-
+ scripts/vibeweaver-audit-core.js           |  70 ++++--
+ tests/acceptance.md                        |  16 +-
+ tests/baseline-residuals-20261014.log      | 348 +++++++++++++++++++++++++++++
+ tests/compat-residuals-20261014.log        |  38 ++++
+ tests/decisions.md                         |   7 +
+ tests/verification_log.md                  |  10 +
+ vibeweaver-audit.js                        |  15 +-
+ 12 files changed, 655 insertions(+), 77 deletions(-)
diff --git a/tests/fcv_report.md b/tests/fcv_report.md
index 8f567a0..7fbe457 100644
--- a/tests/fcv_report.md
+++ b/tests/fcv_report.md
@@ -1,15 +1,13 @@
-# FCV REPORT — 2026-10-14 identical-tool-run (round 1)
+# FCV REPORT — residuals wave (tool-frequency + leftovers, 2026-10-14)
 
-criterion 1: pass — fresh audit_selftest T34a series + export at audit-core.js:359
-criterion 2: pass — T34a-h, T34l conservative shapes all PASS
-criterion 3: pass — wiring noopBashFinding||identicalToolRunFinding + stall-declaration corrective text + shared budget (T34i/T34j)
-criterion 4: pass — both recorders + T34m (no-input fabricates nothing, truncation breaks, zero-arg fires)
-criterion 5: pass — fresh 259/0 + 41/0 + plugin_compat fail-set FAILSET-EQUAL (9 pre-existing)
-criterion 6: pass — red lines in TESTING_PROTOCOLS.md:201-204/:682-683, SKILL.md:734 (48994B<49000), decisions D-itr-1, memory topic + index
-criterion 7: FAIL — cmp chain prints nothing: repo vibeweaver-audit.js (70588B) vs install copies (69773B) and audit-core (53427B vs 52326B) — install copies are pre-fix-round-1 versions (synced at iter 3, code edited at iter 4)
+criterion 1: pass — pattern `keys=<count> argsLen=<len>` values-free (audit-core.js:403); full-run count (T34d "6 consecutive")
+criterion 2: pass — malformed non-string tool breaks (audit-core break; T34d PASS)
+criterion 3: pass — toolFrequencyFinding TOOL_FREQ_MIN=20 + config override + third-candidate wiring + `- stall: tool-frequency` contract (T35a-f green)
+criterion 4: pass — acceptance.md #1 values-free wording + D-itr-4 authorization
+criterion 5: pass — 272/0/1 + sweep 41/0 + FAILSET-EQUAL (9 pre-existing gate-v1)
+criterion 6: pass — §A4.10/§A4.1/SKILL.md:734 (48994B) + memory topic + installed known_gaps:14 + D-itr-4
+criterion 7: pass — 4-copy cmp clean (23 payload files), CHANGELOG(+zh) `2026-10-14c` dated entry, README(+zh) feature text + counts, verify_skill 9 OK, ls-remote == HEAD (a302d33)
 
-mismatches:
-- verification_log iter-3 "delivery copies synced + cmp clean" is stale after iter-4 edits (true at the time, false at FCV time)
-- fcv_brief file-list snapshot predates later evidence commits (process artifact, not a deliverable claim)
+mismatches: none (pre-existing observations only: plugin_compat C5k ENOENT crash byte-identical to baseline; dev-only README/memory outside the payload set by topology)
 
-FRESH-VERIFY: fail (criterion 7)
+FRESH-VERIFY: pass
diff --git a/tests/selftest-residuals-final.log b/tests/selftest-residuals-final.log
new file mode 100644
index 0000000..3ed4646
--- /dev/null
+++ b/tests/selftest-residuals-final.log
@@ -0,0 +1,280 @@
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
+PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=11 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
+PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
+PASS  T11 SKILL.md stays under cap — 48994B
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792024896999,"bad":1} flagged=1
+PASS  T16 latching session stays blocked (in-session teeth) — A blocked
+PASS  T16 different session write auto-releases latch — takeover unblocked
+PASS  T17 code write blocked while self-RED — blocked
+PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
+PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
+PASS  T19 release recorded in state (redReleases) — releases=1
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
+PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (e.g. echo "final 3")) — echo
+PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (e.g. echo "final 3")) — echo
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
+PASS  T24l 80KB non-degenerate turn output -> runaway intervention (P1 ceiling) — abort=1
+PASS  T24l runaway corrective prompt names the ceiling (distinct from repetition notice) — [loop-guard] RUNAWAY OUTPUT: turn output exceeded 65536 bytes without a verified stop condition (the
+PASS  T24l 45KB non-degenerate turn output stays clean (below 64KB ceiling) — abort=0
+PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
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
+PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27d4 prompt points at working_note for resume
+PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
+PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792024899365,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-15T00:41:39.365Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+PASS  T35b foreign tool interleaved -> no finding — null expected
+PASS  T35b same-pid re-observations never inflate the storm — null expected
+PASS  T35c minRun parameter respected (4 varied reads) — finding expected
+PASS  T35d 20 varied reads through adapter -> exactly one intervention — abort=1 prompts=1
+PASS  T35d corrective text: stall declaration + consolidate/switch/next/completion exits — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat — consolidate or change tool)) — hammering ONE tool is not progress by itself. ST
+PASS  T35d continued storm -> no thrash (still 1 intervention) — abort=1
+PASS  T35e identical run of 20 -> identical-tool-run wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 con
+PASS  T35f loopGuardToolFrequencyMin=4 -> storm fires at 4 varied reads — abort=1
+
+=== SUMMARY ===
+fixture checks: 272, failures: 0, skipped: 1
diff --git a/tests/sweep-residuals-final.log b/tests/sweep-residuals-final.log
new file mode 100644
index 0000000..05bfe63
--- /dev/null
+++ b/tests/sweep-residuals-final.log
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
diff --git a/tests/verification_log.md b/tests/verification_log.md
index 8ff15ec..b1a942a 100644
--- a/tests/verification_log.md
+++ b/tests/verification_log.md
@@ -720,10 +720,24 @@ PASS  T32k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
 (RED evidence excerpt — full run above, 23 new FAILs named 'detector missing (RED)'/'abort=0')
 - iter 2 PASS: GREEN — `identicalToolRunFinding`/`toolIdentity`/`canonicalJson` in scripts/vibeweaver-audit-core.js (trailing distinct-pid run · canonical deep key-sort identity · unknown-skip · truncated-break) + recorder args capture in both observation paths + tool-channel wiring `noopBashFinding || identicalToolRunFinding` (config `loopGuardIdenticalRunMin`) + `identical-tool-run` branch in loopRecoveryText; audit_selftest 249/0 (24 new T32 checks GREEN incl. the F7-style stall-declaration contract), mutation_sweep 41/0, plugin_compat fail-set EQUAL to baseline (9 gate-v1 pre-existing, no growth) | diagnosis: n/a | changed: scripts/vibeweaver-audit-core.js, vibeweaver-audit.js, scripts/audit_selftest.mjs
 - iter 3 PASS: red lines + delivery sync — TESTING_PROTOCOLS §A4.1 "Repetition ≠ progress (binding)" + §A4.10 `identical-tool-run` stall signal (interrupt = stall declaration) · SKILL.md state-transition sentence names both loop-guard findings (48994B < 49000 cap) · decisions D-itr-1 (D-5 boundary: distinct-pid counting, no collapsing) + D-itr-2 (COV-9 quarantine) · memory fix_loopguard_identical_tool_run.md + MEMORY.md index; delivery copies synced + cmp clean: vibeweaver-audit.js (plugins + skills install) · vibeweaver-audit-core.js (skills install) · SKILL.md/TESTING_PROTOCOLS.md (skills install) | diagnosis: n/a | changed: TESTING_PROTOCOLS.md, SKILL.md, tests/decisions.md, memory/*, system install copies
 - iter 4 PASS: fix-round 1 (dual adversarial review adjudication) — FIXED: (F1) canonicalJson `__proto__` identity collision → Object.create(null) + T34l; (F2) args-preview injection/leak channel → values-free `keys=[…] argsLen=…` pattern (D-itr-3 spec-test adjustment flagged) + T34a; (F3) v2 `observeToolStart` fabricated `{}` identity + missing pid + untested → input passes through AS-IS (missing = unknown args), callID→t.pid, T34m drives the v2 execute.before path end-to-end (T34m itself caught the residual `{}` coercion at the call site — watched fail → fixed); (F4) unknown-args foreign-tool entry now BREAKS the run + T34d; (F5) acceptance #5 green evidence to disk at close (final-run); minors: minRun=1 seed check · config `Number.isInteger` · prompt zero-arg exit wording · recorder try/catch (hook must never fail the tool) · T34j shared-budget leg (noop episode + identical episode share 2/session) · T34 ID collision renamed T32→T34 series. audit_selftest 259/0 (34 new), mutation_sweep 41/0, compat fail-set EQUAL (9 pre-existing gate-v1) | diagnosis: n/a | changed: scripts/vibeweaver-audit-core.js, vibeweaver-audit.js, scripts/audit_selftest.mjs
 - iter 5 PASS: review-close artifacts — scoped re-review findings 5+7 closed: green evidence saved to disk (tests/selftest-final-20261014.log = 259/0, tests/sweep-final-20261014.log = 41/0) · PLAN hub residual fixed (loopGuardPrompt→loopRecoveryText, config key audit.json) · working_note rewritten to final state | diagnosis: n/a | changed: tests/*, docs/PLAN_loopguard_identical_run.md
 - iter 6 FAIL (FCV §V1 round 1, tests/fcv_report.md): criterion #7 | diagnosis: delivery copies were synced at iter 3 but fix-round 1 (iter 4) edited vibeweaver-audit.js + vibeweaver-audit-core.js afterwards — the install copies are pre-fix versions (cmp fails all 3 pairs; FCV caught the stale-claim exactly as designed) | changed: (fix pending) system install copies
 - iter 7 PASS (FCV §V1 round 2): criterion #7 — cmp chain CMP-CLEAN all 5 delivery pairs (repo ≡ plugins ≡ skills install for vibeweaver-audit.js / vibeweaver-audit-core.js / SKILL.md / TESTING_PROTOCOLS.md); fresh selftest 259/0 + sweep 41/0 on the final tree | diagnosis: n/a | changed: system install copies (re-synced) · tests/fcv_report.md
 - Fresh-verify: pass (tests/fcv_report.md — round 1 FAIL #7 caught stale sync, round 2 all criteria pass)
 - memory: memory/fix_loopguard_identical_tool_run.md (⏳) + MEMORY.md index written; working_note distilled + deleted (A7.15 group 19); deferred review minors recorded in the fix topic
 - final-run: --final — pass=53/fail=0
+
+# Verification Log — 2026-10-14 residuals-clear wave (identical-tool-run leftovers + tool-frequency)
+
+- class: CODE — change set contains logic-bearing .js (detector + wiring) per §V11.2 first-match
+- Mode: AUTO · Lane: L · Verifier: direct read (non-web)
+- COV-9: `git add -A && git commit -m "backup: before changes"` → 63b5df2; `bash script/linux/project_build.sh` → audit_selftest 259/0 + mutation_sweep 41/0 GREEN, plugin_compat 9 pre-existing gate-v1 failures (fail-set ≡ D-itr-2 baseline)
+- Baseline has 9 pre-existing failures → logged to tests/baseline-residuals-20261014.log; proceed quarantined by scope (AUTO, D-itr-2 continues)
+- iter 1 FAIL (TDD RED): T35 12/12 + T34a/T34d 3 项改断言全部以命名原因失败（`detector missing (RED)` / pattern 仍含 key 名与 minRun 截断计数 / malformed skip） | diagnosis: identical-tool-run 的 pattern 报告 key 名与 minRun 截断计数、malformed 观测被 skip，且单工具变参风暴（deer-flow Layer 2）无检测器 | changed: scripts/audit_selftest.mjs (T35 block + T34a/T34d 断言)
+- iter 2 PASS: GREEN — `toolFrequencyFinding` (TOOL_FREQ_MIN=20, distinct-pid trailing same-tool run, values-free pattern) in audit-core + `identicalToolRunFinding` values-free `keys=<count>`/full-run count/malformed-break + tool-channel third candidate wiring (`loopGuardToolFrequencyMin`, integer ≥4) + `tool-frequency` corrective branch (F7 contract `- stall: tool-frequency`); audit_selftest 272/0 (13 new), mutation_sweep 41/0, compat fail-set EQUAL | diagnosis: n/a | changed: scripts/vibeweaver-audit-core.js, vibeweaver-audit.js, scripts/audit_selftest.mjs
+- iter 3 PASS: red lines + budget restore — TESTING_PROTOCOLS §A4.1 Repetition≠progress（三检测器）+ §A4.10 第三 stall 信号 `tool-frequency`；§A4.11 指针化去重（与 WORKFLOWS_EXTENDED §M/§P 重复的 2.2KB 复述→摘要），TESTING_PROTOCOLS 46285→44966B 回 ≤45KB companion 预算；SKILL.md 句收紧 48994B<49000（T11 PASS）；acceptance #1 值自由措辞落地（D-itr-4）；memory fix topic 增补 + MEMORY.md 索引改写 + 安装树 known_gaps_item5 更新；audit_selftest 272/0 + sweep 41/0 | diagnosis: n/a | changed: TESTING_PROTOCOLS.md, SKILL.md, tests/decisions.md, tests/acceptance.md, memory/*, ~/.config/.../memory/known_gaps_task_class.md
+- iter 4 PASS: four-copy propagation + release — payload 23/23 byte-identical across dev ≡ system (skills 23 + plugins 2) ≡ open-source ≡ repo (10 files copied to each public target, cmp clean); repo CHANGELOG.md/CHANGELOG_zh.md dated entry `2026-10-14c` (identical-tool-run/tool-frequency) + README.md/README_zh.md loop-guard tool-channel feature text + fixture counts 225→272 + honest-scope line; repo `verify_skill.py` 9 checks OK + unittest 49/49 OK; pushed 34f4b84..34329d3 then ..a302d33 (`git ls-remote` == local HEAD a302d33) | diagnosis: n/a | changed: repo CHANGELOG*/README*, four-copy payload sync
+- iter 5 PASS (FCV §V1): 7/7 criteria pass fresh-context (tests/fcv_report.md) — values-free full-count patterns, malformed-break, tool-frequency layer + config, acceptance amendment, 272/0 + 41/0 + FAILSET-EQUAL, red lines + memory + installed known_gaps, four-copy sync + CHANGELOG/README + push a302d33 | diagnosis: n/a | changed: tests/fcv_report.md
+- Fresh-verify: pass (tests/fcv_report.md, residuals wave)
+- final-run: --final — pass=53/fail=0
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index 48ef57a..14fc265 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -376,20 +376,23 @@ function loopFinding(text) {
   return null
 }
 
 function loopRecoveryText(finding) {
   if (finding && finding.kind === "noop-bash") {
     return `[loop-guard] Your last tool calls degenerated into no-op echo/printf narration (${finding.pattern}) — echoing intent is NOT a tool call. STOP the echo loop. Do exactly ONE of: (1) emit the REAL tool call you kept announcing (e.g. Read/Edit — whatever your narration named) as an actual tool invocation — no echo markers, no narration; or (2) only if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table). BEFORE any completion output, append \`- stall: noop-bash echo narration — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by echoing again).`
   }
   if (finding && finding.kind === "identical-tool-run") {
     return `[loop-guard] Your last tool calls degenerated into an identical-call loop (${finding.pattern}) — re-issuing the SAME tool call with the SAME arguments is not progress. STOP the repeats. Do exactly ONE of: (1) inspect the last result and re-issue the call with CHANGED arguments or a different tool, carrying a one-line diagnosis of why the previous attempt did not advance the task; or (2) if the repetition is legitimate polling, vary the polling arguments (cursor/timeout) if the tool takes any, or interleave a real action instead of re-issuing an identical call; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table). BEFORE any completion output, append \`- stall: identical-tool-run — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by repeating the same call).`
   }
+  if (finding && finding.kind === "tool-frequency") {
+    return `[loop-guard] Your last tool calls degenerated into a single-tool storm (${finding.pattern}) — hammering ONE tool is not progress by itself. STOP the streak. Do exactly ONE of: (1) consolidate: work with the results you ALREADY have, or replace many narrow queries with one broader/batched call; or (2) switch tools or approach, carrying a one-line diagnosis of what the streak was trying to establish; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table). BEFORE any completion output, append \`- stall: tool-frequency — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by hammering the same tool).`
+  }
   if (finding && finding.kind === "runaway") {
     return `[loop-guard] RUNAWAY OUTPUT: ${finding.pattern} without a verified stop condition (the ceiling is the backstop bound — a repetition loop the shape detectors cannot see is indistinguishable from this; on hosts that supply no turn ids the bound is per-session). STOP emitting. Do exactly ONE of: (1) if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table) now — the evidence, not a re-narration; or (2) if work remains, emit ONE short status line naming the single next concrete step and continue with bounded output. Never re-narrate completed work.`
   }
   return `[loop-guard] Your output degenerated into meaningless repetition (${finding.kind}: ${finding.pattern}). STOP repeating. Reply with (1) the task you are solving in ONE line, (2) the single next concrete step, then continue normally — no sequences, no filler. If the task is actually complete, emit the final completion output instead.`
 }
 
 // ---------- audit machine (shared by the v1 + v2 adapters) ----------
 
 function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt, capabilities }) {
   const { auditProject, buildReport, mergeReleaseLines } = core
@@ -649,21 +652,22 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
   }
 
   // Degenerate-generation check (loop-guard) — runs on every observation
   // once the buffer grew enough; detection is a bounded tail scan, never on
   // the whole buffer. Two channels, each with its OWN intervention budget
   // (per-channel, so one channel's episode can never starve the other's):
   //   text — periodic/sequence repetition of the assistant stream;
   //   tool — trailing no-op bash narration runs (echo/printf literal markers
   //          standing in for an announced tool call; noopBashFinding) OR a
   //          trailing run of DISTINCT identical tool calls (same tool +
-  //          canonical args, MCP included; identicalToolRunFinding).
+  //          canonical args, MCP included; identicalToolRunFinding) OR a
+  //          single-tool storm with varying args (toolFrequencyFinding).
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
@@ -684,20 +688,29 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
+            : null) ||
+          (typeof core.toolFrequencyFinding === "function"
+            ? core.toolFrequencyFinding(
+                sess.tools,
+                (() => {
+                  const n = Number(readConfig().loopGuardToolFrequencyMin)
+                  return Number.isInteger(n) && n >= 4 ? n : undefined
+                })()
+              )
             : null)
         : loopFinding(reasoningChannel ? sess.reasoning : sess.text)
       // per-turn absolute ceiling (hermes #127234: periodic detectors can
       // answer "not yet" forever for shapes they cannot see — the ceiling is
       // the bound that makes runaway output finite). Synthesized once per
       // 64KB growth window (turnCeilingAt advances at synthesis, so a blocked
       // or budget-swallowed attempt does NOT burn the window — review I2;
       // and hosts without messageIDs still fire — review I3) and routed
       // through the same budget as organic findings; the shared marker keeps
       // text/reasoning from double-firing one runaway turn.
