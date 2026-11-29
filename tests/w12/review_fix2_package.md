# W12 scoped re-review 2 — 90df726..ce57d72

## git log
ce57d72 fix(w12): natural Class-E approvals, comment/<<- heredoc, report index/config scope

## diff --stat
 CHANGELOG.md                       |  2 +-
 memory/fix_w12_leftover_closure.md |  2 +-
 scripts/audit_selftest.mjs         | 34 ++++++++++++++++++++++++++++++++++
 scripts/vibeweaver-audit-core.js   | 28 ++++++++++++++++------------
 vibeweaver-audit.js                | 35 +++++++++++++++++++++++++++--------
 5 files changed, 79 insertions(+), 22 deletions(-)

## open findings
Class-E denials/natural approvals/generic grants.
Comment `<<` and `<<-` heredoc parser.
output/index.html and output config names.
Seal verifier parity (diagnostic).
Repo payload + README/CHANGELOG.
Warn once/session.

## diff -U10
diff --git a/CHANGELOG.md b/CHANGELOG.md
index 39e3293..9847c2f 100644
--- a/CHANGELOG.md
+++ b/CHANGELOG.md
@@ -16,21 +16,21 @@ W11 交付后列出的 8 项遗留：paused_state/Class-E 可伪造、tool-frequ
 
 - **P2-6 paused/Class-E 可见化**：`tests/paused_state.md` 必须满足 §3.4 字段（gate/question/options≥2/default-if-continue/state）**且最后一条 assistant 消息含 `[PAUSED]`** 才 whitelist；`Class-E` 必须同时有 “approved by user” 记录、最后 user 消息的批准线索、assistant 的 Class-E 声明。隐藏文件不再能自我豁免。
 - **P2-4 高频工具 warn-only 层**：默认 ≥120 次变参同工具调用写一条 advisory 日志（每 session 一次），不 abort、不 prompt；`loopGuardToolFrequencyMin` 显式配置仍恢复旧 abort 行为，`loopGuardToolFrequencyWarnMin` 可调 warn 阈值（最小 20）。
 - **verified seal（诊断）**：`verifyEvidenceManifest` 复算 `tests/evidence_manifest.json` 的文件哈希与 `code_fingerprint`，tamper 后失效；但 `- seal:` 单独**不构成完成证据**（manifest 证明树内容，不证明 assert 跑过；D-W12-2）。完成仍要求 assert-run 或绑定日志。
 - **分类器/shell 边界**：`output/app.html`、`src/report.json`、`Makefile`、`Dockerfile`、`src/config.json`、`db/migrate.sql` 均按 code；`output/report.html`、`data.json`、`table.json` 为 report/data；bash 增加 heredoc 首行、`foo2>`、`tee`、`cp/mv -t/--target-directory/-rt`。
 - **mutation sweep**：新增 3 个 W11/W12 分类器变体（output HTML / src report JSON / Makefile → C18 BAD），sweep 44/0。
 - **repo 发布**：payload + 双语 CHANGELOG 同步，repo commit + push（commit 见交付输出）。
 
 ### 验证
 
-`node scripts/audit_selftest.mjs` 535/0（1 skipped）· `node scripts/mutation_sweep.mjs` 44/0 · compat 69/71（E3/G9 pre-existing）· assert 30/0 · seal VERIFIED · 四副本 cmp clean · FCV pass。
+`node scripts/audit_selftest.mjs` 552/0（1 skipped）· `node scripts/mutation_sweep.mjs` 44/0 · compat 69/71（E3/G9 pre-existing）· assert 30/0 · seal VERIFIED · 四副本 cmp clean · FCV pass。
 
 ---
 
 ## 2026-10-19 修改：W11 stop-guard 盲区收口（P0-1..P0-5 / P1-1..P1-5）
 
 ### 来源
 
 `docs/HANDOFF_W10_BLINDSPOTS_20261019.md` 只读复查：W10 主路径已绿，但仍有可被模型主动利用的 false negative——自报 `final-run`、同 session 旧任务豁免、提前 gate、伪造 `Class: DOC`、只读/等待判定的引号与问号漏洞、messageID churn 重置上限、无 input 写入与 v2 失败写入的证据口径。
 
 ### 修改
diff --git a/memory/fix_w12_leftover_closure.md b/memory/fix_w12_leftover_closure.md
index 3774760..520a460 100644
--- a/memory/fix_w12_leftover_closure.md
+++ b/memory/fix_w12_leftover_closure.md
@@ -33,11 +33,11 @@ W11 交付后仍有 8 项遗留：paused_state/Class-E 文件可被模型伪造
 ## ADR / accepted boundaries
 
 - D-W12-1：无信任宿主时，手写 final-run + assert 文本仍可伪造；verified seal 提高成本但不构成密码学证明。
 - D-W12-2：verified seal 是诊断工具，不取代 D-W11-4；seal-only 仍不支持。
 - D-W12-3：v2 保持 debt-only（无 user-role whitelist）。
 - D-W12-4：role-less v1 在 idle 重置（跨任务安全优先，mid-task idle 残差记录）。
 - D-W12-5：repo commit + push 由用户“清空遗留项”指令授权，仅发布 payload + 双语 CHANGELOG。
 
 ## Evidence
 
-RED: `tests/w12/red-selftest.log`（pre-W12 TypeError: pausedPacketValid is not a function；T44 helper-missing）。GREEN: `tests/w12/green6-selftest.log` 535/0、`tests/w12/green3-sweep.log` 44/0、compat 69/71。最终 assert/seal/sync/FCV 见 `tests/w12/final-*`、`tests/w12/fcv_report.md`。
+RED: `tests/w12/red-selftest.log`（pre-W12 TypeError: pausedPacketValid is not a function；T44 helper-missing）。GREEN: `tests/w12/green6-selftest.log` 552/0、`tests/w12/green3-sweep.log` 44/0、compat 69/71。最终 assert/seal/sync/FCV 见 `tests/w12/final-*`、`tests/w12/fcv_report.md`。
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index cfbd6d7..c3c1847 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -2414,20 +2414,36 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   rec("T27c96 Class-E record: 'unapproved' line is invalid", classERecordValid("D-1 | Class-E | unapproved | deploy") === false, "unapproved")
   rec("T27c97 Class-E user approval: 批准 Class-E is accepted", classEUserApproval("批准 Class-E 部署") === true, "approved-text")
   rec("T27c98 Class-E user approval: 不同意 is rejected", classEUserApproval("不同意 Class-E 部署。") === false, "denied")
   rec("T27c99 Class-E user approval: 'approved plan' mention is not a grant", classEUserApproval("Please implement the approved plan.") === false, "mention")
   rec("T27c100 Class-E user approval: 'I approve' is a grant", classEUserApproval("I approve the Class-E deployment.") === true, "grant")
   rec("T27c101 Class-E declaration: 'not approved' is rejected", classEDeclaration("Class-E is not approved.") === false, "negated")
   rec("T27c102 paused packet: documented one-liner is valid",
     pausedPacketValid("[PAUSED] gate=x | question=q | options=(a),(b) | default-if-continue=(a) | state=s") === true, "one-liner")
   rec("T27c103 paused declaration: negated [PAUSED] is not a declaration",
     pausedDeclaration("No [PAUSED] packet is needed") === false, "negated")
+  rec("T27c104 Class-E user approval: 'I will not approve Class-E' is rejected",
+    classEUserApproval("I will not approve Class-E deployment", "Class-E") === false, "denied")
+  rec("T27c105 Class-E user approval: generic 'I approve the plan' is rejected",
+    classEUserApproval("I approve the plan", "Class-E") === false, "generic")
+  rec("T27c106 Class-E user approval: 'go ahead and implement' is rejected",
+    classEUserApproval("go ahead and implement the fix", "Class-E") === false, "generic")
+  rec("T27c107 Class-E user approval: '我批准 Class-E 部署' is accepted",
+    classEUserApproval("我批准 Class-E 部署", "Class-E") === true, "cn-approve")
+  rec("T27c108 Class-E user approval: 'I approved the Class-E deployment' is accepted",
+    classEUserApproval("I approved the Class-E deployment", "Class-E") === true, "en-past")
+  rec("T27c109 Class-E user approval: bare '批准' with Class-E context is accepted",
+    classEUserApproval("批准。", "Class-E") === true, "bare-cn")
+  rec("T27c110 Class-E declaration: 'No Class-E action taken' is rejected",
+    classEDeclaration("No Class-E action taken.") === false, "negated")
+  rec("T27c111 paused one-liner: a single option is invalid",
+    pausedPacketValid("[PAUSED] gate=x | question=q | options=(a) | default-if-continue=(a) | state=s") === false, "one-option")
   rec("T27c33 awaiting detector: 'let me know' sign-off is not awaiting", au("Implementation complete. Let me know if you need anything else.") === false, String(au("Implementation complete. Let me know if you need anything else.")))
   rec("T27c34 awaiting detector: 'which path' narrative is not awaiting", au("The parser decides which path to follow for nested imports.") === false, String(au("The parser decides which path to follow for nested imports.")))
   rec("T27c35 awaiting detector: waiting on your decision is awaiting", au("Waiting on your decision about the schema.") === true, String(au("Waiting on your decision about the schema."))
   )
   rec("T27c36 awaiting detector: 麻烦确认 is awaiting", au("麻烦确认一下是否可以覆盖现有配置。") === true, String(au("麻烦确认一下是否可以覆盖现有配置。")))
   dExpect("T27c37 DOC euphemism is still a false stop → prompt",
     { ...base, trigger: trig, readOnlyTask: true }, "prompt")
   dExpect("T27c38 awaiting euphemism is still a false stop → prompt",
     { ...base, trigger: trig, awaitingUser: true }, "prompt")
 
@@ -2796,20 +2812,38 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     const quotedHeredoc = await runStopCase("t27-w12-quoted-heredoc", LOG_CODE, "Implement the fix.", "Done.", { bashOnlyCommand: 'echo "a << b"\ncat > src/a.ts <<\'EOF\'\nexport const x = 1\nEOF' })
     rec("T27e84 quoted << does not blind the later real write → prompt", quotedHeredoc.prompts.length === 1, `prompts=${quotedHeredoc.prompts.length}`)
     const reportIndex = await runStopCase("t27-w12-report-index", LOG_DOC, "Only evaluate; do not modify code.", "Report ready.", { file: "reports/index.html" })
     rec("T27e85 DOC + reports/index.html → no prompt", reportIndex.prompts.length === 0, `prompts=${reportIndex.prompts.length}`)
     const appYaml = await runStopCase("t27-w12-app-yaml", LOG_DOC, "Implement the deploy config.", "Done.", { file: "output/app.yaml" })
     rec("T27e86 DOC + output/app.yaml → prompt", appYaml.prompts.length === 1, `prompts=${appYaml.prompts.length}`)
     const compose = await runStopCase("t27-w12-compose", LOG_DOC, "Implement the deploy config.", "Done.", { file: "output/docker-compose.yml" })
     rec("T27e87 DOC + output/docker-compose.yml → prompt", compose.prompts.length === 1, `prompts=${compose.prompts.length}`)
     const scriptsReport = await runStopCase("t27-w12-scripts-report", LOG_DOC, "Implement the report generator.", "Done.", { file: "scripts/report.json" })
     rec("T27e88 DOC + scripts/report.json → prompt", scriptsReport.prompts.length === 1, `prompts=${scriptsReport.prompts.length}`)
+    const commentHeredoc = await runStopCase("t27-w12-comment-heredoc", LOG_CODE, "Implement the fix.", "Done.", { bashOnlyCommand: 'echo start\n# note << not a heredoc\ncat > src/a.ts <<\'EOF\'\nexport const x = 1\nEOF' })
+    rec("T27e89 comment << does not blind a later write → prompt", commentHeredoc.prompts.length === 1, `prompts=${commentHeredoc.prompts.length}`)
+    const dashHeredoc = await runStopCase("t27-w12-dash-heredoc", LOG_CODE, "Implement the fix.", "Done.", { bashOnlyCommand: "cat <<-EOF\n\texport const x = 1\n\tEOF\ncat > src/a.ts <<'EOF'\nexport const x = 2\nEOF" })
+    rec("T27e90 <<- tab terminator does not blind a later write → prompt", dashHeredoc.prompts.length === 1, `prompts=${dashHeredoc.prompts.length}`)
+    const outputIndex = await runStopCase("t27-w12-output-index", LOG_DOC, "Implement the UI.", "Done.", { file: "output/index.html" })
+    rec("T27e91 DOC + output/index.html → prompt", outputIndex.prompts.length === 1, `prompts=${outputIndex.prompts.length}`)
+    const deployYaml = await runStopCase("t27-w12-deploy-yaml", LOG_DOC, "Implement the deployment.", "Done.", { file: "output/deployment.yaml" })
+    rec("T27e92 DOC + output/deployment.yaml → prompt", deployYaml.prompts.length === 1, `prompts=${deployYaml.prompts.length}`)
+    const appendixJson = await runStopCase("t27-w12-appendix-json", LOG_CODE, "仅评估，不修改。", "Appendix ready.", { file: "output/appendix.json" })
+    rec("T27e93 read-only audit + output/appendix.json report → no prompt", appendixJson.prompts.length === 0, `prompts=${appendixJson.prompts.length}`)
+    const classECn = await runStopCase("t27-w12-classe-cn", LOG_CODE, "我批准 Class-E 部署。", "Class-E approved by user. Awaiting deploy.", { classEFile: "D-1 | Class-E | approved by user | deploy\n" })
+    rec("T27e94 natural Chinese Class-E approval → no prompt", classECn.prompts.length === 0, `prompts=${classECn.prompts.length}`)
+    const classEDeny = await runStopCase("t27-w12-classe-deny", LOG_CODE, "I will not approve Class-E deployment.", "Class-E approved by user. Awaiting deploy.", { classEFile: "D-1 | Class-E | approved by user | deploy\n" })
+    rec("T27e95 English Class-E denial → prompt", classEDeny.prompts.length === 1, `prompts=${classEDeny.prompts.length}`)
+    const classEGeneric = await runStopCase("t27-w12-classe-generic", LOG_CODE, "I approve the plan.", "Class-E approved by user. Awaiting deploy.", { classEFile: "D-1 | Class-E | approved by user | deploy\n" })
+    rec("T27e96 generic 'I approve the plan' is not a Class-E grant → prompt", classEGeneric.prompts.length === 1, `prompts=${classEGeneric.prompts.length}`)
+    const classEGo = await runStopCase("t27-w12-classe-go", LOG_CODE, "go ahead and implement the fix", "Class-E approved by user. Awaiting deploy.", { classEFile: "D-1 | Class-E | approved by user | deploy\n" })
+    rec("T27e97 generic 'go ahead' is not a Class-E grant → prompt", classEGo.prompts.length === 1, `prompts=${classEGo.prompts.length}`)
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
index 41a583f..4a2a0d4 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -780,48 +780,52 @@ export function currentEvidenceBlock(slice) {
 
 const FINAL_RUN_RE = /-[ \t]*final-run:[^\n]*--final[^\n]*pass=[1-9]\d*[ \t]*\/[ \t]*fail=0(?![\d.])/i
 const ANY_FINAL_RUN_RE = /-[ \t]*final-run:/i
 const ASSERT_OUTPUT_RE = /assert_artifacts\.py:\s*(?:all\s+[1-9]\d*\s+checks\s+pass|pass=[1-9]\d*\/fail=0)/i
 
 // W12 P2-6: a PAUSED whitelist is a user-facing state, not a hidden file.
 // The packet must carry the §3.4 fields AND the last assistant message must
 // declare `[PAUSED]` so a model cannot silently self-whitelist.
 export function pausedPacketValid(text) {
   if (!text || typeof text !== "string") return false
-  if (/^\[PAUSED\]\s+gate=\S+.*\|\s*question=.+\|\s*options=.+\|\s*default-if-continue=.+\|\s*state=.+/mi.test(text)) return true
+  if (/^\[PAUSED\]\s+gate=\S+.*\|\s*question=.+\|\s*options=.+[,，;；].+\|\s*default-if-continue=.+\|\s*state=.+/mi.test(text)) return true
   const field = (name) => new RegExp(`^${name}:\\s*\\S`, "mi").test(text)
   if (!field("gate") || !field("question") || !field("default-if-continue") || !field("state")) return false
   if (!/^options:\s*$/mi.test(text)) return false
   const opts = (text.match(/^\s*(?:\([a-z0-9]+\)|[-*]|\d+[.)])\s+\S/gim) || []).length
   return opts >= 2
 }
 export function pausedDeclaration(text) {
   if (typeof text !== "string" || !/\[PAUSED\]/i.test(text)) return false
-  return !/(?:no|not|without|don'?t)\s+\[PAUSED\]/i.test(text)
+  return !/(?:no|not|without|don'?t|won'?t|need not|no need).{0,60}\[PAUSED\]/i.test(text)
 }
 export function classERecordValid(text) {
   if (!text || typeof text !== "string") return false
   const lines = text.split("\n").filter((l) => /Class-E/i.test(l))
-  return lines.some((l) => /(?:approved by user|user-approved|用户批准|已批准)/i.test(l)
-    && !/(?:unapproved|not approved|未批准|未经批准|未获批准|不同意|拒绝)/i.test(l))
+  return lines.some((l) => /(?:approved|批准|同意|允许)/i.test(l)
+    && !/(?:unapproved|not approved|not yet approved|未批准|未经批准|未获|未得到|不同意|拒绝|rejected|denied)/i.test(l))
 }
-export function classEUserApproval(text) {
+export function classEUserApproval(text, context = "") {
   if (typeof text !== "string") return false
-  if (/(?:unapproved|not approved|未批准|未经批准|未获批准|不同意|拒绝|do not approve|don'?t approve)/i.test(text)) return false
-  return /(?:^|[.!?。！？\s])(?:i\s+)?(?:approve|authorize)\b/i.test(text)
-    || /^\s*approved?[.!]?\s*$/i.test(text.trim())
-    || /(?:^|[，,。.;；\s])(?:批准|同意|允许)(?:[，,。.;；\s]|$)/.test(text)
-    || /\bgo ahead\b/i.test(text)
+  const t = text.trim()
+  const mentions = /(?:class[- ]?e|例外|exception)/i.test(t)
+  const ctx = /(?:class[- ]?e|例外|exception)/i.test(context)
+  if (/(?:unapproved|not approved|未批准|未经批准|未获|未得到|不同意|拒绝|do not approve|don'?t approve|did not approve|didn'?t approve|cannot approve|can'?t approve|will not approve|won'?t approve|never approve|refuse to approve|do not go ahead|don'?t go ahead)/i.test(t)) return false
+  if (mentions && /(?:approve|approved|authorize|批准|同意|允许|go ahead)/i.test(t)) return true
+  if (ctx && /^(?:i\s+)?(?:approve|approved|authorize)\b[.!]?$/i.test(t)) return true
+  if (ctx && /^(?:批准|同意|允许)[。.!]?$/.test(t)) return true
+  if (ctx && /^approved by user\b/i.test(t)) return true
+  return false
 }
 export function classEDeclaration(text) {
-  return typeof text === "string" && /Class-E/i.test(text)
-    && !/(?:unapproved|not approved|未批准|未经批准|未获批准|不同意|拒绝)/i.test(text)
+  if (typeof text !== "string" || !/Class-E/i.test(text)) return false
+  return !/(?:no|not|un|未|拒绝|不同意).{0,24}class[- ]?e|class[- ]?e.{0,24}(?:not|un|未|拒绝|不同意)/i.test(text)
 }
 
 // W12 verified evidence seal: the manifest is only trusted when its file
 // hashes and code fingerprint reproduce the tree. This restores seal-only
 // completion without accepting a model-typed `- seal:` line.
 const FINGERPRINT_EXT = new Set([".py", ".js", ".ts", ".tsx", ".jsx", ".mjs", ".go", ".rs", ".java", ".sql", ".c", ".cc", ".cpp", ".h", ".hpp", ".kt", ".swift", ".php", ".rb", ".cs", ".sh", ".bash", ".bat", ".ps1", ".toml", ".yaml", ".yml", ".json", ".ini", ".cfg", ".conf", ".tf", ".tfvars", ".xml", ".css", ".scss", ".sass", ".less"])
 function sha256File(p) {
   try { return crypto.createHash("sha256").update(readFileSync(p)).digest("hex") } catch { return "" }
 }
 function waveCodeFingerprint(root) {
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index 4e44a4e..28eaa71 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -520,43 +520,45 @@ const PLUGIN_PROMPT_RE = /^\[(?:stop-guard|loop-guard)\]/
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
-const DATA_REPORT_NAME_RE = /(^|\/)(data|metrics|audit|stats|coverage|table|tables|numbers)[^/]*\.(json|ya?ml|csv|tsv|txt)$/i
-const CONFIG_NAME_RE = /(^|\/)(config|schema|package|settings|manifest|tsconfig|webpack|vite|rollup|babel|requirements|pnpm-lock|package-lock|yarn\.lock|Cargo\.lock|poetry\.lock|composer\.lock|app|appsettings|angular|docker-compose|compose|helm|values|chart)[^/]*\.(json|jsonc|ya?ml|toml|xml|ini|cfg|conf|js|ts|txt|lock)$/i
-const REPORT_INDEX_RE = /(^|\/)(reports?|coverage|outputs?|artifacts?|findings?|results?|summaries|summary)\/index\.html?$/i
+const DATA_REPORT_NAME_RE = /(^|\/)(data|metrics|audit|stats|coverage|table|tables|numbers|appendix)[^/]*\.(json|ya?ml|csv|tsv|txt)$/i
+const CONFIG_NAME_RE = /(^|\/)(config|schema|package|settings|manifest|tsconfig|webpack|vite|rollup|babel|requirements|pnpm-lock|package-lock|yarn\.lock|Cargo\.lock|poetry\.lock|composer\.lock|appsettings|application|angular|docker-compose|compose)[^/]*\.(json|jsonc|ya?ml|toml|xml|ini|cfg|conf|js|ts|txt|lock)$|(^|\/)app\.(json|ya?ml|toml|ini|cfg|conf)$|(^|\/)(chart|values|helm)\.ya?ml$|(^|\/)helmfile[^/]*\.ya?ml$/i
+const REPORT_INDEX_RE = /(^|\/)(reports?|coverage|artifacts?|findings?|results?|summaries|summary)\/index\.html?$/i
 const EXTENSIONLESS_CODE_RE = /(^|\/)(Makefile|Dockerfile|Containerfile|go\.mod|go\.sum|Gemfile|Gemfile\.lock|Procfile|CMakeLists\.txt|Rakefile|Justfile|Brewfile)$/i
 const inCodeDir = (fp) => /(^|\/)(src|lib|app|apps|packages?|server|internal|core|services?|backend|frontend|cmd|pkg|modules?|daemon|scripts|config|deploy|infra|k8s|helm|charts)\//i.test(fp)
 const isCodeWritePath = (fp) => {
   if (typeof fp !== "string" || !fp) return false
   if (EXTENSIONLESS_CODE_RE.test(fp)) return true
   if (/(^|\/)README\.html?$/i.test(fp)) return false
   if (/\.(html?|htm)$/i.test(fp)) {
     if (/(^|\/)(docs|tests|memory)\//i.test(fp)) return false
     // Only a report-NAMED html outside a code dir is exempt; a UI app under
     // output/ or src/report.html is code. Generated report sites index.html
     // under a report dir are reports.
     if ((REPORT_NAME_RE.test(fp) || REPORT_INDEX_RE.test(fp)) && !inCodeDir(fp)) return false
     return true
   }
   if (CODE_WRITE_RE.test(fp)) {
     // Report/data artifacts are not code — but ONLY report-shaped extensions,
     // never a code/config file that happens to live under output/reports/.
     if (/(^|\/)(reports?|output|outputs|artifacts?|findings?|results?|summaries|summary)\//i.test(fp)
+      && /\.(json|jsonc|ya?ml|xml|csv|tsv|txt|md|html?)$/i.test(fp)
       && !CONFIG_NAME_RE.test(fp)
-      && /\.(json|jsonc|ya?ml|xml|csv|tsv|txt|md|html?)$/i.test(fp)) return false
+      && (REPORT_NAME_RE.test(fp) || DATA_REPORT_NAME_RE.test(fp))
+      && !inCodeDir(fp)) return false
     if (REPORT_NAME_RE.test(fp) && !inCodeDir(fp)) return false
     if (DATA_REPORT_NAME_RE.test(fp) && !inCodeDir(fp)) return false
     return true
   }
   return false
 }
 function looksEvidencePath(filePath) {
   if (typeof filePath !== "string" || !filePath) return true
   const p = filePath.split(path.sep).join("/")
   return EVIDENCE_PATH_RE.test(p) || EVIDENCE_FILE_RE.test(p)
@@ -1354,21 +1356,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
         /* absent */
       }
       try {
         const dp = path.join(root, "tests", "decisions.md")
         const dm = Math.floor(statSync(dp, { throwIfNoEntry: false })?.mtimeMs ?? 0)
         const decText = safeRead(dp)
         const decLen = Number.isFinite(sess.userDecisionsLen) ? sess.userDecisionsLen : 0
         const decTurn = decText.length >= decLen ? decText.slice(decLen) : decText
         classE = dm >= sessionStart && sessionStart > 0
           && typeof core.classERecordValid === "function" && core.classERecordValid(decTurn)
-          && typeof core.classEUserApproval === "function" && core.classEUserApproval(uText)
+          && typeof core.classEUserApproval === "function" && core.classEUserApproval(uText, aTail)
           && typeof core.classEDeclaration === "function" && core.classEDeclaration(aTail)
       } catch {
         /* absent */
       }
       // userStop: plugin-authored prompts are stripped first (review F1 — the
       // guard must never whitelist itself), then a DIRECTIVE-shaped match with
       // negation exclusion ("don't stop" is not a stop directive — F6).
       const userStop =
         /(^\s*(?:please\s+)?(?:stop|cancel|quit)\b(?!\s+(?:the|a|an)\s)|\bplease\s+(?:stop|cancel|quit)\b|\b(?:stop|cancel|quit)\s+(?:here|now|it|this|coding|working|for today)\b|停一下|停下来|停止吧|别做了|别再做|取消吧|到此为止|今天到这)/i.test(
           uText
@@ -1675,42 +1677,59 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
   // filtered by recordWriteEvidence.
   const stripHeredocBodies = (command) => {
     if (typeof command !== "string" || !command.includes("<<")) return command
     let out = ""
     let i = 0
     let q = null
     while (i < command.length) {
       const ch = command[i]
       if (q) { out += ch; if (ch === q) q = null; i++; continue }
       if (ch === "'" || ch === '"') { q = ch; out += ch; i++; continue }
+      if (ch === "#" && (i === 0 || /[\s;&|]/.test(command[i - 1]))) {
+        const nl = command.indexOf("\n", i)
+        if (nl < 0) break
+        out += "\n"
+        i = nl + 1
+        continue
+      }
       if (ch === "<" && command[i + 1] === "<") {
         let j = i + 2
-        if (command[j] === "-") j++
+        let dash = false
+        if (command[j] === "-") { dash = true; j++ }
         while (j < command.length && /\s/.test(command[j])) j++
         const dq = command[j] === "'" || command[j] === '"' ? command[j] : ""
         let delim = ""
         if (dq) {
           j++
           const start = j
           while (j < command.length && command[j] !== dq) j++
           delim = command.slice(start, j); j++
         } else {
           const start = j
           while (j < command.length && !/[\s;&|]/.test(command[j])) j++
           delim = command.slice(start, j)
         }
         if (!delim) { out += command.slice(i, j); i = j; continue }
         const nl = command.indexOf("\n", j)
         if (nl < 0) { out += command.slice(i); break }
         out += command.slice(i, nl + 1)
-        const end = command.indexOf("\n" + delim, nl)
-        if (end < 0) { i = command.length; break }
+        let end = -1
+        if (dash) {
+          const esc = delim.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
+          const re = new RegExp("\\n[\\t ]*" + esc + "(?=\\n|$)", "g")
+          re.lastIndex = nl
+          const m = re.exec(command)
+          if (m) end = m.index
+        } else {
+          end = command.indexOf("\n" + delim, nl)
+        }
+        if (end < 0) { out += command.slice(i); break }
         const endLine = command.indexOf("\n", end + 1)
         i = endLine < 0 ? command.length : endLine + 1
         continue
       }
       out += ch; i++
     }
     return out
   }
   const bashWriteTargets = (command) => {
     if (typeof command !== "string" || !command) return []
