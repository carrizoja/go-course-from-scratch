# Go from Scratch to Pro

An interactive, project-driven Go course: six levels from your first program
to production Go, plus a bonus distributed-systems level. Learners sign in
with GitHub, answer questions and write Go in the browser (graded on the
server against hidden tests via the Go Playground), and ship a portfolio
project — **Pulse**, a self-hosted uptime monitor — milestone by milestone.

Built with Astro (prerendered lessons + SSR dashboard/auth), React islands,
Tailwind, and Supabase (Postgres + GitHub OAuth). See
`openspec/changes/go-course-platform-mvp/` for the proposal, specs and
design decisions (D1–D11).

## Quick start (no accounts needed)

You need Node 22+. Go is only required for `verify:exercises` (Docker works
as a fallback).

```bash
npm install
npm run dev          # http://localhost:4321
```

Without Supabase configured the course map, lessons, questions and editor
all work; sign-in, code running and saved progress need an account (below),
or use the local mock auth:

```bash
DEV_MOCK_AUTH=1 npm run dev   # cookie-based demo user, for UI/e2e only
```

## Environment

Copy `.env.example` to `.env` and fill in your Supabase project values:

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Project URL (Auth + Postgres) |
| `SUPABASE_ANON_KEY` | Browser/SSR anon key (RLS still applies) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only, for account deletion |
| `GITHUB_TOKEN` | Optional; raises GitHub API limits for milestone verification |
| `DEV_MOCK_AUTH` | `1` enables the local mock user when Supabase is unset |

## Supabase setup

1. Create a project at [supabase.com](https://supabase.com), or run locally:
   `npx supabase start` (uses `supabase/config.toml`).
2. Apply migrations: `npx supabase db reset` — creates `profiles`,
   `block_progress`, `exercise_attempts`, `milestone_submissions`,
   `run_quota`, RLS policies and the `record_attempt` / `consume_run_quota`
   RPCs (see `supabase/migrations/`).
3. In the dashboard (or config.toml), enable the **GitHub** auth provider
   with a GitHub OAuth app; set the redirect URL to
   `http://localhost:4321/auth/callback` (and your production domain).

Learner data is isolated by row-level security (`user_id = auth.uid()`).
Exercise attempts are written only by the `record_attempt` RPC after
server-side grading — learners have no insert policy on that table.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Astro dev server |
| `npm run build` | Production build (Vercel adapter) |
| `npm run validate` | Content validation (ids, topics, completeness, answers) |
| `npm run verify:exercises` | `go test` every exercise solution; starters must fail |
| `npm test` | Vitest unit tests (domain, adapters, API handlers, curriculum) |
| `npm run test:e2e` | Playwright tests (mock auth, live dev server) |
| `npm run check:bundle` | Fails if hidden-test markers leak into client assets |
| `npm run db:test` | Migration + RLS/RPC tests against Docker Postgres |
| `npm run lint` / `npm run typecheck` | `tsc` / `astro check` |

CI (`.github/workflows/ci.yml`) runs all of the above on every push.

## Architecture

Ports-and-adapters layout (design D9):

```
src/domain/      pure logic: schemas, validator, grading, progress, reports, milestones
src/ports/       CodeRunner, ProgressRepository, RepoVerifier interfaces
src/adapters/    Supabase, Go Playground, GitHub, exercise/curriculum fs loaders
src/pages/       prerendered course map + lessons; SSR dashboard/settings/milestones; api/*
src/components/  React islands: editor (CodeMirror 6), Mcq, Blank, Heatmap, ...
exercises/       Go exercise files (hidden material stays server-side)
supabase/        migrations, config, database tests
```

## Authoring content

See [docs/authoring.md](docs/authoring.md) for the lesson/exercise formats
and validation rules.

## Deployment

1. Push to GitHub; CI must be green.
2. Create the Supabase project, apply migrations, configure GitHub OAuth.
3. Deploy on Vercel with the environment variables above; `/api/run` needs a
   function duration of at least 20 s (Playground calls take up to 15 s).
4. Run the e2e suite against the preview (`PLAYWRIGHT_BASE_URL=...`), then
   promote to production.
