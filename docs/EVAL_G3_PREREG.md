# G3 preregistration (frozen before runs)

**Status:** design frozen; execution is `not_run` (budget-blocked). No result
may be reported as verified until this file's hash matches
`tests/eval/g3/prereg.sha256` and the runs exist.

## Design

- **Tasks:** 16 (the G1 set). **Contamination check:** every task hash is
  compared with the public corpus; contaminated tasks are replaced by private
  held-out tasks, keeping n=16. If fewer than 16 clean tasks exist, report the
  actual n and the resulting MDE — never pad with contaminated tasks.
- **Arms:** `bare` · `core` · `full_forced` · `mini_forced`.
- **Seeds:** 3 per arm per task; total 192 runs (240 if `full_self_trigger` is
  added).
- **Primary endpoint (ONE):** task pass rate at the seed level; paired by task
  against `bare`. Secondary: cost/task, tokens, wall time, load rate.
- **Analysis:** paired differences, SEM, 95% CI, MDE/power. Report
  `indeterminate` separately; it is never counted as pass.
- **Power:** at n=16, seeds=3, p=0.5, MDE ≈ 0.424 absolute. If the expected
  effect is smaller, add tasks/seeds or label the result **directional**; do not
  claim significance.
- **Stopping rules:** no peeking; stop early only for budget exhaustion
  (publish partial, mark `incomplete`), harness breakage (publish
  `indeterminate`), or a preregistered safety stop.
- **Multiplicity:** primary endpoint only; secondary metrics use Holm.

## Honest status

This prereg does **not** contain results. `tests/eval/g3/summary.json` says
`status: not_run`; a single successful run is never a reliability claim.
