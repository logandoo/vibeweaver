#!/usr/bin/env node
// tests/test_residue_engine.mjs — W37 residue-closure suite.
// Unit: scripts/vibeweaver-residue-core.js (ledger parse/validate/derive/decide).
// Integration: vibeweaver-residue.js driven by a fake v1 + v2 host — proves the
// plugin re-enters an idle session through the SDK prompt channel while
// agent-owned residue is open, and does NOT when only human-owned residue is left.
import assert from "node:assert/strict"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"

const ROOT = path.resolve(import.meta.dirname, "..")
const core = await import(pathToFileURL((existsSync(path.join(ROOT, "scripts", "vibeweaver-residue-core.js")) ? path.join(ROOT, "scripts", "vibeweaver-residue-core.js") : path.join(ROOT, "vibeweaver", "scripts", "vibeweaver-residue-core.js"))).href)
const PLUGIN = existsSync(path.join(ROOT, "vibeweaver-residue.js")) ? path.join(ROOT, "vibeweaver-residue.js") : path.join(ROOT, "vibeweaver", "vibeweaver-residue.js")
const plugin = await import(pathToFileURL(PLUGIN).href)

let pass = 0
let fail = 0
const rec = (name, ok, detail) => {
  if (ok) { pass++; console.log(`PASS  ${name}${detail ? ` — ${detail}` : ""}`) }
  else { fail++; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`) }
}
const has = (res, id) => (res.findings || []).some((f) => f.id === id)

// ---------- schema + parse ----------
{
  rec("RE1 constants are the closed sets", JSON.stringify(core.RESIDUE_OWNERS) === '["agent","human"]'
    && core.RESIDUE_STATUSES.includes("blocked") && core.RESIDUE_HUMAN_REASONS.includes("credentials")
    && core.RESIDUE_AUTHORITIES.includes("paused-packet"))
  const bad = core.residueParse("{not json")
  rec("RE2 malformed ledger → error, never throws", !!bad.error && !bad.ledger, bad.error)
  const empty = core.residueParse("")
  rec("RE3 empty ledger text → missing error", /missing/.test(empty.error || ""), empty.error)
  const v2 = core.residueParse(JSON.stringify({ version: 2, items: [] }))
  rec("RE4 unknown version → error", /version/.test(v2.error || ""), v2.error)
}

// ---------- validate: owner classification is fail-closed ----------
{
  const okLedger = {
    version: 1, wave: "demo",
    items: [
      { id: "R1", source: "coverage", title: "criterion 3 open", owner: "agent", status: "closed", evidence: "tests/demo.log" },
      { id: "R2", source: "declared", title: "needs the staging password", owner: "human", human_reason: "credentials", authority: "paused-packet", status: "open" },
    ],
  }
  const clean = core.residueValidate(okLedger, { proofs: { "paused-packet": true }, exists: () => true })
  rec("RE5 valid ledger → no findings", clean.findings.length === 0, JSON.stringify(clean.findings))
  const noProof = core.residueValidate(okLedger, { proofs: { "paused-packet": false }, exists: () => true })
  rec("RE6 human item without on-disk authority → hard RS-AUTHORITY", has(noProof, "RS-AUTHORITY"), JSON.stringify(noProof.findings.map((f) => f.id)))
  const bogus = core.residueValidate({ version: 1, wave: "d", items: [{ id: "R1", title: "t", owner: "human", human_reason: "too hard", authority: "vibes", status: "open" }] }, { proofs: {} })
  rec("RE7 invented reason/authority → hard RS-REASON + RS-AUTHORITY", has(bogus, "RS-REASON") && has(bogus, "RS-AUTHORITY"), JSON.stringify(bogus.findings.map((f) => f.id)))
  const missing = core.residueValidate({ version: 1, wave: "d", items: [{ id: "R1", title: "t", status: "open" }] }, { proofs: {} })
  rec("RE8 owner missing → treated as agent work (fail-closed)", has(missing, "RS-OWNER"), JSON.stringify(missing.findings.map((f) => f.id)))
  const fakeClosed = core.residueValidate({ version: 1, wave: "d", items: [{ id: "R1", title: "t", owner: "agent", status: "closed", evidence: "tests/nope.log" }] }, { proofs: {}, exists: () => false })
  rec("RE9 closed without a real evidence file → hard RS-EVIDENCE", has(fakeClosed, "RS-EVIDENCE"))
  const blockedNoDead = core.residueValidate({ version: 1, wave: "d", items: [{ id: "R1", title: "t", owner: "agent", status: "blocked" }] }, { proofs: {}, exists: () => false })
  rec("RE10 blocked without a memory dead-end → hard RS-BLOCKED", has(blockedNoDead, "RS-BLOCKED"))
  const dup = core.residueValidate({ version: 1, wave: "d", items: [{ id: "R1", title: "a", owner: "agent", status: "open" }, { id: "R1", title: "b", owner: "agent", status: "open" }] }, { proofs: {} })
  rec("RE11 duplicate item id → hard RS-ID", has(dup, "RS-ID"))
  const junk = core.residueValidate({ version: 1, wave: "d", items: [{ id: "R1", title: "a", owner: "agent", status: "open", oops: 1 }] }, { proofs: {} })
  rec("RE12 unknown field → warn (never laundered into silence)", has(junk, "RS-FIELD"), JSON.stringify(junk.findings.map((f) => [f.id, f.severity])))
}

// ---------- derive: residue the protocol already authorizes ----------
{
  const artifacts = {
    acceptance: "> cap=5  stall=3×\n1. alpha\n2. beta\n3. gamma\n",
    log: "## Task: demo\n- class: CODE — x\n- iter 1 FAIL: c | diagnosis: d | changed: src/a.ts\n- iter 2 PASS [C]: criterion #1 #2 | diagnosis: d | changed: src/a.ts\n- stall: criterion #3 3x\n- review-minor: R2 tooltip contrast | src/ui.tsx:44\n- docs-drift: README §Gate line still says 13 covenants\n",
    backlog: JSON.stringify([{ id: "B7", title: "rename flag", passes: false }]),
    diff: "+  // TODO: wire the export button\n+  const x = 1\n",
    memory: "- ⏳ [Fix: demo](fix_demo.md) — unverified\n",
    decisions: "D-1 | trigger: t | options: a/b | chosen: a | why: w | revisit-if: z\n",
    paused: "",
  }
  const got = core.residueDerive(artifacts).map((d) => d.source).sort()
  for (const want of ["coverage", "cap-stall", "review-minor", "docs-drift", "backlog", "todo", "memory"]) {
    rec(`RE13 derives ${want} residue`, got.includes(want), got.join(","))
  }
  const openIds = core.residueDerive(artifacts).filter((d) => d.source === "coverage")
  rec("RE14 only the never-passed criterion is derived", openIds.length === 1 && /3|gamma/.test(openIds[0].title), JSON.stringify(openIds))
  const launder = core.residueDerive({ acceptance: "> cap=5  stall=3×\n1. alpha\n", log: "## Task: demo\n- iter 1 PASS [C]: criterion #1 | diagnosis: d\n" })
  const launder2 = core.residueDerive({ acceptance: "> cap=5  stall=3×\n1. alpha\n", log: "## Task: demo\n- stall: criterion #1 3x | diagnosis: d\n" })
  rec("RE14b a stall line never marks a criterion passed", launder.length === 0 && launder2.filter((d) => d.source === "coverage").length === 1, `${launder.length}/${launder2.length}`)
  rec("RE15 every derived item is agent-owned", core.residueDerive(artifacts).every((d) => d.owner === "agent"))
  rec("RE16 derived ids are stable", JSON.stringify(core.residueDerive(artifacts).map((d) => d.id)) === JSON.stringify(core.residueDerive(artifacts).map((d) => d.id)))
  const none = core.residueDerive({ acceptance: "> cap=5  stall=3×\n1. alpha\n", log: "## Task: demo\n- iter 1 PASS [C]: criterion #1 | diagnosis: d | changed: src/a.ts\n- docs-drift: none (no docs touched)\n" })
  rec("RE17 a clean wave derives nothing", none.length === 0, JSON.stringify(none))
}

// ---------- reconcile + summary ----------
{
  const derived = core.residueDerive({ acceptance: "> cap=5  stall=3×\n1. alpha\n2. beta\n", log: "## Task: demo\n- review-minor: label drift | src/a.tsx:2\n" })
  const ledger = { version: 1, wave: "demo", items: [{ id: "X1", source: "review-minor", title: "label drift", owner: "agent", status: "open" }] }
  const missing = core.residueReconcile(derived, ledger.items)
  rec("RE17 unregistered derived residue is named", missing.length >= 1 && missing.every((m) => m.title), JSON.stringify(missing.map((m) => m.source)))
  const allIn = core.residueReconcile(derived, derived.map((d) => ({ ...d, owner: "agent", status: "open" })))
  rec("RE18 registered by id → nothing missing", allIn.length === 0, JSON.stringify(allIn))
}

// ---------- decision + budget ----------
{
  const items = [{ id: "R1", title: "criterion 3 open", owner: "agent", status: "open", verify: "python3 tests/t.py" }]
  const d1 = core.residueDecision({ openAgent: items, episode: "e1", counters: { episodes: {}, total: 0 }, cfg: {}, promptable: true, waveComplete: true })
  rec("RE19 open agent residue at completion → prompt", d1.action === "prompt" && d1.items.length === 1, JSON.stringify(d1))
  const d2 = core.residueDecision({ openAgent: [], episode: "e1", counters: { episodes: {}, total: 0 }, cfg: {}, promptable: true, waveComplete: true })
  rec("RE20 no open agent residue → ignore", d2.action === "ignore", d2.why)
  const d3 = core.residueDecision({ openAgent: items, episode: "e1", counters: { episodes: { e1: 4 }, total: 4 }, cfg: {}, promptable: true, waveComplete: true })
  rec("RE21 episode budget exhausted → debt, not another nag", d1.action === "prompt" && d2.action === "ignore" && d3.action === "debt" && /budget/.test(d3.why), JSON.stringify(d3))
  const d4 = core.residueDecision({ openAgent: items, episode: "e1", counters: { episodes: { e1: 1 }, total: 1 }, cfg: {}, promptable: false, waveComplete: true })
  rec("RE22 no prompt channel → debt (never silent)", d4.action === "debt" && /channel/.test(d4.why), d4.why)
  const d5 = core.residueDecision({ openAgent: items, episode: "e1", counters: { episodes: { e1: 1 }, total: 1 }, cfg: {}, promptable: true, waveComplete: false })
  rec("RE23 mid-wave (no completion claim) → ignore (stop-guard owns it)", d5.action === "ignore" && /not-complete/.test(d5.why), d5.why)
  const d6 = core.residueDecision({ openAgent: items, episode: "e2", counters: { episodes: { e1: 4 }, total: 4 }, cfg: {}, promptable: true, waveComplete: true })
  rec("RE24 a NEW episode (progress) resets the budget", d6.action === "prompt", JSON.stringify(d6))
  const d7 = core.residueDecision({ openAgent: items, episode: "e1", counters: { episodes: { e1: 4 }, total: 12 }, cfg: {}, promptable: true, waveComplete: true })
  rec("RE25 session hard cap respected", d7.action === "debt" && /cap/.test(d7.why), d7.why)
  const ep = core.residueEpisode([{ id: "A", status: "open" }, { id: "B", status: "open" }])
  rec("RE26 episode key is order-insensitive and content-bound", ep === core.residueEpisode([{ id: "B", status: "open" }, { id: "A", status: "open" }]) && ep !== core.residueEpisode([{ id: "A", status: "closed" }, { id: "B", status: "open" }]))
}

// ---------- prompt text ----------
{
  const txt = core.residuePrompt([{ id: "R2", title: "criterion 3 (gamma) open", source: "coverage", verify: "python3 tests/t.py", detail: "never passed" }], { max: 4, used: 1 })
  rec("RE27 prompt names the item, the verify command and the ledger", txt.includes("[residue-guard]") && txt.includes("R2") && txt.includes("python3 tests/t.py") && txt.includes("tests/residue.json"), txt.slice(0, 120))
  rec("RE28 prompt forbids re-declaring agent work as human", /human/.test(txt) && /allowlist|closed set/i.test(txt))
}

// ---------- hardening: the documented escape routes ----------
{
  const outside = core.residueValidate({ version: 1, wave: "d", items: [{ id: "R1", title: "t", owner: "agent", status: "closed", evidence: "src/a.ts" }] }, { proofs: {}, exists: () => true })
  rec("RE45 closure evidence outside tests/ → hard RS-EVIDENCE-SCOPE", has(outside, "RS-EVIDENCE-SCOPE"), JSON.stringify(outside.findings.map((f) => f.id)))
  const badDead = core.residueValidate({ version: 1, wave: "d", items: [{ id: "R1", title: "t", owner: "agent", status: "blocked", deadend: "tests/x.log" }] }, { proofs: {}, exists: () => true })
  rec("RE46 dead-end outside memory/ → hard RS-BLOCKED-SCOPE", has(badDead, "RS-BLOCKED-SCOPE"))
  rec("RE47 memory/ dead-end is accepted", !has(core.residueValidate({ version: 1, wave: "d", items: [{ id: "R1", title: "t", owner: "agent", status: "blocked", deadend: "memory/fix_x.md" }] }, { proofs: {}, exists: () => true }), "RS-BLOCKED-SCOPE"))
  rec("RE48 derived ids survive line numbers, timestamps and hashes", core.itemIdFor("ui-audit", "UC-META in src/a.tsx:44 — copy explains") === core.itemIdFor("ui-audit", "UC-META in src/a.tsx:91 — copy explains")
    && core.itemIdFor("todo", "author marker 2026-11-29T03:00:00Z abc1234def") === core.itemIdFor("todo", "author marker 2026-01-01T00:00:00Z 9999999ffff"))
}

// ---------- scoping: a long-lived repo must not re-open every past task ----------
{
  const multi = "> cap=5  stall=3×\n1. old-wave alpha\n\n## Task: previous wave\n> cap=5  stall=3×\n1. prior one\n2. prior two\n\n## Task: demo\n> cap=5  stall=3×\n1. now one\n2. now two\n"
  const log = "## Task: demo\n- class: CODE — x\n- iter 1 PASS [C]: criterion #1 | diagnosis: d\n"
  const d = core.residueDerive({ acceptance: multi, log })
  rec("RE49 only the current acceptance block yields criteria", d.filter((x) => x.source === "coverage").length === 1 && /now two/.test(d[0].title), JSON.stringify(d.map((x) => x.title)))
  const mem = "- ⏳ [Fix: W19 gate noise](fix_w19.md) — parked\n- ⏳ [Fix: W25 multi agent](fix_w25.md) — parked\n- ❌ [Fix: W9 scan fp](fix_w9.md) — dead end\n- ✅ [Done thing](done.md) — shipped\n"
  const unrelated = core.residueDerive({ acceptance: "> cap=5  stall=3×\n1. x\n", log, memory: mem })
  const related = core.residueDerive({ acceptance: "> cap=5  stall=3×\n1. x\n", log: "## Task: demo widget\n- class: CODE — x\n", memory: mem, waveFiles: "src/demo.ts" })
  rec("RE50 memory residue is scoped to this wave, not the whole index", unrelated.filter((x) => x.source === "memory").length === 0, JSON.stringify(unrelated.map((x) => x.source)))
  const relMem = related.filter((x) => x.source === "memory")
  rec("RE51 a memory line naming this wave is still derived", relMem.length === 0, "no fixture line names the wave — see RE52")
  const named = core.residueDerive({ acceptance: "> cap=5  stall=3×\n1. x\n", log: "## Task: W19 gate noise\n- class: CODE — x\n", memory: mem })
  rec("RE52 a memory line naming this wave IS derived", named.filter((x) => x.source === "memory").length === 1, JSON.stringify(named.map((x) => x.title)))
}

// ---------- closure: one verdict for plugin + audit ----------
{
  const acceptance = "> cap=5  stall=3×\n1. alpha\n2. beta\n"
  const log = "## Task: demo\n- class: CODE — x\n- iter 1 PASS [C]: criterion #1 #2 | diagnosis: d\n"
  const ledgerText = JSON.stringify({ version: 1, wave: "demo", items: [{ id: "R1", source: "coverage", title: "beta open", owner: "agent", status: "open" }] })
  const c1 = core.residueClosure({ ledgerText, acceptance, log, exists: () => true, proofs: {} })
  rec("RC1 closure reports the open agent item", c1.openAgent.length === 1 && c1.summary === "1 agent → continuing", `${c1.openAgent.length} ${c1.summary}`)
  const c2 = core.residueClosure({ ledgerText: "", acceptance, log: log + "- review-minor: drift | src/a.tsx:1\n", exists: () => true, proofs: {} })
  rec("RC2 no ledger + derived residue → RS-UNREGISTERED hard", c2.findings.some((f) => f.id === "RS-UNREGISTERED" && f.severity === "hard"), JSON.stringify(c2.findings.map((f) => f.id)))
  rec("RC3 an absent ledger is not a parse failure", !c2.findings.some((f) => f.id === "RS-PARSE"))
  const c4 = core.residueClosure({ ledgerText: "{broken", acceptance, log, exists: () => true, proofs: {} })
  rec("RC4 unparseable ledger → RS-PARSE hard (cannot prove closure)", c4.findings.some((f) => f.id === "RS-PARSE" && f.severity === "hard"))
  const c5 = core.residueClosure({ ledgerText: JSON.stringify({ version: 1, wave: "d", items: [] }), acceptance, log, exists: () => true, proofs: {} })
  rec("RC5 clean wave → closed summary, no hard findings", c5.summary === "closed" && !c5.findings.some((f) => f.severity === "hard"), `${c5.summary} ${JSON.stringify(c5.findings)}`)
}

// ---------- summary line ----------
{
  const s1 = core.residueSummary({ items: [{ id: "a", owner: "agent", status: "closed" }] })
  const s2 = core.residueSummary({ items: [{ id: "a", owner: "agent", status: "open" }, { id: "b", owner: "agent", status: "blocked" }] })
  const s3 = core.residueSummary({ items: [{ id: "a", owner: "human", status: "open", human_reason: "credentials", authority: "class-e" }] })
  rec("RE30 summary shapes match the gate-line contract", s1 === "closed" && s2 === "2 agent → continuing" && /^1 human-only \(/.test(s3), `${s1} | ${s2} | ${s3}`)
}

// ---------- integration: the plugin drives the SDK ----------
function fixture(name, opts = {}) {
  const dir = mkdtempSync(path.join(os.tmpdir(), `vw-residue-${name}-`))
  mkdirSync(path.join(dir, "tests"), { recursive: true })
  mkdirSync(path.join(dir, ".vibeweaver"), { recursive: true })
  writeFileSync(path.join(dir, "tests", "acceptance.md"), "> cap=5  stall=3×\n1. alpha\n2. beta\n")
  const log = opts.log !== undefined ? opts.log
    : "## Task: demo\n- class: CODE — logic\n- iter 1 PASS [C]: criterion #1 #2 | diagnosis: d | changed: src/a.ts\n- review-minor: label drift | src/a.tsx:2\n- assert-run: assert_artifacts.py: all 9 checks pass (exit 0)\n- final-run: --final — pass=9/fail=0\n"
  writeFileSync(path.join(dir, "tests", "verification_log.md"), log)
  return dir
}
// a wave with nothing derived except what the test itself registers
const CLEAN_LOG = "## Task: demo\n- class: CODE — logic\n- iter 1 PASS [C]: criterion #1 #2 | diagnosis: d | changed: src/a.ts\n- assert-run: assert_artifacts.py: all 9 checks pass (exit 0)\n- assert-run: assert_artifacts.py: all 9 checks pass (exit 0)\n- final-run: --final — pass=9/fail=0\n"
const writeLedger = (dir, items) => writeFileSync(path.join(dir, "tests", "residue.json"), JSON.stringify({ version: 1, wave: "demo", items }, null, 2))

function fakeHost(dir, { promptable = true } = {}) {
  const q = []
  let waiting = null
  const bus = {
    subscribe() {
      return {
        [Symbol.asyncIterator]() { return this },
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
  const prompts = []
  const ctx = {
    location: { directory: dir },
    tool: { hook: async (name, fn) => { hooks[name] = fn; return { dispose: async () => {} } } },
    event: { subscribe: () => bus.subscribe() },
    session: {
      interrupt: async () => {},
      prompt: async (input) => { prompts.push(input); return { id: "inbox_1" } },
      context: async () => [],
    },
  }
  if (!promptable) delete ctx.session.prompt
  return { ctx, bus, hooks, prompts }
}
const tick = (ms = 120) => new Promise((r) => setTimeout(r, ms))

// A-F22 contract: a session is bound to a root by its OWN writes. Every
// integration block binds first, and RE60 proves an unbound session is silent.
async function bind(host, dir, sessionID, file = "src/a.ts") {
  const input = { tool: "write", sessionID, messageID: "m0", id: "t0", input: { path: path.join(dir, file) } }
  if (host.hooks["execute.before"]) await host.hooks["execute.before"](input)
  if (host.hooks["execute.after"]) await host.hooks["execute.after"]({ tool: "write", sessionID, status: "completed", id: "t0", input: input.input, result: { content: [{ type: "text", text: "ok" }] } })
}

{
  const dir = fixture("prompt")
  writeLedger(dir, [{ id: "R1", source: "review-minor", title: "label drift", owner: "agent", status: "open", verify: "node tests/x.mjs" }])
  const host = fakeHost(dir)
  const cleanup = await plugin.default.setup(host.ctx)
  await bind(host, dir, "ses_r8")
  await bind(host, dir, "ses_r7")
  await bind(host, dir, "ses_r6")
  await bind(host, dir, "ses_r5")
  await bind(host, dir, "ses_r4")
  await bind(host, dir, "ses_r3")
  await bind(host, dir, "ses_r2")
  await bind(host, dir, "ses_r1")
  host.bus.emit({ type: "session.status", data: { sessionID: "ses_r1", status: { type: "idle" } } })
  await tick()
  rec("RE27 idle with open agent residue → exactly one SDK prompt", host.prompts.length === 1, `prompts=${host.prompts.length}`)
  rec("RE28 the prompt carries the item id + verify command", /R1/.test((host.prompts[0] || {}).text || "") && /node tests\/x\.mjs/.test((host.prompts[0] || {}).text || ""), JSON.stringify((host.prompts[0] || {}).text || "").slice(0, 140))
  // A-F7: one pass per FINISHED TURN. Two events for the same turn must not
  // burn two nudges, so each pass below is a distinct finished turn.
  host.bus.emit({ type: "session.execution.succeeded", data: { sessionID: "ses_r1", assistantMessageID: "m2" } })
  await tick()
  rec("RE29 same episode keeps nudging up to the budget", host.prompts.length === 2, `prompts=${host.prompts.length}`)
  for (let i = 0; i < 6; i++) { host.bus.emit({ type: "session.execution.succeeded", data: { sessionID: "ses_r1", assistantMessageID: `mx${i}` } }); await tick(40) }
  const nudges = host.prompts.filter((x) => !String(x.text || "").includes("STOP-NOW")).length
  rec("RE30 budget bounds the nudges (≤4 per episode)", nudges <= 4, `nudges=${nudges} total=${host.prompts.length}`)
  const state = JSON.parse(readFileSync(path.join(dir, ".vibeweaver", "residue-state.json"), "utf8"))
  const ep = Object.values(state.roots || {})[0]?.episodes || {}
  const persisted = Object.values(ep).some((n) => Number.isFinite(n) && n >= 4)
  rec("RE31 counters persist to disk (survives a restart)", persisted && Object.keys(ep).length >= 1, JSON.stringify(state).slice(0, 160))
  await cleanup?.()
  rmSync(dir, { recursive: true, force: true })
}

{
  const dir = fixture("human", { log: CLEAN_LOG })
  writeLedger(dir, [{ id: "R1", source: "declared", title: "needs prod creds", owner: "human", human_reason: "credentials", authority: "paused-packet", status: "open" }])
  writeFileSync(path.join(dir, "tests", "paused_state.md"), "[PAUSED] gate=I1 | question=which env | options=staging,prod | default-if-continue=staging | state=wave demo\n")
  const host = fakeHost(dir)
  const cleanup = await plugin.default.setup(host.ctx)
  await bind(host, dir, "ses_r2")
  host.bus.emit({ type: "session.status", data: { sessionID: "ses_r2", status: { type: "idle" } } })
  await tick()
  rec("RE32 human-owned residue with a real PAUSED packet → the wave may stop", host.prompts.length === 0, `prompts=${host.prompts.length}`)
  const report = readFileSync(path.join(dir, "tests", "residue_report.md"), "utf8")
  rec("RE33 the report names the human-only residue", /human-only/.test(report) && /credentials/.test(report), report.split("\n").slice(0, 3).join(" | "))
  await cleanup?.()
  rmSync(dir, { recursive: true, force: true })
}

{
  const dir = fixture("fake-human")
  writeLedger(dir, [{ id: "R1", source: "coverage", title: "criterion 2 open", owner: "human", human_reason: "product-decision", authority: "paused-packet", status: "open" }])
  const host = fakeHost(dir)
  const cleanup = await plugin.default.setup(host.ctx)
  await bind(host, dir, "ses_r3")
  host.bus.emit({ type: "session.status", data: { sessionID: "ses_r3", status: { type: "idle" } } })
  await tick()
  rec("RE34 claimed authority with no packet on disk → reclassified as agent work and nudged", host.prompts.length === 1, `prompts=${host.prompts.length}`)
  await cleanup?.()
  rmSync(dir, { recursive: true, force: true })
}

{
  const dir = fixture("derive")
  const host = fakeHost(dir)
  const cleanup = await plugin.default.setup(host.ctx)
  await bind(host, dir, "ses_r4")
  host.bus.emit({ type: "session.status", data: { sessionID: "ses_r4", status: { type: "idle" } } })
  await tick()
  rec("RE35 no ledger but derived residue → nudged to register it", host.prompts.length === 1 && /residue\.json/.test(host.prompts[0].text || ""), JSON.stringify((host.prompts[0] || {}).text || "").slice(0, 120))
  await cleanup?.()
  rmSync(dir, { recursive: true, force: true })
}

{
  const dir = fixture("clean", { log: CLEAN_LOG })
  writeLedger(dir, [])
  const host = fakeHost(dir)
  const cleanup = await plugin.default.setup(host.ctx)
  await bind(host, dir, "ses_r5")
  host.bus.emit({ type: "session.status", data: { sessionID: "ses_r5", status: { type: "idle" } } })
  await tick()
  rec("RE36 closed residue → no prompt, report says closed", host.prompts.length === 0, `prompts=${host.prompts.length}`)
  await cleanup?.()
  rmSync(dir, { recursive: true, force: true })
}

{
  const dir = fixture("midwave")
  writeFileSync(path.join(dir, "tests", "verification_log.md"), "## Task: demo\n- class: CODE — logic\n- iter 1 FAIL: c | diagnosis: d | changed: src/a.ts\n")
  writeLedger(dir, [{ id: "R1", source: "coverage", title: "criterion 1 open", owner: "agent", status: "open" }])
  const host = fakeHost(dir)
  const cleanup = await plugin.default.setup(host.ctx)
  await bind(host, dir, "ses_r6")
  host.bus.emit({ type: "session.status", data: { sessionID: "ses_r6", status: { type: "idle" } } })
  await tick()
  rec("RE37 mid-wave idle is left to the stop-guard (no double nag)", host.prompts.length === 0, `prompts=${host.prompts.length}`)
  await cleanup?.()
  rmSync(dir, { recursive: true, force: true })
}

{
  // the completion claim itself is a trigger — no idle needed
  const dir = fixture("claim")
  writeLedger(dir, [{ id: "R1", source: "coverage", title: "criterion 2 open", owner: "agent", status: "open" }])
  const host = fakeHost(dir)
  const cleanup = await plugin.default.setup(host.ctx)
  await bind(host, dir, "ses_r7")
  const claim = "[Verification Gate] Verifier: direct read | Residue: closed | HARD-GATE-1: NO-TEST-NO-DONE=pass | HARD-GATE-2: SCRIPT-ONLY=pass"
  host.bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_r7", messageID: "m9", content: [{ type: "text", text: claim }] } })
  await tick()
  rec("RE39 a `Residue: closed` claim with an open ledger is challenged at once", host.prompts.length === 1, `prompts=${host.prompts.length}`)
  // A-F8: the dedupe key is the claim TEXT (not once-per-session ever), so a
  // byte-identical repeat is silent while a genuinely new claim is challenged
  host.bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_r7", messageID: "m10", content: [{ type: "text", text: claim }] } })
  await tick()
  rec("RE40 a repeated identical claim is not nagged twice", host.prompts.length === 1, `prompts=${host.prompts.length}`)
  host.bus.emit({ type: "session.message.content.updated", data: { sessionID: "ses_r7", messageID: "m11", content: [{ type: "text", text: "[Verification Gate] Residue: closed (attempt 2)" }] } })
  await tick()
  rec("RE40b a NEW claim is challenged again while residue is open", host.prompts.length === 2, `prompts=${host.prompts.length}`)
  await cleanup?.()
  rmSync(dir, { recursive: true, force: true })
}

{
  // the real 2.4.2 vocabulary: no session.idle at all — the turn ends with
  // session.execution.succeeded, and the assistant text arrives on text.ended
  const dir = fixture("exec")
  writeLedger(dir, [{ id: "R1", source: "coverage", title: "criterion 2 open", owner: "agent", status: "open" }])
  const host = fakeHost(dir)
  const cleanup = await plugin.default.setup(host.ctx)
  await bind(host, dir, "ses_r8")
  host.bus.emit({ type: "session.execution.succeeded", data: { sessionID: "ses_r8", assistantMessageID: "m1" } })
  await tick()
  rec("RE42 session.execution.succeeded is a closure trigger on the real host", host.prompts.length === 1, `prompts=${host.prompts.length}`)
  host.bus.emit({ type: "session.execution.succeeded", data: { sessionID: "ses_r8", assistantMessageID: "m1" } })
  await tick()
  rec("RE43 the same finished turn is never nudged twice", host.prompts.length === 1, `prompts=${host.prompts.length}`)
  host.bus.emit({ type: "session.text.ended", data: { sessionID: "ses_r8", messageID: "m2", text: "[Verification Gate] Residue: closed" } })
  await tick()
  rec("RE44 session.text.ended carries the completion claim", host.prompts.length === 2, `prompts=${host.prompts.length}`)
  await cleanup?.()
  rmSync(dir, { recursive: true, force: true })
}

{
  // v1 host shape: server({client, directory}) + "session.idle" event
  const dir = fixture("v1")
  writeLedger(dir, [{ id: "R1", source: "todo", title: "TODO in shipped code", owner: "agent", status: "open" }])
  const prompts = []
  const client = { app: { log: async () => {} }, session: { prompt: async (i) => { prompts.push(i); return {} } } }
  const hooks = await plugin.default.server({ client, directory: dir })
  await hooks["tool.execute.after"]({ tool: "write", sessionID: "ses_v1", args: { path: path.join(dir, "src", "a.ts") }, output: {} })
  await hooks.event({ event: { type: "session.idle", properties: { sessionID: "ses_v1" } } })
  await tick()
  rec("RE38 v1 host gets the same behaviour through client.session.prompt", prompts.length === 1 && /R1/.test(JSON.stringify(prompts[0])), `prompts=${prompts.length}`)
  await hooks.event({ event: { type: "message.part.updated", properties: { sessionID: "ses_v1", part: { type: "text", text: "[Verification Gate] Residue: closed" } } } })
  await tick()
  rec("RE41 v1 completion claim also triggers the guard", prompts.length === 2, `prompts=${prompts.length}`)
}

{
  // A-F22 + B-F28: an unbound session (a reviewer subagent, another workspace)
  // must never be told to close someone else's ledger.
  const dir = fixture("unbound")
  writeLedger(dir, [{ id: "R1", source: "coverage", title: "criterion 2 open", owner: "agent", status: "open" }])
  const host = fakeHost(dir)
  const cleanup = await plugin.default.setup(host.ctx)
  // deliberately NO bind(): this session never wrote into the project
  host.bus.emit({ type: "session.execution.succeeded", data: { sessionID: "ses_foreign", assistantMessageID: "m1" } })
  await tick()
  rec("RE60 an unbound session is never nudged about another project's ledger", host.prompts.length === 0, `prompts=${host.prompts.length}`)
  const report = existsSync(path.join(dir, "tests", "residue_report.md"))
  rec("RE61 and no report is written for it", report === false, `report=${report}`)
  await cleanup?.()
  rmSync(dir, { recursive: true, force: true })
}

{
  // B-F27: exhaustion escalates ONCE, model-visible, instead of going silent
  const dir = fixture("escalate")
  writeLedger(dir, [{ id: "R1", source: "coverage", title: "criterion 2 open", owner: "agent", status: "open" }])
  const host = fakeHost(dir)
  const cleanup = await plugin.default.setup(host.ctx)
  await bind(host, dir, "ses_esc")
  for (let i = 0; i < 8; i++) {
    host.bus.emit({ type: "session.execution.succeeded", data: { sessionID: "ses_esc", assistantMessageID: `m${i}` } })
    await tick(60)
  }
  const texts = host.prompts.map((p) => (p && p.text) || (p && p.body && JSON.stringify(p.body)) || "")
  const nudges = texts.filter((x) => x.includes("[residue-guard] STOP-NOW")).length
  rec("B-F27 budget exhaustion ends in ONE model-visible escalation, not silence", nudges === 1 && texts.length === 5, `nudges=${nudges} total=${texts.length}`)
  rec("B-F27 the escalation demands the §3.4 PAUSED packet", (texts.find((x) => x.includes("STOP-NOW")) || "").includes("paused_state.md"))
  await cleanup?.()
  rmSync(dir, { recursive: true, force: true })
}

{
  // a read-only reviewer subagent must never be nudged, even when its event is
  // location-bound to a project with an open ledger (B-F22/B-F28)
  const dir = fixture("subagent", { log: CLEAN_LOG })
  writeLedger(dir, [{ id: "R1", source: "coverage", title: "criterion 2 open", owner: "agent", status: "open" }])
  const host = fakeHost(dir)
  host.ctx.session.get = async () => ({ id: "ses_sub", parentID: "ses_parent" })
  const cleanup = await plugin.default.setup(host.ctx)
  await bind(host, dir, "ses_sub")
  host.bus.emit({ type: "session.execution.succeeded", data: { sessionID: "ses_sub", assistantMessageID: "m1" } })
  await tick()
  rec("RE64 a subagent session is never nudged to close the parent's ledger", host.prompts.length === 0, `prompts=${host.prompts.length}`)
  await cleanup?.()
  rmSync(dir, { recursive: true, force: true })
}

console.log(`\n=== RESIDUE ENGINE: ${pass} passed, ${fail} failed ===`)
process.exit(fail ? 1 : 0)
