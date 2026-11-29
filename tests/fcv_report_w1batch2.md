# FCV report — W1 batch 2

**Verifier:** independent fresh-context session (`opencode run`, deepseek-flash),
read-only clone.

| Suite | Result |
|---|---|
| `gate_trust/gate_activation/run.sh` | PASS 5/5 |
| `gate_trust/risk_paths/run.sh` | PASS 5/5 |
| `gate_trust/destructive_commands/run.sh` | PASS 11/11 |
| `security/run.sh` | PASS 8/8 (mutation 10/10 killed) |
| `tests.test_compatibility_matrix` | PASS 3/3 |

**Verdict: pass.**

Initial run failed only because the dev clone lacked the `verify.yml` source;
the workflow was added to the dev tree and the re-run is green.
