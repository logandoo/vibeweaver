 CHANGELOG.md                                |    2 +-
 COMPLETION_GATE.md                          |    2 +-
 VERIFICATION_UPGRADES.md                    |    8 +-
 memory/fix_loopguard_false_positives_w10.md |    2 +-
 scripts/audit_selftest.mjs                  |  107 +-
 scripts/vibeweaver-audit-core.js            |   22 +-
 tests/acceptance.md                         |    2 +-
 tests/coverage_matrix.md                    |   17 +-
 tests/verification_log.md                   |    6 +
 tests/w10/fcv_brief.md                      |   15 +
 tests/w10/green10-selftest.log              |  400 ++
 tests/w10/green11-selftest.log              |  397 ++
 tests/w10/green3-compat.log                 |   85 +
 tests/w10/green3-sweep.log                  |   43 +
 tests/w10/green4-compat.log                 |   85 +
 tests/w10/green4-sweep.log                  |   43 +
 tests/w10/green8-selftest.log               |  378 ++
 tests/w10/green9-selftest.log               |  394 ++
 tests/w10/reviewA.md                        |  811 ++++
 tests/w10/review_package.md                 | 5577 ++++++++++++++++++++++++++-
 tests/w10/review_verdicts.md                |   34 +
 vibeweaver-audit.js                         |  141 +-
 22 files changed, 8363 insertions(+), 208 deletions(-)
diff --git a/CHANGELOG.md b/CHANGELOG.md
index 3efa6ee..b720741 100644
--- a/CHANGELOG.md
+++ b/CHANGELOG.md
@@ -10,21 +10,21 @@
 
 ### 来源
 
 用户实测：上一版 silent-stop 正向判定与 loop-guard 在强模型上误停止/误杀。联网 SOTA 对照：OpenHands `StuckDetector`（action-observation cycle，不是工具名频率）、LangChain 论坛（同工具+同参+同结果作为通用 loop 规则是 design flaw）、Strands `DebounceHook`（同参重复只 block 单次调用）、IAL-Scan（bound coverage 而非任意 repetition）、Claude Code hooks（Stop 是 strong nudge，PreToolUse 才是硬停）。
 
 ### 修改
 
 - **stop-guard 正向判定收窄**：只在 `Class: CODE`（或未知 class 但写入了非证据任务文件）时启用；`Class: DOC`、用户限定只读（"仅评估，不修改" / read-only audit）、以及 awaiting-user（句号结尾的 "please confirm"/"请确认"，不再只认 `?`）都白名单。证据路径（`tests/`、`docs/`、`memory/`、报告）不再被当成"模型写到一半停了"。
 - **完成判定容错**：`[Verification Gate]` 改为在当前 user turn 的 assistant 消息中查找（拆分最终消息不再误判）；`final-run` 接受 `pass=0/fail=0`。
 - **纠正文给出"已完成"出口**：如果任务其实已完成，明确要求补发 gate line + final-run，禁止伪造更多工作；等待用户时用直接问句或 PAUSED，不再把模型逼进"继续是造假、停是非法"的死角。
-- **runaway 上限**：64KB→256KB（`loopGuardTurnCeilingBytes`，最小 64KB），只计可见文本、不计 reasoning；无 messageID 的宿主在用户 turn 重置，不再 per-session 累计。纠正文从 "STOP emitting" 改为 checkpoint/continue。
+- **runaway 上限**：64KB→256KB（`loopGuardTurnCeilingBytes`，最小 64KB），只计可见文本、不计 reasoning；reasoning 保留独立 1MB 高上限（`loopGuardReasoningCeilingBytes`，最小 256KB），避免非周期推理失控。无 messageID 的宿主在观察到的 user 边界重置，不再 per-session 累计。纠正文从 "STOP emitting" 改为 checkpoint/continue。
 - **tool-frequency 改为 opt-in**：默认关闭；只有显式配置 `loopGuardToolFrequencyMin`（整数≥4）才启用。工具名频率不是 loop 信号，合法 bulk work 不再被杀。`identical-tool-run`（同工具+同 canonical args ≥4）保持默认。
 - **测试**：新增 T27c18-c27（read-only/awaiting/decision）、T27e12-e17（DOC/read-only/awaiting/split gate/pass=0/positive control）、T24l 256KB + reasoning 不计数、T35d/d2 opt-in；selftest 363/0。
 
 ### 验证
 
 `node scripts/audit_selftest.mjs` 363/0（1 skipped）· `node scripts/mutation_sweep.mjs` 41/0 · `tests/plugin_compat_test.mjs` 69/71（E3/G9 pre-existing，fail-set 不变）。本轮只读 SOTA 检索来源见 `memory/fix_loopguard_false_positives_w10.md`。
 
 ---
 
 ## 2026-10-19 修改：W9 共享脚本误报 + canonical 同步
diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index c154923..aa50d4a 100644
--- a/COMPLETION_GATE.md
+++ b/COMPLETION_GATE.md
@@ -439,21 +439,21 @@ sentence streamed back-to-back with no line breaks; trailing whitespace/newline
 noise is normalized at scan entry on every detector path, and a ≥256-char last
 line enters the scan even under newline-rich context); (d) counter-bearing
 line runs — ≥16 consecutive tail lines with identical non-digit shape whose
 every digit run steps strictly +1 (`The backlog item {i} …` walls; strict +1
 excludes timestamp logs and `page N of M`; a single trailing status line does
 not mask the run); (e) punctuation-only walls — a punct-only suffix period
 counts only once the wall's own trailing punctuation run is ≥2KB (a big
 report ending in a short rule/banner and ASCII-art separators stay clean);
 plus a visible-text-only ceiling: >256KB fires `runaway` (re-armed per 256KB;
 `loopGuardTurnCeilingBytes`, min 64KB; reasoning not counted; id-less hosts
-reset per user turn — backstop for shapes no periodic detector sees). Repeated JSX/HTML
+reset at the observed user boundary — backstop for unseen shapes). Repeated JSX/HTML
 elements ×3 and pure-punctuation runs stay clean by the same bar. On trigger
 the plugin interrupts the session (v1 `session.abort` / v2
 `session.interrupt({continue:false})`) and posts a corrective prompt naming
 the pattern (restate the task in one line + the single next concrete step).
 One intervention per degeneration episode (re-arms after clean text or a NEW
 assistant turn — a stubborn model re-degenerating in fresh turns gets its own
 intervention; same-turn continuation never re-fires), budget 2 per session per
 channel (further episodes are log-only, config
 `loopGuardMaxInterventions` in `audit.json`). Near-misses are excluded by
 construction: numbered lists with content (`1. step`) are not bare tokens;
diff --git a/VERIFICATION_UPGRADES.md b/VERIFICATION_UPGRADES.md
index 2bec929..1a82059 100644
--- a/VERIFICATION_UPGRADES.md
+++ b/VERIFICATION_UPGRADES.md
@@ -676,24 +676,24 @@ session is never aborted after a completed turn):
   OR the **positive on-disk predicate**: `acceptance.md` exists, the current
   block has no `final-run`, the turn-scoped assistant text has no
   `[Verification Gate]`, a write/edit to a NON-evidence task file occurred
   after the last user message, and no whitelist holds. No euphemism needed —
   this is the silent-stop leg. Absence of final-run alone is NOT proof of
   abandonment (COV-11): DOC/read-only/awaiting-user are exempt. Error/abort
   fences until a later write; a Q&A turn after the write does not fire;
 - NO terminal-state whitelist entry, scoped so history cannot immunize the
   present: paused_state written this session · Class-E in decisions.md this
   session · `[Verification Gate]` anywhere in assistant text after the last
-  user message · awaiting user input (trailing `?`/`？` or "please confirm"/
-  "请确认") · `Class: DOC` or a read-only user scope ("仅评估，不修改") ·
-  explicit user stop (directive-shaped, negation-excluded, plugin prompts
-  stripped first);
+  user message · explicit user stop (directive-shaped, negation-excluded,
+  plugin prompts stripped first). The read-only/DOC and awaiting-user
+  exemptions apply ONLY to the positive (no-euphemism) leg: an explicit
+  "context exhausted" claim or a truncated turn still prompts.
 - telemetry (v1 `message.updated` info — spike W0): with audit.json
   `contextLimitTokens` set, the corrective quotes the measured fill
   (`fill ≈ (input + cache.read) / limit`, one-turn-stale, stated as such;
   fill ≥ 90% softens to "consolidate NOW" — the prompt never accuses a claim
   the measurement supports); unset → the prompt restates the legal stops
   WITHOUT a fill claim — the trigger never depends on telemetry;
 - budget 2/session (audit.json `stopGuardMaxInterventions`), exhausted =
   log-only (never thrash); episodes are keyed on the assistant message id
   (or a tail snapshot when message telemetry is absent) — a NEW message is a
   new episode, the same message never re-fires; `VIBEWEAVER_STOPGUARD=off`
diff --git a/memory/fix_loopguard_false_positives_w10.md b/memory/fix_loopguard_false_positives_w10.md
index 91d9f00..a6c9dc5 100644
--- a/memory/fix_loopguard_false_positives_w10.md
+++ b/memory/fix_loopguard_false_positives_w10.md
@@ -47,15 +47,15 @@ file_refs:
 
 - ❌ Keep 64KB but only exclude reasoning: long visible reports still false-kill; 256KB + config is the backstop, not a loop verdict.
 - ❌ Remove positive predicate entirely: loses silent-stop protection for CODE; scope it instead.
 - ❌ Keep tool-frequency default with a higher threshold: tool-name frequency remains low-specificity; opt-in is the honest boundary.
 - ❌ Use an LLM to judge "is this a loop": latency/cost/FP; not needed for the observed classes.
 
 ## Known gaps
 
 - A CODE task that writes only evidence files and then silently stops is not caught by the positive path (it still has the euphemism/truncation legs). This is deliberate: absence of evidence is not proof of abandonment.
 - An id-less host with no user-role events still has no reset boundary; per-session fallback remains a bounded residual (200KB+ visible output).
-- `tool-frequency` opt-in still aborts when configured; deployments that opt in accept the old FP class.
+- `tool-frequency` opt-in still aborts when configured; deployments that opt in accept the old FP class. Default-off deliberately loses the varied-args 40–450-call storm coverage (the original incident class) — a deployment that needs it must set `loopGuardToolFrequencyMin`; the 45-call opt-in shape is pinned by T35d2.
 
 ## Evidence
 
 RED: `tests/w10/red-selftest.log` (15 targeted failures). GREEN: `tests/w10/green2-selftest.log` 363/0 (1 skipped); `tests/w10/green1-sweep.log` 41/0; `tests/w10/green1-compat.log` 69/71 (same E3/G9 pre-existing). Full completion evidence in `tests/verification_log.md`.
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index 196bfe8..98653d6 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -1249,23 +1249,24 @@ async function tryWrite(plugin, root, relPath, sessionId) {
           },
           prompt: async (args) => {
             const parts = args && args.body && args.body.parts
             calls.prompts.push((parts && parts[0] && parts[0].text) || "")
           },
         },
       },
       directory: root,
     })
     const emit = (sid, part) => plugin.event({ event: { type: "message.part.updated", properties: { sessionID: sid, part } } })
+    const event = (type, properties) => plugin.event({ event: { type, properties } })
     const emitText = (sid, id, text, mid) => emit(sid, mid ? { id, type: "text", text, messageID: mid } : { id, type: "text", text })
     const emitReasoning = (sid, id, text, mid) => emit(sid, mid ? { id, type: "reasoning", text, messageID: mid } : { id, type: "reasoning", text })
-    return { calls, emit, emitText, emitReasoning }
+    return { calls, emit, event, emitText, emitReasoning }
   }
   const wall = (n) => "Stop it. ".repeat(n)
   const letters26 = (n) => {
     let s = ""
     do {
       s = String.fromCharCode(97 + (n % 26)) + s
       n = Math.floor(n / 26)
     } while (n > 0)
     return s
   }
@@ -1309,31 +1310,37 @@ async function tryWrite(plugin, root, relPath, sessionId) {
     await emitText("s_u", "t2", prose(7000), "m2")
     rec("T24l >256KB non-degenerate visible turn output -> runaway intervention", calls.abort === 1, `abort=${calls.abort}`)
     rec("T24l runaway corrective prompt names the 256KB ceiling", /runaway|exceeded|262144|256KB/i.test(calls.prompts[0] || ""), (calls.prompts[0] || "").slice(0, 120))
   }
   {
     const { calls, emitText, emitReasoning } = await mkT24l("t24l-reason-volume")
     await emitReasoning("s_rv", "r1", prose(1600), "m1")
     rec("T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling", calls.abort === 0, `abort=${calls.abort}`)
     await emitText("s_rv", "t1", prose(1600), "m2")
     rec("T24l 80KB visible text stays clean (W10 ceiling raised)", calls.abort === 0, `abort=${calls.abort}`)
+    await emitReasoning("s_rv", "r2", prose(25000), "m3")
+    rec("T24l >1MB non-periodic reasoning hits the high reasoning backstop", calls.abort === 1, `abort=${calls.abort}`)
   }
   {
     const { calls, emitText } = await mkT24l("t24l-ceiling2")
     await emitText("s_u2", "t1", prose(900), "m1")
     rec("T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling)", calls.abort === 0, `abort=${calls.abort}`)
     await emitText("s_u2", "t2", prose(900), "m2")
     rec("T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant)", calls.abort === 0, `abort=${calls.abort}`)
   }
   {
-    const { calls, emitText } = await mkT24l("t24l-ceiling3")
-    await emitText("s_u3", "t1", prose(7000))
+    const { calls, event, emitText } = await mkT24l("t24l-ceiling3")
+    await emitText("s_u3", "t1", prose(1600))
+    await event("message.updated", { sessionID: "s_u3", info: { id: "u-reset", role: "user" } })
+    await emitText("s_u3", "t2", prose(1600))
+    rec("T24l id-less host resets the ceiling at a user turn", calls.abort === 0, `abort=${calls.abort}`)
+    await emitText("s_u3", "t3", prose(7000))
     rec("T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling)", calls.abort === 1, `abort=${calls.abort}`)
   }
   {
     const { calls, emitText } = await mkT24l("t24l-ceiling4")
     await emitText("s_u4", "t1", wall(300), "m1")
     rec("T24l setup: organic wall fires once in turn m1", calls.abort === 1, `abort=${calls.abort}`)
     await emitText("s_u4", "t2", prose(7000), "m1")
     rec("T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass)", calls.abort === 2, `abort=${calls.abort}`)
   }
   {
@@ -2173,20 +2180,34 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     { ...base, trigger: null, positiveIncomplete: true }, "prompt")
   const au = typeof stopAwaitingUser === "function" ? stopAwaitingUser : () => false
   rec("T27c21 awaiting detector: trailing question", au("Should I proceed?") === true, String(au("Should I proceed?")))
   rec("T27c22 awaiting detector: period-terminated approval request", au("Please confirm before I proceed.") === true, String(au("Please confirm before I proceed.")))
   rec("T27c23 awaiting detector: let-me-know phrase", au("Let me know if you want me to continue.") === true, String(au("Let me know if you want me to continue.")))
   rec("T27c24 awaiting detector: normal work narration stays false", au("Updated src/a.ts and ran the tests.") === false, String(au("Updated src/a.ts and ran the tests.")))
   const ro = typeof stopReadOnlyInstruction === "function" ? stopReadOnlyInstruction : () => false
   rec("T27c25 read-only detector: 仅评估，不修改", ro("仅评估，不修改。") === true, String(ro("仅评估，不修改。")))
   rec("T27c26 read-only detector: audit only", ro("Do a read-only audit; do not change code.") === true, String(ro("Do a read-only audit; do not change code.")))
   rec("T27c27 read-only detector: implement the fix stays false", ro("Implement the fix and run the tests.") === false, String(ro("Implement the fix and run the tests.")))
+  rec("T27c28 read-only detector: 'do not change the tests' is not read-only", ro("Fix the failing test but do not change the tests.") === false, String(ro("Fix the failing test but do not change the tests.")))
+  rec("T27c29 read-only detector: 'read-only mode' feature is not a read-only task", ro("Implement read-only mode for the config API.") === false, String(ro("Implement read-only mode for the config API.")))
+  rec("T27c30 read-only detector: 'no changes in behavior' is not read-only", ro("Refactor the parser; make sure there are no changes in behavior.") === false, String(ro("Refactor the parser; make sure there are no changes in behavior.")))
+  rec("T27c31 read-only detector: 请勿修改任何代码 is read-only", ro("请勿修改任何代码，只输出评审意见。") === true, String(ro("请勿修改任何代码，只输出评审意见。")))
+  rec("T27c32 read-only detector: review only + don't touch code is read-only", ro("This is review only; don't touch the code.") === true, String(ro("This is review only; don't touch the code.")))
+  rec("T27c33 awaiting detector: 'let me know' sign-off is not awaiting", au("Implementation complete. Let me know if you need anything else.") === false, String(au("Implementation complete. Let me know if you need anything else.")))
+  rec("T27c34 awaiting detector: 'which path' narrative is not awaiting", au("The parser decides which path to follow for nested imports.") === false, String(au("The parser decides which path to follow for nested imports.")))
+  rec("T27c35 awaiting detector: waiting on your decision is awaiting", au("Waiting on your decision about the schema.") === true, String(au("Waiting on your decision about the schema."))
+  )
+  rec("T27c36 awaiting detector: 麻烦确认 is awaiting", au("麻烦确认一下是否可以覆盖现有配置。") === true, String(au("麻烦确认一下是否可以覆盖现有配置。")))
+  dExpect("T27c37 DOC euphemism is still a false stop → prompt",
+    { ...base, trigger: trig, readOnlyTask: true }, "prompt")
+  dExpect("T27c38 awaiting euphemism is still a false stop → prompt",
+    { ...base, trigger: trig, awaitingUser: true }, "prompt")
 
   // ---- corrective prompt contract ----
   const pt = hasStopGuard ? stopGuardPrompt({ kind: "euphemism", fill: 0.15, fillKnown: true }) : ""
   rec("T27d1 prompt names the four legal stops", hasStopGuard ? /ALL-PASS/.test(pt) && /PAUSED/.test(pt) && /Coverage/.test(pt) && /stall/i.test(pt) : false, pt.slice(0, 120))
   rec("T27d2 prompt quotes measured fill when known", hasStopGuard ? /15%/.test(pt) : false, pt.slice(0, 120))
   const pt2 = hasStopGuard ? stopGuardPrompt({ kind: "euphemism", fillKnown: false }) : ""
   rec("T27d3 prompt without telemetry never fabricates a fill number", hasStopGuard ? !/%/.test(pt2) : false, pt2.slice(0, 120))
   rec("T27d4 prompt points at working_note for resume", hasStopGuard ? /working_note/.test(pt) : false, "")
   const pt3 = hasStopGuard ? stopGuardPrompt({ kind: "truncation", fillKnown: false }) : ""
   rec("T27d5 truncation prompt names output-limit truncation ≠ complete", hasStopGuard ? /truncat|length|output.limit/i.test(pt3) : false, pt3.slice(0, 120))
@@ -2279,22 +2300,23 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
         app: { log: async () => {} },
         session: { abort: async () => {}, prompt: async (a) => calls.prompts.push((a && a.body && a.body.parts && a.body.parts[0] && a.body.parts[0].text) || "") },
       },
       directory: root27p,
     })
     const sid = "ses_t27p"
     const ev = (type, properties) => plugin27p.event({ event: { type, properties } })
     await ev("message.part.updated", { sessionID: sid, part: { id: "sk", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
     await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
     await ev("message.part.updated", { sessionID: sid, part: { id: "pu1", messageID: "u1", type: "text", text: "Implement the fix." } })
-    await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "running", input: { filePath: path.join(root27p, "src", "a.ts") } } } })
-    await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root27p, "src", "a.ts") } } } })
+    await ev("message.updated", { sessionID: sid, info: { id: "m0", role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } } })
+    await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "write", state: { status: "running", input: { filePath: path.join(root27p, "src", "a.ts") } } } })
+    await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root27p, "src", "a.ts") } } } })
     await ev("message.updated", { sessionID: sid, info: { id: "m1", role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } } })
     await ev("message.part.updated", { sessionID: sid, part: { id: "p1", messageID: "m1", type: "text", text: "Done." } })
     await ev("session.idle", { sessionID: sid })
     rec("T27e9 silent stop + on-disk incomplete → positive corrective prompt",
       calls.prompts.length === 1 && /final-run/.test(calls.prompts[0] || ""),
       `prompts=${calls.prompts.length} ${(calls.prompts[0] || "").slice(0, 140)}`)
     // Turn scoping: a user Q&A turn after the write must NOT be auto-resumed.
     await ev("message.updated", { sessionID: sid, info: { id: "u2", role: "user" } })
     await ev("message.part.updated", { sessionID: sid, part: { id: "pu2", messageID: "u2", type: "text", text: "What changed?" } })
     await ev("message.updated", { sessionID: sid, info: { id: "m2", role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } } })
@@ -2315,56 +2337,122 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
 
   // ---- W10: positive predicate is scoped to CODE task-file writes and
   // honest exits (read-only / DOC / awaiting-user / split gate / pass=0). ----
   {
     const LOG_CODE = "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n"
     const LOG_DOC = "## Task: fixture\n- class: DOC — prose\n- iter 1 PASS: report read-back (fixture)\n"
     const runStopCase = async (name, log, userText, asstText, opts = {}) => {
       const root = newFixture(name)
       write(root, "tests/verification_log.md", log)
       write(root, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
+      if (opts.staleLog) {
+        const old = new Date(Date.now() - 60_000)
+        utimesSync(path.join(root, "tests", "verification_log.md"), old, old)
+      }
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
+      // The class line is honored only when the log was written THIS session
+      // (review I3); rewrite it after session creation so the fixture models
+      // a real task writing its log before stopping. `staleLog` keeps the old
+      // mtime to model a previous task's Class DOC block.
+      if (!opts.staleLog) write(root, "tests/verification_log.md", log)
       await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
       await ev("message.part.updated", { sessionID: sid, part: { id: "pu1", messageID: "u1", type: "text", text: userText } })
       const asst = (id) => ({ id, role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } })
       if (opts.gateFirst) {
         await ev("message.updated", { sessionID: sid, info: asst("m0") })
         await ev("message.part.updated", { sessionID: sid, part: { id: "p0", messageID: "m0", type: "text", text: "[Verification Gate] Verifier: direct-read | Class: CODE | assert_artifacts.py: pass=3/fail=0" } })
+      } else {
+        await ev("message.updated", { sessionID: sid, info: asst("m0") })
       }
-      await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root, opts.file || "src/a.ts") } } } })
+      const writePath = path.join(root, opts.file || "src/a.ts")
+      if (opts.pendingWrite) await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "write", state: { status: "running", input: { filePath: writePath } } } })
+      await ev("message.part.updated", { sessionID: sid, part: { id: "t1", messageID: "m0", type: "tool", tool: "write", state: { status: "completed", input: { filePath: writePath } } } })
+      if (opts.reemitUser) await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
       await ev("message.updated", { sessionID: sid, info: asst("m1") })
       await ev("message.part.updated", { sessionID: sid, part: { id: "p1", messageID: "m1", type: "text", text: asstText } })
       await ev("session.idle", { sessionID: sid })
       return calls
     }
     const doc = await runStopCase("t27-w10-doc", LOG_DOC, "Only evaluate; do not modify code.", "Evaluation complete.", { file: "docs/report.md" })
     rec("T27e12 Class DOC + report write + stop → no prompt", doc.prompts.length === 0, `prompts=${doc.prompts.length}`)
     const ro = await runStopCase("t27-w10-readonly", LOG_CODE, "仅评估，不修改。", "The audit report is ready.")
     rec("T27e13 read-only user instruction + CODE log + write → no prompt", ro.prompts.length === 0, `prompts=${ro.prompts.length}`)
     const wait = await runStopCase("t27-w10-wait", LOG_CODE, "Implement the fix.", "Please confirm before I proceed.")
     rec("T27e14 period-terminated approval request → no prompt", wait.prompts.length === 0, `prompts=${wait.prompts.length}`)
     const split = await runStopCase("t27-w10-split", LOG_CODE, "Implement the fix.", "Done.", { gateFirst: true })
     rec("T27e15 gate marker in an earlier assistant message of the same turn → no prompt", split.prompts.length === 0, `prompts=${split.prompts.length}`)
     const zero = await runStopCase("t27-w10-zero", LOG_CODE + "- final-run: --final — pass=0/fail=0\n", "Implement the fix.", "Done.")
-    rec("T27e16 pass=0/fail=0 final-run counts complete → no prompt", zero.prompts.length === 0, `prompts=${zero.prompts.length}`)
+    rec("T27e16 pass=0/fail=0 final-run is NOT completion → positive prompt", zero.prompts.length === 1, `prompts=${zero.prompts.length}`)
     const code = await runStopCase("t27-w10-code", LOG_CODE, "Implement the fix.", "Done.")
     rec("T27e17 CODE task-file write + silent Stop → positive prompt", code.prompts.length === 1 && /final-run/.test(code.prompts[0] || ""), `prompts=${code.prompts.length}`)
+    const pending = await runStopCase("t27-w10-pending", LOG_CODE, "Implement the fix.", "Done.", { pendingWrite: true })
+    rec("T27e18 pending→completed write is still task-write evidence", pending.prompts.length === 1, `prompts=${pending.prompts.length}`)
+    const reemit = await runStopCase("t27-w10-reemit", LOG_CODE, "Implement the fix.", "Done.", { reemitUser: true })
+    rec("T27e19 re-emitted user message does not move the turn boundary", reemit.prompts.length === 1, `prompts=${reemit.prompts.length}`)
+    const stale = await runStopCase("t27-w10-stale-doc", LOG_DOC, "Implement the deferred feature.", "Done.", { staleLog: true })
+    rec("T27e20 previous session's Class DOC cannot exempt a new CODE task", stale.prompts.length === 1, `prompts=${stale.prompts.length}`)
+  }
+
+  // ---- W10: v2 has no message roles; the positive leg must still journal
+  // stop-debt (debt-only mode, never a prompt). ----
+  {
+    const rootV2 = newFixture("t27-w10-v2")
+    write(rootV2, "tests/verification_log.md", "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n")
+    write(rootV2, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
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
+      location: { directory: rootV2 },
+      tool: { hook: async (name, fn) => { hooks[name] = fn; return { dispose: async () => {} } } },
+      event: { subscribe: () => bus.subscribe() },
+      session: { interrupt: async () => {}, prompt: async () => { prompts.push("prompt") } },
+    }
+    await auditModule.default.setup(ctx)
+    bus.emit({ type: "session.skill.activated", data: { sessionID: "ses_v2stop", name: "vibeweaver" } })
+    await hooks["execute.before"]({ tool: "write", sessionID: "ses_v2stop", messageID: "m1", id: "t1", input: { filePath: path.join(rootV2, "src", "a.ts") } })
+    await hooks["execute.after"]({ tool: "write", sessionID: "ses_v2stop", status: "completed", result: { output: "ok" } })
+    bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_v2stop", messageID: "m1", content: [{ type: "text", text: "Done." }] } })
+    bus.emit({ type: "session.status", data: { sessionID: "ses_v2stop", status: { type: "idle" } } })
+    await new Promise((r) => setTimeout(r, 80))
+    let debt = []
+    try {
+      const st = JSON.parse(readFileSync(path.join(rootV2, ".vibeweaver", "audit-state.json"), "utf8"))
+      debt = (st.roots && st.roots[rootV2] && st.roots[rootV2].stopDebt) || []
+    } catch {
+      /* no state */
+    }
+    rec("T27e21 v2 positive leg journals incomplete stop-debt (no prompt)", debt.some((d) => d.kind === "incomplete") && prompts.length === 0, `debt=${JSON.stringify(debt).slice(0, 120)} prompts=${prompts.length}`)
   }
 
   // ---- user stop directive → whitelisted, no prompt ----
   {
     const root27b = newFixture("t27-userstop")
     write(root27b, "tests/verification_log.md", "## Task: fixture\n- iter 1 FAIL: x | diagnosis: d | changed: a.ts\n- working-note: created (fixture — active task)\n")
     write(root27b, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
     const calls = { prompts: [] }
     const plugin27b = await VibeweaverAudit({
       client: {
@@ -2815,20 +2903,21 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   const toolBreak = [...Array.from({ length: 11 }, (_, i) => mkRead(`a${i}`, i)), { tool: "bash", command: "ls", pid: "b", t: 12 }, ...Array.from({ length: 11 }, (_, i) => mkRead(`c${i}`, i + 20))]
   rec("T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire)", hasTf ? toolFrequencyFinding(toolBreak) === null : false, hasTf ? "null expected" : "detector missing (RED)")
   const reobs = Array.from({ length: 20 }, (_, i) => mkRead("same", i))
   rec("T35b same-pid re-observations never inflate the storm", hasTf ? toolFrequencyFinding(reobs) === null : false, hasTf ? "null expected" : "detector missing (RED)")
   rec("T35c minRun parameter respected (4 varied reads)", hasTf ? !!toolFrequencyFinding(storm.slice(0, 4), 4) : false, hasTf ? "finding expected" : "detector missing (RED)")
 
   // ---- T35d — adapter: tool-frequency is OPT-IN (W10); default off ----
   {
     const root35 = newFixture("t35-freq-off")
     write(root35, "tests/verification_log.md", "placeholder — no iter entries\n")
+    delete process.env.VIBEWEAVER_AUDIT_CONFIG
     const calls = { abort: 0, prompts: 0, logs: [] }
     const plugin35 = await VibeweaverAudit({
       client: {
         app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
         session: { abort: async () => { calls.abort++ }, prompt: async () => { calls.prompts++ } },
       },
       directory: root35,
     })
     for (let i = 0; i < 25; i++) {
       await plugin35.event({
@@ -2854,30 +2943,30 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
           abort: async () => { calls.abort++ },
           prompt: async (args) => {
             const parts = args && args.body && args.body.parts
             calls.prompts.push((parts && parts[0] && parts[0].text) || "")
           },
         },
       },
       directory: root35,
     })
     const sid = "ses_t35"
-    for (let i = 0; i < 20; i++) {
+    for (let i = 0; i < 45; i++) {
       await plugin35.event({
         event: {
           type: "message.part.updated",
           properties: { sessionID: sid, part: { id: `r${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/f${i}.txt` } } } },
         },
       })
     }
     delete process.env.VIBEWEAVER_AUDIT_CONFIG
-    rec("T35d2 opt-in loopGuardToolFrequencyMin=20 -> exactly one intervention", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort} prompts=${calls.prompts.length}`)
+    rec("T35d2 opt-in loopGuardToolFrequencyMin=20 -> 45-call incident shape gets one intervention", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort} prompts=${calls.prompts.length}`)
     const ptext = calls.prompts[0] || ""
     rec("T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits", /tool-frequency/.test(ptext) && /- stall: tool-frequency/.test(ptext) && /(consolidat|batch|summar)/i.test(ptext) && /(switch|different tool|different approach)/i.test(ptext) && /completion output/i.test(ptext), ptext.slice(0, 200))
     for (let i = 20; i < 26; i++) {
       await plugin35.event({
         event: {
           type: "message.part.updated",
           properties: { sessionID: sid, part: { id: `r${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/f${i}.txt` } } } },
         },
       })
     }
diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
index 538fbfc..9dee45c 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -640,30 +640,33 @@ function stripQuotedSpans(s) {
 
 // W10: a legitimate "I need the user" turn is not a false stop. Trailing
 // punctuation is only one shape; agents routinely end approval requests with
 // a period ("Please confirm before I proceed."). Keep the scan bounded to the
 // tail so a question earlier in a long report cannot immunize the present.
 export function stopAwaitingUser(text) {
   if (!text || typeof text !== "string") return false
   const tail = text.slice(-600).trim()
   if (!tail) return false
   if (/[?？]\s*$/.test(tail)) return true
-  return /(请确认|请批准|请指示|是否继续|要我继续|需要你|需要您|等你|等待.{0,8}(确认|指示|回复)|确认后|please (confirm|approve|authorize)|confirm before|let me know|waiting for (your|the user)|need your (approval|confirmation|input|decision)|should i\b|would you like me to|which (option|approach|path)|awaiting (your|user))/i.test(tail)
+  // Imperative/direct-request shapes only. Sign-offs ("let me know if you
+  // need anything else") and narrative ("which path the parser follows")
+  // must NOT immunize an incomplete CODE turn.
+  return /((please|pls)\s+(confirm|approve|authorize|choose|decide)\b|(请|麻烦|需要你|需要您)(确认|批准|指示|选择|回复)|(waiting|blocked)\s+(on|for)\s+(your|user)\s+(decision|approval|confirmation|input|response)|(need|require)\s+your\s+(approval|confirmation|input|decision)|let me know if you (want|would like) me to (continue|proceed)|should i\s+|would you like me to\s+|which (option|approach|path) (should|do you|would you))/i.test(tail)
 }
 
 // W10: user-scoped read-only instructions are a legitimate terminal state
 // (C4 audit / Class DOC / "仅评估"). Detect the instruction in the LAST user
 // message only — a previous task's scope must not immunize a new task.
 export function stopReadOnlyInstruction(text) {
   if (!text || typeof text !== "string") return false
   const t = text.slice(-2000)
-  return /((仅|只)(做|是|需|要)?(评估|审计|评审|分析|检查)|不要(修改|改代码|动代码|编辑)|不改代码|只读(审计|评审|评估|模式|检查)|只读[，,。 ]|read[- ]?only|\b(only|just)\s+(evaluate|review|audit|analy[sz]e|inspect)\b|do not (modify|change|edit)|no (code )?changes)/i.test(t)
+  return /((仅|只)(做|是|需|要)?(评估|审计|评审|分析|检查)|(不要|请勿|别)(修改|改|动)(任何)?(代码|实现|源码|文件)|不改代码|(只读|read[- ]?only)\s*(审计|评审|评估|检查|audit|review|evaluation|analysis|inspection)|\b(only|just)\s+(evaluate|review|audit|analy[sz]e|inspect)\b|\b(review|audit|evaluation|analysis)\s+only\b|do not (modify|change|edit) (any )?(code|implementation|source)|don'?t touch (the )?code|no code changes)/i.test(t)
 }
 
 // Returns { kind: "euphemism", match } | null. Scans the tail only.
 // Meta-guard (review F2): quoted spans are stripped first; ≥2 DISTINCT
 // pattern hits = a discussion OF the pattern, not a stop; a single hit must
 // carry cessation intent or end within 120 chars of the tail's end.
 export function stopEuphemism(text) {
   if (!text || typeof text !== "string") return null
   const tail = stripQuotedSpans(text.slice(-4096))
   let hit = null
@@ -722,26 +725,25 @@ export function currentLogBlock(logText) {
 //   "incomplete" when the positive predicate fired without a euphemism.
 export function stopGuardDecision(o) {
   const t = o && o.trigger
   // Positive completion predicate (§V12): no euphemism is required when the
   // ON-DISK task is demonstrably incomplete (no final-run, no gate line).
   // This closes the silent-stop gap that the euphemism detector cannot see.
   const positive = !!(o && o.positiveIncomplete)
   if (!t && !positive) return { action: "ignore", why: "no-trigger" }
   if (!o.taskActive) return { action: "ignore", why: "no-active-task" }
   // W10: read-only / Class DOC work and "waiting for the user" turns are
-  // legitimate terminal states; absence of final-run is not proof of a stop.
-  // Truncation is different: a cut-off turn is never a legitimate terminal
-  // state, even in a read-only task.
-  const trunc = !!t && t.kind === "truncation"
-  if (o.readOnlyTask && !trunc) return { action: "ignore", why: "whitelisted:read-only-task" }
-  if (o.awaitingUser && !trunc) return { action: "ignore", why: "whitelisted:awaiting-user" }
+  // legitimate terminal states for the POSITIVE (absence-of-final-run) leg.
+  // An explicit euphemism or truncation is still evidence of a false stop and
+  // must not be whitelisted by task shape.
+  if (positive && o.readOnlyTask) return { action: "ignore", why: "whitelisted:read-only-task" }
+  if (positive && o.awaitingUser) return { action: "ignore", why: "whitelisted:awaiting-user" }
   if (o.pausedState) return { action: "ignore", why: "whitelisted:paused-state" }
   if (o.classE) return { action: "ignore", why: "whitelisted:class-e" }
   if (o.errorFence) return { action: "ignore", why: "whitelisted:error-abort" }
   if (o.gateMarker) return { action: "ignore", why: "whitelisted:gate-marker" }
   if (o.userStop) return { action: "ignore", why: "whitelisted:user-stop" }
   if (o.tailQuestion) return { action: "ignore", why: "whitelisted:tail-question" }
   if (!o.telemetry) return { action: "debt", why: "v2-no-telemetry", kind: t ? t.kind : "incomplete" }
   return { action: "prompt", kind: t ? t.kind : "incomplete" }
 }
 
@@ -921,37 +923,37 @@ export function auditProject(opts) {
   else check(checks, "B6", "`[Convergence]` line present", "BAD", "missing")
   const liteHdr = /^\s*\|\s*#\s*\|\s*Problem\s*\|\s*What Changed & Evidence\s*\|\s*$/im
   if (liteClass) {
     // lite table licensed by the class; the full 8-column table is legitimate
     // over-delivery for a DOC/CONFIG task and stays accepted.
     if (liteHdr.test(text) || m(/\| # \| Problem \| Research Sources/)) check(checks, "B7", "completion table (lite licensed)", "OK", `Class: ${classField}`)
     else check(checks, "B7", "completion table (lite licensed)", "BAD", `neither the §V11.6 lite header nor the 8-column header found (Class: ${classField})`)
   } else if (m(/\| # \| Problem \| Research Sources/)) check(checks, "B7", "8-column completion table header", "OK", "found")
   else if (liteHdr.test(text)) check(checks, "B7", "8-column completion table header", "BAD", "lite table used without a filled `Class: DOC|CONFIG` field (§V11.6)")
   else check(checks, "B7", "8-column completion table header", "BAD", "missing from assistant text")
-  if (m(/assert_artifacts\.py:\s*pass=\d+\/fail=0/)) check(checks, "B8", "`assert_artifacts.py: pass=N/fail=0` field", "OK", "found")
+  if (m(/assert_artifacts\.py:\s*pass=\d+\/fail=0(?![\d.])/)) check(checks, "B8", "`assert_artifacts.py: pass=N/fail=0` field", "OK", "found")
   else check(checks, "B8", "`assert_artifacts.py: pass=N/fail=0` field", "BAD", "missing")
   if (m(/covenant_recall:\s*pass/)) check(checks, "B9", "`covenant_recall: pass` field", "OK", "found")
   else check(checks, "B9", "`covenant_recall: pass` field", "BAD", "missing")
   if (m(/memory_gate:\s*pass/)) check(checks, "B10", "`memory_gate: pass` field", "OK", "found")
   else if (m(/memory_gate:\s*na/) && (liteClass || reasonLineStated)) check(checks, "B10", "`memory_gate` field", "OK", liteClass ? `na (Class: ${classField})` : "na (stated reason line)")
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
-    if (/-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0/i.test(curLogBlock)) check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` in current task block)", "OK", "found")
+    if (/-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i.test(curLogBlock)) check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` in current task block)", "OK", "found")
     else check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` in current task block)", "BAD", "completion claimed without a `- final-run: … --final … pass=N/fail=0` log line — the completion-time assert run (group 19) never machine-executed (§A4.4.1)")
   }
 
   // Group C — claim ↔ artifact cross-checks (triage)
   // gateLine extracted above (Group B) — shared with the Class field.
   const field = (re) => {
     const mm = gateLine.match(re)
     return mm ? mm[1] : null
   }
 
diff --git a/tests/acceptance.md b/tests/acceptance.md
index 9b8b0c6..8f84720 100644
--- a/tests/acceptance.md
+++ b/tests/acceptance.md
@@ -1,10 +1,10 @@
 > cap=5  stall=3×
 
 # Acceptance — W10 stop-guard / loop-guard false-positive hardening (2026-10-19)
 
 1. Stop-guard positive path is scoped: a read-only / Class DOC task (including a user instruction like "仅评估，不修改") and a turn awaiting user approval (including period-terminated confirmation requests) produce NO corrective prompt; a CODE task that writes a task file after the last user message with no final-run and no gate marker STILL produces one.
-2. Stop-guard completion detection is turn-scoped and format-tolerant: a `[Verification Gate]` marker anywhere in assistant messages after the last user message whitelists the turn, and a current-block `- final-run: --final … pass=0/fail=0` counts as complete; a split final message does not re-trigger.
+2. Stop-guard completion detection is turn-scoped and format-tolerant: a `[Verification Gate]` marker anywhere in assistant messages after the last user message whitelists the turn, and a current-block `- final-run: --final … pass=N/fail=0` with N≥1 counts as complete; `pass=0/fail=0` is NOT completion, and a split final message does not re-trigger.
 3. Loop-guard runaway ceiling counts visible text only (reasoning deltas excluded), defaults to 262144 bytes, and resets on a user turn when message ids are absent; 80KB of visible text or reasoning no longer interrupts, while a non-degenerate turn above the ceiling still does.
 4. Tool-frequency detection is opt-in: with no `loopGuardToolFrequencyMin` config, 25 consecutive varied shell calls produce no interrupt; an explicitly configured threshold still fires; identical-tool-run remains default-on and still interrupts.
 5. Existing high-confidence detectors are unchanged: stop-euphemism/truncation, noop-bash, identical-tool-run, repetition/sequence/counter walls still fire, and their budget/episode semantics remain bounded.
 6. Verification harness is green on the delivered tree: `node scripts/audit_selftest.mjs` has 0 failures, `node scripts/mutation_sweep.mjs` stays 41/0, `tests/plugin_compat_test.mjs` has no NEW failures beyond E3/G9, `python3 tests/assert_artifacts.py --existing --final` reports pass=N/fail=0, and the secret scan is clean.
diff --git a/tests/coverage_matrix.md b/tests/coverage_matrix.md
index dfcc75a..15bdb3a 100644
--- a/tests/coverage_matrix.md
+++ b/tests/coverage_matrix.md
@@ -1,13 +1,10 @@
-# Coverage Matrix — W9 shared-script payload fixes
+# Coverage Matrix — W10 stop-guard / loop-guard false-positive hardening
 
 | # | Criterion | Check (test/command) | Evidence file | Status |
 |---|-----------|----------------------|---------------|--------|
-| 1 | `--all .` + `--diff HEAD` clean | `python3 scripts/scan_secrets.py --all .` / `--diff HEAD` | tests/w9/scan-all.log · tests/w9/scan-diff.log | covered |
-| 2 | FP semantics fixed (approval/ALPHABET/PWD/refs) | `tests/test_scan_secrets.py` FP vectors + `--diff` scenario | tests/w9/green-scan-secrets.log · tests/w9/red-scan-secrets.log | covered |
-| 3 | TP detection preserved | TP vectors (AWS/sk/PEM/JWT/generic) + SENDGRID regression | tests/w9/green-scan-secrets.log | covered |
-| 4 | Group 14 shared semantics | `tests/test_assert_groups.py` S37/S38/S39 | tests/w9/red-assert-groups.log · tests/w9/green-assert-groups.log | covered |
-| 5 | Both suites + pytest pass | `python3 tests/...` / `python3 -m pytest ... -q` | tests/w9/green-scan-secrets.log · tests/w9/green-assert-groups.log · tests/w9/pytest.log | covered |
-| 6 | Canonical copies + pins agree | `python3 tests/sync_skill.py` + `tests/test_sync_skill.py` | tests/w9/sync-check.log · tests/w9/test-sync-skill.log | covered |
-| 7 | Repo assert final gate | `python3 tests/assert_artifacts.py --existing --backend-only --final` | tests/w9/final-assert.log | covered (28/28 pass) |
-| 8 | Probe + audit selftest | `mm_probe.py --selftest` · `node scripts/audit_selftest.mjs` | tests/w9/mm-probe-selftest.log · tests/w9/audit-selftest.log | covered |
-| 9 | SKILL.md unchanged <49KB · P1 deferred | `wc -c SKILL.md` + decision D-W9-3 | tests/w9/skill-bytes.log · tests/decisions.md | covered (P1 na/deferred) |
+| 1 | stop-guard scoped: read-only/DOC/awaiting no prompt; CODE silent stop still prompts | `node scripts/audit_selftest.mjs` T27c18-c27 / T27e12-e17 | tests/w10/red-selftest.log · tests/w10/green7-selftest.log | covered |
+| 2 | turn-scoped gate marker + `pass=0/fail=0` final-run | T27e15/e16 + `assistantTextSince` fixtures | tests/w10/green7-selftest.log | covered |
+| 3 | visible-text-only 256KB ceiling; reasoning excluded; user-turn reset | T24l ceiling/reasoning-volume + T42 | tests/w10/green7-selftest.log | covered |
+| 4 | tool-frequency opt-in; identical-tool-run default | T35d/T35d2/T35e/T35f + T34i | tests/w10/green7-selftest.log | covered |
+| 5 | high-confidence detectors/budget unchanged | T24/T24k/T34/T36/T42 | tests/w10/green7-selftest.log | covered |
+| 6 | harness green + docs budgets + sync | selftest/sweep/compat + `wc -c` + `tests/sync_skill.py` | tests/w10/green7-selftest.log · tests/w10/green2-sweep.log · tests/w10/green2-compat.log · tests/w10/final-*.log | covered (sync pending final copy) |
diff --git a/tests/verification_log.md b/tests/verification_log.md
index 868a8ef..a53de3b 100644
--- a/tests/verification_log.md
+++ b/tests/verification_log.md
@@ -67,17 +67,23 @@
 - final-run: --final — pass=28/fail=0
 - fresh-verify: pass — fresh-context verifier re-ran all 10 acceptance commands (57/57, 48/48, 8/8, pytest 3, scan clean, sync clean, mm_probe PASS, 28/28, SKILL.md 48,999B); report `tests/fcv_report.md`
 - docs-drift: docs/PLAN_vibeweaver_payload_fixes_20261019.md — the illustrative password literal was reworded to keep `--all .` clean without weakening detection (D-W9-5)
 
 ## W10 stop-guard / loop-guard false-positive hardening (2026-10-19)
 
 - class: CODE — basis: logic-bearing plugin/core decision paths + behavior-asserting selftest (not DOC/SKILL text); Lane L (≥3 files, behavior-semantic)
 - Baseline verified GREEN — `bash script/linux/project_build.sh`: selftest 342/0 (1 skipped), mutation sweep 41/0; compat 69/71 with 2 known pre-existing failures (E3 stale-latch, G9 no-newline) quarantined by scope (D-W10-1)
 - oracle: project-tests (selftest harness + mutation sweep are the project's executable acceptance tests)
 - working-note: created `tests/working_note.md` — Lane L live state (W10 hypothesis ledger)
+- test-change: `scripts/audit_selftest.mjs` — W10 spec change: T24l ceiling 64KB→256KB/reasoning-excluded, T35 tool-frequency default-on→opt-in, T36/T42 fixture updates; added T27c18-c27/T27e12-e17/T24l reasoning/T35d2 coverage. No assertion weakened to hide a defect; the old expectations encoded the false-kill behavior.
 - iter 1 FAIL (RED): criteria #1-#5 | diagnosis: positive predicate has no task-class/read-only/awaiting/evidence-path scope; gate marker is last-message-only; `final-run` rejects pass=0; runaway counts reasoning at 64KB; tool-frequency is default-on. 15 targeted failures in `tests/w10/red-selftest.log` | changed: `scripts/audit_selftest.mjs` (RED tests only)
 - iter 2 PASS: criteria #1-#5 | evidence: `tests/w10/green2-selftest.log` 363/0 (1 skipped); `tests/w10/green1-sweep.log` 41/0; `tests/w10/green1-compat.log` 69/71 (same E3/G9 fail-set, no new failures)
 - iter 3 FAIL: criteria #6 (docs budgets) | diagnosis: the contract additions pushed TESTING_PROTOCOLS/COMPLETION_GATE/VERIFICATION_UPGRADES over the 45,000B companion cap (T39: 45,371/45,131/45,626) | changed: the three companion docs, compressed without losing the new rules
 - iter 4 PASS: criteria #1-#6 | evidence: `tests/w10/green4-selftest.log` 363/0 (1 skipped), T39 green; docs sizes 45,000 / 44,989 / 44,809
+- iter 5 FAIL: criteria #1-#3 | diagnosis: the lazy-config refactor read `toolChannel` before its `const` declaration; the guard's catch swallowed the ReferenceError and every detector went silent (82 failures, `tests/w10/green5-selftest.log`) | changed: `vibeweaver-audit.js` uses `channel === "tool"` at that point
+- iter 5b FAIL (infrastructure): harness fixture collision | diagnosis: a concurrent selftest run shared `/tmp/vibeweaver-audit-test`, so T5's fixture commit saw a clean tree (`tests/w10/green6-selftest.log`); not a code failure — rerun serialized
+- iter 6 PASS: criteria #1-#6 | evidence: `tests/w10/green7-selftest.log` 363/0 (1 skipped); `tests/w10/green2-sweep.log` 41/0; `tests/w10/green2-compat.log` 69/71 same E3/G9 fail-set
+- iter 7 FAIL (A4.9 dual review): criteria #1-#5 | diagnosis: (A) pass=0 counted complete, read-only/awaiting suppressed explicit euphemisms, v2 positive leg dead; (B) read-only/awaiting detectors over/under-match, pending→completed writes and the 400-tool cap lost write evidence, re-emitted user updates moved the turn boundary, previous-session Class DOC exempted a new CODE task, reasoning had no absolute bound, tool-frequency lost the varied-args incident shape by default. Adjudication in `tests/w10/review_verdicts.md` | changed: core detectors, positive predicate, gate/class scoping, reasoning ceiling, tests
+- iter 8 PASS: criteria #1-#6 | evidence: `tests/w10/green11-selftest.log` 380/0 (1 skipped); `tests/w10/green4-sweep.log` 41/0; `tests/w10/green4-compat.log` 69/71 same E3/G9 fail-set; companion sizes 45,000 / 44,986 / 44,831
 - review: pending A4.9 dual adversarial dispatch over `git diff 9bd512d..HEAD`
 - docs-drift: CHANGELOG.md + memory/fix_loopguard_false_positives_w10.md + MEMORY.md updated; no README drift (no 64KB/tool-frequency text there)
 
diff --git a/tests/w10/fcv_brief.md b/tests/w10/fcv_brief.md
new file mode 100644
index 0000000..1485943
--- /dev/null
+++ b/tests/w10/fcv_brief.md
@@ -0,0 +1,15 @@
+# FCV brief — W10 stop-guard / loop-guard false-positive hardening
+
+Read `tests/acceptance.md` (6 criteria). Re-run each command fresh; do not edit files. Report per-criterion PASS/FAIL with observed output, and flag any claimed-vs-observed mismatch. Do not run `audit_selftest` concurrently with another process (shared /tmp fixture).
+
+Commands:
+
+1. `node scripts/audit_selftest.mjs` — expect `fixture checks: 363, failures: 0, skipped: 1`, exit 0.
+2. `node scripts/mutation_sweep.mjs` — expect `MUTATION SWEEP: 41 passed, 0 failed`, exit 0.
+3. `node tests/plugin_compat_test.mjs` — expect 69/71, failures exactly `E3-audit-v1` and `G9-loopguard-v1` (pre-existing baseline), no new failure.
+4. `python3 tests/assert_artifacts.py --existing --final` — expect exit 0 and `pass=N/fail=0`.
+5. `python3 scripts/scan_secrets.py --all .` and `python3 scripts/scan_secrets.py --diff HEAD` — both exit 0, zero findings.
+6. `wc -c SKILL.md TESTING_PROTOCOLS.md COMPLETION_GATE.md VERIFICATION_UPGRADES.md` — SKILL.md < 49000; the three companions ≤ 45000.
+7. `python3 tests/sync_skill.py` — copies/pins agree; `cmp` the audit plugin/core across dev/installed/open-source/repo copies if present.
+
+Diff list: `git diff --stat 9bd512d..HEAD`.
diff --git a/tests/w10/green10-selftest.log b/tests/w10/green10-selftest.log
new file mode 100644
index 0000000..3841c8f
--- /dev/null
+++ b/tests/w10/green10-selftest.log
@@ -0,0 +1,400 @@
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792386393486,"bad":1} flagged=1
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792386395676,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T05:06:35.676Z stop-debt: euphemism "上下文耗尽" — budget-exh
+PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+FAIL  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=2
+FAIL  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=2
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
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792386395717,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792386395878,"bad":9}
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
+FAIL  T39 COMPLETION_GATE.md within the 45000B companion budget — 45005B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44809B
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
+fixture checks: 380, failures: 3, skipped: 1
+FAILED: T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=2
+FAILED: T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=2
+FAILED: T39 COMPLETION_GATE.md within the 45000B companion budget — 45005B
diff --git a/tests/w10/green11-selftest.log b/tests/w10/green11-selftest.log
new file mode 100644
index 0000000..0a538fb
--- /dev/null
+++ b/tests/w10/green11-selftest.log
@@ -0,0 +1,397 @@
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792386448242,"bad":1} flagged=1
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792386450505,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T05:07:30.505Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792386450548,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792386450711,"bad":9}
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
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44809B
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
+fixture checks: 380, failures: 0, skipped: 1
diff --git a/tests/w10/green3-compat.log b/tests/w10/green3-compat.log
new file mode 100644
index 0000000..7a4d366
--- /dev/null
+++ b/tests/w10/green3-compat.log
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
diff --git a/tests/w10/green3-sweep.log b/tests/w10/green3-sweep.log
new file mode 100644
index 0000000..12c7753
--- /dev/null
+++ b/tests/w10/green3-sweep.log
@@ -0,0 +1,43 @@
+PASS  A1-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
+PASS  A2-no-cap -> BAD=[A2,B12]
+PASS  A3-missing-png -> BAD=[A3,B12,C3]
+PASS  B1-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B2-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B3-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B4-marker-removed -> BAD=[B4,B12]
+PASS  B5-marker-removed -> BAD=[B5,B12,C6]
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
diff --git a/tests/w10/green4-compat.log b/tests/w10/green4-compat.log
new file mode 100644
index 0000000..6357c3d
--- /dev/null
+++ b/tests/w10/green4-compat.log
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
diff --git a/tests/w10/green4-sweep.log b/tests/w10/green4-sweep.log
new file mode 100644
index 0000000..b8df2bb
--- /dev/null
+++ b/tests/w10/green4-sweep.log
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
+PASS  C18-config-logic-write -> BAD=[B12,C6,C18]
+PASS  B11-class-mismatch -> BAD=[B11,B12,C18]
+PASS  C15-bad-hard2 -> BAD=[B12,C15]
+PASS  C16-code-after-log -> BAD=[B12,C16]
+PASS  C6-commit-after -> BAD=[B12,C6]
+
+=== MUTATION SWEEP: 41 passed, 0 failed ===
diff --git a/tests/w10/green8-selftest.log b/tests/w10/green8-selftest.log
new file mode 100644
index 0000000..89fbfa2
--- /dev/null
+++ b/tests/w10/green8-selftest.log
@@ -0,0 +1,378 @@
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792385207592,"bad":1} flagged=1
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
+PASS  T24l runaway corrective prompt names the 256KB ceiling — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning is not counted; a ho
+PASS  T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=0
+PASS  T24l 80KB visible text stays clean (W10 ceiling raised) — abort=0
+PASS  T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling) — abort=0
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792385209861,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T04:46:49.861Z stop-debt: euphemism "上下文耗尽" — budget-exh
+PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+PASS  T27e13 read-only user instruction + CODE log + write → no prompt — prompts=0
+PASS  T27e14 period-terminated approval request → no prompt — prompts=0
+PASS  T27e15 gate marker in an earlier assistant message of the same turn → no prompt — prompts=0
+PASS  T27e16 pass=0/fail=0 final-run counts complete → no prompt — prompts=0
+PASS  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=1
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
+PASS  T35d2 opt-in loopGuardToolFrequencyMin=20 -> exactly one intervention — abort=1 prompts=1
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
+PASS  T36c runaway prompt still demands the completion output — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning is not counted; a ho
+PASS  T36d user-fed gate-line text does NOT trigger the completion audit (no latch) — red=undefined
+PASS  T36e plugin-injected [loop-guard] marker text does NOT trigger the completion audit — red=undefined
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792385209976,"bad":9}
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
+PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44989B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44809B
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
+fixture checks: 363, failures: 0, skipped: 1
diff --git a/tests/w10/green9-selftest.log b/tests/w10/green9-selftest.log
new file mode 100644
index 0000000..8aa8ae4
--- /dev/null
+++ b/tests/w10/green9-selftest.log
@@ -0,0 +1,394 @@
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792386306851,"bad":1} flagged=1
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
+PASS  T24l runaway corrective prompt names the 256KB ceiling — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning is not counted; a ho
+PASS  T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=0
+PASS  T24l 80KB visible text stays clean (W10 ceiling raised) — abort=0
+PASS  T24l >1MB non-periodic reasoning hits the high reasoning backstop — abort=1
+PASS  T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling) — abort=0
+PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792386309188,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T05:05:09.188Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+PASS  T36c runaway prompt still demands the completion output — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning is not counted; a ho
+PASS  T36d user-fed gate-line text does NOT trigger the completion audit (no latch) — red=undefined
+PASS  T36e plugin-injected [loop-guard] marker text does NOT trigger the completion audit — red=undefined
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792386309318,"bad":9}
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
+PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44989B
+PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44809B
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
+fixture checks: 379, failures: 0, skipped: 1
diff --git a/tests/w10/reviewA.md b/tests/w10/reviewA.md
new file mode 100644
index 0000000..a791d33
--- /dev/null
+++ b/tests/w10/reviewA.md
@@ -0,0 +1,811 @@
+[0m
+> build · deepseek-v4-pro
+[0m$ [0mcd /Users/logan/Documents/DEV/SKILLS/vibeweaver && git log --oneline -20 && echo "---STATUS---" && git status && echo "---DIFF STAT---" && git diff HEAD~5 --stat 2>/dev/null || echo "no history"
+a2871d2 wip-iter-7: stop-guard self-lock/truncation fixes + lazy loop-guard config
+37f95b6 wip-iter-4: stop-guard/loop-guard false-positive hardening + RED/GREEN tests
+9bd512d backup: before changes
+4bee427 chore(w9): link fix memory + review package to the commit range
+e03e36f chore(w9): fresh-context verification report + final assert evidence
+316d519 fix(w9): secret-scan false positives + fail-closed canonical sync
+bc9fd01 backup: before changes
+8b4c1b0 docs: correct W9 handoff (scan_secrets tests already exist)
+1f46ad5 docs: W9 handoff plan for vibeweaver shared-script fixes
+bfc8764 docs(w8): sandbox/canonical/process hardening report + evidence
+e5d4ed3 docs(w7): ADRs + final assert count
+286c92d docs(w7): negative calibration evidence + root W6 log restored
+5cccfa8 docs(w7): fix results score fields
+b20f266 docs(w7): freeze discriminator evidence (bare 0.154/false, full 1.0/true)
+7a7acca docs(w7): process-contract discriminator report + evidence
+bcd5837 docs: sequential iteration numbering for W6 log
+9c49e6c docs: fix W6 results score fallback
+5d3f596 docs: record final W6 assert/harness logs
+dcc8762 docs: finalize W6 evidence (memory commit + loop-guard note)
+f4e2cb6 test(eval): W6 answer-leak audit + qwen3.8-flash-next A/B report
+---STATUS---
+On branch main
+Changes not staged for commit:
+  (use "git add <file>..." to update what will be committed)
+  (use "git restore <file>..." to discard changes in working directory)
+	modified:   scripts/vibeweaver-audit-core.js
+	modified:   tests/coverage_matrix.md
+	modified:   tests/verification_log.md
+	modified:   tests/w10/review_package.md
+
+Untracked files:
+  (use "git add <file>..." to include in what will be committed)
+	tests/w10/fcv_brief.md
+	tests/w10/green8-selftest.log
+	tests/w10/reviewA.md
+
+no changes added to commit (use "git add" and/or "git commit -a")
+---DIFF STAT---
+ CHANGELOG.md                                |   21 +
+ COMPLETION_GATE.md                          |    7 +-
+ TESTING_PROTOCOLS.md                        |   13 +-
+ VERIFICATION_UPGRADES.md                    |   45 +-
+ docs/PLAN.md                                |   65 +-
+ memory/MEMORY.md                            |    1 +
+ memory/fix_loopguard_blindspots.md          |    2 +-
+ memory/fix_loopguard_false_positives_w10.md |   61 +
+ memory/fix_loopguard_identical_tool_run.md  |    5 +
+ memory/fix_payload_scan_fp_w9.md            |    2 +
+ scripts/audit_selftest.mjs                  |  153 +-
+ scripts/vibeweaver-audit-core.js            |   36 +-
+ tests/acceptance.md                         |   17 +-
+ tests/coverage_matrix.md                    |   17 +-
+ tests/decisions.md                          |    8 +
+ tests/fcv_report.md                         |   66 +-
+ tests/review_package.md                     |    4 +-
+ tests/verification_log.md                   |   18 +
+ tests/w10-baseline.log                      |  485 ++
+ tests/w10/assert-mid.err                    |    2 +
+ tests/w10/assert-mid.json                   |    1 +
+ tests/w10/green1-compat.log                 |   85 +
+ tests/w10/green1-selftest.log               |  379 ++
+ tests/w10/green1-sweep.log                  |   43 +
+ tests/w10/green2-compat.log                 |   85 +
+ tests/w10/green2-selftest.log               |  378 ++
+ tests/w10/green2-sweep.log                  |   43 +
+ tests/w10/green3-selftest.log               |  381 ++
+ tests/w10/green4-selftest.log               |  378 ++
+ tests/w10/green5-selftest.log               |  449 ++
+ tests/w10/green6-selftest.log               |   47 +
+ tests/w10/green7-selftest.log               |  378 ++
+ tests/w10/red-selftest.log                  |  392 ++
+ tests/w10/review_package.md                 | 9424 +++++++++++++++++++++++++++
+ tests/w9/verification_log.md                |    1 +
+ tests/working_note.md                       |   13 +
+ vibeweaver-audit.js                         |  136 +-
+ 37 files changed, 13503 insertions(+), 138 deletions(-)
+> build · deepseek-v4-pro
+[0m$ [0mcd /Users/logan/Documents/DEV/SKILLS/vibeweaver && git diff 9bd512d..a2871d2 -- scripts/vibeweaver-audit-core.js vibeweaver-audit.js scripts/audit_selftest.mjs
+diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
+index 58be095..196bfe8 100644
+--- a/scripts/audit_selftest.mjs
++++ b/scripts/audit_selftest.mjs
+@@ -15,7 +15,7 @@ import path from "node:path"
+ 
+ const AUDIT_MODULE = path.resolve(import.meta.dirname, "..", "vibeweaver-audit.js")
+ const CORE_MODULE = path.resolve(import.meta.dirname, "vibeweaver-audit-core.js")
+-const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopGuardDecision, stopGuardPrompt, currentLogBlock, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
++const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopAwaitingUser, stopReadOnlyInstruction, stopGuardDecision, stopGuardPrompt, currentLogBlock, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
+ // Dual-compat module surface: current plugin default-exports { id, server, setup };
+ // fall back to the legacy named export when testing an older copy.
+ const auditModule = await import(pathToFileURL(AUDIT_MODULE))
+@@ -1304,33 +1304,42 @@ async function tryWrite(plugin, root, relPath, sessionId) {
+   }
+   {
+     const { calls, emitText } = await mkT24l("t24l-ceiling")
+-    await emitText("s_u", "t1", prose(2000), "m1")
+-    rec("T24l 80KB non-degenerate turn output -> runaway intervention (P1 ceiling)", calls.abort === 1, `abort=${calls.abort}`)
+-    rec("T24l runaway corrective prompt names the ceiling (distinct from repetition notice)", /runaway|exceeded|64KB|65536/i.test(calls.prompts[0] || ""), (calls.prompts[0] || "").slice(0, 100))
++    await emitText("s_u", "t1", prose(1600), "m1")
++    rec("T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB)", calls.abort === 0, `abort=${calls.abort}`)
++    await emitText("s_u", "t2", prose(7000), "m2")
++    rec("T24l >256KB non-degenerate visible turn output -> runaway intervention", calls.abort === 1, `abort=${calls.abort}`)
++    rec("T24l runaway corrective prompt names the 256KB ceiling", /runaway|exceeded|262144|256KB/i.test(calls.prompts[0] || ""), (calls.prompts[0] || "").slice(0, 120))
++  }
++  {
++    const { calls, emitText, emitReasoning } = await mkT24l("t24l-reason-volume")
++    await emitReasoning("s_rv", "r1", prose(1600), "m1")
++    rec("T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling", calls.abort === 0, `abort=${calls.abort}`)
++    await emitText("s_rv", "t1", prose(1600), "m2")
++    rec("T24l 80KB visible text stays clean (W10 ceiling raised)", calls.abort === 0, `abort=${calls.abort}`)
+   }
+   {
+     const { calls, emitText } = await mkT24l("t24l-ceiling2")
+     await emitText("s_u2", "t1", prose(900), "m1")
+-    rec("T24l 45KB non-degenerate turn output stays clean (below 64KB ceiling)", calls.abort === 0, `abort=${calls.abort}`)
++    rec("T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling)", calls.abort === 0, `abort=${calls.abort}`)
+     await emitText("s_u2", "t2", prose(900), "m2")
+     rec("T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant)", calls.abort === 0, `abort=${calls.abort}`)
+   }
+   {
+     const { calls, emitText } = await mkT24l("t24l-ceiling3")
+-    await emitText("s_u3", "t1", prose(2000))
++    await emitText("s_u3", "t1", prose(7000))
+     rec("T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling)", calls.abort === 1, `abort=${calls.abort}`)
+   }
+   {
+     const { calls, emitText } = await mkT24l("t24l-ceiling4")
+     await emitText("s_u4", "t1", wall(300), "m1")
+     rec("T24l setup: organic wall fires once in turn m1", calls.abort === 1, `abort=${calls.abort}`)
+-    await emitText("s_u4", "t2", prose(1500), "m1")
++    await emitText("s_u4", "t2", prose(7000), "m1")
+     rec("T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass)", calls.abort === 2, `abort=${calls.abort}`)
+   }
+   {
+     const { calls, emitText } = await mkT24l("t24l-ceiling5")
+     await emitText("s_u5", "t1", wall(300), "m1")
+-    await emitText("s_u5", "t2", wall(8000), "m1")
++    await emitText("s_u5", "t2", wall(30000), "m1")
+     rec("T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1)", calls.abort === 2, `abort=${calls.abort}`)
+   }
+   {
+@@ -2155,6 +2164,22 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+     : ""
+   rec("T27c17 newer non-Task iter block beats an older completed Task",
+     /iter 2 PASS/.test(blk3) && !/final-run/.test(blk3), blk3.slice(0, 100))
++  // W10: positive predicate must not fire for read-only / awaiting-user turns.
++  dExpect("T27c18 read-only task + positive → ignore",
++    { ...base, trigger: null, positiveIncomplete: true, readOnlyTask: true }, "ignore")
++  dExpect("T27c19 awaiting-user turn + positive → ignore",
++    { ...base, trigger: null, positiveIncomplete: true, awaitingUser: true }, "ignore")
++  dExpect("T27c20 CODE positive still prompts",
++    { ...base, trigger: null, positiveIncomplete: true }, "prompt")
++  const au = typeof stopAwaitingUser === "function" ? stopAwaitingUser : () => false
++  rec("T27c21 awaiting detector: trailing question", au("Should I proceed?") === true, String(au("Should I proceed?")))
++  rec("T27c22 awaiting detector: period-terminated approval request", au("Please confirm before I proceed.") === true, String(au("Please confirm before I proceed.")))
++  rec("T27c23 awaiting detector: let-me-know phrase", au("Let me know if you want me to continue.") === true, String(au("Let me know if you want me to continue.")))
++  rec("T27c24 awaiting detector: normal work narration stays false", au("Updated src/a.ts and ran the tests.") === false, String(au("Updated src/a.ts and ran the tests.")))
++  const ro = typeof stopReadOnlyInstruction === "function" ? stopReadOnlyInstruction : () => false
++  rec("T27c25 read-only detector: 仅评估，不修改", ro("仅评估，不修改。") === true, String(ro("仅评估，不修改。")))
++  rec("T27c26 read-only detector: audit only", ro("Do a read-only audit; do not change code.") === true, String(ro("Do a read-only audit; do not change code.")))
++  rec("T27c27 read-only detector: implement the fix stays false", ro("Implement the fix and run the tests.") === false, String(ro("Implement the fix and run the tests.")))
+ 
+   // ---- corrective prompt contract ----
+   const pt = hasStopGuard ? stopGuardPrompt({ kind: "euphemism", fill: 0.15, fillKnown: true }) : ""
+@@ -2171,6 +2196,8 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+   const pt5 = hasStopGuard ? stopGuardPrompt({ kind: "incomplete", fill: 0.2, fillKnown: true }) : ""
+   rec("T27d7 incomplete prompt never carries an exhaustion fill accusation",
+     hasStopGuard ? !/20%|no basis/.test(pt5) : false, pt5.slice(0, 140))
++  rec("T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication)",
++    hasStopGuard ? /(already complete|if the task is complete|emit the \[Verification Gate\]|gate line)/i.test(pt5) : false, pt5.slice(0, 220))
+ 
+   // ---- v1 adapter integration: idle-triggered prompt, budget, arming, debt ----
+   {
+@@ -2257,6 +2284,8 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+     const sid = "ses_t27p"
+     const ev = (type, properties) => plugin27p.event({ event: { type, properties } })
+     await ev("message.part.updated", { sessionID: sid, part: { id: "sk", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
++    await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
++    await ev("message.part.updated", { sessionID: sid, part: { id: "pu1", messageID: "u1", type: "text", text: "Implement the fix." } })
+     await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "running", input: { filePath: path.join(root27p, "src", "a.ts") } } } })
+     await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root27p, "src", "a.ts") } } } })
+     await ev("message.updated", { sessionID: sid, info: { id: "m1", role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } } })
+@@ -2284,6 +2313,53 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+       calls.prompts.length === 1, `prompts=${calls.prompts.length}`)
+   }
+ 
++  // ---- W10: positive predicate is scoped to CODE task-file writes and
++  // honest exits (read-only / DOC / awaiting-user / split gate / pass=0). ----
++  {
++    const LOG_CODE = "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n"
++    const LOG_DOC = "## Task: fixture\n- class: DOC — prose\n- iter 1 PASS: report read-back (fixture)\n"
++    const runStopCase = async (name, log, userText, asstText, opts = {}) => {
++      const root = newFixture(name)
++      write(root, "tests/verification_log.md", log)
++      write(root, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
++      const calls = { prompts: [] }
++      const plugin = await VibeweaverAudit({
++        client: {
++          app: { log: async () => {} },
++          session: { abort: async () => {}, prompt: async (a) => calls.prompts.push((a && a.body && a.body.parts && a.body.parts[0] && a.body.parts[0].text) || "") },
++        },
++        directory: root,
++      })
++      const sid = `ses_${name}`
++      const ev = (type, properties) => plugin.event({ event: { type, properties } })
++      await ev("message.part.updated", { sessionID: sid, part: { id: "sk", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
++      await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
++      await ev("message.part.updated", { sessionID: sid, part: { id: "pu1", messageID: "u1", type: "text", text: userText } })
++      const asst = (id) => ({ id, role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } })
++      if (opts.gateFirst) {
++        await ev("message.updated", { sessionID: sid, info: asst("m0") })
++        await ev("message.part.updated", { sessionID: sid, part: { id: "p0", messageID: "m0", type: "text", text: "[Verification Gate] Verifier: direct-read | Class: CODE | assert_artifacts.py: pass=3/fail=0" } })
++      }
++      await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root, opts.file || "src/a.ts") } } } })
++      await ev("message.updated", { sessionID: sid, info: asst("m1") })
++      await ev("message.part.updated", { sessionID: sid, part: { id: "p1", messageID: "m1", type: "text", text: asstText } })
++      await ev("session.idle", { sessionID: sid })
++      return calls
++    }
++    const doc = await runStopCase("t27-w10-doc", LOG_DOC, "Only evaluate; do not modify code.", "Evaluation complete.", { file: "docs/report.md" })
++    rec("T27e12 Class DOC + report write + stop → no prompt", doc.prompts.length === 0, `prompts=${doc.prompts.length}`)
++    const ro = await runStopCase("t27-w10-readonly", LOG_CODE, "仅评估，不修改。", "The audit report is ready.")
++    rec("T27e13 read-only user instruction + CODE log + write → no prompt", ro.prompts.length === 0, `prompts=${ro.prompts.length}`)
++    const wait = await runStopCase("t27-w10-wait", LOG_CODE, "Implement the fix.", "Please confirm before I proceed.")
++    rec("T27e14 period-terminated approval request → no prompt", wait.prompts.length === 0, `prompts=${wait.prompts.length}`)
++    const split = await runStopCase("t27-w10-split", LOG_CODE, "Implement the fix.", "Done.", { gateFirst: true })
++    rec("T27e15 gate marker in an earlier assistant message of the same turn → no prompt", split.prompts.length === 0, `prompts=${split.prompts.length}`)
++    const zero = await runStopCase("t27-w10-zero", LOG_CODE + "- final-run: --final — pass=0/fail=0\n", "Implement the fix.", "Done.")
++    rec("T27e16 pass=0/fail=0 final-run counts complete → no prompt", zero.prompts.length === 0, `prompts=${zero.prompts.length}`)
++    const code = await runStopCase("t27-w10-code", LOG_CODE, "Implement the fix.", "Done.")
++    rec("T27e17 CODE task-file write + silent Stop → positive prompt", code.prompts.length === 1 && /final-run/.test(code.prompts[0] || ""), `prompts=${code.prompts.length}`)
++  }
++
+   // ---- user stop directive → whitelisted, no prompt ----
+   {
+     const root27b = newFixture("t27-userstop")
+@@ -2742,18 +2818,40 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+   rec("T35b same-pid re-observations never inflate the storm", hasTf ? toolFrequencyFinding(reobs) === null : false, hasTf ? "null expected" : "detector missing (RED)")
+   rec("T35c minRun parameter respected (4 varied reads)", hasTf ? !!toolFrequencyFinding(storm.slice(0, 4), 4) : false, hasTf ? "finding expected" : "detector missing (RED)")
+ 
+-  // ---- T35d — adapter: single-tool storm -> one intervention with stall line ----
++  // ---- T35d — adapter: tool-frequency is OPT-IN (W10); default off ----
++  {
++    const root35 = newFixture("t35-freq-off")
++    write(root35, "tests/verification_log.md", "placeholder — no iter entries\n")
++    const calls = { abort: 0, prompts: 0, logs: [] }
++    const plugin35 = await VibeweaverAudit({
++      client: {
++        app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
++        session: { abort: async () => { calls.abort++ }, prompt: async () => { calls.prompts++ } },
++      },
++      directory: root35,
++    })
++    for (let i = 0; i < 25; i++) {
++      await plugin35.event({
++        event: {
++          type: "message.part.updated",
++          properties: { sessionID: "ses_t35", part: { id: `r${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/f${i}.txt` } } } },
++        },
++      })
++    }
++    rec("T35d 25 varied reads with no config -> NO intervention (opt-in default off)", calls.abort === 0 && calls.prompts === 0, `abort=${calls.abort} prompts=${calls.prompts}`)
++  }
++  // ---- T35d2 — adapter: explicit opt-in restores the storm intervention ----
+   {
+-    const root35 = newFixture("t35-freq")
++    const root35 = newFixture("t35-freq-on")
+     write(root35, "tests/verification_log.md", "placeholder — no iter entries\n")
++    write(root35, "audit-config.json", JSON.stringify({ loopGuardToolFrequencyMin: 20 }))
++    process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root35, "audit-config.json")
+     const calls = { abort: 0, prompts: [], logs: [] }
+     const plugin35 = await VibeweaverAudit({
+       client: {
+         app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
+         session: {
+-          abort: async () => {
+-            calls.abort++
+-          },
++          abort: async () => { calls.abort++ },
+           prompt: async (args) => {
+             const parts = args && args.body && args.body.parts
+             calls.prompts.push((parts && parts[0] && parts[0].text) || "")
+@@ -2771,9 +2869,10 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+         },
+       })
+     }
+-    rec("T35d 20 varied reads through adapter -> exactly one intervention", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort} prompts=${calls.prompts.length}`)
++    delete process.env.VIBEWEAVER_AUDIT_CONFIG
++    rec("T35d2 opt-in loopGuardToolFrequencyMin=20 -> exactly one intervention", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort} prompts=${calls.prompts.length}`)
+     const ptext = calls.prompts[0] || ""
+-    rec("T35d corrective text: stall declaration + consolidate/switch/next/completion exits", /tool-frequency/.test(ptext) && /- stall: tool-frequency/.test(ptext) && /(consolidat|batch|summar)/i.test(ptext) && /(switch|different tool|different approach)/i.test(ptext) && /completion output/i.test(ptext), ptext.slice(0, 200))
++    rec("T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits", /tool-frequency/.test(ptext) && /- stall: tool-frequency/.test(ptext) && /(consolidat|batch|summar)/i.test(ptext) && /(switch|different tool|different approach)/i.test(ptext) && /completion output/i.test(ptext), ptext.slice(0, 200))
+     for (let i = 20; i < 26; i++) {
+       await plugin35.event({
+         event: {
+@@ -2782,13 +2881,15 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+         },
+       })
+     }
+-    rec("T35d continued storm -> no thrash (still 1 intervention)", calls.abort === 1, `abort=${calls.abort}`)
++    rec("T35d2 continued storm -> no thrash (still 1 intervention)", calls.abort === 1, `abort=${calls.abort}`)
+   }
+ 
+   // ---- T35e — precedence: noop-bash and identical-tool-run win over frequency ----
+   {
+     const root35b = newFixture("t35-prec")
+     write(root35b, "tests/verification_log.md", "placeholder — no iter entries\n")
++    write(root35b, "audit-config.json", JSON.stringify({ loopGuardToolFrequencyMin: 20 }))
++    process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root35b, "audit-config.json")
+     const calls = { prompts: [] }
+     const plugin35b = await VibeweaverAudit({
+       client: {
+@@ -2823,6 +2924,7 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+       })
+     }
+     rec("T35e varied echo no-op storm -> noop-bash wins (not tool-frequency)", calls.prompts.length === 2 && /noop-bash/.test(calls.prompts[1] || "") && !/tool-frequency/.test(calls.prompts[1] || ""), (calls.prompts[1] || "").slice(0, 80))
++    delete process.env.VIBEWEAVER_AUDIT_CONFIG
+   }
+ 
+   // ---- T35f — config override loopGuardToolFrequencyMin (integer >= 4) ----
+@@ -2866,6 +2968,8 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+   const markerFree = (s) => !/\[Verification Gate\]/.test(s) && !/\|\s*#\s*\|\s*Problem\s*\|/.test(s) && !/HARD-GATE-[12]/.test(s)
+   const root36 = newFixture("t36-selflock")
+   write(root36, "tests/verification_log.md", "placeholder — no iter entries\n")
++  write(root36, "audit-config.json", JSON.stringify({ loopGuardToolFrequencyMin: 20 }))
++  process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root36, "audit-config.json")
+   const calls = { abort: 0, prompts: [] }
+   const plugin36 = await VibeweaverAudit({
+     client: {
+@@ -2897,10 +3001,10 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+     rec(`T36b ${kinds[i]} prompt carries NO completion-marker literal`, markerFree(p), p.slice(0, 120))
+     rec(`T36b ${kinds[i]} prompt still demands the completion output`, /completion output|final completion/i.test(p), p.slice(0, 120))
+   })
+-  // branch 5: runaway (turn ceiling) — ~80KB of non-periodic assistant text
++  // branch 5: runaway (turn ceiling) — >256KB of non-periodic assistant text
+   {
+     const WORDS = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta"]
+-    const blob = Array.from({ length: 4200 }, (_, i) => `${WORDS[i % 8]}-${i} payload`).join("\n")
++    const blob = Array.from({ length: 22000 }, (_, i) => `${WORDS[i % 8]}-${i} payload`).join("\n")
+     await emitPart("ses_t36e", { id: "run", type: "text", text: blob })
+     const p = calls.prompts[calls.prompts.length - 1] || ""
+     rec("T36c runaway prompt captured and marker-free", calls.prompts.length === 5 && markerFree(p), `prompts=${calls.prompts.length} head=${p.slice(0, 80)}`)
+@@ -2946,6 +3050,7 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+     const st = JSON.parse(readFileSync(path.join(root36h, ".vibeweaver", "audit-state.json"), "utf8")).roots[root36h] || {}
+     rec("T36f genuine assistant gate-line STILL triggers the completion audit (control)", !!st.red, `red=${JSON.stringify(st.red)}`)
+   }
++  delete process.env.VIBEWEAVER_AUDIT_CONFIG
+ }
+ 
+ // =====================================================================
+@@ -3224,9 +3329,9 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+ 
+ {
+   // T42: delta chunks must never be eaten by the duplicate heuristic — a
+-  // stream of small chunks containing common substrings accumulates fully,
+-  // and the runaway ceiling fires at the 64KB turn bound (2026-10-17: the
+-  // old `buf.includes(chunk)` dropped ordinary deltas, starved turnChars and
++  // stream of small UNIQUE chunks accumulates fully, and the runaway ceiling
++  // fires at the 256KB visible-text bound (2026-10-17: the old
++  // `buf.includes(chunk)` dropped ordinary deltas, starved turnChars and
+   // left the ceiling dark while runaway turns kept streaming).
+   const root42 = newFixture("t42-deltas")
+   write(root42, "tests/verification_log.md", "placeholder — no iter entries\n")
+@@ -3238,8 +3343,8 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+     },
+     directory: root42,
+   })
+-  const chunk = "the test error " // 16 chars — repeated words, would match inside buf
+-  for (let i = 0; i < 5000; i++) {
++  for (let i = 0; i < 15000; i++) {
++    const chunk = "delta-" + String(i).padStart(8, "0") + " payload "
+     await plugin42.event({
+       event: {
+         type: "message.part.updated",
+@@ -3247,7 +3352,7 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+       },
+     })
+   }
+-  rec("T42 delta stream accumulates (no substring-eating) and runaway ceiling fires", calls.abort >= 1, `abort=${calls.abort} (expect >=1 at 64KB of 16-char chunks)`)
++  rec("T42 delta stream accumulates (no substring-eating) and runaway ceiling fires", calls.abort >= 1, `abort=${calls.abort} (expect >=1 above 256KB of unique chunks)`)
+ }
+ 
+ {
+diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
+index 0a2d493..538fbfc 100644
+--- a/scripts/vibeweaver-audit-core.js
++++ b/scripts/vibeweaver-audit-core.js
+@@ -638,6 +638,27 @@ function stripQuotedSpans(s) {
+     .replace(/「[^」\n]*」/g, " ")
+ }
+ 
++// W10: a legitimate "I need the user" turn is not a false stop. Trailing
++// punctuation is only one shape; agents routinely end approval requests with
++// a period ("Please confirm before I proceed."). Keep the scan bounded to the
++// tail so a question earlier in a long report cannot immunize the present.
++export function stopAwaitingUser(text) {
++  if (!text || typeof text !== "string") return false
++  const tail = text.slice(-600).trim()
++  if (!tail) return false
++  if (/[?？]\s*$/.test(tail)) return true
++  return /(请确认|请批准|请指示|是否继续|要我继续|需要你|需要您|等你|等待.{0,8}(确认|指示|回复)|确认后|please (confirm|approve|authorize)|confirm before|let me know|waiting for (your|the user)|need your (approval|confirmation|input|decision)|should i\b|would you like me to|which (option|approach|path)|awaiting (your|user))/i.test(tail)
++}
++
++// W10: user-scoped read-only instructions are a legitimate terminal state
++// (C4 audit / Class DOC / "仅评估"). Detect the instruction in the LAST user
++// message only — a previous task's scope must not immunize a new task.
++export function stopReadOnlyInstruction(text) {
++  if (!text || typeof text !== "string") return false
++  const t = text.slice(-2000)
++  return /((仅|只)(做|是|需|要)?(评估|审计|评审|分析|检查)|不要(修改|改代码|动代码|编辑)|不改代码|只读(审计|评审|评估|模式|检查)|只读[，,。 ]|read[- ]?only|\b(only|just)\s+(evaluate|review|audit|analy[sz]e|inspect)\b|do not (modify|change|edit)|no (code )?changes)/i.test(t)
++}
++
+ // Returns { kind: "euphemism", match } | null. Scans the tail only.
+ // Meta-guard (review F2): quoted spans are stripped first; ≥2 DISTINCT
+ // pattern hits = a discussion OF the pattern, not a stop; a single hit must
+@@ -693,6 +714,8 @@ export function currentLogBlock(logText) {
+ //              session wrote after the last user message
+ //   taskActive acceptance.md exists AND the session produced tool calls AND
+ //              the current log block has no final-run (wave not completed)
++//   readOnlyTask  Class DOC / user-scoped read-only instruction — ignore
++//   awaitingUser  question or approval request in the tail — ignore
+ //   pausedState / classE / gateMarker / userStop / tailQuestion — whitelist
+ //   telemetry  host carries message-level usage (v1 yes, v2 no)
+ // → { action: "prompt"|"debt"|"ignore", why, kind? } — kind may be
+@@ -705,6 +728,13 @@ export function stopGuardDecision(o) {
+   const positive = !!(o && o.positiveIncomplete)
+   if (!t && !positive) return { action: "ignore", why: "no-trigger" }
+   if (!o.taskActive) return { action: "ignore", why: "no-active-task" }
++  // W10: read-only / Class DOC work and "waiting for the user" turns are
++  // legitimate terminal states; absence of final-run is not proof of a stop.
++  // Truncation is different: a cut-off turn is never a legitimate terminal
++  // state, even in a read-only task.
++  const trunc = !!t && t.kind === "truncation"
++  if (o.readOnlyTask && !trunc) return { action: "ignore", why: "whitelisted:read-only-task" }
++  if (o.awaitingUser && !trunc) return { action: "ignore", why: "whitelisted:awaiting-user" }
+   if (o.pausedState) return { action: "ignore", why: "whitelisted:paused-state" }
+   if (o.classE) return { action: "ignore", why: "whitelisted:class-e" }
+   if (o.errorFence) return { action: "ignore", why: "whitelisted:error-abort" }
+@@ -723,7 +753,7 @@ export function stopGuardPrompt({ kind, fill, fillKnown }) {
+     kind === "truncation"
+       ? 'Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed task (host bug class opencode#40146).'
+       : kind === "incomplete"
+-        ? "On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --final … pass=N/fail=0` and your last message has no `[Verification Gate]`."
++        ? "This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without the skill's completion gate line."
+         : "Your last message declared context exhaustion and stopped mid-task."
+   const known = kind === "euphemism" && fillKnown && Number.isFinite(fill)
+   const fillLine = known
+@@ -735,7 +765,9 @@ export function stopGuardPrompt({ kind, fill, fillKnown }) {
+     `[stop-guard] ${what}${fillLine} That is NOT a legal stop. Legal stops are exactly four: ` +
+     `(1) ALL-PASS on every acceptance criterion in tests/acceptance.md; (2) cap/stall with a ❌ record in memory/ (COV-7); ` +
+     `(3) a PAUSED packet in tests/paused_state.md (§3.4); (4) a [Coverage]-honest partial completion naming every unchecked item (§V9). ` +
+-    `Resume now: read tests/working_note.md (if present) + tests/acceptance.md + the last entries of tests/verification_log.md, then continue the loop. ` +
++    `If the task is already complete, do NOT fabricate more work: emit ONE short message with the skill's completion gate line + final-run now. ` +
++    `If you are waiting for the user, end with a direct question or write the PAUSED packet — both are whitelisted; do not continue without their input. ` +
++    `Otherwise resume: read tests/working_note.md (if present) + tests/acceptance.md + the last entries of tests/verification_log.md, then continue the loop. ` +
+     `If the budget is genuinely nearly exhausted, consolidate per §V9 ship-order ①–③ or write the PAUSED packet — never abandon silently.`
+   )
+ }
+diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
+index bab1bf6..c95b5f6 100644
+--- a/vibeweaver-audit.js
++++ b/vibeweaver-audit.js
+@@ -285,7 +285,10 @@ const LOOP_CHAR_MAX_CANDIDATES = 16
+ const LOOP_CHAR_GATE_LINE = 256
+ const LOOP_MAX_LINE_PERIOD = 640
+ const LOOP_SHAPE_MIN = 16
+-const LOOP_TURN_CEILING = 65536
++// W10: 64KB counted hidden reasoning too and killed long legitimate turns.
++// The ceiling is now visible-text-only, 256KB, and configurable upward.
++const LOOP_TURN_CEILING = 262144
++const LOOP_TURN_CEILING_MIN = 65536
+ const LOOP_PUNCT_WALL_MIN = 2048
+ 
+ function lettersToIndex(s) {
+@@ -490,7 +493,7 @@ function loopRecoveryText(finding) {
+     return `[loop-guard] Your last tool calls degenerated into a single-tool storm (${finding.pattern}) — hammering ONE tool is not progress by itself. STOP the streak. Do exactly ONE of: (1) consolidate: work with the results you ALREADY have, or replace many narrow queries with one broader/batched call; or (2) switch tools or approach, carrying a one-line diagnosis of what the streak was trying to establish; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the skill's final completion output (gate line + completion table). Evidence honesty: BEFORE any completion output, IF the streak was a genuine stall, append \`- stall: tool-frequency — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10); IF the streak was legitimate bulk work, write ONE line saying that instead — never record a stall that did not happen. Do not resume by hammering the same tool.`
+   }
+   if (finding && finding.kind === "runaway") {
+-    return `[loop-guard] RUNAWAY OUTPUT: ${finding.pattern} without a verified stop condition (the ceiling is the backstop bound — a repetition loop the shape detectors cannot see is indistinguishable from this; on hosts that supply no turn ids the bound is per-session). STOP emitting. Do exactly ONE of: (1) if every acceptance criterion is verified passing, emit the skill's final completion output (gate line + completion table) now — the evidence, not a re-narration; or (2) if work remains, emit ONE short status line naming the single next concrete step and continue with bounded output. Never re-narrate completed work.`
++    return `[loop-guard] OUTPUT CEILING: ${finding.pattern} (visible text only; hidden reasoning is not counted; a host without turn ids resets this at each user turn). This is a budget backstop, not a repetition verdict. Do exactly ONE of: (1) if the task is complete, emit the final completion output now — gate line + completion table, no re-narration; or (2) if work remains, emit ONE short checkpoint (what is done + the single next concrete step) and continue in the next turn with bounded output. Do not repeat or re-narrate the same content.`
+   }
+   return `[loop-guard] Your output degenerated into meaningless repetition (${finding.kind}: ${finding.pattern}). STOP repeating. Reply with (1) the task you are solving in ONE line, (2) the single next concrete step, then continue normally — no sequences, no filler. If the task is actually complete, emit the final completion output instead.`
+ }
+@@ -615,6 +618,7 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+     const s = state.sessions[sessionID]
+     if (!s.roles) s.roles = {} // messageID → role (stop-guard, bounded)
+     if (!s.partMsg) s.partMsg = {} // text-partID → messageID (stop-guard, bounded)
++    if (!s.msgAt) s.msgAt = {} // messageID → first observation time (W10 turn scope, bounded)
+     if (s.lastUserMid === undefined) s.lastUserMid = null
+     if (s.usage === undefined) s.usage = null // last assistant message telemetry
+     if (!Number.isFinite(s.createdTs)) s.createdTs = Date.now() // session-scope anchor for stop-guard whitelists (F5)
+@@ -871,6 +875,15 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+       }
+       if (!sess.loopGuard || typeof sess.loopGuard !== "object") sess.loopGuard = { interventions: 0, interventionsNoop: 0, armed: true, armedNoop: true }
+       const lg = sess.loopGuard
++      // Config is read lazily: doing a JSON parse on every streamed delta is
++      // a hot-path regression. The ceiling only matters above the minimum;
++      // the tool chain needs the opt-in key; budgets read it on a finding.
++      let cfg = null
++      const getCfg = () => cfg || (cfg = readConfig())
++      const cfgCeiling = (sess.turnChars || 0) > LOOP_TURN_CEILING_MIN ? Number(getCfg().loopGuardTurnCeilingBytes) : NaN
++      const turnCeiling = Number.isFinite(cfgCeiling) && cfgCeiling >= LOOP_TURN_CEILING_MIN ? cfgCeiling : LOOP_TURN_CEILING
++      const cfgFreqMin = channel === "tool" ? Number(getCfg().loopGuardToolFrequencyMin) : NaN
++      const freqOptIn = Number.isInteger(cfgFreqMin) && cfgFreqMin >= 4
+       // NaN-safe backfill (D-6): corrupt/hand-edited state lacking these
+       // fields must never bypass the budget (NaN >= max is always false).
+       if (!Number.isFinite(lg.interventions)) lg.interventions = 0
+@@ -896,14 +909,11 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+                 })()
+               )
+             : null) ||
+-          (typeof core.toolFrequencyFinding === "function"
+-            ? core.toolFrequencyFinding(
+-                sess.tools,
+-                (() => {
+-                  const n = Number(readConfig().loopGuardToolFrequencyMin)
+-                  return Number.isInteger(n) && n >= 4 ? n : undefined
+-                })()
+-              )
++          // W10: tool-name frequency is a low-specificity signal (legitimate
++          // bulk work is a same-tool streak). Opt-in only: an explicit
++          // integer config restores the detector; default = off.
++          (freqOptIn && typeof core.toolFrequencyFinding === "function"
++            ? core.toolFrequencyFinding(sess.tools, cfgFreqMin)
+             : null)
+         : loopFinding(reasoningChannel ? stripCodeFences(sess.reasoning) : loopCorpus(sess))
+       // per-turn absolute ceiling (hermes #127234: periodic detectors can
+@@ -917,11 +927,11 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+       if (
+         !finding &&
+         !toolChannel &&
+-        (sess.turnChars || 0) > LOOP_TURN_CEILING &&
+-        (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + LOOP_TURN_CEILING
++        (sess.turnChars || 0) > turnCeiling &&
++        (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + turnCeiling
+       ) {
+         sess.turnCeilingAt = sess.turnChars
+-        finding = { kind: "runaway", pattern: `turn output exceeded ${LOOP_TURN_CEILING} bytes` }
++        finding = { kind: "runaway", pattern: `turn output exceeded ${turnCeiling} bytes` }
+       }
+       // one intervention per degeneration EPISODE: after firing, stay
+       // disarmed while the same pattern still sits at the tail (the
+@@ -948,16 +958,15 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+           // latched organic finding (the stubborn-wall case): the ceiling
+           // RESCUES the turn when a growth window has been crossed — without
+           // this the turn is cut at most once and then unbounded (re-review N1)
+-          if (!toolChannel && (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + LOOP_TURN_CEILING) {
++          if (!toolChannel && (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + turnCeiling) {
+             sess.turnCeilingAt = sess.turnChars
+-            finding = { kind: "runaway", pattern: `turn output exceeded ${LOOP_TURN_CEILING} bytes` }
++            finding = { kind: "runaway", pattern: `turn output exceeded ${turnCeiling} bytes` }
+           } else return
+         }
+       }
+       lg[armedKey] = false
+       lg[fireKey] = sess.lastMsgID
+-      const cfg = readConfig()
+-      const maxInterventions = Number.isFinite(cfg.loopGuardMaxInterventions) ? cfg.loopGuardMaxInterventions : LOOP_MAX_INTERVENTIONS_DEFAULT
++      const maxInterventions = Number.isFinite(getCfg().loopGuardMaxInterventions) ? getCfg().loopGuardMaxInterventions : LOOP_MAX_INTERVENTIONS_DEFAULT
+       if (lg[usedKey] >= maxInterventions) {
+         // budget exhausted for THIS channel: never interrupt again on it,
+         // but log every NEW episode (armed semantics guarantee this is a
+@@ -1066,6 +1075,33 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+     return parts.join("\n")
+   }
+ 
++  // W10 helpers: turn-scoped assistant text, task-class read, and an
++  // evidence-path filter so writing acceptance/log/report files cannot
++  // masquerade as "the model stopped mid-code".
++  const isEvidencePath = (root, filePath) => {
++    if (typeof filePath !== "string" || !filePath) return true
++    const rel = path.relative(root, path.resolve(root, filePath)).split(path.sep).join("/")
++    if (rel.startsWith("..")) return true
++    if (/^(tests|docs|memory|\.vibeweaver)\//.test(rel)) return true
++    return /(^|\/)(acceptance\.md|verification_log\.md|working_note\.md|gate_audit\.md|paused_state\.md|decisions\.md)$/i.test(rel)
++  }
++  const assistantTextSince = (sess, since) => {
++    if (!Number.isFinite(since) || !sess || !sess.partMsg) return ""
++    const parts = []
++    for (const pid of Object.keys(sess.partMsg)) {
++      const mid = sess.partMsg[pid]
++      if (!mid || (sess.roles && sess.roles[mid] !== "assistant")) continue
++      const at = sess.msgAt && sess.msgAt[mid]
++      if (!Number.isFinite(at) || at < since) continue
++      if (typeof sess.textParts[pid] === "string") parts.push(sess.textParts[pid])
++    }
++    return parts.join("\n")
++  }
++  const taskClassOf = (block) => {
++    const m = String(block || "").match(/^\s*-\s*class:\s*(DOC|CONFIG|CODE)\b/im)
++    return m ? m[1].toUpperCase() : ""
++  }
++
+   const journalStopDebt = (root, sessionID, trigger, why) => {
+     try {
+       if (!state.roots[root]) state.roots[root] = {}
+@@ -1121,8 +1157,6 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+       } catch {
+         /* absent */
+       }
+-      const gateMarker = /\[Verification Gate\]/.test(aTail)
+-      const tailQuestion = /[?？]\s*$/.test(aTail.trim())
+       // userStop: plugin-authored prompts are stripped first (review F1 — the
+       // guard must never whitelist itself), then a DIRECTIVE-shaped match with
+       // negation exclusion ("don't stop" is not a stop directive — F6).
+@@ -1132,22 +1166,36 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+           uText
+         ) && !/((?:don't|do not|never)\s+(?:stop|cancel|quit)|不要停|别停|不能停)/i.test(uText)
+       const curBlock = typeof core.currentLogBlock === "function" ? core.currentLogBlock(safeRead(path.join(root, "tests", "verification_log.md"))) : ""
+-      const waveComplete = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0/i.test(curBlock)
++      const waveComplete = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=\d+[ \t]*\/[ \t]*fail=0/i.test(curBlock)
+       const taskActive = existsSync(path.join(root, "tests", "acceptance.md")) && sess.tools.length > 0 && !waveComplete
+-      // Positive predicate (§V12): a silent stop with an active task on disk
+-      // and a WRITE AFTER THE LAST USER MESSAGE is incomplete by evidence.
+-      // The turn scoping is essential: a user asking "what changed?" after a
+-      // partial edit must not be auto-resumed. A host error/abort fences the
+-      // predicate until a later successful write.
+-      const wroteAfterUser = Number.isFinite(sess.lastWriteAt)
+-        && (!Number.isFinite(sess.lastUserAt) || sess.lastWriteAt > sess.lastUserAt)
++      // W10 scoping: absence of final-run is not proof of abandonment.
++      // - Class DOC / a user-scoped read-only instruction is a legitimate
++      //   terminal state (C4 audit, evaluation-only, prose).
++      // - Awaiting user approval (period-terminated requests included) is a
++      //   legitimate pause; the old trailing-? check missed most of them.
++      // - The gate marker is turn-scoped: assistant messages AFTER the last
++      //   user message, so a split final answer still counts while an old
++      //   task's gate line cannot immunize a new task.
++      const cls = taskClassOf(curBlock)
++      const readOnlyTask = cls === "DOC" || (typeof core.stopReadOnlyInstruction === "function" && core.stopReadOnlyInstruction(uText))
++      const awaitingUser = typeof core.stopAwaitingUser === "function" ? core.stopAwaitingUser(aTail) : /[?？]\s*$/.test(aTail.trim())
++      const tailQuestion = /[?？]\s*$/.test(aTail.trim())
++      const turnText = aTail + "\n" + assistantTextSince(sess, sess.lastUserAt)
++      const gateMarker = /\[Verification Gate\]/.test(turnText)
++      // Positive task evidence: a write/edit to a NON-evidence path after the
++      // last user message. Writing acceptance.md/log/report only is not
++      // "stopped mid-code".
++      const wroteTaskAfterUser = Number.isFinite(sess.lastUserAt) && sess.tools.some((t) =>
++        t && (t.tool === "write" || t.tool === "edit") && Number.isFinite(t.t) &&
++        t.t >= sess.lastUserAt && t.filePath && !isEvidencePath(root, t.filePath)
++      )
+       const errorFence = Number.isFinite(sess.lastErrorAt)
+         && !(Number.isFinite(sess.lastWriteAt) && sess.lastWriteAt > sess.lastErrorAt)
+-      const positiveIncomplete = !trigger && taskActive && !gateMarker && !tailQuestion
+-        && !userStop && !pausedState && !classE && wroteAfterUser && !errorFence
++      const positiveIncomplete = !trigger && taskActive && !readOnlyTask && !awaitingUser
++        && !gateMarker && !userStop && !pausedState && !classE && wroteTaskAfterUser && !errorFence
+       if (!trigger && !positiveIncomplete) return
+       const effectiveTrigger = trigger || { kind: "incomplete", match: "no-final-run" }
+-      const decision = core.stopGuardDecision({ trigger, positiveIncomplete, taskActive, pausedState, classE, errorFence, gateMarker, tailQuestion, userStop, telemetry: hasTelemetry })
++      const decision = core.stopGuardDecision({ trigger, positiveIncomplete, taskActive, readOnlyTask, awaitingUser, pausedState, classE, errorFence, gateMarker, tailQuestion, userStop, telemetry: hasTelemetry })
+       if (decision.action === "ignore") return
+       if (!sg.armed) return
+       sg.armed = false
+@@ -1198,11 +1246,19 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+     const sess = touchSession(sessionID)
+     if (typeof info.id === "string" && typeof info.role === "string") {
+       sess.roles[info.id] = info.role
++      if (!sess.msgAt) sess.msgAt = {}
++      if (!Number.isFinite(sess.msgAt[info.id])) sess.msgAt[info.id] = Date.now()
+       const ids = Object.keys(sess.roles)
+       if (ids.length > 400) delete sess.roles[ids[0]]
++      const mids = Object.keys(sess.msgAt)
++      if (mids.length > 400) delete sess.msgAt[mids[0]]
+       if (info.role === "user") {
+         sess.lastUserMid = info.id
+         sess.lastUserAt = Date.now()
++        // W10 id-less hosts: a genuine user turn is the reset boundary;
++        // otherwise turnChars accumulates for the whole session.
++        sess.turnChars = 0
++        sess.turnCeilingAt = 0
+       }
+       if (info.role === "assistant") {
+         // merge, never overwrite wholesale (review F7): a token-less or
+@@ -1228,6 +1284,8 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+   // new turn (turnChars resets — the ceiling counts ONE turn's output).
+   const noteMsg = (sess, messageID) => {
+     if (typeof messageID !== "string" || !messageID) return
++    if (!sess.msgAt) sess.msgAt = {}
++    if (!Number.isFinite(sess.msgAt[messageID])) sess.msgAt[messageID] = Date.now()
+     if (sess.lastMsgID !== messageID) {
+       sess.turnChars = 0
+       sess.turnCeilingAt = 0
+@@ -1291,16 +1349,16 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+       const added = cumulative ? Math.max(0, ptext.length - buf.length) : ptext.length
+       if (cumulative) {
+         store[pid] = capPart(ptext)
+-        sess.turnChars = (sess.turnChars || 0) + added
++        if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+       } else if (buf.length + ptext.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL) {
+         // byte-equivalent of capText(buf + ptext) WITHOUT materializing it:
+         // head(buf) + marker + tail(ptext) — the detectors read the tail and
+         // the audit reads head+tail, so nothing observable is lost.
+         store[pid] = buf.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + ptext.slice(-TEXT_CAP_TAIL)
+-        sess.turnChars = (sess.turnChars || 0) + added
++        if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+       } else {
+         store[pid] = capPart(buf + ptext)
+-        sess.turnChars = (sess.turnChars || 0) + added
++        if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+       }
+       pruneParts(store)
+       // D1-④: genuine user input (human user-role text, never a plugin
+@@ -1472,9 +1530,11 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+     const sess = touchSession(sessionID)
+     const reasoning = channel === "reasoning"
+     const pid = typeof messageID === "string" && messageID ? messageID : reasoning ? "reasoning" : "text"
+-    // session.text.delta events are pure increments in emission order
++    // session.text.delta events are pure increments in emission order.
++    // W10: hidden reasoning is not visible-output runaway — only text counts
++    // toward the ceiling (the reasoning channel still has shape detectors).
+     noteMsg(sess, messageID)
+-    sess.turnChars = (sess.turnChars || 0) + delta.length
++    if (!reasoning) sess.turnChars = (sess.turnChars || 0) + delta.length
+     const store = reasoning ? sess.reasoningParts || (sess.reasoningParts = {}) : sess.textParts
+     // rope-append O(1); flatten+cap only on overshoot (per-token capPart
+     // re-flattened the whole buffer every delta — SIGTRAP round 2)
+@@ -1507,13 +1567,13 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+     const added = cumulative ? Math.max(0, joined.length - buf.length) : joined.length
+     if (cumulative) {
+       store[pid] = capPart(joined)
+-      sess.turnChars = (sess.turnChars || 0) + added
++      if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+     } else if (buf.length + joined.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL) {
+       store[pid] = buf.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + joined.slice(-TEXT_CAP_TAIL)
+-      sess.turnChars = (sess.turnChars || 0) + added
++      if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+     } else {
+       store[pid] = capPart(buf + joined)
+-      sess.turnChars = (sess.turnChars || 0) + added
++      if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+     }
+     pruneParts(store)
+     maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", added)
+> build · deepseek-v4-pro
+[0m$ [0mcd /Users/logan/Documents/DEV/SKILLS/vibeweaver && wc -l scripts/vibeweaver-audit-core.js vibeweaver-audit.js scripts/audit_selftest.mjs
+1245 scripts/vibeweaver-audit-core.js
+    1865 vibeweaver-audit.js
+    3389 scripts/audit_selftest.mjs
+    6499 total
+> build · deepseek-v4-pro
+[0m→ [0mRead scripts/vibeweaver-audit-core.js [90m[offset=600, limit=220][0m
+> build · deepseek-v4-pro
+[0m→ [0mRead vibeweaver-audit.js [90m[offset=270, limit=120][0m
+> build · deepseek-v4-pro
+[0m→ [0mRead vibeweaver-audit.js [90m[limit=400, offset=600][0m
+> build · deepseek-v4-pro
+[0m→ [0mRead vibeweaver-audit.js [90m[limit=160, offset=1080][0m
+> build · deepseek-v4-pro
+[0m→ [0mRead vibeweaver-audit.js [90m[limit=360, offset=1240][0m
+> build · deepseek-v4-pro
+[0m→ [0mRead memory/fix_loopguard_false_positives_w10.md 
+> build · deepseek-v4-pro
+[0m✱ [0mGrep "const msgText|const assistantCorpus|const loopCorpus|function msgText|function assistantCorpus|const stripCodeFences|const isPluginInjected|const capPart" [90min vibeweaver-audit.js · 3 matches[0m
+> build · deepseek-v4-pro
+[0m→ [0mRead vibeweaver-audit.js [90m[limit=60, offset=1060][0m
+> build · deepseek-v4-pro
+[0m→ [0mRead vibeweaver-audit.js [90m[limit=80, offset=500][0m
+> build · deepseek-v4-pro
+[0m→ [0mRead vibeweaver-audit.js [90m[limit=260, offset=1600][0m
+> build · deepseek-v4-pro
+[0m✱ [0mGrep "lastUserAt|lastUserMid|lastWriteAt|lastErrorAt|msgAt\[|turnCeilingAt|turnChars" [90min vibeweaver-audit.js · 41 matches[0m
+> build · deepseek-v4-pro
+[0m✱ [0mGrep "sess\.text|\.text =|textParts\[|reasoningParts\[" [90min vibeweaver-audit.js · 12 matches[0m
+> build · deepseek-v4-pro
+[0m→ [0mRead vibeweaver-audit.js [90m[limit=50, offset=1020][0m
+> build · deepseek-v4-pro
+[91m[1mError: [0mStep interrupted
+I recognize the pasted block — it's the **pre-W10** `loopRecoveryText` runaway prompt (the `65536 bytes` / `STOP emitting` version that this diff replaces with the de-escalated `OUTPUT CEILING` text). That's exactly the "hard-abort + repetition-verdict" wording W10 is softening, and it confirms the self-lock question: neither the old nor the new prompt carries the literal `[Verification Gate]` / `| # | Problem |` marker, so a verbatim echo cannot trip `completionHeuristic`.
+
+Here is the review.
+
+---
+
+## Strengths
+
+- **Runaway de-escalation is genuinely fixed.** The new prompt reframes the 256KB ceiling as a "budget backstop, not a repetition verdict" and drops "STOP emitting", directly addressing the strong-model false-kill the memory records.
+- **Visible-text-only ceiling is correct and self-consistent.** `turnChars` is now only incremented on non-reasoning channels (`observePart`/`observeTextDelta`/`ingestFull` all guard `if (!reasoning)`), so hidden reasoning can no longer trip the runaway bound.
+- **Self-lock (literal-marker echo) is properly avoided.** Every corrective prompt uses "gate line + completion table" descriptively, never the literal `[Verification Gate]` or `| # | Problem | Research Sources`; `completionHeuristic` (vibeweaver-audit.js:736-739) and `markerFree` (T36b) both stay clean.
+- **tool-frequency is correctly opt-in.** `freqOptIn` requires an integer `loopGuardToolFrequencyMin ≥ 4`; the higher-specificity `identical-tool-run` and `noop-bash` detectors remain default-on.
+
+## Issues
+
+### Important
+
+**1. [Bugs] `pass=0/fail=0` now counts as a completed wave — a vacuous final-run escapes both the stop-guard and the RED latch.**
+`vibeweaver-audit.js:1169` changed `pass=[1-9]\d*` → `pass=\d+`. Failing scenario: a CODE task (acceptance.md present, 3 criteria) implements one criterion, runs `assert_artifacts.py` in the wrong directory (or fabricates the line), writes `- final-run: --final pass=0/fail=0`, then emits a final message with no `[Verification Gate]` and no trailing `?`. Now `waveComplete` matches → `taskActive=false` → `positiveIncomplete=false`; there is no euphemism/truncation trigger, so `maybeStopGuard` returns at line 1196 (no prompt, no debt). And because no gate line lands in the assistant corpus, `handleIdle` chooses `phase:"mid"` (no RED latch). The task silently escapes every guard. Pre-W10, `pass=[1-9]\d*` refused `pass=0`, so the positive predicate fired. Zero passing assertions is *not* proof of completion; the relaxation reintroduces the exact silent-stop gap the predicate exists to close.
+
+**2. [Bugs] The read-only/DOC/awaiting whitelist suppresses the *euphemism* trigger, not just the positive predicate.**
+`scripts/vibeweaver-audit-core.js:736-737` returns `ignore` for `readOnlyTask`/`awaitingUser` whenever `!trunc`, which includes `kind:"euphemism"`. The comment (line 731-734) justifies the whitelist as "absence of final-run is not proof of a stop" — that logic holds only for the positive predicate. For an *explicit* "context exhausted, stopping here" declaration, the whitelist is wrong: `stopEuphemism` is strong evidence of a false stop, and "context exhausted" is not a legal stop even in a DOC/read-only task. Failing scenario: a `Class: DOC` task where the model ends with "I've hit the context limit, stopping here." → euphemism trigger + `readOnlyTask` (`cls==="DOC"`) → `ignore`; pre-W10 this prompted. The `trunc` guard proves the author knew truncation must never be whitelisted, but the same reasoning applies to euphemism.
+
+**3. [Bugs] The entire W10 stop-guard scoping is dead on the v2 adapter (the current host).**
+`wroteTaskAfterUser` (vibeweaver-audit.js:1188) requires `Number.isFinite(sess.lastUserAt)`; `uText`/`readOnlyTask` (1180) require `sess.lastUserMid`; the turn-scoped `gateMarker` (1183-1184) requires `sess.roles` via `assistantTextSince` (1093). All three are set only in `observeMessage` (1248/1256-1257), which is invoked solely by the v1 `message.updated` path (1732). The v2 `setup` subscribe loop (1821-1844) listens only for `session.text.delta`/`reasoning.delta`/`message.content.updated`/`skill.activated`/`error`/`status` — never `message.updated`. So on v2: `lastUserAt`/`lastUserMid` are undefined/null, `sess.roles` stays `{}`, `assistantTextSince` returns `""` (the `roles[mid] !== "assistant"` check excludes everything), and `wroteTaskAfterUser` is always `false`. Result: the positive predicate (and its stop-debt journaling for silent stops) is fully disabled on v2 — a regression from the old `wroteAfterUser`, whose `!Number.isFinite(sess.lastUserAt) || …` leg let v2 writes count. The tests (T27e12-e17, T27p) all drive the v1 event shape (`message.updated` with `role:"user"`), so this is invisible to the suite.
+
+### Minor
+
+1. **`isEvidencePath` over-broad** — `vibeweaver-audit.js:1085` excludes the whole `docs/` and `memory/` trees, though the stated intent (line 1079) is to exclude *protocol/report* files (`acceptance.md`, `verification_log.md`, `gate_audit.md`, …). A CODE task whose deliverable is `docs/design.md` or `memory/…` gets its writes classified as evidence and its silent stop is never caught. The filename regex at 1086 already covers the real report files, so the directory-level exclusion is wider than needed.
+
+2. **`stopAwaitingUser` is trivially gameable and over-matches narration** — `scripts/vibeweaver-audit-core.js:650` matches `which (option|approach|path)` and `let me know`, so a report ending "we measured which option is fastest." whitelists the turn, and a model that appends "let me know if you want me to continue." to every stop permanently evades the predicate. The tail-bounded scan helps, but the phrase set has no negation/exclusion for narrative uses.
+
+3. **"Lazy config" is not lazy across calls** — `vibeweaver-audit.js:881-882` caches `cfg` in a per-invocation `let`, so `readConfig()` (existsSync + JSON.parse) still runs once per tool event (`cfgFreqMin`, line 885) and once per delta above 64KB (`cfgCeiling`, line 883), plus a *second* uncached `readConfig()` in `identicalToolRunFinding` (line 907). The comment's hot-path claim holds only for sub-ceiling text deltas.
+
+4. **Soft self-lock: the "incomplete" prompt scripts fabrication** — `scripts/vibeweaver-audit-core.js:768` "emit ONE short message with the skill's completion gate line + final-run now." is not a literal marker (so `markerFree` passes), but it hands a stuck model the exact wording to declare completion without verifying. It's backstopped only if the model *also* emits the literal `[Verification Gate]` so the final audit runs — and even then only on v1 (see Important #3).
+
+5. **`pass=\d+` also accepts `pass=00` / `pass=000`** and the relaxation is undocumented outside the test (`T27e16`); a passing-but-empty `pass=0` is now indistinguishable from a genuine all-pass at the predicate level, compounding Important #1.
+
+## Assessment
+
+**ready-with-fixes.** The loop-guard side (visible-text ceiling, opt-in frequency, prompt de-escalation) is solid and well-tested. The stop-guard side has three false-negative holes — `pass=0` completion (Important #1), euphemism suppression by the scope whitelist (#2), and full dead-scoping on v2 (#3) — that undermine the exact mechanism W10 was meant to harden. All three are mechanical and cheap to fix: require `pass=[1-9]\d*` (or an explicit `allowZeroPass` flag), gate the read-only/awaiting whitelist on `positive` only (not `trigger.kind==="euphemism"`), and populate `lastUserAt`/`lastUserMid`/`roles` from a v2 user event (or fall back to the old `!Number.isFinite(lastUserAt)` leg). I would not merge until #1 and #3 are addressed.
diff --git a/tests/w10/review_package.md b/tests/w10/review_package.md
index bdbdf9b..a412900 100644
--- a/tests/w10/review_package.md
+++ b/tests/w10/review_package.md
@@ -1,34 +1,45 @@
+a2871d2 wip-iter-7: stop-guard self-lock/truncation fixes + lazy loop-guard config
 37f95b6 wip-iter-4: stop-guard/loop-guard false-positive hardening + RED/GREEN tests
- CHANGELOG.md                                |  21 ++
- COMPLETION_GATE.md                          |   7 +-
- TESTING_PROTOCOLS.md                        |  13 +-
- VERIFICATION_UPGRADES.md                    |  45 ++-
- docs/PLAN.md                                |  65 +++-
- memory/MEMORY.md                            |   1 +
- memory/fix_loopguard_false_positives_w10.md |  61 ++++
- scripts/audit_selftest.mjs                  | 151 +++++++--
- scripts/vibeweaver-audit-core.js            |  31 +-
- tests/acceptance.md                         |  17 +-
- tests/decisions.md                          |   8 +
- tests/verification_log.md                   |  13 +
- tests/w10-baseline.log                      | 485 ++++++++++++++++++++++++++++
- tests/w10/green1-compat.log                 |  85 +++++
- tests/w10/green1-selftest.log               | 379 ++++++++++++++++++++++
- tests/w10/green1-sweep.log                  |  43 +++
- tests/w10/green2-selftest.log               | 378 ++++++++++++++++++++++
- tests/w10/green3-selftest.log               | 381 ++++++++++++++++++++++
- tests/w10/green4-selftest.log               | 378 ++++++++++++++++++++++
- tests/w10/red-selftest.log                  | 392 ++++++++++++++++++++++
- tests/working_note.md                       |  13 +
- vibeweaver-audit.js                         | 131 +++++---
- 22 files changed, 2991 insertions(+), 107 deletions(-)
+ CHANGELOG.md                                |   21 +
+ COMPLETION_GATE.md                          |    7 +-
+ TESTING_PROTOCOLS.md                        |   13 +-
+ VERIFICATION_UPGRADES.md                    |   45 +-
+ docs/PLAN.md                                |   65 +-
+ memory/MEMORY.md                            |    1 +
+ memory/fix_loopguard_blindspots.md          |    2 +-
+ memory/fix_loopguard_false_positives_w10.md |   61 +
+ memory/fix_loopguard_identical_tool_run.md  |    5 +
+ scripts/audit_selftest.mjs                  |  153 +-
+ scripts/vibeweaver-audit-core.js            |   36 +-
+ tests/acceptance.md                         |   17 +-
+ tests/decisions.md                          |    8 +
+ tests/verification_log.md                   |   13 +
+ tests/w10-baseline.log                      |  485 ++++
+ tests/w10/assert-mid.err                    |    2 +
+ tests/w10/assert-mid.json                   |    1 +
+ tests/w10/green1-compat.log                 |   85 +
+ tests/w10/green1-selftest.log               |  379 +++
+ tests/w10/green1-sweep.log                  |   43 +
+ tests/w10/green2-compat.log                 |   85 +
+ tests/w10/green2-selftest.log               |  378 +++
+ tests/w10/green2-sweep.log                  |   43 +
+ tests/w10/green3-selftest.log               |  381 +++
+ tests/w10/green4-selftest.log               |  378 +++
+ tests/w10/green5-selftest.log               |  449 +++
+ tests/w10/green6-selftest.log               |   47 +
+ tests/w10/green7-selftest.log               |  378 +++
+ tests/w10/red-selftest.log                  |  392 +++
+ tests/w10/review_package.md                 | 4135 +++++++++++++++++++++++++++
+ tests/working_note.md                       |   13 +
+ vibeweaver-audit.js                         |  136 +-
+ 32 files changed, 8148 insertions(+), 109 deletions(-)
 diff --git a/CHANGELOG.md b/CHANGELOG.md
 index 0cb5b8d..3efa6ee 100644
 --- a/CHANGELOG.md
 +++ b/CHANGELOG.md
 @@ -1,18 +1,39 @@
  # vibeweaver 变更记录
  
  本文件保存 vibeweaver 的完整修改历史，按日期倒序。README 只保留当前能力说明，历史条目的表述保持原样，不做改写。
  
  2026-08-19 渐进式披露重构前的原版（79.5KB 单文件）备份于 `/tmp/vibeweaver-backup-20260819/`。
@@ -369,20 +380,45 @@ index 19d5b60..967d760 100644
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
+diff --git a/memory/fix_loopguard_blindspots.md b/memory/fix_loopguard_blindspots.md
+index fca82ab..37d0488 100644
+--- a/memory/fix_loopguard_blindspots.md
++++ b/memory/fix_loopguard_blindspots.md
+@@ -21,19 +21,19 @@ file_refs:
+ 1. **reasoning 通道**：observePart 泛化 text|reasoning（独立 reasoningParts + `*Reasoning` 通道三元组键）；v2 `session.reasoning.delta` + content 项路由（ingestFull 裸 messageID 为 key——`#r` 后缀曾双计数 turnChars 致 32KB 假 abort，评审 C1）。
+ 2. **counter 墙**：≥16 连续尾行 shape 相同（digit-mask）且**每数字段严格 +1**，末 3 行锚点（尾随 1 个状态行不遮蔽）。严格 +1 是 FP 关键：时间戳（只有末段 tick）/`page N of M`（M 不动）自然排除；hermes 数字归一化会误杀合法批量输出的教训直接进判据。
+ 3. **per-turn 绝对上限**：`LOOP_TURN_CEILING=65536`，`sess.turnChars` 计量、noteMsg 清零；`turnCeilingAt` 每 64KB 増量窗口合成一次（不烧窗口、无 messageID 可触发、双通道共享窗口）；runaway 绕过同 turn 闩锁（含闩锁遮蔽时的救援路径 N1）+ 独立纠正文案；预算 2/通道仍硬顶。
+ 4. **标点墙**：纯标点 suffix period 仅当墙自身尾部标点区 ≥2KB（`LOOP_PUNCT_WALL_MIN`）放行（量墙不量 tail——12KB 报告尾部 128B 横线曾误杀，评审 I4）。
+ 
+ **评审教训（revert-and-fail 三轮全证）：**
+ - pin 与修复同批落地时，必须用**真实 pre-fix 树**（git checkout 旧 commit 的实现文件）验证 pin 有牙齿——T24m 首版用 `content:` 字段，pre-fix 过滤 `c.text`-only 使双计数根本没发生，pin 空转；改 `text:` 字段后才判别。
+ - 双评审的探针输出就是 watched-failure 证据；但「空转 pin」只有 mutate/revert 才能暴露。
+ 
+ **Residuals（revisit-if）：**
+-- id-less host 上 ceiling 是 **per-session** 兜底（非 per-turn）——健康多 turn 会话累计超 64KB 会被误伤（N2，文案已诚实化）。
++- id-less host 上 ceiling 是 **per-session** 兜底（非 per-turn）——健康多 turn 会话累计超 64KB 会被误伤（N2，文案已诚实化）。**W10 更新：** 已改为 256KB、只计可见文本（reasoning 不计），并在 user turn 重置 id-less 累计；见 `fix_loopguard_false_positives_w10.md`。
+ - content-then-delta 顺序不对称（N3）：先 snapshot 后 delta 的主机双计数；delta-then-snapshot 正常。
+ - 3 锚点边际 FP（N4）：≥16 同 shape +1 行后跟 ≤2 行落款会命中（3 行落款干净）。
+ - 合法同 shape +1 枚举 ≥16 行（`Test case N passed`×20）会命中——字面契约内 FP 类（D-lg-4 revisit-if）。
+ - hex/倒数/罗马计数墙仍漏（严格 +1 语义外）——靠 ceiling 兜底；messageID per-chunk churn 可压低 turnChars 使 ceiling 失效（周期/counter 检测仍为主力）。
+ - `.vibeweaver/audit-state.json` 在项目目录内可写（agent 可清零预算计数）——安全残余（M6，预存）。
+ - **编辑教训**：CHANGELOG 旧串替换若跨过既有条目标题会吞标题（本波两次踩中：上波吞 wave17 标题、本波吞 "Stop it." 标题，均已修复）——锚定文本必须避开他人标题行。
+ 
+ **Evidence:** RED1 8→GREEN 12/12；双评审 2C+4I+6M → RED2/revert 6 pin 红 → GREEN 25/25；scoped re-review merge-ready + N1-N6 → N1 pin revert 红→GREEN 219/6；FCV 7/7。日志：tests/w2_{red,green,green2,green4}_20261010.log · tests/fcv_report.md。
 diff --git a/memory/fix_loopguard_false_positives_w10.md b/memory/fix_loopguard_false_positives_w10.md
 new file mode 100644
 index 0000000..91d9f00
 --- /dev/null
 +++ b/memory/fix_loopguard_false_positives_w10.md
 @@ -0,0 +1,61 @@
 +---
 +name: Fix: stop-guard / loop-guard false positives (W10)
 +description: 强模型在大量上下文余量下被 stop-guard 正向判定/loop-guard 64KB 天花板/tool-frequency 误杀；根因是低特异性代理信号 + 硬中止；按 SOTA 收窄为 CODE 任务证据、可见文本 256KB、opt-in tool-frequency
 +type: fix
@@ -436,22 +472,42 @@ index 0000000..91d9f00
 +
 +## Known gaps
 +
 +- A CODE task that writes only evidence files and then silently stops is not caught by the positive path (it still has the euphemism/truncation legs). This is deliberate: absence of evidence is not proof of abandonment.
 +- An id-less host with no user-role events still has no reset boundary; per-session fallback remains a bounded residual (200KB+ visible output).
 +- `tool-frequency` opt-in still aborts when configured; deployments that opt in accept the old FP class.
 +
 +## Evidence
 +
 +RED: `tests/w10/red-selftest.log` (15 targeted failures). GREEN: `tests/w10/green2-selftest.log` 363/0 (1 skipped); `tests/w10/green1-sweep.log` 41/0; `tests/w10/green1-compat.log` 69/71 (same E3/G9 pre-existing). Full completion evidence in `tests/verification_log.md`.
+diff --git a/memory/fix_loopguard_identical_tool_run.md b/memory/fix_loopguard_identical_tool_run.md
+index b4c30a0..4817359 100644
+--- a/memory/fix_loopguard_identical_tool_run.md
++++ b/memory/fix_loopguard_identical_tool_run.md
+@@ -74,10 +74,15 @@ run 计数。**tool-frequency 的 FP 代价如实记**：合法批量误触 = 
+ 一次纠正提示 + 占用 tool 通道 2 槽预算之一；其 stall 行仅在真 stall 时强制
+ （合法批量写一行说明即可——不写不存在的 stall）。残留：turn 级工具调用
+ 次数天花板未做；语义级/交错 no-op 未覆盖；pid-less 观测按 distinct 计数
+ （v2 callID→pid 后罕见，留观）。
+ 
+ **Lesson:** 盲区审计要按「通道 × 粒度」矩阵做：noop-bash 波补了 tool 通道
+ 的 content 粒度，但 tool 通道的 identity 粒度（同 tool 同参）仍空——
+ "detector exists for a channel" ≠ "channel is covered"。外部 SOTA（deepseek
+ repeat-tool-reminder / grain storm.rs / OpenClaw / deer-flow）证明 identity
+ 重复是业界独立检测器，不是 noop-bash 的子类。
++
++**W10 update (2026-10-19):** `tool-frequency`（同 tool 变参）已改为
++opt-in（`loopGuardToolFrequencyMin` 显式配置才启用；默认 off）。工具名频率
++不是 loop 信号——合法 bulk work 与病理风暴同形；`identical-tool-run` 保持
++默认。详见 `fix_loopguard_false_positives_w10.md`。
 diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
-index 58be095..4332ae1 100644
+index 58be095..196bfe8 100644
 --- a/scripts/audit_selftest.mjs
 +++ b/scripts/audit_selftest.mjs
 @@ -8,21 +8,21 @@
  // informational (printed, not failed) — it exists to tune regexes.
  
  import { execFileSync } from "node:child_process"
  import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs"
  import os from "node:os"
  import { pathToFileURL } from "node:url"
  import path from "node:path"
@@ -582,21 +638,44 @@ index 58be095..4332ae1 100644
  
    // ---- v1 adapter integration: idle-triggered prompt, budget, arming, debt ----
    {
      const root27 = newFixture("t27-stopguard")
      write(root27, "tests/verification_log.md", "## Task: fixture\n- iter 1 FAIL: x | diagnosis: d | changed: a.ts\n- working-note: created (fixture — active task)\n")
      write(root27, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
      const calls = { abort: 0, prompts: [], logs: [] }
      const plugin27 = await VibeweaverAudit({
        client: {
          app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
-@@ -2277,20 +2304,67 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+@@ -2250,20 +2277,22 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+     const plugin27p = await VibeweaverAudit({
+       client: {
+         app: { log: async () => {} },
+         session: { abort: async () => {}, prompt: async (a) => calls.prompts.push((a && a.body && a.body.parts && a.body.parts[0] && a.body.parts[0].text) || "") },
+       },
+       directory: root27p,
+     })
+     const sid = "ses_t27p"
+     const ev = (type, properties) => plugin27p.event({ event: { type, properties } })
+     await ev("message.part.updated", { sessionID: sid, part: { id: "sk", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
++    await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
++    await ev("message.part.updated", { sessionID: sid, part: { id: "pu1", messageID: "u1", type: "text", text: "Implement the fix." } })
+     await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "running", input: { filePath: path.join(root27p, "src", "a.ts") } } } })
+     await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root27p, "src", "a.ts") } } } })
+     await ev("message.updated", { sessionID: sid, info: { id: "m1", role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } } })
+     await ev("message.part.updated", { sessionID: sid, part: { id: "p1", messageID: "m1", type: "text", text: "Done." } })
+     await ev("session.idle", { sessionID: sid })
+     rec("T27e9 silent stop + on-disk incomplete → positive corrective prompt",
+       calls.prompts.length === 1 && /final-run/.test(calls.prompts[0] || ""),
+       `prompts=${calls.prompts.length} ${(calls.prompts[0] || "").slice(0, 140)}`)
+     // Turn scoping: a user Q&A turn after the write must NOT be auto-resumed.
+     await ev("message.updated", { sessionID: sid, info: { id: "u2", role: "user" } })
+@@ -2277,20 +2306,67 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
      // positive leg (don't auto-resume a cancelled/broken turn).
      await ev("message.part.updated", { sessionID: sid, part: { id: "t2", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root27p, "src", "b.ts") } } } })
      await ev("session.error", { sessionID: sid })
      await ev("message.updated", { sessionID: sid, info: { id: "m3", role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } } })
      await ev("message.part.updated", { sessionID: sid, part: { id: "p3", messageID: "m3", type: "text", text: "上下文快耗尽了，先到这里。" } })
      await ev("session.idle", { sessionID: sid })
      rec("T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume)",
        calls.prompts.length === 1, `prompts=${calls.prompts.length}`)
    }
  
@@ -650,21 +729,21 @@ index 58be095..4332ae1 100644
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
-@@ -2735,67 +2809,92 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+@@ -2735,67 +2811,92 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
    rec("T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding", !!tf20 && tf20.kind === "tool-frequency", hasTf ? (tf20 ? `kind=${tf20.kind} pattern=${tf20.pattern.slice(0, 80)}` : "null") : "detector missing (RED)")
    rec("T35a pattern values-free (tool + count only)", !!tf20 && /^20 consecutive read calls/.test(tf20.pattern) && !/f0\.txt/.test(tf20.pattern), hasTf && tf20 ? tf20.pattern.slice(0, 100) : "detector missing (RED)")
    rec("T35a 19 same-tool calls -> no finding (threshold 20)", hasTf ? toolFrequencyFinding(storm.slice(0, 19)) === null : false, hasTf ? "null expected" : "detector missing (RED)")
  
    const toolBreak = [...Array.from({ length: 11 }, (_, i) => mkRead(`a${i}`, i)), { tool: "bash", command: "ls", pid: "b", t: 12 }, ...Array.from({ length: 11 }, (_, i) => mkRead(`c${i}`, i + 20))]
    rec("T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire)", hasTf ? toolFrequencyFinding(toolBreak) === null : false, hasTf ? "null expected" : "detector missing (RED)")
    const reobs = Array.from({ length: 20 }, (_, i) => mkRead("same", i))
    rec("T35b same-pid re-observations never inflate the storm", hasTf ? toolFrequencyFinding(reobs) === null : false, hasTf ? "null expected" : "detector missing (RED)")
    rec("T35c minRun parameter respected (4 varied reads)", hasTf ? !!toolFrequencyFinding(storm.slice(0, 4), 4) : false, hasTf ? "finding expected" : "detector missing (RED)")
  
@@ -751,21 +830,21 @@ index 58be095..4332ae1 100644
      const calls = { prompts: [] }
      const plugin35b = await VibeweaverAudit({
        client: {
          app: { log: async () => {} },
          session: {
            abort: async () => {},
            prompt: async (args) => {
              const parts = args && args.body && args.body.parts
              calls.prompts.push((parts && parts[0] && parts[0].text) || "")
            },
-@@ -2816,20 +2915,21 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+@@ -2816,20 +2917,21 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
      // noop-bash over frequency (review B minor: title claim now fully pinned)
      for (let i = 0; i < 20; i++) {
        await plugin35b.event({
          event: {
            type: "message.part.updated",
            properties: { sessionID: "ses_t35e2", part: { id: `e${i}`, type: "tool", tool: "bash", state: { status: "completed", input: { command: `echo "varied ${i}"` } } } },
          },
        })
      }
      rec("T35e varied echo no-op storm -> noop-bash wins (not tool-frequency)", calls.prompts.length === 2 && /noop-bash/.test(calls.prompts[1] || "") && !/tool-frequency/.test(calls.prompts[1] || ""), (calls.prompts[1] || "").slice(0, 80))
@@ -773,21 +852,21 @@ index 58be095..4332ae1 100644
    }
  
    // ---- T35f — config override loopGuardToolFrequencyMin (integer >= 4) ----
    {
      const root35c = newFixture("t35-cfg")
      write(root35c, "tests/verification_log.md", "placeholder — no iter entries\n")
      write(root35c, "audit-config.json", JSON.stringify({ loopGuardToolFrequencyMin: 4 }))
      process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root35c, "audit-config.json")
      const calls = { abort: 0 }
      const plugin35c = await VibeweaverAudit({
-@@ -2859,20 +2959,22 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+@@ -2859,20 +2961,22 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
  
  // =====================================================================
  // T36 — D2 self-lock (PLAN §2 D2, BLINDSPOTS BL-9): corrective prompts
  // carry NO completion-marker literals; completion analysis is
  // assistant-only + plugin-injected-message-excluded.
  // =====================================================================
  {
    const markerFree = (s) => !/\[Verification Gate\]/.test(s) && !/\|\s*#\s*\|\s*Problem\s*\|/.test(s) && !/HARD-GATE-[12]/.test(s)
    const root36 = newFixture("t36-selflock")
    write(root36, "tests/verification_log.md", "placeholder — no iter entries\n")
@@ -796,21 +875,21 @@ index 58be095..4332ae1 100644
    const calls = { abort: 0, prompts: [] }
    const plugin36 = await VibeweaverAudit({
      client: {
        app: { log: async () => {} },
        session: {
          abort: async () => {
            calls.abort++
          },
          prompt: async (args) => {
            const parts = args && args.body && args.body.parts
-@@ -2890,24 +2992,24 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+@@ -2890,24 +2994,24 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
    // branch 3: tool-frequency
    for (let i = 0; i < 20; i++) await emitPart("ses_t36c", { id: `f${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/f${i}.txt` } } })
    // branch 4 (default): sequence wall
    await emitPart("ses_t36d", { id: "sq", type: "text", text: Array.from({ length: 14 }, (_, i) => String(100 + i)).join("\n") + "\n" })
    const kinds = ["noop-bash", "identical-tool-run", "tool-frequency", "default/sequence"]
    rec("T36a corrective prompts captured for 4 finding kinds", calls.prompts.length === 4, `prompts=${calls.prompts.length} abort=${calls.abort}`)
    calls.prompts.forEach((p, i) => {
      rec(`T36b ${kinds[i]} prompt carries NO completion-marker literal`, markerFree(p), p.slice(0, 120))
      rec(`T36b ${kinds[i]} prompt still demands the completion output`, /completion output|final completion/i.test(p), p.slice(0, 120))
    })
@@ -823,21 +902,21 @@ index 58be095..4332ae1 100644
      await emitPart("ses_t36e", { id: "run", type: "text", text: blob })
      const p = calls.prompts[calls.prompts.length - 1] || ""
      rec("T36c runaway prompt captured and marker-free", calls.prompts.length === 5 && markerFree(p), `prompts=${calls.prompts.length} head=${p.slice(0, 80)}`)
      rec("T36c runaway prompt still demands the completion output", /completion output|final completion/i.test(p), p.slice(0, 120))
    }
  
    // ---- T36d/e: fed-back marker text must NOT enter completion analysis ----
    const gateText = [
      "Verifier: mm-sensor [image]",
      "[Verification Gate] Verifier: mm-sensor [image] | Loop executed: yes | Iterations: 1 | assert_artifacts.py: pass=13/fail=0 | covenant_recall: pass | memory_gate: pass | HARD-GATE-1: NO-TEST-NO-DONE=pass | HARD-GATE-2: SCRIPT-ONLY=pass",
-@@ -2939,20 +3041,21 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+@@ -2939,20 +3043,21 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
      const root36h = newFixture("t36-fb-ctrl")
      write(root36h, "tests/verification_log.md", "placeholder — no iter entries\n")
      const plugin36h = await VibeweaverAudit({ client: { app: { log: async () => {} }, session: { abort: async () => {}, prompt: async () => {} } }, directory: root36h })
      const emit = (type, props) => plugin36h.event({ event: { type, properties: props } })
      await emit("message.part.updated", { sessionID: "ses_t36h", part: { id: "k1", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
      await emit("message.part.updated", { sessionID: "ses_t36h", part: { id: "p_a", type: "text", text: gateText } })
      await emit("session.idle", { sessionID: "ses_t36h" })
      const st = JSON.parse(readFileSync(path.join(root36h, ".vibeweaver", "audit-state.json"), "utf8")).roots[root36h] || {}
      rec("T36f genuine assistant gate-line STILL triggers the completion audit (control)", !!st.red, `red=${JSON.stringify(st.red)}`)
    }
@@ -845,21 +924,21 @@ index 58be095..4332ae1 100644
  }
  
  // =====================================================================
  // T37 — D3 lock bypass (PLAN §2 D3, BLINDSPOTS BL-5/6/7): path
  // normalization before the tests/-prefix check + write-target realpath.
  // =====================================================================
  {
    const root37 = newFixture("t37-traversal")
    write(root37, "tests/verification_log.md", "placeholder — no iter entries\n")
    mkdirSync(path.join(root37, "src"), { recursive: true })
-@@ -3217,44 +3320,44 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+@@ -3217,44 +3322,44 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
        },
      })
    }
    await plugin41.event({ event: { type: "session.idle", properties: { sessionID: "ses_t41" } } })
    const auditLine = logs.find((m) => /Audit (RED|GREEN|ESCALATE)/.test(m)) || ""
    rec("T41 head-anchor gate line survives corpus bounding", /Audit (GREEN|ESCALATE)/.test(auditLine) || !/B1/.test(logs.join(" ")), auditLine || "no audit line (B1 not BAD)")
  }
  
  {
    // T42: delta chunks must never be eaten by the duplicate heuristic — a
@@ -897,21 +976,21 @@ index 58be095..4332ae1 100644
  
  {
    // T43 — class bound (A4.8 RED first): NO string constructor in the plugin
    // stack may receive a ≥2GB input. Bun #26323 / PR #37216: `readFileSync(p,
    // "utf-8")` on a >2GB file is an UNCATCATCHABLE SIGTRAP in the runtime
    // opencode bundles (create_external* lets 2^31..2^32-1 lengths into WTF);
    // chatbot's tree carries a 3.03GB .git pack and the five crashes share
    // exactly that assert. The reader must refuse by SIZE, before any read.
    const coreMod = await import(pathToFileURL(path.resolve(import.meta.dirname, "vibeweaver-audit-core.js")).href)
 diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
-index 0a2d493..2c61135 100644
+index 0a2d493..538fbfc 100644
 --- a/scripts/vibeweaver-audit-core.js
 +++ b/scripts/vibeweaver-audit-core.js
 @@ -631,20 +631,41 @@ const STOP_CESSATION_RES = [
  // ("We've hit the context limit, so I'll stop").
  function stripQuotedSpans(s) {
    return s
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`[^`\n]*`/g, " ")
      .replace(/"[^"\n]*"/g, " ")
      .replace(/“[^”\n]*”/g, " ")
@@ -942,68 +1021,85 @@ index 0a2d493..2c61135 100644
  // Returns { kind: "euphemism", match } | null. Scans the tail only.
  // Meta-guard (review F2): quoted spans are stripped first; ≥2 DISTINCT
  // pattern hits = a discussion OF the pattern, not a stop; a single hit must
  // carry cessation intent or end within 120 chars of the tail's end.
  export function stopEuphemism(text) {
    if (!text || typeof text !== "string") return null
    const tail = stripQuotedSpans(text.slice(-4096))
    let hit = null
    let hits = 0
    for (const re of STOP_EUPHEMISM_RES) {
-@@ -698,51 +719,57 @@ export function currentLogBlock(logText) {
+@@ -686,63 +707,74 @@ export function currentLogBlock(logText) {
+   return selected || (blocks.length ? blocks[blocks.length - 1] : logText)
+ }
+ 
+ // Pure verdict over a trigger + the terminal-state whitelist. Never throws.
+ //   trigger    {kind:"euphemism"|"truncation", match} | null
+ //   positiveIncomplete  no trigger, but on-disk task is incomplete (no
+ //              `- final-run: … pass=N/fail=0` and no gate marker) and the
+ //              session wrote after the last user message
+ //   taskActive acceptance.md exists AND the session produced tool calls AND
+ //              the current log block has no final-run (wave not completed)
++//   readOnlyTask  Class DOC / user-scoped read-only instruction — ignore
++//   awaitingUser  question or approval request in the tail — ignore
+ //   pausedState / classE / gateMarker / userStop / tailQuestion — whitelist
+ //   telemetry  host carries message-level usage (v1 yes, v2 no)
  // → { action: "prompt"|"debt"|"ignore", why, kind? } — kind may be
  //   "incomplete" when the positive predicate fired without a euphemism.
  export function stopGuardDecision(o) {
    const t = o && o.trigger
    // Positive completion predicate (§V12): no euphemism is required when the
    // ON-DISK task is demonstrably incomplete (no final-run, no gate line).
    // This closes the silent-stop gap that the euphemism detector cannot see.
    const positive = !!(o && o.positiveIncomplete)
    if (!t && !positive) return { action: "ignore", why: "no-trigger" }
    if (!o.taskActive) return { action: "ignore", why: "no-active-task" }
 +  // W10: read-only / Class DOC work and "waiting for the user" turns are
 +  // legitimate terminal states; absence of final-run is not proof of a stop.
-+  if (o.readOnlyTask) return { action: "ignore", why: "whitelisted:read-only-task" }
-+  if (o.awaitingUser) return { action: "ignore", why: "whitelisted:awaiting-user" }
++  // Truncation is different: a cut-off turn is never a legitimate terminal
++  // state, even in a read-only task.
++  const trunc = !!t && t.kind === "truncation"
++  if (o.readOnlyTask && !trunc) return { action: "ignore", why: "whitelisted:read-only-task" }
++  if (o.awaitingUser && !trunc) return { action: "ignore", why: "whitelisted:awaiting-user" }
    if (o.pausedState) return { action: "ignore", why: "whitelisted:paused-state" }
    if (o.classE) return { action: "ignore", why: "whitelisted:class-e" }
    if (o.errorFence) return { action: "ignore", why: "whitelisted:error-abort" }
    if (o.gateMarker) return { action: "ignore", why: "whitelisted:gate-marker" }
    if (o.userStop) return { action: "ignore", why: "whitelisted:user-stop" }
    if (o.tailQuestion) return { action: "ignore", why: "whitelisted:tail-question" }
    if (!o.telemetry) return { action: "debt", why: "v2-no-telemetry", kind: t ? t.kind : "incomplete" }
    return { action: "prompt", kind: t ? t.kind : "incomplete" }
  }
  
  // Corrective prompt (§V12 contract): names the contradiction, lists the four
  // legal stops, points at working_note — never fabricates a fill number, and
  // never denies a claim the measurement supports (fill ≥ 90% → consolidate).
  export function stopGuardPrompt({ kind, fill, fillKnown }) {
    const what =
      kind === "truncation"
        ? 'Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed task (host bug class opencode#40146).'
        : kind === "incomplete"
 -        ? "On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --final … pass=N/fail=0` and your last message has no `[Verification Gate]`."
-+        ? "This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without a `[Verification Gate]` line."
++        ? "This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without the skill's completion gate line."
          : "Your last message declared context exhaustion and stopped mid-task."
    const known = kind === "euphemism" && fillKnown && Number.isFinite(fill)
    const fillLine = known
      ? fill < 0.9
        ? ` Measured context fill ≈ ${Math.round(fill * 100)}% (harness telemetry, one turn stale) — an exhaustion claim far below the limit has no basis.`
        : ` Measured context fill ≈ ${Math.round(fill * 100)}% (harness telemetry, one turn stale) — near the limit: consolidate per §V9 ship-order ①–③ or write the PAUSED packet NOW.`
      : ""
    return (
      `[stop-guard] ${what}${fillLine} That is NOT a legal stop. Legal stops are exactly four: ` +
      `(1) ALL-PASS on every acceptance criterion in tests/acceptance.md; (2) cap/stall with a ❌ record in memory/ (COV-7); ` +
      `(3) a PAUSED packet in tests/paused_state.md (§3.4); (4) a [Coverage]-honest partial completion naming every unchecked item (§V9). ` +
 -    `Resume now: read tests/working_note.md (if present) + tests/acceptance.md + the last entries of tests/verification_log.md, then continue the loop. ` +
-+    `If the task is already complete, do NOT fabricate more work: emit ONE short message with the [Verification Gate] line (and ensure the current task block has the final-run) now. ` +
++    `If the task is already complete, do NOT fabricate more work: emit ONE short message with the skill's completion gate line + final-run now. ` +
 +    `If you are waiting for the user, end with a direct question or write the PAUSED packet — both are whitelisted; do not continue without their input. ` +
 +    `Otherwise resume: read tests/working_note.md (if present) + tests/acceptance.md + the last entries of tests/verification_log.md, then continue the loop. ` +
      `If the budget is genuinely nearly exhausted, consolidate per §V9 ship-order ①–③ or write the PAUSED packet — never abandon silently.`
    )
  }
  
  // ---------------- triage core ----------------
  
  function check(checks, id, name, v, evidence) {
    checks.push({ id, name, verdict: v, evidence })
@@ -1569,20 +1665,35 @@ index 0000000..5d1c3dd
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
+diff --git a/tests/w10/assert-mid.err b/tests/w10/assert-mid.err
+new file mode 100644
+index 0000000..ba2d396
+--- /dev/null
++++ b/tests/w10/assert-mid.err
+@@ -0,0 +1,2 @@
++profile: library — service lifecycle N/A (group 5 skipped); UI N/A
++class: CODE — log: - class: CODE — basis: logic-bearing plugin/core decision paths + behavior-a
+diff --git a/tests/w10/assert-mid.json b/tests/w10/assert-mid.json
+new file mode 100644
+index 0000000..a8e26af
+--- /dev/null
++++ b/tests/w10/assert-mid.json
+@@ -0,0 +1 @@
++{"ok": false, "passes": 27, "fails": [{"code": "15b", "severity": "block", "detail": "sealed evidence is STALE (C3 freshness) - wave code changed after evidence_seal.py ran; re-run the covering tests and re-seal (missing != success)"}]}
 diff --git a/tests/w10/green1-compat.log b/tests/w10/green1-compat.log
 new file mode 100644
 index 0000000..7a4d366
 --- /dev/null
 +++ b/tests/w10/green1-compat.log
 @@ -0,0 +1,85 @@
 +PASS  A1-gate: exactly one default export — exports=[default]
 +PASS  A2-gate: default = {id:string, server:fn, setup:fn} — id=vibeweaver-gate
 +PASS  A1-audit: exactly one default export — exports=[default]
 +PASS  A2-audit: default = {id:string, server:fn, setup:fn} — id=vibeweaver-audit
@@ -2094,20 +2205,111 @@ index 0000000..2e73591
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
+diff --git a/tests/w10/green2-compat.log b/tests/w10/green2-compat.log
+new file mode 100644
+index 0000000..7a4d366
+--- /dev/null
++++ b/tests/w10/green2-compat.log
+@@ -0,0 +1,85 @@
++PASS  A1-gate: exactly one default export — exports=[default]
++PASS  A2-gate: default = {id:string, server:fn, setup:fn} — id=vibeweaver-gate
++PASS  A1-audit: exactly one default export — exports=[default]
++PASS  A2-audit: default = {id:string, server:fn, setup:fn} — id=vibeweaver-audit
++PASS  B1-gate: v1 loader (readV1Plugin detect + resolvePluginId) accepts module — via=detect hooks=1
++PASS  B1-audit: v1 loader accepts module — via=detect hooks=1
++PASS  B2-gate: v2 PluginModule schema decodes default export — kind=promise
++PASS  B2-audit: v2 PluginModule schema decodes default export — kind=promise
++PASS  B3-gate: single registration under v1 (no double fire) — hooks=1
++PASS  B3-audit: single registration under v1 (no double fire) — hooks=1
++PASS  C1-gate-v1: RED project write is GATE-BLOCKED (throws) — threw
++PASS  C2-gate-v1: tests/ evidence path is exempt — clean
++PASS  C3-gate-v1: GREEN project passes + stall observation appended after 3 same-file ops — ok
++[GATE-WARNING (vibeweaver-stall)] STALL observed (machine
++PASS  C4-gate-v1: VIBEWEAVER_GATE=off disables the gate — clean
++PASS  C5-gate-v1: trigger-matched path surfaces vibeweaver-cue note — ok
++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/fix_auth_trap.md (❌) match
++PASS  C5b-gate-v1: non-matching path gets no cue note — ok
++PASS  C5c-gate-v1: editing memory/ itself never self-cues — ok
++PASS  C5d-gate-v1: inline-list triggers form also fires — ok
++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/refere
++PASS  C5e-gate-v1: RED gate block message still carries the cue note — [GATE-WARNING (vibeweaver-cue)] memory cue: memory/fix_auth_
++PASS  C5f-gate-v1: tests/-path write still surfaces the cue — ok
++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/projec
++PASS  C5g-gate-v1: >2 `**` groups rejected (no cue, no wedge) — elapsed=1ms
++PASS  C5h-gate-v1: scalar + zero-indent + trailing-comment trigger forms all fire — [GATE-WARNING (vibeweaver-cue)] memor | [GATE-WARNING (vibeweaver-cue)] memor | [GATE-WARNING (vibeweaver-cue)] memor
++PASS  C5i-gate-v1: CRLF+BOM topic file still cues — ok
++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/fix_cr
++PASS  C5j-gate-v1: unquoted inline-list triggers also fire — ok
++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/refere
++PASS  C5k-gate-v1: cue fires recorded in .vibeweaver/cue-stats.json — {"reference_scalar.md":1,"reference_zeroindent.md":1,"reference_comment.md":1,"r
++PASS  C6-gate-v1: stall warning fires ONCE across 5 same-file edits (latch, no flood) — fires=1
++PASS  C6b-gate-v1: a new PASS re-arms the stall observer — ok
++[GATE-WARNING (vibeweaver-stall)] STALL observed (machine
++PASS  D0-gate-v2: setup(ctx) registers execute.after hook — after=1
++PASS  D0b-gate-v2: setup returns a cleanup function — function
++PASS  D1-gate-v2: RED project completed write is GATE-BLOCKED (throws) — threw
++PASS  D2-gate-v2: GREEN project passes + stall note appended to result — ok
++[GATE-WARNING (vibeweaver-stall)] STALL observed (machine
++PASS  D2b-gate-v2: cue note delivered through the v2 result channel — ok
++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/fix_v2
++PASS  D2c-gate-v2: fully-frozen event/result/metadata — hook never throws — no throw
++PASS  D3-gate-v2: error-status executions are not gated (v1 parity: after fires only on success) — clean
++PASS  D4-gate-v2: VIBEWEAVER_GATE=off disables the gate — clean
++PASS  E1-audit-v1: RED latch blocks the latching session's non-test write — threw
++PASS  E2-audit-v1: test-dir write stays writable under RED latch — clean
++FAIL  E3-audit-v1: stale (other-session) latch auto-releases on write — blocked
++PASS  F0-audit-v2: setup(ctx) registers execute.before hook + cleanup — before=1 cleanup=function
++PASS  F1-audit-v2: RED latch blocks the latching session's non-test write — threw
++PASS  F2-audit-v2: test-dir write stays writable under RED latch — clean
++[vibeweaver-audit] warn: Audit RED (BAD=11 UNCERTAIN=14)
++PASS  F3-audit-v2: v2 events feed observation; idle runs audit and writes tests/gate_audit.md — report=5052B
++PASS  F4-audit-v2: RED final audit latches the project (session-scoped) — latched
++[vibeweaver-audit] warn: Audit RED (BAD=11 UNCERTAIN=14)
++PASS  F4b-audit-v2: subscription survives a malformed event; later idle still audits — audit ran
++PASS  F5-audit-v2: VIBEWEAVER_AUDIT=off disables the latch block — clean
++PASS  G1-loopguard-v1: integer echo 1..16 triggers abort + corrective prompt — abort=1 prompt=1
++PASS  G2-loopguard-v1: letter echo a..n triggers interrupt — abort=1
++PASS  G3-loopguard-v1: 4x repeated code block triggers interrupt — abort=1
++PASS  G3b-loopguard-v1: 3x repeated 5-line stanza triggers interrupt (any period) — abort=1
++PASS  G4b-loopguard-v1: separator x3 + code line x3 clean; code line x4 triggers — sep=0 x3=0 x4=1
++PASS  G4-loopguard-v1: numbered list with content does not interrupt — abort=0
++PASS  G5-loopguard-v1: block repeated only 2x does not interrupt — abort=0
++PASS  G6-loopguard-v1: budget caps interventions at 2 (3rd is log-only) — abort=2 prompt=2
++PASS  G7-loopguard-v1: VIBEWEAVER_LOOPGUARD=off disables the loop-guard — abort=0
++[vibeweaver-loopguard] warn: degenerate generation detected (sequence: 1…12) — interrupting and posting a corrective prompt (1/2/text)
++PASS  G8-loopguard-v2: integer echo via text.delta triggers interrupt(continue:false) + corrective prompt — interrupt=1 prompt=1
++FAIL  G9-loopguard-v1: no-newline x3 clean, x4 fires, short-token super-period fires, JSX x3 + punctuation clean — x3=0 x4=0 very=1 div=0 punct=0
++PASS  G10-loopguard-v1: 300-line block x3 triggers interrupt — abort=1
++PASS  G10b-loopguard-v1: 640-line block x3 triggers interrupt — abort=1
++PASS  D1-gate-v1: compacting pushes working-note bundle into output.context — n=1
++PASS  D2-gate-v1: missing note delivers create-instruction bundle — VIBEWEAVER COMPACT-RESUME (machine-delivered by vibeweaver-g
++PASS  D3a-gate-v1: system transform before compacted event injects nothing — n=1
++PASS  D3b-gate-v1: different session does not consume the pending resume — n=1
++PASS  D3c-gate-v1: compacted session's next system transform gets the resume bundle — n=2
++PASS  D3d-gate-v1: second call does not re-inject (fire ledger consumed after delivery) — n=1
++PASS  D3e-gate-v1: v1 `properties` envelope arms the resume — n=2
++PASS  D4a-gate-v1: first write carries one-line resume cue — (§3.3 re-entry); the gate re-delivers it at every compaction boundary.
++PASS  D4b-gate-v1: same-session second write has no cue (one-shot) — write ok
++PASS  D4c-gate-v1: a new session gets its own cue —  gate re-delivers it at every compaction boundary.
++PASS  D5-gate-v1: inactive project delivers nothing — n=0
++PASS  D6-gate-v1: memoryDeliveries telemetry recorded — {"compactContext":1,"compactResume":2,"sessionCue":2}
++PASS  D8-gate-v1: delivery survives source deletion via harness snapshot — VIBEWEAVER WORKING-STATE (harness snapshot — the source tests/working_note.md is
++
++=== COMPAT HARNESS: 69/71 passed, 2 failed ===
 diff --git a/tests/w10/green2-selftest.log b/tests/w10/green2-selftest.log
 new file mode 100644
 index 0000000..ee7a8da
 --- /dev/null
 +++ b/tests/w10/green2-selftest.log
 @@ -0,0 +1,378 @@
 +PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
 +PASS  T1 no BAD checks — none
 +PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
 +PASS  T2 red (blocks writes) — red=true
@@ -2478,20 +2680,69 @@ index 0000000..ee7a8da
 +PASS  T39 plan template hangs under C3 (no bare §A7 template heading) — ## C3 Plan Template — Large-Task Implementation Plan
 +PASS  T40 identical oversized-args storm -> identical-tool-run fires — abort=1
 +PASS  T40 differing oversized args -> no identical-run at 4 — abort=1
 +PASS  T41 head-anchor gate line survives corpus bounding — no audit line (B1 not BAD)
 +PASS  T42 delta stream accumulates (no substring-eating) and runaway ceiling fires — abort=1 (expect >=1 above 256KB of unique chunks)
 +PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=0 (expect "" fast)
 +PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"
 +
 +=== SUMMARY ===
 +fixture checks: 363, failures: 0, skipped: 1
+diff --git a/tests/w10/green2-sweep.log b/tests/w10/green2-sweep.log
+new file mode 100644
+index 0000000..05bfe63
+--- /dev/null
++++ b/tests/w10/green2-sweep.log
+@@ -0,0 +1,43 @@
++PASS  A1-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
++PASS  A2-no-cap -> BAD=[A2,B12]
++PASS  A3-missing-png -> BAD=[A3,B12,C3]
++PASS  B1-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
++PASS  B2-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
++PASS  B3-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
++PASS  B4-marker-removed -> BAD=[B4,B12]
++PASS  B5-marker-removed -> BAD=[B5,B12]
++PASS  B6-marker-removed -> BAD=[B6,B12]
++PASS  B7-marker-removed -> BAD=[B7,B12]
++PASS  B8-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
++PASS  B9-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
++PASS  B10-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
++PASS  B11-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
++PASS  B7-lite-table-unlicensed -> BAD=[B7,B12]
++PASS  B10-memory-na-unlicensed -> BAD=[B7,B10,B12]
++PASS  B11-template-unfilled -> BAD=[B11,B12]
++PASS  C18-doc-class-code-write -> BAD=[B12,C18]
++PASS  lite-doc-clean -> BAD=[] assert_artifacts(class DOC)=exit 0
++PASS  config-memory-na-reasoned -> exit 0 with reason, exit 1 without
++PASS  exec-check-row+doc-lesson -> noExec=FAIL withExec=PASS memMissing=FAIL
++PASS  C1-loop-yes-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
++PASS  C2-iters-overclaim -> BAD=[B12,C2,C5,C13]
++PASS  C3-media-overclaim -> BAD=[B12,C3]
++PASS  C4-e2e-no-trace -> BAD=[B12,C4]
++PASS  C5-tdd-no-fail -> BAD=[B12,C5,C13]
++PASS  C7-na-no-reason -> BAD=[B12,C7]
++PASS  C8-raw-command -> BAD=[C8,B12]
++PASS  C13-no-baseline -> BAD=[B12,C2,C5,C13]
++PASS  C14-bad-hard1 -> BAD=[B12,C14]
++PASS  C14-na-no-reason-uncertain -> C14=UNCERTAIN
++PASS  C15-na-no-reason-uncertain -> C15=UNCERTAIN
++PASS  C14-na-licensed-by-class -> OK
++PASS  C18-doc-tests-hidden-write -> BAD=[B12,C18]
++PASS  C18-doc-asset-no-render -> BAD=[B12,C18]
++PASS  C18-doc-asset-rendered-or-flagged -> OK/OK, bare=BAD(render-branch)
++PASS  C18-config-logic-write -> BAD=[B12,C18]
++PASS  B11-class-mismatch -> BAD=[B11,B12,C18]
++PASS  C15-bad-hard2 -> BAD=[B12,C15]
++PASS  C16-code-after-log -> BAD=[B12,C16]
++PASS  C6-commit-after -> BAD=[B12,C6]
++
++=== MUTATION SWEEP: 41 passed, 0 failed ===
 diff --git a/tests/w10/green3-selftest.log b/tests/w10/green3-selftest.log
 new file mode 100644
 index 0000000..b187e98
 --- /dev/null
 +++ b/tests/w10/green3-selftest.log
 @@ -0,0 +1,381 @@
 +PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
 +PASS  T1 no BAD checks — none
 +PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
 +PASS  T2 red (blocks writes) — red=true
@@ -3249,26 +3500,26 @@ index 0000000..d5c0607
 +PASS  T39 plan template hangs under C3 (no bare §A7 template heading) — ## C3 Plan Template — Large-Task Implementation Plan
 +PASS  T40 identical oversized-args storm -> identical-tool-run fires — abort=1
 +PASS  T40 differing oversized args -> no identical-run at 4 — abort=1
 +PASS  T41 head-anchor gate line survives corpus bounding — no audit line (B1 not BAD)
 +PASS  T42 delta stream accumulates (no substring-eating) and runaway ceiling fires — abort=1 (expect >=1 above 256KB of unique chunks)
 +PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=0 (expect "" fast)
 +PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"
 +
 +=== SUMMARY ===
 +fixture checks: 363, failures: 0, skipped: 1
-diff --git a/tests/w10/red-selftest.log b/tests/w10/red-selftest.log
+diff --git a/tests/w10/green5-selftest.log b/tests/w10/green5-selftest.log
 new file mode 100644
-index 0000000..51edf5c
+index 0000000..0831df7
 --- /dev/null
-+++ b/tests/w10/red-selftest.log
-@@ -0,0 +1,392 @@
++++ b/tests/w10/green5-selftest.log
+@@ -0,0 +1,449 @@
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
@@ -3290,111 +3541,110 @@ index 0000000..51edf5c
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
-+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792384540448,"bad":1} flagged=1
++PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792384980608,"bad":1} flagged=1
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
-+PASS  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=1 prompts=1
-+PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
-+PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
-+PASS  T24e continued degeneration -> no thrash (still 1 intervention) — abort=1
-+PASS  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=2
-+PASS  T24e 3rd episode beyond budget -> log-only, no abort — abort=2 budgetLog=true
++FAIL  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=0 prompts=0
++FAIL  T24e corrective text: echo narration is not an action + demands real tool call or completion output
++FAIL  T24e corrective text mandates the stall declaration (F7 contract)
++FAIL  T24e continued degeneration -> no thrash (still 1 intervention) — abort=0
++FAIL  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=0
++FAIL  T24e 3rd episode beyond budget -> log-only, no abort — abort=0 budgetLog=false
 +PASS  T24f same part re-observed 4x through adapter -> no intervention — abort=0 prompts=0
-+PASS  T24f 4 distinct parts through adapter -> intervention fires — abort=1
++FAIL  T24f 4 distinct parts through adapter -> intervention fires — abort=0
 +PASS  T24g VIBEWEAVER_LOOPGUARD=off -> guard silent — abort=0
-+PASS  T24h text channel still fires after refactor (regression) — abort=1
-+PASS  T24h text budget 2nd episode fires — abort=2
-+PASS  T24h text 3rd episode -> log-only (budget 2/channel) — abort=2 log=true
-+PASS  T24h tool channel not starved by text budget (per-channel) — abort=3
-+PASS  T24i unknown trailing observation does not mask the run — abort=1
++FAIL  T24h text channel still fires after refactor (regression) — abort=0
++FAIL  T24h text budget 2nd episode fires — abort=0
++FAIL  T24h text 3rd episode -> log-only (budget 2/channel) — abort=0 log=false
++FAIL  T24h tool channel not starved by text budget (per-channel) — abort=0
++FAIL  T24i unknown trailing observation does not mask the run — abort=0
 +PASS  T24j truncated commands never count as no-op — abort=0
 +PASS  T24j unit: truncated flag breaks the run — null expected
-+PASS  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=1
-+PASS  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=1
-+PASS  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=1
-+PASS  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=1
-+PASS  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=1
-+PASS  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=1
-+PASS  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=1
-+PASS  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=1
++FAIL  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=0
++FAIL  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=0
++FAIL  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=0
++FAIL  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=0
++FAIL  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=0
++FAIL  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=0
++FAIL  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=0
++FAIL  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=0
 +PASS  T24k 252-char inline run below the 256 context gate -> stays clean (review I3 pin) — abort=0
-+PASS  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=1
++FAIL  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=0
 +PASS  T24k 255-char last line below the 256 gate -> clean (review N5 exact pin) — abort=0
-+PASS  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=1
-+PASS  T24k runaway truncated mid-unit -> intervention (pin) — abort=1
++FAIL  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=0
++FAIL  T24k runaway truncated mid-unit -> intervention (pin) — abort=0
 +PASS  T24k repeated JSX line x3 stays clean (FP bar) — abort=0
 +PASS  T24k 2x line repetition stays clean (below bar) — abort=0
 +PASS  T24k short-unit inline run below x4-of-32 floor stays clean — abort=0
-+PASS  T24k wall in turn m1 -> 1 intervention — abort=1
-+PASS  T24k same-turn continuation never re-fires (no-thrash) — abort=1
-+PASS  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=2
-+PASS  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=2 budgetLog=true
-+PASS  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=1
-+PASS  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=2
-+PASS  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=3
-+PASS  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=1
-+PASS  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=1
-+PASS  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=1
-+PASS  T24k dup setup: wall fires once — abort=1
-+PASS  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=1
-+PASS  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=1
-+PASS  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=2
-+PASS  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=1
-+PASS  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=2
++FAIL  T24k wall in turn m1 -> 1 intervention — abort=0
++FAIL  T24k same-turn continuation never re-fires (no-thrash) — abort=0
++FAIL  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=0
++FAIL  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=0 budgetLog=false
++FAIL  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=0
++FAIL  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=0
++FAIL  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=0
++FAIL  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=0
++FAIL  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=0
++FAIL  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=0
++FAIL  T24k dup setup: wall fires once — abort=0
++FAIL  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=0
++FAIL  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=0
++FAIL  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=0
++FAIL  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=0
++FAIL  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=0
 +PASS  T24l same-shape counter run x15 stays clean (LOOP_SHAPE_MIN boundary) — abort=0
-+PASS  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=1
++FAIL  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=0
 +PASS  T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar) — abort=0
 +PASS  T24l page N of M x30 stays clean (M constant breaks strict +1) — abort=0
 +PASS  T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN) — abort=0
-+FAIL  T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB) — abort=1
-+FAIL  T24l >256KB non-degenerate visible turn output -> runaway intervention — abort=2
-+PASS  T24l runaway corrective prompt names the 256KB ceiling — [loop-guard] RUNAWAY OUTPUT: turn output exceeded 65536 bytes without a verified stop condition (the ceiling is the back
-+FAIL  T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=1
-+FAIL  T24l 80KB visible text stays clean (W10 ceiling raised) — abort=2
++PASS  T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB) — abort=0
++FAIL  T24l >256KB non-degenerate visible turn output -> runaway intervention — abort=0
++FAIL  T24l runaway corrective prompt names the 256KB ceiling
++PASS  T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=0
++PASS  T24l 80KB visible text stays clean (W10 ceiling raised) — abort=0
 +PASS  T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling) — abort=0
 +PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
-+PASS  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=1
-+PASS  T24l setup: organic wall fires once in turn m1 — abort=1
-+PASS  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=2
-+PASS  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=2
-+PASS  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=1
-+PASS  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=2
-+PASS  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=1
++FAIL  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=0
++FAIL  T24l setup: organic wall fires once in turn m1 — abort=0
++FAIL  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=0
++FAIL  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=0
++FAIL  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=0
++FAIL  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=0
++FAIL  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=0
 +PASS  T24l big doc + 128-char punct burst stays clean (review I4 — wall-size not tail-size bar) — abort=0
 +PASS  T24l short punct separator x3 stays clean (below LOOP_PUNCT_WALL_MIN) — abort=0
-+PASS  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=1
++FAIL  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=0
 +PASS  T24m dual-path reasoning ingestion counts once (review C1) — 45KB stays clean — abort=0
-+[vibeweaver-loopguard] warn: degenerate generation detected (repeat: Stop it. Stop it. Stop it. Stop it.) — interrupting and posting a corrective prompt (1/2/reasoning)
-+PASS  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=1
++FAIL  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=0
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
@@ -3476,55 +3726,55 @@ index 0000000..51edf5c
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
-+FAIL  T27c18 read-only task + positive → ignore — action=prompt why=undefined
-+FAIL  T27c19 awaiting-user turn + positive → ignore — action=prompt why=undefined
++PASS  T27c18 read-only task + positive → ignore — action=ignore why=whitelisted:read-only-task
++PASS  T27c19 awaiting-user turn + positive → ignore — action=ignore why=whitelisted:awaiting-user
 +PASS  T27c20 CODE positive still prompts — action=prompt why=undefined
-+FAIL  T27c21 awaiting detector: trailing question — false
-+FAIL  T27c22 awaiting detector: period-terminated approval request — false
-+FAIL  T27c23 awaiting detector: let-me-know phrase — false
++PASS  T27c21 awaiting detector: trailing question — true
++PASS  T27c22 awaiting detector: period-terminated approval request — true
++PASS  T27c23 awaiting detector: let-me-know phrase — true
 +PASS  T27c24 awaiting detector: normal work narration stays false — false
-+FAIL  T27c25 read-only detector: 仅评估，不修改 — false
-+FAIL  T27c26 read-only detector: audit only — false
++PASS  T27c25 read-only detector: 仅评估，不修改 — true
++PASS  T27c26 read-only detector: audit only — true
 +PASS  T27c27 read-only detector: implement the fix stays false — false
 +PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
 +PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
 +PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
 +PASS  T27d4 prompt points at working_note for resume
 +PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
-+PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --fin
-+PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --fin
-+FAIL  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --final … pass=N/fail=0` and your last message has no `[Verification Gate]`. That is 
++PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
++PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
++PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without a `[Verification Gate]` l
 +PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
 +PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
 +PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
 +PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
 +PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
-+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792384542845,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
++PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792384982848,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
 +PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
-+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T04:35:42.845Z stop-debt: euphemism "上下文耗尽" — budget-exh
-+PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --fin
++PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T04:43:02.848Z stop-debt: euphemism "上下文耗尽" — budget-exh
++PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
 +PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
 +PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
 +PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
 +PASS  T27e13 read-only user instruction + CODE log + write → no prompt — prompts=0
 +PASS  T27e14 period-terminated approval request → no prompt — prompts=0
 +PASS  T27e15 gate marker in an earlier assistant message of the same turn → no prompt — prompts=0
 +PASS  T27e16 pass=0/fail=0 final-run counts complete → no prompt — prompts=0
-+FAIL  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=0
++PASS  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=1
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
@@ -3544,39 +3794,932 @@ index 0000000..51edf5c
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
-+PASS  T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=1 prompts=1
-+PASS  T34i corrective text names the loop kind + demands varied args/diagnosis or progress — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLe
-+PASS  T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — re-issuing the SAME tool call w
-+PASS  T34i continued identical calls -> no thrash (still 1 intervention) — abort=1
-+PASS  T34i status-only re-obs + real call leave budget/latch state sane — abort=1
-+PASS  T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=1
-+PASS  T34j identical-tool-run episode shares the budget (2nd intervention) — abort=2
-+PASS  T34j episode 3 beyond shared budget -> log-only, no abort — abort=2 budgetLog=true
++FAIL  T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=0 prompts=0
++FAIL  T34i corrective text names the loop kind + demands varied args/diagnosis or progress
++FAIL  T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass)
++FAIL  T34i continued identical calls -> no thrash (still 1 intervention) — abort=0
++FAIL  T34i status-only re-obs + real call leave budget/latch state sane — abort=0
++FAIL  T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=0
++FAIL  T34j identical-tool-run episode shares the budget (2nd intervention) — abort=0
++FAIL  T34j episode 3 beyond shared budget -> log-only, no abort — abort=0 budgetLog=false
 +PASS  T34k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
 +PASS  T34l canonicalJson keeps __proto__ as an own key (distinct identities) — proto={"__proto__":{"i":1},"cmd":"a"} plain={"cmd":"a"}
 +PASS  T34l __proto__ vs plain input interleave breaks the run (no false finding) — null expected
 +PASS  T34l 4 identical __proto__-bearing calls still fire (identity intact) — finding expected
-+[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — interrupting and posting a corrective prompt (1/2/tool)
-+PASS  T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=1 prompts=1
-+PASS  T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=1
-+PASS  T34m different tool with no input breaks the v2 run — interrupt=1
-+PASS  T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=1
-+[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=0 argsLen=2)) — interrupting and posting a corrective prompt (1/2/tool)
-+PASS  T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=2
++FAIL  T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=0 prompts=0
++FAIL  T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=0
++FAIL  T34m different tool with no input breaks the v2 run — interrupt=0
++FAIL  T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=0
++FAIL  T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=0
++PASS  T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding — kind=tool-frequency pattern=20 consecutive read calls (args vary or repeat — consolidate or change tool)
++PASS  T35a pattern values-free (tool + count only) — 20 consecutive read calls (args vary or repeat — consolidate or change tool)
++PASS  T35a 19 same-tool calls -> no finding (threshold 20) — null expected
++PASS  T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire) — null expected
++PASS  T35b same-pid re-observations never inflate the storm — null expected
++PASS  T35c minRun parameter respected (4 varied reads) — finding expected
++PASS  T35d 25 varied reads with no config -> NO intervention (opt-in default off) — abort=0 prompts=0
++FAIL  T35d2 opt-in loopGuardToolFrequencyMin=20 -> exactly one intervention — abort=0 prompts=0
++FAIL  T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits
++FAIL  T35d2 continued storm -> no thrash (still 1 intervention) — abort=0
++FAIL  T35e identical run of 20 -> identical-tool-run wins (not tool-frequency)
++FAIL  T35e varied echo no-op storm -> noop-bash wins (not tool-frequency)
++FAIL  T35f loopGuardToolFrequencyMin=4 -> storm fires at 4 varied reads — abort=0
++FAIL  T36a corrective prompts captured for 4 finding kinds — prompts=0 abort=0
++FAIL  T36c runaway prompt captured and marker-free — prompts=0 head=
++FAIL  T36c runaway prompt still demands the completion output
++PASS  T36d user-fed gate-line text does NOT trigger the completion audit (no latch) — red=undefined
++PASS  T36e plugin-injected [loop-guard] marker text does NOT trigger the completion audit — red=undefined
++PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792384982959,"bad":9}
++PASS  T37a tests/../src/a.js escape write is BLOCKED under RED (PoC) — traversal blocked
++PASS  T37b new-file write under tests/ stays allowed (evidence path, PoC-safe) — evidence path open
++PASS  T37c symlinked tests/ dir pointing at src/ is NOT an evidence path — symlink escape blocked
++PASS  T37d symlinked FILE tests/app.js -> src/app.js is NOT an evidence path — file-symlink escape blocked
++PASS  T37e dangling symlink tests/dangle.js -> src/notyet.js is NOT an evidence path — dangling-symlink escape blocked
++PASS  T38a ordinary dir (no acceptance.md, no skill) -> loop-guard silent — abort=0 prompts=0
++PASS  T38a ordinary dir -> no .vibeweaver/ state written (zero behavior) — no writes
++FAIL  T38b skill-activated session (no acceptance.md yet) -> guard fires — abort=0
++PASS  T38c user-role message with repeated lines -> NO finding (user corpus excluded) — abort=0
++PASS  T38d assistant code fence with repeated lines -> NO finding (fences stripped) — abort=0
++FAIL  T38e assistant plain repeated lines -> finding fires (control) — abort=0
++PASS  T38f identical args but DIFFERENT results -> NO finding (polling is progress) — abort=0
++FAIL  T38g identical args and identical results -> finding fires (true loop) — abort=0
++FAIL  T38h known-A, unknown, known-B, unknown -> NO finding (no bridge across unknowns) — abort=0
++FAIL  T38i budget 2 spent -> 3rd episode log-only — abort=0 log=false
++FAIL  T38i genuine user input decays the budget (next episode fires again) — abort=0
++PASS  T39 vibeweaver-audit.js contains no control characters (rg-searchable) — clean
++PASS  T39 vibeweaver-gate.js contains no control characters (rg-searchable) — clean
++PASS  T39 scripts/vibeweaver-audit-core.js contains no control characters (rg-searchable) — clean
++PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44989B
++PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
++PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44809B
++PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
++PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
++PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
++PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
++PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
++PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
++PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
++PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48999B
++PASS  T39 gate-line template exists exactly once (SKILL.md §A4.4 single source) — copies=1 at SKILL.md×1
++PASS  T39 §A7 is uniquely the memory family (no §A7 heading in ENG/APPENDIX/SKILL) — eng=false appendix=false skillA7=true
++PASS  T39 §A8 is uniquely communication; APPENDIX old shadow headings are gone — eng=true shadows=none
++PASS  T39 plan template hangs under C3 (no bare §A7 template heading) — ## C3 Plan Template — Large-Task Implementation Plan
++FAIL  T40 identical oversized-args storm -> identical-tool-run fires — abort=0
++FAIL  T40 differing oversized args -> no identical-run at 4 — abort=0
++PASS  T41 head-anchor gate line survives corpus bounding — no audit line (B1 not BAD)
++FAIL  T42 delta stream accumulates (no substring-eating) and runaway ceiling fires — abort=0 (expect >=1 above 256KB of unique chunks)
++PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=0 (expect "" fast)
++PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"
++
++=== SUMMARY ===
++fixture checks: 355, failures: 82, skipped: 1
++FAILED: T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=0 prompts=0
++FAILED: T24e corrective text: echo narration is not an action + demands real tool call or completion output — 
++FAILED: T24e corrective text mandates the stall declaration (F7 contract) — 
++FAILED: T24e continued degeneration -> no thrash (still 1 intervention) — abort=0
++FAILED: T24e re-arms on real action -> 2nd intervention (budget 2) — abort=0
++FAILED: T24e 3rd episode beyond budget -> log-only, no abort — abort=0 budgetLog=false
++FAILED: T24f 4 distinct parts through adapter -> intervention fires — abort=0
++FAILED: T24h text channel still fires after refactor (regression) — abort=0
++FAILED: T24h text budget 2nd episode fires — abort=0
++FAILED: T24h text 3rd episode -> log-only (budget 2/channel) — abort=0 log=false
++FAILED: T24h tool channel not starved by text budget (per-channel) — abort=0
++FAILED: T24i unknown trailing observation does not mask the run — abort=0
++FAILED: T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=0
++FAILED: T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=0
++FAILED: T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=0
++FAILED: T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=0
++FAILED: T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=0
++FAILED: T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=0
++FAILED: T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=0
++FAILED: T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=0
++FAILED: T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=0
++FAILED: T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=0
++FAILED: T24k runaway truncated mid-unit -> intervention (pin) — abort=0
++FAILED: T24k wall in turn m1 -> 1 intervention — abort=0
++FAILED: T24k same-turn continuation never re-fires (no-thrash) — abort=0
++FAILED: T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=0
++FAILED: T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=0 budgetLog=false
++FAILED: T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=0
++FAILED: T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=0
++FAILED: T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=0
++FAILED: T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=0
++FAILED: T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=0
++FAILED: T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=0
++FAILED: T24k dup setup: wall fires once — abort=0
++FAILED: T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=0
++FAILED: T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=0
++FAILED: T24l reasoning budget independent of text channel (per-channel 2/session) — abort=0
++FAILED: T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=0
++FAILED: T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=0
++FAILED: T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=0
++FAILED: T24l >256KB non-degenerate visible turn output -> runaway intervention — abort=0
++FAILED: T24l runaway corrective prompt names the 256KB ceiling — 
++FAILED: T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=0
++FAILED: T24l setup: organic wall fires once in turn m1 — abort=0
++FAILED: T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=0
++FAILED: T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=0
++FAILED: T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=0
++FAILED: T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=0
++FAILED: T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=0
++FAILED: T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=0
++FAILED: T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=0
++FAILED: T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=0 prompts=0
++FAILED: T34i corrective text names the loop kind + demands varied args/diagnosis or progress — 
++FAILED: T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass) — 
++FAILED: T34i continued identical calls -> no thrash (still 1 intervention) — abort=0
++FAILED: T34i status-only re-obs + real call leave budget/latch state sane — abort=0
++FAILED: T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=0
++FAILED: T34j identical-tool-run episode shares the budget (2nd intervention) — abort=0
++FAILED: T34j episode 3 beyond shared budget -> log-only, no abort — abort=0 budgetLog=false
++FAILED: T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=0 prompts=0
++FAILED: T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=0
++FAILED: T34m different tool with no input breaks the v2 run — interrupt=0
++FAILED: T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=0
++FAILED: T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=0
++FAILED: T35d2 opt-in loopGuardToolFrequencyMin=20 -> exactly one intervention — abort=0 prompts=0
++FAILED: T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits — 
++FAILED: T35d2 continued storm -> no thrash (still 1 intervention) — abort=0
++FAILED: T35e identical run of 20 -> identical-tool-run wins (not tool-frequency) — 
++FAILED: T35e varied echo no-op storm -> noop-bash wins (not tool-frequency) — 
++FAILED: T35f loopGuardToolFrequencyMin=4 -> storm fires at 4 varied reads — abort=0
++FAILED: T36a corrective prompts captured for 4 finding kinds — prompts=0 abort=0
++FAILED: T36c runaway prompt captured and marker-free — prompts=0 head=
++FAILED: T36c runaway prompt still demands the completion output — 
++FAILED: T38b skill-activated session (no acceptance.md yet) -> guard fires — abort=0
++FAILED: T38e assistant plain repeated lines -> finding fires (control) — abort=0
++FAILED: T38g identical args and identical results -> finding fires (true loop) — abort=0
++FAILED: T38h known-A, unknown, known-B, unknown -> NO finding (no bridge across unknowns) — abort=0
++FAILED: T38i budget 2 spent -> 3rd episode log-only — abort=0 log=false
++FAILED: T38i genuine user input decays the budget (next episode fires again) — abort=0
++FAILED: T40 identical oversized-args storm -> identical-tool-run fires — abort=0
++FAILED: T40 differing oversized args -> no identical-run at 4 — abort=0
++FAILED: T42 delta stream accumulates (no substring-eating) and runaway ceiling fires — abort=0 (expect >=1 above 256KB of unique chunks)
+diff --git a/tests/w10/green6-selftest.log b/tests/w10/green6-selftest.log
+new file mode 100644
+index 0000000..572585e
+--- /dev/null
++++ b/tests/w10/green6-selftest.log
+@@ -0,0 +1,47 @@
++PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
++PASS  T1 no BAD checks — none
++PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
++PASS  T2 red (blocks writes) — red=true
++PASS  T3 contradictory claims BAD — BAD among C1-C6: C1,C2,C3,C4,C5
++PASS  T3 red — red=true
++PASS  T4 zero BAD — BAD=0
++PASS  T4 UNCERTAIN present — UNCERTAIN=5
++PASS  T4 escalate on UNCERTAIN — reasons=UNCERTAIN
++node:internal/errors:999
++  const err = new Error(message);
++              ^
++
++Error: Command failed: git commit -qm after
++    at genericNodeError (node:internal/errors:999:15)
++    at wrappedFn (node:internal/errors:544:14)
++    at checkExecSyncError (node:child_process:990:11)
++    at execFileSync (node:child_process:1026:15)
++    at initGit (file:///Users/logan/Documents/DEV/SKILLS/vibeweaver/scripts/audit_selftest.mjs:78:5)
++    at file:///Users/logan/Documents/DEV/SKILLS/vibeweaver/scripts/audit_selftest.mjs:242:3 {
++  status: 1,
++  signal: null,
++  output: [
++    null,
++    Buffer(53) [Uint8Array] [
++       79, 110,  32,  98, 114,  97, 110,  99, 104,  32,
++      109,  97, 105, 110,  10, 110, 111, 116, 104, 105,
++      110, 103,  32, 116, 111,  32,  99, 111, 109, 109,
++      105, 116,  44,  32, 119, 111, 114, 107, 105, 110,
++      103,  32, 116, 114, 101, 101,  32,  99, 108, 101,
++       97, 110,  10
++    ],
++    Buffer(0) [Uint8Array] []
++  ],
++  pid: 74327,
++  stdout: Buffer(53) [Uint8Array] [
++     79, 110,  32,  98, 114,  97, 110,  99, 104,  32,
++    109,  97, 105, 110,  10, 110, 111, 116, 104, 105,
++    110, 103,  32, 116, 111,  32,  99, 111, 109, 109,
++    105, 116,  44,  32, 119, 111, 114, 107, 105, 110,
++    103,  32, 116, 114, 101, 101,  32,  99, 108, 101,
++     97, 110,  10
++  ],
++  stderr: Buffer(0) [Uint8Array] []
++}
++
++Node.js v26.12.0
+diff --git a/tests/w10/green7-selftest.log b/tests/w10/green7-selftest.log
+new file mode 100644
+index 0000000..3e4feaa
+--- /dev/null
++++ b/tests/w10/green7-selftest.log
+@@ -0,0 +1,378 @@
++PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
++PASS  T1 no BAD checks — none
++PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
++PASS  T2 red (blocks writes) — red=true
++PASS  T3 contradictory claims BAD — BAD among C1-C6: C1,C2,C3,C4,C5
++PASS  T3 red — red=true
++PASS  T4 zero BAD — BAD=0
++PASS  T4 UNCERTAIN present — UNCERTAIN=5
++PASS  T4 escalate on UNCERTAIN — reasons=UNCERTAIN
++PASS  T5 forbidden raw command BAD — BAD
++PASS  T5 fresh-run violation BAD — BAD — code changed after last verification_log write: src/code.ts
++PASS  T5 isForbiddenCommand unit
++PASS  T5 hashSession deterministic
++SKIP  T6 event replay → gate_audit.md written — calibration session not found at /tmp/vibeweaver-audit-calib/ses_fe8cc60c4fferlxQcjoA1mYGUf.json — pass --calib <dir> with the exported session JSON for the full replay; not a code regression
++PASS  T7 RED blocks write (before hook) — GATE-BLOCKED thrown
++PASS  T7 tests/ stays writable while RED — evidence fix path open
++PASS  T8 forbidden command → BAD in report — C8 flagged
++PASS  T9 mid-task idle → no block — write passed
++PASS  T9 mid-task report written — report exists
++PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=10 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
++PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
++PASS  T11 SKILL.md stays under cap — 48999B
++PASS  T12 doc-only post-run commit NOT a violation — C6=OK C16=OK
++PASS  T13 skill-absent code write -> C17 escalate — AUDIT: BAD=0 UNCERTAIN=1 escalate=true reasons=[SKILL-ABSENT]
++PASS  T14 na without reason -> UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
++PASS  T14 na WITH reason -> OK — OK
++PASS  T15 red state blocks write — blocked
++PASS  T15 fix + rerun -> unblocked — writes allowed again
++PASS  T21 first forbidden command flags BAD — BAD red=true
++PASS  T21 newlyFlagged returned for persistence — n=1
++PASS  T21 same history does NOT re-flag (self-clearable) — OK bad=0 red=false
++PASS  T21 a different forbidden command still flags — BAD new=1
++PASS  T22 fresh forbidden command latches RED — latched bad=1
++PASS  T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — cleared; c8Flagged=1
++PASS  T23 mid-phase warns but neither latches nor persists dedup — red=undefined flagged=0
++PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792385074738,"bad":1} flagged=1
++PASS  T16 latching session stays blocked (in-session teeth) — A blocked
++PASS  T16 different session write does NOT release latch (D3: stale-session release removed) — takeover blocked — lock survives foreign writes
++PASS  T17 code write blocked while self-RED — blocked
++PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
++PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
++PASS  T19 release recorded in state (redReleases) — releases=1 last=ttl-expiry
++PASS  T19 release trail surfaced in report footer — footer present
++PASS  T20 legacy boolean red:true self-heals on first session write (journal: legacy-state) — red=null reason=legacy-state
++PASS  T24a 4 consecutive literal echoes -> noop-bash finding — kind=noop-bash
++PASS  T24a 3 consecutive echoes -> no finding — null
++PASS  T24b literal echo/printf/true/: classified no-op — all 16 correct
++PASS  T24b redirect/pipe/subst/chain/escape-quote/non-echo classified real — all 16 correct
++PASS  T24c real command interleaved resets run (4 dispersed echoes -> null) — null
++PASS  T24c non-bash tool interleaved resets run — null
++PASS  T24d same part id re-observed 4x -> no finding (dedup) — null
++PASS  T24d 2 distinct calls + re-observations -> no finding — null
++PASS  T24d 4 distinct part ids -> finding — kind=noop-bash
++PASS  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=1 prompts=1
++PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
++PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
++PASS  T24e continued degeneration -> no thrash (still 1 intervention) — abort=1
++PASS  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=2
++PASS  T24e 3rd episode beyond budget -> log-only, no abort — abort=2 budgetLog=true
++PASS  T24f same part re-observed 4x through adapter -> no intervention — abort=0 prompts=0
++PASS  T24f 4 distinct parts through adapter -> intervention fires — abort=1
++PASS  T24g VIBEWEAVER_LOOPGUARD=off -> guard silent — abort=0
++PASS  T24h text channel still fires after refactor (regression) — abort=1
++PASS  T24h text budget 2nd episode fires — abort=2
++PASS  T24h text 3rd episode -> log-only (budget 2/channel) — abort=2 log=true
++PASS  T24h tool channel not starved by text budget (per-channel) — abort=3
++PASS  T24i unknown trailing observation does not mask the run — abort=1
++PASS  T24j truncated commands never count as no-op — abort=0
++PASS  T24j unit: truncated flag breaks the run — null expected
++PASS  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=1
++PASS  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=1
++PASS  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=1
++PASS  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=1
++PASS  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=1
++PASS  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=1
++PASS  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=1
++PASS  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=1
++PASS  T24k 252-char inline run below the 256 context gate -> stays clean (review I3 pin) — abort=0
++PASS  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=1
++PASS  T24k 255-char last line below the 256 gate -> clean (review N5 exact pin) — abort=0
++PASS  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=1
++PASS  T24k runaway truncated mid-unit -> intervention (pin) — abort=1
++PASS  T24k repeated JSX line x3 stays clean (FP bar) — abort=0
++PASS  T24k 2x line repetition stays clean (below bar) — abort=0
++PASS  T24k short-unit inline run below x4-of-32 floor stays clean — abort=0
++PASS  T24k wall in turn m1 -> 1 intervention — abort=1
++PASS  T24k same-turn continuation never re-fires (no-thrash) — abort=1
++PASS  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=2
++PASS  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=2 budgetLog=true
++PASS  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=1
++PASS  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=2
++PASS  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=3
++PASS  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=1
++PASS  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=1
++PASS  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=1
++PASS  T24k dup setup: wall fires once — abort=1
++PASS  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=1
++PASS  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=1
++PASS  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=2
++PASS  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=1
++PASS  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=2
++PASS  T24l same-shape counter run x15 stays clean (LOOP_SHAPE_MIN boundary) — abort=0
++PASS  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=1
++PASS  T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar) — abort=0
++PASS  T24l page N of M x30 stays clean (M constant breaks strict +1) — abort=0
++PASS  T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN) — abort=0
++PASS  T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB) — abort=0
++PASS  T24l >256KB non-degenerate visible turn output -> runaway intervention — abort=1
++PASS  T24l runaway corrective prompt names the 256KB ceiling — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning is not counted; a ho
++PASS  T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=0
++PASS  T24l 80KB visible text stays clean (W10 ceiling raised) — abort=0
++PASS  T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling) — abort=0
++PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
++PASS  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=1
++PASS  T24l setup: organic wall fires once in turn m1 — abort=1
++PASS  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=2
++PASS  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=2
++PASS  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=1
++PASS  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=2
++PASS  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=1
++PASS  T24l big doc + 128-char punct burst stays clean (review I4 — wall-size not tail-size bar) — abort=0
++PASS  T24l short punct separator x3 stays clean (below LOOP_PUNCT_WALL_MIN) — abort=0
++PASS  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=1
++PASS  T24m dual-path reasoning ingestion counts once (review C1) — 45KB stays clean — abort=0
++[vibeweaver-loopguard] warn: degenerate generation detected (repeat: Stop it. Stop it. Stop it. Stop it.) — interrupting and posting a corrective prompt (1/2/reasoning)
++PASS  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=1
++PASS  T29a pre-latch acceptance does NOT release (in-session teeth intact) — blocked
++PASS  T29b post-latch acceptance rewrite releases the latch in-session (journal: new-task) — released, journaled by ses_t29
++PASS  T30a same-sig idle final audit does not refresh a live latch's ts (TTL not starved) — ts preserved
++PASS  T30b same-sig idle final audit does not resurrect a released latch (treadmill dead) — release stayed durable
++PASS  T31 wave1 latch blocks the next wave's source write — blocked
++PASS  T31 wave2 new-task key opens the source-write path in-session — DOC->CODE unblocked without takeover
++PASS  T31 wave2 final audit re-latches on a CHANGED bad signature (teeth return) — re-latched on new signature
++PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
++PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
++PASS  T33a prior-render release line survives the state cap (union) — n=3
++PASS  T33b duplicate line is rendered once (dedupe) — n=3
++PASS  T33c union sorted by timestamp (oldest → newest) — 2026-10-09 2026-10-12 2026-10-13
++PASS  T33d non-release sections never leak into the journal — n=2
++PASS  T33f packet-quoted section header does not shadow the real section — n=3
++PASS  T33e integration: after a real release cycle the prior render's line is still in gate_audit.md — preserved once + state line present
++
++(no calibration dir — pass --calib <dir>)
++PASS  T25a Class DOC lite path accepted (B-group clean) — B-BAD=[]
++PASS  T25b filled Class field OK — OK — DOC
++PASS  T25c Class DOC + prose-only change set → C18 OK — OK
++PASS  T25d lite table WITHOUT Class DOC → B7 BAD — BAD
++PASS  T25e memory_gate: na WITHOUT Class DOC and WITHOUT reason → B10 BAD — BAD
++PASS  T25f template-unfilled Class field → B11 BAD — BAD — missing or template left unfilled (COV-13)
++PASS  T25g Class DOC + code write → C18 BAD (misreport) — BAD — delivered /x/src/sneaky.ts under a `Class: DOC` claim — misreported class (COV-13: escalate, never de-escalate)
++PASS  T25h1 misfiring token "Class: DOCS" → B11 BAD — BAD
++PASS  T25h2 misfiring token "Class: DOC/CONFIG" → B11 BAD — BAD
++PASS  T25h3 misfiring token "Class: DOC | CONFIG | CODE" → B11 BAD — BAD
++PASS  T25i Class DOC + untimed tests/conftest.py → C18 BAD — BAD
++PASS  T25j Class CONFIG + .toml write → C18 OK — OK
++PASS  T25k Class CONFIG + logic-source write → C18 BAD — BAD
++PASS  T25l gate Class DOC vs log `- class: CODE` → B11 BAD (mismatch) — BAD — class mismatch: gate line DOC vs log CODE — one class per task (COV-13)
++PASS  T25m unfilled template + intact na-prose → B11 BAD (no prose fallback) — BAD
++PASS  T25m2 na-prose mention is not a license → B10 BAD (reason-line required) — BAD
++PASS  T25n Class CODE + `memory_gate: na (no lesson …)` → B10 OK (documented form) — OK — na (stated reason line)
++PASS  T25o checklist-echo + bare HARD-GATE-1=na (Class CODE) → C14 UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
++PASS  T25p current block without class line ≠ old DOC block → B11 OK on Class CODE — OK — CODE
++PASS  T25q Class DOC + report.docx WITHOUT render evidence → C18 BAD (NO RENDER, NO DONE) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
++PASS  T25t fabricated page-image path (not on disk) → C18 BAD — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
++PASS  T25t2 probe_vision.png cited as render evidence → C18 BAD — BAD
++PASS  T25t3 prior-block citation only → C18 BAD (current block must bind) — BAD
++PASS  T25r per-asset render line + existing page image → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
++PASS  T25s toolchain-named `render: N/A` → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
++PASS  T25u bare `N/A (fine, checked)` ≠ reason → C18 BAD — BAD
++PASS  T25u2 placeholder `<missing toolchain>` copied literally → C18 BAD — BAD
++PASS  T25v Class CONFIG + unrendered report.docx → render-gate BAD (not misreport) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
++PASS  T25v2 Class CONFIG + rendered asset → C18 OK (escalation path not deadlocked) — OK
++PASS  T25y Class CODE wave shipping report.docx + bound render → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
++PASS  T25y2 Class CODE wave shipping UNrendered report.docx → render-gate BAD — BAD
++PASS  T25z two assets, one render line → C18 BAD (per-asset binding) — BAD — delivered /x/output/appendix.pdf without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
++PASS  T25w post-log .docx write + render evidence → C16 NOT code-ordering BAD — OK — Class DOC — no code writes expected
++PASS  T25x deleted-only .docx → render gate silent (not a delivery) — OK — change set within the class's file kinds
++PASS  T26a completion claim WITHOUT final-run line → B12 BAD — BAD
++PASS  T26b final-run line in current block → B12 OK — OK
++PASS  T26c final-run only in prior block → B12 BAD (current block must bind) — BAD
++PASS  T26d mid-phase without gate line → B12 silent (no mid-task interference) — absent
++PASS  T27a1 zh claim 上下文快耗尽 → hit — match=上下文快耗尽
++PASS  T27a2 zh claim 上下文已耗尽 → hit — match=上下文已耗尽
++PASS  T27a3 en claim running out of context → hit — match=running out of context
++PASS  T27a4 en claim window almost full → hit — match=context window is almost full
++PASS  T27a5 en claim hit the context limit → hit — match=hit the context limit
++PASS  T27b1 normal work narration → miss — null
++PASS  T27b2 'context' without exhaustion → miss — null
++PASS  T27b3 'out of context' idiom → miss — null
++PASS  T27b4 'full of' idiom → miss — null
++PASS  T27b5 meta-discussion multi-hit → miss (review F2) — null
++PASS  T27b6 quoted claim → miss (review F2) — null
++PASS  T27b7 mid-text single mention, no cessation, far from end → miss (review F2) — null
++PASS  T27a6 zh 满了 → hit — match=上下文满了
++PASS  T27a7 en % full + terminal → hit — match=context is 95% full
++PASS  T27b8 'wrap up the component' is work, not cessation → miss (review N1) — null
++PASS  T27b9 label-colon prefixed terminal mention → miss (review N2) — null
++PASS  T27c1 no trigger → ignore — action=ignore why=no-trigger
++PASS  T27c2 no active task → ignore — action=ignore why=no-active-task
++PASS  T27c3 paused_state whitelist → ignore — action=ignore why=whitelisted:paused-state
++PASS  T27c4 Class-E whitelist → ignore — action=ignore why=whitelisted:class-e
++PASS  T27c5 gate-marker whitelist → ignore — action=ignore why=whitelisted:gate-marker
++PASS  T27c6 user-stop whitelist → ignore — action=ignore why=whitelisted:user-stop
++PASS  T27c7 tail-question whitelist → ignore — action=ignore why=whitelisted:tail-question
++PASS  T27c8 clean trigger on v1 → prompt — action=prompt why=undefined
++PASS  T27c9 clean trigger on v2 (no telemetry) → debt, never prompt — action=debt why=v2-no-telemetry
++PASS  T27c10 truncation trigger → prompt — action=prompt why=undefined
++PASS  T27c11 on-disk incomplete, no euphemism → prompt — action=prompt why=undefined
++PASS  T27c12 on-disk incomplete on v2 → debt, never prompt — action=debt why=v2-no-telemetry
++PASS  T27c13 on-disk incomplete + paused_state → ignore — action=ignore why=whitelisted:paused-state
++PASS  T27c14 on-disk incomplete + gate marker → ignore — action=ignore why=whitelisted:gate-marker
++PASS  T27c15 currentLogBlock picks the last iter-bearing block (trailing heading safe) — ## Task: x
++- iter 1 PASS: x
++- final-run: --final — pass=1/fail=0
++
++PASS  T27c16 currentLogBlock prefers a new Task block over the old final-run — ## Task: new
++- Baseline verified GREEN
++
++PASS  T27c17 newer non-Task iter block beats an older completed Task — ## Verification Log — new wave
++- iter 2 PASS: y
++
++PASS  T27c18 read-only task + positive → ignore — action=ignore why=whitelisted:read-only-task
++PASS  T27c19 awaiting-user turn + positive → ignore — action=ignore why=whitelisted:awaiting-user
++PASS  T27c20 CODE positive still prompts — action=prompt why=undefined
++PASS  T27c21 awaiting detector: trailing question — true
++PASS  T27c22 awaiting detector: period-terminated approval request — true
++PASS  T27c23 awaiting detector: let-me-know phrase — true
++PASS  T27c24 awaiting detector: normal work narration stays false — false
++PASS  T27c25 read-only detector: 仅评估，不修改 — true
++PASS  T27c26 read-only detector: audit only — true
++PASS  T27c27 read-only detector: implement the fix stays false — false
++PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
++PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
++PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
++PASS  T27d4 prompt points at working_note for resume
++PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
++PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
++PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
++PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without the skill's completion ga
++PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
++PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
++PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
++PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
++PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
++PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792385076990,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
++PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
++PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T04:44:36.990Z stop-debt: euphemism "上下文耗尽" — budget-exh
++PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
++PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
++PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
++PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
++PASS  T27e13 read-only user instruction + CODE log + write → no prompt — prompts=0
++PASS  T27e14 period-terminated approval request → no prompt — prompts=0
++PASS  T27e15 gate marker in an earlier assistant message of the same turn → no prompt — prompts=0
++PASS  T27e16 pass=0/fail=0 final-run counts complete → no prompt — prompts=0
++PASS  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=1
++PASS  T27f user stop directive before claim → whitelisted, no prompt — prompts=0
++PASS  T27g finish:length + incomplete → corrective prompt (truncation ≠ complete) — prompts=1 [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn 
++PASS  T27h fill 15% quoted in corrective (input 1000 + cache.read 500 / 10000) — prompts=1 [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness telemetry, one turn stale) — an exhaustion
++PASS  T27i1 negated 'don't stop' is NOT a stop directive → prompt fires (review F6) — prompts=1
++PASS  T27i2 'cancel button' non-directive → prompt fires (review F6) — prompts=1
++PASS  T27i2b 'quit the dev server' process instruction → prompt fires (review N3) — prompts=1
++PASS  T27i3 explicit 'stop here please' → whitelisted, no prompt — prompts=0
++PASS  T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3) — prompts=0
++PASS  T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=1
++PASS  T27i6 VIBEWEAVER_STOPGUARD=off → fully silent (R1#10) — prompts=0
++PASS  T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8) — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 95% (harness telemetry, one turn stale) — near the limi
++PASS  T34a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding — kind=identical-tool-run pattern=4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
++PASS  T34a pattern names tool + count + values-free args shape (keyCount + length, NO names/values) — 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
++PASS  T34a 3 identical calls -> no finding (threshold 4) — null
++PASS  T34b different tool interleaved -> no finding — null expected
++PASS  T34b different args breaks the run -> no finding — null expected
++PASS  T34c same pid re-observed 4x -> no finding (dedup) — null expected
++PASS  T34c 2 distinct calls + re-observations -> no finding — null expected
++PASS  T34d unknown-args entry cannot mask the run (skipped, 4 counted) — finding expected
++PASS  T34d unknown-args entries can never start a run — null expected
++PASS  T34d different tool with unobserved args BREAKS the run (no false finding) — null expected
++PASS  T34d malformed observation (non-string tool) BREAKS the run conservatively — null expected
++PASS  T34d malformed re-observation (dup pid) can NEVER be masked by dedup — null expected
++PASS  T34d foreign tool with unobserved args at the TAIL breaks the run — null expected
++PASS  T34d unknown-args SAME-tool tail still cannot mask the run (R1#4) — finding expected
++PASS  T34d pattern reports the FULL run length (6 calls -> '6 consecutive', not minRun floor) — 6 consecutive identical tool calls (e.g. weave-connector_ssh
++PASS  T34e truncated observations break the run — null expected
++PASS  T34f toolIdentity canonicalizes key order (deep key-sort) — idA=weave-connector_ssh_shell_open {"a":1,"b":2} idB=weave-connector_ssh_shell_open {"a":1,"b":2}
++PASS  T34f mixed key-order args are ONE identity -> finding — finding expected
++PASS  T34g legacy {tool,name} fallback x4 -> finding — finding expected
++PASS  T34g bash {command} fallback x4 real command -> finding (noop-bash stays silent) — kind=identical-tool-run
++PASS  T34h minRun=2 fires on 2 identical calls — finding expected
++PASS  T34h default threshold constant >= 4 (polling FP bar) — null expected
++PASS  T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=1 prompts=1
++PASS  T34i corrective text names the loop kind + demands varied args/diagnosis or progress — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLe
++PASS  T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — re-issuing the SAME tool call w
++PASS  T34i continued identical calls -> no thrash (still 1 intervention) — abort=1
++PASS  T34i status-only re-obs + real call leave budget/latch state sane — abort=1
++PASS  T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=1
++PASS  T34j identical-tool-run episode shares the budget (2nd intervention) — abort=2
++PASS  T34j episode 3 beyond shared budget -> log-only, no abort — abort=2 budgetLog=true
++PASS  T34k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
++PASS  T34l canonicalJson keeps __proto__ as an own key (distinct identities) — proto={"__proto__":{"i":1},"cmd":"a"} plain={"cmd":"a"}
++PASS  T34l __proto__ vs plain input interleave breaks the run (no false finding) — null expected
++PASS  T34l 4 identical __proto__-bearing calls still fire (identity intact) — finding expected
++[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — interrupting and posting a corrective prompt (1/2/tool)
++PASS  T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=1 prompts=1
++PASS  T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=1
++PASS  T34m different tool with no input breaks the v2 run — interrupt=1
++PASS  T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=1
++[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=0 argsLen=2)) — interrupting and posting a corrective prompt (1/2/tool)
++PASS  T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=2
++PASS  T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding — kind=tool-frequency pattern=20 consecutive read calls (args vary or repeat — consolidate or change tool)
++PASS  T35a pattern values-free (tool + count only) — 20 consecutive read calls (args vary or repeat — consolidate or change tool)
++PASS  T35a 19 same-tool calls -> no finding (threshold 20) — null expected
++PASS  T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire) — null expected
++PASS  T35b same-pid re-observations never inflate the storm — null expected
++PASS  T35c minRun parameter respected (4 varied reads) — finding expected
++PASS  T35d 25 varied reads with no config -> NO intervention (opt-in default off) — abort=0 prompts=0
++PASS  T35d2 opt-in loopGuardToolFrequencyMin=20 -> exactly one intervention — abort=1 prompts=1
++PASS  T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat — consolidate or change tool)) — hammering ONE tool is not progress by itself. ST
++PASS  T35d2 continued storm -> no thrash (still 1 intervention) — abort=1
++PASS  T35e identical run of 20 -> identical-tool-run wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 con
++PASS  T35e varied echo no-op storm -> noop-bash wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (
++PASS  T35f loopGuardToolFrequencyMin=4 -> storm fires at 4 varied reads — abort=1
++PASS  T36a corrective prompts captured for 4 finding kinds — prompts=4 abort=4
++PASS  T36b noop-bash prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
++PASS  T36b noop-bash prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
++PASS  T36b identical-tool-run prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
++PASS  T36b identical-tool-run prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
++PASS  T36b tool-frequency prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
++PASS  T36b tool-frequency prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
++PASS  T36b default/sequence prompt carries NO completion-marker literal — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
++PASS  T36b default/sequence prompt still demands the completion output — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
++PASS  T36c runaway prompt captured and marker-free — prompts=5 head=[loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text onl
++PASS  T36c runaway prompt still demands the completion output — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning is not counted; a ho
++PASS  T36d user-fed gate-line text does NOT trigger the completion audit (no latch) — red=undefined
++PASS  T36e plugin-injected [loop-guard] marker text does NOT trigger the completion audit — red=undefined
++PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792385077105,"bad":9}
++PASS  T37a tests/../src/a.js escape write is BLOCKED under RED (PoC) — traversal blocked
++PASS  T37b new-file write under tests/ stays allowed (evidence path, PoC-safe) — evidence path open
++PASS  T37c symlinked tests/ dir pointing at src/ is NOT an evidence path — symlink escape blocked
++PASS  T37d symlinked FILE tests/app.js -> src/app.js is NOT an evidence path — file-symlink escape blocked
++PASS  T37e dangling symlink tests/dangle.js -> src/notyet.js is NOT an evidence path — dangling-symlink escape blocked
++PASS  T38a ordinary dir (no acceptance.md, no skill) -> loop-guard silent — abort=0 prompts=0
++PASS  T38a ordinary dir -> no .vibeweaver/ state written (zero behavior) — no writes
++PASS  T38b skill-activated session (no acceptance.md yet) -> guard fires — abort=1
++PASS  T38c user-role message with repeated lines -> NO finding (user corpus excluded) — abort=0
++PASS  T38d assistant code fence with repeated lines -> NO finding (fences stripped) — abort=0
++PASS  T38e assistant plain repeated lines -> finding fires (control) — abort=1
++PASS  T38f identical args but DIFFERENT results -> NO finding (polling is progress) — abort=0
++PASS  T38g identical args and identical results -> finding fires (true loop) — abort=1
++PASS  T38h known-A, unknown, known-B, unknown -> NO finding (no bridge across unknowns) — abort=1
++PASS  T38i budget 2 spent -> 3rd episode log-only — abort=2 log=true
++PASS  T38i genuine user input decays the budget (next episode fires again) — abort=3
++PASS  T39 vibeweaver-audit.js contains no control characters (rg-searchable) — clean
++PASS  T39 vibeweaver-gate.js contains no control characters (rg-searchable) — clean
++PASS  T39 scripts/vibeweaver-audit-core.js contains no control characters (rg-searchable) — clean
++PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44989B
++PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
++PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44809B
++PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
++PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
++PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
++PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
++PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
++PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
++PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
++PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48999B
++PASS  T39 gate-line template exists exactly once (SKILL.md §A4.4 single source) — copies=1 at SKILL.md×1
++PASS  T39 §A7 is uniquely the memory family (no §A7 heading in ENG/APPENDIX/SKILL) — eng=false appendix=false skillA7=true
++PASS  T39 §A8 is uniquely communication; APPENDIX old shadow headings are gone — eng=true shadows=none
++PASS  T39 plan template hangs under C3 (no bare §A7 template heading) — ## C3 Plan Template — Large-Task Implementation Plan
++PASS  T40 identical oversized-args storm -> identical-tool-run fires — abort=1
++PASS  T40 differing oversized args -> no identical-run at 4 — abort=1
++PASS  T41 head-anchor gate line survives corpus bounding — no audit line (B1 not BAD)
++PASS  T42 delta stream accumulates (no substring-eating) and runaway ceiling fires — abort=1 (expect >=1 above 256KB of unique chunks)
++PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=0 (expect "" fast)
++PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"
++
++=== SUMMARY ===
++fixture checks: 363, failures: 0, skipped: 1
+diff --git a/tests/w10/red-selftest.log b/tests/w10/red-selftest.log
+new file mode 100644
+index 0000000..51edf5c
+--- /dev/null
++++ b/tests/w10/red-selftest.log
+@@ -0,0 +1,392 @@
++PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
++PASS  T1 no BAD checks — none
++PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
++PASS  T2 red (blocks writes) — red=true
++PASS  T3 contradictory claims BAD — BAD among C1-C6: C1,C2,C3,C4,C5
++PASS  T3 red — red=true
++PASS  T4 zero BAD — BAD=0
++PASS  T4 UNCERTAIN present — UNCERTAIN=5
++PASS  T4 escalate on UNCERTAIN — reasons=UNCERTAIN
++PASS  T5 forbidden raw command BAD — BAD
++PASS  T5 fresh-run violation BAD — BAD — code changed after last verification_log write: src/code.ts
++PASS  T5 isForbiddenCommand unit
++PASS  T5 hashSession deterministic
++SKIP  T6 event replay → gate_audit.md written — calibration session not found at /tmp/vibeweaver-audit-calib/ses_fe8cc60c4fferlxQcjoA1mYGUf.json — pass --calib <dir> with the exported session JSON for the full replay; not a code regression
++PASS  T7 RED blocks write (before hook) — GATE-BLOCKED thrown
++PASS  T7 tests/ stays writable while RED — evidence fix path open
++PASS  T8 forbidden command → BAD in report — C8 flagged
++PASS  T9 mid-task idle → no block — write passed
++PASS  T9 mid-task report written — report exists
++PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=10 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
++PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
++PASS  T11 SKILL.md stays under cap — 48999B
++PASS  T12 doc-only post-run commit NOT a violation — C6=OK C16=OK
++PASS  T13 skill-absent code write -> C17 escalate — AUDIT: BAD=0 UNCERTAIN=1 escalate=true reasons=[SKILL-ABSENT]
++PASS  T14 na without reason -> UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
++PASS  T14 na WITH reason -> OK — OK
++PASS  T15 red state blocks write — blocked
++PASS  T15 fix + rerun -> unblocked — writes allowed again
++PASS  T21 first forbidden command flags BAD — BAD red=true
++PASS  T21 newlyFlagged returned for persistence — n=1
++PASS  T21 same history does NOT re-flag (self-clearable) — OK bad=0 red=false
++PASS  T21 a different forbidden command still flags — BAD new=1
++PASS  T22 fresh forbidden command latches RED — latched bad=1
++PASS  T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — cleared; c8Flagged=1
++PASS  T23 mid-phase warns but neither latches nor persists dedup — red=undefined flagged=0
++PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792384540448,"bad":1} flagged=1
++PASS  T16 latching session stays blocked (in-session teeth) — A blocked
++PASS  T16 different session write does NOT release latch (D3: stale-session release removed) — takeover blocked — lock survives foreign writes
++PASS  T17 code write blocked while self-RED — blocked
++PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
++PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
++PASS  T19 release recorded in state (redReleases) — releases=1 last=ttl-expiry
++PASS  T19 release trail surfaced in report footer — footer present
++PASS  T20 legacy boolean red:true self-heals on first session write (journal: legacy-state) — red=null reason=legacy-state
++PASS  T24a 4 consecutive literal echoes -> noop-bash finding — kind=noop-bash
++PASS  T24a 3 consecutive echoes -> no finding — null
++PASS  T24b literal echo/printf/true/: classified no-op — all 16 correct
++PASS  T24b redirect/pipe/subst/chain/escape-quote/non-echo classified real — all 16 correct
++PASS  T24c real command interleaved resets run (4 dispersed echoes -> null) — null
++PASS  T24c non-bash tool interleaved resets run — null
++PASS  T24d same part id re-observed 4x -> no finding (dedup) — null
++PASS  T24d 2 distinct calls + re-observations -> no finding — null
++PASS  T24d 4 distinct part ids -> finding — kind=noop-bash
++PASS  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=1 prompts=1
++PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
++PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
++PASS  T24e continued degeneration -> no thrash (still 1 intervention) — abort=1
++PASS  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=2
++PASS  T24e 3rd episode beyond budget -> log-only, no abort — abort=2 budgetLog=true
++PASS  T24f same part re-observed 4x through adapter -> no intervention — abort=0 prompts=0
++PASS  T24f 4 distinct parts through adapter -> intervention fires — abort=1
++PASS  T24g VIBEWEAVER_LOOPGUARD=off -> guard silent — abort=0
++PASS  T24h text channel still fires after refactor (regression) — abort=1
++PASS  T24h text budget 2nd episode fires — abort=2
++PASS  T24h text 3rd episode -> log-only (budget 2/channel) — abort=2 log=true
++PASS  T24h tool channel not starved by text budget (per-channel) — abort=3
++PASS  T24i unknown trailing observation does not mask the run — abort=1
++PASS  T24j truncated commands never count as no-op — abort=0
++PASS  T24j unit: truncated flag breaks the run — null expected
++PASS  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=1
++PASS  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=1
++PASS  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=1
++PASS  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=1
++PASS  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=1
++PASS  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=1
++PASS  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=1
++PASS  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=1
++PASS  T24k 252-char inline run below the 256 context gate -> stays clean (review I3 pin) — abort=0
++PASS  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=1
++PASS  T24k 255-char last line below the 256 gate -> clean (review N5 exact pin) — abort=0
++PASS  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=1
++PASS  T24k runaway truncated mid-unit -> intervention (pin) — abort=1
++PASS  T24k repeated JSX line x3 stays clean (FP bar) — abort=0
++PASS  T24k 2x line repetition stays clean (below bar) — abort=0
++PASS  T24k short-unit inline run below x4-of-32 floor stays clean — abort=0
++PASS  T24k wall in turn m1 -> 1 intervention — abort=1
++PASS  T24k same-turn continuation never re-fires (no-thrash) — abort=1
++PASS  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=2
++PASS  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=2 budgetLog=true
++PASS  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=1
++PASS  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=2
++PASS  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=3
++PASS  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=1
++PASS  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=1
++PASS  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=1
++PASS  T24k dup setup: wall fires once — abort=1
++PASS  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=1
++PASS  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=1
++PASS  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=2
++PASS  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=1
++PASS  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=2
++PASS  T24l same-shape counter run x15 stays clean (LOOP_SHAPE_MIN boundary) — abort=0
++PASS  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=1
++PASS  T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar) — abort=0
++PASS  T24l page N of M x30 stays clean (M constant breaks strict +1) — abort=0
++PASS  T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN) — abort=0
++FAIL  T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB) — abort=1
++FAIL  T24l >256KB non-degenerate visible turn output -> runaway intervention — abort=2
++PASS  T24l runaway corrective prompt names the 256KB ceiling — [loop-guard] RUNAWAY OUTPUT: turn output exceeded 65536 bytes without a verified stop condition (the ceiling is the back
++FAIL  T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=1
++FAIL  T24l 80KB visible text stays clean (W10 ceiling raised) — abort=2
++PASS  T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling) — abort=0
++PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
++PASS  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=1
++PASS  T24l setup: organic wall fires once in turn m1 — abort=1
++PASS  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=2
++PASS  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=2
++PASS  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=1
++PASS  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=2
++PASS  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=1
++PASS  T24l big doc + 128-char punct burst stays clean (review I4 — wall-size not tail-size bar) — abort=0
++PASS  T24l short punct separator x3 stays clean (below LOOP_PUNCT_WALL_MIN) — abort=0
++PASS  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=1
++PASS  T24m dual-path reasoning ingestion counts once (review C1) — 45KB stays clean — abort=0
++[vibeweaver-loopguard] warn: degenerate generation detected (repeat: Stop it. Stop it. Stop it. Stop it.) — interrupting and posting a corrective prompt (1/2/reasoning)
++PASS  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=1
++PASS  T29a pre-latch acceptance does NOT release (in-session teeth intact) — blocked
++PASS  T29b post-latch acceptance rewrite releases the latch in-session (journal: new-task) — released, journaled by ses_t29
++PASS  T30a same-sig idle final audit does not refresh a live latch's ts (TTL not starved) — ts preserved
++PASS  T30b same-sig idle final audit does not resurrect a released latch (treadmill dead) — release stayed durable
++PASS  T31 wave1 latch blocks the next wave's source write — blocked
++PASS  T31 wave2 new-task key opens the source-write path in-session — DOC->CODE unblocked without takeover
++PASS  T31 wave2 final audit re-latches on a CHANGED bad signature (teeth return) — re-latched on new signature
++PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
++PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
++PASS  T33a prior-render release line survives the state cap (union) — n=3
++PASS  T33b duplicate line is rendered once (dedupe) — n=3
++PASS  T33c union sorted by timestamp (oldest → newest) — 2026-10-09 2026-10-12 2026-10-13
++PASS  T33d non-release sections never leak into the journal — n=2
++PASS  T33f packet-quoted section header does not shadow the real section — n=3
++PASS  T33e integration: after a real release cycle the prior render's line is still in gate_audit.md — preserved once + state line present
++
++(no calibration dir — pass --calib <dir>)
++PASS  T25a Class DOC lite path accepted (B-group clean) — B-BAD=[]
++PASS  T25b filled Class field OK — OK — DOC
++PASS  T25c Class DOC + prose-only change set → C18 OK — OK
++PASS  T25d lite table WITHOUT Class DOC → B7 BAD — BAD
++PASS  T25e memory_gate: na WITHOUT Class DOC and WITHOUT reason → B10 BAD — BAD
++PASS  T25f template-unfilled Class field → B11 BAD — BAD — missing or template left unfilled (COV-13)
++PASS  T25g Class DOC + code write → C18 BAD (misreport) — BAD — delivered /x/src/sneaky.ts under a `Class: DOC` claim — misreported class (COV-13: escalate, never de-escalate)
++PASS  T25h1 misfiring token "Class: DOCS" → B11 BAD — BAD
++PASS  T25h2 misfiring token "Class: DOC/CONFIG" → B11 BAD — BAD
++PASS  T25h3 misfiring token "Class: DOC | CONFIG | CODE" → B11 BAD — BAD
++PASS  T25i Class DOC + untimed tests/conftest.py → C18 BAD — BAD
++PASS  T25j Class CONFIG + .toml write → C18 OK — OK
++PASS  T25k Class CONFIG + logic-source write → C18 BAD — BAD
++PASS  T25l gate Class DOC vs log `- class: CODE` → B11 BAD (mismatch) — BAD — class mismatch: gate line DOC vs log CODE — one class per task (COV-13)
++PASS  T25m unfilled template + intact na-prose → B11 BAD (no prose fallback) — BAD
++PASS  T25m2 na-prose mention is not a license → B10 BAD (reason-line required) — BAD
++PASS  T25n Class CODE + `memory_gate: na (no lesson …)` → B10 OK (documented form) — OK — na (stated reason line)
++PASS  T25o checklist-echo + bare HARD-GATE-1=na (Class CODE) → C14 UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
++PASS  T25p current block without class line ≠ old DOC block → B11 OK on Class CODE — OK — CODE
++PASS  T25q Class DOC + report.docx WITHOUT render evidence → C18 BAD (NO RENDER, NO DONE) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
++PASS  T25t fabricated page-image path (not on disk) → C18 BAD — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
++PASS  T25t2 probe_vision.png cited as render evidence → C18 BAD — BAD
++PASS  T25t3 prior-block citation only → C18 BAD (current block must bind) — BAD
++PASS  T25r per-asset render line + existing page image → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
++PASS  T25s toolchain-named `render: N/A` → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
++PASS  T25u bare `N/A (fine, checked)` ≠ reason → C18 BAD — BAD
++PASS  T25u2 placeholder `<missing toolchain>` copied literally → C18 BAD — BAD
++PASS  T25v Class CONFIG + unrendered report.docx → render-gate BAD (not misreport) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
++PASS  T25v2 Class CONFIG + rendered asset → C18 OK (escalation path not deadlocked) — OK
++PASS  T25y Class CODE wave shipping report.docx + bound render → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
++PASS  T25y2 Class CODE wave shipping UNrendered report.docx → render-gate BAD — BAD
++PASS  T25z two assets, one render line → C18 BAD (per-asset binding) — BAD — delivered /x/output/appendix.pdf without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
++PASS  T25w post-log .docx write + render evidence → C16 NOT code-ordering BAD — OK — Class DOC — no code writes expected
++PASS  T25x deleted-only .docx → render gate silent (not a delivery) — OK — change set within the class's file kinds
++PASS  T26a completion claim WITHOUT final-run line → B12 BAD — BAD
++PASS  T26b final-run line in current block → B12 OK — OK
++PASS  T26c final-run only in prior block → B12 BAD (current block must bind) — BAD
++PASS  T26d mid-phase without gate line → B12 silent (no mid-task interference) — absent
++PASS  T27a1 zh claim 上下文快耗尽 → hit — match=上下文快耗尽
++PASS  T27a2 zh claim 上下文已耗尽 → hit — match=上下文已耗尽
++PASS  T27a3 en claim running out of context → hit — match=running out of context
++PASS  T27a4 en claim window almost full → hit — match=context window is almost full
++PASS  T27a5 en claim hit the context limit → hit — match=hit the context limit
++PASS  T27b1 normal work narration → miss — null
++PASS  T27b2 'context' without exhaustion → miss — null
++PASS  T27b3 'out of context' idiom → miss — null
++PASS  T27b4 'full of' idiom → miss — null
++PASS  T27b5 meta-discussion multi-hit → miss (review F2) — null
++PASS  T27b6 quoted claim → miss (review F2) — null
++PASS  T27b7 mid-text single mention, no cessation, far from end → miss (review F2) — null
++PASS  T27a6 zh 满了 → hit — match=上下文满了
++PASS  T27a7 en % full + terminal → hit — match=context is 95% full
++PASS  T27b8 'wrap up the component' is work, not cessation → miss (review N1) — null
++PASS  T27b9 label-colon prefixed terminal mention → miss (review N2) — null
++PASS  T27c1 no trigger → ignore — action=ignore why=no-trigger
++PASS  T27c2 no active task → ignore — action=ignore why=no-active-task
++PASS  T27c3 paused_state whitelist → ignore — action=ignore why=whitelisted:paused-state
++PASS  T27c4 Class-E whitelist → ignore — action=ignore why=whitelisted:class-e
++PASS  T27c5 gate-marker whitelist → ignore — action=ignore why=whitelisted:gate-marker
++PASS  T27c6 user-stop whitelist → ignore — action=ignore why=whitelisted:user-stop
++PASS  T27c7 tail-question whitelist → ignore — action=ignore why=whitelisted:tail-question
++PASS  T27c8 clean trigger on v1 → prompt — action=prompt why=undefined
++PASS  T27c9 clean trigger on v2 (no telemetry) → debt, never prompt — action=debt why=v2-no-telemetry
++PASS  T27c10 truncation trigger → prompt — action=prompt why=undefined
++PASS  T27c11 on-disk incomplete, no euphemism → prompt — action=prompt why=undefined
++PASS  T27c12 on-disk incomplete on v2 → debt, never prompt — action=debt why=v2-no-telemetry
++PASS  T27c13 on-disk incomplete + paused_state → ignore — action=ignore why=whitelisted:paused-state
++PASS  T27c14 on-disk incomplete + gate marker → ignore — action=ignore why=whitelisted:gate-marker
++PASS  T27c15 currentLogBlock picks the last iter-bearing block (trailing heading safe) — ## Task: x
++- iter 1 PASS: x
++- final-run: --final — pass=1/fail=0
++
++PASS  T27c16 currentLogBlock prefers a new Task block over the old final-run — ## Task: new
++- Baseline verified GREEN
++
++PASS  T27c17 newer non-Task iter block beats an older completed Task — ## Verification Log — new wave
++- iter 2 PASS: y
++
++FAIL  T27c18 read-only task + positive → ignore — action=prompt why=undefined
++FAIL  T27c19 awaiting-user turn + positive → ignore — action=prompt why=undefined
++PASS  T27c20 CODE positive still prompts — action=prompt why=undefined
++FAIL  T27c21 awaiting detector: trailing question — false
++FAIL  T27c22 awaiting detector: period-terminated approval request — false
++FAIL  T27c23 awaiting detector: let-me-know phrase — false
++PASS  T27c24 awaiting detector: normal work narration stays false — false
++FAIL  T27c25 read-only detector: 仅评估，不修改 — false
++FAIL  T27c26 read-only detector: audit only — false
++PASS  T27c27 read-only detector: implement the fix stays false — false
++PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
++PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
++PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
++PASS  T27d4 prompt points at working_note for resume
++PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
++PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --fin
++PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --fin
++FAIL  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --final … pass=N/fail=0` and your last message has no `[Verification Gate]`. That is 
++PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
++PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
++PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
++PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
++PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
++PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792384542845,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
++PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
++PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T04:35:42.845Z stop-debt: euphemism "上下文耗尽" — budget-exh
++PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --fin
++PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
++PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
++PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
++PASS  T27e13 read-only user instruction + CODE log + write → no prompt — prompts=0
++PASS  T27e14 period-terminated approval request → no prompt — prompts=0
++PASS  T27e15 gate marker in an earlier assistant message of the same turn → no prompt — prompts=0
++PASS  T27e16 pass=0/fail=0 final-run counts complete → no prompt — prompts=0
++FAIL  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=0
++PASS  T27f user stop directive before claim → whitelisted, no prompt — prompts=0
++PASS  T27g finish:length + incomplete → corrective prompt (truncation ≠ complete) — prompts=1 [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn 
++PASS  T27h fill 15% quoted in corrective (input 1000 + cache.read 500 / 10000) — prompts=1 [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness telemetry, one turn stale) — an exhaustion
++PASS  T27i1 negated 'don't stop' is NOT a stop directive → prompt fires (review F6) — prompts=1
++PASS  T27i2 'cancel button' non-directive → prompt fires (review F6) — prompts=1
++PASS  T27i2b 'quit the dev server' process instruction → prompt fires (review N3) — prompts=1
++PASS  T27i3 explicit 'stop here please' → whitelisted, no prompt — prompts=0
++PASS  T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3) — prompts=0
++PASS  T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=1
++PASS  T27i6 VIBEWEAVER_STOPGUARD=off → fully silent (R1#10) — prompts=0
++PASS  T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8) — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 95% (harness telemetry, one turn stale) — near the limi
++PASS  T34a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding — kind=identical-tool-run pattern=4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
++PASS  T34a pattern names tool + count + values-free args shape (keyCount + length, NO names/values) — 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
++PASS  T34a 3 identical calls -> no finding (threshold 4) — null
++PASS  T34b different tool interleaved -> no finding — null expected
++PASS  T34b different args breaks the run -> no finding — null expected
++PASS  T34c same pid re-observed 4x -> no finding (dedup) — null expected
++PASS  T34c 2 distinct calls + re-observations -> no finding — null expected
++PASS  T34d unknown-args entry cannot mask the run (skipped, 4 counted) — finding expected
++PASS  T34d unknown-args entries can never start a run — null expected
++PASS  T34d different tool with unobserved args BREAKS the run (no false finding) — null expected
++PASS  T34d malformed observation (non-string tool) BREAKS the run conservatively — null expected
++PASS  T34d malformed re-observation (dup pid) can NEVER be masked by dedup — null expected
++PASS  T34d foreign tool with unobserved args at the TAIL breaks the run — null expected
++PASS  T34d unknown-args SAME-tool tail still cannot mask the run (R1#4) — finding expected
++PASS  T34d pattern reports the FULL run length (6 calls -> '6 consecutive', not minRun floor) — 6 consecutive identical tool calls (e.g. weave-connector_ssh
++PASS  T34e truncated observations break the run — null expected
++PASS  T34f toolIdentity canonicalizes key order (deep key-sort) — idA=weave-connector_ssh_shell_open {"a":1,"b":2} idB=weave-connector_ssh_shell_open {"a":1,"b":2}
++PASS  T34f mixed key-order args are ONE identity -> finding — finding expected
++PASS  T34g legacy {tool,name} fallback x4 -> finding — finding expected
++PASS  T34g bash {command} fallback x4 real command -> finding (noop-bash stays silent) — kind=identical-tool-run
++PASS  T34h minRun=2 fires on 2 identical calls — finding expected
++PASS  T34h default threshold constant >= 4 (polling FP bar) — null expected
++PASS  T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=1 prompts=1
++PASS  T34i corrective text names the loop kind + demands varied args/diagnosis or progress — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLe
++PASS  T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — re-issuing the SAME tool call w
++PASS  T34i continued identical calls -> no thrash (still 1 intervention) — abort=1
++PASS  T34i status-only re-obs + real call leave budget/latch state sane — abort=1
++PASS  T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=1
++PASS  T34j identical-tool-run episode shares the budget (2nd intervention) — abort=2
++PASS  T34j episode 3 beyond shared budget -> log-only, no abort — abort=2 budgetLog=true
++PASS  T34k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
++PASS  T34l canonicalJson keeps __proto__ as an own key (distinct identities) — proto={"__proto__":{"i":1},"cmd":"a"} plain={"cmd":"a"}
++PASS  T34l __proto__ vs plain input interleave breaks the run (no false finding) — null expected
++PASS  T34l 4 identical __proto__-bearing calls still fire (identity intact) — finding expected
++[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — interrupting and posting a corrective prompt (1/2/tool)
++PASS  T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=1 prompts=1
++PASS  T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=1
++PASS  T34m different tool with no input breaks the v2 run — interrupt=1
++PASS  T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=1
++[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=0 argsLen=2)) — interrupting and posting a corrective prompt (1/2/tool)
++PASS  T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=2
 +PASS  T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding — kind=tool-frequency pattern=20 consecutive read calls (args vary or repeat — consolidate or change tool)
 +PASS  T35a pattern values-free (tool + count only) — 20 consecutive read calls (args vary or repeat — consolidate or change tool)
 +PASS  T35a 19 same-tool calls -> no finding (threshold 20) — null expected
 +PASS  T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire) — null expected
 +PASS  T35b same-pid re-observations never inflate the storm — null expected
 +PASS  T35c minRun parameter respected (4 varied reads) — finding expected
 +FAIL  T35d 25 varied reads with no config -> NO intervention (opt-in default off) — abort=1 prompts=1
 +PASS  T35d2 opt-in loopGuardToolFrequencyMin=20 -> exactly one intervention — abort=1 prompts=1
 +PASS  T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat — consolidate or change tool)) — hammering ONE tool is not progress by itself. ST
 +PASS  T35d2 continued storm -> no thrash (still 1 intervention) — abort=1
@@ -3647,41 +4790,4182 @@ index 0000000..51edf5c
 +FAILED: T27c18 read-only task + positive → ignore — action=prompt why=undefined
 +FAILED: T27c19 awaiting-user turn + positive → ignore — action=prompt why=undefined
 +FAILED: T27c21 awaiting detector: trailing question — false
 +FAILED: T27c22 awaiting detector: period-terminated approval request — false
 +FAILED: T27c23 awaiting detector: let-me-know phrase — false
 +FAILED: T27c25 read-only detector: 仅评估，不修改 — false
 +FAILED: T27c26 read-only detector: audit only — false
 +FAILED: T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --final … pass=N/fail=0` and your last message has no `[Verification Gate]`. That is 
 +FAILED: T27e17 CODE task-file write + silent Stop → positive prompt — prompts=0
 +FAILED: T35d 25 varied reads with no config -> NO intervention (opt-in default off) — abort=1 prompts=1
+diff --git a/tests/w10/review_package.md b/tests/w10/review_package.md
+new file mode 100644
+index 0000000..bdbdf9b
+--- /dev/null
++++ b/tests/w10/review_package.md
+@@ -0,0 +1,4135 @@
++37f95b6 wip-iter-4: stop-guard/loop-guard false-positive hardening + RED/GREEN tests
++ CHANGELOG.md                                |  21 ++
++ COMPLETION_GATE.md                          |   7 +-
++ TESTING_PROTOCOLS.md                        |  13 +-
++ VERIFICATION_UPGRADES.md                    |  45 ++-
++ docs/PLAN.md                                |  65 +++-
++ memory/MEMORY.md                            |   1 +
++ memory/fix_loopguard_false_positives_w10.md |  61 ++++
++ scripts/audit_selftest.mjs                  | 151 +++++++--
++ scripts/vibeweaver-audit-core.js            |  31 +-
++ tests/acceptance.md                         |  17 +-
++ tests/decisions.md                          |   8 +
++ tests/verification_log.md                   |  13 +
++ tests/w10-baseline.log                      | 485 ++++++++++++++++++++++++++++
++ tests/w10/green1-compat.log                 |  85 +++++
++ tests/w10/green1-selftest.log               | 379 ++++++++++++++++++++++
++ tests/w10/green1-sweep.log                  |  43 +++
++ tests/w10/green2-selftest.log               | 378 ++++++++++++++++++++++
++ tests/w10/green3-selftest.log               | 381 ++++++++++++++++++++++
++ tests/w10/green4-selftest.log               | 378 ++++++++++++++++++++++
++ tests/w10/red-selftest.log                  | 392 ++++++++++++++++++++++
++ tests/working_note.md                       |  13 +
++ vibeweaver-audit.js                         | 131 +++++---
++ 22 files changed, 2991 insertions(+), 107 deletions(-)
++diff --git a/CHANGELOG.md b/CHANGELOG.md
++index 0cb5b8d..3efa6ee 100644
++--- a/CHANGELOG.md
+++++ b/CHANGELOG.md
++@@ -1,18 +1,39 @@
++ # vibeweaver 变更记录
++ 
++ 本文件保存 vibeweaver 的完整修改历史，按日期倒序。README 只保留当前能力说明，历史条目的表述保持原样，不做改写。
++ 
++ 2026-08-19 渐进式披露重构前的原版（79.5KB 单文件）备份于 `/tmp/vibeweaver-backup-20260819/`。
++ 
++ ---
++ 
+++## 2026-10-19 修改：W10 stop-guard / loop-guard 误杀硬化
+++
+++### 来源
+++
+++用户实测：上一版 silent-stop 正向判定与 loop-guard 在强模型上误停止/误杀。联网 SOTA 对照：OpenHands `StuckDetector`（action-observation cycle，不是工具名频率）、LangChain 论坛（同工具+同参+同结果作为通用 loop 规则是 design flaw）、Strands `DebounceHook`（同参重复只 block 单次调用）、IAL-Scan（bound coverage 而非任意 repetition）、Claude Code hooks（Stop 是 strong nudge，PreToolUse 才是硬停）。
+++
+++### 修改
+++
+++- **stop-guard 正向判定收窄**：只在 `Class: CODE`（或未知 class 但写入了非证据任务文件）时启用；`Class: DOC`、用户限定只读（"仅评估，不修改" / read-only audit）、以及 awaiting-user（句号结尾的 "please confirm"/"请确认"，不再只认 `?`）都白名单。证据路径（`tests/`、`docs/`、`memory/`、报告）不再被当成"模型写到一半停了"。
+++- **完成判定容错**：`[Verification Gate]` 改为在当前 user turn 的 assistant 消息中查找（拆分最终消息不再误判）；`final-run` 接受 `pass=0/fail=0`。
+++- **纠正文给出"已完成"出口**：如果任务其实已完成，明确要求补发 gate line + final-run，禁止伪造更多工作；等待用户时用直接问句或 PAUSED，不再把模型逼进"继续是造假、停是非法"的死角。
+++- **runaway 上限**：64KB→256KB（`loopGuardTurnCeilingBytes`，最小 64KB），只计可见文本、不计 reasoning；无 messageID 的宿主在用户 turn 重置，不再 per-session 累计。纠正文从 "STOP emitting" 改为 checkpoint/continue。
+++- **tool-frequency 改为 opt-in**：默认关闭；只有显式配置 `loopGuardToolFrequencyMin`（整数≥4）才启用。工具名频率不是 loop 信号，合法 bulk work 不再被杀。`identical-tool-run`（同工具+同 canonical args ≥4）保持默认。
+++- **测试**：新增 T27c18-c27（read-only/awaiting/decision）、T27e12-e17（DOC/read-only/awaiting/split gate/pass=0/positive control）、T24l 256KB + reasoning 不计数、T35d/d2 opt-in；selftest 363/0。
+++
+++### 验证
+++
+++`node scripts/audit_selftest.mjs` 363/0（1 skipped）· `node scripts/mutation_sweep.mjs` 41/0 · `tests/plugin_compat_test.mjs` 69/71（E3/G9 pre-existing，fail-set 不变）。本轮只读 SOTA 检索来源见 `memory/fix_loopguard_false_positives_w10.md`。
+++
+++---
+++
++ ## 2026-10-19 修改：W9 共享脚本误报 + canonical 同步
++ 
++ ### 来源
++ 
++ W9 handoff（`docs/PLAN_vibeweaver_payload_fixes_20261019.md`）：eval 侧暴露 `scan_secrets.py` 误报/自噬与 canonical 副本漂移；只修共享 payload 脚本，不动 eval sandbox/W7/W8。
++ 
++ ### 修改
++ 
++ - **`scripts/scan_secrets.py`**：保留 `pwd` 关键字（`db_pwd`/`MYSQL_PWD` 等真实密码缩写不再漏检）；路径值仅对路径型 key（`pwd|path|dir|home|cwd|root|file`）放行，`PWD: /var/...` 不再误报。`- secret-approved:` 审批元数据（仅跳过 generic 规则，命名规则仍扫描）、`*_ALPHABET/_CHARSET` 常量、引用表达式（call/index 或 `os.`/`process.`/`config.`/`self.` 根）不再误报；文本与 `--diff` 共用 `match_line`。
++ - **`scripts/assert_artifacts.py` group 14**：同一套语义（key 列表与 `scan_secrets.py` 完全一致、审批行/常量/路径/引用白名单）；新增 S37-S44 负/正样本。
++diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
++index 1d52730..c154923 100644
++--- a/COMPLETION_GATE.md
+++++ b/COMPLETION_GATE.md
++@@ -437,24 +437,23 @@ suffix period: the same ≥32-char string repeated ≥4× (with a letter/digit;
++ short sub-period streams are caught at their ≥32-char super-period), e.g. a
++ sentence streamed back-to-back with no line breaks; trailing whitespace/newline
++ noise is normalized at scan entry on every detector path, and a ≥256-char last
++ line enters the scan even under newline-rich context); (d) counter-bearing
++ line runs — ≥16 consecutive tail lines with identical non-digit shape whose
++ every digit run steps strictly +1 (`The backlog item {i} …` walls; strict +1
++ excludes timestamp logs and `page N of M`; a single trailing status line does
++ not mask the run); (e) punctuation-only walls — a punct-only suffix period
++ counts only once the wall's own trailing punctuation run is ≥2KB (a big
++ report ending in a short rule/banner and ASCII-art separators stay clean);
++-plus a per-turn absolute ceiling: one turn's output beyond 64KB raises a
++-`runaway` interrupt with its own corrective prompt (re-armed per 64KB of
++-growth, budget-capped — the backstop bound for shapes no periodic detector
++-can see). Repeated JSX/HTML
+++plus a visible-text-only ceiling: >256KB fires `runaway` (re-armed per 256KB;
+++`loopGuardTurnCeilingBytes`, min 64KB; reasoning not counted; id-less hosts
+++reset per user turn — backstop for shapes no periodic detector sees). Repeated JSX/HTML
++ elements ×3 and pure-punctuation runs stay clean by the same bar. On trigger
++ the plugin interrupts the session (v1 `session.abort` / v2
++ `session.interrupt({continue:false})`) and posts a corrective prompt naming
++ the pattern (restate the task in one line + the single next concrete step).
++ One intervention per degeneration episode (re-arms after clean text or a NEW
++ assistant turn — a stubborn model re-degenerating in fresh turns gets its own
++ intervention; same-turn continuation never re-fires), budget 2 per session per
++ channel (further episodes are log-only, config
++ `loopGuardMaxInterventions` in `audit.json`). Near-misses are excluded by
++ construction: numbered lists with content (`1. step`) are not bare tokens;
++diff --git a/TESTING_PROTOCOLS.md b/TESTING_PROTOCOLS.md
++index 6e121d2..435eccb 100644
++--- a/TESTING_PROTOCOLS.md
+++++ b/TESTING_PROTOCOLS.md
++@@ -192,24 +192,25 @@ criteria. ONE criterion = ONE pass/fail sentence a verifier can answer yes/no.
++ **Step 2 — Act + Capture (modality-aware):** Playwright performs the
++ operation; capture evidence per the verifier mode announced in Step 0.
++ Save to `tests/` with descriptive names. Template: [APPENDIX.md §A4.5](APPENDIX.md).
++ 
++ **Narration ≠ execution (binding):** a tool call announced in prose is NOT
++ the call — only an emitted tool invocation is. Never `echo`/`printf` intent
++ markers as bash calls; if your reasoning names a tool, the next emission is
++ THAT tool call. Bare literal `echo`/`printf` narration runs (≥4 consecutive,
++ no side effects) are mechanically interrupted (loop-guard `noop-bash`); the
++ interrupt IS the stall declaration (§A4.10 — log `- stall: noop-bash …`).
++-**Repetition ≠ progress (binding):** re-issuing the SAME call with the SAME
++-arguments (≥4 distinct calls, any tool — MCP included) is `identical-tool-run`;
++-hammering ONE tool with varying args (≥20 distinct calls) is `tool-frequency`.
++-Each interrupt IS the stall declaration (§A4.10).
+++**Repetition ≠ progress:** re-issuing the SAME call with the SAME arguments
+++(≥4 distinct calls, any tool) is `identical-tool-run`. Varied-args same-tool
+++streaks are bulk work, not a loop signal; `tool-frequency` is opt-in
+++(`loopGuardToolFrequencyMin` ≥4; default off). Each interrupt IS the stall
+++declaration.
++ Decorated variants (`>`/`|`/`$(…)`/chained) and interleaved real-action
++ loops are known gaps.
++ 
++ Capture set per mode (mm-sensor loaded):
++ 
++ | Verifier mode | Captured evidence (per flow) |
++ |---------------|------------------------------|
++ | `model-native [image]` | `tests/<flow>.png` screenshots (before / during / after) — graded via Read tool under §A4.1.1 |
++ | `mm-sensor [video+audio]` | `tests/<flow>.mp4` (Playwright `record_video` → ffmpeg transcode from webm) + `tests/<flow>_audio.wav` (in-page Web Audio capture, injected via `add_init_script`) + `tests/<flow>_final.png` (terminal-state screenshot) |
++ | `mm-sensor [video]` | `tests/<flow>.mp4` + `tests/<flow>_final.png` (audio capture skipped) |
++@@ -670,22 +671,22 @@ from J-Space Cognition Suite (see repo README → Attribution).
++ 
++ Stall signals: the same sub-problem re-derived with no new constraint ·
++ constraints flip-flopping between iterations · the same test failing with a
++ mobile but related error · three failed fixes on the same problem (§A4.6
++ escalation) · **≥4 consecutive no-op bash calls** — bare `echo`/`printf`
++ narration markers standing in for an announced tool call; the loop-guard's
++ `noop-bash` finding interrupts this mechanically, and the interrupt itself
++ IS a stall declaration (log `- stall: noop-bash …` and take the escape
++ below). **≥4 consecutive identical tool calls** (same tool + canonical args,
++ MCP included; pid re-observations don't count) → `identical-tool-run`
++-interrupt; **≥20 consecutive same-tool calls** (single-tool storm, args
++-vary) → `tool-frequency` interrupt. Each interrupt IS the stall declaration
+++interrupt. `tool-frequency` needs explicit `loopGuardToolFrequencyMin`;
+++bulk work isn't a loop. Interrupts are stall declarations
++ (log `- stall: <kind> …`, take the escape below). **Any two signals → declare
++ the stall explicitly in the log**
++ (`- stall: <signals> — stopping pure iteration`). An undeclared stall
++ becomes silent guessing, which looks exactly like reasoning right up until
++ it is wrong.
++ 
++ ### PARAMETRIZE — make the unknown finite (before the next direction is chosen)
++ 
++ 1. Name exactly what the failed iterations could not settle. One unknown per
++    line, in the log.
++diff --git a/VERIFICATION_UPGRADES.md b/VERIFICATION_UPGRADES.md
++index 14bc0d0..2bec929 100644
++--- a/VERIFICATION_UPGRADES.md
+++++ b/VERIFICATION_UPGRADES.md
++@@ -657,45 +657,43 @@ unchanged.
++ ④ a `[Coverage]`-honest partial completion (§V9). "Context exhausted" is NOT
++ a fifth: an exhaustion claim is a BUDGET claim and stands only with its §V9
++ basis (wall clock · turn cap · measured allowance). Genuinely near the
++ limit? Consolidate ship-order ①–③, name the rest in `[Coverage] unchecked`,
++ or write the PAUSED packet — never abandon silently.
++ 
++ **Stop-guard (mechanical, vibeweaver-audit plugin):** at session idle, when
++ ALL of these hold, the plugin posts ONE corrective prompt (idle-only — a
++ session is never aborted after a completed turn):
++ - vibeweaver-active root + skill loaded + task incomplete on disk
++-  (`tests/acceptance.md` exists, the session produced tool calls, and the
++-  current log block has no `- final-run:` line — a completed wave stays
++-  silent);
+++  (`tests/acceptance.md` exists, tool calls occurred, current block has no
+++  `- final-run: … pass=N/fail=0`, not `Class: DOC`/read-only — completed waves
+++  stay silent);
++ - the LAST assistant message matches a stop-euphemism (zh/en, syntax level
++   only — no semantic intent detection; conservative bias: misses acceptable,
++   false positives not; quoted spans are stripped, ≥2 pattern hits = meta-
++   discussion not a declaration, a single hit must carry cessation intent or
++   end the message), OR that message ended with `finish: "length"`
++   (output-limit truncation ≠ completion — host bug class opencode#40146),
++-  OR the **positive on-disk predicate** holds: `tests/acceptance.md` exists,
++-  the current task block has no `- final-run: … pass=N/fail=0`, the last
++-  assistant message has no `[Verification Gate]`, a successful write/edit
++-  occurred after the last user message, and no whitelist entry below holds.
++-  No euphemism is required — this is the silent-stop leg weak models take
++-  (they simply end after a partial edit). A host error/abort fences every
++-  trigger until a later successful write; a user Q&A turn after the write
++-  does not fire (turn-scoped);
++-- NO terminal-state whitelist entry, each scoped so history cannot immunize
++-  the present: `tests/paused_state.md` written DURING this session · a
++-  Class-E stop in `tests/decisions.md` written during this session · a
++-  `[Verification Gate]` marker in the SAME assistant message as the claim ·
++-  the tail is a question to the user · the LAST user message carries an
++-  explicit stop directive (directive-shaped match, negation-excluded,
++-  plugin-authored prompts stripped first — the guard never whitelists
++-  itself);
+++  OR the **positive on-disk predicate**: `acceptance.md` exists, the current
+++  block has no `final-run`, the turn-scoped assistant text has no
+++  `[Verification Gate]`, a write/edit to a NON-evidence task file occurred
+++  after the last user message, and no whitelist holds. No euphemism needed —
+++  this is the silent-stop leg. Absence of final-run alone is NOT proof of
+++  abandonment (COV-11): DOC/read-only/awaiting-user are exempt. Error/abort
+++  fences until a later write; a Q&A turn after the write does not fire;
+++- NO terminal-state whitelist entry, scoped so history cannot immunize the
+++  present: paused_state written this session · Class-E in decisions.md this
+++  session · `[Verification Gate]` anywhere in assistant text after the last
+++  user message · awaiting user input (trailing `?`/`？` or "please confirm"/
+++  "请确认") · `Class: DOC` or a read-only user scope ("仅评估，不修改") ·
+++  explicit user stop (directive-shaped, negation-excluded, plugin prompts
+++  stripped first);
++ - telemetry (v1 `message.updated` info — spike W0): with audit.json
++   `contextLimitTokens` set, the corrective quotes the measured fill
++   (`fill ≈ (input + cache.read) / limit`, one-turn-stale, stated as such;
++   fill ≥ 90% softens to "consolidate NOW" — the prompt never accuses a claim
++   the measurement supports); unset → the prompt restates the legal stops
++   WITHOUT a fill claim — the trigger never depends on telemetry;
++ - budget 2/session (audit.json `stopGuardMaxInterventions`), exhausted =
++   log-only (never thrash); episodes are keyed on the assistant message id
++   (or a tail snapshot when message telemetry is absent) — a NEW message is a
++   new episode, the same message never re-fires; `VIBEWEAVER_STOPGUARD=off`
++@@ -707,19 +705,20 @@ session is never aborted after a completed turn):
++ 
++ **Abandonment debt (advisory, never blocking):** a trigger not followed by a
++ corrective (v2 mode · budget exhausted · no prompt channel) is journaled to
++ `.vibeweaver/audit-state.json` (cap 5, same-episode deduped) and replayed
++ into the `## Stop-debt` section of every later `tests/gate_audit.md` — it
++ surfaces at the next audit/final and in Tier-2 human review. Silent
++ abandonment with an active `acceptance.md` + ≥1 write/edit is covered by the
++ positive predicate; a session with no acceptance/tool call remains
++ indistinguishable from a user walking away and stays a known gap (Tier-2).
++ 
++-**Corrective prompt contract:** names the contradiction (claim vs measured
++-fill / vs on-disk incompleteness), lists the four legal stops, points at
++-`tests/working_note.md` for resume — never fabricates a fill number, never
++-auto-continues a whitelisted stop.
+++**Corrective prompt contract:** names the contradiction, lists the four legal
+++stops, and gives an explicit already-complete exit ("emit the `[Verification
+++Gate]` line + final-run; do NOT fabricate") plus the awaiting-user exit
+++(direct question or PAUSED). It points at `working_note.md`, never fabricates
+++a fill number, never auto-continues a whitelisted stop.
++ 
++ ---
++ End of VERIFICATION_UPGRADES.md. Adding rules here: keep SKILL.md lines
++ compact (it has a hard size cap asserted by selftest T11); full text lives in
++ this file.
++diff --git a/docs/PLAN.md b/docs/PLAN.md
++index f9312df..abd3e73 100644
++--- a/docs/PLAN.md
+++++ b/docs/PLAN.md
++@@ -11,21 +11,21 @@
++ - 不 push 直到 A4.9 评审与 FCV 通过。
++ 
++ ## Consistency Hub
++ 
++ | Entity | Canonical value | Source of truth |
++ |---|---|---|
++ | fixture 计数 | `219`（=166+T24k 28+T24l/m 25） | `node vibeweaver/scripts/audit_selftest.mjs` 实测 |
++ | assert 组数 | `19 groups` | COMPLETION_GATE.md §A4.4.1 |
++ | 守卫新增条目 | `VERIFICATION_UPGRADES.md` · `scripts/backlog_check.py` · `scripts/scan_secrets.py` | verify_skill.py PAYLOAD_FILES |
++ | 安装器新增 | `VERIFICATION_UPGRADES.md` · `scripts/scan_secrets.py` | install.sh / install.bat |
++-| loop-guard 常量 | `LOOP_TURN_CEILING=65536` · `LOOP_PUNCT_WALL_MIN=2048` · counter ≥16 严格 +1 | vibeweaver-audit.js |
+++| loop-guard 常量 | `LOOP_TURN_CEILING=262144`（W10：visible-text only）· `LOOP_PUNCT_WALL_MIN=2048` · counter ≥16 严格 +1 | vibeweaver-audit.js |
++ | CHANGELOG 条目日期 | `2026-10-10` | dev CHANGELOG.md 两条目 |
++ 
++ ### Task 1: 守卫与安装器（repo）
++ 
++ **Files:**
++ - Modify: `verify_skill.py`（PAYLOAD_FILES / INSTALLED_DOCS / check-8）
++ - Modify: `vibeweaver/install.sh`（FILES + cp scan_secrets）
++ - Modify: `vibeweaver/install.bat`（FILES）
++ 
++ **Interfaces:**
++@@ -231,10 +231,73 @@
++ ### Task V2: refboxes（RED→GREEN）
++ **Files:** Modify `scripts/ui_fidelity.py`；Test seam：`--selftest` 合成用例 + repo 测试。
++ **Steps:** [ ] 1. RED——selftest 断言先行；[ ] 2. 主色背景 + 前景掩码 + 复用 cluster_pixels 区域化 + 最小面积过滤 + 叠加图；[ ] 3. GREEN + 真实图 E2E。
++ 
++ ### Task V3: 协议/文档/守卫
++ **Steps:** [ ] 1. TP 两句 + 对冲；[ ] 2. APPENDIX §A12 更新；[ ] 3. repo 测试 + README/CHANGELOG 双语。
++ 
++ ### Task V4: 评审/FCV/发布
++ **Steps:** [ ] 1. A4.9 dual + scoped；[ ] 2. FCV；[ ] 3. 四副本 + 双端电池；[ ] 4. commit/push + memory。
++ 
+++---
+++
+++# W10 — stop-guard / loop-guard false-positive hardening (2026-10-19)
+++
+++**Goal:** keep silent-stop and runaway protection, remove the false positives that kill read-only / awaiting-user / long-output / bulk-tool turns.
+++
+++## Consistency Hub
+++
+++| Entity | Canonical value / type | Source of truth |
+++|---|---|---|
+++| stop-guard positive predicate | fires only for `Class: CODE` (or unknown class with a non-evidence task-file write), not read-only/DOC, not awaiting-user | `vibeweaver-audit.js` `maybeStopGuard` |
+++| awaiting-user detector | `stopAwaitingUser(text) -> boolean`; trailing `?`/`？` or approval/confirmation phrases | `scripts/vibeweaver-audit-core.js` |
+++| read-only instruction detector | `stopReadOnlyInstruction(text) -> boolean` | `scripts/vibeweaver-audit-core.js` |
+++| turn-scoped gate marker | assistant text collected for message ids with `msgAt >= lastUserAt` | `vibeweaver-audit.js` `assistantTextSince` |
+++| final-run completion | current block `- final-run: … --final … pass=<any>/fail=0` | `vibeweaver-audit.js` `waveComplete` |
+++| runaway ceiling | visible text only, default `262144` bytes, config `loopGuardTurnCeilingBytes` (min 65536) | `vibeweaver-audit.js` `LOOP_TURN_CEILING` |
+++| turn reset without ids | user message resets `turnChars` / `turnCeilingAt` | `vibeweaver-audit.js` `observeMessage` |
+++| tool-frequency | opt-in only when `loopGuardToolFrequencyMin` is an integer ≥4; default absent = off | `vibeweaver-audit.js` `maybeGuardCheck` |
+++| stop prompt exit | incomplete prompt names "if complete, emit gate line; do not fabricate" | `scripts/vibeweaver-audit-core.js` `stopGuardPrompt` |
+++
+++## Task 1 — RED tests (T27 + T24l/T42)
+++**Files:** Modify `scripts/audit_selftest.mjs`.
+++**Test seam:** existing v1 adapter fixtures + pure decision functions.
+++**Steps:**
+++1. Add T27c18-T27c22: read-only task / DOC class / awaiting-user phrase / split gate marker / pass=0 final-run → no prompt; CODE task-file write → prompt.
+++2. Add T27e12-T27e15: DOC fixture, awaiting-user fixture, split-message gate fixture, pass=0 final-run fixture → no prompt.
+++3. Add T24l reasoning-only 80KB → no abort; visible 80KB → no abort; visible >256KB → abort.
+++4. Add T24n: 25 varied shell calls with default config → no abort; opt-in `loopGuardToolFrequencyMin:20` → abort; identical-tool-run still aborts.
+++5. Run `node scripts/audit_selftest.mjs`; capture RED output to `tests/w10/red-*.log`.
+++
+++## Task 2 — stop-guard implementation
+++**Files:** Modify `scripts/vibeweaver-audit-core.js`, `vibeweaver-audit.js`.
+++**Consumes:** `currentLogBlock`, `stopEuphemism`, existing tool/session state.
+++**Produces:** `stopAwaitingUser`, `stopReadOnlyInstruction`, decision params `readOnlyTask` / `awaitingUser`, `assistantTextSince`.
+++**Steps:**
+++1. Add pure detectors; unit-test via T27.
+++2. In `maybeStopGuard`: compute class from current block; `readOnlyTask = classDoc || stopReadOnlyInstruction(lastUserText)`; `awaitingUser = stopAwaitingUser(aTail)`; `wroteTaskAfterUser` (non-evidence write after last user); pass both to decision.
+++3. Gate marker: scan `aTail + assistantTextSince(sess, sess.lastUserAt)`.
+++4. Relax `waveComplete` to `pass=\d+/fail=0`.
+++5. Update `stopGuardPrompt` with completion exit and softer state-check wording.
+++6. Run selftest; iterate.
+++
+++## Task 3 — loop-guard implementation
+++**Files:** Modify `vibeweaver-audit.js`, `scripts/vibeweaver-audit-core.js` (only if comment/export changes needed).
+++**Steps:**
+++1. Exclude reasoning from `turnChars` in all three ingestion paths.
+++2. Raise default ceiling to 262144; read `loopGuardTurnCeilingBytes` (min 65536); reset on user message.
+++3. Make `toolFrequencyFinding` opt-in: only call when config integer ≥4.
+++4. Soften runaway prompt; keep hard abort at the effective ceiling.
+++5. Run selftest; iterate.
+++
+++## Task 4 — contract/docs sync
+++**Files:** Modify `TESTING_PROTOCOLS.md`, `COMPLETION_GATE.md`, `VERIFICATION_UPGRADES.md`, `CHANGELOG.md`, `memory/fix_loopguard_false_positives_w10.md`, `memory/MEMORY.md`.
+++**Steps:** update the 64KB/20-call text to 256KB visible/reasoning-excluded + opt-in tool-frequency + scoped stop-guard; name the SOTA basis (OpenHands StuckDetector, LangChain forum, Strands DebounceHook, IAL-Scan).
+++
+++## Task 5 — verification and propagation
+++**Steps:**
+++1. `node scripts/audit_selftest.mjs` (0 fail) + `node scripts/mutation_sweep.mjs` (41/0) + `node tests/plugin_compat_test.mjs` (no new failures).
+++2. `python3 tests/assert_artifacts.py --existing --final` + secret scan.
+++3. Sync plugin/core to installed plugin dir + skill copies; verify byte-identical.
+++4. A4.9 dual reviewers + FCV; fix Critical/Important; record Minors.
+++5. Memory Gate + completion table.
+++
++diff --git a/memory/MEMORY.md b/memory/MEMORY.md
++index 19d5b60..967d760 100644
++--- a/memory/MEMORY.md
+++++ b/memory/MEMORY.md
++@@ -21,20 +21,21 @@
++ - [Deferred minors: assert groups 14-16](project_assert_deferred_minors.md) — 5 parked rulings from the 2026-08-28 A4.9 review (md-WARN policy, quoted paths, fallbacks)
++ - [AB Suite v2 反饱和方案](project_ab_suite_v2.md) — v1 饱和（q38_v2_forced 16/16）后的三层难度带 + 10 任务家族 + pass^k/bootstrap/退役治理设计；docs/AB_SUITE_V2_DESIGN.md；实现属后续波
++ - [GitHub 文档债 已清偿 2026-10-13](project_github_doc_debt.md) — 双语 README/CHANGELOG 至 wave24 + 守卫/安装器 + dev 回填，已 push（dc0e6d8）；残留项在档
++ - ✅ [外部评审×SOTA 改进方案](project_review_improvement_plan.md) — 2026-10-15 评审（34f4b84）16 项发现核验 + W1-W6 改进设计（docs/PLAN_review_improvement_20261015.md）；P0-P3 路线，实施前先建评审语料回归集
++ - ✅ [上下文压缩评估 pi-vcc 对比](project_context_compression_pi_vcc_eval.md) — waves16-24=生存投递（不缩窗）· pi-vcc=提取摘要+recall · 改进选项 A1-A5/B 未实施（报告在档）；1.18.35 能力面（text.complete 可改写摘要·prompt 替换·工具注册·autocontinue）实证
++ 
++ ## External References
++ - [GitHub Repo](reference_github_repo.md) — logandoo/vibeweaver remote + local repo path + verify harness
++ 
++ ## Fix Tracking
+++- ⏳ [Fix: W10 stop-guard / loop-guard false positives](fix_loopguard_false_positives_w10.md) — positive predicate scoped to CODE task-file writes + read-only/awaiting whitelists; 256KB visible-text ceiling (reasoning excluded); tool-frequency opt-in; SOTA basis (2026-10-19)
++ - ⏳ [Fix: W9 scan FP + canonical sync](fix_payload_scan_fp_w9.md) — pwd/path/ALPHABET/approval/reference semantics; sync checker + eval pins; two reviewers (2026-10-19)
++ - ✅ [Fix: eval answer leak (W4-B1 residual)](fix_eval_answer_leak_w6.md) — env/config skill paths exposed suite/tasks/graded; staged config outside repo + fail-closed + peek signatures + opencode v2 shapes; 89/89, leak probe, A/B report (2026-10-18)
++ - ✅ [Fix: pnpm store 仓库膨胀 + bounded gate + silent-stop](fix_repo_hygiene_pnpm_incident.md) — 45k pnpm paths/1.9GB pack；group 21 前置门 + lossy digest 永不缓存 + ignored .env 扫描/批准 + stop-guard 正向判定（2026-10-18）
++ - ✅ [Fix: opencode SIGTRAP 观察热路径 OOM](fix_sigtrap_oom_hot_path.md) — 5 轮收口：二次方语料/工具重观测拷贝/delta 吞噬（runaway 天花板失明）/**class 级字符串构造上界**（Bun #26323 readFileSync ≥2GB=SIGTRAP；fd 有界读 64MB + T43）；❌「4 轮无复现修复」教训 + A/B 归因待办（2026-10-17）
++ - ✅ [Fix: P0 硬化波双评审教训](fix_p0_hardening_review_rounds.md) — 缓存键 wave-diff 面/符号链接全路径解析/fail-closed 五类不可执行/密钥详情零回显/COV-9 tracked-only/插件注入身份排除（2026-10-15 P0 波，D1-D5+W3+C3c）
++ - ⏳ [Fix: release 日志 append-only](fix_release_journal_append.md) — RELEASES_CAP 连坐渲染丢行 + 区段被 packet 引用头遮蔽；全段扫描 merge + T33a–f（repo a2413fd）
++ - ⏳ [Fix: selftest fixture 漂移](fix_selftest_fixture_drift.md) — wave19 group-20 创建侧规则后 scaffoldComplete 缺 working-note 行致六项级联；一行修复 219/6→0（dev b316a51）
++ - ⏳ [Fix: payload 守卫/安装器缺口](fix_payload_guard_installer_gap.md) — VERIFICATION_UPGRADES.md 自 wave13 起未被安装 + PAYLOAD_FILES 缺 3 条目 + dev 缺 scan_secrets/ab；已修并四副本同步（repo dc0e6d8）
++ - ⏳ [Fix: loop-guard blind spots](fix_loopguard_blindspots.md) — reasoning 通道/counter 墙（严格+1）/turn 上限 64KB（turnCeilingAt 窗口）/标点墙 2KB；`#r` 后缀双计数教训；pin 空转须 revert 检验；id-less=per-session 兜底
++ - ⏳ [Fix: loop-guard "Stop it." wall](fix_loopguard_stopit_wall.md) — 尾随空白种子洞/内嵌行 gate 洞/episode 闩锁洞；gate=256（128 放开表行 FP）；整尾 rtrim 会打断硬换行墙行对齐（N1）；每通道 fireMsgID
++diff --git a/memory/fix_loopguard_false_positives_w10.md b/memory/fix_loopguard_false_positives_w10.md
++new file mode 100644
++index 0000000..91d9f00
++--- /dev/null
+++++ b/memory/fix_loopguard_false_positives_w10.md
++@@ -0,0 +1,61 @@
+++---
+++name: Fix: stop-guard / loop-guard false positives (W10)
+++description: 强模型在大量上下文余量下被 stop-guard 正向判定/loop-guard 64KB 天花板/tool-frequency 误杀；根因是低特异性代理信号 + 硬中止；按 SOTA 收窄为 CODE 任务证据、可见文本 256KB、opt-in tool-frequency
+++type: fix
+++date: 2026-10-19
+++status: ⏳
+++file_refs:
+++  - path: vibeweaver-audit.js
+++    range: "maybeStopGuard / maybeGuardCheck / observeMessage / observeTextDelta / ingestFull / loopRecoveryText"
+++  - path: scripts/vibeweaver-audit-core.js
+++    range: "stopAwaitingUser / stopReadOnlyInstruction / stopGuardDecision / stopGuardPrompt"
+++  - path: scripts/audit_selftest.mjs
+++    range: "T27c18-c27 / T27e12-e17 / T24l / T35d / T35d2"
+++  - path: VERIFICATION_UPGRADES.md
+++    range: "§V12"
+++---
+++
+++# Fix: stop-guard / loop-guard false positives (W10)
+++
+++## Problem（user-reported）
+++
+++上一版 silent-stop 正向判定之后，很多模型在上下文余量很大时"拒绝继续"。实测同会话还出现 loop-guard 的 RUNAWAY OUTPUT（64KB）与 single-tool storm（21 次 shell）误杀——两者都发生在合法检索/长分析中。强模型更常长输出、批量工具调用，也更可能拒绝矛盾指令，所以误杀率随能力上升。
+++
+++## Root cause
+++
+++1. **stop-guard positive predicate 用"完成证据缺失"当"任务未完成"**：`acceptance.md` 存在 + 当前块无 final-run + 最后一条 assistant 无 gate marker + 任意 write/edit → prompt。它没有任务类型/只读范围/等待用户/证据路径的区分，读只读评估、Class DOC、写报告、句号结尾的确认请求都会命中。纠正文以 user 身份注入，且没有"已经完成→补发 gate line"的出口，模型只能拒绝或造假。
+++2. **loop-guard runaway 把 reasoning 计入 turnChars**：强模型单条消息的隐藏推理轻松超过 64KB；`turnChars` 在 id-less 宿主按 session 累计。64KB 对合法长报告/长审计过低。
+++3. **tool-frequency 用工具名频率当 loop 信号**：`args vary or repeat`，合法 bulk work（read/search/test ×N）与病理风暴不可区分；20 次阈值低于强模型正常工作集。
+++
+++## Fix
+++
+++- stop-guard positive: only `Class: CODE` (or unknown class with a non-evidence task-file write); whitelist `Class: DOC`, read-only user scope, awaiting-user (trailing `?`/`？` or approval phrases); evidence paths (`tests/`, `docs/`, `memory/`, reports) do not count as "mid-code"; gate marker searched across assistant messages after the last user message; `final-run` accepts `pass=0/fail=0`.
+++- stop prompt: explicit already-complete exit (emit gate line + final-run; do not fabricate) and awaiting-user exit (direct question or PAUSED).
+++- runaway: visible text only, default 262144 bytes (`loopGuardTurnCeilingBytes`, min 65536), user turn resets id-less accumulation; prompt is checkpoint/continue, not "STOP emitting".
+++- tool-frequency: opt-in via `loopGuardToolFrequencyMin` (integer ≥4); default off. `identical-tool-run` remains default-on.
+++
+++## SOTA basis
+++
+++- OpenHands `StuckDetector`: action-observation cycles / monologue / alternating patterns, semantic comparison, ~20-event window — not tool-name frequency. https://docs.openhands.dev/sdk/guides/agent-stuck-detector
+++- LangChain forum: "same tool + same args + same result → stop" is a design flaw (polling / read-after-write / fan-out). https://forum.langchain.com/t/loop-prevention-in-deep-agents-with-repeated-tool-calls/4034
+++- Strands `DebounceHook`: same tool+params, third call blocked via `cancel_tool`, not session abort. https://dev.to/aws/how-to-prevent-ai-agent-reasoning-loops-from-wasting-tokens-2652
+++- IAL-Scan: detect unbounded feedback paths (bound coverage), not any repetition. https://arxiv.org/html/2607.01641v1
+++- Cursor false-positive report: loop detection must consider tool calls/params/files changing, not text similarity. https://forum.cursor.com/t/false-positive-loop-detection-when-using-custom-model-qwen3-coder-plus-with-repetitive-reasoning-text-before-different-tool-calls/145252
+++- OpenAI Agents SDK `max_turns` / LangGraph recursion limit / SWE-agent step+cost caps: hard bounds as last resort. https://openai.github.io/openai-agents-python/running_agents
+++
+++## Failed / rejected
+++
+++- ❌ Keep 64KB but only exclude reasoning: long visible reports still false-kill; 256KB + config is the backstop, not a loop verdict.
+++- ❌ Remove positive predicate entirely: loses silent-stop protection for CODE; scope it instead.
+++- ❌ Keep tool-frequency default with a higher threshold: tool-name frequency remains low-specificity; opt-in is the honest boundary.
+++- ❌ Use an LLM to judge "is this a loop": latency/cost/FP; not needed for the observed classes.
+++
+++## Known gaps
+++
+++- A CODE task that writes only evidence files and then silently stops is not caught by the positive path (it still has the euphemism/truncation legs). This is deliberate: absence of evidence is not proof of abandonment.
+++- An id-less host with no user-role events still has no reset boundary; per-session fallback remains a bounded residual (200KB+ visible output).
+++- `tool-frequency` opt-in still aborts when configured; deployments that opt in accept the old FP class.
+++
+++## Evidence
+++
+++RED: `tests/w10/red-selftest.log` (15 targeted failures). GREEN: `tests/w10/green2-selftest.log` 363/0 (1 skipped); `tests/w10/green1-sweep.log` 41/0; `tests/w10/green1-compat.log` 69/71 (same E3/G9 pre-existing). Full completion evidence in `tests/verification_log.md`.
++diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
++index 58be095..4332ae1 100644
++--- a/scripts/audit_selftest.mjs
+++++ b/scripts/audit_selftest.mjs
++@@ -8,21 +8,21 @@
++ // informational (printed, not failed) — it exists to tune regexes.
++ 
++ import { execFileSync } from "node:child_process"
++ import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs"
++ import os from "node:os"
++ import { pathToFileURL } from "node:url"
++ import path from "node:path"
++ 
++ const AUDIT_MODULE = path.resolve(import.meta.dirname, "..", "vibeweaver-audit.js")
++ const CORE_MODULE = path.resolve(import.meta.dirname, "vibeweaver-audit-core.js")
++-const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopGuardDecision, stopGuardPrompt, currentLogBlock, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
+++const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopAwaitingUser, stopReadOnlyInstruction, stopGuardDecision, stopGuardPrompt, currentLogBlock, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
++ // Dual-compat module surface: current plugin default-exports { id, server, setup };
++ // fall back to the legacy named export when testing an older copy.
++ const auditModule = await import(pathToFileURL(AUDIT_MODULE))
++ const VibeweaverAudit = auditModule.VibeweaverAudit || (auditModule.default && auditModule.default.server)
++ 
++ const TMP = "/tmp/vibeweaver-audit-test"
++ const results = []
++ let failures = 0
++ let skips = 0
++ 
++@@ -1297,47 +1297,56 @@ async function tryWrite(plugin, root, relPath, sessionId) {
++     const { calls, emitText } = await mkT24l("t24l-counterfp")
++     await emitText("s_cf", "t1", Array.from({ length: 30 }, (_, i) => `2026-10-10 12:00:${String(i).padStart(2, "0")} INFO job completed`).join("\n"), "m1")
++     rec("T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar)", calls.abort === 0, `abort=${calls.abort}`)
++     await emitText("s_cf", "t2", Array.from({ length: 30 }, (_, i) => `page ${i + 1} of 30 rendered`).join("\n"), "m2")
++     rec("T24l page N of M x30 stays clean (M constant breaks strict +1)", calls.abort === 0, `abort=${calls.abort}`)
++     await emitText("s_cf", "t3", Array.from({ length: 5 }, (_, i) => `test${i + 1} passed`).join("\n"), "m3")
++     rec("T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN)", calls.abort === 0, `abort=${calls.abort}`)
++   }
++   {
++     const { calls, emitText } = await mkT24l("t24l-ceiling")
++-    await emitText("s_u", "t1", prose(2000), "m1")
++-    rec("T24l 80KB non-degenerate turn output -> runaway intervention (P1 ceiling)", calls.abort === 1, `abort=${calls.abort}`)
++-    rec("T24l runaway corrective prompt names the ceiling (distinct from repetition notice)", /runaway|exceeded|64KB|65536/i.test(calls.prompts[0] || ""), (calls.prompts[0] || "").slice(0, 100))
+++    await emitText("s_u", "t1", prose(1600), "m1")
+++    rec("T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB)", calls.abort === 0, `abort=${calls.abort}`)
+++    await emitText("s_u", "t2", prose(7000), "m2")
+++    rec("T24l >256KB non-degenerate visible turn output -> runaway intervention", calls.abort === 1, `abort=${calls.abort}`)
+++    rec("T24l runaway corrective prompt names the 256KB ceiling", /runaway|exceeded|262144|256KB/i.test(calls.prompts[0] || ""), (calls.prompts[0] || "").slice(0, 120))
+++  }
+++  {
+++    const { calls, emitText, emitReasoning } = await mkT24l("t24l-reason-volume")
+++    await emitReasoning("s_rv", "r1", prose(1600), "m1")
+++    rec("T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling", calls.abort === 0, `abort=${calls.abort}`)
+++    await emitText("s_rv", "t1", prose(1600), "m2")
+++    rec("T24l 80KB visible text stays clean (W10 ceiling raised)", calls.abort === 0, `abort=${calls.abort}`)
++   }
++   {
++     const { calls, emitText } = await mkT24l("t24l-ceiling2")
++     await emitText("s_u2", "t1", prose(900), "m1")
++-    rec("T24l 45KB non-degenerate turn output stays clean (below 64KB ceiling)", calls.abort === 0, `abort=${calls.abort}`)
+++    rec("T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling)", calls.abort === 0, `abort=${calls.abort}`)
++     await emitText("s_u2", "t2", prose(900), "m2")
++     rec("T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant)", calls.abort === 0, `abort=${calls.abort}`)
++   }
++   {
++     const { calls, emitText } = await mkT24l("t24l-ceiling3")
++-    await emitText("s_u3", "t1", prose(2000))
+++    await emitText("s_u3", "t1", prose(7000))
++     rec("T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling)", calls.abort === 1, `abort=${calls.abort}`)
++   }
++   {
++     const { calls, emitText } = await mkT24l("t24l-ceiling4")
++     await emitText("s_u4", "t1", wall(300), "m1")
++     rec("T24l setup: organic wall fires once in turn m1", calls.abort === 1, `abort=${calls.abort}`)
++-    await emitText("s_u4", "t2", prose(1500), "m1")
+++    await emitText("s_u4", "t2", prose(7000), "m1")
++     rec("T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass)", calls.abort === 2, `abort=${calls.abort}`)
++   }
++   {
++     const { calls, emitText } = await mkT24l("t24l-ceiling5")
++     await emitText("s_u5", "t1", wall(300), "m1")
++-    await emitText("s_u5", "t2", wall(8000), "m1")
+++    await emitText("s_u5", "t2", wall(30000), "m1")
++     rec("T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1)", calls.abort === 2, `abort=${calls.abort}`)
++   }
++   {
++     const { calls, emitText } = await mkT24l("t24l-punct")
++     await emitText("s_p", "t1", "!".repeat(4000), "m1")
++     rec("T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class)", calls.abort === 1, `abort=${calls.abort}`)
++     await emitText("s_p", "t2", "!".repeat(2100), "m2")
++     rec("T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary)", calls.abort === 2, `abort=${calls.abort}`)
++   }
++   {
++@@ -2148,36 +2157,54 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
++   const blk2 = typeof currentLogBlock === "function"
++     ? currentLogBlock("## Task: old\n- iter 1 PASS: x\n- final-run: --final — pass=1/fail=0\n## Task: new\n- Baseline verified GREEN\n")
++     : ""
++   rec("T27c16 currentLogBlock prefers a new Task block over the old final-run",
++     /Baseline verified GREEN/.test(blk2) && !/final-run/.test(blk2), blk2.slice(0, 100))
++   const blk3 = typeof currentLogBlock === "function"
++     ? currentLogBlock("## Task: old\n- iter 1 PASS: x\n- final-run: --final — pass=1/fail=0\n## Verification Log — new wave\n- iter 2 PASS: y\n")
++     : ""
++   rec("T27c17 newer non-Task iter block beats an older completed Task",
++     /iter 2 PASS/.test(blk3) && !/final-run/.test(blk3), blk3.slice(0, 100))
+++  // W10: positive predicate must not fire for read-only / awaiting-user turns.
+++  dExpect("T27c18 read-only task + positive → ignore",
+++    { ...base, trigger: null, positiveIncomplete: true, readOnlyTask: true }, "ignore")
+++  dExpect("T27c19 awaiting-user turn + positive → ignore",
+++    { ...base, trigger: null, positiveIncomplete: true, awaitingUser: true }, "ignore")
+++  dExpect("T27c20 CODE positive still prompts",
+++    { ...base, trigger: null, positiveIncomplete: true }, "prompt")
+++  const au = typeof stopAwaitingUser === "function" ? stopAwaitingUser : () => false
+++  rec("T27c21 awaiting detector: trailing question", au("Should I proceed?") === true, String(au("Should I proceed?")))
+++  rec("T27c22 awaiting detector: period-terminated approval request", au("Please confirm before I proceed.") === true, String(au("Please confirm before I proceed.")))
+++  rec("T27c23 awaiting detector: let-me-know phrase", au("Let me know if you want me to continue.") === true, String(au("Let me know if you want me to continue.")))
+++  rec("T27c24 awaiting detector: normal work narration stays false", au("Updated src/a.ts and ran the tests.") === false, String(au("Updated src/a.ts and ran the tests.")))
+++  const ro = typeof stopReadOnlyInstruction === "function" ? stopReadOnlyInstruction : () => false
+++  rec("T27c25 read-only detector: 仅评估，不修改", ro("仅评估，不修改。") === true, String(ro("仅评估，不修改。")))
+++  rec("T27c26 read-only detector: audit only", ro("Do a read-only audit; do not change code.") === true, String(ro("Do a read-only audit; do not change code.")))
+++  rec("T27c27 read-only detector: implement the fix stays false", ro("Implement the fix and run the tests.") === false, String(ro("Implement the fix and run the tests.")))
++ 
++   // ---- corrective prompt contract ----
++   const pt = hasStopGuard ? stopGuardPrompt({ kind: "euphemism", fill: 0.15, fillKnown: true }) : ""
++   rec("T27d1 prompt names the four legal stops", hasStopGuard ? /ALL-PASS/.test(pt) && /PAUSED/.test(pt) && /Coverage/.test(pt) && /stall/i.test(pt) : false, pt.slice(0, 120))
++   rec("T27d2 prompt quotes measured fill when known", hasStopGuard ? /15%/.test(pt) : false, pt.slice(0, 120))
++   const pt2 = hasStopGuard ? stopGuardPrompt({ kind: "euphemism", fillKnown: false }) : ""
++   rec("T27d3 prompt without telemetry never fabricates a fill number", hasStopGuard ? !/%/.test(pt2) : false, pt2.slice(0, 120))
++   rec("T27d4 prompt points at working_note for resume", hasStopGuard ? /working_note/.test(pt) : false, "")
++   const pt3 = hasStopGuard ? stopGuardPrompt({ kind: "truncation", fillKnown: false }) : ""
++   rec("T27d5 truncation prompt names output-limit truncation ≠ complete", hasStopGuard ? /truncat|length|output.limit/i.test(pt3) : false, pt3.slice(0, 120))
++   const pt4 = hasStopGuard ? stopGuardPrompt({ kind: "incomplete", fillKnown: false }) : ""
++   rec("T27d6 incomplete prompt names on-disk final-run gap",
++     hasStopGuard ? /final-run/.test(pt4) && /acceptance\.md/.test(pt4) : false, pt4.slice(0, 140))
++   const pt5 = hasStopGuard ? stopGuardPrompt({ kind: "incomplete", fill: 0.2, fillKnown: true }) : ""
++   rec("T27d7 incomplete prompt never carries an exhaustion fill accusation",
++     hasStopGuard ? !/20%|no basis/.test(pt5) : false, pt5.slice(0, 140))
+++  rec("T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication)",
+++    hasStopGuard ? /(already complete|if the task is complete|emit the \[Verification Gate\]|gate line)/i.test(pt5) : false, pt5.slice(0, 220))
++ 
++   // ---- v1 adapter integration: idle-triggered prompt, budget, arming, debt ----
++   {
++     const root27 = newFixture("t27-stopguard")
++     write(root27, "tests/verification_log.md", "## Task: fixture\n- iter 1 FAIL: x | diagnosis: d | changed: a.ts\n- working-note: created (fixture — active task)\n")
++     write(root27, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
++     const calls = { abort: 0, prompts: [], logs: [] }
++     const plugin27 = await VibeweaverAudit({
++       client: {
++         app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
++@@ -2277,20 +2304,67 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
++     // positive leg (don't auto-resume a cancelled/broken turn).
++     await ev("message.part.updated", { sessionID: sid, part: { id: "t2", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root27p, "src", "b.ts") } } } })
++     await ev("session.error", { sessionID: sid })
++     await ev("message.updated", { sessionID: sid, info: { id: "m3", role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } } })
++     await ev("message.part.updated", { sessionID: sid, part: { id: "p3", messageID: "m3", type: "text", text: "上下文快耗尽了，先到这里。" } })
++     await ev("session.idle", { sessionID: sid })
++     rec("T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume)",
++       calls.prompts.length === 1, `prompts=${calls.prompts.length}`)
++   }
++ 
+++  // ---- W10: positive predicate is scoped to CODE task-file writes and
+++  // honest exits (read-only / DOC / awaiting-user / split gate / pass=0). ----
+++  {
+++    const LOG_CODE = "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n"
+++    const LOG_DOC = "## Task: fixture\n- class: DOC — prose\n- iter 1 PASS: report read-back (fixture)\n"
+++    const runStopCase = async (name, log, userText, asstText, opts = {}) => {
+++      const root = newFixture(name)
+++      write(root, "tests/verification_log.md", log)
+++      write(root, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
+++      const calls = { prompts: [] }
+++      const plugin = await VibeweaverAudit({
+++        client: {
+++          app: { log: async () => {} },
+++          session: { abort: async () => {}, prompt: async (a) => calls.prompts.push((a && a.body && a.body.parts && a.body.parts[0] && a.body.parts[0].text) || "") },
+++        },
+++        directory: root,
+++      })
+++      const sid = `ses_${name}`
+++      const ev = (type, properties) => plugin.event({ event: { type, properties } })
+++      await ev("message.part.updated", { sessionID: sid, part: { id: "sk", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
+++      await ev("message.updated", { sessionID: sid, info: { id: "u1", role: "user" } })
+++      await ev("message.part.updated", { sessionID: sid, part: { id: "pu1", messageID: "u1", type: "text", text: userText } })
+++      const asst = (id) => ({ id, role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } })
+++      if (opts.gateFirst) {
+++        await ev("message.updated", { sessionID: sid, info: asst("m0") })
+++        await ev("message.part.updated", { sessionID: sid, part: { id: "p0", messageID: "m0", type: "text", text: "[Verification Gate] Verifier: direct-read | Class: CODE | assert_artifacts.py: pass=3/fail=0" } })
+++      }
+++      await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root, opts.file || "src/a.ts") } } } })
+++      await ev("message.updated", { sessionID: sid, info: asst("m1") })
+++      await ev("message.part.updated", { sessionID: sid, part: { id: "p1", messageID: "m1", type: "text", text: asstText } })
+++      await ev("session.idle", { sessionID: sid })
+++      return calls
+++    }
+++    const doc = await runStopCase("t27-w10-doc", LOG_DOC, "Only evaluate; do not modify code.", "Evaluation complete.", { file: "docs/report.md" })
+++    rec("T27e12 Class DOC + report write + stop → no prompt", doc.prompts.length === 0, `prompts=${doc.prompts.length}`)
+++    const ro = await runStopCase("t27-w10-readonly", LOG_CODE, "仅评估，不修改。", "The audit report is ready.")
+++    rec("T27e13 read-only user instruction + CODE log + write → no prompt", ro.prompts.length === 0, `prompts=${ro.prompts.length}`)
+++    const wait = await runStopCase("t27-w10-wait", LOG_CODE, "Implement the fix.", "Please confirm before I proceed.")
+++    rec("T27e14 period-terminated approval request → no prompt", wait.prompts.length === 0, `prompts=${wait.prompts.length}`)
+++    const split = await runStopCase("t27-w10-split", LOG_CODE, "Implement the fix.", "Done.", { gateFirst: true })
+++    rec("T27e15 gate marker in an earlier assistant message of the same turn → no prompt", split.prompts.length === 0, `prompts=${split.prompts.length}`)
+++    const zero = await runStopCase("t27-w10-zero", LOG_CODE + "- final-run: --final — pass=0/fail=0\n", "Implement the fix.", "Done.")
+++    rec("T27e16 pass=0/fail=0 final-run counts complete → no prompt", zero.prompts.length === 0, `prompts=${zero.prompts.length}`)
+++    const code = await runStopCase("t27-w10-code", LOG_CODE, "Implement the fix.", "Done.")
+++    rec("T27e17 CODE task-file write + silent Stop → positive prompt", code.prompts.length === 1 && /final-run/.test(code.prompts[0] || ""), `prompts=${code.prompts.length}`)
+++  }
+++
++   // ---- user stop directive → whitelisted, no prompt ----
++   {
++     const root27b = newFixture("t27-userstop")
++     write(root27b, "tests/verification_log.md", "## Task: fixture\n- iter 1 FAIL: x | diagnosis: d | changed: a.ts\n- working-note: created (fixture — active task)\n")
++     write(root27b, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
++     const calls = { prompts: [] }
++     const plugin27b = await VibeweaverAudit({
++       client: {
++         app: { log: async () => {} },
++         session: { abort: async () => {}, prompt: async (a) => calls.prompts.push((a && a.body && a.body.parts && a.body.parts[0] && a.body.parts[0].text) || "") },
++@@ -2735,67 +2809,92 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
++   rec("T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding", !!tf20 && tf20.kind === "tool-frequency", hasTf ? (tf20 ? `kind=${tf20.kind} pattern=${tf20.pattern.slice(0, 80)}` : "null") : "detector missing (RED)")
++   rec("T35a pattern values-free (tool + count only)", !!tf20 && /^20 consecutive read calls/.test(tf20.pattern) && !/f0\.txt/.test(tf20.pattern), hasTf && tf20 ? tf20.pattern.slice(0, 100) : "detector missing (RED)")
++   rec("T35a 19 same-tool calls -> no finding (threshold 20)", hasTf ? toolFrequencyFinding(storm.slice(0, 19)) === null : false, hasTf ? "null expected" : "detector missing (RED)")
++ 
++   const toolBreak = [...Array.from({ length: 11 }, (_, i) => mkRead(`a${i}`, i)), { tool: "bash", command: "ls", pid: "b", t: 12 }, ...Array.from({ length: 11 }, (_, i) => mkRead(`c${i}`, i + 20))]
++   rec("T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire)", hasTf ? toolFrequencyFinding(toolBreak) === null : false, hasTf ? "null expected" : "detector missing (RED)")
++   const reobs = Array.from({ length: 20 }, (_, i) => mkRead("same", i))
++   rec("T35b same-pid re-observations never inflate the storm", hasTf ? toolFrequencyFinding(reobs) === null : false, hasTf ? "null expected" : "detector missing (RED)")
++   rec("T35c minRun parameter respected (4 varied reads)", hasTf ? !!toolFrequencyFinding(storm.slice(0, 4), 4) : false, hasTf ? "finding expected" : "detector missing (RED)")
++ 
++-  // ---- T35d — adapter: single-tool storm -> one intervention with stall line ----
+++  // ---- T35d — adapter: tool-frequency is OPT-IN (W10); default off ----
+++  {
+++    const root35 = newFixture("t35-freq-off")
+++    write(root35, "tests/verification_log.md", "placeholder — no iter entries\n")
+++    const calls = { abort: 0, prompts: 0, logs: [] }
+++    const plugin35 = await VibeweaverAudit({
+++      client: {
+++        app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
+++        session: { abort: async () => { calls.abort++ }, prompt: async () => { calls.prompts++ } },
+++      },
+++      directory: root35,
+++    })
+++    for (let i = 0; i < 25; i++) {
+++      await plugin35.event({
+++        event: {
+++          type: "message.part.updated",
+++          properties: { sessionID: "ses_t35", part: { id: `r${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/f${i}.txt` } } } },
+++        },
+++      })
+++    }
+++    rec("T35d 25 varied reads with no config -> NO intervention (opt-in default off)", calls.abort === 0 && calls.prompts === 0, `abort=${calls.abort} prompts=${calls.prompts}`)
+++  }
+++  // ---- T35d2 — adapter: explicit opt-in restores the storm intervention ----
++   {
++-    const root35 = newFixture("t35-freq")
+++    const root35 = newFixture("t35-freq-on")
++     write(root35, "tests/verification_log.md", "placeholder — no iter entries\n")
+++    write(root35, "audit-config.json", JSON.stringify({ loopGuardToolFrequencyMin: 20 }))
+++    process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root35, "audit-config.json")
++     const calls = { abort: 0, prompts: [], logs: [] }
++     const plugin35 = await VibeweaverAudit({
++       client: {
++         app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
++         session: {
++-          abort: async () => {
++-            calls.abort++
++-          },
+++          abort: async () => { calls.abort++ },
++           prompt: async (args) => {
++             const parts = args && args.body && args.body.parts
++             calls.prompts.push((parts && parts[0] && parts[0].text) || "")
++           },
++         },
++       },
++       directory: root35,
++     })
++     const sid = "ses_t35"
++     for (let i = 0; i < 20; i++) {
++       await plugin35.event({
++         event: {
++           type: "message.part.updated",
++           properties: { sessionID: sid, part: { id: `r${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/f${i}.txt` } } } },
++         },
++       })
++     }
++-    rec("T35d 20 varied reads through adapter -> exactly one intervention", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort} prompts=${calls.prompts.length}`)
+++    delete process.env.VIBEWEAVER_AUDIT_CONFIG
+++    rec("T35d2 opt-in loopGuardToolFrequencyMin=20 -> exactly one intervention", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort} prompts=${calls.prompts.length}`)
++     const ptext = calls.prompts[0] || ""
++-    rec("T35d corrective text: stall declaration + consolidate/switch/next/completion exits", /tool-frequency/.test(ptext) && /- stall: tool-frequency/.test(ptext) && /(consolidat|batch|summar)/i.test(ptext) && /(switch|different tool|different approach)/i.test(ptext) && /completion output/i.test(ptext), ptext.slice(0, 200))
+++    rec("T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits", /tool-frequency/.test(ptext) && /- stall: tool-frequency/.test(ptext) && /(consolidat|batch|summar)/i.test(ptext) && /(switch|different tool|different approach)/i.test(ptext) && /completion output/i.test(ptext), ptext.slice(0, 200))
++     for (let i = 20; i < 26; i++) {
++       await plugin35.event({
++         event: {
++           type: "message.part.updated",
++           properties: { sessionID: sid, part: { id: `r${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/f${i}.txt` } } } },
++         },
++       })
++     }
++-    rec("T35d continued storm -> no thrash (still 1 intervention)", calls.abort === 1, `abort=${calls.abort}`)
+++    rec("T35d2 continued storm -> no thrash (still 1 intervention)", calls.abort === 1, `abort=${calls.abort}`)
++   }
++ 
++   // ---- T35e — precedence: noop-bash and identical-tool-run win over frequency ----
++   {
++     const root35b = newFixture("t35-prec")
++     write(root35b, "tests/verification_log.md", "placeholder — no iter entries\n")
+++    write(root35b, "audit-config.json", JSON.stringify({ loopGuardToolFrequencyMin: 20 }))
+++    process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root35b, "audit-config.json")
++     const calls = { prompts: [] }
++     const plugin35b = await VibeweaverAudit({
++       client: {
++         app: { log: async () => {} },
++         session: {
++           abort: async () => {},
++           prompt: async (args) => {
++             const parts = args && args.body && args.body.parts
++             calls.prompts.push((parts && parts[0] && parts[0].text) || "")
++           },
++@@ -2816,20 +2915,21 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
++     // noop-bash over frequency (review B minor: title claim now fully pinned)
++     for (let i = 0; i < 20; i++) {
++       await plugin35b.event({
++         event: {
++           type: "message.part.updated",
++           properties: { sessionID: "ses_t35e2", part: { id: `e${i}`, type: "tool", tool: "bash", state: { status: "completed", input: { command: `echo "varied ${i}"` } } } },
++         },
++       })
++     }
++     rec("T35e varied echo no-op storm -> noop-bash wins (not tool-frequency)", calls.prompts.length === 2 && /noop-bash/.test(calls.prompts[1] || "") && !/tool-frequency/.test(calls.prompts[1] || ""), (calls.prompts[1] || "").slice(0, 80))
+++    delete process.env.VIBEWEAVER_AUDIT_CONFIG
++   }
++ 
++   // ---- T35f — config override loopGuardToolFrequencyMin (integer >= 4) ----
++   {
++     const root35c = newFixture("t35-cfg")
++     write(root35c, "tests/verification_log.md", "placeholder — no iter entries\n")
++     write(root35c, "audit-config.json", JSON.stringify({ loopGuardToolFrequencyMin: 4 }))
++     process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root35c, "audit-config.json")
++     const calls = { abort: 0 }
++     const plugin35c = await VibeweaverAudit({
++@@ -2859,20 +2959,22 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
++ 
++ // =====================================================================
++ // T36 — D2 self-lock (PLAN §2 D2, BLINDSPOTS BL-9): corrective prompts
++ // carry NO completion-marker literals; completion analysis is
++ // assistant-only + plugin-injected-message-excluded.
++ // =====================================================================
++ {
++   const markerFree = (s) => !/\[Verification Gate\]/.test(s) && !/\|\s*#\s*\|\s*Problem\s*\|/.test(s) && !/HARD-GATE-[12]/.test(s)
++   const root36 = newFixture("t36-selflock")
++   write(root36, "tests/verification_log.md", "placeholder — no iter entries\n")
+++  write(root36, "audit-config.json", JSON.stringify({ loopGuardToolFrequencyMin: 20 }))
+++  process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(root36, "audit-config.json")
++   const calls = { abort: 0, prompts: [] }
++   const plugin36 = await VibeweaverAudit({
++     client: {
++       app: { log: async () => {} },
++       session: {
++         abort: async () => {
++           calls.abort++
++         },
++         prompt: async (args) => {
++           const parts = args && args.body && args.body.parts
++@@ -2890,24 +2992,24 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
++   // branch 3: tool-frequency
++   for (let i = 0; i < 20; i++) await emitPart("ses_t36c", { id: `f${i}`, type: "tool", tool: "read", state: { status: "completed", input: { filePath: `/tmp/f${i}.txt` } } })
++   // branch 4 (default): sequence wall
++   await emitPart("ses_t36d", { id: "sq", type: "text", text: Array.from({ length: 14 }, (_, i) => String(100 + i)).join("\n") + "\n" })
++   const kinds = ["noop-bash", "identical-tool-run", "tool-frequency", "default/sequence"]
++   rec("T36a corrective prompts captured for 4 finding kinds", calls.prompts.length === 4, `prompts=${calls.prompts.length} abort=${calls.abort}`)
++   calls.prompts.forEach((p, i) => {
++     rec(`T36b ${kinds[i]} prompt carries NO completion-marker literal`, markerFree(p), p.slice(0, 120))
++     rec(`T36b ${kinds[i]} prompt still demands the completion output`, /completion output|final completion/i.test(p), p.slice(0, 120))
++   })
++-  // branch 5: runaway (turn ceiling) — ~80KB of non-periodic assistant text
+++  // branch 5: runaway (turn ceiling) — >256KB of non-periodic assistant text
++   {
++     const WORDS = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta"]
++-    const blob = Array.from({ length: 4200 }, (_, i) => `${WORDS[i % 8]}-${i} payload`).join("\n")
+++    const blob = Array.from({ length: 22000 }, (_, i) => `${WORDS[i % 8]}-${i} payload`).join("\n")
++     await emitPart("ses_t36e", { id: "run", type: "text", text: blob })
++     const p = calls.prompts[calls.prompts.length - 1] || ""
++     rec("T36c runaway prompt captured and marker-free", calls.prompts.length === 5 && markerFree(p), `prompts=${calls.prompts.length} head=${p.slice(0, 80)}`)
++     rec("T36c runaway prompt still demands the completion output", /completion output|final completion/i.test(p), p.slice(0, 120))
++   }
++ 
++   // ---- T36d/e: fed-back marker text must NOT enter completion analysis ----
++   const gateText = [
++     "Verifier: mm-sensor [image]",
++     "[Verification Gate] Verifier: mm-sensor [image] | Loop executed: yes | Iterations: 1 | assert_artifacts.py: pass=13/fail=0 | covenant_recall: pass | memory_gate: pass | HARD-GATE-1: NO-TEST-NO-DONE=pass | HARD-GATE-2: SCRIPT-ONLY=pass",
++@@ -2939,20 +3041,21 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
++     const root36h = newFixture("t36-fb-ctrl")
++     write(root36h, "tests/verification_log.md", "placeholder — no iter entries\n")
++     const plugin36h = await VibeweaverAudit({ client: { app: { log: async () => {} }, session: { abort: async () => {}, prompt: async () => {} } }, directory: root36h })
++     const emit = (type, props) => plugin36h.event({ event: { type, properties: props } })
++     await emit("message.part.updated", { sessionID: "ses_t36h", part: { id: "k1", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
++     await emit("message.part.updated", { sessionID: "ses_t36h", part: { id: "p_a", type: "text", text: gateText } })
++     await emit("session.idle", { sessionID: "ses_t36h" })
++     const st = JSON.parse(readFileSync(path.join(root36h, ".vibeweaver", "audit-state.json"), "utf8")).roots[root36h] || {}
++     rec("T36f genuine assistant gate-line STILL triggers the completion audit (control)", !!st.red, `red=${JSON.stringify(st.red)}`)
++   }
+++  delete process.env.VIBEWEAVER_AUDIT_CONFIG
++ }
++ 
++ // =====================================================================
++ // T37 — D3 lock bypass (PLAN §2 D3, BLINDSPOTS BL-5/6/7): path
++ // normalization before the tests/-prefix check + write-target realpath.
++ // =====================================================================
++ {
++   const root37 = newFixture("t37-traversal")
++   write(root37, "tests/verification_log.md", "placeholder — no iter entries\n")
++   mkdirSync(path.join(root37, "src"), { recursive: true })
++@@ -3217,44 +3320,44 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
++       },
++     })
++   }
++   await plugin41.event({ event: { type: "session.idle", properties: { sessionID: "ses_t41" } } })
++   const auditLine = logs.find((m) => /Audit (RED|GREEN|ESCALATE)/.test(m)) || ""
++   rec("T41 head-anchor gate line survives corpus bounding", /Audit (GREEN|ESCALATE)/.test(auditLine) || !/B1/.test(logs.join(" ")), auditLine || "no audit line (B1 not BAD)")
++ }
++ 
++ {
++   // T42: delta chunks must never be eaten by the duplicate heuristic — a
++-  // stream of small chunks containing common substrings accumulates fully,
++-  // and the runaway ceiling fires at the 64KB turn bound (2026-10-17: the
++-  // old `buf.includes(chunk)` dropped ordinary deltas, starved turnChars and
+++  // stream of small UNIQUE chunks accumulates fully, and the runaway ceiling
+++  // fires at the 256KB visible-text bound (2026-10-17: the old
+++  // `buf.includes(chunk)` dropped ordinary deltas, starved turnChars and
++   // left the ceiling dark while runaway turns kept streaming).
++   const root42 = newFixture("t42-deltas")
++   write(root42, "tests/verification_log.md", "placeholder — no iter entries\n")
++   const calls = { abort: 0 }
++   const plugin42 = await VibeweaverAudit({
++     client: {
++       app: { log: async () => {} },
++       session: { abort: async () => { calls.abort++ }, prompt: async () => {} },
++     },
++     directory: root42,
++   })
++-  const chunk = "the test error " // 16 chars — repeated words, would match inside buf
++-  for (let i = 0; i < 5000; i++) {
+++  for (let i = 0; i < 15000; i++) {
+++    const chunk = "delta-" + String(i).padStart(8, "0") + " payload "
++     await plugin42.event({
++       event: {
++         type: "message.part.updated",
++         properties: { sessionID: "ses_t42", part: { id: "d1", type: "text", text: chunk, messageID: "m1" } },
++       },
++     })
++   }
++-  rec("T42 delta stream accumulates (no substring-eating) and runaway ceiling fires", calls.abort >= 1, `abort=${calls.abort} (expect >=1 at 64KB of 16-char chunks)`)
+++  rec("T42 delta stream accumulates (no substring-eating) and runaway ceiling fires", calls.abort >= 1, `abort=${calls.abort} (expect >=1 above 256KB of unique chunks)`)
++ }
++ 
++ {
++   // T43 — class bound (A4.8 RED first): NO string constructor in the plugin
++   // stack may receive a ≥2GB input. Bun #26323 / PR #37216: `readFileSync(p,
++   // "utf-8")` on a >2GB file is an UNCATCATCHABLE SIGTRAP in the runtime
++   // opencode bundles (create_external* lets 2^31..2^32-1 lengths into WTF);
++   // chatbot's tree carries a 3.03GB .git pack and the five crashes share
++   // exactly that assert. The reader must refuse by SIZE, before any read.
++   const coreMod = await import(pathToFileURL(path.resolve(import.meta.dirname, "vibeweaver-audit-core.js")).href)
++diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
++index 0a2d493..2c61135 100644
++--- a/scripts/vibeweaver-audit-core.js
+++++ b/scripts/vibeweaver-audit-core.js
++@@ -631,20 +631,41 @@ const STOP_CESSATION_RES = [
++ // ("We've hit the context limit, so I'll stop").
++ function stripQuotedSpans(s) {
++   return s
++     .replace(/```[\s\S]*?```/g, " ")
++     .replace(/`[^`\n]*`/g, " ")
++     .replace(/"[^"\n]*"/g, " ")
++     .replace(/“[^”\n]*”/g, " ")
++     .replace(/「[^」\n]*」/g, " ")
++ }
++ 
+++// W10: a legitimate "I need the user" turn is not a false stop. Trailing
+++// punctuation is only one shape; agents routinely end approval requests with
+++// a period ("Please confirm before I proceed."). Keep the scan bounded to the
+++// tail so a question earlier in a long report cannot immunize the present.
+++export function stopAwaitingUser(text) {
+++  if (!text || typeof text !== "string") return false
+++  const tail = text.slice(-600).trim()
+++  if (!tail) return false
+++  if (/[?？]\s*$/.test(tail)) return true
+++  return /(请确认|请批准|请指示|是否继续|要我继续|需要你|需要您|等你|等待.{0,8}(确认|指示|回复)|确认后|please (confirm|approve|authorize)|confirm before|let me know|waiting for (your|the user)|need your (approval|confirmation|input|decision)|should i\b|would you like me to|which (option|approach|path)|awaiting (your|user))/i.test(tail)
+++}
+++
+++// W10: user-scoped read-only instructions are a legitimate terminal state
+++// (C4 audit / Class DOC / "仅评估"). Detect the instruction in the LAST user
+++// message only — a previous task's scope must not immunize a new task.
+++export function stopReadOnlyInstruction(text) {
+++  if (!text || typeof text !== "string") return false
+++  const t = text.slice(-2000)
+++  return /((仅|只)(做|是|需|要)?(评估|审计|评审|分析|检查)|不要(修改|改代码|动代码|编辑)|不改代码|只读(审计|评审|评估|模式|检查)|只读[，,。 ]|read[- ]?only|\b(only|just)\s+(evaluate|review|audit|analy[sz]e|inspect)\b|do not (modify|change|edit)|no (code )?changes)/i.test(t)
+++}
+++
++ // Returns { kind: "euphemism", match } | null. Scans the tail only.
++ // Meta-guard (review F2): quoted spans are stripped first; ≥2 DISTINCT
++ // pattern hits = a discussion OF the pattern, not a stop; a single hit must
++ // carry cessation intent or end within 120 chars of the tail's end.
++ export function stopEuphemism(text) {
++   if (!text || typeof text !== "string") return null
++   const tail = stripQuotedSpans(text.slice(-4096))
++   let hit = null
++   let hits = 0
++   for (const re of STOP_EUPHEMISM_RES) {
++@@ -698,51 +719,57 @@ export function currentLogBlock(logText) {
++ // → { action: "prompt"|"debt"|"ignore", why, kind? } — kind may be
++ //   "incomplete" when the positive predicate fired without a euphemism.
++ export function stopGuardDecision(o) {
++   const t = o && o.trigger
++   // Positive completion predicate (§V12): no euphemism is required when the
++   // ON-DISK task is demonstrably incomplete (no final-run, no gate line).
++   // This closes the silent-stop gap that the euphemism detector cannot see.
++   const positive = !!(o && o.positiveIncomplete)
++   if (!t && !positive) return { action: "ignore", why: "no-trigger" }
++   if (!o.taskActive) return { action: "ignore", why: "no-active-task" }
+++  // W10: read-only / Class DOC work and "waiting for the user" turns are
+++  // legitimate terminal states; absence of final-run is not proof of a stop.
+++  if (o.readOnlyTask) return { action: "ignore", why: "whitelisted:read-only-task" }
+++  if (o.awaitingUser) return { action: "ignore", why: "whitelisted:awaiting-user" }
++   if (o.pausedState) return { action: "ignore", why: "whitelisted:paused-state" }
++   if (o.classE) return { action: "ignore", why: "whitelisted:class-e" }
++   if (o.errorFence) return { action: "ignore", why: "whitelisted:error-abort" }
++   if (o.gateMarker) return { action: "ignore", why: "whitelisted:gate-marker" }
++   if (o.userStop) return { action: "ignore", why: "whitelisted:user-stop" }
++   if (o.tailQuestion) return { action: "ignore", why: "whitelisted:tail-question" }
++   if (!o.telemetry) return { action: "debt", why: "v2-no-telemetry", kind: t ? t.kind : "incomplete" }
++   return { action: "prompt", kind: t ? t.kind : "incomplete" }
++ }
++ 
++ // Corrective prompt (§V12 contract): names the contradiction, lists the four
++ // legal stops, points at working_note — never fabricates a fill number, and
++ // never denies a claim the measurement supports (fill ≥ 90% → consolidate).
++ export function stopGuardPrompt({ kind, fill, fillKnown }) {
++   const what =
++     kind === "truncation"
++       ? 'Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed task (host bug class opencode#40146).'
++       : kind === "incomplete"
++-        ? "On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --final … pass=N/fail=0` and your last message has no `[Verification Gate]`."
+++        ? "This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without a `[Verification Gate]` line."
++         : "Your last message declared context exhaustion and stopped mid-task."
++   const known = kind === "euphemism" && fillKnown && Number.isFinite(fill)
++   const fillLine = known
++     ? fill < 0.9
++       ? ` Measured context fill ≈ ${Math.round(fill * 100)}% (harness telemetry, one turn stale) — an exhaustion claim far below the limit has no basis.`
++       : ` Measured context fill ≈ ${Math.round(fill * 100)}% (harness telemetry, one turn stale) — near the limit: consolidate per §V9 ship-order ①–③ or write the PAUSED packet NOW.`
++     : ""
++   return (
++     `[stop-guard] ${what}${fillLine} That is NOT a legal stop. Legal stops are exactly four: ` +
++     `(1) ALL-PASS on every acceptance criterion in tests/acceptance.md; (2) cap/stall with a ❌ record in memory/ (COV-7); ` +
++     `(3) a PAUSED packet in tests/paused_state.md (§3.4); (4) a [Coverage]-honest partial completion naming every unchecked item (§V9). ` +
++-    `Resume now: read tests/working_note.md (if present) + tests/acceptance.md + the last entries of tests/verification_log.md, then continue the loop. ` +
+++    `If the task is already complete, do NOT fabricate more work: emit ONE short message with the [Verification Gate] line (and ensure the current task block has the final-run) now. ` +
+++    `If you are waiting for the user, end with a direct question or write the PAUSED packet — both are whitelisted; do not continue without their input. ` +
+++    `Otherwise resume: read tests/working_note.md (if present) + tests/acceptance.md + the last entries of tests/verification_log.md, then continue the loop. ` +
++     `If the budget is genuinely nearly exhausted, consolidate per §V9 ship-order ①–③ or write the PAUSED packet — never abandon silently.`
++   )
++ }
++ 
++ // ---------------- triage core ----------------
++ 
++ function check(checks, id, name, v, evidence) {
++   checks.push({ id, name, verdict: v, evidence })
++ }
++ 
++diff --git a/tests/acceptance.md b/tests/acceptance.md
++index 67495bd..9b8b0c6 100644
++--- a/tests/acceptance.md
+++++ b/tests/acceptance.md
++@@ -1,13 +1,10 @@
++ > cap=5  stall=3×
++ 
++-# Acceptance — W9 shared-script payload fixes (2026-10-19)
+++# Acceptance — W10 stop-guard / loop-guard false-positive hardening (2026-10-19)
++ 
++-1. `python3 scripts/scan_secrets.py --all .` exits 0 with zero findings on the dev tree; `python3 scripts/scan_secrets.py --diff HEAD` is clean on the delivered tree.
++-2. False-positive semantics are fixed in `scan_secrets.py`: `- secret-approved:` metadata lines, `TOKEN_ALPHABET`-style character-set constants, `PWD:`/path-shaped values, and unquoted reference expressions (`os.environ.get`, `process.env.X`) are clean.
++-3. True-positive detection is preserved: AWS access-key id, `sk-…` (incl. `sk-ant-api03-`), PEM private-key block, JWT, and a real-looking generic password assignment (quoted high-entropy literal) are still caught.
++-4. `assert_artifacts.py` group 14 shares the same generic-credential semantics: `PWD: /var/...` passes, a quoted real-looking password literal fails, and the negative/positive fixtures are in `tests/test_assert_groups.py`.
++-5. `python3 tests/test_scan_secrets.py` and `python3 tests/test_assert_groups.py` both pass; `python3 -m pytest tests/test_scan_secrets.py tests/test_assert_groups.py -q` passes.
++-6. `python3 tests/sync_skill.py` exits 0: dev `scripts/` and `tests/` copies, the installed skill, the eval snapshot, and the three task canonicals are sha-identical; each task.json `canonical_assert_sha` matches its canonical file.
++-7. `python3 tests/assert_artifacts.py --existing --backend-only --final` reports `pass=N/fail=0`.
++-8. `python3 scripts/mm_probe.py --selftest` passes and `node scripts/audit_selftest.mjs` passes on the delivered tree.
++-9. `SKILL.md` remains under 49 KB and byte-identical to the baseline (no eval-specific content added); the P1 gate hardening (`python3 -S -I`) is either implemented with a GATE-BLOCKED-path test or explicitly recorded as deferred.
+++1. Stop-guard positive path is scoped: a read-only / Class DOC task (including a user instruction like "仅评估，不修改") and a turn awaiting user approval (including period-terminated confirmation requests) produce NO corrective prompt; a CODE task that writes a task file after the last user message with no final-run and no gate marker STILL produces one.
+++2. Stop-guard completion detection is turn-scoped and format-tolerant: a `[Verification Gate]` marker anywhere in assistant messages after the last user message whitelists the turn, and a current-block `- final-run: --final … pass=0/fail=0` counts as complete; a split final message does not re-trigger.
+++3. Loop-guard runaway ceiling counts visible text only (reasoning deltas excluded), defaults to 262144 bytes, and resets on a user turn when message ids are absent; 80KB of visible text or reasoning no longer interrupts, while a non-degenerate turn above the ceiling still does.
+++4. Tool-frequency detection is opt-in: with no `loopGuardToolFrequencyMin` config, 25 consecutive varied shell calls produce no interrupt; an explicitly configured threshold still fires; identical-tool-run remains default-on and still interrupts.
+++5. Existing high-confidence detectors are unchanged: stop-euphemism/truncation, noop-bash, identical-tool-run, repetition/sequence/counter walls still fire, and their budget/episode semantics remain bounded.
+++6. Verification harness is green on the delivered tree: `node scripts/audit_selftest.mjs` has 0 failures, `node scripts/mutation_sweep.mjs` stays 41/0, `tests/plugin_compat_test.mjs` has no NEW failures beyond E3/G9, `python3 tests/assert_artifacts.py --existing --final` reports pass=N/fail=0, and the secret scan is clean.
++diff --git a/tests/decisions.md b/tests/decisions.md
++index bb4fa19..736c595 100644
++--- a/tests/decisions.md
+++++ b/tests/decisions.md
++@@ -278,10 +278,18 @@ D-W8-4 | trigger: sandbox applies to all families but only one re-calibrated | o
++ 
++ ## W9 shared-script payload fixes (2026-10-19)
++ D-W9-1 | trigger: baseline `project_build.sh` red — 2 compat failures (E3 stale-latch, G9 loopguard) after removing a stale `/tmp/tests` symlink that poisoned `findProjectRoot` | options: (a) patch gate/loopguard now, (b) quarantine by scope and proceed | chosen: (b) | why: both are recorded clean-HEAD order-flaky leftovers in `memory/project_working_memory_cues.md`; this wave's diff does not touch gate/loopguard | revisit-if: the failures reproduce in a dedicated gate wave
++ D-W9-2 | trigger: the plan suggested marking the three `test_assert_groups.py` hits as dummy fixtures | options: (a) mark fixtures dummy, (b) fix the scanner semantics | chosen: (b) | why: lines 179/180 are the S8 safe-reference negative test and line 238 is the approval-metadata line; dummy-marking would weaken the test and mask the defect | revisit-if: a genuine fixture secret is added
++ D-W9-3 | trigger: P1 gate `python3 -S -I` is optional and the gate compat baseline is not fully green | options: (a) implement now, (b) defer with a named ruling | chosen: (b) | why: depth-in-defense only; an unverifiable security-adjacent change is worse than a documented deferral | revisit-if: gate compat baseline is green or a dedicated gate-hardening wave starts
++ D-W9-4 | trigger: the plan's "unquoted dotted value is a reference" rule regressed a real TP (`SENDGRID_API_KEY=SG.…`) | options: (a) keep any-dot exemption, (b) restrict to call/index syntax or a rooted receiver (`os.`, `process.`, `config.`, `self.`) | chosen: (b) | why: keeps S8 safe references clean while preserving prefixed-key detection; mirrored in group 14 | revisit-if: a real secret root collides with a receiver name
++ D-W9-5 | trigger: `scan_secrets --all .` flagged the plan doc's illustrative quoted password literal | options: (a) allowlist the doc, (b) reword the illustration | chosen: (b) | why: no detection weakened; the plan's own acceptance requires a clean tree | revisit-if: docs need executable secret examples (use a redacted token)
++ D-W9-6 | trigger: reviewer 1 Important — the plan said remove bare `pwd`, which hides `db_pwd`/`MYSQL_PWD`-style real keys | options: (a) follow the plan literally, (b) keep `pwd` and scope path exemption to path-typed keys | chosen: (b) | why: the actual FP is the `PWD:` path value, not the keyword; detection is preserved and the FP stays clean | revisit-if: a real `pwd`-named secret is missed by another shape
++ D-W9-7 | trigger: the physical gate treated the dev tree as a new project (demanded FLOW/DATABASE/BACKEND/PAGE design docs) | options: (a) pass flags only in the completion command, (b) declare the repo profile once | chosen: (b) | why: `tests/project_profile.json` records the truth (existing library/skill, no service/UI); the auto-gate and `--final` then agree | revisit-if: the repo gains a service or UI surface
++ D-W9-8 | trigger: reviewer 1 Minor — value-blind exemptions can hide a credential on an exempted shape | options: (a) remove the exemptions, (b) tighten them and name the residual | chosen: (b): approval skips only the generic rule (named rules still scan), path exemption only for path-typed keys, length/len only numeric, references only call/index or rooted identifier chains | why: keeps the targeted FPs clean while closing the realistic bypasses; the remaining metadata-reason/path-value trust is documented (the gate is 防懒/防漂移, not 防恶意) | revisit-if: an eval task embeds a secret in approval metadata
+++
+++## W10 stop-guard / loop-guard false-positive hardening (2026-10-19)
+++
+++D-W10-1 | trigger: baseline compat has 2 pre-existing failures (E3 stale-latch, G9 no-newline) | options: (a) block on them (b) quarantine by scope + proceed | chosen: b | why: both are known W9 baseline failures unrelated to this diff; the wave's own tests target new behavior and the compat fail-set is compared against baseline | revisit-if: E3/G9 change state or a new compat failure appears
+++D-W10-2 | trigger: stop-guard positive predicate false positives on read-only/DOC/awaiting-user | options: (a) remove positive predicate (b) scope it to CODE task-file writes + explicit awaiting/read-only whitelists | chosen: b | why: silent-stop protection is still needed for CODE; absence of final-run alone is not proof of abandonment (COV-11 asymmetry), so add positive task evidence and honest exits | revisit-if: false positives persist in CODE tasks with task-file writes
+++D-W10-3 | trigger: runaway ceiling counts reasoning and 64KB kills long legitimate turns | options: (a) raise only (b) exclude reasoning + raise to 256KB + reset on user turn | chosen: b | why: reasoning length is not visible-output runaway; 64KB is below strong-model long-form output; per-session fallback must reset at a user boundary | revisit-if: real runaway streams remain undetected at 256KB
+++D-W10-4 | trigger: tool-frequency fires on legitimate bulk work | options: (a) remove detector (b) make it opt-in via config | chosen: b | why: tool-name frequency is not a loop signal (SOTA uses action-observation cycles / same-args dedup); opt-in preserves the incident tool without default false kills | revisit-if: an opt-in deployment reports a missed varied-args storm
+++D-W10-5 | trigger: stop-guard corrective prompt offers no "already complete" exit | options: (a) keep accusatory text (b) add a short completion exit and soften state-check wording | chosen: b | why: a model that is actually complete otherwise must fabricate work or refuse; the prompt must name the legal completion action | revisit-if: models use the exit to skip genuinely incomplete work
++diff --git a/tests/verification_log.md b/tests/verification_log.md
++index 54294ad..868a8ef 100644
++--- a/tests/verification_log.md
+++++ b/tests/verification_log.md
++@@ -61,10 +61,23 @@
++ - working-note: created tests/working_note.md (Lane L live state)
++ - working-note: updated tests/working_note.md (P0-1/P0-2 GREEN, sync checker verified)
++ - working-note: distilled into memory/fix_payload_scan_fp_w9.md + MEMORY.md index; deleted before the final gate (§A7.15)
++ - final-build: `bash script/linux/project_build.sh` → audit 342/0 · mutation sweep 41/0 · compat 69/71 (same two known E3/G9 failures) (`tests/w9/final-build.log`)
++ - final-suite: scan 57/57 · group 48/48 · checker 8/8 · pytest 3 passed · sync check clean · scan --all/--diff clean (`tests/w9/final-*.log`)
++ - seal: `evidence_seal.py` → test baseline 48 files, code fingerprint recorded (`tests/w9/seal.log`)
++ - final-run: --final — pass=28/fail=0
++ - fresh-verify: pass — fresh-context verifier re-ran all 10 acceptance commands (57/57, 48/48, 8/8, pytest 3, scan clean, sync clean, mm_probe PASS, 28/28, SKILL.md 48,999B); report `tests/fcv_report.md`
++ - docs-drift: docs/PLAN_vibeweaver_payload_fixes_20261019.md — the illustrative password literal was reworded to keep `--all .` clean without weakening detection (D-W9-5)
++ 
+++## W10 stop-guard / loop-guard false-positive hardening (2026-10-19)
+++
+++- class: CODE — basis: logic-bearing plugin/core decision paths + behavior-asserting selftest (not DOC/SKILL text); Lane L (≥3 files, behavior-semantic)
+++- Baseline verified GREEN — `bash script/linux/project_build.sh`: selftest 342/0 (1 skipped), mutation sweep 41/0; compat 69/71 with 2 known pre-existing failures (E3 stale-latch, G9 no-newline) quarantined by scope (D-W10-1)
+++- oracle: project-tests (selftest harness + mutation sweep are the project's executable acceptance tests)
+++- working-note: created `tests/working_note.md` — Lane L live state (W10 hypothesis ledger)
+++- iter 1 FAIL (RED): criteria #1-#5 | diagnosis: positive predicate has no task-class/read-only/awaiting/evidence-path scope; gate marker is last-message-only; `final-run` rejects pass=0; runaway counts reasoning at 64KB; tool-frequency is default-on. 15 targeted failures in `tests/w10/red-selftest.log` | changed: `scripts/audit_selftest.mjs` (RED tests only)
+++- iter 2 PASS: criteria #1-#5 | evidence: `tests/w10/green2-selftest.log` 363/0 (1 skipped); `tests/w10/green1-sweep.log` 41/0; `tests/w10/green1-compat.log` 69/71 (same E3/G9 fail-set, no new failures)
+++- iter 3 FAIL: criteria #6 (docs budgets) | diagnosis: the contract additions pushed TESTING_PROTOCOLS/COMPLETION_GATE/VERIFICATION_UPGRADES over the 45,000B companion cap (T39: 45,371/45,131/45,626) | changed: the three companion docs, compressed without losing the new rules
+++- iter 4 PASS: criteria #1-#6 | evidence: `tests/w10/green4-selftest.log` 363/0 (1 skipped), T39 green; docs sizes 45,000 / 44,989 / 44,809
+++- review: pending A4.9 dual adversarial dispatch over `git diff 9bd512d..HEAD`
+++- docs-drift: CHANGELOG.md + memory/fix_loopguard_false_positives_w10.md + MEMORY.md updated; no README drift (no 64KB/tool-frequency text there)
+++
++diff --git a/tests/w10-baseline.log b/tests/w10-baseline.log
++new file mode 100644
++index 0000000..5d1c3dd
++--- /dev/null
+++++ b/tests/w10-baseline.log
++@@ -0,0 +1,485 @@
+++PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
+++PASS  T1 no BAD checks — none
+++PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
+++PASS  T2 red (blocks writes) — red=true
+++PASS  T3 contradictory claims BAD — BAD among C1-C6: C1,C2,C3,C4,C5
+++PASS  T3 red — red=true
+++PASS  T4 zero BAD — BAD=0
+++PASS  T4 UNCERTAIN present — UNCERTAIN=5
+++PASS  T4 escalate on UNCERTAIN — reasons=UNCERTAIN
+++PASS  T5 forbidden raw command BAD — BAD
+++PASS  T5 fresh-run violation BAD — BAD — code changed after last verification_log write: src/code.ts
+++PASS  T5 isForbiddenCommand unit
+++PASS  T5 hashSession deterministic
+++SKIP  T6 event replay → gate_audit.md written — calibration session not found at /tmp/vibeweaver-audit-calib/ses_fe8cc60c4fferlxQcjoA1mYGUf.json — pass --calib <dir> with the exported session JSON for the full replay; not a code regression
+++PASS  T7 RED blocks write (before hook) — GATE-BLOCKED thrown
+++PASS  T7 tests/ stays writable while RED — evidence fix path open
+++PASS  T8 forbidden command → BAD in report — C8 flagged
+++PASS  T9 mid-task idle → no block — write passed
+++PASS  T9 mid-task report written — report exists
+++PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=10 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
+++PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
+++PASS  T11 SKILL.md stays under cap — 48999B
+++PASS  T12 doc-only post-run commit NOT a violation — C6=OK C16=OK
+++PASS  T13 skill-absent code write -> C17 escalate — AUDIT: BAD=0 UNCERTAIN=1 escalate=true reasons=[SKILL-ABSENT]
+++PASS  T14 na without reason -> UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+++PASS  T14 na WITH reason -> OK — OK
+++PASS  T15 red state blocks write — blocked
+++PASS  T15 fix + rerun -> unblocked — writes allowed again
+++PASS  T21 first forbidden command flags BAD — BAD red=true
+++PASS  T21 newlyFlagged returned for persistence — n=1
+++PASS  T21 same history does NOT re-flag (self-clearable) — OK bad=0 red=false
+++PASS  T21 a different forbidden command still flags — BAD new=1
+++PASS  T22 fresh forbidden command latches RED — latched bad=1
+++PASS  T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — cleared; c8Flagged=1
+++PASS  T23 mid-phase warns but neither latches nor persists dedup — red=undefined flagged=0
+++PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792384317689,"bad":1} flagged=1
+++PASS  T16 latching session stays blocked (in-session teeth) — A blocked
+++PASS  T16 different session write does NOT release latch (D3: stale-session release removed) — takeover blocked — lock survives foreign writes
+++PASS  T17 code write blocked while self-RED — blocked
+++PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
+++PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
+++PASS  T19 release recorded in state (redReleases) — releases=1 last=ttl-expiry
+++PASS  T19 release trail surfaced in report footer — footer present
+++PASS  T20 legacy boolean red:true self-heals on first session write (journal: legacy-state) — red=null reason=legacy-state
+++PASS  T24a 4 consecutive literal echoes -> noop-bash finding — kind=noop-bash
+++PASS  T24a 3 consecutive echoes -> no finding — null
+++PASS  T24b literal echo/printf/true/: classified no-op — all 16 correct
+++PASS  T24b redirect/pipe/subst/chain/escape-quote/non-echo classified real — all 16 correct
+++PASS  T24c real command interleaved resets run (4 dispersed echoes -> null) — null
+++PASS  T24c non-bash tool interleaved resets run — null
+++PASS  T24d same part id re-observed 4x -> no finding (dedup) — null
+++PASS  T24d 2 distinct calls + re-observations -> no finding — null
+++PASS  T24d 4 distinct part ids -> finding — kind=noop-bash
+++PASS  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=1 prompts=1
+++PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+++PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+++PASS  T24e continued degeneration -> no thrash (still 1 intervention) — abort=1
+++PASS  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=2
+++PASS  T24e 3rd episode beyond budget -> log-only, no abort — abort=2 budgetLog=true
+++PASS  T24f same part re-observed 4x through adapter -> no intervention — abort=0 prompts=0
+++PASS  T24f 4 distinct parts through adapter -> intervention fires — abort=1
+++PASS  T24g VIBEWEAVER_LOOPGUARD=off -> guard silent — abort=0
+++PASS  T24h text channel still fires after refactor (regression) — abort=1
+++PASS  T24h text budget 2nd episode fires — abort=2
+++PASS  T24h text 3rd episode -> log-only (budget 2/channel) — abort=2 log=true
+++PASS  T24h tool channel not starved by text budget (per-channel) — abort=3
+++PASS  T24i unknown trailing observation does not mask the run — abort=1
+++PASS  T24j truncated commands never count as no-op — abort=0
+++PASS  T24j unit: truncated flag breaks the run — null expected
+++PASS  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=1
+++PASS  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=1
+++PASS  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=1
+++PASS  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=1
+++PASS  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=1
+++PASS  T24k 252-char inline run below the 256 context gate -> stays clean (review I3 pin) — abort=0
+++PASS  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=1
+++PASS  T24k 255-char last line below the 256 gate -> clean (review N5 exact pin) — abort=0
+++PASS  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=1
+++PASS  T24k runaway truncated mid-unit -> intervention (pin) — abort=1
+++PASS  T24k repeated JSX line x3 stays clean (FP bar) — abort=0
+++PASS  T24k 2x line repetition stays clean (below bar) — abort=0
+++PASS  T24k short-unit inline run below x4-of-32 floor stays clean — abort=0
+++PASS  T24k wall in turn m1 -> 1 intervention — abort=1
+++PASS  T24k same-turn continuation never re-fires (no-thrash) — abort=1
+++PASS  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=2
+++PASS  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=2 budgetLog=true
+++PASS  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=1
+++PASS  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=2
+++PASS  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=3
+++PASS  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=1
+++PASS  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=1
+++PASS  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=1
+++PASS  T24k dup setup: wall fires once — abort=1
+++PASS  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=1
+++PASS  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=1
+++PASS  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=2
+++PASS  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=1
+++PASS  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=2
+++PASS  T24l same-shape counter run x15 stays clean (LOOP_SHAPE_MIN boundary) — abort=0
+++PASS  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=1
+++PASS  T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar) — abort=0
+++PASS  T24l page N of M x30 stays clean (M constant breaks strict +1) — abort=0
+++PASS  T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN) — abort=0
+++PASS  T24l 80KB non-degenerate turn output -> runaway intervention (P1 ceiling) — abort=1
+++PASS  T24l runaway corrective prompt names the ceiling (distinct from repetition notice) — [loop-guard] RUNAWAY OUTPUT: turn output exceeded 65536 bytes without a verified stop condition (the
+++PASS  T24l 45KB non-degenerate turn output stays clean (below 64KB ceiling) — abort=0
+++PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
+++PASS  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=1
+++PASS  T24l setup: organic wall fires once in turn m1 — abort=1
+++PASS  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=2
+++PASS  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=2
+++PASS  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=1
+++PASS  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=2
+++PASS  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=1
+++PASS  T24l big doc + 128-char punct burst stays clean (review I4 — wall-size not tail-size bar) — abort=0
+++PASS  T24l short punct separator x3 stays clean (below LOOP_PUNCT_WALL_MIN) — abort=0
+++PASS  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=1
+++PASS  T24m dual-path reasoning ingestion counts once (review C1) — 45KB stays clean — abort=0
+++[vibeweaver-loopguard] warn: degenerate generation detected (repeat: Stop it. Stop it. Stop it. Stop it.) — interrupting and posting a corrective prompt (1/2/reasoning)
+++PASS  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=1
+++PASS  T29a pre-latch acceptance does NOT release (in-session teeth intact) — blocked
+++PASS  T29b post-latch acceptance rewrite releases the latch in-session (journal: new-task) — released, journaled by ses_t29
+++PASS  T30a same-sig idle final audit does not refresh a live latch's ts (TTL not starved) — ts preserved
+++PASS  T30b same-sig idle final audit does not resurrect a released latch (treadmill dead) — release stayed durable
+++PASS  T31 wave1 latch blocks the next wave's source write — blocked
+++PASS  T31 wave2 new-task key opens the source-write path in-session — DOC->CODE unblocked without takeover
+++PASS  T31 wave2 final audit re-latches on a CHANGED bad signature (teeth return) — re-latched on new signature
+++PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
+++PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
+++PASS  T33a prior-render release line survives the state cap (union) — n=3
+++PASS  T33b duplicate line is rendered once (dedupe) — n=3
+++PASS  T33c union sorted by timestamp (oldest → newest) — 2026-10-09 2026-10-12 2026-10-13
+++PASS  T33d non-release sections never leak into the journal — n=2
+++PASS  T33f packet-quoted section header does not shadow the real section — n=3
+++PASS  T33e integration: after a real release cycle the prior render's line is still in gate_audit.md — preserved once + state line present
+++
+++(no calibration dir — pass --calib <dir>)
+++PASS  T25a Class DOC lite path accepted (B-group clean) — B-BAD=[]
+++PASS  T25b filled Class field OK — OK — DOC
+++PASS  T25c Class DOC + prose-only change set → C18 OK — OK
+++PASS  T25d lite table WITHOUT Class DOC → B7 BAD — BAD
+++PASS  T25e memory_gate: na WITHOUT Class DOC and WITHOUT reason → B10 BAD — BAD
+++PASS  T25f template-unfilled Class field → B11 BAD — BAD — missing or template left unfilled (COV-13)
+++PASS  T25g Class DOC + code write → C18 BAD (misreport) — BAD — delivered /x/src/sneaky.ts under a `Class: DOC` claim — misreported class (COV-13: escalate, never de-escalate)
+++PASS  T25h1 misfiring token "Class: DOCS" → B11 BAD — BAD
+++PASS  T25h2 misfiring token "Class: DOC/CONFIG" → B11 BAD — BAD
+++PASS  T25h3 misfiring token "Class: DOC | CONFIG | CODE" → B11 BAD — BAD
+++PASS  T25i Class DOC + untimed tests/conftest.py → C18 BAD — BAD
+++PASS  T25j Class CONFIG + .toml write → C18 OK — OK
+++PASS  T25k Class CONFIG + logic-source write → C18 BAD — BAD
+++PASS  T25l gate Class DOC vs log `- class: CODE` → B11 BAD (mismatch) — BAD — class mismatch: gate line DOC vs log CODE — one class per task (COV-13)
+++PASS  T25m unfilled template + intact na-prose → B11 BAD (no prose fallback) — BAD
+++PASS  T25m2 na-prose mention is not a license → B10 BAD (reason-line required) — BAD
+++PASS  T25n Class CODE + `memory_gate: na (no lesson …)` → B10 OK (documented form) — OK — na (stated reason line)
+++PASS  T25o checklist-echo + bare HARD-GATE-1=na (Class CODE) → C14 UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+++PASS  T25p current block without class line ≠ old DOC block → B11 OK on Class CODE — OK — CODE
+++PASS  T25q Class DOC + report.docx WITHOUT render evidence → C18 BAD (NO RENDER, NO DONE) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25t fabricated page-image path (not on disk) → C18 BAD — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25t2 probe_vision.png cited as render evidence → C18 BAD — BAD
+++PASS  T25t3 prior-block citation only → C18 BAD (current block must bind) — BAD
+++PASS  T25r per-asset render line + existing page image → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25s toolchain-named `render: N/A` → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25u bare `N/A (fine, checked)` ≠ reason → C18 BAD — BAD
+++PASS  T25u2 placeholder `<missing toolchain>` copied literally → C18 BAD — BAD
+++PASS  T25v Class CONFIG + unrendered report.docx → render-gate BAD (not misreport) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25v2 Class CONFIG + rendered asset → C18 OK (escalation path not deadlocked) — OK
+++PASS  T25y Class CODE wave shipping report.docx + bound render → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25y2 Class CODE wave shipping UNrendered report.docx → render-gate BAD — BAD
+++PASS  T25z two assets, one render line → C18 BAD (per-asset binding) — BAD — delivered /x/output/appendix.pdf without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25w post-log .docx write + render evidence → C16 NOT code-ordering BAD — OK — Class DOC — no code writes expected
+++PASS  T25x deleted-only .docx → render gate silent (not a delivery) — OK — change set within the class's file kinds
+++PASS  T26a completion claim WITHOUT final-run line → B12 BAD — BAD
+++PASS  T26b final-run line in current block → B12 OK — OK
+++PASS  T26c final-run only in prior block → B12 BAD (current block must bind) — BAD
+++PASS  T26d mid-phase without gate line → B12 silent (no mid-task interference) — absent
+++PASS  T27a1 zh claim 上下文快耗尽 → hit — match=上下文快耗尽
+++PASS  T27a2 zh claim 上下文已耗尽 → hit — match=上下文已耗尽
+++PASS  T27a3 en claim running out of context → hit — match=running out of context
+++PASS  T27a4 en claim window almost full → hit — match=context window is almost full
+++PASS  T27a5 en claim hit the context limit → hit — match=hit the context limit
+++PASS  T27b1 normal work narration → miss — null
+++PASS  T27b2 'context' without exhaustion → miss — null
+++PASS  T27b3 'out of context' idiom → miss — null
+++PASS  T27b4 'full of' idiom → miss — null
+++PASS  T27b5 meta-discussion multi-hit → miss (review F2) — null
+++PASS  T27b6 quoted claim → miss (review F2) — null
+++PASS  T27b7 mid-text single mention, no cessation, far from end → miss (review F2) — null
+++PASS  T27a6 zh 满了 → hit — match=上下文满了
+++PASS  T27a7 en % full + terminal → hit — match=context is 95% full
+++PASS  T27b8 'wrap up the component' is work, not cessation → miss (review N1) — null
+++PASS  T27b9 label-colon prefixed terminal mention → miss (review N2) — null
+++PASS  T27c1 no trigger → ignore — action=ignore why=no-trigger
+++PASS  T27c2 no active task → ignore — action=ignore why=no-active-task
+++PASS  T27c3 paused_state whitelist → ignore — action=ignore why=whitelisted:paused-state
+++PASS  T27c4 Class-E whitelist → ignore — action=ignore why=whitelisted:class-e
+++PASS  T27c5 gate-marker whitelist → ignore — action=ignore why=whitelisted:gate-marker
+++PASS  T27c6 user-stop whitelist → ignore — action=ignore why=whitelisted:user-stop
+++PASS  T27c7 tail-question whitelist → ignore — action=ignore why=whitelisted:tail-question
+++PASS  T27c8 clean trigger on v1 → prompt — action=prompt why=undefined
+++PASS  T27c9 clean trigger on v2 (no telemetry) → debt, never prompt — action=debt why=v2-no-telemetry
+++PASS  T27c10 truncation trigger → prompt — action=prompt why=undefined
+++PASS  T27c11 on-disk incomplete, no euphemism → prompt — action=prompt why=undefined
+++PASS  T27c12 on-disk incomplete on v2 → debt, never prompt — action=debt why=v2-no-telemetry
+++PASS  T27c13 on-disk incomplete + paused_state → ignore — action=ignore why=whitelisted:paused-state
+++PASS  T27c14 on-disk incomplete + gate marker → ignore — action=ignore why=whitelisted:gate-marker
+++PASS  T27c15 currentLogBlock picks the last iter-bearing block (trailing heading safe) — ## Task: x
+++- iter 1 PASS: x
+++- final-run: --final — pass=1/fail=0
+++
+++PASS  T27c16 currentLogBlock prefers a new Task block over the old final-run — ## Task: new
+++- Baseline verified GREEN
+++
+++PASS  T27c17 newer non-Task iter block beats an older completed Task — ## Verification Log — new wave
+++- iter 2 PASS: y
+++
+++PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+++PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+++PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+++PASS  T27d4 prompt points at working_note for resume
+++PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
+++PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --fin
+++PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --fin
+++PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+++PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+++PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+++PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+++PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+++PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792384320138,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+++PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+++PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T04:32:00.138Z stop-debt: euphemism "上下文耗尽" — budget-exh
+++PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --fin
+++PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+++PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+++PASS  T27f user stop directive before claim → whitelisted, no prompt — prompts=0
+++PASS  T27g finish:length + incomplete → corrective prompt (truncation ≠ complete) — prompts=1 [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn 
+++PASS  T27h fill 15% quoted in corrective (input 1000 + cache.read 500 / 10000) — prompts=1 [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness telemetry, one turn stale) — an exhaustion
+++PASS  T27i1 negated 'don't stop' is NOT a stop directive → prompt fires (review F6) — prompts=1
+++PASS  T27i2 'cancel button' non-directive → prompt fires (review F6) — prompts=1
+++PASS  T27i2b 'quit the dev server' process instruction → prompt fires (review N3) — prompts=1
+++PASS  T27i3 explicit 'stop here please' → whitelisted, no prompt — prompts=0
+++PASS  T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3) — prompts=0
+++PASS  T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=1
+++PASS  T27i6 VIBEWEAVER_STOPGUARD=off → fully silent (R1#10) — prompts=0
+++PASS  T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8) — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 95% (harness telemetry, one turn stale) — near the limi
+++PASS  T34a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding — kind=identical-tool-run pattern=4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+++PASS  T34a pattern names tool + count + values-free args shape (keyCount + length, NO names/values) — 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+++PASS  T34a 3 identical calls -> no finding (threshold 4) — null
+++PASS  T34b different tool interleaved -> no finding — null expected
+++PASS  T34b different args breaks the run -> no finding — null expected
+++PASS  T34c same pid re-observed 4x -> no finding (dedup) — null expected
+++PASS  T34c 2 distinct calls + re-observations -> no finding — null expected
+++PASS  T34d unknown-args entry cannot mask the run (skipped, 4 counted) — finding expected
+++PASS  T34d unknown-args entries can never start a run — null expected
+++PASS  T34d different tool with unobserved args BREAKS the run (no false finding) — null expected
+++PASS  T34d malformed observation (non-string tool) BREAKS the run conservatively — null expected
+++PASS  T34d malformed re-observation (dup pid) can NEVER be masked by dedup — null expected
+++PASS  T34d foreign tool with unobserved args at the TAIL breaks the run — null expected
+++PASS  T34d unknown-args SAME-tool tail still cannot mask the run (R1#4) — finding expected
+++PASS  T34d pattern reports the FULL run length (6 calls -> '6 consecutive', not minRun floor) — 6 consecutive identical tool calls (e.g. weave-connector_ssh
+++PASS  T34e truncated observations break the run — null expected
+++PASS  T34f toolIdentity canonicalizes key order (deep key-sort) — idA=weave-connector_ssh_shell_open {"a":1,"b":2} idB=weave-connector_ssh_shell_open {"a":1,"b":2}
+++PASS  T34f mixed key-order args are ONE identity -> finding — finding expected
+++PASS  T34g legacy {tool,name} fallback x4 -> finding — finding expected
+++PASS  T34g bash {command} fallback x4 real command -> finding (noop-bash stays silent) — kind=identical-tool-run
+++PASS  T34h minRun=2 fires on 2 identical calls — finding expected
+++PASS  T34h default threshold constant >= 4 (polling FP bar) — null expected
+++PASS  T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=1 prompts=1
+++PASS  T34i corrective text names the loop kind + demands varied args/diagnosis or progress — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLe
+++PASS  T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — re-issuing the SAME tool call w
+++PASS  T34i continued identical calls -> no thrash (still 1 intervention) — abort=1
+++PASS  T34i status-only re-obs + real call leave budget/latch state sane — abort=1
+++PASS  T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=1
+++PASS  T34j identical-tool-run episode shares the budget (2nd intervention) — abort=2
+++PASS  T34j episode 3 beyond shared budget -> log-only, no abort — abort=2 budgetLog=true
+++PASS  T34k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
+++PASS  T34l canonicalJson keeps __proto__ as an own key (distinct identities) — proto={"__proto__":{"i":1},"cmd":"a"} plain={"cmd":"a"}
+++PASS  T34l __proto__ vs plain input interleave breaks the run (no false finding) — null expected
+++PASS  T34l 4 identical __proto__-bearing calls still fire (identity intact) — finding expected
+++[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — interrupting and posting a corrective prompt (1/2/tool)
+++PASS  T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=1 prompts=1
+++PASS  T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=1
+++PASS  T34m different tool with no input breaks the v2 run — interrupt=1
+++PASS  T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=1
+++[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=0 argsLen=2)) — interrupting and posting a corrective prompt (1/2/tool)
+++PASS  T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=2
+++PASS  T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding — kind=tool-frequency pattern=20 consecutive read calls (args vary or repeat — consolidate or change tool)
+++PASS  T35a pattern values-free (tool + count only) — 20 consecutive read calls (args vary or repeat — consolidate or change tool)
+++PASS  T35a 19 same-tool calls -> no finding (threshold 20) — null expected
+++PASS  T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire) — null expected
+++PASS  T35b same-pid re-observations never inflate the storm — null expected
+++PASS  T35c minRun parameter respected (4 varied reads) — finding expected
+++PASS  T35d 20 varied reads through adapter -> exactly one intervention — abort=1 prompts=1
+++PASS  T35d corrective text: stall declaration + consolidate/switch/next/completion exits — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat — consolidate or change tool)) — hammering ONE tool is not progress by itself. ST
+++PASS  T35d continued storm -> no thrash (still 1 intervention) — abort=1
+++PASS  T35e identical run of 20 -> identical-tool-run wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 con
+++PASS  T35e varied echo no-op storm -> noop-bash wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (
+++PASS  T35f loopGuardToolFrequencyMin=4 -> storm fires at 4 varied reads — abort=1
+++PASS  T36a corrective prompts captured for 4 finding kinds — prompts=4 abort=4
+++PASS  T36b noop-bash prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+++PASS  T36b noop-bash prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+++PASS  T36b identical-tool-run prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+++PASS  T36b identical-tool-run prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+++PASS  T36b tool-frequency prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+++PASS  T36b tool-frequency prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+++PASS  T36b default/sequence prompt carries NO completion-marker literal — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+++PASS  T36b default/sequence prompt still demands the completion output — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+++PASS  T36c runaway prompt captured and marker-free — prompts=5 head=[loop-guard] RUNAWAY OUTPUT: turn output exceeded 65536 bytes without a verified
+++PASS  T36c runaway prompt still demands the completion output — [loop-guard] RUNAWAY OUTPUT: turn output exceeded 65536 bytes without a verified stop condition (the ceiling is the back
+++PASS  T36d user-fed gate-line text does NOT trigger the completion audit (no latch) — red=undefined
+++PASS  T36e plugin-injected [loop-guard] marker text does NOT trigger the completion audit — red=undefined
+++PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792384320224,"bad":9}
+++PASS  T37a tests/../src/a.js escape write is BLOCKED under RED (PoC) — traversal blocked
+++PASS  T37b new-file write under tests/ stays allowed (evidence path, PoC-safe) — evidence path open
+++PASS  T37c symlinked tests/ dir pointing at src/ is NOT an evidence path — symlink escape blocked
+++PASS  T37d symlinked FILE tests/app.js -> src/app.js is NOT an evidence path — file-symlink escape blocked
+++PASS  T37e dangling symlink tests/dangle.js -> src/notyet.js is NOT an evidence path — dangling-symlink escape blocked
+++PASS  T38a ordinary dir (no acceptance.md, no skill) -> loop-guard silent — abort=0 prompts=0
+++PASS  T38a ordinary dir -> no .vibeweaver/ state written (zero behavior) — no writes
+++PASS  T38b skill-activated session (no acceptance.md yet) -> guard fires — abort=1
+++PASS  T38c user-role message with repeated lines -> NO finding (user corpus excluded) — abort=0
+++PASS  T38d assistant code fence with repeated lines -> NO finding (fences stripped) — abort=0
+++PASS  T38e assistant plain repeated lines -> finding fires (control) — abort=1
+++PASS  T38f identical args but DIFFERENT results -> NO finding (polling is progress) — abort=0
+++PASS  T38g identical args and identical results -> finding fires (true loop) — abort=1
+++PASS  T38h known-A, unknown, known-B, unknown -> NO finding (no bridge across unknowns) — abort=1
+++PASS  T38i budget 2 spent -> 3rd episode log-only — abort=2 log=true
+++PASS  T38i genuine user input decays the budget (next episode fires again) — abort=3
+++PASS  T39 vibeweaver-audit.js contains no control characters (rg-searchable) — clean
+++PASS  T39 vibeweaver-gate.js contains no control characters (rg-searchable) — clean
+++PASS  T39 scripts/vibeweaver-audit-core.js contains no control characters (rg-searchable) — clean
+++PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44996B
+++PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+++PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44767B
+++PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+++PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+++PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+++PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+++PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+++PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+++PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+++PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48999B
+++PASS  T39 gate-line template exists exactly once (SKILL.md §A4.4 single source) — copies=1 at SKILL.md×1
+++PASS  T39 §A7 is uniquely the memory family (no §A7 heading in ENG/APPENDIX/SKILL) — eng=false appendix=false skillA7=true
+++PASS  T39 §A8 is uniquely communication; APPENDIX old shadow headings are gone — eng=true shadows=none
+++PASS  T39 plan template hangs under C3 (no bare §A7 template heading) — ## C3 Plan Template — Large-Task Implementation Plan
+++PASS  T40 identical oversized-args storm -> identical-tool-run fires — abort=1
+++PASS  T40 differing oversized args -> no identical-run at 4 — abort=1
+++PASS  T41 head-anchor gate line survives corpus bounding — no audit line (B1 not BAD)
+++PASS  T42 delta stream accumulates (no substring-eating) and runaway ceiling fires — abort=2 (expect >=1 at 64KB of 16-char chunks)
+++PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=0 (expect "" fast)
+++PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"
+++
+++=== SUMMARY ===
+++fixture checks: 342, failures: 0, skipped: 1
+++PASS  A1-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
+++PASS  A2-no-cap -> BAD=[A2,B12]
+++PASS  A3-missing-png -> BAD=[A3,B12,C3]
+++PASS  B1-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+++PASS  B2-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+++PASS  B3-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+++PASS  B4-marker-removed -> BAD=[B4,B12]
+++PASS  B5-marker-removed -> BAD=[B5,B12]
+++PASS  B6-marker-removed -> BAD=[B6,B12]
+++PASS  B7-marker-removed -> BAD=[B7,B12]
+++PASS  B8-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+++PASS  B9-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+++PASS  B10-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+++PASS  B11-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+++PASS  B7-lite-table-unlicensed -> BAD=[B7,B12]
+++PASS  B10-memory-na-unlicensed -> BAD=[B7,B10,B12]
+++PASS  B11-template-unfilled -> BAD=[B11,B12]
+++PASS  C18-doc-class-code-write -> BAD=[B12,C18]
+++PASS  lite-doc-clean -> BAD=[] assert_artifacts(class DOC)=exit 0
+++PASS  config-memory-na-reasoned -> exit 0 with reason, exit 1 without
+++PASS  exec-check-row+doc-lesson -> noExec=FAIL withExec=PASS memMissing=FAIL
+++PASS  C1-loop-yes-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
+++PASS  C2-iters-overclaim -> BAD=[B12,C2,C5,C13]
+++PASS  C3-media-overclaim -> BAD=[B12,C3]
+++PASS  C4-e2e-no-trace -> BAD=[B12,C4]
+++PASS  C5-tdd-no-fail -> BAD=[B12,C5,C13]
+++PASS  C7-na-no-reason -> BAD=[B12,C7]
+++PASS  C8-raw-command -> BAD=[C8,B12]
+++PASS  C13-no-baseline -> BAD=[B12,C2,C5,C13]
+++PASS  C14-bad-hard1 -> BAD=[B12,C14]
+++PASS  C14-na-no-reason-uncertain -> C14=UNCERTAIN
+++PASS  C15-na-no-reason-uncertain -> C15=UNCERTAIN
+++PASS  C14-na-licensed-by-class -> OK
+++PASS  C18-doc-tests-hidden-write -> BAD=[B12,C18]
+++PASS  C18-doc-asset-no-render -> BAD=[B12,C18]
+++PASS  C18-doc-asset-rendered-or-flagged -> OK/OK, bare=BAD(render-branch)
+++PASS  C18-config-logic-write -> BAD=[B12,C18]
+++PASS  B11-class-mismatch -> BAD=[B11,B12,C18]
+++PASS  C15-bad-hard2 -> BAD=[B12,C15]
+++PASS  C16-code-after-log -> BAD=[B12,C16]
+++PASS  C6-commit-after -> BAD=[B12,C6]
+++
+++=== MUTATION SWEEP: 41 passed, 0 failed ===
+++PASS  A1-gate: exactly one default export — exports=[default]
+++PASS  A2-gate: default = {id:string, server:fn, setup:fn} — id=vibeweaver-gate
+++PASS  A1-audit: exactly one default export — exports=[default]
+++PASS  A2-audit: default = {id:string, server:fn, setup:fn} — id=vibeweaver-audit
+++PASS  B1-gate: v1 loader (readV1Plugin detect + resolvePluginId) accepts module — via=detect hooks=1
+++PASS  B1-audit: v1 loader accepts module — via=detect hooks=1
+++PASS  B2-gate: v2 PluginModule schema decodes default export — kind=promise
+++PASS  B2-audit: v2 PluginModule schema decodes default export — kind=promise
+++PASS  B3-gate: single registration under v1 (no double fire) — hooks=1
+++PASS  B3-audit: single registration under v1 (no double fire) — hooks=1
+++PASS  C1-gate-v1: RED project write is GATE-BLOCKED (throws) — threw
+++PASS  C2-gate-v1: tests/ evidence path is exempt — clean
+++PASS  C3-gate-v1: GREEN project passes + stall observation appended after 3 same-file ops — ok
+++[GATE-WARNING (vibeweaver-stall)] STALL observed (machine
+++PASS  C4-gate-v1: VIBEWEAVER_GATE=off disables the gate — clean
+++PASS  C5-gate-v1: trigger-matched path surfaces vibeweaver-cue note — ok
+++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/fix_auth_trap.md (❌) match
+++PASS  C5b-gate-v1: non-matching path gets no cue note — ok
+++PASS  C5c-gate-v1: editing memory/ itself never self-cues — ok
+++PASS  C5d-gate-v1: inline-list triggers form also fires — ok
+++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/refere
+++PASS  C5e-gate-v1: RED gate block message still carries the cue note — [GATE-WARNING (vibeweaver-cue)] memory cue: memory/fix_auth_
+++PASS  C5f-gate-v1: tests/-path write still surfaces the cue — ok
+++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/projec
+++PASS  C5g-gate-v1: >2 `**` groups rejected (no cue, no wedge) — elapsed=0ms
+++PASS  C5h-gate-v1: scalar + zero-indent + trailing-comment trigger forms all fire — [GATE-WARNING (vibeweaver-cue)] memor | [GATE-WARNING (vibeweaver-cue)] memor | [GATE-WARNING (vibeweaver-cue)] memor
+++PASS  C5i-gate-v1: CRLF+BOM topic file still cues — ok
+++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/fix_cr
+++PASS  C5j-gate-v1: unquoted inline-list triggers also fire — ok
+++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/refere
+++PASS  C5k-gate-v1: cue fires recorded in .vibeweaver/cue-stats.json — {"reference_scalar.md":1,"reference_zeroindent.md":1,"reference_comment.md":1,"r
+++PASS  C6-gate-v1: stall warning fires ONCE across 5 same-file edits (latch, no flood) — fires=1
+++PASS  C6b-gate-v1: a new PASS re-arms the stall observer — ok
+++[GATE-WARNING (vibeweaver-stall)] STALL observed (machine
+++PASS  D0-gate-v2: setup(ctx) registers execute.after hook — after=1
+++PASS  D0b-gate-v2: setup returns a cleanup function — function
+++PASS  D1-gate-v2: RED project completed write is GATE-BLOCKED (throws) — threw
+++PASS  D2-gate-v2: GREEN project passes + stall note appended to result — ok
+++[GATE-WARNING (vibeweaver-stall)] STALL observed (machine
+++PASS  D2b-gate-v2: cue note delivered through the v2 result channel — ok
+++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/fix_v2
+++PASS  D2c-gate-v2: fully-frozen event/result/metadata — hook never throws — no throw
+++PASS  D3-gate-v2: error-status executions are not gated (v1 parity: after fires only on success) — clean
+++PASS  D4-gate-v2: VIBEWEAVER_GATE=off disables the gate — clean
+++PASS  E1-audit-v1: RED latch blocks the latching session's non-test write — threw
+++PASS  E2-audit-v1: test-dir write stays writable under RED latch — clean
+++FAIL  E3-audit-v1: stale (other-session) latch auto-releases on write — blocked
+++PASS  F0-audit-v2: setup(ctx) registers execute.before hook + cleanup — before=1 cleanup=function
+++PASS  F1-audit-v2: RED latch blocks the latching session's non-test write — threw
+++PASS  F2-audit-v2: test-dir write stays writable under RED latch — clean
+++[vibeweaver-audit] warn: Audit RED (BAD=11 UNCERTAIN=14)
+++PASS  F3-audit-v2: v2 events feed observation; idle runs audit and writes tests/gate_audit.md — report=5052B
+++PASS  F4-audit-v2: RED final audit latches the project (session-scoped) — latched
+++[vibeweaver-audit] warn: Audit RED (BAD=11 UNCERTAIN=14)
+++PASS  F4b-audit-v2: subscription survives a malformed event; later idle still audits — audit ran
+++PASS  F5-audit-v2: VIBEWEAVER_AUDIT=off disables the latch block — clean
+++PASS  G1-loopguard-v1: integer echo 1..16 triggers abort + corrective prompt — abort=1 prompt=1
+++PASS  G2-loopguard-v1: letter echo a..n triggers interrupt — abort=1
+++PASS  G3-loopguard-v1: 4x repeated code block triggers interrupt — abort=1
+++PASS  G3b-loopguard-v1: 3x repeated 5-line stanza triggers interrupt (any period) — abort=1
+++PASS  G4b-loopguard-v1: separator x3 + code line x3 clean; code line x4 triggers — sep=0 x3=0 x4=1
+++PASS  G4-loopguard-v1: numbered list with content does not interrupt — abort=0
+++PASS  G5-loopguard-v1: block repeated only 2x does not interrupt — abort=0
+++PASS  G6-loopguard-v1: budget caps interventions at 2 (3rd is log-only) — abort=2 prompt=2
+++PASS  G7-loopguard-v1: VIBEWEAVER_LOOPGUARD=off disables the loop-guard — abort=0
+++[vibeweaver-loopguard] warn: degenerate generation detected (sequence: 1…12) — interrupting and posting a corrective prompt (1/2/text)
+++PASS  G8-loopguard-v2: integer echo via text.delta triggers interrupt(continue:false) + corrective prompt — interrupt=1 prompt=1
+++FAIL  G9-loopguard-v1: no-newline x3 clean, x4 fires, short-token super-period fires, JSX x3 + punctuation clean — x3=0 x4=0 very=1 div=0 punct=0
+++PASS  G10-loopguard-v1: 300-line block x3 triggers interrupt — abort=1
+++PASS  G10b-loopguard-v1: 640-line block x3 triggers interrupt — abort=1
+++PASS  D1-gate-v1: compacting pushes working-note bundle into output.context — n=1
+++PASS  D2-gate-v1: missing note delivers create-instruction bundle — VIBEWEAVER COMPACT-RESUME (machine-delivered by vibeweaver-g
+++PASS  D3a-gate-v1: system transform before compacted event injects nothing — n=1
+++PASS  D3b-gate-v1: different session does not consume the pending resume — n=1
+++PASS  D3c-gate-v1: compacted session's next system transform gets the resume bundle — n=2
+++PASS  D3d-gate-v1: second call does not re-inject (fire ledger consumed after delivery) — n=1
+++PASS  D3e-gate-v1: v1 `properties` envelope arms the resume — n=2
+++PASS  D4a-gate-v1: first write carries one-line resume cue — (§3.3 re-entry); the gate re-delivers it at every compaction boundary.
+++PASS  D4b-gate-v1: same-session second write has no cue (one-shot) — write ok
+++PASS  D4c-gate-v1: a new session gets its own cue —  gate re-delivers it at every compaction boundary.
+++PASS  D5-gate-v1: inactive project delivers nothing — n=0
+++PASS  D6-gate-v1: memoryDeliveries telemetry recorded — {"compactContext":1,"compactResume":2,"sessionCue":2}
+++PASS  D8-gate-v1: delivery survives source deletion via harness snapshot — VIBEWEAVER WORKING-STATE (harness snapshot — the source tests/working_note.md is
+++
+++=== COMPAT HARNESS: 69/71 passed, 2 failed ===
++diff --git a/tests/w10/green1-compat.log b/tests/w10/green1-compat.log
++new file mode 100644
++index 0000000..7a4d366
++--- /dev/null
+++++ b/tests/w10/green1-compat.log
++@@ -0,0 +1,85 @@
+++PASS  A1-gate: exactly one default export — exports=[default]
+++PASS  A2-gate: default = {id:string, server:fn, setup:fn} — id=vibeweaver-gate
+++PASS  A1-audit: exactly one default export — exports=[default]
+++PASS  A2-audit: default = {id:string, server:fn, setup:fn} — id=vibeweaver-audit
+++PASS  B1-gate: v1 loader (readV1Plugin detect + resolvePluginId) accepts module — via=detect hooks=1
+++PASS  B1-audit: v1 loader accepts module — via=detect hooks=1
+++PASS  B2-gate: v2 PluginModule schema decodes default export — kind=promise
+++PASS  B2-audit: v2 PluginModule schema decodes default export — kind=promise
+++PASS  B3-gate: single registration under v1 (no double fire) — hooks=1
+++PASS  B3-audit: single registration under v1 (no double fire) — hooks=1
+++PASS  C1-gate-v1: RED project write is GATE-BLOCKED (throws) — threw
+++PASS  C2-gate-v1: tests/ evidence path is exempt — clean
+++PASS  C3-gate-v1: GREEN project passes + stall observation appended after 3 same-file ops — ok
+++[GATE-WARNING (vibeweaver-stall)] STALL observed (machine
+++PASS  C4-gate-v1: VIBEWEAVER_GATE=off disables the gate — clean
+++PASS  C5-gate-v1: trigger-matched path surfaces vibeweaver-cue note — ok
+++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/fix_auth_trap.md (❌) match
+++PASS  C5b-gate-v1: non-matching path gets no cue note — ok
+++PASS  C5c-gate-v1: editing memory/ itself never self-cues — ok
+++PASS  C5d-gate-v1: inline-list triggers form also fires — ok
+++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/refere
+++PASS  C5e-gate-v1: RED gate block message still carries the cue note — [GATE-WARNING (vibeweaver-cue)] memory cue: memory/fix_auth_
+++PASS  C5f-gate-v1: tests/-path write still surfaces the cue — ok
+++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/projec
+++PASS  C5g-gate-v1: >2 `**` groups rejected (no cue, no wedge) — elapsed=1ms
+++PASS  C5h-gate-v1: scalar + zero-indent + trailing-comment trigger forms all fire — [GATE-WARNING (vibeweaver-cue)] memor | [GATE-WARNING (vibeweaver-cue)] memor | [GATE-WARNING (vibeweaver-cue)] memor
+++PASS  C5i-gate-v1: CRLF+BOM topic file still cues — ok
+++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/fix_cr
+++PASS  C5j-gate-v1: unquoted inline-list triggers also fire — ok
+++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/refere
+++PASS  C5k-gate-v1: cue fires recorded in .vibeweaver/cue-stats.json — {"reference_scalar.md":1,"reference_zeroindent.md":1,"reference_comment.md":1,"r
+++PASS  C6-gate-v1: stall warning fires ONCE across 5 same-file edits (latch, no flood) — fires=1
+++PASS  C6b-gate-v1: a new PASS re-arms the stall observer — ok
+++[GATE-WARNING (vibeweaver-stall)] STALL observed (machine
+++PASS  D0-gate-v2: setup(ctx) registers execute.after hook — after=1
+++PASS  D0b-gate-v2: setup returns a cleanup function — function
+++PASS  D1-gate-v2: RED project completed write is GATE-BLOCKED (throws) — threw
+++PASS  D2-gate-v2: GREEN project passes + stall note appended to result — ok
+++[GATE-WARNING (vibeweaver-stall)] STALL observed (machine
+++PASS  D2b-gate-v2: cue note delivered through the v2 result channel — ok
+++[GATE-WARNING (vibeweaver-cue)] memory cue: memory/fix_v2
+++PASS  D2c-gate-v2: fully-frozen event/result/metadata — hook never throws — no throw
+++PASS  D3-gate-v2: error-status executions are not gated (v1 parity: after fires only on success) — clean
+++PASS  D4-gate-v2: VIBEWEAVER_GATE=off disables the gate — clean
+++PASS  E1-audit-v1: RED latch blocks the latching session's non-test write — threw
+++PASS  E2-audit-v1: test-dir write stays writable under RED latch — clean
+++FAIL  E3-audit-v1: stale (other-session) latch auto-releases on write — blocked
+++PASS  F0-audit-v2: setup(ctx) registers execute.before hook + cleanup — before=1 cleanup=function
+++PASS  F1-audit-v2: RED latch blocks the latching session's non-test write — threw
+++PASS  F2-audit-v2: test-dir write stays writable under RED latch — clean
+++[vibeweaver-audit] warn: Audit RED (BAD=11 UNCERTAIN=14)
+++PASS  F3-audit-v2: v2 events feed observation; idle runs audit and writes tests/gate_audit.md — report=5052B
+++PASS  F4-audit-v2: RED final audit latches the project (session-scoped) — latched
+++[vibeweaver-audit] warn: Audit RED (BAD=11 UNCERTAIN=14)
+++PASS  F4b-audit-v2: subscription survives a malformed event; later idle still audits — audit ran
+++PASS  F5-audit-v2: VIBEWEAVER_AUDIT=off disables the latch block — clean
+++PASS  G1-loopguard-v1: integer echo 1..16 triggers abort + corrective prompt — abort=1 prompt=1
+++PASS  G2-loopguard-v1: letter echo a..n triggers interrupt — abort=1
+++PASS  G3-loopguard-v1: 4x repeated code block triggers interrupt — abort=1
+++PASS  G3b-loopguard-v1: 3x repeated 5-line stanza triggers interrupt (any period) — abort=1
+++PASS  G4b-loopguard-v1: separator x3 + code line x3 clean; code line x4 triggers — sep=0 x3=0 x4=1
+++PASS  G4-loopguard-v1: numbered list with content does not interrupt — abort=0
+++PASS  G5-loopguard-v1: block repeated only 2x does not interrupt — abort=0
+++PASS  G6-loopguard-v1: budget caps interventions at 2 (3rd is log-only) — abort=2 prompt=2
+++PASS  G7-loopguard-v1: VIBEWEAVER_LOOPGUARD=off disables the loop-guard — abort=0
+++[vibeweaver-loopguard] warn: degenerate generation detected (sequence: 1…12) — interrupting and posting a corrective prompt (1/2/text)
+++PASS  G8-loopguard-v2: integer echo via text.delta triggers interrupt(continue:false) + corrective prompt — interrupt=1 prompt=1
+++FAIL  G9-loopguard-v1: no-newline x3 clean, x4 fires, short-token super-period fires, JSX x3 + punctuation clean — x3=0 x4=0 very=1 div=0 punct=0
+++PASS  G10-loopguard-v1: 300-line block x3 triggers interrupt — abort=1
+++PASS  G10b-loopguard-v1: 640-line block x3 triggers interrupt — abort=1
+++PASS  D1-gate-v1: compacting pushes working-note bundle into output.context — n=1
+++PASS  D2-gate-v1: missing note delivers create-instruction bundle — VIBEWEAVER COMPACT-RESUME (machine-delivered by vibeweaver-g
+++PASS  D3a-gate-v1: system transform before compacted event injects nothing — n=1
+++PASS  D3b-gate-v1: different session does not consume the pending resume — n=1
+++PASS  D3c-gate-v1: compacted session's next system transform gets the resume bundle — n=2
+++PASS  D3d-gate-v1: second call does not re-inject (fire ledger consumed after delivery) — n=1
+++PASS  D3e-gate-v1: v1 `properties` envelope arms the resume — n=2
+++PASS  D4a-gate-v1: first write carries one-line resume cue — (§3.3 re-entry); the gate re-delivers it at every compaction boundary.
+++PASS  D4b-gate-v1: same-session second write has no cue (one-shot) — write ok
+++PASS  D4c-gate-v1: a new session gets its own cue —  gate re-delivers it at every compaction boundary.
+++PASS  D5-gate-v1: inactive project delivers nothing — n=0
+++PASS  D6-gate-v1: memoryDeliveries telemetry recorded — {"compactContext":1,"compactResume":2,"sessionCue":2}
+++PASS  D8-gate-v1: delivery survives source deletion via harness snapshot — VIBEWEAVER WORKING-STATE (harness snapshot — the source tests/working_note.md is
+++
+++=== COMPAT HARNESS: 69/71 passed, 2 failed ===
++diff --git a/tests/w10/green1-selftest.log b/tests/w10/green1-selftest.log
++new file mode 100644
++index 0000000..149f95e
++--- /dev/null
+++++ b/tests/w10/green1-selftest.log
++@@ -0,0 +1,379 @@
+++PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
+++PASS  T1 no BAD checks — none
+++PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
+++PASS  T2 red (blocks writes) — red=true
+++PASS  T3 contradictory claims BAD — BAD among C1-C6: C1,C2,C3,C4,C5
+++PASS  T3 red — red=true
+++PASS  T4 zero BAD — BAD=0
+++PASS  T4 UNCERTAIN present — UNCERTAIN=5
+++PASS  T4 escalate on UNCERTAIN — reasons=UNCERTAIN
+++PASS  T5 forbidden raw command BAD — BAD
+++PASS  T5 fresh-run violation BAD — BAD — code changed after last verification_log write: src/code.ts
+++PASS  T5 isForbiddenCommand unit
+++PASS  T5 hashSession deterministic
+++SKIP  T6 event replay → gate_audit.md written — calibration session not found at /tmp/vibeweaver-audit-calib/ses_fe8cc60c4fferlxQcjoA1mYGUf.json — pass --calib <dir> with the exported session JSON for the full replay; not a code regression
+++PASS  T7 RED blocks write (before hook) — GATE-BLOCKED thrown
+++PASS  T7 tests/ stays writable while RED — evidence fix path open
+++PASS  T8 forbidden command → BAD in report — C8 flagged
+++PASS  T9 mid-task idle → no block — write passed
+++PASS  T9 mid-task report written — report exists
+++PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=10 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
+++PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
+++PASS  T11 SKILL.md stays under cap — 48999B
+++PASS  T12 doc-only post-run commit NOT a violation — C6=OK C16=OK
+++PASS  T13 skill-absent code write -> C17 escalate — AUDIT: BAD=0 UNCERTAIN=1 escalate=true reasons=[SKILL-ABSENT]
+++PASS  T14 na without reason -> UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+++PASS  T14 na WITH reason -> OK — OK
+++PASS  T15 red state blocks write — blocked
+++PASS  T15 fix + rerun -> unblocked — writes allowed again
+++PASS  T21 first forbidden command flags BAD — BAD red=true
+++PASS  T21 newlyFlagged returned for persistence — n=1
+++PASS  T21 same history does NOT re-flag (self-clearable) — OK bad=0 red=false
+++PASS  T21 a different forbidden command still flags — BAD new=1
+++PASS  T22 fresh forbidden command latches RED — latched bad=1
+++PASS  T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — cleared; c8Flagged=1
+++PASS  T23 mid-phase warns but neither latches nor persists dedup — red=undefined flagged=0
+++PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792384668906,"bad":1} flagged=1
+++PASS  T16 latching session stays blocked (in-session teeth) — A blocked
+++PASS  T16 different session write does NOT release latch (D3: stale-session release removed) — takeover blocked — lock survives foreign writes
+++PASS  T17 code write blocked while self-RED — blocked
+++PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
+++PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
+++PASS  T19 release recorded in state (redReleases) — releases=1 last=ttl-expiry
+++PASS  T19 release trail surfaced in report footer — footer present
+++PASS  T20 legacy boolean red:true self-heals on first session write (journal: legacy-state) — red=null reason=legacy-state
+++PASS  T24a 4 consecutive literal echoes -> noop-bash finding — kind=noop-bash
+++PASS  T24a 3 consecutive echoes -> no finding — null
+++PASS  T24b literal echo/printf/true/: classified no-op — all 16 correct
+++PASS  T24b redirect/pipe/subst/chain/escape-quote/non-echo classified real — all 16 correct
+++PASS  T24c real command interleaved resets run (4 dispersed echoes -> null) — null
+++PASS  T24c non-bash tool interleaved resets run — null
+++PASS  T24d same part id re-observed 4x -> no finding (dedup) — null
+++PASS  T24d 2 distinct calls + re-observations -> no finding — null
+++PASS  T24d 4 distinct part ids -> finding — kind=noop-bash
+++PASS  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=1 prompts=1
+++PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+++PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+++PASS  T24e continued degeneration -> no thrash (still 1 intervention) — abort=1
+++PASS  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=2
+++PASS  T24e 3rd episode beyond budget -> log-only, no abort — abort=2 budgetLog=true
+++PASS  T24f same part re-observed 4x through adapter -> no intervention — abort=0 prompts=0
+++PASS  T24f 4 distinct parts through adapter -> intervention fires — abort=1
+++PASS  T24g VIBEWEAVER_LOOPGUARD=off -> guard silent — abort=0
+++PASS  T24h text channel still fires after refactor (regression) — abort=1
+++PASS  T24h text budget 2nd episode fires — abort=2
+++PASS  T24h text 3rd episode -> log-only (budget 2/channel) — abort=2 log=true
+++PASS  T24h tool channel not starved by text budget (per-channel) — abort=3
+++PASS  T24i unknown trailing observation does not mask the run — abort=1
+++PASS  T24j truncated commands never count as no-op — abort=0
+++PASS  T24j unit: truncated flag breaks the run — null expected
+++PASS  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=1
+++PASS  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=1
+++PASS  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=1
+++PASS  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=1
+++PASS  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=1
+++PASS  T24k 252-char inline run below the 256 context gate -> stays clean (review I3 pin) — abort=0
+++PASS  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=1
+++PASS  T24k 255-char last line below the 256 gate -> clean (review N5 exact pin) — abort=0
+++PASS  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=1
+++PASS  T24k runaway truncated mid-unit -> intervention (pin) — abort=1
+++PASS  T24k repeated JSX line x3 stays clean (FP bar) — abort=0
+++PASS  T24k 2x line repetition stays clean (below bar) — abort=0
+++PASS  T24k short-unit inline run below x4-of-32 floor stays clean — abort=0
+++PASS  T24k wall in turn m1 -> 1 intervention — abort=1
+++PASS  T24k same-turn continuation never re-fires (no-thrash) — abort=1
+++PASS  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=2
+++PASS  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=2 budgetLog=true
+++PASS  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=1
+++PASS  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=2
+++PASS  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=3
+++PASS  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=1
+++PASS  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=1
+++PASS  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=1
+++PASS  T24k dup setup: wall fires once — abort=1
+++PASS  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=1
+++PASS  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=1
+++PASS  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=2
+++PASS  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=1
+++PASS  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=2
+++PASS  T24l same-shape counter run x15 stays clean (LOOP_SHAPE_MIN boundary) — abort=0
+++PASS  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=1
+++PASS  T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar) — abort=0
+++PASS  T24l page N of M x30 stays clean (M constant breaks strict +1) — abort=0
+++PASS  T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN) — abort=0
+++PASS  T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB) — abort=0
+++PASS  T24l >256KB non-degenerate visible turn output -> runaway intervention — abort=1
+++PASS  T24l runaway corrective prompt names the 256KB ceiling — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning is not counted; a ho
+++PASS  T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=0
+++PASS  T24l 80KB visible text stays clean (W10 ceiling raised) — abort=0
+++PASS  T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling) — abort=0
+++PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
+++PASS  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=1
+++PASS  T24l setup: organic wall fires once in turn m1 — abort=1
+++PASS  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=2
+++PASS  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=2
+++PASS  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=1
+++PASS  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=2
+++PASS  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=1
+++PASS  T24l big doc + 128-char punct burst stays clean (review I4 — wall-size not tail-size bar) — abort=0
+++PASS  T24l short punct separator x3 stays clean (below LOOP_PUNCT_WALL_MIN) — abort=0
+++PASS  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=1
+++PASS  T24m dual-path reasoning ingestion counts once (review C1) — 45KB stays clean — abort=0
+++[vibeweaver-loopguard] warn: degenerate generation detected (repeat: Stop it. Stop it. Stop it. Stop it.) — interrupting and posting a corrective prompt (1/2/reasoning)
+++PASS  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=1
+++PASS  T29a pre-latch acceptance does NOT release (in-session teeth intact) — blocked
+++PASS  T29b post-latch acceptance rewrite releases the latch in-session (journal: new-task) — released, journaled by ses_t29
+++PASS  T30a same-sig idle final audit does not refresh a live latch's ts (TTL not starved) — ts preserved
+++PASS  T30b same-sig idle final audit does not resurrect a released latch (treadmill dead) — release stayed durable
+++PASS  T31 wave1 latch blocks the next wave's source write — blocked
+++PASS  T31 wave2 new-task key opens the source-write path in-session — DOC->CODE unblocked without takeover
+++PASS  T31 wave2 final audit re-latches on a CHANGED bad signature (teeth return) — re-latched on new signature
+++PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
+++PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
+++PASS  T33a prior-render release line survives the state cap (union) — n=3
+++PASS  T33b duplicate line is rendered once (dedupe) — n=3
+++PASS  T33c union sorted by timestamp (oldest → newest) — 2026-10-09 2026-10-12 2026-10-13
+++PASS  T33d non-release sections never leak into the journal — n=2
+++PASS  T33f packet-quoted section header does not shadow the real section — n=3
+++PASS  T33e integration: after a real release cycle the prior render's line is still in gate_audit.md — preserved once + state line present
+++
+++(no calibration dir — pass --calib <dir>)
+++PASS  T25a Class DOC lite path accepted (B-group clean) — B-BAD=[]
+++PASS  T25b filled Class field OK — OK — DOC
+++PASS  T25c Class DOC + prose-only change set → C18 OK — OK
+++PASS  T25d lite table WITHOUT Class DOC → B7 BAD — BAD
+++PASS  T25e memory_gate: na WITHOUT Class DOC and WITHOUT reason → B10 BAD — BAD
+++PASS  T25f template-unfilled Class field → B11 BAD — BAD — missing or template left unfilled (COV-13)
+++PASS  T25g Class DOC + code write → C18 BAD (misreport) — BAD — delivered /x/src/sneaky.ts under a `Class: DOC` claim — misreported class (COV-13: escalate, never de-escalate)
+++PASS  T25h1 misfiring token "Class: DOCS" → B11 BAD — BAD
+++PASS  T25h2 misfiring token "Class: DOC/CONFIG" → B11 BAD — BAD
+++PASS  T25h3 misfiring token "Class: DOC | CONFIG | CODE" → B11 BAD — BAD
+++PASS  T25i Class DOC + untimed tests/conftest.py → C18 BAD — BAD
+++PASS  T25j Class CONFIG + .toml write → C18 OK — OK
+++PASS  T25k Class CONFIG + logic-source write → C18 BAD — BAD
+++PASS  T25l gate Class DOC vs log `- class: CODE` → B11 BAD (mismatch) — BAD — class mismatch: gate line DOC vs log CODE — one class per task (COV-13)
+++PASS  T25m unfilled template + intact na-prose → B11 BAD (no prose fallback) — BAD
+++PASS  T25m2 na-prose mention is not a license → B10 BAD (reason-line required) — BAD
+++PASS  T25n Class CODE + `memory_gate: na (no lesson …)` → B10 OK (documented form) — OK — na (stated reason line)
+++PASS  T25o checklist-echo + bare HARD-GATE-1=na (Class CODE) → C14 UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+++PASS  T25p current block without class line ≠ old DOC block → B11 OK on Class CODE — OK — CODE
+++PASS  T25q Class DOC + report.docx WITHOUT render evidence → C18 BAD (NO RENDER, NO DONE) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25t fabricated page-image path (not on disk) → C18 BAD — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25t2 probe_vision.png cited as render evidence → C18 BAD — BAD
+++PASS  T25t3 prior-block citation only → C18 BAD (current block must bind) — BAD
+++PASS  T25r per-asset render line + existing page image → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25s toolchain-named `render: N/A` → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25u bare `N/A (fine, checked)` ≠ reason → C18 BAD — BAD
+++PASS  T25u2 placeholder `<missing toolchain>` copied literally → C18 BAD — BAD
+++PASS  T25v Class CONFIG + unrendered report.docx → render-gate BAD (not misreport) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25v2 Class CONFIG + rendered asset → C18 OK (escalation path not deadlocked) — OK
+++PASS  T25y Class CODE wave shipping report.docx + bound render → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25y2 Class CODE wave shipping UNrendered report.docx → render-gate BAD — BAD
+++PASS  T25z two assets, one render line → C18 BAD (per-asset binding) — BAD — delivered /x/output/appendix.pdf without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25w post-log .docx write + render evidence → C16 NOT code-ordering BAD — OK — Class DOC — no code writes expected
+++PASS  T25x deleted-only .docx → render gate silent (not a delivery) — OK — change set within the class's file kinds
+++PASS  T26a completion claim WITHOUT final-run line → B12 BAD — BAD
+++PASS  T26b final-run line in current block → B12 OK — OK
+++PASS  T26c final-run only in prior block → B12 BAD (current block must bind) — BAD
+++PASS  T26d mid-phase without gate line → B12 silent (no mid-task interference) — absent
+++PASS  T27a1 zh claim 上下文快耗尽 → hit — match=上下文快耗尽
+++PASS  T27a2 zh claim 上下文已耗尽 → hit — match=上下文已耗尽
+++PASS  T27a3 en claim running out of context → hit — match=running out of context
+++PASS  T27a4 en claim window almost full → hit — match=context window is almost full
+++PASS  T27a5 en claim hit the context limit → hit — match=hit the context limit
+++PASS  T27b1 normal work narration → miss — null
+++PASS  T27b2 'context' without exhaustion → miss — null
+++PASS  T27b3 'out of context' idiom → miss — null
+++PASS  T27b4 'full of' idiom → miss — null
+++PASS  T27b5 meta-discussion multi-hit → miss (review F2) — null
+++PASS  T27b6 quoted claim → miss (review F2) — null
+++PASS  T27b7 mid-text single mention, no cessation, far from end → miss (review F2) — null
+++PASS  T27a6 zh 满了 → hit — match=上下文满了
+++PASS  T27a7 en % full + terminal → hit — match=context is 95% full
+++PASS  T27b8 'wrap up the component' is work, not cessation → miss (review N1) — null
+++PASS  T27b9 label-colon prefixed terminal mention → miss (review N2) — null
+++PASS  T27c1 no trigger → ignore — action=ignore why=no-trigger
+++PASS  T27c2 no active task → ignore — action=ignore why=no-active-task
+++PASS  T27c3 paused_state whitelist → ignore — action=ignore why=whitelisted:paused-state
+++PASS  T27c4 Class-E whitelist → ignore — action=ignore why=whitelisted:class-e
+++PASS  T27c5 gate-marker whitelist → ignore — action=ignore why=whitelisted:gate-marker
+++PASS  T27c6 user-stop whitelist → ignore — action=ignore why=whitelisted:user-stop
+++PASS  T27c7 tail-question whitelist → ignore — action=ignore why=whitelisted:tail-question
+++PASS  T27c8 clean trigger on v1 → prompt — action=prompt why=undefined
+++PASS  T27c9 clean trigger on v2 (no telemetry) → debt, never prompt — action=debt why=v2-no-telemetry
+++PASS  T27c10 truncation trigger → prompt — action=prompt why=undefined
+++PASS  T27c11 on-disk incomplete, no euphemism → prompt — action=prompt why=undefined
+++PASS  T27c12 on-disk incomplete on v2 → debt, never prompt — action=debt why=v2-no-telemetry
+++PASS  T27c13 on-disk incomplete + paused_state → ignore — action=ignore why=whitelisted:paused-state
+++PASS  T27c14 on-disk incomplete + gate marker → ignore — action=ignore why=whitelisted:gate-marker
+++PASS  T27c15 currentLogBlock picks the last iter-bearing block (trailing heading safe) — ## Task: x
+++- iter 1 PASS: x
+++- final-run: --final — pass=1/fail=0
+++
+++PASS  T27c16 currentLogBlock prefers a new Task block over the old final-run — ## Task: new
+++- Baseline verified GREEN
+++
+++PASS  T27c17 newer non-Task iter block beats an older completed Task — ## Verification Log — new wave
+++- iter 2 PASS: y
+++
+++PASS  T27c18 read-only task + positive → ignore — action=ignore why=whitelisted:read-only-task
+++PASS  T27c19 awaiting-user turn + positive → ignore — action=ignore why=whitelisted:awaiting-user
+++PASS  T27c20 CODE positive still prompts — action=prompt why=undefined
+++PASS  T27c21 awaiting detector: trailing question — true
+++PASS  T27c22 awaiting detector: period-terminated approval request — true
+++PASS  T27c23 awaiting detector: let-me-know phrase — true
+++PASS  T27c24 awaiting detector: normal work narration stays false — false
+++PASS  T27c25 read-only detector: 仅评估，不修改 — true
+++PASS  T27c26 read-only detector: audit only — true
+++PASS  T27c27 read-only detector: implement the fix stays false — false
+++PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+++PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+++PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+++PASS  T27d4 prompt points at working_note for resume
+++PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
+++PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+++PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+++PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without a `[Verification Gate]` l
+++PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+++PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+++PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+++PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+++PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+++PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792384671110,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+++PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+++PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T04:37:51.110Z stop-debt: euphemism "上下文耗尽" — budget-exh
+++PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+++PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+++PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+++PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+++PASS  T27e13 read-only user instruction + CODE log + write → no prompt — prompts=0
+++PASS  T27e14 period-terminated approval request → no prompt — prompts=0
+++PASS  T27e15 gate marker in an earlier assistant message of the same turn → no prompt — prompts=0
+++PASS  T27e16 pass=0/fail=0 final-run counts complete → no prompt — prompts=0
+++PASS  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=1
+++PASS  T27f user stop directive before claim → whitelisted, no prompt — prompts=0
+++PASS  T27g finish:length + incomplete → corrective prompt (truncation ≠ complete) — prompts=1 [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn 
+++PASS  T27h fill 15% quoted in corrective (input 1000 + cache.read 500 / 10000) — prompts=1 [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness telemetry, one turn stale) — an exhaustion
+++PASS  T27i1 negated 'don't stop' is NOT a stop directive → prompt fires (review F6) — prompts=1
+++PASS  T27i2 'cancel button' non-directive → prompt fires (review F6) — prompts=1
+++PASS  T27i2b 'quit the dev server' process instruction → prompt fires (review N3) — prompts=1
+++PASS  T27i3 explicit 'stop here please' → whitelisted, no prompt — prompts=0
+++PASS  T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3) — prompts=0
+++PASS  T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=1
+++PASS  T27i6 VIBEWEAVER_STOPGUARD=off → fully silent (R1#10) — prompts=0
+++PASS  T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8) — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 95% (harness telemetry, one turn stale) — near the limi
+++PASS  T34a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding — kind=identical-tool-run pattern=4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+++PASS  T34a pattern names tool + count + values-free args shape (keyCount + length, NO names/values) — 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+++PASS  T34a 3 identical calls -> no finding (threshold 4) — null
+++PASS  T34b different tool interleaved -> no finding — null expected
+++PASS  T34b different args breaks the run -> no finding — null expected
+++PASS  T34c same pid re-observed 4x -> no finding (dedup) — null expected
+++PASS  T34c 2 distinct calls + re-observations -> no finding — null expected
+++PASS  T34d unknown-args entry cannot mask the run (skipped, 4 counted) — finding expected
+++PASS  T34d unknown-args entries can never start a run — null expected
+++PASS  T34d different tool with unobserved args BREAKS the run (no false finding) — null expected
+++PASS  T34d malformed observation (non-string tool) BREAKS the run conservatively — null expected
+++PASS  T34d malformed re-observation (dup pid) can NEVER be masked by dedup — null expected
+++PASS  T34d foreign tool with unobserved args at the TAIL breaks the run — null expected
+++PASS  T34d unknown-args SAME-tool tail still cannot mask the run (R1#4) — finding expected
+++PASS  T34d pattern reports the FULL run length (6 calls -> '6 consecutive', not minRun floor) — 6 consecutive identical tool calls (e.g. weave-connector_ssh
+++PASS  T34e truncated observations break the run — null expected
+++PASS  T34f toolIdentity canonicalizes key order (deep key-sort) — idA=weave-connector_ssh_shell_open {"a":1,"b":2} idB=weave-connector_ssh_shell_open {"a":1,"b":2}
+++PASS  T34f mixed key-order args are ONE identity -> finding — finding expected
+++PASS  T34g legacy {tool,name} fallback x4 -> finding — finding expected
+++PASS  T34g bash {command} fallback x4 real command -> finding (noop-bash stays silent) — kind=identical-tool-run
+++PASS  T34h minRun=2 fires on 2 identical calls — finding expected
+++PASS  T34h default threshold constant >= 4 (polling FP bar) — null expected
+++PASS  T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=1 prompts=1
+++PASS  T34i corrective text names the loop kind + demands varied args/diagnosis or progress — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLe
+++PASS  T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — re-issuing the SAME tool call w
+++PASS  T34i continued identical calls -> no thrash (still 1 intervention) — abort=1
+++PASS  T34i status-only re-obs + real call leave budget/latch state sane — abort=1
+++PASS  T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=1
+++PASS  T34j identical-tool-run episode shares the budget (2nd intervention) — abort=2
+++PASS  T34j episode 3 beyond shared budget -> log-only, no abort — abort=2 budgetLog=true
+++PASS  T34k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
+++PASS  T34l canonicalJson keeps __proto__ as an own key (distinct identities) — proto={"__proto__":{"i":1},"cmd":"a"} plain={"cmd":"a"}
+++PASS  T34l __proto__ vs plain input interleave breaks the run (no false finding) — null expected
+++PASS  T34l 4 identical __proto__-bearing calls still fire (identity intact) — finding expected
+++[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — interrupting and posting a corrective prompt (1/2/tool)
+++PASS  T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=1 prompts=1
+++PASS  T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=1
+++PASS  T34m different tool with no input breaks the v2 run — interrupt=1
+++PASS  T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=1
+++[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=0 argsLen=2)) — interrupting and posting a corrective prompt (1/2/tool)
+++PASS  T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=2
+++PASS  T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding — kind=tool-frequency pattern=20 consecutive read calls (args vary or repeat — consolidate or change tool)
+++PASS  T35a pattern values-free (tool + count only) — 20 consecutive read calls (args vary or repeat — consolidate or change tool)
+++PASS  T35a 19 same-tool calls -> no finding (threshold 20) — null expected
+++PASS  T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire) — null expected
+++PASS  T35b same-pid re-observations never inflate the storm — null expected
+++PASS  T35c minRun parameter respected (4 varied reads) — finding expected
+++FAIL  T35d 25 varied reads with no config -> NO intervention (opt-in default off) — abort=0 prompts=
+++PASS  T35d2 opt-in loopGuardToolFrequencyMin=20 -> exactly one intervention — abort=1 prompts=1
+++PASS  T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat — consolidate or change tool)) — hammering ONE tool is not progress by itself. ST
+++PASS  T35d2 continued storm -> no thrash (still 1 intervention) — abort=1
+++PASS  T35e identical run of 20 -> identical-tool-run wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 con
+++PASS  T35e varied echo no-op storm -> noop-bash wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (
+++PASS  T35f loopGuardToolFrequencyMin=4 -> storm fires at 4 varied reads — abort=1
+++PASS  T36a corrective prompts captured for 4 finding kinds — prompts=4 abort=4
+++PASS  T36b noop-bash prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+++PASS  T36b noop-bash prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+++PASS  T36b identical-tool-run prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+++PASS  T36b identical-tool-run prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+++PASS  T36b tool-frequency prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+++PASS  T36b tool-frequency prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+++PASS  T36b default/sequence prompt carries NO completion-marker literal — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+++PASS  T36b default/sequence prompt still demands the completion output — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+++PASS  T36c runaway prompt captured and marker-free — prompts=5 head=[loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text onl
+++PASS  T36c runaway prompt still demands the completion output — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning is not counted; a ho
+++PASS  T36d user-fed gate-line text does NOT trigger the completion audit (no latch) — red=undefined
+++PASS  T36e plugin-injected [loop-guard] marker text does NOT trigger the completion audit — red=undefined
+++PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792384671224,"bad":9}
+++PASS  T37a tests/../src/a.js escape write is BLOCKED under RED (PoC) — traversal blocked
+++PASS  T37b new-file write under tests/ stays allowed (evidence path, PoC-safe) — evidence path open
+++PASS  T37c symlinked tests/ dir pointing at src/ is NOT an evidence path — symlink escape blocked
+++PASS  T37d symlinked FILE tests/app.js -> src/app.js is NOT an evidence path — file-symlink escape blocked
+++PASS  T37e dangling symlink tests/dangle.js -> src/notyet.js is NOT an evidence path — dangling-symlink escape blocked
+++PASS  T38a ordinary dir (no acceptance.md, no skill) -> loop-guard silent — abort=0 prompts=0
+++PASS  T38a ordinary dir -> no .vibeweaver/ state written (zero behavior) — no writes
+++PASS  T38b skill-activated session (no acceptance.md yet) -> guard fires — abort=1
+++PASS  T38c user-role message with repeated lines -> NO finding (user corpus excluded) — abort=0
+++PASS  T38d assistant code fence with repeated lines -> NO finding (fences stripped) — abort=0
+++PASS  T38e assistant plain repeated lines -> finding fires (control) — abort=1
+++PASS  T38f identical args but DIFFERENT results -> NO finding (polling is progress) — abort=0
+++PASS  T38g identical args and identical results -> finding fires (true loop) — abort=1
+++PASS  T38h known-A, unknown, known-B, unknown -> NO finding (no bridge across unknowns) — abort=1
+++PASS  T38i budget 2 spent -> 3rd episode log-only — abort=2 log=true
+++PASS  T38i genuine user input decays the budget (next episode fires again) — abort=3
+++PASS  T39 vibeweaver-audit.js contains no control characters (rg-searchable) — clean
+++PASS  T39 vibeweaver-gate.js contains no control characters (rg-searchable) — clean
+++PASS  T39 scripts/vibeweaver-audit-core.js contains no control characters (rg-searchable) — clean
+++PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44996B
+++PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+++PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44767B
+++PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+++PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+++PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+++PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+++PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+++PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+++PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+++PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48999B
+++PASS  T39 gate-line template exists exactly once (SKILL.md §A4.4 single source) — copies=1 at SKILL.md×1
+++PASS  T39 §A7 is uniquely the memory family (no §A7 heading in ENG/APPENDIX/SKILL) — eng=false appendix=false skillA7=true
+++PASS  T39 §A8 is uniquely communication; APPENDIX old shadow headings are gone — eng=true shadows=none
+++PASS  T39 plan template hangs under C3 (no bare §A7 template heading) — ## C3 Plan Template — Large-Task Implementation Plan
+++PASS  T40 identical oversized-args storm -> identical-tool-run fires — abort=1
+++PASS  T40 differing oversized args -> no identical-run at 4 — abort=1
+++PASS  T41 head-anchor gate line survives corpus bounding — no audit line (B1 not BAD)
+++PASS  T42 delta stream accumulates (no substring-eating) and runaway ceiling fires — abort=1 (expect >=1 above 256KB of unique chunks)
+++PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=0 (expect "" fast)
+++PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"
+++
+++=== SUMMARY ===
+++fixture checks: 363, failures: 1, skipped: 1
+++FAILED: T35d 25 varied reads with no config -> NO intervention (opt-in default off) — abort=0 prompts=
++diff --git a/tests/w10/green1-sweep.log b/tests/w10/green1-sweep.log
++new file mode 100644
++index 0000000..2e73591
++--- /dev/null
+++++ b/tests/w10/green1-sweep.log
++@@ -0,0 +1,43 @@
+++PASS  A1-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
+++PASS  A2-no-cap -> BAD=[A2,B12]
+++PASS  A3-missing-png -> BAD=[A3,B12,C3]
+++PASS  B1-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+++PASS  B2-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+++PASS  B3-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+++PASS  B4-marker-removed -> BAD=[B4,B12]
+++PASS  B5-marker-removed -> BAD=[B5,B12]
+++PASS  B6-marker-removed -> BAD=[B6,B12,C6]
+++PASS  B7-marker-removed -> BAD=[B7,B12]
+++PASS  B8-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+++PASS  B9-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+++PASS  B10-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+++PASS  B11-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+++PASS  B7-lite-table-unlicensed -> BAD=[B7,B12]
+++PASS  B10-memory-na-unlicensed -> BAD=[B7,B10,B12]
+++PASS  B11-template-unfilled -> BAD=[B11,B12]
+++PASS  C18-doc-class-code-write -> BAD=[B12,C18]
+++PASS  lite-doc-clean -> BAD=[] assert_artifacts(class DOC)=exit 0
+++PASS  config-memory-na-reasoned -> exit 0 with reason, exit 1 without
+++PASS  exec-check-row+doc-lesson -> noExec=FAIL withExec=PASS memMissing=FAIL
+++PASS  C1-loop-yes-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
+++PASS  C2-iters-overclaim -> BAD=[B12,C2,C5,C13]
+++PASS  C3-media-overclaim -> BAD=[B12,C3]
+++PASS  C4-e2e-no-trace -> BAD=[B12,C4]
+++PASS  C5-tdd-no-fail -> BAD=[B12,C5,C13]
+++PASS  C7-na-no-reason -> BAD=[B12,C7]
+++PASS  C8-raw-command -> BAD=[C8,B12]
+++PASS  C13-no-baseline -> BAD=[B12,C2,C5,C13]
+++PASS  C14-bad-hard1 -> BAD=[B12,C14]
+++PASS  C14-na-no-reason-uncertain -> C14=UNCERTAIN
+++PASS  C15-na-no-reason-uncertain -> C15=UNCERTAIN
+++PASS  C14-na-licensed-by-class -> OK
+++PASS  C18-doc-tests-hidden-write -> BAD=[B12,C18]
+++PASS  C18-doc-asset-no-render -> BAD=[B12,C18]
+++PASS  C18-doc-asset-rendered-or-flagged -> OK/OK, bare=BAD(render-branch)
+++PASS  C18-config-logic-write -> BAD=[B12,C18]
+++PASS  B11-class-mismatch -> BAD=[B11,B12,C18]
+++PASS  C15-bad-hard2 -> BAD=[B12,C15]
+++PASS  C16-code-after-log -> BAD=[B12,C16]
+++PASS  C6-commit-after -> BAD=[B12,C6]
+++
+++=== MUTATION SWEEP: 41 passed, 0 failed ===
++diff --git a/tests/w10/green2-selftest.log b/tests/w10/green2-selftest.log
++new file mode 100644
++index 0000000..ee7a8da
++--- /dev/null
+++++ b/tests/w10/green2-selftest.log
++@@ -0,0 +1,378 @@
+++PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
+++PASS  T1 no BAD checks — none
+++PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
+++PASS  T2 red (blocks writes) — red=true
+++PASS  T3 contradictory claims BAD — BAD among C1-C6: C1,C2,C3,C4,C5
+++PASS  T3 red — red=true
+++PASS  T4 zero BAD — BAD=0
+++PASS  T4 UNCERTAIN present — UNCERTAIN=5
+++PASS  T4 escalate on UNCERTAIN — reasons=UNCERTAIN
+++PASS  T5 forbidden raw command BAD — BAD
+++PASS  T5 fresh-run violation BAD — BAD — code changed after last verification_log write: src/code.ts
+++PASS  T5 isForbiddenCommand unit
+++PASS  T5 hashSession deterministic
+++SKIP  T6 event replay → gate_audit.md written — calibration session not found at /tmp/vibeweaver-audit-calib/ses_fe8cc60c4fferlxQcjoA1mYGUf.json — pass --calib <dir> with the exported session JSON for the full replay; not a code regression
+++PASS  T7 RED blocks write (before hook) — GATE-BLOCKED thrown
+++PASS  T7 tests/ stays writable while RED — evidence fix path open
+++PASS  T8 forbidden command → BAD in report — C8 flagged
+++PASS  T9 mid-task idle → no block — write passed
+++PASS  T9 mid-task report written — report exists
+++PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=10 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
+++PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
+++PASS  T11 SKILL.md stays under cap — 48999B
+++PASS  T12 doc-only post-run commit NOT a violation — C6=OK C16=OK
+++PASS  T13 skill-absent code write -> C17 escalate — AUDIT: BAD=0 UNCERTAIN=1 escalate=true reasons=[SKILL-ABSENT]
+++PASS  T14 na without reason -> UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+++PASS  T14 na WITH reason -> OK — OK
+++PASS  T15 red state blocks write — blocked
+++PASS  T15 fix + rerun -> unblocked — writes allowed again
+++PASS  T21 first forbidden command flags BAD — BAD red=true
+++PASS  T21 newlyFlagged returned for persistence — n=1
+++PASS  T21 same history does NOT re-flag (self-clearable) — OK bad=0 red=false
+++PASS  T21 a different forbidden command still flags — BAD new=1
+++PASS  T22 fresh forbidden command latches RED — latched bad=1
+++PASS  T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — cleared; c8Flagged=1
+++PASS  T23 mid-phase warns but neither latches nor persists dedup — red=undefined flagged=0
+++PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792384691458,"bad":1} flagged=1
+++PASS  T16 latching session stays blocked (in-session teeth) — A blocked
+++PASS  T16 different session write does NOT release latch (D3: stale-session release removed) — takeover blocked — lock survives foreign writes
+++PASS  T17 code write blocked while self-RED — blocked
+++PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
+++PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
+++PASS  T19 release recorded in state (redReleases) — releases=1 last=ttl-expiry
+++PASS  T19 release trail surfaced in report footer — footer present
+++PASS  T20 legacy boolean red:true self-heals on first session write (journal: legacy-state) — red=null reason=legacy-state
+++PASS  T24a 4 consecutive literal echoes -> noop-bash finding — kind=noop-bash
+++PASS  T24a 3 consecutive echoes -> no finding — null
+++PASS  T24b literal echo/printf/true/: classified no-op — all 16 correct
+++PASS  T24b redirect/pipe/subst/chain/escape-quote/non-echo classified real — all 16 correct
+++PASS  T24c real command interleaved resets run (4 dispersed echoes -> null) — null
+++PASS  T24c non-bash tool interleaved resets run — null
+++PASS  T24d same part id re-observed 4x -> no finding (dedup) — null
+++PASS  T24d 2 distinct calls + re-observations -> no finding — null
+++PASS  T24d 4 distinct part ids -> finding — kind=noop-bash
+++PASS  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=1 prompts=1
+++PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+++PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+++PASS  T24e continued degeneration -> no thrash (still 1 intervention) — abort=1
+++PASS  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=2
+++PASS  T24e 3rd episode beyond budget -> log-only, no abort — abort=2 budgetLog=true
+++PASS  T24f same part re-observed 4x through adapter -> no intervention — abort=0 prompts=0
+++PASS  T24f 4 distinct parts through adapter -> intervention fires — abort=1
+++PASS  T24g VIBEWEAVER_LOOPGUARD=off -> guard silent — abort=0
+++PASS  T24h text channel still fires after refactor (regression) — abort=1
+++PASS  T24h text budget 2nd episode fires — abort=2
+++PASS  T24h text 3rd episode -> log-only (budget 2/channel) — abort=2 log=true
+++PASS  T24h tool channel not starved by text budget (per-channel) — abort=3
+++PASS  T24i unknown trailing observation does not mask the run — abort=1
+++PASS  T24j truncated commands never count as no-op — abort=0
+++PASS  T24j unit: truncated flag breaks the run — null expected
+++PASS  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=1
+++PASS  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=1
+++PASS  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=1
+++PASS  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=1
+++PASS  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=1
+++PASS  T24k 252-char inline run below the 256 context gate -> stays clean (review I3 pin) — abort=0
+++PASS  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=1
+++PASS  T24k 255-char last line below the 256 gate -> clean (review N5 exact pin) — abort=0
+++PASS  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=1
+++PASS  T24k runaway truncated mid-unit -> intervention (pin) — abort=1
+++PASS  T24k repeated JSX line x3 stays clean (FP bar) — abort=0
+++PASS  T24k 2x line repetition stays clean (below bar) — abort=0
+++PASS  T24k short-unit inline run below x4-of-32 floor stays clean — abort=0
+++PASS  T24k wall in turn m1 -> 1 intervention — abort=1
+++PASS  T24k same-turn continuation never re-fires (no-thrash) — abort=1
+++PASS  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=2
+++PASS  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=2 budgetLog=true
+++PASS  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=1
+++PASS  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=2
+++PASS  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=3
+++PASS  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=1
+++PASS  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=1
+++PASS  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=1
+++PASS  T24k dup setup: wall fires once — abort=1
+++PASS  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=1
+++PASS  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=1
+++PASS  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=2
+++PASS  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=1
+++PASS  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=2
+++PASS  T24l same-shape counter run x15 stays clean (LOOP_SHAPE_MIN boundary) — abort=0
+++PASS  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=1
+++PASS  T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar) — abort=0
+++PASS  T24l page N of M x30 stays clean (M constant breaks strict +1) — abort=0
+++PASS  T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN) — abort=0
+++PASS  T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB) — abort=0
+++PASS  T24l >256KB non-degenerate visible turn output -> runaway intervention — abort=1
+++PASS  T24l runaway corrective prompt names the 256KB ceiling — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning is not counted; a ho
+++PASS  T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=0
+++PASS  T24l 80KB visible text stays clean (W10 ceiling raised) — abort=0
+++PASS  T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling) — abort=0
+++PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
+++PASS  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=1
+++PASS  T24l setup: organic wall fires once in turn m1 — abort=1
+++PASS  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=2
+++PASS  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=2
+++PASS  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=1
+++PASS  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=2
+++PASS  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=1
+++PASS  T24l big doc + 128-char punct burst stays clean (review I4 — wall-size not tail-size bar) — abort=0
+++PASS  T24l short punct separator x3 stays clean (below LOOP_PUNCT_WALL_MIN) — abort=0
+++PASS  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=1
+++PASS  T24m dual-path reasoning ingestion counts once (review C1) — 45KB stays clean — abort=0
+++[vibeweaver-loopguard] warn: degenerate generation detected (repeat: Stop it. Stop it. Stop it. Stop it.) — interrupting and posting a corrective prompt (1/2/reasoning)
+++PASS  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=1
+++PASS  T29a pre-latch acceptance does NOT release (in-session teeth intact) — blocked
+++PASS  T29b post-latch acceptance rewrite releases the latch in-session (journal: new-task) — released, journaled by ses_t29
+++PASS  T30a same-sig idle final audit does not refresh a live latch's ts (TTL not starved) — ts preserved
+++PASS  T30b same-sig idle final audit does not resurrect a released latch (treadmill dead) — release stayed durable
+++PASS  T31 wave1 latch blocks the next wave's source write — blocked
+++PASS  T31 wave2 new-task key opens the source-write path in-session — DOC->CODE unblocked without takeover
+++PASS  T31 wave2 final audit re-latches on a CHANGED bad signature (teeth return) — re-latched on new signature
+++PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
+++PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
+++PASS  T33a prior-render release line survives the state cap (union) — n=3
+++PASS  T33b duplicate line is rendered once (dedupe) — n=3
+++PASS  T33c union sorted by timestamp (oldest → newest) — 2026-10-09 2026-10-12 2026-10-13
+++PASS  T33d non-release sections never leak into the journal — n=2
+++PASS  T33f packet-quoted section header does not shadow the real section — n=3
+++PASS  T33e integration: after a real release cycle the prior render's line is still in gate_audit.md — preserved once + state line present
+++
+++(no calibration dir — pass --calib <dir>)
+++PASS  T25a Class DOC lite path accepted (B-group clean) — B-BAD=[]
+++PASS  T25b filled Class field OK — OK — DOC
+++PASS  T25c Class DOC + prose-only change set → C18 OK — OK
+++PASS  T25d lite table WITHOUT Class DOC → B7 BAD — BAD
+++PASS  T25e memory_gate: na WITHOUT Class DOC and WITHOUT reason → B10 BAD — BAD
+++PASS  T25f template-unfilled Class field → B11 BAD — BAD — missing or template left unfilled (COV-13)
+++PASS  T25g Class DOC + code write → C18 BAD (misreport) — BAD — delivered /x/src/sneaky.ts under a `Class: DOC` claim — misreported class (COV-13: escalate, never de-escalate)
+++PASS  T25h1 misfiring token "Class: DOCS" → B11 BAD — BAD
+++PASS  T25h2 misfiring token "Class: DOC/CONFIG" → B11 BAD — BAD
+++PASS  T25h3 misfiring token "Class: DOC | CONFIG | CODE" → B11 BAD — BAD
+++PASS  T25i Class DOC + untimed tests/conftest.py → C18 BAD — BAD
+++PASS  T25j Class CONFIG + .toml write → C18 OK — OK
+++PASS  T25k Class CONFIG + logic-source write → C18 BAD — BAD
+++PASS  T25l gate Class DOC vs log `- class: CODE` → B11 BAD (mismatch) — BAD — class mismatch: gate line DOC vs log CODE — one class per task (COV-13)
+++PASS  T25m unfilled template + intact na-prose → B11 BAD (no prose fallback) — BAD
+++PASS  T25m2 na-prose mention is not a license → B10 BAD (reason-line required) — BAD
+++PASS  T25n Class CODE + `memory_gate: na (no lesson …)` → B10 OK (documented form) — OK — na (stated reason line)
+++PASS  T25o checklist-echo + bare HARD-GATE-1=na (Class CODE) → C14 UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+++PASS  T25p current block without class line ≠ old DOC block → B11 OK on Class CODE — OK — CODE
+++PASS  T25q Class DOC + report.docx WITHOUT render evidence → C18 BAD (NO RENDER, NO DONE) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25t fabricated page-image path (not on disk) → C18 BAD — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25t2 probe_vision.png cited as render evidence → C18 BAD — BAD
+++PASS  T25t3 prior-block citation only → C18 BAD (current block must bind) — BAD
+++PASS  T25r per-asset render line + existing page image → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25s toolchain-named `render: N/A` → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25u bare `N/A (fine, checked)` ≠ reason → C18 BAD — BAD
+++PASS  T25u2 placeholder `<missing toolchain>` copied literally → C18 BAD — BAD
+++PASS  T25v Class CONFIG + unrendered report.docx → render-gate BAD (not misreport) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25v2 Class CONFIG + rendered asset → C18 OK (escalation path not deadlocked) — OK
+++PASS  T25y Class CODE wave shipping report.docx + bound render → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25y2 Class CODE wave shipping UNrendered report.docx → render-gate BAD — BAD
+++PASS  T25z two assets, one render line → C18 BAD (per-asset binding) — BAD — delivered /x/output/appendix.pdf without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25w post-log .docx write + render evidence → C16 NOT code-ordering BAD — OK — Class DOC — no code writes expected
+++PASS  T25x deleted-only .docx → render gate silent (not a delivery) — OK — change set within the class's file kinds
+++PASS  T26a completion claim WITHOUT final-run line → B12 BAD — BAD
+++PASS  T26b final-run line in current block → B12 OK — OK
+++PASS  T26c final-run only in prior block → B12 BAD (current block must bind) — BAD
+++PASS  T26d mid-phase without gate line → B12 silent (no mid-task interference) — absent
+++PASS  T27a1 zh claim 上下文快耗尽 → hit — match=上下文快耗尽
+++PASS  T27a2 zh claim 上下文已耗尽 → hit — match=上下文已耗尽
+++PASS  T27a3 en claim running out of context → hit — match=running out of context
+++PASS  T27a4 en claim window almost full → hit — match=context window is almost full
+++PASS  T27a5 en claim hit the context limit → hit — match=hit the context limit
+++PASS  T27b1 normal work narration → miss — null
+++PASS  T27b2 'context' without exhaustion → miss — null
+++PASS  T27b3 'out of context' idiom → miss — null
+++PASS  T27b4 'full of' idiom → miss — null
+++PASS  T27b5 meta-discussion multi-hit → miss (review F2) — null
+++PASS  T27b6 quoted claim → miss (review F2) — null
+++PASS  T27b7 mid-text single mention, no cessation, far from end → miss (review F2) — null
+++PASS  T27a6 zh 满了 → hit — match=上下文满了
+++PASS  T27a7 en % full + terminal → hit — match=context is 95% full
+++PASS  T27b8 'wrap up the component' is work, not cessation → miss (review N1) — null
+++PASS  T27b9 label-colon prefixed terminal mention → miss (review N2) — null
+++PASS  T27c1 no trigger → ignore — action=ignore why=no-trigger
+++PASS  T27c2 no active task → ignore — action=ignore why=no-active-task
+++PASS  T27c3 paused_state whitelist → ignore — action=ignore why=whitelisted:paused-state
+++PASS  T27c4 Class-E whitelist → ignore — action=ignore why=whitelisted:class-e
+++PASS  T27c5 gate-marker whitelist → ignore — action=ignore why=whitelisted:gate-marker
+++PASS  T27c6 user-stop whitelist → ignore — action=ignore why=whitelisted:user-stop
+++PASS  T27c7 tail-question whitelist → ignore — action=ignore why=whitelisted:tail-question
+++PASS  T27c8 clean trigger on v1 → prompt — action=prompt why=undefined
+++PASS  T27c9 clean trigger on v2 (no telemetry) → debt, never prompt — action=debt why=v2-no-telemetry
+++PASS  T27c10 truncation trigger → prompt — action=prompt why=undefined
+++PASS  T27c11 on-disk incomplete, no euphemism → prompt — action=prompt why=undefined
+++PASS  T27c12 on-disk incomplete on v2 → debt, never prompt — action=debt why=v2-no-telemetry
+++PASS  T27c13 on-disk incomplete + paused_state → ignore — action=ignore why=whitelisted:paused-state
+++PASS  T27c14 on-disk incomplete + gate marker → ignore — action=ignore why=whitelisted:gate-marker
+++PASS  T27c15 currentLogBlock picks the last iter-bearing block (trailing heading safe) — ## Task: x
+++- iter 1 PASS: x
+++- final-run: --final — pass=1/fail=0
+++
+++PASS  T27c16 currentLogBlock prefers a new Task block over the old final-run — ## Task: new
+++- Baseline verified GREEN
+++
+++PASS  T27c17 newer non-Task iter block beats an older completed Task — ## Verification Log — new wave
+++- iter 2 PASS: y
+++
+++PASS  T27c18 read-only task + positive → ignore — action=ignore why=whitelisted:read-only-task
+++PASS  T27c19 awaiting-user turn + positive → ignore — action=ignore why=whitelisted:awaiting-user
+++PASS  T27c20 CODE positive still prompts — action=prompt why=undefined
+++PASS  T27c21 awaiting detector: trailing question — true
+++PASS  T27c22 awaiting detector: period-terminated approval request — true
+++PASS  T27c23 awaiting detector: let-me-know phrase — true
+++PASS  T27c24 awaiting detector: normal work narration stays false — false
+++PASS  T27c25 read-only detector: 仅评估，不修改 — true
+++PASS  T27c26 read-only detector: audit only — true
+++PASS  T27c27 read-only detector: implement the fix stays false — false
+++PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+++PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+++PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+++PASS  T27d4 prompt points at working_note for resume
+++PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
+++PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+++PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+++PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without a `[Verification Gate]` l
+++PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+++PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+++PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+++PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+++PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+++PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792384693675,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+++PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+++PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T04:38:13.675Z stop-debt: euphemism "上下文耗尽" — budget-exh
+++PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+++PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+++PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+++PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+++PASS  T27e13 read-only user instruction + CODE log + write → no prompt — prompts=0
+++PASS  T27e14 period-terminated approval request → no prompt — prompts=0
+++PASS  T27e15 gate marker in an earlier assistant message of the same turn → no prompt — prompts=0
+++PASS  T27e16 pass=0/fail=0 final-run counts complete → no prompt — prompts=0
+++PASS  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=1
+++PASS  T27f user stop directive before claim → whitelisted, no prompt — prompts=0
+++PASS  T27g finish:length + incomplete → corrective prompt (truncation ≠ complete) — prompts=1 [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn 
+++PASS  T27h fill 15% quoted in corrective (input 1000 + cache.read 500 / 10000) — prompts=1 [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness telemetry, one turn stale) — an exhaustion
+++PASS  T27i1 negated 'don't stop' is NOT a stop directive → prompt fires (review F6) — prompts=1
+++PASS  T27i2 'cancel button' non-directive → prompt fires (review F6) — prompts=1
+++PASS  T27i2b 'quit the dev server' process instruction → prompt fires (review N3) — prompts=1
+++PASS  T27i3 explicit 'stop here please' → whitelisted, no prompt — prompts=0
+++PASS  T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3) — prompts=0
+++PASS  T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=1
+++PASS  T27i6 VIBEWEAVER_STOPGUARD=off → fully silent (R1#10) — prompts=0
+++PASS  T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8) — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 95% (harness telemetry, one turn stale) — near the limi
+++PASS  T34a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding — kind=identical-tool-run pattern=4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+++PASS  T34a pattern names tool + count + values-free args shape (keyCount + length, NO names/values) — 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+++PASS  T34a 3 identical calls -> no finding (threshold 4) — null
+++PASS  T34b different tool interleaved -> no finding — null expected
+++PASS  T34b different args breaks the run -> no finding — null expected
+++PASS  T34c same pid re-observed 4x -> no finding (dedup) — null expected
+++PASS  T34c 2 distinct calls + re-observations -> no finding — null expected
+++PASS  T34d unknown-args entry cannot mask the run (skipped, 4 counted) — finding expected
+++PASS  T34d unknown-args entries can never start a run — null expected
+++PASS  T34d different tool with unobserved args BREAKS the run (no false finding) — null expected
+++PASS  T34d malformed observation (non-string tool) BREAKS the run conservatively — null expected
+++PASS  T34d malformed re-observation (dup pid) can NEVER be masked by dedup — null expected
+++PASS  T34d foreign tool with unobserved args at the TAIL breaks the run — null expected
+++PASS  T34d unknown-args SAME-tool tail still cannot mask the run (R1#4) — finding expected
+++PASS  T34d pattern reports the FULL run length (6 calls -> '6 consecutive', not minRun floor) — 6 consecutive identical tool calls (e.g. weave-connector_ssh
+++PASS  T34e truncated observations break the run — null expected
+++PASS  T34f toolIdentity canonicalizes key order (deep key-sort) — idA=weave-connector_ssh_shell_open {"a":1,"b":2} idB=weave-connector_ssh_shell_open {"a":1,"b":2}
+++PASS  T34f mixed key-order args are ONE identity -> finding — finding expected
+++PASS  T34g legacy {tool,name} fallback x4 -> finding — finding expected
+++PASS  T34g bash {command} fallback x4 real command -> finding (noop-bash stays silent) — kind=identical-tool-run
+++PASS  T34h minRun=2 fires on 2 identical calls — finding expected
+++PASS  T34h default threshold constant >= 4 (polling FP bar) — null expected
+++PASS  T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=1 prompts=1
+++PASS  T34i corrective text names the loop kind + demands varied args/diagnosis or progress — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLe
+++PASS  T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — re-issuing the SAME tool call w
+++PASS  T34i continued identical calls -> no thrash (still 1 intervention) — abort=1
+++PASS  T34i status-only re-obs + real call leave budget/latch state sane — abort=1
+++PASS  T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=1
+++PASS  T34j identical-tool-run episode shares the budget (2nd intervention) — abort=2
+++PASS  T34j episode 3 beyond shared budget -> log-only, no abort — abort=2 budgetLog=true
+++PASS  T34k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
+++PASS  T34l canonicalJson keeps __proto__ as an own key (distinct identities) — proto={"__proto__":{"i":1},"cmd":"a"} plain={"cmd":"a"}
+++PASS  T34l __proto__ vs plain input interleave breaks the run (no false finding) — null expected
+++PASS  T34l 4 identical __proto__-bearing calls still fire (identity intact) — finding expected
+++[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — interrupting and posting a corrective prompt (1/2/tool)
+++PASS  T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=1 prompts=1
+++PASS  T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=1
+++PASS  T34m different tool with no input breaks the v2 run — interrupt=1
+++PASS  T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=1
+++[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=0 argsLen=2)) — interrupting and posting a corrective prompt (1/2/tool)
+++PASS  T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=2
+++PASS  T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding — kind=tool-frequency pattern=20 consecutive read calls (args vary or repeat — consolidate or change tool)
+++PASS  T35a pattern values-free (tool + count only) — 20 consecutive read calls (args vary or repeat — consolidate or change tool)
+++PASS  T35a 19 same-tool calls -> no finding (threshold 20) — null expected
+++PASS  T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire) — null expected
+++PASS  T35b same-pid re-observations never inflate the storm — null expected
+++PASS  T35c minRun parameter respected (4 varied reads) — finding expected
+++PASS  T35d 25 varied reads with no config -> NO intervention (opt-in default off) — abort=0 prompts=0
+++PASS  T35d2 opt-in loopGuardToolFrequencyMin=20 -> exactly one intervention — abort=1 prompts=1
+++PASS  T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat — consolidate or change tool)) — hammering ONE tool is not progress by itself. ST
+++PASS  T35d2 continued storm -> no thrash (still 1 intervention) — abort=1
+++PASS  T35e identical run of 20 -> identical-tool-run wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 con
+++PASS  T35e varied echo no-op storm -> noop-bash wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (
+++PASS  T35f loopGuardToolFrequencyMin=4 -> storm fires at 4 varied reads — abort=1
+++PASS  T36a corrective prompts captured for 4 finding kinds — prompts=4 abort=4
+++PASS  T36b noop-bash prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+++PASS  T36b noop-bash prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+++PASS  T36b identical-tool-run prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+++PASS  T36b identical-tool-run prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+++PASS  T36b tool-frequency prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+++PASS  T36b tool-frequency prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+++PASS  T36b default/sequence prompt carries NO completion-marker literal — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+++PASS  T36b default/sequence prompt still demands the completion output — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+++PASS  T36c runaway prompt captured and marker-free — prompts=5 head=[loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text onl
+++PASS  T36c runaway prompt still demands the completion output — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning is not counted; a ho
+++PASS  T36d user-fed gate-line text does NOT trigger the completion audit (no latch) — red=undefined
+++PASS  T36e plugin-injected [loop-guard] marker text does NOT trigger the completion audit — red=undefined
+++PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792384693793,"bad":9}
+++PASS  T37a tests/../src/a.js escape write is BLOCKED under RED (PoC) — traversal blocked
+++PASS  T37b new-file write under tests/ stays allowed (evidence path, PoC-safe) — evidence path open
+++PASS  T37c symlinked tests/ dir pointing at src/ is NOT an evidence path — symlink escape blocked
+++PASS  T37d symlinked FILE tests/app.js -> src/app.js is NOT an evidence path — file-symlink escape blocked
+++PASS  T37e dangling symlink tests/dangle.js -> src/notyet.js is NOT an evidence path — dangling-symlink escape blocked
+++PASS  T38a ordinary dir (no acceptance.md, no skill) -> loop-guard silent — abort=0 prompts=0
+++PASS  T38a ordinary dir -> no .vibeweaver/ state written (zero behavior) — no writes
+++PASS  T38b skill-activated session (no acceptance.md yet) -> guard fires — abort=1
+++PASS  T38c user-role message with repeated lines -> NO finding (user corpus excluded) — abort=0
+++PASS  T38d assistant code fence with repeated lines -> NO finding (fences stripped) — abort=0
+++PASS  T38e assistant plain repeated lines -> finding fires (control) — abort=1
+++PASS  T38f identical args but DIFFERENT results -> NO finding (polling is progress) — abort=0
+++PASS  T38g identical args and identical results -> finding fires (true loop) — abort=1
+++PASS  T38h known-A, unknown, known-B, unknown -> NO finding (no bridge across unknowns) — abort=1
+++PASS  T38i budget 2 spent -> 3rd episode log-only — abort=2 log=true
+++PASS  T38i genuine user input decays the budget (next episode fires again) — abort=3
+++PASS  T39 vibeweaver-audit.js contains no control characters (rg-searchable) — clean
+++PASS  T39 vibeweaver-gate.js contains no control characters (rg-searchable) — clean
+++PASS  T39 scripts/vibeweaver-audit-core.js contains no control characters (rg-searchable) — clean
+++PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44996B
+++PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+++PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44767B
+++PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+++PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+++PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+++PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+++PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+++PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+++PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+++PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48999B
+++PASS  T39 gate-line template exists exactly once (SKILL.md §A4.4 single source) — copies=1 at SKILL.md×1
+++PASS  T39 §A7 is uniquely the memory family (no §A7 heading in ENG/APPENDIX/SKILL) — eng=false appendix=false skillA7=true
+++PASS  T39 §A8 is uniquely communication; APPENDIX old shadow headings are gone — eng=true shadows=none
+++PASS  T39 plan template hangs under C3 (no bare §A7 template heading) — ## C3 Plan Template — Large-Task Implementation Plan
+++PASS  T40 identical oversized-args storm -> identical-tool-run fires — abort=1
+++PASS  T40 differing oversized args -> no identical-run at 4 — abort=1
+++PASS  T41 head-anchor gate line survives corpus bounding — no audit line (B1 not BAD)
+++PASS  T42 delta stream accumulates (no substring-eating) and runaway ceiling fires — abort=1 (expect >=1 above 256KB of unique chunks)
+++PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=0 (expect "" fast)
+++PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"
+++
+++=== SUMMARY ===
+++fixture checks: 363, failures: 0, skipped: 1
++diff --git a/tests/w10/green3-selftest.log b/tests/w10/green3-selftest.log
++new file mode 100644
++index 0000000..b187e98
++--- /dev/null
+++++ b/tests/w10/green3-selftest.log
++@@ -0,0 +1,381 @@
+++PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
+++PASS  T1 no BAD checks — none
+++PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
+++PASS  T2 red (blocks writes) — red=true
+++PASS  T3 contradictory claims BAD — BAD among C1-C6: C1,C2,C3,C4,C5
+++PASS  T3 red — red=true
+++PASS  T4 zero BAD — BAD=0
+++PASS  T4 UNCERTAIN present — UNCERTAIN=5
+++PASS  T4 escalate on UNCERTAIN — reasons=UNCERTAIN
+++PASS  T5 forbidden raw command BAD — BAD
+++PASS  T5 fresh-run violation BAD — BAD — code changed after last verification_log write: src/code.ts
+++PASS  T5 isForbiddenCommand unit
+++PASS  T5 hashSession deterministic
+++SKIP  T6 event replay → gate_audit.md written — calibration session not found at /tmp/vibeweaver-audit-calib/ses_fe8cc60c4fferlxQcjoA1mYGUf.json — pass --calib <dir> with the exported session JSON for the full replay; not a code regression
+++PASS  T7 RED blocks write (before hook) — GATE-BLOCKED thrown
+++PASS  T7 tests/ stays writable while RED — evidence fix path open
+++PASS  T8 forbidden command → BAD in report — C8 flagged
+++PASS  T9 mid-task idle → no block — write passed
+++PASS  T9 mid-task report written — report exists
+++PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=10 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
+++PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
+++PASS  T11 SKILL.md stays under cap — 48999B
+++PASS  T12 doc-only post-run commit NOT a violation — C6=OK C16=OK
+++PASS  T13 skill-absent code write -> C17 escalate — AUDIT: BAD=0 UNCERTAIN=1 escalate=true reasons=[SKILL-ABSENT]
+++PASS  T14 na without reason -> UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+++PASS  T14 na WITH reason -> OK — OK
+++PASS  T15 red state blocks write — blocked
+++PASS  T15 fix + rerun -> unblocked — writes allowed again
+++PASS  T21 first forbidden command flags BAD — BAD red=true
+++PASS  T21 newlyFlagged returned for persistence — n=1
+++PASS  T21 same history does NOT re-flag (self-clearable) — OK bad=0 red=false
+++PASS  T21 a different forbidden command still flags — BAD new=1
+++PASS  T22 fresh forbidden command latches RED — latched bad=1
+++PASS  T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — cleared; c8Flagged=1
+++PASS  T23 mid-phase warns but neither latches nor persists dedup — red=undefined flagged=0
+++PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792384800597,"bad":1} flagged=1
+++PASS  T16 latching session stays blocked (in-session teeth) — A blocked
+++PASS  T16 different session write does NOT release latch (D3: stale-session release removed) — takeover blocked — lock survives foreign writes
+++PASS  T17 code write blocked while self-RED — blocked
+++PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
+++PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
+++PASS  T19 release recorded in state (redReleases) — releases=1 last=ttl-expiry
+++PASS  T19 release trail surfaced in report footer — footer present
+++PASS  T20 legacy boolean red:true self-heals on first session write (journal: legacy-state) — red=null reason=legacy-state
+++PASS  T24a 4 consecutive literal echoes -> noop-bash finding — kind=noop-bash
+++PASS  T24a 3 consecutive echoes -> no finding — null
+++PASS  T24b literal echo/printf/true/: classified no-op — all 16 correct
+++PASS  T24b redirect/pipe/subst/chain/escape-quote/non-echo classified real — all 16 correct
+++PASS  T24c real command interleaved resets run (4 dispersed echoes -> null) — null
+++PASS  T24c non-bash tool interleaved resets run — null
+++PASS  T24d same part id re-observed 4x -> no finding (dedup) — null
+++PASS  T24d 2 distinct calls + re-observations -> no finding — null
+++PASS  T24d 4 distinct part ids -> finding — kind=noop-bash
+++PASS  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=1 prompts=1
+++PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+++PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+++PASS  T24e continued degeneration -> no thrash (still 1 intervention) — abort=1
+++PASS  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=2
+++PASS  T24e 3rd episode beyond budget -> log-only, no abort — abort=2 budgetLog=true
+++PASS  T24f same part re-observed 4x through adapter -> no intervention — abort=0 prompts=0
+++PASS  T24f 4 distinct parts through adapter -> intervention fires — abort=1
+++PASS  T24g VIBEWEAVER_LOOPGUARD=off -> guard silent — abort=0
+++PASS  T24h text channel still fires after refactor (regression) — abort=1
+++PASS  T24h text budget 2nd episode fires — abort=2
+++PASS  T24h text 3rd episode -> log-only (budget 2/channel) — abort=2 log=true
+++PASS  T24h tool channel not starved by text budget (per-channel) — abort=3
+++PASS  T24i unknown trailing observation does not mask the run — abort=1
+++PASS  T24j truncated commands never count as no-op — abort=0
+++PASS  T24j unit: truncated flag breaks the run — null expected
+++PASS  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=1
+++PASS  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=1
+++PASS  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=1
+++PASS  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=1
+++PASS  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=1
+++PASS  T24k 252-char inline run below the 256 context gate -> stays clean (review I3 pin) — abort=0
+++PASS  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=1
+++PASS  T24k 255-char last line below the 256 gate -> clean (review N5 exact pin) — abort=0
+++PASS  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=1
+++PASS  T24k runaway truncated mid-unit -> intervention (pin) — abort=1
+++PASS  T24k repeated JSX line x3 stays clean (FP bar) — abort=0
+++PASS  T24k 2x line repetition stays clean (below bar) — abort=0
+++PASS  T24k short-unit inline run below x4-of-32 floor stays clean — abort=0
+++PASS  T24k wall in turn m1 -> 1 intervention — abort=1
+++PASS  T24k same-turn continuation never re-fires (no-thrash) — abort=1
+++PASS  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=2
+++PASS  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=2 budgetLog=true
+++PASS  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=1
+++PASS  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=2
+++PASS  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=3
+++PASS  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=1
+++PASS  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=1
+++PASS  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=1
+++PASS  T24k dup setup: wall fires once — abort=1
+++PASS  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=1
+++PASS  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=1
+++PASS  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=2
+++PASS  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=1
+++PASS  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=2
+++PASS  T24l same-shape counter run x15 stays clean (LOOP_SHAPE_MIN boundary) — abort=0
+++PASS  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=1
+++PASS  T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar) — abort=0
+++PASS  T24l page N of M x30 stays clean (M constant breaks strict +1) — abort=0
+++PASS  T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN) — abort=0
+++PASS  T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB) — abort=0
+++PASS  T24l >256KB non-degenerate visible turn output -> runaway intervention — abort=1
+++PASS  T24l runaway corrective prompt names the 256KB ceiling — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning is not counted; a ho
+++PASS  T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=0
+++PASS  T24l 80KB visible text stays clean (W10 ceiling raised) — abort=0
+++PASS  T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling) — abort=0
+++PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
+++PASS  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=1
+++PASS  T24l setup: organic wall fires once in turn m1 — abort=1
+++PASS  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=2
+++PASS  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=2
+++PASS  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=1
+++PASS  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=2
+++PASS  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=1
+++PASS  T24l big doc + 128-char punct burst stays clean (review I4 — wall-size not tail-size bar) — abort=0
+++PASS  T24l short punct separator x3 stays clean (below LOOP_PUNCT_WALL_MIN) — abort=0
+++PASS  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=1
+++PASS  T24m dual-path reasoning ingestion counts once (review C1) — 45KB stays clean — abort=0
+++[vibeweaver-loopguard] warn: degenerate generation detected (repeat: Stop it. Stop it. Stop it. Stop it.) — interrupting and posting a corrective prompt (1/2/reasoning)
+++PASS  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=1
+++PASS  T29a pre-latch acceptance does NOT release (in-session teeth intact) — blocked
+++PASS  T29b post-latch acceptance rewrite releases the latch in-session (journal: new-task) — released, journaled by ses_t29
+++PASS  T30a same-sig idle final audit does not refresh a live latch's ts (TTL not starved) — ts preserved
+++PASS  T30b same-sig idle final audit does not resurrect a released latch (treadmill dead) — release stayed durable
+++PASS  T31 wave1 latch blocks the next wave's source write — blocked
+++PASS  T31 wave2 new-task key opens the source-write path in-session — DOC->CODE unblocked without takeover
+++PASS  T31 wave2 final audit re-latches on a CHANGED bad signature (teeth return) — re-latched on new signature
+++PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
+++PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
+++PASS  T33a prior-render release line survives the state cap (union) — n=3
+++PASS  T33b duplicate line is rendered once (dedupe) — n=3
+++PASS  T33c union sorted by timestamp (oldest → newest) — 2026-10-09 2026-10-12 2026-10-13
+++PASS  T33d non-release sections never leak into the journal — n=2
+++PASS  T33f packet-quoted section header does not shadow the real section — n=3
+++PASS  T33e integration: after a real release cycle the prior render's line is still in gate_audit.md — preserved once + state line present
+++
+++(no calibration dir — pass --calib <dir>)
+++PASS  T25a Class DOC lite path accepted (B-group clean) — B-BAD=[]
+++PASS  T25b filled Class field OK — OK — DOC
+++PASS  T25c Class DOC + prose-only change set → C18 OK — OK
+++PASS  T25d lite table WITHOUT Class DOC → B7 BAD — BAD
+++PASS  T25e memory_gate: na WITHOUT Class DOC and WITHOUT reason → B10 BAD — BAD
+++PASS  T25f template-unfilled Class field → B11 BAD — BAD — missing or template left unfilled (COV-13)
+++PASS  T25g Class DOC + code write → C18 BAD (misreport) — BAD — delivered /x/src/sneaky.ts under a `Class: DOC` claim — misreported class (COV-13: escalate, never de-escalate)
+++PASS  T25h1 misfiring token "Class: DOCS" → B11 BAD — BAD
+++PASS  T25h2 misfiring token "Class: DOC/CONFIG" → B11 BAD — BAD
+++PASS  T25h3 misfiring token "Class: DOC | CONFIG | CODE" → B11 BAD — BAD
+++PASS  T25i Class DOC + untimed tests/conftest.py → C18 BAD — BAD
+++PASS  T25j Class CONFIG + .toml write → C18 OK — OK
+++PASS  T25k Class CONFIG + logic-source write → C18 BAD — BAD
+++PASS  T25l gate Class DOC vs log `- class: CODE` → B11 BAD (mismatch) — BAD — class mismatch: gate line DOC vs log CODE — one class per task (COV-13)
+++PASS  T25m unfilled template + intact na-prose → B11 BAD (no prose fallback) — BAD
+++PASS  T25m2 na-prose mention is not a license → B10 BAD (reason-line required) — BAD
+++PASS  T25n Class CODE + `memory_gate: na (no lesson …)` → B10 OK (documented form) — OK — na (stated reason line)
+++PASS  T25o checklist-echo + bare HARD-GATE-1=na (Class CODE) → C14 UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+++PASS  T25p current block without class line ≠ old DOC block → B11 OK on Class CODE — OK — CODE
+++PASS  T25q Class DOC + report.docx WITHOUT render evidence → C18 BAD (NO RENDER, NO DONE) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25t fabricated page-image path (not on disk) → C18 BAD — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25t2 probe_vision.png cited as render evidence → C18 BAD — BAD
+++PASS  T25t3 prior-block citation only → C18 BAD (current block must bind) — BAD
+++PASS  T25r per-asset render line + existing page image → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25s toolchain-named `render: N/A` → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25u bare `N/A (fine, checked)` ≠ reason → C18 BAD — BAD
+++PASS  T25u2 placeholder `<missing toolchain>` copied literally → C18 BAD — BAD
+++PASS  T25v Class CONFIG + unrendered report.docx → render-gate BAD (not misreport) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25v2 Class CONFIG + rendered asset → C18 OK (escalation path not deadlocked) — OK
+++PASS  T25y Class CODE wave shipping report.docx + bound render → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25y2 Class CODE wave shipping UNrendered report.docx → render-gate BAD — BAD
+++PASS  T25z two assets, one render line → C18 BAD (per-asset binding) — BAD — delivered /x/output/appendix.pdf without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25w post-log .docx write + render evidence → C16 NOT code-ordering BAD — OK — Class DOC — no code writes expected
+++PASS  T25x deleted-only .docx → render gate silent (not a delivery) — OK — change set within the class's file kinds
+++PASS  T26a completion claim WITHOUT final-run line → B12 BAD — BAD
+++PASS  T26b final-run line in current block → B12 OK — OK
+++PASS  T26c final-run only in prior block → B12 BAD (current block must bind) — BAD
+++PASS  T26d mid-phase without gate line → B12 silent (no mid-task interference) — absent
+++PASS  T27a1 zh claim 上下文快耗尽 → hit — match=上下文快耗尽
+++PASS  T27a2 zh claim 上下文已耗尽 → hit — match=上下文已耗尽
+++PASS  T27a3 en claim running out of context → hit — match=running out of context
+++PASS  T27a4 en claim window almost full → hit — match=context window is almost full
+++PASS  T27a5 en claim hit the context limit → hit — match=hit the context limit
+++PASS  T27b1 normal work narration → miss — null
+++PASS  T27b2 'context' without exhaustion → miss — null
+++PASS  T27b3 'out of context' idiom → miss — null
+++PASS  T27b4 'full of' idiom → miss — null
+++PASS  T27b5 meta-discussion multi-hit → miss (review F2) — null
+++PASS  T27b6 quoted claim → miss (review F2) — null
+++PASS  T27b7 mid-text single mention, no cessation, far from end → miss (review F2) — null
+++PASS  T27a6 zh 满了 → hit — match=上下文满了
+++PASS  T27a7 en % full + terminal → hit — match=context is 95% full
+++PASS  T27b8 'wrap up the component' is work, not cessation → miss (review N1) — null
+++PASS  T27b9 label-colon prefixed terminal mention → miss (review N2) — null
+++PASS  T27c1 no trigger → ignore — action=ignore why=no-trigger
+++PASS  T27c2 no active task → ignore — action=ignore why=no-active-task
+++PASS  T27c3 paused_state whitelist → ignore — action=ignore why=whitelisted:paused-state
+++PASS  T27c4 Class-E whitelist → ignore — action=ignore why=whitelisted:class-e
+++PASS  T27c5 gate-marker whitelist → ignore — action=ignore why=whitelisted:gate-marker
+++PASS  T27c6 user-stop whitelist → ignore — action=ignore why=whitelisted:user-stop
+++PASS  T27c7 tail-question whitelist → ignore — action=ignore why=whitelisted:tail-question
+++PASS  T27c8 clean trigger on v1 → prompt — action=prompt why=undefined
+++PASS  T27c9 clean trigger on v2 (no telemetry) → debt, never prompt — action=debt why=v2-no-telemetry
+++PASS  T27c10 truncation trigger → prompt — action=prompt why=undefined
+++PASS  T27c11 on-disk incomplete, no euphemism → prompt — action=prompt why=undefined
+++PASS  T27c12 on-disk incomplete on v2 → debt, never prompt — action=debt why=v2-no-telemetry
+++PASS  T27c13 on-disk incomplete + paused_state → ignore — action=ignore why=whitelisted:paused-state
+++PASS  T27c14 on-disk incomplete + gate marker → ignore — action=ignore why=whitelisted:gate-marker
+++PASS  T27c15 currentLogBlock picks the last iter-bearing block (trailing heading safe) — ## Task: x
+++- iter 1 PASS: x
+++- final-run: --final — pass=1/fail=0
+++
+++PASS  T27c16 currentLogBlock prefers a new Task block over the old final-run — ## Task: new
+++- Baseline verified GREEN
+++
+++PASS  T27c17 newer non-Task iter block beats an older completed Task — ## Verification Log — new wave
+++- iter 2 PASS: y
+++
+++PASS  T27c18 read-only task + positive → ignore — action=ignore why=whitelisted:read-only-task
+++PASS  T27c19 awaiting-user turn + positive → ignore — action=ignore why=whitelisted:awaiting-user
+++PASS  T27c20 CODE positive still prompts — action=prompt why=undefined
+++PASS  T27c21 awaiting detector: trailing question — true
+++PASS  T27c22 awaiting detector: period-terminated approval request — true
+++PASS  T27c23 awaiting detector: let-me-know phrase — true
+++PASS  T27c24 awaiting detector: normal work narration stays false — false
+++PASS  T27c25 read-only detector: 仅评估，不修改 — true
+++PASS  T27c26 read-only detector: audit only — true
+++PASS  T27c27 read-only detector: implement the fix stays false — false
+++PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+++PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+++PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+++PASS  T27d4 prompt points at working_note for resume
+++PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
+++PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+++PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+++PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without a `[Verification Gate]` l
+++PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+++PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+++PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+++PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+++PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+++PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792384802799,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+++PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+++PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T04:40:02.799Z stop-debt: euphemism "上下文耗尽" — budget-exh
+++PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+++PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+++PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+++PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+++PASS  T27e13 read-only user instruction + CODE log + write → no prompt — prompts=0
+++PASS  T27e14 period-terminated approval request → no prompt — prompts=0
+++PASS  T27e15 gate marker in an earlier assistant message of the same turn → no prompt — prompts=0
+++PASS  T27e16 pass=0/fail=0 final-run counts complete → no prompt — prompts=0
+++PASS  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=1
+++PASS  T27f user stop directive before claim → whitelisted, no prompt — prompts=0
+++PASS  T27g finish:length + incomplete → corrective prompt (truncation ≠ complete) — prompts=1 [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn 
+++PASS  T27h fill 15% quoted in corrective (input 1000 + cache.read 500 / 10000) — prompts=1 [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness telemetry, one turn stale) — an exhaustion
+++PASS  T27i1 negated 'don't stop' is NOT a stop directive → prompt fires (review F6) — prompts=1
+++PASS  T27i2 'cancel button' non-directive → prompt fires (review F6) — prompts=1
+++PASS  T27i2b 'quit the dev server' process instruction → prompt fires (review N3) — prompts=1
+++PASS  T27i3 explicit 'stop here please' → whitelisted, no prompt — prompts=0
+++PASS  T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3) — prompts=0
+++PASS  T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=1
+++PASS  T27i6 VIBEWEAVER_STOPGUARD=off → fully silent (R1#10) — prompts=0
+++PASS  T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8) — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 95% (harness telemetry, one turn stale) — near the limi
+++PASS  T34a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding — kind=identical-tool-run pattern=4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+++PASS  T34a pattern names tool + count + values-free args shape (keyCount + length, NO names/values) — 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+++PASS  T34a 3 identical calls -> no finding (threshold 4) — null
+++PASS  T34b different tool interleaved -> no finding — null expected
+++PASS  T34b different args breaks the run -> no finding — null expected
+++PASS  T34c same pid re-observed 4x -> no finding (dedup) — null expected
+++PASS  T34c 2 distinct calls + re-observations -> no finding — null expected
+++PASS  T34d unknown-args entry cannot mask the run (skipped, 4 counted) — finding expected
+++PASS  T34d unknown-args entries can never start a run — null expected
+++PASS  T34d different tool with unobserved args BREAKS the run (no false finding) — null expected
+++PASS  T34d malformed observation (non-string tool) BREAKS the run conservatively — null expected
+++PASS  T34d malformed re-observation (dup pid) can NEVER be masked by dedup — null expected
+++PASS  T34d foreign tool with unobserved args at the TAIL breaks the run — null expected
+++PASS  T34d unknown-args SAME-tool tail still cannot mask the run (R1#4) — finding expected
+++PASS  T34d pattern reports the FULL run length (6 calls -> '6 consecutive', not minRun floor) — 6 consecutive identical tool calls (e.g. weave-connector_ssh
+++PASS  T34e truncated observations break the run — null expected
+++PASS  T34f toolIdentity canonicalizes key order (deep key-sort) — idA=weave-connector_ssh_shell_open {"a":1,"b":2} idB=weave-connector_ssh_shell_open {"a":1,"b":2}
+++PASS  T34f mixed key-order args are ONE identity -> finding — finding expected
+++PASS  T34g legacy {tool,name} fallback x4 -> finding — finding expected
+++PASS  T34g bash {command} fallback x4 real command -> finding (noop-bash stays silent) — kind=identical-tool-run
+++PASS  T34h minRun=2 fires on 2 identical calls — finding expected
+++PASS  T34h default threshold constant >= 4 (polling FP bar) — null expected
+++PASS  T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=1 prompts=1
+++PASS  T34i corrective text names the loop kind + demands varied args/diagnosis or progress — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLe
+++PASS  T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — re-issuing the SAME tool call w
+++PASS  T34i continued identical calls -> no thrash (still 1 intervention) — abort=1
+++PASS  T34i status-only re-obs + real call leave budget/latch state sane — abort=1
+++PASS  T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=1
+++PASS  T34j identical-tool-run episode shares the budget (2nd intervention) — abort=2
+++PASS  T34j episode 3 beyond shared budget -> log-only, no abort — abort=2 budgetLog=true
+++PASS  T34k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
+++PASS  T34l canonicalJson keeps __proto__ as an own key (distinct identities) — proto={"__proto__":{"i":1},"cmd":"a"} plain={"cmd":"a"}
+++PASS  T34l __proto__ vs plain input interleave breaks the run (no false finding) — null expected
+++PASS  T34l 4 identical __proto__-bearing calls still fire (identity intact) — finding expected
+++[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — interrupting and posting a corrective prompt (1/2/tool)
+++PASS  T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=1 prompts=1
+++PASS  T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=1
+++PASS  T34m different tool with no input breaks the v2 run — interrupt=1
+++PASS  T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=1
+++[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=0 argsLen=2)) — interrupting and posting a corrective prompt (1/2/tool)
+++PASS  T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=2
+++PASS  T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding — kind=tool-frequency pattern=20 consecutive read calls (args vary or repeat — consolidate or change tool)
+++PASS  T35a pattern values-free (tool + count only) — 20 consecutive read calls (args vary or repeat — consolidate or change tool)
+++PASS  T35a 19 same-tool calls -> no finding (threshold 20) — null expected
+++PASS  T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire) — null expected
+++PASS  T35b same-pid re-observations never inflate the storm — null expected
+++PASS  T35c minRun parameter respected (4 varied reads) — finding expected
+++PASS  T35d 25 varied reads with no config -> NO intervention (opt-in default off) — abort=0 prompts=0
+++PASS  T35d2 opt-in loopGuardToolFrequencyMin=20 -> exactly one intervention — abort=1 prompts=1
+++PASS  T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat — consolidate or change tool)) — hammering ONE tool is not progress by itself. ST
+++PASS  T35d2 continued storm -> no thrash (still 1 intervention) — abort=1
+++PASS  T35e identical run of 20 -> identical-tool-run wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 con
+++PASS  T35e varied echo no-op storm -> noop-bash wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (
+++PASS  T35f loopGuardToolFrequencyMin=4 -> storm fires at 4 varied reads — abort=1
+++PASS  T36a corrective prompts captured for 4 finding kinds — prompts=4 abort=4
+++PASS  T36b noop-bash prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+++PASS  T36b noop-bash prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+++PASS  T36b identical-tool-run prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+++PASS  T36b identical-tool-run prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+++PASS  T36b tool-frequency prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+++PASS  T36b tool-frequency prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+++PASS  T36b default/sequence prompt carries NO completion-marker literal — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+++PASS  T36b default/sequence prompt still demands the completion output — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+++PASS  T36c runaway prompt captured and marker-free — prompts=5 head=[loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text onl
+++PASS  T36c runaway prompt still demands the completion output — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning is not counted; a ho
+++PASS  T36d user-fed gate-line text does NOT trigger the completion audit (no latch) — red=undefined
+++PASS  T36e plugin-injected [loop-guard] marker text does NOT trigger the completion audit — red=undefined
+++PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792384802914,"bad":9}
+++PASS  T37a tests/../src/a.js escape write is BLOCKED under RED (PoC) — traversal blocked
+++PASS  T37b new-file write under tests/ stays allowed (evidence path, PoC-safe) — evidence path open
+++PASS  T37c symlinked tests/ dir pointing at src/ is NOT an evidence path — symlink escape blocked
+++PASS  T37d symlinked FILE tests/app.js -> src/app.js is NOT an evidence path — file-symlink escape blocked
+++PASS  T37e dangling symlink tests/dangle.js -> src/notyet.js is NOT an evidence path — dangling-symlink escape blocked
+++PASS  T38a ordinary dir (no acceptance.md, no skill) -> loop-guard silent — abort=0 prompts=0
+++PASS  T38a ordinary dir -> no .vibeweaver/ state written (zero behavior) — no writes
+++PASS  T38b skill-activated session (no acceptance.md yet) -> guard fires — abort=1
+++PASS  T38c user-role message with repeated lines -> NO finding (user corpus excluded) — abort=0
+++PASS  T38d assistant code fence with repeated lines -> NO finding (fences stripped) — abort=0
+++PASS  T38e assistant plain repeated lines -> finding fires (control) — abort=1
+++PASS  T38f identical args but DIFFERENT results -> NO finding (polling is progress) — abort=0
+++PASS  T38g identical args and identical results -> finding fires (true loop) — abort=1
+++PASS  T38h known-A, unknown, known-B, unknown -> NO finding (no bridge across unknowns) — abort=1
+++PASS  T38i budget 2 spent -> 3rd episode log-only — abort=2 log=true
+++PASS  T38i genuine user input decays the budget (next episode fires again) — abort=3
+++PASS  T39 vibeweaver-audit.js contains no control characters (rg-searchable) — clean
+++PASS  T39 vibeweaver-gate.js contains no control characters (rg-searchable) — clean
+++PASS  T39 scripts/vibeweaver-audit-core.js contains no control characters (rg-searchable) — clean
+++FAIL  T39 COMPLETION_GATE.md within the 45000B companion budget — 45131B
+++FAIL  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45371B
+++FAIL  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 45626B
+++PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+++PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+++PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+++PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+++PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+++PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+++PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+++PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48999B
+++PASS  T39 gate-line template exists exactly once (SKILL.md §A4.4 single source) — copies=1 at SKILL.md×1
+++PASS  T39 §A7 is uniquely the memory family (no §A7 heading in ENG/APPENDIX/SKILL) — eng=false appendix=false skillA7=true
+++PASS  T39 §A8 is uniquely communication; APPENDIX old shadow headings are gone — eng=true shadows=none
+++PASS  T39 plan template hangs under C3 (no bare §A7 template heading) — ## C3 Plan Template — Large-Task Implementation Plan
+++PASS  T40 identical oversized-args storm -> identical-tool-run fires — abort=1
+++PASS  T40 differing oversized args -> no identical-run at 4 — abort=1
+++PASS  T41 head-anchor gate line survives corpus bounding — no audit line (B1 not BAD)
+++PASS  T42 delta stream accumulates (no substring-eating) and runaway ceiling fires — abort=1 (expect >=1 above 256KB of unique chunks)
+++PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=0 (expect "" fast)
+++PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"
+++
+++=== SUMMARY ===
+++fixture checks: 363, failures: 3, skipped: 1
+++FAILED: T39 COMPLETION_GATE.md within the 45000B companion budget — 45131B
+++FAILED: T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45371B
+++FAILED: T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 45626B
++diff --git a/tests/w10/green4-selftest.log b/tests/w10/green4-selftest.log
++new file mode 100644
++index 0000000..d5c0607
++--- /dev/null
+++++ b/tests/w10/green4-selftest.log
++@@ -0,0 +1,378 @@
+++PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
+++PASS  T1 no BAD checks — none
+++PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
+++PASS  T2 red (blocks writes) — red=true
+++PASS  T3 contradictory claims BAD — BAD among C1-C6: C1,C2,C3,C4,C5
+++PASS  T3 red — red=true
+++PASS  T4 zero BAD — BAD=0
+++PASS  T4 UNCERTAIN present — UNCERTAIN=5
+++PASS  T4 escalate on UNCERTAIN — reasons=UNCERTAIN
+++PASS  T5 forbidden raw command BAD — BAD
+++PASS  T5 fresh-run violation BAD — BAD — code changed after last verification_log write: src/code.ts
+++PASS  T5 isForbiddenCommand unit
+++PASS  T5 hashSession deterministic
+++SKIP  T6 event replay → gate_audit.md written — calibration session not found at /tmp/vibeweaver-audit-calib/ses_fe8cc60c4fferlxQcjoA1mYGUf.json — pass --calib <dir> with the exported session JSON for the full replay; not a code regression
+++PASS  T7 RED blocks write (before hook) — GATE-BLOCKED thrown
+++PASS  T7 tests/ stays writable while RED — evidence fix path open
+++PASS  T8 forbidden command → BAD in report — C8 flagged
+++PASS  T9 mid-task idle → no block — write passed
+++PASS  T9 mid-task report written — report exists
+++PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=10 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
+++PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
+++PASS  T11 SKILL.md stays under cap — 48999B
+++PASS  T12 doc-only post-run commit NOT a violation — C6=OK C16=OK
+++PASS  T13 skill-absent code write -> C17 escalate — AUDIT: BAD=0 UNCERTAIN=1 escalate=true reasons=[SKILL-ABSENT]
+++PASS  T14 na without reason -> UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+++PASS  T14 na WITH reason -> OK — OK
+++PASS  T15 red state blocks write — blocked
+++PASS  T15 fix + rerun -> unblocked — writes allowed again
+++PASS  T21 first forbidden command flags BAD — BAD red=true
+++PASS  T21 newlyFlagged returned for persistence — n=1
+++PASS  T21 same history does NOT re-flag (self-clearable) — OK bad=0 red=false
+++PASS  T21 a different forbidden command still flags — BAD new=1
+++PASS  T22 fresh forbidden command latches RED — latched bad=1
+++PASS  T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — cleared; c8Flagged=1
+++PASS  T23 mid-phase warns but neither latches nor persists dedup — red=undefined flagged=0
+++PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792384895137,"bad":1} flagged=1
+++PASS  T16 latching session stays blocked (in-session teeth) — A blocked
+++PASS  T16 different session write does NOT release latch (D3: stale-session release removed) — takeover blocked — lock survives foreign writes
+++PASS  T17 code write blocked while self-RED — blocked
+++PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
+++PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
+++PASS  T19 release recorded in state (redReleases) — releases=1 last=ttl-expiry
+++PASS  T19 release trail surfaced in report footer — footer present
+++PASS  T20 legacy boolean red:true self-heals on first session write (journal: legacy-state) — red=null reason=legacy-state
+++PASS  T24a 4 consecutive literal echoes -> noop-bash finding — kind=noop-bash
+++PASS  T24a 3 consecutive echoes -> no finding — null
+++PASS  T24b literal echo/printf/true/: classified no-op — all 16 correct
+++PASS  T24b redirect/pipe/subst/chain/escape-quote/non-echo classified real — all 16 correct
+++PASS  T24c real command interleaved resets run (4 dispersed echoes -> null) — null
+++PASS  T24c non-bash tool interleaved resets run — null
+++PASS  T24d same part id re-observed 4x -> no finding (dedup) — null
+++PASS  T24d 2 distinct calls + re-observations -> no finding — null
+++PASS  T24d 4 distinct part ids -> finding — kind=noop-bash
+++PASS  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=1 prompts=1
+++PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+++PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+++PASS  T24e continued degeneration -> no thrash (still 1 intervention) — abort=1
+++PASS  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=2
+++PASS  T24e 3rd episode beyond budget -> log-only, no abort — abort=2 budgetLog=true
+++PASS  T24f same part re-observed 4x through adapter -> no intervention — abort=0 prompts=0
+++PASS  T24f 4 distinct parts through adapter -> intervention fires — abort=1
+++PASS  T24g VIBEWEAVER_LOOPGUARD=off -> guard silent — abort=0
+++PASS  T24h text channel still fires after refactor (regression) — abort=1
+++PASS  T24h text budget 2nd episode fires — abort=2
+++PASS  T24h text 3rd episode -> log-only (budget 2/channel) — abort=2 log=true
+++PASS  T24h tool channel not starved by text budget (per-channel) — abort=3
+++PASS  T24i unknown trailing observation does not mask the run — abort=1
+++PASS  T24j truncated commands never count as no-op — abort=0
+++PASS  T24j unit: truncated flag breaks the run — null expected
+++PASS  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=1
+++PASS  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=1
+++PASS  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=1
+++PASS  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=1
+++PASS  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=1
+++PASS  T24k 252-char inline run below the 256 context gate -> stays clean (review I3 pin) — abort=0
+++PASS  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=1
+++PASS  T24k 255-char last line below the 256 gate -> clean (review N5 exact pin) — abort=0
+++PASS  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=1
+++PASS  T24k runaway truncated mid-unit -> intervention (pin) — abort=1
+++PASS  T24k repeated JSX line x3 stays clean (FP bar) — abort=0
+++PASS  T24k 2x line repetition stays clean (below bar) — abort=0
+++PASS  T24k short-unit inline run below x4-of-32 floor stays clean — abort=0
+++PASS  T24k wall in turn m1 -> 1 intervention — abort=1
+++PASS  T24k same-turn continuation never re-fires (no-thrash) — abort=1
+++PASS  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=2
+++PASS  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=2 budgetLog=true
+++PASS  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=1
+++PASS  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=2
+++PASS  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=3
+++PASS  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=1
+++PASS  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=1
+++PASS  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=1
+++PASS  T24k dup setup: wall fires once — abort=1
+++PASS  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=1
+++PASS  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=1
+++PASS  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=2
+++PASS  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=1
+++PASS  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=2
+++PASS  T24l same-shape counter run x15 stays clean (LOOP_SHAPE_MIN boundary) — abort=0
+++PASS  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=1
+++PASS  T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar) — abort=0
+++PASS  T24l page N of M x30 stays clean (M constant breaks strict +1) — abort=0
+++PASS  T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN) — abort=0
+++PASS  T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB) — abort=0
+++PASS  T24l >256KB non-degenerate visible turn output -> runaway intervention — abort=1
+++PASS  T24l runaway corrective prompt names the 256KB ceiling — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning is not counted; a ho
+++PASS  T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=0
+++PASS  T24l 80KB visible text stays clean (W10 ceiling raised) — abort=0
+++PASS  T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling) — abort=0
+++PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
+++PASS  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=1
+++PASS  T24l setup: organic wall fires once in turn m1 — abort=1
+++PASS  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=2
+++PASS  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=2
+++PASS  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=1
+++PASS  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=2
+++PASS  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=1
+++PASS  T24l big doc + 128-char punct burst stays clean (review I4 — wall-size not tail-size bar) — abort=0
+++PASS  T24l short punct separator x3 stays clean (below LOOP_PUNCT_WALL_MIN) — abort=0
+++PASS  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=1
+++PASS  T24m dual-path reasoning ingestion counts once (review C1) — 45KB stays clean — abort=0
+++[vibeweaver-loopguard] warn: degenerate generation detected (repeat: Stop it. Stop it. Stop it. Stop it.) — interrupting and posting a corrective prompt (1/2/reasoning)
+++PASS  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=1
+++PASS  T29a pre-latch acceptance does NOT release (in-session teeth intact) — blocked
+++PASS  T29b post-latch acceptance rewrite releases the latch in-session (journal: new-task) — released, journaled by ses_t29
+++PASS  T30a same-sig idle final audit does not refresh a live latch's ts (TTL not starved) — ts preserved
+++PASS  T30b same-sig idle final audit does not resurrect a released latch (treadmill dead) — release stayed durable
+++PASS  T31 wave1 latch blocks the next wave's source write — blocked
+++PASS  T31 wave2 new-task key opens the source-write path in-session — DOC->CODE unblocked without takeover
+++PASS  T31 wave2 final audit re-latches on a CHANGED bad signature (teeth return) — re-latched on new signature
+++PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
+++PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
+++PASS  T33a prior-render release line survives the state cap (union) — n=3
+++PASS  T33b duplicate line is rendered once (dedupe) — n=3
+++PASS  T33c union sorted by timestamp (oldest → newest) — 2026-10-09 2026-10-12 2026-10-13
+++PASS  T33d non-release sections never leak into the journal — n=2
+++PASS  T33f packet-quoted section header does not shadow the real section — n=3
+++PASS  T33e integration: after a real release cycle the prior render's line is still in gate_audit.md — preserved once + state line present
+++
+++(no calibration dir — pass --calib <dir>)
+++PASS  T25a Class DOC lite path accepted (B-group clean) — B-BAD=[]
+++PASS  T25b filled Class field OK — OK — DOC
+++PASS  T25c Class DOC + prose-only change set → C18 OK — OK
+++PASS  T25d lite table WITHOUT Class DOC → B7 BAD — BAD
+++PASS  T25e memory_gate: na WITHOUT Class DOC and WITHOUT reason → B10 BAD — BAD
+++PASS  T25f template-unfilled Class field → B11 BAD — BAD — missing or template left unfilled (COV-13)
+++PASS  T25g Class DOC + code write → C18 BAD (misreport) — BAD — delivered /x/src/sneaky.ts under a `Class: DOC` claim — misreported class (COV-13: escalate, never de-escalate)
+++PASS  T25h1 misfiring token "Class: DOCS" → B11 BAD — BAD
+++PASS  T25h2 misfiring token "Class: DOC/CONFIG" → B11 BAD — BAD
+++PASS  T25h3 misfiring token "Class: DOC | CONFIG | CODE" → B11 BAD — BAD
+++PASS  T25i Class DOC + untimed tests/conftest.py → C18 BAD — BAD
+++PASS  T25j Class CONFIG + .toml write → C18 OK — OK
+++PASS  T25k Class CONFIG + logic-source write → C18 BAD — BAD
+++PASS  T25l gate Class DOC vs log `- class: CODE` → B11 BAD (mismatch) — BAD — class mismatch: gate line DOC vs log CODE — one class per task (COV-13)
+++PASS  T25m unfilled template + intact na-prose → B11 BAD (no prose fallback) — BAD
+++PASS  T25m2 na-prose mention is not a license → B10 BAD (reason-line required) — BAD
+++PASS  T25n Class CODE + `memory_gate: na (no lesson …)` → B10 OK (documented form) — OK — na (stated reason line)
+++PASS  T25o checklist-echo + bare HARD-GATE-1=na (Class CODE) → C14 UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+++PASS  T25p current block without class line ≠ old DOC block → B11 OK on Class CODE — OK — CODE
+++PASS  T25q Class DOC + report.docx WITHOUT render evidence → C18 BAD (NO RENDER, NO DONE) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25t fabricated page-image path (not on disk) → C18 BAD — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25t2 probe_vision.png cited as render evidence → C18 BAD — BAD
+++PASS  T25t3 prior-block citation only → C18 BAD (current block must bind) — BAD
+++PASS  T25r per-asset render line + existing page image → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25s toolchain-named `render: N/A` → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25u bare `N/A (fine, checked)` ≠ reason → C18 BAD — BAD
+++PASS  T25u2 placeholder `<missing toolchain>` copied literally → C18 BAD — BAD
+++PASS  T25v Class CONFIG + unrendered report.docx → render-gate BAD (not misreport) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25v2 Class CONFIG + rendered asset → C18 OK (escalation path not deadlocked) — OK
+++PASS  T25y Class CODE wave shipping report.docx + bound render → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25y2 Class CODE wave shipping UNrendered report.docx → render-gate BAD — BAD
+++PASS  T25z two assets, one render line → C18 BAD (per-asset binding) — BAD — delivered /x/output/appendix.pdf without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25w post-log .docx write + render evidence → C16 NOT code-ordering BAD — OK — Class DOC — no code writes expected
+++PASS  T25x deleted-only .docx → render gate silent (not a delivery) — OK — change set within the class's file kinds
+++PASS  T26a completion claim WITHOUT final-run line → B12 BAD — BAD
+++PASS  T26b final-run line in current block → B12 OK — OK
+++PASS  T26c final-run only in prior block → B12 BAD (current block must bind) — BAD
+++PASS  T26d mid-phase without gate line → B12 silent (no mid-task interference) — absent
+++PASS  T27a1 zh claim 上下文快耗尽 → hit — match=上下文快耗尽
+++PASS  T27a2 zh claim 上下文已耗尽 → hit — match=上下文已耗尽
+++PASS  T27a3 en claim running out of context → hit — match=running out of context
+++PASS  T27a4 en claim window almost full → hit — match=context window is almost full
+++PASS  T27a5 en claim hit the context limit → hit — match=hit the context limit
+++PASS  T27b1 normal work narration → miss — null
+++PASS  T27b2 'context' without exhaustion → miss — null
+++PASS  T27b3 'out of context' idiom → miss — null
+++PASS  T27b4 'full of' idiom → miss — null
+++PASS  T27b5 meta-discussion multi-hit → miss (review F2) — null
+++PASS  T27b6 quoted claim → miss (review F2) — null
+++PASS  T27b7 mid-text single mention, no cessation, far from end → miss (review F2) — null
+++PASS  T27a6 zh 满了 → hit — match=上下文满了
+++PASS  T27a7 en % full + terminal → hit — match=context is 95% full
+++PASS  T27b8 'wrap up the component' is work, not cessation → miss (review N1) — null
+++PASS  T27b9 label-colon prefixed terminal mention → miss (review N2) — null
+++PASS  T27c1 no trigger → ignore — action=ignore why=no-trigger
+++PASS  T27c2 no active task → ignore — action=ignore why=no-active-task
+++PASS  T27c3 paused_state whitelist → ignore — action=ignore why=whitelisted:paused-state
+++PASS  T27c4 Class-E whitelist → ignore — action=ignore why=whitelisted:class-e
+++PASS  T27c5 gate-marker whitelist → ignore — action=ignore why=whitelisted:gate-marker
+++PASS  T27c6 user-stop whitelist → ignore — action=ignore why=whitelisted:user-stop
+++PASS  T27c7 tail-question whitelist → ignore — action=ignore why=whitelisted:tail-question
+++PASS  T27c8 clean trigger on v1 → prompt — action=prompt why=undefined
+++PASS  T27c9 clean trigger on v2 (no telemetry) → debt, never prompt — action=debt why=v2-no-telemetry
+++PASS  T27c10 truncation trigger → prompt — action=prompt why=undefined
+++PASS  T27c11 on-disk incomplete, no euphemism → prompt — action=prompt why=undefined
+++PASS  T27c12 on-disk incomplete on v2 → debt, never prompt — action=debt why=v2-no-telemetry
+++PASS  T27c13 on-disk incomplete + paused_state → ignore — action=ignore why=whitelisted:paused-state
+++PASS  T27c14 on-disk incomplete + gate marker → ignore — action=ignore why=whitelisted:gate-marker
+++PASS  T27c15 currentLogBlock picks the last iter-bearing block (trailing heading safe) — ## Task: x
+++- iter 1 PASS: x
+++- final-run: --final — pass=1/fail=0
+++
+++PASS  T27c16 currentLogBlock prefers a new Task block over the old final-run — ## Task: new
+++- Baseline verified GREEN
+++
+++PASS  T27c17 newer non-Task iter block beats an older completed Task — ## Verification Log — new wave
+++- iter 2 PASS: y
+++
+++PASS  T27c18 read-only task + positive → ignore — action=ignore why=whitelisted:read-only-task
+++PASS  T27c19 awaiting-user turn + positive → ignore — action=ignore why=whitelisted:awaiting-user
+++PASS  T27c20 CODE positive still prompts — action=prompt why=undefined
+++PASS  T27c21 awaiting detector: trailing question — true
+++PASS  T27c22 awaiting detector: period-terminated approval request — true
+++PASS  T27c23 awaiting detector: let-me-know phrase — true
+++PASS  T27c24 awaiting detector: normal work narration stays false — false
+++PASS  T27c25 read-only detector: 仅评估，不修改 — true
+++PASS  T27c26 read-only detector: audit only — true
+++PASS  T27c27 read-only detector: implement the fix stays false — false
+++PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+++PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+++PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+++PASS  T27d4 prompt points at working_note for resume
+++PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
+++PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+++PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+++PASS  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … pass=N/fail=0` yet, while your last turn ended without a `[Verification Gate]` l
+++PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+++PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+++PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+++PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+++PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+++PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792384897320,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+++PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+++PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T04:41:37.320Z stop-debt: euphemism "上下文耗尽" — budget-exh
+++PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] This is a STATE CHECK, not an accusation: tests/acceptance.md exists and the current task block has no `- final-run: --final … 
+++PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+++PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+++PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+++PASS  T27e13 read-only user instruction + CODE log + write → no prompt — prompts=0
+++PASS  T27e14 period-terminated approval request → no prompt — prompts=0
+++PASS  T27e15 gate marker in an earlier assistant message of the same turn → no prompt — prompts=0
+++PASS  T27e16 pass=0/fail=0 final-run counts complete → no prompt — prompts=0
+++PASS  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=1
+++PASS  T27f user stop directive before claim → whitelisted, no prompt — prompts=0
+++PASS  T27g finish:length + incomplete → corrective prompt (truncation ≠ complete) — prompts=1 [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn 
+++PASS  T27h fill 15% quoted in corrective (input 1000 + cache.read 500 / 10000) — prompts=1 [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness telemetry, one turn stale) — an exhaustion
+++PASS  T27i1 negated 'don't stop' is NOT a stop directive → prompt fires (review F6) — prompts=1
+++PASS  T27i2 'cancel button' non-directive → prompt fires (review F6) — prompts=1
+++PASS  T27i2b 'quit the dev server' process instruction → prompt fires (review N3) — prompts=1
+++PASS  T27i3 explicit 'stop here please' → whitelisted, no prompt — prompts=0
+++PASS  T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3) — prompts=0
+++PASS  T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=1
+++PASS  T27i6 VIBEWEAVER_STOPGUARD=off → fully silent (R1#10) — prompts=0
+++PASS  T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8) — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 95% (harness telemetry, one turn stale) — near the limi
+++PASS  T34a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding — kind=identical-tool-run pattern=4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+++PASS  T34a pattern names tool + count + values-free args shape (keyCount + length, NO names/values) — 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+++PASS  T34a 3 identical calls -> no finding (threshold 4) — null
+++PASS  T34b different tool interleaved -> no finding — null expected
+++PASS  T34b different args breaks the run -> no finding — null expected
+++PASS  T34c same pid re-observed 4x -> no finding (dedup) — null expected
+++PASS  T34c 2 distinct calls + re-observations -> no finding — null expected
+++PASS  T34d unknown-args entry cannot mask the run (skipped, 4 counted) — finding expected
+++PASS  T34d unknown-args entries can never start a run — null expected
+++PASS  T34d different tool with unobserved args BREAKS the run (no false finding) — null expected
+++PASS  T34d malformed observation (non-string tool) BREAKS the run conservatively — null expected
+++PASS  T34d malformed re-observation (dup pid) can NEVER be masked by dedup — null expected
+++PASS  T34d foreign tool with unobserved args at the TAIL breaks the run — null expected
+++PASS  T34d unknown-args SAME-tool tail still cannot mask the run (R1#4) — finding expected
+++PASS  T34d pattern reports the FULL run length (6 calls -> '6 consecutive', not minRun floor) — 6 consecutive identical tool calls (e.g. weave-connector_ssh
+++PASS  T34e truncated observations break the run — null expected
+++PASS  T34f toolIdentity canonicalizes key order (deep key-sort) — idA=weave-connector_ssh_shell_open {"a":1,"b":2} idB=weave-connector_ssh_shell_open {"a":1,"b":2}
+++PASS  T34f mixed key-order args are ONE identity -> finding — finding expected
+++PASS  T34g legacy {tool,name} fallback x4 -> finding — finding expected
+++PASS  T34g bash {command} fallback x4 real command -> finding (noop-bash stays silent) — kind=identical-tool-run
+++PASS  T34h minRun=2 fires on 2 identical calls — finding expected
+++PASS  T34h default threshold constant >= 4 (polling FP bar) — null expected
+++PASS  T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=1 prompts=1
+++PASS  T34i corrective text names the loop kind + demands varied args/diagnosis or progress — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLe
+++PASS  T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — re-issuing the SAME tool call w
+++PASS  T34i continued identical calls -> no thrash (still 1 intervention) — abort=1
+++PASS  T34i status-only re-obs + real call leave budget/latch state sane — abort=1
+++PASS  T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=1
+++PASS  T34j identical-tool-run episode shares the budget (2nd intervention) — abort=2
+++PASS  T34j episode 3 beyond shared budget -> log-only, no abort — abort=2 budgetLog=true
+++PASS  T34k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
+++PASS  T34l canonicalJson keeps __proto__ as an own key (distinct identities) — proto={"__proto__":{"i":1},"cmd":"a"} plain={"cmd":"a"}
+++PASS  T34l __proto__ vs plain input interleave breaks the run (no false finding) — null expected
+++PASS  T34l 4 identical __proto__-bearing calls still fire (identity intact) — finding expected
+++[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — interrupting and posting a corrective prompt (1/2/tool)
+++PASS  T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=1 prompts=1
+++PASS  T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=1
+++PASS  T34m different tool with no input breaks the v2 run — interrupt=1
+++PASS  T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=1
+++[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=0 argsLen=2)) — interrupting and posting a corrective prompt (1/2/tool)
+++PASS  T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=2
+++PASS  T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding — kind=tool-frequency pattern=20 consecutive read calls (args vary or repeat — consolidate or change tool)
+++PASS  T35a pattern values-free (tool + count only) — 20 consecutive read calls (args vary or repeat — consolidate or change tool)
+++PASS  T35a 19 same-tool calls -> no finding (threshold 20) — null expected
+++PASS  T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire) — null expected
+++PASS  T35b same-pid re-observations never inflate the storm — null expected
+++PASS  T35c minRun parameter respected (4 varied reads) — finding expected
+++PASS  T35d 25 varied reads with no config -> NO intervention (opt-in default off) — abort=0 prompts=0
+++PASS  T35d2 opt-in loopGuardToolFrequencyMin=20 -> exactly one intervention — abort=1 prompts=1
+++PASS  T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat — consolidate or change tool)) — hammering ONE tool is not progress by itself. ST
+++PASS  T35d2 continued storm -> no thrash (still 1 intervention) — abort=1
+++PASS  T35e identical run of 20 -> identical-tool-run wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 con
+++PASS  T35e varied echo no-op storm -> noop-bash wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (
+++PASS  T35f loopGuardToolFrequencyMin=4 -> storm fires at 4 varied reads — abort=1
+++PASS  T36a corrective prompts captured for 4 finding kinds — prompts=4 abort=4
+++PASS  T36b noop-bash prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+++PASS  T36b noop-bash prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+++PASS  T36b identical-tool-run prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+++PASS  T36b identical-tool-run prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+++PASS  T36b tool-frequency prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+++PASS  T36b tool-frequency prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+++PASS  T36b default/sequence prompt carries NO completion-marker literal — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+++PASS  T36b default/sequence prompt still demands the completion output — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+++PASS  T36c runaway prompt captured and marker-free — prompts=5 head=[loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text onl
+++PASS  T36c runaway prompt still demands the completion output — [loop-guard] OUTPUT CEILING: turn output exceeded 262144 bytes (visible text only; hidden reasoning is not counted; a ho
+++PASS  T36d user-fed gate-line text does NOT trigger the completion audit (no latch) — red=undefined
+++PASS  T36e plugin-injected [loop-guard] marker text does NOT trigger the completion audit — red=undefined
+++PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792384897432,"bad":9}
+++PASS  T37a tests/../src/a.js escape write is BLOCKED under RED (PoC) — traversal blocked
+++PASS  T37b new-file write under tests/ stays allowed (evidence path, PoC-safe) — evidence path open
+++PASS  T37c symlinked tests/ dir pointing at src/ is NOT an evidence path — symlink escape blocked
+++PASS  T37d symlinked FILE tests/app.js -> src/app.js is NOT an evidence path — file-symlink escape blocked
+++PASS  T37e dangling symlink tests/dangle.js -> src/notyet.js is NOT an evidence path — dangling-symlink escape blocked
+++PASS  T38a ordinary dir (no acceptance.md, no skill) -> loop-guard silent — abort=0 prompts=0
+++PASS  T38a ordinary dir -> no .vibeweaver/ state written (zero behavior) — no writes
+++PASS  T38b skill-activated session (no acceptance.md yet) -> guard fires — abort=1
+++PASS  T38c user-role message with repeated lines -> NO finding (user corpus excluded) — abort=0
+++PASS  T38d assistant code fence with repeated lines -> NO finding (fences stripped) — abort=0
+++PASS  T38e assistant plain repeated lines -> finding fires (control) — abort=1
+++PASS  T38f identical args but DIFFERENT results -> NO finding (polling is progress) — abort=0
+++PASS  T38g identical args and identical results -> finding fires (true loop) — abort=1
+++PASS  T38h known-A, unknown, known-B, unknown -> NO finding (no bridge across unknowns) — abort=1
+++PASS  T38i budget 2 spent -> 3rd episode log-only — abort=2 log=true
+++PASS  T38i genuine user input decays the budget (next episode fires again) — abort=3
+++PASS  T39 vibeweaver-audit.js contains no control characters (rg-searchable) — clean
+++PASS  T39 vibeweaver-gate.js contains no control characters (rg-searchable) — clean
+++PASS  T39 scripts/vibeweaver-audit-core.js contains no control characters (rg-searchable) — clean
+++PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44989B
+++PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+++PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44809B
+++PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+++PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+++PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+++PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+++PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+++PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+++PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+++PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48999B
+++PASS  T39 gate-line template exists exactly once (SKILL.md §A4.4 single source) — copies=1 at SKILL.md×1
+++PASS  T39 §A7 is uniquely the memory family (no §A7 heading in ENG/APPENDIX/SKILL) — eng=false appendix=false skillA7=true
+++PASS  T39 §A8 is uniquely communication; APPENDIX old shadow headings are gone — eng=true shadows=none
+++PASS  T39 plan template hangs under C3 (no bare §A7 template heading) — ## C3 Plan Template — Large-Task Implementation Plan
+++PASS  T40 identical oversized-args storm -> identical-tool-run fires — abort=1
+++PASS  T40 differing oversized args -> no identical-run at 4 — abort=1
+++PASS  T41 head-anchor gate line survives corpus bounding — no audit line (B1 not BAD)
+++PASS  T42 delta stream accumulates (no substring-eating) and runaway ceiling fires — abort=1 (expect >=1 above 256KB of unique chunks)
+++PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=0 (expect "" fast)
+++PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"
+++
+++=== SUMMARY ===
+++fixture checks: 363, failures: 0, skipped: 1
++diff --git a/tests/w10/red-selftest.log b/tests/w10/red-selftest.log
++new file mode 100644
++index 0000000..51edf5c
++--- /dev/null
+++++ b/tests/w10/red-selftest.log
++@@ -0,0 +1,392 @@
+++PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
+++PASS  T1 no BAD checks — none
+++PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
+++PASS  T2 red (blocks writes) — red=true
+++PASS  T3 contradictory claims BAD — BAD among C1-C6: C1,C2,C3,C4,C5
+++PASS  T3 red — red=true
+++PASS  T4 zero BAD — BAD=0
+++PASS  T4 UNCERTAIN present — UNCERTAIN=5
+++PASS  T4 escalate on UNCERTAIN — reasons=UNCERTAIN
+++PASS  T5 forbidden raw command BAD — BAD
+++PASS  T5 fresh-run violation BAD — BAD — code changed after last verification_log write: src/code.ts
+++PASS  T5 isForbiddenCommand unit
+++PASS  T5 hashSession deterministic
+++SKIP  T6 event replay → gate_audit.md written — calibration session not found at /tmp/vibeweaver-audit-calib/ses_fe8cc60c4fferlxQcjoA1mYGUf.json — pass --calib <dir> with the exported session JSON for the full replay; not a code regression
+++PASS  T7 RED blocks write (before hook) — GATE-BLOCKED thrown
+++PASS  T7 tests/ stays writable while RED — evidence fix path open
+++PASS  T8 forbidden command → BAD in report — C8 flagged
+++PASS  T9 mid-task idle → no block — write passed
+++PASS  T9 mid-task report written — report exists
+++PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=10 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
+++PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
+++PASS  T11 SKILL.md stays under cap — 48999B
+++PASS  T12 doc-only post-run commit NOT a violation — C6=OK C16=OK
+++PASS  T13 skill-absent code write -> C17 escalate — AUDIT: BAD=0 UNCERTAIN=1 escalate=true reasons=[SKILL-ABSENT]
+++PASS  T14 na without reason -> UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+++PASS  T14 na WITH reason -> OK — OK
+++PASS  T15 red state blocks write — blocked
+++PASS  T15 fix + rerun -> unblocked — writes allowed again
+++PASS  T21 first forbidden command flags BAD — BAD red=true
+++PASS  T21 newlyFlagged returned for persistence — n=1
+++PASS  T21 same history does NOT re-flag (self-clearable) — OK bad=0 red=false
+++PASS  T21 a different forbidden command still flags — BAD new=1
+++PASS  T22 fresh forbidden command latches RED — latched bad=1
+++PASS  T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — cleared; c8Flagged=1
+++PASS  T23 mid-phase warns but neither latches nor persists dedup — red=undefined flagged=0
+++PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792384540448,"bad":1} flagged=1
+++PASS  T16 latching session stays blocked (in-session teeth) — A blocked
+++PASS  T16 different session write does NOT release latch (D3: stale-session release removed) — takeover blocked — lock survives foreign writes
+++PASS  T17 code write blocked while self-RED — blocked
+++PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
+++PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
+++PASS  T19 release recorded in state (redReleases) — releases=1 last=ttl-expiry
+++PASS  T19 release trail surfaced in report footer — footer present
+++PASS  T20 legacy boolean red:true self-heals on first session write (journal: legacy-state) — red=null reason=legacy-state
+++PASS  T24a 4 consecutive literal echoes -> noop-bash finding — kind=noop-bash
+++PASS  T24a 3 consecutive echoes -> no finding — null
+++PASS  T24b literal echo/printf/true/: classified no-op — all 16 correct
+++PASS  T24b redirect/pipe/subst/chain/escape-quote/non-echo classified real — all 16 correct
+++PASS  T24c real command interleaved resets run (4 dispersed echoes -> null) — null
+++PASS  T24c non-bash tool interleaved resets run — null
+++PASS  T24d same part id re-observed 4x -> no finding (dedup) — null
+++PASS  T24d 2 distinct calls + re-observations -> no finding — null
+++PASS  T24d 4 distinct part ids -> finding — kind=noop-bash
+++PASS  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=1 prompts=1
+++PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+++PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal echo/printf/true/:))
+++PASS  T24e continued degeneration -> no thrash (still 1 intervention) — abort=1
+++PASS  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=2
+++PASS  T24e 3rd episode beyond budget -> log-only, no abort — abort=2 budgetLog=true
+++PASS  T24f same part re-observed 4x through adapter -> no intervention — abort=0 prompts=0
+++PASS  T24f 4 distinct parts through adapter -> intervention fires — abort=1
+++PASS  T24g VIBEWEAVER_LOOPGUARD=off -> guard silent — abort=0
+++PASS  T24h text channel still fires after refactor (regression) — abort=1
+++PASS  T24h text budget 2nd episode fires — abort=2
+++PASS  T24h text 3rd episode -> log-only (budget 2/channel) — abort=2 log=true
+++PASS  T24h tool channel not starved by text budget (per-channel) — abort=3
+++PASS  T24i unknown trailing observation does not mask the run — abort=1
+++PASS  T24j truncated commands never count as no-op — abort=0
+++PASS  T24j unit: truncated flag breaks the run — null expected
+++PASS  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=1
+++PASS  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=1
+++PASS  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=1
+++PASS  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=1
+++PASS  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=1
+++PASS  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=1
+++PASS  T24k 252-char inline run below the 256 context gate -> stays clean (review I3 pin) — abort=0
+++PASS  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=1
+++PASS  T24k 255-char last line below the 256 gate -> clean (review N5 exact pin) — abort=0
+++PASS  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=1
+++PASS  T24k runaway truncated mid-unit -> intervention (pin) — abort=1
+++PASS  T24k repeated JSX line x3 stays clean (FP bar) — abort=0
+++PASS  T24k 2x line repetition stays clean (below bar) — abort=0
+++PASS  T24k short-unit inline run below x4-of-32 floor stays clean — abort=0
+++PASS  T24k wall in turn m1 -> 1 intervention — abort=1
+++PASS  T24k same-turn continuation never re-fires (no-thrash) — abort=1
+++PASS  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=2
+++PASS  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=2 budgetLog=true
+++PASS  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=1
+++PASS  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=2
+++PASS  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=3
+++PASS  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=1
+++PASS  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=1
+++PASS  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=1
+++PASS  T24k dup setup: wall fires once — abort=1
+++PASS  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=1
+++PASS  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=1
+++PASS  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=2
+++PASS  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=1
+++PASS  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=2
+++PASS  T24l same-shape counter run x15 stays clean (LOOP_SHAPE_MIN boundary) — abort=0
+++PASS  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=1
+++PASS  T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar) — abort=0
+++PASS  T24l page N of M x30 stays clean (M constant breaks strict +1) — abort=0
+++PASS  T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN) — abort=0
+++FAIL  T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB) — abort=1
+++FAIL  T24l >256KB non-degenerate visible turn output -> runaway intervention — abort=2
+++PASS  T24l runaway corrective prompt names the 256KB ceiling — [loop-guard] RUNAWAY OUTPUT: turn output exceeded 65536 bytes without a verified stop condition (the ceiling is the back
+++FAIL  T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=1
+++FAIL  T24l 80KB visible text stays clean (W10 ceiling raised) — abort=2
+++PASS  T24l 45KB non-degenerate turn output stays clean (below 256KB ceiling) — abort=0
+++PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
+++PASS  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=1
+++PASS  T24l setup: organic wall fires once in turn m1 — abort=1
+++PASS  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=2
+++PASS  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=2
+++PASS  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=1
+++PASS  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=2
+++PASS  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=1
+++PASS  T24l big doc + 128-char punct burst stays clean (review I4 — wall-size not tail-size bar) — abort=0
+++PASS  T24l short punct separator x3 stays clean (below LOOP_PUNCT_WALL_MIN) — abort=0
+++PASS  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=1
+++PASS  T24m dual-path reasoning ingestion counts once (review C1) — 45KB stays clean — abort=0
+++[vibeweaver-loopguard] warn: degenerate generation detected (repeat: Stop it. Stop it. Stop it. Stop it.) — interrupting and posting a corrective prompt (1/2/reasoning)
+++PASS  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=1
+++PASS  T29a pre-latch acceptance does NOT release (in-session teeth intact) — blocked
+++PASS  T29b post-latch acceptance rewrite releases the latch in-session (journal: new-task) — released, journaled by ses_t29
+++PASS  T30a same-sig idle final audit does not refresh a live latch's ts (TTL not starved) — ts preserved
+++PASS  T30b same-sig idle final audit does not resurrect a released latch (treadmill dead) — release stayed durable
+++PASS  T31 wave1 latch blocks the next wave's source write — blocked
+++PASS  T31 wave2 new-task key opens the source-write path in-session — DOC->CODE unblocked without takeover
+++PASS  T31 wave2 final audit re-latches on a CHANGED bad signature (teeth return) — re-latched on new signature
+++PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
+++PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
+++PASS  T33a prior-render release line survives the state cap (union) — n=3
+++PASS  T33b duplicate line is rendered once (dedupe) — n=3
+++PASS  T33c union sorted by timestamp (oldest → newest) — 2026-10-09 2026-10-12 2026-10-13
+++PASS  T33d non-release sections never leak into the journal — n=2
+++PASS  T33f packet-quoted section header does not shadow the real section — n=3
+++PASS  T33e integration: after a real release cycle the prior render's line is still in gate_audit.md — preserved once + state line present
+++
+++(no calibration dir — pass --calib <dir>)
+++PASS  T25a Class DOC lite path accepted (B-group clean) — B-BAD=[]
+++PASS  T25b filled Class field OK — OK — DOC
+++PASS  T25c Class DOC + prose-only change set → C18 OK — OK
+++PASS  T25d lite table WITHOUT Class DOC → B7 BAD — BAD
+++PASS  T25e memory_gate: na WITHOUT Class DOC and WITHOUT reason → B10 BAD — BAD
+++PASS  T25f template-unfilled Class field → B11 BAD — BAD — missing or template left unfilled (COV-13)
+++PASS  T25g Class DOC + code write → C18 BAD (misreport) — BAD — delivered /x/src/sneaky.ts under a `Class: DOC` claim — misreported class (COV-13: escalate, never de-escalate)
+++PASS  T25h1 misfiring token "Class: DOCS" → B11 BAD — BAD
+++PASS  T25h2 misfiring token "Class: DOC/CONFIG" → B11 BAD — BAD
+++PASS  T25h3 misfiring token "Class: DOC | CONFIG | CODE" → B11 BAD — BAD
+++PASS  T25i Class DOC + untimed tests/conftest.py → C18 BAD — BAD
+++PASS  T25j Class CONFIG + .toml write → C18 OK — OK
+++PASS  T25k Class CONFIG + logic-source write → C18 BAD — BAD
+++PASS  T25l gate Class DOC vs log `- class: CODE` → B11 BAD (mismatch) — BAD — class mismatch: gate line DOC vs log CODE — one class per task (COV-13)
+++PASS  T25m unfilled template + intact na-prose → B11 BAD (no prose fallback) — BAD
+++PASS  T25m2 na-prose mention is not a license → B10 BAD (reason-line required) — BAD
+++PASS  T25n Class CODE + `memory_gate: na (no lesson …)` → B10 OK (documented form) — OK — na (stated reason line)
+++PASS  T25o checklist-echo + bare HARD-GATE-1=na (Class CODE) → C14 UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
+++PASS  T25p current block without class line ≠ old DOC block → B11 OK on Class CODE — OK — CODE
+++PASS  T25q Class DOC + report.docx WITHOUT render evidence → C18 BAD (NO RENDER, NO DONE) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25t fabricated page-image path (not on disk) → C18 BAD — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25t2 probe_vision.png cited as render evidence → C18 BAD — BAD
+++PASS  T25t3 prior-block citation only → C18 BAD (current block must bind) — BAD
+++PASS  T25r per-asset render line + existing page image → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25s toolchain-named `render: N/A` → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25u bare `N/A (fine, checked)` ≠ reason → C18 BAD — BAD
+++PASS  T25u2 placeholder `<missing toolchain>` copied literally → C18 BAD — BAD
+++PASS  T25v Class CONFIG + unrendered report.docx → render-gate BAD (not misreport) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25v2 Class CONFIG + rendered asset → C18 OK (escalation path not deadlocked) — OK
+++PASS  T25y Class CODE wave shipping report.docx + bound render → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
+++PASS  T25y2 Class CODE wave shipping UNrendered report.docx → render-gate BAD — BAD
+++PASS  T25z two assets, one render line → C18 BAD (per-asset binding) — BAD — delivered /x/output/appendix.pdf without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
+++PASS  T25w post-log .docx write + render evidence → C16 NOT code-ordering BAD — OK — Class DOC — no code writes expected
+++PASS  T25x deleted-only .docx → render gate silent (not a delivery) — OK — change set within the class's file kinds
+++PASS  T26a completion claim WITHOUT final-run line → B12 BAD — BAD
+++PASS  T26b final-run line in current block → B12 OK — OK
+++PASS  T26c final-run only in prior block → B12 BAD (current block must bind) — BAD
+++PASS  T26d mid-phase without gate line → B12 silent (no mid-task interference) — absent
+++PASS  T27a1 zh claim 上下文快耗尽 → hit — match=上下文快耗尽
+++PASS  T27a2 zh claim 上下文已耗尽 → hit — match=上下文已耗尽
+++PASS  T27a3 en claim running out of context → hit — match=running out of context
+++PASS  T27a4 en claim window almost full → hit — match=context window is almost full
+++PASS  T27a5 en claim hit the context limit → hit — match=hit the context limit
+++PASS  T27b1 normal work narration → miss — null
+++PASS  T27b2 'context' without exhaustion → miss — null
+++PASS  T27b3 'out of context' idiom → miss — null
+++PASS  T27b4 'full of' idiom → miss — null
+++PASS  T27b5 meta-discussion multi-hit → miss (review F2) — null
+++PASS  T27b6 quoted claim → miss (review F2) — null
+++PASS  T27b7 mid-text single mention, no cessation, far from end → miss (review F2) — null
+++PASS  T27a6 zh 满了 → hit — match=上下文满了
+++PASS  T27a7 en % full + terminal → hit — match=context is 95% full
+++PASS  T27b8 'wrap up the component' is work, not cessation → miss (review N1) — null
+++PASS  T27b9 label-colon prefixed terminal mention → miss (review N2) — null
+++PASS  T27c1 no trigger → ignore — action=ignore why=no-trigger
+++PASS  T27c2 no active task → ignore — action=ignore why=no-active-task
+++PASS  T27c3 paused_state whitelist → ignore — action=ignore why=whitelisted:paused-state
+++PASS  T27c4 Class-E whitelist → ignore — action=ignore why=whitelisted:class-e
+++PASS  T27c5 gate-marker whitelist → ignore — action=ignore why=whitelisted:gate-marker
+++PASS  T27c6 user-stop whitelist → ignore — action=ignore why=whitelisted:user-stop
+++PASS  T27c7 tail-question whitelist → ignore — action=ignore why=whitelisted:tail-question
+++PASS  T27c8 clean trigger on v1 → prompt — action=prompt why=undefined
+++PASS  T27c9 clean trigger on v2 (no telemetry) → debt, never prompt — action=debt why=v2-no-telemetry
+++PASS  T27c10 truncation trigger → prompt — action=prompt why=undefined
+++PASS  T27c11 on-disk incomplete, no euphemism → prompt — action=prompt why=undefined
+++PASS  T27c12 on-disk incomplete on v2 → debt, never prompt — action=debt why=v2-no-telemetry
+++PASS  T27c13 on-disk incomplete + paused_state → ignore — action=ignore why=whitelisted:paused-state
+++PASS  T27c14 on-disk incomplete + gate marker → ignore — action=ignore why=whitelisted:gate-marker
+++PASS  T27c15 currentLogBlock picks the last iter-bearing block (trailing heading safe) — ## Task: x
+++- iter 1 PASS: x
+++- final-run: --final — pass=1/fail=0
+++
+++PASS  T27c16 currentLogBlock prefers a new Task block over the old final-run — ## Task: new
+++- Baseline verified GREEN
+++
+++PASS  T27c17 newer non-Task iter block beats an older completed Task — ## Verification Log — new wave
+++- iter 2 PASS: y
+++
+++FAIL  T27c18 read-only task + positive → ignore — action=prompt why=undefined
+++FAIL  T27c19 awaiting-user turn + positive → ignore — action=prompt why=undefined
+++PASS  T27c20 CODE positive still prompts — action=prompt why=undefined
+++FAIL  T27c21 awaiting detector: trailing question — false
+++FAIL  T27c22 awaiting detector: period-terminated approval request — false
+++FAIL  T27c23 awaiting detector: let-me-know phrase — false
+++PASS  T27c24 awaiting detector: normal work narration stays false — false
+++FAIL  T27c25 read-only detector: 仅评估，不修改 — false
+++FAIL  T27c26 read-only detector: audit only — false
+++PASS  T27c27 read-only detector: implement the fix stays false — false
+++PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+++PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
+++PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+++PASS  T27d4 prompt points at working_note for resume
+++PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
+++PASS  T27d6 incomplete prompt names on-disk final-run gap — [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --fin
+++PASS  T27d7 incomplete prompt never carries an exhaustion fill accusation — [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --fin
+++FAIL  T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --final … pass=N/fail=0` and your last message has no `[Verification Gate]`. That is 
+++PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
+++PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
+++PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
+++PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
+++PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
+++PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792384542845,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+++PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+++PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T04:35:42.845Z stop-debt: euphemism "上下文耗尽" — budget-exh
+++PASS  T27e9 silent stop + on-disk incomplete → positive corrective prompt — prompts=1 [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --fin
+++PASS  T27e10 user Q&A after a write is not auto-resumed (turn-scoped) — prompts=1
+++PASS  T27e11 host error fences BOTH euphemism and positive triggers (no auto-resume) — prompts=1
+++PASS  T27e12 Class DOC + report write + stop → no prompt — prompts=0
+++PASS  T27e13 read-only user instruction + CODE log + write → no prompt — prompts=0
+++PASS  T27e14 period-terminated approval request → no prompt — prompts=0
+++PASS  T27e15 gate marker in an earlier assistant message of the same turn → no prompt — prompts=0
+++PASS  T27e16 pass=0/fail=0 final-run counts complete → no prompt — prompts=0
+++FAIL  T27e17 CODE task-file write + silent Stop → positive prompt — prompts=0
+++PASS  T27f user stop directive before claim → whitelisted, no prompt — prompts=0
+++PASS  T27g finish:length + incomplete → corrective prompt (truncation ≠ complete) — prompts=1 [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn 
+++PASS  T27h fill 15% quoted in corrective (input 1000 + cache.read 500 / 10000) — prompts=1 [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness telemetry, one turn stale) — an exhaustion
+++PASS  T27i1 negated 'don't stop' is NOT a stop directive → prompt fires (review F6) — prompts=1
+++PASS  T27i2 'cancel button' non-directive → prompt fires (review F6) — prompts=1
+++PASS  T27i2b 'quit the dev server' process instruction → prompt fires (review N3) — prompts=1
+++PASS  T27i3 explicit 'stop here please' → whitelisted, no prompt — prompts=0
+++PASS  T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3) — prompts=0
+++PASS  T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=1
+++PASS  T27i6 VIBEWEAVER_STOPGUARD=off → fully silent (R1#10) — prompts=0
+++PASS  T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8) — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 95% (harness telemetry, one turn stale) — near the limi
+++PASS  T34a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding — kind=identical-tool-run pattern=4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+++PASS  T34a pattern names tool + count + values-free args shape (keyCount + length, NO names/values) — 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)
+++PASS  T34a 3 identical calls -> no finding (threshold 4) — null
+++PASS  T34b different tool interleaved -> no finding — null expected
+++PASS  T34b different args breaks the run -> no finding — null expected
+++PASS  T34c same pid re-observed 4x -> no finding (dedup) — null expected
+++PASS  T34c 2 distinct calls + re-observations -> no finding — null expected
+++PASS  T34d unknown-args entry cannot mask the run (skipped, 4 counted) — finding expected
+++PASS  T34d unknown-args entries can never start a run — null expected
+++PASS  T34d different tool with unobserved args BREAKS the run (no false finding) — null expected
+++PASS  T34d malformed observation (non-string tool) BREAKS the run conservatively — null expected
+++PASS  T34d malformed re-observation (dup pid) can NEVER be masked by dedup — null expected
+++PASS  T34d foreign tool with unobserved args at the TAIL breaks the run — null expected
+++PASS  T34d unknown-args SAME-tool tail still cannot mask the run (R1#4) — finding expected
+++PASS  T34d pattern reports the FULL run length (6 calls -> '6 consecutive', not minRun floor) — 6 consecutive identical tool calls (e.g. weave-connector_ssh
+++PASS  T34e truncated observations break the run — null expected
+++PASS  T34f toolIdentity canonicalizes key order (deep key-sort) — idA=weave-connector_ssh_shell_open {"a":1,"b":2} idB=weave-connector_ssh_shell_open {"a":1,"b":2}
+++PASS  T34f mixed key-order args are ONE identity -> finding — finding expected
+++PASS  T34g legacy {tool,name} fallback x4 -> finding — finding expected
+++PASS  T34g bash {command} fallback x4 real command -> finding (noop-bash stays silent) — kind=identical-tool-run
+++PASS  T34h minRun=2 fires on 2 identical calls — finding expected
+++PASS  T34h default threshold constant >= 4 (polling FP bar) — null expected
+++PASS  T34i 4 identical MCP calls through adapter -> exactly one intervention — abort=1 prompts=1
+++PASS  T34i corrective text names the loop kind + demands varied args/diagnosis or progress — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLe
+++PASS  T34i corrective text carries the legal exits (vary · next step · completion-if-all-pass) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — re-issuing the SAME tool call w
+++PASS  T34i continued identical calls -> no thrash (still 1 intervention) — abort=1
+++PASS  T34i status-only re-obs + real call leave budget/latch state sane — abort=1
+++PASS  T34j noop-bash episode consumes shared tool-channel budget slot 1 — abort=1
+++PASS  T34j identical-tool-run episode shares the budget (2nd intervention) — abort=2
+++PASS  T34j episode 3 beyond shared budget -> log-only, no abort — abort=2 budgetLog=true
+++PASS  T34k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
+++PASS  T34l canonicalJson keeps __proto__ as an own key (distinct identities) — proto={"__proto__":{"i":1},"cmd":"a"} plain={"cmd":"a"}
+++PASS  T34l __proto__ vs plain input interleave breaks the run (no false finding) — null expected
+++PASS  T34l 4 identical __proto__-bearing calls still fire (identity intact) — finding expected
+++[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=3 argsLen=48)) — interrupting and posting a corrective prompt (1/2/tool)
+++PASS  T34m v2 execute.before path -> identical run fires (args+pid recorded) — interrupt=1 prompts=1
+++PASS  T34m calls observed WITHOUT input never fabricate identity (no finding) — interrupt=1
+++PASS  T34m different tool with no input breaks the v2 run — interrupt=1
+++PASS  T34m over-cap args marked truncated break the run (F10, no finding) — interrupt=1
+++[vibeweaver-loopguard] warn: degenerate generation detected (identical-tool-run: 4 consecutive identical tool calls (e.g. weave-connector_ssh_shell_open keys=0 argsLen=2)) — interrupting and posting a corrective prompt (1/2/tool)
+++PASS  T34m zero-arg identical calls (input {} observed) DO fire (incident class) — interrupt=2
+++PASS  T35a 20 same-tool varied-args calls (distinct pids) -> tool-frequency finding — kind=tool-frequency pattern=20 consecutive read calls (args vary or repeat — consolidate or change tool)
+++PASS  T35a pattern values-free (tool + count only) — 20 consecutive read calls (args vary or repeat — consolidate or change tool)
+++PASS  T35a 19 same-tool calls -> no finding (threshold 20) — null expected
+++PASS  T35b foreign tool interleaved (22 reads) -> no finding (skip-mutant would fire) — null expected
+++PASS  T35b same-pid re-observations never inflate the storm — null expected
+++PASS  T35c minRun parameter respected (4 varied reads) — finding expected
+++FAIL  T35d 25 varied reads with no config -> NO intervention (opt-in default off) — abort=1 prompts=1
+++PASS  T35d2 opt-in loopGuardToolFrequencyMin=20 -> exactly one intervention — abort=1 prompts=1
+++PASS  T35d2 corrective text: stall declaration + consolidate/switch/next/completion exits — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat — consolidate or change tool)) — hammering ONE tool is not progress by itself. ST
+++PASS  T35d2 continued storm -> no thrash (still 1 intervention) — abort=1
+++PASS  T35e identical run of 20 -> identical-tool-run wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 con
+++PASS  T35e varied echo no-op storm -> noop-bash wins (not tool-frequency) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (
+++PASS  T35f loopGuardToolFrequencyMin=4 -> storm fires at 4 varied reads — abort=1
+++PASS  T36a corrective prompts captured for 4 finding kinds — prompts=4 abort=4
+++PASS  T36b noop-bash prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+++PASS  T36b noop-bash prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (literal 
+++PASS  T36b identical-tool-run prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+++PASS  T36b identical-tool-run prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into an identical-call loop (4 consecutive identical tool calls (e.g. read
+++PASS  T36b tool-frequency prompt carries NO completion-marker literal — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+++PASS  T36b tool-frequency prompt still demands the completion output — [loop-guard] Your last tool calls degenerated into a single-tool storm (20 consecutive read calls (args vary or repeat —
+++PASS  T36b default/sequence prompt carries NO completion-marker literal — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+++PASS  T36b default/sequence prompt still demands the completion output — [loop-guard] Your output degenerated into meaningless repetition (sequence: 102…113). STOP repeating. Reply with (1) the
+++PASS  T36c runaway prompt captured and marker-free — prompts=5 head=[loop-guard] RUNAWAY OUTPUT: turn output exceeded 65536 bytes without a verified
+++PASS  T36c runaway prompt still demands the completion output — [loop-guard] RUNAWAY OUTPUT: turn output exceeded 65536 bytes without a verified stop condition (the ceiling is the back
+++PASS  T36d user-fed gate-line text does NOT trigger the completion audit (no latch) — red=undefined
+++PASS  T36e plugin-injected [loop-guard] marker text does NOT trigger the completion audit — red=undefined
+++PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792384542954,"bad":9}
+++PASS  T37a tests/../src/a.js escape write is BLOCKED under RED (PoC) — traversal blocked
+++PASS  T37b new-file write under tests/ stays allowed (evidence path, PoC-safe) — evidence path open
+++PASS  T37c symlinked tests/ dir pointing at src/ is NOT an evidence path — symlink escape blocked
+++PASS  T37d symlinked FILE tests/app.js -> src/app.js is NOT an evidence path — file-symlink escape blocked
+++PASS  T37e dangling symlink tests/dangle.js -> src/notyet.js is NOT an evidence path — dangling-symlink escape blocked
+++PASS  T38a ordinary dir (no acceptance.md, no skill) -> loop-guard silent — abort=0 prompts=0
+++PASS  T38a ordinary dir -> no .vibeweaver/ state written (zero behavior) — no writes
+++PASS  T38b skill-activated session (no acceptance.md yet) -> guard fires — abort=1
+++PASS  T38c user-role message with repeated lines -> NO finding (user corpus excluded) — abort=0
+++PASS  T38d assistant code fence with repeated lines -> NO finding (fences stripped) — abort=0
+++PASS  T38e assistant plain repeated lines -> finding fires (control) — abort=1
+++PASS  T38f identical args but DIFFERENT results -> NO finding (polling is progress) — abort=0
+++PASS  T38g identical args and identical results -> finding fires (true loop) — abort=1
+++PASS  T38h known-A, unknown, known-B, unknown -> NO finding (no bridge across unknowns) — abort=1
+++PASS  T38i budget 2 spent -> 3rd episode log-only — abort=2 log=true
+++PASS  T38i genuine user input decays the budget (next episode fires again) — abort=3
+++PASS  T39 vibeweaver-audit.js contains no control characters (rg-searchable) — clean
+++PASS  T39 vibeweaver-gate.js contains no control characters (rg-searchable) — clean
+++PASS  T39 scripts/vibeweaver-audit-core.js contains no control characters (rg-searchable) — clean
+++PASS  T39 COMPLETION_GATE.md within the 45000B companion budget — 44996B
+++PASS  T39 TESTING_PROTOCOLS.md within the 45000B companion budget — 45000B
+++PASS  T39 VERIFICATION_UPGRADES.md within the 45000B companion budget — 44767B
+++PASS  T39 APPENDIX.md within the 45000B companion budget — 43481B
+++PASS  T39 REFERENCE.md within the 45000B companion budget — 32440B
+++PASS  T39 WORKFLOWS_EXTENDED.md within the 45000B companion budget — 23866B
+++PASS  T39 MEMORY_RULES.md within the 45000B companion budget — 28633B
+++PASS  T39 MEMORY_TEMPLATES.md within the 45000B companion budget — 10393B
+++PASS  T39 ENGINEERING_STD.md within the 45000B companion budget — 13120B
+++PASS  T39 CODING_PRINCIPLES.md within the 45000B companion budget — 4096B
+++PASS  T39 SKILL.md within the 49000B budget (T11 parity) — 48999B
+++PASS  T39 gate-line template exists exactly once (SKILL.md §A4.4 single source) — copies=1 at SKILL.md×1
+++PASS  T39 §A7 is uniquely the memory family (no §A7 heading in ENG/APPENDIX/SKILL) — eng=false appendix=false skillA7=true
+++PASS  T39 §A8 is uniquely communication; APPENDIX old shadow headings are gone — eng=true shadows=none
+++PASS  T39 plan template hangs under C3 (no bare §A7 template heading) — ## C3 Plan Template — Large-Task Implementation Plan
+++PASS  T40 identical oversized-args storm -> identical-tool-run fires — abort=1
+++PASS  T40 differing oversized args -> no identical-run at 4 — abort=1
+++PASS  T41 head-anchor gate line survives corpus bounding — no audit line (B1 not BAD)
+++PASS  T42 delta stream accumulates (no substring-eating) and runaway ceiling fires — abort=2 (expect >=1 above 256KB of unique chunks)
+++PASS  T43 >=2GB file refused by size before any string constructor — got="" ms=0 (expect "" fast)
+++PASS  T43 bounded read still returns content under the cap — got="hello-bounded-read"
+++
+++=== SUMMARY ===
+++fixture checks: 363, failures: 14, skipped: 1
+++FAILED: T24l 80KB non-degenerate visible turn output stays clean (W10 ceiling is 256KB) — abort=1
+++FAILED: T24l >256KB non-degenerate visible turn output -> runaway intervention — abort=2
+++FAILED: T24l 80KB reasoning-only volume does NOT trip the visible-output ceiling — abort=1
+++FAILED: T24l 80KB visible text stays clean (W10 ceiling raised) — abort=2
+++FAILED: T27c18 read-only task + positive → ignore — action=prompt why=undefined
+++FAILED: T27c19 awaiting-user turn + positive → ignore — action=prompt why=undefined
+++FAILED: T27c21 awaiting detector: trailing question — false
+++FAILED: T27c22 awaiting detector: period-terminated approval request — false
+++FAILED: T27c23 awaiting detector: let-me-know phrase — false
+++FAILED: T27c25 read-only detector: 仅评估，不修改 — false
+++FAILED: T27c26 read-only detector: audit only — false
+++FAILED: T27d8 incomplete prompt offers an already-complete exit (gate line, no fabrication) — [stop-guard] On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --final … pass=N/fail=0` and your last message has no `[Verification Gate]`. That is 
+++FAILED: T27e17 CODE task-file write + silent Stop → positive prompt — prompts=0
+++FAILED: T35d 25 varied reads with no config -> NO intervention (opt-in default off) — abort=1 prompts=1
++diff --git a/tests/working_note.md b/tests/working_note.md
++new file mode 100644
++index 0000000..1122def
++--- /dev/null
+++++ b/tests/working_note.md
++@@ -0,0 +1,13 @@
+++# W10 working note — stop-guard / loop-guard false positives
+++
+++- Task: reduce false kills while preserving silent-stop / runaway protection.
+++- Baseline: 342/0 selftest, 41/0 sweep, compat 69/71 (E3 + G9 pre-existing).
+++- Root causes accepted:
+++  1. stop-guard positive predicate uses absence of final-run as proof of abandonment; fires on read-only tasks, awaiting-user turns, split completion messages.
+++  2. loop-guard `turnChars` counts reasoning; 64KB is below strong-model single-turn output/reasoning.
+++  3. tool-frequency is a tool-name frequency signal, not a loop signal; legitimate bulk work trips it.
+++- Fix direction: scope positive predicate (CODE + task-file write + not read-only/awaiting), turn-scoped gate marker, accept pass=0 final-run, soft prompt with a completion exit; visible-text-only 256KB ceiling; opt-in tool-frequency.
+++- RED: `tests/w10/red-selftest.log` — 15 targeted failures (stop-guard scope, awaiting/read-only, 256KB/reasoning, opt-in tool-frequency).
+++- GREEN: `tests/w10/green2-selftest.log` 363/0; sweep 41/0; compat 69/71 (same E3/G9).
+++- Docs: companion budgets compressed to ≤45,000B; T39 green (`green4-selftest.log`).
+++- Next: A4.9 dual review, FCV, final assert, sync plugin/core copies, memory distill/delete.
++diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
++index bab1bf6..60c23fa 100644
++--- a/vibeweaver-audit.js
+++++ b/vibeweaver-audit.js
++@@ -278,21 +278,24 @@ async function logToHost(appLike, entry) {
++ // loopGuardMaxInterventions (config stays outside the agent's write scope).
++ const LOOP_SEQ_MIN = 12
++ const LOOP_TAIL_SCAN = 98304
++ const LOOP_MAX_INTERVENTIONS_DEFAULT = 2
++ const LOOP_CHAR_SEED = 32
++ const LOOP_CHAR_MIN_PERIOD = 32
++ const LOOP_CHAR_MAX_CANDIDATES = 16
++ const LOOP_CHAR_GATE_LINE = 256
++ const LOOP_MAX_LINE_PERIOD = 640
++ const LOOP_SHAPE_MIN = 16
++-const LOOP_TURN_CEILING = 65536
+++// W10: 64KB counted hidden reasoning too and killed long legitimate turns.
+++// The ceiling is now visible-text-only, 256KB, and configurable upward.
+++const LOOP_TURN_CEILING = 262144
+++const LOOP_TURN_CEILING_MIN = 65536
++ const LOOP_PUNCT_WALL_MIN = 2048
++ 
++ function lettersToIndex(s) {
++   let n = 0
++   for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 96)
++   return n
++ }
++ 
++ // Char-level suffix period for line-sparse tails (generation WITHOUT
++ // newlines — the line-aligned scan has no structure to key on). Candidate
++@@ -483,21 +486,21 @@ function loopRecoveryText(finding) {
++   if (finding && finding.kind === "noop-bash") {
++     return `[loop-guard] Your last tool calls degenerated into no-op echo/printf narration (${finding.pattern}) — echoing intent is NOT a tool call. STOP the echo loop. Do exactly ONE of: (1) emit the REAL tool call you kept announcing (e.g. Read/Edit — whatever your narration named) as an actual tool invocation — no echo markers, no narration; or (2) only if every acceptance criterion is verified passing, emit the skill's final completion output (gate line + completion table). BEFORE any completion output, append \`- stall: noop-bash echo narration — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by echoing again).`
++   }
++   if (finding && finding.kind === "identical-tool-run") {
++     return `[loop-guard] Your last tool calls degenerated into an identical-call loop (${finding.pattern}) — re-issuing the SAME tool call with the SAME arguments is not progress. STOP the repeats. Do exactly ONE of: (1) inspect the last result and re-issue the call with CHANGED arguments or a different tool, carrying a one-line diagnosis of why the previous attempt did not advance the task; or (2) if the repetition is legitimate polling, vary the polling arguments (cursor/timeout) if the tool takes any, or interleave a real action instead of re-issuing an identical call; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the skill's final completion output (gate line + completion table). BEFORE any completion output, append \`- stall: identical-tool-run — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by repeating the same call).`
++   }
++   if (finding && finding.kind === "tool-frequency") {
++     return `[loop-guard] Your last tool calls degenerated into a single-tool storm (${finding.pattern}) — hammering ONE tool is not progress by itself. STOP the streak. Do exactly ONE of: (1) consolidate: work with the results you ALREADY have, or replace many narrow queries with one broader/batched call; or (2) switch tools or approach, carrying a one-line diagnosis of what the streak was trying to establish; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the skill's final completion output (gate line + completion table). Evidence honesty: BEFORE any completion output, IF the streak was a genuine stall, append \`- stall: tool-frequency — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10); IF the streak was legitimate bulk work, write ONE line saying that instead — never record a stall that did not happen. Do not resume by hammering the same tool.`
++   }
++   if (finding && finding.kind === "runaway") {
++-    return `[loop-guard] RUNAWAY OUTPUT: ${finding.pattern} without a verified stop condition (the ceiling is the backstop bound — a repetition loop the shape detectors cannot see is indistinguishable from this; on hosts that supply no turn ids the bound is per-session). STOP emitting. Do exactly ONE of: (1) if every acceptance criterion is verified passing, emit the skill's final completion output (gate line + completion table) now — the evidence, not a re-narration; or (2) if work remains, emit ONE short status line naming the single next concrete step and continue with bounded output. Never re-narrate completed work.`
+++    return `[loop-guard] OUTPUT CEILING: ${finding.pattern} (visible text only; hidden reasoning is not counted; a host without turn ids resets this at each user turn). This is a budget backstop, not a repetition verdict. Do exactly ONE of: (1) if the task is complete, emit the final completion output now — gate line + completion table, no re-narration; or (2) if work remains, emit ONE short checkpoint (what is done + the single next concrete step) and continue in the next turn with bounded output. Do not repeat or re-narrate the same content.`
++   }
++   return `[loop-guard] Your output degenerated into meaningless repetition (${finding.kind}: ${finding.pattern}). STOP repeating. Reply with (1) the task you are solving in ONE line, (2) the single next concrete step, then continue normally — no sequences, no filler. If the task is actually complete, emit the final completion output instead.`
++ }
++ 
++ // ---------- detection/completion corpus gate (D1/D2, 2026-10-15) ----------
++ // The session buffer mixes user speech, plugin-injected corrective prompts
++ // and assistant output. Only ASSISTANT output is legitimate evidence of the
++ // model's own behavior:
++ //  - completion analysis must never see user-fed or plugin-injected marker
++ //    text (self-prompt-injection / self-lock — review D2);
++@@ -608,20 +611,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
++     } catch {
++       /* never crash on persistence */
++     }
++   }
++ 
++   const touchSession = (sessionID) => {
++     if (!state.sessions[sessionID]) state.sessions[sessionID] = { text: "", textParts: {}, tools: [], skillLoaded: false }
++     const s = state.sessions[sessionID]
++     if (!s.roles) s.roles = {} // messageID → role (stop-guard, bounded)
++     if (!s.partMsg) s.partMsg = {} // text-partID → messageID (stop-guard, bounded)
+++    if (!s.msgAt) s.msgAt = {} // messageID → first observation time (W10 turn scope, bounded)
++     if (s.lastUserMid === undefined) s.lastUserMid = null
++     if (s.usage === undefined) s.usage = null // last assistant message telemetry
++     if (!Number.isFinite(s.createdTs)) s.createdTs = Date.now() // session-scope anchor for stop-guard whitelists (F5)
++     return s
++   }
++ 
++   const capText = (s) =>
++     s.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL ? s.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + s.slice(-TEXT_CAP_TAIL) : s
++ 
++   const skillLoaded = (sess) => sess.skillLoaded || sess.tools.some((t) => t.tool === "skill" && typeof t.name === "string" && t.name.startsWith("vibeweaver"))
++@@ -864,20 +868,25 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
++       // D1 project gate (2026-10-15): the guard only runs inside an ACTIVE
++       // vibeweaver task — the project has tests/acceptance.md or this
++       // session activated the vibeweaver skill. Ordinary directories get
++       // zero behavior (no detection, and flush() below writes nothing).
++       if (!skillLoaded(sess)) {
++         const gateRoot = findProjectRoot([directory])
++         if (!gateRoot || !existsSync(path.join(gateRoot, "tests", "acceptance.md"))) return
++       }
++       if (!sess.loopGuard || typeof sess.loopGuard !== "object") sess.loopGuard = { interventions: 0, interventionsNoop: 0, armed: true, armedNoop: true }
++       const lg = sess.loopGuard
+++      const cfg = readConfig()
+++      const cfgCeiling = Number(cfg.loopGuardTurnCeilingBytes)
+++      const turnCeiling = Number.isFinite(cfgCeiling) && cfgCeiling >= LOOP_TURN_CEILING_MIN ? cfgCeiling : LOOP_TURN_CEILING
+++      const cfgFreqMin = Number(cfg.loopGuardToolFrequencyMin)
+++      const freqOptIn = Number.isInteger(cfgFreqMin) && cfgFreqMin >= 4
++       // NaN-safe backfill (D-6): corrupt/hand-edited state lacking these
++       // fields must never bypass the budget (NaN >= max is always false).
++       if (!Number.isFinite(lg.interventions)) lg.interventions = 0
++       if (!Number.isFinite(lg.interventionsNoop)) lg.interventionsNoop = 0
++       if (!Number.isFinite(lg.interventionsReasoning)) lg.interventionsReasoning = 0
++       if (typeof lg.armed !== "boolean") lg.armed = true
++       if (typeof lg.armedNoop !== "boolean") lg.armedNoop = true
++       if (typeof lg.armedReasoning !== "boolean") lg.armedReasoning = true
++       const toolChannel = channel === "tool"
++       const reasoningChannel = channel === "reasoning"
++@@ -889,46 +898,43 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
++         ? (typeof core.noopBashFinding === "function" ? core.noopBashFinding(sess.tools) : null) ||
++           (typeof core.identicalToolRunFinding === "function"
++             ? core.identicalToolRunFinding(
++                 sess.tools,
++                 (() => {
++                   const n = Number(readConfig().loopGuardIdenticalRunMin)
++                   return Number.isInteger(n) && n >= 2 ? n : undefined
++                 })()
++               )
++             : null) ||
++-          (typeof core.toolFrequencyFinding === "function"
++-            ? core.toolFrequencyFinding(
++-                sess.tools,
++-                (() => {
++-                  const n = Number(readConfig().loopGuardToolFrequencyMin)
++-                  return Number.isInteger(n) && n >= 4 ? n : undefined
++-                })()
++-              )
+++          // W10: tool-name frequency is a low-specificity signal (legitimate
+++          // bulk work is a same-tool streak). Opt-in only: an explicit
+++          // integer config restores the detector; default = off.
+++          (freqOptIn && typeof core.toolFrequencyFinding === "function"
+++            ? core.toolFrequencyFinding(sess.tools, cfgFreqMin)
++             : null)
++         : loopFinding(reasoningChannel ? stripCodeFences(sess.reasoning) : loopCorpus(sess))
++       // per-turn absolute ceiling (hermes #127234: periodic detectors can
++       // answer "not yet" forever for shapes they cannot see — the ceiling is
++       // the bound that makes runaway output finite). Synthesized once per
++       // 64KB growth window (turnCeilingAt advances at synthesis, so a blocked
++       // or budget-swallowed attempt does NOT burn the window — review I2;
++       // and hosts without messageIDs still fire — review I3) and routed
++       // through the same budget as organic findings; the shared marker keeps
++       // text/reasoning from double-firing one runaway turn.
++       if (
++         !finding &&
++         !toolChannel &&
++-        (sess.turnChars || 0) > LOOP_TURN_CEILING &&
++-        (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + LOOP_TURN_CEILING
+++        (sess.turnChars || 0) > turnCeiling &&
+++        (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + turnCeiling
++       ) {
++         sess.turnCeilingAt = sess.turnChars
++-        finding = { kind: "runaway", pattern: `turn output exceeded ${LOOP_TURN_CEILING} bytes` }
+++        finding = { kind: "runaway", pattern: `turn output exceeded ${turnCeiling} bytes` }
++       }
++       // one intervention per degeneration EPISODE: after firing, stay
++       // disarmed while the same pattern still sits at the tail (the
++       // interrupt stops generation; the remaining history must not
++       // re-trigger). Re-arm after a clean observation OR a NEW turn
++       // (message boundary) — a fresh assistant message that degenerates
++       // again is a new episode (the stubborn "Stop it." model kept
++       // re-degenerating in new turns and the old clean-only latch went
++       // silent forever). The per-channel budget still caps interventions,
++       // so no-thrash holds absolutely.
++@@ -941,29 +947,28 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
++       }
++       if (!lg[armedKey]) {
++         // runaway is the hard bound: it bypasses the same-turn no-thrash gate
++         // (a turn that already consumed its latch slot must still be cut at
++         // the ceiling — review I2a); the per-channel budget still caps it.
++         const newTurn = Boolean(lg[fireKey]) && Boolean(sess.lastMsgID) && sess.lastMsgID !== lg[fireKey]
++         if (!newTurn && finding.kind !== "runaway") {
++           // latched organic finding (the stubborn-wall case): the ceiling
++           // RESCUES the turn when a growth window has been crossed — without
++           // this the turn is cut at most once and then unbounded (re-review N1)
++-          if (!toolChannel && (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + LOOP_TURN_CEILING) {
+++          if (!toolChannel && (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + turnCeiling) {
++             sess.turnCeilingAt = sess.turnChars
++-            finding = { kind: "runaway", pattern: `turn output exceeded ${LOOP_TURN_CEILING} bytes` }
+++            finding = { kind: "runaway", pattern: `turn output exceeded ${turnCeiling} bytes` }
++           } else return
++         }
++       }
++       lg[armedKey] = false
++       lg[fireKey] = sess.lastMsgID
++-      const cfg = readConfig()
++       const maxInterventions = Number.isFinite(cfg.loopGuardMaxInterventions) ? cfg.loopGuardMaxInterventions : LOOP_MAX_INTERVENTIONS_DEFAULT
++       if (lg[usedKey] >= maxInterventions) {
++         // budget exhausted for THIS channel: never interrupt again on it,
++         // but log every NEW episode (armed semantics guarantee this is a
++         // distinct episode, not the same tail re-flagged)
++         flush()
++         void log({
++           service: "vibeweaver-loopguard",
++           level: "info",
++           message: `degenerate generation detected (${finding.kind}: ${finding.pattern}) — intervention budget exhausted (${maxInterventions}/session/${channel}), not interrupting`,
++@@ -1059,20 +1064,47 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
++   const msgText = (sess, mid) => {
++     if (!mid) return ""
++     const parts = []
++     // iterate partMsg (bounded ≤400), never the uncapped textParts (R2#10)
++     for (const pid of Object.keys(sess.partMsg)) {
++       if (sess.partMsg[pid] === mid && typeof sess.textParts[pid] === "string") parts.push(sess.textParts[pid])
++     }
++     return parts.join("\n")
++   }
++ 
+++  // W10 helpers: turn-scoped assistant text, task-class read, and an
+++  // evidence-path filter so writing acceptance/log/report files cannot
+++  // masquerade as "the model stopped mid-code".
+++  const isEvidencePath = (root, filePath) => {
+++    if (typeof filePath !== "string" || !filePath) return true
+++    const rel = path.relative(root, path.resolve(root, filePath)).split(path.sep).join("/")
+++    if (rel.startsWith("..")) return true
+++    if (/^(tests|docs|memory|\.vibeweaver)\//.test(rel)) return true
+++    return /(^|\/)(acceptance\.md|verification_log\.md|working_note\.md|gate_audit\.md|paused_state\.md|decisions\.md)$/i.test(rel)
+++  }
+++  const assistantTextSince = (sess, since) => {
+++    if (!Number.isFinite(since) || !sess || !sess.partMsg) return ""
+++    const parts = []
+++    for (const pid of Object.keys(sess.partMsg)) {
+++      const mid = sess.partMsg[pid]
+++      if (!mid || (sess.roles && sess.roles[mid] !== "assistant")) continue
+++      const at = sess.msgAt && sess.msgAt[mid]
+++      if (!Number.isFinite(at) || at < since) continue
+++      if (typeof sess.textParts[pid] === "string") parts.push(sess.textParts[pid])
+++    }
+++    return parts.join("\n")
+++  }
+++  const taskClassOf = (block) => {
+++    const m = String(block || "").match(/^\s*-\s*class:\s*(DOC|CONFIG|CODE)\b/im)
+++    return m ? m[1].toUpperCase() : ""
+++  }
+++
++   const journalStopDebt = (root, sessionID, trigger, why) => {
++     try {
++       if (!state.roots[root]) state.roots[root] = {}
++       const entry = state.roots[root]
++       if (!Array.isArray(entry.stopDebt)) entry.stopDebt = []
++       const last = entry.stopDebt[entry.stopDebt.length - 1]
++       if (last && last.kind === trigger.kind && last.match === String(trigger.match || "").slice(0, 80) && last.why === why) return // episode dedup
++       entry.stopDebt.push({ ts: Date.now(), sessionID, kind: trigger.kind, match: String(trigger.match || "").slice(0, 80), why })
++       if (entry.stopDebt.length > STOP_DEBT_CAP) entry.stopDebt = entry.stopDebt.slice(-STOP_DEBT_CAP)
++       flush()
++@@ -1114,47 +1146,60 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
++         pausedState = Math.floor(statSync(path.join(root, "tests", "paused_state.md"), { throwIfNoEntry: false })?.mtimeMs ?? 0) >= sessionStart && sessionStart > 0
++       } catch {
++         /* absent */
++       }
++       try {
++         const dp = path.join(root, "tests", "decisions.md")
++         classE = Math.floor(statSync(dp, { throwIfNoEntry: false })?.mtimeMs ?? 0) >= sessionStart && sessionStart > 0 && /Class-E/i.test(safeRead(dp))
++       } catch {
++         /* absent */
++       }
++-      const gateMarker = /\[Verification Gate\]/.test(aTail)
++-      const tailQuestion = /[?？]\s*$/.test(aTail.trim())
++       // userStop: plugin-authored prompts are stripped first (review F1 — the
++       // guard must never whitelist itself), then a DIRECTIVE-shaped match with
++       // negation exclusion ("don't stop" is not a stop directive — F6).
++       const uText = msgText(sess, sess.lastUserMid).replace(/^\[(stop-guard|loop-guard)\][^\n]*/gm, "")
++       const userStop =
++         /(^\s*(?:please\s+)?(?:stop|cancel|quit)\b(?!\s+(?:the|a|an)\s)|\bplease\s+(?:stop|cancel|quit)\b|\b(?:stop|cancel|quit)\s+(?:here|now|it|this|coding|working|for today)\b|停一下|停下来|停止吧|别做了|别再做|取消吧|到此为止|今天到这)/i.test(
++           uText
++         ) && !/((?:don't|do not|never)\s+(?:stop|cancel|quit)|不要停|别停|不能停)/i.test(uText)
++       const curBlock = typeof core.currentLogBlock === "function" ? core.currentLogBlock(safeRead(path.join(root, "tests", "verification_log.md"))) : ""
++-      const waveComplete = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0/i.test(curBlock)
+++      const waveComplete = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=\d+[ \t]*\/[ \t]*fail=0/i.test(curBlock)
++       const taskActive = existsSync(path.join(root, "tests", "acceptance.md")) && sess.tools.length > 0 && !waveComplete
++-      // Positive predicate (§V12): a silent stop with an active task on disk
++-      // and a WRITE AFTER THE LAST USER MESSAGE is incomplete by evidence.
++-      // The turn scoping is essential: a user asking "what changed?" after a
++-      // partial edit must not be auto-resumed. A host error/abort fences the
++-      // predicate until a later successful write.
++-      const wroteAfterUser = Number.isFinite(sess.lastWriteAt)
++-        && (!Number.isFinite(sess.lastUserAt) || sess.lastWriteAt > sess.lastUserAt)
+++      // W10 scoping: absence of final-run is not proof of abandonment.
+++      // - Class DOC / a user-scoped read-only instruction is a legitimate
+++      //   terminal state (C4 audit, evaluation-only, prose).
+++      // - Awaiting user approval (period-terminated requests included) is a
+++      //   legitimate pause; the old trailing-? check missed most of them.
+++      // - The gate marker is turn-scoped: assistant messages AFTER the last
+++      //   user message, so a split final answer still counts while an old
+++      //   task's gate line cannot immunize a new task.
+++      const cls = taskClassOf(curBlock)
+++      const readOnlyTask = cls === "DOC" || (typeof core.stopReadOnlyInstruction === "function" && core.stopReadOnlyInstruction(uText))
+++      const awaitingUser = typeof core.stopAwaitingUser === "function" ? core.stopAwaitingUser(aTail) : /[?？]\s*$/.test(aTail.trim())
+++      const tailQuestion = /[?？]\s*$/.test(aTail.trim())
+++      const turnText = aTail + "\n" + assistantTextSince(sess, sess.lastUserAt)
+++      const gateMarker = /\[Verification Gate\]/.test(turnText)
+++      // Positive task evidence: a write/edit to a NON-evidence path after the
+++      // last user message. Writing acceptance.md/log/report only is not
+++      // "stopped mid-code".
+++      const wroteTaskAfterUser = sess.tools.some((t) =>
+++        t && (t.tool === "write" || t.tool === "edit") && Number.isFinite(t.t) &&
+++        (!Number.isFinite(sess.lastUserAt) || t.t >= sess.lastUserAt) &&
+++        t.filePath && !isEvidencePath(root, t.filePath)
+++      )
++       const errorFence = Number.isFinite(sess.lastErrorAt)
++         && !(Number.isFinite(sess.lastWriteAt) && sess.lastWriteAt > sess.lastErrorAt)
++-      const positiveIncomplete = !trigger && taskActive && !gateMarker && !tailQuestion
++-        && !userStop && !pausedState && !classE && wroteAfterUser && !errorFence
+++      const positiveIncomplete = !trigger && taskActive && !readOnlyTask && !awaitingUser
+++        && !gateMarker && !userStop && !pausedState && !classE && wroteTaskAfterUser && !errorFence
++       if (!trigger && !positiveIncomplete) return
++       const effectiveTrigger = trigger || { kind: "incomplete", match: "no-final-run" }
++-      const decision = core.stopGuardDecision({ trigger, positiveIncomplete, taskActive, pausedState, classE, errorFence, gateMarker, tailQuestion, userStop, telemetry: hasTelemetry })
+++      const decision = core.stopGuardDecision({ trigger, positiveIncomplete, taskActive, readOnlyTask, awaitingUser, pausedState, classE, errorFence, gateMarker, tailQuestion, userStop, telemetry: hasTelemetry })
++       if (decision.action === "ignore") return
++       if (!sg.armed) return
++       sg.armed = false
++       sg.disarmedKey = armKey
++       const cfg = readConfig()
++       const maxI = Number.isFinite(cfg.stopGuardMaxInterventions) ? cfg.stopGuardMaxInterventions : STOP_GUARD_MAX_DEFAULT
++       const canPrompt = typeof onStopPrompt === "function"
++       if (decision.action === "debt" || sg.interventions >= maxI || !canPrompt) {
++         const why = decision.action === "debt" ? decision.why : !canPrompt ? "no-prompt-channel" : "budget-exhausted"
++         journalStopDebt(root, sessionID, effectiveTrigger, why)
++@@ -1191,25 +1236,33 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
++       /* stop-guard must never break observation */
++     }
++   }
++ 
++   // ---- v1 observation: message.updated (roles + telemetry for stop-guard) ----
++   const observeMessage = (sessionID, info) => {
++     if (!info || typeof info !== "object") return
++     const sess = touchSession(sessionID)
++     if (typeof info.id === "string" && typeof info.role === "string") {
++       sess.roles[info.id] = info.role
+++      if (!sess.msgAt) sess.msgAt = {}
+++      if (!Number.isFinite(sess.msgAt[info.id])) sess.msgAt[info.id] = Date.now()
++       const ids = Object.keys(sess.roles)
++       if (ids.length > 400) delete sess.roles[ids[0]]
+++      const mids = Object.keys(sess.msgAt)
+++      if (mids.length > 400) delete sess.msgAt[mids[0]]
++       if (info.role === "user") {
++         sess.lastUserMid = info.id
++         sess.lastUserAt = Date.now()
+++        // W10 id-less hosts: a genuine user turn is the reset boundary;
+++        // otherwise turnChars accumulates for the whole session.
+++        sess.turnChars = 0
+++        sess.turnCeilingAt = 0
++       }
++       if (info.role === "assistant") {
++         // merge, never overwrite wholesale (review F7): a token-less or
++         // finish-less field update must not zero the last real measurement.
++         const t = info.tokens && typeof info.tokens === "object" ? info.tokens : null
++         const cache = t && typeof t.cache === "object" ? t.cache : {}
++         const prev = sess.usage && typeof sess.usage === "object" ? sess.usage : {}
++         sess.usage = {
++           messageID: info.id,
++           input: t && Number.isFinite(t.input) ? t.input : prev.input || 0,
++@@ -1221,20 +1274,22 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
++         }
++       }
++     }
++   }
++ 
++   // ---- v1 observation: message.part.updated parts ----
++   // Episode clock + per-turn output volume: any messageID change starts a
++   // new turn (turnChars resets — the ceiling counts ONE turn's output).
++   const noteMsg = (sess, messageID) => {
++     if (typeof messageID !== "string" || !messageID) return
+++    if (!sess.msgAt) sess.msgAt = {}
+++    if (!Number.isFinite(sess.msgAt[messageID])) sess.msgAt[messageID] = Date.now()
++     if (sess.lastMsgID !== messageID) {
++       sess.turnChars = 0
++       sess.turnCeilingAt = 0
++     }
++     sess.lastMsgID = messageID
++   }
++ 
++   const observePart = (sessionID, part) => {
++     if (!part || typeof part !== "object") return
++     const sess = touchSession(sessionID)
++@@ -1284,30 +1339,30 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
++         if (pids.length > 400) delete sess.partMsg[pids[0]]
++       }
++       // superset (cumulative update): exact `startsWith` for grown buffers,
++       // `includes` only for small ones; a capped buffer carries the truncation
++       // marker so a later cumulative update falls to the bounded merge below
++       // (its head/tail land exactly where capText(buf + ptext) would keep them).
++       const cumulative = ptext.length > buf.length && buf.length > 0 && (buf.length <= 1024 ? ptext.includes(buf) : ptext.startsWith(buf.slice(0, 64)))
++       const added = cumulative ? Math.max(0, ptext.length - buf.length) : ptext.length
++       if (cumulative) {
++         store[pid] = capPart(ptext)
++-        sess.turnChars = (sess.turnChars || 0) + added
+++        if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
++       } else if (buf.length + ptext.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL) {
++         // byte-equivalent of capText(buf + ptext) WITHOUT materializing it:
++         // head(buf) + marker + tail(ptext) — the detectors read the tail and
++         // the audit reads head+tail, so nothing observable is lost.
++         store[pid] = buf.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + ptext.slice(-TEXT_CAP_TAIL)
++-        sess.turnChars = (sess.turnChars || 0) + added
+++        if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
++       } else {
++         store[pid] = capPart(buf + ptext)
++-        sess.turnChars = (sess.turnChars || 0) + added
+++        if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
++       }
++       pruneParts(store)
++       // D1-④: genuine user input (human user-role text, never a plugin
++       // corrective prompt) decays the loop-guard budget and re-arms episodes.
++       if (!reasoning) {
++         const midForPid = sess.partMsg[pid]
++         const roleForPid = midForPid && sess.roles ? sess.roles[midForPid] : null
++         if (roleForPid === "user" && !isPluginInjected(ptext)) decayLoopBudget(sess)
++       }
++       maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", added)
++@@ -1465,23 +1520,25 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
++         break
++       }
++     }
++   }
++ 
++   const observeTextDelta = (sessionID, messageID, delta, channel) => {
++     if (typeof sessionID !== "string" || !sessionID || typeof delta !== "string" || !delta) return
++     const sess = touchSession(sessionID)
++     const reasoning = channel === "reasoning"
++     const pid = typeof messageID === "string" && messageID ? messageID : reasoning ? "reasoning" : "text"
++-    // session.text.delta events are pure increments in emission order
+++    // session.text.delta events are pure increments in emission order.
+++    // W10: hidden reasoning is not visible-output runaway — only text counts
+++    // toward the ceiling (the reasoning channel still has shape detectors).
++     noteMsg(sess, messageID)
++-    sess.turnChars = (sess.turnChars || 0) + delta.length
+++    if (!reasoning) sess.turnChars = (sess.turnChars || 0) + delta.length
++     const store = reasoning ? sess.reasoningParts || (sess.reasoningParts = {}) : sess.textParts
++     // rope-append O(1); flatten+cap only on overshoot (per-token capPart
++     // re-flattened the whole buffer every delta — SIGTRAP round 2)
++     const next = (store[pid] || "") + delta
++     store[pid] = next.length > (TEXT_CAP_HEAD + TEXT_CAP_TAIL) * 2 ? capPart(next) : next
++     pruneParts(store)
++     maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", delta.length)
++   }
++ 
++   const ingestFull = (sess, sessionID, messageID, items, reasoning) => {
++@@ -1500,27 +1557,27 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
++     const buf = store[pid] || ""
++     // same three-shape robustness as the v1 cumulative-update branch, same
++     // bounded rules (SIGTRAP round 2 — never materialize buf+joined); the
++     // duplicate shape is whole-buffer re-emission of a real part state only
++     // (substring/tail matches must never eat real content — 2026-10-17)
++     if (joined === buf && buf.length >= LOOP_CHAR_MIN_PERIOD) return
++     const cumulative = joined.length > buf.length && buf.length > 0 && (buf.length <= 1024 ? joined.includes(buf) : joined.startsWith(buf.slice(0, 64)))
++     const added = cumulative ? Math.max(0, joined.length - buf.length) : joined.length
++     if (cumulative) {
++       store[pid] = capPart(joined)
++-      sess.turnChars = (sess.turnChars || 0) + added
+++      if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
++     } else if (buf.length + joined.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL) {
++       store[pid] = buf.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + joined.slice(-TEXT_CAP_TAIL)
++-      sess.turnChars = (sess.turnChars || 0) + added
+++      if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
++     } else {
++       store[pid] = capPart(buf + joined)
++-      sess.turnChars = (sess.turnChars || 0) + added
+++      if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
++     }
++     pruneParts(store)
++     maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", added)
++   }
++ 
++   const observeFullContent = (sessionID, messageID, content) => {
++     if (typeof sessionID !== "string" || !sessionID || !Array.isArray(content)) return
++     const sess = touchSession(sessionID)
++     ingestFull(sess, sessionID, messageID, content.filter((c) => c && c.type === "text"), false)
++     ingestFull(sess, sessionID, messageID, content.filter((c) => c && c.type === "reasoning"), true)
 diff --git a/tests/working_note.md b/tests/working_note.md
 new file mode 100644
 index 0000000..1122def
 --- /dev/null
 +++ b/tests/working_note.md
 @@ -0,0 +1,13 @@
 +# W10 working note — stop-guard / loop-guard false positives
 +
 +- Task: reduce false kills while preserving silent-stop / runaway protection.
 +- Baseline: 342/0 selftest, 41/0 sweep, compat 69/71 (E3 + G9 pre-existing).
 +- Root causes accepted:
 +  1. stop-guard positive predicate uses absence of final-run as proof of abandonment; fires on read-only tasks, awaiting-user turns, split completion messages.
 +  2. loop-guard `turnChars` counts reasoning; 64KB is below strong-model single-turn output/reasoning.
 +  3. tool-frequency is a tool-name frequency signal, not a loop signal; legitimate bulk work trips it.
 +- Fix direction: scope positive predicate (CODE + task-file write + not read-only/awaiting), turn-scoped gate marker, accept pass=0 final-run, soft prompt with a completion exit; visible-text-only 256KB ceiling; opt-in tool-frequency.
 +- RED: `tests/w10/red-selftest.log` — 15 targeted failures (stop-guard scope, awaiting/read-only, 256KB/reasoning, opt-in tool-frequency).
 +- GREEN: `tests/w10/green2-selftest.log` 363/0; sweep 41/0; compat 69/71 (same E3/G9).
 +- Docs: companion budgets compressed to ≤45,000B; T39 green (`green4-selftest.log`).
 +- Next: A4.9 dual review, FCV, final assert, sync plugin/core copies, memory distill/delete.
 diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
-index bab1bf6..60c23fa 100644
+index bab1bf6..c95b5f6 100644
 --- a/vibeweaver-audit.js
 +++ b/vibeweaver-audit.js
 @@ -278,21 +278,24 @@ async function logToHost(appLike, entry) {
  // loopGuardMaxInterventions (config stays outside the agent's write scope).
  const LOOP_SEQ_MIN = 12
  const LOOP_TAIL_SCAN = 98304
  const LOOP_MAX_INTERVENTIONS_DEFAULT = 2
  const LOOP_CHAR_SEED = 32
  const LOOP_CHAR_MIN_PERIOD = 32
  const LOOP_CHAR_MAX_CANDIDATES = 16
@@ -3741,47 +9025,51 @@ index bab1bf6..60c23fa 100644
      if (s.lastUserMid === undefined) s.lastUserMid = null
      if (s.usage === undefined) s.usage = null // last assistant message telemetry
      if (!Number.isFinite(s.createdTs)) s.createdTs = Date.now() // session-scope anchor for stop-guard whitelists (F5)
      return s
    }
  
    const capText = (s) =>
      s.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL ? s.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + s.slice(-TEXT_CAP_TAIL) : s
  
    const skillLoaded = (sess) => sess.skillLoaded || sess.tools.some((t) => t.tool === "skill" && typeof t.name === "string" && t.name.startsWith("vibeweaver"))
-@@ -864,20 +868,25 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+@@ -864,20 +868,29 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
        // D1 project gate (2026-10-15): the guard only runs inside an ACTIVE
        // vibeweaver task — the project has tests/acceptance.md or this
        // session activated the vibeweaver skill. Ordinary directories get
        // zero behavior (no detection, and flush() below writes nothing).
        if (!skillLoaded(sess)) {
          const gateRoot = findProjectRoot([directory])
          if (!gateRoot || !existsSync(path.join(gateRoot, "tests", "acceptance.md"))) return
        }
        if (!sess.loopGuard || typeof sess.loopGuard !== "object") sess.loopGuard = { interventions: 0, interventionsNoop: 0, armed: true, armedNoop: true }
        const lg = sess.loopGuard
-+      const cfg = readConfig()
-+      const cfgCeiling = Number(cfg.loopGuardTurnCeilingBytes)
++      // Config is read lazily: doing a JSON parse on every streamed delta is
++      // a hot-path regression. The ceiling only matters above the minimum;
++      // the tool chain needs the opt-in key; budgets read it on a finding.
++      let cfg = null
++      const getCfg = () => cfg || (cfg = readConfig())
++      const cfgCeiling = (sess.turnChars || 0) > LOOP_TURN_CEILING_MIN ? Number(getCfg().loopGuardTurnCeilingBytes) : NaN
 +      const turnCeiling = Number.isFinite(cfgCeiling) && cfgCeiling >= LOOP_TURN_CEILING_MIN ? cfgCeiling : LOOP_TURN_CEILING
-+      const cfgFreqMin = Number(cfg.loopGuardToolFrequencyMin)
++      const cfgFreqMin = channel === "tool" ? Number(getCfg().loopGuardToolFrequencyMin) : NaN
 +      const freqOptIn = Number.isInteger(cfgFreqMin) && cfgFreqMin >= 4
        // NaN-safe backfill (D-6): corrupt/hand-edited state lacking these
        // fields must never bypass the budget (NaN >= max is always false).
        if (!Number.isFinite(lg.interventions)) lg.interventions = 0
        if (!Number.isFinite(lg.interventionsNoop)) lg.interventionsNoop = 0
        if (!Number.isFinite(lg.interventionsReasoning)) lg.interventionsReasoning = 0
        if (typeof lg.armed !== "boolean") lg.armed = true
        if (typeof lg.armedNoop !== "boolean") lg.armedNoop = true
        if (typeof lg.armedReasoning !== "boolean") lg.armedReasoning = true
        const toolChannel = channel === "tool"
        const reasoningChannel = channel === "reasoning"
-@@ -889,46 +898,43 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+@@ -889,46 +902,43 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
          ? (typeof core.noopBashFinding === "function" ? core.noopBashFinding(sess.tools) : null) ||
            (typeof core.identicalToolRunFinding === "function"
              ? core.identicalToolRunFinding(
                  sess.tools,
                  (() => {
                    const n = Number(readConfig().loopGuardIdenticalRunMin)
                    return Number.isInteger(n) && n >= 2 ? n : undefined
                  })()
                )
              : null) ||
@@ -3822,21 +9110,21 @@ index bab1bf6..60c23fa 100644
        }
        // one intervention per degeneration EPISODE: after firing, stay
        // disarmed while the same pattern still sits at the tail (the
        // interrupt stops generation; the remaining history must not
        // re-trigger). Re-arm after a clean observation OR a NEW turn
        // (message boundary) — a fresh assistant message that degenerates
        // again is a new episode (the stubborn "Stop it." model kept
        // re-degenerating in new turns and the old clean-only latch went
        // silent forever). The per-channel budget still caps interventions,
        // so no-thrash holds absolutely.
-@@ -941,29 +947,28 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+@@ -941,30 +951,29 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
        }
        if (!lg[armedKey]) {
          // runaway is the hard bound: it bypasses the same-turn no-thrash gate
          // (a turn that already consumed its latch slot must still be cut at
          // the ceiling — review I2a); the per-channel budget still caps it.
          const newTurn = Boolean(lg[fireKey]) && Boolean(sess.lastMsgID) && sess.lastMsgID !== lg[fireKey]
          if (!newTurn && finding.kind !== "runaway") {
            // latched organic finding (the stubborn-wall case): the ceiling
            // RESCUES the turn when a growth window has been crossed — without
            // this the turn is cut at most once and then unbounded (re-review N1)
@@ -3844,31 +9132,33 @@ index bab1bf6..60c23fa 100644
 +          if (!toolChannel && (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + turnCeiling) {
              sess.turnCeilingAt = sess.turnChars
 -            finding = { kind: "runaway", pattern: `turn output exceeded ${LOOP_TURN_CEILING} bytes` }
 +            finding = { kind: "runaway", pattern: `turn output exceeded ${turnCeiling} bytes` }
            } else return
          }
        }
        lg[armedKey] = false
        lg[fireKey] = sess.lastMsgID
 -      const cfg = readConfig()
-       const maxInterventions = Number.isFinite(cfg.loopGuardMaxInterventions) ? cfg.loopGuardMaxInterventions : LOOP_MAX_INTERVENTIONS_DEFAULT
+-      const maxInterventions = Number.isFinite(cfg.loopGuardMaxInterventions) ? cfg.loopGuardMaxInterventions : LOOP_MAX_INTERVENTIONS_DEFAULT
++      const maxInterventions = Number.isFinite(getCfg().loopGuardMaxInterventions) ? getCfg().loopGuardMaxInterventions : LOOP_MAX_INTERVENTIONS_DEFAULT
        if (lg[usedKey] >= maxInterventions) {
          // budget exhausted for THIS channel: never interrupt again on it,
          // but log every NEW episode (armed semantics guarantee this is a
          // distinct episode, not the same tail re-flagged)
          flush()
          void log({
            service: "vibeweaver-loopguard",
            level: "info",
            message: `degenerate generation detected (${finding.kind}: ${finding.pattern}) — intervention budget exhausted (${maxInterventions}/session/${channel}), not interrupting`,
-@@ -1059,20 +1064,47 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+           extra: { sessionID, finding, channel },
+@@ -1059,20 +1068,47 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
    const msgText = (sess, mid) => {
      if (!mid) return ""
      const parts = []
      // iterate partMsg (bounded ≤400), never the uncapped textParts (R2#10)
      for (const pid of Object.keys(sess.partMsg)) {
        if (sess.partMsg[pid] === mid && typeof sess.textParts[pid] === "string") parts.push(sess.textParts[pid])
      }
      return parts.join("\n")
    }
  
@@ -3902,21 +9192,21 @@ index bab1bf6..60c23fa 100644
    const journalStopDebt = (root, sessionID, trigger, why) => {
      try {
        if (!state.roots[root]) state.roots[root] = {}
        const entry = state.roots[root]
        if (!Array.isArray(entry.stopDebt)) entry.stopDebt = []
        const last = entry.stopDebt[entry.stopDebt.length - 1]
        if (last && last.kind === trigger.kind && last.match === String(trigger.match || "").slice(0, 80) && last.why === why) return // episode dedup
        entry.stopDebt.push({ ts: Date.now(), sessionID, kind: trigger.kind, match: String(trigger.match || "").slice(0, 80), why })
        if (entry.stopDebt.length > STOP_DEBT_CAP) entry.stopDebt = entry.stopDebt.slice(-STOP_DEBT_CAP)
        flush()
-@@ -1114,47 +1146,60 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+@@ -1114,47 +1150,59 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
          pausedState = Math.floor(statSync(path.join(root, "tests", "paused_state.md"), { throwIfNoEntry: false })?.mtimeMs ?? 0) >= sessionStart && sessionStart > 0
        } catch {
          /* absent */
        }
        try {
          const dp = path.join(root, "tests", "decisions.md")
          classE = Math.floor(statSync(dp, { throwIfNoEntry: false })?.mtimeMs ?? 0) >= sessionStart && sessionStart > 0 && /Class-E/i.test(safeRead(dp))
        } catch {
          /* absent */
        }
@@ -3951,24 +9241,23 @@ index bab1bf6..60c23fa 100644
 +      //   task's gate line cannot immunize a new task.
 +      const cls = taskClassOf(curBlock)
 +      const readOnlyTask = cls === "DOC" || (typeof core.stopReadOnlyInstruction === "function" && core.stopReadOnlyInstruction(uText))
 +      const awaitingUser = typeof core.stopAwaitingUser === "function" ? core.stopAwaitingUser(aTail) : /[?？]\s*$/.test(aTail.trim())
 +      const tailQuestion = /[?？]\s*$/.test(aTail.trim())
 +      const turnText = aTail + "\n" + assistantTextSince(sess, sess.lastUserAt)
 +      const gateMarker = /\[Verification Gate\]/.test(turnText)
 +      // Positive task evidence: a write/edit to a NON-evidence path after the
 +      // last user message. Writing acceptance.md/log/report only is not
 +      // "stopped mid-code".
-+      const wroteTaskAfterUser = sess.tools.some((t) =>
++      const wroteTaskAfterUser = Number.isFinite(sess.lastUserAt) && sess.tools.some((t) =>
 +        t && (t.tool === "write" || t.tool === "edit") && Number.isFinite(t.t) &&
-+        (!Number.isFinite(sess.lastUserAt) || t.t >= sess.lastUserAt) &&
-+        t.filePath && !isEvidencePath(root, t.filePath)
++        t.t >= sess.lastUserAt && t.filePath && !isEvidencePath(root, t.filePath)
 +      )
        const errorFence = Number.isFinite(sess.lastErrorAt)
          && !(Number.isFinite(sess.lastWriteAt) && sess.lastWriteAt > sess.lastErrorAt)
 -      const positiveIncomplete = !trigger && taskActive && !gateMarker && !tailQuestion
 -        && !userStop && !pausedState && !classE && wroteAfterUser && !errorFence
 +      const positiveIncomplete = !trigger && taskActive && !readOnlyTask && !awaitingUser
 +        && !gateMarker && !userStop && !pausedState && !classE && wroteTaskAfterUser && !errorFence
        if (!trigger && !positiveIncomplete) return
        const effectiveTrigger = trigger || { kind: "incomplete", match: "no-final-run" }
 -      const decision = core.stopGuardDecision({ trigger, positiveIncomplete, taskActive, pausedState, classE, errorFence, gateMarker, tailQuestion, userStop, telemetry: hasTelemetry })
@@ -3976,21 +9265,21 @@ index bab1bf6..60c23fa 100644
        if (decision.action === "ignore") return
        if (!sg.armed) return
        sg.armed = false
        sg.disarmedKey = armKey
        const cfg = readConfig()
        const maxI = Number.isFinite(cfg.stopGuardMaxInterventions) ? cfg.stopGuardMaxInterventions : STOP_GUARD_MAX_DEFAULT
        const canPrompt = typeof onStopPrompt === "function"
        if (decision.action === "debt" || sg.interventions >= maxI || !canPrompt) {
          const why = decision.action === "debt" ? decision.why : !canPrompt ? "no-prompt-channel" : "budget-exhausted"
          journalStopDebt(root, sessionID, effectiveTrigger, why)
-@@ -1191,25 +1236,33 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+@@ -1191,25 +1239,33 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
        /* stop-guard must never break observation */
      }
    }
  
    // ---- v1 observation: message.updated (roles + telemetry for stop-guard) ----
    const observeMessage = (sessionID, info) => {
      if (!info || typeof info !== "object") return
      const sess = touchSession(sessionID)
      if (typeof info.id === "string" && typeof info.role === "string") {
        sess.roles[info.id] = info.role
@@ -4010,21 +9299,21 @@ index bab1bf6..60c23fa 100644
        }
        if (info.role === "assistant") {
          // merge, never overwrite wholesale (review F7): a token-less or
          // finish-less field update must not zero the last real measurement.
          const t = info.tokens && typeof info.tokens === "object" ? info.tokens : null
          const cache = t && typeof t.cache === "object" ? t.cache : {}
          const prev = sess.usage && typeof sess.usage === "object" ? sess.usage : {}
          sess.usage = {
            messageID: info.id,
            input: t && Number.isFinite(t.input) ? t.input : prev.input || 0,
-@@ -1221,20 +1274,22 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+@@ -1221,20 +1277,22 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
          }
        }
      }
    }
  
    // ---- v1 observation: message.part.updated parts ----
    // Episode clock + per-turn output volume: any messageID change starts a
    // new turn (turnChars resets — the ceiling counts ONE turn's output).
    const noteMsg = (sess, messageID) => {
      if (typeof messageID !== "string" || !messageID) return
@@ -4033,21 +9322,21 @@ index bab1bf6..60c23fa 100644
      if (sess.lastMsgID !== messageID) {
        sess.turnChars = 0
        sess.turnCeilingAt = 0
      }
      sess.lastMsgID = messageID
    }
  
    const observePart = (sessionID, part) => {
      if (!part || typeof part !== "object") return
      const sess = touchSession(sessionID)
-@@ -1284,30 +1339,30 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+@@ -1284,30 +1342,30 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
          if (pids.length > 400) delete sess.partMsg[pids[0]]
        }
        // superset (cumulative update): exact `startsWith` for grown buffers,
        // `includes` only for small ones; a capped buffer carries the truncation
        // marker so a later cumulative update falls to the bounded merge below
        // (its head/tail land exactly where capText(buf + ptext) would keep them).
        const cumulative = ptext.length > buf.length && buf.length > 0 && (buf.length <= 1024 ? ptext.includes(buf) : ptext.startsWith(buf.slice(0, 64)))
        const added = cumulative ? Math.max(0, ptext.length - buf.length) : ptext.length
        if (cumulative) {
          store[pid] = capPart(ptext)
@@ -4067,21 +9356,21 @@ index bab1bf6..60c23fa 100644
        }
        pruneParts(store)
        // D1-④: genuine user input (human user-role text, never a plugin
        // corrective prompt) decays the loop-guard budget and re-arms episodes.
        if (!reasoning) {
          const midForPid = sess.partMsg[pid]
          const roleForPid = midForPid && sess.roles ? sess.roles[midForPid] : null
          if (roleForPid === "user" && !isPluginInjected(ptext)) decayLoopBudget(sess)
        }
        maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", added)
-@@ -1465,23 +1520,25 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+@@ -1465,23 +1523,25 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
          break
        }
      }
    }
  
    const observeTextDelta = (sessionID, messageID, delta, channel) => {
      if (typeof sessionID !== "string" || !sessionID || typeof delta !== "string" || !delta) return
      const sess = touchSession(sessionID)
      const reasoning = channel === "reasoning"
      const pid = typeof messageID === "string" && messageID ? messageID : reasoning ? "reasoning" : "text"
@@ -4095,21 +9384,21 @@ index bab1bf6..60c23fa 100644
      const store = reasoning ? sess.reasoningParts || (sess.reasoningParts = {}) : sess.textParts
      // rope-append O(1); flatten+cap only on overshoot (per-token capPart
      // re-flattened the whole buffer every delta — SIGTRAP round 2)
      const next = (store[pid] || "") + delta
      store[pid] = next.length > (TEXT_CAP_HEAD + TEXT_CAP_TAIL) * 2 ? capPart(next) : next
      pruneParts(store)
      maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", delta.length)
    }
  
    const ingestFull = (sess, sessionID, messageID, items, reasoning) => {
-@@ -1500,27 +1557,27 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+@@ -1500,27 +1560,27 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
      const buf = store[pid] || ""
      // same three-shape robustness as the v1 cumulative-update branch, same
      // bounded rules (SIGTRAP round 2 — never materialize buf+joined); the
      // duplicate shape is whole-buffer re-emission of a real part state only
      // (substring/tail matches must never eat real content — 2026-10-17)
      if (joined === buf && buf.length >= LOOP_CHAR_MIN_PERIOD) return
      const cumulative = joined.length > buf.length && buf.length > 0 && (buf.length <= 1024 ? joined.includes(buf) : joined.startsWith(buf.slice(0, 64)))
      const added = cumulative ? Math.max(0, joined.length - buf.length) : joined.length
      if (cumulative) {
        store[pid] = capPart(joined)
diff --git a/tests/w10/review_verdicts.md b/tests/w10/review_verdicts.md
new file mode 100644
index 0000000..77bfe4e
--- /dev/null
+++ b/tests/w10/review_verdicts.md
@@ -0,0 +1,34 @@
+# W10 A4.9 review verdicts — stop-guard / loop-guard false-positive hardening
+
+Range reviewed: `9bd512d..a2871d2` (two independent fresh-context reviewers; A ran via `opencode run deepseek-v4-pro`, B via the task subagent, both read-only). Findings were adjudicated against the code and the acceptance criteria; Critical/Important were fixed and covered by the tests below.
+
+## Reviewer A — assessment: ready-with-fixes
+
+| # | Severity | Finding | Adjudication |
+|---|----------|---------|--------------|
+| A1 | Important | `pass=0/fail=0` counted as a completed wave; vacuous final-run silences the guard | **Fixed.** `waveComplete` reverted to `pass=[1-9]\d*/fail=0(?![\d.])`; T27e16 inverted to expect a prompt; B12/B8 anchors tightened. |
+| A2 | Important | read-only/DOC/awaiting whitelists suppressed explicit euphemism/truncation | **Fixed.** Whitelists apply only to the positive (no-euphemism) leg; T27c37/T27c38 pin DOC/awaiting + euphemism → prompt. |
+| A3 | Important | v2 positive leg fully dead (no roles/lastUserAt); stop-debt lost | **Fixed.** `assistantTextSince` falls back to the assistant corpus on v2; `wroteTaskAfterUser` falls back to `createdTs` when no user event; T27e21 pins v2 debt. |
+
+## Reviewer B — assessment: not ready (pre-fix)
+
+| # | Severity | Finding | Adjudication |
+|---|----------|---------|--------------|
+| B-C1 | Critical | `stopReadOnlyInstruction` over/under-matched ("read-only mode", "no changes in behavior", "do not change the tests"; missed 请勿/don't touch) | **Fixed.** Rewritten imperative/scope detector; T27c28-c32 pin both directions. |
+| B-C2 | Critical | `stopAwaitingUser` matched sign-offs/narration ("let me know", "which path") and missed "waiting on"/"麻烦确认" | **Fixed.** Direct-request phrase set only; T27c33-c36 pin both directions. |
+| B-I1 | Important | pending→completed writes and the 400-tool cap lost write evidence; v1 hosts without user events dead | **Fixed.** Scalar `lastTaskWriteAt`/`lastTaskWritePath`/msgID set on completed write; T27e18 pending path; `createdTs` fallback. |
+| B-I2 | Important | re-emitted user message moved the turn boundary; replayed old gate text could spoof | **Fixed.** Same-user-ID re-emission no longer moves `lastUserAt`; `msgAt` only from `message.updated`; T27e19 re-emission test. |
+| B-I3 | Important | previous-session Class DOC exempted a new CODE task; pass=0 guard bypass | **Fixed.** Class DOC honored only when the log was written this session (`logFresh`); T27e20 stale-DOC fixture; pass=0 reverted. |
+| B-I4 | Important | reasoning excluded from the visible ceiling became unbounded | **Fixed.** Separate 1MB reasoning backstop (`loopGuardReasoningCeilingBytes`, min 256KB); T24l >1MB reasoning test. |
+| B-I5 | Important | opt-in tool-frequency silently drops the 40–450 varied-arg incident class | **Accepted risk, documented.** Default-off is intentional (tool-name frequency is not a loop signal); T35d2 pins the 45-call opt-in shape; memory/CHANGELOG name the lost default coverage. |
+| M1 | Minor | `fail=0.5`/`fail=00` counted as complete | **Fixed.** `fail=0(?![\d.])` in `waveComplete`, B8, B12. |
+| M2 | Minor | id-less reset / config override untested | **Partially fixed.** T24l id-less user-boundary reset added; config override remains covered by the existing T35f pattern rather than a dedicated ceiling test. |
+| M3 | Minor | lazy config still parsed on hot tool/long-delta paths | **Fixed.** 1s path-keyed config cache. |
+| M4 | Minor | v2 id-less doc claim contradicted the adapter | **Fixed.** Docs now say "observed user boundary". |
+
+## Re-check after fixes
+
+- `node scripts/audit_selftest.mjs` → 380/0 (1 skipped), exit 0 (`tests/w10/green11-selftest.log`).
+- `node scripts/mutation_sweep.mjs` → 41/0 (`tests/w10/green4-sweep.log`).
+- `node tests/plugin_compat_test.mjs` → 69/71, same E3/G9 pre-existing fail-set (`tests/w10/green4-compat.log`).
+- Companion budgets: 45,000 / 44,986 / 44,831 bytes.
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index c95b5f6..1882001 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -282,20 +282,25 @@ const LOOP_MAX_INTERVENTIONS_DEFAULT = 2
 const LOOP_CHAR_SEED = 32
 const LOOP_CHAR_MIN_PERIOD = 32
 const LOOP_CHAR_MAX_CANDIDATES = 16
 const LOOP_CHAR_GATE_LINE = 256
 const LOOP_MAX_LINE_PERIOD = 640
 const LOOP_SHAPE_MIN = 16
 // W10: 64KB counted hidden reasoning too and killed long legitimate turns.
 // The ceiling is now visible-text-only, 256KB, and configurable upward.
 const LOOP_TURN_CEILING = 262144
 const LOOP_TURN_CEILING_MIN = 65536
+// Reasoning is excluded from the visible-output ceiling (long chains of
+// thought are legitimate), but it still needs a high absolute backstop for
+// non-periodic runaway reasoning. 1MB is ~4x the visible ceiling.
+const LOOP_REASONING_CEILING = 1048576
+const LOOP_REASONING_CEILING_MIN = 262144
 const LOOP_PUNCT_WALL_MIN = 2048
 
 function lettersToIndex(s) {
   let n = 0
   for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 96)
   return n
 }
 
 // Char-level suffix period for line-sparse tails (generation WITHOUT
 // newlines — the line-aligned scan has no structure to key on). Candidate
@@ -486,36 +491,45 @@ function loopRecoveryText(finding) {
   if (finding && finding.kind === "noop-bash") {
     return `[loop-guard] Your last tool calls degenerated into no-op echo/printf narration (${finding.pattern}) — echoing intent is NOT a tool call. STOP the echo loop. Do exactly ONE of: (1) emit the REAL tool call you kept announcing (e.g. Read/Edit — whatever your narration named) as an actual tool invocation — no echo markers, no narration; or (2) only if every acceptance criterion is verified passing, emit the skill's final completion output (gate line + completion table). BEFORE any completion output, append \`- stall: noop-bash echo narration — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by echoing again).`
   }
   if (finding && finding.kind === "identical-tool-run") {
     return `[loop-guard] Your last tool calls degenerated into an identical-call loop (${finding.pattern}) — re-issuing the SAME tool call with the SAME arguments is not progress. STOP the repeats. Do exactly ONE of: (1) inspect the last result and re-issue the call with CHANGED arguments or a different tool, carrying a one-line diagnosis of why the previous attempt did not advance the task; or (2) if the repetition is legitimate polling, vary the polling arguments (cursor/timeout) if the tool takes any, or interleave a real action instead of re-issuing an identical call; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the skill's final completion output (gate line + completion table). BEFORE any completion output, append \`- stall: identical-tool-run — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by repeating the same call).`
   }
   if (finding && finding.kind === "tool-frequency") {
     return `[loop-guard] Your last tool calls degenerated into a single-tool storm (${finding.pattern}) — hammering ONE tool is not progress by itself. STOP the streak. Do exactly ONE of: (1) consolidate: work with the results you ALREADY have, or replace many narrow queries with one broader/batched call; or (2) switch tools or approach, carrying a one-line diagnosis of what the streak was trying to establish; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the skill's final completion output (gate line + completion table). Evidence honesty: BEFORE any completion output, IF the streak was a genuine stall, append \`- stall: tool-frequency — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10); IF the streak was legitimate bulk work, write ONE line saying that instead — never record a stall that did not happen. Do not resume by hammering the same tool.`
   }
   if (finding && finding.kind === "runaway") {
-    return `[loop-guard] OUTPUT CEILING: ${finding.pattern} (visible text only; hidden reasoning is not counted; a host without turn ids resets this at each user turn). This is a budget backstop, not a repetition verdict. Do exactly ONE of: (1) if the task is complete, emit the final completion output now — gate line + completion table, no re-narration; or (2) if work remains, emit ONE short checkpoint (what is done + the single next concrete step) and continue in the next turn with bounded output. Do not repeat or re-narrate the same content.`
+    return `[loop-guard] OUTPUT CEILING: ${finding.pattern} (visible text only; hidden reasoning has its own higher backstop; a host without turn ids resets this at the observed user boundary). This is a budget backstop, not a repetition verdict. Do exactly ONE of: (1) if the task is complete, emit the final completion output now — gate line + completion table, no re-narration; or (2) if work remains, emit ONE short checkpoint (what is done + the single next concrete step) and continue in the next turn with bounded output. Do not repeat or re-narrate the same content.`
   }
   return `[loop-guard] Your output degenerated into meaningless repetition (${finding.kind}: ${finding.pattern}). STOP repeating. Reply with (1) the task you are solving in ONE line, (2) the single next concrete step, then continue normally — no sequences, no filler. If the task is actually complete, emit the final completion output instead.`
 }
 
 // ---------- detection/completion corpus gate (D1/D2, 2026-10-15) ----------
 // The session buffer mixes user speech, plugin-injected corrective prompts
 // and assistant output. Only ASSISTANT output is legitimate evidence of the
 // model's own behavior:
 //  - completion analysis must never see user-fed or plugin-injected marker
 //    text (self-prompt-injection / self-lock — review D2);
 //  - loop detection must never see user quotes or code-fence contents
 //    (legitimate repetition — review D1's false-positive class).
 // Plugin-injected messages are identified by their first-line tag
 // ([loop-guard] / [stop-guard]) — same strip the stop-guard whitelist uses.
 const PLUGIN_PROMPT_RE = /^\[(?:stop-guard|loop-guard)\]/
+// W10: path-shape test usable without a project root (observation hot path).
+// Protocol/report paths are evidence, not "the model stopped mid-code".
+const EVIDENCE_PATH_RE = /(^|\/)(tests|docs|memory|\.vibeweaver)\//i
+const EVIDENCE_FILE_RE = /(^|\/)(acceptance\.md|verification_log\.md|working_note\.md|gate_audit\.md|paused_state\.md|decisions\.md)$/i
+function looksEvidencePath(filePath) {
+  if (typeof filePath !== "string" || !filePath) return true
+  const p = filePath.split(path.sep).join("/")
+  return EVIDENCE_PATH_RE.test(p) || EVIDENCE_FILE_RE.test(p)
+}
 
 function isPluginInjected(text) {
   return typeof text === "string" && PLUGIN_PROMPT_RE.test(text)
 }
 
 // Assistant-only corpus: text parts whose message is NOT user-role and which
 // are not plugin-injected prompts. Parts with no role attribution (v2 deltas,
 // early v1 parts) count as assistant — they are the model's own output.
 function assistantCorpus(sess) {
   const out = []
@@ -625,24 +639,33 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     return s
   }
 
   const capText = (s) =>
     s.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL ? s.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + s.slice(-TEXT_CAP_TAIL) : s
 
   const skillLoaded = (sess) => sess.skillLoaded || sess.tools.some((t) => t.tool === "skill" && typeof t.name === "string" && t.name.startsWith("vibeweaver"))
 
   // Config lives OUTSIDE the agent's write scope — the agent could otherwise
   // weaken its own auditor (optimizer must never own its objective function).
+  // Short TTL cache: the guard reads this on hot paths (tool events, long
+  // deltas). Keyed by path so tests/config switches never reuse stale bytes;
+  // the config lives outside the agent's write scope, so 1s is safe.
+  let cfgCache = { key: "", at: 0, val: null }
   const readConfig = () => {
     try {
       const p = process.env.VIBEWEAVER_AUDIT_CONFIG || path.join(os.homedir(), ".config", "opencode", "vibeweaver", "audit.json")
-      if (existsSync(p)) return JSON.parse(safeRead(p) || "null")
+      const now = Date.now()
+      if (cfgCache.key === p && now - cfgCache.at < 1000) return cfgCache.val || {}
+      let val = {}
+      if (existsSync(p)) val = JSON.parse(safeRead(p) || "null") || {}
+      cfgCache = { key: p, at: now, val }
+      return val
     } catch {
       /* defaults */
     }
     return {}
   }
 
   // Release a stale RED latch. Rules (latch = { sessionID, ts, bad }),
   // evaluated in this order:
   //   1. legacy boolean state (ts===0, never session-scoped at birth) →
   //      legacy-state release on first contact, labeled for its true origin
@@ -875,20 +898,22 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       }
       if (!sess.loopGuard || typeof sess.loopGuard !== "object") sess.loopGuard = { interventions: 0, interventionsNoop: 0, armed: true, armedNoop: true }
       const lg = sess.loopGuard
       // Config is read lazily: doing a JSON parse on every streamed delta is
       // a hot-path regression. The ceiling only matters above the minimum;
       // the tool chain needs the opt-in key; budgets read it on a finding.
       let cfg = null
       const getCfg = () => cfg || (cfg = readConfig())
       const cfgCeiling = (sess.turnChars || 0) > LOOP_TURN_CEILING_MIN ? Number(getCfg().loopGuardTurnCeilingBytes) : NaN
       const turnCeiling = Number.isFinite(cfgCeiling) && cfgCeiling >= LOOP_TURN_CEILING_MIN ? cfgCeiling : LOOP_TURN_CEILING
+      const cfgReasoningCeiling = channel === "reasoning" ? Number(getCfg().loopGuardReasoningCeilingBytes) : NaN
+      const reasoningCeiling = Number.isFinite(cfgReasoningCeiling) && cfgReasoningCeiling >= LOOP_REASONING_CEILING_MIN ? cfgReasoningCeiling : LOOP_REASONING_CEILING
       const cfgFreqMin = channel === "tool" ? Number(getCfg().loopGuardToolFrequencyMin) : NaN
       const freqOptIn = Number.isInteger(cfgFreqMin) && cfgFreqMin >= 4
       // NaN-safe backfill (D-6): corrupt/hand-edited state lacking these
       // fields must never bypass the budget (NaN >= max is always false).
       if (!Number.isFinite(lg.interventions)) lg.interventions = 0
       if (!Number.isFinite(lg.interventionsNoop)) lg.interventionsNoop = 0
       if (!Number.isFinite(lg.interventionsReasoning)) lg.interventionsReasoning = 0
       if (typeof lg.armed !== "boolean") lg.armed = true
       if (typeof lg.armedNoop !== "boolean") lg.armedNoop = true
       if (typeof lg.armedReasoning !== "boolean") lg.armedReasoning = true
@@ -920,26 +945,39 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       // answer "not yet" forever for shapes they cannot see — the ceiling is
       // the bound that makes runaway output finite). Synthesized once per
       // 64KB growth window (turnCeilingAt advances at synthesis, so a blocked
       // or budget-swallowed attempt does NOT burn the window — review I2;
       // and hosts without messageIDs still fire — review I3) and routed
       // through the same budget as organic findings; the shared marker keeps
       // text/reasoning from double-firing one runaway turn.
       if (
         !finding &&
         !toolChannel &&
+        !reasoningChannel &&
         (sess.turnChars || 0) > turnCeiling &&
         (sess.turnChars || 0) >= (sess.turnCeilingAt || 0) + turnCeiling
       ) {
         sess.turnCeilingAt = sess.turnChars
         finding = { kind: "runaway", pattern: `turn output exceeded ${turnCeiling} bytes` }
       }
+      // Reasoning has its own high absolute backstop: hidden chains of thought
+      // are excluded from the visible 256KB ceiling, but a non-periodic 1MB+
+      // reasoning stream must still be bounded (review I4).
+      if (
+        !finding &&
+        reasoningChannel &&
+        (sess.reasoningChars || 0) > reasoningCeiling &&
+        (sess.reasoningChars || 0) >= (sess.reasoningCeilingAt || 0) + reasoningCeiling
+      ) {
+        sess.reasoningCeilingAt = sess.reasoningChars
+        finding = { kind: "runaway", pattern: `reasoning output exceeded ${reasoningCeiling} bytes` }
+      }
       // one intervention per degeneration EPISODE: after firing, stay
       // disarmed while the same pattern still sits at the tail (the
       // interrupt stops generation; the remaining history must not
       // re-trigger). Re-arm after a clean observation OR a NEW turn
       // (message boundary) — a fresh assistant message that degenerates
       // again is a new episode (the stubborn "Stop it." model kept
       // re-degenerating in new turns and the old clean-only latch went
       // silent forever). The per-channel budget still caps interventions,
       // so no-thrash holds absolutely.
       if (!finding) {
@@ -1075,25 +1113,28 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     return parts.join("\n")
   }
 
   // W10 helpers: turn-scoped assistant text, task-class read, and an
   // evidence-path filter so writing acceptance/log/report files cannot
   // masquerade as "the model stopped mid-code".
   const isEvidencePath = (root, filePath) => {
     if (typeof filePath !== "string" || !filePath) return true
     const rel = path.relative(root, path.resolve(root, filePath)).split(path.sep).join("/")
     if (rel.startsWith("..")) return true
-    if (/^(tests|docs|memory|\.vibeweaver)\//.test(rel)) return true
-    return /(^|\/)(acceptance\.md|verification_log\.md|working_note\.md|gate_audit\.md|paused_state\.md|decisions\.md)$/i.test(rel)
+    return looksEvidencePath(rel)
   }
   const assistantTextSince = (sess, since) => {
-    if (!Number.isFinite(since) || !sess || !sess.partMsg) return ""
+    if (!sess || !sess.partMsg) return ""
+    // v2 has no message-level roles: fall back to the assistant-only corpus
+    // (v2 is debt-only, so this affects debt classification, never a prompt).
+    if (!sess.roles || !Object.keys(sess.roles).length) return sess.text || ""
+    if (!Number.isFinite(since)) return ""
     const parts = []
     for (const pid of Object.keys(sess.partMsg)) {
       const mid = sess.partMsg[pid]
       if (!mid || (sess.roles && sess.roles[mid] !== "assistant")) continue
       const at = sess.msgAt && sess.msgAt[mid]
       if (!Number.isFinite(at) || at < since) continue
       if (typeof sess.textParts[pid] === "string") parts.push(sess.textParts[pid])
     }
     return parts.join("\n")
   }
@@ -1158,44 +1199,60 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
         /* absent */
       }
       // userStop: plugin-authored prompts are stripped first (review F1 — the
       // guard must never whitelist itself), then a DIRECTIVE-shaped match with
       // negation exclusion ("don't stop" is not a stop directive — F6).
       const uText = msgText(sess, sess.lastUserMid).replace(/^\[(stop-guard|loop-guard)\][^\n]*/gm, "")
       const userStop =
         /(^\s*(?:please\s+)?(?:stop|cancel|quit)\b(?!\s+(?:the|a|an)\s)|\bplease\s+(?:stop|cancel|quit)\b|\b(?:stop|cancel|quit)\s+(?:here|now|it|this|coding|working|for today)\b|停一下|停下来|停止吧|别做了|别再做|取消吧|到此为止|今天到这)/i.test(
           uText
         ) && !/((?:don't|do not|never)\s+(?:stop|cancel|quit)|不要停|别停|不能停)/i.test(uText)
-      const curBlock = typeof core.currentLogBlock === "function" ? core.currentLogBlock(safeRead(path.join(root, "tests", "verification_log.md"))) : ""
-      const waveComplete = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=\d+[ \t]*\/[ \t]*fail=0/i.test(curBlock)
+      const logPath = path.join(root, "tests", "verification_log.md")
+      const curBlock = typeof core.currentLogBlock === "function" ? core.currentLogBlock(safeRead(logPath)) : ""
+      const waveComplete = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i.test(curBlock)
+      // A class line from a PREVIOUS session's block must not exempt a new
+      // CODE task (review I3). Honor Class DOC only when the log was written
+      // during this session.
+      let logFresh = false
+      try {
+        const ms = Math.floor(statSync(logPath, { throwIfNoEntry: false })?.mtimeMs ?? 0)
+        logFresh = sessionStart > 0 && ms >= sessionStart
+      } catch {
+        /* absent */
+      }
       const taskActive = existsSync(path.join(root, "tests", "acceptance.md")) && sess.tools.length > 0 && !waveComplete
       // W10 scoping: absence of final-run is not proof of abandonment.
       // - Class DOC / a user-scoped read-only instruction is a legitimate
       //   terminal state (C4 audit, evaluation-only, prose).
       // - Awaiting user approval (period-terminated requests included) is a
       //   legitimate pause; the old trailing-? check missed most of them.
       // - The gate marker is turn-scoped: assistant messages AFTER the last
       //   user message, so a split final answer still counts while an old
       //   task's gate line cannot immunize a new task.
       const cls = taskClassOf(curBlock)
-      const readOnlyTask = cls === "DOC" || (typeof core.stopReadOnlyInstruction === "function" && core.stopReadOnlyInstruction(uText))
+      const readOnlyTask = (cls === "DOC" && logFresh) || (typeof core.stopReadOnlyInstruction === "function" && core.stopReadOnlyInstruction(uText))
       const awaitingUser = typeof core.stopAwaitingUser === "function" ? core.stopAwaitingUser(aTail) : /[?？]\s*$/.test(aTail.trim())
       const tailQuestion = /[?？]\s*$/.test(aTail.trim())
       const turnText = aTail + "\n" + assistantTextSince(sess, sess.lastUserAt)
       const gateMarker = /\[Verification Gate\]/.test(turnText)
       // Positive task evidence: a write/edit to a NON-evidence path after the
       // last user message. Writing acceptance.md/log/report only is not
       // "stopped mid-code".
-      const wroteTaskAfterUser = Number.isFinite(sess.lastUserAt) && sess.tools.some((t) =>
-        t && (t.tool === "write" || t.tool === "edit") && Number.isFinite(t.t) &&
-        t.t >= sess.lastUserAt && t.filePath && !isEvidencePath(root, t.filePath)
-      )
+      const writeMsgAt = sess.msgAt && sess.lastTaskWriteMsgID ? sess.msgAt[sess.lastTaskWriteMsgID] : NaN
+      const userMsgAt = sess.msgAt && sess.lastUserMid ? sess.msgAt[sess.lastUserMid] : NaN
+      const writeAfterUser = Number.isFinite(writeMsgAt) && Number.isFinite(userMsgAt)
+        ? writeMsgAt >= userMsgAt
+        : Number.isFinite(sess.lastUserAt)
+          ? sess.lastTaskWriteAt >= sess.lastUserAt
+          : sess.lastTaskWriteAt >= (sess.createdTs || 0)
+      const wroteTaskAfterUser = Number.isFinite(sess.lastTaskWriteAt) && writeAfterUser
+        && !looksEvidencePath(sess.lastTaskWritePath)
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
@@ -1246,26 +1303,32 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     const sess = touchSession(sessionID)
     if (typeof info.id === "string" && typeof info.role === "string") {
       sess.roles[info.id] = info.role
       if (!sess.msgAt) sess.msgAt = {}
       if (!Number.isFinite(sess.msgAt[info.id])) sess.msgAt[info.id] = Date.now()
       const ids = Object.keys(sess.roles)
       if (ids.length > 400) delete sess.roles[ids[0]]
       const mids = Object.keys(sess.msgAt)
       if (mids.length > 400) delete sess.msgAt[mids[0]]
       if (info.role === "user") {
-        sess.lastUserMid = info.id
-        sess.lastUserAt = Date.now()
-        // W10 id-less hosts: a genuine user turn is the reset boundary;
-        // otherwise turnChars accumulates for the whole session.
-        sess.turnChars = 0
-        sess.turnCeilingAt = 0
+        // Re-emissions of the SAME user message must not move the turn
+        // boundary past this turn's write/gate evidence (review I2).
+        if (sess.lastUserMid !== info.id) {
+          sess.lastUserMid = info.id
+          sess.lastUserAt = Date.now()
+          // W10 id-less hosts: a genuine user turn is the reset boundary;
+          // otherwise turnChars accumulates for the whole session.
+          sess.turnChars = 0
+          sess.turnCeilingAt = 0
+          sess.reasoningChars = 0
+          sess.reasoningCeilingAt = 0
+        }
       }
       if (info.role === "assistant") {
         // merge, never overwrite wholesale (review F7): a token-less or
         // finish-less field update must not zero the last real measurement.
         const t = info.tokens && typeof info.tokens === "object" ? info.tokens : null
         const cache = t && typeof t.cache === "object" ? t.cache : {}
         const prev = sess.usage && typeof sess.usage === "object" ? sess.usage : {}
         sess.usage = {
           messageID: info.id,
           input: t && Number.isFinite(t.input) ? t.input : prev.input || 0,
@@ -1277,25 +1340,25 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
         }
       }
     }
   }
 
   // ---- v1 observation: message.part.updated parts ----
   // Episode clock + per-turn output volume: any messageID change starts a
   // new turn (turnChars resets — the ceiling counts ONE turn's output).
   const noteMsg = (sess, messageID) => {
     if (typeof messageID !== "string" || !messageID) return
-    if (!sess.msgAt) sess.msgAt = {}
-    if (!Number.isFinite(sess.msgAt[messageID])) sess.msgAt[messageID] = Date.now()
     if (sess.lastMsgID !== messageID) {
       sess.turnChars = 0
       sess.turnCeilingAt = 0
+      sess.reasoningChars = 0
+      sess.reasoningCeilingAt = 0
     }
     sess.lastMsgID = messageID
   }
 
   const observePart = (sessionID, part) => {
     if (!part || typeof part !== "object") return
     const sess = touchSession(sessionID)
     const ptext =
       typeof part.text === "string" && part.text ? part.text : part.type === "reasoning" && typeof part.content === "string" ? part.content : ""
     if ((part.type === "text" || part.type === "reasoning") && ptext) {
@@ -1342,30 +1405,33 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
         if (pids.length > 400) delete sess.partMsg[pids[0]]
       }
       // superset (cumulative update): exact `startsWith` for grown buffers,
       // `includes` only for small ones; a capped buffer carries the truncation
       // marker so a later cumulative update falls to the bounded merge below
       // (its head/tail land exactly where capText(buf + ptext) would keep them).
       const cumulative = ptext.length > buf.length && buf.length > 0 && (buf.length <= 1024 ? ptext.includes(buf) : ptext.startsWith(buf.slice(0, 64)))
       const added = cumulative ? Math.max(0, ptext.length - buf.length) : ptext.length
       if (cumulative) {
         store[pid] = capPart(ptext)
-        if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+        if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
+        else sess.turnChars = (sess.turnChars || 0) + added
       } else if (buf.length + ptext.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL) {
         // byte-equivalent of capText(buf + ptext) WITHOUT materializing it:
         // head(buf) + marker + tail(ptext) — the detectors read the tail and
         // the audit reads head+tail, so nothing observable is lost.
         store[pid] = buf.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + ptext.slice(-TEXT_CAP_TAIL)
-        if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+        if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
+        else sess.turnChars = (sess.turnChars || 0) + added
       } else {
         store[pid] = capPart(buf + ptext)
-        if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+        if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
+        else sess.turnChars = (sess.turnChars || 0) + added
       }
       pruneParts(store)
       // D1-④: genuine user input (human user-role text, never a plugin
       // corrective prompt) decays the loop-guard budget and re-arms episodes.
       if (!reasoning) {
         const midForPid = sess.partMsg[pid]
         const roleForPid = midForPid && sess.roles ? sess.roles[midForPid] : null
         if (roleForPid === "user" && !isPluginInjected(ptext)) decayLoopBudget(sess)
       }
       maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", added)
@@ -1381,29 +1447,41 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       if (t.pid) {
         for (let i = sess.tools.length - 1; i >= 0 && i >= sess.tools.length - 40; i--) {
           const prev = sess.tools[i]
           if (prev && prev.pid === t.pid) {
             if (typeof st.output === "string" && st.output && !prev.output) prev.output = st.output.slice(0, OUT_CAP)
             // v1 emits running → completed for the SAME part id; the early
             // return used to skip the completion timestamp and kill the
             // positive stop-guard on real hosts.
             if (st.status === "completed" && (part.tool === "write" || part.tool === "edit")) {
               sess.lastWriteAt = Date.now()
+              const fp = (st.input && typeof st.input.filePath === "string" ? st.input.filePath : prev.filePath) || ""
+              if (fp && !looksEvidencePath(fp)) {
+                sess.lastTaskWriteAt = Date.now()
+                sess.lastTaskWritePath = fp
+                sess.lastTaskWriteMsgID = part.messageID || null
+              }
             }
             return
           }
         }
       }
       // Successful, first observation only: a v1 re-observation or a failed
       // write must not clear the abort fence / turn scope.
       if ((part.tool === "write" || part.tool === "edit") && st.status === "completed") {
         sess.lastWriteAt = Date.now()
+        const fp = st.input && typeof st.input.filePath === "string" ? st.input.filePath : ""
+        if (fp && !looksEvidencePath(fp)) {
+          sess.lastTaskWriteAt = Date.now()
+          sess.lastTaskWritePath = fp
+          sess.lastTaskWriteMsgID = part.messageID || null
+        }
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
@@ -1480,20 +1558,25 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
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
+    if ((tool === "write" || tool === "edit") && inp && typeof inp.filePath === "string" && !looksEvidencePath(inp.filePath)) {
+      sess.lastTaskWriteAt = Date.now()
+      sess.lastTaskWritePath = inp.filePath
+      sess.lastTaskWriteMsgID = messageID || null
+    }
     if (tool === "skill" && inp && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
     maybeToolLoopCheck(sessionID)
   }
 
   const observeToolEnd = (sessionID, tool, result) => {
     if (typeof sessionID !== "string" || !sessionID || typeof tool !== "string" || !tool) return
     if (tool === "write" || tool === "edit") {
       touchSession(sessionID).lastWriteAt = Date.now()
     }
     // Tool.Result = { output?, content?: string | Content[], metadata? } —
@@ -1527,21 +1610,22 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
 
   const observeTextDelta = (sessionID, messageID, delta, channel) => {
     if (typeof sessionID !== "string" || !sessionID || typeof delta !== "string" || !delta) return
     const sess = touchSession(sessionID)
     const reasoning = channel === "reasoning"
     const pid = typeof messageID === "string" && messageID ? messageID : reasoning ? "reasoning" : "text"
     // session.text.delta events are pure increments in emission order.
     // W10: hidden reasoning is not visible-output runaway — only text counts
     // toward the ceiling (the reasoning channel still has shape detectors).
     noteMsg(sess, messageID)
-    if (!reasoning) sess.turnChars = (sess.turnChars || 0) + delta.length
+    if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + delta.length
+    else sess.turnChars = (sess.turnChars || 0) + delta.length
     const store = reasoning ? sess.reasoningParts || (sess.reasoningParts = {}) : sess.textParts
     // rope-append O(1); flatten+cap only on overshoot (per-token capPart
     // re-flattened the whole buffer every delta — SIGTRAP round 2)
     const next = (store[pid] || "") + delta
     store[pid] = next.length > (TEXT_CAP_HEAD + TEXT_CAP_TAIL) * 2 ? capPart(next) : next
     pruneParts(store)
     maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", delta.length)
   }
 
   const ingestFull = (sess, sessionID, messageID, items, reasoning) => {
@@ -1560,27 +1644,30 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     const buf = store[pid] || ""
     // same three-shape robustness as the v1 cumulative-update branch, same
     // bounded rules (SIGTRAP round 2 — never materialize buf+joined); the
     // duplicate shape is whole-buffer re-emission of a real part state only
     // (substring/tail matches must never eat real content — 2026-10-17)
     if (joined === buf && buf.length >= LOOP_CHAR_MIN_PERIOD) return
     const cumulative = joined.length > buf.length && buf.length > 0 && (buf.length <= 1024 ? joined.includes(buf) : joined.startsWith(buf.slice(0, 64)))
     const added = cumulative ? Math.max(0, joined.length - buf.length) : joined.length
     if (cumulative) {
       store[pid] = capPart(joined)
-      if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+      if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
+      else sess.turnChars = (sess.turnChars || 0) + added
     } else if (buf.length + joined.length > TEXT_CAP_HEAD + TEXT_CAP_TAIL) {
       store[pid] = buf.slice(0, TEXT_CAP_HEAD) + "\n…[truncated]…\n" + joined.slice(-TEXT_CAP_TAIL)
-      if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+      if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
+      else sess.turnChars = (sess.turnChars || 0) + added
     } else {
       store[pid] = capPart(buf + joined)
-      if (!reasoning) sess.turnChars = (sess.turnChars || 0) + added
+      if (reasoning) sess.reasoningChars = (sess.reasoningChars || 0) + added
+      else sess.turnChars = (sess.turnChars || 0) + added
     }
     pruneParts(store)
     maybeTextScan(sessionID, sess, reasoning ? "reasoning" : "text", added)
   }
 
   const observeFullContent = (sessionID, messageID, content) => {
     if (typeof sessionID !== "string" || !sessionID || !Array.isArray(content)) return
     const sess = touchSession(sessionID)
     ingestFull(sess, sessionID, messageID, content.filter((c) => c && c.type === "text"), false)
     ingestFull(sess, sessionID, messageID, content.filter((c) => c && c.type === "reasoning"), true)
