# 上下文压缩/提取注入 SOTA 调研笔记（wave4，exa 60 搜索/73 来源）

来源基线：CompAct-Bench、PAIR(2609.36526)、TRACE(2608.06503)、Compaction Cliff(2608.22752)、ARC(2607.25066)、SelfCompact(2606.23525)、MemGym(2605.20833)、AMA-Bench(2602.22769)、VibeMemBench(2609.23570)、Chroma Context-rot、Anthropic/OpenAI/Gemini CLI/OpenCode/OpenHands/LangGraph/SWE-agent/Letta 官方文档（URLs 见结尾）。

## 0. 一句话结论

**压缩后失败的最强实证**：Compaction Cliff——Claude Code /compact 一轮后规则保留 53%，五轮后只剩 10%（正是 fn「丢步骤」的机制画像）。
**最有效的缓解范式（多框架趋同）**：head 锚点 + middle 摘要 + tail 原样 + **磁盘 ledger/checkpoint** + 压缩后**再注入稳定指令** + 按需精确重读。
**最反直觉的发现**：VibeMemBench 里 11/12 现有记忆系统打不过「无记忆」基线——**瓶颈常在投递机制而非记忆内容**。

## 1. 压缩边界设计（各框架怎么保状态）

| 框架 | 策略 | 关键点 |
|---|---|---|
| Claude Code | 边界总结 + 重注入 | 压缩后重载 CLAUDE.md/记忆/计划/**最近修改的 5 个文件**；skills 5k/25k 上限丢最旧 |
| OpenAI Codex/Responses | 服务端 compaction | compact 输出**必须原样传递**；可直接重置新窗（不摘要）；保留 dev messages |
| OpenCode | 摘要 + tail 保留 | 摘要含 objectives/decisions/status/blockers/files；溢出前先裁剪大 tool output；摘要把旧摘要当**锚定记忆** |
| OpenHands | 事件日志 + View 投影 | 持久化与模型视图分离（持久 ≠ 可见）；condensation 只改视图，细节可检索回 |
| Gemini CLI | 两次摘要校验 | state_snapshot + 第二遍查漏（路径/工具结果/约束）；失败降级截断 |
| SWE-agent | query-time 处理 | 只压发给模型的视图，.traj 完整保留供回放 |

通用形态：**head（初始上下文）不动 · middle 摘要 · tail（近期）原样**；摘要必须结构化（goals/decisions/done/active/blockers/next/files/identifiers）。

## 2. 提取+动态注入（「之前改过的东西」怎么找回来）

1. **磁盘 ledger 是第一公民**（Anthropic long-running harness、Letta MemFS、AMA-Bench）：progress log + feature 状态 JSON（默认 passes=false）+ 每步 DONE 行——比会话内记忆可靠，压缩删不掉。
2. **压缩后再注入稳定指令**（Claude Code）：持久层（CLAUDE.md/AGENTS.md/auto-memory/计划）压缩后重新加载；嵌套/规则文件可能被摘要掉，**要放项目根**。
3. **最近修改文件重读**（Claude Code）：压缩后自动重读最近动过的至多 5 个文件——直接对抗「丢步骤」。
4. **按需精确重读 > 语义检索**（Anthropic just-in-time；Letta MemFS）：存轻量路标（路径/查询/id），要时取原文；语义相似度检索在代码状态上常翻车（AMA-Bench：丢因果信息的记忆拖后腿 41%+）。
5. **可逆归档（ARC）**：append-only 逐字日志 + 有界活动视图 + 按 ID 召回——把有损压缩变成可恢复；needle 回忆 99.4% vs 88.1%。
6. **上下文编辑 ≠ 压缩**（Anthropic context editing）：清除旧 tool results 省 84% token，但删了原始证据——**必须配 memory/ledger**。
7. **检索质量要过验证**（VibeMemBench/Exp-SWE-Agent）：只注入「实测能提分」的历史；因果/仓库锚点（files/symbols/commits/errors/tests）优于纯语义。

## 3. 长线程操作守则（可直接抄进 skill/harness）

1. 压缩放在**自然任务边界** + 显式 focus 指令（别等溢出）。
2. 仪表化触发：阈值+headroom；溢出前先裁剪大 tool output（OpenCode）。
3. 保持稳定前缀可缓存（compaction 会使 prompt cache 失效——成本权衡）。
4. 裁剪历史保 tool-call/result 配对完整。
5. 三本账分开：持久消息/模型可见上下文/环境状态（重放轨迹 ≠ 恢复文件）。
6. 每个新 session：orientation（读 ledger+近期 git）+ smoke test 再开工；收尾留干净交接产物（Anthropic）。
7. 结构化验收状态默认 fail，端到端证据后才翻真。
8. 自适应压缩时机（SelfCompact）：子任务收口时压，推导中不压（+18 分数学、agentic +5-9、成本 -30~70%）。

## 4. 测量协议（wave4 fixture 采用的依据）

- 直接边界实验（PAIR/TRACE）：同一状态 fork，有/无压缩配对续接——测增量伤害。
- 重复有损压缩曲线：N=0,1,2,3,5 次压缩下保留率/续接率（Cliff 53%→10% 即此曲线两点）。
- 任务 sizing：选触发阈值 T < 上限；pilot 估净增长 g 与压缩后 S；事件间距 ≈ (T−S)/g；**用真实 token 仪表化**，N 事件后停。
- 失败敏感指标：丢步数、受阻/重复动作、stale-memory 率、恢复成本、静默状态扭曲。
- 注意口径：QA 记忆基准（LoCOMO 等）≠ 编码连续性；MemGym AUROC 是学习型代理。

## 5. 对本项目（fn 长期使用）的落地建议

| 优先级 | 动作 | 依据 |
|---|---|---|
| P0 | **LEDGER.md 强制化**：每步 DONE 行 + 压缩后第一动作=重读 ledger | wave4 fixture 直接验证此机制；Anthropic harness 同款 |
| P0 | skill 加「压缩后恢复清单」条款：重读 ledger/acceptance/最近 5 个改动文件 | Claude Code 重注入 + Cliff 丢规则实证 |
| P1 | opencode 压缩摘要模板定制：要求 bullets 含精确路径/标识符（opencode 支持插件替换压缩 prompt） | opencode compaction.txt 锚定记忆条款 |
| P1 | 大 tool output 预裁剪 + 在子任务边界主动 /compact（带 focus） | OpenCode 溢出恢复 + SelfCompact 时机 |
| P2 | 会话持久层（working_note/memory）与模型视图分离；定期 /doctor 式清理 | OpenHands 分账 + Letta 审计 |
| P2 | 状态注入走「实测提分」筛选，不做裸语义检索 | VibeMemBench 11/12 反例 |

## 6. 来源

CompAct-Bench: https://compaction-eval.github.io/CompAct-Bench/ · PAIR: https://arxiv.org/html/2609.36526v1 · TRACE: https://arxiv.org/html/2608.06503 · Compaction Cliff: https://arxiv.org/html/2608.22752v1 · ARC: https://arxiv.org/html/2607.25066v1 · SelfCompact: https://arxiv.org/pdf/2606.23525 · MemGym: https://arxiv.org/html/2605.20833v1 · AMA-Bench: https://arxiv.org/html/2602.22769v4 · VibeMemBench: https://arxiv.org/abs/2609.23570 · Exp-SWE-Agent: https://dl.acm.org/doi/pdf/10.1145/3803437.3807663 · Context Rot: https://research.trychroma.com/context-rot · Lost-in-Middle: https://arxiv.org/abs/2307.03172 · Anthropic context engineering: https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents · long-running harnesses: https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents · memory tool: https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/memory-tool · context editing: https://docs.anthropic.com/en/docs/build-with-claude/context-editing · skills: https://docs.anthropic.com/en/docs/agents-and-tools/agent-skills/overview · Claude Code context-window: https://code.claude.com/docs/en/context-window.md · Codex compaction: https://developers.openai.com/api/docs/guides/compaction · AGENTS.md: https://developers.openai.com/codex/guides/agents-md · OpenCode compaction: https://opencode.ai/v2/docs/compaction + https://github.com/sst/opencode/blob/47f33329/packages/opencode/src/session/compaction.ts · OpenHands condenser: https://docs.openhands.dev/sdk/arch/condenser + https://docs.openhands.dev/sdk/guides/convo-persistence · Gemini CLI compression: https://github.com/google-gemini/gemini-cli/blob/caa04664/packages/core/src/context/chatCompressionService.ts + memory: https://geminicli.com/docs/cli/tutorials/memory-management/ · LangGraph memory/checkpointers: https://docs.langchain.com/oss/python/langgraph/add-memory · SWE-agent history: https://swe-agent.com/1.0/reference/history_processor_config/ · Letta MemFS: https://docs.letta.com/concepts/memfs · MemGPT: https://arxiv.org/abs/2310.08560 · A-MEM: https://arxiv.org/abs/2502.12110 · Mem0: https://arxiv.org/abs/2504.19413 · HippoRAG: https://arxiv.org/abs/2502.14802 · LLMLingua-2: https://arxiv.org/abs/2403.12968 · RECOMP: https://arxiv.org/abs/2310.04408 · ICAE: https://arxiv.org/abs/2307.06945 · MEM1: https://arxiv.org/abs/2506.15841 · HiAgent: https://aclanthology.org/2025.acl-long.1575.pdf · prompt caching: https://platform.claude.com/docs/en/build-with-claude/prompt-caching
