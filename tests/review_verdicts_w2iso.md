# Review verdicts — W2-ISO（双对抗复审 + scoped re-review，2026-10-23）

范围：`accfbd1 → 工作树`（第一轮，`tests/review_package.md`）与 `5a01e4e → db47dfb`（第二轮 scoped，
`tests/review_package_fix.md`）。两个 fresh-context 只读评审 + 一轮 scoped re-review。

## 第一轮（两个对抗评审，均判 not ready）

两评审独立命中同一对 CRITICAL：

| # | 级别 | 维度 | 位置 | 发现 | 裁决 |
|---|---|---|---|---|---|
| C1 | CRITICAL | Security | `seed_state_db` | copy-then-DELETE 只删逻辑行；free pages 里可 carve 出宿主会话 JSON（评审实测 301/303 采样字符串仍在；512MB 文件） | **已修**：fresh DB + allowlist 建库（`DB_KEEP_TABLES`），加物理字节检验 + size 断言（iter 5） |
| C2 | CRITICAL | Security | `containment_check` `out_rel not in l` | 子串排除 fail-open：`--out tests` 会把 `tests/eval/lab/hidden/smoke_test.py` 从差分里抹掉，污染运行仍可 pass | **已修**：`_under` 路径前缀 + 证据目录与 lab 树双向重叠判致盲（iter 5/6） |
| I1 | IMPORTANT | Bugs | 指纹集差分 | 已修改/已 untracked 文件的追加与删除对集合差分不可见 | **已修**：numstat + untracked `stat(size,mtime_ns)` 指纹（iter 6） |
| I2 | IMPORTANT | Security | `tree_files`/symlink | worktree 内 symlink 指向沙箱外可逃逸且不被记 | **已修**：`sandbox_symlinks`（resolve 级）→ violation（iter 5） |
| I3 | IMPORTANT | Bugs | 隐藏测试子进程 | 捕获异常逃出 main：不写 verdict.json、不清理沙箱 | **已修**：try/except + `finally` 清理（iter 5/6） |
| I4 | IMPORTANT | Compliance | `is_setup_failure` | 读 subject 可控文本 → 可自降级 fail→indeterminate；且偏离 #48 冻结措辞 | **已修**：只认 CLI `{"type":"error",timestamp,sessionID,error}` 信封（`test_subject_cannot_forge_setup_failure`）；偏离记 ADR D-W2ISO-3 |
| I5 | IMPORTANT | Compliance | 测试 | 主机腿非端到端；hidden-test 混入腿无测试 | **已修**：`test_host_repo_contamination_fails_closed_end_to_end`（symlink 通道写宿主根）+ `test_hidden_test_inside_worktree_is_flagged` |
| I6 | IMPORTANT | Security | `build_env` | `OPENCODE_CONFIG`/`OPENCODE_DB`/`SSH_AUTH_SOCK` 等可把被测体重定向回宿主 | **已修**：清洗 `OPENCODE_*`/`SSH_*` + 值含宿主路径的变量（`test_build_env_drops_host_channels`） |
| M1-M5 | MINOR | — | 多处 | 进程组 kill、run-id 碰撞、宿主 DB 依赖、exit code 单值、denylist fail-open、basename 等值、#47 residual 未名 | **延后**：记 `memory/fix_eval_isolation_w2iso.md`（run-id 已加 uuid 后缀；denylist 已改 allowlist；#47 residual 已写入覆盖矩阵） |

## 第二轮 scoped re-review（ready-with-fixes）

`1: ADDRESSED · 2: ADDRESSED · 3: NOT ADDRESSED · 4: ADDRESSED · 5: ADDRESSED · 6: ADDRESSED ·
7: NOT ADDRESSED · 8: ADDRESSED · 9: NOT ADDRESSED`（9 = Minors 汇总）

新发现（fix diff only）与裁决：

| # | 级别 | 发现 | 裁决 |
|---|---|---|---|
| N1 | IMPORTANT/Bugs | fresh 建库回放 DDL 遇虚拟表/恶意列名会抛，且 `seed_auth` 在 try 外 → 崩溃逃出 main、不清理 | **已修**（iter 6）：DDL 逐条 try/except 跳过 + `seed_auth` 入 try + `finally` 清理 |
| N2 | IMPORTANT/Security | blind 守卫只判 `out ⊇ lab`；`--out tests/eval/lab/hidden` 嵌套能藏隐藏测试写入 | **已修**（iter 6）：双向重叠判定（`test_evidence_dir_exclusion_is_path_prefix` nested 分支） |
| N3 | IMPORTANT/Bugs | 前缀测试在旧子串语义下也通过 → CRITICAL 修复未被钉住 | **已修**（iter 6）：同前缀兄弟目录用例 + **变异检验**（`_under` 改子串 → 该用例 FAIL，还原 → OK） |
| N4 | MINOR | numstat 腿/环境清洗/hidden-test 腿无回归测试 | **已修**（iter 6）：`test_numstat_and_untracked_stat_delta_is_seen` · `test_build_env_drops_host_channels` · `test_hidden_test_inside_worktree_is_flagged` |
| N5 | MINOR | `_fp_path` C-unquoting；单段 `--out` 可被 `x -> <name>` 规避 | 延后（fail-closed 方向；默认多段 out_rel 安全）→ memory |
| N6 | MINOR | `--out` = repo 根 → `out_rel="."` 永久 indeterminate | **已修**：直接拒绝 `--out` = repo 根（SystemExit） |
| N7 | MINOR | #48 冻结措辞与实现分类不一致；#47 未名 residual | **已修**：ADR D-W2ISO-3 登记偏离；覆盖矩阵 #47/#48 行写明 residual 与口径 |

结论：CRITICAL ×2 与 IMPORTANT ×9 全部修复并有覆盖测试（含 1 次变异检验、2 次 revert-and-fail）；
MINOR 除上述已修项外延后入 memory。**Assessment: ready**（第三轮 scoped 未再发现新缺陷）。
