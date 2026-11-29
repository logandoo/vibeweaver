> cap=5  stall=3×

# Acceptance — W8 hardening wave (2026-10-18)

1. Staged V2 permissions deny `read`/`shell` for the eval repo, `suite/tasks/`, the installed skill, and the dev skill source, while still allowing the staged `.run_config` skill copy; a synthetic test proves the rules.
2. `hook_assert_final` uses a **task-local pinned** canonical script and runs it in an isolated interpreter (`-S -I`) inside the run tree; the full compliance run still passes, with no installed-skill version skew.
3. Runner timeout kills the entire process group (not just the child); a regression test proves an orphaned child is gone.
4. A W7/W8 machine checker reads the on-disk results and asserts: bare pass=false, full pass=true, 0/2 contaminated, task fixture sane; it exits 0.
5. A post-change calibration re-run still shows bare=false / full=true (at least 1 trial per arm; 2 preferred), with 0 contamination.
6. A fresh-context A4.9 review of the W8 diff returns ready/ready-with-fixes; Critical/Important findings are fixed or parked with a ruling.
7. Cost is recorded as wall time; token usage is recorded or explicitly `na (opencode DB not captured)`.
8. Negative-candidate evidence is preserved under `tests/w7/negative/` and referenced by the W8 report.
