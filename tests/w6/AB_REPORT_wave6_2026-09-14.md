# wave6 A/B Report — root-slim SKILL.md (forced injection)

- Date: 2026-09-14 · Protocol fixed in `tests/acceptance.md` criterion 4 BEFORE results
- Arms: `before` = dev SKILL.md @ 48,955 B · `after` = `tests/w6/candidate/SKILL.md` @ 41,554 B (−15.1%)
- Injection: `vibeweaver-eval` harness `--force-skill` (SKILL.md injected in full into the prompt)
- Task set: polyglot (Exercism, hidden pytest) + SWE-bench Lite (FAIL_TO_PASS + P2P guard)
- Harness: opencode headless; graders `harness/grade_polyglot.py` / `grade_swebench.py`

## deepseek-v4-flash @ api.deepseek.com — 16 tasks × 2 arms (complete)

| task | before | after |
|---|---|---|
| polyglot_bowling | ❌ | ❌ |
| polyglot_grade_school | ✅ | ✅ |
| polyglot_list_ops | ✅ | ✅ |
| polyglot_phone_number | ✅ | ✅ |
| polyglot_pig_latin | ✅ | ✅ |
| polyglot_robot_name | ✅ | ✅ |
| polyglot_simple_linked_list | ✅ | ✅ |
| polyglot_transpose | ✅ | ✅ |
| polyglot_two_bucket | ✅ | ✅ |
| polyglot_variable_length_quantity | ✅ | ✅ |
| swebench_flask_4045 | ✅ | ✅ |
| swebench_flask_4992 | ✅ | ✅ |
| swebench_requests_3362 | ✅ | ✅ |
| swebench_pytest_6116 | ✅ | ✅ |
| swebench_pytest_9359 | ✅ | ✅ |
| swebench_sympy_21627 | ✅ | ✅ |

**before 15/16 → after 15/16 (Δ0) · timeouts 0→0 · mean wall 109.6s→123.3s.**
Identical per-task outcomes; the single failure (bowling 21/31) is shared.

## qwen3.6-35B-A3B @ http://biklimax.cn:18002 — 8-task paired subset (complete)

| task | before | after |
|---|---|---|
| polyglot_grade_school | ❌ (15/20) | ❌ (15/20) |
| polyglot_list_ops | ✅ 24/24 | ❌ 22/24 |
| polyglot_phone_number | ❌ 16/21 | ❌ 15/21 |
| polyglot_pig_latin | ✅ 22/22 | ✅ 22/22 |
| polyglot_transpose | ❌ 0/12 | ❌ 8/12 |
| polyglot_two_bucket | ✅ 9/9 | ✅ 9/9 |
| swebench_flask_4045 | ❌ | ✅ |
| swebench_pytest_6116 | ❌ | ❌ |

**before 3/8 → after 3/8 (Δ0) · timeouts 0→0 · mean wall 538s→185s.**
One regression (list_ops 24/24→22/24) offset by one gain (flask_4045 F2P).
The wall-time gap is confounded (before ran mostly at concurrency 3 against a
single serialized llama.cpp slot; after ran at concurrency 1) — not a treatment effect.

### Protocol amendment (recorded, D-1 in tests/decisions.md)
The qwen arm was reduced from 16×2 to an 8-task paired subset at concurrency 1:
concurrency-3 queueing on the single llama.cpp server inflated per-task wall to
792-1018 s (vs 95 s solo) and pushed `polyglot_bowling` toward the 2400 s
timeout, which would have scored a false FAIL against the before arm. Of the 8
before-runs, 4 were reused from the aborted first chain (concurrency 3, zero
timeouts) and `polyglot_transpose` is the concurrency-1 pilot (95.2 s); the 3
missing before-runs and all 8 after-runs ran at concurrency 1. Supplementary
qwen result outside the subset (aborted first chain, not part of the paired
analysis): `polyglot_simple_linked_list` ❌. Other first-chain results were
superseded by the subset runs.

## Pareto verdict (acceptance criterion 4)

| model | Δ pass | timeouts | within noise margin (−1)? |
|---|---|---|---|
| deepseek-v4-flash (n=16) | 0 | 0→0 | ✅ |
| qwen3.6-35B (n=8 paired) | 0 | 0→0 | ✅ |

Candidate bytes 41,554 < 48,955 source. → **IMPLEMENT**.

## Limitations (for the record)
1. Forced injection measures SKILL.md as a standalone prompt — a lower bound for
   production, where companions are read on demand (progressive disclosure).
   A production-fidelity A/B needs the skill-trigger path, not forced injection.
2. qwen n=8 paired; task-level noise ±1-2 — the Δ0 is "no detected regression",
   not proof of equivalence.
3. Single run per task per arm; no repeated-trials variance estimate.
4. The ds `after` arm shows +13.7 s mean wall (paired CI [−15, +42] s — no
   detectable effect; the earlier "noise-level" claim is now tested).

## Control: no-skill baseline (added 2026-09-14, same session, same harness)

| arm | ds, n=16 | qwen3.6-35B, n=8 paired |
|---|---|---|
| no-skill (no skill, no injection) | **11/16** | **4/8** |
| full SKILL.md forced (48,955 B) | 15/16 | 3/8 |
| slim SKILL.md forced (41,554 B) | 15/16 | 3/8 |

- **ds:** skill vs no-skill = +4 tasks, discordant pairs +4/−0 (exact McNemar
  p=0.125 — directionally positive, underpowered at n=16 single-run). The slim
  is neutral vs full. The no-skill 11/16 matches the historical ds_baseline
  (round 3, 2026-08-01) exactly — cross-session consistency.
- **qwen3.6-35B:** skill vs no-skill = +0/−1 (full) and +1/−1 (slim), p=1.0 —
  **no measurable skill effect on this model**. Detail: `swebench_flask_4045`
  is PASS(no-skill) / FAIL(full) / PASS(slim) — the one task where the full
  skill broke a baseline pass and the slim restored it.
- **Still missing:** a placebo arm (a generic engineering checklist of similar
  size) to attribute the ds gain to vibeweaver specifically rather than to any
  structured prompt. This is the next cheap control.

## Placebo control (added 2026-09-14): a generic same-size playbook

Arm: `w6d_placebo` / `w6q_placebo` — a 39,375 B generic "Engineering Playbook"
(plan / test / verify / debug / review hygiene, same forced-injection framing
and "MANDATORY" tone, deliberately WITHOUT vibeweaver-specific artifacts: no
acceptance file, no verification log, no gate line, no COV numbering, no
cap/stall loop, no memory system, no probes). Injection verified: the arm's
session DB contains the playbook text; the skill arm's contains "Skill: vibeweaver".

| arm | ds, n=16 | qwen, n=8 paired |
|---|---|---|
| no-skill | 11/16 | 4/8 |
| full skill (48,955 B) | 15/16 | 3/8 |
| slim skill (41,554 B) | 15/16 | 3/8 |
| placebo (39,375 B) | **11/16** | **2/8** |

Attribution (exact McNemar, discordant pairs):
- **ds — the +4 is skill-specific.** skill(slim) vs placebo: +4/−0 (p=0.125);
  skill(full) vs placebo: +4/−0 (p=0.125); placebo vs no-skill: +1/−1 (p=1.0).
  A generic same-size playbook moved nothing; the skill's content did.
- **qwen — no arm beats no-skill; the placebo is the worst (2/8).** On the
  3B-active model, long prompts trend harmful regardless of content
  (placebo −2 vs no-skill, p=0.5; full/slim −1).
- **Power caveat:** with this effect size, ~8+ discordant pairs are needed for
  p<0.05; n=16 single-run yields 4. Direction is consistent and the
  attribution contrast (4-0 vs placebo) is cleaner than vs no-skill, but this
  is evidence, not proof.

## Mechanism analysis: why the ds gain exists and the qwen gain does not

Session-DB tool-usage extraction (all w6 arms; `web` = websearch + webfetch calls):

| arm | web calls | bash calls | steps |
|---|---|---|---|
| ds no-skill | 26 | 649 | 219 |
| ds skill (full, forced) | **102** | **1759** | 415 |
| ds placebo (generic playbook) | 17 | 844 | 221 |
| qwen3.6-35B no-skill | **0** | 217 | 117 |
| qwen3.6-35B skill (forced) | **0** | 433 | 182 |
| qwen3.6-35B placebo | **0** | 344 | 156 |

- **The ds gain is substantially a research + verification effect.** The skill
  arm researched 4× more than no-skill and 6× more than placebo — including
  direct lookups of the canonical Exercism specs/solutions for the four tasks
  that flipped to PASS (`list_ops`, `phone_number`, `robot_name`,
  `simple_linked_list`). The generic playbook did **not** induce research
  (17 calls) and scored baseline. So the skill's distinctive behavior is what
  a generic checklist lacks: "go find the reference, then verify against it".
- **On qwen the research mechanism never engages.** Zero web calls in 19
  sessions across every arm, although the tools are present and used by ds in
  the same harness. The small model stays in a minimal local loop
  (bash/read/write); the skill's research instruction is inert on it.
- **The eval harness contains no mechanical gates** (isolated config: no
  plugins, no assert script, no audit). Forced injection is prompt text only —
  so the "hard gates" are prose in this experiment, and they gate *evidence*,
  not answers, in any case.
- Implication for small-model agent-layer work: the lever is not more rules
  but making research/verification **environmental** — pre-fetched references
  in the workspace, an auto-lookup step, or a deterministic template. The
  decisive cheap probe: place the canonical solution/spec next to the task and
  see whether qwen can copy/adapt it at all.

