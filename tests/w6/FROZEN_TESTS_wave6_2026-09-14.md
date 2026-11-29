# wave6 — frozen generated tests: the oracle is the bottleneck (SOTA check + experiment)

Date: 2026-09-14 · Model: qwen3.6-35B-A3B @ biklimax.cn:18002 (concurrency 1) ·
Forced injection · Same 4 polyglot tasks as the mini-loop spike.

## SOTA check (worth doing — direct hits)

| work | finding that matters here |
|---|---|
| **ExecCritic** (arXiv 2609.09133, MSR) | Independent tests + fail-closed harness + frozen during repair. **Test source decides whether feedback helps**: base-Qwen-generated tests *reduce* resolve rate 61.2%→57.3%; GPT-5.6-generated 65.3%; oracle F2P 69.4%. Backbone is a Qwen-3.5-35B-A3B — same class as ours. |
| **VeriHarness** (2607.14167) | Repair feedback with location + observed + **admissible alternatives** beats raw diagnostics by 42 pp (Qwen-2.5-Coder-14B / Llama-3.1-8B); location+observed alone ≈ raw. |
| **Oracle Problem audit** (2608.19626) | Execution-derived oracles can be internally consistent yet semantically unsafe; single-reference evaluation inflates gains 9.46-14.85 pp. |
| **Self-Repair Trap / DCAware** (2608.05917) | Iterative repair degenerates assertions toward easy-to-satisfy ones when the same loop writes tests — matches our arm B. |
| **SGDe** (2604.17450) | For SLMs the prompt→Python-function gap is exactly where deployment fails; offloading nodes to deterministic code gives +26-34 pp over DSPy. |
| **SmallCTL / NLAH-IHR / CAAF** | Harness engineering: phases + phase-gated tools + evidence records + deterministic validators; "code for exact mechanisms, natural language for policy". |

Our experiment independently reproduces ExecCritic's core claim and extends it:
even a **strong** generator, given only the spec + starter, produced tests that
missed the hidden contract.

## Experiment: replace hidden tests with frozen ds-generated tests

Generation: deepseek-v4-flash via direct API (no tools, no web), context =
`prompt.md` + starter only; output frozen and hash-guarded by `vw_check.py`.
Validation: all four suites fail on the starter (not vacuous).

| task | A: mini-v1 | B: mini-v2 + self-tests | C: mini-v2 + **hidden tests** | D: mini-v2 + **frozen generated** | F: slim skill + frozen |
|---|---|---|---|---|---|
| grade_school | ❌ 15/20 | ❌ 15/20 | ✅ **20/20** | ❌ 10/20 | ❌ 10/20 |
| list_ops | ❌ 22/24 | ✅ 24/24 | ✅ **24/24** | ❌ 22/24 | ❌ 22/24 |
| phone_number | ❌ 13/21 | ❌ 5/21 | ✅ **21/21** | ❌ 6/21 | ❌ 6/21 |
| transpose | ✅ 12/12 | ❌ 0/12 | ✅ **12/12** | ✅ 12/12 | ✅ 12/12 |
| **total** | **1/4** | **1/4** | **4/4** | **1/4** | **1/4** |

### False green — the mechanism, verified

- D delivered solutions that **pass the frozen suite** (`grade_school` 12/12,
  `phone_number` 24/24 — the checker printed `ALL CHECKS PASS`) and **fail the
  hidden suite** (10/20, 6/21). The loop ran 4-8 times, zero test tampering.
- The generated tests encode the interface they inferred (`PhoneNumber.number`)
  instead of the exercise's canonical interface (`pretty()`, exact error
  messages); `grade_school`'s `added()` semantics were never exercised.
- So the deterministic loop is not the bottleneck — **the oracle is**. Green
  from a weak oracle is a false completion signal, sometimes worse than no
  oracle (D/F regress below A on grade_school/phone_number).

## Conclusion

1. Deterministic loop + trusted oracle: 1/4 → **4/4** (arm C).
2. Deterministic loop + untrusted oracle (self-tests or spec-derived generated
   tests): **1/4, with false greens** (arms B/D/F).
3. Production rule: rank oracles. Project/external tests > independently
   generated + validated tests > model self-tests (weak evidence). A weak
   oracle can never close a task when a stronger one exists.

## What this means for the original vibeweaver

Empirically (arm F): adding the checker to the original skill **without fixing
the oracle changes nothing** (1/4). With the oracle (arm C), the mechanism
works. So the benefit for vibeweaver is in **contract discipline**, not in the
loop:

1. **Oracle hierarchy in A4.8** — "NO TEST NO DONE" becomes "no *trusted*
   oracle, no done": model self-tests are weak evidence and must be labelled;
   project tests / executable acceptance criteria are the strong oracle. (This
   is also the direct countermeasure to arm B's self-deception.)
2. **Checker contract** — projects expose one deterministic entry point
   (`script/check.sh` / `tests/check.py`); the loop runs it and quotes its
   pass line; its output is logged; test files are hash-guarded during a wave
   (extends assert group 15 from "assertions removed" to "tests modified").
3. **Repair-packet format** (APPENDIX template) — location + observed +
   expected per failure (VeriHarness), printed by the checker.
4. **Executable acceptance criteria** — `tests/acceptance.md` criteria should
   be rendered as checker assertions wherever possible; prose criteria are the
   fallback, not the default.

Cost: one script template + two gate fields + a short A4.8 clause — code-first,
minimal prose (respects the one-in-one-out budget).

Caveats: n=4 tasks, single run per arm; C's oracle was the hidden suite (a
capability probe); generated-test quality is generator- and context-dependent
(ours had spec+starter, no interface contract).

---

## Follow-up: qualify-and-freeze pipelines (correctness vs discriminative power)

Motivated by the user's thesis — "a test is just an input→output expectation on
a small module; even a small model can write that" — and by ExecCritic's
"qualify and freeze" harness, two stronger generation pipelines were run.

**Protocol (structured):** STEP 1 list the public interface from the starter ·
STEP 2 explicit input→expected output per item, spec examples verbatim ·
STEP 3 never invent an invisible interface; use canonical conventions or skip ·
STEP 4 output the suite only.

**Qualification gates (deterministic, before freezing):**
- correctness: the suite must fail on the stub AND pass on a known-correct
  solution (a C-arm full-marks solution);
- discriminative power: the suite must ALSO fail on a plausible wrong solution
  (mutation-style; taken from an arm that failed the hidden tests).

| pipeline | grade_school | phone_number | transpose |
|---|---|---|---|
| correctness-qualified (G) | ✗ rejected (4 attempts: suite fails on the correct solution) | qualified; run → ❌ 14/21 | qualified; run → ✅ 12/12 |
| discriminative-qualified (I) | ✗ rejected | qualified; run → ❌ 14/21 | qualified; run → ✅ 12/12 |
| hidden oracle (C) | ✅ 20/20 | ✅ 21/21 | ✅ 12/12 |

**The decisive diagnosis (I-arm, phone_number):** the delivered solution
**passes the discriminative-qualified suite (33 passed)** and still fails the
hidden suite on:

```
AttributeError: 'PhoneNumber' object has no attribute 'area_code'
AssertionError: 'incorrect number of digits' != 'must not be fewer than 10 digits'
```

`area_code`, the exact error strings (and earlier `pretty()`) are part of the
hidden contract and appear **nowhere** in the spec, the starter, or any
generated suite. The qualification gates cannot invent them: the gold passes
the suite and so does the wrong solution — the suite simply does not know those
requirements exist.

**Conclusion — the boundary between test engineering and contract knowledge:**

1. The user's mechanics are right: module-level I/O expectations are easy to
   write, easy for a small model to iterate against, and the deterministic loop
   works (C: 4/4). Where the contract is visible (transpose), every arm passes.
2. But a test is an I/O expectation **of a contract**. When the contract is
   partially external (Exercism canonical method names, exact messages,
   `added()` semantics), generated tests are guesses: correct-but-incomplete
   suites produce confident false greens (B, D, G, I).
3. Qualification catches incorrect and non-discriminative tests; it cannot
   catch **under-specification**. This is precisely ExecCritic's finding
   restated (their trained test agent reaches 62.2% Base-to-Gold vs 69.4%
   oracle) — the paper's point is not "models cannot write I/O tests" but
   "generated tests under-specify the requirement".
4. Production rule for vibeweaver: **the acceptance suite must come from
   outside the agent** (project tests / user acceptance criteria rendered
   executable). Agent-generated tests are a weak tier: useful to catch gross
   errors, never sufficient to certify. When the contract is under-specified,
   the correct behavior is to flag it as an open question — not to invent an
   interface (our generator invented `PhoneNumber.number` instead of asking).

