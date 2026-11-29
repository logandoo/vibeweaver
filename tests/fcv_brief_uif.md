# FCV Brief — 拷贝保真测量层（uifidelity wave）

**Purpose:** independently re-run the verification commands below on the CURRENT tree and answer, per acceptance criterion, pass/fail with the OBSERVED output. Do NOT edit any file; work read-only. Do not trust any claim in this brief — re-run and report what you see.

**Acceptance criteria (from tests/acceptance.md):**
1. `scripts/ui_fidelity.py` (stdlib-only): `--selftest` passes; `diff` produces diff image + JSON; `boxes` detects delta/missing/extra/overlap/occlusion; exit-code semantics 0/1/2/3 hold.
2. Protocol wiring: TESTING_PROTOCOLS.md §A4.1.2 present; `wc -c SKILL.md` < 49000; APPENDIX.md §A10 + §A12 present.
3. Guards/tests: install.sh/.bat install ui_fidelity.py; repo verify_skill.py exit 0; repo unittest (incl. test_ui_fidelity.py) all green; dev audit fixture suite + mutation sweep have no regression (baseline: 225/0/1 and 41/41).
4. Four copies byte-identical for every changed payload file; `python3 tests/assert_artifacts.py --final --existing` exit 0 in the dev tree.
5. Docs: dev CHANGELOG entry + repo bilingual README/CHANGELOG updates present (existence check only).

**Commands (run from `/Users/logan/Documents/DEV/SKILLS/vibeweaver` unless noted):**
```bash
wc -c SKILL.md TESTING_PROTOCOLS.md
grep -n "A4.1.2 Design-Copy" TESTING_PROTOCOLS.md; grep -n "§A10\|§A12" APPENDIX.md | head
python3 scripts/ui_fidelity.py --selftest; echo "selftest_exit=$?"
python3 scripts/ui_fidelity.py diff tests/probe_vision.png tests/probe_vision.png --out /tmp/fcv-uif --name fcv-same; echo "same_exit=$?"
python3 scripts/ui_fidelity.py diff tests/probe_vision.png tests/uif-e2e/cropped.png --out /tmp/fcv-uif --name fcv-dim; echo "dim_exit=$?"
python3 scripts/ui_fidelity.py boxes tests/uif-e2e/boxes-ref.json tests/uif-e2e/boxes-cand.json --out /tmp/fcv-uif --name fcv-boxes; echo "boxes_exit=$?"
python3 scripts/ui_fidelity.py diff /nonexistent/x.png tests/probe_vision.png --out /tmp/fcv-uif; echo "missing_exit=$?"
python3 tests/assert_artifacts.py --final --existing; echo "assert_exit=$?"
node scripts/audit_selftest.mjs | tail -1
node scripts/mutation_sweep.mjs | tail -1
grep -c "ui_fidelity" install.sh install.bat
for f in SKILL.md TESTING_PROTOCOLS.md APPENDIX.md install.sh install.bat scripts/ui_fidelity.py; do
  diff -q "$f" ~/.config/opencode/skills/vibeweaver/"$f" || echo "DIFF: system $f"
  diff -q "$f" /Users/logan/Documents/DEV/SKILLS/open-source/vibeweaver/"$f" || echo "DIFF: oss $f"
  diff -q "$f" /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/vibeweaver/"$f" || echo "DIFF: repo $f"
done; echo "copies_checked"
cd /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo && python3 verify_skill.py; echo "verify_exit=$?"
python3 -m unittest discover -s tests 2>&1 | tail -3
grep -c "2026-10-14" /Users/logan/Documents/DEV/SKILLS/vibeweaver/CHANGELOG.md /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/CHANGELOG.md /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/CHANGELOG_zh.md; grep -c "ui_fidelity" /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/README.md /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/README_zh.md
```

**Output contract:** for each acceptance criterion 1-5: `criterion #N: PASS|FAIL — observed: <key output/exit codes>`. Then `mismatches: <none|list>`. Return as your final message.
