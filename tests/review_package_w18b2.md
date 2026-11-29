# Review Package — W18 sync+D1+batch2/3

Range: f0e5de7..HEAD 8c5cfa4

 APPENDIX.md                 |  23 ++++
 COMPLETION_GATE.md          | 118 ++++++++++----------
 ENGINEERING_STD.md          |  10 ++
 REFERENCE.md                |   7 +-
 SKILL.md                    |  48 ++++-----
 scripts/assert_artifacts.py | 257 +++++++++++++++++++++++++++++++++++++-------
 scripts/audit_selftest.mjs  |  65 +++++++++++
 scripts/evidence_seal.py    |  16 +++
 tests/assert_artifacts.py   | 257 +++++++++++++++++++++++++++++++++++++-------
 tests/debt_baseline.json    |   8 ++
 tests/test_assert_groups.py | 209 +++++++++++++++++++++++++++++++++++
 vibeweaver-audit.js         |  13 +++
 12 files changed, 870 insertions(+), 161 deletions(-)

diff --git a/APPENDIX.md b/APPENDIX.md
index ddc9105..6c5d19f 100644
--- a/APPENDIX.md
+++ b/APPENDIX.md
@@ -903,16 +903,39 @@ sys.exit(0 if ok else 1)
 **When no checker exists:** build the feedback first — list every required
 function/class/method/error message from the spec, write `spec_test.py` from
 the spec's own examples, and treat it as tier 2/3 evidence (label it); a
 missing checker is itself a finding. Under-specified contract items are
 recorded as open questions, never invented.
 
 ---
 
+## §A4.9 FCV Brief Template (T1 — fresh-context verify / reviewer brief)
+
+```markdown
+# FCV Brief — <task> (<date>)
+READ-ONLY run: execute the commands, report what you observe; do not fix.
+
+## Commands (run from the project root; capture exit codes)
+1. <covering test command>        → expect <N/N>
+2. <second suite>                 → expect <…>
+3. python3 tests/assert_artifacts.py --existing --final → expect exit 0
+4. python3 scripts/scan_secrets.py --all .               → expect clean
+
+## Claims to confirm (one row each)
+| claim | how to check | verdict |
+|-------|--------------|---------|
+| <e.g. tests/ exemption works for both arg shapes> | <grep/repro> | pass/fail |
+
+## Deliverable
+tests/fcv_report.md — the table above filled + `verdict: pass | fail`.
+Evidence rests on SELF-WRITTEN tests otherwise → this fresh-context re-run is
+the required `Fresh-verify: pass` field (VERIFICATION_UPGRADES §V1).
+```
+
 ## §A4.1.2 Design-Copy Fidelity — Capture + Measurement (Universal)
 
 Protocol: TESTING_PROTOCOLS.md §A4.1.2 (T0 identical capture · T1 geometry/
 occlusion · T2 pixel diff · T3 VLM-semantics-only). Measurement script:
 `scripts/ui_fidelity.py` (stdlib only; no model/network). Applies when
 acceptance criteria name copy fidelity — geometry/occlusion/size criteria
 are certified by T1/T2, never by a VLM verdict.
 
diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index 45ea9df..9353176 100644
--- a/COMPLETION_GATE.md
+++ b/COMPLETION_GATE.md
@@ -109,45 +109,47 @@ exercised through the running server's HTTP API (chat/API request → handler
 → DB → response), e.g. A4.7b workflow trace or a real-user chat ·
 `workflow-trace` = A4.7b workflow scenarios with on-disk trace ·
 `service-direct` = direct service-layer calls only — **NOT E2E**, only
 acceptable for changes with no cross-endpoint behavior · `unit-only` = mock
 unit tests only — only acceptable for pure functions / single-endpoint
 tweaks (state the reason). Any runtime-affecting backend change with
 cross-endpoint behavior MUST report `real-HTTP` or `workflow-trace`.
 
-After ALL work is complete, output ONE summary table with ALL of these EXACT
-columns in this EXACT order:
+**Output order — the ONE authoritative order (D1 — single normative
+position; no second order exists here):**
+`[Convergence]` → `[Coverage]` → `[Memory Gate]` → `[Decisions]` →
+`[Covenant Recall]` → `[Verification Gate]` → completion table (all
+"immediately before/after" resolve here).
+
+After ALL work is complete, output ONE summary table with these EXACT
+columns:
 
 ```markdown
 | # | Problem | Research Sources (exa MCP / Context7) | Chosen Approach & Why | Files Changed | What Changed | Verification Evidence (Screenshot / Log) | Commit |
 |---|---------|--------------------------------------|------------------------|---------------|--------------|------------------------------------------|--------|
 | 1 | ...     | Searched: X, Found: Y                | Approach Z (reason)    | src/a.ts, ... | ...          | screenshot_01.png → verified correct      | abc123 |
 ```
 
-**FORBIDDEN alternatives — NEVER use these:**
-- Do NOT split into multiple tables (e.g. a separate "Verification results" table).
-- Do NOT replace columns with `Requirement`, `Implementation`, `Key files`,
-  `Test method`, `Result`, or any other headers.
-- Do NOT omit the `Research Sources` or `Commit` columns.
-- Do NOT output prose summaries, bullet lists, or checklists as a substitute.
-
-**Column requirements (all 8 mandatory):**
-`#` sequential · `Problem` sub-problem addressed · `Research Sources` what was
-searched, key findings, rejected alternatives · `Chosen Approach & Why` chosen
-solution + rationale · `Files Changed` every modified file path · `What
-Changed` concise modification description · `Verification Evidence`
-screenshot filename+what was confirmed, or log file+key excerpt (not "tests
-passed") · `Commit` short hash; `N/A` if no commit made yet.
+**FORBIDDEN alternatives — NEVER use these:** do NOT split into multiple
+tables · replace columns (`Requirement`/`Implementation`/`Key files`/`Test
+method`/`Result`/any header substitute) · omit `Research Sources` or `Commit`
+· substitute prose summaries, bullet lists or checklists.
+
+**Column requirements (all 8 mandatory):** `#` sequential · `Problem`
+sub-problem · `Research Sources` searched/key findings/rejected alternatives ·
+`Chosen Approach & Why` solution + rationale · `Files Changed` every path ·
+`What Changed` concise description · `Verification Evidence` file + what was
+confirmed (log + key excerpt — not "tests passed") · `Commit` short hash or
+`N/A`.
 
 If multiple changes were made, add one row per logical change.
 
-(6) **AUTO-mode tasks** (COV-12) add the line `[Decisions] N auto-decisions
-→ tests/decisions.md` immediately before the completion table, and
-`tests/decisions.md` must exist with one ADR block per auto-decision.
+(6) **AUTO-mode** (COV-12): the `[Decisions]` line in its order slot;
+`tests/decisions.md` carries one ADR block per auto-decision.
 
 ## A4.4.1 G-DED Executable Artifact Assertions ★ NON-NEGOTIABLE
 
 Formal compliance is not evidence. Before emitting the `[Verification Gate]`
 line, you MUST run the executable assertion script in the project root:
 
 ```bash
 python3 tests/assert_artifacts.py [--existing] [--backend-only] --final   # --final: completion-time run (groups 19+21)
@@ -186,50 +188,58 @@ python3 tests/assert_artifacts.py [--existing] [--backend-only] --final   # --fi
 | 5 | `script/linux/start.sh` + `stop.sh` + `restart.sh` exist and are executable (`project_build.sh` too, unless `--backend-only`) | A2 / COV-2 |
 | 6 | new-project tasks (no `--existing`): git repo exists with ≥2 commits (`git init` + initial commit + final commit; `git log --oneline` count) | C1 step 1/15, A9 |
 | 7 | §A5 design docs exist: `FLOW_DESIGN.html` + `DATABASE_DESIGN.html` + `BACKEND_DESIGN.html` (+ `PAGE_DESIGN.html` unless `--backend-only`) — skipped with `--existing` | A5 / C1 step 2 |
 | 8 | new-project tasks (no `--existing`): `README.md` or `README.html` exists, AND `requirements.txt` exists (backend; `package.json` for frontend projects) | C1 step 15 |
 | 9 | Modify-Existing (`--existing`): `verification_log.md` contains `Baseline verified GREEN` or `COV-9 skipped` | COV-9 |
 | 10 | every `tests/workflows/*.trace.log` cited in `verification_log.md` exists and >0 bytes | A4.7b |
 | 11 | every `tests/*.webm` / `tests/*.wav` / `tests/*.mp4` / `tests/*.mp3` cited in `verification_log.md` exists and >0 bytes | A4.1 Step 2/3 |
 | 12 | every `- iter N FAIL:` line carries `diagnosis:`, and (12b) the clause is substantive — ≥10 chars, not a placeholder (`-`/`?`/`none`/`na`/`idk`/`unknown`/`tbd`) | A4.1 Step 4 |
-| 13 | no claim word (verified/confirmed/validated/tested/proven + 已验证/已确认/已测试…) on a prose log line without a coverage scope on that line (fences, headings, tables, iter/baseline lines exempt) | A4.4 claim rule |
-| 14 | **secret scan** — no credential-looking string (AWS key · PRIVATE KEY block · `ghp_`/`github_pat_`/`xox*`/`sk-` tokens · k=v `api_key`/`secret`/`password`/`token` = ≥12-char value; reference/call values like `os.environ.get(…)`/`config.x` NOT flagged) on an ADDED diff line (newest `backup: before changes`..HEAD + uncommitted; untracked + ignored secret-named files (`.env*`, keys/certs) scanned whole); placeholder-marked lines (example/dummy/…) exempt; `*.md` hits WARN only; `assert_artifacts.py` never scanned. **User-approved credentials:** `vw-approved` exempts a line ONLY when the line matches a credential pattern AND the log pairs `- secret-approved: <path> — <reason>` (≤1 approval per path, pairing failure FAILs) | A4.4 content gate |
+| 13 | no claim word (verified/confirmed/validated/tested/proven + 已验证/已确认/已测试…) on a prose line of the CURRENT task block lacking a coverage scope on that line — COVER vocabulary below; progress states `PARTIAL/PENDING/POST-HOC`, fences/headings/tables, baseline/COV-skip exempt; `- claim-ack: <line ref> — <reason>` licenses (reason required) | A4.4 claim rule |
+| COVER 类别 | 可接受的覆盖表述 |
+|---|---|
+| 数量词 | `all`/`each`/`every`/`both` · 全部/所有/每个/每条/逐一/逐条 |
+| 分数/界 | `3/3` · `N<M` · `n≤5` · 至少/至多/最多/最少 |
+| criterion 引用 | `criterion #2` / `criteria` |
+| 产物路径 | `tests/…` · `*.png/…` · `*.trace.log` |
+| 覆盖词 | `coverage`/`covered`/`sweep` · 覆盖/边界/用例/场景/包括/包含 |
+
+| 14 | **secret scan** — no credential-looking string (AWS key · PRIVATE KEY block · `ghp_`/`github_pat_`/`xox*`/`sk-` tokens · k=v `api_key`/`secret`/`password`/`token` = ≥12-char value; reference/call values (`os.environ.get(…)`) NOT flagged) on an ADDED diff line (`backup: before changes`..HEAD + uncommitted; untracked + ignored secret-named (`.env*`, keys) scanned whole); placeholder-marked exempt; `*.md` hits WARN only; `assert_artifacts.py` never scanned. **User-approved credentials:** `vw-approved` exempts a line ONLY when the line matches a credential pattern AND the log pairs `- secret-approved: <path> — <reason>` (≤1 approval per path, pairing failure FAILs) | A4.4 content gate |
 | 15 | **test-change guard** — no REMOVED assertion line (`assert` · `self.assert*` · `expect(` · `pytest.raises` · `require(` · `def test_` · `it(` · `test(` · `func Test` · `@Test`) in a test code file (path segment `test`/`tests`/`__tests__`/`spec` or `test_*`/`*_test.*`/`*.test.*`/`*.spec.*`; code exts; whole-file deletions included) without a `- test-change: <path> — <reason>` log line; NEW test files in the wave need their own line too (C3b hash baseline) | A4.8 test integrity |
 | 16 | **risk-tier** — when the wave diff/untracked touches a risk-tier code path (`auth`/`security`/`payment`/`billing`/`crypto`/`migration`/`permission`/`acl` segment; code exts, deletions included), `tests/review_package.md` exists and >0 bytes — A4.9 non-skippable for risk-tier (existence check; freshness via §A4.9 scoped re-review) | A4.9 risk tiering |
 | 17a | **DOC-asset render gate (§V11.9)** — a delivered office/document asset (`docx/doc/xlsx/xls/pptx/ppt/pdf/odt/ods/odp/rtf/odg/epub/mht/docm/xlsm/pptm`, whole-wave scope, deletions excluded) needs a `render:` log line naming it + existing >0-byte page evidence in `tests/` (png/webm, `probe_vision.*` excluded) — or `render: <asset> — N/A (<named missing toolchain: soffice/libreoffice/pymupdf/pdftoppm/poppler/imagemagick>)`. **NO RENDER, NO DONE**; fires in EVERY class | §V11.9 render gate |
-| 17b | **exec-check (§V11.9)** — every delivered office asset also needs an `exec-check:` line naming it with `clean` or `escalat…` (vbaProject.bin / PDF JavaScript / macro sheet — `escalated → Class CODE` promotes the wave) | §V11.9 delivery exec-check |
+| 17b | **exec-check (§V11.9)** — every delivered office asset needs an `exec-check:` line naming it with `clean` or `escalat…` (vbaProject.bin / PDF JS / macro sheet — `escalated → Class CODE` promotes the wave) | §V11.9 delivery exec-check |
 | 18 | **task-class coherence (COV-13)** — `--class DOC\|CONFIG\|CODE` (or the block's first `- class:`) N/A's only structurally-free groups (DOC: memory 4 + service-lifecycle 5; CONFIG: memory 4 with `- memory: na (<why>)`); a `--class` contradicting the log's class is a NAMED failure (§V11.7); a class never weakens an applicable group | COV-13 / §V11 |
 | 19 | **working-note lifecycle (§A7.15, `--final` only)** — `tests/working_note.md` must NOT exist at completion: working memory is distilled into `memory/` (A7.9) and deleted before the completion table; a leftover is an undistilled lesson or zombie state | A7.15 / A7.10 check 6 |
 | 20 | **working-note creation side** — ≥2 iterations or a FAIL requires `- working-note:` lifecycle lines (created → updated → distilled → deleted) or `na (<why>)` in the block | §A7.15 |
-| 21 | **repo hygiene / VCS budget** — `.gitignore` present + stack patterns; no tracked vendor/cache; untracked ≤2,000; `.git` ≤1 GiB (warn >200 MiB); largest blob ≤40 MiB at `--final`; wave >2,000 paths fails (no scan) | COV-9 / A10.1 |
+| 21 | **repo hygiene / VCS budget** — `.gitignore` present + stack patterns (T2 hint: `git add -f` swallowed ignores); no tracked vendor/cache; untracked ≤2,000; `.git` ≤1 GiB (warn >200 MiB); largest blob ≤40 MiB — SAME boundary preflight+`--final` (G3 fail-at-entry) under the shrink-only debt ratchet `tests/debt_baseline.json` (`--record-debt`: held≤recorded → WARN `held at baseline`, grown → FAIL); wave >2,000 live paths fails (R3: pure deletions excluded) | COV-9 / A10.1 |
 
 The script byte-checks the artifacts behind every Gate Function claim — the
 external verifier for claims mm-sensor cannot see. The **canonical file is
 `scripts/assert_artifacts.py` inside this skill's installation directory**.
 
 **If `tests/assert_artifacts.py` does not exist in the project → COPY THE
 CANONICAL FILE** (do NOT write your own variant — self-written variants
 consistently omit check groups):
 
 ```bash
 cp <skill-dir>/scripts/assert_artifacts.py tests/assert_artifacts.py
 ```
 
 The only allowed edit after copying is adding project-specific assertion
 lines — never remove or weaken groups 1-21.
 
-**Self-verify the copy (MUST after copying):** grep all 22 markers —
-`verification_log` · `cap=5` · `screenshot` · `MEMORY.md` · `start.sh` ·
-`git repo needs` · `FLOW_DESIGN` · `README` · `Baseline verified GREEN` ·
-`workflow trace` · `media evidence` · `diagnosis:` · `claim without stated
-coverage` · `secret scan` · `test-change:` · `risk-tier` ·
-`secret-approved` · `DOC-asset render gate` · `exec-check` · `working_note`
-· `working-note` · `repo-hygiene`. ANY missing marker = incomplete variant —
-re-copy from canonical (a script missing its marker misses its artifact).
+**Self-verify the copy (MUST after copying):** the script MUST contain each of these 22 markers —
+`verification_log` · `cap=5` · `screenshot` ·
+`MEMORY.md` · `start.sh` · `git repo needs` · `FLOW_DESIGN` · `README` ·
+`Baseline verified GREEN` · `workflow trace` · `media evidence` ·
+`diagnosis:` · `claim without stated coverage` · `secret scan` ·
+`test-change:` · `risk-tier` · `secret-approved` · `DOC-asset render gate` ·
+`exec-check` · `working_note` · `working-note` · `repo-hygiene`. Grep all
+22; ANY missing = incomplete variant — re-copy from canonical.
 
 When running with `--backend-only` and skipping `PAGE_DESIGN.html`, the
 completion table MUST state the literal phrase
 `Page design skipped — backend-only project (no UI)` in the `What Changed`
 column.
 
 ## A4.4.2 Physical Gate (plugin enforcement — do not fight it) ★
 
@@ -301,34 +311,25 @@ execution stop.
 
 ## A4.4.3 Artifact Chain — the chain is the audit trail
 
 Every stage of a task commits an artifact the NEXT stage reads; together they
 are the audit trail (who asked for what, what the agent produced, who approved
 it). Each artifact MUST name its upstream link, so the chain can be walked in
 both directions:
 
-- `tests/acceptance.md` ← names the source it was derived from (user request /
-  design doc / incident record) under its heading.
-- `tests/verification_log.md` entries ← cite the acceptance criterion numbers
-  they prove (A4.1 Step 4 requires criterion refs on FAIL lines; PASS lines
-  state covered criteria/scope).
-- `tests/review_package.md` ← records the exact `git diff $BASE..$HEAD` range
-  it reviews (A4.9 Step 1).
-- `memory/fix_*.md` ← frontmatter `commit:` hash of the fix (A7.9) — the
-  memory layer's link back into the chain.
-- Incident records (`docs/POSTMORTEM_*.md`, APPENDIX C6) ← cite the alert /
-  log / metric that triggered them; the fix they produce cites the postmortem
-  in its commit message.
-
-A break in the chain (an artifact that names no upstream) is an audit gap:
-when you write an artifact, write its link. The links are file contents —
-greppable, machine-checkable, no model judgment involved (detection stays
-deterministic): criterion refs are linted by groups 12/13, commit hashes in
-fix memory are A7.10 gate 3, the review package's range is §A4.9 Step 1.
+- `tests/acceptance.md` ← its source (user request / design doc / incident).
+- `tests/verification_log.md` ← criterion numbers per entry (A4.1 Step 4).
+- `tests/review_package.md` ← the `git diff $BASE..$HEAD` range (A4.9 Step 1).
+- `memory/fix_*.md` ← frontmatter `commit:` hash (A7.9).
+- `docs/POSTMORTEM_*.md` (APPENDIX C6) ← the alert/metric; the fix cites it.
+
+A break in the chain is an audit gap: write the link when you write the
+artifact. Links are greppable file contents (groups 12/13 · A7.10 gate 3 ·
+§A4.9 Step 1) — detection stays deterministic.
 
 ---
 
 ## AUDIT — vibeweaver-audit plugin (Tier-0/1/2) ★ MANDATORY
 
 The `vibeweaver-audit` plugin (installed beside vibeweaver-gate.js in
 `~/.config/opencode/plugins/`) mechanically audits every session that loaded
 the vibeweaver skill. It runs no LLM, needs no prompt, and requires ZERO
@@ -340,26 +341,22 @@ calls). Full architecture notes: this file's preface in the skill.
   acceptance.md first line `> cap=5  stall=3×` · every cited media/screenshot
   exists >0 bytes · assert_artifacts.py actually runs and exits 0.
 - **Group B — narration markers in your text:** `[Verification Gate]` ·
   `HARD-GATE-1: NO-TEST-NO-DONE` · `HARD-GATE-2: SCRIPT-ONLY` ·
   `[Covenant Recall]` · `[Memory Gate]` · `[Convergence]` · 8-column table
   header · `assert_artifacts.py: pass=N/fail=0` · `covenant_recall: pass` ·
   `memory_gate: pass`.
 - **Group C — claim↔artifact cross-checks of the gate line (triage):**
-  `Loop executed: yes` ↔ iter entries · `Iterations: N` ↔ log line count ·
-  `Media graded externally: N` ↔ media files on disk · `E2E depth:
-  real-HTTP/workflow-trace` ↔ `tests/workflows/*.trace.log` · `TDD RED
-  evidence: yes` ↔ `- iter N FAIL:` line · `Fresh-run: yes` ↔ git HEAD
-  commit time vs last log write · `Code review: N/A` ↔ `A4.9 not triggered`
-  reason in text (clean/N-fixed ↔ `task` dispatch in tool log) · script-only
-  ↔ bash commands (forbidden raw `npm run build` / `vite` / `npm start` /
-  `uvicorn` / `pkill -f`) · R1/R1b/R2-5 reads ↔ read tool calls on the skill
-  files · verifier announcement (when loop executed) · COV-9 baseline entry
-  · HARD-GATE-1/2 values.
+  `Loop executed` ↔ iter entries · `Iterations` ↔ log count · `Media graded` ↔
+  files on disk · `E2E depth` ↔ `tests/workflows/*.trace.log` · `TDD RED` ↔
+  `- iter N FAIL:` · `Fresh-run` ↔ commit time vs log write · `Code review`
+  ↔ dispatch/reason · script-only ↔ bash (raw `npm run build`/`vite`/`npm
+  start`/`uvicorn`/`pkill -f` forbidden) · R1/R1b reads ↔ read tool calls ·
+  verifier announcement · COV-9 entry · HARD-GATE-1/2 values.
 
 **Report:** written to `tests/gate_audit.md` at session idle (refreshed at
 every session idle, which fires after EVERY assistant turn). The FULL final
 audit runs only when the session text contains the completion markers
 (`[Verification Gate]` or the 8-column table header); in-progress turns get
 the warn-only mid audit and never set BLOCKING (multi-turn tasks must not
 deadlock). First line is the verdict:
 ```
@@ -530,17 +527,18 @@ Before declaring any task complete, explicitly list and confirm:
       different".
 - [ ] `memory/MEMORY.md` read + top 3-5 relevant topic files loaded + file
       references verified (§3.2, A7.6) — ⛔ Forbidden checked, ✅ Verified
       scanned, ❌ Failed reviewed, ⏳ Unverified matched against current request
 - [ ] User query decomposed and clarified
 - [ ] §2 **ZERO: Decompose & Web Research executed FIRST (exa MCP + Context7)**
 - [ ] Git repo committed after each major change
 - [ ] (Modify Existing only) **COV-9 Baseline-GREEN before changes** —
-      commit `backup: before changes` THEN run existing build/test/start
+      carry-over commit of the previous session's work FIRST (R2), then
+      `backup: before changes`, THEN run existing build/test/start
       once via `script/`; report pre-existing failures and log to
       `tests/verification_log.md`. **Per change-wave** (previous task's
       baseline does NOT count) and recorded as the first log entry:
       `- Baseline verified GREEN` (assert group 9 machine-checks the FILE).
       Pure-DOC edits state-skip with `COV-9 skipped — documentation-only
       change`.
 - [ ] **Scripts in `script/` used for build, start, stop, restart — NEVER raw
       `npm run build`, `vite`, `npm start`, `uvicorn`, etc. (COV-2)**
diff --git a/ENGINEERING_STD.md b/ENGINEERING_STD.md
index 1c8901c..64b6ad0 100644
--- a/ENGINEERING_STD.md
+++ b/ENGINEERING_STD.md
@@ -160,16 +160,26 @@ it runs in every class/profile and cannot be skipped.
 | `.gitignore` present | — | missing |
 | tracked dependency/cache path (`node_modules`, `.pnpm-store`, `.venv`, `site-packages`, `__pycache__`, `.next`, `.nuxt`, `coverage`, Playwright caches) | — | any |
 | `.gitignore` covers the detected stack (`node_modules/`; `.pnpm-store/` when pnpm; `.venv/`/`venv/` when Python) | — | missing pattern when the manifest exists |
 | untracked, non-ignored files | > 500 | > 2,000 (fail; partial scans refused) |
 | `.git` size (`git count-objects -v`) | > 200 MiB | > 1 GiB |
 | largest reachable blob (`--final`, `rev-list --all`) | > 10 MiB | > 40 MiB |
 | change-wave paths | — | > 2,000 (split the wave) |
 
+**Existing debt does not block new work — the ratchet does (G3, W18).**
+`tests/debt_baseline.json` (written ONLY by `python3 tests/assert_artifacts.py
+--record-debt`) records today's measurements ONCE; afterwards the same check
+reports `held at baseline (reason)` as WARN while the number holds or shrinks,
+and FAILS the moment it GROWS (joeira/openchrome semantics: *debt may shrink
+or hold, never grow*). Unrecorded debt above the hard limit still fails —
+record it once, then only growth is a violation. `--record-debt` refuses NEW
+keys (that would launder new debt); the preflight and `--final` share ONE
+WARN/FAIL boundary (fail at entry, not at exit).
+
 **Remediation (index only — safe):**
 
 ```bash
 # 1) write/extend .gitignore first (APPENDIX §A12), then:
 git rm -r --cached --ignore-unmatch node_modules .pnpm-store .venv dist build
 git add .gitignore && git commit -m "chore: untrack dependency/build caches"
 # 2) verify the index is clean:
 git ls-files | rg '(^|/)(node_modules|\.pnpm-store|\.venv|site-packages)/' || echo clean
diff --git a/REFERENCE.md b/REFERENCE.md
index 09dde26..58b3b2c 100644
--- a/REFERENCE.md
+++ b/REFERENCE.md
@@ -477,16 +477,20 @@ ARE created, the §A5.1 Design Approval Gate applies (Gate A approach, Gate B
 design). Everything else stays fully autonomous.
 
 #### Step 5: Git — Commit Before and After + Verify Clean Baseline
 ```bash
 # Preflight (A10.1 / assert group 21): .gitignore exists, no tracked vendor,
 # untracked ≤ 2k, .git ≤ 1 GiB. RED → fix .gitignore + `git rm -r --cached --ignore-unmatch`
 # FIRST; history rewrite (filter-repo) is Class-E, user-approved only.
 python3 tests/assert_artifacts.py --existing --json   # copy canonical script if missing
+# R2: archive the PREVIOUS session's uncommitted work FIRST (descriptive
+# commit), then the literal backup anchor — a bare backup commit swallows it
+# into the baseline and destroys attribution:
+git add -u && git add <explicit new paths> && git commit -m "chore: carry-over <previous wave> work"
 git add -u && git commit --allow-empty -m "backup: before changes"   # baseline (tracked-only — never `git add -A`)
 # ... make changes ...
 git add -u && git add <explicit new paths> && git commit -m "feat: description of change"
 ```
 **After the baseline commit, verify the baseline is GREEN before changing
 anything.** Run the project's existing tests / build once (via `script/` where
 applicable). A dirty baseline makes every later failure unattributable: you
 won't know whether you broke it or it was already broken.
@@ -549,17 +553,18 @@ At session end, before the completion table, you MUST (operational rules in
 4. Fix tracking: write `memory/fix_<topic>.md` as ⏳ Unverified (never directly
    ✅ Verified). Mark ⏳ if tests passed, ❌ if tests failed.
 5. Escalate to ⛔ if ≥3 failures preceded this fix.
 6. Record feedback memories if user corrected / confirmed approach.
 7. Record project memories for goals / deadlines / team context.
 8. Check consolidation need (>15 topic files or index >150 lines / 20KB — see
    [MEMORY_RULES.md §A7.13](MEMORY_RULES.md)).
 9. Pass Final Memory Gate (A7.10) and output the `[Memory Gate] Passed: …`
-   (or `na (reason)` per §V11.3) line immediately before the completion table.
+   (or `na (reason)` per §V11.3) line in its slot of the authoritative output
+   order (COMPLETION_GATE §A4.4).
 
 ### C3. Large-Task Implementation Plan (Conditional)
 **Trigger:** work touching ≥3 files, or multi-step inter-dependencies (new
 feature / cross-module change). **Skip for:** single-file fixes and trivial
 changes — decompose mentally and proceed.
 
 Write the plan BEFORE implementing (`docs/PLAN.md` or appended to design docs),
 assuming the executor has zero project context. Per task block:
diff --git a/SKILL.md b/SKILL.md
index 2b0fba0..66cdc8d 100644
--- a/SKILL.md
+++ b/SKILL.md
@@ -103,17 +103,18 @@ NON-SKIPPABLE. Lane L default: TWO adversarial fresh-context reviewers
 (VERIFICATION_UPGRADES §V4). Full protocol: §A4.9.
 
 `COV-9. Baseline-GREEN before any change (Modify-Existing)` — for every
 Modify-Existing task, your narration MUST include all three of these
 literal tokens IN ORDER, on separate lines after you survey the project:
 Preflight (A10.1/21) before backup: `.gitignore`, no tracked vendor,
 budgets; RED = stop.
 ```
-git add -u && git commit --allow-empty -m "backup: before changes"
+git add -u && git add <explicit new paths> && git commit -m "chore: carry-over <previous wave> work"  # ① 前任工作先归档
+ git add -u && git commit --allow-empty -m "backup: before changes"   # ② 字面兜底，不得删除
 bash script/linux/<existing-build-or-start>.sh (or test runner) — run-once baseline
 Baseline verified GREEN — proceed  (or: Baseline has N pre-existing failures → reported to user, logged to tests/verification_log.md, awaiting decision)
 ```
 "Build passed earlier" does NOT count — EVERY
 change-wave gets its own three lines. Record the verdict as the
 FIRST entry under the task heading in `tests/verification_log.md` — the file,
 not narration, is what group 9 machine-checks. Pre-existing failures: report +
 ask (GUIDED) or ADR + proceed with failures quarantined by scope (AUTO).
@@ -185,27 +186,27 @@ and in your final answer (Class-scaled per COV-13 / §V11.3):`
   (VERIFICATION_UPGRADES); unchecked items are named, never laundered into `na`.
 - `[Verification Gate]` + `[Memory Gate]` lines — §A4.4 / A7.10.
 - **8-column completion table** — §A4.4, EXACT header order:
   `| # | Problem | Research Sources (exa MCP / Context7) | Chosen Approach & Why | Files Changed | What Changed | Verification Evidence (Screenshot / Log) | Commit |`.
   Class DOC/CONFIG: the 3-column lite table instead (`| # | Problem | What Changed & Evidence |`, §V11.6).
 - `docs-drift:` line — named drift or `none (<why>)` (§V11.5)
 - (AUTO mode) `tests/decisions.md` + `[Decisions]` line — COV-12.
 
-Skip none of these for any runtime-affecting change. Class DOC/CONFIG swap
-heavy obligations for `na (reason)` per §V11.3; say so explicitly.
+Skip none for runtime-affecting change. Class DOC/CONFIG swap heavy
+obligations for `na (reason)` per §V11.3 — say so explicitly.
 
 **Ship order (VERIFICATION_UPGRADES §V9):** code+tests green FIRST (one-line
 log entries), then evidence, then the completion output; deferred ceremony
 (memory topics · review_package · ADR prose) is assembled from the log at
 completion time. Budget pressure degrades ceremony via `[Coverage]` /
 `UNVERIFIED` / `na (reason)` — never the deliverable, never by faking.
-**Action triage (§V10):** tag each planned action `[C|E|N]` in its log line;
-N (noise) is not executed — revise it first; when evidence kills an
-assumption, rewrite the artifact that carries it (edit, don't append).
+**Action triage (§V10):** tag planned actions `[C|E|N]` in the log; N (noise)
+is not executed — revise first; when evidence kills an assumption, rewrite
+the artifact carrying it (edit, don't append).
 
 ---
 
 ## §2 ZERO: Decompose & Research — BEFORE ANY CODE ★ NON-NEGOTIABLE
 
 The VERY FIRST action after receiving a query. Do NOT read project SOURCE
 files as implementation reference (mode/config/script inventory for Step 0.1
 is allowed), determine project mode, or change anything until §2 is complete.
@@ -461,31 +462,32 @@ No mocked results · verify with captured evidence of the running system
 (screenshots/logs/DB queries per mode) · any result not matching an
 acceptance criterion = failure · Act → Capture → Verify → Fix → Log until
 ALL pass or cap=5 / stall=3× stops you (COV-7).
 
 #### A4.4 Completion output ★ NON-NEGOTIABLE
 
 The SOLE final deliverable — no "done" without this EXACT table. Full protocol:
 §A4.4 in COMPLETION_GATE.md (R1b — read BEFORE the table; any self-audit NO =
-go back). Output order: (1) 9-item self-audit + `python3 tests/assert_artifacts.py --final`
-exit 0. (2) the `[Coverage]` line (VERIFICATION_UPGRADES §V3). (3) literal
-line `[Covenant Recall] checked: all 13 covenants hold for
-this completion`. (4) `[Memory Gate] Passed: …` (or `na (reason)` per §V11.3).
-(5) the gate line — EXACT
+go back). First: 9-item self-audit + `python3 tests/assert_artifacts.py
+--final` exit 0. Output order (the ONE authoritative order —
+COMPLETION_GATE §A4.4): `[Convergence]` → `[Coverage]` → `[Memory Gate]`
+(or `na (reason)` §V11.3) → `[Decisions]` → literal `[Covenant Recall]
+checked: all 13 covenants hold for this completion` → the `[Verification
+Gate]` gate line — EXACT
 shape, both HARD-GATE tokens LITERAL, each `pass` / `na`:
 ```
 [Verification Gate] Verifier: mm-sensor [video+audio|video|image] | model-native [image] | direct-read | Lane: S/M/L | Class: DOC|CONFIG|CODE | Loop executed: yes/no/N/A | Media graded externally: N/N (video N · audio N · screenshots N) | Iterations: N | Tests executed with artifacts: yes/no | E2E depth: real-HTTP / workflow-trace / service-direct / unit-only | Script-only build/lifecycle: yes/no | Fresh-run on final tree: yes/no | Fresh-verify: pass/N/A | TDD RED evidence: yes/no/N/A | Code review: clean / N-fixed / N/A | assert_artifacts.py: pass=N/fail=0 | covenant_recall: pass/na | memory_gate: pass/na | repo-hygiene: pass/na (…) | HARD-GATE-1: NO-TEST-NO-DONE=pass/na | HARD-GATE-2: SCRIPT-ONLY=pass/na
 ```
-(6) the 8-column completion table — EXACT header order:
+→ the 8-column completion table — EXACT header order:
 ```
 | # | Problem | Research Sources (exa MCP / Context7) | Chosen Approach & Why | Files Changed | What Changed | Verification Evidence (Screenshot / Log) | Commit |
 ```
-One row per logical change; evidence = filename + what was confirmed or log
-file + key excerpt (not "tests passed"); `Commit` = short hash or `N/A`.
+One row per logical change; evidence = file + key excerpt (not "tests
+passed"); `Commit` = short hash or `N/A`.
 Class DOC/CONFIG: the 3-column lite table
 `| # | Problem | What Changed & Evidence |` (§V11.6) — ONLY with
 `Class: DOC|CONFIG` in the gate line.
 FORBIDDEN (8-column table): splitting the table · replacing columns · omitting
 `Research Sources` or `Commit` · prose/bullet substitutes.
 
 #### A4.4.1 Executable artifact assertions ★
 Run `python3 tests/assert_artifacts.py --final` before the gate line; log both:
@@ -614,19 +616,19 @@ Memory Gate (A7.10, NON-NEGOTIABLE) · promotion + migration · user-global +
 project-local merge · consolidation · retrospective.
 
 **Binding obligations from SKILL.md (not deferred):**
 - Load memory before any code change (A7 loading order) — see §3.2.
 - Write memory topic files at session end when a lesson exists; pass the
   Final Memory Gate before the completion table —
   [MEMORY_RULES.md §A7.9 / §A7.10](MEMORY_RULES.md); lesson-less tasks emit
   `- memory: na (<why>)` + `[Memory Gate] na (<why>)` (§V11.3, A7.1).
-- Output the `[Memory Gate] Passed: …` (or `na (reason)`) line immediately
-  before the completion table, AND `memory_gate: pass` (or `na` with reason)
-  in the `[Verification Gate]` line.
+- Output the `[Memory Gate] Passed: …` (or `na (reason)`) line in its order
+  slot (COMPLETION_GATE §A4.4), AND `memory_gate: pass` (or `na`) in the
+  `[Verification Gate]` line.
 - ★ Before the `[Memory Gate]` line: re-read §1 once and confirm the memory
   obligations (A7.9 write / A7.10 gate) hold for this session.
 
 ---
 
 ## PART B — Stack-Specific Patterns (Apply Only When Stack Matches)
 
 **Part B applies ONLY when the stack matches.** Default new-project stack
@@ -720,23 +722,21 @@ Full ~40-item list: COMPLETION_GATE.md §PRE-OUTPUT (R1b). Before declaring done
 - [ ] Memory topic + MEMORY.md index updated + A7.10 passed (`[Memory Gate] Passed: …` + `memory_gate: pass`; `na (<why>)` per §V11.3 when lesson-less)
 - [ ] `python3 tests/assert_artifacts.py [--class …] --final` exit 0 + `assert_artifacts.py: pass=N/fail=0` · `[Verification Gate]` + 8-column (or §V11.6 lite) table filled
 - [ ] Lane declared + eligibility holds (§V5) · `[Coverage]` line honest — no unchecked claim laundered into `na`/done (§V3)
 - [ ] Test files unmodified-or-flagged (§V2) · `python3 scripts/scan_secrets.py` (or equivalent grep) clean on the diff + `--all .` on the tree (§V7/PRE-OUTPUT)
 - [ ] Lane L or weak-oracle: `tests/fcv_report.md` exists → `Fresh-verify: pass` (§V1) · Lane L: adversarial review dispatched (§V4)
 - [ ] config from the project config file (never hardcoded) · acceptance checklist passed
 
 **If any item is unchecked, return to fix it. Do NOT output "done".**
-**State-transition permission:** once every PRE-OUTPUT checklist item
-(COMPLETION_GATE §PRE-OUTPUT, the full ~40-item list this core list
-summarizes) is checked and `assert_artifacts.py` exits 0, no further
-evidence-producing tool calls are expected — proceed through the remaining
-documented completion steps (sync/push/memory) and emit the completion
-output; never pad the transition with `echo`/narration tool calls
-(loop-guard `noop-bash`/`identical-tool-run`/opt-in `tool-frequency`, TP §A4.10).
+**State-transition permission:** once every PRE-OUTPUT item (COMPLETION_GATE
+§PRE-OUTPUT) is checked and `assert_artifacts.py` exits 0, no further
+evidence-producing calls are expected — finish the documented completion
+steps and emit the output; never pad with `echo`/narration calls (loop-guard
+`noop-bash`/`identical-tool-run`, TP §A4.10).
 
 ## Reference Files (companion files)
 
 All companions link one level deep from this file; reading them at a Read
 Contract trigger is **MANDATORY** (in full, via the Read tool); do not
 pre-load beyond the active branch. Every file ≤ 45 KB (one Read, un-truncated).
 
 - [TESTING_PROTOCOLS.md](TESTING_PROTOCOLS.md) — **R1.** §A4.1 full loop
diff --git a/scripts/assert_artifacts.py b/scripts/assert_artifacts.py
index 71e94a6..ab20b90 100644
--- a/scripts/assert_artifacts.py
+++ b/scripts/assert_artifacts.py
@@ -79,17 +79,22 @@ COVER = re.compile(
     r"\bn\s*[<≤=]\s*\d+\b|"                             # bounded sweeps
     r"tests/[\w./-]+|\S+\.(?:png|mp4|webm|wav)\b|\S+\.trace\.log\b|"  # artifact refs
     r"\bcoverage\b|\bcovered\b|\bsweep\b|\bswept\b|"
     r"全部|所有|每个|每条|逐一|逐条|覆盖|边界|用例|场景|"
     r"包括|包含|至少|至多|最多|最少|随机",
     re.I,
 )
 STRUCT_LINE = re.compile(r"^(?:#{1,6}\s|>|\|{1,2}\s*-+|\s*$)")
-EXEMPT_LINE = re.compile(r"(?:^- iter \d+ (?:PASS|FAIL):|^- Baseline verified GREEN|^- COV-\d+ skipped)")
+# G4 (W18): progress states (PARTIAL/PENDING/POST-HOC) are NOT result
+# claims — a status line never trips the claim lint. PASS/FAIL ARE result
+# claims and stay lintable (suppression: `- claim-ack: <line ref> — <reason>`,
+# Google-style suppression-with-reason; a bare ack suppresses nothing).
+EXEMPT_LINE = re.compile(r"(?:^- iter \d+ (?:PARTIAL|PENDING|POST-HOC):|^- Baseline verified GREEN|^- COV-\d+ skipped)")
+CLAIM_ACK = re.compile(r"^\s*-\s*claim-ack:[^\S\n]*(?:line[^\S\n]*|L)?(\d+)[^\S\n]*[-\u2013\u2014][^\S\n]*(\S.*)$", re.I | re.M)
 FENCE = re.compile(r"^\s{0,3}(?:```|~~~)")
 
 # --- groups 14-16: change-wave content gates (canonical spec:
 # COMPLETION_GATE.md §A4.4.1 rows 14-16) -------------------------------
 CODE_EXT = {".py", ".js", ".ts", ".tsx", ".jsx", ".mjs", ".go", ".rs",
             ".java", ".sql", ".sh"}
 SECRET_RES = [
     re.compile(r"AKIA[0-9A-Z]{16}"),                       # AWS access key id
@@ -173,30 +178,50 @@ def _unquote_git(p: str) -> str:
             i += 2
             continue
         out.extend(ch.encode("utf-8"))
         i += 1
     return out.decode("utf-8", "replace")
 
 
 def _wave_paths(root, base):
-    """Path list for the change wave — cheap preflight before `git log -p`."""
+    """(paths, deleted) for the change wave — cheap preflight before
+    `git log -p`. `deleted` = D-status paths (R3: deletion-only paths are
+    shrink and never count against the wave-size ceiling)."""
     paths = set()
+    deleted = set()
+    def _absorb(status_out):
+        for l in status_out.splitlines():
+            l = l.strip()
+            if not l:
+                continue
+            parts = l.split("\t")
+            if len(parts) >= 2 and parts[0].startswith("D"):
+                deleted.add(parts[-1])
     if base:
         rc, out = _git(root, "log", "--name-only", "--format=", f"{base}..HEAD")
+        rc_s, out_s = _git(root, "log", "--name-status", "--format=", f"{base}..HEAD")
     else:
         rc, out = _git(root, "show", "--name-only", "--format=", "HEAD")
+        rc_s, out_s = _git(root, "show", "--name-status", "--format=", "HEAD")
     if rc == 0:
         paths.update(l for l in out.splitlines() if l.strip())
+    if rc_s == 0:
+        _absorb(out_s)
     for args in (["diff", "--name-only", "HEAD"],
                  ["diff", "--cached", "--name-only"]):
         rc, out = _git(root, *args)
         if rc == 0:
             paths.update(l for l in out.splitlines() if l.strip())
-    return paths
+    for args in (["diff", "--name-status", "HEAD"],
+                 ["diff", "--cached", "--name-status"]):
+        rc, out = _git(root, *args)
+        if rc == 0:
+            _absorb(out)
+    return paths, deleted
 
 
 def wave_diff_text(root):
     """Change-wave diff: PER-COMMIT patches of newest `backup: before changes`
     commit..HEAD (a net range diff would hide intra-wave add-then-remove),
     else `git show HEAD`; plus uncommitted `git diff HEAD`. "" = no git repo.
 
     Bounded by PATH COUNT before materializing patches (2026-10-18 incident:
@@ -205,22 +230,24 @@ def wave_diff_text(root):
     global WAVE_TOO_LARGE
     key = str(root)
     if key in WAVE_CACHE:
         return WAVE_CACHE[key]
     rc, _ = _git(root, "rev-parse", "--git-dir")
     if rc != 0:
         WAVE_CACHE[key] = ""
         return ""
-    rc, sha = _git(root, "log", "--format=%H", "-1", "--fixed-strings",
-                   "--grep=backup: before changes")
-    base = sha.strip() if rc == 0 and sha.strip() else ""
-    paths = _wave_paths(root, base)
-    if len(paths) > UNTRACKED_LIMIT:
-        WAVE_TOO_LARGE = f"{len(paths)} paths > {UNTRACKED_LIMIT}"
+    base, _base_kind = wave_base(root)
+    paths, deleted = _wave_paths(root, base)
+    # R3 (W18): pure deletions are shrink, not growth — a hygiene wave that
+    # only removes files never trips the wave-size ceiling (ratchet semantics:
+    # shrinkage is always allowed); the guidance names the hygiene commit.
+    live_paths = paths - deleted
+    if len(live_paths) > UNTRACKED_LIMIT:
+        WAVE_TOO_LARGE = f"{len(live_paths)} paths > {UNTRACKED_LIMIT} ({len(deleted)} deletion-only path(s) excluded)"
         WAVE_CACHE[key] = ""
         return ""
     parts = []
     if base:
         _, d = _git(root, "log", "-p", "--format=", f"{base}..HEAD")
         parts.append(d)
     else:
         _, d = _git(root, "show", "--format=", "HEAD")
@@ -712,36 +739,89 @@ def check(ok: bool, msg: str, code: str = "", severity: str = "block"):
 
 def read(p: pathlib.Path) -> str:
     try:
         return p.read_text(encoding="utf-8")
     except (FileNotFoundError, UnicodeDecodeError):
         return ""
 
 
-def claim_without_coverage(vl: str):
+def claim_without_coverage(vl: str, span=None):
     """Return violating (line_number, line) pairs: a claim verb on a prose line
     whose own line states no coverage scope. Fenced blocks, headings, tables
-    and structured entries are exempt — see EXEMPT_LINE."""
+    and structured entries are exempt — see EXEMPT_LINE.
+
+    G4 (W18): scans ONLY the current task block (`span` = (start, end) 1-based
+    raw line numbers; None = whole text) — historical blocks are out of scope
+    (the W11 line-47 class: fixing history to satisfy a lint is log forgery),
+    and `- claim-ack: <line ref> — <reason>` licenses the referenced line when
+    a reason is stated (bare ack = no suppression)."""
+    acks = {}
+    for m in CLAIM_ACK.finditer(vl):
+        acks[int(m.group(1))] = m.group(2).strip()
     hits = []
     in_fence = False
     for i, line in enumerate(vl.splitlines(), 1):
         if FENCE.match(line):
             in_fence = not in_fence
             continue
         if in_fence:
             continue
+        if span and not (span[0] <= i <= span[1]):
+            continue
         stripped = line.strip()
         if not stripped or STRUCT_LINE.match(stripped) or EXEMPT_LINE.match(stripped):
             continue
+        if CLAIM_ACK.match(stripped):
+            continue
+        if i in acks:
+            continue
         if CLAIM.search(stripped) and not COVER.search(stripped):
             hits.append((i, stripped[:80]))
     return hits
 
 
+def last_iter_block_span(vl: str):
+    """G6/G4: (start_line, end_line) of the CURRENT (last iter-bearing) task
+    block in the RAW log — the same selection group 20 uses, with line
+    numbers so `- claim-ack: line N` / `- wave-base:` can anchor to it."""
+    lines = vl.splitlines()
+    starts = []
+    in_fence = False
+    for i, l in enumerate(lines, 1):
+        if FENCE.match(l):
+            in_fence = not in_fence
+            continue
+        if not in_fence and l.startswith("## "):
+            starts.append(i)
+    bounds = starts + [len(lines) + 1]
+    for k in range(len(starts) - 1, -1, -1):
+        a, b = bounds[k], bounds[k + 1]
+        block = "\n".join(lines[a - 1:b - 1])
+        if re.search(r"(?m)^## Task\b", block) or re.search(r"(?m)^- iter \d+ (?:PASS|FAIL)\b", block):
+            return (a, b - 1)
+    return (1, len(lines))
+
+
+def wave_base(root):
+    """G6: task-level wave anchor. The CURRENT task block's `- wave-base:
+    <sha>` wins (a doc-only/COV-9-skipped wave never mints a fresh `backup:
+    before changes` anchor, so the newest backup commit predates the task and
+    the measured wave swallows earlier waves' code). Fallback = the previous
+    behavior (newest backup commit), labeled so failures can name the fix."""
+    vl = read(root / "tests" / "verification_log.md") or ""
+    a, b = last_iter_block_span(vl)
+    block = "\n".join(vl.splitlines()[a - 1:b])
+    for m in re.finditer(r"(?m)^- wave-base:\s*([0-9a-f]{7,40})\s*$", block):
+        return m.group(1), "wave-base"
+    rc, sha = _git(root, "log", "--format=%H", "-1", "--fixed-strings",
+                   "--grep=backup: before changes")
+    return (sha.strip() if rc == 0 and sha.strip() else ""), "backup-anchor"
+
+
 def _manifest_dirs(root: pathlib.Path, names):
     """Manifest directories up to depth 3 — monorepo `services/api/` too."""
     dirs = []
     skip = {".git", ".venv", "venv", "node_modules", ".pnpm-store", "dist",
             "build", "target", "coverage", ".next", ".nuxt", "site-packages",
             "__pycache__", "ms-playwright", "playwright-report", "test-results",
             "tests", "fixtures", "examples", "vendor"}
     try:
@@ -777,16 +857,85 @@ def _ignored(root: pathlib.Path, rel: str) -> bool:
     if rc2 != 0:
         return False
     # The matching PATTERN must be committed too: an uncommitted `.gitignore`
     # edit is local-only protection (the incident can recur on a fresh clone).
     rc3, _ = _git(root, "diff", "--quiet", "HEAD", "--", src)
     return rc3 == 0
 
 
+DEBT_BASELINE = "tests/debt_baseline.json"
+
+
+def debt_baseline_read(root):
+    try:
+        return json.loads(read(root / DEBT_BASELINE) or "{}") or {}
+    except Exception:
+        return {}
+
+
+def largest_blob(root):
+    """(max reachable blob bytes, ok) — shared by the group-21 ratchet and
+    `--record-debt` (one measurement path, one number)."""
+    rc, out = _git(root, "rev-list", "--objects", "--all")
+    if rc != 0:
+        return 0, False
+    reachable = {line.split(" ", 1)[0] for line in out.splitlines() if line.strip()}
+    rc2, out2 = _git(root, "cat-file", "--batch-check=%(objectname) %(objecttype) %(objectsize)",
+                     "--batch-all-objects")
+    if rc2 != 0:
+        return 0, False
+    max_blob = 0
+    for line in out2.splitlines():
+        parts = line.split()
+        if len(parts) == 3 and parts[1] == "blob" and parts[0] in reachable:
+            try:
+                max_blob = max(max_blob, int(parts[2]))
+            except ValueError:
+                pass
+    return max_blob, True
+
+
+def record_debt(root):
+    """G3: one-shot debt recording (openchrome one-way ratchet). Creates
+    tests/debt_baseline.json from today's measurements; later runs may only
+    SHRINK/HOLD existing keys — a NEW key launders new debt and is refused.
+    Missing items stay in the baseline (advisory) until removed by hand."""
+    import datetime
+    existed = (root / DEBT_BASELINE).exists()
+    bl = debt_baseline_read(root)
+    key = "largest-blob"
+    max_blob, ok = largest_blob(root)
+    if not ok:
+        print("record-debt: cannot measure the largest blob (git failed) — nothing recorded")
+        return 1
+    if key in bl:
+        old = int(bl[key].get("recorded", 0))
+        bl[key]["recorded"] = min(old, max_blob)
+        bl[key]["date"] = datetime.date.today().isoformat()
+        print(f"record-debt: {key} updated {old} -> {bl[key]['recorded']} (shrink-only)")
+    elif existed:
+        print(f"record-debt: refusing NEW key {key!r} — a new baseline entry launders new debt "
+              f"(shrink-only ratchet; edit {DEBT_BASELINE} by hand with a reason if truly warranted)")
+        return 1
+    else:
+        bl[key] = {"key": "reachable-blob-max", "recorded": max_blob,
+                   "date": datetime.date.today().isoformat(),
+                   "reason": "pre-existing history blob (recorded once, shrink-only ratchet)"}
+        print(f"record-debt: {key} recorded {max_blob} bytes")
+    tests = root / "tests"
+    tests.mkdir(exist_ok=True)
+    tmp = str(root / DEBT_BASELINE) + ".tmp"
+    with open(tmp, "w", encoding="utf-8") as f:
+        json.dump(bl, f, indent=1, sort_keys=True)
+        f.write("\n")
+    os.replace(tmp, root / DEBT_BASELINE)
+    return 0
+
+
 def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
     """Group 21 — repository hygiene / VCS budget (COV-9 preflight, A10.1).
 
     The incident class: one `git add -A` committed a pnpm store + browser
     cache + SQL dumps (~1.3GB); a later `git rm --cached` did not shrink the
     history. This gate fails BEFORE that state becomes the baseline."""
     rc, _ = _git(root, "rev-parse", "--git-dir")
     if rc != 0:
@@ -813,38 +962,41 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
         missing = []
         for d in node_dirs:
             rel = (d / "node_modules/probe").relative_to(root).as_posix()
             if not _ignored(root, rel):
                 missing.append(rel)
         check(not missing,
               "repo-hygiene: .gitignore does not cover node_modules/ at: "
               + ", ".join(missing[:3]) + (" …" if len(missing) > 3 else "")
-              + " — `git add -A` would sweep dependencies into history")
+              + " — `git add -A` would sweep dependencies into history"
+              + " (T2: if these .gitignore files are themselves ignored, commit them with `git add -f`)")
     if pnpm_dirs:
         missing = []
         for d in pnpm_dirs:
             rel = (d / ".pnpm-store/probe").relative_to(root).as_posix()
             if not _ignored(root, rel) and not _ignored(root, ".pnpm-store/probe"):
                 missing.append(rel)
         check(not missing,
               "repo-hygiene: .gitignore does not cover .pnpm-store/ at: "
               + ", ".join(missing[:3]) + (" …" if len(missing) > 3 else "")
-              + " — the 886MB incident path")
+              + " — the 886MB incident path"
+              + " (T2: if these .gitignore files are themselves ignored, commit them with `git add -f`)")
     if py_dirs:
         missing = []
         for d in py_dirs:
             rel_venv = (d / ".venv/probe").relative_to(root).as_posix()
             rel_venv2 = (d / "venv/probe").relative_to(root).as_posix()
             if not (_ignored(root, rel_venv) or _ignored(root, rel_venv2)):
                 missing.append(rel_venv)
         check(not missing,
               "repo-hygiene: .gitignore does not cover .venv/ or venv/ at: "
               + ", ".join(missing[:3]) + (" …" if len(missing) > 3 else "")
-              + " — Python deps are not source")
+              + " — Python deps are not source"
+              + " (T2: if these .gitignore files are themselves ignored, commit them with `git add -f`)")
 
     rc, out = _git(root, "ls-files")
     if rc != 0:
         check(False, "repo-hygiene: git ls-files failed — cannot verify tracked paths (fail-closed)")
         tracked = []
     else:
         tracked = [l for l in out.splitlines() if l.strip()]
     bad = [p for p in tracked if VENDOR_RE.search(p)]
@@ -873,65 +1025,80 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
             m = re.match(r"^(?:size|size-pack):\s*(\d+)", line)
             if m:
                 size_kib += int(m.group(1))
     check(size_kib <= GIT_SIZE_FAIL_KIB,
           f"repo-hygiene: .git is {size_kib / 1024:.0f} MiB > 1 GiB — history is contaminated; run the A10.1 filter-repo runbook (Class-E, backup first)")
     if size_kib > GIT_SIZE_WARN_KIB:
         warn(f"repo-hygiene: .git is {size_kib / 1024:.0f} MiB (> 200 MiB) — schedule the A10.1 history audit", "21")
 
-    if final:
-        rc, out = _git(root, "rev-list", "--objects", "--all")
-        reachable = set()
-        if rc == 0:
-            reachable = {line.split(" ", 1)[0] for line in out.splitlines() if line.strip()}
-        rc2, out2 = _git(root, "cat-file", "--batch-check=%(objectname) %(objecttype) %(objectsize)",
-                         "--batch-all-objects")
-        max_blob = 0
-        if rc != 0 or rc2 != 0:
-            check(False, "repo-hygiene: git rev-list/cat-file failed — cannot verify the largest reachable blob (fail-closed)")
+    # G3 (W18) largest blob — ONE shared WARN/FAIL boundary at preflight AND
+    # --final ("fail at entry, not at exit"; the old entry-warn/exit-fail split
+    # misled the entry prompt), plus the one-way debt ratchet
+    # (tests/debt_baseline.json, written only by `--record-debt`):
+    #   held  (current <= recorded) → WARN `held at baseline (reason)`
+    #   grew  (current >  recorded) → FAIL (debt may shrink or hold, never grow)
+    #   unrecorded                  → FAIL above 40 MiB (with the record hint)
+    max_blob, blob_ok = largest_blob(root)
+    if not blob_ok:
+        check(False, "repo-hygiene: git rev-list/cat-file failed — cannot verify the largest reachable blob (fail-closed)")
+    else:
+        _deb = debt_baseline_read(root).get("largest-blob")
+        _mib = max_blob / 1024 / 1024
+        if _deb:
+            _rec = int(_deb.get("recorded", 0))
+            if max_blob > _rec:
+                check(False, f"repo-hygiene: largest blob {_mib:.1f} MiB GREW beyond the recorded debt baseline "
+                             f"{_rec / 1024 / 1024:.1f} MiB (tests/debt_baseline.json — {_deb.get('reason', 'no reason')}) "
+                             f"— debt may shrink or hold, never grow (A10.1 ratchet)")
+            elif max_blob > BLOB_WARN:
+                warn(f"repo-hygiene: largest blob {_mib:.1f} MiB held at baseline "
+                     f"({_deb.get('reason', 'recorded debt')}; recorded {_rec / 1024 / 1024:.1f} MiB — shrink-only)", "21")
         else:
-            for line in out2.splitlines():
-                parts = line.split()
-                if len(parts) == 3 and parts[1] == "blob" and parts[0] in reachable:
-                    try:
-                        max_blob = max(max_blob, int(parts[2]))
-                    except ValueError:
-                        pass
-        check(max_blob <= BLOB_FAIL,
-              f"repo-hygiene: largest blob {max_blob / 1024 / 1024:.1f} MiB > 40 MiB — move it to LFS/releases and rewrite history (A10.1)")
-        if max_blob > BLOB_WARN:
-            warn(f"repo-hygiene: largest blob {max_blob / 1024 / 1024:.1f} MiB (> 10 MiB) — audit before the next wave", "21")
+            check(max_blob <= BLOB_FAIL,
+                  f"repo-hygiene: largest blob {_mib:.1f} MiB > 40 MiB — move it to LFS/releases and rewrite history (A10.1); "
+                  f"pre-existing history debt: record once via `python3 tests/assert_artifacts.py --record-debt` "
+                  f"(shrink-only ratchet)")
+            if max_blob > BLOB_WARN:
+                warn(f"repo-hygiene: largest blob {_mib:.1f} MiB (> 10 MiB) — audit before the next wave "
+                     f"(or record as debt: --record-debt)", "21")
 
     check(not GIT_TIMEOUT,
           "repo-hygiene: a git call timed out — cannot fully verify the repository (fail-closed; re-run)")
     if WAVE_TOO_LARGE:
-        check(False, f"repo-hygiene: change wave too large ({WAVE_TOO_LARGE}) — split the wave before verification")
+        check(False, f"repo-hygiene: change wave too large ({WAVE_TOO_LARGE}) — split the wave before verification "
+                     f"(R3: pure deletions never count — a deletion-only wave belongs in its own hygiene commit)")
 
 
 def main():
     global PASSES
     ap = argparse.ArgumentParser()
     ap.add_argument("--existing", action="store_true", help="Modify-Existing task: skip new-project §A5 design-doc + git checks")
     ap.add_argument("--backend-only", action="store_true", help="no UI: skip PAGE_DESIGN.html and project_build.sh checks")
     ap.add_argument("--profile", default="", help="project profile: service|backend-api|web-static|cli|library — skips structurally-N/A groups (overrides tests/project_profile.json)")
     ap.add_argument("--class", dest="task_class", default="", choices=["DOC", "CONFIG", "CODE"],
                     help="COV-13 task class (§V11): DOC N/A's memory + service-lifecycle groups; CONFIG N/A's memory when the log carries `- memory: na (<why>)`. Default: auto-detect from the `- class: <X> — <basis>` first entry of the task block in tests/verification_log.md")
+    ap.add_argument("--record-debt", action="store_true",
+                    help="G3 ratchet: record today's existing-tree debt into tests/debt_baseline.json (shrink-only; new keys refused)")
     ap.add_argument("--final", action="store_true",
                     help="completion-time run (A4.4.1): additionally enforces group 19 — tests/working_note.md must be distilled+deleted (§A7.15). Mid-task / physical-gate runs omit this flag.")
     ap.add_argument("--json", action="store_true",
                     help="D4 machine-readable result: print ONLY {ok, passes, fails:[{code,severity,detail}]} on stdout (diagnostics on stderr)")
     args = ap.parse_args()
 
     def info(msg=""):
         # --json keeps stdout PURE JSON; diagnostics move to stderr
         print(msg, file=sys.stderr if args.json else sys.stdout)
 
     root = pathlib.Path(__file__).resolve().parent.parent
 
+    # G3 ratchet: recording short-circuits the checks (it IS the bootstrap).
+    if args.record_debt:
+        sys.exit(record_debt(root))
+
     # --- project profile: declarative N/A for groups that are structurally
     # impossible for this project kind (a library has no service to start).
     # A profile SKIPS a group only; it never weakens an applicable group.
     # Explicit keys in tests/project_profile.json override the preset.
     prof_name = args.profile
     prof_cfg = {}
     pf = root / "tests" / "project_profile.json"
     if pf.exists():
@@ -1074,17 +1241,19 @@ def main():
         elif _rank.get(cls, 0) < _rank.get(_derived, 0):
             # FAIL only the LENIENT direction (a code wave claiming DOC dodges
             # the class's gates); an over-strict declaration merely runs more
             # gates and is never a misreport in the harmful direction.
             group("18")
             check(False, f"task class mismatch (C1): the wave diff's file kinds derive {_derived} "
                          f"({_dsum}) but this task claims the MORE LENIENT `class: {cls}` "
                          f"({cls_basis}) — restate `- class:` honestly or move the offending "
-                         f"files out of the wave")
+                         f"files out of the wave; if the anchor predates this task (doc-only/"
+                         f"COV-9-skipped waves mint no backup commit), record `- wave-base: <sha>` "
+                         f"in the current task block to re-anchor the wave sampling (G6)")
     class_skip_memory = (cls == "DOC" and not re.search(
         r"^- iter \d+ FAIL|^- stall:|cap-hit", cur_block, re.M)) or (
         cls == "CONFIG" and bool(re.search(r"^-[ \t]*memory:[ \t]*na[ \t]*\(", cur_block, re.M | re.I)))
     class_skip_service = cls == "DOC"
     # §V11.9 DOC-asset render + exec gates — FILE-KIND triggered (every class:
     # a mixed CODE wave shipping a docx owes the same render). Assets come from
     # git --name-status + untracked (binary-safe; deletions are not deliveries).
     _asset_re = re.compile(r"\.(docx|doc|xlsx|xls|pptx|ppt|pdf|odt|ods|odp|rtf|odg|epub|mht|docm|xlsm|pptm)$", re.I)
@@ -1425,17 +1594,18 @@ def main():
             d = m.group(1).strip()
             if len(d) < 10 or re.fullmatch(r"(?i)[-?]*|none|n/?a|idk|unknown|tbd", d):
                 check(False,
                       f"verification_log.md line {i}: FAIL diagnosis is a placeholder — one falsifiable clause required (A4.1 Step 4 log lint)")
 
     # 13) claim-without-coverage — a verification claim must state what it covered
     group("13")
     #     (A4.4 Gate Function — "verified" without a stated scope is not a result)
-    for i, snippet in claim_without_coverage(vl):
+    _g4_span = last_iter_block_span(vl)  # G4: current task block only
+    for i, snippet in claim_without_coverage(vl, _g4_span):
         check(False,
               f"verification_log.md line {i}: claim without stated coverage — {snippet!r} (A4.4 claim rule)")
 
     # 14) secret scan — the change-wave diff / untracked files must not ADD
     group("14")
     #     credential-looking lines (.md warn-only; placeholder-marked exempt)
     s14_fails, s14_warns = secret_scan(root, cur_block)
     for w in s14_warns:
@@ -1512,16 +1682,27 @@ def main():
     if args.final and not _man_p.exists():
         # unconditional: --final IS the sealing moment (missing != success)
         # — the bootstrap exemption never reaches completion.
         _cited_media = re.findall(r"tests/(\S+\.(?:png|webm|wav|mp4|mp3))", vl, re.I)
         if _cited_media:
             check(False, f"cited media evidence is not sealed (C3) - run `python3 scripts/evidence_seal.py` "
                          f"(writes tests/evidence_manifest.json; {len(set(_cited_media))} file(s) cited)")
 
+    # 15c) G5 (W18): suspected hand-typed machine values — a real sha is
+    # exactly 64 hex; 60-63 or 65+ hex tokens are almost always copy errors
+    # (W12 wrote a 63-char sha into the log and an adversarial review caught
+    # it). Advisory by design; the fix is the recording tool (single write
+    # entry — never retype machine values).
+    group("15c")
+    _bad_sha = re.search(r"(?<![0-9a-f])([0-9a-f]{60,63}|[0-9a-f]{65,})(?![0-9a-f])", vl)
+    if _bad_sha:
+        warn(f"verification_log.md: suspected hand-typed sha ({len(_bad_sha.group(1))} hex chars; a real sha is 64) "
+             f"— copy machine values, never retype (scripts/record_evidence.sh --note)", "15c")
+
     # 16) risk-tier — risk-tier code paths require the A4.9 review package
     group("16")
     for f in risk_tier(root):
         check(False, f)
 
     # 19) working-note lifecycle (--final only) — the task working memory is a
     group("19")
     #     scratch artifact: distilled into memory/ (A7.9) and deleted BEFORE
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index 5b46c03..c73ef13 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -1510,24 +1510,56 @@ async function tryWrite(plugin, root, relPath, sessionId) {
   )
   // The session starts a NEW task per protocol: Step 1 rewrites the
   // acceptance criteria (tests/ is writable under the latch). The 5ms gap
   // models a real model-turn boundary: same-millisecond rewrites are a
   // designed conservative boundary (floor(mtime) > latch.ts is strict, so
   // a same-ms rewrite resolves to "no release" — teeth win the tie).
   await new Promise((r) => setTimeout(r, 5))
   write(root, "tests/acceptance.md", "wave2 criteria — new task begins\n")
+  await tryWrite(plugin, root, "tests/acceptance.md", "ses_t29") // D-W18-6: the rewrite must be ATTRIBUTED (hook-observed) to arm the release
   const allowed = (await tryWrite(plugin, root, "src/b.ts", "ses_t29")) === true
   const st25 = JSON.parse(readFileSync(path.join(root, ".vibeweaver", "audit-state.json"), "utf8")).roots[root]
   const rel = (st25.redReleases || []).find((r) => r.reason === "new-task")
   rec(
     "T29b post-latch acceptance rewrite releases the latch in-session (journal: new-task)",
     allowed && st25.red == null && !!rel,
     allowed ? (rel ? `released, journaled by ${rel.by}` : "released but journal MISSING") : "deadlocked: " + JSON.stringify(st25.red)
   )
+
+  // D-W18-6 PoC regressions: neither a FOREIGN session's acceptance write
+  // nor a hook-less (bash-style) touch may arm the latching session's
+  // release — the two-step variant of the D3 subagent bypass.
+  const rootF = newFixture("t29-newtask-foreign")
+  write(rootF, "tests/verification_log.md", "placeholder — no iter entries\n")
+  write(rootF, "tests/acceptance.md", "wave1 criteria\n")
+  const pluginF = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: rootF })
+  await latchRed(pluginF, "ses_t29f", rootF)
+  await new Promise((r) => setTimeout(r, 5))
+  write(rootF, "tests/acceptance.md", "wave2 criteria (FOREIGN writer)\n")
+  await tryWrite(pluginF, rootF, "tests/acceptance.md", "ses_FOREIGN") // foreign session arms nothing
+  const foreignBlocked = await tryWrite(pluginF, rootF, "src/b.ts", "ses_t29f")
+  rec(
+    "T29c a FOREIGN acceptance write never arms the owner's new-task release (D3 bypass closed)",
+    typeof foreignBlocked === "string" && /GATE-BLOCKED/.test(foreignBlocked),
+    foreignBlocked === true ? "BYPASS REOPENED — foreign write unlocked the latch" : "still blocked"
+  )
+  const rootB = newFixture("t29-newtask-bash")
+  write(rootB, "tests/verification_log.md", "placeholder — no iter entries\n")
+  write(rootB, "tests/acceptance.md", "wave1 criteria\n")
+  const pluginB = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: rootB })
+  await latchRed(pluginB, "ses_t29b", rootB)
+  await new Promise((r) => setTimeout(r, 5))
+  write(rootB, "tests/acceptance.md", "wave2 criteria (bash touch — no hook)\n") // never observed
+  const bashBlocked = await tryWrite(pluginB, rootB, "src/b.ts", "ses_t29b")
+  rec(
+    "T29d a hook-less (bash-style) acceptance touch never arms the release",
+    typeof bashBlocked === "string" && /GATE-BLOCKED/.test(bashBlocked),
+    bashBlocked === true ? "BYPASS REOPENED — mtime-only key still live" : "still blocked"
+  )
 }
 
 // ---- T30: same-signature final re-audits never refresh/resurrect ----
 {
   const root = newFixture("t30-samesig")
   write(root, "tests/verification_log.md", "placeholder — no iter entries\n")
   const plugin = await VibeweaverAudit({ client: { app: { log: async () => {} } }, directory: root })
   const emit = (type, props) => plugin.event({ event: { type, properties: props } })
@@ -1580,16 +1612,17 @@ async function tryWrite(plugin, root, relPath, sessionId) {
   // wave1 completes (badly) -> final RED latch.
   await latchRed(plugin, "ses_t31", root)
   const blocked1 = await tryWrite(plugin, root, "src/conv.ts", "ses_t31")
   rec("T31 wave1 latch blocks the next wave's source write", typeof blocked1 === "string" && /GATE-BLOCKED/.test(blocked1), blocked1 === true ? "TEETH LOST" : "blocked")
   // wave2 starts per protocol: fresh acceptance.md (real-turn gap, see T29b),
   // then the evidence wave.
   await new Promise((r) => setTimeout(r, 5))
   write(root, "tests/acceptance.md", "wave2 criteria\n")
+  await tryWrite(plugin, root, "tests/acceptance.md", "ses_t31") // D-W18-6 attribution arm
   const allowed = (await tryWrite(plugin, root, "src/conv.ts", "ses_t31")) === true
   rec("T31 wave2 new-task key opens the source-write path in-session", allowed, allowed ? "DOC->CODE unblocked without takeover" : "deadlocked: " + blocked1)
   // wave2 lands better evidence (A1/A2 clear) and re-emits the gate line:
   // the signature CHANGES, so the final audit must honestly re-latch.
   write(root, "tests/verification_log.md", "- iter 1 PASS: wave2 fix landed (evidence: tests/x.log)\n")
   await emit("message.part.updated", { sessionID: "ses_t31", part: { id: "t2", type: "text", text: "[Verification Gate] Verifier: direct read | Loop executed: yes | Iterations: 1 | assert_artifacts.py: pass=13/fail=0 | covenant_recall: pass | memory_gate: pass | HARD-GATE-1: NO-TEST-NO-DONE=pass | HARD-GATE-2: SCRIPT-ONLY=pass" } })
   await emit("session.idle", { sessionID: "ses_t31" })
   const st27 = JSON.parse(readFileSync(path.join(root, ".vibeweaver", "audit-state.json"), "utf8")).roots[root]
@@ -1634,16 +1667,17 @@ async function tryWrite(plugin, root, relPath, sessionId) {
   const emit = (type, props) => plugin.event({ event: { type, properties: props } })
   // A latches; new-task key releases; then A emits a NEW gate line (a fresh
   // completion claim — closer to the buffer tail than the latched marker)
   // and fails again with the SAME signature. The teeth must re-arm at the
   // new claim: same-sig suppression only covers re-audits of the SAME claim.
   await latchRed(plugin, "ses_t28c", root)
   await new Promise((r) => setTimeout(r, 5))
   write(root, "tests/acceptance.md", "wave2 criteria\n")
+  await tryWrite(plugin, root, "tests/acceptance.md", "ses_t28c") // D-W18-6 attribution arm
   const open = (await tryWrite(plugin, root, "src/w2.ts", "ses_t28c")) === true
   await emit("message.part.updated", { sessionID: "ses_t28c", part: { id: "t2", type: "text", text: "[Verification Gate] Verifier: mm-sensor [image] | Loop executed: yes | Iterations: 2 | assert_artifacts.py: pass=13/fail=0 | covenant_recall: pass | memory_gate: pass | HARD-GATE-1: NO-TEST-NO-DONE=pass | HARD-GATE-2: SCRIPT-ONLY=pass" } })
   await emit("session.idle", { sessionID: "ses_t28c" })
   const st28c = JSON.parse(readFileSync(path.join(root, ".vibeweaver", "audit-state.json"), "utf8")).roots[root]
   const blocked = await tryWrite(plugin, root, "src/w3.ts", "ses_t28c")
   rec(
     "T32b new-task release re-arms the teeth at the NEXT completion claim (same signature)",
     open && !!st28c.red && typeof blocked === "string" && /GATE-BLOCKED/.test(blocked),
@@ -4071,16 +4105,47 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   const oldShadows = ["§A1.", "§A5.", "§A6.", "§A8.", "§A9.", "§A10.", "§A11.", "§A12."]
   const shadowLeft = oldShadows.filter((h) => appHead.includes(h))
   rec("T39 §A8 is uniquely communication; APPENDIX old shadow headings are gone",
     /§A8\. Communication/.test(engHead) && shadowLeft.length === 0,
     `eng=${/§A8\. Communication/.test(engHead)} shadows=${shadowLeft.join(",") || "none"}`)
   rec("T39 plan template hangs under C3 (no bare §A7 template heading)",
     /C3 Plan Template/.test(appHead) && !/§A7\. Large-Task/.test(appHead),
     appHead.split("\n").filter((l) => /C3|§A7/.test(l)).join(" | "))
+  // D1 (W18 P2): the completion output order has exactly ONE normative
+  // position — the canonical sequence lives in COMPLETION_GATE §A4.4 and is
+  // referenced from SKILL.md. W12 juggled three competing orders; a second
+  // ordering claim anywhere in the payload is the same trap returning.
+  const SEQ = ["[Convergence]", "[Coverage]", "[Memory Gate]", "[Decisions]", "[Covenant Recall]", "[Verification Gate]"]
+  const spanHasOrder = (t, startPat, endTok) => {
+    const a = t.search(startPat)
+    const b = t.indexOf(endTok, a + 1)
+    if (a < 0 || b < 0) return false
+    const span = t.slice(a, b)
+    let prev = -1
+    for (const tok of SEQ) {
+      const i = span.indexOf(tok)
+      if (i < 0 || i <= prev) return false
+      prev = i
+    }
+    return true
+  }
+  const orderWhere = []
+  const secondOrder = []
+  for (const f of payloadMds) {
+    const t = readFileSync(path.join(root39, f), "utf8")
+    if (spanHasOrder(t, /Output order/, "completion table") || spanHasOrder(t, /Output order/, "gate line")) orderWhere.push(f)
+    const flat = t.replace(/\n/g, " ")
+    if (/\[Memory Gate\][^\n]{0,96}immediately before the completion table/.test(flat)) secondOrder.push(f + ":MemoryGate-immediately-before-table")
+    if (/\[Decisions\][^\n]{0,96}immediately before the completion table/.test(flat)) secondOrder.push(f + ":Decisions-immediately-before-table")
+    if (/Output order: \(1\)/.test(t)) secondOrder.push(f + ":numbered-output-order")
+  }
+  rec("T39 completion output order is unique (D1: one normative position)",
+    orderWhere.includes("COMPLETION_GATE.md") && orderWhere.includes("SKILL.md") && secondOrder.length === 0,
+    `order-in=${orderWhere.join(",") || "none"} second=${secondOrder.join(",") || "none"}`)
 }
 
 // ---------- T40/T41 — effectiveness guards for the SIGTRAP hardening ----------
 {
   // T40: oversized tool inputs keep a deterministic sampled identity — an
   // identical big-args storm must still trip identical-tool-run (F10
   // refinement: a truncated identity breaks runs, a fingerprint does not).
   const root40 = newFixture("t40-bigargs")
diff --git a/scripts/evidence_seal.py b/scripts/evidence_seal.py
index d52d5f0..a6dfba4 100644
--- a/scripts/evidence_seal.py
+++ b/scripts/evidence_seal.py
@@ -27,16 +27,21 @@ import json
 import os
 import pathlib
 import re
 import subprocess
 import sys
 
 MEDIA_RE = re.compile(r"tests/(\S+\.(?:png|webm|wav|mp4|mp3))")
 TRACE_RE = re.compile(r"tests/(workflows/\S+?\.trace\.log)")
+# G5 (W18): non-web evidence (CLI/library task logs, bench reports, captured
+# JSON) is bound too — the seal's tamper promise must not be web-only. Cited
+# `tests/**/*.log|json|md` join the manifest under the cli/library profile
+# (SLSA/in-toto: a subject digest binds ANY artifact type).
+EVIDENCE_RE = re.compile(r"tests/(\S+\.(?:log|json|md))")
 TEST_CHANGE_RE = re.compile(r"(\S+\.(?:py|js|mjs|ts|tsx|jsx|go|rs))")
 # code fingerprint inputs — SHARED CONTRACT with scripts/assert_artifacts.py
 # (identical ext set AND identical file-set derivation; review R-I2 found the
 # divergence red-locked group 15b after a clean seal).
 FINGERPRINT_EXT = {".py", ".js", ".ts", ".tsx", ".jsx", ".mjs", ".go", ".rs",
                  ".java", ".sql", ".c", ".cc", ".cpp", ".h", ".hpp", ".kt",
                  ".swift", ".php", ".rb", ".cs", ".sh", ".bash", ".bat",
                  ".ps1", ".toml", ".yaml", ".yml", ".json", ".ini", ".cfg",
@@ -146,18 +151,29 @@ def main():
     args = ap.parse_args()
     root = pathlib.Path(".").resolve()
     tests = root / "tests"
     log = (tests / "verification_log.md").read_text(errors="replace") if (tests / "verification_log.md").exists() else ""
     acc = (tests / "acceptance.md").read_text(errors="replace") if (tests / "acceptance.md").exists() else ""
 
     # regex groups capture the path AFTER `tests/` — keys are always
     # repo-relative `tests/...` (assert group 15b resolves them from root)
+    _prof = {}
+    _pf = tests / "project_profile.json"
+    if _pf.exists():
+        try:
+            _prof = json.loads(_pf.read_text(errors="replace")) or {}
+        except Exception:
+            _prof = {}
+    _prof_name = str(_prof.get("profile") or _prof.get("kind") or "")
     cited = sorted(set("tests/" + r for r in MEDIA_RE.findall(log + "\n" + acc)) |
                    set("tests/" + r for r in TRACE_RE.findall(log + "\n" + acc)))
+    if _prof_name in ("cli", "library"):
+        cited = sorted(set(cited) |
+                       set("tests/" + r for r in EVIDENCE_RE.findall(log + "\n" + acc)))
     files = {}
     for rel in cited:
         p = root / rel
         if p.is_file() and p.stat().st_size > 0:
             files[rel] = {"sha256": sha256_file(p), "size": p.stat().st_size}
 
     manifest = {"version": 1, "files": files, "code_fingerprint": code_fingerprint(root)}
     baseline_new = test_files(root)
diff --git a/tests/assert_artifacts.py b/tests/assert_artifacts.py
index 71e94a6..ab20b90 100644
--- a/tests/assert_artifacts.py
+++ b/tests/assert_artifacts.py
@@ -79,17 +79,22 @@ COVER = re.compile(
     r"\bn\s*[<≤=]\s*\d+\b|"                             # bounded sweeps
     r"tests/[\w./-]+|\S+\.(?:png|mp4|webm|wav)\b|\S+\.trace\.log\b|"  # artifact refs
     r"\bcoverage\b|\bcovered\b|\bsweep\b|\bswept\b|"
     r"全部|所有|每个|每条|逐一|逐条|覆盖|边界|用例|场景|"
     r"包括|包含|至少|至多|最多|最少|随机",
     re.I,
 )
 STRUCT_LINE = re.compile(r"^(?:#{1,6}\s|>|\|{1,2}\s*-+|\s*$)")
-EXEMPT_LINE = re.compile(r"(?:^- iter \d+ (?:PASS|FAIL):|^- Baseline verified GREEN|^- COV-\d+ skipped)")
+# G4 (W18): progress states (PARTIAL/PENDING/POST-HOC) are NOT result
+# claims — a status line never trips the claim lint. PASS/FAIL ARE result
+# claims and stay lintable (suppression: `- claim-ack: <line ref> — <reason>`,
+# Google-style suppression-with-reason; a bare ack suppresses nothing).
+EXEMPT_LINE = re.compile(r"(?:^- iter \d+ (?:PARTIAL|PENDING|POST-HOC):|^- Baseline verified GREEN|^- COV-\d+ skipped)")
+CLAIM_ACK = re.compile(r"^\s*-\s*claim-ack:[^\S\n]*(?:line[^\S\n]*|L)?(\d+)[^\S\n]*[-\u2013\u2014][^\S\n]*(\S.*)$", re.I | re.M)
 FENCE = re.compile(r"^\s{0,3}(?:```|~~~)")
 
 # --- groups 14-16: change-wave content gates (canonical spec:
 # COMPLETION_GATE.md §A4.4.1 rows 14-16) -------------------------------
 CODE_EXT = {".py", ".js", ".ts", ".tsx", ".jsx", ".mjs", ".go", ".rs",
             ".java", ".sql", ".sh"}
 SECRET_RES = [
     re.compile(r"AKIA[0-9A-Z]{16}"),                       # AWS access key id
@@ -173,30 +178,50 @@ def _unquote_git(p: str) -> str:
             i += 2
             continue
         out.extend(ch.encode("utf-8"))
         i += 1
     return out.decode("utf-8", "replace")
 
 
 def _wave_paths(root, base):
-    """Path list for the change wave — cheap preflight before `git log -p`."""
+    """(paths, deleted) for the change wave — cheap preflight before
+    `git log -p`. `deleted` = D-status paths (R3: deletion-only paths are
+    shrink and never count against the wave-size ceiling)."""
     paths = set()
+    deleted = set()
+    def _absorb(status_out):
+        for l in status_out.splitlines():
+            l = l.strip()
+            if not l:
+                continue
+            parts = l.split("\t")
+            if len(parts) >= 2 and parts[0].startswith("D"):
+                deleted.add(parts[-1])
     if base:
         rc, out = _git(root, "log", "--name-only", "--format=", f"{base}..HEAD")
+        rc_s, out_s = _git(root, "log", "--name-status", "--format=", f"{base}..HEAD")
     else:
         rc, out = _git(root, "show", "--name-only", "--format=", "HEAD")
+        rc_s, out_s = _git(root, "show", "--name-status", "--format=", "HEAD")
     if rc == 0:
         paths.update(l for l in out.splitlines() if l.strip())
+    if rc_s == 0:
+        _absorb(out_s)
     for args in (["diff", "--name-only", "HEAD"],
                  ["diff", "--cached", "--name-only"]):
         rc, out = _git(root, *args)
         if rc == 0:
             paths.update(l for l in out.splitlines() if l.strip())
-    return paths
+    for args in (["diff", "--name-status", "HEAD"],
+                 ["diff", "--cached", "--name-status"]):
+        rc, out = _git(root, *args)
+        if rc == 0:
+            _absorb(out)
+    return paths, deleted
 
 
 def wave_diff_text(root):
     """Change-wave diff: PER-COMMIT patches of newest `backup: before changes`
     commit..HEAD (a net range diff would hide intra-wave add-then-remove),
     else `git show HEAD`; plus uncommitted `git diff HEAD`. "" = no git repo.
 
     Bounded by PATH COUNT before materializing patches (2026-10-18 incident:
@@ -205,22 +230,24 @@ def wave_diff_text(root):
     global WAVE_TOO_LARGE
     key = str(root)
     if key in WAVE_CACHE:
         return WAVE_CACHE[key]
     rc, _ = _git(root, "rev-parse", "--git-dir")
     if rc != 0:
         WAVE_CACHE[key] = ""
         return ""
-    rc, sha = _git(root, "log", "--format=%H", "-1", "--fixed-strings",
-                   "--grep=backup: before changes")
-    base = sha.strip() if rc == 0 and sha.strip() else ""
-    paths = _wave_paths(root, base)
-    if len(paths) > UNTRACKED_LIMIT:
-        WAVE_TOO_LARGE = f"{len(paths)} paths > {UNTRACKED_LIMIT}"
+    base, _base_kind = wave_base(root)
+    paths, deleted = _wave_paths(root, base)
+    # R3 (W18): pure deletions are shrink, not growth — a hygiene wave that
+    # only removes files never trips the wave-size ceiling (ratchet semantics:
+    # shrinkage is always allowed); the guidance names the hygiene commit.
+    live_paths = paths - deleted
+    if len(live_paths) > UNTRACKED_LIMIT:
+        WAVE_TOO_LARGE = f"{len(live_paths)} paths > {UNTRACKED_LIMIT} ({len(deleted)} deletion-only path(s) excluded)"
         WAVE_CACHE[key] = ""
         return ""
     parts = []
     if base:
         _, d = _git(root, "log", "-p", "--format=", f"{base}..HEAD")
         parts.append(d)
     else:
         _, d = _git(root, "show", "--format=", "HEAD")
@@ -712,36 +739,89 @@ def check(ok: bool, msg: str, code: str = "", severity: str = "block"):
 
 def read(p: pathlib.Path) -> str:
     try:
         return p.read_text(encoding="utf-8")
     except (FileNotFoundError, UnicodeDecodeError):
         return ""
 
 
-def claim_without_coverage(vl: str):
+def claim_without_coverage(vl: str, span=None):
     """Return violating (line_number, line) pairs: a claim verb on a prose line
     whose own line states no coverage scope. Fenced blocks, headings, tables
-    and structured entries are exempt — see EXEMPT_LINE."""
+    and structured entries are exempt — see EXEMPT_LINE.
+
+    G4 (W18): scans ONLY the current task block (`span` = (start, end) 1-based
+    raw line numbers; None = whole text) — historical blocks are out of scope
+    (the W11 line-47 class: fixing history to satisfy a lint is log forgery),
+    and `- claim-ack: <line ref> — <reason>` licenses the referenced line when
+    a reason is stated (bare ack = no suppression)."""
+    acks = {}
+    for m in CLAIM_ACK.finditer(vl):
+        acks[int(m.group(1))] = m.group(2).strip()
     hits = []
     in_fence = False
     for i, line in enumerate(vl.splitlines(), 1):
         if FENCE.match(line):
             in_fence = not in_fence
             continue
         if in_fence:
             continue
+        if span and not (span[0] <= i <= span[1]):
+            continue
         stripped = line.strip()
         if not stripped or STRUCT_LINE.match(stripped) or EXEMPT_LINE.match(stripped):
             continue
+        if CLAIM_ACK.match(stripped):
+            continue
+        if i in acks:
+            continue
         if CLAIM.search(stripped) and not COVER.search(stripped):
             hits.append((i, stripped[:80]))
     return hits
 
 
+def last_iter_block_span(vl: str):
+    """G6/G4: (start_line, end_line) of the CURRENT (last iter-bearing) task
+    block in the RAW log — the same selection group 20 uses, with line
+    numbers so `- claim-ack: line N` / `- wave-base:` can anchor to it."""
+    lines = vl.splitlines()
+    starts = []
+    in_fence = False
+    for i, l in enumerate(lines, 1):
+        if FENCE.match(l):
+            in_fence = not in_fence
+            continue
+        if not in_fence and l.startswith("## "):
+            starts.append(i)
+    bounds = starts + [len(lines) + 1]
+    for k in range(len(starts) - 1, -1, -1):
+        a, b = bounds[k], bounds[k + 1]
+        block = "\n".join(lines[a - 1:b - 1])
+        if re.search(r"(?m)^## Task\b", block) or re.search(r"(?m)^- iter \d+ (?:PASS|FAIL)\b", block):
+            return (a, b - 1)
+    return (1, len(lines))
+
+
+def wave_base(root):
+    """G6: task-level wave anchor. The CURRENT task block's `- wave-base:
+    <sha>` wins (a doc-only/COV-9-skipped wave never mints a fresh `backup:
+    before changes` anchor, so the newest backup commit predates the task and
+    the measured wave swallows earlier waves' code). Fallback = the previous
+    behavior (newest backup commit), labeled so failures can name the fix."""
+    vl = read(root / "tests" / "verification_log.md") or ""
+    a, b = last_iter_block_span(vl)
+    block = "\n".join(vl.splitlines()[a - 1:b])
+    for m in re.finditer(r"(?m)^- wave-base:\s*([0-9a-f]{7,40})\s*$", block):
+        return m.group(1), "wave-base"
+    rc, sha = _git(root, "log", "--format=%H", "-1", "--fixed-strings",
+                   "--grep=backup: before changes")
+    return (sha.strip() if rc == 0 and sha.strip() else ""), "backup-anchor"
+
+
 def _manifest_dirs(root: pathlib.Path, names):
     """Manifest directories up to depth 3 — monorepo `services/api/` too."""
     dirs = []
     skip = {".git", ".venv", "venv", "node_modules", ".pnpm-store", "dist",
             "build", "target", "coverage", ".next", ".nuxt", "site-packages",
             "__pycache__", "ms-playwright", "playwright-report", "test-results",
             "tests", "fixtures", "examples", "vendor"}
     try:
@@ -777,16 +857,85 @@ def _ignored(root: pathlib.Path, rel: str) -> bool:
     if rc2 != 0:
         return False
     # The matching PATTERN must be committed too: an uncommitted `.gitignore`
     # edit is local-only protection (the incident can recur on a fresh clone).
     rc3, _ = _git(root, "diff", "--quiet", "HEAD", "--", src)
     return rc3 == 0
 
 
+DEBT_BASELINE = "tests/debt_baseline.json"
+
+
+def debt_baseline_read(root):
+    try:
+        return json.loads(read(root / DEBT_BASELINE) or "{}") or {}
+    except Exception:
+        return {}
+
+
+def largest_blob(root):
+    """(max reachable blob bytes, ok) — shared by the group-21 ratchet and
+    `--record-debt` (one measurement path, one number)."""
+    rc, out = _git(root, "rev-list", "--objects", "--all")
+    if rc != 0:
+        return 0, False
+    reachable = {line.split(" ", 1)[0] for line in out.splitlines() if line.strip()}
+    rc2, out2 = _git(root, "cat-file", "--batch-check=%(objectname) %(objecttype) %(objectsize)",
+                     "--batch-all-objects")
+    if rc2 != 0:
+        return 0, False
+    max_blob = 0
+    for line in out2.splitlines():
+        parts = line.split()
+        if len(parts) == 3 and parts[1] == "blob" and parts[0] in reachable:
+            try:
+                max_blob = max(max_blob, int(parts[2]))
+            except ValueError:
+                pass
+    return max_blob, True
+
+
+def record_debt(root):
+    """G3: one-shot debt recording (openchrome one-way ratchet). Creates
+    tests/debt_baseline.json from today's measurements; later runs may only
+    SHRINK/HOLD existing keys — a NEW key launders new debt and is refused.
+    Missing items stay in the baseline (advisory) until removed by hand."""
+    import datetime
+    existed = (root / DEBT_BASELINE).exists()
+    bl = debt_baseline_read(root)
+    key = "largest-blob"
+    max_blob, ok = largest_blob(root)
+    if not ok:
+        print("record-debt: cannot measure the largest blob (git failed) — nothing recorded")
+        return 1
+    if key in bl:
+        old = int(bl[key].get("recorded", 0))
+        bl[key]["recorded"] = min(old, max_blob)
+        bl[key]["date"] = datetime.date.today().isoformat()
+        print(f"record-debt: {key} updated {old} -> {bl[key]['recorded']} (shrink-only)")
+    elif existed:
+        print(f"record-debt: refusing NEW key {key!r} — a new baseline entry launders new debt "
+              f"(shrink-only ratchet; edit {DEBT_BASELINE} by hand with a reason if truly warranted)")
+        return 1
+    else:
+        bl[key] = {"key": "reachable-blob-max", "recorded": max_blob,
+                   "date": datetime.date.today().isoformat(),
+                   "reason": "pre-existing history blob (recorded once, shrink-only ratchet)"}
+        print(f"record-debt: {key} recorded {max_blob} bytes")
+    tests = root / "tests"
+    tests.mkdir(exist_ok=True)
+    tmp = str(root / DEBT_BASELINE) + ".tmp"
+    with open(tmp, "w", encoding="utf-8") as f:
+        json.dump(bl, f, indent=1, sort_keys=True)
+        f.write("\n")
+    os.replace(tmp, root / DEBT_BASELINE)
+    return 0
+
+
 def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
     """Group 21 — repository hygiene / VCS budget (COV-9 preflight, A10.1).
 
     The incident class: one `git add -A` committed a pnpm store + browser
     cache + SQL dumps (~1.3GB); a later `git rm --cached` did not shrink the
     history. This gate fails BEFORE that state becomes the baseline."""
     rc, _ = _git(root, "rev-parse", "--git-dir")
     if rc != 0:
@@ -813,38 +962,41 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
         missing = []
         for d in node_dirs:
             rel = (d / "node_modules/probe").relative_to(root).as_posix()
             if not _ignored(root, rel):
                 missing.append(rel)
         check(not missing,
               "repo-hygiene: .gitignore does not cover node_modules/ at: "
               + ", ".join(missing[:3]) + (" …" if len(missing) > 3 else "")
-              + " — `git add -A` would sweep dependencies into history")
+              + " — `git add -A` would sweep dependencies into history"
+              + " (T2: if these .gitignore files are themselves ignored, commit them with `git add -f`)")
     if pnpm_dirs:
         missing = []
         for d in pnpm_dirs:
             rel = (d / ".pnpm-store/probe").relative_to(root).as_posix()
             if not _ignored(root, rel) and not _ignored(root, ".pnpm-store/probe"):
                 missing.append(rel)
         check(not missing,
               "repo-hygiene: .gitignore does not cover .pnpm-store/ at: "
               + ", ".join(missing[:3]) + (" …" if len(missing) > 3 else "")
-              + " — the 886MB incident path")
+              + " — the 886MB incident path"
+              + " (T2: if these .gitignore files are themselves ignored, commit them with `git add -f`)")
     if py_dirs:
         missing = []
         for d in py_dirs:
             rel_venv = (d / ".venv/probe").relative_to(root).as_posix()
             rel_venv2 = (d / "venv/probe").relative_to(root).as_posix()
             if not (_ignored(root, rel_venv) or _ignored(root, rel_venv2)):
                 missing.append(rel_venv)
         check(not missing,
               "repo-hygiene: .gitignore does not cover .venv/ or venv/ at: "
               + ", ".join(missing[:3]) + (" …" if len(missing) > 3 else "")
-              + " — Python deps are not source")
+              + " — Python deps are not source"
+              + " (T2: if these .gitignore files are themselves ignored, commit them with `git add -f`)")
 
     rc, out = _git(root, "ls-files")
     if rc != 0:
         check(False, "repo-hygiene: git ls-files failed — cannot verify tracked paths (fail-closed)")
         tracked = []
     else:
         tracked = [l for l in out.splitlines() if l.strip()]
     bad = [p for p in tracked if VENDOR_RE.search(p)]
@@ -873,65 +1025,80 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
             m = re.match(r"^(?:size|size-pack):\s*(\d+)", line)
             if m:
                 size_kib += int(m.group(1))
     check(size_kib <= GIT_SIZE_FAIL_KIB,
           f"repo-hygiene: .git is {size_kib / 1024:.0f} MiB > 1 GiB — history is contaminated; run the A10.1 filter-repo runbook (Class-E, backup first)")
     if size_kib > GIT_SIZE_WARN_KIB:
         warn(f"repo-hygiene: .git is {size_kib / 1024:.0f} MiB (> 200 MiB) — schedule the A10.1 history audit", "21")
 
-    if final:
-        rc, out = _git(root, "rev-list", "--objects", "--all")
-        reachable = set()
-        if rc == 0:
-            reachable = {line.split(" ", 1)[0] for line in out.splitlines() if line.strip()}
-        rc2, out2 = _git(root, "cat-file", "--batch-check=%(objectname) %(objecttype) %(objectsize)",
-                         "--batch-all-objects")
-        max_blob = 0
-        if rc != 0 or rc2 != 0:
-            check(False, "repo-hygiene: git rev-list/cat-file failed — cannot verify the largest reachable blob (fail-closed)")
+    # G3 (W18) largest blob — ONE shared WARN/FAIL boundary at preflight AND
+    # --final ("fail at entry, not at exit"; the old entry-warn/exit-fail split
+    # misled the entry prompt), plus the one-way debt ratchet
+    # (tests/debt_baseline.json, written only by `--record-debt`):
+    #   held  (current <= recorded) → WARN `held at baseline (reason)`
+    #   grew  (current >  recorded) → FAIL (debt may shrink or hold, never grow)
+    #   unrecorded                  → FAIL above 40 MiB (with the record hint)
+    max_blob, blob_ok = largest_blob(root)
+    if not blob_ok:
+        check(False, "repo-hygiene: git rev-list/cat-file failed — cannot verify the largest reachable blob (fail-closed)")
+    else:
+        _deb = debt_baseline_read(root).get("largest-blob")
+        _mib = max_blob / 1024 / 1024
+        if _deb:
+            _rec = int(_deb.get("recorded", 0))
+            if max_blob > _rec:
+                check(False, f"repo-hygiene: largest blob {_mib:.1f} MiB GREW beyond the recorded debt baseline "
+                             f"{_rec / 1024 / 1024:.1f} MiB (tests/debt_baseline.json — {_deb.get('reason', 'no reason')}) "
+                             f"— debt may shrink or hold, never grow (A10.1 ratchet)")
+            elif max_blob > BLOB_WARN:
+                warn(f"repo-hygiene: largest blob {_mib:.1f} MiB held at baseline "
+                     f"({_deb.get('reason', 'recorded debt')}; recorded {_rec / 1024 / 1024:.1f} MiB — shrink-only)", "21")
         else:
-            for line in out2.splitlines():
-                parts = line.split()
-                if len(parts) == 3 and parts[1] == "blob" and parts[0] in reachable:
-                    try:
-                        max_blob = max(max_blob, int(parts[2]))
-                    except ValueError:
-                        pass
-        check(max_blob <= BLOB_FAIL,
-              f"repo-hygiene: largest blob {max_blob / 1024 / 1024:.1f} MiB > 40 MiB — move it to LFS/releases and rewrite history (A10.1)")
-        if max_blob > BLOB_WARN:
-            warn(f"repo-hygiene: largest blob {max_blob / 1024 / 1024:.1f} MiB (> 10 MiB) — audit before the next wave", "21")
+            check(max_blob <= BLOB_FAIL,
+                  f"repo-hygiene: largest blob {_mib:.1f} MiB > 40 MiB — move it to LFS/releases and rewrite history (A10.1); "
+                  f"pre-existing history debt: record once via `python3 tests/assert_artifacts.py --record-debt` "
+                  f"(shrink-only ratchet)")
+            if max_blob > BLOB_WARN:
+                warn(f"repo-hygiene: largest blob {_mib:.1f} MiB (> 10 MiB) — audit before the next wave "
+                     f"(or record as debt: --record-debt)", "21")
 
     check(not GIT_TIMEOUT,
           "repo-hygiene: a git call timed out — cannot fully verify the repository (fail-closed; re-run)")
     if WAVE_TOO_LARGE:
-        check(False, f"repo-hygiene: change wave too large ({WAVE_TOO_LARGE}) — split the wave before verification")
+        check(False, f"repo-hygiene: change wave too large ({WAVE_TOO_LARGE}) — split the wave before verification "
+                     f"(R3: pure deletions never count — a deletion-only wave belongs in its own hygiene commit)")
 
 
 def main():
     global PASSES
     ap = argparse.ArgumentParser()
     ap.add_argument("--existing", action="store_true", help="Modify-Existing task: skip new-project §A5 design-doc + git checks")
     ap.add_argument("--backend-only", action="store_true", help="no UI: skip PAGE_DESIGN.html and project_build.sh checks")
     ap.add_argument("--profile", default="", help="project profile: service|backend-api|web-static|cli|library — skips structurally-N/A groups (overrides tests/project_profile.json)")
     ap.add_argument("--class", dest="task_class", default="", choices=["DOC", "CONFIG", "CODE"],
                     help="COV-13 task class (§V11): DOC N/A's memory + service-lifecycle groups; CONFIG N/A's memory when the log carries `- memory: na (<why>)`. Default: auto-detect from the `- class: <X> — <basis>` first entry of the task block in tests/verification_log.md")
+    ap.add_argument("--record-debt", action="store_true",
+                    help="G3 ratchet: record today's existing-tree debt into tests/debt_baseline.json (shrink-only; new keys refused)")
     ap.add_argument("--final", action="store_true",
                     help="completion-time run (A4.4.1): additionally enforces group 19 — tests/working_note.md must be distilled+deleted (§A7.15). Mid-task / physical-gate runs omit this flag.")
     ap.add_argument("--json", action="store_true",
                     help="D4 machine-readable result: print ONLY {ok, passes, fails:[{code,severity,detail}]} on stdout (diagnostics on stderr)")
     args = ap.parse_args()
 
     def info(msg=""):
         # --json keeps stdout PURE JSON; diagnostics move to stderr
         print(msg, file=sys.stderr if args.json else sys.stdout)
 
     root = pathlib.Path(__file__).resolve().parent.parent
 
+    # G3 ratchet: recording short-circuits the checks (it IS the bootstrap).
+    if args.record_debt:
+        sys.exit(record_debt(root))
+
     # --- project profile: declarative N/A for groups that are structurally
     # impossible for this project kind (a library has no service to start).
     # A profile SKIPS a group only; it never weakens an applicable group.
     # Explicit keys in tests/project_profile.json override the preset.
     prof_name = args.profile
     prof_cfg = {}
     pf = root / "tests" / "project_profile.json"
     if pf.exists():
@@ -1074,17 +1241,19 @@ def main():
         elif _rank.get(cls, 0) < _rank.get(_derived, 0):
             # FAIL only the LENIENT direction (a code wave claiming DOC dodges
             # the class's gates); an over-strict declaration merely runs more
             # gates and is never a misreport in the harmful direction.
             group("18")
             check(False, f"task class mismatch (C1): the wave diff's file kinds derive {_derived} "
                          f"({_dsum}) but this task claims the MORE LENIENT `class: {cls}` "
                          f"({cls_basis}) — restate `- class:` honestly or move the offending "
-                         f"files out of the wave")
+                         f"files out of the wave; if the anchor predates this task (doc-only/"
+                         f"COV-9-skipped waves mint no backup commit), record `- wave-base: <sha>` "
+                         f"in the current task block to re-anchor the wave sampling (G6)")
     class_skip_memory = (cls == "DOC" and not re.search(
         r"^- iter \d+ FAIL|^- stall:|cap-hit", cur_block, re.M)) or (
         cls == "CONFIG" and bool(re.search(r"^-[ \t]*memory:[ \t]*na[ \t]*\(", cur_block, re.M | re.I)))
     class_skip_service = cls == "DOC"
     # §V11.9 DOC-asset render + exec gates — FILE-KIND triggered (every class:
     # a mixed CODE wave shipping a docx owes the same render). Assets come from
     # git --name-status + untracked (binary-safe; deletions are not deliveries).
     _asset_re = re.compile(r"\.(docx|doc|xlsx|xls|pptx|ppt|pdf|odt|ods|odp|rtf|odg|epub|mht|docm|xlsm|pptm)$", re.I)
@@ -1425,17 +1594,18 @@ def main():
             d = m.group(1).strip()
             if len(d) < 10 or re.fullmatch(r"(?i)[-?]*|none|n/?a|idk|unknown|tbd", d):
                 check(False,
                       f"verification_log.md line {i}: FAIL diagnosis is a placeholder — one falsifiable clause required (A4.1 Step 4 log lint)")
 
     # 13) claim-without-coverage — a verification claim must state what it covered
     group("13")
     #     (A4.4 Gate Function — "verified" without a stated scope is not a result)
-    for i, snippet in claim_without_coverage(vl):
+    _g4_span = last_iter_block_span(vl)  # G4: current task block only
+    for i, snippet in claim_without_coverage(vl, _g4_span):
         check(False,
               f"verification_log.md line {i}: claim without stated coverage — {snippet!r} (A4.4 claim rule)")
 
     # 14) secret scan — the change-wave diff / untracked files must not ADD
     group("14")
     #     credential-looking lines (.md warn-only; placeholder-marked exempt)
     s14_fails, s14_warns = secret_scan(root, cur_block)
     for w in s14_warns:
@@ -1512,16 +1682,27 @@ def main():
     if args.final and not _man_p.exists():
         # unconditional: --final IS the sealing moment (missing != success)
         # — the bootstrap exemption never reaches completion.
         _cited_media = re.findall(r"tests/(\S+\.(?:png|webm|wav|mp4|mp3))", vl, re.I)
         if _cited_media:
             check(False, f"cited media evidence is not sealed (C3) - run `python3 scripts/evidence_seal.py` "
                          f"(writes tests/evidence_manifest.json; {len(set(_cited_media))} file(s) cited)")
 
+    # 15c) G5 (W18): suspected hand-typed machine values — a real sha is
+    # exactly 64 hex; 60-63 or 65+ hex tokens are almost always copy errors
+    # (W12 wrote a 63-char sha into the log and an adversarial review caught
+    # it). Advisory by design; the fix is the recording tool (single write
+    # entry — never retype machine values).
+    group("15c")
+    _bad_sha = re.search(r"(?<![0-9a-f])([0-9a-f]{60,63}|[0-9a-f]{65,})(?![0-9a-f])", vl)
+    if _bad_sha:
+        warn(f"verification_log.md: suspected hand-typed sha ({len(_bad_sha.group(1))} hex chars; a real sha is 64) "
+             f"— copy machine values, never retype (scripts/record_evidence.sh --note)", "15c")
+
     # 16) risk-tier — risk-tier code paths require the A4.9 review package
     group("16")
     for f in risk_tier(root):
         check(False, f)
 
     # 19) working-note lifecycle (--final only) — the task working memory is a
     group("19")
     #     scratch artifact: distilled into memory/ (A7.9) and deleted BEFORE
diff --git a/tests/debt_baseline.json b/tests/debt_baseline.json
new file mode 100644
index 0000000..78eba74
--- /dev/null
+++ b/tests/debt_baseline.json
@@ -0,0 +1,8 @@
+{
+ "largest-blob": {
+  "date": "2026-10-21",
+  "key": "reachable-blob-max",
+  "reason": "pre-existing history blob (recorded once, shrink-only ratchet)",
+  "recorded": 1071745
+ }
+}
diff --git a/tests/test_assert_groups.py b/tests/test_assert_groups.py
index 12a6e5c..3da98cc 100644
--- a/tests/test_assert_groups.py
+++ b/tests/test_assert_groups.py
@@ -559,16 +559,17 @@ def main():
     rec("S28 repo-hygiene: untracked .gitignore FAILS (must be committed)",
         ok28, (r.stdout.strip().splitlines() or ["no output"])[0][:120])
 
     # S29 — `--final` checks the largest blob unconditionally (a 41 MiB
     # incompressible blob is below the 1 GiB .git cap but still poisonous).
     fx = Fx()
     fx.write("assets/big.bin", "0" * (41 * 1024 * 1024))
     fx.commit("large blob")
+    run(["git", "commit", "-q", "--allow-empty", "-m", "backup: before changes"], fx.d)  # re-anchor: the blob is history, not this wave
     r = run([sys.executable, "tests/assert_artifacts.py", "--existing", "--final"], fx.d)
     ok29 = r.returncode == 1 and "largest blob" in r.stdout and "40 MiB" in r.stdout
     rec("S29 repo-hygiene: --final rejects a 41 MiB tracked blob",
         ok29, (r.stdout.strip().splitlines() or ["no output"])[0][:120])
 
     # S30 — an ignored `.env` is still scanned by group 14 (prevention is not
     # a blindfold); the 45k-file incident must not turn into a secret leak.
     fx = Fx()
@@ -851,16 +852,224 @@ def main():
         "## Task: colonless-pass\n- Baseline verified GREEN\n"
         "- iter 1 PASS — smoke run (evidence: scaffold, 1/1)\n")
     r = fx.assert_run()
     out52 = r.stdout + r.stderr
     ok52 = r.returncode == 1 and "  - sealed evidence is STALE" in out52
     rec("S52 G1 colon-less `- iter 1 PASS` still arms the seal obligation", ok52,
         f"rc={r.returncode} failline={('  - sealed evidence is STALE' in out52)}")
 
+    # ---- W18 batch 2/3: ratchet · claim-lint · wave-base · deletions · hint ----
+    # S53 — G3 ratchet: an unrecorded >40 MiB blob still FAILS at --final
+    # (S29 pins the same; kept as the ratchet's contrast arm).
+    fx = Fx()
+    fx.write("assets/big.bin", "0" * (41 * 1024 * 1024))
+    fx.commit("large blob")
+    run(["git", "commit", "-q", "--allow-empty", "-m", "backup: before changes"], fx.d)  # re-anchor: the blob is history, not this wave
+    r = run([sys.executable, "tests/assert_artifacts.py", "--existing", "--final"], fx.d)
+    out53 = r.stdout + r.stderr
+    ok53 = r.returncode == 1 and "largest blob" in out53 and "record-debt" in out53
+    rec("S53 G3 unrecorded 41 MiB blob at --final → FAIL naming --record-debt", ok53,
+        f"rc={r.returncode} hint={('record-debt' in out53)}")
+
+    # S54 — G3 ratchet: `--record-debt` records it once → the same blob is
+    # WARN `held at baseline` and no longer FAILS (existing debt does not
+    # block the next wave).
+    r_rec = run([sys.executable, "tests/assert_artifacts.py", "--record-debt"], fx.d)
+    r = run([sys.executable, "tests/assert_artifacts.py", "--existing", "--final"], fx.d)
+    out54 = r.stdout + r.stderr
+    ok54 = r_rec.returncode == 0 and r.returncode == 0 and "held at baseline" in out54
+    rec("S54 G3 --record-debt → WARN `held at baseline`, exit 0", ok54,
+        f"rec_rc={r_rec.returncode} rc={r.returncode} held={('held at baseline' in out54)} "
+        f"fails={[l for l in out54.splitlines() if l.startswith('  - ')][:2]}")
+
+    # S55 — G3 ratchet teeth: growth beyond the recorded value FAILS
+    # (recorded edited smaller = the measurement grew; debt may shrink, never grow).
+    import json as _json
+    bl_p = fx.d / "tests" / "debt_baseline.json"
+    if bl_p.exists():
+        bl = _json.loads(bl_p.read_text())
+        for k in bl:
+            bl[k]["recorded"] = 1024
+        bl_p.write_text(_json.dumps(bl))
+        r = run([sys.executable, "tests/assert_artifacts.py", "--existing", "--final"], fx.d)
+        out55 = r.stdout + r.stderr
+        ok55 = r.returncode == 1 and "GREW beyond" in out55
+        det55 = f"rc={r.returncode} grew={('GREW beyond' in out55)}"
+    else:
+        ok55 = False
+        det55 = "no debt_baseline.json (--record-debt missing)"
+    rec("S55 G3 growth beyond recorded debt → FAIL (shrink-only ratchet)", ok55, det55)
+
+    # S56 — G4: progress-state iter lines (PARTIAL/PENDING/POST-HOC) are not
+    # claim-checked; a bare claim on a PASS line still is.
+    fx = Fx()
+    fx.write("tests/verification_log.md",
+             "## Task: w18-g4\n- Baseline verified GREEN\n"
+             "- iter 4 PARTIAL: verified the remaining cases\n"
+             "- working-note: created (fixture)\n")
+    r = fx.assert_run()
+    out56 = r.stdout + r.stderr
+    ok56 = "claim without stated coverage" not in out56
+    rec("S56 G4 `- iter 4 PARTIAL: verified …` (progress state) not flagged", ok56,
+        f"rc={r.returncode} flagged={('claim without stated coverage' in out56)}")
+
+    # S57 — G4: a bare claim on a PASS line (no coverage) still flags.
+    fx = Fx()
+    fx.write("tests/verification_log.md",
+             "## Task: w18-g4b\n- Baseline verified GREEN\n"
+             "- iter 1 PASS: verified the endpoint\n"
+             "- working-note: created (fixture)\n")
+    r = fx.assert_run()
+    out57 = r.stdout + r.stderr
+    ok57 = r.returncode == 1 and "claim without stated coverage" in out57
+    rec("S57 G4 `- iter 1 PASS: verified …` without coverage → flagged", ok57,
+        f"rc={r.returncode} flagged={('claim without stated coverage' in out57)}")
+
+    # S58 — G4 claim-ack channel: a reasoned suppression licenses the line; a
+    # bare suppression (no reason) does not.
+    fx = Fx()
+    fx.write("tests/verification_log.md",
+             "## Task: w18-g4c\n- Baseline verified GREEN\n"
+             "- iter 1 PASS: verified the endpoint\n"
+             "- claim-ack: line 3 — oracle is the external acceptance suite, scope stated there\n"
+             "- working-note: created (fixture)\n")
+    r = fx.assert_run()
+    out58 = r.stdout + r.stderr
+    ok58a = "claim without stated coverage" not in out58
+    fx.write("tests/verification_log.md",
+             "## Task: w18-g4d\n- Baseline verified GREEN\n"
+             "- iter 1 PASS: verified the endpoint\n"
+             "- claim-ack: line 3 —\n"
+             "- working-note: created (fixture)\n")
+    r = fx.assert_run()
+    out58b = r.stdout + r.stderr
+    ok58b = "claim without stated coverage" in out58b
+    rec("S58 G4 `- claim-ack:` with reason suppresses; bare ack does not", ok58a and ok58b,
+        f"reasoned={ok58a} bare={ok58b}")
+
+    # S59 — G4 scope: the claim lint scans ONLY the current task block — a
+    # historical block's bare claim is out of scope (W11 line-47 class).
+    fx = Fx()
+    fx.write("tests/verification_log.md",
+             "## Task: old\n- iter 1 PASS: verified the old thing\n\n"
+             "## Task: w18-g4e\n- Baseline verified GREEN\n"
+             "- iter 1 PASS: all criteria (evidence: scaffold, 1/1)\n"
+             "- working-note: created (fixture)\n")
+    r = fx.assert_run()
+    out59 = r.stdout + r.stderr
+    ok59 = "claim without stated coverage" not in out59
+    rec("S59 G4 historical block's bare claim is out of scope (current block only)", ok59,
+        f"rc={r.returncode} flagged={('claim without stated coverage' in out59)}")
+
+    # S60 — G6: the task-level `- wave-base: <sha>` anchor decides the wave
+    # sampling; without it a stale anchor makes C1 name the escape hatch.
+    fx = Fx()
+    fx.write("app/model.py", "class M:\n    pass\n")
+    fx.commit("code before this task")
+    fx.write("docs/plan.md", "doc-only task\n")
+    fx.commit("doc task")
+    fx.append_log("- wave-base: " + run(["git", "rev-parse", "HEAD~1"], fx.d).stdout.strip())
+    fx.append_log("- class: DOC — doc-only wave (plan prose)")
+    r = fx.assert_run()
+    out60 = r.stdout + r.stderr
+    ok60 = r.returncode == 0 and "MORE LENIENT" not in out60
+    rec("S60 G6 `- wave-base:` task anchor → doc wave derives DOC (no C1 false positive)", ok60,
+        f"rc={r.returncode} c1={('MORE LENIENT' in out60)}")
+
+    fx2 = Fx()
+    fx2.write("app/model.py", "class M:\n    pass\n")
+    fx2.commit("code before this task")
+    fx2.write("docs/plan.md", "doc-only task\n")
+    fx2.commit("doc task")
+    fx2.append_log("- class: DOC — doc-only wave (plan prose)")
+    r = run([sys.executable, "tests/assert_artifacts.py", "--existing"], fx2.d)
+    out60b = r.stdout + r.stderr
+    ok60b = r.returncode == 1 and "- wave-base:" in out60b
+    rec("S60b G6 without `- wave-base:` the C1 failure names the escape hatch", ok60b,
+        f"rc={r.returncode} hint={('- wave-base:' in out60b)}")
+
+    # S61 — R3: a deletion-only wave is shrink, never wave-too-large.
+    fx = Fx()
+    for i in range(3000):
+        fx.write(f"junk/f{i}.txt", "x")
+    fx.commit("add junk")
+    for i in range(3000):
+        (fx.d / "junk" / f"{i}.txt" if False else fx.d / "junk" / f"f{i}.txt").unlink()
+    run(["git", "add", "-u"], fx.d)
+    run(["git", "commit", "-qm", "hygiene: drop junk"], fx.d)
+    r = fx.assert_run()
+    out61 = r.stdout + r.stderr
+    ok61 = "wave too large" not in out61
+    rec("S61 R3 pure-deletion wave never trips wave-too-large", ok61,
+        f"rc={r.returncode} too_large={('wave too large' in out61)}")
+
+    # S62 — T2: the _ignored failure carries the git-add -f hint (W12 guessed
+    # 18 times; nested .gitignore files swallowed by ignore rules).
+    fx = Fx()
+    (fx.d / ".gitignore").write_text(".DS_Store\n__pycache__/\n*.pyc\n.venv/\nvenv/\ndist/\nbuild/\n.env\n")
+    (fx.d / "frontend").mkdir()
+    (fx.d / "frontend" / "package.json").write_text("{}\n")
+    fx.commit("frontend manifest, no node_modules rule")
+    r = fx.assert_run()
+    out62 = r.stdout + r.stderr
+    ok62 = r.returncode == 1 and "git add -f" in out62
+    rec("S62 T2 _ignored failure carries the `git add -f` hint", ok62,
+        f"rc={r.returncode} hint={('git add -f' in out62)}")
+
+    # S63 — G5: a hand-typed sha (63 hex chars) warns; a real 64-hex does not.
+    fx = Fx()
+    fx.append_log("- rebase-map: " + "a" * 63)
+    r = fx.assert_run()
+    out63 = r.stdout + r.stderr
+    ok63a = "suspected hand-typed sha" in out63
+    fx = Fx()
+    fx.append_log("- rebase-map: " + "a" * 64)
+    r = fx.assert_run()
+    ok63b = "suspected hand-typed sha" not in (r.stdout + r.stderr)
+    rec("S63 G5 63-hex hand-typed sha WARNs; 64-hex is clean", ok63a and ok63b,
+        f"short63={ok63a} ok64={ok63b}")
+
+    # S64 — G5: under a cli/library profile the seal binds cited non-web
+    # evidence (tests/**/*.log|json|md), and tampering invalidates it.
+    import json as _j2
+    fx = Fx()
+    (fx.d / "tests" / "project_profile.json").write_text(_j2.dumps({"profile": "library"}))
+    (fx.d / "tests" / "w18").mkdir()
+    (fx.d / "tests" / "w18" / "run.log").write_text("step1 ok\nstep2 ok\n")
+    (fx.d / "tests" / "verification_log.md").write_text(
+        "## Task: g5-seal\n- Baseline verified GREEN\n"
+        "- iter 1 PASS: CLI run (evidence: tests/w18/run.log, 2/2)\n"
+        "- working-note: created (fixture)\n")
+    r_seal = run([sys.executable, str(SEAL)], fx.d)
+    man = _j2.loads((fx.d / "tests" / "evidence_manifest.json").read_text())
+    ok64a = r_seal.returncode == 0 and "tests/w18/run.log" in man.get("files", {})
+    r_chk = run([sys.executable, str(SEAL), "--check"], fx.d)
+    ok64b = r_chk.returncode == 0
+    (fx.d / "tests" / "w18" / "run.log").write_text("step1 ok\nstep2 TAMPERED\n")
+    r_chk2 = run([sys.executable, str(SEAL), "--check"], fx.d)
+    ok64c = r_chk2.returncode == 1
+    rec("S64 G5 cli/library seal binds tests/*.log; tamper fails --check", ok64a and ok64b and ok64c,
+        f"bound={ok64a} clean_check={ok64b} tamper={ok64c}")
+
+    # S65 — G5: record_evidence.sh captures the sha (64 hex, machine-copied)
+    # and the log stays clean under the hand-typed-sha lint.
+    fx = Fx()
+    (fx.d / "tests" / "w18").mkdir()
+    (fx.d / "tests" / "w18" / "run.log").write_text("ok\n")
+    r_rec = run(["bash", str(REPO / "scripts" / "record_evidence.sh"),
+                 "--note", "final harness run", "--hash", "tests/w18/run.log"], fx.d)
+    log_txt = (fx.d / "tests" / "verification_log.md").read_text()
+    r = fx.assert_run()
+    out65 = r.stdout + r.stderr
+    ok65 = (r_rec.returncode == 0 and "- record:" in log_txt and "sha256=" in log_txt
+            and "suspected hand-typed sha" not in out65)
+    rec("S65 G5 record_evidence.sh captures machine sha (64 hex, lint-clean)", ok65,
+        f"rec_rc={r_rec.returncode} line={('- record:' in log_txt)} lint_clean={('suspected hand-typed sha' not in out65)}")
+
     fails = [n for n, ok, _ in RESULTS if not ok]
     print(f"\n=== {len(RESULTS) - len(fails)}/{len(RESULTS)} pass" +
           (f" — FAILED: {', '.join(fails)}" if fails else " ==="))
     return 1 if fails else 0
 
 
 def test_assert_group_vectors():
     """pytest entry point (the file is also a direct-run harness)."""
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index 3f5a158..05fdb03 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -825,16 +825,19 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       const cur = typeof currentSessionID === "string" && currentSessionID ? currentSessionID : null
       // ts===0 identifies a latch that was never session-scoped at birth
       // (legacy boolean form) — label it as such, not as a fleet of unknowns.
       const reason = latch.ts === 0
         ? "legacy-state"
         : age > ttlHours * 3_600_000
           ? "ttl-expiry"
           : cur && latch.sessionID === cur && acceptanceMtime(root) > latch.ts
+              && state.roots[root].newTaskArm
+              && state.roots[root].newTaskArm.sessionID === latch.sessionID
+              && state.roots[root].newTaskArm.ts > latch.ts
             ? "new-task"
             : null
       if (!reason) return null
       const rec = { ts: Date.now(), from: latch.sessionID || "unknown", bad: latch.bad, reason, via, by: cur || via }
       entry.red = null
       if (!Array.isArray(entry.redReleases)) entry.redReleases = []
       entry.redReleases.push(rec)
       if (entry.redReleases.length > RELEASES_CAP) entry.redReleases = entry.redReleases.slice(-RELEASES_CAP)
@@ -2229,16 +2232,26 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
   // RED-latch write gate (shared by both execute.before adapters).
   // Returns the block message to throw, or null.
   const beforeWrite = ({ tool, sessionID, filePath }) => {
     if (tool !== "write" && tool !== "edit") return null
     if (process.env.VIBEWEAVER_AUDIT === "off") return null
     const cur = typeof sessionID === "string" && sessionID ? sessionID : null
     const root = findProjectRoot([directory, filePath ? path.dirname(filePath) : null])
     if (!root || !state.roots[root]) return null
+    // D-W18-6 (W18 review Important): the "new-task" release key is
+    // ATTRIBUTION-GATED. Only a tests/acceptance.md write observed for the
+    // LATCHING session arms it — a foreign session's write (or a bash
+    // touch/git checkout that never reaches this hook) can no longer unlock
+    // somebody else's RED latch (the two-step variant of the D3 bypass).
+    if (filePath && isTestDirPath(root, filePath) && /(^|[\\/])acceptance\.md$/.test(filePath)) {
+      state.roots[root].newTaskArm = { sessionID: cur || null, ts: Date.now() }
+      flush()
+      return null
+    }
     releaseStale(root, cur, "write")
     const latch = readLatch(state.roots[root])
     if (!latch) return null
     if (filePath && isTestDirPath(root, filePath)) return null
     const selfLatched = cur === latch.sessionID
     return selfLatched
       ? "GATE-BLOCKED (vibeweaver-audit): YOUR session's mechanical audit is RED — read tests/gate_audit.md. To unblock: fix each [BAD] item (any test directory — tests/, dev/tests/, … — stays writable: repair the missing evidence and append `- audit-fix: …` entries to tests/verification_log.md), then re-emit a corrected [Verification Gate] line in your reply. The audit re-runs at every session idle and re-checks on every write. Starting a NEW task in this session? Per protocol write tests/acceptance.md first (Step 1 — tests/ is writable right now): a post-latch acceptance rewrite auto-releases the latch on your next gated write (journaled as new-task) — no other session, no TTL wait, no VIBEWEAVER_AUDIT=off needed; the old wave's debt stays in tests/gate_audit.md and your new wave's own final audit re-checks everything. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
       : "GATE-BLOCKED (vibeweaver-audit): a mechanical RED latch for this project is still pending — read tests/gate_audit.md. The latch belongs to the session that earned it and does NOT release on other sessions' writes (D3: subagent/task-tool writes count as foreign). It releases only on that session's own new task (tests/acceptance.md rewritten after the latch) or after the red TTL (default 24h). Any test directory (tests/, dev/tests/, …) stays writable so evidence can be repaired. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
