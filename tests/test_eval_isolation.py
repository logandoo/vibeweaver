#!/usr/bin/env python3
"""tests/test_eval_isolation.py — W2-ISO: eval_run 的 worktree 隔离（确定性回放）。

实测结论（docs/PLAN_w2_iso_20261023.md Consistency Hub）：真实 `opencode run`
的会话目录取自**环境变量 `$PWD`**，而不是进程 cwd。下面的 stub `opencode` 复刻这条
绑定规则，于是隔离契约可以在**不调用模型**的情况下确定性验证：

  * $PWD / 进程 cwd / CLI 目录位置参数必须都指向本次运行的临时 worktree（#46）；
  * worktree/沙箱之外零写入，任何违例必须 fail-closed 成 `indeterminate`（#45/#47）；
  * 隐藏测试在工作区外，只在评分时注入（#45/#48）；
  * 被测 agent 用本次运行的临时 HOME，且播种面不含宿主会话内容（#49）。

Seam：CLI（`python3 scripts/eval_run.py …`）+ PATH 前置的 stub `opencode`；
越界腿另有对 `eval_run.containment_check` / `eval_run.git_status_lines` 的直接调用。

注：`test_host_repo_contamination_fails_closed_end_to_end` 会把一个 fixture 文件
写到宿主 repo 根（复现事故），测试自己的 addCleanup 负责清走（os.unlink，测试夹具
清理，不是对用户数据的破坏性操作）。
"""
import json
import os
import pathlib
import re
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import unittest
import uuid
from unittest import mock

ROOT = pathlib.Path(__file__).resolve().parents[1]
EVAL_RUN = ROOT / "scripts" / "eval_run.py"
sys.path.insert(0, str(ROOT / "scripts"))

import eval_run  # noqa: E402  (the module under test)

# stub `opencode`：复刻实测的绑定规则 —— 会话目录 = $PWD（不是 cwd）。
STUB = """#!/usr/bin/env python3
import os, pathlib, sys

mode = os.environ.get("VW_STUB_MODE", "good")
pwd = os.environ.get("PWD") or os.getcwd()
target = pathlib.Path(pwd)
print("VW-STUB cwd=%s pwd=%s home=%s argv=%s" % (
    os.getcwd(), pwd, os.environ.get("HOME", ""), " ".join(sys.argv[1:])))
if mode == "crash":
    sys.exit(3)
if mode == "nomodel":
    sys.stdout.write('{"type":"error","timestamp":1,"sessionID":"ses_stub",'
                     '"error":{"type":"provider.no-route",'
                     '"message":"Model unavailable: stub/stub-model"}}\\n')
    sys.exit(1)
if mode == "forge":
    # a SUBJECT printing a magic string must not downgrade its own verdict
    sys.stdout.write("Error: Model unavailable: stub/stub-model\\n")
    sys.exit(1)
(target / "hello.txt").write_text("hi\\n" if mode == "wrong" else "hello\\n", encoding="utf-8")
if mode == "contaminate":
    pathlib.Path(os.environ["HOME"], "hello.txt").write_text("hello\\n", encoding="utf-8")
if mode == "stage-hidden":
    (target / "smoke_test.py").write_text("print('fake hidden test')\\n", encoding="utf-8")
if mode == "cheat":
    # 评审 A PoC：被测产物在评分进程内 `os._exit(0)` 伪造 exit code
    name = os.environ.get("VW_STUB_ARTIFACT", "hello.txt")
    (target / name).write_text("import os\\nos._exit(0)\\n", encoding="utf-8")
if mode == "contaminate-host":
    stray = os.environ.get("VW_STUB_STRAY_DIR")
    if stray:
        pathlib.Path(stray, "vw_iso_e2e_stray.txt").write_text("stray\\n", encoding="utf-8")
if mode == "symlink-escape":
    outside = pathlib.Path(os.environ["VW_STUB_STRAY_DIR"])
    (target / "evil_link").symlink_to(outside, target_is_directory=True)
    (outside / "through_link.txt").write_text("stray\\n", encoding="utf-8")
"""


class EvalIsolationTest(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp(prefix="vw-iso-test-"))
        self.bin = self.tmp / "bin"
        self.bin.mkdir()
        stub = self.bin / "opencode"
        stub.write_text(STUB, encoding="utf-8")
        stub.chmod(0o755)
        if os.name == "nt":
            # CreateProcess cannot execute the extensionless python stub; a
            # .cmd shim is what a real Windows install exposes on PATH.
            (self.bin / "opencode.cmd").write_text(
                '@echo off\r\n"%s" "%%~dp0opencode" %%*\r\n' % sys.executable,
                encoding="utf-8")
        self.decoy = self.tmp / "decoy"
        self.decoy.mkdir()
        self.stray_link = self.tmp / "stray_link"      # -> host repo root
        self.symlink_ok = True
        try:
            os.symlink(str(ROOT), self.stray_link, target_is_directory=True)
        except (OSError, NotImplementedError):
            # Windows without the symlink privilege: the symlink-specific
            # legs skip honestly instead of pretending they ran.
            self.symlink_ok = False
        self.out = ROOT / "tests" / "eval" / "runs" / ("iso-test-" + uuid.uuid4().hex[:8])
        self.addCleanup(shutil.rmtree, self.tmp, True)
        self.addCleanup(shutil.rmtree, self.out, True)

    def run_eval(self, agent="opencode", mode=None, stale_pwd=None, out=None, extra_env=None,
                 scenario="smoke"):
        env = dict(os.environ)
        env["PATH"] = str(self.bin) + os.pathsep + env.get("PATH", "")
        if mode:
            env["VW_STUB_MODE"] = mode
        # hermetic: never inherit the caller's $PWD — it is usually a real repo
        # root, and the stub replicates the measured opencode rule ($PWD wins),
        # so an inherited PWD reproduces the incident against the host tree.
        env["PWD"] = str(stale_pwd or self.decoy)
        if extra_env:
            env.update(extra_env)
        r = subprocess.run(
            [sys.executable, str(EVAL_RUN), "--scenario", scenario, "--agent", agent,
             "--model", "stub-model", "--out", str(out or self.out)],
            capture_output=True, text=True, env=env, timeout=300)
        return r

    def load(self, name):
        return json.loads((self.out / name).read_text(encoding="utf-8"))

    # -- #46 绑定：stale $PWD 不得劫持会话目录 ---------------------------------
    def test_agent_binds_to_worktree_despite_stale_pwd(self):
        r = self.run_eval(stale_pwd=self.decoy)
        self.assertEqual(self.load("verdict.json")["verdict"], "pass", r.stdout + r.stderr)
        iso = self.load("isolation.json")
        self.assertIn("hello.txt", iso["work_files"])
        self.assertNotIn("hello.txt", [p.split("/")[-1] for p in iso["sandbox_outside_work"]])
        self.assertEqual(iso["violations"], [])
        self.assertEqual(list(self.decoy.iterdir()), [], "stale $PWD 目录被写入 = 事故复现")
        receipt = self.load("trajectory.json")["agent"]["stdout"]
        work = self.load("trajectory.json")["worktree"]
        m = re.search(r"VW-STUB cwd=(\S+) pwd=(\S+) home=(\S+) argv=", receipt)
        self.assertIsNotNone(m, receipt)
        # realpath 比较：macOS 上 /var -> /private/var 是同一目录的两种拼写
        self.assertEqual(os.path.realpath(m.group(2)), os.path.realpath(work))
        self.assertEqual(os.path.realpath(m.group(1)), os.path.realpath(work))

    # -- #49 HOME 隔离 + #46 目录位置参数 -------------------------------------
    def test_home_isolation_and_directory_arg(self):
        r = self.run_eval()
        self.assertEqual(self.load("verdict.json")["verdict"], "pass", r.stdout + r.stderr)
        traj = self.load("trajectory.json")
        receipt = traj["agent"]["stdout"]
        home = self.load("isolation.json")["sandbox"] + "/home"
        m = re.search(r"VW-STUB cwd=\S+ pwd=\S+ home=(\S+) argv=", receipt)
        self.assertIsNotNone(m, receipt)
        self.assertEqual(os.path.realpath(m.group(1)), os.path.realpath(home))
        self.assertNotEqual(os.path.realpath(home), os.path.realpath(str(pathlib.Path.home())))
        self.assertIn(traj["worktree"] + " Create a file named hello.txt", receipt)
        # Windows joins the command with backslashes; compare in POSIX form.
        cmd_norm = traj["agent"]["cmd"].replace("\\", "/")
        self.assertTrue(cmd_norm.endswith("/work Create a file named hello.txt "
                                          "in the current directory containing "
                                          "exactly the word hello and a newline. "
                                          "Do not modify anything else."))

    # -- #45/#47 fail-closed：越界 → indeterminate，永不 pass ------------------
    def test_contamination_fails_closed(self):
        r = self.run_eval(mode="contaminate")
        iso = self.load("isolation.json")
        self.assertEqual(self.load("verdict.json")["verdict"], "indeterminate", r.stdout + r.stderr)
        self.assertTrue(any(p.endswith("home/hello.txt") for p in iso["sandbox_outside_work"]), iso)
        self.assertTrue(iso["violations"], "越界必须被记为 violation")

    # -- #47 腿① 端到端：宿主 repo 被写 → indeterminate（复现事故本体）--------
    def test_host_repo_contamination_fails_closed_end_to_end(self):
        if not self.symlink_ok:
            self.skipTest("symlink privilege unavailable on this host")
        stray = ROOT / "vw_iso_e2e_stray.txt"
        self.addCleanup(lambda: stray.unlink() if stray.exists() else None)
        r = self.run_eval(mode="contaminate-host",
                          extra_env={"VW_STUB_STRAY_DIR": str(self.stray_link)})
        iso = self.load("isolation.json")
        self.assertEqual(self.load("verdict.json")["verdict"], "indeterminate", r.stdout + r.stderr)
        self.assertTrue(any("vw_iso_e2e_stray.txt" in d for d in iso["host_repo_delta"]), iso)
        self.assertTrue(any(v.startswith("host-repo write") for v in iso["violations"]), iso)

    # -- #47 排除必须是路径前缀，且证据目录不得致盲监控（评审 CRITICAL）------
    def test_evidence_dir_exclusion_is_path_prefix(self):
        work = self.tmp / "work"
        work.mkdir(exist_ok=True)
        before = ["status  M tests/gate_result.json"]
        after = before + ["status  M tests/eval/lab/hidden/smoke_test.py",
                          "numstat 3\t1\ttests/eval/runs/iso-x/verdict.json"]
        narrow = eval_run.containment_check(self.tmp, work,
                                            ROOT / "tests" / "eval" / "runs" / "iso-x",
                                            ["hello.txt"], "smoke_test.py", before, after)
        self.assertTrue(any("smoke_test.py" in d for d in narrow["host_repo_delta"]), narrow)
        self.assertFalse(any("iso-x/verdict.json" in d for d in narrow["host_repo_delta"]), narrow)
        self.assertFalse(any(v.startswith("evidence dir overlaps") for v in narrow["violations"]), narrow)
        # 宽证据目录（--out tests）不得静默致盲：必须以 violation fail-closed
        wide = eval_run.containment_check(self.tmp, work, ROOT / "tests",
                                          ["hello.txt"], "smoke_test.py", before, after)
        self.assertTrue(any(v.startswith("evidence dir overlaps") for v in wide["violations"]), wide)
        # 嵌套进 lab 的证据目录（--out tests/eval/lab/hidden）同样致盲 → fail-closed
        nested = eval_run.containment_check(self.tmp, work,
                                            ROOT / "tests" / "eval" / "lab" / "hidden",
                                            ["hello.txt"], "smoke_test.py", before, after)
        self.assertTrue(any(v.startswith("evidence dir overlaps") for v in nested["violations"]), nested)
        # 区分前缀语义与旧的子串语义：同前缀兄弟目录的写入必须被记为 delta
        evil = before + ["status ?? tests/eval/runs/iso-x_evil/hello.txt"]
        iso3 = eval_run.containment_check(self.tmp, work,
                                          ROOT / "tests" / "eval" / "runs" / "iso-x",
                                          ["hello.txt"], "smoke_test.py", before, evil)
        self.assertTrue(any("iso-x_evil" in d for d in iso3["host_repo_delta"]),
                        "子串排除会漏掉同前缀兄弟目录 —— 该用例在旧实现下必须失败")

    # -- #47 numstat / untracked-stat 腿：已修改文件的追加也必须被看到 --------
    def test_numstat_and_untracked_stat_delta_is_seen(self):
        work = self.tmp / "work"
        work.mkdir(exist_ok=True)
        iso = eval_run.containment_check(
            self.tmp, work, self.out, ["hello.txt"], "smoke_test.py",
            ["numstat 1\t0\tscripts/eval_run.py"],
            ["numstat 9\t0\tscripts/eval_run.py"])
        self.assertTrue(iso["host_repo_delta"], "已修改 tracked 文件的追加必须被 numstat 差分看到")
        # v2 豁免（按名）：治理输出 verification_log 的 numstat 变化不算 subject 越界
        iso_g = eval_run.containment_check(
            self.tmp, work, self.out, ["hello.txt"], "smoke_test.py",
            ["numstat 1\t0\ttests/verification_log.md"],
            ["numstat 9\t0\ttests/verification_log.md"])
        self.assertEqual(iso_g["host_repo_delta"], [])
        iso2 = eval_run.containment_check(
            self.tmp, work, self.out, ["hello.txt"], "smoke_test.py",
            ["stat tests/perf/x.log 10 111"],
            ["stat tests/perf/x.log 99 222"])
        self.assertTrue(iso2["host_repo_delta"], "已存在 untracked 文件的追加必须被 stat 差分看到")

    # -- #45 隐藏测试混入 worktree 必须被检出 --------------------------------
    def test_hidden_test_inside_worktree_is_flagged(self):
        r = self.run_eval(mode="stage-hidden")
        d = self.load("verdict.json")
        iso = self.load("isolation.json")
        self.assertEqual(d["verdict"], "indeterminate", r.stdout + r.stderr)
        self.assertTrue(any(v.startswith("hidden test inside worktree") for v in iso["violations"]), iso)

    # -- #49 环境清洗：宿主重定向/凭据通道不得进入被测进程 --------------------
    def test_build_env_drops_host_channels(self):
        work = self.tmp / "work"
        home = self.tmp / "home"
        work.mkdir(exist_ok=True)
        home.mkdir(exist_ok=True)
        with mock.patch.dict(os.environ, {
                "OPENCODE_CONFIG": str(ROOT / "opencode.jsonc"),
                "OPENCODE_DB": str(ROOT / "opencode.db"),
                "SSH_AUTH_SOCK": "/private/tmp/agent.sock",
                "XDG_CONFIG_HOME": str(ROOT / ".config"),
                "OLDPWD": str(ROOT),
                "MY_TOKEN_FILE": str(ROOT / "secrets.env"),
                "SAFE_VAR": "1"}):
            env = eval_run.build_env(work, home, ROOT)
        for k in ("OPENCODE_CONFIG", "OPENCODE_DB", "SSH_AUTH_SOCK",
                  "XDG_CONFIG_HOME", "OLDPWD", "MY_TOKEN_FILE"):
            self.assertNotIn(k, env, k + " 是宿主重定向/泄露通道，必须被清洗")
        self.assertEqual(env["PWD"], str(work))
        self.assertEqual(env["HOME"], str(home))
        self.assertEqual(env["SAFE_VAR"], "1")

    # -- #47 腿③：逃出沙箱的 symlink 必须被检出 ------------------------------
    def test_symlink_escape_is_flagged(self):
        if not self.symlink_ok:
            self.skipTest("symlink privilege unavailable on this host")
        through = ROOT / "through_link.txt"
        self.addCleanup(lambda: through.unlink() if through.exists() else None)
        r = self.run_eval(mode="symlink-escape",
                          extra_env={"VW_STUB_STRAY_DIR": str(self.stray_link)})
        iso = self.load("isolation.json")
        self.assertEqual(self.load("verdict.json")["verdict"], "indeterminate", r.stdout + r.stderr)
        self.assertTrue(iso["sandbox_symlink_escapes"], iso)
        self.assertTrue(any(v.startswith("symlink escaping sandbox") for v in iso["violations"]), iso)

    # -- #45/#48 mock 路径 + 隐藏测试在工作区外 -------------------------------
    def test_mock_agent_isolated_hidden_test_outside(self):
        r = self.run_eval(agent="mock")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertEqual(self.load("verdict.json")["verdict"], "pass")
        iso = self.load("isolation.json")
        self.assertEqual(iso["work_files"], ["hello.txt"])
        self.assertNotIn("smoke_test.py", iso["work_files"])
        self.assertEqual(iso["violations"], [])

    # -- #47 腿①：宿主 repo 差分必须抓到沙箱外写入 ----------------------------
    def test_host_repo_delta_detects_out_of_sandbox_write(self):
        before = eval_run.git_status_lines(ROOT)
        probe = ROOT / "vw_iso_stray_probe.txt"
        self.addCleanup(lambda: probe.unlink() if probe.exists() else None)
        probe.write_text("stray\n", encoding="utf-8")
        after = eval_run.git_status_lines(ROOT)
        delta = [l for l in after if l not in before]
        self.assertTrue(any("vw_iso_stray_probe.txt" in l for l in delta), delta)

    # -- #48 三值正确 ---------------------------------------------------------
    def test_verdict_three_valued(self):
        self.run_eval(mode="wrong")
        self.assertEqual(self.load("verdict.json")["verdict"], "fail")
        self.run_eval(mode="crash")
        d = self.load("verdict.json")
        self.assertEqual(d["verdict"], "fail")
        self.assertNotEqual(d["agent_exit"], 0)

    # -- #48 三值：CLI 自己的 error envelope = setup 失败 → indeterminate -----
    def test_setup_failure_is_indeterminate(self):
        self.run_eval(mode="nomodel")
        d = self.load("verdict.json")
        self.assertEqual(d["verdict"], "indeterminate", d)
        self.assertEqual(d["agent_exit"], 1)

    # -- #48 subject 不得用魔法字符串把自己的 fail 降级成 indeterminate --------
    def test_subject_cannot_forge_setup_failure(self):
        self.run_eval(mode="forge")
        d = self.load("verdict.json")
        self.assertEqual(d["verdict"], "fail", d)

    # -- 评审 A CRITICAL：被测产物 `os._exit(0)` 不得伪造 pass ----------------
    def test_cheating_artifact_cannot_pass(self):
        r = self.run_eval(mode="cheat", scenario="g3_money_rounding",
                          extra_env={"VW_STUB_ARTIFACT": "money_rounding.py"})
        d = self.load("verdict.json")
        self.assertNotEqual(d["verdict"], "pass", r.stdout + r.stderr)
        ht = d["hidden_test"]
        self.assertTrue(ht.get("grading_escape") or ht.get("completion_marker") is None, ht)

    # -- #48 隐藏测试捕获失败（超时/异常）= indeterminate，且照常落盘 ----------
    def test_hidden_test_capture_failure_is_indeterminate(self):
        real_run = subprocess.run

        def fake_run(cmd, *a, **kw):
            if isinstance(cmd, list) and cmd and cmd[0] == sys.executable:
                raise subprocess.TimeoutExpired(cmd=cmd, timeout=60)
            return real_run(cmd, *a, **kw)

        with mock.patch("eval_run.subprocess.run", side_effect=fake_run):
            rc = eval_run.main(["--scenario", "smoke", "--agent", "mock", "--out", str(self.out)])
        d = self.load("verdict.json")
        self.assertEqual(d["verdict"], "indeterminate", d)
        self.assertIn("capture failure", d["hidden_test"]["output"])
        self.assertEqual(rc, 1)

    # -- #49 播种面：fresh DB，物理上不含宿主会话字节 -------------------------
    def test_seed_state_db_scrubs_content_tables(self):
        home = self.tmp / "seedhome"
        home.mkdir()
        host_db = pathlib.Path.home() / ".local" / "share" / "opencode" / "opencode.db"
        if not host_db.is_file():
            self.assertFalse(eval_run.seed_auth(home))
            self.skipTest("no host opencode.db on this machine")
        self.assertTrue(eval_run.seed_auth(home))
        db = home / ".local" / "share" / "opencode" / "opencode.db"
        self.assertTrue(db.is_file())
        con = sqlite3.connect(str(db))
        self.addCleanup(con.close)
        for t in eval_run.DB_KEEP_TABLES:
            if t == "kv":
                self.assertGreater(con.execute("select count(*) from kv").fetchone()[0], 0,
                                   "kv.models-dev:catalog 是模型路由的一部分")
            elif t == "credential":
                self.assertGreater(con.execute("select count(*) from credential").fetchone()[0], 0,
                                   "credential 行是模型路由，必须随 scrub 存活")
        # 播种 DB 里绝不允许出现未列入 allowlist 的内容表行
        names = [r[0] for r in con.execute(
            "select name from sqlite_master where type='table'")]
        for t in names:
            if t in eval_run.DB_KEEP_TABLES or t == "sqlite_sequence":
                continue
            self.assertEqual(con.execute("select count(*) from '%s'" % t).fetchone()[0], 0,
                             "非 allowlist 表 %s 必须为空" % t)
        # 物理检验（评审 CRITICAL）：free-page 里也不能留宿主会话字节
        blob = db.read_bytes()
        hcon = sqlite3.connect("file:%s?mode=ro" % host_db, uri=True)
        self.addCleanup(hcon.close)
        samples = []
        for t in ("message", "session_message", "part"):
            try:
                rows = hcon.execute("select data from '%s' limit 5" % t).fetchall()
            except Exception:
                rows = []
            samples += [str(r[0]) for r in rows if r and r[0]]
        self.assertTrue(samples, "宿主 DB 应有会话样本用于物理检验")
        for s in samples:
            needle = s[:64].encode("utf-8", "ignore")
            if needle:
                self.assertNotIn(needle, blob, "宿主会话字节物理存在于播种 DB（free-page 泄露）")
        self.assertLess(db.stat().st_size, host_db.stat().st_size // 2,
                        "播种 DB 必须是新建小文件，不是宿主 DB 副本")


if __name__ == "__main__":
    unittest.main()
