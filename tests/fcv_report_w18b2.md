# FCV Report — run #2 (w18b2) — 2026-10-21

Fresh-Context Verify of the delivered tree at `08cd174` (HEAD), run from the repo root.
All commands re-run unpiped to capture true exit codes (first pass piped through `tail`).

## Command table

| # | Command | Exit | Result |
|---|---------|------|--------|
| 1 | `node scripts/audit_selftest.mjs` | 0 | SUMMARY: fixture checks 571, failures 0, skipped 1 |
| 2 | `node scripts/mutation_sweep.mjs` | 0 | `=== MUTATION SWEEP: 44 passed, 0 failed ===` |
| 3 | `node tests/plugin_compat_test.mjs` | 0 | `=== COMPAT HARNESS: 82/82 passed, 0 failed ===` |
| 4 | `python3 tests/test_assert_groups.py` | 0 | `=== 71/71 pass ===` |
| 5 | `python3 tests/assert_artifacts.py --existing --final` | 0 | `assert_artifacts.py: all 28 checks pass (exit 0)` |
| 6 | `python3 scripts/scan_secrets.py --all .` | 0 | `scan_secrets.py: clean (named check: aws/github/slack/ai-keys/pem/jwt/generic-credential)` |
| 7 | `bash scripts/make_review_package.sh f0e5de7 HEAD /tmp/fcv_rp.md` | 0 | 2816 lines; contains `## git log --oneline (the range's commits)`, `## git diff --stat`, `## git diff -U10` sections (plus Task context / Uncommitted sections) |

## Claim table

| Claim | Result | Evidence |
|-------|--------|----------|
| `wc -c SKILL.md` < 49000 and every companion ≤ 45000 | pass | SKILL.md 48970B; COMPLETION_GATE 44992 · TESTING_PROTOCOLS 45000 · VERIFICATION_UPGRADES 44941 · APPENDIX 44419 · REFERENCE 32773 · WORKFLOWS_EXTENDED 23866 · MEMORY_RULES 28958 · MEMORY_TEMPLATES 10393 · ENGINEERING_STD 16311 · CODING_PRINCIPLES 4096 (all ≤ 45000) |
| `cmp scripts/assert_artifacts.py tests/assert_artifacts.py` identical | pass | `cmp` silent, exit 0 (CMP_IDENTICAL) |
| all 22 markers present in `scripts/assert_artifacts.py` (`grep -F`) | pass | 22/22 PRESENT: verification_log(15) · cap=5(2) · screenshot(4) · MEMORY.md(8) · start.sh(1) · git repo needs(1) · FLOW_DESIGN(1) · README(4) · Baseline verified GREEN(3) · workflow trace(2) · media evidence(3) · diagnosis:(3) · claim without stated coverage(1) · secret scan(5) · test-change:(11) · risk-tier(4) · secret-approved(6) · DOC-asset render gate(2) · exec-check(6) · working_note(3) · working-note(6) · repo-hygiene(27) |
| git tree clean (`git status --porcelain` empty except untracked `tests/w18sync/` logs) | **fail** | ` M memory/MEMORY.md` · ` M tests/evidence_manifest.json` · ` M tests/test_baseline.json` · ` M tests/verification_log.md` · `?? memory/fix_w18_batch2_semantics.md` · `?? tests/review_package_w18b2.md` · `?? tests/review_package_w18b2r2.md` · `?? tests/w18sync/`. Only the last is inside the allowed exemption. |
| `tests/debt_baseline.json` exists and is TRACKED | pass | `git ls-files tests/debt_baseline.json` → `tests/debt_baseline.json`; file on disk (181 B) |

### Note on the failed cleanliness claim (not FCV-caused)

- The identical `git status --porcelain` output was captured in FCV's very first command, before any test ran, and again after all seven commands were re-run — the state is byte-identical, so no FCV command dirtied the tree.
- The mutations are the implementer's uncommitted W18-sync deliverables: `tests/verification_log.md` carries the full `## W18-sync+D1+batch2/3` task block (iter 1–6), `memory/MEMORY.md` adds the fix-tracking line, and `tests/evidence_manifest.json` / `tests/test_baseline.json` are written only by `scripts/evidence_seal.py` (the wave's re-seal step), not by any of the 7 verified commands (they build fixtures under `/tmp`).
- `tests/review_package_w18b2.md` (18:03) and `tests/review_package_w18b2r2.md` (18:38) predate the FCV session (19:06+).
- Interpretation: the tree as delivered is functionally green but **not committed clean**; the claim as written is not satisfied. A commit of the 4 modified + 3 untracked entries (or a widened exemption in the claim) would flip this row to pass.

## verdict: fail

(7/7 commands green; 4/5 claims pass; the git-cleanliness claim fails on pre-existing uncommitted deliverables — see note.)
