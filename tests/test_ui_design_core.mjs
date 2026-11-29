#!/usr/bin/env node
// tests/test_ui_design_core.mjs — unit suite for scripts/vibeweaver-ui-core.js:
// design-spec audit (PAGE_DESIGN.html) +
// UI-copy audit (no explanatory/annotation copy in shipped interfaces).
// Pure logic, no network, no fixtures on disk. Run: node tests/test_ui_design_core.mjs
import assert from "node:assert/strict"
import { pathToFileURL } from "node:url"
import path from "node:path"
import { existsSync } from "node:fs"

const ROOT = path.resolve(import.meta.dirname, "..")
const CORE = (existsSync(path.join(ROOT, "scripts", "vibeweaver-ui-core.js")) ? path.join(ROOT, "scripts", "vibeweaver-ui-core.js") : path.join(ROOT, "vibeweaver", "scripts", "vibeweaver-ui-core.js"))
const core = await import(pathToFileURL(CORE).href)

let pass = 0
let fail = 0
function rec(name, ok, detail) {
  if (ok) { pass++; console.log(`PASS  ${name}${detail ? ` — ${detail}` : ""}`) }
  else { fail++; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`) }
}
const hardOf = (r) => (r.findings || []).filter((f) => f.severity === "hard")
const ids = (r) => (r.findings || []).map((f) => f.id).sort().join(",")
const has = (r, id) => (r.findings || []).some((f) => f.id === id)

// ---------- canonical compliant spec ----------
const GOOD_TOKENS = {
  colors: {
    primary: "#1A1C1E",
    "on-primary": "#FFF6EC",
    background: "#F7F5F2",
    surface: "#FFFFFF",
    text: "#1A1C1E",
    muted: "#6C7278",
    danger: "#B8422E",
  },
  typography: {
    h1: { fontFamily: "Public Sans", fontSize: "48px", fontWeight: 600, lineHeight: 1.1 },
    body: { fontFamily: "Public Sans", fontSize: "16px", fontWeight: 400, lineHeight: 1.5 },
    label: { fontFamily: "Space Grotesk", fontSize: "12px", fontWeight: 500, lineHeight: 1.2 },
  },
  spacing: { sm: "8px", md: "16px", lg: "24px" },
  radius: { sm: "4px", md: "8px" },
  elevation: { card: "0 1px 2px rgba(0,0,0,.08)" },
  motion: { fast: "100ms", base: "200ms", easing: "cubic-bezier(.2,0,.2,1)" },
  contrast: [
    { background: "{colors.background}", foreground: "{colors.text}", usage: "body text" },
    { background: "{colors.primary}", foreground: "{colors.on-primary}", usage: "primary button" },
    { background: "{colors.surface}", foreground: "{colors.muted}", usage: "caption", size: "large" },
  ],
}
const specOf = ({ sections = ["philosophy", "palette", "system", "mockup"], tokens = GOOD_TOKENS, mockupInner = `<div data-screen="dashboard"><h2>Invoices</h2><p>3 overdue</p><button>Send reminder</button></div>`, tokensJson = JSON.stringify(tokens, null, 2) } = {}) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Invoices — UI Design Spec</title>
<style>:root{${Object.entries(tokens.colors || {}).map(([k, v]) => `--vw-color-${k}: ${v};`).join("")}}</style>
</head><body>
${sections.includes("philosophy") ? `<section data-design="philosophy"><h1>Design philosophy</h1><p>A calm ledger: ink on warm limestone, one clay accent for the single action that matters. Dense data, spacious chrome.</p></section>` : ""}
${sections.includes("palette") ? `<section data-design="palette"><h1>Color palette</h1><ul><li><span class="sw" style="background:#1A1C1E"></span> Primary #1A1C1E — headlines and core text</li><li><span class="sw" style="background:#B8422E"></span> Danger #B8422E — destructive only</li></ul></section>` : ""}
${sections.includes("system") ? `<section data-design="system"><h1>Design system</h1><h2>Type scale</h2><p>h1 48/1.1 · body 16/1.5 · label 12 caps</p><h2>Spacing</h2><p>8 / 16 / 24</p><h2>Components</h2><p>Button: default, hover, focus-visible, disabled, loading.</p><h2>Breakpoints</h2><p>1280 / 900 / 480</p></section>` : ""}
${sections.includes("mockup") ? `<section data-design="mockup"><h1>High-fidelity UI</h1>${mockupInner}</section>` : ""}
<script type="application/json" id="vw-design-tokens">${tokensJson}</script>
</body></html>`

// ---------- contrast math ----------
{
  const r = core.contrastRatio("#000000", "#FFFFFF")
  rec("UD1 contrastRatio black/white = 21", Math.abs(r - 21) < 0.01, `got=${r}`)
  const r2 = core.contrastRatio("#777777", "#FFFFFF")
  rec("UD2 contrastRatio #777/#fff ≈ 4.48 (AA fail boundary)", r2 > 4.4 && r2 < 4.6, `got=${r2}`)
  rec("UD3 contrastRatio handles 3-digit hex + rgb()", Math.abs(core.contrastRatio("#fff", "#000") - 21) < 0.01 && core.contrastRatio("rgb(0,0,0)", "#fff") > 20.9)
  rec("UD4 contrastRatio returns null on garbage", core.contrastRatio("nope", "#fff") === null)
}

// ---------- design spec: compliant ----------
{
  const res = core.designSpecAudit(specOf())
  rec("UD5 compliant spec → ok, no hard findings", res.ok && hardOf(res).length === 0, ids(res))
  rec("UD6 spec declarations parsed", res.declared && res.declared.colors && res.declared.colors.primary === "#1A1C1E")
  rec("UD7 spec screens counted", res.screens.length === 1, `screens=${JSON.stringify(res.screens.map((s) => s.name))}`)
}

// ---------- design spec: missing sections ----------
{
  for (const missing of ["philosophy", "palette", "system", "mockup"]) {
    const sections = ["philosophy", "palette", "system", "mockup"].filter((s) => s !== missing)
    const res = core.designSpecAudit(specOf({ sections }))
    rec(`UD8 missing "${missing}" → hard DS-SECTION`, has(res, "DS-SECTION") && hardOf(res).some((f) => f.why.includes(missing)), ids(res))
  }
  const zh = `<!doctype html><html><body>
<section><h1>设计理念</h1><p>克制的账本：墨色标题承载层级，暖石灰底降低长时间核对发票的视觉疲劳，单一陶土色只用于唯一的关键行动与破坏性确认。信息密度集中在表格，留白集中在操作区，让扫描路径始终是先看金额、再看状态、最后行动。</p></section>
<section><h1>配色方案</h1><p>Primary #1A1C1E 用于标题与核心文本，提供最强可读性；Neutral #F7F5F2 作为页面底，比纯白更柔和；Danger #B8422E 仅用于逾期与不可逆操作，避免与主行动色竞争注意力；边框与元信息统一使用 Secondary #6C7278。</p></section>
<section><h1>设计方案</h1><p>字阶：h1 48/1.1、h2 24/1.2、body 16/1.5、label 12 大写并加字距；间距 8/16/24/40 四档；圆角 4 与 8；卡片投影 0 1px 2px；动效 100ms 与 200ms，缓动 cubic-bezier(.2,0,.2,1)；按钮态 default、hover、focus-visible、disabled、loading；断点 1280、900、480。</p></section>
<section><h1>高保真界面</h1><div data-screen="发票"><h2>发票</h2><p>3 张逾期 · ¥8,600</p><button>发送提醒</button></div></section>
<script type="application/json" id="vw-design-tokens">${JSON.stringify(GOOD_TOKENS)}</script>
</body></html>`
  const res = core.designSpecAudit(zh)
  rec("UD8b Chinese heading aliases satisfy the section contract", res.ok && hardOf(res).length === 0, ids(res))
}

// ---------- design spec: token block ----------
{
  const noTokens = specOf().replace(/<script type="application\/json"[^>]*>[\s\S]*?<\/script>/, "")
  rec("UD9 missing token block → hard DS-TOKENS", has(core.designSpecAudit(noTokens), "DS-TOKENS"))
  const badJson = specOf({ tokensJson: "{colors: oops" })
  rec("UD10 malformed token JSON → hard DS-TOKENS", has(core.designSpecAudit(badJson), "DS-TOKENS"))
  const noColors = specOf({ tokens: { typography: GOOD_TOKENS.typography } })
  rec("UD11 tokens without colors → hard DS-TOKENS", has(core.designSpecAudit(noColors), "DS-TOKENS"))
  const named = specOf({ tokens: { ...GOOD_TOKENS, colors: { primary: "rebeccapurple", "on-primary": "#FFF6EC", background: "#F7F5F2", text: "#1A1C1E" } } })
  rec("UD12 non-hex color token → hard DS-HEX", has(core.designSpecAudit(named), "DS-HEX"))
}

// ---------- design spec: contrast ----------
{
  const low = JSON.parse(JSON.stringify(GOOD_TOKENS))
  low.contrast[0] = { background: "{colors.background}", foreground: "{colors.muted}", usage: "body text" }
  const res = core.designSpecAudit(specOf({ tokens: low }))
  const hit = (res.findings || []).find((f) => f.id === "DS-CONTRAST")
  rec("UD13 low-contrast pair → hard DS-CONTRAST with measured ratio", !!hit && /\d\.\d+/.test(hit.why), hit && hit.why)
  const large = JSON.parse(JSON.stringify(GOOD_TOKENS))
  large.contrast = [{ background: "{colors.background}", foreground: "{colors.muted}", usage: "display", size: "large" }]
  rec("UD14 large-text pair ≥3:1 passes", !has(core.designSpecAudit(specOf({ tokens: large })), "DS-CONTRAST"))
  const none = JSON.parse(JSON.stringify(GOOD_TOKENS))
  delete none.contrast
  rec("UD15 no declared pairs → hard DS-CONTRAST-UNDECLARED", has(core.designSpecAudit(specOf({ tokens: none })), "DS-CONTRAST-UNDECLARED"))
  const unres = { ...GOOD_TOKENS, contrast: [{ background: "{colors.nope}", foreground: "{colors.text}", usage: "x" }] }
  rec("UD17 pair referencing an unknown token → hard DS-CONTRAST", has(core.designSpecAudit(specOf({ tokens: unres })), "DS-CONTRAST"))
}

// ---------- design spec: placeholder / mockup shape ----------
{
  const lorem = specOf({ mockupInner: `<div data-screen="dash"><p>Lorem ipsum dolor sit amet</p></div>` })
  rec("UD18 lorem in a screen → hard DS-PLACEHOLDER", has(core.designSpecAudit(lorem), "DS-PLACEHOLDER"))
  const todo = specOf({ mockupInner: `<div data-screen="dash"><p>TODO: real copy</p><h2>Invoices</h2><p>3 overdue</p></div>` })
  rec("UD19 an author marker in a screen → hard DS-PLACEHOLDER", has(core.designSpecAudit(todo), "DS-PLACEHOLDER"))
  const column = specOf({ mockupInner: `<div data-screen="board"><h3>TODO</h3><p>Invoice retry</p><p>Send reminder</p></div>` })
  rec("UD19b a Kanban column labelled TODO is not an author marker", !has(core.designSpecAudit(column), "DS-PLACEHOLDER"), ids(core.designSpecAudit(column)))
  const noScreen = specOf({ mockupInner: `<p>we will add screens later</p>` })
  rec("UD20 mockup section without any data-screen → hard DS-MOCKUP", has(core.designSpecAudit(noScreen), "DS-MOCKUP"))
  const thin = specOf({ mockupInner: `<div data-screen="dash"><p>Invoices</p></div>` })
  rec("UD21 screen with <3 copy nodes → hard DS-MOCKUP-THIN", has(core.designSpecAudit(thin), "DS-MOCKUP-THIN"))
  const imgOnly = specOf({ mockupInner: `<div data-screen="dash"><img src="shot.png" alt="Dashboard"></div>` })
  const imgRes = core.designSpecAudit(imgOnly)
  rec("UD22 screenshot-only screen → warn, never hard", has(imgRes, "DS-MOCKUP-STATIC") && hardOf(imgRes).length === 0, ids(imgRes))
}

// ---------- design spec: token parity against implementation ----------
{
  const css = `:root{--vw-color-primary: #1A1C1E; --vw-color-text: #1A1C1E; --vw-space-md: 16px;}\n.btn{background:#FF0000;color:var(--vw-color-on-primary)}`
  const res = core.designSpecAudit(specOf(), { codeSources: [{ path: "src/app.css", kind: "css", text: css }] })
  rec("UD23 undeclared literal color in CSS → hard DS-PARITY", has(res, "DS-PARITY") && hardOf(res).some((f) => /#FF0000/i.test(f.why)), ids(res))
  const drift = css.replace("--vw-color-primary: #1A1C1E", "--vw-color-primary: #123456")
  const res2 = core.designSpecAudit(specOf(), { codeSources: [{ path: "src/app.css", kind: "css", text: drift }] })
  rec("UD24 token value drift → hard DS-PARITY", has(res2, "DS-PARITY") && hardOf(res2).some((f) => /drift/i.test(f.why)), ids(res2))
  const clean = `:root{--vw-color-primary:#1A1C1E;--vw-color-on-primary:#FFF6EC}\n.btn{background:var(--vw-color-primary);color:var(--vw-color-on-primary)}`
  const res3 = core.designSpecAudit(specOf(), { codeSources: [{ path: "src/app.css", kind: "css", text: clean }] })
  rec("UD25 token-faithful CSS → no DS-PARITY", !has(res3, "DS-PARITY"), ids(res3))
  const unknownVar = `.x{color:var(--vw-color-accent)}`
  const res4 = core.designSpecAudit(specOf(), { codeSources: [{ path: "src/app.css", kind: "css", text: unknownVar }] })
  rec("UD26 undeclared token reference → hard DS-PARITY", has(res4, "DS-PARITY"))
}

// ---------- UI copy audit: compliant product copy (false-positive guard) ----------
{
  const okHtml = `<!doctype html><html><body>
  <script>const note = "This page shows nothing interesting"; const hint = "click here to continue";</script>
  <style>.x::after{content:"TODO"}</style>
  <!-- this page is only a note: lorem ipsum -->
  <header><h1>Invoices</h1><nav><a href="/p">Projects</a></nav></header>
  <section><h2>Overdue</h2><p>3 invoices · $1,240</p>
    <table><thead><tr><th>Due</th><th>Amount</th></tr></thead><tbody><tr><td>12 Mar</td><td>$410</td></tr></tbody></table>
    <button>Send reminder</button><button aria-label="Archive invoice">Archive</button>
    <input id="q" aria-label="Search invoices" autocomplete="off">
  </section>
  <p class="empty">No overdue invoices</p>
  <div role="alert">Choose a date with at least 8 characters</div>
  </body></html>`
  const res = core.uiCopyAudit(okHtml, { path: "src/pages/invoices.html" })
  rec("UD27 compliant product copy → 0 hard findings", hardOf(res).length === 0, JSON.stringify(hardOf(res).map((f) => [f.id, f.text])))
  rec("UD28 code/comments/style are not UI copy", !res.findings.some((f) => /nothing interesting|lorem ipsum|click here to continue/i.test(f.text || "")), JSON.stringify(res.findings.map((f) => f.text)))
  rec("UD29 findings carry path + rule id + severity", res.findings.every((f) => f.path && f.id && f.severity))
}

// ---------- UI copy: hard classes ----------
{
  const cases = [
    ["UC-META", `<p>本页面用于管理你的发票与提醒。</p>`],
    ["UC-META", `<p>This section shows the invoices that are overdue.</p>`],
    ["UC-META", `<p>说明：下方表格展示本月全部订单。</p>`],
    ["UC-META", `<p>如下所示，右侧面板是统计数据。</p>`],
    ["UC-HOWTO", `<p>Click here to see your invoices</p>`],
    ["UC-HOWTO", `<p>Use the dropdown to choose a region</p>`],
    ["UC-HOWTO", `<p>点击此按钮导出报表</p>`],
    ["UC-HOWTO", `<p>在此输入城市名称</p>`],
    ["UC-AUTHOR", `<p>TODO: wire this to the API</p>`],
    ["UC-AUTHOR", `<p>占位文本</p>`],
    ["UC-AUTHOR", `<h2>Sample text</h2>`],
    ["UC-PLACEHOLDER", `<p>{{invoice.total}}</p>`],
    ["UC-PLACEHOLDER", `<td>[object Object]</td>`],
    ["UC-PLACEHOLDER", `<td>undefined</td>`],
  ]
  for (const [want, body] of cases) {
    const res = core.uiCopyAudit(`<html><body>${body}</body></html>`, { path: "t.html" })
    rec(`UD27 ${want} fires on ${JSON.stringify(body).slice(0, 46)}`, has(res, want) && hardOf(res).some((f) => f.id === want), ids(res))
  }
}

// ---------- UI copy: warn classes never hard ----------
{
  const long = `<p>${"The invoice was paid on time. ".repeat(6)}</p>`
  const r1 = core.uiCopyAudit(`<html><body>${long}</body></html>`, { path: "l.html" })
  rec("UD28 long copy → UC-LONG warn only", has(r1, "UC-LONG") && hardOf(r1).length === 0, ids(r1))
  const gizmo = `<button>Submit</button><button>OK</button>`
  const r2 = core.uiCopyAudit(`<html><body>${gizmo}</body></html>`, { path: "g.html" })
  rec("UD29 bare widget label → UC-GIZMO warn only", has(r2, "UC-GIZMO") && hardOf(r2).length === 0, ids(r2))
  const term = `<nav><a>Workspace</a><a>Team</a></nav>`
  const r3 = core.uiCopyAudit(`<html><body>${term}</body></html>`, { path: "t.html" })
  rec("UD30 mixed synonyms → UC-TERM warn only", has(r3, "UC-TERM") && hardOf(r3).length === 0, ids(r3))
  const tip = `<button title="Deletes the invoice permanently"></button>`
  const r4 = core.uiCopyAudit(`<html><body>${tip}</body></html>`, { path: "i.html" })
  rec("UD31 icon-only button with title-only meaning → UC-TIP warn", has(r4, "UC-TIP"), ids(r4))
}

// ---------- extraction across template dialects ----------
{
  const jsx = `export const Page = () => (<div><h2>Releases</h2><p>This page lists all releases.</p><button aria-label="Run the selected job">Run</button></div>)`
  const res = core.uiCopyAudit(jsx, { path: "src/Releases.tsx" })
  rec("UD32 JSX text + aria-label are audited", has(res, "UC-META"), ids(res))
  const vue = `<template><p>本页面用于展示发布记录</p><span>{{ msg }}</span></template><script>export default {data(){return {msg:'本页面用于展示' }}}<\/script>`
  const res2 = core.uiCopyAudit(vue, { path: "src/Page.vue" })
  // A-F5: {{ msg }} is Vue SOURCE syntax, never rendered debris — flagging it
  // failed every Vue app. Mustache is only a finding in plain HTML.
  rec("UD33 Vue template audited; script data ignored; mustache is not debris", has(res2, "UC-META") && !has(res2, "UC-PLACEHOLDER"), ids(res2))
  const htmlMustache = core.uiCopyAudit(`<p>{{invoice.total}}</p>`, { path: "t.html" })
  rec("UD33b mustache in a plain HTML page IS debris", has(htmlMustache, "UC-PLACEHOLDER"), ids(htmlMustache))
  const jsxTpl = core.uiCopyAudit(`export const A = () => <p>Total \${n} invoices</p>`, { path: "src/A.tsx" })
  rec("UD33c \${} inside JSX source is not rendered debris", !has(jsxTpl, "UC-PLACEHOLDER"), ids(jsxTpl))
  const noun = core.uiCopyAudit(`<p>Rename this page?</p><p>Move this page to Trash</p>`, { path: "n.html" })
  rec("UD33d the product's own noun phrase is not meta narration", !has(noun, "UC-META"), ids(noun))
  const dlg = core.uiCopyAudit(`const go = () => { alert("Please click here to continue") }`, { path: "src/x.tsx" })
  rec("UD33e imperative dialogs are audited too", has(dlg, "UC-HOWTO"), ids(dlg))
  const cat = core.uiCopyAudit(`{"title":"本页面用于管理发票","ok":"Save changes"}`, { path: "src/i18n/en.json" })
  rec("UD33f i18n catalog values are audited", has(cat, "UC-META"), ids(cat))
  const prose = core.uiCopyAudit(`<p>Rows where value is null are hidden.</p><h3>Placeholder</h3><p>Disclaimer: this is not medical advice.</p>`, { path: "p.html" })
  rec("UD33g prose null / a Placeholder label / a disclaimer are not hard findings", hardOf(prose).length === 0, JSON.stringify(hardOf(prose).map((f) => [f.id, f.text])))
  const txt = `This section explains the export flow.`
  const res3 = core.uiCopyAudit(txt, { path: "src/copy.tsx", kind: "text" })
  rec("UD34 bare text source is audited", has(res3, "UC-META"), ids(res3))
}

// ---------- CLI (the agent-facing path must behave like the library) ----------
{
  const { execFileSync } = await import("node:child_process")
  const { writeFileSync, mkdtempSync } = await import("node:fs")
  const os = await import("node:os")
  const dir = mkdtempSync(path.join(os.tmpdir(), "vw-ui-cli-"))
  const bad = path.join(dir, "page.html")
  const cap = path.join(dir, "capture.txt")
  writeFileSync(bad, "<div>本页面用于展示所有发票记录</div><p>Send reminder</p>")
  writeFileSync(cap, "本页面用于展示所有发票记录\nSend reminder\n")
  const run = (args) => {
    const argv = [(existsSync(path.join(ROOT, "scripts", "vibeweaver-ui-core.js")) ? path.join(ROOT, "scripts", "vibeweaver-ui-core.js") : path.join(ROOT, "vibeweaver", "scripts", "vibeweaver-ui-core.js")), ...args]
    try { return { out: execFileSync(process.execPath, argv, { encoding: "utf8" }), code: 0 } }
    catch (e) { return { out: String(e.stdout || "") + String(e.stderr || ""), code: e.status } }
  }
  const r1 = run(["copy", bad])
  rec("UD38 CLI copy on a source file exits 1 on a hard finding", r1.code === 1 && /UC-META/.test(r1.out || r1.code), JSON.stringify(r1).slice(0, 120))
  const r2 = run(["copy", cap, "--text"])
  rec("UD39 CLI copy --text audits a runtime capture", r2.code === 1 && /UC-META/.test(r2.out || ""), JSON.stringify(r2).slice(0, 120))
  const r3 = run(["contrast", "#777777", "#ffffff"])
  rec("UD40 CLI contrast prints the measured ratio and fails under AA", r3.code === 1 && /4\.4\d:1/.test(r3.out || ""), JSON.stringify(r3).slice(0, 80))
  const good = path.join(dir, "ok.html")
  writeFileSync(good, "<h2>Invoices</h2><p>3 overdue</p><button>Send reminder</button>")
  const r4 = run(["copy", good])
  rec("UD41 CLI copy exits 0 on compliant copy", r4.code === 0, JSON.stringify(r4).slice(0, 140))
  const { rmSync } = await import("node:fs")
  rmSync(dir, { recursive: true, force: true })
}

// ---------- rule table coherence ----------
{
  const table = core.UI_COPY_RULES || []
  rec("UD35 UI_COPY_RULES ids are unique + severity declared", new Set(table.map((r) => r.id)).size === table.length && table.every((r) => r.severity === "hard" || r.severity === "warn"))
  rec("UD36 every documented rule id exists in the table", ["UC-META", "UC-HOWTO", "UC-AUTHOR", "UC-PLACEHOLDER", "UC-LONG", "UC-TERM", "UC-GIZMO", "UC-TIP"].every((id) => table.some((r) => r.id === id)), table.map((r) => r.id).join(","))
  rec("UD37 DESIGN_SECTIONS is the 4-part contract", JSON.stringify(core.DESIGN_SECTIONS) === JSON.stringify(["philosophy", "palette", "system", "mockup"]), JSON.stringify(core.DESIGN_SECTIONS))
}

console.log(`\n=== UI DESIGN CORE: ${pass} passed, ${fail} failed ===`)
process.exit(fail ? 1 : 0)
