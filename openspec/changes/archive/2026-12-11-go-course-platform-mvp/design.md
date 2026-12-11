# Design

## Context

This is a new repository; see proposal.md for motivation and the specs for required behavior. The format follows the earlier Rust course (`rust-from-scratch-to-pro`: typed lesson blocks, Playground-backed exercises, a dashboard), but that project was a static site with `localStorage` progress and graded in the browser, so only its content model carries over.

Facts verified against the Go Playground (`POST https://go.dev/_/compile`, form fields `body`, `version=2`, `withVet=true`) on 2026-12-08:

- Responses carry **no `Access-Control-Allow-Origin` header** and `OPTIONS` returns 405, so browsers cannot call it directly.
- The body may hold several files in txtar format (`-- name.go --` separators; the first file is `prog.go`).
- When `prog.go` contains `Test*` functions and the program has no `main`, the Playground runs `go test -v`; output lines look like `=== RUN`, `--- PASS: TestX`, `--- FAIL: TestX`, followed by indented `prog_test.go:N: message` lines.
- If the tests sit in a second file while the learner code is `prog.go`, the build fails with "function main is undeclared". A hand-written `testing.RunTests` main panics. **Hidden tests must therefore be the first file.**
- `net/http/httptest` servers on loopback work, so Level 5 HTTP lessons can run in the Playground. Real databases and outbound internet do not, so Postgres work happens in the learner's local Pulse repository.

## Goals / Non-Goals

**Goals:**
- Lesson content is versioned in git and type-checked at build time; the database holds only learner state.
- Grading is server-authoritative: learners cannot mark an exercise passed without the server running the hidden tests.
- Report calculations are pure functions that are unit-tested without a database.
- External services (Supabase, Go Playground, GitHub) sit behind ports, so each can be replaced, for example with a Go API or a self-hosted sandbox later.

**Non-Goals:**
- Admin or cohort reports across learners, payments, certificates, i18n.
- A self-hosted code sandbox (the public Playground is used; see Risks).
- Real-time collaboration, comments or forums.

## Decisions

### D1. Astro hybrid rendering on Vercel
Lesson pages and the course map are **prerendered** (static HTML, fast, cacheable); per-learner state, such as lesson status and completed blocks, is loaded by React islands from API routes. The dashboard, settings and milestone pages are **server-rendered** on demand. Hosting: Vercel with `@astrojs/vercel`; API routes that call the Playground set a function duration of at least 20 s.
*Alternatives:* fully SSR (simpler, but every lesson view costs a function call); Netlify, or Node on Fly.io (equivalent, but Vercel needs the least configuration for Astro).

### D2. Supabase for Auth and Postgres, accessed via `@supabase/ssr`
GitHub OAuth through Supabase Auth; the session lives in HTTP-only cookies managed by `@supabase/ssr` in Astro middleware, which also guards protected routes. Every learner table has `user_id uuid references auth.users on delete cascade` and RLS policies `user_id = auth.uid()`. Account deletion runs server-side with the service-role key (`auth.admin.deleteUser`); the cascade removes all learner data.
*Alternatives:* Turso + Better Auth (cheaper, but weaker reporting SQL and self-managed auth); a Go API (deferred, see proposal).

### D3. Content model: YAML lessons + real `.go` exercise files
```
src/content/
  levels.yaml                    # ordered levels: id, title, description, optional flag
  lessons/<level>/<lesson>.yaml  # id, title, order, topics[], blocks[] (zod discriminated union)
exercises/<exercise-id>/         # NOT under src/content: never reaches the client
  exercise.yaml                  # mode: tests | output, instructions, fixError flag
  starter.go                     # public
  run.go                         # public, optional: demo main() used by Run in "tests" mode
  solution.go                    # private
  hidden_test.go                 # private (mode: tests)
  expected_output.txt            # private (mode: output)
```
Lessons use an Astro content collection with a zod schema (block union: text, diagram, mcq, blank, exercise). Exercises are real Go files so CI can run `go vet` and `go test` on them with the local toolchain. A build-time validator enforces the course-content rules (unique IDs, topics, completeness, answers).
*Alternative:* MDX lessons with embedded components (nicer prose authoring, but block IDs and validation get harder, and the Rust course's data-first model already worked).

### D4. Two grading modes built on the Playground's test runner
- **`tests` mode** (function exercises, no `main` in the starter): Check sends `hidden_test.go` as the first txtar file plus `-- learner.go --` holding the learner's code. The server parses `--- PASS/FAIL: Name` lines and the indented messages beneath them into per-test results. Run sends the learner code plus the exercise's public `run.go`. If the learner's code declares `func main`, Check returns "Remove func main(): this exercise is graded with tests." without calling the Playground.
- **`output` mode** (program exercises): Check runs the program and compares stdout, with trailing whitespace trimmed, to `expected_output.txt`; the result is reported as a single test named `Output`.
- Compile errors, or vet errors in Check, count as a failed attempt.
The parser and the txtar builder are pure functions with fixture tests built from real Playground responses.

### D5. Rate limiting in Postgres
Serverless instances share no memory, so the limit is enforced by a `security definer` function `consume_run_quota(user_id)`. It atomically upserts a per-user, per-minute counter in `run_quota` and returns whether the request is allowed (20 per minute). The 64 KB size limit is checked before any database call.
*Alternative:* Upstash Redis (faster, but one more vendor for a small load).

### D6. Write paths and trust
- **Question completions:** the island posts to `/api/progress/blocks`; the server inserts with the learner's session (RLS applies). Answers are public in the page, so client-side checking is acceptable.
- **Exercise attempts:** written only by `/api/run` (Check) with the service role, after grading. Learners have **no insert policy** on `exercise_attempts`, and the exercise rows of `block_progress` are written by the same RPC (`record_attempt`), so a pass cannot be forged from the browser.
- Learner code is hashed (SHA-256) in memory; it is never persisted or logged, and request-body logging is disabled on `/api/run`.
- Failed progress writes are queued in the island and retried with exponential backoff while the page is open.

### D7. Data model
```
profiles(user_id PK, github_login, display_name, avatar_url, created_at)
block_progress(user_id, lesson_id, block_id, completed_at)        PK(user_id, lesson_id, block_id)
exercise_attempts(id, user_id, exercise_id, passed, code_hash, created_at)
milestone_submissions(user_id, milestone_id, repo_url, status, failed_checks jsonb, updated_at)  PK(user_id, milestone_id)
run_quota(user_id, window_start, count)                             PK(user_id, window_start)
```
`block_progress` insert uses `on conflict do nothing`, which keeps the original completion time.

### D8. Reports computed in a pure TypeScript domain module
The database returns raw facts for one learner (completed blocks, per-exercise attempt summaries with whether the first attempt passed, and activity counts per UTC timestamp). Denominators and topic tags come from the content collection. `domain/reports.ts` computes completion per level, streaks (in the learner's time zone, sent by the browser), the 26-week heatmap, first-try pass rate and weakest topics. Per-learner data volume is small (hundreds of rows), so no materialized views are needed.
*Alternative:* SQL views (they would duplicate curriculum structure, which lives in git, inside the database).

### D9. Architecture layout (ports and adapters)
```
src/domain/      progress.ts, reports.ts, grading.ts (txtar + output parser), curriculum.ts   (pure)
src/ports/       ProgressRepository, CodeRunner, RepoVerifier                               (interfaces)
src/adapters/    supabase/, playground/, github/
src/pages/       prerendered lessons/map; SSR dashboard, milestones, settings; api/*
src/components/  React islands: Editor (CodeMirror 6), Mcq, Blank, OutputPanel, Heatmap, ...
supabase/migrations/   schema, RLS, RPCs
```

### D10. Milestone verification via the GitHub REST API
The server uses a token with no extra permissions (public data only) to get a higher rate limit, and checks: `GET /repos/{o}/{r}` (exists, not private), the tags list (matches `vX.Y` or `vX.Y.Z`), and, for v1.0, the README, the `.github/workflows/` contents, and workflow runs for the tag's commit (`conclusion: success`). Verification runs synchronously on submit and on "Verify again". A network failure leaves the status unchanged and reports no failed checks.

### D11. Testing strategy
- **Vitest:** domain modules (reports, derivation, grading parser, txtar builder, content validator) and adapters with recorded HTTP fixtures.
- **Database:** Supabase CLI local stack; RLS and RPC tests (learner A cannot read or write learner B's rows; learners cannot insert attempts).
- **Content:** `npm run verify:exercises` runs `go test` on each solution and checks that each starter fails, using the local Go toolchain in CI; a small smoke set also runs against the live Playground.
- **Playwright:** sign-in (Supabase test user), answer, Run/Check, dashboard, reset, and a check that no hidden-test marker string appears in the built client assets.

## Risks / Trade-offs

- [`go.dev/_/compile` is an undocumented endpoint and may change or block heavy use] → It sits behind the `CodeRunner` port, with per-learner limits and a contract test against the live endpoint in CI; the fallback is a self-hosted Playground sandbox or a container runner.
- [The Playground runs one Go version (latest) and has no network or database] → Content targets the current Go release; the Postgres, Docker and CI parts of Pulse are done locally and verified through GitHub milestones, not in the browser.
- [Test-mode detection depends on `prog.go` containing tests and the program having no `main`] → Fixture tests pin this behavior; the server rejects learner code with `func main` in `tests` mode before calling the Playground.
- [Question completions can be faked from the browser] → Accepted: they are low-stakes; exercises and milestones, which matter for the portfolio, are server-verified.
- [GitHub API rate limits during verification] → A server token (5,000 requests/hour) and on-demand verification only, with no polling.
- [Function cold starts add latency to Run] → Accepted for the MVP; the loading state covers it.

## Migration Plan

New system, no data migration. Rollout: create the Supabase project and apply the migrations → configure the GitHub OAuth app and the Supabase Auth provider → set the Vercel environment variables (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GITHUB_TOKEN`) → deploy a preview, run the e2e tests → promote to production. Rollback: redeploy the previous Vercel build; schema changes are additive-only migrations.

## Open Questions

- Production domain name and course branding (does not affect specs or tasks).
- Whether to add a public, opt-in learner showcase page later (would be a separate change).
