> Refs: https://github.com/XiaomiMiMo/MiMo-Code/issues/2604

## What

Adds a degenerate-generation guard for two runaway-repetition shapes that escape the existing `text-loop-recovery` / `text-ngram-detection` / `loop-streak` governors, both documented with MiMo-family session evidence (including a session that emitted 20+ consecutive literal `echo` bash calls while announcing a tool call and never issuing it):

1. **Tool channel — no-op bash narration runs**: trailing ≥4 distinct literal `echo`/`printf`/`true`/`:` calls standing in for an announced tool call. Detected content-level (conservative shell mini-lexer: pipes/redirects/expansions/chaining classify as real and reset the run), invisible to signature keys because the strings vary.
2. **Text channel — intra-stream shapes**: (a) identical line-group cycling at a data-derived period (≥4 copies; single lines additionally need letter/digit content), (b) bare tokens stepping +1 (`1,2,…`, `a,b,…`, ≥12), (c) no-newline streams repeating a ≥32-char prose-shaped unit (≥4 copies).

Recovery reuses the existing synthetic-user-reminder pipeline (`handleDegenerate` mirrors `handleTextRepeat`): pattern-naming `<system-reminder>`, per-channel budget (`MIMOCODE_DEGENERATE_MAX_RECOVERY`, default 2), exhaustion publishes an error and stops. A degenerate finding during compaction takes the existing rollback path.

## Why these thresholds

Identical 2–3-line codegen blocks at ×3 (repeated JSX cards, config/SQL stanzas) and minified CSS/JSON one-liners are legitimate output — false positives here are expensive because the second recovery budget expiry terminates a healthy session. The bar is therefore uniform ≥4 identical copies, and the no-newline path additionally requires prose-shaped units (≥3 whitespace-separated words). All thresholds are env-tunable. Independent review drove this calibration (see "Review history").

## Changes

| File | What |
|---|---|
| `packages/cli/src/session/prompt/degenerate-generation.ts` (new) | pure detectors (`findTextDegeneration`, `isNoopBashCommand`, `findNoopBashRun`), `DegenerateGenerationMonitor`, recovery texts |
| `packages/cli/test/session/degenerate-generation.test.ts` (new) | 59 unit tests: classifier positive/negative pairs, pid dedup, truncated break, run reset semantics, all three text shapes + false-positive guards (JSX ×3, punctuation, numbered lists, minified rules), knobs, pattern sanitization |
| `packages/cli/src/session/processor.ts` | `Result` gains `{ degenerate: DegenerateFinding }`; monitor rides next to the ngram monitor; stream cut via the same `takeUntil` seam |
| `packages/cli/src/session/prompt.ts` | `handleDegenerate` + result branches + cross-step `noopBashBuffer` (mirrors `textLoopBuffer`; runs after `outcome === "break"` so a finished turn wins) |
| `packages/cli/src/session/max-mode.ts` | propose-only candidates guarded at the source (same sentinel pattern as `textNgramRepeat`); `runMaxStep` propagates the finding |
| `packages/cli/src/session/compaction.ts` | degenerate finding → existing rollback path |
| `packages/cli/src/flag/flag.ts` | `MIMOCODE_DEGENERATE_{TOOL_RUN_MIN,SEQ_MIN,MIN_COPIES,MAX_RECOVERY}` |
| `packages/cli/test/session/max-mode-econnreset.test.ts` | `expectCandidate` type widened for the new `Result` variant (assertions untouched); new `runMaxStep` regression tests (healthy-winner survivors path + degenerate propagation) |
| `docs/compose/spec/degenerate-generation-guard.md` (new) | [S1] problem + evidence + gap table · [S2] design, thresholds philosophy, knobs, optional interrupt semantics, known gaps |

## Testing

- `bun run typecheck` — clean
- `bun lint` — 0 errors
- New suite: `bun test packages/cli/test/session/degenerate-generation.test.ts` — 59/59
- Related loop/max-mode suites — 133 pass, 3 pre-existing failures in `text-loop-integration.test.ts` ("No projectors available", reproduce on clean `main` in isolation; they pass inside the full suite)
- Full `packages/cli` suite on this tree vs clean-`main` baseline (5539 pass / 84 fail / 48 errors, environment-dependent and pre-existing at HEAD): failure-name comparison (timing-stripped) shows 3 additional names, each verified flaky by fresh isolated reruns (all green in isolation) and each in an untouched subsystem (sqlite migration, worktree), while 6 baseline-only names passed this run — same pre-existing flaky population re-sampled by scheduling shift. Touched-area suites are green in both runs.

## Review history (independent adversarial review, 3 rounds)

- r1 NOT READY — threshold false positives empirically demonstrated (×3 codegen blocks, minified rules), dead `MIMOCODE_DEGENERATE_TOOL_RUN_MIN` knob, max-mode coverage hole → all fixed (uniform ≥4-copy bar + prose bar + knob wiring + candidate-source guard)
- r2 — all resolved, but the survivors filter in `runMaxStep` was inverted (ensemble silently disabled) → fixed with a regression test that fails against the old predicate
- r3 READY — no new findings

## Known gaps (also in the spec)

Semantic no-ops (`sleep`/`ls`/`pwd` floods), echo/read oscillation, decorated narration (`echo x > /dev/null`) and `true ;` are deliberately out (conservative bias); the replay path carries no text governor (pre-existing parity with the ngram monitor); line periods >640 and char periods >1024 are outside the bounded scan.
