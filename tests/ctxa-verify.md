# ctxa-verify — C4 Step 4 独立复核（fresh-context 只读 subagent）

- task: `ses_ec5dc102fffeXryMSRW7uUz4SG`（general，read-only；只跑只读命令，零文件写入）
- brief：对 5 条关键发现各自重跑 PoC；逐条给 CONFIRMED / REFUTED / UNCERTAIN + 观察摘录
- 结果：**F1–F5 全部 CONFIRMED**

## F1 — CONFIRMED
gate 插件仅投递、无压缩：`656: "experimental.session.compacting"` · `662: output.context.push(compactStateBundle(root))` · `676: output.system.push(compactStateBundle(root))` · `435: function compactStateBundle(root)`；`grep -c 'output.prompt'` = `0`。

## F2 — CONFIRMED
text-end 把 `experimental.text.complete` 的返回 `.text` 赋回并持久化，无 summary 守卫（同处理器内仅 tool-input-start/tool-call 有 summary 守卫）：
`case"text-end":…a.currentText.text=(yield*d.trigger("experimental.text.complete",{sessionID:a.sessionID,messageID:a.assistantMessage.id,partID:a.currentText.id},{text:a.currentText.text})).text;…yield*e.updatePart(a.currentText)`
计数：`experimental.session.compacting` = 2 · `experimental.compaction.autocontinue` = 2。

## F3 — CONFIRMED
`178: tool?: {` / `179: [key: string]: ToolDefinition;`（Hooks 自定义工具）；`168: * List messages for a session` / `170: messages<…>(options: Options<SessionMessagesData…>)`（SDK）。

## F4 — CONFIRMED
`opencode.db` 含 `message`、`part`（均 `session_id` + `data text NOT NULL`，part 有 `part_session_idx`）；`select count(*) from event where type like '%compact%'` = `0`（实际类型：message.part.updated.1 / message.removed.1 / message.updated.1 / session.created.1 / session.updated.1）。

## F5 — CONFIRMED
pi-vcc README 含全部声明原文：`"No LLM calls: it builds the summary by extraction and formatting."` · `"Size reduction | Varies | 97.6% median, 89% at p10"` · `"1 ms median, 11 ms p90, 348 ms worst"` · `"Up to 6 sections + a brief transcript"` · `"vcc_recall reads the raw session file instead, so anything compacted away stays reachable."`

## 复核备注（mismatch 记录）
1. raw.githubusercontent 对该复核者两次超时 → 经 jsdelivr 镜像 + github.com 页面核对，内容一致（非矛盾，属方法限制）。
2. F2 nuance：text-end 本身无 summary 守卫成立；同处理器其他分支存在 summary 守卫，已如实计入。
3. F4 nuance：`session.updated.1` 载荷可能内含压缩相关状态，但不存在 `%compact%` 类型事件——原声明成立。
