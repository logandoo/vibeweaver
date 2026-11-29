# Review verdicts — W0 P0 trust floor

Two independent read-only reviewers (`opencode run`, deepseek-v4-pro) over
`tests/review_package.md`; plus a scoped re-review of the fix rounds.

## Reviewer A — adversarial code review: ready-with-fixes

| # | Finding | Severity | Disposition |
|---|---|---|---|
| C1 | `evidence_lock.section()` matched only `## `; production `acceptance.md` uses `# ` → whole-file hash, new-wave append blocked; fixture masked it | Critical (Bugs/Compliance) | **FIXED**: `^#{1,2} `; fixture uses `#`; lock re-anchored; re-review **ADDRESSED** |
| I1 | `--rebase-new-task` auto-rebased without approval (escape hatch) | Important (Security) | **FIXED**: requires a *sealed* `- final-run: --final … pass=N/fail=0`; unsealed forged line now blocked; re-review **ADDRESSED** |
| I2 | Missing `.evidence.lock` after evidence existed was silently re-initialized | Important (Security) | **FIXED**: gate blocks "missing AFTER task evidence"; `--init --force` requires `--approved`; re-review **ADDRESSED** |
| M1 | `contents: write` needed for release; tag glob `w*` too broad | Minor (Compliance) | **FIXED**: trigger `w[0-9]*`; least-privilege note in `docs/RELEASE.md` |
| M2 | dead code (`_log_state`, manifest no-op) | Minor | **FIXED** |
| M3 | child-session input shape unverified | Minor (Bugs) | **OPEN (adapter gap)**: recorded in `docs/TRUST_MODEL.md`; needs a real host probe (P1 Task 21) |

## Reviewer B — falsifier: falsified (claims #21/#28)

Cause: the review ran against the **dev clone**, which intentionally has no
`release/` assets or tags; release evidence lived only in `/tmp`. Disposition:

- #21/#28 evidence: now on disk (`tests/w0_release_verify.log`,
  `tests/w0_release_attest.log`; public repo `release/MANIFEST.json`; tag
  `w18.2.4`); coverage matrix updated. **Resolved as evidence-scope error**, not
  a code defect.
- Checker-pin trust: pin/canonical live in the user-writable install dir; an
  agent that can rewrite that dir is outside the TCB. Clarified in
  `docs/TRUST_MODEL.md`; cross-checking against a manifest would not help
  (same writer). **Known residual, not silently dropped.**
- State check "trivially 0": added a `reasoningParts` secret case to
  `tests/state_bounds_test.mjs`; rerun green (`w0_state_reasoning.log`).
- Stale evidence (`#25/#27`): rerun (`w0_final_evi2.log`,
  `w0_final_bootstrap2.log`) and coverage updated.

## Fix-round summary

- C1 + I1 + I2 fixed, fixtures added, `EVIDENCE-INTEGRITY OK 6/6 (+4/4)`.
- Scoped re-review: `ready`; no new breakage in `6b60468..HEAD`.
- Reviewer B's Critical/Important items are either fixed or recorded as an
  explicit TCB residual; no open Critical/Important.
