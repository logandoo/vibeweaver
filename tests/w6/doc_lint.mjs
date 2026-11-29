// doc_lint.mjs — cross-file consistency + budget lint for the vibeweaver dev tree.
// Dev-only (lives in tests/), NOT part of the sync payload.
// Catches the drift classes found in wave6: covenant-count mismatch (including
// shipped scripts/ fixtures), companion/root size budget breaches, dead
// relative links (file existence only — anchors are not validated).
// Usage: node tests/w6/doc_lint.mjs
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs"
import path from "node:path"

const ROOT = path.resolve(import.meta.dirname, "..", "..")
const PAYLOAD_MD = [
  "SKILL.md", "COMPLETION_GATE.md", "CODING_PRINCIPLES.md", "ENGINEERING_STD.md",
  "REFERENCE.md", "APPENDIX.md", "MEMORY_TEMPLATES.md", "MEMORY_RULES.md",
  "TESTING_PROTOCOLS.md", "WORKFLOWS_EXTENDED.md",
]
const fails = []
const read = (f) => readFileSync(path.join(ROOT, f), "utf8")
const scriptFiles = readdirSync(path.join(ROOT, "scripts"))
  .filter((f) => /\.(mjs|js|py)$/.test(f))
  .map((f) => `scripts/${f}`)
const countFiles = [...PAYLOAD_MD, "README.md", ...scriptFiles]
// CHANGELOG.md is deliberately excluded from the covenant-count scan: it is
// dated history and legitimately quotes old strings ("all 11 covenants" appears
// in the wave6 entry describing the fix). Live docs must be consistent; the
// changelog must stay verbatim.

// 1) size budgets: root < 49,000 B (T11); companions <= 45 KiB
const rootSize = statSync(path.join(ROOT, "SKILL.md")).size
if (rootSize >= 49000) fails.push(`SKILL.md ${rootSize}B >= 49000 (T11 guard)`)
for (const f of PAYLOAD_MD) {
  if (f === "SKILL.md") continue // root file has its own 49,000 B budget above
  const s = statSync(path.join(ROOT, f)).size
  if (s > 45 * 1024) fails.push(`${f} ${s}B > 45 KiB companion budget`)
}

// 2) covenant count: every "all N covenants" phrase must say 12 (payload md,
//    README/CHANGELOG, and shipped scripts/ fixtures); SKILL.md must carry COV-1..COV-12
for (const f of countFiles) {
  if (!existsSync(path.join(ROOT, f))) continue
  for (const m of read(f).matchAll(/all (\d+) covenants/g)) {
    if (m[1] !== "12") fails.push(`${f}: "all ${m[1]} covenants" (expected 12)`)
  }
}
const skill = read("SKILL.md")
for (let i = 1; i <= 12; i++) {
  if (!new RegExp(`COV-${i}(?!\\d)`).test(skill)) fails.push(`SKILL.md missing COV-${i}`)
}

// 3) cap/stall literal present in the three normative files
for (const f of ["SKILL.md", "COMPLETION_GATE.md", "TESTING_PROTOCOLS.md"]) {
  if (!read(f).includes("cap=5")) fails.push(`${f} missing the "cap=5" literal`)
}

// 4) dead relative markdown links (fenced blocks stripped)
const fenceRe = /^\s{0,3}(?:```|~~~)/
for (const f of PAYLOAD_MD) {
  const lines = read(f).split("\n")
  let inFence = false
  for (const ln of lines) {
    if (fenceRe.test(ln)) { inFence = !inFence; continue }
    if (inFence) continue
    for (const m of ln.matchAll(/\[([^\]]*)\]\(([^)]+)\)/g)) {
      const url = m[2]
      if (/^[a-z]+: ?/.test(url) || url.startsWith("#") || url.startsWith("<")) continue
      const target = url.split("#", 1)[0].trim()
      if (target && !existsSync(path.join(ROOT, target))) {
        fails.push(`${f} links to missing file: ${url}`)
      }
    }
  }
}

if (fails.length) {
  console.log(`doc_lint: ${fails.length} failure(s)`)
  for (const f of fails) console.log("  - " + f)
  process.exit(1)
}
console.log(`doc_lint: OK (root ${rootSize}B; ${PAYLOAD_MD.length} payload md)`)
