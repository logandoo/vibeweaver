# FCV Brief — 遗留清账波（③ comparative 探针 + ④ refboxes）

You are a fresh-context verification agent. Re-run every command below yourself; report observed output only. Do NOT edit repo files (write only under /tmp).

**Acceptance criteria (tests/acceptance.md):**
1. mm_probe comparative sub-probe: generate/check roundtrip, unique solution, exit codes 0/1/2; selftest invariants green.
2. ui_fidelity refboxes: candidate regions correct on synthetic + alpha + real images; selftest green; exit codes per contract.
3. Wiring/guards: repo verify exit 0; repo unittest all green; dev audit fixtures 225/0/1 + sweep 41/41; TESTING_PROTOCOLS still < 45,000 B.
4. Four copies byte-identical for the changed payload files; dev `assert_artifacts.py --final --existing` exit 0.
5. Docs: dev CHANGELOG + repo bilingual CHANGELOG/README entries present.

**Commands (run from `/Users/logan/Documents/DEV/SKILLS/vibeweaver`):**
```bash
python3 scripts/mm_probe.py --selftest; echo "mmp_selftest=$?"
python3 scripts/ui_fidelity.py --selftest; echo "ui_selftest=$?"
rm -rf /tmp/fcv-uif2 && mkdir -p /tmp/fcv-uif2
python3 scripts/mm_probe.py --compare-generate --dir /tmp/fcv-uif2
python3 - <<'PY'
import importlib.util, json
spec = importlib.util.spec_from_file_location('mmp', 'scripts/mm_probe.py')
mmp = importlib.util.module_from_spec(spec); spec.loader.exec_module(mmp)
gt = json.load(open('/tmp/fcv-uif2/probe_compare.expected'))
solved = [(v, s) for v in mmp.COMPARE_VARIANTS for s in mmp.COMPARE_SHAPES
          if mmp._compare_verify(gt, v, s)]
print('solved:', solved)
PY
# then substitute the solved pair into the next two lines:
python3 scripts/mm_probe.py --compare-check <variant> <shape> --dir /tmp/fcv-uif2; echo "check_correct=$?"
python3 scripts/mm_probe.py --compare-check frobnicate circle --dir /tmp/fcv-uif2; echo "check_unknown=$?"
python3 - <<'PY'
# moved-vacated sample sweep: expect 0 bad
import importlib.util, random
spec = importlib.util.spec_from_file_location('mmp', 'scripts/mm_probe.py')
mmp = importlib.util.module_from_spec(spec); spec.loader.exec_module(mmp)
bad = 0
for seed in range(200):
    sa, sb, meta, info = mmp._compare_scenes(variant='moved', rng=random.Random(seed))
    for sx, sy, expected in info['samples']:
        if sb[sy][sx] != expected:
            bad += 1
for variant in mmp.COMPARE_VARIANTS:
    for seed in range(30):
        sa, sb, meta, info = mmp._compare_scenes(variant=variant, rng=random.Random(seed))
        for sx, sy, expected in info['samples']:
            if sb[sy][sx] != expected:
                bad += 1
print('moved/variant sweep bad:', bad)
PY
python3 - <<'PY'
# refboxes truncation matrix: expect (1, False), (0, True), (3,6,True), (6,6,True)
import importlib.util
spec = importlib.util.spec_from_file_location('uif', 'scripts/ui_fidelity.py')
uif = importlib.util.module_from_spec(spec); spec.loader.exec_module(uif)
w = h = 300
img = bytearray()
for y in range(h):
    for x in range(w):
        on = (x % 9) < 4 and (y % 9) < 4
        img += bytes((30,30,30) if on else (245,245,245)) + b"\xff"
r, _b, tr, n = uif.refboxes_report(w, h, bytes(img))
print('grid default:', len(r), tr)
r, _b, tr, n = uif.refboxes_report(w, h, bytes(img), merge_cap=0)
print('grid merge_cap0:', len(r), tr)
sw = sh = 140
sq = [(10,10),(50,10),(90,10),(10,60),(50,60),(90,60)]
img2 = bytearray()
for y in range(sh):
    for x in range(sw):
        c = (245,245,245)
        for (sx, sy) in sq:
            if sx <= x < sx+12 and sy <= y < sy+12:
                c = (200,60,60)
        img2 += bytes(c) + b"\xff"
r, _b, tr, n = uif.refboxes_report(sw, sh, bytes(img2), max_boxes=3)
print('6sq max3:', len(r), n, tr)
r, _b, tr, n = uif.refboxes_report(sw, sh, bytes(img2), merge_cap=0)
print('6sq mergecap0:', len(r), n, tr)
PY
python3 scripts/ui_fidelity.py diff tests/probe_vision.png tests/probe_vision.png --out /tmp/fcv-uif2 --name same; echo "same=$?"
python3 scripts/ui_fidelity.py diff tests/probe_vision.png tests/uif-e2e/cropped.png --out /tmp/fcv-uif2 --name dim; echo "dim=$?"
python3 scripts/ui_fidelity.py refboxes tests/probe_vision.png --out /tmp/fcv-uif2 --name probe; echo "refboxes=$?"
python3 tests/assert_artifacts.py --final --existing | tail -1; echo "assert=$?"
node scripts/audit_selftest.mjs | tail -1
node scripts/mutation_sweep.mjs | tail -1
wc -c SKILL.md TESTING_PROTOCOLS.md
for f in scripts/mm_probe.py scripts/ui_fidelity.py TESTING_PROTOCOLS.md APPENDIX.md SKILL.md; do
  for d in ~/.config/opencode/skills/vibeweaver /Users/logan/Documents/DEV/SKILLS/open-source/vibeweaver /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/vibeweaver; do
    diff -q "$f" "$d/$f" > /dev/null || echo "DIFF: $d/$f"
  done
done; echo "copies_checked"
cd /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo && python3 verify_skill.py | tail -1; echo "verify=$?"
python3 -m unittest discover -s tests 2>&1 | tail -3
grep -c "2026-10-14b" /Users/logan/Documents/DEV/SKILLS/vibeweaver/CHANGELOG.md /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/CHANGELOG.md /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/CHANGELOG_zh.md
```

**Output contract:** `criterion #N: PASS|FAIL — observed: <exit codes / key lines>` for N=1..5, then `mismatches: <none|list>`. Baselines: mmp selftest "PASS", ui selftest "26 checks", audit "225, failures: 0, skipped: 1", sweep "41 passed", unittest "Ran 49 tests … OK", verify "package coherent". Return as your final message.