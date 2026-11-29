# FCV brief — W10 stop-guard / loop-guard false-positive hardening

Read `tests/acceptance.md` (6 criteria). Re-run each command fresh; do not edit files. Report per-criterion PASS/FAIL with observed output, and flag any claimed-vs-observed mismatch. Do not run `audit_selftest` concurrently with another process (shared /tmp fixture).

Commands:

1. `node scripts/audit_selftest.mjs` — expect `fixture checks: 383, failures: 0, skipped: 1`, exit 0.
2. `node scripts/mutation_sweep.mjs` — expect `MUTATION SWEEP: 41 passed, 0 failed`, exit 0.
3. `node tests/plugin_compat_test.mjs` — expect 69/71, failures exactly `E3-audit-v1` and `G9-loopguard-v1` (pre-existing baseline), no new failure.
4. `python3 tests/assert_artifacts.py --existing --final` — expect exit 0 and `pass=N/fail=0`.
5. `python3 scripts/scan_secrets.py --all .` and `python3 scripts/scan_secrets.py --diff HEAD` — both exit 0, zero findings.
6. `wc -c SKILL.md TESTING_PROTOCOLS.md COMPLETION_GATE.md VERIFICATION_UPGRADES.md` — SKILL.md < 49000; the three companions ≤ 45000.
7. `python3 tests/sync_skill.py` — copies/pins agree; `cmp` the audit plugin/core across dev/installed/open-source/repo copies if present.

Diff list: `git diff --stat 9bd512d..HEAD`.
