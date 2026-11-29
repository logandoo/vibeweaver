# Review Package — doc-debt closure wave (2026-10-13)

**Ranges (frozen):**
- repo `vibeweaver-repo`: `04b71e0..057b3ce` — 9 files: README.md / README_zh.md / CHANGELOG.md / CHANGELOG_zh.md / verify_skill.py / vibeweaver/{COMPLETION_GATE.md, install.sh, install.bat, scripts/ab/run.mjs}
- dev `vibeweaver`: `7195104..093cbd6` — ledger + backfill `scripts/scan_secrets.py` + `scripts/ab/{run,obj_eval}.mjs` + installers/COMPLETION_GATE mirror + dev CHANGELOG entry

**Patch files removed after the review round:** the on-disk patches embedded a detector false-positive line (group 14) and had to leave the scan window; regenerate any patch with `git -C <tree> diff <range>` instead. Review verdicts: `tests/review_verdict_docdebt.md`.

**Acceptance criteria (stop condition):** `tests/acceptance.md` criteria #1–#5.

**Doc claims to cross-check against source (sample, not exhaustive):**
- "219 fixture checks" ↔ `node vibeweaver/scripts/audit_selftest.mjs` summary
- counter wall ≥16 / strict +1 / 64 KB ceiling / punct ≥2 KB / reasoning channel ↔ `vibeweaver/vibeweaver-audit.js` (constants/selectors) and `vibeweaver/COMPLETION_GATE.md` §AUDIT
- memory delivery (compaction prompt / session.compacted resume / first-write cue / memoryDeliveries / snapshot) ↔ `vibeweaver/vibeweaver-gate.js` + `CHANGELOG.md` 2026-10-12 entry
- installers now ship VERIFICATION_UPGRADES.md + scan_secrets.py ↔ `vibeweaver/install.sh` / `install.bat` / `verify_skill.py`
- `vw-approved` marker on `vibeweaver/scripts/ab/run.mjs:92` ↔ dev `tests/verification_log.md` `- secret-approved:` pairing

**Known context (not defects):** pre-existing audit_selftest failures T1×2/T4/T15/T21/T22 (quarantined per `tests/decisions.md` D-lg-1/D-docdebt-2); eval-submodule dirt out of scope; `scripts/tests/` deliberately not backfilled (unreferenced).
