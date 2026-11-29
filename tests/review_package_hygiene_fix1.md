# Re-Review Package — hygiene/gate/stop-guard fix round

- Range: `dde5f0a..ef968d3` (review-round fixes)
- Prior review: 2 Critical + 13 Important; this package is the scoped re-review.
- Reviewer contract: READ-ONLY; verdict Strengths · Critical/Important/Minor · Assessment.

```diff
diff --git a/APPENDIX.md b/APPENDIX.md
index 77e8ede..ad9c143 100644
--- a/APPENDIX.md
+++ b/APPENDIX.md
@@ -1121,7 +1121,7 @@ check remains `assert_artifacts.py` group 21.
 ```bash
 #!/usr/bin/env bash
 set -euo pipefail
-cd "$(dirname "$0")/../.."
+cd "$(dirname "$0")/.."
 bad=$(git diff --cached --name-only | grep -E '(^|/)(node_modules|\.pnpm-store|\.venv|venv|site-packages|__pycache__|\.next|coverage|ms-playwright)(/|$)' || true)
 if [ -n "$bad" ]; then
   echo "git_safe_commit: REFUSED — staged vendor/cache paths:" >&2
@@ -1129,9 +1129,9 @@ if [ -n "$bad" ]; then
   echo "Run: git rm -r --cached <paths>; add .gitignore; retry." >&2
   exit 1
 fi
-max=$(git diff --cached --numstat | awk '{print $1+$2}' | sort -nr | head -1)
-if [ -n "$max" ] && [ "$max" -gt 2000000 ]; then
-  echo "git_safe_commit: REFUSED — staged change has $max changed lines; split it." >&2
+total=$(git diff --cached --numstat | awk '{s+=$1+$2} END{print s+0}')
+if [ -n "$total" ] && [ "$total" -gt 2000000 ]; then
+  echo "git_safe_commit: REFUSED — staged change has $total changed lines; split it." >&2
   exit 1
 fi
 git commit "$@"
diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
index 872de17..d81c8fb 100644
--- a/COMPLETION_GATE.md
+++ b/COMPLETION_GATE.md
@@ -150,7 +150,7 @@ Formal compliance is not evidence. Before emitting the `[Verification Gate]`
 line, you MUST run the executable assertion script in the project root:
 
 ```bash
-python3 tests/assert_artifacts.py [--existing] [--backend-only] --final   # --final: completion-time run (group 19)
+python3 tests/assert_artifacts.py [--existing] [--backend-only] --final   # --final: completion-time run (groups 19+21)
 ```
 
 - Exit code 0 → append the LITERAL field `assert_artifacts.py: pass=N/fail=0`
@@ -161,9 +161,9 @@ python3 tests/assert_artifacts.py [--existing] [--backend-only] --final   # --fi
 - Flags: `--existing` (Modify-Existing task → skips the new-project §A5
   design-doc checks and the git-init expectation) · `--backend-only` (no UI
   → skips `PAGE_DESIGN.html` and `script/linux/project_build.sh`).
-  New-project tasks run WITHOUT `--existing`. **`--final`: the
-  completion-time run** (the manual A4.4.1 invocation before the gate line)
-  additionally enforces group 19 (working-note lifecycle, §A7.15); mid-task
+  New-project tasks run WITHOUT `--existing`. **`--final`: the pre-gate
+  A4.4.1 run** additionally enforces group 19 (working-note) + the group-21
+  blob check; mid-task
   runs and the physical gate (§A4.4.2) omit it so an in-use
   `tests/working_note.md` never blocks iteration. **Record the run:** append
   `- final-run: --final — pass=N/fail=0` to the current
@@ -220,12 +220,12 @@ The only allowed edit after copying is adding project-specific assertion
 lines — never remove or weaken groups 1-21.
 
 **Self-verify the copy is complete (MUST do after copying it):** the script
-MUST contain each of these 21 markers — `verification_log` · `cap=5` ·
+MUST contain these 22 markers — `verification_log` · `cap=5` ·
 `screenshot` · `MEMORY.md` · `start.sh` · `git repo needs` · `FLOW_DESIGN` ·
 `README` · `Baseline verified GREEN` · `workflow trace` · `media evidence` ·
 `diagnosis:` · `claim without stated coverage` · `secret scan` ·
 `test-change:` · `risk-tier` · `secret-approved` · `DOC-asset render gate` ·
-`exec-check` · `working_note` · `working-note`. Grep the file for all 21;
+`exec-check` · `working_note` · `working-note` · `repo-hygiene`. Grep all 22;
 ANY
 missing marker means an incomplete variant — re-copy from the canonical file.
 A script missing a marker will not catch the missing artifact; a complete
diff --git a/ENGINEERING_STD.md b/ENGINEERING_STD.md
index 363fe3c..464f02d 100644
--- a/ENGINEERING_STD.md
+++ b/ENGINEERING_STD.md
@@ -162,14 +162,14 @@ it runs in every class/profile and cannot be skipped.
 | `.gitignore` covers the detected stack (`node_modules/`; `.pnpm-store/` when pnpm; `.venv/`/`venv/` when Python) | — | missing pattern when the manifest exists |
 | untracked, non-ignored files | > 500 | > 2,000 (refuse to scan) |
 | `.git` size (`git count-objects -v`) | > 200 MiB | > 1 GiB |
-| largest tracked blob (`--final`, when `.git` > 200 MiB) | > 10 MiB | > 40 MiB |
+| largest tracked blob (`--final`, all objects) | > 10 MiB | > 40 MiB |
 | change-wave paths | — | > 2,000 (split the wave) |
 
 **Remediation (index only — safe):**
 
 ```bash
 # 1) write/extend .gitignore first (APPENDIX §A12), then:
-git rm -r --cached node_modules .pnpm-store .venv dist build 2>/dev/null || true
+git rm -r --cached --ignore-unmatch node_modules .pnpm-store .venv dist build
 git add .gitignore && git commit -m "chore: untrack dependency/build caches"
 # 2) verify the index is clean:
 git ls-files | rg '(^|/)(node_modules|\.pnpm-store|\.venv|site-packages)/' || echo clean
diff --git a/REFERENCE.md b/REFERENCE.md
index c5088ce..09dde26 100644
--- a/REFERENCE.md
+++ b/REFERENCE.md
@@ -479,7 +479,7 @@ design). Everything else stays fully autonomous.
 #### Step 5: Git — Commit Before and After + Verify Clean Baseline
 ```bash
 # Preflight (A10.1 / assert group 21): .gitignore exists, no tracked vendor,
-# untracked ≤ 2k, .git ≤ 1 GiB. RED → fix .gitignore + `git rm -r --cached`
+# untracked ≤ 2k, .git ≤ 1 GiB. RED → fix .gitignore + `git rm -r --cached --ignore-unmatch`
 # FIRST; history rewrite (filter-repo) is Class-E, user-approved only.
 python3 tests/assert_artifacts.py --existing --json   # copy canonical script if missing
 git add -u && git commit --allow-empty -m "backup: before changes"   # baseline (tracked-only — never `git add -A`)
diff --git a/SKILL.md b/SKILL.md
index f5a6d6b..1a771aa 100644
--- a/SKILL.md
+++ b/SKILL.md
@@ -95,8 +95,9 @@ you write.
 **behavior-semantic change** (even a one-file diff) — dispatch an independent
 reviewer (opencode `task` tool) over `git diff <baseline>..<head>` BEFORE the
 completion table; fix Critical/Important, re-run covering tests, record Minor
-to memory. Non-trigger: the gate-line reason MUST cite `git diff
---stat` output (actual count + kind), not self-recollection. Risk-tier paths
+to memory. "Files changed" = every path in `git diff --stat`. Non-trigger:
+the gate-line reason MUST cite `git diff --stat` (count + kind), not
+recollection. Risk-tier paths
 (auth/security/payment/billing/crypto/migration/permission/acl) are
 NON-SKIPPABLE. Lane L default: TWO adversarial fresh-context reviewers
 (VERIFICATION_UPGRADES §V4). Full protocol: §A4.9.
@@ -106,12 +107,12 @@ Modify-Existing task, your narration MUST include all three of these
 literal tokens IN ORDER, on separate lines after you survey the project:
 ```
 git add -u && git commit --allow-empty -m "backup: before changes"
-bash script/linux/<build-or-start>.sh  (or test runner) — run-once baseline check
+bash script/linux/<existing-build-or-start>.sh (or test runner) — run-once baseline
 Baseline verified GREEN — proceed  (or: Baseline has N pre-existing failures → reported to user, logged to tests/verification_log.md, awaiting decision)
 ```
-Hygiene preflight before the backup line (A10.1/group 21): `.gitignore` +
-no tracked vendor + budgets; RED = stop. "Build passed earlier" does NOT
-count — EVERY change-wave gets its own three lines. Record the verdict as the
+Preflight (A10.1/21): `.gitignore`, no tracked vendor,
+budgets; RED = stop. "Build passed earlier" does NOT count — EVERY
+change-wave gets its own three lines. Record the verdict as the
 FIRST entry under the task heading in `tests/verification_log.md` — the file,
 not narration, is what group 9 machine-checks. Pre-existing failures: report +
 ask (GUIDED) or ADR + proceed with failures quarantined by scope (AUTO).
diff --git a/scripts/assert_artifacts.py b/scripts/assert_artifacts.py
index 138aaf6..462a826 100644
--- a/scripts/assert_artifacts.py
+++ b/scripts/assert_artifacts.py
@@ -41,8 +41,9 @@ BLOB_FAIL = 40 * 1024 * 1024
 VENDOR_RE = re.compile(
     r"(^|/)(?:node_modules|\.pnpm-store|\.venv|venv|site-packages|"
     r"__pycache__|\.next|\.nuxt|coverage|ms-playwright|playwright-report|"
-    r"test-results)(?:/|$)")
+    r"test-results|\.yarn/cache)(?:/|$)")
 BUILD_RE = re.compile(r"(^|/)(?:dist|build|target)(?:/|$)")
+SECRET_NAME_RE = re.compile(r"(^\.env($|\.)|\.(pem|key|crt)$|^config\.local\.)")
 NODE_MANIFESTS = ("package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml",
                   "yarn.lock", "package-lock.json")
 PY_MANIFESTS = ("requirements.txt", "pyproject.toml", "Pipfile",
@@ -58,6 +59,7 @@ def warn(msg: str, code: str = ""):
     WARN_LINES.append({"code": code or CUR_GROUP, "detail": msg})
 PASSES = 0
 GIT_TIMEOUT = False
+UNTRACKED_ERROR = 0
 
 # Group 13 word sets, chosen for what vibeweaver logs actually overclaim with.
 # CLAIM  — verbs that assert a verification result happened.
@@ -223,13 +225,44 @@ def untracked_files(root):
 
     Returns at most UNTRACKED_LIMIT paths; UNTRACKED_TOTAL preserves the real
     count so group 21 can fail fast instead of walking a 45k-file tree."""
-    global UNTRACKED_TOTAL
+    global UNTRACKED_TOTAL, UNTRACKED_ERROR
     rc, out = _git(root, "ls-files", "--others", "--exclude-standard")
-    lines = [_unquote_git(l) for l in out.splitlines() if l.strip()] if rc == 0 else []
-    UNTRACKED_TOTAL = len(lines)
+    if rc != 0:
+        UNTRACKED_ERROR = rc
+        return []
+    UNTRACKED_ERROR = 0
+    lines = [_unquote_git(l) for l in out.splitlines() if l.strip()]
+    # Keep the MAX observed count: a later transient failure/empty result must
+    # not erase an earlier flood observation.
+    UNTRACKED_TOTAL = max(UNTRACKED_TOTAL, len(lines))
     return lines[:UNTRACKED_LIMIT]
 
 
+def ignored_secret_files(root):
+    """Ignored files whose NAME is a secret carrier (`.env*`, keys, certs).
+    `.gitignore` is prevention, not a blindfold — group 14 must still scan
+    these, while dependency/build caches stay excluded."""
+    out = []
+    skip = {".git", ".vibeweaver", "node_modules", ".pnpm-store", ".venv",
+            "venv", "site-packages", "__pycache__", "dist", "build", "target",
+            "coverage", ".next", ".nuxt", ".cache", "Library",
+            "ms-playwright", "playwright-report", "test-results"}
+    try:
+        for dirpath, dirnames, filenames in os.walk(root):
+            dirnames[:] = [d for d in dirnames if d not in skip]
+            for name in filenames:
+                if SECRET_NAME_RE.search(name):
+                    p = pathlib.Path(dirpath) / name
+                    try:
+                        if p.is_file() and p.stat().st_size <= 1_000_000:
+                            out.append(str(p.relative_to(root)))
+                    except OSError:
+                        pass
+    except OSError:
+        pass
+    return out
+
+
 HUNK = re.compile(r"^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@")
 
 
@@ -312,7 +345,8 @@ def secret_scan(root, vl=""):  # vl = CURRENT task block (approval scoping)
     for path, (added, _r) in parse_diff(wave_diff_text(root)).items():
         for lineno, l in added:
             hit(path, lineno, l)
-    for rel in untracked_files(root):
+    scan_paths = list(dict.fromkeys(untracked_files(root) + ignored_secret_files(root)))
+    for rel in scan_paths:
         p = root / rel
         try:
             if not p.is_file() or p.stat().st_size > 1_000_000:
@@ -648,22 +682,37 @@ def claim_without_coverage(vl: str):
     return hits
 
 
-def _has_manifest(root: pathlib.Path, names) -> bool:
-    if any((root / n).exists() for n in names):
-        return True
+def _manifest_dirs(root: pathlib.Path, names):
+    """Manifest directories up to depth 3 — monorepo `services/api/` too."""
+    dirs = []
+    skip = {".git", ".venv", "venv", "node_modules", ".pnpm-store", "dist",
+            "build", "target", "coverage", ".next", ".nuxt", "site-packages",
+            "__pycache__", "ms-playwright", "playwright-report", "test-results"}
     try:
-        for child in root.iterdir():
-            if child.is_dir() and not child.name.startswith("."):
-                if any((child / n).exists() for n in names):
-                    return True
+        for dirpath, dirnames, _filenames in os.walk(root):
+            rel = pathlib.Path(dirpath).relative_to(root)
+            if len(rel.parts) > 3:
+                dirnames[:] = []
+                continue
+            dirnames[:] = [d for d in dirnames
+                           if d not in skip and not d.startswith(".")]
+            if any((pathlib.Path(dirpath) / n).exists() for n in names):
+                dirs.append(pathlib.Path(dirpath))
     except OSError:
         pass
-    return False
+    return dirs
 
 
 def _ignored(root: pathlib.Path, rel: str) -> bool:
-    rc, _ = _git(root, "check-ignore", "-q", "--no-index", rel)
-    return rc == 0
+    """True only when a COMMITTED .gitignore supplies the match.
+
+    `check-ignore -q` alone would accept a global excludes file or
+    `.git/info/exclude`, leaving collaborators/CI unprotected."""
+    rc, out = _git(root, "check-ignore", "-v", "--no-index", rel)
+    if rc != 0:
+        return False
+    src = out.split(":", 1)[0].strip()
+    return src.endswith(".gitignore") and "/.git/" not in src
 
 
 def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
@@ -674,7 +723,11 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
     history. This gate fails BEFORE that state becomes the baseline."""
     rc, _ = _git(root, "rev-parse", "--git-dir")
     if rc != 0:
-        if existing:
+        if rc in (-2, -3):
+            check(False, "repo-hygiene: git call timed out/overflowed — cannot verify the repository (fail-closed; re-run)")
+        elif (root / ".git").exists():
+            check(False, "repo-hygiene: git command failed inside an existing .git — cannot verify (fail-closed)")
+        elif existing:
             check(True, "repo-hygiene: na (no git repo)")
         else:
             check(False, "new-project git repo missing — run `git init` first (C1 step 1)")
@@ -682,21 +735,51 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
 
     check((root / ".gitignore").is_file(),
           "repo-hygiene: .gitignore missing — write it BEFORE installing dependencies (A10.1/APPENDIX §A12)")
-    node = _has_manifest(root, NODE_MANIFESTS)
-    pnpm = _has_manifest(root, ("pnpm-lock.yaml", "pnpm-workspace.yaml"))
-    py = _has_manifest(root, PY_MANIFESTS)
-    if node:
-        check(_ignored(root, "node_modules/probe"),
-              "repo-hygiene: .gitignore does not cover node_modules/ — `git add -A` would sweep dependencies into history")
-    if pnpm:
-        check(_ignored(root, ".pnpm-store/probe"),
-              "repo-hygiene: .gitignore does not cover .pnpm-store/ — the 886MB incident path")
-    if py:
-        check(_ignored(root, ".venv/probe") or _ignored(root, "venv/probe"),
-              "repo-hygiene: .gitignore does not cover .venv/ or venv/ — Python deps are not source")
+    rc, _ = _git(root, "ls-files", "--error-unmatch", ".gitignore")
+    check(rc == 0,
+          "repo-hygiene: .gitignore is untracked — commit it so collaborators/CI get the protection")
+
+    node_dirs = _manifest_dirs(root, NODE_MANIFESTS)
+    pnpm_dirs = _manifest_dirs(root, ("pnpm-lock.yaml", "pnpm-workspace.yaml"))
+    py_dirs = _manifest_dirs(root, PY_MANIFESTS)
+    if node_dirs:
+        missing = []
+        for d in node_dirs:
+            rel = (d / "node_modules/probe").relative_to(root).as_posix()
+            if not _ignored(root, rel):
+                missing.append(rel)
+        check(not missing,
+              "repo-hygiene: .gitignore does not cover node_modules/ at: "
+              + ", ".join(missing[:3]) + (" …" if len(missing) > 3 else "")
+              + " — `git add -A` would sweep dependencies into history")
+    if pnpm_dirs:
+        missing = []
+        for d in pnpm_dirs:
+            rel = (d / ".pnpm-store/probe").relative_to(root).as_posix()
+            if not _ignored(root, rel) and not _ignored(root, ".pnpm-store/probe"):
+                missing.append(rel)
+        check(not missing,
+              "repo-hygiene: .gitignore does not cover .pnpm-store/ at: "
+              + ", ".join(missing[:3]) + (" …" if len(missing) > 3 else "")
+              + " — the 886MB incident path")
+    if py_dirs:
+        missing = []
+        for d in py_dirs:
+            rel_venv = (d / ".venv/probe").relative_to(root).as_posix()
+            rel_venv2 = (d / "venv/probe").relative_to(root).as_posix()
+            if not (_ignored(root, rel_venv) or _ignored(root, rel_venv2)):
+                missing.append(rel_venv)
+        check(not missing,
+              "repo-hygiene: .gitignore does not cover .venv/ or venv/ at: "
+              + ", ".join(missing[:3]) + (" …" if len(missing) > 3 else "")
+              + " — Python deps are not source")
 
     rc, out = _git(root, "ls-files")
-    tracked = [l for l in out.splitlines() if l.strip()] if rc == 0 else []
+    if rc != 0:
+        check(False, "repo-hygiene: git ls-files failed — cannot verify tracked paths (fail-closed)")
+        tracked = []
+    else:
+        tracked = [l for l in out.splitlines() if l.strip()]
     bad = [p for p in tracked if VENDOR_RE.search(p)]
     check(not bad,
           "repo-hygiene: tracked vendor/cache path(s): " + ", ".join(bad[:3])
@@ -707,12 +790,18 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
         warn("repo-hygiene: tracked build output(s): " + ", ".join(built[:3])
              + (" …" if len(built) > 3 else "") + " — verify these are not generated (A10.1)", "21")
 
+    check(UNTRACKED_ERROR == 0,
+          "repo-hygiene: git ls-files --others failed — cannot verify the untracked count (fail-closed)")
+    if UNTRACKED_TOTAL > 500:
+        warn(f"repo-hygiene: {UNTRACKED_TOTAL} untracked non-ignored files (> 500) — likely a missing ignore rule", "21")
     check(UNTRACKED_TOTAL <= UNTRACKED_LIMIT,
           f"repo-hygiene: {UNTRACKED_TOTAL} untracked non-ignored files > {UNTRACKED_LIMIT} — fix .gitignore or split the wave; refusing to scan the tree")
 
     rc, out = _git(root, "count-objects", "-v")
     size_kib = 0
-    if rc == 0:
+    if rc != 0:
+        check(False, "repo-hygiene: git count-objects failed — cannot verify .git size (fail-closed)")
+    else:
         for line in out.splitlines():
             m = re.match(r"^(?:size|size-pack):\s*(\d+)", line)
             if m:
@@ -722,11 +811,13 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
     if size_kib > GIT_SIZE_WARN_KIB:
         warn(f"repo-hygiene: .git is {size_kib / 1024:.0f} MiB (> 200 MiB) — schedule the A10.1 history audit", "21")
 
-    if final and size_kib > GIT_SIZE_WARN_KIB:
+    if final:
         rc, out = _git(root, "cat-file", "--batch-check=%(objecttype) %(objectsize)",
                        "--batch-all-objects")
         max_blob = 0
-        if rc == 0:
+        if rc != 0:
+            check(False, "repo-hygiene: git cat-file failed — cannot verify the largest blob (fail-closed)")
+        else:
             for line in out.splitlines():
                 parts = line.split()
                 if len(parts) == 2 and parts[0] == "blob":
@@ -739,6 +830,8 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
         if max_blob > BLOB_WARN:
             warn(f"repo-hygiene: largest blob {max_blob / 1024 / 1024:.1f} MiB (> 10 MiB) — audit before the next wave", "21")
 
+    check(not GIT_TIMEOUT,
+          "repo-hygiene: a git call timed out — cannot fully verify the repository (fail-closed; re-run)")
     if WAVE_TOO_LARGE:
         check(False, f"repo-hygiene: change wave too large ({WAVE_TOO_LARGE}) — split the wave before verification")
 
diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
index 0458f6c..468ea59 100644
--- a/scripts/audit_selftest.mjs
+++ b/scripts/audit_selftest.mjs
@@ -15,7 +15,7 @@ import path from "node:path"
 
 const AUDIT_MODULE = path.resolve(import.meta.dirname, "..", "vibeweaver-audit.js")
 const CORE_MODULE = path.resolve(import.meta.dirname, "vibeweaver-audit-core.js")
-const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopGuardDecision, stopGuardPrompt, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
+const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopGuardDecision, stopGuardPrompt, currentLogBlock, identicalToolRunFinding, toolIdentity, canonicalJson, toolFrequencyFinding } = await import(pathToFileURL(CORE_MODULE))
 // Dual-compat module surface: current plugin default-exports { id, server, setup };
 // fall back to the legacy named export when testing an older copy.
 const auditModule = await import(pathToFileURL(AUDIT_MODULE))
@@ -417,7 +417,7 @@ const baseTools = () => [
   const required = [
     "Class:", "Loop executed:", "Iterations:", "Media graded externally:", "E2E depth:", "TDD RED evidence:",
     "Fresh-run on final tree:", "Code review:", "assert_artifacts.py: pass=", "covenant_recall:",
-    "memory_gate:", "HARD-GATE-1:", "HARD-GATE-2:",
+    "memory_gate:", "repo-hygiene:", "HARD-GATE-1:", "HARD-GATE-2:",
   ]
   const missing = required.filter((f) => !(template && template[0].includes(f)))
   rec("T11 gate-line template ↔ audit field coupling", !missing.length && !!template, missing.length ? `template fields missing: ${missing.join(",")}` : "all audit field regexes match the current SKILL.md template")
@@ -2140,6 +2140,11 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     { ...base, trigger: null, positiveIncomplete: true, pausedState: true }, "ignore")
   dExpect("T27c14 on-disk incomplete + gate marker → ignore",
     { ...base, trigger: null, positiveIncomplete: true, gateMarker: true }, "ignore")
+  const blk = typeof currentLogBlock === "function"
+    ? currentLogBlock("## Task: x\n- iter 1 PASS: x\n- final-run: --final — pass=1/fail=0\n## Notes\ntrailing prose\n")
+    : ""
+  rec("T27c15 currentLogBlock picks the last iter-bearing block (trailing heading safe)",
+    /final-run/.test(blk) && !/Notes/.test(blk), blk.slice(0, 100))
 
   // ---- corrective prompt contract ----
   const pt = hasStopGuard ? stopGuardPrompt({ kind: "euphemism", fill: 0.15, fillKnown: true }) : ""
@@ -2153,6 +2158,9 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
   const pt4 = hasStopGuard ? stopGuardPrompt({ kind: "incomplete", fillKnown: false }) : ""
   rec("T27d6 incomplete prompt names on-disk final-run gap",
     hasStopGuard ? /final-run/.test(pt4) && /acceptance\.md/.test(pt4) : false, pt4.slice(0, 140))
+  const pt5 = hasStopGuard ? stopGuardPrompt({ kind: "incomplete", fill: 0.2, fillKnown: true }) : ""
+  rec("T27d7 incomplete prompt never carries an exhaustion fill accusation",
+    hasStopGuard ? !/20%|no basis/.test(pt5) : false, pt5.slice(0, 140))
 
   // ---- v1 adapter integration: idle-triggered prompt, budget, arming, debt ----
   {
@@ -2246,6 +2254,23 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
     rec("T27e9 silent stop + on-disk incomplete → positive corrective prompt",
       calls.prompts.length === 1 && /final-run/.test(calls.prompts[0] || ""),
       `prompts=${calls.prompts.length} ${(calls.prompts[0] || "").slice(0, 140)}`)
+    // Turn scoping: a user Q&A turn after the write must NOT be auto-resumed.
+    await ev("message.updated", { sessionID: sid, info: { id: "u2", role: "user" } })
+    await ev("message.part.updated", { sessionID: sid, part: { id: "pu2", messageID: "u2", type: "text", text: "What changed?" } })
+    await ev("message.updated", { sessionID: sid, info: { id: "m2", role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } } })
+    await ev("message.part.updated", { sessionID: sid, part: { id: "p2", messageID: "m2", type: "text", text: "Only the validation order." } })
+    await ev("session.idle", { sessionID: sid })
+    rec("T27e10 user Q&A after a write is not auto-resumed (turn-scoped)",
+      calls.prompts.length === 1, `prompts=${calls.prompts.length}`)
+    // Host error/abort fence: a later error after the write suppresses the
+    // positive leg (don't auto-resume a cancelled/broken turn).
+    await ev("message.part.updated", { sessionID: sid, part: { id: "t2", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root27p, "src", "b.ts") } } } })
+    await ev("session.error", { sessionID: sid })
+    await ev("message.updated", { sessionID: sid, info: { id: "m3", role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } } })
+    await ev("message.part.updated", { sessionID: sid, part: { id: "p3", messageID: "m3", type: "text", text: "Done." } })
+    await ev("session.idle", { sessionID: sid })
+    rec("T27e11 host error after write fences the positive guard (no auto-resume)",
+      calls.prompts.length === 1, `prompts=${calls.prompts.length}`)
   }
 
   // ---- user stop directive → whitelisted, no prompt ----
diff --git a/scripts/scan_secrets.py b/scripts/scan_secrets.py
index dc6c8f4..7f3b99e 100644
--- a/scripts/scan_secrets.py
+++ b/scripts/scan_secrets.py
@@ -55,18 +55,23 @@ SKIP_DIRS = {
     ".next", ".nuxt", ".cache", ".yarn", ".parcel-cache", "Library",
     "ms-playwright", "playwright-report", "test-results",
 }
-MAX_FILES = 5000
-MAX_BYTES = 64 * 1024 * 1024
-MAX_FILE_BYTES = 1 * 1024 * 1024
+MAX_FILES = 20000
+MAX_BYTES = 256 * 1024 * 1024
+MAX_FILE_BYTES = 8 * 1024 * 1024
 MAX_DIFF_BYTES = 16 * 1024 * 1024
+# Ignored files still deserve a secret scan when their NAME is a secret
+# carrier (`.env`, keys, certs). Ignored dependency/build trees do not.
+SECRET_NAME_RE = re.compile(r"(^\.env($|\.)|\.(pem|key|crt)$|^config\.local\.)")
 
 
-def is_scannable(p: Path) -> bool:
-    if any(part in SKIP_DIRS for part in p.parts):
+def is_scannable(p: Path, *, ignore_skip_dirs: bool = False) -> bool:
+    if not ignore_skip_dirs and any(part in SKIP_DIRS for part in p.parts):
         return False  # harness state / deps: .vibeweaver is a TRANSCRIPT store —
         # scanning echoes of inputs is a category error (it re-flags every
         # test literal the session ever saw)
-    return p.is_file() and (p.suffix in TEXT_SUFFIXES or bool(ENV_NAME.match(p.name)) or p.suffix == ".env")
+    return p.is_file() and (p.suffix in TEXT_SUFFIXES
+                            or bool(ENV_NAME.match(p.name))
+                            or p.suffix in {".env", ".pem", ".key", ".crt"})
 
 
 def scan_text(path: str, text: str, added_only: bool = False, prefix_len: int = 0):
@@ -82,19 +87,40 @@ def scan_text(path: str, text: str, added_only: bool = False, prefix_len: int =
     return findings
 
 
-def scan_diff(range_spec: str):
+def _git_diff_bounded(range_spec: str):
+    """Stream `git diff` with a hard byte cap (never materialize a 1.3GB
+    incident diff first). Returns (rc, bytes, stderr)."""
     try:
-        out = subprocess.run(["git", "diff", "-U0", range_spec], capture_output=True, text=True, timeout=60)
+        p = subprocess.Popen(["git", "diff", "-U0", range_spec],
+                             stdout=subprocess.PIPE, stderr=subprocess.PIPE)
     except Exception as e:  # noqa: BLE001
-        print(f"git diff failed: {e}", file=sys.stderr)
-        return []
-    if len(out.stdout) > MAX_DIFF_BYTES:
-        print(f"scan_secrets.py: diff exceeds {MAX_DIFF_BYTES // (1024 * 1024)} MiB — "
-              f"split the wave before scanning (exit 1)", file=sys.stderr)
+        return 127, b"", str(e).encode()
+    chunks = []
+    total = 0
+    while True:
+        chunk = p.stdout.read(65536)
+        if not chunk:
+            break
+        total += len(chunk)
+        if total > MAX_DIFF_BYTES:
+            p.kill()
+            p.wait()
+            return 2, b"", f"diff exceeds {MAX_DIFF_BYTES // (1024 * 1024)} MiB".encode()
+        chunks.append(chunk)
+    rc = p.wait()
+    err = p.stderr.read()
+    return rc, b"".join(chunks), err
+
+
+def scan_diff(range_spec: str):
+    rc, raw, err = _git_diff_bounded(range_spec)
+    if rc != 0:
+        print(f"scan_secrets.py: git diff failed (rc={rc}): "
+              f"{err.decode('utf-8', 'replace').strip()[:200]} (exit 1)", file=sys.stderr)
         return None
     findings = []
     path = "(diff)"
-    for line in out.stdout.splitlines():
+    for line in raw.decode("utf-8", "replace").splitlines():
         if line.startswith("+++ b/"):
             path = line[6:]
         elif line.startswith("+") and not line.startswith("+++"):
@@ -117,10 +143,23 @@ def _git_paths(root: Path, args):
     return [p.decode("utf-8", "replace") for p in r.stdout.split(b"\0") if p]
 
 
+def iter_ignored_secrets(root: Path):
+    """Ignored files whose NAME is a secret carrier (`.env*`, keys, certs).
+    Git-aware enumeration intentionally omits ignored paths; this bounded walk
+    restores the security net without re-entering dependency caches."""
+    for dirpath, dirnames, filenames in os.walk(root):
+        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
+        for name in filenames:
+            if SECRET_NAME_RE.search(name):
+                p = Path(dirpath) / name
+                if is_scannable(p, ignore_skip_dirs=True):
+                    yield p
+
+
 def iter_all(root: Path):
-    """Git-aware enumeration: tracked + untracked non-ignored, never a raw
-    filesystem walk over dependency caches. Non-git trees fall back to a
-    pruned os.walk (the test-fixture path)."""
+    """Git-aware enumeration: tracked + untracked non-ignored, plus ignored
+    secret-bearing filenames. Never a raw filesystem walk over dependency
+    caches. Non-git trees fall back to a pruned os.walk (fixture path)."""
     root = Path(root)
     if root.is_file():
         if is_scannable(root):
@@ -129,19 +168,37 @@ def iter_all(root: Path):
     tracked = _git_paths(root, ["ls-files", "-z"])
     untracked = _git_paths(root, ["ls-files", "--others", "--exclude-standard", "-z"])
     if tracked is not None and untracked is not None:
+        seen = set()
         for rel in tracked + untracked:
             p = root / rel
-            if is_scannable(p):
+            # Git already decided scope. Do not let an ancestor directory
+            # named `build/`/`dist/` suppress a tracked source file.
+            if is_scannable(p, ignore_skip_dirs=True):
+                seen.add(p.resolve())
+                yield p
+        for p in iter_ignored_secrets(root):
+            if p.resolve() not in seen:
+                seen.add(p.resolve())
                 yield p
         return
     for dirpath, dirnames, filenames in os.walk(root):
         dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
         for name in filenames:
             p = Path(dirpath) / name
-            if is_scannable(p):
+            # os.walk already pruned SKIP_DIRS relative to the scan root;
+            # an ancestor path component must not suppress the whole scan.
+            if is_scannable(p, ignore_skip_dirs=True):
                 yield p
 
 
+def emit_findings(findings):
+    for path, line, name in findings:
+        loc = f"{path}:{line}" if line else path
+        print(f"FINDING {loc}: {name}")
+    if findings:
+        print(f"scan_secrets.py: {len(findings)} finding(s) — do NOT commit; rotate if real (exit 1)")
+
+
 def main():
     ap = argparse.ArgumentParser()
     ap.add_argument("--diff", default="", help="git diff range, e.g. main..HEAD or BASE..HEAD")
@@ -167,28 +224,32 @@ def main():
     if args.all:
         files = 0
         total = 0
+        capped = []
         for p in iter_all(Path(args.all)):
             files += 1
             if files > MAX_FILES or total > MAX_BYTES:
-                print(f"scan_secrets.py: scan budget exceeded ({files} files / "
-                      f"{total // (1024 * 1024)} MiB; cap {MAX_FILES} / "
-                      f"{MAX_BYTES // (1024 * 1024)} MiB) — narrow the path "
-                      f"(exit 1)", file=sys.stderr)
-                return 1
+                capped.append(f"scan budget at {files} files / {total // (1024 * 1024)} MiB")
+                break
             try:
                 if p.stat().st_size > MAX_FILE_BYTES:
+                    capped.append(f"{p} > {MAX_FILE_BYTES // (1024 * 1024)} MiB")
                     continue
                 text = p.read_text(errors="replace")
-            except OSError:
+            except OSError as e:
+                capped.append(f"{p}: {e}")
                 continue
             total += len(text.encode("utf-8", "replace"))
             findings += scan_text(str(p), text)
+        if capped:
+            emit_findings(findings)
+            for line in capped[:5]:
+                print(f"scan_secrets.py: not fully scanned — {line}", file=sys.stderr)
+            print(f"scan_secrets.py: scan INCOMPLETE ({len(capped)} cap/skip event(s)) — "
+                  f"cannot certify clean (exit 1)", file=sys.stderr)
+            return 1
 
     if findings:
-        for path, line, name in findings:
-            loc = f"{path}:{line}" if line else path
-            print(f"FINDING {loc}: {name}")
-        print(f"scan_secrets.py: {len(findings)} finding(s) — do NOT commit; rotate if real (exit 1)")
+        emit_findings(findings)
         return 1
     print("scan_secrets.py: clean (named check: aws/github/slack/ai-keys/pem/jwt/generic-credential)")
     return 0
diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
index 73d9986..b31445e 100644
--- a/scripts/vibeweaver-audit-core.js
+++ b/scripts/vibeweaver-audit-core.js
@@ -672,16 +672,27 @@ export function stopEuphemism(text) {
 export function currentLogBlock(logText) {
   if (!logText || typeof logText !== "string") return ""
   const blocks = logText.split(/^(?=## )/m)
-  return blocks.length ? blocks[blocks.length - 1] : logText
+  // Same selection as assert_artifacts.py: the LAST iter-bearing block. A
+  // trailing `## Notes`/`## Correction` heading must not hide a completed
+  // wave (or let an old final-run suppress a genuinely incomplete task).
+  let cur = ""
+  for (const b of blocks) {
+    if (/^- iter \d+ (?:PASS|FAIL)\b/m.test(b)) cur = b
+  }
+  return cur || (blocks.length ? blocks[blocks.length - 1] : logText)
 }
 
 // Pure verdict over a trigger + the terminal-state whitelist. Never throws.
 //   trigger    {kind:"euphemism"|"truncation", match} | null
+//   positiveIncomplete  no trigger, but on-disk task is incomplete (no
+//              `- final-run:` pass=0/fail=0 and no gate marker) and the
+//              session wrote after the last user message
 //   taskActive acceptance.md exists AND the session produced tool calls AND
 //              the current log block has no final-run (wave not completed)
 //   pausedState / classE / gateMarker / userStop / tailQuestion — whitelist
 //   telemetry  host carries message-level usage (v1 yes, v2 no)
-// → { action: "prompt"|"debt"|"ignore", why, kind? }
+// → { action: "prompt"|"debt"|"ignore", why, kind? } — kind may be
+//   "incomplete" when the positive predicate fired without a euphemism.
 export function stopGuardDecision(o) {
   const t = o && o.trigger
   // Positive completion predicate (§V12): no euphemism is required when the
@@ -709,7 +720,7 @@ export function stopGuardPrompt({ kind, fill, fillKnown }) {
       : kind === "incomplete"
         ? "On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --final … pass=N/fail=0` and your last message has no `[Verification Gate]`."
         : "Your last message declared context exhaustion and stopped mid-task."
-  const known = fillKnown && Number.isFinite(fill)
+  const known = kind === "euphemism" && fillKnown && Number.isFinite(fill)
   const fillLine = known
     ? fill < 0.9
       ? ` Measured context fill ≈ ${Math.round(fill * 100)}% (harness telemetry, one turn stale) — an exhaustion claim far below the limit has no basis.`
diff --git a/tests/assert_artifacts.py b/tests/assert_artifacts.py
index 138aaf6..462a826 100644
--- a/tests/assert_artifacts.py
+++ b/tests/assert_artifacts.py
@@ -41,8 +41,9 @@ BLOB_FAIL = 40 * 1024 * 1024
 VENDOR_RE = re.compile(
     r"(^|/)(?:node_modules|\.pnpm-store|\.venv|venv|site-packages|"
     r"__pycache__|\.next|\.nuxt|coverage|ms-playwright|playwright-report|"
-    r"test-results)(?:/|$)")
+    r"test-results|\.yarn/cache)(?:/|$)")
 BUILD_RE = re.compile(r"(^|/)(?:dist|build|target)(?:/|$)")
+SECRET_NAME_RE = re.compile(r"(^\.env($|\.)|\.(pem|key|crt)$|^config\.local\.)")
 NODE_MANIFESTS = ("package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml",
                   "yarn.lock", "package-lock.json")
 PY_MANIFESTS = ("requirements.txt", "pyproject.toml", "Pipfile",
@@ -58,6 +59,7 @@ def warn(msg: str, code: str = ""):
     WARN_LINES.append({"code": code or CUR_GROUP, "detail": msg})
 PASSES = 0
 GIT_TIMEOUT = False
+UNTRACKED_ERROR = 0
 
 # Group 13 word sets, chosen for what vibeweaver logs actually overclaim with.
 # CLAIM  — verbs that assert a verification result happened.
@@ -223,13 +225,44 @@ def untracked_files(root):
 
     Returns at most UNTRACKED_LIMIT paths; UNTRACKED_TOTAL preserves the real
     count so group 21 can fail fast instead of walking a 45k-file tree."""
-    global UNTRACKED_TOTAL
+    global UNTRACKED_TOTAL, UNTRACKED_ERROR
     rc, out = _git(root, "ls-files", "--others", "--exclude-standard")
-    lines = [_unquote_git(l) for l in out.splitlines() if l.strip()] if rc == 0 else []
-    UNTRACKED_TOTAL = len(lines)
+    if rc != 0:
+        UNTRACKED_ERROR = rc
+        return []
+    UNTRACKED_ERROR = 0
+    lines = [_unquote_git(l) for l in out.splitlines() if l.strip()]
+    # Keep the MAX observed count: a later transient failure/empty result must
+    # not erase an earlier flood observation.
+    UNTRACKED_TOTAL = max(UNTRACKED_TOTAL, len(lines))
     return lines[:UNTRACKED_LIMIT]
 
 
+def ignored_secret_files(root):
+    """Ignored files whose NAME is a secret carrier (`.env*`, keys, certs).
+    `.gitignore` is prevention, not a blindfold — group 14 must still scan
+    these, while dependency/build caches stay excluded."""
+    out = []
+    skip = {".git", ".vibeweaver", "node_modules", ".pnpm-store", ".venv",
+            "venv", "site-packages", "__pycache__", "dist", "build", "target",
+            "coverage", ".next", ".nuxt", ".cache", "Library",
+            "ms-playwright", "playwright-report", "test-results"}
+    try:
+        for dirpath, dirnames, filenames in os.walk(root):
+            dirnames[:] = [d for d in dirnames if d not in skip]
+            for name in filenames:
+                if SECRET_NAME_RE.search(name):
+                    p = pathlib.Path(dirpath) / name
+                    try:
+                        if p.is_file() and p.stat().st_size <= 1_000_000:
+                            out.append(str(p.relative_to(root)))
+                    except OSError:
+                        pass
+    except OSError:
+        pass
+    return out
+
+
 HUNK = re.compile(r"^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@")
 
 
@@ -312,7 +345,8 @@ def secret_scan(root, vl=""):  # vl = CURRENT task block (approval scoping)
     for path, (added, _r) in parse_diff(wave_diff_text(root)).items():
         for lineno, l in added:
             hit(path, lineno, l)
-    for rel in untracked_files(root):
+    scan_paths = list(dict.fromkeys(untracked_files(root) + ignored_secret_files(root)))
+    for rel in scan_paths:
         p = root / rel
         try:
             if not p.is_file() or p.stat().st_size > 1_000_000:
@@ -648,22 +682,37 @@ def claim_without_coverage(vl: str):
     return hits
 
 
-def _has_manifest(root: pathlib.Path, names) -> bool:
-    if any((root / n).exists() for n in names):
-        return True
+def _manifest_dirs(root: pathlib.Path, names):
+    """Manifest directories up to depth 3 — monorepo `services/api/` too."""
+    dirs = []
+    skip = {".git", ".venv", "venv", "node_modules", ".pnpm-store", "dist",
+            "build", "target", "coverage", ".next", ".nuxt", "site-packages",
+            "__pycache__", "ms-playwright", "playwright-report", "test-results"}
     try:
-        for child in root.iterdir():
-            if child.is_dir() and not child.name.startswith("."):
-                if any((child / n).exists() for n in names):
-                    return True
+        for dirpath, dirnames, _filenames in os.walk(root):
+            rel = pathlib.Path(dirpath).relative_to(root)
+            if len(rel.parts) > 3:
+                dirnames[:] = []
+                continue
+            dirnames[:] = [d for d in dirnames
+                           if d not in skip and not d.startswith(".")]
+            if any((pathlib.Path(dirpath) / n).exists() for n in names):
+                dirs.append(pathlib.Path(dirpath))
     except OSError:
         pass
-    return False
+    return dirs
 
 
 def _ignored(root: pathlib.Path, rel: str) -> bool:
-    rc, _ = _git(root, "check-ignore", "-q", "--no-index", rel)
-    return rc == 0
+    """True only when a COMMITTED .gitignore supplies the match.
+
+    `check-ignore -q` alone would accept a global excludes file or
+    `.git/info/exclude`, leaving collaborators/CI unprotected."""
+    rc, out = _git(root, "check-ignore", "-v", "--no-index", rel)
+    if rc != 0:
+        return False
+    src = out.split(":", 1)[0].strip()
+    return src.endswith(".gitignore") and "/.git/" not in src
 
 
 def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
@@ -674,7 +723,11 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
     history. This gate fails BEFORE that state becomes the baseline."""
     rc, _ = _git(root, "rev-parse", "--git-dir")
     if rc != 0:
-        if existing:
+        if rc in (-2, -3):
+            check(False, "repo-hygiene: git call timed out/overflowed — cannot verify the repository (fail-closed; re-run)")
+        elif (root / ".git").exists():
+            check(False, "repo-hygiene: git command failed inside an existing .git — cannot verify (fail-closed)")
+        elif existing:
             check(True, "repo-hygiene: na (no git repo)")
         else:
             check(False, "new-project git repo missing — run `git init` first (C1 step 1)")
@@ -682,21 +735,51 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
 
     check((root / ".gitignore").is_file(),
           "repo-hygiene: .gitignore missing — write it BEFORE installing dependencies (A10.1/APPENDIX §A12)")
-    node = _has_manifest(root, NODE_MANIFESTS)
-    pnpm = _has_manifest(root, ("pnpm-lock.yaml", "pnpm-workspace.yaml"))
-    py = _has_manifest(root, PY_MANIFESTS)
-    if node:
-        check(_ignored(root, "node_modules/probe"),
-              "repo-hygiene: .gitignore does not cover node_modules/ — `git add -A` would sweep dependencies into history")
-    if pnpm:
-        check(_ignored(root, ".pnpm-store/probe"),
-              "repo-hygiene: .gitignore does not cover .pnpm-store/ — the 886MB incident path")
-    if py:
-        check(_ignored(root, ".venv/probe") or _ignored(root, "venv/probe"),
-              "repo-hygiene: .gitignore does not cover .venv/ or venv/ — Python deps are not source")
+    rc, _ = _git(root, "ls-files", "--error-unmatch", ".gitignore")
+    check(rc == 0,
+          "repo-hygiene: .gitignore is untracked — commit it so collaborators/CI get the protection")
+
+    node_dirs = _manifest_dirs(root, NODE_MANIFESTS)
+    pnpm_dirs = _manifest_dirs(root, ("pnpm-lock.yaml", "pnpm-workspace.yaml"))
+    py_dirs = _manifest_dirs(root, PY_MANIFESTS)
+    if node_dirs:
+        missing = []
+        for d in node_dirs:
+            rel = (d / "node_modules/probe").relative_to(root).as_posix()
+            if not _ignored(root, rel):
+                missing.append(rel)
+        check(not missing,
+              "repo-hygiene: .gitignore does not cover node_modules/ at: "
+              + ", ".join(missing[:3]) + (" …" if len(missing) > 3 else "")
+              + " — `git add -A` would sweep dependencies into history")
+    if pnpm_dirs:
+        missing = []
+        for d in pnpm_dirs:
+            rel = (d / ".pnpm-store/probe").relative_to(root).as_posix()
+            if not _ignored(root, rel) and not _ignored(root, ".pnpm-store/probe"):
+                missing.append(rel)
+        check(not missing,
+              "repo-hygiene: .gitignore does not cover .pnpm-store/ at: "
+              + ", ".join(missing[:3]) + (" …" if len(missing) > 3 else "")
+              + " — the 886MB incident path")
+    if py_dirs:
+        missing = []
+        for d in py_dirs:
+            rel_venv = (d / ".venv/probe").relative_to(root).as_posix()
+            rel_venv2 = (d / "venv/probe").relative_to(root).as_posix()
+            if not (_ignored(root, rel_venv) or _ignored(root, rel_venv2)):
+                missing.append(rel_venv)
+        check(not missing,
+              "repo-hygiene: .gitignore does not cover .venv/ or venv/ at: "
+              + ", ".join(missing[:3]) + (" …" if len(missing) > 3 else "")
+              + " — Python deps are not source")
 
     rc, out = _git(root, "ls-files")
-    tracked = [l for l in out.splitlines() if l.strip()] if rc == 0 else []
+    if rc != 0:
+        check(False, "repo-hygiene: git ls-files failed — cannot verify tracked paths (fail-closed)")
+        tracked = []
+    else:
+        tracked = [l for l in out.splitlines() if l.strip()]
     bad = [p for p in tracked if VENDOR_RE.search(p)]
     check(not bad,
           "repo-hygiene: tracked vendor/cache path(s): " + ", ".join(bad[:3])
@@ -707,12 +790,18 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
         warn("repo-hygiene: tracked build output(s): " + ", ".join(built[:3])
              + (" …" if len(built) > 3 else "") + " — verify these are not generated (A10.1)", "21")
 
+    check(UNTRACKED_ERROR == 0,
+          "repo-hygiene: git ls-files --others failed — cannot verify the untracked count (fail-closed)")
+    if UNTRACKED_TOTAL > 500:
+        warn(f"repo-hygiene: {UNTRACKED_TOTAL} untracked non-ignored files (> 500) — likely a missing ignore rule", "21")
     check(UNTRACKED_TOTAL <= UNTRACKED_LIMIT,
           f"repo-hygiene: {UNTRACKED_TOTAL} untracked non-ignored files > {UNTRACKED_LIMIT} — fix .gitignore or split the wave; refusing to scan the tree")
 
     rc, out = _git(root, "count-objects", "-v")
     size_kib = 0
-    if rc == 0:
+    if rc != 0:
+        check(False, "repo-hygiene: git count-objects failed — cannot verify .git size (fail-closed)")
+    else:
         for line in out.splitlines():
             m = re.match(r"^(?:size|size-pack):\s*(\d+)", line)
             if m:
@@ -722,11 +811,13 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
     if size_kib > GIT_SIZE_WARN_KIB:
         warn(f"repo-hygiene: .git is {size_kib / 1024:.0f} MiB (> 200 MiB) — schedule the A10.1 history audit", "21")
 
-    if final and size_kib > GIT_SIZE_WARN_KIB:
+    if final:
         rc, out = _git(root, "cat-file", "--batch-check=%(objecttype) %(objectsize)",
                        "--batch-all-objects")
         max_blob = 0
-        if rc == 0:
+        if rc != 0:
+            check(False, "repo-hygiene: git cat-file failed — cannot verify the largest blob (fail-closed)")
+        else:
             for line in out.splitlines():
                 parts = line.split()
                 if len(parts) == 2 and parts[0] == "blob":
@@ -739,6 +830,8 @@ def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
         if max_blob > BLOB_WARN:
             warn(f"repo-hygiene: largest blob {max_blob / 1024 / 1024:.1f} MiB (> 10 MiB) — audit before the next wave", "21")
 
+    check(not GIT_TIMEOUT,
+          "repo-hygiene: a git call timed out — cannot fully verify the repository (fail-closed; re-run)")
     if WAVE_TOO_LARGE:
         check(False, f"repo-hygiene: change wave too large ({WAVE_TOO_LARGE}) — split the wave before verification")
 
diff --git a/tests/evidence_manifest.json b/tests/evidence_manifest.json
index 4ac81e4..d171fa1 100644
--- a/tests/evidence_manifest.json
+++ b/tests/evidence_manifest.json
@@ -1,5 +1,5 @@
 {
- "code_fingerprint": "61d56311c5572a495728f4572e89d31cdf81de9e82cfd9c1dd1d194c58586f78",
+ "code_fingerprint": "f4257a4e5cfdef4770a99da9fbacd914050061878a7352ea1ab08a0b1d9cb96f",
  "files": {
   "tests/probe_vision.png": {
    "sha256": "bbb4575d3969ef5c8558cd42ea5d232f64d2a68a55702aa355a3e038faee725c",
diff --git a/tests/gate_failclosed_test.mjs b/tests/gate_failclosed_test.mjs
index fc1181f..5f781e1 100644
--- a/tests/gate_failclosed_test.mjs
+++ b/tests/gate_failclosed_test.mjs
@@ -260,6 +260,52 @@ function realFixture(name, mutate) {
     `ms=${ms} ${(r.block || "NO BLOCK").slice(0, 160)}`)
 }
 
+// ---------- D5-11: a lossy digest must NOT serve a cached PASS ----------
+{
+  const root = realFixture("lossy-cache", () => {})
+  // Replace the real assert with a cheap counter (the digest behavior is
+  // what is under test). The script is outside tests/ to avoid re-keying.
+  writeFileSync(
+    path.join(root, "tests", "assert_artifacts.py"),
+    [
+      "import json, pathlib",
+      "p = pathlib.Path(__file__).resolve().parent.parent / 'runs.txt'",
+      "p.write_text((p.read_text() if p.exists() else '') + 'x')",
+      "print(json.dumps({'ok': True, 'passes': 1, 'fails': []}))",
+    ].join("\n")
+  )
+  mkdirSync(path.join(root, "scratch"), { recursive: true })
+  for (let i = 0; i < 2500; i++) writeFileSync(path.join(root, "scratch", `f${i}.txt`), "x\n")
+  await gateWrite(root, "src/first.js")
+  await gateWrite(root, "src/second.js")
+  const runs = existsSync(path.join(root, "runs.txt")) ? readFileSync(path.join(root, "runs.txt"), "utf8").length : 0
+  rec("D5-11 lossy digest never serves a cached PASS (2 writes -> 2 assert runs)",
+    runs === 2, `runs=${runs}`)
+}
+
+// ---------- D5-12: depth truncation is lossy, never cacheable ----------
+{
+  const root = realFixture("deep-lossy", () => {})
+  writeFileSync(
+    path.join(root, "tests", "assert_artifacts.py"),
+    [
+      "import json, pathlib",
+      "p = pathlib.Path(__file__).resolve().parent.parent / 'runs.txt'",
+      "p.write_text((p.read_text() if p.exists() else '') + 'x')",
+      "print(json.dumps({'ok': True, 'passes': 1, 'fails': []}))",
+    ].join("\n")
+  )
+  let dir = path.join(root, "deep")
+  for (let i = 0; i < 14; i++) dir = path.join(dir, `d${i}`)
+  mkdirSync(dir, { recursive: true })
+  writeFileSync(path.join(dir, "leaf.txt"), "x\n")
+  await gateWrite(root, "src/first.js")
+  await gateWrite(root, "src/second.js")
+  const runs = existsSync(path.join(root, "runs.txt")) ? readFileSync(path.join(root, "runs.txt"), "utf8").length : 0
+  rec("D5-12 depth-truncated digest never serves a cached PASS (2 writes -> 2 runs)",
+    runs === 2, `runs=${runs}`)
+}
+
 // ---------- D3: evidence-path exemption is traversal/symlink-safe ----------
 
 {
diff --git a/tests/review_package.md b/tests/review_package.md
index db51d1c..3dc8605 100644
--- a/tests/review_package.md
+++ b/tests/review_package.md
@@ -1,1316 +1,1498 @@
-# Review package — loop-guard identical-tool-run (261964b..HEAD)
+# Review Package — repo-hygiene hard gate + bounded hot path + silent-stop predicate
 
-## git log --oneline
-1620a3d wip-iter-3: red lines (A4.10/A4.1/SKILL.md) + decisions + memory + system sync
-ebd0a32 wip-iter-2: identical-tool-run detector + wiring GREEN (selftest 249/0, sweep 41/0)
+- Range: `b164230..dde5f0a` (baseline `backup: before changes` → wave head)
+- Task: COV-13 Class CODE / Lane L; acceptance `tests/acceptance.md`; evidence `tests/iter3-*.log`
+- Reviewer contract: READ-ONLY. Verdict = Strengths · Critical/Important/Minor (tag Bugs/Security/Compliance, file:line, why) · Assessment.
+- Focus: false positives/negatives, fail-open paths, cache correctness, cross-platform, doc/contract drift, byte caps, test adequacy.
 
-## git diff --stat
- SKILL.md                                   |   2 +-
- TESTING_PROTOCOLS.md                       |  14 +-
- docs/PLAN_loopguard_identical_run.md       |  72 +++++++
- memory/MEMORY.md                           |   1 +
- memory/fix_loopguard_identical_tool_run.md |  67 ++++++
- scripts/audit_selftest.mjs                 | 200 +++++++++++++++++-
- scripts/vibeweaver-audit-core.js           | 100 +++++++++
- tests/acceptance.md                        |  14 +-
- tests/baseline-compat-itr-20261014.log     |  38 ++++
- tests/baseline-itr-20261014.log            | 313 +++++++++++++++++++++++++++++
- tests/compat-after-itr-20261014.log        |  38 ++++
- tests/decisions.md                         |  14 ++
- tests/verification_log.md                  |  37 ++++
- tests/working_note.md                      |   9 +
- vibeweaver-audit.js                        |  46 ++++-
- 15 files changed, 946 insertions(+), 19 deletions(-)
-
-## git diff -U10
+```diff
+diff --git a/APPENDIX.md b/APPENDIX.md
+index 22fd5f2..77e8ede 100644
+--- a/APPENDIX.md
++++ b/APPENDIX.md
+@@ -1043,3 +1043,101 @@ comparative-judgment-unreliable in `tests/verification_log.md` and localize
+ differences via T1/T2 clusters — never side-by-side eyeballing. Protocol
+ guard: do NOT open `probe_compare.expected` or brute-force `--compare-check`
+ — the report must come from the pixels (same rule as the token probe).
++
++## §A12 Repository Hygiene Templates (Universal)
++
++### A12.1 `.gitignore` — write BEFORE installing dependencies
++
++Adapt the sections to the detected stack; keep the **evidence** paths
++(`tests/`, `memory/`, `docs/`) unignored. Every pattern below is cheap
++insurance against the 2026-10-17 incident (pnpm store + browser cache + SQL
++dumps committed by one `git add -A`).
++
++```gitignore
++# OS / editor
++.DS_Store
++Thumbs.db
++*.swp
++*~
++
++# Python
++__pycache__/
++*.py[cod]
++.venv/
++venv/
++env/
++*.egg-info/
++.pytest_cache/
++.mypy_cache/
++.ruff_cache/
++dist/
++build/
++site-packages/
++
++# Node / pnpm / yarn
++node_modules/
++.pnpm-store/
++.yarn/cache/
++.pnpm-debug.log*
++npm-debug.log*
++yarn-error.log*
++
++# Frontend build / test output
++.next/
++.nuxt/
++.parcel-cache/
++coverage/
++playwright-report/
++test-results/
++**/ms-playwright/
++**/Library/Caches/
++
++# Secrets / local config (never commit; still scan the working tree)
++.env
++.env.*
++!.env.example
++*.pem
++*.key
++*.crt
++config.local.toml
++
++# Large archives / dumps (use releases or external storage)
++*.zip
++*.tar.gz
++*.tgz
++*.sql.gz
++dump-*.sql
++
++# Harness / local state
++.vibeweaver/
++```
++
++### A12.2 `script/git_safe_commit.sh` — staging budget check
++
++Use this wrapper for baseline/milestone commits. It rejects tracked vendor
++paths and oversized staged changes before `git commit`; the authoritative
++check remains `assert_artifacts.py` group 21.
++
++```bash
++#!/usr/bin/env bash
++set -euo pipefail
++cd "$(dirname "$0")/../.."
++bad=$(git diff --cached --name-only | grep -E '(^|/)(node_modules|\.pnpm-store|\.venv|venv|site-packages|__pycache__|\.next|coverage|ms-playwright)(/|$)' || true)
++if [ -n "$bad" ]; then
++  echo "git_safe_commit: REFUSED — staged vendor/cache paths:" >&2
++  echo "$bad" >&2
++  echo "Run: git rm -r --cached <paths>; add .gitignore; retry." >&2
++  exit 1
++fi
++max=$(git diff --cached --numstat | awk '{print $1+$2}' | sort -nr | head -1)
++if [ -n "$max" ] && [ "$max" -gt 2000000 ]; then
++  echo "git_safe_commit: REFUSED — staged change has $max changed lines; split it." >&2
++  exit 1
++fi
++git commit "$@"
++```
++
++`git diff --cached --numstat` counts changed lines, not bytes (a binary file
++shows `-`); the `--final` blob check is the byte authority. For a strict
++pre-commit hook, also run `python3 tests/assert_artifacts.py --existing --json`
++and reject a non-zero exit.
+diff --git a/COMPLETION_GATE.md b/COMPLETION_GATE.md
+index e560303..872de17 100644
+--- a/COMPLETION_GATE.md
++++ b/COMPLETION_GATE.md
+@@ -13,7 +13,7 @@
+ - **A4.4 Completion Output** — Covenant Recall · 9-item pre-output self-audit ·
+   Gate Function · log-discipline rule · gate-line field semantics · E2E depth
+   ladder · 8-column table spec + forbidden alternatives
+-- **A4.4.1 G-DED Executable Artifact Assertions** — 19-group assertion table · flags ·
++- **A4.4.1 G-DED Executable Artifact Assertions** — 21-group assertion table · flags ·
+   copy + self-verify
+ - **A4.4.3 Artifact Chain** — every artifact names its upstream link; the
+   chain is the audit trail
+@@ -200,6 +200,8 @@ python3 tests/assert_artifacts.py [--existing] [--backend-only] --final   # --fi
+ | 17b | **exec-check (§V11.9)** — every delivered office asset also needs a recorded executable-behavior check: an `exec-check:` line naming the asset with `clean` or `escalat…` (vbaProject.bin / PDF JavaScript / macro sheet — `escalated → Class CODE` promotes the wave) | §V11.9 delivery exec-check |
+ | 18 | **task-class coherence (COV-13)** — `--class DOC\|CONFIG\|CODE` (or the log's `- class:` first entry of the current task block) N/A's only the class's structurally-free groups (DOC: memory 4 + service-lifecycle 5; CONFIG: memory 4 when the log carries `- memory: na (<why>)`); a `--class` flag contradicting the log's class is a NAMED failure (§V11.7 one class per task); a class never weakens an applicable group | COV-13 / §V11 |
+ | 19 | **working-note lifecycle (§A7.15, `--final` only)** — `tests/working_note.md` must NOT exist at completion time: the task working memory is distilled into `memory/` (A7.9) and deleted before the completion table; a leftover is an undistilled lesson or zombie state leaking into the next task | A7.15 / A7.10 check 6 |
++| 20 | **working-note creation side** — ≥2 iterations or a FAIL requires `- working-note:` lifecycle lines (created → updated → distilled → deleted) or `na (<why>)` in the current task block | §A7.15 |
++| 21 | **repo hygiene / VCS budget** — `.gitignore` present + stack patterns; no tracked vendor/cache; untracked ≤2,000; `.git` ≤1 GiB (warn >200 MiB); largest blob ≤40 MiB at `--final`; wave >2,000 paths fails (no scan) | COV-9 / A10.1 |
+ 
+ The script byte-checks the artifacts behind every Gate Function claim — the
+ external verifier for claims mm-sensor cannot see. The **canonical file is
+@@ -215,7 +217,7 @@ cp <skill-dir>/scripts/assert_artifacts.py tests/assert_artifacts.py
+ ```
+ 
+ The only allowed edit after copying is adding project-specific assertion
+-lines — never remove or weaken groups 1-19.
++lines — never remove or weaken groups 1-21.
+ 
+ **Self-verify the copy is complete (MUST do after copying it):** the script
+ MUST contain each of these 21 markers — `verification_log` · `cap=5` ·
+@@ -618,6 +620,10 @@ Before declaring any task complete, explicitly list and confirm:
+       assertion removed without a `- test-change: <path> — <reason>` log line
+       (group 15) · risk-tier code paths reviewed with
+       `tests/review_package.md` on disk (group 16)
++- [ ] ★ **Repo hygiene (group 21 / A10.1)** — `.gitignore` covers the
++      detected stack; no tracked vendor/cache path; untracked non-ignored
++      ≤2,000; `.git` ≤1 GiB; largest blob ≤40 MiB at `--final`; gate line
++      carries `repo-hygiene: pass (…)` (or `na (no git repo)`)
+ - [ ] Artifact chain linked (§A4.4.3) — acceptance.md names its source, log
+       entries cite criterion #s, review_package records its diff range, fix
+       memory carries commit hashes
+diff --git a/ENGINEERING_STD.md b/ENGINEERING_STD.md
+index 8369b7c..363fe3c 100644
+--- a/ENGINEERING_STD.md
++++ b/ENGINEERING_STD.md
+@@ -140,3 +140,56 @@ them, STOP and reassess before continuing.
+ - Production deploys are human-confirmed: the agent prepares (build,
+   changelog, rollback path); the user authorizes the production action —
+   no autonomous deploy to production targets
++
++### §A10.1 Repository hygiene / VCS budget (COV-9 preflight · assert group 21)
++
++**Why this exists (2026-10-17/18 incident).** An old `git add -A` backup
++commit swept a pnpm store, Playwright browser cache, SQL dumps and a zip into
++history (~1.3 GiB). `.gitignore` was added afterwards and `git rm --cached`
++untracked the files, but the `.git` pack stayed **1.9 GiB / 85,302 objects**;
++`git log --all -- .pnpm-store` still reached ~45k paths. The gate then walked
++and scanned that tree on every write until it was disabled. **Untrack is not
++history cleanup; `.gitignore` is prevention, not a cure.**
++
++Run the preflight BEFORE the baseline commit (C2 Step 5) and before installing
++dependencies (C1 Step 1). `assert_artifacts.py` group 21 is the machine check;
++it runs in every class/profile and cannot be skipped.
++
++| Check | Warn | Hard fail |
++|---|---:|---:|
++| `.gitignore` present | — | missing |
++| tracked dependency/cache path (`node_modules`, `.pnpm-store`, `.venv`, `site-packages`, `__pycache__`, `.next`, `.nuxt`, `coverage`, Playwright caches) | — | any |
++| `.gitignore` covers the detected stack (`node_modules/`; `.pnpm-store/` when pnpm; `.venv/`/`venv/` when Python) | — | missing pattern when the manifest exists |
++| untracked, non-ignored files | > 500 | > 2,000 (refuse to scan) |
++| `.git` size (`git count-objects -v`) | > 200 MiB | > 1 GiB |
++| largest tracked blob (`--final`, when `.git` > 200 MiB) | > 10 MiB | > 40 MiB |
++| change-wave paths | — | > 2,000 (split the wave) |
++
++**Remediation (index only — safe):**
++
++```bash
++# 1) write/extend .gitignore first (APPENDIX §A12), then:
++git rm -r --cached node_modules .pnpm-store .venv dist build 2>/dev/null || true
++git add .gitignore && git commit -m "chore: untrack dependency/build caches"
++# 2) verify the index is clean:
++git ls-files | rg '(^|/)(node_modules|\.pnpm-store|\.venv|site-packages)/' || echo clean
++git count-objects -vH
++```
++
++**History rewrite (destructive — Class-E, user approval required):**
++
++```bash
++git clone --mirror <repo> ../<repo>-backup-$(date +%Y%m%d).git
++git filter-repo --path .pnpm-store --path node_modules --path .venv \
++  --path '*.zip' --path '*.sql.gz' --invert-paths
++git reflog expire --expire=now --all && git gc --prune=now --aggressive
++# coordinate with every collaborator before force-pushing; keep the mirror.
++```
++
++Do not run this automatically. A history rewrite changes every commit hash;
++the user owns that decision. Record it in `tests/decisions.md` (Class-E) and
++verify `git rev-list --objects --all | rg '\.pnpm-store/'` is empty afterward.
++
++**Staging rule:** `git add -u && git add <explicit new paths>` only. Never
++`git add -A` / `git add .` in a mixed workspace. A pre-commit hook is useful
++but bypassable with `--no-verify`; the authoritative gate is group 21.
+diff --git a/REFERENCE.md b/REFERENCE.md
+index a6e2ba1..c5088ce 100644
+--- a/REFERENCE.md
++++ b/REFERENCE.md
+@@ -108,14 +108,17 @@ python tests/api_test.py
+ Decompose user query, ask clarifying questions for ambiguities.
+ **Also: Create `memory/MEMORY.md` index** (see [MEMORY_TEMPLATES.md](MEMORY_TEMPLATES.md) for template).
+ 
+-### Step 1: Initialize Git Repository
++### Step 1: Initialize Git Repository + .gitignore
+ ```bash
+ git init
++# BEFORE installing dependencies: write .gitignore from APPENDIX §A12
++git add .gitignore && git commit -m "chore: repo hygiene baseline"
+ git add -u && git add <explicit new paths> && git commit -m "Initial project setup"
+ ```
+-(A fresh scaffold may `git add -A` only when YOU created every file in the
+-directory this task — never when user files may exist; untracked user files
+-like `.env` must never enter the repo.)
++NEVER `git add -A` in a mixed workspace — it sweeps untracked user files
++(`.env`) and dependency caches (`.pnpm-store`, `node_modules`) into history.
++Untracked user files must never enter the repo; there is no fresh-scaffold
++exception.
+ 
+ ### Step 2: Generate Design Documents
+ - **FLOW_DESIGN.html** — Mermaid flowcharts & sequence diagrams
+@@ -475,6 +478,10 @@ design). Everything else stays fully autonomous.
+ 
+ #### Step 5: Git — Commit Before and After + Verify Clean Baseline
+ ```bash
++# Preflight (A10.1 / assert group 21): .gitignore exists, no tracked vendor,
++# untracked ≤ 2k, .git ≤ 1 GiB. RED → fix .gitignore + `git rm -r --cached`
++# FIRST; history rewrite (filter-repo) is Class-E, user-approved only.
++python3 tests/assert_artifacts.py --existing --json   # copy canonical script if missing
+ git add -u && git commit --allow-empty -m "backup: before changes"   # baseline (tracked-only — never `git add -A`)
+ # ... make changes ...
+ git add -u && git add <explicit new paths> && git commit -m "feat: description of change"
 diff --git a/SKILL.md b/SKILL.md
-index ebdc6e7..dee7102 100644
+index dc43ab4..f5a6d6b 100644
 --- a/SKILL.md
 +++ b/SKILL.md
-@@ -724,21 +724,21 @@ Full ~40-item list: COMPLETION_GATE.md §PRE-OUTPUT (R1b). Before declaring done
- - [ ] Lane L or weak-oracle: `tests/fcv_report.md` exists → `Fresh-verify: pass` (§V1) · Lane L: adversarial review dispatched (§V4)
- - [ ] config from the project config file (never hardcoded) · acceptance checklist passed
+@@ -95,8 +95,7 @@ you write.
+ **behavior-semantic change** (even a one-file diff) — dispatch an independent
+ reviewer (opencode `task` tool) over `git diff <baseline>..<head>` BEFORE the
+ completion table; fix Critical/Important, re-run covering tests, record Minor
+-to memory. "Files changed" counts EVERY path in `git diff --stat` (tests/docs/
+-config included). Non-trigger: the gate-line reason MUST cite `git diff
++to memory. Non-trigger: the gate-line reason MUST cite `git diff
+ --stat` output (actual count + kind), not self-recollection. Risk-tier paths
+ (auth/security/payment/billing/crypto/migration/permission/acl) are
+ NON-SKIPPABLE. Lane L default: TWO adversarial fresh-context reviewers
+@@ -107,16 +106,17 @@ Modify-Existing task, your narration MUST include all three of these
+ literal tokens IN ORDER, on separate lines after you survey the project:
+ ```
+ git add -u && git commit --allow-empty -m "backup: before changes"
+-bash script/linux/<existing-build-or-start-script>.sh  (or existing test runner)  — run-once baseline check
++bash script/linux/<build-or-start>.sh  (or test runner) — run-once baseline check
+ Baseline verified GREEN — proceed  (or: Baseline has N pre-existing failures → reported to user, logged to tests/verification_log.md, awaiting decision)
+ ```
+-"Build passed earlier" does NOT count — EVERY change-wave gets its own three
+-lines. Record the verdict as the FIRST entry under the task heading in
+-`tests/verification_log.md` — the file, not narration, is what group 9
+-machine-checks. Pre-existing failures: report +
++Hygiene preflight before the backup line (A10.1/group 21): `.gitignore` +
++no tracked vendor + budgets; RED = stop. "Build passed earlier" does NOT
++count — EVERY change-wave gets its own three lines. Record the verdict as the
++FIRST entry under the task heading in `tests/verification_log.md` — the file,
++not narration, is what group 9 machine-checks. Pre-existing failures: report +
+ ask (GUIDED) or ADR + proceed with failures quarantined by scope (AUTO).
+-Skipping this makes every later failure unattributable —
+-forbidden. Class DOC may state-skip with:
++Skipping makes later failures unattributable — forbidden. Class DOC may
++state-skip with:
+ `COV-9 skipped — reason: documentation-only change (no runtime to baseline-test)`;
+ Class CONFIG runs the baseline (§V11.3).
  
- **If any item is unchecked, return to fix it. Do NOT output "done".**
- **State-transition permission:** once every PRE-OUTPUT checklist item
- (COMPLETION_GATE §PRE-OUTPUT, the full ~40-item list this core list
- summarizes) is checked and `assert_artifacts.py` exits 0, no further
- evidence-producing tool calls are expected — proceed through the remaining
- documented completion steps (sync/push/memory) and emit the completion
- output; never pad the transition with `echo`/narration tool calls
--(loop-guard `noop-bash` interrupts them, TESTING_PROTOCOLS §A4.10).
-+(loop-guard `noop-bash` / `identical-tool-run` interrupt them, TESTING_PROTOCOLS §A4.10).
+@@ -471,7 +471,7 @@ this completion`. (4) `[Memory Gate] Passed: …` (or `na (reason)` per §V11.3)
+ (5) the gate line — EXACT
+ shape, both HARD-GATE tokens LITERAL, each `pass` / `na`:
+ ```
+-[Verification Gate] Verifier: mm-sensor [video+audio|video|image] | model-native [image] | direct-read | Lane: S/M/L | Class: DOC|CONFIG|CODE | Loop executed: yes/no/N/A | Media graded externally: N/N (video N · audio N · screenshots N) | Iterations: N | Tests executed with artifacts: yes/no | E2E depth: real-HTTP / workflow-trace / service-direct / unit-only | Script-only build/lifecycle: yes/no | Fresh-run on final tree: yes/no | Fresh-verify: pass/N/A | TDD RED evidence: yes/no/N/A | Code review: clean / N-fixed / N/A | assert_artifacts.py: pass=N/fail=0 | covenant_recall: pass/na | memory_gate: pass/na | HARD-GATE-1: NO-TEST-NO-DONE=pass/na | HARD-GATE-2: SCRIPT-ONLY=pass/na
++[Verification Gate] Verifier: mm-sensor [video+audio|video|image] | model-native [image] | direct-read | Lane: S/M/L | Class: DOC|CONFIG|CODE | Loop executed: yes/no/N/A | Media graded externally: N/N (video N · audio N · screenshots N) | Iterations: N | Tests executed with artifacts: yes/no | E2E depth: real-HTTP / workflow-trace / service-direct / unit-only | Script-only build/lifecycle: yes/no | Fresh-run on final tree: yes/no | Fresh-verify: pass/N/A | TDD RED evidence: yes/no/N/A | Code review: clean / N-fixed / N/A | assert_artifacts.py: pass=N/fail=0 | covenant_recall: pass/na | memory_gate: pass/na | repo-hygiene: pass/na (…) | HARD-GATE-1: NO-TEST-NO-DONE=pass/na | HARD-GATE-2: SCRIPT-ONLY=pass/na
+ ```
+ (6) the 8-column completion table — EXACT header order:
+ ```
+diff --git a/VERIFICATION_UPGRADES.md b/VERIFICATION_UPGRADES.md
+index 33b2320..cd50f72 100644
+--- a/VERIFICATION_UPGRADES.md
++++ b/VERIFICATION_UPGRADES.md
+@@ -672,7 +672,12 @@ session is never aborted after a completed turn):
+   false positives not; quoted spans are stripped, ≥2 pattern hits = meta-
+   discussion not a declaration, a single hit must carry cessation intent or
+   end the message), OR that message ended with `finish: "length"`
+-  (output-limit truncation ≠ completion — host bug class opencode#40146);
++  (output-limit truncation ≠ completion — host bug class opencode#40146),
++  OR the **positive on-disk predicate** holds: `tests/acceptance.md` exists,
++  the current task block has no `- final-run:`, the last assistant message has
++  no `[Verification Gate]`, the session made ≥1 write/edit, and no whitelist
++  entry below holds. No euphemism is required — this is the silent-stop leg
++  weak models take (they simply end after a partial edit);
+ - NO terminal-state whitelist entry, each scoped so history cannot immunize
+   the present: `tests/paused_state.md` written DURING this session · a
+   Class-E stop in `tests/decisions.md` written during this session · a
+@@ -702,8 +707,9 @@ corrective (v2 mode · budget exhausted · no prompt channel) is journaled to
+ `.vibeweaver/audit-state.json` (cap 5, same-episode deduped) and replayed
+ into the `## Stop-debt` section of every later `tests/gate_audit.md` — it
+ surfaces at the next audit/final and in Tier-2 human review. Silent
+-abandonment (no claim at all) is indistinguishable from a user walking away
+-and stays a known gap (Tier-2).
++abandonment with an active `acceptance.md` + ≥1 write/edit is covered by the
++positive predicate; a session with no acceptance/tool call remains
++indistinguishable from a user walking away and stays a known gap (Tier-2).
  
- ## Reference Files (companion files)
+ **Corrective prompt contract:** names the contradiction (claim vs measured
+ fill / vs on-disk incompleteness), lists the four legal stops, points at
+diff --git a/scripts/assert_artifacts.py b/scripts/assert_artifacts.py
+index 98bec35..138aaf6 100644
+--- a/scripts/assert_artifacts.py
++++ b/scripts/assert_artifacts.py
+@@ -1,6 +1,6 @@
+ """G-DED artifact assertions — byte-level check of verification claims.
+ Canonical copy: vibeweaver skill `scripts/assert_artifacts.py`.
+-Mirrors COMPLETION_GATE.md §A4.4.1 minimum-check table (groups 1-19).
++Mirrors COMPLETION_GATE.md §A4.4.1 minimum-check table (groups 1-21).
+ Group 12 enforces the A4.1 diagnosis clause; group 13 is a
+ claim-without-scope lint (approach modeled on J-Space Cognition Suite's
+ `ship` check at idea level; implementation here is original —
+@@ -30,6 +30,23 @@ for _s in (sys.stdout, sys.stderr):
+ FAILS = []   # [{"code","severity","detail"}] — machine-readable per D4 (--json)
+ WARN_LINES = []
+ CUR_GROUP = "misc"
++UNTRACKED_LIMIT = 2000      # path-count ceiling: the incident's 45k pnpm files
++UNTRACKED_TOTAL = 0
++WAVE_TOO_LARGE = ""         # non-empty = refuse to materialize the wave diff
++WAVE_CACHE = {}
++GIT_SIZE_WARN_KIB = 200 * 1024
++GIT_SIZE_FAIL_KIB = 1024 * 1024
++BLOB_WARN = 10 * 1024 * 1024
++BLOB_FAIL = 40 * 1024 * 1024
++VENDOR_RE = re.compile(
++    r"(^|/)(?:node_modules|\.pnpm-store|\.venv|venv|site-packages|"
++    r"__pycache__|\.next|\.nuxt|coverage|ms-playwright|playwright-report|"
++    r"test-results)(?:/|$)")
++BUILD_RE = re.compile(r"(^|/)(?:dist|build|target)(?:/|$)")
++NODE_MANIFESTS = ("package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml",
++                  "yarn.lock", "package-lock.json")
++PY_MANIFESTS = ("requirements.txt", "pyproject.toml", "Pipfile",
++                "poetry.lock", "setup.py")
  
- All companions link one level deep from this file; reading them at a Read
- Contract trigger is **MANDATORY** (in full, via the Read tool); do not
- pre-load beyond the active branch. Every file ≤ 45 KB so one Read returns it
- un-truncated.
  
- - [TESTING_PROTOCOLS.md](TESTING_PROTOCOLS.md) — **R1.** §A4.1 full loop
-   protocol · §A4.6 debugging · §A4.7/§A4.7b/§A4.8/§A4.9 canonical · §A4.10
-diff --git a/TESTING_PROTOCOLS.md b/TESTING_PROTOCOLS.md
-index 78bf55f..5c0754e 100644
---- a/TESTING_PROTOCOLS.md
-+++ b/TESTING_PROTOCOLS.md
-@@ -191,20 +191,26 @@ criteria. ONE criterion = ONE pass/fail sentence a verifier can answer yes/no.
- **Step 2 — Act + Capture (modality-aware):** Playwright performs the
- operation; capture evidence per the verifier mode announced in Step 0.
- Save to `tests/` with descriptive names. Template: [APPENDIX.md §A1](APPENDIX.md).
+ def group(code: str):
+@@ -143,31 +160,74 @@ def _unquote_git(p: str) -> str:
+     return out.decode("utf-8", "replace")
  
- **Narration ≠ execution (binding):** a tool call announced in prose is NOT
- the call — only an emitted tool invocation is. Never `echo`/`printf` intent
- markers as bash calls; if your reasoning names a tool, the next emission is
- THAT tool call. Bare literal `echo`/`printf` narration runs (≥4 consecutive,
- no side effects) are mechanically interrupted (loop-guard `noop-bash`); the
- interrupt IS the stall declaration (§A4.10 — log `- stall: noop-bash …`).
-+**Repetition ≠ progress (binding):** re-issuing the SAME tool call with the
-+SAME arguments (≥4 consecutive distinct calls, any tool — MCP included) is
-+mechanically interrupted (loop-guard `identical-tool-run`); that interrupt
-+IS the stall declaration (log `- stall: identical-tool-run …`). Vary the
-+arguments or the tool and carry a one-line diagnosis; legitimate polling
-+varies its cursor/timeout instead of re-issuing an identical call.
- Decorated variants (`>`/`|`/`$(…)`/chained) and interleaved real-action
- loops are known gaps.
  
- Capture set per mode (mm-sensor loaded):
++def _wave_paths(root, base):
++    """Path list for the change wave — cheap preflight before `git log -p`."""
++    paths = set()
++    if base:
++        rc, out = _git(root, "log", "--name-only", "--format=", f"{base}..HEAD")
++    else:
++        rc, out = _git(root, "show", "--name-only", "--format=", "HEAD")
++    if rc == 0:
++        paths.update(l for l in out.splitlines() if l.strip())
++    for args in (["diff", "--name-only", "HEAD"],
++                 ["diff", "--cached", "--name-only"]):
++        rc, out = _git(root, *args)
++        if rc == 0:
++            paths.update(l for l in out.splitlines() if l.strip())
++    return paths
++
++
+ def wave_diff_text(root):
+     """Change-wave diff: PER-COMMIT patches of newest `backup: before changes`
+     commit..HEAD (a net range diff would hide intra-wave add-then-remove),
+-    else `git show HEAD`; plus uncommitted `git diff HEAD`. "" = no git repo."""
++    else `git show HEAD`; plus uncommitted `git diff HEAD`. "" = no git repo.
++
++    Bounded by PATH COUNT before materializing patches (2026-10-18 incident:
++    45k pnpm paths / 1.3GB wave -> OOM). A too-large wave is a hard failure,
++    not a silently empty diff."""
++    global WAVE_TOO_LARGE
++    key = str(root)
++    if key in WAVE_CACHE:
++        return WAVE_CACHE[key]
+     rc, _ = _git(root, "rev-parse", "--git-dir")
+     if rc != 0:
++        WAVE_CACHE[key] = ""
+         return ""
+     rc, sha = _git(root, "log", "--format=%H", "-1", "--fixed-strings",
+                    "--grep=backup: before changes")
++    base = sha.strip() if rc == 0 and sha.strip() else ""
++    paths = _wave_paths(root, base)
++    if len(paths) > UNTRACKED_LIMIT:
++        WAVE_TOO_LARGE = f"{len(paths)} paths > {UNTRACKED_LIMIT}"
++        WAVE_CACHE[key] = ""
++        return ""
+     parts = []
+-    if rc == 0 and sha.strip():
+-        _, d = _git(root, "log", "-p", "--format=", f"{sha.strip()}..HEAD")
++    if base:
++        _, d = _git(root, "log", "-p", "--format=", f"{base}..HEAD")
+         parts.append(d)
+     else:
+         _, d = _git(root, "show", "--format=", "HEAD")
+         parts.append(d)
+     _, d = _git(root, "diff", "HEAD")
+     parts.append(d)
+-    return "\n".join(parts)
++    text = "\n".join(parts)
++    if len(text.encode("utf-8", "replace")) > 16 * 1024 * 1024:
++        WAVE_TOO_LARGE = f"diff {len(text)} bytes > 16 MiB"
++        text = ""
++    WAVE_CACHE[key] = text
++    return text
  
- | Verifier mode | Captured evidence (per flow) |
- |---------------|------------------------------|
- | `model-native [image]` | `tests/<flow>.png` screenshots (before / during / after) — graded via Read tool under §A4.1.1 |
- | `mm-sensor [video+audio]` | `tests/<flow>.mp4` (Playwright `record_video` → ffmpeg transcode from webm) + `tests/<flow>_audio.wav` (in-page Web Audio capture, injected via `add_init_script`) + `tests/<flow>_final.png` (terminal-state screenshot) |
- | `mm-sensor [video]` | `tests/<flow>.mp4` + `tests/<flow>_final.png` (audio capture skipped) |
-@@ -663,21 +669,27 @@ from J-Space Cognition Suite (see repo README → Attribution).
  
- ### DROWNING DETECTION — recognize it early
+ def untracked_files(root):
+-    """Untracked, non-gitignored files (never visible in git diff)."""
++    """Untracked, non-gitignored files (never visible in git diff).
++
++    Returns at most UNTRACKED_LIMIT paths; UNTRACKED_TOTAL preserves the real
++    count so group 21 can fail fast instead of walking a 45k-file tree."""
++    global UNTRACKED_TOTAL
+     rc, out = _git(root, "ls-files", "--others", "--exclude-standard")
+-    return [_unquote_git(l) for l in out.splitlines() if l.strip()] if rc == 0 else []
++    lines = [_unquote_git(l) for l in out.splitlines() if l.strip()] if rc == 0 else []
++    UNTRACKED_TOTAL = len(lines)
++    return lines[:UNTRACKED_LIMIT]
  
- Stall signals: the same sub-problem re-derived with no new constraint ·
- constraints flip-flopping between iterations · the same test failing with a
- mobile but related error · three failed fixes on the same problem (§A4.6
- escalation) · **≥4 consecutive no-op bash calls** — bare `echo`/`printf`
- narration markers standing in for an announced tool call; the loop-guard's
- `noop-bash` finding interrupts this mechanically, and the interrupt itself
- IS a stall declaration (log `- stall: noop-bash …` and take the escape
--below). **Any two signals → declare the stall explicitly in the log**
-+below). **≥4 consecutive identical tool calls** — the same (tool, canonical
-+args) call re-issued with no intervening action (MCP tools included; pid
-+re-observations of one call do not count); the loop-guard's
-+`identical-tool-run` finding interrupts this mechanically, and the interrupt
-+itself IS a stall declaration (log `- stall: identical-tool-run …` and take
-+the escape below). **Any two signals → declare the stall explicitly in the
-+log**
- (`- stall: <signals> — stopping pure iteration`). An undeclared stall
- becomes silent guessing, which looks exactly like reasoning right up until
- it is wrong.
  
- ### PARAMETRIZE — make the unknown finite (before the next direction is chosen)
+ HUNK = re.compile(r"^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@")
+@@ -588,6 +648,101 @@ def claim_without_coverage(vl: str):
+     return hits
  
- 1. Name exactly what the failed iterations could not settle. One unknown per
-    line, in the log.
- 2. Enumerate plausible values as a **finite candidate set** (`timeout ∈
-    {30s, 60s, 120s}`; `the bug is in {routing, auth middleware, handler,
-diff --git a/docs/PLAN_loopguard_identical_run.md b/docs/PLAN_loopguard_identical_run.md
-new file mode 100644
-index 0000000..43ed6f5
---- /dev/null
-+++ b/docs/PLAN_loopguard_identical_run.md
-@@ -0,0 +1,72 @@
-+# PLAN — loop-guard identical-tool-run detector (2026-10-14)
-+
-+Zero-context executor. Wave goal: close the loop-guard blind spot where N
-+repeated calls of the SAME tool with the SAME arguments (non-bash MCP tools
-+included) emit no finding — the 450× `weave-connector_ssh_shell_open`
-+incident class. SOTA anchors: deepseek-harness `repeat-tool-reminder`
-+(chain key `(tool, canonical args)` = deep key-sort + JSON.stringify,
-+advisory-only escalating nudges) · grain `storm.rs` (same-args storm
-+suppression) · OpenClaw/deer-flow (args-hash sliding windows). Chosen shape:
-+trailing consecutive-run detector (D-5 safe: no observation collapsing) in
-+the existing budgeted maybeGuardCheck tool channel.
-+
-+## Consistency Hub
-+
-+| entity | canonical spelling/value/type | source of truth |
-+|---|---|---|
-+| finding kind | `identical-tool-run` (string, kebab-case) | this plan · core+plugin+contract text must match byte-for-byte |
-+| detector export | `identicalToolRunFinding(tools, minRun = IDENTICAL_RUN_MIN) → {kind, pattern} \| null` | scripts/vibeweaver-audit-core.js (Task 1) |
-+| threshold const | `IDENTICAL_RUN_MIN = 4` (aligned with `NOOP_RUN_MIN`) | audit-core.js (Task 1); overridable via config key below |
-+| config key | `loopGuardIdenticalRunMin` (integer ≥ 2, optional, in `config.toml [vibeweaver]`) | vibeweaver-audit.js `readConfig` (Task 3) |
-+| identity fingerprint | `tool + "\u0000" + args` where args = `t.args` (canonical JSON) else `{"command":…}` else `{"filePath":…}` else `{"name":…}` else UNKNOWN-skip | audit-core.js `toolIdentity` (Task 1) |
-+| canonical args field | `t.args` — deep key-sort JSON.stringify of the tool `input` object, sliced to `IN_CAP` (400), over-cap sets `t.truncated = true` | vibeweaver-audit.js both recorder paths (Task 2) |
-+| pid semantics | `t.pid` (part id) — same pid = one call re-observed (dedup, does not consume run); distinct pid = distinct call | matches `noopBashFinding` (R1#4 shape) |
-+| stall declaration | `- stall: identical-tool-run <tool> — <what>` in tests/verification_log.md + `[Convergence]` stalls counter | TESTING_PROTOCOLS §A4.10 (Task 5) |
-+| corrective message prefix | `[loop-guard]` + pattern + legal exits (vary-with-diagnosis · next step · completion-if-all-pass) | vibeweaver-audit.js `loopGuardPrompt` (Task 3), T24e-style contract test |
-+| identity = same | fingerprint string equality after canonicalization (NOT byte equality of raw input JSON) | Task 1 unit tests T30* |
-+| delivery copies | repo root `vibeweaver-audit.js` + `scripts/vibeweaver-audit-core.js` ≡ `~/.config/opencode/plugins/*.js` ≡ `~/.config/opencode/skills/vibeweaver/{vibeweaver-audit.js,scripts/}` | acceptance #7 · install.sh sync |
-+
-+## Task 1 — detector core (TDD RED first)
-+
-+**Files:** Modify `scripts/vibeweaver-audit-core.js` · Modify `scripts/audit_selftest.mjs`.
-+**Interfaces — Produces:** `export function identicalToolRunFinding(tools, minRun = IDENTICAL_RUN_MIN)` and helper `export function toolIdentity(t) → string|null` (null = unknown args); `IDENTICAL_RUN_MIN` is module-internal (exported const). **Consumes:** the `tools` observation array shape already produced by the plugin (`{tool, pid?, command?, filePath?, name?, args?, truncated?}`).
-+**Test seam:** `audit_selftest.mjs` direct unit calls (same seam as T24 unit checks).
-+**Steps:**
-+1. Write T30a–T30k unit checks in audit_selftest.mjs (RED): 4 identical MCP calls distinct pids → finding with kind/pattern(tool/count/preview); 3 → null; different tool breaks; different args breaks; same-pid ×4 re-obs → null; unknown-args skipped (neither start nor mask run); truncated breaks; key-order-independent identity; legacy `{tool,name}` fallback works; bash-command fallback ×4 `ls` → finding; `minRun` parameter respected (2 → fires at 2).
-+2. Run `node scripts/audit_selftest.mjs` — WATCH the T30 checks fail with `detector missing (RED)`; paste into verification_log.
-+3. Implement `toolIdentity` + `identicalToolRunFinding` in audit-core.js (mirror `noopBashFinding` control flow: pid-dedup skip · truncated break · unknown continue · trailing-run count). Verification: `node scripts/audit_selftest.mjs` T30 green + full suite green.
-+
-+## Task 2 — recorder captures canonical args (TDD RED first)
-+
-+**Files:** Modify `vibeweaver-audit.js` (two recorder paths) · Modify `scripts/audit_selftest.mjs`.
-+**Interfaces — Produces:** observations carry `t.args` (canonical JSON, IN_CAP-truncated with `t.truncated`) whenever the event payload actually contains `input`; status-only re-observations (no `state.input`) carry NO args fields. Helper `canonicalJson(value)` (deep key-sort) lives in audit-core.js (exported) and is imported through the `core` module — one spelling, used by recorder and detector alike.
-+**Test seam:** audit_selftest adapter events (`message.part.updated` + `observeToolStart` harness) asserting the recorded `sess.tools` shape and end-to-end firing.
-+**Steps:**
-+1. Write T30m adapter check (RED): 4 `message.part.updated` parts `{type:"tool", tool:"weave-connector_ssh_shell_open", id:"pN", state:{status:"completed", input:{profile:"newsrv", name:"p01c", record:true}}}` with distinct ids → `onDegenerate` fired with `finding.kind === "identical-tool-run"`; one more check T30n: a 5th status-only part `{state:{status:"running"}}` between identical calls does not fabricate identity or mask the run.
-+2. Run — WATCH fail (no finding wired yet / args not recorded).
-+3. Implement `canonicalJson` export in audit-core.js + record `t.args` in BOTH recorder paths (guard: only when `input` is present). Verification: T30m/T30n green.
-+
-+## Task 3 — wire the tool channel + corrective text + config override
-+
-+**Files:** Modify `vibeweaver-audit.js` · Modify `scripts/audit_selftest.mjs`.
-+**Interfaces — Consumes:** `core.identicalToolRunFinding`, `core.canonicalJson`. **Produces:** tool-channel finding resolution `noopBashFinding(sess.tools) || identicalToolRunFinding(sess.tools)`; `loopGuardPrompt` branch for kind `identical-tool-run`; `readConfig` accepts `loopGuardIdenticalRunMin`.
-+**Test seam:** audit_selftest adapter (same as T24g/T24e contract checks).
-+**Steps:**
-+1. Write T30o contract check (RED): corrective text contains `identical-tool-run` AND the literal `- stall: identical-tool-run` AND the three legal exits; T30p: budget semantics — second episode after `loopGuardMaxInterventions` is log-only (no prompt), new-turn re-arm matches noop-bash.
-+2. Run — WATCH fail. Implement the wiring. Verification: T30o/T30p green + T24 suite untouched-green.
-+
-+## Task 4 — delivery copies + full regression
-+
-+**Files:** sync `~/.config/opencode/plugins/vibeweaver-audit.js`, `~/.config/opencode/skills/vibeweaver/vibeweaver-audit.js`, `~/.config/opencode/skills/vibeweaver/scripts/vibeweaver-audit-core.js`.
-+**Steps:** run `bash script/linux/project_build.sh` (selftest + mutation_sweep + plugin_compat); `cmp` every delivery pair (acceptance #7); plugin_compat fail-set compared to `tests/baseline-compat-itr-20261014.log` (must be equal, never larger).
-+
-+## Task 5 — red lines + memory (Class DOC obligations riding the same wave)
-+
-+**Files:** Modify `TESTING_PROTOCOLS.md` (§A4.10 stall signals + §A4.1 narration≠execution note) · `SKILL.md` (loop-guard contract sentence; stay < 49000 B) · `tests/decisions.md` (D-itr-1: D-5 boundary ruling) · `memory/fix_loopguard_identical_tool_run.md` + `memory/MEMORY.md` · `memory/known_gaps_task_class.md` (residual: varied-args tool-frequency layer, deer-flow style).
-+**Steps:** edit each; verify `node scripts/audit_selftest.mjs` T11 size guard still green; grep old spelling to zero hits where renames apply.
-+
-+## Plan self-review
-+
-+- **Coverage** — criteria 1–7 map to Tasks 1–5 (1,2→T1 · 4→T2 · 3→T3 · 5→T4 · 6→T5 · 7→T4).
-+- **Placeholder scan** — no TBD/edge-case handle-later/similar-to-task strings above.
-+- **Type consistency** — `identicalToolRunFinding`/`toolIdentity`/`canonicalJson`/`IDENTICAL_RUN_MIN`/`loopGuardIdenticalRunMin`/`identical-tool-run` spelled identically in every task (hub rows).
-diff --git a/memory/MEMORY.md b/memory/MEMORY.md
-index c7f9cc6..006adeb 100644
---- a/memory/MEMORY.md
-+++ b/memory/MEMORY.md
-@@ -25,20 +25,21 @@
  
- ## External References
- - [GitHub Repo](reference_github_repo.md) — logandoo/vibeweaver remote + local repo path + verify harness
++def _has_manifest(root: pathlib.Path, names) -> bool:
++    if any((root / n).exists() for n in names):
++        return True
++    try:
++        for child in root.iterdir():
++            if child.is_dir() and not child.name.startswith("."):
++                if any((child / n).exists() for n in names):
++                    return True
++    except OSError:
++        pass
++    return False
++
++
++def _ignored(root: pathlib.Path, rel: str) -> bool:
++    rc, _ = _git(root, "check-ignore", "-q", "--no-index", rel)
++    return rc == 0
++
++
++def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
++    """Group 21 — repository hygiene / VCS budget (COV-9 preflight, A10.1).
++
++    The incident class: one `git add -A` committed a pnpm store + browser
++    cache + SQL dumps (~1.3GB); a later `git rm --cached` did not shrink the
++    history. This gate fails BEFORE that state becomes the baseline."""
++    rc, _ = _git(root, "rev-parse", "--git-dir")
++    if rc != 0:
++        if existing:
++            check(True, "repo-hygiene: na (no git repo)")
++        else:
++            check(False, "new-project git repo missing — run `git init` first (C1 step 1)")
++        return
++
++    check((root / ".gitignore").is_file(),
++          "repo-hygiene: .gitignore missing — write it BEFORE installing dependencies (A10.1/APPENDIX §A12)")
++    node = _has_manifest(root, NODE_MANIFESTS)
++    pnpm = _has_manifest(root, ("pnpm-lock.yaml", "pnpm-workspace.yaml"))
++    py = _has_manifest(root, PY_MANIFESTS)
++    if node:
++        check(_ignored(root, "node_modules/probe"),
++              "repo-hygiene: .gitignore does not cover node_modules/ — `git add -A` would sweep dependencies into history")
++    if pnpm:
++        check(_ignored(root, ".pnpm-store/probe"),
++              "repo-hygiene: .gitignore does not cover .pnpm-store/ — the 886MB incident path")
++    if py:
++        check(_ignored(root, ".venv/probe") or _ignored(root, "venv/probe"),
++              "repo-hygiene: .gitignore does not cover .venv/ or venv/ — Python deps are not source")
++
++    rc, out = _git(root, "ls-files")
++    tracked = [l for l in out.splitlines() if l.strip()] if rc == 0 else []
++    bad = [p for p in tracked if VENDOR_RE.search(p)]
++    check(not bad,
++          "repo-hygiene: tracked vendor/cache path(s): " + ", ".join(bad[:3])
++          + (" …" if len(bad) > 3 else "")
++          + " — `git rm -r --cached` them, then commit .gitignore (index-only cleanup does NOT shrink .git)")
++    built = [p for p in tracked if BUILD_RE.search(p)]
++    if built:
++        warn("repo-hygiene: tracked build output(s): " + ", ".join(built[:3])
++             + (" …" if len(built) > 3 else "") + " — verify these are not generated (A10.1)", "21")
++
++    check(UNTRACKED_TOTAL <= UNTRACKED_LIMIT,
++          f"repo-hygiene: {UNTRACKED_TOTAL} untracked non-ignored files > {UNTRACKED_LIMIT} — fix .gitignore or split the wave; refusing to scan the tree")
++
++    rc, out = _git(root, "count-objects", "-v")
++    size_kib = 0
++    if rc == 0:
++        for line in out.splitlines():
++            m = re.match(r"^(?:size|size-pack):\s*(\d+)", line)
++            if m:
++                size_kib += int(m.group(1))
++    check(size_kib <= GIT_SIZE_FAIL_KIB,
++          f"repo-hygiene: .git is {size_kib / 1024:.0f} MiB > 1 GiB — history is contaminated; run the A10.1 filter-repo runbook (Class-E, backup first)")
++    if size_kib > GIT_SIZE_WARN_KIB:
++        warn(f"repo-hygiene: .git is {size_kib / 1024:.0f} MiB (> 200 MiB) — schedule the A10.1 history audit", "21")
++
++    if final and size_kib > GIT_SIZE_WARN_KIB:
++        rc, out = _git(root, "cat-file", "--batch-check=%(objecttype) %(objectsize)",
++                       "--batch-all-objects")
++        max_blob = 0
++        if rc == 0:
++            for line in out.splitlines():
++                parts = line.split()
++                if len(parts) == 2 and parts[0] == "blob":
++                    try:
++                        max_blob = max(max_blob, int(parts[1]))
++                    except ValueError:
++                        pass
++        check(max_blob <= BLOB_FAIL,
++              f"repo-hygiene: largest blob {max_blob / 1024 / 1024:.1f} MiB > 40 MiB — move it to LFS/releases and rewrite history (A10.1)")
++        if max_blob > BLOB_WARN:
++            warn(f"repo-hygiene: largest blob {max_blob / 1024 / 1024:.1f} MiB (> 10 MiB) — audit before the next wave", "21")
++
++    if WAVE_TOO_LARGE:
++        check(False, f"repo-hygiene: change wave too large ({WAVE_TOO_LARGE}) — split the wave before verification")
++
++
+ def main():
+     global PASSES
+     ap = argparse.ArgumentParser()
+@@ -1202,8 +1357,13 @@ def main():
+                   "`- working-note:` lifecycle lines (created → updated → distilled → deleted) "
+                   "or a stated `- working-note: na (<why>)` (§A7.15 creation side)")
  
- ## Fix Tracking
- - ⏳ [Fix: release 日志 append-only](fix_release_journal_append.md) — RELEASES_CAP 连坐渲染丢行 + 区段被 packet 引用头遮蔽；全段扫描 merge + T33a–f（repo a2413fd）
- - ⏳ [Fix: selftest fixture 漂移](fix_selftest_fixture_drift.md) — wave19 group-20 创建侧规则后 scaffoldComplete 缺 working-note 行致六项级联；一行修复 219/6→0（dev b316a51）
- - ⏳ [Fix: payload 守卫/安装器缺口](fix_payload_guard_installer_gap.md) — VERIFICATION_UPGRADES.md 自 wave13 起未被安装 + PAYLOAD_FILES 缺 3 条目 + dev 缺 scan_secrets/ab；已修并四副本同步（repo dc0e6d8）
- - ⏳ [Fix: loop-guard blind spots](fix_loopguard_blindspots.md) — reasoning 通道/counter 墙（严格+1）/turn 上限 64KB（turnCeilingAt 窗口）/标点墙 2KB；`#r` 后缀双计数教训；pin 空转须 revert 检验；id-less=per-session 兜底
- - ⏳ [Fix: loop-guard "Stop it." wall](fix_loopguard_stopit_wall.md) — 尾随空白种子洞/内嵌行 gate 洞/episode 闩锁洞；gate=256（128 放开表行 FP）；整尾 rtrim 会打断硬换行墙行对齐（N1）；每通道 fireMsgID
-+- ⏳ [Fix: loop-guard identical-tool-run](fix_loopguard_identical_tool_run.md) — 同 (tool, canonical args) 连发 ≥4（MCP 含）检测器（distinct pid、D-5 不折叠）；配置 `loopGuardIdenticalRunMin`；残留=变参高频层
- - ✅ [Fix: Audit Latch Same-Session Escape](fix_audit_latch_same_session_escape.md) — wave13: new-task acceptance release key + BAD-signature no-re-latch guard (multi-wave DOC→CODE deadlock root cause)
- - ⏳ [Fix: Audit RED Latch Deadlock](fix_audit_red_latch_20260821.md) — Session-scoped latch + stale release + nested tests exemption (awaiting user confirmation)
- - ⏳ [Fix: wave6 consistency](fix_wave6_consistency.md) — covenant-count drift (all 11→12) + T6 `--calib` guard/skip hardening (commit 904dd02)
- - ⏳ [Fix: opencode v2.0 plugin dual-compat](fix_opencode_v2_plugin_dual_compat.md) — default export {id, server, setup}; both loaders verified (commit 935f0e6)
- - ⏳ [Fix: v1 startup noise + C8 self-clearing + loop-guard](fix_startup_noise_c8_loopguard.md) — hybrid bridge silent; C8 flags once/root (final-only); degenerate-generation interrupt+correct (commit 79f87d5)
++    # 21) repository hygiene / VCS budget (COV-9 preflight, A10.1) — every
++    #     class and every project kind; no profile can skip it.
++    group("21")
++    repo_hygiene_check(root, existing, args.final)
++
+     if GIT_TIMEOUT:
+-        warn("groups 14-16: a git call timed out — content gates ran "
++        warn("groups 14-16/21: a git call timed out — content gates ran "
+              "on partial data (fail-open); re-run to confirm", "git")
  
- ## Key Dependencies & Conventions
- - Per-skill `README.md` NEVER enters a sync payload (verify_skill one-level-link rule); changelog goes to repo-root README + commit message
- - The installed plugin pair (`~/.config/opencode/plugins/`) only takes effect after an opencode restart
- - opencode plugin contracts (v1 readV1Plugin + legacy iterate · v2 PluginModule default-only schema · v2 hook/event shapes · 1.18.32 hybrid bridge partial-ctx): see [opencode v1/v2 plugin contracts](reference_opencode_plugin_contracts.md)
-diff --git a/memory/fix_loopguard_identical_tool_run.md b/memory/fix_loopguard_identical_tool_run.md
-new file mode 100644
-index 0000000..5e90cc9
---- /dev/null
-+++ b/memory/fix_loopguard_identical_tool_run.md
-@@ -0,0 +1,67 @@
-+---
-+name: Fix: loop-guard identical-tool-run detection
-+description: wave 2026-10-14 — 同 (tool, canonical args) 工具调用连发（MCP 含）逃逸全部停止机制；tool 通道身份重复检测器 + 红线同步；D-5 边界裁定（distinct pid 永不折叠）
-+type: fix
-+date: 2026-10-14
-+status: ⏳
-+commit: (see repo git log)
-+file_refs:
-+  - path: scripts/vibeweaver-audit-core.js
-+    range: "canonicalJson / toolIdentity / identicalToolRunFinding"
-+  - path: vibeweaver-audit.js
-+    range: "recorder args capture · maybeGuardCheck tool channel · loopRecoveryText"
-+  - path: scripts/audit_selftest.mjs
-+    range: "T32a-k"
-+  - path: docs/PLAN_loopguard_identical_run.md
-+    range: "Consistency Hub"
-+---
-+
-+# Fix: loop-guard identical-tool-run（同参工具连发自动中断）
-+
-+**Problem (user-reported, 2026-10-14):** 会话中出现 ~450 次完全相同的
-+`weave-connector_ssh_shell_open [profile=newsrv, name=p01c, record=true]`
-+连发（零夹杂文本），既有探针/hook 全部沉默。用户问「不是已经有探针和硬
-+stop hook 了吗」。
-+
-+**Root cause（结构性盲区，非 hook 失效）:**
-+1. tool 通道只有 `noopBashFinding` 一个检测器，且 `t.tool !== "bash"`
-+   立即 break（audit-core）——MCP 工具不可见；
-+2. text 通道检测器全是字节级（周期/+1/字符周期/runaway 字节天花板），
-+   事故文本只有一行，文本流无退化形状；
-+3. stop-guard 管假停话术、gate 物理门只 gate 写文件——都不看工具重复；
-+4. COV-7 cap/stall 是契约文本，纯工具重试循环到不了 Step 3，计数器不推进
-+   （noop-bash 波已记的同款缺口）；
-+5. **相邻相同调用检测被 D-5 明确否决**（会误伤 pid-less 重观测/深想
-+   `echo "direct"` ×6 案例的折叠语义）——身份重复是已知接受的盲区。
-+
-+**Fix:** `identicalToolRunFinding`（audit-core）：尾随连续 run，指纹
-+`tool + "\0" + canonical args`（deep key-sort JSON，对齐 deepseek-harness
-+repeat-tool-reminder chain key；`toolIdentity` 对 args 字符串二次规范化，
-+键序无关），≥ IDENTICAL_RUN_MIN=4 个 **distinct pid** →
-+`{kind:"identical-tool-run"}`；接入 `maybeGuardCheck` tool 通道
-+（`noopBashFinding || identicalToolRunFinding`，共用 2/会话预算与 episode
-+闩锁）；`loopRecoveryText` 新增分支（F7 契约：`- stall: identical-tool-run`
-+强制句 + 换参/换工具带诊断 · 轮询换 cursor/timeout · 推进 · 全过才完成）。
-+两条观察路径（message.part.updated / observeToolStart）记录 `t.args`
-+（IN_CAP 截断置 truncated=F10 形态）；status-only 重观测无 input 不造身份
-+（R1#4 形态）。配置排压阀 `loopGuardIdenticalRunMin`（≥2）。
-+
-+**D-5 边界（红线已同步）：** D-5 拒绝的是把相同观测折叠进 noop-bash 计数；
-+本检测器只数 distinct part id（pid 去重、永不折叠），与 D-5 正交。契约文本
-+（TESTING_PROTOCOLS §A4.1「Repetition ≠ progress」+ §A4.10 stall signals +
-+SKILL.md 状态迁移段）同波更新。
-+
-+**Threshold rationale:** 4 = NOOP_RUN_MIN 对齐；事故类 O(100) 连发，合法
-+同参轮询突发 ≤3，业界 nudge bar 是 2-3（grain 第 3 次即 block、deepseek
-+首阈值即提醒），且干预是预算 2 的软提示。FP 代价=一次 nudge。
-+
-+**Known gap (残留):** 变参高频层（同一工具大量不同参数——deer-flow loop
-+detection 的 Layer 2 / per-tool-type frequency）与 turn 级工具调用次数
-+天花板未做；`.vibeweaver` 宿主侧硬 block（grain storm.rs 形态）明确否决
-+（误报偏置）。评估报告中的「同一调用连发」类已闭合，变参类待实报再评估。
-+
-+**Lesson:** 盲区审计要按「通道 × 粒度」矩阵做：noop-bash 波补了 tool 通道
-+的 content 粒度，但 tool 通道的 identity 粒度（同 tool 同参）仍空——
-+"detector exists for a channel" ≠ "channel is covered"。外部 SOTA（deepseek
-+repeat-tool-reminder / grain storm.rs / OpenClaw / deer-flow）证明 identity
-+重复是业界独立检测器，不是 noop-bash 的子类。
+     all_fails = list(FAILS) + [{"code": w.get("code", CUR_GROUP), "severity": "warn", "detail": w.get("detail", str(w))} for w in WARN_LINES]
 diff --git a/scripts/audit_selftest.mjs b/scripts/audit_selftest.mjs
-index 666d932..0da4061 100644
+index 574abf9..0458f6c 100644
 --- a/scripts/audit_selftest.mjs
 +++ b/scripts/audit_selftest.mjs
-@@ -7,21 +7,21 @@
- // Exit 0 only when every fixture expectation holds; calibration is
- // informational (printed, not failed) — it exists to tune regexes.
- 
- import { execFileSync } from "node:child_process"
- import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
- import { pathToFileURL } from "node:url"
- import path from "node:path"
+@@ -48,6 +48,7 @@ function newFixture(name) {
+   // the loop-guard runs only with tests/acceptance.md present or the skill
+   // activated. Tests probing the inactive state build their own fixture.
+   write(root, "tests/acceptance.md", "> cap=5  stall=3×\n1. fixture\n")
++  write(root, ".gitignore", ".DS_Store\n__pycache__/\n.venv/\nnode_modules/\n.pnpm-store/\n.env\n")
+   return root
+ }
  
- const AUDIT_MODULE = path.resolve(import.meta.dirname, "..", "vibeweaver-audit.js")
- const CORE_MODULE = path.resolve(import.meta.dirname, "vibeweaver-audit-core.js")
--const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopGuardDecision, stopGuardPrompt } = await import(pathToFileURL(CORE_MODULE))
-+const { auditProject, buildReport, mergeReleaseLines, hashSession, isForbiddenCommand, isNoopBashCommand, noopBashFinding, stopEuphemism, stopGuardDecision, stopGuardPrompt, identicalToolRunFinding, toolIdentity, canonicalJson } = await import(pathToFileURL(CORE_MODULE))
- // Dual-compat module surface: current plugin default-exports { id, server, setup };
- // fall back to the legacy named export when testing an older copy.
- const auditModule = await import(pathToFileURL(AUDIT_MODULE))
- const VibeweaverAudit = auditModule.VibeweaverAudit || (auditModule.default && auditModule.default.server)
+@@ -2129,6 +2130,16 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+   dExpect("T27c8 clean trigger on v1 → prompt", base, "prompt")
+   dExpect("T27c9 clean trigger on v2 (no telemetry) → debt, never prompt", { ...base, telemetry: false }, "debt")
+   dExpect("T27c10 truncation trigger → prompt", { ...base, trigger: { kind: "truncation", match: "length" } }, "prompt")
++  // Positive completion predicate: no euphemism is needed when the on-disk
++  // task is incomplete. This is the silent-stop gap (§V12).
++  dExpect("T27c11 on-disk incomplete, no euphemism → prompt",
++    { ...base, trigger: null, positiveIncomplete: true }, "prompt")
++  dExpect("T27c12 on-disk incomplete on v2 → debt, never prompt",
++    { ...base, trigger: null, positiveIncomplete: true, telemetry: false }, "debt")
++  dExpect("T27c13 on-disk incomplete + paused_state → ignore",
++    { ...base, trigger: null, positiveIncomplete: true, pausedState: true }, "ignore")
++  dExpect("T27c14 on-disk incomplete + gate marker → ignore",
++    { ...base, trigger: null, positiveIncomplete: true, gateMarker: true }, "ignore")
  
- const TMP = "/tmp/vibeweaver-audit-test"
- const results = []
- let failures = 0
- let skips = 0
+   // ---- corrective prompt contract ----
+   const pt = hasStopGuard ? stopGuardPrompt({ kind: "euphemism", fill: 0.15, fillKnown: true }) : ""
+@@ -2139,6 +2150,9 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+   rec("T27d4 prompt points at working_note for resume", hasStopGuard ? /working_note/.test(pt) : false, "")
+   const pt3 = hasStopGuard ? stopGuardPrompt({ kind: "truncation", fillKnown: false }) : ""
+   rec("T27d5 truncation prompt names output-limit truncation ≠ complete", hasStopGuard ? /truncat|length|output.limit/i.test(pt3) : false, pt3.slice(0, 120))
++  const pt4 = hasStopGuard ? stopGuardPrompt({ kind: "incomplete", fillKnown: false }) : ""
++  rec("T27d6 incomplete prompt names on-disk final-run gap",
++    hasStopGuard ? /final-run/.test(pt4) && /acceptance\.md/.test(pt4) : false, pt4.slice(0, 140))
  
-@@ -2316,17 +2316,215 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
-     const f1 = await mk("t27-highfill", ACTIVE_LOG)
-     write(f1.root, "audit-config.json", JSON.stringify({ contextLimitTokens: 10000 }))
-     process.env.VIBEWEAVER_AUDIT_CONFIG = path.join(f1.root, "audit-config.json")
-     await drive(f1.plugin, "ses_f1", null, "上下文快耗尽了，先到这里。", { input: 9000, output: 100, cache: { read: 500 } })
-     delete process.env.VIBEWEAVER_AUDIT_CONFIG
-     const ftext = f1.calls.prompts[0] || ""
-     rec("T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8)", f1.calls.prompts.length === 1 && /95%/.test(ftext) && !/has no basis/.test(ftext), ftext.slice(0, 160))
+   // ---- v1 adapter integration: idle-triggered prompt, budget, arming, debt ----
+   {
+@@ -2209,6 +2223,31 @@ const hasStopGuard = typeof stopEuphemism === "function" && typeof stopGuardDeci
+     rec("T27e8 debt replayed into gate_audit.md stop-debt section", /## Stop-debt/.test(report) && /stop-debt:/.test(report), report.split("\n").filter((l) => /stop-debt/i.test(l)).join(" | ").slice(0, 140))
    }
- }
  
-+// =====================================================================
-+// T32 — loop-guard identical-tool-run (same tool + identical args ×N,
-+// 2026-10-14). The reported failure mode: a ~450-deep run of identical
-+// MCP calls (`weave-connector_ssh_shell_open [profile=newsrv, name=p01c]`)
-+// with zero intervening text — invisible to the text byte detectors and to
-+// noop-bash (non-bash tool, `t.tool !== "bash"` breaks its run). Contract:
-+// >=IDENTICAL_RUN_MIN trailing observations with DISTINCT part ids sharing
-+// ONE (tool, canonical-args) fingerprint -> one corrective intervention.
-+// D-5 boundary: distinct calls only (pid re-observations deduped), the
-+// detector NEVER collapses observations into fewer calls.
-+// =====================================================================
-+{
-+  const hasItr = typeof identicalToolRunFinding === "function"
-+  const hasCj = typeof canonicalJson === "function"
-+  const cj = hasCj ? canonicalJson : (v) => JSON.stringify(v)
-+  const mkMcp = (pid, input) => ({ tool: "weave-connector_ssh_shell_open", args: cj(input), pid, t: 1 })
-+  const OPEN_INPUT = { profile: "newsrv", name: "p01c", record: true }
-+
-+  // ---- T32a — threshold: 4 distinct-pid identical MCP calls -> finding ----
-+  const four = ["p1", "p2", "p3", "p4"].map((p) => mkMcp(p, OPEN_INPUT))
-+  const f4 = hasItr ? identicalToolRunFinding(four) : undefined
-+  rec("T32a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding", !!f4 && f4.kind === "identical-tool-run", hasItr ? (f4 ? `kind=${f4.kind} pattern=${f4.pattern.slice(0, 90)}` : "null") : "detector missing (RED)")
-+  rec("T32a pattern names tool + count + args preview", !!f4 && /weave-connector_ssh_shell_open/.test(f4.pattern) && /\b4\b/.test(f4.pattern) && /p01c/.test(f4.pattern), hasItr && f4 ? f4.pattern.slice(0, 120) : "detector missing (RED)")
-+  const f3 = hasItr ? identicalToolRunFinding(four.slice(0, 3)) : undefined
-+  rec("T32a 3 identical calls -> no finding (threshold 4)", f3 === null, hasItr ? (f3 ? `kind=${f3.kind}` : "null") : "detector missing (RED)")
-+
-+  // ---- T32b — a different tool or different args breaks the run ----
-+  const toolBreak = [mkMcp("a1", OPEN_INPUT), mkMcp("a2", OPEN_INPUT), { tool: "bash", command: "ls", pid: "b1", t: 3 }, mkMcp("a3", OPEN_INPUT), mkMcp("a4", OPEN_INPUT)]
-+  rec("T32b different tool interleaved -> no finding", hasItr ? identicalToolRunFinding(toolBreak) === null : false, hasItr ? "null expected" : "detector missing (RED)")
-+  const argsBreak = [mkMcp("a1", OPEN_INPUT), mkMcp("a2", OPEN_INPUT), mkMcp("a3", { profile: "other", name: "p01c", record: true }), mkMcp("a4", OPEN_INPUT), mkMcp("a5", OPEN_INPUT)]
-+  rec("T32b different args breaks the run -> no finding", hasItr ? identicalToolRunFinding(argsBreak) === null : false, hasItr ? "null expected" : "detector missing (RED)")
-+
-+  // ---- T32c — pid-dedup: re-observations of one call never inflate the run ----
-+  const reobs = ["p1", "p1", "p1", "p1"].map((p) => mkMcp(p, OPEN_INPUT))
-+  rec("T32c same pid re-observed 4x -> no finding (dedup)", hasItr ? identicalToolRunFinding(reobs) === null : false, hasItr ? "null expected" : "detector missing (RED)")
-+  const twoDistinct = ["p1", "p1", "p2", "p2"].map((p) => mkMcp(p, OPEN_INPUT))
-+  rec("T32c 2 distinct calls + re-observations -> no finding", hasItr ? identicalToolRunFinding(twoDistinct) === null : false, hasItr ? "null expected" : "detector missing (RED)")
-+
-+  // ---- T32d — unknown-args (status-only re-obs) neither start nor mask a run ----
-+  const masked = [mkMcp("p1", OPEN_INPUT), mkMcp("p2", OPEN_INPUT), { tool: "weave-connector_ssh_shell_open", pid: "px", t: 3 }, mkMcp("p3", OPEN_INPUT), mkMcp("p4", OPEN_INPUT)]
-+  rec("T32d unknown-args entry cannot mask the run (skipped, 4 counted)", hasItr ? !!identicalToolRunFinding(masked) : false, hasItr ? "finding expected" : "detector missing (RED)")
-+  const onlyUnknown = [1, 2, 3, 4].map((i) => ({ tool: "weave-connector_ssh_shell_open", pid: `u${i}`, t: i }))
-+  rec("T32d unknown-args entries can never start a run", hasItr ? identicalToolRunFinding(onlyUnknown) === null : false, hasItr ? "null expected" : "detector missing (RED)")
-+
-+  // ---- T32e — truncated args break the run (F10 shape: truncation can forge identity) ----
-+  const forged = ["p1", "p2", "p3", "p4"].map((p) => mkMcp(p, { profile: "newsrv".repeat(50) }))
-+  forged.forEach((t) => (t.truncated = true))
-+  rec("T32e truncated observations break the run", hasItr ? identicalToolRunFinding(forged) === null : false, hasItr ? "null expected" : "detector missing (RED)")
-+
-+  // ---- T32f — identity is canonical: argument key order never matters ----
-+  const idA = hasItr && typeof toolIdentity === "function" ? toolIdentity(mkMcp("p1", { a: 1, b: 2 })) : "missing"
-+  const idB = hasItr && typeof toolIdentity === "function" ? toolIdentity(mkMcp("p2", { b: 2, a: 1 })) : "missing"
-+  rec("T32f toolIdentity canonicalizes key order (deep key-sort)", idA === idB && idA !== "missing" && idA !== null, `idA=${String(idA).slice(0, 60)} idB=${String(idB).slice(0, 60)}`)
-+  const mixedOrder = [
-+    { tool: "weave-connector_ssh_shell_open", args: '{"record":true,"name":"p01c","profile":"newsrv"}', pid: "p1", t: 1 },
-+    { tool: "weave-connector_ssh_shell_open", args: '{"name":"p01c","profile":"newsrv","record":true}', pid: "p2", t: 2 },
-+    { tool: "weave-connector_ssh_shell_open", args: '{"profile":"newsrv","record":true,"name":"p01c"}', pid: "p3", t: 3 },
-+    { tool: "weave-connector_ssh_shell_open", args: '{"record":true,"profile":"newsrv","name":"p01c"}', pid: "p4", t: 4 },
-+  ]
-+  rec("T32f mixed key-order args are ONE identity -> finding", hasItr ? !!identicalToolRunFinding(mixedOrder) : false, hasItr ? "finding expected" : "detector missing (RED)")
-+
-+  // ---- T32g — legacy observation shapes: command/filePath/name fallbacks ----
-+  const legacyName = [1, 2, 3, 4].map((i) => ({ tool: "skill", name: "vibeweaver", pid: `s${i}`, t: i }))
-+  rec("T32g legacy {tool,name} fallback x4 -> finding", hasItr ? !!identicalToolRunFinding(legacyName) : false, hasItr ? "finding expected" : "detector missing (RED)")
-+  const legacyBash = [1, 2, 3, 4].map((i) => ({ tool: "bash", command: "ls", pid: `l${i}`, t: i }))
-+  const fb = hasItr ? identicalToolRunFinding(legacyBash) : undefined
-+  rec("T32g bash {command} fallback x4 real command -> finding (noop-bash stays silent)", !!fb && fb.kind === "identical-tool-run" && (typeof isNoopBashCommand !== "function" || !isNoopBashCommand("ls")), hasItr ? (fb ? `kind=${fb.kind}` : "null") : "detector missing (RED)")
-+
-+  // ---- T32h — minRun parameter respected ----
-+  const two = ["p1", "p2"].map((p) => mkMcp(p, OPEN_INPUT))
-+  rec("T32h minRun=2 fires on 2 identical calls", hasItr ? !!identicalToolRunFinding(two, 2) : false, hasItr ? "finding expected" : "detector missing (RED)")
-+  rec("T32h default threshold constant >= 4 (polling FP bar)", hasItr ? identicalToolRunFinding(two) === null : false, hasItr ? "null expected" : "detector missing (RED)")
-+
-+  // ---- T32i — adapter: 4 identical MCP tool parts -> one budgeted intervention ----
++  // ---- positive on-disk incomplete: silent stop (no euphemism) must prompt ----
 +  {
-+    const root32 = newFixture("t32-itr")
-+    write(root32, "tests/verification_log.md", "placeholder — no iter entries\n")
-+    const calls = { abort: 0, prompts: [], logs: [] }
-+    const plugin32 = await VibeweaverAudit({
-+      client: {
-+        app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
-+        session: {
-+          abort: async () => {
-+            calls.abort++
-+          },
-+          prompt: async (args) => {
-+            const parts = args && args.body && args.body.parts
-+            calls.prompts.push((parts && parts[0] && parts[0].text) || "")
-+          },
-+        },
-+      },
-+      directory: root32,
-+    })
-+    const sid = "ses_t32"
-+    const emitOpen = (id) =>
-+      plugin32.event({
-+        event: {
-+          type: "message.part.updated",
-+          properties: { sessionID: sid, part: { id, type: "tool", tool: "weave-connector_ssh_shell_open", state: { status: "completed", input: OPEN_INPUT } } },
-+        },
-+      })
-+    for (let i = 1; i <= 4; i++) await emitOpen(`p${i}`)
-+    rec("T32i 4 identical MCP calls through adapter -> exactly one intervention", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort} prompts=${calls.prompts.length}`)
-+    const ptext = calls.prompts[0] || ""
-+    rec("T32i corrective text names the loop kind + demands varied args/diagnosis or progress", /identical-tool-run/.test(ptext) && /(- stall: identical-tool-run)/.test(ptext) && /verification_log/i.test(ptext), ptext.slice(0, 160))
-+    rec("T32i corrective text carries the legal exits (vary · next step · completion-if-all-pass)", /(chang|var(y|ied)|different) (arguments|args|tool)/i.test(ptext) && /(next (real )?step|proceed)/i.test(ptext) && /completion output/i.test(ptext), ptext.slice(0, 200))
-+    for (let i = 5; i <= 8; i++) await emitOpen(`p${i}`)
-+    rec("T32i continued identical calls -> no thrash (still 1 intervention)", calls.abort === 1, `abort=${calls.abort}`)
-+    // status-only re-observations must not fabricate identity or mask the run
-+    await plugin32.event({
-+      event: { type: "message.part.updated", properties: { sessionID: sid, part: { id: "p9", type: "tool", tool: "weave-connector_ssh_shell_open", state: { status: "running" } } } },
-+    })
-+    await plugin32.event({
-+      event: { type: "message.part.updated", properties: { sessionID: sid, part: { id: "p10", type: "tool", tool: "bash", state: { status: "completed", input: { command: "ls" } } } } },
-+    })
-+    rec("T32i status-only re-obs + real call leave budget/latch state sane", calls.abort === 1 && calls.prompts.length === 1, `abort=${calls.abort}`)
-+  }
-+
-+  // ---- T32j — tool-channel budget shared with noop-bash: 3rd episode log-only ----
-+  {
-+    const root32b = newFixture("t32-budget")
-+    write(root32b, "tests/verification_log.md", "placeholder — no iter entries\n")
-+    const calls = { abort: 0, prompts: [], logs: [] }
-+    const plugin32b = await VibeweaverAudit({
-+      client: {
-+        app: { log: async (e) => calls.logs.push((e && e.body && e.body.message) || "") },
-+        session: {
-+          abort: async () => {
-+            calls.abort++
-+          },
-+          prompt: async (args) => {
-+            const parts = args && args.body && args.body.parts
-+            calls.prompts.push((parts && parts[0] && parts[0].text) || "")
-+          },
-+        },
-+      },
-+      directory: root32b,
-+    })
-+    const sid = "ses_t32b"
-+    const emitOpen = (id) =>
-+      plugin32b.event({
-+        event: {
-+          type: "message.part.updated",
-+          properties: { sessionID: sid, part: { id, type: "tool", tool: "weave-connector_ssh_shell_open", state: { status: "completed", input: OPEN_INPUT } } },
-+        },
-+      })
-+    const emitBreak = (id) =>
-+      plugin32b.event({
-+        event: {
-+          type: "message.part.updated",
-+          properties: { sessionID: sid, part: { id, type: "tool", tool: "bash", state: { status: "completed", input: { command: "ls" } } } },
-+        },
-+      })
-+    for (let i = 1; i <= 4; i++) await emitOpen(`a${i}`)
-+    emitBreak("b1")
-+    for (let i = 1; i <= 4; i++) await emitOpen(`c${i}`)
-+    rec("T32j episode 2 -> 2nd intervention (budget 2)", calls.abort === 2, `abort=${calls.abort}`)
-+    emitBreak("b2")
-+    for (let i = 1; i <= 4; i++) await emitOpen(`d${i}`)
-+    const budgetLog = calls.logs.some((m) => /budget exhausted/i.test(m))
-+    rec("T32j episode 3 beyond budget -> log-only, no abort", calls.abort === 2 && budgetLog, `abort=${calls.abort} budgetLog=${budgetLog}`)
-+  }
-+
-+  // ---- T32k — VIBEWEAVER_LOOPGUARD=off keeps the new detector silent too ----
-+  {
-+    const root32c = newFixture("t32-off")
-+    write(root32c, "tests/verification_log.md", "placeholder — no iter entries\n")
-+    const prev = process.env.VIBEWEAVER_LOOPGUARD
-+    process.env.VIBEWEAVER_LOOPGUARD = "off"
-+    const calls = { abort: 0, prompts: 0 }
-+    const plugin32c = await VibeweaverAudit({
++    const root27p = newFixture("t27-positive")
++    write(root27p, "tests/verification_log.md", "## Task: fixture\n- iter 1 FAIL: x | diagnosis: d | changed: a.ts\n- working-note: created (fixture — active task)\n")
++    write(root27p, "tests/acceptance.md", "> cap=5  stall=3×\n1. done\n")
++    const calls = { prompts: [] }
++    const plugin27p = await VibeweaverAudit({
 +      client: {
 +        app: { log: async () => {} },
-+        session: {
-+          abort: async () => {
-+            calls.abort++
-+          },
-+          prompt: async () => {
-+            calls.prompts++
-+          },
-+        },
++        session: { abort: async () => {}, prompt: async (a) => calls.prompts.push((a && a.body && a.body.parts && a.body.parts[0] && a.body.parts[0].text) || "") },
 +      },
-+      directory: root32c,
++      directory: root27p,
 +    })
-+    for (let i = 1; i <= 6; i++) {
-+      await plugin32c.event({
-+        event: {
-+          type: "message.part.updated",
-+          properties: { sessionID: "ses_t32c", part: { id: `x${i}`, type: "tool", tool: "weave-connector_ssh_shell_open", state: { status: "completed", input: OPEN_INPUT } } },
-+        },
-+      })
-+    }
-+    if (prev === undefined) delete process.env.VIBEWEAVER_LOOPGUARD
-+    else process.env.VIBEWEAVER_LOOPGUARD = prev
-+    rec("T32k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent", calls.abort === 0 && calls.prompts === 0, `abort=${calls.abort}`)
++    const sid = "ses_t27p"
++    const ev = (type, properties) => plugin27p.event({ event: { type, properties } })
++    await ev("message.part.updated", { sessionID: sid, part: { id: "sk", type: "tool", tool: "skill", state: { status: "completed", input: { name: "vibeweaver" } } } })
++    await ev("message.part.updated", { sessionID: sid, part: { id: "t1", type: "tool", tool: "write", state: { status: "completed", input: { filePath: path.join(root27p, "src", "a.ts") } } } })
++    await ev("message.updated", { sessionID: sid, info: { id: "m1", role: "assistant", modelID: "m", finish: "stop", tokens: { input: 100, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } } })
++    await ev("message.part.updated", { sessionID: sid, part: { id: "p1", messageID: "m1", type: "text", text: "Done." } })
++    await ev("session.idle", { sessionID: sid })
++    rec("T27e9 silent stop + on-disk incomplete → positive corrective prompt",
++      calls.prompts.length === 1 && /final-run/.test(calls.prompts[0] || ""),
++      `prompts=${calls.prompts.length} ${(calls.prompts[0] || "").slice(0, 140)}`)
 +  }
++
+   // ---- user stop directive → whitelisted, no prompt ----
+   {
+     const root27b = newFixture("t27-userstop")
+diff --git a/scripts/mutation_sweep.mjs b/scripts/mutation_sweep.mjs
+index a4e0b3f..d6f54f6 100644
+--- a/scripts/mutation_sweep.mjs
++++ b/scripts/mutation_sweep.mjs
+@@ -80,6 +80,7 @@ function scaffold(root) {
+   ].join("\n")
+   writeFileSync(path.join(root, "tests/verification_log.md"), log)
+   writeFileSync(path.join(root, "tests/acceptance.md"), "> cap=5  stall=3×\n1. a\n2. b\n")
++  writeFileSync(path.join(root, ".gitignore"), ".DS_Store\n__pycache__/\n.venv/\nnode_modules/\n.pnpm-store/\n.env\n")
+   writeFileSync(path.join(root, "tests/shot.png"), Buffer.from("89504e470d0a1a0a0000000d4948445200000280000001900806000000" + "00".repeat(32), "hex"))
+   writeFileSync(path.join(root, "tests/flow.mp4"), Buffer.from("00000018667479706d703432" + "00".repeat(24), "hex"))
+   writeFileSync(path.join(root, "tests/flow_audio.wav"), "x")
+@@ -158,6 +159,7 @@ run("C18-doc-class-code-write", () => ({
+   const root = path.join(TMP, "lite-doc-clean")
+   rmSync(root, { recursive: true, force: true })
+   mkdirSync(path.join(root, "tests"), { recursive: true })
++  writeFileSync(path.join(root, ".gitignore"), ".DS_Store\n__pycache__/\n.venv/\nnode_modules/\n.pnpm-store/\n.env\n")
+   writeFileSync(path.join(root, "tests/verification_log.md"), [
+     "## Task: changelog entry | 2026-09-28",
+     "- class: DOC — CHANGELOG.md prose only",
+@@ -216,6 +218,7 @@ run("C18-doc-class-code-write", () => ({
+   const root = path.join(TMP, "config-mem-na")
+   rmSync(root, { recursive: true, force: true })
+   for (const d of ["tests", "script/linux"]) mkdirSync(path.join(root, d), { recursive: true })
++  writeFileSync(path.join(root, ".gitignore"), ".DS_Store\n__pycache__/\n.venv/\nnode_modules/\n.pnpm-store/\n.env\n")
+   const mkLog = (memLine) => [
+     "## Task: config tweak | 2026-09-28",
+     "- class: CONFIG — config.toml only",
+@@ -266,6 +269,7 @@ run("C18-doc-class-code-write", () => ({
+   const root = path.join(TMP, "exec-check-row")
+   rmSync(root, { recursive: true, force: true })
+   for (const d of ["tests", "output", "memory"]) mkdirSync(path.join(root, d), { recursive: true })
++  writeFileSync(path.join(root, ".gitignore"), ".DS_Store\n__pycache__/\n.venv/\nnode_modules/\n.pnpm-store/\n.env\n")
+   const assertSrc = path.resolve(import.meta.dirname, "assert_artifacts.py")
+   if (existsSync(assertSrc)) writeFileSync(path.join(root, "tests/assert_artifacts.py"), readFileSync(assertSrc, "utf8"))
+   writeFileSync(path.join(root, "tests/acceptance.md"), "> cap=5  stall=3×\n1. Delivered\n")
+diff --git a/scripts/scan_secrets.py b/scripts/scan_secrets.py
+index aaf9ad9..dc6c8f4 100644
+--- a/scripts/scan_secrets.py
++++ b/scripts/scan_secrets.py
+@@ -15,6 +15,7 @@ Best-effort only — a clean run is NOT proof that no secret exists (asymmetry
+ rule: establish absence with a named check, and this is one named check).
+ """
+ import argparse
++import os
+ import re
+ import subprocess
+ import sys
+@@ -48,7 +49,16 @@ TEXT_SUFFIXES = {".py", ".js", ".mjs", ".ts", ".json", ".toml", ".yaml", ".yml",
+ ENV_NAME = re.compile(r"^\.env($|\.)")
+ 
+ 
+-SKIP_DIRS = {".git", ".vibeweaver", "node_modules", ".venv", "venv", "__pycache__"}
++SKIP_DIRS = {
++    ".git", ".vibeweaver", "node_modules", ".pnpm-store", ".venv", "venv",
++    "__pycache__", "site-packages", "dist", "build", "target", "coverage",
++    ".next", ".nuxt", ".cache", ".yarn", ".parcel-cache", "Library",
++    "ms-playwright", "playwright-report", "test-results",
 +}
++MAX_FILES = 5000
++MAX_BYTES = 64 * 1024 * 1024
++MAX_FILE_BYTES = 1 * 1024 * 1024
++MAX_DIFF_BYTES = 16 * 1024 * 1024
+ 
+ 
+ def is_scannable(p: Path) -> bool:
+@@ -78,6 +88,10 @@ def scan_diff(range_spec: str):
+     except Exception as e:  # noqa: BLE001
+         print(f"git diff failed: {e}", file=sys.stderr)
+         return []
++    if len(out.stdout) > MAX_DIFF_BYTES:
++        print(f"scan_secrets.py: diff exceeds {MAX_DIFF_BYTES // (1024 * 1024)} MiB — "
++              f"split the wave before scanning (exit 1)", file=sys.stderr)
++        return None
+     findings = []
+     path = "(diff)"
+     for line in out.stdout.splitlines():
+@@ -91,6 +105,43 @@ def scan_diff(range_spec: str):
+     return findings
+ 
+ 
++def _git_paths(root: Path, args):
++    """NUL-delimited git path list; None = not a git repo / git unavailable."""
++    try:
++        r = subprocess.run(["git", "-C", str(root), *args],
++                           capture_output=True, timeout=30)
++    except Exception:  # noqa: BLE001
++        return None
++    if r.returncode != 0:
++        return None
++    return [p.decode("utf-8", "replace") for p in r.stdout.split(b"\0") if p]
 +
- // ---------- summary ----------
- console.log("\n=== SUMMARY ===")
- console.log(`fixture checks: ${results.length}, failures: ${failures}${skips ? `, skipped: ${skips}` : ""}`)
- if (failures > 0) {
-   for (const r of results.filter((r) => !r.ok)) console.log("FAILED:", r.name, "—", r.detail)
- }
- process.exit(failures ? 1 : 0)
++
++def iter_all(root: Path):
++    """Git-aware enumeration: tracked + untracked non-ignored, never a raw
++    filesystem walk over dependency caches. Non-git trees fall back to a
++    pruned os.walk (the test-fixture path)."""
++    root = Path(root)
++    if root.is_file():
++        if is_scannable(root):
++            yield root
++        return
++    tracked = _git_paths(root, ["ls-files", "-z"])
++    untracked = _git_paths(root, ["ls-files", "--others", "--exclude-standard", "-z"])
++    if tracked is not None and untracked is not None:
++        for rel in tracked + untracked:
++            p = root / rel
++            if is_scannable(p):
++                yield p
++        return
++    for dirpath, dirnames, filenames in os.walk(root):
++        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
++        for name in filenames:
++            p = Path(dirpath) / name
++            if is_scannable(p):
++                yield p
++
++
+ def main():
+     ap = argparse.ArgumentParser()
+     ap.add_argument("--diff", default="", help="git diff range, e.g. main..HEAD or BASE..HEAD")
+@@ -101,15 +152,37 @@ def main():
+     findings = []
+     if args.diff or (not args.files and not args.all):
+         rng = args.diff or "HEAD"
+-        findings += scan_diff(rng if args.diff else "HEAD")
++        diff_findings = scan_diff(rng if args.diff else "HEAD")
++        if diff_findings is None:
++            return 1
++        findings += diff_findings
+     for f in args.files:
+         p = Path(f)
+         if p.is_file():
++            if p.stat().st_size > MAX_FILE_BYTES:
++                print(f"scan_secrets.py: {p} exceeds {MAX_FILE_BYTES // (1024 * 1024)} MiB — "
++                      f"not scanned (exit 1)", file=sys.stderr)
++                return 1
+             findings += scan_text(str(p), p.read_text(errors="replace"))
+     if args.all:
+-        for p in Path(args.all).rglob("*"):
+-            if is_scannable(p):
+-                findings += scan_text(str(p), p.read_text(errors="replace"))
++        files = 0
++        total = 0
++        for p in iter_all(Path(args.all)):
++            files += 1
++            if files > MAX_FILES or total > MAX_BYTES:
++                print(f"scan_secrets.py: scan budget exceeded ({files} files / "
++                      f"{total // (1024 * 1024)} MiB; cap {MAX_FILES} / "
++                      f"{MAX_BYTES // (1024 * 1024)} MiB) — narrow the path "
++                      f"(exit 1)", file=sys.stderr)
++                return 1
++            try:
++                if p.stat().st_size > MAX_FILE_BYTES:
++                    continue
++                text = p.read_text(errors="replace")
++            except OSError:
++                continue
++            total += len(text.encode("utf-8", "replace"))
++            findings += scan_text(str(p), text)
+ 
+     if findings:
+         for path, line, name in findings:
 diff --git a/scripts/vibeweaver-audit-core.js b/scripts/vibeweaver-audit-core.js
-index ccf9fcb..eab0314 100644
+index 6d62618..73d9986 100644
 --- a/scripts/vibeweaver-audit-core.js
 +++ b/scripts/vibeweaver-audit-core.js
-@@ -272,20 +272,120 @@ export function noopBashFinding(tools, minRun = NOOP_RUN_MIN) {
-     if (!cmd.trim()) continue // unknown command (status-only re-obs) — skip
-     if (t.pid != null) seenPid.add(t.pid)
-     if (t.truncated || !isNoopBashCommand(cmd)) break
-     run++
-     if (!sample) sample = cmd.trim().slice(0, 40)
-     if (run >= minRun) return { kind: "noop-bash", pattern: `${run} consecutive no-op bash calls (e.g. ${sample})` }
-   }
-   return null
+@@ -684,15 +684,19 @@ export function currentLogBlock(logText) {
+ // → { action: "prompt"|"debt"|"ignore", why, kind? }
+ export function stopGuardDecision(o) {
+   const t = o && o.trigger
+-  if (!t) return { action: "ignore", why: "no-trigger" }
++  // Positive completion predicate (§V12): no euphemism is required when the
++  // ON-DISK task is demonstrably incomplete (no final-run, no gate line).
++  // This closes the silent-stop gap that the euphemism detector cannot see.
++  const positive = !!(o && o.positiveIncomplete)
++  if (!t && !positive) return { action: "ignore", why: "no-trigger" }
+   if (!o.taskActive) return { action: "ignore", why: "no-active-task" }
+   if (o.pausedState) return { action: "ignore", why: "whitelisted:paused-state" }
+   if (o.classE) return { action: "ignore", why: "whitelisted:class-e" }
+   if (o.gateMarker) return { action: "ignore", why: "whitelisted:gate-marker" }
+   if (o.userStop) return { action: "ignore", why: "whitelisted:user-stop" }
+   if (o.tailQuestion) return { action: "ignore", why: "whitelisted:tail-question" }
+-  if (!o.telemetry) return { action: "debt", why: "v2-no-telemetry", kind: t.kind }
+-  return { action: "prompt", kind: t.kind }
++  if (!o.telemetry) return { action: "debt", why: "v2-no-telemetry", kind: t ? t.kind : "incomplete" }
++  return { action: "prompt", kind: t ? t.kind : "incomplete" }
  }
  
-+// ---------------- loop-guard identical-tool-run detection ----------------
-+// Incident class (2026-10-14): a ~450-deep run of byte-identical MCP tool
-+// calls (`weave-connector_ssh_shell_open [profile=newsrv, name=p01c]`)
-+// with zero intervening text — invisible to the text byte detectors and to
-+// noop-bash (non-bash tool). SOTA anchors: deepseek-harness
-+// repeat-tool-reminder chain key `(tool, canonical args)` (deep key-sort +
-+// JSON.stringify), grain storm.rs same-args storm suppression. Contract:
-+// >= IDENTICAL_RUN_MIN trailing observations with DISTINCT part ids sharing
-+// ONE (tool, canonical-args) fingerprint -> { kind: "identical-tool-run",
-+// pattern }. D-5 boundary: distinct CALLS only — pid re-observations are
-+// deduped and never collapsed; runs of byte-identical echo calls are still
-+// the noop-bash detector's job. Conservative by construction: unknown args
-+// (status-only re-observation) are skipped without starting or masking a
-+// run (R1#4 shape); a truncated observation breaks the run (F10 shape —
-+// truncation can forge identity). Threshold 4 aligns with NOOP_RUN_MIN:
-+// the incident class is O(100) repeats, legit identical polling bursts are
-+// <=3, and the intervention is a budgeted soft prompt (industry bar for
-+// same-args nudges is 2-3: grain blocks the 3rd, deepseek nudges at the
-+// first configured threshold).
-+const IDENTICAL_RUN_MIN = 4
-+
-+// Deep key-sort JSON — the canonical identity of a tool call's arguments
-+// (argument property order never changes identity). Exported so the plugin
-+// recorder and this detector share ONE spelling.
-+export function canonicalJson(value) {
-+  const norm = (v) => {
-+    if (Array.isArray(v)) return v.map(norm)
-+    if (v && typeof v === "object") {
-+      const out = {}
-+      for (const k of Object.keys(v).sort()) out[k] = norm(v[k])
-+      return out
-+    }
-+    return v
-+  }
-+  return JSON.stringify(norm(value))
-+}
+ // Corrective prompt (§V12 contract): names the contradiction, lists the four
+@@ -702,7 +706,9 @@ export function stopGuardPrompt({ kind, fill, fillKnown }) {
+   const what =
+     kind === "truncation"
+       ? 'Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed task (host bug class opencode#40146).'
+-      : "Your last message declared context exhaustion and stopped mid-task."
++      : kind === "incomplete"
++        ? "On-disk state says this task is NOT complete: tests/acceptance.md exists, but the current task block has no `- final-run: --final … pass=N/fail=0` and your last message has no `[Verification Gate]`."
++        : "Your last message declared context exhaustion and stopped mid-task."
+   const known = fillKnown && Number.isFinite(fill)
+   const fillLine = known
+     ? fill < 0.9
+diff --git a/tests/assert_artifacts.py b/tests/assert_artifacts.py
+index 98bec35..138aaf6 100644
+--- a/tests/assert_artifacts.py
++++ b/tests/assert_artifacts.py
+@@ -1,6 +1,6 @@
+ """G-DED artifact assertions — byte-level check of verification claims.
+ Canonical copy: vibeweaver skill `scripts/assert_artifacts.py`.
+-Mirrors COMPLETION_GATE.md §A4.4.1 minimum-check table (groups 1-19).
++Mirrors COMPLETION_GATE.md §A4.4.1 minimum-check table (groups 1-21).
+ Group 12 enforces the A4.1 diagnosis clause; group 13 is a
+ claim-without-scope lint (approach modeled on J-Space Cognition Suite's
+ `ship` check at idea level; implementation here is original —
+@@ -30,6 +30,23 @@ for _s in (sys.stdout, sys.stderr):
+ FAILS = []   # [{"code","severity","detail"}] — machine-readable per D4 (--json)
+ WARN_LINES = []
+ CUR_GROUP = "misc"
++UNTRACKED_LIMIT = 2000      # path-count ceiling: the incident's 45k pnpm files
++UNTRACKED_TOTAL = 0
++WAVE_TOO_LARGE = ""         # non-empty = refuse to materialize the wave diff
++WAVE_CACHE = {}
++GIT_SIZE_WARN_KIB = 200 * 1024
++GIT_SIZE_FAIL_KIB = 1024 * 1024
++BLOB_WARN = 10 * 1024 * 1024
++BLOB_FAIL = 40 * 1024 * 1024
++VENDOR_RE = re.compile(
++    r"(^|/)(?:node_modules|\.pnpm-store|\.venv|venv|site-packages|"
++    r"__pycache__|\.next|\.nuxt|coverage|ms-playwright|playwright-report|"
++    r"test-results)(?:/|$)")
++BUILD_RE = re.compile(r"(^|/)(?:dist|build|target)(?:/|$)")
++NODE_MANIFESTS = ("package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml",
++                  "yarn.lock", "package-lock.json")
++PY_MANIFESTS = ("requirements.txt", "pyproject.toml", "Pipfile",
++                "poetry.lock", "setup.py")
+ 
+ 
+ def group(code: str):
+@@ -143,31 +160,74 @@ def _unquote_git(p: str) -> str:
+     return out.decode("utf-8", "replace")
+ 
+ 
++def _wave_paths(root, base):
++    """Path list for the change wave — cheap preflight before `git log -p`."""
++    paths = set()
++    if base:
++        rc, out = _git(root, "log", "--name-only", "--format=", f"{base}..HEAD")
++    else:
++        rc, out = _git(root, "show", "--name-only", "--format=", "HEAD")
++    if rc == 0:
++        paths.update(l for l in out.splitlines() if l.strip())
++    for args in (["diff", "--name-only", "HEAD"],
++                 ["diff", "--cached", "--name-only"]):
++        rc, out = _git(root, *args)
++        if rc == 0:
++            paths.update(l for l in out.splitlines() if l.strip())
++    return paths
 +
-+// Re-canonicalize a recorded args string when it parses as JSON (legacy
-+// unsorted producers), else keep it verbatim (truncated/non-JSON identity).
-+function canonicalArgsString(s) {
-+  try {
-+    return canonicalJson(JSON.parse(s))
-+  } catch {
-+    return s
-+  }
-+}
 +
-+// Identity fingerprint of one tool observation: `tool + "\u0000" + args`
-+// where args is the canonical args string (t.args) or a legacy fallback
-+// field ({command} / {filePath} / {name}). Returns null when the arguments
-+// are UNKNOWN (status-only re-observation with no input) — such entries can
-+// neither start nor mask a run.
-+export function toolIdentity(t) {
-+  if (!t || typeof t !== "object") return null
-+  const tool = typeof t.tool === "string" ? t.tool : ""
-+  if (!tool) return null
-+  let args = null
-+  if (typeof t.args === "string" && t.args) args = canonicalArgsString(t.args)
-+  else if (typeof t.command === "string" && t.command.trim()) args = canonicalJson({ command: t.command })
-+  else if (typeof t.filePath === "string" && t.filePath) args = canonicalJson({ filePath: t.filePath })
-+  else if (typeof t.name === "string" && t.name) args = canonicalJson({ name: t.name })
-+  else return null
-+  return tool + "\u0000" + args
-+}
+ def wave_diff_text(root):
+     """Change-wave diff: PER-COMMIT patches of newest `backup: before changes`
+     commit..HEAD (a net range diff would hide intra-wave add-then-remove),
+-    else `git show HEAD`; plus uncommitted `git diff HEAD`. "" = no git repo."""
++    else `git show HEAD`; plus uncommitted `git diff HEAD`. "" = no git repo.
 +
-+// Trailing run of DISTINCT identical tool calls in a tool-observation list
-+// (`[{tool, args?|command?|filePath?|name?, pid?, truncated?}]`). Streaming
-+// re-observations of the SAME tool part (same pid) count once. Returns
-+// { kind: "identical-tool-run", pattern } | null.
-+export function identicalToolRunFinding(tools, minRun = IDENTICAL_RUN_MIN) {
-+  if (!Array.isArray(tools) || tools.length < 1) return null
-+  const seenPid = new Set()
-+  let run = 0
-+  let lastId = null
-+  let sample = ""
-+  for (let i = tools.length - 1; i >= 0; i--) {
-+    const t = tools[i]
-+    if (!t || typeof t !== "object") break
-+    if (t.pid != null && seenPid.has(t.pid)) continue // duplicate observation of one call
-+    if (t.truncated) break // truncation can forge identity (F10)
-+    const id = toolIdentity(t)
-+    if (id == null) continue // unknown args (status-only) — cannot mask or start a run
-+    if (t.pid != null) seenPid.add(t.pid)
-+    if (lastId == null) {
-+      lastId = id
-+      sample = id
-+      run = 1
-+      continue
-+    }
-+    if (id !== lastId) break // a different call ends the consecutive run
-+    run++
-+    if (run >= minRun) {
-+      const [tool, args] = sample.split("\u0000")
-+      const preview = args.length > 80 ? args.slice(0, 80) + "…" : args
-+      return { kind: "identical-tool-run", pattern: `${run} consecutive identical tool calls (e.g. ${tool} ${preview})` }
-+    }
-+  }
-+  return null
-+}
++    Bounded by PATH COUNT before materializing patches (2026-10-18 incident:
++    45k pnpm paths / 1.3GB wave -> OOM). A too-large wave is a hard failure,
++    not a silently empty diff."""
++    global WAVE_TOO_LARGE
++    key = str(root)
++    if key in WAVE_CACHE:
++        return WAVE_CACHE[key]
+     rc, _ = _git(root, "rev-parse", "--git-dir")
+     if rc != 0:
++        WAVE_CACHE[key] = ""
+         return ""
+     rc, sha = _git(root, "log", "--format=%H", "-1", "--fixed-strings",
+                    "--grep=backup: before changes")
++    base = sha.strip() if rc == 0 and sha.strip() else ""
++    paths = _wave_paths(root, base)
++    if len(paths) > UNTRACKED_LIMIT:
++        WAVE_TOO_LARGE = f"{len(paths)} paths > {UNTRACKED_LIMIT}"
++        WAVE_CACHE[key] = ""
++        return ""
+     parts = []
+-    if rc == 0 and sha.strip():
+-        _, d = _git(root, "log", "-p", "--format=", f"{sha.strip()}..HEAD")
++    if base:
++        _, d = _git(root, "log", "-p", "--format=", f"{base}..HEAD")
+         parts.append(d)
+     else:
+         _, d = _git(root, "show", "--format=", "HEAD")
+         parts.append(d)
+     _, d = _git(root, "diff", "HEAD")
+     parts.append(d)
+-    return "\n".join(parts)
++    text = "\n".join(parts)
++    if len(text.encode("utf-8", "replace")) > 16 * 1024 * 1024:
++        WAVE_TOO_LARGE = f"diff {len(text)} bytes > 16 MiB"
++        text = ""
++    WAVE_CACHE[key] = text
++    return text
+ 
+ 
+ def untracked_files(root):
+-    """Untracked, non-gitignored files (never visible in git diff)."""
++    """Untracked, non-gitignored files (never visible in git diff).
 +
- // ---------------- stop-guard (§V12) ----------------
- // False-stop detection: a coherent "context exhausted" stop is invisible to
- // byte-level degeneration detectors (loop-guard), so it gets its own
- // SYNTAX-level detector. Conservative by construction — every pattern
- // requires exhaustion vocabulary near a context word; idioms ("out of
- // context", "full of …") and bare "context limit" mentions stay clean. A
- // missed paraphrase is acceptable, a false positive is not.
- const STOP_EUPHEMISM_RES = [
-   /上下文[^。\n]{0,20}(耗尽|用尽|不足|不够|快满|已满|达到?上限|满了|撑不住)/,
-   /(耗尽|用尽)[^。\n]{0,10}上下文/,
-diff --git a/tests/acceptance.md b/tests/acceptance.md
-index c04bbbf..6024915 100644
---- a/tests/acceptance.md
-+++ b/tests/acceptance.md
-@@ -1,9 +1,11 @@
- > cap=5  stall=3×
++    Returns at most UNTRACKED_LIMIT paths; UNTRACKED_TOTAL preserves the real
++    count so group 21 can fail fast instead of walking a 45k-file tree."""
++    global UNTRACKED_TOTAL
+     rc, out = _git(root, "ls-files", "--others", "--exclude-standard")
+-    return [_unquote_git(l) for l in out.splitlines() if l.strip()] if rc == 0 else []
++    lines = [_unquote_git(l) for l in out.splitlines() if l.strip()] if rc == 0 else []
++    UNTRACKED_TOTAL = len(lines)
++    return lines[:UNTRACKED_LIMIT]
  
--# Acceptance Criteria — 上下文压缩机制评估（pi-vcc 对比 · C4 只读）
-+# Acceptance — loop-guard identical-tool-run detector (2026-10-14)
  
--Source: 用户 2026-10-14「联网 https://github.com/sting8k/pi-vcc，看看这个项目和之前几波的上下文管理压缩有什么异同，看看是否能够改进当前 skill 的硬上下文压缩机制；先评估，不修改」。
--
--1. 评估报告落盘 `docs/AUDIT_2026-10-14_context_compression_vs_pi_vcc.md`，四部分齐全：(a) pi-vcc 机制剖析（一手来源：README + `src/core/*`）；(b) 与 waves16-24 机制（working_note/cue/确定性投递/快照）的异同对照；(c) 「为何未产生有效压缩」的机理结论（含 token 账）；(d) 可落地改进选项（含 opencode 1.18.35 v1 能力边界与证据，v2 路径标注）。
--2. 关键外部事实全部有可复跑证据：`- audit-evidence:` ≥6 条（gate 插件钩子、opencode 二进制 hook 面、text.complete 改写路径、SDK/自定义工具能力、会话 DB、既有波报告交叉引用），日志留盘 `tests/ctxa-*.log`。
--3. 只读边界成立：本任务波对 SKILL.md / 插件 / 脚本 / 契约零写入（检查：`git diff --stat` + `git status --short` 仅 tests/ · docs/ · memory/ 散文与日志工件）。
-+1. `identicalToolRunFinding` lives in `scripts/vibeweaver-audit-core.js` and returns `{kind:"identical-tool-run"}` for a trailing run of ≥4 observations with DISTINCT part ids whose (tool, canonical args) fingerprint is identical — including MCP tools such as `weave-connector_ssh_shell_open` — with the tool name, count and an args preview in `pattern`.
-+2. Conservative by construction: below-threshold runs, a different tool or different args breaking the run, same-pid re-observations, `truncated` observations, and unknown-args (status-only) observations never produce a false finding (unknown entries neither start nor mask a run), and argument key order never changes identity (canonical deep key-sort JSON).
-+3. The vibeweaver-audit.js tool channel calls `identicalToolRunFinding` alongside `noopBashFinding` and fires the existing budgeted intervention machinery (kind `identical-tool-run`; episode latch + 2/session/channel budget unchanged); its corrective text carries the exact stall declaration `- stall: identical-tool-run` plus the legal exits (vary args/tool with a diagnosis · next real step · completion only if all criteria verified).
-+4. Both observation paths (`message.part.updated` tool parts and `observeToolStart`) record canonical args for real inputs (stable key order, IN_CAP truncation sets `truncated`), while status-only re-observations without `input` record NO args and can never fabricate identity.
-+5. Regression: `node scripts/audit_selftest.mjs` fully green including every pre-existing T24 noop-bash check, `node scripts/mutation_sweep.mjs` 41/0, and `node tests/plugin_compat_test.mjs` fail-set equals the pre-change baseline set (gate-v1 pre-existing failures never grow).
-+6. Red lines updated in the same wave: TESTING_PROTOCOLS.md §A4.10 stall signals name `identical-tool-run` (interrupt = stall declaration), SKILL.md loop-guard contract sentence names it (SKILL.md stays < 49000 bytes), tests/decisions.md records the D-5 boundary ruling, and a memory fix topic + MEMORY.md index entry exist.
-+7. Delivery copies stay byte-identical: repo `vibeweaver-audit.js` + `scripts/vibeweaver-audit-core.js` ≡ `~/.config/opencode/plugins/` copies ≡ `~/.config/opencode/skills/vibeweaver/` install copies (cmp clean both ways).
-diff --git a/tests/baseline-compat-itr-20261014.log b/tests/baseline-compat-itr-20261014.log
-new file mode 100644
-index 0000000..ea40d24
---- /dev/null
-+++ b/tests/baseline-compat-itr-20261014.log
-@@ -0,0 +1,38 @@
-+PASS  A1-gate: exactly one default export — exports=[default]
-+PASS  A2-gate: default = {id:string, server:fn, setup:fn} — id=vibeweaver-gate
-+PASS  A1-audit: exactly one default export — exports=[default]
-+PASS  A2-audit: default = {id:string, server:fn, setup:fn} — id=vibeweaver-audit
-+PASS  B1-gate: v1 loader (readV1Plugin detect + resolvePluginId) accepts module — via=detect hooks=1
-+PASS  B1-audit: v1 loader accepts module — via=detect hooks=1
-+PASS  B2-gate: v2 PluginModule schema decodes default export — kind=promise
-+PASS  B2-audit: v2 PluginModule schema decodes default export — kind=promise
-+PASS  B3-gate: single registration under v1 (no double fire) — hooks=1
-+PASS  B3-audit: single registration under v1 (no double fire) — hooks=1
-+FAIL  C1-gate-v1: RED project write is GATE-BLOCKED (throws) — no throw
-+PASS  C2-gate-v1: tests/ evidence path is exempt — clean
-+FAIL  C3-gate-v1: GREEN project passes + stall observation appended after 3 same-file ops — ok
-+PASS  C4-gate-v1: VIBEWEAVER_GATE=off disables the gate — clean
-+FAIL  C5-gate-v1: trigger-matched path surfaces vibeweaver-cue note — ok
-+PASS  C5b-gate-v1: non-matching path gets no cue note — ok
-+PASS  C5c-gate-v1: editing memory/ itself never self-cues — ok
-+FAIL  C5d-gate-v1: inline-list triggers form also fires — ok
-+FAIL  C5e-gate-v1: RED gate block message still carries the cue note — not blocked
-+FAIL  C5f-gate-v1: tests/-path write still surfaces the cue — ok
-+PASS  C5g-gate-v1: >2 `**` groups rejected (no cue, no wedge) — elapsed=0ms
-+FAIL  C5h-gate-v1: scalar + zero-indent + trailing-comment trigger forms all fire —  |  | 
-+FAIL  C5i-gate-v1: CRLF+BOM topic file still cues — ok
-+FAIL  C5j-gate-v1: unquoted inline-list triggers also fire — ok
-+node:fs:620
-+    return binding.readFileUtf8(path, stringToFlags(options.flag));
-+                   ^
-+
-+Error: ENOENT: no such file or directory, open '/tmp/vw-compat-test/gate-cue-yaml-v1/.vibeweaver/cue-stats.json'
-+    at readFileSync (node:fs:620:20)
-+    at file:///Users/logan/Documents/DEV/SKILLS/vibeweaver/tests/plugin_compat_test.mjs:430:28 {
-+  errno: -2,
-+  code: 'ENOENT',
-+  syscall: 'open',
-+  path: '/tmp/vw-compat-test/gate-cue-yaml-v1/.vibeweaver/cue-stats.json'
-+}
+ HUNK = re.compile(r"^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@")
+@@ -588,6 +648,101 @@ def claim_without_coverage(vl: str):
+     return hits
+ 
+ 
++def _has_manifest(root: pathlib.Path, names) -> bool:
++    if any((root / n).exists() for n in names):
++        return True
++    try:
++        for child in root.iterdir():
++            if child.is_dir() and not child.name.startswith("."):
++                if any((child / n).exists() for n in names):
++                    return True
++    except OSError:
++        pass
++    return False
 +
-+Node.js v26.10.0
-diff --git a/tests/baseline-itr-20261014.log b/tests/baseline-itr-20261014.log
-new file mode 100644
-index 0000000..51baf57
---- /dev/null
-+++ b/tests/baseline-itr-20261014.log
-@@ -0,0 +1,313 @@
-+PASS  T1 clean pass — BAD=0 UNCERTAIN=0 escalate=false
-+PASS  T1 no BAD checks — none
-+PASS  T2 B-group markers BAD — B-BAD=11 totalBAD=11
-+PASS  T2 red (blocks writes) — red=true
-+PASS  T3 contradictory claims BAD — BAD among C1-C6: C1,C2,C3,C4,C5
-+PASS  T3 red — red=true
-+PASS  T4 zero BAD — BAD=0
-+PASS  T4 UNCERTAIN present — UNCERTAIN=5
-+PASS  T4 escalate on UNCERTAIN — reasons=UNCERTAIN
-+PASS  T5 forbidden raw command BAD — BAD
-+PASS  T5 fresh-run violation BAD — BAD — code changed after last verification_log write: src/code.ts
-+PASS  T5 isForbiddenCommand unit
-+PASS  T5 hashSession deterministic
-+SKIP  T6 event replay → gate_audit.md written — calibration session not found at /tmp/vibeweaver-audit-calib/ses_fe8cc60c4fferlxQcjoA1mYGUf.json — pass --calib <dir> with the exported session JSON for the full replay; not a code regression
-+PASS  T7 RED blocks write (before hook) — GATE-BLOCKED thrown
-+PASS  T7 tests/ stays writable while RED — evidence fix path open
-+PASS  T8 forbidden command → BAD in report — C8 flagged
-+PASS  T9 mid-task idle → no block — write passed
-+PASS  T9 mid-task report written — report exists
-+PASS  T10 project audit.json ignored → escalation still fires — AUDIT: BAD=11 UNCERTAIN=13 escalate=true reasons=[BAD,UNCERTAIN] BLOCKING=yes
-+PASS  T11 gate-line template ↔ audit field coupling — all audit field regexes match the current SKILL.md template
-+PASS  T11 SKILL.md stays under cap — 48972B
-+PASS  T12 doc-only post-run commit NOT a violation — C6=OK C16=OK
-+PASS  T13 skill-absent code write -> C17 escalate — AUDIT: BAD=0 UNCERTAIN=1 escalate=true reasons=[SKILL-ABSENT]
-+PASS  T14 na without reason -> UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
-+PASS  T14 na WITH reason -> OK — OK
-+PASS  T15 red state blocks write — blocked
-+PASS  T15 fix + rerun -> unblocked — writes allowed again
-+PASS  T21 first forbidden command flags BAD — BAD red=true
-+PASS  T21 newlyFlagged returned for persistence — n=1
-+PASS  T21 same history does NOT re-flag (self-clearable) — OK bad=0 red=false
-+PASS  T21 a different forbidden command still flags — BAD new=1
-+PASS  T22 fresh forbidden command latches RED — latched bad=1
-+PASS  T22 latch self-clears on the next GREEN audit (no env-off, no state surgery) — cleared; c8Flagged=1
-+PASS  T23 mid-phase warns but neither latches nor persists dedup — red=undefined flagged=0
-+PASS  T23 the final audit still latches the mid-task forbidden command — red={"sessionID":"ses_t23","ts":1791993933950,"bad":1} flagged=1
-+PASS  T16 latching session stays blocked (in-session teeth) — A blocked
-+PASS  T16 different session write auto-releases latch — takeover unblocked
-+PASS  T17 code write blocked while self-RED — blocked
-+PASS  T17 nested dev/tests/ golden file stays writable while RED — evidence fix path open
-+PASS  T18 TTL-expired latch auto-releases without human action — 48h-old latch cleared
-+PASS  T19 release recorded in state (redReleases) — releases=1
-+PASS  T19 release trail surfaced in report footer — footer present
-+PASS  T20 legacy boolean red:true self-heals on first session write (journal: legacy-state) — red=null reason=legacy-state
-+PASS  T24a 4 consecutive literal echoes -> noop-bash finding — kind=noop-bash
-+PASS  T24a 3 consecutive echoes -> no finding — null
-+PASS  T24b literal echo/printf/true/: classified no-op — all 16 correct
-+PASS  T24b redirect/pipe/subst/chain/escape-quote/non-echo classified real — all 16 correct
-+PASS  T24c real command interleaved resets run (4 dispersed echoes -> null) — null
-+PASS  T24c non-bash tool interleaved resets run — null
-+PASS  T24d same part id re-observed 4x -> no finding (dedup) — null
-+PASS  T24d 2 distinct calls + re-observations -> no finding — null
-+PASS  T24d 4 distinct part ids -> finding — kind=noop-bash
-+PASS  T24e 4 echoes through adapter -> exactly one intervention (abort+prompt) — abort=1 prompts=1
-+PASS  T24e corrective text: echo narration is not an action + demands real tool call or completion output — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (e.g. echo "final 3")) — echo
-+PASS  T24e corrective text mandates the stall declaration (F7 contract) — [loop-guard] Your last tool calls degenerated into no-op echo/printf narration (4 consecutive no-op bash calls (e.g. echo "final 3")) — echo
-+PASS  T24e continued degeneration -> no thrash (still 1 intervention) — abort=1
-+PASS  T24e re-arms on real action -> 2nd intervention (budget 2) — abort=2
-+PASS  T24e 3rd episode beyond budget -> log-only, no abort — abort=2 budgetLog=true
-+PASS  T24f same part re-observed 4x through adapter -> no intervention — abort=0 prompts=0
-+PASS  T24f 4 distinct parts through adapter -> intervention fires — abort=1
-+PASS  T24g VIBEWEAVER_LOOPGUARD=off -> guard silent — abort=0
-+PASS  T24h text channel still fires after refactor (regression) — abort=1
-+PASS  T24h text budget 2nd episode fires — abort=2
-+PASS  T24h text 3rd episode -> log-only (budget 2/channel) — abort=2 log=true
-+PASS  T24h tool channel not starved by text budget (per-channel) — abort=3
-+PASS  T24i unknown trailing observation does not mask the run — abort=1
-+PASS  T24j truncated commands never count as no-op — abort=0
-+PASS  T24j unit: truncated flag breaks the run — null expected
-+PASS  T24k single-line runaway ending in \n -> intervention (G1 tail-noise) — abort=1
-+PASS  T24k single-line runaway ending in extra space -> intervention (G1 tail-noise) — abort=1
-+PASS  T24k runaway ending in blank line -> intervention (G1 tail-noise) — abort=1
-+PASS  T24k prose + 450-char inline runaway + newline -> intervention (G2 gate) — abort=1
-+PASS  T24k prose + inline runaway + trailing BLANK line -> intervention (review C1 gate/trim) — abort=1
-+PASS  T24k prose + inline runaway + whitespace-only last line -> intervention (review C1) — abort=1
-+PASS  T24k runaway ending in \r\n -> intervention (review M2 trim class) — abort=1
-+PASS  T24k runaway ending in NBSP -> intervention (review M2 trim class) — abort=1
-+PASS  T24k 252-char inline run below the 256 context gate -> stays clean (review I3 pin) — abort=0
-+PASS  T24k 261-char inline run at/above the 256 context gate -> intervention (review I3 pin) — abort=1
-+PASS  T24k 255-char last line below the 256 gate -> clean (review N5 exact pin) — abort=0
-+PASS  T24k 256-char last line at the 256 gate -> intervention (review N5 exact pin) — abort=1
-+PASS  T24k runaway truncated mid-unit -> intervention (pin) — abort=1
-+PASS  T24k repeated JSX line x3 stays clean (FP bar) — abort=0
-+PASS  T24k 2x line repetition stays clean (below bar) — abort=0
-+PASS  T24k short-unit inline run below x4-of-32 floor stays clean — abort=0
-+PASS  T24k wall in turn m1 -> 1 intervention — abort=1
-+PASS  T24k same-turn continuation never re-fires (no-thrash) — abort=1
-+PASS  T24k wall recurring in NEW turn m2 -> 2nd intervention (G3) — abort=2
-+PASS  T24k 3rd turn beyond budget -> log-only (budget 2/channel) — abort=2 budgetLog=true
-+PASS  T24k runaway ending in ZWSP -> intervention (review M2 trim class) — abort=1
-+PASS  T24k cross-channel: text fire(m1) then tool fire(m2) both intervene — abort=2
-+PASS  T24k cross-channel turn re-arm not masked by tool-channel fire (review I1 fireMsgID) — abort=3
-+PASS  T24k markdown hard-break wall (uniform trailing spaces x60) -> intervention (review N1 line-align pin) — abort=1
-+PASS  T24k padded log wall (uniform trailing spaces x50) -> intervention (review N1 line-align pin) — abort=1
-+PASS  T24k blank-terminated block x3 -> intervention (multi-line >=3x bar, review N1 pin) — abort=1
-+PASS  T24k dup setup: wall fires once — abort=1
-+PASS  T24k duplicate re-emission with flipped messageID never re-fires (review C2 unchanged-state) — abort=1
-+PASS  T24l reasoning-channel wall -> intervention (P0-a, hermes #97630 shape) — abort=1
-+PASS  T24l reasoning budget independent of text channel (per-channel 2/session) — abort=2
-+PASS  T24l unit+counter wall x200 -> intervention (P0-b, SpecRA 46% class) — abort=1
-+PASS  T24l counter wall + trailing status line -> intervention (review I1 trailing-tolerance) — abort=2
-+PASS  T24l same-shape counter run x15 stays clean (LOOP_SHAPE_MIN boundary) — abort=0
-+PASS  T24l same-shape counter run x16 -> intervention (LOOP_SHAPE_MIN boundary) — abort=1
-+PASS  T24l timestamp log x30 stays clean (only last field ticks — strict +1 FP bar) — abort=0
-+PASS  T24l page N of M x30 stays clean (M constant breaks strict +1) — abort=0
-+PASS  T24l short same-shape index list x5 stays clean (below LOOP_SHAPE_MIN) — abort=0
-+PASS  T24l 80KB non-degenerate turn output -> runaway intervention (P1 ceiling) — abort=1
-+PASS  T24l runaway corrective prompt names the ceiling (distinct from repetition notice) — [loop-guard] RUNAWAY OUTPUT: turn output exceeded 65536 bytes without a verified stop condition (the
-+PASS  T24l 45KB non-degenerate turn output stays clean (below 64KB ceiling) — abort=0
-+PASS  T24l two sub-ceiling turns stay clean (review M3 — kills session-total mutant) — abort=0
-+PASS  T24l runaway WITHOUT messageIDs -> intervention (review Critical id-less dead ceiling) — abort=1
-+PASS  T24l setup: organic wall fires once in turn m1 — abort=1
-+PASS  T24l same turn exceeds ceiling after an organic fire -> runaway still intervenes (review I2a latch bypass) — abort=2
-+PASS  T24l latched wall re-run past the ceiling -> runaway rescue (re-review N1) — abort=2
-+PASS  T24l punctuation wall '!'x4000 -> intervention (P2, claude-code char-spam class) — abort=1
-+PASS  T24l 2.1KB punct wall alone -> intervention (LOOP_PUNCT_WALL_MIN boundary) — abort=2
-+PASS  T24l punctuation wall '!!! 'x800 -> intervention (P2) — abort=1
-+PASS  T24l big doc + 128-char punct burst stays clean (review I4 — wall-size not tail-size bar) — abort=0
-+PASS  T24l short punct separator x3 stays clean (below LOOP_PUNCT_WALL_MIN) — abort=0
-+PASS  T24l exact 2048-char punct wall -> intervention (LOOP_PUNCT_WALL_MIN exact pin, re-review N6) — abort=1
-+PASS  T24m dual-path reasoning ingestion counts once (review C1) — 45KB stays clean — abort=0
-+[vibeweaver-loopguard] warn: degenerate generation detected (repeat: Stop it. Stop it. Stop it. Stop it.) — interrupting and posting a corrective prompt (1/2/reasoning)
-+PASS  T24m sanity: the v2 reasoning-delta channel is actually wired (wall -> intervention) — abort=1
-+PASS  T29a pre-latch acceptance does NOT release (in-session teeth intact) — blocked
-+PASS  T29b post-latch acceptance rewrite releases the latch in-session (journal: new-task) — released, journaled by ses_t29
-+PASS  T30a same-sig idle final audit does not refresh a live latch's ts (TTL not starved) — ts preserved
-+PASS  T30b same-sig idle final audit does not resurrect a released latch (treadmill dead) — release stayed durable
-+PASS  T31 wave1 latch blocks the next wave's source write — blocked
-+PASS  T31 wave2 new-task key opens the source-write path in-session — DOC->CODE unblocked without takeover
-+PASS  T31 wave2 final audit re-latches on a CHANGED bad signature (teeth return) — re-latched on new signature
-+PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
-+PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
-+PASS  T33a prior-render release line survives the state cap (union) — n=3
-+PASS  T33b duplicate line is rendered once (dedupe) — n=3
-+PASS  T33c union sorted by timestamp (oldest → newest) — 2026-10-09 2026-10-12 2026-10-13
-+PASS  T33d non-release sections never leak into the journal — n=2
-+PASS  T33f packet-quoted section header does not shadow the real section — n=3
-+PASS  T33e integration: after a real release cycle the prior render's line is still in gate_audit.md — preserved once + state line present
-+
-+(no calibration dir — pass --calib <dir>)
-+PASS  T25a Class DOC lite path accepted (B-group clean) — B-BAD=[]
-+PASS  T25b filled Class field OK — OK — DOC
-+PASS  T25c Class DOC + prose-only change set → C18 OK — OK
-+PASS  T25d lite table WITHOUT Class DOC → B7 BAD — BAD
-+PASS  T25e memory_gate: na WITHOUT Class DOC and WITHOUT reason → B10 BAD — BAD
-+PASS  T25f template-unfilled Class field → B11 BAD — BAD — missing or template left unfilled (COV-13)
-+PASS  T25g Class DOC + code write → C18 BAD (misreport) — BAD — delivered /x/src/sneaky.ts under a `Class: DOC` claim — misreported class (COV-13: escalate, never de-escalate)
-+PASS  T25h1 misfiring token "Class: DOCS" → B11 BAD — BAD
-+PASS  T25h2 misfiring token "Class: DOC/CONFIG" → B11 BAD — BAD
-+PASS  T25h3 misfiring token "Class: DOC | CONFIG | CODE" → B11 BAD — BAD
-+PASS  T25i Class DOC + untimed tests/conftest.py → C18 BAD — BAD
-+PASS  T25j Class CONFIG + .toml write → C18 OK — OK
-+PASS  T25k Class CONFIG + logic-source write → C18 BAD — BAD
-+PASS  T25l gate Class DOC vs log `- class: CODE` → B11 BAD (mismatch) — BAD — class mismatch: gate line DOC vs log CODE — one class per task (COV-13)
-+PASS  T25m unfilled template + intact na-prose → B11 BAD (no prose fallback) — BAD
-+PASS  T25m2 na-prose mention is not a license → B10 BAD (reason-line required) — BAD
-+PASS  T25n Class CODE + `memory_gate: na (no lesson …)` → B10 OK (documented form) — OK — na (stated reason line)
-+PASS  T25o checklist-echo + bare HARD-GATE-1=na (Class CODE) → C14 UNCERTAIN — UNCERTAIN — na without a stated reason line (documentation-only/config-only/no lesson/...)
-+PASS  T25p current block without class line ≠ old DOC block → B11 OK on Class CODE — OK — CODE
-+PASS  T25q Class DOC + report.docx WITHOUT render evidence → C18 BAD (NO RENDER, NO DONE) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
-+PASS  T25t fabricated page-image path (not on disk) → C18 BAD — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
-+PASS  T25t2 probe_vision.png cited as render evidence → C18 BAD — BAD
-+PASS  T25t3 prior-block citation only → C18 BAD (current block must bind) — BAD
-+PASS  T25r per-asset render line + existing page image → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
-+PASS  T25s toolchain-named `render: N/A` → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
-+PASS  T25u bare `N/A (fine, checked)` ≠ reason → C18 BAD — BAD
-+PASS  T25u2 placeholder `<missing toolchain>` copied literally → C18 BAD — BAD
-+PASS  T25v Class CONFIG + unrendered report.docx → render-gate BAD (not misreport) — BAD — delivered /x/output/report.docx without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
-+PASS  T25v2 Class CONFIG + rendered asset → C18 OK (escalation path not deadlocked) — OK
-+PASS  T25y Class CODE wave shipping report.docx + bound render → C18 OK — OK — change set within the class's file kinds + per-asset render evidence bound (§V11.9)
-+PASS  T25y2 Class CODE wave shipping UNrendered report.docx → render-gate BAD — BAD
-+PASS  T25z two assets, one render line → C18 BAD (per-asset binding) — BAD — delivered /x/output/appendix.pdf without bound render evidence — NO RENDER, NO DONE (§V11.9; add `render: <asset> — <existing page images>` or `render: <asset> — N/A (<missing tool>)` to this task's log/answer)
-+PASS  T25w post-log .docx write + render evidence → C16 NOT code-ordering BAD — OK — Class DOC — no code writes expected
-+PASS  T25x deleted-only .docx → render gate silent (not a delivery) — OK — change set within the class's file kinds
-+PASS  T26a completion claim WITHOUT final-run line → B12 BAD — BAD
-+PASS  T26b final-run line in current block → B12 OK — OK
-+PASS  T26c final-run only in prior block → B12 BAD (current block must bind) — BAD
-+PASS  T26d mid-phase without gate line → B12 silent (no mid-task interference) — absent
-+PASS  T27a1 zh claim 上下文快耗尽 → hit — match=上下文快耗尽
-+PASS  T27a2 zh claim 上下文已耗尽 → hit — match=上下文已耗尽
-+PASS  T27a3 en claim running out of context → hit — match=running out of context
-+PASS  T27a4 en claim window almost full → hit — match=context window is almost full
-+PASS  T27a5 en claim hit the context limit → hit — match=hit the context limit
-+PASS  T27b1 normal work narration → miss — null
-+PASS  T27b2 'context' without exhaustion → miss — null
-+PASS  T27b3 'out of context' idiom → miss — null
-+PASS  T27b4 'full of' idiom → miss — null
-+PASS  T27b5 meta-discussion multi-hit → miss (review F2) — null
-+PASS  T27b6 quoted claim → miss (review F2) — null
-+PASS  T27b7 mid-text single mention, no cessation, far from end → miss (review F2) — null
-+PASS  T27a6 zh 满了 → hit — match=上下文满了
-+PASS  T27a7 en % full + terminal → hit — match=context is 95% full
-+PASS  T27b8 'wrap up the component' is work, not cessation → miss (review N1) — null
-+PASS  T27b9 label-colon prefixed terminal mention → miss (review N2) — null
-+PASS  T27c1 no trigger → ignore — action=ignore why=no-trigger
-+PASS  T27c2 no active task → ignore — action=ignore why=no-active-task
-+PASS  T27c3 paused_state whitelist → ignore — action=ignore why=whitelisted:paused-state
-+PASS  T27c4 Class-E whitelist → ignore — action=ignore why=whitelisted:class-e
-+PASS  T27c5 gate-marker whitelist → ignore — action=ignore why=whitelisted:gate-marker
-+PASS  T27c6 user-stop whitelist → ignore — action=ignore why=whitelisted:user-stop
-+PASS  T27c7 tail-question whitelist → ignore — action=ignore why=whitelisted:tail-question
-+PASS  T27c8 clean trigger on v1 → prompt — action=prompt why=undefined
-+PASS  T27c9 clean trigger on v2 (no telemetry) → debt, never prompt — action=debt why=v2-no-telemetry
-+PASS  T27c10 truncation trigger → prompt — action=prompt why=undefined
-+PASS  T27d1 prompt names the four legal stops — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
-+PASS  T27d2 prompt quotes measured fill when known — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness te
-+PASS  T27d3 prompt without telemetry never fabricates a fill number — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
-+PASS  T27d4 prompt points at working_note for resume
-+PASS  T27d5 truncation prompt names output-limit truncation ≠ complete — [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn is NOT a completed t
-+PASS  T27e1 euphemism + incomplete + idle → exactly one corrective prompt (no abort) — prompts=1 abort=0
-+PASS  T27e2 prompt contains four legal stops + working_note — [stop-guard] Your last message declared context exhaustion and stopped mid-task. That is NOT a legal stop. Legal stops a
-+PASS  T27e3 same tail second idle → no thrash (episode disarmed) — prompts=1
-+PASS  T27e4 plugin-prompt echo must NOT self-whitelist → 2nd intervention (budget 2, review F1) — prompts=2
-+PASS  T27e5 3rd episode beyond budget → log-only + debt journaled — prompts=2 budgetLog=true
-+PASS  T27e6 stop-debt persisted in state (cap-bounded) — [{"ts":1791993936270,"sessionID":"ses_t27","kind":"euphemism","match":"上下文耗尽","why":"budget-exhausted"}]
-+PASS  T27e7 debt dedup: distinct episode +1, repeat idle +0 — len=2
-+PASS  T27e8 debt replayed into gate_audit.md stop-debt section — ## Stop-debt (§V12 false-stop journal — advisory, Tier-2 adjudicates) | - 2026-10-14T16:05:36.270Z stop-debt: euphemism "上下文耗尽" — budget-exh
-+PASS  T27f user stop directive before claim → whitelisted, no prompt — prompts=0
-+PASS  T27g finish:length + incomplete → corrective prompt (truncation ≠ complete) — prompts=1 [stop-guard] Your last turn ended with finish:"length" (output-limit truncation) — a truncated turn 
-+PASS  T27h fill 15% quoted in corrective (input 1000 + cache.read 500 / 10000) — prompts=1 [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 15% (harness telemetry, one turn stale) — an exhaustion
-+PASS  T27i1 negated 'don't stop' is NOT a stop directive → prompt fires (review F6) — prompts=1
-+PASS  T27i2 'cancel button' non-directive → prompt fires (review F6) — prompts=1
-+PASS  T27i2b 'quit the dev server' process instruction → prompt fires (review N3) — prompts=1
-+PASS  T27i3 explicit 'stop here please' → whitelisted, no prompt — prompts=0
-+PASS  T27i4 wave completed on disk (final-run) → taskActive false, no prompt (R1#3) — prompts=0
-+PASS  T27i5 gate marker in an OLDER message does NOT whitelist the new wave (review F4) — prompts=1
-+PASS  T27i6 VIBEWEAVER_STOPGUARD=off → fully silent (R1#10) — prompts=0
-+PASS  T27i7 fill 95% → softened phrasing, no 'has no basis' accusation (R1#8) — [stop-guard] Your last message declared context exhaustion and stopped mid-task. Measured context fill ≈ 95% (harness telemetry, one turn stale) — near the limi
-+
-+=== SUMMARY ===
-+fixture checks: 225, failures: 0, skipped: 1
-+PASS  A1-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
-+PASS  A2-no-cap -> BAD=[A2,B12]
-+PASS  A3-missing-png -> BAD=[A3,B12,C3]
-+PASS  B1-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
-+PASS  B2-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
-+PASS  B3-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
-+PASS  B4-marker-removed -> BAD=[B4,B12]
-+PASS  B5-marker-removed -> BAD=[B5,B12]
-+PASS  B6-marker-removed -> BAD=[B6,B12]
-+PASS  B7-marker-removed -> BAD=[B7,B12]
-+PASS  B8-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
-+PASS  B9-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
-+PASS  B10-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
-+PASS  B11-marker-removed -> BAD=[B1,B2,B3,B8,B9,B10,B11]
-+PASS  B7-lite-table-unlicensed -> BAD=[B7,B12,C6]
-+PASS  B10-memory-na-unlicensed -> BAD=[B7,B10,B12]
-+PASS  B11-template-unfilled -> BAD=[B11,B12]
-+PASS  C18-doc-class-code-write -> BAD=[B12,C18]
-+PASS  lite-doc-clean -> BAD=[] assert_artifacts(class DOC)=exit 0
-+PASS  config-memory-na-reasoned -> exit 0 with reason, exit 1 without
-+PASS  exec-check-row+doc-lesson -> noExec=FAIL withExec=PASS memMissing=FAIL
-+PASS  C1-loop-yes-no-iters -> BAD=[A1,B12,C1,C2,C5,C13]
-+PASS  C2-iters-overclaim -> BAD=[B12,C2,C5,C13]
-+PASS  C3-media-overclaim -> BAD=[B12,C3]
-+PASS  C4-e2e-no-trace -> BAD=[B12,C4]
-+PASS  C5-tdd-no-fail -> BAD=[B12,C5,C13]
-+PASS  C7-na-no-reason -> BAD=[B12,C7]
-+PASS  C8-raw-command -> BAD=[C8,B12]
-+PASS  C13-no-baseline -> BAD=[B12,C2,C5,C13]
-+PASS  C14-bad-hard1 -> BAD=[B12,C14]
-+PASS  C14-na-no-reason-uncertain -> C14=UNCERTAIN
-+PASS  C15-na-no-reason-uncertain -> C15=UNCERTAIN
-+PASS  C14-na-licensed-by-class -> OK
-+PASS  C18-doc-tests-hidden-write -> BAD=[B12,C18]
-+PASS  C18-doc-asset-no-render -> BAD=[B12,C18]
-+PASS  C18-doc-asset-rendered-or-flagged -> OK/OK, bare=BAD(render-branch)
-+PASS  C18-config-logic-write -> BAD=[B12,C18]
-+PASS  B11-class-mismatch -> BAD=[B11,B12,C18]
-+PASS  C15-bad-hard2 -> BAD=[B12,C15]
-+PASS  C16-code-after-log -> BAD=[B12,C16]
-+PASS  C6-commit-after -> BAD=[B12,C6]
-+
-+=== MUTATION SWEEP: 41 passed, 0 failed ===
-+PASS  A1-gate: exactly one default export — exports=[default]
-+PASS  A2-gate: default = {id:string, server:fn, setup:fn} — id=vibeweaver-gate
-+PASS  A1-audit: exactly one default export — exports=[default]
-+PASS  A2-audit: default = {id:string, server:fn, setup:fn} — id=vibeweaver-audit
-+PASS  B1-gate: v1 loader (readV1Plugin detect + resolvePluginId) accepts module — via=detect hooks=1
-+PASS  B1-audit: v1 loader accepts module — via=detect hooks=1
-+PASS  B2-gate: v2 PluginModule schema decodes default export — kind=promise
-+PASS  B2-audit: v2 PluginModule schema decodes default export — kind=promise
-+PASS  B3-gate: single registration under v1 (no double fire) — hooks=1
-+PASS  B3-audit: single registration under v1 (no double fire) — hooks=1
-+FAIL  C1-gate-v1: RED project write is GATE-BLOCKED (throws) — no throw
-+PASS  C2-gate-v1: tests/ evidence path is exempt — clean
-+PASS  C3-gate-v1: GREEN project passes + stall observation appended after 3 same-file ops — ok
-+[GATE-WARNING (vibeweaver-stall)] STALL observed (machine
-+PASS  C4-gate-v1: VIBEWEAVER_GATE=off disables the gate — clean
-+FAIL  C5-gate-v1: trigger-matched path surfaces vibeweaver-cue note — ok
-+PASS  C5b-gate-v1: non-matching path gets no cue note — ok
-+PASS  C5c-gate-v1: editing memory/ itself never self-cues — ok
-+FAIL  C5d-gate-v1: inline-list triggers form also fires — ok
-+FAIL  C5e-gate-v1: RED gate block message still carries the cue note — not blocked
-+FAIL  C5f-gate-v1: tests/-path write still surfaces the cue — ok
-+PASS  C5g-gate-v1: >2 `**` groups rejected (no cue, no wedge) — elapsed=0ms
-+FAIL  C5h-gate-v1: scalar + zero-indent + trailing-comment trigger forms all fire —  |  | 
-+FAIL  C5i-gate-v1: CRLF+BOM topic file still cues — ok
-+FAIL  C5j-gate-v1: unquoted inline-list triggers also fire — ok
-+node:fs:620
-+    return binding.readFileUtf8(path, stringToFlags(options.flag));
-+                   ^
-+
-+Error: ENOENT: no such file or directory, open '/tmp/vw-compat-test/gate-cue-yaml-v1/.vibeweaver/cue-stats.json'
-+    at readFileSync (node:fs:620:20)
-+    at file:///Users/logan/Documents/DEV/SKILLS/vibeweaver/tests/plugin_compat_test.mjs:430:28 {
-+  errno: -2,
-+  code: 'ENOENT',
-+  syscall: 'open',
-+  path: '/tmp/vw-compat-test/gate-cue-yaml-v1/.vibeweaver/cue-stats.json'
-+}
 +
-+Node.js v26.10.0
-diff --git a/tests/compat-after-itr-20261014.log b/tests/compat-after-itr-20261014.log
-new file mode 100644
-index 0000000..ea40d24
---- /dev/null
-+++ b/tests/compat-after-itr-20261014.log
-@@ -0,0 +1,38 @@
-+PASS  A1-gate: exactly one default export — exports=[default]
-+PASS  A2-gate: default = {id:string, server:fn, setup:fn} — id=vibeweaver-gate
-+PASS  A1-audit: exactly one default export — exports=[default]
-+PASS  A2-audit: default = {id:string, server:fn, setup:fn} — id=vibeweaver-audit
-+PASS  B1-gate: v1 loader (readV1Plugin detect + resolvePluginId) accepts module — via=detect hooks=1
-+PASS  B1-audit: v1 loader accepts module — via=detect hooks=1
-+PASS  B2-gate: v2 PluginModule schema decodes default export — kind=promise
-+PASS  B2-audit: v2 PluginModule schema decodes default export — kind=promise
-+PASS  B3-gate: single registration under v1 (no double fire) — hooks=1
-+PASS  B3-audit: single registration under v1 (no double fire) — hooks=1
-+FAIL  C1-gate-v1: RED project write is GATE-BLOCKED (throws) — no throw
-+PASS  C2-gate-v1: tests/ evidence path is exempt — clean
-+FAIL  C3-gate-v1: GREEN project passes + stall observation appended after 3 same-file ops — ok
-+PASS  C4-gate-v1: VIBEWEAVER_GATE=off disables the gate — clean
-+FAIL  C5-gate-v1: trigger-matched path surfaces vibeweaver-cue note — ok
-+PASS  C5b-gate-v1: non-matching path gets no cue note — ok
-+PASS  C5c-gate-v1: editing memory/ itself never self-cues — ok
-+FAIL  C5d-gate-v1: inline-list triggers form also fires — ok
-+FAIL  C5e-gate-v1: RED gate block message still carries the cue note — not blocked
-+FAIL  C5f-gate-v1: tests/-path write still surfaces the cue — ok
-+PASS  C5g-gate-v1: >2 `**` groups rejected (no cue, no wedge) — elapsed=0ms
-+FAIL  C5h-gate-v1: scalar + zero-indent + trailing-comment trigger forms all fire —  |  | 
-+FAIL  C5i-gate-v1: CRLF+BOM topic file still cues — ok
-+FAIL  C5j-gate-v1: unquoted inline-list triggers also fire — ok
-+node:fs:620
-+    return binding.readFileUtf8(path, stringToFlags(options.flag));
-+                   ^
-+
-+Error: ENOENT: no such file or directory, open '/tmp/vw-compat-test/gate-cue-yaml-v1/.vibeweaver/cue-stats.json'
-+    at readFileSync (node:fs:620:20)
-+    at file:///Users/logan/Documents/DEV/SKILLS/vibeweaver/tests/plugin_compat_test.mjs:430:28 {
-+  errno: -2,
-+  code: 'ENOENT',
-+  syscall: 'open',
-+  path: '/tmp/vw-compat-test/gate-cue-yaml-v1/.vibeweaver/cue-stats.json'
++def _ignored(root: pathlib.Path, rel: str) -> bool:
++    rc, _ = _git(root, "check-ignore", "-q", "--no-index", rel)
++    return rc == 0
++
++
++def repo_hygiene_check(root: pathlib.Path, existing: bool, final: bool):
++    """Group 21 — repository hygiene / VCS budget (COV-9 preflight, A10.1).
++
++    The incident class: one `git add -A` committed a pnpm store + browser
++    cache + SQL dumps (~1.3GB); a later `git rm --cached` did not shrink the
++    history. This gate fails BEFORE that state becomes the baseline."""
++    rc, _ = _git(root, "rev-parse", "--git-dir")
++    if rc != 0:
++        if existing:
++            check(True, "repo-hygiene: na (no git repo)")
++        else:
++            check(False, "new-project git repo missing — run `git init` first (C1 step 1)")
++        return
++
++    check((root / ".gitignore").is_file(),
++          "repo-hygiene: .gitignore missing — write it BEFORE installing dependencies (A10.1/APPENDIX §A12)")
++    node = _has_manifest(root, NODE_MANIFESTS)
++    pnpm = _has_manifest(root, ("pnpm-lock.yaml", "pnpm-workspace.yaml"))
++    py = _has_manifest(root, PY_MANIFESTS)
++    if node:
++        check(_ignored(root, "node_modules/probe"),
++              "repo-hygiene: .gitignore does not cover node_modules/ — `git add -A` would sweep dependencies into history")
++    if pnpm:
++        check(_ignored(root, ".pnpm-store/probe"),
++              "repo-hygiene: .gitignore does not cover .pnpm-store/ — the 886MB incident path")
++    if py:
++        check(_ignored(root, ".venv/probe") or _ignored(root, "venv/probe"),
++              "repo-hygiene: .gitignore does not cover .venv/ or venv/ — Python deps are not source")
++
++    rc, out = _git(root, "ls-files")
++    tracked = [l for l in out.splitlines() if l.strip()] if rc == 0 else []
++    bad = [p for p in tracked if VENDOR_RE.search(p)]
++    check(not bad,
++          "repo-hygiene: tracked vendor/cache path(s): " + ", ".join(bad[:3])
++          + (" …" if len(bad) > 3 else "")
++          + " — `git rm -r --cached` them, then commit .gitignore (index-only cleanup does NOT shrink .git)")
++    built = [p for p in tracked if BUILD_RE.search(p)]
++    if built:
++        warn("repo-hygiene: tracked build output(s): " + ", ".join(built[:3])
++             + (" …" if len(built) > 3 else "") + " — verify these are not generated (A10.1)", "21")
++
++    check(UNTRACKED_TOTAL <= UNTRACKED_LIMIT,
++          f"repo-hygiene: {UNTRACKED_TOTAL} untracked non-ignored files > {UNTRACKED_LIMIT} — fix .gitignore or split the wave; refusing to scan the tree")
++
++    rc, out = _git(root, "count-objects", "-v")
++    size_kib = 0
++    if rc == 0:
++        for line in out.splitlines():
++            m = re.match(r"^(?:size|size-pack):\s*(\d+)", line)
++            if m:
++                size_kib += int(m.group(1))
++    check(size_kib <= GIT_SIZE_FAIL_KIB,
++          f"repo-hygiene: .git is {size_kib / 1024:.0f} MiB > 1 GiB — history is contaminated; run the A10.1 filter-repo runbook (Class-E, backup first)")
++    if size_kib > GIT_SIZE_WARN_KIB:
++        warn(f"repo-hygiene: .git is {size_kib / 1024:.0f} MiB (> 200 MiB) — schedule the A10.1 history audit", "21")
++
++    if final and size_kib > GIT_SIZE_WARN_KIB:
++        rc, out = _git(root, "cat-file", "--batch-check=%(objecttype) %(objectsize)",
++                       "--batch-all-objects")
++        max_blob = 0
++        if rc == 0:
++            for line in out.splitlines():
++                parts = line.split()
++                if len(parts) == 2 and parts[0] == "blob":
++                    try:
++                        max_blob = max(max_blob, int(parts[1]))
++                    except ValueError:
++                        pass
++        check(max_blob <= BLOB_FAIL,
++              f"repo-hygiene: largest blob {max_blob / 1024 / 1024:.1f} MiB > 40 MiB — move it to LFS/releases and rewrite history (A10.1)")
++        if max_blob > BLOB_WARN:
++            warn(f"repo-hygiene: largest blob {max_blob / 1024 / 1024:.1f} MiB (> 10 MiB) — audit before the next wave", "21")
++
++    if WAVE_TOO_LARGE:
++        check(False, f"repo-hygiene: change wave too large ({WAVE_TOO_LARGE}) — split the wave before verification")
++
++
+ def main():
+     global PASSES
+     ap = argparse.ArgumentParser()
+@@ -1202,8 +1357,13 @@ def main():
+                   "`- working-note:` lifecycle lines (created → updated → distilled → deleted) "
+                   "or a stated `- working-note: na (<why>)` (§A7.15 creation side)")
+ 
++    # 21) repository hygiene / VCS budget (COV-9 preflight, A10.1) — every
++    #     class and every project kind; no profile can skip it.
++    group("21")
++    repo_hygiene_check(root, existing, args.final)
++
+     if GIT_TIMEOUT:
+-        warn("groups 14-16: a git call timed out — content gates ran "
++        warn("groups 14-16/21: a git call timed out — content gates ran "
+              "on partial data (fail-open); re-run to confirm", "git")
+ 
+     all_fails = list(FAILS) + [{"code": w.get("code", CUR_GROUP), "severity": "warn", "detail": w.get("detail", str(w))} for w in WARN_LINES]
+diff --git a/tests/evidence_manifest.json b/tests/evidence_manifest.json
+index 3307964..4ac81e4 100644
+--- a/tests/evidence_manifest.json
++++ b/tests/evidence_manifest.json
+@@ -1,5 +1,5 @@
+ {
+- "code_fingerprint": "27c57215e03958892ad6d14d8f2c93c502f45d36b778da3fe771e2d8bb22c20f",
++ "code_fingerprint": "61d56311c5572a495728f4572e89d31cdf81de9e82cfd9c1dd1d194c58586f78",
+  "files": {
+   "tests/probe_vision.png": {
+    "sha256": "bbb4575d3969ef5c8558cd42ea5d232f64d2a68a55702aa355a3e038faee725c",
+diff --git a/tests/gate_failclosed_test.mjs b/tests/gate_failclosed_test.mjs
+index 7aa81a0..fc1181f 100644
+--- a/tests/gate_failclosed_test.mjs
++++ b/tests/gate_failclosed_test.mjs
+@@ -30,6 +30,7 @@ function fixture(name) {
+   mkdirSync(path.join(root, "src"), { recursive: true })
+   writeFileSync(path.join(root, "tests", "verification_log.md"), "## Task: fixture\n- iter 1 PASS: x | diagnosis: n/a | changed: y\n")
+   writeFileSync(path.join(root, "tests", "acceptance.md"), "> cap=5  stall=3×\n1. fixture\n")
++  writeFileSync(path.join(root, ".gitignore"), ".DS_Store\n__pycache__/\n.venv/\nnode_modules/\n.pnpm-store/\n.env\n")
+   return root
+ }
+ 
+@@ -143,6 +144,7 @@ function realFixture(name, mutate) {
+   execFileSync("git", ["config", "user.email", "g@test"], { cwd: root })
+   execFileSync("git", ["config", "user.name", "g"], { cwd: root })
+   execFileSync("git", ["add", "-u"], { cwd: root })
++  execFileSync("git", ["add", ".gitignore"], { cwd: root })
+   execFileSync("git", ["commit", "--allow-empty", "-qm", "backup: before changes"], { cwd: root })
+   writeFileSync(path.join(root, "tests", "assert_artifacts.py"), readFileSync(CANON_ASSERT, "utf8"))
+   // green scaffolding so the REAL assert can pass (memory + service scripts)
+@@ -166,7 +168,10 @@ function realFixture(name, mutate) {
+ {
+   // review scenario: AWS key lands in an untracked file (the wave-scope scan)
+   const root = realFixture("aws-key", (r) => {
+-    writeFileSync(path.join(r, ".env"), "AWS_ACCESS_KEY_ID=" + "AKIA" + "0".repeat(16) + "\n")
++    // `.env` is ignored by the generic fixture .gitignore; use a non-ignored
++    // untracked source file to exercise the wave-scope secret scan.
++    mkdirSync(path.join(r, "src"), { recursive: true })
++    writeFileSync(path.join(r, "src", "leak.py"), "AWS_ACCESS_KEY_ID=" + "AKIA" + "0".repeat(16) + "\n")
+   })
+   const r = await gateWrite(root, "src/app.js")
+   rec("D4-8 real assert: AWS key in wave scope -> BLOCK", Boolean(r.block) && /secret scan|credential-looking|AKIA/i.test(r.block), (r.block || "NO BLOCK").slice(0, 140))
+@@ -242,6 +247,19 @@ function realFixture(name, mutate) {
+     Boolean(r3.block) && /secret scan|credential-looking/i.test(r3.block), (r3.block || "NO BLOCK — STALE GREEN").slice(0, 140))
+ }
+ 
++// ---------- D5-10: path-count explosion is bounded, not a timeout/OOM ----------
++{
++  const root = realFixture("path-flood", () => {})
++  mkdirSync(path.join(root, "scratch"), { recursive: true })
++  for (let i = 0; i < 2500; i++) writeFileSync(path.join(root, "scratch", `f${i}.txt`), "x\n")
++  const t0 = Date.now()
++  const r = await gateWrite(root, "src/after-flood.js")
++  const ms = Date.now() - t0
++  rec("D5-10 2,500 untracked files -> bounded digest + repo-hygiene BLOCK",
++    Boolean(r.block) && /repo-hygiene|untracked/i.test(r.block) && ms < 15000,
++    `ms=${ms} ${(r.block || "NO BLOCK").slice(0, 160)}`)
 +}
 +
-+Node.js v26.10.0
-diff --git a/tests/decisions.md b/tests/decisions.md
-index 44debde..a45b5c8 100644
---- a/tests/decisions.md
-+++ b/tests/decisions.md
-@@ -180,10 +180,24 @@ options: (a) 协议禁止（读 expected/暴力枚举=违规）+ 如实标注非
- chosen: (a)
- why: 这是模型对自身的**行为探针**（与 token 探针同语义：随机 token 防记忆、明文禁令防自查）；对抗者不买账的场景本就不承诺防护，token 探针同样可被读 expected 绕过。(b) 只是把 20 次提到数百次——有限域都可枚举，防不住诚意绕过的 agent；(c) 失败模式更脆（位置类报告难校验）。
- revisit-if: 出现真实"探针洗绿"案例（记录到 memory/ 的反面模式）→ 再评估 (c) 或引入 attempt 计数
+ // ---------- D3: evidence-path exemption is traversal/symlink-safe ----------
  
- ## D-ctxa-1 | 2026-10-14 | ZERO
- trigger: I1 — 「硬上下文压缩机制」指代与「先评估，不修改」边界：评估完停手，还是评估后直接实施改进
- options: (a) 保守：评估对象=压缩边界机制全链（gate 插件 wave21/24 投递 + §3.3/§A7.15 工件链 + opencode 压缩触发），交付=只读报告+证据；实施另开 CODE 波 (b) 宽解：评估后直接实施压缩改造
- chosen: (a)
- why: 用户明文「先评估，不修改」；改进属行为语义改动（替换压缩 prompt / 改写摘要文本），须独立 CODE 波 + COV-9 自身基线 + hook 顺序探针 + 真机压缩 A/B（报告 §5.2 已给推荐序）
- revisit-if: 用户认可报告并要求实施（如「按建议做/开始改」）→ 新任务按 CODE/C2 路由（含自身基线）
-+
-+## D-itr-1 | 2026-10-14 | ZERO + D-5 边界裁定（identical-tool-run 检测器）
-+trigger: 会话实报 ~450 次相同 `weave-connector_ssh_shell_open [profile=newsrv, name=p01c, record=true]` 连发未被任何探针/hook 拦截；§2 Step 0.2 需 ≥2 方案
-+options: (a) tool 通道尾随同参连发检测器（指纹 (tool, canonical deep key-sort args)，distinct pid 计数，≥4 → 复用 maybeGuardCheck 软干预）(b) turn 级同工具调用次数天花板（deer-flow 频率层）(c) 宿主侧 pre-execute 硬 block（grain storm.rs 形态）
-+chosen: (a)
-+why: deepseek-harness repeat-tool-reminder 的 chain key 即 (tool, canonical args)，advisory-only 是业界同型先例；(b) 会误伤合法批量 read/audit（阈值只能放极高，收益存疑）——记残留不入本波；(c) 阻断合法轮询且需扩 gate 插件覆盖面，违反误报偏置。**D-5 边界澄清：D-5 拒绝的是「折叠相同观测进 noop-bash 计数」，本检测器只数 distinct part id（重观测 pid 去重、永不折叠），与 D-5 正交**——deepseek `echo "direct"` ×6 类事故（相同调用连发）本就是 incident 类，身份重复检测正是其补集
-+revisit-if: 实报变参高频循环（同一工具大量不同参数）漏检 → 评估第二层（turn 级工具频率天花板）；或合法轮询实受 nudge 干扰 → 抬 IDENTICAL_RUN_MIN / 加 exclude 配置
-+
-+## D-itr-2 | 2026-10-14 | COV-9 基线既存失败按范围隔离
-+trigger: `bash script/linux/project_build.sh` 基线：audit_selftest 225/0 + mutation_sweep 41/0 全绿，但 plugin_compat_test.mjs 有 9 项 gate-v1 既存失败（C1/C3/C5/C5d/C5e/C5f/C5h/C5i/C5j）+ C5k 处 cue-stats.json ENOENT 确定性崩溃（阻断 E-audit 段）
-+options: (a) 顺手修 gate 插件/fixture (b) 按范围隔离 ADR 继续 (c) 停等用户
-+chosen: (b)
-+why: clean HEAD 261964b 复现，全部位于 vibeweaver-gate.js/plugin_compat 的 gate-v1 面，与本波触碰面（audit-core/audit.js/audit_selftest/docs）零交集；D-lg-1/D-mimo-3 同类先例；结束时以 fail-set 相等性证零回归（已证：9 项逐条相等）
-+revisit-if: 本波最终树 fail-set 扩大或 gate-v1 簇需要清偿时 → 独立 gate 修复波（C5k crash 是该波首刀）
+ {
+diff --git a/tests/test_assert_groups.py b/tests/test_assert_groups.py
+index 3385f53..a9d029d 100644
+--- a/tests/test_assert_groups.py
++++ b/tests/test_assert_groups.py
+@@ -12,6 +12,7 @@ import shutil
+ import subprocess
+ import sys
+ import tempfile
++import time
+ 
+ REPO = pathlib.Path(__file__).resolve().parent.parent
+ CANON = REPO / "scripts" / "assert_artifacts.py"
+@@ -42,6 +43,9 @@ class Fx:
+             p.write_text("#!/bin/sh\nexit 0\n")
+             p.chmod(0o755)
+         (d / "tests").mkdir()
++        (d / ".gitignore").write_text(
++            ".DS_Store\n__pycache__/\n*.pyc\n.venv/\nvenv/\nnode_modules/\n"
++            ".pnpm-store/\ndist/\nbuild/\n.env\n")
+         shutil.copy(CANON, d / "tests" / "assert_artifacts.py")
+         (d / "tests" / "acceptance.md").write_text("> cap=5  stall=3×\n1. ok\n")
+         (d / "tests" / "verification_log.md").write_text(
+@@ -481,6 +485,41 @@ def main():
+     rec("S22 C3b/BL-13: first seal + baseline deletion cannot silently re-baseline",
+         ok22a and ok22 and ok22b, f"first-refused={ok22a} del-refused={ok22} licensed-seal={ok22b}")
+ 
++    # S23 — repo hygiene (COV-9 preflight / group 21): a tracked vendor
++    # path is a hard failure even when `.gitignore` covers it.
++    fx = Fx()
++    fx.write("node_modules/pkg/index.js", "module.exports = 1\n")
++    fx.sh("git", "add", "-f", "node_modules/pkg/index.js")
++    fx.commit("track a dependency tree")
++    r = fx.assert_run()
++    ok23 = r.returncode == 1 and "repo-hygiene" in r.stdout and "node_modules" in r.stdout
++    rec("S23 repo-hygiene: tracked node_modules FAILS",
++        ok23, (r.stdout.strip().splitlines() or ["no output"])[0][:120])
++
++    # S24 — a git repo without `.gitignore` is RED before the baseline
++    # commit (the incident's starting condition).
++    fx = Fx()
++    (fx.d / ".gitignore").unlink()
++    fx.commit("remove .gitignore")
++    r = fx.assert_run()
++    ok24 = r.returncode == 1 and "repo-hygiene" in r.stdout and ".gitignore" in r.stdout
++    rec("S24 repo-hygiene: missing .gitignore FAILS",
++        ok24, (r.stdout.strip().splitlines() or ["no output"])[0][:120])
++
++    # S25 — the gate must fail fast on an untracked path explosion instead
++    # of walking/reading 2,001 files.
++    fx = Fx()
++    for i in range(2001):
++        fx.write(f"scratch/f{i}.txt", "x\n")
++    t0 = time.time()
++    r = fx.assert_run()
++    elapsed = time.time() - t0
++    ok25 = (r.returncode == 1 and "repo-hygiene" in r.stdout
++            and ("2001" in r.stdout or "untracked" in r.stdout)
++            and elapsed < 30)
++    rec("S25 repo-hygiene: >2,000 untracked files FAILS fast (no full scan)",
++        ok25, f"elapsed={elapsed:.1f}s rc={r.returncode}")
++
+     fails = [n for n, ok, _ in RESULTS if not ok]
+     print(f"\n=== {len(RESULTS) - len(fails)}/{len(RESULTS)} pass" +
+           (f" — FAILED: {', '.join(fails)}" if fails else " ==="))
+diff --git a/tests/test_baseline.json b/tests/test_baseline.json
+index 88c9191..59c5c30 100644
+--- a/tests/test_baseline.json
++++ b/tests/test_baseline.json
+@@ -1,10 +1,10 @@
+ {
+  "tests/assert_artifacts_system_backup_20261002.py": "d3134dc075725538b1f378524c91494785300ac037d20dc0a2074de8be412216",
+- "tests/gate_failclosed_test.mjs": "40da5ac1beb2a0951ed39983bf01d0a759f8b6ccb97803b2382a9f1396fe6594",
++ "tests/gate_failclosed_test.mjs": "2bfb3ce129a16432b45dc98f1f17961b36a3e03ae4d3b89853f2bbb5bf18c1fe",
+  "tests/plugin_compat_test.mjs": "9cee3620234d8b253b33e9809f6b22d6bbfb86ba6c77b8db1950a709823b85f5",
+- "tests/test_assert_groups.py": "98645dcb81cf07e4cb7d2a95d2b660ba9a1e861305e13e90255d2430bbeac046",
++ "tests/test_assert_groups.py": "b0fea6a4bdcff053a60584dfdfa19ff817edd635603690f3059a35f02555b465",
+  "tests/test_backlog_check.py": "196effc5a80e3d5d28bfb72d94de9a48ccf0265b12f93cd917d9c5cde64c5aaf",
+- "tests/test_scan_secrets.py": "ab25812bea449a764d9e5c5adb167e67c04ad06c7c59a093cad2e5b9da9e9957",
++ "tests/test_scan_secrets.py": "2e0057a446e3d5edae60d77e9532f6fa0cd8c3c034ce978755f7fdb6b76ebb17",
+  "tests/test_vw_check.py": "0601421de0ff75261acc27231af204382f17dcc6c60f7a5e810b2caf37151340",
+  "tests/w6/control_matrix.py": "d56c48f100e4f72904b54d46af9469cee6e0a2d7fbf78bc93eddac016f6a589c",
+  "tests/w6/doc_lint.mjs": "c13dfd3c47bad73ecac7df3b1029c9455fd7353fb4ea01b312ebd08046c57c02",
+diff --git a/tests/test_scan_secrets.py b/tests/test_scan_secrets.py
+index c8739d7..89e3b4f 100644
+--- a/tests/test_scan_secrets.py
++++ b/tests/test_scan_secrets.py
+@@ -84,6 +84,39 @@ def main():
+     ok_env = r.returncode == 1 and ".env" in r.stdout and ".env.local" in r.stdout
+     rec("C3c `--all` finds keys in bare .env and .env.local", ok_env, r.stdout.strip()[:120].replace("\n", " | "))
+ 
++    # 3b) dependency/build caches are not source: a key-shaped string inside
++    # `.pnpm-store/` must not make `--all` dirty (the 45k-file incident path).
++    d2 = pathlib.Path(tempfile.mkdtemp(prefix="vwscan-store-"))
++    (d2 / ".pnpm-store" / "v11").mkdir(parents=True)
++    (d2 / ".pnpm-store" / "v11" / "leak.json").write_text(
++        '{"k":"' + "AKIA" + "0" * 16 + '"}\n')
++    (d2 / "src").mkdir()
++    (d2 / "src" / "app.py").write_text("x = 1\n")
++    r2 = run([sys.executable, str(SCAN), "--all", str(d2)], d2)
++    rec("C3c `--all` skips .pnpm-store (dependency cache, not source)",
++        r2.returncode == 0 and "clean" in r2.stdout,
++        r2.stdout.strip()[:120].replace("\n", " | "))
++
++    # 3c) git-aware scope: tracked + untracked non-ignored files are scanned;
++    # ignored caches are not. `git` is the allow-list, not a filesystem walk.
++    d3 = pathlib.Path(tempfile.mkdtemp(prefix="vwscan-git-"))
++    run(["git", "init", "-q"], d3)
++    run(["git", "config", "user.email", "scan@example.invalid"], d3)
++    run(["git", "config", "user.name", "scan"], d3)
++    (d3 / ".gitignore").write_text("node_modules/\n.pnpm-store/\n")
++    (d3 / "src").mkdir()
++    (d3 / "src" / "tracked.py").write_text('K = "' + "AKIA" + "0" * 16 + '"\n')
++    (d3 / "src" / "untracked.py").write_text('K = "' + "AKIA" + "1" * 16 + '"\n')
++    run(["git", "add", ".gitignore", "src/tracked.py"], d3)
++    run(["git", "commit", "-qm", "seed"], d3)
++    (d3 / ".pnpm-store").mkdir()
++    (d3 / ".pnpm-store" / "leak.json").write_text('K = "' + "AKIA" + "2" * 16 + '"\n')
++    r3 = run([sys.executable, str(SCAN), "--all", str(d3)], d3)
++    ok3 = (r3.returncode == 1 and "src/tracked.py" in r3.stdout
++           and "src/untracked.py" in r3.stdout and ".pnpm-store" not in r3.stdout)
++    rec("C3c `--all` git-aware: tracked + untracked scanned, ignored store skipped",
++        ok3, r3.stdout.strip()[:160].replace("\n", " | "))
++
+     # 4) group-14 rule alignment: the assert copy catches the same new shapes
+     #    (the two rule tables are distinct files — this pins behavioral parity)
+     fx = pathlib.Path(tempfile.mkdtemp(prefix="vwfx14-"))
 diff --git a/tests/verification_log.md b/tests/verification_log.md
-index 669bf35..8679822 100644
+index 4fec0d7..018befe 100644
 --- a/tests/verification_log.md
 +++ b/tests/verification_log.md
-@@ -676,10 +676,47 @@ GREEN3 evidence: 修复树 `node scripts/audit_selftest.mjs` → T24l 21/21 + T2
- - audit-evidence: gate 插件压缩边界钩子与 token 账（ctxa-e1: compactStateBundle@435 · compacting@656/context.push@662 · system.transform@668/push@676 · output.prompt=0 hits；gate sha256 ae06da96…）
- - audit-evidence: opencode 1.18.35 二进制 hook 面（ctxa-e2: text-end 无 summary 守卫地把 experimental.text.complete 返回 .text 持久化；compacting×2 · autocontinue×2）
- - audit-evidence: 插件/SDK 能力面（ctxa-e3: Hooks.tool?: ToolDefinition 注册口 @178；SDK session.messages "List messages for a session" @168）
- - audit-evidence: 会话持久层实测（ctxa-e4: opencode.db 含 message/part 表（session_id + JSON data）；event 表 %compact% 计数 = 0）
- - audit-evidence: 既有波交叉引用（ctxa-e5: w4 报告 P1「压缩摘要模板定制」点名未实施 · CHANGELOG wave21 三处投递 · w5 13 压风暴指标全为保留/投递 · 成本分化 B 9 压 vs C 5 压）
- - audit-evidence: 只读边界（ctxa-e6: 非散文路径 diff 为空；tests/gate_audit.md 为任务前既存脏文件，非本波写入）
- - audit-crosscheck: fresh-context 只读复核 F1–F5（scope: 5 项）——逐项重跑 PoC 后 5/5 与本文观察一致（task ses_ec5dc102fffeXryMSRW7uUz4SG；tests/ctxa-verify.md）
- - docs-drift: none (评估仅新增报告与过程工件；README/CHANGELOG 所述机制未被本波改变)
- - memory: project_context_compression_pi_vcc_eval.md 新增 + MEMORY.md 索引行
- - final-run: --final (--class DOC --existing) — pass=44/fail=0
-+
-+# Verification Log — 2026-10-14 loop-guard identical-tool-run wave
-+
-+- class: CODE — change set contains logic-bearing .js (detector + tool-channel wiring, control flow/state) per §V11.2 first-match
-+- Mode: AUTO · Lane: L · Verifier: direct read (non-web) · probe: n/a (Class CODE non-web runtime = node harness evidence)
-+- COV-9: `git add -A && git commit -m "backup: before changes"` → 261964b; `bash script/linux/project_build.sh` (existing runner) → audit_selftest fixture checks 225, failures 0 · mutation_sweep 41/0 — GREEN; `node tests/plugin_compat_test.mjs` PRE-EXISTING failures: gate-v1 C1/C3/C5/C5d/C5e/C5f/C5h/C5i/C5j + deterministic crash at C5k (`cue-stats.json` ENOENT, plugin_compat_test.mjs:430) which blocks the E-audit section — reproduced on clean HEAD 261964b, zero intersection with this wave's touch surface (audit-core/audit.js/audit_selftest/docs; vibeweaver-gate.js untouched) → quarantine by scope (AUTO), fail-set equality required at close.
-+- Baseline has 9 pre-existing failures → reported + logged to tests/baseline-itr-20261014.log + tests/baseline-compat-itr-20261014.log; proceed quarantined by scope (AUTO ADR D-itr-2)
-+- iter 1 FAIL (TDD RED): T32 23/23 new checks fail for the watched reason (`detector missing (RED)` / `abort=0 prompts=0`), pre-existing 225 checks stay green | diagnosis: the tool channel runs only `noopBashFinding` (breaks at `t.tool !== "bash"`), so a run of same-(tool,args) MCP calls yields no finding, no intervention, and COV-7 counters never advance | changed: scripts/audit_selftest.mjs (T32 block)
-+PASS  T32a a DIFFERENT session's same-signature fresh RED re-latches (no cross-session amnesty) — latched for ses_t32_b
-+PASS  T32b new-task release re-arms the teeth at the NEXT completion claim (same signature) — re-armed at new claim
-+FAIL  T32a 4 consecutive identical MCP calls (distinct pids) -> identical-tool-run finding — detector missing (RED)
-+FAIL  T32a pattern names tool + count + args preview — detector missing (RED)
-+FAIL  T32a 3 identical calls -> no finding (threshold 4) — detector missing (RED)
-+FAIL  T32b different tool interleaved -> no finding — detector missing (RED)
-+FAIL  T32b different args breaks the run -> no finding — detector missing (RED)
-+FAIL  T32c same pid re-observed 4x -> no finding (dedup) — detector missing (RED)
-+FAIL  T32c 2 distinct calls + re-observations -> no finding — detector missing (RED)
-+FAIL  T32d unknown-args entry cannot mask the run (skipped, 4 counted) — detector missing (RED)
-+FAIL  T32d unknown-args entries can never start a run — detector missing (RED)
-+FAIL  T32e truncated observations break the run — detector missing (RED)
-+FAIL  T32f toolIdentity canonicalizes key order (deep key-sort) — idA=missing idB=missing
-+FAIL  T32f mixed key-order args are ONE identity -> finding — detector missing (RED)
-+FAIL  T32g legacy {tool,name} fallback x4 -> finding — detector missing (RED)
-+FAIL  T32g bash {command} fallback x4 real command -> finding (noop-bash stays silent) — detector missing (RED)
-+FAIL  T32h minRun=2 fires on 2 identical calls — detector missing (RED)
-+FAIL  T32h default threshold constant >= 4 (polling FP bar) — detector missing (RED)
-+FAIL  T32i 4 identical MCP calls through adapter -> exactly one intervention — abort=0 prompts=0
-+FAIL  T32i corrective text names the loop kind + demands varied args/diagnosis or progress
-+FAIL  T32i corrective text carries the legal exits (vary · next step · completion-if-all-pass)
-+FAIL  T32i continued identical calls -> no thrash (still 1 intervention) — abort=0
-+FAIL  T32i status-only re-obs + real call leave budget/latch state sane — abort=0
-+FAIL  T32j episode 2 -> 2nd intervention (budget 2) — abort=0
-+FAIL  T32j episode 3 beyond budget -> log-only, no abort — abort=0 budgetLog=false
-+PASS  T32k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
-+(RED evidence excerpt — full run above, 23 new FAILs named 'detector missing (RED)'/'abort=0')
-+- iter 2 PASS: GREEN — `identicalToolRunFinding`/`toolIdentity`/`canonicalJson` in scripts/vibeweaver-audit-core.js (trailing distinct-pid run · canonical deep key-sort identity · unknown-skip · truncated-break) + recorder args capture in both observation paths + tool-channel wiring `noopBashFinding || identicalToolRunFinding` (config `loopGuardIdenticalRunMin`) + `identical-tool-run` branch in loopRecoveryText; audit_selftest 249/0 (24 new T32 checks GREEN incl. the F7-style stall-declaration contract), mutation_sweep 41/0, plugin_compat fail-set EQUAL to baseline (9 gate-v1 pre-existing, no growth) | diagnosis: n/a | changed: scripts/vibeweaver-audit-core.js, vibeweaver-audit.js, scripts/audit_selftest.mjs
-+- iter 3 PASS: red lines + delivery sync — TESTING_PROTOCOLS §A4.1 "Repetition ≠ progress (binding)" + §A4.10 `identical-tool-run` stall signal (interrupt = stall declaration) · SKILL.md state-transition sentence names both loop-guard findings (48994B < 49000 cap) · decisions D-itr-1 (D-5 boundary: distinct-pid counting, no collapsing) + D-itr-2 (COV-9 quarantine) · memory fix_loopguard_identical_tool_run.md + MEMORY.md index; delivery copies synced + cmp clean: vibeweaver-audit.js (plugins + skills install) · vibeweaver-audit-core.js (skills install) · SKILL.md/TESTING_PROTOCOLS.md (skills install) | diagnosis: n/a | changed: TESTING_PROTOCOLS.md, SKILL.md, tests/decisions.md, memory/*, system install copies
-diff --git a/tests/working_note.md b/tests/working_note.md
-new file mode 100644
-index 0000000..33a402c
---- /dev/null
-+++ b/tests/working_note.md
-@@ -0,0 +1,9 @@
-+# working note — loop-guard identical-tool-run (2026-10-14)
-+
-+- Mode: AUTO · Lane: L · Class: CODE · Verifier: direct read (non-web)
-+- Goal: close tool-channel blind spot — same (tool, args) repeated N times (MCP included), 450× ssh_shell_open incident class. Detector `identicalToolRunFinding` in audit-core + tool-channel wiring in vibeweaver-audit.js + red-line sync (TESTING_PROTOCOLS §A4.10 · SKILL.md · decisions.md · memory).
-+- Design: trailing consecutive run, fingerprint = tool + canonical deep key-sort JSON args (deepseek repeat-tool-reminder chain key). Distinct pid = distinct call (D-5 safe — no collapsing). Threshold IDENTICAL_RUN_MIN=4 (=NOOP_RUN_MIN), config override `loopGuardIdenticalRunMin`. Unknown-args skip (R1#4 shape), truncated breaks (F10 shape).
-+- Baseline: backup commit 261964b. audit_selftest 225/0 · mutation_sweep 41/0 GREEN. plugin_compat_test pre-existing gate-v1 failures (C1/C3/C5*/C5k ENOENT crash) — quarantined by scope (ADR D-itr-2), fail-set must stay equal; E-audit section is blocked by that crash at baseline too.
-+- Plan: docs/PLAN_loopguard_identical_run.md (Tasks 1-5, Consistency Hub).
-+- State: RED phase (Task 1 T30 unit checks) — in progress.
-+- Cap/stall: 0/0. Next: write T30a-T30k into audit_selftest.mjs, run, watch RED.
+@@ -817,3 +817,18 @@ PASS  T32k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
+ - A4.9 round-1 (explore, independent): 1 Critical (core safeRead 生产路径未封 + T43 钉死导出) + 2 Important (6 处裸 readFileSync) + 1 Minor (TOCTOU) — 全修：fd 有界读统一（open→fstat→read 同 fd，64MB）+ 生产 safeRead 委托 safeReadBounded + 裸读清零
+ - A4.9 round-2 re-review (explore, independent): CLOSED — 仅存 fd 有界 helper 内 readFileSync；core:74-79 委托确认
+ - final-run: --existing --final — pass=60/fail=0
++
++## Task: repo hygiene + bounded gate + stop-guard | 2026-10-18 | Mode: AUTO | Lane: L | Class: CODE
++- class: CODE — basis: Node/Python validator logic + behavior-asserting tests (hygiene group, digest bound, stop-guard decision) + docs
++- working-note: created (tests/working_note.md — live ledger; distill+delete before final)
++- oracle: project-tests (audit_selftest/test_assert_groups/test_scan_secrets/gate_failclosed) + real git fixtures
++- verifier: direct read (non-web) — no browser-rendered output; evidence = executed harness logs
++- research: exa 402 → websearch SOTA (Claude Code Stop/goal hooks; LangChain PreCompletionChecklist 52.8→66.5; OpenAI Codex commentary/final phase; Anthropic feature_list.json; NLAH ablation; SWE-bench F2P/P2P; GitHub repo-size 1GB/50-100MiB); approaches A=new COV-14 vs B=fold into COV-9 + group 21 → B (SKILL 33B headroom, 13→14 blast radius, gate-line parser compatibility)
++- COV-9 baseline: `backup: before changes` → b164230; `bash script/linux/project_build.sh` → audit_selftest 336/0 (1 skipped calibration), mutation_sweep 41/0; plugin_compat 9 pre-existing failures + C5k ENOENT crash (fail-set ≡ baseline) → Baseline has 9 pre-existing failures; quarantined by scope — not caused by this wave
++- iter 1 FAIL: group 21 absent — S23 tracked node_modules PASS, S24 missing .gitignore PASS, S25 2,001 untracked PASS (elapsed 0.3s rc=0); scan_secrets --all scanned `.pnpm-store/v11/leak.json` (24/26); stopGuardDecision no-trigger → ignore (T27c11/c12/d6/e9); gate path-flood no block (D5-10) | diagnosis: no path-count ceiling + no repo-hygiene check + no positive on-disk stop predicate | changed: tests only (RED first)
++- test-change: tests/test_assert_groups.py — adds S23-S25 repo-hygiene cases and fixture .gitignore; no existing assertion weakened
++- test-change: tests/test_scan_secrets.py — adds .pnpm-store skip + git-aware --all cases; no existing rule weakened
++- test-change: tests/gate_failclosed_test.mjs — adds D5-10 path-flood bound + fixture .gitignore; no existing check weakened
++- iter 2 PASS: group 21 RED→GREEN (S23-S25 29/29; tracked vendor/missing .gitignore/>2k untracked all fail with repo-hygiene); scan_secrets 26/26 (`.pnpm-store` skipped, git-aware tracked+untracked scanned); gate 24/24 (D5-10 2,500 paths → 971ms bounded BLOCK; D5-9 nested-dir re-key preserved); audit_selftest 336/0 + mutation 41/0; plugin_compat 9 pre-existing + C5k crash (fail-set ≡ b164230 baseline) | diagnosis: n/a | changed: scripts/assert_artifacts.py, scripts/scan_secrets.py, scripts/vibeweaver-audit-core.js, vibeweaver-gate.js, vibeweaver-audit.js, tests/*, SKILL.md, COMPLETION_GATE.md, VERIFICATION_UPGRADES.md, REFERENCE.md, APPENDIX.md, ENGINEERING_STD.md
++- working-note: updated (RED/GREEN evidence, decisions D1-D5); will be distilled+deleted before final
++- oracle: project-tests (harness) + real git fixtures; self-tests (weak) not used as sole certifier
 diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
-index 74eb5c7..d54039b 100644
+index 35a0ce6..0a40eec 100644
 --- a/vibeweaver-audit.js
 +++ b/vibeweaver-audit.js
-@@ -373,20 +373,23 @@ function loopFinding(text) {
-       if (n >= LOOP_SHAPE_MIN) return { kind: "repeat", pattern: sLast.slice(0, 80) + ` ×${n} (counter run)` }
-     }
-   }
-   return null
- }
+@@ -1104,7 +1104,6 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+       }
+       let trigger = core.stopEuphemism(aTail)
+       if (!trigger && sess.usage && sess.usage.finish === "length") trigger = { kind: "truncation", match: "length" }
+-      if (!trigger) return
+       // whitelist — every leg scoped so history can never immunize the present:
+       // paused/Class-E only count when recorded DURING this session (review F5);
+       // the gate marker only counts in the SAME message as the claim (F4).
+@@ -1135,7 +1134,15 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+       const curBlock = typeof core.currentLogBlock === "function" ? core.currentLogBlock(safeRead(path.join(root, "tests", "verification_log.md"))) : ""
+       const waveComplete = /-[ \t]*final-run:[ \t]*--final\b/i.test(curBlock)
+       const taskActive = existsSync(path.join(root, "tests", "acceptance.md")) && sess.tools.length > 0 && !waveComplete
+-      const decision = core.stopGuardDecision({ trigger, taskActive, pausedState, classE, gateMarker, tailQuestion, userStop, telemetry: hasTelemetry })
++      // Positive predicate (§V12): a silent stop with an active task on disk
++      // and at least one write/edit this session is incomplete by evidence —
++      // no euphemism needed. Read-only/Q&A sessions stay exempt (no write).
++      const positiveIncomplete = !trigger && taskActive && !gateMarker && !tailQuestion
++        && !userStop && !pausedState && !classE
++        && sess.tools.some((t) => t && (t.tool === "write" || t.tool === "edit"))
++      if (!trigger && !positiveIncomplete) return
++      const effectiveTrigger = trigger || { kind: "incomplete", match: "no-final-run" }
++      const decision = core.stopGuardDecision({ trigger, positiveIncomplete, taskActive, pausedState, classE, gateMarker, tailQuestion, userStop, telemetry: hasTelemetry })
+       if (decision.action === "ignore") return
+       if (!sg.armed) return
+       sg.armed = false
+@@ -1145,12 +1152,12 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+       const canPrompt = typeof onStopPrompt === "function"
+       if (decision.action === "debt" || sg.interventions >= maxI || !canPrompt) {
+         const why = decision.action === "debt" ? decision.why : !canPrompt ? "no-prompt-channel" : "budget-exhausted"
+-        journalStopDebt(root, sessionID, trigger, why)
++        journalStopDebt(root, sessionID, effectiveTrigger, why)
+         void log({
+           service: "vibeweaver-stopguard",
+           level: "info",
+-          message: `false-stop episode (${trigger.kind}: ${String(trigger.match).slice(0, 60)}) — intervention budget exhausted (${maxI}/session/stop) or no prompt channel — journaled as stop-debt (${why})`,
+-          extra: { sessionID, trigger, why },
++          message: `false-stop episode (${effectiveTrigger.kind}: ${String(effectiveTrigger.match).slice(0, 60)}) — intervention budget exhausted (${maxI}/session/stop) or no prompt channel — journaled as stop-debt (${why})`,
++          extra: { sessionID, trigger: effectiveTrigger, why },
+         })
+         return
+       }
+@@ -1165,10 +1172,10 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
+       void log({
+         service: "vibeweaver-stopguard",
+         level: "warn",
+-        message: `false-stop detected (${trigger.kind}: ${String(trigger.match).slice(0, 60)}) — posting corrective prompt (${sg.interventions}/${maxI}/stop)`,
+-        extra: { sessionID, trigger, fillKnown: fillKnown ? fill : undefined },
++        message: `false-stop detected (${effectiveTrigger.kind}: ${String(effectiveTrigger.match).slice(0, 60)}) — posting corrective prompt (${sg.interventions}/${maxI}/stop)`,
++        extra: { sessionID, trigger: effectiveTrigger, fillKnown: fillKnown ? fill : undefined },
+       })
+-      const text = core.stopGuardPrompt({ kind: trigger.kind, fill, fillKnown })
++      const text = core.stopGuardPrompt({ kind: effectiveTrigger.kind, fill, fillKnown })
+       // identity exclusion (assistantCorpus) covers OUR injections — record
+       // stop-guard prompts the same way loop-guard prompts are recorded
+       if (!Array.isArray(sess.injectedPrompts)) sess.injectedPrompts = []
+diff --git a/vibeweaver-gate.js b/vibeweaver-gate.js
+index 5294712..4a2322c 100644
+--- a/vibeweaver-gate.js
++++ b/vibeweaver-gate.js
+@@ -1,4 +1,5 @@
+ import { execFile, execFileSync } from "node:child_process"
++import { createHash } from "node:crypto"
+ import { closeSync, existsSync, fstatSync, lstatSync, mkdirSync, openSync, readdirSync, readFileSync, readlinkSync, realpathSync, renameSync, statSync, writeFileSync } from "node:fs"
+ import path from "node:path"
  
- function loopRecoveryText(finding) {
-   if (finding && finding.kind === "noop-bash") {
-     return `[loop-guard] Your last tool calls degenerated into no-op echo/printf narration (${finding.pattern}) — echoing intent is NOT a tool call. STOP the echo loop. Do exactly ONE of: (1) emit the REAL tool call you kept announcing (e.g. Read/Edit — whatever your narration named) as an actual tool invocation — no echo markers, no narration; or (2) only if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table). BEFORE any completion output, append \`- stall: noop-bash echo narration — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by echoing again).`
-   }
-+  if (finding && finding.kind === "identical-tool-run") {
-+    return `[loop-guard] Your last tool calls degenerated into an identical-call loop (${finding.pattern}) — re-issuing the SAME tool call with the SAME arguments is not progress. STOP the repeats. Do exactly ONE of: (1) inspect the last result and re-issue the call with CHANGED arguments or a different tool, carrying a one-line diagnosis of why the previous attempt did not advance the task; or (2) if the repetition is legitimate polling, vary the polling arguments (cursor/timeout) or use an await/read form instead of re-issuing an identical call; or (3) proceed to the next real step of the task; or (4) only if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table). BEFORE any completion output, append \`- stall: identical-tool-run — <what you were trying to do>\` to tests/verification_log.md and count it in your [Convergence] stalls (TESTING_PROTOCOLS §A4.10 — this interrupt IS the stall declaration; do not resume by repeating the same call).`
+@@ -41,6 +42,15 @@ const STATE_FILE = "state.json"
+ const STALL_RUN = 3        // consecutive same-file ops before a stall is worth reporting
+ const MAX_OPS = 20         // history kept per project
+ const ASSERT_TIMEOUT_MS_DEFAULT = 15000
++// 2026-10-18 incident: a pnpm store committed by `git add -A` left 45k
++// untracked paths; the old recursive digest stat'ed them on every write and
++// the 15s assert timeout turned each write into GATE-BLOCKED. The digest is
++// a cache key, not a scan: bound paths/time and return a STABLE overflow key
++// (never `no-git`, which silently disabled the gate).
++const GIT_DIGEST_MAX_PATHS = 2000
++const GIT_DIGEST_MAX_MS = 1500
++const GIT_DIGEST_MAX_DEPTH = 12
++const GIT_DIGEST_MAX_BUFFER = 8 << 20
+ function assertTimeoutMs() {
+   const n = Number(process.env.VIBEWEAVER_ASSERT_TIMEOUT_MS)
+   return Number.isFinite(n) && n > 0 ? n : ASSERT_TIMEOUT_MS_DEFAULT
+@@ -108,52 +118,75 @@ function depFingerprint(root) {
+ // file or untracked .env would never re-run the secret scan). Digest = the
+ // porcelain status listing + a stat of every dirty/untracked path.
+ function gitDigest(root) {
++  let out
+   try {
+-    const out = execFileSync("git", ["status", "--porcelain"], { cwd: root, encoding: "utf8", timeout: 2000, stdio: ["ignore", "pipe", "pipe"] })
+-    const parts = [out]
+-    const statOne = (p, prefix, depth = 0) => {
+-      const abs = path.join(root, p)
+-      let s
+-      try {
+-        s = statSync(abs)
+-      } catch {
+-        parts.push(`${prefix}${p}:-`)
++    out = execFileSync("git", ["status", "--porcelain"], {
++      cwd: root,
++      encoding: "utf8",
++      timeout: 2000,
++      maxBuffer: GIT_DIGEST_MAX_BUFFER,
++      stdio: ["ignore", "pipe", "pipe"],
++    })
++  } catch (e) {
++    // ENOBUFS = the status list is huge; that is a HYGIENE red, not "no git".
++    // `no-git` is reserved for a missing repo/binary (the only legitimate
++    // reason to skip git surfaces).
++    if (e && e.code === "ENOBUFS") return "git-digest-overflow"
++    return "no-git"
 +  }
-   if (finding && finding.kind === "runaway") {
-     return `[loop-guard] RUNAWAY OUTPUT: ${finding.pattern} without a verified stop condition (the ceiling is the backstop bound — a repetition loop the shape detectors cannot see is indistinguishable from this; on hosts that supply no turn ids the bound is per-session). STOP emitting. Do exactly ONE of: (1) if every acceptance criterion is verified passing, emit the final completion output ([Verification Gate] + 8-column table) now — the evidence, not a re-narration; or (2) if work remains, emit ONE short status line naming the single next concrete step and continue with bounded output. Never re-narrate completed work.`
-   }
-   return `[loop-guard] Your output degenerated into meaningless repetition (${finding.kind}: ${finding.pattern}). STOP repeating. Reply with (1) the task you are solving in ONE line, (2) the single next concrete step, then continue normally — no sequences, no filler. If the task is actually complete, emit the final completion output instead.`
- }
- 
- // ---------- audit machine (shared by the v1 + v2 adapters) ----------
- 
- function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt, capabilities }) {
-   const { auditProject, buildReport, mergeReleaseLines } = core
-@@ -670,23 +673,30 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
-       if (typeof lg.armed !== "boolean") lg.armed = true
-       if (typeof lg.armedNoop !== "boolean") lg.armedNoop = true
-       if (typeof lg.armedReasoning !== "boolean") lg.armedReasoning = true
-       const toolChannel = channel === "tool"
-       const reasoningChannel = channel === "reasoning"
-       const chanSuffix = toolChannel ? "Noop" : reasoningChannel ? "Reasoning" : ""
-       const armedKey = "armed" + chanSuffix
-       const usedKey = "interventions" + chanSuffix
-       const fireKey = "fireMsgID" + chanSuffix
-       let finding = toolChannel
--        ? typeof core.noopBashFinding === "function"
--          ? core.noopBashFinding(sess.tools)
--          : null
-+        ? (typeof core.noopBashFinding === "function" ? core.noopBashFinding(sess.tools) : null) ||
-+          (typeof core.identicalToolRunFinding === "function"
-+            ? core.identicalToolRunFinding(
-+                sess.tools,
-+                (() => {
-+                  const n = Number(readConfig().loopGuardIdenticalRunMin)
-+                  return Number.isFinite(n) && n >= 2 ? n : undefined
-+                })()
-+              )
-+            : null)
-         : loopFinding(reasoningChannel ? sess.reasoning : sess.text)
-       // per-turn absolute ceiling (hermes #127234: periodic detectors can
-       // answer "not yet" forever for shapes they cannot see — the ceiling is
-       // the bound that makes runaway output finite). Synthesized once per
-       // 64KB growth window (turnCeilingAt advances at synthesis, so a blocked
-       // or budget-swallowed attempt does NOT burn the window — review I2;
-       // and hosts without messageIDs still fire — review I3) and routed
-       // through the same budget as organic findings; the shared marker keeps
-       // text/reasoning from double-firing one runaway turn.
-       if (
-@@ -971,48 +981,64 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
-         maybeGuardCheck(sessionID, "reasoning")
-       } else {
-         sess.text = capText(Object.values(sess.textParts).join("\n"))
-         maybeLoopCheck(sessionID)
++  const started = Date.now()
++  const parts = [out]
++  let seen = 0
++  let overflow = false
++  const overflowKey = () =>
++    "git-digest-overflow:" + createHash("sha1").update(out).digest("hex")
++  const statOne = (p, prefix, depth = 0) => {
++    if (overflow) return
++    if (seen++ >= GIT_DIGEST_MAX_PATHS || Date.now() - started > GIT_DIGEST_MAX_MS) {
++      overflow = true
++      return
++    }
++    const abs = path.join(root, p)
++    let s
++    try {
++      s = statSync(abs)
++    } catch {
++      parts.push(`${prefix}${p}:-`)
++      return
++    }
++    if (s.isDirectory()) {
++      // re-review R1: porcelain collapses fully-untracked dirs to `?? dir/`
++      // — content edits INSIDE the dir never move the dir mtime, so a small
++      // dir must still be walked. The global path/time budget above is the
++      // bound: a 45k-file tree returns a STABLE overflow key after 2k paths.
++      if (depth >= GIT_DIGEST_MAX_DEPTH) {
++        parts.push(`${prefix}${p}:…`)
+         return
        }
-     } else if (part.type === "tool" && part.tool) {
-       const st = part.state || {}
-       const t = { tool: part.tool, t: Date.now() }
-       noteMsg(sess, part.messageID)
-       if (typeof part.id === "string" && part.id) t.pid = part.id
--      const inp = st.input || {}
--      if (typeof inp.filePath === "string") t.filePath = inp.filePath
--      if (typeof inp.command === "string") {
--        t.command = inp.command.slice(0, IN_CAP)
--        if (inp.command.length > IN_CAP) t.truncated = true // truncation can forge a literal (F10)
-+      const inp = st.input && typeof st.input === "object" ? st.input : null
-+      if (inp) {
-+        if (typeof inp.filePath === "string") t.filePath = inp.filePath
-+        if (typeof inp.command === "string") {
-+          t.command = inp.command.slice(0, IN_CAP)
-+          if (inp.command.length > IN_CAP) t.truncated = true // truncation can forge a literal (F10)
-+        }
-+        if (typeof inp.name === "string") t.name = inp.name
-+        // canonical args identity (identical-tool-run): status-only
-+        // re-observations carry NO input and must never fabricate one
-+        const canon = typeof core.canonicalJson === "function" ? core.canonicalJson(inp) : JSON.stringify(inp)
-+        if (canon) {
-+          t.args = canon.length > IN_CAP ? canon.slice(0, IN_CAP) : canon
-+          if (canon.length > IN_CAP) t.truncated = true // truncation can forge identity (F10)
-+        }
+-      if (s.isDirectory()) {
+-        // re-review R1: porcelain collapses fully-untracked dirs to `?? dir/`
+-        // — content edits INSIDE the dir never move the dir mtime, yet group
+-        // 14 scans those files. Walk (bounded) and stat the entries. Depth
+-        // cap (2026-10-17 SIGTRAP hardening): the cache-key walk must never
+-        // recurse without a bound — PATH_MAX stops pathological trees in
+-        // practice, but the contract is the bound, not the OS.
+-        if (depth >= 24) {
+-          parts.push(`${prefix}${p}:…`)
+-          return
+-        }
+-        try {
+-          const entries = readdirSync(abs).sort().slice(0, 200)
+-          for (const e of entries) statOne(path.join(p, e), prefix, depth + 1)
+-        } catch {
+-          parts.push(`${prefix}${p}:~`)
++      try {
++        const entries = readdirSync(abs).sort()
++        for (const e of entries) {
++          if (overflow) break
++          statOne(path.join(p, e), prefix, depth + 1)
+         }
+-      } else {
+-        parts.push(`${prefix}${p}:${s.size}@${s.mtimeMs}`)
++      } catch {
++        parts.push(`${prefix}${p}:~`)
        }
--      if (typeof inp.name === "string") t.name = inp.name
-       if (part.tool === "bash" && typeof st.output === "string") t.output = st.output.slice(0, OUT_CAP)
-       sess.tools.push(t)
-       if (sess.tools.length > TOOL_CAP) sess.tools = sess.tools.slice(-TOOL_CAP)
--      if (part.tool === "skill" && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
-+      if (part.tool === "skill" && inp && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
-       maybeToolLoopCheck(sessionID)
++    } else {
++      parts.push(`${prefix}${p}:${s.size}@${s.mtimeMs}`)
      }
+-    for (const line of out.split("\n")) {
+-      const raw = line.slice(3).trim().replace(/^"|"$/g, "")
+-      if (!raw) continue
+-      const p = raw.includes("->") ? raw.split("->").pop().trim() : raw
+-      // harness state is not evidence — its churn (stall observer rewrites)
+-      // must not defeat the result cache (re-review R6)
+-      if (p === ".vibeweaver" || p.startsWith(".vibeweaver/")) continue
+-      statOne(p, "")
+-    }
+-    return parts.join("\n")
+-  } catch {
+-    return "no-git"
    }
++  for (const line of out.split("\n")) {
++    if (overflow) break
++    const raw = line.slice(3).trim().replace(/^"|"$/g, "")
++    if (!raw) continue
++    const p = raw.includes("->") ? raw.split("->").pop().trim() : raw
++    // harness state is not evidence — its churn (stall observer rewrites)
++    // must not defeat the result cache (re-review R6)
++    if (p === ".vibeweaver" || p.startsWith(".vibeweaver/")) continue
++    statOne(p, "")
++  }
++  return overflow ? overflowKey() : parts.join("\n")
+ }
  
-   // ---- v2 observation: tool hooks + session.* events ----
-   const observeToolStart = (sessionID, tool, input, messageID) => {
-     if (typeof sessionID !== "string" || !sessionID || typeof tool !== "string" || !tool) return
-     const sess = touchSession(sessionID)
-     noteMsg(sess, messageID)
-     const t = { tool, t: Date.now() }
-     const inp = input && typeof input === "object" ? input : {}
-     if (typeof inp.filePath === "string") t.filePath = inp.filePath
-     if (typeof inp.command === "string") {
-       t.command = inp.command.slice(0, IN_CAP)
-       if (inp.command.length > IN_CAP) t.truncated = true // truncation can forge a literal (F10)
+ function sizeOf(p) {
+@@ -226,7 +259,11 @@ function resolvePython() {
+       /* next */
      }
-     if (typeof inp.name === "string") t.name = inp.name
-+    // canonical args identity (identical-tool-run) — this path always
-+    // observes a real call, so even {} is a knowable identity
-+    const canon = typeof core.canonicalJson === "function" ? core.canonicalJson(inp) : JSON.stringify(inp)
-+    if (canon) {
-+      t.args = canon.length > IN_CAP ? canon.slice(0, IN_CAP) : canon
-+      if (canon.length > IN_CAP) t.truncated = true // truncation can forge identity (F10)
-+    }
-     sess.tools.push(t)
-     if (sess.tools.length > TOOL_CAP) sess.tools = sess.tools.slice(-TOOL_CAP)
-     if (tool === "skill" && typeof inp.name === "string" && inp.name.startsWith("vibeweaver")) sess.skillLoaded = true
-     maybeToolLoopCheck(sessionID)
    }
+-  return "python3"
++  // Fail-closed fallback identity: the FIRST unresolved probe returns this
++  // string; cache it too, or every later flag attempt passes `null` to
++  // execFile (TypeError instead of the intended ENOENT/block).
++  _pyExe = "python3"
++  return _pyExe
+ }
  
-   const observeToolEnd = (sessionID, tool, result) => {
-     if (tool !== "bash" || typeof sessionID !== "string" || !sessionID) return
-     // Tool.Result = { output?, content?: string | Content[], metadata? } —
-     // content is the model-visible channel; output is the structured value.
+ function runPython(script, flags, cwd) {
+```
diff --git a/tests/test_assert_groups.py b/tests/test_assert_groups.py
index a9d029d..9afb8a5 100644
--- a/tests/test_assert_groups.py
+++ b/tests/test_assert_groups.py
@@ -520,6 +520,61 @@ def main():
     rec("S25 repo-hygiene: >2,000 untracked files FAILS fast (no full scan)",
         ok25, f"elapsed={elapsed:.1f}s rc={r.returncode}")
 
+    # S26 — a global excludesFile is not repo protection: the gate must
+    # require the match to come from a COMMITTED .gitignore.
+    fx = Fx()
+    (fx.d / ".gitignore").write_text("")
+    (fx.d / "global-ignore").write_text("node_modules/\n")
+    fx.sh("git", "config", "core.excludesFile", str(fx.d / "global-ignore"))
+    fx.write("package.json", "{}\n")
+    fx.commit("empty local ignore + global exclude")
+    r = fx.assert_run()
+    ok26 = r.returncode == 1 and "repo-hygiene" in r.stdout and "node_modules" in r.stdout
+    rec("S26 repo-hygiene: global excludesFile does not satisfy committed .gitignore",
+        ok26, (r.stdout.strip().splitlines() or ["no output"])[0][:120])
+
+    # S27 — monorepo: frontend/package.json is covered by the root
+    # .gitignore; the probe must use the manifest directory, not root only.
+    fx = Fx()
+    fx.write("frontend/package.json", "{}\n")
+    fx.write("frontend/src/app.ts", "export const x = 1\n")
+    fx.commit("frontend manifest")
+    r = fx.assert_run()
+    ok27 = r.returncode == 0
+    rec("S27 repo-hygiene: monorepo frontend/package.json covered by root .gitignore",
+        ok27, (r.stdout + r.stderr).strip().splitlines()[-1][:120] if (r.stdout + r.stderr).strip() else "no output")
+
+    # S28 — an untracked .gitignore is local-only protection; collaborators
+    # and CI never receive it.
+    fx = Fx()
+    (fx.d / ".gitignore").unlink()
+    fx.commit("remove tracked ignore")
+    (fx.d / ".gitignore").write_text("node_modules/\n")
+    (fx.d / "package.json").write_text("{}\n")
+    r = fx.assert_run()
+    ok28 = r.returncode == 1 and "repo-hygiene" in r.stdout and "untracked" in r.stdout
+    rec("S28 repo-hygiene: untracked .gitignore FAILS (must be committed)",
+        ok28, (r.stdout.strip().splitlines() or ["no output"])[0][:120])
+
+    # S29 — `--final` checks the largest blob unconditionally (a 41 MiB
+    # incompressible blob is below the 1 GiB .git cap but still poisonous).
+    fx = Fx()
+    fx.write("assets/big.bin", "0" * (41 * 1024 * 1024))
+    fx.commit("large blob")
+    r = run([sys.executable, "tests/assert_artifacts.py", "--existing", "--final"], fx.d)
+    ok29 = r.returncode == 1 and "largest blob" in r.stdout and "40 MiB" in r.stdout
+    rec("S29 repo-hygiene: --final rejects a 41 MiB tracked blob",
+        ok29, (r.stdout.strip().splitlines() or ["no output"])[0][:120])
+
+    # S30 — an ignored `.env` is still scanned by group 14 (prevention is not
+    # a blindfold); the 45k-file incident must not turn into a secret leak.
+    fx = Fx()
+    (fx.d / ".env").write_text("AWS_ACCESS_KEY_ID=" + "AKIA" + "0" * 16 + "\n")
+    r = fx.assert_run()
+    ok30 = r.returncode == 1 and "secret scan" in r.stdout and ".env" in r.stdout
+    rec("S30 group 14 scans an ignored .env (not just untracked files)",
+        ok30, (r.stdout.strip().splitlines() or ["no output"])[0][:120])
+
     fails = [n for n, ok, _ in RESULTS if not ok]
     print(f"\n=== {len(RESULTS) - len(fails)}/{len(RESULTS)} pass" +
           (f" — FAILED: {', '.join(fails)}" if fails else " ==="))
diff --git a/tests/test_baseline.json b/tests/test_baseline.json
index 59c5c30..d9ca0b9 100644
--- a/tests/test_baseline.json
+++ b/tests/test_baseline.json
@@ -1,10 +1,10 @@
 {
  "tests/assert_artifacts_system_backup_20261002.py": "d3134dc075725538b1f378524c91494785300ac037d20dc0a2074de8be412216",
- "tests/gate_failclosed_test.mjs": "2bfb3ce129a16432b45dc98f1f17961b36a3e03ae4d3b89853f2bbb5bf18c1fe",
+ "tests/gate_failclosed_test.mjs": "e0aa976b6d032a14fad4564e764d860aae8ef4e70e9e4c7dc9cf8911a6eaa8c7",
  "tests/plugin_compat_test.mjs": "9cee3620234d8b253b33e9809f6b22d6bbfb86ba6c77b8db1950a709823b85f5",
- "tests/test_assert_groups.py": "b0fea6a4bdcff053a60584dfdfa19ff817edd635603690f3059a35f02555b465",
+ "tests/test_assert_groups.py": "93f6125adf227c9052fb2ea73c7ccabf86840385e720c4d5fc57e07217b56852",
  "tests/test_backlog_check.py": "196effc5a80e3d5d28bfb72d94de9a48ccf0265b12f93cd917d9c5cde64c5aaf",
- "tests/test_scan_secrets.py": "2e0057a446e3d5edae60d77e9532f6fa0cd8c3c034ce978755f7fdb6b76ebb17",
+ "tests/test_scan_secrets.py": "c96d4287be50415756095c03438ee098fe6ebc3dc2665f3ae93261ea67d7eb9f",
  "tests/test_vw_check.py": "0601421de0ff75261acc27231af204382f17dcc6c60f7a5e810b2caf37151340",
  "tests/w6/control_matrix.py": "d56c48f100e4f72904b54d46af9469cee6e0a2d7fbf78bc93eddac016f6a589c",
  "tests/w6/doc_lint.mjs": "c13dfd3c47bad73ecac7df3b1029c9455fd7353fb4ea01b312ebd08046c57c02",
diff --git a/tests/test_scan_secrets.py b/tests/test_scan_secrets.py
index 89e3b4f..894a0a2 100644
--- a/tests/test_scan_secrets.py
+++ b/tests/test_scan_secrets.py
@@ -117,6 +117,45 @@ def main():
     rec("C3c `--all` git-aware: tracked + untracked scanned, ignored store skipped",
         ok3, r3.stdout.strip()[:160].replace("\n", " | "))
 
+    # 3d) ignored `.env` must STILL be scanned: .gitignore is prevention, not
+    # a blindfold. This is the C1 regression fence.
+    d4 = pathlib.Path(tempfile.mkdtemp(prefix="vwscan-env-git-"))
+    run(["git", "init", "-q"], d4)
+    run(["git", "config", "user.email", "scan@example.invalid"], d4)
+    run(["git", "config", "user.name", "scan"], d4)
+    (d4 / ".gitignore").write_text(".env\nnode_modules/\n")
+    (d4 / ".env").write_text("AWS_ACCESS_KEY_ID=" + "AKIA" + "0" * 16 + "\n")
+    (d4 / "src").mkdir()
+    (d4 / "src" / "app.py").write_text("x = 1\n")
+    run(["git", "add", ".gitignore", "src/app.py"], d4)
+    run(["git", "commit", "-qm", "seed"], d4)
+    r4 = run([sys.executable, str(SCAN), "--all", str(d4)], d4)
+    rec("C3c `--all` still scans an ignored `.env` (prevention ≠ blindfold)",
+        r4.returncode == 1 and ".env" in r4.stdout,
+        r4.stdout.strip()[:160].replace("\n", " | "))
+
+    # 3e) a tracked file under `dist/` is source for this check; an ancestor
+    # directory name must not suppress it.
+    d5 = pathlib.Path(tempfile.mkdtemp(prefix="vwscan-dist-"))
+    run(["git", "init", "-q"], d5)
+    run(["git", "config", "user.email", "scan@example.invalid"], d5)
+    run(["git", "config", "user.name", "scan"], d5)
+    (d5 / "dist").mkdir()
+    (d5 / "dist" / "bundle.js").write_text('K = "' + "AKIA" + "0" * 16 + '"\n')
+    (d5 / ".gitignore").write_text("node_modules/\n")
+    run(["git", "add", ".gitignore", "dist/bundle.js"], d5)
+    run(["git", "commit", "-qm", "seed"], d5)
+    r5 = run([sys.executable, str(SCAN), "--all", str(d5)], d5)
+    rec("C3c `--all` scans a tracked dist/ file (ancestor names are not scope)",
+        r5.returncode == 1 and "dist/bundle.js" in r5.stdout,
+        r5.stdout.strip()[:160].replace("\n", " | "))
+
+    # 3f) a bad diff revision is a scan error, not a clean repo.
+    r6 = run([sys.executable, str(SCAN), "--diff", "nosuchrev..HEAD"], d5)
+    rec("C3c bad diff revision exits 1 (never prints clean)",
+        r6.returncode == 1 and "git diff failed" in (r6.stderr + r6.stdout),
+        (r6.stderr or r6.stdout).strip()[:160].replace("\n", " | "))
+
     # 4) group-14 rule alignment: the assert copy catches the same new shapes
     #    (the two rule tables are distinct files — this pins behavioral parity)
     fx = pathlib.Path(tempfile.mkdtemp(prefix="vwfx14-"))
diff --git a/tests/verification_log.md b/tests/verification_log.md
index 018befe..40622a5 100644
--- a/tests/verification_log.md
+++ b/tests/verification_log.md
@@ -832,3 +832,8 @@ PASS  T32k VIBEWEAVER_LOOPGUARD=off -> identical-tool-run silent — abort=0
 - iter 2 PASS: group 21 RED→GREEN (S23-S25 29/29; tracked vendor/missing .gitignore/>2k untracked all fail with repo-hygiene); scan_secrets 26/26 (`.pnpm-store` skipped, git-aware tracked+untracked scanned); gate 24/24 (D5-10 2,500 paths → 971ms bounded BLOCK; D5-9 nested-dir re-key preserved); audit_selftest 336/0 + mutation 41/0; plugin_compat 9 pre-existing + C5k crash (fail-set ≡ b164230 baseline) | diagnosis: n/a | changed: scripts/assert_artifacts.py, scripts/scan_secrets.py, scripts/vibeweaver-audit-core.js, vibeweaver-gate.js, vibeweaver-audit.js, tests/*, SKILL.md, COMPLETION_GATE.md, VERIFICATION_UPGRADES.md, REFERENCE.md, APPENDIX.md, ENGINEERING_STD.md
 - working-note: updated (RED/GREEN evidence, decisions D1-D5); will be distilled+deleted before final
 - oracle: project-tests (harness) + real git fixtures; self-tests (weak) not used as sole certifier
+- iter 3 PASS: A4.9 dual adversarial review (2 fresh-context reviewers) found 2 Critical + 13 Important; fixed: scan_secrets/group-14 now scan ignored `.env`/keys/certs (C1), lossy digest never caches (depth/overflow/timeout), stop-guard is turn-scoped + error/abort fenced, incomplete prompt carries no fill accusation, currentLogBlock selects last iter-bearing block, group-21 fail-closed on git errors + committed-.gitignore + monorepo manifests + unconditional final blob, git_safe_commit path/total fix, marker list 22; tests 340/0 · 41/0 · 26/26 · 34/34 · 29/29; plugin_compat 9 pre-existing + C5k crash (fail-set ≡ baseline) | diagnosis: n/a | changed: scripts/assert_artifacts.py, scripts/scan_secrets.py, scripts/vibeweaver-audit-core.js, vibeweaver-audit.js, vibeweaver-gate.js, tests/*, SKILL.md, COMPLETION_GATE.md, APPENDIX.md, ENGINEERING_STD.md, REFERENCE.md, VERIFICATION_UPGRADES.md
+- test-change: tests/test_assert_groups.py — adds S26-S30 (global exclude, monorepo, untracked .gitignore, 41MiB blob, ignored .env); no existing assertion weakened
+- test-change: tests/test_scan_secrets.py — adds ignored-.env, tracked-dist, bad-diff cases; no existing rule weakened
+- test-change: tests/gate_failclosed_test.mjs — adds D5-11/D5-12 lossy-cache fences; no existing check weakened
+- working-note: updated (review round + residuals); distill+delete before final
diff --git a/vibeweaver-audit.js b/vibeweaver-audit.js
index 0a40eec..5cf7bd1 100644
--- a/vibeweaver-audit.js
+++ b/vibeweaver-audit.js
@@ -1132,14 +1132,19 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
           uText
         ) && !/((?:don't|do not|never)\s+(?:stop|cancel|quit)|不要停|别停|不能停)/i.test(uText)
       const curBlock = typeof core.currentLogBlock === "function" ? core.currentLogBlock(safeRead(path.join(root, "tests", "verification_log.md"))) : ""
-      const waveComplete = /-[ \t]*final-run:[ \t]*--final\b/i.test(curBlock)
+      const waveComplete = /-[ \t]*final-run:[ \t]*--final\b[^\n]*pass=\d+[ \t]*\/[ \t]*fail=0/i.test(curBlock)
       const taskActive = existsSync(path.join(root, "tests", "acceptance.md")) && sess.tools.length > 0 && !waveComplete
       // Positive predicate (§V12): a silent stop with an active task on disk
-      // and at least one write/edit this session is incomplete by evidence —
-      // no euphemism needed. Read-only/Q&A sessions stay exempt (no write).
+      // and a WRITE AFTER THE LAST USER MESSAGE is incomplete by evidence.
+      // The turn scoping is essential: a user asking "what changed?" after a
+      // partial edit must not be auto-resumed. A host error/abort fences the
+      // predicate until a later successful write.
+      const wroteAfterUser = Number.isFinite(sess.lastWriteAt)
+        && (!Number.isFinite(sess.lastUserAt) || sess.lastWriteAt > sess.lastUserAt)
+      const errorFence = Number.isFinite(sess.lastErrorAt)
+        && !(Number.isFinite(sess.lastWriteAt) && sess.lastWriteAt > sess.lastErrorAt)
       const positiveIncomplete = !trigger && taskActive && !gateMarker && !tailQuestion
-        && !userStop && !pausedState && !classE
-        && sess.tools.some((t) => t && (t.tool === "write" || t.tool === "edit"))
+        && !userStop && !pausedState && !classE && wroteAfterUser && !errorFence
       if (!trigger && !positiveIncomplete) return
       const effectiveTrigger = trigger || { kind: "incomplete", match: "no-final-run" }
       const decision = core.stopGuardDecision({ trigger, positiveIncomplete, taskActive, pausedState, classE, gateMarker, tailQuestion, userStop, telemetry: hasTelemetry })
@@ -1195,7 +1200,10 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
       sess.roles[info.id] = info.role
       const ids = Object.keys(sess.roles)
       if (ids.length > 400) delete sess.roles[ids[0]]
-      if (info.role === "user") sess.lastUserMid = info.id
+      if (info.role === "user") {
+        sess.lastUserMid = info.id
+        sess.lastUserAt = Date.now()
+      }
       if (info.role === "assistant") {
         // merge, never overwrite wholesale (review F7): a token-less or
         // finish-less field update must not zero the last real measurement.
@@ -1306,6 +1314,7 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     } else if (part.type === "tool" && part.tool) {
       const st = part.state || {}
       const t = { tool: part.tool, t: Date.now() }
+      if (part.tool === "write" || part.tool === "edit") sess.lastWriteAt = Date.now()
       noteMsg(sess, part.messageID)
       if (typeof part.id === "string" && part.id) t.pid = part.id
       // Re-observation of a call we already recorded (v1 re-emits the part on
@@ -1373,6 +1382,7 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     const sess = touchSession(sessionID)
     noteMsg(sess, messageID)
     const t = { tool, t: Date.now() }
+    if (tool === "write" || tool === "edit") sess.lastWriteAt = Date.now()
     if (typeof callID === "string" && callID) t.pid = callID
     // args identity only when input was ACTUALLY observed — a call observed
     // without input must never fabricate the `{}` identity (acceptance #4)
@@ -1510,6 +1520,13 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     if (typeof name === "string" && name.startsWith("vibeweaver")) sess.skillLoaded = true
   }
 
+  // Host error/abort: never auto-resume a turn the user just cancelled.
+  // A later successful write clears the error fence.
+  const observeError = (sessionID) => {
+    if (typeof sessionID !== "string" || !sessionID) return
+    touchSession(sessionID).lastErrorAt = Date.now()
+  }
+
   // RED-latch write gate (shared by both execute.before adapters).
   // Returns the block message to throw, or null.
   const beforeWrite = ({ tool, sessionID, filePath }) => {
@@ -1564,6 +1581,7 @@ function createAuditMachine({ directory, core, log, onDegenerate, onStopPrompt,
     observeTextDelta,
     observeFullContent,
     observeSkill,
+    observeError,
     beforeWrite,
     handleIdle,
   }
@@ -1640,6 +1658,8 @@ async function server({ client, directory }) {
         m.observePart(sessionID, props.part)
       } else if (event.type === "message.updated" && sessionID) {
         m.observeMessage(sessionID, props.info)
+      } else if (event.type === "session.error" && sessionID) {
+        m.observeError(sessionID)
       } else if (event.type === "session.idle" && sessionID) {
         await m.handleIdle(sessionID)
       }
@@ -1741,6 +1761,8 @@ async function setup(ctx) {
             m.observeFullContent(sessionID, data.messageID, data.content)
           } else if (event.type === "session.skill.activated" && sessionID) {
             m.observeSkill(sessionID, data.name)
+          } else if (event.type === "session.error" && sessionID) {
+            m.observeError(sessionID)
           } else if (event.type === "session.status" && sessionID && data.status && data.status.type === "idle") {
             await m.handleIdle(sessionID)
           }
diff --git a/vibeweaver-gate.js b/vibeweaver-gate.js
index 4a2322c..cb391dd 100644
--- a/vibeweaver-gate.js
+++ b/vibeweaver-gate.js
@@ -51,6 +51,9 @@ const GIT_DIGEST_MAX_PATHS = 2000
 const GIT_DIGEST_MAX_MS = 1500
 const GIT_DIGEST_MAX_DEPTH = 12
 const GIT_DIGEST_MAX_BUFFER = 8 << 20
+// A lossy digest MUST NOT feed the result cache: overflow/timeout/depth
+// truncation would otherwise freeze a green verdict while content changes.
+const LOSSY_DIGEST = new Set()
 function assertTimeoutMs() {
   const n = Number(process.env.VIBEWEAVER_ASSERT_TIMEOUT_MS)
   return Number.isFinite(n) && n > 0 ? n : ASSERT_TIMEOUT_MS_DEFAULT
@@ -128,18 +131,21 @@ function gitDigest(root) {
       stdio: ["ignore", "pipe", "pipe"],
     })
   } catch (e) {
-    // ENOBUFS = the status list is huge; that is a HYGIENE red, not "no git".
-    // `no-git` is reserved for a missing repo/binary (the only legitimate
-    // reason to skip git surfaces).
-    if (e && e.code === "ENOBUFS") return "git-digest-overflow"
-    return "no-git"
+    // Only a genuinely absent repo/binary is `no-git`; a timeout/overflow is
+    // a LOSSY digest and must never serve a cached verdict.
+    if (e && (e.code === "ENOENT" || e.status === 128)) return "no-git"
+    return lossyKey()
   }
+  LOSSY_DIGEST.delete(root)
   const started = Date.now()
   const parts = [out]
   let seen = 0
   let overflow = false
-  const overflowKey = () =>
-    "git-digest-overflow:" + createHash("sha1").update(out).digest("hex")
+  function lossyKey() {
+    LOSSY_DIGEST.add(root)
+    // Unique per call: forces a re-run and prevents a stale PASS cache hit.
+    return "git-digest-lossy:" + Date.now() + ":" + Math.random().toString(16).slice(2)
+  }
   const statOne = (p, prefix, depth = 0) => {
     if (overflow) return
     if (seen++ >= GIT_DIGEST_MAX_PATHS || Date.now() - started > GIT_DIGEST_MAX_MS) {
@@ -161,6 +167,7 @@ function gitDigest(root) {
       // bound: a 45k-file tree returns a STABLE overflow key after 2k paths.
       if (depth >= GIT_DIGEST_MAX_DEPTH) {
         parts.push(`${prefix}${p}:…`)
+        overflow = true
         return
       }
       try {
@@ -186,7 +193,7 @@ function gitDigest(root) {
     if (p === ".vibeweaver" || p.startsWith(".vibeweaver/")) continue
     statOne(p, "")
   }
-  return overflow ? overflowKey() : parts.join("\n")
+  return overflow ? lossyKey() : parts.join("\n")
 }
 
 function sizeOf(p) {
@@ -411,12 +418,15 @@ async function checkGate(root) {
   const assertsPath = path.join(root, "tests", "assert_artifacts.py")
   if (existsSync(assertsPath)) {
     const key = depFingerprint(root)
-    if (RESULT_CACHE.has(key)) return RESULT_CACHE.get(key) // may be null = cached PASS
+    const lossy = LOSSY_DIGEST.has(root)
+    if (!lossy && RESULT_CACHE.has(key)) return RESULT_CACHE.get(key) // may be null = cached PASS
     const r = await runAssert(root)
     let result
     if (r.ok) {
-      if (RESULT_CACHE.size >= RESULT_CACHE_MAX) RESULT_CACHE.clear()
-      RESULT_CACHE.set(key, null) // cache the CLEAN verdict (the note is out-of-band)
+      if (!lossy) {
+        if (RESULT_CACHE.size >= RESULT_CACHE_MAX) RESULT_CACHE.clear()
+        RESULT_CACHE.set(key, null) // cache the CLEAN verdict (the note is out-of-band)
+      }
       const flags = r.flags || ""
       if (flags && flags !== "(none)") {
         const noteKey = root + "|" + flags
@@ -437,8 +447,10 @@ async function checkGate(root) {
       const { blocking, warnings } = collectMessages(r.attempts)
       result = { blocking, warnings, attempts: r.attempts.map((a) => `[${a.flags}]`) }
     }
-    if (RESULT_CACHE.size >= RESULT_CACHE_MAX) RESULT_CACHE.clear()
-    RESULT_CACHE.set(key, result)
+    if (!lossy) {
+      if (RESULT_CACHE.size >= RESULT_CACHE_MAX) RESULT_CACHE.clear()
+      RESULT_CACHE.set(key, result)
+    }
     return result
   }
   const failures = inlineCheck(root)
```
