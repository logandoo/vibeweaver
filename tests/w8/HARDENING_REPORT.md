# W8 hardening report — isolation, canonical pin, process lifecycle

日期：2026-10-19 · 模型：qwen3.8-flash-next@192.168.31.8 · opencode 2.0.32

## 结果

| 臂 | hidden 正确性 | 任务 pass | 遵从分 | 墙钟 | gate 事件 | 污染 |
|---|---|---|---|---|---|---|
| `fn_baseline` | PASS | **false** | 0.154 | **41s** | 0 | 0 |
| `fn_latest` | PASS | **true** | **1.00** | **903s** | 19 | 0 |

sandboxed calibration；`peek_check` 2/2 clean；W8 checker 29/29；harness 94/94；root assert 34/34。

## P0/P1 修复

1. **OS sandbox（macOS）**：`sandbox-exec` 默认包裹 agent，deny read/write 到 eval 仓、主 skill 仓、run workspace、宿主 installed skills；staged skill/workdir 在 sandbox 内。
   - 行为探针：绝对 hidden-test **DENIED**；workdir symlink **DENIED**；staged `SKILL.md` **OK**；日志无 hidden-test 内容。
2. **V2 permissions 纵深**：read/edit/shell deny eval 仓、`suite/tasks`、`abv2-*`、installed/dev skill；`external_directory *` deny；staged `.run_config` 不受影响。
3. **canonical pin + 隔离执行**：三个 compliance 任务都用 task-local `canonical/assert_artifacts.py`（sha 校验）；grader 复制到 `run_dir/tests/.canonical_assert_artifacts.py`，用 `-S -I` 运行；full 的 `hook_assert_final=true`。
4. **进程组生命周期**：`start_new_session=True` + timeout `killpg(SIGKILL)` + bounded wait；live timeout probe `timed_out=true` / exit -9 / no survivors。
5. **W7/W8 机检**：`tests/w8/assert_w8.py` 29 项，覆盖 W7/W8 bare=false/full=true、cap=true、0 污染、task fixture、deny 规则、sandbox probe、timeout probe、re-review、harness 94。
6. **A4.9**：原始 review 判 Not ready（C1 checker path、C2 未持久化）；修复后 scoped re-review 判 **ready-with-fixes**，C1/C2 + I3-I6 全部 ADDRESSED。

## 证据

- 沙箱校准：`tests/w8/results.json`、`tests/w8/evidence_sandbox/`、`tests/w8/calibration_sandbox.log`
- 权限探针：`tests/w8/permission_probe_sandbox.log`
- 超时探针：`tests/w8/timeout_probe.log`
- 机检：`tests/w8/assert_w8.log`（29/29）
- 评审：`tests/w8/review.md`（原始）、`tests/w8/review_fix.md`（scoped re-review）
- 任务：`vibeweaver-eval/suite/tasks/compliance_pricing_tier/`（canonical pinned）

## 剩余（N1–N4，已命名）

- **N1**：sandbox 默认作用于所有 family，但只有 `compliance_pricing_tier` 在 sandbox 下重新校准；其他 7 个 family 未重跑（monitoring）。
- **N2**：OS sandbox 仅 macOS；Linux 回退到 permission/peek 检测层，不是 OS 强制。
- **N3**：行为 deny 证据是一次性 probe，不是可重复 self-test；静态测试仍检查规则存在。
- **N4**：token usage `na`（opencode DB 未采集；wall 已记录）；单 trial（41s/903s）；negative candidate 证据仍只有 runner stdout；`aggregate.py` 仍 legacy。

## 复现

```bash
cd vibeweaver-eval
WS=$(mktemp -d)
VW_SANDBOX=1 ABV2_WS="$WS" suite/venv/bin/python harness/runner_v2.py \
  --arm fn_baseline --arm fn_latest --tasks compliance_pricing_tier \
  --trials-per-arm 1 --timeout 2400
suite/venv/bin/python harness/peek_check.py --runs "$WS/runs"
suite/venv/bin/python harness/grade_run_v2.py --runs "$WS/runs" --graded "$WS/graded" --task compliance_pricing_tier
python3 /Users/logan/Documents/DEV/SKILLS/vibeweaver/tests/w8/assert_w8.py
```
