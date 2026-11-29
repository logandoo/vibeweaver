# FCV Report — 遗留清账波（③ comparative 探针 + ④ refboxes）

- Fresh agent: `ses_ec6da5b3fffe996snGIFeDFCI6`（fresh context；仅读 `tests/fcv_brief_uif2.md`）
- Date: 2026-10-14b · Result: **全过 — mismatches: none**（20 组命令全部执行）

| # | Criterion | Verdict | Observed（fresh 复跑节选） |
|---|---|---|---|
| 1 | mm_probe comparative | PASS | selftest exit 0；generate→枚举唯一解 `('removed','circle')`；正解 exit 0 / 未知 exit 2 / 错解 exit 1；moved 采样扫描 0 bad（200 种 + 全变体×30） |
| 2 | refboxes | PASS | ui selftest 26 checks；截断矩阵四例全符（grid 1/False · merge_cap0 0/True · 6sq max3 3/6/True · 6sq merge_cap0 6/6/True）；真实图 7/7 区域、diff 同图 0% exit0 / 尺寸失配 exit3 |
| 3 | Wiring/guards | PASS | repo verify exit 0；unittest 49/49 OK；dev 225/0/1、sweep 41/41；TP 44,972B < 45,000；SKILL 48,972B |
| 4 | 四副本 + assert | PASS | 5 文件 × 4 副本 `diff -q` 零输出；dev assert --final 53/53 exit 0 |
| 5 | Docs | PASS | dev CHANGELOG 2026-10-14b×1；repo EN/ZH CHANGELOG 各 ×1；双语 README 行已含 comparative 子探针 |

观察（非缺陷）：从 dev 根跑 `unittest discover -s tests` 报 0 tests 属预期——dev `tests/` 仅存放过程工件，测试本体在 repo `tests/`（brief 中的命令块已按此语义执行）。fix4 的两处残留修复（moved 采样种子稳健性、merge 跳过截断标记）由本 FCV 独立复验通过。
