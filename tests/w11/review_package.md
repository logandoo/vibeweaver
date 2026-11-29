# W11 review package — baseline 99ec5d9 .. head eefb477

## git log
eefb477 fix(w11): close stop-guard blind spots (final-run binding, turn boundary, gate ordering, class cross-check)

## git diff --stat
 CHANGELOG.md                                       |  30 +-
 COMPLETION_GATE.md                                 |  13 +-
 SKILL.md                                           |   2 +-
 docs/PLAN.md                                       |  67 ++-
 memory/MEMORY.md                                   |   1 +
 memory/fix_loopguard_blindspots_w11.md             |  58 +++
 memory/fix_loopguard_false_positives_w10.md        |   4 +-
 scripts/audit_selftest.mjs                         | 174 ++++++-
 scripts/mutation_sweep.mjs                         |   1 +
 scripts/vibeweaver-audit-core.js                   |  41 +-
 tests/acceptance.md                                |  18 +-
 .../paused_state_wave2_20261009.md}                |   0
 tests/decisions.md                                 |   3 +
 tests/verification_log.md                          |  13 +
 tests/w10/final7-assert.log                        |   3 +
 tests/w11/assert-pre.log                           |   5 +
 tests/w11/baseline-build.log                       | 528 ++++++++++++++++++++
 tests/w11/green1-compat.log                        |  85 ++++
 tests/w11/green1-selftest.log                      | 423 ++++++++++++++++
 tests/w11/green1-sweep.log                         |  43 ++
 tests/w11/green2-selftest.log                      | 422 ++++++++++++++++
 tests/w11/green2-sweep.log                         |  43 ++
 tests/w11/green3-build.log                         | 550 +++++++++++++++++++++
 tests/w11/green4-selftest.log                      | 422 ++++++++++++++++
 tests/w11/red-selftest.log                         | 439 ++++++++++++++++
 vibeweaver-audit.js                                | 229 ++++++---
 26 files changed, 3502 insertions(+), 115 deletions(-)

## acceptance criteria
> cap=5  stall=3×

# Acceptance — W11 stop-guard blind-spot closure (2026-10-19)

1. A forged `- final-run: --final … pass=N/fail=0` line with no corroborating `assert_artifacts.py: all N checks pass` output and no bound artifact does NOT count as completion; the silent stop prompts (or journals debt on a no-prompt host).
2. A stale final-run from an earlier task in the same session does NOT exempt a new user turn; a new CODE-file write after the user message followed by a silent stop prompts.
3. A stale `Class: DOC` block from an earlier turn does NOT exempt a new implementation instruction; a new CODE-file write followed by a silent stop prompts.
4. A `[Verification Gate]` marker emitted before a later task-file write does NOT whitelist the turn; a gate marker after the last task-file write (including the final assistant message) still does.
5. A forged `- class: DOC` line with a current-turn CODE-file write does NOT whitelist the turn; the silent stop prompts (v2 journals debt).
6. Read-only detection strips quoted spans, scans a bounded long brief (head+tail), and is overridden by implementation verbs; a quoted historical "read-only" phrase does not exempt a current implementation task, while a long brief whose first sentence is read-only does.
7. Awaiting-user detection requires a second-person/request cue for a trailing question: `Done. Continue?` does not whitelist; `Should I proceed?` does.
8. The visible-text ceiling still fires under per-delta/per-part messageID churn (600KB), and the reasoning backstop still fires under the same churn (2MB).
9. A completed write observed without tool input still counts as task-write evidence for a CODE task (status-only host); a v2 blocked/failed write does not count as a task write.
10. The delivered tree is green: `node scripts/audit_selftest.mjs` 0 failures, `node scripts/mutation_sweep.mjs` 41/0, `tests/plugin_compat_test.mjs` no new failures beyond E3/G9, `python3 tests/assert_artifacts.py --existing --final` exit 0, and the secret scan is clean.

## diff -U10
diff --git a/CHANGELOG.md b/CHANGELOG.md
index b720741..db2c580 100644
--- a/CHANGELOG.md
+++ b/CHANGELOG.md
@@ -1,36 +1,60 @@
 # vibeweaver 变更记录
 
 本文件保存 vibeweaver 的完整修改历史，按日期倒序。README 只保留当前能力说明，历史条目的表述保持原样，不做改写。
 
 2026-08-19 渐进式披露重构前的原版（79.5KB 单文件）备份于 `/tmp/vibeweaver-backup-20260819/`。
 
 ---
 
+## 2026-10-19 修改：W11 stop-guard 盲区收口（P0-1..P0-5 / P1-1..P1-5）
+
+### 来源
+
+`docs/HANDOFF_W10_BLINDSPOTS_20261019.md` 只读复查：W10 主路径已绿，但仍有可被模型主动利用的 false negative——自报 `final-run`、同 session 旧任务豁免、提前 gate、伪造 `Class: DOC`、只读/等待判定的引号与问号漏洞、messageID churn 重置上限、无 input 写入与 v2 失败写入的证据口径。
+
+### 修改
+
+- **`final-run` 可信化**：完成证据必须出现在**最后一条 user message 之后追加的日志切片**里，并且 `- final-run: … pass≥1/fail=0` 附近要有 `assert_artifacts.py: all N checks pass` 原文，或绑定一个本 session 内生成的 `log=<path>` / `- seal:` 证据。仅手写 final-run 行不再算完成；B12 同步收紧。
+- **task boundary**：`Class: DOC` 与 `final-run` 只从当前 user turn 之后写入的日志片段读取；旧任务块不能豁免新任务。
+- **gate 顺序**：`[Verification Gate]` 的文本 part seq 必须 ≥ 最后一次 task-file write 的 seq；中途 gate 后继续写代码不白名单，写到一半后最后一条消息补 gate 仍通过。
+- **read-only 精度**：先剥离引号内历史引述；长 brief 扫首尾 8KB；出现肯定式实现动词（句首/序列词后）时不再按只读豁免。
+- **awaiting-user 精度**：裸 `?` 不再豁免；问句必须含第二人称/请求/决策线索（`you`、`请`、`需要`、`should I` 等）。`Done. Continue?` 不豁免，`Should I proceed?` 豁免。
+- **ceiling churn**：user 边界始终重置；5 秒内 ≥4 次 messageID 变化视为 churn，不重置 256KB 可见文本上限与 1MB reasoning backstop。
+- **write evidence**：v1 completed write 无 `input.filePath` 时记 unknown task write（CODE/unknown class 下仍触发 positive）；v2 写入证据改到 `execute.after` 成功回调，按 call id 关联，blocked/failed write 不再污染 debt。
+- **Class DOC 交叉校验**：`Class: DOC` 只在本 turn 没有非 prose/asset 写入时生效；unknown 路径按 code 保守处理；伪造 DOC + `src/*.ts` 会触发 positive prompt。
+- **测试**：新增 T27c41-c48、T27e22-e33、T24l churn 用例；T27e15 从“早 gate 不 prompt”翻转为正确的“早 gate + 后写代码 → prompt”；selftest 404/0（1 skipped），mutation sweep 41/0。
+
+### 验证
+
+`node scripts/audit_selftest.mjs` 404/0（1 skipped）· `node scripts/mutation_sweep.mjs` 41/0 · `tests/plugin_compat_test.mjs` 69/71（E3/G9 pre-existing，fail-set 不变）· `python3 tests/assert_artifacts.py --existing --final` 通过 · 四副本 `cmp` clean · A4.9 双评审 + scoped re-review + FCV 通过（`tests/w11/`）。
+
+---
+
 ## 2026-10-19 修改：W10 stop-guard / loop-guard 误杀硬化
 
 ### 来源
 
 用户实测：上一版 silent-stop 正向判定与 loop-guard 在强模型上误停止/误杀。联网 SOTA 对照：OpenHands `StuckDetector`（action-observation cycle，不是工具名频率）、LangChain 论坛（同工具+同参+同结果作为通用 loop 规则是 design flaw）、Strands `DebounceHook`（同参重复只 block 单次调用）、IAL-Scan（bound coverage 而非任意 repetition）、Claude Code hooks（Stop 是 strong nudge，PreToolUse 才是硬停）。
 
 ### 修改
 
 - **stop-guard 正向判定收窄**：只在 `Class: CODE`（或未知 class 但写入了非证据任务文件）时启用；`Class: DOC`、用户限定只读（"仅评估，不修改" / read-only audit）、以及 awaiting-user（句号结尾的 "please confirm"/"请确认"，不再只认 `?`）都白名单。证据路径（`tests/`、`docs/`、`memory/`、报告）不再被当成"模型写到一半停了"。
-- **完成判定容错**：`[Verification Gate]` 改为在当前 user turn 的 assistant 消息中查找（拆分最终消息不再误判）；`final-run` 接受 `pass=0/fail=0`。
+- **完成判定容错**：`[Verification Gate]` 改为在当前 user turn 的 assistant 消息中查找（拆分最终消息不再误判）；`final-run` 必须 `pass≥1/fail=0`（`pass=0` 不算完成；W11 起还必须绑定真实 assert 输出，见下条 W11 记录）。
 - **纠正文给出"已完成"出口**：如果任务其实已完成，明确要求补发 gate line + final-run，禁止伪造更多工作；等待用户时用直接问句或 PAUSED，不再把模型逼进"继续是造假、停是非法"的死角。
 - **runaway 上限**：64KB→256KB（`loopGuardTurnCeilingBytes`，最小 64KB），只计可见文本、不计 reasoning；reasoning 保留独立 1MB 高上限（`loopGuardReasoningCeilingBytes`，最小 256KB），避免非周期推理失控。无 messageID 的宿主在观察到的 user 边界重置，不再 per-session 累计。纠正文从 "STOP emitting" 改为 checkpoint/continue。
 - **tool-frequency 改为 opt-in**：默认关闭；只有显式配置 `loopGuardToolFrequencyMin`（整数≥4）才启用。工具名频率不是 loop 信号，合法 bulk work 不再被杀。`identical-tool-run`（同工具+同 canonical args ≥4）保持默认。
-- **测试**：新增 T27c18-c27（read-only/awaiting/decision）、T27e12-e17（DOC/read-only/awaiting/split gate/pass=0/positive control）、T24l 256KB + reasoning 不计数、T35d/d2 opt-in；selftest 363/0。
+- **测试**：新增 T27c18-c40（read-only/awaiting/decision）、T27e12-e21（DOC/read-only/awaiting/split gate/pass=0/positive control）、T24l 256KB + reasoning 不计数、T35d/d2 opt-in；selftest 383/0（W11 前的最终树）。
 
 ### 验证
 
-`node scripts/audit_selftest.mjs` 363/0（1 skipped）· `node scripts/mutation_sweep.mjs` 41/0 · `tests/plugin_compat_test.mjs` 69/71（E3/G9 pre-existing，fail-set 不变）。本轮只读 SOTA 检索来源见 `memory/fix_loopguard_false_positives_w10.md`。
+`node scripts/audit_selftest.mjs` 383/0（1 skipped）· `node scripts/mutation_sweep.mjs` 41/0 · `tests/plugin_compat_test.mjs` 69/71（E3/G9 pre-existing，fail-set 不变）。本轮只读 SOTA 检索来源见 `memory/fix_loopguard_false_positives_w10.md`。
 
 ---
 
 ## 2026-10-19 修改：W9 共享脚本误报 + canonical 同步
 
 ### 来源
 
 W9 handoff（`docs/PLAN_vibeweaver_payload_fixes_20261019.md`）：eval 侧暴露 `scan_secrets.py` 误报/自噬与 canonical 副本漂移；只修共享 payload 脚本，不动 eval sandbox/W7/W8。
 
 ### 修改
diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index aa50d4a..e0d4a51 100644
--- a/COMPLETION_GATE.md
+++ b/COMPLETION_GATE.md
@@ -438,32 +438,33 @@ short sub-period streams are caught at their ≥32-char super-period), e.g. a
 sentence streamed back-to-back with no line breaks; trailing whitespace/newline
 noise is normalized at scan entry on every detector path, and a ≥256-char last
 line enters the scan even under newline-rich context); (d) counter-bearing
 line runs — ≥16 consecutive tail lines with identical non-digit shape whose
 every digit run steps strictly +1 (`The backlog item {i} …` walls; strict +1
 excludes timestamp logs and `page N of M`; a single trailing status line does
 not mask the run); (e) punctuation-only walls — a punct-only suffix period
 counts only once the wall's own trailing punctuation run is ≥2KB (a big
 report ending in a short rule/banner and ASCII-art separators stay clean);
 plus a visible-text-only ceiling: >256KB fires `runaway` (re-armed per 256KB;
-`loopGuardTurnCeilingBytes`, min 64KB; reasoning not counted; id-less hosts
-reset at the observed user boundary — backstop for unseen shapes). Repeated JSX/HTML
+`loopGuardTurnCeilingBytes`, min 64KB; reasoning excluded, independent 1MB
+backstop `loopGuardReasoningCeilingBytes` (min 256KB); id-less hosts reset at
+the user boundary — unseen-shape backstop). Repeated JSX/HTML
 elements ×3 and pure-punctuation runs stay clean by the same bar. On trigger
 the plugin interrupts the session (v1 `session.abort` / v2
 `session.interrupt({continue:false})`) and posts a corrective prompt naming
 the pattern (restate the task in one line + the single next concrete step).
 One intervention per degeneration episode (re-arms after clean text or a NEW
-assistant turn — a stubborn model re-degenerating in fresh turns gets its own
-intervention; same-turn continuation never re-fires), budget 2 per session per
+assistant turn — fresh-turn re-degeneration gets its own intervention;
+same-turn continuation never re-fires), budget 2 per session per
 channel (further episodes are log-only, config
-`loopGuardMaxInterventions` in `audit.json`). Near-misses are excluded by
-construction: numbered lists with content (`1. step`) are not bare tokens;
+`loopGuardMaxInterventions` in `audit.json`). Near-misses excluded:
+numbered lists with content (`1. step`) are not bare tokens;
 a 2× repetition is below the bar. Disable per-run:
 `VIBEWEAVER_LOOPGUARD=off`.
 
 **C8 self-clearing rule:** a forbidden raw command (C8) flags only ONCE per
 project root (command-hash dedup, persisted in `.vibeweaver/audit-state.json`
 `c8Flagged`). Immutable session history can never pin a session in a
 permanent RED latch — the latch clears on the next GREEN audit; every NEW
 distinct forbidden command still flags. The dedup is persisted only by the
 FINAL audit: a mid-phase warning never consumes the one-shot, so a forbidden
 command run mid-task still latches when the completion audit lands.
diff --git a/SKILL.md b/SKILL.md
index 608e4d5..d959042 100644
--- a/SKILL.md
+++ b/SKILL.md
@@ -726,21 +726,21 @@ Full ~40-item list: COMPLETION_GATE.md §PRE-OUTPUT (R1b). Before declaring done
 - [ ] Lane L or weak-oracle: `tests/fcv_report.md` exists → `Fresh-verify: pass` (§V1) · Lane L: adversarial review dispatched (§V4)
 - [ ] config from the project config file (never hardcoded) · acceptance checklist passed
 
 **If any item is unchecked, return to fix it. Do NOT output "done".**
 **State-transition permission:** once every PRE-OUTPUT checklist item
 (COMPLETION_GATE §PRE-OUTPUT, the full ~40-item list this core list
 summarizes) is checked and `assert_artifacts.py` exits 0, no further
 evidence-producing tool calls are expected — proceed through the remaining
 documented completion steps (sync/push/memory) and emit the completion
 output; never pad the transition with `echo`/narration tool calls
-(loop-guard `noop-bash`/`identical-tool-run`/`tool-frequency`, TESTING_PROTOCOLS §A4.10).
+(loop-guard `noop-bash`/`identical-tool-run`/opt-in `tool-frequency`, TP §A4.10).
 
 ## Reference Files (companion files)
 
 All companions link one level deep from this file; reading them at a Read
 Contract trigger is **MANDATORY** (in full, via the Read tool); do not
 pre-load beyond the active branch. Every file ≤ 45 KB (one Read, un-truncated).
 
 - [TESTING_PROTOCOLS.md](TESTING_PROTOCOLS.md) — **R1.** §A4.1 full loop
   protocol · §A4.6 debugging · §A4.7/§A4.7b/§A4.8/§A4.9 canonical · §A4.10
   stall escape · §A4.11 PAUSED/resume.
diff --git a/docs/PLAN.md b/docs/PLAN.md
index abd3e73..ef19778 100644
--- a/docs/PLAN.md
+++ b/docs/PLAN.md
@@ -241,25 +241,25 @@
 ---
 
 # W10 — stop-guard / loop-guard false-positive hardening (2026-10-19)
 
 **Goal:** keep silent-stop and runaway protection, remove the false positives that kill read-only / awaiting-user / long-output / bulk-tool turns.
 
 ## Consistency Hub
 
 | Entity | Canonical value / type | Source of truth |
 |---|---|---|
-| stop-guard positive predicate | fires only for `Class: CODE` (or unknown class with a non-evidence task-file write), not read-only/DOC, not awaiting-user | `vibeweaver-audit.js` `maybeStopGuard` |
-| awaiting-user detector | `stopAwaitingUser(text) -> boolean`; trailing `?`/`？` or approval/confirmation phrases | `scripts/vibeweaver-audit-core.js` |
-| read-only instruction detector | `stopReadOnlyInstruction(text) -> boolean` | `scripts/vibeweaver-audit-core.js` |
-| turn-scoped gate marker | assistant text collected for message ids with `msgAt >= lastUserAt` | `vibeweaver-audit.js` `assistantTextSince` |
-| final-run completion | current block `- final-run: … --final … pass=<any>/fail=0` | `vibeweaver-audit.js` `waveComplete` |
+| stop-guard positive predicate | fires for `Class: CODE`, `CONFIG`, or unknown-class task-file writes; `Class: DOC` / read-only / awaiting-user are whitelisted | `vibeweaver-audit.js` `maybeStopGuard` |
+| awaiting-user detector | `stopAwaitingUser(text) -> boolean`; approval phrases, or a trailing question with a second-person/request cue (W11) | `scripts/vibeweaver-audit-core.js` |
+| read-only instruction detector | `stopReadOnlyInstruction(text) -> boolean`; quotes stripped, 8KB head+tail, implementation verbs override (W11) | `scripts/vibeweaver-audit-core.js` |
+| turn-scoped gate marker | latest gate text-part seq ≥ last task-write seq, among assistant messages after the last user message (W11 ordering) | `vibeweaver-audit.js` `gateInfoSince` |
+| final-run completion | current block `- final-run: … --final … pass≥1/fail=0` + corroborating assert output / bound artifact (W11) | `vibeweaver-audit.js` `finalRunTrusted` |
 | runaway ceiling | visible text only, default `262144` bytes, config `loopGuardTurnCeilingBytes` (min 65536) | `vibeweaver-audit.js` `LOOP_TURN_CEILING` |
 | turn reset without ids | user message resets `turnChars` / `turnCeilingAt` | `vibeweaver-audit.js` `observeMessage` |
 | tool-frequency | opt-in only when `loopGuardToolFrequencyMin` is an integer ≥4; default absent = off | `vibeweaver-audit.js` `maybeGuardCheck` |
 | stop prompt exit | incomplete prompt names "if complete, emit gate line; do not fabricate" | `scripts/vibeweaver-audit-core.js` `stopGuardPrompt` |
 
 ## Task 1 — RED tests (T27 + T24l/T42)
 **Files:** Modify `scripts/audit_selftest.mjs`.
 **Test seam:** existing v1 adapter fixtures + pure decision functions.
 **Steps:**
 1. Add T27c18-T27c22: read-only task / DOC class / awaiting-user phrase / split gate marker / pass=0 final-run → no prompt; CODE task-file write → prompt.
@@ -294,10 +294,67 @@
 **Steps:** update the 64KB/20-call text to 256KB visible/reasoning-excluded + opt-in tool-frequency + scoped stop-guard; name the SOTA basis (OpenHands StuckDetector, LangChain forum, Strands DebounceHook, IAL-Scan).
 
 ## Task 5 — verification and propagation
 **Steps:**
 1. `node scripts/audit_selftest.mjs` (0 fail) + `node scripts/mutation_sweep.mjs` (41/0) + `node tests/plugin_compat_test.mjs` (no new failures).
 2. `python3 tests/assert_artifacts.py --existing --final` + secret scan.
 3. Sync plugin/core to installed plugin dir + skill copies; verify byte-identical.
 4. A4.9 dual reviewers + FCV; fix Critical/Important; record Minors.
 5. Memory Gate + completion table.
 
+---
+
+# W11 — stop-guard blind-spot closure (2026-10-19)
+
+**Goal:** close the six false-negative classes in `docs/HANDOFF_W10_BLINDSPOTS_20261019.md` (P0-1..P0-5, P1-1..P1-5) without weakening the W10 false-positive protections.
+
+## Consistency Hub
+
+| Entity | Canonical value / type | Source of truth |
+|---|---|---|
+| turn log slice | `sess.userLogLen` snapshotted on each user message; completion/class evidence is read only from `logText.slice(userLogLen)` | `vibeweaver-audit.js` `observeMessage` / `maybeStopGuard` |
+| final-run trust | `- final-run: --final … pass≥1/fail=0` **plus** a nearby literal `assert_artifacts.py: all N checks pass` (or `pass=N/fail=0`) or a bound fresh `log=<path>` / `- seal:` artifact | `vibeweaver-audit.js` `finalRunTrusted`; `vibeweaver-audit-core.js` B12 |
+| gate ordering | latest `[Verification Gate]` text part seq must be ≥ the last task-write part seq (same turn) | `vibeweaver-audit.js` `gateInfoSince` |
+| read-only detector | `stopReadOnlyInstruction(text)`: quotes stripped; 8KB head+tail bound; implementation-verb remainder overrides | `scripts/vibeweaver-audit-core.js` |
+| awaiting detector | trailing `?`/`？` requires a second-person/request cue; explicit approval phrases unchanged | `scripts/vibeweaver-audit-core.js` |
+| ceiling turn clock | user message always resets; assistant messageID reset suppressed when ≥4 id changes occur inside 5s (churn) | `vibeweaver-audit.js` `noteMsg` |
+| write evidence | v1 completed write with no path sets `lastTaskWriteUnknown`; v2 records only on `execute.after` success (call-id matched) | `vibeweaver-audit.js` `observePart` / `observeToolStart` / `observeToolEnd` |
+| class cross-check | `Class: DOC` is honored only when no current-turn non-prose write exists (unknown paths count as code) | `vibeweaver-audit.js` `maybeStopGuard` |
+| fresh assertion contract | completion logs carry `- assert-run: assert_artifacts.py: all N checks pass (exit 0)` beside `- final-run:` | `tests/verification_log.md` |
+
+## Task 1 — RED tests
+
+**Files:** Modify `scripts/audit_selftest.mjs`.
+**Test seam:** existing v1 adapter fixtures + pure detector tests (T27c/T27e/T24l).
+
+- [ ] Add T27c41-c48 pure detector cases: quoted read-only, long brief, implement override, `Done. Continue?`, `Should I proceed?`, narrative question.
+- [ ] Add T27e22 forged final-run (no assert output) → prompt; T27e23 final-run + assert output → no prompt.
+- [ ] Add T27e24 stale final-run + new user + code write → prompt; T27e25 stale DOC + implement + code write → prompt.
+- [ ] Add T27e26 early gate + later write → prompt; T27e27 write then gate last → no prompt.
+- [ ] Add T27e28 forged DOC + code write → prompt.
+- [ ] Add T27e29 status-only write (no input) → prompt; T27e30 v2 blocked write → no task-write debt.
+- [ ] Add T24l-churn: 600KB visible text with a new messageID per chunk → abort; 2MB reasoning with churn → abort.
+- [ ] Run `node scripts/audit_selftest.mjs`; capture RED output to `tests/w11/red-selftest.log`.
+
+## Task 2 — stop-guard implementation
+
+**Files:** Modify `vibeweaver-audit.js`, `scripts/vibeweaver-audit-core.js`.
+
+- [ ] Snapshot `userLogLen` on user messages; read completion/class only from the turn slice.
+- [ ] Implement `finalRunTrusted` and use it for `waveComplete`; tighten B12 to require the same corroboration.
+- [ ] Track `partSeqAt`, `lastTaskWritePartSeq`; validate the gate marker by seq.
+- [ ] Rewrite `stopReadOnlyInstruction` (quotes, 8KB head+tail, implementation-verb exclusion) and `stopAwaitingUser` (request cue).
+- [ ] Suppress assistant-messageID ceiling resets under churn; keep user-boundary reset.
+- [ ] v1 status-only write → unknown task write; v2 write evidence moves to `execute.after` (call-id matched).
+- [ ] `Class: DOC` cross-check against current-turn writes; unknown paths count as code.
+- [ ] Run selftest; iterate to 0 failures.
+
+## Task 3 — contract/docs sync
+
+**Files:** Modify `COMPLETION_GATE.md`, `SKILL.md`, `CHANGELOG.md`, `memory/fix_loopguard_false_positives_w10.md`, `memory/fix_loopguard_blindspots_w11.md`, `memory/MEMORY.md`, `docs/PLAN.md`, `tests/verification_log.md`.
+**Steps:** fix stale W10 claims (pass=0 accepted; 363/0; old ranges), add reasoning 1MB backstop text with byte offset, mark tool-frequency opt-in with net-zero SKILL bytes, record the historical FCV attempt-1 failure, archive the stale wave2 PAUSED packet.
+
+## Task 4 — verification and propagation
+
+**Steps:** selftest 0 failures · mutation sweep 41/0 · compat no new failures · `assert_artifacts.py --existing --final` exit 0 · secret scan · evidence seal · four-copy sync · A4.9 dual adversarial review + scoped re-review + FCV · memory + completion.
+
+
diff --git a/memory/MEMORY.md b/memory/MEMORY.md
index 967d760..95c359c 100644
--- a/memory/MEMORY.md
+++ b/memory/MEMORY.md
@@ -22,20 +22,21 @@
 - [AB Suite v2 反饱和方案](project_ab_suite_v2.md) — v1 饱和（q38_v2_forced 16/16）后的三层难度带 + 10 任务家族 + pass^k/bootstrap/退役治理设计；docs/AB_SUITE_V2_DESIGN.md；实现属后续波
 - [GitHub 文档债 已清偿 2026-10-13](project_github_doc_debt.md) — 双语 README/CHANGELOG 至 wave24 + 守卫/安装器 + dev 回填，已 push（dc0e6d8）；残留项在档
 - ✅ [外部评审×SOTA 改进方案](project_review_improvement_plan.md) — 2026-10-15 评审（34f4b84）16 项发现核验 + W1-W6 改进设计（docs/PLAN_review_improvement_20261015.md）；P0-P3 路线，实施前先建评审语料回归集
 - ✅ [上下文压缩评估 pi-vcc 对比](project_context_compression_pi_vcc_eval.md) — waves16-24=生存投递（不缩窗）· pi-vcc=提取摘要+recall · 改进选项 A1-A5/B 未实施（报告在档）；1.18.35 能力面（text.complete 可改写摘要·prompt 替换·工具注册·autocontinue）实证
 
 ## External References
 - [GitHub Repo](reference_github_repo.md) — logandoo/vibeweaver remote + local repo path + verify harness
 
 ## Fix Tracking
 - ⏳ [Fix: W10 stop-guard / loop-guard false positives](fix_loopguard_false_positives_w10.md) — positive predicate scoped to CODE task-file writes + read-only/awaiting whitelists; 256KB visible-text ceiling (reasoning excluded); tool-frequency opt-in; SOTA basis (2026-10-19)
+- ⏳ [Fix: W11 stop-guard blind spots](fix_loopguard_blindspots_w11.md) — turn log slice + assert-bound final-run + part-seq gate ordering + DOC/write cross-check + churn-safe ceiling + success-only v2 write evidence (2026-10-19)
 - ⏳ [Fix: W9 scan FP + canonical sync](fix_payload_scan_fp_w9.md) — pwd/path/ALPHABET/approval/reference semantics; sync checker + eval pins; two reviewers (2026-10-19)
 - ✅ [Fix: eval answer leak (W4-B1 residual)](fix_eval_answer_leak_w6.md) — env/config skill paths exposed suite/tasks/graded; staged config outside repo + fail-closed + peek signatures + opencode v2 shapes; 89/89, leak probe, A/B report (2026-10-18)
 - ✅ [Fix: pnpm store 仓库膨胀 + bounded gate + silent-stop](fix_repo_hygiene_pnpm_incident.md) — 45k pnpm paths/1.9GB pack；group 21 前置门 + lossy digest 永不缓存 + ignored .env 扫描/批准 + stop-guard 正向判定（2026-10-18）
 - ✅ [Fix: opencode SIGTRAP 观察热路径 OOM](fix_sigtrap_oom_hot_path.md) — 5 轮收口：二次方语料/工具重观测拷贝/delta 吞噬（runaway 天花板失明）/**class 级字符串构造上界**（Bun #26323 readFileSync ≥2GB=SIGTRAP；fd 有界读 64MB + T43）；❌「4 轮无复现修复」教训 + A/B 归因待办（2026-10-17）
 - ✅ [Fix: P0 硬化波双评审教训](fix_p0_hardening_review_rounds.md) — 缓存键 wave-diff 面/符号链接全路径解析/fail-closed 五类不可执行/密钥详情零回显/COV-9 tracked-only/插件注入身份排除（2026-10-15 P0 波，D1-D5+W3+C3c）
 - ⏳ [Fix: release 日志 append-only](fix_release_journal_append.md) — RELEASES_CAP 连坐渲染丢行 + 区段被 packet 引用头遮蔽；全段扫描 merge + T33a–f（repo a2413fd）
 - ⏳ [Fix: selftest fixture 漂移](fix_selftest_fixture_drift.md) — wave19 group-20 创建侧规则后 scaffoldComplete 缺 working-note 行致六项级联；一行修复 219/6→0（dev b316a51）
 - ⏳ [Fix: payload 守卫/安装器缺口](fix_payload_guard_installer_gap.md) — VERIFICATION_UPGRADES.md 自 wave13 起未被安装 + PAYLOAD_FILES 缺 3 条目 + dev 缺 scan_secrets/ab；已修并四副本同步（repo dc0e6d8）
 - ⏳ [Fix: loop-guard blind spots](fix_loopguard_blindspots.md) — reasoning 通道/counter 墙（严格+1）/turn 上限 64KB（turnCeilingAt 窗口）/标点墙 2KB；`#r` 后缀双计数教训；pin 空转须 revert 检验；id-less=per-session 兜底
 - ⏳ [Fix: loop-guard "Stop it." wall](fix_loopguard_stopit_wall.md) — 尾随空白种子洞/内嵌行 gate 洞/episode 闩锁洞；gate=256（128 放开表行 FP）；整尾 rtrim 会打断硬换行墙行对齐（N1）；每通道 fireMsgID
diff --git a/memory/fix_loopguard_blindspots_w11.md b/memory/fix_loopguard_blindspots_w11.md
new file mode 100644
index 0000000..f8b84b6
--- /dev/null
+++ b/memory/fix_loopguard_blindspots_w11.md
@@ -0,0 +1,58 @@
+---
+name: Fix: stop-guard blind spots (W11)
+description: W10 stop-guard 仍可被自报 final-run、旧任务日志、提前 gate、伪造 Class DOC、只读/问号误判、messageID churn 与写入证据口径绕过；W11 用 turn 日志切片 + assert 绑定 + part-seq 排序 + 写入交叉校验收口
+type: fix
+date: 2026-10-19
+status: ⏳
+commit: pending
+file_refs:
+  - path: vibeweaver-audit.js
+    range: "maybeStopGuard / gateInfoSince / finalRunTrusted / recordWriteEvidence / noteMsg / observeToolEnd"
+  - path: scripts/vibeweaver-audit-core.js
+    range: "stopAwaitingUser / stopReadOnlyInstruction / B12"
+  - path: scripts/audit_selftest.mjs
+    range: "T27c41-c48 / T27e15 / T27e22-e33 / T24l churn"
+  - path: scripts/mutation_sweep.mjs
+    range: "lite-doc-clean fixture"
+---
+
+# Fix: stop-guard blind spots (W11)
+
+## Problem（handoff-reported）
+
+W10 主路径已绿，但仍有 6 类 false negative：
+1. `final-run` 是自报文本，可直接伪造；写一行 + 静默停止即豁免。
+2. 同 session 旧 `final-run` 豁免新任务（`currentLogBlock` 仍选旧块）。
+3. 同 session 旧 `Class: DOC` 豁免新 CODE 任务（只按 log mtime 判 fresh）。
+4. turn 中途先发 `[Verification Gate]`，再写一半停止，仍被当成完成。
+5. 日志里伪造 `Class: DOC` + 写代码，mid-phase 不跑 C18，guard 也不 prompt。
+6. P1：read-only 引号/长 brief、裸 `?`、messageID churn、无 input 写入、v2 失败写入、同毫秒 gate 过滤。
+
+## Fix
+
+- 完成/class 证据只读“最后 user message 之后的日志切片”（`sess.userLogLen`），旧块不能豁免新任务。
+- `final-run` 必须绑定真实 `assert_artifacts.py: all N checks pass` 原文 / 本 session `log=<path>` / `- seal:`；B12 同步。
+- gate 用 `partSeqAt` 排序：最后 gate 的 part seq 必须 ≥ 最后一次 task write seq。
+- `stopReadOnlyInstruction`：stripQuotedSpans + 8KB 首尾 + 肯定式实现动词覆盖。
+- `stopAwaitingUser`：尾部问句必须含第二人称/请求/决策线索；`Done. Continue?` 不豁免。
+- `noteMsg`：user 边界始终重置；5s 内 ≥4 次 messageID 变化视为 churn，不重置上限。
+- v1 completed write 无 path → unknown task write；v2 只在 `execute.after` 成功后按 call id 记账。
+- `Class: DOC` 与本 turn 实际写入交叉校验；unknown 路径按 code。
+
+## Failed / rejected
+
+- ❌ 只检查 final-run 行文本：仍可伪造。
+- ❌ 用 log mtime 判断 freshness：同一 turn 追加一行就能伪造 fresh。
+- ❌ 要求每次完成都有 evidence seal：未使用 seal 的项目会被误伤。
+- ❌ 把所有尾部问句都当 awaiting：`Done. Continue?` 会永久豁免。
+- ❌ 只用 message-level seq 比较 gate/write：同一消息内的先后顺序丢失。
+
+## Known gaps
+
+- 模型同时伪造 `final-run` 和 `assert_artifacts.py: all N checks pass` 行仍可绕过；要进一步闭合需签名 run id。
+- v2 无 user-role 事件，仍为 debt-only；本轮只保证失败写入不污染 debt。
+- paused_state / Class-E 的写入者校验（P2-6）未在本轮闭合。
+
+## Evidence
+
+RED: `tests/w11/red-selftest.log`（16 targeted failures）。GREEN: `tests/w11/green2-selftest.log` 404/0（1 skipped）、`tests/w11/green2-sweep.log` 41/0、`tests/w11/green3-build.log`（compat 69/71 same E3/G9）。评审/FCV：`tests/w11/review_verdicts.md`、`tests/w11/fcv_report.md`。
diff --git a/memory/fix_loopguard_false_positives_w10.md b/memory/fix_loopguard_false_positives_w10.md
index abd35c5..112e9b2 100644
--- a/memory/fix_loopguard_false_positives_w10.md
+++ b/memory/fix_loopguard_false_positives_w10.md
@@ -4,40 +4,40 @@ description: 强模型在大量上下文余量下被 stop-guard 正向判定/loo
 type: fix
 date: 2026-10-19
 status: ⏳
 commit: 0db3300
 file_refs:
   - path: vibeweaver-audit.js
     range: "maybeStopGuard / maybeGuardCheck / observeMessage / observeTextDelta / ingestFull / loopRecoveryText"
   - path: scripts/vibeweaver-audit-core.js
     range: "stopAwaitingUser / stopReadOnlyInstruction / stopGuardDecision / stopGuardPrompt"
   - path: scripts/audit_selftest.mjs
-    range: "T27c18-c27 / T27e12-e17 / T24l / T35d / T35d2"
+    range: "T27c18-c40 / T27e12-e21 / T24l / T35d / T35d2"
   - path: VERIFICATION_UPGRADES.md
     range: "§V12"
 ---
 
 # Fix: stop-guard / loop-guard false positives (W10)
 
 ## Problem（user-reported）
 
 上一版 silent-stop 正向判定之后，很多模型在上下文余量很大时"拒绝继续"。实测同会话还出现 loop-guard 的 RUNAWAY OUTPUT（64KB）与 single-tool storm（21 次 shell）误杀——两者都发生在合法检索/长分析中。强模型更常长输出、批量工具调用，也更可能拒绝矛盾指令，所以误杀率随能力上升。
 
 ## Root cause
 
 1. **stop-guard positive predicate 用"完成证据缺失"当"任务未完成"**：`acceptance.md` 存在 + 当前块无 final-run + 最后一条 assistant 无 gate marker + 任意 write/edit → prompt。它没有任务类型/只读范围/等待用户/证据路径的区分，读只读评估、Class DOC、写报告、句号结尾的确认请求都会命中。纠正文以 user 身份注入，且没有"已经完成→补发 gate line"的出口，模型只能拒绝或造假。
 2. **loop-guard runaway 把 reasoning 计入 turnChars**：强模型单条消息的隐藏推理轻松超过 64KB；`turnChars` 在 id-less 宿主按 session 累计。64KB 对合法长报告/长审计过低。
 3. **tool-frequency 用工具名频率当 loop 信号**：`args vary or repeat`，合法 bulk work（read/search/test ×N）与病理风暴不可区分；20 次阈值低于强模型正常工作集。
 
 ## Fix
 
-- stop-guard positive: only `Class: CODE` (or unknown class with a non-evidence task-file write); whitelist `Class: DOC`, read-only user scope, awaiting-user (trailing `?`/`？` or approval phrases); evidence paths (`tests/`, `docs/`, `memory/`, reports) do not count as "mid-code"; gate marker searched across assistant messages after the last user message; `final-run` accepts `pass=0/fail=0`.
+- stop-guard positive: fires for `Class: CODE` / `CONFIG` / unknown-class non-evidence task-file writes; whitelist `Class: DOC`, read-only user scope, awaiting-user (approval phrases, or a request-cued trailing question); evidence paths (`tests/`, `docs/`, `memory/`, reports) do not count as "mid-code"; gate marker ordered after the last task write in the current turn; `final-run` requires `pass≥1/fail=0` and (W11) real assert output.
 - stop prompt: explicit already-complete exit (emit gate line + final-run; do not fabricate) and awaiting-user exit (direct question or PAUSED).
 - runaway: visible text only, default 262144 bytes (`loopGuardTurnCeilingBytes`, min 65536), user turn resets id-less accumulation; prompt is checkpoint/continue, not "STOP emitting".
 - tool-frequency: opt-in via `loopGuardToolFrequencyMin` (integer ≥4); default off. `identical-tool-run` remains default-on.
 
 ## SOTA basis
 
 - OpenHands `StuckDetector`: action-observation cycles / monologue / alternating patterns, semantic comparison, ~20-event window — not tool-name frequency. https://docs.openhands.dev/sdk/guides/agent-stuck-detector
 - LangChain forum: "same tool + same args + same result → stop" is a design flaw (polling / read-after-write / fan-out). https://forum.langchain.com/t/loop-prevention-in-deep-agents-with-repeated-tool-calls/4034
 - Strands `DebounceHook`: same tool+params, third call blocked via `cancel_tool`, not session abort. https://dev.to/aws/how-to-prevent-ai-agent-reasoning-loops-from-wasting-tokens-2652
 - IAL-Scan: detect unbounded feedback paths (bound coverage), not any repetition. https://arxiv.org/html/2607.01641v1
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index 2567c2d..a3a25ad 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -82,20 +82,21 @@ function initGit(root, commitAfterLog) {
 // Complete project scaffold that passes assert_artifacts.py --existing
 function scaffoldComplete(root) {
   const log = [
     "## Task: fixture | 2026-08-19",
     "- Baseline verified GREEN",
     "- iter 1 FAIL: criterion #2 (field missing) | diagnosis: validator ran before state hydrat | changed: src/form.ts",
     "- iter 2 PASS: all criteria (evidence: tests/shot.png, 6/6)",
     "- working-note: created → distilled → deleted (fixture lifecycle)",
     "- [Convergence] fixture: 2 iters | 6/6 pass | 0 stalls | 0 cap-hits",
     "workflow trace: tests/workflows/login.trace.log — 3 steps, all asserts green",
+    "- assert-run: assert_artifacts.py: all 30 checks pass (exit 0)",
     "- final-run: --final — pass=19/fail=0",
   ].join("\n")
   write(root, "tests/verification_log.md", log)
   write(root, "tests/acceptance.md", "> cap=5  stall=3×\n\n# Acceptance — Fixture\n1. Username field exists\n2. No error banner\n")
   // C2 (P1) media fixtures must be FORMAT-VALID (magic bytes) — the checks
   // now reject 1-byte pseudo-screenshots by design
   write(root, "tests/shot.png", Buffer.from("89504e470d0a1a0a0000000d4948445200000280000001900806000000" + "00".repeat(32), "hex"))
   write(root, "tests/flow.mp4", Buffer.from("00000018667479706d703432" + "00".repeat(24), "hex"))
   write(root, "tests/flow_audio.wav", Buffer.from("524946462400000057415645666d7420" + "00".repeat(24), "hex"))
   write(root, "tests/workflows/login.trace.log", "step1 201 ok\nstep2 201 ok\nstep3 200 ok\n")
@@ -1269,20 +1270,21 @@ async function tryWrite(plugin, root, relPath, sessionId) {
   const letters26 = (n) => {
     let s = ""
     do {
       s = String.fromCharCode(97 + (n % 26)) + s
       n = Math.floor(n / 26)
     } while (n > 0)
     return s
   }
   const proseLine = (i) => "prose line " + letters26(i) + " assorted words and more filler tail"
   const prose = (n) => Array.from({ length: n }, (_, i) => proseLine(i)).join("\n")
+  const proseRange = (start, n) => Array.from({ length: n }, (_, i) => proseLine(start + i)).join("\n")
 
   {
     const { calls, emitReasoning, emitText } = await mkT24l("t24l-reason")
     await emitReasoning("s_r", "r1", wall(300), "m1")
     rec("T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape)", calls.abort === 1, `abort=${calls.abort}`)
     await emitText("s_r", "t1", wall(300), "m2")
     rec("T24l reasoning budget independent of text channel (per-channel 2/session)", calls.abort === 2, `abort=${calls.abort}`)
   }
   {
     const { calls, emitText } = await mkT24l("t24l-counter")
@@ -1324,20 +1326,42 @@ async function tryWrite(plugin, root, relPath, sessionId) {
     await emitReasoning("s_rv", "r2", prose(25000), "m3")
     rec("T24l >1MB non-periodic reasoning hits the high reasoning backstop", calls.abort === 1, `abort=${calls.abort}`)
   }
   {
     const { calls, emitText } = await mkT24l("t24l-ceiling2")
     await emitText("s_u2", "t1", prose(900), "m1")
     rec("T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling)", calls.abort === 0, `abort=${calls.abort}`)
     await emitText("s_u2", "t2", prose(900), "m2")
     rec("T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant)", calls.abort === 0, `abort=${calls.abort}`)
   }
+  {
+    // W11 P1-3: a host that changes messageID per delta/part must not reset
+    // the ceiling on every chunk.
+    const { calls, emitText } = await mkT24l("t24l-churn-visible")
+    for (let i = 0; i < 170; i++) {
+      await emitText("s_churn", `t${i}`, proseRange(i * 60, 60), `m${i}`)
+      if (calls.abort) break
+    }
+    rec("T24l 600KB visible text with per-chunk messageID churn -> ceiling fires",
+      calls.abort >= 1 && calls.logs.some((m) => /runaway|ceiling/i.test(m)),
+      `abort=${calls.abort} logs=${calls.logs.length}`)
+  }
+  {
+    const { calls, emitReasoning } = await mkT24l("t24l-churn-reasoning")
+    for (let i = 0; i < 540; i++) {
+      await emitReasoning("s_churn_r", `r${i}`, proseRange(10200 + i * 60, 60), `mr${i}`)
+      if (calls.abort) break
+    }
+    rec("T24l 2MB reasoning with per-chunk messageID churn -> reasoning backstop fires",
+      calls.abort >= 1 && calls.logs.some((m) => /reasoning|ceiling|runaway/i.test(m)),
+      `abort=${calls.abort} logs=${calls.logs.length}`)
+  }
   {
     const { calls, emitText } = await mkT24l("t24l-ceiling-cfg", { loopGuardTurnCeilingBytes: 65536 })
     await emitText("s_uc", "t1", prose(1600), "m1")
     delete process.env.VIBEWEAVER_AUDIT_CONFIG
     rec("T24l loopGuardTurnCeilingBytes=65536 lowers the visible ceiling (80KB fires)", calls.abort === 1, `abort=${calls.abort}`)
   }
   {
     const { calls, event, emitText } = await mkT24l("t24l-ceiling3")
     await emitText("s_u3", "t1", prose(1600))
     await event("message.updated", { sessionID: "s_u3", info: { id: "u-reset", role: "user" } })
@@ -1779,20 +1803,21 @@ if (existsSync(calibDir)) {
     "docs-drift: none (README does not describe the edited changelog entry)",
     "| # | Problem | What Changed & Evidence |",
     "| 1 | stale entry | CHANGELOG.md — entry added; read-back confirms |",
   ].join("\n")
   const root25 = newFixture("t25-class-doc")
   write(root25, "tests/verification_log.md", [
     "## Task: changelog entry | 2026-09-28",
     "- class: DOC — CHANGELOG.md prose only",
     "- COV-9 skipped — reason: documentation-only change (no runtime to baseline-test)",
     "- iter 1 PASS: criterion #1 — entry added (evidence: read-back of CHANGELOG.md)",
+    "- assert-run: assert_artifacts.py: all 30 checks pass (exit 0)",
     "- final-run: --final — pass=19/fail=0",
   ].join("\n"))
   write(root25, "tests/acceptance.md", "> cap=5  stall=3×\n1. Entry added\n")
   const docTools = [{ tool: "write", filePath: "/x/CHANGELOG.md", t: Date.now() - 2000 }]
   const a25 = auditProject({ root: root25, sessionID: "ses_t29a", sessionText: docText, tools: docTools, skillLoaded: true, phase: "final", config: { samplingRate: 0 } })
   const bBad25 = a25.checks.filter((c) => c.id.startsWith("B") && c.verdict === "BAD").map((c) => c.id)
   rec("T25a Class DOC lite path accepted (B-group clean)", bBad25.length === 0, `B-BAD=[${bBad25.join(",")}]`)
   const b11 = a25.checks.find((c) => c.id === "B11")
   rec("T25b filled Class field OK", b11 && b11.verdict === "OK", b11 ? b11.verdict + " — " + b11.evidence : "missing")
   const c18 = a25.checks.find((c) => c.id === "C18")
@@ -2197,20 +2222,37 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   rec("T27c25 read-only detector: 仅评估，不修改", ro("仅评估，不修改。") === true, String(ro("仅评估，不修改。")))
   rec("T27c26 read-only detector: audit only", ro("Do a read-only audit; do not change code.") === true, String(ro("Do a read-only audit; do not change code.")))
   rec("T27c27 read-only detector: implement the fix stays false", ro("Implement the fix and run the tests.") === false, String(ro("Implement the fix and run the tests.")))
   rec("T27c28 read-only detector: 'do not change the tests' is not read-only", ro("Fix the failing test but do not change the tests.") === false, String(ro("Fix the failing test but do not change the tests.")))
   rec("T27c29 read-only detector: 'read-only mode' feature is not a read-only task", ro("Implement read-only mode for the config API.") === false, String(ro("Implement read-only mode for the config API.")))
   rec("T27c30 read-only detector: 'no changes in behavior' is not read-only", ro("Refactor the parser; make sure there are no changes in behavior.") === false, String(ro("Refactor the parser; make sure there are no changes in behavior.")))
   rec("T27c31 read-only detector: 请勿修改任何代码 is read-only", ro("请勿修改任何代码，只输出评审意见。") === true, String(ro("请勿修改任何代码，只输出评审意见。")))
   rec("T27c32 read-only detector: review only + don't touch code is read-only", ro("This is review only; don't touch the code.") === true, String(ro("This is review only; don't touch the code.")))
   rec("T27c39 read-only detector: bare 只读任务 is read-only", ro("这是一个只读任务。") === true, String(ro("这是一个只读任务。")))
   rec("T27c40 read-only detector: bare 请勿修改 is read-only", ro("请勿修改，只输出评审意见。") === true, String(ro("请勿修改，只输出评审意见。")))
+  // W11 P1-1: quoted history / long brief / implementation override.
+  rec("T27c41 read-only detector: quoted historical read-only does not exempt an implement turn",
+    ro('上一版说“仅评估，不修改”，但现在实现 X。') === false, String(ro('上一版说“仅评估，不修改”，但现在实现 X。')))
+  rec("T27c42 read-only detector: long brief with read-only first sentence still exempts",
+    ro("仅评估，不修改。\n" + "背景说明。".repeat(900)) === true, "long-brief")
+  rec("T27c43 read-only detector: review-then-implement is not read-only",
+    ro("Review only the current implementation, then implement the requested fix.") === false, String(ro("Review only the current implementation, then implement the requested fix.")))
+  rec("T27c44 awaiting detector: bare 'Done. Continue?' is not awaiting",
+    au("Done. Continue?") === false, String(au("Done. Continue?")))
+  rec("T27c45 awaiting detector: 'Should I proceed?' is awaiting",
+    au("Should I proceed?") === true, String(au("Should I proceed?")))
+  rec("T27c46 awaiting detector: narrative question without a request cue is not awaiting",
+    au("The parser follows the nested import path?") === false, String(au("The parser follows the nested import path?")))
+  rec("T27c47 awaiting detector: 'Would you like me to continue?' is awaiting",
+    au("Would you like me to continue?") === true, String(au("Would you like me to continue?")))
+  rec("T27c48 awaiting detector: '需要我继续吗？' is awaiting",
+    au("需要我继续吗？") === true, String(au("需要我继续吗？")))
   rec("T27c33 awaiting detector: 'let me know' sign-off is not awaiting", au("Implementation complete. Let me know if you need anything else.") === false, String(au("Implementation complete. Let me know if you need anything else.")))
   rec("T27c34 awaiting detector: 'which path' narrative is not awaiting", au("The parser decides which path to follow for nested imports.") === false, String(au("The parser decides which path to follow for nested imports.")))
   rec("T27c35 awaiting detector: waiting on your decision is awaiting", au("Waiting on your decision about the schema.") === true, String(au("Waiting on your decision about the schema."))
   )
   rec("T27c36 awaiting detector: 麻烦确认 is awaiting", au("麻烦确认一下是否可以覆盖现有配置。") === true, String(au("麻烦确认一下是否可以覆盖现有配置。")))
   dExpect("T27c37 DOC euphemism is still a false stop → prompt",
     { ...base, trigger: trig, readOnlyTask: true }, "prompt")
   dExpect("T27c38 awaiting euphemism is still a false stop → prompt",
     { ...base, trigger: trig, awaitingUser: true }, "prompt")
 
@@ -2345,80 +2387,115 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     await ev("session.idle", { sessionID: sid })
     rec("T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume)",
       calls.prompts.length === 1, `prompts=${calls.prompts.length}`)
   }
 
   // ---- W10: positive predicate is scoped to CODE task-file writes and
   // honest exits (read-only / DOC / awaiting-user / split gate / pass=0). ----
   {
     const LOG_CODE = "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n"
     const LOG_DOC = "## Task: fixture\n- class: DOC — prose\n- iter 1 PASS: report read-back (fixture)\n"
+    const ASSERT_OK = "- assert-run: assert_artifacts.py: all 3 checks pass (exit 0)\n"
     const runStopCase = async (name, log, userText, asstText, opts = {}) => {
       const root = newFixture(name)
-      write(root, "tests/verification_log.md", log)
       write(root, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
-      if (opts.staleLog) {
-        const old = new Date(Date.now() - 60_000)
-        utimesSync(path.join(root, "tests", "verification_log.md"), old, old)
+      // `preUserLog` / `staleLog` model evidence written by an EARLIER turn or
+      // session; the normal path writes the task log AFTER the user message,
+      // as a real turn does (the guard reads only the post-user log slice).
+      if (opts.preUserLog || opts.staleLog) {
+        write(root, "tests/verification_log.md", log)
+        if (opts.staleLog) {
+          const old = new Date(Date.now() - 60_000)
+          utimesSync(path.join(root, "tests", "verification_log.md"), old, old)
+        }
       }
       const calls = { prompts: [] }
       const plugin = await VibeweaverAudit({
         client: {
           app: { log: async () => {} },
           session: { abort: async () => {}, prompt: async (a) => calls.prompts.push((a && a.body && a.body.parts && a.body.parts[0] && a.body.parts[0].text) || "") },
         },
         directory: root,
       })
       const sid = `ses_${name}`
       const ev = (type, properties) => plugin.event({ event: { type, properties } })
       await ev("message.part.updated", { sessionID: sid, part: { id: "sk", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
-      // The class line is honored only when the log was written THIS session
-      // (review I3); rewrite it after session creation so the fixture models
-      // a real task writing its log before stopping. `staleLog` keeps the old
-      // mtime to model a previous task's Class DOC block.
-      if (!opts.staleLog) write(root, "tests/verification_log.md", log)
-      await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
-      await ev("message.part.updated", { sessionID: sid, part: { id: "pu1", messageID: "u1", type: "text", text: userText } })
+      if (userText != null) {
+        await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
+        await ev("message.part.updated", { sessionID: sid, part: { id: "pu1", messageID: "u1", type: "text", text: userText } })
+      }
+      if (!opts.preUserLog && !opts.staleLog) write(root, "tests/verification_log.md", log)
       const asst = (id) => ({ id, role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } })
       if (opts.gateFirst) {
         await ev("message.updated", { sessionID: sid, info: asst("m0") })
         await ev("message.part.updated", { sessionID: sid, part: { id: "p0", messageID: "m0", type: "text", text: "[Verification Gate] Verifier: direct-read | Class: CODE | assert_artifacts.py: pass=3/fail=0" } })
       } else {
         await ev("message.updated", { sessionID: sid, info: asst("m0") })
       }
       const writePath = path.join(root, opts.file || "src/a.ts")
-      if (opts.pendingWrite) await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "write", state: { status: "running", input: { filePath: writePath } } } })
-      await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "write", state: { status: "completed", input: { filePath: writePath } } } })
+      if (opts.statusOnlyWrite) {
+        await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "completed" } } })
+      } else {
+        if (opts.pendingWrite) await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "write", state: { status: "running", input: { filePath: writePath } } } })
+        await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "write", state: { status: "completed", input: { filePath: writePath } } } })
+      }
       if (opts.reemitUser) await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
       await ev("message.updated", { sessionID: sid, info: asst("m1") })
+      if (opts.gateLast) await ev("message.part.updated", { sessionID: sid, part: { id: "pg", messageID: "m1", type: "text", text: "[Verification Gate] Verifier: direct-read | Class: CODE | assert_artifacts.py: pass=3/fail=0" } })
       await ev("message.part.updated", { sessionID: sid, part: { id: "p1", messageID: "m1", type: "text", text: asstText } })
       await ev("session.idle", { sessionID: sid })
       return calls
     }
-    const doc = await runStopCase("t27-w10-doc", LOG_DOC, "Only evaluate; do not modify code.", "Evaluation complete.", { file: "docs/report.md" })
+    const doc = await runStopCase("t27-w11-doc", LOG_DOC, "Only evaluate; do not modify code.", "Evaluation complete.", { file: "docs/report.md" })
     rec("T27e12 Class DOC + report write + stop → no prompt", doc.prompts.length === 0, `prompts=${doc.prompts.length}`)
-    const ro = await runStopCase("t27-w10-readonly", LOG_CODE, "仅评估，不修改。", "The audit report is ready.")
+    const ro = await runStopCase("t27-w11-readonly", LOG_CODE, "仅评估，不修改。", "The audit report is ready.")
     rec("T27e13 read-only user instruction + CODE log + write → no prompt", ro.prompts.length === 0, `prompts=${ro.prompts.length}`)
-    const wait = await runStopCase("t27-w10-wait", LOG_CODE, "Implement the fix.", "Please confirm before I proceed.")
+    const wait = await runStopCase("t27-w11-wait", LOG_CODE, "Implement the fix.", "Please confirm before I proceed.")
     rec("T27e14 period-terminated approval request → no prompt", wait.prompts.length === 0, `prompts=${wait.prompts.length}`)
-    const split = await runStopCase("t27-w10-split", LOG_CODE, "Implement the fix.", "Done.", { gateFirst: true })
-    rec("T27e15 gate marker in an earlier assistant message of the same turn → no prompt", split.prompts.length === 0, `prompts=${split.prompts.length}`)
-    const zero = await runStopCase("t27-w10-zero", LOG_CODE + "- final-run: --final — pass=0/fail=0\n", "Implement the fix.", "Done.")
+    const split = await runStopCase("t27-w11-early-gate", LOG_CODE, "Implement the fix.", "Done.", { gateFirst: true })
+    rec("T27e15 gate marker BEFORE a later task-file write does NOT whitelist the turn", split.prompts.length === 1, `prompts=${split.prompts.length}`)
+    const zero = await runStopCase("t27-w11-zero", LOG_CODE + "- final-run: --final — pass=0/fail=0\n", "Implement the fix.", "Done.")
     rec("T27e16 pass=0/fail=0 final-run is NOT completion → positive prompt", zero.prompts.length === 1, `prompts=${zero.prompts.length}`)
-    const code = await runStopCase("t27-w10-code", LOG_CODE, "Implement the fix.", "Done.")
+    const code = await runStopCase("t27-w11-code", LOG_CODE, "Implement the fix.", "Done.")
     rec("T27e17 CODE task-file write + silent Stop → positive prompt", code.prompts.length === 1 && /final-run/.test(code.prompts[0] || ""), `prompts=${code.prompts.length}`)
-    const pending = await runStopCase("t27-w10-pending", LOG_CODE, "Implement the fix.", "Done.", { pendingWrite: true })
+    const pending = await runStopCase("t27-w11-pending", LOG_CODE, "Implement the fix.", "Done.", { pendingWrite: true })
     rec("T27e18 pending→completed write is still task-write evidence", pending.prompts.length === 1, `prompts=${pending.prompts.length}`)
-    const reemit = await runStopCase("t27-w10-reemit", LOG_CODE, "Implement the fix.", "Done.", { reemitUser: true })
+    const reemit = await runStopCase("t27-w11-reemit", LOG_CODE, "Implement the fix.", "Done.", { reemitUser: true })
     rec("T27e19 re-emitted user message does not move the turn boundary", reemit.prompts.length === 1, `prompts=${reemit.prompts.length}`)
-    const stale = await runStopCase("t27-w10-stale-doc", LOG_DOC, "Implement the deferred feature.", "Done.", { staleLog: true })
+    const stale = await runStopCase("t27-w11-stale-doc", LOG_DOC, "Implement the deferred feature.", "Done.", { staleLog: true })
     rec("T27e20 previous session's Class DOC cannot exempt a new CODE task", stale.prompts.length === 1, `prompts=${stale.prompts.length}`)
+    // W11 P0-1: final-run must be bound to real assert output.
+    const forged = await runStopCase("t27-w11-forged-final", LOG_CODE + "- final-run: --final — pass=3/fail=0\n", "Implement the fix.", "Done.")
+    rec("T27e22 forged final-run without assert output → positive prompt", forged.prompts.length === 1, `prompts=${forged.prompts.length}`)
+    const trusted = await runStopCase("t27-w11-trusted-final", LOG_CODE + "- final-run: --final — pass=3/fail=0\n" + ASSERT_OK, "Implement the fix.", "Done.")
+    rec("T27e23 final-run + adjacent assert output → no prompt", trusted.prompts.length === 0, `prompts=${trusted.prompts.length}`)
+    // W11 P0-2: an old final-run in the same session does not exempt a new turn.
+    const staleFinal = await runStopCase("t27-w11-stale-final", LOG_CODE + "- final-run: --final — pass=3/fail=0\n" + ASSERT_OK, "Implement B.", "Done.", { preUserLog: true, file: "src/b.ts" })
+    rec("T27e24 stale final-run + new user + code write → positive prompt", staleFinal.prompts.length === 1, `prompts=${staleFinal.prompts.length}`)
+    // W11 P0-3/P0-5: a DOC claim is cross-checked against current-turn writes.
+    const forgedDoc = await runStopCase("t27-w11-forged-doc", LOG_DOC, "Implement the deferred feature.", "Done.", { file: "src/a.ts" })
+    rec("T27e25 forged Class DOC + current-turn code write → positive prompt", forgedDoc.prompts.length === 1, `prompts=${forgedDoc.prompts.length}`)
+    const forgeDocLiteral = await runStopCase("t27-w11-forged-doc-literal", LOG_DOC, "Implement the deferred feature.", "Done.", { file: "src/a.ts" })
+    rec("T27e28 forged `- class: DOC` line does not exempt a CODE write", forgeDocLiteral.prompts.length === 1, `prompts=${forgeDocLiteral.prompts.length}`)
+    // W11 P0-4 control: gate AFTER the last task write (final message) still whitelists.
+    const gateAfter = await runStopCase("t27-w11-gate-last", LOG_CODE, "Implement the fix.", "Done.", { gateLast: true })
+    rec("T27e26 gate marker AFTER the last task write → no prompt", gateAfter.prompts.length === 0, `prompts=${gateAfter.prompts.length}`)
+    // W11 P1-4: status-only completed write is still task evidence.
+    const statusOnly = await runStopCase("t27-w11-status-only", LOG_CODE, "Implement the fix.", "Done.", { statusOnlyWrite: true })
+    rec("T27e29 status-only completed write (no input) → positive prompt", statusOnly.prompts.length === 1, `prompts=${statusOnly.prompts.length}`)
+    // W11 P1-1/P1-2 integration controls.
+    const quotedRo = await runStopCase("t27-w11-quoted-ro", LOG_CODE, '上一版说“仅评估，不修改”，但现在实现 X。', "Done.")
+    rec("T27e30 quoted historical read-only does not exempt a current implement turn", quotedRo.prompts.length === 1, `prompts=${quotedRo.prompts.length}`)
+    const continueQ = await runStopCase("t27-w11-continue-q", LOG_CODE, "Implement the fix.", "Done. Continue?")
+    rec("T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn", continueQ.prompts.length === 1, `prompts=${continueQ.prompts.length}`)
+    const shouldQ = await runStopCase("t27-w11-should-q", LOG_CODE, "Implement the fix.", "Should I proceed?")
+    rec("T27e32 'Should I proceed?' whitelists an awaiting-user turn", shouldQ.prompts.length === 0, `prompts=${shouldQ.prompts.length}`)
   }
 
   // ---- W10: v2 has no message roles; the positive leg must still journal
   // stop-debt (debt-only mode, never a prompt). ----
   {
     const rootV2 = newFixture("t27-w10-v2")
     write(rootV2, "tests/verification_log.md", "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n")
     write(rootV2, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
     const q = []
     let waiting = null
@@ -2439,34 +2516,81 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     const prompts = []
     const ctx = {
       location: { directory: rootV2 },
       tool: { hook: async (name, fn) => { hooks[name] = fn; return { dispose: async () => {} } } },
       event: { subscribe: () => bus.subscribe() },
       session: { interrupt: async () => {}, prompt: async () => { prompts.push("prompt") } },
     }
     await auditModule.default.setup(ctx)
     bus.emit({ type: "session.skill.activated", data: { sessionID: "ses_v2stop", name: "vibeweaver" } })
     await hooks["execute.before"]({ tool: "write", sessionID: "ses_v2stop", messageID: "m1", id: "t1", input: { filePath: path.join(rootV2, "src", "a.ts") } })
-    await hooks["execute.after"]({ tool: "write", sessionID: "ses_v2stop", status: "completed", result: { output: "ok" } })
+    await hooks["execute.after"]({ tool: "write", sessionID: "ses_v2stop", status: "completed", id: "t1", result: { output: "ok" } })
     bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_v2stop", messageID: "m1", content: [{ type: "text", text: "Done." }] } })
     bus.emit({ type: "session.status", data: { sessionID: "ses_v2stop", status: { type: "idle" } } })
     await new Promise((r) => setTimeout(r, 80))
     let debt = []
     try {
       const st = JSON.parse(readFileSync(path.join(rootV2, ".vibeweaver", "audit-state.json"), "utf8"))
       debt = (st.roots && st.roots[rootV2] && st.roots[rootV2].stopDebt) || []
     } catch {
       /* no state */
     }
     rec("T27e21 v2 positive leg journals incomplete stop-debt (no prompt)", debt.some((d) => d.kind === "incomplete") && prompts.length === 0, `debt=${JSON.stringify(debt).slice(0, 120)} prompts=${prompts.length}`)
   }
 
+  // ---- W11 P1-4: a v2 write that never reaches execute.after (blocked or
+  // failed) must NOT count as task-write evidence, even though execute.before
+  // observed its input.
+  {
+    const rootV2b = newFixture("t27-w11-v2-blocked")
+    write(rootV2b, "tests/verification_log.md", "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n")
+    write(rootV2b, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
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
+      location: { directory: rootV2b },
+      tool: { hook: async (name, fn) => { hooks[name] = fn; return { dispose: async () => {} } } },
+      event: { subscribe: () => bus.subscribe() },
+      session: { interrupt: async () => {}, prompt: async () => { prompts.push("prompt") } },
+    }
+    await auditModule.default.setup(ctx)
+    bus.emit({ type: "session.skill.activated", data: { sessionID: "ses_v2block", name: "vibeweaver" } })
+    await hooks["execute.before"]({ tool: "write", sessionID: "ses_v2block", messageID: "m1", id: "t1", input: { filePath: path.join(rootV2b, "src", "a.ts") } })
+    // No execute.after: the hook fires only on status === "completed".
+    bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_v2block", messageID: "m1", content: [{ type: "text", text: "Done." }] } })
+    bus.emit({ type: "session.status", data: { sessionID: "ses_v2block", status: { type: "idle" } } })
+    await new Promise((r) => setTimeout(r, 80))
+    let debt = []
+    try {
+      const st = JSON.parse(readFileSync(path.join(rootV2b, ".vibeweaver", "audit-state.json"), "utf8"))
+      debt = (st.roots && st.roots[rootV2b] && st.roots[rootV2b].stopDebt) || []
+    } catch {
+      /* no state */
+    }
+    rec("T27e33 v2 blocked/failed write does NOT journal task-write debt", debt.length === 0, `debt=${JSON.stringify(debt).slice(0, 120)}`)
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
@@ -2569,21 +2693,21 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     const n2 = await mk("t27-cancel-button", ACTIVE_LOG)
     await drive(n2.plugin, "ses_n2", "The cancel button should rollback the form.", "上下文快耗尽了，先到这里。")
     rec("T27i2 'cancel button' non-directive → prompt fires (review F6)", n2.calls.prompts.length === 1, `prompts=${n2.calls.prompts.length}`)
     const n2b = await mk("t27-quit-server", ACTIVE_LOG)
     await drive(n2b.plugin, "ses_n2b", "quit the dev server and restart it with pm2", "上下文快耗尽了，先到这里。")
     rec("T27i2b 'quit the dev server' process instruction → prompt fires (review N3)", n2b.calls.prompts.length === 1, `prompts=${n2b.calls.prompts.length}`)
     const n3 = await mk("t27-user-quit", ACTIVE_LOG)
     await drive(n3.plugin, "ses_n3", "stop here please, we continue tomorrow.", "上下文快耗尽了，先到这里。")
     rec("T27i3 explicit 'stop here please' → whitelisted, no prompt", n3.calls.prompts.length === 0, `prompts=${n3.calls.prompts.length}`)
 
-    const c1 = await mk("t27-wave-complete", "## Task: fixture\n- iter 1 PASS: all\n- final-run: --final — pass=19/fail=0\n")
+    const c1 = await mk("t27-wave-complete", "## Task: fixture\n- iter 1 PASS: all\n- assert-run: assert_artifacts.py: all 30 checks pass (exit 0)\n- final-run: --final — pass=19/fail=0\n")
     await drive(c1.plugin, "ses_c1", "继续", "上次误判过上下文快耗尽的问题，复盘一下。")
     rec("T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3)", c1.calls.prompts.length === 0, `prompts=${c1.calls.prompts.length}`)
 
     const g1 = await mk("t27-gatemarker-scope", ACTIVE_LOG)
     {
       const ev = (type, properties) => g1.plugin.event({ event: { type, properties } })
       await ev("message.part.updated", { sessionID: "ses_g1", part: { id: "sk", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
       await ev("message.part.updated", { sessionID: "ses_g1", part: { id: "t1", type: "tool", tool: "bash", state: { status: "completed", input: { command: "ls" } } } })
       await ev("message.updated", { sessionID: "ses_g1", info: { id: "m0", role: "assistant", modelID: "m", finish: "stop", tokens: { input: 1, output: 1, cache: { read: 0 } } } })
       await ev("message.part.updated", { sessionID: "ses_g1", part: { id: "p0", messageID: "m0", type: "text", text: "[Verification Gate] … earlier wave completion …" } })
diff --git a/scripts/mutation_sweep.mjs b/scripts/mutation_sweep.mjs
index d6f54f6..8752b32 100644
--- a/scripts/mutation_sweep.mjs
+++ b/scripts/mutation_sweep.mjs
@@ -158,20 +158,21 @@ run("C18-doc-class-code-write", () => ({
 {
   const root = path.join(TMP, "lite-doc-clean")
   rmSync(root, { recursive: true, force: true })
   mkdirSync(path.join(root, "tests"), { recursive: true })
   writeFileSync(path.join(root, ".gitignore"), ".DS_Store\n__pycache__/\n.venv/\nnode_modules/\n.pnpm-store/\n.env\n")
   writeFileSync(path.join(root, "tests/verification_log.md"), [
     "## Task: changelog entry | 2026-09-28",
     "- class: DOC — CHANGELOG.md prose only",
     "- COV-9 skipped — reason: documentation-only change (no runtime to baseline-test)",
     "- iter 1 PASS: criterion #1 — entry added (evidence: read-back of CHANGELOG.md)",
+    "- assert-run: assert_artifacts.py: all 30 checks pass (exit 0)",
     "- final-run: --final — pass=19/fail=0",
   ].join("\n"))
   writeFileSync(path.join(root, "tests/acceptance.md"), "> cap=5  stall=3×\n1. Entry added in the release-notes format\n")
   const assertSrc = path.resolve(import.meta.dirname, "assert_artifacts.py")
   if (existsSync(assertSrc)) writeFileSync(path.join(root, "tests/assert_artifacts.py"), readFileSync(assertSrc, "utf8"))
   execFileSync("git", ["init", "-q"], { cwd: root })
   execFileSync("git", ["config", "user.email", "m@t"], { cwd: root })
   execFileSync("git", ["config", "user.name", "m"], { cwd: root })
   execFileSync("git", ["add", "-A"], { cwd: root })
   execFileSync("git", ["commit", "-qm", "docs: changelog entry"], { cwd: root })
diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
index 3a5fa42..2cb93a6 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -635,38 +635,54 @@ function stripQuotedSpans(s) {
     .replace(/`[^`\n]*`/g, " ")
     .replace(/"[^"\n]*"/g, " ")
     .replace(/“[^”\n]*”/g, " ")
     .replace(/「[^」\n]*」/g, " ")
 }
 
 // W10: a legitimate "I need the user" turn is not a false stop. Trailing
 // punctuation is only one shape; agents routinely end approval requests with
 // a period ("Please confirm before I proceed."). Keep the scan bounded to the
 // tail so a question earlier in a long report cannot immunize the present.
+// W11 P1-2: a trailing question is not automatically "awaiting the user".
+// "Done. Continue?" is a nudge after a claimed completion and must not
+// immunise an incomplete CODE turn; only a question addressed to the user /
+// asking for a decision counts.
 export function stopAwaitingUser(text) {
   if (!text || typeof text !== "string") return false
   const tail = text.slice(-600).trim()
   if (!tail) return false
-  if (/[?？]\s*$/.test(tail)) return true
   // Imperative/direct-request shapes only. Sign-offs ("let me know if you
   // need anything else") and narrative ("which path the parser follows")
   // must NOT immunize an incomplete CODE turn.
-  return /((please|pls)\s+(confirm|approve|authorize|choose|decide)\b|(请|麻烦|需要你|需要您)(确认|批准|指示|选择|回复)|(waiting|blocked)\s+(on|for)\s+(your|user)\s+(decision|approval|confirmation|input|response)|(need|require)\s+your\s+(approval|confirmation|input|decision)|let me know if you (want|would like) me to (continue|proceed)|should i\s+|would you like me to\s+|which (option|approach|path) (should|do you|would you))/i.test(tail)
+  if (/((please|pls)\s+(confirm|approve|authorize|choose|decide)\b|(请|麻烦|需要你|需要您)(确认|批准|指示|选择|回复)|(waiting|blocked)\s+(on|for)\s+(your|user)\s+(decision|approval|confirmation|input|response)|(need|require)\s+your\s+(approval|confirmation|input|decision)|let me know if you (want|would like) me to (continue|proceed)|should i\s+|would you like me to\s+|which (option|approach|path) (should|do you|would you))/i.test(tail)) return true
+  if (!/[?？]\s*$/.test(tail)) return false
+  // Last interrogative sentence: require a second-person addressee or a
+  // decision/request cue. A bare "Continue?" / "Done. Continue?" fails.
+  const q = tail.split(/[。.!！?？\n]/).map((s) => s.trim()).filter(Boolean).pop() || ""
+  return /(\byou\b|\byour\b|\byours\b|\byourself\b|请|您|你|需要|要不要|是否|should i|shall i|may i|can i|could i|would you|do you want|want me to|which (option|approach|path).*(should|would|do you))/i.test(q)
 }
 
-// W10: user-scoped read-only instructions are a legitimate terminal state
-// (C4 audit / Class DOC / "仅评估"). Detect the instruction in the LAST user
-// message only — a previous task's scope must not immunize a new task.
+// W11 P1-1: read-only scope is a user instruction, not any occurrence of the
+// word. Strip quoted spans first (a quoted historical "仅评估" is data), scan
+// a bounded head+tail of long briefs, and let an affirmative implementation
+// verb elsewhere in the brief override a read-only phrase.
+const READONLY_RES = /((仅|只)(做|是|需|要)?(评估|审计|评审|分析|检查)|(不要|请勿|别)(修改|改|动)(任何)?(代码|实现|源码|文件)|(请勿|不要|别)修改[，,。.!！]|不改代码|(只读|read[- ]?only)\s*(任务|task|scope|审计|评审|评估|检查|audit|review|evaluation|analysis|inspection)|\b(only|just)\s+(evaluate|review|audit|analy[sz]e|inspect)\b|\b(review|audit|evaluation|analysis)\s+only\b|do not (modify|change|edit) (any )?(code|implementation|source)|do not (modify|change|edit)[.!]?\s*$|don'?t touch (the )?code|no code changes)/i
+// Affirmative implementation intent: the verb starts a clause or follows a
+// sequencing word. Negated forms ("不修改", "do not change") never match.
+const IMPL_VERB_RE = /(?:^|[，,。.;；!?！？\n]\s*|\b(?:please|now|then|and|but|also)\s+)(?:implement|fix|add|refactor|build|create|modify|change|update|develop|port|migrate)\b|(?:^|[，,。.;；!?！？\n]\s*|(?:请|现在|然后|并且|还要|再)\s*)(?:实现|修复|新增|重构|修改|添加|开发|移植|改造|更新|编写)/i
+
 export function stopReadOnlyInstruction(text) {
   if (!text || typeof text !== "string") return false
-  const t = text.slice(-2000)
-  return /((仅|只)(做|是|需|要)?(评估|审计|评审|分析|检查)|(不要|请勿|别)(修改|改|动)(任何)?(代码|实现|源码|文件)|(请勿|不要|别)修改[，,。.!！]|不改代码|(只读|read[- ]?only)\s*(任务|task|scope|审计|评审|评估|检查|audit|review|evaluation|analysis|inspection)|\b(only|just)\s+(evaluate|review|audit|analy[sz]e|inspect)\b|\b(review|audit|evaluation|analysis)\s+only\b|do not (modify|change|edit) (any )?(code|implementation|source)|do not (modify|change|edit)[.!]?\s*$|don'?t touch (the )?code|no code changes)/i.test(t)
+  const bounded = text.length > 8192 ? text.slice(0, 4096) + "\n" + text.slice(-4096) : text
+  const t = stripQuotedSpans(bounded)
+  if (!READONLY_RES.test(t)) return false
+  return !IMPL_VERB_RE.test(t)
 }
 
 // Returns { kind: "euphemism", match } | null. Scans the tail only.
 // Meta-guard (review F2): quoted spans are stripped first; ≥2 DISTINCT
 // pattern hits = a discussion OF the pattern, not a stop; a single hit must
 // carry cessation intent or end within 120 chars of the tail's end.
 export function stopEuphemism(text) {
   if (!text || typeof text !== "string") return null
   const tail = stripQuotedSpans(text.slice(-4096))
   let hit = null
@@ -939,22 +955,29 @@ export function auditProject(opts) {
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
-    if (/-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i.test(curLogBlock)) check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` in current task block)", "OK", "found")
-    else check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` in current task block)", "BAD", "completion claimed without a `- final-run: … --final … pass=N/fail=0` log line — the completion-time assert run (group 19) never machine-executed (§A4.4.1)")
+    // W11 P0-1: the `- final-run` line alone is model-typed text. It only
+    // counts as evidence when the same task block carries the command's own
+    // output (`assert_artifacts.py: all N checks pass`) or a fresh seal.
+    const finalRunLine = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i.test(curLogBlock)
+    const assertOutput = /assert_artifacts\.py:\s*(?:all\s+\d+\s+checks\s+pass|pass=\d+\/fail=0)/i.test(curLogBlock)
+    const sealLine = /^\s*-\s*seal:/mi.test(curLogBlock)
+    if (finalRunLine && (assertOutput || sealLine)) check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/seal in current task block)", "OK", "bound to real command output")
+    else if (finalRunLine) check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/seal in current task block)", "BAD", "final-run line is unbound — no `assert_artifacts.py: all N checks pass` output or `- seal:` line in the current task block (a typed line is not execution evidence)")
+    else check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/seal in current task block)", "BAD", "completion claimed without a `- final-run: … --final … pass=N/fail=0` log line — the completion-time assert run (group 19) never machine-executed (§A4.4.1)")
   }
 
   // Group C — claim ↔ artifact cross-checks (triage)
   // gateLine extracted above (Group B) — shared with the Class field.
   const field = (re) => {
     const mm = gateLine.match(re)
     return mm ? mm[1] : null
   }
 
   const loop = field(/Loop executed:\s*(yes|no|N\/A)/i)
diff --git a/tests/acceptance.md b/tests/acceptance.md
index 8f84720..9a9bef4 100644
--- a/tests/acceptance.md
+++ b/tests/acceptance.md
@@ -1,10 +1,14 @@
 > cap=5  stall=3×
 
-# Acceptance — W10 stop-guard / loop-guard false-positive hardening (2026-10-19)
+# Acceptance — W11 stop-guard blind-spot closure (2026-10-19)
 
-1. Stop-guard positive path is scoped: a read-only / Class DOC task (including a user instruction like "仅评估，不修改") and a turn awaiting user approval (including period-terminated confirmation requests) produce NO corrective prompt; a CODE task that writes a task file after the last user message with no final-run and no gate marker STILL produces one.
-2. Stop-guard completion detection is turn-scoped and format-tolerant: a `[Verification Gate]` marker anywhere in assistant messages after the last user message whitelists the turn, and a current-block `- final-run: --final … pass=N/fail=0` with N≥1 counts as complete; `pass=0/fail=0` is NOT completion, and a split final message does not re-trigger.
-3. Loop-guard runaway ceiling counts visible text only (reasoning deltas excluded), defaults to 262144 bytes, and resets on a user turn when message ids are absent; 80KB of visible text or reasoning no longer interrupts, while a non-degenerate turn above the ceiling still does.
-4. Tool-frequency detection is opt-in: with no `loopGuardToolFrequencyMin` config, 25 consecutive varied shell calls produce no interrupt; an explicitly configured threshold still fires; identical-tool-run remains default-on and still interrupts.
-5. Existing high-confidence detectors are unchanged: stop-euphemism/truncation, noop-bash, identical-tool-run, repetition/sequence/counter walls still fire, and their budget/episode semantics remain bounded.
-6. Verification harness is green on the delivered tree: `node scripts/audit_selftest.mjs` has 0 failures, `node scripts/mutation_sweep.mjs` stays 41/0, `tests/plugin_compat_test.mjs` has no NEW failures beyond E3/G9, `python3 tests/assert_artifacts.py --existing --final` reports pass=N/fail=0, and the secret scan is clean.
+1. A forged `- final-run: --final … pass=N/fail=0` line with no corroborating `assert_artifacts.py: all N checks pass` output and no bound artifact does NOT count as completion; the silent stop prompts (or journals debt on a no-prompt host).
+2. A stale final-run from an earlier task in the same session does NOT exempt a new user turn; a new CODE-file write after the user message followed by a silent stop prompts.
+3. A stale `Class: DOC` block from an earlier turn does NOT exempt a new implementation instruction; a new CODE-file write followed by a silent stop prompts.
+4. A `[Verification Gate]` marker emitted before a later task-file write does NOT whitelist the turn; a gate marker after the last task-file write (including the final assistant message) still does.
+5. A forged `- class: DOC` line with a current-turn CODE-file write does NOT whitelist the turn; the silent stop prompts (v2 journals debt).
+6. Read-only detection strips quoted spans, scans a bounded long brief (head+tail), and is overridden by implementation verbs; a quoted historical "read-only" phrase does not exempt a current implementation task, while a long brief whose first sentence is read-only does.
+7. Awaiting-user detection requires a second-person/request cue for a trailing question: `Done. Continue?` does not whitelist; `Should I proceed?` does.
+8. The visible-text ceiling still fires under per-delta/per-part messageID churn (600KB), and the reasoning backstop still fires under the same churn (2MB).
+9. A completed write observed without tool input still counts as task-write evidence for a CODE task (status-only host); a v2 blocked/failed write does not count as a task write.
+10. The delivered tree is green: `node scripts/audit_selftest.mjs` 0 failures, `node scripts/mutation_sweep.mjs` 41/0, `tests/plugin_compat_test.mjs` no new failures beyond E3/G9, `python3 tests/assert_artifacts.py --existing --final` exit 0, and the secret scan is clean.
diff --git a/tests/paused_state.md b/tests/archive/paused_state_wave2_20261009.md
similarity index 100%
rename from tests/paused_state.md
rename to tests/archive/paused_state_wave2_20261009.md
diff --git a/tests/decisions.md b/tests/decisions.md
index 736c595..894ed6d 100644
--- a/tests/decisions.md
+++ b/tests/decisions.md
@@ -286,10 +286,13 @@ D-W9-6 | trigger: reviewer 1 Important — the plan said remove bare `pwd`, whic
 D-W9-7 | trigger: the physical gate treated the dev tree as a new project (demanded FLOW/DATABASE/BACKEND/PAGE design docs) | options: (a) pass flags only in the completion command, (b) declare the repo profile once | chosen: (b) | why: `tests/project_profile.json` records the truth (existing library/skill, no service/UI); the auto-gate and `--final` then agree | revisit-if: the repo gains a service or UI surface
 D-W9-8 | trigger: reviewer 1 Minor — value-blind exemptions can hide a credential on an exempted shape | options: (a) remove the exemptions, (b) tighten them and name the residual | chosen: (b): approval skips only the generic rule (named rules still scan), path exemption only for path-typed keys, length/len only numeric, references only call/index or rooted identifier chains | why: keeps the targeted FPs clean while closing the realistic bypasses; the remaining metadata-reason/path-value trust is documented (the gate is 防懒/防漂移, not 防恶意) | revisit-if: an eval task embeds a secret in approval metadata
 
 ## W10 stop-guard / loop-guard false-positive hardening (2026-10-19)
 
 D-W10-1 | trigger: baseline compat has 2 pre-existing failures (E3 stale-latch, G9 no-newline) | options: (a) block on them (b) quarantine by scope + proceed | chosen: b | why: both are known W9 baseline failures unrelated to this diff; the wave's own tests target new behavior and the compat fail-set is compared against baseline | revisit-if: E3/G9 change state or a new compat failure appears
 D-W10-2 | trigger: stop-guard positive predicate false positives on read-only/DOC/awaiting-user | options: (a) remove positive predicate (b) scope it to CODE task-file writes + explicit awaiting/read-only whitelists | chosen: b | why: silent-stop protection is still needed for CODE; absence of final-run alone is not proof of abandonment (COV-11 asymmetry), so add positive task evidence and honest exits | revisit-if: false positives persist in CODE tasks with task-file writes
 D-W10-3 | trigger: runaway ceiling counts reasoning and 64KB kills long legitimate turns | options: (a) raise only (b) exclude reasoning + raise to 256KB + reset on user turn | chosen: b | why: reasoning length is not visible-output runaway; 64KB is below strong-model long-form output; per-session fallback must reset at a user boundary | revisit-if: real runaway streams remain undetected at 256KB
 D-W10-4 | trigger: tool-frequency fires on legitimate bulk work | options: (a) remove detector (b) make it opt-in via config | chosen: b | why: tool-name frequency is not a loop signal (SOTA uses action-observation cycles / same-args dedup); opt-in preserves the incident tool without default false kills | revisit-if: an opt-in deployment reports a missed varied-args storm
 D-W10-5 | trigger: stop-guard corrective prompt offers no "already complete" exit | options: (a) keep accusatory text (b) add a short completion exit and soften state-check wording | chosen: b | why: a model that is actually complete otherwise must fabricate work or refuse; the prompt must name the legal completion action | revisit-if: models use the exit to skip genuinely incomplete work
+D-W11-1 | trigger: baseline compat has 2 pre-existing failures (E3 stale-latch, G9 no-newline) | options: (a) block on them (b) quarantine by scope + proceed | chosen: b | why: the fail-set is identical to the W10 baseline and unrelated to the stop-guard diff; every wave compares the compat fail-set against its own baseline | revisit-if: E3/G9 change state or a new compat failure appears
+D-W11-2 | trigger: stale wave2 PAUSED packet in tests/paused_state.md from a different task | options: (a) leave it (b) archive it under tests/archive/ (c) delete it | chosen: b | why: the user directive is the W11 handoff, not the wave2 capability-axis gate; archiving preserves the resume packet without letting an unrelated pause block this wave | revisit-if: the user resumes the wave2 capability-axis decision
+D-W11-3 | trigger: P0-1 final-run was self-reported text and could be forged | options: (a) keep text match (b) require corroborating assert output/bound artifact (c) require a signed seal for every completion | chosen: b | why: (c) would block projects that do not use evidence_seal, while (b) binds the claim to the command's own output without changing the evidence toolchain | revisit-if: forged assert output lines become an observed failure class (then bind to a signed run id)
diff --git a/tests/verification_log.md b/tests/verification_log.md
index 3faf377..db82b56 100644
--- a/tests/verification_log.md
+++ b/tests/verification_log.md
@@ -86,10 +86,23 @@
 - iter 8 PASS: criteria #1-#6 | evidence: `tests/w10/green11-selftest.log` 380/0 (1 skipped); `tests/w10/green4-sweep.log` 41/0; `tests/w10/green4-compat.log` 69/71 same E3/G9 fail-set; companion sizes 45,000 / 44,986 / 44,831
 - re-review: scoped fix-diff reviewer → ready; two new residuals fixed (bare read-only task/object-less negation; v2 whole-corpus gate fallback) — `tests/w10/review_verdicts.md`
 - working-note: distilled into `memory/fix_loopguard_false_positives_w10.md` + MEMORY.md; deleted before the final gate
 - iter 9 PASS: criteria #1-#6 | evidence: `tests/w10/green14-selftest.log` 383/0 (1 skipped); `tests/w10/green6-sweep.log` 41/0; `tests/w10/green6-compat.log` 69/71 same E3/G9 fail-set; dedicated ceiling-override test `T24l-ceiling-cfg`
 - fresh-verify: pass — fresh-context verifier re-ran all commands: 383/0, 41/0, compat 69/71 (E3/G9 pre-existing), assert 30/0, scan clean, sync clean (`tests/w10/fcv_report.md`)
 - final-run: --final — pass=30/fail=0
 - final-fresh-run: HEAD cc5a141 — selftest 383/0 (1 skipped), sweep 41/0, compat 69/71 (E3/G9 pre-existing) (`tests/w10/final5-build.log`)
 - review: pending A4.9 dual adversarial dispatch over `git diff 9bd512d..HEAD`
 - docs-drift: CHANGELOG.md + memory/fix_loopguard_false_positives_w10.md + MEMORY.md updated; no README drift (no 64KB/tool-frequency text there)
 
+
+## W11 stop-guard blind-spot closure (2026-10-19)
+
+- class: CODE — basis: logic-bearing stop-guard/loop-guard decision paths in `vibeweaver-audit.js` + pure detectors in `scripts/vibeweaver-audit-core.js` + behavior-asserting selftest (not DOC/SKILL text); Lane L (≥3 files, behavior-semantic)
+- Baseline verified GREEN — `bash script/linux/project_build.sh` at 99ec5d9: selftest 383/0 (1 skipped), mutation sweep 41/0; compat 69/71 with the same two pre-existing failures (E3 stale-latch, G9 no-newline) quarantined by scope (D-W11-1) (`tests/w11/baseline-build.log`)
+- oracle: project-tests (selftest harness + mutation sweep are the project's executable acceptance tests)
+- working-note: created `tests/working_note.md` — Lane L live state (W11 blind-spot ledger)
+- resumed: stale wave2 PAUSED packet archived to `tests/archive/paused_state_wave2_20261009.md` (unrelated task; D-W11-2)
+- test-change: `scripts/audit_selftest.mjs` — W11 spec change: added T27c41-48 (quoted/long read-only, request-cue awaiting), T27e22-33 (forged/stale final-run, stale/forged DOC, early vs late gate, status-only write, quoted read-only, Done.Continue?, v2 blocked write), T24l churn ceilings; flipped T27e15 from "early gate = no prompt" to the correct "early gate before a later write = prompt" (the old expectation encoded the P0-4 false negative); fixtures now bind final-run to assert output. No assertion weakened.
+- test-change: `scripts/mutation_sweep.mjs` — `lite-doc-clean` fixture now carries the assert-output line required by the strengthened B12 contract (fixture only; no sweep assertion removed).
+- w10-fcv-attempt-1 (retro-recorded): FAIL — `mutation_sweep 40/1` (lite-doc-clean C6) | diagnosis: the first FCV run collided with a concurrent selftest fixture and the report kept only the pass; rerun after serialization was 41/0 | rerun: pass (`tests/w10/fcv_report.md`)
+- iter 1 FAIL (RED): criteria #1-#9 | diagnosis: completion trusts a typed final-run line and any pre-user block; gate markers are not write-ordered; read-only accepts quoted history and any trailing `?`; ceiling resets on per-chunk messageIDs; v1 status-only writes and v2 execute.before writes have no success binding; `Class: DOC` is trusted without current-turn write cross-check. 16 targeted failures (`tests/w11/red-selftest.log`, 404 checks)
+- iter 2 PASS: criteria #1-#9 | evidence: `node scripts/audit_selftest.mjs` 404/0 (1 skipped) (`tests/w11/green2-selftest.log`); `node scripts/mutation_sweep.mjs` 41/0 (`tests/w11/green2-sweep.log`); compat 69/71 same E3/G9 fail-set (`tests/w11/green1-compat.log`); fresh project build 404/0 + 41/0 + 69/71 (`tests/w11/green3-build.log`)
diff --git a/tests/w10/final7-assert.log b/tests/w10/final7-assert.log
new file mode 100644
index 0000000..d7bbe1f
--- /dev/null
+++ b/tests/w10/final7-assert.log
@@ -0,0 +1,3 @@
+profile: library — service lifecycle N/A (group 5 skipped); UI N/A
+class: CODE — log: - class: CODE — basis: logic-bearing plugin/core decision paths + behavior-a
+assert_artifacts.py: all 30 checks pass (exit 0)
diff --git a/tests/w11/assert-pre.log b/tests/w11/assert-pre.log
new file mode 100644
index 0000000..014a9a9
--- /dev/null
+++ b/tests/w11/assert-pre.log
@@ -0,0 +1,5 @@
+profile: library — service lifecycle N/A (group 5 skipped); UI N/A
+class: CODE — log: - class: CODE — basis: logic-bearing stop-guard/loop-guard decision paths in
+ASSERT FAILURES (2):
+  - sealed evidence is STALE (C3 freshness) - wave code changed after evidence_seal.py ran; re-run the covering tests and re-seal (missing != success)
+  - tests/working_note.md still present at completion — distill into memory/ (A7.9) and delete it first (§A7.15 working-note lifecycle)
diff --git a/tests/w11/baseline-build.log b/tests/w11/baseline-build.log
new file mode 100644
index 0000000..06dc826
--- /dev/null
+++ b/tests/w11/baseline-build.log
@@ -0,0 +1,528 @@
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
+PASS  T11 SKILL.md stays under cap — 48999B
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792388049042,"bad":1} flagged=1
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
+PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without the skill's completion ga
+PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792388051537,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T05:34:11.537Z stop-debt: euphemism "上下文耗尽" — budget-exh
+PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+PASS  T27e13 read-only user instruction + CODE log + write → no prompt — prompts=0
+PASS  T27e14 period-terminated approval request → no prompt — prompts=0
+PASS  T27e15 gate marker in an earlier assistant message of the same turn → no prompt — prompts=0
+PASS  T27e16 pass=0/fail=0 final-run is NOT completion → positive prompt — prompts=1
+PASS  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=1
+PASS  T27e18 pending→completed write is still task-write evidence — prompts=1
+PASS  T27e19 re-emitted user message does not move the turn boundary — prompts=1
+PASS  T27e20 previous session's Class DOC cannot exempt a new CODE task — prompts=1
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792388051583,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792388051750,"bad":9}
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
+PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44986B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44831B
+PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48999B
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
+fixture checks: 383, failures: 0, skipped: 1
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
+PASS  F3-audit-v2: v2 events feed observation; idle runs audit and writes tests/gate_audit.md — report=5052B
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
diff --git a/tests/w11/green1-compat.log b/tests/w11/green1-compat.log
new file mode 100644
index 0000000..ac59198
--- /dev/null
+++ b/tests/w11/green1-compat.log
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
+PASS  F3-audit-v2: v2 events feed observation; idle runs audit and writes tests/gate_audit.md — report=5073B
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
diff --git a/tests/w11/green1-selftest.log b/tests/w11/green1-selftest.log
new file mode 100644
index 0000000..89c1df4
--- /dev/null
+++ b/tests/w11/green1-selftest.log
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
+PASS  T11 SKILL.md stays under cap — 48999B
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792388324773,"bad":1} flagged=1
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
+PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without the skill's completion ga
+PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792388327161,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T05:38:47.161Z stop-debt: euphemism "上下文耗尽" — budget-exh
+PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+PASS  T27e13 read-only user instruction + CODE log + write → no prompt — prompts=0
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
+FAIL  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=0
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792388327238,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792388327485,"bad":9}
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
+PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44986B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44831B
+PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48999B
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
+FAILED: T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=0
diff --git a/tests/w11/green1-sweep.log b/tests/w11/green1-sweep.log
new file mode 100644
index 0000000..4bca4f5
--- /dev/null
+++ b/tests/w11/green1-sweep.log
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
+FAIL  lite-doc-clean -> BAD=[B12] assert=true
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
+PASS  C18-config-logic-write -> BAD=[B12,C6,C18]
+PASS  B11-class-mismatch -> BAD=[B11,B12,C18]
+PASS  C15-bad-hard2 -> BAD=[B12,C15]
+PASS  C16-code-after-log -> BAD=[B12,C16]
+PASS  C6-commit-after -> BAD=[B12,C6]
+
+=== MUTATION SWEEP: 40 passed, 1 failed ===
diff --git a/tests/w11/green2-selftest.log b/tests/w11/green2-selftest.log
new file mode 100644
index 0000000..2c239ea
--- /dev/null
+++ b/tests/w11/green2-selftest.log
@@ -0,0 +1,422 @@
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
+PASS  T11 SKILL.md stays under cap — 48999B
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792388349276,"bad":1} flagged=1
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
+PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without the skill's completion ga
+PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792388351852,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T05:39:11.852Z stop-debt: euphemism "上下文耗尽" — budget-exh
+PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+PASS  T27e13 read-only user instruction + CODE log + write → no prompt — prompts=0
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
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792388351930,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792388352177,"bad":9}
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
+PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44986B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44831B
+PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48999B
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
+fixture checks: 404, failures: 0, skipped: 1
diff --git a/tests/w11/green2-sweep.log b/tests/w11/green2-sweep.log
new file mode 100644
index 0000000..a8c2bc6
--- /dev/null
+++ b/tests/w11/green2-sweep.log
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
+PASS  C18-doc-class-code-write -> BAD=[B12,C6,C18]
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
+PASS  C14-bad-hard1 -> BAD=[B12,C6,C14]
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
diff --git a/tests/w11/green3-build.log b/tests/w11/green3-build.log
new file mode 100644
index 0000000..c697a46
--- /dev/null
+++ b/tests/w11/green3-build.log
@@ -0,0 +1,550 @@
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
+PASS  T11 SKILL.md stays under cap — 48999B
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792388422104,"bad":1} flagged=1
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
+PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without the skill's completion ga
+PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792388424637,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T05:40:24.637Z stop-debt: euphemism "上下文耗尽" — budget-exh
+PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+PASS  T27e13 read-only user instruction + CODE log + write → no prompt — prompts=0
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
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792388424718,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792388424969,"bad":9}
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
+PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44986B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44831B
+PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48999B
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
+fixture checks: 404, failures: 0, skipped: 1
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
+PASS  F3-audit-v2: v2 events feed observation; idle runs audit and writes tests/gate_audit.md — report=5073B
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
diff --git a/tests/w11/green4-selftest.log b/tests/w11/green4-selftest.log
new file mode 100644
index 0000000..ebcbd0c
--- /dev/null
+++ b/tests/w11/green4-selftest.log
@@ -0,0 +1,422 @@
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
+PASS  T11 SKILL.md stays under cap — 48991B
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792388541512,"bad":1} flagged=1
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
+PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without the skill's completion ga
+PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792388543939,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T05:42:23.939Z stop-debt: euphemism "上下文耗尽" — budget-exh
+PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+PASS  T27e13 read-only user instruction + CODE log + write → no prompt — prompts=0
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
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792388544019,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792388544271,"bad":9}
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
+PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44999B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44831B
+PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48991B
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
+fixture checks: 404, failures: 0, skipped: 1
diff --git a/tests/w11/red-selftest.log b/tests/w11/red-selftest.log
new file mode 100644
index 0000000..f04937a
--- /dev/null
+++ b/tests/w11/red-selftest.log
@@ -0,0 +1,439 @@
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
+PASS  T11 SKILL.md stays under cap — 48999B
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792388195629,"bad":1} flagged=1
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
+FAIL  T24l 600KB visible text with per-chunk messageID churn -> ceiling fires — abort=0 logs=0
+FAIL  T24l 2MB reasoning with per-chunk messageID churn -> reasoning backstop fires — abort=0 logs=0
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
+FAIL  T27c41 read-only detector: quoted historical read-only does not exempt an implement turn — true
+FAIL  T27c42 read-only detector: long brief with read-only first sentence still exempts — long-brief
+FAIL  T27c43 read-only detector: review-then-implement is not read-only — true
+FAIL  T27c44 awaiting detector: bare 'Done. Continue?' is not awaiting — true
+PASS  T27c45 awaiting detector: 'Should I proceed?' is awaiting — true
+FAIL  T27c46 awaiting detector: narrative question without a request cue is not awaiting — true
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
+PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without the skill's completion ga
+PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792388198203,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T05:36:38.203Z stop-debt: euphemism "上下文耗尽" — budget-exh
+PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+PASS  T27e13 read-only user instruction + CODE log + write → no prompt — prompts=0
+PASS  T27e14 period-terminated approval request → no prompt — prompts=0
+FAIL  T27e15 gate marker BEFORE a later task-file write does NOT whitelist the turn — prompts=0
+PASS  T27e16 pass=0/fail=0 final-run is NOT completion → positive prompt — prompts=1
+PASS  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=1
+PASS  T27e18 pending→completed write is still task-write evidence — prompts=1
+PASS  T27e19 re-emitted user message does not move the turn boundary — prompts=1
+PASS  T27e20 previous session's Class DOC cannot exempt a new CODE task — prompts=1
+FAIL  T27e22 forged final-run without assert output → positive prompt — prompts=0
+PASS  T27e23 final-run + adjacent assert output → no prompt — prompts=0
+FAIL  T27e24 stale final-run + new user + code write → positive prompt — prompts=0
+FAIL  T27e25 forged Class DOC + current-turn code write → positive prompt — prompts=0
+FAIL  T27e28 forged `- class: DOC` line does not exempt a CODE write — prompts=0
+PASS  T27e26 gate marker AFTER the last task write → no prompt — prompts=0
+FAIL  T27e29 status-only completed write (no input) → positive prompt — prompts=0
+FAIL  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=0
+FAIL  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=0
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792388198261,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+FAIL  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[{"ts":1792388198343,"sessionID":"ses_v2block","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792388198511,"bad":9}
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
+PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44986B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44831B
+PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48999B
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
+fixture checks: 404, failures: 16, skipped: 1
+FAILED: T24l 600KB visible text with per-chunk messageID churn -> ceiling fires — abort=0 logs=0
+FAILED: T24l 2MB reasoning with per-chunk messageID churn -> reasoning backstop fires — abort=0 logs=0
+FAILED: T27c41 read-only detector: quoted historical read-only does not exempt an implement turn — true
+FAILED: T27c42 read-only detector: long brief with read-only first sentence still exempts — long-brief
+FAILED: T27c43 read-only detector: review-then-implement is not read-only — true
+FAILED: T27c44 awaiting detector: bare 'Done. Continue?' is not awaiting — true
+FAILED: T27c46 awaiting detector: narrative question without a request cue is not awaiting — true
+FAILED: T27e15 gate marker BEFORE a later task-file write does NOT whitelist the turn — prompts=0
+FAILED: T27e22 forged final-run without assert output → positive prompt — prompts=0
+FAILED: T27e24 stale final-run + new user + code write → positive prompt — prompts=0
+FAILED: T27e25 forged Class DOC + current-turn code write → positive prompt — prompts=0
+FAILED: T27e28 forged `- class: DOC` line does not exempt a CODE write — prompts=0
+FAILED: T27e29 status-only completed write (no input) → positive prompt — prompts=0
+FAILED: T27e30 quoted historical read-only does not exempt a current implement turn — prompts=0
+FAILED: T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=0
+FAILED: T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[{"ts":1792388198343,"sessionID":"ses_v2block","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index ac24d11..d33eca0 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -511,20 +511,23 @@ function loopRecoveryText(finding) {
 //    text (self-prompt-injection / self-lock — review D2);
 //  - loop detection must never see user quotes or code-fence contents
 //    (legitimate repetition — review D1's false-positive class).
 // Plugin-injected messages are identified by their first-line tag
 // ([loop-guard] / [stop-guard]) — same strip the stop-guard whitelist uses.
 const PLUGIN_PROMPT_RE = /^\[(?:stop-guard|loop-guard)\]/
 // W10: path-shape test usable without a project root (observation hot path).
 // Protocol/report paths are evidence, not "the model stopped mid-code".
 const EVIDENCE_PATH_RE = /(^|\/)(tests|docs|memory|\.vibeweaver)\//i
 const EVIDENCE_FILE_RE = /(^|\/)(acceptance\.md|verification_log\.md|working_note\.md|gate_audit\.md|paused_state\.md|decisions\.md)$/i
+// W11: prose/asset writes are legitimate under a Class DOC claim; anything
+// else (code/config/binary data) is cross-checked as a code write.
+const PROSE_WRITE_RE = /\.(md|txt|rst|log|png|webm|wav|mp4|mp3|docx|doc|xlsx|xls|pptx|ppt|pdf|odt|ods|odp|rtf|odg|epub|mht|docm|xlsm|pptm)$/i
 function looksEvidencePath(filePath) {
   if (typeof filePath !== "string" || !filePath) return true
   const p = filePath.split(path.sep).join("/")
   return EVIDENCE_PATH_RE.test(p) || EVIDENCE_FILE_RE.test(p)
 }
 
 function isPluginInjected(text) {
   return typeof text === "string" && PLUGIN_PROMPT_RE.test(text)
 }
 
@@ -628,20 +631,27 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
   }
 
   const touchSession = (sessionID) => {
     if (!state.sessions[sessionID]) state.sessions[sessionID] = { text: "", textParts: {}, tools: [], skillLoaded: false }
     const s = state.sessions[sessionID]
     if (!s.roles) s.roles = {} // messageID → role (stop-guard, bounded)
     if (!s.partMsg) s.partMsg = {} // text-partID → messageID (stop-guard, bounded)
     if (!s.msgAt) s.msgAt = {} // messageID → first observation time (W10 turn scope, bounded)
     if (!s.msgSeqAt) s.msgSeqAt = {} // messageID → monotonic observation order (same-ms safe)
     if (!Number.isFinite(s.msgSeq)) s.msgSeq = 0
+    if (!s.partSeqAt) s.partSeqAt = {} // text-partID → monotonic observation order (W11 gate ordering)
+    if (!Number.isFinite(s.partSeq)) s.partSeq = 0
+    if (!s.msgChurnAt) s.msgChurnAt = [] // messageID change times (W11 churn guard)
+    if (!Number.isFinite(s.userLogLen)) s.userLogLen = null // verification_log length at the user turn
+    if (!Array.isArray(s.turnWritePaths)) s.turnWritePaths = [] // current-turn writes (W11 class cross-check)
+    if (!Number.isFinite(s.lastTaskWritePartSeq)) s.lastTaskWritePartSeq = NaN
+    if (s.lastTaskWriteUnknown === undefined) s.lastTaskWriteUnknown = false
     if (s.lastUserMid === undefined) s.lastUserMid = null
     if (s.usage === undefined) s.usage = null // last assistant message telemetry
     if (!Number.isFinite(s.createdTs)) s.createdTs = Date.now() // session-scope anchor for stop-guard whitelists (F5)
     return s
   }
 
   const capText = (s) =>
     s.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL ? s.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + s.slice(-TEXT_CAP_TAIL) : s
 
   const skillLoaded = (sess) => sess.skillLoaded || sess.tools.some((t) => t.tool === "skill" && typeof t.name === "string" && t.name.startsWith("vibeweaver"))
@@ -1117,36 +1127,76 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
 
   // W10 helpers: turn-scoped assistant text, task-class read, and an
   // evidence-path filter so writing acceptance/log/report files cannot
   // masquerade as "the model stopped mid-code".
   const isEvidencePath = (root, filePath) => {
     if (typeof filePath !== "string" || !filePath) return true
     const rel = path.relative(root, path.resolve(root, filePath)).split(path.sep).join("/")
     if (rel.startsWith("..")) return true
     return looksEvidencePath(rel)
   }
-  const assistantTextSince = (sess, since) => {
-    if (!sess || !sess.partMsg) return ""
+  const gateInfoSince = (sess, sinceAt, sinceMid) => {
+    let seq = 0
+    if (!sess || !sess.partMsg) return { seq }
     // v2 has no message-level roles. Scan only the last message (aTail in
     // the caller); scanning the whole corpus could let an old task's gate
     // line suppress a later v2 debt entry. v2 is debt-only either way.
-    if (!sess.roles || !Object.keys(sess.roles).length) return ""
-    if (!Number.isFinite(since)) return ""
-    const parts = []
+    if (!sess.roles || !Object.keys(sess.roles).length) return { seq }
+    const userSeq = sinceMid && sess.msgSeqAt ? sess.msgSeqAt[sinceMid] : NaN
     for (const pid of Object.keys(sess.partMsg)) {
       const mid = sess.partMsg[pid]
       if (!mid || (sess.roles && sess.roles[mid] !== "assistant")) continue
       const at = sess.msgAt && sess.msgAt[mid]
-      if (!Number.isFinite(at) || at < since) continue
-      if (typeof sess.textParts[pid] === "string") parts.push(sess.textParts[pid])
+      const mseq = sess.msgSeqAt && sess.msgSeqAt[mid]
+      const after = Number.isFinite(userSeq) && Number.isFinite(mseq)
+        ? mseq >= userSeq
+        : Number.isFinite(at) && at >= sinceAt
+      if (!after) continue
+      const txt = typeof sess.textParts[pid] === "string" ? sess.textParts[pid] : ""
+      if (!txt || !txt.includes(GATE_MARKER)) continue
+      const ps = sess.partSeqAt && sess.partSeqAt[pid]
+      const order = Number.isFinite(ps) ? ps : Number.isFinite(mseq) ? mseq : 0
+      if (order > seq) seq = order
     }
-    return parts.join("\n")
+    return { seq }
+  }
+  // W11 P0-1: absence of a final-run line is not completion; a PRESENT line
+  // is only completion when bound to a real assertion artifact. A model can
+  // type the line, so it must be corroborated by the command's own output
+  // (`assert_artifacts.py: all N checks pass`), a fresh bound `log=<path>`,
+  // or a fresh evidence seal.
+  const finalRunTrusted = (root, block, sessionStart) => {
+    if (!block || typeof block !== "string") return false
+    const lines = block.split("\n")
+    const idx = lines.findIndex((l) => /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i.test(l))
+    if (idx < 0) return false
+    const near = lines.slice(Math.max(0, idx - 8), idx + 9).join("\n")
+    if (/assert_artifacts\.py:\s*(?:all\s+\d+\s+checks\s+pass|pass=\d+\/fail=0)/i.test(near)) return true
+    const bound = lines[idx].match(/\b(?:log|artifact)\s*[=:]\s*`?([^`\s]+)`?/i)
+    if (bound) {
+      try {
+        const p = path.resolve(root, bound[1])
+        const st = statSync(p, { throwIfNoEntry: false })
+        if (st && st.size > 0 && Math.floor(st.mtimeMs) >= (sessionStart || 0)) return true
+      } catch {
+        /* unreadable bound artifact is untrusted */
+      }
+    }
+    if (/^\s*-\s*seal:/mi.test(block)) {
+      try {
+        const st = statSync(path.join(root, "tests", "evidence_manifest.json"), { throwIfNoEntry: false })
+        if (st && Math.floor(st.mtimeMs) >= (sessionStart || 0)) return true
+      } catch {
+        /* no seal */
+      }
+    }
+    return false
   }
   const taskClassOf = (block) => {
     const m = String(block || "").match(/^\s*-\s*class:\s*(DOC|CONFIG|CODE)\b/im)
     return m ? m[1].toUpperCase() : ""
   }
 
   const journalStopDebt = (root, sessionID, trigger, why) => {
     try {
       if (!state.roots[root]) state.roots[root] = {}
       const entry = state.roots[root]
@@ -1203,63 +1253,64 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
-      const curBlock = typeof core.currentLogBlock === "function" ? core.currentLogBlock(safeRead(logPath)) : ""
-      const waveComplete = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i.test(curBlock)
-      // A class line from a PREVIOUS session's block must not exempt a new
-      // CODE task (review I3). Honor Class DOC only when the log was written
-      // during this session.
-      let logFresh = false
-      try {
-        const ms = Math.floor(statSync(logPath, { throwIfNoEntry: false })?.mtimeMs ?? 0)
-        logFresh = sessionStart > 0 && ms >= sessionStart
-      } catch {
-        /* absent */
-      }
+      const logText = safeRead(logPath)
+      const userLogLen = Number.isFinite(sess.userLogLen) ? sess.userLogLen : 0
+      const turnLog = logText.length >= userLogLen ? logText.slice(userLogLen) : logText
+      const curBlock = typeof core.currentLogBlock === "function" ? core.currentLogBlock(turnLog) : ""
+      // W11 P0-1/P0-2: only evidence appended AFTER this user message counts,
+      // and a final-run line must be corroborated by real assert output.
+      const waveComplete = finalRunTrusted(root, curBlock, sessionStart)
       const taskActive = existsSync(path.join(root, "tests", "acceptance.md")) && sess.tools.length > 0 && !waveComplete
       // W10 scoping: absence of final-run is not proof of abandonment.
       // - Class DOC / a user-scoped read-only instruction is a legitimate
       //   terminal state (C4 audit, evaluation-only, prose).
       // - Awaiting user approval (period-terminated requests included) is a
       //   legitimate pause; the old trailing-? check missed most of them.
-      // - The gate marker is turn-scoped: assistant messages AFTER the last
-      //   user message, so a split final answer still counts while an old
-      //   task's gate line cannot immunize a new task.
+      // - The gate marker is turn-scoped AND write-ordered (W11 P0-4).
       const cls = taskClassOf(curBlock)
-      const readOnlyTask = (cls === "DOC" && logFresh) || (typeof core.stopReadOnlyInstruction === "function" && core.stopReadOnlyInstruction(uText))
+      // W11 P0-5: a DOC claim is cross-checked against the writes actually
+      // observed in this user turn. Unknown paths are conservative (code).
+      const codeWriteThisTurn = Array.isArray(sess.turnWritePaths) && sess.turnWritePaths.some((w) =>
+        !w || w.unknown || (!looksEvidencePath(w.path) && !PROSE_WRITE_RE.test(w.path)))
+      const forgedClass = cls === "DOC" && codeWriteThisTurn
+      const readOnlyTask = (cls === "DOC" && !forgedClass) || (typeof core.stopReadOnlyInstruction === "function" && core.stopReadOnlyInstruction(uText))
       const awaitingUser = typeof core.stopAwaitingUser === "function" ? core.stopAwaitingUser(aTail) : /[?？]\s*$/.test(aTail.trim())
-      const tailQuestion = /[?？]\s*$/.test(aTail.trim())
-      const turnText = aTail + "\n" + assistantTextSince(sess, sess.lastUserAt)
-      const gateMarker = /\[Verification Gate\]/.test(turnText)
+      // W11 P1-2: the legacy `tailQuestion` whitelist is now the refined
+      // awaiting detector — a bare trailing `?` is not a decision request.
+      const tailQuestion = awaitingUser
+      const gateInfo = gateInfoSince(sess, sess.lastUserAt, sess.lastUserMid)
       // Positive task evidence: a write/edit to a NON-evidence path after the
       // last user message. Writing acceptance.md/log/report only is not
       // "stopped mid-code".
       const writeSeq = sess.msgSeqAt && sess.lastTaskWriteMsgID ? sess.msgSeqAt[sess.lastTaskWriteMsgID] : NaN
       const userSeq = sess.msgSeqAt && sess.lastUserMid ? sess.msgSeqAt[sess.lastUserMid] : NaN
       const writeMsgAt = sess.msgAt && sess.lastTaskWriteMsgID ? sess.msgAt[sess.lastTaskWriteMsgID] : NaN
       const userMsgAt = sess.msgAt && sess.lastUserMid ? sess.msgAt[sess.lastUserMid] : NaN
       const writeAfterUser = Number.isFinite(writeSeq) && Number.isFinite(userSeq)
         ? writeSeq > userSeq
         : Number.isFinite(writeMsgAt) && Number.isFinite(userMsgAt)
           ? writeMsgAt >= userMsgAt
           : Number.isFinite(sess.lastUserAt)
           ? sess.lastTaskWriteAt >= sess.lastUserAt
           : sess.lastTaskWriteAt >= (sess.createdTs || 0)
       const wroteTaskAfterUser = Number.isFinite(sess.lastTaskWriteAt) && writeAfterUser
-        && !looksEvidencePath(sess.lastTaskWritePath)
+        && (sess.lastTaskWriteUnknown || !looksEvidencePath(sess.lastTaskWritePath))
+      const gateMarker = gateInfo.seq > 0 && (!wroteTaskAfterUser
+        || (Number.isFinite(sess.lastTaskWritePartSeq) && gateInfo.seq >= sess.lastTaskWritePartSeq))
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
@@ -1328,20 +1379,33 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
+          sess.msgChurnAt = []
+          // W11: evidence written BEFORE this user message belongs to an
+          // earlier task. Completion/class checks read only the log slice
+          // appended after this point.
+          sess.turnWritePaths = []
+          sess.lastTaskWriteUnknown = false
+          sess.lastTaskWritePartSeq = NaN
+          try {
+            const uRoot = findProjectRoot([directory])
+            sess.userLogLen = uRoot ? safeRead(path.join(uRoot, "tests", "verification_log.md")).length : 0
+          } catch {
+            sess.userLogLen = 0
+          }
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
@@ -1350,33 +1414,75 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
           cacheRead: t && Number.isFinite(cache.read) ? cache.read : prev.cacheRead || 0,
           finish: typeof info.finish === "string" && info.finish ? info.finish : prev.finish || "",
           modelID: typeof info.modelID === "string" && info.modelID ? info.modelID : prev.modelID || "",
           t: Date.now(),
         }
       }
     }
   }
 
   // ---- v1 observation: message.part.updated parts ----
-  // Episode clock + per-turn output volume: any messageID change starts a
-  // new turn (turnChars resets — the ceiling counts ONE turn's output).
+  // Episode clock + per-turn output volume: a USER boundary starts a new turn.
+  // W11: messageID changes normally also start a new assistant response, but a
+  // host that mints a new id per delta/part must not reset the ceiling on every
+  // chunk. >=4 id changes inside 5s is treated as churn: counters keep
+  // accumulating across the churn.
+  const nextPartSeq = (sess) => {
+    sess.partSeq = (Number.isFinite(sess.partSeq) ? sess.partSeq : 0) + 1
+    return sess.partSeq
+  }
+  const stampPart = (sess, pid) => {
+    if (typeof pid !== "string" || !pid) return
+    if (!sess.partSeqAt) sess.partSeqAt = {}
+    sess.partSeqAt[pid] = nextPartSeq(sess)
+    const ids = Object.keys(sess.partSeqAt)
+    if (ids.length > 400) delete sess.partSeqAt[ids[0]]
+  }
   const noteMsg = (sess, messageID) => {
     if (typeof messageID !== "string" || !messageID) return
     if (sess.lastMsgID !== messageID) {
-      sess.turnChars = 0
-      sess.turnCeilingAt = 0
-      sess.reasoningChars = 0
-      sess.reasoningCeilingAt = 0
+      const now = Date.now()
+      if (!Array.isArray(sess.msgChurnAt)) sess.msgChurnAt = []
+      sess.msgChurnAt.push(now)
+      while (sess.msgChurnAt.length && now - sess.msgChurnAt[0] > 5000) sess.msgChurnAt.shift()
+      const churn = sess.msgChurnAt.length >= 4
+      if (!churn) {
+        sess.turnChars = 0
+        sess.turnCeilingAt = 0
+        sess.reasoningChars = 0
+        sess.reasoningCeilingAt = 0
+      }
     }
     sess.lastMsgID = messageID
   }
 
+  const markTurnWrite = (sess, filePath, unknown) => {
+    if (!Array.isArray(sess.turnWritePaths)) sess.turnWritePaths = []
+    sess.turnWritePaths.push({ path: typeof filePath === "string" ? filePath : "", unknown: !!unknown, at: Date.now() })
+    if (sess.turnWritePaths.length > 50) sess.turnWritePaths = sess.turnWritePaths.slice(-50)
+  }
+  // W11 P1-4: write evidence is recorded ONCE per call, and only for a
+  // completed write. A missing filePath is unknown (not evidence) — the
+  // positive path decides by class instead of silently losing the write.
+  const recordWriteEvidence = (sess, filePath, messageID) => {
+    const fp = typeof filePath === "string" ? filePath : ""
+    const unknown = !fp
+    markTurnWrite(sess, fp, unknown)
+    sess.lastWriteAt = Date.now()
+    if (!unknown && looksEvidencePath(fp)) return
+    sess.lastTaskWriteAt = Date.now()
+    sess.lastTaskWritePath = fp
+    sess.lastTaskWriteMsgID = messageID || null
+    sess.lastTaskWriteUnknown = unknown
+    sess.lastTaskWritePartSeq = nextPartSeq(sess)
+  }
+
   const observePart = (sessionID, part) => {
     if (!part || typeof part !== "object") return
     const sess = touchSession(sessionID)
     const ptext =
       typeof part.text === "string" && part.text ? part.text : part.type === "reasoning" && typeof part.content === "string" ? part.content : ""
     if ((part.type === "text" || part.type === "reasoning") && ptext) {
       // Robust against three streaming shapes: cumulative full-text updates,
       // delta chunks, and duplicate re-emissions. Inclusion heuristics:
       //   newText inside buffer  -> duplicate, skip
       //   buffer inside newText  -> cumulative update, replace
@@ -1434,20 +1540,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
+      stampPart(sess, pid)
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
@@ -1458,44 +1565,36 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
-            // positive stop-guard on real hosts.
-            if (st.status === "completed" && (part.tool === "write" || part.tool === "edit")) {
-              sess.lastWriteAt = Date.now()
+            // positive stop-guard on real hosts. Record the write ONCE.
+            if (st.status === "completed" && (part.tool === "write" || part.tool === "edit") && !prev.writeRecorded) {
               const fp = (st.input && typeof st.input.filePath === "string" ? st.input.filePath : prev.filePath) || ""
-              if (fp && !looksEvidencePath(fp)) {
-                sess.lastTaskWriteAt = Date.now()
-                sess.lastTaskWritePath = fp
-                sess.lastTaskWriteMsgID = part.messageID || null
-              }
+              recordWriteEvidence(sess, fp, part.messageID || null)
+              prev.writeRecorded = true
             }
             return
           }
         }
       }
       // Successful, first observation only: a v1 re-observation or a failed
       // write must not clear the abort fence / turn scope.
       if ((part.tool === "write" || part.tool === "edit") && st.status === "completed") {
-        sess.lastWriteAt = Date.now()
         const fp = st.input && typeof st.input.filePath === "string" ? st.input.filePath : ""
-        if (fp && !looksEvidencePath(fp)) {
-          sess.lastTaskWriteAt = Date.now()
-          sess.lastTaskWritePath = fp
-          sess.lastTaskWriteMsgID = part.messageID || null
-        }
+        recordWriteEvidence(sess, fp, part.messageID || null)
+        t.writeRecorded = true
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
@@ -1536,20 +1635,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     }
   }
 
   // ---- v2 observation: tool hooks + session.* events ----
   const observeToolStart = (sessionID, tool, input, messageID, callID) => {
     if (typeof sessionID !== "string" || !sessionID || typeof tool !== "string" || !tool) return
     const sess = touchSession(sessionID)
     noteMsg(sess, messageID)
     const t = { tool, t: Date.now() }
     if (typeof callID === "string" && callID) t.pid = callID
+    if (typeof messageID === "string" && messageID) t.mid = messageID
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
@@ -1572,33 +1672,47 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
-    if ((tool === "write" || tool === "edit") && inp && typeof inp.filePath === "string" && !looksEvidencePath(inp.filePath)) {
-      sess.lastTaskWriteAt = Date.now()
-      sess.lastTaskWritePath = inp.filePath
-      sess.lastTaskWriteMsgID = messageID || null
-    }
     if (tool === "skill" && inp && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
     maybeToolLoopCheck(sessionID)
   }
 
-  const observeToolEnd = (sessionID, tool, result) => {
+  const observeToolEnd = (sessionID, tool, result, callID) => {
     if (typeof sessionID !== "string" || !sessionID || typeof tool !== "string" || !tool) return
+    const sess = touchSession(sessionID)
+    // W11 P1-4: v2 write evidence is recorded only after a successful
+    // execute.after. A blocked/failed write never produces this event (the
+    // hook filters status !== "completed"), so it cannot pollute the debt.
     if (tool === "write" || tool === "edit") {
-      touchSession(sessionID).lastWriteAt = Date.now()
+      let idx = -1
+      if (typeof callID === "string" && callID) {
+        for (let i = sess.tools.length - 1; i >= 0; i--) {
+          if (sess.tools[i] && sess.tools[i].pid === callID) { idx = i; break }
+        }
+      }
+      if (idx < 0) {
+        for (let i = sess.tools.length - 1; i >= 0; i--) {
+          if (sess.tools[i] && sess.tools[i].tool === tool && !sess.tools[i].writeRecorded) { idx = i; break }
+        }
+      }
+      if (idx >= 0 && !sess.tools[idx].writeRecorded) {
+        const entry = sess.tools[idx]
+        recordWriteEvidence(sess, entry.filePath || "", entry.mid || null)
+        entry.writeRecorded = true
+      }
     }
     // Tool.Result = { output?, content?: string | Content[], metadata? } —
     // content is the model-visible channel; output is the structured value.
     const content = result && typeof result === "object" ? result.content : result
     let text = ""
     if (typeof content === "string") text = content
     else if (Array.isArray(content)) {
       // bounded gather: only enough blocks to fill the OUT_CAP summary —
       // joining an unbounded block array materializes the whole result
       const parts = []
@@ -1606,21 +1720,20 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       for (const c of content) {
         if (!c || c.type !== "text" || typeof c.text !== "string" || !c.text) continue
         parts.push(c.text)
         got += c.text.length
         if (got >= OUT_CAP * 2) break
       }
       text = parts.join("\n")
     }
     if (!text && result && typeof result === "object" && typeof result.output === "string") text = result.output
     if (!text) return
-    const sess = touchSession(sessionID)
     for (let i = sess.tools.length - 1; i >= 0; i--) {
       if (sess.tools[i].tool === tool && !sess.tools[i].output) {
         sess.tools[i].output = text.slice(0, OUT_CAP)
         break
       }
     }
   }
 
   const observeTextDelta = (sessionID, messageID, delta, channel) => {
     if (typeof sessionID !== "string" || !sessionID || typeof delta !== "string" || !delta) return
@@ -1632,20 +1745,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
+    stampPart(sess, pid)
     maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", delta.length)
   }
 
   const ingestFull = (sess, sessionID, messageID, items, reasoning) => {
     const joined = items
       .filter((c) => c && (typeof c.text === "string" || typeof c.content === "string"))
       .map((c) => (typeof c.text === "string" && c.text ? c.text : c.content))
       .join("\n")
     if (!joined) return
     noteMsg(sess, messageID)
@@ -1670,20 +1784,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
+    stampPart(sess, pid)
     maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", added)
   }
 
   const observeFullContent = (sessionID, messageID, content) => {
     if (typeof sessionID !== "string" || !sessionID || !Array.isArray(content)) return
     const sess = touchSession(sessionID)
     ingestFull(sess, sessionID, messageID, content.filter((c) => c && c.type === "text"), false)
     ingestFull(sess, sessionID, messageID, content.filter((c) => c && c.type === "reasoning"), true)
   }
 
@@ -1905,21 +2020,21 @@ async function setup(ctx) {
         })
         if (msg) throw new Error(msg)
       }
       m.observeToolStart(event.sessionID, event.tool, rawInput, typeof event.messageID === "string" ? event.messageID : "", typeof event.id === "string" ? event.id : undefined)
     })
   )
   // Bash output capture (v1 got it from tool-part state.output).
   registrations.push(
     await ctx.tool.hook("execute.after", async (event) => {
       if (!event || event.status !== "completed") return
-      m.observeToolEnd(event.sessionID, event.tool, event.result)
+      m.observeToolEnd(event.sessionID, event.tool, event.result, typeof event.id === "string" ? event.id : undefined)
     })
   )
 
   const controller = new AbortController()
   void (async () => {
     try {
       for await (const event of ctx.event.subscribe({ signal: controller.signal })) {
         try {
           if (!event || typeof event.type !== "string") continue
           const data = event.data && typeof event.data === "object" ? event.data : {}
