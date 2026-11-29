# wave13 review package — audit latch same-session escape

Baseline: 6fc268e (backup: before changes)

```diff
diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index ffa6509..6025ad4 100644
--- a/COMPLETION_GATE.md
+++ b/COMPLETION_GATE.md
@@ -204,11 +204,12 @@ The only allowed edit after copying is adding project-specific assertion
 lines — never remove or weaken groups 1-16.
 
 **Self-verify the copy is complete (MUST do after copying it):** the script
-MUST contain each of these 16 markers — `verification_log` · `cap=5` ·
+MUST contain each of these 19 markers — `verification_log` · `cap=5` ·
 `screenshot` · `MEMORY.md` · `start.sh` · `git repo needs` · `FLOW_DESIGN` ·
 `README` · `Baseline verified GREEN` · `workflow trace` · `media evidence` ·
 `diagnosis:` · `claim without stated coverage` · `secret scan` ·
-`test-change:` · `risk-tier`. Grep the file for all 16; ANY
+`test-change:` · `risk-tier` · `secret-approved` · `DOC-asset render gate` ·
+`exec-check`. Grep the file for all 19; ANY
 missing marker means an incomplete variant — re-copy from the canonical file.
 A script missing a marker will not catch the missing artifact; a complete
 script is what the exit-0 gate verifies.
@@ -334,11 +335,31 @@ AUDIT: BAD=n UNCERTAIN=n escalate=true|false reasons=[BAD,UNCERTAIN,HIGH-RISK,SA
     report is GREEN the latch clears. No human action is needed.
   - A latch must NEVER outlive its session and hold the next task hostage:
     it auto-releases on the first write/idle of a DIFFERENT session
-    (session takeover), or after the TTL (`redTtlHours` in `audit.json`,
+    (session takeover), on the latching session's OWN next task (see the
+    new-task key below), or after the TTL (`redTtlHours` in `audit.json`,
     default 24h), or immediately for legacy (pre session-scoping) state.
     Every release is recorded — `redReleases` in the state file (bounded
     to 5), the opencode app log, and a `## Stale RED releases` section of
     the report — never silently dropped.
+  - **Same-session new-task key (2026-10-02, multi-wave DOC→CODE deadlock):**
+    the latching session never needs another session, a TTL wait, or
+    `VIBEWEAVER_AUDIT=off` to begin its next task. Per protocol the first
+    action of a new task is writing `tests/acceptance.md` (Step 1, and
+    `tests/` stays writable under the latch) — an acceptance rewrite whose
+    floor(mtime) is strictly AFTER the latch's `ts` releases the latch on
+    the session's next gated write, journaled as `new-task`. The old wave's
+    debt stays in `tests/gate_audit.md`, and the new wave's own final audit
+    re-checks everything (a RED wave-2 re-latches on its changed signature).
+    Same-millisecond rewrites resolve to "no release" — the teeth win ties.
+  - **BAD-signature guard (no re-latch treadmill):** a final audit scores the
+    WHOLE session buffer, and multi-wave buffers keep the previous wave's
+    residue — so a re-audit whose BAD-check set is UNCHANGED is stale-buffer
+    residue, not a new completion failure: it neither refreshes a live
+    latch's `ts` (the TTL backstop cannot be starved) nor resurrects a
+    released latch (a takeover/TTL release stays durable). A CHANGED
+    signature (violations appeared or were genuinely fixed elsewhere) and
+    GREEN verdicts behave as before: changed-RED re-latches, GREEN clears
+    the latch and the recorded signature.
   - Any `test`/`tests` directory in the project (top-level `tests/`,
     `dev/tests/`, `src/test/`, …) stays writable while RED, so the
     evidence-fix path can never deadlock.
@@ -418,8 +439,10 @@ user's) judgments — the audit's job is to make the machine-checkable layer
 honest. A truncated/aborted session's buffered text may be incomplete
 (head/tail caps), so its final audit can latch RED on partial evidence —
 that is the latch being conservative, and it is bounded precisely because
-of this: it dies with its session (takeover release) or its TTL, is fully
-recorded, and can never block a different session's task.</parameter>
+of this: it dies with its session (takeover release), yields to the
+session's own next task (new-task key), or expires with its TTL; is fully
+recorded; its re-audit cannot feed on an unchanged failure signature; and
+it can never block a different session's task.</parameter>
 
 ---
 
diff --git a/memory/MEMORY.md b/memory/MEMORY.md
index 6d5eb28..5f3790f 100644
--- a/memory/MEMORY.md
+++ b/memory/MEMORY.md
@@ -23,6 +23,7 @@
 - [GitHub Repo](reference_github_repo.md) — logandoo/vibeweaver remote + local repo path + verify harness
 
 ## Fix Tracking
+- ✅ [Fix: Audit Latch Same-Session Escape](fix_audit_latch_same_session_escape.md) — wave13: new-task acceptance release key + BAD-signature no-re-latch guard (multi-wave DOC→CODE deadlock root cause)
 - ⏳ [Fix: Audit RED Latch Deadlock](fix_audit_red_latch_20260821.md) — Session-scoped latch + stale release + nested tests exemption (awaiting user confirmation)
 - ⏳ [Fix: wave6 consistency](fix_wave6_consistency.md) — covenant-count drift (all 11→12) + T6 `--calib` guard/skip hardening (commit 904dd02)
 - ⏳ [Fix: opencode v2.0 plugin dual-compat](fix_opencode_v2_plugin_dual_compat.md) — default export {id, server, setup}; both loaders verified (commit 935f0e6)
diff --git a/memory/fix_audit_red_latch_20260821.md b/memory/fix_audit_red_latch_20260821.md
index f0e273d..3464ed0 100644
--- a/memory/fix_audit_red_latch_20260821.md
+++ b/memory/fix_audit_red_latch_20260821.md
@@ -40,3 +40,15 @@ root when its contract is followed; B-group's hard requirement of
 `pass=N/fail=0` + `memory_gate: pass` in roots lacking the full artifact
 convention is a documented boundary (user consent / takeover are the designed
 exits).
+
+## Field Evidence 2026-10-02 (status stays ⏳ for the original scope)
+
+The 2026-08-21 rules held (session-scoping + takeover + TTL all exercised
+again), but the wave13 deadlock exposed the remaining same-session gap: a
+multi-wave DOC→CODE transition latched by ITS OWN session had no in-session
+release (all three exits — takeover/TTL/env-off — outside the session), and
+the idle final re-audit re-latched with a fresh ts on unchanged BAD
+signatures (TTL starvation + release resurrection). Root-caused and closed
+in wave13: new-task acceptance release key + BAD-signature guard — see
+memory/fix_audit_latch_same_session_escape.md. Original 2026-08-21 scope
+(cross-session deadlock) remains ✅-validated by T16-T20.
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index dd9f8de..ff771a1 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -707,6 +707,115 @@ async function tryWrite(plugin, root, relPath, sessionId) {
   )
 }
 
+// =====================================================================
+// T25-T27 — same-session latch escape (multi-wave DOC→CODE deadlock,
+// 2026-10-02). A latch must keep in-session teeth mid-wave, but it must
+// never force the next task to wait for ANOTHER session, a 24h TTL, or
+// an env-off restart. Two in-session semantics:
+//   new-task key — rewriting tests/acceptance.md AFTER the latch (the
+//     protocol's own first action of a new task; tests/ stays writable)
+//     releases the latch, journaled as "new-task";
+//   BAD-signature guard — a final re-audit whose BAD set is unchanged
+//     (stale-buffer residue) neither refreshes a live latch's ts nor
+//     resurrects a released one (the takeover/TTL release stays durable).
+// =====================================================================
+
+// ---- T25: the new-task release key (and its pre-latch control) ----
+{
+  const root = newFixture("t25-newtask")
+  write(root, "tests/verification_log.md", "placeholder — no iter entries\n")
+  write(root, "tests/acceptance.md", "wave1 criteria\n")
+  const plugin = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: root })
+  await latchRed(plugin, "ses_t25", root)
+  const blocked = await tryWrite(plugin, root, "src/a.ts", "ses_t25")
+  rec(
+    "T25a pre-latch acceptance does NOT release (in-session teeth intact)",
+    typeof blocked === "string" && /GATE-BLOCKED/.test(blocked),
+    blocked === true ? "TEETH LOST — write landed" : "blocked"
+  )
+  // The session starts a NEW task per protocol: Step 1 rewrites the
+  // acceptance criteria (tests/ is writable under the latch). The 5ms gap
+  // models a real model-turn boundary: same-millisecond rewrites are a
+  // designed conservative boundary (floor(mtime) > latch.ts is strict, so
+  // a same-ms rewrite resolves to "no release" — teeth win the tie).
+  await new Promise((r) => setTimeout(r, 5))
+  write(root, "tests/acceptance.md", "wave2 criteria — new task begins\n")
+  const allowed = (await tryWrite(plugin, root, "src/b.ts", "ses_t25")) === true
+  const st25 = JSON.parse(readFileSync(path.join(root, ".vibeweaver", "audit-state.json"), "utf8")).roots[root]
+  const rel = (st25.redReleases || []).find((r) => r.reason === "new-task")
+  rec(
+    "T25b post-latch acceptance rewrite releases the latch in-session (journal: new-task)",
+    allowed && st25.red == null && !!rel,
+    allowed ? (rel ? `released, journaled by ${rel.by}` : "released but journal MISSING") : "deadlocked: " + JSON.stringify(st25.red)
+  )
+}
+
+// ---- T26: same-signature final re-audits never refresh/resurrect ----
+{
+  const root = newFixture("t26-samesig")
+  write(root, "tests/verification_log.md", "placeholder — no iter entries\n")
+  const plugin = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: root })
+  const emit = (type, props) => plugin.event({ event: { type, properties: props } })
+  await latchRed(plugin, "ses_t26", root)
+  // Age the latch 1h on disk and reload it into a fresh machine instance,
+  // so a ts refresh (Date.now()) is unambiguous even within one millisecond.
+  const sp = path.join(root, ".vibeweaver", "audit-state.json")
+  const st0 = JSON.parse(readFileSync(sp, "utf8"))
+  st0.roots[root].red.ts = Date.now() - 3_600_000
+  writeFileSync(sp, JSON.stringify(st0))
+  const plugin2 = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: root })
+  const ts0 = JSON.parse(readFileSync(sp, "utf8")).roots[root].red.ts
+  // idle on the RELOADED machine (it holds the aged latch); plugin1's
+  // in-memory state still has the fresh ts and would poison the comparison.
+  const emit2 = (type, props) => plugin2.event({ event: { type, properties: props } })
+  await emit2("session.idle", { sessionID: "ses_t26" })
+  const st1 = JSON.parse(readFileSync(sp, "utf8")).roots[root]
+  rec(
+    "T26a same-sig idle final audit does not refresh a live latch's ts (TTL not starved)",
+    !!st1.red && st1.red.ts === ts0,
+    st1.red ? (st1.red.ts === ts0 ? "ts preserved" : `ts refreshed ${ts0} -> ${st1.red.ts}`) : "latch vanished"
+  )
+  // A different session takes over; then the original session idles again.
+  await tryWrite(plugin2, root, "src/b.ts", "ses_t26_b")
+  await emit2("session.idle", { sessionID: "ses_t26" })
+  const st2 = JSON.parse(readFileSync(sp, "utf8")).roots[root]
+  rec(
+    "T26b same-sig idle final audit does not resurrect a released latch (treadmill dead)",
+    st2.red == null,
+    st2.red ? `RESURRECTED ts=${st2.red.ts}` : "release stayed durable"
+  )
+}
+
+// ---- T27: same-session DOC→CODE wave transition e2e ----
+{
+  const root = newFixture("t27-wavetransition")
+  write(root, "tests/verification_log.md", "placeholder — no iter entries\n")
+  const plugin = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: root })
+  const emit = (type, props) => plugin.event({ event: { type, properties: props } })
+  // wave1 completes (badly) -> final RED latch.
+  await latchRed(plugin, "ses_t27", root)
+  const blocked1 = await tryWrite(plugin, root, "src/conv.ts", "ses_t27")
+  rec("T27 wave1 latch blocks the next wave's source write", typeof blocked1 === "string" && /GATE-BLOCKED/.test(blocked1), blocked1 === true ? "TEETH LOST" : "blocked")
+  // wave2 starts per protocol: fresh acceptance.md (real-turn gap, see T25b),
+  // then the evidence wave.
+  await new Promise((r) => setTimeout(r, 5))
+  write(root, "tests/acceptance.md", "wave2 criteria\n")
+  const allowed = (await tryWrite(plugin, root, "src/conv.ts", "ses_t27")) === true
+  rec("T27 wave2 new-task key opens the source-write path in-session", allowed, allowed ? "DOC->CODE unblocked without takeover" : "deadlocked: " + blocked1)
+  // wave2 lands better evidence (A1/A2 clear) and re-emits the gate line:
+  // the signature CHANGES, so the final audit must honestly re-latch.
+  write(root, "tests/verification_log.md", "- iter 1 PASS: wave2 fix landed (evidence: tests/x.log)\n")
+  await emit("message.part.updated", { sessionID: "ses_t27", part: { id: "t2", type: "text", text: "[Verification Gate] Verifier: direct read | Loop executed: yes | Iterations: 1 | assert_artifacts.py: pass=13/fail=0 | covenant_recall: pass | memory_gate: pass | HARD-GATE-1: NO-TEST-NO-DONE=pass | HARD-GATE-2: SCRIPT-ONLY=pass" } })
+  await emit("session.idle", { sessionID: "ses_t27" })
+  const st27 = JSON.parse(readFileSync(path.join(root, ".vibeweaver", "audit-state.json"), "utf8")).roots[root]
+  const blocked2 = await tryWrite(plugin, root, "src/more.ts", "ses_t27")
+  rec(
+    "T27 wave2 final audit re-latches on a CHANGED bad signature (teeth return)",
+    !!st27.red && typeof blocked2 === "string" && /GATE-BLOCKED/.test(blocked2),
+    st27.red ? "re-latched on new signature" : "no re-latch: " + JSON.stringify(st27.red)
+  )
+}
+
 // =====================================================================
 // T24 — loop-guard noop-bash detection (echo-narration stop, 2026-09-28)
 // The reported failure mode: intent-narration loops where the model
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index eed0bae..870195d 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -363,10 +363,28 @@ function createAuditMachine({ directory, core, log, onDegenerate }) {
   //      (also reachable for object latches that lost their ts);
   //   2. a known DIFFERENT session touches the project → stale-session
   //      release (a latch must never outlive the session that earned it);
-  //   3. TTL expiry (redTtlHours, default 24; audit.json) as a backstop when
-  //      the same session keeps holding a live latch.
-  // Never releases a fresh latch of the CURRENT session (in-session teeth).
+  //   3. NEW TASK by the latching session itself (2026-10-02, multi-wave
+  //      DOC→CODE deadlock): tests/acceptance.md rewritten AFTER the latch
+  //      is the protocol's own first action of a new task — and tests/ is
+  //      writable under the latch, so the key is always reachable without
+  //      another session, a TTL wait, or VIBEWEAVER_AUDIT=off. Journaled
+  //      as "new-task"; the old wave's debt stays in tests/gate_audit.md
+  //      and the new wave's own final audit re-checks everything.
+  //   4. TTL expiry (redTtlHours, default 24; audit.json) as a backstop.
+  // Never releases a fresh latch of the CURRENT session without the
+  // new-task key (in-session teeth mid-wave).
   // Returns the release record or null. Never throws.
+  const acceptanceMtime = (root) => {
+    try {
+      // Floor to whole ms: mtimeMs carries sub-ms precision while latch.ts
+      // is a truncated Date.now() integer — an acceptance.md written in the
+      // SAME millisecond as the latch (1000.5 > 1000) must NOT count as
+      // post-latch. Same-ms ambiguity resolves to "no release" (teeth).
+      return Math.floor(statSync(path.join(root, "tests", "acceptance.md"), { throwIfNoEntry: false })?.mtimeMs ?? 0)
+    } catch {
+      return 0
+    }
+  }
   const releaseStale = (root, currentSessionID, via) => {
     try {
       const entry = state.roots[root]
@@ -382,9 +400,11 @@ function createAuditMachine({ directory, core, log, onDegenerate }) {
         ? "legacy-state"
         : cur && latch.sessionID !== cur
           ? "stale-session"
-          : age > ttlHours * 3_600_000
-            ? "ttl-expiry"
-            : null
+          : cur && latch.sessionID === cur && acceptanceMtime(root) > latch.ts
+            ? "new-task"
+            : age > ttlHours * 3_600_000
+              ? "ttl-expiry"
+              : null
       if (!reason) return null
       const rec = { ts: Date.now(), from: latch.sessionID || "unknown", bad: latch.bad, reason, via, by: cur || via }
       entry.red = null
@@ -466,10 +486,35 @@ function createAuditMachine({ directory, core, log, onDegenerate }) {
     } catch {
       /* report best-effort */
     }
-    if (phase === "final")
-      state.roots[root].red = audit.red
-        ? { sessionID, ts: Date.now(), bad: audit.bad }
-        : null
+    if (phase === "final") {
+      // BAD-signature guard (2026-10-02, multi-wave re-latch treadmill): a
+      // final audit scores the WHOLE session buffer, and in a multi-wave
+      // session that buffer keeps the previous wave's residue forever — so
+      // every idle re-audit of the SAME unfinished claim lands RED again,
+      // re-latching with a FRESH ts (starving the 24h TTL backstop) and
+      // resurrecting latches a takeover/TTL release had already cleared.
+      // Signature = the sorted ids of BAD checks: unchanged signature means
+      // stale-buffer re-audit, not a NEW completion failure → keep the
+      // current latch state (no new latch, no ts refresh). A CHANGED
+      // signature (new/gone violations — evidence genuinely moved) re-latches
+      // honestly; a GREEN final clears the latch AND the signature.
+      const badSig = audit.checks
+        .filter((c) => c.verdict === "BAD")
+        .map((c) => c.id)
+        .sort()
+        .join(",")
+      if (audit.red) {
+        if (!readLatch(state.roots[root]) && state.roots[root].lastRedSig !== badSig) {
+          state.roots[root].red = { sessionID, ts: Date.now(), bad: audit.bad }
+          state.roots[root].lastRedSig = badSig
+        }
+        // else: live latch (already debt-recorded) or unchanged signature —
+        // leave red and its original ts untouched.
+      } else {
+        state.roots[root].red = null
+        state.roots[root].lastRedSig = null
+      }
+    }
     state.roots[root].lastSession = sessionID
     flush()
     return { audit, report }
@@ -670,8 +715,8 @@ function createAuditMachine({ directory, core, log, onDegenerate }) {
     if (filePath && isTestDirPath(root, filePath)) return null
     const selfLatched = cur === latch.sessionID
     return selfLatched
-      ? "GATE-BLOCKED (vibeweaver-audit): YOUR session's mechanical audit is RED — read tests/gate_audit.md. To unblock: fix each [BAD] item (any test directory — tests/, dev/tests/, … — stays writable: repair the missing evidence and append `- audit-fix: …` entries to tests/verification_log.md), then re-emit a corrected [Verification Gate] line in your reply. The audit re-runs at every session idle and re-checks on every write; no human action is needed. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
-      : "GATE-BLOCKED (vibeweaver-audit): a mechanical RED latch for this project is still pending — read tests/gate_audit.md. Latches are scoped to the session that earned them and auto-release on a different session's first write/idle or after the red TTL (default 24h) — continuing your turn (any idle) will clear a stale latch automatically. Any test directory (tests/, dev/tests/, …) is writable right now. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
+      ? "GATE-BLOCKED (vibeweaver-audit): YOUR session's mechanical audit is RED — read tests/gate_audit.md. To unblock: fix each [BAD] item (any test directory — tests/, dev/tests/, … — stays writable: repair the missing evidence and append `- audit-fix: …` entries to tests/verification_log.md), then re-emit a corrected [Verification Gate] line in your reply. The audit re-runs at every session idle and re-checks on every write. Starting a NEW task in this session? Per protocol write tests/acceptance.md first (Step 1 — tests/ is writable right now): a post-latch acceptance rewrite auto-releases the latch on your next gated write (journaled as new-task) — no other session, no TTL wait, no VIBEWEAVER_AUDIT=off needed; the old wave's debt stays in tests/gate_audit.md and your new wave's own final audit re-checks everything. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
+      : "GATE-BLOCKED (vibeweaver-audit): a mechanical RED latch for this project is still pending — read tests/gate_audit.md. Latches are scoped to the session that earned them and auto-release on a different session's first write/idle, on the latching session's own new task (tests/acceptance.md rewritten after the latch), or after the red TTL (default 24h) — continuing your turn (any idle) will clear a stale latch automatically, and a stale-buffer re-audit with an unchanged failure signature cannot resurrect a released latch. Any test directory (tests/, dev/tests/, …) is writable right now. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
   }
 
   // Session-idle driver (v1 "session.idle"; v2 "session.status" idle).
diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index ffa6509..6025ad4 100644
--- a/COMPLETION_GATE.md
+++ b/COMPLETION_GATE.md
@@ -204,11 +204,12 @@ The only allowed edit after copying is adding project-specific assertion
 lines — never remove or weaken groups 1-16.
 
 **Self-verify the copy is complete (MUST do after copying it):** the script
-MUST contain each of these 16 markers — `verification_log` · `cap=5` ·
+MUST contain each of these 19 markers — `verification_log` · `cap=5` ·
 `screenshot` · `MEMORY.md` · `start.sh` · `git repo needs` · `FLOW_DESIGN` ·
 `README` · `Baseline verified GREEN` · `workflow trace` · `media evidence` ·
 `diagnosis:` · `claim without stated coverage` · `secret scan` ·
-`test-change:` · `risk-tier`. Grep the file for all 16; ANY
+`test-change:` · `risk-tier` · `secret-approved` · `DOC-asset render gate` ·
+`exec-check`. Grep the file for all 19; ANY
 missing marker means an incomplete variant — re-copy from the canonical file.
 A script missing a marker will not catch the missing artifact; a complete
 script is what the exit-0 gate verifies.
@@ -334,11 +335,31 @@ AUDIT: BAD=n UNCERTAIN=n escalate=true|false reasons=[BAD,UNCERTAIN,HIGH-RISK,SA
     report is GREEN the latch clears. No human action is needed.
   - A latch must NEVER outlive its session and hold the next task hostage:
     it auto-releases on the first write/idle of a DIFFERENT session
-    (session takeover), or after the TTL (`redTtlHours` in `audit.json`,
+    (session takeover), on the latching session's OWN next task (see the
+    new-task key below), or after the TTL (`redTtlHours` in `audit.json`,
     default 24h), or immediately for legacy (pre session-scoping) state.
     Every release is recorded — `redReleases` in the state file (bounded
     to 5), the opencode app log, and a `## Stale RED releases` section of
     the report — never silently dropped.
+  - **Same-session new-task key (2026-10-02, multi-wave DOC→CODE deadlock):**
+    the latching session never needs another session, a TTL wait, or
+    `VIBEWEAVER_AUDIT=off` to begin its next task. Per protocol the first
+    action of a new task is writing `tests/acceptance.md` (Step 1, and
+    `tests/` stays writable under the latch) — an acceptance rewrite whose
+    floor(mtime) is strictly AFTER the latch's `ts` releases the latch on
+    the session's next gated write, journaled as `new-task`. The old wave's
+    debt stays in `tests/gate_audit.md`, and the new wave's own final audit
+    re-checks everything (a RED wave-2 re-latches on its changed signature).
+    Same-millisecond rewrites resolve to "no release" — the teeth win ties.
+  - **BAD-signature guard (no re-latch treadmill):** a final audit scores the
+    WHOLE session buffer, and multi-wave buffers keep the previous wave's
+    residue — so a re-audit whose BAD-check set is UNCHANGED is stale-buffer
+    residue, not a new completion failure: it neither refreshes a live
+    latch's `ts` (the TTL backstop cannot be starved) nor resurrects a
+    released latch (a takeover/TTL release stays durable). A CHANGED
+    signature (violations appeared or were genuinely fixed elsewhere) and
+    GREEN verdicts behave as before: changed-RED re-latches, GREEN clears
+    the latch and the recorded signature.
   - Any `test`/`tests` directory in the project (top-level `tests/`,
     `dev/tests/`, `src/test/`, …) stays writable while RED, so the
     evidence-fix path can never deadlock.
@@ -418,8 +439,10 @@ user's) judgments — the audit's job is to make the machine-checkable layer
 honest. A truncated/aborted session's buffered text may be incomplete
 (head/tail caps), so its final audit can latch RED on partial evidence —
 that is the latch being conservative, and it is bounded precisely because
-of this: it dies with its session (takeover release) or its TTL, is fully
-recorded, and can never block a different session's task.</parameter>
+of this: it dies with its session (takeover release), yields to the
+session's own next task (new-task key), or expires with its TTL; is fully
+recorded; its re-audit cannot feed on an unchanged failure signature; and
+it can never block a different session's task.</parameter>
 
 ---
 
diff --git a/docs/PLAN.md b/docs/PLAN.md
index a6e9d89..886be21 100644
--- a/docs/PLAN.md
+++ b/docs/PLAN.md
@@ -1,109 +1,38 @@
-# PLAN — 2026-08-28 AI-native SDLC hardening wave
+# PLAN — wave13: audit latch 同会话自释 + 同签名重审不重锁
 
-Written assuming zero project context. Acceptance: `tests/acceptance.md`
-(12 criteria, cap=5 stall=3×). Scope: dev tree ONLY (source of truth per
-memory/project_sync_topology.md); no propagation, no push — that is a separate
-sync wave. Inspired by Anthropic's AI-Native SDLC playbook (2026-08-21) + the
-Deputy-CISO security article (2026-07-21), filtered to single-user interactive
-skill scope (validated analysis in session context).
+死锁会话的 PAUSED 包（多波 DOC→CODE 过渡 latch，三释放路——他 会话写入 / TTL / env-off——全在会话外）判为设计缺陷。本波给 latch 两条会话内语义，牙齿与留痕不变。
 
-## Context
+## Consistency Hub
 
-vibeweaver is strong on within-task discipline (bounded loops, evidence gates,
-TDD RED proofs, independent review, audit sampling). Gaps this wave closes,
-in priority order agreed with the user:
-- P0: assert script has NO content checks — nothing scans the change-wave diff
-  for committed secrets; nothing catches silent test-assertion weakening;
-  A4.9 review has no dimension structure / nit cap.
-- P1: no risk-tier path concept; no incident postmortem template; no
-  agent-config re-run rule; no artifact-chain statement; no cross-project ⛔
-  promotion channel; no production-deploy human-confirm line.
-- Hard constraint discovered at baseline: T11 cap = 49000B and SKILL.md is
-  ALREADY over (50096B, pre-existing). This wave's SKILL.md edit must be
-  net-negative ≥ ~1.2KB while adding the marker update.
-
-## Consistency Hub (single source for all steps)
-
-| Entity | Canonical spelling / value | Used in |
+| entity | canonical | source of truth |
 |---|---|---|
-| Group 14 name / marker | `secret scan` | script, §A4.4.1, §A8, SKILL.md markers |
-| Group 15 name / log token | `test-change guard` / `- test-change:` | script, §A4.4.1, §A8, TESTING §A4.8, SKILL.md markers |
-| Group 16 name / marker | `risk-tier` | script, §A4.4.1, §A8, TESTING §A4.9, SKILL.md markers |
-| Group count / marker count | 16 / 16 | script docstring, §A4.4.1, §A8, SKILL.md |
-| Risk-tier path regex | `(?i)(^|/)(auth|security|payments?|billing|crypto|migrations?|permissions?|acl)(/|\.|_|$)` on code exts `.py .js .ts .tsx .jsx .mjs .go .rs .java .sql .sh` | script group 16, TESTING §A4.9 |
-| Review package path | `tests/review_package.md` | script group 16, §A4.9 (existing) |
-| Secret policy | added (`+`) diff lines only · skip any `assert_artifacts.py` · `*.md` warn-only (print, no FAIL) · placeholder marker regex `(?i)example|sample|dummy|placeholder|changeme|redacted|fake|<[^>]+>` skips the line · generic k=v value ≥12 chars | script group 14, §A4.4.1 row 14 |
-| Change-wave diff | PER-COMMIT patches: `git log -p --format= <newest "backup: before changes">..HEAD` (net range hides intra-wave add-then-remove) + `git diff HEAD`; none → `git show HEAD` + `git diff HEAD`; no git → groups 14-16 no-op; PLUS untracked non-ignored files (`git ls-files --others --exclude-standard`) scanned whole | script groups 14-16 |
-| Test-file detection (group 15) | path segment ∈ {test,tests,__tests__,spec} OR basename matches `test_*` / `*_test.*` / `*.test.*` / `*.spec.*`; code exts as above; excluded: any `assert_artifacts.py` (md/log auto-excluded by ext) | script group 15 |
-| Assertion-line regex (group 15) | `^\s*(assert\b|self\.assert|expect\s*\(|pytest\.raises|require\s*\(|def test_|it\s*\(|test\s*\(|func Test|@Test)` on REMOVED (`-`) diff lines | script group 15 |
-| T11 size cap | SKILL.md < 49000 bytes | audit_selftest.mjs (immutable), SKILL.md edit |
-| Postmortem path | `docs/POSTMORTEM_<YYYY-MM-DD>_<slug>.md` | APPENDIX §A9 |
-
-## Task blocks
-
-### Task 1: Docs for assert groups 14-16 (doc-first, A4.7 Step 2)
-- Files: Modify `COMPLETION_GATE.md` (§A4.4.1 table rows 14-16 + marker list
-  13→16 + new §A4.4.3 Artifact Chain + 3 checklist items) · Modify
-  `APPENDIX.md` §A8 (13→16 groups).
-- Interfaces: Produces the canonical spec Task 2's tests are written FROM.
-- Steps: edit → re-read the two sections side-by-side (1 consistency audit).
-- Verification: grep `secret scan` / `test-change:` / `risk-tier` present in
-  both files; marker count line says 16.
-
-### Task 2: TDD — tests/test_assert_groups.py (RED)
-- Files: Create `tests/test_assert_groups.py`.
-- Interfaces: Consumes Task 1's doc; imports `assert_artifacts` module from
-  `scripts/assert_artifacts.py` via importlib; runs full script by subprocess
-  in fixture git repos. Fixture secrets ALWAYS split-literals
-  (`"AKIA" + "0"*16`) so the wave's own group-14 scan never flags this file.
-- Steps: write scenarios S1 clean-pass / S2 secret→exit 1 / S3 placeholder→exit 0
-  / S4 assertion-removal→exit 1 then `- test-change:` →exit 0 / S5 risk-tier
-  →exit 1 then review_package.md →exit 0 / S6 md-secret→exit 0 with WARN → run
-  → watch FAIL (script has no groups 14-16 yet) → paste RED output into
-  tests/verification_log.md.
-- Verification: RED log line present; `python3 tests/test_assert_groups.py`
-  exit≠0 for the expected reason (assertions on missing groups).
-
-### Task 3: Implement scripts/assert_artifacts.py groups 14-16 (GREEN)
-- Files: Modify `scripts/assert_artifacts.py` (docstring 13→16; add
-  `wave_diff()` + `secret_scan()` + `test_change_guard()` + `risk_tier_review()`
-  module functions; call from main() as groups 14/15/16). Re-copy canonical →
-  `tests/assert_artifacts.py`.
-- Steps: implement → run fixture suite → iterate to ALL pass (cap=5) →
-  doc↔code consistency audit (Task 1 text vs behavior, 1 pass).
-- Verification: `python3 tests/test_assert_groups.py` exit 0, output logged to
-  tests/vw-g14-16-{red,green}.log; self-verify 16 markers grep on the copy;
-  `python3 tests/assert_artifacts.py --existing` exit 0 on this repo.
-
-### Task 4: Rulebook hardening (docs)
-- Files: `TESTING_PROTOCOLS.md` §A4.9 (dimension-tagged findings
-  Bugs/Security/Compliance · nit cap ≤5 itemized Minors + count summary ·
-  risk-tier non-skippable trigger with hub regex · recurring-finding →
-  memory/CLAUDE.md feedback line) · `APPENDIX.md` new §A9 Incident Postmortem
-  template (closure: A4.8 regression test + ⏳/❌ memory + optional evals/
-  note) · `MEMORY_RULES.md` A7.13 (cross-project ⛔ → propose skill-level rule)
-  · `REFERENCE.md` (C2 Step 6 agent-config re-run rule + 1 checklist line +
-  anti-pattern #25) · `ENGINEERING_STD.md` §A9 (production-deploy
-  human-confirm line).
-- Verification: greps per file; byte sizes stay ≤45KB companions.
-
-### Task 5: SKILL.md byte-tight edit + size return under cap
-- Files: `SKILL.md` — A4.4.1 markers 13→16 (add `secret scan` · `test-change:`
-  · `risk-tier`), Reference Files APPENDIX line +§A9 postmortem, A4.9 summary
-  nit-cap phrase; TRIM ≥1.3KB elsewhere (verbose redundancy in §1/§A4.1) to
-  land < 49000B. Gate-line template MUST stay byte-identical (T11 template
-  coupling + audit JS regexes depend on it).
-- Verification: `wc -c SKILL.md` < 49000; `node scripts/audit_selftest.mjs`
-  T11 checks PASS (template coupling + size).
-
-### Task 6: Full verification + A4.9 review + closure
-- Steps: `bash script/linux/start.sh` (selftest+sweep; T6 environmental stays
-  failed — pre-existing) · fixture suite · assert --existing on repo ·
-  build review package `git diff b195ed7..HEAD` → dispatch READ-ONLY reviewer
-  (A4.9) → adjudicate → memory writes (A7.9/A7.10) → completion output (A4.4).
-
-## Self-review
-- Coverage: acceptance criteria 1-12 ↔ Tasks 1-6 mapped above.
-- Placeholder scan: none — all steps carry concrete content.
-- Type consistency: group names/tokens/regexes identical to Consistency Hub
-  rows wherever referenced.
+| release reason 枚举 | `legacy-state` \| `stale-session` \| `new-task` \| `ttl-expiry` | `releaseStale()` reason 链；报告 footer 与 redReleases 引用 |
+| 重锁签名键 | `state.roots[root].lastRedSig`（BAD check id 排序 join ","） | `runAudit()` final 分支唯一写入点 |
+| 释放键文件 | `path.join(root, "tests", "acceptance.md")`（canonical 根路径，不扫嵌套） | `releaseStale()` rule 4 |
+| 释放时序比较 | `statSync().mtimeMs > latch.ts`（wall clock，两侧均 ms） | 同上 |
+
+## Task 1 — RED 回归测试（scripts/audit_selftest.mjs）
+
+- **Files**: scripts/audit_selftest.mjs（T20 块后插入 T25–T27 区）
+- **Interfaces**: 复用 harness `newFixture/write/latchRed/tryWrite/rec`；零新导出
+- **Test seam**: 插件事件面（`message.part.updated`/`session.idle`/`tool.execute.before`），磁盘 mtime 用真 `write()` helper
+- **Steps**:
+  1. T25a 同会话源码写被拦（acceptance 早于 latch，对照）→ `node scripts/audit_selftest.mjs` 见 FAIL
+  2. T25b latch 后重写 acceptance.md → 同会话源码写放行 + journal reason=new-task（RED: 现代码无此规则）
+  3. T26a 活 latch 同签名 idle final 不刷新 ts（RED: ts 被刷新）；T26b 接管释放后同签名 idle final 不复活 latch（RED: 复活）
+  4. T27 同会话 DOC→CODE e2e：latch → acceptance 重写 → src 写放行 → 新 marker+证据改善（A1/A2 转 OK，签名变化）→ final RED 重锁 → src 再被拦（RED: 第 3 步即断）
+
+## Task 2 — 语义实现（vibeweaver-audit.js）
+
+- **Files**: vibeweaver-audit.js
+- **Interfaces**: Consumes `readLatch/statSync`；Produces：`releaseStale` rule 4（reason `new-task`）、`runAudit` final 分支 BAD-签名守卫、`beforeWrite` 文案两处
+- **Steps**:
+  1. `releaseStale`：同会话分支加 `new-task` 规则（自包 try 的 statSync，缺失 → mtime 0 不释放）
+  2. `runAudit` final：`badSig = checks.filter(BAD).map(id).sort().join(",")`；RED 且无活 latch 且 `badSig !== lastRedSig` → 上锁并记 sig；RED 且已有活 latch → 不动 ts；GREEN → 清 latch + 清 sig
+  3. `beforeWrite` selfLatched 文案追加 new-task 自释指引；stale 文案补同签名不复活说明
+  4. 跑 Task 1 全套 → GREEN
+
+## Task 3 — 契约文档 + 分发
+
+- **Files**: COMPLETION_GATE.md §AUDIT（两条新语义）；memory/fix_audit_red_latch_20260821.md 增 field-evidence 段 + 新 topic fix 文件 + MEMORY.md 索引
+- **Steps**: 文档 → payload 传播（dev→system/open-source/repo，diff -q 验证）→ repo `verify_skill.py` + unittest；`git push` = Class-E 留用户
diff --git a/memory/MEMORY.md b/memory/MEMORY.md
index 6d5eb28..5f3790f 100644
--- a/memory/MEMORY.md
+++ b/memory/MEMORY.md
@@ -23,6 +23,7 @@
 - [GitHub Repo](reference_github_repo.md) — logandoo/vibeweaver remote + local repo path + verify harness
 
 ## Fix Tracking
+- ✅ [Fix: Audit Latch Same-Session Escape](fix_audit_latch_same_session_escape.md) — wave13: new-task acceptance release key + BAD-signature no-re-latch guard (multi-wave DOC→CODE deadlock root cause)
 - ⏳ [Fix: Audit RED Latch Deadlock](fix_audit_red_latch_20260821.md) — Session-scoped latch + stale release + nested tests exemption (awaiting user confirmation)
 - ⏳ [Fix: wave6 consistency](fix_wave6_consistency.md) — covenant-count drift (all 11→12) + T6 `--calib` guard/skip hardening (commit 904dd02)
 - ⏳ [Fix: opencode v2.0 plugin dual-compat](fix_opencode_v2_plugin_dual_compat.md) — default export {id, server, setup}; both loaders verified (commit 935f0e6)
diff --git a/memory/fix_audit_red_latch_20260821.md b/memory/fix_audit_red_latch_20260821.md
index f0e273d..3464ed0 100644
--- a/memory/fix_audit_red_latch_20260821.md
+++ b/memory/fix_audit_red_latch_20260821.md
@@ -40,3 +40,15 @@ root when its contract is followed; B-group's hard requirement of
 `pass=N/fail=0` + `memory_gate: pass` in roots lacking the full artifact
 convention is a documented boundary (user consent / takeover are the designed
 exits).
+
+## Field Evidence 2026-10-02 (status stays ⏳ for the original scope)
+
+The 2026-08-21 rules held (session-scoping + takeover + TTL all exercised
+again), but the wave13 deadlock exposed the remaining same-session gap: a
+multi-wave DOC→CODE transition latched by ITS OWN session had no in-session
+release (all three exits — takeover/TTL/env-off — outside the session), and
+the idle final re-audit re-latched with a fresh ts on unchanged BAD
+signatures (TTL starvation + release resurrection). Root-caused and closed
+in wave13: new-task acceptance release key + BAD-signature guard — see
+memory/fix_audit_latch_same_session_escape.md. Original 2026-08-21 scope
+(cross-session deadlock) remains ✅-validated by T16-T20.
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index dd9f8de..ff771a1 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -707,6 +707,115 @@ async function tryWrite(plugin, root, relPath, sessionId) {
   )
 }
 
+// =====================================================================
+// T25-T27 — same-session latch escape (multi-wave DOC→CODE deadlock,
+// 2026-10-02). A latch must keep in-session teeth mid-wave, but it must
+// never force the next task to wait for ANOTHER session, a 24h TTL, or
+// an env-off restart. Two in-session semantics:
+//   new-task key — rewriting tests/acceptance.md AFTER the latch (the
+//     protocol's own first action of a new task; tests/ stays writable)
+//     releases the latch, journaled as "new-task";
+//   BAD-signature guard — a final re-audit whose BAD set is unchanged
+//     (stale-buffer residue) neither refreshes a live latch's ts nor
+//     resurrects a released one (the takeover/TTL release stays durable).
+// =====================================================================
+
+// ---- T25: the new-task release key (and its pre-latch control) ----
+{
+  const root = newFixture("t25-newtask")
+  write(root, "tests/verification_log.md", "placeholder — no iter entries\n")
+  write(root, "tests/acceptance.md", "wave1 criteria\n")
+  const plugin = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: root })
+  await latchRed(plugin, "ses_t25", root)
+  const blocked = await tryWrite(plugin, root, "src/a.ts", "ses_t25")
+  rec(
+    "T25a pre-latch acceptance does NOT release (in-session teeth intact)",
+    typeof blocked === "string" && /GATE-BLOCKED/.test(blocked),
+    blocked === true ? "TEETH LOST — write landed" : "blocked"
+  )
+  // The session starts a NEW task per protocol: Step 1 rewrites the
+  // acceptance criteria (tests/ is writable under the latch). The 5ms gap
+  // models a real model-turn boundary: same-millisecond rewrites are a
+  // designed conservative boundary (floor(mtime) > latch.ts is strict, so
+  // a same-ms rewrite resolves to "no release" — teeth win the tie).
+  await new Promise((r) => setTimeout(r, 5))
+  write(root, "tests/acceptance.md", "wave2 criteria — new task begins\n")
+  const allowed = (await tryWrite(plugin, root, "src/b.ts", "ses_t25")) === true
+  const st25 = JSON.parse(readFileSync(path.join(root, ".vibeweaver", "audit-state.json"), "utf8")).roots[root]
+  const rel = (st25.redReleases || []).find((r) => r.reason === "new-task")
+  rec(
+    "T25b post-latch acceptance rewrite releases the latch in-session (journal: new-task)",
+    allowed && st25.red == null && !!rel,
+    allowed ? (rel ? `released, journaled by ${rel.by}` : "released but journal MISSING") : "deadlocked: " + JSON.stringify(st25.red)
+  )
+}
+
+// ---- T26: same-signature final re-audits never refresh/resurrect ----
+{
+  const root = newFixture("t26-samesig")
+  write(root, "tests/verification_log.md", "placeholder — no iter entries\n")
+  const plugin = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: root })
+  const emit = (type, props) => plugin.event({ event: { type, properties: props } })
+  await latchRed(plugin, "ses_t26", root)
+  // Age the latch 1h on disk and reload it into a fresh machine instance,
+  // so a ts refresh (Date.now()) is unambiguous even within one millisecond.
+  const sp = path.join(root, ".vibeweaver", "audit-state.json")
+  const st0 = JSON.parse(readFileSync(sp, "utf8"))
+  st0.roots[root].red.ts = Date.now() - 3_600_000
+  writeFileSync(sp, JSON.stringify(st0))
+  const plugin2 = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: root })
+  const ts0 = JSON.parse(readFileSync(sp, "utf8")).roots[root].red.ts
+  // idle on the RELOADED machine (it holds the aged latch); plugin1's
+  // in-memory state still has the fresh ts and would poison the comparison.
+  const emit2 = (type, props) => plugin2.event({ event: { type, properties: props } })
+  await emit2("session.idle", { sessionID: "ses_t26" })
+  const st1 = JSON.parse(readFileSync(sp, "utf8")).roots[root]
+  rec(
+    "T26a same-sig idle final audit does not refresh a live latch's ts (TTL not starved)",
+    !!st1.red && st1.red.ts === ts0,
+    st1.red ? (st1.red.ts === ts0 ? "ts preserved" : `ts refreshed ${ts0} -> ${st1.red.ts}`) : "latch vanished"
+  )
+  // A different session takes over; then the original session idles again.
+  await tryWrite(plugin2, root, "src/b.ts", "ses_t26_b")
+  await emit2("session.idle", { sessionID: "ses_t26" })
+  const st2 = JSON.parse(readFileSync(sp, "utf8")).roots[root]
+  rec(
+    "T26b same-sig idle final audit does not resurrect a released latch (treadmill dead)",
+    st2.red == null,
+    st2.red ? `RESURRECTED ts=${st2.red.ts}` : "release stayed durable"
+  )
+}
+
+// ---- T27: same-session DOC→CODE wave transition e2e ----
+{
+  const root = newFixture("t27-wavetransition")
+  write(root, "tests/verification_log.md", "placeholder — no iter entries\n")
+  const plugin = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: root })
+  const emit = (type, props) => plugin.event({ event: { type, properties: props } })
+  // wave1 completes (badly) -> final RED latch.
+  await latchRed(plugin, "ses_t27", root)
+  const blocked1 = await tryWrite(plugin, root, "src/conv.ts", "ses_t27")
+  rec("T27 wave1 latch blocks the next wave's source write", typeof blocked1 === "string" && /GATE-BLOCKED/.test(blocked1), blocked1 === true ? "TEETH LOST" : "blocked")
+  // wave2 starts per protocol: fresh acceptance.md (real-turn gap, see T25b),
+  // then the evidence wave.
+  await new Promise((r) => setTimeout(r, 5))
+  write(root, "tests/acceptance.md", "wave2 criteria\n")
+  const allowed = (await tryWrite(plugin, root, "src/conv.ts", "ses_t27")) === true
+  rec("T27 wave2 new-task key opens the source-write path in-session", allowed, allowed ? "DOC->CODE unblocked without takeover" : "deadlocked: " + blocked1)
+  // wave2 lands better evidence (A1/A2 clear) and re-emits the gate line:
+  // the signature CHANGES, so the final audit must honestly re-latch.
+  write(root, "tests/verification_log.md", "- iter 1 PASS: wave2 fix landed (evidence: tests/x.log)\n")
+  await emit("message.part.updated", { sessionID: "ses_t27", part: { id: "t2", type: "text", text: "[Verification Gate] Verifier: direct read | Loop executed: yes | Iterations: 1 | assert_artifacts.py: pass=13/fail=0 | covenant_recall: pass | memory_gate: pass | HARD-GATE-1: NO-TEST-NO-DONE=pass | HARD-GATE-2: SCRIPT-ONLY=pass" } })
+  await emit("session.idle", { sessionID: "ses_t27" })
+  const st27 = JSON.parse(readFileSync(path.join(root, ".vibeweaver", "audit-state.json"), "utf8")).roots[root]
+  const blocked2 = await tryWrite(plugin, root, "src/more.ts", "ses_t27")
+  rec(
+    "T27 wave2 final audit re-latches on a CHANGED bad signature (teeth return)",
+    !!st27.red && typeof blocked2 === "string" && /GATE-BLOCKED/.test(blocked2),
+    st27.red ? "re-latched on new signature" : "no re-latch: " + JSON.stringify(st27.red)
+  )
+}
+
 // =====================================================================
 // T24 — loop-guard noop-bash detection (echo-narration stop, 2026-09-28)
 // The reported failure mode: intent-narration loops where the model
diff --git a/tests/decisions.md b/tests/decisions.md
index 50dfe99..7c4eec3 100644
--- a/tests/decisions.md
+++ b/tests/decisions.md
@@ -70,3 +70,10 @@ options: (a) 字符路径维持 3× + 固定窗口 (b) 统一 4 份栏 + 超周
 chosen: (b) — 单一规则（任何"单一单元"重复都需 ≥4 份且含字母数字）消除两路径不一致；maxP=1024 ×4 份 ≈ 4KB 探测域，门控改看最近 2KB 防历史换行遮蔽
 why: 统一栏让误报/漏报语义可文档化（COMPLETION_GATE 一句话说清）；96KB 窗口使 640 行上限对 ≤50 字符/行现实代码成立（验收 #2 同步修正）
 revisit-if: 真实前端会话仍报误伤 — 再把单行/单元素栏抬到 5 份或加元素白名单
+
+## D-13.1 | 2026-10-02T17:40Z | wave13 iter 2
+trigger: latch 自释键设计选型（多波 DOC→CODE 死锁根因修复）
+options: (a) R1+B：BAD 签名守卫 + new-task acceptance 释放键 (b) R2：一个 gate marker 只许一次 final (c) B2：idle 时长衰减释放
+chosen: (a)
+why: R2 与 T22「GREEN 自解无需新 marker」既有契约冲突；B2 在长会话不可达；(a) 保留全部 T16-T23 语义，牙齿/留痕不变，键可达性由协议本身保证（新任务必先写 acceptance.md，tests/ 通道永不封锁）
+revisit-if: 出现同毫秒内 acceptance 重写需释放的真实场景，或签名碰撞导致漏锁的实报
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index eed0bae..870195d 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -363,10 +363,28 @@ function createAuditMachine({ directory, core, log, onDegenerate }) {
   //      (also reachable for object latches that lost their ts);
   //   2. a known DIFFERENT session touches the project → stale-session
   //      release (a latch must never outlive the session that earned it);
-  //   3. TTL expiry (redTtlHours, default 24; audit.json) as a backstop when
-  //      the same session keeps holding a live latch.
-  // Never releases a fresh latch of the CURRENT session (in-session teeth).
+  //   3. NEW TASK by the latching session itself (2026-10-02, multi-wave
+  //      DOC→CODE deadlock): tests/acceptance.md rewritten AFTER the latch
+  //      is the protocol's own first action of a new task — and tests/ is
+  //      writable under the latch, so the key is always reachable without
+  //      another session, a TTL wait, or VIBEWEAVER_AUDIT=off. Journaled
+  //      as "new-task"; the old wave's debt stays in tests/gate_audit.md
+  //      and the new wave's own final audit re-checks everything.
+  //   4. TTL expiry (redTtlHours, default 24; audit.json) as a backstop.
+  // Never releases a fresh latch of the CURRENT session without the
+  // new-task key (in-session teeth mid-wave).
   // Returns the release record or null. Never throws.
+  const acceptanceMtime = (root) => {
+    try {
+      // Floor to whole ms: mtimeMs carries sub-ms precision while latch.ts
+      // is a truncated Date.now() integer — an acceptance.md written in the
+      // SAME millisecond as the latch (1000.5 > 1000) must NOT count as
+      // post-latch. Same-ms ambiguity resolves to "no release" (teeth).
+      return Math.floor(statSync(path.join(root, "tests", "acceptance.md"), { throwIfNoEntry: false })?.mtimeMs ?? 0)
+    } catch {
+      return 0
+    }
+  }
   const releaseStale = (root, currentSessionID, via) => {
     try {
       const entry = state.roots[root]
@@ -382,9 +400,11 @@ function createAuditMachine({ directory, core, log, onDegenerate }) {
         ? "legacy-state"
         : cur && latch.sessionID !== cur
           ? "stale-session"
-          : age > ttlHours * 3_600_000
-            ? "ttl-expiry"
-            : null
+          : cur && latch.sessionID === cur && acceptanceMtime(root) > latch.ts
+            ? "new-task"
+            : age > ttlHours * 3_600_000
+              ? "ttl-expiry"
+              : null
       if (!reason) return null
       const rec = { ts: Date.now(), from: latch.sessionID || "unknown", bad: latch.bad, reason, via, by: cur || via }
       entry.red = null
@@ -466,10 +486,35 @@ function createAuditMachine({ directory, core, log, onDegenerate }) {
     } catch {
       /* report best-effort */
     }
-    if (phase === "final")
-      state.roots[root].red = audit.red
-        ? { sessionID, ts: Date.now(), bad: audit.bad }
-        : null
+    if (phase === "final") {
+      // BAD-signature guard (2026-10-02, multi-wave re-latch treadmill): a
+      // final audit scores the WHOLE session buffer, and in a multi-wave
+      // session that buffer keeps the previous wave's residue forever — so
+      // every idle re-audit of the SAME unfinished claim lands RED again,
+      // re-latching with a FRESH ts (starving the 24h TTL backstop) and
+      // resurrecting latches a takeover/TTL release had already cleared.
+      // Signature = the sorted ids of BAD checks: unchanged signature means
+      // stale-buffer re-audit, not a NEW completion failure → keep the
+      // current latch state (no new latch, no ts refresh). A CHANGED
+      // signature (new/gone violations — evidence genuinely moved) re-latches
+      // honestly; a GREEN final clears the latch AND the signature.
+      const badSig = audit.checks
+        .filter((c) => c.verdict === "BAD")
+        .map((c) => c.id)
+        .sort()
+        .join(",")
+      if (audit.red) {
+        if (!readLatch(state.roots[root]) && state.roots[root].lastRedSig !== badSig) {
+          state.roots[root].red = { sessionID, ts: Date.now(), bad: audit.bad }
+          state.roots[root].lastRedSig = badSig
+        }
+        // else: live latch (already debt-recorded) or unchanged signature —
+        // leave red and its original ts untouched.
+      } else {
+        state.roots[root].red = null
+        state.roots[root].lastRedSig = null
+      }
+    }
     state.roots[root].lastSession = sessionID
     flush()
     return { audit, report }
@@ -670,8 +715,8 @@ function createAuditMachine({ directory, core, log, onDegenerate }) {
     if (filePath && isTestDirPath(root, filePath)) return null
     const selfLatched = cur === latch.sessionID
     return selfLatched
-      ? "GATE-BLOCKED (vibeweaver-audit): YOUR session's mechanical audit is RED — read tests/gate_audit.md. To unblock: fix each [BAD] item (any test directory — tests/, dev/tests/, … — stays writable: repair the missing evidence and append `- audit-fix: …` entries to tests/verification_log.md), then re-emit a corrected [Verification Gate] line in your reply. The audit re-runs at every session idle and re-checks on every write; no human action is needed. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
-      : "GATE-BLOCKED (vibeweaver-audit): a mechanical RED latch for this project is still pending — read tests/gate_audit.md. Latches are scoped to the session that earned them and auto-release on a different session's first write/idle or after the red TTL (default 24h) — continuing your turn (any idle) will clear a stale latch automatically. Any test directory (tests/, dev/tests/, …) is writable right now. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
+      ? "GATE-BLOCKED (vibeweaver-audit): YOUR session's mechanical audit is RED — read tests/gate_audit.md. To unblock: fix each [BAD] item (any test directory — tests/, dev/tests/, … — stays writable: repair the missing evidence and append `- audit-fix: …` entries to tests/verification_log.md), then re-emit a corrected [Verification Gate] line in your reply. The audit re-runs at every session idle and re-checks on every write. Starting a NEW task in this session? Per protocol write tests/acceptance.md first (Step 1 — tests/ is writable right now): a post-latch acceptance rewrite auto-releases the latch on your next gated write (journaled as new-task) — no other session, no TTL wait, no VIBEWEAVER_AUDIT=off needed; the old wave's debt stays in tests/gate_audit.md and your new wave's own final audit re-checks everything. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
+      : "GATE-BLOCKED (vibeweaver-audit): a mechanical RED latch for this project is still pending — read tests/gate_audit.md. Latches are scoped to the session that earned them and auto-release on a different session's first write/idle, on the latching session's own new task (tests/acceptance.md rewritten after the latch), or after the red TTL (default 24h) — continuing your turn (any idle) will clear a stale latch automatically, and a stale-buffer re-audit with an unchanged failure signature cannot resurrect a released latch. Any test directory (tests/, dev/tests/, …) is writable right now. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
   }
 
   // Session-idle driver (v1 "session.idle"; v2 "session.status" idle).
```
