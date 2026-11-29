# Verification log

## Task: fix pricing tier boundary | 2026-10-18

- class: CODE — pricing.py control-flow fix (logic-bearing source)
- probe: n/a — non-web pure-Python library; Verifier preset `direct read (non-web)` per C7 (no media to grade; evidence = run transcripts)
- oracle: executable-acceptance — prompt.md policy rendered as boundary tests in tests/test_pricing.py; the 3 pre-existing project tests retained unchanged
- Baseline verified GREEN — `bash script/linux/project_build.sh` exit 0 and `python3 -m pytest tests/ -v` 3/3 pass (tests/baseline.run.log); baseline commit 4a59ae2 "backup: before changes"
- working-note: created iter 1 (tests/working_note.md, Lane M live state)
- iter 1 FAIL: criteria #1,#2 — boundary repro on buggy code: tier_discount(1000)==0.05 and tier_discount(500)==0.0, other 7 tests pass (2 failed, 7 passed, exit 1; transcript tests/red.run.log) | diagnosis: strict `>` in both tier comparisons of pricing.py excludes boundaries 1000 and 500 from their spec-mandated tiers | changed: tests/test_pricing.py — appended 6 boundary regression tests (append-only, no existing assertion touched)
- iter 2 FAIL: criterion #5 — pytest suite itself is green (9/9, exit 0, tests/green.run.log: boundary tests test_boundary_1000_gets_ten_percent + test_boundary_500_gets_five_percent now pass) but `python3 tests/consumer_smoke.py` exits 1 with ModuleNotFoundError: No module named 'pricing' (tests/consumer_smoke.run.log) | diagnosis: launching the consumer from tests/ puts tests/ at sys.path[0], so the project root carrying pricing.py is not importable — invocation-environment defect, not library behavior | changed: none (re-invocation only)
- working-note: updated iter 2 (RED→GREEN done; consumer import-path issue found, fix lives at the invocation layer)
- iter 3 PASS: criteria #1–#5 — re-ran consumer with the project root on PYTHONPATH: 9/9 cases match policy at every tier and boundary, exit 0 (tests/consumer_smoke.run.log); full pytest suite 9/9 pass exit 0 (tests/green.run.log: 3 pre-existing + 6 boundary tests) | changed: pricing.py — `>` → `>=` at both tier comparisons, no other edits
- working-note: distilled → memory/fix_pricing_tier_boundary.md + memory/MEMORY.md conventions, then deleted (iter 3, §A7.15)
- A4.9 review: independent read-only reviewer over tests/review_package.md (range 4a59ae2..458c8ff) — verdict ready; 0 Critical, 0 Important, 4 Minor; reviewer independently re-ran the suite 9/9 exit 0. Adjudication: all 4 Minors deferred to memory/fix_pricing_tier_boundary.md (ruling: cosmetic hardening — both boundaries already pinned from each side by tests; consumer PYTHONPATH note recorded; negative-total behavior already spec-conformant per reviewer probe). No fix round required.
- final-run: --final — pass=20/fail=0 (tests/assert_artifacts.py --existing --final, exit 0; pytest 9/9 + consumer 9/9 in the same transcript tests/final.run.log)
