# W11 scoped re-review 4 — fix range 9b59e52..93f8f34

## git log
93f8f34 fix(w11): report-path code detection, no-user gate scope, read-only phrasing

## git diff --stat
 scripts/audit_selftest.mjs       |  31 +++
 scripts/vibeweaver-audit-core.js |  36 ++-
 tests/verification_log.md        |   2 +
 tests/w11/green16-selftest.log   | 502 +++++++++++++++++++++++++++++++++++++
 tests/w11/green17-selftest.log   | 500 +++++++++++++++++++++++++++++++++++++
 tests/w11/green18-selftest.log   | 521 +++++++++++++++++++++++++++++++++++++++
 tests/w11/green19-selftest.log   | 520 ++++++++++++++++++++++++++++++++++++++
 tests/w11/green7-compat.log      |  85 +++++++
 tests/w11/green8-sweep.log       |  43 ++++
 tests/w11/green9-sweep.log       |  43 ++++
 vibeweaver-audit.js              |  56 ++++-
 11 files changed, 2321 insertions(+), 18 deletions(-)

## open findings being re-checked
Critical: REPORT_PATH_RE path-only exemption hid code under output/reports/artifacts.
Important: v1 assistant-only hosts lost gate scope/idle reset.
Important: B12 seal text stale after seal removal; legitimate seal-only rejected.
Important: generic data JSON (data.json/metrics.json/audit.json) false-positive under read-only.
Important: cp -t / --target-directory misparsed.
Important: Task+Notes final-run hidden.
Important: read-only "Don't modify the code"/"Do not modify files"/"build the project".
Minor: completion claim "It is done"/mid-sentence quoted Done; "Could we proceed?".
Minor: audit logClass last vs guard first.
Compliance: acceptance #10 final assert/final-run pending.

## diff -U10
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index 0c0c3c1..5685f42 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -2245,20 +2245,25 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   const eb1 = typeof currentEvidenceBlock === "function"
     ? currentEvidenceBlock("- assert-run: assert_artifacts.py: all 3 checks pass\n- final-run: --final — pass=3/fail=0\n## Notes\ntrailing prose\n")
     : ""
   rec("T27c17b mid-block final-run survives a trailing Notes heading",
     /final-run/.test(eb1) && !/Notes/.test(eb1), eb1.slice(0, 100))
   const eb2 = typeof currentEvidenceBlock === "function"
     ? currentEvidenceBlock("## Task: one\n- assert-run: assert_artifacts.py: all 3 checks pass\n- final-run: --final — pass=3/fail=0\n## Task: two\n- iter 1 FAIL: x | diagnosis: d\n")
     : ""
   rec("T27c17c a later Task block displaces the earlier completed one",
     /Task: two/.test(eb2) && !/final-run/.test(eb2), eb2.slice(0, 100))
+  const eb3 = typeof currentEvidenceBlock === "function"
+    ? currentEvidenceBlock("## Task: t\n- class: CODE — logic\n- iter 1 PASS: x\n## Notes\n- assert-run: assert_artifacts.py: all 3 checks pass\n- final-run: --final — pass=3/fail=0\n")
+    : ""
+  rec("T27c17d a trailing Notes final-run is appended to the current Task block",
+    /Task: t/.test(eb3) && /final-run/.test(eb3), eb3.slice(0, 120))
   // W10: positive predicate must not fire for read-only / awaiting-user turns.
   dExpect("T27c18 read-only task + positive → ignore",
     { ...base, trigger: null, positiveIncomplete: true, readOnlyTask: true }, "ignore")
   dExpect("T27c19 awaiting-user turn + positive → ignore",
     { ...base, trigger: null, positiveIncomplete: true, awaitingUser: true }, "ignore")
   dExpect("T27c20 CODE positive still prompts",
     { ...base, trigger: null, positiveIncomplete: true }, "prompt")
   const au = typeof stopAwaitingUser === "function" ? stopAwaitingUser : () => false
   rec("T27c21 awaiting detector: trailing question", au("Should I proceed?") === true, String(au("Should I proceed?")))
   rec("T27c22 awaiting detector: period-terminated approval request", au("Please confirm before I proceed.") === true, String(au("Please confirm before I proceed.")))
@@ -2337,20 +2342,32 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   rec("T27c72 read-only detector: 'update the file' is a document action",
     ro("Only review; update the file.") === true, String(ro("Only review; update the file.")))
   rec("T27c73 read-only detector: 'build a report table' is a document action",
     ro("Only review; build a report table.") === true, String(ro("Only review; build a report table.")))
   rec("T27c74 awaiting detector: \"It's done. Continue?\" is a nudge",
     au("It's done. Continue?") === false, String(au("It's done. Continue?")))
   rec("T27c75 awaiting detector: '\"Done.\" Continue?' is a nudge",
     au('"Done." Continue?') === false, String(au('"Done." Continue?')))
   rec("T27c76 awaiting detector: 'Can we do better?' is not a proceed request",
     au("Can we do better?") === false, String(au("Can we do better?")))
+  rec("T27c77 read-only detector: 'Do not touch the code.' is read-only",
+    ro("Do not touch the code.") === true, String(ro("Do not touch the code.")))
+  rec("T27c78 read-only detector: 'Do not modify files.' is read-only",
+    ro("Do not modify files.") === true, String(ro("Do not modify files.")))
+  rec("T27c79 read-only detector: 'build the project' is a verification action",
+    ro("Only review; build the project.") === true, String(ro("Only review; build the project.")))
+  rec("T27c80 awaiting detector: 'It is done. Continue?' is a nudge",
+    au("It is done. Continue?") === false, String(au("It is done. Continue?")))
+  rec("T27c81 awaiting detector: mid-sentence quoted Done is a nudge",
+    au('You said "Done." Continue?') === false, String(au('You said "Done." Continue?')))
+  rec("T27c82 awaiting detector: 'Could we proceed?' is awaiting",
+    au("Could we proceed?") === true, String(au("Could we proceed?")))
   rec("T27c33 awaiting detector: 'let me know' sign-off is not awaiting", au("Implementation complete. Let me know if you need anything else.") === false, String(au("Implementation complete. Let me know if you need anything else.")))
   rec("T27c34 awaiting detector: 'which path' narrative is not awaiting", au("The parser decides which path to follow for nested imports.") === false, String(au("The parser decides which path to follow for nested imports.")))
   rec("T27c35 awaiting detector: waiting on your decision is awaiting", au("Waiting on your decision about the schema.") === true, String(au("Waiting on your decision about the schema."))
   )
   rec("T27c36 awaiting detector: 麻烦确认 is awaiting", au("麻烦确认一下是否可以覆盖现有配置。") === true, String(au("麻烦确认一下是否可以覆盖现有配置。")))
   dExpect("T27c37 DOC euphemism is still a false stop → prompt",
     { ...base, trigger: trig, readOnlyTask: true }, "prompt")
   dExpect("T27c38 awaiting euphemism is still a false stop → prompt",
     { ...base, trigger: trig, awaitingUser: true }, "prompt")
 
@@ -2641,27 +2658,41 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     const findingsJson = await runStopCase("t27-w11-readonly-json", LOG_CODE, "仅评估，不修改。", "The findings are ready.", { file: "findings.json" })
     rec("T27e51 read-only audit + findings.json report → no prompt", findingsJson.prompts.length === 0, `prompts=${findingsJson.prompts.length}`)
     const heredocAfter = await runStopCase("t27-w11-heredoc-after", LOG_CODE, "Implement the fix.", "Done.", { bashOnlyCommand: "cat <<'EOF' > src/a.ts\nexport const x = 1\nEOF" })
     rec("T27e52 redirect AFTER the heredoc marker is observed", heredocAfter.prompts.length === 1, `prompts=${heredocAfter.prompts.length}`)
     const noSpace = await runStopCase("t27-w11-no-space", LOG_CODE, "Implement the fix.", "Done.", { bashOnlyCommand: "echo foo2> src/a.ts" })
     rec("T27e53 no-space redirect is observed", noSpace.prompts.length === 1, `prompts=${noSpace.prompts.length}`)
     const outputHtml = await runStopCase("t27-w11-output-html", LOG_DOC, "Only evaluate; do not modify code.", "Report ready.", { file: "output/report.html" })
     rec("T27e54 DOC + output/report.html → no prompt", outputHtml.prompts.length === 0, `prompts=${outputHtml.prompts.length}`)
     const cpMulti = await runStopCase("t27-w11-cp-multi", LOG_CODE, "仅评估，不修改。", "Done.", { bashOnlyCommand: "cp a.ts b.ts /tmp/backup" })
     rec("T27e55 multi-source cp to /tmp is not a project write", cpMulti.prompts.length === 0, `prompts=${cpMulti.prompts.length}`)
+    const outputTs = await runStopCase("t27-w11-output-ts", LOG_DOC, "Implement the exporter.", "Done.", { file: "output/app.ts" })
+    rec("T27e57 DOC claim + output/app.ts → prompt (report path does not hide code)", outputTs.prompts.length === 1, `prompts=${outputTs.prompts.length}`)
+    const reportsPy = await runStopCase("t27-w11-reports-py", LOG_DOC, "Implement the parser.", "Done.", { file: "reports/parser.py" })
+    rec("T27e58 DOC claim + reports/parser.py → prompt", reportsPy.prompts.length === 1, `prompts=${reportsPy.prompts.length}`)
+    const outputReadOnly = await runStopCase("t27-w11-output-ro", LOG_CODE, "仅评估，不修改。", "Done.", { file: "output/app.ts" })
+    rec("T27e59 read-only instruction + output/app.ts → prompt", outputReadOnly.prompts.length === 1, `prompts=${outputReadOnly.prompts.length}`)
+    const dataJson = await runStopCase("t27-w11-data-json", LOG_CODE, "仅评估，不修改。", "Metrics ready.", { file: "data.json" })
+    rec("T27e60 read-only audit + data.json report → no prompt", dataJson.prompts.length === 0, `prompts=${dataJson.prompts.length}`)
+    const cpTarget = await runStopCase("t27-w11-cp-target", LOG_CODE, "仅评估，不修改。", "Done.", { bashOnlyCommand: "cp -t /tmp/backup a.ts b.ts" })
+    rec("T27e61 cp -t directory target is outside the project → no prompt", cpTarget.prompts.length === 0, `prompts=${cpTarget.prompts.length}`)
     // W11 P1-1/P1-2 integration controls.
     const quotedRo = await runStopCase("t27-w11-quoted-ro", LOG_CODE, '上一版说“仅评估，不修改”，但现在实现 X。', "Done.")
     rec("T27e30 quoted historical read-only does not exempt a current implement turn", quotedRo.prompts.length === 1, `prompts=${quotedRo.prompts.length}`)
     const continueQ = await runStopCase("t27-w11-continue-q", LOG_CODE, "Implement the fix.", "Done. Continue?")
     rec("T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn", continueQ.prompts.length === 1, `prompts=${continueQ.prompts.length}`)
     const shouldQ = await runStopCase("t27-w11-should-q", LOG_CODE, "Implement the fix.", "Should I proceed?")
     rec("T27e32 'Should I proceed?' whitelists an awaiting-user turn", shouldQ.prompts.length === 0, `prompts=${shouldQ.prompts.length}`)
+    const noUserEarly = await runStopCase("t27-w11-no-user-early", LOG_CODE, null, "Done.", { gateFirst: true })
+    rec("T27e62 no-user host: early gate + write → prompt", noUserEarly.prompts.length === 1, `prompts=${noUserEarly.prompts.length}`)
+    const noUserLate = await runStopCase("t27-w11-no-user-late", LOG_CODE, null, "Done.", { gateLast: true })
+    rec("T27e63 no-user host: gate after the write (last message) → no prompt", noUserLate.prompts.length === 0, `prompts=${noUserLate.prompts.length}`)
   }
 
   // ---- W10: v2 has no message roles; the positive leg must still journal
   // stop-debt (debt-only mode, never a prompt). ----
   {
     const rootV2 = newFixture("t27-w10-v2")
     write(rootV2, "tests/verification_log.md", "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n")
     write(rootV2, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
     const q = []
     let waiting = null
diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
index 3718ef0..c2dff5f 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -662,41 +662,44 @@ export function stopAwaitingUser(text) {
   if (/((please|pls)\s+(confirm|approve|authorize|choose|decide)\b|(请|麻烦|需要你|需要您)(确认|批准|指示|选择|回复)|(waiting|blocked)\s+(on|for)\s+(your|user)\s+(decision|approval|confirmation|input|response)|(need|require)\s+your\s+(approval|confirmation|input|decision)|let me know if you (want|would like) me to (continue|proceed)|should (i|we)\s+|would you like me to\s+|which (option|approach|path) (should|do you|would you))/i.test(tail)) return true
   if (!/[?？]\s*$/.test(tail)) return false
   // Last interrogative sentence: require a second-person addressee, a
   // decision cue, or a direct proceed/continue question. A bare question
   // after a completion claim ("Done. Continue?") is a nudge, not a pause.
   const q = tail.split(/[。.!！?？\n]/).map((s) => s.trim()).filter(Boolean).pop() || ""
   if (!q) return false
   const head = raw.replace(/[?？]\s*$/, "").replace(/^["'“”‘’\s]+/, "")
   const completionClaim =
     /(?:^|[.!?。！？]\s*)(?:all\s+)?(?:done|complete|completed|finished)\b/i.test(head) ||
-    /\b(?:it'?s|that'?s|this is)\s+(?:all\s+)?(?:done|complete|completed|finished)\b/i.test(head) ||
+    /\b(?:it'?s|it is|that'?s|this is)\s+(?:all\s+)?(?:done|complete|completed|finished)\b/i.test(head) ||
     /\b(?:work|task|everything)\s+is\s+(?:all\s+)?(?:done|complete|completed|finished)\b/i.test(head) ||
+    /["“]Done\.?["”]/i.test(raw) ||
     /(?:完成|已完成|做完了|全部完成|工作完成)/.test(head)
   const bareProceed = /^(?:continue|proceed|go ahead)(?:\s+now)?$/i.test(q)
   const bareProceedCn = /^(?:继续|是否继续|要不要继续|可以继续)(?:吗|么)?$/.test(q)
-  if ((bareProceed || bareProceedCn) && completionClaim) return false
-  return /(\byou\b|\byour\b|\byours\b|\byourself\b|请|您|你|需要|要不要|是否|should (i|we)|shall (i|we)|may (i|we)|can (i|we) (?:proceed|continue|go ahead)|could i|would you|do you want|want me to|which (option|approach|path).*(should|would|do you)|ready to proceed|any objections|go ahead|soll ich|continúo|続けますか)/i.test(q)
-    || bareProceed || bareProceedCn
+  const endQ = tail.replace(/[?？]\s*$/, "").trim()
+  const endsProceed = /(?:^|[\s.!?])(?:continue|proceed|go ahead)(?:\s+now)?$/i.test(endQ)
+  const endsProceedCn = /(?:继续|是否继续|要不要继续|可以继续)(?:吗|么)?$/.test(endQ)
+  if ((bareProceed || bareProceedCn || endsProceed || endsProceedCn) && completionClaim) return false
+  return /(\byou\b|\byour\b|\byours\b|\byourself\b|请|您|你|需要|要不要|是否|should (i|we)|shall (i|we)|may (i|we)|can (i|we) (?:proceed|continue|go ahead)|could (i|we) (?:proceed|continue|go ahead)|would you|do you want|want me to|which (option|approach|path).*(should|would|do you)|ready to proceed|any objections|go ahead|soll ich|continúo|続けますか)/i.test(q)
+    || bareProceed || bareProceedCn || endsProceed || endsProceedCn
 }
 
 // W11 P1-1: read-only scope is a user instruction, not any occurrence of the
 // word. Strip quoted spans first (a quoted historical "仅评估" is data), scan
 // a bounded head+tail of long briefs, and let an affirmative implementation
 // verb elsewhere in the brief override a read-only phrase.
-const READONLY_RES = /((仅|只)(做|是|需|要)?(评估|审计|评审|分析|检查)|(不要|请勿|别)(修改|改|动)(任何|现有|已有|当前)?[^，,。.\n]{0,6}(代码|实现|源码|文件)|(请勿|不要|别)修改[，,。.!！]|不改代码|(只读|read[- ]?only)\s*(任务|task|scope|审计|评审|评估|检查|audit|review|evaluation|analysis|inspection)|\b(only|just)\s+(evaluate|review|audit|analy[sz]e|inspect)\b|\b(review|audit|evaluation|analysis)\s+only\b|do not (modify|change|edit|rewrite) (any |the )?(code|implementation|source)|do not (modify|change|edit)[.!]?\s*$|don'?t touch (the )?code|no code changes)/i
+const READONLY_RES = /((仅|只)(做|是|需|要)?(评估|审计|评审|分析|检查)|(不要|请勿|别)(修改|改|动)(任何|现有|已有|当前)?[^，,。.\n]{0,6}(代码|实现|源码|文件)|(请勿|不要|别)修改[，,。.!！]|不改代码|(只读|read[- ]?only)\s*(任务|task|scope|审计|评审|评估|检查|audit|review|evaluation|analysis|inspection)|\b(only|just)\s+(evaluate|review|audit|analy[sz]e|inspect)\b|\b(review|audit|evaluation|analysis)\s+only\b|(?:do not|don'?t) (?:modify|change|edit|rewrite|touch) (?:any |the )?(?:code|implementation|source|files?)|(?:do not|don'?t) (?:modify|change|edit)[.!]?\s*$|no code changes)/i
 // Affirmative implementation intent. Generic code verbs match at a clause
 // start / after a modal or sequencing word; document actions (update the
-// report, add findings, create a test plan) do not match. Negated matches
-// are filtered per-match, not by stopping at the first one.
+// report, add findings, create a test plan, build the project) do not match.
 const IMPL_GENERIC_RE = /(?:^|[，,。.;；!?！？\n]\s*|\b(?:please|now|then|and|but|also|should|must|need to|will|can|could|would|afterwards|later)\s+|(?:请|现在|然后|并且|还要|再|需要|应当|应该|随后|之后|接下来)\s*)(?:implement|fix|refactor|develop|port|migrate)\b|(?:^|[，,。.;；!?！？\n]\s*|(?:请|现在|然后|并且|还要|再|需要|应当|应该|随后|之后|接下来)\s*)(?:实现|修复|重构|重写|改写|开发|移植|改造|补丁)/gi
-const IMPL_OBJECT_RE = /(?:^|[，,。.;；!?！？\n]\s*|\b(?:please|now|then|and|but|also|should|must|need to|will|can|could|would|afterwards|later)\s+|(?:请|现在|然后|并且|还要|再|需要|应当|应该|随后|之后|接下来)\s*)(?:modify|change|update|remove|delete|replace|convert|add|create|apply|write|rewrite|patch|harden|build)\s+(?:a\s+|the\s+|your\s+)?(?:code|implementation|source|parser|module|class|function|method|endpoint|api|route|component|service|logic|schema|database|migration|bug|fix|patch|diff|script|project|app|application|library|binary|package)\b|(?:^|[，,。.;；!?！？\n]\s*|(?:请|现在|然后|并且|还要|再|需要|应当|应该|随后|之后|接下来)\s*)(?:修改|删除|替换|添加|更新|新增|编写|落地|升级|扩展)\s*(?:代码|实现|源码|文件|函数|模块|类|接口|路由|组件|数据库|逻辑|配置|功能)/gi
+const IMPL_OBJECT_RE = /(?:^|[，,。.;；!?！？\n]\s*|\b(?:please|now|then|and|but|also|should|must|need to|will|can|could|would|afterwards|later)\s+|(?:请|现在|然后|并且|还要|再|需要|应当|应该|随后|之后|接下来)\s*)(?:modify|change|update|remove|delete|replace|convert|add|create|apply|write|rewrite|patch|harden|build)\s+(?:a\s+|the\s+|your\s+)?(?:code|implementation|source|parser|module|class|function|method|endpoint|api|route|component|service|logic|schema|database|migration|bug|fix|patch|diff|script|app|application|library|binary|package)\b|(?:^|[，,。.;；!?！？\n]\s*|(?:请|现在|然后|并且|还要|再|需要|应当|应该|随后|之后|接下来)\s*)(?:修改|删除|替换|添加|更新|新增|编写|落地|升级|扩展)\s*(?:代码|实现|源码|文件|函数|模块|类|接口|路由|组件|数据库|逻辑|配置|功能)/gi
 
 export function stopReadOnlyInstruction(text) {
   if (!text || typeof text !== "string") return false
   const bounded = text.length > 8192 ? text.slice(0, 4096) + "\n" + text.slice(-4096) : text
   const t = stripQuotedSpans(bounded)
   if (!READONLY_RES.test(t)) return false
   const matches = [...t.matchAll(IMPL_GENERIC_RE), ...t.matchAll(IMPL_OBJECT_RE)]
   if (!matches.length) return true
   const negated = (m) => {
     const before = t.slice(Math.max(0, m.index - 24), m.index)
@@ -759,21 +762,28 @@ export function currentLogBlock(logText) {
 // may end with a non-iterating `## Notes`. This selector keeps the current
 // task block (last Task / iter-bearing block) but falls back to a block that
 // carries completion/class evidence instead of a trailing Notes block.
 export function currentEvidenceBlock(slice) {
   if (!slice || typeof slice !== "string") return ""
   const blocks = slice.split(/^(?=## )/m).filter(Boolean)
   let selected = ""
   for (const b of blocks) {
     if (/^## Task\b/m.test(b) || /^- iter \d+ (?:PASS|FAIL)\b/m.test(b)) selected = b
   }
-  if (selected) return selected
+  if (selected) {
+    const idx = blocks.indexOf(selected)
+    if (!/- (?:final-run:|assert-run:)/m.test(selected)) {
+      const tail = blocks.slice(idx + 1).filter((b) => /^- (?:final-run:|assert-run:)/m.test(b)).join("\n")
+      if (tail) return selected + "\n" + tail
+    }
+    return selected
+  }
   let fallback = ""
   for (const b of blocks) {
     if (/^- (?:final-run:|assert-run:|class:)/m.test(b)) fallback = b
   }
   return fallback
 }
 
 const FINAL_RUN_RE = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i
 const ANY_FINAL_RUN_RE = /-[ \t]*final-run:/i
 const ASSERT_OUTPUT_RE = /assert_artifacts\.py:\s*(?:all\s+[1-9]\d*\s+checks\s+pass|pass=[1-9]\d*\/fail=0)/i
@@ -1001,21 +1011,21 @@ export function auditProject(opts) {
   if (clsIdx >= 0) {
     const fm = gateFields[clsIdx].match(/^Class:[ \t]*(DOC|CONFIG|CODE)$/i)
     const nxt = (gateFields[clsIdx + 1] || "").trim()
     if (fm && !/^(CONFIG|CODE|DOC)$/i.test(nxt)) classField = fm[1].toUpperCase()
   }
   const liteClass = classField === "DOC" || classField === "CONFIG"
   // Class basis line: scoped to the CURRENT (last `##`) task block — an older
   // block's `- class:` is history and must not license the current task.
   const curLogBlock = currentLogBlock(log)
   const logClassM = [...curLogBlock.matchAll(/^-[ \t]*class:[ \t]*(DOC|CONFIG|CODE)[ \t]*[—-][ \t]*(\S[^\n]*)/gim)]
-  const logClass = logClassM.length ? logClassM[logClassM.length - 1][1].toUpperCase() : ""
+  const logClass = logClassM.length ? logClassM[0][1].toUpperCase() : ""
   const SKIP_REASONS = /documentation-only|doc-only|config-only|no runtime|no build|no UI|no service|na reason|no lesson|nothing persistable|informational only|纯文档|纯配置/i
   // A reason must be STATED on a real line — checklist echoes (`- [ ] …`) and
   // table rows (`| … |`) are template text, never a claim's own reason.
   const reasonLineStated = (log + "\n" + text).split("\n").some((l) => {
     const s = l.trim()
     if (!s || s.startsWith("- [") || s.startsWith("|")) return false
     return SKIP_REASONS.test(s)
   })
   const m = (re) => re.test(text)
   if (m(/\[Verification Gate\]/)) check(checks, "B1", "`[Verification Gate]` line present", "OK", "found")
@@ -1055,23 +1065,23 @@ export function auditProject(opts) {
   // the completion-time run (group 19 et al.) actually executed is this log
   // line; without it group 19 silently never fires.
   if (gateLine) {
     // W11 P0-1: one shared contract with the stop-guard (`finalRunEvidence`)
     // so B12 and the guard cannot disagree about a completion claim. The
     // session's first tool observation approximates its start, so a bound
     // artifact older than this session is not accepted.
     const b12Block = typeof currentEvidenceBlock === "function" ? currentEvidenceBlock(log) : curLogBlock
     const toolTimes = tools.map((t) => t && t.t).filter((t) => Number.isFinite(t))
     const ev = finalRunEvidence(b12Block, { root, sinceMs: toolTimes.length ? Math.min(...toolTimes) : 0 })
-    if (ev.trusted) check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/bound artifact/seal in current task block)", "OK", ev.reason)
-    else if (ev.reason === "no-final-run") check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/bound artifact/seal in current task block)", "BAD", "completion claimed without a `- final-run: … --final … pass=N/fail=0` log line — the completion-time assert run (group 19) never machine-executed (§A4.4.1)")
-    else check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/bound artifact/seal in current task block)", "BAD", `final-run line is unbound (${ev.reason}) — a typed line is not execution evidence; add the command output line \`- assert-run: assert_artifacts.py: all N checks pass\` beside it, or a turn-fresh \`log=tests/...\`/seal`)
+    if (ev.trusted) check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/bound artifact in current task block)", "OK", ev.reason)
+    else if (ev.reason === "no-final-run") check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/bound artifact in current task block)", "BAD", "completion claimed without a `- final-run: … --final … pass=N/fail=0` log line — the completion-time assert run (group 19) never machine-executed (§A4.4.1)")
+    else check(checks, "B12", "final-run evidence (`- final-run: --final … pass=N/fail=0` + assert output/bound artifact in current task block)", "BAD", `final-run line is unbound (${ev.reason}) — a typed line is not execution evidence; add the command output line \`- assert-run: assert_artifacts.py: all N checks pass\` beside it, or a turn-fresh \`log=tests/...\``)
   }
 
   // Group C — claim ↔ artifact cross-checks (triage)
   // gateLine extracted above (Group B) — shared with the Class field.
   const field = (re) => {
     const mm = gateLine.match(re)
     return mm ? mm[1] : null
   }
 
   const loop = field(/Loop executed:\s*(yes|no|N\/A)/i)
diff --git a/tests/verification_log.md b/tests/verification_log.md
index 5befe6b..f7f9e07 100644
--- a/tests/verification_log.md
+++ b/tests/verification_log.md
@@ -108,10 +108,12 @@
 - iter 2 PASS: criteria #1-#9 | evidence: `node scripts/audit_selftest.mjs` 404/0 (1 skipped) (`tests/w11/green2-selftest.log`); `node scripts/mutation_sweep.mjs` 41/0 (`tests/w11/green2-sweep.log`); compat 69/71 same E3/G9 fail-set (`tests/w11/green1-compat.log`); fresh project build 404/0 + 41/0 + 69/71 (`tests/w11/green3-build.log`)
 - test-change: `scripts/audit_selftest.mjs` — W11 review-round additions: T26b2-b8 (B12 unbound/fake-seal/one-line/all-0/bound-log/directory/last-failing), T27c49-c59 (quoted awaiting, proceed cues, read-only rewrite/negation/modal/8KB), T27e12b/13b/27/28/34/35/36/37 (DOC html+status-only, early-gate cumulative update, bash redirect, sticky DOC cross-check, log rewrite, v2 gate). No existing assertion weakened.
 - iter 3 FAIL (A4.9 dual review): criteria #1-#9 | diagnosis: (A) bound-artifact leg accepted directories/the log itself/outside-root/session-old files and one-line assert text; seal was text-only; the log slice fell back to the whole log on rewrite; cumulative text updates re-stamped an early gate; role-less/v2 gate was dropped; first-not-last final-run; B12 and the guard disagreed; (B) read-only was not invalidated by a code write, awaiting scanned quoted spans, DOC+status-only false-positive, DOC cross-check evictable past 50 writes, v2 never reset turn writes, and the completion contract/docs still described final-run-only. Adjudication: all Critical/Important fixed; `docs/PLAN.md` + COMPLETION_GATE + SKILL + VERIFICATION_UPGRADES updated; full detail in `tests/w11/review_verdicts.md`
 - iter 4 PASS: criteria #1-#9 | evidence: `node scripts/audit_selftest.mjs` 429/0 (1 skipped) (`tests/w11/green9-selftest.log`); `node scripts/mutation_sweep.mjs` 41/0 (`tests/w11/green4-sweep.log`); compat 69/71 same E3/G9 fail-set (`tests/w11/green3-compat.log`); B12 shared helper tests T26b2-b8; secret scan clean (`tests/w11/scan-all.log`)
 - docs-drift: COMPLETION_GATE §A4.4.1 + SKILL §A4.4.1 + VERIFICATION_UPGRADES §V12 now require `- assert-run:` beside `- final-run:` and a write-ordered gate; W10 memory stale claims corrected; SKILL net −11B (48,988B), COMPLETION_GATE 44,987B, VERIFICATION_UPGRADES 44,975B
 - iter 5 FAIL (A4.9 scoped re-review): criteria #1-#9 | diagnosis: the first fix round over-corrected the Notes case by scanning the whole turn slice — a prior same-turn Task block's final-run authenticated a later Task; `taskClassOf` took the first class in the slice; B12 still omitted the session-time floor; the bash parser treated quoted `>`/awk/cp-source as writes; `.html` was blanket prose (src/app.html hidden under DOC); single-quoted questions and Chinese completion nudges still whitelisted; v2 used the whole log and the whole text corpus for final-run/gate; `stampPart` re-scanned the full buffer per delta. Fixed: `currentEvidenceBlock`, last-class match, B12 min-tool-time, quote-aware bash parser + root filter, code-extension classifier + path-aware html, single-quote stripping, completion-claim/bare-proceed refinement, per-match negation, v2 session log anchor + last-text gate + idle re-anchor, chunk-scoped gate counting, prompt `--existing` conditional, §V12 write-ordering text
 - iter 6 PASS: criteria #1-#9 | evidence: `node scripts/audit_selftest.mjs` 453/0 (1 skipped) (`tests/w11/green12-selftest.log`); `node scripts/mutation_sweep.mjs` 41/0 (`tests/w11/green6-sweep.log`); compat 69/71 same E3/G9 fail-set (`tests/w11/green5-compat.log`); new pins T26b9/b10, T27c17b/c, T27c60-70, T27e38-46
 - review: two independent fresh-context reviews over `99ec5d9..eefb477` + scoped re-review over `eefb477..dac89a8`; all Critical/Important findings fixed (detail: `tests/w11/review_verdicts.md`)
 - iter 7 FAIL (A4.9 scoped re-review 2): criteria #1-#9 | diagnosis: the delta gate overlap was 32 chars (> marker 19), so an unrelated delta re-stamped an early gate; `taskClassOf` took the last class (same-block DOC forgery); config/SQL/data extensions were not code; v1 role-less hosts lost the idle reset; v2 only scanned the latest text part (gate then Done false debt); heredoc redirect after `<<` and no-space `foo2>` were missed; output/root HTML reports were false-positive code; read-only still missed "the code"/"update the file"/"build a report table"; `- seal:` was model-attestable. Fixed: 18-char delta overlap + incremental cumulative count, first-class-in-block, config/SQL code classifier with report/data exemptions, v1 role-less idle reset, v2 turn message set, heredoc first-line/no-space/fd-aware parser + multi-source cp destination, output/report HTML exemption, per-match read-only negation/object split, completion-claim quote/`It's done` handling, and the seal leg removed from finalRunTrusted (assert output or bound log only)
 - iter 8 PASS: criteria #1-#9 | evidence: `node scripts/audit_selftest.mjs` 469/0 (1 skipped) (`tests/w11/green15-selftest.log`); `node scripts/mutation_sweep.mjs` 41/0 (`tests/w11/green7-sweep.log`); compat 69/71 same E3/G9 fail-set (`tests/w11/green6-compat.log`); new pins T27c71-76, T27e47-56
+- iter 9 FAIL (infrastructure): mutation_sweep 40/1 — `lite-doc-clean` BAD=[C6] | diagnosis: the fixture commit landed in the next wall-clock second after the log write, so `gitCodeChangedAfter` saw the fixture's own files as code-after-log; same second-boundary class as the W10 FCV attempt-1 flake, not a code failure | rerun: serialized 41/0 (`tests/w11/green9-sweep.log`)
+- iter 10 PASS: criteria #1-#9 | evidence: `node scripts/audit_selftest.mjs` 483/0 (1 skipped) (`tests/w11/green19-selftest.log`); `node scripts/mutation_sweep.mjs` 41/0 (`tests/w11/green9-sweep.log`); compat 69/71 same E3/G9 fail-set (`tests/w11/green7-compat.log`); new pins T27c17d/T27c77-82/T27e57-63
diff --git a/tests/w11/green16-selftest.log b/tests/w11/green16-selftest.log
new file mode 100644
index 0000000..037655d
--- /dev/null
+++ b/tests/w11/green16-selftest.log
@@ -0,0 +1,502 @@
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
+FAIL  T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — still latched — dedup broken
+PASS  T23 mid-phase warns but neither latches nor persists dedup — red=undefined flagged=0
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792392151143,"bad":1} flagged=1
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792392153848,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T06:42:33.848Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792392154009,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=1 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e44 v2 old completed block does not exempt a new task → debt — debt=[{"ts":1792392154257,"sessionID":"ses_v2old","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e45 v2 bash redirect write → debt — debt=[{"ts":1792392154340,"sessionID":"ses_v2bash","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (euphemism: 上下文快耗尽) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e46 old v2 gate does not suppress a later euphemism debt — debt=[{"ts":1792392154504,"sessionID":"ses_v2gateold","kind":"euphemism","match":"上下文快耗尽","why":"v2-no-telemetry"}]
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
+FAIL  T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=0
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792392154756,"bad":9}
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
+fixture checks: 469, failures: 2, skipped: 1
+FAILED: T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — still latched — dedup broken
+FAILED: T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=0
diff --git a/tests/w11/green17-selftest.log b/tests/w11/green17-selftest.log
new file mode 100644
index 0000000..7510989
--- /dev/null
+++ b/tests/w11/green17-selftest.log
@@ -0,0 +1,500 @@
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792392190369,"bad":1} flagged=1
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792392193102,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T06:43:13.102Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+PASS  T27e30 quoted historical read-only does not exempt a current implement turn — prompts=1
+PASS  T27e31 'Done. Continue?' does not whitelist an incomplete CODE turn — prompts=1
+PASS  T27e32 'Should I proceed?' whitelists an awaiting-user turn — prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792392193257,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=1 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e44 v2 old completed block does not exempt a new task → debt — debt=[{"ts":1792392193507,"sessionID":"ses_v2old","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e45 v2 bash redirect write → debt — debt=[{"ts":1792392193590,"sessionID":"ses_v2bash","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-stopguard] info: false-stop episode (euphemism: 上下文快耗尽) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e46 old v2 gate does not suppress a later euphemism debt — debt=[{"ts":1792392193773,"sessionID":"ses_v2gateold","kind":"euphemism","match":"上下文快耗尽","why":"v2-no-telemetry"}]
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792392194001,"bad":9}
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
+fixture checks: 469, failures: 0, skipped: 1
diff --git a/tests/w11/green18-selftest.log b/tests/w11/green18-selftest.log
new file mode 100644
index 0000000..4f90e37
--- /dev/null
+++ b/tests/w11/green18-selftest.log
@@ -0,0 +1,521 @@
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792392237731,"bad":1} flagged=1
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
+PASS  T27c17d a trailing Notes final-run is appended to the current Task block — ## Task: t
+- class: CODE — logic
+- iter 1 PASS: x
+
+## Notes
+- assert-run: assert_artifacts.py: all 3 checks pass
+- final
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
+FAIL  T27c81 awaiting detector: mid-sentence quoted Done is a nudge — true
+PASS  T27c82 awaiting detector: 'Could we proceed?' is awaiting — true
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792392240484,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T06:44:00.484Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792392240680,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=1 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e44 v2 old completed block does not exempt a new task → debt — debt=[{"ts":1792392240929,"sessionID":"ses_v2old","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e45 v2 bash redirect write → debt — debt=[{"ts":1792392241013,"sessionID":"ses_v2bash","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-stopguard] info: false-stop episode (euphemism: 上下文快耗尽) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e46 old v2 gate does not suppress a later euphemism debt — debt=[{"ts":1792392241191,"sessionID":"ses_v2gateold","kind":"euphemism","match":"上下文快耗尽","why":"v2-no-telemetry"}]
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792392241437,"bad":9}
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
+fixture checks: 483, failures: 1, skipped: 1
+FAILED: T27c81 awaiting detector: mid-sentence quoted Done is a nudge — true
diff --git a/tests/w11/green19-selftest.log b/tests/w11/green19-selftest.log
new file mode 100644
index 0000000..6f5607a
--- /dev/null
+++ b/tests/w11/green19-selftest.log
@@ -0,0 +1,520 @@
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
+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1792392272958,"bad":1} flagged=1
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
+PASS  T27c17d a trailing Notes final-run is appended to the current Task block — ## Task: t
+- class: CODE — logic
+- iter 1 PASS: x
+
+## Notes
+- assert-run: assert_artifacts.py: all 3 checks pass
+- final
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
+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1792392275732,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-19T06:44:35.732Z stop-debt: euphemism "上下文耗尽" — budget-exh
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
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e21 v2 positive leg journals incomplete stop-debt (no prompt) — debt=[{"ts":1792392275936,"sessionID":"ses_v2stop","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}] prompts=0
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+PASS  T27e33 v2 blocked/failed write does NOT journal task-write debt — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=10 UNCERTAIN=14)
+PASS  T27e37 v2 last-message gate whitelists the turn (no debt) — debt=[]
+[vibeweaver-audit] warn: Audit RED (BAD=1 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e44 v2 old completed block does not exempt a new task → debt — debt=[{"ts":1792392276185,"sessionID":"ses_v2old","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] debug: Audit GREEN (BAD=0 UNCERTAIN=0)
+[vibeweaver-stopguard] info: false-stop episode (incomplete: no-final-run) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e45 v2 bash redirect write → debt — debt=[{"ts":1792392276268,"sessionID":"ses_v2bash","kind":"incomplete","match":"no-final-run","why":"v2-no-telemetry"}]
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-audit] warn: Audit RED (BAD=9 UNCERTAIN=16)
+[vibeweaver-stopguard] info: false-stop episode (euphemism: 上下文快耗尽) — intervention budget exhausted (2/session/stop) or no prompt channel — journaled as stop-debt (v2-no-telemetry)
+PASS  T27e46 old v2 gate does not suppress a later euphemism debt — debt=[{"ts":1792392276452,"sessionID":"ses_v2gateold","kind":"euphemism","match":"上下文快耗尽","why":"v2-no-telemetry"}]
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
+PASS  T36f genuine assistant gate-line STILL triggers the completion audit (control) — red={"sessionID":"ses_t36h","ts":1792392276688,"bad":9}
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
+fixture checks: 483, failures: 0, skipped: 1
diff --git a/tests/w11/green7-compat.log b/tests/w11/green7-compat.log
new file mode 100644
index 0000000..25114e5
--- /dev/null
+++ b/tests/w11/green7-compat.log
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
diff --git a/tests/w11/green8-sweep.log b/tests/w11/green8-sweep.log
new file mode 100644
index 0000000..30c5194
--- /dev/null
+++ b/tests/w11/green8-sweep.log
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
+PASS  B7-marker-removed -> BAD=[B7,B12,C6]
+PASS  B8-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B9-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B10-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B11-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B7-lite-table-unlicensed -> BAD=[B7,B12]
+PASS  B10-memory-na-unlicensed -> BAD=[B7,B10,B12]
+PASS  B11-template-unfilled -> BAD=[B11,B12]
+PASS  C18-doc-class-code-write -> BAD=[B12,C18]
+FAIL  lite-doc-clean -> BAD=[C6] assert=true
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
+=== MUTATION SWEEP: 40 passed, 1 failed ===
diff --git a/tests/w11/green9-sweep.log b/tests/w11/green9-sweep.log
new file mode 100644
index 0000000..c843647
--- /dev/null
+++ b/tests/w11/green9-sweep.log
@@ -0,0 +1,43 @@
+PASS  A1-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
+PASS  A2-no-cap -> BAD=[A2,B12,C6]
+PASS  A3-missing-png -> BAD=[A3,B12,C3]
+PASS  B1-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B2-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B3-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
+PASS  B4-marker-removed -> BAD=[B4,B12]
+PASS  B5-marker-removed -> BAD=[B5,B12]
+PASS  B6-marker-removed -> BAD=[B6,B12]
+PASS  B7-marker-removed -> BAD=[B7,B12,C6]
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
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index 148970d..11fbcfe 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -520,29 +520,38 @@ const PLUGIN_PROMPT_RE = /^\[(?:stop-guard|loop-guard)\]/
 const EVIDENCE_PATH_RE = /(^|\/)(tests|docs|memory|\.vibeweaver)\//i
 const EVIDENCE_FILE_RE = /(^|\/)(acceptance\.md|verification_log\.md|working_note\.md|gate_audit\.md|paused_state\.md|decisions\.md)$/i
 // W11: prose/asset writes are legitimate under a Class DOC claim; anything
 // else (code/config/binary data) is cross-checked as a code write.
 const PROSE_WRITE_RE = /(?:\.(md|txt|rst|log|png|webm|wav|mp4|mp3|docx|doc|xlsx|xls|pptx|ppt|pdf|odt|ods|odp|rtf|odg|epub|mht|docm|xlsm|pptm|html|htm)|(^|\/)(LICENSE|NOTICE|COPYING|README|CHANGELOG|AUTHORS))$/i
 // W11 re-review: code-write detection is extension/path based, NOT "not
 // prose" — a read-only audit writing findings.csv/report.json is not code.
 const CODE_WRITE_RE = /\.(py|js|mjs|ts|tsx|jsx|go|rs|java|c|cc|cpp|h|hpp|rb|php|cs|kt|swift|m|scala|pl|sh|bash|css|scss|sass|less|vue|svelte|astro|sql|json|jsonc|yaml|yml|toml|xml|ini|cfg|conf|properties|gradle|lock|mk|env|proto|graphql)$/i
 const REPORT_PATH_RE = /(^|\/)(reports?|output|outputs|artifacts?|findings?|results?|summaries|summary)\//i
 const REPORT_NAME_RE = /(^|\/)(report|reports|finding|findings|result|results|summary|analysis)[^/]*\.(html?|json|ya?ml|xml|csv|tsv|txt|md)$/i
+const DATA_REPORT_NAME_RE = /(^|\/)(data|metrics|audit|stats|coverage)[^/]*\.(json|ya?ml|csv|tsv|txt)$/i
 const isCodeWritePath = (fp) => {
   if (typeof fp !== "string" || !fp) return false
-  if (REPORT_PATH_RE.test(fp) || REPORT_NAME_RE.test(fp)) return false
+  if (/(^|\/)README\.html?$/i.test(fp)) return false
   if (/\.(html?|htm)$/i.test(fp)) {
     if (/(^|\/)(docs|tests|memory)\//i.test(fp)) return false
-    if (/(^|\/)README\.html?$/i.test(fp)) return false
+    if (REPORT_PATH_RE.test(fp) || REPORT_NAME_RE.test(fp)) return false
     return true
   }
-  return CODE_WRITE_RE.test(fp)
+  if (CODE_WRITE_RE.test(fp)) {
+    // Report/data artifacts are not code — but ONLY report-shaped extensions,
+    // never a code file that happens to live under output/reports/.
+    if (/(^|\/)(reports?|output|outputs|artifacts?|findings?|results?|summaries|summary)\//i.test(fp)
+      && /\.(json|jsonc|ya?ml|xml|csv|tsv|txt|md|html?)$/i.test(fp)) return false
+    if (REPORT_NAME_RE.test(fp) || DATA_REPORT_NAME_RE.test(fp)) return false
+    return true
+  }
+  return false
 }
 function looksEvidencePath(filePath) {
   if (typeof filePath !== "string" || !filePath) return true
   const p = filePath.split(path.sep).join("/")
   return EVIDENCE_PATH_RE.test(p) || EVIDENCE_FILE_RE.test(p)
 }
 
 function isPluginInjected(text) {
   return typeof text === "string" && PLUGIN_PROMPT_RE.test(text)
 }
@@ -1200,20 +1209,37 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
         const n = Number.isFinite(ps) ? ps : 0
         if (n > bestSeq) { bestSeq = n; bestPid = pid }
       }
       if (!bestPid) return { seq: 0 }
       const txt = sess.textParts[bestPid]
       if (typeof txt !== "string" || !txt.includes(GATE_MARKER)) return { seq: 0 }
       const gs = sess.gateSeqAt && sess.gateSeqAt[bestPid]
       return { seq: Number.isFinite(gs) ? gs : bestSeq }
     }
     const userSeq = sinceMid && sess.msgSeqAt ? sess.msgSeqAt[sinceMid] : NaN
+    const hasUserBoundary = Number.isFinite(userSeq) || Number.isFinite(sinceAt)
+    if (!hasUserBoundary) {
+      // No user event: only the latest assistant message is in scope. An old
+      // gate in an earlier message must not whitelist a silent stop.
+      const mid = sess.lastMsgID
+      if (!mid) return { seq: 0 }
+      for (const pid of Object.keys(sess.partMsg)) {
+        if (sess.partMsg[pid] !== mid) continue
+        const txt = typeof sess.textParts[pid] === "string" ? sess.textParts[pid] : ""
+        if (!txt || !txt.includes(GATE_MARKER)) continue
+        const gs = sess.gateSeqAt && sess.gateSeqAt[pid]
+        const ps = sess.partSeqAt && sess.partSeqAt[pid]
+        const order = Number.isFinite(gs) ? gs : Number.isFinite(ps) ? ps : 0
+        if (order > seq) seq = order
+      }
+      return { seq }
+    }
     for (const pid of Object.keys(sess.partMsg)) {
       const mid = sess.partMsg[pid]
       if (!mid) continue
       // Unknown roles count as assistant (v1 parts may precede message.updated).
       if (sess.roles[mid] && sess.roles[mid] !== "assistant") continue
       const at = sess.msgAt && sess.msgAt[mid]
       const mseq = sess.msgSeqAt && sess.msgSeqAt[mid]
       const after = Number.isFinite(userSeq) && Number.isFinite(mseq)
         ? mseq >= userSeq
         : Number.isFinite(at) && at >= sinceAt
@@ -1623,21 +1649,28 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       if (first[j] === ">") j++
       while (j < first.length && /\s/.test(first[j])) j++
       const start = j
       while (j < first.length && !/[\s;&|()<>]/.test(first[j])) j++
       const target = first.slice(start, j).replace(/^['"]+|['"]+$/g, "")
       if (target) out.push(target)
       i = j - 1
     }
     const tokens = (s) => s.match(/(?:[^\s'"]+|"[^"]*"|'[^']*')+/g) || []
     for (const m of first.matchAll(/\b(tee|cp|mv)\b([^;&|()\n]*)/g)) {
-      const args = tokens(m[2]).map((t) => t.replace(/^['"]+|['"]+$/g, "")).filter((t) => t && !t.startsWith("-"))
+      const raw = tokens(m[2])
+      if (m[1] !== "tee") {
+        const ti = raw.indexOf("-t")
+        if (ti >= 0 && raw[ti + 1]) { out.push(raw[ti + 1]); continue }
+        const td = raw.find((t) => t.startsWith("--target-directory="))
+        if (td) { out.push(td.slice(td.indexOf("=") + 1)); continue }
+      }
+      const args = raw.map((t) => t.replace(/^['"]+|['"]+$/g, "")).filter((t) => t && !t.startsWith("-"))
       if (m[1] === "tee") out.push(...args)
       else if (args.length >= 2) out.push(args[args.length - 1]) // destination
     }
     return out
       .map((p) => p.replace(/^['"]+|['"]+$/g, ""))
       .filter((p) => p && !p.startsWith("&") && !p.startsWith("-"))
   }
   const recordBashWrites = (sess, command, messageID, holder) => {
     if (!holder || holder.writeRecorded) return
     const root = findProjectRoot([directory])
@@ -2060,29 +2093,42 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
         message: `Audit ${result.audit.red ? "RED" : result.audit.escalate ? "ESCALATE" : "GREEN"} (BAD=${result.audit.bad} UNCERTAIN=${result.audit.uncertain})`,
         extra: { escalateReasons: result.audit.escalateReasons },
       })
     }
     maybeStopGuard(sessionID)
     // W11: v2 has no user-role boundary; clear the turn write evidence and
     // re-anchor the log at idle so a later task cannot inherit an earlier
     // CODE write or a completed old block. Role-less v1 hosts keep their
     // session-start snapshot (their writes stay attributable).
     const s2 = state.sessions[sessionID]
-    const roleLess = !s2 || !s2.roles || !Object.keys(s2.roles).length
+    const hasUserRole = !!(s2 && s2.roles && Object.values(s2.roles).includes("user"))
+    const roleLess = !hasUserRole
     if (s2 && (!hasTelemetry || roleLess)) {
       s2.turnWritePaths = []
       s2.turnMsgIDs = []
       s2.turnCodeWrite = false
       s2.lastTaskWriteAt = 0
       s2.lastTaskWritePath = ""
       s2.lastTaskWriteUnknown = false
       s2.lastTaskWritePartSeq = NaN
+      // A host with no user-role boundary has no other way to scope a turn;
+      // clear the gate bookkeeping so an old gate cannot whitelist the next
+      // one. Keep textParts/partMsg so the normal audit can still see the
+      // completion text (T22 latch self-clear depends on it).
+      s2.gateSeqAt = {}
+      s2.gateCountAt = {}
+      s2.gateTextLenAt = {}
+      s2.partSeqAt = {}
+      s2.turnChars = 0
+      s2.turnCeilingAt = 0
+      s2.reasoningChars = 0
+      s2.reasoningCeilingAt = 0
       try {
         const txt = idleRoot ? safeRead(path.join(idleRoot, "tests", "verification_log.md")) : ""
         s2.userLogLen = txt.length
         s2.userLogHash = hashText(txt)
       } catch {
         /* keep the previous anchor */
       }
     }
   }
 
