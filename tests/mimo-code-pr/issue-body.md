# Proposal: degenerate-generation guard (no-op tool narration + intra-stream text shapes)

Hi MiMoCode team — first, thanks for the work on the fork; the layered repetition governors (`text-loop-recovery`, `text-ngram-detection`, `loop-streak`) are visible in the session loop and cover the common cases well. This issue proposes two runaway shapes that escape all three, observed repeatedly in MiMo-family model sessions (including one session that emitted 20+ consecutive literal `echo` bash calls while announcing a tool call and never issuing it). A PR implementing this proposal follows immediately and is linked below.

Per CONTRIBUTING ("Changes to agent prompts, agent behavior … discuss first"), this issue is the discussion vehicle; the linked PR is kept easy to reshape.

## The two shapes

**1. No-op tool narration runs (tool channel).** The model announces a tool call in prose ("use Read now", "final", "grading") and then emits bare `echo`/`printf` bash calls instead. Every governor stays silent: each echo exits 0 (no failure signal), the strings differ every time (signature keys and normalized-text keys never match), and the text governors do not scan the tool channel. This is intent-action decoupling ("description as execution"), not byte-level repetition.

**2. Intra-stream text degeneration (text channel).** Three sub-shapes inside one stream: (a) an identical line-group cycling at a data-derived period (a 3-line block streamed repeatedly; a single line echoed ≥4×), (b) bare tokens stepping +1 (`1,2,…,179` or letters `a,b,…,kf`) — every n-gram of a counting stream is distinct, so n-gram detection never fires, (c) no-newline streaming of one phrase (≥32-char string repeated back-to-back), which tokenizes into a single giant token.

| Shape | text-loop | text-ngram | loop-streak | proposed |
|---|---|---|---|---|
| varying-string echo narration runs | miss | miss | miss (exact tool-input keys) | `findNoopBashRun` |
| line-group cycle at derived period | miss | partial | miss | `findTextDegeneration` |
| bare-token +1 sequences | miss | miss | miss | `findTextDegeneration` |
| no-newline char-period stream | miss | miss | miss | `findTextDegeneration` |

## Proposed design (in the linked PR)

- Pure detectors in `packages/cli/src/session/prompt/degenerate-generation.ts`, recovery through the existing synthetic-user-reminder pipeline (`handleTextRepeat` pattern), per-channel budgets (`MIMOCODE_DEGENERATE_MAX_RECOVERY`, default 2), exhaustion → error + stop. No provider-layer changes.
- Conservative by construction: shell-structure commands (pipes, redirects, expansions, chaining) classify as real and reset the run; identical blocks need ≥4 copies (single lines additionally need letter/digit content); the no-newline path requires prose-shaped units (≥3 words) so minified codegen stays clean.
- Knobs: `MIMOCODE_DEGENERATE_TOOL_RUN_MIN` (4), `MIMOCODE_DEGENERATE_SEQ_MIN` (12), `MIMOCODE_DEGENERATE_MIN_COPIES` (4), `MIMOCODE_DEGENERATE_MAX_RECOVERY` (2).
- Detection logic is adapted from a battle-tested degeneration watchdog built against MiMo-family sessions (2026-09 incident class), including the 20+ echo incident above.

Full rationale, wiring notes, the optional mid-stream interrupt semantics (not in the PR), and the honest gap list are in the PR's spec doc (`docs/compose/spec/degenerate-generation-guard.md`).

## Questions for maintainers

1. Is the recovery-pipeline wiring (synthetic user reminder, mirrors `handleTextRepeat`) the right integration, or would you prefer these detectors behind `experimental.*`?
2. The tool-channel check currently runs at step completion (cross-step buffer, mirrors the `textLoopBuffer` pattern). A mid-stream cut at the 4th echo is possible later via the processor seam if you want token savings earlier.
3. Happy to reshape scope — e.g. ship only the detectors + tests first and land wiring separately.
