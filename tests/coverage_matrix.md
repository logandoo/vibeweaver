| # | Criterion | Check (test/command) | Evidence file | Status |
|---|---|---|---|---|
| 21 | Manifest verify + tamper detection | `python3 scripts/verify_release.py` (public repo); temp bundle tamper | `tests/w0_release_verify.log`, `tests/w0_task1_bundle_verify.log`, `tests/w0_task1_bundle_tamper.log` | covered |
| 22 | Checker pin + cache invalidation | `bash tests/gate_trust/run.sh`; `cache_invalidation.sh` | `tests/w0_final_gate.log`, `tests/w0_final_cache.log` | covered |
| 23 | Clean-clone self-check + COV-0 | `bash tests/self_check.sh` (public repo); `contract_lint.py` | `tests/w0_repo_selfcheck.log`, `tests/w0_final_selfcheck2.log`, `tests/w0_final_unit.log` | covered |
| 24 | Contract lint 0 conflicts | `python3 scripts/contract_lint.py` | `tests/w0_final_selfcheck.log` | covered |
| 25 | Evidence integrity + new-task guards | `bash tests/gate_trust/evidence_integrity/run.sh` | `tests/w0_final_evi2.log` (6/6 + 3/3) | covered |
| 26 | State redaction/bounds/retention | `python3 scripts/state_sanitize.py --check`; `node tests/state_bounds_test.mjs` (incl. reasoning parts) | `tests/w0_state_reasoning.log`, `tests/w0_task15_state_check.log`, `tests/w0_task15_scan.log` | covered |
| 27 | Bootstrap v1/v2/no-hook (+ object system part) | `node tests/bootstrap_test.mjs` | `tests/w0_final_bootstrap2.log` (8/8) | covered |
| 28 | Release + attestation + CI 6/6 | `gh release view w18.2.4`; `gh attestation verify`; CI run | `tests/w0_release_attest.log`, verify run 39783700555 | covered |
| 27b | Eval subset loaded ≥8/16 | model eval harness | not run (no model API in this session) | unchecked |

## W2-ISO（2026-10-23）— criteria #45-#49

| # | Criterion | Check (test/command) | Evidence file | Status |
|---|---|---|---|---|
| 45 | mock 产物只在 worktree；隐藏测试在工作区外；污染运行不拿 pass | `python3 -m unittest tests.test_eval_isolation`（test_mock_agent_isolated_hidden_test_outside · test_contamination_fails_closed） | tests/w2iso_green2.log（8/8） | covered |
| 46 | `$PWD` / 进程 cwd / CLI 目录位置参数 三者绑定 worktree | 同上（test_agent_binds_to_worktree_despite_stale_pwd · test_home_isolation_and_directory_arg）+ 真实 smoke trajectory | tests/w2iso_green2.log · tests/eval/runs/smoke-20261023_031133/trajectory.json | covered |
| 47 | worktree/沙箱外零写入 + 违例 fail-closed（verdict=indeterminate） | 同上（test_host_repo_delta_detects_out_of_sandbox_write · test_contamination_fails_closed · test_host_repo_contamination_fails_closed_end_to_end · test_evidence_dir_exclusion_is_path_prefix · test_numstat_and_untracked_stat_delta_is_seen · test_symlink_escape_is_flagged）+ 真实 smoke isolation.json + shell 级 `git status` 差分双路核对 | tests/w2iso_real_smoke4.log · tests/eval/runs/smoke-20261023_035056-1cf43d/isolation.json | covered（residual：监控面=宿主 repo 树 + 沙箱内 work/ 之外任务产物 + 逃逸 symlink；gitignored 路径与沙箱/宿主 repo 之外的任意位置**未**监控） |
| 48 | 真实 `--agent opencode` smoke 产出 4 json；verdict 三值正确；隐藏测试仅评分时注入 | `python3 scripts/eval_run.py --scenario smoke --agent opencode`；test_verdict_three_valued · test_setup_failure_is_indeterminate · test_subject_cannot_forge_setup_failure · test_hidden_test_capture_failure_is_indeterminate | tests/w2iso_real_smoke4.log · tests/w2iso_green4.log | covered（`fail`/`indeterminate` 边界按 ADR D-W2ISO-3：setup 失败只认 CLI 结构化 error envelope） |
| 49 | HOME 隔离：宿主插件不进被测会话；播种面只含 auth 形状数据（无宿主会话内容）（判据括注按 ADR D-W2ISO-1 修订：3 项 → 4 项含 scrubbed DB） | test_seed_state_db_scrubs_content_tables + 真实 smoke stderr 无 `GATE-BLOCKED`、`trajectory.home`=沙箱 home | tests/w2iso_green2.log · tests/eval/runs/smoke-20261023_031133/trajectory.json | covered |

## W2-T14 前置（2026-10-23）— criteria #50-#53

| # | Criterion | Check (test/command) | Evidence file | Status |
|---|---|---|---|---|
| 50 | 8 个 `g3_*.json` 场景五字段一致 + harness 流程可跑 | selfcheck 的 schema 校验 + `python3 scripts/eval_run.py --scenario g3_* --agent mock` ×8 | tests/g3sc_green.log · mock 流程 8/8（verdict=fail 系 mock 产物不符，隐藏测试正确判失败）| covered |
| 51 | 每场景隐藏测试在 agent 工作区外、只 exit 0/1 | selfcheck 以 argv[1]=临时 worktree 调用隐藏测试；W2-ISO 契约沿用 | tests/g3sc_green.log | covered |
| 52 | 三向有效性门：gold→0 · 空→1 · naive→1（SPR/MS） | `python3 tests/eval/lab/selfcheck.py` | tests/g3sc_green.log（`selfcheck: 8/8 tasks valid`）| covered |
| 53 | 不跑 live；偏离与污染缺口如实标注；无回归 | `tests/eval/g3/summary.json` 仍 `not_run` + `docs/EVAL_G3_SCENARIOS.md` §1 + 全量 unittest | tests/g3sc_full_suite.log · docs/EVAL_G3_SCENARIOS.md | covered（缺口已标注：G1 set 外部不可得→private held-out 替代；公开发布前需重做污染检查）|
