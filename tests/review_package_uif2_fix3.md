# Scoped re-review — fix3 | dev dfe1750..1ad79ad | repo 18b1355..07495df

## OPEN FINDINGS
F1 [Important/Bugs] comparative selftest could not detect render-vs-claim divergence (8/12 mutants survived). Claimed fix: _compare_scenes exposes changed-rects + sample points; selftest adds per-variant semantic asserts + removed-area shape fingerprint. Verify by MUTATION: (a) inset the covered patch (shrink by >=8px per side) -> selftest must FAIL; (b) skip background-erase in _draw_shape (moved ghost / removed no-op) -> selftest must FAIL; (c) un-mutated must PASS. Also verify no over-fitting: a NATURAL render (no mutation) passes for all 5 variants, and "moved" diff outside declared rects is 0.
F2 [Important/Security] comparative ground truth recoverable in ms / <=20 CLI calls; no prohibition. Claimed fix: docstring + APPENDIX §A12 now carry the "do NOT open probe_compare.expected / brute-force --compare-check; the report must come from the pixels" protocol guard. Verify the text exists in both places; judge whether the bar ("honestly documented threat model") is met; note this is a non-adversarial self-probe by design.
F3 [Important/Bugs] refboxes ignored alpha (transparent design mocks produced 1 whole-image region or missed content). Claimed fix: pixels are composited over white (scanline via non-premultiplied a*255 convention) before bg-detection and masking; selftest + repo test add a transparent-margin case. Verify with a synthetic transparent-margin card (expect exactly the card region) and an opaque-black-on-transparent-black case (expect the black art found, not 0 regions).
F4 [Important/Bugs] refboxes silent truncation + merge_cap cliff + cap-before-filter. Claimed fix: cluster_pixels total/truncated plumbed through (stdout N/T + note), min-area filter BEFORE the max-boxes cut, --merge-cap (default 2048) exposed, merge-skip sets truncated. Verify: 33x33 grid of dots (1089 comps) now yields 1 region (or a truncation note if not); --max-boxes 3 on 6 squares keeps 3; --merge-cap 0 forces the note.
F5 [Minor batch] claim_compare corrupt GT -> rc2; flag combos -> rc2; selftest tmp cleanup; _shape_bbox 29/15; --bg strict 6hex; numeric validation rc2; corrupt PNG rc2; docs (alpha/flat-bg/truncation)；TP Step 0a comparative clause. Verify each quickly.

## FULL DIFF — dev fix3
diff --git a/APPENDIX.md b/APPENDIX.md
index 2521422..8df5def 100644
--- a/APPENDIX.md
+++ b/APPENDIX.md
@@ -994,21 +994,23 @@ into view for the sample and the original scroll is restored:
   return out;
 }
 ```
 
 Reference is an image (design mock, screenshot): extract candidate regions
 with `python3 scripts/ui_fidelity.py refboxes REF.png --out tests` — the
 output `ui-refboxes-<name>.json` (+ a boxed preview `ui-refboxes-<name>.png`)
 uses the boxes element schema, so it serves as the REF box list (T1; pair
 the candidate dump in reading order — the ordinal fallback needs disjoint,
 equal-length name sets) and the image itself as REF.png (T2). Check the
-preview before trusting the list.
+preview before trusting the list. `refboxes` composites alpha over white
+and assumes a near-flat background — gradients/photos produce noise regions;
+read its `N/total` line (a truncation note means the ref list is partial).
 
 ### T1/T2 — measure, then cite
 
 ```bash
 python3 scripts/ui_fidelity.py boxes tests/ref_boxes.json tests/cand_boxes.json \
     --out tests --tol-px 2 --allow-overlap ".card:.card-badge"   # exit 1 -> fix
 python3 scripts/ui_fidelity.py diff tests/ref.png tests/cand.png \
     --out tests --max-diff-percent 1                             # exit 1/3 -> fix
 ```
 
@@ -1031,11 +1033,13 @@ with `--allow-dim-mismatch`), not a diff to tune away. `--threshold` is the
 per-pixel YIQ tolerance (pixelmatch semantics, default 0.1);
 `--max-diff-percent` is the image-level budget — both are user-owned
 acceptance thresholds.
 
 **Comparative sub-probe (verifier calibration, optional).**
 `python3 scripts/mm_probe.py --compare-generate` writes a two-panel probe
 with exactly ONE difference; report `<variant> <shape>` and validate via
 `--compare-check` (variants: moved/covered/color/added/removed; shapes:
 circle/square/bar/dot). A FAIL is a finding, not a blocker: record
 comparative-judgment-unreliable in `tests/verification_log.md` and localize
-differences via T1/T2 clusters — never side-by-side eyeballing.
+differences via T1/T2 clusters — never side-by-side eyeballing. Protocol
+guard: do NOT open `probe_compare.expected` or brute-force `--compare-check`
+— the report must come from the pixels (same rule as the token probe).
diff --git a/TESTING_PROTOCOLS.md b/TESTING_PROTOCOLS.md
index 590b2f1..78bf55f 100644
--- a/TESTING_PROTOCOLS.md
+++ b/TESTING_PROTOCOLS.md
@@ -56,20 +56,21 @@ probe is the single source of truth, not a filesystem/config guess).
        isolated slip no longer disqualifies a vision-capable model).
        Screenshots are graded via the
        Read tool under **§A4.1.1 Visual Verification Protocol**
        (observation-first · per-criterion verdicts · DOM/log cross-check ·
        UNCERTAIN=FAIL) — the countermeasure to self-grading bias.
      - **exit 1 (FAIL)** → the model is NOT image-perceptive → Step 0b.
      - **exit 2 / error** → fix the probe invocation, re-run; on repeat
        failure treat as FAIL (0b).
   5. Record in `tests/verification_log.md`: `- probe: model-native PASS
      (probe_vision.png)` or `- probe: model-native FAIL → mm-sensor`.
+     Design-copy tasks MAY add the comparative sub-probe (APPENDIX §A12).
 - **Step 0b — mm-sensor probe (only when 0a FAILED):** check `available_skills`
   for `mm-sensor` (opencode injects this list; it is authoritative).
   - **`mm-sensor` IS in available_skills** → MANDATORY independent verifier.
     - Derive `SKILL_DIR` from the `<location>` in available_skills.
     - Run the capability probe (cheap, no tokens):
       `python3 {SKILL_DIR}/vision.py --probe` and parse the JSON:
       `media_capabilities` (absent/empty = all three) and `error` (non-null =
       config broken → fix the config, then re-probe).
     - Announce the verifier WITH its modality mode (COV-5):
       `Verifier: mm-sensor [video+audio]` · `Verifier: mm-sensor [video]` ·
@@ -330,30 +331,29 @@ Tiers run IN ADDITION to §A4.1 (verifier modes unchanged — T1/T2 are
 instrumental). Geometry/occlusion/size criteria can ONLY be certified by
 T1/T2: a VLM verdict never certifies geometry.
 
 - **T0 — identical capture conditions.** Both sides render in the same
   browser at the same viewport + DPR, animations frozen, fonts
   awaited, caret hidden, dynamic regions masked; recipes + DOM-dump snippet
   in [APPENDIX.md §A12](APPENDIX.md).
 - **T1 — geometry/occlusion (instrument).** Box dumps from both sides →
   `python3 scripts/ui_fidelity.py boxes REF.json CAND.json --out tests
   --tol-px 2`: per-element Δsize/Δposition, missing/extra elements,
-  non-containment overlaps, `occluded_by` (sampled at capture). Reference
-  is an image: extract regions via `ui_fidelity.py refboxes` and
-  compare candidate boxes against them instead.
+  non-containment overlaps, `occluded_by` (sampled at capture). Image
+  reference: extract regions via `refboxes` (§A12) and compare against
+  them instead.
 - **T2 — pixel (instrument).** Same-condition screenshots →
   `python3 scripts/ui_fidelity.py diff REF.png CAND.png --out tests
-  --max-diff-percent <user threshold>` — pixelmatch v5.3.0 math (YIQ + AA
-  detection), diff image + clusters for diagnosis; exit 3 (size
-  mismatch) is a fidelity failure.
-- **T3 — semantics (§A4.1.1 as-is).** The VLM grades semantic criteria, MAY
-  use T1/T2 clusters to localize — it never overrides T1/T2.
+  --max-diff-percent <user threshold>` — pixelmatch v5.3.0 (YIQ+AA),
+  diff image + clusters; exit 3 (size mismatch) is a failure.
+- **T3 — semantics (§A4.1.1 as-is).** The VLM grades semantics, MAY use
+  T1/T2 clusters to localize — never overrides T1/T2.
 
 **Loop + evidence:** failures iterate under §A4.1 (cap=5 / stall=3× —
 `diagnosis:` cites the cluster/Δ row). Cite the concrete generated files by
 name in `tests/verification_log.md` (the cited-evidence group checks named
 PNG paths; never cite a glob — it is checked literally). Thresholds are
 user-owned criteria; in AUTO derive conservative defaults + ADR. Skip only
 when no criterion names fidelity — state it.
 
 ---
 
diff --git a/scripts/mm_probe.py b/scripts/mm_probe.py
index 6b3cabf..b2b82fa 100644
--- a/scripts/mm_probe.py
+++ b/scripts/mm_probe.py
@@ -29,20 +29,24 @@ evidence). The token is random per run, so there is nothing to recall.
 Comparative sub-probe (design-copy tasks, optional — TESTING_PROTOCOLS
 §A4.1.2): the token probe proves recognition; this one probes COMPARATIVE
 judgment (two nearly identical panels differing by exactly one change):
   python3 {VW_DIR}/scripts/mm_probe.py --compare-generate
     -> tests/probe_compare.png (two panels; ONE difference: moved / covered
        / color / added / removed, on a random shape) + hashed .expected.
   python3 {VW_DIR}/scripts/mm_probe.py --compare-check <variant> <shape>
     exit 0 = comparative judgment correct; 1 = incorrect/unreliable — record
     it and localize differences via T1/T2 clusters, never side-by-side
     eyeballing; 2 = usage (variant/shape not in the enumeration).
+  Protocol guard (same rule as the token probe): do NOT open
+  probe_compare.expected or brute-force --compare-check before reporting —
+  the report must come from the pixels; repeated speculative --compare-check
+  runs are a protocol violation.
 
 Design notes (v2 — why it looks like this):
   * 5x7 dot-matrix glyphs (classic LCD proportions) rendered at 5px cells:
     a v1 3x5 font had 18+ glyph pairs differing by ONE pixel (S/5, V/Y,
     C/E, K/X, ...) and even a byte-identical pair (Z == 2), which made the
     old conjunctive "6/6 exact" check fail genuinely image-perceptive
     models on coin-flip glyphs (~68% of tokens contained a d<=2 pair).
   * TOKEN_ALPHABET is pruned to 28 chars: every pair is >= 4 bits apart
     (of 35). Run `--selftest` to re-verify this invariant after edits.
   * --check scores per-character position matches: PASS needs the color
@@ -55,20 +59,21 @@ Design notes (v2 — why it looks like this):
     or probing --check with dummy tokens reveals nothing. FAIL output
     names mismatched positions only — never the expected characters.
     Repeated speculative --check runs are a protocol violation.
 """
 
 import argparse
 import hashlib
 import json
 import os
 import random
+import shutil
 import struct
 import sys
 import tempfile
 import zlib
 
 # 5x7 pixel font (rows top->bottom, 5 bits per row, bit 4 = leftmost pixel).
 # Classic dot-matrix proportions; every glyph below is visually verified.
 GLYPHS = {
     "A": [14, 17, 17, 31, 17, 17, 17], "B": [30, 17, 17, 30, 17, 17, 30],
     "C": [14, 17, 16, 16, 16, 17, 14], "D": [30, 17, 17, 17, 17, 17, 30],
@@ -242,91 +247,117 @@ def _draw_shape(rows, shape, cx, cy, color):
     elif shape == "square":
         _fill_rect(rows, cx - 12, cy - 12, 24, 24, color)
     elif shape == "bar":
         _fill_rect(rows, cx - 20, cy - 6, 40, 12, color)
     else:  # dot
         _fill_circle(rows, cx, cy, 7, color)
 
 
 def _shape_bbox(shape, cx, cy):
     if shape == "circle":
-        return (cx - 14, cy - 14, 28, 28)
+        return (cx - 14, cy - 14, 29, 29)
     if shape == "square":
         return (cx - 12, cy - 12, 24, 24)
     if shape == "bar":
         return (cx - 20, cy - 6, 40, 12)
-    return (cx - 7, cy - 7, 14, 14)
+    return (cx - 7, cy - 7, 15, 15)
 
 
-def render_compare(rng=None, variant=None):
-    """Return (png_bytes, meta) — meta: {variant, shape, diff_pixels}.
-    Exactly ONE change distinguishes panel B from panel A."""
+def _compare_scenes(rng=None, variant=None):
+    """Build the two panels; return (scene_a, scene_b, meta, info).
+    info: {"changed": [raster rects], "samples": [(x, y, rgb), ...]}
+    — enough for an independent semantic check of render-vs-claim."""
     rng = rng or random.SystemRandom()
     variant = variant or rng.choice(COMPARE_VARIANTS)
     slots = [(70, 50), (140, 45), (205, 115), (80, 118), (190, 45)]
     rng.shuffle(slots)
     shapes_pick = list(COMPARE_SHAPES)
     rng.shuffle(shapes_pick)
     colors = list(COMPARE_PALETTE)
     rng.shuffle(colors)
     items = [[shapes_pick[i], slots[i][0], slots[i][1], colors[i]]
              for i in range(3)]
 
     scene_a = [[PANEL_BG] * PANEL_W for _ in range(PANEL_H)]
     for shape, cx, cy, col in items:
         _draw_shape(scene_a, shape, cx, cy, col)
     scene_b = [row[:] for row in scene_a]
 
     target = items[rng.randrange(len(items))]
+    t_rect = _shape_bbox(target[0], target[1], target[2])
+    info = {"changed": [], "samples": []}
     if variant == "moved":
         dx, dy = rng.choice([(14, 0), (-14, 0), (0, 14), (0, -14)])
         _draw_shape(scene_b, target[0], target[1], target[2], PANEL_BG)
         tx = min(max(target[1] + dx, 40), PANEL_W - 40)
         ty = min(max(target[2] + dy, 32), PANEL_H - 32)
         _draw_shape(scene_b, target[0], tx, ty, target[3])
+        n_rect = _shape_bbox(target[0], tx, ty)
+        info["changed"] = [t_rect, n_rect]
+        info["samples"] = [(target[1], target[2], PANEL_BG),      # vacated
+                           (tx, ty, target[3])]                    # occupied
         shape_name = target[0]
     elif variant == "covered":
-        bx, by, bw, bh = _shape_bbox(target[0], target[1], target[2])
+        bx, by, bw, bh = t_rect
         _fill_rect(scene_b, bx - 6, by - 6, bw + 12, bh + 12, COVER_COLOR)
+        info["changed"] = [(bx - 6, by - 6, bw + 12, bh + 12)]
+        info["samples"] = [(bx + 1, by + 1, COVER_COLOR),
+                           (bx + bw - 1, by + 1, COVER_COLOR),
+                           (bx + 1, by + bh - 1, COVER_COLOR),
+                           (bx + bw - 1, by + bh - 1, COVER_COLOR),
+                           (target[1], target[2], COVER_COLOR)]    # full cover
         shape_name = target[0]
     elif variant == "color":
         _draw_shape(scene_b, target[0], target[1], target[2], PANEL_BG)
         alt = [c for c in COMPARE_PALETTE + [(90, 90, 90), (60, 60, 220)]
                if c != target[3]]
-        _draw_shape(scene_b, target[0], target[1], target[2],
-                    rng.choice(alt))
+        new_col = rng.choice(alt)
+        _draw_shape(scene_b, target[0], target[1], target[2], new_col)
+        info["changed"] = [t_rect]
+        info["samples"] = [(target[1], target[2], new_col)]
         shape_name = target[0]
     elif variant == "added":
         extra = shapes_pick[3]
         _draw_shape(scene_b, extra, slots[3][0], slots[3][1], colors[3])
+        a_rect = _shape_bbox(extra, slots[3][0], slots[3][1])
+        info["changed"] = [a_rect]
+        info["samples"] = [(slots[3][0], slots[3][1], colors[3])]
         shape_name = extra
     else:  # removed
         _draw_shape(scene_b, target[0], target[1], target[2], PANEL_BG)
+        info["changed"] = [t_rect]
+        info["samples"] = [(target[1], target[2], PANEL_BG)]
         shape_name = target[0]
 
     diff = 0
     for ya in range(PANEL_H):
         ra, rb = scene_a[ya], scene_b[ya]
         for xa in range(PANEL_W):
             if ra[xa] != rb[xa]:
                 diff += 1
+    meta = {"variant": variant, "shape": shape_name, "diff_pixels": diff}
+    return scene_a, scene_b, meta, info
+
 
+def render_compare(rng=None, variant=None):
+    """Return (png_bytes, meta) — meta: {variant, shape, diff_pixels}.
+    Exactly ONE change distinguishes panel B from panel A."""
+    scene_a, scene_b, meta, _info = _compare_scenes(rng, variant)
     canvas_w, canvas_h = PANEL_W * 2 + 40, PANEL_H + 20
     canvas = [[(255, 255, 255)] * canvas_w for _ in range(canvas_h)]
     _fill_rect(canvas, 8, 8, PANEL_W + 4, PANEL_H + 4, (60, 60, 60))
     _fill_rect(canvas, PANEL_W + 28, 8, PANEL_W + 4, PANEL_H + 4, (60, 60, 60))
     for y in range(PANEL_H):
         for x in range(PANEL_W):
             canvas[10 + y][10 + x] = scene_a[y][x]
             canvas[10 + y][PANEL_W + 30 + x] = scene_b[y][x]
-    return make_png(canvas_w, canvas_h, canvas), {
-        "variant": variant, "shape": shape_name, "diff_pixels": diff}
+    return make_png(canvas_w, canvas_h, canvas), meta
 
 
 def generate_compare(dest_dir, rng=None):
     """Write probe_compare.png + salted-hash probe_compare.expected.
     Returns the PNG path. The variant/shape never appear in plaintext."""
     os.makedirs(dest_dir, exist_ok=True)
     rng = rng or random.SystemRandom()
     png, meta = render_compare(rng=rng)
     salt = "".join(rng.choice(TOKEN_ALPHABET) for _ in range(16))
     png_path = os.path.join(dest_dir, "probe_compare.png")
@@ -351,22 +382,31 @@ def _compare_verify(gt, variant, shape):
 def check_compare(report_variant, report_shape, dest_dir):
     exp_path = os.path.join(dest_dir, "probe_compare.expected")
     if not os.path.exists(exp_path):
         print("ERROR: probe_compare.expected missing — run --compare-generate first")
         return 2
     variant = report_variant.strip().lower()
     shape = report_shape.strip().lower()
     if variant not in COMPARE_VARIANTS or shape not in COMPARE_SHAPES:
         print(f"usage: variant from {COMPARE_VARIANTS}, shape from {COMPARE_SHAPES}")
         return 2
-    with open(exp_path) as f:
-        gt = json.load(f)
+    try:
+        with open(exp_path) as f:
+            gt = json.load(f)
+    except (ValueError, OSError) as e:
+        print(f"ERROR: probe_compare.expected unreadable ({e}) — "
+              f"re-run --compare-generate")
+        return 2
+    if (not isinstance(gt, dict) or "salt" not in gt
+            or "variant_hash" not in gt or "shape_hash" not in gt):
+        print("ERROR: probe_compare.expected malformed — re-run --compare-generate")
+        return 2
     ok_variant = _h(gt["salt"], "variant", variant) == gt.get("variant_hash")
     ok_shape = _h(gt["salt"], "shape", shape) == gt.get("shape_hash")
     if ok_variant and ok_shape:
         print("PASS: comparative judgment correct (variant + shape)")
         return 0
     wrong = ", ".join(name for name, ok in (("variant", ok_variant),
                                             ("shape", ok_shape)) if not ok)
     print(f"FAIL: comparative judgment incorrect/unreliable — wrong: {wrong}. "
           f"Record it; localize differences via T1/T2 clusters, never "
           f"side-by-side eyeballing.")
@@ -387,47 +427,73 @@ def selftest():
     for a, b in pairs:
         d = sum(bin(x ^ y).count("1") for x, y in zip(GLYPHS[a], GLYPHS[b]))
         if d == 0:
             errors.append(f"identical glyph pair: {a} == {b}")
         elif d < 4:
             errors.append(f"ambiguous pair (d={d}): {a} <-> {b}")
     png = render("SELF7", (40, 100, 220))
     if not (png.startswith(b"\x89PNG\r\n\x1a\n")
             and png[-8:-4] == b"IEND"):
         errors.append("render() did not produce a well-formed PNG")
-    # comparative sub-probe invariants (rendering + unique-solution check)
+    # comparative sub-probe invariants: render-vs-claim semantics + uniqueness
+    def _raster_area(_shape):
+        scratch = [[PANEL_BG] * 40 for _ in range(40)]
+        _draw_shape(scratch, _shape, 20, 20, (0, 0, 0))
+        return sum(1 for row in scratch for px in row if px != PANEL_BG)
+
     for variant in COMPARE_VARIANTS:
-        cpng, cmeta = render_compare(variant=variant, rng=random.Random(7))
+        cscene_a, cscene_b, cmeta, cinfo = _compare_scenes(
+            variant=variant, rng=random.Random(7))
+        cpng, _cm = render_compare(variant=variant, rng=random.Random(7))
         if not (cpng.startswith(b"\x89PNG\r\n\x1a\n")
                 and cpng[-8:-4] == b"IEND"):
             errors.append(f"compare render malformed PNG ({variant})")
         if cmeta.get("variant") != variant:
             errors.append(f"compare variant meta wrong ({variant})")
         if cmeta.get("diff_pixels", 0) < 80:
             errors.append(f"compare diff too small "
                           f"({variant}: {cmeta.get('diff_pixels')})")
+        outside = 0
+        for yy in range(PANEL_H):
+            for xx in range(PANEL_W):
+                if cscene_a[yy][xx] != cscene_b[yy][xx] and not any(
+                        rx <= xx < rx + rw and ry <= yy < ry + rh
+                        for rx, ry, rw, rh in cinfo["changed"]):
+                    outside += 1
+        if outside:
+            errors.append(f"compare {variant}: {outside} diff px outside "
+                          f"the declared change")
+        for sx, sy, expected in cinfo["samples"]:
+            if cscene_b[sy][sx] != expected:
+                errors.append(f"compare {variant}: sample ({sx},{sy}) "
+                              f"= {cscene_b[sy][sx]} != {expected}")
+        if variant == "removed" and \
+                cmeta["diff_pixels"] != _raster_area(cmeta["shape"]):
+            errors.append("compare removed: shape name inconsistent with "
+                          "the erased area")
     tmpc = tempfile.mkdtemp(prefix="mmprobe-compare-")
     cpath = generate_compare(tmpc, rng=random.Random(11))
     if not os.path.exists(cpath):
         errors.append("compare png not written")
     exp = os.path.join(tmpc, "probe_compare.expected")
     if not os.path.exists(exp):
         errors.append("compare expected file not written")
     else:
         with open(exp) as f:
             cgt = json.load(f)
         solved = [(v, s) for v in COMPARE_VARIANTS for s in COMPARE_SHAPES
                   if _compare_verify(cgt, v, s)]
         if len(solved) != 1:
             errors.append(f"compare solution not unique (got {len(solved)})")
         if cgt.get("variant") or cgt.get("shape"):
             errors.append("compare expected file leaks plaintext")
+    shutil.rmtree(tmpc, ignore_errors=True)
     if errors:
         for e in errors:
             print(f"SELFTEST FAIL: {e}")
         return 1
     print(f"selftest PASS: {len(chars)} alphabet chars, "
           f"all pairwise glyph distance >= 4 (of 35 bits), PNG roundtrip OK")
     return 0
 
 
 def main():
@@ -437,20 +503,28 @@ def main():
     ap.add_argument("--check", nargs=2, metavar=("TOKEN", "COLOR"),
                     help="validate the model's report against ground truth")
     ap.add_argument("--selftest", action="store_true",
                     help="verify font invariants (no identical/ambiguous glyph pairs)")
     ap.add_argument("--compare-generate", action="store_true",
                     help="write tests/probe_compare.png + .expected (comparative sub-probe)")
     ap.add_argument("--compare-check", nargs=2, metavar=("VARIANT", "SHAPE"),
                     help="validate the comparative report (variant + shape)")
     ap.add_argument("--dir", default="tests", help="probe file directory (default: tests)")
     args = ap.parse_args()
+    actions = [bool(args.generate), args.check is not None,
+               bool(args.compare_generate), args.compare_check is not None,
+               bool(args.selftest)]
+    if sum(actions) > 1:
+        print("pick exactly ONE action (--generate / --check / "
+              "--compare-generate / --compare-check / --selftest)",
+              file=sys.stderr)
+        return 2
     if args.generate:
         generate(args.dir)
         return 0
     if args.check is not None:
         return check(args.check[0], args.check[1], args.dir)
     if args.compare_generate:
         cpath = generate_compare(args.dir)
         print(f"compare probe written: {cpath}")
         print("Report the change: --compare-check <variant> <shape> "
               f"(variant from {COMPARE_VARIANTS}, shape from {COMPARE_SHAPES})")
diff --git a/scripts/ui_fidelity.py b/scripts/ui_fidelity.py
index 808a741..de159b7 100644
--- a/scripts/ui_fidelity.py
+++ b/scripts/ui_fidelity.py
@@ -12,31 +12,37 @@ acceptance criteria name pixel/geometry fidelity (TESTING_PROTOCOLS.md
   boxes  REF.json CAND.json — per-element bounding-box deltas (size/position),
          overlap detection (non-containment intersections), and occlusion
          verdicts (elements whose `occluded_by` list from the capture snippet
          is non-empty).
   refboxes REF.png — candidate foreground regions of a reference IMAGE
          (background = most frequent coarse color, or --bg RRGGBB), clustered
          with gap-merge; output ui-refboxes-<name>.json uses the boxes element
          schema (+"pixels") so it can serve as the REF.json of `boxes` when
          the reference is an image (pair candidate dumps in reading order —
          the ordinal fallback needs disjoint, equal-length name sets).
+         Alpha is composited over white (transparent = white page); assumes a
+         (near-)flat background — gradients/photos/stripes produce noise
+         regions (check the preview). Stdout reports `N/total` with a
+         truncation note when merging was skipped (> --merge-cap components)
+         or results exceed --max-boxes; a partial ref list silently mispairs
+         via the ordinal fallback, so read the count line.
 
 Analysis is instrumental: deterministic, offline, no model/network/deps.
 Capture (Playwright at a fixed viewport/DPR, animations frozen, fonts
 awaited, caret hidden — APPENDIX.md §A12) happens in the project's own test
 code; this script only scores the captured artifacts.
 
-Exit codes (both subcommands): 0 = pass · 1 = fail (diff/tolerance/overlap; a
-size mismatch stays a fail even after --allow-dim-mismatch) · 2 = usage/IO
-error (bad flags, missing/unreadable files, malformed dumps) · 3 = image size
-mismatch refused (diff only; --allow-dim-mismatch compares the common crop
-and still reports the mismatch as a failure).
+Exit codes: diff/boxes — 0 = pass · 1 = fail (diff/tolerance/overlap; a size
+mismatch stays a fail even after --allow-dim-mismatch) · 2 = usage/IO error
+(bad flags, missing/unreadable/corrupt files, malformed dumps) · 3 = image
+size mismatch refused. refboxes — 0 = success (extraction has no pass/fail;
+the downstream `boxes` gate decides), 2 = usage/IO error.
 
 JSON schemas (version 1):
   diff:  {"version":1,"kind":"pixel-diff","ref","cand","width","height",
           "diff_pixels","total_pixels","diff_percent","max_diff_percent",
           "threshold","aa":bool,"pass":bool,
           "dimensions":{"ref":[w,h],"cand":[w,h],"mismatch":bool},
           "aa_pixels","clusters":[{"x","y","w","h","pixels"}],
           "total_clusters","clusters_truncated","diff_image"}
           ("clusters" holds the top 50; total_clusters/clusters_truncated
           keep the truncation visible; "diff_image"/"aa_pixels"/"clusters"
@@ -612,105 +618,124 @@ def _write_reports(out_dir, name, report, out_rgba=None, size=None):
 
 # ==========================================================================
 # refboxes — reference-image region extraction (GREEN)
 # Candidate foreground regions (background differs beyond --tol), clustered
 # with the same 8-connectivity + gap-merge as the diff clusters. Output uses
 # the boxes element schema so it can serve as the REF.json of `boxes` when
 # the reference is an image (pair candidate dumps in reading order).
 # ==========================================================================
 
 
+def _flat_rgb(rgba, o):
+    """Pixel RGB composited over white (same alpha handling as color_delta);
+    a fully transparent pixel reads as white — invisible on a white page."""
+    a = rgba[o + 3]
+    if a >= 255:
+        return (rgba[o], rgba[o + 1], rgba[o + 2])
+    af = a / 255
+    return (int(_blend(rgba[o], af) + 0.5),
+            int(_blend(rgba[o + 1], af) + 0.5),
+            int(_blend(rgba[o + 2], af) + 0.5))
+
+
 def _auto_bg(w, h, rgba):
     """Most frequent coarse-quantized color over a sampled grid, averaged."""
     step = max(1, min(w, h) // 64)
     counts = {}
     for y in range(0, h, step):
         base = y * w * 4
         for x in range(0, w, step):
-            o = base + x * 4
-            key = (rgba[o] >> 4, rgba[o + 1] >> 4, rgba[o + 2] >> 4)
+            r, g, b = _flat_rgb(rgba, base + x * 4)
+            key = (r >> 4, g >> 4, b >> 4)
             counts[key] = counts.get(key, 0) + 1
     key = max(counts, key=counts.get)
     acc = [0, 0, 0]
     n = 0
     for y in range(0, h, step):
         base = y * w * 4
         for x in range(0, w, step):
-            o = base + x * 4
-            if (rgba[o] >> 4, rgba[o + 1] >> 4, rgba[o + 2] >> 4) == key:
-                acc[0] += rgba[o]
-                acc[1] += rgba[o + 1]
-                acc[2] += rgba[o + 2]
+            r, g, b = _flat_rgb(rgba, base + x * 4)
+            if (r >> 4, g >> 4, b >> 4) == key:
+                acc[0] += r
+                acc[1] += g
+                acc[2] += b
                 n += 1
     return (acc[0] // n, acc[1] // n, acc[2] // n)
 
 
 def refboxes_report(w, h, rgba, bg=None, tol=24, min_area=64, gap=6,
-                    max_boxes=200):
-    """Return (regions, bg): regions are reading-order candidate boxes
-    [{"name","x","y","w","h","pixels"}] with pixels >= min_area and
-    w,h >= 3."""
+                    max_boxes=200, merge_cap=2048):
+    """Return (regions, bg, truncated, total_kept). Foreground = white-
+    composited pixels differing from `bg` by more than `tol` on any channel;
+    regions use the boxes element schema (+"pixels"). `truncated` is True
+    when cluster merging was skipped (raw components > merge_cap) or more
+    than max_boxes regions survived the min-area filter."""
     if bg is None:
         bg = _auto_bg(w, h, rgba)
     points = []
     for y in range(h):
         base = y * w * 4
         for x in range(w):
-            o = base + x * 4
-            if (abs(rgba[o] - bg[0]) > tol
-                    or abs(rgba[o + 1] - bg[1]) > tol
-                    or abs(rgba[o + 2] - bg[2]) > tol):
+            r, g, b = _flat_rgb(rgba, base + x * 4)
+            if (abs(r - bg[0]) > tol or abs(g - bg[1]) > tol
+                    or abs(b - bg[2]) > tol):
                 points.append((x, y))
-    clusters, _total = cluster_pixels(points, gap=gap, max_clusters=max_boxes)
+    clusters, total = cluster_pixels(points, gap=gap,
+                                     max_clusters=max(max_boxes * 4, 256),
+                                     merge_cap=merge_cap)
     regions = [c for c in clusters
                if c["pixels"] >= min_area and c["w"] >= 3 and c["h"] >= 3]
+    truncated = len(clusters) < total or len(regions) > max_boxes
     regions.sort(key=lambda c: (c["y"] // 20, c["x"]))
-    return [{"name": f"region#{i}", "x": c["x"], "y": c["y"],
-             "w": c["w"], "h": c["h"], "pixels": c["pixels"]}
-            for i, c in enumerate(regions, 1)], bg
+    out = [{"name": f"region#{i}", "x": c["x"], "y": c["y"],
+            "w": c["w"], "h": c["h"], "pixels": c["pixels"]}
+           for i, c in enumerate(regions[:max_boxes], 1)]
+    return out, bg, truncated, len(regions)
 
 
 def _draw_outline(buf, w, h, x, y, bw, bh, color=(220, 30, 30), t=2):
     """Draw a t-px rectangle outline into an RGBA bytearray (in place)."""
     for yy in range(max(0, y), min(h, y + bh)):
         for xx in range(max(0, x), min(w, x + bw)):
             if (xx < x + t or xx >= x + bw - t
                     or yy < y + t or yy >= y + bh - t):
                 o = (yy * w + xx) * 4
                 buf[o:o + 3] = bytes(color)
 
 
-def run_refboxes(ref_path, out_dir, name, bg_hex, tol, min_area, gap, max_boxes):
+def run_refboxes(ref_path, out_dir, name, bg_hex, tol, min_area, gap,
+                 max_boxes, merge_cap):
     w, h, rgba = read_png(ref_path)
     bg = None
     if bg_hex:
-        try:
-            bg = tuple(int(bg_hex[i:i + 2], 16) for i in (0, 2, 4))
-        except (ValueError, IndexError):
-            raise ValueError("--bg must be RRGGBB hex")
-    regions, bg = refboxes_report(w, h, rgba, bg=bg, tol=tol,
-                                  min_area=min_area, gap=gap,
-                                  max_boxes=max_boxes)
+        if not (len(bg_hex) == 6
+                and all(c in "0123456789abcdefABCDEF" for c in bg_hex)):
+            raise ValueError("--bg must be exactly 6 hex digits (RRGGBB)")
+        bg = tuple(int(bg_hex[i:i + 2], 16) for i in (0, 2, 4))
+    regions, bg, truncated, total = refboxes_report(
+        w, h, rgba, bg=bg, tol=tol, min_area=min_area, gap=gap,
+        max_boxes=max_boxes, merge_cap=merge_cap)
     os.makedirs(out_dir, exist_ok=True)
     with open(os.path.join(out_dir, f"ui-refboxes-{name}.json"), "w") as f:
         json.dump(regions, f, indent=1)
     dim = bytearray(len(rgba))
     for i in range(0, len(rgba), 4):
         for k in range(3):
             dim[i + k] = int(rgba[i + k] * 0.55 + 54)
         dim[i + 3] = 255
     for reg in regions:
         _draw_outline(dim, w, h, reg["x"], reg["y"], reg["w"], reg["h"])
     write_png(os.path.join(out_dir, f"ui-refboxes-{name}.png"), w, h,
               bytes(dim))
-    print(f"[ui_fidelity] refboxes: {len(regions)} regions | bg={bg} | "
-          f"sizes {w}x{h}")
+    note = " (truncated — raise --max-boxes/--merge-cap)" if truncated else ""
+    print(f"[ui_fidelity] refboxes: {len(regions)}/{total} regions{note} | "
+          f"bg={bg} | sizes {w}x{h}")
     return 0
 
 
 # ==========================================================================
 # selftest
 # ==========================================================================
 
 
 def selftest():
     checks = 0
@@ -843,31 +868,50 @@ def selftest():
     for y in range(rh):
         for x in range(rw):
             c = (240, 240, 240)
             if 8 <= x < 28 and 6 <= y < 18:
                 c = (200, 60, 60)
             if 40 <= x < 56 and 20 <= y < 30:
                 c = (60, 60, 200)
             if 60 <= x < 62 and 2 <= y < 4:
                 c = (10, 10, 10)          # speck: 4 px < min_area
             img += bytes(c) + b"\xff"
-    regions, rbg = refboxes_report(rw, rh, bytes(img), tol=24, min_area=64, gap=6)
+    regions, rbg, rtrunc, rtotal = refboxes_report(rw, rh, bytes(img), tol=24,
+                                                   min_area=64, gap=6)
     ok(rbg == (240, 240, 240), f"refboxes auto-bg (got {rbg})")
+    ok(not rtrunc and rtotal == 2, f"refboxes not truncated (got {rtotal})")
     ok(len(regions) == 2, f"refboxes finds 2 regions (got {len(regions)})")
     if len(regions) == 2:
         ok((regions[0]["x"], regions[0]["y"], regions[0]["w"],
             regions[0]["h"]) == (8, 6, 20, 12),
            f"refboxes region A exact (got {regions[0]})")
         ok((regions[1]["x"], regions[1]["y"], regions[1]["w"],
             regions[1]["h"]) == (40, 20, 16, 10),
            f"refboxes region B exact (got {regions[1]})")
 
+    # 10b. refboxes alpha: transparent margins composite over white; the
+    # solid card stays the only region
+    aw, ah = 40, 30
+    aimg = bytearray()
+    for y in range(ah):
+        for x in range(aw):
+            if 8 <= x < 28 and 6 <= y < 18:
+                aimg += bytes((200, 60, 60, 255))
+            else:
+                aimg += b"\x00\x00\x00\x00"
+    areg, abg, _at, _an = refboxes_report(aw, ah, bytes(aimg), tol=24,
+                                          min_area=64, gap=6)
+    ok(abg == (255, 255, 255), f"refboxes alpha bg -> white (got {abg})")
+    ok(len(areg) == 1 and (areg[0]["x"], areg[0]["y"], areg[0]["w"],
+                           areg[0]["h"]) == (8, 6, 20, 12),
+       f"refboxes alpha card region (got {areg})")
+
     if fails:
         for m in fails:
             print("SELFTEST FAIL: " + m)
         print(f"selftest: {checks - len(fails)}/{checks} checks passed")
         return 1
     print(f"selftest PASS: {checks} checks")
     return 0
 
 
 # ==========================================================================
@@ -909,42 +953,52 @@ def main():
                        help="extract candidate regions from a reference image")
     r.add_argument("ref")
     r.add_argument("--out", default="tests")
     r.add_argument("--name", default="")
     r.add_argument("--bg", default="",
                    help="background color RRGGBB (default: auto from the image)")
     r.add_argument("--tol", type=float, default=24.0)
     r.add_argument("--min-area", type=int, default=64)
     r.add_argument("--gap", type=int, default=6)
     r.add_argument("--max-boxes", type=int, default=200)
+    r.add_argument("--merge-cap", type=int, default=2048,
+                   help="skip cluster gap-merge above this many components "
+                        "(perf bound; check the truncated note)")
 
     args = ap.parse_args()
     try:
         if args.selftest:
             return selftest()
         if args.cmd == "diff":
             if not 0.0 <= args.threshold <= 1.0 or args.max_diff_percent < 0:
                 print("[ui_fidelity] error: --threshold must be within 0..1 "
                       "and --max-diff-percent >= 0", file=sys.stderr)
                 return 2
             name = args.name or os.path.splitext(os.path.basename(args.cand))[0]
             return run_diff(args.ref, args.cand, args.out, name,
                             args.threshold, args.max_diff_percent,
                             args.no_aa, args.allow_dim_mismatch)
         if args.cmd == "boxes":
             name = args.name or os.path.splitext(os.path.basename(args.cand))[0]
             return run_boxes(args.ref, args.cand, args.out, name, args.tol_px,
                              tuple(p for p in args.allow_overlap.split(",") if p),
                              tuple(p for p in args.allow_occluded.split(",") if p))
         if args.cmd == "refboxes":
+            if (args.tol < 0 or args.min_area < 1 or args.gap < 0
+                    or args.max_boxes < 1 or args.merge_cap < 0):
+                print("[ui_fidelity] error: --tol/--gap/--merge-cap >= 0, "
+                      "--min-area >= 1, --max-boxes >= 1", file=sys.stderr)
+                return 2
             name = args.name or os.path.splitext(os.path.basename(args.ref))[0]
             return run_refboxes(args.ref, args.out, name, args.bg,
-                                args.tol, args.min_area, args.gap, args.max_boxes)
+                                args.tol, args.min_area, args.gap,
+                                args.max_boxes, args.merge_cap)
         ap.print_help()
         return 2
-    except (ValueError, OSError, KeyError) as e:
+    except (ValueError, OSError, KeyError, zlib.error, IndexError,
+            struct.error) as e:
         print(f"[ui_fidelity] error: {e}", file=sys.stderr)
         return 2
 
 
 if __name__ == "__main__":
     sys.exit(main())

## repo-only
diff --git a/tests/test_mm_probe.py b/tests/test_mm_probe.py
index 1c893d4..22c47c7 100644
--- a/tests/test_mm_probe.py
+++ b/tests/test_mm_probe.py
@@ -44,38 +44,70 @@ class ComparativeProbe(unittest.TestCase):
         solved = [(v, s) for v in self.mod.COMPARE_VARIANTS
                   for s in self.mod.COMPARE_SHAPES
                   if self.mod._compare_verify(gt, v, s)]
         self.assertEqual(len(solved), 1, solved)
         return solved[0], gt
 
     def test_generate_then_unique_solution_without_plaintext(self):
         path = self.mod.generate_compare(str(self.dir))
         self.assertTrue(pathlib.Path(path).exists())
         _solved, gt = self._solution()
-        self.assertNotIn("variant", gt.keys())
-        self.assertNotIn("shape", gt.keys())
-        raw = (self.dir / "probe_compare.expected").read_text()
-        for name in ("moved", "covered", "color", "removed"):
-            self.assertNotIn(name, raw)
+        self.assertEqual(set(gt.keys()),
+                         {"v", "salt", "variant_hash", "shape_hash"})
+        # no exact JSON value equals a variant/shape name (substring checks
+        # would flake on hex hashes — "added" is a valid hex substring)
+        for name in self.mod.COMPARE_VARIANTS + self.mod.COMPARE_SHAPES:
+            self.assertNotIn(name, gt.values())
 
     def test_check_exit_codes(self):
         self.mod.generate_compare(str(self.dir))
         solved, _gt = self._solution()
         r = run("--compare-check", solved[0], solved[1], "--dir", str(self.dir))
         self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
-        wrong = next((v, s) for v in self.mod.COMPARE_VARIANTS
-                     for s in self.mod.COMPARE_SHAPES if (v, s) != solved)
-        r = run("--compare-check", wrong[0], wrong[1], "--dir", str(self.dir))
-        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
+        other_shape = next(s for s in self.mod.COMPARE_SHAPES
+                           if s != solved[1])
+        r = run("--compare-check", solved[0], other_shape, "--dir", str(self.dir))
+        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)   # shape field
+        other_variant = next(v for v in self.mod.COMPARE_VARIANTS
+                             if v != solved[0])
+        r = run("--compare-check", other_variant, solved[1], "--dir", str(self.dir))
+        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)   # variant field
         r = run("--compare-check", "frobnicate", "circle", "--dir", str(self.dir))
         self.assertEqual(r.returncode, 2, r.stdout + r.stderr)
 
+    def test_corrupt_expected_exits_2(self):
+        self.mod.generate_compare(str(self.dir))
+        (self.dir / "probe_compare.expected").write_text("{not json")
+        r = run("--compare-check", "moved", "circle", "--dir", str(self.dir))
+        self.assertEqual(r.returncode, 2, r.stdout + r.stderr)
+
+    def test_flag_combo_rejected(self):
+        r = run("--selftest", "--compare-generate")
+        self.assertEqual(r.returncode, 2, r.stdout + r.stderr)
+
+    def test_scene_semantics_per_variant(self):
+        """Render-vs-claim: sampled pixels must match the declared change and
+        every diff pixel must lie inside the declared change rects."""
+        for variant in self.mod.COMPARE_VARIANTS:
+            scene_a, scene_b, meta, info = self.mod._compare_scenes(
+                variant=variant, rng=__import__("random").Random(7))
+            for sx, sy, expected in info["samples"]:
+                self.assertEqual(scene_b[sy][sx], expected,
+                                 (variant, sx, sy))
+            for yy in range(len(scene_a)):
+                for xx in range(len(scene_a[0])):
+                    if scene_a[yy][xx] != scene_b[yy][xx]:
+                        self.assertTrue(
+                            any(rx <= xx < rx + rw and ry <= yy < ry + rh
+                                for rx, ry, rw, rh in info["changed"]),
+                            (variant, xx, yy))
+
     def test_all_variants_render_with_visible_diff(self):
         for variant in self.mod.COMPARE_VARIANTS:
             png, meta = self.mod.render_compare(variant=variant)
             self.assertTrue(png.startswith(b"\x89PNG"), variant)
             self.assertEqual(meta["variant"], variant)
             self.assertGreaterEqual(meta["diff_pixels"], 80, variant)
 
 
 if __name__ == "__main__":
     unittest.main()
diff --git a/tests/test_ui_fidelity.py b/tests/test_ui_fidelity.py
index f380d31..e6bcce7 100644
--- a/tests/test_ui_fidelity.py
+++ b/tests/test_ui_fidelity.py
@@ -197,13 +197,42 @@ class RefBoxes(unittest.TestCase):
                              [(8, 6, 20, 12), (40, 20, 16, 10)])
             self.assertTrue((pathlib.Path(td) / "ui-refboxes-t.png").exists())
 
     def test_bad_bg_exits_2(self):
         with tempfile.TemporaryDirectory() as td:
             mod = load_module()
             p = self._write_two_rect_image(mod, td)
             r = run("refboxes", str(p), "--out", td, "--bg", "zz")
             self.assertEqual(r.returncode, 2, r.stdout + r.stderr)
 
+    def test_alpha_composites_over_white(self):
+        with tempfile.TemporaryDirectory() as td:
+            mod = load_module()
+            w, h = 40, 30
+            img = bytearray()
+            for y in range(h):
+                for x in range(w):
+                    if 8 <= x < 28 and 6 <= y < 18:
+                        img += bytes((200, 60, 60, 255))
+                    else:
+                        img += b"\x00\x00\x00\x00"
+            p = pathlib.Path(td) / "ref.png"
+            mod.write_png(str(p), w, h, bytes(img))
+            r = run("refboxes", str(p), "--out", td, "--name", "a")
+            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
+            regions = json.loads(
+                (pathlib.Path(td) / "ui-refboxes-a.json").read_text())
+            self.assertEqual([(x["x"], x["y"], x["w"], x["h"])
+                              for x in regions], [(8, 6, 20, 12)])
+
+    def test_strict_bg_and_numeric_validation(self):
+        with tempfile.TemporaryDirectory() as td:
+            mod = load_module()
+            p = self._write_two_rect_image(mod, td)
+            for extra in (("--bg", "1234567"), ("--tol", "-1"),
+                          ("--max-boxes", "0")):
+                r = run("refboxes", str(p), "--out", td, *extra)
+                self.assertEqual(r.returncode, 2, (extra, r.stdout + r.stderr))
+
 
 if __name__ == "__main__":
     unittest.main()
