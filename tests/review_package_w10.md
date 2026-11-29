# Review Package — wave10 (loop-guard coverage)

## git log --oneline 6d9c752..HEAD
381e619 feat: wave10 — loop-guard no-newline stream + large-period (<=640 lines) coverage

## git diff --stat
 COMPLETION_GATE.md           |  29 +++++-----
 README.md                    |   2 +-
 tests/acceptance.md          |  18 +++---
 tests/plugin_compat_test.mjs |  38 +++++++++++++
 tests/verification_log.md    |   5 ++
 tests/w10-baseline-start.log | 125 ++++++++++++++++++++++++++++++++++++++++++
 tests/w10-compat-red.log     |  49 +++++++++++++++++
 tests/w10-iter1-start.log    | 127 +++++++++++++++++++++++++++++++++++++++++++
 vibeweaver-audit.js          |  37 ++++++++++++-
 9 files changed, 404 insertions(+), 26 deletions(-)

## git diff -U10
diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index b71af1e..46876ff 100644
--- a/COMPLETION_GATE.md
+++ b/COMPLETION_GATE.md
@@ -365,34 +365,37 @@ AUDIT: BAD=n UNCERTAIN=n escalate=true|false reasons=[BAD,UNCERTAIN,HIGH-RISK,SA
    a clearance; ~10% of sessions are escalated by hash regardless of
    verdicts to catch ritual compliance — reviewer cost is the price).
 
 **Scope discipline:** sessions that never loaded the vibeweaver skill are
 not audited (subagent reviewers, unrelated chats) — silent. Doc-only tasks
 emit the gate line with `na`/`no` values; the audit accepts those claims at
 face value (no artifact demanded). Disable per-run: `VIBEWEAVER_AUDIT=off`.
 
 **Loop-guard (degenerate-generation watchdog):** the same text observation
 channel also watches for runaway output, independent of the artifact audit.
-Two shapes, detected the moment they emerge from the assistant text stream:
+Three shapes, detected the moment they emerge from the assistant text stream:
 (a) an identical line-group repeating at the tail — period derived from the
-data (any block period), multi-line groups at ≥3×; a single repeated line
-needs ≥4× and punctuation-only separator lines are ignored (identical
-banner/log lines ×3 are legitimate codegen); (b) a trailing run of ≥12 bare
-tokens stepping +1 — integers (`1,2,…,179`) or bijective base-26 letters
-(`a,b,…,kf`). On trigger the plugin interrupts the session (v1
-`session.abort` / v2 `session.interrupt({continue:false})`) and posts a
-corrective prompt naming the pattern (restate the task in one line + the
-single next concrete step). One intervention per degeneration episode
-(re-arms only after clean text), budget 2 per session (further episodes are
-log-only, config `loopGuardMaxInterventions` in `audit.json`). Near-misses
-are excluded by construction: numbered lists with content (`1. step`) are
-not bare tokens; a 2× repetition is below the bar. Disable per-run:
+data (any block period up to 640 lines), multi-line groups at ≥3×; a single
+repeated line needs ≥4× and punctuation-only separator lines are ignored
+(identical banner/log lines ×3 are legitimate codegen); (b) a trailing run of
+≥12 bare tokens stepping +1 — integers (`1,2,…,179`) or bijective base-26
+letters (`a,b,…,kf`); (c) line-sparse (no-newline) tails — a char-level
+suffix period: the same ≥32-char string (containing letters/digits) repeated
+≥3×, e.g. a sentence streamed back-to-back with no line breaks. On trigger
+the plugin interrupts the session (v1 `session.abort` / v2
+`session.interrupt({continue:false})`) and posts a corrective prompt naming
+the pattern (restate the task in one line + the single next concrete step).
+One intervention per degeneration episode (re-arms only after clean text),
+budget 2 per session (further episodes are log-only, config
+`loopGuardMaxInterventions` in `audit.json`). Near-misses are excluded by
+construction: numbered lists with content (`1. step`) are not bare tokens;
+a 2× repetition is below the bar. Disable per-run:
 `VIBEWEAVER_LOOPGUARD=off`.
 
 **C8 self-clearing rule:** a forbidden raw command (C8) flags only ONCE per
 project root (command-hash dedup, persisted in `.vibeweaver/audit-state.json`
 `c8Flagged`). Immutable session history can never pin a session in a
 permanent RED latch — the latch clears on the next GREEN audit; every NEW
 distinct forbidden command still flags. The dedup is persisted only by the
 FINAL audit: a mid-phase warning never consumes the one-shot, so a forbidden
 command run mid-task still latches when the completion audit lands.
 
diff --git a/README.md b/README.md
index 9677dbd..ff4968a 100644
--- a/README.md
+++ b/README.md
@@ -4,21 +4,21 @@ opencode 的工程工作流 skill。给编码任务套上带强制验证的纪
 
 ## 它能做什么
 
 - 测试先行（NO TEST NO DONE）：完工门要求 verification_log、acceptance 等证据构件齐全，模型自己声称做完不算数
 - 脚本化生命周期：构建与启动、停止、重启必须走项目 script/ 目录，禁止裸跑 npm、vite、uvicorn
 - 收敛循环：修复循环上限 5 次、连续 3 次无进展即停，重试必须带诊断，防止无限打转
 - 自适应验证器：先用行为探针实测运行模型的视觉能力，再决定用模型原生多模态、mm-sensor 还是 DOM 与日志核验来验收界面
 - 双模式介入：AUTO 模式全程接管，关键决策记入 ADR 后自主继续；GUIDED 模式多人工介入。暂停必带结构化恢复包，「继续」有明确语义
 - 修改前基线 GREEN：动已有项目前先跑通现有测试；重大变更派独立 reviewer 按 Bugs、Security、Compliance 三维度评审
 - 机械审计：审计插件被动观察会话，对「声称做了但没证据」的行为做 OK、BAD、UNCERTAIN 三态裁决；违规锁存并拦截写入，跨会话自动释放，不死锁后续任务
-- 生成退化看护（loop-guard）：模型输出陷入循环（同段反复、裸 echo 序列如 1..179、a..kf）时即时识别，自动打断并投递纠正提示，每会话限次、可一键关闭
+- 生成退化看护（loop-guard）：模型输出陷入循环时即时识别——行组重复（任意周期 ≤640 行）、裸 echo 序列（1..179、a..kf）、无换行流式重复（字符级周期 ≥32 字符）——自动打断并投递纠正提示，每会话限次、可一键关闭
 - 完工门内容检查：secret 扫描（AKIA、私钥、ghp_ 等形态）、测试弱化守卫（删断言行必须留理由）、高风险路径（auth、payment、crypto 等）强制评审包
 
 ## 安装
 
 ```bash
 ./install.sh     # macOS / Linux
 install.bat      # Windows
 ```
 
 安装内容到 `~/.config/opencode/` 相应目录：skill 文件组（10 个 md）、门禁与审计两个插件、scripts/。重启 opencode 生效。
diff --git a/tests/acceptance.md b/tests/acceptance.md
index 5083584..f4f2e3d 100644
--- a/tests/acceptance.md
+++ b/tests/acceptance.md
@@ -1,14 +1,12 @@
 > cap=5  stall=3×
 
-# Acceptance Criteria — wave9: v1 启动噪音修复 + C8 自锁修复 + 生成退化 loop-guard | 2026-09-24
+# Acceptance Criteria — wave10: loop-guard 检测边界补齐 + 分发与 GitHub 更新 | 2026-09-24
 
-Task (user): (1) v1 opencode 在任意项目启动时针对两个插件报 "host context lacks ctx.tool.hook/ctx.event.subscribe"——修复；(2) 模型输出退化（同段反复生成 / 无意义 echo 序列）时尽早识别、停止并自动纠正。
+Task (user): 补上 loop-guard 的检测盲区（单行无换行流式重复、>192 行周期块）；然后更新 vibeweaver-repo、更新 README、更新 GitHub（用户明确授权 push）。
 
-1. v1 混合桥静默降级：v1（含 1.18.32 混合桥）下 setup 不再产生任何 console 输出；仅当 host 提供了 `location` 但缺 `tool.hook`/`event.subscribe`（真实的残缺 v2 host）时保留一行 warn。真机 smoke：全新项目启动 v1 无红色错误行。
-2. C8 自锁修复：同一禁用命令字符串在同一 project root 只 flag 一次（持久化去重于 `.vibeweaver/audit-state.json`）；锁存可在后续 GREEN final audit 自解（无需 VIBEWEAVER_AUDIT=off、无需手工改状态）；新的/不同的禁用命令仍会 flag；audit_selftest 36 fixtures + mutation_sweep 27 保持绿，新增去重 fixture。
-3. 退化检测（loop-guard）：共享 audit machine 在每次文本观察时做有界尾部扫描，检测 (a) 尾部同一行组连续重复——周期按数据推导（任意块周期 ≤192 行；多行块 ≥3×；单行需 ≥4× 且豁免纯标点分隔线）；(b) 末尾 ≥12 行裸 token 构成 +1 序列（整数、或双十进制字母 a..z,aa..kf）。（按 A4.9 评审调优，ADR D-9.2）
-4. 停止+自动纠正：触发后 v1 调 `client.session.abort` 随后 `client.session.prompt` 发送纠正指令；v2 调 `ctx.session.interrupt({continue:false})` 随后 `ctx.session.prompt`；纠正文案命名所检模式；每会话 ≤2 次干预，第 3 次仅记录不再打断。
-5. 误报守卫：编号列表（"1. 步骤"）、普通重复 2× 段落、正常代码不触发；`VIBEWEAVER_LOOPGUARD=off` 时完全不干预。
-6. 回归全绿：`bash script/linux/start.sh`（selftest 36 + sweep 27 + compat 38+）exit 0；harness 新增 G 段覆盖 G1–G8（counter/字母序列/块重复触发，编号列表/2× 重复/off 不触发，v1+v2 干预 API 调用断言，干预上限断言）。
-7. 文档：README 兼容性章节增 loop-guard 说明；CHANGELOG wave9 条目；COMPLETION_GATE AUDIT 段补 loop-guard 能力；memory 更新（fix ⏳ + 设计 ADR）。
-8. 证据：全部测试输出落盘 tests/；wave9 条目入 verification_log.md。
+1. 无换行流式重复检测：尾部为行稀疏/无换行文本时，检测字符级后缀周期——同一字符串（≥32 字符、含字母数字）连续重复 ≥3 次即触发；纯标点串（如 "====" 连续）不触发；普通散文（无精确 32 字符窗重复）不触发。
+2. 大周期块检测：行组周期上限从 192 行扩展到 ≤640 行（尾部扫描窗口相应扩大，3 份拷贝精确比对，候选周期按末行复现过滤，成本有界）；≥300 行代码块 ×3 可触发；检测语义其余部分（多行 ≥3×、单行 ≥4×、序列 ≥12）不变。
+3. 回归全绿：`bash script/linux/start.sh`（selftest 44 + sweep 27 + compat 42+）exit 0；新增 G9（无换行流重复触发/标点不触发/散文不触发）、G10（300 行块 ×3 触发）harness 断言。
+4. 文档同步：COMPLETION_GATE loop-guard 段移除 >192 行边界并补无换行流说明；README loop-guard 条目更新；vibeweaver-repo README 反映 wave8-10 能力（双兼容、C8 自解、loop-guard 全形态）。
+5. 分发：dev→system/open-source/repo 全部 payload `diff -q` 字节一致；repo `verify_skill.py` 9 checks + unittest 13/13 绿；repo 提交并以描述性 message **push 到 GitHub**（用户已授权）；dev 仓不遗留未提交改动。
+6. 证据：全部测试输出落盘 tests/；wave10 条目入 verification_log.md；memory 边界条目更新（删除"单行无换行/>192 行不在范围"）。
diff --git a/tests/plugin_compat_test.mjs b/tests/plugin_compat_test.mjs
index 4a0c7b0..68782fb 100644
--- a/tests/plugin_compat_test.mjs
+++ b/tests/plugin_compat_test.mjs
@@ -582,12 +582,50 @@ const BLOCK = "function foo() {\n  return computeValue(x)\n}\n"
     o.bus.emit({ type: "session.text.delta", data: { sessionID: "s1", assistantMessageID: "m1", ordinal: 0, delta: c } })
   }
   await sleep(120)
   rec(
     "G8-loopguard-v2: integer echo via text.delta triggers interrupt(continue:false) + corrective prompt",
     o.sessionCalls.interrupt.length === 1 && o.sessionCalls.interrupt[0].sessionID === "s1" && o.sessionCalls.interrupt[0].continue === false && o.sessionCalls.prompt.length === 1 && String(o.sessionCalls.prompt[0].text).includes("degenerated"),
     `interrupt=${o.sessionCalls.interrupt.length} prompt=${o.sessionCalls.prompt.length}`
   )
 }
 
+{
+  // G9 — no-newline streaming repeat (char-level period) triggers; punctuation-only + prose stay clean (v1)
+  const root = redProject("loop-g9")
+  const { client, calls } = makeV1SpyClient()
+  const hooks = await newAuditV1WithClient(root, client)
+  const sentence = "The quick brown fox jumps over the lazy dog and keeps running. "
+  const st = { text: "" }
+  await feedCumulative(hooks, "s1", [sentence, sentence, sentence], st)
+  await sleep(60)
+  const afterSentence = calls.abort.length
+  await feedCumulative(hooks, "s1", ["\n", "Normal prose follows. It discusses the design in plain sentences without any exact long-window repetition at all.\n"], st)
+  await sleep(60)
+  const afterProse = calls.abort.length
+  const punct = "=".repeat(200)
+  const root2 = redProject("loop-g9b")
+  const c2 = makeV1SpyClient()
+  const hooks2 = await newAuditV1WithClient(root2, c2.client)
+  const st2 = { text: "" }
+  await feedCumulative(hooks2, "s1", [punct, punct, punct], st2)
+  await sleep(60)
+  rec(
+    "G9-loopguard-v1: no-newline sentence x3 triggers; prose + punctuation-only clean",
+    afterSentence === 1 && afterProse === 1 && c2.calls.abort.length === 0,
+    `sentence=${afterSentence} prose=${afterProse} punct=${c2.calls.abort.length}`
+  )
+}
+{
+  // G10 — a 300-line block repeated 3x (period beyond the old 192-line cap) triggers (v1)
+  const root = redProject("loop-g10")
+  const { client, calls } = makeV1SpyClient()
+  const hooks = await newAuditV1WithClient(root, client)
+  const bigBlock = Array.from({ length: 300 }, (_, i) => `const step${i} = compute(${i})`).join("\n") + "\n"
+  const st = { text: "" }
+  await feedCumulative(hooks, "s1", [bigBlock, bigBlock, bigBlock], st)
+  await sleep(120)
+  rec("G10-loopguard-v1: 300-line block x3 triggers interrupt", calls.abort.length === 1, `abort=${calls.abort.length}`)
+}
+
 console.log(`\n=== COMPAT HARNESS: ${count - failures}/${count} passed, ${failures} failed ===`)
 process.exit(failures ? 1 : 0)
\ No newline at end of file
diff --git a/tests/verification_log.md b/tests/verification_log.md
index 6cd42ec..d64481c 100644
--- a/tests/verification_log.md
+++ b/tests/verification_log.md
@@ -149,10 +149,15 @@ FAIL  S9 JSON-form + sk-proj/sk-ant/github_pat → exit 1 — assert_artifacts.p
 
 ## Task: wave9 — v1 启动噪音修复 + C8 自锁修复 + 生成退化 loop-guard | 2026-09-24
 - Baseline verified GREEN — commit 9e571b9 (`backup: before changes`); `bash script/linux/start.sh` exit 0 → selftest 36 + sweep 27 + compat 30/30 (evidence: tests/w9-baseline-start.log)
 - audit-fix: C8 — wave8 收尾时我用了 `pkill -f "vw-v2/cli2"`（模式杀，违反 COV-2 host-safety）；纠正：进程清理一律按 PID（kill $PID / kill $(cat .pid)），禁用 pkill -f；审计的机械拦截按设计生效，此条为确认记录
 - iter 1 FAIL: criteria #3/#4/#6 (G1-G8) | diagnosis: (a) 增长闸门让检查点错过序列完成时刻（G2）；(b) 末尾换行空行元素破坏行组对齐（G3）；(c) G8 测试未注入 INTRO 缓冲 | changed: vibeweaver-audit.js + tests/plugin_compat_test.mjs
 - iter 2 FAIL: criteria #3/#4 (G1/G2/G3/G8 abort=2) | diagnosis: 无武装状态管理，同一退化集在每次观察重复触发；语义应为一段发作=一次干预，干净文本后重新武装 | changed: vibeweaver-audit.js（armed/re-arm）
 - iter 3 PASS: 全部——启动静默修复（双插件 hasV2Apis 守卫）、C8 去重（core priorFlagged + 机器持久化 + T21/T22）、loop-guard（行组重复≥3× + 裸token+1序列≥12、armed 语义、预算2、env off）、G1-G8；compat 38/38、selftest 36+新fixture、sweep 27 全绿（evidence: tests/w9-iter3-start.log）
 - iter 4 FAIL: A4.9 round-1 verdict not ready | diagnosis: Critical——mid 审计在 final 前持久化去重导致锁存永不触发；Important——固定行组表外周期逃逸/分隔线误报/memory 未写；Minor×5 | changed: vibeweaver-audit.js（final-only 持久化 + 派生周期扫描 + 单行 4× 栏 + 护栏去重）、audit-core（sha1）、selftest T23、harness G3b/G4b
 - iter 5 FAIL: 套件语法错误（selftest/compat 起不来） | diagnosis: loopFinding 重写时 sequence 段被复制成函数外孤儿块（Illegal return）；另 G4b 测试自身 bug——feedCumulative 每次调用重置缓冲 | changed: vibeweaver-audit.js（删孤儿块）、tests/plugin_compat_test.mjs（共享 state）
 - iter 6 PASS: 全绿 + scoped re-review `ready`——compat 40/40（含 G3b 5 行块周期、G4b 分隔线/单行阈值）、selftest 44 checks（T21/T22/T23）、sweep 27/27；8/8 findings ADDRESSED（evidence: tests/w9-iter6-start.log, tests/review_package_w9r1.md）
+
+## Task: wave10 — loop-guard 边界补齐（无换行流/大周期块）+ 分发与 GitHub | 2026-09-24
+- Baseline verified GREEN — commit 6d9c752 (`backup: before changes`); `bash script/linux/start.sh` exit 0 → selftest 44 + sweep 27 + compat 40/40 (evidence: tests/w10-baseline-start.log)
+- audit-fix: C8 — wave9 TUI 收尾我再次用了 `pkill -f "^opencode$"`（同类错误第二次犯）；规则钉死：进程清理只用 `kill $PID` 或 `kill $(cat .pid)`，任何场景禁止 pkill -f；新语义下该命令已被一次性 flag 并持久化，后续 GREEN 审计自解
+- iter 1 PASS: wave10 实现——charPeriodRepeat（末 32 字符种子复现过滤 ≤16 候选，无换行流式重复）+ 行周期上限 192→640（尾窗 56KB，末行复现过滤，精确比对）；G9（无换行句×3 触发/散文/纯标点不触发）+ G10（300 行块×3 触发）；compat 42/42、selftest 44、sweep 27 全绿（evidence: tests/w10-iter1-start.log）
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index e16624a..46b9504 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -163,47 +163,75 @@ async function logToHost(appLike, entry) {
 // stream (same channel the audit already observes — no model cooperation):
 //   (a) identical line-group repeated >=3x consecutively at the tail
 //       (line-aligned, so any block period is caught);
 //   (b) a trailing run of >= LOOP_SEQ_MIN bare tokens stepping +1 —
 //       integers (1,2,…,179) or bijective base-26 letters (a,b,…,kf).
 // On trigger the host adapter interrupts the session and posts a corrective
 // prompt (budgeted per session; exhausted = log-only, never thrash).
 // Disable: VIBEWEAVER_LOOPGUARD=off. Budget override: audit.json
 // loopGuardMaxInterventions (config stays outside the agent's write scope).
 const LOOP_SEQ_MIN = 12
-const LOOP_TAIL_SCAN = 6656
+const LOOP_TAIL_SCAN = 57344
 const LOOP_MAX_INTERVENTIONS_DEFAULT = 2
+const LOOP_CHAR_SEED = 32
+const LOOP_CHAR_MIN_PERIOD = 32
+const LOOP_CHAR_MAX_CANDIDATES = 16
+const LOOP_MAX_LINE_PERIOD = 640
 
 function lettersToIndex(s) {
   let n = 0
   for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 96)
   return n
 }
 
+// Char-level suffix period for line-sparse tails (generation WITHOUT
+// newlines — the line-aligned scan has no structure to key on). Candidate
+// periods come from re-occurrences of the last 32 chars (native lastIndexOf,
+// ≤16 candidates), so cost stays flat. Punctuation-only seeds never fire.
+function charPeriodRepeat(tail) {
+  if (tail.length < LOOP_CHAR_MIN_PERIOD * 3) return null
+  const seed = tail.slice(-LOOP_CHAR_SEED)
+  if (!/[\p{L}\p{N}]/u.test(seed)) return null
+  let idx = tail.length - LOOP_CHAR_SEED
+  for (let n = 0; n < LOOP_CHAR_MAX_CANDIDATES; n++) {
+    const j = tail.lastIndexOf(seed, idx - 1)
+    if (j < 0) return null
+    const p = idx - j
+    idx = j
+    if (p < LOOP_CHAR_MIN_PERIOD || p * 3 > tail.length) continue
+    const last = tail.slice(-p)
+    if (tail.slice(-2 * p, -p) !== last || tail.slice(-3 * p, -2 * p) !== last) continue
+    const flat = last.trim()
+    if (flat.length < 16 || !/[\p{L}\p{N}]/u.test(flat)) continue
+    return { kind: "repeat", pattern: flat.replace(/\s+/g, " ").slice(0, 80) }
+  }
+  return null
+}
+
 // Pure detector (also unit-tested directly). Returns { kind, pattern } | null.
 // Runs on every text observation: the scan is bounded to the tail, so
 // per-delta cost stays flat — an echo is caught the moment its 12th token /
 // 3rd copy lands.
 function loopFinding(text) {
   if (!text || text.length < 48) return null
   const tail = text.slice(-LOOP_TAIL_SCAN)
   const lines = tail.split("\n")
   // a trailing newline yields a spurious empty final element that would
   // break line-group alignment — strip at most that one artifact
   if (lines.length && lines[lines.length - 1] === "") lines.pop()
   // A) suffix-period repeat: the last 3p lines are ONE line-group repeated
   // ×3 — period p derived from the data (any block period ≤192 lines), not
   // from a fixed size list. The last line must re-occur at −p and −2p for a
   // period-p repeat, so nearly every candidate early-exits on one compare.
   if (lines.length >= 3) {
     const last = lines[lines.length - 1]
-    const pMax = Math.min(192, Math.floor(lines.length / 3))
+    const pMax = Math.min(LOOP_MAX_LINE_PERIOD, Math.floor(lines.length / 3))
     for (let p = 1; p <= pMax; p++) {
       if (lines[lines.length - 1 - p] !== last || lines[lines.length - 1 - 2 * p] !== last) continue
       let ok = true
       for (let i = lines.length - p; i < lines.length; i++) {
         if (lines[i] !== lines[i - p] || lines[i] !== lines[i - 2 * p]) {
           ok = false
           break
         }
       }
       if (!ok) continue
@@ -212,20 +240,25 @@ function loopFinding(text) {
       if (flat.length < 16) continue
       if (p === 1) {
         // single-line echo: bar raised — require a 4th copy AND real content
         // (identical separator/log lines ×3 are legitimate codegen).
         if (!/[\p{L}\p{N}]/u.test(last)) continue
         if (lines.length < 4 || lines[lines.length - 4] !== last) continue
       }
       return { kind: "repeat", pattern: flat.replace(/\s+/g, " ").slice(0, 80) }
     }
   }
+  // line-sparse tail (generation without newlines): char-level suffix period
+  if ((tail.match(/\n/g) || []).length < 8) {
+    const hit = charPeriodRepeat(tail)
+    if (hit) return hit
+  }
   const tokens = lines.map((l) => l.trim()).filter((l) => l.length > 0)
   if (tokens.length >= LOOP_SEQ_MIN) {
     const run = tokens.slice(-LOOP_SEQ_MIN)
     if (run.every((l) => /^-?\d{1,10}$/.test(l))) {
       const nums = run.map((l) => parseInt(l, 10))
       let ok = true
       for (let i = 1; i < nums.length; i++)
         if (nums[i] - nums[i - 1] !== 1) {
           ok = false
           break
