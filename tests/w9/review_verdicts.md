# W9 Review Verdicts + Adjudication (2026-10-19)

Two fresh-context adversarial reviewers were run via `opencode run
--standalone --auto -m deepseek/deepseek-v4-pro` in isolated workspaces with
`edit`/`shell`/`external_directory` denied (the `task`-tool subagent path was
cancelled by the harness). Raw verdicts live outside the repo
(`/tmp/vw-w9-review/r1/verdict1.md`, `r2/verdict2.md`) because they quote
credential-shaped examples; this file is the sanitized adjudication.

## Reviewer 1 — correctness/security (verdict: ready-with-fixes)

Important:
1. Removing bare `pwd` hid real `db_pwd`/`MYSQL_PWD`-style keys. The actual
   `PWD:` FP is a path-shaped value, so the keyword was not the problem.

Minors:
2. `PATH_VALUE`'s `~`/`$`/drive branches were unreachable (the value class
   excludes those chars); only `/` can match.
3. Stale "any dotted unquoted value is a reference" comments/hub wording.
4. Value-blind exemptions: approval line skipped all rules; `*_LEN` accepted
   non-numeric values; references accepted non-identifier segments; path
   values were exempt for every key.
5. The two scanners' generic key lists still diverged (`credential` vs
   `private_key`/`access_key`).

## Reviewer 2 — spec/sync (verdict: ready-with-fixes)

Important:
1. `sync_skill.apply_fix` computed a `root` guard then ignored it — `--fix`
   could invent an absent eval tree.
2. `--allow-missing-eval` did not cover the three `task *` canonicals.
3. `tests/w9/final-assert.log` (acceptance #7) was not yet on disk at review
   time.

Minors:
1. CHANGELOG/log said S37-S39 and stale totals (now S37-S44; 57/57, 48/48).
2. No ADR for the `pwd` deviation (now D-W9-6).
3. `tests/project_profile.json` unexplained (now D-W9-7).
4. Duplicated semantics weakly pinned (now S43/S44 cover the review shapes on
   the group-14 side).
5. `ADR D-1` naming and the SKILL.md byte note (fixed to D-W9-1 / 48,999B).

## Adjudication

| # | Finding | Ruling |
|---|---|---|
| R1-1 | `pwd` removal hides real keys | **FIXED** — `pwd` restored; path exemption scoped to path-typed keys; `db_pwd` TP + S40 |
| R1-2 | dead path branches | **FIXED** — `PATH_VALUE = ^/`; unreachable prefixes documented as charset-excluded |
| R1-3 | stale any-dot comments | **FIXED** — scanner comment + hub row rewritten |
| R1-4 | value-blind exemptions | **FIXED in part** — approval skips generic only; `*_LEN` numeric-only; reference segments must be identifiers; path only path-typed keys. Residual named: a generic secret placed inside an approval reason is trusted metadata (D-W9-8) |
| R1-5 | key-list divergence | **FIXED** — both lists are now identical |
| R2-1 | `--fix` invents trees | **FIXED** — absent trees skipped, never created; SS6 |
| R2-2 | `--allow-missing-eval` misses tasks | **FIXED** — label helper covers `task *`; SS7 |
| R2-3 | final assert evidence missing | **ADDRESSED at completion** — `tests/w9/final-assert.log` produced on the delivered tree |
| R2-M1 | stale counts/scopes | **FIXED** — S37-S44, 57/57, 48/48, pytest 3 |
| R2-M2 | no ADR for `pwd` | **FIXED** — D-W9-6 |
| R2-M3 | profile file unexplained | **FIXED** — D-W9-7 |
| R2-M4 | weak parity pin | **FIXED** — S43/S44 + both suites' TP/FP vectors |
| R2-M5 | naming/byte note | **FIXED** — D-W9-1; 48,999B unchanged |

**Result:** all Critical = 0; all Important fixed; Minors fixed or explicitly
ruled. Scoped re-review of the fixes follows in the verification log.
