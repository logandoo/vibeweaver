> cap=5  stall=3×

# Verification Log — W9 shared-script payload fixes (2026-10-19)

- class: CODE — logic-bearing scanner rules (scan_secrets.py / assert_artifacts.py group 14) + behavior-asserting tests
- Baseline verified GREEN — after environment repair: `bash script/linux/project_build.sh` → audit selftest PASS, mutation sweep 41/0, compat 69/71. Two pre-existing order-flaky failures (E3 stale-latch, G9 loopguard) are recorded in `memory/project_working_memory_cues.md` as clean-HEAD leftovers; quarantined by scope (this wave does not touch gate/loopguard). See ADR D-W9-1 in `tests/decisions.md`.
- baseline-env: a stale `/tmp/tests` symlink (Oct 14, target vibeweaver-repo/tests) made the gate's `findProjectRoot` resolve `/tmp`, so all compat gate fixtures ran against the repo's own tests. Moved to `/tmp/tests.stale-w9-20261019` (symlink only; target untouched); baseline re-run then exercised the real gate. Log: `tests/w9/baseline-build-20261019.log`.
- baseline-scan: `python3 scripts/scan_secrets.py --all .` → 6 findings (2 in this plan doc for `PWD: /var/...`, 1 `TOKEN_ALPHABET` in `scripts/mm_probe.py`, 3 in `tests/test_assert_groups.py`: S8 safe-reference lines 179/180 + approval metadata line 238). The plan's expected `verification_log.md:35` hit is no longer present. All 6 are false positives addressed by P0-1/P0-2.
- note: the loop-guard `tool-frequency` interrupt during baseline diagnosis was legitimate bulk work (environment root-cause + re-run), not a stall.
- test-change: tests/test_scan_secrets.py — W9: added P0-1 false-positive vectors + a `--diff` scenario + a pytest entry point; no assertions removed or weakened
- test-change: tests/test_assert_groups.py — W9: added S37-S44 group-14 fixtures + a pytest entry point; no assertions removed or weakened
- test-change: tests/sync_skill.py — W9: new fail-closed canonical-copy/pin checker
- test-change: tests/test_sync_skill.py — W9: new checker TP/FP harness
- iter 1 FAIL: criterion #2 (scan false positives) | diagnosis: approval metadata, `TOKEN_ALPHABET`, `PWD:` paths, and safe references all hit the generic rule; `--diff` also flagged them | changed: tests/test_scan_secrets.py (RED only) — 43/51 (`tests/w9/red-scan-secrets.log`)
- iter 2 FAIL: criterion #3 (TP preservation) | diagnosis: any-dot reference exemption made `SENDGRID_API_KEY=SG.…` a false negative | changed: scripts/scan_secrets.py (rooted receiver/call predicate) — 50/51
- iter 3 PASS: criteria #1/#2/#3 | evidence: 51/51 + `--all .` clean (`tests/w9/green-scan-secrets.log`, `tests/w9/scan-all.log`)
- iter 4 FAIL: criterion #4 (group 14 parity) | diagnosis: group 14 still had bare `pwd` + any-dot exemption; S37/S39 failed | changed: tests/test_assert_groups.py (RED only) — 41/43 (`tests/w9/red-assert-groups.log`)
- iter 5 PASS: criteria #4/#5 | evidence: 43/43 + pytest 2 passed (`tests/w9/green-assert-groups.log`, `tests/w9/pytest.log`)
- iter 6 PASS: criterion #6 (canonical sync) | evidence: 7 assert + 3 scan copies + 3 pins agree; checker tests 5/5 (`tests/w9/sync-check.log`, `tests/w9/test-sync-skill.log`)
- iter 7 FAIL: criteria #2/#3 (review round 1) | diagnosis: removing bare `pwd` hid real `db_pwd`-style keys; approval-line skip skipped named rules too; path exemption was value-blind | changed: both scanners + tests (RED: new TP vectors + S40-S42)
- iter 8 PASS: criteria #1-#6 | evidence: scan 57/57; group 48/48; pytest 3 passed; checker 7/7 (`tests/w9/green-scan-secrets.log`, `tests/w9/green-assert-groups.log`, `tests/w9/pytest.log`, `tests/w9/test-sync-skill.log`)
- review: reviewer 1 (correctness/security) + reviewer 2 (spec/sync), fresh-context `opencode run` deepseek-v4-pro, edit/shell denied; both ready-with-fixes; adjudication in `tests/w9/review_verdicts.md`
- re-review: scoped correctness reviewer's S41/AKIA "Important" is FALSIFIED — `scripts/scan_secrets.py:31` + `assert_artifacts.py` SECRET_RES both carry `AKIA[0-9A-Z]{16}`; 57/57 and 48/48 executed. No change.
- re-review: scoped sync reviewer ready; sentinel readiness + SS8 added; checker 8/8
- deferral: P1 gate `-S -I` deferred (D-W9-3)
- working-note: created tests/working_note.md; updated after P0-1/P0-2/sync; distilled into memory/fix_payload_scan_fp_w9.md + deleted before the final gate
- final-build: audit 342/0 · sweep 41/0 · compat 69/71 (E3/G9 known) (`tests/w9/final-build.log`)
- final-suite: scan 57/57 · group 48/48 · checker 8/8 · pytest 3 · sync clean · scans clean
- seal: test baseline 48 files + code fingerprint (`tests/w9/seal.log`)
- final-run: --final — pass=28/fail=0
- fresh-verify: pass — all 10 acceptance commands re-run by a fresh-context verifier (`tests/fcv_report.md`)
- docs-drift: docs/PLAN_vibeweaver_payload_fixes_20261019.md — illustrative password literal reworded (D-W9-5)
