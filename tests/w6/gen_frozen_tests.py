#!/usr/bin/env python3
"""Generate frozen test suites from the spec + starter (no tools, no web).

The generator is deepseek-v4-flash via the OpenAI-compatible API. Generation
context = prompt.md + starter file ONLY — never the hidden tests. Output is
frozen (hash-guarded later by vw_check.py) and used as ground-truth feedback
for the small-model arm.
"""
import json
import os
import pathlib
import re
import urllib.request

EVAL = pathlib.Path("/Users/logan/Documents/DEV/SKILLS/vibeweaver-repo/vibeweaver-eval")
TASKS = EVAL / "workspace/iteration-1/tasks"
OUT = pathlib.Path("/Users/logan/Documents/DEV/SKILLS/vibeweaver/tests/w6/frozen_tests")
TARGETS = {
    "polyglot_grade_school": ("grade_school", "grade_school.py"),
    "polyglot_list_ops": ("list_ops", "list_ops.py"),
    "polyglot_phone_number": ("phone_number", "phone_number.py"),
    "polyglot_transpose": ("transpose", "transpose.py"),
}

KEY = json.load(open(os.path.expanduser("~/.local/share/opencode/auth.json")))["deepseek"]["key"]

PROMPT = """You are writing a pytest suite for a programming exercise.

You see the specification and the starter file. Write a COMPLETE test file that
will be saved next to the solution module.

Rules:
- Import the solution module exactly as the starter defines it.
- Cover EVERY public function/class/method the exercise requires, INCLUDING any
  methods that the exercise's canonical test suite conventionally requires even
  if the starter file does not list them.
- Use the specification's own examples as exact assertions.
- Add edge cases: empty inputs, boundaries, error conditions.
- Use pytest.raises for documented errors, matching the documented message text.
- Output ONLY Python code. No prose, no code fences.

SPECIFICATION:
{spec}

STARTER FILE ({starter_name}):
{starter}
"""


def call(spec: str, starter_name: str, starter: str) -> str:
    body = {
        "model": "deepseek-v4-flash",
        "messages": [{"role": "user", "content": PROMPT.format(spec=spec, starter_name=starter_name, starter=starter)}],
        "temperature": 0,
        "max_tokens": 32000,
    }
    req = urllib.request.Request(
        "https://api.deepseek.com/chat/completions",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {KEY}"},
    )
    with urllib.request.urlopen(req, timeout=300) as r:
        d = json.loads(r.read())
    ch = d["choices"][0]
    print("   finish_reason:", ch.get("finish_reason"), "| usage:", d.get("usage", {}).get("completion_tokens"))
    return ch["message"].get("content") or ""


def main():
    for task_id, (name, starter_file) in TARGETS.items():
        tdir = TASKS / task_id
        spec = (tdir / "prompt.md").read_text()
        starter = (tdir / "starter" / starter_file).read_text()
        code = call(spec, starter_file, starter)
        if not code.strip():
            print("   empty output — retrying once")
            code = call(spec, starter_file, starter)
        code = re.sub(r"^```(?:python)?\s*|\s*```$", "", code.strip())
        d = OUT / task_id
        d.mkdir(parents=True, exist_ok=True)
        p = d / f"{name}_test.py"
        p.write_text(code + "\n")
        print(f"{task_id}: {p.stat().st_size} B, {code.count('def test_')} tests")


if __name__ == "__main__":
    main()
