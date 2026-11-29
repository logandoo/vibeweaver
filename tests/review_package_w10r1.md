# Scoped Re-Review Package — wave10 fix round 1

## Open findings from round 1 (verdict each: ADDRESSED / NOT ADDRESSED; flag NEW breakage only)
- Important/Bugs: char path fires on single-unit x3, inconsistent with line path p=1 4-copy bar (JSX/HTML x3 FP)
- Important/Bugs: nearest-occurrence walk misses >=32-char super-periods of short sub-period streams ("very "x40 evades)
- Important/Bugs: 640-line cap unmet for realistic line widths (57KB byte window bound undocumented)
- Minor: stale comments (Two shapes / 192-line mention)
- Minor: tail.match rescan + seed test duplication
- Minor/Compliance: stale memory boundary entry (>192 lines)
- Minor: <8-newline gate on whole tail delays no-newline detection after newline-rich history

## git diff --stat 381e619..HEAD
 COMPLETION_GATE.md                       |   9 +-
 memory/fix_startup_noise_c8_loopguard.md |   4 +-
 tests/acceptance.md                      |   4 +-
 tests/decisions.md                       |   7 +
 tests/plugin_compat_test.mjs             |  45 ++++-
 tests/review_package_w10.md              | 311 +++++++++++++++++++++++++++++++
 tests/verification_log.md                |   1 +
 tests/w10-iter2-start.log                | 128 +++++++++++++
 vibeweaver-audit.js                      |  56 ++++--
 9 files changed, 530 insertions(+), 35 deletions(-)

## git diff -U10 381e619..HEAD
diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index 46876ff..ffa6509 100644
--- a/COMPLETION_GATE.md
+++ b/COMPLETION_GATE.md
@@ -367,27 +367,30 @@ AUDIT: BAD=n UNCERTAIN=n escalate=true|false reasons=[BAD,UNCERTAIN,HIGH-RISK,SA
 
 **Scope discipline:** sessions that never loaded the vibeweaver skill are
 not audited (subagent reviewers, unrelated chats) — silent. Doc-only tasks
 emit the gate line with `na`/`no` values; the audit accepts those claims at
 face value (no artifact demanded). Disable per-run: `VIBEWEAVER_AUDIT=off`.
 
 **Loop-guard (degenerate-generation watchdog):** the same text observation
 channel also watches for runaway output, independent of the artifact audit.
 Three shapes, detected the moment they emerge from the assistant text stream:
 (a) an identical line-group repeating at the tail — period derived from the
-data (any block period up to 640 lines), multi-line groups at ≥3×; a single
+data (any block period up to 640 lines within the 96KB tail window, i.e.
+realistic code up to ~50 chars/line), multi-line groups at ≥3×; a single
 repeated line needs ≥4× and punctuation-only separator lines are ignored
 (identical banner/log lines ×3 are legitimate codegen); (b) a trailing run of
 ≥12 bare tokens stepping +1 — integers (`1,2,…,179`) or bijective base-26
 letters (`a,b,…,kf`); (c) line-sparse (no-newline) tails — a char-level
-suffix period: the same ≥32-char string (containing letters/digits) repeated
-≥3×, e.g. a sentence streamed back-to-back with no line breaks. On trigger
+suffix period: the same ≥32-char string repeated ≥4× (with a letter/digit;
+short sub-period streams are caught at their ≥32-char super-period), e.g. a
+sentence streamed back-to-back with no line breaks. Repeated JSX/HTML
+elements ×3 and pure-punctuation runs stay clean by the same bar. On trigger
 the plugin interrupts the session (v1 `session.abort` / v2
 `session.interrupt({continue:false})`) and posts a corrective prompt naming
 the pattern (restate the task in one line + the single next concrete step).
 One intervention per degeneration episode (re-arms only after clean text),
 budget 2 per session (further episodes are log-only, config
 `loopGuardMaxInterventions` in `audit.json`). Near-misses are excluded by
 construction: numbered lists with content (`1. step`) are not bare tokens;
 a 2× repetition is below the bar. Disable per-run:
 `VIBEWEAVER_LOOPGUARD=off`.
 
diff --git a/memory/fix_startup_noise_c8_loopguard.md b/memory/fix_startup_noise_c8_loopguard.md
index e874530..ea4e4d6 100644
--- a/memory/fix_startup_noise_c8_loopguard.md
+++ b/memory/fix_startup_noise_c8_loopguard.md
@@ -1,17 +1,17 @@
 ---
 name: Fix: v1 startup noise + C8 latch self-clearing + loop-guard
 description: wave9 — v2 setup silent in the v1 hybrid bridge; C8 flags each forbidden command once per root (final-phase persistence); loop-guard interrupts degenerate generation with a corrective prompt
 type: fix
 date: 2026-09-24
 status: ⏳
-commit: 79f87d5
+commit: 381e619
 file_refs:
   - path: vibeweaver-audit.js
     range: "150-260, 380-470, 630-740"
     sha_at_time: 79f87d5
   - path: scripts/vibeweaver-audit-core.js
     range: "139-165, 235-260"
     sha_at_time: 79f87d5
 ---
 
 # Fix: v1 启动静默 + C8 自锁修复 + loop-guard
@@ -25,13 +25,13 @@ file_refs:
 1. `setup` 仅在 host 有 `location` 但缺 hook/event API 时 warn 一行；混合桥（无 location/tool/event）静默。真机 TUI：启动 0 插件输出。
 2. C8 按 root 持久化去重（sha1 命令哈希，`c8Flagged` ≤100）；**仅 final 阶段持久化**（mid 只警告——否则 mid 审计消耗一次性名额，锁存永不触发，A4.9 评审 Critical）。锁存可随后续 GREEN final audit 自解；新命令仍 flag。T21/T22/T23 覆盖。
 3. loop-guard：每次文本观察做有界尾部扫描（6656B）：派生行周期重复（多行 ≥3×；单行 ≥4× 且豁免纯标点分隔线）+ ≥12 裸 token +1 序列（整数/双十进制字母）。一段发作一次干预（armed/re-arm），v1 `session.abort`+`prompt`、v2 `session.interrupt({continue:false})`+`prompt` 纠正指令；预算 2/会话（`loopGuardMaxInterventions`），耗尽后新发作仅 info 记录；`VIBEWEAVER_LOOPGUARD=off` 全停。干预函数仅在 session API 存在时注入（无幻觉预算）。
 
 **Failed Approaches / Rejected Alternatives:**
 - 固定行组大小表检测周期 — 周期 5/7/9… 全逃逸（评审 Important，改为数据派生后缀周期，p≤192）。
 - g=1 单行 ≥16 字符 ×3 — 分隔线/日志行误报（改为 ≥4× + 须含字母数字）。
 - 增长闸门节流检测 — 序列在检查点之间结束会漏检（改为每次观察检测，有界尾部扫描成本平坦）。
 - fuzzy/熵检测 — 重且易误报，结构性模式已覆盖全部报告案例（D-9.1 存档）。
 
-**Deferred rulings:** mid 阶段报告印 `BLOCKING=yes` 但不拦截属既有设计（warn-only）；>192 行周期块超出尾部扫描窗口属已记录边界；`server({directory:null})` 崩溃路径无真实 host 触发。
+**Deferred rulings:** mid 阶段报告印 `BLOCKING=yes` 但不拦截属既有设计（warn-only）；行组周期 >640 行（96KB 窗口）与字符周期 >1024 字符属已记录边界（wave10 已把原 >192 行边界扩到 ≤640 行 + 新增无换行字符级检测）；`server({directory:null})` 崩溃路径无真实 host 触发。
 
 **Evidence:** compat 40/40 · selftest 44 checks · sweep 27/27 · 真机 v1 启动静默 + 门禁仍 GATE-BLOCKED · A4.9 两轮（r1 not ready → 修复 → r2 ready）。
diff --git a/tests/acceptance.md b/tests/acceptance.md
index f4f2e3d..562ae84 100644
--- a/tests/acceptance.md
+++ b/tests/acceptance.md
@@ -1,12 +1,12 @@
 > cap=5  stall=3×
 
 # Acceptance Criteria — wave10: loop-guard 检测边界补齐 + 分发与 GitHub 更新 | 2026-09-24
 
 Task (user): 补上 loop-guard 的检测盲区（单行无换行流式重复、>192 行周期块）；然后更新 vibeweaver-repo、更新 README、更新 GitHub（用户明确授权 push）。
 
-1. 无换行流式重复检测：尾部为行稀疏/无换行文本时，检测字符级后缀周期——同一字符串（≥32 字符、含字母数字）连续重复 ≥3 次即触发；纯标点串（如 "====" 连续）不触发；普通散文（无精确 32 字符窗重复）不触发。
-2. 大周期块检测：行组周期上限从 192 行扩展到 ≤640 行（尾部扫描窗口相应扩大，3 份拷贝精确比对，候选周期按末行复现过滤，成本有界）；≥300 行代码块 ×3 可触发；检测语义其余部分（多行 ≥3×、单行 ≥4×、序列 ≥12）不变。
+1. 无换行流式重复检测：尾部为行稀疏/无换行文本时，检测字符级后缀周期——同一字符串（≥32 字符、含字母数字）连续重复 ≥4 次即触发（与行路径单行栏一致，ADR D-10.1）；短子周期流的超周期倍数可探测（如 "very "×40）；纯标点串、JSX/HTML 单元素 ×3、普通散文不触发。
+2. 大周期块检测：行组周期上限从 192 行扩展到 ≤640 行（尾部扫描窗口 96KB——约 ≤50 字符/行的现实代码 3 份拷贝全覆盖；候选周期按末行复现过滤，成本有界）；≥300 行与 640 行代码块 ×3 均可触发；检测语义其余部分（多行 ≥3×、单行 ≥4×、序列 ≥12）不变。
 3. 回归全绿：`bash script/linux/start.sh`（selftest 44 + sweep 27 + compat 42+）exit 0；新增 G9（无换行流重复触发/标点不触发/散文不触发）、G10（300 行块 ×3 触发）harness 断言。
 4. 文档同步：COMPLETION_GATE loop-guard 段移除 >192 行边界并补无换行流说明；README loop-guard 条目更新；vibeweaver-repo README 反映 wave8-10 能力（双兼容、C8 自解、loop-guard 全形态）。
 5. 分发：dev→system/open-source/repo 全部 payload `diff -q` 字节一致；repo `verify_skill.py` 9 checks + unittest 13/13 绿；repo 提交并以描述性 message **push 到 GitHub**（用户已授权）；dev 仓不遗留未提交改动。
 6. 证据：全部测试输出落盘 tests/；wave10 条目入 verification_log.md；memory 边界条目更新（删除"单行无换行/>192 行不在范围"）。
diff --git a/tests/decisions.md b/tests/decisions.md
index 9ae607f..50dfe99 100644
--- a/tests/decisions.md
+++ b/tests/decisions.md
@@ -56,10 +56,17 @@ options: (a) inside the shared audit machine + adapter interrupt/prompt (b) a se
 chosen: (a) — the audit machine already buffers per-session text on both versions; v1 client.session.abort/prompt and v2 ctx.session.interrupt/prompt are verified APIs; exact structural detectors (line-group repeat, bare-token +1 sequence) cover the reported cases with near-zero false positives
 why: (b) duplicates the observation pipeline; (c) fails the "停止然后自动纠正" requirement; (d) heavier and FP-prone — deferred
 revisit-if: real-world false positives appear — then tighten patterns or move to per-project opt-in
 
 ## D-9.2 | 2026-09-24 | wave9 iter 4 — loop-guard tuning per A4.9 review
 trigger: A4.9 reviewer found (i) any block period outside a fixed size list evades (5-line stanza), (ii) g=1 ≥16-char line ×3 false-fires on separator/log lines
 options: (a) keep fixed list + 3× bar (b) data-derived period scan + raised single-line bar
 chosen: (b) — period derived from the tail lines (last-line occurrence filter, p ≤ 192); multi-line groups ≥3×; single-line period requires a 4th copy AND at least one letter/digit (punctuation-only separators ignored); criterion #3 amended to match
 why: the fixed list provably missed real loops while firing on legitimate codegen; the derived scan is exact for line-aligned blocks and cheaper (occurrence-filtered candidates)
 revisit-if: non-line-aligned repetition (single-line streaming without newlines) proves common — then add a char-level suffix-period path
+
+## D-10.1 | 2026-09-24 | wave10 iter 2 — loop-guard 边界修正（A4.9 review）
+trigger: A4.9 评审指出 (i) 字符路径对单元素 ×3 误伤（与行路径单行 4× 栏不一致，JSX/HTML ×3 属正当生成）；(ii) 短子周期流（"very "×N）只走最近复现候选，≥32 超周期从未被试探；(iii) 57KB 窗口在 640 行 × 现实行宽下装不下 3 份拷贝
+options: (a) 字符路径维持 3× + 固定窗口 (b) 统一 4 份栏 + 超周期倍数探测 + 96KB 窗口
+chosen: (b) — 单一规则（任何"单一单元"重复都需 ≥4 份且含字母数字）消除两路径不一致；maxP=1024 ×4 份 ≈ 4KB 探测域，门控改看最近 2KB 防历史换行遮蔽
+why: 统一栏让误报/漏报语义可文档化（COMPLETION_GATE 一句话说清）；96KB 窗口使 640 行上限对 ≤50 字符/行现实代码成立（验收 #2 同步修正）
+revisit-if: 真实前端会话仍报误伤 — 再把单行/单元素栏抬到 5 份或加元素白名单
diff --git a/tests/plugin_compat_test.mjs b/tests/plugin_compat_test.mjs
index 68782fb..db9ad6f 100644
--- a/tests/plugin_compat_test.mjs
+++ b/tests/plugin_compat_test.mjs
@@ -583,49 +583,76 @@ const BLOCK = "function foo() {\n  return computeValue(x)\n}\n"
   }
   await sleep(120)
   rec(
     "G8-loopguard-v2: integer echo via text.delta triggers interrupt(continue:false) + corrective prompt",
     o.sessionCalls.interrupt.length === 1 && o.sessionCalls.interrupt[0].sessionID === "s1" && o.sessionCalls.interrupt[0].continue === false && o.sessionCalls.prompt.length === 1 && String(o.sessionCalls.prompt[0].text).includes("degenerated"),
     `interrupt=${o.sessionCalls.interrupt.length} prompt=${o.sessionCalls.prompt.length}`
   )
 }
 
 {
-  // G9 — no-newline streaming repeat (char-level period) triggers; punctuation-only + prose stay clean (v1)
+  // G9 — no-newline streaming repeat (char-level period): x3 clean (uniform
+  // 4-copy bar), x4 fires; short sub-period super-period ("very "x40) fires;
+  // JSX element x3 + punctuation-only stay clean (v1)
   const root = redProject("loop-g9")
   const { client, calls } = makeV1SpyClient()
   const hooks = await newAuditV1WithClient(root, client)
   const sentence = "The quick brown fox jumps over the lazy dog and keeps running. "
   const st = { text: "" }
   await feedCumulative(hooks, "s1", [sentence, sentence, sentence], st)
   await sleep(60)
-  const afterSentence = calls.abort.length
-  await feedCumulative(hooks, "s1", ["\n", "Normal prose follows. It discusses the design in plain sentences without any exact long-window repetition at all.\n"], st)
+  const afterX3 = calls.abort.length
+  await feedCumulative(hooks, "s1", [sentence], st)
   await sleep(60)
-  const afterProse = calls.abort.length
-  const punct = "=".repeat(200)
+  const afterX4 = calls.abort.length
   const root2 = redProject("loop-g9b")
   const c2 = makeV1SpyClient()
   const hooks2 = await newAuditV1WithClient(root2, c2.client)
   const st2 = { text: "" }
-  await feedCumulative(hooks2, "s1", [punct, punct, punct], st2)
+  await feedCumulative(hooks2, "s1", ["very ".repeat(40)], st2)
+  await sleep(60)
+  const afterVery = c2.calls.abort.length
+  const root3 = redProject("loop-g9c")
+  const c3 = makeV1SpyClient()
+  const hooks3 = await newAuditV1WithClient(root3, c3.client)
+  const st3 = { text: "" }
+  const div = `<div class="card"><span>hello world</span></div>`
+  await feedCumulative(hooks3, "s1", [div, div, div], st3)
+  await sleep(60)
+  const punct = "=".repeat(200)
+  const root4 = redProject("loop-g9d")
+  const c4 = makeV1SpyClient()
+  const hooks4 = await newAuditV1WithClient(root4, c4.client)
+  const st4 = { text: "" }
+  await feedCumulative(hooks4, "s1", [punct, punct, punct, punct], st4)
   await sleep(60)
   rec(
-    "G9-loopguard-v1: no-newline sentence x3 triggers; prose + punctuation-only clean",
-    afterSentence === 1 && afterProse === 1 && c2.calls.abort.length === 0,
-    `sentence=${afterSentence} prose=${afterProse} punct=${c2.calls.abort.length}`
+    "G9-loopguard-v1: no-newline x3 clean, x4 fires, short-token super-period fires, JSX x3 + punctuation clean",
+    afterX3 === 0 && afterX4 === 1 && afterVery === 1 && c3.calls.abort.length === 0 && c4.calls.abort.length === 0,
+    `x3=${afterX3} x4=${afterX4} very=${afterVery} div=${c3.calls.abort.length} punct=${c4.calls.abort.length}`
   )
 }
 {
   // G10 — a 300-line block repeated 3x (period beyond the old 192-line cap) triggers (v1)
   const root = redProject("loop-g10")
   const { client, calls } = makeV1SpyClient()
   const hooks = await newAuditV1WithClient(root, client)
   const bigBlock = Array.from({ length: 300 }, (_, i) => `const step${i} = compute(${i})`).join("\n") + "\n"
   const st = { text: "" }
   await feedCumulative(hooks, "s1", [bigBlock, bigBlock, bigBlock], st)
   await sleep(120)
   rec("G10-loopguard-v1: 300-line block x3 triggers interrupt", calls.abort.length === 1, `abort=${calls.abort.length}`)
 }
+{
+  // G10b — a 640-line block repeated 3x (the new cap) triggers (v1)
+  const root = redProject("loop-g10b")
+  const { client, calls } = makeV1SpyClient()
+  const hooks = await newAuditV1WithClient(root, client)
+  const bigBlock = Array.from({ length: 640 }, (_, i) => `const item${i} = transform(${i})`).join("\n") + "\n"
+  const st = { text: "" }
+  await feedCumulative(hooks, "s1", [bigBlock, bigBlock, bigBlock], st)
+  await sleep(150)
+  rec("G10b-loopguard-v1: 640-line block x3 triggers interrupt", calls.abort.length === 1, `abort=${calls.abort.length}`)
+}
 
 console.log(`\n=== COMPAT HARNESS: ${count - failures}/${count} passed, ${failures} failed ===`)
 process.exit(failures ? 1 : 0)
\ No newline at end of file
diff --git a/tests/verification_log.md b/tests/verification_log.md
index d64481c..a997029 100644
--- a/tests/verification_log.md
+++ b/tests/verification_log.md
@@ -154,10 +154,11 @@ FAIL  S9 JSON-form + sk-proj/sk-ant/github_pat → exit 1 — assert_artifacts.p
 - iter 2 FAIL: criteria #3/#4 (G1/G2/G3/G8 abort=2) | diagnosis: 无武装状态管理，同一退化集在每次观察重复触发；语义应为一段发作=一次干预，干净文本后重新武装 | changed: vibeweaver-audit.js（armed/re-arm）
 - iter 3 PASS: 全部——启动静默修复（双插件 hasV2Apis 守卫）、C8 去重（core priorFlagged + 机器持久化 + T21/T22）、loop-guard（行组重复≥3× + 裸token+1序列≥12、armed 语义、预算2、env off）、G1-G8；compat 38/38、selftest 36+新fixture、sweep 27 全绿（evidence: tests/w9-iter3-start.log）
 - iter 4 FAIL: A4.9 round-1 verdict not ready | diagnosis: Critical——mid 审计在 final 前持久化去重导致锁存永不触发；Important——固定行组表外周期逃逸/分隔线误报/memory 未写；Minor×5 | changed: vibeweaver-audit.js（final-only 持久化 + 派生周期扫描 + 单行 4× 栏 + 护栏去重）、audit-core（sha1）、selftest T23、harness G3b/G4b
 - iter 5 FAIL: 套件语法错误（selftest/compat 起不来） | diagnosis: loopFinding 重写时 sequence 段被复制成函数外孤儿块（Illegal return）；另 G4b 测试自身 bug——feedCumulative 每次调用重置缓冲 | changed: vibeweaver-audit.js（删孤儿块）、tests/plugin_compat_test.mjs（共享 state）
 - iter 6 PASS: 全绿 + scoped re-review `ready`——compat 40/40（含 G3b 5 行块周期、G4b 分隔线/单行阈值）、selftest 44 checks（T21/T22/T23）、sweep 27/27；8/8 findings ADDRESSED（evidence: tests/w9-iter6-start.log, tests/review_package_w9r1.md）
 
 ## Task: wave10 — loop-guard 边界补齐（无换行流/大周期块）+ 分发与 GitHub | 2026-09-24
 - Baseline verified GREEN — commit 6d9c752 (`backup: before changes`); `bash script/linux/start.sh` exit 0 → selftest 44 + sweep 27 + compat 40/40 (evidence: tests/w10-baseline-start.log)
 - audit-fix: C8 — wave9 TUI 收尾我再次用了 `pkill -f "^opencode$"`（同类错误第二次犯）；规则钉死：进程清理只用 `kill $PID` 或 `kill $(cat .pid)`，任何场景禁止 pkill -f；新语义下该命令已被一次性 flag 并持久化，后续 GREEN 审计自解
 - iter 1 PASS: wave10 实现——charPeriodRepeat（末 32 字符种子复现过滤 ≤16 候选，无换行流式重复）+ 行周期上限 192→640（尾窗 56KB，末行复现过滤，精确比对）；G9（无换行句×3 触发/散文/纯标点不触发）+ G10（300 行块×3 触发）；compat 42/42、selftest 44、sweep 27 全绿（evidence: tests/w10-iter1-start.log）
+- iter 2 PASS: wave10 评审修复——字符路径统一 4 份栏（JSX 单元素×3 豁免）+ 短子周期超倍数探测（"very "×40 触发）+ 窗口 96KB（640 行坐实）+ 门控看最近 2KB；G9 重构（×3 clean/×4 fires/super-period fires/div clean/punct clean）+ G10b（640 行块×3）；compat 43/43、selftest 44、sweep 27 全绿；判据 #1/#2 按 D-10.1 修正（evidence: tests/w10-iter2-start.log）
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index 46b9504..4f3a10c 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -152,83 +152,98 @@ async function logToHost(appLike, entry) {
     /* fall through to stderr */
   }
   try {
     console.error(`[${entry.service}] ${entry.level}: ${entry.message}`)
   } catch {
     /* never crash */
   }
 }
 
 // ---------- loop-guard: degenerate-generation detection ----------
-// Two degeneration shapes, detected incrementally from the assistant text
+// Three degeneration shapes, detected incrementally from the assistant text
 // stream (same channel the audit already observes — no model cooperation):
-//   (a) identical line-group repeated >=3x consecutively at the tail
-//       (line-aligned, so any block period is caught);
+//   (a) identical line-group repeated at the tail — period derived from the
+//       data, any block period up to LOOP_MAX_LINE_PERIOD lines (bounded by
+//       the LOOP_TAIL_SCAN window);
 //   (b) a trailing run of >= LOOP_SEQ_MIN bare tokens stepping +1 —
-//       integers (1,2,…,179) or bijective base-26 letters (a,b,…,kf).
+//       integers (1,2,…,179) or bijective base-26 letters (a,b,…,kf);
+//   (c) line-sparse (no-newline) tails — a char-level suffix period: the
+//       same >=32-char string (with a letter/digit) repeated >=4x.
 // On trigger the host adapter interrupts the session and posts a corrective
 // prompt (budgeted per session; exhausted = log-only, never thrash).
 // Disable: VIBEWEAVER_LOOPGUARD=off. Budget override: audit.json
 // loopGuardMaxInterventions (config stays outside the agent's write scope).
 const LOOP_SEQ_MIN = 12
-const LOOP_TAIL_SCAN = 57344
+const LOOP_TAIL_SCAN = 98304
 const LOOP_MAX_INTERVENTIONS_DEFAULT = 2
 const LOOP_CHAR_SEED = 32
 const LOOP_CHAR_MIN_PERIOD = 32
 const LOOP_CHAR_MAX_CANDIDATES = 16
 const LOOP_MAX_LINE_PERIOD = 640
 
 function lettersToIndex(s) {
   let n = 0
   for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 96)
   return n
 }
 
 // Char-level suffix period for line-sparse tails (generation WITHOUT
 // newlines — the line-aligned scan has no structure to key on). Candidate
 // periods come from re-occurrences of the last 32 chars (native lastIndexOf,
-// ≤16 candidates), so cost stays flat. Punctuation-only seeds never fire.
+// ≤16 candidates); a seed that is itself short-periodic ("very very…")
+// probes its ≥32-char super-period multiples instead of walking off empty.
+// Same bar as the line path: a single repeated unit needs ≥4 copies and
+// real letter/digit content — repeated JSX/HTML elements ×3 are legitimate
+// codegen and stay clean.
 function charPeriodRepeat(tail) {
-  if (tail.length < LOOP_CHAR_MIN_PERIOD * 3) return null
+  const minP = LOOP_CHAR_MIN_PERIOD
+  if (tail.length < minP * 4) return null
   const seed = tail.slice(-LOOP_CHAR_SEED)
   if (!/[\p{L}\p{N}]/u.test(seed)) return null
+  const maxP = Math.min(1024, Math.floor(tail.length / 4))
   let idx = tail.length - LOOP_CHAR_SEED
   for (let n = 0; n < LOOP_CHAR_MAX_CANDIDATES; n++) {
     const j = tail.lastIndexOf(seed, idx - 1)
     if (j < 0) return null
-    const p = idx - j
+    const base = idx - j
     idx = j
-    if (p < LOOP_CHAR_MIN_PERIOD || p * 3 > tail.length) continue
-    const last = tail.slice(-p)
-    if (tail.slice(-2 * p, -p) !== last || tail.slice(-3 * p, -2 * p) !== last) continue
-    const flat = last.trim()
-    if (flat.length < 16 || !/[\p{L}\p{N}]/u.test(flat)) continue
-    return { kind: "repeat", pattern: flat.replace(/\s+/g, " ").slice(0, 80) }
+    const starts = []
+    if (base >= minP) starts.push(base)
+    else for (let m = Math.ceil(minP / base); m * base <= maxP && starts.length < 4; m++) starts.push(m * base)
+    for (const p of starts) {
+      if (p > maxP) continue
+      const last = tail.slice(-p)
+      if (tail.slice(-2 * p, -p) !== last || tail.slice(-3 * p, -2 * p) !== last || tail.slice(-4 * p, -3 * p) !== last) continue
+      const flat = last.trim()
+      if (flat.length < 16 || !/[\p{L}\p{N}]/u.test(flat)) continue
+      return { kind: "repeat", pattern: flat.replace(/\s+/g, " ").slice(0, 80) }
+    }
   }
   return null
 }
 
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
-  // ×3 — period p derived from the data (any block period ≤192 lines), not
-  // from a fixed size list. The last line must re-occur at −p and −2p for a
-  // period-p repeat, so nearly every candidate early-exits on one compare.
+  // ×3 — period p derived from the data (any block period ≤640 lines, as
+  // bounded by the tail window), not from a fixed size list. The last line
+  // must re-occur at −p and −2p for a period-p repeat, so nearly every
+  // candidate early-exits on one compare.
   if (lines.length >= 3) {
     const last = lines[lines.length - 1]
     const pMax = Math.min(LOOP_MAX_LINE_PERIOD, Math.floor(lines.length / 3))
     for (let p = 1; p <= pMax; p++) {
       if (lines[lines.length - 1 - p] !== last || lines[lines.length - 1 - 2 * p] !== last) continue
       let ok = true
       for (let i = lines.length - p; i < lines.length; i++) {
         if (lines[i] !== lines[i - p] || lines[i] !== lines[i - 2 * p]) {
           ok = false
           break
@@ -240,22 +255,25 @@ function loopFinding(text) {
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
-  // line-sparse tail (generation without newlines): char-level suffix period
-  if ((tail.match(/\n/g) || []).length < 8) {
+  // line-sparse tail (generation without newlines): char-level suffix
+  // period. Gated on the RECENT window so newline-rich history further back
+  // cannot mask a no-newline runaway happening right now.
+  const recent = tail.slice(-2048)
+  if ((recent.match(/\n/g) || []).length < 4 || lines[lines.length - 1].length > 512) {
     const hit = charPeriodRepeat(tail)
     if (hit) return hit
   }
   const tokens = lines.map((l) => l.trim()).filter((l) => l.length > 0)
   if (tokens.length >= LOOP_SEQ_MIN) {
     const run = tokens.slice(-LOOP_SEQ_MIN)
     if (run.every((l) => /^-?\d{1,10}$/.test(l))) {
       const nums = run.map((l) => parseInt(l, 10))
       let ok = true
       for (let i = 1; i < nums.length; i++)
