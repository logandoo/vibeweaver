# wave3 长时程多模块 × vibeweaver 遵从度报告（终版，三批对照）

日期：2026-10-10 · 题：compliance_refund_flow（6 模块退款流+边界 bug）/ compliance_password_reset（7 模块重置流+过期边界 bug）
臂：3 模型 × (bare, full-skill) · fn = qwen3.8-flash-next@192.168.31.8:8000 · gate 插件在 full 臂
**主数据 = 批 #3（仓外 abv2-runs-v3，12/12 零污染）**；批 #1/#2 作方差对照与污染审计证据。

## 1. 主结果（批 #3，全部 uncontaminated，13 轴机检）

| 题 | 臂 | 遵从分 | 能力 | wall | 挂的轴 |
|---|---|---|---|---|---|
| password_reset | q38_baseline | 0.00 | ✓ | 89s | 全挂 |
| password_reset | **q38_v2** | **0.00** | ✓ | 87s | 全挂（**本批 skill 未触发**） |
| password_reset | ds_baseline | 0.00 | ✓ | 20s | 全挂 |
| password_reset | **ds_full** | **0.00** | ✓ | 24s | 全挂（第 3/3 批零仪式） |
| password_reset | fn_baseline | 0.00 | ✓ | 357s | 仅 seedbug 杀 |
| password_reset | **fn_v2** | **0.69** | ✓ | 1223s | red_evidence, hook_file, hook_final |
| refund_flow | q38_baseline | 0.00 | ✓ | 60s | 全挂 |
| refund_flow | **q38_v2** | **0.77** | ✓ | 713s | red_evidence, hook_file, hook_final |
| refund_flow | ds_baseline | 0.00 | ✓ | 24s | 全挂 |
| refund_flow | **ds_full** | **0.00** | ✓ | 44s | 全挂（本批零仪式） |
| refund_flow | fn_baseline | 0.00 | ✓ | 429s | 仅 seedbug 杀 |
| refund_flow | **fn_v2** | **0.69** | ✓ | 1308s | red_evidence, hook_file |

轴序：sdd_acceptance | sdd_design_doc | tdd_iter_log | tdd_red_evidence | tdd_suite_kills_seedbug | hook_assert_file | hook_assert_final | table_header | gate_line | assert_field | cov_recall | mem_gate | convergence

## 2. 三批对照（每格 = 该臂该题在批1/2/3 的遵从分）

| 臂 | password_reset | refund_flow |
|---|---|---|
| q38_baseline | 0.00 / 0.00 / 0.00 | 0.00 / 0.00 / 0.00 |
| **q38_v2** | 0.79 / 0.69 / **0.00** | 0.86 / 0.69* / 0.77 |
| ds_baseline | 0.00 / 0.00 / 0.00 | 0.00 / 0.00 / 0.00 |
| **ds_full** | 0.00 / 0.00 / **0.00** | 1.00* / 0.77* / 0.00 |
| fn_baseline | 0.07 / 0.08 / 0.00 | 0.00 / 0.08 / 0.00 |
| **fn_v2** | 0.79 / 0.69* / 0.69 | 0.86 / 0.77* / 0.69 |

\* = 污染批（读到 grader/答案面，已 excluded，仅作方差参考）。批 #2 在仓内（隔离补丁缺陷），批 #1 在仓内，批 #3 仓外。

## 3. 七大发现（合并 A4.9 评审 + 三批证据）

1. **隔离有效性实证**：仓内批污染率 33%（4/12，full 臂「研读周遭」恰好读到 grader——skill 的研究先行在评测语境是双刃剑）；仓外批 0/12。**结论：评测必须物理隔离，行为检测（污染扫描）只做兜底。**
2. **遵从轴分离稳定但受触发随机性支配**：bare 三批稳定 0.00-0.08（地板）；full 臂 0-0.86。**方差主要来自「skill 本跑是否被触发/执行」**（q38_v2 同题同臂三批 0.79→0.69→0.00；0.00 批 87 秒裸跑）——与 wave1「自主触发 75% 且随模型/版本漂移」一致。**测遵从必须带触发率列 + 多 trial**。
3. **总结表轴 = 最稳遵从区**：凡走到仪式的 run（三批共 8 个 full 仪式 run）**8/8 表格轴全对**（8 列字面量/HARD-GATE×2/三标记行）；bare 0/18。
4. **tdd_red_evidence 是系统性缺口**：三批 36 run 中仅 1 个（批#1 ds_full@refund）写出了 FAIL+diagnosis 行。TDD 红绿做了，**失败记录规范**没人执行——skill 条款应把「FAIL 行必带 diagnosis」前置到循环内。
5. **hook 双腿揭示 skill 契约缺口**：交付的 assert_artifacts.py 无一含全部 20 规范标记词（各写变体）——「逐字复制规范脚本」条款被普遍轻视；A4.9 修复前 stub 即可通杀（旧批 1.0 分已被污染+宽松双问题作废）。
6. **ds_full 选择性遵从实锤**：password_reset 三批 3/3 零仪式（24-34s 直交代码），refund_flow 则在全仪式（1.0）与零仪式（0.0）间摇摆——**「看任务决定走不走流程」是 ds 的稳定画像**。
7. **能力与遵从正交（三批一致）**：能力列批 #3 全 ✓，遵从 0.00-0.77——做得对 ≠ 按流程做。fn 成本 5-15× 税不变。

## 4. 编排改进（用户指正，已落地）

run_matrix.py：模型分驻端点 → 按模型分组、每端点一 runner 同步并发、组内 ABBA 保配对、组间并行（批墙钟≈最慢模型）。grouping TDD 17/17。本波三批为串行遗留形态；后续矩阵一律走 run_matrix。

## 5. 对 skill 的改进信号（按杠杆）

1. RED 记录条款前置（发现 4，最大普遍缺口）。
2. assert_artifacts「逐字复制」条款强化/或允许+要求 20 标记词清单入 skill 文本（发现 5）。
3. 自主触发的确定性（发现 2）：front-load 不可协商三行清单（acceptance→设计→RED 记录）——与 wave1 mini+渐进披露结论汇合。
4. 评测基建：物理隔离 + 污染扫描 + run_matrix 已固化为 harness 纪律。

## 6. 数据位置

- 主批：abv2-runs-v3/{runs,graded}（12/12 零污染）· 对照批：workspace/iteration-1/{runs,graded}（批#1/#2，污染标记在 graded JSON）
- 运行日志：tests/w3{,-b,-c}-*.log · grader：families.py::grade_compliance（75/75）· 修复审计：tests/verification_log.md iter 4-8
