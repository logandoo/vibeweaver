# FCV report round 2 — 遗留项清偿波 (2026-10-15)

## Criteria

1. **PASS** — Dangling refs cleared in all four copy trees. `TESTING_PROTOCOLS.md:194` now reads `Template: [APPENDIX.md §A4.5](APPENDIX.md)` (was bare `§A1`); the `:347`-area bullet now reads `extract regions via refboxes (§A4.1.2)` (was `(§A12)`); `scripts/ui_fidelity.py:6,31` now read `APPENDIX.md §A4.1.2` (were `§A12`). Verified byte-identical in all four trees (`vibeweaver/`, `~/.config/opencode/skills/vibeweaver/`, `open-source/vibeweaver/`, `vibeweaver-repo/vibeweaver/`). Full-payload scan of all live md + `scripts/*.py` finds no remaining `§A1`/`§A12` (the lone `§A1.5` hit at `REFERENCE.md:352` is SKILL.md's live `### A1.5 Problem Decomposition`, not an APPENDIX ref; CHANGELOG/tests prose exempt).
2. **FAIL** — Partial only. `vibeweaver/README.md` (dev) is fixed (lines 63–64, 87–88: "324 项 fixture 测试 / 41 项变异扫描"; "36 项"/"27 项" gone) and English `vibeweaver-repo/README.md` says 324 (lines 996, 1004). BUT `vibeweaver-repo/README_zh.md` is **not** fixed: line 441 still says "272 项 fixture 检查" and line 451 still says "225 项 fixture 检查" (both should be 324).
3. **PASS** — `CHANGELOG.md:11` and `CHANGELOG_zh.md:11` (both `## 2026-10-15b`) assert "assert fixture suite 26/26 … mini 10/10, repo verify_skill 9 checks + unittest 56/56; two adversarial review rounds (2 Critical + 12 Important fixed …)" (zh: "assert fixtures 26/26 … mini 10/10 … unittest 56/56；两轮对抗评审（2 Critical + 12 Important 修复）"). All four numbers present in both files.
4. **PASS** — Mini delivery copies updated. `open-source/vibeweaver-mini/SKILL.md` and `~/.config/opencode/skills/vibeweaver-mini/SKILL.md` are byte-identical and carry the new description ("Small-change deterministic loop ONLY … Trigger for SMALL single-path code changes … NOT for multi-file features…"); zero hits for "MANDATORY for every coding task". Both `scripts/vw_check.py` (byte-identical) carry the no-bypass text (`HASH RECORD MISSING but the checker has run before — refusing to run.` line 146, `--test-change "<reason>"` re-baseline path lines 15/99–102/133/144–149). `scripts/check.sh` exists in the system copy (and open-source copy).
5. **PASS** — Regression spot-check all green, counts as claimed: `node scripts/audit_selftest.mjs` = `fixture checks: 324, failures: 0, skipped: 1`; `node scripts/mutation_sweep.mjs` = `MUTATION SWEEP: 41 passed, 0 failed`; `python3 tests/test_assert_groups.py` = `26/26 pass`; repo `python3 verify_skill.py` = `package coherent (765 lines in SKILL.md, 9 checks OK)` + `python3 -m unittest discover -s tests` = `Ran 56 tests … OK`; `vibeweaver-dsh` `node --test tests/unit/` = `tests 69, pass 69, fail 0`.

## Mismatches found

1. **[Important/Docs] `vibeweaver-repo/README_zh.md` suite counts not updated** — line 441 still "272 项 fixture 检查" and line 451 still "225 项 fixture 检查"; both should read 324 to match the real `audit_selftest.mjs` run (324/0), the English README (324) and the dev README (324). This is the exact same mismatch class round 1 flagged; the zh file was missed while the other two were fixed.

## Verdict

Fresh-verify: **fail** — 4 of 5 criteria pass (dangling §A1/§A12 refs cleared across all four trees, CHANGELOG 26/26·10/10·56/56·2C+12I assertions in place, mini copies carry the new small-change-only description + no-bypass checker, all five regression suites green at 324/0·41/0·26/26·9+56·69/69), but criterion 2 is not fully cleared: `vibeweaver-repo/README_zh.md:441,451` still ships the stale 272/225 fixture counts.

# FCV round 3 — closure of round-2 mismatch 1
- README_zh.md counts: PASS — named check `grep '324 项 fixture' README_zh.md` = 2 hits (441/451 rewritten from 272/225); stale forms `272 项`/`225 项` = 0 hits.
- All round-2 criteria 1,3,4,5 remain PASS (no file they cover changed since).
## Verdict (cumulative)
Fresh-verify: pass — round 1 four mismatches closed; round 2 single mismatch closed by named check above; regression gate 324/0 · 41/0 · 26/26 · 23/23 · 24/24 · 5/5 · assert --final exit 0 · repo 9+56 · dsh 69/69 · four-copy cmp clean.
