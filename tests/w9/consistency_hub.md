# Consistency Hub — W9 shared-script payload fixes

Source of truth: `docs/PLAN_vibeweaver_payload_fixes_20261019.md` + this wave's code.

| entity | canonical spelling/value/type | source of truth |
|---|---|---|
| Generic key list (both scanners) | `api[_-]?key｜apikey｜secret｜password｜passwd｜pwd｜token｜credential｜private[_-]?key｜access[_-]?key` (identical) | `scripts/scan_secrets.py` RULES · `scripts/assert_artifacts.py` GENERIC_KV |
| Benign key suffixes | `*_ALPHABET` / `*_CHARSET` / `*_CHARACTERS` are constants; `*_LENGTH` / `*_LEN` / `*_DIGITS` are benign only for numeric values | both scripts |
| Approval metadata | `- secret-approved:` skips the GENERIC rule only; named key shapes (AWS/sk/PEM/JWT) still scan the line | both scripts |
| Path-shaped value | `/`-prefixed value is exempt only for path-typed keys (`pwd|path|dir|home|cwd|root|file`); `~`/`$`/drive prefixes cannot reach the value class | both scripts |
| Reference expression | UNQUOTED value is exempt only as a call/index (`getenv(`, `environ[`) or a dotted chain of identifiers rooted at `os|process|config|self|settings|env|this|window|globalThis|sys|import`; a plain dotted literal is NOT exempt | both scripts |
| Canonical assert script | `scripts/assert_artifacts.py` is authoritative; `tests/assert_artifacts.py` is the project copy | `script/linux/project_build.sh` |
| Installed skill | `~/.config/opencode/skills/vibeweaver/scripts/` | plan §5 |
| Eval snapshot | `vibeweaver-eval/configs/fn_latest/opencode/skills/vibeweaver/scripts/` | plan §5 |
| Task canonicals | `vibeweaver-eval/suite/tasks/compliance_{pricing_tier,refund_flow,password_reset}/canonical/assert_artifacts.py` | plan §5 |
| Task pin | `task.json > compliance.canonical_assert_sha` = sha256(canonical/assert_artifacts.py) | W8 pin |
| Sync checker | `python3 tests/sync_skill.py` exit 0 = all copies + pins agree | this wave |
| Gate interpreter flags | `python3 -S -I` for `runAssert` / inline asserts (P1) — deferred (D-W9-3) | `vibeweaver-gate.js` |
