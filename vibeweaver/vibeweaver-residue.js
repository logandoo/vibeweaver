import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { closeSync, existsSync, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync, realpathSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import os from "node:os"

// vibeweaver residue guard — https://opencode.ai
// COV-14, mechanically: a wave may not end while agent-owned residue is open.
// At each finished turn the guard reads tests/residue.json, validates it (owner
// fail-closed: an unverifiable "needs a human" claim becomes agent work),
// derives the residue the protocol names but never closes, and — when the wave
// claims completion with agent work still open — re-enters the SAME session
// through the SDK prompt channel (v1 client.session.prompt / v2
// ctx.session.prompt) naming the next item, its criterion and verify command.
// A session is only ever nudged about a project it wrote into. Budgets: 4 per
// episode (episode = hash of the open set, so progress resets it), 12 per
// session; exhaustion sends ONE model-visible escalation demanding the §3.4
// PAUSED packet and keeps the debt in tests/residue_report.md. Mid-wave idles
// belong to the stop-guard. Off switch: VIBEWEAVER_RESIDUE=off (user consent);
// VIBEWEAVER_RESIDUE_MAX/_CAP retune, _DEBUG=1 writes .vibeweaver/*-debug.log.
//
// OPENCODE DUAL-COMPAT CONTRACT (v1 + v2), identical to vibeweaver-gate.js:
// one default export { id, server, setup }. v1 calls server(input, options)
// and uses the returned hook map; v2 decodes the default export against
// { id, setup } and calls setup(ctx). Both adapters share one machine.

const STATE_DIR = ".vibeweaver"
const STATE_FILE = "residue-state.json"
const LEDGER = "tests/residue.json"
const REPORT = "tests/residue_report.md"
const READ_CAP = 400_000
const UI_EXT = /\.(html?|jsx|tsx|vue|svelte|astro|css|scss)$/i
const MAX_FILES = 40
const MAX_BYTES = 300_000
const DEBOUNCE_MS = 4000

let CORE = null
let UI = null

// VIBEWEAVER_RESIDUE_DEBUG=1 appends a trail to .vibeweaver/residue-debug.log —
// the host logger is optional, and a silent guard is indistinguishable from a
// working one (learned the hard way in the W37 live smoke).
const hash8 = (s) => sha256(String(s)).slice(0, 8)

function debugLine(where, extra) {
  if (!process.env.VIBEWEAVER_RESIDUE_DEBUG) return
  try {
    writeFileSync(path.join(process.env.VIBEWEAVER_RESIDUE_DEBUG_DIR || os.tmpdir(), "vibeweaver-residue-debug.log"),
      `${new Date().toISOString()} ${where} ${extra ? JSON.stringify(extra).slice(0, 300) : ""}\n`, { flag: "a" })
  } catch { /* diagnostics never break the guard */ }
}

async function loadCores(here) {
  const tries = [
    [path.join(here, "scripts", "vibeweaver-residue-core.js"), path.join(here, "scripts", "vibeweaver-ui-core.js")],
    [path.join(here, "..", "skills", "vibeweaver", "scripts", "vibeweaver-residue-core.js"), path.join(here, "..", "skills", "vibeweaver", "scripts", "vibeweaver-ui-core.js")],
    [path.join(here, "..", "..", "scripts", "vibeweaver-residue-core.js"), path.join(here, "..", "..", "scripts", "vibeweaver-ui-core.js")],
  ]
  for (const [residuePath, uiPath] of tries) {
    if (!existsSync(residuePath) || !existsSync(uiPath)) continue
    try {
      return {
        residue: await import(pathToFileURL(realpathSync(residuePath)).href),
        ui: await import(pathToFileURL(realpathSync(uiPath)).href),
      }
    } catch {
      /* try the next candidate */
    }
  }
  return null
}

// ---------- bounded disk reads ----------

function readText(file) {
  try {
    const st = statSync(file, { throwIfNoEntry: false })
    return st && st.isFile() && st.size > 0 ? readFileSync(file, "utf8").slice(0, READ_CAP) : ""
  } catch { return "" }
}

const sha256 = (s) => createHash("sha256").update(String(s)).digest("hex")

// ---------- project root ----------

function findRoot(start) {
  let dir = start
  for (let i = 0; i < 12 && dir && dir !== path.parse(dir).root; i++) {
    if (existsSync(path.join(dir, "tests", "verification_log.md"))) return dir
    if (existsSync(path.join(dir, ".git"))) return existsSync(path.join(dir, "tests")) ? dir : null
    dir = path.dirname(dir)
  }
  return null
}

// ---------- authority proofs (re-read from disk, never from prose) ----------

const PAUSED_FIELDS = ["gate=", "question=", "options=", "default-if-continue=", "state="]

function pausedPacketValid(text) {
  const t = String(text || "")
  const line = t.split("\n").find((l) => l.includes("[PAUSED]"))
  if (!line) return false
  if (!PAUSED_FIELDS.every((f) => line.includes(f))) return false
  const opts = line.match(/options=([^|]*)/)?.[1] || ""
  return opts.split(/[,;/、，]/).map((s) => s.trim()).filter(Boolean).length >= 2
}

const NEGATED = /(not\s+approved|unapproved|pending|awaiting|denied|rejected|未批准|待批准|未同意|不同意)/i
function classERecordValid(text) {
  return String(text || "").split("\n").some((l) => /class[-\s]?e/i.test(l)
    && /(approved|批准|同意|confirmed)/i.test(l) && !NEGATED.test(l))
}

function permissionDenyRecorded(logText) {
  return /^\s*-\s*permission-deny:/m.test(String(logText || ""))
}

// ---------- wave scope ----------

function currentBlock(logText) {
  const parts = String(logText || "").split(/^## /m).filter((s) => /^Task:/i.test(s))
  return parts.length ? parts[parts.length - 1] : ""
}

const waveComplete = (block) => (CORE && CORE.finalRunCorroborated ? CORE.finalRunCorroborated(block) : false)

function changedPaths(block) {
  const out = []
  for (const line of String(block || "").split("\n")) {
    for (const seg of line.split("|")) {
      const m = seg.match(/^\s*(?:-\s*)?(?:\w+\s+)?changed:\s*(.+)$/i)
      if (!m) continue
      for (const p of m[1].split(/[,，、\s]+/)) if (p && p.length < 300) out.push(p.trim())
    }
  }
  return [...new Set(out)]
}

function gitFiles(root) {
  try {
    const out = execFileSync("git", ["-C", root, "status", "--porcelain"], { encoding: "utf8", timeout: 4000, maxBuffer: 4 << 20, stdio: ["ignore", "pipe", "ignore"] })
    return out.split("\n").map((l) => l.slice(3).trim()).filter(Boolean)
  } catch {
    return []
  }
}

function uiFiles(root, block) {
  const rel = new Set()
  for (const p of [...changedPaths(block), ...gitFiles(root)]) {
    const clean = p.replace(/^.*->\s*/, "").replace(/^"|"$/g, "").trim()
    if (!clean || /^(tests|memory|docs|\.vibeweaver)\//.test(clean)) continue
    if (UI_EXT.test(clean)) rel.add(clean)
    if (rel.size >= MAX_FILES) break
  }
  return [...rel]
}

// ---------- UI audits (§UD1-§UD4) ----------

function uiFindings(root, block) {
  const out = []
  if (!UI) return out
  const specFile = path.join(root, "PAGE_DESIGN.html")
  const files = uiFiles(root, block)
  if (files.length && !existsSync(specFile)) {
    out.push({ id: "DS-ABSENT", severity: "hard", path: "PAGE_DESIGN.html", line: null,
      why: `${files.length} UI file(s) changed this wave with no UI design spec — author it first (philosophy · palette · system · high-fidelity screens, UI_DESIGN.md §UD1)` })
  }
  if (existsSync(specFile)) {
    const codeSources = files
      .filter((f) => /\.css$/i.test(f))
      .slice(0, 12)
      .map((f) => ({ path: f, kind: "css", text: readText(path.join(root, f)).slice(0, MAX_BYTES) }))
      .filter((s) => s.text)
    try {
      const res = UI.designSpecAudit(readText(specFile), { path: "PAGE_DESIGN.html", codeSources })
      for (const f of res.findings) if (f.severity === "hard") out.push(f)
    } catch {
      /* an unreadable spec is reported by the write-time path */
    }
  }
  for (const f of files) {
    if (/\.css$/i.test(f)) continue
    let text = readText(path.join(root, f))
    if (!text) continue
    try {
      // the spec's own annotations are documentation (§UD4 exemption): audit
      // only what lives inside its data-screen regions
      if (/PAGE_DESIGN\.html$/i.test(f) && UI.screensOfHtml) text = UI.screensOfHtml(text)
      const res = UI.uiCopyAudit(text, { path: f })
      for (const x of res.findings) if (x.severity === "hard") out.push(x)
    } catch {
      /* never let a lint failure break the guard */
    }
    if (out.length >= 60) break
  }
  return out
}

// ---------- state (atomic, bounded) ----------

function loadState(root) {
  try {
    const raw = JSON.parse(readFileSync(path.join(root, STATE_DIR, STATE_FILE), "utf8"))
    return raw && typeof raw === "object" && raw.roots && typeof raw.roots === "object" ? raw : { roots: {} }
  } catch { return { roots: {} } }
}

function atomicWrite(file, text) {
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
  try {
    const fd = openSync(tmp, "w")
    try { writeFileSync(fd, text); fsyncSync(fd) } finally { closeSync(fd) }
    renameSync(tmp, file)
    return true
  } catch {
    try { unlinkSync(tmp) } catch { /* best effort */ }
    return false
  }
}

function saveState(root, state) {
  try {
    for (const key of Object.keys(state.roots)) {
      const ep = state.roots[key] && state.roots[key].episodes
      if (ep && Object.keys(ep).length > 24) for (const k of Object.keys(ep).slice(0, Object.keys(ep).length - 24)) delete ep[k]
    }
    const dir = path.join(root, STATE_DIR)
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
    return atomicWrite(path.join(dir, STATE_FILE), JSON.stringify(state))
  } catch { return false }
}

// ---------- machine ----------

// One wiring for both adapters: host logger (console fallback — v2 has no
// app.log), the prompt call shape, and the machine.
function wireHost({ directory, appLog, prompt, promptShape, sessionInfo }) {
  const log = async (payload) => {
    try {
      if (typeof appLog === "function") { await appLog(payload); return }
    } catch {
      /* fall through to the console */
    }
    try { console.warn(`[vibeweaver-residue ${payload.level}] ${payload.message}`) } catch { /* ignore */ }
  }
  const promptSession = typeof prompt === "function"
    ? async (sessionID, text) => {
      try {
        if (promptShape === "v2") await prompt({ sessionID, text })
        else await prompt({ path: { id: sessionID }, body: { parts: [{ type: "text", text }] } })
        return true
      } catch {
        return false
      }
    }
    : null
  return { log, promptSession, machine: createMachine({ directory, core: CORE, log, promptSession, sessionInfo }) }
}

function createMachine({ directory, core, log, promptSession, sessionInfo }) {
  const sessions = new Map()
  const noted = new Set()
  const CLAIMED = new Set()
  void hash8
  const touch = (sessionID) => {
    if (!sessions.has(sessionID)) sessions.set(sessionID, { writes: 0, createdTs: Date.now() })
    return sessions.get(sessionID)
  }
  const observeWrite = (sessionID, filePath) => {
    try {
      const sess = touch(sessionID)
      sess.writes++
      // session → root binding comes from the session's OWN writes (A-F22)
      const writtenRoot = filePath ? findRoot(path.dirname(filePath)) : null
      if (writtenRoot) {
        sess.root = writtenRoot
        if (!Array.isArray(sess.uiFiles)) sess.uiFiles = []
        if (UI_EXT.test(filePath) && !sess.uiFiles.includes(filePath)) sess.uiFiles.push(filePath)
        if (sess.uiFiles.length > 60) sess.uiFiles.shift()
      }
      if (!core || !UI || !filePath || !UI_EXT.test(filePath) || filePath.startsWith("tests/")) return null
      if (statSync(filePath, { throwIfNoEntry: false })?.size > MAX_BYTES) return
      const res = UI.uiCopyAudit(readText(filePath), { path: filePath })
      const hard = res.findings.filter((f) => f.severity === "hard").slice(0, 3)
      if (!hard.length) return null
      const key = `${sessionID}:${filePath}:${hard.map((h) => h.id).join(",")}`
      if (noted.has(key)) return null
      // the note is only "delivered" once the caller reports success — marking
      // it first meant a failed delivery suppressed the finding forever (A-F1)
      return { note: hard.map((f) => `[vibeweaver-residue §UD4] ${f.id} in ${path.basename(filePath)}${f.line ? `:${f.line}` : ""} — ${f.why}${f.text ? ` | "${f.text}"` : ""}`).join("\n"), key }
    } catch {
      return null
    }
  }
  const handleIdle = async (sessionID, opts = {}) => {
    try {
      if (process.env.VIBEWEAVER_RESIDUE === "off") return { skipped: "disabled" }
      const dbg = (why, extra) => {
        debugLine(`pass ${why} session=${sessionID}`, extra)
        void log({ service: "vibeweaver-residue", level: "info", message: `pass ${why}`, extra: { sessionID, ...(extra || {}) } })
      }
      if (!core || typeof sessionID !== "string" || !sessionID) { debugLine("pass no-core-or-session"); return { skipped: "no-core" } }
      const sess = touch(sessionID)
      // A-F22/B-F25: only a session that wrote into a vibeweaver project this
      // process may be nudged about that project. No binding ⇒ no prompt — a
      // read-only reviewer, a subagent, or another workspace's session is never
      // told to go build someone else's backlog.
      const root = sess.root || null
      if (!root) { dbg("skip:no-session-root", { writes: sess.writes }); return { skipped: "unbound-session" } }
      // read-only reviewer subagents are never nudged: they cannot close the ledger
      try {
        const info = typeof sessionInfo === "function" ? await sessionInfo(sessionID) : null
        if (info && (info.parentID || info.parentId)) { dbg("skip:subagent"); return { skipped: "subagent" } }
      } catch { /* a host without session lookup keeps the location binding */ }
      if (!existsSync(path.join(root, LEDGER)) && !existsSync(path.join(root, "tests", "acceptance.md"))) { dbg("skip:no-wave", { root }); return { skipped: "no-wave" } }
      const logText = readText(path.join(root, "tests", "verification_log.md"))
      const block = currentBlock(logText)
      if (!block) { dbg("skip:no-task-block", { root }); return { skipped: "no-task-block" } }
      const acceptance = readText(path.join(root, "tests", "acceptance.md"))
      const ledgerText = readText(path.join(root, LEDGER))
      const proofs = {
        "paused-packet": pausedPacketValid(readText(path.join(root, "tests", "paused_state.md"))),
        "class-e": classERecordValid(readText(path.join(root, "tests", "decisions.md"))),
        "permission-deny": permissionDenyRecorded(block),
      }
      const closure = core.residueClosure({
        ledgerText,
        acceptance,
        log: block,
        decisions: readText(path.join(root, "tests", "decisions.md")),
        backlog: readText(path.join(root, "tests", "backlog.json")),
        diff: safeGitDiff(root),
        memory: readText(path.join(root, "memory", "MEMORY.md")),
        waveFiles: uiFiles(root, block).join("\n"),
        uiFindings: uiFindings(root, block),
        proofs,
        exists: (rel) => {
          try {
            const base = realpathSync(root)
            const f = path.resolve(base, String(rel || ""))
            if (f !== base && !f.startsWith(base + path.sep)) return false
            const lst = lstatSync(f, { throwIfNoEntry: false })
            // a symlink is not evidence — it can point at anything, including a
            // file made to launder a closure
            if (!lst || lst.isSymbolicLink() || !lst.isFile() || lst.size === 0) return false
            return true
          } catch {
            return false
          }
        },
      })
      const validated = { findings: closure.findings }
      const items = closure.items
      const derived = closure.derived
      const unregistered = closure.unregistered
      const openAgent = closure.openAgent
      const episode = core.residueEpisode(openAgent)
      const state = loadState(root)
      if (!state.roots[root]) state.roots[root] = { episodes: {}, total: 0 }
      const entry = state.roots[root]
      if (!entry.episodes) entry.episodes = {}
      const cfg = {
        maxPerEpisode: Number(process.env.VIBEWEAVER_RESIDUE_MAX),
        sessionCap: Number(process.env.VIBEWEAVER_RESIDUE_CAP),
      }
      const decision = core.residueDecision({
        openAgent,
        episode,
        counters: { episodes: entry.episodes, total: entry.total },
        cfg: Number.isFinite(cfg.maxPerEpisode) && cfg.maxPerEpisode > 0 ? { ...cfg, maxPerEpisode: cfg.maxPerEpisode } : cfg,
        promptable: typeof promptSession === "function",
        // A `[Verification Gate]` claim in the transcript is itself a completion
        // claim, so the guard fires at the claim and not only at the next idle.
        waveComplete: opts.forced === true || waveComplete(block),
      })
      if (decision.action !== "ignore" && opts.forced === true) CLAIMED.add(`${sessionID}:${episode}`)
      dbg("verdict", { root, action: decision.action, why: decision.why, open: openAgent.length, derived: derived.length, complete: waveComplete(block) })
      // A-F24: rewriting the report on every pass (including mid-wave ignores)
      // dirties the delivered tree after the last test run.
      const verdictKey = `${decision.action}|${episode}|${validated.findings.filter((f) => f.severity === "hard").length}`
      if (state.roots[root]?.lastVerdict !== verdictKey) {
        if (state.roots[root]) state.roots[root].lastVerdict = verdictKey
        writeReport(root, { sessionID, root, validated, items, derived, unregistered, openAgent, decision, episode, proofs, ledgerError: closure.ledgerPresent ? null : ((closure.findings.find((f) => f.id === "RS-PARSE") || {}).why || "no ledger yet — register the residue") })
      }
      if (decision.action === "prompt") {
        entry.episodes[episode] = (Number(entry.episodes[episode]) || 0) + 1
        entry.total = (Number(entry.total) || 0) + 1
        entry.lastEpisode = episode
        entry.lastPromptAt = Date.now()
        // A-F15: an unpersistable budget is a livelock (counters reload as {}
        // every pass) — stop prompting and journal instead of nagging forever.
        if (!saveState(root, state)) {
          void log({ service: "vibeweaver-residue", level: "warn", message: "residue state unpersistable — pausing nudges (debt journaled)", extra: { sessionID, root } })
          return { root, decision: { action: "debt", why: "state-unpersistable", items: openAgent }, openAgent, unregistered, findings: validated.findings }
        }
        const text = core.residuePrompt(decision.items, { used: entry.episodes[episode] - 1, max: (Number.isFinite(cfg.maxPerEpisode) && cfg.maxPerEpisode > 0 ? cfg.maxPerEpisode : 4) })
        void Promise.resolve(promptSession(sessionID, text)).then((ok) => {
          if (ok === false) {
            entry.episodes[episode] = Math.max(0, (Number(entry.episodes[episode]) || 1) - 1)
            entry.total = Math.max(0, (Number(entry.total) || 1) - 1)
            saveState(root, state)
            void log({ service: "vibeweaver-residue", level: "warn", message: "residue prompt failed — nudge not counted", extra: { sessionID, root } })
          }
        }).catch(() => {
          void log({ service: "vibeweaver-residue", level: "warn", message: "residue prompt threw", extra: { sessionID, root } })
        })
      } else if (decision.action === "debt") {
        // B-F27: exhaustion used to be a silent give-up — log() has no host
        // surface on v2, so the wave stopped with agent work open, which is the
        // exact hole COV-14 exists to close. Escalate ONCE per episode.
        void log({ service: "vibeweaver-residue", level: "warn", message: `residue still open (${decision.items.length}) — ${decision.why}`, extra: { sessionID, root, episode } })
        const escKey = `escalated:${episode}`
        if (typeof promptSession === "function" && !entry[escKey]) {
          entry[escKey] = Date.now()
          saveState(root, state)
          const text = core.residueEscalation(decision.items, { why: decision.why, root })
          void Promise.resolve(promptSession(sessionID, text)).catch(() => {
            console.warn("[vibeweaver-residue] escalation prompt failed — residue left open:", decision.why)
          })
        }
      }
      return { root, decision, openAgent, unregistered, findings: validated.findings }
    } catch (e) {
      debugLine("pass error", { message: String((e && e.message) || e).slice(0, 200) })
      // A swallowed error would silently disable the guard — surface it.
      void log({ service: "vibeweaver-residue", level: "warn", message: `residue pass failed: ${String((e && e.message) || e).slice(0, 200)}`, extra: { directory } })
      if (process.env.VIBEWEAVER_RESIDUE_DEBUG) console.error("[vibeweaver-residue]", (e && e.stack) || e)
      return { skipped: "error" }
    }
  }
  // The strongest trigger: the moment the session claims completion while
  // agent-owned residue is open, re-enter it — do not wait for the idle.
  const observeClaim = (sessionID, text) => {
    try {
      if (typeof text !== "string" || !text.includes("[Verification Gate]")) return null
      const root = findRoot(directory)
      if (!root) return null
      touch(sessionID)
      // A-F8: once per session ever meant a model could emit one gate line
      // early and never be challenged again. Dedupe on the claim text instead.
      const key = `${sessionID}:${hash8(text)}`
      if (CLAIMED.has(key)) return null
      CLAIMED.add(key)
      if (CLAIMED.size > 64) for (const k of CLAIMED) { if (CLAIMED.size <= 32) break; CLAIMED.delete(k) }
      return handleIdle(sessionID, { forced: true })
    } catch {
      return null
    }
  }
  // One closure pass per finished turn. Host vocabularies differ and the live
  // smoke proved it: v2.4.2 emits session.execution.succeeded (+ text.ended for
  // the assistant text), older v1 hosts emit session.idle / message.part.updated,
  // and some only session.status {type:"idle"}. All three map to one pass,
  // deduped per (session, event type, message) so a turn never double-nudges.
  const seenExec = new Map()
  const observeEvent = (event) => {
    if (!event || typeof event.type !== "string") return null
    const payload = event.data || event.properties || {}
    const sessionID = payload.sessionID
    if (typeof sessionID !== "string" || !sessionID) return null
    if ((event.type === "session.text.ended" && typeof payload.text === "string")
      || (event.type === "session.message.content.updated" && Array.isArray(payload.content))) {
      const text = typeof payload.text === "string" ? payload.text
        : payload.content.filter((x) => x && x.type === "text" && typeof x.text === "string").map((x) => x.text).join("\n")
      void observeClaim(sessionID, text)
      return null
    }
    if (event.type === "message.part.updated") {
      const part = payload.part || {}
      if (part.type === "text" && typeof part.text === "string") void observeClaim(sessionID, part.text)
      return null
    }
    const isClosure = event.type === "session.idle"
      || event.type === "session.execution.succeeded"
      || (event.type === "session.status" && payload.status && payload.status.type === "idle")
    if (!isClosure) return null
    // Dedup only when the event names the turn it closes: a host that emits a
    // bare idle per turn must still get one pass per idle.
    // A-F7: the real host emits BOTH session.execution.succeeded (with a
    // message id) and a bare session.status idle for one turn — dedupe per
    // (session, turn) with a short window so one finished turn is one pass.
    const mid = payload.assistantMessageID || payload.messageID || ""
    const now = Date.now()
    const last = seenExec.get(sessionID)
    if (last && (mid ? last.mid === mid : now - last.at < DEBOUNCE_MS)) return null
    seenExec.set(sessionID, { mid, at: now })
    if (seenExec.size > 200) for (const [k, v] of seenExec) if (now - v.at > 60_000) seenExec.delete(k)
    return sessionID
  }
  return { handleIdle, observeWrite, observeClaim, observeEvent, sessions }
}

function safeGitDiff(root) {
  try {
    return execFileSync("git", ["-C", root, "diff", "--unified=0", "--"], { encoding: "utf8", timeout: 5000, maxBuffer: 2 << 20, stdio: ["ignore", "pipe", "ignore"] }).slice(0, 400_000)
  } catch {
    return ""
  }
}

function writeReport(root, info) {
  const human = (info.items || []).filter((i) => i.owner === "human" && String(i.status || "").toLowerCase() !== "closed")
  const lines = [
    `# Residue report — ${new Date().toISOString()}`,
    `session=${info.sessionID} | episode=${info.episode} | ledger=${info.ledgerError ? `invalid (${info.ledgerError})` : "parsed"}`,
    `verdict: ${info.decision.action}${info.decision.why ? ` — ${info.decision.why}` : ""}`,
    `open agent-owned: ${info.openAgent.length} | unregistered derived: ${info.unregistered.length} | human-only: ${human.length}`,
    `authorities on disk: ${Object.entries(info.proofs).filter(([, v]) => v).map(([k]) => k).join(", ") || "none"}`,
    "",
    "## Ledger findings",
    ...(info.validated.findings.length ? info.validated.findings.map((f) => `- [${f.severity.toUpperCase()}] ${f.id} ${f.item ? `${f.item} — ` : ""}${f.why}`) : ["- none"]),
    "## Derived residue not in the ledger (must be registered or closed)",
    ...(info.unregistered.length ? info.unregistered.slice(0, 20).map((d) => `- ${d.source} ${d.id} — ${d.title}`) : ["- none"]),
    "## Open items (agent-owned — the wave may not stop)",
    ...(info.openAgent.length ? info.openAgent.slice(0, 20).map((i) => `- ${i.id} [${i.source || "declared"}] ${i.title}${i.verify ? ` | verify: ${i.verify}` : ""}`) : ["- none — the wave may stop"]),
    "## Human-owned residue (authority re-read from disk)",
    ...(human.length ? human.slice(0, 20).map((i) => `- ${i.id} ${i.title} | reason: ${i.human_reason || "UNSET"} | authority: ${i.authority || "UNSET"}`) : ["- none"]),
    "",
  ]
  lines.push(`signature: sha256:${sha256(lines.join("\n"))}`)
  return atomicWrite(path.join(root, REPORT), lines.join("\n") + "\n")
}

// ---------- adapters ----------

async function setup(ctx) {
  debugLine(`setup enter keys=${Object.keys(ctx || {}).join(",")} location=${JSON.stringify((ctx && ctx.location) || null).slice(0, 160)}`)
  const directory = (ctx && ctx.location && typeof ctx.location.directory === "string" && ctx.location.directory)
    || (ctx && typeof ctx.directory === "string" ? ctx.directory : null)
    || (ctx && ctx.project && typeof ctx.project.directory === "string" ? ctx.project.directory : null)
  if (!directory) { debugLine("setup no-directory"); return }
  if (process.env.VIBEWEAVER_RESIDUE_DEBUG && !process.env.VIBEWEAVER_RESIDUE_DEBUG_DIR) {
    process.env.VIBEWEAVER_RESIDUE_DEBUG_DIR = path.join(directory, STATE_DIR)
  }
  const here = path.dirname(fileURLToPath(import.meta.url))
  debugLine(`setup enter dir=${directory}`)
  if (process.env.VIBEWEAVER_RESIDUE_DEBUG) process.env.VIBEWEAVER_RESIDUE_DEBUG_DIR = path.join(directory, STATE_DIR)
  const cores = CORE && UI ? { residue: CORE, ui: UI } : await loadCores(here)
  if (!cores) {
    debugLine("setup no-cores")
    console.warn("[vibeweaver-residue] core modules not found next to the plugin or in the skill dir — residue guard inactive")
    return
  }
  CORE = cores.residue
  UI = cores.ui
  const { log, promptSession, machine } = wireHost({
    directory,
    appLog: ctx.app && ctx.app.log,
    prompt: ctx.session && ctx.session.prompt,
    promptShape: "v2",
    sessionInfo: ctx.session && typeof ctx.session.get === "function" ? (id) => ctx.session.get({ sessionID: id }) : null,
  })
  debugLine(`setup machine-ready promptable=${typeof promptSession === "function"}`)
  const registrations = []
  try {
    const reg = await ctx.tool.hook("execute.after", (event) => {
      if (!event || event.status !== "completed") return
      if (event.tool !== "write" && event.tool !== "edit") return
      const target = event.input && (event.input.path || event.input.filePath || (event.input.args && event.input.args.path))
      const found = machine.observeWrite(event.sessionID, typeof target === "string" ? path.resolve(directory, target) : "")
      if (!found) return
      // Tool.Result content is a PARTS ARRAY on the real host; a frozen result
      // must never throw into the host (A-F1).
      try {
        const result = event.result
        if (result && typeof result === "object" && Array.isArray(result.content)) result.content.push({ type: "text", text: found.note })
        else if (result && typeof result === "object" && typeof result.content === "string") result.content += "\n" + found.note
        else if (result && typeof result === "object") result.metadata = { ...(result.metadata || {}), vibeweaverResidue: found.note }
        else return
        if (!noted.has(found.key)) { noted.add(found.key); if (noted.size > 200) noted.clear() }
      } catch {
        /* a note must never break a landed write */
      }
    })
    if (reg) registrations.push(reg)
  } catch {
    /* host without tool hooks: the idle pass still enforces */
  }
  const controller = new AbortController()
  void (async () => {
    try {
      for await (const event of ctx.event.subscribe({ signal: controller.signal })) {
        debugLine(`event ${event && event.type}`, (event && (event.data || event.properties)) || {})
        const sid = machine.observeEvent(event)
        if (sid) await machine.handleIdle(sid)
      }
    } catch {
      /* stream closed — the guard is advisory-safe */
    }
  })()
  return () => {
    controller.abort()
    for (const reg of registrations) {
      try {
        if (reg && typeof reg.dispose === "function") void reg.dispose()
      } catch {
        /* disposal best effort */
      }
    }
  }
}

async function server({ client, directory }) {
  debugLine(`server enter dir=${directory}`)
  const here = path.dirname(fileURLToPath(import.meta.url))
  const cores = CORE && UI ? { residue: CORE, ui: UI } : await loadCores(here)
  if (!cores) { debugLine("server no-cores"); return {} }
  CORE = cores.residue
  UI = cores.ui
  const { log, promptSession, machine } = wireHost({
    directory,
    appLog: client && client.app && client.app.log,
    prompt: client && client.session && client.session.prompt,
    promptShape: "v1",
    sessionInfo: client && client.session && typeof client.session.get === "function" ? (id) => client.session.get({ path: { id } }) : null,
  })
  debugLine(`server ready promptable=${typeof promptSession === "function"}`)
  return {
    "tool.execute.after": async (input, output) => {
      if (!input || (input.tool !== "write" && input.tool !== "edit")) return
      const target = input.args && (input.args.path || input.args.filePath)
      const found = machine.observeWrite(input.sessionID, typeof target === "string" ? path.resolve(directory, target) : "")
      if (found) {
        output.output = (output.output ? output.output + "\n" : "") + found.note
        if (!noted.has(found.key)) { noted.add(found.key); if (noted.size > 200) noted.clear() }
      }
    },
    event: async ({ event }) => {
      debugLine(`v1 event ${event && event.type}`, (event && (event.data || event.properties)) || {})
      const sid = machine.observeEvent(event)
      if (sid) await machine.handleIdle(sid)
    },
  }
}

export default { id: "vibeweaver-residue", server, setup }
