import type { APIRoute } from 'astro';
import { getRepository, json, requireUser, unauthorized } from '../../lib/server.js';
import { MESSAGES, milestoneById } from '../../domain/milestones.js';
import {
  RepoVerifierUnavailableError,
  isValidRepoUrl,
  type RepoVerifier,
} from '../../ports/index.js';
import { GitHubRepoVerifier } from '../../adapters/github.js';
import { envVal } from '../../lib/supabase.js';

export const verifierDeps: { createVerifier: () => RepoVerifier } = {
  createVerifier: () => new GitHubRepoVerifier(fetch, envVal('GITHUB_TOKEN') || undefined),
};

export const INVALID_URL_MESSAGE = 'Enter a public GitHub repository URL, like https://github.com/you/pulse.';

export const GET: APIRoute = async (context) => {
  const user = requireUser(context);
  if (!user) return unauthorized();
  const submissions = await getRepository(context).listMilestones(user.id);
  return json({ submissions });
};

async function handleSubmit(context: Parameters<APIRoute>[0]) {
  const user = requireUser(context);
  if (!user) return unauthorized();
  const repo = getRepository(context);

  let milestoneId = '';
  let repoUrl = '';
  const contentType = context.request.headers.get('content-type') ?? '';
  const formMode = !contentType.includes('application/json');
  const respond = (data: unknown, status = 200, msg?: string) => {
    if (formMode) {
      const q = msg ? `?msg=${msg}` : '';
      return context.redirect(`/milestones/${milestoneId}${q}`);
    }
    return json(data, status);
  };
  if (contentType.includes('application/json')) {
    const body = (await context.request.json().catch(() => ({}))) as { milestoneId?: unknown; repoUrl?: unknown };
    milestoneId = typeof body.milestoneId === 'string' ? body.milestoneId : '';
    repoUrl = typeof body.repoUrl === 'string' ? body.repoUrl.trim() : '';
  } else {
    const form = await context.request.formData().catch(() => null);
    milestoneId = String(form?.get('milestoneId') ?? '');
    repoUrl = String(form?.get('repoUrl') ?? '').trim();
  }

  const milestone = milestoneById(milestoneId);
  if (!milestone) return json({ error: 'unknown_milestone' }, 404);

  if (!repoUrl) {
    const previous = await repo.getMilestone(user.id, milestoneId);
    repoUrl = previous?.repoUrl ?? '';
  }
  if (!isValidRepoUrl(repoUrl)) {
    return respond({ error: 'invalid_url', message: INVALID_URL_MESSAGE }, 400, 'invalid');
  }

  // Save as submitted first, then verify synchronously (design D10).
  await repo.upsertMilestone({
    userId: user.id,
    milestoneId,
    repoUrl,
    status: 'submitted',
    failedChecks: [],
    updatedAt: new Date().toISOString(),
  });

  try {
    const outcome = await verifierDeps.createVerifier().verify(repoUrl, milestone);
    const saved = await repo.upsertMilestone({
      userId: user.id,
      milestoneId,
      repoUrl,
      status: outcome.verified ? 'verified' : 'submitted',
      failedChecks: outcome.failedChecks,
      updatedAt: new Date().toISOString(),
    });
    return respond({ ok: true, submission: saved });
  } catch (err) {
    if (err instanceof RepoVerifierUnavailableError) {
      // Leave status unchanged on a GitHub outage; report no failed checks.
      const current = await repo.getMilestone(user.id, milestoneId);
      return respond({
        ok: false,
        unavailable: true,
        message: MESSAGES.githubUnavailable,
        submission: current,
      }, 200, 'unavailable');
    }
    throw err;
  }
}

export const POST: APIRoute = handleSubmit;
