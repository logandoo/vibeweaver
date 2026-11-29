# A4.9 Review Verdicts + Adjudication — W6 isolation/v2 fix (2026-10-18)

Two independent fresh-context reviewers were run via `opencode run` on
`qwen3.8_27b@biklimax.cn:28000` (different model/endpoint from the tested
`qwen3.8-flash-next@192.168.31.8`), edit+shell denied, after the `task`-tool
subagent path was cancelled by the harness. Raw verdicts:
`tests/w6/review_isolation.md`, `tests/w6/review_v2.md`.

## Reviewer 1 — isolation (verdict: ready-with-fixes)
Important:
1. Process table can reveal the repo/WS path; `peek_check` had no repo-path signature.
2. Relative-path bypass: `ls ..` / `graded/grade_*.json` reads were unflagged.
3. `peek_check`/`aggregate` default WS was the dead legacy path, not `ABV2_WS`.
4. Acceptance/report evidence incomplete at review time (A/B was mid-flight).
Minor: overclaiming comment; `_staged_skill` fail-open; swebench `--shared`
alternates; inherited stdin; environment-coupled tests; copytree ignore breadth.

## Reviewer 2 — v2/tests (verdict: ready-with-fixes)
Critical:
- C1 `_external` copied arbitrary repo/WS skill dirs into the agent-visible
  staged tree (unbounded answer-corpus copy).
- C2 staging exceptions/parse failures could silently yield an empty config
  and a "Model unavailable" run attributed to the model.
Important:
- I1 PATH scrub could drop tool dirs under ROOT/WS.
- I2 skill-arm e2e under v2 unproven at review time.
- I3 tests missed the `_external`/fail-closed/V1-shape branches.
- I4 gate plugin + scrubbed PATH interaction unverified.
Minor: `.run_data` sync bloat; broad `data` ignore; prefix-vs-path matching;
V2 web aliases; no CLI preflight; tautological argv test; repo-path regex breadth.

## Adjudication (2026-10-18)
- C1 FIXED: `_external` copy removed; repo/WS skill sources are dropped
  (fail-closed). Regression test `test_stage_run_config_drops_repo_skill_outside_the_arm`.
- C2 FIXED: invalid/missing arm JSON raises; staged config must name a model or
  provider; `harden_env` no longer swallows staging errors. Tests added.
- Important 1/2 ADDRESSED (detection): `peek_check` now flags `graded/`,
  `grade_*.json`, `abv2-*`, `suite/tasks/`, `/vibeweaver-eval` paths; tests
  added. Prevention remains same-uid/container-bound — named residual, not
  claimed closed.
- Important 3 FIXED: `peek_check`/`aggregate` default to `ABV2_WS`; `aggregate`
  arm list includes `fn_baseline`/`fn_latest`.
- Important 4: A/B/report completed after this review; see `AB_REPORT_20261018.md`.
- I1: live evidence — bare + skill runs execute python/pytest/opencode after
  PATH scrub; residual risk named (tools under repo would be dropped).
- I2: live evidence — `compliance_refund_flow__fn_latest__t2` completed under v2
  with the gate plugin (9 gate events) and a 20/20-marker assert script.
- I3: regression tests added for C1, invalid JSON, V1 `skills.paths`.
- I4: live evidence — gate events observed with the scrubbed env on `fn_latest`.
- Minors: `.run_data` sync ignore, prefix→path matching, V2 web aliases, regex
  narrowed — fixed. Swebench `--shared` alternates, CLI preflight, argv-test
  shape — deferred/named (no swebench task in this suite; preflight is loud).
