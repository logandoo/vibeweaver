#!/usr/bin/env python3
"""wave6 control matrix — no-skill / full / slim / placebo across both models.

Usage: python3 tests/w6/control_matrix.py [--write]
Prints the per-task matrix and the exact McNemar tests for the attribution
question: is the skill's gain over no-skill also achieved by a generic
same-size playbook (placebo)?
"""
import json
import sys
from math import comb
from pathlib import Path

GRADED = Path("/Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/vibeweaver-eval/workspace/iteration-1/graded")
OUT = Path(__file__).resolve().parent

TASKS16 = [
    "polyglot_bowling", "polyglot_grade_school", "polyglot_list_ops",
    "polyglot_phone_number", "polyglot_pig_latin", "polyglot_robot_name",
    "polyglot_simple_linked_list", "polyglot_transpose", "polyglot_two_bucket",
    "polyglot_variable_length_quantity",
    "swebench_pallets_flask_4045", "swebench_pallets_flask_4992",
    "swebench_psf_requests_3362", "swebench_pytest_dev_pytest_6116",
    "swebench_pytest_dev_pytest_9359", "swebench_sympy_sympy_21627",
]
SUBSET = [
    "polyglot_grade_school", "polyglot_list_ops", "polyglot_phone_number",
    "polyglot_pig_latin", "polyglot_transpose", "polyglot_two_bucket",
    "swebench_pallets_flask_4045", "swebench_pytest_dev_pytest_6116",
]
ARMS = {
    "ds": [("no-skill", "w6d_noskill"), ("full", "w6d_before_forced"),
           ("slim", "w6d_after_forced"), ("placebo", "w6d_placebo_forced")],
    "qwen": [("no-skill", "w6q_noskill"), ("full", "w6q_before_forced"),
             ("slim", "w6q_after_forced"), ("placebo", "w6q_placebo_forced")],
}


def passed(task, arm):
    p = GRADED / f"grade_{task}__{arm}.json"
    if not p.exists():
        return None
    g = json.loads(p.read_text())
    if "passed" in g:
        return bool(g["passed"])
    return bool(g.get("f2p_pass")) and bool(g.get("p2p_pass", True)) and bool(g.get("patch_applied", True))


def mcnemar(b, c):
    n = b + c
    if n == 0:
        return 1.0
    k = min(b, c)
    return min(1.0, 2 * sum(comb(n, i) for i in range(k + 1)) * (0.5 ** n))


def compare(tasks, arm_a, arm_b, label):
    gains = losses = 0
    for t in tasks:
        a, b = passed(t, arm_a), passed(t, arm_b)
        if a is None or b is None:
            continue
        if b and not a: gains += 1
        if a and not b: losses += 1
    print(f"  {label}: +{gains}/-{losses} discordant, exact McNemar p={mcnemar(gains, losses):.3f}")
    return {"gains": gains, "losses": losses, "p": round(mcnemar(gains, losses), 4)}


def main():
    result = {}
    for model, arms in ARMS.items():
        tasks = SUBSET if model == "qwen" else TASKS16
        names = [n for n, _ in arms]
        print(f"\n### {model} (n={len(tasks)})")
        print(f"{'task':44s} " + " ".join(f"{n:>9s}" for n in names))
        totals = {n: 0 for n in names}
        graded = {n: 0 for n in names}
        for t in tasks:
            row = []
            for n, a in arms:
                v = passed(t, a)
                if v is not None:
                    graded[n] += 1
                    totals[n] += int(v)
                row.append("PASS" if v else ("fail" if v is False else "—"))
            print(f"{t:44s} " + " ".join(f"{r:>9s}" for r in row))
        print(f"{'TOTAL':44s} " + " ".join(f"{totals[n]}/{graded[n]:<7d}" for n in names))
        result[model] = {"totals": totals, "graded": graded, "comparisons": {}}
        print("  comparisons (attribution):")
        for label, a, b in (("skill(full) vs no-skill", arms[0][1], arms[1][1]),
                            ("skill(slim) vs no-skill", arms[0][1], arms[2][1]),
                            ("placebo vs no-skill", arms[0][1], arms[3][1]),
                            ("skill(slim) vs placebo", arms[3][1], arms[2][1]),
                            ("skill(full) vs placebo", arms[3][1], arms[1][1])):
            result[model]["comparisons"][label] = compare(tasks, a, b, label)
    if "--write" in sys.argv:
        (OUT / "CONTROL_MATRIX_wave6.json").write_text(json.dumps(result, indent=2, ensure_ascii=False))
        print("\nwritten:", OUT / "CONTROL_MATRIX_wave6.json")


if __name__ == "__main__":
    main()
