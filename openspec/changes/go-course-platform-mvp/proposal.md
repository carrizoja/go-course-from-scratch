# Proposal

## Why

There is no interactive, project-driven Go course that takes a learner from zero to production-grade Go and leaves them with a portfolio piece worth showing on GitHub and LinkedIn. The Rust course proved the lesson/exercise format works, but it was single-device (localStorage) with client-visible grading; this course needs learner accounts, server-side progress, and a progress dashboard so learners can resume anywhere and see how they are doing.

## What Changes

- New web platform for a "Go from Scratch to Pro" course, built with Astro (server-rendered pages), React islands for interactive parts, and Tailwind for styling.
- Learner accounts: sign up / sign in with GitHub (OAuth), sign out, and per-learner data isolation.
- Curriculum stored in the repository as typed content (levels → lessons → blocks), validated at build time. Six levels from fundamentals to production Go, plus an optional bonus.
- Lesson player with explanations, multiple-choice and fill-in-the-blank questions, and Go code exercises with an in-browser editor.
- Code runner: an authenticated server endpoint that compiles and runs learner Go code through the official Go Playground (which cannot be called from the browser directly: it sends no CORS headers), with per-learner rate limiting and server-side grading against hidden tests.
- Learner progress saved to the learner's account: block completions, exercise attempts (pass/fail plus a hash of the code, never the code itself), and capstone lab submissions.
- Progress dashboard with reports: completion per level, overall progress, daily streak, activity heatmap, first-try pass rate, weakest topics, and capstone milestones shipped.
- Progressive capstone "Pulse", a self-hosted uptime monitor that learners build across all six levels, from a CLI (v0.1) to a containerized, observable service with a REST API, Postgres, alerts and a status page (v1.0), each milestone published as a tagged release in the learner's own GitHub repository. Optional bonus: multi-node Pulse with Raft.

## Capabilities

### New Capabilities

- `learner-accounts`: Sign up, sign in and sign out with GitHub, session handling, protected pages, and isolation so a learner can only read and write their own data.
- `course-content`: Curriculum structure (levels, lessons, typed blocks), content validation, and the required topics of levels 1–6 and the bonus.
- `lesson-player`: Course map, rendering of lesson blocks, immediate feedback for questions, lesson navigation, and accessibility.
- `code-runner`: Editing, running and checking Go code through the authenticated server proxy to the Go Playground, rate limiting, server-side grading, and failure handling.
- `learner-progress`: Recording block completion, exercise attempts and lab submissions to the learner's account, deriving lesson and level completion, and progress reset.
- `progress-dashboard`: The learner dashboard and its reports (completion per level, streak, activity heatmap, first-try pass rate, weakest topics, milestones shipped).
- `capstone-labs`: The Pulse capstone: milestones per level, their acceptance criteria, submission of a GitHub repository and release tag, and the portfolio deliverables (README, CI, architecture diagram).

### Modified Capabilities

None. This is a new project with no existing specs.

## Impact

- New repository codebase: Astro application, React components, Tailwind configuration, content collections, server API routes.
- New external dependencies: Supabase (Postgres database and Auth), GitHub OAuth app, the Go Playground compile service (`go.dev/_/compile`), and a server-capable host for Astro SSR (for example Vercel or Netlify).
- New database schema with row-level security and SQL views for dashboard reports; secrets (Supabase keys, OAuth credentials) managed as environment variables.
- Privacy: learner code passes through the server only on its way to the Go Playground and is not stored.
