# FCV brief — G3 pilot 场景集（fresh-context verify）

规则：只读源码；**不要编辑/创建/删除仓库内文件**（命令输出写 /tmp）；逐条判据用**实际观察到的输出**作证据；
发现「声称」与「观察」不符要指出；不推测作者意图。

## 验收判据（tests/acceptance.md #50-#53）

50. `tests/eval/lab/scenarios/` 有 8 个 G3 pilot 场景（`g3_*.json`），每个含 `id`/`prompt`/`hidden_test`/`artifacts`/`timeout_seconds` 且互相一致（hidden_test 文件存在、artifacts 非空），`python3 scripts/eval_run.py --scenario <id> --agent mock` 能跑通解析与评分流程。
51. 每个场景有对应隐藏测试 `tests/eval/lab/hidden/g3_<id>_test.py`：只读 worktree（argv[1]），结果只有 exit 0/1，隐藏测试文件位于 agent 工作区之外。
52. 有效性自检（gold→exit 0；空 worktree→exit 1；naive 实现→exit 1）全绿：`python3 tests/eval/lab/selfcheck.py`。
53. 不跑 live：`tests/eval/g3/summary.json` 保持 `status: not_run`；`docs/EVAL_G3_SCENARIOS.md` 如实标注 G1 set 不可得与污染检查缺口；既有测试套件不回归。

## 复跑命令（按序）

1. `cd /Users/logan/Documents/DEV/SKILLS/vibeweaver && python3 tests/eval/lab/selfcheck.py; echo EXIT=$?`
2. `python3 -m unittest discover -s tests -p 'test_*.py'; echo EXIT=$?`
3. 对 8 个场景逐一：`python3 scripts/eval_run.py --scenario g3_money_rounding --agent mock --out /tmp/fcv-g3-<id>; echo EXIT=$?`（其余 7 个同理）并读取 `/tmp/fcv-g3-*/verdict.json`
4. `python3 -c "import json;print(json.load(open('tests/eval/g3/summary.json'))['status'])"`
5. `python3 tests/assert_artifacts.py --final; echo EXIT=$?`
6. `python3 scripts/evidence_lock.py --check --final; echo EXIT=$?`

## 变更文件（git diff --stat dae96b9..fdaad48）

```
tests/eval/lab/scenarios/g3_*.json ×8        （新增：prompt/hidden_test/artifacts/timeout）
tests/eval/lab/hidden/g3_*_test.py ×8        （新增：评分时注入的隐藏测试）
tests/eval/lab/selfcheck.py                  （新增：gold/naive/empty 三向有效性门）
docs/EVAL_G3_SCENARIOS.md                    （新增：规格 + 偏离标注）
tests/coverage_matrix.md · memory/project_w2_eval_lab.md · docs/UNFINISHED_20261023.md · tests/verification_log.md
```

## 输出格式

`criterion #N: PASS | FAIL | UNCERTAIN — evidence: <引用观察到的输出/字段>`
末行：`FCV verdict: pass` 或 `FCV verdict: fail (<哪几条>)`。
