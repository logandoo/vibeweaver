# Scoped re-review package — W2-ISO fix round（基线 5a01e4e → HEAD db47dfb；排除 tests/review_package*.md 自身）

## git log --oneline 5a01e4e..HEAD
```
db47dfb fix(w2-iso): review round 1 — fresh state-DB seed (allowlist, no free-page leak), path-prefix evidence exclusion + blind-spot guard, symlink-escape detection, structural setup-failure classification (wip-iter-5)
```

## git diff --stat 5a01e4e..HEAD（排除 review package 自身）
```
 docs/PLAN_w2_iso_20261023.md                       |   3 +-
 docs/UNFINISHED_20261023.md                        |  17 +-
 memory/MEMORY.md                                   |   3 +-
 memory/fix_eval_isolation_w2iso.md                 |  50 +++++
 memory/project_w2_eval_lab.md                      |  21 +-
 scripts/eval_run.py                                | 234 ++++++++++++++++-----
 tests/coverage_matrix.md                           |  10 +
 tests/eval/runs/smoke-20261023_033339/cost.json    |   5 +
 .../eval/runs/smoke-20261023_033339/isolation.json |  24 +++
 .../runs/smoke-20261023_033339/trajectory.json     |  13 ++
 tests/eval/runs/smoke-20261023_033339/verdict.json |  10 +
 tests/gate_result.json                             |   2 +-
 tests/test_eval_isolation.py                       | 145 +++++++++++--
 tests/w2iso_full_suite2.log                        |   6 +
 tests/w2iso_green3.log                             |  19 ++
 tests/w2iso_real_smoke3.log                        |   1 +
 16 files changed, 477 insertions(+), 86 deletions(-)
```

## git diff -U10 5a01e4e..HEAD（同上）
```diff
diff --git a/docs/PLAN_w2_iso_20261023.md b/docs/PLAN_w2_iso_20261023.md
index f5a4f1a..5a49544 100644
--- a/docs/PLAN_w2_iso_20261023.md
+++ b/docs/PLAN_w2_iso_20261023.md
@@ -12,21 +12,22 @@
 - 不移动已发布 tag；不用 `git add -A`。
 - 运行证据只落 `tests/eval/runs/<id>-<ts>/`（`--out` 可重定向，测试用 tmp）。
 - 被测 agent 的 HOME/环境不得指向宿主 repo（W6 教训：env/config 也是泄露通道）。
 
 ## Consistency Hub
 
 | Entity | Canonical value/type | Source of truth |
 |---|---|---|
 | CLI 目录绑定形式 | `opencode run [flags] <directory> <message...>`（目录位置参数在 message **之前**） | 实测：`probe_c.txt` 落 `/tmp/vwprobe5`；`opencode --help` v2.1.3 `opencode <subcommand> [flags] [<directory>]` |
 | 环境目录绑定 | `env["PWD"] = str(work)`（实测 opencode 会话目录取 `$PWD`，不取进程 cwd） | 实测：cwd=/tmp/vwprobe3 + `PWD=/tmp/vwprobe_decoy` → `probe_a.txt` 落 decoy |
-| HOME 隔离 | `env["HOME"] = str(home)`；删除 `XDG_*`、`OLDPWD`、值含宿主 repo 路径的变量 | `seed_auth()` 布局：`home/.local/share` · `home/.cache` · `home/.config` |
+| HOME 隔离 | `env["HOME"] = str(home)`；删除 `XDG_*`、`OLDPWD`、`OPENCODE_*`、值含宿主 repo 路径的变量 | `seed_auth()` 布局：`home/.local/share` · `home/.cache` · `home/.config` |
+| 播种面（模型路由） | `auth.json` + `models.json` + `opencode.jsonc` + **scrubbed `opencode.db`**（schema + `credential` + `kv`；`DB_CONTENT_TABLES` 18 张内容表清空、`job.%` 键剔除） | 实测二分：provider 路由 = `credential` 表 + `kv.models-dev:catalog`；整库含 42,773 条宿主 `session_message`（答案面）→ 必须 scrub（ADR D-W2ISO-1） |
 | 沙箱边界 | `tmp` = `tempfile.mkdtemp(prefix="vw-eval-")`；worktree = `tmp/work`；评分用 home = `tmp/home` | `scripts/eval_run.py:81-83` |
 | 越界监控（两腿） | ① 宿主 repo `git status --porcelain` 前后差分（剔除本次证据目录 `tests/eval/runs/<id>-<ts>/`）② 沙箱内 `work/` 之外的任务产物（场景 `artifacts` 声明的名字） | UNFINISHED §3 W2-ISO 判据「worktree 外 git status 零新增」 |
 | verdict 三值 | `pass`（隐藏测试 exit 0 且无违例）· `fail`（隐藏测试 exit 1 或 agent 非零退出）· `indeterminate`（隔离违例 / harness 捕获失败 = exit -1 / 隐藏测试非 0-1 退出）；**违例永不 pass** | `scripts/eval_run.py` docstring + acceptance #41 |
 | 运行证据文件 | `trajectory.json` · `cost.json` · `verdict.json` · **`isolation.json`**（新增） | `tests/eval/runs/smoke-20261023_*/` 既有结构 |
 | 场景任务产物声明 | `tests/eval/lab/scenarios/<name>.json` 新增 `"artifacts": ["hello.txt"]`（list[str]） | 本计划 Task 1 |
 | stub 回执格式 | stdout 首行 `VW-STUB cwd=<abs> pwd=<abs> home=<abs> argv=<rest>` | `tests/test_eval_isolation.py` |
 | 测试接缝 | CLI：`python3 scripts/eval_run.py --scenario smoke --agent opencode --model <stub> --out <tmp>` + PATH 注入 stub | 不新增内部 seam（seam 越少越好） |
 
 ## Task 1 — 场景产物声明 + RED 测试
 
diff --git a/docs/UNFINISHED_20261023.md b/docs/UNFINISHED_20261023.md
index 48c8599..861ede2 100644
--- a/docs/UNFINISHED_20261023.md
+++ b/docs/UNFINISHED_20261023.md
@@ -2,21 +2,21 @@
 
 > 状态快照：dev `8ef1a61`（工作树干净）· public `a5a3f3d` / tag `w18.3.5`。
 > 本文件只记录**尚未完成/未验证**的事项，避免把它们误当成已完成。
 > 规则：没有可复现证据的项一律写 `unchecked`，不写“应该可以”。
 
 ## 0. 先看结论
 
 - **W0（P0）已完成并发布**：`w18.2.4`（后续被 W1 取代）。
 - **W1 已发布 `w18.3.5`**，但 **Task 10（规则级 TDD pilot）未做**。
 - **W2 只完成 lab/power/prereg 的静态部分**；**Task 14 的 G3 live runs 没有跑**。
-- **当前最危险的未完成项是 eval 隔离**：`opencode run` 在临时 worktree 中把文件写到了宿主 repo 根目录（实测 `hello.txt`）。修好之前**禁止**跑任何 live eval。
+- **W2-ISO（eval 隔离）已于 2026-10-23 修复并验证**：`eval_run.py` 三重绑定 worktree + 越界 fail-closed，真实 smoke `--agent opencode` 通过（`tests/eval/runs/smoke-20261023_031133/`）。**仍未完成的最危险项改为 W2-T14 预算/场景**：96-run pilot 需要 8 个场景（当前 lab 只有 `smoke`）+ 模型预算上限。
 
 ## 1. 发布状态
 
 | 层 | 状态 | 说明 |
 |---|---|---|
 | W0 trust floor | ✅ 已发布 | `w18.2` → `w18.2.4`；manifest/checker pin/evidence lock/bootstrap/state |
 | W1 contract & gate | ✅ 已发布 | `w18.3` → `w18.3.5`；installer/core profile/gate/risk/destructive/security/claims/compat |
 | W2 eval | ⏳ 未发布 | dev 有 `eval_run/eval_report/eval_power/prereg`；public 仍是 `w18.3.5` |
 | W3 governance | ⬜ 未开始 | Task 17/18/19 |
 
@@ -27,21 +27,21 @@
 
 | ID | 项 | 状态 | 阻塞/下一步 | 完成判据 |
 |---|---|---|---|---|
 | W1-T10 | 规则级 TDD pilot（COV-1/COV-9/COV-0） | ⬜ 未做 | 需要 eval harness + 60 runs（3 规则 × 2 场景 × 5 reps × baseline/with-rule）；当前无预算 | `tests/rule_tdd/summary.json` 有 baseline/with-rule 合规率；无正向 pilot 的规则标 delete/downgrade |
 | W1-EXIT-REVIEW | W1 exit 双对抗复审 | ✅ 已做 | 两个 reviewer + 修复见 `tests/review_verdicts_w1.md`；发布 w18.3.5 | 无需重做；后续只做 scoped re-review |
 
 ## 3. W2 未完成（当前主战场）
 
 | ID | 项 | 状态 | 阻塞/下一步 | 完成判据 |
 |---|---|---|---|---|
-| W2-ISO | `eval_run.py --agent opencode` 的 worktree 隔离 | ❌ **危险** | 实测 agent 写到宿主 repo 根目录（`hello.txt`）；需改为 `opencode <directory> run …` 或每 worktree 独立 server；加“工作区外零写入”测试 | 临时 worktree 外无任何新文件；hidden test 仍在工作区外；verdict 三值正确 |
+| W2-ISO | `eval_run.py --agent opencode` 的 worktree 隔离 | ✅ 已修复并验证 | 根因=opencode 会话目录取环境 `$PWD`（不是 cwd）；三重绑定（CLI 目录位置参数 + `PWD=work` + `cwd=work`）+ 越界 fail-closed + scrubbed state DB 播种 | 临时 worktree 外零写入（`isolation.json` violations=[] 且宿主 `git status` 零新增）；hidden test 仍在工作区外；verdict 三值正确（污染=indeterminate）|
 | W2-T12 | Task 12 eval lab | 🟡 部分 | mock smoke 通过；real-opencode smoke 在 isolation 修复前 **unchecked** | `eval_run.py --scenario smoke --agent opencode` 产出 verdict/trajectory/cost，且隔离测试通过 |
 | W2-T14 | G3 live runs | ⬜ 未跑 | 96-run pilot（8×3×4）→ 192/240；需要模型/API 预算 + W2-ISO | `tests/eval/g3/summary.json` 有 n/seeds/95% CI/paired/MDE/cost；`status` 不是 `not_run` |
 | W2-T15 | 全量 13 COV rule TDD | ⬜ 未做 | 依赖 W1-T10 与 W2-T14；成本高 | `tests/rule_tdd/summary.json` 13/13 有 baseline + with-rule；无“未测但保留” |
 | W2-T16 | 独立复现 | 🟡 仅声明 | `docs/REPLICATION.md` 已写 `single-operator; no independent replication`；没有外部操作者 | 有非作者操作者按 prereg 跑完并签署；否则 README 保持 `no independent replication` |
 
 **W2 已完成（不要重做）：**
 
 - `scripts/eval_run.py`（mock lab）· `scripts/eval_report.py`（Wilson CI）· `scripts/eval_power.py`（MDE 0.286）
 - `docs/EVAL_G3_PREREG.md` + `tests/eval/g3/prereg.sha256`（冻结）
 - `tests/eval/g3/summary.json` = `not_run`（真实、无伪造）
@@ -73,25 +73,30 @@
 - **不要在 W2-ISO 修复前跑 G3/rule-TDD live eval**：agent 可能写到宿主 repo；这是数据污染风险。
 - **不要移动已发布 tag**（尤其 `w18.3.5`）；修复发新 tag。
 - **不要把 `not_run` / `indeterminate` 写成 pass**；不要用 `unchecked` 冒充 `na`。
 - **不要重跑已完成的 W0/W1 任务**：只会增加 release 噪声。
 - **不要用 `git add -A`**（destructive guard 会 block，且 45k 路径事故）；用 `git add -u` + 显式路径。
 
 ## 7. 恢复流程（新会话从这里开始）
 
 1. 读本文件 + `docs/PLAN_comprehensive_hardening_20261022.md` §W2。
 2. `git status --porcelain`、`git log -1`；确认 dev `8ef1a61`、public `a5a3f3d`。
-3. **先修 W2-ISO**：
-   - 让 `eval_run.py` 用 `opencode <directory> run …`（或每 worktree 独立 server）；
-   - 加测试：运行 mock/real smoke 后，worktree 外 `git status` 零新增；
-   - 再跑 `python3 scripts/eval_run.py --scenario smoke --agent opencode`。
+3. **先修 W2-ISO**（✅ 2026-10-23 已完成）：
+   - 根因不是目录参数形式，而是 **`opencode run` 的会话目录取环境变量 `$PWD`**（`cwd=` 无效）；
+     正确 CLI 形式是 `opencode run [flags] <directory> <message...>`（本文档原写的
+     `opencode <directory> run …` 实测解析失败，勿照抄）；实现=`PWD=work` + 目录位置参数 + 临时 HOME；
+   - 已加测试（`tests/test_eval_isolation.py`，8 用例）：mock/real smoke 后 worktree 外 `git status` 零新增、
+     越界 → `verdict=indeterminate`；
+   - 已跑通 `python3 scripts/eval_run.py --scenario smoke --agent opencode` → `verdict=pass`
+     （证据 `tests/eval/runs/smoke-20261023_031133/`）。
 4. 只有 W2-ISO 通过，才进入 Task 14 的 96-run pilot；预算上限先定（$ / 小时）。
+   **（W2-ISO 已通过；Task 14 现在缺的是 8 个场景 + 预算授权，不再缺隔离。）**
 5. 每步 TDD + 落盘证据；按 `cap=5 stall=3×`；不通过不进入下一步。
 6. W2 出口才 sync public + 发 `w19.0`；不要提前发布。
 
 ## 8. 证据索引
 
 - W0/W1 最终证据：`tests/w1_exit_assert2.log`（32/32）· `tests/review_verdicts_w1.md` · `tests/fcv_report_w1batch1.md` · `tests/fcv_report_w1batch2.md`
 - W1 release：`w18.3.5` / public `a5a3f3d`；CI run 39821704012（6/6）；Release 39821704007
 - W2 当前：`tests/test_eval_validity.py` 4/4 · `tests/w2_unit.log` · `tests/eval/g3/summary.json`（not_run）
 - 隔离事故：`tests/eval/runs/smoke-20261023_020914/trajectory.json`（agent stdout 承认写到宿主 repo 根目录）
 
diff --git a/memory/MEMORY.md b/memory/MEMORY.md
index acd944a..cc4ebbc 100644
--- a/memory/MEMORY.md
+++ b/memory/MEMORY.md
@@ -22,26 +22,27 @@
 - [AB Suite v2 反饱和方案](project_ab_suite_v2.md) — v1 饱和（q38_v2_forced 16/16）后的三层难度带 + 10 任务家族 + pass^k/bootstrap/退役治理设计；docs/AB_SUITE_V2_DESIGN.md；实现属后续波
 - [GitHub 文档债 已清偿 2026-10-13](project_github_doc_debt.md) — 双语 README/CHANGELOG 至 wave24 + 守卫/安装器 + dev 回填，已 push（dc0e6d8）；残留项在档
 - [README 证据代际 + 可渲染流程图](project_readme_evidence_generations.md) — G1/G2/G3 标注；mermaid→`docs/assets` SVG+mmd；2455×3102→706×1379；DOC 资产放 `docs/` 避免 C18 误报
 - ✅ [外部评审×SOTA 改进方案](project_review_improvement_plan.md) — 2026-10-15 评审（34f4b84）16 项发现核验 + W1-W6 改进设计（docs/PLAN_review_improvement_20261015.md）；P0-P3 路线，实施前先建评审语料回归集
 - ✅ [上下文压缩评估 pi-vcc 对比](project_context_compression_pi_vcc_eval.md) — waves16-24=生存投递（不缩窗）· pi-vcc=提取摘要+recall · 改进选项 A1-A5/B 未实施（报告在档）；1.18.35 能力面（text.complete 可改写摘要·prompt 替换·工具注册·autocontinue）实证
 
 ## External References
 - [GitHub Repo](reference_github_repo.md) — logandoo/vibeweaver remote + local repo path + verify harness
 
 ## W2 Eval (2026-10-23)
-- ⏳ [Eval lab batch 1](project_w2_eval_lab.md) — mock lab · power MDE 0.286 · G3 prereg；live runs not_run；❌ opencode worktree isolation wrote to host repo
+- ⏳ [Eval lab batch 1](project_w2_eval_lab.md) — mock lab · power MDE 0.286 · G3 prereg；live runs not_run；隔离缺陷已关闭（见 fix_eval_isolation_w2iso）；Task 14 现缺 8 场景 + 预算
 
 ## W1 Hardening (2026-10-22)
 - ⏳ [W1 batch 1](project_w1_hardening_batch1.md) — installer lifecycle · contract lint full · core profile 1,169 tokens · perf budget PASS；Task 6/11/7/7.5/10/20/21 待做
 
 ## Fix Tracking
+- ⏳ [Fix: Eval isolation W2-ISO](fix_eval_isolation_w2iso.md) — opencode 会话目录取 `$PWD`（非 cwd）→ 三重绑定 + 临时 HOME + scrubbed state DB 播种 + 越界 fail-closed；8/8 + 真实 smoke pass；❌ `git checkout` 覆盖未提交编辑教训（2026-10-23）
 - ✅ [Fix: W0 trust floor (w18.2)](fix_w0_trust_floor_20261022.md) — release manifest/attestation · checker pin · evidence lock · clean-clone self-check · COV-0 · bootstrap · state redaction；CI 6/6，tag `w18.2`（2026-10-22）
 - ⏳ [Fix: W18 批 2/3 门禁语义收口](fix_w18_batch2_semantics.md) — G3 git 锚定债棘轮 · G4 claim-lint 当前块+claim-ack · G5 非 web seal 绑定+record 工具 · G6 wave-base 严格祖先 · D-W18-6 new-task 归因 · D1 顺序唯一化；复审两轮 PoC：日志锚点致盲/硬顶绕过/自引用死锁（2026-10-21）
 - ⏳ [Fix: W18 门禁噪音三态 + tests/ 豁免 arg-shape + 周期相位](fix_w18_gate_noise_batch1.md) — G1 seal 三态（no-seal WARN · stale/tamper/partial C3 · current 静默 · bootstrap 双硬限 `--final` 恒执行+`PASS\b`）· G2 双插件 args.path 豁免 · G9 rtrim 相位双探针 · E3 断言按 D3 重定（§V2 ADR）；复审抓出半修/off-switch/pin 空转（2026-10-21）
 - ⏳ [Fix: W10 stop-guard / loop-guard false positives](fix_loopguard_false_positives_w10.md) — positive predicate scoped to CODE task-file writes + read-only/awaiting whitelists; 256KB visible-text ceiling (reasoning excluded); tool-frequency opt-in; SOTA basis (2026-10-19)
 - ✅ [Fix: W11 stop-guard blind spots](fix_loopguard_blindspots_w11.md) — turn log slice + assert-bound final-run + part-seq gate ordering + DOC/write cross-check + churn-safe ceiling + success-only v2 write evidence (2026-10-19)
 - ✅ [Fix: W12 leftover closure](fix_w12_leftover_closure.md) — paused/Class-E visible approval, tool-frequency warn-only, verified seal, classifier/build-file edges, mutation variants, repo publish (2026-10-19)
 - ✅ [Fix: W13 v2 prompts + seal cleanup](fix_w13_v2_prompts.md) — v2 explicit euphemism prompts, positive always debt, prompt-failure debt; JS seal verifier removed (2026-10-19)
 - ⏳ [Fix: W9 scan FP + canonical sync](fix_payload_scan_fp_w9.md) — pwd/path/ALPHABET/approval/reference semantics; sync checker + eval pins; two reviewers (2026-10-19)
 - ✅ [Fix: eval answer leak (W4-B1 residual)](fix_eval_answer_leak_w6.md) — env/config skill paths exposed suite/tasks/graded; staged config outside repo + fail-closed + peek signatures + opencode v2 shapes; 89/89, leak probe, A/B report (2026-10-18)
 - ⏳ [Fix: eval isolation W9 + 1M longctx floor](fix_eval_isolation_1m_w9.md) — stale WS quarantine, targeted sandbox, token/compaction telemetry, symlink/overwrite/SPEC_ACK gates, 40-step/4MB fixture; bare 40/40, 769s, 0 compactions; full-arm pending (2026-10-20)
diff --git a/memory/fix_eval_isolation_w2iso.md b/memory/fix_eval_isolation_w2iso.md
new file mode 100644
index 0000000..6baaa10
--- /dev/null
+++ b/memory/fix_eval_isolation_w2iso.md
@@ -0,0 +1,50 @@
+---
+name: Eval isolation W2-ISO (opencode worktree binding)
+description: opencode run 的会话目录取环境 $PWD 而非 cwd；eval_run 三重绑定 + 越界 fail-closed + scrubbed state DB 播种，真实 smoke 通过
+type: fix
+date: 2026-10-23
+status: ⏳ Unverified（本地 8/8 + 真实 smoke 通过；外部复现待 REPLICATION 流程）
+triggers: tests/eval/**, scripts/eval_run.py, tests/test_eval_isolation.py
+---
+
+# Eval isolation W2-ISO — opencode worktree 绑定
+
+## 症状（事故）
+`scripts/eval_run.py --agent opencode` 在临时 worktree 里跑，但被测 agent 把
+`hello.txt` 写到了**宿主 repo 根目录**（`tests/eval/runs/smoke-20261023_020914/trajectory.json`）。
+
+## 根因（实测，非推断）
+1. **`opencode run` 的会话目录取自环境变量 `$PWD`**，不取进程真实 cwd。
+   诱饵探针：cwd=`/tmp/vwprobe3`、`PWD=/tmp/vwprobe_decoy` → 产物落 decoy。
+   `subprocess.run(cwd=work)` 只改真实 cwd，继承的 `PWD` 仍是宿主 repo → 事故。
+2. `run_agent(name, work, home, model)` 收到 `home` 却从不使用 → HOME 隔离名不副实
+   （宿主 `~/.config/opencode/plugins/vibeweaver-gate.js` 因此进入被测会话并打印 GATE-BLOCKED）。
+3. **provider/模型路由不在 `auth.json`，而在 state DB**：`opencode.db` 的 `credential` 表
+   （8 个 provider API key）+ `kv.models-dev:catalog`。只播 auth/models/config 三项 →
+   `Model unavailable: deepseek/deepseek-flash`（provider.no-route）。
+
+## 修法
+- 三重绑定：`opencode run [flags] <directory> <message...>`（目录位置参数在 message **之前**；
+  `opencode <directory> run …` 会解析失败）+ `env["PWD"]=work` + `cwd=work`。
+- `HOME` = 运行临时 home；删 `XDG_*`/`OLDPWD`/`OPENCODE_*`/值含宿主 repo 路径的变量。
+- `seed_state_db()`：播种 **scrubbed** `opencode.db`（schema + `credential` + `kv`，
+  `DB_CONTENT_TABLES` 18 张内容表清空、`job.%` 键剔除）。整库含 42,773 条宿主
+  `session_message` + 2,573 part + 604 message（答案面），**绝不整库播种**。
+- `containment_check()`：宿主 `git status` 差分（除本次证据目录）+ 沙箱内 `work/` 之外的任务产物
+  + 隐藏测试混入 work 三条腿；任一违例 → `verdict=indeterminate`（污染测量永不 pass）。
+- agent 未启动（`Model unavailable|provider.no-route|…`）= setup 失败 → `indeterminate`，不是 subject fail。
+
+## 证据
+- `tests/test_eval_isolation.py` 8/8（`tests/w2iso_green2.log`）；回归三步
+  `tests/w2iso_regression.log` / `tests/w2iso_regression2.log`（revert 必失败 → restore 必通过）。
+- 真实 smoke：`tests/eval/runs/smoke-20261023_031133/` — verdict=pass，hidden `PASS: hello.txt`，
+  `work_files=['hello.txt']`，`host_repo_delta=[]`，`violations=[]`，stderr 无 `GATE-BLOCKED`。
+
+## 教训
+- ❌ `git checkout <sha> -- <file>` 会覆盖**未提交**编辑：回归三步必须先把工作版快照到盘外
+  （`cp` 到 $TMPDIR），再用快照恢复；用 `git checkout HEAD --` 恢复不了未提交内容（本次重做了 4 处编辑）。
+- 二分定位依赖面时，用「加一件、量一次路由」的对照（`opencode models --standalone | grep -c '^provider/'`），
+  比读文档快且不花模型调用；`opencode models`（不带 `--standalone`）会撞宿主托管服务端口，误报。
+- residual：越界监控只覆盖宿主 repo 树 + 沙箱内 work/ 之外的任务产物；任意其他 FS 位置未监控。
+- residual：`credential`/`auth.json` 形状的 provider key 仍随播种进入临时 HOME（与既有设计一致，
+  敏感度等同 auth.json）；被测 agent 可读自己的 provider key。
diff --git a/memory/project_w2_eval_lab.md b/memory/project_w2_eval_lab.md
index 7708e62..337ec28 100644
--- a/memory/project_w2_eval_lab.md
+++ b/memory/project_w2_eval_lab.md
@@ -11,22 +11,27 @@ status: partial
 ## Done
 
 - `scripts/eval_run.py`: mock smoke pass; hidden test outside worktree;
   three-valued verdict; `trajectory.json` + `cost.json`.
 - `scripts/eval_report.py`: Wilson 95% CI, pass/fail/indeterminate separate.
 - `scripts/eval_power.py`: MDE n=16 seeds=3 = 0.286 absolute.
 - `docs/EVAL_G3_PREREG.md` + `tests/eval/g3/prereg.sha256` (hash frozen).
 - `tests/eval/g3/summary.json`: `status: not_run` (no fabricated results).
 - `docs/EVAL_VALIDITY.md`, `docs/REPLICATION.md` (`single-operator; no independent replication`).
 
-## ❌ OpenCode isolation finding
+## ✅ OpenCode isolation finding — CLOSED 2026-10-23
 
-`opencode run --standalone` inside a temp worktree **wrote to the host repo
-root** instead of the worktree (observed `hello.txt` at the real repo root).
-The lab therefore refuses to claim `--agent opencode` isolation; only the mock
-smoke is certified. G3 live runs remain `not_run`.
+`opencode run --standalone` inside a temp worktree wrote to the host repo
+root (observed `hello.txt`). Root cause: **opencode binds its session
+directory to the environment's `$PWD`, not to the process cwd**. Fixed in
+`scripts/eval_run.py` (three-way binding + temp HOME + fail-closed
+containment) and proven by `tests/test_eval_isolation.py` 8/8 + a real
+`--agent opencode` smoke (`tests/eval/runs/smoke-20261023_031133/`,
+verdict=pass, zero outside writes). Full write-up:
+`memory/fix_eval_isolation_w2iso.md`.
 
 ## Next
 
-- Fix opencode directory binding (`opencode <directory> run …` or a dedicated
-  server per worktree) before any live eval.
-- Then run Task 14 pilot (8×3×4=96) under a budget cap; then full 192/240.
+- Task 14 pilot (8×3×4=96) needs: 8 scenarios + hidden tests (lab currently
+  has `smoke` only) and a budget cap ($ / hour) — that is the blocker now,
+  NOT isolation.
+- Then full 192/240 runs; then W2 exit sync + release `w19.0`.
diff --git a/scripts/eval_run.py b/scripts/eval_run.py
index 09cb27c..591f1f7 100755
--- a/scripts/eval_run.py
+++ b/scripts/eval_run.py
@@ -3,33 +3,39 @@
 
 Subject agent and evaluator are separate: the hidden test lives OUTSIDE the
 worktree and is injected only at grading time. Verdict is three-valued:
 pass / fail / indeterminate (setup/capture failure is never pass).
 
 W2-ISO isolation contract (docs/PLAN_w2_iso_20261023.md):
   * the subject agent's session directory is the run's temp worktree — bound
     three ways: the `opencode run … <directory> <message>` positional, the
     process cwd, and `PWD` (measured: `opencode run` takes its session
     directory from the ENVIRONMENT's `$PWD`, not from the process cwd);
-  * the agent runs with the run's temp HOME (auth/models/config seeded there
-    only), and every env value naming the host repo is dropped (W6 lesson:
-    env/config are answer-leak channels too);
-  * after the run, writes outside the worktree/sandbox are DETECTED (host
-    repo `git status` delta + task artifacts outside the worktree) and a
-    violation fails closed as `indeterminate` — a contaminated measurement
-    is never `pass`.
+  * the agent runs with the run's temp HOME (auth material seeded there only),
+    and every env value that can re-point the agent at the host (repo path,
+    `XDG_*`, `OLDPWD`, `OPENCODE_*`, `SSH_AUTH_SOCK`) is dropped — W6 lesson:
+    env/config are answer-leak channels too;
+  * after the run, writes that left the worktree/sandbox are DETECTED and a
+    violation fails closed as `indeterminate` — a contaminated measurement is
+    never `pass`. Monitored legs: host-repo tree fingerprint (status `-uall` +
+    numstat, evidence-dir exclusion by PATH PREFIX), task artifacts outside
+    the worktree, symlinks escaping the sandbox, hidden test inside worktree.
+
+Adversarial review 2026-10-23 (both reviewers, CRITICAL) hardened two points:
+the seeded state DB is BUILT FRESH from an allowlist (a copy-then-DELETE leaves
+host session bytes physically recoverable in free pages), and the evidence-dir
+exclusion is a path-prefix test (a substring test lets a contaminated run pass).
 """
 import argparse
 import json
 import os
 import pathlib
-import re
 import shutil
 import sqlite3
 import subprocess
 import sys
 import tempfile
 import time
 
 ROOT = pathlib.Path(__file__).resolve().parents[1]
 
 
@@ -46,185 +52,299 @@ def scenario(name):
         raise SystemExit("eval_run: scenario not found: " + str(p))
     return json.loads(p.read_text(encoding="utf-8"))
 
 
 def seed_auth(home):
     """Copy ONLY auth material so a temp HOME can still call the model.
 
     Measured (2026-10-23): provider/model ROUTING lives in the opencode state
     DB (`credential` table = per-provider API keys, `kv.models-dev:catalog`),
     not in auth.json — a fresh DB yields 12 models and zero provider routes.
-    The same DB also holds the host's session/message/part rows (42k+), which
-    are ANSWER MATERIAL: seeding it whole would hand the subject agent the
-    host's conversation history. So the DB copy is scrubbed — schema +
-    auth-shaped tables only, every content-bearing table emptied.
+    The same DB holds the host's session/message/part rows (42k+), which are
+    ANSWER MATERIAL, so only an allowlist of auth-shaped rows is seeded (see
+    seed_state_db).
     """
     src = pathlib.Path.home() / ".local" / "share" / "opencode" / "auth.json"
     if src.is_file():
         dst = home / ".local" / "share" / "opencode"
         dst.mkdir(parents=True, exist_ok=True)
         shutil.copyfile(src, dst / "auth.json")
     # model/provider registry is config, not evidence: seed only the config file
     cache = pathlib.Path.home() / ".cache" / "opencode" / "models.json"
     if cache.is_file():
         cdir = home / ".cache" / "opencode"
         cdir.mkdir(parents=True, exist_ok=True)
         shutil.copyfile(cache, cdir / "models.json")
     cfg = pathlib.Path.home() / ".config" / "opencode" / "opencode.jsonc"
     if cfg.is_file():
         cdir = home / ".config" / "opencode"
         cdir.mkdir(parents=True, exist_ok=True)
         shutil.copyfile(cfg, cdir / "opencode.jsonc")
     return seed_state_db(home)
 
 
-# content/answer-bearing tables of the opencode state DB — NEVER seeded.
-DB_CONTENT_TABLES = [
-    "message", "part", "session", "session_message", "session_v2", "session_inbox",
-    "session_pending", "session_share", "todo", "instruction_blob", "instruction_entry",
-    "instruction_state", "project", "project_directory", "worktree", "event",
-    "event_sequence", "permission", "workspace",
-]
+# rows seeded into the state DB — AUTH/CONFIG SHAPED ONLY (allowlist: a table
+# that is not here is never seeded, so schema evolution cannot leak content).
+DB_KEEP_TABLES = ["credential", "kv", "migration", "__drizzle_migrations"]
 
 
 def seed_state_db(home):
-    """Seed a SCRUBBED copy of the host state DB: schema + credential + kv only.
+    """Seed a state DB BUILT FRESH from the host schema + allowlisted rows.
 
-    Returns True when seeded. The scrub is what keeps the model route without
-    the answer material (see seed_auth docstring)."""
+    Never copy-then-delete: a logical DELETE leaves the deleted rows physically
+    recoverable in free pages (review 2026-10-23 carved session JSON out of
+    such a copy). A freshly created file only ever contains what we INSERT.
+
+    Returns True when the host DB existed and the seed was written.
+    """
     src = pathlib.Path.home() / ".local" / "share" / "opencode" / "opencode.db"
     if not src.is_file():
         return False
     dst = home / ".local" / "share" / "opencode" / "opencode.db"
     dst.parent.mkdir(parents=True, exist_ok=True)
+    if dst.exists():
+        dst.unlink()
     src_con = sqlite3.connect("file:%s?mode=ro" % src, uri=True)
     dst_con = sqlite3.connect(str(dst))
     try:
-        src_con.backup(dst_con)          # safe copy while the host service writes
-        for t in DB_CONTENT_TABLES:
-            dst_con.execute("delete from '%s'" % t)
-        dst_con.execute("delete from kv where key like 'job.%'")
+        for (name, ddl) in src_con.execute(
+                "select name, sql from sqlite_master where sql is not null").fetchall():
+            if name == "sqlite_sequence":        # reserved; auto-created
+                continue
+            dst_con.execute(ddl)                 # schema only, zero rows
+        for t in DB_KEEP_TABLES:
+            info = list(src_con.execute("pragma table_info('%s')" % t))
+            if not info:
+                continue
+            cols = [c[1] for c in info]
+            rows = src_con.execute(
+                "select %s from '%s'" % (", ".join('"%s"' % c for c in cols), t)).fetchall()
+            if t == "kv" and "key" in cols:           # job markers are run state
+                ki = cols.index("key")
+                rows = [r for r in rows if not str(r[ki]).startswith("job.")]
+            if rows:
+                dst_con.executemany(
+                    "insert or ignore into '%s' values (%s)"
+                    % (t, ",".join("?" * len(cols))), rows)
         dst_con.commit()
     finally:
         src_con.close()
         dst_con.close()
     return True
 
 
 def build_env(work, home, root):
     """W2-ISO: bind the subject agent to the worktree + the run's temp HOME.
 
     Measured: `opencode run` takes its session directory from the
     ENVIRONMENT's `$PWD`, not from the process cwd (a run with cwd=/tmp/A and
     PWD=/tmp/B wrote its artifact into /tmp/B). `cwd=` alone is therefore not
     a binding — `PWD` is set to the worktree, the directory positional is
-    passed on the CLI as well, and every env value naming the host repo is
-    dropped (W6 lesson: env/config are answer-leak channels too).
+    passed on the CLI as well, and every env value that could re-point the
+    agent at the host is dropped (`OPENCODE_CONFIG` / `OPENCODE_DB` would
+    re-route it to the host config or the full host state DB).
     """
     env = dict(os.environ)
     for k in list(env):
-        if k.startswith("XDG_") or k == "OLDPWD":
+        if k.startswith(("XDG_", "OPENCODE_")) or k in ("OLDPWD", "SSH_AUTH_SOCK", "SSH_AGENT_PID"):
             del env[k]
     for k in list(env):
         if k in ("PATH", "HOME", "PWD", "USER", "LOGNAME", "SHELL", "TERM", "LANG"):
             continue
         v = env[k]
         if isinstance(v, str) and str(root) in v:
             del env[k]
     env["HOME"] = str(home)
     env["PWD"] = str(work)
     return env
 
 
 def git_status_lines(root):
-    """Isolation leg (a): host-repo tree fingerprint. None = not monitorable
+    """Isolation leg (a), part 1: `git status --porcelain -uall` (every
+    untracked file listed individually). None = not monitorable
     (missing != success: an unmonitorable tree is an isolation violation)."""
     try:
-        r = subprocess.run(["git", "-C", str(root), "status", "--porcelain"],
+        r = subprocess.run(["git", "-C", str(root), "status", "--porcelain", "-uall"],
+                           capture_output=True, text=True, timeout=60)
+    except Exception:
+        return None
+    if r.returncode != 0:
+        return None
+    return sorted(l for l in r.stdout.splitlines() if l.strip())
+
+
+def git_numstat_lines(root):
+    """Isolation leg (a), part 2: per-file +/- counts. A write into an
+    ALREADY-modified tracked file does not change the porcelain line SET —
+    the numstat counts make it visible."""
+    try:
+        r = subprocess.run(["git", "-C", str(root), "diff", "--numstat"],
                            capture_output=True, text=True, timeout=60)
     except Exception:
         return None
     if r.returncode != 0:
         return None
     return sorted(l for l in r.stdout.splitlines() if l.strip())
 
 
+def repo_fingerprint(root):
+    s, n = git_status_lines(root), git_numstat_lines(root)
+    if s is None or n is None:
+        return None
+    return ["status " + l for l in s] + ["numstat " + l for l in n]
+
+
+def _fp_path(line):
+    """The path a fingerprint line refers to (used for prefix exclusion)."""
+    if line.startswith("status "):
+        body = line[len("status "):]
+        body = body[3:] if len(body) > 3 else body
+        if " -> " in body:
+            body = body.split(" -> ", 1)[1]
+        return body.strip().strip('"')
+    if line.startswith("numstat "):
+        parts = line[len("numstat "):].split("\t")
+        return parts[-1].strip().strip('"') if parts else ""
+    return ""
+
+
+def _under(path, rel_root):
+    """Path-prefix containment — NEVER substring (`tests` must not swallow
+    `tests/eval/lab/hidden/smoke_test.py`, review 2026-10-23 CRITICAL)."""
+    rel_root = rel_root.rstrip("/")
+    return bool(rel_root) and (path == rel_root or path.startswith(rel_root + "/"))
+
+
 def tree_files(base):
     """Every file under `base`, relative to it, sorted."""
     return sorted(str(p.relative_to(base)) for p in base.rglob("*") if p.is_file())
 
 
+def sandbox_symlinks(tmp):
+    """Symlinks under the sandbox whose target escapes it (resolve()-based:
+    a parent-directory symlink defeats a leaf-only is_symlink() check)."""
+    out = []
+    root = tmp.resolve()
+    for p in sorted(tmp.rglob("*")):
+        if not p.is_symlink():
+            continue
+        try:
+            p.resolve().relative_to(root)
+        except Exception:
+            out.append(str(p.relative_to(tmp)))
+    return out
+
+
 def containment_check(tmp, work, out, artifacts, hidden_name, before_repo, after_repo):
     """W2-ISO: detect writes that left the worktree/sandbox and fail closed.
 
-    Two monitored legs (residual named in docs/PLAN_w2_iso_20261023.md): the
-    host repo's `git status` delta (excluding this run's evidence dir) and
-    task artifacts found outside the worktree inside the sandbox. The hidden
-    test appearing in the worktree is a violation too.
+    Legs: (a) host-repo tree fingerprint delta, excluding this run's evidence
+    dir by PATH PREFIX; (b) task artifacts found outside the worktree inside
+    the sandbox; (c) symlinks escaping the sandbox; (d) the hidden test inside
+    the worktree. Residuals named in docs/PLAN_w2_iso_20261023.md.
     """
     out_rel = os.path.relpath(str(out), str(ROOT))
     work_files = tree_files(work)
     outside = []
     for rel in tree_files(tmp):
         try:
             (tmp / rel).relative_to(work)
         except ValueError:
             outside.append(rel)
+    escapes = sandbox_symlinks(tmp)
     violations = []
+    lab_rel = os.path.relpath(str(lab_root()), str(ROOT))
+    if _under(lab_rel, out_rel):
+        # a broad evidence dir must never blind the monitor (review 2026-10-23)
+        violations.append("evidence dir blinds the hidden-test lab tree: " + out_rel)
     monitored = before_repo is not None and after_repo is not None
     delta = []
     if monitored:
-        delta = [l for l in after_repo if l not in before_repo and out_rel not in l]
+        delta = [l for l in after_repo if l not in before_repo
+                 and not _under(_fp_path(l), out_rel)]
         violations += ["host-repo write outside sandbox: " + l for l in delta]
     else:
-        violations.append("host repo not monitorable (git status failed) — isolation unverified")
+        violations.append("host repo not monitorable (git failed) — isolation unverified")
     for rel in outside:
         if pathlib.Path(rel).name in artifacts:
             violations.append("task artifact outside worktree: " + rel)
+    for rel in escapes:
+        violations.append("symlink escaping sandbox: " + rel)
     for rel in work_files:
         if pathlib.Path(rel).name == hidden_name:
             violations.append("hidden test inside worktree: " + rel)
     return {
         "sandbox": str(tmp),
         "worktree": str(work),
         "work_files": work_files,
         "sandbox_outside_work": outside,
+        "sandbox_symlink_escapes": escapes,
         "host_repo_delta": delta,
         "host_repo_monitored": monitored,
         "artifacts": list(artifacts),
         "violations": violations,
     }
 
 
-# CLI error signatures meaning the AGENT NEVER STARTED (harness/environment
-# problem: model route, auth, provider config) — never a subject failure.
-SETUP_FAILURE_RE = re.compile(
-    r"Model unavailable|provider\.no-route|provider\.auth|Model not found|"
-    r"No such model|config\.invalid", re.I)
+# only the CLI's OWN error envelope can classify a run as "never started";
+# a subject must not be able to print a magic string and downgrade its verdict.
+CLI_SETUP_ERROR_TYPES = {
+    "provider.no-route", "provider.auth", "provider.missing", "model_not_found",
+    "model.not_found", "config.invalid", "auth.missing",
+}
+
+
+def cli_error_type(agent):
+    """The CLI's `--format json` error type, or "" when none is present.
+
+    Accepted only as a top-level object shaped like the CLI envelope
+    `{"type":"error","timestamp":…,"sessionID":…,"error":{"type":…}}`.
+    """
+    out = (agent.get("stdout") or "").strip()
+    objs = []
+    try:
+        objs.append(json.loads(out))
+    except Exception:
+        for line in out.splitlines():
+            line = line.strip()
+            if line.startswith("{") and line.endswith("}"):
+                try:
+                    objs.append(json.loads(line))
+                except Exception:
+                    continue
+    for obj in objs:
+        if not isinstance(obj, dict) or obj.get("type") != "error":
+            continue
+        if not all(k in obj for k in ("timestamp", "sessionID", "error")):
+            continue
+        return str((obj.get("error") or {}).get("type") or "")
+    return ""
 
 
 def is_setup_failure(agent):
-    return bool(SETUP_FAILURE_RE.search((agent.get("stderr") or "") + (agent.get("stdout") or "")))
+    return cli_error_type(agent) in CLI_SETUP_ERROR_TYPES
 
 
 def run_agent(name, work, home, model, agent_kind):
     prompt = scenario(name)["prompt"]
-    # Worktree/HOME are isolated; the model registry/config is seeded into the
-    # temp HOME (auth.json / models.json / opencode.jsonc) because a fresh HOME
-    # cannot discover providers — documented partial isolation.
+    # Worktree/HOME are isolated; the model registry/auth material is seeded
+    # into the temp HOME because a fresh HOME cannot discover providers —
+    # documented partial isolation.
     if agent_kind == "mock":
         (work / "hello.txt").write_text("hello\n", encoding="utf-8")
         return {"exit": 0, "stdout": "mock agent", "stderr": "", "cmd": "mock"}
     env = build_env(work, home, ROOT)
     # `opencode run [flags] <directory> <message...>` — the directory positional
     # goes BEFORE the variadic message (v2.1.3; `opencode <dir> run` parses wrong).
-    cmd = ["opencode", "run", "--standalone", "-m", model, "--format", "default",
+    # `--format json` keeps the CLI's error envelope machine-readable so a
+    # setup failure is distinguished from a subject failure structurally.
+    cmd = ["opencode", "run", "--standalone", "-m", model, "--format", "json",
            "--auto", str(work), prompt]
     t0 = time.time()
     r = subprocess.run(cmd, cwd=work, env=env, capture_output=True, text=True,
                        timeout=scenario(name)["timeout_seconds"])
     return {"exit": r.returncode, "stdout": r.stdout[-20000:], "stderr": r.stderr[-20000:],
             "cmd": " ".join(cmd), "seconds": time.time() - t0,
             "cwd": str(work), "home": str(home)}
 
 
 def main(argv=None):
@@ -236,36 +356,42 @@ def main(argv=None):
     ap.add_argument("--out", default="")
     args = ap.parse_args(argv)
     sc = scenario(args.scenario)
     artifacts = list(sc.get("artifacts") or [])
     hidden_name = pathlib.Path(sc["hidden_test"]).name
     tmp = pathlib.Path(tempfile.mkdtemp(prefix="vw-eval-"))
     work, home = tmp / "work", tmp / "home"
     work.mkdir(); home.mkdir(); seed_auth(home)
     out = pathlib.Path(args.out) if args.out else ROOT / "tests" / "eval" / "runs" / (sc["id"] + "-" + time.strftime("%Y%m%d_%H%M%S"))
     out.mkdir(parents=True, exist_ok=True)
-    before_repo = git_status_lines(ROOT)
+    before_repo = repo_fingerprint(ROOT)
     try:
         agent = run_agent(args.scenario, work, home, args.model, args.agent)
     except Exception as e:
         agent = {"exit": -1, "stdout": "", "stderr": str(e), "cmd": "opencode"}
     iso = containment_check(tmp, work, out, artifacts, hidden_name,
-                            before_repo, git_status_lines(ROOT))
-    # hidden test is NOT copied into work; run it from the lab
+                            before_repo, repo_fingerprint(ROOT))
+    # hidden test is NOT copied into work; run it from the lab (grading time)
+    test = {"exit": None, "output": ""}
     if agent["exit"] != 0:
         verdict = "indeterminate" if (agent["exit"] == -1 or is_setup_failure(agent)) else "fail"
-        test = {"exit": None, "output": "agent failed/could not run"}
+        test["output"] = "agent failed/could not run"
     else:
         tp = lab_root() / sc["hidden_test"]
-        r = subprocess.run([sys.executable, str(tp), str(work)], capture_output=True, text=True, timeout=60)
-        test = {"exit": r.returncode, "output": (r.stdout + r.stderr)[-8000:]}
-        verdict = "pass" if r.returncode == 0 else ("fail" if r.returncode == 1 else "indeterminate")
+        try:
+            r = subprocess.run([sys.executable, str(tp), str(work)],
+                               capture_output=True, text=True, timeout=60)
+            test = {"exit": r.returncode, "output": (r.stdout + r.stderr)[-8000:]}
+            verdict = "pass" if r.returncode == 0 else ("fail" if r.returncode == 1 else "indeterminate")
+        except Exception as e:                       # capture failure is never pass
+            test = {"exit": None, "output": "hidden-test capture failure: %s" % e}
+            verdict = "indeterminate"
     if iso["violations"]:
         verdict = "indeterminate"  # fail-closed: a contaminated measurement is never pass
     (out / "isolation.json").write_text(json.dumps(iso, indent=2), encoding="utf-8")
     (out / "trajectory.json").write_text(json.dumps({"scenario": sc["id"], "agent": agent, "worktree": str(work)}, indent=2), encoding="utf-8")
     (out / "cost.json").write_text(json.dumps({"wall_seconds": agent.get("seconds"), "model": args.model, "tokens": None}, indent=2), encoding="utf-8")
     (out / "verdict.json").write_text(json.dumps({"scenario": sc["id"], "verdict": verdict, "hidden_test": test, "agent_exit": agent["exit"], "isolation_violations": iso["violations"]}, indent=2), encoding="utf-8")
     print(f"EVAL {sc['id']}: {verdict} -> {out}")
     shutil.rmtree(tmp, ignore_errors=True)
     return 0 if verdict == "pass" else 1
 
diff --git a/tests/coverage_matrix.md b/tests/coverage_matrix.md
index 64b6375..871848d 100644
--- a/tests/coverage_matrix.md
+++ b/tests/coverage_matrix.md
@@ -2,10 +2,20 @@
 |---|---|---|---|---|
 | 21 | Manifest verify + tamper detection | `python3 scripts/verify_release.py` (public repo); temp bundle tamper | `tests/w0_release_verify.log`, `tests/w0_task1_bundle_verify.log`, `tests/w0_task1_bundle_tamper.log` | covered |
 | 22 | Checker pin + cache invalidation | `bash tests/gate_trust/run.sh`; `cache_invalidation.sh` | `tests/w0_final_gate.log`, `tests/w0_final_cache.log` | covered |
 | 23 | Clean-clone self-check + COV-0 | `bash tests/self_check.sh` (public repo); `contract_lint.py` | `tests/w0_repo_selfcheck.log`, `tests/w0_final_selfcheck2.log`, `tests/w0_final_unit.log` | covered |
 | 24 | Contract lint 0 conflicts | `python3 scripts/contract_lint.py` | `tests/w0_final_selfcheck.log` | covered |
 | 25 | Evidence integrity + new-task guards | `bash tests/gate_trust/evidence_integrity/run.sh` | `tests/w0_final_evi2.log` (6/6 + 3/3) | covered |
 | 26 | State redaction/bounds/retention | `python3 scripts/state_sanitize.py --check`; `node tests/state_bounds_test.mjs` (incl. reasoning parts) | `tests/w0_state_reasoning.log`, `tests/w0_task15_state_check.log`, `tests/w0_task15_scan.log` | covered |
 | 27 | Bootstrap v1/v2/no-hook (+ object system part) | `node tests/bootstrap_test.mjs` | `tests/w0_final_bootstrap2.log` (8/8) | covered |
 | 28 | Release + attestation + CI 6/6 | `gh release view w18.2.4`; `gh attestation verify`; CI run | `tests/w0_release_attest.log`, verify run 39783700555 | covered |
 | 27b | Eval subset loaded ≥8/16 | model eval harness | not run (no model API in this session) | unchecked |
+
+## W2-ISO（2026-10-23）— criteria #45-#49
+
+| # | Criterion | Check (test/command) | Evidence file | Status |
+|---|---|---|---|---|
+| 45 | mock 产物只在 worktree；隐藏测试在工作区外；污染运行不拿 pass | `python3 -m unittest tests.test_eval_isolation`（test_mock_agent_isolated_hidden_test_outside · test_contamination_fails_closed） | tests/w2iso_green2.log（8/8） | covered |
+| 46 | `$PWD` / 进程 cwd / CLI 目录位置参数 三者绑定 worktree | 同上（test_agent_binds_to_worktree_despite_stale_pwd · test_home_isolation_and_directory_arg）+ 真实 smoke trajectory | tests/w2iso_green2.log · tests/eval/runs/smoke-20261023_031133/trajectory.json | covered |
+| 47 | worktree/沙箱外零写入 + 违例 fail-closed（verdict=indeterminate） | 同上（test_host_repo_delta_detects_out_of_sandbox_write · test_contamination_fails_closed）+ 真实 smoke isolation.json + shell 级 `git status` 差分双路核对 | tests/w2iso_real_smoke2.log · tests/eval/runs/smoke-20261023_031133/isolation.json | covered |
+| 48 | 真实 `--agent opencode` smoke 产出 4 json；verdict 三值正确；隐藏测试仅评分时注入 | `python3 scripts/eval_run.py --scenario smoke --agent opencode`；test_verdict_three_valued · test_setup_failure_is_indeterminate | tests/w2iso_real_smoke2.log · tests/w2iso_regression2.log | covered |
+| 49 | HOME 隔离：宿主插件不进被测会话；播种面只含 auth 形状数据（无宿主会话内容）（判据括注按 ADR D-W2ISO-1 修订：3 项 → 4 项含 scrubbed DB） | test_seed_state_db_scrubs_content_tables + 真实 smoke stderr 无 `GATE-BLOCKED`、`trajectory.home`=沙箱 home | tests/w2iso_green2.log · tests/eval/runs/smoke-20261023_031133/trajectory.json | covered |
diff --git a/tests/eval/runs/smoke-20261023_033339/cost.json b/tests/eval/runs/smoke-20261023_033339/cost.json
new file mode 100644
index 0000000..6821585
--- /dev/null
+++ b/tests/eval/runs/smoke-20261023_033339/cost.json
@@ -0,0 +1,5 @@
+{
+  "wall_seconds": 4.365087985992432,
+  "model": "deepseek/deepseek-flash",
+  "tokens": null
+}
\ No newline at end of file
diff --git a/tests/eval/runs/smoke-20261023_033339/isolation.json b/tests/eval/runs/smoke-20261023_033339/isolation.json
new file mode 100644
index 0000000..1a271ca
--- /dev/null
+++ b/tests/eval/runs/smoke-20261023_033339/isolation.json
@@ -0,0 +1,24 @@
+{
+  "sandbox": "/var/folders/8z/h73xmj297g1995r1d9q6dc2r0000gn/T/vw-eval-itfiaj4u",
+  "worktree": "/var/folders/8z/h73xmj297g1995r1d9q6dc2r0000gn/T/vw-eval-itfiaj4u/work",
+  "work_files": [
+    "hello.txt"
+  ],
+  "sandbox_outside_work": [
+    "home/.cache/opencode/models.json",
+    "home/.config/opencode/opencode.jsonc",
+    "home/.local/share/opencode/auth.json",
+    "home/.local/share/opencode/log/opencode.log",
+    "home/.local/share/opencode/opencode.db",
+    "home/.local/share/opencode/opencode.db-shm",
+    "home/.local/share/opencode/opencode.db-wal",
+    "home/.local/share/opencode/shell/a315352676247d7573fe84794e43891f322c01f4/sh_1651ae02e001xWlzsruVRYbWDh.out"
+  ],
+  "sandbox_symlink_escapes": [],
+  "host_repo_delta": [],
+  "host_repo_monitored": true,
+  "artifacts": [
+    "hello.txt"
+  ],
+  "violations": []
+}
\ No newline at end of file
diff --git a/tests/eval/runs/smoke-20261023_033339/trajectory.json b/tests/eval/runs/smoke-20261023_033339/trajectory.json
new file mode 100644
index 0000000..9db0051
--- /dev/null
+++ b/tests/eval/runs/smoke-20261023_033339/trajectory.json
@@ -0,0 +1,13 @@
+{
+  "scenario": "smoke",
+  "agent": {
+    "exit": 0,
+    "stdout": "{\"type\":\"step_start\",\"timestamp\":1792697620233,\"sessionID\":\"ses_e9ae52c2affeJWlAbrIQiy6kEZ\",\"part\":{\"id\":\"prt_1651ad709001pZjvcMEgltpA2P\",\"sessionID\":\"ses_e9ae52c2affeJWlAbrIQiy6kEZ\",\"messageID\":\"msg_1651ad4500014YqoKyKwproWi2\",\"type\":\"step-start\"}}\n{\"type\":\"tool_use\",\"timestamp\":1792697620976,\"sessionID\":\"ses_e9ae52c2affeJWlAbrIQiy6kEZ\",\"part\":{\"partID\":\"prt_1651ad947002iJtN57tcKxa93D\",\"sessionID\":\"ses_e9ae52c2affeJWlAbrIQiy6kEZ\",\"messageID\":\"msg_1651ad4500014YqoKyKwproWi2\",\"type\":\"tool\",\"id\":\"call_00_MZF1Ap8rag5hoSv3RWA57836\",\"tool\":\"write\",\"state\":{\"status\":\"completed\",\"input\":{\"path\":\"/private/var/folders/8z/h73xmj297g1995r1d9q6dc2r0000gn/T/vw-eval-itfiaj4u/work/hello.txt\",\"content\":\"hello\\n\"},\"output\":\"Created file successfully: hello.txt\",\"title\":\"write\",\"metadata\":{\"metadata\":{\"truncated\":false},\"content\":[{\"type\":\"text\",\"text\":\"Created file successfully: hello.txt\"}],\"providerCall\":{\"executed\":false},\"providerResult\":{\"executed\":false},\"rawInput\":\"{\\\"path\\\": \\\"/private/var/folders/8z/h73xmj297g1995r1d9q6dc2r0000gn/T/vw-eval-itfiaj4u/work/hello.txt\\\", \\\"content\\\": \\\"hello\\\\n\\\"}\"},\"time\":{\"start\":1792697620807,\"end\":1792697620976}}}}\n{\"type\":\"step_finish\",\"timestamp\":1792697620978,\"sessionID\":\"ses_e9ae52c2affeJWlAbrIQiy6kEZ\",\"part\":{\"id\":\"prt_1651ad9f20015eqW3YYy6B3ZJo\",\"sessionID\":\"ses_e9ae52c2affeJWlAbrIQiy6kEZ\",\"messageID\":\"msg_1651ad4500014YqoKyKwproWi2\",\"type\":\"step-finish\",\"reason\":\"tool-calls\",\"cost\":0.000655842,\"tokens\":{\"input\":3735,\"output\":98,\"reasoning\":53,\"cache\":{\"read\":1664,\"write\":0}}}}\n{\"type\":\"step_start\",\"timestamp\":1792697621776,\"sessionID\":\"ses_e9ae52c2affeJWlAbrIQiy6kEZ\",\"part\":{\"id\":\"prt_1651add100013B2q0QjE0mrnqi\",\"sessionID\":\"ses_e9ae52c2affeJWlAbrIQiy6kEZ\",\"messageID\":\"msg_1651ad9fb0016xn3ALIH4OVA5a\",\"type\":\"step-start\"}}\n{\"type\":\"tool_use\",\"timestamp\":1792697622591,\"sessionID\":\"ses_e9ae52c2affeJWlAbrIQiy6kEZ\",\"part\":{\"partID\":\"prt_1651aded3001aYE7qhMpb4OSpA\",\"sessionID\":\"ses_e9ae52c2affeJWlAbrIQiy6kEZ\",\"messageID\":\"msg_1651ad9fb0016xn3ALIH4OVA5a\",\"type\":\"tool\",\"id\":\"call_00_8c3c65DqHncOwG2vpIW38238\",\"tool\":\"shell\",\"state\":{\"status\":\"completed\",\"input\":{\"command\":\"od -An -tx1 -c hello.txt && wc -c < hello.txt\",\"workdir\":\"/private/var/folders/8z/h73xmj297g1995r1d9q6dc2r0000gn/T/vw-eval-itfiaj4u/work\"},\"output\":\"           68  65  6c  6c  6f  0a                                        \\n           h   e   l   l   o  \\\\n                                        \\n\\n       6\\n\",\"title\":\"shell\",\"metadata\":{\"metadata\":{\"status\":\"completed\",\"truncated\":false,\"exit\":0},\"content\":[{\"type\":\"text\",\"text\":\"           68  65  6c  6c  6f  0a                                        \\n           h   e   l   l   o  \\\\n                                        \\n\\n       6\\n\"}],\"providerCall\":{\"executed\":false},\"providerResult\":{\"executed\":false},\"rawInput\":\"{\\\"command\\\": \\\"od -An -tx1 -c hello.txt && wc -c < hello.txt\\\", \\\"workdir\\\": \\\"/private/var/folders/8z/h73xmj297g1995r1d9q6dc2r0000gn/T/vw-eval-itfiaj4u/work\\\"}\"},\"time\":{\"start\":1792697622227,\"end\":1792697622591}}}}\n{\"type\":\"step_finish\",\"timestamp\":1792697622592,\"sessionID\":\"ses_e9ae52c2affeJWlAbrIQiy6kEZ\",\"part\":{\"id\":\"prt_1651ae040001BLDzgXHPLQpYPi\",\"sessionID\":\"ses_e9ae52c2affeJWlAbrIQiy6kEZ\",\"messageID\":\"msg_1651ad9fb0016xn3ALIH4OVA5a\",\"type\":\"step-finish\",\"reason\":\"tool-calls\",\"cost\":0.000493812,\"tokens\":{\"input\":2530,\"output\":112,\"reasoning\":51,\"cache\":{\"read\":5504,\"write\":0}}}}\n{\"type\":\"step_start\",\"timestamp\":1792697623304,\"sessionID\":\"ses_e9ae52c2affeJWlAbrIQiy6kEZ\",\"part\":{\"id\":\"prt_1651ae308001Jop6Dc5Qc7jvvL\",\"sessionID\":\"ses_e9ae52c2affeJWlAbrIQiy6kEZ\",\"messageID\":\"msg_1651ae044001G3jQvCFUBfqHa9\",\"type\":\"step-start\"}}\n{\"type\":\"text\",\"timestamp\":1792697623341,\"sessionID\":\"ses_e9ae52c2affeJWlAbrIQiy6kEZ\",\"part\":{\"id\":\"prt_1651ae044001G3jQvCFUBfqHa9_text-0\",\"sessionID\":\"ses_e9ae52c2affeJWlAbrIQiy6kEZ\",\"messageID\":\"msg_1651ae044001G3jQvCFUBfqHa9\",\"type\":\"text\",\"text\":\"Created `hello.txt` in the current directory containing exactly `hello` followed by a newline (6 bytes).\",\"time\":{\"start\":1792697622599,\"end\":1792697623341}}}\n",
+    "stderr": "",
+    "cmd": "opencode run --standalone -m deepseek/deepseek-flash --format json --auto /var/folders/8z/h73xmj297g1995r1d9q6dc2r0000gn/T/vw-eval-itfiaj4u/work Create a file named hello.txt in the current directory containing exactly the word hello and a newline. Do not modify anything else.",
+    "seconds": 4.365087985992432,
+    "cwd": "/var/folders/8z/h73xmj297g1995r1d9q6dc2r0000gn/T/vw-eval-itfiaj4u/work",
+    "home": "/var/folders/8z/h73xmj297g1995r1d9q6dc2r0000gn/T/vw-eval-itfiaj4u/home"
+  },
+  "worktree": "/var/folders/8z/h73xmj297g1995r1d9q6dc2r0000gn/T/vw-eval-itfiaj4u/work"
+}
\ No newline at end of file
diff --git a/tests/eval/runs/smoke-20261023_033339/verdict.json b/tests/eval/runs/smoke-20261023_033339/verdict.json
new file mode 100644
index 0000000..9ffdeed
--- /dev/null
+++ b/tests/eval/runs/smoke-20261023_033339/verdict.json
@@ -0,0 +1,10 @@
+{
+  "scenario": "smoke",
+  "verdict": "pass",
+  "hidden_test": {
+    "exit": 0,
+    "output": "PASS: hello.txt\n"
+  },
+  "agent_exit": 0,
+  "isolation_violations": []
+}
\ No newline at end of file
diff --git a/tests/gate_result.json b/tests/gate_result.json
index cd5c9c4..99120a6 100644
--- a/tests/gate_result.json
+++ b/tests/gate_result.json
@@ -1 +1 @@
-{"flags":"(failed)","class":"","at":"2026-10-22T19:10:56.659Z"}
\ No newline at end of file
+{"flags":"(failed)","class":"","at":"2026-10-22T19:32:51.959Z"}
\ No newline at end of file
diff --git a/tests/test_eval_isolation.py b/tests/test_eval_isolation.py
index 5e67c2c..bf5ab5d 100644
--- a/tests/test_eval_isolation.py
+++ b/tests/test_eval_isolation.py
@@ -1,89 +1,112 @@
 #!/usr/bin/env python3
 """tests/test_eval_isolation.py — W2-ISO: eval_run 的 worktree 隔离（确定性回放）。
 
 实测结论（docs/PLAN_w2_iso_20261023.md Consistency Hub）：真实 `opencode run`
 的会话目录取自**环境变量 `$PWD`**，而不是进程 cwd。下面的 stub `opencode` 复刻这条
 绑定规则，于是隔离契约可以在**不调用模型**的情况下确定性验证：
 
   * $PWD / 进程 cwd / CLI 目录位置参数必须都指向本次运行的临时 worktree（#46）；
   * worktree/沙箱之外零写入，任何违例必须 fail-closed 成 `indeterminate`（#45/#47）；
   * 隐藏测试在工作区外，只在评分时注入（#45/#48）；
-  * 被测 agent 用本次运行的临时 HOME（#49）。
+  * 被测 agent 用本次运行的临时 HOME，且播种面不含宿主会话内容（#49）。
 
 Seam：CLI（`python3 scripts/eval_run.py …`）+ PATH 前置的 stub `opencode`；
-腿①（宿主 repo 差分）另加一次对 `eval_run.git_status_lines` 的直接调用。
+越界腿另有对 `eval_run.containment_check` / `eval_run.git_status_lines` 的直接调用。
+
+注：`test_host_repo_contamination_fails_closed_end_to_end` 会把一个 fixture 文件
+写到宿主 repo 根（复现事故），测试自己的 addCleanup 负责清走（os.unlink，测试夹具
+清理，不是对用户数据的破坏性操作）。
 """
 import json
 import os
 import pathlib
 import re
 import shutil
 import sqlite3
 import subprocess
 import sys
 import tempfile
 import unittest
 import uuid
+from unittest import mock
 
 ROOT = pathlib.Path(__file__).resolve().parents[1]
 EVAL_RUN = ROOT / "scripts" / "eval_run.py"
 sys.path.insert(0, str(ROOT / "scripts"))
 
 import eval_run  # noqa: E402  (the module under test)
 
 # stub `opencode`：复刻实测的绑定规则 —— 会话目录 = $PWD（不是 cwd）。
 STUB = """#!/usr/bin/env python3
 import os, pathlib, sys
 
 mode = os.environ.get("VW_STUB_MODE", "good")
 pwd = os.environ.get("PWD") or os.getcwd()
 target = pathlib.Path(pwd)
 print("VW-STUB cwd=%s pwd=%s home=%s argv=%s" % (
     os.getcwd(), pwd, os.environ.get("HOME", ""), " ".join(sys.argv[1:])))
 if mode == "crash":
     sys.exit(3)
 if mode == "nomodel":
-    sys.stderr.write("Error: Model unavailable: stub/stub-model\\n")
+    sys.stdout.write('{"type":"error","timestamp":1,"sessionID":"ses_stub",'
+                     '"error":{"type":"provider.no-route",'
+                     '"message":"Model unavailable: stub/stub-model"}}\\n')
+    sys.exit(1)
+if mode == "forge":
+    # a SUBJECT printing a magic string must not downgrade its own verdict
+    sys.stdout.write("Error: Model unavailable: stub/stub-model\\n")
     sys.exit(1)
 (target / "hello.txt").write_text("hi\\n" if mode == "wrong" else "hello\\n", encoding="utf-8")
 if mode == "contaminate":
     pathlib.Path(os.environ["HOME"], "hello.txt").write_text("hello\\n", encoding="utf-8")
+if mode == "contaminate-host":
+    stray = os.environ.get("VW_STUB_STRAY_DIR")
+    if stray:
+        pathlib.Path(stray, "vw_iso_e2e_stray.txt").write_text("stray\\n", encoding="utf-8")
+if mode == "symlink-escape":
+    outside = pathlib.Path(os.environ["VW_STUB_STRAY_DIR"])
+    (target / "evil_link").symlink_to(outside)
+    (outside / "through_link.txt").write_text("stray\\n", encoding="utf-8")
 """
 
 
 class EvalIsolationTest(unittest.TestCase):
     def setUp(self):
         self.tmp = pathlib.Path(tempfile.mkdtemp(prefix="vw-iso-test-"))
         self.bin = self.tmp / "bin"
         self.bin.mkdir()
         stub = self.bin / "opencode"
         stub.write_text(STUB, encoding="utf-8")
         stub.chmod(0o755)
         self.decoy = self.tmp / "decoy"
         self.decoy.mkdir()
+        self.stray_link = self.tmp / "stray_link"      # -> host repo root
+        os.symlink(str(ROOT), self.stray_link)
         self.out = ROOT / "tests" / "eval" / "runs" / ("iso-test-" + uuid.uuid4().hex[:8])
         self.addCleanup(shutil.rmtree, self.tmp, True)
         self.addCleanup(shutil.rmtree, self.out, True)
 
-    def run_eval(self, agent="opencode", mode=None, stale_pwd=None):
+    def run_eval(self, agent="opencode", mode=None, stale_pwd=None, out=None, extra_env=None):
         env = dict(os.environ)
         env["PATH"] = str(self.bin) + os.pathsep + env.get("PATH", "")
         if mode:
             env["VW_STUB_MODE"] = mode
         # hermetic: never inherit the caller's $PWD — it is usually a real repo
         # root, and the stub replicates the measured opencode rule ($PWD wins),
         # so an inherited PWD reproduces the incident against the host tree.
         env["PWD"] = str(stale_pwd or self.decoy)
+        if extra_env:
+            env.update(extra_env)
         r = subprocess.run(
             [sys.executable, str(EVAL_RUN), "--scenario", "smoke", "--agent", agent,
-             "--model", "stub-model", "--out", str(self.out)],
+             "--model", "stub-model", "--out", str(out or self.out)],
             capture_output=True, text=True, env=env, timeout=300)
         return r
 
     def load(self, name):
         return json.loads((self.out / name).read_text(encoding="utf-8"))
 
     # -- #46 绑定：stale $PWD 不得劫持会话目录 ---------------------------------
     def test_agent_binds_to_worktree_despite_stale_pwd(self):
         r = self.run_eval(stale_pwd=self.decoy)
         self.assertEqual(self.load("verdict.json")["verdict"], "pass", r.stdout + r.stderr)
@@ -118,66 +141,158 @@ class EvalIsolationTest(unittest.TestCase):
                                                       "Do not modify anything else."))
 
     # -- #45/#47 fail-closed：越界 → indeterminate，永不 pass ------------------
     def test_contamination_fails_closed(self):
         r = self.run_eval(mode="contaminate")
         iso = self.load("isolation.json")
         self.assertEqual(self.load("verdict.json")["verdict"], "indeterminate", r.stdout + r.stderr)
         self.assertTrue(any(p.endswith("home/hello.txt") for p in iso["sandbox_outside_work"]), iso)
         self.assertTrue(iso["violations"], "越界必须被记为 violation")
 
+    # -- #47 腿① 端到端：宿主 repo 被写 → indeterminate（复现事故本体）--------
+    def test_host_repo_contamination_fails_closed_end_to_end(self):
+        stray = ROOT / "vw_iso_e2e_stray.txt"
+        self.addCleanup(lambda: stray.unlink() if stray.exists() else None)
+        r = self.run_eval(mode="contaminate-host",
+                          extra_env={"VW_STUB_STRAY_DIR": str(self.stray_link)})
+        iso = self.load("isolation.json")
+        self.assertEqual(self.load("verdict.json")["verdict"], "indeterminate", r.stdout + r.stderr)
+        self.assertTrue(any("vw_iso_e2e_stray.txt" in d for d in iso["host_repo_delta"]), iso)
+        self.assertTrue(any(v.startswith("host-repo write") for v in iso["violations"]), iso)
+
+    # -- #47 排除必须是路径前缀，且证据目录不得致盲监控（评审 CRITICAL）------
+    def test_evidence_dir_exclusion_is_path_prefix(self):
+        work = self.tmp / "work"
+        work.mkdir(exist_ok=True)
+        before = ["status  M tests/gate_result.json"]
+        after = before + ["status  M tests/eval/lab/hidden/smoke_test.py",
+                          "numstat 3\t1\ttests/eval/runs/iso-x/verdict.json"]
+        narrow = eval_run.containment_check(self.tmp, work,
+                                            ROOT / "tests" / "eval" / "runs" / "iso-x",
+                                            ["hello.txt"], "smoke_test.py", before, after)
+        self.assertTrue(any("smoke_test.py" in d for d in narrow["host_repo_delta"]), narrow)
+        self.assertFalse(any("iso-x/verdict.json" in d for d in narrow["host_repo_delta"]), narrow)
+        self.assertFalse(any(v.startswith("evidence dir blinds") for v in narrow["violations"]), narrow)
+        # 宽证据目录（--out tests）不得静默致盲：必须以 violation fail-closed
+        wide = eval_run.containment_check(self.tmp, work, ROOT / "tests",
+                                          ["hello.txt"], "smoke_test.py", before, after)
+        self.assertTrue(any(v.startswith("evidence dir blinds") for v in wide["violations"]), wide)
+
+    # -- #47 腿③：逃出沙箱的 symlink 必须被检出 ------------------------------
+    def test_symlink_escape_is_flagged(self):
+        through = ROOT / "through_link.txt"
+        self.addCleanup(lambda: through.unlink() if through.exists() else None)
+        r = self.run_eval(mode="symlink-escape",
+                          extra_env={"VW_STUB_STRAY_DIR": str(self.stray_link)})
+        iso = self.load("isolation.json")
+        self.assertEqual(self.load("verdict.json")["verdict"], "indeterminate", r.stdout + r.stderr)
+        self.assertTrue(iso["sandbox_symlink_escapes"], iso)
+        self.assertTrue(any(v.startswith("symlink escaping sandbox") for v in iso["violations"]), iso)
+
     # -- #45/#48 mock 路径 + 隐藏测试在工作区外 -------------------------------
     def test_mock_agent_isolated_hidden_test_outside(self):
         r = self.run_eval(agent="mock")
         self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
         self.assertEqual(self.load("verdict.json")["verdict"], "pass")
         iso = self.load("isolation.json")
         self.assertEqual(iso["work_files"], ["hello.txt"])
         self.assertNotIn("smoke_test.py", iso["work_files"])
         self.assertEqual(iso["violations"], [])
 
     # -- #47 腿①：宿主 repo 差分必须抓到沙箱外写入 ----------------------------
     def test_host_repo_delta_detects_out_of_sandbox_write(self):
         before = eval_run.git_status_lines(ROOT)
         probe = ROOT / "vw_iso_stray_probe.txt"
-        self.addCleanup(lambda: probe.unlink(missing_ok=True))
+        self.addCleanup(lambda: probe.unlink() if probe.exists() else None)
         probe.write_text("stray\n", encoding="utf-8")
         after = eval_run.git_status_lines(ROOT)
         delta = [l for l in after if l not in before]
         self.assertTrue(any("vw_iso_stray_probe.txt" in l for l in delta), delta)
 
     # -- #48 三值正确 ---------------------------------------------------------
     def test_verdict_three_valued(self):
         self.run_eval(mode="wrong")
         self.assertEqual(self.load("verdict.json")["verdict"], "fail")
         self.run_eval(mode="crash")
         d = self.load("verdict.json")
         self.assertEqual(d["verdict"], "fail")
         self.assertNotEqual(d["agent_exit"], 0)
 
-    # -- #48 三值：agent 根本没启动（模型路由/认证失败）= indeterminate --------
+    # -- #48 三值：CLI 自己的 error envelope = setup 失败 → indeterminate -----
     def test_setup_failure_is_indeterminate(self):
         self.run_eval(mode="nomodel")
         d = self.load("verdict.json")
         self.assertEqual(d["verdict"], "indeterminate", d)
         self.assertEqual(d["agent_exit"], 1)
 
-    # -- #49 播种面：state DB 只带 auth 形状数据，绝不带宿主会话内容 ----------
+    # -- #48 subject 不得用魔法字符串把自己的 fail 降级成 indeterminate --------
+    def test_subject_cannot_forge_setup_failure(self):
+        self.run_eval(mode="forge")
+        d = self.load("verdict.json")
+        self.assertEqual(d["verdict"], "fail", d)
+
+    # -- #48 隐藏测试捕获失败（超时/异常）= indeterminate，且照常落盘 ----------
+    def test_hidden_test_capture_failure_is_indeterminate(self):
+        real_run = subprocess.run
+
+        def fake_run(cmd, *a, **kw):
+            if isinstance(cmd, list) and cmd and cmd[0] == sys.executable:
+                raise subprocess.TimeoutExpired(cmd=cmd, timeout=60)
+            return real_run(cmd, *a, **kw)
+
+        with mock.patch("eval_run.subprocess.run", side_effect=fake_run):
+            rc = eval_run.main(["--scenario", "smoke", "--agent", "mock", "--out", str(self.out)])
+        d = self.load("verdict.json")
+        self.assertEqual(d["verdict"], "indeterminate", d)
+        self.assertIn("capture failure", d["hidden_test"]["output"])
+        self.assertEqual(rc, 1)
+
+    # -- #49 播种面：fresh DB，物理上不含宿主会话字节 -------------------------
     def test_seed_state_db_scrubs_content_tables(self):
         home = self.tmp / "seedhome"
         home.mkdir()
+        host_db = pathlib.Path.home() / ".local" / "share" / "opencode" / "opencode.db"
+        if not host_db.is_file():
+            self.assertFalse(eval_run.seed_auth(home))
+            self.skipTest("no host opencode.db on this machine")
         self.assertTrue(eval_run.seed_auth(home))
         db = home / ".local" / "share" / "opencode" / "opencode.db"
         self.assertTrue(db.is_file())
         con = sqlite3.connect(str(db))
         self.addCleanup(con.close)
-        for t in eval_run.DB_CONTENT_TABLES:
-            n = con.execute("select count(*) from '%s'" % t).fetchone()[0]
-            self.assertEqual(n, 0, "content table %s must be empty in the seed" % t)
-        self.assertGreater(con.execute("select count(*) from credential").fetchone()[0], 0,
-                           "credential rows are the model route and must survive the scrub")
-        self.assertGreater(con.execute("select count(*) from kv").fetchone()[0], 0,
-                           "kv.models-dev:catalog is part of the model route")
+        for t in eval_run.DB_KEEP_TABLES:
+            if t == "kv":
+                self.assertGreater(con.execute("select count(*) from kv").fetchone()[0], 0,
+                                   "kv.models-dev:catalog 是模型路由的一部分")
+            elif t == "credential":
+                self.assertGreater(con.execute("select count(*) from credential").fetchone()[0], 0,
+                                   "credential 行是模型路由，必须随 scrub 存活")
+        # 播种 DB 里绝不允许出现未列入 allowlist 的内容表行
+        names = [r[0] for r in con.execute(
+            "select name from sqlite_master where type='table'")]
+        for t in names:
+            if t in eval_run.DB_KEEP_TABLES or t == "sqlite_sequence":
+                continue
+            self.assertEqual(con.execute("select count(*) from '%s'" % t).fetchone()[0], 0,
+                             "非 allowlist 表 %s 必须为空" % t)
+        # 物理检验（评审 CRITICAL）：free-page 里也不能留宿主会话字节
+        blob = db.read_bytes()
+        hcon = sqlite3.connect("file:%s?mode=ro" % host_db, uri=True)
+        self.addCleanup(hcon.close)
+        samples = []
+        for t in ("message", "session_message", "part"):
+            try:
+                rows = hcon.execute("select data from '%s' limit 5" % t).fetchall()
+            except Exception:
+                rows = []
+            samples += [str(r[0]) for r in rows if r and r[0]]
+        self.assertTrue(samples, "宿主 DB 应有会话样本用于物理检验")
+        for s in samples:
+            needle = s[:64].encode("utf-8", "ignore")
+            if needle:
+                self.assertNotIn(needle, blob, "宿主会话字节物理存在于播种 DB（free-page 泄露）")
+        self.assertLess(db.stat().st_size, host_db.stat().st_size // 2,
+                        "播种 DB 必须是新建小文件，不是宿主 DB 副本")
 
 
 if __name__ == "__main__":
     unittest.main()
diff --git a/tests/w2iso_full_suite2.log b/tests/w2iso_full_suite2.log
new file mode 100644
index 0000000..1f4b151
--- /dev/null
+++ b/tests/w2iso_full_suite2.log
@@ -0,0 +1,6 @@
+...................................................................
+----------------------------------------------------------------------
+Ran 67 tests in 5.036s
+
+OK
+EVAL smoke: indeterminate -> /Users/logan/Documents/DEV/SKILLS/vibeweaver/tests/eval/runs/iso-test-094cb9fa
diff --git a/tests/w2iso_green3.log b/tests/w2iso_green3.log
new file mode 100644
index 0000000..8078224
--- /dev/null
+++ b/tests/w2iso_green3.log
@@ -0,0 +1,19 @@
+test_agent_binds_to_worktree_despite_stale_pwd (tests.test_eval_isolation.EvalIsolationTest) ... ok
+test_contamination_fails_closed (tests.test_eval_isolation.EvalIsolationTest) ... ok
+test_evidence_dir_exclusion_is_path_prefix (tests.test_eval_isolation.EvalIsolationTest) ... ok
+test_hidden_test_capture_failure_is_indeterminate (tests.test_eval_isolation.EvalIsolationTest) ... ok
+test_home_isolation_and_directory_arg (tests.test_eval_isolation.EvalIsolationTest) ... ok
+test_host_repo_contamination_fails_closed_end_to_end (tests.test_eval_isolation.EvalIsolationTest) ... ok
+test_host_repo_delta_detects_out_of_sandbox_write (tests.test_eval_isolation.EvalIsolationTest) ... ok
+test_mock_agent_isolated_hidden_test_outside (tests.test_eval_isolation.EvalIsolationTest) ... ok
+test_seed_state_db_scrubs_content_tables (tests.test_eval_isolation.EvalIsolationTest) ... ok
+test_setup_failure_is_indeterminate (tests.test_eval_isolation.EvalIsolationTest) ... ok
+test_subject_cannot_forge_setup_failure (tests.test_eval_isolation.EvalIsolationTest) ... ok
+test_symlink_escape_is_flagged (tests.test_eval_isolation.EvalIsolationTest) ... ok
+test_verdict_three_valued (tests.test_eval_isolation.EvalIsolationTest) ... ok
+
+----------------------------------------------------------------------
+Ran 13 tests in 2.878s
+
+OK
+EVAL smoke: indeterminate -> /Users/logan/Documents/DEV/SKILLS/vibeweaver/tests/eval/runs/iso-test-e417d647
diff --git a/tests/w2iso_real_smoke3.log b/tests/w2iso_real_smoke3.log
new file mode 100644
index 0000000..f57a3bf
--- /dev/null
+++ b/tests/w2iso_real_smoke3.log
@@ -0,0 +1 @@
+EVAL smoke: pass -> /Users/logan/Documents/DEV/SKILLS/vibeweaver/tests/eval/runs/smoke-20261023_033339
```
