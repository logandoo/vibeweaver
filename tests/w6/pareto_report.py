#!/usr/bin/env python3
"""wave6 Pareto report — aggregate the four w6 arms and apply the fixed decision rule.

Usage: python3 tests/w6/pareto_report.py [--write]
Prints per-task table + per-model totals; with --write also saves
tests/w6/AB_RESULT_wave6.json and prints the Pareto verdict.
"""
import json
import sys
from pathlib import Path

EVAL = Path("/Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/vibeweaver-eval")
WS = EVAL / "workspace" / "iteration-1"
GRADED = WS / "graded"
RUNS = WS / "runs"
OUT = Path(__file__).resolve().parent

TASKS = [
    "polyglot_bowling", "polyglot_grade_school", "polyglot_list_ops",
    "polyglot_phone_number", "polyglot_pig_latin", "polyglot_robot_name",
    "polyglot_simple_linked_list", "polyglot_transpose", "polyglot_two_bucket",
    "polyglot_variable_length_quantity",
    "swebench_pallets_flask_4045", "swebench_pallets_flask_4992",
    "swebench_psf_requests_3362", "swebench_pytest_dev_pytest_6116",
    "swebench_pytest_dev_pytest_9359", "swebench_sympy_sympy_21627",
]
# D-1 amendment (tests/decisions.md): the qwen arm was reduced to this paired
# subset at concurrency 1; the deepseek arm kept the full 16.
QWEN_SUBSET = [
    "polyglot_grade_school", "polyglot_list_ops", "polyglot_phone_number",
    "polyglot_pig_latin", "polyglot_transpose", "polyglot_two_bucket",
    "swebench_pallets_flask_4045", "swebench_pytest_dev_pytest_6116",
]
MODELS = {"qwen": ("w6q_before_forced", "w6q_after_forced"),
          "ds": ("w6d_before_forced", "w6d_after_forced")}
BASE = "8c68545"  # backup commit before the wave (for the bytes clause)


def run_pass(task, arm):
    """True/False if a graded result exists, None if missing."""
    gf = GRADED / f"grade_{task}__{arm}.json"
    if not gf.exists():
        return None
    g = json.loads(gf.read_text())
    if "passed" in g:
        return bool(g["passed"])
    return bool(g.get("f2p_pass")) and bool(g.get("p2p_pass", True)) and bool(g.get("patch_applied", True))


def wall(task, arm):
    rf = RUNS / f"result_{task}__{arm}.json"
    if not rf.exists():
        return None
    r = json.loads(rf.read_text())
    return r.get("wall_seconds"), bool(r.get("timed_out"))


def main():
    result = {"arms": {}, "tasks": TASKS, "qwen_subset": QWEN_SUBSET}
    lines = []
    for model, (before, after) in MODELS.items():
        task_list = QWEN_SUBSET if model == "qwen" else TASKS
        for arm in (before, after):
            passed, missing, walls, timeouts = 0, [], [], 0
            for t in task_list:
                p = run_pass(t, arm)
                if p is None:
                    missing.append(t)
                    continue
                passed += int(p)
                w = wall(t, arm)
                if w:
                    walls.append(w[0])
                    timeouts += int(w[1])
            result["arms"][arm] = {
                "model": model, "passed": passed, "graded": len(task_list) - len(missing),
                "missing": missing, "timeouts": timeouts,
                "mean_wall_s": round(sum(walls) / len(walls), 1) if walls else None,
            }
        b, a = result["arms"][before], result["arms"][after]
        result.setdefault("verdict", {})[model] = {
            "n": len(task_list), "before": b["passed"], "after": a["passed"],
            "delta": a["passed"] - b["passed"],
            "complete": not b["missing"] and not a["missing"],
        }
        lines.append(f"\n### {model} (n={len(task_list)}): before {b['passed']}/{b['graded']} → after {a['passed']}/{a['graded']} (Δ{a['passed']-b['passed']:+d}) | timeouts {b['timeouts']}→{a['timeouts']} | mean {b['mean_wall_s']}s→{a['mean_wall_s']}s")
        if b["missing"] or a["missing"]:
            lines.append(f"  missing runs: {b['missing'] + a['missing']}")

    # bytes clause: candidate must be smaller than the pre-wave SKILL.md
    import subprocess
    dev = Path(__file__).resolve().parents[2]
    src = dev / "SKILL.md"
    cand = dev / "tests" / "w6" / "candidate" / "SKILL.md"
    try:
        base_text = subprocess.run(["git", "-C", str(dev), "show", f"{BASE}:SKILL.md"],
                                   capture_output=True, text=True, check=True).stdout
        base_size, cand_size = len(base_text.encode()), cand.stat().st_size
        bytes_ok = cand_size < base_size
        result["bytes"] = {"base_commit": BASE, "base": base_size, "candidate": cand_size, "ok": bytes_ok}
    except Exception as e:  # git unavailable / base missing
        bytes_ok = None
        result["bytes"] = {"error": str(e)[:120]}
    lines.append(f"\nbytes: base {result['bytes'].get('base')}B → candidate {result['bytes'].get('candidate')}B (ok={bytes_ok})")

    # decision rule (acceptance.md criterion 4)
    verdicts = result.get("verdict", {})
    ok_models, reasons = [], []
    for model, v in verdicts.items():
        if not v["complete"]:
            reasons.append(f"{model}: incomplete ({v['before']}/{v['after']})")
            continue
        if v["delta"] < -1:
            reasons.append(f"{model}: regression Δ{v['delta']}")
            continue
        b_t = result["arms"][MODELS[model][0]]["timeouts"]
        a_t = result["arms"][MODELS[model][1]]["timeouts"]
        if a_t > b_t:
            reasons.append(f"{model}: timeouts {b_t}→{a_t}")
            continue
        ok_models.append(model)
    if bytes_ok is False:
        reasons.append("candidate is not smaller than the base SKILL.md")
    result["decision"] = "IMPLEMENT" if len(ok_models) == len(MODELS) and not reasons and bytes_ok else (
        "PENDING" if any("incomplete" in r for r in reasons) else "REJECT")
    result["decision_reasons"] = reasons

    text = "\n".join(lines) + f"\n\nDECISION: {result['decision']}" + (f" — {reasons}" if reasons else "")
    print(text)
    if "--write" in sys.argv:
        (OUT / "AB_RESULT_wave6.json").write_text(json.dumps(result, indent=2, ensure_ascii=False))
        print("written:", OUT / "AB_RESULT_wave6.json")


if __name__ == "__main__":
    main()
