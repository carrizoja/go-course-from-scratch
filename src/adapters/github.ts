import { evaluateRepo, type Milestone, type RepoSnapshot } from '../domain/milestones.js';
import { RepoVerifierUnavailableError, type RepoVerifier } from '../ports/index.js';

export function parseRepoUrl(url: string): { owner: string; repo: string } | null {
  const m = url.trim().match(/^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)\/?$/);
  if (!m) return null;
  return { owner: m[1], repo: m[2] };
}

/**
 * GitHub REST adapter (design D10). Public data only; a server token raises
 * the rate limit to 5,000 req/hour. Network/5xx failures raise
 * RepoVerifierUnavailableError so callers can leave status unchanged.
 */
export class GitHubRepoVerifier implements RepoVerifier {
  constructor(
    private readonly fetchFn: typeof fetch = fetch,
    private readonly token: string | undefined = undefined,
    private readonly timeoutMs = 10_000,
  ) {}

  private async getJson(path: string): Promise<{ status: number; json: unknown }> {
    let res: Response;
    try {
      res = await this.fetchFn(`https://api.github.com${path}`, {
        headers: {
          Accept: 'application/vnd.github+json',
          ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
        },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      throw new RepoVerifierUnavailableError();
    }
    if (res.status >= 500) throw new RepoVerifierUnavailableError();
    let json: unknown = null;
    try {
      json = await res.json();
    } catch {
      /* 404 bodies may be empty in stubs */
    }
    return { status: res.status, json };
  }

  async gatherSnapshot(repoUrl: string, milestone: Milestone): Promise<RepoSnapshot> {
    const parsed = parseRepoUrl(repoUrl);
    if (!parsed) {
      return { isPublic: false, tags: [], hasReadme: false, hasWorkflow: false, hasSuccessfulRunForTag: false };
    }
    const base = `/repos/${parsed.owner}/${parsed.repo}`;

    const repoRes = await this.getJson(base);
    const repo = repoRes.json as { private?: boolean } | null;
    const isPublic = repoRes.status === 200 && repo !== null && repo.private === false;
    if (!isPublic) {
      return { isPublic: false, tags: [], hasReadme: false, hasWorkflow: false, hasSuccessfulRunForTag: false };
    }

    const tagsRes = await this.getJson(`${base}/tags?per_page=100`);
    const tags = Array.isArray(tagsRes.json)
      ? (tagsRes.json as { name: string }[]).map((t) => t.name)
      : [];

    let hasReadme = false;
    let hasWorkflow = false;
    let hasSuccessfulRunForTag = false;

    if (milestone.tag === 'v1.0') {
      const readmeRes = await this.getJson(`${base}/readme`);
      hasReadme = readmeRes.status === 200;

      const wfRes = await this.getJson(`${base}/contents/.github/workflows`);
      hasWorkflow = wfRes.status === 200 && Array.isArray(wfRes.json) && (wfRes.json as unknown[]).length > 0;

      // Find the commit the matching tag points at, then look for a
      // successful Actions run for that commit.
      const matchingTag = tags.find((t) => t === milestone.tag || t.startsWith(`${milestone.tag}.`));
      if (matchingTag) {
        const refRes = await this.getJson(`${base}/git/ref/tags/${matchingTag}`);
        const ref = refRes.json as { object?: { sha?: string; type?: string } } | null;
        let sha = ref?.object?.sha;
        if (ref?.object?.type === 'tag' && sha) {
          const tagRes = await this.getJson(`${base}/git/tags/${sha}`);
          const tagObj = tagRes.json as { object?: { sha?: string } } | null;
          sha = tagObj?.object?.sha ?? sha;
        }
        if (sha) {
          const runsRes = await this.getJson(`${base}/actions/runs?head_sha=${sha}&per_page=20`);
          const runs = runsRes.json as { workflow_runs?: { conclusion?: string | null }[] } | null;
          hasSuccessfulRunForTag = (runs?.workflow_runs ?? []).some((r) => r.conclusion === 'success');
        }
      }
    }

    return { isPublic, tags, hasReadme, hasWorkflow, hasSuccessfulRunForTag };
  }

  async verify(repoUrl: string, milestone: Milestone) {
    const snapshot = await this.gatherSnapshot(repoUrl, milestone);
    return evaluateRepo(milestone, snapshot);
  }
}
