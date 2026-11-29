# W1 exit review verdicts

Two independent read-only reviewers (`opencode run`, deepseek-v4-pro) over
`tests/review_package_w1.md`.

## Reviewer A — adversarial: not ready

| # | Finding | Disposition |
|---|---|---|
| C1 | `check_claims.py` scanned the **oldest** CHANGELOG block (`parts[-1]`), so live tree was 2–10 unbound and CI step would be red | **FIXED**: first `##` block after preamble; new tokens registered; repo `0 unbound` |
| I1 | `--force` over an unmanaged tree printed a backup but copied zero files (data loss) | **FIXED**: backup snapshots all non-`memory/` files; regression test added |
| I2 | Compatibility matrix claimed Node 22 with no Node 22 CI leg | **FIXED**: Node 20 supported; Node 22 moved to adapter row; test rejects the old claim |
| I3 | Effect-claim `ci` was vacuously satisfied by `"not computed"` | **FIXED**: placeholder rejected; registry uses explicit `directional (single run; no CI interval)` |
| M1 | `--backup` was a dead flag | **FIXED**: explicit backup path |
| M2 | `riskApproved` basename fallback over-approved same-named files | **FIXED**: full relative path only |
| M3 | dead fallback in `bootstrapText()` | **FIXED** by clean model-class line construction |

## Reviewer B — falsifier: falsified (claims registry)

- Critical claims-registry failure: same root cause as A/C1 — **FIXED**.
- Important post-hoc `GATE-WARNING` degradation was claimed but not implemented
  for hosts without a pre-hook — **FIXED** in the v1 after-hook path.
- Node 22 over-claim — **FIXED**.
- Installer force-backup — **FIXED**.
- Remaining minor: `--backend-only` fixture not exercised; risk approval path
  matching is narrow but still string-based; v2 support is loader-simulation
  evidence (documented adapter caveat).

Final: repo suite 106 tests OK, `check_claims.py` 0 unbound, security 8/8,
self-check OK; release `w18.3.5` CI 6/6.
