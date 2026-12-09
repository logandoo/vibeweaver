// vibeweaver UI core — design-spec + interface-copy auditors (pure, no I/O).
// §UD1-§UD3 PAGE_DESIGN.html is a DESIGN SPEC written before any frontend code
// (philosophy · palette with measured contrast · system tokens · high-fidelity
// screens + one machine-readable block the implementation consumes verbatim).
// §UD4 shipped copy carries product meaning only — never explanations ABOUT the
// interface. Functions are total and return { ok, findings, … } so the guard and
// the CLI share ONE implementation.

export const DESIGN_SECTIONS = ["philosophy", "palette", "system", "mockup"]

// A section counts when it is declared with data-design="<name>" OR when a
// heading matches one of these aliases; in both cases it must carry substance.
export const DESIGN_SECTION_ALIASES = {
  philosophy: [/design\s*philosophy/i, /brand\s*(?:and|&)\s*style/i, /设计理念/, /设计原则/, /品牌与风格/],
  palette: [/colou?rs?\b.*\bpal?ette|\bpal?ette\b.*\bcolou?rs?\b/i, /^colou?rs?\b/i, /配色(?:方案|系统)?/, /色彩(?:系统|方案)?/],
  system: [/design\s*system/i, /ui\s*(?:kit|system)/i, /设计方案/, /设计规范/, /视觉(?:规范|系统)/],
  mockup: [/high[-\s]fidelity/i, /\bmock-?ups?\b/i, /\bscreens\b/i, /高保真(?:界面|稿|原型)?/, /界面(?:预览|稿)/],
}

const SECTION_MIN_CHARS = 80
// CJK glyphs carry roughly twice the payload of a Latin word, so substance is
// weighted, not counted in raw characters.
const sectionWeight = (s) => {
  const t = String(s || "")
  const cjk = (t.match(/[\u3000-\u9fff\uf900-\ufaff]/g) || []).length
  return t.length + cjk
}
const HEX_COLOR_RE = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const FUNC_COLOR_RE = /^(?:rgb|rgba|hsl|hsla|oklch|oklab|color)\(/i
const SPEC_BLOCK_ID = "vw-design-tokens"
const PLACEHOLDER_HTML_RE = /\b(?:lorem\s+ipsum|dolor\s+sit\s+amet)\b|待补充|占位(?:符|文本)?|示例(?:文本|数据)|临时(?:文本|内容)/i
const TODO_RE = /\b(?:TODO|FIXME|XXX|HACK|WIP)\b\s*[:：(\[]/

// ---------- helpers ----------

const stripNoise = (html) => String(html || "")
  .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
  .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
  .replace(/<!--[\s\S]*?-->/g, " ")

const plainText = (html) => stripNoise(html)
  .replace(/<[^>]*>/g, " ")
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<")
  .replace(/&gt;/g, ">").replace(/&quot;/g, '"')
  .replace(/\s+/g, " ")
  .trim()

const lineAt = (src, at) => String(src || "").slice(0, Math.max(0, at)).split("\n").length

function clampText(s, n = 160) {
  const t = String(s || "").replace(/\s+/g, " ").trim()
  return t.length > n ? `${t.slice(0, n - 1)}…` : t
}

// ---------- §UD2 design spec block ----------

export function parseDesignTokens(html) {
  const m = String(html || "").match(new RegExp(
    `<script[^>]*\\bid\\s*=\\s*["']${SPEC_BLOCK_ID}["'][^>]*>([\\s\\S]*?)</script>`, "i"))
  if (!m) return { value: null, raw: null, at: -1, error: "no-spec-block" }
  try {
    const parsed = JSON.parse(m[1])
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { value: null, raw: m[1], at: m.index, error: "not-an-object" }
    }
    return { value: parsed, raw: m[1], at: m.index, error: null }
  } catch (e) {
    return { value: null, raw: m[1], at: m.index, error: `invalid-json: ${e.message}` }
  }
}

// Flatten the declared tree to `path -> scalar` so refs and CSS vars resolve.
export function flattenTokens(value, prefix = "", out = {}) {
  if (!value || typeof value !== "object") return out
  for (const [k, v] of Object.entries(value)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === "object" && !Array.isArray(v)) flattenTokens(v, key, out)
    else out[key] = v
  }
  return out
}

export function resolveSpecRef(value, flat) {
  const m = String(value || "").trim().match(/^\{([^}]+)\}$/)
  if (!m) return { ok: true, value }
  const hit = flat[m[1]]
  return hit === undefined ? { ok: false, value: null } : { ok: true, value: hit }
}

export function parseColor(value) {
  const s = String(value || "").trim().toLowerCase()
  if (HEX_COLOR_RE.test(s)) {
    let h = s.slice(1)
    if (h.length === 3 || h.length === 4) h = h.split("").map((c) => c + c).join("").slice(0, 6)
    if (h.length === 8) h = h.slice(0, 6)
    const n = parseInt(h, 16)
    if (!Number.isFinite(n)) return null
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  }
  const fn = s.match(/^(rgba?|hsla?|oklch|oklab|color)\(([^)]*)\)/)
  if (fn && /^rgba?$/.test(fn[1])) {
    const parts = fn[2].split(/[,/\s]+/).filter(Boolean).map(parseFloat)
    if (parts.length < 3 || parts.some((x) => !Number.isFinite(x))) return null
    return [parts[0], parts[1], parts[2]]
  }
  if (fn && /^hsla?$/.test(fn[1])) {
    const parts = fn[2].split(/[,/\s]+/).filter(Boolean).map(parseFloat)
    if (parts.length < 3 || parts.some((x) => !Number.isFinite(x))) return null
    return hslToRgb(parts[0], parts[1], parts[2])
  }
  return null
}

function hslToRgb(h, s, l) {
  const hh = (((h % 360) + 360) % 360) / 360
  const ss = Math.min(100, Math.max(0, s)) / 100
  const ll = Math.min(100, Math.max(0, l)) / 100
  if (ss === 0) { const v = Math.round(ll * 255); return [v, v, v] }
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss
  const p = 2 * ll - q
  const f = (t) => {
    let x = t
    if (x < 0) x += 1
    if (x > 1) x -= 1
    if (x < 1 / 6) return p + (q - p) * 6 * x
    if (x < 1 / 2) return q
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6
    return p
  }
  return [Math.round(f(hh + 1 / 3) * 255), Math.round(f(hh) * 255), Math.round(f(hh - 1 / 3) * 255)]
}

const channel = (c) => {
  const x = Math.min(255, Math.max(0, c)) / 255
  return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
}

// WCAG 2.1 contrast ratio. null when either side is not parseable.
export function contrastRatio(bg, fg) {
  const a = parseColor(bg)
  const b = parseColor(fg)
  if (!a || !b) return null
  const lum = (rgb) => 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2])
  const l1 = lum(a)
  const l2 = lum(b)
  return Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100
}

// ---------- §UD1 design-spec audit ----------

export function designSectionMap(html) {
  const clean = stripNoise(html)
  const map = {}
  const marks = []
  const re = /data-design\s*=\s*["']([a-z][a-z-]*)["']/gi
  let m
  while ((m = re.exec(clean))) marks.push({ name: m[1].toLowerCase(), at: m.index })
  marks.sort((a, b) => a.at - b.at)
  marks.forEach((mark, i) => {
    const end = i + 1 < marks.length ? marks[i + 1].at : clean.length
    map[mark.name] = `${map[mark.name] || ""} ${plainText(clean.slice(mark.at, end))}`
  })
  // Heading aliases fill in a section nobody gave a data-design marker.
  const headRe = /<h([1-4])[^>]*>([\s\S]*?)<\/h\1>/gi
  let h
  while ((h = headRe.exec(clean))) {
    const title = plainText(h[2])
    if (!title) continue
    const name = DESIGN_SECTIONS.find((s) => (DESIGN_SECTION_ALIASES[s] || []).some((r) => r.test(title)))
    if (!name || (map[name] || "").trim().length >= SECTION_MIN_CHARS) continue
    const rest = clean.slice(h.index + h[0].length)
    const next = rest.search(/<h[1-4]\b/i)
    const body = plainText(next >= 0 ? rest.slice(0, next) : rest.slice(0, 4000))
    map[name] = `${map[name] || ""} ${title} ${body}`
  }
  return map
}

export function screensOf(html) {
  const clean = stripNoise(html)
  const out = []
  const re = /<([a-z0-9]+)\b[^>]*\bdata-screen\s*=\s*(["'])(.*?)\2[^>]*>/gi
  let m
  while ((m = re.exec(clean))) {
    const tail = clean.slice(m.index + m[0].length)
    // depth-counted close: a screen built from nested <div>s used to end at the
    // first nested close, hiding its copy (both a false thin-screen finding and
    // a missed placeholder) — reviewer A-F11
    const tag = m[1]
    const scan = new RegExp(`</?${tag}\b`, "gi")
    let depth = 1
    let cut = -1
    let s
    while ((s = scan.exec(tail))) {
      depth += s[0][1] === "/" ? -1 : 1
      if (depth === 0) { cut = s.index; break }
    }
    const inner = cut >= 0 ? tail.slice(0, cut) : tail.slice(0, 8000)
    out.push({
      name: m[3],
      at: m.index,
      text: plainText(inner),
      copyNodes: textNodes(inner).length,
      capture: /<(?:img|iframe|svg|canvas)\b/i.test(inner),
    })
  }
  return out
}

// Visible text nodes of an HTML fragment (trimmed, non-empty).
function textNodes(inner) {
  const out = []
  const re = />([^<>]+)</g
  let m
  while ((m = re.exec(inner))) {
    const t = m[1].replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim()
    if (t.length > 1) out.push(t)
  }
  return out
}

// Custom properties + literal colors of an implementation stylesheet,
// compared against the declared block (§UD3 token parity).
const CSS_GROUPS = { color: "colors", space: "spacing", spacing: "spacing", radius: "radius", shadow: "elevation", elevation: "elevation", motion: "motion" }

export function cssSpecUsage(css) {
  const src = String(css || "")
  const declared = []
  const used = []
  const literals = []
  let m
  const dRe = /(--vw-([a-z]+)-([a-z0-9-]+))\s*:\s*([^;{}]+)/gi
  while ((m = dRe.exec(src))) declared.push({ name: m[1], group: m[2].toLowerCase(), key: m[3].toLowerCase(), value: m[4].trim(), at: m.index })
  const uRe = /var\(\s*(--vw-([a-z]+)-([a-z0-9-]+))/gi
  while ((m = uRe.exec(src))) used.push({ name: m[1], group: m[2].toLowerCase(), key: m[3].toLowerCase(), at: m.index })
  const cRe = /#[0-9a-f]{3,8}\b|\brgba?\([^)]*\)/gi
  while ((m = cRe.exec(src))) {
    const lineStart = src.lastIndexOf("\n", m.index) + 1
    if (/--vw-[a-z]+-[a-z0-9-]+\s*:\s*[^;]*$/.test(src.slice(lineStart, m.index + m[0].length))) continue
    literals.push({ value: m[0], at: m.index })
  }
  return { declared, used, literals }
}

export function designSpecAudit(html, opts = {}) {
  const findings = []
  const src = String(html || "")
  const path = opts.path || "PAGE_DESIGN.html"
  const add = (id, severity, why, extra = {}) =>
    findings.push({ id, severity, why, path, line: extra.line || null, text: extra.text || null })
  if (!src.trim()) {
    return { ok: false, findings: [{ id: "DS-EMPTY", severity: "hard", why: "design spec is empty", path }], declared: null, screens: [] }
  }
  // §UD1 four sections
  const map = designSectionMap(src)
  const screens = screensOf(src)
  for (const name of DESIGN_SECTIONS) {
    const body = (map[name] || "").trim()
    if (!body) add("DS-SECTION", "hard", `missing design-spec section "${name}" — declare data-design="${name}" or a heading matching its aliases (UI_DESIGN.md §UD1)`)
    else if (name === "mockup" && !screens.length) add("DS-SECTION-THIN", "hard", 'section "mockup" carries no screen — a high-fidelity section IS its rendered screens, not prose')
    else if (name !== "mockup" && sectionWeight(body) < SECTION_MIN_CHARS) add("DS-SECTION-THIN", "hard", `section "${name}" carries ${body.length} chars — every prose section needs real rationale (≥${SECTION_MIN_CHARS} weighted)`, { text: clampText(body) })
  }
  // §UD2 machine-readable declarations
  const spec = parseDesignTokens(src)
  let flat = {}
  if (!spec.value) {
    add("DS-TOKENS", "hard", `no machine-readable design block (${spec.error}) — add <script type="application/json" id="${SPEC_BLOCK_ID}"> with colors + typography (UI_DESIGN.md §UD2)`)
  } else {
    flat = flattenTokens(spec.value)
    const unwrap = (v) => (v && typeof v === "object" && "$value" in v ? v.$value : v)
    const colors = spec.value.colors && typeof spec.value.colors === "object" ? Object.entries(spec.value.colors).map(([k, v]) => [k, unwrap(v)]) : []
    const typography = spec.value.typography && typeof spec.value.typography === "object" ? Object.keys(spec.value.typography) : []
    if (colors.length < 4) add("DS-TOKENS", "hard", `the block declares ${colors.length} colors — the palette needs ≥4 semantic roles (surface/background, ink, accent, state)`)
    if (typography.length < 2) add("DS-TOKENS", "hard", `the block declares ${typography.length} typography levels — a spec needs ≥2 (e.g. body + heading)`)
    for (const [k, v] of colors) if (typeof v !== "string" || !(HEX_COLOR_RE.test(v) || FUNC_COLOR_RE.test(v.trim()) || /^\{[^}]+\}$/.test(v.trim()))) add("DS-HEX", "hard", `colors.${k} = ${JSON.stringify(v)} is not a hex/functional CSS color — declared values must be literal colors`, { text: String(v) })
    if (!spec.value.spacing || typeof spec.value.spacing !== "object") add("DS-SPACING", "warn", "no spacing scale declared — padding and gaps will drift")
    if (!spec.value.radius && !spec.value.elevation) add("DS-SHAPE", "warn", "no radius/elevation declared — shape and depth are undefined")
    const pairs = Array.isArray(spec.value.contrast) ? spec.value.contrast : []
    if (pairs.length < 2) {
      add("DS-CONTRAST-UNDECLARED", "hard", "fewer than 2 contrast pairs declared — every text/background role must be measured (WCAG AA: 4.5:1 normal, 3:1 large)")
    }
    const seenPairs = new Set()
    let measured = 0
    pairs.forEach((p, i) => {
      const bg = resolveSpecRef(p && p.background, flat)
      const fg = resolveSpecRef(p && p.foreground, flat)
      if (!bg.ok || !fg.ok) return add("DS-CONTRAST", "hard", `contrast pair #${i + 1} references an unknown path (${JSON.stringify(p && p.background)} / ${JSON.stringify(p && p.foreground)})`)
      const ratio = contrastRatio(bg.value, fg.value)
      const need = p && p.size === "large" ? 3 : 4.5
      if (ratio === null) add("DS-CONTRAST", "hard", `contrast pair #${i + 1} (${(p && p.usage) || "unnamed"}) has an unparseable color — ${bg.value} / ${fg.value}`)
      else if (ratio < need) add("DS-CONTRAST", "hard", `contrast pair #${i + 1} (${(p && p.usage) || "unnamed"}) measures ${ratio.toFixed(2)}:1 — below the ${need}:1 WCAG AA floor for ${p && p.size === "large" ? "large" : "normal"} text`, { text: `${fg.value} on ${bg.value}` })
    })
  }

  // §UD1 high-fidelity screens
  if (!screens.length) add("DS-MOCKUP", "hard", 'no high-fidelity screen — every mockup needs an element with data-screen="<name>" carrying real markup and real copy (UI_DESIGN.md §UD1)')
  for (const s of screens) {
    const line = lineAt(src, s.at)
    if (PLACEHOLDER_HTML_RE.test(s.text) || TODO_RE.test(s.text)) {
      add("DS-PLACEHOLDER", "hard", `screen "${s.name}" contains placeholder or author text — high-fidelity means the copy you intend to ship`, { line, text: clampText(s.text) })
    }
    if (s.copyNodes < 3 && !s.capture) {
      add("DS-MOCKUP-THIN", "hard", `screen "${s.name}" has ${s.copyNodes} copy node(s) — a high-fidelity screen needs real structure (≥3 text nodes) or a rendered capture`, { line })
    }
    if (s.capture && s.copyNodes < 3) add("DS-MOCKUP-STATIC", "warn", `screen "${s.name}" is an image/iframe capture — copy lint and parity need inline markup`, { line })
  }

  // §UD3 parity with the implementation
  for (const cs of (Array.isArray(opts.codeSources) ? opts.codeSources : [])) {
    if (!cs || typeof cs.text !== "string" || (cs.kind && cs.kind !== "css")) continue
    const use = cssSpecUsage(cs.text)
    const declaredNames = new Set(use.declared.map((d) => d.name))
    const values = new Set(Object.entries(flat).filter(([k]) => k.startsWith("colors.")).map(([, v]) => String(v).toLowerCase()))
    for (const d of use.declared) {
      const group = CSS_GROUPS[d.group]
      const want = group ? flat[`${group}.${d.key}`] : undefined
      if (typeof want === "string" && want.toLowerCase() !== d.value.toLowerCase()) add("DS-PARITY", "hard", `${cs.path}: ${d.name} = ${d.value} drifts from the spec's ${group}.${d.key} = ${want}`, { line: lineAt(cs.text, d.at) })
    }
    for (const u of use.used) {
      if (declaredNames.has(u.name)) continue
      const group = CSS_GROUPS[u.group]
      if (!group || flat[`${group}.${u.key}`] === undefined) add("DS-PARITY", "hard", `${cs.path}: var(${u.name}) is neither declared in CSS nor in the design spec — implement the spec, or amend it first`, { line: lineAt(cs.text, u.at) })
    }
    for (const l of use.literals) {
      if (values.has(l.value.toLowerCase())) continue
      add("DS-PARITY", "hard", `${cs.path}: literal color ${l.value} is not a design-spec value — route it through var(--vw-…)`, { line: lineAt(cs.text, l.at), text: l.value })
    }
  }

  return { ok: !findings.some((f) => f.severity === "hard"), findings, declared: spec.value, screens }
}

// ---------- §UD4 interface-copy audit ----------

// hard = the interface must explain itself, not be explained; warn = convention smell.
export const UI_COPY_RULES = [
  { id: "UC-META", severity: "hard", why: "copy explains the interface instead of the product", patterns: [
    /\bthis\s+(?:page|screen|view|section|panel|area|tab|card|table|list|chart|graph|widget|component|module|dialog|modal|drawer)\b/i,
    /\bthese\s+(?:buttons?|fields?|tabs?|columns?|rows?|cards?|panels?)\b|\b(?:what\s+is|about)\s+this\s+(?:page|tool|section|feature)\b/i,
    /\bas\s+(?:shown|seen|illustrated|noted)\s+(?:above|below|here|earlier)\b|\b(?:table|chart|list|panel|section|graph)\s+(?:above|below|here|to\s+the\s+right|on\s+the\s+left)\b/i,
    /\b(?:use|click|select|open)\s+this\s+(?:page|button|tab|link|field|menu)\b|\b(?:section|page|panel|component|module|tab)\s+(?:explains?|shows?|displays?|lists?|lets?|allows?|describes?|contains?|holds?|is\s+for)\b/i,
    /\bfor\s+(?:information|reference|illustration|demonstration)\s+only\b/i,
    /(?:^|[.!?;：。\s])(?:note|hint|legend)\s*[:：]/i, /(?:^|[.!?;：。\s])please\s+note\s+that\b/i,
    /(?:本|此|该|这)(?:页面|页|界面|区域|面板|模块|组件|区块|卡片|表格|列表|图表)/,
    /(?:如下|如上|下图|上图|下方|上方)(?:所示|展示|为|是)/,
    /(?:^|[\s。！.!?])(?:说明|备注|注|提示|简介|用途|功能说明|使用方法|操作指南|设计说明)\s*[:：]/,
    /用于(?:展示|说明|表示|存放)/, /用来(?:展示|表示|说明)/,
  ] },
  { id: "UC-HOWTO", severity: "hard", why: "copy teaches how to operate a control the user already understands", patterns: [
    /\bclick(?:ing)?\s+(?:here|this|the|on\s+the)\b|\b(?:press|tap)\s+(?:here|this|the|to\s+continue)\b/i,
    /\buse\s+the\s+(?:\w+\s+)?(?:dropdown|drop-down|menu|checkbox|toggle|slider|field|input|button|search\s*box|text\s*box)\s+to\b/i,
    /\b(?:check|tick)\s+this\s+box\b|\bselect\s+an?\s+option\s+from\s+the\b/i,
    /\b(?:enter|type)\b[^\n]{0,40}\b(?:into|in)\s+this\s+(?:field|box|input|area)\b/i,
    /点击(?:这里|此处|这|此|该|下面|下方)/, /按(?:此|该|这个)钮/,
    /(?:在|于)(?:这|此|该)(?:里|处|框)?(?:输入|选择|点击|勾选|下拉)/, /勾选(?:此|该|这)/,
    /下拉(?:选择|框选择)/, /通过(?:此|该|这)(?:按钮|输入框|下拉框|选择器)/,
  ] },
  { id: "UC-AUTHOR", severity: "hard", why: "author-facing annotation reached the interface", patterns: [
    /\b(?:TODO|FIXME|XXX|HACK|WIP)\b\s*[:：(\[]|\[[\s]*(?:TODO|FIXME)[\s]*\]/,
    /\b(?:lorem\s+ipsum|dolor\s+sit\s+amet)\b/i,
    /\b(?:sample|dummy|fake|test|foo|bar)\s+(?:text|data|content|value|copy)\b/i, /\bplaceholder\s+(?:text|copy|value|content|here)\b/i,
    /待(?:补充|实现|定|确认)/, /示例(?:文本|数据)/, /占位(?:符|文本)?/, /临时(?:文本|内容)/, /测试(?:数据|文本)/,
  ] },
  { id: "UC-PLACEHOLDER", severity: "hard", why: "unrendered template or runtime debris is visible to the user", patterns: [
    /\{\{[^{}]*\}\}/, /\{%[\s\S]*?%\}/, /<%[=-]?[\s\S]*?%>/, /\$\{[^{}]*\}/,
    /\[object\s+[A-Za-z]+\]|__[A-Z0-9_]+__/,
    /^\s*(?:undefined|null|NaN|Infinity)\s*$/i, /[:=]\s*(?:undefined|NaN)\b/,
  ] },
  { id: "UC-LONG", severity: "warn", why: "interface copy is scanned, not read — keep it under 3 sentences", patterns: [
    (t) => (t.match(/[.!?。！？]\s/g) || []).length >= 3 || t.length > 220,
  ] },
  { id: "UC-TERM", severity: "warn", mode: "cross", why: "one concept needs one label across the interface", patterns: [] },
  { id: "UC-GIZMO", severity: "warn", why: "label the consequence, not the widget or the question", patterns: [
    /^(?:ok|okay|submit|yes|no|click|button|here|more|test|确定|提交|好的|点击)$/i, /(?:按钮|button)$/i,
  ] },
  { id: "UC-TIP", severity: "warn", why: "essential meaning hidden behind a tooltip — most users never open it", patterns: [
    (t, ctx) => !!ctx && ctx.attr === "title" && !(ctx.labelledBy && ctx.labelledBy.length),
  ] },
]

// one concept, one label (cross-string, reported once per file)
export const UI_COPY_SYNONYMS = [
  ["workspace", "team"], ["delete", "remove"], ["sign in", "log in"], ["client", "customer"],
  ["用户", "客户"], ["保存", "存储"], ["项目", "工程"], ["登录", "登陆"],
]

const COPY_ATTRS = ["title", "aria-label", "placeholder", "alt", "label", "summary"]

export function guessKind(p) {
  const s = String(p || "").toLowerCase()
  if (/\.vue$/.test(s)) return "vue"
  if (/\.svelte$/.test(s)) return "svelte"
  if (/\.(jsx|tsx)$/.test(s)) return "jsx"
  if (/\.(js|ts|mjs|cjs)$/.test(s)) return "jsx"
  if (/\.css$/.test(s)) return "css"
  if (/\.json$/.test(s)) return "json"
  if (/\.(html?|htm)$/.test(s)) return "html"
  return "html"
}

// User-visible strings of a UI source file: text nodes + copy attributes.
// Script/style/comment regions are never copy (a JS string is not a label).
export function extractUiStrings(source, opts = {}) {
  const src = String(source || "")
  const kind = opts.kind || guessKind(opts.path)
  const out = []
  const push = (text, at, extra) => {
    const t = String(text || "").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim()
    if (t.length > 1) out.push({ text: t, at, kind, ...(extra || {}) })
  }
  if (kind === "json") {
    // message catalog: values are copy, keys are identifiers
    let parsed
    try { parsed = JSON.parse(src) } catch { parsed = null }
    const walk = (v, at) => { if (typeof v === "string") push(v, at) ; else if (Array.isArray(v)) v.forEach((x) => walk(x, at)); else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, at + k.length) }
    if (parsed) walk(parsed, 0)
    return out
  }
  if (kind === "text") {
    for (const line of src.split("\n")) push(line, src.indexOf(line), { attr: null, labelledBy: true })
    return out
  }
  let regions
  if (kind === "vue" || kind === "svelte") {
    regions = []
    const rRe = /<template\b[^>]*>([\s\S]*?)<\/template>/gi
    let r
    while ((r = rRe.exec(src))) regions.push({ body: r[1], base: r.index + r[0].indexOf(">") + 1 })
    if (!regions.length) regions = [{ body: blankOutsideTags(src), base: 0 }]
  } else {
    regions = [{ body: blankOutsideTags(src), base: 0 }]
  }
  for (const region of regions) {
    const body = region.body
    for (const attr of COPY_ATTRS) {
      const aRe = new RegExp(`\\b${attr}\\s*=\\s*(["'])([^"']*)\\1`, "gi")
      let a
      while ((a = aRe.exec(body))) {
        if (!a[2].trim()) continue
        const tagStart = body.lastIndexOf("<", a.index)
        const tagEnd = body.indexOf(">", a.index)
        const tag = tagStart >= 0 && tagEnd > tagStart ? body.slice(tagStart, tagEnd + 1) : ""
        const stripped = tag.replace(new RegExp(`\\b${attr}\\s*=\\s*(["'])[^"']*\\1`, "i"), "")
        const otherLabel = /aria-label\s*=|label\s*=|title\s*=/.test(stripped)
        const innerText = tagEnd >= 0 ? plainText(body.slice(tagEnd + 1, tagEnd + 400).split("</")[0]) : ""
        push(a[2], region.base + a.index, { attr, labelledBy: otherLabel || innerText.length > 0 })
      }
    }
    const tRe = />([^<>]+)</g
    let t
    while ((t = tRe.exec(body))) push(t[1], region.base + t.index + 1, { attr: null, labelledBy: true })
    if (kind === "jsx" || kind === "js" || kind === "ts") {
      // alert("…") / confirm("…") / toast("…") reach the user too (A-F5 gap)
      const dRe = /\b(?:alert|confirm|prompt|toast|notify|snackbar|showError|setError)\s*\(\s*["'`]([^"'`]{3,})["'`]/g
      let d
      while ((d = dRe.exec(body))) push(d[1], region.base + d.index, { attr: null, labelledBy: true })
    }
  }
  return out
}

// Neutralize script/style/comment spans (keeping offsets) so their strings are
// never treated as interface copy.
function blankOutsideTags(src) {
  return String(src)
    .replace(/<script\b[\s\S]*?<\/script>/gi, (m) => " ".repeat(m.length))
    .replace(/<style\b[\s\S]*?<\/style>/gi, (m) => " ".repeat(m.length))
    .replace(/<!--[\s\S]*?-->/g, (m) => " ".repeat(m.length))
}

const NOUN_PHRASE = /^\s*(?:rename|edit|delete|move|copy|duplicate|share|archive|restore|unpin|pin|open|close)\s+(?:this|that|the)\b/i

export function uiCopyAudit(source, opts = {}) {
  const path = opts.path || "ui"
  const src = String(source || "")
  const items = extractUiStrings(source, opts)
  const kind = opts.kind || guessKind(path)
  // interpolation is source syntax in these dialects (A-F5): a Vue/Svelte
  // template's {{ }} and a JSX ${} never reach the user, so those patterns are
  // skipped by their literal source prefix rather than flagged as debris.
  const interpSkip = []
  if (kind === "vue" || kind === "svelte") interpSkip.push("\\{\\{", "\\{%")
  if (kind === "jsx" || kind === "js" || kind === "ts") interpSkip.push("\\$\\{")
  const findings = []
  const seen = new Set()
  const add = (rule, text, at, why) => {
    const key = `${rule.id}\u0000${text}`
    if (seen.has(key)) return
    seen.add(key)
    findings.push({ id: rule.id, severity: rule.severity, why: why || rule.why, text: clampText(text), path, line: lineAt(src, at) })
  }
  for (const item of items) {
    for (const rule of UI_COPY_RULES) {
      if (rule.mode === "cross" || !rule.patterns) continue
      for (const p of rule.patterns) {
        if (typeof p === "function") {
          if (p(item.text, { attr: item.attr, labelledBy: item.labelledBy })) add(rule, item.text, item.at)
          continue
        }
        if (rule.id === "UC-META" && NOUN_PHRASE.test(item.text)) continue
        if (typeof p.source === "string" && interpSkip.some((s) => p.source.startsWith(s))) continue
        const m = item.text.match(p)
        if (m) add(rule, item.text, item.at, `${rule.why} (matched ${JSON.stringify(m[0])})`)
      }
    }
  }
  // one concept, one label — cross-string, once per file
  const all = items.map((i) => i.text.toLowerCase()).join(" \u0001 ")
  const termRule = UI_COPY_RULES.find((r) => r.id === "UC-TERM") || { id: "UC-TERM", severity: "warn", why: "one concept needs one label across the interface" }
  for (const pair of UI_COPY_SYNONYMS) {
    const hits = pair.filter((w) => all.includes(w))
    if (hits.length >= 2) findings.push({ id: termRule.id, severity: termRule.severity, why: termRule.why, text: hits.join(" / "), path, line: null })
  }
  return { ok: !findings.some((f) => f.severity === "hard"), findings, strings: items }
}

// ---------- CLI (same code path as the plugin) ----------

const HELP = `usage: node scripts/vibeweaver-ui-core.js <command> [args]
  design <PAGE_DESIGN.html> [--css <file>]...   audit the design spec (§UD1-§UD3)
  copy <file>... [--text]                       audit interface copy (§UD4; --text = a runtime capture such as document.body.innerText)
  contrast <bg> <fg>                            print the WCAG contrast ratio`

async function main(argv) {
  const { readFileSync } = await import("node:fs")
  const cmd = argv[0]
  if (cmd === "contrast" && argv.length >= 3) {
    const r = contrastRatio(argv[1], argv[2])
    console.log(r === null ? "unparseable" : `${r}:1`)
    return r === null ? 2 : r >= 4.5 ? 0 : 1
  }
  if (cmd === "design" && argv[1]) {
    const html = argv[1]
    const cssFiles = []
    for (let i = 2; i < argv.length; i++) if (argv[i] === "--css" && argv[i + 1]) cssFiles.push(argv[++i])
    const codeSources = cssFiles.map((f) => ({ path: f, kind: "css", text: readFileSync(f, "utf8") }))
    const res = designSpecAudit(readFileSync(html, "utf8"), { path: html, codeSources })
    for (const f of res.findings) console.log(`${f.severity.toUpperCase().padEnd(4)} ${f.id}  ${f.path}${f.line ? `:${f.line}` : ""} — ${f.why}`)
    console.log(`${res.ok ? "PASS" : "FAIL"} design spec ${html} — ${res.findings.length} finding(s), ${res.screens.length} screen(s)`)
    return res.ok ? 0 : 1
  }
  if (cmd === "copy" && argv.length > 1) {
    // --text: the argument list is a runtime capture (e.g. Playwright
    // document.body.innerText), not source — every line is visible copy.
    const args = argv.slice(1)
    const asText = args.includes("--text")
    const files = args.filter((a) => a !== "--text")
    let hard = 0
    let strings = 0
    for (const f of files) {
      const res = uiCopyAudit(readFileSync(f, "utf8"), asText ? { path: f, kind: "text" } : { path: f })
      strings += res.strings.length
      for (const x of res.findings) console.log(`${x.severity.toUpperCase().padEnd(4)} ${x.id}  ${x.path}${x.line ? `:${x.line}` : ""} — ${x.why} | ${x.text}`)
      hard += res.findings.filter((x) => x.severity === "hard").length
    }
    console.log(`${hard ? "FAIL" : "PASS"} interface copy — ${hard} hard finding(s) across ${strings} string(s)`)
    return hard ? 1 : 0
  }
  console.log(HELP)
  return 2
}

if (process.argv[1] && process.argv[1].replace(/\\/g, "/").endsWith("scripts/vibeweaver-ui-core.js")) {
  const code = await main(process.argv.slice(2))
  if (code !== 0) process.exitCode = code
}
