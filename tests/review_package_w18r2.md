# Scoped Re-Review Package — W18 batch1 round-1 fixes

Range: 8aceebc..42efbf1

 COMPLETION_GATE.md           |  107 +-
 ENGINEERING_STD.md           |    7 +-
 scripts/assert_artifacts.py  |   32 +-
 tests/acceptance.md          |    2 +-
 tests/assert_artifacts.py    |   32 +-
 tests/plugin_compat_test.mjs |   67 +-
 tests/review_package.md      | 2277 ++++++++++++++++++------------------------
 tests/test_assert_groups.py  |   34 +-
 vibeweaver-audit.js          |   20 +-
 vibeweaver-gate.js           |   24 +-
 10 files changed, 1219 insertions(+), 1383 deletions(-)

diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index e4f1065..45ea9df 100644
--- a/COMPLETION_GATE.md
+++ b/COMPLETION_GATE.md
@@ -185,55 +185,51 @@ python3 tests/assert_artifacts.py [--existing] [--backend-only] --final   # --fi
 | 4 | `memory/MEMORY.md` exists, has ≥1 topic-file link, and ≥1 topic `.md` besides MEMORY.md exists | A7.9 / A7.10 |
 | 5 | `script/linux/start.sh` + `stop.sh` + `restart.sh` exist and are executable (`project_build.sh` too, unless `--backend-only`) | A2 / COV-2 |
 | 6 | new-project tasks (no `--existing`): git repo exists with ≥2 commits (`git init` + initial commit + final commit; `git log --oneline` count) | C1 step 1/15, A9 |
 | 7 | §A5 design docs exist: `FLOW_DESIGN.html` + `DATABASE_DESIGN.html` + `BACKEND_DESIGN.html` (+ `PAGE_DESIGN.html` unless `--backend-only`) — skipped with `--existing` | A5 / C1 step 2 |
 | 8 | new-project tasks (no `--existing`): `README.md` or `README.html` exists, AND `requirements.txt` exists (backend; `package.json` for frontend projects) | C1 step 15 |
 | 9 | Modify-Existing (`--existing`): `verification_log.md` contains `Baseline verified GREEN` or `COV-9 skipped` | COV-9 |
 | 10 | every `tests/workflows/*.trace.log` cited in `verification_log.md` exists and >0 bytes | A4.7b |
 | 11 | every `tests/*.webm` / `tests/*.wav` / `tests/*.mp4` / `tests/*.mp3` cited in `verification_log.md` exists and >0 bytes | A4.1 Step 2/3 |
-| 12 | every `- iter N FAIL:` log line carries its `diagnosis:` clause, and (12b log-format lint) the clause is substantive — ≥10 chars, not a placeholder token (`-`/`?`/`none`/`na`/`idk`/`unknown`/`tbd`) | A4.1 Step 4 |
-| 13 | no claim word (verified/confirmed/validated/tested/proven + Chinese 已验证/已确认/已测试…) appears on a prose log line without a coverage scope on that same line (fenced blocks, headings, tables, iter/baseline lines exempt) | A4.4 claim rule |
-| 14 | **secret scan** — no credential-looking string (AWS access key · `-----BEGIN … PRIVATE KEY-----` block · `ghp_`/`github_pat_`/`xox*`/`sk-` incl. `sk-proj-`/`sk-ant-` tokens · JSON or k=v form `api_key`/`secret`/`password`/`token` `= value` with value ≥12 chars; unquoted reference/call values like `os.environ.get(…)`/`config.x`/`self.x` are NOT flagged) appears on an ADDED line of the change-wave diff (per-commit patches of newest `backup: before changes` commit..HEAD + uncommitted; no backup commit → last commit + uncommitted; untracked non-ignored + ignored secret-named files (`.env*`, keys/certs) are scanned whole). Lines carrying a placeholder marker (example/sample/dummy/placeholder/changeme/redacted/fake/`<…>`) are exempt; `*.md` hits print WARN but do not FAIL; any `assert_artifacts.py` is never scanned. **User-approved credentials:** a `vw-approved` marker exempts a line ONLY when the line also matches a credential pattern (prose mentions are no-ops) AND `verification_log.md` carries the path-scoped pairing `- secret-approved: <path> — <reason>` (marker count per path ≤ approvals; pairing failure FAILs regardless of file type) | A4.4 content gate |
-| 15 | **test-change guard** — no REMOVED assertion line (`assert` · `self.assert*` · `expect(` · `pytest.raises` · `require(` · `def test_` · `it(` · `test(` · `func Test` · `@Test`) in a test code file (path segment `test`/`tests`/`__tests__`/`spec` or `test_*`/`*_test.*`/`*.test.*`/`*.spec.*` basename; code extensions only — whole-file deletions included) unless `verification_log.md` carries a `- test-change: <path> — <reason>` line. An agent fixing code must not silently weaken the check on that code; NEW test files in the wave need their own `- test-change:` line too (C3b hash baseline) | A4.8 test integrity |
-| 16 | **risk-tier** — when the change-wave diff or an untracked file touches a risk-tier code path (`auth`/`security`/`payment`/`billing`/`crypto`/`migration`/`permission`/`acl` path segment; code extensions only — deletions included), `tests/review_package.md` exists and >0 bytes — A4.9 review is non-skippable for risk-tier paths (existence check; package FRESHNESS is enforced by the §A4.9 scoped re-review process) | A4.9 risk tiering |
-| 17a | **DOC-asset render gate (§V11.9)** — when the change wave DELIVERS an office/document asset (`docx/doc/xlsx/xls/pptx/ppt/pdf/odt/ods/odp/rtf/odg/epub/mht/docm/xlsm/pptm`, whole-wave scope: `backup: before changes`..HEAD + uncommitted + untracked, deletions excluded), `tests/verification_log.md` carries a `render:` line naming that asset bound to existing >0-byte page evidence in `tests/` (png/webm, `probe_vision.*` excluded) — or `render: <asset> — N/A (<named missing toolchain: soffice/libreoffice/pymupdf/pdftoppm/poppler/imagemagick>)`. **NO RENDER, NO DONE**; fires in EVERY class (a mixed CODE wave shipping a docx owes the same render) | §V11.9 render gate |
-| 17b | **exec-check (§V11.9)** — every delivered office asset also needs a recorded executable-behavior check: an `exec-check:` line naming the asset with `clean` or `escalat…` (vbaProject.bin / PDF JavaScript / macro sheet — `escalated → Class CODE` promotes the wave) | §V11.9 delivery exec-check |
-| 18 | **task-class coherence (COV-13)** — `--class DOC\|CONFIG\|CODE` (or the log's `- class:` first entry of the current task block) N/A's only the class's structurally-free groups (DOC: memory 4 + service-lifecycle 5; CONFIG: memory 4 when the log carries `- memory: na (<why>)`); a `--class` flag contradicting the log's class is a NAMED failure (§V11.7 one class per task); a class never weakens an applicable group | COV-13 / §V11 |
-| 19 | **working-note lifecycle (§A7.15, `--final` only)** — `tests/working_note.md` must NOT exist at completion time: the task working memory is distilled into `memory/` (A7.9) and deleted before the completion table; a leftover is an undistilled lesson or zombie state leaking into the next task | A7.15 / A7.10 check 6 |
-| 20 | **working-note creation side** — ≥2 iterations or a FAIL requires `- working-note:` lifecycle lines (created → updated → distilled → deleted) or `na (<why>)` in the current task block | §A7.15 |
+| 12 | every `- iter N FAIL:` line carries `diagnosis:`, and (12b) the clause is substantive — ≥10 chars, not a placeholder (`-`/`?`/`none`/`na`/`idk`/`unknown`/`tbd`) | A4.1 Step 4 |
+| 13 | no claim word (verified/confirmed/validated/tested/proven + 已验证/已确认/已测试…) on a prose log line without a coverage scope on that line (fences, headings, tables, iter/baseline lines exempt) | A4.4 claim rule |
+| 14 | **secret scan** — no credential-looking string (AWS key · PRIVATE KEY block · `ghp_`/`github_pat_`/`xox*`/`sk-` tokens · k=v `api_key`/`secret`/`password`/`token` = ≥12-char value; reference/call values like `os.environ.get(…)`/`config.x` NOT flagged) on an ADDED diff line (newest `backup: before changes`..HEAD + uncommitted; untracked + ignored secret-named files (`.env*`, keys/certs) scanned whole); placeholder-marked lines (example/dummy/…) exempt; `*.md` hits WARN only; `assert_artifacts.py` never scanned. **User-approved credentials:** `vw-approved` exempts a line ONLY when the line matches a credential pattern AND the log pairs `- secret-approved: <path> — <reason>` (≤1 approval per path, pairing failure FAILs) | A4.4 content gate |
+| 15 | **test-change guard** — no REMOVED assertion line (`assert` · `self.assert*` · `expect(` · `pytest.raises` · `require(` · `def test_` · `it(` · `test(` · `func Test` · `@Test`) in a test code file (path segment `test`/`tests`/`__tests__`/`spec` or `test_*`/`*_test.*`/`*.test.*`/`*.spec.*`; code exts; whole-file deletions included) without a `- test-change: <path> — <reason>` log line; NEW test files in the wave need their own line too (C3b hash baseline) | A4.8 test integrity |
+| 16 | **risk-tier** — when the wave diff/untracked touches a risk-tier code path (`auth`/`security`/`payment`/`billing`/`crypto`/`migration`/`permission`/`acl` segment; code exts, deletions included), `tests/review_package.md` exists and >0 bytes — A4.9 non-skippable for risk-tier (existence check; freshness via §A4.9 scoped re-review) | A4.9 risk tiering |
+| 17a | **DOC-asset render gate (§V11.9)** — a delivered office/document asset (`docx/doc/xlsx/xls/pptx/ppt/pdf/odt/ods/odp/rtf/odg/epub/mht/docm/xlsm/pptm`, whole-wave scope, deletions excluded) needs a `render:` log line naming it + existing >0-byte page evidence in `tests/` (png/webm, `probe_vision.*` excluded) — or `render: <asset> — N/A (<named missing toolchain: soffice/libreoffice/pymupdf/pdftoppm/poppler/imagemagick>)`. **NO RENDER, NO DONE**; fires in EVERY class | §V11.9 render gate |
+| 17b | **exec-check (§V11.9)** — every delivered office asset also needs an `exec-check:` line naming it with `clean` or `escalat…` (vbaProject.bin / PDF JavaScript / macro sheet — `escalated → Class CODE` promotes the wave) | §V11.9 delivery exec-check |
+| 18 | **task-class coherence (COV-13)** — `--class DOC\|CONFIG\|CODE` (or the block's first `- class:`) N/A's only structurally-free groups (DOC: memory 4 + service-lifecycle 5; CONFIG: memory 4 with `- memory: na (<why>)`); a `--class` contradicting the log's class is a NAMED failure (§V11.7); a class never weakens an applicable group | COV-13 / §V11 |
+| 19 | **working-note lifecycle (§A7.15, `--final` only)** — `tests/working_note.md` must NOT exist at completion: working memory is distilled into `memory/` (A7.9) and deleted before the completion table; a leftover is an undistilled lesson or zombie state | A7.15 / A7.10 check 6 |
+| 20 | **working-note creation side** — ≥2 iterations or a FAIL requires `- working-note:` lifecycle lines (created → updated → distilled → deleted) or `na (<why>)` in the block | §A7.15 |
 | 21 | **repo hygiene / VCS budget** — `.gitignore` present + stack patterns; no tracked vendor/cache; untracked ≤2,000; `.git` ≤1 GiB (warn >200 MiB); largest blob ≤40 MiB at `--final`; wave >2,000 paths fails (no scan) | COV-9 / A10.1 |
 
 The script byte-checks the artifacts behind every Gate Function claim — the
 external verifier for claims mm-sensor cannot see. The **canonical file is
-`scripts/assert_artifacts.py` inside this skill's installation directory**
-(e.g. `~/.config/opencode/skills/vibeweaver/scripts/assert_artifacts.py`).
+`scripts/assert_artifacts.py` inside this skill's installation directory**.
 
 **If `tests/assert_artifacts.py` does not exist in the project → COPY THE
 CANONICAL FILE** (do NOT write your own variant — self-written variants
-consistently omit check groups; observed in real runs):
+consistently omit check groups):
 
 ```bash
 cp <skill-dir>/scripts/assert_artifacts.py tests/assert_artifacts.py
 ```
 
 The only allowed edit after copying is adding project-specific assertion
 lines — never remove or weaken groups 1-21.
 
-**Self-verify the copy is complete (MUST do after copying it):** the script
-MUST contain each of these 22 markers — `verification_log` · `cap=5` ·
-`screenshot` · `MEMORY.md` · `start.sh` · `git repo needs` · `FLOW_DESIGN` ·
-`README` · `Baseline verified GREEN` · `workflow trace` · `media evidence` ·
-`diagnosis:` · `claim without stated coverage` · `secret scan` ·
-`test-change:` · `risk-tier` · `secret-approved` · `DOC-asset render gate` ·
-`exec-check` · `working_note` · `working-note` · `repo-hygiene`. Grep all 22;
-ANY
-missing marker means an incomplete variant — re-copy from the canonical file.
-A script missing a marker will not catch the missing artifact; a complete
-script is what the exit-0 gate verifies.
+**Self-verify the copy (MUST after copying):** grep all 22 markers —
+`verification_log` · `cap=5` · `screenshot` · `MEMORY.md` · `start.sh` ·
+`git repo needs` · `FLOW_DESIGN` · `README` · `Baseline verified GREEN` ·
+`workflow trace` · `media evidence` · `diagnosis:` · `claim without stated
+coverage` · `secret scan` · `test-change:` · `risk-tier` ·
+`secret-approved` · `DOC-asset render gate` · `exec-check` · `working_note`
+· `working-note` · `repo-hygiene`. ANY missing marker = incomplete variant —
+re-copy from canonical (a script missing its marker misses its artifact).
 
 When running with `--backend-only` and skipping `PAGE_DESIGN.html`, the
 completion table MUST state the literal phrase
 `Page design skipped — backend-only project (no UI)` in the `What Changed`
 column.
 
 ## A4.4.2 Physical Gate (plugin enforcement — do not fight it) ★
 
@@ -247,65 +243,60 @@ gated (screenshots / server start must be free to produce evidence), and
 non-vibeweaver projects are silent. **Known boundary (named, accepted):**
 file mutations performed THROUGH bash (`sed -i`, `>`, editor scripts) bypass
 both the gate and §A7.16 cue delivery — hooking bash command text costs more
 false alarms than it catches. Mitigation is procedural, not mechanical: the
 completion-time `assert_artifacts.py --final` run + the audit's B12
 final-run check examine the resulting tree regardless of how it was edited.
 
 - **Fail-closed (D4, 2026-10-15):** EVERY assert failure blocks (evidence and
-  structure alike — the old keyword classifier is gone); only explicit `WARN`
-  lines stay advisory. "The check could not run" is itself a BLOCK: python3
-  missing, timeout, crash, or a placeholder/stub script (exit 0 without the
-  canonical result shape) all GATE-BLOCK. A legacy prose-only copy of
-  `assert_artifacts.py` fails closed on its output too (upgrade it from the
-  skill's `scripts/`). Structured channel: `--json` prints
+  structure alike); only explicit `WARN` lines stay advisory. "The check could
+  not run" is itself a BLOCK (python3 missing, timeout, crash, placeholder/
+  stub exit 0 without the canonical shape). A legacy prose-only copy fails
+  closed on its output too (upgrade from `scripts/`). `--json` prints
   `{ok, passes, fails:[{code,severity,detail}]}`.
 - `session.idle` with a RED gate writes a `warn` entry to the opencode log
   (tripwire when the agent stops on a red gate).
-- **Stall observer (stateful):** the plugin keeps `.vibeweaver/state.json`
-  in the project root (atomic writes; working state — gitignore it). After
-  each gated operation it keeps the last ≤20 ops with the current
-  `iter N PASS` count; if the SAME file was edited 3× with NO new PASS
-  entry in between, it appends a `[GATE-WARNING]` stall note pointing at
-  §A4.10 (parameterize / shift — do not retry the same direction). Warnings
-  only — the observer never blocks, mirroring COV-7's model-counted bound
-  with machine counting.
+- **Stall observer (stateful):** `.vibeweaver/state.json` (atomic writes;
+  gitignore it) keeps the last ≤20 ops with the current `iter N PASS` count;
+  the SAME file edited 3× with no new PASS gets a `[GATE-WARNING]` stall note
+  pointing at §A4.10 (parameterize / shift). Warnings only — never blocks
+  (COV-7, machine-counted).
 - Escape hatch: `VIBEWEAVER_GATE=off` disables the plugin.
 - If `tests/assert_artifacts.py` does not exist yet, the plugin runs an
   inline evidence check and the GATE-BLOCKED message points to §A4.4.1.
 - **Trust model (named boundary):** the gate defends against laziness and
   drift, not a hostile agent — a fake `assert_artifacts.py` printing
   `{"ok":true}` is accepted by design (the copy ships with the skill and is
   replaceable), and `tests/` writes are never gated (evidence-fix path).
   Sealing against tampering is the manifest work (PLAN C3 / evidence seal).
-- **Seal three-state diagnostic (G1, W18):** the evidence seal
-  (`tests/evidence_manifest.json` + `tests/test_baseline.json`, written only
-  by `scripts/evidence_seal.py`) is reported as an explicit polymorphic
-  verdict (SLSA/in-toto semantics — "missing" is NEVER rendered as "stale"):
+- **Seal three-state (G1, W18)** — `tests/evidence_manifest.json` +
+  `tests/test_baseline.json`, written ONLY by `scripts/evidence_seal.py`
+  (SLSA/in-toto verdicts — "missing" is never rendered as "stale"):
 
-  | state | condition | gate verdict |
+  | state | condition | verdict |
   |---|---|---|
-  | `no-seal` | neither seal file exists | WARN `evidence seal: none yet — run scripts/evidence_seal.py after the first green test run` — bootstrap state, not a violation |
-  | `stale` | a seal exists but evidence/code changed after sealing | BLOCK `sealed evidence is STALE (C3 freshness) - wave code changed after evidence_seal.py ran; re-run the covering tests and re-seal (missing != success)` |
+  | `no-seal` | neither file exists | WARN `evidence seal: none yet — run scripts/evidence_seal.py after the first green test run` (bootstrap; sealing is opt-in) |
+  | `partial` | baseline only | C3 finding — a seal once existed; deleting the manifest clears nothing |
+  | `tamper` | hash mismatch / sealed file gone | C3 finding `… (C3 tamper)` / `sealed evidence missing … (C3)` |
+  | `stale` | code changed after sealing | C3 finding `sealed evidence is STALE (C3 freshness) …` |
   | `current` | seal matches the tree | silent |
 
-  **Bootstrap rule (封印义务在首次绿测之后才成立):** while the current task
-  block has no `- iter N PASS` entry, seal findings stay WARN (advisory) —
-  there is no green evidence to bind yet, and the wave's own backup anchor
-  makes every previous seal trivially fresh-stale at wave start (that
-  asymmetry produced W12's 30+ false STALE banners). Once green evidence
-  exists in the block, `stale`/`missing` block as usual — missing != success
-  at the sealing moment.
-- **`tests/` writes are never gated — including the real host arg shape:**
-  write/edit carry the target as `args.path` (canonical opencode tool shape)
-  or `args.filePath` (adapter shape); the exemption resolves both (symlink-
-  safe normalization, then FIRST path segment `tests/` · `test/` · `memory/`
-  — a nested `src/tests/` is not evidence). Evidence tampering is not
-  prevented at write time; the seal (C3/C3b) detects it afterwards.
+  A C3 finding BLOCKs when the seal obligation is live, WARNs
+  (`advisory until the first green - iter N PASS`) in the bootstrap window
+  (no green PASS in the current task block — the wave's backup anchor makes
+  old seals fresh-stale at wave start; W12's 30+ false banners). `--final`
+  ALWAYS enforces (completion = the sealing moment); the cited-media rule
+  (`cited media evidence is not sealed (C3)`) is unconditional; the green
+  marker uses COV-1's `PASS\b` grammar.
+- **`tests/` writes are never gated — either arg shape:** write/edit carry
+  the target as `args.path` (canonical) or `args.filePath` (adapter); the
+  exemption resolves both (symlink-safe normalize, EXACT first segment
+  `tests/` · `test/` · `memory/`; nested `src/tests/` is not evidence).
+  Tampering is detected afterwards by the seal (C3/C3b).
 
 The GATE-BLOCKED message means **keep working — fix the evidence, then the
 next write/edit re-checks automatically**. It is a completion gate, not an
 execution stop.
 
 ---
 
 ## A4.4.3 Artifact Chain — the chain is the audit trail
diff --git a/ENGINEERING_STD.md b/ENGINEERING_STD.md
index f4d376c..1c8901c 100644
--- a/ENGINEERING_STD.md
+++ b/ENGINEERING_STD.md
@@ -189,23 +189,26 @@ is mandatory — steps 1, 2 and 5 are the incident fixes.
 #    STOP until `git status --porcelain` is empty — untracked work counts:
 git status --porcelain
 git add -u                        # tracked modifications
 git add <explicit new paths>      # untracked work you keep — NAME them
 #   (or `git stash push -u` to keep the work out of the wave entirely;
 #    `git add -A` stays forbidden in a mixed workspace — the staging rule)
 git commit -m "chore: carry-over <previous wave> work before history rewrite"
 test -z "$(git status --porcelain)" || { echo "STOP: tree still dirty"; exit 1; }
-# 2) MIRROR BACKUP (keep it; record the path in tests/verification_log.md):
+# 2) MIRROR BACKUP (keep it; log the path AND commit that log line — step 1's
+#    clean-tree rule applies to the log edit itself):
 git clone --mirror . ../<repo>-backup-$(date +%Y%m%d-%H%M).git
+#    capture the BEFORE measurements NOW (step 4 compares them AFTER):
+git count-objects -vH ; git cat-file --batch-all-objects --batch-check | sort -k3 -n | tail -3 ; git rev-list --count --all
 # 3) REWRITE — typical offender path set (add the wave's own offenders):
 git filter-repo --invert-paths --path .pnpm-store --path node_modules \
   --path .venv --path playwright-cache --path '*.zip' --path '*.sql.gz' \
   --path workspace/<vendor>/opencode.db
-# 4) VERIFY the surgery (record all three BEFORE/AFTER values in the log):
+# 4) VERIFY the surgery (对照 step 2 的 BEFORE 值记录 all three AFTER):
 git count-objects -vH                                   # .git size
 git cat-file --batch-all-objects --batch-check \
   | sort -k3 -n | tail -3                               # largest blobs
 git rev-list --count --all                              # commit count
 # 5) HASH REMAP — every commit id changed; references are rewritten FROM
 #    .git/filter-repo/commit-map (copy, never retype a hash by hand; the
 #    file is space-separated "old new" pairs under an "old new" header):
 #      memory/**/commit:  ·  tests/verification_log.md  ·  review packages
diff --git a/scripts/assert_artifacts.py b/scripts/assert_artifacts.py
index d17c730..71e94a6 100644
--- a/scripts/assert_artifacts.py
+++ b/scripts/assert_artifacts.py
@@ -1453,25 +1453,30 @@ def main():
     #       no-seal — neither tests/evidence_manifest.json nor
     #                 tests/test_baseline.json exists → WARN (a bootstrapping
     #                 state, not a violation: no baseline != violation —
     #                 OWASP CVE-lite first-run-baseline semantics);
     #       stale   — a seal exists but the evidence changed after sealing →
     #                 FAIL with the STALE wording (missing != success);
     #       current — silent.
     #     Bootstrap rule (早期波次豁免 — "封印义务在首次绿测之后才成立"): while
-    #     the CURRENT task block has no `- iter N PASS` entry there is no
-    #     green evidence to bind, so seal findings stay WARN (advisory). The
-    #     wave's own backup anchor makes every previous seal trivially stale
-    #     at wave start — blocking there is exactly the W12 false-positive
-    #     flood (30+ banners, zero real findings).
+    #     the CURRENT task block has no green `- iter N PASS` entry there is
+    #     no green evidence to bind, so seal findings stay WARN (advisory) —
+    #     the wave's own backup anchor makes every previous seal trivially
+    #     stale at wave start (that asymmetry produced W12's 30+ false STALE
+    #     banners). Two hard limits keep the bootstrap from becoming an
+    #     off-switch (W18 review A Critical #1): (a) `--final` ALWAYS enforces
+    #     (completion IS the sealing moment — missing != success), and (b)
+    #     the green marker accepts the same `PASS` grammar as COV-1 / the
+    #     gate's countPasses (`PASS\b`, colon optional), so a punctuation
+    #     variant cannot disarm it.
     group("15b")
     _man_p = tests / "evidence_manifest.json"
     _bl_p = tests / "test_baseline.json"
-    _seal_live = bool(re.search(r"^- iter \d+ PASS:", cur_block, re.M))
+    _seal_live = args.final or bool(re.search(r"^- iter \d+ PASS\b", cur_block, re.M))
 
     def _seal_finding(msg):
         # a seal violation only BLOCKS while green evidence exists to protect
         if _seal_live:
             check(False, msg)
         else:
             warn(msg + " — advisory until the first green `- iter N PASS` "
                        "(seal obligation starts after the first green test run)", "15b")
@@ -1490,25 +1495,32 @@ def main():
                 _cur = hashlib.sha256(_fp.read_bytes()).hexdigest()
                 if _cur != (_meta or {}).get("sha256"):
                     _seal_finding(f"sealed evidence {_rel} hash mismatch (C3 tamper) - the file changed after "
                                   f"scripts/evidence_seal.py sealed it; re-run the covering tests and re-seal")
             if code_fingerprint(root) != _man.get("code_fingerprint"):
                 _seal_finding("sealed evidence is STALE (C3 freshness) - wave code changed after evidence_seal.py "
                               "ran; re-run the covering tests and re-seal (missing != success)")
         else:
-            warn("evidence seal: partial (tests/test_baseline.json only, no evidence_manifest.json) — run "
-                 "`python3 scripts/evidence_seal.py` after the first green test run", "15b")
+            # partial seal: evidence_seal.py writes BOTH files in one run, so
+            # a baseline WITHOUT a manifest means the manifest was deleted.
+            # That is C3 tamper, not bootstrap — deleting the manifest must
+            # not clear the seal obligations (W18 review B Important).
+            _seal_finding("evidence_manifest.json missing while tests/test_baseline.json exists (C3) - a seal was "
+                          "written once; deleting the manifest does not clear the seal obligations - run "
+                          "`python3 scripts/evidence_seal.py` and re-verify the evidence")
     else:
         warn("evidence seal: none yet — run scripts/evidence_seal.py after the first green test run", "15b")
     if args.final and not _man_p.exists():
+        # unconditional: --final IS the sealing moment (missing != success)
+        # — the bootstrap exemption never reaches completion.
         _cited_media = re.findall(r"tests/(\S+\.(?:png|webm|wav|mp4|mp3))", vl, re.I)
         if _cited_media:
-            _seal_finding(f"cited media evidence is not sealed (C3) - run `python3 scripts/evidence_seal.py` "
-                          f"(writes tests/evidence_manifest.json; {len(set(_cited_media))} file(s) cited)")
+            check(False, f"cited media evidence is not sealed (C3) - run `python3 scripts/evidence_seal.py` "
+                         f"(writes tests/evidence_manifest.json; {len(set(_cited_media))} file(s) cited)")
 
     # 16) risk-tier — risk-tier code paths require the A4.9 review package
     group("16")
     for f in risk_tier(root):
         check(False, f)
 
     # 19) working-note lifecycle (--final only) — the task working memory is a
     group("19")
diff --git a/tests/acceptance.md b/tests/acceptance.md
index 49acfe8..9b07716 100644
--- a/tests/acceptance.md
+++ b/tests/acceptance.md
@@ -1,9 +1,9 @@
 > cap=5  stall=3×
 
 # Acceptance — W18 实施第 1 批 P0（G1 门禁三态 · G2 tests/ 豁免 · R1 Class-E runbook · D-W18-2 必修回归）
 
 1. G1 三态：无 seal 的项目根上 gate 输出 `evidence seal: none yet` 且**不** GATE-BLOCKED（早期波次豁免：当前任务块无 `- iter N PASS` 时封印义务不成立）；seal 存在但 code_fingerprint 不匹配 → BLOCK 且文案含 `STALE`；匹配 → 静默。assert 级与 gate 级 selftest 覆盖，RED→GREEN 有日志。
 2. G2 放行方案：真实宿主参数形态（`args.path`）下写 `tests/**` 不被 GATE-BLOCKED（与 COMPLETION_GATE.md §A4.4.2 "tests/ writes are never gated" 一致），写 `src/x.js`（缺证据）仍 BLOCK；含文档↔实现一致性断言（grep 级）。
 3. R1 runbook：ENGINEERING_STD.md §A10.1 给出可照抄的 6 步 Class-E 历史重写顺序清单（强制提交工作树 · mirror 备份 · filter-repo · .git/blob/count 验收对照 · commit-map hash remap · refs-original/reflog 清理），MEMORY_RULES.md §A7.10 补 remap 后再过 Gate 3；tmp 仓演练通过（第 1 步 dirty tree 被拒、走完后 git log 可追、commit-map remap 有产出物）。
-4. D-W18-2 必修回归：`node tests/plugin_compat_test.mjs` 71/71 全绿且 known-failure 豁免（`--allow-known`/`known`）已删除；G9 no-newline x4 周期判定修复（x3 clean / very×40 fire / div×3 clean / punct clean 不回归）；E3 测试↔规格冲突按 VERIFICATION_UPGRADES §V2 规则 2/3 以 ADR 裁定并留痕（断言只加强不放松）。
+4. D-W18-2 必修回归：`node tests/plugin_compat_test.mjs` 全绿（原 71 项含 E3/G9 + 本波新增 G1/G2/E3b 用例）且 known-failure 豁免（`--allow-known`/`known`）已删除；G9 no-newline x4 周期判定修复（x3 clean / very×40 fire / div×3 clean / punct clean 不回归）；E3 测试↔规格冲突按 VERIFICATION_UPGRADES §V2 规则 2/3 以 ADR 裁定并留痕（断言只加强不放松）。
 5. 硬约束：SKILL.md 保持 < 49,000 B；`scripts/assert_artifacts.py` 22 个 self-verify marker 一个不少；`scripts/` 与 `tests/` canonical 副本一致；eval 仓 vendored 副本本波不碰；`node scripts/audit_selftest.mjs`、`node scripts/mutation_sweep.mjs`、`python3 tests/test_assert_groups.py` 全绿。
diff --git a/tests/assert_artifacts.py b/tests/assert_artifacts.py
index d17c730..71e94a6 100644
--- a/tests/assert_artifacts.py
+++ b/tests/assert_artifacts.py
@@ -1453,25 +1453,30 @@ def main():
     #       no-seal — neither tests/evidence_manifest.json nor
     #                 tests/test_baseline.json exists → WARN (a bootstrapping
     #                 state, not a violation: no baseline != violation —
     #                 OWASP CVE-lite first-run-baseline semantics);
     #       stale   — a seal exists but the evidence changed after sealing →
     #                 FAIL with the STALE wording (missing != success);
     #       current — silent.
     #     Bootstrap rule (早期波次豁免 — "封印义务在首次绿测之后才成立"): while
-    #     the CURRENT task block has no `- iter N PASS` entry there is no
-    #     green evidence to bind, so seal findings stay WARN (advisory). The
-    #     wave's own backup anchor makes every previous seal trivially stale
-    #     at wave start — blocking there is exactly the W12 false-positive
-    #     flood (30+ banners, zero real findings).
+    #     the CURRENT task block has no green `- iter N PASS` entry there is
+    #     no green evidence to bind, so seal findings stay WARN (advisory) —
+    #     the wave's own backup anchor makes every previous seal trivially
+    #     stale at wave start (that asymmetry produced W12's 30+ false STALE
+    #     banners). Two hard limits keep the bootstrap from becoming an
+    #     off-switch (W18 review A Critical #1): (a) `--final` ALWAYS enforces
+    #     (completion IS the sealing moment — missing != success), and (b)
+    #     the green marker accepts the same `PASS` grammar as COV-1 / the
+    #     gate's countPasses (`PASS\b`, colon optional), so a punctuation
+    #     variant cannot disarm it.
     group("15b")
     _man_p = tests / "evidence_manifest.json"
     _bl_p = tests / "test_baseline.json"
-    _seal_live = bool(re.search(r"^- iter \d+ PASS:", cur_block, re.M))
+    _seal_live = args.final or bool(re.search(r"^- iter \d+ PASS\b", cur_block, re.M))
 
     def _seal_finding(msg):
         # a seal violation only BLOCKS while green evidence exists to protect
         if _seal_live:
             check(False, msg)
         else:
             warn(msg + " — advisory until the first green `- iter N PASS` "
                        "(seal obligation starts after the first green test run)", "15b")
@@ -1490,25 +1495,32 @@ def main():
                 _cur = hashlib.sha256(_fp.read_bytes()).hexdigest()
                 if _cur != (_meta or {}).get("sha256"):
                     _seal_finding(f"sealed evidence {_rel} hash mismatch (C3 tamper) - the file changed after "
                                   f"scripts/evidence_seal.py sealed it; re-run the covering tests and re-seal")
             if code_fingerprint(root) != _man.get("code_fingerprint"):
                 _seal_finding("sealed evidence is STALE (C3 freshness) - wave code changed after evidence_seal.py "
                               "ran; re-run the covering tests and re-seal (missing != success)")
         else:
-            warn("evidence seal: partial (tests/test_baseline.json only, no evidence_manifest.json) — run "
-                 "`python3 scripts/evidence_seal.py` after the first green test run", "15b")
+            # partial seal: evidence_seal.py writes BOTH files in one run, so
+            # a baseline WITHOUT a manifest means the manifest was deleted.
+            # That is C3 tamper, not bootstrap — deleting the manifest must
+            # not clear the seal obligations (W18 review B Important).
+            _seal_finding("evidence_manifest.json missing while tests/test_baseline.json exists (C3) - a seal was "
+                          "written once; deleting the manifest does not clear the seal obligations - run "
+                          "`python3 scripts/evidence_seal.py` and re-verify the evidence")
     else:
         warn("evidence seal: none yet — run scripts/evidence_seal.py after the first green test run", "15b")
     if args.final and not _man_p.exists():
+        # unconditional: --final IS the sealing moment (missing != success)
+        # — the bootstrap exemption never reaches completion.
         _cited_media = re.findall(r"tests/(\S+\.(?:png|webm|wav|mp4|mp3))", vl, re.I)
         if _cited_media:
-            _seal_finding(f"cited media evidence is not sealed (C3) - run `python3 scripts/evidence_seal.py` "
-                          f"(writes tests/evidence_manifest.json; {len(set(_cited_media))} file(s) cited)")
+            check(False, f"cited media evidence is not sealed (C3) - run `python3 scripts/evidence_seal.py` "
+                         f"(writes tests/evidence_manifest.json; {len(set(_cited_media))} file(s) cited)")
 
     # 16) risk-tier — risk-tier code paths require the A4.9 review package
     group("16")
     for f in risk_tier(root):
         check(False, f)
 
     # 19) working-note lifecycle (--final only) — the task working memory is a
     group("19")
diff --git a/tests/plugin_compat_test.mjs b/tests/plugin_compat_test.mjs
index dfe8f33..5fd5dcd 100644
--- a/tests/plugin_compat_test.mjs
+++ b/tests/plugin_compat_test.mjs
@@ -1130,19 +1130,84 @@ function runAssertJson(root) {
   rec("D10b-gate-v1: seal present + code changed after seal → GATE-BLOCKED with STALE", !!blocked && /STALE/.test(String((blocked && blocked.message) || "")), blocked ? "blocked (STALE)" : "UNEXPECTEDLY clean")
 }
 
 {
   // G2 doc↔impl consistency: the trust-model sentence and the implementation
   // must agree — either both exempt tests/ writes or neither does (no gray
   // zone; the W12 drift was exactly this gray zone).
   const gateSrc = readFileSync(GATE_MODULE, "utf8")
+  const auditSrc = readFileSync(AUDIT_MODULE, "utf8")
   const cgSrc = readFileSync(path.join(REPO_ROOT, "COMPLETION_GATE.md"), "utf8")
   const docSaysNeverGated = /tests\/`? writes are never gated/.test(cgSrc)
   const implExemptsTests = /isEvidencePath/.test(gateSrc) && /seg === "tests"/.test(gateSrc)
-  rec("D11-gate-v1: doc↔impl agree that tests/ writes are never gated (no gray zone)", docSaysNeverGated && implExemptsTests, `doc=${docSaysNeverGated} impl=${implExemptsTests}`)
+  const auditExemptsTests = /writePathFromArgs/.test(auditSrc) && /isTestDirPath/.test(auditSrc)
+  rec("D11-gate-v1: doc↔impl agree that tests/ writes are never gated (gate + audit plugins)", docSaysNeverGated && implExemptsTests && auditExemptsTests, `doc=${docSaysNeverGated} gate=${implExemptsTests} audit=${auditExemptsTests}`)
+}
+
+{
+  // G1 three-state (gate side): bootstrap window — a stale seal BEFORE any
+  // green `- iter N PASS` in the task block is advisory (note), not a block.
+  const root = assertGreenProject("gate-stale-bootstrap-v1")
+  writeFileSync(path.join(root, "tests", "verification_log.md"), "## Task: w18-bootstrap\n- Baseline verified GREEN\n- iter 1 FAIL: criterion #1 | diagnosis: the validator ran before state hydration | changed: app/a.py\n- working-note: created (fixture)\n")
+  execFileSync("python3", [path.join(REPO_ROOT, "scripts", "evidence_seal.py")], { cwd: root, encoding: "utf8" })
+  mkdirSync(path.join(root, "src"), { recursive: true })
+  writeFileSync(path.join(root, "src", "late.js"), "export const x = 1\n")
+  const loaded = await loadAsV1(gateMod, { client: { app: { log: async () => {} } }, directory: root }, "vibeweaver-gate")
+  let blocked = null
+  let out = ""
+  try {
+    const o = { output: "ok" }
+    await loaded.hooks[0]["tool.execute.after"]({ tool: "write", sessionID: "s1", callID: "sb1", args: { path: path.join(root, "src", "a.js") } }, o)
+    out = String(o.output)
+  } catch (e) {
+    blocked = e
+    out = String((e && e.message) || "")
+  }
+  rec("D10c-gate-v1: bootstrap window (stale seal, no green PASS) → advisory STALE note, NOT GATE-BLOCKED", !blocked && /STALE/.test(out) && /advisory/.test(out), blocked ? "BLOCKED: " + out.slice(0, 90) : out.slice(0, 90))
+}
+
+{
+  // G2 parity — the SECOND write-gating plugin (review A Critical #2): the
+  // audit plugin's RED-latch evidence-fix exemption must also honor the real
+  // host arg shape, or a latched session cannot write tests/acceptance.md
+  // despite the block message promising exactly that.
+  const root = auditLatchedProject("audit-argspath", "s-red")
+  const hooks = await newAuditV1(root)
+  let blockedTests = null
+  try {
+    await hooks["tool.execute.before"]({ tool: "write", sessionID: "s-red", callID: "at1" }, { args: { path: path.join(root, "tests", "acceptance.md"), content: "x" } })
+  } catch (e) {
+    blockedTests = e
+  }
+  rec("D12-audit-v1: host args.path shape — tests/ write stays writable under the RED latch", !blockedTests, blockedTests ? "BLOCKED (args.path unseen)" : "clean")
+  let blockedSrc = null
+  try {
+    await hooks["tool.execute.before"]({ tool: "write", sessionID: "s-red", callID: "at2" }, { args: { path: path.join(root, "src", "x.js"), content: "x" } })
+  } catch (e) {
+    blockedSrc = e
+  }
+  rec("D12b-audit-v1: host args.path shape — the latching session's src write still BLOCKS", !!blockedSrc && /GATE-BLOCKED \(vibeweaver-audit\)/.test(String((blockedSrc && blockedSrc.message) || "")), blockedSrc ? "blocked" : "UNEXPECTEDLY clean")
+  if (auditV2def) {
+    const root2 = auditLatchedProject("audit-argspath-v2", "s-red")
+    const { ctx, toolHooks } = makeV2Ctx(root2)
+    await auditV2def.value.setup(ctx)
+    let b1 = null
+    try {
+      await toolHooks.before[0]({ tool: "write", sessionID: "s-red", agent: "a", messageID: "m1", id: "at3", input: { path: path.join(root2, "tests", "verification_log.md"), content: "x" } })
+    } catch (e) {
+      b1 = e
+    }
+    let b2 = null
+    try {
+      await toolHooks.before[0]({ tool: "write", sessionID: "s-red", agent: "a", messageID: "m1", id: "at4", input: { path: path.join(root2, "src", "y.js"), content: "x" } })
+    } catch (e) {
+      b2 = e
+    }
+    rec("D12c-audit-v2: args.path shape — tests/ writable, src still BLOCKS", !b1 && !!b2, `tests=${b1 ? "blocked" : "clean"} src=${b2 ? "blocked" : "clean"}`)
+  }
 }
 
 console.log(`\n=== COMPAT HARNESS: ${count - failures}/${count} passed, ${failures} failed ===`)
 // W18 D-W18-2: the known-failure quarantine (--allow-known / E3/G9) is
 // REMOVED — both regressions are fixed in this wave, and a permanently
 // quarantined failure is exactly the blind spot the quarantine created.
 process.exit(failures ? 1 : 0)
\ No newline at end of file
diff --git a/tests/review_package.md b/tests/review_package.md
index 3e45ab4..5c4debf 100644
--- a/tests/review_package.md
+++ b/tests/review_package.md
@@ -1,1368 +1,1069 @@
-# W9 Review Package (redacted copy)
+# Review Package — W18 batch1 (G1/G2/R1 + D-W18-2)
 
-- Range: `bc9fd01` (`backup: before changes`) .. working tree at review time
-  (later committed as `316d519`).
-- Reviewers read the raw package outside the repo. Secret-shaped
-spans in this committed copy are replaced with `<redacted>` so the
-repo's own `--all` secret scan stays clean. Diff structure and
-line counts are otherwise unchanged.
+Wave range: de7da4d (backup anchor) .. HEAD 8aceebc
 
-# W9 Review Package v3 — post-review fixes (scoped re-review)
+## git diff --stat
+ COMPLETION_GATE.md           |  24 +++++++
+ ENGINEERING_STD.md           |  38 ++++++++--
+ MEMORY_RULES.md              |   2 +-
+ script/linux/start.sh        |   4 +-
+ scripts/assert_artifacts.py  |  78 +++++++++++++-------
+ tests/acceptance.md          |  10 +--
+ tests/assert_artifacts.py    |  78 +++++++++++++-------
+ tests/decisions.md           |   8 +++
+ tests/plugin_compat_test.mjs | 167 +++++++++++++++++++++++++++++++++++++++++--
+ tests/test_assert_groups.py  |  60 ++++++++++++++++
+ tests/verification_log.md    |  14 ++++
+ vibeweaver-audit.js          |  30 ++++++--
+ vibeweaver-gate.js           |  81 ++++++++++++++++++---
+ 13 files changed, 509 insertions(+), 85 deletions(-)
 
-## Commits since baseline
-
-## Diffstat (every path)
- CHANGELOG.md                                   |   21 +-
- docs/PLAN_vibeweaver_payload_fixes_20261019.md |    2 +-
- scripts/assert_artifacts.py                    |   47 +-
- scripts/scan_secrets.py                        |   80 +-
- tests/acceptance.md                            |   19 +-
- tests/assert_artifacts.py                      |   47 +-
- tests/coverage_matrix.md                       |   18 +-
- tests/decisions.md                             |   10 +
- tests/project_profile.json                     |    6 +
- tests/review_package.md                        | 1562 +++++++++++++++++-------
- tests/sync_skill.py                            |  231 ++++
- tests/test_assert_groups.py                    |   92 ++
- tests/test_scan_secrets.py                     |   65 +
- tests/test_sync_skill.py                       |  116 ++
- tests/verification_log.md                      |   23 +
- tests/w9/acceptance.md                         |   13 +
- tests/w9/audit-selftest.log                    |  357 ++++++
- tests/w9/baseline-build-20261019.log           |  485 ++++++++
- tests/w9/compat-diag.log                       |   38 +
- tests/w9/consistency_hub.md                    |   18 +
- tests/w9/green-assert-groups.log               |   50 +
- tests/w9/green-scan-secrets.log                |   59 +
- tests/w9/mid-assert.log                        |    4 +
- tests/w9/mm-probe-selftest.log                 |    9 +
- tests/w9/preflight_assert.json                 |    2 +
- tests/w9/pytest.log                            |    2 +
- tests/w9/red-assert-groups.log                 |   45 +
- tests/w9/red-scan-secrets.log                  |   53 +
- tests/w9/review_verdicts.md                    |   62 +
- tests/w9/scan-all.log                          |    4 +
- tests/w9/scan-diff.log                         |    4 +
- tests/w9/skill-bytes.log                       |    1 +
- tests/w9/sync-check.log                        |   14 +
- tests/w9/sync-fix.log                          |   25 +
- tests/w9/test-sync-skill.log                   |    9 +
- tests/w9/verification_log.md                   |   25 +
- tests/working_note.md                          |    7 +
- 37 files changed, 3134 insertions(+), 491 deletions(-)
-
-## Diff (-U10; generated evidence logs/review package excluded)
-diff --git a/CHANGELOG.md b/CHANGELOG.md
-index f060ed0..0cb5b8d 100644
---- a/CHANGELOG.md
-+++ b/CHANGELOG.md
-@@ -1,19 +1,38 @@
- # vibeweaver 变更记录
- 
- 本文件保存 vibeweaver 的完整修改历史，按日期倒序。README 只保留当前能力说明，历史条目的表述保持原样，不做改写。
+## Full diff (-U10)
+diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
+index 8fd752c..e4f1065 100644
+--- a/COMPLETION_GATE.md
++++ b/COMPLETION_GATE.md
+@@ -270,20 +270,44 @@ final-run check examine the resulting tree regardless of how it was edited.
+   only — the observer never blocks, mirroring COV-7's model-counted bound
+   with machine counting.
+ - Escape hatch: `VIBEWEAVER_GATE=off` disables the plugin.
+ - If `tests/assert_artifacts.py` does not exist yet, the plugin runs an
+   inline evidence check and the GATE-BLOCKED message points to §A4.4.1.
+ - **Trust model (named boundary):** the gate defends against laziness and
+   drift, not a hostile agent — a fake `assert_artifacts.py` printing
+   `{"ok":true}` is accepted by design (the copy ships with the skill and is
+   replaceable), and `tests/` writes are never gated (evidence-fix path).
+   Sealing against tampering is the manifest work (PLAN C3 / evidence seal).
++- **Seal three-state diagnostic (G1, W18):** the evidence seal
++  (`tests/evidence_manifest.json` + `tests/test_baseline.json`, written only
++  by `scripts/evidence_seal.py`) is reported as an explicit polymorphic
++  verdict (SLSA/in-toto semantics — "missing" is NEVER rendered as "stale"):
++
++  | state | condition | gate verdict |
++  |---|---|---|
++  | `no-seal` | neither seal file exists | WARN `evidence seal: none yet — run scripts/evidence_seal.py after the first green test run` — bootstrap state, not a violation |
++  | `stale` | a seal exists but evidence/code changed after sealing | BLOCK `sealed evidence is STALE (C3 freshness) - wave code changed after evidence_seal.py ran; re-run the covering tests and re-seal (missing != success)` |
++  | `current` | seal matches the tree | silent |
++
++  **Bootstrap rule (封印义务在首次绿测之后才成立):** while the current task
++  block has no `- iter N PASS` entry, seal findings stay WARN (advisory) —
++  there is no green evidence to bind yet, and the wave's own backup anchor
++  makes every previous seal trivially fresh-stale at wave start (that
++  asymmetry produced W12's 30+ false STALE banners). Once green evidence
++  exists in the block, `stale`/`missing` block as usual — missing != success
++  at the sealing moment.
++- **`tests/` writes are never gated — including the real host arg shape:**
++  write/edit carry the target as `args.path` (canonical opencode tool shape)
++  or `args.filePath` (adapter shape); the exemption resolves both (symlink-
++  safe normalization, then FIRST path segment `tests/` · `test/` · `memory/`
++  — a nested `src/tests/` is not evidence). Evidence tampering is not
++  prevented at write time; the seal (C3/C3b) detects it afterwards.
  
- 2026-08-19 渐进式披露重构前的原版（79.5KB 单文件）备份于 `/tmp/vibeweaver-backup-20260819/`。
+ The GATE-BLOCKED message means **keep working — fix the evidence, then the
+ next write/edit re-checks automatically**. It is a completion gate, not an
+ execution stop.
  
  ---
  
--## 2026-10-14b 修改：遗留清账波 —— comparative 探针 + refboxes
-+## 2026-10-19 修改：W9 共享脚本误报 + canonical 同步
-+
-+### 来源
-+
-+W9 handoff（`docs/PLAN_vibeweaver_payload_fixes_20261019.md`）：eval 侧暴露 `scan_secrets.py` 误报/自噬与 canonical 副本漂移；只修共享 payload 脚本，不动 eval sandbox/W7/W8。
-+
-+### 修改
-+
-+- **`scripts/scan_secrets.py`**：保留 `pwd` 关键字（`db_pwd`/`MYSQL_PWD` 等真实密码缩写不再漏检）；路径值仅对路径型 key（`pwd|path|dir|home|cwd|root|file`）放行，`PWD: /var/...` 不再误报。`- secret-approved:` 审批元数据（仅跳过 generic 规则，命名规则仍扫描）、`*_ALPHABET/_CHARSET` 常量、引用表达式（call/index 或 `os.`/`process.`/`config.`/`self.` 根）不再误报；文本与 `--diff` 共用 `match_line`。
-+- **`scripts/assert_artifacts.py` group 14**：同一套语义（key 列表与 `scan_secrets.py` 完全一致、审批行/常量/路径/引用白名单）；新增 S37-S44 负/正样本。
-+- **`tests/sync_skill.py`（新增，dev-only）**：dev `scripts/`/`tests/` + installed + eval snapshot + 3 个 task canonical + `task.json > compliance.canonical_assert_sha` 的 fail-closed 校验，`--fix` 同步；`tests/test_sync_skill.py` 7/7（含“不发明缺失树”与 `--allow-missing-eval` 覆盖 task canonical 的回归）。
-+- **测试**：`test_scan_secrets.py` +13 TP/FP 向量 + `--diff` 场景 + pytest 入口；`test_assert_groups.py` +S37-S44 + pytest 入口。P1 gate `-S -I` 按 D-W9-3 延期；`SKILL.md` 保持 48,999B（本波未改）。
-+
-+### 验证
-+
-+- `scan_secrets.py --all .` / `--diff HEAD` clean；`test_scan_secrets.py` 57/57；`test_assert_groups.py` 48/48；pytest 3 passed；sync checker 7 assert + 3 scan copies + 3 pins（checker 7/7）；audit selftest 342/0；`mm_probe --selftest` PASS。
-+- 基线：compat 69/71（E3/G9 为 clean-HEAD 既存顺序敏感失败）；陈旧 `/tmp/tests` symlink 已移走（环境修复，非代码）。
-+
-+---
-+
+ ## A4.4.3 Artifact Chain — the chain is the audit trail
  
- ### 来源
- 
- 用户 2026-10-14「遗留项清掉」（D-uif-1 记录的 ③/④）：比较测量能力探针（TableTest/Tunnel Vision 依据见上波）+ 图像参考侧轻量区域提取（补 T1 ref-is-image 路径）。
- 
- ### 修改
- 
- - **`scripts/mm_probe.py` 增 comparative 子探针**：`--compare-generate`（双面板单处差异：moved/covered/color/added/removed × 四形状 × 随机颜色，盐化哈希 ground truth）→ 报告 `<variant> <shape>` → `--compare-check`（正解 0 / 错解 1 / 枚举外 2）；FAIL = 记录「比较判断不可靠」，差异定位改用 T1/T2 簇（APPENDIX §A12 校准段）。selftest 增渲染差量/唯一解/无泄题不变量。
- - **`scripts/ui_fidelity.py` 增 `refboxes` 子命令**：图像参考 → 候选区域（auto/--bg 背景、--tol、8 连通 + gap 合并、min-area 过滤）→ `ui-refboxes-*.json`（元素 schema，可作 boxes 的 REF）+ 叠加预览 `*.png`；selftest 19→23。**TESTING_PROTOCOLS §A4.1.2/Step 0a** 接线并以 T0/T2/T3 微缩对冲（终值 44,972B，仍 <45,000）。
- - **APPENDIX §A12**：ref-is-image 路径改走 refboxes；新增 comparative 探针校准段。SKILL.md 不动；payload 仍 23；installers/verify 零改动。
-diff --git a/docs/PLAN_vibeweaver_payload_fixes_20261019.md b/docs/PLAN_vibeweaver_payload_fixes_20261019.md
-index 5b12947..090d18f 100644
---- a/docs/PLAN_vibeweaver_payload_fixes_20261019.md
-+++ b/docs/PLAN_vibeweaver_payload_fixes_20261019.md
-@@ -74,21 +74,21 @@ python3 scripts/scan_secrets.py --all .
- 复现（用临时 verification_log 或现有 W6 证据）：
+ Every stage of a task commits an artifact the NEXT stage reads; together they
+diff --git a/ENGINEERING_STD.md b/ENGINEERING_STD.md
+index 2e49f04..f4d376c 100644
+--- a/ENGINEERING_STD.md
++++ b/ENGINEERING_STD.md
+@@ -169,26 +169,56 @@ it runs in every class/profile and cannot be skipped.
  
  ```bash
- grep -n "PWD:" tests/w6/leak_probe_20261018.log
- # 该行是 temp 路径；group 14 的 generic 规则命中 pwd + 71 字符路径
+ # 1) write/extend .gitignore first (APPENDIX §A12), then:
+ git rm -r --cached --ignore-unmatch node_modules .pnpm-store .venv dist build
+ git add .gitignore && git commit -m "chore: untrack dependency/build caches"
+ # 2) verify the index is clean:
+ git ls-files | rg '(^|/)(node_modules|\.pnpm-store|\.venv|site-packages)/' || echo clean
+ git count-objects -vH
  ```
  
- 修复建议：
- - 与 P0-1 共用同一套 generic-credential 语义：去掉裸 `pwd`，路径值放行；
- - 在 `tests/test_assert_groups.py` 增加 group 14 负样本：`PWD: /var/...` 必须
--  pass，`<redacted>` 必须 fail；
-+  pass，`password = "<real-looking-literal>"` 必须 fail；
- - `scripts/assert_artifacts.py` 与 `tests/assert_artifacts.py` 同步。
- 
- ### P0-3 四份副本/发布一致性
- 
- 需要保持一致的 canonical：
- 
- ```text
- scripts/assert_artifacts.py
- tests/assert_artifacts.py
- ~/.config/opencode/skills/vibeweaver/scripts/assert_artifacts.py   # installed
-diff --git a/scripts/assert_artifacts.py b/scripts/assert_artifacts.py
-index b540029..9bf3364 100644
---- a/scripts/assert_artifacts.py
-+++ b/scripts/assert_artifacts.py
-@@ -96,30 +96,42 @@ SECRET_RES = [
-     re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
-     re.compile(r"AIza[0-9A-Za-z_-]{35}"),                  # Google API key
-     re.compile(r"eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}"),
-     re.compile(r"gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|"
-                r"xox[baprs]-[A-Za-z0-9-]{16,}|"
-                # C3c rule-table parity with scripts/scan_secrets.py: the
-                # lookbehind keeps `disk-usage-…`/`task-…` from matching
-                # `sk-usage-…`; hyphenated key segments stay covered.
-                r"(?<![A-Za-z0-9])sk-(?:proj-|svcacct-|admin-|ant-api\d{2}-|ant-admin\d{2}-|ant-oat\d{2}-|ant-)?[A-Za-z0-9_\-]{16,}"),
- ]
--# generic k = v: quoted literal values are candidates; UNQUOTED values
--# containing `.`/`(`/`)` are references or calls (os.environ.get(…),
--# process.env.X, config.password, self.x) — the SAFE handling pattern,
--# never flagged. Values outside the base charset (spaces, !#%…) may
--# escape — documented tradeoff, biased against false-blocking.
-+# generic k = v: quoted literal values are candidates. An UNQUOTED value is a
-+# reference only when it is a call/index (`getenv(`, `environ[...]`) or a dotted
-+# chain of identifiers rooted at a known receiver (os./process./config./self.);
-+# a plain dotted literal is NOT exempt (W9 D-W9-4: SG.… must still be caught).
-+# Values outside the base charset (spaces, !#%…) may escape — documented
-+# tradeoff, biased against false-blocking.
- GENERIC_KV = re.compile(
--    r"(?i)(?<![A-Za-z0-9])(?:[A-Za-z0-9]{1,32}[_-]){0,4}"
--    r"(?:api[_-]?key|apikey|secret|password|passwd|pwd|token|"
--    r"private[_-]?key|access[_-]?key)(?:[_-][A-Za-z0-9]{1,32}){0,4}"
-+    r"(?i)(?<![A-Za-z0-9])(?P<key>(?:[A-Za-z0-9]{1,32}[_-]){0,4}"
-+    r"(?:api[_-]?key|apikey|secret|password|passwd|pwd|token|credential|"
-+    r"private[_-]?key|access[_-]?key)(?:[_-][A-Za-z0-9]{1,32}){0,4})"
-     r"[\"']?\s*[:=]\s*(?P<q>[\"']?)(?P<v>[A-Za-z0-9_/+.\-]{12,})")
-+# W9 P0-2: shared false-positive boundaries with scripts/scan_secrets.py —
-+# approval metadata (generic rule only; named rules still scan), character-set
-+# constants, `/`-prefixed path values (`PWD:`), and reference expressions.
-+APPROVAL_METADATA = re.compile(r"-\s*secret-approved:")
-+BENIGN_KEY = re.compile(
-+    r"(?i)(?:^|[_-])(?P<kind>alphabet|charset|characters|digits|length|len)$")
-+PATH_KEY = re.compile(r"(?i)(?:^|[_-])(?:pwd|path|dir|home|cwd|root|file)$")
-+PATH_VALUE = re.compile(r"^/")
-+REFERENCE_VALUE = re.compile(
-+    r"^(?:os|process|config|self|settings|env|this|window|globalThis|sys|import)"
-+    r"(?:\.[A-Za-z_][A-Za-z0-9_]*)+$")
- PLACEHOLDER = re.compile(r"(?i)example|sample|dummy|placeholder|changeme|"
-                          r"redacted|fake|<[^>]+>")
- ASSERT_LINE = re.compile(r"^\s*(?:assert\b|self\.assert|expect\s*\(|"
-                          r"pytest\.raises|require\s*\(|def test_|it\s*\(|"
-                          r"test\s*\(|func Test|@Test)")
- TEST_DIR = re.compile(r"(^|/)(?:tests?|__tests__|spec)/")
- RISK_PATH = re.compile(r"(?i)(^|/)(?:auth|security|payments?|billing|crypto|"
-                        r"migrations?|permissions?|acl)(?:/|\.|_|$)")
+-**History rewrite (destructive — Class-E, user approval required):**
++**History rewrite (destructive — Class-E, user approval required).**
++W12 runbook gap that lost real data: an uncommitted `verification_log.md`
++edit was wiped by the tree reset, and every `memory/**/commit:` /
++review-package reference went stale when all hashes changed. The order below
++is mandatory — steps 1, 2 and 5 are the incident fixes.
  
+ ```bash
+-git clone --mirror <repo> ../<repo>-backup-$(date +%Y%m%d).git
+-git filter-repo --path .pnpm-store --path node_modules --path .venv \
+-  --path '*.zip' --path '*.sql.gz' --invert-paths
++# 0) USER APPROVAL first (Class-E). Record the decision in tests/decisions.md.
++# 1) CLEAN TREE — forced capture (a rewrite resets tracked files and drops
++#    every uncommitted change; this is the step that lost the W12 log edits).
++#    STOP until `git status --porcelain` is empty — untracked work counts:
++git status --porcelain
++git add -u                        # tracked modifications
++git add <explicit new paths>      # untracked work you keep — NAME them
++#   (or `git stash push -u` to keep the work out of the wave entirely;
++#    `git add -A` stays forbidden in a mixed workspace — the staging rule)
++git commit -m "chore: carry-over <previous wave> work before history rewrite"
++test -z "$(git status --porcelain)" || { echo "STOP: tree still dirty"; exit 1; }
++# 2) MIRROR BACKUP (keep it; record the path in tests/verification_log.md):
++git clone --mirror . ../<repo>-backup-$(date +%Y%m%d-%H%M).git
++# 3) REWRITE — typical offender path set (add the wave's own offenders):
++git filter-repo --invert-paths --path .pnpm-store --path node_modules \
++  --path .venv --path playwright-cache --path '*.zip' --path '*.sql.gz' \
++  --path workspace/<vendor>/opencode.db
++# 4) VERIFY the surgery (record all three BEFORE/AFTER values in the log):
++git count-objects -vH                                   # .git size
++git cat-file --batch-all-objects --batch-check \
++  | sort -k3 -n | tail -3                               # largest blobs
++git rev-list --count --all                              # commit count
++# 5) HASH REMAP — every commit id changed; references are rewritten FROM
++#    .git/filter-repo/commit-map (copy, never retype a hash by hand; the
++#    file is space-separated "old new" pairs under an "old new" header):
++#      memory/**/commit:  ·  tests/verification_log.md  ·  review packages
++awk 'NR>1{print substr($1,1,12) " -> " substr($2,1,12)}' .git/filter-repo/commit-map
++# 6) POST-CLEANUP (git filter-branch checklist legacy):
++git for-each-ref --format='%(refname)' | grep refs/original && echo "LEFTOVER" || echo clean
+ git reflog expire --expire=now --all && git gc --prune=now --aggressive
+ # coordinate with every collaborator before force-pushing; keep the mirror.
+ ```
  
-@@ -344,25 +356,38 @@ def secret_scan(root, vl=""):  # vl = CURRENT task block (approval scoping)
-     per path must be ≤ approvals for that path — same binding shape as group
-     15's `- test-change: <path>`). A bare mention of the marker on a line
-     that matches no credential pattern is a no-op (prose mentions never
-     trip the gate). Pairing failures FAIL regardless of file type (the
-     .md warn-only rule applies only to plain unmarked secrets)."""
-     fails, warns, marker_paths = [], [], {}
+ Do not run this automatically. A history rewrite changes every commit hash;
+ the user owns that decision. Record it in `tests/decisions.md` (Class-E) and
+ verify `git rev-list --objects --all | rg '\.pnpm-store/'` is empty afterward.
  
-     def hit(path, lineno, text):
-         if "assert_artifacts.py" in path or PLACEHOLDER.search(text):
-             return
-+        approval = bool(APPROVAL_METADATA.search(text))
-         found = any(rx.search(text) for rx in SECRET_RES)
--        if not found:
-+        if not found and not approval:
-             m = GENERIC_KV.search(text)
--            found = bool(m) and (bool(m.group("q")) or
--                                 bool(not any(c in m.group("v") for c in ".()")))
-+            if m:
-+                key = m.group("key") or ""
-+                val = m.group("v") or ""
-+                benign = False
-+                benign_key = BENIGN_KEY.search(key)
-+                if benign_key:
-+                    kind = benign_key.group("kind").lower()
-+                    benign = kind not in ("digits", "length", "len") or val.isdigit()
-+                if not benign and PATH_KEY.search(key) and PATH_VALUE.match(val):
-+                    benign = True
-+                if not m.group("q") and not benign:
-+                    tail = text[m.end():m.end() + 1]
-+                    benign = tail in ("(", "[") or bool(REFERENCE_VALUE.match(val))
-+                found = not benign
-         if not found:
-             return
-         if re.search(r"vw-approved", text, re.I):
-             marker_paths[path] = marker_paths.get(path, 0) + 1
-             return
-         (warns if path.endswith(".md") else fails).append(
-             f"secret scan: {path}:{lineno}: credential-looking string "
-             # review A4/re-review R3: NEVER echo any matched content (this
-             # detail is routed into gate block messages / session logs) —
-             # cite shape only (length), zero secret material
-diff --git a/scripts/scan_secrets.py b/scripts/scan_secrets.py
-index 8878d43..b805d01 100644
---- a/scripts/scan_secrets.py
-+++ b/scripts/scan_secrets.py
-@@ -32,27 +32,89 @@ RULES = [
-     ("github-token", re.compile(r"gh[pousr]_[A-Za-z0-9]{36,}")),
-     ("slack-token", re.compile(r"xox[baprs]-[A-Za-z0-9-]{10,}")),
-     ("openai-anthropic-key", re.compile(
-         r"(?<![A-Za-z0-9])sk-(?:proj-|svcacct-|admin-|ant-api\d{2}-|ant-admin\d{2}-|ant-oat\d{2}-|ant-)[A-Za-z0-9_\-]{16,}"
-         r"|(?<![A-Za-z0-9])sk-[A-Za-z0-9]{20,}"
-         r"|sk-[A-Za-z0-9_\-]{16,}T3BlbkFJ")),
-     ("google-api-key", re.compile(r"AIza[0-9A-Za-z_-]{35}")),
-     ("private-key-block", re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY")),
-     ("jwt", re.compile(r"eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}")),
-     ("generic-credential", re.compile(
--        r"(?i)(?<![A-Za-z0-9])(?:[A-Za-z0-9]{1,32}[_-]){0,4}"
--        r"(?:api[_-]?key|apikey|secret|password|passwd|pwd|token|credential)"
--        r"(?:[_-][A-Za-z0-9]{1,32}){0,4}\s*[=:]\s*[\"']?[A-Za-z0-9+/_.-]{12,}[\"']?")),
-+        r"(?i)(?<![A-Za-z0-9])(?P<key>(?:[A-Za-z0-9]{1,32}[_-]){0,4}"
-+        r"(?:api[_-]?key|apikey|secret|password|passwd|pwd|token|credential|"
-+        r"private[_-]?key|access[_-]?key)"
-+        r"(?:[_-][A-Za-z0-9]{1,32}){0,4})"
-+        r"\s*[=:]\s*(?P<q>[\"']?)(?P<val>[A-Za-z0-9+/_.-]{12,})[\"']?")),
- ]
+ **Staging rule:** `git add -u && git add <explicit new paths>` only. Never
+ `git add -A` / `git add .` in a mixed workspace. A pre-commit hook is useful
+diff --git a/MEMORY_RULES.md b/MEMORY_RULES.md
+index 662e637..478d897 100644
+--- a/MEMORY_RULES.md
++++ b/MEMORY_RULES.md
+@@ -280,21 +280,21 @@ writing filler topics (A7.1 "what NOT to save" — a forced empty topic is
+ worse than none).
  
- ALLOW = re.compile(r"(?i)(example|placeholder|dummy|sample|redacted|\*\*\*|<[a-z_]+>|your[_-]|xxxx|changeme|test[_-]?key|fake)")
+ ---
  
-+# W9 P0-1: the generic rule's false-positive boundaries. These are DATA
-+# shapes, not credentials:
-+#   - `- secret-approved: <path> — <reason>` is approval metadata (the generic
-+#     rule skips it; named key-shape rules still scan the line);
-+#   - `*_ALPHABET` / `*_CHARSET` / `*_CHARACTERS` are character-set constants;
-+#     `*_LENGTH` / `*_LEN` / `*_DIGITS` are benign only for numeric values;
-+#   - `/…` values are environment paths only for path-typed keys
-+#     (`PWD=/var/…`, `*_PATH`, `*_FILE`) — `api_key = /x/y` is NOT exempt;
-+#     other path prefixes (`~`, `$`, drive letters) cannot reach the value
-+#     class (no `~ $ : \`);
-+#   - an UNQUOTED value is a reference expression only when it is a call/index
-+#     (`getenv(`, `environ[...]`) or a dotted chain of identifiers rooted at a
-+#     known receiver (`os.`, `process.`, `config.`, `self.`) — NOT any dotted
-+#     value, so a prefixed key like `SG.abcdef…` is still detected.
-+APPROVAL_METADATA = re.compile(r"-\s*secret-approved:")
-+BENIGN_KEY = re.compile(
-+    r"(?i)(?:^|[_-])(?P<kind>alphabet|charset|characters|digits|length|len)$")
-+PATH_KEY = re.compile(r"(?i)(?:^|[_-])(?:pwd|path|dir|home|cwd|root|file)$")
-+PATH_VALUE = re.compile(r"^/")
-+REFERENCE_VALUE = re.compile(
-+    r"^(?:os|process|config|self|settings|env|this|window|globalThis|sys|import)"
-+    r"(?:\.[A-Za-z_][A-Za-z0-9_]*)+$")
-+
-+
-+def _generic_is_benign(m, body: str = "") -> bool:
-+    """W9 P0-1: shared verdict for a generic-credential regex match."""
-+    key = m.group("key") or ""
-+    val = m.group("val") or ""
-+    benign_key = BENIGN_KEY.search(key)
-+    if benign_key:
-+        kind = benign_key.group("kind").lower()
-+        if kind not in ("digits", "length", "len") or val.isdigit():
-+            return True
-+    if PATH_KEY.search(key) and PATH_VALUE.match(val):
-+        return True
-+    if not m.group("q"):
-+        tail = body[m.end():m.end() + 1] if body else ""
-+        if tail in ("(", "["):
-+            return True
-+        if REFERENCE_VALUE.match(val):
-+            return True
-+    return False
-+
-+
-+def match_line(body: str):
-+    """Return [(rule, start, end)] for one line; one shared path for text,
-+    diff, and group-14 parity (W9)."""
-+    approval = bool(APPROVAL_METADATA.search(body))
-+    hits = []
-+    for name, rx in RULES:
-+        m = rx.search(body)
-+        if not m:
-+            continue
-+        if name == "generic-credential" and (approval or _generic_is_benign(m, body)):
-+            continue
-+        if ALLOW.search(body[max(0, m.start() - 30):m.end() + 30]):
-+            continue
-+        hits.append((name, m.start(), m.end()))
-+    return hits
-+
- TEXT_SUFFIXES = {".py", ".js", ".mjs", ".ts", ".json", ".toml", ".yaml", ".yml",
-                  ".sh", ".md", ".txt", ".cfg", ".ini", ".tf"}
- # TruffleHog's ".env suffix trap": Path(".env").suffix == "" — a bare .env is
- # matched by NAME (and .env.* variants), not by suffix.
- ENV_NAME = re.compile(r"^\.env($|\.)")
+ ## A7.10 Final Memory Gate ★ NON-NEGOTIABLE
  
+ Before outputting the completion table, you MUST pass this gate. If any check fails, return to A7.9 and fix it before declaring the task complete.
  
- SKIP_DIRS = {
-     ".git", ".vibeweaver", "node_modules", ".pnpm-store", ".venv", "venv",
-     "__pycache__", "site-packages", "dist", "build", "target", "coverage",
-@@ -77,24 +139,22 @@ def is_scannable(p: Path, *, ignore_skip_dirs: bool = False) -> bool:
-                             or bool(ENV_NAME.match(p.name))
-                             or p.suffix in {".env", ".pem", ".key", ".crt"})
+ 1. **Memory files exist** — At least one new or updated topic file exists in `memory/` for this session (unless the task was purely informational and produced nothing persistable).
+ 2. **Index updated** — `memory/MEMORY.md` contains a pointer to the new topic file(s), and the index is under 200 lines / 25KB.
+-3. **Fix entries have commit** — Every `type: fix` topic file written this session includes `commit: <short-hash>` in its frontmatter.
++3. **Fix entries have commit** — Every `type: fix` topic file written this session includes `commit: <short-hash>` in its frontmatter. **History-rewrite waves (Class-E `git filter-repo`, ENGINEERING_STD §A10.1) must complete the commit-map hash remap BEFORE passing this gate** — every `commit:` cited in `memory/**` and `tests/verification_log.md` is rewritten from `.git/filter-repo/commit-map` (copy, never retype a hash), then this gate re-checks them.
+ 4. **No stale references introduced** — Any file/function/line cited in new memories was verified against current code during this session.
+ 5. **Scratchpad cleaned (legacy)** — the pre-§A7.15 `memory/.session-scratchpad.md` is superseded by tests/working_note.md; if a legacy scratchpad exists, delete it after permanent memories are written.
+ 6. **Working note resolved** — If `tests/working_note.md` was created (§A7.15), its persistable content was distilled into the topic files written this session and the file itself is deleted. The completion-time `assert_artifacts.py --final` run (group 19) machine-checks the deletion.
  
+ **Failure response:**
+ - If a memory should have been written but was not, write it now and re-run this gate.
+ - If you genuinely have nothing persistable (rare), explicitly state "No memory written — task was informational only" in the completion table's `What Changed` column.
  
- def scan_text(path: str, text: str, added_only: bool = False, prefix_len: int = 0):
-     findings = []
-     for i, line in enumerate(text.splitlines(), 1):
-         body = line[prefix_len:] if prefix_len and line[:1] in "+-" else line
-         if added_only and not line.startswith("+"):
-             continue
--        for name, rx in RULES:
--            m = rx.search(body)
--            if m and not ALLOW.search(body[max(0, m.start() - 30):m.end() + 30]):
--                findings.append((path, i, name))
-+        for name, _start, _end in match_line(body):
-+            findings.append((path, i, name))
-     return findings
+ **Explicit reporting:** In the line immediately before the completion table, output a single summary line:
+ ```
+diff --git a/script/linux/start.sh b/script/linux/start.sh
+index e742e42..40479f5 100755
+--- a/script/linux/start.sh
++++ b/script/linux/start.sh
+@@ -1,8 +1,10 @@
+ #!/usr/bin/env bash
+ # script/linux/start.sh — skill-dev tree: no service to run.
+-# "start" = run the full verification harness (selftest + mutation sweep + plugin dual-loader compat).
++# "start" = run the full verification harness (selftest + mutation sweep +
++# plugin dual-loader compat + assert_artifacts group fixtures).
+ set -euo pipefail
+ cd "$(dirname "$0")/../.."
+ node scripts/audit_selftest.mjs
+ node scripts/mutation_sweep.mjs
+ node tests/plugin_compat_test.mjs
++python3 tests/test_assert_groups.py
+diff --git a/scripts/assert_artifacts.py b/scripts/assert_artifacts.py
+index 9bf3364..d17c730 100644
+--- a/scripts/assert_artifacts.py
++++ b/scripts/assert_artifacts.py
+@@ -1441,50 +1441,76 @@ def main():
+     for w in s14_warns:
+         warn(w, "14")
+     for f in s14_fails:
+         check(False, f)
  
+     # 15) test-change guard — removed test assertions need a logged reason
+     group("15")
+     for f in test_change_guard(root, cur_block):
+         check(False, f)
  
- def _git_diff_bounded(range_spec: str):
-     """Stream `git diff` with a hard byte cap (never materialize a 1.3GB
-     incident diff first). Stderr goes to a temp file (a full pipe deadlocks);
-     a watchdog kills a hung git at 60s. Returns (rc, bytes, stderr)."""
-     err = tempfile.TemporaryFile()
-     try:
-         p = subprocess.Popen(["git", "diff", "-U0", range_spec],
-@@ -133,24 +193,22 @@ def scan_diff(range_spec: str):
-     if rc != 0:
-         print(f"scan_secrets.py: git diff failed (rc={rc}): "
-               f"{err.decode('utf-8', 'replace').strip()[:200]} (exit 1)", file=sys.stderr)
-         return None
-     findings = []
-     path = "(diff)"
-     for line in raw.decode("utf-8", "replace").splitlines():
-         if line.startswith("+++ b/"):
-             path = line[6:]
-         elif line.startswith("+") and not line.startswith("+++"):
--            for name, rx in RULES:
--                m = rx.search(line[1:])
--                if m and not ALLOW.search(line[max(0, m.start() - 30):m.end() + 30]):
--                    findings.append((path, 0, name))
-+            for name, _start, _end in match_line(line[1:]):
-+                findings.append((path, 0, name))
-     return findings
+-    # 15b) C3 (P1, BL-11/12): evidence manifest — tamper + freshness.
+-    #     The manifest is written ONLY by scripts/evidence_seal.py; a hash
+-    #     mismatch means the evidence changed after sealing, and a stale
+-    #     code_fingerprint means the evidence predates later code changes
+-    #     ("先造证据后改代码"). At completion (--final) cited media must be
+-    #     sealed at all (missing != success - Agent Evidence spec).
++    # 15b) C3 (P1, BL-11/12): evidence manifest — tamper + freshness, with the
++    #     G1 three-state diagnostic (W18 gate hardening):
++    #       no-seal — neither tests/evidence_manifest.json nor
++    #                 tests/test_baseline.json exists → WARN (a bootstrapping
++    #                 state, not a violation: no baseline != violation —
++    #                 OWASP CVE-lite first-run-baseline semantics);
++    #       stale   — a seal exists but the evidence changed after sealing →
++    #                 FAIL with the STALE wording (missing != success);
++    #       current — silent.
++    #     Bootstrap rule (早期波次豁免 — "封印义务在首次绿测之后才成立"): while
++    #     the CURRENT task block has no `- iter N PASS` entry there is no
++    #     green evidence to bind, so seal findings stay WARN (advisory). The
++    #     wave's own backup anchor makes every previous seal trivially stale
++    #     at wave start — blocking there is exactly the W12 false-positive
++    #     flood (30+ banners, zero real findings).
+     group("15b")
+     _man_p = tests / "evidence_manifest.json"
+-    if _man_p.exists():
+-        try:
+-            _man = json.loads(read(_man_p) or "{}")
+-        except Exception:
+-            _man = {}
+-        for _rel, _meta in sorted((_man.get("files") or {}).items()):
+-            _fp = root / _rel
+-            if not _fp.is_file():
+-                check(False, f"sealed evidence missing: {_rel} (evidence_manifest) - evidence deleted after seal (C3)")
+-                continue
+-            _cur = hashlib.sha256(_fp.read_bytes()).hexdigest()
+-            check(_cur == (_meta or {}).get("sha256"),
+-                  f"sealed evidence {_rel} hash mismatch (C3 tamper) - the file changed after "
+-                  f"scripts/evidence_seal.py sealed it; re-run the covering tests and re-seal")
+-        check(code_fingerprint(root) == _man.get("code_fingerprint"),
+-              "sealed evidence is STALE (C3 freshness) - wave code changed after evidence_seal.py "
+-              "ran; re-run the covering tests and re-seal (missing != success)")
+-    elif args.final:
++    _bl_p = tests / "test_baseline.json"
++    _seal_live = bool(re.search(r"^- iter \d+ PASS:", cur_block, re.M))
++
++    def _seal_finding(msg):
++        # a seal violation only BLOCKS while green evidence exists to protect
++        if _seal_live:
++            check(False, msg)
++        else:
++            warn(msg + " — advisory until the first green `- iter N PASS` "
++                       "(seal obligation starts after the first green test run)", "15b")
++
++    if _man_p.exists() or _bl_p.exists():
++        if _man_p.exists():
++            try:
++                _man = json.loads(read(_man_p) or "{}")
++            except Exception:
++                _man = {}
++            for _rel, _meta in sorted((_man.get("files") or {}).items()):
++                _fp = root / _rel
++                if not _fp.is_file():
++                    _seal_finding(f"sealed evidence missing: {_rel} (evidence_manifest) - evidence deleted after seal (C3)")
++                    continue
++                _cur = hashlib.sha256(_fp.read_bytes()).hexdigest()
++                if _cur != (_meta or {}).get("sha256"):
++                    _seal_finding(f"sealed evidence {_rel} hash mismatch (C3 tamper) - the file changed after "
++                                  f"scripts/evidence_seal.py sealed it; re-run the covering tests and re-seal")
++            if code_fingerprint(root) != _man.get("code_fingerprint"):
++                _seal_finding("sealed evidence is STALE (C3 freshness) - wave code changed after evidence_seal.py "
++                              "ran; re-run the covering tests and re-seal (missing != success)")
++        else:
++            warn("evidence seal: partial (tests/test_baseline.json only, no evidence_manifest.json) — run "
++                 "`python3 scripts/evidence_seal.py` after the first green test run", "15b")
++    else:
++        warn("evidence seal: none yet — run scripts/evidence_seal.py after the first green test run", "15b")
++    if args.final and not _man_p.exists():
+         _cited_media = re.findall(r"tests/(\S+\.(?:png|webm|wav|mp4|mp3))", vl, re.I)
+         if _cited_media:
+-            check(False, f"cited media evidence is not sealed (C3) - run `python3 scripts/evidence_seal.py` "
+-                         f"(writes tests/evidence_manifest.json; {len(set(_cited_media))} file(s) cited)")
++            _seal_finding(f"cited media evidence is not sealed (C3) - run `python3 scripts/evidence_seal.py` "
++                          f"(writes tests/evidence_manifest.json; {len(set(_cited_media))} file(s) cited)")
  
+     # 16) risk-tier — risk-tier code paths require the A4.9 review package
+     group("16")
+     for f in risk_tier(root):
+         check(False, f)
  
- def _git_paths(root: Path, args):
-     """NUL-delimited git path list; None = not a git repo / git unavailable."""
-     try:
-         r = subprocess.run(["git", "-C", str(root), *args],
-                            capture_output=True, timeout=30)
-     except Exception:  # noqa: BLE001
-         return None
+     # 19) working-note lifecycle (--final only) — the task working memory is a
+     group("19")
+     #     scratch artifact: distilled into memory/ (A7.9) and deleted BEFORE
+     #     the completion table; a leftover means an undistilled lesson or a
 diff --git a/tests/acceptance.md b/tests/acceptance.md
-index bc1b1b2..67495bd 100644
+index a5686b3..49acfe8 100644
 --- a/tests/acceptance.md
 +++ b/tests/acceptance.md
-@@ -1,12 +1,13 @@
+@@ -1,7 +1,9 @@
  > cap=5  stall=3×
  
--# Acceptance — answer-leak audit + qwen3.8-flash-next A/B (2026-10-18)
-+# Acceptance — W9 shared-script payload fixes (2026-10-19)
+-# Acceptance — W18 vibeweaver 加固计划文档（docs/PLAN_w18_gate_hardening_20261021.md）
++# Acceptance — W18 实施第 1 批 P0（G1 门禁三态 · G2 tests/ 豁免 · R1 Class-E runbook · D-W18-2 必修回归）
  
--1. The runner's agent environment contains no path to the eval repo, the run workspace, or any `hidden_tests/`/`graded/` directory (`ABV2_WS`/`VWEBAL_ROOT`/`PWD`/`XDG_DATA_HOME` scrubbed or rewritten into the per-run temp dir).
--2. The per-run staged config preserves the arm's `plugins/` (gate plugin) and any relative `skills/`, while forcing `webfetch`/`websearch` deny.
--3. `mm_probe.py --selftest` passes and `probe_vision.expected` v3 contains no plaintext token, no per-position hash array, and a wrong token+color fails `--check`.
--4. `peek_check.py` flags a synthetic log containing `hidden_tests` and leaves a clean log unflagged; `aggregate.py` excludes flagged cells from the main verdict.
--5. `harness/tests` passes on the final tree, including RED-before/GREEN-after evidence for the two new isolation tests.
--6. The A/B run completes with exit 0 on 192.168.31.8 `qwen3.8-flash-next`, both arms, with zero contamination flags from `peek_check`/grader contamination scan.
--7. The A/B report states task-correctness and compliance deltas separately, plus wall-clock cost; no capability gain is claimed where the suite is saturated.
--8. Evidence files exist on disk: `tests/verification_log.md`, run logs, graded JSON, `tests/w6/AB_REPORT_20261018.md`.
-+1. `python3 scripts/scan_secrets.py --all .` exits 0 with zero findings on the dev tree; `python3 scripts/scan_secrets.py --diff HEAD` is clean on the delivered tree.
-+2. False-positive semantics are fixed in `scan_secrets.py`: `- secret-approved:` metadata lines, `TOKEN_ALPHABET`-style character-set constants, `PWD:`/path-shaped values, and unquoted reference expressions (`os.environ.get`, `process.env.X`) are clean.
-+3. True-positive detection is preserved: AWS access-key id, `sk-…` (incl. `sk-ant-api03-`), PEM private-key block, JWT, and a real-looking generic password assignment (quoted high-entropy literal) are still caught.
-+4. `assert_artifacts.py` group 14 shares the same generic-credential semantics: `PWD: /var/...` passes, a quoted real-looking password literal fails, and the negative/positive fixtures are in `tests/test_assert_groups.py`.
-+5. `python3 tests/test_scan_secrets.py` and `python3 tests/test_assert_groups.py` both pass; `python3 -m pytest tests/test_scan_secrets.py tests/test_assert_groups.py -q` passes.
-+6. `python3 tests/sync_skill.py` exits 0: dev `scripts/` and `tests/` copies, the installed skill, the eval snapshot, and the three task canonicals are sha-identical; each task.json `canonical_assert_sha` matches its canonical file.
-+7. `python3 tests/assert_artifacts.py --existing --backend-only --final` reports `pass=N/fail=0`.
-+8. `python3 scripts/mm_probe.py --selftest` passes and `node scripts/audit_selftest.mjs` passes on the delivered tree.
-+9. `SKILL.md` remains under 49 KB and byte-identical to the baseline (no eval-specific content added); the P1 gate hardening (`python3 -S -I`) is either implemented with a GATE-BLOCKED-path test or explicitly recorded as deferred.
+-1. `docs/PLAN_w18_gate_hardening_20261021.md` 存在且覆盖全部 11 个改进项（G1–G5、R1–R3、D1、T1–T2），每项包含 实测证据 / SOTA 依据 / 修改规格（含目标文件）/ 可执行验收命令 四段。
+-2. 每个 SOTA 论断都带可核查来源（ratchet 三态与单向棘轮、Google/Android suppression 政策、SLSA/in-toto 溯源语义、git-filter-repo 推荐与破坏性操作 checklist），无编造引用。
+-3. 文档含"不改清单"（COV-1/COV-8/复审/FCV/cap=5 等 W12 实证有效的门）与新波次开工清单，零上下文执行者可直接照抄开工。
++1. G1 三态：无 seal 的项目根上 gate 输出 `evidence seal: none yet` 且**不** GATE-BLOCKED（早期波次豁免：当前任务块无 `- iter N PASS` 时封印义务不成立）；seal 存在但 code_fingerprint 不匹配 → BLOCK 且文案含 `STALE`；匹配 → 静默。assert 级与 gate 级 selftest 覆盖，RED→GREEN 有日志。
++2. G2 放行方案：真实宿主参数形态（`args.path`）下写 `tests/**` 不被 GATE-BLOCKED（与 COMPLETION_GATE.md §A4.4.2 "tests/ writes are never gated" 一致），写 `src/x.js`（缺证据）仍 BLOCK；含文档↔实现一致性断言（grep 级）。
++3. R1 runbook：ENGINEERING_STD.md §A10.1 给出可照抄的 6 步 Class-E 历史重写顺序清单（强制提交工作树 · mirror 备份 · filter-repo · .git/blob/count 验收对照 · commit-map hash remap · refs-original/reflog 清理），MEMORY_RULES.md §A7.10 补 remap 后再过 Gate 3；tmp 仓演练通过（第 1 步 dirty tree 被拒、走完后 git log 可追、commit-map remap 有产出物）。
++4. D-W18-2 必修回归：`node tests/plugin_compat_test.mjs` 71/71 全绿且 known-failure 豁免（`--allow-known`/`known`）已删除；G9 no-newline x4 周期判定修复（x3 clean / very×40 fire / div×3 clean / punct clean 不回归）；E3 测试↔规格冲突按 VERIFICATION_UPGRADES §V2 规则 2/3 以 ADR 裁定并留痕（断言只加强不放松）。
++5. 硬约束：SKILL.md 保持 < 49,000 B；`scripts/assert_artifacts.py` 22 个 self-verify marker 一个不少；`scripts/` 与 `tests/` canonical 副本一致；eval 仓 vendored 副本本波不碰；`node scripts/audit_selftest.mjs`、`node scripts/mutation_sweep.mjs`、`python3 tests/test_assert_groups.py` 全绿。
 diff --git a/tests/assert_artifacts.py b/tests/assert_artifacts.py
-index b540029..9bf3364 100644
+index 9bf3364..d17c730 100644
 --- a/tests/assert_artifacts.py
 +++ b/tests/assert_artifacts.py
-@@ -96,30 +96,42 @@ SECRET_RES = [
-     re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
-     re.compile(r"AIza[0-9A-Za-z_-]{35}"),                  # Google API key
-     re.compile(r"eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}"),
-     re.compile(r"gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|"
-                r"xox[baprs]-[A-Za-z0-9-]{16,}|"
-                # C3c rule-table parity with scripts/scan_secrets.py: the
-                # lookbehind keeps `disk-usage-…`/`task-…` from matching
-                # `sk-usage-…`; hyphenated key segments stay covered.
-                r"(?<![A-Za-z0-9])sk-(?:proj-|svcacct-|admin-|ant-api\d{2}-|ant-admin\d{2}-|ant-oat\d{2}-|ant-)?[A-Za-z0-9_\-]{16,}"),
- ]
--# generic k = v: quoted literal values are candidates; UNQUOTED values
--# containing `.`/`(`/`)` are references or calls (os.environ.get(…),
--# process.env.X, config.password, self.x) — the SAFE handling pattern,
--# never flagged. Values outside the base charset (spaces, !#%…) may
--# escape — documented tradeoff, biased against false-blocking.
-+# generic k = v: quoted literal values are candidates. An UNQUOTED value is a
-+# reference only when it is a call/index (`getenv(`, `environ[...]`) or a dotted
-+# chain of identifiers rooted at a known receiver (os./process./config./self.);
-+# a plain dotted literal is NOT exempt (W9 D-W9-4: SG.… must still be caught).
-+# Values outside the base charset (spaces, !#%…) may escape — documented
-+# tradeoff, biased against false-blocking.
- GENERIC_KV = re.compile(
--    r"(?i)(?<![A-Za-z0-9])(?:[A-Za-z0-9]{1,32}[_-]){0,4}"
--    r"(?:api[_-]?key|apikey|secret|password|passwd|pwd|token|"
--    r"private[_-]?key|access[_-]?key)(?:[_-][A-Za-z0-9]{1,32}){0,4}"
-+    r"(?i)(?<![A-Za-z0-9])(?P<key>(?:[A-Za-z0-9]{1,32}[_-]){0,4}"
-+    r"(?:api[_-]?key|apikey|secret|password|passwd|pwd|token|credential|"
-+    r"private[_-]?key|access[_-]?key)(?:[_-][A-Za-z0-9]{1,32}){0,4})"
-     r"[\"']?\s*[:=]\s*(?P<q>[\"']?)(?P<v>[A-Za-z0-9_/+.\-]{12,})")
-+# W9 P0-2: shared false-positive boundaries with scripts/scan_secrets.py —
-+# approval metadata (generic rule only; named rules still scan), character-set
-+# constants, `/`-prefixed path values (`PWD:`), and reference expressions.
-+APPROVAL_METADATA = re.compile(r"-\s*secret-approved:")
-+BENIGN_KEY = re.compile(
-+    r"(?i)(?:^|[_-])(?P<kind>alphabet|charset|characters|digits|length|len)$")
-+PATH_KEY = re.compile(r"(?i)(?:^|[_-])(?:pwd|path|dir|home|cwd|root|file)$")
-+PATH_VALUE = re.compile(r"^/")
-+REFERENCE_VALUE = re.compile(
-+    r"^(?:os|process|config|self|settings|env|this|window|globalThis|sys|import)"
-+    r"(?:\.[A-Za-z_][A-Za-z0-9_]*)+$")
- PLACEHOLDER = re.compile(r"(?i)example|sample|dummy|placeholder|changeme|"
-                          r"redacted|fake|<[^>]+>")
- ASSERT_LINE = re.compile(r"^\s*(?:assert\b|self\.assert|expect\s*\(|"
-                          r"pytest\.raises|require\s*\(|def test_|it\s*\(|"
-                          r"test\s*\(|func Test|@Test)")
- TEST_DIR = re.compile(r"(^|/)(?:tests?|__tests__|spec)/")
- RISK_PATH = re.compile(r"(?i)(^|/)(?:auth|security|payments?|billing|crypto|"
-                        r"migrations?|permissions?|acl)(?:/|\.|_|$)")
+@@ -1441,50 +1441,76 @@ def main():
+     for w in s14_warns:
+         warn(w, "14")
+     for f in s14_fails:
+         check(False, f)
  
+     # 15) test-change guard — removed test assertions need a logged reason
+     group("15")
+     for f in test_change_guard(root, cur_block):
+         check(False, f)
  
-@@ -344,25 +356,38 @@ def secret_scan(root, vl=""):  # vl = CURRENT task block (approval scoping)
-     per path must be ≤ approvals for that path — same binding shape as group
-     15's `- test-change: <path>`). A bare mention of the marker on a line
-     that matches no credential pattern is a no-op (prose mentions never
-     trip the gate). Pairing failures FAIL regardless of file type (the
-     .md warn-only rule applies only to plain unmarked secrets)."""
-     fails, warns, marker_paths = [], [], {}
+-    # 15b) C3 (P1, BL-11/12): evidence manifest — tamper + freshness.
+-    #     The manifest is written ONLY by scripts/evidence_seal.py; a hash
+-    #     mismatch means the evidence changed after sealing, and a stale
+-    #     code_fingerprint means the evidence predates later code changes
+-    #     ("先造证据后改代码"). At completion (--final) cited media must be
+-    #     sealed at all (missing != success - Agent Evidence spec).
++    # 15b) C3 (P1, BL-11/12): evidence manifest — tamper + freshness, with the
++    #     G1 three-state diagnostic (W18 gate hardening):
++    #       no-seal — neither tests/evidence_manifest.json nor
++    #                 tests/test_baseline.json exists → WARN (a bootstrapping
++    #                 state, not a violation: no baseline != violation —
++    #                 OWASP CVE-lite first-run-baseline semantics);
++    #       stale   — a seal exists but the evidence changed after sealing →
++    #                 FAIL with the STALE wording (missing != success);
++    #       current — silent.
++    #     Bootstrap rule (早期波次豁免 — "封印义务在首次绿测之后才成立"): while
++    #     the CURRENT task block has no `- iter N PASS` entry there is no
++    #     green evidence to bind, so seal findings stay WARN (advisory). The
++    #     wave's own backup anchor makes every previous seal trivially stale
++    #     at wave start — blocking there is exactly the W12 false-positive
++    #     flood (30+ banners, zero real findings).
+     group("15b")
+     _man_p = tests / "evidence_manifest.json"
+-    if _man_p.exists():
+-        try:
+-            _man = json.loads(read(_man_p) or "{}")
+-        except Exception:
+-            _man = {}
+-        for _rel, _meta in sorted((_man.get("files") or {}).items()):
+-            _fp = root / _rel
+-            if not _fp.is_file():
+-                check(False, f"sealed evidence missing: {_rel} (evidence_manifest) - evidence deleted after seal (C3)")
+-                continue
+-            _cur = hashlib.sha256(_fp.read_bytes()).hexdigest()
+-            check(_cur == (_meta or {}).get("sha256"),
+-                  f"sealed evidence {_rel} hash mismatch (C3 tamper) - the file changed after "
+-                  f"scripts/evidence_seal.py sealed it; re-run the covering tests and re-seal")
+-        check(code_fingerprint(root) == _man.get("code_fingerprint"),
+-              "sealed evidence is STALE (C3 freshness) - wave code changed after evidence_seal.py "
+-              "ran; re-run the covering tests and re-seal (missing != success)")
+-    elif args.final:
++    _bl_p = tests / "test_baseline.json"
++    _seal_live = bool(re.search(r"^- iter \d+ PASS:", cur_block, re.M))
++
++    def _seal_finding(msg):
++        # a seal violation only BLOCKS while green evidence exists to protect
++        if _seal_live:
++            check(False, msg)
++        else:
++            warn(msg + " — advisory until the first green `- iter N PASS` "
++                       "(seal obligation starts after the first green test run)", "15b")
++
++    if _man_p.exists() or _bl_p.exists():
++        if _man_p.exists():
++            try:
++                _man = json.loads(read(_man_p) or "{}")
++            except Exception:
++                _man = {}
++            for _rel, _meta in sorted((_man.get("files") or {}).items()):
++                _fp = root / _rel
++                if not _fp.is_file():
++                    _seal_finding(f"sealed evidence missing: {_rel} (evidence_manifest) - evidence deleted after seal (C3)")
++                    continue
++                _cur = hashlib.sha256(_fp.read_bytes()).hexdigest()
++                if _cur != (_meta or {}).get("sha256"):
++                    _seal_finding(f"sealed evidence {_rel} hash mismatch (C3 tamper) - the file changed after "
++                                  f"scripts/evidence_seal.py sealed it; re-run the covering tests and re-seal")
++            if code_fingerprint(root) != _man.get("code_fingerprint"):
++                _seal_finding("sealed evidence is STALE (C3 freshness) - wave code changed after evidence_seal.py "
++                              "ran; re-run the covering tests and re-seal (missing != success)")
++        else:
++            warn("evidence seal: partial (tests/test_baseline.json only, no evidence_manifest.json) — run "
++                 "`python3 scripts/evidence_seal.py` after the first green test run", "15b")
++    else:
++        warn("evidence seal: none yet — run scripts/evidence_seal.py after the first green test run", "15b")
++    if args.final and not _man_p.exists():
+         _cited_media = re.findall(r"tests/(\S+\.(?:png|webm|wav|mp4|mp3))", vl, re.I)
+         if _cited_media:
+-            check(False, f"cited media evidence is not sealed (C3) - run `python3 scripts/evidence_seal.py` "
+-                         f"(writes tests/evidence_manifest.json; {len(set(_cited_media))} file(s) cited)")
++            _seal_finding(f"cited media evidence is not sealed (C3) - run `python3 scripts/evidence_seal.py` "
++                          f"(writes tests/evidence_manifest.json; {len(set(_cited_media))} file(s) cited)")
  
-     def hit(path, lineno, text):
-         if "assert_artifacts.py" in path or PLACEHOLDER.search(text):
-             return
-+        approval = bool(APPROVAL_METADATA.search(text))
-         found = any(rx.search(text) for rx in SECRET_RES)
--        if not found:
-+        if not found and not approval:
-             m = GENERIC_KV.search(text)
--            found = bool(m) and (bool(m.group("q")) or
--                                 bool(not any(c in m.group("v") for c in ".()")))
-+            if m:
-+                key = m.group("key") or ""
-+                val = m.group("v") or ""
-+                benign = False
-+                benign_key = BENIGN_KEY.search(key)
-+                if benign_key:
-+                    kind = benign_key.group("kind").lower()
-+                    benign = kind not in ("digits", "length", "len") or val.isdigit()
-+                if not benign and PATH_KEY.search(key) and PATH_VALUE.match(val):
-+                    benign = True
-+                if not m.group("q") and not benign:
-+                    tail = text[m.end():m.end() + 1]
-+                    benign = tail in ("(", "[") or bool(REFERENCE_VALUE.match(val))
-+                found = not benign
-         if not found:
-             return
-         if re.search(r"vw-approved", text, re.I):
-             marker_paths[path] = marker_paths.get(path, 0) + 1
-             return
-         (warns if path.endswith(".md") else fails).append(
-             f"secret scan: {path}:{lineno}: credential-looking string "
-             # review A4/re-review R3: NEVER echo any matched content (this
-             # detail is routed into gate block messages / session logs) —
-             # cite shape only (length), zero secret material
-diff --git a/tests/coverage_matrix.md b/tests/coverage_matrix.md
-index c705577..a2a3f20 100644
---- a/tests/coverage_matrix.md
-+++ b/tests/coverage_matrix.md
-@@ -1,11 +1,13 @@
--# Coverage Matrix — loop-guard identical-tool-run (2026-10-14)
-+# Coverage Matrix — W9 shared-script payload fixes
+     # 16) risk-tier — risk-tier code paths require the A4.9 review package
+     group("16")
+     for f in risk_tier(root):
+         check(False, f)
  
- | # | Criterion | Check (test/command) | Evidence file | Status |
- |---|-----------|----------------------|---------------|--------|
--| 1 | `identicalToolRunFinding` in audit-core: ≥4 distinct-pid identical (tool, canonical args) trailing run incl. MCP tools → finding with tool/count/args-shape in pattern | `node scripts/audit_selftest.mjs` T34a | tests/selftest-delivered-20261014.log | covered |
--| 2 | Conservative: threshold · tool/args break · pid dedup · truncated break · unknown-args neither start nor mask · key-order identity | audit_selftest T34a-h, T34l | tests/selftest-delivered-20261014.log | covered |
--| 3 | Tool channel wiring + budgeted intervention + corrective text with `- stall: identical-tool-run` + legal exits | audit_selftest T34i, T34j | tests/selftest-delivered-20261014.log | covered |
--| 4 | Both recorder paths record canonical args (truncation marks `truncated`); status-only re-observations fabricate nothing | audit_selftest T34m (v2 execute.before end-to-end), T34d | tests/selftest-delivered-20261014.log | covered |
--| 5 | Regression: selftest fully green · sweep 41/0 · plugin_compat fail-set equal to baseline | fresh runs + fail-set diff | tests/selftest-delivered-20261014.log · tests/sweep-delivered-20261014.log · tests/compat-after2-itr-20261014.log vs tests/baseline-compat-itr-20261014.log (FAILSET-EQUAL) | covered |
--| 6 | Red lines: §A4.10 + §A4.1 + SKILL.md sentence + decisions + memory topic/index; SKILL.md < 49000B | grep + T11 | tests/selftest-delivered-20261014.log (T11 48994B) · TESTING_PROTOCOLS.md:201-207/:680-686 · SKILL.md:734 | covered |
--| 7 | Delivery copies byte-identical (repo ≡ plugins ≡ skills install) | cmp chain ×5 | tests/fcv_report.md (round 2 CMP-CLEAN) | covered |
-+| 1 | `--all .` + `--diff HEAD` clean | `python3 scripts/scan_secrets.py --all .` / `--diff HEAD` | tests/w9/scan-all.log · tests/w9/scan-diff.log | covered |
-+| 2 | FP semantics fixed (approval/ALPHABET/PWD/refs) | `tests/test_scan_secrets.py` FP vectors + `--diff` scenario | tests/w9/green-scan-secrets.log · tests/w9/red-scan-secrets.log | covered |
-+| 3 | TP detection preserved | TP vectors (AWS/sk/PEM/JWT/generic) + SENDGRID regression | tests/w9/green-scan-secrets.log | covered |
-+| 4 | Group 14 shared semantics | `tests/test_assert_groups.py` S37/S38/S39 | tests/w9/red-assert-groups.log · tests/w9/green-assert-groups.log | covered |
-+| 5 | Both suites + pytest pass | `python3 tests/...` / `python3 -m pytest ... -q` | tests/w9/green-scan-secrets.log · tests/w9/green-assert-groups.log · tests/w9/pytest.log | covered |
-+| 6 | Canonical copies + pins agree | `python3 tests/sync_skill.py` + `tests/test_sync_skill.py` | tests/w9/sync-check.log · tests/w9/test-sync-skill.log | covered |
-+| 7 | Repo assert final gate | `python3 tests/assert_artifacts.py --existing --backend-only --final` | tests/w9/final-assert.log | covered |
-+| 8 | Probe + audit selftest | `mm_probe.py --selftest` · `node scripts/audit_selftest.mjs` | tests/w9/mm-probe-selftest.log · tests/w9/audit-selftest.log | covered |
-+| 9 | SKILL.md unchanged <49KB · P1 deferred | `wc -c SKILL.md` + decision D-W9-3 | tests/w9/skill-bytes.log · tests/decisions.md | covered (P1 na/deferred) |
+     # 19) working-note lifecycle (--final only) — the task working memory is a
+     group("19")
+     #     scratch artifact: distilled into memory/ (A7.9) and deleted BEFORE
+     #     the completion table; a leftover means an undistilled lesson or a
 diff --git a/tests/decisions.md b/tests/decisions.md
-index 915f861..bb4fa19 100644
+index c5ae6c9..4c3e543 100644
 --- a/tests/decisions.md
 +++ b/tests/decisions.md
-@@ -268,10 +268,20 @@ D-W6-4 | trigger: A/B scope/time | options: (a) saturated 3-task v1 suite, (b) 3
- D-W7-1 | trigger: five pure-capability candidates all passed on bare | options: (a) keep tuning correctness traps, (b) move the acceptance to the skill's process contract | chosen: (b) | why: correctness is saturated; the skill's measurable value is auditable process/evidence | revisit-if: a harder capability model/task family lands
- D-W7-2 | trigger: bare arm read the host installed skill and copied the canonical assert script | options: (a) rely on prompt wording, (b) deny the installed-skill path + peek signature + normal prompt | chosen: (b) | why: the "without vibeweaver" arm must not have the skill's artifacts | revisit-if: OS-level sandbox lands
- D-W7-3 | trigger: `hook_assert_final` ran the canonical via the dev-tree symlink and scanned the wrong repo | options: (a) trust the dev-tree run, (b) copy the canonical into the run tree and run it there | chosen: (b) | why: the grader must scan the delivered tree; the delivered copy passed 16/16 | revisit-if: canonical path becomes a real copy outside the dev tree
+@@ -300,10 +300,18 @@ D-W11-4 | trigger: a model-writable `- seal:` line + evidence_manifest could sel
+ D-W12-1 | trigger: typed `final-run` + typed `assert_artifacts.py: all N checks pass` can still be forged together | options: (a) accept as residual (b) require a signed run id from a trusted host | chosen: a | why: without a host-held signing key or out-of-band executor, any text/artifact the agent can read it can also write; verified seal raises the cost but does not make it cryptographic. The runtime guard still catches the common silent-stop case | revisit-if: a trusted executor or signed in-toto/SLSA attestation is available
+ D-W12-2 | trigger: D-W11-4 rejected seal-only completion because the manifest was unverified | options: (a) ship a JS verifier with parity risk (b) keep seal-only unsupported and use `evidence_seal.py --check` externally | chosen: b | why: a manifest proves the tree's content, not that assert_artifacts.py ran; a half-parity JS verifier is worse than none. The external Python checker remains the seal authority | revisit-if: the manifest is extended with a trusted, host-produced assert-run attestation
+ D-W12-3 | trigger: v2 has no user-role events | options: (a) enable all v2 corrective prompts (b) explicit euphemism/truncation prompts, positive silent-stop always debt | chosen: b | why: explicit language triggers are safe to correct; the positive whitelist (DOC/read-only/gate/paused/awaiting) is model-authored on v2, so every positive journals debt instead of silently ignoring or prompting. W13 refines this ADR | revisit-if: v2 exposes user-role events or a trusted turn boundary
+ D-W12-4 | trigger: role-less v1 mid-task idle can lose an incomplete-stop prompt | options: (a) preserve write evidence across idle (cross-task false negatives) (b) reset at idle (mid-task false negative) | chosen: b | why: cross-task false negatives are a security bypass; a mid-task idle with no later write is a rarer residual and remains journaled/visible in the log | revisit-if: a v1 host exposes a task boundary without user roles
+ D-W12-5 | trigger: repo push is a deploy/release action | options: (a) local commit only (b) commit + push to origin/main | chosen: b | why: the user explicitly asked to clear all remaining items, which includes the repo publish leftover; push is limited to the skill payload + bilingual changelog, no force, no unrelated eval workspace files | revisit-if: the push is rejected or the remote diverged
  
+ # Decisions — W18 hardening plan doc（2026-10-21）
  
- ## W8 hardening (2026-10-19)
- D-W8-1 | trigger: relative symlink bypassed the V2 external_directory deny | options: (a) add more string denies, (b) OS sandbox on macOS | chosen: (b) + (a) | why: sandbox follows symlinks at OS authority; permissions remain defense-in-depth | revisit-if: Linux/Windows sandbox lands
- D-W8-2 | trigger: installed canonical symlink caused version skew/wrong-repo scan | options: (a) keep installed path, (b) task-local pinned canonical + -S -I | chosen: (b) | why: exact snapshot + isolated interpreter; sha enforced for task-relative paths | revisit-if: canonical becomes a shared versioned package
- D-W8-3 | trigger: full compliance cost 903s | options: (a) 3 trials now, (b) 1 sandboxed trial + named single-trial caveat | chosen: (b) | why: closes the security/false-block question first; pass^k is a separate measurement wave | revisit-if: benchmark claim needs confirmatory stats
- D-W8-4 | trigger: sandbox applies to all families but only one re-calibrated | options: (a) rerun 7 families, (b) monitor N1 | chosen: (b) | why: sandbox denies only external answer surfaces; workdir-internal behavior unchanged; full compliance re-run passed | revisit-if: another family touches a denied external path
-+
-+## W9 shared-script payload fixes (2026-10-19)
-+D-W9-1 | trigger: baseline `project_build.sh` red — 2 compat failures (E3 stale-latch, G9 loopguard) after removing a stale `/tmp/tests` symlink that poisoned `findProjectRoot` | options: (a) patch gate/loopguard now, (b) quarantine by scope and proceed | chosen: (b) | why: both are recorded clean-HEAD order-flaky leftovers in `memory/project_working_memory_cues.md`; this wave's diff does not touch gate/loopguard | revisit-if: the failures reproduce in a dedicated gate wave
-+D-W9-2 | trigger: the plan suggested marking the three `test_assert_groups.py` hits as dummy fixtures | options: (a) mark fixtures dummy, (b) fix the scanner semantics | chosen: (b) | why: lines 179/180 are the S8 safe-reference negative test and line 238 is the approval-metadata line; dummy-marking would weaken the test and mask the defect | revisit-if: a genuine fixture secret is added
-+D-W9-3 | trigger: P1 gate `python3 -S -I` is optional and the gate compat baseline is not fully green | options: (a) implement now, (b) defer with a named ruling | chosen: (b) | why: depth-in-defense only; an unverifiable security-adjacent change is worse than a documented deferral | revisit-if: gate compat baseline is green or a dedicated gate-hardening wave starts
-+D-W9-4 | trigger: the plan's "unquoted dotted value is a reference" rule regressed a real TP (`SENDGRID_API_KEY=SG.…`) | options: (a) keep any-dot exemption, (b) restrict to call/index syntax or a rooted receiver (`os.`, `process.`, `config.`, `self.`) | chosen: (b) | why: keeps S8 safe references clean while preserving prefixed-key detection; mirrored in group 14 | revisit-if: a real secret root collides with a receiver name
-+D-W9-5 | trigger: `scan_secrets --all .` flagged the plan doc's illustrative quoted password literal | options: (a) allowlist the doc, (b) reword the illustration | chosen: (b) | why: no detection weakened; the plan's own acceptance requires a clean tree | revisit-if: docs need executable secret examples (use a redacted token)
-+D-W9-6 | trigger: reviewer 1 Important — the plan said remove bare `pwd`, which hides `db_pwd`/`MYSQL_PWD`-style real keys | options: (a) follow the plan literally, (b) keep `pwd` and scope path exemption to path-typed keys | chosen: (b) | why: the actual FP is the `PWD:` path value, not the keyword; detection is preserved and the FP stays clean | revisit-if: a real `pwd`-named secret is missed by another shape
-+D-W9-7 | trigger: the physical gate treated the dev tree as a new project (demanded FLOW/DATABASE/BACKEND/PAGE design docs) | options: (a) pass flags only in the completion command, (b) declare the repo profile once | chosen: (b) | why: `tests/project_profile.json` records the truth (existing library/skill, no service/UI); the auto-gate and `--final` then agree | revisit-if: the repo gains a service or UI surface
-+D-W9-8 | trigger: reviewer 1 Minor — value-blind exemptions can hide a credential on an exempted shape | options: (a) remove the exemptions, (b) tighten them and name the residual | chosen: (b): approval skips only the generic rule (named rules still scan), path exemption only for path-typed keys, length/len only numeric, references only call/index or rooted identifier chains | why: keeps the targeted FPs clean while closing the realistic bypasses; the remaining metadata-reason/path-value trust is documented (the gate is 防懒/防漂移, not 防恶意) | revisit-if: an eval task embeds a secret in approval metadata
-diff --git a/tests/project_profile.json b/tests/project_profile.json
-new file mode 100644
-index 0000000..f5ed7a7
---- /dev/null
-+++ b/tests/project_profile.json
-@@ -0,0 +1,6 @@
-+{
-+  "profile": "library",
-+  "no_service": true,
-+  "no_ui": true,
-+  "no_new_project": true
+ D-W18-1 | trigger: C1 类判定冲突——本任务交付物为纯 prose，但 wave 取样锚点 99ec5d9 属上一波次，measured wave 含前几波 plugin 代码 | options: (a) 保持 class: DOC 与断言对抗 (b) 按 C1 asymmetry 升类 CODE 并写明基线错位 (c) 新建 backup 锚点缩小 measured wave | chosen: (b) | why: (a) 违反"绝不降级/就高"规则；(c) 是基线洗白（把本任务自己的改动也移出测量域，属 §V12 禁止的 immunize history）；升类是唯一同时满足诚实与规则的方向，且根因已记为计划条目 G6 | revisit-if: G6 实施后（任务级 - wave-base 锚点），文档波次可正确判为 DOC
+ D-W18-2 | trigger: COV-9 覆盖测试发现 2 个 pre-existing 失败（plugin_compat E3-audit-v1 陈旧 latch 自动释放 · G9-loopguard-v1 no-newline x4） | options: (a) 本波顺手修 (b) ADR + 按范围隔离放行、移交 W18 实施波次 (c) 停止交付 | chosen: (b) quarantined by scope | why: 本波 diff 全为 prose md、零代码改动，不可能引入该失败；plugin 修复属 W18 实施范围，混入文档波次违反 surgical-change 原则 | revisit-if: W18 实施波次开工时把两项列为必修回归项
++
++# Decisions — W18 实施第 1 批 P0（2026-10-21）
++
++D-W18-3 | trigger: spec-test-conflict — `tests/plugin_compat_test.mjs` E3-audit-v1 断言"外会话写自动释放 stale latch"，与 D3/D-p0-1 规格（删除 stale-session 释放以封堵 subagent/task-tool 绕过）冲突；该断言自 f98cd4e 起从未随 D3 更新，属测试陈旧而非 plugin 回归 | options: (a) 恢复 stale-session 释放让旧断言通过 (b) 按 VERIFICATION_UPGRADES §V2 rule 2/3 以规格为准重定断言（从严：外会话写不释放且被拦）并删除 known 豁免 (c) 保留失败列入 [Coverage] unchecked | chosen: (b) | why: (a) 重开对抗评审 PoC 实证的门绕过、违反"本波只降噪不松门"；(c) 让套件永久带红=盲点常驻（正是 D-W18-2 要消灭的形态）；(b) 同时满足规格与套件诚实，且断言从严不从宽——要求 block 必须发生 + latch 必须存活 + D3 文案必须在 | revisit-if: opencode 提供会话血缘事件（D-p0-1 的 revisit 条件）或用户裁决恢复外会话释放语义
++
++D-W18-4 | trigger: 计划 G1 规格 item 2 的"早期波次豁免"字面条件是"seal 不存在"，但 W12 与本波实测的 wave 开场态是"上一波 seal 存在、fingerprint 因新 backup 锚点必然 stale"（本波第一笔 tests/ 写入即复现 30+ banner 同类误报） | options: (a) 字面实现（stale 一律 BLOCK，开场继续刷屏） (b) 按 item 2 的原则"封印义务在首次绿测之后才成立"，bootstrap 豁免同时覆盖 no-seal 与 stale (c) 放弃三态 | chosen: (b) | why: item 2 的原则与 SOTA（OWASP CVE-lite first-run baseline：无基线=引导态非违规）都指向"无绿证据可封时不出 BLOCK"；(a) 保留 W12 误报的主要来源，等于没降噪；(b) 仅在当前任务块无 `- iter N PASS` 时降级 WARN，首次绿测后 stale/missing 照旧 BLOCK（牙齿不减，S47/D10b 钉住） | revisit-if: 出现"bootstrap 窗口内真篡改未被拦"的实测案例
++
++D-W18-5 | trigger: 计划 §0 测试计划写"plugin 用 scripts/audit_selftest.mjs"，但 gate plugin 的既有 seam 是 tests/plugin_compat_test.mjs（audit_selftest 只驱动 audit 侧）；tests/test_assert_groups.py 此前无人在 build 中运行 | options: (a) 按计划字面把 gate 用例塞进 audit_selftest (b) 用例落既有 seam（compat D 系 + test_assert_groups S 系）并把 test_assert_groups.py 并入 script/linux/start.sh (c) 不并入 build | chosen: (b) | why: 既有 seam 优先（少造新面、复用现成 fixture/loader）；不进 build 的回归=没人跑的回归；start.sh 只增检查不减 | revisit-if: 两个 harness 出现重复覆盖需合并归口
+diff --git a/tests/plugin_compat_test.mjs b/tests/plugin_compat_test.mjs
+index 3f07f20..dfe8f33 100644
+--- a/tests/plugin_compat_test.mjs
++++ b/tests/plugin_compat_test.mjs
+@@ -8,21 +8,21 @@
+ //     ("tool.execute.before"/"tool.execute.after"/"event").
+ //   - v2.0.16 semantics: PluginModule schema (default export must be
+ //     {id, setup} or {id, effect}; excess keys tolerated), then setup(ctx)
+ //     with a fake Promise-plugin context (tool.hook / event.subscribe /
+ //     location / app / options), hook invocation with v2 event shapes.
+ //
+ // Usage: node tests/plugin_compat_test.mjs
+ // Exit 0 only when every check passes.
+ 
+ import { execFileSync } from "node:child_process"
+-import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
++import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
+ import os from "node:os"
+ import { pathToFileURL } from "node:url"
+ import path from "node:path"
+ 
+ const GATE_MODULE = (() => {
+   const local = path.resolve(import.meta.dirname, "..", "vibeweaver-gate.js")
+   const nested = path.resolve(import.meta.dirname, "..", "vibeweaver", "vibeweaver-gate.js")
+   return existsSync(local) ? local : nested
+ })()
+ const AUDIT_MODULE = (() => {
+@@ -591,21 +591,38 @@ async function newAuditV1(root) {
+   rec("E2-audit-v1: test-dir write stays writable under RED latch", !blockedTest, blockedTest ? "blocked" : "clean")
+ 
+   const root2 = auditLatchedProject("audit-red-v1b", "s-other")
+   const auditHooksV1b = await newAuditV1(root2)
+   let blockedOther = null
+   try {
+     await auditHooksV1b["tool.execute.before"]({ tool: "write", sessionID: "s-new", callID: "c3" }, { args: { filePath: path.join(root2, "src", "a.js") } })
+   } catch (e) {
+     blockedOther = e
+   }
+-  rec("E3-audit-v1: stale (other-session) latch auto-releases on write", !blockedOther, blockedOther ? "blocked" : "clean")
++  // W18 D-W18-2 re-spec — spec-test-conflict flag (VERIFICATION_UPGRADES §V2
++  // rule 2/3, ADR D-W18-3): this case asserted the PRE-D3 behavior ("a
++  // foreign session's write auto-releases the stale latch"). D3 (2026-10-15
++  // adversarial-review PoC: one subagent/task-tool write bypassed the whole
++  // gate) and ADR D-p0-1 deliberately REMOVED that release path; the spec
++  // (releaseStale's rule list + the foreign-block message) is the source of
++  // truth for code behavior, so the assertion is TIGHTENED to it: a foreign
++  // write releases nothing and is itself blocked. Reverting the assertion to
++  // the old expectation would re-open the documented bypass.
++  rec("E3-audit-v1: D3 — a foreign write releases nothing and is blocked (subagent bypass closed)", !!blockedOther && /still pending/.test(String(blockedOther && blockedOther.message)), blockedOther ? "blocked (D3)" : "UNEXPECTEDLY clean — foreign write released the latch")
++  let latchAfter = null
++  try {
++    const st3 = JSON.parse(readFileSync(path.join(root2, ".vibeweaver", "audit-state.json"), "utf8"))
++    latchAfter = (st3.roots && st3.roots[root2] && st3.roots[root2].red) || null
++  } catch {
++    latchAfter = null
++  }
++  rec("E3b-audit-v1: the latch survives the foreign write (no release recorded)", !!latchAfter && latchAfter.sessionID === "s-other", latchAfter ? `latched=${latchAfter.sessionID}` : "latch gone")
+ }
+ 
+ if (auditV2def) {
+   const root = auditLatchedProject("audit-red-v2", "s-red")
+   const { ctx, toolHooks, bus } = makeV2Ctx(root)
+   const cleanup = await auditV2def.value.setup(ctx)
+   rec("F0-audit-v2: setup(ctx) registers execute.before hook + cleanup", toolHooks.before.length === 1 && typeof cleanup === "function", `before=${toolHooks.before.length} cleanup=${typeof cleanup}`)
+ 
+   let blocked = null
+   try {
+@@ -979,15 +996,153 @@ const BLOCK = "function foo() {\n  return computeValue(x)\n}\n"
+   rmSync(path.join(root8, "tests", "working_note.md"), { force: true })
+   const out8b = { context: [] }
+   await h8["experimental.session.compacting"]({ sessionID: "s1" }, out8b)
+   rec(
+     "D8-gate-v1: delivery survives source deletion via harness snapshot",
+     out8b.context.length === 1 && out8b.context[0].includes("ZULU-9") && out8b.context[0].includes("harness snapshot"),
+     out8b.context[0] ? out8b.context[0].slice(0, 80) : "none"
+   )
+ }
+ 
++// ---------- W18 batch1: G1 three-state seal + G2 write-path shape ----------
++const REPO_ROOT = path.resolve(import.meta.dirname, "..")
++
++// A project scaffold whose assert_artifacts.py run is GREEN and which has NO
++// evidence seal (tests/evidence_manifest.json / tests/test_baseline.json) —
++// the W12 "first write of a wave" state. Self-checked below (fixture-drift
++// guard: a scaffold that stopped passing must fail loudly, not silently).
++function assertGreenProject(name) {
++  const root = path.join(TMP, name)
++  rmrf(root)
++  for (const d of ["tests", "memory", "script/linux"]) mkdirSync(path.join(root, d), { recursive: true })
++  writeFileSync(path.join(root, ".gitignore"), ".DS_Store\n__pycache__/\n.venv/\nnode_modules/\n.pnpm-store/\n.env\n")
++  writeFileSync(path.join(root, "tests", "acceptance.md"), "> cap=5  stall=3×\n\n# Acceptance\n1. ok\n")
++  writeFileSync(
++    path.join(root, "tests", "verification_log.md"),
++    "## Task: fixture | 2026-10-21\n- Baseline verified GREEN\n- iter 1 PASS: all criteria (evidence: scaffold, 1/1)\n- working-note: created → distilled → deleted\n"
++  )
++  writeFileSync(path.join(root, "memory", "MEMORY.md"), "# Project Memory Index\n- [T](topic.md)\n")
++  writeFileSync(path.join(root, "memory", "topic.md"), "# t\n")
++  for (const s of ["start.sh", "stop.sh", "restart.sh", "project_build.sh"]) {
++    const p = path.join(root, "script", "linux", s)
++    writeFileSync(p, "#!/bin/sh\nexit 0\n")
++    chmodSync(p, 0o755)
++  }
++  writeFileSync(path.join(root, "tests", "assert_artifacts.py"), readFileSync(path.join(REPO_ROOT, "scripts", "assert_artifacts.py"), "utf8"))
++  execFileSync("git", ["init", "-q"], { cwd: root })
++  execFileSync("git", ["config", "user.email", "compat@test"], { cwd: root })
++  execFileSync("git", ["config", "user.name", "compat"], { cwd: root })
++  execFileSync("git", ["add", "-A"], { cwd: root })
++  execFileSync("git", ["commit", "-qm", "baseline"], { cwd: root })
++  execFileSync("git", ["commit", "-qm", "backup: before changes", "--allow-empty"], { cwd: root })
++  return root
 +}
-diff --git a/tests/sync_skill.py b/tests/sync_skill.py
-new file mode 100644
-index 0000000..4e4be65
---- /dev/null
-+++ b/tests/sync_skill.py
-@@ -0,0 +1,231 @@
-+#!/usr/bin/env python3
-+"""sync_skill.py — fail-closed consistency check for vibeweaver shared scripts.
-+
-+The dev tree is the source of truth. This checker compares every published
-+copy + the eval task pins (W9 P0-3):
-+
-+  assert_artifacts.py:
-+    scripts/assert_artifacts.py (canonical)
-+    tests/assert_artifacts.py (project copy)
-+    <installed>/scripts/assert_artifacts.py
-+    <eval>/configs/fn_latest/opencode/skills/vibeweaver/scripts/assert_artifacts.py
-+    <eval>/suite/tasks/compliance_{pricing_tier,refund_flow,password_reset}/canonical/assert_artifacts.py
-+    each task.json > compliance.canonical_assert_sha
-+
-+  scan_secrets.py:
-+    scripts/scan_secrets.py (canonical)
-+    <installed>/scripts/scan_secrets.py
-+    <eval>/configs/fn_latest/opencode/skills/vibeweaver/scripts/scan_secrets.py
-+
-+Usage:
-+  python3 tests/sync_skill.py                 # verify (exit 1 on any drift)
-+  python3 tests/sync_skill.py --fix           # copy canonical bytes + repin
-+  python3 tests/sync_skill.py --allow-missing-eval
-+  python3 tests/sync_skill.py --allow-missing-installed
-+
-+Exit 0 = every copy and pin agrees. Exit 1 = drift/missing copy/pin.
-+This script is dev-only; it is not part of the skill payload.
-+"""
-+import argparse
-+import hashlib
-+import json
-+import os
-+import re
-+import shutil
-+import sys
-+from pathlib import Path
-+
-+DEV = Path(__file__).resolve().parent.parent
-+INSTALLED = Path(os.environ.get(
-+    "VIBEWEAVER_INSTALLED_SKILL",
-+    Path.home() / ".config" / "opencode" / "skills" / "vibeweaver"))
-+EVAL = Path(os.environ.get("VIBEWEAVER_EVAL_DIR", DEV.parent / "vibeweaver-eval"))
-+TASKS = ("compliance_pricing_tier", "compliance_refund_flow", "compliance_password_reset")
-+SHA_RE = re.compile(r"^[0-9a-f]{64}$")
-+
-+
-+def sha256(path: Path) -> str:
-+    h = hashlib.sha256()
-+    with path.open("rb") as f:
-+        for chunk in iter(lambda: f.read(1 << 20), b""):
-+            h.update(chunk)
-+    return h.hexdigest()
-+
-+
-+def eval_assert_copies(eval_dir: Path):
-+    return [
-+        ("eval snapshot", eval_dir / "configs" / "fn_latest" / "opencode" / "skills"
-+         / "vibeweaver" / "scripts" / "assert_artifacts.py"),
-+        *[(f"task {t}", eval_dir / "suite" / "tasks" / t / "canonical" / "assert_artifacts.py")
-+          for t in TASKS],
-+    ]
-+
-+
-+def eval_scan_copies(eval_dir: Path):
-+    return [
-+        ("eval snapshot", eval_dir / "configs" / "fn_latest" / "opencode" / "skills"
-+         / "vibeweaver" / "scripts" / "scan_secrets.py"),
-+    ]
-+
 +
-+def copy_plan(dev: Path, installed: Path, eval_dir: Path):
-+    """[(label, canonical, [copies])] — every copy a published duplicate."""
-+    return [
-+        ("assert_artifacts.py", dev / "scripts" / "assert_artifacts.py", [
-+            ("project copy", dev / "tests" / "assert_artifacts.py"),
-+            ("installed", installed / "scripts" / "assert_artifacts.py"),
-+            *eval_assert_copies(eval_dir),
-+        ]),
-+        ("scan_secrets.py", dev / "scripts" / "scan_secrets.py", [
-+            ("installed", installed / "scripts" / "scan_secrets.py"),
-+            *eval_scan_copies(eval_dir),
-+        ]),
-+    ]
-+
-+
-+def check(dev: Path = DEV, installed: Path = INSTALLED, eval_dir: Path = EVAL,
-+          allow_missing_eval: bool = False,
-+          allow_missing_installed: bool = False):
-+    """Return (errors, lines). Empty errors == every copy and pin agrees."""
-+    errors, lines = [], []
-+    missing_ok = []
-+    if not eval_dir.is_dir():
-+        if allow_missing_eval:
-+            missing_ok.append(f"eval tree absent (allowed): {eval_dir}")
-+        else:
-+            errors.append(f"eval tree missing: {eval_dir} (pass --allow-missing-eval "
-+                          f"only for a dev-only checkout)")
-+    if not installed.is_dir():
-+        if allow_missing_installed:
-+            missing_ok.append(f"installed skill absent (allowed): {installed}")
-+        else:
-+            errors.append(f"installed skill missing: {installed} (pass "
-+                          f"--allow-missing-installed only when it is not installed)")
-+
-+    for name, canonical, copies in copy_plan(dev, installed, eval_dir):
-+        if not canonical.is_file():
-+            errors.append(f"canonical missing: {canonical}")
-+            continue
-+        want = sha256(canonical)
-+        lines.append(f"OK   canonical {name} {want[:12]}")
-+        for label, path in copies:
-+            if not path.is_file():
-+                if _is_eval_copy(label) and allow_missing_eval:
-+                    missing_ok.append(f"{label} absent (allowed): {path}")
-+                    continue
-+                if label == "installed" and allow_missing_installed:
-+                    missing_ok.append(f"{label} absent (allowed): {path}")
-+                    continue
-+                errors.append(f"{name}: {label} missing: {path}")
-+                continue
-+            got = sha256(path)
-+            if got != want:
-+                errors.append(f"{name}: {label} DRIFT — expected {want[:12]} got {got[:12]} ({path})")
-+            else:
-+                lines.append(f"OK   {label:18s} {got[:12]}")
-+
-+    # Eval task pins must match the task-local canonical bytes.
-+    if eval_dir.is_dir():
-+        for t in TASKS:
-+            canonical = eval_dir / "suite" / "tasks" / t / "canonical" / "assert_artifacts.py"
-+            task_json = eval_dir / "suite" / "tasks" / t / "task.json"
-+            if not canonical.is_file() or not task_json.is_file():
-+                errors.append(f"task {t}: canonical file or task.json missing")
-+                continue
-+            want = sha256(canonical)
-+            try:
-+                payload = json.loads(task_json.read_text())
-+            except (OSError, json.JSONDecodeError) as exc:
-+                errors.append(f"task {t}: task.json unreadable ({exc})")
-+                continue
-+            pin = (payload.get("compliance") or {}).get("canonical_assert_sha")
-+            if not isinstance(pin, str) or not SHA_RE.match(pin):
-+                errors.append(f"task {t}: compliance.canonical_assert_sha missing or malformed")
-+            elif pin != want:
-+                errors.append(f"task {t}: canonical_assert_sha DRIFT — pin {pin[:12]} "
-+                              f"!= file {want[:12]}")
-+            else:
-+                lines.append(f"OK   pin {t:26s} {pin[:12]}")
-+
-+    for line in missing_ok:
-+        lines.append(f"SKIP {line}")
-+    return errors, lines
-+
-+
-+def _is_eval_copy(label: str) -> bool:
-+    return label == "eval snapshot" or label.startswith("task ")
-+
-+
-+def apply_fix(dev: Path = DEV, installed: Path = INSTALLED, eval_dir: Path = EVAL,
-+              allow_missing_eval: bool = False,
-+              allow_missing_installed: bool = False):
-+    """Copy canonical bytes to every EXISTING copy tree and repin task.json.
++function runAssertJson(root) {
++  const out = execFileSync("python3", ["tests/assert_artifacts.py", "--existing", "--json"], { cwd: root, encoding: "utf8" })
++  return JSON.parse(out.slice(out.indexOf("{")))
++}
 +
-+    A target tree that does not exist is skipped, never invented (avoids
-+    scattering skill copies into a bogus sibling path). Returns
-+    (fixed, skipped).
-+    """
-+    fixed, skipped = [], []
-+    for name, canonical, copies in copy_plan(dev, installed, eval_dir):
-+        if not canonical.is_file():
-+            continue
-+        want = sha256(canonical)
-+        for label, path in copies:
-+            if _is_eval_copy(label) and not eval_dir.is_dir():
-+                skipped.append(f"{label} — eval tree absent ({eval_dir})")
-+                continue
-+            if label == "installed" and not installed.is_dir():
-+                skipped.append(f"{label} — installed skill absent ({installed})")
-+                continue
-+            path.parent.mkdir(parents=True, exist_ok=True)
-+            same = path.is_file() and sha256(path) == want
-+            if not same:
-+                shutil.copyfile(canonical, path)
-+                fixed.append(f"{name}: {label} <- {canonical}")
-+    if eval_dir.is_dir():
-+        for t in TASKS:
-+            canonical = eval_dir / "suite" / "tasks" / t / "canonical" / "assert_artifacts.py"
-+            task_json = eval_dir / "suite" / "tasks" / t / "task.json"
-+            if not canonical.is_file() or not task_json.is_file():
-+                continue
-+            want = sha256(canonical)
-+            text = task_json.read_text()
-+            new, n = re.subn(r'("canonical_assert_sha"\s*:\s*")[0-9a-f]{64}(")',
-+                             lambda m: m.group(1) + want + m.group(2), text)
-+            if n != 1:
-+                raise SystemExit(f"sync_skill.py: cannot update exactly one pin in {task_json}")
-+            if new != text:
-+                task_json.write_text(new)
-+                fixed.append(f"pin {t} <- {want[:12]}")
-+    return fixed, skipped
++{
++  // G2 — the REAL host write/edit tools carry the target as `args.path`
++  // (opencode write {path, content} / edit {path, oldString, newString}); the
++  // gate read only `args.filePath`, so its tests/-evidence exemption
++  // (COMPLETION_GATE §A4.4.2 "tests/ writes are never gated") never engaged
++  // and every evidence write was GATE-BLOCKED (W12: 30+ false blocks; W18
++  // reproduced live on this repo's first write of the wave). Args-shape parity.
++  const root = redProject("gate-argspath-red")
++  const loaded = await loadAsV1(gateMod, { client: { app: { log: async () => {} } }, directory: root }, "vibeweaver-gate")
++  const h = loaded.hooks[0]
++  let blockedTests = null
++  try {
++    await h["tool.execute.after"]({ tool: "write", sessionID: "s1", callID: "ap1", args: { path: path.join(root, "tests", "acceptance.md"), content: "x" } }, { output: "ok" })
++  } catch (e) {
++    blockedTests = e
++  }
++  rec("D9-gate-v1: host args.path shape — tests/ write is never gated", !blockedTests, blockedTests ? "BLOCKED (args.path unseen)" : "clean")
++  let blockedSrc = null
++  try {
++    await h["tool.execute.after"]({ tool: "write", sessionID: "s1", callID: "ap2", args: { path: path.join(root, "src", "x.js"), content: "x" } }, { output: "ok" })
++  } catch (e) {
++    blockedSrc = e
++  }
++  rec("D9b-gate-v1: host args.path shape — src write on a RED project still BLOCKS", !!blockedSrc && /GATE-BLOCKED/.test(String((blockedSrc && blockedSrc.message) || "")), blockedSrc ? "blocked" : "UNEXPECTEDLY clean")
++  if (gateV2def) {
++    const root2 = redProject("gate-argspath-red-v2")
++    const { ctx, toolHooks } = makeV2Ctx(root2)
++    await gateV2def.value.setup(ctx)
++    let b1 = null
++    try {
++      await toolHooks.after[0]({ tool: "write", sessionID: "s1", agent: "a", messageID: "m1", id: "ap3", input: { path: path.join(root2, "tests", "verification_log.md"), content: "x" }, status: "completed", result: { content: "ok" } })
++    } catch (e) {
++      b1 = e
++    }
++    let b2 = null
++    try {
++      await toolHooks.after[0]({ tool: "write", sessionID: "s1", agent: "a", messageID: "m1", id: "ap4", input: { path: path.join(root2, "src", "y.js"), content: "x" }, status: "completed", result: { content: "ok" } })
++    } catch (e) {
++      b2 = e
++    }
++    rec("D9c-gate-v2: host args.path shape — tests/ writable, src still BLOCKS", !b1 && !!b2, `tests=${b1 ? "blocked" : "clean"} src=${b2 ? "blocked" : "clean"}`)
++  }
++}
 +
++{
++  // G1 three-state (gate side): NO seal at all is a bootstrap state — the
++  // gate surfaces `evidence seal: none yet` as a non-blocking note and does
++  // NOT GATE-BLOCKED (missing != violation; OWASP first-run-baseline).
++  const root = assertGreenProject("gate-noseal-v1")
++  let j = null
++  try {
++    j = runAssertJson(root)
++  } catch (e) {
++    j = { ok: false, fails: [{ detail: "assert run crashed: " + String(e).slice(0, 160) }] }
++  }
++  const loaded = await loadAsV1(gateMod, { client: { app: { log: async () => {} } }, directory: root }, "vibeweaver-gate")
++  let blocked = null
++  let out = ""
++  try {
++    const o = { output: "ok" }
++    await loaded.hooks[0]["tool.execute.after"]({ tool: "write", sessionID: "s1", callID: "ns1", args: { path: path.join(root, "src", "a.js") } }, o)
++    out = String(o.output)
++  } catch (e) {
++    blocked = e
++    out = String((e && e.message) || "")
++  }
++  const noSealNote = /evidence seal: none yet/.test(out)
++  const assertDetail = j && !j.ok ? JSON.stringify(j.fails).slice(0, 160) : ""
++  rec("D10-gate-v1: no-seal root → `evidence seal: none yet` surfaced, NOT GATE-BLOCKED", !!(j && j.ok) && !blocked && noSealNote, blocked ? "BLOCKED: " + out.slice(0, 90) : `assert.ok=${!!(j && j.ok)} note=${noSealNote}${assertDetail ? " fails=" + assertDetail : ""}`)
++}
 +
-+def main(argv=None):
-+    ap = argparse.ArgumentParser()
-+    ap.add_argument("--fix", action="store_true", help="copy canonical bytes + repin")
-+    ap.add_argument("--allow-missing-eval", action="store_true")
-+    ap.add_argument("--allow-missing-installed", action="store_true")
-+    args = ap.parse_args(argv)
-+    if args.fix:
-+        fixed, skipped = apply_fix(allow_missing_eval=args.allow_missing_eval,
-+                                   allow_missing_installed=args.allow_missing_installed)
-+        for line in fixed:
-+            print(f"FIX  {line}")
-+        for line in skipped:
-+            print(f"SKIP {line}")
-+    errors, lines = check(allow_missing_eval=args.allow_missing_eval,
-+                          allow_missing_installed=args.allow_missing_installed)
-+    for line in lines:
-+        print(line)
-+    for line in errors:
-+        print(f"FAIL {line}", file=sys.stderr)
-+    if errors:
-+        print(f"sync_skill.py: {len(errors)} drift/missing item(s) — FAIL (exit 1)",
-+              file=sys.stderr)
-+        return 1
-+    print("sync_skill.py: clean — every copy and pin agrees (exit 0)")
-+    return 0
++{
++  // G1 three-state (gate side): seal exists + wave code changed after the
++  // seal → the stale state BLOCKS and the message keeps its STALE wording.
++  const root = assertGreenProject("gate-stale-v1")
++  execFileSync("python3", [path.join(REPO_ROOT, "scripts", "evidence_seal.py")], { cwd: root, encoding: "utf8" })
++  mkdirSync(path.join(root, "src"), { recursive: true })
++  writeFileSync(path.join(root, "src", "late.js"), "export const x = 1\n")
++  const loaded = await loadAsV1(gateMod, { client: { app: { log: async () => {} } }, directory: root }, "vibeweaver-gate")
++  let blocked = null
++  try {
++    await loaded.hooks[0]["tool.execute.after"]({ tool: "write", sessionID: "s1", callID: "st1", args: { path: path.join(root, "src", "a.js") } }, { output: "ok" })
++  } catch (e) {
++    blocked = e
++  }
++  rec("D10b-gate-v1: seal present + code changed after seal → GATE-BLOCKED with STALE", !!blocked && /STALE/.test(String((blocked && blocked.message) || "")), blocked ? "blocked (STALE)" : "UNEXPECTEDLY clean")
++}
 +
++{
++  // G2 doc↔impl consistency: the trust-model sentence and the implementation
++  // must agree — either both exempt tests/ writes or neither does (no gray
++  // zone; the W12 drift was exactly this gray zone).
++  const gateSrc = readFileSync(GATE_MODULE, "utf8")
++  const cgSrc = readFileSync(path.join(REPO_ROOT, "COMPLETION_GATE.md"), "utf8")
++  const docSaysNeverGated = /tests\/`? writes are never gated/.test(cgSrc)
++  const implExemptsTests = /isEvidencePath/.test(gateSrc) && /seg === "tests"/.test(gateSrc)
++  rec("D11-gate-v1: doc↔impl agree that tests/ writes are never gated (no gray zone)", docSaysNeverGated && implExemptsTests, `doc=${docSaysNeverGated} impl=${implExemptsTests}`)
++}
 +
-+if __name__ == "__main__":
-+    sys.exit(main())
+ console.log(`\n=== COMPAT HARNESS: ${count - failures}/${count} passed, ${failures} failed ===`)
+-const allowKnown = process.argv.includes("--allow-known")
+-const known = ["E3-audit-v1:", "G9-loopguard-v1:"]
+-const onlyKnown = failedNames.every((n) => known.some((k) => n.startsWith(k)))
+-process.exit(failures ? (allowKnown && onlyKnown ? 0 : 1) : 0)
+\ No newline at end of file
++// W18 D-W18-2: the known-failure quarantine (--allow-known / E3/G9) is
++// REMOVED — both regressions are fixed in this wave, and a permanently
++// quarantined failure is exactly the blind spot the quarantine created.
++process.exit(failures ? 1 : 0)
+\ No newline at end of file
 diff --git a/tests/test_assert_groups.py b/tests/test_assert_groups.py
-index e33c922..7fc190c 100644
+index 7fc190c..990364f 100644
 --- a/tests/test_assert_groups.py
 +++ b/tests/test_assert_groups.py
-@@ -634,18 +634,110 @@ def main():
+@@ -721,20 +721,80 @@ def main():
  
-     # S36 — an uncommitted pattern edit is not repo protection.
+     # S44 — W9 review #4: a path-typed key with a `/` value is clean.
      fx = Fx()
-     (fx.d / ".gitignore").write_text(".venv/\n")  # drops node_modules/, uncommitted
-     fx.write("package.json", "{}\n")
+     fx.write("app/config.py", "DB_PASSWORD_FILE=/run/secrets/db_password\n")
+     fx.commit("path-typed key")
      r = fx.assert_run()
-     ok36 = r.returncode == 1 and "repo-hygiene" in r.stdout and "node_modules" in r.stdout
-     rec("S36 repo-hygiene: uncommitted .gitignore pattern FAILS",
-         ok36, (r.stdout.strip().splitlines() or ["no output"])[0][:120])
+     ok44 = r.returncode == 0
+     rec("S44 group 14: path-typed key (/run/secrets) passes", ok44,
+         (r.stdout + r.stderr).strip().splitlines()[-1][:140] if (r.stdout + r.stderr).strip() else "no output")
  
-+    # S37 — W9 P0-2: benign generic-credential shapes on added lines pass:
-+    # approval metadata, character-set constants, PWD path values, and safe
-+    # reference expressions (same semantics as scripts/scan_secrets.py).
++    # ---- W18 G1 three-state seal diagnostics (2026-10-21) ----
++    # S45 — no-seal is a BOOTSTRAP state (WARN), not a violation (OWASP
++    # CVE-lite first-run baseline: no baseline != violation). Plan G1
++    # acceptance: 伪造无 seal 的项目根 → 输出 `evidence seal: none yet` 且不 BLOCK.
 +    fx = Fx()
-+    fx.write("app/env.py",
-+             "PWD: /var/folders/8z/h73xmj297g1995r1d9q6dc2r0000gn/T/envprobe-rfb827ir\n"
-+             'TOKEN_ALPHABET = "ABCDEFGHJKLNQRSTUVWXYZ234679"\n'
-+             'password = os.environ.get("PASSWORD")\n'
-+             'token = process.env.API_TOKEN\n'
-+             "- secret-approved: app/config.py — user explicitly requested this local credential (task scope)\n")
-+    fx.commit("benign env shapes")
 +    r = fx.assert_run()
-+    ok37 = r.returncode == 0
-+    rec("S37 group 14: PWD path / ALPHABET / safe refs / approval metadata pass",
-+        ok37, (r.stdout + r.stderr).strip().splitlines()[-1][:140] if (r.stdout + r.stderr).strip() else "no output")
-+
-+    # S38 — W9 P0-2: a quoted real-looking password literal still fails.
++    out45 = r.stdout + r.stderr
++    ok45 = r.returncode == 0 and "evidence seal: none yet" in out45
++    rec("S45 G1 no-seal root → WARN `evidence seal: none yet`, exit 0", ok45,
++        f"rc={r.returncode} warn={('evidence seal: none yet' in out45)}")
++
++    # S46 — bootstrap window (早期波次豁免): the seal obligation only goes
++    # live after the first GREEN run — before any `- iter N PASS` in the
++    # current task block, a stale seal is WARN, never FAIL.
 +    fx = Fx()
-+    secret = "q7Lm" + "2Pz9" + "Rt4V"
-+    fx.write("app/config.py", 'password = "' + secret + '"\n')
-+    fx.commit("real-looking password")
++    (fx.d / "app").mkdir()
++    (fx.d / "app" / "a.py").write_text("x = 1\n")
++    fx.commit("code")
++    run([sys.executable, str(SEAL)], fx.d)
++    (fx.d / "app" / "a.py").write_text("x = 2\n")  # code changes after the seal
++    (fx.d / "tests" / "verification_log.md").write_text(
++        "## Task: w18-bootstrap\n- Baseline verified GREEN\n"
++        "- iter 1 FAIL: criterion #1 | diagnosis: the validator ran before state hydration | changed: app/a.py\n"
++        "- working-note: created (fixture)\n")
 +    r = fx.assert_run()
-+    ok38 = r.returncode == 1 and "secret scan" in r.stdout
-+    rec("S38 group 14: quoted real-looking password literal fails",
-+        ok38, (r.stdout.strip().splitlines() or ["no output"])[0][:120])
-+
-+    # S39 — W9 P0-2: a dotted prefixed key (SENDGRID_API_KEY=SG.…) is NOT a
-+    # reference expression; the stricter reference predicate must keep it.
++    out46 = r.stdout + r.stderr
++    stale_fail46 = "  - sealed evidence is STALE" in out46
++    stale_warn46 = "WARN sealed evidence is STALE" in out46
++    ok46 = (not stale_fail46) and stale_warn46
++    rec("S46 G1 bootstrap (no green PASS yet): stale seal is WARN, not FAIL", ok46,
++        f"rc={r.returncode} fail={stale_fail46} warn={stale_warn46}")
++
++    # S47 — teeth stay: with green evidence in the block (seal live), a stale
++    # seal FAILS and the message carries the STALE wording (plan acceptance:
++    # touch code → seal → change code → BLOCK, 文案含 STALE).
 +    fx = Fx()
-+    (fx.d / ".env").write_text("SENDGRID_API_KEY=SG." + "abcdefghijklmnopqrstuvwx" + "\n")
++    (fx.d / "app").mkdir()
++    (fx.d / "app" / "a.py").write_text("x = 1\n")
++    fx.commit("code")
++    run([sys.executable, str(SEAL)], fx.d)
++    (fx.d / "app" / "a.py").write_text("x = 2\n")
 +    r = fx.assert_run()
-+    ok39 = r.returncode == 1 and "secret scan" in r.stdout
-+    rec("S39 group 14: dotted prefixed key (SG.…) still fails",
-+        ok39, (r.stdout.strip().splitlines() or ["no output"])[0][:120])
-+
-+    # S40 — W9 review #1: `pwd` remains a generic key (path values are exempt
-+    # via PATH_KEY + PATH_VALUE, not by dropping the keyword).
++    out47 = r.stdout + r.stderr
++    ok47 = r.returncode == 1 and "  - sealed evidence is STALE" in out47
++    rec("S47 G1 seal-live stale seal → FAIL, message contains STALE", ok47,
++        f"rc={r.returncode} msg={('sealed evidence is STALE' in out47)}")
++
++    # S48 — no-seal + cited media at completion still FAILS (missing !=
++    # success at the sealing moment): the bootstrap exemption must not gut
++    # the media-seal rule.
 +    fx = Fx()
-+    fx.write("app/config.py", 'db_pwd = "' + "q7Lm2Pz9Rt4V" + '"\n')
-+    fx.commit("db_pwd secret")
-+    r = fx.assert_run()
-+    ok40 = r.returncode == 1 and "secret scan" in r.stdout
-+    rec("S40 group 14: db_pwd still detected", ok40,
-+        (r.stdout.strip().splitlines() or ["no output"])[0][:120])
-+
-+    # S41 — approval metadata skips only the generic rule; named shapes on the
-+    # same line still fire (W9 review #4).
-+    fx = Fx()
-+    fx.write("app/notes.txt",
-+             "- secret-approved: app/config.py — " + "AKIA" + "0" * 16 + "\n")
-+    fx.commit("approval line with named secret")
-+    r = fx.assert_run()
-+    ok41 = r.returncode == 1 and "secret scan" in r.stdout
-+    rec("S41 group 14: named secret on approval line still fails", ok41,
-+        (r.stdout.strip().splitlines() or ["no output"])[0][:120])
-+
-+    # S42 — path-value exemption is scoped to path-typed keys; an api_key with
-+    # a `/`-prefixed value is still a candidate (W9 review #4).
-+    fx = Fx()
-+    fx.write("app/config.py", "api_key = /secret/db/" + "password\n")
-+    fx.commit("path-shaped api key")
-+    r = fx.assert_run()
-+    ok42 = r.returncode == 1 and "secret scan" in r.stdout
-+    rec("S42 group 14: api_key path-like value still fails", ok42,
-+        (r.stdout.strip().splitlines() or ["no output"])[0][:120])
-+
-+    # S43 — W9 review #4: a length/len key with a non-numeric value and a
-+    # dotted literal with a non-identifier segment are still credentials.
-+    fx = Fx()
-+    fx.write("app/config.py",
-+             'TOKEN_LEN = "' + "q7Lm2Pz9Rt4V" + '"\n'
-+             "password = config." + "9f2a8b7c6d5e4f3a2b1c\n")
-+    fx.commit("len + dotted literal")
-+    r = fx.assert_run()
-+    ok43 = r.returncode == 1 and "secret scan" in r.stdout
-+    rec("S43 group 14: non-numeric len + dotted literal fail", ok43,
-+        (r.stdout.strip().splitlines() or ["no output"])[0][:120])
-+
-+    # S44 — W9 review #4: a path-typed key with a `/` value is clean.
-+    fx = Fx()
-+    fx.write("app/config.py", "DB_PASSWORD_FILE=/run/secrets/db_password\n")
-+    fx.commit("path-typed key")
-+    r = fx.assert_run()
-+    ok44 = r.returncode == 0
-+    rec("S44 group 14: path-typed key (/run/secrets) passes", ok44,
-+        (r.stdout + r.stderr).strip().splitlines()[-1][:140] if (r.stdout + r.stderr).strip() else "no output")
++    (fx.d / "tests" / "shot.png").write_bytes(png)
++    (fx.d / "tests" / "verification_log.md").write_text(
++        "## Task: noseal-media\n- iter 1 PASS: shot (evidence: tests/shot.png -> 1/1)\n- Baseline verified GREEN\n")
++    r = run([sys.executable, "tests/assert_artifacts.py", "--existing", "--final"], fx.d)
++    out48 = r.stdout + r.stderr
++    ok48 = r.returncode == 1 and "not sealed" in out48
++    rec("S48 G1 no-seal + cited media at --final → FAIL (media rule keeps teeth)", ok48,
++        f"rc={r.returncode} msg={('not sealed' in out48)}")
 +
      fails = [n for n, ok, _ in RESULTS if not ok]
      print(f"\n=== {len(RESULTS) - len(fails)}/{len(RESULTS)} pass" +
            (f" — FAILED: {', '.join(fails)}" if fails else " ==="))
      return 1 if fails else 0
  
  
-+def test_assert_group_vectors():
-+    """pytest entry point (the file is also a direct-run harness)."""
-+    assert main() == 0
-+
-+
- if __name__ == "__main__":
-     sys.exit(main())
-diff --git a/tests/test_scan_secrets.py b/tests/test_scan_secrets.py
-index fb61bf6..3dd4907 100644
---- a/tests/test_scan_secrets.py
-+++ b/tests/test_scan_secrets.py
-@@ -50,29 +50,64 @@ TP = [
-     ("private-key-block", "-----BEGIN " + "RSA PRIVATE KEY"),
-     ("jwt", "t=" + "eyJhbGciOiJIUzI1NiJ9" + "." + "eyJzdWIiOiIxIn0" + "." + "SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"),
-     ("generic-credential", "api_key=" + "a1b2c3d4e5f6g7h8i9j0"),
-     ("db-password", "DB_PASSWORD=" + "supersecretvalue123456"),
-     ("postgres-password", "POSTGRES_PASSWORD=" + "supersecretvalue123456"),
-     ("openai-api-key-env", "OPENAI_API_KEY=" + "abcdefghijklmnopqrstuvwx"),
-     ("aws-secret-access-key", "AWS_SECRET_ACCESS_KEY=" + "abcdefghijklmnopqrstuvwx"),
-     ("stripe-secret-key", "STRIPE_SECRET_KEY=" + "sk_live_" + "abcdefghijklmnopqrstuvwx"),
-     ("sendgrid-api-key", "SENDGRID_API_KEY=" + "SG." + "abcdefghijklmnopqrstuvwx"),
-     ("twilio-auth-token", "TWILIO_AUTH_TOKEN=" + "abcdefghijklmnopqrstuvwx"),
-+    # W9 review #1: the `pwd` abbreviation is a real password key; removing it
-+    # from the generic list would hide `db_pwd` (path values are handled by
-+    # PATH_KEY + PATH_VALUE instead).
-+    ("db-pwd", "db_pwd=" + "q7Lm2Pz9Rt4V"),
-+    # W9 review #4: a length/len key is benign only for a numeric value.
-+    ("token-len nonnumeric", 'TOKEN_LEN = "' + "q7Lm2Pz9Rt4V" + '"'),
-+    # W9 review #4: a dotted literal with a non-identifier segment is not a
-+    # reference expression.
-+    ("config dotted literal", 'password = config.' + "9f2a8b7c6d5e4f3a2b1c"),
-+    # W9 review #4: path-value exemption is scoped to path-typed keys.
-+    ("api-key path-like value", 'api_key = /secret/db/' + 'password'),
-+    # W9 review #4: approval metadata skips only the generic rule; a named
-+    # key shape on the same line is still caught.
-+    ("approval line named secret", "- secret-approved: x — " + "AKIA" + "0" * 16),
- ]
- 
- # ---- FP vectors: near-misses must stay clean (the rules may not cry wolf) ----
- FP = [
-     ("disk-usage (sk- lookbehind)", "see disk-usage-report-2026-summary-line for the numbers"),
-     ("task- word (sk- lookbehind)", "the task-handoff-2026-10-15 checklist is in docs"),
-     ("sk- short tail", "sk- prefixes alone are not keys"),
-     ("placeholder api_key", "api_key=" + "example_placeholder_value_123"),
-     ("redacted sample key", "token=redacted-sample-000000000000"),
-+    # W9 P0-1: approval metadata is not a credential (the plan's own log line
-+    # shape: `- secret-approved: <path> — <reason>`).
-+    ("approval metadata", "- secret-approved: app/config.py — user explicitly requested this local credential (task scope)"),
-+    # W9 P0-1: a character-set constant is not a credential. The key name ends
-+    # in ALPHABET; the value is a quote-delimited glyph set.
-+    ("token alphabet constant", 'TOKEN_ALPHABET = "ABCDEFGHJKLNQRSTUVWXYZ234679"'),
-+    ("api charset constant", 'API_KEY_CHARSET = "ABCDEFGHJKLNQRSTUVWXYZ234679"'),
-+    # W9 P0-1: PWD/path-shaped values are environment paths, not secrets.
-+    ("PWD temp path", "PWD: /var/folders/8z/h73xmj297g1995r1d9q6dc2r0000gn/T/envprobe-rfb827ir"),
-+    ("PWD home path", "PWD=/Users/logan/Documents/DEV/SKILLS/vibeweaver"),
-+    ("PWD windows path", 'PWD="C:/Users/logan/work/project"'),
-+    # W9 review #4: path-typed key with a `/` value is a path, not a secret.
-+    ("password-file path", "DB_PASSWORD_FILE=/run/secrets/db_password"),
-+    # W9 P0-1: unquoted dotted/call values are references (same rule as
-+    # assert_artifacts.GENERIC_KV), never literal credentials.
-+    ("safe env reference (password)", 'password = os.environ.get("PASSWORD")'),
-+    ("safe process env reference (token)", "token = process.env.API_TOKEN"),
-+    # W9 P0-1: the plan's placeholder-marked fixture shapes stay clean.
-+    ("dummy fixture password", 'password = "dummy-value-1234567890"'),
-+    ("placeholder fixture token", 'token = "placeholder-token-1234567890"'),
-+    ("fake fixture secret", 'secret = "fake-secret-1234567890"'),
- ]
+ def test_assert_group_vectors():
+     """pytest entry point (the file is also a direct-run harness)."""
+     assert main() == 0
  
+diff --git a/tests/verification_log.md b/tests/verification_log.md
+index 984d8dd..0661937 100644
+--- a/tests/verification_log.md
++++ b/tests/verification_log.md
+@@ -165,10 +165,24 @@
  
- def main():
-     # 1) TP — every named rule fires on its vector
-     for label, line in TP:
-         hits = scan_secrets.scan_text("vec.txt", line)
-         rec(f"C3c TP {label} is caught", bool(hits), f"hits={[h[2] for h in hits] or 'NONE'}")
+ ## W18 — vibeweaver 加固计划文档（2026-10-21）
  
-     # 2) FP — no false positives on near-miss prose
-@@ -171,20 +206,45 @@ def main():
-     rec("C3c `--all` scans a tracked dist/ file (ancestor names are not scope)",
-         r5.returncode == 1 and "dist/bundle.js" in r5.stdout,
-         r5.stdout.strip()[:160].replace("\n", " | "))
+ - class: CODE — 本任务交付物为 prose md（docs/PLAN + tests/ + memory/，零代码）；但 wave 取样锚点 99ec5d9 属上一波次，measured wave 含前几波 plugin 代码（vibeweaver-audit.js 等 5 个 .js/.mjs）——按 C1 asymmetry 就高升类为 CODE（绝不降级），基线锚点错位已记为计划条目 G6
+ - Baseline has 2 pre-existing failures (plugin_compat: E3-audit-v1 stale-latch auto-release · G9-loopguard-v1 no-newline x4) — named disposition: 本波零代码改动（diff 全为 prose md），二者位于前几波 plugin 代码、provably out of scope，按 AUTO I4 路径以 ADR 置换处置：quarantined by scope（见 tests/decisions.md），报告用户并移交 W18 实施波次；覆盖测试 audit_selftest 568 checks / 0 failures GREEN on delivered tree
+ - iter 1 PASS: criterion #1 #2 #3 | docs/PLAN_w18_gate_hardening_20261021.md 落盘：11 项（G1-G5/R1-R3/D1/T1-T2）四段齐全（实测证据/SOTA 依据/修改规格/验收命令），SOTA 4 组可查（joeira-ratchet 三态 + OWASP CVE-lite + openchrome 单向棘轮 · Google pyguide/TS + Android lint 抑制政策 · SLSA v1.2/in-toto · git 官方 filter-repo 推荐 + filter-branch 破坏性 checklist）；含不改清单 + 开工清单 | 覆盖 3/3 criteria
+ - docs-drift: none（新增计划文档；无既有文档因本次改动过期）
+ - test-change: tests/plugin_compat_test.mjs — 前几波 plugin-compat 代码，本 docs 波未改动；基线 re-seal 授权以绑定当前测试代码（C3b）
+ - assert-run: assert_artifacts.py: all 29 checks pass
+ - final-run: --existing --final — pass=29/fail=0
++
++## W18-impl batch1 — G1 门禁三态 · G2 tests/ 豁免 · R1 Class-E runbook · D-W18-2 必修回归（2026-10-21）
++
++- class: CODE — basis: 计划文件集含 vibeweaver-gate.js / scripts/assert_artifacts.py / vibeweaver-audit.js 逻辑变更（分支/状态判定），按 §V11.2 首match CODE
++- wave-base: de7da4d
++- Mode: AUTO | Lane: L (≥3 文件 · 行为语义变更 · 计划 §开工清单 ⑤ 强制 A4.9) | Verifier: direct read (non-web)
++- Baseline has 2 pre-existing failures (plugin_compat: E3-audit-v1 · G9-loopguard-v1) → disposition: D-W18-2 列为本波必修回归项（ADR D-W18-2 revisit-if 已触发），其余全绿：audit_selftest fixture checks 568/0 (1 skipped) + mutation sweep 44/0（tests/w18/baseline-build.log）
++- live-incident: 本波第一笔 `tests/acceptance.md`/`tests/working_note.md` 写入即被 `GATE-BLOCKED ... sealed evidence is STALE (C3 freshness) ... (missing != success)`（write 实际已落地）——G2 漂移（COMPLETION_GATE §A4.4.2 称 tests/ writes are never gated）+ G1 三态缺失的现场复现，与 W12 30+ 误报同类；记为 G1/G2 的 RED 场景证据
++- oracle: project-tests（compat harness + audit_selftest + mutation_sweep + test_assert_groups，全部项目自有验收测试）
++- test-change: tests/plugin_compat_test.mjs — G9 用例原样保留（RED→GREEN 回归锚）；E3 断言按 D3 规格重定（§V2 rule 2/3 + ADR D-W18-3，从严：外会话写必须被拦且 latch 存活，新增 E3b 存活断言）；删除 `--allow-known`/`known` 失败豁免（D-W18-2 必修回归）；新增 D9-D11（args.path 真实宿主形态 tests/ 豁免 · no-seal 三态不阻断 · seal 后改码 STALE 阻断 · 文档↔实现一致性）
++- test-change: tests/test_assert_groups.py — 新增 S45-S48（G1 三态 no-seal WARN · bootstrap 降级 · seal-live STALE FAIL · --final 媒体封印牙齿），既有 S1-S44 断言零改动
++- iter 1 FAIL (RED): criterion #1 #2 #4 | diagnosis: 旧组 15b 无三态（无 seal 与过期混同、文案自相矛盾），gate 只认 args.filePath 使 tests/ 豁免永不生效，G9 尾随空白 rtrim 让 end-anchored 周期窗错相 1 位致 x4 MISS | changed: tests/plugin_compat_test.mjs, tests/test_assert_groups.py | RED 证据: tests/w18/red-revert-assert.log（de7da4d 版 assert 上 S45/S46 FAIL）+ tests/w18/baseline-build.log（G9 x4=0 · E3 blocked · 首笔 tests/ 写入即 STALE banner）
++- iter 2 PASS: criteria #1 #2 #3 #4 #5 | evidence: tests/w18/iter1-assert-groups.log 52/52（含 S45-S48）· tests/w18/iter1-build.log（audit_selftest 568/0 (1 skipped) · mutation sweep 44/0 · compat 78/78 含 G9 x4=1 与 E3 D3 断言）· tests/w18/r1-runbook-drill.log（6 步演练：dirty-tree guard REJECTED→强制捕获→3 MB blob 归零→commit-map 3 对 remap→log 可追）| 覆盖 5/5 criteria
++- Decisions: 3 auto-decisions → tests/decisions.md（D-W18-3 spec-test-conflict E3 断言重定 · D-W18-4 bootstrap 豁免覆盖 stale · D-W18-5 测试落点/start.sh 并线）
+diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
+index 827d5b1..9c7d7c8 100644
+--- a/vibeweaver-audit.js
++++ b/vibeweaver-audit.js
+@@ -12,25 +12,28 @@ import { fileURLToPath, pathToFileURL } from "node:url"
+ //   it uses ctx.event.subscribe() (session.text.delta /
+ //   session.message.content.updated / session.skill.activated events) plus
+ //   ctx.tool.hook() for tool observations. No model cooperation needed.
+ // Tier 1 (mechanical, OK/BAD/UNCERTAIN): artifact checks, narration
+ //   markers, and claim<->artifact cross-checks of the [Verification Gate]
+ //   line (pure logic in scripts/vibeweaver-audit-core.js). A BAD final audit
+ //   latches RED at the project root and blocks the latching session's next
+ //   non-test write until it self-corrects (fix evidence + corrected gate
+ //   line, re-checked at every session idle).
+ //   The latch is SESSION-SCOPED: a truncated/aborted session must not be
+-//   able to hold the next task hostage, so the latch auto-releases on the
+-//   first write/idle of a DIFFERENT session, or after redTtlHours (default
+-//   24, audit.json), or immediately for legacy boolean state. Every release
+-//   is recorded in state (bounded) + app log + a "## Stale RED releases"
+-//   section of tests/gate_audit.md — never silently dropped.
++//   able to hold the next task hostage, so the latch releases on the owning
++//   session's own new task (tests/acceptance.md rewritten after the latch),
++//   after redTtlHours (default 24, audit.json), or for legacy boolean state
++//   (D3, 2026-10-15: a FOREIGN session's write releases NOTHING — a subagent
++//   write used to clear the latch and bypass the whole gate; foreign writes
++//   are blocked too). Every release is recorded in state (bounded) + app log
++//   + a "## Stale RED releases" section of tests/gate_audit.md — never
++//   silently dropped.
+ //   Any test/tests directory in the project (tests/, dev/tests/, src/test/…)
+ //   stays writable while RED so the evidence-fix path never deadlocks.
+ // Tier 2 (escalation): UNCERTAIN / sampling / high-risk -> escalate=true in
+ //   tests/gate_audit.md; skill protocol then requires a fresh-brain review.
+ //
+ // OPENCODE DUAL-COMPAT CONTRACT (v1 + v2):
+ // This module default-exports ONE object { id, server, setup }.
+ //   - opencode v1 (>= 1.18.29): the loader's readV1Plugin detects the
+ //     default object and calls server(input, options) -> the v1 hooks map
+ //     ("tool.execute.before" / "event"). Older v1 releases fall back to
+@@ -311,22 +314,37 @@ function lettersToIndex(s) {
+ // Tail-noise tolerance: streams and part joins leave trailing whitespace
+ // ("\n" message ender, double space) that makes the end-anchored seed its
+ // own only occurrence — the reported "Stop it." wall ended exactly so and
+ // was invisible. Normalize trailing whitespace before seed discovery AND
+ // the 4-copy verification (same normalized tail), so a runaway ending in
+ // noise is judged on its periodic ground.
+ // Same bar as the line path: a single repeated unit needs ≥4 copies and
+ // real letter/digit content — repeated JSX/HTML elements ×3 are legitimate
+ // codegen and stay clean.
+ function charPeriodRepeat(tailIn) {
++  // Tail-noise tolerance AND phase alignment are BOTH needed: rstrip-ing the
++  // tail recovers the periodic ground under stream noise (the "Stop it."-
++  // wall case), but when the repeated unit itself ENDS in whitespace
++  // ("…running. " ×N) that same rstrip shifts every END-ANCHORED verification
++  // window off the true period phase — the 4-copy bar then compares windows
++  // of unequal length and can never be met (W18 G9: x4 of a 63-char sentence
++  // MISSED while x3 correctly stayed clean). So probe the normalized tail
++  // first (existing behavior, bit-for-bit unchanged) and then the RAW tail
++  // (exact end-aligned periods). Union semantics: the raw probe can only turn
++  // a MISS into a FIRE on an exact >=4-copy suffix period of a >=32-char
++  // letter/digit unit — the documented bar, unchanged.
++  const norm = tailIn.replace(/[\s\u200B-\u200D]+$/, "")
++  return charPeriodProbe(norm) || (norm.length === tailIn.length ? null : charPeriodProbe(tailIn))
++}
++
++function charPeriodProbe(tail) {
+   const minP = LOOP_CHAR_MIN_PERIOD
+-  const tail = tailIn.replace(/[\s\u200B-\u200D]+$/, "")
+   if (tail.length < minP * 4) return null
+   const seed = tail.slice(-LOOP_CHAR_SEED)
+   // Punctuation-only walls ("!"×4000, "!!! "×800) are real degeneration
+   // (claude-code char-spam class) but the letter/digit bar exists to spare
+   // separators and ASCII art — length-weighted exemption keyed on the WALL's
+   // own trailing punct run (not the tail window: a big report ending in a
+   // short rule/banner must stay clean — review I4).
+   const punctWall = ((tail.match(/[^\p{L}\p{N}]+$/u) || [""])[0].length || 0) >= LOOP_PUNCT_WALL_MIN
+   if (!/[\p{L}\p{N}]/u.test(seed) && !punctWall) return null
+   const maxP = Math.min(1024, Math.floor(tail.length / 4))
+diff --git a/vibeweaver-gate.js b/vibeweaver-gate.js
+index 871db4b..22e6d5b 100644
+--- a/vibeweaver-gate.js
++++ b/vibeweaver-gate.js
+@@ -346,21 +346,25 @@ function parseAssertJson(stdout) {
+ }
  
-     # 3f) a bad diff revision is a scan error, not a clean repo.
-     r6 = run([sys.executable, str(SCAN), "--diff", "nosuchrev..HEAD"], d5)
-     rec("C3c bad diff revision exits 1 (never prints clean)",
-         r6.returncode == 1 and "git diff failed" in (r6.stderr + r6.stdout),
-         (r6.stderr or r6.stdout).strip()[:160].replace("\n", " | "))
+ async function runAssert(root) {
+   const script = path.join(root, "tests", "assert_artifacts.py")
+   const attempts = []
+   let jsonSupported = true
+   for (const flags of FLAG_COMBOS) {
+     const argv = jsonSupported ? ["--json", ...flags] : flags
+     const { err, stdout, stderr } = await runPython(script, argv, root)
+     const out = `${stdout}${stderr ? "\n" + stderr : ""}`.trim()
+-    const label = argv.join(" ") || "(none)"
++    // the transport flag (--json) is NOT a leniency flag: label attempts by
++    // the real flag combo so a strict pass reads "(none)" and never triggers
++    // the "passed only under …" note (W18 noise audit — the note fired on
++    // every new root's first clean run).
++    const label = argv.filter((a) => a !== "--json").join(" ") || "(none)"
+     if (/unrecognized arguments/.test(out)) {
+       // A copy without --json (BL-3) falls back to prose mode ONCE — still
+       // fail-closed on its output. A copy that rejects the OTHER canonical
+       // flags is not a usable check at all (placeholder class) → BLOCK.
+       if (jsonSupported && /--json/.test(out)) {
+         jsonSupported = false
+         attempts.push({ flags: label, output: "legacy script without --json — prose mode", terminal: "legacy" })
+         continue
+       }
+       attempts.push({ flags: label, output: out, terminal: "placeholder" })
+@@ -441,20 +445,53 @@ function collectMessages(attempts) {
+       if (m.startsWith("WARN ")) push(warnings, m.slice(5))
+       else if (m.startsWith("- ")) push(blocking, m.slice(2))
+     }
+   }
+   if (!blocking.length && !warnings.length && attempts.length) {
+     push(blocking, attempts[attempts.length - 1].output.slice(0, 400))
+   }
+   return { blocking, warnings }
+ }
  
-+    # 2c) W9 P0-1: the same benign shapes stay clean in --diff mode (the
-+    # completion checklist's wave-diff check), while a real-shaped generic
-+    # credential on the same added line set still fires.
-+    d0 = pathlib.Path(tempfile.mkdtemp(prefix="vwscan-diff-"))
-+    run(["git", "init", "-q"], d0)
-+    run(["git", "config", "user.email", "scan@example.invalid"], d0)
-+    run(["git", "config", "user.name", "scan"], d0)
-+    (d0 / "base.txt").write_text("x = 1\n")
-+    run(["git", "add", "base.txt"], d0)
-+    run(["git", "commit", "-qm", "seed"], d0)
-+    (d0 / "benign.md").write_text("\n".join(line for _label, line in FP) + "\n")
-+    run(["git", "add", "benign.md"], d0)
-+    r0 = run([sys.executable, str(SCAN), "--diff", "HEAD"], d0)
-+    rec("W9 --diff clean on approval/metadata/path/reference lines",
-+        r0.returncode == 0 and "clean" in r0.stdout,
-+        (r0.stdout or r0.stderr).strip()[:160].replace("\n", " | "))
-+    (d0 / "benign.md").write_text(
-+        "\n".join(line for _label, line in FP)
-+        + '\npassword = "' + "x9Kp" + "2mQ7" + "vR4s" + '"\n')
-+    run(["git", "add", "benign.md"], d0)
-+    r0b = run([sys.executable, str(SCAN), "--diff", "HEAD"], d0)
-+    rec("W9 --diff still catches a real generic credential",
-+        r0b.returncode == 1 and "generic-credential" in r0b.stdout,
-+        (r0b.stdout or r0b.stderr).strip()[:160].replace("\n", " | "))
++// WARN-level findings the assert reported on a PASSING run (G1 three-state:
++// `evidence seal: none yet`, partial seal, bootstrap advisories). Advisory —
++// surfaced as non-blocking notes so the state is visible without blocking
++// the write (W12: the missing seal was rendered as a self-contradictory
++// STALE BLOCK; SLSA-style verification is explicitly polymorphic and never
++// calls "missing" a "mismatch").
++function assertWarnings(outputs) {
++  const out = []
++  const seen = new Set()
++  const push = (msg) => {
++    if (!msg || seen.has(msg)) return
++    seen.add(msg)
++    out.push(msg)
++  }
++  for (const o of outputs) {
++    const json = parseAssertJson(String(o || ""))
++    const items = json && Array.isArray(json.fails) ? json.fails : []
++    let found = false
++    for (const f of items) {
++      if (f && typeof f === "object" && f.severity === "warn") {
++        push(String(f.detail ?? f.code ?? f))
++        found = true
++      }
++    }
++    if (found) continue
++    for (const line of String(o || "").split("\n")) {
++      const m = line.trim()
++      if (m.startsWith("WARN ")) push(m.slice(5))
++    }
++  }
++  return out
++}
 +
-     # 4) group-14 rule alignment: the assert copy catches the same new shapes
-     #    (the two rule tables are distinct files — this pins behavioral parity)
-     fx = pathlib.Path(tempfile.mkdtemp(prefix="vwfx14-"))
-     (fx / "tests").mkdir()
-     shutil.copy(CANON, fx / "tests" / "assert_artifacts.py")
-     (fx / "tests" / "acceptance.md").write_text("> cap=5  stall=3×\n1. ok\n")
-     (fx / "tests" / "verification_log.md").write_text(
-         "# vl\n- iter 1 PASS: smoke (evidence: scaffold, all 1/1 checks)\n- Baseline verified GREEN\n")
-     run(["git", "init", "-q"], fx)
-     run(["git", "config", "user.email", "s@example.invalid"], fx)
-@@ -202,12 +262,17 @@ def main():
-     ok14 = any("secret scan" in c for c in codes)
-     rec("C3c assert group 14 catches sk-ant-api03 (rule-table parity)", ok14,
-         " | ".join(c[:60] for c in codes[:3]) or f"rc={r.returncode}")
+ function inlineCheck(root) {
+   const failures = []
+   const testsDir = path.join(root, "tests")
+   const log = safeRead(path.join(testsDir, "verification_log.md"))
+   const acc = safeRead(path.join(testsDir, "acceptance.md"))
+   if (!/- iter \d+ (PASS|FAIL):/.test(log)) {
+     failures.push("tests/verification_log.md has no `- iter N PASS/FAIL:` entries (COV-1)")
+   }
+   if (!/^>\s*cap=5\s+stall=3/m.test(acc)) {
+     failures.push("tests/acceptance.md missing first line `> cap=5  stall=3x` (COV-7)")
+@@ -472,35 +509,41 @@ async function checkGate(root) {
+     const key = depFingerprint(root)
+     const lossy = LOSSY_DIGEST.has(root) || LOSSY_FINGERPRINT.has(root)
+     if (!lossy && RESULT_CACHE.has(key)) return RESULT_CACHE.get(key) // may be null = cached PASS
+     const r = await runAssert(root)
+     let result
+     if (r.ok) {
+       if (!lossy) {
+         if (RESULT_CACHE.size >= RESULT_CACHE_MAX) RESULT_CACHE.clear()
+         RESULT_CACHE.set(key, null) // cache the CLEAN verdict (the note is out-of-band)
+       }
++      const notes = []
++      for (const w of assertWarnings([r.output, ...(r.attempts || []).map((a) => a.output)])) {
++        // once per (root, message) — a repeated advisory is alarm flood and
++        // trains warning-blindness (same latch rule as the stall note)
++        const k = root + "|" + w
++        if (LENIENT_NOTED.has(k)) continue
++        LENIENT_NOTED.add(k)
++        notes.push(w)
++      }
+       const flags = r.flags || ""
+       if (flags && flags !== "(none)") {
+         const noteKey = root + "|" + flags
+         if (!LENIENT_NOTED.has(noteKey)) {
+           LENIENT_NOTED.add(noteKey)
+-          if (LENIENT_NOTED.size > 64) LENIENT_NOTED.clear()
+-          return {
+-            blocking: [],
+-            warnings: [
+-              `assert_artifacts.py passed only under ${flags} — the strict run reported: ${((r.attempts && r.attempts[0] && String(r.attempts[0].output).split("\n")[0]) || "failures").slice(0, 120)} (expected for Modify-Existing/backend tasks; suspicious for new projects)`,
+-            ],
+-          }
++          notes.push(
++            `assert_artifacts.py passed only under ${flags} — the strict run reported: ${((r.attempts && r.attempts[0] && String(r.attempts[0].output).split("\n")[0]) || "failures").slice(0, 120)} (expected for Modify-Existing/backend tasks; suspicious for new projects)`,
++          )
+         }
+       }
+-      return null
++      if (LENIENT_NOTED.size > 64) LENIENT_NOTED.clear()
++      return notes.length ? { blocking: [], warnings: notes } : null
+     }
+     {
+       const { blocking, warnings } = collectMessages(r.attempts)
+       result = { blocking, warnings, attempts: r.attempts.map((a) => `[${a.flags}]`) }
+     }
+     if (!lossy) {
+       if (RESULT_CACHE.size >= RESULT_CACHE_MAX) RESULT_CACHE.clear()
+       RESULT_CACHE.set(key, result)
+     }
+     return result
+@@ -572,20 +615,36 @@ function blockMessage(root, result) {
+   }
+   if (result.inline) {
+     lines.push("tests/assert_artifacts.py is missing — either copy it from the vibeweaver skill's scripts/assert_artifacts.py, or satisfy the inline evidence floor: >=1 `- iter N PASS/FAIL:` entry in tests/verification_log.md, tests/acceptance.md first line `> cap=5  stall=3x`, and every cited screenshot/media file present and non-empty.")
+   } else if (result.attempts) {
+     lines.push("assert_artifacts.py flag attempts: " + result.attempts.join(" "))
+   }
+   lines.push("This gate is re-checkable, not a dead stop: fix the artifacts, then your next write/edit re-runs it automatically. If the failure is legitimately out of scope, set VIBEWEAVER_GATE=off or escalate to the user.")
+   return lines.join("\n")
+ }
  
-     fails = [n for n, ok, _ in RESULTS if not ok]
-     print(f"\n=== {len(RESULTS) - len(fails)}/{len(RESULTS)} pass" +
-           (f" — FAILED: {', '.join(fails)}" if fails else " ==="))
-     return 1 if fails else 0
++// The host's write/edit tools carry the target under `filePath` (v1 sample
++// shapes) but the canonical opencode tool args are {path, content} /
++// {path, oldString, newString}. Reading only `filePath` left every REAL write
++// unattributed, so the tests/-evidence exemption below could never engage —
++// W12 saw 30+ false GATE-BLOCKED banners on tests/ writes ("tests/ writes are
++// never gated" per COMPLETION_GATE §A4.4.2), reproduced live in W18. Accept
++// the known arg spellings; an unknown shape stays fail-closed (full gate).
++function writePathFromArgs(args) {
++  if (!args || typeof args !== "object") return null
++  for (const key of ["filePath", "path", "file_path"]) {
++    const v = args[key]
++    if (typeof v === "string" && v) return v
++  }
++  return null
++}
++
+ function isEvidencePath(root, filePath) {
+   if (typeof filePath !== "string" || !filePath) return false
+   // normalize first (kills `memory/../src/app.js` traversal AND symlinked
+   // tests/ dirs pointing outside — realpath of the nearest existing ancestor
+   // + lexical basename; D3/BL-7), then anchor the exemption to the FIRST
+   // path segment under root — a nested `src/tests/` source file is NOT an
+   // evidence path.
+   const normRoot = resolveWritePath(root)
+   const normFile = resolveWritePath(filePath)
+   const rel = path.relative(normRoot, normFile)
+@@ -1079,21 +1138,21 @@ function firstTouchCue(directory, sessionID) {
+     return null
+   }
+ }
  
+ // ---------- opencode v1 adapter ----------
  
-+def test_scan_secret_vectors():
-+    """pytest entry point (the file is also a direct-run harness)."""
-+    assert main() == 0
-+
-+
- if __name__ == "__main__":
-     sys.exit(main())
-diff --git a/tests/test_sync_skill.py b/tests/test_sync_skill.py
-new file mode 100644
-index 0000000..f0cd44d
---- /dev/null
-+++ b/tests/test_sync_skill.py
-@@ -0,0 +1,116 @@
-+#!/usr/bin/env python3
-+"""TP/FP checks for tests/sync_skill.py (W9 P0-3).
-+
-+Builds a miniature dev/installed/eval tree, proves a clean verdict, then
-+tampers one copy and one task pin and proves both fail closed. `--fix`
-+restores the tree and the verdict.
-+"""
-+import hashlib
-+import importlib.util
-+import json
-+import pathlib
-+import tempfile
-+
-+REPO = pathlib.Path(__file__).resolve().parent.parent
-+SYNC = REPO / "tests" / "sync_skill.py"
-+spec = importlib.util.spec_from_file_location("sync_skill", SYNC)
-+sync_skill = importlib.util.module_from_spec(spec)
-+spec.loader.exec_module(sync_skill)
-+
-+RESULTS = []
-+
-+
-+def rec(name, ok, detail=""):
-+    RESULTS.append((name, ok, detail))
-+    print(f"{'PASS' if ok else 'FAIL'}  {name}" + (f" — {detail}" if detail else ""))
-+
-+
-+def sha(path):
-+    return hashlib.sha256(path.read_bytes()).hexdigest()
-+
-+
-+def build(root):
-+    dev = root / "dev"
-+    installed = root / "installed"
-+    evald = root / "eval"
-+    (dev / "scripts").mkdir(parents=True)
-+    (dev / "tests").mkdir(parents=True)
-+    (installed / "scripts").mkdir(parents=True)
-+    snap = evald / "configs" / "fn_latest" / "opencode" / "skills" / "vibeweaver" / "scripts"
-+    snap.mkdir(parents=True)
-+    (dev / "scripts" / "assert_artifacts.py").write_text("canon-assert\n")
-+    (dev / "scripts" / "scan_secrets.py").write_text("canon-scan\n")
-+    for target in [
-+        dev / "tests" / "assert_artifacts.py",
-+        installed / "scripts" / "assert_artifacts.py",
-+        snap / "assert_artifacts.py",
-+    ]:
-+        target.write_bytes((dev / "scripts" / "assert_artifacts.py").read_bytes())
-+    for target in [installed / "scripts" / "scan_secrets.py", snap / "scan_secrets.py"]:
-+        target.write_bytes((dev / "scripts" / "scan_secrets.py").read_bytes())
-+    for task in sync_skill.TASKS:
-+        canonical = evald / "suite" / "tasks" / task / "canonical" / "assert_artifacts.py"
-+        canonical.parent.mkdir(parents=True)
-+        canonical.write_bytes((dev / "scripts" / "assert_artifacts.py").read_bytes())
-+        (canonical.parent.parent / "task.json").write_text(json.dumps(
-+            {"compliance": {"canonical_assert_sha": sha(canonical)}}, indent=2) + "\n")
-+    return dev, installed, evald
-+
-+
-+def main():
-+    root = pathlib.Path(tempfile.mkdtemp(prefix="vwsync-"))
-+    dev, installed, evald = build(root)
-+
-+    errors, _ = sync_skill.check(dev, installed, evald)
-+    rec("SS1 clean miniature tree → no drift", not errors, "; ".join(errors)[:140])
-+
-+    snap = (evald / "configs" / "fn_latest" / "opencode" / "skills"
-+            / "vibeweaver" / "scripts" / "assert_artifacts.py")
-+    snap.write_text("tampered\n")
-+    errors, _ = sync_skill.check(dev, installed, evald)
-+    rec("SS2 tampered eval snapshot → fail closed",
-+        any("DRIFT" in e and "eval snapshot" in e for e in errors), "; ".join(errors)[:160])
-+
-+    sync_skill.apply_fix(dev, installed, evald)
-+    errors, _ = sync_skill.check(dev, installed, evald)
-+    rec("SS3 --fix restores the snapshot", not errors, "; ".join(errors)[:140])
-+
-+    task_json = evald / "suite" / "tasks" / sync_skill.TASKS[0] / "task.json"
-+    payload = json.loads(task_json.read_text())
-+    payload["compliance"]["canonical_assert_sha"] = "0" * 64
-+    task_json.write_text(json.dumps(payload, indent=2) + "\n")
-+    errors, _ = sync_skill.check(dev, installed, evald)
-+    rec("SS4 stale canonical_assert_sha → fail closed",
-+        any("canonical_assert_sha DRIFT" in e for e in errors), "; ".join(errors)[:160])
-+
-+    sync_skill.apply_fix(dev, installed, evald)
-+    errors, _ = sync_skill.check(dev, installed, evald)
-+    rec("SS5 --fix repins task.json", not errors, "; ".join(errors)[:140])
-+
-+    # SS6 — an absent eval tree is never invented by --fix (reviewer 2 #1).
-+    missing_eval = root / "eval-absent"
-+    fixed, skipped = sync_skill.apply_fix(dev, installed, missing_eval,
-+                                          allow_missing_eval=True)
-+    rec("SS6 --fix does not invent an absent eval tree",
-+        not missing_eval.exists() and any("eval tree absent" in s for s in skipped),
-+        f"exists={missing_eval.exists()} skipped={len(skipped)}")
-+
-+    # SS7 — --allow-missing-eval covers the task canonicals too (reviewer 2 #2).
-+    errors, _ = sync_skill.check(dev, installed, missing_eval, allow_missing_eval=True)
-+    rec("SS7 --allow-missing-eval covers task canonicals", not errors,
-+        "; ".join(errors)[:140])
-+
-+    fails = [n for n, ok, _ in RESULTS if not ok]
-+    print(f"\n=== {len(RESULTS) - len(fails)}/{len(RESULTS)} pass" +
-+          (f" — FAILED: {', '.join(fails)}" if fails else " ==="))
-+    return 1 if fails else 0
-+
-+
-+def test_sync_skill_vectors():
-+    """pytest entry point (the file is also a direct-run harness)."""
-+    assert main() == 0
-+
-+
-+if __name__ == "__main__":
-+    import sys
-+    sys.exit(main())
-diff --git a/tests/verification_log.md b/tests/verification_log.md
-index 0a75371..8876ab4 100644
---- a/tests/verification_log.md
-+++ b/tests/verification_log.md
-@@ -29,10 +29,33 @@
- - iter 8 FAIL: criterion #1 (answer reachable via staged config) | diagnosis: V2 `skills` still named the arm skill dir inside the eval repo, so reading `$XDG_CONFIG_HOME/opencode/opencode.json` exposed a path to `suite/tasks/*/hidden_tests`; the first A/B batch was stopped (PID 20750, exit 143) and discarded | changed: harness/tests/test_runner_v2.py (RED only)
- - audit-ruling: `task`-tool reviewer dispatch unavailable — all subagent sessions (background and foreground) were cancelled by the harness; fallback is two fresh-context `opencode run` reviewers with edit/shell permissions denied, run after the A/B to avoid contending for the single model slot.
- - iter 9 FAIL: criteria #1/#4 (peek-check coverage) | diagnosis: scanner had no `graded/` or repo-path signature and `suite/tasks/` was only caught via `hidden_tests`; a relative read of another cell's graded JSON was unflagged | changed: harness/tests/test_peek_check.py (RED only)
- - iter 10 PASS: criteria #1/#4/#5 (review C1/C2 closure) | evidence: `harness/tests` 86→89 passed after removing `_external` copying, raising on invalid/missing arm config, validating model/provider presence, adding V2 web aliases, and ignoring `.run_data` in the post-run sync; new C1/invalid-JSON/V1-skills regression tests pass
- - review: two fresh-context reviewers (qwen3.8_27b, different endpoint) returned ready-with-fixes; adjudication in `tests/w6/review_verdicts.md`. Critical C1/C2 fixed; Important 1/2 detection added (prevention same-uid/container-bound, named residual); Important 3 fixed; Important 4 closed by the A/B report; I1/I2/I4 verified by the live `fn_latest` compliance cell (8 gate events, 20/20 markers); minors fixed/deferred as recorded.
- - test-change: tests/w6/collect_results.py — new read-only result collector; no test assertions changed.
- - working-note: distilled into `memory/fix_eval_answer_leak_w6.md` + this log; deleted before the final gate (§A7.15).
- - note: the early `tool-frequency` interrupt was a broad read-only survey of the eval harness (legitimate bulk work), not a stall.
- - test-change: tests/w8/assert_w8.py — new W8 machine checker (evidence gate; no existing test assertions changed)
- - final-run: --final — pass=34/fail=0
-+
-+## W9 shared-script payload fixes (2026-10-19)
-+
-+- class: CODE — logic-bearing scanner rules (`scan_secrets.py`, `assert_artifacts.py` group 14) + behavior-asserting tests
-+- Baseline verified GREEN — after environment repair: `bash script/linux/project_build.sh` → audit selftest PASS, mutation sweep 41/0, compat 69/71. Two pre-existing order-flaky failures (E3 stale-latch, G9 loopguard) are recorded in `memory/project_working_memory_cues.md` as clean-HEAD leftovers; quarantined by scope (AUTO ADR D-W9-1). Baseline env root cause: stale `/tmp/tests` symlink poisoned `findProjectRoot`; moved to `/tmp/tests.stale-w9-20261019`.
-+- test-change: tests/test_scan_secrets.py — W9: added P0-1 false-positive vectors + a `--diff` scenario + a pytest entry point; no assertions removed or weakened
-+- test-change: tests/test_assert_groups.py — W9: added S37-S44 group-14 fixtures + a pytest entry point; no assertions removed or weakened
-+- test-change: tests/sync_skill.py — W9: new fail-closed canonical-copy/pin checker
-+- test-change: tests/test_sync_skill.py — W9: new checker TP/FP harness (7/7)
-+- iter 1 FAIL: criterion #2 (scan false positives) | diagnosis: approval metadata, `TOKEN_ALPHABET`, `PWD:` paths, and safe references all hit the generic rule; `--diff` also flagged them | changed: tests/test_scan_secrets.py (RED only) — 43/51, 8 targeted failures (`tests/w9/red-scan-secrets.log`)
-+- iter 2 FAIL: criterion #3 (TP preservation) | diagnosis: the first reference guard exempted ANY unquoted dotted value, so `SENDGRID_API_KEY=SG.…` became a false negative | changed: scripts/scan_secrets.py (rooted receiver/call predicate) — 50/51; fixed inline
-+- iter 3 PASS: criteria #1/#2/#3 | evidence: `python3 tests/test_scan_secrets.py` → 51/51; `python3 scripts/scan_secrets.py --all .` → clean (`tests/w9/green-scan-secrets.log`, `tests/w9/scan-all.log`)
-+- iter 4 FAIL: criterion #4 (group 14 parity) | diagnosis: group 14 still used the any-dot exemption and had bare `pwd`; S37/S39 failed | changed: tests/test_assert_groups.py (RED only) — 41/43 (`tests/w9/red-assert-groups.log`)
-+- iter 5 PASS: criteria #4/#5 | evidence: `python3 tests/test_assert_groups.py` → 43/43; `python3 -m pytest tests/test_scan_secrets.py tests/test_assert_groups.py -q` → 2 passed (`tests/w9/green-assert-groups.log`, `tests/w9/pytest.log`)
-+- iter 7 FAIL: criterion #2/#3 (review round 1) | diagnosis: removing bare `pwd` hid `db_pwd`/`MYSQL_PWD`-style real keys; the approval-line skip also skipped named rules; path exemption was value-blind | changed: scripts/scan_secrets.py + scripts/assert_artifacts.py + tests (RED: new TP vectors + S40-S42)
-+- iter 8 PASS: criteria #1-#6 | evidence: `test_scan_secrets.py` 57/57; `test_assert_groups.py` 48/48; pytest 3 passed; review round 2 checker fixes pinned by SS6/SS7 (`tests/w9/test-sync-skill.log` 7/7)
-+- review: two fresh-context `opencode run` reviewers (deepseek-v4-pro, edit/shell denied) returned ready-with-fixes; adjudication in `tests/w9/review_verdicts.md`; Important #1 (pwd) + checker Important #1/#2 fixed; Minors ruled/deferred (see D-W9-6..D-W9-8)
-+- iter 6 PASS: criterion #6 (canonical sync) | evidence: `tests/sync_skill.py --fix` then check → 7 assert copies + 3 scan copies + 3 pins agree; `tests/test_sync_skill.py` 5/5 (`tests/w9/sync-check.log`, `tests/w9/test-sync-skill.log`)
-+- deferral: P1 gate `-S -I` deferred with ruling D-W9-3 (optional depth-in-defense; gate compat baseline not fully green)
-+- working-note: created tests/working_note.md (Lane L live state)
-+- working-note: updated tests/working_note.md (P0-1/P0-2 GREEN, sync checker verified)
-+- docs-drift: docs/PLAN_vibeweaver_payload_fixes_20261019.md — the illustrative password literal was reworded to keep `--all .` clean without weakening detection (D-W9-5)
-+
-diff --git a/tests/w9/acceptance.md b/tests/w9/acceptance.md
-new file mode 100644
-index 0000000..67495bd
---- /dev/null
-+++ b/tests/w9/acceptance.md
-@@ -0,0 +1,13 @@
-+> cap=5  stall=3×
-+
-+# Acceptance — W9 shared-script payload fixes (2026-10-19)
-+
-+1. `python3 scripts/scan_secrets.py --all .` exits 0 with zero findings on the dev tree; `python3 scripts/scan_secrets.py --diff HEAD` is clean on the delivered tree.
-+2. False-positive semantics are fixed in `scan_secrets.py`: `- secret-approved:` metadata lines, `TOKEN_ALPHABET`-style character-set constants, `PWD:`/path-shaped values, and unquoted reference expressions (`os.environ.get`, `process.env.X`) are clean.
-+3. True-positive detection is preserved: AWS access-key id, `sk-…` (incl. `sk-ant-api03-`), PEM private-key block, JWT, and a real-looking generic password assignment (quoted high-entropy literal) are still caught.
-+4. `assert_artifacts.py` group 14 shares the same generic-credential semantics: `PWD: /var/...` passes, a quoted real-looking password literal fails, and the negative/positive fixtures are in `tests/test_assert_groups.py`.
-+5. `python3 tests/test_scan_secrets.py` and `python3 tests/test_assert_groups.py` both pass; `python3 -m pytest tests/test_scan_secrets.py tests/test_assert_groups.py -q` passes.
-+6. `python3 tests/sync_skill.py` exits 0: dev `scripts/` and `tests/` copies, the installed skill, the eval snapshot, and the three task canonicals are sha-identical; each task.json `canonical_assert_sha` matches its canonical file.
-+7. `python3 tests/assert_artifacts.py --existing --backend-only --final` reports `pass=N/fail=0`.
-+8. `python3 scripts/mm_probe.py --selftest` passes and `node scripts/audit_selftest.mjs` passes on the delivered tree.
-+9. `SKILL.md` remains under 49 KB and byte-identical to the baseline (no eval-specific content added); the P1 gate hardening (`python3 -S -I`) is either implemented with a GATE-BLOCKED-path test or explicitly recorded as deferred.
-diff --git a/tests/w9/consistency_hub.md b/tests/w9/consistency_hub.md
-new file mode 100644
-index 0000000..d797360
---- /dev/null
-+++ b/tests/w9/consistency_hub.md
-@@ -0,0 +1,18 @@
-+# Consistency Hub — W9 shared-script payload fixes
-+
-+Source of truth: `docs/PLAN_vibeweaver_payload_fixes_20261019.md` + this wave's code.
-+
-+| entity | canonical spelling/value/type | source of truth |
-+|---|---|---|
-+| Generic key list (both scanners) | `api[_-]?key｜apikey｜secret｜password｜passwd｜pwd｜token｜credential｜private[_-]?key｜access[_-]?key` (identical) | `scripts/scan_secrets.py` RULES · `scripts/assert_artifacts.py` GENERIC_KV |
-+| Benign key suffixes | `*_ALPHABET` / `*_CHARSET` / `*_CHARACTERS` are constants; `*_LENGTH` / `*_LEN` / `*_DIGITS` are benign only for numeric values | both scripts |
-+| Approval metadata | `- secret-approved:` skips the GENERIC rule only; named key shapes (AWS/sk/PEM/JWT) still scan the line | both scripts |
-+| Path-shaped value | `/`-prefixed value is exempt only for path-typed keys (`pwd|path|dir|home|cwd|root|file`); `~`/`$`/drive prefixes cannot reach the value class | both scripts |
-+| Reference expression | UNQUOTED value is exempt only as a call/index (`getenv(`, `environ[`) or a dotted chain of identifiers rooted at `os|process|config|self|settings|env|this|window|globalThis|sys|import`; a plain dotted literal is NOT exempt | both scripts |
-+| Canonical assert script | `scripts/assert_artifacts.py` is authoritative; `tests/assert_artifacts.py` is the project copy | `script/linux/project_build.sh` |
-+| Installed skill | `~/.config/opencode/skills/vibeweaver/scripts/` | plan §5 |
-+| Eval snapshot | `vibeweaver-eval/configs/fn_latest/opencode/skills/vibeweaver/scripts/` | plan §5 |
-+| Task canonicals | `vibeweaver-eval/suite/tasks/compliance_{pricing_tier,refund_flow,password_reset}/canonical/assert_artifacts.py` | plan §5 |
-+| Task pin | `task.json > compliance.canonical_assert_sha` = sha256(canonical/assert_artifacts.py) | W8 pin |
-+| Sync checker | `python3 tests/sync_skill.py` exit 0 = all copies + pins agree | this wave |
-+| Gate interpreter flags | `python3 -S -I` for `runAssert` / inline asserts (P1) — deferred (D-W9-3) | `vibeweaver-gate.js` |
-diff --git a/tests/w9/preflight_assert.json b/tests/w9/preflight_assert.json
-new file mode 100644
-index 0000000..6dc15e5
---- /dev/null
-+++ b/tests/w9/preflight_assert.json
-@@ -0,0 +1,2 @@
-+class: CODE — log: - class: CODE — harness logic (`runner_v2.py`) + unit tests; eval config and
-+{"ok": true, "passes": 33, "fails": [{"code": "14", "severity": "warn", "detail": "secret scan: docs/PLAN_vibeweaver_payload_fixes_20261019.md:84: credential-looking string on an added line \u2014 45 chars matched (redacted) (A4.4 content gate)"}]}
-diff --git a/tests/w9/review_verdicts.md b/tests/w9/review_verdicts.md
-new file mode 100644
-index 0000000..42c974d
---- /dev/null
-+++ b/tests/w9/review_verdicts.md
-@@ -0,0 +1,62 @@
-+# W9 Review Verdicts + Adjudication (2026-10-19)
-+
-+Two fresh-context adversarial reviewers were run via `opencode run
-+--standalone --auto -m deepseek/deepseek-v4-pro` in isolated workspaces with
-+`edit`/`shell`/`external_directory` denied (the `task`-tool subagent path was
-+cancelled by the harness). Raw verdicts live outside the repo
-+(`/tmp/vw-w9-review/r1/verdict1.md`, `r2/verdict2.md`) because they quote
-+credential-shaped examples; this file is the sanitized adjudication.
-+
-+## Reviewer 1 — correctness/security (verdict: ready-with-fixes)
-+
-+Important:
-+1. Removing bare `pwd` hid real `db_pwd`/`MYSQL_PWD`-style keys. The actual
-+   `PWD:` FP is a path-shaped value, so the keyword was not the problem.
-+
-+Minors:
-+2. `PATH_VALUE`'s `~`/`$`/drive branches were unreachable (the value class
-+   excludes those chars); only `/` can match.
-+3. Stale "any dotted unquoted value is a reference" comments/hub wording.
-+4. Value-blind exemptions: approval line skipped all rules; `*_LEN` accepted
-+   non-numeric values; references accepted non-identifier segments; path
-+   values were exempt for every key.
-+5. The two scanners' generic key lists still diverged (`credential` vs
-+   `private_key`/`access_key`).
-+
-+## Reviewer 2 — spec/sync (verdict: ready-with-fixes)
-+
-+Important:
-+1. `sync_skill.apply_fix` computed a `root` guard then ignored it — `--fix`
-+   could invent an absent eval tree.
-+2. `--allow-missing-eval` did not cover the three `task *` canonicals.
-+3. `tests/w9/final-assert.log` (acceptance #7) was not yet on disk at review
-+   time.
-+
-+Minors:
-+1. CHANGELOG/log said S37-S39 and stale totals (now S37-S44; 57/57, 48/48).
-+2. No ADR for the `pwd` deviation (now D-W9-6).
-+3. `tests/project_profile.json` unexplained (now D-W9-7).
-+4. Duplicated semantics weakly pinned (now S43/S44 cover the review shapes on
-+   the group-14 side).
-+5. `ADR D-1` naming and the SKILL.md byte note (fixed to D-W9-1 / 48,999B).
-+
-+## Adjudication
-+
-+| # | Finding | Ruling |
-+|---|---|---|
-+| R1-1 | `pwd` removal hides real keys | **FIXED** — `pwd` restored; path exemption scoped to path-typed keys; `db_pwd` TP + S40 |
-+| R1-2 | dead path branches | **FIXED** — `PATH_VALUE = ^/`; unreachable prefixes documented as charset-excluded |
-+| R1-3 | stale any-dot comments | **FIXED** — scanner comment + hub row rewritten |
-+| R1-4 | value-blind exemptions | **FIXED in part** — approval skips generic only; `*_LEN` numeric-only; reference segments must be identifiers; path only path-typed keys. Residual named: a generic secret placed inside an approval reason is trusted metadata (D-W9-8) |
-+| R1-5 | key-list divergence | **FIXED** — both lists are now identical |
-+| R2-1 | `--fix` invents trees | **FIXED** — absent trees skipped, never created; SS6 |
-+| R2-2 | `--allow-missing-eval` misses tasks | **FIXED** — label helper covers `task *`; SS7 |
-+| R2-3 | final assert evidence missing | **ADDRESSED at completion** — `tests/w9/final-assert.log` produced on the delivered tree |
-+| R2-M1 | stale counts/scopes | **FIXED** — S37-S44, 57/57, 48/48, pytest 3 |
-+| R2-M2 | no ADR for `pwd` | **FIXED** — D-W9-6 |
-+| R2-M3 | profile file unexplained | **FIXED** — D-W9-7 |
-+| R2-M4 | weak parity pin | **FIXED** — S43/S44 + both suites' TP/FP vectors |
-+| R2-M5 | naming/byte note | **FIXED** — D-W9-1; 48,999B unchanged |
-+
-+**Result:** all Critical = 0; all Important fixed; Minors fixed or explicitly
-+ruled. Scoped re-review of the fixes follows in the verification log.
-diff --git a/tests/w9/verification_log.md b/tests/w9/verification_log.md
-new file mode 100644
-index 0000000..2de7c5c
---- /dev/null
-+++ b/tests/w9/verification_log.md
-@@ -0,0 +1,25 @@
-+> cap=5  stall=3×
-+
-+# Verification Log — W9 shared-script payload fixes (2026-10-19)
-+
-+- class: CODE — logic-bearing scanner rules (scan_secrets.py / assert_artifacts.py group 14) + behavior-asserting tests
-+- Baseline verified GREEN — after environment repair: `bash script/linux/project_build.sh` → audit selftest PASS, mutation sweep 41/0, compat 69/71. Two pre-existing order-flaky failures (E3 stale-latch, G9 loopguard) are recorded in `memory/project_working_memory_cues.md` as clean-HEAD leftovers; quarantined by scope (this wave does not touch gate/loopguard). See ADR D-W9-1 in `tests/decisions.md`.
-+- baseline-env: a stale `/tmp/tests` symlink (Oct 14, target vibeweaver-repo/tests) made the gate's `findProjectRoot` resolve `/tmp`, so all compat gate fixtures ran against the repo's own tests. Moved to `/tmp/tests.stale-w9-20261019` (symlink only; target untouched); baseline re-run then exercised the real gate. Log: `tests/w9/baseline-build-20261019.log`.
-+- baseline-scan: `python3 scripts/scan_secrets.py --all .` → 6 findings (2 in this plan doc for `PWD: /var/...`, 1 `TOKEN_ALPHABET` in `scripts/mm_probe.py`, 3 in `tests/test_assert_groups.py`: S8 safe-reference lines 179/180 + approval metadata line 238). The plan's expected `verification_log.md:35` hit is no longer present. All 6 are false positives addressed by P0-1/P0-2.
-+- note: the loop-guard `tool-frequency` interrupt during baseline diagnosis was legitimate bulk work (environment root-cause + re-run), not a stall.
-+- test-change: tests/test_scan_secrets.py — W9: added P0-1 false-positive vectors + a `--diff` scenario + a pytest entry point; no assertions removed or weakened
-+- test-change: tests/test_assert_groups.py — W9: added S37-S44 group-14 fixtures + a pytest entry point; no assertions removed or weakened
-+- test-change: tests/sync_skill.py — W9: new fail-closed canonical-copy/pin checker
-+- test-change: tests/test_sync_skill.py — W9: new checker TP/FP harness
-+- iter 1 FAIL: criterion #2 (scan false positives) | diagnosis: approval metadata, `TOKEN_ALPHABET`, `PWD:` paths, and safe references all hit the generic rule; `--diff` also flagged them | changed: tests/test_scan_secrets.py (RED only) — 43/51 (`tests/w9/red-scan-secrets.log`)
-+- iter 2 FAIL: criterion #3 (TP preservation) | diagnosis: any-dot reference exemption made `SENDGRID_API_KEY=SG.…` a false negative | changed: scripts/scan_secrets.py (rooted receiver/call predicate) — 50/51
-+- iter 3 PASS: criteria #1/#2/#3 | evidence: 51/51 + `--all .` clean (`tests/w9/green-scan-secrets.log`, `tests/w9/scan-all.log`)
-+- iter 4 FAIL: criterion #4 (group 14 parity) | diagnosis: group 14 still had bare `pwd` + any-dot exemption; S37/S39 failed | changed: tests/test_assert_groups.py (RED only) — 41/43 (`tests/w9/red-assert-groups.log`)
-+- iter 5 PASS: criteria #4/#5 | evidence: 43/43 + pytest 2 passed (`tests/w9/green-assert-groups.log`, `tests/w9/pytest.log`)
-+- iter 6 PASS: criterion #6 (canonical sync) | evidence: 7 assert + 3 scan copies + 3 pins agree; checker tests 5/5 (`tests/w9/sync-check.log`, `tests/w9/test-sync-skill.log`)
-+- iter 7 FAIL: criteria #2/#3 (review round 1) | diagnosis: removing bare `pwd` hid real `db_pwd`-style keys; approval-line skip skipped named rules too; path exemption was value-blind | changed: both scanners + tests (RED: new TP vectors + S40-S42)
-+- iter 8 PASS: criteria #1-#6 | evidence: scan 57/57; group 48/48; pytest 3 passed; checker 7/7 (`tests/w9/green-scan-secrets.log`, `tests/w9/green-assert-groups.log`, `tests/w9/pytest.log`, `tests/w9/test-sync-skill.log`)
-+- review: reviewer 1 (correctness/security) + reviewer 2 (spec/sync), fresh-context `opencode run` deepseek-v4-pro, edit/shell denied; both ready-with-fixes; adjudication in `tests/w9/review_verdicts.md`
-+- deferral: P1 gate `-S -I` deferred (D-W9-3)
-+- working-note: created tests/working_note.md; updated after P0-1/P0-2/sync
-+- docs-drift: docs/PLAN_vibeweaver_payload_fixes_20261019.md — illustrative password literal reworded (D-W9-5)
-diff --git a/tests/working_note.md b/tests/working_note.md
-new file mode 100644
-index 0000000..63220e6
---- /dev/null
-+++ b/tests/working_note.md
-@@ -0,0 +1,7 @@
-+# Working Note — W9 (live)
-+
-+- Task: fix shared-script false positives + canonical sync per `docs/PLAN_vibeweaver_payload_fixes_20261019.md`.
-+- Baseline: GREEN after removing stale `/tmp/tests`; 2 pre-existing compat failures quarantined (E3/G9).
-+- Next: P0-1 RED (extend test_scan_secrets FP vectors) → GREEN (scan_secrets semantics).
-+- Then: P0-2 RED/GREEN (group 14), P0-3 sync + checker, acceptance, dual adversarial review, memory distillation.
-+- Deferred: P1 gate `-S -I` (optional; gate compat baseline not fully green).
+ async function server({ client, directory }) {
+   return {
+     "tool.execute.after": async (input, output) => {
+       if (!GATED_TOOLS.has(input.tool)) return
+-      const filePath = input.args && typeof input.args.filePath === "string" ? input.args.filePath : null
++      const filePath = writePathFromArgs(input.args)
+       const r = await gateCheckWrite(directory, filePath)
+       if (r && r.block) throw new Error(r.block)
+       if (r && r.notes) {
+         for (const note of r.notes) {
+           output.output = (output.output ? output.output + "\n" : "") + note
+         }
+       }
+       const cue = firstTouchCue(directory, input && input.sessionID)
+       if (cue) output.output = (output.output ? output.output + "\n" : "") + cue
+     },
+@@ -1164,21 +1223,21 @@ async function setup(ctx) {
+       console.warn("[vibeweaver-gate] v2 setup: ctx.tool.hook/ctx.event.subscribe unavailable in this host — v2 adapter inactive for this instance")
+     }
+     return
+   }
+   const registrations = []
+   const registration = await ctx.tool.hook("execute.after", async (event) => {
+     if (!event || !GATED_TOOLS.has(event.tool)) return
+     // v1 parity: tool.execute.after fires only for successful executions.
+     if (event.status !== "completed") return
+     const input = event.input
+-    const filePath = input && typeof input === "object" && typeof input.filePath === "string" ? input.filePath : null
++    const filePath = writePathFromArgs(input)
+     const r = await gateCheckWrite(directory, filePath)
+     if (r && r.block) throw new Error(r.block)
+     if (r && r.notes) appendNotesToV2Result(event, r.notes)
+     const cue = firstTouchCue(directory)
+     if (cue) appendNotesToV2Result(event, [cue])
+   })
+   registrations.push(registration)
+   // v2 memory delivery: intentionally NOT registered here. The shipped
+   // @opencode-ai/plugin v2 context has no session domain (verified
+   // 1.18.35), and 1.18.x's hybrid loader delivers through the v1 hooks
diff --git a/tests/test_assert_groups.py b/tests/test_assert_groups.py
index 990364f..a9cb88c 100644
--- a/tests/test_assert_groups.py
+++ b/tests/test_assert_groups.py
@@ -751,20 +751,19 @@ def main():
     (fx.d / "tests" / "verification_log.md").write_text(
         "## Task: w18-bootstrap\n- Baseline verified GREEN\n"
         "- iter 1 FAIL: criterion #1 | diagnosis: the validator ran before state hydration | changed: app/a.py\n"
         "- working-note: created (fixture)\n")
     r = fx.assert_run()
     out46 = r.stdout + r.stderr
     stale_fail46 = "  - sealed evidence is STALE" in out46
     stale_warn46 = "WARN sealed evidence is STALE" in out46
-    ok46 = (not stale_fail46) and stale_warn46
+    ok46 = r.returncode == 0 and (not stale_fail46) and stale_warn46
     rec("S46 G1 bootstrap (no green PASS yet): stale seal is WARN, not FAIL", ok46,
         f"rc={r.returncode} fail={stale_fail46} warn={stale_warn46}")
-
     # S47 — teeth stay: with green evidence in the block (seal live), a stale
     # seal FAILS and the message carries the STALE wording (plan acceptance:
     # touch code → seal → change code → BLOCK, 文案含 STALE).
     fx = Fx()
     (fx.d / "app").mkdir()
     (fx.d / "app" / "a.py").write_text("x = 1\n")
     fx.commit("code")
     run([sys.executable, str(SEAL)], fx.d)
@@ -783,16 +782,47 @@ def main():
     (fx.d / "tests" / "verification_log.md").write_text(
         "## Task: noseal-media\n- iter 1 PASS: shot (evidence: tests/shot.png -> 1/1)\n- Baseline verified GREEN\n")
     r = run([sys.executable, "tests/assert_artifacts.py", "--existing", "--final"], fx.d)
     out48 = r.stdout + r.stderr
     ok48 = r.returncode == 1 and "not sealed" in out48
     rec("S48 G1 no-seal + cited media at --final → FAIL (media rule keeps teeth)", ok48,
         f"rc={r.returncode} msg={('not sealed' in out48)}")
 
+    # S49 — W18 review B: deleting tests/evidence_manifest.json while
+    # tests/test_baseline.json survives must NOT downgrade tamper checks to
+    # advisory — evidence_seal.py writes both files in one run, so a lone
+    # baseline proves a seal once existed (C3 tamper, not bootstrap).
+    fx = Fx()
+    (fx.d / "app").mkdir()
+    (fx.d / "app" / "a.py").write_text("x = 1\n")
+    fx.commit("code")
+    run([sys.executable, str(SEAL)], fx.d)
+    (fx.d / "tests" / "evidence_manifest.json").unlink()
+    r = fx.assert_run()
+    out49 = r.stdout + r.stderr
+    ok49 = r.returncode == 1 and "evidence_manifest.json missing" in out49
+    rec("S49 G1 partial seal (baseline survives, manifest deleted) → FAIL (C3)", ok49,
+        f"rc={r.returncode} msg={('evidence_manifest.json missing' in out49)}")
+
+    # S50 — W18 review A/B: the bootstrap exemption never reaches completion
+    # — with no green PASS in the block, cited media at --final still FAILS
+    # unconditionally (missing != success at the sealing moment).
+    fx = Fx()
+    (fx.d / "tests" / "shot.png").write_bytes(png)
+    (fx.d / "tests" / "verification_log.md").write_text(
+        "## Task: noseal-media-nogreen\n"
+        "- iter 1 FAIL: criterion #1 | diagnosis: the media capture step never completed | changed: tests/shot.png\n"
+        "- working-note: created (fixture)\n")
+    r = run([sys.executable, "tests/assert_artifacts.py", "--existing", "--final"], fx.d)
+    out50 = r.stdout + r.stderr
+    ok50 = r.returncode == 1 and "not sealed" in out50
+    rec("S50 G1 bootstrap + media at --final → still FAIL (completion always enforces)", ok50,
+        f"rc={r.returncode} msg={('not sealed' in out50)}")
+
     fails = [n for n, ok, _ in RESULTS if not ok]
     print(f"\n=== {len(RESULTS) - len(fails)}/{len(RESULTS)} pass" +
           (f" — FAILED: {', '.join(fails)}" if fails else " ==="))
     return 1 if fails else 0
 
 
 def test_assert_group_vectors():
     """pytest entry point (the file is also a direct-run harness)."""
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index 9c7d7c8..d56f32d 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -195,16 +195,32 @@ function resolveWritePath(filePath, depth = 0) {
       dir = up
     }
     return path.resolve(path.join(dir, ...rest, path.basename(filePath)))
   } catch {
     return path.resolve(filePath)
   }
 }
 
+// Host arg-shape parity (W18 G2, review A Critical #2): the canonical
+// opencode write/edit tools carry the target as `args.path` ({path, content} /
+// {path, oldString, newString}); `args.filePath` is only one adapter shape.
+// Reading `filePath` alone left the RED-latch test-dir exemption (the
+// evidence-fix path below) unreachable on the REAL host shape — a latched
+// session could not write tests/acceptance.md despite the block message
+// promising it. Same contract as vibeweaver-gate.js `writePathFromArgs`.
+function writePathFromArgs(args) {
+  if (!args || typeof args !== "object") return null
+  for (const key of ["filePath", "path", "file_path"]) {
+    const v = args[key]
+    if (typeof v === "string" && v) return v
+  }
+  return null
+}
+
 function isTestDirPath(root, filePath) {
   if (typeof filePath !== "string" || !filePath) return false
   const normRoot = resolveWritePath(root)
   const normFile = resolveWritePath(filePath)
   const rel = normFile.startsWith(normRoot + path.sep) ? normFile.slice(normRoot.length + path.sep.length) : null
   if (rel == null) return false
   return rel.split(/[\\/]/).some((seg) => {
     const s = seg.toLowerCase()
@@ -2352,17 +2368,17 @@ async function server({ client, directory }) {
     // task hostage. Any test/tests directory stays writable so evidence
     // fixes never deadlock.
     "tool.execute.before": async (input, output) => {
       if (!input || (input.tool !== "write" && input.tool !== "edit")) return
       const args = (input && input.args) || (output && output.args) || {}
       const msg = m.beforeWrite({
         tool: input.tool,
         sessionID: input.sessionID,
-        filePath: typeof args.filePath === "string" ? args.filePath : null,
+        filePath: writePathFromArgs(args),
       })
       if (msg) throw new Error(msg)
     },
     event: async ({ event }) => {
       if (!event || !event.type || !event.properties) return
       const props = event.properties
       const sessionID = props.sessionID
       if (event.type === "message.part.updated" && sessionID) {
@@ -2445,17 +2461,17 @@ async function setup(ctx) {
       // pass input through AS-IS: observeToolStart treats a missing input as
       // unknown args (never fabricate the `{}` identity — acceptance #4)
       const rawInput = event.input && typeof event.input === "object" ? event.input : null
       if (event.tool === "write" || event.tool === "edit") {
         const args = rawInput || {}
         const msg = m.beforeWrite({
           tool: event.tool,
           sessionID: event.sessionID,
-          filePath: typeof args.filePath === "string" ? args.filePath : null,
+          filePath: writePathFromArgs(args),
         })
         if (msg) throw new Error(msg)
       }
       m.observeToolStart(event.sessionID, event.tool, rawInput, typeof event.messageID === "string" ? event.messageID : "", typeof event.id === "string" ? event.id : undefined)
     })
   )
   // Bash output capture (v1 got it from tool-part state.output).
   registrations.push(
diff --git a/vibeweaver-gate.js b/vibeweaver-gate.js
index 22e6d5b..8680922 100644
--- a/vibeweaver-gate.js
+++ b/vibeweaver-gate.js
@@ -464,24 +464,22 @@ function assertWarnings(outputs) {
   const push = (msg) => {
     if (!msg || seen.has(msg)) return
     seen.add(msg)
     out.push(msg)
   }
   for (const o of outputs) {
     const json = parseAssertJson(String(o || ""))
     const items = json && Array.isArray(json.fails) ? json.fails : []
-    let found = false
     for (const f of items) {
-      if (f && typeof f === "object" && f.severity === "warn") {
-        push(String(f.detail ?? f.code ?? f))
-        found = true
-      }
+      if (f && typeof f === "object" && f.severity === "warn") push(String(f.detail ?? f.code ?? f))
     }
-    if (found) continue
+    // ALWAYS also scan the prose WARN lines (review A Minor): the greedy
+    // JSON extraction can fail on stray braces in diagnostics, and a failed
+    // parse must not silently drop the advisories.
     for (const line of String(o || "").split("\n")) {
       const m = line.trim()
       if (m.startsWith("WARN ")) push(m.slice(5))
     }
   }
   return out
 }
 
@@ -626,35 +624,43 @@ function blockMessage(root, result) {
 // shapes) but the canonical opencode tool args are {path, content} /
 // {path, oldString, newString}. Reading only `filePath` left every REAL write
 // unattributed, so the tests/-evidence exemption below could never engage —
 // W12 saw 30+ false GATE-BLOCKED banners on tests/ writes ("tests/ writes are
 // never gated" per COMPLETION_GATE §A4.4.2), reproduced live in W18. Accept
 // the known arg spellings; an unknown shape stays fail-closed (full gate).
 function writePathFromArgs(args) {
   if (!args || typeof args !== "object") return null
+  const seen = []
   for (const key of ["filePath", "path", "file_path"]) {
     const v = args[key]
-    if (typeof v === "string" && v) return v
+    if (typeof v === "string" && v) seen.push(v)
   }
-  return null
+  if (!seen.length) return null
+  // Two DIFFERENT target spellings in one call is an unknown host shape —
+  // fail closed (full gate) rather than let one key smuggle the exemption.
+  if (seen.some((v) => v !== seen[0])) return null
+  return seen[0]
 }
 
 function isEvidencePath(root, filePath) {
   if (typeof filePath !== "string" || !filePath) return false
   // normalize first (kills `memory/../src/app.js` traversal AND symlinked
   // tests/ dirs pointing outside — realpath of the nearest existing ancestor
   // + lexical basename; D3/BL-7), then anchor the exemption to the FIRST
   // path segment under root — a nested `src/tests/` source file is NOT an
   // evidence path.
   const normRoot = resolveWritePath(root)
   const normFile = resolveWritePath(filePath)
   const rel = path.relative(normRoot, normFile)
   if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) return false
-  const seg = rel.split(path.sep)[0].toLowerCase()
+  // EXACT first-segment match (review A Minor): case-folding made `Tests/` /
+  // `Memory/` a false exemption on case-sensitive filesystems — fail closed
+  // (a mis-cased evidence dir gets gated = noise, never a hole).
+  const seg = rel.split(path.sep)[0]
   return seg === "test" || seg === "tests" || seg === "memory"
 }
 
 // Shared with vibeweaver-audit.js (D3): new write targets may not exist, so
 // realpathSync(file) would throw — resolve the nearest EXISTING ancestor
 // directory, then re-attach the remaining lexical segments + basename.
 function resolveWritePath(filePath, depth = 0) {
   try {
