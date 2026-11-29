> cap=5  stall=3×

# Acceptance — W9 shared-script payload fixes (2026-10-19)

1. `python3 scripts/scan_secrets.py --all .` exits 0 with zero findings on the dev tree; `python3 scripts/scan_secrets.py --diff HEAD` is clean on the delivered tree.
2. False-positive semantics are fixed in `scan_secrets.py`: `- secret-approved:` metadata lines, `TOKEN_ALPHABET`-style character-set constants, `PWD:`/path-shaped values, and unquoted reference expressions (`os.environ.get`, `process.env.X`) are clean.
3. True-positive detection is preserved: AWS access-key id, `sk-…` (incl. `sk-ant-api03-`), PEM private-key block, JWT, and a real-looking generic password assignment (quoted high-entropy literal) are still caught.
4. `assert_artifacts.py` group 14 shares the same generic-credential semantics: `PWD: /var/...` passes, a quoted real-looking password literal fails, and the negative/positive fixtures are in `tests/test_assert_groups.py`.
5. `python3 tests/test_scan_secrets.py` and `python3 tests/test_assert_groups.py` both pass; `python3 -m pytest tests/test_scan_secrets.py tests/test_assert_groups.py -q` passes.
6. `python3 tests/sync_skill.py` exits 0: dev `scripts/` and `tests/` copies, the installed skill, the eval snapshot, and the three task canonicals are sha-identical; each task.json `canonical_assert_sha` matches its canonical file.
7. `python3 tests/assert_artifacts.py --existing --backend-only --final` reports `pass=N/fail=0`.
8. `python3 scripts/mm_probe.py --selftest` passes and `node scripts/audit_selftest.mjs` passes on the delivered tree.
9. `SKILL.md` remains under 49 KB and byte-identical to the baseline (no eval-specific content added); the P1 gate hardening (`python3 -S -I`) is either implemented with a GATE-BLOCKED-path test or explicitly recorded as deferred.
