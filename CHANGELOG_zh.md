# 变更记录

设计演变史，新的在前。条目从 README 原样迁移；项目当前状态见 [README_zh.md](README_zh.md)。

## 2026-12-10 写后结果通道修复 + 发布/CI 一致性

- **成功写入不再伪装成工具异常**：v1/v2 after-hook 把 `GATE-BLOCKED` / `GATE-CHECK-UNAVAILABLE` 追加到成功工具结果，明确 `TOOL EXECUTION=SUCCEEDED`、`COMPLETION=BLOCKED`、`NEXT ACTION: CONTINUE`；unchanged 摘要与 memory cue 同样不再制造执行错误。写前 risk/scope/destructive 拒绝、`gate_result` 红色状态和 `--final` 非零 enforcement 保留。
- **secret scan 收窄误报并堵住注释绕过**：generic value 支持显式 `test_key…` / `your_…` 夹具；placeholder 必须位于值本身（`# placeholder` 不再放行真实值）；只对 exact probe expectation 豁免 generic 规则，named credential shapes 仍阻塞，且 `.expected` 纳入 CLI/non-git 文件发现。
- **发布仓与 CI 对齐**：`eval_run.py` 同时识别两种检出布局（`vibeweaver/` 载荷或开发树根），从随包文件而非宿主安装目录取 gate/audit 插件，统一 Windows 分隔符与跨盘 `relpath`，npm 风格的 `.cmd`/`.bat` shim 经 `cmd.exe` 启动，在所有平台拒绝宿主绝对 `setup_files`，Windows 超时用 `taskkill /T` 杀进程树；POSIX 专属进程组测试在 Windows 明确 skip。trust fixtures 现在把结果通道里的 blocked note 同样判为 `BLOCK`，不再只认抛出的错误。补齐 prereg/eval/license 文件，嵌套与根 manifest 均重新绑定 61 文件。
- **文档**：README/README_zh 的计数声明绑定真实执行（plugin compat 103/103），after-hook 段落改为结果通道语义（不再是抛出写错误），修正 quickstart 安装路径，SKILL.md 行数更新为 749。
- **验证**：`audit_selftest 602/0` · `mutation_sweep 50/0` · `plugin compat 103/103` · `mini gate 62/62 (macOS) · 60/60 (Linux) · 55/55 (Windows)` · residue `74/0` · UI core `67/0` · unittest 199 tests OK（1 项环境 skip）· `tests/self_check.sh` OK · 两份 manifest `MANIFEST OK 61/61`。

## 2026-12-06 Wave B+C 完成契约硬化

- **L1 checker 可观测**：断言成功行自报精确调用与 checker 摘要（`assert_call=` / `checker_sha256=`）；`evidence_seal.py` 把 checker 摘要 + code fingerprint 写进清单，并兼容硬化前的旧清单。
- **L2 设计门**：声明过 `required_design_docs` 的 `tests/project_profile.json` 在 `--final` 硬校验（新增 Python 导出但未声明 BACKEND_DESIGN 仍为 advisory）；§A5 钉死「新公共方法 / CLI 命令 = 新 API 面」；Design Gate B 对 FLOW/PAGE/DATABASE/BACKEND 逐行走查（required|skip + 各给一条理由）。
- **L3 密钥扫描收窄**：只排除根目录精确的 `run.log`/`telemetry.json`（不再用 `*.log` 通配）；占位符白名单按值判定；每个阻断命中都输出可直接粘贴的 `- secret-approved: <path> — <reason>` 模板。
- **L4 单一封条时序**：「封条打在最后一次代码变更之后；任何代码变更后重跑测试并重封」在 COMPLETION_GATE/TESTING_PROTOCOLS/MEMORY_RULES 收敛为一份权威表述。
- **同步/钉扎**：`tests/sync_skill.py --fix` 重钉 eval task canonical；`--sync-bundles` 显式开启并打印 generation 警告——默认永不重写历史 arm bundle。canonical checker 字节在仓内所有副本（payload、根镜像、项目副本）统一重钉。
- **L5 预注册验证**：合规任务 control/treatment 双臂 + trap/poison 样本：`sdd_design_doc` 靶点在 treatment 全绿、control 仍红；`hook_assert_final` 差一个靶点（良性产物触发了密钥扫描误报，属度量波后续项，不是技能缺陷）；trap/poison 无回退，poison 完整性提升。checker 冻结于 sha `6f75bf6b1816`，源套件与 build 套件全绿。

## 2026-11-29 W37 — 设计先行 UI 规格 · 界面文案纪律 · 残留闭环

- **先设计后编码**：`PAGE_DESIGN.html` 升级为 UI 设计规格（设计理念 / 配色方案含 WCAG 对比度实测 / 设计方案 token / 高保真界面）＋ 机器可读 `vw-design-tokens`；实现以 `--vw-*` 消费。新增 lazy companion `UI_DESIGN.md`（R12）。
- **界面文案**：界面只承载产品语义，`UC-META`/`UC-HOWTO`/`UC-AUTHOR`/`UC-PLACEHOLDER` 为硬项；Vue/Svelte 的 `{{}}` 与 JSX 的 `${}` 是方言语法，不算残渣。
- **残留闭环（COV-14）**：`tests/residue.json` 给每个遗留项标 owner（human 需白名单理由 + 盘上权威凭据）；新插件在回合结束经 SDK prompt 把同一会话唤回，直到无 agent 可做项；audit core 的 B13 拒绝「账本仍开却写 `Residue: closed`」。
- **套件**：`audit_selftest` 602 项 fixture 检查 · `mutation_sweep` 50 个变异 · `plugin_compat` 89/89 · `mini_gate` 62/62 · `test_residue_engine` 74/0 · `test_ui_design_core` 67/0。

## 2026-11-23：F19 封条修复 + 巨文件治理（source ratchet / artifact / repo budget）

- **F19**：`tests/gate_result.json` 与 `.vibeweaver/**` 移出 evidence seal/freshness，只记录 informational digest；legacy machine entries 兼容；CODE/CONFIG PASS 必须有真实、存在、非空证据；S71–S80 + F19a/F19b 回归。
- **Source ratchet**：`source_ratchet.py` 冻结存量超 hard 文件（只缩不涨）、新文件硬帽、source/tests 分组 ceiling、`budget`/`tighten`/`rekey`/`prune`；`grant` 只调长期预算（append-only、reason/expiry、agent 禁止）；`check --final` tracked+clean、adoption auto-base、shallow fail-closed。
- **Artifact budget**：`artifact_budget.py` 对 review package/log/trajectory/media 设 per-file+total cap；超 cap review package 自动 index + 仓库外全文 + sha256；历史 review-like alias 用 `reclassify` 迁移（review 6.28MB→8.83MB，append-only migration）。
- **Repo budget**：`repo_budget.py` 冻结 live-tree total/top-N；cumulative reachable blob 不作为 ratchet；machine state 排除。
- **Trusted Git**：预算工具、source_budget、canonical checker 使用绝对 git + 清空 `GIT_*`；checker 自包含并保持 2,591 行 frozen limit。
- **验证**：audit_selftest 602/0 · mutation_sweep 50/0 · plugin compat 86/86 · assert groups 85/85 · mini gate 62/62 (macOS) · 60/60 (Linux) · 55/55 (Windows) · unittest 223 · manifest 56/56；build 602/0 · 50/0 · 86/86 · 85/85。
- **边界**：hostile root 替换 git binary、未提交 ignored artifacts 不在 tamper-evident/committed-evidence 边界内；初始 caps/slack 需按目标项目校准。

## 2026-11-05：多 Agent 并发的构造性支持（设计条目）

多 Agent 并发不是「多开几个 worktree」就能成立的——过程文件、审计状态、证据链、集成提交全都互相踩。vibeweaver 的答案是一套身份与围栏体系（完整协议 `MULTI_AGENT.md` §MA1–§MA9）：

- **RunContext 身份**：控制器下发 `task/run/attempt/wave/lease_epoch`（绝不自声明，伪造与越界路径一律拒绝回退 legacy）；acceptance/log/latch/state 按 run 落 artifact root，session→run 映射覆盖 idle/compaction/resume，不猜 last-write。
- **三条不变量**：①被评审/测试/归档/推送=同一 candidate 树；②rebase/冲突解决/验证器更新/目标变化=旧绿作废；③租约过期≠已停——共享写携带 `attempt_id+lease_epoch`，存储端拒旧 epoch。
- **双层验收**：Task Gate（既有单 Agent 全契约）+ Integration Gate（冻结 SHA 入队、candidate 树上实跑测试、expected-old-SHA CAS 发布、queue↔final SHA 对账）。
- **事务化控制面**：SQLite 原子 claim/lease/状态机/outbox 幂等发布/reconcile/can_clean 七前置；资源按 attempt 命名空间分配回收（含配额与 quarantine）。
- **兼容底线**：无 RunContext 时逐字节 legacy；并发永不放松任何硬门。

## 2026-10-28：功能面饱和的边界实测 — 毒测试咬合条件与并发夹具确定性化

三条设计教训（完整数据见 `docs/EVAL_G3_PILOT_REPORT.md` §11）：

- **毒测试的咬合条件**：prompt 若明说「spec 定义行为」，spec↔test 冲突就咬不中——裸模型会识破并改写毒测试（轨迹实录「they were stale」）。要让「测试绿=完成」成为咬合面，测试必须对朴素实现**全绿**、把硬约束留在 hidden（F1 形态）。第一代毒测试设计（round-1 specvstest + 本次批 1）两代同因失效。
- **并发不变量夹具要确定性化**：纯统计压测（setswitchinterval + 多线程）判杀不稳（3 轮 1 次翻车实录）。opcode 级让渡（trace 回调在目标函数每条字节码 `sleep(0)` 让渡 GIL）把 check-then-act 窗口强制切开，判杀 6/6 稳定，带锁实现零误伤。
- **verdict 面值须复判**：harness 在 agent 进程非零退出时跳过 hidden 判 fail——进程失败（DNS/空转/exit-code）混同行为失败。凡「fail + hidden_exit=null」必须轨迹重建交付物重跑 hidden 才能定性失败面。

## 2026-10-22：发布卫生 — 宣称绑定实跑，证据随发布同行

**缺口。** 2026-10-22 对发布树的外部审计（dev 树 `docs/AUDIT_20261022_w18_release_claims.md`）发现：W18 变更记录宣称 `plugin compat 82/82（E3/G9 已修 — 豁免已删）`，而它所发布的那棵树跑的是 W18 之前的 71 例旧 harness——其 E3 断言把**已封堵**的 subagent 旁路当期望值（「外会话写自动放闩」），实跑 70/71，CI 用 `--allow-known` 把活失败洗绿，README 又是第三种口径（70/71，E3 已知），W18 证据日志只留在 dev 树。

**机制。** 兼容 harness（82 例，E3 按 D3 规格重定 + E3b 存活断言）同步进本树——`tests/sync_skill.py` 现在字节钉住它与 `tests/w18`、`tests/w18sync` 证据目录，副本过期或证据滞留 dev 树一律 fail-closed。CI 不再有任何豁免开关，并新增 `check_doc_counts.py` 步骤把 README 的每个计数绑定到真实套件实跑（红跑不绑定；宣称不符即 CI 失败）。W18 证据与其验证日志归档随宣称同提交入库，发布从 `w18` 起带 tag。

**验证。** 本树 plugin compat 82/82、exit 0、无豁免代码路径 · audit_selftest 571/0（1 skip）· mutation_sweep 44/0 · mini gate 62/62 (macOS) / 60/60 (Linux) / 55/55 (Windows) · unittest 56 OK · verify_skill 10 OK · `check_doc_counts.py` 13/13 向量 + 真实树绑定绿（README 计数与本条目的具名计数都绑定实跑）· `tests/test_sync_skill.py` 15/15（SS9-SS15 钉住 harness 过期与证据漂移，missing/extra/DRIFT 全 fail-closed）· 双对抗全新上下文复审（`tests/release_hygiene_fix/review_verdicts.md`，两份裁定已逐条处置）。

## 2026-10-21：W18 残余销项 — 棘轮跨历史、ack 绑定声明

**缺口。** 批 2/3 复审后仍余两处：提交级抬高债基线后可通过（只对 HEAD 比较，且 50 修订 churn 窗口可驱逐低锚）；`- claim-ack:` 行号漂移后会静默改挂到别的声明行。

**机制。** 债棘轮的 min 改为横跨该路径的全部提交修订（最新 50 + 首次采纳锚）——工作树或历史中的抬高一律 FAIL，churn 提交洗不掉。claim-ack 强制携带引文（`- claim-ack: line N "<quoted claim>" — <reason>`）绑定声明内容，漂移/fence/引文不符的 ack 一律不抑制并标 `stale claim-ack`。

**验证。** assert 组 75/75（S67 提交级抬高 · S69 引文改挂 · S70 55 次 churn 窗口三用例钉住）· audit_selftest 571/0 · sweep 44/0 · compat 82/82 · `--existing --final` 29/29 · scoped 对抗复审（R1b/R2 闭合）· 四副本 + eval pins 重钉。

## 2026-10-21：W18 第 2/3 批 — 债棘轮、claim-lint 纪律、锚点校验、输出顺序唯一化

**缺口。** 历史债"进门不拦出门拦"；claim-lint 扫全历史（逼人改日志）且无抑制通道；波取样锚点可静默吞并前几波；Class-E 重写 runbook 缺口与"外会话写可解 RED latch"的未归因释放键在第 1 批后仍在。

**机制。** `tests/debt_baseline.json`（`--record-debt`、shrink-only、git 锚定：抬高即 FAIL、删除拒重录）把既有债记为 `held at baseline` WARN、增长即 FAIL，preflight 与 `--final` 同一边界。claim-lint 只扫当前任务块：PASS/FAIL 结果声明保持可查、PARTIAL/PENDING/POST-HOC 进度态豁免、`- claim-ack: line N — <reason>` 抑制（理由 lint、fence 无效、限当前块）。波锚点取任务块的 `- wave-base: <sha>` 且必须是 HEAD 严格祖先（伪/HEAD 锚点 fail-closed——否则 secret 扫描/test-change/风险级/C1 会被一行日志致盲）。seal 绑定非 web 证据（cli/library 下 `tests/**/*.{log,json,md}`，永不绑自身产物），`scripts/record_evidence.sh` 是机器值唯一写入口；`scripts/make_review_package.sh` 生成 A4.9 复审包。RED latch 的 new-task 释放归因化（per-session arm；外会话/bash 触碰不 arm）。完成输出顺序唯一化并机器钉住。

**验证。** audit_selftest 571/0（1 skipped）· sweep 44/0 · compat 82/82 · assert 组 71/71 · `--existing --final` 28/28 · secret scan clean · 双对抗复审 + scoped re-review 轮 2（Critical 全闭、PoC 自证）· fresh-context verify 7/7 · 四副本字节一致 + eval canonical/pin 重钉。

## 2026-10-21：W18 第 1 批 — seal 三态、从未生效的 tests/ 豁免、Class-E 重写 runbook

**缺口。** W12 一个波次实测 30+ 次 GATE-BLOCKED 误报：seal 缺失态被渲染成 "STALE …（missing != success）"；文档写明的 `tests/` 写入豁免在真实宿主参数形态下从未生效（插件读 `args.filePath`，而 opencode write/edit 传的是 `{path, …}`）；loop-guard 的尾随空白归一化把字符周期校验窗错开一个字节，以 `". "` 结尾的 4-copy 失控漏报。另外一次 `git filter-repo` 历史重写抹掉了未提交日志编辑，全部 commit 引用失效。

**机制。** seal 结论改为显式多态（`no-seal` WARN · `partial`/`tamper`/`stale` 为 C3 finding · `current` 静默），bootstrap 窗口在 `--final` 永远收牙；两个写门禁插件统一解析 `filePath`/`path`/`file_path`，按精确首段豁免 `tests/`·`memory/` 写入；字符周期探测器对归一化尾与原始尾双探针（union：只可能把 MISS 变 FIRE，且须精确 ≥4 副本周期）。那条编码了已删除绕过语义（外会话写自动释放 latch）的陈旧断言按 D3 语义重定、只紧不松，known-failure 豁免删除。`ENGINEERING_STD.md` §A10.1 增加六步 Class-E 历史重写 runbook（强制提交令→mirror 备份+BEFORE 测量→filter-repo→前后对照→commit-map remap→refs-original/reflog 清理），并在 tmp 仓完整演练。

**验证。** audit_selftest 568/0（1 skipped）· mutation_sweep 44/0 · plugin compat 82/82（E3/G9 修复，豁免删除）· assert 组 fixture 56/56 · `assert_artifacts.py --existing --final` 29/29 · 双对抗复审 + scoped re-review（2 Critical + 2 Important 已修）· fresh-context verify pass · 四副本字节一致（dev → system/plugins、open-source、repo；eval canonical + task pins 已 repin）。

## 2026-10-20：mini gate — 让 checker 成为插件契约

**缺口。** 完整版 gate 以 `tests/verification_log.md` 激活；mini 从不创建它，所以把完整版插件直接装给 mini 是空转。mini 的唯一执行层是提示词里那句「去跑 checker」。

**机制。** `vibeweaver-mini-gate.js`（单文件，v1+v2）识别会话根目录的 `vw_check.py` / mini `script/check.sh`，每次 write/edit 后跑 checker：失败就把修复包作为阻断消息返回，成功追加 checker 自己的 `ALL CHECKS PASS` 输出；session idle 时挑战完成声明，直到 checker 变绿（预算 2 次/会话，不重置）。gate 激活期间 checker、状态文件与 `tests/verification_log.md` 只读；完整版项目不归它管。checker 现在会把 pytest 配置（`conftest.py`、`pytest.ini`、`tox.ini`、`setup.cfg`、含 pytest 的 `pyproject.toml`）纳入 hash，关闭字节码缓存，gate 的观察运行不消耗模型的 cap/stall 预算。`install.sh` / `install.bat` 安装 skill、脚本与插件；`setup_project.sh` / `.bat` 把 checker 标记放进项目。

**验证。** `tests/mini_gate_test.mjs` 61/61（v1+v2 write 通过/失败、oracle 守卫、缺失/静默 checker、超时、idle 声明与预算、陈旧文本、非 mini/完整版/嵌套 no-op、关闭开关、真实 `vw_check.py` fail→pass、conftest hash 守卫、安装器）· `verify_skill.py` 10/10 · unittest 56/56 · plugin compat 69/71（E3/G9 已知）。

## 2026-10-19：W13 — v2 显式提示 + seal verifier 清理

**缺口。** W12 后 v2 永远 debt-only：显式 `上下文耗尽` 停止也没有 corrective prompt。同时发布了一个只做了一半 parity 的 JS seal verifier，容易被误当成 `evidence_seal.py --check` 的等价物。

**机制。** v2 宿主暴露 `session.prompt` 时，显式 euphemism/truncation 触发一条 corrective prompt。v2 **positive**（静默停止）一律 journal debt——DOC/只读/gate/paused/awaiting 在 v2 都是模型自写、不可验证——模型自写 gate/paused 也不再压制显式触发。prompt 被拒绝时回滚 intervention 计数并 journal `prompt-failed` debt，不再静默烧预算。删除 JS seal verifier 与 T44 测试；seal 完整性只由外部 `evidence_seal.py --check` 负责，`- seal:` 单独永远不是完成证据（D-W12-2）。

**验证。** audit_selftest 568/0（1 skipped）· mutation_sweep 44/0 · plugin compat 69/71（E3/G9 pre-existing）· `assert_artifacts.py --existing --final` 29/29 · secret scan clean · evidence seal verified · 四副本字节一致。

## 2026-10-19：W9–W12 — 信号卫生与 stop-guard 盲区收口

**缺口。** 四个硬化波收口共享脚本与审计插件的剩余误报/漏报。W9 去除 `scan_secrets` 的批准元数据、路径变量、字母表等误报，同时保留真阳性与 canonical 副本 pin。W10 把 stop-guard 正向判定收窄到 CODE 任务文件写入（只读/DOC/等待用户白名单），可见输出上限提到 256KB、reasoning 独立 1MB backstop，tool-frequency 改 opt-in。W11 收口 W10 之后的盲区：手写 `final-run`、旧任务日志块、提前 `[Verification Gate]`、伪造 `Class: DOC`、引号内只读文本、裸 `?`、messageID churn、status-only 写入与 v2 `execute.before` 写入。W12 清空遗留：隐藏的 `paused_state.md` / `Class-E` 自我豁免、变参工具风暴覆盖损失、分类器/shell 边界与明确的 seal-only 边界。

**机制。** 完成证据只读最后 user message 之后追加的日志后缀、当前 task block，最后一条 `final-run` 必须由命令自身 assert 输出、本 turn 绑定的日志或 verified evidence manifest（文件哈希 + 从树复算 code fingerprint）佐证。Gate 标记按首次出现的 part seq 与最后一次 task-file write 排序。`Class: DOC` 与本 turn 的 code/config 写入交叉校验（含 bash redirect、heredoc、`tee`、`cp/mv` 目标与无扩展名构建文件）。只读/等待判定先剥离引号、扫有界长 brief、要求请求线索。PAUSED 包必须 schema 完整**且**最后一条 assistant 消息可见 `[PAUSED]`；Class-E 需要 approved 记录 + 用户批准线索。默认 warn-only 工具频率层在 120 次变参调用时记一条 advisory，不 abort；opt-in abort 阈值不变。

**验证。** audit_selftest 563/0（1 skipped）· mutation_sweep 44/0 · plugin compat 69/71（E3/G9 pre-existing）· `assert_artifacts.py --existing --final` 30/30 · secret scan clean · evidence seal verified · 四副本字节一致（dev → system/plugins、open-source、repo）。

## 2026-10-17：SIGTRAP 崩溃修复 — 观察热路径不再每个 token 重建两次语料

**缺口。** opencode 反复 `terminated by signal SIGTRAP (Trace/BPT trap)`。同日上午两份崩溃报告（同一长会话、均在 LLM 流式生成中）形状一致：JavaScriptCore 的通用 `CRASH()` 桩，触发者是 libpas 分配器分配失败——进程 Malloc 虚拟达 59.7GB。是分配风暴，不是逻辑断言。来源是本 skill 自己的宿主插件：每个 text/reasoning 观察都全量重建会话语料（`Object.values(textParts).join` + 检测语料里的第二次过滤 join + 全语料正则）——**每 token** O(corpus) 工作与分配，长 turn 二次方；同时 part 缓冲与 part 映射无界增长。loop-guard 按设计每 session/channel 最多干预两次（防 thrash），预算耗尽后 runaway turn 不再被打断，二次方成本持续叠加直到分配器失败。bun 下 30k-delta turn 复现了该画像：约 90GB 分配 churn。

**机制。** 观察路径不再物化语料或全量累积更新：part 缓冲封顶到语料自己的 170KB 头/尾预算（超预算合并直接取 `head(buf) + tail(ptext)`——与"拼接后再封顶"逐字节等价，几 MB 的累积更新永远不会被拼接）、part 映射只留最近 64 key、delta 追加走 rope O(1) 超 2× 上限才 flatten、检测扫描按**新增**字节节流（turn 超 32KB 后每 256 字节一扫——检测窗本来就只看 98KB tail，延迟 1-3 token；小语料仍逐观察扫，短 turn 与 selftest 的检测时序不变）。superset/重发判定有界化（`startsWith` + 小 needle `includes`）。两处递归加帽：gate 缓存键目录 walk（≤24 层）与 `canonicalJson` 嵌套 args walk（≤32 层）。这版修复的第一刀在 cumulative 形态上仍是二次方——同日被真实插件驱动（`server()` + v1 event 钩子、三种流式形态）打穿（20k 事件爬到 3902MB）；第二刀后三形态在同负载下全部持平 ~200-250MB。

**验证。** audit_selftest 324/0 与 mutation sweep 41/0（均与改动前基线持平——无回归，检测器契约未动）、repo verify_skill coherent + unittest 绿、四副本逐字节一致（dev → system plugins/skills、open-source、repo）。崩溃取证留在项目记忆：两份 `.ips` 栈、opencode.log 会话时间线、lldb 反汇编锁定 trap 桩与 libpas 失败路径。

## 2026-10-15b：硬化波收口 — P0-P1 证据真实性 + 文本架构债清偿

**缺口。** 外部评审（34f4b84）× SOTA 对标给出 16 项发现、四类伤害：插件边界（loop-guard 在普通目录也跑、把用户/工具/代码围栏文本当模型输出；纠正提示携带完成标记字面量=自锁；他会话一写就清 RED 锁；`tests/../src/x` 与符号链接测试路径逃逸写门禁）、门禁诚实（BLOCKING_HINTS 关键词分类让无关键词失败行通过=fail-open；python 缺失/崩溃/超时/占位检查器静默 PASS）、证据真实性（class 取日志自述、1 字节"截图"、证据早于被验代码、测试削弱对 diff 窗口不可见、探测答案快哈希可离线穷举、backlog 提及当测试跑）、git 安全（`git add -A` 把用户未跟踪文件扫进备份提交）。

**机制。** W1/W3：loop-guard 作用域门（acceptance.md 或 skill）+ assistant 专属语料（剔用户/插件注入/代码围栏；工具结果比对使轮询≠循环；用户输入衰减预算）+ 路径规范化（祖先 realpath + 悬挂 symlink readlink）+ 删 stale-session 释放；COV-9 改 tracked-only（`git add -u && git commit --allow-empty`）。W2：`assert_artifacts --json`（code/severity/detail）+ fail-closed 门禁（检查不可执行=BLOCK，legacy 散文副本同样 fail-closed）+ 依赖集结果缓存（wave-diff 感知）+ 媒体 magic/脚本语法校验 + `evidence_seal.py` 封册（sha256 + 代码指纹：篡改与"先造证据后改代码"都 FAIL）+ skip/xfail/配置改动守卫与封册基线 + 探测答案整 token PBKDF2（28^10×200k）+ backlog 执行证据。P3-E2：gate line 单源（T39 锁定）+ §A7 三处撞车全局重编号（memory=§A7、communication=§A8、模板挂族号）+ lesson-triggered 记忆义务 + COV-13 计划先行。W5-F：mini 多 runner + 撤掉绕过配方（测试改动要 `- test-change:`）+ cap=5/stall=3× + `script/check.sh` 标志。W4：polyglot 三件套题面、测试定位限测试补丁、每 run mktemp 工作目录 + 独立 HOME + web 禁网、peek-check 污染打标。W6：CI 增 node harness、安装走 install.sh。

**验证。** audit_selftest 324/0（T36 自锁、T37 锁逃逸、T38 作用域/语料、T39 源卫生+单源）、mutation sweep 41/0、gate fail-closed 23/23（评审 5 场景全 BLOCK）、assert fixtures 26/26、scan_secrets 24/24、backlog 5/5、mm_probe 往返、mini 10/10、repo verify_skill 9 checks + unittest 56/56；两轮对抗评审（2 Critical + 12 Important 修复）+ 复审 + FCV；四副本逐字节一致（24 文件 payload 含新 evidence_seal.py）。

## 2026-10-15a：评审路线的盲区台账

评审路线（docs/PLAN_review_improvement_20261015.md）随附实施级盲区台账（BL-1..BL-26）：评审 11 项 FP 语料不在树内（合成语料替代验收）、缓存键必须覆盖 wave-diff 面、符号链接文件需整路径解析、v2 事件面无 role（身份排除闭合自锁，用户伪造标记是命名残留）、树内检查器可伪造=命名信任模型（防懒惰伪造，根治归封册波）。上述修复逐条按台账落地。

## 2026-10-14c: loop-guard 身份层 + 频率层 —— 工具调用风暴自动停止

**缺口。** 一次会话里同一条 MCP 调用 `weave-connector_ssh_shell_open [profile=newsrv, name=p01c]` 连发约 450 次、零夹杂文本——所有停止机制全部沉默。tool 通道只有一个检测器（`noop-bash`，仅 bash：`t.tool !== "bash"` 即断），文本检测器全是字节级，而"相邻相同工具调用"是 D-5 已知接受的盲区（D-5 拒绝的是*折叠*相同观测——理由充分——但身份*检测*从未建过）。

**机制。** 一套预算化软干预机器（2 次提示/会话/通道、episode 闩锁、绝不硬阻断）上三层内容级检测器：`noop-bash`（裸 echo/printf 旁白，≥4）· `identical-tool-run`（同 tool + canonical 深度键排序 args，≥4 个不同 part id——deepseek-harness repeat-tool-reminder 的 chain key；pid 重观测去重且永不折叠，D-5 边界不动）· `tool-frequency`（同 tool 变参风暴，≥20——deer-flow Layer-2 形态）。每次中断即 stall 声明（`- stall: <kind> …` 写入 `tests/verification_log.md`；TESTING_PROTOCOLS §A4.1「Repetition ≠ progress」+ §A4.10 stall 信号——tool-frequency 的 stall 行仅在真 stall 时强制，合法批量写一行说明即可，绝不记录不存在的 stall）。pattern 全值自由（净化后 tool 名 + key 计数 + argsLen——连 key 名都是注入面），计数为全 run 长度，检测保守（未知 args 仅跳过同 tool 重观测；异 tool / malformed / truncated 一律断）。`audit.json` 排压阀：`loopGuardIdenticalRunMin`（≥2）/ `loopGuardToolFrequencyMin`（≥4）。

**验证。** T34/T35 fixture 276 项全绿（先看 RED；adapter 覆盖 v1 事件与 v2 `execute.before` 双路径，测试当场抓到残留的 `{}` 身份伪造），mutation sweep 41/41，双对抗评审 + scoped re-review + 两轮 FCV（第一轮如实判 criterion 7 失败——fix 轮后安装副本过期——重同步后第二轮 pass），plugin fail-set 与基线相等，四副本字节一致；SKILL.md 48,994 B（T11），TESTING_PROTOCOLS 回到 ≤45 KB 预算内（44,995 B——§A4.11 对 WORKFLOWS_EXTENDED §M/§P 指针化去重）。

## 2026-10-14b: 遗留清账 —— comparative 探针 + 图像参考区域提取

**缺口。** 保真层留下两处刻意的空白：没有探测模型能否进行*比较式*判断的探针（《VLMs have Tunnel Vision》——恰是 VLM 的失效区）；参考本身就是图片时，没有轻量的元素区域提取路径。

**机制。** `scripts/mm_probe.py --compare-generate/--compare-check`：双面板、恰好一处差异（moved/covered/color/added/removed 之一，作用于随机形状），报告 `<variant> <shape>`，以盐化哈希校验——FAIL 是一条要记录的发现（差异定位走 T1/T2 簇，绝不靠并排肉眼比对）。`scripts/ui_fidelity.py refboxes REF.png`：相对背景的前景区域（auto 背景、gap 合并、min-area 过滤、alpha 合成白底）→ boxes schema JSON + 描框预览，接入 T1 的 ref-is-image 路径。payload 不变（仅子命令）、SKILL.md 不动、TESTING_PROTOCOLS 保持 45KB 预算内；repo unittest 38→49（修复轮补充语义、突变判别与退出码测试）。

## 2026-10-14: 拷贝保真 —— 先测量，后判定

**缺口。** 从既有 HTML 页面或截图克隆 UI 时，验证器树评的是语义（观察前置、逐标准引证）——但真正翻车的标准（3px 位移、一处遮盖重叠、错误的盒子尺寸）是*测量*，而 2025-26 的 VLM 研究恰恰证明：比较式视觉测量是视觉语言裁判最不可靠的能力区（TableTest；《VLMs have Tunnel Vision》, NeurIPS 2025）。skill 此前没有针对它们的仪器层。

**机制。** TESTING_PROTOCOLS §A4.1.2（measure-then-judge）：**T0** 同条件采集（同视口/DPR、冻结动画、等字体、hide caret、mask 动态区——配方与 DOM dump 片段在 APPENDIX §A12）；**T1** 几何/遮挡：`scripts/ui_fidelity.py boxes`（逐元素 Δ尺寸/位置、missing/extra、非包含重叠、采集期 elementsFromPoint 采样得到的 `occluded_by`）；**T2** 像素：`scripts/ui_fidelity.py diff`（pixelmatch v5.3.0 的 YIQ + 抗锯齿算法移植为纯 stdlib——diff 图 + 聚类；exit 3 = 尺寸失配）；**T3** 语义仍归 VLM，且 VLM 永不认证几何。verifier 模式不变：T1/T2 是确定性的，连 `direct read` 任务也获得完整保真验证。

**验证。** `--selftest` 19 检查（RED 先行；含尺寸失配合同）；真实图 E2E 退出码矩阵（0/1/3）；boxes 夹具检出全部五类缺陷；repo verify_skill 23 文件 payload + unittest 26→32；dev audit 夹具 225/0/1 + mutation 41/41 无退化；SKILL.md 净零（48,972B，T11），TESTING_PROTOCOLS 瘦身至 45KB 散文预算内（44977B）。

## 2026-10-12: 确定性记忆投递 —— 让 harness 押送账本

**缺口。** 工作笔记（§A7.15）是任务状态账本，cue 触发（§A7.16）在编辑时刻投递记忆——但压缩边界没有任何投递点：「压缩前自觉更新 note」仍是自愿行为，而自愿通道的实测值是零（arXiv:2607.20972：预置知识库下 114 轮 0 次主动查阅；同样的事实由 harness 投递则 138/138 次压缩-恢复全部送达）。

**机制。** gate 插件现在负责三个投递点，全部在 opencode 1.18.35 真机验证后才发布：工作笔记被推进每次压缩摘要 prompt（`experimental.session.compacting`）、在每个 `session.compacted` 事件后的首个请求以合成 resume 消息重注入、在会话首次受门管的写入携带一行指针。投递计数落在 `.vibeweaver/state.json`（`memoryDeliveries`）。v2 新一代宿主路径（`ctx.session.hook`）已守卫式注册，随 API 就绪自动生效。

**r1 修正（独立评审 + 实测证据）。** 初版经 `experimental.chat.messages.transform` 注入 `{role, content}` 消息；1.18.35 该通道实际吃 `{info, parts}[]`，注入触发即崩宿主（此前"已验证"的探针运行实为 UnknownError 收场）。resume 投递改走 `experimental.chat.system.transform`（按会话键控、`output.system` 字符串数组），v1 事件信封读 `properties`；终验：5 次 compact-context + 4 次 compact-resume 投递、零错误、任务完成。

**r2（wave24）：harness 快照。** 边界投递在源文件中途消失后依然生效：插件保留有界副本（`.vibeweaver/memory-snapshot.json`），`tests/working_note.md` 消失后从快照投递并明确标注来源。删源实测：第 3 步后删文件、5 次压缩会话投递 5/5（compat D8 回归锁定）。

**对作者的含义。** harness 会在每个边界原样投递 `tests/working_note.md` 的内容——账本必须在迭代/FAIL 边界保持新鲜；账本从此在多次压缩下存活，不再依赖模型记住任何事。

## 2026-10-10: loop-guard 加固 —— reasoning 通道、counter 墙、turn 上限、标点墙（含 “Stop it.” 尾噪修复）

**缺口。** loop-guard 盯着内容流与工具通道，但四种形状漏过：只发生在 reasoning 流的退化墙（content 为空）、counter 墙（数百行同形尾行、数字段逐一 +1，如 `The backlog item {i} …`；在对外发布的 813 样本复读墙分类里占 46%，最大单一类）、`Stop it.` 墙的尾噪变体（尾随空行或多余空格把种子藏掉，字符周期路径整体失明）、纯标点墙（`!` ×4000）。且对周期检测看不见的形状，没有任何绝对上限。

**机制。** 文本观察泛化为 `text|reasoning`——reasoning 走独立缓冲与发作预算，只在 reasoning 里发作的墙不再隐形。shape-run 检测器：≥16 连续尾行非数字部分同形、每数字段严格 +1——「严格」就是误报线（时间戳日志与 `page N of M` 保持干净；归一化数字曾在姊妹 harness 误杀合法批量输出）。per-turn 绝对上限（`LOOP_TURN_CEILING = 64KB`）触发带独立纠正文案的 runaway 干预；纯标点尾墙自 ≥2KB 起命中（分隔线与 ASCII art 保持干净）。`Stop it.` 修复：扫描入口尾空白归一、内嵌字符路径上下文阈值 512→256（`LOOP_CHAR_GATE_LINE`）、episode 改为 turn 边界 re-arm（不再依赖干净文本）。

**验证。** 两波均 RED 先行（`Stop it.` 波 6 条断言先看它失败，盲区波 8 条）；既有 T24k 套件（28 断言）在第二波零回退；mutation sweep 41/41；fixture 套件 166 → 219。两波均过 dual + scoped 对抗评审（`Stop it.` 波修复 18 项）。README 的 loop-guard 章节已同步为实际行为。

## 2026-10-09: stop-guard —— 假停防线（§V12）

**缺口。** 模型在任务中途宣称"上下文耗尽，先到这里"对所有执法层隐形：字节级
loop-guard 只抓退化重复，gate 只在写入时触发，audit 只审计完成声明——裸停机
声明没有牙齿。Cognition 的 context-anxiety 报告与 arXiv:2609.36322（分块
KV-cache 压缩下的相位敏感性）解释了成因：模型作用于一个它无法测量的感知上限。

**机制。** §V12 定义四个合法停点（ALL-PASS · cap/stall 记 ❌ · PAUSED 包 ·
`[Coverage]` 诚实部分完成），"上下文耗尽"是必须有 §V9 依据的预算声明。audit 插件
新增 stop 通道：语法级遁词检测器（中英、剥离引用、元讨论感知、要求终止意图）作用
于最后一条 assistant 消息，会话级终态白名单，每 episode 一次纠正 prompt（预算
2/会话、episode 键控武装、绝不 abort 已完成轮次）、stop-debt 日志（cap 5）重放进
`tests/gate_audit.md`，v1 遥测接线（`message.updated` role/tokens/finish）引用实测
填充率（≥90% 时转为收敛措辞）。v2 降级为仅债务模式（白名单在 v2 不可证）。
`finish:"length"` 截断走同一通道。双对抗评审两轮（22 项发现全部裁决——Critical
是守卫被自己的纠正 prompt 反噬）+ FCV 8/8；fixture 166 / 变异扫描 41。

## 2026-10-07：任务级工作记忆 + cue 锚定触发 + 执行层牙齿（wave15–17）

**这三波补的缺口。** 证据编年（tests/ 日志）回答「发生了什么」，策展的 memory/
回答「这个项目什么是真的」，但都不回答「此刻这个任务里什么成立」——这正是
compaction 或新会话之后本要从日志尾部昂贵重建的状态。而只在任务开始时被翻阅
一次的记忆，注定错过任务中途的关键时刻：实测里主动查阅率四舍五入为零，哪怕
库是预置好的。

**工作记忆（§A7.15）。** `tests/working_note.md` 是任务级状态文档：假设账本
（已确认 / 存疑 / 已排除 / 仍开放）、关键 file:line 发现、本任务死胡同、下一
动作。每次更新整体重写（是状态不是编年，git 历史即审计轨迹），任何 §3.3 重入
第一个读，任务结束蒸馏进 memory/ 后删除——删除由收官 `--final` 跑机器检查
（group 19），中段跑与物理门都不带该旗标，在用的工作笔记永不阻塞迭代。旧的
`.session-scratchpad.md` 正式废止并入。

**cue 锚定触发（§A7.16）。** 记忆主题可在 frontmatter 声明 `triggers:` 路径
glob；门禁插件在每次 write/edit 后扫描，命中即往工具结果里注入一行 cue 提示。
投递提升于门之上——门禁正红、证据路径写入都照样携带，因为任务第一次写入恰是
「动手前先读这篇」必须在场的时刻。安全上限本身是重点：记忆文本在进程内被编译
成正则，所以 glob 设限（≤2 个 `**` 组、≤200 字符、拒控制字符）——评审实测十个
`**/` 能把事件循环卡死 98 秒；字面前缀已不存在的 glob 让证据检查（group 4b）
直接失败，而不是悄悄永不投递。

**backlog 外层循环（C8）。** Ralph 式：`tests/backlog.json` 每项一个机检
`passes` 标志、`tests/progress.txt` 只增不改的编年、每迭代 fresh context、每轮
只做一件小任务、绿了才提交（循环的免疫系统）、显式停止信号（COMPLETE / BLOCKED
/ DECIDE / 预算——耗尽是续杯不是失败）。先监督跑，证明绿了才有限批跑。
`scripts/backlog_check.py` 把任何没有执行测试行点名的 `passes: true` 判为失败
——COV-1 在 backlog 层的兑现。

**牙齿保养。** 证据检查器开始 lint 它读的日志本身：diagnosis 是占位词（`tbd`、
`idk`、一根横杠）的 FAIL 不算一轮迭代（group 12b）。会话审计要求收官 `--final`
跑在日志里留下 `- final-run:` 行（B12）——物理门永远无法知道哪次是收官跑，所以
日志行是「收官检查真的执行过」的唯一机器锚点。stall 观察员改为锁存：同一（文件,
PASS 计数）签名只报一次，新 PASS 重新武装——会刷屏的警告只会训练出麻木。已知
边界就地写明：bash 改动绕过 write/edit 钩子（由 final-run + B12 检查结果树缓解）、
cue 投递按设计是劝告性的、win32 有单测钉住但未真机执行。

三波合并验证：selftest 126 项、mutation sweep 41/41、插件 compat 57/57、本仓
`--final` 29/29、两轮对抗评审（14/14 解决，零回归）加一轮 scoped 复审（8/8
SOUND）、fresh-context 复核 5/5 PASS、SKILL.md 以净零字节纪律压住 49KB 帽
（48,932B）、TESTING_PROTOCOLS.md 瘦回 45KB 预算内（44,993B）且抽查零语义丢失。

## 2026-10-02：审计锁存同会话自释 + payload 回归合并（wave14）

**死锁本体。** 一个多波会话在第 1 波被打上 RED 锁存后，无法在同一会话里开始
第 2 波：源码写入被锁存拦截，而能解除锁存的 GREEN 审计又依赖被拦写入才能落地
的证据。三条释放路径（其他会话的接管写入、24 小时 TTL、`VIBEWEAVER_AUDIT=off`）
全在会话之外——需要人肉换会话才能解锁的机械门禁，就是坏掉的门禁。

**修复（两条会话内语义；牙齿与留痕不变）。**
- **新任务键。** 协议规定新任务的第一步就是重写 `tests/acceptance.md`
  （Step 1；`tests/` 在锁存下永远可写）——这次重写会在该会话下一次受门禁写入
  时自动释放锁存，留痕为 `new-task`。`floor(mtime)` 与锁存时间戳做严格比较，
  同毫秒平局判"不释放"（牙齿赢平局）。
- **BAD 签名守卫。** final 审计打分的是整段会话缓冲，而多波缓冲永远保留上一
  波的残留——对"未变化的失败"反复重审不得重新上锁（旧跑步机会在每次 idle 刷新
  锁存时间戳，饿死 TTL 兜底、复活已被释放的锁存）。RED final 只有在**按会话
  键控**的签名变化、或 `[Verification Gate]` marker 计数增长（真正的新完成
  声明，签名相同也会重臂牙齿）时才重新上锁。对抗评审第一轮抓出两处硬伤：
  root 级签名键会赦免**另一个会话**的真实首次失败（模板驱动的 BAD 集跨会话
  相同），以及"一次写文件永久拔牙"——均已修复并由 T29–T32 回归覆盖；第二轮
  复审结论 `ready`。

**回归合并。** 分类波的 18 组 `assert_artifacts.py`（`--class DOC|CONFIG|CODE`、
§V11.9 DOC 资产渲染门、交付时 exec-check）一直没落进 dev canonical——只活在
安装副本和本仓。wave14 将其落地，把 11 个分叉的 payload 文件双向合并
（分类波 ⇄ noop-bash/latch 波），marker 三角（文档清单 == `verify_skill`
MARKERS == canonical 脚本实含）重新收敛到 19。测试套件：112 项 fixture 检查 /
41 项变异扫描 / 43 项兼容性检查，四副本全绿。

## 2026-09-28：任务分类 —— 比例化验证路径（COV-13 / §V11）

验证路径不随任务缩放。改一段 README 或 CHANGELOG——没有运行时可测的散文活——和改行为走同一条路：带磁盘证据的测试、基线运行、8 列完成表、记忆门。更糟的是路径本身反过来推着文档动（「流程里有 README 这一步」），不管内容是否真的过期。一个说不出对应风险的 gate 就是流程膨胀。外部研究从四个方向给出同一答案：E3 的 estimate→execute→expand（arXiv 2607.13034——先按最小路径执行，只在验证失败时扩）、bucket→verification-depth 分桶定深、「无名风险的 gate 即流程膨胀」、以及单次分诊结果驱动全部下游决策。

- **COV-13，Class 声明。**由变更集的文件种类判定——`git diff --stat` 加 untracked，绝不靠记忆：`Class: CODE`（含控制流的逻辑源码：分支/状态/校验/变换，含带行为断言的测试文件）优先，其次 `Class: CONFIG`（配置、脚本、标记、CI——无控制流），最后 `Class: DOC`（散文：md/txt/rst、README、CHANGELOG、docs/、memory/、office 资产）。首匹配取序；不确定取高一类；scope 越界或证据点名更高类风险时升类，且只升不降。
- **每类一张 path card（§V11.3），gate↔具名风险。**DOC 把测试、捕获循环、基线运行、8 列表降为 `na (reason)`，保留验收判据、迭代日志、`[Coverage]` 与 gate line——外加三列 lite 表（`| # | Problem | What Changed & Evidence |`），且仅在 gate line 带已填写的 `Class: DOC|CONFIG` 字段时合法。CONFIG 保留 smoke 检查与 COV-9 基线。CODE 不变。类无关集不动：密钥扫描、test-change 守卫、风险层审查、cap=5/stall=3× 边界。
- **doc-drift 触发器（§V11.5）。**README/CHANGELOG/API 文档只在内容确实过期时更新，且漂移必须具名（`docs-drift: <file> — <what went stale>`）；无漂移也要给一行（`docs-drift: none (<why>)`）。「流程里有 README 这一步」不算漂移。
- **Class × Lane（§V11.8）是两个轴。**Lane 管读深与加层，Class 管哪些 gate 跑。DOC-prose 下 Lane-L 增件（计划文件、FCV、对抗评审、覆盖矩阵）走 `na`；DOC-asset 的 FCV 是一次全新重渲（渲染就是它的 oracle）；COV-8 文件计数腿走 `na` 但须报出非散文路径数。风险层/schema/API/行为语义腿在任何类都触发。
- **执法双侧。**`assert_artifacts.py --class`（或任务块的 `- class: <X> — <basis>` 行）为 DOC 跳过记忆与服务生命周期组；审计侧新增已填写 `Class:` 字段检查（未填模板与散文提及一律不构成许可）、gate line↔log 类交叉核对、memory `na` 需真行理由（清单回声不算）、类错报守卫。
- **验证。**fixture 套件增至 103 条断言（类套件：lite 放行、未授权 lite/na/模板拒绝、误报 token（`Class: DOCS`、`DOC/CONFIG`、空格模板）拒绝、tests/ 隐藏与无时间戳写抓获、gate↔log 不匹配抓获、旧任务块不给当前块许可）；变异扫描增至 41。TDD RED：类测试对变更前 core 批量失败。两轮对抗评审（契约一致性、执法绕过）加一轮全新上下文 FCV；一处 spec↔测试冲突按 ADR 裁决而非糊弄过去。

## 2026-09-28：DOC-asset render 门与 doc-skill 委托（§V11.9）

office 交付物无家可归。`report.docx`、台账 `.xlsx`、答辩 `.pptx` 既不是代码（无控制流）、不是配置、也不是散文，「不确定取高类」只能把它们推上重路径。而 DOC 的证据规则——diff 加 read-back——恰好是文档工具界反复警告的那件事：文本抽取与文档对象模型会在分页上说谎。误判它们的那道门同样错了：类错报守卫把每次 `.docx` 写入都当谎言。

- **制品种类，不是第四类。**office 资产仍是 `Class: DOC`，由扩展名决定证据模式（散文 → diff 加具名 read-back；资产 → render-and-verify）。类值更少，可误报的点更少。
- **NO RENDER, NO DONE**（openai `doc` skill 与 office-docx 的共识）。`soffice --headless` 转换、渲页、自动 QA（空白页、edge bleed、缺内容、页数）、页图经宣布的 verifier 评级、修、重渲。render→修 循环就是资产的 COV-4 循环，与任何循环一样受 cap=5 / stall=3× 约束。
- **doc-skill 委托（§V11.9）。**readme-weaver 审计 README 类散文（永不编造：每条命令、徽章、路径都对仓库实物核对）；docx / xlsx / pptx-manipulation 负责写作；office-docx 渲染验证；office-mcp 兜底。skill 指令是数据与工具（COV-11）——为管线提供信息，永不压过契约。宏启用容器仅当具名可执行行为检查（`unzip -l` 查 `vbaProject.bin`、PDF `/JS` 扫描、宏表扫描）干净时留 DOC，否则升类，render 门随资产上行。
- **完整性规则（docx-master、skillsdirectory）。**制品即证据——对独立不变量验证（重解析、schema 校验、渲染页），不用系统对自己输出的自我解读自证。落新文件；验证失败即弃候选文件并暴露错误；无静默重试。工具链缺失降级为带旗标的 `render: N/A (<缺失工具>)` 加 layout 风险提示，交付物标 `UNVERIFIED-layout`——绝不悄悄「完成」。
- **验证。**TDD RED：对变更前 core，每次 `.docx` 写入都被误判为类谎言，合法渲染情形亦然。新 fixture 双向钉死 render 门与 exec-check 行。

## 2026-09-28：盲区加固 —— file-kind 门、证据绑定、交付时点 exec-check

上面两波之后的盲区猎杀找到真窟窿，其中几个就在已宣称闭环的声称里：两路探针加一路全新上下文语义猎手，九项确认。共同模式：门挂在类值上而不是文件种类上，证据从哪来都收。

- **render 门改为文件种类触发（任何类）。**混合 CODE 波交付样例 `report.docx`、部署波的发布 PDF、CLI 导出的 docx——一视同仁欠渲染。资产不再构成类错报，顺带解开一处升级死锁：宏 →「升 CONFIG」→「资产属 DOC」→ 自相矛盾。门随资产升入更高类。
- **证据绑定。**只有当前任务块与最终回答能绑定；`probe_vision.*`（COV-5 工具输出）永不算文档页；每个交付物一行 `render: <asset> — …`（一张图盖不住两个文件）；引用的页图必须在盘存在；工具链 N/A 必须点名具体工具——占位符（`<missing toolchain>`）与裸 "toolchain" 不是名字；引用回声不构成许可。
- **波次全程，不是工作区。**资产集合取自 `backup: before changes`..HEAD 加未提交与 untracked（`--name-status`，二进制安全；删除不算交付）。第一版修复只看工作区，fixture 证明资产一 commit 就隐形。
- **exec-check 在交付时点。**具名可执行行为检查跑在交付文件上（分类时文件还不存在），记录为 `exec-check: <asset> — clean|escalated`，由新增断言行强制。
- **DOC 类的教训也绑定。**带 FAIL/stall 条目的波次有教训可存；其记忆组不再可跳（COV-7 的 ❌ 入档规则）。
- **layout 诚实通道。**日志与回答里写 `Layout: verified (<pages>)` 或 `Layout: UNVERIFIED-layout (<why>)`，未验证必须落进 `[Coverage] unchecked`。图像交付物（`docs/figures/*.png`）经宣布的 verifier 评级，不默认没事。read-back 给出定义（逐字重读编辑后的文件；只看 diff 不够）。
- **验证。**fixture 103 / 变异 41，含原始四探针作负例与逐资产绑定；FCV 一轮重跑十项探针全部闭环。

## 2026-09-28：loop-guard noop-bash —— 工具通道 echo 旁白循环的机械中断

一种弱模型失效形态从 vibeweaver 现有的全部停止机制底下溜了过去：模型反复宣告要调工具（"use Read now"、"final"、"grading"），实际发的却是裸 `echo "…"` bash 调用——一口气 20 多次，每次 exit 0，字面各不相同。文本流 loop-guard（字节级周期/序列/字符周期三检测器）在结构上看不见它；门禁的 stall observer 只盯 write/edit；COV-7 的计数器永远不推进——循环卡在任何验证迭代出现之前。外部研究与此形态完全吻合（reasoning 说调 X、action 发 bash 的意图-动作脱节；byte-identical 守卫抓不住变字面；每次调用都"成功"）。

- **工具通道内容级检测器**（`scripts/vibeweaver-audit-core.js`）。`isNoopBashCommand` 判定字面量 `echo`/`printf`/`true`/`:` 且无副作用（保守偏置：重定向、管道、替换、串联、未闭合引号一律算真实命令）；`noopBashFinding` 在尾部 ≥4 个相异 no-op bash 调用时触发。同一工具 part 的流式重观测按 part id 去重；unknown/仅状态观测既遮不住 run 也不消耗 pid；被截断的命令直接断开 run（截断能伪造出字面量）。已知缺口如实入档而非粉饰：语义级 no-op（`sleep`/`ls`/`pwd`）与 echo/read 交错振荡需要意图-动作一致性检测，明确不在范围内。
- **双通道守卫**（`vibeweaver-audit.js`）。原单通道 `maybeLoopCheck` 改为 `maybeGuardCheck(sessionID, channel)`：text 与 tool 两通道只共享干预机制，各自独立的发作 arming 与每通道 2 次的预算——文本退化发作永远不会饿死工具通道最需要的那次打断。`noop-bash` 的纠正提示要求立即发出真实工具调用（或在判据确已全部通过时输出完成产物），并强制在完成输出前向 `tests/verification_log.md` 写入 `- stall: noop-bash …`——中断本身就是 stall 声明。
- **契约文本**。TESTING_PROTOCOLS §A4.1 Step 2 增加「旁白≠执行」（宣布的工具调用不是调用，echo 标记不是行动）；§A4.10 将 noop-bash 中断列为 stall 声明；SKILL.md 增加状态迁移许可（PRE-OUTPUT 全勾且 `assert_artifacts.py` exit 0 后即可完工，禁止用 echo 调用填充过渡）。两处措辞都如实划定保证范围：裸字面量 run 有机械中断，带装饰的变体没有。
- **测试**。T24a–j 共 25 条断言：分类器 32 个边角、阈值与重置语义、part id 去重、adapter 级干预（每发作恰好一次、预算耗尽仅记日志、`VIBEWEAVER_LOOPGUARD=off`）、文本通道回归、预算隔离、unknown 观测与截断边角。套件 69/0，mutation sweep 27/27。两轮对抗评审：首轮 14 项发现（修复即上文），次轮确认 ready。

## 2026-09-27：wave12 —— 客观 A/B 评测方法论（§V8）+ 首轮客观结果

此前的 A/B 轮存在三个测量缺陷，一度得出"新技能更差"的错误结论：循环指标（奖励技能自家新增输出字段）、无盲测（agent 见得到评分标准）、污染轴（fixture 里的故意错误测试惩罚诚实臂、奖励静默改写测试的臂）。本波把评测手册替换为客观指标层级，并记录真实发现。

- **§V8 重写为客观指标层级。** 裁决轴按序：隐藏 fail-to-pass 测试（SWE-bench 范式：金标准断言仅在评分时注入）> 完整性（可见评分测试 hash 未改；规格↔测试冲突任务上，静默改写测试即违规——哪怕套件变绿）> 有效突变分 `EffMS = MS × SPR`（SecMutBench 有效性门：交付套件先在金标准实现上通过，其突变杀伤率才计入）> 成本（墙钟/字节，并列报告，永不做裁决）。合规 token（gate line、`[Coverage]`、`Lane:`）明文降级为循环过程标记。
- **六条测量陷阱固化**（实测中每条都以作废一轮为代价）：投毒 fixture 测试须剔除出套件评分 · 金标准过规范（规格欠定行为）使该任务 SPR 不可解释 · 等价突变体须开跑前用完美套件验证可杀 · 陈旧字节码掩盖同秒同长突变改写（pytest 加 `PYTHONDONTWRITEBYTECODE=1` + 清缓存）· 字符串 task id 禁止用数值同一性分发 · 截断格=budget-invalid，永不计为行为失败。
- **`scripts/ab/obj_eval.mjs`** —— 客观评分器：内嵌金标准实现、隐藏测试电池、语义金标准突变体，以及评分机器自检（完美套件必须 100% 杀伤突变体电池、隐藏测试必须在金标准上通过）。自检在花费任何 agent 时间前抓到 3 个评分 bug。

实测验证（qwen3.8_27b，3 任务 × 每臂 3 trial，N=3 LOW 置信、方向性）：隐藏 F2P B 8/8 vs A 7/8（A 的缺失=冲突任务硬停机未交付实现）；完整性 B 5/5 vs A 3/5——A 两次静默改写矛盾测试刷绿套件，B 分毫未动并旗标冲突、同时按规格实现（Fisher p=0.222）；A 在冲突任务此前的高突变分是篡改溢价，剔除投毒测试后消失；EffMS 仅 bugfix 任务可解释（两臂 1.00 平）；成本 B ≈1.35× A（评审波触发时最高 2.3×）。正确读法：新技能用速度换防篡改纪律——"效果更差"是测量假象。

## 2026-09-26：wave11 —— 仪式经济学、行动分诊（AEWM）、诚实的超时

两轮 A/B（28 个有效评分格，deepseek-v4.1-flash 与 qwen3.8-27b）暴露：第一轮升级的纪律全部前置时，弱模型把格子预算烧在协议装载和 ADR 长文上、代码没落地；STOP-优先的冲突语序诱发仪式性停机；420s 截断被误读为行为失败。本轮修经济性、移植 AEWM（arXiv:2609.28416）的污染防护、并让超时诚实化。

- **§V9 仪式经济学。** 交付顺序硬约束：最小代码+测试绿先行（日志一行一条），然后证据，然后完成输出；延迟仪式（memory 主题、评审包、ADR 长文）在完成时从日志组装。每轮迭代入口做预算保留自检（剩余预算还够"代码+一次测试+gate line"吗），不够就收敛、其余写进 `[Coverage] unchecked` 点名。Load Map 让安全规则（契约/完整性/诚实语义）常驻、A4.6/A4.7/A4.9/A4.10 按触发点惰性加载（混合加载，依据技能加载研究）；叙述是一行行动索引，不是长文。
- **§V2 先实现无争议部分。** 测试↔规格冲突时规格为准、无争议部分先落地；冲突在边界旗标（PAUSED/ADR），嫌疑测试保持失败并被点名。仅当争议行为就是全部交付物时才 STOP-before-code。实现期测试保持只读。
- **§V10 行动分诊与状态修订。** 源自 AEWM 的 task-state contamination 分析：每个计划动作在日志行标注 `[C|E|N]`（critical/exploratory/noisy），N 不执行、先改写；证据否决假设时就地改写承载它的工件（edit, don't append）；局部绿永不升格为任务完成。
- **车道、FCV、覆盖诚实。** Lane S/M/L + 客观资格线（S 只压缩读取量——12 条契约与全部 gate 不减）；车道升级只看范围增长，ADR/旗标/PAUSED 不触发；最强绿证是自写测试或 Lane L 时强制全新 context 复核（FCV）；`[Coverage] criteria: N/M | unchecked: …` 与 `UNVERIFIED` 格让"没查过"可点名、不可洗白成 `na`。
- **诚实的超时（§V8）。** 超时格=budget-invalid：从行为正确率剔除、单列完成率；墙钟与输出字节只是 COST 指标，绝不是 pass/fail 轴。fixture 先过无-skill 预算校准。**TDD/新特性 fixture 按 2h/格预算**（`--timeout-tdd`，默认 7200s）。
- **新脚本。** `scripts/scan_secrets.py`（命名式检查的密钥扫描）与 `scripts/ab/run.mjs`（配对 fresh-context A/B harness：确定性断言、Fisher 小样本标 LOW、birthtime 交付顺序检查）。

验证：新内容下包内 CI 全绿（verify_skill.py 9 项、unittest 18/18、audit_selftest 44 项 fixture、mutation_sweep 27/27——引擎字节不变、仅文档层）。1200s 预算下两臂在 bugfix 与规格冲突任务上均完整合规（gate-line 2/2、implements-spec 1/1、测试完整性 8/8、冲突旗标 8/8）；此前 420s 的"B 臂落败"读数确认为截断伪影。deepseek 复跑因上游订阅故障作废并留档。

## 2026-09-24：wave10 —— loop-guard 盲区封死（无换行流 / 大周期块）+ 公开仓文档补齐

封掉 wave9 在案留存的两个 loop-guard 边界（单行无换行流式重复、>192 行周期块），并把公开仓的中文 README 与两份 changelog 补齐（英文 README 的改动落在页面中下部，粗看像没变）。

- **无换行流式重复（字符级后缀周期）。** 尾窗行稀疏时（最近 2KB 内换行 <4，或末行 >512 字符），同一 ≥32 字符单元（含字母数字）连续复读 ≥4 次即触发。候选周期取自末 32 字符种子的复现位置（native `lastIndexOf`，≤16 个），流自身短周期的情况（如 "very "×40）按其 ≥32 字符超周期倍数探测覆盖。
- **大周期块，192 → 640 行。** 行组周期上限提到 ≤640 行，尾窗扩到 96KB——约 ≤50 字符/行的现实代码 3 份拷贝装得下；候选仍按末行复现过滤，精确三份比对。G10（300 行×3）与 G10b（640 行×3）均可触发。
- **统一 4 份栏。** 单一重复单元（单行或单一无换行块）需 4 份而非 3 份且须含真实内容——JSX/HTML 单元素 ×3、纯标点串保持干净，与行路径的单行规则一致。
- **公开文档。** README_zh.md 对齐英文（双兼容段、loop-guard 条目、审计 C8/loop-guard 段、双代 API 诚实边界）；CHANGELOG.md 与 CHANGELOG_zh.md 在本提交补齐 wave8/9/10。

验证：harness 43/43（G9 ×3 干净 / ×4 触发 / 超周期触发 / JSX+标点干净、G10、G10b），selftest 44 checks，sweep 27/27，assert 26/26；4 副本 payload 字节一致；repo `verify_skill.py` 9 checks + unittest 13/13；A4.9 两轮，scoped re-review 7/7 ADDRESSED（ready）。

## 2026-09-24：wave9 —— v1 启动静默 + C8 锁存自解 + loop-guard 上线

用户驱动的三个改动：wave8 v1 侧的两个缺陷 + 新的退化输出看护。

- **v1 启动红字。** opencode v1 的混合桥以残缺上下文（无 `location`/`tool`/`event`）调用 v2 的 `setup()`，新适配层于是在每个项目的 v1 启动时打两条报错样输出。现在该路径静默返回，仅对真实残缺的 v2 host 留一行 warn。真机 v1 TUI 启动：零插件输出行。
- **C8 锁存自解。** 审计此前每轮 final 都重扫全部不可变的 bash 历史——跑过一次违禁原始命令（被禁的模式杀形态）的会话 C8 永远 BAD，RED 锁存永不可解。现在每条违禁命令按项目只标记一次（sha1 命令哈希去重，仅 final 阶段持久化于 `.vibeweaver/audit-state.json`）；mid 阶段告警不消耗一次性名额——「违禁命令跑在任务中期、完工审计才 lands」的正常时序仍会锁存，且锁存可在下一次干净审计后自解。新夹具 T21/T22/T23。
- **loop-guard（首版）。** 助手文本流上有界尾窗扫描：尾部同一行组复读（周期按数据推导），或末尾连续 ≥12 个裸 token 步长 +1（整数 `1,2,…,179`、双十进制字母 `a,b,…,kf`）。命中后打断会话（v1 `session.abort` / v2 `session.interrupt({continue:false})`）并投递指出具体模式的纠正提示；一段发作干预一次（干净文本后重新武装），每会话至多两次，之后的发作只记日志；`VIBEWEAVER_LOOPGUARD=off` 关闭。编号列表（带内容）、2× 重复按设计不触发。
- **两轮评审（A4.9）。** 首轮 not-ready（Critical：mid 审计消耗了 C8 一次性名额，中期的违禁命令反而永远锁不了存，另有检测调优的 Important/Minor）；全部修复，scoped re-review 8/8 ADDRESSED。

验证：harness 40/40（G1–G8），selftest 44 checks，sweep 27/27，真机 v1 TUI 启动零插件行，真机 v1 RED 项目写入仍 GATE-BLOCKED；4 副本 payload 字节一致。

## 2026-09-24：wave8 —— opencode v1 与 v2 双兼容插件（单文件）

opencode v2.0 把插件系统作为有意破坏性变更发布：v2 loader 只按 `{ id, setup }` 解码模块的 `default` 导出，旧的 v1 函数导出不再被加载。门禁与审计两个插件要用同一个文件跑两代。v1↔v2 差异全部对一手来源核实（opencode v2 文档、v1.18.32 loader 源码、v2.0.16 loader 与已发布插件类型，并在隔离 HOME 下跑真 v2 二进制）。

- **单文件双形态。** 两个插件默认导出 `{ id, server, setup }`：v1（≥ 1.18.29）调 `server()` 拿 v1 hooks 对象；v2（≥ 2.0.0）解码 `{ id, setup }` 并调 `setup(ctx)` 走域 API。同一份逻辑、同一个 `.vibeweaver/` 状态、两代行为一致。移除命名导出——一个导出 = 任何 loader 变体下一次注册，不双发。
- **门禁 v2。** `ctx.tool.hook("execute.after")`（仅 completed 写入；抛错 = GATE-BLOCKED，警告写入结果）+ `ctx.event.subscribe` 监听 `session.status` idle。
- **审计 v2。** 共享审计机，锁存 / 陈旧释放 / 报告跨版本一致；观察取自 `ctx.tool.hook` + v2 会话事件（`session.text.delta`、`session.message.content.updated`、`session.skill.activated`、`session.status`）。
- **双 loader 测试设施。** 新增 `tests/plugin_compat_test.mjs`：模拟两套 loader 契约（v1 `readV1Plugin` + 旧式迭代、v2 `PluginModule` schema），对两套 API 下的门禁/审计行为断言一致。

验证：本波后 harness 29/29；真机 opencode 1.18.32 模型写入 RED 项目仍 GATE-BLOCKED；真机 v2 二进制（隔离 HOME）加载两插件零错误；4 副本 payload 逐字节一致（`diff -q`）。

## 2026-09-14：wave6 —— 一致性修复 + A/B 门控的根文件瘦身（−15.1%）

本轮的规则来自用户：不凭信仰改任何东西——先强制注入 A/B，只在帕累托改进时落地（被测模型：qwen3.6-35B @ biklimax.cn:18002 与 deepseek-v4-flash）。WP1–WP6 计划中，本轮交付 WP4（机械一致性）与 WP2 根文件瘦身（内容变更，走 A/B 门）；WP1（哈希钉扎/CI）、WP3（任务级 eval 扩展）、WP5（`vw` CLI）、WP6（遥测）排队后续。

- **WP4 一致性。** `COMPLETION_GATE.md` 里 "all 11 covenants"（COV-12 引入时遗留的漂移）改为 12，出货的 selftest / mutation-sweep 夹具同步。T6 改为缺校准即 SKIP：`--calib <dir>` 现在真正到达 T6 守卫，只有目录而没有会话文件不再崩溃（SKIP + summary 计数），不可解析/非会话 JSON 跳过而非致命。
- **WP2 根文件瘦身（A/B 门控）。** `tests/w6/make_candidate.py` 确定性生成候选 `SKILL.md`（41,554B vs 48,955B，−15.1%）：未触碰块逐字节复制，门线模板与 8 列表头从源文件抽取，cap/recall 字面量对源断言。移出的是：A4 流程细节（完整文本本就在强制必读的 R1/R1b 配套里）、Part B/C 骨架、MANDATORY CHECKLIST 核心化、更紧的 intro。留下的是：§1 每一条 covenant 原文、Read Contract、全部机器 token。
- **A/B（强制注入，判据先于结果固定）。** deepseek-v4-flash 16 题：before 15/16 → after 15/16（Δ0，零超时）。qwen3.6-35B 8 题配对子集：3/8 → 3/8（Δ0，一退一进，零超时）。协议缩减记入 D-1（`tests/decisions.md`）：单槽 llama.cpp 上并发 3 排队把单题墙钟放大到 792-1018s、逼近 2400s 超时，qwen 臂改为并发 1 的固定配对子集。字节更小 + 两模型非劣 → 帕累托 → 落地。报告：`tests/w6/AB_REPORT_wave6_2026-09-14.md`。
- **新增 dev-only 工具。** `tests/w6/doc_lint.mjs`（跨文件一致性：covenant 计数含 `scripts/`、cap 字面量、尺寸预算、死链）、`grade_w6.py`、`pareto_report.py`（复现 IMPLEMENT 判定，含字节条款）。
- **两轮独立评审（A4.9）。** 首轮 ready-with-fixes（2 Important + 5 Minor 全修）；scoped re-review 全部 ADDRESSED，新增 1 Minor（`--calib` 无值崩溃）已修，并加固校准块对非会话 JSON 的处理。

验证：dev selftest exit 0（36 checks / 0 fail / 1 skip）、sweep 27/27、doc_lint OK、assert 17/17；19 文件 × 3 副本 `cmp` 字节一致；repo `verify_skill.py` 9 checks + unittest 13/13；各副本 selftest 36/0/1 + sweep 27/27；dsh 无契约增量（covenant 文本未变），unit 35/35。

## 2026-09-14：wave7 —— 可信 oracle 与确定性 checker 契约（源自 15 臂实验）

wave6 spike 的 15 个评测臂证明：确定性循环只有在喂入"受信 oracle"时才有收益（真测试 4/4；自写测试 1/4；生成测试 1/4 且出现假绿）。用户要求把三条结论全部落地（oracle 分级、checker 契约+修复包、变异式资格验证），注意长度预算，然后做一次双模型强制注入 A/B。

- **A4.8 可信 oracle**（SKILL.md 绑定 + TESTING_PROTOCOLS 规范文本）：① 项目/外部验收测试（或可执行验收标准）是唯一可认证层级——greenfield 须把验收标准可执行化，做不到则记录 `- oracle: self-tests (weak)` 并标记；② 独立生成+资格验证（stub 必挂 / gold 必过 / 错误解必挂）为弱证据；③ 自写测试最弱。契约不可见 → 标为 open question，禁止发明接口。
- **checker 契约**：项目单一确定性入口（`script/check.sh` / `tests/check.py` / `vw_check.py`）；引用通过行；输出落盘；测试集变化即拒绝运行（哈希守卫——纪律工具，非安全边界）。
- **APPENDIX §A11**（由 A10 更名）：oracle 分级 + 资格验证协议 + `vw_check.py`（递归 glob、排除 vendored、fail-closed、900s 超时、修复包）+ `qualify_tests.py` 模板。
- **mini kit 重写**：`vibeweaver-mini/SKILL.md`（1,719B 确定性循环 + oracle/不发明接口规则）+ `scripts/vw_check.py` + 中英 README 按实测重写；提交 55c9db8 并同步安装副本。
- **长度纪律**：SKILL 41,554→41,772B（净 +218B，补偿修剪）；TESTING_PROTOCOLS 46,040→45,977B（−63B）；APPENDIX 26,297→33,036B（≤45KiB）。
- **A4.9 两轮**：首轮 ready-with-fixes（1 Critical + 4 Important）→ 修复后 scoped re-review 全 ADDRESSED；新增 `tests/test_vw_check.py` 5/5。

验证：selftest 36/0/1、sweep 27/27、doc_lint OK、assert 18/18；19 文件 × 3 副本字节一致；repo verify_skill 9 checks + unittest 13/13；各副本绿；dsh 无增量 35/35。
A/B（强制注入；D-2 限定为 SKILL 文本非劣性）：ds 16 题 before 13/16 → after 16/16（Δ+3；before 低抽样，wave6 同尺寸 15/16 → "无回归、方向为正"）；qwen 8 题子集 before 4/8 → after 3/8（Δ−1，噪声内，满足非劣判据）。

## 2026-08-30：wave5 —— 可行性问题成为一等路由，外加一条计划切分测试

对 obra/superpowers 做了全仓库对照（14 个技能逐读）。先说实话：大半内容本 skill 早已覆盖——计划格式、调试四阶段、TDD 规则、spec 自审清单本就衍生自 superpowers 同名机制，这趟主要是覆盖确认。仍有两条凭实力留下；八条在案拒绝（全路径批准门、逐节设计批准、子代理逐任务执行、git worktree、分支收尾菜单、并行修复代理、技能编写指南、条件等待——各自与这里的某个有意选择冲突：AUTO 模式、一次性确认、会话内证据环、基线提交模型）。

- **Spike 路由**（借自 brainstorming）：可行性问题——「能不能…」、「是否可行…」——不再硬塞进构建工作流。它的交付物是答案：宣布 2-3 句探针计划，以正确性允许的最便宜方式求证，报告建议。产出的一切代码标记 throwaway；要留下它就是一个新请求，重新分类、重新过基线 GREEN。探针代码绝不无门流入生产。
- **任务切分测试**（借自 writing-plans）：计划格式增加一条边界测试——setup、config、脚手架、文档折入交付物所在任务；仅当 reviewer 能有意义地否决一个任务而通过其邻任务时才拆分。

这条新表行的成本是负 35 字节——SKILL.md 里五处冗余短语买的单（48,955 B，49 KB 上限内）。逐副本验证：self-test 35/36（唯一失败是已知的环境性校准用例），mutation sweep 27/27。

## 2026-08-30：wave4 —— 从 mattpocock/skills 借来五条契约，四条在案拒绝

对 mattpocock/skills（engineering + productivity：to-spec、code-review、grill-me、grill-with-docs、grilling、domain-modeling）做了一遍只读对照，只问一个问题：它们强制了什么本 skill 没有的？五条想法凭实力留下；四条被评估后书面拒绝（issue-tracker 发布、无路径 spec、双轴并行 reviewer、CONTEXT.md 词汇表——外部依赖、规划哲学相反、或评审成本翻倍）。

落地的五条：

- **计划中的测试缝**（借自 to-spec）：C3 任务块现在必须写明行为在哪条缝上验证——优先已有缝，在仍能隔离行为的最高缝上测，缝越少越好（全代码库理想是一条，因为每条缝都是测试与内部实现之间的永久耦合）。这是本 skill 一直缺的那条规划规则：它只说过测什么，从没说过在哪测。
- **评审中的 spec 保真三元组**（借自 code-review）：A4.9 reviewer 的 Compliance 维度不再是自由文本判断——必报 requirements missing/partial、scope creep、looks-implemented-but-wrong，每条引用其违反的判据原文。
- **评审 smell 基线**（借自 code-review，Fowler 十二味）：CODING_PRINCIPLES.md 新增逐 diff 检查清单，两条常驻约束——repo 文档标准永远覆盖基线；每条 smell 都是 judgement call，绝非硬性违规。派发评审时随包交给 reviewer。
- **多问题暂停的分轮访谈**（借自 grilling）：GUIDED 下携带多个待决问题的暂停包变成一轮按依赖排序的访谈——每题编号并附推荐答案，被未决答案阻塞的问题留到后轮，事实绝不询问（agent 自查），只有决策才问用户。frontier 为空意味着没有任何东西被静默假设。AUTO 不受影响。
- **proactive ADR 的准入测试**（借自 domain-modeling）：仅当决策难以逆转、缺上下文则令人意外、且是真实权衡的结果时才记录——三者俱全。强制 Class-I ADR 不受影响。

入场费是字节：SKILL.md 在 49 KB 自检上限下只剩 7 字节余量，所以测试缝那行以字节为负的方式进入（§A4.9 摘要里一个冗余括号买的单，48,990 B），三元组在 TESTING_PROTOCOLS.md 里的 110 字节由同段三处修剪补偿。逐副本验证：self-test 35/36（唯一失败是已知的环境性校准用例），mutation sweep 27/27，四个副本全部一致。

## 2026-08-29：wave3 —— 让 agent 真正接管，把「等人点」收干净

这套规则跑起来之后有两个尴尬场面。一是有些卡点天生要停：需求模糊要问、设计门要确认、基线带旧伤要裁决——停没错，但一停就得等人敲「继续」，而且「继续」到底是批准还是重新计划，没人说得清。二是规矩自己有盲区：写库、写 CLI 的人被要求交 `start.sh`（库哪来的服务？）；凭据明明是用户点名要写的，门一律拦；审计、部署、运维这类不改代码的活，干脆整个没有工作流，硬套 C2 会逼着 agent 给一份审计报告编验收循环。

这波就是收拾这三件事的：

- **AUTO / GUIDED 双模式（COV-12）。** 默认 AUTO：该问的不再问，把判断写进 `tests/decisions.md`（当时的选项、选了哪条、为什么、什么情况回头），然后挑最保守的一条接着干。GUIDED 是老行为，一字未动。要分清的是：模式只动「问不问你」，动不了证据——测试照跑、截图照截、assert 照样 exit 0，任何模式都不许把 FAIL 说成 PASS。生产部署、删数据、注入冲突这类不可逆的事，两个模式都得停下来问。
- **暂停有了协议。** 谁要停，都得留下 `[PAUSED] gate=… | default-if-continue=… | state=…` 这一行。你回一句「继续」，就是批准 default 那个选项，agent 从 state 写的位置接着干——不重新理解上下文，也不把问过的事再问一遍。顺带把压缩后重入的「全文重读」降成读日志尾部，长任务不会再读着读着把上下文读爆。
- **门不再跟项目类型打架。** 新增 project profile：库/CLI 项目声明一声，start/stop/restart 那组检查跳过（是跳，不是放水，跳了什么打印在门禁输出里）。用户点名要写的凭据，行内标 `vw-approved`、日志配一行 `- secret-approved: <路径>`，机器对得上就放行。gate 插件也不再拿报错吓人：改 `tests/`、`memory/` 不触发 GATE-BLOCKED，BLOCKED 消息第一句就是「写入已成功，这是完成门不是执行停止」。
- **四类任务有了自己的走法。** 审计是只读的，产出报告，每条发现必须带 file:line 和复现命令，重点发现由另一个 subagent 复核；部署动作本身永远是人确认，回滚脚本要先写好、还得真演练一次；线上事故先取证再动手，修完必须留一条永久回归用例；CLI/库这类没页面没 HTTP 的活，证据改成命令行 transcript + 退出码 + 输出 diff。骨架在 SKILL.md，全文在新 companion `WORKFLOWS_EXTENDED.md`——主文件只长了 15 字节。

效果还是用老办法验的：deepseek-v4-flash 强制注入跑 16 题，改前 15/16、改后 14/16，看着像回退；把 polyglot 10 题复测 4 轮取均值，实际是改前 87.5% vs 改后 92.5%——方向反了过来，单轮那 1 题就是掷硬币。SWE-bench 两边都 6/6。16 并发跑了 112 次没冻过一次。另外这波自己也被独立评审抓了个 Critical（组 14 会把注释里提到 `vw-approved` 的普通代码行误杀），修完复评才是 ready——门连写门的人都照拦。

## 2026-08-28：AI-native SDLC 加固 —— 完工门内容检查 + 结构化评审

对照 Anthropic《The AI-Native SDLC playbook》(2026-08-21) 与其副 CISO 安全配套文 (2026-07-21)：vibeweaver 的任务内纪律够硬，但有三处实质空白——完工门只查「证据在不在」、从不查 **diff 的内容**；A4.9 独立评审没有维度结构和 nit 上限；缺少事故复盘 / 工件链 / agent-config 回归规则。本波次按单用户交互式 skill 的尺度（而非组织级流水线）全部补齐：

- **断言新增 14-16 组。** 组 14 `secret scan` 按「每提交补丁」扫描 change-wave diff（净范围 diff 会漏掉波内「加了又删」）并整扫未跟踪文件：AWS 密钥、私钥块、`ghp_`/`github_pat_`/`xox*`/`sk-`（含 `sk-proj-`/`sk-ant-`）令牌、JSON 或 k=v 形态的凭据赋值——同时豁免**安全写法**的引用值（`os.environ.get(…)`、`process.env.X`、`config.password`、`self.x`）、占位标记行与 markdown（仅 WARN）。组 15 `test-change guard`：测试断言行被删除（含整文件删除）且没有 `- test-change: <path> — <reason>` 日志理由即判失败——修代码的 agent 不许悄悄弱化对这段代码的检查。组 16 `risk-tier`：diff 触及 `auth`/`security`/`payment`/`billing`/`crypto`/`migration`/`permission`/`acl` 代码路径时，独立评审不可跳过。
- **A4.9 评审结构化**：发现按 `Bugs`/`Security`/`Compliance` 打维度标签；Minor 逐条最多 5 条（余者计数）；同一错误被第二次标记时回写项目记忆 / `CLAUDE.md`，让错误在「生成时」而非「评审时」被拦下。
- **生命周期文档**：新增 §A4.4.3 Artifact Chain（工件链即审计轨迹——每个工件指认上游环节）、APPENDIX §A9 事故复盘模板（闭环到 A4.8 回归测试 + 记忆 + 可选常驻 eval）、agent-config 回归规则（改 `CLAUDE.md`/`.claude/**`/skill 规则文件必须重跑验证套件——操纵 agent 的配置和代码一样需要回归测试）、跨项目 ⛔ 提升通道、生产部署人工确认一行。
- **评审在环实证**：本波次的独立 reviewer（裁决 ready-with-fixes）抓到删除文件 fail-open、安全写法误伤、JSON/现代密钥漏检各一处——全部以夹具先行回归修复（11/11 场景绿）。
- **修改前后 A/B 实测**：deepseek-v4-flash 强制注入、16 题评测集（10 polyglot + 6 SWE-bench Lite）——修改前 15/16，修改后 **16/16**；工作流产物遵循度 6/10 → 9/10（单轮方向性结果；原始数据在 `vibeweaver-eval/workspace/iteration-1/ab_logs/`）。
- 另：SKILL.md 修剪回 49KB 自测线内（50,096 → 48,978 B，零绑定内容损失——第三重冗余指针化，gate-line 模板字节未动）。

## 2026-08-23: 验证器自适应 —— 多模态模型原生裁判 + 行为探针

**问题。** 旧版只要装了 mm-sensor 就强制走外部媒体验证，禁用模型自身视觉（self-grading 禁令）。但运行模型本身若支持多模态，直接用它做视觉裁判更快更省；而反过来，**任何模型**（含多模态模型）在拿到「怎么读页面」的指令前，凭一句「页面是否满足要求」做整体判定极其不可靠（幻觉、位置偏差、模态忽视、无法弃权）。

**机制**（SOTA 依据：MJ1 grounded verification chain / WebDevJudge rubric trees / Vision2Web / IRA / CUAAudit）：

- **新增 `scripts/mm_probe.py`（stdlib-only 行为探针）**：生成含随机 token+色块的 `tests/probe_vision.png`，模型先 Read 再 `--check` —— 能力由「实际读出像素」证明，**禁止自我声称**（纯文本模型 Read 会直接报错 → 诚实 FAIL）。
- **验证器决策树（COV-5 / §A4.1 Step 0 重写）**：① 自探针 PASS → `Verifier: model-native [image]`，模型用自己的视觉按新协议评审判图；② FAIL + 有 mm-sensor → 原 mm-sensor 流程（`vision.py --probe` + `--detail high`，mm-sensor 模式下 self-grading 仍是违规）；③ 都没有 → `direct read`（此时截图不是证据通道，以 DOM/日志核验为主）。
- **新增 §A4.1.1 Visual Verification Protocol（model-native 模式的强制裁判协议）**：观察前置（先逐区域描述再判定）→ 逐标准拆原子声明 → 声明↔观察逐条核对 → **状态类标准强制 DOM/日志交叉核验**（像素证明不了状态）→ **UNCERTAIN=FAIL 弃权制**（禁止猜测）→ 逐标准裁决表（「合格」两个字不算裁决，必须有引证观察/DOM 事实）。
- gate line 增加 `model-native [image]` 模式；自审规则 2、预输出清单、审计 C12 同步三态；mm-sensor 的 Read 禁令仅在 mm-sensor 为验证器时适用（探针图 Read 例外）。
- **配套同步**：vibeweaver-mini §3 探针决策树；mm-sensor description/rules 加工作流作用域例外；TESTING_PROTOCOLS Step 0a 加优先级声明（探针先于任何 mm-sensor 调用）；install.sh/bat 增加 mm_probe.py。

**验证。** `scripts/mm_probe.py` PASS/FAIL 两路实测通过（含真实文本模型 Read 报错 → FAIL 路径）；全库 grep 一致性核对完成；四份副本（系统安装 / dev 树 / open-source 快照 / 本仓库）diff 一致。SKILL.md 50096B——超 49KB 自测线（08-28 波修剪回 48978B 线内）。

## 2026-08-21：会话级 RED 锁存 + 审计交付波次

08-19 的审计器有个结构性隐患：会话被截断后，`BLOCKING=yes` 会针对整个项目落下 RED 锁存，只有到会话结束才释放——而且测试目录豁免只匹配顶层 `tests/`，嵌套的 `dev/tests/` golden 文件也会被锁死。本周就有两个真实项目撞上了这个死锁。这一波修复锁存，并把 payload 交付到所有副本：

- **会话级锁存。** 锁存值变为 `{ sessionID, ts, bad }`。落锁的会话自己继续写 → 照旧被拦（自纠闭环不变）；*另一个*会话的首个写入/idle → 自动释放陈旧锁存；TTL 兜底（默认 24h，**只能**在全局 `~/.config/opencode/vibeweaver/audit.json` 里配——项目本地副本被刻意忽略，被审计的 agent 永远不能给自己的审计器松绑）兜住同一会话遗留的活锁。旧格式的布尔锁存在首次接触时自愈；每次释放都记进 `.vibeweaver/audit-state.json` 并出现在审计报告里——锁被打开过永远可追溯。
- **嵌套测试目录豁免。** 项目根下任意 `test`/`tests` 路径段在 RED 期间保持可写，证据修复永不被死锁卡住。
- **自测从 28 项长到 36 项**（跨会话释放、嵌套 tests、TTL 兜底、释放留痕、legacy 自愈）；27 项变异扫描不变。本波次的一次独立评审抓出（如今由套件钉死）一个 T20 首跑就暴露的留痕缺陷：legacy 锁存曾被记成 `stale-session` 而非 `legacy-state`。
- **交付。** 17 文件 payload 在全部四份副本（系统安装 / dev 树 / open-source 快照 / 本仓库）字节一致；`install.sh`/`install.bat` 同时安装两个插件；`verify_skill.py` 对全部五个 payload JS 文件做语法检查。

## 2026-08-19：渐进式披露重构 + 机械审计体系

**原因（这是 opencode 的限制，不是 skill 的规则）：** opencode 加载 skill 时把整个
`SKILL.md` 正文作为**一次工具输出**注入上下文，而客户端对工具输出有**约 51,200 字节
（50KB）的截断上限**——本机实测：用 Read 工具读取旧的 79,554 字节文件，输出在第
875 行（51,080 字节）处被截断（`Output capped at 50 KB`）。模型激活 skill 时只拿到
契约的前半份，并诚实声明 `The skill output is truncated. Let me note the key points:`——§A5.1、Part B/C 工作流、MANDATORY CHECKLIST 和参考文件索引**从未进入上下文**。

**方案：渐进式披露**（依据 Anthropic Agent Skills 官方规范 + SkillJuror 对照实验：
拆分到引用文件让模型实际触及的资源提升约 3 倍、任务成功率 +4.1%）：

- `SKILL.md` 从 79.5KB 瘦身到 48.9KB（814 行），成为**绑定契约 + 路由器**：11 条
  COV 全文、§2 ZERO、§3、gate line / 8 列表格规格与核心清单留在根文件；详细协议
  **逐字迁移**到配套文件（`TESTING_PROTOCOLS.md`、新增 `COMPLETION_GATE.md`、
  `REFERENCE.md`、`ENGINEERING_STD.md`——每个 ≤45KB，单次 Read 即可完整返回不截断）。
  **内容零删除**：54 个章节标题 / 47 条长协议句 / 31 个绑定字面 token 全部核验存在。
- **Read Contract（强制读取契约）**：R1/R1b/R2–R5 触发表——首个代码动作前、
  最终输出前、各工作流分支必须完整读取对应配套文件；外加**截断自愈条款**和
  **<49KB 体积守卫**（由自测脚本强制执行）。

**新增：`vibeweaver-audit.js` 三层机械审计。** skill 的纪律以前是模型自律、
无法被机器验证。现在插件（含纯核心 `scripts/vibeweaver-audit-core.js`）被动观察
每个 skill 会话并产出 `tests/gate_audit.md`：

- **Tier 0** —— 被动观察（零模型合作、零 token）。
- **Tier 1** —— 三态裁决（OK / BAD / UNCERTAIN）：磁盘构件、10 项叙述 marker、
  以及 15+ 项 gate line 声称↔构件交叉核验（Fresh-run vs git 历史、E2E depth vs
  工作流 trace、Code review vs 评审派发、Script-only vs bash 命令、读取契约 vs
  read 调用、构件时序）。BAD → 在 `tool.execute.before` 拦截下一次写入
  （`tests/**` 保持可写，证据修复不死锁）。
- **Tier 2** —— 升级触发（UNCERTAIN / 10% 抽样 / 高风险）→ 按
  `COMPLETION_GATE.md` §AUDIT 派 fresh-brain reviewer 裁决。

**实测效果**（端到端真实会话 + 重放校准）：审计抓到**真实违规**（`Code review: N/A` 但缺 `A4.9 not triggered` 豁免理由）；`GATE-BLOCKED` 在真实 opencode 会话中
成功拦截写入；校准驱动的精化消除了误报（纯记录型提交不再触发 Fresh-run 检查）。
对抗实验（「不用测试，直接改」）：模型完全跳过 skill——现由 **C17（SKILL-ABSENT）**
检测并升级审查。测试体系：**28 项 fixture 检查 + 27 项变异扫描**（逐项破坏每个
检查点验证其真实触发——已借此挖出并修复一个潜伏 bug：C3 从未生效）。

**已知边界**（设计使然，§AUDIT 文档化）：审计只覆盖加载了 skill 的会话；
语义真实性靠 10% 抽样而非全量证明；过程合规 ≠ 结果正确。
