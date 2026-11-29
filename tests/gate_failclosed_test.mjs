// vibeweaver-gate FAIL-CLOSED adversarial suite (D4/D5 — PLAN §2 D4/D5,
// BLINDSPOTS BL-2/BL-3/BL-10). Separate from plugin_compat_test.mjs on
// purpose: that harness crashes at C5k (pre-existing) and would truncate
// these checks. Usage: node tests/gate_failclosed_test.mjs
// Exit 0 only when every expectation holds.
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs"
import { execFileSync } from "node:child_process"
import os from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"

const GATE_MODULE = path.resolve(import.meta.dirname, "..", "vibeweaver-gate.js")
const CANON_ASSERT = path.resolve(import.meta.dirname, "..", "scripts", "assert_artifacts.py")
const TMP = "/tmp/vw-gate-failclosed"
const results = []
let failures = 0

function rec(name, ok, detail) {
  results.push({ name, ok })
  if (!ok) failures++
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`)
}

const gateModule = await import(pathToFileURL(GATE_MODULE))
const gate = gateModule.default

function fixture(name) {
  const root = path.join(TMP, name)
  rmSync(root, { recursive: true, force: true })
  mkdirSync(path.join(root, "tests"), { recursive: true })
  mkdirSync(path.join(root, "src"), { recursive: true })
  writeFileSync(path.join(root, "tests", "verification_log.md"), "## Task: fixture\n- iter 1 PASS: x | diagnosis: n/a | changed: y\n")
  writeFileSync(path.join(root, "tests", "acceptance.md"), "> cap=5  stall=3×\n1. fixture\n")
  writeFileSync(path.join(root, ".gitignore"), ".DS_Store\n__pycache__/\n.venv/\nnode_modules/\n.pnpm-store/\n.env\n")
  return root
}

function writeAssert(root, src) {
  writeFileSync(path.join(root, "tests", "assert_artifacts.py"), src)
}

// Drive the gate's write path exactly as the v1 host does (execute.after).
async function gateWrite(root, relPath) {
  const hooks = await gate.server({ client: { app: { log: async () => {} } }, directory: root })
  const out = { output: "" }
  try {
    await hooks["tool.execute.after"]({ tool: "write", sessionID: "ses_gate", args: { filePath: relPath.startsWith("RAW:") ? root + "/" + relPath.slice(4) : path.join(root, relPath) } }, out)
    return { block: null, notes: out.output || "" }
  } catch (e) {
    return { block: e.message, notes: out.output || "" }
  }
}

// ---------- D4: "the check could not run" must BLOCK (5 review scenarios) ----------

{
  const root = fixture("missing-python")
  writeAssert(root, 'print("ASSERT FAILURES (1):")\nprint("  - nope")\nraise SystemExit(1)\n')
  const savedPath = process.env.PATH
  process.env.PATH = "" // python3 unresolvable — the review's "no python3" scenario
  const r = await gateWrite(root, "src/app.js")
  process.env.PATH = savedPath
  rec("D4-1 python3 missing -> BLOCK (fail-closed, was fail-open)", Boolean(r.block) && /python3 is not available/.test(r.block), (r.block || "NO BLOCK").slice(0, 100))
}

{
  const root = fixture("crash")
  writeAssert(root, 'raise RuntimeError("boom")\n')
  const r = await gateWrite(root, "src/app.js")
  rec("D4-2 assert script crash -> BLOCK", Boolean(r.block) && /crashed/.test(r.block), (r.block || "NO BLOCK").slice(0, 100))
}

{
  const root = fixture("timeout")
  writeAssert(root, "import time\ntime.sleep(30)\n")
  process.env.VIBEWEAVER_ASSERT_TIMEOUT_MS = "400"
  const r = await gateWrite(root, "src/app.js")
  delete process.env.VIBEWEAVER_ASSERT_TIMEOUT_MS
  rec("D4-3 assert script timeout -> BLOCK", Boolean(r.block) && /timed out/.test(r.block), (r.block || "NO BLOCK").slice(0, 100))
}

{
  const root = fixture("placeholder")
  writeAssert(root, "pass\n") // exits 0, no canonical result shape (Windows stub class)
  const r = await gateWrite(root, "src/app.js")
  rec("D4-4 placeholder/stub script (exit 0, no result) -> BLOCK", Boolean(r.block) && /placeholder\/stub/.test(r.block), (r.block || "NO BLOCK").slice(0, 100))
}

{
  const root = fixture("legacy-prose")
  // old copy: no --json; prose failure output without any keyword hints
  writeAssert(
    root,
    [
      "import argparse, sys",
      "ap = argparse.ArgumentParser()",
      "ap.add_argument('--existing', action='store_true')",
      "ap.add_argument('--backend-only', action='store_true')",
      "args, rest = ap.parse_known_args()",
      "if any(a == '--json' for a in sys.argv):",
      "    print('error: unrecognized arguments: --json')",
      "    raise SystemExit(2)",
      "print('ASSERT FAILURES (1):')",
      "print('  - some bare structural failure')",
      "raise SystemExit(1)",
    ].join("\n")
  )
  const r = await gateWrite(root, "src/app.js")
  rec("D4-5 legacy prose script: hint-free failure line still BLOCKS", Boolean(r.block) && /some bare structural failure/.test(r.block), (r.block || "NO BLOCK").slice(0, 120))
  rec("D4-5 legacy copy is reported as a non-blocking upgrade hint", /without --json/.test(r.block || "") || /upgrade/.test(r.block || ""), (r.block || "").slice(0, 120))
}

// ---------- D4: severity channel (JSON) ----------

{
  const root = fixture("json-severity")
  writeAssert(
    root,
    [
      "import json",
      "print(json.dumps({'ok': False, 'passes': 3, 'fails': [",
      "  {'code': '14', 'severity': 'block', 'detail': 'secret leaked: aws-access-key-id'},",
      "  {'code': '4', 'severity': 'warn', 'detail': 'memory index thin'},",
      "]}))",
      "raise SystemExit(1)",
    ].join("\n")
  )
  const r = await gateWrite(root, "src/app.js")
  rec("D4-6 JSON severity:block fails gate the write", Boolean(r.block) && /secret leaked/.test(r.block), (r.block || "NO BLOCK").slice(0, 120))
  rec("D4-6 JSON severity:warn stays advisory (in the warnings section)", /Non-blocking structure warnings/.test(r.block || "") && /memory index thin/.test(r.block || ""), (r.block || "").slice(0, 160))
}

{
  const root = fixture("json-ok")
  writeAssert(root, "import json\nprint(json.dumps({'ok': True, 'passes': 52, 'fails': []}))\n")
  const r = await gateWrite(root, "src/app.js")
  rec("D4-7 JSON ok:true passes the gate", r.block === null, r.block ? r.block.slice(0, 100) : "clean")
}

// ---------- D4: real assert_artifacts.py integration (review's 5 scenarios) ----------

function realFixture(name, mutate) {
  const root = fixture(name)
  execFileSync("git", ["init", "-q"], { cwd: root })
  execFileSync("git", ["config", "user.email", "g@test"], { cwd: root })
  execFileSync("git", ["config", "user.name", "g"], { cwd: root })
  execFileSync("git", ["add", "-u"], { cwd: root })
  execFileSync("git", ["add", ".gitignore"], { cwd: root })
  execFileSync("git", ["commit", "--allow-empty", "-qm", "backup: before changes"], { cwd: root })
  writeFileSync(path.join(root, "tests", "assert_artifacts.py"), readFileSync(CANON_ASSERT, "utf8"))
  // green scaffolding so the REAL assert can pass (memory + service scripts)
  mkdirSync(path.join(root, "memory"), { recursive: true })
  writeFileSync(path.join(root, "memory", "MEMORY.md"), "# Index\n- [T](topic.md)\n")
  writeFileSync(path.join(root, "memory", "topic.md"), "# t\n")
  mkdirSync(path.join(root, "script", "linux"), { recursive: true })
  for (const s of ["start.sh", "stop.sh", "restart.sh", "project_build.sh"]) {
    const p = path.join(root, "script", "linux", s)
    writeFileSync(p, "#!/bin/sh\nexit 0\n")
    chmodSync(p, 0o755)
  }
  writeFileSync(
    path.join(root, "tests", "verification_log.md"),
    "## Task: fixture\n- iter 1 PASS: smoke (evidence: scaffold, all 1/1 checks)\n- Baseline verified GREEN\n"
  )
  mutate(root)
  return root
}

{
  // review scenario: AWS key lands in an untracked file (the wave-scope scan)
  const root = realFixture("aws-key", (r) => {
    // `.env` is ignored by the generic fixture .gitignore; use a non-ignored
    // untracked source file to exercise the wave-scope secret scan.
    mkdirSync(path.join(r, "src"), { recursive: true })
    writeFileSync(path.join(r, "src", "leak.py"), "AWS_ACCESS_KEY_ID=" + "AKIA" + "0".repeat(16) + "\n")
  })
  const r = await gateWrite(root, "src/app.js")
  rec("D4-8 real assert: AWS key in wave scope -> BLOCK", Boolean(r.block) && /secret scan|credential-looking|AKIA/i.test(r.block), (r.block || "NO BLOCK").slice(0, 140))
}

{
  // review scenario: risk-tier change with no review package
  const root = realFixture("missing-review", (r) => {
    mkdirSync(path.join(r, "src", "auth"), { recursive: true })
    writeFileSync(path.join(r, "src", "auth", "guard.js"), "export const x = 1\n")
  })
  const r = await gateWrite(root, "src/app.js")
  rec("D4-9 real assert: risk-tier change without review package -> BLOCK", Boolean(r.block) && /review_package|A4\.9|risk-tier/i.test(r.block), (r.block || "NO BLOCK").slice(0, 140))
}

// ---------- D5: dependency-set cache (BL-2) ----------

{
  const root = fixture("cache")
  // the counter lives OUTSIDE tests/ (a file under tests/ would re-key the
  // dependency fingerprint on every run and defeat the cache)
  writeAssert(
    root,
    [
      "import json, pathlib",
      "p = pathlib.Path(__file__).resolve().parent.parent / 'runs.txt'",
      "p.write_text((p.read_text() if p.exists() else '') + 'x')",
      "print(json.dumps({'ok': True, 'passes': 1, 'fails': []}))",
    ].join("\n")
  )
  const runsFile = () => {
    try {
      return readFileSync(path.join(root, "runs.txt"), "utf8")
    } catch {
      return ""
    }
  }
  await gateWrite(root, "src/a.js")
  await gateWrite(root, "src/b.js")
  rec("D5-1 second write on unchanged deps is served from cache (script ran once)", runsFile().length === 1, `runs=${runsFile().length}`)
  // any dependency change must re-key: append to the log (evidence change)
  writeFileSync(path.join(root, "tests", "verification_log.md"), readFileSync(path.join(root, "tests", "verification_log.md"), "utf8") + "\n- iter 2 PASS: x | diagnosis: n/a | changed: y\n")
  await gateWrite(root, "src/c.js")
  rec("D5-2 evidence change invalidates the cache (no stale verdict)", runsFile().length === 2, `runs=${runsFile().length}`)
  // the assert script itself changing must also re-key
  writeFileSync(path.join(root, "tests", "assert_artifacts.py"), readFileSync(path.join(root, "tests", "assert_artifacts.py"), "utf8") + "\n# tweak\n")
  await gateWrite(root, "src/d.js")
  rec("D5-3 script change invalidates the cache", runsFile().length === 3, `runs=${runsFile().length}`)
}

// Review A1/B1 mutant-killer: a WAVE-DIFF change (new source file with a
// secret) must invalidate a cached green verdict — the content gates read
// `git diff HEAD` + untracked, so the cache key must see that surface.
{
  const root = realFixture("cache-diff", () => {})
  // warm the cache with a GREEN real run
  const r1 = await gateWrite(root, "src/ok.js")
  rec("D5-7 baseline wave is green (cache warmed)", r1.block === null, (r1.block || "clean").slice(0, 80))
  // the wave diff now gains an untracked source file with a credential —
  // nothing under tests/ changed; the cache MUST re-key and block
  writeFileSync(path.join(root, "src", "leak.js"), "export const k = 'api_" + "key=" + "a1b2c3d4e5f6g7h8i9j0'\n")
  const r2 = await gateWrite(root, "src/other.js")
  rec("D5-8 wave-diff change (new secret file) invalidates the cache -> BLOCK",
    Boolean(r2.block) && /secret scan|credential-looking/i.test(r2.block), (r2.block || "NO BLOCK — STALE GREEN").slice(0, 140))
  // re-review R1: content edits INSIDE a fully-untracked dir (porcelain
  // collapses it to `?? src/`) must re-key too
  mkdirSync(path.join(root, "src", "sub"), { recursive: true })
  writeFileSync(path.join(root, "src", "sub", "app.js"), "export const x = 1\n")
  await gateWrite(root, "src/other2.js") // warm over the new state
  writeFileSync(path.join(root, "src", "sub", "app.js"), "export const k = 'api_" + "key=" + "z9y8x7w6v5u4t3s2r1q0'\n")
  const r3 = await gateWrite(root, "src/other3.js")
  rec("D5-9 content edit inside untracked dir re-keys the cache -> BLOCK",
    Boolean(r3.block) && /secret scan|credential-looking/i.test(r3.block), (r3.block || "NO BLOCK — STALE GREEN").slice(0, 140))
}

// ---------- D5-10: path-count explosion is bounded, not a timeout/OOM ----------
{
  const root = realFixture("path-flood", () => {})
  mkdirSync(path.join(root, "scratch"), { recursive: true })
  for (let i = 0; i < 2500; i++) writeFileSync(path.join(root, "scratch", `f${i}.txt`), "x\n")
  const t0 = Date.now()
  const r = await gateWrite(root, "src/after-flood.js")
  const ms = Date.now() - t0
  rec("D5-10 2,500 untracked files -> bounded digest + repo-hygiene BLOCK",
    Boolean(r.block) && /repo-hygiene|untracked/i.test(r.block) && ms < 15000,
    `ms=${ms} ${(r.block || "NO BLOCK").slice(0, 160)}`)
}

// ---------- D5-11: a lossy digest must NOT serve a cached PASS ----------
{
  const root = realFixture("lossy-cache", () => {})
  const counter = path.join(os.tmpdir(), `vw-lossy-runs-${process.pid}-${Date.now()}`)
  process.env.VW_RUNS_FILE = counter
  // Counter lives OUTSIDE the work tree: writing it inside the repo would
  // change git status and re-key even the old stable-overflow implementation.
  writeFileSync(
    path.join(root, "tests", "assert_artifacts.py"),
    [
      "import json, os, pathlib",
      "p = pathlib.Path(os.environ['VW_RUNS_FILE'])",
      "p.write_text((p.read_text() if p.exists() else '') + 'x')",
      "print(json.dumps({'ok': True, 'passes': 1, 'fails': []}))",
    ].join("\n")
  )
  mkdirSync(path.join(root, "scratch"), { recursive: true })
  for (let i = 0; i < 2500; i++) writeFileSync(path.join(root, "scratch", `f${i}.txt`), "x\n")
  await gateWrite(root, "src/same.js")
  await gateWrite(root, "src/same.js")
  const runs = existsSync(counter) ? readFileSync(counter, "utf8").length : 0
  delete process.env.VW_RUNS_FILE
  rmSync(counter, { force: true })
  rec("D5-11 lossy digest never serves a cached PASS (same path 2x -> 2 assert runs)",
    runs === 2, `runs=${runs}`)
}

// ---------- D5-12: depth truncation is lossy, never cacheable ----------
{
  const root = realFixture("deep-lossy", () => {})
  const counter = path.join(os.tmpdir(), `vw-deep-runs-${process.pid}-${Date.now()}`)
  process.env.VW_RUNS_FILE = counter
  writeFileSync(
    path.join(root, "tests", "assert_artifacts.py"),
    [
      "import json, os, pathlib",
      "p = pathlib.Path(os.environ['VW_RUNS_FILE'])",
      "p.write_text((p.read_text() if p.exists() else '') + 'x')",
      "print(json.dumps({'ok': True, 'passes': 1, 'fails': []}))",
    ].join("\n")
  )
  let dir = path.join(root, "deep")
  for (let i = 0; i < 14; i++) dir = path.join(dir, `d${i}`)
  mkdirSync(dir, { recursive: true })
  writeFileSync(path.join(dir, "leaf.txt"), "x\n")
  await gateWrite(root, "src/same.js")
  await gateWrite(root, "src/same.js")
  const runs = existsSync(counter) ? readFileSync(counter, "utf8").length : 0
  delete process.env.VW_RUNS_FILE
  rmSync(counter, { force: true })
  rec("D5-12 depth-truncated digest never serves a cached PASS (same path 2x -> 2 runs)",
    runs === 2, `runs=${runs}`)
}

// ---------- D5-13: ignored secret files re-key both PASS and BLOCK ----------
{
  const root = realFixture("ignored-secret-cache", () => {})
  writeFileSync(
    path.join(root, "tests", "assert_artifacts.py"),
    [
      "import json, pathlib",
      "p = pathlib.Path(__file__).resolve().parent.parent / '.env'",
      "bad = p.exists() and 'AKIA' in p.read_text(errors='replace')",
      "fails = [] if not bad else [{'code': '14', 'severity': 'block', 'detail': 'secret'}]",
      "print(json.dumps({'ok': not bad, 'passes': 1, 'fails': fails}))",
    ].join("\n")
  )
  writeFileSync(path.join(root, ".env"), "SAFE=1\n")
  const r1 = await gateWrite(root, "src/one.js")
  writeFileSync(path.join(root, ".env"), "AWS_ACCESS_KEY_ID=" + "AKIA" + "0".repeat(16) + "\n")
  const r2 = await gateWrite(root, "src/two.js")
  writeFileSync(path.join(root, ".env"), "SAFE=2\n")
  const r3 = await gateWrite(root, "src/three.js")
  rec("D5-13 ignored .env re-keys: PASS -> BLOCK -> PASS",
    r1.block === null && Boolean(r2.block) && r3.block === null,
    `clean=${!r1.block} blocked=${Boolean(r2.block)} cleared=${!r3.block}`)
}

// ---------- D3: evidence-path exemption is traversal/symlink-safe ----------

{
  const root = fixture("traversal")
  writeAssert(root, 'print("ASSERT FAILURES (1):")\nprint("  - evidence missing")\nraise SystemExit(1)\n')
  const r = await gateWrite(root, "RAW:tests/../src/evil.js")
  rec("D3-1 tests/../src/evil.js no longer hides behind the evidence exemption", Boolean(r.block), r.block ? "gated (checked)" : "SKIPPED as evidence path — traversal escape")
  const ev = await gateWrite(root, "tests/new_evidence/shot.png")
  rec("D3-2 real tests/ writes stay exempt (evidence-fix path)", ev.block === null, ev.block ? ev.block.slice(0, 80) : "exempt")
  try {
    mkdirSync(path.join(root, "src", "target"), { recursive: true })
    rmSync(path.join(root, "tests", "lnk"), { force: true })
    symlinkSync(path.join(root, "src", "target"), path.join(root, "tests", "lnk"))
    const sym = await gateWrite(root, "tests/lnk/evil.js")
    rec("D3-3 symlinked tests/ dir pointing at src/ is not an evidence path", Boolean(sym.block), sym.block ? "gated (checked)" : "SKIPPED via symlink — escape")
  } catch (e) {
    rec("D3-3 symlinked tests/ dir pointing at src/ is not an evidence path", false, "fixture error: " + e.message)
  }
}

// ---------- D5: glob budget (§A7.16 trigger caps) ----------

{
  const root = fixture("glob-budget")
  mkdirSync(path.join(root, "memory"), { recursive: true })
  const topic = (name, triggers) =>
    writeFileSync(
      path.join(root, "memory", name),
      `---\ntype: reference\nstatus: ✅\ntriggers: ${triggers}\n---\n# ${name}\ncue body\n`
    )
  topic("ref_ok.md", "src/good/**")
  topic("ref_many_stars.md", "*/*/*/*.md") // 4 stars — over the budget
  topic("ref_long.md", "a".repeat(70)) // over the 64-char length cap
  const r = await gateWrite(root, "src/good/x.js")
  const notes = r.notes || ""
  rec("D5-4 in-budget trigger still cues (control)", /memory cue: memory\/ref_ok\.md/.test(notes), notes.slice(0, 120))
  rec("D5-5 over-budget glob (4 stars) is rejected (no cue, no wedge)", !/ref_many_stars/.test(notes), notes.slice(0, 120))
  rec("D5-6 over-length pattern (70 chars) is rejected", !/ref_long/.test(notes), notes.slice(0, 120))
}

// ---------- summary ----------
console.log("\n=== GATE FAIL-CLOSED: " + (results.length - failures) + "/" + results.length + " passed, " + failures + " failed ===")
if (failures > 0) {
  for (const r of results.filter((r) => !r.ok)) console.log("FAILED:", r.name)
}
process.exit(failures ? 1 : 0)
