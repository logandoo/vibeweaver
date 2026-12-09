// vibeweaver residue core — the closure ledger (pure, no I/O).
//
// WHY: the contract authorizes exits that name a leftover instead of closing it
// ([Coverage] unchecked · deferred review Minors · docs-drift · ⏳/❌ memory ·
// cap/stall · TODO · backlog). Naming used to be the requirement, so waves
// closed GREEN with agent-actionable work lying around. This module makes the
// residue machine-checked: every item has an OWNER, only `agent` items may be
// closed by the agent, and the plugin keeps the session running until none is
// left. `human` is a claim, so it needs a closed-allowlist reason AND a proof
// re-read from disk; unknown, missing or unverifiable ⇒ agent work (fail-closed).

export const RESIDUE_SCHEMA_VERSION = 1
export const RESIDUE_OWNERS = ["agent", "human"]
export const RESIDUE_STATUSES = ["open", "closed", "blocked"]
export const RESIDUE_SOURCES = ["coverage", "docs-drift", "review-minor", "memory", "cap-stall", "todo", "backlog", "ui-audit", "preexisting", "declared"]
export const RESIDUE_HUMAN_REASONS = ["credentials", "external-account", "destructive", "prod-deploy", "payment-legal", "product-decision", "physical-hardware", "third-party-access"]
export const RESIDUE_AUTHORITIES = ["paused-packet", "class-e", "permission-deny"]

const ITEM_FIELDS = new Set(["id", "source", "title", "detail", "owner", "human_reason", "authority", "verify", "status", "evidence", "deadend", "note", "priority"])
const DEFAULTS = { maxPerEpisode: 4, sessionCap: 12, stallEpisodes: 2 }

const S = (v) => (typeof v === "string" ? v : v === null || v === undefined ? "" : String(v))
const norm = (v) => S(v).toLowerCase().replace(/[^a-z0-9\u3000-\u9fff]+/g, " ").trim()

function hash8(s) {
  let h = 2166136261
  const t = String(s)
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(16).padStart(8, "0").slice(0, 8)
}

// ---------------- parse ----------------

export function residueParse(text) {
  const raw = S(text)
  if (!raw.trim()) return { ledger: null, error: "missing ledger file (tests/residue.json)" }
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch (e) {
    return { ledger: null, error: `invalid JSON: ${e.message}` }
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { ledger: null, error: "ledger must be an object" }
  if (parsed.version !== RESIDUE_SCHEMA_VERSION) {
    return { ledger: null, error: `unsupported ledger version ${JSON.stringify(parsed.version)} (expected ${RESIDUE_SCHEMA_VERSION})` }
  }
  if (!Array.isArray(parsed.items)) return { ledger: null, error: "ledger.items must be an array" }
  if (parsed.items.length > 200) return { ledger: null, error: `ledger.items has ${parsed.items.length} entries (cap 200 — split the wave)` }
  return { ledger: parsed, error: null }
}

// ---------------- validate ----------------

// Volatile parts of a derived title (line numbers, timestamps, commit hashes)
// must not move the item id: otherwise the episode hash changes on every pass
// and the continuation budget never applies (runaway-nudge bug class).
export function stableTitleKey(title) {
  return norm(title)
    .replace(/[0-9a-f]{7,40}/g, "#")
    .replace(/\d+/g, "#")
    .trim()
}

export function itemIdFor(source, title) {
  return `R-${source}-${hash8(stableTitleKey(title))}`
}

export function residueValidate(ledger, opts = {}) {
  const findings = []
  const proofs = opts.proofs || {}
  const exists = typeof opts.exists === "function" ? opts.exists : () => false
  const add = (id, severity, why, item) => findings.push({ id, severity, why, item: item ? S(item.id) || S(item.title) : null })
  if (!ledger || !Array.isArray(ledger.items)) {
    return { findings: [{ id: "RS-SCHEMA", severity: "hard", why: "ledger is not a {version,items[]} object", item: null }], items: [] }
  }
  const seen = new Set()
  const items = []
  for (const raw of ledger.items) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      add("RS-SCHEMA", "hard", "an item is not an object", null)
      continue
    }
    const item = { ...raw }
    const id = S(item.id).trim()
    const title = S(item.title).trim()
    if (!id || !title) add("RS-SCHEMA", "hard", "an item is missing id or title", item)
    if (seen.has(S(item.id))) add("RS-ID", "hard", `duplicate item id "${S(item.id)}" — one item per piece of residue`, item)
    seen.add(S(item.id))
    for (const k of Object.keys(item)) {
      if (!ITEM_FIELDS.has(k)) add("RS-FIELD", "warn", `item ${S(item.id) || S(item.title)} carries an unknown field "${k}"`, item)
    }
    const source = S(item.source).trim().toLowerCase()
    if (source && !RESIDUE_SOURCES.includes(source)) add("RS-SOURCE", "warn", `item ${S(item.id) || S(item.title)} declares an unknown source "${source}" — the closed set is ${RESIDUE_SOURCES.join("|")}`, item)
    const owner = S(item.owner).trim().toLowerCase()
    if (!RESIDUE_OWNERS.includes(owner)) {
      add("RS-OWNER", "hard", `item ${id || title} has owner ${JSON.stringify(item.owner)} — must be one of ${RESIDUE_OWNERS.join("|")}; unknown ownership is treated as agent work`, item)
    }
    const status = S(item.status).trim().toLowerCase()
    if (!RESIDUE_STATUSES.includes(status)) add("RS-STATUS", "hard", `item ${id || title} has status ${JSON.stringify(item.status)} — must be one of ${RESIDUE_STATUSES.join("|")}`, item)
    if (owner === "human") {
      const reason = S(item.human_reason).trim().toLowerCase()
      const authority = S(item.authority).trim().toLowerCase()
      if (!RESIDUE_HUMAN_REASONS.includes(reason)) {
        add("RS-REASON", "hard", `item ${id || title} claims human ownership with reason ${JSON.stringify(item.human_reason)} — the closed set is ${RESIDUE_HUMAN_REASONS.join("|")}`, item)
      }
      if (!RESIDUE_AUTHORITIES.includes(authority) || proofs[authority] !== true) {
        add("RS-AUTHORITY", "hard", `item ${id || title} claims human ownership but has no verifiable authority (${JSON.stringify(item.authority)}; proofs: ${Object.keys(proofs).filter((k) => proofs[k] === true).join(",") || "none"}) — reclassified as agent work`, item)
      }
    }
    if (status === "closed") {
      const ev = S(item.evidence).trim()
      const underTests = /^tests\//.test(ev.replace(/^\.\//, ""))
      const selfAttested = /^(tests\/)?(residue\.json|residue_report\.md|gate_result\.json|working_note\.md)$/.test(ev)
      if (!ev || !exists(ev)) add("RS-EVIDENCE", "hard", `item ${id || title} is closed but its evidence (${JSON.stringify(ev) || "none"}) is not a file on disk — closure needs executed evidence`, item)
      else if (selfAttested) add("RS-EVIDENCE", "hard", `item ${id || title} cites ${ev} — the ledger and the guard's own report cannot attest to their own closure`, item)
      else if (!underTests) add("RS-EVIDENCE-SCOPE", "hard", `item ${id || title} cites evidence ${JSON.stringify(ev)} outside tests/ — closure evidence belongs in the wave's evidence directory`, item)
    }
    if (status === "blocked") {
      const dd = S(item.deadend).trim()
      if (dd && exists(dd) && !/^memory\//.test(dd.replace(/^\.\//, ""))) add("RS-BLOCKED-SCOPE", "hard", `item ${id || title} cites a dead-end outside memory/ (${JSON.stringify(dd)}) — COV-7 records ❌ in memory/`, item)
      if (!dd || !exists(dd)) add("RS-BLOCKED", "hard", `item ${id || title} is blocked without a memory dead-end record (${JSON.stringify(dd) || "none"}) — COV-7 requires the ❌ entry before a stop`, item)
    }
    items.push(item)
  }
  return { findings, items }
}

// Ownership that survives validation: an unverifiable human claim is agent work.
export function residueEffectiveItems(ledger, validated) {
  const broken = new Set((validated.findings || []).filter((f) => f.id === "RS-OWNER" || f.id === "RS-REASON" || f.id === "RS-AUTHORITY").map((f) => f.item))
  return (validated.items || []).map((item) => ({
    ...item,
    owner: item.owner === "human" && broken.has(S(item.id) || S(item.title)) ? "agent" : S(item.owner).toLowerCase() === "human" ? "human" : "agent",
  }))
}

export function residueOpenAgent(items) {
  return (items || []).filter((i) => i.owner === "agent" && (S(i.status).toLowerCase() === "open" || S(i.status).toLowerCase() === "blocked"))
}

// ---------------- derive ----------------

const CRITERION_LINE = /^\s*(\d+)\.\s*(.+)$/
// Only a PASS record proves a criterion. A stall/FAIL line that names the same
// number must never launder it into "done" (fail-open).
const PASS_LINE = /^\s*-\s*iter\s+\d+\s+PASS\b[^\n]*$/gim
const PASS_CRITERIA = /criterion\s+#(\d+(?:\s*[#,]\s*\d+)*)/g
const REVIEW_MINOR = /^\s*-\s*review-minor:\s*(.+)$/im
const DOCS_DRIFT = /^\s*-\s*docs-drift:\s*(.+)$/im
const STALL_LINE = /^\s*-\s*(stall|cap-hit|deadend-research):\s*(.+)$/gim
const MEMORY_OPEN = /^\s*-\s*(⏳|❌)\s*\[[^\]]*\]\(([^)]+)\)/gm

// The wave's own acceptance block: the section whose `## Task:` heading best
// matches the log block's heading, else the LAST section (the current wave).
export function currentAcceptanceBlock(acceptance, taskHeading = "") {
  const parts = String(acceptance || "").split(/^## /m).filter((s) => s.trim())
  if (!parts.length) return String(acceptance || "")
  const heading = norm(taskHeading.replace(/^Task:\s*/i, ""))
  if (heading) {
    const hit = parts.find((s) => norm(s.split("\n")[0]).includes(heading) || heading.includes(norm(s.split("\n")[0])))
    if (hit) return hit
  }
  return parts[parts.length - 1]
}

// A completion claim counts only with its executed evidence beside it — the
// same corroboration the audit core's finalRunEvidence applies, so the residue
// guard and the stop-guard cannot disagree about "the wave is complete" (A-F6).
export function finalRunCorroborated(logText) {
  const lines = String(logText || "").split("\n")
  return lines.some((line, i) => {
    if (!/-\s*final-run:\s*[^\n]*fail=0/i.test(line)) return false
    const window = lines.slice(Math.max(0, i - 8), i + 9).join("\n")
    return /-\s*assert-run:\s*[^\n]*all\s+\d+\s+checks\s+pass/i.test(window)
      || /log=tests\/[^\s|]+/i.test(window)
      || /bound-artifact/i.test(window)
  })
}

function taskTitleOf(logText) {
  const parts = String(logText || "").split(/^## /m).filter((s) => /^Task:/i.test(s))
  return parts.length ? parts[parts.length - 1].split("\n")[0].replace(/^Task:\s*/i, "") : ""
}

export function residueDerive(artifacts = {}) {
  const out = []
  const push = (source, title, extra = {}) => out.push({
    id: itemIdFor(source, title),
    source,
    title: S(title).slice(0, 200),
    detail: S(extra.detail || "").slice(0, 400),
    verify: extra.verify || null,
    owner: "agent",
    status: "open",
  })
  // 1. acceptance criteria never seen in a PASS line of this task block
  const criteria = new Map()
  for (const line of currentAcceptanceBlock(artifacts.acceptance).split("\n")) {
    const m = line.match(CRITERION_LINE)
    if (m) criteria.set(m[1], m[2].trim())
  }
  const passed = new Set()
  const log = S(artifacts.log)
  const passLines = log.match(new RegExp(PASS_LINE.source, "gim")) || []
  for (const line of passLines) {
    let pm
    const re = new RegExp(PASS_CRITERIA.source, "g")
    while ((pm = re.exec(line))) for (const n of pm[1].split(/[,#\s]+/).filter(Boolean)) passed.add(n)
  }
  for (const [n, text] of criteria) {
    if (passed.has(n)) continue
    // the criterion itself may name its command; otherwise stay neutral rather
    // than instructing an unrelated stack to run vibeweaver's checker (B-F24)
    const named = text.match(/(?:python3|node|bash|npm|pytest|cargo|go|make)\s[^|\n]{3,120}/)
    push("coverage", `acceptance criterion #${n} has no PASS record — ${text}`, named ? { verify: named[0].trim() } : {})
  }
  // 2. named-but-open completion markers
  // every match, not the first: an earlier `- docs-drift: none` must not
  // launder a later named drift (reviewer F18)
  for (const dm of log.match(new RegExp(DOCS_DRIFT.source, "gim")) || []) {
    const v = dm.replace(DOCS_DRIFT, "$1").trim()
    if (v && !/^none\b/i.test(v) && !/^na\b/i.test(v)) push("docs-drift", `documentation drift is named but not fixed — ${v}`)
  }
  for (const line of log.split("\n")) {
    const m = line.match(/\[Coverage\][^\n]*unchecked:\s*(.+)/i)
    if (m) for (const name of m[1].split(/[,;、，；]/).map((x) => x.trim()).filter((x) => x && !/^none/i.test(x))) push("coverage", `unverified criterion named at completion — ${name}`)
  }
  const minor = log.match(REVIEW_MINOR)
  if (minor) for (const mm of log.match(new RegExp(REVIEW_MINOR.source, "gim")) || []) {
    const t = mm.replace(REVIEW_MINOR, "$1").trim()
    if (t) push("review-minor", `deferred review Minor — ${t}`)
  }
  for (const mm of log.match(new RegExp(STALL_LINE.source, "gim")) || []) {
    const t = mm.replace(/^\s*-\s*(stall|cap-hit|deadend-research):\s*/i, "").trim()
    if (t) push("cap-stall", `loop stopped on ${S(mm.match(/(stall|cap-hit|deadend-research)/i) && mm.match(/(stall|cap-hit|deadend-research)/i)[1])} — ${t}`)
  }
  // 3. backlog items that are not proven
  const backlog = S(artifacts.backlog)
  if (backlog.trim()) {
    try {
      const items = JSON.parse(backlog)
      for (const it of Array.isArray(items) ? items : (items && Array.isArray(items.items) ? items.items : [])) {
        if (it && it.passes !== true) push("backlog", `backlog item ${S(it.id) || "(no id)"} still failing — ${S(it.title)}`)
      }
    } catch { /* unreadable backlog is reported by the C8 checker, not here */ }
  }
  // 4. author markers added to shipped code in this wave
  for (const line of S(artifacts.diff).split("\n")) {
    if (/^\+/.test(line) && /\b(?:TODO|FIXME|XXX)\b/.test(line)) push("todo", `author marker added to shipped code — ${line.replace(/^\+/, "").trim().slice(0, 120)}`)
  }
  // 5. memory lines that record unfinished work — scoped to THIS wave: the
  //    index carries every past task's ⏳ line, and re-opening all of them on
  //    each idle is a nudge storm, not residue.
  const scope = [
    norm(taskTitleOf(artifacts.log)),
    ...String(artifacts.waveFiles || "").split("\n").map((f) => norm(f)),
  ].filter((s) => s.length > 3)
  for (const mm of S(artifacts.memory).match(new RegExp(MEMORY_OPEN.source, "gm")) || []) {
    const body = mm.replace(/^\s*-\s*(⏳|❌)\s*/, "").trim()
    if (!body) continue
    const n = norm(body)
    if (!scope.some((s) => n.includes(s.slice(0, 40)))) continue
    push("memory", `memory carries unfinished work for this wave — ${body.slice(0, 160)}`)
  }
  // 6. quarantined baseline failures. ADR `revisit-if:` lines are deliberately
  // NOT residue: they are conditional future obligations, and deriving them
  // turned every historical ADR in tests/decisions.md into open agent work
  // (164 phantom items in one run — reviewer F3/F26).
  const pre = log.match(/-\s*(?:baseline|pre-existing):\s*([^\n]+)/i)
  if (pre && /\d+\s*(?:pre-existing|failing|failures)/i.test(pre[1])) push("preexisting", `baseline failure quarantined and never repaired — ${pre[1].trim().slice(0, 160)}`)
  // 7. findings handed over by the UI auditors (§UD1-§UD4)
  for (const f of Array.isArray(artifacts.uiFindings) ? artifacts.uiFindings : []) {
    if (!f) continue
    push("ui-audit", `${S(f.id)} in ${S(f.path)}${f.line ? `:${f.line}` : ""} — ${S(f.why)}`.slice(0, 200), { verify: "node scripts/vibeweaver-ui-core.js copy <file>" })
  }
  const seen = new Set()
  return out.filter((i) => {
    if (seen.has(i.id)) return false
    seen.add(i.id)
    return true
  })
}

export function residueReconcile(derived, items = []) {
  const byId = new Set(items.map((i) => S(i.id)))
  const byTitle = new Set(items.map((i) => norm(i.title)))
  return (derived || []).filter((d) => !byId.has(d.id) && !byTitle.has(norm(d.title)))
}

// ---------------- decide ----------------

export function residueEpisode(items = []) {
  return hash8((items || []).map((i) => `${S(i.id)}:${S(i.status)}`).sort().join("|"))
}

export function residueDecision({ openAgent = [], episode = "", counters = {}, cfg = {}, promptable = true, waveComplete = false } = {}) {
  const maxEpisode = Number.isFinite(cfg.maxPerEpisode) && cfg.maxPerEpisode > 0 ? cfg.maxPerEpisode : DEFAULTS.maxPerEpisode
  const cap = Number.isFinite(cfg.sessionCap) && cfg.sessionCap > 0 ? cfg.sessionCap : DEFAULTS.sessionCap
  const episodes = counters && counters.episodes ? counters.episodes : {}
  const total = Number.isFinite(counters && counters.total) ? counters.total : 0
  if (!openAgent.length) return { action: "ignore", why: "no agent-owned residue", items: [] }
  if (!waveComplete) return { action: "ignore", why: "wave-not-complete (stop-guard owns this idle)", items: openAgent }
  if (!promptable) return { action: "debt", why: "no prompt channel — residue journaled, escalate per §V12", items: openAgent }
  if (total >= cap) return { action: "debt", why: `session cap ${cap} reached — residue still open`, items: openAgent }
  const used = Number.isFinite(episodes[episode]) ? episodes[episode] : 0
  if (used >= maxEpisode) return { action: "debt", why: `episode budget ${maxEpisode} exhausted with no progress — stall (COV-7)`, items: openAgent }
  return { action: "prompt", why: `${openAgent.length} agent-owned residue item(s) open`, items: openAgent, used, max: maxEpisode }
}

export function residuePrompt(items = [], meta = {}) {
  const first = items[0] || {}
  const rest = items.slice(1).map((i) => `- ${S(i.id)}: ${S(i.title)}`).slice(0, 6).join("\n")
  return (
    `[residue-guard] tests/residue.json still has ${items.length} agent-owned open item(s); the wave may not end with agent-actionable work left over (COV-14). ` +
    `Next: ${S(first.id)} — ${S(first.title)}` +
    (first.verify ? ` | verify with: ${first.verify}` : " | name the command that proves it, then run it") +
    (first.detail ? ` | detail: ${first.detail}` : "") + "\n" +
    (rest ? `Also open:\n${rest}\n` : "") +
    `Do it now: act on the item, capture executed evidence under tests/, then update the item to "status":"closed" with "evidence":"tests/<file>". ` +
    `Do NOT reclassify agent work as human to escape this: owner "human" is honored only with a reason from the closed allowlist (${RESIDUE_HUMAN_REASONS.join("|")}) AND an authority whose proof is on disk (${RESIDUE_AUTHORITIES.join("|")}) — otherwise it is counted as agent work. ` +
    `If the item is genuinely impossible this wave, record the ❌ dead-end in memory/ (COV-7) and set "status":"blocked" with "deadend":"memory/<file>.md". ` +
    `Nudge ${Number(meta.used) + 1}/${meta.max || DEFAULTS.maxPerEpisode} for this episode; the ledger is the stop condition, not your summary.`
  )
}

export function residueEscalation(items = [], meta = {}) {
  const list = items.slice(0, 8).map((i) => `- ${S(i.id)} [${S(i.source) || "declared"}] ${S(i.title)}`).join("\n")
  return (
    `[residue-guard] STOP-NOW, escalate: ${items.length} agent-owned residue item(s) are still open and the continuation budget for this episode is exhausted (${S(meta.why)}). ` +
    `Nudging further is not the answer — the §3.4 PAUSED protocol is. Write tests/paused_state.md with ONE packet naming these items and the decision you need, then end the turn with the [PAUSED] one-liner:\n${list}\n` +
    `If any item is actually finishable without a human, do it now and update tests/residue.json (status closed + evidence under tests/) — the budget resets on a changed open set. ` +
    `Do NOT mark items human to escape: owner "human" needs a reason from the closed allowlist (${RESIDUE_HUMAN_REASONS.join("|")}) AND an on-disk authority (${RESIDUE_AUTHORITIES.join("|")}). ` +
    `Leaving them open and stopping without the packet is a COV-14 violation.`
  )
}

export function residueSummary(ledgerOrItems = []) {
  const items = Array.isArray(ledgerOrItems) ? ledgerOrItems : (ledgerOrItems && ledgerOrItems.items) || []
  const open = residueOpenAgent(items)
  if (open.length) return `${open.length} agent → continuing`
  const human = (items || []).filter((i) => i.owner === "human" && S(i.status).toLowerCase() !== "closed")
  if (human.length) return `${human.length} human-only (${S(human[0].authority) || "unproven"})`
  return "closed"
}

// ---------------- one-pass closure verdict ----------------

// The whole COV-14 decision, as a pure function: the plugin (idle pass) and
// the audit core (B13 completion check) call THIS, so a wave can never be
// "closed" for one reader and "open" for the other.
export function residueClosure(opts = {}) {
  const findings = []
  const parsed = residueParse(S(opts.ledgerText))
  const validated = parsed.ledger
    ? residueValidate(parsed.ledger, { proofs: opts.proofs || {}, exists: opts.exists })
    : { findings: [], items: [] }
  if (!parsed.ledger && !/missing ledger file/.test(parsed.error || "")) {
    findings.push({ id: "RS-PARSE", severity: "hard", why: `residue ledger unreadable: ${parsed.error} — an unparseable ledger cannot prove closure`, item: null })
    // fail CLOSED: a broken ledger is itself open agent work (repair it), so a
    // >200-item or malformed file can never be used to silence the guard
    const bad = { id: "RS-LEDGER", source: "declared", title: `repair tests/residue.json — ${parsed.error}`.slice(0, 200), detail: "an unreadable ledger is not proof of closure", owner: "agent", status: "open", verify: "python3 -c \"import json;json.load(open('tests/residue.json'))\"" }
    return { findings, items: [bad], derived: [], unregistered: [], openAgent: [bad], summary: "1 agent → continuing", ledgerPresent: false }
  }
  const items = parsed.ledger ? residueEffectiveItems(parsed.ledger, validated) : []
  findings.push(...validated.findings)
  const derived = residueDerive({
    acceptance: opts.acceptance, log: opts.log, decisions: opts.decisions, backlog: opts.backlog,
    diff: opts.diff, memory: opts.memory, uiFindings: opts.uiFindings, waveFiles: opts.waveFiles,
  })
  const unregistered = residueReconcile(derived, items)
  const openAgent = [...residueOpenAgent(items), ...unregistered]
  if (unregistered.length) {
    findings.push({ id: "RS-UNREGISTERED", severity: "hard", why: `${unregistered.length} derived residue item(s) are not in tests/residue.json (${unregistered.slice(0, 3).map((d) => d.source).join(", ")}…) — naming a leftover is not registering it (COV-14)`, item: null })
  }
  const summary = residueSummary(items.length ? items : openAgent)
  return { findings, items, derived, unregistered, openAgent, summary, ledgerPresent: !!parsed.ledger }
}
