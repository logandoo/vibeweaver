[0m
> build · qwen3.8_27b
[0m→ [0mRead tests/w8/review_fix_package.md 
[0m→ [0mRead tests/w8/review.md 
> build · qwen3.8_27b
I've read both files. Now I need to verify the critical on-disk claims the review depends on (the whole original verdict was about "evidence on disk"), and check the fix diff for NEW breakage. Let me explore the actual state.
[0m→ [0mRead tests/w8/results.json 
[0m✱ [0mGlob "tests/w8/**" [90min . · 32 matches[0m
[0m✱ [0mGlob "suite/tasks/**/canonical/*" [90min /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval · 3 matches[0m
> build · qwen3.8_27b
`results.json` is on disk (bare=false/full=true, contaminated=false) and all three task `canonical/assert_artifacts.py` exist. Now the key risk in the fix diff: the sandbox denies `WS` (subpath) — I must confirm the agent's workdir isn't under that, or the full arm couldn't have written deliverables. Let me read the actual on-disk code and evidence.
[0m→ [0mRead /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/harness/runner_v2.py 
[0m→ [0mRead tests/w8/assert_w8.py 
> build · qwen3.8_27b
On-disk code confirms the path fix and shows the sandbox is scoped: the agent's `cwd` is a `tempfile.mkdtemp` dir (not under the denied `WS`/`ROOT`), so the OS-level `denY` on the answer surfaces doesn't block the agent's own workdir. Let me verify the remaining evidence (acceptance first-line, W8 peek flags, per-cell result/grade records, and W7 integrity) before rendering the verdict.
[0m→ [0mRead tests/w8/acceptance.md [90m[limit=3][0m
[0m→ [0mRead tests/w8/evidence_sandbox/peek_flags.json 
[0m→ [0mRead tests/w8/evidence_sandbox/result_compliance_pricing_tier__fn_latest__t2.json 
[0m→ [0mRead tests/w8/evidence_sandbox/grade_compliance_pricing_tier__fn_latest__t2.json 
[0m✱ [0mGlob "**/*" [90min tests/w7 · 22 matches[0m
> build · qwen3.8_27b
All evidence is consistent and on disk: acceptance line 1 correct, W7 files intact (checker §2/§6), W8 peek flags `flagged=[]`, the full-arm grade shows `pass=true`, `score=1.0`, `hook_assert_final=true`, `hidden_tail "3 passed"` (a real solution, canonical ran clean under `-S -I`), and the per-cell result records `wall_seconds` + `exit_code=0`. Let me confirm the baseline fail is genuine capability (not a crash) and that the calibration ran to completion.
[0m→ [0mRead tests/w8/ws_path_sandbox.txt 
[0m→ [0mRead tests/w8/calibration_sandbox.log 
[0m→ [0mRead tests/w8/evidence_sandbox/grade_compliance_pricing_tier__fn_baseline__t1.json 
> build · qwen3.8_27b
All verified. The calibration genuinely ran to completion (`calibration_sandbox.log` ends `ALL DONE`; t2 = 903 s exit 0), per-cell result/grade/log/peek-flag records are on disk and internally consistent, and the bare arm is an honest workflow-capability non-compliance (SDD/TDD/hook checks false, contaminated=false) — reversing the original "abandoned mid-sync / no record" gap.

# W8 re-review — scoped (C1/C2 + I3–6)

Sources: `tests/w8/review.md` (original **Not ready**) + `tests/w8/review_fix_package.md` (fixes/evidence); cross-checked against on-disk `assert_w8.py`, `results.json`, `evidence_sandbox/`, `calibration_sandbox.log`.

**Original findings — verdict**

| # | Finding (abridged) | Verdict | On disk now |
|---|---|---|---|
| C1 | Gate crashes `FileNotFoundError` — wrong `parents` level + wrong `EVAL` path | **ADDRESSED** | `assert_w8.py` → `ROOT = …parents[2]` (repo root), `EVAL = ROOT.parent / "vibeweaver-eval"`; all §1/§2/§5 refs resolve. Caveat: "#4 exits 0" is *code-inspected* — the `W8 CHECK PASS` line is not recorded. |
| C2 | Post-change calibration not persisted (no `results.json`, no W8 peek flags, t2 abandoned mid-sync) | **ADDRESSED** | `results.json` (bare=false, full=true, 0 contam); per-cell result/grade/log/`peek_flags.json` (`flagged=[]`, both runs); `calibration_sandbox.log` ends `ALL DONE` (t1 41 s, t2 903 s). |
| I3 | Deny set detection-grade, not enforcement-grade (no edit/write denies; obfuscated-shield shell bypass) | **ADDRESSED** (darwin) | Default-on `SANDBOX` = `sandbox-exec` `file-read*`+`file-write*` deny on ROOT/WS/dev-repo/installed-skills → OS-authority enforcement, not matchable. Plus edit/write + `external_directory:*` denies. *macOS-only* — see NEW N2. |
| I4 | "Synthetic tests prove the rules" tautological; no logged deny decision; no false-block counter-test | **ADDRESSED** | Two new deny tests; permission probe logs **DENY** (abs + symlink) and **OK** (staged self-skill) — actual decision + no false-free. |
| I5 | Symlink edge unproven (relative-through-in-workdir-symlink) | **ADDRESSED** | Probe: abs → DENIED; in-run relative symlink → DENIED; staged skill → readable. (OS canonicalizer layer closes this.) |
| I6 | Pin migrated 1 of 3 compliance tasks; others still installed-path + old sha + `families.py` sha-skip on non-relative | **ADDRESSED** | All 3 `task.json` relative + shared sha; single canonical regime; no installed-skill skew under `-S -I`. |

**NEW breakage in the fix diff (diff-only, severity: no blockers)**

- **N1 (minor) — sandbox re-scopes every `run_cell` on darwin, not just compliance.** `agent_command()` now wraps all 8 families' agents in `sandbox-exec`; only `compliance_pricing_tier` was re-kalibrated under it. Not observed at W8 (agent lives in a `mkdtemp` workdir, outside all denied subpaths), but a cell that legitimately touched a denied surface (dev repo / installed-skills) would now regate instead of solve across the *other* 7 un-revalidated families.
- **N2 (minor) — OS-canonicalizer layer is darwin-only.** `SANDBOX` guards on `sys.platform=="darwin"`/`shutil.which("sandbox-exec")`; on Linux I3 reverts to the pre-fix detection-grade chain, so the I3 fix is only complete above macOS.
- **N3 (minor) — behavioral deny evidence is a one-off probe, not a repeatable self-test.** The static deny tests are still string-existence; the "actual deny decision" proof (I4) is the probe log, attributable to the sandbox rather than isolated to permission-copper. No independent non-darwin regression guard (pairs with N2).
- **N4 (minor, outside C/I 1–6 scope) — token usage still absent / not `na`.** Per-cell records carry `wall_seconds` (903 s / 41 s) but no token field and no `na` declaration → acceptance #7 "recorded or na" still unbanked.

**Assessment: `ready-with-fixes`**

All six findings (C1/C2 + I3–6) are addressed with on-disk, internally-consistent evidence; nothing is blocking. To bank to `ready` (no design change — confirmatory record only): (a) run `assert_w8.py` once and record the `W8 CHECK PASS: N/N` + `exit 0` line (acceptance #4 — the one non-recorded input that closes the Critical-1 trajectory); (b) optionally mark token usage `na` (acceptance #7). N1–N3 are out-wave / platform-scoping monitoring items, not blockers for this cell.
