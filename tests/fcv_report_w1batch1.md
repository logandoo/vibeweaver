# FCV report — W1 batch 1

**Verifier:** independent fresh-context session (`opencode run`, deepseek-flash),
read-only clone of dev HEAD `918e506`.

| Check | Result |
|---|---|
| `tests.test_installer_lifecycle` | PASS — 8/8 OK |
| `tests.test_profile_core` | PASS — 3/3 OK |
| `tests.test_perf_budget` + `tests.test_contract_lint` | PASS — 10/10 OK |
| `perf_budget.py --check --quick` | PASS — scan 0.020s · assert 0.452s · install 0.128s |
| `token_budget.py --check` | PASS — core 1169 · full 84727 · mini MISSING (dev tree) |
| `install.sh --profile core` (temp HOME) | PASS — profile=core files=32; `--check` OK |

**Verdict: pass.**

Caveats (non-blocking):
- mini token cap is **unverified when `vibeweaver-mini/` is absent** (dev tree);
  the public repo has it and `--require-mini` is the intended strict mode.
- `perf_budget.py --check` writes `tests/perf/perf_*.log` (evidence, not a
  source change).
