#!/usr/bin/env python3
"""Generate src/content lessons + exercises/<id>/ from scripts/content_*.py.
Run once when authoring new lessons; output is committed to the repo."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import yaml
from content_a import LESSONS_A
from content_b import LESSONS_B

LEVELS = [
    ("level-1-foundations", "Foundations", "Your first Go programs: toolchain, variables, control flow, functions, slices, and strings."),
    ("level-2-types-and-errors", "Types and Errors", "Structs, pointers, errors as values, defer/panic/recover, and packages and modules."),
    ("level-3-interfaces-and-testing", "Interfaces and Testing", "Small interfaces, embedding, io, generics, and table-driven tests."),
    ("level-4-concurrency", "Concurrency", "Goroutines, channels, select, context, and the patterns that compose them."),
    ("level-5-web-and-data", "Web and Data", "HTTP servers and clients, JSON, testing handlers, and database/sql."),
    ("level-6-production-go", "Production Go", "Project layout, graceful shutdown, Docker, CI, observability, and profiling."),
    ("bonus-distributed-go", "Distributed Go", "Optional bonus level: consensus and the Raft algorithm."),
]

def main():
    lessons = LESSONS_A + LESSONS_B
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    levels_yaml = []
    for lvl_id, title, desc in LEVELS:
        entry = {"id": lvl_id, "title": title, "description": desc}
        if lvl_id.startswith("bonus"):
            entry["optional"] = True
        levels_yaml.append(entry)
    with open(os.path.join(root, "src/content/levels.yaml"), "w") as f:
        yaml.safe_dump(levels_yaml, f, sort_keys=False, allow_unicode=True)

    orders = {}
    for les in lessons:
        lvl = les["level"]
        orders[lvl] = orders.get(lvl, 0) + 1
        lid = f"{lvl}/{les['slug']}"
        qkind, q = les["q"]
        if qkind == "mcq":
            qblock = {"id": "q1", "type": "mcq", "prompt": q["prompt"], "options": q["options"],
                      "correctIndex": q["correctIndex"], "explanation": q["explanation"]}
        else:
            prompt = q["prompt"]
            if "___" not in prompt:
                prompt = prompt.rstrip() + " ___"
            # Authoring data lists accepted answers for a single blank.
            blanks = q["blanks"]
            if blanks and not isinstance(blanks[0], list):
                blanks = [blanks]
            qblock = {"id": "q1", "type": "blank", "prompt": prompt, "blanks": blanks,
                      "explanation": q["explanation"]}
        text_body = les["intro"] + "\n\n```go\n" + les["code"] + "\n```\n\n" + les["closing"]
        blocks = [{"id": "t1", "type": "text", "body": text_body}]
        if les.get("diagram"):
            d = les["diagram"]
            blocks.append({"id": "d1", "type": "diagram", "title": d["title"], "alt": d["alt"],
                           "description": d["description"]})
        blocks.append(qblock)
        ex = les["ex"]
        blocks.append({"id": "x1", "type": "exercise", "exerciseId": ex["id"], "title": ex["title"],
                       "instructions": ex["instructions"]})
        lesson_yaml = {"id": lid, "title": les["title"], "description": les["description"],
                       "order": orders[lvl], "topics": les["topics"], "blocks": blocks}
        out_dir = os.path.join(root, "src/content/lessons", lvl)
        os.makedirs(out_dir, exist_ok=True)
        with open(os.path.join(out_dir, les["slug"] + ".yaml"), "w") as f:
            yaml.safe_dump(lesson_yaml, f, sort_keys=False, allow_unicode=True)

        ex_dir = os.path.join(root, "exercises", ex["id"])
        os.makedirs(ex_dir, exist_ok=True)
        meta = {"id": ex["id"], "title": ex["title"], "mode": ex["mode"],
                "instructions": ex["instructions"], "topics": les["topics"]}
        if ex.get("fixError"):
            meta["fixError"] = True
        with open(os.path.join(ex_dir, "exercise.yaml"), "w") as f:
            yaml.safe_dump(meta, f, sort_keys=False, allow_unicode=True)
        def w(name, content):
            if content is not None:
                with open(os.path.join(ex_dir, name), "w") as f:
                    f.write(content if content.endswith("\n") else content + "\n")
        w("starter.go", ex["starter"])
        w("solution.go", ex["solution"])
        w("hidden_test.go", ex.get("hidden"))
        w("run.go", ex.get("run"))
        w("expected_output.txt", ex.get("expected"))
    print(f"generated {len(lessons)} lessons, {len(lessons)} exercises")

if __name__ == "__main__":
    main()
