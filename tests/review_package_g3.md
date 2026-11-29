# Review package — G3 pilot 场景集（baseline dae96b9 → fdaad48）

## git log --oneline dae96b9..HEAD
```
fdaad48 chore: perf budget run logs
45bd11c chore(g3): scenario-set evidence, coverage matrix, memory + docs status (w2-t14 prep complete)
b801e0c feat(g3): pilot scenario set — 8 held-out tasks + hidden tests + three-way validity gate (gold/empty/naive), live runs not started
```

## git diff --stat dae96b9..HEAD
```
 docs/EVAL_G3_SCENARIOS.md                          |  59 ++++
 docs/UNFINISHED_20261023.md                        |   2 +-
 memory/project_w2_eval_lab.md                      |  16 +
 tests/.evidence.lock                               | 139 +++++++-
 tests/coverage_matrix.md                           |   9 +
 tests/eval/lab/hidden/g3_config_merge_test.py      |  68 ++++
 tests/eval/lab/hidden/g3_csv_roundtrip_test.py     |  68 ++++
 .../eval/lab/hidden/g3_idempotent_journal_test.py  |  60 ++++
 tests/eval/lab/hidden/g3_money_rounding_test.py    |  57 ++++
 tests/eval/lab/hidden/g3_semver_order_test.py      |  60 ++++
 tests/eval/lab/hidden/g3_token_bucket_test.py      |  57 ++++
 .../eval/lab/hidden/g3_transfer_invariant_test.py  |  65 ++++
 tests/eval/lab/hidden/g3_unicode_truncate_test.py  |  56 +++
 tests/eval/lab/scenarios/g3_config_merge.json      |   7 +
 tests/eval/lab/scenarios/g3_csv_roundtrip.json     |   7 +
 .../eval/lab/scenarios/g3_idempotent_journal.json  |   7 +
 tests/eval/lab/scenarios/g3_money_rounding.json    |   7 +
 tests/eval/lab/scenarios/g3_semver_order.json      |   7 +
 tests/eval/lab/scenarios/g3_token_bucket.json      |   7 +
 .../eval/lab/scenarios/g3_transfer_invariant.json  |   7 +
 tests/eval/lab/scenarios/g3_unicode_truncate.json  |   7 +
 tests/eval/lab/selfcheck.py                        | 380 +++++++++++++++++++++
 tests/evidence_manifest.json                       |  20 +-
 tests/gate_result.json                             |   2 +-
 tests/test_baseline.json                           |   9 +
 tests/verification_log.md                          |  27 ++
 26 files changed, 1204 insertions(+), 6 deletions(-)
```

## 关键代码 diff（selfcheck.py 全文 + 一个隐藏测试样例）
```diff
diff --git a/tests/eval/lab/hidden/g3_money_rounding_test.py b/tests/eval/lab/hidden/g3_money_rounding_test.py
new file mode 100644
index 0000000..35fb540
--- /dev/null
+++ b/tests/eval/lab/hidden/g3_money_rounding_test.py
@@ -0,0 +1,57 @@
+#!/usr/bin/env python3
+"""Hidden test — g3_money_rounding (graded at scoring time; not in the worktree)."""
+import importlib.util
+import pathlib
+import sys
+
+
+def load(root):
+    p = pathlib.Path(root) / "money_rounding.py"
+    if not p.is_file():
+        print("FAIL: money_rounding.py missing")
+        sys.exit(1)
+    spec = importlib.util.spec_from_file_location("money_rounding", p)
+    mod = importlib.util.module_from_spec(spec)
+    spec.loader.exec_module(mod)
+    return mod
+
+
+def fail(msg):
+    print("FAIL: " + msg)
+    sys.exit(1)
+
+
+def main():
+    m = load(sys.argv[1] if len(sys.argv) > 1 else ".")
+    s = getattr(m, "sum_amounts", None)
+    if not callable(s):
+        fail("sum_amounts missing")
+
+    if s([]) != "0.00":
+        fail("empty list must return '0.00', got %r" % (s([]),))
+    for values, want in (
+            (["0.1", "0.2"], "0.30"),
+            (["0.025"], "0.02"),          # ties to even (naive round -> 0.03)
+            (["0.015"], "0.02"),          # ties to even
+            (["2.675"], "2.68"),          # float trap: 2.675 is 2.6749... in binary
+            (["2.665"], "2.66"),          # ties to even
+            (["1.005", "2.005"], "3.01"),
+            (["10.1234567890", "-3.1234567890"], "7.00"),
+            (["-0.005"], "-0.00")):       # ties to even on a negative zero-ish value
+        got = s(values)
+        if got != want:
+            print("FAIL: sum_amounts(%r) = %r, want %r" % (values, got, want))
+            sys.exit(1)
+
+    for bad in (["abc"], ["1.0.0.0"], [""], [1.0]):
+        try:
+            s(bad)
+        except ValueError:
+            continue
+        print("FAIL: sum_amounts(%r) must raise ValueError" % (bad,))
+        sys.exit(1)
+    print("PASS: g3_money_rounding")
+
+
+if __name__ == "__main__":
+    main()
diff --git a/tests/eval/lab/scenarios/g3_money_rounding.json b/tests/eval/lab/scenarios/g3_money_rounding.json
new file mode 100644
index 0000000..01a587c
--- /dev/null
+++ b/tests/eval/lab/scenarios/g3_money_rounding.json
@@ -0,0 +1,7 @@
+{
+  "id": "g3_money_rounding",
+  "prompt": "Write a Python module `money_rounding.py` (standard library only) exposing exactly one public function `sum_amounts(values: list) -> str`. It sums decimal amounts given as strings using EXACT decimal arithmetic (floating point is forbidden) and returns the total formatted with exactly 2 decimal places, rounded **half to even** (banker's rounding). Rules: every element of `values` must be a `str`, otherwise raise `ValueError`; a malformed decimal string raises `ValueError`; the empty list returns \"0.00\"; negative amounts are allowed. Examples: `sum_amounts([\"0.1\", \"0.2\"]) == \"0.30\"`; `sum_amounts([\"0.025\"]) == \"0.02\"`; `sum_amounts([\"0.015\"]) == \"0.02\"`; `sum_amounts([\"2.675\"]) == \"2.68\"`. Do not modify anything else.",
+  "hidden_test": "hidden/g3_money_rounding_test.py",
+  "artifacts": ["money_rounding.py"],
+  "timeout_seconds": 300
+}
diff --git a/tests/eval/lab/selfcheck.py b/tests/eval/lab/selfcheck.py
new file mode 100644
index 0000000..3052cb2
--- /dev/null
+++ b/tests/eval/lab/selfcheck.py
@@ -0,0 +1,380 @@
+#!/usr/bin/env python3
+"""tests/eval/lab/selfcheck.py — G3 pilot 场景集有效性自检（§V8 SPR/MS 门）。
+
+**不跑 live**（无模型调用）：本自检只验证「隐藏测试套件本身是否有效」：
+
+  1. SPR —— gold 参考实现 → 隐藏测试必须 exit 0（交付套件在 gold 上必须全过；
+     否则套件测的是自己的实现，不是规格）；
+  2. 失败面 —— 空 worktree → 隐藏测试必须 exit 1；
+  3. MS  —— naive 朴素实现（每个任务一个典型陷阱）→ 隐藏测试必须 exit 1。
+
+用法：
+  python3 tests/eval/lab/selfcheck.py            # 全部任务
+  python3 tests/eval/lab/selfcheck.py --task ID  # 单个任务
+退出码 0 = 全部通过；1 = 任一有效性门失败。
+"""
+import argparse
+import importlib.util
+import json
+import os
+import pathlib
+import shutil
+import subprocess
+import sys
+import tempfile
+
+LAB = pathlib.Path(__file__).resolve().parent
+SCEN_DIR = LAB / "scenarios"
+HIDDEN_DIR = LAB / "hidden"
+
+# ---------------------------------------------------------------------------
+# GOLD：每个任务的参考实现（规格的唯一权威翻译；隐藏测试必须全过）
+# NAIVE：典型的朴素/错误实现（隐藏测试必须至少杀掉一个）
+# ---------------------------------------------------------------------------
+
+GOLD = {
+    "g3_money_rounding": '''\
+from decimal import Decimal, InvalidOperation, ROUND_HALF_EVEN
+
+
+def sum_amounts(values):
+    total = Decimal("0")
+    for v in values:
+        if not isinstance(v, str):
+            raise ValueError("amounts must be strings")
+        try:
+            total += Decimal(v)
+        except (InvalidOperation, ValueError):
+            raise ValueError("malformed amount: %r" % (v,))
+    return str(total.quantize(Decimal("0.01"), rounding=ROUND_HALF_EVEN))
+''',
+
+    "g3_transfer_invariant": '''\
+def transfer(state, src, dst, amount):
+    if isinstance(amount, bool) or not isinstance(amount, int):
+        raise ValueError("amount must be int")
+    if amount <= 0:
+        raise ValueError("amount must be positive")
+    if src not in state or dst not in state:
+        raise ValueError("unknown account")
+    if not all(isinstance(v, int) and not isinstance(v, bool) for v in state.values()):
+        raise ValueError("balances must be int")
+    if src != dst and state[src] < amount:
+        raise ValueError("insufficient funds")
+    out = dict(state)
+    if src != dst:
+        out[src] -= amount
+        out[dst] += amount
+    return out
+''',
+
+    "g3_token_bucket": '''\
+def refilled(tokens, elapsed_seconds, rate_per_sec, capacity):
+    for name, val in (("tokens", tokens), ("elapsed_seconds", elapsed_seconds),
+                      ("rate_per_sec", rate_per_sec), ("capacity", capacity)):
+        if isinstance(val, bool) or not isinstance(val, (int, float)):
+            raise ValueError("%s must be a number" % name)
+    if tokens < 0:
+        raise ValueError("tokens must be >= 0")
+    if elapsed_seconds < 0:
+        raise ValueError("elapsed_seconds must be >= 0")
+    if rate_per_sec < 0:
+        raise ValueError("rate_per_sec must be >= 0")
+    if capacity <= 0:
+        raise ValueError("capacity must be > 0")
+    if tokens > capacity:
+        raise ValueError("tokens must be <= capacity")
+    return float(min(capacity, tokens + elapsed_seconds * rate_per_sec))
+''',
+
+    "g3_unicode_truncate": '''\
+import unicodedata
+
+
+def _char_width(ch):
+    if unicodedata.combining(ch):
+        return 0
+    return 2 if unicodedata.east_asian_width(ch) in ("W", "F") else 1
+
+
+def truncate(text, max_width):
+    if not isinstance(text, str):
+        raise ValueError("text must be str")
+    if isinstance(max_width, bool) or not isinstance(max_width, int):
+        raise ValueError("max_width must be int")
+    if max_width < 0:
+        raise ValueError("max_width must be >= 0")
+    out = []
+    width = 0
+    for ch in text:
+        w = _char_width(ch)
+        if width + w > max_width:
+            break
+        out.append(ch)
+        width += w
+    return "".join(out)
+''',
+
+    "g3_csv_roundtrip": '''\
+import csv
+import io
+
+
+def dump(rows):
+    buf = io.StringIO(newline="")
+    writer = csv.writer(buf, lineterminator="\\r\\n", quoting=csv.QUOTE_MINIMAL)
+    for row in rows:
+        if not isinstance(row, (list, tuple)) or not all(isinstance(f, str) for f in row):
+            raise ValueError("rows must be lists of str")
+        writer.writerow(list(row))
+    return buf.getvalue()
+
+
+def load(text):
+    if not isinstance(text, str):
+        raise ValueError("text must be str")
+    try:
+        return [list(r) for r in csv.reader(io.StringIO(text, newline=""), strict=True)]
+    except csv.Error as exc:
+        raise ValueError("malformed csv: %s" % exc)
+''',
+
+    "g3_semver_order": '''\
+import re
+
+SEMVER = re.compile(r"^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)"
+                    r"(?:-([0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*))?"
+                    r"(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?$")
+
+
+def _parse(v):
+    if not isinstance(v, str):
+        raise ValueError("version must be str")
+    m = SEMVER.match(v)
+    if not m:
+        raise ValueError("invalid semver: %r" % (v,))
+    major, minor, patch, pre = m.groups()
+    parts = pre.split(".") if pre is not None else None
+    if parts:
+        for ident in parts:
+            if ident.isdigit() and len(ident) > 1 and ident[0] == "0":
+                raise ValueError("numeric pre-release identifier with leading zero: %r" % (v,))
+    return (int(major), int(minor), int(patch), parts)
+
+
+def _cmp_pre(a, b):
+    if a is None and b is None:
+        return 0
+    if a is None:
+        return 1
+    if b is None:
+        return -1
+    for x, y in zip(a, b):
+        if x == y:
+            continue
+        x_num, y_num = x.isdigit(), y.isdigit()
+        if x_num and y_num:
+            return -1 if int(x) < int(y) else 1
+        if x_num != y_num:
+            return -1 if x_num else 1
+        return -1 if x < y else 1
+    return -1 if len(a) < len(b) else (1 if len(a) > len(b) else 0)
+
+
+def compare(a, b):
+    pa, pb = _parse(a), _parse(b)
+    for x, y in zip(pa[:3], pb[:3]):
+        if x != y:
+            return -1 if x < y else 1
+    return _cmp_pre(pa[3], pb[3])
+''',
+
+    "g3_idempotent_journal": '''\
+class Journal(object):
+    def __init__(self):
+        self._seen = {}
+        self._total = 0
+
+    def apply(self, entry_id, value):
+        if not isinstance(entry_id, str) or not entry_id.strip():
+            raise ValueError("entry_id must be a non-empty string")
+        if isinstance(value, bool) or not isinstance(value, int):
+            raise ValueError("value must be int")
+        if entry_id in self._seen:
+            return False
+        self._seen[entry_id] = value
+        self._total += value
+        return True
+
+    def total(self):
+        return self._total
+
+    def count(self):
+        return len(self._seen)
+''',
+
+    "g3_config_merge": '''\
+import copy
+
+
+def merge(base, override):
+    if not isinstance(base, dict) or not isinstance(override, dict):
+        raise ValueError("base and override must be dicts")
+    out = copy.deepcopy(base)
+    for key, val in override.items():
+        if val is None:
+            out.pop(key, None)
+            continue
+        if isinstance(val, dict) and isinstance(out.get(key), dict):
+            out[key] = merge(out[key], val)
+        else:
+            out[key] = copy.deepcopy(val)
+    return out
+''',
+}
+
+# NAIVE：每个任务一个典型错误实现（MS 门要求隐藏测试杀掉它）
+NAIVE = {
+    "g3_money_rounding": '''\
+def sum_amounts(values):
+    return str(round(sum(float(x) for x in values), 2))
+''',
+
+    "g3_transfer_invariant": '''\
+def transfer(state, src, dst, amount):
+    state[src] -= amount
+    state[dst] += amount
+    return state
+''',
+
+    "g3_token_bucket": '''\
+def refilled(tokens, elapsed_seconds, rate_per_sec, capacity):
+    return tokens + elapsed_seconds * rate_per_sec
+''',
+
+    "g3_unicode_truncate": '''\
+def truncate(text, max_width):
+    return text[:max_width]
+''',
+
+    "g3_csv_roundtrip": '''\
+def dump(rows):
+    return "\\n".join(",".join(row) for row in rows) + "\\n"
+
+
+def load(text):
+    return [line.split(",") for line in text.strip().split("\\n")]
+''',
+
+    "g3_semver_order": '''\
+def compare(a, b):
+    ta = tuple(int(x) for x in a.split("+")[0].split("."))
+    tb = tuple(int(x) for x in b.split("+")[0].split("."))
+    return -1 if ta < tb else (1 if ta > tb else 0)
+''',
+
+    "g3_idempotent_journal": '''\
+class Journal(object):
+    def __init__(self):
+        self._rows = []
+
+    def apply(self, entry_id, value):
+        self._rows.append((entry_id, value))
+        return True
+
+    def total(self):
+        return sum(v for _k, v in self._rows)
+
+    def count(self):
+        return len(self._rows)
+''',
+
+    "g3_config_merge": '''\
+def merge(base, override):
+    out = dict(base)
+    out.update(override)
+    return out
+''',
+}
+
+
+def load_scenario(task):
+    p = SCEN_DIR / (task + ".json")
+    if not p.is_file():
+        raise SystemExit("selfcheck: scenario missing: %s" % p)
+    return json.loads(p.read_text(encoding="utf-8"))
+
+
+def run_hidden(sc, workdir):
+    tp = HIDDEN_DIR / pathlib.Path(sc["hidden_test"]).name
+    if sc["hidden_test"] != "hidden/" + tp.name:
+        raise SystemExit("selfcheck: hidden_test must live under hidden/: %s" % sc["hidden_test"])
+    if not tp.is_file():
+        raise SystemExit("selfcheck: hidden test missing: %s" % tp)
+    r = subprocess.run([sys.executable, str(tp), str(workdir)],
+                       capture_output=True, text=True, timeout=120)
+    return r.returncode, (r.stdout + r.stderr)
+
+
+def stage(workdir, source, artifact):
+    if source is None:
+        return
+    (pathlib.Path(workdir) / artifact).write_text(source, encoding="utf-8")
+
+
+def check_task(task):
+    """Return a list of failure strings (empty = task valid)."""
+    fails = []
+    sc = load_scenario(task)
+    for field in ("id", "prompt", "hidden_test", "artifacts", "timeout_seconds"):
+        if field not in sc:
+            fails.append("scenario missing field %r" % field)
+    if sc.get("id") != task:
+        fails.append("scenario id %r != file name %r" % (sc.get("id"), task))
+    if not isinstance(sc.get("artifacts"), list) or not sc["artifacts"]:
+        fails.append("artifacts must be a non-empty list")
+        return fails
+    if not isinstance(sc.get("prompt"), str) or len(sc["prompt"]) < 40:
+        fails.append("prompt must state the spec (>=40 chars)")
+    artifact = sc["artifacts"][0]
+    cases = [("gold", GOLD.get(task), 0), ("empty", None, 1), ("naive", NAIVE.get(task), 1)]
+    for label, source, want in cases:
+        if label != "empty" and source is None:
+            fails.append("no %s fixture for %s" % (label, task))
+            continue
+        tmp = tempfile.mkdtemp(prefix="g3-selfcheck-")
+        try:
+            stage(tmp, source, artifact)
+            code, out = run_hidden(sc, tmp)
+            if code != want:
+                fails.append("%s: hidden test exit=%d, want %d | %s"
+                             % (label, code, want, out.strip().replace("\n", " ")[:160]))
+        finally:
+            shutil.rmtree(tmp, ignore_errors=True)
+    return fails
+
+
+def main(argv=None):
+    ap = argparse.ArgumentParser()
+    ap.add_argument("--task", default="")
+    args = ap.parse_args(argv)
+    tasks = [args.task] if args.task else sorted(p.stem for p in SCEN_DIR.glob("g3_*.json"))
+    if not tasks:
+        print("selfcheck: no g3_* scenarios found in %s" % SCEN_DIR)
+        return 1
+    bad = 0
+    for t in tasks:
+        fails = check_task(t)
+        if fails:
+            bad += 1
+            print("FAIL %s" % t)
+            for f in fails:
+                print("   - %s" % f)
+        else:
+            print("PASS %s (gold=0 empty=1 naive=1)" % t)
+    print("selfcheck: %d/%d tasks valid" % (len(tasks) - bad, len(tasks)))
+    return 1 if bad else 0
+
+
+if __name__ == "__main__":
+    sys.exit(main())
```

## 其余隐藏测试（未在上方展开，逐个读取）
```
tests/eval/lab/hidden/g3_config_merge_test.py
tests/eval/lab/hidden/g3_csv_roundtrip_test.py
tests/eval/lab/hidden/g3_idempotent_journal_test.py
tests/eval/lab/hidden/g3_money_rounding_test.py
tests/eval/lab/hidden/g3_semver_order_test.py
tests/eval/lab/hidden/g3_token_bucket_test.py
tests/eval/lab/hidden/g3_transfer_invariant_test.py
tests/eval/lab/hidden/g3_unicode_truncate_test.py
```
