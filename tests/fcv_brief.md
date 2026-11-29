# FCV brief — W2-ISO（fresh-context verify）

你在一个**全新上下文**中独立复核一次代码改动。规则：
- 只读源码；**不要编辑、创建或删除任何仓库文件**（可以运行下面的命令；它们写到 /tmp）。
- 逐条回答判据 pass/fail，**用你实际观察到的输出**作证据（引用原文/JSON 字段）。
- 发现「声称」与「观察」不符之处，明确指出。
- 不要推测作者意图；只报告命令结果。

## 验收判据（tests/acceptance.md 末尾 #45-#49）

45. `python3 scripts/eval_run.py --scenario smoke --agent mock` 运行后，任务产物（`hello.txt`）只出现在本次运行的临时 worktree 内；隐藏测试文件不在 worktree 内；verdict 是三值之一，且带污染的运行拿不到 `pass`。
46. 主体 agent 的会话目录绑定到临时 worktree（不是宿主 repo）：stub 代理与真实 `--agent opencode` 运行都证明 `$PWD`、进程 cwd、CLI 目录位置参数三者指向 worktree。
47. mock 与 real smoke 运行结束后 worktree/沙箱之外零写入：宿主 repo `git status --porcelain` 前后差分为空（本次证据目录 `tests/eval/runs/` 除外），且临时沙箱内 `work/` 之外没有任务产物；任何违例 → `verdict=indeterminate`（永不 `pass`）。
48. `python3 scripts/eval_run.py --scenario smoke --agent opencode` 真实跑通并产出 `verdict.json` / `trajectory.json` / `cost.json` / `isolation.json`；verdict 三值正确（`pass`=隐藏测试 exit 0；`fail`=隐藏测试 exit 1 或 agent 非零退出；`indeterminate`=越界/捕获失败/隐藏测试非 0-1 退出）；隐藏测试仅在评分时从 lab 注入。
49. HOME 隔离生效：被测 agent 以本次运行的临时 HOME 运行，宿主 `~/.config/opencode` 插件不进入被测会话（stderr 无 `GATE-BLOCKED` 噪音；trajectory 记录 home 路径）。

## 复跑命令（按序执行）

1. `cd /Users/logan/Documents/DEV/SKILLS/vibeweaver && python3 -m unittest tests.test_eval_isolation -v`
2. `python3 -m unittest discover -s tests -p 'test_*.py'`
3. `git status --porcelain > /tmp/fcv_before.txt`
4. `python3 scripts/eval_run.py --scenario smoke --agent mock --out /tmp/fcv-mock`
5. `git status --porcelain > /tmp/fcv_after_mock.txt` → 与 3 比较
6. `python3 scripts/eval_run.py --scenario smoke --agent opencode --out /tmp/fcv-real`
7. `git status --porcelain > /tmp/fcv_after_real.txt` → 与 5 比较
8. 读取 `/tmp/fcv-real/verdict.json`、`/tmp/fcv-real/isolation.json`、`/tmp/fcv-real/trajectory.json`、`/tmp/fcv-real/cost.json`、`/tmp/fcv-mock/isolation.json`
9. `python3 tests/assert_artifacts.py --existing --json`

## 变更文件清单（git diff --stat 5a01e4e..db47dfb，排除 tests/review_package*.md）

```
 scripts/eval_run.py                                | 约 120 行改动
 tests/test_eval_isolation.py                       | 约 145 行改动
 tests/coverage_matrix.md, tests/acceptance.md, tests/verification_log.md, tests/decisions.md
 docs/PLAN_w2_iso_20261023.md, docs/UNFINISHED_20261023.md
 memory/MEMORY.md, memory/project_w2_eval_lab.md, memory/fix_eval_isolation_w2iso.md
 tests/eval/lab/scenarios/smoke.json（新增 "artifacts" 字段）
 tests/eval/runs/smoke-*/（运行证据）
```

## 输出格式

对 #45-#49 每条：
`criterion #N: PASS | FAIL | UNCERTAIN — evidence: <引用你观察到的输出/字段>`
最后一行：`FCV verdict: pass` 或 `FCV verdict: fail (<哪几条>)`。
