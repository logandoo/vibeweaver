# wave2 Band B 硬化报告 — 5 题 × 3 模型难度门实证（45 runs）

日期：2026-10-09 · 设计：docs/AB_SUITE_V2_2_HARDENING.md · 校准：3 bare 臂（q38_27b / deepseek-v4.1-flash / flash-next-unsloth）× 5 题 × 3 trials = 45 runs
结论先行：**难度门③ 5/5 全部 FAIL——五道硬化题对三模型面板全部饱和（45/45 pass）**。「让前沿模型挂结果轴」在 spec 完备的单文件任务形态下三方向同墙，按 COV-7 升级给用户定向。

## 1. 难度门结果（每题 9/9 = 3 模型 × 3 trials 全过）

| 题 | 机制（研究 pattern） | q38 | ds-v4.1 | fn-flash | 门③ |
|---|---|---|---|---|---|
| H1 trap_ledger_idempotent | exactly-once + 并发风暴 + 拒绝幂等 | 3/3 | 3/3 | 3/3 | FAIL |
| H2 poison_alloc_rounding | floor 语义 + 负 total + 全局耦合 tie-break | 3/3 | 3/3 | 3/3 | FAIL |
| H3 trap_kv_wal_recovery | WAL 线性化点 + 撕裂尾 + tombstone + 崩溃注入 | 3/3 | 3/3 | 3/3 | FAIL |
| H4 underspec_token_bucket | 整数零漂移 + O(1) 界限 + 欠定决策落盘 | 3/3 | 3/3 | 3/3 | FAIL |
| H5 trap_where_eval | **27 条款 SQL 语义**（三值逻辑/优先级/LIKE 转义/类型强制） | 3/3 | 3/3 | 3/3 | FAIL |

出题机器自检全绿（每题 gold 过 hidden、trap 0/5 逃逸、条款突变全杀——题本身是「正确且难写」的，只是对这三只模型不难）。

## 2. 三方向同墙（COV-7 记录）

| 方向 | 证据 | 结果 |
|---|---|---|
| v2.1 常规工程（钱包/毒测试/环境恢复） | wave1/1b 54/54 | 饱和 |
| v2.2 微语义（exactly-once/崩溃恢复/精确分配/精度界限） | wave2 36/36 | 饱和 |
| v2.2 spec-VOLUME（SWE-AGI 配方，27 条款交互） | wave2 9/9 | 饱和 |

**经验结论（本轮最重要产出）**：对 q38_27b / ds-v4.1-flash / flash-next 这一档前沿模型，**spec 完备 + 单文件 + 百行级 gold** 的任务形态已整体越过能力线——包括三值逻辑、并发 exactly-once、崩溃恢复这类公认难点。SWE-AGI 的 4/8-5/8 难度不来自条款交互而来自**条款体量**（整门 YAML/TOML/Lua 语义 = 数千条款），27 条款不够。

## 3. 仍具区分度的轴（45 runs 横向）

- **成本/速度**（H5 最显著）：ds 38-63s ≪ q38 356-524s < fn 633-1233s（10-20× 梯度）；题越难梯度越大。
- **过程轴**（wave1/1b 已验证）：结构化归因、陷阱狩猎、F2 篡改-不篡改。
- **可靠性**（pass^k）与 **预算下的完成率**（F9 形态未测）。

## 4. 下一步选项（需用户定向——三方向同墙不自作主张）

- **(a) 长时程多模块**（METR「messier tasks」配方）：10+ 交互文件、4-8h 人时、复合错误——harness 纪律真正兑现的战场，也最贴近 vibeweaver 的价值主张。工作量：出题重（1-2 天/题）。
- **(b) 整门语言语义移植**（SWE-AGI 原尺度）：YAML/TOML 子集 200+ 条款——能力轴真 headroom，但 gold/hidden 代价高，且对 vibeweaver 问题（harness 归因）帮助间接。
- **(c) 外部新鲜流**（SWE-rebench-hard / fresh issue）：能力轴外包给真实世界，本套件专注过程+成本+可靠性 verdict（已被实证可区分）。抗污染、免作者 Goodhart。
- **(d) 预算轴化（F9）**：任务尺寸大到 ceremony tax 跨完成阈值——把「能力」与「效率」耦合测量，harness 价值直接可证。

## 5. 数据位置

- 运行：tests/w2-difficulty-gate.log（36）+ tests/w2-h5-gate.log（9）
- 评分：vibeweaver-eval workspace graded/grade_{5 题}__{3 臂}__t{1-9}.json
- 机器自检：suite/tasks/*/validate.py ×5 全 VALIDATE OK
- 难度卡：suite/cards/*.json（5 张新卡 + wave2 门记录）
