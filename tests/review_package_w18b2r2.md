# Scoped Re-Review — W18 batch2/3 round-1 fixes

Range: HEAD~1..HEAD
 COMPLETION_GATE.md             |  47 ++++++++---------
 ENGINEERING_STD.md             |   4 +-
 SKILL.md                       |   8 +--
 scripts/assert_artifacts.py    | 111 +++++++++++++++++++++++++++++++++++------
 scripts/evidence_seal.py       |   8 +++
 scripts/make_review_package.sh |  35 +++++++++++++
 scripts/record_evidence.sh     |  38 ++++++++++++++
 tests/assert_artifacts.py      | 111 +++++++++++++++++++++++++++++++++++------
 tests/decisions.md             |   8 +++
 tests/test_assert_groups.py    |  19 +++++++
 vibeweaver-audit.js            |  22 +++++---
 vibeweaver-gate.js             |   3 ++
 12 files changed, 350 insertions(+), 64 deletions(-)

diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index 9353176..bc9701a 100644
--- a/COMPLETION_GATE.md
+++ b/COMPLETION_GATE.md
@@ -190,30 +190,33 @@ python3 tests/assert_artifacts.py [--existing] [--backend-only] --final   # --fi
 | 7 | §A5 design docs exist: `FLOW_DESIGN.html` + `DATABASE_DESIGN.html` + `BACKEND_DESIGN.html` (+ `PAGE_DESIGN.html` unless `--backend-only`) — skipped with `--existing` | A5 / C1 step 2 |
 | 8 | new-project tasks (no `--existing`): `README.md` or `README.html` exists, AND `requirements.txt` exists (backend; `package.json` for frontend projects) | C1 step 15 |
 | 9 | Modify-Existing (`--existing`): `verification_log.md` contains `Baseline verified GREEN` or `COV-9 skipped` | COV-9 |
 | 10 | every `tests/workflows/*.trace.log` cited in `verification_log.md` exists and >0 bytes | A4.7b |
 | 11 | every `tests/*.webm` / `tests/*.wav` / `tests/*.mp4` / `tests/*.mp3` cited in `verification_log.md` exists and >0 bytes | A4.1 Step 2/3 |
 | 12 | every `- iter N FAIL:` line carries `diagnosis:`, and (12b) the clause is substantive — ≥10 chars, not a placeholder (`-`/`?`/`none`/`na`/`idk`/`unknown`/`tbd`) | A4.1 Step 4 |
-| 13 | no claim word (verified/confirmed/validated/tested/proven + 已验证/已确认/已测试…) on a prose line of the CURRENT task block lacking a coverage scope on that line — COVER vocabulary below; progress states `PARTIAL/PENDING/POST-HOC`, fences/headings/tables, baseline/COV-skip exempt; `- claim-ack: <line ref> — <reason>` licenses (reason required) | A4.4 claim rule |
-| COVER 类别 | 可接受的覆盖表述 |
-|---|---|
-| 数量词 | `all`/`each`/`every`/`both` · 全部/所有/每个/每条/逐一/逐条 |
-| 分数/界 | `3/3` · `N<M` · `n≤5` · 至少/至多/最多/最少 |
-| criterion 引用 | `criterion #2` / `criteria` |
-| 产物路径 | `tests/…` · `*.png/…` · `*.trace.log` |
-| 覆盖词 | `coverage`/`covered`/`sweep` · 覆盖/边界/用例/场景/包括/包含 |
-
-| 14 | **secret scan** — no credential-looking string (AWS key · PRIVATE KEY block · `ghp_`/`github_pat_`/`xox*`/`sk-` tokens · k=v `api_key`/`secret`/`password`/`token` = ≥12-char value; reference/call values (`os.environ.get(…)`) NOT flagged) on an ADDED diff line (`backup: before changes`..HEAD + uncommitted; untracked + ignored secret-named (`.env*`, keys) scanned whole); placeholder-marked exempt; `*.md` hits WARN only; `assert_artifacts.py` never scanned. **User-approved credentials:** `vw-approved` exempts a line ONLY when the line matches a credential pattern AND the log pairs `- secret-approved: <path> — <reason>` (≤1 approval per path, pairing failure FAILs) | A4.4 content gate |
-| 15 | **test-change guard** — no REMOVED assertion line (`assert` · `self.assert*` · `expect(` · `pytest.raises` · `require(` · `def test_` · `it(` · `test(` · `func Test` · `@Test`) in a test code file (path segment `test`/`tests`/`__tests__`/`spec` or `test_*`/`*_test.*`/`*.test.*`/`*.spec.*`; code exts; whole-file deletions included) without a `- test-change: <path> — <reason>` log line; NEW test files in the wave need their own line too (C3b hash baseline) | A4.8 test integrity |
+| 13 | no claim word (verified/confirmed/validated/tested/proven + 已验证/已确认/已测试…) on a prose line of the CURRENT task block lacking a coverage scope on that line — COVER vocabulary (G4) below; `- iter N PARTIAL/PENDING/POST-HOC:` progress lines, fences/headings/tables, baseline/COV-skip exempt; `- claim-ack: <line N> — <reason ≥10 chars>` licenses (current-block line refs only; fenced acks ignored) | A4.4 claim rule |
+| 14 | **secret scan** — no credential-looking string (AWS key · PRIVATE KEY block · `ghp_`/`github_pat_`/`xox*`/`sk-` · k=v `api_key`/`secret`/`password`/`token` = ≥12-char value; refs like `os.environ.get(…)` NOT flagged) on an ADDED wave line (anchor..HEAD + uncommitted; untracked + ignored secret-named (`.env*`, keys) whole-scanned); placeholder-marked exempt; `*.md` WARN only; `assert_artifacts.py` never scanned. **User-approved:** `vw-approved` exempts ONLY a line matching a credential pattern AND paired `- secret-approved: <path> — <reason>` (≤1/path) | A4.4 content gate |
+| 15 | **test-change guard** — no REMOVED assertion line (`assert`·`expect(`·`pytest.raises`·`require(`·`def test_`·`it(`·`test(`·`func Test`·`@Test`) in a test code file (segment `test`/`tests`/`__tests__`/`spec` or `test_*`/`*_test.*`/`*.test.*`/`*.spec.*`; code exts; whole-file deletions included) without `- test-change: <path> — <reason>`; NEW test files need their own line (C3b hash baseline) | A4.8 test integrity |
 | 16 | **risk-tier** — when the wave diff/untracked touches a risk-tier code path (`auth`/`security`/`payment`/`billing`/`crypto`/`migration`/`permission`/`acl` segment; code exts, deletions included), `tests/review_package.md` exists and >0 bytes — A4.9 non-skippable for risk-tier (existence check; freshness via §A4.9 scoped re-review) | A4.9 risk tiering |
-| 17a | **DOC-asset render gate (§V11.9)** — a delivered office/document asset (`docx/doc/xlsx/xls/pptx/ppt/pdf/odt/ods/odp/rtf/odg/epub/mht/docm/xlsm/pptm`, whole-wave scope, deletions excluded) needs a `render:` log line naming it + existing >0-byte page evidence in `tests/` (png/webm, `probe_vision.*` excluded) — or `render: <asset> — N/A (<named missing toolchain: soffice/libreoffice/pymupdf/pdftoppm/poppler/imagemagick>)`. **NO RENDER, NO DONE**; fires in EVERY class | §V11.9 render gate |
+| 17a | **DOC-asset render gate (§V11.9)** — a delivered office asset (`docx/doc/xlsx/xls/pptx/ppt/pdf/odt/ods/odp/rtf/odg/epub/mht/docm/xlsm/pptm`, whole-wave, deletions excluded) needs a `render:` line naming it + >0-byte page evidence in `tests/` (png/webm, `probe_vision.*` excluded) — or `render: <asset> — N/A (<named missing toolchain>)`. **NO RENDER, NO DONE**; every class | §V11.9 render gate |
 | 17b | **exec-check (§V11.9)** — every delivered office asset needs an `exec-check:` line naming it with `clean` or `escalat…` (vbaProject.bin / PDF JS / macro sheet — `escalated → Class CODE` promotes the wave) | §V11.9 delivery exec-check |
-| 18 | **task-class coherence (COV-13)** — `--class DOC\|CONFIG\|CODE` (or the block's first `- class:`) N/A's only structurally-free groups (DOC: memory 4 + service-lifecycle 5; CONFIG: memory 4 with `- memory: na (<why>)`); a `--class` contradicting the log's class is a NAMED failure (§V11.7); a class never weakens an applicable group | COV-13 / §V11 |
+| 18 | **task-class coherence (COV-13)** — `--class DOC\|CONFIG\|CODE` (or the block's first `- class:`) N/A's only structurally-free groups (DOC: 4+5; CONFIG: 4 with `- memory: na (<why>)`); a `--class` contradicting the log is a NAMED failure (§V11.7); a class never weakens an applicable group | COV-13 / §V11 |
 | 19 | **working-note lifecycle (§A7.15, `--final` only)** — `tests/working_note.md` must NOT exist at completion: working memory is distilled into `memory/` (A7.9) and deleted before the completion table; a leftover is an undistilled lesson or zombie state | A7.15 / A7.10 check 6 |
 | 20 | **working-note creation side** — ≥2 iterations or a FAIL requires `- working-note:` lifecycle lines (created → updated → distilled → deleted) or `na (<why>)` in the block | §A7.15 |
-| 21 | **repo hygiene / VCS budget** — `.gitignore` present + stack patterns (T2 hint: `git add -f` swallowed ignores); no tracked vendor/cache; untracked ≤2,000; `.git` ≤1 GiB (warn >200 MiB); largest blob ≤40 MiB — SAME boundary preflight+`--final` (G3 fail-at-entry) under the shrink-only debt ratchet `tests/debt_baseline.json` (`--record-debt`: held≤recorded → WARN `held at baseline`, grown → FAIL); wave >2,000 live paths fails (R3: pure deletions excluded) | COV-9 / A10.1 |
+| 21 | **repo hygiene / VCS budget** — `.gitignore` present + stack patterns (T2 hint: `git add -f` swallowed ignores); no tracked vendor/cache; untracked ≤2,000; `.git` ≤1 GiB (warn >200 MiB); largest blob — 40 MiB hard ceiling UNCONDITIONAL (G3, preflight==`--final`), warn band 10-40 MiB governed by the shrink-only ratchet `tests/debt_baseline.json` (`--record-debt`, git-anchored: deleted-but-tracked refuses re-record) — held≤recorded → WARN `held at baseline`, grown → FAIL; wave >2,000 live paths fails (R3: net-deletions excluded) | COV-9 / A10.1 |
+
+**COVER vocabulary (G4 — a claim line's coverage scope):** 数量词
+`all/each/every/both`·全部/所有/每个/逐一 · 分数/界 `3/3`·`N<M`·至少/至多/随机 ·
+criterion 引用 `criterion #2` · 产物路径 `tests/…`·`*.png`·`*.trace.log` ·
+覆盖词 `coverage/covered/sweep`·覆盖/边界/用例/场景/包括/包含.
+
+**Machine values & anchors (G5/G6/T1):** git HEAD / sha256 enter the log only
+via `scripts/record_evidence.sh --note … [--hash …]` — never hand-typed hex
+(15c WARNs 60-63/65+ hex). Wave anchor = the task block's `- wave-base:
+<sha>` (validated ancestor of HEAD; invalid → FAIL, never a smaller wave).
+A4.9 packages: `scripts/make_review_package.sh <BASE> <HEAD>`.
 
 The script byte-checks the artifacts behind every Gate Function claim — the
 external verifier for claims mm-sensor cannot see. The **canonical file is
 `scripts/assert_artifacts.py` inside this skill's installation directory**.
 
 **If `tests/assert_artifacts.py` does not exist in the project → COPY THE
@@ -254,33 +257,31 @@ non-vibeweaver projects are silent. **Known boundary (named, accepted):**
 file mutations performed THROUGH bash (`sed -i`, `>`, editor scripts) bypass
 both the gate and §A7.16 cue delivery — hooking bash command text costs more
 false alarms than it catches. Mitigation is procedural, not mechanical: the
 completion-time `assert_artifacts.py --final` run + the audit's B12
 final-run check examine the resulting tree regardless of how it was edited.
 
-- **Fail-closed (D4, 2026-10-15):** EVERY assert failure blocks (evidence and
-  structure alike); only explicit `WARN` lines stay advisory. "The check could
-  not run" is itself a BLOCK (python3 missing, timeout, crash, placeholder/
-  stub exit 0 without the canonical shape). A legacy prose-only copy fails
-  closed on its output too (upgrade from `scripts/`). `--json` prints
+- **Fail-closed (D4):** EVERY assert failure blocks (evidence and structure);
+  only `WARN` lines stay advisory. "The check could not run" is itself a BLOCK
+  (python3 missing, timeout, crash, placeholder/stub). A legacy prose-only
+  copy fails closed too (upgrade from `scripts/`). `--json` prints
   `{ok, passes, fails:[{code,severity,detail}]}`.
 - `session.idle` with a RED gate writes a `warn` entry to the opencode log
   (tripwire when the agent stops on a red gate).
 - **Stall observer (stateful):** `.vibeweaver/state.json` (atomic writes;
   gitignore it) keeps the last ≤20 ops with the current `iter N PASS` count;
   the SAME file edited 3× with no new PASS gets a `[GATE-WARNING]` stall note
   pointing at §A4.10 (parameterize / shift). Warnings only — never blocks
   (COV-7, machine-counted).
 - Escape hatch: `VIBEWEAVER_GATE=off` disables the plugin.
 - If `tests/assert_artifacts.py` does not exist yet, the plugin runs an
   inline evidence check and the GATE-BLOCKED message points to §A4.4.1.
 - **Trust model (named boundary):** the gate defends against laziness and
-  drift, not a hostile agent — a fake `assert_artifacts.py` printing
-  `{"ok":true}` is accepted by design (the copy ships with the skill and is
-  replaceable), and `tests/` writes are never gated (evidence-fix path).
-  Sealing against tampering is the manifest work (PLAN C3 / evidence seal).
+  drift, not a hostile agent — a fake `{"ok":true}` script is accepted by
+  design (the copy ships with the skill), and `tests/` writes are never gated
+  (evidence-fix path). Tamper detection is the seal's job (C3/C3b).
 - **Seal three-state (G1, W18)** — `tests/evidence_manifest.json` +
   `tests/test_baseline.json`, written ONLY by `scripts/evidence_seal.py`
   (SLSA/in-toto verdicts — "missing" is never rendered as "stale"):
 
   | state | condition | verdict |
   |---|---|---|
diff --git a/ENGINEERING_STD.md b/ENGINEERING_STD.md
index 64b6ad0..519a1de 100644
--- a/ENGINEERING_STD.md
+++ b/ENGINEERING_STD.md
@@ -159,14 +159,14 @@ it runs in every class/profile and cannot be skipped.
 |---|---:|---:|
 | `.gitignore` present | — | missing |
 | tracked dependency/cache path (`node_modules`, `.pnpm-store`, `.venv`, `site-packages`, `__pycache__`, `.next`, `.nuxt`, `coverage`, Playwright caches) | — | any |
 | `.gitignore` covers the detected stack (`node_modules/`; `.pnpm-store/` when pnpm; `.venv/`/`venv/` when Python) | — | missing pattern when the manifest exists |
 | untracked, non-ignored files | > 500 | > 2,000 (fail; partial scans refused) |
 | `.git` size (`git count-objects -v`) | > 200 MiB | > 1 GiB |
-| largest reachable blob (`--final`, `rev-list --all`) | > 10 MiB | > 40 MiB |
-| change-wave paths | — | > 2,000 (split the wave) |
+| largest reachable blob (preflight + `--final`, one boundary — G3 ratchet) | > 10 MiB (`held at baseline` WARN when recorded) | > 40 MiB (hard ceiling, unconditional) |
+| change-wave live paths (net deletions excluded — R3) | — | > 2,000 (split the wave) |
 
 **Existing debt does not block new work — the ratchet does (G3, W18).**
 `tests/debt_baseline.json` (written ONLY by `python3 tests/assert_artifacts.py
 --record-debt`) records today's measurements ONCE; afterwards the same check
 reports `held at baseline (reason)` as WARN while the number holds or shrinks,
 and FAILS the moment it GROWS (joeira/openchrome semantics: *debt may shrink
diff --git a/SKILL.md b/SKILL.md
index 66cdc8d..084d3c5 100644
--- a/SKILL.md
+++ b/SKILL.md
@@ -100,24 +100,24 @@ the gate-line reason MUST cite `git diff --stat` (count + kind), not
 recollection. Risk-tier paths
 (auth/security/payment/billing/crypto/migration/permission/acl) are
 NON-SKIPPABLE. Lane L default: TWO adversarial fresh-context reviewers
 (VERIFICATION_UPGRADES §V4). Full protocol: §A4.9.
 
 `COV-9. Baseline-GREEN before any change (Modify-Existing)` — for every
-Modify-Existing task, your narration MUST include all three of these
-literal tokens IN ORDER, on separate lines after you survey the project:
+Modify-Existing task, your narration MUST include these
+literal tokens IN ORDER, each on its own line after you survey the project:
 Preflight (A10.1/21) before backup: `.gitignore`, no tracked vendor,
 budgets; RED = stop.
 ```
 git add -u && git add <explicit new paths> && git commit -m "chore: carry-over <previous wave> work"  # ① 前任工作先归档
- git add -u && git commit --allow-empty -m "backup: before changes"   # ② 字面兜底，不得删除
+git add -u && git commit --allow-empty -m "backup: before changes"   # ② 字面兜底，不得删除
 bash script/linux/<existing-build-or-start>.sh (or test runner) — run-once baseline
 Baseline verified GREEN — proceed  (or: Baseline has N pre-existing failures → reported to user, logged to tests/verification_log.md, awaiting decision)
 ```
 "Build passed earlier" does NOT count — EVERY
-change-wave gets its own three lines. Record the verdict as the
+change-wave gets its own literal lines. Record the verdict as the
 FIRST entry under the task heading in `tests/verification_log.md` — the file,
 not narration, is what group 9 machine-checks. Pre-existing failures: report +
 ask (GUIDED) or ADR + proceed with failures quarantined by scope (AUTO).
 Skipping makes later failures unattributable — forbidden. Class DOC may
 state-skip with:
 `COV-9 skipped — reason: documentation-only change (no runtime to baseline-test)`;
diff --git a/scripts/assert_artifacts.py b/scripts/assert_artifacts.py
index ab20b90..c985b19 100644
--- a/scripts/assert_artifacts.py
+++ b/scripts/assert_artifacts.py
@@ -185,20 +185,25 @@ def _unquote_git(p: str) -> str:
 def _wave_paths(root, base):
     """(paths, deleted) for the change wave — cheap preflight before
     `git log -p`. `deleted` = D-status paths (R3: deletion-only paths are
     shrink and never count against the wave-size ceiling)."""
     paths = set()
     deleted = set()
-    def _absorb(status_out):
+    def _absorb(status_out, net_only=False):
+        # net_only=True feeds the NET diff (R3): a path is deletion-only iff
+        # its FINAL state is D — "ever deleted" laundered re-added live paths
+        # past the ceiling (review A PoC E1/E2).
         for l in status_out.splitlines():
             l = l.strip()
             if not l:
                 continue
             parts = l.split("\t")
             if len(parts) >= 2 and parts[0].startswith("D"):
                 deleted.add(parts[-1])
+            elif net_only and len(parts) >= 2:
+                deleted.discard(parts[-1])
     if base:
         rc, out = _git(root, "log", "--name-only", "--format=", f"{base}..HEAD")
         rc_s, out_s = _git(root, "log", "--name-status", "--format=", f"{base}..HEAD")
     else:
         rc, out = _git(root, "show", "--name-only", "--format=", "HEAD")
         rc_s, out_s = _git(root, "show", "--name-status", "--format=", "HEAD")
@@ -212,13 +217,17 @@ def _wave_paths(root, base):
         if rc == 0:
             paths.update(l for l in out.splitlines() if l.strip())
     for args in (["diff", "--name-status", "HEAD"],
                  ["diff", "--cached", "--name-status"]):
         rc, out = _git(root, *args)
         if rc == 0:
-            _absorb(out)
+            _absorb(out, net_only=True)
+    if base:
+        rc, out = _git(root, "diff", "--name-status", base, "HEAD")
+        if rc == 0:
+            _absorb(out, net_only=True)
     return paths, deleted
 
 
 def wave_diff_text(root):
     """Change-wave diff: PER-COMMIT patches of newest `backup: before changes`
     commit..HEAD (a net range diff would hide intra-wave add-then-remove),
@@ -232,28 +241,41 @@ def wave_diff_text(root):
     if key in WAVE_CACHE:
         return WAVE_CACHE[key]
     rc, _ = _git(root, "rev-parse", "--git-dir")
     if rc != 0:
         WAVE_CACHE[key] = ""
         return ""
-    base, _base_kind = wave_base(root)
+    base, base_kind = wave_base(root)
+    if base_kind == "wave-base-invalid":
+        global WAVE_TOO_LARGE
+        WAVE_TOO_LARGE = f"- wave-base: {base} is not a resolvable ancestor commit of HEAD (fail-closed: an invalid anchor must never shrink the wave)"
+        WAVE_CACHE[key] = ""
+        return ""
     paths, deleted = _wave_paths(root, base)
     # R3 (W18): pure deletions are shrink, not growth — a hygiene wave that
     # only removes files never trips the wave-size ceiling (ratchet semantics:
     # shrinkage is always allowed); the guidance names the hygiene commit.
     live_paths = paths - deleted
     if len(live_paths) > UNTRACKED_LIMIT:
         WAVE_TOO_LARGE = f"{len(live_paths)} paths > {UNTRACKED_LIMIT} ({len(deleted)} deletion-only path(s) excluded)"
         WAVE_CACHE[key] = ""
         return ""
     parts = []
     if base:
-        _, d = _git(root, "log", "-p", "--format=", f"{base}..HEAD")
+        rc_p, d = _git(root, "log", "-p", "--format=", f"{base}..HEAD")
+        if rc_p != 0:
+            WAVE_TOO_LARGE = f"git log {base}..HEAD failed — cannot materialize the wave (fail-closed)"
+            WAVE_CACHE[key] = ""
+            return ""
         parts.append(d)
     else:
-        _, d = _git(root, "show", "--format=", "HEAD")
+        rc_p, d = _git(root, "show", "--format=", "HEAD")
+        if rc_p != 0:
+            WAVE_TOO_LARGE = "git show HEAD failed — cannot materialize the wave (fail-closed)"
+            WAVE_CACHE[key] = ""
+            return ""
         parts.append(d)
     _, d = _git(root, "diff", "HEAD")
     parts.append(d)
     text = "\n".join(parts)
     if len(text.encode("utf-8", "replace")) > 16 * 1024 * 1024:
         WAVE_TOO_LARGE = f"diff {len(text)} bytes > 16 MiB"
@@ -752,14 +774,27 @@ def claim_without_coverage(vl: str, span=None):
     G4 (W18): scans ONLY the current task block (`span` = (start, end) 1-based
     raw line numbers; None = whole text) — historical blocks are out of scope
     (the W11 line-47 class: fixing history to satisfy a lint is log forgery),
     and `- claim-ack: <line ref> — <reason>` licenses the referenced line when
     a reason is stated (bare ack = no suppression)."""
     acks = {}
-    for m in CLAIM_ACK.finditer(vl):
-        acks[int(m.group(1))] = m.group(2).strip()
+    _ack_fence = False
+    for _ln, _line in enumerate(vl.splitlines(), 1):
+        if FENCE.match(_line):
+            _ack_fence = not _ack_fence
+            continue
+        if _ack_fence:
+            continue  # fenced examples license nothing (review A)
+        _am = CLAIM_ACK.match(_line.strip())
+        if not _am:
+            continue
+        _reason = _am.group(2).strip()
+        # reason lint (12b-grade): a vacuous ack is a bare suppression
+        if len(_reason) < 10 or re.fullmatch(r"(?i)[-?]*|none|n/?a|idk|unknown|tbd|ok|fine|yes", _reason):
+            continue
+        acks[int(_am.group(1))] = _reason
     hits = []
     in_fence = False
     for i, line in enumerate(vl.splitlines(), 1):
         if FENCE.match(line):
             in_fence = not in_fence
             continue
@@ -769,14 +804,14 @@ def claim_without_coverage(vl: str, span=None):
             continue
         stripped = line.strip()
         if not stripped or STRUCT_LINE.match(stripped) or EXEMPT_LINE.match(stripped):
             continue
         if CLAIM_ACK.match(stripped):
             continue
-        if i in acks:
-            continue
+        if i in acks and (span is None or span[0] <= i <= span[1]):
+            continue  # acks apply to the CURRENT block only (line refs must not retarget history)
         if CLAIM.search(stripped) and not COVER.search(stripped):
             hits.append((i, stripped[:80]))
     return hits
 
 
 def last_iter_block_span(vl: str):
@@ -793,28 +828,40 @@ def last_iter_block_span(vl: str):
         if not in_fence and l.startswith("## "):
             starts.append(i)
     bounds = starts + [len(lines) + 1]
     for k in range(len(starts) - 1, -1, -1):
         a, b = bounds[k], bounds[k + 1]
         block = "\n".join(lines[a - 1:b - 1])
-        if re.search(r"(?m)^## Task\b", block) or re.search(r"(?m)^- iter \d+ (?:PASS|FAIL)\b", block):
+        if re.search(r"(?m)^## Task\b", block) or re.search(
+                r"(?m)^- iter \d+ (?:PASS|FAIL|PARTIAL|PENDING|POST-HOC)\b", block):
             return (a, b - 1)
     return (1, len(lines))
 
 
 def wave_base(root):
     """G6: task-level wave anchor. The CURRENT task block's `- wave-base:
     <sha>` wins (a doc-only/COV-9-skipped wave never mints a fresh `backup:
     before changes` anchor, so the newest backup commit predates the task and
     the measured wave swallows earlier waves' code). Fallback = the previous
     behavior (newest backup commit), labeled so failures can name the fix."""
     vl = read(root / "tests" / "verification_log.md") or ""
     a, b = last_iter_block_span(vl)
-    block = "\n".join(vl.splitlines()[a - 1:b])
+    block = "\n".join(vl.splitlines()[a - 1:b - 1])
     for m in re.finditer(r"(?m)^- wave-base:\s*([0-9a-f]{7,40})\s*$", block):
-        return m.group(1), "wave-base"
+        cand = m.group(1)
+        # FAIL-CLOSED (review A Critical): the anchor comes from the
+        # agent-writable log, so it must resolve to a REAL commit that is an
+        # ANCESTOR of HEAD — an unvalidated sha silently empties the wave and
+        # blinds groups 14/15/16/18 at once (PoC: committed secret + bogus
+        # anchor passed clean). An unresolvable/non-ancestor anchor is a
+        # named failure, never a smaller wave.
+        rc1, _o1 = _git(root, "rev-parse", "--verify", "--quiet", cand + "^{commit}")
+        rc2, _o2 = _git(root, "merge-base", "--is-ancestor", cand, "HEAD")
+        if rc1 == 0 and rc2 == 0:
+            return cand, "wave-base"
+        return cand, "wave-base-invalid"
     rc, sha = _git(root, "log", "--format=%H", "-1", "--fixed-strings",
                    "--grep=backup: before changes")
     return (sha.strip() if rc == 0 and sha.strip() else ""), "backup-anchor"
 
 
 def _manifest_dirs(root: pathlib.Path, names):
@@ -869,12 +916,24 @@ def debt_baseline_read(root):
     try:
         return json.loads(read(root / DEBT_BASELINE) or "{}") or {}
     except Exception:
         return {}
 
 
+def debt_recorded_head(root):
+    """The COMMITTED `recorded` value (tamper anchor) or None when the
+    baseline is untracked/absent in HEAD."""
+    rc, out = _git(root, "show", "HEAD:" + DEBT_BASELINE)
+    if rc != 0:
+        return None
+    try:
+        return int((json.loads(out) or {}).get("largest-blob", {}).get("recorded"))
+    except Exception:
+        return None
+
+
 def largest_blob(root):
     """(max reachable blob bytes, ok) — shared by the group-21 ratchet and
     `--record-debt` (one measurement path, one number)."""
     rc, out = _git(root, "rev-list", "--objects", "--all")
     if rc != 0:
         return 0, False
@@ -911,15 +970,23 @@ def record_debt(root):
         old = int(bl[key].get("recorded", 0))
         bl[key]["recorded"] = min(old, max_blob)
         bl[key]["date"] = datetime.date.today().isoformat()
         print(f"record-debt: {key} updated {old} -> {bl[key]['recorded']} (shrink-only)")
     elif existed:
         print(f"record-debt: refusing NEW key {key!r} — a new baseline entry launders new debt "
-              f"(shrink-only ratchet; edit {DEBT_BASELINE} by hand with a reason if truly warranted)")
+              f"(shrink-only ratchet; a hand edit of {DEBT_BASELINE} is review-visible, never silent)")
         return 1
     else:
+        # tamper anchor (review A Critical): if git TRACKS the baseline but the
+        # working copy is gone, deletion-and-re-record must not launder grown
+        # debt as "pre-existing" — restore the committed baseline instead.
+        rc_g, _ = _git(root, "cat-file", "-e", "HEAD:" + DEBT_BASELINE)
+        if rc_g == 0:
+            print(f"record-debt: {DEBT_BASELINE} is tracked in HEAD but missing on disk — "
+                  f"restore it (`git checkout -- {DEBT_BASELINE}`); delete-and-re-record would launder new debt")
+            return 1
         bl[key] = {"key": "reachable-blob-max", "recorded": max_blob,
                    "date": datetime.date.today().isoformat(),
                    "reason": "pre-existing history blob (recorded once, shrink-only ratchet)"}
         print(f"record-debt: {key} recorded {max_blob} bytes")
     tests = root / "tests"
     tests.mkdir(exist_ok=True)
@@ -1041,13 +1108,29 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
     if not blob_ok:
         check(False, "repo-hygiene: git rev-list/cat-file failed — cannot verify the largest reachable blob (fail-closed)")
     else:
         _deb = debt_baseline_read(root).get("largest-blob")
         _mib = max_blob / 1024 / 1024
         if _deb:
-            _rec = int(_deb.get("recorded", 0))
+            try:
+                _rec = int(_deb.get("recorded", 0))
+            except (TypeError, ValueError):
+                _rec = -1
+            _rec_head = debt_recorded_head(root)
+            # tamper anchor (review A Critical): the COMMITTED baseline is the
+            # ratchet's truth. A hand-RAISED `recorded` launders debt and fails;
+            # an UNTRACKED baseline buys nothing above the hard ceiling (then
+            # nag until it is committed).
+            if _rec_head is not None and _rec > _rec_head:
+                check(False, f"repo-hygiene: tests/debt_baseline.json `recorded` RAISED above its committed value "
+                             f"({_rec} > {_rec_head}) — growth is never grandfathered; restore the committed baseline")
+            elif _rec_head is None and max_blob > BLOB_FAIL:
+                check(False, f"repo-hygiene: largest blob {_mib:.1f} MiB > 40 MiB with an UNTRACKED debt baseline — "
+                             f"commit tests/debt_baseline.json (the tamper anchor) or move the blob to LFS/releases (A10.1)")
+            elif _rec < 0:
+                check(False, "repo-hygiene: tests/debt_baseline.json `recorded` is not an integer — repair the baseline (fail-closed)")
             if max_blob > _rec:
                 check(False, f"repo-hygiene: largest blob {_mib:.1f} MiB GREW beyond the recorded debt baseline "
                              f"{_rec / 1024 / 1024:.1f} MiB (tests/debt_baseline.json — {_deb.get('reason', 'no reason')}) "
                              f"— debt may shrink or hold, never grow (A10.1 ratchet)")
             elif max_blob > BLOB_WARN:
                 warn(f"repo-hygiene: largest blob {_mib:.1f} MiB held at baseline "
diff --git a/scripts/evidence_seal.py b/scripts/evidence_seal.py
index a6dfba4..5b5fcfd 100644
--- a/scripts/evidence_seal.py
+++ b/scripts/evidence_seal.py
@@ -166,12 +166,20 @@ def main():
     _prof_name = str(_prof.get("profile") or _prof.get("kind") or "")
     cited = sorted(set("tests/" + r for r in MEDIA_RE.findall(log + "\n" + acc)) |
                    set("tests/" + r for r in TRACE_RE.findall(log + "\n" + acc)))
     if _prof_name in ("cli", "library"):
         cited = sorted(set(cited) |
                        set("tests/" + r for r in EVIDENCE_RE.findall(log + "\n" + acc)))
+    # self-referential subjects are NEVER bound (review A): the log/acceptance
+    # and the seal's own files are mutated BY the workflow (the mandated
+    # post-assert log append, the new-task acceptance rewrite, re-sealing) —
+    # binding them creates a tamper trap that can never converge.
+    SELF_REFS = {"tests/verification_log.md", "tests/acceptance.md",
+                 "tests/evidence_manifest.json", "tests/test_baseline.json",
+                 "tests/debt_baseline.json", "tests/working_note.md"}
+    cited = [c for c in cited if c not in SELF_REFS]
     files = {}
     for rel in cited:
         p = root / rel
         if p.is_file() and p.stat().st_size > 0:
             files[rel] = {"sha256": sha256_file(p), "size": p.stat().st_size}
 
diff --git a/scripts/make_review_package.sh b/scripts/make_review_package.sh
new file mode 100755
index 0000000..01cb8cb
--- /dev/null
+++ b/scripts/make_review_package.sh
@@ -0,0 +1,35 @@
+#!/usr/bin/env bash
+# make_review_package.sh — assemble ONE self-contained file for an A4.9
+# reviewer (T1, W18): log slice + stat + -U10 diff for a commit range.
+# Reviewers get a FILE, never a raw diff dump to reconstruct (漏字段 was the
+# manual-assembly incident class).
+#
+#   bash scripts/make_review_package.sh <BASE> <HEAD> [outfile]
+set -euo pipefail
+BASE="${1:?usage: make_review_package.sh <BASE> <HEAD> [outfile]}"
+HEAD_SHA="${2:?usage: make_review_package.sh <BASE> <HEAD> [outfile]}"
+OUT="${3:-tests/review_package.md}"
+cd "$(dirname "$0")/.."
+mkdir -p "$(dirname "$OUT")"
+{
+  echo "# Review Package — $(date -u +%Y-%m-%dT%H:%M:%SZ)"
+  echo
+  echo "Range: ${BASE}..${HEAD_SHA}"
+  echo
+  echo "## Task context"
+  echo "- acceptance: tests/acceptance.md (criteria the change must satisfy)"
+  echo "- iteration log: tests/verification_log.md (claims under review)"
+  echo
+  echo "## git log --oneline (the range's commits)"
+  git log --oneline "${BASE}..${HEAD_SHA}"
+  echo
+  echo "## git diff --stat"
+  git diff --stat "${BASE}..${HEAD_SHA}"
+  echo
+  echo "## git diff -U10"
+  git diff -U10 "${BASE}..${HEAD_SHA}"
+  echo
+  echo "## Uncommitted / untracked (if any)"
+  git status --porcelain || true
+} > "$OUT"
+echo "review package written: $OUT ($(wc -l < "$OUT") lines)"
diff --git a/scripts/record_evidence.sh b/scripts/record_evidence.sh
new file mode 100755
index 0000000..9e213b5
--- /dev/null
+++ b/scripts/record_evidence.sh
@@ -0,0 +1,38 @@
+#!/usr/bin/env bash
+# record_evidence.sh — the ONLY sanctioned writer of machine values into
+# tests/verification_log.md (G5, W18): git HEAD, UTC time and file hashes are
+# CAPTURED here and copied verbatim — hand-typed hex is the incident class
+# (a 63-char sha reached the log and only an adversarial review caught it).
+#
+#   bash scripts/record_evidence.sh --note "what this evidence shows"
+#   bash scripts/record_evidence.sh --note "…" --hash tests/w18/final-build.log
+#
+# Appends ONE `- record:` line per invocation. Never edit the line afterwards.
+set -euo pipefail
+# run from the PROJECT root (cwd is the project — like assert_artifacts.py
+# run from a project copy); paths below are project-relative.
+NOTE=""; HASHES=""
+while [ $# -gt 0 ]; do
+  case "$1" in
+    --note) NOTE="${2:-}"; shift 2 ;;
+    --hash) HASHES="$HASHES ${2:-}"; shift 2 ;;
+    *) echo "unknown arg: $1" >&2; exit 2 ;;
+  esac
+done
+[ -n "$NOTE" ] || { echo "record_evidence.sh: --note is required" >&2; exit 2; }
+# one line per invocation: newlines in --note could smuggle fake log entries
+# (- iter N PASS / - test-change: / - secret-approved:) through the sanctioned
+# machine-writer channel (review A).
+NOTE=$(printf %s "$NOTE" | tr '\n\r' '  ')
+TS=$(date -u +%Y-%m-%dT%H:%M:%SZ)
+HEAD_SHA=$(git rev-parse HEAD 2>/dev/null || echo "no-git")
+LINE="- record: ${TS} | HEAD ${HEAD_SHA}"
+for h in $HASHES; do
+  [ -f "$h" ] || { echo "record_evidence.sh: no such file: $h" >&2; exit 2; }
+  if command -v sha256sum >/dev/null 2>&1; then D=$(sha256sum "$h" | cut -d' ' -f1); else D=$(shasum -a 256 "$h" | cut -d' ' -f1); fi
+  LINE="$LINE | $h sha256=$D"
+done
+LINE="$LINE | note: $NOTE"
+mkdir -p tests
+printf '%s\n' "$LINE" >> tests/verification_log.md
+echo "recorded: $LINE"
diff --git a/tests/assert_artifacts.py b/tests/assert_artifacts.py
index ab20b90..c985b19 100644
--- a/tests/assert_artifacts.py
+++ b/tests/assert_artifacts.py
@@ -185,20 +185,25 @@ def _unquote_git(p: str) -> str:
 def _wave_paths(root, base):
     """(paths, deleted) for the change wave — cheap preflight before
     `git log -p`. `deleted` = D-status paths (R3: deletion-only paths are
     shrink and never count against the wave-size ceiling)."""
     paths = set()
     deleted = set()
-    def _absorb(status_out):
+    def _absorb(status_out, net_only=False):
+        # net_only=True feeds the NET diff (R3): a path is deletion-only iff
+        # its FINAL state is D — "ever deleted" laundered re-added live paths
+        # past the ceiling (review A PoC E1/E2).
         for l in status_out.splitlines():
             l = l.strip()
             if not l:
                 continue
             parts = l.split("\t")
             if len(parts) >= 2 and parts[0].startswith("D"):
                 deleted.add(parts[-1])
+            elif net_only and len(parts) >= 2:
+                deleted.discard(parts[-1])
     if base:
         rc, out = _git(root, "log", "--name-only", "--format=", f"{base}..HEAD")
         rc_s, out_s = _git(root, "log", "--name-status", "--format=", f"{base}..HEAD")
     else:
         rc, out = _git(root, "show", "--name-only", "--format=", "HEAD")
         rc_s, out_s = _git(root, "show", "--name-status", "--format=", "HEAD")
@@ -212,13 +217,17 @@ def _wave_paths(root, base):
         if rc == 0:
             paths.update(l for l in out.splitlines() if l.strip())
     for args in (["diff", "--name-status", "HEAD"],
                  ["diff", "--cached", "--name-status"]):
         rc, out = _git(root, *args)
         if rc == 0:
-            _absorb(out)
+            _absorb(out, net_only=True)
+    if base:
+        rc, out = _git(root, "diff", "--name-status", base, "HEAD")
+        if rc == 0:
+            _absorb(out, net_only=True)
     return paths, deleted
 
 
 def wave_diff_text(root):
     """Change-wave diff: PER-COMMIT patches of newest `backup: before changes`
     commit..HEAD (a net range diff would hide intra-wave add-then-remove),
@@ -232,28 +241,41 @@ def wave_diff_text(root):
     if key in WAVE_CACHE:
         return WAVE_CACHE[key]
     rc, _ = _git(root, "rev-parse", "--git-dir")
     if rc != 0:
         WAVE_CACHE[key] = ""
         return ""
-    base, _base_kind = wave_base(root)
+    base, base_kind = wave_base(root)
+    if base_kind == "wave-base-invalid":
+        global WAVE_TOO_LARGE
+        WAVE_TOO_LARGE = f"- wave-base: {base} is not a resolvable ancestor commit of HEAD (fail-closed: an invalid anchor must never shrink the wave)"
+        WAVE_CACHE[key] = ""
+        return ""
     paths, deleted = _wave_paths(root, base)
     # R3 (W18): pure deletions are shrink, not growth — a hygiene wave that
     # only removes files never trips the wave-size ceiling (ratchet semantics:
     # shrinkage is always allowed); the guidance names the hygiene commit.
     live_paths = paths - deleted
     if len(live_paths) > UNTRACKED_LIMIT:
         WAVE_TOO_LARGE = f"{len(live_paths)} paths > {UNTRACKED_LIMIT} ({len(deleted)} deletion-only path(s) excluded)"
         WAVE_CACHE[key] = ""
         return ""
     parts = []
     if base:
-        _, d = _git(root, "log", "-p", "--format=", f"{base}..HEAD")
+        rc_p, d = _git(root, "log", "-p", "--format=", f"{base}..HEAD")
+        if rc_p != 0:
+            WAVE_TOO_LARGE = f"git log {base}..HEAD failed — cannot materialize the wave (fail-closed)"
+            WAVE_CACHE[key] = ""
+            return ""
         parts.append(d)
     else:
-        _, d = _git(root, "show", "--format=", "HEAD")
+        rc_p, d = _git(root, "show", "--format=", "HEAD")
+        if rc_p != 0:
+            WAVE_TOO_LARGE = "git show HEAD failed — cannot materialize the wave (fail-closed)"
+            WAVE_CACHE[key] = ""
+            return ""
         parts.append(d)
     _, d = _git(root, "diff", "HEAD")
     parts.append(d)
     text = "\n".join(parts)
     if len(text.encode("utf-8", "replace")) > 16 * 1024 * 1024:
         WAVE_TOO_LARGE = f"diff {len(text)} bytes > 16 MiB"
@@ -752,14 +774,27 @@ def claim_without_coverage(vl: str, span=None):
     G4 (W18): scans ONLY the current task block (`span` = (start, end) 1-based
     raw line numbers; None = whole text) — historical blocks are out of scope
     (the W11 line-47 class: fixing history to satisfy a lint is log forgery),
     and `- claim-ack: <line ref> — <reason>` licenses the referenced line when
     a reason is stated (bare ack = no suppression)."""
     acks = {}
-    for m in CLAIM_ACK.finditer(vl):
-        acks[int(m.group(1))] = m.group(2).strip()
+    _ack_fence = False
+    for _ln, _line in enumerate(vl.splitlines(), 1):
+        if FENCE.match(_line):
+            _ack_fence = not _ack_fence
+            continue
+        if _ack_fence:
+            continue  # fenced examples license nothing (review A)
+        _am = CLAIM_ACK.match(_line.strip())
+        if not _am:
+            continue
+        _reason = _am.group(2).strip()
+        # reason lint (12b-grade): a vacuous ack is a bare suppression
+        if len(_reason) < 10 or re.fullmatch(r"(?i)[-?]*|none|n/?a|idk|unknown|tbd|ok|fine|yes", _reason):
+            continue
+        acks[int(_am.group(1))] = _reason
     hits = []
     in_fence = False
     for i, line in enumerate(vl.splitlines(), 1):
         if FENCE.match(line):
             in_fence = not in_fence
             continue
@@ -769,14 +804,14 @@ def claim_without_coverage(vl: str, span=None):
             continue
         stripped = line.strip()
         if not stripped or STRUCT_LINE.match(stripped) or EXEMPT_LINE.match(stripped):
             continue
         if CLAIM_ACK.match(stripped):
             continue
-        if i in acks:
-            continue
+        if i in acks and (span is None or span[0] <= i <= span[1]):
+            continue  # acks apply to the CURRENT block only (line refs must not retarget history)
         if CLAIM.search(stripped) and not COVER.search(stripped):
             hits.append((i, stripped[:80]))
     return hits
 
 
 def last_iter_block_span(vl: str):
@@ -793,28 +828,40 @@ def last_iter_block_span(vl: str):
         if not in_fence and l.startswith("## "):
             starts.append(i)
     bounds = starts + [len(lines) + 1]
     for k in range(len(starts) - 1, -1, -1):
         a, b = bounds[k], bounds[k + 1]
         block = "\n".join(lines[a - 1:b - 1])
-        if re.search(r"(?m)^## Task\b", block) or re.search(r"(?m)^- iter \d+ (?:PASS|FAIL)\b", block):
+        if re.search(r"(?m)^## Task\b", block) or re.search(
+                r"(?m)^- iter \d+ (?:PASS|FAIL|PARTIAL|PENDING|POST-HOC)\b", block):
             return (a, b - 1)
     return (1, len(lines))
 
 
 def wave_base(root):
     """G6: task-level wave anchor. The CURRENT task block's `- wave-base:
     <sha>` wins (a doc-only/COV-9-skipped wave never mints a fresh `backup:
     before changes` anchor, so the newest backup commit predates the task and
     the measured wave swallows earlier waves' code). Fallback = the previous
     behavior (newest backup commit), labeled so failures can name the fix."""
     vl = read(root / "tests" / "verification_log.md") or ""
     a, b = last_iter_block_span(vl)
-    block = "\n".join(vl.splitlines()[a - 1:b])
+    block = "\n".join(vl.splitlines()[a - 1:b - 1])
     for m in re.finditer(r"(?m)^- wave-base:\s*([0-9a-f]{7,40})\s*$", block):
-        return m.group(1), "wave-base"
+        cand = m.group(1)
+        # FAIL-CLOSED (review A Critical): the anchor comes from the
+        # agent-writable log, so it must resolve to a REAL commit that is an
+        # ANCESTOR of HEAD — an unvalidated sha silently empties the wave and
+        # blinds groups 14/15/16/18 at once (PoC: committed secret + bogus
+        # anchor passed clean). An unresolvable/non-ancestor anchor is a
+        # named failure, never a smaller wave.
+        rc1, _o1 = _git(root, "rev-parse", "--verify", "--quiet", cand + "^{commit}")
+        rc2, _o2 = _git(root, "merge-base", "--is-ancestor", cand, "HEAD")
+        if rc1 == 0 and rc2 == 0:
+            return cand, "wave-base"
+        return cand, "wave-base-invalid"
     rc, sha = _git(root, "log", "--format=%H", "-1", "--fixed-strings",
                    "--grep=backup: before changes")
     return (sha.strip() if rc == 0 and sha.strip() else ""), "backup-anchor"
 
 
 def _manifest_dirs(root: pathlib.Path, names):
@@ -869,12 +916,24 @@ def debt_baseline_read(root):
     try:
         return json.loads(read(root / DEBT_BASELINE) or "{}") or {}
     except Exception:
         return {}
 
 
+def debt_recorded_head(root):
+    """The COMMITTED `recorded` value (tamper anchor) or None when the
+    baseline is untracked/absent in HEAD."""
+    rc, out = _git(root, "show", "HEAD:" + DEBT_BASELINE)
+    if rc != 0:
+        return None
+    try:
+        return int((json.loads(out) or {}).get("largest-blob", {}).get("recorded"))
+    except Exception:
+        return None
+
+
 def largest_blob(root):
     """(max reachable blob bytes, ok) — shared by the group-21 ratchet and
     `--record-debt` (one measurement path, one number)."""
     rc, out = _git(root, "rev-list", "--objects", "--all")
     if rc != 0:
         return 0, False
@@ -911,15 +970,23 @@ def record_debt(root):
         old = int(bl[key].get("recorded", 0))
         bl[key]["recorded"] = min(old, max_blob)
         bl[key]["date"] = datetime.date.today().isoformat()
         print(f"record-debt: {key} updated {old} -> {bl[key]['recorded']} (shrink-only)")
     elif existed:
         print(f"record-debt: refusing NEW key {key!r} — a new baseline entry launders new debt "
-              f"(shrink-only ratchet; edit {DEBT_BASELINE} by hand with a reason if truly warranted)")
+              f"(shrink-only ratchet; a hand edit of {DEBT_BASELINE} is review-visible, never silent)")
         return 1
     else:
+        # tamper anchor (review A Critical): if git TRACKS the baseline but the
+        # working copy is gone, deletion-and-re-record must not launder grown
+        # debt as "pre-existing" — restore the committed baseline instead.
+        rc_g, _ = _git(root, "cat-file", "-e", "HEAD:" + DEBT_BASELINE)
+        if rc_g == 0:
+            print(f"record-debt: {DEBT_BASELINE} is tracked in HEAD but missing on disk — "
+                  f"restore it (`git checkout -- {DEBT_BASELINE}`); delete-and-re-record would launder new debt")
+            return 1
         bl[key] = {"key": "reachable-blob-max", "recorded": max_blob,
                    "date": datetime.date.today().isoformat(),
                    "reason": "pre-existing history blob (recorded once, shrink-only ratchet)"}
         print(f"record-debt: {key} recorded {max_blob} bytes")
     tests = root / "tests"
     tests.mkdir(exist_ok=True)
@@ -1041,13 +1108,29 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
     if not blob_ok:
         check(False, "repo-hygiene: git rev-list/cat-file failed — cannot verify the largest reachable blob (fail-closed)")
     else:
         _deb = debt_baseline_read(root).get("largest-blob")
         _mib = max_blob / 1024 / 1024
         if _deb:
-            _rec = int(_deb.get("recorded", 0))
+            try:
+                _rec = int(_deb.get("recorded", 0))
+            except (TypeError, ValueError):
+                _rec = -1
+            _rec_head = debt_recorded_head(root)
+            # tamper anchor (review A Critical): the COMMITTED baseline is the
+            # ratchet's truth. A hand-RAISED `recorded` launders debt and fails;
+            # an UNTRACKED baseline buys nothing above the hard ceiling (then
+            # nag until it is committed).
+            if _rec_head is not None and _rec > _rec_head:
+                check(False, f"repo-hygiene: tests/debt_baseline.json `recorded` RAISED above its committed value "
+                             f"({_rec} > {_rec_head}) — growth is never grandfathered; restore the committed baseline")
+            elif _rec_head is None and max_blob > BLOB_FAIL:
+                check(False, f"repo-hygiene: largest blob {_mib:.1f} MiB > 40 MiB with an UNTRACKED debt baseline — "
+                             f"commit tests/debt_baseline.json (the tamper anchor) or move the blob to LFS/releases (A10.1)")
+            elif _rec < 0:
+                check(False, "repo-hygiene: tests/debt_baseline.json `recorded` is not an integer — repair the baseline (fail-closed)")
             if max_blob > _rec:
                 check(False, f"repo-hygiene: largest blob {_mib:.1f} MiB GREW beyond the recorded debt baseline "
                              f"{_rec / 1024 / 1024:.1f} MiB (tests/debt_baseline.json — {_deb.get('reason', 'no reason')}) "
                              f"— debt may shrink or hold, never grow (A10.1 ratchet)")
             elif max_blob > BLOB_WARN:
                 warn(f"repo-hygiene: largest blob {_mib:.1f} MiB held at baseline "
diff --git a/tests/decisions.md b/tests/decisions.md
index 7a7661f..9668733 100644
--- a/tests/decisions.md
+++ b/tests/decisions.md
@@ -314,6 +314,14 @@ D-W18-3 | trigger: spec-test-conflict — `tests/plugin_compat_test.mjs` E3-audi
 
 D-W18-4 | trigger: 计划 G1 规格 item 2 的"早期波次豁免"字面条件是"seal 不存在"，但 W12 与本波实测的 wave 开场态是"上一波 seal 存在、fingerprint 因新 backup 锚点必然 stale"（本波第一笔 tests/ 写入即复现 30+ banner 同类误报） | options: (a) 字面实现（stale 一律 BLOCK，开场继续刷屏） (b) 按 item 2 的原则"封印义务在首次绿测之后才成立"，bootstrap 豁免同时覆盖 no-seal 与 stale (c) 放弃三态 | chosen: (b) | why: item 2 的原则与 SOTA（OWASP CVE-lite first-run baseline：无基线=引导态非违规）都指向"无绿证据可封时不出 BLOCK"；(a) 保留 W12 误报的主要来源，等于没降噪；(b) 仅在当前任务块无 `- iter N PASS` 时降级 WARN，首次绿测后 stale/missing 照旧 BLOCK（牙齿不减，S47/D10b 钉住） | revisit-if: 出现"bootstrap 窗口内真篡改未被拦"的实测案例
 
 D-W18-5 | trigger: 计划 §0 测试计划写"plugin 用 scripts/audit_selftest.mjs"，但 gate plugin 的既有 seam 是 tests/plugin_compat_test.mjs（audit_selftest 只驱动 audit 侧）；tests/test_assert_groups.py 此前无人在 build 中运行 | options: (a) 按计划字面把 gate 用例塞进 audit_selftest (b) 用例落既有 seam（compat D 系 + test_assert_groups S 系）并把 test_assert_groups.py 并入 script/linux/start.sh (c) 不并入 build | chosen: (b) | why: 既有 seam 优先（少造新面、复用现成 fixture/loader）；不进 build 的回归=没人跑的回归；start.sh 只增检查不减 | revisit-if: 两个 harness 出现重复覆盖需合并归口
 
 D-W18-6 | trigger: A4.9 复审 Important（Security）——`releaseStale` 的 "new-task" 释放键只看 tests/acceptance.md mtime，外会话/bash 触碰该文件即可为 latch 持有者解锁（D3 关闭的 subagent 绕过的两步变体），属波外既有缺口（规则 2026-10-02 定型，本波 diff 未触碰） | options: (a) 本波内改为"重写须归因于 latch 所属会话"（beforeWrite 记 newTaskArm） (b) ADR 移交下一波（连同 T29-T32 fixture 归因重定） (c) 不处理 | chosen: (b) | why: (a) 需重定 latch 释放语义并重排 T29-T32 多个 fixture（fixture-drift 级联风险，fix_selftest_fixture_drift 教训），超出本波"降噪+runbook+必修回归"范围；(c) 留下已知绕过；(b) 以 ADR+记忆显式挂账，revisit 条件明确 | revisit-if: W18 第 2 批开工（与 G3 既有债 ratchet 同批处理）或观察到该绕过的实际利用
+
+# Decisions — W18 sync + D1 + 批 2/3（2026-10-21，同日第二波）
+
+D-W18-6b | trigger: 用户指示「同步 + 剩下的事情完成」，批 2/3 开工，D-W18-6 移交项提前实施 | options: 维持 (b) 移交 | 改 (a) 本波实施 | chosen: (a) | why: 用户明确要求完成全部剩余项；实现按最小面落地（beforeWrite 记 per-session newTaskArms + releaseStale 归因校验 + T29c/T29d PoC 回归），复审 A 的 clobber 死锁与相对路径死锁同波修复 | revisit-if: 无（已实施；发现新绕过按 A4.9 流程补测）
+
+D-W18-7 | trigger: spec-test-conflict（G4 规格内部矛盾）——计划 G4 修改规格写「EXEMPT_LINE 扩到 (PASS|FAIL|PARTIAL|PENDING|POST-HOC)」，而其验收写「`- iter 1 PASS: verified X` 无 coverage 仍报」（两者不可同真） | options: (a) 按 item 字面全豁免（验收 bullet 2 永不可过） (b) 按验收实现：PASS/FAIL 为结果声明保持可查，仅 PARTIAL/PENDING/POST-HOC（进度状态）豁免，claim-ack 为抑制通道 (c) 保持现状 | chosen: (b) | why: 验收是用户所有物且更具体（逐条给出输入/输出）；(b) 与其三例逐字一致，且符合 G4 自述 SOTA（Google style：抑制须带理由可检索）；W11 历史行问题由「只扫当前块」单独解决 | revisit-if: 用户裁决 item 1 字面优先（一行正则可回退）
+
+D-W18-8 | trigger: A4.9 双对抗复审（批 2/3）判 not-shippable：Critical 3（- wave-base 未校验致 14/15/16/C1 可被一行日志致盲 · 棘轮硬顶可被手改 debt_baseline 绕过 · G5 seal 自引用陷阱）+ 死锁/合规若干 | options: (a) 全部修复 (b) 部分修复+挂账 (c) 放行 | chosen: (a) | why: 三个 Critical 全是"代理可控输入接测量"的校验洞，修复面小（sha 须为 HEAD 祖先且 fail-closed · 40 MiB 硬顶无条件 + 债基线 git 锚定拒重录 · seal 排除 log/acceptance/自身文件）；死锁项（arm clobber · 相对路径 · 失实 block 文案）与合规项（脚本入 commit · T1 补 log 段 · COVER 表移出 rows 表）同波修毕 | revisit-if: 复审轮 2 仍判 open 的条目挂账至下一波
diff --git a/tests/test_assert_groups.py b/tests/test_assert_groups.py
index 3da98cc..e0c0fab 100644
--- a/tests/test_assert_groups.py
+++ b/tests/test_assert_groups.py
@@ -871,12 +871,13 @@ def main():
         f"rc={r.returncode} hint={('record-debt' in out53)}")
 
     # S54 — G3 ratchet: `--record-debt` records it once → the same blob is
     # WARN `held at baseline` and no longer FAILS (existing debt does not
     # block the next wave).
     r_rec = run([sys.executable, "tests/assert_artifacts.py", "--record-debt"], fx.d)
+    fx.commit("record existing blob debt (shrink-only baseline)")  # the committed baseline is the ratchet's tamper anchor
     r = run([sys.executable, "tests/assert_artifacts.py", "--existing", "--final"], fx.d)
     out54 = r.stdout + r.stderr
     ok54 = r_rec.returncode == 0 and r.returncode == 0 and "held at baseline" in out54
     rec("S54 G3 --record-debt → WARN `held at baseline`, exit 0", ok54,
         f"rec_rc={r_rec.returncode} rc={r.returncode} held={('held at baseline' in out54)} "
         f"fails={[l for l in out54.splitlines() if l.startswith('  - ')][:2]}")
@@ -1062,12 +1063,30 @@ def main():
     out65 = r.stdout + r.stderr
     ok65 = (r_rec.returncode == 0 and "- record:" in log_txt and "sha256=" in log_txt
             and "suspected hand-typed sha" not in out65)
     rec("S65 G5 record_evidence.sh captures machine sha (64 hex, lint-clean)", ok65,
         f"rec_rc={r_rec.returncode} line={('- record:' in log_txt)} lint_clean={('suspected hand-typed sha' not in out65)}")
 
+    # S66 — G3 tamper anchor: hand-RAISING `recorded` above the committed
+    # value fails (review A PoC: raised baseline neutralized the ratchet).
+    fx = Fx()
+    fx.write("assets/big.bin", "0" * (41 * 1024 * 1024))
+    fx.commit("large blob")
+    run(["git", "commit", "-q", "--allow-empty", "-m", "backup: before changes"], fx.d)
+    run([sys.executable, "tests/assert_artifacts.py", "--record-debt"], fx.d)
+    fx.commit("record debt")
+    bl = _json.loads((fx.d / "tests" / "debt_baseline.json").read_text())
+    for k in bl:
+        bl[k]["recorded"] = 10 * 1024 * 1024 * 1024
+    (fx.d / "tests" / "debt_baseline.json").write_text(_json.dumps(bl))
+    r = run([sys.executable, "tests/assert_artifacts.py", "--existing", "--final"], fx.d)
+    out66 = r.stdout + r.stderr
+    ok66 = r.returncode == 1 and "RAISED above its committed value" in out66
+    rec("S66 G3 hand-raised debt baseline → FAIL (committed anchor is the truth)", ok66,
+        f"rc={r.returncode} raised={('RAISED above its committed value' in out66)}")
+
     fails = [n for n, ok, _ in RESULTS if not ok]
     print(f"\n=== {len(RESULTS) - len(fails)}/{len(RESULTS)} pass" +
           (f" — FAILED: {', '.join(fails)}" if fails else " ==="))
     return 1 if fails else 0
 
 
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index 05fdb03..a21ac46 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -827,15 +827,14 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       // (legacy boolean form) — label it as such, not as a fleet of unknowns.
       const reason = latch.ts === 0
         ? "legacy-state"
         : age > ttlHours * 3_600_000
           ? "ttl-expiry"
           : cur && latch.sessionID === cur && acceptanceMtime(root) > latch.ts
-              && state.roots[root].newTaskArm
-              && state.roots[root].newTaskArm.sessionID === latch.sessionID
-              && state.roots[root].newTaskArm.ts > latch.ts
+              && state.roots[root].newTaskArms
+              && state.roots[root].newTaskArms[latch.sessionID] > latch.ts
             ? "new-task"
             : null
       if (!reason) return null
       const rec = { ts: Date.now(), from: latch.sessionID || "unknown", bad: latch.bad, reason, via, by: cur || via }
       entry.red = null
       if (!Array.isArray(entry.redReleases)) entry.redReleases = []
@@ -2240,23 +2239,28 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     // D-W18-6 (W18 review Important): the "new-task" release key is
     // ATTRIBUTION-GATED. Only a tests/acceptance.md write observed for the
     // LATCHING session arms it — a foreign session's write (or a bash
     // touch/git checkout that never reaches this hook) can no longer unlock
     // somebody else's RED latch (the two-step variant of the D3 bypass).
     if (filePath && isTestDirPath(root, filePath) && /(^|[\\/])acceptance\.md$/.test(filePath)) {
-      state.roots[root].newTaskArm = { sessionID: cur || null, ts: Date.now() }
+      // per-session arms (review A: a single slot let a FOREIGN acceptance
+      // write clobber the owner's arm and grief its legitimate release);
+      // bounded map, newest ts per session wins.
+      const entryA = state.roots[root]
+      if (!entryA.newTaskArms || typeof entryA.newTaskArms !== "object") entryA.newTaskArms = {}
+      entryA.newTaskArms[cur || "(none)"] = Date.now()
       flush()
       return null
     }
     releaseStale(root, cur, "write")
     const latch = readLatch(state.roots[root])
     if (!latch) return null
     if (filePath && isTestDirPath(root, filePath)) return null
     const selfLatched = cur === latch.sessionID
     return selfLatched
-      ? "GATE-BLOCKED (vibeweaver-audit): YOUR session's mechanical audit is RED — read tests/gate_audit.md. To unblock: fix each [BAD] item (any test directory — tests/, dev/tests/, … — stays writable: repair the missing evidence and append `- audit-fix: …` entries to tests/verification_log.md), then re-emit a corrected [Verification Gate] line in your reply. The audit re-runs at every session idle and re-checks on every write. Starting a NEW task in this session? Per protocol write tests/acceptance.md first (Step 1 — tests/ is writable right now): a post-latch acceptance rewrite auto-releases the latch on your next gated write (journaled as new-task) — no other session, no TTL wait, no VIBEWEAVER_AUDIT=off needed; the old wave's debt stays in tests/gate_audit.md and your new wave's own final audit re-checks everything. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
+      ? "GATE-BLOCKED (vibeweaver-audit): YOUR session's mechanical audit is RED — read tests/gate_audit.md. To unblock: fix each [BAD] item (any test directory — tests/, dev/tests/, … — stays writable: repair the missing evidence and append `- audit-fix: …` entries to tests/verification_log.md), then re-emit a corrected [Verification Gate] line in your reply. The audit re-runs at every session idle and re-checks on every write. Starting a NEW task in this session? Per protocol write tests/acceptance.md first (Step 1 — tests/ is writable right now): a post-latch acceptance rewrite BY THE WRITE/EDIT TOOL (hook-observed; bash touches do not count — D-W18-6 attribution) auto-releases the latch on your next gated write (journaled as new-task) — no other session, no TTL wait, no VIBEWEAVER_AUDIT=off needed; the old wave's debt stays in tests/gate_audit.md and your new wave's own final audit re-checks everything. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
       : "GATE-BLOCKED (vibeweaver-audit): a mechanical RED latch for this project is still pending — read tests/gate_audit.md. The latch belongs to the session that earned it and does NOT release on other sessions' writes (D3: subagent/task-tool writes count as foreign). It releases only on that session's own new task (tests/acceptance.md rewritten after the latch) or after the red TTL (default 24h). Any test directory (tests/, dev/tests/, …) stays writable so evidence can be repaired. Escalate via VIBEWEAVER_AUDIT=off only with user consent."
   }
 
   // Session-idle driver (v1 "session.idle"; v2 "session.status" idle).
   const handleIdle = async (sessionID) => {
     if (typeof sessionID !== "string" || !sessionID) return
@@ -2388,16 +2392,18 @@ async function server({ client, directory }) {
     // it right here, so a truncated or dead session can never hold the next
     // task hostage. Any test/tests directory stays writable so evidence
     // fixes never deadlock.
     "tool.execute.before": async (input, output) => {
       if (!input || (input.tool !== "write" && input.tool !== "edit")) return
       const args = (input && input.args) || (output && output.args) || {}
+      let fp = writePathFromArgs(args)
+      if (fp && !path.isAbsolute(fp) && directory) fp = path.resolve(directory, fp) // relative args.path (review A deadlock)
       const msg = m.beforeWrite({
         tool: input.tool,
         sessionID: input.sessionID,
-        filePath: writePathFromArgs(args),
+        filePath: fp,
       })
       if (msg) throw new Error(msg)
     },
     event: async ({ event }) => {
       if (!event || !event.type || !event.properties) return
       const props = event.properties
@@ -2481,16 +2487,18 @@ async function setup(ctx) {
       if (!event) return
       // pass input through AS-IS: observeToolStart treats a missing input as
       // unknown args (never fabricate the `{}` identity — acceptance #4)
       const rawInput = event.input && typeof event.input === "object" ? event.input : null
       if (event.tool === "write" || event.tool === "edit") {
         const args = rawInput || {}
+        let fp = writePathFromArgs(args)
+        if (fp && !path.isAbsolute(fp)) fp = path.resolve(directory || process.cwd(), fp) // relative args.path
         const msg = m.beforeWrite({
           tool: event.tool,
           sessionID: event.sessionID,
-          filePath: writePathFromArgs(args),
+          filePath: fp,
         })
         if (msg) throw new Error(msg)
       }
       m.observeToolStart(event.sessionID, event.tool, rawInput, typeof event.messageID === "string" ? event.messageID : "", typeof event.id === "string" ? event.id : undefined)
     })
   )
diff --git a/vibeweaver-gate.js b/vibeweaver-gate.js
index cab2816..2ea5ba8 100644
--- a/vibeweaver-gate.js
+++ b/vibeweaver-gate.js
@@ -1021,12 +1021,15 @@ function recordMemoryDelivery(root, kind) {
 //   null                                   — clean
 // Ordering mirrors the legacy v1 hook: a blocking result short-circuits
 // BEFORE the stall observer records the op (a blocked write is not a
 // landed write).
 function gateCheckWrite(directory, filePath) {
   if (process.env.VIBEWEAVER_GATE === "off") return Promise.resolve(null)
+  // relative args.path resolves against the host directory (review A: cwd
+  // resolution made a tests/ write look like a non-evidence write)
+  if (filePath && !path.isAbsolute(filePath) && directory) filePath = path.resolve(directory, filePath)
   const root = findProjectRoot([directory, filePath ? path.dirname(filePath) : null])
   if (!root) return Promise.resolve(null)
   // Cue delivery is hoisted ABOVE the gate: a RED gate (e.g. the task's
   // first write, empty log) is exactly when "read it before editing" must
   // arrive — delivery must never depend on the gate being green.
   const cues = cueNotes(root, filePath)
