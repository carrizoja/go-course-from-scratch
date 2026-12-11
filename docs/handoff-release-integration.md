# Handoff — release-integration complete (2026-12-11)

State for the next session (Claude Code or any other agent): **nothing is
pending on the release-integration feature.** This note is the summary; the
full logbook is `odd/tasks/release-integration.md` (L1–L7).

## Current state

- Branch: `master`, working tree clean, synced with origin. The merged local
  `feat/release-integration` branch was deleted.
- PR #4 merged (`ac9ecad`): auth API guard, OAuth/middleware e2e coverage,
  Astro `allowedDomains` for Vercel, runtime env resolution, PostgREST
  zero-row fix in `recordBlock`, island hydration/auth race fixes.
- OpenSpec change archived: `openspec/changes/archive/2026-12-11-go-course-platform-mvp/`;
  50 requirements synced into 7 main specs under `openspec/specs/`
  (`openspec validate --all` 7/7). Tasks were 45/45.
- Production: https://go-course-from-scratch.vercel.app (Ready). Preview and
  Production both bind the same Supabase project (`go-course-staging`); its
  ref is recorded in `odd/tasks/release-integration.md` (L3).
- Final gate passed locally and in CI (both runs): lint, typecheck,
  131 unit tests, content validate, 37 exercises; e2e 30/30 against preview
  (task 10.1) and 30/30 against production (task 10.3).

## Milestone verification — proven on prod

- A public demo repo, `carrizoja/pulse-demo` (tag `v0.1.0`), was submitted on
  prod and reached **Status: verified**. It can be deleted on GitHub whenever.
- `carrizoja/pulse-reference` is **private by design** (it is the reference
  solution). Submitting it on prod correctly yields `submitted` plus
  "We can't see this repository" — expected behavior, not a bug.
- Caveat: Vercel Production has **no `GITHUB_TOKEN`** env var, so milestone
  verification calls the GitHub API unauthenticated from Vercel's shared
  egress IPs. If verification intermittently reports a public repo as
  not-visible, add a token (see `.env.example`) to the Vercel project env.

## Environment notes

- No local Go toolchain on this machine; `npm run verify:exercises` works via
  the Docker fallback.
- E2E against a deployed URL: export `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY` from `.env` (never print them), then
  `PLAYWRIGHT_BASE_URL=<url> npm run test:e2e`. The helper in
  `tests/e2e/helpers/auth.ts` issues remote sessions with auto-created test
  users; global teardown deletes them.
- Never commit `.env` or secrets; never merge/push decisions beyond what the
  user asked for in the session.

## Optional follow-ups (user's call, none required)

- Delete the public `pulse-demo` repo and/or the remote `feat/release-integration` branch.
- Add `GITHUB_TOKEN` to Vercel Production/Preview env to remove the rate-limit caveat above.
