# Verification Log — W8 hardening

- class: CODE — eval runner permissions, canonical execution, process-group lifecycle, checker
- verifier: direct read (non-web)
- acceptance: tests/w8/acceptance.md

- baseline: `suite/venv/bin/python -m pytest harness/tests -q` in vibeweaver-eval — 91 passed (run below)
- baseline: `python3 tests/assert_artifacts.py --existing --backend-only --final` in main — 34 checks pass (W6 gate)
- Baseline verified GREEN — proceed
- iter 1 FAIL: criteria #1/#3 (read denies + process-group kill) | diagnosis: staged permissions had no `read` deny for the eval repo/`suite/tasks`, and timeout used `proc.kill()` which leaves the opencode server child | changed: harness/tests/test_runner_v2.py (RED only)
- iter 2 PASS: criteria #1/#3 | evidence: read/edit/external_directory denies + `start_new_session`/`killpg`; harness 94 passed; permission probe absolute hidden-test DENIED
- iter 3 PASS: criterion #2 | evidence: task-local canonical + sha + `-S -I`; re-grade full pass=true / bare false; other two compliance tasks pinned; canonical 16/16 in run tree
- iter 4 PASS: criteria #4/#5 | evidence: sandboxed calibration bare false / 0.154 / 41s; full true / 1.0 / 903s; 0/2 contaminated; 19 gate events; `assert_w8.py` 29/29
- iter 5 PASS: criteria #1/#6 | evidence: sandbox probe abs DENIED / symlink DENIED / staged skill OK; live timeout timed_out=true / exit -9 / no survivors; scoped A4.9 re-review C1/C2 + I3-I6 ADDRESSED, ready-with-fixes
- token: na (opencode DB not captured; wall recorded for both cells)
- test-change: tests/w8/assert_w8.py — new W8 machine checker (evidence gate; no existing test assertions changed)
- final-run: assert_w8.py — pass=29/fail=0; root assert --final 34/34; harness 94/94
