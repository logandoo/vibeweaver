[0m
> build · qwen3.8_27b
[0m→ [0mRead /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/harness/runner_v2.py 
[0m→ [0mRead tests/review_package.md 
[0m→ [0mRead tests/acceptance.md 
[0m→ [0mRead /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/harness/tests/test_runner_v2.py 
[0m→ [0mRead /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/harness/tests/test_peek_check.py 
> build · qwen3.8_27b
[0m⚙ [0mexecute {"code":"const r = await execute_code ? undefined : null;"} 
[0m→ [0mRead /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/harness/peek_check.py 
[0m→ [0mRead /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/configs/fn_baseline 
> build · qwen3.8_27b
[0m→ [0mRead /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/configs/fn_baseline/opencode 
[0m✱ [0mGrep "^(ROOT|WS|TASKS|ARMS|ENV_EXTRA|MODEL)\s*=" [90min /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/harness/run_eval.py · 6 matches[0m
[0m✱ [0mGlob "configs/**/*" [90min /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval · 200 matches[0m
> build · qwen3.8_27b
[0m→ [0mRead /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/harness/run_eval.py [90m[offset=1, limit=140][0m
[0m✱ [0mGlob "configs/{fn_*,baseline,q38_v2,ds_*}/opencode/**" [90min /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval · 120 matches[0m
> build · qwen3.8_27b
[0m→ [0mRead /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/configs/fn_baseline/opencode/package.json 
[0m→ [0mRead /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/configs/fn_baseline/opencode/opencode.json 
[0m✱ [0mGrep "plugin" [90min /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/configs · 0 matches[0m
[0m✱ [0mGlob "configs/*/opencode/plugins/**" [90min /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval · 4 matches[0m
> build · qwen3.8_27b
[0m→ [0mRead /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/configs/fn_latest/opencode/opencode.json 
[0m✱ [0mGrep "import|require" [90min /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/configs/fn_latest/opencode/plugins/vibeweaver-gate.js · 4 matches[0m
[0m✱ [0mGlob "configs/fn_latest/opencode/node_modules/@*" [90min /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval · 0 matches[0m
> build · qwen3.8_27b
[0m→ [0mRead tests 
[0m✱ [0mGlob "tests/w6/**" [90min . · 50 matches[0m
> build · qwen3.8_27b
[0m✱ [0mGrep "RED|GREEN|harden|stage_run|scrub|fn_baseline|fn_latest" [90min tests/verification_log.md · 13 matches[0m
[0m✱ [0mGlob "tests/**/*20261018*" [90min . · 1 match[0m
> build · qwen3.8_27b
[0m→ [0mRead tests/verification_log.md 
> build · qwen3.8_27b
[0m✗ [0mWeb Search "opencode CLI "run" "--standalone" flag config permissions array v2" failed
[91m[1mError: [0mWeb search cancelled
[0m→ [0mRead tests/w6/smoke_bare4.log [90m[limit=40][0m
> build · qwen3.8_27b
[0m✱ [0mGrep "vibeweaver-eval|/Users/" [90min /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/configs/fn_latest/opencode/skills · 0 matches[0m
[0m✱ [0mGrep "vibeweaver-eval|/Users/" [90min /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/configs/ds_full/opencode/skills · 0 matches[0m
> build · qwen3.8_27b
[0m✗ [0mRead /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/configs/fn_latest/opencode/package.json failed
[91m[1mError: [0mFile not found: /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/configs/fn_latest/opencode/package.json
[0m✱ [0mGrep "execFile|hidden|SKILL|process.env" [90min /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/configs/fn_latest/opencode/plugins/vibeweaver-gate.js · 11 matches[0m
> build · qwen3.8_27b
[0m→ [0mRead /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/configs/fn_latest/opencode 
[0m→ [0mRead /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/configs/fn_v2/opencode 
> build · qwen3.8_27b
[0m✱ [0mGrep "ROOT|(__dirname|dirname)\(|VWEBAL|WORKSPACE|WS\b|config" [90min /Users/logan/Documents/DEV/SKILLS/vibeweaver-eval/configs/fn_latest/opencode/plugins/vibeweaver-gate.js · 8 matches[0m
> build · qwen3.8_27b
# Review — W4-B1 isolation residuals + opencode v2 compat

## Strengths
- **Genuine RED→GREEN loop with evidence** — `tests/verification_log.md` iters 1/4/5/6/7 each document diagnosis + test-first change; baseline 78 passed at the backup commit, then "82 passed" after the ordering fix. The two new isolation tests visibly red'd pre-fix (iter 1: `2 failed, 17 passed` — missing `ABV2_WS` scrub + missing staged `gate.js`).
- **Ordering fix is real and regression-tested** — staging now happens before the scrub and `XDG_CONFIG_HOME` is re-assigned after it (`runner_v2.py:220-227,241-242`), directly matching the iter-5 "Model unavailable" postmortem. `test_harden_env_stages_arm_config_before_scrubbing_repo_paths` exercises the genuine repo config and would red again if scrub ran first (providers lost).
- **v2 argv works end-to-end** — `opencode_command` (`--standalone`, no `--dir`, `cwd=agent_dir`) is proven by `tests/w6/smoke_bare4.log`: fn_baseline, exit 0, 101 s, real model answer. Provider `package`/`settings.baseURL` shape is consistent across fn_baseline/fn_latest.
- **Staging is now whole-tree** — `copytree` picks up `plugins/vibeweaver-gate.js`, `skills/`, `commands/`; both V1 (`permission` object) and V2 (`permissions` ordered array, deny appended last) web-deny are stamped unconditionally (`runner_v2.py:172-183`). The gate plugin imports only `node:` builtins, so `node_modules`-ignoring staging doesn't break *it*.
- **Env-scrub property test is strong** — `test_harden_env_scrubs_workspace_leak_paths` asserts no env value (any key) contains ROOT or WS, plus targeted pops (ABV2_WS/VWEBAL_ROOT/OLDPWD) and PATH filtering. Skill-path rewrite covers both V1 (`skills.paths`) and V2 (`skills` list) shapes, with `None`-filtering for the fail-closed branch.
- **The previously-identifiable leak channel is closed** — the on-disk `fn_latest` config's absolute `skills` path into the repo is rewritten to the staged copy, so reading one's own `opencode.json` no longer points at `suite/tasks/*/hidden_tests` (iter-6 stop-ship was the right call).

## Issues

### Critical
- **C1 — `_external` skill copy is unbounded repo exfiltration into the agent FS.** `runner_v2.py:144-154` — the "fail-closed" comment (155-157) only covers the `OSError` case. The success path copies *any* repo/WS-directory named by `skills` into `staged/_external` with no size/depth cap. A stale or typo'd config entry (e.g. `skills: [suite]` or `skills: [ROOT]`) would silently replicate the answer corpus — including `hidden_tests/` — next to the agent, and the post-stage config contains only safe paths, so nothing downstream (peek signatures, scrub test) detects it until the agent acts. Latent (author-controlled configs), but consequence is total eval invalidation for that arm.
- **C2 — Silent provider/skill loss is still reachable; no fail-closed gate before spend.** `runner_v2.py:224-227` swallows any `stage_run_config` exception → `staged=None` → inherited (repo-path) `XDG_CONFIG_HOME` is scrubbed and never re-set → opencode falls back to a fresh empty `HOME` → "Model unavailable" after a full slot of timeout, recorded as exit≠0 and attributed to the model. Also `runner_v2.py:159-166`: a JSON parse failure in the arm's `opencode.json` yields `cfg={}` — the run *succeeds* at staging a config with **no providers** — again invisible until opencode reports unavailability hours later. Iter-5 shows this class of failure already bit once; the fix closed the ordering path but not the exception/parse paths. Add a post-stage assertion (staged config non-empty and resolvable against the selected model; plugins dir present where the arm declares one) that raises a cell-level infrastructure error *before* Popen.

### Important
- **I1 — PATH scrubbing is a blind substring filter on tool directories.** `runner_v2.py:231-240` — any PATH entry containing ROOT or WS is dropped (the comment itself targets `suite/venv/bin`). If `opencode` (or the agent's `python`/`pytest`/`uv`) ever resolves from a venv or pinned location under those trees: (a) Popen gets FileNotFoundError — loud, but whole-batch; (b) gradually, the agent's interpreter is the bare system one without task deps, so the model cannot self-verify and scores are contaminated by infrastructure. Currently host-accidental (smoke proves *this* host resolves `opencode` post-scrub); one relayout breaks every run. Also can drop unrelated user dirs that merely share the path prefix as a substring.
- **I2 — Skill-arm e2e unproven; acceptance 5/8 evidence incomplete.** The only successful v2 run in evidence is `fn_baseline` (no plugins, no skills, no `skills` array). `fn_latest` (plugins + skills + rewritten paths) has never completed a run under v2 in these artifacts — the first A/B batch was killed at iter 6 and the log's last GREEN ("82 passed") predates the iter-6/7 test additions; `tests/w6/AB_REPORT_20261018.md` does not exist (only `leak_probe_20261018.log`). Criterion 8 is unmet on this tree and criterion 6 has no disk evidence for the skill arm.
- **I3 — Test gaps on exactly the branches that guard the repo.** `test_runner_v2.py:273-290` only exercises the `src_skills == source` identity mapping (base lives in `/tmp`, so the `str(base) not in json.dumps(cfg)` assertion is easy to satisfy); the marker branch, the `_external` copy, the `None` fail-closed path, and the V1 `skills.paths` shape have **zero** test coverage. `test_harden_env_stages_arm_config_before_scrubbing_repo_paths` (258-270) hard-codes `configs/fn_baseline` and the IP `192.168.31.8` — a host/network-coupled unit test that will red on config moves for the wrong reason.
- **I4 — Gate plugin + scrubbed PATH interaction unverified.** `vibeweaver-gate.js` (~L309-330) resolves a Python interpreter from the *agent's* scrubbed env (`VIBEWEAVER_PYTHON` or PATH candidates) and shells to `git`/python for compliance asserts. If scrubbing downgrades its interpreter, compliance signaling degrades *without* any peek flag — a second route to infra-caused score distortion. Live probe (`leak_probe_20261018.log`) covered the bare arm only.

### Minor
- **M1 (Bug)** — Post-run sync `runner_v2.py:414-419` omits `.run_data` from `ignore_patterns`, so opencode's per-run state (db, session transcript, tool-output blobs) is copied into the graded `arm_dir` — bloat plus residual traces inside the grading surface.
- **M2 (Bug)** — `ignore_patterns("data", ...)` (`runner_v2.py:124-127`) drops *any* `data/` dir at any level of the config tree. Harmless today (arm data dirs are siblings of `opencode/`), brittle to layout changes.
- **M3 (Bug)** — `str(rp).startswith(str(marker))` (`runner_v2.py:145`) is a string prefix, not a path-component prefix (matches `vibeweaver-eval2/`); and `_external/<name>` with `dirs_exist_ok` merges two same-basename sources into one — cross-arm skill contamination if that ever happens.
- **M4 (Bug)** — V2 `permissions` array stamps `webfetch`/`websearch` only, while the V1 object also forces `web_fetch`/`web_search` aliases (`runner_v2.py:111-112` vs 179-182) — parity is asymmetric if v2 recognizes aliases.
- **M5 (Bug)** — Flags are pinned to the v2.0.32 CLI with no preflight check; a CLI upgrade makes every cell exit 1 in ~0.2 s. Loud and recorded (`opencode_version` in result JSON) rather than silent, but a one-time `opencode run --help` capability probe in `main()` would save fleet batches.
- **M6 (trivial assertion)** — `test_opencode_command_uses_cwd_not_removed_dir_flag` (`test_runner_v2.py:248-255`) is near-tautological argv-shape; the actual fix — `cwd=str(agent_dir)` at `runner_v2.py:403-405` — is untested (would need a Popen mock).
- **M7 (Compliance, watch item)** — `peek_check.py:39`'s `repo-path` signature matches the bare string `vibeweaver-eval` anywhere in a log; today's mitigations (scrubbed env, verified-clean skill texts) keep forced-skill prompts below it, but any future mention in skill prose self-flags clean runs and silently demotes them out of the main verdict.

## Assessment
**Ready-with-fixes.** The isolation logic and v2 argv are sound and evidence-backed for the bare arm, but C1 (unbounded `_external` repo copy) and C2 (fail-open staging with no pre-launch provider/plugin validation) must be closed before any A/B result on the skill arm is scoring-grade — both are precisely the "silently loses a component, gets blamed on the model" failure shapes this wave exists to remove. Then complete the evidence chain required by acceptance: rerun `harness/tests` on the final tree (I3), one live e2e of `fn_latest` to prove gate + skill load under v2 with scrubbed PATH (I2/I4), and `tests/w6/AB_REPORT_20261018.md` (acceptance 8). With those in, ship.
