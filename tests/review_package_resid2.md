# Review Package — 残留波② (2026-10-13c)

**Ranges (frozen):**
- repo `vibeweaver-repo`: `07876de..HEAD` — `vibeweaver-audit.js` · `vibeweaver/scripts/vibeweaver-audit-core.js` · `vibeweaver/scripts/audit_selftest.mjs` · `README.md` · `README_zh.md` — patch: `/var/folders/8z/h73xmj297g1995r1d9q6dc2r0000gn/T/opencode/vw-resid2-review/repo_resid2.patch`
- dev `vibeweaver`: `e36dbe5..HEAD` — patch: `.../dev_resid2.patch`（含 CHANGELOG 新条目、PLAN/ADR/log、3 payload 文件）

**Acceptance criteria:** `tests/acceptance.md` #1–#4。

**Focus for the hunt:**
1. **`mergeReleaseLines` correctness**（audit-core.js）：union / dedupe / sort / 区段解析；边界——`existingText` 非字符串、空串、行内空白、release 样式行出现在其他段、同毫秒两行、ISO 正则 `[\d:.]+Z` 是否会漏/多匹配。
2. **audit.js 接线**：读 prior render 在读/写顺序上是否安全；首跑（无文件）路径；合并是否会跨 root 串行（文件是 per-root）；releases 段与 stop-debt 段的先后渲染是否保持。
3. **T33e 集成 pin**：是否真正走了 release→idle→写盘路径并断言「旧行保留且恰一份」；若 merge 被短路，pin 是否会失败（falsifiability）。
4. **T27 夹具改动**（5 处日志加行）+ **scaffoldComplete 未动**：是否改变任何 T27 结果语义（当前套件全绿，请确认“原因正确”）。
5. **README 计数**：219→224、T29–T33 与 selftest 实测一致；两语言无遗漏的现行计数。
6. **范围纪律**：diff 中是否有未声明的内容改动（rename/引号等）。

**已知上下文（非缺陷）：** 同文件多 hunk 编辑触发机器 stall 计数告警（advisory，非重试）；本波 patch 不落工作树（临时目录）。
