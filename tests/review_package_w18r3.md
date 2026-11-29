# Scoped Review — W18 residual closures
Range: a03c28d..HEAD
 COMPLETION_GATE.md          | 18 +++++++--------
 scripts/assert_artifacts.py | 56 +++++++++++++++++++++++++++++++++++++++++++++
 tests/assert_artifacts.py   | 56 +++++++++++++++++++++++++++++++++++++++++++++
 tests/test_assert_groups.py | 35 ++++++++++++++++++++++++++++
 4 files changed, 156 insertions(+), 9 deletions(-)
diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index 98cdd0b..69c952e 100644
--- a/COMPLETION_GATE.md
+++ b/COMPLETION_GATE.md
@@ -188,37 +188,37 @@ python3 tests/assert_artifacts.py [--existing] [--backend-only] --final   # --fi
 | 5 | `script/linux/start.sh` + `stop.sh` + `restart.sh` exist and are executable (`project_build.sh` too, unless `--backend-only`) | A2 / COV-2 |
 | 6 | new-project tasks (no `--existing`): git repo exists with ≥2 commits (`git init` + initial commit + final commit; `git log --oneline` count) | C1 step 1/15, A9 |
 | 7 | §A5 design docs exist: `FLOW_DESIGN.html` + `DATABASE_DESIGN.html` + `BACKEND_DESIGN.html` (+ `PAGE_DESIGN.html` unless `--backend-only`) — skipped with `--existing` | A5 / C1 step 2 |
 | 8 | new-project tasks (no `--existing`): `README.md` or `README.html` exists, AND `requirements.txt` exists (backend; `package.json` for frontend projects) | C1 step 15 |
 | 9 | Modify-Existing (`--existing`): `verification_log.md` contains `Baseline verified GREEN` or `COV-9 skipped` | COV-9 |
 | 10 | every `tests/workflows/*.trace.log` cited in `verification_log.md` exists and >0 bytes | A4.7b |
 | 11 | every `tests/*.webm` / `tests/*.wav` / `tests/*.mp4` / `tests/*.mp3` cited in `verification_log.md` exists and >0 bytes | A4.1 Step 2/3 |
 | 12 | every `- iter N FAIL:` line carries `diagnosis:`, and (12b) the clause is substantive — ≥10 chars, not a placeholder (`-`/`?`/`none`/`na`/`idk`/`unknown`/`tbd`) | A4.1 Step 4 |
-| 13 | no claim word (verified/confirmed/validated/tested/proven + 已验证/已确认/已测试…) on a prose line of the CURRENT task block lacking a coverage scope on that line — COVER vocabulary (G4) below; `- iter N PARTIAL/PENDING/POST-HOC:` progress lines, fences/headings/tables, baseline/COV-skip exempt; `- claim-ack: <line N> — <reason ≥10 chars>` licenses (current-block line refs only; fenced acks ignored) | A4.4 claim rule |
+| 13 | no claim word (verified/confirmed/validated/tested/proven + 已验证/已确认/已测试…) on a prose line of the CURRENT task block lacking a coverage scope on that line — COVER vocabulary (G4) below; `- iter N PARTIAL/PENDING/POST-HOC:` progress lines, fences/headings/tables, baseline/COV-skip exempt; `- claim-ack: <line N> — <reason ≥10 chars>` licenses (current-block refs only; fenced acks ignored; a drifted ref suppresses nothing and is flagged `stale claim-ack`) | A4.4 claim rule |
 | 14 | **secret scan** — no credential-looking string (AWS key · PRIVATE KEY block · `ghp_`/`github_pat_`/`xox*`/`sk-` · k=v `api_key`/`secret`/`password`/`token` = ≥12-char value; refs like `os.environ.get(…)` NOT flagged) on an ADDED wave line (anchor..HEAD + uncommitted; untracked + ignored secret-named (`.env*`, keys) whole-scanned); placeholder-marked exempt; `*.md` WARN only; `assert_artifacts.py` never scanned. **User-approved:** `vw-approved` exempts ONLY a line matching a credential pattern AND paired `- secret-approved: <path> — <reason>` (≤1/path) | A4.4 content gate |
 | 15 | **test-change guard** — no REMOVED assertion line (`assert`·`expect(`·`pytest.raises`·`require(`·`def test_`·`it(`·`test(`·`func Test`·`@Test`) in a test code file (segment `test`/`tests`/`__tests__`/`spec` or `test_*`/`*_test.*`/`*.test.*`/`*.spec.*`; code exts; whole-file deletions included) without `- test-change: <path> — <reason>`; NEW test files need their own line (C3b hash baseline) | A4.8 test integrity |
 | 16 | **risk-tier** — when the wave diff/untracked touches a risk-tier code path (`auth`/`security`/`payment`/`billing`/`crypto`/`migration`/`permission`/`acl` segment; code exts, deletions included), `tests/review_package.md` exists and >0 bytes — A4.9 non-skippable for risk-tier (existence check; freshness via §A4.9 scoped re-review) | A4.9 risk tiering |
 | 17a | **DOC-asset render gate (§V11.9)** — a delivered office asset (`docx/doc/xlsx/xls/pptx/ppt/pdf/odt/ods/odp/rtf/odg/epub/mht/docm/xlsm/pptm`, whole-wave, deletions excluded) needs a `render:` line naming it + >0-byte page evidence in `tests/` (png/webm, `probe_vision.*` excluded) — or `render: <asset> — N/A (<named missing toolchain>)`. **NO RENDER, NO DONE**; every class | §V11.9 render gate |
 | 17b | **exec-check (§V11.9)** — every delivered office asset needs an `exec-check:` line naming it with `clean` or `escalat…` (vbaProject.bin / PDF JS / macro sheet — `escalated → Class CODE` promotes the wave) | §V11.9 delivery exec-check |
 | 18 | **task-class coherence (COV-13)** — `--class DOC\|CONFIG\|CODE` (or the block's first `- class:`) N/A's only structurally-free groups (DOC: 4+5; CONFIG: 4 with `- memory: na (<why>)`); a `--class` contradicting the log is a NAMED failure (§V11.7); a class never weakens an applicable group | COV-13 / §V11 |
 | 19 | **working-note lifecycle (§A7.15, `--final` only)** — `tests/working_note.md` must NOT exist at completion: working memory is distilled into `memory/` (A7.9) and deleted before the completion table; a leftover is an undistilled lesson or zombie state | A7.15 / A7.10 check 6 |
 | 20 | **working-note creation side** — ≥2 iterations or a FAIL requires `- working-note:` lifecycle lines (created → updated → distilled → deleted) or `na (<why>)` in the block | §A7.15 |
-| 21 | **repo hygiene / VCS budget** — `.gitignore` present + stack patterns (T2 hint: `git add -f` swallowed ignores); no tracked vendor/cache; untracked ≤2,000; `.git` ≤1 GiB (warn >200 MiB); largest blob — 40 MiB ceiling on UNRECORDED debt (G3, preflight==`--final`); pre-existing debt is grandfathered ONLY by a COMMITTED shrink-only baseline (`--record-debt`; deleted-but-tracked refuses re-record, untracked buys nothing >40 MiB, raised-vs-committed → FAIL) — held≤recorded → WARN `held at baseline`, grown → FAIL (committed raises stay review-visible; trust model names laziness/drift); wave >2,000 live paths fails (R3: net-deletions excluded) | COV-9 / A10.1 |
+| 21 | **repo hygiene / VCS budget** — `.gitignore` present + stack patterns (T2 hint: `git add -f` swallowed ignores); no tracked vendor/cache; untracked ≤2,000; `.git` ≤1 GiB (warn >200 MiB); largest blob — 40 MiB ceiling on UNRECORDED debt (G3, preflight==`--final`); pre-existing debt is grandfathered ONLY by a COMMITTED shrink-only baseline (`--record-debt`; deleted-but-tracked refuses re-record, untracked buys nothing >40 MiB, raise in worktree OR history → FAIL — the ratchet spans git history, committing a raise launders nothing) — held≤recorded → WARN `held at baseline`, grown → FAIL; wave >2,000 live paths fails (R3: net-deletions excluded) | COV-9 / A10.1 |
 
 **COVER vocabulary (G4 — a claim line's coverage scope):** 数量词
 `all/each/every/both`·全部/所有/逐一 · 分数/界 `3/3`·`N<M`·至少/至多/随机 ·
 criterion 引用 `criterion #2` · 产物路径 `tests/…`·`*.png`·`*.trace.log` ·
 覆盖词 `coverage/sweep`·覆盖/边界/用例/场景/包括/包含.
 
 **Machine values & anchors (G5/G6/T1):** git HEAD / sha256 enter the log only
-via `scripts/record_evidence.sh --note … [--hash …]` — never hand-typed hex
-(15c WARNs 60-63/65+ hex). Wave anchor = the block's `- wave-base: <sha>`
-(strict HEAD ancestor, validated; invalid → FAIL, never a smaller wave).
-A4.9 packages: `scripts/make_review_package.sh <BASE> <HEAD>`.
+via `scripts/record_evidence.sh` — never hand-typed hex (15c WARNs 60-63/65+
+hex). Wave anchor = the block's `- wave-base: <sha>` (strict HEAD ancestor,
+validated; invalid → FAIL, never a smaller wave). A4.9 packages:
+`scripts/make_review_package.sh <BASE> <HEAD>`.
 
 The script byte-checks the artifacts behind every Gate Function claim — the
 external verifier for claims mm-sensor cannot see. The **canonical file is
 `scripts/assert_artifacts.py` inside this skill's installation directory**.
 
 **If `tests/assert_artifacts.py` does not exist in the project → COPY THE
 CANONICAL FILE** (do NOT write your own variant — self-written variants
 consistently omit check groups):
@@ -270,19 +270,19 @@ final-run check examine the resulting tree regardless of how it was edited.
 - **Stall observer (stateful):** `.vibeweaver/state.json` (gitignore it)
   keeps the last ≤20 ops + the `iter N PASS` count; the SAME file edited 3×
   with no new PASS gets a `[GATE-WARNING]` stall note (§A4.10). Warnings only
   — never blocks (COV-7, machine-counted).
 - Escape hatch: `VIBEWEAVER_GATE=off` disables the plugin.
 - If `tests/assert_artifacts.py` does not exist yet, the plugin runs an
   inline evidence check and the GATE-BLOCKED message points to §A4.4.1.
 - **Trust model (named boundary):** the gate defends against laziness and
-  drift, not a hostile agent — a fake `{"ok":true}` script is accepted by
-  design (the copy ships with the skill), and `tests/` writes are never gated
-  (evidence-fix path). Tamper detection is the seal's job (C3/C3b).
+  drift, not a hostile agent — a fake `{"ok":true}` script passes by design,
+  and `tests/` writes are never gated (evidence-fix path). Tamper = the
+  seal's job (C3/C3b).
 - **Seal three-state (G1, W18)** — `tests/evidence_manifest.json` +
   `tests/test_baseline.json`, written ONLY by `scripts/evidence_seal.py`
   (SLSA/in-toto verdicts — "missing" is never rendered as "stale"):
 
   | state | condition | verdict |
   |---|---|---|
   | `no-seal` | neither file exists | WARN `evidence seal: none yet — run scripts/evidence_seal.py after the first green test run` (bootstrap; sealing is opt-in) |
   | `partial` | baseline only | C3 finding — a seal once existed; deleting the manifest clears nothing |
diff --git a/scripts/assert_artifacts.py b/scripts/assert_artifacts.py
index 4558d38..4fb1974 100644
--- a/scripts/assert_artifacts.py
+++ b/scripts/assert_artifacts.py
@@ -765,16 +765,42 @@ def check(ok: bool, msg: str, code: str = "", severity: str = "block"):
 
 def read(p: pathlib.Path) -> str:
     try:
         return p.read_text(encoding="utf-8")
     except (FileNotFoundError, UnicodeDecodeError):
         return ""
 
 
+def stale_claim_acks(vl: str, span=None):
+    """G4 residual (content binding): an ack whose line ref no longer points at
+    a claim line has DRIFTED — it suppresses nothing and is itself reported,
+    so a block edit can never silently retarget a suppression."""
+    acks = {}
+    in_fence = False
+    for n, line in enumerate(vl.splitlines(), 1):
+        if FENCE.match(line):
+            in_fence = not in_fence
+            continue
+        if in_fence:
+            continue
+        m = CLAIM_ACK.match(line.strip())
+        if m and (span is None or span[0] <= n <= span[1]):
+            acks[int(m.group(1))] = n
+    stale = []
+    lines = vl.splitlines()
+    for target, ack_line in sorted(acks.items()):
+        txt = lines[target - 1].strip() if 0 < target <= len(lines) else ""
+        is_claim = (bool(txt) and not STRUCT_LINE.match(txt) and not EXEMPT_LINE.match(txt)
+                    and not CLAIM_ACK.match(txt) and bool(CLAIM.search(txt)) and not COVER.search(txt))
+        if not is_claim:
+            stale.append((ack_line, target))
+    return stale
+
+
 def claim_without_coverage(vl: str, span=None):
     """Return violating (line_number, line) pairs: a claim verb on a prose line
     whose own line states no coverage scope. Fenced blocks, headings, tables
     and structured entries are exempt — see EXEMPT_LINE.
 
     G4 (W18): scans ONLY the current task block (`span` = (start, end) 1-based
     raw line numbers; None = whole text) — historical blocks are out of scope
     (the W11 line-47 class: fixing history to satisfy a lint is log forgery),
@@ -924,16 +950,38 @@ DEBT_BASELINE = "tests/debt_baseline.json"
 
 def debt_baseline_read(root):
     try:
         return json.loads(read(root / DEBT_BASELINE) or "{}") or {}
     except Exception:
         return {}
 
 
+def debt_recorded_history_min(root):
+    """min `recorded` over every COMMITTED revision of the baseline — the
+    shrink-only ratchet spans the file's git HISTORY, not just HEAD (residual:
+    raise+commit looked like a fresh committed value and passed)."""
+    rc, out = _git(root, "log", "--format=%H", "--", DEBT_BASELINE)
+    if rc != 0:
+        return None
+    vals = []
+    for sha in out.splitlines()[:50]:
+        sha = sha.strip()
+        if not sha:
+            continue
+        rc2, blob = _git(root, "show", f"{sha}:{DEBT_BASELINE}")
+        if rc2 != 0:
+            continue
+        try:
+            vals.append(int((json.loads(blob) or {}).get("largest-blob", {}).get("recorded")))
+        except Exception:
+            continue
+    return min(vals) if vals else None
+
+
 def debt_recorded_head(root):
     """The COMMITTED `recorded` value (tamper anchor) or None when the
     baseline is untracked/absent in HEAD."""
     rc, out = _git(root, "show", "HEAD:" + DEBT_BASELINE)
     if rc != 0:
         return None
     try:
         return int((json.loads(out) or {}).get("largest-blob", {}).get("recorded"))
@@ -1125,19 +1173,24 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
                 _rec = int(_deb.get("recorded", 0))
             except (TypeError, ValueError):
                 _rec = -1
             _rec_head = debt_recorded_head(root)
             # tamper anchor (review A Critical): the COMMITTED baseline is the
             # ratchet's truth. A hand-RAISED `recorded` launders debt and fails;
             # an UNTRACKED baseline buys nothing above the hard ceiling (then
             # nag until it is committed).
+            _hist_min = debt_recorded_history_min(root)
             if _rec_head is not None and _rec > _rec_head:
                 check(False, f"repo-hygiene: tests/debt_baseline.json `recorded` RAISED above its committed value "
                              f"({_rec} > {_rec_head}) — growth is never grandfathered; restore the committed baseline")
+            elif _hist_min is not None and _rec > _hist_min:
+                check(False, f"repo-hygiene: tests/debt_baseline.json `recorded` RAISED above its committed history "
+                             f"({_rec} > {_hist_min} = min over revisions) — debt may shrink or hold, never grow, "
+                             f"and committing a raise does not launder it (A10.1 ratchet)")
             elif _rec_head is None and max_blob > BLOB_FAIL:
                 check(False, f"repo-hygiene: largest blob {_mib:.1f} MiB > 40 MiB with an UNTRACKED debt baseline — "
                              f"commit tests/debt_baseline.json (the tamper anchor) or move the blob to LFS/releases (A10.1)")
             elif _rec < 0:
                 check(False, "repo-hygiene: tests/debt_baseline.json `recorded` is not an integer — repair the baseline (fail-closed)")
             if max_blob > _rec:
                 check(False, f"repo-hygiene: largest blob {_mib:.1f} MiB GREW beyond the recorded debt baseline "
                              f"{_rec / 1024 / 1024:.1f} MiB (tests/debt_baseline.json — {_deb.get('reason', 'no reason')}) "
@@ -1691,16 +1744,19 @@ def main():
 
     # 13) claim-without-coverage — a verification claim must state what it covered
     group("13")
     #     (A4.4 Gate Function — "verified" without a stated scope is not a result)
     _g4_span = last_iter_block_span(vl)  # G4: current task block only
     for i, snippet in claim_without_coverage(vl, _g4_span):
         check(False,
               f"verification_log.md line {i}: claim without stated coverage — {snippet!r} (A4.4 claim rule)")
+    for _ack_line, _target in stale_claim_acks(vl, _g4_span):
+        warn(f"verification_log.md line {_ack_line}: stale claim-ack — line {_target} is not a claim line "
+             f"(the reference drifted; a stale ack suppresses nothing — re-point or drop it)", "13")
 
     # 14) secret scan — the change-wave diff / untracked files must not ADD
     group("14")
     #     credential-looking lines (.md warn-only; placeholder-marked exempt)
     s14_fails, s14_warns = secret_scan(root, cur_block)
     for w in s14_warns:
         warn(w, "14")
     for f in s14_fails:
diff --git a/tests/assert_artifacts.py b/tests/assert_artifacts.py
index 4558d38..4fb1974 100644
--- a/tests/assert_artifacts.py
+++ b/tests/assert_artifacts.py
@@ -765,16 +765,42 @@ def check(ok: bool, msg: str, code: str = "", severity: str = "block"):
 
 def read(p: pathlib.Path) -> str:
     try:
         return p.read_text(encoding="utf-8")
     except (FileNotFoundError, UnicodeDecodeError):
         return ""
 
 
+def stale_claim_acks(vl: str, span=None):
+    """G4 residual (content binding): an ack whose line ref no longer points at
+    a claim line has DRIFTED — it suppresses nothing and is itself reported,
+    so a block edit can never silently retarget a suppression."""
+    acks = {}
+    in_fence = False
+    for n, line in enumerate(vl.splitlines(), 1):
+        if FENCE.match(line):
+            in_fence = not in_fence
+            continue
+        if in_fence:
+            continue
+        m = CLAIM_ACK.match(line.strip())
+        if m and (span is None or span[0] <= n <= span[1]):
+            acks[int(m.group(1))] = n
+    stale = []
+    lines = vl.splitlines()
+    for target, ack_line in sorted(acks.items()):
+        txt = lines[target - 1].strip() if 0 < target <= len(lines) else ""
+        is_claim = (bool(txt) and not STRUCT_LINE.match(txt) and not EXEMPT_LINE.match(txt)
+                    and not CLAIM_ACK.match(txt) and bool(CLAIM.search(txt)) and not COVER.search(txt))
+        if not is_claim:
+            stale.append((ack_line, target))
+    return stale
+
+
 def claim_without_coverage(vl: str, span=None):
     """Return violating (line_number, line) pairs: a claim verb on a prose line
     whose own line states no coverage scope. Fenced blocks, headings, tables
     and structured entries are exempt — see EXEMPT_LINE.
 
     G4 (W18): scans ONLY the current task block (`span` = (start, end) 1-based
     raw line numbers; None = whole text) — historical blocks are out of scope
     (the W11 line-47 class: fixing history to satisfy a lint is log forgery),
@@ -924,16 +950,38 @@ DEBT_BASELINE = "tests/debt_baseline.json"
 
 def debt_baseline_read(root):
     try:
         return json.loads(read(root / DEBT_BASELINE) or "{}") or {}
     except Exception:
         return {}
 
 
+def debt_recorded_history_min(root):
+    """min `recorded` over every COMMITTED revision of the baseline — the
+    shrink-only ratchet spans the file's git HISTORY, not just HEAD (residual:
+    raise+commit looked like a fresh committed value and passed)."""
+    rc, out = _git(root, "log", "--format=%H", "--", DEBT_BASELINE)
+    if rc != 0:
+        return None
+    vals = []
+    for sha in out.splitlines()[:50]:
+        sha = sha.strip()
+        if not sha:
+            continue
+        rc2, blob = _git(root, "show", f"{sha}:{DEBT_BASELINE}")
+        if rc2 != 0:
+            continue
+        try:
+            vals.append(int((json.loads(blob) or {}).get("largest-blob", {}).get("recorded")))
+        except Exception:
+            continue
+    return min(vals) if vals else None
+
+
 def debt_recorded_head(root):
     """The COMMITTED `recorded` value (tamper anchor) or None when the
     baseline is untracked/absent in HEAD."""
     rc, out = _git(root, "show", "HEAD:" + DEBT_BASELINE)
     if rc != 0:
         return None
     try:
         return int((json.loads(out) or {}).get("largest-blob", {}).get("recorded"))
@@ -1125,19 +1173,24 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
                 _rec = int(_deb.get("recorded", 0))
             except (TypeError, ValueError):
                 _rec = -1
             _rec_head = debt_recorded_head(root)
             # tamper anchor (review A Critical): the COMMITTED baseline is the
             # ratchet's truth. A hand-RAISED `recorded` launders debt and fails;
             # an UNTRACKED baseline buys nothing above the hard ceiling (then
             # nag until it is committed).
+            _hist_min = debt_recorded_history_min(root)
             if _rec_head is not None and _rec > _rec_head:
                 check(False, f"repo-hygiene: tests/debt_baseline.json `recorded` RAISED above its committed value "
                              f"({_rec} > {_rec_head}) — growth is never grandfathered; restore the committed baseline")
+            elif _hist_min is not None and _rec > _hist_min:
+                check(False, f"repo-hygiene: tests/debt_baseline.json `recorded` RAISED above its committed history "
+                             f"({_rec} > {_hist_min} = min over revisions) — debt may shrink or hold, never grow, "
+                             f"and committing a raise does not launder it (A10.1 ratchet)")
             elif _rec_head is None and max_blob > BLOB_FAIL:
                 check(False, f"repo-hygiene: largest blob {_mib:.1f} MiB > 40 MiB with an UNTRACKED debt baseline — "
                              f"commit tests/debt_baseline.json (the tamper anchor) or move the blob to LFS/releases (A10.1)")
             elif _rec < 0:
                 check(False, "repo-hygiene: tests/debt_baseline.json `recorded` is not an integer — repair the baseline (fail-closed)")
             if max_blob > _rec:
                 check(False, f"repo-hygiene: largest blob {_mib:.1f} MiB GREW beyond the recorded debt baseline "
                              f"{_rec / 1024 / 1024:.1f} MiB (tests/debt_baseline.json — {_deb.get('reason', 'no reason')}) "
@@ -1691,16 +1744,19 @@ def main():
 
     # 13) claim-without-coverage — a verification claim must state what it covered
     group("13")
     #     (A4.4 Gate Function — "verified" without a stated scope is not a result)
     _g4_span = last_iter_block_span(vl)  # G4: current task block only
     for i, snippet in claim_without_coverage(vl, _g4_span):
         check(False,
               f"verification_log.md line {i}: claim without stated coverage — {snippet!r} (A4.4 claim rule)")
+    for _ack_line, _target in stale_claim_acks(vl, _g4_span):
+        warn(f"verification_log.md line {_ack_line}: stale claim-ack — line {_target} is not a claim line "
+             f"(the reference drifted; a stale ack suppresses nothing — re-point or drop it)", "13")
 
     # 14) secret scan — the change-wave diff / untracked files must not ADD
     group("14")
     #     credential-looking lines (.md warn-only; placeholder-marked exempt)
     s14_fails, s14_warns = secret_scan(root, cur_block)
     for w in s14_warns:
         warn(w, "14")
     for f in s14_fails:
diff --git a/tests/test_assert_groups.py b/tests/test_assert_groups.py
index e0c0fab..9d169fa 100644
--- a/tests/test_assert_groups.py
+++ b/tests/test_assert_groups.py
@@ -1079,16 +1079,51 @@ def main():
         bl[k]["recorded"] = 10 * 1024 * 1024 * 1024
     (fx.d / "tests" / "debt_baseline.json").write_text(_json.dumps(bl))
     r = run([sys.executable, "tests/assert_artifacts.py", "--existing", "--final"], fx.d)
     out66 = r.stdout + r.stderr
     ok66 = r.returncode == 1 and "RAISED above its committed value" in out66
     rec("S66 G3 hand-raised debt baseline → FAIL (committed anchor is the truth)", ok66,
         f"rc={r.returncode} raised={('RAISED above its committed value' in out66)}")
 
+    # S67 — G3 residual (review A/B): raising `recorded` AND committing it
+    # must still FAIL — the shrink-only ratchet holds across the file's git
+    # history, not just against the latest commit.
+    fx = Fx()
+    fx.write("assets/big.bin", "0" * (41 * 1024 * 1024))
+    fx.commit("large blob")
+    run(["git", "commit", "-q", "--allow-empty", "-m", "backup: before changes"], fx.d)
+    run([sys.executable, "tests/assert_artifacts.py", "--record-debt"], fx.d)
+    fx.commit("record debt")
+    bl = _json.loads((fx.d / "tests" / "debt_baseline.json").read_text())
+    for k in bl:
+        bl[k]["recorded"] = 80 * 1024 * 1024
+    (fx.d / "tests" / "debt_baseline.json").write_text(_json.dumps(bl))
+    fx.commit("raise the baseline (the laundering move)")
+    r = run([sys.executable, "tests/assert_artifacts.py", "--existing", "--final"], fx.d)
+    out67 = r.stdout + r.stderr
+    ok67 = r.returncode == 1 and ("RAISED" in out67 or "history" in out67)
+    rec("S67 G3 committed raise of `recorded` → FAIL (ratchet spans git history)", ok67,
+        f"rc={r.returncode} caught={('RAISED' in out67 or 'history' in out67)}")
+
+    # S68 — G4 residual: a claim-ack whose line ref drifted (points at a
+    # non-claim line) suppresses nothing and is itself flagged stale.
+    fx = Fx()
+    fx.write("tests/verification_log.md",
+             "## Task: ack-drift\n- Baseline verified GREEN\n"
+             "- some ordinary progress note\n"
+             "- claim-ack: line 3 — the oracle suite carries the scope statement\n"
+             "- iter 1 PASS: verified the endpoint\n"
+             "- working-note: created (fixture)\n")
+    r = fx.assert_run()
+    out68 = r.stdout + r.stderr
+    ok68 = ("claim without stated coverage" in out68) and ("stale claim-ack" in out68)
+    rec("S68 G4 drifted claim-ack suppresses nothing + flags stale (content binding)", ok68,
+        f"rc={r.returncode} claim_flagged={('claim without stated coverage' in out68)} stale={('stale claim-ack' in out68)}")
+
     fails = [n for n, ok, _ in RESULTS if not ok]
     print(f"\n=== {len(RESULTS) - len(fails)}/{len(RESULTS)} pass" +
           (f" — FAILED: {', '.join(fails)}" if fails else " ==="))
     return 1 if fails else 0
 
 
 def test_assert_group_vectors():
     """pytest entry point (the file is also a direct-run harness)."""
