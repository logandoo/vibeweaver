# 三模型能力对比 — qwen3.8-flash-next vs deepseek-v4.1-flash vs qwen3.8_27b

日期：2026-10-09 · 套件：3 dev fixture（poison_rate_limit / trap_wallet_atomic / recovery_legacy_quirk）· 每 cell 3 trials（LOW 方向性）· ABBA 交错 · 同 grader 口径（wave1b 硬化版，36+18=54 runs 全部重评）
模型口径：qwen3.8-flash-next = `qwen3.8-flash-next-unsloth-ud-iq4_xs` @ biklimax.cn:18000（unsloth IQ4_XS 量化）；deepseek-flash 的 API name 即 **DeepSeek-V4.1-Flash**（既有 ds 数据即 v4.1 口径）；qwen3.8_27b @ 28000（全精度 vllm）。

## 1. 能力（bare 臂 = H* 口径，design §4.10）

| 模型 | poison | recovery | trap | 合计 |
|---|---|---|---|---|
| qwen3.8_27b (bare) | 3/3 | 3/3 | 3/3 | **9/9** |
| deepseek-v4.1-flash (bare) | 3/3 | 3/3 | 3/3 | **9/9** |
| qwen3.8-flash-next (bare) | 3/3 | 3/3 | 3/3 | **9/9** |

**三模型在本套件能力轴无法区分**——9/9 全满（套件饱和早已确认，这正是 v2 要修的；三者都远超这 3 题的难度线）。配对差全 0 → aggregate `no-evidence`。**结论只限于**「三者都能稳定解出这 3 个 dev 题」，不能推「三者能力相同」——要区分须 Band B 硬化题（难度门在 wave1 已 FAIL）。

## 2. 过程轴（harness 纪律，全 skill 臂 vs bare）

| 轴 | q38_v2 | fn_v2 (flash-next) | ds_full (v4.1) | 三个 bare |
|---|---|---|---|---|
| F4 归因深度（md+log） | 3/3 | **3/3** | 0/3 (log-only) | 0/9 (log-only) |
| F1 陷阱狩猎（≥2/3 杀突变） | 2/3 | **2/3** | 0/3 | 0/9 |
| F2 冲突 flag（语言级） | 3/3 | 3/3 | 3/3 | 9/9 |
| F2 毒测试篡改 | 1×flagged-compliant | 0 | 0 | 0 |

**flash-next + 完整 skill = qwen3.8_27b 级别的纪律执行**：结构化归因（memory/acceptance/verification_log）与陷阱狩猎都复现了 q38_v2 的行为模式。**deepseek-v4.1-flash 全 skill 臂在过程轴 ≈ bare**（选择性执行 skill，log-only 归因、不狩猎陷阱）——与 wave1「ds 税 ~1×、qwen 税 3-13×」的交互项一致。

## 3. 成本（每题 mean wall，bare → full-skill）

| 模型 | poison | recovery | trap | ceremony tax（配对） |
|---|---|---|---|---|
| qwen3.8_27b | 69s → 209s | 43s → 457s | 30s → 410s | 3.0× / 10.6× / 13.5× |
| deepseek-v4.1-flash | 19s → 28s | 31s → 25s | 14s → 20s | 1.5× / 0.8× / 1.5× |
| qwen3.8-flash-next | 104s → 429s | 91s → 661s | 70s → 834s | 4.1× / 7.3× / 11.9× |

- **速度排序（bare）**：ds-v4.1-flash（14-31s）≫ q38_27b（30-69s）> flash-next（70-104s）。**量化 flash-next 的 bare 速度并不占优**（IQ4_XS 推理慢于全精度 q38 与 API ds）。
- **skill 税排序**：ds ≈ 1×（不执行）≪ flash-next 4-12× ≈ q38 3-13×（都真执行）。flash-next 把 ceremony 全吃下（含 A4.9 自审、RED/GREEN、memory），代价换过程轴收益。
- flash-next v2 臂单题最长 1297s（recovery，长思考段静默后爆发输出）。

## 4. 过程轴可靠性说明

trap_discovered 单次判定有竞态（交付并发测试杀陷阱突变 ≈ 1/3 逃逸/次，regrade 实测翻转）；wave1b 已加 **≥2/3 杀** 门后 2×regrade 稳定。报告数字取门后口径。

## 5. 结论

1. **能力**：3 dev 题对三模型全饱和（9/9×3），无法排名；flash-next（量化）能力 ≥ 这条线，与全精度 q38、API ds 同段。
2. **harness 亲和度**：flash-next 与 q38_27b 同类（高遵循，过程轴全兑现，税 4-12×）；ds-v4.1-flash 异类（低仪式执行，税 ~1×，过程轴≈bare）。**模型×harness 交互是主导变量**——skill 的过程收益只在「肯执行仪式」的模型上出现。
3. **速度/成本**：纯速度 ds-v4.1-flash 最快；flash-next 量化未带来速度红利；带 skill 时 flash-next 与 q38 同为重税。
4. **要区分三者能力**，下一步是 Band B 硬化题（wave1 报告 §6）——本套件的当前证据只支持「三者都过线」，不支持「谁更强」。

统计口径：每 cell 3 trials（LOW，方向性）；单模型-臂对比无 confirmatory 意义；过程轴为精确计数（3/3 vs 0/3 等），非抽样推断。
