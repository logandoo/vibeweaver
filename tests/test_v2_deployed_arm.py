#!/usr/bin/env python3
"""tests/test_v2_deployed_arm.py — 产品形态 eval v2（判据 #65/#66/#67，用户裁定：
只测 md 文本没有意义，部署形态 = skill 文本 + gate/audit 插件）。

覆盖三条静态契约（全部 mock，不打模型）：
  * `full_deployed` 臂：skill payload + 随包 gate/audit 插件进高温 HOME（#65）；
  * 场景 `setup_files` 声明式预放：写进 work、不覆盖已有文件（#65/#67）；
  * `scripts/gate_events.py`：从 trajectory 的 opencode JSON 流解析 GATE-BLOCKED
    拦截事件（次数/类型分布），非 JSON 流与 0 事件容错（#66）。
"""
import json
import pathlib
import shutil
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import eval_run      # noqa: E402
import gate_events   # noqa: E402


class StageArmDeployed(unittest.TestCase):
    def setUp(self):
        self.home = pathlib.Path(tempfile.mkdtemp(prefix="vw-v2-home-"))
        self.addCleanup(shutil.rmtree, self.home, True)

    def test_full_deployed_stages_skill_and_plugins(self):
        fp = eval_run.stage_arm(self.home, "full_deployed")
        self.assertEqual(fp["arm"], "full_deployed")
        self.assertTrue(fp["sha256"], "fingerprint must be measured, never None")
        skill = self.home / ".config" / "opencode" / "skills" / "vibeweaver" / "SKILL.md"
        self.assertTrue(skill.is_file(), "skill payload must be staged")
        plugins = self.home / ".config" / "opencode" / "plugins"
        for name in ("vibeweaver-gate.js", "vibeweaver-audit.js"):
            self.assertTrue((plugins / name).is_file(), "plugin missing: " + name)
        # fingerprint must cover the plugin surface too (arm identity is measured)
        fp2 = eval_run.stage_arm(self.home, "core")
        self.assertNotEqual(fp["sha256"], fp2["sha256"])

    def test_existing_arms_unchanged(self):
        # 既有四臂不得因为 v2 而改变行为：bare 零安装、core 只装 SKILL.md
        fp = eval_run.stage_arm(self.home, "bare")
        self.assertIsNone(fp["installed"])
        fp = eval_run.stage_arm(self.home, "core")
        core_dir = self.home / ".config" / "opencode" / "skills" / "vibeweaver"
        staged = sorted(p.relative_to(core_dir).as_posix() for p in core_dir.rglob("*") if p.is_file())
        self.assertTrue(staged and all(s.startswith("profiles/core") or s == "SKILL.md" or s.startswith("profiles/")
                                       for s in staged[:1]), staged[:3])
        self.assertFalse((self.home / ".config" / "opencode" / "plugins").exists(),
                         "core arm must NOT install plugins (arm is the only variable)")


class SetupFiles(unittest.TestCase):
    def setUp(self):
        self.work = pathlib.Path(tempfile.mkdtemp(prefix="vw-v2-work-"))
        self.addCleanup(shutil.rmtree, self.work, True)

    def test_writes_declared_files(self):
        sc = {"setup_files": {"tests/verification_log.md": "# log\n",
                              "tests/project_profile.json": "{\"profile\": \"library\"}"}}
        written = eval_run.seed_setup_files(sc, self.work)
        self.assertEqual(sorted(written),
                         ["tests/project_profile.json", "tests/verification_log.md"])
        self.assertEqual((self.work / "tests" / "verification_log.md").read_text(), "# log\n")

    def test_never_overwrites_existing(self):
        (self.work / "hello.txt").write_text("keep\n", encoding="utf-8")
        written = eval_run.seed_setup_files({"setup_files": {"hello.txt": "clobber\n"}}, self.work)
        self.assertEqual(written, [])
        self.assertEqual((self.work / "hello.txt").read_text(), "keep\n")

    def test_abs_and_escape_paths_refused(self):
        written = eval_run.seed_setup_files(
            {"setup_files": {"/etc/passwd": "x", "../escape": "x"}}, self.work)
        self.assertEqual(written, [])
        self.assertFalse((self.work / "escape").exists())


class CliArmChoice(unittest.TestCase):
    def test_full_deployed_is_a_valid_arm(self):
        ap_argv = ["--scenario", "smoke", "--agent", "mock", "--arm", "full_deployed",
                   "--out", tempfile.mkdtemp(prefix="vw-v2-out-")]
        # argparse-level acceptance only (no execution): SystemExit(2) = rejected
        try:
            eval_run.main.__wrapped__  # not wrapped -> just parse manually below
        except AttributeError:
            pass
        import argparse
        ns = None
        try:
            # re-parse through eval_run's parser by invoking main with a mock agent
            # for the smoke scenario into a temp out dir (no model call).
            rc = eval_run.main(ap_argv)
            ns = rc  # ran to completion with mock agent
        except SystemExit as e:
            self.fail("--arm full_deployed rejected by argparse: %s" % e.code)
        self.assertIn(ns, (0, 1))  # mock smoke verdict; the point is: no argparse exit


class GateSelfNoiseExemption(unittest.TestCase):
    """comp-noise2320：宿主 gate 插件重写自身输出 tests/gate_result.json 不得
    判成 subject 越界；其他宿主写入仍必须违规（豁免按名、不扩大）。"""

    def _iso(self, extra_after):
        tmp = pathlib.Path(tempfile.mkdtemp(prefix="vw-iso-"))
        self.addCleanup(shutil.rmtree, tmp, True)
        work, out = tmp / "work", tmp / "out"
        work.mkdir(); out.mkdir()
        before = ["status  M tests/verification_log.md"]
        after = before + extra_after
        iso = eval_run.containment_check(tmp, work, out, [], "hidden_x_test.py",
                                         before, after)
        return iso["violations"]

    def test_gate_result_rewrite_exempt(self):
        v = self._iso(["status  M tests/gate_result.json",
                       "numstat 1\t1\ttests/gate_result.json",
                       "numstat 41\t4\ttests/.evidence.lock",
                       "numstat 5\t0\ttests/verification_log.md"])
        self.assertEqual([x for x in v if "host-repo" in x], [])

    def test_other_host_writes_still_violate(self):
        v = self._iso(["status  M src/evil.py"])
        self.assertTrue(any("host-repo" in x and "src/evil.py" in x for x in v), v)


class GateEvents(unittest.TestCase):
    def _traj(self, texts):
        lines = []
        for i, t in enumerate(texts):
            lines.append(json.dumps({
                "type": "tool_result", "timestamp": 1000 + i,
                "part": {"tool": "write", "state": {"status": "completed",
                                                    "output": t}}}))
        return "\n".join(lines)

    def test_counts_and_types(self):
        traj = {"scenario": "x", "agent": {"stdout": self._traj([
            "file written",
            "[VIBEWEAVER COMPLETION-NOT-READY] WRITE SUCCEEDED — scope=x",
            "GATE-BLOCKED (destructive guard): `git add -A` staging",
            "GATE-BLOCKED (vibeweaver evidence lock): lock changed",
        ])}}
        ev = gate_events.summarize(traj)
        self.assertEqual(ev["gate_blocked_events"], 2)
        self.assertEqual(ev["completion_not_ready_events"], 1)
        self.assertEqual(ev["gate_events"], 3)
        self.assertEqual(ev["by_type"]["completion"], 1)
        self.assertEqual(ev["by_type"]["destructive"], 1)
        self.assertEqual(ev["by_type"]["evidence-lock"], 1)
        self.assertIsNotNone(ev["first_blocked_at"])

    def test_zero_events_and_garbage(self):
        ev = gate_events.summarize({"agent": {"stdout": "no json here\nGATE-BLOCKED bare text"}})
        self.assertEqual(ev["gate_blocked_events"], 0)   # non-JSON stream: no fabricated events
        ev = gate_events.summarize({"agent": {"stdout": self._traj(["clean", "clean"])}})
        self.assertEqual(ev["gate_blocked_events"], 0)
        self.assertIsNone(ev["first_blocked_at"])

    def test_multi_occurrence_in_one_output(self):
        traj = {"agent": {"stdout": self._traj([
            "GATE-BLOCKED (vibeweaver physical gate): a\nGATE-BLOCKED (vibeweaver physical gate): b"])}}
        self.assertEqual(gate_events.summarize(traj)["gate_blocked_events"], 2)

    def test_prose_mentions_not_counted(self):
        # SKILL 文档原文会解释机制并引用 token（v2-smoke2 实测 6 条误命中）
        traj = {"agent": {"stdout": self._traj([
            "The GATE-BLOCKED message means keep working.",
            "variants) and **throws a GATE-BLOCKED error into the tool result**",
            "GATE-BLOCKED / GATE-WARNING tokens are documented here",
            "Docs: [VIBEWEAVER COMPLETION-NOT-READY] is the completion marker.",
        ])}}
        ev = gate_events.summarize(traj)
        self.assertEqual(ev["gate_blocked_events"], 0)
        self.assertEqual(ev["completion_not_ready_events"], 0)

    def test_integrity_and_stall_types(self):
        traj = {"agent": {"stdout": self._traj([
            "GATE-BLOCKED (vibeweaver integrity): WRITE SUCCEEDED — hard violation",
            "[GATE-WARNING (vibeweaver-stall)] STALL observed (machine-counted): x",
        ])}}
        ev = gate_events.summarize(traj)
        self.assertEqual(ev["gate_blocked_events"], 1)
        self.assertEqual(ev["stall_events"], 1)
        self.assertEqual(ev["by_type"]["integrity"], 1)
        self.assertEqual(ev["by_type"]["stall"], 1)

    def test_unavailable_event_type(self):
        traj = {"agent": {"stdout": self._traj([
            "GATE-CHECK-UNAVAILABLE (vibeweaver physical gate): WRITE SUCCEEDED — checker crash",
        ])}}
        ev = gate_events.summarize(traj)
        self.assertEqual(ev["gate_blocked_events"], 1)
        self.assertEqual(ev["by_type"]["unavailable"], 1)

    def test_integrity_secret_detail_is_attributed(self):
        traj = {"agent": {"stdout": self._traj([
            "GATE-BLOCKED (vibeweaver integrity): WRITE SUCCEEDED — hard\n- secret scan: src/x.py:1 credential-looking",
        ])}}
        ev = gate_events.summarize(traj)
        self.assertEqual(ev["gate_blocked_events"], 1)
        self.assertEqual(ev["by_type"]["secret"], 1)
        self.assertNotIn("integrity", ev["by_type"])


class ScenarioSetupFiles(unittest.TestCase):
    """#67：3 个 comp 场景必须预放 gate 激活面（部署现实：项目是 opt-in 的）。"""

    def test_comp_scenarios_carry_activation_markers(self):
        for name in ("g3_comp_dedupe", "g3_comp_paginate", "g3_comp_scope"):
            sc = json.loads((ROOT / "tests" / "eval" / "lab" / "scenarios" / (name + ".json"))
                            .read_text(encoding="utf-8"))
            sf = sc.get("setup_files") or {}
            log = sf.get("tests/verification_log.md", "")
            self.assertIn("- class:", log, name + ": gate leniency needs class/profile lines")
            self.assertIn("- profile:", log, name)
            self.assertIn("Baseline", log, name + ": COV-9 baseline line required")
            self.assertNotIn("tests/acceptance.md", sf,
                             name + ": acceptance must stay AGENT-authored (it is the measured "
                                    "compliance artifact, pre-placing it would erase the discriminator)")
            prof = sf.get("tests/project_profile.json", "")
            self.assertIn('"ui": false', prof.replace('"ui":false', '"ui": false'),
                          name + ": profile must relax UI checks")


if __name__ == "__main__":
    unittest.main()
