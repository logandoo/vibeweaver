# Scoped re-check — fix2 | dev e73133d..HEAD | repo ab68d80..HEAD

1d27e25 fix2(review): document-coordinate box dump, post-merge cluster total, bat FILES token guard; FCV brief
faa1d70 wip: scoped review package
 APPENDIX.md            | 14 ++++++++------
 scripts/ui_fidelity.py |  8 ++++----
 2 files changed, 12 insertions(+), 10 deletions(-)
diff --git a/APPENDIX.md b/APPENDIX.md
index 3019406..7723f8a 100644
--- a/APPENDIX.md
+++ b/APPENDIX.md
@@ -943,21 +943,22 @@ def capture(url, out_png, out_json=None, selectors=None, full_page=True):
             with open(out_json, "w") as f:
                 json.dump(boxes, f, indent=1)
         page.screenshot(path=out_png, full_page=full_page,
                         animations="disabled", caret="hide")
         b.close()
 ```
 
 `BOX_DUMP_JS` — pass as the `page.evaluate` string; emits per-element boxes
-plus `occluded_by` (elementsFromPoint sampling at 3 points, topmost-first
-order respected: only nodes painted ABOVE the element count — an element
-that is itself covered first, or only has ancestors behind it, is not
-occluded). Off-screen elements are scrolled into view for the sample and
-the original scroll is restored:
+in **document coordinates** (scroll-independent, so the two sides' dumps are
+comparable regardless of scroll state) plus `occluded_by` (elementsFromPoint
+sampling at 3 points, topmost-first order respected: only nodes painted
+ABOVE the element count — an element that is itself covered first, or only
+has ancestors behind it, is not occluded). Off-screen elements are scrolled
+into view for the sample and the original scroll is restored:
 
 ```javascript
 (selectors) => {
   const out = [];
   const oldX = scrollX, oldY = scrollY;
   const describe = (n) => n.id ? "#" + n.id
       : n.className ? "." + String(n.className).trim().split(/\s+/)[0]
       : n.tagName.toLowerCase();
@@ -965,30 +966,31 @@ the original scroll is restored:
   for (const sel of selectors) {
     document.querySelectorAll(sel).forEach((el, i) => {
       let r = el.getBoundingClientRect();
       if (r.top < 0 || r.bottom > innerHeight ||
           r.left < 0 || r.right > innerWidth) {
         el.scrollIntoView({ block: "nearest", inline: "nearest" });
         r = el.getBoundingClientRect();
       }
+      const sx = scrollX, sy = scrollY;   // viewport -> document coords
       const name = sel + (i ? "[" + i + "]" : "");
       const pts = [[r.x + r.width / 2, r.y + r.height / 2], [r.x + 2, r.y + 2],
                    [r.x + r.width - 2, r.y + r.height - 2]]
                   .map(([x, y]) => [clamp(x, innerWidth), clamp(y, innerHeight)]);
       const occ = new Set();
       for (const [x, y] of pts) {
         for (const n of (document.elementsFromPoint(x, y) || [])) {
           if (n === el || el.contains(n)) break;  // el reached first: not occluded here
           if (n.contains(el)) continue;           // ancestor paints behind el
           occ.add(describe(n));                   // topmost node painted ABOVE el
           break;
         }
       }
-      out.push({ name, x: +r.x.toFixed(2), y: +r.y.toFixed(2),
+      out.push({ name, x: +(r.x + sx).toFixed(2), y: +(r.y + sy).toFixed(2),
                  w: +r.width.toFixed(2), h: +r.height.toFixed(2),
                  occluded_by: [...occ] });
     });
   }
   scrollTo(oldX, oldY);
   return out;
 }
 ```
diff --git a/scripts/ui_fidelity.py b/scripts/ui_fidelity.py
index f22b087..4c47b4e 100644
--- a/scripts/ui_fidelity.py
+++ b/scripts/ui_fidelity.py
@@ -316,19 +316,19 @@ def diff_images(img1, img2, width, height, threshold=0.1, include_aa=False,
 
 
 def cluster_pixels(points, gap=4, max_clusters=50, merge_cap=1024):
     """8-connected components over diff pixels, then merge component
     bounding boxes within `gap` px (union-find rounds; merging is skipped
     above `merge_cap` components to keep worst-case runtime bounded).
 
     Returns (clusters, total) — `clusters` holds the top `max_clusters` by
-    pixel count; `total` is the true count (report `clusters_truncated`
-    when len(clusters) < total — never present a truncated list as
-    complete)."""
+    pixel count; `total` is the cluster count AFTER gap-merging (before the
+    top-`max_clusters` cut), so `clusters_truncated = len(clusters) < total`
+    never false-positives on a fully listed merged set."""
     remaining = set(points)
     raw = []
     while remaining:
         seed = remaining.pop()
         stack = [seed]
         minx = maxx = seed[0]
         miny = maxy = seed[1]
         n = 1
@@ -341,17 +341,16 @@ def cluster_pixels(points, gap=4, max_clusters=50, merge_cap=1024):
                         remaining.remove(q)
                         stack.append(q)
                         n += 1
                         minx = min(minx, q[0])
                         maxx = max(maxx, q[0])
                         miny = min(miny, q[1])
                         maxy = max(maxy, q[1])
         raw.append([minx, miny, maxx, maxy, n])
-    total = len(raw)
 
     def gap_between(a, b):
         dx = max(0, max(a[0], b[0]) - min(a[2], b[2]) - 1)
         dy = max(0, max(a[1], b[1]) - min(a[3], b[3]) - 1)
         return max(dx, dy)
 
     if 1 < len(raw) <= merge_cap:
         parent = list(range(len(raw)))
@@ -377,16 +376,17 @@ def cluster_pixels(points, gap=4, max_clusters=50, merge_cap=1024):
                         bbox[a] = [min(ab[0], bb[0]), min(ab[1], bb[1]),
                                    max(ab[2], bb[2]), max(ab[3], bb[3]),
                                    ab[4] + bb[4]]
                         merged = True
             if not merged:
                 break
         raw = [bbox[i] for i in range(len(raw)) if parent[i] == i]
 
+    total = len(raw)
     raw.sort(key=lambda c: -c[4])
     clusters = [{"x": c[0], "y": c[1], "w": c[2] - c[0] + 1,
                  "h": c[3] - c[1] + 1, "pixels": c[4]}
                 for c in raw[:max_clusters]]
     return clusters, total
 
 
 # ==========================================================================
## repo
diff --git a/verify_skill.py b/verify_skill.py
index 201ffbd..3425ccf 100644
--- a/verify_skill.py
+++ b/verify_skill.py
@@ -204,16 +204,30 @@ def main():
             fail("install.bat does not install %s" % rel.replace("/", "\\"))
     # advertised counts must match the installed sets
     if ("Files installed: $(( ${#FILES[@]} + %d ))" % len(INSTALLED_SCRIPTS)) not in sh:
         fail("install.sh advertised file count math does not match %d scripts"
              % len(INSTALLED_SCRIPTS))
     expected_total = len(INSTALLED_DOCS) + len(INSTALLED_SCRIPTS)
     if ("Files installed: %d" % expected_total) not in bat:
         fail("install.bat advertised count is not %d" % expected_total)
+    # the bat FILES set must be exactly the installed sets (an unregistered
+    # addition would otherwise install unvetted files silently)
+    bat_files = ""
+    for line in bat.splitlines():
+        if line.strip().lower().startswith("set files="):
+            bat_files = line.strip()[len("set FILES="):]
+            break
+    bat_tokens = bat_files.split()
+    expected_tokens = set(INSTALLED_DOCS) | {r.replace("/", "\\")
+                                             for r in INSTALLED_SCRIPTS}
+    unknown = [t for t in bat_tokens if t not in expected_tokens]
+    if len(bat_tokens) != len(expected_tokens) or unknown:
+        fail("install.bat FILES set mismatch: unknown=%s (%d/%d tokens)"
+             % (unknown, len(bat_tokens), len(expected_tokens)))
 
     # 9) plugin + helper script syntax (best effort — node optional locally, present in CI)
     node = shutil.which("node")
     if node:
         with tempfile.TemporaryDirectory() as td:
             for i, rel in enumerate(JS_PAYLOAD):
                 src = PAYLOAD / rel
                 suffix = ".mjs" if rel.endswith(".mjs") else ".js"
