#!/usr/bin/env python3
"""wave6 candidate generator — deterministic root slimming of SKILL.md.

Untouched blocks are copied byte-for-byte (no retyping drift); replaced blocks
are written here explicitly. Machine tokens (gate line, 8-column header) are
extracted verbatim from the source, never retyped.

Output: tests/w6/candidate/SKILL.md
"""
import pathlib
import re

SRC = pathlib.Path("SKILL.md")
OUT = pathlib.Path("tests/w6/candidate/SKILL.md")

lines = SRC.read_text(encoding="utf-8").splitlines(keepends=True)
src_text = SRC.read_text(encoding="utf-8")


def idx(prefix: str) -> int:
    for i, l in enumerate(lines):
        if l.startswith(prefix):
            return i
    raise SystemExit(f"anchor not found: {prefix!r}")


gate_line = next(l for l in lines if "HARD-GATE-1: NO-TEST-NO-DONE=pass/na" in l).strip()
_m = re.search(r"\| # \| Problem \|[^`\n]+", src_text)
if not _m:
    raise SystemExit("table header not found")
table_header = _m.group(0).strip()
_m = re.search(r"> cap=5\s+stall=3×", src_text)
if not _m:
    raise SystemExit("cap/stall literal not found")
cap_stall = _m.group(0)
_m = re.search(r"\[Covenant Recall\] checked: all \d+ covenants hold for\s+this completion", src_text)
if not _m:
    raise SystemExit("covenant-recall literal not found")
recall_line = re.sub(r"\s+", " ", _m.group(0))
# The two literals below are written into the A4 template; assert they still
# match the source verbatim so a canonical change can never diverge silently.
EXPECTED_CAP = "> cap=5  stall=3×"
EXPECTED_RECALL = "[Covenant Recall] checked: all 12 covenants hold for this completion"
if cap_stall != EXPECTED_CAP:
    raise SystemExit(f"cap/stall drift: source has {cap_stall!r}")
if recall_line != EXPECTED_RECALL:
    raise SystemExit(f"covenant-recall drift: source has {recall_line!r}")

i_intro = idx("# Skill: vibeweaver")
i_s1 = idx("## §1 OPERATING COVENANT")
i_a4 = idx("### A4. Testing & Verification")
i_a5 = idx("### A5. Design Documents")
i_b = idx("## PART B")
i_c4 = idx("### C4. Audit")
i_check = idx("## MANDATORY CHECKLIST")
i_ref = idx("## Reference Files")

INTRO = """# Skill: vibeweaver — Binding Contract + Companion Router

**Triggered → follow this workflow for every task.** This file is the binding
contract (covenants, gates, loop discipline) + router; the companions hold the
full procedural text and are read IN FULL at their Read Contract triggers.

**Size budget:** this file < 49 KB (selftest T11 asserts it) · every companion
≤ 45 KB. New rules enter as a compact line here + full text in a companion.

**Truncation self-heal:** if this file looks truncated (Reference Files section
missing), Read it to the end before acting.

"""

A4 = """### A4. Testing & Verification ★ NON-NEGOTIABLE

Canonical text of COV-1 / COV-4 / COV-6 / COV-7. Required for every code
change. **R1 (TESTING_PROTOCOLS.md) is mandatory before the first capture; R1b
(COMPLETION_GATE.md) before the completion output.**

#### A4.1 Capture-Driven Verification Loop — binding summary

A convergent loop: verifiable stop condition · independent verifier
(maker/checker split) · iteration cap · stall detection. Required for every
frontend/UI/runtime-affecting change. Full protocol: §A4.1 in TESTING_PROTOCOLS.md.

1. **Step 0 — announce the verifier at task start (COV-5), before any code.**
   (1) `python3 {VW_DIR}/scripts/mm_probe.py --generate` → Read
   `tests/probe_vision.png` → report token+color → `--check`; PASS →
   `Verifier: model-native [image]` (grade via §A4.1.1: observation-first ·
   per-criterion verdicts with quoted evidence · DOM/log cross-check ·
   UNCERTAIN=FAIL). (2) FAIL + `mm-sensor` available → `vision.py --probe` →
   `Verifier: mm-sensor [video+audio|video|image]`; grade EVERY media via
   `vision.py --detail high` (never Read-tool media while mm-sensor is the
   verifier). (3) neither → `Verifier: direct read` (DOM/log cross-check
   primary). Non-web tasks: `direct read (non-web)`.
2. **Step 1 — acceptance criteria gate (BEFORE acting; user-owned).** One
   criterion = one yes/no sentence → `tests/acceptance.md`, first line verbatim
   `> cap=5  stall=3×`. Vague → STOP/ask (GUIDED) or conservative ADR (AUTO).
   Once set: immutable — no add/drop/relax without the user (or an AUTO ADR).
3. **Step 2 — act + capture** per the announced verifier mode; evidence to
   `tests/`.
4. **Step 3 — observe:** the verifier answers ONE question — does this evidence
   satisfy EVERY criterion in `tests/acceptance.md`? List each criterion number
   with pass/fail + evidence.
5. **Step 4 — decide + log** to `tests/verification_log.md`:
   `- iter N FAIL/PASS: criterion #… | diagnosis: <one falsifiable clause> | changed: <file>`.
   `diagnosis:` is MANDATORY on every FAIL line (a diagnosis-less retry is the
   same attempt). ALL PASS → exit. FAIL → diagnose (cite criterion #), fix,
   back to Step 2. **Stall (same criterion 3×) → STOP that direction:** `- stall:`
   line, ❌ in `memory/`, next direction per §A4.10 / fresh-brain retry /
   PAUSED packet. **Cap = 5 iterations per sub-problem** → same. Before the
   next iteration: re-read §1.
6. **Step 5 — convergence summary + persist** before the A4.4 table:
   `[Convergence] <task>: N iters | X/Y pass | N stalls | N cap-hits`.

#### A4.2 Test stack
Playwright (Python) for UI evidence · `scripts/mm_probe.py` probe · mm-sensor
`vision.py` as external verifier · httpx (else requests) for backend API tests ·
Python `websockets` for WS · `tests/acceptance.md` + `tests/verification_log.md`
as the stop condition and iteration log. All tests MUST produce log files on disk.

#### A4.3 Verification rules
No mocked results · verify with captured evidence of the running system
(screenshots/video/audio per mode, log inspection, DB queries) · any result not
matching an acceptance criterion = failure · Act → Capture → Verify → Fix → Log
until ALL pass or cap=5 / stall=3× stops you (COV-7).

#### A4.4 Completion output ★ NON-NEGOTIABLE

The SOLE final deliverable — no "done" without this EXACT table. Full protocol:
§A4.4 in COMPLETION_GATE.md (R1b — read BEFORE the table; any self-audit NO =
go back). Output order: (1) 9-item self-audit + `python3 tests/assert_artifacts.py`
exit 0. (2) literal line `[Covenant Recall] checked: all 12 covenants hold for
this completion`. (3) `[Memory Gate] Passed: …`. (4) the gate line — EXACT
shape, both HARD-GATE tokens LITERAL, each `pass` / `na`:
```
@@GATE@@
```
(5) the 8-column completion table — EXACT header order:
```
@@TABLE@@
```
One row per logical change; evidence = filename + what was confirmed or log
file + key excerpt (not "tests passed"); `Commit` = short hash or `N/A`.
FORBIDDEN: splitting the table · replacing columns · omitting `Research Sources`
or `Commit` · prose/bullet substitutes.

#### A4.4.1 Executable artifact assertions ★
Run `python3 tests/assert_artifacts.py` from the project root before the gate
line. Exit 0 → append literal field `assert_artifacts.py: pass=N/fail=0`. Exit 1
→ fix the ACTUAL artifacts on disk (never edit the script, never fabricate
output), re-run until exit 0. Missing `tests/assert_artifacts.py` → copy the
canonical file from the skill's `scripts/`. Full 16-group table + flags
(`--existing` / `--backend-only` / profiles): COMPLETION_GATE.md §A4.4.1.

#### A4.4.2 Physical gate (plugin) ★
The `vibeweaver-gate` plugin re-runs `tests/assert_artifacts.py` after every
write/edit: evidence failures → GATE-BLOCKED (a completion gate — fix the
evidence, the next write re-checks; Bash is not gated). `VIBEWEAVER_GATE=off`
escapes. Full semantics: COMPLETION_GATE.md §A4.4.2.

#### A4.5 Media capture template
Playwright video + in-page audio + screenshot templates: APPENDIX.md §A1.

#### A4.6 Systematic debugging — binding summary
No fixes without root-cause investigation first. ANY bug-fix task: narration
MUST include a `## Root Cause Investigation (A4.6)` heading BEFORE the
implementation step. Phases: (1) root cause — full error/stack, consistent
reproduction (else gather data), recent changes, boundary diagnostics per layer,
trace the bad value to its source; (2) pattern analysis — similar WORKING code,
list EVERY difference, read reference implementations completely; (3)
hypothesis + minimal test — ONE explicit falsifiable hypothesis (the
`diagnosis:` clause), smallest change, failure → REVERT + NEW hypothesis; (4)
implementation — failing repro test FIRST (§A4.8), fix root cause, repro passes
+ suite stays green. **3+ failed fixes = architectural question:** STOP, record
❌ in memory, escalate per §A4.10 / PAUSED. Full text: TESTING_PROTOCOLS.md §A4.6.

#### A4.7 Backend-only task: API doc-driven test loop ★
Canonical text of COV-6. Backend-only (no browser-rendered output) → replace
the Playwright loop: pick httpx/requests → update the API doc → audit doc↔code
consistency exactly once → write test cases FROM the doc (new endpoints
test-first — the first run MUST fail) → test→fix→test until ALL pass, started
via `script/` (COV-2), iterations logged (`diagnosis:` on every FAIL). Same
cap=5 / stall=3×. Cross-endpoint changes ADD **A4.7b workflow scenarios**: 1-3
business flows, clean start state, state-transition asserts, REAL HTTP traces
to `tests/workflows/*.trace.log`; `E2E depth: real-HTTP / workflow-trace` in the
gate line. Full text: TESTING_PROTOCOLS.md §A4.7 / §A4.7b.

#### A4.8 TDD for logic-bearing code ★
Logic-bearing code (services/repositories/utils/transforms/validation/state) is
test-first: **RED** — write ONE failing behavior test, RUN it, WATCH it fail
(paste the failing output into `verification_log.md`) → **GREEN** — minimal code
(YAGNI), watch it pass + suite stays green → commit. Wrote code before the
test? Delete it, start from the test. Regression tests complete the
revert-and-fail cycle. UI/E2E rendering stays test-after via §A4.1;
config/markup/docs are exempt (state the reason).

#### A4.9 Independent code review (major changes) ★
Canonical text of COV-8. Trigger ANY of: new feature · ≥3 files changed (EVERY
path in `git diff --stat`, tests/docs/config included) · schema/API-surface
change · security-sensitive area · risk-tier paths (auth/security/payment/
billing/crypto/migration/permission/acl — non-skippable) · behavior-semantic
change. BEFORE the A4.4 table: write log/diff to ONE file, dispatch a READ-ONLY
reviewer subagent (verdict contract: Strengths · Critical/Important/Minor
tagged Bugs/Security/Compliance with file:line + why · Assessment). Fix
Critical/Important + re-run covering tests + scoped re-review (max 5 rounds,
stall 3× → §A4.10); defer Minors to memory; every finding adjudicated — no
silent discard. Non-trigger: the gate line's `A4.9 not triggered —` reason MUST
cite `git diff --stat`.

""".replace("@@GATE@@", gate_line).replace("@@TABLE@@", table_header)

B = """## PART B — Stack-Specific Patterns (Apply Only When Stack Matches)

**Part B applies ONLY when the project's actual tech stack matches.** Default
new-project stack (FastAPI + React + Vite + PostgreSQL · OAuth2 · frontend
mounted at `/static` · responsive) and the rules for adapting to other stacks
(Vue / MySQL / MongoDB / Go…): **full text in REFERENCE.md → Part B (B1/B2)**;
templates in APPENDIX.md §A5 / §A6. Existing projects: apply ALL Part A
principles, adapt to the project's stack, never force a stack change.

"""

C123 = """## PART C — Workflows (binding skeletons — full steps in REFERENCE.md)

### C1. New Project Workflow
**R3 read (REFERENCE.md → Part C: C1) before executing.** Binding order:
`0 §2 ZERO (+ Mode line) → 0.5 Design Gate A → 1 git init + initial commit →
2 design docs per §A5 (no skipping) → 3 review & feasibility loop →
4 BACKEND_DESIGN.html → 4.5 Design Gate B → 5 config.toml → 6 backend →
7 frontend → 8 scripts (linux + windows) → 9 build via script/ → 10 start via
script/ → 11 acceptance.md + capture per announced verifier mode + §A4.7 API
tests → 12 Act→Capture→Verify→Fix→Log until ALL pass or cap/stall + convergence
+ 8-column table → 13 acceptance checklist → 14 memories (A7.9) + Memory Gate
(A7.10) → 15 README + requirements.txt + package.json + final commit`.

### C2. Modifying Existing Project ★
**R2 read (REFERENCE.md → Part C: C2) before executing.** Binding order:
`Step -1 §2 ZERO FIRST → Step 0 survey: memory (§3.2) → config.toml →
README.html → script/ → project tree → Step 1 existing scripts (COV-2) →
Step 2 respect existing configuration → Step 3 match existing code style →
Step 4 design docs ONLY per §A5 table (+ Gate A/B when created) → Step 5
baseline commit "backup: before changes" + "Baseline verified GREEN" per
change-wave (COV-9; verdict as the FIRST verification_log entry) → Step 6 test
changes: §A4.7 (+A4.7b) backend-only · §A4.1 loop UI/runtime · major change →
A4.9 reviewer (COV-8) → Step 7 acceptance checklist → Step 8 memory (A7.9) +
Memory Gate + ★ convergence + 8-column table (A4.4)`.

### C3. Large-Task Implementation Plan (Conditional)
**Trigger:** ≥3 files or multi-step inter-dependencies. **R4 read
(REFERENCE.md → Part C: C3) before writing the plan.** Write `docs/PLAN.md`
BEFORE implementing, for a zero-context executor. Per task block: **Files**
(exact create/modify/test paths) · **Interfaces** (Consumes exact signatures;
Produces exact names + types) · **Test seam** (existing seams preferred; fewest)
· **Steps** (one action each, 2-5 min, each with its verification command;
logic-bearing steps test-first per §A4.8). **Consistency Hub** before Step 1:
one row per shared entity `entity | canonical value/type | source of truth`;
write once, cite always; a rename changes the hub row first, then grep the old
spelling — zero hits is the verification. **No placeholders** ("TBD", "handle
edge cases", "write tests for the above", "similar to Task N") — each is a plan
FAILURE. Self-review inline: coverage · placeholder scan · type consistency.
Template: APPENDIX.md §A7.

"""

CHECK = """## MANDATORY CHECKLIST — Verify Before Outputting (core)

Full ~40-item list: COMPLETION_GATE.md §PRE-OUTPUT (R1b). Before declaring done:
- [ ] **§1 Covenant** — all 12 (COV-1..COV-12) checked for THIS completion; `[Covenant Recall]` line emitted
- [ ] Mode declared; AUTO → `tests/decisions.md` ADRs + `[Decisions]` line; no unresolved `paused_state.md`
- [ ] §2 ZERO first · mode + memory loaded (§3) · R1/R1b (+R2-R5 for the branch) read
- [ ] COV-9 baseline (Modify-Existing): `backup: before changes` commit + one run via `script/` + `- Baseline verified GREEN` as FIRST log entry
- [ ] COV-2 scripts-only lifecycle · COV-1 tests EXECUTED with on-disk evidence ("build passed" is NOT evidence)
- [ ] `tests/acceptance.md` first line `> cap=5  stall=3×` · loop ended by ALL pass or declared cap/stall
- [ ] COV-5 verifier announced at task start; ≥1 iter entry; `diagnosis:` on every FAIL
- [ ] FRESH run on the exact tree delivered (no commit after the last test)
- [ ] A4.8 RED evidence logged (logic-bearing code) · A4.7/A4.7b done for backend changes
- [ ] COV-8 A4.9 dispatched + adjudicated, or `A4.9 not triggered —` backed by `git diff --stat`
- [ ] Memory topic + MEMORY.md index updated + A7.10 passed (`[Memory Gate] Passed: …` + `memory_gate: pass`)
- [ ] `python3 tests/assert_artifacts.py` exit 0 + `assert_artifacts.py: pass=N/fail=0` · `[Verification Gate]` + 8-column table filled
- [ ] config from the project config file (never hardcoded) · acceptance checklist passed

**If any item is unchecked, return to fix it. Do NOT output "done".**

"""

out = (lines[:i_intro] + [INTRO] + lines[i_s1:i_a4] + [A4] + lines[i_a5:i_b]
       + [B] + [C123] + lines[i_c4:i_check] + [CHECK] + lines[i_ref:])
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text("".join(out), encoding="utf-8")
print("candidate:", OUT, OUT.stat().st_size, "bytes (source", SRC.stat().st_size, ")")
