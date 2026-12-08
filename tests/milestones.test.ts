import { describe, expect, it } from 'vitest';
import {
  MILESTONES,
  evaluateRepo,
  milestoneById,
  shippedCount,
  tagMatches,
  type RepoSnapshot,
} from '../src/domain/milestones.js';
import { GitHubRepoVerifier, parseRepoUrl } from '../src/adapters/github.js';
import { RepoVerifierUnavailableError, isValidRepoUrl } from '../src/ports/index.js';

const publicRepo: RepoSnapshot = {
  isPublic: true,
  tags: ['v0.1.0', 'v0.2.0'],
  hasReadme: true,
  hasWorkflow: true,
  hasSuccessfulRunForTag: true,
};

describe('milestone definitions', () => {
  it('defines the six milestones in order plus optional v1.1', () => {
    expect(MILESTONES.map((m) => m.tag)).toEqual(['v0.1', 'v0.2', 'v0.3', 'v0.4', 'v0.5', 'v1.0', 'v1.1']);
    expect(MILESTONES.at(-1)?.optional).toBe(true);
    for (const m of MILESTONES) {
      expect(m.goal.length).toBeGreaterThan(0);
      expect(m.checklist.length).toBeGreaterThan(0);
      expect(m.linkedLessons.length).toBeGreaterThan(0);
    }
  });

  it('counts shipped milestones excluding the bonus', () => {
    expect(shippedCount({ 'pulse-v0.1': 'verified', 'pulse-v0.2': 'verified', 'pulse-v1.1': 'verified' })).toBe(2);
  });
});

describe('tag matching', () => {
  it('matches v0.1 and v0.1.0 but not v0.10', () => {
    expect(tagMatches('v0.1', 'v0.1')).toBe(true);
    expect(tagMatches('v0.1.0', 'v0.1')).toBe(true);
    expect(tagMatches('v0.10', 'v0.1')).toBe(false);
    expect(tagMatches('v0.2.0', 'v0.1')).toBe(false);
  });
});

describe('evaluateRepo (pure verification)', () => {
  it('verifies when the matching tag is present', () => {
    const out = evaluateRepo(milestoneById('pulse-v0.2')!, publicRepo);
    expect(out).toEqual({ verified: true, failedChecks: [] });
  });

  it('reports the exact missing-tag message', () => {
    const out = evaluateRepo(milestoneById('pulse-v0.3')!, publicRepo);
    expect(out.verified).toBe(false);
    expect(out.failedChecks).toContain(
      'No tag v0.3 or v0.3.x found. Push a tag with `git tag v0.3.0 && git push --tags`.',
    );
  });

  it('reports private/missing repositories with the spec message', () => {
    const out = evaluateRepo(milestoneById('pulse-v0.1')!, { ...publicRepo, isPublic: false });
    expect(out.failedChecks).toEqual(["We can't see this repository. Make sure it exists and is public."]);
  });

  it('for v1.0 also requires README, workflow and a successful run', () => {
    const repo: RepoSnapshot = {
      isPublic: true,
      tags: ['v1.0.0'],
      hasReadme: false,
      hasWorkflow: false,
      hasSuccessfulRunForTag: false,
    };
    const out = evaluateRepo(milestoneById('pulse-v1.0')!, repo);
    expect(out.verified).toBe(false);
    expect(out.failedChecks.some((f) => f.includes('README'))).toBe(true);
    expect(out.failedChecks.some((f) => f.includes('workflow'))).toBe(true);
    expect(out.failedChecks.some((f) => f.includes('successful workflow run'))).toBe(true);
  });
});

describe('repo URL validation', () => {
  it('accepts only https://github.com/<owner>/<repo>', () => {
    expect(isValidRepoUrl('https://github.com/ana/pulse')).toBe(true);
    expect(isValidRepoUrl('https://gitlab.com/ana/pulse')).toBe(false);
    expect(isValidRepoUrl('http://github.com/ana/pulse')).toBe(false);
    expect(parseRepoUrl('https://github.com/ana/pulse')).toEqual({ owner: 'ana', repo: 'pulse' });
  });
});

describe('GitHubRepoVerifier adapter (recorded fixtures)', () => {
  function fakeFetch(routes: Record<string, { status: number; json: unknown }>) {
    return (async (url: string) => {
      for (const [path, res] of Object.entries(routes)) {
        if (url.includes(path)) {
          return {
            ok: res.status >= 200 && res.status < 300,
            status: res.status,
            json: async () => res.json,
          } as Response;
        }
      }
      return { ok: false, status: 404, json: async () => ({}) } as Response;
    }) as unknown as typeof fetch;
  }

  it('verifies a public repo with the tag', async () => {
    const fetchFn = fakeFetch({
      '/repos/ana/pulse/tags': { status: 200, json: [{ name: 'v0.2.0' }] },
      '/repos/ana/pulse': { status: 200, json: { private: false } },
    });
    const verifier = new GitHubRepoVerifier(fetchFn);
    const out = await verifier.verify('https://github.com/ana/pulse', milestoneById('pulse-v0.2')!);
    expect(out.verified).toBe(true);
  });

  it('treats a private repo as not visible', async () => {
    const fetchFn = fakeFetch({
      '/repos/ana/pulse': { status: 200, json: { private: true } },
    });
    const verifier = new GitHubRepoVerifier(fetchFn);
    const out = await verifier.verify('https://github.com/ana/pulse', milestoneById('pulse-v0.1')!);
    expect(out.failedChecks[0]).toContain("can't see this repository");
  });

  it('throws Unavailable on network failure', async () => {
    const fetchFn = (async () => {
      throw new Error('ECONNRESET');
    }) as unknown as typeof fetch;
    const verifier = new GitHubRepoVerifier(fetchFn);
    await expect(verifier.verify('https://github.com/ana/pulse', milestoneById('pulse-v0.1')!)).rejects.toBeInstanceOf(
      RepoVerifierUnavailableError,
    );
  });

  it('verifies v1.0 end to end through the adapter', async () => {
    const fetchFn = fakeFetch({
      '/actions/runs': { status: 200, json: { workflow_runs: [{ conclusion: 'success' }] } },
      '/git/ref/tags/': { status: 200, json: { object: { sha: 'abc123', type: 'commit' } } },
      '/contents/.github/workflows': { status: 200, json: [{ name: 'ci.yml' }] },
      '/readme': { status: 200, json: { name: 'README.md' } },
      '/tags': { status: 200, json: [{ name: 'v1.0.0' }] },
      '/repos/ana/pulse': { status: 200, json: { private: false } },
    });
    const verifier = new GitHubRepoVerifier(fetchFn);
    const out = await verifier.verify('https://github.com/ana/pulse', milestoneById('pulse-v1.0')!);
    expect(out).toEqual({ verified: true, failedChecks: [] });
  });
});
