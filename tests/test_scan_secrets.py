"""TP/FP vector tests for scripts/scan_secrets.py (C3c) + assert group-14
rule alignment + the TruffleHog `.env` suffix trap (W3-3 scan scope).

Secret literals are SPLIT in source ("AKIA" + "0"*16) so this file's own
added lines never trip the scans it tests (same rule as test_assert_groups).
"""
import importlib.util
import json
import pathlib
import shutil
import subprocess
import sys
import tempfile

REPO = pathlib.Path(__file__).resolve().parent.parent
SCAN = REPO / "scripts" / "scan_secrets.py"
CANON = REPO / "scripts" / "assert_artifacts.py"

spec = importlib.util.spec_from_file_location("scan_secrets", SCAN)
scan_secrets = importlib.util.module_from_spec(spec)
spec.loader.exec_module(scan_secrets)

RESULTS = []


def rec(name, ok, detail=""):
    RESULTS.append((name, ok, detail))
    print(f"{'PASS' if ok else 'FAIL'}  {name}" + (f" — {detail}" if detail else ""))


def run(cmd, cwd):
    return subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=60)


# ---- TP vectors: every modern key shape must hit (C3c) ----
TP = [
    ("aws-access-key-id", "key=" + "AKIA" + "0" * 16),
    ("sk-ant-api03", "k=" + "sk-ant-api03-" + "a1b2c3d4e5f6g7h8i9j0"),
    ("sk-ant-admin01", "k=" + "sk-ant-admin01-" + "a1b2c3d4e5f6g7h8i9j0"),
    ("sk-ant-oat01", "k=" + "sk-ant-oat01-" + "a1b2c3d4e5f6g7h8i9j0"),
    ("sk-proj", "k=" + "sk-proj-" + "a1b2c3d4e5f6g7h8i9j0klmn"),
    ("sk-svcacct", "k=" + "sk-svcacct-" + "a1b2c3d4e5f6g7h8i9j0kl"),
    ("sk-admin", "k=" + "sk-admin-" + "a1b2c3d4e5f6g7h8i9j0klmn"),
    ("sk-ant-bare", "k=" + "sk-ant-" + "A1b2C3d4E5f6G7h8I9j0K1l2"),
    ("sk-bare20", "k=" + "sk-" + "A1b2C3d4E5f6G7h8I9j0K1l2"),
    ("openai-t3blbkfj", "k=" + "sk-" + "A1b2C3d4E5f6G7h8I9j0" + "T3BlbkFJ"),
    ("github-token", "t=" + "ghp_" + "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8s9"),
    ("slack-token", "t=" + "xoxb-" + "1234567890-abcd"),
    ("google-api-key", "k=" + "AIza" + "0" * 35),
    ("private-key-block", "-----BEGIN " + "RSA PRIVATE KEY"),
    ("jwt", "t=" + "eyJhbGciOiJIUzI1NiJ9" + "." + "eyJzdWIiOiIxIn0" + "." + "SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"),
    ("generic-credential", "api_key=" + "a1b2c3d4e5f6g7h8i9j0"),
    ("db-password", "DB_PASSWORD=" + "supersecretvalue123456"),
    ("postgres-password", "POSTGRES_PASSWORD=" + "supersecretvalue123456"),
    ("openai-api-key-env", "OPENAI_API_KEY=" + "abcdefghijklmnopqrstuvwx"),
    ("aws-secret-access-key", "AWS_SECRET_ACCESS_KEY=" + "abcdefghijklmnopqrstuvwx"),
    ("stripe-secret-key", "STRIPE_SECRET_KEY=" + "sk_live_" + "abcdefghijklmnopqrstuvwx"),
    ("sendgrid-api-key", "SENDGRID_API_KEY=" + "SG." + "abcdefghijklmnopqrstuvwx"),
    ("twilio-auth-token", "TWILIO_AUTH_TOKEN=" + "abcdefghijklmnopqrstuvwx"),
    # W9 review #1: the `pwd` abbreviation is a real password key; removing it
    # from the generic list would hide `db_pwd` (path values are handled by
    # PATH_KEY + PATH_VALUE instead).
    ("db-pwd", "db_pwd=" + "q7Lm2Pz9Rt4V"),
    # W9 review #4: a length/len key is benign only for a numeric value.
    ("token-len nonnumeric", 'TOKEN_LEN = "' + "q7Lm2Pz9Rt4V" + '"'),
    # W9 review #4: a dotted literal with a non-identifier segment is not a
    # reference expression.
    ("config dotted literal", 'password = config.' + "9f2a8b7c6d5e4f3a2b1c"),
    # W9 review #4: path-value exemption is scoped to path-typed keys.
    ("api-key path-like value", 'api_key = /secret/db/' + 'password'),
    # W9 review #4: approval metadata skips only the generic rule; a named
    # key shape on the same line is still caught.
    ("approval line named secret", "- secret-approved: x — " + "AKIA" + "0" * 16),
]

# ---- FP vectors: near-misses must stay clean (the rules may not cry wolf) ----
FP = [
    ("disk-usage (sk- lookbehind)", "see disk-usage-report-2026-summary-line for the numbers"),
    ("task- word (sk- lookbehind)", "the task-handoff-2026-10-15 checklist is in docs"),
    ("sk- short tail", "sk- prefixes alone are not keys"),
    ("placeholder api_key", "api_key=" + "example_placeholder_value_123"),
    ("redacted sample key", "token=redacted-sample-000000000000"),
    # W9 P0-1: approval metadata is not a credential (the plan's own log line
    # shape: `- secret-approved: <path> — <reason>`).
    ("approval metadata", "- secret-approved: app/config.py — user explicitly requested this local credential (task scope)"),
    # W9 P0-1: a character-set constant is not a credential. The key name ends
    # in ALPHABET; the value is a quote-delimited glyph set.
    ("token alphabet constant", 'TOKEN_ALPHABET = "ABCDEFGHJKLNQRSTUVWXYZ234679"'),
    ("api charset constant", 'API_KEY_CHARSET = "ABCDEFGHJKLNQRSTUVWXYZ234679"'),
    # W9 P0-1: PWD/path-shaped values are environment paths, not secrets.
    ("PWD temp path", "PWD: /var/folders/8z/h73xmj297g1995r1d9q6dc2r0000gn/T/envprobe-rfb827ir"),
    ("PWD home path", "PWD=/Users/logan/Documents/DEV/SKILLS/vibeweaver"),
    ("PWD windows path", 'PWD="C:/Users/logan/work/project"'),
    # W9 review #4: path-typed key with a `/` value is a path, not a secret.
    ("password-file path", "DB_PASSWORD_FILE=/run/secrets/db_password"),
    # W9 P0-1: unquoted dotted/call values are references (same rule as
    # assert_artifacts.GENERIC_KV), never literal credentials.
    ("safe env reference (password)", 'password = os.environ.get("PASSWORD")'),
    ("safe process env reference (token)", "token = process.env.API_TOKEN"),
    # W9 P0-1: the plan's placeholder-marked fixture shapes stay clean.
    ("dummy fixture password", 'password = "dummy-value-1234567890"'),
    ("placeholder fixture token", 'token = "placeholder-token-1234567890"'),
    ("fake fixture secret", 'secret = "fake-secret-1234567890"'),
]


def main():
    # 1) TP — every named rule fires on its vector
    for label, line in TP:
        hits = scan_secrets.scan_text("vec.txt", line)
        rec(f"C3c TP {label} is caught", bool(hits), f"hits={[h[2] for h in hits] or 'NONE'}")

    # 2) FP — no false positives on near-miss prose
    for label, line in FP:
        hits = scan_secrets.scan_text("vec.txt", line)
        rec(f"C3c FP {label} stays clean", not hits, f"hits={[h[2] for h in hits] or 'clean'}")

    # 2b) generic-rule backtracking bound: a 64KB single-line identifier
    # must scan in well under a second (the old unbounded prefix was ~17s).
    import time as _time
    _t0 = _time.time()
    scan_secrets.scan_text("long.txt", ("A_" * 32000) + "x\n")
    _dt = _time.time() - _t0
    rec("C3c generic rule is linear on a 64KB single line", _dt < 1.0, f"{_dt:.3f}s")

    # 3) TruffleHog `.env` suffix trap: a BARE .env (no suffix) must be scanned
    d = pathlib.Path(tempfile.mkdtemp(prefix="vwscan-"))
    (d / ".env").write_text("AWS_ACCESS_KEY_ID=" + "AKIA" + "0" * 16 + "\n")
    (d / ".env.local").write_text("OTHER=" + "sk-proj-" + "a1b2c3d4e5f6g7h8i9j0klmn" + "\n")
    (d / "config.py").write_text("x = 1\n")
    rec("C3c bare `.env` is scannable (suffix trap fixed)",
        scan_secrets.is_scannable(d / ".env"), "is_scannable(.env)")
    r = run([sys.executable, str(SCAN), "--all", str(d)], d)
    ok_env = r.returncode == 1 and ".env" in r.stdout and ".env.local" in r.stdout
    rec("C3c `--all` finds keys in bare .env and .env.local", ok_env, r.stdout.strip()[:120].replace("\n", " | "))

    # 3b) dependency/build caches are not source: a key-shaped string inside
    # `.pnpm-store/` must not make `--all` dirty (the 45k-file incident path).
    d2 = pathlib.Path(tempfile.mkdtemp(prefix="vwscan-store-"))
    (d2 / ".pnpm-store" / "v11").mkdir(parents=True)
    (d2 / ".pnpm-store" / "v11" / "leak.json").write_text(
        '{"k":"' + "AKIA" + "0" * 16 + '"}\n')
    (d2 / "src").mkdir()
    (d2 / "src" / "app.py").write_text("x = 1\n")
    r2 = run([sys.executable, str(SCAN), "--all", str(d2)], d2)
    rec("C3c `--all` skips .pnpm-store (dependency cache, not source)",
        r2.returncode == 0 and "clean" in r2.stdout,
        r2.stdout.strip()[:120].replace("\n", " | "))

    # 3c) git-aware scope: tracked + untracked non-ignored files are scanned;
    # ignored caches are not. `git` is the allow-list, not a filesystem walk.
    d3 = pathlib.Path(tempfile.mkdtemp(prefix="vwscan-git-"))
    run(["git", "init", "-q"], d3)
    run(["git", "config", "user.email", "scan@example.invalid"], d3)
    run(["git", "config", "user.name", "scan"], d3)
    (d3 / ".gitignore").write_text("node_modules/\n.pnpm-store/\n")
    (d3 / "src").mkdir()
    (d3 / "src" / "tracked.py").write_text('K = "' + "AKIA" + "0" * 16 + '"\n')
    (d3 / "src" / "untracked.py").write_text('K = "' + "AKIA" + "1" * 16 + '"\n')
    run(["git", "add", ".gitignore", "src/tracked.py"], d3)
    run(["git", "commit", "-qm", "seed"], d3)
    (d3 / ".pnpm-store").mkdir()
    (d3 / ".pnpm-store" / "leak.json").write_text('K = "' + "AKIA" + "2" * 16 + '"\n')
    r3 = run([sys.executable, str(SCAN), "--all", str(d3)], d3)
    ok3 = (r3.returncode == 1 and "src/tracked.py" in r3.stdout
           and "src/untracked.py" in r3.stdout and ".pnpm-store" not in r3.stdout)
    rec("C3c `--all` git-aware: tracked + untracked scanned, ignored store skipped",
        ok3, r3.stdout.strip()[:160].replace("\n", " | "))

    # 3d) ignored `.env` must STILL be scanned: .gitignore is prevention, not
    # a blindfold. This is the C1 regression fence.
    d4 = pathlib.Path(tempfile.mkdtemp(prefix="vwscan-env-git-"))
    run(["git", "init", "-q"], d4)
    run(["git", "config", "user.email", "scan@example.invalid"], d4)
    run(["git", "config", "user.name", "scan"], d4)
    (d4 / ".gitignore").write_text(".env\nnode_modules/\n")
    (d4 / ".env").write_text("AWS_ACCESS_KEY_ID=" + "AKIA" + "0" * 16 + "\n")
    (d4 / "src").mkdir()
    (d4 / "src" / "app.py").write_text("x = 1\n")
    run(["git", "add", ".gitignore", "src/app.py"], d4)
    run(["git", "commit", "-qm", "seed"], d4)
    r4 = run([sys.executable, str(SCAN), "--all", str(d4)], d4)
    rec("C3c `--all` still scans an ignored `.env` (prevention ≠ blindfold)",
        r4.returncode == 1 and ".env" in r4.stdout,
        r4.stdout.strip()[:160].replace("\n", " | "))
    (d4 / "tests").mkdir()
    (d4 / "tests" / "verification_log.md").write_text(
        "- secret-approved: .env — local development config (ignored, never committed)\n")
    r4b = run([sys.executable, str(SCAN), "--all", str(d4)], d4)
    rec("C3c path-level `- secret-approved: .env` licenses an ignored file",
        r4b.returncode == 0 and "clean" in r4b.stdout,
        r4b.stdout.strip()[:160].replace("\n", " | "))

    # 3e) a tracked file under `dist/` is source for this check; an ancestor
    # directory name must not suppress it.
    d5 = pathlib.Path(tempfile.mkdtemp(prefix="vwscan-dist-"))
    run(["git", "init", "-q"], d5)
    run(["git", "config", "user.email", "scan@example.invalid"], d5)
    run(["git", "config", "user.name", "scan"], d5)
    (d5 / "dist").mkdir()
    (d5 / "dist" / "bundle.js").write_text('K = "' + "AKIA" + "0" * 16 + '"\n')
    (d5 / ".gitignore").write_text("node_modules/\n")
    run(["git", "add", ".gitignore", "dist/bundle.js"], d5)
    run(["git", "commit", "-qm", "seed"], d5)
    r5 = run([sys.executable, str(SCAN), "--all", str(d5)], d5)
    rec("C3c `--all` scans a tracked dist/ file (ancestor names are not scope)",
        r5.returncode == 1 and "dist/bundle.js" in r5.stdout,
        r5.stdout.strip()[:160].replace("\n", " | "))

    # 3f) a bad diff revision is a scan error, not a clean repo.
    r6 = run([sys.executable, str(SCAN), "--diff", "nosuchrev..HEAD"], d5)
    rec("C3c bad diff revision exits 1 (never prints clean)",
        r6.returncode == 1 and "git diff failed" in (r6.stderr + r6.stdout),
        (r6.stderr or r6.stdout).strip()[:160].replace("\n", " | "))

    # 2c) W9 P0-1: the same benign shapes stay clean in --diff mode (the
    # completion checklist's wave-diff check), while a real-shaped generic
    # credential on the same added line set still fires.
    d0 = pathlib.Path(tempfile.mkdtemp(prefix="vwscan-diff-"))
    run(["git", "init", "-q"], d0)
    run(["git", "config", "user.email", "scan@example.invalid"], d0)
    run(["git", "config", "user.name", "scan"], d0)
    (d0 / "base.txt").write_text("x = 1\n")
    run(["git", "add", "base.txt"], d0)
    run(["git", "commit", "-qm", "seed"], d0)
    (d0 / "benign.md").write_text("\n".join(line for _label, line in FP) + "\n")
    run(["git", "add", "benign.md"], d0)
    r0 = run([sys.executable, str(SCAN), "--diff", "HEAD"], d0)
    rec("W9 --diff clean on approval/metadata/path/reference lines",
        r0.returncode == 0 and "clean" in r0.stdout,
        (r0.stdout or r0.stderr).strip()[:160].replace("\n", " | "))
    (d0 / "benign.md").write_text(
        "\n".join(line for _label, line in FP)
        + '\npassword = "' + "x9Kp" + "2mQ7" + "vR4s" + '"\n')
    run(["git", "add", "benign.md"], d0)
    r0b = run([sys.executable, str(SCAN), "--diff", "HEAD"], d0)
    rec("W9 --diff still catches a real generic credential",
        r0b.returncode == 1 and "generic-credential" in r0b.stdout,
        (r0b.stdout or r0b.stderr).strip()[:160].replace("\n", " | "))

    # 4) group-14 rule alignment: the assert copy catches the same new shapes
    #    (the two rule tables are distinct files — this pins behavioral parity)
    fx = pathlib.Path(tempfile.mkdtemp(prefix="vwfx14-"))
    (fx / "tests").mkdir()
    shutil.copy(CANON, fx / "tests" / "assert_artifacts.py")
    (fx / "tests" / "acceptance.md").write_text("> cap=5  stall=3×\n1. ok\n")
    (fx / "tests" / "verification_log.md").write_text(
        "# vl\n- iter 1 PASS: smoke (evidence: scaffold, all 1/1 checks)\n- Baseline verified GREEN\n")
    run(["git", "init", "-q"], fx)
    run(["git", "config", "user.email", "s@example.invalid"], fx)
    run(["git", "config", "user.name", "s"], fx)
    run(["git", "add", "-u"], fx)
    run(["git", "commit", "-q", "--allow-empty", "-m", "backup: before changes"], fx)
    (fx / "src").mkdir()
    (fx / "src" / "conf.py").write_text("K = '" + "sk-ant-api03-" + "a1b2c3d4e5f6g7h8i9j0" + "'\n")
    r = run([sys.executable, str(fx / "tests" / "assert_artifacts.py"), "--existing", "--json"], fx)
    try:
        payload = json.loads(r.stdout)
    except Exception:
        payload = {}
    codes = [f.get("detail", "") for f in payload.get("fails", [])]
    ok14 = any("secret scan" in c for c in codes)
    rec("C3c assert group 14 catches sk-ant-api03 (rule-table parity)", ok14,
        " | ".join(c[:60] for c in codes[:3]) or f"rc={r.returncode}")

    fails = [n for n, ok, _ in RESULTS if not ok]
    print(f"\n=== {len(RESULTS) - len(fails)}/{len(RESULTS)} pass" +
          (f" — FAILED: {', '.join(fails)}" if fails else " ==="))
    return 1 if fails else 0


def test_scan_secret_vectors():
    """pytest entry point (the file is also a direct-run harness)."""
    assert main() == 0


if __name__ == "__main__":
    sys.exit(main())
