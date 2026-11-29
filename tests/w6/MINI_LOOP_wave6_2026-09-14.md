# wave6 spike — deterministic feedback for a small model (mini-v2 + checker)

Date: 2026-09-14 · Model: qwen3.6-35B-A3B @ biklimax.cn:18002 (concurrency 1) ·
Forced injection · Tasks: the 4 polyglot exercises every previous arm failed at
least partially (`grade_school`, `list_ops`, `phone_number`, `transpose`).

**Hypothesis (user):** for small models, a deterministic program matters far
more than prompt text.

## Arms

| arm | skill | deterministic program | ground-truth feedback |
|---|---|---|---|
| A | mini-v1 (8,077 B, current repo version) | — | — |
| B | mini-v2 (1,494 B, "run the checker, fix the first failure, repeat") | `vw_check.py` pre-placed (runs any `*_test.py`; none exist → the model must write `spec_test.py` from the spec) | self-written tests |
| C | mini-v2 | same checker | the task's canonical hidden tests pre-placed (capability probe) |

`vw_check.py` is deterministic: runs pytest, prints a precise next action, and
refuses to run if a test file present at first run was modified (hash check).

## Results

| task | A: mini-v1 | B: mini-v2 + self-tests | C: mini-v2 + ground truth |
|---|---|---|---|
| polyglot_grade_school | ❌ 15/20 | ❌ 15/20 | ✅ **20/20** |
| polyglot_list_ops | ❌ 22/24 | ✅ 24/24 | ✅ **24/24** |
| polyglot_phone_number | ❌ 13/21 | ❌ 5/21 | ✅ **21/21** |
| polyglot_transpose | ✅ 12/12 | ❌ 0/12 | ✅ **12/12** |
| **total** | **1/4** | **1/4** | **4/4** |

For reference, on these same four tasks the full 41,554 B skill, the 48,955 B
skill, the placebo playbook, and no-skill all scored 0-1/4 (best: full/slim
`list_ops`; no-skill/slim `transpose`).

## Mechanism (session-DB tool usage)

| arm | checker runs / task | writes to `*_test.py` | reads of the test file |
|---|---|---|---|
| A | 0 | 0 | 0 |
| B | 16-36 | 2-26 (self-tests rewritten repeatedly; transpose 26×) | 0-2 |
| C | 12-36 | **0** | 2 (to read expected values) |

- The small model **happily loops on a deterministic action** (12-36 checker
  runs per task) — the loop is not the bottleneck.
- In C it never modified the test files (the hash guard + clear "fix the CODE"
  instruction held); in B, without ground truth, it rewrote its own tests up to
  26 times and still missed — `phone_number` fell to 5/21, **worse than mini-v1**.
  Self-generated tests can actively mislead.
- C's wins are full scores on exactly the tasks every other arm failed
  (missing `pretty()`, `added()` semantics, transpose padding) — the failures
  were feedback failures, not capability walls.

## Interpretation

1. **Deterministic ground-truth feedback is the lever.** Same weak model, same
   small prompt: 1/4 → 4/4.
2. **mini-v2 prose alone is not the win** (B ≈ A). The winning artifact is the
   *kit*: short deterministic-first skill + a checker program + real tests.
3. **The production question is where ground truth comes from.** C is a
   capability probe (the hidden tests are the answer key). For real projects the
   options are: (a) the project's existing tests, (b) a frozen test suite
   generated once from the spec and then hash-protected from the model, (c) the
   task's acceptance criteria rendered as executable checks.

## Caveats

- n=4 tasks, single run each; the effect is stark and mechanism-verified, but
  small.
- C sees the canonical tests — this measures "can the model iterate against
  ground truth", not benchmark-valid coding.
- The checker's tamper guard only protects files present at first run; files
  created later are not hashed until the next first-run. Acceptable for this
  probe; tighten for production.

## Next experiment (recommended)

Replace the hidden tests with **frozen LLM-generated tests** (generated once by
a strong model from the spec, hashed, never editable by the worker). If C-like
performance holds without the answer key, the mini kit is production-ready for
small models: the deterministic program supplies the feedback, the small model
supplies the iteration.
