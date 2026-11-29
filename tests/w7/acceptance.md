> cap=5  stall=3×

# Acceptance — discriminating eval task (W7, 2026-10-18)

1. At least one new task exists where the bare arm fails and the latest-skill arm passes, with zero contamination flags.
2. Fixture sanity: starter passes the visible tests and fails hidden tests; gold passes hidden tests.
3. The bare arm cannot read the host's installed vibeweaver skill (permission deny + `installed-skill` peek signature); both arms' runs scan clean.
4. Full arm passes the compliance task (all required axes) while the bare arm fails; graded JSON + run logs on disk.
5. `hook_assert_final` runs the canonical assert logic **inside the run tree**, not the dev repo reached through the installed-skill symlink.
6. The report documents the pure-capability candidates that failed to discriminate and the residual same-uid/container risk.
