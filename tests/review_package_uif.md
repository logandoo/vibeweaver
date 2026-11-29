# Review package — 拷贝保真测量层波 | dev base f748591 → 26a98a8 | repo base a2413fd → 51e03ee

## dev wave log
26a98a8 wave(uifidelity): design-copy measurement layer — §A4.1.2 + scripts/ui_fidelity.py (pixelmatch v5 port, boxes/occlusion) + payload 23 + bilingual docs

## dev diff --stat
 APPENDIX.md                             | 127 ++++++
 CHANGELOG.md                            |  23 +
 SKILL.md                                |  30 +-
 TESTING_PROTOCOLS.md                    | 169 ++++----
 docs/PLAN.md                            |  37 ++
 install.bat                             |   2 +-
 install.sh                              |   4 +-
 scripts/ui_fidelity.py                  | 727 ++++++++++++++++++++++++++++++++
 tests/acceptance.md                     |  14 +-
 tests/uif-baseline-assert.log           |   2 +
 tests/uif-baseline-selftest.log         | 231 ++++++++++
 tests/uif-baseline-sweep.log            |  43 ++
 tests/uif-baseline-unittest.log         |   5 +
 tests/uif-baseline-verify.log           |   1 +
 tests/uif-e2e-boxes-clean.log           |   1 +
 tests/uif-e2e-boxes.log                 |   5 +
 tests/uif-e2e-dim-allow.log             |   8 +
 tests/uif-e2e-dim.log                   |   1 +
 tests/uif-e2e-identical.log             |   1 +
 tests/uif-e2e-probe.log                 |  10 +
 tests/uif-e2e/boxes-cand.json           |   7 +
 tests/uif-e2e/boxes-ref.json            |   7 +
 tests/uif-e2e/cropped.png               | Bin 0 -> 1170 bytes
 tests/uif-e2e/ui-boxes-clean.json       | 116 +++++
 tests/uif-e2e/ui-boxes-clean.md         |   7 +
 tests/uif-e2e/ui-boxes-demo.json        | 143 +++++++
 tests/uif-e2e/ui-boxes-demo.md          |   8 +
 tests/uif-e2e/ui-diff-dim-allow.json    |  79 ++++
 tests/uif-e2e/ui-diff-dim-allow.png     | Bin 0 -> 961 bytes
 tests/uif-e2e/ui-diff-dim.json          |  29 ++
 tests/uif-e2e/ui-diff-identical.json    |  29 ++
 tests/uif-e2e/ui-diff-identical.png     | Bin 0 -> 1004 bytes
 tests/uif-e2e/ui-diff-probe-2probe.json |  93 ++++
 tests/uif-e2e/ui-diff-probe-2probe.png  | Bin 0 -> 1024 bytes
 tests/uif-final-assert.log              |   2 +
 tests/uif-final-selftest.log            | 231 ++++++++++
 tests/uif-final-sweep.log               |  43 ++
 tests/uif-final2-unittest.log           |   5 +
 tests/uif-final2-verify.log             |   1 +
 tests/uif-green-selftest.log            |   1 +
 tests/uif-green-unittest.log            |   5 +
 tests/uif-green-verify.log              |   1 +
 tests/uif-install-smoke.log             |  24 ++
 tests/uif-red-selftest.log              |  10 +
 tests/uif-red-verify.log                |   0
 tests/verification_log.md               |  14 +
 46 files changed, 2188 insertions(+), 108 deletions(-)

## repo wave log
51e03ee wave(uifidelity): design-copy measurement layer — §A4.1.2 + scripts/ui_fidelity.py + payload 23 + bilingual docs

## repo diff --stat (payload + repo-only)
 CHANGELOG.md                      |   8 +
 CHANGELOG_zh.md                   |   8 +
 README.md                         |  25 +-
 README_zh.md                      |  13 +-
 tests/test_ui_fidelity.py         | 119 +++++++
 verify_skill.py                   |   5 +
 vibeweaver/APPENDIX.md            | 127 +++++++
 vibeweaver/SKILL.md               |  30 +-
 vibeweaver/TESTING_PROTOCOLS.md   | 169 ++++-----
 vibeweaver/install.bat            |   2 +-
 vibeweaver/install.sh             |   4 +-
 vibeweaver/scripts/ui_fidelity.py | 727 ++++++++++++++++++++++++++++++++++++++
 12 files changed, 1132 insertions(+), 105 deletions(-)

## FULL DIFF — dev substantive files (repo payload byte-identical, 4-copy diff -q verified)
diff --git a/APPENDIX.md b/APPENDIX.md
index 49ae19c..e1eef75 100644
--- a/APPENDIX.md
+++ b/APPENDIX.md
@@ -716,20 +716,51 @@ check that re-runs whenever agent-steering config changes (CLAUDE.md,
 .claude/**, skill rule files) — see REFERENCE.md C2 Step 6>
 ````
 
 **Closing the loop:** an incident is not closed when the fix merges but when
 (1) its regression test exists and was watched failing on the buggy code,
 (2) its lesson is in memory, and (3) any standing eval above is wired to
 re-run. Until then the postmortem stays in the owner's triage queue.
 
 ---
 
+## §A10. A4.7b Workflow Trace Template (Universal)
+
+One scenario per file under `tests/workflows/`; real HTTP against the server
+started via `script/` (COV-2), clean start state, state transitions
+asserted, per-step results appended to `tests/workflows/<flow>.trace.log`
+(the loop's convergence evidence; assert_artifacts group 10 checks cited
+traces exist). Three hard rules: TESTING_PROTOCOLS.md §A4.7b.
+
+Save as `tests/workflows/test_registration_flow.py`:
+
+```python
+# Real HTTP, not service-direct: routing/auth/serialization are part of the test.
+import httpx
+
+BASE = "http://127.0.0.1:8000"          # from config.toml in the real project
+
+def test_register_then_create_then_persist(base_url=BASE):
+    r = httpx.post(f"{base_url}/api/register", json={"user": "u1", "pw": "x"})
+    assert r.status_code == 201                       # entry call
+    token = r.json()["token"]
+    r = httpx.post(f"{base_url}/api/items",
+                   headers={"Authorization": f"Bearer {token}"},
+                   json={"name": "n1"})
+    assert r.status_code == 201, r.text               # cross-endpoint dependency
+    r = httpx.get(f"{base_url}/api/items/1",
+                  headers={"Authorization": f"Bearer {token}"})
+    assert r.json()["owner"] == "u1"                  # state transition verified
+```
+
+---
+
 ## §A11. Trusted Oracle & Deterministic Checker (Universal)
 
 **Oracle hierarchy — what may certify a task:**
 
 | Tier | What it is | May certify? |
 |---|---|---|
 | 1. Project / external acceptance tests | the requester's suite, the project's existing tests, executable acceptance criteria | ✅ the only certifying tier |
 | 2. Independently generated + qualified tests | a different author/model writes them from the spec; they pass qualification (below) | ⚠ weak — catches gross errors, never certifies |
 | 3. Self-written tests | the same agent that wrote the code | ⚠ weakest — a RED/GREEN driver; label it in the completion evidence |
 
@@ -867,10 +898,106 @@ stub, gold, faulty, tests = (pathlib.Path(p) for p in sys.argv[1:5])
 ok = (not suite_passes(stub, tests)) and suite_passes(gold, tests) and (not suite_passes(faulty, tests))
 print("QUALIFIED" if ok else "REJECTED — fix or discard this suite")
 sys.exit(0 if ok else 1)
 ```
 
 **When no checker exists:** build the feedback first — list every required
 function/class/method/error message from the spec, write `spec_test.py` from
 the spec's own examples, and treat it as tier 2/3 evidence (label it); a
 missing checker is itself a finding. Under-specified contract items are
 recorded as open questions, never invented.
+
+---
+
+## §A12. Design-Copy Fidelity — Capture + Measurement (Universal)
+
+Protocol: TESTING_PROTOCOLS.md §A4.1.2 (T0 identical capture · T1 geometry/
+occlusion · T2 pixel diff · T3 VLM-semantics-only). Measurement script:
+`scripts/ui_fidelity.py` (stdlib only; no model/network). Applies when
+acceptance criteria name copy fidelity — geometry/occlusion/size criteria
+are certified by T1/T2, never by a VLM verdict.
+
+### T0 — deterministic capture (Playwright; IDENTICAL settings on both sides)
+
+```python
+# tests/fidelity_capture.py — call once per side (reference + candidate).
+import json
+from playwright.sync_api import sync_playwright
+
+FREEZE_CSS = """
+*, *::before, *::after { animation: none !important; transition: none !important; }
+* { caret-color: transparent !important; }
+"""
+
+def capture(url, out_png, out_json=None, selectors=None, full_page=True):
+    with sync_playwright() as p:
+        b = p.chromium.launch()
+        ctx = b.new_context(viewport={"width": 1280, "height": 900},
+                            device_scale_factor=1)   # same DPR on both sides
+        page = ctx.new_page()
+        page.goto(url, wait_until="domcontentloaded")
+        page.add_style_tag(content=FREEZE_CSS)
+        page.evaluate("document.fonts.ready")
+        page.wait_for_load_state("networkidle")
+        if selectors and out_json:
+            boxes = page.evaluate(BOX_DUMP_JS, selectors)
+            with open(out_json, "w") as f:
+                json.dump(boxes, f, indent=1)
+        page.screenshot(path=out_png, full_page=full_page,
+                        animations="disabled", caret="hide")
+        b.close()
+```
+
+`BOX_DUMP_JS` — pass as the `page.evaluate` string; emits per-element boxes
+plus `occluded_by` (elementsFromPoint sampling at 3 points):
+
+```javascript
+(selectors) => {
+  const out = [];
+  for (const sel of selectors) {
+    document.querySelectorAll(sel).forEach((el, i) => {
+      const r = el.getBoundingClientRect();
+      const name = sel + (i ? "[" + i + "]" : "");
+      const pts = [[r.x + r.width / 2, r.y + r.height / 2], [r.x + 2, r.y + 2],
+                   [r.x + r.width - 2, r.y + r.height - 2]];
+      const occ = new Set();
+      for (const [x, y] of pts) {
+        for (const n of (document.elementsFromPoint(x, y) || [])) {
+          if (n === el || el.contains(n) || n.contains(el)) continue;
+          occ.add(n.id ? "#" + n.id
+                  : n.className ? "." + String(n.className).trim().split(/\s+/)[0]
+                  : n.tagName.toLowerCase());
+          break;
+        }
+      }
+      out.push({ name, x: +r.x.toFixed(2), y: +r.y.toFixed(2),
+                 w: +r.width.toFixed(2), h: +r.height.toFixed(2),
+                 occluded_by: [...occ] });
+    });
+  }
+  return out;
+}
+```
+
+Reference is an image (design mock, screenshot): skip the REF dump; use the
+reference crop's regions as the ref box list (T1) and the image as REF.png (T2).
+
+### T1/T2 — measure, then cite
+
+```bash
+python3 scripts/ui_fidelity.py boxes tests/ref_boxes.json tests/cand_boxes.json \
+    --out tests --tol-px 2 --allow-overlap ".card:.card-badge"   # exit 1 -> fix
+python3 scripts/ui_fidelity.py diff tests/ref.png tests/cand.png \
+    --out tests --max-diff-percent 1                             # exit 1/3 -> fix
+```
+
+Evidence: `tests/ui-diff-*.png` + `ui-boxes-*.json` cited in
+`tests/verification_log.md` (assert group 3 checks cited PNGs exist);
+failures iterate under §A4.1 with the cluster/Δ row quoted in the `diagnosis:`.
+
+**Notes.** Both sides MUST be captured by the same browser/OS/DPR in one
+session — cross-machine captures differ in font rasterization (calibrate
+thresholds; never hide flake behind them). Mask time-varying regions
+(timestamps, ads, carousels) identically on both sides; canvas/video pixels
+are comparable only at a pinned frame. `--threshold` is the per-pixel YIQ
+tolerance (pixelmatch semantics, default 0.1); `--max-diff-percent` is the
+image-level budget — both are user-owned acceptance thresholds.
diff --git a/SKILL.md b/SKILL.md
index fe828c2..ebdc6e7 100644
--- a/SKILL.md
+++ b/SKILL.md
@@ -406,65 +406,65 @@ services owned by other sessions. Kill only the PID your start.sh recorded.
 
 ### A4. Testing & Verification ★ NON-NEGOTIABLE
 
 Canonical text of COV-1 / COV-4 / COV-6 / COV-7. Required for every code
 change. **R1 (TESTING_PROTOCOLS.md) is mandatory before the first capture; R1b
 (COMPLETION_GATE.md) before the completion output.**
 
 #### A4.1 Capture-Driven Verification Loop — binding summary
 
 A convergent loop: verifiable stop condition · independent verifier
-(maker/checker split) · iteration cap · stall detection. Required for every
-frontend/UI/runtime-affecting change. Full protocol: §A4.1 in TESTING_PROTOCOLS.md.
+(maker/checker) · iteration cap · stall detection. Required for every
+UI/runtime-affecting change. Full protocol: §A4.1 in TESTING_PROTOCOLS.md.
 
 1. **Step 0 — announce the verifier at task start (COV-5), before any code.**
    (1) `python3 {VW_DIR}/scripts/mm_probe.py --generate` → Read
    `tests/probe_vision.png` → report token+color → `--check`; PASS →
-   `Verifier: model-native [image]` (grade via §A4.1.1: observation-first ·
-   per-criterion verdicts with quoted evidence · DOM/log cross-check ·
-   UNCERTAIN=FAIL). (2) FAIL + `mm-sensor` available → `vision.py --probe` →
+   `Verifier: model-native [image]` (grade per §A4.1.1: observation-first ·
+   quoted evidence · DOM cross-check · UNCERTAIN=FAIL). (2) FAIL + `mm-sensor` available → `vision.py --probe` →
    `Verifier: mm-sensor [video+audio|video|image]`; grade EVERY media via
    `vision.py --detail high` (never Read-tool media while mm-sensor is the
    verifier). (3) neither → `Verifier: direct read` (DOM/log cross-check
    primary). Non-web tasks: `direct read (non-web)`.
 2. **Step 1 — acceptance criteria gate (BEFORE acting; user-owned).** One
    criterion = one yes/no sentence → `tests/acceptance.md`, first line verbatim
    `> cap=5  stall=3×`. Vague → STOP/ask (GUIDED) or conservative ADR (AUTO).
    Once set: immutable — no add/drop/relax without the user (or an AUTO ADR).
 3. **Step 2 — act + capture** per the announced verifier mode; evidence to
    `tests/`.
 4. **Step 3 — observe:** the verifier answers ONE question — does this evidence
    satisfy EVERY criterion in `tests/acceptance.md`? List each criterion #
    with pass/fail + evidence.
 5. **Step 4 — decide + log** to `tests/verification_log.md`:
    `- iter N FAIL/PASS: criterion #… | diagnosis: <one falsifiable clause> | changed: <file>`.
-   `diagnosis:` is MANDATORY on every FAIL line (a diagnosis-less retry is the
-   same attempt). ALL PASS → exit. FAIL → diagnose (cite criterion #), **revert
-   the falsified attempt's edits for real (`git restore`)** (§V6), fix,
-   back to Step 2. **Stall (same criterion 3×) → STOP that direction:** `- stall:`
+   `diagnosis:` is MANDATORY on every FAIL line. ALL PASS → exit. FAIL →
+   diagnose (cite criterion #), **revert the attempt for real (`git restore`,
+   §V6)**, fix, back to Step 2. **Stall (same criterion 3×)** → `- stall:`
    line, ❌ in `memory/`, next direction per §A4.10 / fresh-brain retry /
-   PAUSED packet. **Cap = 5 iterations per sub-problem** → same. Before the
-   next iteration: re-read §1.
-6. **Step 5 — convergence summary + persist** before the A4.4 table:
+   PAUSED packet. **Cap = 5 per sub-problem** → same. Before the next
+   iteration: re-read §1.
+6. **Step 5 — convergence summary** before the A4.4 table:
    `[Convergence] <task>: N iters | X/Y pass | N stalls | N cap-hits`.
+7. **Design-copy fidelity criteria → §A4.1.2:** geometry/occlusion/pixel
+   graded instrumentally (`scripts/ui_fidelity.py`); the VLM never certifies geometry.
 
 #### A4.2 Test stack
 Playwright (Python) for UI evidence · `scripts/mm_probe.py` probe · mm-sensor
 `vision.py` as external verifier · httpx (else requests) for backend API tests ·
 Python `websockets` for WS · `tests/acceptance.md` + `tests/verification_log.md`
 as the stop condition and iteration log. All tests MUST produce log files on disk.
 
 #### A4.3 Verification rules
 No mocked results · verify with captured evidence of the running system
-(screenshots/video/audio per mode, log inspection, DB queries) · any result not
-matching an acceptance criterion = failure · Act → Capture → Verify → Fix → Log
-until ALL pass or cap=5 / stall=3× stops you (COV-7).
+(screenshots/logs/DB queries per mode) · any result not matching an
+acceptance criterion = failure · Act → Capture → Verify → Fix → Log until
+ALL pass or cap=5 / stall=3× stops you (COV-7).
 
 #### A4.4 Completion output ★ NON-NEGOTIABLE
 
 The SOLE final deliverable — no "done" without this EXACT table. Full protocol:
 §A4.4 in COMPLETION_GATE.md (R1b — read BEFORE the table; any self-audit NO =
 go back). Output order: (1) 9-item self-audit + `python3 tests/assert_artifacts.py --final`
 exit 0. (2) the `[Coverage]` line (VERIFICATION_UPGRADES §V3). (3) literal
 line `[Covenant Recall] checked: all 13 covenants hold for
 this completion`. (4) `[Memory Gate] Passed: …` (or `na (reason)` per §V11.3).
 (5) the gate line — EXACT
diff --git a/TESTING_PROTOCOLS.md b/TESTING_PROTOCOLS.md
index 90ff62c..56665eb 100644
--- a/TESTING_PROTOCOLS.md
+++ b/TESTING_PROTOCOLS.md
@@ -1,38 +1,26 @@
 # TESTING_PROTOCOLS.md — Canonical Loop / Debug / Test / TDD / Review / Stall-Escape Protocols
 
 > Companion rulebook for [SKILL.md](SKILL.md). **Read IN FULL (Read Contract R1
 > in SKILL.md) on any task that touches code, BEFORE the first code action** —
-> it holds the full protocol text behind the SKILL.md binding stubs: §A4.1
-> (capture-driven verification loop), §A4.6 (systematic debugging), and the
-> canonical text of §A4.7 (COV-6), §A4.7b, §A4.8, §A4.9 (COV-8), plus
-> §A4.10 (stall escape) and §A4.11 (PAUSED/modes, COV-12). If in conflict
-> with §1 covenants in SKILL.md, the
-> covenants prevail. Section numbers are preserved so cross-references
-> (`A4.1`, `A4.6`, `A4.8`, …) keep resolving.
+> it holds the full text behind the SKILL.md stubs (§A4.1 · §A4.1.1 · §A4.1.2
+> · §A4.6 · §A4.7/§A4.7b · §A4.8 · §A4.9 · §A4.10 · §A4.11). If in conflict
+> with §1 covenants in SKILL.md, the covenants prevail. Section numbers are
+> preserved so cross-references (`A4.1`, `A4.6`, …) keep resolving.
 
 ## Contents
 
-- **§A4.1 Capture-Driven Verification Loop** — full protocol: verifier probe
-  (model-native self-probe → mm-sensor → direct read), acceptance gate,
-  capture + grading call tables, runtime degradation, decision rules,
-  convergence
-- **§A4.1.1 Visual Verification Protocol** — mandatory grading chain for the
-  model-native verifier (observation-first · per-criterion verdicts · DOM
-  cross-check · UNCERTAIN=FAIL)
-- **§A4.6 Systematic Debugging — Four Phases** + escalation
-- **§A4.7 Backend-Only Task: API Doc-Driven Test Loop** (COV-6 canonical)
-- **§A4.7b Workflow Scenario Tests** (task-level backend verification)
-- **§A4.8 TDD for Logic-Bearing Code**
-- **§A4.9 Independent Code Review (Major Changes)** (COV-8 canonical)
-- **§A4.10 Stall Escape: Parameterize, Differential-Test, Dual-Path**
-  (companion to COV-7)
+- §A4.1 loop · §A4.1.1 model-native grading · §A4.1.2 design-copy fidelity
+  (T0-T3: capture · geometry · pixel · semantics)
+- §A4.6 debugging · §A4.7/§A4.7b backend loop + workflows (template:
+  APPENDIX §A10) · §A4.8 TDD · §A4.9 review · §A4.10 stall escape ·
+  §A4.11 PAUSED/modes
 
 ---
 
 ## A4.1 Capture-Driven Verification Loop (UI/runtime-visible changes)
 
 A **convergent** loop: verifiable stop condition · independent verifier
 (maker/checker split) · iteration cap · stall detection. REQUIRED for every
 frontend/UI/runtime-affecting change.
 
 **Step 0 — Detect + announce the media verifier (AT TASK START, before any code, in ZERO):**
@@ -52,39 +40,38 @@ probe is the single source of truth, not a filesystem/config guess).
   §A4.1.1 protocol governs instead (mm-sensor still grades video/audio per
   the hybrid rule below, and remains the verifier whenever the probe
   fails).
   1. Run `python3 {VW_DIR}/scripts/mm_probe.py --generate` → writes
      `tests/probe_vision.png` (random 6-char token + one of 5 palette
      colors) and `tests/probe_vision.expected` (ground truth).
   2. Read `tests/probe_vision.png` with the Read tool. **Media-Read is
      ALLOWED for this probe artifact only** — the mm-sensor Read-ban applies
      to grading captured media, not to the probe. Read the PNG BEFORE
      running `--check` (the token is random per run — nothing to recall).
-  3. Report what you actually perceive: exact token + color name. If the
-     Read errors (`Cannot read image …`) or you genuinely cannot extract the
-     token/color, report that honestly — a failed probe is a valid result.
-   4. Validate: `python3 {VW_DIR}/scripts/mm_probe.py --check <token> <color>`.
-      - **exit 0 (PASS)** → the model IS image-perceptive → announce
-        `Verifier: model-native [image]`. PASS criterion: color exact AND
-        >= 5 of 6 token chars in exact positions (a blind guesser scores
-        ~0-1/6, so the gate is unpassable without real perception, while one
-        isolated slip no longer disqualifies a vision-capable model).
-        Screenshots are graded via the
-        Read tool under **§A4.1.1 Visual Verification Protocol**
-        (observation-first · per-criterion verdicts · DOM/log cross-check ·
-        UNCERTAIN=FAIL) — the countermeasure to self-grading bias.
+  3. Report what you actually perceive (exact token + color). If the Read
+     errors or you cannot extract them, report that honestly — a failed
+     probe is a valid result.
+  4. Validate: `python3 {VW_DIR}/scripts/mm_probe.py --check <token> <color>`.
+     - **exit 0 (PASS)** → the model IS image-perceptive → announce
+       `Verifier: model-native [image]`. PASS criterion: color exact AND
+       >= 5 of 6 token chars in exact positions (a blind guesser scores
+       ~0-1/6, so the gate is unpassable without real perception, while one
+       isolated slip no longer disqualifies a vision-capable model).
+       Screenshots are graded via the
+       Read tool under **§A4.1.1 Visual Verification Protocol**
+       (observation-first · per-criterion verdicts · DOM/log cross-check ·
+       UNCERTAIN=FAIL) — the countermeasure to self-grading bias.
      - **exit 1 (FAIL)** → the model is NOT image-perceptive → Step 0b.
      - **exit 2 / error** → fix the probe invocation, re-run; on repeat
        failure treat as FAIL (0b).
-  5. Record the result in `tests/verification_log.md`:
-     `- probe: model-native PASS (probe_vision.png)` or
-     `- probe: model-native FAIL → mm-sensor`.
+  5. Record in `tests/verification_log.md`: `- probe: model-native PASS
+     (probe_vision.png)` or `- probe: model-native FAIL → mm-sensor`.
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
@@ -184,48 +171,43 @@ recorded `video/audio: not gradeable` with state verified via DOM/API/log.
 
 **Step 1 — Acceptance Criteria Gate (BEFORE acting — USER-OWNED STOP CONDITION):**
 The stop condition is owned by the **user**, not invented by the agent.
 Decompose the request into explicit, individually-checkable pass/fail
 criteria. ONE criterion = ONE pass/fail sentence a verifier can answer yes/no.
 
 1. Write criteria to `tests/acceptance.md` — first line verbatim `> cap=5  stall=3×`,
    then one numbered line per criterion. Example:
    ```markdown
    > cap=5  stall=3×
-
-   # Acceptance Criteria — Login Page
-   1. Username input field exists and is empty on load
-   2. "Sign In" button is visible and enabled
-   3. No error/warning banner is shown on initial load
+   1. Username input exists and is empty on load
+   2. "Sign In" button visible and enabled
    ```
 2. Gate on clarity:
    - **Vague/ambiguous** (criteria not derived confidently) → STOP and ask the
      user before any code. Do not guess.
    - **Explicit** → list derived criteria and proceed.
 3. **Immutability:** once confirmed these criteria are the **immutable convergence
    contract** for the loop. The agent MUST NOT add, drop, or relax a criterion
    mid-loop without asking the user.
 
 **Step 2 — Act + Capture (modality-aware):** Playwright performs the
 operation; capture evidence per the verifier mode announced in Step 0.
 Save to `tests/` with descriptive names. Template: [APPENDIX.md §A1](APPENDIX.md).
 
-**Narration ≠ execution (binding):** a tool call announced in prose ("now I
-will Read the screenshot", "grading") is NOT the call — only an emitted tool
-invocation is. Never `echo`/`printf` intent markers as bash calls; if your
-reasoning names a tool, the next emission is THAT tool call. Bare literal
-`echo`/`printf` narration runs (≥4 consecutive, no side effects) are
-mechanically interrupted (loop-guard `noop-bash`); the interrupt IS the
-stall declaration (§A4.10 — log `- stall: noop-bash …` before any completion
-output). Decorated variants (`>`/`|`/`$(…)`/chained) and interleaved
-real-action loops are known gaps — the interrupt covers bare narration
-runs, not every degenerate shape.
+**Narration ≠ execution (binding):** a tool call announced in prose is NOT
+the call — only an emitted tool invocation is. Never `echo`/`printf` intent
+markers as bash calls; if your reasoning names a tool, the next emission is
+THAT tool call. Bare literal `echo`/`printf` narration runs (≥4 consecutive,
+no side effects) are mechanically interrupted (loop-guard `noop-bash`); the
+interrupt IS the stall declaration (§A4.10 — log `- stall: noop-bash …`).
+Decorated variants (`>`/`|`/`$(…)`/chained) and interleaved real-action
+loops are known gaps.
 
 Capture set per mode (mm-sensor loaded):
 
 | Verifier mode | Captured evidence (per flow) |
 |---------------|------------------------------|
 | `model-native [image]` | `tests/<flow>.png` screenshots (before / during / after) — graded via Read tool under §A4.1.1 |
 | `mm-sensor [video+audio]` | `tests/<flow>.mp4` (Playwright `record_video` → ffmpeg transcode from webm) + `tests/<flow>_audio.wav` (in-page Web Audio capture, injected via `add_init_script`) + `tests/<flow>_final.png` (terminal-state screenshot) |
 | `mm-sensor [video]` | `tests/<flow>.mp4` + `tests/<flow>_final.png` (audio capture skipped) |
 | `mm-sensor [image]` | `tests/<flow>.png` screenshots (before / during / after) — the original loop, nothing added |
 | `direct read` | screenshots only as artifacts — the EVIDENCE channel is DOM/log inspection (Step 0c) |
@@ -250,26 +232,26 @@ Grade evidence per mode — the grading set is decided by the Step 0 probe,
 NOT by guessing:
 
 | Verifier mode | Grading calls (all `--detail high`) |
 |---------------|--------------------------------------|
 | `model-native [image]` | Read tool per screenshot under §A4.1.1 (observation-first · per-criterion verdicts · DOM/log cross-check · UNCERTAIN=FAIL); video/audio via mm-sensor if installed (hybrid) |
 | `mm-sensor [video+audio]` | `vision.py tests/<flow>.mp4 tests/<flow>_audio.wav` (one call, mixed media), plus `vision.py tests/<flow>_final.png` |
 | `mm-sensor [video]` | `vision.py tests/<flow>.mp4` + `vision.py tests/<flow>_final.png` |
 | `mm-sensor [image]` | `vision.py tests/<flow>.png` per screenshot (original loop) |
 | `direct read` | DOM/log inspection primary (Step 0c); screenshots Read only as artifacts |
 
-Runtime degradation (mm-sensor modes only — model-native/direct read have
-no external-media fallback; §A4.1.1 rules 4-5 apply instead):
+Runtime degradation (mm-sensor modes only — model-native/direct read apply
+§A4.1.1 rules 4-5 instead):
 - Video graded but API returns `model_no_capability` / modality error →
-  mm-sensor auto-falls back to frame-sampling (output marked
-  `fallback: video→image`); treat the result as image-grade evidence and
-  re-grade the terminal screenshot at `--detail high`.
+  mm-sensor auto-falls back to frame-sampling (marked
+  `fallback: video→image`); treat as image-grade evidence and re-grade the
+  terminal screenshot at `--detail high`.
 - Audio graded but mm-sensor returns the `skipped` marker
   (`data-skipped="model_no_audio_capability"` in HTML / `skipped` field in
   JSON — audio has no fallback, mm-sensor reports it as a skip-with-
   suggestion, NOT an error) → drop audio from grading for this task,
   record `audio: skipped (model_no_audio_capability)` in
   verification_log.md, continue with video/screenshots. Audio is only
   ever an ADDED signal — its absence never fails a criterion by itself.
 
 Parse the structured description (mm-sensor) or produce the per-criterion
 verdict sheet (§A4.1.1 for model-native); check EVERY detail against
@@ -335,38 +317,71 @@ topic file so future sessions don't re-derive the same dead ends (A7.14 in
 [MEMORY_RULES.md](MEMORY_RULES.md)). If convergence metrics reveal a baseline
 (e.g. "this project's UI tasks average 2.3 iters"), record it as a `project`
 memory entry for future A/B comparison.
 
 The loop is only "done" when the **verifier** confirms every criterion passes —
 not when the model that wrote the code says so. Mock data, console logs, "it
 should work" assumptions are NOT valid substitutes.
 
 ---
 
+## A4.1.2 Design-Copy Fidelity — measure-then-judge ★
+
+**Applies when acceptance criteria name copy fidelity** (pixel similarity ·
+element size/position · overlap/occlusion · "copy this HTML/screenshot").
+Tiers run IN ADDITION to §A4.1 (verifier modes unchanged — T1/T2 are
+instrumental). Geometry/occlusion/size criteria can ONLY be certified by
+T1/T2: a VLM verdict never certifies geometry.
+
+- **T0 — identical capture conditions.** Both sides render in the same
+  browser at the same viewport + DPR, animations/transitions frozen, fonts
+  awaited, caret hidden, dynamic regions masked; recipes + DOM-dump snippet
+  in [APPENDIX.md §A12](APPENDIX.md).
+- **T1 — geometry/occlusion (instrument).** Box dumps from both sides →
+  `python3 scripts/ui_fidelity.py boxes REF.json CAND.json --out tests
+  --tol-px 2`: per-element Δsize/Δposition, missing/extra elements,
+  non-containment overlaps, `occluded_by` (elementsFromPoint sampling at
+  capture). Reference is an image: compare candidate boxes to reference
+  crops instead.
+- **T2 — pixel (instrument).** Same-condition screenshots →
+  `python3 scripts/ui_fidelity.py diff REF.png CAND.png --out tests
+  --max-diff-percent <user threshold>` — pixelmatch v5.3.0 math (YIQ + AA
+  detection), diff image + cluster list for diagnosis. Exit 3 (size
+  mismatch) is itself a fidelity failure.
+- **T3 — semantics (§A4.1.1 as-is).** The VLM grades semantic criteria and
+  MAY use T1/T2 clusters to localize; it never overrides T1/T2.
+
+**Loop + evidence:** failures iterate under §A4.1 (cap=5 / stall=3× —
+`diagnosis:` cites the cluster/Δ row). Cite `tests/ui-diff-*.png` +
+`ui-boxes-*.json` in `tests/verification_log.md` (assert group 3 checks
+cited PNGs). Thresholds are user-owned criteria; in AUTO derive conservative
+defaults + ADR. Skip only when no criterion names fidelity — state it.
+
+---
+
 ## A4.6 Systematic Debugging — Four Phases ★
 
 **No fixes without root-cause investigation first.** For ANY bug-fix task,
 your narration MUST include a `## Root Cause Investigation (A4.6)` heading
 BEFORE the implementation step — even when the user has already named the
 cause — confirming root cause + reproduction + recent-changes + multi-layer
 boundary diagnostics. Complete each phase before the next.
 
 **Phase 1 — Root Cause Investigation (BEFORE any fix):**
 - Read the **full** error message and stack trace — line numbers, paths,
   codes. Don't skip warnings.
 - Reproduce the failure **consistently** before modifying code. If not
   reproducible → gather more data, don't guess.
 - Check recent changes — `git diff`, recent commits, new deps, config/env
   changes.
-- **Multi-component systems** (CI → build → service → database): add diagnostic
-  logging at each component boundary, run once, let evidence show which layer
-  breaks. Then investigate that layer.
+- **Multi-component systems** (CI → build → service → database): log at each
+  boundary, run once, let evidence show the broken layer.
 - **Error deep in the stack:** trace the bad value backward — where does it
   originate, who called with it — until the source is found. Fix at the
   source, not at the symptom.
 
 **Phase 2 — Pattern Analysis:**
 - Find similar **working** code in the same codebase. Compare broken vs
   working and list **every** difference, however small — never assume "that
   can't matter".
 - If following a reference implementation, read it **completely**.
 
@@ -455,51 +470,37 @@ task works end-to-end.** Single-endpoint green does not guarantee that
 After A4.7 Step 5 is green, add workflow tests for backend-only changes.
 
 **Step 1 — Define 1-3 workflow scenarios:** each scenario is ONE business task
 the user asked for, expressed as a step sequence across endpoints: entry call
 → each step (request + expected status + expected STATE transition) → final
 verification (DB query, side-effect check, or next-call precondition). Cover:
 the happy path, one auth-failure path, and one state-transition error
 (e.g. unauthorized update, insufficient balance, duplicate key).
 
 **Step 2 — Write them as re-runnable files** under `tests/workflows/*.py`
-(httpx/requests, plain asserts, one scenario per file). Template:
-
-```python
-# tests/workflows/test_registration_flow.py
-def test_register_then_create_then_persist(base_url, clean_state):
-    r = httpx.post(f"{base_url}/api/register", json={"user": "u1", "pw": "x"})
-    assert r.status_code == 201                       # entry call
-    token = r.json()["token"]
-    r = httpx.post(f"{base_url}/api/items",
-                   headers={"Authorization": f"Bearer {token}"}, json={...})
-    assert r.status_code == 201, r.text               # cross-endpoint dependency
-    r = httpx.get(f"{base_url}/api/items/1",
-                  headers={"Authorization": f"Bearer {token}"})
-    assert r.json()["owner"] == "u1"                  # state transition verified
-```
+(httpx/requests, plain asserts, one scenario per file). Re-runnable
+skeleton with clean-state fixtures: template in [APPENDIX.md §A10](APPENDIX.md).
 
 **Step 3 — Three hard rules (non-negotiable):**
 1. **Clean start state** — each workflow run starts from a known state: reset
    the DB, use unique-namespace fixtures, or restore snapshots. A dirty-state
    failure is a false failure; never debug it as a code bug.
 2. **Assert state transitions, not just status codes** — every step checks
    what the call CHANGED (a query, a side effect, or the precondition of the
    next call). Status-code-only workflows miss the actual task contract.
 3. **Trace on disk — real HTTP, not service-direct** — each run appends
-   per-step request/response/assert results to `tests/workflows/<flow>.trace.log`.
-   The trace is the loop's convergence evidence and the A4.9 reviewer's raw
-   material. **A service-level direct call (importing the service class and
-   calling it in-process) is NOT a workflow trace**: it bypasses routing,
-   auth middleware, and serialization — the layers where integration bugs
-   live. If the change flows through the HTTP API, the workflow MUST run
-   real HTTP against the server started via `script/` (COV-2).
+   per-step results to `tests/workflows/<flow>.trace.log` (the loop's
+   convergence evidence + the A4.9 reviewer's raw material). **A
+   service-level direct call is NOT a workflow trace**: it bypasses routing,
+   auth middleware, and serialization — where integration bugs live. When
+   the change flows through the HTTP API, the workflow MUST run real HTTP
+   against the server started via `script/` (COV-2).
 
 **Step 4 — Run the workflow loop:** start backend via `script/` (COV-2), run
 the workflow suite, and iterate with the SAME loop discipline as A4.7 Step 5:
 any failure → read the failing step's trace + inspect the DB state BEFORE
 fixing (§A4.6) → change ONE thing → re-run the full workflow suite → log each
 iteration to `tests/verification_log.md` (FAIL lines carry `diagnosis:`).
 Same cap=5 / stall=3× (COV-7); on stall apply §A4.10. Per-step timeout 10s,
 whole scenario 120s, to prevent async issues from stalling the loop.
 
 **Completion evidence for A4.4:** workflow file paths, trace logs, the
@@ -680,22 +681,22 @@ it is wrong.
 1. Name exactly what the failed iterations could not settle. One unknown per
    line, in the log.
 2. Enumerate plausible values as a **finite candidate set** (`timeout ∈
    {30s, 60s, 120s}`; `the bug is in {routing, auth middleware, handler,
    serializer}`). If the set will not go finite, discretize the dimension
    that matters and say what was dropped — an unbounded unknown cannot be
    tested.
 3. Every candidate stays live until evidence kills it. A killed candidate
    gets recorded with the evidence that killed it (→ memory ❌ per
    MEMORY_RULES.md §A7.7). No premature favourites.
-4. Name **the cheapest test that could refute each candidate.** A test that
-   could not have come out the other way is not a test — it is a ceremony.
+4. Name **the cheapest test that could refute each candidate** (a test that
+   cannot fail is a ceremony).
 
 ### TRUST-AND-VERIFY — differential testing with an independent reference
 
 When the verification itself is in doubt (the candidate "works" but you
 cannot trust the check):
 
 1. **Build the reference** — the simplest independent procedure whose
    assumptions are explicit and separately checked: brute force, exhaustive
    enumeration, a second data path, a hand-worked example.
 2. **The reference must NOT share the candidate's cleverness.** If it
diff --git a/install.bat b/install.bat
index affe869..adad5e2 100644
--- a/install.bat
+++ b/install.bat
@@ -1,21 +1,21 @@
 @echo off
 REM install.bat — Install vibeweaver skill into OpenCode (Windows)
 
 setlocal
 
 set SKILL_NAME=vibeweaver
 set SCRIPT_DIR=%~dp0
 set SKILLS_DIR=%USERPROFILE%\.config\opencode\skills\%SKILL_NAME%
 
 REM Files to install (flat companions + canonical assertion script)
-set FILES=SKILL.md COMPLETION_GATE.md CODING_PRINCIPLES.md ENGINEERING_STD.md REFERENCE.md APPENDIX.md MEMORY_TEMPLATES.md MEMORY_RULES.md TESTING_PROTOCOLS.md WORKFLOWS_EXTENDED.md VERIFICATION_UPGRADES.md scripts\assert_artifacts.py scripts\vibeweaver-audit-core.js scripts\mm_probe.py scripts\backlog_check.py scripts\scan_secrets.py
+set FILES=SKILL.md COMPLETION_GATE.md CODING_PRINCIPLES.md ENGINEERING_STD.md REFERENCE.md APPENDIX.md MEMORY_TEMPLATES.md MEMORY_RULES.md TESTING_PROTOCOLS.md WORKFLOWS_EXTENDED.md VERIFICATION_UPGRADES.md scripts\assert_artifacts.py scripts\vibeweaver-audit-core.js scripts\mm_probe.py scripts\backlog_check.py scripts\scan_secrets.py scripts\ui_fidelity.py
 
 REM Check source files exist
 for %%F in (%FILES%) do (
     if not exist "%SCRIPT_DIR%%%F" (
         echo [ERROR] %%F not found at: %SCRIPT_DIR%%%F
         exit /b 1
     )
 )
 
 REM Create target directories
diff --git a/install.sh b/install.sh
index 5b35393..db39721 100755
--- a/install.sh
+++ b/install.sh
@@ -52,29 +52,31 @@ done
 
 # Copy skill scripts (canonical assert script + audit core module)
 mkdir -p "${SKILLS_DIR}/scripts"
 cp "${SCRIPT_DIR}/scripts/assert_artifacts.py" "${SKILLS_DIR}/scripts/assert_artifacts.py"
 echo "[OK] Installed: scripts/assert_artifacts.py"
 cp "${SCRIPT_DIR}/scripts/vibeweaver-audit-core.js" "${SKILLS_DIR}/scripts/vibeweaver-audit-core.js"
 cp "${SCRIPT_DIR}/scripts/backlog_check.py" "${SKILLS_DIR}/scripts/backlog_check.py"
 echo "[OK] Installed: scripts/backlog_check.py"
 cp "${SCRIPT_DIR}/scripts/scan_secrets.py" "${SKILLS_DIR}/scripts/scan_secrets.py"
 echo "[OK] Installed: scripts/scan_secrets.py"
+cp "${SCRIPT_DIR}/scripts/ui_fidelity.py" "${SKILLS_DIR}/scripts/ui_fidelity.py"
+echo "[OK] Installed: scripts/ui_fidelity.py"
 cp "${SCRIPT_DIR}/scripts/mm_probe.py" "${SKILLS_DIR}/scripts/mm_probe.py"
 echo "[OK] Installed: scripts/mm_probe.py"
 echo "[OK] Installed: scripts/vibeweaver-audit-core.js"
 
 # Install the plugin pair (physical gate + Tier-0/1/2 auditor) into opencode's plugin dir
 PLUGINS_DIR="${XDG_CONFIG_HOME:-${HOME}/.config}/opencode/plugins"
 mkdir -p "${PLUGINS_DIR}"
 for plugin in "vibeweaver-gate.js" "vibeweaver-audit.js"; do
     if [[ -f "${SCRIPT_DIR}/${plugin}" ]]; then
         cp "${SCRIPT_DIR}/${plugin}" "${PLUGINS_DIR}/${plugin}"
         echo "[OK] Installed plugin: ${plugin}"
     fi
 done
 
 echo ""
 echo "[OK] vibeweaver skill installed to: ${SKILLS_DIR}/"
-echo "     Files installed: $(( ${#FILES[@]} + 5 ))"
+echo "     Files installed: $(( ${#FILES[@]} + 6 ))"
 echo "     Plugins installed to: ${PLUGINS_DIR}/"
 echo "     Restart OpenCode to activate."
diff --git a/scripts/ui_fidelity.py b/scripts/ui_fidelity.py
new file mode 100644
index 0000000..baf45f4
--- /dev/null
+++ b/scripts/ui_fidelity.py
@@ -0,0 +1,727 @@
+#!/usr/bin/env python3
+"""ui_fidelity.py — design-copy fidelity measurement (stdlib only).
+
+Measures whether a re-implemented UI matches a reference, for tasks whose
+acceptance criteria name pixel/geometry fidelity (TESTING_PROTOCOLS.md
+§A4.1.2 — the T1/T2 measurement tiers; templates in APPENDIX.md §A12):
+
+  diff   REF.png CAND.png  — pixel diff with the pixelmatch v5.3.0 algorithm
+         (YIQ colorDelta + anti-aliasing detection; ported from
+         https://github.com/mapbox/pixelmatch, MIT (c) Mapbox) + diff
+         clustering, writing a diff image and a JSON report.
+  boxes  REF.json CAND.json — per-element bounding-box deltas (size/position),
+         overlap detection (non-containment intersections), and occlusion
+         verdicts (elements whose `occluded_by` list from the capture snippet
+         is non-empty).
+
+Analysis is instrumental: deterministic, offline, no model/network/deps.
+Capture (Playwright at a fixed viewport/DPR, animations frozen, fonts
+awaited, caret hidden — APPENDIX.md §A12) happens in the project's own test
+code; this script only scores the captured artifacts.
+
+Exit codes (both subcommands): 0 = pass · 1 = fail (diff/tolerance/overlap)
+· 2 = usage/IO error · 3 = image size mismatch (diff only; refused unless
+--allow-dim-mismatch, which then compares the common crop and still reports
+the mismatch).
+
+JSON schemas (version 1):
+  diff:  {"version":1,"kind":"pixel-diff","ref","cand","width","height",
+          "diff_pixels","total_pixels","diff_percent","max_diff_percent",
+          "threshold","aa":bool,"pass":bool,
+          "dimensions":{"ref":[w,h],"cand":[w,h],"mismatch":bool},
+          "aa_pixels","clusters":[{"x","y","w","h","pixels"}],"diff_image"}
+  boxes: {"version":1,"kind":"boxes","pass","tolerance_px",
+          "elements":[{"name","ref":[x,y,w,h],"cand":[x,y,w,h],"dx","dy",
+                       "dw","dh","status","occluded_by"}],
+          "missing_in_cand":[...],"extra_in_cand":[...],
+          "overlaps":[{"a","b","x","y","w","h","area"}]}
+  status: ok | moved | resized | moved+resized | occluded | missing_in_cand
+          | extra_in_cand
+
+--selftest runs in-memory synthetic checks (PNG codec roundtrip, known
+diff count/cluster, threshold behavior, dimension handling, box delta and
+overlap logic) and prints PASS/FAIL — no project files touched.
+"""
+
+import argparse
+import json
+import os
+import struct
+import sys
+import tempfile
+import zlib
+
+PNG_SIG = b"\x89PNG\r\n\x1a\n"
+
+# ==========================================================================
+# PNG codec (8-bit RGB/RGBA, non-interlaced — Playwright/browser output)
+# ==========================================================================
+
+
+def read_png(path):
+    """Return (width, height, rgba_bytes). Raises ValueError on unsupported PNG."""
+    with open(path, "rb") as f:
+        data = f.read()
+    if data[:8] != PNG_SIG:
+        raise ValueError(f"{path}: not a PNG file")
+    w = h = bitdepth = colortype = interlace = None
+    idat = b""
+    pos = 8
+    while pos + 8 <= len(data):
+        ln = int.from_bytes(data[pos:pos + 4], "big")
+        ctype = data[pos + 4:pos + 8]
+        body = data[pos + 8:pos + 8 + ln]
+        pos += 12 + ln
+        if ctype == b"IHDR":
+            w, h, bitdepth, colortype, _comp, _filt, interlace = struct.unpack(">IIBBBBB", body)
+        elif ctype == b"IDAT":
+            idat += body
+        elif ctype == b"IEND":
+            break
+    if w is None or bitdepth != 8 or interlace != 0 or colortype not in (2, 6):
+        raise ValueError(
+            f"{path}: unsupported PNG (need 8-bit RGB/RGBA, non-interlaced)")
+    raw = zlib.decompress(idat)
+    bpp = 4 if colortype == 6 else 3
+    stride = w * bpp
+    out = bytearray()
+    prev = bytearray(stride)
+    p = 0
+    for _y in range(h):
+        flt = raw[p]
+        p += 1
+        line = bytearray(raw[p:p + stride])
+        p += stride
+        if flt == 0:
+            pass
+        elif flt == 1:
+            for i in range(bpp, stride):
+                line[i] = (line[i] + line[i - bpp]) & 255
+        elif flt == 2:
+            for i in range(stride):
+                line[i] = (line[i] + prev[i]) & 255
+        elif flt == 3:
+            for i in range(stride):
+                a = line[i - bpp] if i >= bpp else 0
+                line[i] = (line[i] + ((a + prev[i]) >> 1)) & 255
+        elif flt == 4:
+            for i in range(stride):
+                a = line[i - bpp] if i >= bpp else 0
+                b = prev[i]
+                c = prev[i - bpp] if i >= bpp else 0
+                pa, pb, pc = abs(a + b - c - a), abs(a + b - c - b), abs(a + b - c - c)
+                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
+                line[i] = (line[i] + pr) & 255
+        else:
+            raise ValueError(f"{path}: unknown PNG filter {flt}")
+        out += line
+        prev = line
+    if colortype == 6:
+        rgba = bytes(out)
+    else:
+        rgba = bytearray(len(out) // 3 * 4)
+        for i in range(len(out) // 3):
+            rgba[4 * i:4 * i + 3] = out[3 * i:3 * i + 3]
+            rgba[4 * i + 3] = 255
+        rgba = bytes(rgba)
+    return w, h, rgba
+
+
+def write_png(path, w, h, rgba):
+    """Write an 8-bit RGBA PNG (filter type 0, color type 6)."""
+    raw = bytearray()
+    stride = w * 4
+    for y in range(h):
+        raw.append(0)
+        raw += rgba[y * stride:(y + 1) * stride]
+
+    def chunk(tag, body):
+        return (struct.pack(">I", len(body)) + tag + body
+                + struct.pack(">I", zlib.crc32(tag + body) & 0xFFFFFFFF))
+
+    data = (PNG_SIG
+            + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0))
+            + chunk(b"IDAT", zlib.compress(bytes(raw), 6))
+            + chunk(b"IEND", b""))
+    with open(path, "wb") as f:
+        f.write(data)
+
+
+def crop_rgba(rgba, w, h, cw, ch):
+    """Crop to (cw, ch) keeping the top-left origin."""
+    out = bytearray()
+    for y in range(ch):
+        out += rgba[(y * w) * 4:(y * w + cw) * 4]
+    return bytes(out)
+
+
+# ==========================================================================
+# pixelmatch v5.3.0 port (GREEN) — YIQ colorDelta + anti-aliasing detection,
+# faithful to https://github.com/mapbox/pixelmatch (MIT (c) Mapbox).
+# color_delta: "Measuring perceived color difference using YIQ NTSC
+# transmission color space" (Kotsarenko & Ramos, 2010); antialiased():
+# Vyšniauskas, "Anti-aliased Pixel and Intensity Slope Detector" (2009).
+# ==========================================================================
+
+
+def rgb2y(r, g, b):
+    return r * 0.29889531 + g * 0.58662247 + b * 0.11448223
+
+
+def rgb2i(r, g, b):
+    return r * 0.59597799 - g * 0.27417610 - b * 0.32180189
+
+
+def rgb2q(r, g, b):
+    return r * 0.21147017 - g * 0.52261711 + b * 0.31114694
+
+
+def _blend(c, a):
+    return 255 + (c - 255) * a
+
+
+def color_delta(img1, img2, k, m, y_only=False):
+    """Squared YIQ distance at two offsets; sign negative if img2 is darker."""
+    r1, g1, b1, a1 = img1[k], img1[k + 1], img1[k + 2], img1[k + 3]
+    r2, g2, b2, a2 = img2[m], img2[m + 1], img2[m + 2], img2[m + 3]
+    if a1 == a2 and r1 == r2 and g1 == g2 and b1 == b2:
+        return 0
+    if a1 < 255:
+        af = a1 / 255
+        r1, g1, b1 = _blend(r1, af), _blend(g1, af), _blend(b1, af)
+    if a2 < 255:
+        af = a2 / 255
+        r2, g2, b2 = _blend(r2, af), _blend(g2, af), _blend(b2, af)
+    y = rgb2y(r1, g1, b1) - rgb2y(r2, g2, b2)
+    if y_only:
+        return y
+    i = rgb2i(r1, g1, b1) - rgb2i(r2, g2, b2)
+    q = rgb2q(r1, g1, b1) - rgb2q(r2, g2, b2)
+    delta = 0.5053 * y * y + 0.299 * i * i + 0.1957 * q * q
+    return -delta if y > 0 else delta
+
+
+def has_many_siblings(img, x1, y1, width, height):
+    """True when a pixel has 3+ adjacent pixels of the same color."""
+    x0, y0 = max(x1 - 1, 0), max(y1 - 1, 0)
+    x2, y2 = min(x1 + 1, width - 1), min(y1 + 1, height - 1)
+    pos = (y1 * width + x1) * 4
+    zeroes = 1 if (x1 == x0 or x1 == x2 or y1 == y0 or y1 == y2) else 0
+    for x in range(x0, x2 + 1):
+        for y in range(y0, y2 + 1):
+            if x == x1 and y == y1:
+                continue
+            pos2 = (y * width + x) * 4
+            if (img[pos] == img[pos2] and img[pos + 1] == img[pos2 + 1]
+                    and img[pos + 2] == img[pos2 + 2]
+                    and img[pos + 3] == img[pos2 + 3]):
+                zeroes += 1
+            if zeroes > 2:
+                return True
+    return False
+
+
+def antialiased(img, x1, y1, width, height, img2):
+    """True when the pixel at (x1,y1) is likely anti-aliasing (pixelmatch rule)."""
+    x0, y0 = max(x1 - 1, 0), max(y1 - 1, 0)
+    x2, y2 = min(x1 + 1, width - 1), min(y1 + 1, height - 1)
+    pos = (y1 * width + x1) * 4
+    zeroes = 1 if (x1 == x0 or x1 == x2 or y1 == y0 or y1 == y2) else 0
+    mn = mx = 0
+    min_x = min_y = max_x = max_y = 0
+    for x in range(x0, x2 + 1):
+        for y in range(y0, y2 + 1):
+            if x == x1 and y == y1:
+                continue
+            delta = color_delta(img, img, pos, (y * width + x) * 4, True)
+            if delta == 0:
+                zeroes += 1
+                if zeroes > 2:
+                    return False
+            elif delta < mn:
+                mn = delta
+                min_x, min_y = x, y
+            elif delta > mx:
+                mx = delta
+                max_x, max_y = x, y
+    if mn == 0 or mx == 0:
+        return False
+    return ((has_many_siblings(img, min_x, min_y, width, height)
+             and has_many_siblings(img2, min_x, min_y, width, height))
+            or (has_many_siblings(img, max_x, max_y, width, height)
+                and has_many_siblings(img2, max_x, max_y, width, height)))
+
+
+def _gray_pixel(img, pos):
+    v = _blend(rgb2y(img[pos], img[pos + 1], img[pos + 2]),
+               0.1 * img[pos + 3] / 255)
+    v = int(round(v))
+    return bytes((max(0, min(255, v)),) * 3 + (255,))
+
+
+def diff_images(img1, img2, width, height, threshold=0.1, include_aa=False,
+                draw=True):
+    """Pixel-diff two RGBA buffers (same size).
+
+    Returns (diff_count, out_rgba_or_None, aa_count, diff_points) where
+    out_rgba draws: unchanged = dimmed gray, anti-aliased = yellow, differing
+    = red (pixelmatch's output convention)."""
+    if len(img1) != width * height * 4 or len(img2) != width * height * 4:
+        raise ValueError("RGBA data does not match width*height*4")
+    if img1 == img2:  # fast path if identical
+        if not draw:
+            return 0, None, 0, []
+        out = bytearray(width * height * 4)
+        for i in range(width * height):
+            out[i * 4:i * 4 + 4] = _gray_pixel(img1, i * 4)
+        return 0, bytes(out), 0, []
+    max_delta = 35215 * threshold * threshold
+    out = bytearray(width * height * 4) if draw else None
+    diff = 0
+    aa_count = 0
+    points = []
+    for y in range(height):
+        for x in range(width):
+            pos = (y * width + x) * 4
+            delta = color_delta(img1, img2, pos, pos)
+            if abs(delta) > max_delta:
+                if (not include_aa) and (
+                        antialiased(img1, x, y, width, height, img2)
+                        or antialiased(img2, x, y, width, height, img1)):
+                    aa_count += 1
+                    if draw:
+                        out[pos:pos + 4] = bytes((255, 255, 0, 255))
+                else:
+                    diff += 1
+                    points.append((x, y))
+                    if draw:
+                        out[pos:pos + 4] = bytes((255, 0, 0, 255))
+            elif draw:
+                out[pos:pos + 4] = _gray_pixel(img1, pos)
+    return diff, (bytes(out) if draw else None), aa_count, points
+
+
+# ==========================================================================
+# Diff clustering
+# ==========================================================================
+
+
+def cluster_pixels(points, gap=4, max_clusters=50):
+    """8-connected components over diff pixels, then merge bounding boxes
+    within `gap` px. Returns [{"x","y","w","h","pixels"}] sorted by size."""
+    remaining = set(points)
+    raw = []
+    while remaining:
+        seed = remaining.pop()
+        stack = [seed]
+        minx = maxx = seed[0]
+        miny = maxy = seed[1]
+        n = 1
+        while stack:
+            x, y = stack.pop()
+            for dx in (-1, 0, 1):
+                for dy in (-1, 0, 1):
+                    q = (x + dx, y + dy)
+                    if q in remaining:
+                        remaining.remove(q)
+                        stack.append(q)
+                        n += 1
+                        minx = min(minx, q[0])
+                        maxx = max(maxx, q[0])
+                        miny = min(miny, q[1])
+                        maxy = max(maxy, q[1])
+        raw.append([minx, miny, maxx, maxy, n])
+
+    def gap_between(a, b):
+        dx = max(0, max(a[0], b[0]) - min(a[2], b[2]) - 1)
+        dy = max(0, max(a[1], b[1]) - min(a[3], b[3]) - 1)
+        return max(dx, dy)
+
+    merged = True
+    while merged and len(raw) > 1:
+        merged = False
+        for i in range(len(raw)):
+            for j in range(i + 1, len(raw)):
+                if gap_between(raw[i], raw[j]) <= gap:
+                    a, b = raw[i], raw[j]
+                    raw[i] = [min(a[0], b[0]), min(a[1], b[1]),
+                              max(a[2], b[2]), max(a[3], b[3]), a[4] + b[4]]
+                    raw.pop(j)
+                    merged = True
+                    break
+            if merged:
+                break
+    raw.sort(key=lambda c: -c[4])
+    return [{"x": c[0], "y": c[1], "w": c[2] - c[0] + 1, "h": c[3] - c[1] + 1,
+             "pixels": c[4]} for c in raw[:max_clusters]]
+
+
+# ==========================================================================
+# diff subcommand
+# ==========================================================================
+
+
+def run_diff(ref_path, cand_path, out_dir, name, threshold, max_diff_percent,
+             include_aa, allow_dim_mismatch):
+    w1, h1, img1 = read_png(ref_path)
+    w2, h2, img2 = read_png(cand_path)
+    dim_mismatch = (w1, h1) != (w2, h2)
+    if dim_mismatch and not allow_dim_mismatch:
+        report = {
+            "version": 1, "kind": "pixel-diff", "ref": ref_path, "cand": cand_path,
+            "width": w1, "height": h1, "diff_pixels": None, "total_pixels": w1 * h1,
+            "diff_percent": None, "max_diff_percent": max_diff_percent,
+            "threshold": threshold, "aa": not include_aa, "pass": False,
+            "dimensions": {"ref": [w1, h1], "cand": [w2, h2], "mismatch": True},
+            "aa_pixels": None, "clusters": [], "diff_image": None,
+        }
+        _write_reports(out_dir, name, report, None)
+        print(f"[ui_fidelity] diff: size mismatch {w1}x{h1} vs {w2}x{h2} — "
+              f"refused (allow with --allow-dim-mismatch)")
+        return 3
+    w, h = min(w1, w2), min(h1, h2)
+    if dim_mismatch:
+        img1 = crop_rgba(img1, w1, h1, w, h)
+        img2 = crop_rgba(img2, w2, h2, w, h)
+    diff_px, out_rgba, aa_px, points = diff_images(
+        img1, img2, w, h, threshold=threshold, include_aa=include_aa, draw=True)
+    total = w * h
+    pct = diff_px / total * 100.0 if total else 0.0
+    clusters = cluster_pixels(points) if points else []
+    passed = (pct <= max_diff_percent) and not dim_mismatch
+    report = {
+        "version": 1, "kind": "pixel-diff", "ref": ref_path, "cand": cand_path,
+        "width": w, "height": h, "diff_pixels": diff_px, "total_pixels": total,
+        "diff_percent": round(pct, 4), "max_diff_percent": max_diff_percent,
+        "threshold": threshold, "aa": not include_aa, "pass": passed,
+        "dimensions": {"ref": [w1, h1], "cand": [w2, h2], "mismatch": dim_mismatch},
+        "aa_pixels": aa_px, "clusters": clusters,
+        "diff_image": f"ui-diff-{name}.png",
+    }
+    _write_reports(out_dir, name, report, out_rgba, (w, h))
+    verdict = "PASS" if passed else "FAIL"
+    print(f"[ui_fidelity] diff: {diff_px}/{total} px ({pct:.4f}%) | "
+          f"max {max_diff_percent:.4f}% | clusters {len(clusters)} | aa {aa_px} | "
+          f"sizes {w1}x{h1} vs {w2}x{h2} | {verdict}")
+    for c in clusters[:10]:
+        print(f"  cluster: x={c['x']} y={c['y']} w={c['w']} h={c['h']} px={c['pixels']}")
+    return 0 if passed else 1
+
+
+# ==========================================================================
+# boxes subcommand
+# ==========================================================================
+
+
+def _contains(outer, inner, tol=0.0):
+    ox, oy, ow, oh = outer
+    ix, iy, iw, ih = inner
+    return (ox - tol <= ix and oy - tol <= iy
+            and ox + ow + tol >= ix + iw and oy + oh + tol >= iy + ih)
+
+
+def boxes_report(ref, cand, tol_px, allow_overlap=(), allow_occluded=()):
+    """ref/cand: lists of {"name","x","y","w","h"[,"occluded_by"]}.
+    Returns the boxes report dict (without IO)."""
+    ref_by = {e["name"]: e for e in ref}
+    cand_by = {e["name"]: e for e in cand}
+    elements = []
+    missing = [e["name"] for e in ref if e["name"] not in cand_by]
+    extra = [e["name"] for e in cand if e["name"] not in ref_by]
+
+    # ordinal fallback for unnamed dumps
+    if missing and extra and len(ref) == len(cand):
+        for r_el, c_el in zip(ref, cand):
+            if r_el["name"] in missing and c_el["name"] in extra:
+                missing.remove(r_el["name"])
+                extra.remove(c_el["name"])
+                cand_by[r_el["name"]] = c_el
+
+    for r_el in ref:
+        name = r_el["name"]
+        c_el = cand_by.get(name)
+        if c_el is None:
+            elements.append({"name": name, "ref": _rect(r_el), "cand": None,
+                             "dx": None, "dy": None, "dw": None, "dh": None,
+                             "status": "missing_in_cand",
+                             "occluded_by": []})
+            continue
+        dx = c_el["x"] - r_el["x"]
+        dy = c_el["y"] - r_el["y"]
+        dw = c_el["w"] - r_el["w"]
+        dh = c_el["h"] - r_el["h"]
+        flags = []
+        if abs(dx) > tol_px or abs(dy) > tol_px:
+            flags.append("moved")
+        if abs(dw) > tol_px or abs(dh) > tol_px:
+            flags.append("resized")
+        occl = list(c_el.get("occluded_by") or [])
+        if occl and name not in allow_occluded:
+            flags.append("occluded")
+        elements.append({
+            "name": name, "ref": _rect(r_el), "cand": _rect(c_el),
+            "dx": round(dx, 2), "dy": round(dy, 2),
+            "dw": round(dw, 2), "dh": round(dh, 2),
+            "status": "+".join(flags) if flags else "ok", "occluded_by": occl,
+        })
+    for name in extra:
+        c_el = cand_by[name]
+        elements.append({"name": name, "ref": None, "cand": _rect(c_el),
+                         "dx": None, "dy": None, "dw": None, "dh": None,
+                         "status": "extra_in_cand", "occluded_by": []})
+
+    # overlap detection among candidate boxes (non-containment intersections)
+    overlaps = []
+    allow_pairs = {tuple(sorted(p.split(":", 1))) for p in allow_overlap}
+    rects = [(e["name"], _rect(e)) for e in cand]
+    for i in range(len(rects)):
+        for j in range(i + 1, len(rects)):
+            (na, ra), (nb, rb) = rects[i], rects[j]
+            if tuple(sorted((na, nb))) in allow_pairs:
+                continue
+            ix = max(ra[0], rb[0])
+            iy = max(ra[1], rb[1])
+            ix2 = min(ra[0] + ra[2], rb[0] + rb[2])
+            iy2 = min(ra[1] + ra[3], rb[1] + rb[3])
+            iw, ih = ix2 - ix, iy2 - iy
+            if iw <= 0 or ih <= 0:
+                continue
+            if _contains(ra, rb, 0.5) or _contains(rb, ra, 0.5):
+                continue  # parent/child containment is not a collision
+            overlaps.append({"a": na, "b": nb, "x": ix, "y": iy,
+                             "w": iw, "h": ih, "area": iw * ih})
+
+    passed = (not missing and not extra
+              and all(e["status"] == "ok" for e in elements)
+              and not overlaps)
+    return {"version": 1, "kind": "boxes", "pass": passed,
+            "tolerance_px": tol_px, "elements": elements,
+            "missing_in_cand": missing, "extra_in_cand": extra,
+            "overlaps": overlaps}
+
+
+def _rect(e):
+    return [round(e["x"], 2), round(e["y"], 2), round(e["w"], 2), round(e["h"], 2)]
+
+
+def run_boxes(ref_path, cand_path, out_dir, name, tol_px, allow_overlap, allow_occluded):
+    with open(ref_path) as f:
+        ref = json.load(f)
+    with open(cand_path) as f:
+        cand = json.load(f)
+    if not isinstance(ref, list) or not isinstance(cand, list):
+        raise ValueError("boxes inputs must be JSON arrays of element objects")
+    report = boxes_report(ref, cand, tol_px, allow_overlap, allow_occluded)
+    os.makedirs(out_dir, exist_ok=True)
+    with open(os.path.join(out_dir, f"ui-boxes-{name}.json"), "w") as f:
+        json.dump(report, f, indent=1)
+    with open(os.path.join(out_dir, f"ui-boxes-{name}.md"), "w") as f:
+        f.write("| element | status | dx | dy | dw | dh |\n|---|---|---|---|---|---|\n")
+        for e in report["elements"]:
+            f.write(f"| {e['name']} | {e['status']} | {e['dx']} | {e['dy']} "
+                    f"| {e['dw']} | {e['dh']} |\n")
+    verdict = "PASS" if report["pass"] else "FAIL"
+    print(f"[ui_fidelity] boxes: {len(report['elements'])} elements | "
+          f"missing {len(report['missing_in_cand'])} | extra {len(report['extra_in_cand'])} "
+          f"| overlaps {len(report['overlaps'])} | tol {tol_px}px | {verdict}")
+    for e in report["elements"]:
+        if e["status"] != "ok":
+            print(f"  {e['status']}: {e['name']} dx={e['dx']} dy={e['dy']} "
+                  f"dw={e['dw']} dh={e['dh']}")
+    return 0 if report["pass"] else 1
+
+
+def _write_reports(out_dir, name, report, out_rgba=None, size=None):
+    os.makedirs(out_dir, exist_ok=True)
+    if out_rgba is not None and size is not None:
+        write_png(os.path.join(out_dir, f"ui-diff-{name}.png"),
+                  size[0], size[1], out_rgba)
+    with open(os.path.join(out_dir, f"ui-diff-{name}.json"), "w") as f:
+        json.dump(report, f, indent=1)
+
+
+# ==========================================================================
+# selftest
+# ==========================================================================
+
+
+def selftest():
+    checks = 0
+    fails = []
+
+    def ok(cond, msg):
+        nonlocal checks
+        checks += 1
+        if not cond:
+            fails.append(msg)
+
+    tmp = tempfile.mkdtemp(prefix="uif-selftest-")
+
+    # 1. PNG codec roundtrip
+    w, h = 20, 12
+    px = bytes((i * 7) % 256 for i in range(w * h * 4))
+    p1 = os.path.join(tmp, "a.png")
+    write_png(p1, w, h, px)
+    w2, h2, px2 = read_png(p1)
+    ok((w2, h2) == (w, h) and px2 == px, "PNG codec roundtrip")
+
+    # 2. identical images -> 0 diff
+    d, _out, aa, pts = diff_images(px, px, w, h, 0.1, False, draw=False)
+    ok(d == 0 and aa == 0 and not pts, "identical images -> 0 diff")
+
+    # 3. known block change: 40x30 gray, black rect x10..15 y10..13 (6x4=24 px)
+    bw, bh = 40, 30
+    base = bytearray()
+    for _i in range(bw * bh):
+        base += bytes((200, 200, 200, 255))
+    cand = bytearray(base)
+    for y in range(10, 14):
+        for x in range(10, 16):
+            o = (y * bw + x) * 4
+            cand[o:o + 4] = bytes((0, 0, 0, 255))
+    base_b, cand_b = bytes(base), bytes(cand)
+    d, _out, aa, pts = diff_images(base_b, cand_b, bw, bh, 0.1, False, draw=False)
+    ok(d == 24 and aa == 0, f"block change -> exactly 24 diff px (got {d}, aa {aa})")
+    cl = cluster_pixels(pts)
+    ok(len(cl) == 1 and cl[0] == {"x": 10, "y": 10, "w": 6, "h": 4, "pixels": 24},
+       f"single cluster (10,10,6,4,24) (got {cl})")
+
+    # 4. two separated blocks -> 2 clusters
+    cand2 = bytearray(base)
+    for y in range(2, 4):
+        for x in range(2, 5):
+            o = (y * bw + x) * 4
+            cand2[o:o + 4] = bytes((0, 0, 0, 255))
+    for y in range(20, 22):
+        for x in range(30, 33):
+            o = (y * bw + x) * 4
+            cand2[o:o + 4] = bytes((0, 0, 0, 255))
+    d2, _o, _a, pts2 = diff_images(base_b, bytes(cand2), bw, bh, 0.1, False, draw=False)
+    ok(d2 == 12 and len(cluster_pixels(pts2)) == 2, "two blocks -> 2 clusters")
+
+    # 5. threshold behavior: tiny 2/255 shift is below t=0.1, 40/255 above
+    shift2 = bytearray(base)
+    for i in range(bw * bh):
+        shift2[i * 4] = shift2[i * 4 + 1] = shift2[i * 4 + 2] = 202
+    d3, _o, _a, _p = diff_images(base_b, bytes(shift2), bw, bh, 0.1, False, draw=False)
+    ok(d3 == 0, f"2/255 shift below threshold (got {d3})")
+    shift40 = bytearray(base)
+    for i in range(bw * bh):
+        shift40[i * 4] = shift40[i * 4 + 1] = shift40[i * 4 + 2] = 240
+    d4, _o, _a, _p = diff_images(base_b, bytes(shift40), bw, bh, 0.1, False, draw=False)
+    ok(d4 == bw * bh, f"40/255 shift above threshold, all cells flagged (got {d4})")
+
+    # 6. color_delta sanity: identical -> 0; black vs white -> ~32857
+    cid = bytes((10, 20, 30, 255))
+    ok(color_delta(cid, cid, 0, 0) == 0, "color_delta identical -> 0")
+    black = bytes((0, 0, 0, 255))
+    white = bytes((255, 255, 255, 255))
+    cd = abs(color_delta(black, white, 0, 0))
+    ok(abs(cd - 32857.13) < 0.5, f"color_delta black/white ~32857 (got {cd:.2f})")
+
+    # 7. boxes: delta + overlap + containment + occlusion + missing/extra
+    ref = [{"name": "nav", "x": 0, "y": 0, "w": 100, "h": 20},
+           {"name": "cta", "x": 10, "y": 40, "w": 60, "h": 20},
+           {"name": "panel", "x": 0, "y": 80, "w": 100, "h": 60}]
+    cand = [{"name": "nav", "x": 1, "y": 0, "w": 100, "h": 20},
+            {"name": "cta", "x": 13, "y": 40, "w": 60, "h": 24,
+             "occluded_by": [".banner"]},
+            {"name": "panel", "x": 0, "y": 80, "w": 100, "h": 60}]
+    rep = boxes_report(ref, cand, 2)
+    st = {e["name"]: e["status"] for e in rep["elements"]}
+    ok(st["nav"] == "ok", f"boxes: within tolerance ok (got {st['nav']})")
+    ok(st["cta"] == "moved+resized+occluded", f"boxes: flags combined (got {st['cta']})")
+    ok(not rep["pass"], "boxes: failing set -> pass False")
+
+    cand_clean = [dict(e) for e in ref]
+    cand_clean[1] = {"name": "cta", "x": 10, "y": 40, "w": 60, "h": 20}
+    ok(boxes_report(ref, cand_clean, 2)["pass"], "boxes: clean -> pass True")
+
+    ref_c = [{"name": "card", "x": 0, "y": 0, "w": 100, "h": 50}]
+    cand_c = [{"name": "card", "x": 0, "y": 0, "w": 100, "h": 50},
+              {"name": "dot", "x": 40, "y": 20, "w": 6, "h": 6}]
+    rep_c = boxes_report(ref_c, cand_c, 2)
+    ok(not rep_c["overlaps"] and "extra_in_cand" == rep_c["elements"][1]["status"],
+       "boxes: containment not an overlap; extra element flagged")
+
+    o1 = [{"name": "a", "x": 0, "y": 0, "w": 50, "h": 50},
+          {"name": "b", "x": 40, "y": 40, "w": 50, "h": 50}]
+    rep_o = boxes_report(o1, o1, 2)
+    ok(len(rep_o["overlaps"]) == 1 and rep_o["overlaps"][0]["area"] == 100,
+       f"boxes: sibling intersection -> overlap area 100 (got {rep_o['overlaps']})")
+    ok(boxes_report(o1, o1, 2, allow_overlap=("a:b",))["pass"],
+       "boxes: allow_overlap suppresses the pair")
+
+    # 8. crop helper
+    cw, ch = 20, 10
+    crop = crop_rgba(bytes(base), bw, bh, cw, ch)
+    ok(len(crop) == cw * ch * 4 and crop[:4] == bytes((200, 200, 200, 255)),
+       "crop helper")
+
+    if fails:
+        for m in fails:
+            print("SELFTEST FAIL: " + m)
+        print(f"selftest: {checks - len(fails)}/{checks} checks passed")
+        return 1
+    print(f"selftest PASS: {checks} checks")
+    return 0
+
+
+# ==========================================================================
+# CLI
+# ==========================================================================
+
+
+def main():
+    ap = argparse.ArgumentParser(
+        description="Design-copy fidelity measurement (pixel diff + DOM box deltas)")
+    ap.add_argument("--selftest", action="store_true")
+    sub = ap.add_subparsers(dest="cmd")
+
+    d = sub.add_parser("diff", help="pixel-diff two PNGs")
+    d.add_argument("ref")
+    d.add_argument("cand")
+    d.add_argument("--out", default="tests")
+    d.add_argument("--name", default="")
+    d.add_argument("--threshold", type=float, default=0.1,
+                   help="per-pixel YIQ tolerance 0-1 (pixelmatch default 0.1)")
+    d.add_argument("--max-diff-percent", type=float, default=1.0)
+    d.add_argument("--no-aa", action="store_true",
+                   help="count anti-aliased pixels as differences too")
+    d.add_argument("--allow-dim-mismatch", action="store_true",
+                   help="compare the common crop instead of refusing (still reported)")
+
+    b = sub.add_parser("boxes", help="compare DOM box dumps")
+    b.add_argument("ref")
+    b.add_argument("cand")
+    b.add_argument("--out", default="tests")
+    b.add_argument("--name", default="")
+    b.add_argument("--tol-px", type=float, default=2.0)
+    b.add_argument("--allow-overlap", default="",
+                   help="comma list a:b of expected overlaps")
+    b.add_argument("--allow-occluded", default="",
+                   help="comma list of element names allowed to be occluded")
+
+    args = ap.parse_args()
+    try:
+        if args.selftest:
+            return selftest()
+        if args.cmd == "diff":
+            name = args.name or os.path.splitext(os.path.basename(args.cand))[0]
+            return run_diff(args.ref, args.cand, args.out, name,
+                            args.threshold, args.max_diff_percent,
+                            args.no_aa, args.allow_dim_mismatch)
+        if args.cmd == "boxes":
+            name = args.name or os.path.splitext(os.path.basename(args.cand))[0]
+            return run_boxes(args.ref, args.cand, args.out, name, args.tol_px,
+                             tuple(p for p in args.allow_overlap.split(",") if p),
+                             tuple(p for p in args.allow_occluded.split(",") if p))
+        ap.print_help()
+        return 2
+    except ValueError as e:
+        print(f"[ui_fidelity] error: {e}", file=sys.stderr)
+        return 2
+
+
+if __name__ == "__main__":
+    sys.exit(main())

## FULL DIFF — repo-only files
diff --git a/CHANGELOG.md b/CHANGELOG.md
index 0d9c41a..dd68513 100644
--- a/CHANGELOG.md
+++ b/CHANGELOG.md
@@ -1,14 +1,22 @@
 # Changelog
 
 Waves of design history, newest first. Entries are moved verbatim from the README; the current state of the project is described in [README.md](README.md).
 
+## 2026-10-14: design-copy fidelity — measurement before judgment
+
+**The gap.** When a task clones a UI from an existing HTML page or a screenshot, the verifier tree grades semantics (observation-first, per-criterion verdicts) — but the criteria that actually break (a 3 px shift, an occluding overlap, a wrong box size) are *measurements*, and 2025-26 VLM research shows comparative visual measurement is exactly where vision-language judges are least reliable (TableTest; "VLMs have Tunnel Vision", NeurIPS 2025). The skill had no instrumental layer for them.
+
+**The mechanism.** TESTING_PROTOCOLS §A4.1.2 (measure-then-judge): **T0** identical capture conditions (same viewport/DPR, frozen animations, awaited fonts, hidden caret, masked dynamic regions — recipe + DOM-dump snippet in APPENDIX §A12); **T1** geometry/occlusion via `scripts/ui_fidelity.py boxes` (per-element Δsize/Δposition, missing/extra elements, non-containment overlaps, `occluded_by` from elementsFromPoint sampling at capture); **T2** pixel diff via `scripts/ui_fidelity.py diff` (pixelmatch v5.3.0 YIQ + anti-aliasing math ported to stdlib — diff image + clusters; exit 3 = size mismatch); **T3** semantics stays with the VLM, which never certifies geometry. Verifier modes are unchanged: T1/T2 are deterministic, so even `direct read` tasks get full fidelity verification.
+
+**Verification.** `--selftest` 17 checks (RED watched first), real-image E2E exit-code matrix (0/1/3), boxes fixtures detecting all five defect classes; repo verify_skill 23-file payload + unittest 26→32; dev audit fixtures 225/0/1 + mutation 41/41 unchanged; SKILL.md net-zero (48,972 B, T11), TESTING_PROTOCOLS trimmed under its 45 KB prose budget (44,985 B).
+
 ## 2026-10-12: deterministic memory delivery — the harness carries the ledger
 
 **The gap.** The working note (§A7.15) is the task-state ledger, and cue
 triggers (§A7.16) deliver memory at edit time — but a compaction boundary had
 no delivery point: "keep the note fresh before you compact" was still a
 voluntary act, and the voluntary channel measures at zero
 (arXiv:2607.20972: 0 memory reads in 114 turns with a pre-seeded store; the
 same facts delivered harness-side arrived at 138/138 compact-resumes).
 
 **The mechanism.** The gate plugin now owns three delivery points, all
diff --git a/CHANGELOG_zh.md b/CHANGELOG_zh.md
index ea700ec..b2d5587 100644
--- a/CHANGELOG_zh.md
+++ b/CHANGELOG_zh.md
@@ -1,14 +1,22 @@
 # 变更记录
 
 设计演变史，新的在前。条目从 README 原样迁移；项目当前状态见 [README_zh.md](README_zh.md)。
 
+## 2026-10-14: 拷贝保真 —— 先测量，后判定
+
+**缺口。** 从既有 HTML 页面或截图克隆 UI 时，验证器树评的是语义（观察前置、逐标准引证）——但真正翻车的标准（3px 位移、一处遮盖重叠、错误的盒子尺寸）是*测量*，而 2025-26 的 VLM 研究恰恰证明：比较式视觉测量是视觉语言裁判最不可靠的能力区（TableTest；《VLMs have Tunnel Vision》, NeurIPS 2025）。skill 此前没有针对它们的仪器层。
+
+**机制。** TESTING_PROTOCOLS §A4.1.2（measure-then-judge）：**T0** 同条件采集（同视口/DPR、冻结动画、等字体、hide caret、mask 动态区——配方与 DOM dump 片段在 APPENDIX §A12）；**T1** 几何/遮挡：`scripts/ui_fidelity.py boxes`（逐元素 Δ尺寸/位置、missing/extra、非包含重叠、采集期 elementsFromPoint 采样得到的 `occluded_by`）；**T2** 像素：`scripts/ui_fidelity.py diff`（pixelmatch v5.3.0 的 YIQ + 抗锯齿算法移植为纯 stdlib——diff 图 + 聚类；exit 3 = 尺寸失配）；**T3** 语义仍归 VLM，且 VLM 永不认证几何。verifier 模式不变：T1/T2 是确定性的，连 `direct read` 任务也获得完整保真验证。
+
+**验证。** `--selftest` 17 检查（RED 先行）；真实图 E2E 退出码矩阵（0/1/3）；boxes 夹具检出全部五类缺陷；repo verify_skill 23 文件 payload + unittest 26→32；dev audit 夹具 225/0/1 + mutation 41/41 无退化；SKILL.md 净零（48,972B，T11），TESTING_PROTOCOLS 瘦身至 45KB 散文预算内（44,985B）。
+
 ## 2026-10-12: 确定性记忆投递 —— 让 harness 押送账本
 
 **缺口。** 工作笔记（§A7.15）是任务状态账本，cue 触发（§A7.16）在编辑时刻投递记忆——但压缩边界没有任何投递点：「压缩前自觉更新 note」仍是自愿行为，而自愿通道的实测值是零（arXiv:2607.20972：预置知识库下 114 轮 0 次主动查阅；同样的事实由 harness 投递则 138/138 次压缩-恢复全部送达）。
 
 **机制。** gate 插件现在负责三个投递点，全部在 opencode 1.18.35 真机验证后才发布：工作笔记被推进每次压缩摘要 prompt（`experimental.session.compacting`）、在每个 `session.compacted` 事件后的首个请求以合成 resume 消息重注入、在会话首次受门管的写入携带一行指针。投递计数落在 `.vibeweaver/state.json`（`memoryDeliveries`）。v2 新一代宿主路径（`ctx.session.hook`）已守卫式注册，随 API 就绪自动生效。
 
 **r1 修正（独立评审 + 实测证据）。** 初版经 `experimental.chat.messages.transform` 注入 `{role, content}` 消息；1.18.35 该通道实际吃 `{info, parts}[]`，注入触发即崩宿主（此前"已验证"的探针运行实为 UnknownError 收场）。resume 投递改走 `experimental.chat.system.transform`（按会话键控、`output.system` 字符串数组），v1 事件信封读 `properties`；终验：5 次 compact-context + 4 次 compact-resume 投递、零错误、任务完成。
 
 **r2（wave24）：harness 快照。** 边界投递在源文件中途消失后依然生效：插件保留有界副本（`.vibeweaver/memory-snapshot.json`），`tests/working_note.md` 消失后从快照投递并明确标注来源。删源实测：第 3 步后删文件、5 次压缩会话投递 5/5（compat D8 回归锁定）。
 
diff --git a/README.md b/README.md
index 6c48ea1..1f1c20e 100644
--- a/README.md
+++ b/README.md
@@ -863,20 +863,40 @@ works, but results take a small hit. The division of labor:
   mode. The mode is fixed per task, and every captured file is graded with
   `vision.py --detail high`.
 - If the environment is lacking, the loop degrades gracefully. No ffmpeg → grade the
   raw webm via frame-sampling. Model can't hear audio → mm-sensor reports the skip
   explicitly and the loop continues on video + screenshots. Audio is an added
   signal, never a criterion by itself.
 
 In one line: vibeweaver decides *what must be captured*; the verifier (model-native
 or mm-sensor) decides *what the evidence actually says*.
 
+## Design-copy fidelity: measurement before judgment
+
+When the acceptance criteria name pixel or geometry fidelity — copying a page from
+an existing HTML source or a screenshot — vibeweaver adds a third evidence channel
+beside the verifier tree: §A4.1.2's measure-then-judge tiers. The point is not to
+look harder: 2025-26 VLM research shows comparative visual measurement (a 3 px
+shift, an occluding overlap, a wrong box size) is exactly what vision-language
+judges are least reliable at, so geometry is never certified by a model's eye.
+
+- **T1 geometry/occlusion** — element-box dumps from both sides feed
+  `scripts/ui_fidelity.py boxes`: per-element Δsize/Δposition, missing/extra
+  elements, non-containment overlaps, and `occluded_by` (elementsFromPoint
+  sampling at capture time).
+- **T2 pixel** — same-condition captures feed `scripts/ui_fidelity.py diff`
+  (pixelmatch v5.3.0 math ported to stdlib: YIQ color delta + anti-aliasing
+  detection) and return a diff image plus a cluster list for diagnosis.
+- **T3 semantics** stays §A4.1.1 (VLM observation-first grading). Verifier modes
+  are unchanged — T1/T2 are deterministic, so even `direct read` tasks get full
+  fidelity verification. Capture recipe + DOM-dump snippet: APPENDIX §A12.
+
 ## Stack compatibility
 
 vibeweaver is stack-agnostic. It never assumes a language, framework, or database:
 
 - New projects: declare the stack, or the skill asks once before scaffolding. Then
   it generates design docs, `config.toml` layout, `script/` lifecycle scripts, and
   dependency manifests around your stack.
 - Existing projects: it reads what's already there (memory, config, scripts,
   structure) and adapts every rule to match. It will not "helpfully" introduce
   React into your Vue project.
@@ -938,27 +958,28 @@ have that kind of token budget. Honestly, I don't know whether running both make
 the agent's context explode and give up; untested, feedback welcome.
 
 ## Files
 
 | File                                                        | Purpose                                                                                                                                                                        |
 | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
 | `SKILL.md`                                                  | The binding operational contract + router (~48 KB, size-guarded)                                                                                                               |
 | `COMPLETION_GATE.md`                                        | Completion output spec · artifact gates · §AUDIT audit protocol · pre-output checklist                                                                                         |
 | `CODING_PRINCIPLES.md`                                      | The 4 iron rules (Think Before Coding · Simplicity First · Surgical Changes · Goal-Driven Execution) + Fowler's 12-smell reviewer baseline                                     |
 | `ENGINEERING_STD.md`                                        | Detailed engineering standards                                                                                                                                                 |
-| `REFERENCE.md` / `APPENDIX.md`                              | Part B/C workflow full text + §A5.1 / executable templates (§A1–§A9, §A11 oracle + checker)                                                                                    |
-| `TESTING_PROTOCOLS.md`                                      | §A4.1 loop + §A4.6 debugging + canonical §A4.7–§A4.11 protocols (§A4.11 modes/pause)                                                                                           |
+| `REFERENCE.md` / `APPENDIX.md`                              | Part B/C workflow full text + §A5.1 / executable templates (§A1–§A12: scripts, workflow traces, oracle + checker, design-copy capture)                                                                                    |
+| `TESTING_PROTOCOLS.md`                                      | §A4.1 loop + §A4.1.1/§A4.1.2 fidelity + §A4.6 debugging + canonical §A4.7–§A4.11 protocols (§A4.11 modes/pause)                                                                                           |
 | `WORKFLOWS_EXTENDED.md`                                     | §M dual modes + Class-E list + ADR/PAUSED formats · C4 audit / C5 deploy / C6 ops / C7 non-web / S1 spike · profile reference                                                  |
 | `MEMORY_RULES.md` / `MEMORY_TEMPLATES.md`                   | Project memory subsystem                                                                                                                                                       |
 | `VERIFICATION_UPGRADES.md`                                  | §V1 FCV · §V2 test integrity · §V3 coverage honesty · §V4 adversarial review · §V5 lanes · §V11 task class + doc-skill delegation and the DOC-asset render gate               |
 | `scripts/assert_artifacts.py`                               | The canonical assertion script projects copy into `tests/` (19 groups: artifact presence, evidence integrity, diagnosis/claim lint, secret scan, test-change guard, risk-tier, DOC-asset render gate, exec-check, task-class coherence, working-note lifecycle) |
 | `scripts/mm_probe.py`                                       | Behavioral self-multimodality probe (verifier selection, COV-5)                                                                                                                |
+| `scripts/ui_fidelity.py`                                    | Design-copy fidelity measurement (§A4.1.2): pixel diff (pixelmatch v5.3.0 port) + clusters, DOM box Δ/overlap/occlusion verdicts — stdlib only                                  |
 | `scripts/scan_secrets.py`                                   | Standalone secret scan for the completion checklist (assert group 14) — credential-looking strings on the change-wave diff                                                      |
 | `scripts/backlog_check.py`                                  | Backlog-ledger guard — fails any `passes: true` that no executed-test log line names                                                                                           |
 | `vibeweaver-gate.js`                                        | The stop-hook plugin (opencode) + mechanized stall observer                                                                                                                    |
 | `vibeweaver-audit.js`                                       | Three-tier mechanical auditor (Tier 0/1/2), session-scoped RED latch, journaled auto-release, stale-latch healing                                                              |
 | `scripts/vibeweaver-audit-core.js`                          | Pure triage core (headless-testable)                                                                                                                                           |
 | `scripts/audit_selftest.mjs` / `scripts/mutation_sweep.mjs` | 225 fixture checks (T24 loop-guard, T25 task-class, T26 final-run, T27 stop-guard, T29–T33 latch-release suites) / 41 mutation checks, including the latch-release regressions                                                      |
 | `install.sh` / `install.bat`                                | Installers (skill files + both plugins)                                                                                                                                        |
 
 ## Testing
 
diff --git a/README_zh.md b/README_zh.md
index e4b7109..87f14c4 100644
--- a/README_zh.md
+++ b/README_zh.md
@@ -358,20 +358,28 @@ vibeweaver 和 [mm-sensor](https://github.com/logandoo/mm-sensor) 建议一起
 
 - **验证器三段树（COV-5，行为探测，不靠自宣称）。** 任务开始时 vibeweaver 先跑自多模态行为探针 `scripts/mm_probe.py`：生成一张带 token 和颜色的探针图（`tests/probe_vision.png`），模型用 Read 读它并报告看到的 token+颜色，再 `--check` 校验。
 - **PASS** → 宣布 `Verifier: model-native [image]`，模型按 §A4.1.1 视觉验证协议自读截图（观察前置 · 逐标准引证 · DOM/日志交叉核验 · UNCERTAIN=FAIL）。**FAIL** 且装了 mm-sensor → 宣布 `Verifier: mm-sensor [video+audio|video|image]`，独立打分。两者都没有 → `Verifier: direct read`（以 DOM/日志核验为主）。
 - vibeweaver 负责让证据存在。它的规则逼着 agent 真的把应用跑起来、用 Playwright 驱动、把截图/操作录屏/页面音频留在磁盘上。
 - mm-sensor 负责独立打分。写代码的和打分的是两个角色：mm-sensor 是验证器时，写代码的模型被明令禁止给自己的截图打分（自评即违规，没有例外）。只装 vibeweaver 时，模型过不了自多模态探针就退回「直接读图」的自评模式，弱一截，还得额外拿 DOM 和日志交叉核对。
 - 能力检测决定采多少证据。任务开始时 vibeweaver 跑一次 `vision.py --probe`，问清楚 mm-sensor 背后的模型到底能感知什么。全模态模型拿到 `[video+audio]` 模式：Playwright 录下全流程视频、用 Web Audio 抓页面音频，外加一张终态截图。只认图的模型降级到 `[video]` 或 `[image]` 模式。模式每任务固定一次，每份采集的文件都用 `vision.py --detail high` 评分。
 - 如果系统环境不充分，也会降级运行。没有 ffmpeg → 直接用原始 webm 帧采样评分。模型听不了音频 → mm-sensor 明确报告跳过，循环继续用视频加截图跑。音频永远只是加分项，本身不构成验收标准。
 
 一句话：vibeweaver 决定*该采什么、而且必须采*；验证器（model-native 或 mm-sensor）决定*证据到底说了什么*。
 
+## 拷贝保真：先测量，后判定
+
+当验收标准点名像素或几何保真——从既有 HTML 或截图拷贝一个页面——vibeweaver 会在验证器树之外加上第三条证据通道：§A4.1.2 的 measure-then-judge 三层。重点不是「看得更仔细」：2025-26 的 VLM 研究显示，比较式视觉测量（3px 位移、一处遮盖重叠、错误的盒子尺寸）恰是视觉语言裁判最不可靠的能力区，因此几何永远不由模型肉眼认证。
+
+- **T1 几何/遮挡**——双端元素盒子 dump 喂给 `scripts/ui_fidelity.py boxes`：逐元素 Δ尺寸/Δ位置、missing/extra 元素、非包含重叠、`occluded_by`（采集时 elementsFromPoint 采样）。
+- **T2 像素**——同条件采集喂给 `scripts/ui_fidelity.py diff`（pixelmatch v5.3.0 的 YIQ 色差 + 抗锯齿检测算法移植为纯 stdlib），产出 diff 图 + 差异聚类用于诊断。
+- **T3 语义**仍归 §A4.1.1（VLM 观察前置评分）。verifier 模式不变——T1/T2 是确定性的，连 `direct read` 任务也获得完整保真验证。采集配方 + DOM dump 片段：APPENDIX §A12。
+
 ## 技术栈兼容
 
 vibeweaver 与技术栈无关，从不假设语言、框架或数据库：
 
 - 新项目：报上技术栈，或者它会在开工前问一次。然后围绕这个技术栈生成设计文档、`config.toml` 布局、`script/` 生命周期脚本和依赖清单。
 - 存量项目：它先读现场（记忆、配置、脚本、目录结构），再让每条规则去适配现状。它不会「好心」往 Vue 项目里塞 React。
 - Windows：放心，`install.bat` 和 `script/windows/` 都在。
 
 ### 默认技术栈，以及怎么改
 
@@ -409,27 +417,28 @@ vibeweaver 与技术栈无关，从不假设语言、框架或数据库：
 当然，一起上之后 agent 会不会因为上下文爆炸而彻底不干了，没试过不知道，欢迎测试反馈。
 
 ## 文件清单
 
 | 文件                                                  | 用途                                                                                                               |
 | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
 | `SKILL.md`                                          | 绑定操作契约 + 路由器（767 行，约 47.8KB，有体积守卫）                                                                               |
 | `COMPLETION_GATE.md`                                | 完成输出规格 · 构件门禁 · §AUDIT 审计协议 · 预输出清单                                                                              |
 | `CODING_PRINCIPLES.md`                              | 4 条铁律（Think Before Coding · Simplicity First · Surgical Changes · Goal-Driven Execution）+ Fowler 12 项 smell 评审基线 |
 | `ENGINEERING_STD.md`                                | 工程标准细则                                                                                                           |
-| `REFERENCE.md` / `APPENDIX.md`                      | Part B/C 流程全文 + §A5.1 / 可执行模板（§A1–§A9、§A11 受信 oracle + checker）                                                  |
-| `TESTING_PROTOCOLS.md`                              | §A4.1 循环 + §A4.6 调试 + §A4.7–§A4.11 规范文本（§A4.11 模式/暂停协议）                                                          |
+| `REFERENCE.md` / `APPENDIX.md`                      | Part B/C 流程全文 + §A5.1 / 可执行模板（§A1–§A12：脚本、工作流 trace、受信 oracle + checker、拷贝保真采集）                                                  |
+| `TESTING_PROTOCOLS.md`                              | §A4.1 循环 + §A4.1.1/§A4.1.2 保真 + §A4.6 调试 + §A4.7–§A4.11 规范文本（§A4.11 模式/暂停协议）                                                          |
 | `WORKFLOWS_EXTENDED.md`                             | §M 双模式 + Class-E 清单 + ADR/PAUSED 格式 · C4 审计 / C5 部署 / C6 运维 / C7 非 Web / S1 spike · 项目画像参照                       |
 | `MEMORY_RULES.md` / `MEMORY_TEMPLATES.md`           | 项目记忆子系统                                                                                                          |
 | `VERIFICATION_UPGRADES.md`                          | §V1 FCV · §V2 测试完整性 · §V3 覆盖诚实 · §V4 对抗评审 · §V5 车道 · §V11 任务分类 + doc-skill 委托与 DOC-asset render 门                        |
 | `scripts/assert_artifacts.py`                       | 规范断言脚本，项目复制进 `tests/` 使用（19 组：产物存在性、证据完整性、诊断/声明 lint、secret scan、test-change guard、risk-tier、DOC-asset render 门、exec-check、任务分类一致性、working-note 生命周期） |
 | `scripts/mm_probe.py`                               | 行为化多模态自探针（COV-5 验证器选择）                                                                                           |
+| `scripts/ui_fidelity.py`                            | 拷贝保真测量（§A4.1.2）：像素 diff（pixelmatch v5.3.0 移植）+ 聚类、DOM 盒子 Δ/重叠/遮挡判定——纯 stdlib                            |
 | `scripts/scan_secrets.py`                           | 独立的 secret 扫描（断言第 14 组）——扫变更波 diff 上的凭据样字符串                                                                      |
 | `scripts/backlog_check.py`                          | backlog 账本守卫——任何没有执行测试行点名的 `passes: true` 判失败                                                                        |
 | `vibeweaver-gate.js`                                | stop hook 插件（opencode）+ 机械化停滞观测                                                                                  |
 | `vibeweaver-audit.js`                               | 三层机械审计器（Tier 0/1/2），会话级 RED 锁存、带留痕的自动释放、陈旧锁存自愈                                                                   |
 | `scripts/vibeweaver-audit-core.js`                  | 纯裁决核心（可无头测试）                                                                                                     |
 | `scripts/audit_selftest.mjs` / `mutation_sweep.mjs` | 225 项 fixture 检查（T24 loop-guard、T25 任务分类、T26 final-run、T27 stop-guard、T29–T33 锁存释放套件）/ 41 项变异检查，含锁存释放回归                                                    |
 | `install.sh` / `install.bat`                        | 安装脚本（skill 文件 + 两个插件）                                                                                            |
 
 ## 测试
 
diff --git a/tests/test_ui_fidelity.py b/tests/test_ui_fidelity.py
new file mode 100644
index 0000000..65efb3f
--- /dev/null
+++ b/tests/test_ui_fidelity.py
@@ -0,0 +1,119 @@
+"""Unit tests for vibeweaver/scripts/ui_fidelity.py (design-copy fidelity, §A4.1.2)."""
+import importlib.util
+import json
+import pathlib
+import subprocess
+import sys
+import tempfile
+import unittest
+
+ROOT = pathlib.Path(__file__).resolve().parent.parent
+SCRIPT = ROOT / "vibeweaver" / "scripts" / "ui_fidelity.py"
+
+
+def load_module():
+    spec = importlib.util.spec_from_file_location("ui_fidelity_under_test", SCRIPT)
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
+class Diff(unittest.TestCase):
+    def setUp(self):
+        self.tmp = tempfile.TemporaryDirectory()
+        self.dir = pathlib.Path(self.tmp.name)
+        self.mod = load_module()
+        self.w, self.h = 30, 10
+        base = bytearray()
+        for _ in range(self.w * self.h):
+            base += bytes((180, 180, 180, 255))
+        self.base = bytes(base)
+        cand = bytearray(base)
+        for y in range(2, 5):        # 4x3 black block at x=3,y=2
+            for x in range(3, 7):
+                o = (y * self.w + x) * 4
+                cand[o:o + 4] = bytes((0, 0, 0, 255))
+        self.ref_png = self.dir / "ref.png"
+        self.cand_png = self.dir / "cand.png"
+        self.mod.write_png(str(self.ref_png), self.w, self.h, self.base)
+        self.mod.write_png(str(self.cand_png), self.w, self.h, bytes(cand))
+
+    def tearDown(self):
+        self.tmp.cleanup()
+
+    def test_identical_passes(self):
+        r = run("diff", str(self.ref_png), str(self.ref_png),
+                "--out", str(self.dir), "--name", "same")
+        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
+        self.assertIn("PASS", r.stdout)
+
+    def test_block_change_fails_with_cluster(self):
+        r = run("diff", str(self.ref_png), str(self.cand_png),
+                "--out", str(self.dir), "--name", "blk",
+                "--max-diff-percent", "0.1")
+        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
+        report = json.loads((self.dir / "ui-diff-blk.json").read_text())
+        self.assertEqual(report["diff_pixels"], 12)
+        self.assertEqual(len(report["clusters"]), 1)
+        c = report["clusters"][0]
+        self.assertEqual((c["x"], c["y"], c["w"], c["h"]), (3, 2, 4, 3))
+        self.assertTrue((self.dir / "ui-diff-blk.png").exists())
+
+    def test_size_mismatch_refused(self):
+        small = self.dir / "small.png"
+        self.mod.write_png(str(small), self.w, 5, self.base[: self.w * 5 * 4])
+        r = run("diff", str(self.ref_png), str(small),
+                "--out", str(self.dir), "--name", "dim")
+        self.assertEqual(r.returncode, 3, r.stdout + r.stderr)
+
+    def test_allow_dim_mismatch_still_fails_but_reports(self):
+        small = self.dir / "small.png"
+        self.mod.write_png(str(small), self.w, 5, self.base[: self.w * 5 * 4])
+        r = run("diff", str(self.ref_png), str(small),
+                "--out", str(self.dir), "--name", "dim2", "--allow-dim-mismatch")
+        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
+        report = json.loads((self.dir / "ui-diff-dim2.json").read_text())
+        self.assertTrue(report["dimensions"]["mismatch"])
+        self.assertEqual(report["diff_pixels"], 0)   # crop rows are identical
+
+
+class Boxes(unittest.TestCase):
+    def test_flags_pass_and_overlap_rules(self):
+        mod = load_module()
+        ref = [{"name": "a", "x": 0, "y": 0, "w": 10, "h": 10},
+               {"name": "b", "x": 12, "y": 0, "w": 10, "h": 10}]
+        cand = [{"name": "a", "x": 3, "y": 0, "w": 10, "h": 10,
+                 "occluded_by": [".x"]},
+                {"name": "b", "x": 12, "y": 0, "w": 10, "h": 10}]
+        rep = mod.boxes_report(ref, cand, 2)
+        st = {e["name"]: e["status"] for e in rep["elements"]}
+        self.assertEqual(st["a"], "moved+occluded")
+        self.assertFalse(rep["pass"])
+        self.assertTrue(mod.boxes_report(ref, ref, 2)["pass"])
+
+        # sibling intersection flagged; parent/child containment is not
+        sib = [{"name": "x", "x": 0, "y": 0, "w": 10, "h": 10},
+               {"name": "y", "x": 5, "y": 5, "w": 10, "h": 10}]
+        rep2 = mod.boxes_report(sib, sib, 2)
+        self.assertEqual(len(rep2["overlaps"]), 1)
+        nested = [{"name": "x", "x": 0, "y": 0, "w": 10, "h": 10},
+                  {"name": "z", "x": 2, "y": 2, "w": 3, "h": 3}]
+        rep3 = mod.boxes_report(nested, nested, 2)
+        self.assertEqual(len(rep3["overlaps"]), 0)
+        self.assertTrue(rep3["pass"])
+
+
+if __name__ == "__main__":
+    unittest.main()
diff --git a/verify_skill.py b/verify_skill.py
index 6bdd800..e464beb 100644
--- a/verify_skill.py
+++ b/verify_skill.py
@@ -32,20 +32,21 @@ MARKERS = [
     "risk-tier", "secret-approved", "DOC-asset render gate", "exec-check",
     "working_note", "working-note",
 ]
 PAYLOAD_FILES = [
     "SKILL.md", "COMPLETION_GATE.md", "CODING_PRINCIPLES.md", "ENGINEERING_STD.md",
     "REFERENCE.md", "APPENDIX.md", "MEMORY_TEMPLATES.md", "MEMORY_RULES.md",
     "TESTING_PROTOCOLS.md", "WORKFLOWS_EXTENDED.md", "VERIFICATION_UPGRADES.md",
     "scripts/assert_artifacts.py", "scripts/vibeweaver-audit-core.js",
     "scripts/audit_selftest.mjs", "scripts/mutation_sweep.mjs",
     "scripts/mm_probe.py", "scripts/backlog_check.py", "scripts/scan_secrets.py",
+    "scripts/ui_fidelity.py",
     "vibeweaver-gate.js", "vibeweaver-audit.js", "install.sh", "install.bat",
 ]
 INSTALLED_DOCS = [
     "SKILL.md", "COMPLETION_GATE.md", "CODING_PRINCIPLES.md", "ENGINEERING_STD.md",
     "REFERENCE.md", "APPENDIX.md", "MEMORY_TEMPLATES.md", "MEMORY_RULES.md",
     "TESTING_PROTOCOLS.md", "WORKFLOWS_EXTENDED.md", "VERIFICATION_UPGRADES.md",
 ]
 JS_PAYLOAD = [
     "vibeweaver-gate.js", "vibeweaver-audit.js", "scripts/vibeweaver-audit-core.js",
     "scripts/audit_selftest.mjs", "scripts/mutation_sweep.mjs",
@@ -169,30 +170,34 @@ def main():
     sh = (PAYLOAD / "install.sh").read_text(encoding="utf-8")
     for doc in INSTALLED_DOCS:
         if '"%s"' % doc not in sh:
             fail("install.sh does not install %s" % doc)
     if "scripts/assert_artifacts.py" not in sh:
         fail("install.sh does not install scripts/assert_artifacts.py")
     if 'cp "${SCRIPT_DIR}/scripts/backlog_check.py"' not in sh:
         fail("install.sh does not install scripts/backlog_check.py")
     if 'cp "${SCRIPT_DIR}/scripts/scan_secrets.py"' not in sh:
         fail("install.sh does not install scripts/scan_secrets.py")
+    if 'cp "${SCRIPT_DIR}/scripts/ui_fidelity.py"' not in sh:
+        fail("install.sh does not install scripts/ui_fidelity.py")
     bat = (PAYLOAD / "install.bat").read_text(encoding="utf-8")
     for doc in INSTALLED_DOCS:
         if doc not in bat:
             fail("install.bat does not install %s" % doc)
     if "scripts\\assert_artifacts.py" not in bat:
         fail("install.bat does not install scripts\\assert_artifacts.py")
     if "scripts\\backlog_check.py" not in bat:
         fail("install.bat does not install scripts\\backlog_check.py")
     if "scripts\\scan_secrets.py" not in bat:
         fail("install.bat does not install scripts\\scan_secrets.py")
+    if "scripts\\ui_fidelity.py" not in bat:
+        fail("install.bat does not install scripts\\ui_fidelity.py")
 
     # 9) plugin + helper script syntax (best effort — node optional locally, present in CI)
     node = shutil.which("node")
     if node:
         with tempfile.TemporaryDirectory() as td:
             for i, rel in enumerate(JS_PAYLOAD):
                 src = PAYLOAD / rel
                 suffix = ".mjs" if rel.endswith(".mjs") else ".js"
                 tmp = pathlib.Path(td) / (("payload_%d" % i) + suffix)
                 tmp.write_text(src.read_text(encoding="utf-8"), encoding="utf-8")
