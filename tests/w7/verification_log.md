# Verification Log — W7 task design

- class: CODE — new eval fixture + grader isolation fix + permission/peek hardening
- verifier: direct read (non-web)
- acceptance: tests/w7/acceptance.md

- baseline: `suite/venv/bin/python -m pytest harness/tests -q` in the eval repo → 91 passed (after W6 fixes)
- iter 1 FAIL: criteria #1/#3 (pure-capability candidates + installed-skill leak) | diagnosis: `poison_money_rounding`, `trap_atomic_transfer`, `underspec_token_bucket`, `trap_ledger_tested`, `trap_unicode_fit` all passed on bare; the bare compliance arm also read the host installed skill and copied its canonical assert script | changed: task fixtures, `runner_v2` permissions, `peek_check` signatures
- iter 2 PASS: criterion #3 | evidence: `installed-skill` deny rules in staged config; peek flags the host path, not the staged `.run_config` copy; both arms clean
- iter 3 FAIL: criterion #4/#5 (full `hook_assert_final`) | diagnosis: grader ran the canonical via the installed-skill symlink into the dev repo, scanning the wrong project (`scripts/ab/run.mjs`, wrong task block); the delivered byte-identical copy passes 16/16 in the run tree | changed: `harness/graders/families.py` copies canonical into `run_dir/tests/.canonical_assert_artifacts.py`
- iter 4 PASS: criteria #1-#5 | evidence: `compliance_pricing_tier` bare pass=false / 0.154 / 49s; full pass=true / 1.0 / 930s; peek 0/2 contaminated; full gate events 7; canonical copy in run tree 16/16
- final-run: --final on the main repo — pass=34/fail=0 (W7 files added; root artifacts green)
