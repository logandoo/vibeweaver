# UI_DESIGN.md — UI Design Spec · Interface Copy · Residue Ledger

> Lazy companion of [SKILL.md](SKILL.md), read IN FULL at Read Contract
> **R12**: any UI-bearing task (new page, redesign, shipped copy) and any
> residue-ledger work. Loaded at the trigger, never pre-loaded; it carries
> its own lazy token budget.

## Contents

§UD1 four sections · §UD2 token block + measured contrast · §UD3 spec-first
order + parity + fidelity · §UD4 interface-copy rules (`UC-*`) · §UD5 verifying
the UI wave · §RS1 ledger `tests/residue.json` · §RS2 owner classification
(fail-closed) · §RS3 continuation engine · §RS4 worked examples

---

## §UD1 PAGE_DESIGN.html — the four required sections

`PAGE_DESIGN.html` (repo root) is the **UI design spec**: the decision
record a frontend is built FROM. It is authored at §A5 step 2 — before the
first frontend file — and it stays the source of truth for palette, type,
spacing, shape, motion and the copy of every screen. A page built first and
documented after has no spec to verify against.

Each section is declared by `data-design="<name>"` on an element OR by an
`<h1..h4>` heading matching one of its aliases; either way it must carry
substance.

| `data-design` | heading aliases | what it must carry |
|---|---|---|
| `philosophy` | 设计理念 · design philosophy · brand & style | 2-4 principles + the audience + what each one buys |
| `palette` | 配色方案 · color palette | every role (`background`/`surface`, `ink`, `accent`, a state color) with its literal color + the measured pairs (§UD2) |
| `system` | 设计方案 · design system | type scale, spacing scale, radius, elevation, motion, component inventory, breakpoints |
| `mockup` | 高保真界面 · high-fidelity UI | one element per screen: `data-screen="<name>"` with real markup |

Rules:

- An empty section is a missing section. Each prose section needs real
  rationale (≥80 weighted chars — a CJK glyph counts double, so 中文 text
  is not penalised). "Palette: blue" is not a section.
- Every screen is an element with `data-screen="<name>"` holding real
  markup and ≥3 real copy nodes — the words you intend to ship (§UD4).
- A rendered capture (`<img>` / `<iframe>` / `<svg>`) inside the mockup
  section is a warn: copy lint and token parity need inline markup.
- Author text inside a screen (`lorem ipsum`, 待补充, `TODO`, 占位文本)
  fails the spec — high-fidelity means the shipped copy.
- Skeleton: APPENDIX.md §A5.3. Findings: `DS-SECTION` (missing) ·
  `DS-SECTION-THIN` (no rationale) · `DS-MOCKUP` / `DS-MOCKUP-THIN` /
  `DS-MOCKUP-STATIC` (screens) · `DS-PLACEHOLDER`.

## §UD2 the machine-readable block

One block carries the declarations the implementation must consume:

```html
<script type="application/json" id="vw-design-tokens">
{"colors": {"background": "#ffffff", "surface": "#f3f4f6",
            "ink": "#111827", "accent": "#1d4ed8", "danger": "#b91c1c"},
 "typography": {"body": {"size": "16px", "lineHeight": 1.5},
                "heading": {"size": "28px", "weight": 650}},
 "spacing": {"2": "8px", "4": "16px", "6": "24px"},
 "radius": {"md": "8px"}, "elevation": {"card": "0 1px 2px rgba(0,0,0,.06)"},
 "motion": {"fast": "120ms"},
 "contrast": [{"background": "{colors.background}", "foreground": "{colors.ink}",
               "usage": "body text"},
              {"background": "{colors.background}", "foreground": "{colors.accent}",
               "usage": "links"}]}
</script>
```

- `colors` — ≥4 semantic roles. Values are hex or a functional CSS color
  (`rgb()`/`hsl()`/`oklch()`); `var(...)` chains and color names are not
  declarations.
- `typography` — ≥2 levels (`body` + `heading` at minimum).
- `spacing` / `radius` / `elevation` / `motion` — the scales the code will
  reference. Missing `spacing`, or missing both `radius` and `elevation`,
  is a warn: padding and shape drift next.
- `contrast` — ≥2 pairs `{background, foreground, usage, size?}`. Each side
  is a literal color or a `{path}` into this block (a `{path}` re-measures
  when the color changes). Pairs are **measured**, not asserted: 4.5:1 for
  normal text, 3:1 for `size: "large"`.
- Measure by hand:
  `node scripts/vibeweaver-ui-core.js contrast "#ffffff" "#1d4ed8"` →
  `6.7:1`, exit 0 at ≥4.5:1, exit 1 below the floor.
- Findings: `DS-TOKENS` (block missing, unparsable, or too thin) ·
  `DS-HEX` (a color that is not a color) · `DS-CONTRAST-UNDECLARED` /
  `DS-CONTRAST` (below the AA floor, unparseable, or a dead `{path}`) ·
  `DS-SPACING` / `DS-SHAPE` (warn).

## §UD3 spec first, then code, then parity

1. **Order.** The spec is authored and approved (COV-10 Design Gate A +
   Gate B, §A5.1) BEFORE any frontend code: C1 step 7 and C2 step 4/6 read
   it as an input. In GUIDED mode the user approves it; in AUTO mode the
   approval is the recorded ADR. A spec amended after the code is a
   caption, not a spec.
2. **Token parity.** The implementation consumes the spec through CSS
   custom properties — `--vw-color-*`, `--vw-space-*`, `--vw-radius-*`,
   `--vw-shadow-*`, `--vw-motion-*` — each declared from the spec value:

   ```css
   :root { --vw-color-ink: #111827; --vw-space-4: 16px; }
   .card { color: var(--vw-color-ink); padding: var(--vw-space-4); }
   ```

   Three shapes are drift (hard, `DS-PARITY`): a literal color in CSS that
   is not a spec value · a `--vw-*` var that is neither declared in CSS nor
   present in the spec · a declared value that differs from the spec. Fix
   order: implement the spec, or amend the spec FIRST and re-approve it.
   Never widen the spec to match the code after the fact — that launders
   the drift instead of closing it.
3. **Fidelity.** The spec's `data-screen` markup is the design copy §A4.1.2
   measures: `python3 scripts/ui_fidelity.py` grades geometry and pixels
   instrumentally (the VLM never certifies geometry). Write the criterion
   as a comparison, not an adjective:

   ```
   > cap=5  stall=3×
   8. shipped /settings matches PAGE_DESIGN.html data-screen="settings" —
      scripts/ui_fidelity.py score ≥ 0.95 on tests/settings.png
   ```

## §UD4 interface-copy discipline

Copy carries product meaning. The interface must explain itself, never be
explained. The rules apply to the **shipped interface** AND to the screens inside the
design
SPEC. Scope, honestly: the linter reads visible text nodes, the copy
attributes (`title` · `aria-label` · `placeholder` · `alt` · `label` ·
`summary`), imperative dialogs (`alert`/`toast`/…) and i18n JSON catalog
values. It does NOT resolve `t('key')` indirection, concatenated strings or
runtime-rendered markdown — audit those from a capture instead
(`copy <file> --text` over a `document.body.innerText` dump). Interpolation
syntax (`{{ }}` in Vue/Svelte, `${}` in JSX) is source, not debris spec, because those screens are the copy that ships.

**Exemption (scoped):** the spec's own chrome — annotations AROUND a
`data-screen` element explaining a design decision — is documentation; the
exemption stops at the screen boundary, so text INSIDE a `data-screen` is
interface copy and is audited.

| id | sev | rule | typical hits |
|---|---|---|---|
| `UC-META` | hard | copy explains the interface instead of the product | "this page shows…", "as shown above", "本页面用于…", "说明：", "如下所示" |
| `UC-HOWTO` | hard | copy teaches how to operate a control the user already understands | "click here", "use the dropdown to", "点击此按钮", "在此输入" |
| `UC-AUTHOR` | hard | author-facing notes reached the interface | lorem, `TODO`, "placeholder", 占位文本, 待补充 |
| `UC-PLACEHOLDER` | hard | unrendered template or runtime debris is visible | `{{…}}`, `${…}`, `[object Object]`, `undefined` |
| `UC-LONG` | warn | interface copy is scanned, not read | ≥3 sentences or >220 chars |
| `UC-TERM` | warn | one concept, one label | workspace/team · delete/remove · sign in/log in · client/customer · 用户/客户 · 保存/存储 · 项目/工程 · 登录/登陆 |
| `UC-GIZMO` | warn | label the consequence, not the widget | bare OK / Submit / Yes / No / Click / 按钮 |
| `UC-TIP` | warn | essential meaning hidden behind a tooltip | `title=` on an unlabelled control |

Worked examples:

| bad | hit | good |
|---|---|---|
| `This page shows all your invoices.` | `UC-META` | `Invoices` |
| `Click here to use the dropdown to pick a region.` | `UC-HOWTO` + `UC-GIZMO` | a labelled `Region` select |
| `本页面用于展示系统的设计说明，如下所示。` | `UC-META` | `设计说明` — the heading is the label |
| `点击此按钮可以保存您的更改。` | `UC-HOWTO` | `Save changes` |
| `OK` on a destructive dialog | `UC-GIZMO` | `Delete 3 files` |
| `title="Only admins can rotate keys"` on an icon-only button | `UC-TIP` | a visible label (`Rotate key`) + the tooltip as extra |
| `Workspace` in the nav, `Team` in settings | `UC-TERM` | one label, everywhere |
| `Loading {{user.name}}…` · `Total: [object Object]` | `UC-PLACEHOLDER` | render or hide — a missing value is a bug, not copy |

```bash
node scripts/vibeweaver-ui-core.js copy src/App.jsx src/index.html
```

A hard finding becomes derived `ui-audit` residue, so the wave cannot close
over it (§RS3); a warn is fixed or carried as a residue item (§RS1) — never
dropped in silence. Enforcement is the guard's continuation loop plus
`tests/residue_report.md`; the Python artifact checker does not read the
ledger, so a wave that stops the guard (budget exhaustion, or the plugin
disabled) must be caught by review, not assumed green.

## §UD5 verifying the UI wave

Criteria for `tests/acceptance.md` (first line verbatim `> cap=5  stall=3×`,
one yes/no per line, COV-7) — each names a command that must exit 0:

1. `node scripts/vibeweaver-ui-core.js design PAGE_DESIGN.html` → `PASS`.
2. Same command over EVERY shipped stylesheet with `--css <file>` → 0 `DS-PARITY`.
3. `… copy <every shipped file>` → 0 hard `UC-*`; for rendered pages, dump
   `document.body.innerText` and run `copy <capture> --text`.
4. Fidelity: `scripts/ui_fidelity.py` score vs the spec screen (§UD3.3).
5. Residue: `tests/residue.json` has no open `owner: agent` item (§RS3).

**Binding rule (learned the hard way).** The guard only nudges a session about the project that session belongs to: its own `write`/`edit` tool calls bind it (bash tool calls do not), and read-only reviewer subagents (a session with `parentID`) are never nudged. A session with no binding is silently skipped — that is the cross-project guarantee.

**Reporting.** The audit plugin runs the same core the agent does: a
write-time note on the file just edited, and a per-idle audit appended to
the Group B/C section of `tests/gate_audit.md` (AUDIT_PLUGIN.md §AUDIT).
Notes are advisory while you iterate; a hard finding blocks the completion
gate (`GATE-BLOCKED` / `BLOCKING=yes`).

**Fixing.** Findings name file:line + the why. Fix the copy or the spec,
re-run the command, and log the run in `tests/verification_log.md` against
the criterion number — the same evidence discipline as every other gate.
Amending the spec is allowed and is the honest move when the design was
wrong; say so in the log and re-approve (§UD3.1). Deleting a criterion to
make the wave green is a COV-1 violation, not a fix.

---

## §RS1 the residue ledger — `tests/residue.json`

The contract authorizes several exits that name a leftover instead of
closing it: `[Coverage] unchecked: <names>`, a review Minor deferred to
memory, a named `docs-drift:`, a cap/stall criterion, a ⏳ memory item, a
`tests/backlog.json` item, an unrendered UI finding. COV-14 gives each one
a row with an owner, so naming is never closing.

```json
{"version": 1, "wave": "w37-ui-design-residue", "items": [
  {"id": "R-1", "source": "review-minor", "title": "Date format duplicated",
   "detail": "A4.9 minor — one helper in src/util/date.ts", "owner": "agent",
   "verify": "node --test tests/date_format.test.mjs", "status": "closed",
   "evidence": "tests/w37/date_format.log", "note": "commit 91ac2f1"}
]}
```

| field | contract |
|---|---|
| `version` | `1` |
| `wave` | the task slug — one ledger per wave |
| `items[].id` | unique in the wave (`R-1`, `R-2`, …) |
| `items[].source` | `coverage` · `docs-drift` · `review-minor` · `memory` · `cap-stall` · `todo` · `backlog` · `ui-audit` · `preexisting` · `declared` |
| `items[].title` / `detail` | one line each; `detail` optional |
| `items[].owner` | `agent` \| `human` — unknown or missing ⇒ `agent` (§RS2) |
| `items[].human_reason` | required for `human`; closed allowlist (§RS2) |
| `items[].authority` | required for `human`; `paused-packet` \| `class-e` \| `permission-deny` |
| `items[].verify` | the command that proves closure (test, checker, grep) |
| `items[].status` | `open` \| `closed` \| `blocked` |
| `items[].evidence` | required for `closed`: a path under `tests/` that exists and is non-empty |
| `items[].deadend` | required for `blocked`: a `memory/<file>.md` path holding the ❌ record (COV-7) |
| `items[].note` | ruling, ADR id, deadline — free text |

Ledger rules: (1) an item is created the moment the wave names a leftover —
the `[Coverage]`, `docs-drift:` and Minor-deferral lines point here;
(2) `closed` requires `evidence` naming an existing non-empty file under
`tests/`; (3) `blocked` requires a dead-end record in `memory/` (COV-7's ❌
line) — "stuck" without a record stays `open`; (4) the ledger, not prose,
decides: a log line claiming the leftover is handled changes nothing.

## §RS2 owner classification — fail-closed

`owner: agent` is the default and the fallback: a missing, empty, unknown
or contradictory value is agent work. `owner: human` requires BOTH halves,
and the plugin re-reads the proof from disk on every pass:

| `human_reason` (allowlist) | what it means |
|---|---|
| `credentials` | only a human holds the secret |
| `external-account` | signup / 2FA on a third-party service |
| `destructive` | irreversible data or history damage |
| `prod-deploy` | the Class-E deploy stop (C5) |
| `payment-legal` | money, contract, policy |
| `product-decision` | a choice the user owns, not the code |
| `physical-hardware` | hands on a machine |
| `third-party-access` | someone else must grant permission |

| `authority` | the proof, re-read from disk |
|---|---|
| `paused-packet` | a §3.4 packet naming the item in `tests/paused_state.md` |
| `class-e` | a Class-E approval line in `tests/decisions.md` (COV-12 ADR) |
| `permission-deny` | a recorded permission denial (gate / audit log) |

A `human` claim without a readable proof is treated as agent work — the
same fail-closed rule as COV-13's "uncertain → higher" and §V3's unchecked
items. Re-classifying agent work as human to end a wave is a covenant
violation, not a shortcut; the ledger's `note` records who ruled.

## §RS3 the continuation engine

At every session idle the plugin computes the ledger:

- **Open `owner: agent` item** → the SAME session is re-prompted through
  the OpenCode SDK prompt channel (`session.prompt`) naming the next item,
  its acceptance criterion and its `verify` command. No new session, no
  user turn, no waiting for "continue" (§3.3 re-orientation is the human
  path; this is the machine path).
- **Budget:** 4 continuations per episode. An episode is the hash of the
  open-agent set — closing or opening an item changes the set and resets
  the counter. Hard cap: 12 continuations per session.
- **Stall:** two consecutive idles with an UNCHANGED open-agent set = no
  progress → stop nagging, journal the stop-debt, and require the §3.4
  PAUSED packet carrying the item's `id` and `verify`.
- **Only human-owned items remain** → the wave may stop, and MUST print
  the `[Residue]` line with the count and the authority.
- **Disable switch:** `VIBEWEAVER_RESIDUE=off` — user consent only, the
  same rule as `VIBEWEAVER_AUDIT=off`. An agent never sets it to finish.

Completion output, in the §A4.4 order slot after `[Coverage]`:

```
[Residue] closed
[Residue] 2 agent → continuing
[Residue] 1 human-only (paused-packet)
```

The `[Verification Gate]` line carries the same value in its `Residue:`
field (`Residue: closed` / `Residue: 2 agent → continuing` /
`Residue: 1 human-only (paused-packet)`). `assert_artifacts.py` reads the
ledger file; a `[Residue] closed` line over an open item is a false claim
(A4.4 log discipline).

## §RS4 worked examples

**Agent-owned leftover — must close in-wave.** A reviewer's Minor about a
duplicated date formatter:

```json
{"id": "R-3", "source": "review-minor",
 "title": "Date formatting duplicated in report.ts and bill.ts",
 "detail": "A4.9 minor; one helper in src/util/date.ts", "owner": "agent",
 "verify": "node --test tests/date_format.test.mjs", "status": "open"}
```

No authority, no reason: agent work, so the engine drives it before the wave
may end; closing means putting the `verify` run's log under `tests/` in `evidence`.

**Genuinely human-owned leftover — stops the wave honestly:**

```json
{"id": "R-4", "source": "declared", "title": "Rotate staging signing key",
 "detail": "vault admin holds the current key", "owner": "human",
 "human_reason": "credentials", "authority": "paused-packet",
 "verify": "bash script/linux/check_signing_key.sh", "status": "open",
 "note": "packet: tests/paused_state.md — [PAUSED] gate=class-i …"}
```

The packet exists on disk, so the classification survives a re-read; delete
`tests/paused_state.md` and this becomes agent work at the next idle.

**Blocked, not closed — a criterion that hit `cap=5` / `stall=3×`:**

```json
{"id": "R-5", "source": "cap-stall",
 "title": "Chromium audio capture returns silence in CI", "owner": "agent",
 "status": "blocked", "verify": "python3 tests/audio_capture.py",
 "note": "memory/fix_w37_audio.md — 3 dead ends recorded (❌)"}
```

`blocked` is not `closed`: it still prints in `[Residue]` and §3.3 re-orientation
reads it next session — with `deadend` naming the memory record (§RS1 rule 3).
