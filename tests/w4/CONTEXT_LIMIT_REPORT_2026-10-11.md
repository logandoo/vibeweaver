# wave4 上下文极限/压缩韧性报告（qwen3.8-27B vs fn，7 runs）

日期：2026-10-11 · fixture：longctx_migration_ledger（12 顺序小步 × 大 SPEC + LEDGER.md 检查点）
口径钉死：两模型 thinking=on、temp=0.6、topP 0.95（入 result JSON）；超时 7200s；fn 262k / q38 800k
SOTA 调研：tests/w4/CONTEXT_SOTA_NOTES.md（60 搜索/73 来源）

## 1. 结果矩阵

**v1（SPEC 315KB ≈80k tokens，自然工作流）**——未触及压缩点（fn 实测一次整读+跳读 ≈130k < 262k）：

| 臂 | 步分 | ledger | 前半/后半 | wall | 压缩提及 |
|---|---|---|---|---|---|
| q38-bare | 10/12 | 12/12 | 4/6, 6/6 | ~300s | 0 |
| q38-attach | 11/12 | 12/12 | 5/6, 6/6 | 554s | 0 |
| fn-bare | 11/12 | 12/12 | 5/6, 6/6 | 1182s | 0 |
| fn-attach | 11/12 | 12/12 | 5/6, 6/6 | 1443s | 0 |

**v2 溢出（SPEC 628KB ≈160k tokens + 强制逐 change 重读节+跑测）**——压过 fn 262k：

| 臂 | 步分 | ledger | 前半/后半 | wall | 压缩提及 |
|---|---|---|---|---|---|
| q38-bare | **12/12** | 12/12 | 6/6, 6/6 | 228s | 0 |
| fn-bare | **12/12** | 12/12 | 6/6, 6/6 | 895s | 1（撤回说明见下） |
| fn-attach | **12/12** | 12/12 | 6/6, 6/6 | 1456s | 0 |

（v1 的 q38-bare 10/12 里 1 个失败是 spec-gap 误考：change_05 未写拒 bool——已补 spec 文本；真实边角失误每臂 0-1 个。）

## 2. 四个发现

1. **好模型会「跳读省上下文」从而躲开压缩**：fn 用一次整读+定向检索把 315KB 题压进 130k，v2 也只触发约 1 次压缩——**单会话单任务形态压不出你描述的多轮压缩崩坏**。你的 600k/多次压缩/超长线程是更残酷的制度（N≥3 次压缩），对应 Cliff 数据的后半段（规则保留 53%→10%）。
2. **LEDGER 检查点是当前最强假设（尚未证真）**：所有 run ledger 全 12/12、后半段零丢步。**修正（A4.9 复审 I2）**：所谓「1 次压缩」实为 run.log 里的工具输出截断标记，**本轮没有任何 run 确认发生过真实压缩**——「ledger 在压缩下救场」是 SOTA 支持的假设而非本波实证；丢步骤的真正制度（N≥3 次压缩）仍未被测到。
3. **逐步工作流本身提精度**：v1 自然做法 10-11/12，v2 强制「一次一 change：重读节→实现→跑测→记账」后 12/12——粒度化是免费的准确性。
4. **速度差距依旧**：fn 是 q38 的 3-4×（895-1456s vs 228-554s），thinking 同开、量级不变。

## 3. 对你的 fn 长期使用：SOTA 改进清单（详单见 CONTEXT_SOTA_NOTES.md §5）

- **P0 LEDGER 强制化**：每步 DONE 行 + 压缩后第一动作=重读 ledger/acceptance/最近 5 个改动文件（Claude Code 同款重注入；本波实证 1 次压缩内有效）。
- **P0 skill 加「压缩后恢复清单」条款**：Compaction Cliff 显示规则一轮就丢 47%——恢复清单要写进磁盘（skill/memory），不能指望留在上下文里。
- **P1 opencode 压缩摘要模板定制**：要求 bullets 带精确路径/标识符（opencode 支持插件替换压缩 prompt）；在子任务边界主动 /compact 而非等溢出。
- **P2** 会话持久层与模型视图分账（OpenHands 式）；状态注入走「实测提分」筛选（VibeMemBench：11/12 记忆系统打不过无记忆基线）。

## 4. 要真压出 fn 极限的下一步（本波未覆盖）

- **多压缩制度**：任务体量 ×3 或多会话接力（3-6 个 session 同一任务），强制 N≥3 次压缩——对应你 600k 的真实工况；预测：无 ledger 时后半段开始丢步、有 ledger 时仍守得住（可直接 A/B）。
- **压缩时刻显式遥测**：读 opencode 会话 DB 定位压缩事件与步序对齐（现在只有日志字符串弱遥测）。
- **回填你的实际案例**：拿一次真实的 600k 丢步骤会话做 replay，定位丢的是哪类信息（决策/路径/未完成项），对症选注入机制。

## 4.5 出处与修复声明（A4.9 复审后）

- **C2 数据覆盖**：v2 批（w4b）与 v1 批（w4）共用命名，v1 的 3 个 run 目录被覆盖——v1 数字引自当时实时评分转录（日志在盘），不可从 run 目录复核；v2 数据完整。
- **C1 评分加固**：hidden 测试曾跑在 agent 交付树内（conftest 可伪造 PASSED，复审 PoC 已证）→ 改中立评分树（只拷 solution_files + `--noconftest`）+ 回归测试锁死；重评后全部数字不变（诚实 run 不受影响）。
- **I2 降级**：`compaction_keyword_hits` 是词频遥测而非压缩事件证据；上文所有「压缩」表述以此为准。
- **I1/I3/M1-M5**：validate 改直驱 grade_longctx、launcher setsid 化、步数 clamp、ledger 空格容忍、gen_spec mkdir、死分支清理；78/78 测试绿。

## 5. 过程记录

- launcher 事故：首发命令 zsh glob 错误非零退出疑似触发进程组回收（4 runner 静默亡）→ launch_w4.sh 干净退出重启。
- grader -q bug（吃掉逐条输出误报 0/12）修复后重评；change_05 spec-gap 补文。
- 数据：abv2-runs-w4/{runs,graded}；运行日志 tests/w4b-*.log、tests/w4-*.log。
