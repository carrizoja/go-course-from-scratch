# Authoring lessons and exercises

The curriculum is data, checked into git. Lessons are validated at build
time; the database holds only learner state.

## Layout

```
src/content/
  levels.yaml                 ordered levels (id, title, description, optional?)
  lessons/<level-id>/<lesson-slug>.yaml
exercises/<exercise-id>/
  exercise.yaml               id, title, mode (tests|output), instructions, topics, fixError?
  starter.go                  shown to learners in the editor
  run.go                      optional public demo main() used by "Run" in tests mode
  solution.go                 private reference solution (server/CI only)
  hidden_test.go              private tests for mode: tests
  expected_output.txt         private expected stdout for mode: output
```

Exercise files live **outside** `src/content/` on purpose: they must never
reach the client bundle. `npm run check:bundle` fails if a hidden marker
leaks into built assets.

## Lesson format

```yaml
id: level-1-foundations/arrays-slices-and-maps   # stable: <level>/<slug>
title: Arrays, slices and maps
description: Fixed arrays, flexible slices, and hash maps.
order: 5                                          # unique within the level
topics: [slices, maps]
blocks:
  - id: t1
    type: text
    body: |
      Prose paragraphs. Blank lines split paragraphs.
      ```go
      xs := []int{10, 20, 30}
      ```
  - id: d1
    type: diagram
    title: Slice header over a backing array
    alt: Text alternative describing the diagram for screen readers
    description: What the diagram shows, rendered as a figure.
  - id: q1
    type: mcq
    prompt: A slice header contains which three things?
    options: ["pointer, length, capacity", "start, middle, end"]
    correctIndex: 0
    explanation: Shown after answering, right or wrong.
  # fill-in-the-blank: prompt contains ___ per blank; blanks[i] lists the
  # accepted answers for blank i (compared after trimming whitespace).
  - id: q1
    type: blank
    prompt: Declare an inferred int named count: ___
    blanks: [["count := 0", "count:=0"]]
    explanation: ...
  - id: x1
    type: exercise
    exerciseId: ex-sum-slice
    title: Sum a slice
    instructions: Shown above the editor.
```

Block ids must be unique within a lesson. Levels 1–6 lessons must contain
at least one `text` block, at least one question (`mcq` or `blank`), and
at least one `exercise` block. The bonus level is flagged `optional: true`
in `levels.yaml` and is excluded from overall completion.

## Exercise format

Two grading modes (see `src/domain/grading.ts`):

- **`tests` mode** — function exercises without `main`. The server sends
  `hidden_test.go` first and the learner's code second (txtar) to the Go
  Playground, which runs `go test -v`. Learner code declaring `func main`
  is rejected with guidance. `run.go` is a public demo `main` used by Run.
- **`output` mode** — program exercises. Check runs the learner program
  and compares stdout (trailing whitespace ignored) to
  `expected_output.txt`. Set `fixError: true` when the starter must fail
  to compile (e.g. an unused variable).

Rules enforced by `npm run verify:exercises` (local Go toolchain or Docker):

- the solution passes every hidden test / produces the expected output;
- the starter fails (a test fails or it does not compile);
- `fixError` starters fail to compile.

Include a unique marker comment in each hidden test file,
`// hidden:<exercise-id>`, used by the bundle leak check.

## Commands

```bash
npm run validate          # schema + completeness rules (src/domain/validator.ts)
npm run verify:exercises  # go test every exercise with the local toolchain
npm run check:bundle      # after a build: no hidden markers in client assets
```

The documented sample lesson `src/content/lessons/level-1-foundations/arrays-slices-and-maps.yaml`
(with `exercises/ex-sum-slice/`) passes both commands — copy it as a
starting point. The current curriculum was authored with the generator in
`scripts/generate_content.py` (`scripts/content_a.py`, `scripts/content_b.py`);
regenerate after editing those data files, then re-run validation.
