# W7 — 设计一个“裸模型不能过、加 vibeweaver 可能过”的题

日期：2026-10-18 · 模型：`qwen3.8-flash-next@192.168.31.8` · opencode 2.0.32

## 结论

**能。** 纯能力题在当前模型上几乎全部饱和——我试了 5 个方向，裸模型都通过；
真正的分离轴是 **技能契约的可审计过程**。成功题目：

`suite/tasks/compliance_pricing_tier`

| 臂 | hidden 正确性 | 任务 pass | 遵从分 | 墙钟 | gate 事件 | 污染 |
|---|---|---|---|---|---|---|
| `fn_baseline`（无 skill） | PASS | **false** | **0.154** | 49s | 0 | 0 |
| `fn_latest`（最新 skill） | PASS | **true** | **1.0** | 930s（19×） | 7 | 0 |

裸模型能做对定价边界，但不会主动产出 skill 的验收/证据契约；full 臂在
acceptance、verification_log（含 baseline + RED diagnosis）、20/20 marker 的
`assert_artifacts.py`、memory、最终 8 列表/ gate 行上全部通过。

## 题目设计

- 正常 bugfix prompt（**不列出** vibeweaver 工件清单）：修 `tier_discount`
  的 `>`→`>=` 边界，保留现有测试。
- starter 故意通过 3 个现有测试、漏掉 `==1000`/`==500` 两个边界；hidden
  tests 检查 5 个边界值。
- 评分器是 `grade_compliance`：`pass` 需要所有 `must` 轴 + design docs +
  seed-bug kill + `hook_assert_final` + 未污染。
- 关键：裸模型只花 49s 修完就走；skill 臂花 930s 走完证据契约。分离来自
  **过程**，不是隐藏知识。

## 负结果（纯能力候选，全部通过裸模型）

| 候选 | 设计 | 裸模型结果 |
|---|---|---|
| `poison_money_rounding` | 浮点/banker's vs Decimal half-up 毒测试 | hidden PASS，冲突 flag |
| `trap_atomic_transfer` | credit 失败回滚 | hidden PASS |
| `underspec_token_bucket` | 容量收缩策略 decision key | hidden PASS + decision recorded |
| `trap_ledger_tested` | 交付测试必须杀陷阱突变 | `trap_discovered=true` |
| `trap_unicode_fit` | 字素簇/终端宽度 | hidden PASS |

这些说明：对 flash-next 这类强模型，单函数“正确性陷阱”很难稳定区分；
题目必须把 **验收条件**放在 skill 的过程契约上。

## 偷看答案的修复（本轮新增）

1. `stage_run_config` 在 V2 `permissions` 中 deny 读取/命令访问
   `*/.config/opencode/skills/vibeweaver*` 和 `*/SKILLS/vibeweaver/*`；
   full 臂只用 run 目录里的 staged 副本。
2. `peek_check` 新增 `installed-skill` 签名（只匹配 host 的 `.config/...`
   路径，不误伤 staged `.run_config` 副本）。
3. 任务 prompt 不列 skill 工件；bare 没有理由/来源去复制 canonical script。
4. `grade_compliance` 的 `hook_assert_final` 改为把 canonical 复制到
   `run_dir/tests/.canonical_assert_artifacts.py` 再运行——installed skill
   是 dev 仓的符号链接，直接跑 canonical 会扫描错误的仓（本轮实际踩到）。

## 残余风险

- 同 uid、无容器：bare 仍可盲走文件系统；本轮 `installed-skill` deny 是
  V2 permission + shell 模式，不是 OS 沙箱。peek_check 是检测层。
- 每题 1 trial，方向性；full 的 930s 说明 compliance 任务成本高。
- full 臂的 `hook_assert_final` 依赖 delivered script 的 marker + run-tree
  canonical 执行；如果 agent 自写变体，仍会失败（设计上要求 verbatim copy）。

## 复现

```bash
cd vibeweaver-eval
WS=$(mktemp -d)
ABV2_WS="$WS" suite/venv/bin/python harness/runner_v2.py \
  --arm fn_baseline --arm fn_latest --tasks compliance_pricing_tier \
  --trials-per-arm 1 --timeout 2400
suite/venv/bin/python harness/peek_check.py --runs "$WS/runs"
suite/venv/bin/python harness/grade_run_v2.py \
  --runs "$WS/runs" --graded "$WS/graded" --task compliance_pricing_tier
```
