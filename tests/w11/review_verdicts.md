# W11 review verdicts — A4.9 dual adversarial + scoped re-reviews

Scope: `99ec5d9..HEAD` (W11 stop-guard blind-spot closure). Two independent fresh-context reviewers were dispatched over the initial range, then the same reviewers performed four scoped re-reviews of each fix round. The loop hit the §A4.9 cap (5 scoped rounds); the final adjudication is recorded here.

## Review rounds

| Round | Range | Verdict | Main findings |
|---|---|---|---|
| Initial A/B | 99ec5d9..eefb477 | not ready | self-attested final-run/seal; log rewrite fallback; cumulative gate re-stamp; v2 gate dropped; first-not-last final-run; B12/guard mismatch; read-only/awaiting precision; DOC status-only; bash redirects |
| Scoped 1 | eefb477..dac89a8 | not ready | whole-turn-slice trusted a prior same-turn Task; class from first slice block; B12 stale artifacts; v1 role-less; v2 multi-message gate; heredoc-after/no-space; HTML path; read-only negation |
| Scoped 2 | dac89a8..712c31e | not ready | delta overlap re-stamped early gate; same-block DOC; config/SQL omitted; v1 role-less reset; v2 latest-part only; heredoc/no-space; seal model-attestable |
| Scoped 3 | 712c31e..9b59e52 | not ready | report-path code bypass; data JSON path-blind; assistant-only late gate; Task+Notes; `endsProceed` uncued; seal-only decision |
| Scoped 4 | 9b59e52..93f8f34 | not ready | `output/app.html`/config hidden; `src/data.json`; v1 late gate + Done; Task assert + Notes final; uncued proceed; seal text |
| Scoped 5 | 93f8f34..4118274 | ready-with-fixes | `src/report.json` path-blind; code-dir/build-file coverage; stale Notes final-run; minor read-only/data/cp edges |
| Final adjudication | 4118274..HEAD | **ready** | all Critical/Important fixed or ruled; final evidence added |

## Final dispositions

- **Critical/Important fixed:** final-run binding to assert output or a turn-fresh bound log; append-only turn log slice with hash anchor; current Task block selection; first-class-in-block; 18-char delta gate boundary + first-seen gate seq; v2 current-turn message set; report-name-only HTML exemption; config-name rejection under report paths; code-dir–scoped data/report names; extensionless build files; quote-aware bash redirect parser (heredoc first line, fd vs filename, tee, cp/mv destination incl. `-t`/`--target-directory`/combined); v1 no-user gate turn set with `inLast`/seq; v2 success-only write evidence; Class DOC/read-only code cross-check with sticky boolean; read-only quote/negation/document-action handling; awaiting request-cue handling; B12 shared `finalRunEvidence`.
- **Ruled/parked (recorded, not silently discarded):**
  - `- seal:` alone is not completion evidence — ADR D-W11-4; assert-run or a bound log is required.
  - Trailing `## Notes` completion evidence is ignored — the canonical contract is the current task block; a copy of an old final-run in Notes cannot authenticate a new task.
  - `src/metrics.json` / `src/audit.json` remain code under a DOC/read-only claim (conservative; a data layer under `src/` is not a report).
  - `build the app` remains implementation; only `build the project` is a verification action.
  - No new mutation-sweep mutants for the W11 predicates; they are pinned by 503 selftest checks.
  - `src`-named report files, `table.json`-like names, and a `cp -t/path` attached form were added/fixed where cheap; any remaining exotic shell form is a known parser boundary (bash is outside the write gate by design).
- **Compliance:** final assert/scan/seal/sync evidence is in `tests/w11/final-*`, `seal*`, `scan-*`, `sync-check.log`, and the W11 block of `tests/verification_log.md`.

## Reviewers

Two fresh-context `general` agents (read-only) were used for every round; their raw verdicts are preserved in the transcript and the round diffs in `tests/w11/review_package.md`, `review_fix_package.md`, `review_fix2_package.md`, `review_fix3_package.md`, `review_fix4_package.md`, `review_fix5_package.md`.


## W12 review (leftover closure)

- Two independent fresh-context reviews over `092eb1f..8fe6415`; both found Class-E approval bypasses and seal parity issues. Fix rounds: `90df726` (negation/current-turn, seal removed from completion, heredoc/report/classifier edges) and `ce57d72` (natural approvals/denials, comment/`<<-` heredoc, report index/config scope).
- A second scoped re-review over `90df726..ce57d72` still flagged Class-E denial variants. Final fixes: same-clause Class-E approval, broad negation list, no bare/generic grants, current-turn record slice, `output` generic JSON/report exemptions, `<<-` comment parser, stale docs corrected.
- Adjudicated at the review cap: remaining `verifyEvidenceManifest` parity gaps are **diagnostic-only** (the helper is not completion evidence; D-W12-2); no completion-trust path uses it. Final FCV on the committed tree: **pass** (563/0, 44/0, assert 30/0, seal VERIFIED, four copies identical, repo `origin/main...main = 0 0`).
