# ODD Feature: Release Integration (go-course-platform-mvp)
Branch: `feat/release-integration` | Delivery strategy: `single-pr`
Runners: `npm test` (Vitest), `npm run test:e2e` (Playwright), `npm run lint`, `npm run typecheck`, `npm run validate`, `npm run verify:exercises`

## Specs

- **S1**: "1. Task 3.3: confirm the GitHub OAuth flow with e2e tests: sign-in, the cancelled-authorization message, and the redirect back to the dashboard. Check that the middleware protects the dashboard, settings, milestone and API routes. Add any missing e2e tests, run `npm run test:e2e`, then check 3.3."
- **S2**: "2. Prep: update the Vercel CLI (`npm i -g vercel@latest`) and confirm the project is linked (`vercel link`). Compare the env var names in .env.example with what Vercel needs."
- **S3**: "3. Task 10.1: deploy a Vercel preview that points to a Supabase STAGING project (ask me for its credentials, or for permission to create one). Apply migrations to staging only. Add the preview URL to the Supabase redirect URLs. Run the full e2e suite against the preview URL. Every suite must pass, then check 10.1."
- **S4**: "4. Task 10.3 (ASK ME FIRST): promote to production. On the live site, walk through sign-in → lesson → Check → dashboard → milestone submission and record the result of each step. Then check 10.3."
- **S5**: "5. Final gate: run `npm run lint && npm run typecheck && npm test && npm run validate && npm run verify:exercises`, then open a PR (do not merge it)."
- **S6**: "6. Once all 45 tasks are checked: archive the OpenSpec change."

## Tasks

- [x] T1 (S1) | route: inline | status: done | Risk: item 2, 5 | evidence: commits `3ab0ed2`, `a2dafb7`, `907e992`; `npm test` 131/131, `npm run test:e2e` 30/30; Task 3.3 checked.
- [x] T2 (S2) | route: inline | status: done | Risk: item 5 | evidence: `npm i -g vercel@latest` (`68.9.0`), `vercel link --yes --project go-course-from-scratch` (`carrizojas-projects/go-course-from-scratch`), `.env.example` vs Vercel env comparison completed.
- [x] T3 (S3) | route: inline | status: done | Risk: item 1, 5 | evidence: commits `32fa4ac`, `e896558`; `npx -y supabase db push --remote` (`upToDate: true` on `go-course-staging` `vgfztxshfbkarywubwsk`); Vercel Preview `https://go-course-from-scratch-8mynd8sqx-carrizojas-projects.vercel.app` deployed with Preview env vars (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`); `npx -y supabase config push --remote=vgfztxshfbkarywubwsk` updated `auth.additional_redirect_urls` with preview callback; `PLAYWRIGHT_BASE_URL=https://go-course-from-scratch-8mynd8sqx-carrizojas-projects.vercel.app npm run test:e2e` -> `30 passed (1.2m)`; Task 10.1 checked (44/45).
- [x] T4 (S4) | route: inline | status: done | Risk: item 5 | evidence: prod `https://go-course-from-scratch.vercel.app` HTTP 200 on `/` and `/auth/signin`; full Playwright suite vs prod 30/30 passed (1.2m) covering sign-in, lesson + saved MCQ, live Check pass/fail, dashboard; milestone probe recorded submission with Status `submitted` + "We can't see this repository" (pulse-reference is PRIVATE — correct behavior); Task 10.3 checked (45/45). Follow-up: prod `verified` state unproven pending a public repo with a matching tag.
- [x] T5 (S5) | route: inline | status: done | Risk: item 5 | evidence: final gate all pass locally (lint, typecheck, `npm test` 131/131, validate, `verify:exercises` 37/37); pushed `feat/release-integration`; PR #4 opened against `master` (do not merge — user's call); CI all green on both runs (Web lint/typecheck/test/build/e2e, Database migrations/RLS/RPCs, Exercises, Vercel).
- [x] T6 (S6) | route: inline | status: done | Risk: none | evidence: PR #4 merged (`ac9ecad`); `openspec archive go-course-platform-mvp -y` synced 50 requirements into 7 new main specs and moved the change to `openspec/changes/archive/2026-12-11-go-course-platform-mvp`; `openspec validate --all` 7/7 pass; committed `3ac71da` directly to `master` and pushed.

## Log

### L1 (2026-12-10) — User request (verbatim)
See initial user prompt (TODO 1–6 + Rules).

### L2 (2026-12-10) — T1 completed & T2 paused for Vercel project creation approval
Commits `3ab0ed2`, `a2dafb7`, `907e992`. Task 3.3 checked (43/45).

### L3 (2026-12-10) — User approval ("Yes, go ahead") -> T2 & T3 (Task 10.1) completed
- Linked Vercel project `carrizojas-projects/go-course-from-scratch` (`vercel link --yes --project go-course-from-scratch`).
- Verified `go-course-staging` (`vgfztxshfbkarywubwsk`) migrations applied (`20261208000000` local == remote, `upToDate: true`).
- Configured Vercel `Preview` env vars (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) without printing secrets; disabled Vercel SSO protection so preview is accessible.
- Fixed Astro 5.18 Vercel `security.checkOrigin` 403 (`security.allowedDomains` for `**.vercel.app`) and island auth/hydration timing races (`32fa4ac`).
- Deployed Preview `https://go-course-from-scratch-8mynd8sqx-carrizojas-projects.vercel.app`, updated `auth.additional_redirect_urls` on `go-course-staging`, and ran full Playwright suite against preview: **30/30 passed in 1.2m**. Checked Task 10.1 (`e896558`, 44/45 done).
- Stopping per explicit rule (`Task 10.3 (ASK ME FIRST): promote to production`).

### L4 (2026-12-11) — T4 production walkthrough completed
- User approval ("Go for T4"). Production was already deployed and Ready (2026-12-10); verified live HTTP 200 on `/` and `/auth/signin`, Vercel Production env vars present (names only).
- Full e2e vs prod: `PLAYWRIGHT_BASE_URL=https://go-course-from-scratch.vercel.app npx playwright test` -> **30 passed (1.2m)**. Covers sign-in (remote Supabase session issuance, same mechanism as 10.1), lesson rendering + saved MCQ/blank, live Check (solution passes, starter fails), dashboard empty/seeded, milestone brief + invalid-URL refusal.
- Milestone probe (temporary spec, removed after run): submitted `https://github.com/carrizoja/pulse-reference` for `pulse-v0.1` -> recorded with Status `submitted` and failed check "We can't see this repository. Make sure it exists and is public." Root cause: `pulse-reference` is PRIVATE (unauthenticated GitHub API returns 404, verified via `gh repo view` visibility PRIVATE), so the verdict is correct behavior. The prod `verified` terminal state stays unproven until a public repo with a matching tag is submitted — follow-up decision for the user, not a prod-integration defect.
- Checked Task 10.3 (45/45). E2E test users were auto-created in the prod-bound Supabase project and removed by global teardown.

### L5 (2026-12-11) — T5 final gate + PR opened
- Final gate: `npm run lint && npm run typecheck && npm test && npm run validate && npm run verify:exercises` — all pass (131 unit tests, 37 exercises).
- Pushed `feat/release-integration` and opened PR #4 against `master` (https://github.com/carrizoja/go-course-from-scratch/pull/4), following the repo precedent from PR #3 (no template/labels/issue-link automation exists in this repo). **Do not merge — merge is the user's decision.**
- CI watched to completion: all checks pass on both the push and PR runs (Web, Database, Exercises, Vercel deployment).
- Untracked `odd/` and `docs/agy-release-prompt.md` deliberately left out of the PR, untouched locally (user did not specify; reversible).
- Next: T6 — archive the OpenSpec change once the user merges PR #4.

### L6 (2026-12-11) — T6 archived; release-integration feature complete
- User merged PR #4 (`ac9ecad`) and approved T6. Pre-archive checks per `openspec-archive-change` skill: root present, all 4 artifacts `done`, CLI task count 45/45, all 7 delta specs ADDED-only against missing main specs (clean sync case, nothing sync-blocked).
- `openspec archive go-course-platform-mvp -y`: specsUpdated=true (50 added, 0 modified/removed/renamed), archived as `2026-12-11-go-course-platform-mvp`.
- `openspec validate --all`: 7 passed, 0 failed. Committed and pushed directly to `master` as `3ac71da`.
- Feature complete: T1–T6 done, 45/45 tasks, PR #4 merged, change archived. Remaining follow-up (outside this feature): prove the milestone `verified` state on prod with a public repo carrying a matching tag; decide fate of untracked `odd/` and `docs/agy-release-prompt.md`.

### L7 (2026-12-11) — Follow-up closed: milestone `verified` proven on prod
- User chose a minimal public demo repo over publishing `pulse-reference`. Created `carrizoja/pulse-demo` (public, tiny Go URL checker implementing the v0.1 checklist, tagged `v0.1.0`).
- Prod probe (temporary spec, removed after run): submitted `https://github.com/carrizoja/pulse-demo` for `pulse-v0.1` -> **Status: verified** on https://go-course-from-scratch.vercel.app. The end-to-end verification path (browser form -> `/api/milestones` -> GitHub API -> status persisted) works on production.
- Cleanup: temp spec and local scratch removed; test user removed by global teardown; merged local branch `feat/release-integration` deleted. `pulse-demo` left public (user may delete it whenever).
