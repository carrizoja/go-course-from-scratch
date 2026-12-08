# Tasks

## 1. Project scaffolding

- [ ] 1.1 Initialize git and an Astro project with React, Tailwind, TypeScript (strict) and the Vercel adapter; verify `npm run build` and `npm run dev` succeed
- [ ] 1.2 Add Vitest and Playwright with one smoke test each; verify `npm test` and `npm run test:e2e` pass
- [ ] 1.3 Create the `src/domain`, `src/ports`, `src/adapters`, `src/components`, `exercises/` and `supabase/` layout from design D9; verify the build still succeeds
- [ ] 1.4 Add a GitHub Actions CI workflow running lint, type check, unit tests and build; verify it passes on a push

## 2. Content model and validation

- [ ] 2.1 Define the zod schemas for levels, lessons and the block union (text, diagram, mcq, blank, exercise) as an Astro content collection; verify that a sample lesson with each block type type-checks
- [ ] 2.2 Implement the content validator (unique level/lesson/block IDs, topic tags, a single correct MCQ option, accepted answers per blank, lesson completeness, bonus level flagged optional) with Vitest cases for every failure message in the course-content spec; verify `npm run validate` fails on the invalid fixtures and passes on valid content
- [ ] 2.3 Implement the exercise loader for `exercises/<id>/` (exercise.yaml, starter.go, run.go, solution.go, hidden_test.go, expected_output.txt), restricted to server-only code; verify with a unit test that it loads a sample exercise
- [ ] 2.4 Implement `npm run verify:exercises`, which runs `go test` on each solution, checks that each starter fails, and checks that fix-error starters fail to compile, using the local Go toolchain; add it to CI and verify it passes on a sample exercise
- [ ] 2.5 Document lesson and exercise authoring in `docs/authoring.md`; verify the documented sample lesson passes validation

## 3. Supabase schema, auth and security

- [ ] 3.1 Set up the Supabase CLI local stack and migrations for profiles, block_progress, exercise_attempts, milestone_submissions and run_quota (design D7), with cascade deletes; verify `supabase db reset` applies cleanly
- [ ] 3.2 Add RLS policies (owner-only read/write; no learner insert on exercise_attempts) and the RPCs `record_attempt` and `consume_run_quota`; verify with database tests that learner A can neither read nor write learner B's rows and cannot insert attempts
- [ ] 3.3 Configure GitHub OAuth via Supabase Auth with `@supabase/ssr` cookie sessions and Astro middleware that protects the dashboard, settings, milestone and API routes; verify with e2e tests sign-in, the cancelled-authorization message, and redirect back to the dashboard
- [ ] 3.4 Implement sign-out and account deletion (typed `DELETE` confirmation, service-role delete, cascade); verify with e2e tests that a deleted account's data is gone and that signing in again starts fresh
- [ ] 3.5 Document environment variables and local setup in the README; verify a fresh clone runs by following the README

## 4. Lesson player

- [ ] 4.1 Build the site layout (header with sign-in state and avatar, Tailwind design tokens, dark mode) and the prerendered course map; verify with an e2e test that all levels and lessons appear in order
- [ ] 4.2 Build the prerendered lesson page that renders text (Go syntax highlighting), diagram (with alt text), MCQ, blank and exercise blocks in order, plus the "Lesson not found" page; verify with e2e tests
- [ ] 4.3 Implement the MCQ and fill-in-the-blank islands with immediate feedback, retry, whitespace-trimmed matching and ARIA live announcements; verify with component tests and a keyboard-only e2e test
- [ ] 4.4 Add previous/next navigation across levels; verify the first-lesson and last-lesson-of-level cases with e2e tests
- [ ] 4.5 Show the "Sign in to run code and save progress" prompt for visitors; verify with an e2e test that visitors see no Run/Check buttons

## 5. Code runner

- [ ] 5.1 Implement the pure grading module: the txtar builder (hidden tests first, then `learner.go`), the `go test -v` output parser into per-test results, output-mode comparison, and `func main` detection, using fixtures recorded from real Playground responses; verify the Vitest cases pass
- [ ] 5.2 Implement the Playground `CodeRunner` adapter (15 s timeout, unexpected-response handling) and a contract test against the live endpoint; verify the contract test passes
- [ ] 5.3 Implement `/api/run` (Run and Check): session required, 64 KB limit, `consume_run_quota`, hidden material loaded server-side, attempts recorded via `record_attempt` with a SHA-256 code hash, no request-body logging; verify each code-runner spec scenario with API tests
- [ ] 5.4 Build the editor island (CodeMirror 6 with Go mode, reset with confirmation, `localStorage` drafts), the output panel (stdout/stderr, per-test results) and the loading state; verify with e2e tests for Run output, a compiler error, Check pass/fail, rate-limit and unavailability messages
- [ ] 5.5 Add a build-output test asserting that no hidden-test or solution content appears in the client bundle; verify it fails when a hidden file is imported into a client component

## 6. Learner progress

- [ ] 6.1 Implement the pure progress-derivation module (lesson in progress or completed with percentage, level completion, text and diagram blocks excluded); verify with Vitest cases from the learner-progress spec
- [ ] 6.2 Implement the Supabase `ProgressRepository` and `/api/progress` endpoints (record a block idempotently, read lesson and course progress); verify that the API tests keep the original completion time on re-answer
- [ ] 6.3 Wire the islands to save completions with a retry queue and the "Couldn't save your progress" warning, and load lesson status on the course map and lesson pages; verify with an e2e test that simulates a failing save and then recovers
- [ ] 6.4 Implement progress reset with confirmation in settings; verify with an e2e test that everything returns to 0% and the learner stays signed in

## 7. Progress dashboard

- [ ] 7.1 Implement the pure reports module (overall and per-level completion, continue-where-you-left-off, current and longest streak in the learner's time zone, 26-week heatmap, first-try pass rate, weakest topics with the three-exercise minimum); verify with Vitest cases for every dashboard spec scenario, including time-zone boundaries
- [ ] 7.2 Build the SSR dashboard page with level progress bars, a Continue card, streak tiles, pass rate, weakest topics and milestone status, including the empty states; verify with e2e tests for a new learner and a seeded learner
- [ ] 7.3 Build the accessible heatmap island (keyboard-focusable cells, a tooltip with date and count, a weekly text summary, not color-only); verify with an axe accessibility check and a keyboard e2e test

## 8. Capstone labs (Pulse)

- [ ] 8.1 Author the six milestone briefs (goal, acceptance checklist, target tag, linked lessons) and the optional v1.1 Raft brief, and show each milestone at the end of its level on the course map; verify with the content validator and an e2e test
- [ ] 8.2 Implement the GitHub `RepoVerifier` adapter (repository public, matching tag, and for v1.0 the README, workflow and successful run for the tagged commit) with recorded-fixture tests for each failure message in the capstone-labs spec
- [ ] 8.3 Implement milestone submission and "Verify again" (URL validation, previous URL as default, status and failed checks stored, a GitHub outage leaving the status unchanged); verify with API and e2e tests
- [ ] 8.4 Build the portfolio kit page (README checklist, LinkedIn post and summary with the repository URL filled in, copy buttons, locked state); verify with e2e tests for the locked and unlocked states
- [ ] 8.5 Build a reference Pulse implementation in a separate repository, tagged v0.1–v1.0, and verify that each tag passes its milestone's acceptance checklist and automatic verification

## 9. Curriculum content

- [ ] 9.1 Write Level 1 "Foundations" (six lessons, including the slice-header diagram); verify `npm run validate` and `npm run verify:exercises` pass
- [ ] 9.2 Write Level 2 "Types and Errors" (five lessons, including an `errors.Is`/`errors.As` exercise); verify validation and exercise verification pass
- [ ] 9.3 Write Level 3 "Interfaces and Testing" (five lessons); verify validation and exercise verification pass
- [ ] 9.4 Write Level 4 "Concurrency" (six lessons, including channel and pattern diagrams); verify validation and exercise verification pass, including the race-detector run on solutions
- [ ] 9.5 Write Level 5 "Web and Data" (six lessons, with HTTP exercises using `httptest`); verify validation, exercise verification, and the Playground smoke test for one HTTP exercise
- [ ] 9.6 Write Level 6 "Production Go" (six lessons) and the bonus "Distributed Go" level; verify validation and exercise verification pass and that the bonus level is excluded from completion

## 10. Release integration

- [ ] 10.1 Deploy to a Vercel preview with a Supabase staging project, and run the full e2e suite against it; verify all suites pass
- [ ] 10.2 Run Lighthouse and axe on the home page, a lesson and the dashboard; verify accessibility ≥ 95 and no critical axe violations
- [ ] 10.3 Promote to production and walk through sign-in → lesson → Check → dashboard → milestone submission on the live site; verify each step works

## Workflow follow-up

- Archive the change after implementation and verification are complete.
