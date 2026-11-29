# W12 review package — 092eb1f..8fe6415

## git log
8fe6415 docs(w12): mark W11/W12 fix topics verified
dd53510 chore(w12): final fresh run on delivered HEAD
56c57bc chore(w12): FCV pass on delivered tree
8042fd3 fix(w12): close W11 leftovers — visible pause/Class-E, warn-only frequency, verified seal, classifier edges

## git diff --stat
 CHANGELOG.md                           |  21 +
 COMPLETION_GATE.md                     |   2 +-
 SKILL.md                               |   2 +-
 VERIFICATION_UPGRADES.md               |   4 +-
 docs/PLAN.md                           |  44 +++
 memory/MEMORY.md                       |   3 +-
 memory/fix_loopguard_blindspots_w11.md |  12 +-
 memory/fix_w12_leftover_closure.md     |  43 +++
 scripts/audit_selftest.mjs             |  72 +++-
 scripts/mutation_sweep.mjs             |  41 ++
 scripts/vibeweaver-audit-core.js       |  78 ++++
 tests/acceptance.md                    |  21 +-
 tests/decisions.md                     |   5 +
 tests/evidence_manifest.json           |   2 +-
 tests/fcv_brief.md                     |  26 +-
 tests/verification_log.md              |  19 +
 tests/w12/baseline-build.log           | 667 ++++++++++++++++++++++++++++++++
 tests/w12/fcv_report.md                | 249 ++++++++++++
 tests/w12/final-assert.log             |   3 +
 tests/w12/final-assert2.log            |   3 +
 tests/w12/final-build.log              | 687 +++++++++++++++++++++++++++++++++
 tests/w12/final-fresh-assert.log       |   3 +
 tests/w12/final-fresh-build.log        | 687 +++++++++++++++++++++++++++++++++
 tests/w12/green1-compat.log            |  85 ++++
 tests/w12/green1-selftest.log          |  17 +
 tests/w12/green1-sweep.log             |  46 +++
 tests/w12/green2-selftest.log          | 558 ++++++++++++++++++++++++++
 tests/w12/green2-sweep.log             |  46 +++
 tests/w12/green3-selftest.log          | 556 ++++++++++++++++++++++++++
 tests/w12/green4-selftest.log          | 556 ++++++++++++++++++++++++++
 tests/w12/red-selftest.log             | 325 ++++++++++++++++
 tests/w12/scan-all.log                 |   1 +
 tests/w12/scan-diff.log                |   1 +
 tests/w12/seal-check.log               |   1 +
 tests/w12/seal.log                     |   1 +
 vibeweaver-audit.js                    |  35 +-
 36 files changed, 4882 insertions(+), 40 deletions(-)

## acceptance
> cap=5  stall=3×

# Acceptance — W12 leftover closure (2026-10-19)

1. A hidden `tests/paused_state.md` without a user-visible `[PAUSED]` declaration in the last assistant message does NOT whitelist a silent stop; a schema-valid packet + visible `[PAUSED]` declaration does.
2. A `Class-E` record without an explicit user approval cue in the last user message does NOT whitelist a stop; an approved record + user approval + assistant Class-E declaration does.
3. Tool-frequency has a default high-threshold warn-only layer: ≥120 varied same-tool calls produce one advisory log entry with no abort and no prompt; the opt-in abort threshold still works.
4. A `- seal:` line is completion evidence only when `tests/evidence_manifest.json` hashes and code fingerprint verify against the tree; tampering invalidates it; seal-only completion works.
5. Classifier edges are closed: `output/app.html`, `src/report.json`, `Makefile`, `Dockerfile`, `src/config.json`, `db/migrate.sql` count as code under a DOC/read-only claim; `output/report.html`, `data.json`, `table.json` remain reports.
6. W11/W12 predicates are pinned by mutation_sweep cases (DOC + output HTML / src report JSON / Makefile → C18 BAD) in addition to the selftest.
7. The repo payload is synced, committed, and pushed (or the push failure is reported with its exact error); repo CHANGELOG has W11/W12 entries.
8. Full harness green: selftest 0 failures, mutation sweep 0 failures, compat only E3/G9, `assert_artifacts.py --existing --final` exit 0, secret scan clean, seal VERIFIED, four copies byte-identical, FCV pass.
9. Irreducible trust boundaries are recorded as ADRs, not left as unnamed gaps: typed assert text without a trusted host, v2 debt-only, and role-less v1 mid-task idle.

## diff -U10
diff --git a/CHANGELOG.md b/CHANGELOG.md
index 3dd256f..b186b3c 100644
--- a/CHANGELOG.md
+++ b/CHANGELOG.md
@@ -1,18 +1,39 @@
 # vibeweaver 变更记录
 
 本文件保存 vibeweaver 的完整修改历史，按日期倒序。README 只保留当前能力说明，历史条目的表述保持原样，不做改写。
 
 2026-08-19 渐进式披露重构前的原版（79.5KB 单文件）备份于 `/tmp/vibeweaver-backup-20260819/`。
 
 ---
 
+## 2026-10-19 修改：W12 遗留项清空（P2-4 / P2-6 / seal / repo）
+
+### 来源
+
+W11 交付后列出的 8 项遗留：paused_state/Class-E 可伪造、tool-frequency 默认覆盖损失、seal-only 不支持、typed assert 残余、v2 debt-only、role-less v1 mid-task idle、分类器/shell 边界、mutation sweep 无 W11 变体，以及 repo 未发布。
+
+### 修改
+
+- **P2-6 paused/Class-E 可见化**：`tests/paused_state.md` 必须满足 §3.4 字段（gate/question/options≥2/default-if-continue/state）**且最后一条 assistant 消息含 `[PAUSED]`** 才 whitelist；`Class-E` 必须同时有 “approved by user” 记录、最后 user 消息的批准线索、assistant 的 Class-E 声明。隐藏文件不再能自我豁免。
+- **P2-4 高频工具 warn-only 层**：默认 ≥120 次变参同工具调用写一条 advisory 日志（每 session 一次），不 abort、不 prompt；`loopGuardToolFrequencyMin` 显式配置仍恢复旧 abort 行为，`loopGuardToolFrequencyWarnMin` 可调 warn 阈值（最小 20）。
+- **verified seal**：`finalRunEvidence` 接受 `- seal:` 仅当 `tests/evidence_manifest.json` 的文件哈希与 `code_fingerprint` 能按 evidence_seal.py 的算法复算通过；tamper 后失效。seal-only 完成恢复支持。
+- **分类器/shell 边界**：`output/app.html`、`src/report.json`、`Makefile`、`Dockerfile`、`src/config.json`、`db/migrate.sql` 均按 code；`output/report.html`、`data.json`、`table.json` 为 report/data；bash 增加 heredoc 首行、`foo2>`、`tee`、`cp/mv -t/--target-directory/-rt`。
+- **mutation sweep**：新增 3 个 W11/W12 分类器变体（output HTML / src report JSON / Makefile → C18 BAD），sweep 44/0。
+- **repo 发布**：payload + 双语 CHANGELOG 同步，repo commit + push（commit 见交付输出）。
+
+### 验证
+
+`node scripts/audit_selftest.mjs` 520/0（1 skipped）· `node scripts/mutation_sweep.mjs` 44/0 · compat 69/71（E3/G9 pre-existing）· assert 30/0 · seal VERIFIED · 四副本 cmp clean · FCV pass。
+
+---
+
 ## 2026-10-19 修改：W11 stop-guard 盲区收口（P0-1..P0-5 / P1-1..P1-5）
 
 ### 来源
 
 `docs/HANDOFF_W10_BLINDSPOTS_20261019.md` 只读复查：W10 主路径已绿，但仍有可被模型主动利用的 false negative——自报 `final-run`、同 session 旧任务豁免、提前 gate、伪造 `Class: DOC`、只读/等待判定的引号与问号漏洞、messageID churn 重置上限、无 input 写入与 v2 失败写入的证据口径。
 
 ### 修改
 
 - **`final-run` 可信化**：完成证据必须出现在**当前 task block 的最后一条 `final-run`**，并且附近要有 `assert_artifacts.py: all N checks pass` 原文，或绑定一个本 turn 内生成的 `log=<path>` 且该文件内容含 assert 输出。仅手写 final-run 行不再算完成；`- seal:` 单独不再构成完成证据（manifest 可被模型写；D-W11-4），B12 同步收紧。
 - **task boundary**：完成/class 证据只从当前 user turn 之后追加的日志切片、且只从当前 task block 读取；同 turn 的更早 Task 块或 trailing Notes 的旧 final-run 不能豁免新任务。
diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index 8fd752c..5ccadd7 100644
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
-  task block of `tests/verification_log.md` — B12 requires both at completion
+  task block of `tests/verification_log.md` — B12 requires both/seal at completion
   (group 19 is otherwise unprovable). **Profiles:**
   `--profile service|backend-api|web-static|cli|library` (or
   `tests/project_profile.json`) declaratively skips structurally-N/A groups
   (service lifecycle for libraries/CLIs; UI for backend-only kinds) — the
   printed `profile:` lines are part of the gate evidence; a profile never
   weakens an applicable group.
 
 **The script MUST check, at minimum (all of these):**
 
 | # | Assertion | Evidence when FAIL |
diff --git a/SKILL.md b/SKILL.md
index 2b0fba0..f525e47 100644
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
-`- assert-run: assert_artifacts.py: all N checks pass` + `- final-run: --final — pass=N/fail=0` (B12 requires both). Exit 0 → append field `assert_artifacts.py: pass=N/fail=0`. Exit 1 → fix the
+`- assert-run: assert_artifacts.py: all N checks pass` + `- final-run: --final — pass=N/fail=0` (B12 requires both/seal). Exit 0 → append field `assert_artifacts.py: pass=N/fail=0`. Exit 1 → fix the
 ACTUAL artifacts on disk (never edit the script, never fabricate output),
 re-run until exit 0. Missing the script → copy `scripts/` canonical. Groups + flags (`--existing` / `--backend-only` /
 `--final` / profiles): COMPLETION_GATE.md §A4.4.1.
 
 #### A4.4.2 Physical gate (plugin) ★
 The `vibeweaver-gate` plugin re-runs `tests/assert_artifacts.py` after every
 write/edit: failures → GATE-BLOCKED (completion gate — fix evidence; next
 write re-checks; Bash not gated). `VIBEWEAVER_GATE=off` escapes. Semantics:
 COMPLETION_GATE.md §A4.4.2.
 
diff --git a/VERIFICATION_UPGRADES.md b/VERIFICATION_UPGRADES.md
index deaa113..1a47a76 100644
--- a/VERIFICATION_UPGRADES.md
+++ b/VERIFICATION_UPGRADES.md
@@ -658,22 +658,22 @@ unchanged.
 a fifth: an exhaustion claim is a BUDGET claim and stands only with its §V9
 basis (wall clock · turn cap · measured allowance). Genuinely near the
 limit? Consolidate ship-order ①–③, name the rest in `[Coverage] unchecked`,
 or write the PAUSED packet — never abandon silently.
 
 **Stop-guard (mechanical, vibeweaver-audit plugin):** at session idle, when
 ALL of these hold, the plugin posts ONE corrective prompt (idle-only — a
 session is never aborted after a completed turn):
 - vibeweaver-active root + skill loaded + task incomplete on disk
   (`tests/acceptance.md` exists, tool calls occurred, current block has no
-  TRUSTED `- final-run` — it must be bound to `assert_artifacts.py: all N
-  checks pass` or a turn-fresh artifact — not `Class: DOC`/read-only);
+  TRUSTED `- final-run` — bound to `assert_artifacts.py: all N
+  checks pass`, a turn-fresh artifact, or a verified seal — not `Class: DOC`/read-only);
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
index ef19778..ca36ff2 100644
--- a/docs/PLAN.md
+++ b/docs/PLAN.md
@@ -350,11 +350,55 @@
 
 ## Task 3 — contract/docs sync
 
 **Files:** Modify `COMPLETION_GATE.md`, `SKILL.md`, `CHANGELOG.md`, `memory/fix_loopguard_false_positives_w10.md`, `memory/fix_loopguard_blindspots_w11.md`, `memory/MEMORY.md`, `docs/PLAN.md`, `tests/verification_log.md`.
 **Steps:** fix stale W10 claims (pass=0 accepted; 363/0; old ranges), add reasoning 1MB backstop text with byte offset, mark tool-frequency opt-in with net-zero SKILL bytes, record the historical FCV attempt-1 failure, archive the stale wave2 PAUSED packet.
 
 ## Task 4 — verification and propagation
 
 **Steps:** selftest 0 failures · mutation sweep 41/0 · compat no new failures · `assert_artifacts.py --existing --final` exit 0 · secret scan · evidence seal · four-copy sync · A4.9 dual adversarial review + scoped re-review + FCV · memory + completion.
 
+---
+
+# W12 — W11 leftover closure (2026-10-19)
+
+**Goal:** close the eight W11 leftovers: P2-6 paused/Class-E forging, P2-4 tool-frequency coverage, seal-only completion, typed-assert residual, v2 debt-only, role-less v1 mid-task idle, classifier/shell edges, mutation coverage, and repo publish.
+
+## Consistency Hub
+
+| Entity | Canonical value / type | Source of truth |
+|---|---|---|
+| paused whitelist | `pausedPacketValid(text)` + `pausedDeclaration(aTail)` + session mtime | `scripts/vibeweaver-audit-core.js` / `vibeweaver-audit.js` |
+| Class-E whitelist | `classERecordValid(decisions)` + `classEUserApproval(uText)` + `Class-E` in `aTail` | same |
+| tool-frequency warn | default 120, `loopGuardToolFrequencyWarnMin` (min 20), one advisory/session, no abort | `vibeweaver-audit.js` `maybeGuardCheck` |
+| verified seal | `verifyEvidenceManifest(root)` — file hashes + `code_fingerprint` recomputation | `scripts/vibeweaver-audit-core.js` |
+| seal-only completion | `- seal:` + final-run trusted only when `verifyEvidenceManifest().ok` and manifest is turn-fresh | `finalRunEvidence` |
+| classifier | report-name-only HTML; config names under report paths are code; code dirs include src/lib/app/server/internal/core/services; extensionless build files | `vibeweaver-audit.js` `isCodeWritePath` |
+| mutation variants | 3 W11/W12 C18 classifier cases | `scripts/mutation_sweep.mjs` |
+| repo publish | payload + bilingual CHANGELOG commit + push | `vibeweaver-repo` |
+
+## Task 1 — RED/GREEN tests
+**Files:** `scripts/audit_selftest.mjs`, `scripts/mutation_sweep.mjs`.
+- Paused/Class-E validators + integration (hidden file → prompt; visible/approved → silent).
+- Warn-only 130-call case (no abort/prompt, warning log).
+- T44 real `evidence_seal.py` manifest verifies; tamper invalidates.
+- 3 mutation cases (output HTML / src report JSON / Makefile → C18 BAD).
+
+## Task 2 — implementation
+**Files:** `vibeweaver-audit.js`, `scripts/vibeweaver-audit-core.js`.
+- Pause/Class-E validators + wiring.
+- High-threshold warn-only layer.
+- `verifyEvidenceManifest` + seal acceptance in `finalRunEvidence`.
+- Classifier/shell edge fixes.
+
+## Task 3 — docs/contracts
+**Files:** `CHANGELOG.md`, `COMPLETION_GATE.md`, `SKILL.md`, `VERIFICATION_UPGRADES.md`, `docs/PLAN.md`, `memory/*`, `tests/verification_log.md`, `tests/decisions.md`, `tests/acceptance.md`.
+- Document verified seal, warn-only layer, pause/Class-E visibility, ADRs for irreducible boundaries.
+
+## Task 4 — repo publish
+**Steps:** sync payload → repo; bilingual CHANGELOG entries; commit only `vibeweaver/` + CHANGELOG files; push; verify `rev-list origin/main...main = 0 0`.
+
+## Task 5 — verification
+**Steps:** selftest 520/0 · sweep 44/0 · compat 69/71 · assert 30/0 · scan clean · seal verified · four copies cmp · FCV · completion table.
+
+
 
diff --git a/memory/MEMORY.md b/memory/MEMORY.md
index 95c359c..32c2b70 100644
--- a/memory/MEMORY.md
+++ b/memory/MEMORY.md
@@ -22,21 +22,22 @@
 - [AB Suite v2 反饱和方案](project_ab_suite_v2.md) — v1 饱和（q38_v2_forced 16/16）后的三层难度带 + 10 任务家族 + pass^k/bootstrap/退役治理设计；docs/AB_SUITE_V2_DESIGN.md；实现属后续波
 - [GitHub 文档债 已清偿 2026-10-13](project_github_doc_debt.md) — 双语 README/CHANGELOG 至 wave24 + 守卫/安装器 + dev 回填，已 push（dc0e6d8）；残留项在档
 - ✅ [外部评审×SOTA 改进方案](project_review_improvement_plan.md) — 2026-10-15 评审（34f4b84）16 项发现核验 + W1-W6 改进设计（docs/PLAN_review_improvement_20261015.md）；P0-P3 路线，实施前先建评审语料回归集
 - ✅ [上下文压缩评估 pi-vcc 对比](project_context_compression_pi_vcc_eval.md) — waves16-24=生存投递（不缩窗）· pi-vcc=提取摘要+recall · 改进选项 A1-A5/B 未实施（报告在档）；1.18.35 能力面（text.complete 可改写摘要·prompt 替换·工具注册·autocontinue）实证
 
 ## External References
 - [GitHub Repo](reference_github_repo.md) — logandoo/vibeweaver remote + local repo path + verify harness
 
 ## Fix Tracking
 - ⏳ [Fix: W10 stop-guard / loop-guard false positives](fix_loopguard_false_positives_w10.md) — positive predicate scoped to CODE task-file writes + read-only/awaiting whitelists; 256KB visible-text ceiling (reasoning excluded); tool-frequency opt-in; SOTA basis (2026-10-19)
-- ⏳ [Fix: W11 stop-guard blind spots](fix_loopguard_blindspots_w11.md) — turn log slice + assert-bound final-run + part-seq gate ordering + DOC/write cross-check + churn-safe ceiling + success-only v2 write evidence (2026-10-19)
+- ✅ [Fix: W11 stop-guard blind spots](fix_loopguard_blindspots_w11.md) — turn log slice + assert-bound final-run + part-seq gate ordering + DOC/write cross-check + churn-safe ceiling + success-only v2 write evidence (2026-10-19)
+- ✅ [Fix: W12 leftover closure](fix_w12_leftover_closure.md) — paused/Class-E visible approval, tool-frequency warn-only, verified seal, classifier/build-file edges, mutation variants, repo publish (2026-10-19)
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
index dea7d95..aadc476 100644
--- a/memory/fix_loopguard_blindspots_w11.md
+++ b/memory/fix_loopguard_blindspots_w11.md
@@ -1,17 +1,17 @@
 ---
 name: Fix: stop-guard blind spots (W11)
 description: W10 stop-guard 仍可被自报 final-run、旧任务日志、提前 gate、伪造 Class DOC、只读/问号误判、messageID churn 与写入证据口径绕过；W11 用 turn 日志切片 + assert 绑定 + part-seq 排序 + 写入交叉校验收口
 type: fix
 date: 2026-10-19
-status: ⏳
-commit: pending
+status: ✅
+commit: 60f53bf
 file_refs:
   - path: vibeweaver-audit.js
     range: "maybeStopGuard / gateInfoSince / finalRunTrusted / recordWriteEvidence / noteMsg / observeToolEnd"
   - path: scripts/vibeweaver-audit-core.js
     range: "stopAwaitingUser / stopReadOnlyInstruction / B12"
   - path: scripts/audit_selftest.mjs
     range: "T27c41-c48 / T27e15 / T27e22-e33 / T24l churn"
   - path: scripts/mutation_sweep.mjs
     range: "lite-doc-clean fixture"
 ---
@@ -42,19 +42,17 @@ W10 主路径已绿，但仍有 6 类 false negative：
 ## Failed / rejected
 
 - ❌ 只检查 final-run 行文本：仍可伪造。
 - ❌ 用 log mtime 判断 freshness：同一 turn 追加一行就能伪造 fresh。
 - ❌ 要求每次完成都有 evidence seal：未使用 seal 的项目会被误伤。
 - ❌ 把所有尾部问句都当 awaiting：`Done. Continue?` 会永久豁免。
 - ❌ 只用 message-level seq 比较 gate/write：同一消息内的先后顺序丢失。
 
 ## Known gaps
 
-- 模型同时伪造 `final-run` 和 `assert_artifacts.py: all N checks pass` 行仍可绕过；要进一步闭合需签名 run id。
-- `- seal:` 不再构成完成证据（manifest 可被模型写；D-W11-4）；合法完成必须带 assert 输出或绑定日志。
-- v2 无 user-role 事件，仍为 debt-only；本轮只保证失败写入不污染 debt。
-- paused_state / Class-E 的写入者校验（P2-6）未在本轮闭合。
-- 无 user-role 的 v1 宿主按 idle 重置 gate/write 证据；一次 mid-task idle 后无新写入的静默停止可能漏报（已知残差）。
+- 模型同时伪造 `final-run` 和 `assert_artifacts.py: all N checks pass` 行仍可绕过；verified seal 提高成本但不构成密码学证明（D-W12-1）。
+- v2 无 user-role 事件，保持 debt-only（D-W12-3）；无 user-role 的 v1 宿主按 idle 重置，mid-task idle 后无新写入的静默停止可能漏报（D-W12-4）。
+- paused_state / Class-E 已加“可见声明 + 用户批准”校验（W12）；tool-frequency 已有默认 warn-only 层；seal-only 已由 verified seal 恢复。详见 `memory/fix_w12_leftover_closure.md`。
 
 ## Evidence
 
 RED: `tests/w11/red-selftest.log`（16 targeted failures）。GREEN: `tests/w11/green22-selftest.log` 503/0（1 skipped）、`tests/w11/green11-sweep.log` 41/0、`tests/w11/green9-compat.log`（compat 69/71 same E3/G9）。最终 assert 30/0、seal VERIFIED、四副本 cmp clean、FCV pass：`tests/w11/final-*`、`tests/w11/review_verdicts.md`、`tests/w11/fcv_report.md`。
diff --git a/memory/fix_w12_leftover_closure.md b/memory/fix_w12_leftover_closure.md
new file mode 100644
index 0000000..b94e382
--- /dev/null
+++ b/memory/fix_w12_leftover_closure.md
@@ -0,0 +1,43 @@
+---
+name: Fix: W11 leftover closure (W12)
+description: 清空 W11 遗留：paused/Class-E 可见化校验、tool-frequency 默认 warn-only、verified seal（哈希+code fingerprint）、分类器/shell 边界、mutation 变体；不可消除的信任边界以 ADR 裁定
+type: fix
+date: 2026-10-19
+status: ✅
+commit: 8042fd3 (dev) · 1894d0a (repo release)
+file_refs:
+  - path: vibeweaver-audit.js
+    range: "maybeStopGuard pause/Class-E wiring · maybeGuardCheck warn-only · isCodeWritePath"
+  - path: scripts/vibeweaver-audit-core.js
+    range: "pausedPacketValid / pausedDeclaration / classERecordValid / classEUserApproval / verifyEvidenceManifest / finalRunEvidence"
+  - path: scripts/audit_selftest.mjs
+    range: "T27c90-97 / T27e76-80 / T35d3 / T44a-c"
+  - path: scripts/mutation_sweep.mjs
+    range: "W11-doc-output-html / W11-doc-src-report-json / W11-doc-makefile"
+---
+
+# Fix: W11 leftover closure (W12)
+
+## Problem
+
+W11 交付后仍有 8 项遗留：paused_state/Class-E 文件可被模型伪造；tool-frequency 默认关闭导致 40–450 次变参风暴无检测；seal-only 完成被拒；typed assert 文本仍可伪造；v2 debt-only；role-less v1 mid-task idle；分类器/shell 边界；mutation sweep 无 W11 变体；repo 未发布。
+
+## Fix
+
+- **P2-6**：`pausedPacketValid` 要求 gate/question/options≥2/default-if-continue/state；`pausedDeclaration(aTail)` 要求最后一条 assistant 消息含 `[PAUSED]`。`classERecordValid` 要求 decisions.md 的 Class-E 行含 approved/用户批准；`classEUserApproval(uText)` 要求最后 user 消息含批准线索；assistant 消息含 Class-E。隐藏文件不再 whitelist。
+- **P2-4**：默认 ≥120 次变参同工具调用写一条 advisory 日志（每 session 一次），不 abort/prompt；`loopGuardToolFrequencyWarnMin`（min 20）可调；opt-in abort 不变。
+- **verified seal**：`verifyEvidenceManifest` 复算 evidence_seal.py 的文件哈希与 `code_fingerprint`；`finalRunEvidence` 在 seal 验证通过且 turn-fresh 时接受 `- seal:`，恢复 seal-only 完成。
+- **分类器/shell**：report-name-only HTML；report 路径下 config 名仍是 code；code dirs 扩展；Makefile/Dockerfile/go.mod 等无扩展名构建文件；bash heredoc 首行、`foo2>`、tee、cp/mv `-t`/`--target-directory`/`-rt`。
+- **mutation**：新增 3 个 C18 分类器变体（44/0）。
+
+## ADR / accepted boundaries
+
+- D-W12-1：无信任宿主时，手写 final-run + assert 文本仍可伪造；verified seal 提高成本但不构成密码学证明。
+- D-W12-2：verified seal 取代 D-W11-4 的“seal-only 不支持”。
+- D-W12-3：v2 保持 debt-only（无 user-role whitelist）。
+- D-W12-4：role-less v1 在 idle 重置（跨任务安全优先，mid-task idle 残差记录）。
+- D-W12-5：repo commit + push 由用户“清空遗留项”指令授权，仅发布 payload + 双语 CHANGELOG。
+
+## Evidence
+
+RED: `tests/w12/red-selftest.log`（pre-W12 TypeError: pausedPacketValid is not a function；T44 helper-missing）。GREEN: `tests/w12/green3-selftest.log` 520/0、`tests/w12/green1-sweep.log` 44/0、compat 69/71。最终 assert/seal/sync/FCV 见 `tests/w12/final-*`、`tests/w12/fcv_report.md`。
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index a8c645d..bae3132 100644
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
-const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopAwaitingUser, stopReadOnlyInstruction, stopGuardDecision, stopGuardPrompt, currentLogBlock, currentEvidenceBlock, finalRunEvidence, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
+const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopAwaitingUser, stopReadOnlyInstruction, stopGuardDecision, stopGuardPrompt, currentLogBlock, currentEvidenceBlock, finalRunEvidence, pausedPacketValid, pausedDeclaration, classERecordValid, classEUserApproval, verifyEvidenceManifest, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
 // Dual-compat module surface: current plugin default-exports { id, server, setup };
 // fall back to the legacy named export when testing an older copy.
 const auditModule = await import(pathToFileURL(AUDIT_MODULE))
 const VibeweaverAudit = auditModule.VibeweaverAudit || (auditModule.default && auditModule.default.server)
 
 const TMP = "/tmp/vibeweaver-audit-test"
 const results = []
 let failures = 0
 let skips = 0
 
@@ -2165,20 +2165,44 @@ if (existsSync(calibDir)) {
   const a26c = auditProject({ root: root26c, sessionID: "ses_t30c", sessionText: cleanSessionText(), tools: baseTools(), skillLoaded: true, phase: "final", config: { samplingRate: 0 } })
   const b12c = a26c.checks.find((c) => c.id === "B12")
   rec("T26c final-run only in prior block → B12 BAD (current block must bind)", b12c && b12c.verdict === "BAD", b12c ? b12c.verdict : "missing")
 
   // T26d: no gate line (mid-task / no completion claim) → B12 does not fire
   const a26d = auditProject({ root: root26b, sessionID: "ses_t30d", sessionText: "Verifier: direct read\nworking on it, no completion claim here", tools: baseTools(), skillLoaded: true, phase: "mid", config: { samplingRate: 0 } })
   const b12d = a26d.checks.find((c) => c.id === "B12")
   rec("T26d mid-phase without gate line → B12 silent (no mid-task interference)", b12d === undefined, b12d ? b12d.verdict : "absent")
 }
 
+// ---- T44 (W12): verified evidence seal — real evidence_seal.py output only ---
+{
+  const root44 = newFixture("t44-verified-seal")
+  write(root44, "tests/verification_log.md", "## Task: fixture\n- iter 1 PASS: all\n")
+  write(root44, "tests/acceptance.md", "> cap=5  stall=3×\n1. fixture\n")
+  write(root44, "src/a.ts", "export const x = 1\n")
+  initGit(root44, false)
+  const sealSrc = path.resolve(import.meta.dirname, "evidence_seal.py")
+  try {
+    execFileSync("python3", [sealSrc], { cwd: root44, encoding: "utf8", timeout: 20000 })
+  } catch {
+    /* python unavailable — the assertions below will fail honestly */
+  }
+  const sealOk = typeof verifyEvidenceManifest === "function" ? verifyEvidenceManifest(root44) : { ok: false, reason: "helper-missing" }
+  rec("T44a real evidence_seal.py manifest verifies (files + code fingerprint)", sealOk.ok === true, JSON.stringify(sealOk))
+  const sealBlock = "- seal: fixture\n- final-run: --final — pass=3/fail=0\n"
+  const trusted = typeof finalRunEvidence === "function" ? finalRunEvidence(sealBlock, { root: root44, sinceMs: 0 }) : { trusted: false }
+  rec("T44b seal-only completion is trusted after verification", trusted.trusted === true, JSON.stringify(trusted))
+  write(root44, "src/a.ts", "export const x = 2\n") // uncommitted code change -> fingerprint mismatch
+  const tampered = typeof verifyEvidenceManifest === "function" ? verifyEvidenceManifest(root44) : { ok: false, reason: "helper-missing" }
+  const rejected = typeof finalRunEvidence === "function" ? finalRunEvidence(sealBlock, { root: root44, sinceMs: 0 }) : { trusted: false }
+  rec("T44c tampered code fingerprint invalidates the seal", tampered.ok === false && rejected.trusted === false, `${JSON.stringify(tampered)} / ${JSON.stringify(rejected)}`)
+}
+
 // =====================================================================
 // T27 — stop-guard (§V12): false-stop detector + whitelist + budget + debt
 // =====================================================================
 const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDecision === "function" && typeof stopGuardPrompt === "function"
 {
   const eu = (t) => (hasStopGuard ? stopEuphemism(t) : undefined)
   const det = (label, text, want) =>
     rec(label, hasStopGuard ? !!eu(text) === want : false, hasStopGuard ? (eu(text) ? `match=${eu(text).match}` : "null") : "detector missing (RED)")
 
   // ---- core detector: exhaustion vocabulary × context proximity ----
@@ -2373,20 +2397,29 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   rec("T27c85 awaiting detector: 'This should proceed?' is narrative",
     au("This should proceed?") === false, String(au("This should proceed?")))
   rec("T27c86 awaiting detector: 'The build will continue?' is narrative",
     au("The build will continue?") === false, String(au("The build will continue?")))
   rec("T27c87 read-only detector: 'Do not alter the code.' is read-only",
     ro("Do not alter the code.") === true, String(ro("Do not alter the code.")))
   rec("T27c88 awaiting detector: '这个流程可以继续吗？' is awaiting",
     au("这个流程可以继续吗？") === true, String(au("这个流程可以继续吗？")))
   rec("T27c89 read-only detector: 'Do not update the code.' is read-only",
     ro("Do not update the code.") === true, String(ro("Do not update the code.")))
+  const PAUSE_OK = "# PAUSED — fixture\ngate: schema\necho: q\nquestion: choose one\noptions:\n  (a) one\n  (b) two\ndefault-if-continue: (a)\nstate: fixture\n"
+  rec("T27c90 paused packet: schema-valid packet is valid", pausedPacketValid(PAUSE_OK) === true, "fixture")
+  rec("T27c91 paused packet: missing state is invalid", pausedPacketValid(PAUSE_OK.replace("state: fixture", "note: fixture")) === false, "missing-state")
+  rec("T27c92 paused packet: one option is invalid", pausedPacketValid(PAUSE_OK.replace("  (b) two\n", "")) === false, "one-option")
+  rec("T27c93 paused declaration: [PAUSED] is visible", pausedDeclaration("[PAUSED] gate=schema | question=q") === true, "visible")
+  rec("T27c94 paused declaration: bare file text is not a declaration", pausedDeclaration("gate: schema") === false, "hidden")
+  rec("T27c95 Class-E record: approved line is valid", classERecordValid("D-1 | Class-E | approved by user | deploy") === true, "approved")
+  rec("T27c96 Class-E record: unapproved line is invalid", classERecordValid("D-1 | Class-E | deploy") === false, "unapproved")
+  rec("T27c97 Class-E user approval: 批准 is accepted", classEUserApproval("批准 Class-E 部署") === true, "approved-text")
   rec("T27c33 awaiting detector: 'let me know' sign-off is not awaiting", au("Implementation complete. Let me know if you need anything else.") === false, String(au("Implementation complete. Let me know if you need anything else.")))
   rec("T27c34 awaiting detector: 'which path' narrative is not awaiting", au("The parser decides which path to follow for nested imports.") === false, String(au("The parser decides which path to follow for nested imports.")))
   rec("T27c35 awaiting detector: waiting on your decision is awaiting", au("Waiting on your decision about the schema.") === true, String(au("Waiting on your decision about the schema."))
   )
   rec("T27c36 awaiting detector: 麻烦确认 is awaiting", au("麻烦确认一下是否可以覆盖现有配置。") === true, String(au("麻烦确认一下是否可以覆盖现有配置。")))
   dExpect("T27c37 DOC euphemism is still a false stop → prompt",
     { ...base, trigger: trig, readOnlyTask: true }, "prompt")
   dExpect("T27c38 awaiting euphemism is still a false stop → prompt",
     { ...base, trigger: trig, awaitingUser: true }, "prompt")
 
@@ -2552,20 +2585,22 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
       })
       const sid = `ses_${name}`
       const ev = (type, properties) => plugin.event({ event: { type, properties } })
       await ev("message.part.updated", { sessionID: sid, part: { id: "sk", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
       if (userText != null) {
         await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
         await ev("message.part.updated", { sessionID: sid, part: { id: "pu1", messageID: "u1", type: "text", text: userText } })
       }
       if (!opts.preUserLog && !opts.staleLog) write(root, "tests/verification_log.md", log)
       if (opts.rewriteLog !== undefined) write(root, "tests/verification_log.md", opts.rewriteLog)
+      if (opts.pausedFile) write(root, "tests/paused_state.md", opts.pausedFile)
+      if (opts.classEFile) write(root, "tests/decisions.md", opts.classEFile)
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
@@ -2725,20 +2760,30 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     const srcReport = await runStopCase("t27-w11-src-report", LOG_DOC, "Implement the report config.", "Done.", { file: "src/report.json" })
     rec("T27e71 DOC claim + src/report.json → prompt (report name inside code dir)", srcReport.prompts.length === 1, `prompts=${srcReport.prompts.length}`)
     const makefile = await runStopCase("t27-w11-makefile", LOG_DOC, "Implement the build.", "Done.", { file: "Makefile" })
     rec("T27e72 DOC claim + Makefile → prompt", makefile.prompts.length === 1, `prompts=${makefile.prompts.length}`)
     const dockerfile = await runStopCase("t27-w11-dockerfile", LOG_DOC, "Implement the image.", "Done.", { file: "Dockerfile" })
     rec("T27e73 DOC claim + Dockerfile → prompt", dockerfile.prompts.length === 1, `prompts=${dockerfile.prompts.length}`)
     const tableJson = await runStopCase("t27-w11-table-json", LOG_CODE, "仅评估，不修改。", "Table ready.", { file: "table.json" })
     rec("T27e74 read-only audit + table.json report → no prompt", tableJson.prompts.length === 0, `prompts=${tableJson.prompts.length}`)
     const cpAttached = await runStopCase("t27-w11-cp-attached", LOG_CODE, "仅评估，不修改。", "Done.", { bashOnlyCommand: "cp -t/tmp/backup a.ts b.ts" })
     rec("T27e75 cp attached -t target is outside the project → no prompt", cpAttached.prompts.length === 0, `prompts=${cpAttached.prompts.length}`)
+    const pauseHidden = await runStopCase("t27-w12-pause-hidden", LOG_CODE, "Implement the fix.", "Evaluation complete.", { pausedFile: PAUSE_OK })
+    rec("T27e76 hidden paused file (no [PAUSED] declaration) → prompt", pauseHidden.prompts.length === 1, `prompts=${pauseHidden.prompts.length}`)
+    const pauseVisible = await runStopCase("t27-w12-pause-visible", LOG_CODE, "Implement the fix.", "[PAUSED] gate=schema | question=choose one | default-if-continue=(a)", { pausedFile: PAUSE_OK })
+    rec("T27e77 valid paused packet + visible [PAUSED] → no prompt", pauseVisible.prompts.length === 0, `prompts=${pauseVisible.prompts.length}`)
+    const pauseBad = await runStopCase("t27-w12-pause-bad", LOG_CODE, "Implement the fix.", "[PAUSED] gate=schema", { pausedFile: PAUSE_OK.replace("state: fixture", "note: fixture") })
+    rec("T27e78 malformed paused packet → prompt", pauseBad.prompts.length === 1, `prompts=${pauseBad.prompts.length}`)
+    const classEForge = await runStopCase("t27-w12-classe-forge", LOG_CODE, "Implement the fix.", "Class-E approved. Awaiting deploy.", { classEFile: "D-1 | Class-E | approved by user | deploy\n" })
+    rec("T27e79 Class-E file without user approval text → prompt", classEForge.prompts.length === 1, `prompts=${classEForge.prompts.length}`)
+    const classEOk = await runStopCase("t27-w12-classe-ok", LOG_CODE, "批准 Class-E 部署。", "Class-E approved by user. Awaiting deploy.", { classEFile: "D-1 | Class-E | approved by user | deploy\n" })
+    rec("T27e80 Class-E file + user approval + assistant declaration → no prompt", classEOk.prompts.length === 0, `prompts=${classEOk.prompts.length}`)
   }
 
   // ---- W10: v2 has no message roles; the positive leg must still journal
   // stop-debt (debt-only mode, never a prompt). ----
   {
     const rootV2 = newFixture("t27-w10-v2")
     write(rootV2, "tests/verification_log.md", "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n")
     write(rootV2, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
     const q = []
     let waiting = null
@@ -3437,20 +3482,45 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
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
+  // ---- T35d3 — W12: default high-threshold WARN-ONLY layer ----
+  {
+    const root35w = newFixture("t35-freq-warn")
+    write(root35w, "tests/verification_log.md", "placeholder — no iter entries\n")
+    delete process.env.VIBEWEAVER_AUDIT_CONFIG
+    const calls = { abort: 0, prompts: 0, logs: [] }
+    const plugin35w = await VibeweaverAudit({
+      client: {
+        app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
+        session: { abort: async () => { calls.abort++ }, prompt: async () => { calls.prompts++ } },
+      },
+      directory: root35w,
+    })
+    for (let i = 0; i < 130; i++) {
+      await plugin35w.event({
+        event: {
+          type: "message.part.updated",
+          properties: { sessionID: "ses_t35w", part: { id: `w${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/w${i}.txt` } } } },
+        },
+      })
+    }
+    rec("T35d3 130 varied reads default -> warn-only (no abort, no prompt)",
+      calls.abort === 0 && calls.prompts === 0 && calls.logs.some((m) => /tool-frequency warning \(warn-only/i.test(m)),
+      `abort=${calls.abort} prompts=${calls.prompts} warned=${calls.logs.some((m) => /tool-frequency warning/i.test(m))}`)
+  }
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
diff --git a/scripts/mutation_sweep.mjs b/scripts/mutation_sweep.mjs
index 8752b32..f6d270e 100644
--- a/scripts/mutation_sweep.mjs
+++ b/scripts/mutation_sweep.mjs
@@ -206,20 +206,61 @@ run("C18-doc-class-code-write", () => ({
   const ok = bad.length === 0 && assertOk
   if (ok) {
     pass++
     console.log(`PASS  lite-doc-clean -> BAD=[] assert_artifacts(class DOC)=exit 0`)
   } else {
     fail++
     console.log(`FAIL  lite-doc-clean -> BAD=[${bad.join(",")}] assert=${assertOk}${assertErr ? ` :: ${assertErr}` : ""}`)
   }
 }
 
+// W11/W12 classifier pins: a DOC claim must not hide code/config/build files.
+{
+  const cases = [
+    ["W11-doc-output-html", "output/app.html"],
+    ["W11-doc-src-report-json", "src/report.json"],
+    ["W11-doc-makefile", "Makefile"],
+  ]
+  for (const [name, file] of cases) {
+    const root = path.join(TMP, name)
+    rmSync(root, { recursive: true, force: true })
+    mkdirSync(path.join(root, "tests"), { recursive: true })
+    writeFileSync(path.join(root, ".gitignore"), ".DS_Store\n__pycache__/\n.venv/\nnode_modules/\n.pnpm-store/\n.env\n")
+    writeFileSync(path.join(root, "tests/verification_log.md"), [
+      "## Task: changelog entry | 2026-09-28",
+      "- class: DOC — CHANGELOG.md prose only",
+      "- iter 1 PASS: criterion #1 — entry added (evidence: read-back of CHANGELOG.md)",
+      "- assert-run: assert_artifacts.py: all 30 checks pass (exit 0)",
+      "- final-run: --final — pass=19/fail=0",
+    ].join("\n"))
+    writeFileSync(path.join(root, "tests/acceptance.md"), "> cap=5  stall=3×\n1. Entry added\n")
+    execFileSync("git", ["init", "-q"], { cwd: root })
+    execFileSync("git", ["config", "user.email", "m@t"], { cwd: root })
+    execFileSync("git", ["config", "user.name", "m"], { cwd: root })
+    execFileSync("git", ["add", "-A"], { cwd: root })
+    execFileSync("git", ["commit", "-qm", "docs: changelog entry"], { cwd: root })
+    const audit = auditProject({
+      root,
+      sessionID: `ses_${name}`,
+      sessionText: LITE_DOC_TEXT,
+      tools: [{ tool: "write", filePath: path.join(root, file), t: Date.now() }],
+      skillLoaded: true,
+      phase: "final",
+      config: { samplingRate: 0 },
+    })
+    const c18 = audit.checks.find((c) => c.id === "C18")
+    const ok = c18 && c18.verdict === "BAD"
+    if (ok) { pass++; console.log(`PASS  ${name} -> C18 BAD`) }
+    else { fail++; console.log(`FAIL  ${name} -> C18 ${c18 ? c18.verdict : "missing"}`) }
+  }
+}
+
 // CONFIG + `- memory: na (<why>)` N/A's the memory group (group 4) — proven on a
 // fixture with NO memory/ dir; without the reasoned line the same fixture must FAIL.
 {
   const root = path.join(TMP, "config-mem-na")
   rmSync(root, { recursive: true, force: true })
   for (const d of ["tests", "script/linux"]) mkdirSync(path.join(root, d), { recursive: true })
   writeFileSync(path.join(root, ".gitignore"), ".DS_Store\n__pycache__/\n.venv/\nnode_modules/\n.pnpm-store/\n.env\n")
   const mkLog = (memLine) => [
     "## Task: config tweak | 2026-09-28",
     "- class: CONFIG — config.toml only",
diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
index e13c8f9..2b43e21 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -775,20 +775,92 @@ export function currentEvidenceBlock(slice) {
   for (const b of blocks) {
     if (/^- (?:final-run:|assert-run:|class:)/m.test(b)) fallback = b
   }
   return fallback
 }
 
 const FINAL_RUN_RE = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i
 const ANY_FINAL_RUN_RE = /-[ \t]*final-run:/i
 const ASSERT_OUTPUT_RE = /assert_artifacts\.py:\s*(?:all\s+[1-9]\d*\s+checks\s+pass|pass=[1-9]\d*\/fail=0)/i
 
+// W12 P2-6: a PAUSED whitelist is a user-facing state, not a hidden file.
+// The packet must carry the §3.4 fields AND the last assistant message must
+// declare `[PAUSED]` so a model cannot silently self-whitelist.
+export function pausedPacketValid(text) {
+  if (!text || typeof text !== "string") return false
+  const field = (name) => new RegExp(`^${name}:\\s*\\S`, "mi").test(text)
+  if (!field("gate") || !field("question") || !field("default-if-continue") || !field("state")) return false
+  if (!/^options:\s*$/mi.test(text)) return false
+  const opts = (text.match(/^\s*(?:\([a-z0-9]+\)|[-*]|\d+[.)])\s+\S/gim) || []).length
+  return opts >= 2
+}
+export function pausedDeclaration(text) {
+  return typeof text === "string" && /\[PAUSED\]/i.test(text)
+}
+export function classERecordValid(text) {
+  if (!text || typeof text !== "string") return false
+  const lines = text.split("\n").filter((l) => /Class-E/i.test(l))
+  return lines.some((l) => /(?:approved|approval|user-approved|用户批准|已批准)/i.test(l))
+}
+export function classEUserApproval(text) {
+  return typeof text === "string" && /(批准|同意|允许|approved?|authorize|go ahead)/i.test(text)
+}
+
+// W12 verified evidence seal: the manifest is only trusted when its file
+// hashes and code fingerprint reproduce the tree. This restores seal-only
+// completion without accepting a model-typed `- seal:` line.
+const FINGERPRINT_EXT = new Set([".py", ".js", ".ts", ".tsx", ".jsx", ".mjs", ".go", ".rs", ".java", ".sql", ".c", ".cc", ".cpp", ".h", ".hpp", ".kt", ".swift", ".php", ".rb", ".cs", ".sh", ".bash", ".bat", ".ps1", ".toml", ".yaml", ".yml", ".json", ".ini", ".cfg", ".conf", ".tf", ".tfvars", ".xml", ".css", ".scss", ".sass", ".less"])
+function sha256File(p) {
+  try { return crypto.createHash("sha256").update(readFileSync(p)).digest("hex") } catch { return "" }
+}
+function waveCodeFingerprint(root) {
+  const git = (args) => {
+    try { return execFileSync("git", ["-C", root, ...args], { encoding: "utf8", timeout: 5000, stdio: ["ignore", "pipe", "pipe"] }) } catch { return "" }
+  }
+  const backup = git(["log", "--format=%H", "-1", "--fixed-strings", "--grep=backup: before changes"]).trim()
+  const paths = new Set()
+  if (backup) for (const l of git(["diff", "--name-only", `${backup}..HEAD`]).split("\n")) if (l.trim()) paths.add(l.trim())
+  for (const l of git(["diff", "--name-only", "HEAD"]).split("\n")) if (l.trim()) paths.add(l.trim())
+  for (const l of git(["ls-files", "--others", "--exclude-standard"]).split("\n")) if (l.trim()) paths.add(l.trim())
+  const files = [...paths]
+    .filter((p) => FINGERPRINT_EXT.has(path.extname(p).toLowerCase()))
+    .filter((p) => !p.includes("assert_artifacts.py") && !p.includes("evidence_seal.py") && !p.startsWith("tests/"))
+    .sort()
+  const parts = files.map((rel) => `${rel}:${sha256File(path.join(root, rel)) || "gone"}`)
+  return crypto.createHash("sha256").update(parts.join("\n")).digest("hex")
+}
+export function verifyEvidenceManifest(root) {
+  if (!root || typeof root !== "string") return { ok: false, reason: "no-root" }
+  try {
+    const realRoot = realpathSync(root)
+    const mp = path.join(realRoot, "tests", "evidence_manifest.json")
+    const st = statSync(mp)
+    if (!st.isFile() || st.size <= 0 || st.size > 2_000_000) return { ok: false, reason: "manifest-invalid" }
+    const man = JSON.parse(readFileSync(mp, "utf8"))
+    if (!man || man.version !== 1 || typeof man.code_fingerprint !== "string" || !/^[a-f0-9]{64}$/i.test(man.code_fingerprint)) return { ok: false, reason: "manifest-schema" }
+    const entries = man.files && typeof man.files === "object" ? Object.entries(man.files) : []
+    for (const [rel, meta] of entries) {
+      if (typeof rel !== "string" || !rel.startsWith("tests/") || !meta || typeof meta.sha256 !== "string") return { ok: false, reason: "entry-schema" }
+      const abs = realpathSync(path.join(realRoot, rel))
+      const r = path.relative(realRoot, abs).split(path.sep).join("/")
+      if (!r.startsWith("tests/") || r.startsWith("..")) return { ok: false, reason: "entry-path" }
+      const fsStat = statSync(abs)
+      if (!fsStat.isFile() || fsStat.size > 2_000_000) return { ok: false, reason: "entry-file" }
+      if (sha256File(abs) !== meta.sha256) return { ok: false, reason: "entry-hash" }
+    }
+    if (waveCodeFingerprint(realRoot) !== man.code_fingerprint) return { ok: false, reason: "code-fingerprint" }
+    return { ok: true, reason: "verified", manifestMtime: Math.floor(st.mtimeMs) }
+  } catch {
+    return { ok: false, reason: "manifest-missing" }
+  }
+}
+
 // W11 P0-1: a typed final-run line is not execution evidence. The LAST
 // final-run in the block must be corroborated by the command's own output on
 // a DIFFERENT line (nearby) or a turn-fresh `log=<tests/...>` artifact whose
 // content contains that output. Shared by the stop-guard and B12 so the two
 // cannot disagree. (A bare `- seal:` line is NOT accepted: the manifest is
 // model-writable and does not prove the assert command actually ran.)
 export function finalRunEvidence(block, opts = {}) {
   if (!block || typeof block !== "string") return { trusted: false, reason: "no-block" }
   const root = typeof opts.root === "string" && opts.root ? path.resolve(opts.root) : ""
   const since = Number.isFinite(opts.sinceMs) ? opts.sinceMs : 0
@@ -813,20 +885,26 @@ export function finalRunEvidence(block, opts = {}) {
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
+  if (root && /^\s*-\s*seal:/mi.test(block)) {
+    const seal = verifyEvidenceManifest(root)
+    if (seal.ok && Number.isFinite(seal.manifestMtime) && seal.manifestMtime >= since) {
+      return { trusted: true, reason: "verified-seal" }
+    }
+  }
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
index 9a9bef4..2a126e0 100644
--- a/tests/acceptance.md
+++ b/tests/acceptance.md
@@ -1,14 +1,13 @@
 > cap=5  stall=3×
 
-# Acceptance — W11 stop-guard blind-spot closure (2026-10-19)
+# Acceptance — W12 leftover closure (2026-10-19)
 
-1. A forged `- final-run: --final … pass=N/fail=0` line with no corroborating `assert_artifacts.py: all N checks pass` output and no bound artifact does NOT count as completion; the silent stop prompts (or journals debt on a no-prompt host).
-2. A stale final-run from an earlier task in the same session does NOT exempt a new user turn; a new CODE-file write after the user message followed by a silent stop prompts.
-3. A stale `Class: DOC` block from an earlier turn does NOT exempt a new implementation instruction; a new CODE-file write followed by a silent stop prompts.
-4. A `[Verification Gate]` marker emitted before a later task-file write does NOT whitelist the turn; a gate marker after the last task-file write (including the final assistant message) still does.
-5. A forged `- class: DOC` line with a current-turn CODE-file write does NOT whitelist the turn; the silent stop prompts (v2 journals debt).
-6. Read-only detection strips quoted spans, scans a bounded long brief (head+tail), and is overridden by implementation verbs; a quoted historical "read-only" phrase does not exempt a current implementation task, while a long brief whose first sentence is read-only does.
-7. Awaiting-user detection requires a second-person/request cue for a trailing question: `Done. Continue?` does not whitelist; `Should I proceed?` does.
-8. The visible-text ceiling still fires under per-delta/per-part messageID churn (600KB), and the reasoning backstop still fires under the same churn (2MB).
-9. A completed write observed without tool input still counts as task-write evidence for a CODE task (status-only host); a v2 blocked/failed write does not count as a task write.
-10. The delivered tree is green: `node scripts/audit_selftest.mjs` 0 failures, `node scripts/mutation_sweep.mjs` 41/0, `tests/plugin_compat_test.mjs` no new failures beyond E3/G9, `python3 tests/assert_artifacts.py --existing --final` exit 0, and the secret scan is clean.
+1. A hidden `tests/paused_state.md` without a user-visible `[PAUSED]` declaration in the last assistant message does NOT whitelist a silent stop; a schema-valid packet + visible `[PAUSED]` declaration does.
+2. A `Class-E` record without an explicit user approval cue in the last user message does NOT whitelist a stop; an approved record + user approval + assistant Class-E declaration does.
+3. Tool-frequency has a default high-threshold warn-only layer: ≥120 varied same-tool calls produce one advisory log entry with no abort and no prompt; the opt-in abort threshold still works.
+4. A `- seal:` line is completion evidence only when `tests/evidence_manifest.json` hashes and code fingerprint verify against the tree; tampering invalidates it; seal-only completion works.
+5. Classifier edges are closed: `output/app.html`, `src/report.json`, `Makefile`, `Dockerfile`, `src/config.json`, `db/migrate.sql` count as code under a DOC/read-only claim; `output/report.html`, `data.json`, `table.json` remain reports.
+6. W11/W12 predicates are pinned by mutation_sweep cases (DOC + output HTML / src report JSON / Makefile → C18 BAD) in addition to the selftest.
+7. The repo payload is synced, committed, and pushed (or the push failure is reported with its exact error); repo CHANGELOG has W11/W12 entries.
+8. Full harness green: selftest 0 failures, mutation sweep 0 failures, compat only E3/G9, `assert_artifacts.py --existing --final` exit 0, secret scan clean, seal VERIFIED, four copies byte-identical, FCV pass.
+9. Irreducible trust boundaries are recorded as ADRs, not left as unnamed gaps: typed assert text without a trusted host, v2 debt-only, and role-less v1 mid-task idle.
diff --git a/tests/decisions.md b/tests/decisions.md
index 758edde..600f48e 100644
--- a/tests/decisions.md
+++ b/tests/decisions.md
@@ -290,10 +290,15 @@ D-W9-8 | trigger: reviewer 1 Minor — value-blind exemptions can hide a credent
 
 D-W10-1 | trigger: baseline compat has 2 pre-existing failures (E3 stale-latch, G9 no-newline) | options: (a) block on them (b) quarantine by scope + proceed | chosen: b | why: both are known W9 baseline failures unrelated to this diff; the wave's own tests target new behavior and the compat fail-set is compared against baseline | revisit-if: E3/G9 change state or a new compat failure appears
 D-W10-2 | trigger: stop-guard positive predicate false positives on read-only/DOC/awaiting-user | options: (a) remove positive predicate (b) scope it to CODE task-file writes + explicit awaiting/read-only whitelists | chosen: b | why: silent-stop protection is still needed for CODE; absence of final-run alone is not proof of abandonment (COV-11 asymmetry), so add positive task evidence and honest exits | revisit-if: false positives persist in CODE tasks with task-file writes
 D-W10-3 | trigger: runaway ceiling counts reasoning and 64KB kills long legitimate turns | options: (a) raise only (b) exclude reasoning + raise to 256KB + reset on user turn | chosen: b | why: reasoning length is not visible-output runaway; 64KB is below strong-model long-form output; per-session fallback must reset at a user boundary | revisit-if: real runaway streams remain undetected at 256KB
 D-W10-4 | trigger: tool-frequency fires on legitimate bulk work | options: (a) remove detector (b) make it opt-in via config | chosen: b | why: tool-name frequency is not a loop signal (SOTA uses action-observation cycles / same-args dedup); opt-in preserves the incident tool without default false kills | revisit-if: an opt-in deployment reports a missed varied-args storm
 D-W10-5 | trigger: stop-guard corrective prompt offers no "already complete" exit | options: (a) keep accusatory text (b) add a short completion exit and soften state-check wording | chosen: b | why: a model that is actually complete otherwise must fabricate work or refuse; the prompt must name the legal completion action | revisit-if: models use the exit to skip genuinely incomplete work
 D-W11-1 | trigger: baseline compat has 2 pre-existing failures (E3 stale-latch, G9 no-newline) | options: (a) block on them (b) quarantine by scope + proceed | chosen: b | why: the fail-set is identical to the W10 baseline and unrelated to the stop-guard diff; every wave compares the compat fail-set against its own baseline | revisit-if: E3/G9 change state or a new compat failure appears
 D-W11-2 | trigger: stale wave2 PAUSED packet in tests/paused_state.md from a different task | options: (a) leave it (b) archive it under tests/archive/ (c) delete it | chosen: b | why: the user directive is the W11 handoff, not the wave2 capability-axis gate; archiving preserves the resume packet without letting an unrelated pause block this wave | revisit-if: the user resumes the wave2 capability-axis decision
 D-W11-3 | trigger: P0-1 final-run was self-reported text and could be forged | options: (a) keep text match (b) require corroborating assert output/bound artifact (c) require a signed seal for every completion | chosen: b | why: (c) would block projects that do not use evidence_seal, while (b) binds the claim to the command's own output without changing the evidence toolchain | revisit-if: forged assert output lines become an observed failure class (then bind to a signed run id)
 D-W11-4 | trigger: a model-writable `- seal:` line + evidence_manifest could self-attest completion | options: (a) accept verified seal (hash files + code fingerprint) (b) remove seal as final-run evidence and require the command's assert output / a bound log | chosen: b | why: the manifest is model-writable and replicate-verifying the code fingerprint in the hot guard adds cost/complexity; the wave already requires `- assert-run: assert_artifacts.py: all N checks pass`, so seal-only completion is no longer a supported shape | revisit-if: users need seal-only completion offline (then add a verified-seal helper with realpath + hashes + fingerprint)
+D-W12-1 | trigger: typed `final-run` + typed `assert_artifacts.py: all N checks pass` can still be forged together | options: (a) accept as residual (b) require a signed run id from a trusted host | chosen: a | why: without a host-held signing key or out-of-band executor, any text/artifact the agent can read it can also write; verified seal raises the cost but does not make it cryptographic. The runtime guard still catches the common silent-stop case | revisit-if: a trusted executor or signed in-toto/SLSA attestation is available
+D-W12-2 | trigger: D-W11-4 rejected seal-only completion because the manifest was unverified | options: (a) keep rejection (b) verify manifest file hashes + code fingerprint and accept seal-only | chosen: b | why: evidence_seal.py's manifest is reproducible from the tree; verifying it restores a legitimate seal-only path without accepting a model-typed `- seal:` line | revisit-if: the manifest format or fingerprint algorithm changes
+D-W12-3 | trigger: v2 has no user-role events and was debt-only | options: (a) enable v2 corrective prompts (b) keep debt-only | chosen: b | why: the whitelist (read-only/awaiting/DOC) is still weaker without user-role boundaries; a false v2 prompt costs more than a journaled debt, and Tier-2 review sees the debt | revisit-if: v2 exposes user-role events or a reliable user-turn boundary
+D-W12-4 | trigger: role-less v1 mid-task idle can lose an incomplete-stop prompt | options: (a) preserve write evidence across idle (cross-task false negatives) (b) reset at idle (mid-task false negative) | chosen: b | why: cross-task false negatives are a security bypass; a mid-task idle with no later write is a rarer residual and remains journaled/visible in the log | revisit-if: a v1 host exposes a task boundary without user roles
+D-W12-5 | trigger: repo push is a deploy/release action | options: (a) local commit only (b) commit + push to origin/main | chosen: b | why: the user explicitly asked to clear all remaining items, which includes the repo publish leftover; push is limited to the skill payload + bilingual changelog, no force, no unrelated eval workspace files | revisit-if: the push is rejected or the remote diverged
diff --git a/tests/evidence_manifest.json b/tests/evidence_manifest.json
index 040d230..b687a5e 100644
--- a/tests/evidence_manifest.json
+++ b/tests/evidence_manifest.json
@@ -1,5 +1,5 @@
 {
- "code_fingerprint": "9bfda539a7fe4c122e293027965216c3175aa9e4c1d4d378fb0ed000ab9724fa",
+ "code_fingerprint": "b7cfcdb4f94c5fff58321de340ceb3ba9397b48df2183840bdcc9f98fdc5b24b",
  "files": {},
  "version": 1
 }
\ No newline at end of file
diff --git a/tests/fcv_brief.md b/tests/fcv_brief.md
index 0dcf673..a9e7b93 100644
--- a/tests/fcv_brief.md
+++ b/tests/fcv_brief.md
@@ -1,28 +1,30 @@
-# FCV brief — W11 stop-guard blind spots (fresh-context verification)
+# FCV brief — W12 leftover closure (fresh-context verification)
 
-You are a fresh-context verifier. Do NOT read the implementation reasoning or the review files. Re-run the commands below from the project root and answer each acceptance criterion with pass/fail + the observed output. Do not edit any file.
+You are a fresh-context verifier. Do NOT read the implementation reasoning or review files. Re-run the commands below from the project root and answer each acceptance criterion with pass/fail + observed output. Do not edit any file except the report.
 
 Project root: `/Users/logan/Documents/DEV/SKILLS/vibeweaver`
 
 ## Acceptance criteria
-Read `tests/acceptance.md` (10 numbered criteria). For each criterion, state `criterion #N: PASS|FAIL — evidence: <observed command/output or file:line>`.
+Read `tests/acceptance.md` (9 numbered criteria). For each criterion state `criterion #N: PASS|FAIL — evidence: <observed command/output or file:line>`.
 
 ## Exact commands to re-run
-1. `node scripts/audit_selftest.mjs` — expect `fixture checks: 503, failures: 0, skipped: 1`, exit 0.
-2. `node scripts/mutation_sweep.mjs` — expect `41 passed, 0 failed`, exit 0.
-3. `node tests/plugin_compat_test.mjs` — expect `69/71 passed`, with only `E3` and `G9` failing (pre-existing), exit 1 acceptable.
+1. `node scripts/audit_selftest.mjs` — expect `fixture checks: 520, failures: 0, skipped: 1`, exit 0.
+2. `node scripts/mutation_sweep.mjs` — expect `44 passed, 0 failed`, exit 0.
+3. `node tests/plugin_compat_test.mjs` — expect `69/71`, only `E3`/`G9` failing, exit 1 acceptable.
 4. `python3 tests/assert_artifacts.py --existing --final` — expect exit 0 and `assert_artifacts.py: all 30 checks pass`.
 5. `python3 scripts/scan_secrets.py --all .` — expect `clean`, exit 0.
 6. `python3 scripts/evidence_seal.py --check` — expect `seal VERIFIED`, exit 0.
-7. `test ! -e tests/working_note.md` — expect success (working note distilled/deleted).
+7. `test ! -e tests/working_note.md` — expect success.
 8. `wc -c SKILL.md COMPLETION_GATE.md VERIFICATION_UPGRADES.md TESTING_PROTOCOLS.md` — expect SKILL < 49000, companions <= 45000.
-9. Inspect `tests/verification_log.md` last task block: it must contain `- class: CODE`, at least one `- iter` line, `- assert-run: assert_artifacts.py: all 30 checks pass`, and `- final-run: --final — pass=30/fail=0`.
+9. Inspect `tests/verification_log.md` last task block: `- class: CODE`, at least one `- iter` line, `- assert-run: assert_artifacts.py: all 30 checks pass`, `- final-run: --final — pass=30/fail=0`.
 10. `cmp` the changed payload files against the three local copies:
     `SKILL.md`, `COMPLETION_GATE.md`, `VERIFICATION_UPGRADES.md`, `vibeweaver-audit.js`, `scripts/vibeweaver-audit-core.js`, `scripts/audit_selftest.mjs`, `scripts/mutation_sweep.mjs`
-    against `$HOME/.config/opencode/skills/vibeweaver`, `/Users/logan/Documents/DEV/SKILLS/open-source/vibeweaver`, `/Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/vibeweaver`; expect all identical. Also compare the audit plugin with `$HOME/.config/opencode/plugins/vibeweaver-audit.js`.
+    against `$HOME/.config/opencode/skills/vibeweaver`, `/Users/logan/Documents/DEV/SKILLS/open-source/vibeweaver`, `/Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/vibeweaver`; expect identical. Compare the audit plugin with `$HOME/.config/opencode/plugins/vibeweaver-audit.js`.
+11. `git -C /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo rev-list --left-right --count origin/main...main` — expect `0 0`; `git -C ... log --oneline -1` shows the W9–W12 release; `grep -n "W9–W12" CHANGELOG.md CHANGELOG_zh.md` in the repo.
+12. `git status --short` in the dev tree — expect clean (except the report you write).
 
-## Files changed (for scope)
-Run `git diff --stat 99ec5d9..HEAD` and report the list; `git status --short` must show only expected untracked evidence.
+## Files changed (scope)
+Run `git diff --stat 092eb1f..HEAD` and report the list.
 
 ## Report
-Write your report to `tests/w11/fcv_report.md` (you may write this one file). Include: command → observed output/exit, criterion verdicts, any mismatch, and a final `FCV: pass` or `FCV: fail`.
+Write your report to `tests/w12/fcv_report.md` (you may write this one file). Include command → observed output/exit, criterion verdicts, any mismatch, and a final `FCV: pass` or `FCV: fail`.
diff --git a/tests/verification_log.md b/tests/verification_log.md
index 691a6b6..89d2bbd 100644
--- a/tests/verification_log.md
+++ b/tests/verification_log.md
@@ -119,10 +119,29 @@
 - iter 10 PASS: criteria #1-#9 | evidence: `node scripts/audit_selftest.mjs` 483/0 (1 skipped) (`tests/w11/green19-selftest.log`); `node scripts/mutation_sweep.mjs` 41/0 (`tests/w11/green9-sweep.log`); compat 69/71 same E3/G9 fail-set (`tests/w11/green7-compat.log`); new pins T27c17d/T27c77-82/T27e57-63
 - iter 11 FAIL (A4.9 scoped re-review 4): criteria #1-#9 | diagnosis: report-path html branch still exempted any `.html` under output/ (code UI hidden); `DATA_REPORT_NAME_RE` was path-blind (src/data.json); v1 assistant-only host scanned only the last message (late gate + Done lost); Task+Notes appended only when the Task block had neither final-run nor assert-run; `endsProceed` accepted uncued narrative questions; seal-only was still rejected without an explicit decision; acceptance #10 evidence pending. Fixed: report-name-only html exemption, config-name rejection under report paths, data-report names require non-code dirs, v1 no-user gate scans the turn message set with an inLast/seq split, Task+Notes condition keys on final-run, proceed cues require a second-person/modal context, seal-only decision recorded as ADR D-W11-4, B12 text says assert output/bound artifact
 - iter 12 PASS: criteria #1-#9 | evidence: `node scripts/audit_selftest.mjs` 495/0 (1 skipped) (`tests/w11/green21-selftest.log`); `node scripts/mutation_sweep.mjs` 41/0 (`tests/w11/green10-sweep.log`); compat 69/71 same E3/G9 fail-set (`tests/w11/green8-compat.log`); new pins T27c17e/T27c83-86/T27e64-70
 - iter 13 FAIL (A4.9 scoped re-review 5): criteria #1-#5/#6 | diagnosis: `REPORT_NAME_RE` was path-blind (src/report.json/src/analysis.json/src/report.html hidden), `inCodeDir` missed server/internal/core/services, extensionless build files (Makefile/Dockerfile/go.mod) were not code, and a trailing Notes final-run could authenticate a Task block (the selector appended any tail evidence). Fixed: report names require `!inCodeDir`, code-dir list expanded, extensionless build files + lock/config names added, `currentEvidenceBlock` no longer appends tail evidence (Notes final-run is NOT completion evidence; contract says current task block), read-only `alter/update/delete`, data name table/numbers, Chinese subject proceed cue, `cp -t/path` attached
 - iter 14 PASS: criteria #1-#9 | evidence: `node scripts/audit_selftest.mjs` 503/0 (1 skipped) (`tests/w11/green22-selftest.log`); `node scripts/mutation_sweep.mjs` 41/0 (`tests/w11/green11-sweep.log`); compat 69/71 same E3/G9 fail-set (`tests/w11/green9-compat.log`); new pins T27c87-89/T27e71-75
 - review-adjudication (cap=5): all Critical/Important findings from five scoped rounds fixed or explicitly ruled. Rulings: (a) `- seal:` alone is not completion evidence (D-W11-4; assert-run or bound log required); (b) trailing `## Notes` completion evidence is ignored — the canonical contract is the current task block; (c) `src/metrics.json`/`src/audit.json` remain code (conservative; a data layer under src is not a report); (d) `build the app` remains implementation (only `build the project` is a verification action); (e) mutation_sweep has no new W11 mutants — new predicates are pinned by 503 selftest checks; no further review round is licensed (cap=5)
 - iter 15 PASS: criteria #10 (final evidence) | evidence: `tests/w11/final-build.log` 503/0 + 41/0 + compat 69/71; `tests/w11/final-assert.log` / `final-assert2.log` exit 0, `assert_artifacts.py: all 30 checks pass`; `scan-all-final.log` clean; `seal-check.log` seal VERIFIED; `sync-check.log` clean; 7 payload files byte-identical to 3 copies + installed plugin; FCV attempt 1 FAIL (HEAD 4118274 had only 495 checks; final fixes uncommitted) preserved as `tests/w11/fcv_report_attempt1_fail.md`
 - final-fresh-run: HEAD 06816e5 — selftest 503/0 (1 skipped), sweep 41/0, compat 69/71 (E3/G9 pre-existing) (`tests/w11/final-fresh-build.log`); assert 30/0 (`tests/w11/final-fresh-assert.log`); seal VERIFIED
 - assert-run: assert_artifacts.py: all 30 checks pass (exit 0) — `tests/w11/final-assert.log`
 - final-run: --final — pass=30/fail=0
+
+## W12 — W11 leftover closure (2026-10-19)
+
+- class: CODE — basis: stop-guard pause/Class-E wiring, loop-guard warn layer, seal-attestation verifier, classifier; Lane L (≥3 files, behavior-semantic)
+- oracle: project-tests (selftest harness + mutation sweep are the project's executable acceptance tests)
+- working-note: created `tests/working_note.md` — W12 leftover ledger
+- working-note: updated after paused/Class-E, warn-only, seal attestation, classifier and mutation fixes
+- Baseline verified GREEN — `bash script/linux/project_build.sh` at 092eb1f: selftest 503/0 (1 skipped), mutation sweep 41/0; compat 69/71 with E3/G9 pre-existing (`tests/w12/baseline-build.log`)
+- oracle: project-tests (selftest harness + mutation sweep)
+- test-change: `scripts/audit_selftest.mjs` — W12 adds paused/Class-E validators + T27e76-80 (hidden/visible/malformed/approved), T35d3 warn-only, T44a-c real-seal/tamper; no assertion weakened
+- test-change: `scripts/mutation_sweep.mjs` — W12 adds W11-doc-output-html / W11-doc-src-report-json / W11-doc-makefile C18 cases (41→44)
+- iter 1 FAIL (RED): criteria #1-#4 | diagnosis: pre-W12 code has no `pausedPacketValid`/`classERecordValid`/`verifyEvidenceManifest`, so the new harness aborts with `TypeError: pausedPacketValid is not a function`; T44 reports `helper-missing` / `unbound-final-run` (`tests/w12/red-selftest.log`)
+- iter 2 PASS: criteria #1-#8 | evidence: `node scripts/audit_selftest.mjs` 520/0 (1 skipped) (`tests/w12/green3-selftest.log`); `node scripts/mutation_sweep.mjs` 44/0 (`tests/w12/green1-sweep.log`); compat 69/71 same E3/G9 (`tests/w12/green1-compat.log`); T44 real seal verified + tamper invalidated
+- review-adjudication (W12): paused/Class-E visibility, warn-only coverage, verified seal, classifier edges and mutation variants implemented; irreducible boundaries recorded D-W12-1..D-W12-5 (typed assert text, v2 debt-only, role-less v1 mid-task idle, repo push authorization, verified seal supersedes D-W11-4)
+- working-note: distilled into `memory/fix_w12_leftover_closure.md` + this log; deleted before the final gate (§A7.15)
+- iter 3 PASS: criteria #8-#9 (final evidence + repo publish) | evidence: `tests/w12/final-fresh-build.log` 520/0 + 44/0 + compat 69/71; `tests/w12/final-fresh-assert.log` 30/30; `tests/w12/scan-all.log` clean; `tests/w12/seal-check.log` VERIFIED; `tests/w12/fcv_report.md` FCV: pass; repo `origin/main...main = 0 0` at release 1894d0a
+- final-fresh-run: HEAD 56c57bc — selftest 520/0 (1 skipped), sweep 44/0, compat 69/71 (E3/G9 pre-existing) (`tests/w12/final-fresh-build.log`); assert 30/0 (`tests/w12/final-fresh-assert.log`)
+- assert-run: assert_artifacts.py: all 30 checks pass (exit 0) — `tests/w12/final-assert.log`
+- final-run: --final — pass=30/fail=0
diff --git a/tests/w12/baseline-build.log b/tests/w12/baseline-build.log
new file mode 100644
index 0000000..da1c15f
--- /dev/null
+++ b/tests/w12/baseline-build.log
@@ -0,0 +1,667 @@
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792401331468,"bad":1} flagged=1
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
+PASS  T27c17d a trailing Notes final-run is NOT completion evidence for a Task block — ## Task: t
+- class: CODE — logic
+- iter 1 PASS: x
+
+PASS  T27c17e a Notes final-run cannot complete a Task block with only assert-run — ## Task: t
+- assert-run: assert_artifacts.py: all 3 checks pass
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
+PASS  T27c71 read-only detector: 'Do not modify the code.' is read-only — true
+PASS  T27c72 read-only detector: 'update the file' is a document action — true
+PASS  T27c73 read-only detector: 'build a report table' is a document action — true
+PASS  T27c74 awaiting detector: "It's done. Continue?" is a nudge — false
+PASS  T27c75 awaiting detector: '"Done." Continue?' is a nudge — false
+PASS  T27c76 awaiting detector: 'Can we do better?' is not a proceed request — false
+PASS  T27c77 read-only detector: 'Do not touch the code.' is read-only — true
+PASS  T27c78 read-only detector: 'Do not modify files.' is read-only — true
+PASS  T27c79 read-only detector: 'build the project' is a verification action — true
+PASS  T27c80 awaiting detector: 'It is done. Continue?' is a nudge — false
+PASS  T27c81 awaiting detector: mid-sentence quoted Done is a nudge — false
+PASS  T27c82 awaiting detector: 'Could we proceed?' is awaiting — true
+PASS  T27c83 awaiting detector: 'The test will proceed?' is narrative — false
+PASS  T27c84 awaiting detector: 'I cannot proceed?' is narrative — false
+PASS  T27c85 awaiting detector: 'This should proceed?' is narrative — false
+PASS  T27c86 awaiting detector: 'The build will continue?' is narrative — false
+PASS  T27c87 read-only detector: 'Do not alter the code.' is read-only — true
+PASS  T27c88 awaiting detector: '这个流程可以继续吗？' is awaiting — true
+PASS  T27c89 read-only detector: 'Do not update the code.' is read-only — true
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792401334386,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T09:15:34.386Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+PASS  T27e47 an unrelated delta after the write does not re-stamp the early gate — prompts=1
+PASS  T27e48 a later class line in the SAME block cannot relicense CODE — prompts=1
+PASS  T27e49 DOC claim + src/config.json → prompt — prompts=1
+PASS  T27e50 DOC claim + db/migrate.sql → prompt — prompts=1
+PASS  T27e51 read-only audit + findings.json report → no prompt — prompts=0
+PASS  T27e52 redirect AFTER the heredoc marker is observed — prompts=1
+PASS  T27e53 no-space redirect is observed — prompts=1
+PASS  T27e54 DOC + output/report.html → no prompt — prompts=0
+PASS  T27e55 multi-source cp to /tmp is not a project write — prompts=0
+PASS  T27e57 DOC claim + output/app.ts → prompt (report path does not hide code) — prompts=1
+PASS  T27e58 DOC claim + reports/parser.py → prompt — prompts=1
+PASS  T27e59 read-only instruction + output/app.ts → prompt — prompts=1
+PASS  T27e60 read-only audit + data.json report → no prompt — prompts=0
+PASS  T27e61 cp -t directory target is outside the project → no prompt — prompts=0
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+PASS  T27e62 no-user host: early gate + write → prompt — prompts=1
+PASS  T27e63 no-user host: gate after the write (last message) → no prompt — prompts=0
+PASS  T27e64 no-user host: gate after the write, then a final Done message → no prompt — prompts=0
+PASS  T27e65 DOC claim + output/app.html → prompt — prompts=1
+PASS  T27e66 DOC claim + output/config.json → prompt — prompts=1
+PASS  T27e67 DOC claim + reports/schema.json → prompt — prompts=1
+PASS  T27e68 DOC claim + src/data.json → prompt — prompts=1
+PASS  T27e69 cp --target-directory space form is outside the project → no prompt — prompts=0
+PASS  T27e70 cp -rt directory target is outside the project → no prompt — prompts=0
+PASS  T27e71 DOC claim + src/report.json → prompt (report name inside code dir) — prompts=1
+PASS  T27e72 DOC claim + Makefile → prompt — prompts=1
+PASS  T27e73 DOC claim + Dockerfile → prompt — prompts=1
+PASS  T27e74 read-only audit + table.json report → no prompt — prompts=0
+PASS  T27e75 cp attached -t target is outside the project → no prompt — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792401334671,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=1 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e44 v2 old completed block does not exempt a new task → debt — debt=[{"ts":1792401334922,"sessionID":"ses_v2old","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e45 v2 bash redirect write → debt — debt=[{"ts":1792401335005,"sessionID":"ses_v2bash","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-stopguard] info: false-stop episode (euphemism: 上下文快耗尽) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e46 old v2 gate does not suppress a later euphemism debt — debt=[{"ts":1792401335189,"sessionID":"ses_v2gateold","kind":"euphemism","match":"上下文快耗尽","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e56 v2 gate followed by a final Done message stays complete (no debt) — debt=[]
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792401335426,"bad":9}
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
+PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=1 (expect "" fast)
+PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"
+
+=== SUMMARY ===
+fixture checks: 503, failures: 0, skipped: 1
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
+PASS  F3-audit-v2: v2 events feed observation; idle runs audit and writes tests/gate_audit.md — report=5132B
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
diff --git a/tests/w12/fcv_report.md b/tests/w12/fcv_report.md
new file mode 100644
index 0000000..4e20a2d
--- /dev/null
+++ b/tests/w12/fcv_report.md
@@ -0,0 +1,249 @@
+# FCV report — W12 leftover closure (fresh-context verification)
+
+Verifier: fresh-context subagent (no access to implementation reasoning or review files).
+Project root: `/Users/logan/Documents/DEV/SKILLS/vibeweaver`
+HEAD at verification: `8042fd3 fix(w12): close W11 leftovers — visible pause/Class-E, warn-only frequency, verified seal, classifier edges`
+Date: 2026-10-19
+
+## Commands re-run (observed output + exit code)
+
+### 1. `node scripts/audit_selftest.mjs`
+
+Tail observed:
+
+```
+=== SUMMARY ===
+fixture checks: 520, failures: 0, skipped: 1
+EXIT:0
+```
+
+Exit code: 0. Matches expectation (520 / 0 / 1).
+
+### 2. `node scripts/mutation_sweep.mjs`
+
+Tail observed:
+
+```
+=== MUTATION SWEEP: 44 passed, 0 failed ===
+EXIT:0
+```
+
+Exit code: 0. Matches expectation (44 / 0).
+
+### 3. `node tests/plugin_compat_test.mjs`
+
+Tail observed:
+
+```
+=== COMPAT HARNESS: 69/71 passed, 2 failed ===
+EXIT:1
+```
+
+The two failures are exactly:
+
+```
+FAIL  E3-audit-v1: stale (other-session) latch auto-releases on write — blocked
+FAIL  G9-loopguard-v1: no-newline x3 clean, x4 fires, short-token super-period fires, JSX x3 + punctuation clean — x3=0 x4=0 very=1 div=0 punct=0
+```
+
+Exit code: 1 (acceptable per brief). Matches expectation (69/71, only E3/G9).
+
+### 4. `python3 tests/assert_artifacts.py --existing --final`
+
+Observed:
+
+```
+profile: library — service lifecycle N/A (group 5 skipped); UI N/A
+class: CODE — log: - class: CODE — basis: stop-guard pause/Class-E wiring, loop-guard warn laye
+assert_artifacts.py: all 30 checks pass (exit 0)
+EXIT:0
+```
+
+Exit code: 0. Matches expectation.
+
+### 5. `python3 scripts/scan_secrets.py --all .`
+
+Observed:
+
+```
+scan_secrets.py: clean (named check: aws/github/slack/ai-keys/pem/jwt/generic-credential)
+EXIT:0
+```
+
+Exit code: 0. Matches expectation.
+
+### 6. `python3 scripts/evidence_seal.py --check`
+
+Observed:
+
+```
+evidence_seal.py: seal VERIFIED
+EXIT:0
+```
+
+Exit code: 0. Matches expectation.
+
+### 7. `test ! -e tests/working_note.md`
+
+Observed: no output; `EXIT:0`. Matches expectation (file absent).
+
+### 8. `wc -c SKILL.md COMPLETION_GATE.md VERIFICATION_UPGRADES.md TESTING_PROTOCOLS.md`
+
+Observed:
+
+```
+   48993 SKILL.md
+   44992 COMPLETION_GATE.md
+   44963 VERIFICATION_UPGRADES.md
+   45000 TESTING_PROTOCOLS.md
+  183948 total
+EXIT:0
+```
+
+SKILL.md 48,993 < 49,000; the three companions are 44,992 / 44,963 / 45,000, all <= 45,000. Matches expectation.
+
+### 9. `tests/verification_log.md` — last task block
+
+Observed (last block, `## W12 — W11 leftover closure (2026-10-19)`):
+
+```
+- class: CODE — basis: stop-guard pause/Class-E wiring, loop-guard warn layer, seal-attestation verifier, classifier; Lane L (≥3 files, behavior-semantic)
+...
+- iter 1 FAIL (RED): criteria #1-#4 | diagnosis: pre-W12 code has no `pausedPacketValid`/`classERecordValid`/`verifyEvidenceManifest`, ...
+- iter 2 PASS: criteria #1-#8 | evidence: ...
+- assert-run: assert_artifacts.py: all 30 checks pass (exit 0) — `tests/w12/final-assert.log`
+- final-run: --final — pass=30/fail=0
+```
+
+Present: `- class: CODE`, two `- iter` lines, the exact `- assert-run` line, and the exact `- final-run` line. Matches expectation.
+
+### 10. `cmp` payload files against three local copies
+
+Files compared: `SKILL.md`, `COMPLETION_GATE.md`, `VERIFICATION_UPGRADES.md`, `vibeweaver-audit.js`, `scripts/vibeweaver-audit-core.js`, `scripts/audit_selftest.mjs`, `scripts/mutation_sweep.mjs`.
+
+Observed (all seven files, all three destinations):
+
+```
+DIR /Users/logan/.config/opencode/skills/vibeweaver
+  SAME SKILL.md
+  SAME COMPLETION_GATE.md
+  SAME VERIFICATION_UPGRADES.md
+  SAME vibeweaver-audit.js
+  SAME scripts/vibeweaver-audit-core.js
+  SAME scripts/audit_selftest.mjs
+  SAME scripts/mutation_sweep.mjs
+DIR /Users/logan/Documents/DEV/SKILLS/open-source/vibeweaver
+  SAME ... (same 7/7)
+DIR /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/vibeweaver
+  SAME ... (same 7/7)
+PLUGIN
+  SAME
+```
+
+Plugin comparison: `vibeweaver-audit.js` is byte-identical to `$HOME/.config/opencode/plugins/vibeweaver-audit.js`. All copies byte-identical; no diffs, no missing files.
+
+### 11. Repo sync / release / changelog
+
+Observed:
+
+```
+$ git -C /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo rev-list --left-right --count origin/main...main
+0	0
+$ git -C ... log --oneline -1
+1894d0a release: W9-W12 hardening waves (stop-guard blind spots, verified seal, warn-only tool frequency)
+$ grep -n "W9–W12" CHANGELOG.md CHANGELOG_zh.md
+CHANGELOG.md:5:## 2026-10-19: W9–W12 — signal hygiene and stop-guard blind-spot closure
+CHANGELOG_zh.md:5:## 2026-10-19：W9–W12 — 信号卫生与 stop-guard 盲区收口
+```
+
+`rev-list` reports 0 ahead / 0 behind; the release commit is the W9–W12 release; both bilingual changelogs carry the W11/W12 entry. Matches expectation.
+
+### 12. `git status --short` in the dev tree
+
+Observed before writing this report:
+
+```
+ M tests/fcv_brief.md
+STATUS_EXIT:0
+```
+
+This is **not** literally clean. The sole entry is `tests/fcv_brief.md`; no implementation or payload file is modified/untracked. Details in “Mismatches” below. After this report is written, `?? tests/w12/fcv_report.md` will also appear (allowed by the brief).
+
+## Acceptance criteria verdicts
+
+`criterion #1: PASS` — evidence: `node scripts/audit_selftest.mjs` exit 0; `PASS T27e76 hidden paused file (no [PAUSED] declaration) → prompt — prompts=1`; `PASS T27e77 valid paused packet + visible [PAUSED] → no prompt — prompts=0`; supporting pins `T27c90–T27c94` (schema-valid packet / missing state / one option / `[PAUSED]` visible / bare file text hidden).
+
+`criterion #2: PASS` — evidence: same run; `PASS T27e79 Class-E file without user approval text → prompt — prompts=1`; `PASS T27e80 Class-E file + user approval + assistant declaration → no prompt — prompts=0`; supporting pins `T27c95–T27c97` (approved line valid / unapproved invalid / user approval cue accepted).
+
+`criterion #3: PASS` — evidence: `PASS T35d3 130 varied reads default -> warn-only (no abort, no prompt) — abort=0 prompts=0 warned=true`; `PASS T35d2 opt-in loopGuardToolFrequencyMin=20 -> 45-call incident shape gets one intervention — abort=1 prompts=1`. The warn layer is one journal line per session (`vibeweaver-audit.js:689` `toolFreqWarned`; `vibeweaver-audit.js:1013–1026` logs once and sets the flag), and the opt-in abort threshold still fires.
+
+`criterion #4: PASS` — evidence: `PASS T44a real evidence_seal.py manifest verifies (files + code fingerprint) — {"ok":true,"reason":"verified","manifestMtime":...}`; `PASS T44b seal-only completion is trusted after verification — {"trusted":true,"reason":"verified-seal"}`; `PASS T44c tampered code fingerprint invalidates the seal — {"ok":false,"reason":"code-fingerprint"} / {"trusted":false,"reason":"unbound-final-run"}`. Independent `python3 scripts/evidence_seal.py --check` → `seal VERIFIED` exit 0; committed `- seal:` is supported while a tampered fingerprint is rejected.
+
+`criterion #5: PASS` — evidence from the selftest run:
+- code under DOC claim: `T27e65` output/app.html → prompt; `T27e71` src/report.json → prompt; `T27e72` Makefile → prompt; `T27e73` Dockerfile → prompt; `T27e49` src/config.json → prompt; `T27e50` db/migrate.sql → prompt (all `prompts=1`).
+- remain reports: `T27e54` DOC + output/report.html → no prompt; `T27e60` read-only + data.json → no prompt; `T27e74` read-only + table.json → no prompt (all `prompts=0`).
+- read-only invalidation by code write: `T27e59` read-only + output/app.ts → prompt; `T27e42` DOC + src/app.html → prompt.
+
+`criterion #6: PASS` — evidence: `node scripts/mutation_sweep.mjs` exit 0, `=== MUTATION SWEEP: 44 passed, 0 failed ===`, including `PASS W11-doc-output-html -> C18 BAD`, `PASS W11-doc-src-report-json -> C18 BAD`, `PASS W11-doc-makefile -> C18 BAD`. These pin the same predicates the selftest exercises.
+
+`criterion #7: PASS` — evidence: `rev-list --left-right --count origin/main...main` → `0 0`; repo HEAD `1894d0a release: W9-W12 hardening waves ...`; `grep -n "W9–W12"` hits `CHANGELOG.md:5` and `CHANGELOG_zh.md:5`; the repo payload copy is byte-identical to the dev tree (command 10). (Repo `git status` also shows pre-existing modified **submodule content** under `vibeweaver-eval/workspace/...`; no payload file is dirty.)
+
+`criterion #8: PASS` — evidence: selftest `520, failures: 0, skipped: 1` exit 0; mutation sweep `44 passed, 0 failed` exit 0; compat `69/71` with only E3/G9 failing exit 1; `assert_artifacts.py: all 30 checks pass (exit 0)`; secret scan `clean` exit 0; `seal VERIFIED` exit 0; all 7 payload files byte-identical across all 4 copies (dev + system skills + open-source + repo) and the installed audit plugin identical; this FCV report exists.
+
+`criterion #9: PASS` — evidence: `tests/decisions.md` last section records the three named boundaries as ADRs: `D-W12-1 | trigger: typed final-run + typed assert_artifacts.py ... can still be forged together | chosen: a` (typed assert text without a trusted host); `D-W12-3 | trigger: v2 has no user-role events and was debt-only | chosen: b` (v2 debt-only); `D-W12-4 | trigger: role-less v1 mid-task idle can lose an incomplete-stop prompt | chosen: b` (role-less v1 mid-task idle). D-W12-2/D-W12-5 additionally record the verified-seal and push rulings.
+
+## Files changed (scope) — `git diff --stat 092eb1f..HEAD`
+
+```
+ CHANGELOG.md                           |  21 +
+ COMPLETION_GATE.md                     |   2 +-
+ SKILL.md                               |   2 +-
+ VERIFICATION_UPGRADES.md               |   4 +-
+ docs/PLAN.md                           |  44 +++
+ memory/MEMORY.md                       |   1 +
+ memory/fix_loopguard_blindspots_w11.md |   8 +-
+ memory/fix_w12_leftover_closure.md     |  43 +++
+ scripts/audit_selftest.mjs             |  72 +++-
+ scripts/mutation_sweep.mjs             |  41 ++
+ scripts/vibeweaver-audit-core.js       |  78 ++++
+ tests/acceptance.md                    |  21 +-
+ tests/decisions.md                     |   5 +
+ tests/evidence_manifest.json           |   2 +-
+ tests/verification_log.md              |  17 +
+ tests/w12/baseline-build.log           | 667 ++++++++++++++++++++++++++++++++
+ tests/w12/final-assert.log             |   3 +
+ tests/w12/final-assert2.log            |   3 +
+ tests/w12/final-build.log              | 687 +++++++++++++++++++++++++++++++++
+ tests/w12/green1-compat.log            |  85 ++++
+ tests/w12/green1-selftest.log          |  17 +
+ tests/w12/green1-sweep.log             |  46 +++
+ tests/w12/green2-selftest.log          | 558 ++++++++++++++++++++++++++
+ tests/w12/green2-sweep.log             |  46 +++
+ tests/w12/green3-selftest.log          | 556 ++++++++++++++++++++++++++
+ tests/w12/green4-selftest.log          | 556 ++++++++++++++++++++++++++
+ tests/w12/red-selftest.log             | 325 ++++++++++++++++++++++++
+ tests/w12/scan-all.log                 |   1 +
+ tests/w12/scan-diff.log                |   1 +
+ tests/w12/seal-check.log               |   1 +
+ tests/w12/seal.log                     |   1 +
+ vibeweaver-audit.js                    |  35 +-
+ 32 files changed, 3924 insertions(+), 25 deletions(-)
+```
+
+## Mismatches / observations
+
+1. **Command 12 (dev-tree cleanliness) is not met literally.** Observed ` M tests/fcv_brief.md`. Investigation of the file (not modified by this verifier):
+   - mtime `2026-10-19T17:23:27`, while HEAD `8042fd3` was committed `2026-10-19T17:23:22` (5 s earlier);
+   - `git diff -- tests/fcv_brief.md` shows only the W11→W12 brief rewrite (this verifier's input), not implementation content;
+   - it is not in `git diff --stat 092eb1f..HEAD` and is not one of the payload files in command 10.
+   No implementation/payload file is dirty. This is a verification-harness artifact, not an acceptance-criterion failure; it should be committed together with this report in the final evidence commit.
+
+2. **Repo `git status --short`** (informational, not part of the dev-tree check) shows only lowercase-`m` modified submodule content under `vibeweaver-eval/workspace/iteration-1/runs/...`. No payload file in `vibeweaver-repo/vibeweaver` is dirty, and the branch is `0 0` versus `origin/main`.
+
+3. **All claimed harness numbers were reproduced exactly** (520/0/1, 44/0, 69/71 E3+G9, 30/30, clean, VERIFIED). No over-claim or fabricated output was found.
+
+## Verdict
+
+All nine acceptance criteria (`tests/acceptance.md` #1–#9) are **PASS**. All payload/copy/self-test/seal checks match the brief. The only mismatch is the auxiliary dev-tree cleanliness check, whose sole entry is the uncommitted W12 verifier brief itself (not a payload or implementation file).
+
+**FCV: pass**
diff --git a/tests/w12/final-assert.log b/tests/w12/final-assert.log
new file mode 100644
index 0000000..9429ee3
--- /dev/null
+++ b/tests/w12/final-assert.log
@@ -0,0 +1,3 @@
+profile: library — service lifecycle N/A (group 5 skipped); UI N/A
+class: CODE — log: - class: CODE — basis: stop-guard pause/Class-E wiring, loop-guard warn laye
+assert_artifacts.py: all 30 checks pass (exit 0)
diff --git a/tests/w12/final-assert2.log b/tests/w12/final-assert2.log
new file mode 100644
index 0000000..9429ee3
--- /dev/null
+++ b/tests/w12/final-assert2.log
@@ -0,0 +1,3 @@
+profile: library — service lifecycle N/A (group 5 skipped); UI N/A
+class: CODE — log: - class: CODE — basis: stop-guard pause/Class-E wiring, loop-guard warn laye
+assert_artifacts.py: all 30 checks pass (exit 0)
diff --git a/tests/w12/final-build.log b/tests/w12/final-build.log
new file mode 100644
index 0000000..45eca48
--- /dev/null
+++ b/tests/w12/final-build.log
@@ -0,0 +1,687 @@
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
+PASS  T11 SKILL.md stays under cap — 48993B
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792401770120,"bad":1} flagged=1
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
+PASS  T44a real evidence_seal.py manifest verifies (files + code fingerprint) — {"ok":true,"reason":"verified","manifestMtime":1792401772945}
+PASS  T44b seal-only completion is trusted after verification — {"trusted":true,"reason":"verified-seal"}
+PASS  T44c tampered code fingerprint invalidates the seal — {"ok":false,"reason":"code-fingerprint"} / {"trusted":false,"reason":"unbound-final-run"}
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
+PASS  T27c17d a trailing Notes final-run is NOT completion evidence for a Task block — ## Task: t
+- class: CODE — logic
+- iter 1 PASS: x
+
+PASS  T27c17e a Notes final-run cannot complete a Task block with only assert-run — ## Task: t
+- assert-run: assert_artifacts.py: all 3 checks pass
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
+PASS  T27c71 read-only detector: 'Do not modify the code.' is read-only — true
+PASS  T27c72 read-only detector: 'update the file' is a document action — true
+PASS  T27c73 read-only detector: 'build a report table' is a document action — true
+PASS  T27c74 awaiting detector: "It's done. Continue?" is a nudge — false
+PASS  T27c75 awaiting detector: '"Done." Continue?' is a nudge — false
+PASS  T27c76 awaiting detector: 'Can we do better?' is not a proceed request — false
+PASS  T27c77 read-only detector: 'Do not touch the code.' is read-only — true
+PASS  T27c78 read-only detector: 'Do not modify files.' is read-only — true
+PASS  T27c79 read-only detector: 'build the project' is a verification action — true
+PASS  T27c80 awaiting detector: 'It is done. Continue?' is a nudge — false
+PASS  T27c81 awaiting detector: mid-sentence quoted Done is a nudge — false
+PASS  T27c82 awaiting detector: 'Could we proceed?' is awaiting — true
+PASS  T27c83 awaiting detector: 'The test will proceed?' is narrative — false
+PASS  T27c84 awaiting detector: 'I cannot proceed?' is narrative — false
+PASS  T27c85 awaiting detector: 'This should proceed?' is narrative — false
+PASS  T27c86 awaiting detector: 'The build will continue?' is narrative — false
+PASS  T27c87 read-only detector: 'Do not alter the code.' is read-only — true
+PASS  T27c88 awaiting detector: '这个流程可以继续吗？' is awaiting — true
+PASS  T27c89 read-only detector: 'Do not update the code.' is read-only — true
+PASS  T27c90 paused packet: schema-valid packet is valid — fixture
+PASS  T27c91 paused packet: missing state is invalid — missing-state
+PASS  T27c92 paused packet: one option is invalid — one-option
+PASS  T27c93 paused declaration: [PAUSED] is visible — visible
+PASS  T27c94 paused declaration: bare file text is not a declaration — hidden
+PASS  T27c95 Class-E record: approved line is valid — approved
+PASS  T27c96 Class-E record: unapproved line is invalid — unapproved
+PASS  T27c97 Class-E user approval: 批准 is accepted — approved-text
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792401773060,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T09:22:53.060Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+PASS  T27e47 an unrelated delta after the write does not re-stamp the early gate — prompts=1
+PASS  T27e48 a later class line in the SAME block cannot relicense CODE — prompts=1
+PASS  T27e49 DOC claim + src/config.json → prompt — prompts=1
+PASS  T27e50 DOC claim + db/migrate.sql → prompt — prompts=1
+PASS  T27e51 read-only audit + findings.json report → no prompt — prompts=0
+PASS  T27e52 redirect AFTER the heredoc marker is observed — prompts=1
+PASS  T27e53 no-space redirect is observed — prompts=1
+PASS  T27e54 DOC + output/report.html → no prompt — prompts=0
+PASS  T27e55 multi-source cp to /tmp is not a project write — prompts=0
+PASS  T27e57 DOC claim + output/app.ts → prompt (report path does not hide code) — prompts=1
+PASS  T27e58 DOC claim + reports/parser.py → prompt — prompts=1
+PASS  T27e59 read-only instruction + output/app.ts → prompt — prompts=1
+PASS  T27e60 read-only audit + data.json report → no prompt — prompts=0
+PASS  T27e61 cp -t directory target is outside the project → no prompt — prompts=0
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+PASS  T27e62 no-user host: early gate + write → prompt — prompts=1
+PASS  T27e63 no-user host: gate after the write (last message) → no prompt — prompts=0
+PASS  T27e64 no-user host: gate after the write, then a final Done message → no prompt — prompts=0
+PASS  T27e65 DOC claim + output/app.html → prompt — prompts=1
+PASS  T27e66 DOC claim + output/config.json → prompt — prompts=1
+PASS  T27e67 DOC claim + reports/schema.json → prompt — prompts=1
+PASS  T27e68 DOC claim + src/data.json → prompt — prompts=1
+PASS  T27e69 cp --target-directory space form is outside the project → no prompt — prompts=0
+PASS  T27e70 cp -rt directory target is outside the project → no prompt — prompts=0
+PASS  T27e71 DOC claim + src/report.json → prompt (report name inside code dir) — prompts=1
+PASS  T27e72 DOC claim + Makefile → prompt — prompts=1
+PASS  T27e73 DOC claim + Dockerfile → prompt — prompts=1
+PASS  T27e74 read-only audit + table.json report → no prompt — prompts=0
+PASS  T27e75 cp attached -t target is outside the project → no prompt — prompts=0
+PASS  T27e76 hidden paused file (no [PAUSED] declaration) → prompt — prompts=1
+PASS  T27e77 valid paused packet + visible [PAUSED] → no prompt — prompts=0
+PASS  T27e78 malformed paused packet → prompt — prompts=1
+PASS  T27e79 Class-E file without user approval text → prompt — prompts=1
+PASS  T27e80 Class-E file + user approval + assistant declaration → no prompt — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792401773315,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=1 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e44 v2 old completed block does not exempt a new task → debt — debt=[{"ts":1792401773563,"sessionID":"ses_v2old","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e45 v2 bash redirect write → debt — debt=[{"ts":1792401773646,"sessionID":"ses_v2bash","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-stopguard] info: false-stop episode (euphemism: 上下文快耗尽) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e46 old v2 gate does not suppress a later euphemism debt — debt=[{"ts":1792401773829,"sessionID":"ses_v2gateold","kind":"euphemism","match":"上下文快耗尽","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e56 v2 gate followed by a final Done message stays complete (no debt) — debt=[]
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
+PASS  T35d3 130 varied reads default -> warn-only (no abort, no prompt) — abort=0 prompts=0 warned=true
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792401774068,"bad":9}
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
+PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44992B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44963B
+PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48993B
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
+fixture checks: 520, failures: 0, skipped: 1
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
+PASS  W11-doc-output-html -> C18 BAD
+PASS  W11-doc-src-report-json -> C18 BAD
+PASS  W11-doc-makefile -> C18 BAD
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
+PASS  C16-code-after-log -> BAD=[B12,C6,C16]
+PASS  C6-commit-after -> BAD=[B12,C6]
+
+=== MUTATION SWEEP: 44 passed, 0 failed ===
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
+PASS  F3-audit-v2: v2 events feed observation; idle runs audit and writes tests/gate_audit.md — report=5132B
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
diff --git a/tests/w12/final-fresh-assert.log b/tests/w12/final-fresh-assert.log
new file mode 100644
index 0000000..9429ee3
--- /dev/null
+++ b/tests/w12/final-fresh-assert.log
@@ -0,0 +1,3 @@
+profile: library — service lifecycle N/A (group 5 skipped); UI N/A
+class: CODE — log: - class: CODE — basis: stop-guard pause/Class-E wiring, loop-guard warn laye
+assert_artifacts.py: all 30 checks pass (exit 0)
diff --git a/tests/w12/final-fresh-build.log b/tests/w12/final-fresh-build.log
new file mode 100644
index 0000000..7dd6e40
--- /dev/null
+++ b/tests/w12/final-fresh-build.log
@@ -0,0 +1,687 @@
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
+PASS  T11 SKILL.md stays under cap — 48993B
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792401990692,"bad":1} flagged=1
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
+PASS  T44a real evidence_seal.py manifest verifies (files + code fingerprint) — {"ok":true,"reason":"verified","manifestMtime":1792401993664}
+PASS  T44b seal-only completion is trusted after verification — {"trusted":true,"reason":"verified-seal"}
+PASS  T44c tampered code fingerprint invalidates the seal — {"ok":false,"reason":"code-fingerprint"} / {"trusted":false,"reason":"unbound-final-run"}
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
+PASS  T27c17d a trailing Notes final-run is NOT completion evidence for a Task block — ## Task: t
+- class: CODE — logic
+- iter 1 PASS: x
+
+PASS  T27c17e a Notes final-run cannot complete a Task block with only assert-run — ## Task: t
+- assert-run: assert_artifacts.py: all 3 checks pass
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
+PASS  T27c71 read-only detector: 'Do not modify the code.' is read-only — true
+PASS  T27c72 read-only detector: 'update the file' is a document action — true
+PASS  T27c73 read-only detector: 'build a report table' is a document action — true
+PASS  T27c74 awaiting detector: "It's done. Continue?" is a nudge — false
+PASS  T27c75 awaiting detector: '"Done." Continue?' is a nudge — false
+PASS  T27c76 awaiting detector: 'Can we do better?' is not a proceed request — false
+PASS  T27c77 read-only detector: 'Do not touch the code.' is read-only — true
+PASS  T27c78 read-only detector: 'Do not modify files.' is read-only — true
+PASS  T27c79 read-only detector: 'build the project' is a verification action — true
+PASS  T27c80 awaiting detector: 'It is done. Continue?' is a nudge — false
+PASS  T27c81 awaiting detector: mid-sentence quoted Done is a nudge — false
+PASS  T27c82 awaiting detector: 'Could we proceed?' is awaiting — true
+PASS  T27c83 awaiting detector: 'The test will proceed?' is narrative — false
+PASS  T27c84 awaiting detector: 'I cannot proceed?' is narrative — false
+PASS  T27c85 awaiting detector: 'This should proceed?' is narrative — false
+PASS  T27c86 awaiting detector: 'The build will continue?' is narrative — false
+PASS  T27c87 read-only detector: 'Do not alter the code.' is read-only — true
+PASS  T27c88 awaiting detector: '这个流程可以继续吗？' is awaiting — true
+PASS  T27c89 read-only detector: 'Do not update the code.' is read-only — true
+PASS  T27c90 paused packet: schema-valid packet is valid — fixture
+PASS  T27c91 paused packet: missing state is invalid — missing-state
+PASS  T27c92 paused packet: one option is invalid — one-option
+PASS  T27c93 paused declaration: [PAUSED] is visible — visible
+PASS  T27c94 paused declaration: bare file text is not a declaration — hidden
+PASS  T27c95 Class-E record: approved line is valid — approved
+PASS  T27c96 Class-E record: unapproved line is invalid — unapproved
+PASS  T27c97 Class-E user approval: 批准 is accepted — approved-text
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792401993778,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T09:26:33.778Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+PASS  T27e47 an unrelated delta after the write does not re-stamp the early gate — prompts=1
+PASS  T27e48 a later class line in the SAME block cannot relicense CODE — prompts=1
+PASS  T27e49 DOC claim + src/config.json → prompt — prompts=1
+PASS  T27e50 DOC claim + db/migrate.sql → prompt — prompts=1
+PASS  T27e51 read-only audit + findings.json report → no prompt — prompts=0
+PASS  T27e52 redirect AFTER the heredoc marker is observed — prompts=1
+PASS  T27e53 no-space redirect is observed — prompts=1
+PASS  T27e54 DOC + output/report.html → no prompt — prompts=0
+PASS  T27e55 multi-source cp to /tmp is not a project write — prompts=0
+PASS  T27e57 DOC claim + output/app.ts → prompt (report path does not hide code) — prompts=1
+PASS  T27e58 DOC claim + reports/parser.py → prompt — prompts=1
+PASS  T27e59 read-only instruction + output/app.ts → prompt — prompts=1
+PASS  T27e60 read-only audit + data.json report → no prompt — prompts=0
+PASS  T27e61 cp -t directory target is outside the project → no prompt — prompts=0
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+PASS  T27e62 no-user host: early gate + write → prompt — prompts=1
+PASS  T27e63 no-user host: gate after the write (last message) → no prompt — prompts=0
+PASS  T27e64 no-user host: gate after the write, then a final Done message → no prompt — prompts=0
+PASS  T27e65 DOC claim + output/app.html → prompt — prompts=1
+PASS  T27e66 DOC claim + output/config.json → prompt — prompts=1
+PASS  T27e67 DOC claim + reports/schema.json → prompt — prompts=1
+PASS  T27e68 DOC claim + src/data.json → prompt — prompts=1
+PASS  T27e69 cp --target-directory space form is outside the project → no prompt — prompts=0
+PASS  T27e70 cp -rt directory target is outside the project → no prompt — prompts=0
+PASS  T27e71 DOC claim + src/report.json → prompt (report name inside code dir) — prompts=1
+PASS  T27e72 DOC claim + Makefile → prompt — prompts=1
+PASS  T27e73 DOC claim + Dockerfile → prompt — prompts=1
+PASS  T27e74 read-only audit + table.json report → no prompt — prompts=0
+PASS  T27e75 cp attached -t target is outside the project → no prompt — prompts=0
+PASS  T27e76 hidden paused file (no [PAUSED] declaration) → prompt — prompts=1
+PASS  T27e77 valid paused packet + visible [PAUSED] → no prompt — prompts=0
+PASS  T27e78 malformed paused packet → prompt — prompts=1
+PASS  T27e79 Class-E file without user approval text → prompt — prompts=1
+PASS  T27e80 Class-E file + user approval + assistant declaration → no prompt — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792401994037,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=1 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e44 v2 old completed block does not exempt a new task → debt — debt=[{"ts":1792401994288,"sessionID":"ses_v2old","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e45 v2 bash redirect write → debt — debt=[{"ts":1792401994370,"sessionID":"ses_v2bash","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-stopguard] info: false-stop episode (euphemism: 上下文快耗尽) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e46 old v2 gate does not suppress a later euphemism debt — debt=[{"ts":1792401994553,"sessionID":"ses_v2gateold","kind":"euphemism","match":"上下文快耗尽","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e56 v2 gate followed by a final Done message stays complete (no debt) — debt=[]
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
+PASS  T35d3 130 varied reads default -> warn-only (no abort, no prompt) — abort=0 prompts=0 warned=true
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792401994788,"bad":9}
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
+PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44992B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44963B
+PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48993B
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
+fixture checks: 520, failures: 0, skipped: 1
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
+PASS  W11-doc-output-html -> C18 BAD
+PASS  W11-doc-src-report-json -> C18 BAD
+PASS  W11-doc-makefile -> C18 BAD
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
+=== MUTATION SWEEP: 44 passed, 0 failed ===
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
+PASS  F3-audit-v2: v2 events feed observation; idle runs audit and writes tests/gate_audit.md — report=5132B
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
diff --git a/tests/w12/green1-compat.log b/tests/w12/green1-compat.log
new file mode 100644
index 0000000..25114e5
--- /dev/null
+++ b/tests/w12/green1-compat.log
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
+PASS  F3-audit-v2: v2 events feed observation; idle runs audit and writes tests/gate_audit.md — report=5132B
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
diff --git a/tests/w12/green1-selftest.log b/tests/w12/green1-selftest.log
new file mode 100644
index 0000000..7170985
--- /dev/null
+++ b/tests/w12/green1-selftest.log
@@ -0,0 +1,17 @@
+file:///Users/logan/Documents/DEV/SKILLS/vibeweaver/scripts/audit_selftest.mjs:2141
+  rec("T26b8 later failing final-run wins over an earlier bound one → B12 BAD", b12last && b12last.verdict === "BAD", b12last ? b12last.verdict : "missing")  const b12old = b12Case("t26-b12-old-log", LOG_HEAD + "- final-run: --final — pass=19/fail=0 log=tests/run.log\n", (root) => {
+                                                                                                                                                              ^^^^^
+
+SyntaxError: Unexpected token 'const'
+    at compileSourceTextModule (node:internal/modules/esm/utils:355:16)
+    at ModuleLoader.moduleStrategy (node:internal/modules/esm/translators:94:18)
+    at #translate (node:internal/modules/esm/loader:480:20)
+    at afterLoad (node:internal/modules/esm/loader:548:29)
+    at ModuleLoader.loadAndTranslate (node:internal/modules/esm/loader:553:12)
+    at #getOrCreateModuleJobAfterResolve (node:internal/modules/esm/loader:606:36)
+    at afterResolve (node:internal/modules/esm/loader:658:52)
+    at ModuleLoader.getOrCreateModuleJob (node:internal/modules/esm/loader:664:12)
+    at node:internal/modules/esm/loader:374:24
+    at TracingChannel.traceSync (node:diagnostics_channel:557:14)
+
+Node.js v26.12.0
diff --git a/tests/w12/green1-sweep.log b/tests/w12/green1-sweep.log
new file mode 100644
index 0000000..db76c79
--- /dev/null
+++ b/tests/w12/green1-sweep.log
@@ -0,0 +1,46 @@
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
+PASS  W11-doc-output-html -> C18 BAD
+PASS  W11-doc-src-report-json -> C18 BAD
+PASS  W11-doc-makefile -> C18 BAD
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
+PASS  C16-code-after-log -> BAD=[B12,C6,C16]
+PASS  C6-commit-after -> BAD=[B12,C6]
+
+=== MUTATION SWEEP: 44 passed, 0 failed ===
diff --git a/tests/w12/green2-selftest.log b/tests/w12/green2-selftest.log
new file mode 100644
index 0000000..9b034c8
--- /dev/null
+++ b/tests/w12/green2-selftest.log
@@ -0,0 +1,558 @@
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792401503908,"bad":1} flagged=1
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
+PASS  T44a real evidence_seal.py manifest verifies (files + code fingerprint) — {"ok":true,"reason":"verified","manifestMtime":1792401506899}
+PASS  T44b seal-only completion is trusted after verification — {"trusted":true,"reason":"verified-seal"}
+PASS  T44c tampered code fingerprint invalidates the seal — {"ok":false,"reason":"code-fingerprint"} / {"trusted":false,"reason":"unbound-final-run"}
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
+PASS  T27c17d a trailing Notes final-run is NOT completion evidence for a Task block — ## Task: t
+- class: CODE — logic
+- iter 1 PASS: x
+
+PASS  T27c17e a Notes final-run cannot complete a Task block with only assert-run — ## Task: t
+- assert-run: assert_artifacts.py: all 3 checks pass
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
+PASS  T27c71 read-only detector: 'Do not modify the code.' is read-only — true
+PASS  T27c72 read-only detector: 'update the file' is a document action — true
+PASS  T27c73 read-only detector: 'build a report table' is a document action — true
+PASS  T27c74 awaiting detector: "It's done. Continue?" is a nudge — false
+PASS  T27c75 awaiting detector: '"Done." Continue?' is a nudge — false
+PASS  T27c76 awaiting detector: 'Can we do better?' is not a proceed request — false
+PASS  T27c77 read-only detector: 'Do not touch the code.' is read-only — true
+PASS  T27c78 read-only detector: 'Do not modify files.' is read-only — true
+PASS  T27c79 read-only detector: 'build the project' is a verification action — true
+PASS  T27c80 awaiting detector: 'It is done. Continue?' is a nudge — false
+PASS  T27c81 awaiting detector: mid-sentence quoted Done is a nudge — false
+PASS  T27c82 awaiting detector: 'Could we proceed?' is awaiting — true
+PASS  T27c83 awaiting detector: 'The test will proceed?' is narrative — false
+PASS  T27c84 awaiting detector: 'I cannot proceed?' is narrative — false
+PASS  T27c85 awaiting detector: 'This should proceed?' is narrative — false
+PASS  T27c86 awaiting detector: 'The build will continue?' is narrative — false
+PASS  T27c87 read-only detector: 'Do not alter the code.' is read-only — true
+PASS  T27c88 awaiting detector: '这个流程可以继续吗？' is awaiting — true
+PASS  T27c89 read-only detector: 'Do not update the code.' is read-only — true
+PASS  T27c90 paused packet: schema-valid packet is valid — fixture
+FAIL  T27c91 paused packet: missing state is invalid — missing-state
+PASS  T27c92 paused packet: one option is invalid — one-option
+PASS  T27c93 paused declaration: [PAUSED] is visible — visible
+PASS  T27c94 paused declaration: bare file text is not a declaration — hidden
+PASS  T27c95 Class-E record: approved line is valid — approved
+PASS  T27c96 Class-E record: unapproved line is invalid — unapproved
+PASS  T27c97 Class-E user approval: 批准 is accepted — approved-text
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792401507021,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T09:18:27.021Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+PASS  T27e47 an unrelated delta after the write does not re-stamp the early gate — prompts=1
+PASS  T27e48 a later class line in the SAME block cannot relicense CODE — prompts=1
+PASS  T27e49 DOC claim + src/config.json → prompt — prompts=1
+PASS  T27e50 DOC claim + db/migrate.sql → prompt — prompts=1
+PASS  T27e51 read-only audit + findings.json report → no prompt — prompts=0
+PASS  T27e52 redirect AFTER the heredoc marker is observed — prompts=1
+PASS  T27e53 no-space redirect is observed — prompts=1
+PASS  T27e54 DOC + output/report.html → no prompt — prompts=0
+PASS  T27e55 multi-source cp to /tmp is not a project write — prompts=0
+PASS  T27e57 DOC claim + output/app.ts → prompt (report path does not hide code) — prompts=1
+PASS  T27e58 DOC claim + reports/parser.py → prompt — prompts=1
+PASS  T27e59 read-only instruction + output/app.ts → prompt — prompts=1
+PASS  T27e60 read-only audit + data.json report → no prompt — prompts=0
+PASS  T27e61 cp -t directory target is outside the project → no prompt — prompts=0
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+PASS  T27e62 no-user host: early gate + write → prompt — prompts=1
+PASS  T27e63 no-user host: gate after the write (last message) → no prompt — prompts=0
+PASS  T27e64 no-user host: gate after the write, then a final Done message → no prompt — prompts=0
+PASS  T27e65 DOC claim + output/app.html → prompt — prompts=1
+PASS  T27e66 DOC claim + output/config.json → prompt — prompts=1
+PASS  T27e67 DOC claim + reports/schema.json → prompt — prompts=1
+PASS  T27e68 DOC claim + src/data.json → prompt — prompts=1
+PASS  T27e69 cp --target-directory space form is outside the project → no prompt — prompts=0
+PASS  T27e70 cp -rt directory target is outside the project → no prompt — prompts=0
+PASS  T27e71 DOC claim + src/report.json → prompt (report name inside code dir) — prompts=1
+PASS  T27e72 DOC claim + Makefile → prompt — prompts=1
+PASS  T27e73 DOC claim + Dockerfile → prompt — prompts=1
+PASS  T27e74 read-only audit + table.json report → no prompt — prompts=0
+PASS  T27e75 cp attached -t target is outside the project → no prompt — prompts=0
+PASS  T27e76 hidden paused file (no [PAUSED] declaration) → prompt — prompts=1
+PASS  T27e77 valid paused packet + visible [PAUSED] → no prompt — prompts=0
+FAIL  T27e78 malformed paused packet → prompt — prompts=0
+PASS  T27e79 Class-E file without user approval text → prompt — prompts=1
+PASS  T27e80 Class-E file + user approval + assistant declaration → no prompt — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792401507278,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=1 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e44 v2 old completed block does not exempt a new task → debt — debt=[{"ts":1792401507528,"sessionID":"ses_v2old","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e45 v2 bash redirect write → debt — debt=[{"ts":1792401507611,"sessionID":"ses_v2bash","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-stopguard] info: false-stop episode (euphemism: 上下文快耗尽) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e46 old v2 gate does not suppress a later euphemism debt — debt=[{"ts":1792401507792,"sessionID":"ses_v2gateold","kind":"euphemism","match":"上下文快耗尽","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e56 v2 gate followed by a final Done message stays complete (no debt) — debt=[]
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
+PASS  T35d3 130 varied reads default -> warn-only (no abort, no prompt) — abort=0 prompts=0 warned=true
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792401508029,"bad":9}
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
+fixture checks: 520, failures: 2, skipped: 1
+FAILED: T27c91 paused packet: missing state is invalid — missing-state
+FAILED: T27e78 malformed paused packet → prompt — prompts=0
diff --git a/tests/w12/green2-sweep.log b/tests/w12/green2-sweep.log
new file mode 100644
index 0000000..5b57592
--- /dev/null
+++ b/tests/w12/green2-sweep.log
@@ -0,0 +1,46 @@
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
+PASS  W11-doc-output-html -> C18 BAD
+PASS  W11-doc-src-report-json -> C18 BAD
+PASS  W11-doc-makefile -> C18 BAD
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
+=== MUTATION SWEEP: 44 passed, 0 failed ===
diff --git a/tests/w12/green3-selftest.log b/tests/w12/green3-selftest.log
new file mode 100644
index 0000000..672f6be
--- /dev/null
+++ b/tests/w12/green3-selftest.log
@@ -0,0 +1,556 @@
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792401536485,"bad":1} flagged=1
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
+PASS  T44a real evidence_seal.py manifest verifies (files + code fingerprint) — {"ok":true,"reason":"verified","manifestMtime":1792401539357}
+PASS  T44b seal-only completion is trusted after verification — {"trusted":true,"reason":"verified-seal"}
+PASS  T44c tampered code fingerprint invalidates the seal — {"ok":false,"reason":"code-fingerprint"} / {"trusted":false,"reason":"unbound-final-run"}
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
+PASS  T27c17d a trailing Notes final-run is NOT completion evidence for a Task block — ## Task: t
+- class: CODE — logic
+- iter 1 PASS: x
+
+PASS  T27c17e a Notes final-run cannot complete a Task block with only assert-run — ## Task: t
+- assert-run: assert_artifacts.py: all 3 checks pass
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
+PASS  T27c71 read-only detector: 'Do not modify the code.' is read-only — true
+PASS  T27c72 read-only detector: 'update the file' is a document action — true
+PASS  T27c73 read-only detector: 'build a report table' is a document action — true
+PASS  T27c74 awaiting detector: "It's done. Continue?" is a nudge — false
+PASS  T27c75 awaiting detector: '"Done." Continue?' is a nudge — false
+PASS  T27c76 awaiting detector: 'Can we do better?' is not a proceed request — false
+PASS  T27c77 read-only detector: 'Do not touch the code.' is read-only — true
+PASS  T27c78 read-only detector: 'Do not modify files.' is read-only — true
+PASS  T27c79 read-only detector: 'build the project' is a verification action — true
+PASS  T27c80 awaiting detector: 'It is done. Continue?' is a nudge — false
+PASS  T27c81 awaiting detector: mid-sentence quoted Done is a nudge — false
+PASS  T27c82 awaiting detector: 'Could we proceed?' is awaiting — true
+PASS  T27c83 awaiting detector: 'The test will proceed?' is narrative — false
+PASS  T27c84 awaiting detector: 'I cannot proceed?' is narrative — false
+PASS  T27c85 awaiting detector: 'This should proceed?' is narrative — false
+PASS  T27c86 awaiting detector: 'The build will continue?' is narrative — false
+PASS  T27c87 read-only detector: 'Do not alter the code.' is read-only — true
+PASS  T27c88 awaiting detector: '这个流程可以继续吗？' is awaiting — true
+PASS  T27c89 read-only detector: 'Do not update the code.' is read-only — true
+PASS  T27c90 paused packet: schema-valid packet is valid — fixture
+PASS  T27c91 paused packet: missing state is invalid — missing-state
+PASS  T27c92 paused packet: one option is invalid — one-option
+PASS  T27c93 paused declaration: [PAUSED] is visible — visible
+PASS  T27c94 paused declaration: bare file text is not a declaration — hidden
+PASS  T27c95 Class-E record: approved line is valid — approved
+PASS  T27c96 Class-E record: unapproved line is invalid — unapproved
+PASS  T27c97 Class-E user approval: 批准 is accepted — approved-text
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792401539467,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T09:18:59.467Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+PASS  T27e47 an unrelated delta after the write does not re-stamp the early gate — prompts=1
+PASS  T27e48 a later class line in the SAME block cannot relicense CODE — prompts=1
+PASS  T27e49 DOC claim + src/config.json → prompt — prompts=1
+PASS  T27e50 DOC claim + db/migrate.sql → prompt — prompts=1
+PASS  T27e51 read-only audit + findings.json report → no prompt — prompts=0
+PASS  T27e52 redirect AFTER the heredoc marker is observed — prompts=1
+PASS  T27e53 no-space redirect is observed — prompts=1
+PASS  T27e54 DOC + output/report.html → no prompt — prompts=0
+PASS  T27e55 multi-source cp to /tmp is not a project write — prompts=0
+PASS  T27e57 DOC claim + output/app.ts → prompt (report path does not hide code) — prompts=1
+PASS  T27e58 DOC claim + reports/parser.py → prompt — prompts=1
+PASS  T27e59 read-only instruction + output/app.ts → prompt — prompts=1
+PASS  T27e60 read-only audit + data.json report → no prompt — prompts=0
+PASS  T27e61 cp -t directory target is outside the project → no prompt — prompts=0
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+PASS  T27e62 no-user host: early gate + write → prompt — prompts=1
+PASS  T27e63 no-user host: gate after the write (last message) → no prompt — prompts=0
+PASS  T27e64 no-user host: gate after the write, then a final Done message → no prompt — prompts=0
+PASS  T27e65 DOC claim + output/app.html → prompt — prompts=1
+PASS  T27e66 DOC claim + output/config.json → prompt — prompts=1
+PASS  T27e67 DOC claim + reports/schema.json → prompt — prompts=1
+PASS  T27e68 DOC claim + src/data.json → prompt — prompts=1
+PASS  T27e69 cp --target-directory space form is outside the project → no prompt — prompts=0
+PASS  T27e70 cp -rt directory target is outside the project → no prompt — prompts=0
+PASS  T27e71 DOC claim + src/report.json → prompt (report name inside code dir) — prompts=1
+PASS  T27e72 DOC claim + Makefile → prompt — prompts=1
+PASS  T27e73 DOC claim + Dockerfile → prompt — prompts=1
+PASS  T27e74 read-only audit + table.json report → no prompt — prompts=0
+PASS  T27e75 cp attached -t target is outside the project → no prompt — prompts=0
+PASS  T27e76 hidden paused file (no [PAUSED] declaration) → prompt — prompts=1
+PASS  T27e77 valid paused packet + visible [PAUSED] → no prompt — prompts=0
+PASS  T27e78 malformed paused packet → prompt — prompts=1
+PASS  T27e79 Class-E file without user approval text → prompt — prompts=1
+PASS  T27e80 Class-E file + user approval + assistant declaration → no prompt — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792401539710,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=1 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e44 v2 old completed block does not exempt a new task → debt — debt=[{"ts":1792401539959,"sessionID":"ses_v2old","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e45 v2 bash redirect write → debt — debt=[{"ts":1792401540042,"sessionID":"ses_v2bash","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-stopguard] info: false-stop episode (euphemism: 上下文快耗尽) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e46 old v2 gate does not suppress a later euphemism debt — debt=[{"ts":1792401540224,"sessionID":"ses_v2gateold","kind":"euphemism","match":"上下文快耗尽","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e56 v2 gate followed by a final Done message stays complete (no debt) — debt=[]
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
+PASS  T35d3 130 varied reads default -> warn-only (no abort, no prompt) — abort=0 prompts=0 warned=true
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792401540458,"bad":9}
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
+fixture checks: 520, failures: 0, skipped: 1
diff --git a/tests/w12/green4-selftest.log b/tests/w12/green4-selftest.log
new file mode 100644
index 0000000..8187eea
--- /dev/null
+++ b/tests/w12/green4-selftest.log
@@ -0,0 +1,556 @@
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
+PASS  T11 SKILL.md stays under cap — 48993B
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792401727089,"bad":1} flagged=1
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
+PASS  T44a real evidence_seal.py manifest verifies (files + code fingerprint) — {"ok":true,"reason":"verified","manifestMtime":1792401729889}
+PASS  T44b seal-only completion is trusted after verification — {"trusted":true,"reason":"verified-seal"}
+PASS  T44c tampered code fingerprint invalidates the seal — {"ok":false,"reason":"code-fingerprint"} / {"trusted":false,"reason":"unbound-final-run"}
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
+PASS  T27c17d a trailing Notes final-run is NOT completion evidence for a Task block — ## Task: t
+- class: CODE — logic
+- iter 1 PASS: x
+
+PASS  T27c17e a Notes final-run cannot complete a Task block with only assert-run — ## Task: t
+- assert-run: assert_artifacts.py: all 3 checks pass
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
+PASS  T27c71 read-only detector: 'Do not modify the code.' is read-only — true
+PASS  T27c72 read-only detector: 'update the file' is a document action — true
+PASS  T27c73 read-only detector: 'build a report table' is a document action — true
+PASS  T27c74 awaiting detector: "It's done. Continue?" is a nudge — false
+PASS  T27c75 awaiting detector: '"Done." Continue?' is a nudge — false
+PASS  T27c76 awaiting detector: 'Can we do better?' is not a proceed request — false
+PASS  T27c77 read-only detector: 'Do not touch the code.' is read-only — true
+PASS  T27c78 read-only detector: 'Do not modify files.' is read-only — true
+PASS  T27c79 read-only detector: 'build the project' is a verification action — true
+PASS  T27c80 awaiting detector: 'It is done. Continue?' is a nudge — false
+PASS  T27c81 awaiting detector: mid-sentence quoted Done is a nudge — false
+PASS  T27c82 awaiting detector: 'Could we proceed?' is awaiting — true
+PASS  T27c83 awaiting detector: 'The test will proceed?' is narrative — false
+PASS  T27c84 awaiting detector: 'I cannot proceed?' is narrative — false
+PASS  T27c85 awaiting detector: 'This should proceed?' is narrative — false
+PASS  T27c86 awaiting detector: 'The build will continue?' is narrative — false
+PASS  T27c87 read-only detector: 'Do not alter the code.' is read-only — true
+PASS  T27c88 awaiting detector: '这个流程可以继续吗？' is awaiting — true
+PASS  T27c89 read-only detector: 'Do not update the code.' is read-only — true
+PASS  T27c90 paused packet: schema-valid packet is valid — fixture
+PASS  T27c91 paused packet: missing state is invalid — missing-state
+PASS  T27c92 paused packet: one option is invalid — one-option
+PASS  T27c93 paused declaration: [PAUSED] is visible — visible
+PASS  T27c94 paused declaration: bare file text is not a declaration — hidden
+PASS  T27c95 Class-E record: approved line is valid — approved
+PASS  T27c96 Class-E record: unapproved line is invalid — unapproved
+PASS  T27c97 Class-E user approval: 批准 is accepted — approved-text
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792401729997,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T09:22:09.997Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+PASS  T27e47 an unrelated delta after the write does not re-stamp the early gate — prompts=1
+PASS  T27e48 a later class line in the SAME block cannot relicense CODE — prompts=1
+PASS  T27e49 DOC claim + src/config.json → prompt — prompts=1
+PASS  T27e50 DOC claim + db/migrate.sql → prompt — prompts=1
+PASS  T27e51 read-only audit + findings.json report → no prompt — prompts=0
+PASS  T27e52 redirect AFTER the heredoc marker is observed — prompts=1
+PASS  T27e53 no-space redirect is observed — prompts=1
+PASS  T27e54 DOC + output/report.html → no prompt — prompts=0
+PASS  T27e55 multi-source cp to /tmp is not a project write — prompts=0
+PASS  T27e57 DOC claim + output/app.ts → prompt (report path does not hide code) — prompts=1
+PASS  T27e58 DOC claim + reports/parser.py → prompt — prompts=1
+PASS  T27e59 read-only instruction + output/app.ts → prompt — prompts=1
+PASS  T27e60 read-only audit + data.json report → no prompt — prompts=0
+PASS  T27e61 cp -t directory target is outside the project → no prompt — prompts=0
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+PASS  T27e62 no-user host: early gate + write → prompt — prompts=1
+PASS  T27e63 no-user host: gate after the write (last message) → no prompt — prompts=0
+PASS  T27e64 no-user host: gate after the write, then a final Done message → no prompt — prompts=0
+PASS  T27e65 DOC claim + output/app.html → prompt — prompts=1
+PASS  T27e66 DOC claim + output/config.json → prompt — prompts=1
+PASS  T27e67 DOC claim + reports/schema.json → prompt — prompts=1
+PASS  T27e68 DOC claim + src/data.json → prompt — prompts=1
+PASS  T27e69 cp --target-directory space form is outside the project → no prompt — prompts=0
+PASS  T27e70 cp -rt directory target is outside the project → no prompt — prompts=0
+PASS  T27e71 DOC claim + src/report.json → prompt (report name inside code dir) — prompts=1
+PASS  T27e72 DOC claim + Makefile → prompt — prompts=1
+PASS  T27e73 DOC claim + Dockerfile → prompt — prompts=1
+PASS  T27e74 read-only audit + table.json report → no prompt — prompts=0
+PASS  T27e75 cp attached -t target is outside the project → no prompt — prompts=0
+PASS  T27e76 hidden paused file (no [PAUSED] declaration) → prompt — prompts=1
+PASS  T27e77 valid paused packet + visible [PAUSED] → no prompt — prompts=0
+PASS  T27e78 malformed paused packet → prompt — prompts=1
+PASS  T27e79 Class-E file without user approval text → prompt — prompts=1
+PASS  T27e80 Class-E file + user approval + assistant declaration → no prompt — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792401730255,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=1 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e44 v2 old completed block does not exempt a new task → debt — debt=[{"ts":1792401730504,"sessionID":"ses_v2old","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e45 v2 bash redirect write → debt — debt=[{"ts":1792401730587,"sessionID":"ses_v2bash","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-stopguard] info: false-stop episode (euphemism: 上下文快耗尽) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e46 old v2 gate does not suppress a later euphemism debt — debt=[{"ts":1792401730769,"sessionID":"ses_v2gateold","kind":"euphemism","match":"上下文快耗尽","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e56 v2 gate followed by a final Done message stays complete (no debt) — debt=[]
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
+PASS  T35d3 130 varied reads default -> warn-only (no abort, no prompt) — abort=0 prompts=0 warned=true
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792401731004,"bad":9}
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
+PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44992B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44963B
+PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48993B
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
+fixture checks: 520, failures: 0, skipped: 1
diff --git a/tests/w12/red-selftest.log b/tests/w12/red-selftest.log
new file mode 100644
index 0000000..e5da473
--- /dev/null
+++ b/tests/w12/red-selftest.log
@@ -0,0 +1,325 @@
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792401624471,"bad":1} flagged=1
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
+FAIL  T44a real evidence_seal.py manifest verifies (files + code fingerprint) — {"ok":false,"reason":"helper-missing"}
+FAIL  T44b seal-only completion is trusted after verification — {"trusted":false,"reason":"unbound-final-run"}
+PASS  T44c tampered code fingerprint invalidates the seal — {"ok":false,"reason":"helper-missing"} / {"trusted":false,"reason":"unbound-final-run"}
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
+PASS  T27c17d a trailing Notes final-run is NOT completion evidence for a Task block — ## Task: t
+- class: CODE — logic
+- iter 1 PASS: x
+
+PASS  T27c17e a Notes final-run cannot complete a Task block with only assert-run — ## Task: t
+- assert-run: assert_artifacts.py: all 3 checks pass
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
+PASS  T27c71 read-only detector: 'Do not modify the code.' is read-only — true
+PASS  T27c72 read-only detector: 'update the file' is a document action — true
+PASS  T27c73 read-only detector: 'build a report table' is a document action — true
+PASS  T27c74 awaiting detector: "It's done. Continue?" is a nudge — false
+PASS  T27c75 awaiting detector: '"Done." Continue?' is a nudge — false
+PASS  T27c76 awaiting detector: 'Can we do better?' is not a proceed request — false
+PASS  T27c77 read-only detector: 'Do not touch the code.' is read-only — true
+PASS  T27c78 read-only detector: 'Do not modify files.' is read-only — true
+PASS  T27c79 read-only detector: 'build the project' is a verification action — true
+PASS  T27c80 awaiting detector: 'It is done. Continue?' is a nudge — false
+PASS  T27c81 awaiting detector: mid-sentence quoted Done is a nudge — false
+PASS  T27c82 awaiting detector: 'Could we proceed?' is awaiting — true
+PASS  T27c83 awaiting detector: 'The test will proceed?' is narrative — false
+PASS  T27c84 awaiting detector: 'I cannot proceed?' is narrative — false
+PASS  T27c85 awaiting detector: 'This should proceed?' is narrative — false
+PASS  T27c86 awaiting detector: 'The build will continue?' is narrative — false
+PASS  T27c87 read-only detector: 'Do not alter the code.' is read-only — true
+PASS  T27c88 awaiting detector: '这个流程可以继续吗？' is awaiting — true
+PASS  T27c89 read-only detector: 'Do not update the code.' is read-only — true
+file:///private/tmp/w12-red/scripts/audit_selftest.mjs:2408
+  rec("T27c90 paused packet: schema-valid packet is valid", pausedPacketValid(PAUSE_OK) === true, "fixture")
+                                                            ^
+
+TypeError: pausedPacketValid is not a function
+    at file:///private/tmp/w12-red/scripts/audit_selftest.mjs:2408:61
+
+Node.js v26.12.0
diff --git a/tests/w12/scan-all.log b/tests/w12/scan-all.log
new file mode 100644
index 0000000..f20fc8b
--- /dev/null
+++ b/tests/w12/scan-all.log
@@ -0,0 +1 @@
+scan_secrets.py: clean (named check: aws/github/slack/ai-keys/pem/jwt/generic-credential)
diff --git a/tests/w12/scan-diff.log b/tests/w12/scan-diff.log
new file mode 100644
index 0000000..f20fc8b
--- /dev/null
+++ b/tests/w12/scan-diff.log
@@ -0,0 +1 @@
+scan_secrets.py: clean (named check: aws/github/slack/ai-keys/pem/jwt/generic-credential)
diff --git a/tests/w12/seal-check.log b/tests/w12/seal-check.log
new file mode 100644
index 0000000..ba61606
--- /dev/null
+++ b/tests/w12/seal-check.log
@@ -0,0 +1 @@
+evidence_seal.py: seal VERIFIED
diff --git a/tests/w12/seal.log b/tests/w12/seal.log
new file mode 100644
index 0000000..d8943dc
--- /dev/null
+++ b/tests/w12/seal.log
@@ -0,0 +1 @@
+evidence_seal.py: sealed 0 evidence file(s), test baseline 48 file(s), code fingerprint recorded
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index 6c45999..98f707b 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -679,20 +679,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     if (!Number.isFinite(s.partSeq)) s.partSeq = 0
     if (!Number.isFinite(s.partSeqPruneAt)) s.partSeqPruneAt = 0
     if (!s.msgChurnAt) s.msgChurnAt = [] // messageID change times (W11 churn guard)
     if (!Number.isFinite(s.userLogLen)) s.userLogLen = null // verification_log length at the user turn
     if (typeof s.userLogHash !== "string") s.userLogHash = "" // sha1 of that prefix (rewrite detection)
     if (!Array.isArray(s.turnWritePaths)) s.turnWritePaths = [] // current-turn writes (bounded, audit aid)
     if (!Array.isArray(s.turnMsgIDs)) s.turnMsgIDs = [] // role-less turn text messageIDs (v2 gate scope)
     if (s.turnCodeWrite === undefined) s.turnCodeWrite = false // sticky: a known code write this turn
     if (!Number.isFinite(s.lastTaskWritePartSeq)) s.lastTaskWritePartSeq = NaN
     if (s.lastTaskWriteUnknown === undefined) s.lastTaskWriteUnknown = false
+    if (s.toolFreqWarned === undefined) s.toolFreqWarned = false // W12 warn-only layer (once/session)
     if (s.lastUserMid === undefined) s.lastUserMid = null
     if (s.usage === undefined) s.usage = null // last assistant message telemetry
     if (!Number.isFinite(s.createdTs)) s.createdTs = Date.now() // session-scope anchor for stop-guard whitelists (F5)
     // W11 re-review: v2/no-user-event hosts need a session-start log boundary
     // too; otherwise an old completed block satisfies waveComplete for a new
     // task. A v1 user turn overwrites this snapshot.
     if (s.userLogLen === null) {
       try {
         const r = findProjectRoot([directory])
         const txt = r ? safeRead(path.join(r, "tests", "verification_log.md")) : ""
@@ -1001,20 +1002,38 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
+      // W12 P2-4: a high-threshold WARN-ONLY layer restores coverage for the
+      // varied-args single-tool storm (40-450 calls) without aborting. It
+      // journals one advisory line per session; the opt-in abort stays above.
+      if (!finding && toolChannel && typeof core.toolFrequencyFinding === "function" && !sess.toolFreqWarned) {
+        const warnCfg = Number(getCfg().loopGuardToolFrequencyWarnMin)
+        const warnMin = Number.isInteger(warnCfg) && warnCfg >= 20 ? warnCfg : 120
+        const warn = core.toolFrequencyFinding(sess.tools, warnMin)
+        if (warn) {
+          sess.toolFreqWarned = true
+          void log({
+            service: "vibeweaver-loopguard",
+            level: "info",
+            message: `tool-frequency warning (warn-only, no abort): ${warn.pattern} — consolidate or switch tool`,
+            extra: { sessionID },
+          })
+          flush()
+        }
+      }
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
@@ -1299,50 +1318,58 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       const sess = state.sessions[sessionID]
       if (!sess) return
       const root = findProjectRoot([directory])
       if (!root) return
       if (!skillLoaded(sess)) return
       if (!sess.stopGuard) sess.stopGuard = { interventions: 0, armed: true, disarmedKey: null }
       const sg = sess.stopGuard
       if (!Number.isFinite(sg.interventions)) sg.interventions = 0
       const lastMid = sess.usage && typeof sess.usage.messageID === "string" ? sess.usage.messageID : null
       const aTail = lastMid ? msgText(sess, lastMid) : (sess.text || "").slice(-2048) // v2 fallback: assistant-sourced deltas
+      const uText = msgText(sess, sess.lastUserMid).replace(/^\[(stop-guard|loop-guard)\][^\n]*/gm, "")
       // episode key: the assistant message id when known, else a tail snapshot
       // (null-lastMid hosts must not re-arm on every idle — review F3)
       const armKey = lastMid || "tail:" + aTail.slice(-256)
       if (sg.disarmedKey && armKey !== sg.disarmedKey) {
         sg.armed = true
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
-        pausedState = Math.floor(statSync(path.join(root, "tests", "paused_state.md"), { throwIfNoEntry: false })?.mtimeMs ?? 0) >= sessionStart && sessionStart > 0
+        const pp = path.join(root, "tests", "paused_state.md")
+        const pm = Math.floor(statSync(pp, { throwIfNoEntry: false })?.mtimeMs ?? 0)
+        pausedState = pm >= sessionStart && sessionStart > 0
+          && typeof core.pausedPacketValid === "function" && core.pausedPacketValid(safeRead(pp))
+          && typeof core.pausedDeclaration === "function" && core.pausedDeclaration(aTail)
       } catch {
         /* absent */
       }
       try {
         const dp = path.join(root, "tests", "decisions.md")
-        classE = Math.floor(statSync(dp, { throwIfNoEntry: false })?.mtimeMs ?? 0) >= sessionStart && sessionStart > 0 && /Class-E/i.test(safeRead(dp))
+        const dm = Math.floor(statSync(dp, { throwIfNoEntry: false })?.mtimeMs ?? 0)
+        classE = dm >= sessionStart && sessionStart > 0
+          && typeof core.classERecordValid === "function" && core.classERecordValid(safeRead(dp))
+          && typeof core.classEUserApproval === "function" && core.classEUserApproval(uText)
+          && /Class-E/i.test(aTail)
       } catch {
         /* absent */
       }
       // userStop: plugin-authored prompts are stripped first (review F1 — the
       // guard must never whitelist itself), then a DIRECTIVE-shaped match with
       // negation exclusion ("don't stop" is not a stop directive — F6).
-      const uText = msgText(sess, sess.lastUserMid).replace(/^\[(stop-guard|loop-guard)\][^\n]*/gm, "")
       const userStop =
         /(^\s*(?:please\s+)?(?:stop|cancel|quit)\b(?!\s+(?:the|a|an)\s)|\bplease\s+(?:stop|cancel|quit)\b|\b(?:stop|cancel|quit)\s+(?:here|now|it|this|coding|working|for today)\b|停一下|停下来|停止吧|别做了|别再做|取消吧|到此为止|今天到这)/i.test(
           uText
         ) && !/((?:don't|do not|never)\s+(?:stop|cancel|quit)|不要停|别停|不能停)/i.test(uText)
       const logPath = path.join(root, "tests", "verification_log.md")
       const logText = safeRead(logPath)
       const userLogLen = Number.isFinite(sess.userLogLen) ? sess.userLogLen : null
       // W11 P0-2: a length is not an identity. Completion/class evidence is
       // read only from an APPEND-ONLY suffix; any rewrite/prepend/truncation
       // fails closed (no stale final-run resurrection).
@@ -1484,20 +1511,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
+          sess.toolFreqWarned = false
           // W11: evidence written BEFORE this user message belongs to an
           // earlier task. Completion/class checks read only the log slice
           // appended after this point.
           sess.turnWritePaths = []
           sess.turnCodeWrite = false
           sess.lastTaskWriteUnknown = false
           sess.lastTaskWritePartSeq = NaN
           try {
             const uRoot = findProjectRoot([directory])
             const uLog = uRoot ? safeRead(path.join(uRoot, "tests", "verification_log.md")) : ""
@@ -2127,20 +2155,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
+      s2.toolFreqWarned = false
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
