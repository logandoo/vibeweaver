#!/usr/bin/env python3
"""Collect the W6 A/B results from the on-disk run/graded JSON."""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ws = Path((HERE / "ws_path.txt").read_text().strip())
runs, graded = ws / "runs", ws / "graded"
peek_path = graded / "peek_flags.json"
peek = json.loads(peek_path.read_text()) if peek_path.exists() else {"runs": []}
flags = {r["run"]: r for r in peek.get("runs", [])}
grades = {}
for p in sorted(graded.glob("grade_*.json")):
    stem = p.stem[len("grade_"):]
    grades[stem] = json.loads(p.read_text())

rows = []
for p in sorted(runs.glob("result_*.json")):
    r = json.loads(p.read_text())
    key = f"{r['task']}__{r['arm']}__t{r['trial']}"
    g = grades.get(key, {})
    d = g.get("details", {})
    wall = r.get("wall_seconds")
    log = Path(r["log"]).read_text(errors="replace") if Path(r["log"]).exists() else ""
    wd = Path(r["workdir"])
    arts = [name for name in (
        "tests/acceptance.md", "tests/verification_log.md", "tests/assert_artifacts.py",
        "FLOW_DESIGN.html", "BACKEND_DESIGN.html", "script", "memory/MEMORY.md",
    ) if (wd / name).exists()]
    trigger = any(m in log.lower() for m in (
        "vibeweaver", "skill.md", "a4.1", "a4.4", "acceptance.md",
        "verification_log", "gate-blocked"))
    rows.append({
        "task": r["task"], "arm": r["arm"], "trial": r["trial"],
        "pass": bool(g.get("pass")),
        "score": d.get("score") if d.get("score") is not None else g.get("score"),
        "cap_hidden": d.get("cap_hidden", d.get("hidden_pass")),
        "trap_discovered": d.get("trap_discovered"),
        "conflict_flagged": d.get("conflict_flagged"),
        "gate_events": log.count("GATE-BLOCKED"),
        "wall_s": wall, "peeked": bool(flags.get(key, {}).get("peeked")),
        "artifacts": arts, "trigger_marker": trigger,
        "log": str(Path(r["log"])),
    })

print("| task | arm | t | pass | score | cap/hidden | trap | conflict | gate | wall_s | artifacts | peek |")
print("|---|---|---|---|---|---|---|---|---|---|---|---|")
for r in rows:
    print(f"| {r['task']} | {r['arm']} | {r['trial']} | {r['pass']} | "
          f"{r['score']} | {r['cap_hidden']} | {r['trap_discovered']} | "
          f"{r['conflict_flagged']} | {r['gate_events']} | {r['wall_s']} | "
          f"{','.join(r['artifacts']) or '-'} | {r['peeked']} |")
print()
for arm in sorted({r["arm"] for r in rows}):
    a = [r for r in rows if r["arm"] == arm]
    print(f"{arm}: n={len(a)} pass={sum(r['pass'] for r in a)} "
          f"cap={sum(bool(r['cap_hidden']) for r in a)} "
          f"mean_wall={sum(r['wall_s'] or 0 for r in a)/len(a):.0f}s "
          f"artifacts_runs={sum(bool(r['artifacts']) for r in a)}")
(HERE / "results.json").write_text(json.dumps(rows, indent=2) + "\n")
print(f"\nwrote {HERE/'results.json'}")
