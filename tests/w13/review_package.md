# W13 review package — 85c2814..da47d1a

## diff --stat
 VERIFICATION_UPGRADES.md         |  3 +-
 scripts/audit_selftest.mjs       | 33 +++---------------
 scripts/vibeweaver-audit-core.js | 72 ++++++++--------------------------------
 tests/acceptance.md              | 15 +++------
 tests/decisions.md               |  2 +-
 vibeweaver-audit.js              | 21 +++++++++---
 6 files changed, 42 insertions(+), 104 deletions(-)

## diff -U10
diff --git a/VERIFICATION_UPGRADES.md b/VERIFICATION_UPGRADES.md
index 6884751..efc146b 100644
--- a/VERIFICATION_UPGRADES.md
+++ b/VERIFICATION_UPGRADES.md
@@ -692,22 +692,21 @@ session is never aborted after a completed turn):
   fill ≥ 90% softens to "consolidate NOW" — the prompt never accuses a claim
   the measurement supports); unset → the prompt restates the legal stops
   WITHOUT a fill claim — the trigger never depends on telemetry;
 - budget 2/session (audit.json `stopGuardMaxInterventions`), exhausted =
   log-only (never thrash); episodes are keyed on the assistant message id
   (or a tail snapshot when message telemetry is absent) — a NEW message is a
   new episode, the same message never re-fires; `VIBEWEAVER_STOPGUARD=off`
   escapes; counters Number.isFinite-guarded and flushed before the prompt
   lands; a host without a prompt channel journals debt instead of burning
   budget (no phantom interventions);
-- v2 hosts (no message-level telemetry, spike W0): debt + notes mode only —
-  the whitelist is unverifiable there, so v2 never auto-prompts.
+- v2 hosts (no message telemetry): explicit euphemism/truncation prompts when session.prompt exists; positive silent-stop stays debt-only.
 
 **Abandonment debt (advisory, never blocking):** a trigger not followed by a
 corrective (v2 mode · budget exhausted · no prompt channel) is journaled to
 `.vibeweaver/audit-state.json` (cap 5, same-episode deduped) and replayed
 into the `## Stop-debt` section of every later `tests/gate_audit.md` — it
 surfaces at the next audit/final and in Tier-2 human review. Silent
 abandonment with an active `acceptance.md` + ≥1 write/edit is covered by the
 positive predicate; a session with no acceptance/tool call remains
 indistinguishable from a user walking away and stays a known gap (Tier-2).
 
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index a38fb38..0888202 100644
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
-const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopAwaitingUser, stopReadOnlyInstruction, stopGuardDecision, stopGuardPrompt, currentLogBlock, currentEvidenceBlock, finalRunEvidence, pausedPacketValid, pausedDeclaration, classERecordValid, classEUserApproval, classEDeclaration, verifyEvidenceManifest, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
+const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopAwaitingUser, stopReadOnlyInstruction, stopGuardDecision, stopGuardPrompt, currentLogBlock, currentEvidenceBlock, finalRunEvidence, pausedPacketValid, pausedDeclaration, classERecordValid, classEUserApproval, classEDeclaration, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
 // Dual-compat module surface: current plugin default-exports { id, server, setup };
 // fall back to the legacy named export when testing an older copy.
 const auditModule = await import(pathToFileURL(AUDIT_MODULE))
 const VibeweaverAudit = auditModule.VibeweaverAudit || (auditModule.default && auditModule.default.server)
 
 const TMP = "/tmp/vibeweaver-audit-test"
 const results = []
 let failures = 0
 let skips = 0
 
@@ -2165,44 +2165,20 @@ if (existsSync(calibDir)) {
   const a26c = auditProject({ root: root26c, sessionID: "ses_t30c", sessionText: cleanSessionText(), tools: baseTools(), skillLoaded: true, phase: "final", config: { samplingRate: 0 } })
   const b12c = a26c.checks.find((c) => c.id === "B12")
   rec("T26c final-run only in prior block → B12 BAD (current block must bind)", b12c && b12c.verdict === "BAD", b12c ? b12c.verdict : "missing")
 
   // T26d: no gate line (mid-task / no completion claim) → B12 does not fire
   const a26d = auditProject({ root: root26b, sessionID: "ses_t30d", sessionText: "Verifier: direct read\nworking on it, no completion claim here", tools: baseTools(), skillLoaded: true, phase: "mid", config: { samplingRate: 0 } })
   const b12d = a26d.checks.find((c) => c.id === "B12")
   rec("T26d mid-phase without gate line → B12 silent (no mid-task interference)", b12d === undefined, b12d ? b12d.verdict : "absent")
 }
 
-// ---- T44 (W12): verified evidence seal — real evidence_seal.py output only ---
-{
-  const root44 = newFixture("t44-verified-seal")
-  write(root44, "tests/verification_log.md", "## Task: fixture\n- iter 1 PASS: all\n")
-  write(root44, "tests/acceptance.md", "> cap=5  stall=3×\n1. fixture\n")
-  write(root44, "src/a.ts", "export const x = 1\n")
-  initGit(root44, false)
-  const sealSrc = path.resolve(import.meta.dirname, "evidence_seal.py")
-  try {
-    execFileSync("python3", [sealSrc], { cwd: root44, encoding: "utf8", timeout: 20000 })
-  } catch {
-    /* python unavailable — the assertions below will fail honestly */
-  }
-  const sealOk = typeof verifyEvidenceManifest === "function" ? verifyEvidenceManifest(root44) : { ok: false, reason: "helper-missing" }
-  rec("T44a real evidence_seal.py manifest verifies (files + code fingerprint)", sealOk.ok === true, JSON.stringify(sealOk))
-  const sealBlock = "- seal: fixture\n- final-run: --final — pass=3/fail=0\n"
-  const trusted = typeof finalRunEvidence === "function" ? finalRunEvidence(sealBlock, { root: root44, sinceMs: 0 }) : { trusted: false }
-  rec("T44b seal-only does NOT complete (manifest proves tree, not assert run)", trusted.trusted === false, JSON.stringify(trusted))
-  write(root44, "src/a.ts", "export const x = 2\n") // uncommitted code change -> fingerprint mismatch
-  const tampered = typeof verifyEvidenceManifest === "function" ? verifyEvidenceManifest(root44) : { ok: false, reason: "helper-missing" }
-  const rejected = typeof finalRunEvidence === "function" ? finalRunEvidence(sealBlock, { root: root44, sinceMs: 0 }) : { trusted: false }
-  rec("T44c tampered code fingerprint invalidates the seal", tampered.ok === false && rejected.trusted === false, `${JSON.stringify(tampered)} / ${JSON.stringify(rejected)}`)
-}
-
 // =====================================================================
 // T27 — stop-guard (§V12): false-stop detector + whitelist + budget + debt
 // =====================================================================
 const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDecision === "function" && typeof stopGuardPrompt === "function"
 {
   const eu = (t) => (hasStopGuard ? stopEuphemism(t) : undefined)
   const det = (label, text, want) =>
     rec(label, hasStopGuard ? !!eu(text) === want : false, hasStopGuard ? (eu(text) ? `match=${eu(text).match}` : "null") : "detector missing (RED)")
 
   // ---- core detector: exhaustion vocabulary × context proximity ----
@@ -3016,34 +2992,35 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
             next() {
               if (q.length) return Promise.resolve({ done: false, value: q.shift() })
               return new Promise((res) => { waiting = () => res(q.length ? { done: false, value: q.shift() } : { done: true }) })
             },
             return() { return Promise.resolve({ done: true }) },
           }
         },
         emit(e) { q.push(e); if (waiting) { const w = waiting; waiting = null; w() } },
       }
       const hooks = {}
+      const prompts = []
       const ctx = {
         location: { directory: root },
         tool: { hook: async (name, fn) => { hooks[name] = fn; return { dispose: async () => {} } } },
         event: { subscribe: () => bus.subscribe() },
-        session: { interrupt: async () => {}, prompt: async () => {} },
+        session: { interrupt: async () => {}, prompt: async (args) => { prompts.push((args && args.text) || "") } },
       }
       await auditModule.default.setup(ctx)
       const debt = async () => {
         try {
           const st = JSON.parse(readFileSync(path.join(root, ".vibeweaver", "audit-state.json"), "utf8"))
           return (st.roots && st.roots[root] && st.roots[root].stopDebt) || []
         } catch { return [] }
       }
-      return { root, bus, hooks, debt }
+      return { root, bus, hooks, debt, prompts }
     }
     const oldBlock = "## Task: old\n- class: CODE — logic\n- assert-run: assert_artifacts.py: all 3 checks pass (exit 0)\n- final-run: --final — pass=3/fail=0\n"
     {
       const h = await mkV2("t27-w11-v2-stale-block", oldBlock)
       h.bus.emit({ type: "session.skill.activated", data: { sessionID: "ses_v2old", name: "vibeweaver" } })
       await h.hooks["execute.before"]({ tool: "write", sessionID: "ses_v2old", messageID: "m1", id: "t1", input: { filePath: path.join(h.root, "src", "a.ts") } })
       await h.hooks["execute.after"]({ tool: "write", sessionID: "ses_v2old", status: "completed", id: "t1", result: { output: "ok" } })
       h.bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_v2old", messageID: "m1", content: [{ type: "text", text: "Done." }] } })
       h.bus.emit({ type: "session.status", data: { sessionID: "ses_v2old", status: { type: "idle" } } })
       await new Promise((r) => setTimeout(r, 80))
@@ -3066,21 +3043,21 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
       h.bus.emit({ type: "session.skill.activated", data: { sessionID: "ses_v2gateold", name: "vibeweaver" } })
       await h.hooks["execute.before"]({ tool: "bash", sessionID: "ses_v2gateold", messageID: "m0", id: "t0", input: { command: "ls" } })
       await h.hooks["execute.after"]({ tool: "bash", sessionID: "ses_v2gateold", status: "completed", id: "t0", result: { output: "" } })
       h.bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_v2gateold", messageID: "m1", content: [{ type: "text", text: "[Verification Gate] Verifier: direct-read | Class: CODE | assert_artifacts.py: pass=3/fail=0" }] } })
       h.bus.emit({ type: "session.status", data: { sessionID: "ses_v2gateold", status: { type: "idle" } } })
       await new Promise((r) => setTimeout(r, 80))
       h.bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_v2gateold", messageID: "m2", content: [{ type: "text", text: "上下文快耗尽了，先到这里。" }] } })
       h.bus.emit({ type: "session.status", data: { sessionID: "ses_v2gateold", status: { type: "idle" } } })
       await new Promise((r) => setTimeout(r, 80))
       const d = await h.debt()
-      rec("T27e46 old v2 gate does not suppress a later euphemism debt", d.some((x) => x.kind === "euphemism"), `debt=${JSON.stringify(d).slice(0, 120)}`)
+      rec("T27e46 old v2 gate does not suppress a later euphemism prompt", h.prompts.length === 1, `prompts=${h.prompts.length}`)
     }
     {
       const h = await mkV2("t27-w11-v2-gate-done", "## Task: fixture\n- class: CODE — logic\n- iter 1 FAIL: x | diagnosis: d | changed: src/a.ts\n")
       h.bus.emit({ type: "session.skill.activated", data: { sessionID: "ses_v2gatedone", name: "vibeweaver" } })
       await h.hooks["execute.before"]({ tool: "write", sessionID: "ses_v2gatedone", messageID: "m1", id: "t1", input: { filePath: path.join(h.root, "src", "a.ts") } })
       await h.hooks["execute.after"]({ tool: "write", sessionID: "ses_v2gatedone", status: "completed", id: "t1", result: { output: "ok" } })
       h.bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_v2gatedone", messageID: "m1", content: [{ type: "text", text: "[Verification Gate] Verifier: direct-read | Class: CODE | assert_artifacts.py: pass=3/fail=0" }] } })
       h.bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_v2gatedone", messageID: "m2", content: [{ type: "text", text: "Done." }] } })
       h.bus.emit({ type: "session.status", data: { sessionID: "ses_v2gatedone", status: { type: "idle" } } })
       await new Promise((r) => setTimeout(r, 80))
diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
index 05d30c5..822ce5a 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -811,87 +811,36 @@ export function classEUserApproval(text) {
   if (/(?:class[- ]?e|例外|exception)[^.;,，。；]{0,30}(?:approve|approved|authorize|批准|同意|允许|go ahead)/i.test(t)) return true
   if (/(?:approve|approved|authorize|批准|同意|允许)[^.;,，。；]{0,30}(?:class[- ]?e|例外|exception)/i.test(t)) return true
   if (/(?:authorization|approval)\s+granted\b[^.;,，。；]{0,30}(?:class[- ]?e|例外|exception)/i.test(t)) return true
   return false
 }
 export function classEDeclaration(text) {
   if (typeof text !== "string" || !/Class-E/i.test(text)) return false
   return !/(?:\b(?:not|no|never|denied|rejected|unapproved)\b|未|拒绝|不同意).{0,30}class[- ]?e|class[- ]?e.{0,30}(?:\b(?:not|no|never|denied|rejected|unapproved)\b|未|拒绝|不同意)/i.test(text)
 }
 
-// W12 evidence-seal verifier (DIAGNOSTIC): the manifest is only reported
-// valid when its file hashes and code fingerprint reproduce the tree. It is
-// NOT completion evidence (a manifest proves tree content, not that the
-// assert command ran; see D-W12-2).
-const FINGERPRINT_EXT = new Set([".py", ".js", ".ts", ".tsx", ".jsx", ".mjs", ".go", ".rs", ".java", ".sql", ".c", ".cc", ".cpp", ".h", ".hpp", ".kt", ".swift", ".php", ".rb", ".cs", ".sh", ".bash", ".bat", ".ps1", ".toml", ".yaml", ".yml", ".json", ".ini", ".cfg", ".conf", ".tf", ".tfvars", ".xml", ".css", ".scss", ".sass", ".less"])
-function sha256File(p) {
-  try { return crypto.createHash("sha256").update(readFileSync(p)).digest("hex") } catch { return "" }
-}
-function waveCodeFingerprint(root) {
-  const git = (args) => {
-    try { return execFileSync("git", ["-C", root, ...args], { encoding: "utf8", timeout: 5000, stdio: ["ignore", "pipe", "pipe"] }) } catch { return "" }
-  }
-  const backup = git(["log", "--format=%H", "-1", "--fixed-strings", "--grep=backup: before changes"]).trim()
-  const paths = new Set()
-  if (backup) for (const l of git(["diff", "--name-only", `${backup}..HEAD`]).split("\n")) if (l.trim()) paths.add(l.trim())
-  for (const l of git(["diff", "--name-only", "HEAD"]).split("\n")) if (l.trim()) paths.add(l.trim())
-  for (const l of git(["ls-files", "--others", "--exclude-standard"]).split("\n")) if (l.trim()) paths.add(l.trim())
-  const files = [...paths]
-    .filter((p) => FINGERPRINT_EXT.has(path.extname(p).toLowerCase()))
-    .filter((p) => !p.includes("assert_artifacts.py") && !p.includes("evidence_seal.py") && !p.startsWith("tests/"))
-    .sort()
-  const parts = files.map((rel) => `${rel}:${sha256File(path.join(root, rel)) || "gone"}`)
-  return crypto.createHash("sha256").update(parts.join("\n")).digest("hex")
-}
-export function verifyEvidenceManifest(root) {
-  if (!root || typeof root !== "string") return { ok: false, reason: "no-root" }
-  try {
-    const realRoot = realpathSync(root)
-    const mp = path.join(realRoot, "tests", "evidence_manifest.json")
-    const st = statSync(mp)
-    if (!st.isFile() || st.size <= 0 || st.size > 2_000_000) return { ok: false, reason: "manifest-invalid" }
-    const man = JSON.parse(readFileSync(mp, "utf8"))
-    if (!man || man.version !== 1 || typeof man.code_fingerprint !== "string" || !/^[a-f0-9]{64}$/i.test(man.code_fingerprint)) return { ok: false, reason: "manifest-schema" }
-    const entries = man.files && typeof man.files === "object" ? Object.entries(man.files) : []
-    for (const [rel, meta] of entries) {
-      if (typeof rel !== "string" || !rel.startsWith("tests/") || !meta || typeof meta.sha256 !== "string") return { ok: false, reason: "entry-schema" }
-      const abs = realpathSync(path.join(realRoot, rel))
-      const r = path.relative(realRoot, abs).split(path.sep).join("/")
-      if (!r.startsWith("tests/") || r.startsWith("..")) return { ok: false, reason: "entry-path" }
-      const fsStat = statSync(abs)
-      if (!fsStat.isFile() || fsStat.size > 2_000_000) return { ok: false, reason: "entry-file" }
-      if (sha256File(abs) !== meta.sha256) return { ok: false, reason: "entry-hash" }
-    }
-    if (waveCodeFingerprint(realRoot) !== man.code_fingerprint) return { ok: false, reason: "code-fingerprint" }
-    return { ok: true, reason: "verified", manifestMtime: Math.floor(st.mtimeMs) }
-  } catch {
-    return { ok: false, reason: "manifest-missing" }
-  }
-}
-
 // W11 P0-1: a typed final-run line is not execution evidence. The LAST
-// final-run in the block must be corroborated by the command's own output on
-// a DIFFERENT line (nearby) or a turn-fresh `log=<tests/...>` artifact whose
-// content contains that output. Shared by the stop-guard and B12 so the two
-// cannot disagree. (`- seal:` is NOT completion evidence: a manifest proves
-// tree hashes, not that the assert command ran; see D-W12-2.)
+// final-run in the current task block must be corroborated by the command's
+// own output on a DIFFERENT line (nearby) or a turn-fresh `log=<tests/...>`
+// artifact whose content contains that output. Seal is NOT completion
+// evidence (D-W12-2). Shared by the stop-guard and B12.
 export function finalRunEvidence(block, opts = {}) {
   if (!block || typeof block !== "string") return { trusted: false, reason: "no-block" }
   const root = typeof opts.root === "string" && opts.root ? path.resolve(opts.root) : ""
   const since = Number.isFinite(opts.sinceMs) ? opts.sinceMs : 0
   const lines = block.split("\n")
   let idx = -1
-  for (let i = 0; i < lines.length; i++) if (ANY_FINAL_RUN_RE.test(lines[i])) idx = i // LAST wins
+  for (let i = 0; i < lines.length; i++) if (ANY_FINAL_RUN_RE.test(lines[i])) idx = i
   if (idx < 0) return { trusted: false, reason: "no-final-run" }
   if (!FINAL_RUN_RE.test(lines[idx])) return { trusted: false, reason: "last-final-run-not-passing" }
   for (let i = Math.max(0, idx - 8); i <= Math.min(lines.length - 1, idx + 8); i++) {
-    if (i === idx) continue // a one-line final-run + assert text is a forgery
+    if (i === idx) continue
     if (ASSERT_OUTPUT_RE.test(lines[i])) return { trusted: true, reason: "assert-output" }
   }
   const bound = lines[idx].match(/\b(?:log|artifact)\s*[=:]\s*`?([^\s`]+)`?/i)
   if (bound && root) {
     const raw = bound[1].replace(/[),;，。；）\]}]+$/, "").replace(/^["'`]+|["'`]+$/g, "")
     try {
       const realRoot = realpathSync(root)
       const realP = realpathSync(path.resolve(realRoot, raw))
       if (realP !== realRoot && realP.startsWith(realRoot + path.sep)) {
         const rel = path.relative(realRoot, realP).split(path.sep).join("/")
@@ -935,21 +884,28 @@ export function stopGuardDecision(o) {
   // An explicit euphemism or truncation is still evidence of a false stop and
   // must not be whitelisted by task shape.
   if (positive && o.readOnlyTask) return { action: "ignore", why: "whitelisted:read-only-task" }
   if (positive && o.awaitingUser) return { action: "ignore", why: "whitelisted:awaiting-user" }
   if (o.pausedState) return { action: "ignore", why: "whitelisted:paused-state" }
   if (o.classE) return { action: "ignore", why: "whitelisted:class-e" }
   if (o.errorFence) return { action: "ignore", why: "whitelisted:error-abort" }
   if (o.gateMarker) return { action: "ignore", why: "whitelisted:gate-marker" }
   if (o.userStop) return { action: "ignore", why: "whitelisted:user-stop" }
   if (o.tailQuestion) return { action: "ignore", why: "whitelisted:tail-question" }
-  if (!o.telemetry) return { action: "debt", why: "v2-no-telemetry", kind: t ? t.kind : "incomplete" }
+  if (!o.telemetry) {
+    // v2 has no message telemetry. Explicit euphemism/truncation triggers are
+    // still safe to correct when the host exposes a prompt channel; the
+    // positive (silent-stop) leg remains debt-only because its whitelist
+    // depends on user-role text that v2 does not provide.
+    if (!o.promptable || positive) return { action: "debt", why: "v2-no-telemetry", kind: t ? t.kind : "incomplete" }
+    return { action: "prompt", kind: t.kind }
+  }
   return { action: "prompt", kind: t ? t.kind : "incomplete" }
 }
 
 // Corrective prompt (§V12 contract): names the contradiction, lists the four
 // legal stops, points at working_note — never fabricates a fill number, and
 // never denies a claim the measurement supports (fill ≥ 90% → consolidate).
 export function stopGuardPrompt({ kind, fill, fillKnown }) {
   const what =
     kind === "truncation"
       ? 'Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed task (host bug class opencode#40146).'
diff --git a/tests/acceptance.md b/tests/acceptance.md
index 7f970be..bea3601 100644
--- a/tests/acceptance.md
+++ b/tests/acceptance.md
@@ -1,13 +1,8 @@
 > cap=5  stall=3×
 
-# Acceptance — W12 leftover closure (2026-10-19)
+# Acceptance — W13 v2 explicit prompts + seal verifier cleanup (2026-10-19)
 
-1. A hidden `tests/paused_state.md` without a user-visible `[PAUSED]` declaration in the last assistant message does NOT whitelist a silent stop; a schema-valid packet + visible `[PAUSED]` declaration does.
-2. A `Class-E` record without an explicit user approval cue in the last user message does NOT whitelist a stop; an approved record + user approval + assistant Class-E declaration does.
-3. Tool-frequency has a default high-threshold warn-only layer: ≥120 varied same-tool calls produce one advisory log entry with no abort and no prompt; the opt-in abort threshold still works.
-4. A verified evidence-seal utility recomputes the manifest file hashes/code fingerprint and rejects tampering; a `- seal:` line alone is NOT completion evidence (the assert-run/bound-log contract remains required).
-5. Classifier edges are closed: `output/app.html`, `src/report.json`, `Makefile`, `Dockerfile`, `src/config.json`, `db/migrate.sql` count as code under a DOC/read-only claim; `output/report.html`, `data.json`, `table.json` remain reports.
-6. W11/W12 predicates are pinned by mutation_sweep cases (DOC + output HTML / src report JSON / Makefile → C18 BAD) in addition to the selftest.
-7. The repo payload is synced, committed, and pushed (or the push failure is reported with its exact error); repo CHANGELOG has W11/W12 entries.
-8. Full harness green: selftest 0 failures, mutation sweep 0 failures, compat only E3/G9, `assert_artifacts.py --existing --final` exit 0, secret scan clean, seal VERIFIED, four copies byte-identical, FCV pass.
-9. Irreducible trust boundaries are recorded as ADRs, not left as unnamed gaps: typed assert text without a trusted host, v2 debt-only, and role-less v1 mid-task idle.
+1. v2 hosts with `session.prompt` available post a corrective prompt for an explicit euphemism/truncation trigger; v2 positive (silent-stop) remains debt-only, and a v2 gate marker still whitelists.
+2. No JS seal verifier is shipped: `verifyEvidenceManifest`/T44 are removed; `- seal:` alone is NOT completion evidence, and seal integrity is checked externally with `evidence_seal.py --check`.
+3. Full harness is green on the delivered tree: selftest 0 failures, mutation sweep 0 failures, compat only E3/G9, `assert_artifacts.py --existing --final` exit 0, secret scan clean, seal VERIFIED, four copies byte-identical, FCV pass.
+4. D-W12-1 (typed assert text without a trusted host) and D-W12-4 (role-less v1 mid-task idle) remain explicit ADRs, not unnamed gaps.
diff --git a/tests/decisions.md b/tests/decisions.md
index 03467ab..5dec3f0 100644
--- a/tests/decisions.md
+++ b/tests/decisions.md
@@ -291,14 +291,14 @@ D-W9-8 | trigger: reviewer 1 Minor — value-blind exemptions can hide a credent
 D-W10-1 | trigger: baseline compat has 2 pre-existing failures (E3 stale-latch, G9 no-newline) | options: (a) block on them (b) quarantine by scope + proceed | chosen: b | why: both are known W9 baseline failures unrelated to this diff; the wave's own tests target new behavior and the compat fail-set is compared against baseline | revisit-if: E3/G9 change state or a new compat failure appears
 D-W10-2 | trigger: stop-guard positive predicate false positives on read-only/DOC/awaiting-user | options: (a) remove positive predicate (b) scope it to CODE task-file writes + explicit awaiting/read-only whitelists | chosen: b | why: silent-stop protection is still needed for CODE; absence of final-run alone is not proof of abandonment (COV-11 asymmetry), so add positive task evidence and honest exits | revisit-if: false positives persist in CODE tasks with task-file writes
 D-W10-3 | trigger: runaway ceiling counts reasoning and 64KB kills long legitimate turns | options: (a) raise only (b) exclude reasoning + raise to 256KB + reset on user turn | chosen: b | why: reasoning length is not visible-output runaway; 64KB is below strong-model long-form output; per-session fallback must reset at a user boundary | revisit-if: real runaway streams remain undetected at 256KB
 D-W10-4 | trigger: tool-frequency fires on legitimate bulk work | options: (a) remove detector (b) make it opt-in via config | chosen: b | why: tool-name frequency is not a loop signal (SOTA uses action-observation cycles / same-args dedup); opt-in preserves the incident tool without default false kills | revisit-if: an opt-in deployment reports a missed varied-args storm
 D-W10-5 | trigger: stop-guard corrective prompt offers no "already complete" exit | options: (a) keep accusatory text (b) add a short completion exit and soften state-check wording | chosen: b | why: a model that is actually complete otherwise must fabricate work or refuse; the prompt must name the legal completion action | revisit-if: models use the exit to skip genuinely incomplete work
 D-W11-1 | trigger: baseline compat has 2 pre-existing failures (E3 stale-latch, G9 no-newline) | options: (a) block on them (b) quarantine by scope + proceed | chosen: b | why: the fail-set is identical to the W10 baseline and unrelated to the stop-guard diff; every wave compares the compat fail-set against its own baseline | revisit-if: E3/G9 change state or a new compat failure appears
 D-W11-2 | trigger: stale wave2 PAUSED packet in tests/paused_state.md from a different task | options: (a) leave it (b) archive it under tests/archive/ (c) delete it | chosen: b | why: the user directive is the W11 handoff, not the wave2 capability-axis gate; archiving preserves the resume packet without letting an unrelated pause block this wave | revisit-if: the user resumes the wave2 capability-axis decision
 D-W11-3 | trigger: P0-1 final-run was self-reported text and could be forged | options: (a) keep text match (b) require corroborating assert output/bound artifact (c) require a signed seal for every completion | chosen: b | why: (c) would block projects that do not use evidence_seal, while (b) binds the claim to the command's own output without changing the evidence toolchain | revisit-if: forged assert output lines become an observed failure class (then bind to a signed run id)
 D-W11-4 | trigger: a model-writable `- seal:` line + evidence_manifest could self-attest completion | options: (a) accept verified seal (hash files + code fingerprint) (b) remove seal as final-run evidence and require the command's assert output / a bound log | chosen: b | why: the manifest is model-writable and replicate-verifying the code fingerprint in the hot guard adds cost/complexity; the wave already requires `- assert-run: assert_artifacts.py: all N checks pass`, so seal-only completion is no longer a supported shape | revisit-if: users need seal-only completion offline (then add a verified-seal helper with realpath + hashes + fingerprint)
 D-W12-1 | trigger: typed `final-run` + typed `assert_artifacts.py: all N checks pass` can still be forged together | options: (a) accept as residual (b) require a signed run id from a trusted host | chosen: a | why: without a host-held signing key or out-of-band executor, any text/artifact the agent can read it can also write; verified seal raises the cost but does not make it cryptographic. The runtime guard still catches the common silent-stop case | revisit-if: a trusted executor or signed in-toto/SLSA attestation is available
-D-W12-2 | trigger: D-W11-4 rejected seal-only completion because the manifest was unverified | options: (a) verify manifest hashes + fingerprint and accept seal-only (b) keep seal-only unsupported and keep assert-run/bound-log as the completion contract | chosen: b | why: a manifest proves the tree's content, not that assert_artifacts.py ran; accepting seal-only reopens D-W11-4's exact gap. Keep the verifier as a diagnostic, never as completion evidence | revisit-if: the manifest is extended with a trusted, host-produced assert-run attestation
+D-W12-2 | trigger: D-W11-4 rejected seal-only completion because the manifest was unverified | options: (a) ship a JS verifier with parity risk (b) keep seal-only unsupported and use `evidence_seal.py --check` externally | chosen: b | why: a manifest proves the tree's content, not that assert_artifacts.py ran; a half-parity JS verifier is worse than none. The external Python checker remains the seal authority | revisit-if: the manifest is extended with a trusted, host-produced assert-run attestation
 D-W12-3 | trigger: v2 has no user-role events and was debt-only | options: (a) enable v2 corrective prompts (b) keep debt-only | chosen: b | why: the whitelist (read-only/awaiting/DOC) is still weaker without user-role boundaries; a false v2 prompt costs more than a journaled debt, and Tier-2 review sees the debt | revisit-if: v2 exposes user-role events or a reliable user-turn boundary
 D-W12-4 | trigger: role-less v1 mid-task idle can lose an incomplete-stop prompt | options: (a) preserve write evidence across idle (cross-task false negatives) (b) reset at idle (mid-task false negative) | chosen: b | why: cross-task false negatives are a security bypass; a mid-task idle with no later write is a rarer residual and remains journaled/visible in the log | revisit-if: a v1 host exposes a task boundary without user roles
 D-W12-5 | trigger: repo push is a deploy/release action | options: (a) local commit only (b) commit + push to origin/main | chosen: b | why: the user explicitly asked to clear all remaining items, which includes the repo publish leftover; push is limited to the skill payload + bilingual changelog, no force, no unrelated eval workspace files | revisit-if: the push is rejected or the remote diverged
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index 03899b1..e2aea3f 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -625,20 +625,21 @@ function decayLoopBudget(sess) {
     if (Number.isFinite(lg[k]) && lg[k] > 0) lg[k] = lg[k] - 1
   }
 }
 
 // ---------- audit machine (shared by the v1 + v2 adapters) ----------
 
 function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt, capabilities }) {
   const { auditProject, buildReport, mergeReleaseLines } = core
   const caps = capabilities && typeof capabilities === "object" ? capabilities : {}
   const hasTelemetry = caps.telemetry === true
+  const promptable = caps.promptable === true
 
   let state = { sessions: {}, roots: {} }
   const statePath = path.join(directory, STATE_DIR, STATE_FILE)
   try {
     const raw = safeRead(statePath)
     if (raw) state = JSON.parse(raw)
     if (!state || typeof state.sessions !== "object") state = { sessions: {}, roots: {} }
   } catch {
     state = { sessions: {}, roots: {} }
   }
@@ -1441,21 +1442,21 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
         && (sess.lastTaskWriteUnknown || !looksEvidencePath(sess.lastTaskWritePath))
       const gateMarker = gateInfo.seq > 0 && (wroteTaskAfterUser
         ? (Number.isFinite(sess.lastTaskWritePartSeq) && gateInfo.seq >= sess.lastTaskWritePartSeq)
         : gateInfo.inLast)
       const errorFence = Number.isFinite(sess.lastErrorAt)
         && !(Number.isFinite(sess.lastWriteAt) && sess.lastWriteAt > sess.lastErrorAt)
       const positiveIncomplete = !trigger && taskActive && !readOnlyTask && !awaitingUser
         && !gateMarker && !userStop && !pausedState && !classE && wroteTaskAfterUser && !errorFence
       if (!trigger && !positiveIncomplete) return
       const effectiveTrigger = trigger || { kind: "incomplete", match: finalEv.reason === "unbound-final-run" ? "untrusted-final-run" : "no-final-run" }
-      const decision = core.stopGuardDecision({ trigger, positiveIncomplete, taskActive, readOnlyTask, awaitingUser, pausedState, classE, errorFence, gateMarker, tailQuestion, userStop, telemetry: hasTelemetry })
+      const decision = core.stopGuardDecision({ trigger, positiveIncomplete, taskActive, readOnlyTask, awaitingUser, pausedState, classE, errorFence, gateMarker, tailQuestion, userStop, telemetry: hasTelemetry, promptable })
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
@@ -2379,24 +2380,34 @@ async function setup(ctx) {
             } catch {
               /* best-effort */
             }
             try {
               await ctx.session.prompt({ sessionID, text: loopRecoveryText(finding) })
             } catch {
               /* best-effort */
             }
           }
         : undefined,
-    // stop-guard (v2): no message-level telemetry (spike W0) — the whitelist
-    // is unverifiable, so v2 never auto-prompts (debt + notes mode only).
-    onStopPrompt: undefined,
-    capabilities: { telemetry: false },
+    // stop-guard (v2): explicit euphemism/truncation triggers may post a
+    // corrective prompt when the host exposes session.prompt; the positive
+    // silent-stop leg stays debt-only because v2 has no user-role whitelist.
+    onStopPrompt:
+      ctx.session && typeof ctx.session.prompt === "function"
+        ? async (sessionID, text) => {
+            try {
+              await ctx.session.prompt({ sessionID, text })
+            } catch {
+              /* best-effort */
+            }
+          }
+        : undefined,
+    capabilities: { telemetry: false, promptable: !!(ctx.session && typeof ctx.session.prompt === "function") },
   })
   const registrations = []
 
   // Tool observation + RED-latch write gate via the execute.before hook
   // (fires for every tool; the gate only acts on write/edit).
   registrations.push(
     await ctx.tool.hook("execute.before", async (event) => {
       if (!event) return
       // pass input through AS-IS: observeToolStart treats a missing input as
       // unknown args (never fabricate the `{}` identity — acceptance #4)
