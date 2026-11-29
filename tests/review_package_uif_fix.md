# Scoped re-review — uifidelity fix round | dev 26a98a8..e73133d | repo 51e03ee..ab68d80

## dev fix log
e73133d fix(review): exit-2 contract, bat count + guard, occlusion semantics, cluster union-find + truncation fields, boxes fallback guard; AA/chroma differential pins (unittest 38)
480d5cf wip: review package

## dev fix diff --stat
 APPENDIX.md            |  49 +++++++++++-----
 TESTING_PROTOCOLS.md   |   9 +--
 install.bat            |   2 +-
 scripts/ui_fidelity.py | 156 +++++++++++++++++++++++++++++++++++++------------
 4 files changed, 160 insertions(+), 56 deletions(-)

## OPEN FINDINGS (verify each: ADDRESSED / NOT ADDRESSED)
F1 [Important/Bugs] exit 2 unreachable for IO/malformed input (traceback, exit 1). Fix: except (ValueError, OSError, KeyError) + threshold validation.
F2 [Important/Compliance] install.bat printed 16 while installing 17 (repeat of a prior reviewed defect). Fix: 17 + verify_skill count guards (sh "+N" == len(INSTALLED_SCRIPTS); bat "Files installed: 17").
F3 [Important/Bugs] §A12 BOX_DUMP_JS counted elements BENEATH el as occluders; below-fold sampling blind. Fix: only nodes preceding el count; scrollIntoView + viewport clamp + scroll restore.
F4 [Important/Bugs] cluster_pixels restart-per-merge O(k^3) blowup (3000 comps >120s). Fix: union-find rounds (no restart), merge_cap=1024, total_clusters/clusters_truncated fields.
F5 [Important/Bugs] boxes ordinal fallback could mis-pair with duplicate names. Fix: fallback requires duplicate-free + disjoint name sets; unnamed dumps get synthesized positional names.
F6 [Important/Compliance] protocol told agents to cite a glob `tests/ui-diff-*.png` that the completion gate checks literally -> trap. Fix: wording now says "cite the concrete generated files by name; never cite a glob".
F7 [Minor/Bugs] selftest lacked the dimension case acceptance named; house tests couldn't discriminate AA/i-q breakage. Fix: selftest 17->19 (dimension contract); repo DifferentialVsUpstream pins vs pixelmatch@5.3.0 (AA 0/84, chroma 144/0, mixed 12/84) + ExitCodes tests; unittest 32->38.
Accepted-with-doc (no code change unless you object): gray rounding +-1 documented (browser Uint8ClampedArray convention); allow-overlap splits on the LAST colon; full_page default caveat added to APPENDIX notes.

## FULL DIFF — dev fixes
diff --git a/APPENDIX.md b/APPENDIX.md
index e1eef75..3019406 100644
--- a/APPENDIX.md
+++ b/APPENDIX.md
@@ -941,63 +941,86 @@ def capture(url, out_png, out_json=None, selectors=None, full_page=True):
         if selectors and out_json:
             boxes = page.evaluate(BOX_DUMP_JS, selectors)
             with open(out_json, "w") as f:
                 json.dump(boxes, f, indent=1)
         page.screenshot(path=out_png, full_page=full_page,
                         animations="disabled", caret="hide")
         b.close()
 ```
 
 `BOX_DUMP_JS` — pass as the `page.evaluate` string; emits per-element boxes
-plus `occluded_by` (elementsFromPoint sampling at 3 points):
+plus `occluded_by` (elementsFromPoint sampling at 3 points, topmost-first
+order respected: only nodes painted ABOVE the element count — an element
+that is itself covered first, or only has ancestors behind it, is not
+occluded). Off-screen elements are scrolled into view for the sample and
+the original scroll is restored:
 
 ```javascript
 (selectors) => {
   const out = [];
+  const oldX = scrollX, oldY = scrollY;
+  const describe = (n) => n.id ? "#" + n.id
+      : n.className ? "." + String(n.className).trim().split(/\s+/)[0]
+      : n.tagName.toLowerCase();
+  const clamp = (v, hi) => Math.max(0, Math.min(hi - 1, v));
   for (const sel of selectors) {
     document.querySelectorAll(sel).forEach((el, i) => {
-      const r = el.getBoundingClientRect();
+      let r = el.getBoundingClientRect();
+      if (r.top < 0 || r.bottom > innerHeight ||
+          r.left < 0 || r.right > innerWidth) {
+        el.scrollIntoView({ block: "nearest", inline: "nearest" });
+        r = el.getBoundingClientRect();
+      }
       const name = sel + (i ? "[" + i + "]" : "");
       const pts = [[r.x + r.width / 2, r.y + r.height / 2], [r.x + 2, r.y + 2],
-                   [r.x + r.width - 2, r.y + r.height - 2]];
+                   [r.x + r.width - 2, r.y + r.height - 2]]
+                  .map(([x, y]) => [clamp(x, innerWidth), clamp(y, innerHeight)]);
       const occ = new Set();
       for (const [x, y] of pts) {
         for (const n of (document.elementsFromPoint(x, y) || [])) {
-          if (n === el || el.contains(n) || n.contains(el)) continue;
-          occ.add(n.id ? "#" + n.id
-                  : n.className ? "." + String(n.className).trim().split(/\s+/)[0]
-                  : n.tagName.toLowerCase());
+          if (n === el || el.contains(n)) break;  // el reached first: not occluded here
+          if (n.contains(el)) continue;           // ancestor paints behind el
+          occ.add(describe(n));                   // topmost node painted ABOVE el
           break;
         }
       }
       out.push({ name, x: +r.x.toFixed(2), y: +r.y.toFixed(2),
                  w: +r.width.toFixed(2), h: +r.height.toFixed(2),
                  occluded_by: [...occ] });
     });
   }
+  scrollTo(oldX, oldY);
   return out;
 }
 ```
 
 Reference is an image (design mock, screenshot): skip the REF dump; use the
 reference crop's regions as the ref box list (T1) and the image as REF.png (T2).
 
 ### T1/T2 — measure, then cite
 
 ```bash
 python3 scripts/ui_fidelity.py boxes tests/ref_boxes.json tests/cand_boxes.json \
     --out tests --tol-px 2 --allow-overlap ".card:.card-badge"   # exit 1 -> fix
 python3 scripts/ui_fidelity.py diff tests/ref.png tests/cand.png \
     --out tests --max-diff-percent 1                             # exit 1/3 -> fix
 ```
 
-Evidence: `tests/ui-diff-*.png` + `ui-boxes-*.json` cited in
-`tests/verification_log.md` (assert group 3 checks cited PNGs exist);
-failures iterate under §A4.1 with the cluster/Δ row quoted in the `diagnosis:`.
+Evidence: cite the concrete generated files by name (e.g.
+`tests/ui-diff-login.png`, `tests/ui-boxes-login.json`) in
+`tests/verification_log.md` — the assert script's cited-evidence group
+checks any PNG path you name there (never cite a glob: it is checked
+literally and would fail). Failures iterate under §A4.1 with the cluster/Δ
+row quoted in the `diagnosis:`.
 
 **Notes.** Both sides MUST be captured by the same browser/OS/DPR in one
 session — cross-machine captures differ in font rasterization (calibrate
 thresholds; never hide flake behind them). Mask time-varying regions
 (timestamps, ads, carousels) identically on both sides; canvas/video pixels
-are comparable only at a pinned frame. `--threshold` is the per-pixel YIQ
-tolerance (pixelmatch semantics, default 0.1); `--max-diff-percent` is the
-image-level budget — both are user-owned acceptance thresholds.
+are comparable only at a pinned frame. The `full_page=True` default fits
+whole-page clones; for a fixed-size design mock use a viewport-sized
+capture (or a matching crop) on BOTH sides — mixing a mock with a taller
+full-page shot is a size mismatch (exit 3, and a failure by design even
+with `--allow-dim-mismatch`), not a diff to tune away. `--threshold` is the
+per-pixel YIQ tolerance (pixelmatch semantics, default 0.1);
+`--max-diff-percent` is the image-level budget — both are user-owned
+acceptance thresholds.
diff --git a/TESTING_PROTOCOLS.md b/TESTING_PROTOCOLS.md
index 56665eb..0681211 100644
--- a/TESTING_PROTOCOLS.md
+++ b/TESTING_PROTOCOLS.md
@@ -344,24 +344,25 @@ T1/T2: a VLM verdict never certifies geometry.
   crops instead.
 - **T2 — pixel (instrument).** Same-condition screenshots →
   `python3 scripts/ui_fidelity.py diff REF.png CAND.png --out tests
   --max-diff-percent <user threshold>` — pixelmatch v5.3.0 math (YIQ + AA
   detection), diff image + cluster list for diagnosis. Exit 3 (size
   mismatch) is itself a fidelity failure.
 - **T3 — semantics (§A4.1.1 as-is).** The VLM grades semantic criteria and
   MAY use T1/T2 clusters to localize; it never overrides T1/T2.
 
 **Loop + evidence:** failures iterate under §A4.1 (cap=5 / stall=3× —
-`diagnosis:` cites the cluster/Δ row). Cite `tests/ui-diff-*.png` +
-`ui-boxes-*.json` in `tests/verification_log.md` (assert group 3 checks
-cited PNGs). Thresholds are user-owned criteria; in AUTO derive conservative
-defaults + ADR. Skip only when no criterion names fidelity — state it.
+`diagnosis:` cites the cluster/Δ row). Cite the concrete generated files by
+name in `tests/verification_log.md` (the cited-evidence group checks named
+PNG paths; never cite a glob — it is checked literally). Thresholds are
+user-owned criteria; in AUTO derive conservative defaults + ADR. Skip only
+when no criterion names fidelity — state it.
 
 ---
 
 ## A4.6 Systematic Debugging — Four Phases ★
 
 **No fixes without root-cause investigation first.** For ANY bug-fix task,
 your narration MUST include a `## Root Cause Investigation (A4.6)` heading
 BEFORE the implementation step — even when the user has already named the
 cause — confirming root cause + reproduction + recent-changes + multi-layer
 boundary diagnostics. Complete each phase before the next.
diff --git a/install.bat b/install.bat
index adad5e2..e79a923 100644
--- a/install.bat
+++ b/install.bat
@@ -38,15 +38,15 @@ if not exist "%USERPROFILE%\.config\opencode\plugins" (
 )
 for %%P in (vibeweaver-gate.js vibeweaver-audit.js) do (
     if exist "%SCRIPT_DIR%%%P" (
         copy /y "%SCRIPT_DIR%%%P" "%USERPROFILE%\.config\opencode\plugins\%%P" >nul
         echo [OK] Installed plugin: %%P
     )
 )
 
 echo.
 echo [OK] vibeweaver skill installed to: %SKILLS_DIR%\
-echo      Files installed: 16
+echo      Files installed: 17
 echo      Plugins installed to: %USERPROFILE%\.config\opencode\plugins\
 echo      Restart OpenCode to activate.
 
 endlocal
diff --git a/scripts/ui_fidelity.py b/scripts/ui_fidelity.py
index baf45f4..f22b087 100644
--- a/scripts/ui_fidelity.py
+++ b/scripts/ui_fidelity.py
@@ -12,42 +12,51 @@ acceptance criteria name pixel/geometry fidelity (TESTING_PROTOCOLS.md
   boxes  REF.json CAND.json — per-element bounding-box deltas (size/position),
          overlap detection (non-containment intersections), and occlusion
          verdicts (elements whose `occluded_by` list from the capture snippet
          is non-empty).
 
 Analysis is instrumental: deterministic, offline, no model/network/deps.
 Capture (Playwright at a fixed viewport/DPR, animations frozen, fonts
 awaited, caret hidden — APPENDIX.md §A12) happens in the project's own test
 code; this script only scores the captured artifacts.
 
-Exit codes (both subcommands): 0 = pass · 1 = fail (diff/tolerance/overlap)
-· 2 = usage/IO error · 3 = image size mismatch (diff only; refused unless
---allow-dim-mismatch, which then compares the common crop and still reports
-the mismatch).
+Exit codes (both subcommands): 0 = pass · 1 = fail (diff/tolerance/overlap; a
+size mismatch stays a fail even after --allow-dim-mismatch) · 2 = usage/IO
+error (bad flags, missing/unreadable files, malformed dumps) · 3 = image size
+mismatch refused (diff only; --allow-dim-mismatch compares the common crop
+and still reports the mismatch as a failure).
 
 JSON schemas (version 1):
   diff:  {"version":1,"kind":"pixel-diff","ref","cand","width","height",
           "diff_pixels","total_pixels","diff_percent","max_diff_percent",
           "threshold","aa":bool,"pass":bool,
           "dimensions":{"ref":[w,h],"cand":[w,h],"mismatch":bool},
-          "aa_pixels","clusters":[{"x","y","w","h","pixels"}],"diff_image"}
+          "aa_pixels","clusters":[{"x","y","w","h","pixels"}],
+          "total_clusters","clusters_truncated","diff_image"}
+          ("clusters" holds the top 50; total_clusters/clusters_truncated
+          keep the truncation visible; "diff_image"/"aa_pixels"/"clusters"
+          are null/empty when the size mismatch is refused)
   boxes: {"version":1,"kind":"boxes","pass","tolerance_px",
           "elements":[{"name","ref":[x,y,w,h],"cand":[x,y,w,h],"dx","dy",
                        "dw","dh","status","occluded_by"}],
           "missing_in_cand":[...],"extra_in_cand":[...],
           "overlaps":[{"a","b","x","y","w","h","area"}]}
   status: ok | moved | resized | moved+resized | occluded | missing_in_cand
           | extra_in_cand
 
 --selftest runs in-memory synthetic checks (PNG codec roundtrip, known
 diff count/cluster, threshold behavior, dimension handling, box delta and
 overlap logic) and prints PASS/FAIL — no project files touched.
+
+Gray output rounding follows the browser Uint8ClampedArray convention (±1
+vs the Node CLI's Buffer truncation on unchanged pixels only; counts and
+classification are identical).
 """
 
 import argparse
 import json
 import os
 import struct
 import sys
 import tempfile
 import zlib
 
@@ -299,23 +308,29 @@ def diff_images(img1, img2, width, height, threshold=0.1, include_aa=False,
             elif draw:
                 out[pos:pos + 4] = _gray_pixel(img1, pos)
     return diff, (bytes(out) if draw else None), aa_count, points
 
 
 # ==========================================================================
 # Diff clustering
 # ==========================================================================
 
 
-def cluster_pixels(points, gap=4, max_clusters=50):
-    """8-connected components over diff pixels, then merge bounding boxes
-    within `gap` px. Returns [{"x","y","w","h","pixels"}] sorted by size."""
+def cluster_pixels(points, gap=4, max_clusters=50, merge_cap=1024):
+    """8-connected components over diff pixels, then merge component
+    bounding boxes within `gap` px (union-find rounds; merging is skipped
+    above `merge_cap` components to keep worst-case runtime bounded).
+
+    Returns (clusters, total) — `clusters` holds the top `max_clusters` by
+    pixel count; `total` is the true count (report `clusters_truncated`
+    when len(clusters) < total — never present a truncated list as
+    complete)."""
     remaining = set(points)
     raw = []
     while remaining:
         seed = remaining.pop()
         stack = [seed]
         minx = maxx = seed[0]
         miny = maxy = seed[1]
         n = 1
         while stack:
             x, y = stack.pop()
@@ -324,120 +339,159 @@ def cluster_pixels(points, gap=4, max_clusters=50):
                     q = (x + dx, y + dy)
                     if q in remaining:
                         remaining.remove(q)
                         stack.append(q)
                         n += 1
                         minx = min(minx, q[0])
                         maxx = max(maxx, q[0])
                         miny = min(miny, q[1])
                         maxy = max(maxy, q[1])
         raw.append([minx, miny, maxx, maxy, n])
+    total = len(raw)
 
     def gap_between(a, b):
         dx = max(0, max(a[0], b[0]) - min(a[2], b[2]) - 1)
         dy = max(0, max(a[1], b[1]) - min(a[3], b[3]) - 1)
         return max(dx, dy)
 
-    merged = True
-    while merged and len(raw) > 1:
-        merged = False
-        for i in range(len(raw)):
-            for j in range(i + 1, len(raw)):
-                if gap_between(raw[i], raw[j]) <= gap:
-                    a, b = raw[i], raw[j]
-                    raw[i] = [min(a[0], b[0]), min(a[1], b[1]),
-                              max(a[2], b[2]), max(a[3], b[3]), a[4] + b[4]]
-                    raw.pop(j)
-                    merged = True
-                    break
-            if merged:
+    if 1 < len(raw) <= merge_cap:
+        parent = list(range(len(raw)))
+        bbox = [list(c) for c in raw]
+
+        def find(i):
+            while parent[i] != i:
+                parent[i] = parent[parent[i]]
+                i = parent[i]
+            return i
+
+        while True:
+            merged = False
+            roots = sorted({find(i) for i in range(len(raw))})
+            for ii in range(len(roots)):
+                for jj in range(ii + 1, len(roots)):
+                    a, b = find(roots[ii]), find(roots[jj])
+                    if a == b:
+                        continue
+                    if gap_between(bbox[a], bbox[b]) <= gap:
+                        parent[b] = a
+                        ab, bb = bbox[a], bbox[b]
+                        bbox[a] = [min(ab[0], bb[0]), min(ab[1], bb[1]),
+                                   max(ab[2], bb[2]), max(ab[3], bb[3]),
+                                   ab[4] + bb[4]]
+                        merged = True
+            if not merged:
                 break
+        raw = [bbox[i] for i in range(len(raw)) if parent[i] == i]
+
     raw.sort(key=lambda c: -c[4])
-    return [{"x": c[0], "y": c[1], "w": c[2] - c[0] + 1, "h": c[3] - c[1] + 1,
-             "pixels": c[4]} for c in raw[:max_clusters]]
+    clusters = [{"x": c[0], "y": c[1], "w": c[2] - c[0] + 1,
+                 "h": c[3] - c[1] + 1, "pixels": c[4]}
+                for c in raw[:max_clusters]]
+    return clusters, total
 
 
 # ==========================================================================
 # diff subcommand
 # ==========================================================================
 
 
 def run_diff(ref_path, cand_path, out_dir, name, threshold, max_diff_percent,
              include_aa, allow_dim_mismatch):
     w1, h1, img1 = read_png(ref_path)
     w2, h2, img2 = read_png(cand_path)
     dim_mismatch = (w1, h1) != (w2, h2)
     if dim_mismatch and not allow_dim_mismatch:
         report = {
             "version": 1, "kind": "pixel-diff", "ref": ref_path, "cand": cand_path,
             "width": w1, "height": h1, "diff_pixels": None, "total_pixels": w1 * h1,
             "diff_percent": None, "max_diff_percent": max_diff_percent,
             "threshold": threshold, "aa": not include_aa, "pass": False,
             "dimensions": {"ref": [w1, h1], "cand": [w2, h2], "mismatch": True},
-            "aa_pixels": None, "clusters": [], "diff_image": None,
+            "aa_pixels": None, "clusters": [], "total_clusters": 0,
+            "clusters_truncated": False, "diff_image": None,
         }
         _write_reports(out_dir, name, report, None)
         print(f"[ui_fidelity] diff: size mismatch {w1}x{h1} vs {w2}x{h2} — "
               f"refused (allow with --allow-dim-mismatch)")
         return 3
     w, h = min(w1, w2), min(h1, h2)
     if dim_mismatch:
         img1 = crop_rgba(img1, w1, h1, w, h)
         img2 = crop_rgba(img2, w2, h2, w, h)
     diff_px, out_rgba, aa_px, points = diff_images(
         img1, img2, w, h, threshold=threshold, include_aa=include_aa, draw=True)
     total = w * h
     pct = diff_px / total * 100.0 if total else 0.0
-    clusters = cluster_pixels(points) if points else []
+    clusters, total_clusters = cluster_pixels(points) if points else ([], 0)
     passed = (pct <= max_diff_percent) and not dim_mismatch
     report = {
         "version": 1, "kind": "pixel-diff", "ref": ref_path, "cand": cand_path,
         "width": w, "height": h, "diff_pixels": diff_px, "total_pixels": total,
         "diff_percent": round(pct, 4), "max_diff_percent": max_diff_percent,
         "threshold": threshold, "aa": not include_aa, "pass": passed,
         "dimensions": {"ref": [w1, h1], "cand": [w2, h2], "mismatch": dim_mismatch},
         "aa_pixels": aa_px, "clusters": clusters,
+        "total_clusters": total_clusters,
+        "clusters_truncated": len(clusters) < total_clusters,
         "diff_image": f"ui-diff-{name}.png",
     }
     _write_reports(out_dir, name, report, out_rgba, (w, h))
     verdict = "PASS" if passed else "FAIL"
     print(f"[ui_fidelity] diff: {diff_px}/{total} px ({pct:.4f}%) | "
-          f"max {max_diff_percent:.4f}% | clusters {len(clusters)} | aa {aa_px} | "
-          f"sizes {w1}x{h1} vs {w2}x{h2} | {verdict}")
+          f"max {max_diff_percent:.4f}% | clusters {len(clusters)}/{total_clusters} "
+          f"| aa {aa_px} | sizes {w1}x{h1} vs {w2}x{h2} | {verdict}")
     for c in clusters[:10]:
         print(f"  cluster: x={c['x']} y={c['y']} w={c['w']} h={c['h']} px={c['pixels']}")
     return 0 if passed else 1
 
 
 # ==========================================================================
 # boxes subcommand
 # ==========================================================================
 
 
 def _contains(outer, inner, tol=0.0):
     ox, oy, ow, oh = outer
     ix, iy, iw, ih = inner
     return (ox - tol <= ix and oy - tol <= iy
             and ox + ow + tol >= ix + iw and oy + oh + tol >= iy + ih)
 
 
+def _synthesize_names(elements):
+    """Name-less dumps (e.g. positional crops) get stable positional names so
+    keyed matching works; explicit names are never overloaded."""
+    if all(not e.get("name") for e in elements):
+        return [dict(e, name=f"elem#{i}") for i, e in enumerate(elements)]
+    return elements
+
+
 def boxes_report(ref, cand, tol_px, allow_overlap=(), allow_occluded=()):
     """ref/cand: lists of {"name","x","y","w","h"[,"occluded_by"]}.
     Returns the boxes report dict (without IO)."""
+    ref = _synthesize_names(ref)
+    cand = _synthesize_names(cand)
+    ref_names = [e["name"] for e in ref]
+    cand_names = [e["name"] for e in cand]
+    dup_names = (len(set(ref_names)) != len(ref_names)
+                 or len(set(cand_names)) != len(cand_names))
     ref_by = {e["name"]: e for e in ref}
     cand_by = {e["name"]: e for e in cand}
     elements = []
-    missing = [e["name"] for e in ref if e["name"] not in cand_by]
-    extra = [e["name"] for e in cand if e["name"] not in ref_by]
-
-    # ordinal fallback for unnamed dumps
-    if missing and extra and len(ref) == len(cand):
+    missing = [n for n in ref_names if n not in cand_by]
+    extra = [n for n in cand_names if n not in ref_by]
+
+    # ordinal fallback: ONE side uses a different selector vocabulary (equal
+    # length, disjoint, duplicate-free) — pair positionally. Duplicate names
+    # or overlapping sets disable it: a wrong pairing reported as clean is
+    # worse than reporting missing/extra.
+    if (not dup_names) and missing and extra and len(ref) == len(cand) \
+            and not (set(ref_names) & set(cand_names)):
         for r_el, c_el in zip(ref, cand):
             if r_el["name"] in missing and c_el["name"] in extra:
                 missing.remove(r_el["name"])
                 extra.remove(c_el["name"])
                 cand_by[r_el["name"]] = c_el
 
     for r_el in ref:
         name = r_el["name"]
         c_el = cand_by.get(name)
         if c_el is None:
@@ -465,21 +519,25 @@ def boxes_report(ref, cand, tol_px, allow_overlap=(), allow_occluded=()):
             "status": "+".join(flags) if flags else "ok", "occluded_by": occl,
         })
     for name in extra:
         c_el = cand_by[name]
         elements.append({"name": name, "ref": None, "cand": _rect(c_el),
                          "dx": None, "dy": None, "dw": None, "dh": None,
                          "status": "extra_in_cand", "occluded_by": []})
 
     # overlap detection among candidate boxes (non-containment intersections)
     overlaps = []
-    allow_pairs = {tuple(sorted(p.split(":", 1))) for p in allow_overlap}
+    allow_pairs = set()
+    for p in allow_overlap:
+        a, sep, b = p.rpartition(":")
+        if sep:  # split on the LAST colon: selector names may contain ':'
+            allow_pairs.add(tuple(sorted((a, b))))
     rects = [(e["name"], _rect(e)) for e in cand]
     for i in range(len(rects)):
         for j in range(i + 1, len(rects)):
             (na, ra), (nb, rb) = rects[i], rects[j]
             if tuple(sorted((na, nb))) in allow_pairs:
                 continue
             ix = max(ra[0], rb[0])
             iy = max(ra[1], rb[1])
             ix2 = min(ra[0] + ra[2], rb[0] + rb[2])
             iy2 = min(ra[1] + ra[3], rb[1] + rb[3])
@@ -504,20 +562,26 @@ def _rect(e):
     return [round(e["x"], 2), round(e["y"], 2), round(e["w"], 2), round(e["h"], 2)]
 
 
 def run_boxes(ref_path, cand_path, out_dir, name, tol_px, allow_overlap, allow_occluded):
     with open(ref_path) as f:
         ref = json.load(f)
     with open(cand_path) as f:
         cand = json.load(f)
     if not isinstance(ref, list) or not isinstance(cand, list):
         raise ValueError("boxes inputs must be JSON arrays of element objects")
+    for label, lst in (("ref", ref), ("cand", cand)):
+        for e in lst:
+            if not isinstance(e, dict) or not all(
+                    k in e for k in ("name", "x", "y", "w", "h")):
+                raise ValueError(
+                    f"{label} element missing name/x/y/w/h: {e!r}")
     report = boxes_report(ref, cand, tol_px, allow_overlap, allow_occluded)
     os.makedirs(out_dir, exist_ok=True)
     with open(os.path.join(out_dir, f"ui-boxes-{name}.json"), "w") as f:
         json.dump(report, f, indent=1)
     with open(os.path.join(out_dir, f"ui-boxes-{name}.md"), "w") as f:
         f.write("| element | status | dx | dy | dw | dh |\n|---|---|---|---|---|---|\n")
         for e in report["elements"]:
             f.write(f"| {e['name']} | {e['status']} | {e['dx']} | {e['dy']} "
                     f"| {e['dw']} | {e['dh']} |\n")
     verdict = "PASS" if report["pass"] else "FAIL"
@@ -575,36 +639,38 @@ def selftest():
     for _i in range(bw * bh):
         base += bytes((200, 200, 200, 255))
     cand = bytearray(base)
     for y in range(10, 14):
         for x in range(10, 16):
             o = (y * bw + x) * 4
             cand[o:o + 4] = bytes((0, 0, 0, 255))
     base_b, cand_b = bytes(base), bytes(cand)
     d, _out, aa, pts = diff_images(base_b, cand_b, bw, bh, 0.1, False, draw=False)
     ok(d == 24 and aa == 0, f"block change -> exactly 24 diff px (got {d}, aa {aa})")
-    cl = cluster_pixels(pts)
-    ok(len(cl) == 1 and cl[0] == {"x": 10, "y": 10, "w": 6, "h": 4, "pixels": 24},
-       f"single cluster (10,10,6,4,24) (got {cl})")
+    cl, cl_total = cluster_pixels(pts)
+    ok(cl_total == 1 and len(cl) == 1
+       and cl[0] == {"x": 10, "y": 10, "w": 6, "h": 4, "pixels": 24},
+       f"single cluster (10,10,6,4,24) (got {cl}, total {cl_total})")
 
     # 4. two separated blocks -> 2 clusters
     cand2 = bytearray(base)
     for y in range(2, 4):
         for x in range(2, 5):
             o = (y * bw + x) * 4
             cand2[o:o + 4] = bytes((0, 0, 0, 255))
     for y in range(20, 22):
         for x in range(30, 33):
             o = (y * bw + x) * 4
             cand2[o:o + 4] = bytes((0, 0, 0, 255))
     d2, _o, _a, pts2 = diff_images(base_b, bytes(cand2), bw, bh, 0.1, False, draw=False)
-    ok(d2 == 12 and len(cluster_pixels(pts2)) == 2, "two blocks -> 2 clusters")
+    cl2, tot2 = cluster_pixels(pts2)
+    ok(d2 == 12 and len(cl2) == 2 and tot2 == 2, "two blocks -> 2 clusters")
 
     # 5. threshold behavior: tiny 2/255 shift is below t=0.1, 40/255 above
     shift2 = bytearray(base)
     for i in range(bw * bh):
         shift2[i * 4] = shift2[i * 4 + 1] = shift2[i * 4 + 2] = 202
     d3, _o, _a, _p = diff_images(base_b, bytes(shift2), bw, bh, 0.1, False, draw=False)
     ok(d3 == 0, f"2/255 shift below threshold (got {d3})")
     shift40 = bytearray(base)
     for i in range(bw * bh):
         shift40[i * 4] = shift40[i * 4 + 1] = shift40[i * 4 + 2] = 240
@@ -651,20 +717,30 @@ def selftest():
        f"boxes: sibling intersection -> overlap area 100 (got {rep_o['overlaps']})")
     ok(boxes_report(o1, o1, 2, allow_overlap=("a:b",))["pass"],
        "boxes: allow_overlap suppresses the pair")
 
     # 8. crop helper
     cw, ch = 20, 10
     crop = crop_rgba(bytes(base), bw, bh, cw, ch)
     ok(len(crop) == cw * ch * 4 and crop[:4] == bytes((200, 200, 200, 255)),
        "crop helper")
 
+    # 9. CLI contract: dimension refusal (3) + allow-dim compares crop (1)
+    p_full = os.path.join(tmp, "full.png")
+    p_half = os.path.join(tmp, "half.png")
+    write_png(p_full, bw, bh, base_b)
+    write_png(p_half, bw, bh // 2, base_b[: bw * (bh // 2) * 4])
+    rc = run_diff(p_full, p_half, tmp, "dim", 0.1, 1.0, False, False)
+    ok(rc == 3, f"dimension mismatch refused -> exit 3 (got {rc})")
+    rc2 = run_diff(p_full, p_half, tmp, "dim2", 0.1, 1.0, False, True)
+    ok(rc2 == 1, f"allow-dim compares crop yet still fails -> exit 1 (got {rc2})")
+
     if fails:
         for m in fails:
             print("SELFTEST FAIL: " + m)
         print(f"selftest: {checks - len(fails)}/{checks} checks passed")
         return 1
     print(f"selftest PASS: {checks} checks")
     return 0
 
 
 # ==========================================================================
@@ -700,28 +776,32 @@ def main():
     b.add_argument("--allow-overlap", default="",
                    help="comma list a:b of expected overlaps")
     b.add_argument("--allow-occluded", default="",
                    help="comma list of element names allowed to be occluded")
 
     args = ap.parse_args()
     try:
         if args.selftest:
             return selftest()
         if args.cmd == "diff":
+            if not 0.0 <= args.threshold <= 1.0 or args.max_diff_percent < 0:
+                print("[ui_fidelity] error: --threshold must be within 0..1 "
+                      "and --max-diff-percent >= 0", file=sys.stderr)
+                return 2
             name = args.name or os.path.splitext(os.path.basename(args.cand))[0]
             return run_diff(args.ref, args.cand, args.out, name,
                             args.threshold, args.max_diff_percent,
                             args.no_aa, args.allow_dim_mismatch)
         if args.cmd == "boxes":
             name = args.name or os.path.splitext(os.path.basename(args.cand))[0]
             return run_boxes(args.ref, args.cand, args.out, name, args.tol_px,
                              tuple(p for p in args.allow_overlap.split(",") if p),
                              tuple(p for p in args.allow_occluded.split(",") if p))
         ap.print_help()
         return 2
-    except ValueError as e:
+    except (ValueError, OSError, KeyError) as e:
         print(f"[ui_fidelity] error: {e}", file=sys.stderr)
         return 2
 
 
 if __name__ == "__main__":
     sys.exit(main())

## FULL DIFF — repo-only
diff --git a/tests/test_ui_fidelity.py b/tests/test_ui_fidelity.py
index 65efb3f..5dbab3a 100644
--- a/tests/test_ui_fidelity.py
+++ b/tests/test_ui_fidelity.py
@@ -108,12 +108,66 @@ class Boxes(unittest.TestCase):
                {"name": "y", "x": 5, "y": 5, "w": 10, "h": 10}]
         rep2 = mod.boxes_report(sib, sib, 2)
         self.assertEqual(len(rep2["overlaps"]), 1)
         nested = [{"name": "x", "x": 0, "y": 0, "w": 10, "h": 10},
                   {"name": "z", "x": 2, "y": 2, "w": 3, "h": 3}]
         rep3 = mod.boxes_report(nested, nested, 2)
         self.assertEqual(len(rep3["overlaps"]), 0)
         self.assertTrue(rep3["pass"])
 
 
+FIX = ROOT / "tests" / "fixtures" / "uif_fidelity"
+
+
+class DifferentialVsUpstream(unittest.TestCase):
+    """Pinned against pixelmatch@5.3.0 (node + pngjs) run on the identical
+    fixture PNGs — exercises the anti-aliasing path and the chromatic (i/q)
+    channels with real numbers, so a broken AA/i/q implementation cannot
+    pass the suite. Pinned 2026-10-14: aa=(0,84), chroma=(144,0), mixed=(12,84)."""
+
+    def _diff(self, ref, cand):
+        mod = load_module()
+        w1, h1, img1 = mod.read_png(str(FIX / ref))
+        w2, h2, img2 = mod.read_png(str(FIX / cand))
+        self.assertEqual((w1, h1), (w2, h2))
+        d, _out, aa, _pts = mod.diff_images(img1, img2, w1, h1,
+                                            threshold=0.1, include_aa=False,
+                                            draw=False)
+        return d, aa
+
+    def test_aa_pair_matches_upstream(self):
+        self.assertEqual(self._diff("aa_ref.png", "aa_cand.png"), (0, 84))
+
+    def test_chroma_pair_matches_upstream(self):
+        self.assertEqual(self._diff("chroma_ref.png", "chroma_cand.png"), (144, 0))
+
+    def test_mixed_pair_matches_upstream(self):
+        self.assertEqual(self._diff("mixed_ref.png", "mixed_cand.png"), (12, 84))
+
+
+class ExitCodes(unittest.TestCase):
+    def test_missing_file_exits_2(self):
+        with tempfile.TemporaryDirectory() as td:
+            r = run("diff", "/nonexistent/ref.png", "/nonexistent/cand.png",
+                    "--out", td)
+            self.assertEqual(r.returncode, 2, r.stdout + r.stderr)
+
+    def test_bad_threshold_exits_2(self):
+        with tempfile.TemporaryDirectory() as td:
+            mod = load_module()
+            p = pathlib.Path(td) / "x.png"
+            mod.write_png(str(p), 4, 4, bytes((9, 9, 9, 255)) * 16)
+            r = run("diff", str(p), str(p), "--out", td, "--threshold", "1.5")
+            self.assertEqual(r.returncode, 2, r.stdout + r.stderr)
+
+    def test_malformed_boxes_exits_2(self):
+        with tempfile.TemporaryDirectory() as td:
+            bad = pathlib.Path(td) / "bad.json"
+            bad.write_text('[{"x": 0}]', encoding="utf-8")
+            good = pathlib.Path(td) / "good.json"
+            good.write_text("[]", encoding="utf-8")
+            r = run("boxes", str(bad), str(good), "--out", td)
+            self.assertEqual(r.returncode, 2, r.stdout + r.stderr)
+
+
 if __name__ == "__main__":
     unittest.main()
diff --git a/verify_skill.py b/verify_skill.py
index e464beb..201ffbd 100644
--- a/verify_skill.py
+++ b/verify_skill.py
@@ -40,20 +40,25 @@ PAYLOAD_FILES = [
     "scripts/audit_selftest.mjs", "scripts/mutation_sweep.mjs",
     "scripts/mm_probe.py", "scripts/backlog_check.py", "scripts/scan_secrets.py",
     "scripts/ui_fidelity.py",
     "vibeweaver-gate.js", "vibeweaver-audit.js", "install.sh", "install.bat",
 ]
 INSTALLED_DOCS = [
     "SKILL.md", "COMPLETION_GATE.md", "CODING_PRINCIPLES.md", "ENGINEERING_STD.md",
     "REFERENCE.md", "APPENDIX.md", "MEMORY_TEMPLATES.md", "MEMORY_RULES.md",
     "TESTING_PROTOCOLS.md", "WORKFLOWS_EXTENDED.md", "VERIFICATION_UPGRADES.md",
 ]
+INSTALLED_SCRIPTS = [
+    "scripts/assert_artifacts.py", "scripts/vibeweaver-audit-core.js",
+    "scripts/mm_probe.py", "scripts/backlog_check.py", "scripts/scan_secrets.py",
+    "scripts/ui_fidelity.py",
+]
 JS_PAYLOAD = [
     "vibeweaver-gate.js", "vibeweaver-audit.js", "scripts/vibeweaver-audit-core.js",
     "scripts/audit_selftest.mjs", "scripts/mutation_sweep.mjs",
 ]
 SOFT_BUDGET = 1400
 HARD_BUDGET = 1600
 
 
 def fail(msg):
     FAILS.append(msg)
@@ -184,20 +189,33 @@ def main():
         if doc not in bat:
             fail("install.bat does not install %s" % doc)
     if "scripts\\assert_artifacts.py" not in bat:
         fail("install.bat does not install scripts\\assert_artifacts.py")
     if "scripts\\backlog_check.py" not in bat:
         fail("install.bat does not install scripts\\backlog_check.py")
     if "scripts\\scan_secrets.py" not in bat:
         fail("install.bat does not install scripts\\scan_secrets.py")
     if "scripts\\ui_fidelity.py" not in bat:
         fail("install.bat does not install scripts\\ui_fidelity.py")
+    # every installed script: cp-line in sh (anti-echo), path in bat's FILES
+    for rel in INSTALLED_SCRIPTS:
+        if ('cp "${SCRIPT_DIR}/%s"' % rel) not in sh:
+            fail("install.sh does not install %s (cp line)" % rel)
+        if rel.replace("/", "\\") not in bat:
+            fail("install.bat does not install %s" % rel.replace("/", "\\"))
+    # advertised counts must match the installed sets
+    if ("Files installed: $(( ${#FILES[@]} + %d ))" % len(INSTALLED_SCRIPTS)) not in sh:
+        fail("install.sh advertised file count math does not match %d scripts"
+             % len(INSTALLED_SCRIPTS))
+    expected_total = len(INSTALLED_DOCS) + len(INSTALLED_SCRIPTS)
+    if ("Files installed: %d" % expected_total) not in bat:
+        fail("install.bat advertised count is not %d" % expected_total)
 
     # 9) plugin + helper script syntax (best effort — node optional locally, present in CI)
     node = shutil.which("node")
     if node:
         with tempfile.TemporaryDirectory() as td:
             for i, rel in enumerate(JS_PAYLOAD):
                 src = PAYLOAD / rel
                 suffix = ".mjs" if rel.endswith(".mjs") else ".js"
                 tmp = pathlib.Path(td) / (("payload_%d" % i) + suffix)
                 tmp.write_text(src.read_text(encoding="utf-8"), encoding="utf-8")
