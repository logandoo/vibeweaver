# FCV Report — W13 v2 prompts + seal verifier cleanup

- Date: 2026-10-19
- Verifier: fresh-context subagent (full re-run on the current dev tree)
- Project root: `/Users/logan/Documents/DEV/SKILLS/vibeweaver`
- Dev-tree HEAD: `1258b51 fix(w13): v2 positive always debt, explicit prompt safety, seal verifier removal`
- Release-repo HEAD: `db114f0 docs: add W13 release entry` (after `e3baab1 release: W13 v2 positive debt + explicit prompt safety`)

## Exact commands — observed output / exit

### 1. `node scripts/audit_selftest.mjs`

```text
=== SUMMARY ===
fixture checks: 568, failures: 0, skipped: 1
```

Exit: `0` — expected `568/0/skipped 1`. **PASS**

### 2. `node scripts/mutation_sweep.mjs`

```text
=== MUTATION SWEEP: 44 passed, 0 failed ===
```

Exit: `0` — expected `44 passed, 0 failed`. **PASS**

### 3. `node tests/plugin_compat_test.mjs`

```text
FAIL  E3-audit-v1: stale (other-session) latch auto-releases on write — blocked
FAIL  G9-loopguard-v1: no-newline x3 clean, x4 fires, short-token super-period fires, JSX x3 + punctuation clean — x3=0 x4=0 very=1 div=0 punct=0

=== COMPAT HARNESS: 69/71 passed, 2 failed ===
```

Exit: `1` — expected `69/71`, only `E3`/`G9` failing. **PASS**

### 4. `python3 tests/assert_artifacts.py --existing --final`

```text
profile: library — service lifecycle N/A (group 5 skipped); UI N/A
class: CODE — log: - class: CODE — basis: stop-guard decision/v2 adapter + removal of a securit
assert_artifacts.py: all 29 checks pass (exit 0)
```

Exit: `0` — expected exit 0 and `all 29 checks pass`. **PASS**

### 5. `python3 scripts/scan_secrets.py --all .`

```text
scan_secrets.py: clean (named check: aws/github/slack/ai-keys/pem/jwt/generic-credential)
```

Exit: `0` — expected `clean`. **PASS**

### 6. `python3 scripts/evidence_seal.py --check`

```text
evidence_seal.py: seal VERIFIED
```

Exit: `0` — expected `seal VERIFIED`. **PASS**

### 7. `test ! -e tests/working_note.md`

No output.

Exit: `0` — expected success. **PASS**

### 8. `wc -c SKILL.md COMPLETION_GATE.md VERIFICATION_UPGRADES.md TESTING_PROTOCOLS.md`

```text
   48988 SKILL.md
   44987 COMPLETION_GATE.md
   44941 VERIFICATION_UPGRADES.md
   45000 TESTING_PROTOCOLS.md
  183916 total
```

Exit: `0` — `SKILL.md` 48,988 < 49,000; companions 44,987 / 44,941 / 45,000 all `<= 45,000`. **PASS**

### 9. `tests/verification_log.md` last task block

The last block is `## W13 — v2 explicit prompts + JS seal verifier cleanup (2026-10-19)` at `tests/verification_log.md:150`.

```text
152: - class: CODE — basis: stop-guard decision/v2 adapter + removal of a security-sensitive verifier; Lane L (behavior-semantic, ≥3 files)
157: - iter 1 PASS: criteria #1-#4 | evidence: `node scripts/audit_selftest.mjs` 568/0 (1 skipped) (`tests/w13/green4-selftest.log`); `node scripts/mutation_sweep.mjs` 44/0 (`tests/w13/green2-sweep.log`); compat 69/71 same E3/G9 (`tests/w13/green2-compat.log`); repo pushed `e3baab1`; v2 positive debt (T27e21/T27e104), v2 explicit prompts (T27e46/T27e105)
159: - assert-run: assert_artifacts.py: all 29 checks pass (exit 0) — `tests/w13/final-assert.log`
160: - final-run: --final — pass=29/fail=0
```

All four required lines are present. **PASS**

### 10. `grep -R "verifyEvidenceManifest\|waveCodeFingerprint\|T44a\|T44b\|T44c" scripts tests vibeweaver-audit.js`

Live shipped code check (the criterion that matters):

```text
$ grep -Rn "verifyEvidenceManifest\|waveCodeFingerprint\|T44a\|T44b\|T44c" scripts vibeweaver-audit.js
(no output)
Exit: 1
```

The literal full-tree command returns 119 hits in 23 files, but all hits are in historical/archive material, the current contract text, or this report itself:

- `tests/w12/*` logs, FCV report and review packages (pre-W13 history)
- `tests/w11/review_verdicts.md` (historical)
- `tests/w13/baseline-build.log` (pre-change baseline) and `tests/w13/review_package.md` (change package quoting removed lines)
- `tests/verification_log.md` (W12/W13 `test-change` notes describing the removal)
- `tests/acceptance.md` and `tests/fcv_brief.md` (the text specifying the removal)
- `tests/w13/fcv_report.md` (this report, which necessarily quotes the removed identifiers)

The current selftest contains no `T44` checks (a fresh run prints only `fixture checks: 568, failures: 0, skipped: 1`). **PASS (no live-code hits)**

### 11. `cmp` changed payload files against the three local copies

All 27 payload-file comparisons (9 files × 3 copies) plus the installed-plugin comparison printed `SAME`:

```text
SAME  SKILL.md / COMPLETION_GATE.md / VERIFICATION_UPGRADES.md / vibeweaver-audit.js /
      scripts/vibeweaver-audit-core.js / scripts/audit_selftest.mjs /
      scripts/mutation_sweep.mjs / scripts/scan_secrets.py / scripts/assert_artifacts.py
      vs each of:
        ~/.config/opencode/skills/vibeweaver
        /Users/logan/Documents/DEV/SKILLS/open-source/vibeweaver
        /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/vibeweaver
SAME  vibeweaver-audit.js  vs  ~/.config/opencode/plugins/vibeweaver-audit.js
```

No `DIFF` lines. **PASS — 28/28 identical**

### 12. Release repo state

```text
$ git -C /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo rev-list --left-right --count origin/main...main
0	0
Exit: 0

$ git -C /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo log --oneline -3
db114f0 docs: add W13 release entry
e3baab1 release: W13 v2 positive debt + explicit prompt safety
cc6f0c6 release: W13 v2 explicit prompts + remove JS seal verifier

$ (cd /Users/logan/Documents/DEV/SKILLS/vibeweaver-repo && grep -n "W13" CHANGELOG.md CHANGELOG_zh.md)
CHANGELOG.md:5:## 2026-10-19: W13 — v2 explicit prompts + seal verifier cleanup
CHANGELOG_zh.md:5:## 2026-10-19：W13 — v2 显式提示 + seal verifier 清理
Exit: 0
```

`origin/main...main = 0 0`, HEAD is `db114f0` (newer than the `e3baab1` W13 release), and both bilingual changelogs now carry a W13 entry. **PASS**

### 13. `git status --short` in the dev tree

```text
$ git status --short
?? tests/w13/fcv_report.md
Exit: 0
```

The dev tree is clean except for this report file, which verification is permitted to write. **PASS**

## Acceptance criteria (from `tests/acceptance.md`)

### criterion #1: PASS

Evidence from the selftest run:

```text
PASS  T27c117 v2 explicit trigger + promptable → prompt — action=prompt why=undefined
PASS  T27c118 v2 explicit trigger + model-authored gate still prompts — action=prompt why=undefined
PASS  T27c119 v2 positive silent stop → debt (not ignore) — action=debt why=v2-positive-unverified
PASS  T27c120 v2 positive + readOnly still journals debt — action=debt why=v2-positive-unverified
PASS  T27c121 v2 positive + gate marker still journals debt — action=debt why=v2-positive-unverified
PASS  T27e104 v2 positive + DOC claim journals debt (never silently ignores) — debt=[{"...","kind":"incomplete",...}]
PASS  T27e105 v2 explicit euphemism + model-authored gate still prompts — prompts=1
PASS  T27e106 v2 prompt rejection journals debt instead of burning budget — debt=[{"...","why":"prompt-failed"}]
```

Direct decision check (shared v2 path, including truncation and the model-authored whitelists):

```text
v2 truncation promptable => {"action":"prompt","kind":"truncation"}
v2 positive base => {"action":"debt","why":"v2-positive-unverified","kind":"incomplete"}
v2 positive + DOC => {"action":"debt","why":"v2-positive-unverified","kind":"incomplete"}
v2 positive + gate => {"action":"debt","why":"v2-positive-unverified","kind":"incomplete"}
v2 positive + paused => {"action":"debt","why":"v2-positive-unverified","kind":"incomplete"}
v2 positive + awaiting => {"action":"debt","why":"v2-positive-unverified","kind":"incomplete"}
v2 explicit + gate => {"action":"prompt","kind":"euphemism"}
v2 explicit + paused => {"action":"prompt","kind":"euphemism"}
```

v2 hosts with `session.prompt` post a corrective prompt for explicit euphemism/truncation triggers; every positive silent stop journals debt even with DOC/gate/paused/awaiting; model-authored gate/paused does not suppress an explicit trigger.

### criterion #2: PASS

- No shipped JS verifier: `grep -Rn "verifyEvidenceManifest\|waveCodeFingerprint\|T44a\|T44b\|T44c" scripts vibeweaver-audit.js` → no output, exit 1.
- Current selftest has no `T44` lines; a fresh run prints only `fixture checks: 568, failures: 0, skipped: 1`.
- `- seal:` alone is not completion evidence: `PASS T26b3 \`- seal:\` without a valid manifest → B12 BAD — BAD` (`tests/w13/final-build.log:186`), and a direct `finalRunEvidence` probe returned `{"trusted":false,"reason":"unbound-final-run"}` for a seal-only block while a block with `- assert-run: assert_artifacts.py: all 1 checks pass (exit 0)` returned `{"trusted":true,"reason":"assert-output"}`.
- External integrity check: `python3 scripts/evidence_seal.py --check` → `seal VERIFIED`, exit 0.

### criterion #3: PASS

Full harness is green on the delivered tree:

- selftest: `fixture checks: 568, failures: 0, skipped: 1`, exit 0
- mutation sweep: `44 passed, 0 failed`, exit 0
- compat: `69/71 passed, 2 failed` (`E3`, `G9` only), exit 1
- `assert_artifacts.py --existing --final`: `all 29 checks pass`, exit 0
- secret scan: `clean`, exit 0
- seal: `VERIFIED`, exit 0
- copies: 28/28 `SAME`
- FCV: this report is a pass.

### criterion #4: PASS

Both ADRs remain explicit in `tests/decisions.md`:

```text
300: D-W12-1 | trigger: typed `final-run` + typed `assert_artifacts.py: all N checks pass` can still be forged together | options: (a) accept as residual (b) require a signed run id from a trusted host | chosen: a | why: ...
303: D-W12-4 | trigger: role-less v1 mid-task idle can lose an incomplete-stop prompt | options: (a) preserve write evidence across idle (cross-task false negatives) (b) reset at idle (mid-task false negative) | chosen: b | why: ...
```

They are named ADRs, not unnamed gaps.

## Files changed — `git diff --stat 85c2814..HEAD`

```text
 CHANGELOG.md                       |  21 +-
 VERIFICATION_UPGRADES.md           |   3 +-
 docs/PLAN.md                       |   8 +-
 memory/MEMORY.md                   |   1 +
 memory/fix_w12_leftover_closure.md |   6 +-
 memory/fix_w13_v2_prompts.md       |  37 ++
 scripts/audit_selftest.mjs         |  82 ++--
 scripts/vibeweaver-audit-core.js   |  89 ++---
 tests/acceptance.md                |  15 +-
 tests/decisions.md                 |   4 +-
 tests/evidence_manifest.json       |   2 +-
 tests/fcv_brief.md                 |  23 +-
 tests/verification_log.md          |  20 +-
 tests/w13/baseline-build.log       | 730 ++++++++++++++++++++++++++++++++++++
 tests/w13/final-assert.log         |   3 +
 tests/w13/final-assert2.log        |   3 +
 tests/w13/final-build.log          | 744 +++++++++++++++++++++++++++++++++++++
 tests/w13/green1-compat.log        |  85 +++++
 tests/w13/green1-selftest.log      |   9 +
 tests/w13/green1-sweep.log         |  46 +++
 tests/w13/green2-compat.log        |  85 +++++
 tests/w13/green2-selftest.log      | 596 +++++++++++++++++++++++++++++
 tests/w13/green2-sweep.log         |  46 +++
 tests/w13/green3-selftest.log      | 615 ++++++++++++++++++++++++++++++
 tests/w13/green4-selftest.log      | 613 ++++++++++++++++++++++++++++++
 tests/w13/review_package.md        | 432 +++++++++++++++++++++++++++++
 tests/w13/scan-all.log             |   1 +
 tests/w13/seal-check.log           |   1 +
 tests/w13/seal.log                 |   1 +
 vibeweaver-audit.js                |  43 ++-
 30 files changed, 4222 insertions(+), 142 deletions(-)
```

## Notes

1. **Command 10 literal-scope caveat.** The full-tree grep returns historical/archive hits and this report's own quotation of the removed identifiers. No hit is in shipped code (`scripts/`, `vibeweaver-audit.js`); the JS verifier and its tests are gone from the live tree.
2. **Release-repo working tree.** `git -C .../vibeweaver-repo status --short` shows pre-existing modified `vibeweaver-eval/workspace/iteration-1/runs/*` submodule entries (user work, unrelated to this wave). `origin/main...main` is `0 0`.
3. **Dev tree.** `git status --short` reports only `?? tests/w13/fcv_report.md`; no tracked file was modified by verification.

## Verdict

All four acceptance criteria pass, the full harness is green, all 28 payload/plugin comparisons are byte-identical, the release repo is synced (`0 0`) and both changelogs now name W13.

**FCV: pass**
