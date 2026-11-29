# W10 A4.9 review verdicts — stop-guard / loop-guard false-positive hardening

Range reviewed: `9bd512d..a2871d2` (two independent fresh-context reviewers; A ran via `opencode run deepseek-v4-pro`, B via the task subagent, both read-only). Findings were adjudicated against the code and the acceptance criteria; Critical/Important were fixed and covered by the tests below.

## Reviewer A — assessment: ready-with-fixes

| # | Severity | Finding | Adjudication |
|---|----------|---------|--------------|
| A1 | Important | `pass=0/fail=0` counted as a completed wave; vacuous final-run silences the guard | **Fixed.** `waveComplete` reverted to `pass=[1-9]\d*/fail=0(?![\d.])`; T27e16 inverted to expect a prompt; B12/B8 anchors tightened. |
| A2 | Important | read-only/DOC/awaiting whitelists suppressed explicit euphemism/truncation | **Fixed.** Whitelists apply only to the positive (no-euphemism) leg; T27c37/T27c38 pin DOC/awaiting + euphemism → prompt. |
| A3 | Important | v2 positive leg fully dead (no roles/lastUserAt); stop-debt lost | **Fixed.** `assistantTextSince` falls back to the assistant corpus on v2; `wroteTaskAfterUser` falls back to `createdTs` when no user event; T27e21 pins v2 debt. |

## Reviewer B — assessment: not ready (pre-fix)

| # | Severity | Finding | Adjudication |
|---|----------|---------|--------------|
| B-C1 | Critical | `stopReadOnlyInstruction` over/under-matched ("read-only mode", "no changes in behavior", "do not change the tests"; missed 请勿/don't touch) | **Fixed.** Rewritten imperative/scope detector; T27c28-c32 pin both directions. |
| B-C2 | Critical | `stopAwaitingUser` matched sign-offs/narration ("let me know", "which path") and missed "waiting on"/"麻烦确认" | **Fixed.** Direct-request phrase set only; T27c33-c36 pin both directions. |
| B-I1 | Important | pending→completed writes and the 400-tool cap lost write evidence; v1 hosts without user events dead | **Fixed.** Scalar `lastTaskWriteAt`/`lastTaskWritePath`/msgID set on completed write; T27e18 pending path; `createdTs` fallback. |
| B-I2 | Important | re-emitted user message moved the turn boundary; replayed old gate text could spoof | **Fixed.** Same-user-ID re-emission no longer moves `lastUserAt`; `msgAt` only from `message.updated`; T27e19 re-emission test. |
| B-I3 | Important | previous-session Class DOC exempted a new CODE task; pass=0 guard bypass | **Fixed.** Class DOC honored only when the log was written this session (`logFresh`); T27e20 stale-DOC fixture; pass=0 reverted. |
| B-I4 | Important | reasoning excluded from the visible ceiling became unbounded | **Fixed.** Separate 1MB reasoning backstop (`loopGuardReasoningCeilingBytes`, min 256KB); T24l >1MB reasoning test. |
| B-I5 | Important | opt-in tool-frequency silently drops the 40–450 varied-arg incident class | **Accepted risk, documented.** Default-off is intentional (tool-name frequency is not a loop signal); T35d2 pins the 45-call opt-in shape; memory/CHANGELOG name the lost default coverage. |
| M1 | Minor | `fail=0.5`/`fail=00` counted as complete | **Fixed.** `fail=0(?![\d.])` in `waveComplete`, B8, B12. |
| M2 | Minor | id-less reset / config override untested | **Partially fixed.** T24l id-less user-boundary reset added; config override remains covered by the existing T35f pattern rather than a dedicated ceiling test. |
| M3 | Minor | lazy config still parsed on hot tool/long-delta paths | **Fixed.** 1s path-keyed config cache. |
| M4 | Minor | v2 id-less doc claim contradicted the adapter | **Fixed.** Docs now say "observed user boundary". |

## Re-check after fixes

- `node scripts/audit_selftest.mjs` → 383/0 (1 skipped), exit 0 (`tests/w10/green14-selftest.log`).
- `node scripts/mutation_sweep.mjs` → 41/0 (`tests/w10/green6-sweep.log`).
- `node tests/plugin_compat_test.mjs` → 69/71, same E3/G9 pre-existing fail-set (`tests/w10/green6-compat.log`).
- Companion budgets: 45,000 / 44,986 / 44,831 bytes.

## Scoped re-review (fix diff a2871d2..HEAD)

Verdict: **ready**. All A/B Critical/Important findings were marked ADDRESSED; M1/M3/M4 fixed; M2 (config-override test) was closed by the new `T24l-ceiling-cfg` test. Two new residuals were raised and fixed:
1. `stopReadOnlyInstruction` under-matched bare "只读任务" / object-less "请勿修改" → added the `(只读|read-only) (任务|task|scope)` and `(请勿|不要|别)修改[，,。.!！]` branches; T27c39/c40.
2. v2 `assistantTextSince` scanned the whole corpus and could let an old gate line suppress a later debt entry → v2 fallback now returns `""`; `aTail` is the only v2 marker source.
