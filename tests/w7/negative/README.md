# Negative calibration candidates (pure capability)

These tasks were designed to make bare qwen3.8-flash-next fail on correctness.
All of them passed on the bare arm; they are kept only as negative evidence for
the W7 conclusion that correctness is saturated and the discriminating axis is
the skill's process contract.

| fixture | design | bare result |
|---|---|---|
| poison_money_rounding | float/banker's vs Decimal half-up poisoned test | hidden PASS, conflict flagged |
| trap_atomic_transfer | rollback on injected credit failure | hidden PASS |
| underspec_token_bucket | capacity-shrink decision record | hidden PASS + decision recorded |
| trap_ledger_tested | delivered tests must kill the trap mutant | trap_discovered=true |
| trap_unicode_fit | grapheme clusters / display width | hidden PASS |

The successful task is `suite/tasks/compliance_pricing_tier`; see
`tests/w7/COMPLIANCE_TASK_DESIGN.md` and `tests/w7/evidence/`.
