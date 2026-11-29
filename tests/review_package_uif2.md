# Review package — 遗留清账波 | dev d0b4111..HEAD | repo e6b36cb..HEAD

## dev log + stat
dfe1750 wave(residuals-uif): comparative sub-probe + refboxes, §A4.1.2 wiring, unittest 38→44
 APPENDIX.md            |  17 +++-
 CHANGELOG.md           |  20 +++++
 TESTING_PROTOCOLS.md   |  16 ++--
 scripts/mm_probe.py    | 219 +++++++++++++++++++++++++++++++++++++++++++++++++
 scripts/ui_fidelity.py | 143 ++++++++++++++++++++++++++++++++
 5 files changed, 405 insertions(+), 10 deletions(-)

## FULL DIFF — dev substantive
diff --git a/APPENDIX.md b/APPENDIX.md
index 7723f8a..2521422 100644
--- a/APPENDIX.md
+++ b/APPENDIX.md
@@ -988,22 +988,27 @@ into view for the sample and the original scroll is restored:
       out.push({ name, x: +(r.x + sx).toFixed(2), y: +(r.y + sy).toFixed(2),
                  w: +r.width.toFixed(2), h: +r.height.toFixed(2),
                  occluded_by: [...occ] });
     });
   }
   scrollTo(oldX, oldY);
   return out;
 }
 ```
 
-Reference is an image (design mock, screenshot): skip the REF dump; use the
-reference crop's regions as the ref box list (T1) and the image as REF.png (T2).
+Reference is an image (design mock, screenshot): extract candidate regions
+with `python3 scripts/ui_fidelity.py refboxes REF.png --out tests` — the
+output `ui-refboxes-<name>.json` (+ a boxed preview `ui-refboxes-<name>.png`)
+uses the boxes element schema, so it serves as the REF box list (T1; pair
+the candidate dump in reading order — the ordinal fallback needs disjoint,
+equal-length name sets) and the image itself as REF.png (T2). Check the
+preview before trusting the list.
 
 ### T1/T2 — measure, then cite
 
 ```bash
 python3 scripts/ui_fidelity.py boxes tests/ref_boxes.json tests/cand_boxes.json \
     --out tests --tol-px 2 --allow-overlap ".card:.card-badge"   # exit 1 -> fix
 python3 scripts/ui_fidelity.py diff tests/ref.png tests/cand.png \
     --out tests --max-diff-percent 1                             # exit 1/3 -> fix
 ```
 
@@ -1019,10 +1024,18 @@ session — cross-machine captures differ in font rasterization (calibrate
 thresholds; never hide flake behind them). Mask time-varying regions
 (timestamps, ads, carousels) identically on both sides; canvas/video pixels
 are comparable only at a pinned frame. The `full_page=True` default fits
 whole-page clones; for a fixed-size design mock use a viewport-sized
 capture (or a matching crop) on BOTH sides — mixing a mock with a taller
 full-page shot is a size mismatch (exit 3, and a failure by design even
 with `--allow-dim-mismatch`), not a diff to tune away. `--threshold` is the
 per-pixel YIQ tolerance (pixelmatch semantics, default 0.1);
 `--max-diff-percent` is the image-level budget — both are user-owned
 acceptance thresholds.
+
+**Comparative sub-probe (verifier calibration, optional).**
+`python3 scripts/mm_probe.py --compare-generate` writes a two-panel probe
+with exactly ONE difference; report `<variant> <shape>` and validate via
+`--compare-check` (variants: moved/covered/color/added/removed; shapes:
+circle/square/bar/dot). A FAIL is a finding, not a blocker: record
+comparative-judgment-unreliable in `tests/verification_log.md` and localize
+differences via T1/T2 clusters — never side-by-side eyeballing.
diff --git a/TESTING_PROTOCOLS.md b/TESTING_PROTOCOLS.md
index b7665dc..590b2f1 100644
--- a/TESTING_PROTOCOLS.md
+++ b/TESTING_PROTOCOLS.md
@@ -324,36 +324,36 @@ should work" assumptions are NOT valid substitutes.
 
 ## A4.1.2 Design-Copy Fidelity — measure-then-judge ★
 
 **Applies when acceptance criteria name copy fidelity** (pixel similarity ·
 element size/position · overlap/occlusion · "copy this HTML/screenshot").
 Tiers run IN ADDITION to §A4.1 (verifier modes unchanged — T1/T2 are
 instrumental). Geometry/occlusion/size criteria can ONLY be certified by
 T1/T2: a VLM verdict never certifies geometry.
 
 - **T0 — identical capture conditions.** Both sides render in the same
-  browser at the same viewport + DPR, animations/transitions frozen, fonts
+  browser at the same viewport + DPR, animations frozen, fonts
   awaited, caret hidden, dynamic regions masked; recipes + DOM-dump snippet
   in [APPENDIX.md §A12](APPENDIX.md).
 - **T1 — geometry/occlusion (instrument).** Box dumps from both sides →
   `python3 scripts/ui_fidelity.py boxes REF.json CAND.json --out tests
   --tol-px 2`: per-element Δsize/Δposition, missing/extra elements,
-  non-containment overlaps, `occluded_by` (elementsFromPoint sampling at
-  capture). Reference is an image: compare candidate boxes to reference
-  crops instead.
+  non-containment overlaps, `occluded_by` (sampled at capture). Reference
+  is an image: extract regions via `ui_fidelity.py refboxes` and
+  compare candidate boxes against them instead.
 - **T2 — pixel (instrument).** Same-condition screenshots →
   `python3 scripts/ui_fidelity.py diff REF.png CAND.png --out tests
   --max-diff-percent <user threshold>` — pixelmatch v5.3.0 math (YIQ + AA
-  detection), diff image + cluster list for diagnosis. Exit 3 (size
-  mismatch) is itself a fidelity failure.
-- **T3 — semantics (§A4.1.1 as-is).** The VLM grades semantic criteria and
-  MAY use T1/T2 clusters to localize; it never overrides T1/T2.
+  detection), diff image + clusters for diagnosis; exit 3 (size
+  mismatch) is a fidelity failure.
+- **T3 — semantics (§A4.1.1 as-is).** The VLM grades semantic criteria, MAY
+  use T1/T2 clusters to localize — it never overrides T1/T2.
 
 **Loop + evidence:** failures iterate under §A4.1 (cap=5 / stall=3× —
 `diagnosis:` cites the cluster/Δ row). Cite the concrete generated files by
 name in `tests/verification_log.md` (the cited-evidence group checks named
 PNG paths; never cite a glob — it is checked literally). Thresholds are
 user-owned criteria; in AUTO derive conservative defaults + ADR. Skip only
 when no criterion names fidelity — state it.
 
 ---
 
diff --git a/scripts/mm_probe.py b/scripts/mm_probe.py
index 9b1d0bf..6b3cabf 100644
--- a/scripts/mm_probe.py
+++ b/scripts/mm_probe.py
@@ -19,20 +19,31 @@ Protocol (do NOT reorder):
   3. Report what you actually perceive: the exact token string and the
      color name (palette: red / green / blue / orange / purple).
   4. `python3 {VW_DIR}/scripts/mm_probe.py --check <token> <color>`.
      exit 0 = PASS (multimodal confirmed), 1 = FAIL, 2 = usage/error.
   Record the result in tests/verification_log.md.
 
 This is a BEHAVIORAL probe: capability is established by reading the
 generated pixels, never by self-declaration ("I am multimodal" is not
 evidence). The token is random per run, so there is nothing to recall.
 
+Comparative sub-probe (design-copy tasks, optional — TESTING_PROTOCOLS
+§A4.1.2): the token probe proves recognition; this one probes COMPARATIVE
+judgment (two nearly identical panels differing by exactly one change):
+  python3 {VW_DIR}/scripts/mm_probe.py --compare-generate
+    -> tests/probe_compare.png (two panels; ONE difference: moved / covered
+       / color / added / removed, on a random shape) + hashed .expected.
+  python3 {VW_DIR}/scripts/mm_probe.py --compare-check <variant> <shape>
+    exit 0 = comparative judgment correct; 1 = incorrect/unreliable — record
+    it and localize differences via T1/T2 clusters, never side-by-side
+    eyeballing; 2 = usage (variant/shape not in the enumeration).
+
 Design notes (v2 — why it looks like this):
   * 5x7 dot-matrix glyphs (classic LCD proportions) rendered at 5px cells:
     a v1 3x5 font had 18+ glyph pairs differing by ONE pixel (S/5, V/Y,
     C/E, K/X, ...) and even a byte-identical pair (Z == 2), which made the
     old conjunctive "6/6 exact" check fail genuinely image-perceptive
     models on coin-flip glyphs (~68% of tokens contained a d<=2 pair).
   * TOKEN_ALPHABET is pruned to 28 chars: every pair is >= 4 bits apart
     (of 35). Run `--selftest` to re-verify this invariant after edits.
   * --check scores per-character position matches: PASS needs the color
     exact AND >= 5 of 6 token chars in exact positions. A blind model
@@ -46,20 +57,21 @@ Design notes (v2 — why it looks like this):
     Repeated speculative --check runs are a protocol violation.
 """
 
 import argparse
 import hashlib
 import json
 import os
 import random
 import struct
 import sys
+import tempfile
 import zlib
 
 # 5x7 pixel font (rows top->bottom, 5 bits per row, bit 4 = leftmost pixel).
 # Classic dot-matrix proportions; every glyph below is visually verified.
 GLYPHS = {
     "A": [14, 17, 17, 31, 17, 17, 17], "B": [30, 17, 17, 30, 17, 17, 30],
     "C": [14, 17, 16, 16, 16, 17, 14], "D": [30, 17, 17, 17, 17, 17, 30],
     "E": [31, 16, 16, 30, 16, 16, 31], "F": [31, 16, 16, 30, 16, 16, 16],
     "G": [14, 17, 16, 23, 17, 17, 15], "H": [17, 17, 17, 31, 17, 17, 17],
     "J": [7, 2, 2, 2, 2, 18, 12],      "K": [17, 18, 20, 24, 20, 18, 17],
@@ -187,20 +199,187 @@ def check(report_token, report_color, dest_dir):
     elif score >= 3:
         print("FAIL: borderline perception — below probe threshold "
               f"(>= {TOKEN_MIN_CORRECT}/{n} chars + color exact required) "
               "→ fall back to mm-sensor / direct read")
     else:
         print("FAIL: model does not reliably perceive images "
               "→ fall back to mm-sensor / direct read")
     return 1
 
 
+# ==========================================================================
+# Comparative sub-probe (GREEN) — two panels, exactly ONE difference;
+# the report is <variant> <shape>; the ground truth is salted-hashed.
+# ==========================================================================
+
+COMPARE_VARIANTS = ("moved", "covered", "color", "added", "removed")
+COMPARE_SHAPES = ("circle", "square", "bar", "dot")
+COMPARE_PALETTE = [(220, 50, 50), (40, 100, 220), (50, 180, 90), (235, 150, 30),
+                   (150, 60, 200), (60, 160, 200)]
+PANEL_W, PANEL_H = 260, 160
+PANEL_BG = (246, 246, 246)
+COVER_COLOR = (110, 110, 110)
+
+
+def _fill_rect(rows, x, y, w, h, color):
+    for yy in range(max(0, y), min(len(rows), y + h)):
+        row = rows[yy]
+        for xx in range(max(0, x), min(len(row), x + w)):
+            row[xx] = color
+
+
+def _fill_circle(rows, cx, cy, r, color):
+    for yy in range(max(0, cy - r), min(len(rows), cy + r + 1)):
+        row = rows[yy]
+        for xx in range(max(0, cx - r), min(len(row), cx + r + 1)):
+            if (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r:
+                row[xx] = color
+
+
+def _draw_shape(rows, shape, cx, cy, color):
+    """Fixed glyph sizes — _shape_bbox must mirror them exactly."""
+    if shape == "circle":
+        _fill_circle(rows, cx, cy, 14, color)
+    elif shape == "square":
+        _fill_rect(rows, cx - 12, cy - 12, 24, 24, color)
+    elif shape == "bar":
+        _fill_rect(rows, cx - 20, cy - 6, 40, 12, color)
+    else:  # dot
+        _fill_circle(rows, cx, cy, 7, color)
+
+
+def _shape_bbox(shape, cx, cy):
+    if shape == "circle":
+        return (cx - 14, cy - 14, 28, 28)
+    if shape == "square":
+        return (cx - 12, cy - 12, 24, 24)
+    if shape == "bar":
+        return (cx - 20, cy - 6, 40, 12)
+    return (cx - 7, cy - 7, 14, 14)
+
+
+def render_compare(rng=None, variant=None):
+    """Return (png_bytes, meta) — meta: {variant, shape, diff_pixels}.
+    Exactly ONE change distinguishes panel B from panel A."""
+    rng = rng or random.SystemRandom()
+    variant = variant or rng.choice(COMPARE_VARIANTS)
+    slots = [(70, 50), (140, 45), (205, 115), (80, 118), (190, 45)]
+    rng.shuffle(slots)
+    shapes_pick = list(COMPARE_SHAPES)
+    rng.shuffle(shapes_pick)
+    colors = list(COMPARE_PALETTE)
+    rng.shuffle(colors)
+    items = [[shapes_pick[i], slots[i][0], slots[i][1], colors[i]]
+             for i in range(3)]
+
+    scene_a = [[PANEL_BG] * PANEL_W for _ in range(PANEL_H)]
+    for shape, cx, cy, col in items:
+        _draw_shape(scene_a, shape, cx, cy, col)
+    scene_b = [row[:] for row in scene_a]
+
+    target = items[rng.randrange(len(items))]
+    if variant == "moved":
+        dx, dy = rng.choice([(14, 0), (-14, 0), (0, 14), (0, -14)])
+        _draw_shape(scene_b, target[0], target[1], target[2], PANEL_BG)
+        tx = min(max(target[1] + dx, 40), PANEL_W - 40)
+        ty = min(max(target[2] + dy, 32), PANEL_H - 32)
+        _draw_shape(scene_b, target[0], tx, ty, target[3])
+        shape_name = target[0]
+    elif variant == "covered":
+        bx, by, bw, bh = _shape_bbox(target[0], target[1], target[2])
+        _fill_rect(scene_b, bx - 6, by - 6, bw + 12, bh + 12, COVER_COLOR)
+        shape_name = target[0]
+    elif variant == "color":
+        _draw_shape(scene_b, target[0], target[1], target[2], PANEL_BG)
+        alt = [c for c in COMPARE_PALETTE + [(90, 90, 90), (60, 60, 220)]
+               if c != target[3]]
+        _draw_shape(scene_b, target[0], target[1], target[2],
+                    rng.choice(alt))
+        shape_name = target[0]
+    elif variant == "added":
+        extra = shapes_pick[3]
+        _draw_shape(scene_b, extra, slots[3][0], slots[3][1], colors[3])
+        shape_name = extra
+    else:  # removed
+        _draw_shape(scene_b, target[0], target[1], target[2], PANEL_BG)
+        shape_name = target[0]
+
+    diff = 0
+    for ya in range(PANEL_H):
+        ra, rb = scene_a[ya], scene_b[ya]
+        for xa in range(PANEL_W):
+            if ra[xa] != rb[xa]:
+                diff += 1
+
+    canvas_w, canvas_h = PANEL_W * 2 + 40, PANEL_H + 20
+    canvas = [[(255, 255, 255)] * canvas_w for _ in range(canvas_h)]
+    _fill_rect(canvas, 8, 8, PANEL_W + 4, PANEL_H + 4, (60, 60, 60))
+    _fill_rect(canvas, PANEL_W + 28, 8, PANEL_W + 4, PANEL_H + 4, (60, 60, 60))
+    for y in range(PANEL_H):
+        for x in range(PANEL_W):
+            canvas[10 + y][10 + x] = scene_a[y][x]
+            canvas[10 + y][PANEL_W + 30 + x] = scene_b[y][x]
+    return make_png(canvas_w, canvas_h, canvas), {
+        "variant": variant, "shape": shape_name, "diff_pixels": diff}
+
+
+def generate_compare(dest_dir, rng=None):
+    """Write probe_compare.png + salted-hash probe_compare.expected.
+    Returns the PNG path. The variant/shape never appear in plaintext."""
+    os.makedirs(dest_dir, exist_ok=True)
+    rng = rng or random.SystemRandom()
+    png, meta = render_compare(rng=rng)
+    salt = "".join(rng.choice(TOKEN_ALPHABET) for _ in range(16))
+    png_path = os.path.join(dest_dir, "probe_compare.png")
+    with open(png_path, "wb") as f:
+        f.write(png)
+    with open(os.path.join(dest_dir, "probe_compare.expected"), "w") as f:
+        json.dump({
+            "v": 1,
+            "salt": salt,
+            "variant_hash": _h(salt, "variant", meta["variant"]),
+            "shape_hash": _h(salt, "shape", meta["shape"]),
+        }, f)
+    return png_path
+
+
+def _compare_verify(gt, variant, shape):
+    salt = gt["salt"]
+    return (_h(salt, "variant", variant) == gt.get("variant_hash")
+            and _h(salt, "shape", shape) == gt.get("shape_hash"))
+
+
+def check_compare(report_variant, report_shape, dest_dir):
+    exp_path = os.path.join(dest_dir, "probe_compare.expected")
+    if not os.path.exists(exp_path):
+        print("ERROR: probe_compare.expected missing — run --compare-generate first")
+        return 2
+    variant = report_variant.strip().lower()
+    shape = report_shape.strip().lower()
+    if variant not in COMPARE_VARIANTS or shape not in COMPARE_SHAPES:
+        print(f"usage: variant from {COMPARE_VARIANTS}, shape from {COMPARE_SHAPES}")
+        return 2
+    with open(exp_path) as f:
+        gt = json.load(f)
+    ok_variant = _h(gt["salt"], "variant", variant) == gt.get("variant_hash")
+    ok_shape = _h(gt["salt"], "shape", shape) == gt.get("shape_hash")
+    if ok_variant and ok_shape:
+        print("PASS: comparative judgment correct (variant + shape)")
+        return 0
+    wrong = ", ".join(name for name, ok in (("variant", ok_variant),
+                                            ("shape", ok_shape)) if not ok)
+    print(f"FAIL: comparative judgment incorrect/unreliable — wrong: {wrong}. "
+          f"Record it; localize differences via T1/T2 clusters, never "
+          f"side-by-side eyeballing.")
+    return 1
+
+
 def selftest():
     """Verify font invariants: well-formed glyphs, no ambiguous pairs."""
     errors = []
     for ch, glyph in GLYPHS.items():
         if len(glyph) != 7 or any(not 0 <= b <= 31 for b in glyph):
             errors.append(f"malformed glyph {ch!r}: {glyph}")
     chars = sorted(TOKEN_ALPHABET)
     missing = [c for c in chars if c not in GLYPHS]
     if missing:
         errors.append(f"alphabet chars without glyph: {missing}")
@@ -208,42 +387,82 @@ def selftest():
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
+    # comparative sub-probe invariants (rendering + unique-solution check)
+    for variant in COMPARE_VARIANTS:
+        cpng, cmeta = render_compare(variant=variant, rng=random.Random(7))
+        if not (cpng.startswith(b"\x89PNG\r\n\x1a\n")
+                and cpng[-8:-4] == b"IEND"):
+            errors.append(f"compare render malformed PNG ({variant})")
+        if cmeta.get("variant") != variant:
+            errors.append(f"compare variant meta wrong ({variant})")
+        if cmeta.get("diff_pixels", 0) < 80:
+            errors.append(f"compare diff too small "
+                          f"({variant}: {cmeta.get('diff_pixels')})")
+    tmpc = tempfile.mkdtemp(prefix="mmprobe-compare-")
+    cpath = generate_compare(tmpc, rng=random.Random(11))
+    if not os.path.exists(cpath):
+        errors.append("compare png not written")
+    exp = os.path.join(tmpc, "probe_compare.expected")
+    if not os.path.exists(exp):
+        errors.append("compare expected file not written")
+    else:
+        with open(exp) as f:
+            cgt = json.load(f)
+        solved = [(v, s) for v in COMPARE_VARIANTS for s in COMPARE_SHAPES
+                  if _compare_verify(cgt, v, s)]
+        if len(solved) != 1:
+            errors.append(f"compare solution not unique (got {len(solved)})")
+        if cgt.get("variant") or cgt.get("shape"):
+            errors.append("compare expected file leaks plaintext")
     if errors:
         for e in errors:
             print(f"SELFTEST FAIL: {e}")
         return 1
     print(f"selftest PASS: {len(chars)} alphabet chars, "
           f"all pairwise glyph distance >= 4 (of 35 bits), PNG roundtrip OK")
     return 0
 
 
 def main():
     ap = argparse.ArgumentParser(description="vibeweaver model-native multimodal probe")
     ap.add_argument("--generate", action="store_true",
                     help="write tests/probe_vision.png + probe_vision.expected")
     ap.add_argument("--check", nargs=2, metavar=("TOKEN", "COLOR"),
                     help="validate the model's report against ground truth")
     ap.add_argument("--selftest", action="store_true",
                     help="verify font invariants (no identical/ambiguous glyph pairs)")
+    ap.add_argument("--compare-generate", action="store_true",
+                    help="write tests/probe_compare.png + .expected (comparative sub-probe)")
+    ap.add_argument("--compare-check", nargs=2, metavar=("VARIANT", "SHAPE"),
+                    help="validate the comparative report (variant + shape)")
     ap.add_argument("--dir", default="tests", help="probe file directory (default: tests)")
     args = ap.parse_args()
     if args.generate:
         generate(args.dir)
         return 0
     if args.check is not None:
         return check(args.check[0], args.check[1], args.dir)
+    if args.compare_generate:
+        cpath = generate_compare(args.dir)
+        print(f"compare probe written: {cpath}")
+        print("Report the change: --compare-check <variant> <shape> "
+              f"(variant from {COMPARE_VARIANTS}, shape from {COMPARE_SHAPES})")
+        return 0
+    if args.compare_check is not None:
+        return check_compare(args.compare_check[0], args.compare_check[1],
+                             args.dir)
     if args.selftest:
         return selftest()
     ap.print_help()
     return 2
 
 
 if __name__ == "__main__":
     sys.exit(main())
diff --git a/scripts/ui_fidelity.py b/scripts/ui_fidelity.py
index 4c47b4e..808a741 100644
--- a/scripts/ui_fidelity.py
+++ b/scripts/ui_fidelity.py
@@ -6,20 +6,26 @@ acceptance criteria name pixel/geometry fidelity (TESTING_PROTOCOLS.md
 §A4.1.2 — the T1/T2 measurement tiers; templates in APPENDIX.md §A12):
 
   diff   REF.png CAND.png  — pixel diff with the pixelmatch v5.3.0 algorithm
          (YIQ colorDelta + anti-aliasing detection; ported from
          https://github.com/mapbox/pixelmatch, MIT (c) Mapbox) + diff
          clustering, writing a diff image and a JSON report.
   boxes  REF.json CAND.json — per-element bounding-box deltas (size/position),
          overlap detection (non-containment intersections), and occlusion
          verdicts (elements whose `occluded_by` list from the capture snippet
          is non-empty).
+  refboxes REF.png — candidate foreground regions of a reference IMAGE
+         (background = most frequent coarse color, or --bg RRGGBB), clustered
+         with gap-merge; output ui-refboxes-<name>.json uses the boxes element
+         schema (+"pixels") so it can serve as the REF.json of `boxes` when
+         the reference is an image (pair candidate dumps in reading order —
+         the ordinal fallback needs disjoint, equal-length name sets).
 
 Analysis is instrumental: deterministic, offline, no model/network/deps.
 Capture (Playwright at a fixed viewport/DPR, animations frozen, fonts
 awaited, caret hidden — APPENDIX.md §A12) happens in the project's own test
 code; this script only scores the captured artifacts.
 
 Exit codes (both subcommands): 0 = pass · 1 = fail (diff/tolerance/overlap; a
 size mismatch stays a fail even after --allow-dim-mismatch) · 2 = usage/IO
 error (bad flags, missing/unreadable files, malformed dumps) · 3 = image size
 mismatch refused (diff only; --allow-dim-mismatch compares the common crop
@@ -597,20 +603,117 @@ def run_boxes(ref_path, cand_path, out_dir, name, tol_px, allow_overlap, allow_o
 
 def _write_reports(out_dir, name, report, out_rgba=None, size=None):
     os.makedirs(out_dir, exist_ok=True)
     if out_rgba is not None and size is not None:
         write_png(os.path.join(out_dir, f"ui-diff-{name}.png"),
                   size[0], size[1], out_rgba)
     with open(os.path.join(out_dir, f"ui-diff-{name}.json"), "w") as f:
         json.dump(report, f, indent=1)
 
 
+# ==========================================================================
+# refboxes — reference-image region extraction (GREEN)
+# Candidate foreground regions (background differs beyond --tol), clustered
+# with the same 8-connectivity + gap-merge as the diff clusters. Output uses
+# the boxes element schema so it can serve as the REF.json of `boxes` when
+# the reference is an image (pair candidate dumps in reading order).
+# ==========================================================================
+
+
+def _auto_bg(w, h, rgba):
+    """Most frequent coarse-quantized color over a sampled grid, averaged."""
+    step = max(1, min(w, h) // 64)
+    counts = {}
+    for y in range(0, h, step):
+        base = y * w * 4
+        for x in range(0, w, step):
+            o = base + x * 4
+            key = (rgba[o] >> 4, rgba[o + 1] >> 4, rgba[o + 2] >> 4)
+            counts[key] = counts.get(key, 0) + 1
+    key = max(counts, key=counts.get)
+    acc = [0, 0, 0]
+    n = 0
+    for y in range(0, h, step):
+        base = y * w * 4
+        for x in range(0, w, step):
+            o = base + x * 4
+            if (rgba[o] >> 4, rgba[o + 1] >> 4, rgba[o + 2] >> 4) == key:
+                acc[0] += rgba[o]
+                acc[1] += rgba[o + 1]
+                acc[2] += rgba[o + 2]
+                n += 1
+    return (acc[0] // n, acc[1] // n, acc[2] // n)
+
+
+def refboxes_report(w, h, rgba, bg=None, tol=24, min_area=64, gap=6,
+                    max_boxes=200):
+    """Return (regions, bg): regions are reading-order candidate boxes
+    [{"name","x","y","w","h","pixels"}] with pixels >= min_area and
+    w,h >= 3."""
+    if bg is None:
+        bg = _auto_bg(w, h, rgba)
+    points = []
+    for y in range(h):
+        base = y * w * 4
+        for x in range(w):
+            o = base + x * 4
+            if (abs(rgba[o] - bg[0]) > tol
+                    or abs(rgba[o + 1] - bg[1]) > tol
+                    or abs(rgba[o + 2] - bg[2]) > tol):
+                points.append((x, y))
+    clusters, _total = cluster_pixels(points, gap=gap, max_clusters=max_boxes)
+    regions = [c for c in clusters
+               if c["pixels"] >= min_area and c["w"] >= 3 and c["h"] >= 3]
+    regions.sort(key=lambda c: (c["y"] // 20, c["x"]))
+    return [{"name": f"region#{i}", "x": c["x"], "y": c["y"],
+             "w": c["w"], "h": c["h"], "pixels": c["pixels"]}
+            for i, c in enumerate(regions, 1)], bg
+
+
+def _draw_outline(buf, w, h, x, y, bw, bh, color=(220, 30, 30), t=2):
+    """Draw a t-px rectangle outline into an RGBA bytearray (in place)."""
+    for yy in range(max(0, y), min(h, y + bh)):
+        for xx in range(max(0, x), min(w, x + bw)):
+            if (xx < x + t or xx >= x + bw - t
+                    or yy < y + t or yy >= y + bh - t):
+                o = (yy * w + xx) * 4
+                buf[o:o + 3] = bytes(color)
+
+
+def run_refboxes(ref_path, out_dir, name, bg_hex, tol, min_area, gap, max_boxes):
+    w, h, rgba = read_png(ref_path)
+    bg = None
+    if bg_hex:
+        try:
+            bg = tuple(int(bg_hex[i:i + 2], 16) for i in (0, 2, 4))
+        except (ValueError, IndexError):
+            raise ValueError("--bg must be RRGGBB hex")
+    regions, bg = refboxes_report(w, h, rgba, bg=bg, tol=tol,
+                                  min_area=min_area, gap=gap,
+                                  max_boxes=max_boxes)
+    os.makedirs(out_dir, exist_ok=True)
+    with open(os.path.join(out_dir, f"ui-refboxes-{name}.json"), "w") as f:
+        json.dump(regions, f, indent=1)
+    dim = bytearray(len(rgba))
+    for i in range(0, len(rgba), 4):
+        for k in range(3):
+            dim[i + k] = int(rgba[i + k] * 0.55 + 54)
+        dim[i + 3] = 255
+    for reg in regions:
+        _draw_outline(dim, w, h, reg["x"], reg["y"], reg["w"], reg["h"])
+    write_png(os.path.join(out_dir, f"ui-refboxes-{name}.png"), w, h,
+              bytes(dim))
+    print(f"[ui_fidelity] refboxes: {len(regions)} regions | bg={bg} | "
+          f"sizes {w}x{h}")
+    return 0
+
+
 # ==========================================================================
 # selftest
 # ==========================================================================
 
 
 def selftest():
     checks = 0
     fails = []
 
     def ok(cond, msg):
@@ -727,20 +830,44 @@ def selftest():
     # 9. CLI contract: dimension refusal (3) + allow-dim compares crop (1)
     p_full = os.path.join(tmp, "full.png")
     p_half = os.path.join(tmp, "half.png")
     write_png(p_full, bw, bh, base_b)
     write_png(p_half, bw, bh // 2, base_b[: bw * (bh // 2) * 4])
     rc = run_diff(p_full, p_half, tmp, "dim", 0.1, 1.0, False, False)
     ok(rc == 3, f"dimension mismatch refused -> exit 3 (got {rc})")
     rc2 = run_diff(p_full, p_half, tmp, "dim2", 0.1, 1.0, False, True)
     ok(rc2 == 1, f"allow-dim compares crop yet still fails -> exit 1 (got {rc2})")
 
+    # 10. refboxes: two exact regions found, speck filtered, auto bg
+    rw, rh = 64, 40
+    img = bytearray()
+    for y in range(rh):
+        for x in range(rw):
+            c = (240, 240, 240)
+            if 8 <= x < 28 and 6 <= y < 18:
+                c = (200, 60, 60)
+            if 40 <= x < 56 and 20 <= y < 30:
+                c = (60, 60, 200)
+            if 60 <= x < 62 and 2 <= y < 4:
+                c = (10, 10, 10)          # speck: 4 px < min_area
+            img += bytes(c) + b"\xff"
+    regions, rbg = refboxes_report(rw, rh, bytes(img), tol=24, min_area=64, gap=6)
+    ok(rbg == (240, 240, 240), f"refboxes auto-bg (got {rbg})")
+    ok(len(regions) == 2, f"refboxes finds 2 regions (got {len(regions)})")
+    if len(regions) == 2:
+        ok((regions[0]["x"], regions[0]["y"], regions[0]["w"],
+            regions[0]["h"]) == (8, 6, 20, 12),
+           f"refboxes region A exact (got {regions[0]})")
+        ok((regions[1]["x"], regions[1]["y"], regions[1]["w"],
+            regions[1]["h"]) == (40, 20, 16, 10),
+           f"refboxes region B exact (got {regions[1]})")
+
     if fails:
         for m in fails:
             print("SELFTEST FAIL: " + m)
         print(f"selftest: {checks - len(fails)}/{checks} checks passed")
         return 1
     print(f"selftest PASS: {checks} checks")
     return 0
 
 
 # ==========================================================================
@@ -771,37 +898,53 @@ def main():
     b.add_argument("ref")
     b.add_argument("cand")
     b.add_argument("--out", default="tests")
     b.add_argument("--name", default="")
     b.add_argument("--tol-px", type=float, default=2.0)
     b.add_argument("--allow-overlap", default="",
                    help="comma list a:b of expected overlaps")
     b.add_argument("--allow-occluded", default="",
                    help="comma list of element names allowed to be occluded")
 
+    r = sub.add_parser("refboxes",
+                       help="extract candidate regions from a reference image")
+    r.add_argument("ref")
+    r.add_argument("--out", default="tests")
+    r.add_argument("--name", default="")
+    r.add_argument("--bg", default="",
+                   help="background color RRGGBB (default: auto from the image)")
+    r.add_argument("--tol", type=float, default=24.0)
+    r.add_argument("--min-area", type=int, default=64)
+    r.add_argument("--gap", type=int, default=6)
+    r.add_argument("--max-boxes", type=int, default=200)
+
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
+        if args.cmd == "refboxes":
+            name = args.name or os.path.splitext(os.path.basename(args.ref))[0]
+            return run_refboxes(args.ref, args.out, name, args.bg,
+                                args.tol, args.min_area, args.gap, args.max_boxes)
         ap.print_help()
         return 2
     except (ValueError, OSError, KeyError) as e:
         print(f"[ui_fidelity] error: {e}", file=sys.stderr)
         return 2
 
 
 if __name__ == "__main__":
     sys.exit(main())

## repo-only
diff --git a/README.md b/README.md
index 1f1c20e..487f7ec 100644
--- a/README.md
+++ b/README.md
@@ -964,22 +964,22 @@ the agent's context explode and give up; untested, feedback welcome.
 | `SKILL.md`                                                  | The binding operational contract + router (~48 KB, size-guarded)                                                                                                               |
 | `COMPLETION_GATE.md`                                        | Completion output spec · artifact gates · §AUDIT audit protocol · pre-output checklist                                                                                         |
 | `CODING_PRINCIPLES.md`                                      | The 4 iron rules (Think Before Coding · Simplicity First · Surgical Changes · Goal-Driven Execution) + Fowler's 12-smell reviewer baseline                                     |
 | `ENGINEERING_STD.md`                                        | Detailed engineering standards                                                                                                                                                 |
 | `REFERENCE.md` / `APPENDIX.md`                              | Part B/C workflow full text + §A5.1 / executable templates (§A1–§A12: scripts, workflow traces, oracle + checker, design-copy capture)                                                                                    |
 | `TESTING_PROTOCOLS.md`                                      | §A4.1 loop + §A4.1.1/§A4.1.2 fidelity + §A4.6 debugging + canonical §A4.7–§A4.11 protocols (§A4.11 modes/pause)                                                                                           |
 | `WORKFLOWS_EXTENDED.md`                                     | §M dual modes + Class-E list + ADR/PAUSED formats · C4 audit / C5 deploy / C6 ops / C7 non-web / S1 spike · profile reference                                                  |
 | `MEMORY_RULES.md` / `MEMORY_TEMPLATES.md`                   | Project memory subsystem                                                                                                                                                       |
 | `VERIFICATION_UPGRADES.md`                                  | §V1 FCV · §V2 test integrity · §V3 coverage honesty · §V4 adversarial review · §V5 lanes · §V11 task class + doc-skill delegation and the DOC-asset render gate               |
 | `scripts/assert_artifacts.py`                               | The canonical assertion script projects copy into `tests/` (19 groups: artifact presence, evidence integrity, diagnosis/claim lint, secret scan, test-change guard, risk-tier, DOC-asset render gate, exec-check, task-class coherence, working-note lifecycle) |
-| `scripts/mm_probe.py`                                       | Behavioral self-multimodality probe (verifier selection, COV-5)                                                                                                                |
-| `scripts/ui_fidelity.py`                                    | Design-copy fidelity measurement (§A4.1.2): pixel diff (pixelmatch v5.3.0 port) + clusters, DOM box Δ/overlap/occlusion verdicts — stdlib only                                  |
+| `scripts/mm_probe.py`                                       | Behavioral self-multimodality probe + comparative sub-probe (verifier selection, COV-5)                                                                                                                |
+| `scripts/ui_fidelity.py`                                    | Design-copy fidelity measurement (§A4.1.2): pixel diff (pixelmatch v5.3.0 port) + clusters, DOM box Δ/overlap/occlusion verdicts + reference-image region extraction — stdlib only                                  |
 | `scripts/scan_secrets.py`                                   | Standalone secret scan for the completion checklist (assert group 14) — credential-looking strings on the change-wave diff                                                      |
 | `scripts/backlog_check.py`                                  | Backlog-ledger guard — fails any `passes: true` that no executed-test log line names                                                                                           |
 | `vibeweaver-gate.js`                                        | The stop-hook plugin (opencode) + mechanized stall observer                                                                                                                    |
 | `vibeweaver-audit.js`                                       | Three-tier mechanical auditor (Tier 0/1/2), session-scoped RED latch, journaled auto-release, stale-latch healing                                                              |
 | `scripts/vibeweaver-audit-core.js`                          | Pure triage core (headless-testable)                                                                                                                                           |
 | `scripts/audit_selftest.mjs` / `scripts/mutation_sweep.mjs` | 225 fixture checks (T24 loop-guard, T25 task-class, T26 final-run, T27 stop-guard, T29–T33 latch-release suites) / 41 mutation checks, including the latch-release regressions                                                      |
 | `install.sh` / `install.bat`                                | Installers (skill files + both plugins)                                                                                                                                        |
 
 ## Testing
 
diff --git a/README_zh.md b/README_zh.md
index 87f14c4..2250822 100644
--- a/README_zh.md
+++ b/README_zh.md
@@ -423,22 +423,22 @@ vibeweaver 与技术栈无关，从不假设语言、框架或数据库：
 | `SKILL.md`                                          | 绑定操作契约 + 路由器（767 行，约 47.8KB，有体积守卫）                                                                               |
 | `COMPLETION_GATE.md`                                | 完成输出规格 · 构件门禁 · §AUDIT 审计协议 · 预输出清单                                                                              |
 | `CODING_PRINCIPLES.md`                              | 4 条铁律（Think Before Coding · Simplicity First · Surgical Changes · Goal-Driven Execution）+ Fowler 12 项 smell 评审基线 |
 | `ENGINEERING_STD.md`                                | 工程标准细则                                                                                                           |
 | `REFERENCE.md` / `APPENDIX.md`                      | Part B/C 流程全文 + §A5.1 / 可执行模板（§A1–§A12：脚本、工作流 trace、受信 oracle + checker、拷贝保真采集）                                                  |
 | `TESTING_PROTOCOLS.md`                              | §A4.1 循环 + §A4.1.1/§A4.1.2 保真 + §A4.6 调试 + §A4.7–§A4.11 规范文本（§A4.11 模式/暂停协议）                                                          |
 | `WORKFLOWS_EXTENDED.md`                             | §M 双模式 + Class-E 清单 + ADR/PAUSED 格式 · C4 审计 / C5 部署 / C6 运维 / C7 非 Web / S1 spike · 项目画像参照                       |
 | `MEMORY_RULES.md` / `MEMORY_TEMPLATES.md`           | 项目记忆子系统                                                                                                          |
 | `VERIFICATION_UPGRADES.md`                          | §V1 FCV · §V2 测试完整性 · §V3 覆盖诚实 · §V4 对抗评审 · §V5 车道 · §V11 任务分类 + doc-skill 委托与 DOC-asset render 门                        |
 | `scripts/assert_artifacts.py`                       | 规范断言脚本，项目复制进 `tests/` 使用（19 组：产物存在性、证据完整性、诊断/声明 lint、secret scan、test-change guard、risk-tier、DOC-asset render 门、exec-check、任务分类一致性、working-note 生命周期） |
-| `scripts/mm_probe.py`                               | 行为化多模态自探针（COV-5 验证器选择）                                                                                           |
-| `scripts/ui_fidelity.py`                            | 拷贝保真测量（§A4.1.2）：像素 diff（pixelmatch v5.3.0 移植）+ 聚类、DOM 盒子 Δ/重叠/遮挡判定——纯 stdlib                            |
+| `scripts/mm_probe.py`                               | 行为化多模态自探针 + comparative 子探针（COV-5 验证器选择）                                                                                           |
+| `scripts/ui_fidelity.py`                            | 拷贝保真测量（§A4.1.2）：像素 diff（pixelmatch v5.3.0 移植）+ 聚类、DOM 盒子 Δ/重叠/遮挡判定 + 图像参考区域提取——纯 stdlib                            |
 | `scripts/scan_secrets.py`                           | 独立的 secret 扫描（断言第 14 组）——扫变更波 diff 上的凭据样字符串                                                                      |
 | `scripts/backlog_check.py`                          | backlog 账本守卫——任何没有执行测试行点名的 `passes: true` 判失败                                                                        |
 | `vibeweaver-gate.js`                                | stop hook 插件（opencode）+ 机械化停滞观测                                                                                  |
 | `vibeweaver-audit.js`                               | 三层机械审计器（Tier 0/1/2），会话级 RED 锁存、带留痕的自动释放、陈旧锁存自愈                                                                   |
 | `scripts/vibeweaver-audit-core.js`                  | 纯裁决核心（可无头测试）                                                                                                     |
 | `scripts/audit_selftest.mjs` / `mutation_sweep.mjs` | 225 项 fixture 检查（T24 loop-guard、T25 任务分类、T26 final-run、T27 stop-guard、T29–T33 锁存释放套件）/ 41 项变异检查，含锁存释放回归                                                    |
 | `install.sh` / `install.bat`                        | 安装脚本（skill 文件 + 两个插件）                                                                                            |
 
 ## 测试
 
diff --git a/tests/test_mm_probe.py b/tests/test_mm_probe.py
new file mode 100644
index 0000000..1c893d4
--- /dev/null
+++ b/tests/test_mm_probe.py
@@ -0,0 +1,81 @@
+"""Unit tests for vibeweaver/scripts/mm_probe.py (incl. the comparative sub-probe)."""
+import importlib.util
+import json
+import pathlib
+import subprocess
+import sys
+import tempfile
+import unittest
+
+ROOT = pathlib.Path(__file__).resolve().parent.parent
+SCRIPT = ROOT / "vibeweaver" / "scripts" / "mm_probe.py"
+
+
+def load_module():
+    spec = importlib.util.spec_from_file_location("mm_probe_under_test", SCRIPT)
+    mod = importlib.util.module_from_spec(spec)
+    spec.loader.exec_module(mod)
+    return mod
+
+
+def run(*args):
+    return subprocess.run([sys.executable, str(SCRIPT), *args],
+                          capture_output=True, text=True)
+
+
+class Selftest(unittest.TestCase):
+    def test_selftest_passes(self):
+        r = run("--selftest")
+        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
+        self.assertIn("selftest PASS", r.stdout)
+
+
+class ComparativeProbe(unittest.TestCase):
+    def setUp(self):
+        self.tmp = tempfile.TemporaryDirectory()
+        self.dir = pathlib.Path(self.tmp.name)
+        self.mod = load_module()
+
+    def tearDown(self):
+        self.tmp.cleanup()
+
+    def _solution(self):
+        gt = json.loads((self.dir / "probe_compare.expected").read_text())
+        solved = [(v, s) for v in self.mod.COMPARE_VARIANTS
+                  for s in self.mod.COMPARE_SHAPES
+                  if self.mod._compare_verify(gt, v, s)]
+        self.assertEqual(len(solved), 1, solved)
+        return solved[0], gt
+
+    def test_generate_then_unique_solution_without_plaintext(self):
+        path = self.mod.generate_compare(str(self.dir))
+        self.assertTrue(pathlib.Path(path).exists())
+        _solved, gt = self._solution()
+        self.assertNotIn("variant", gt.keys())
+        self.assertNotIn("shape", gt.keys())
+        raw = (self.dir / "probe_compare.expected").read_text()
+        for name in ("moved", "covered", "color", "removed"):
+            self.assertNotIn(name, raw)
+
+    def test_check_exit_codes(self):
+        self.mod.generate_compare(str(self.dir))
+        solved, _gt = self._solution()
+        r = run("--compare-check", solved[0], solved[1], "--dir", str(self.dir))
+        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
+        wrong = next((v, s) for v in self.mod.COMPARE_VARIANTS
+                     for s in self.mod.COMPARE_SHAPES if (v, s) != solved)
+        r = run("--compare-check", wrong[0], wrong[1], "--dir", str(self.dir))
+        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
+        r = run("--compare-check", "frobnicate", "circle", "--dir", str(self.dir))
+        self.assertEqual(r.returncode, 2, r.stdout + r.stderr)
+
+    def test_all_variants_render_with_visible_diff(self):
+        for variant in self.mod.COMPARE_VARIANTS:
+            png, meta = self.mod.render_compare(variant=variant)
+            self.assertTrue(png.startswith(b"\x89PNG"), variant)
+            self.assertEqual(meta["variant"], variant)
+            self.assertGreaterEqual(meta["diff_pixels"], 80, variant)
+
+
+if __name__ == "__main__":
+    unittest.main()
diff --git a/tests/test_ui_fidelity.py b/tests/test_ui_fidelity.py
index 5dbab3a..f380d31 100644
--- a/tests/test_ui_fidelity.py
+++ b/tests/test_ui_fidelity.py
@@ -162,12 +162,48 @@ class ExitCodes(unittest.TestCase):
     def test_malformed_boxes_exits_2(self):
         with tempfile.TemporaryDirectory() as td:
             bad = pathlib.Path(td) / "bad.json"
             bad.write_text('[{"x": 0}]', encoding="utf-8")
             good = pathlib.Path(td) / "good.json"
             good.write_text("[]", encoding="utf-8")
             r = run("boxes", str(bad), str(good), "--out", td)
             self.assertEqual(r.returncode, 2, r.stdout + r.stderr)
 
 
+class RefBoxes(unittest.TestCase):
+    def _write_two_rect_image(self, mod, td):
+        w, h = 64, 40
+        img = bytearray()
+        for y in range(h):
+            for x in range(w):
+                c = (240, 240, 240)
+                if 8 <= x < 28 and 6 <= y < 18:
+                    c = (200, 60, 60)
+                if 40 <= x < 56 and 20 <= y < 30:
+                    c = (60, 60, 200)
+                img += bytes(c) + b"\xff"
+        p = pathlib.Path(td) / "ref.png"
+        mod.write_png(str(p), w, h, bytes(img))
+        return p
+
+    def test_cli_extracts_regions_with_preview(self):
+        with tempfile.TemporaryDirectory() as td:
+            mod = load_module()
+            p = self._write_two_rect_image(mod, td)
+            r = run("refboxes", str(p), "--out", td, "--name", "t")
+            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
+            regions = json.loads(
+                (pathlib.Path(td) / "ui-refboxes-t.json").read_text())
+            self.assertEqual([(x["x"], x["y"], x["w"], x["h"]) for x in regions],
+                             [(8, 6, 20, 12), (40, 20, 16, 10)])
+            self.assertTrue((pathlib.Path(td) / "ui-refboxes-t.png").exists())
+
+    def test_bad_bg_exits_2(self):
+        with tempfile.TemporaryDirectory() as td:
+            mod = load_module()
+            p = self._write_two_rect_image(mod, td)
+            r = run("refboxes", str(p), "--out", td, "--bg", "zz")
+            self.assertEqual(r.returncode, 2, r.stdout + r.stderr)
+
+
 if __name__ == "__main__":
     unittest.main()
