export interface Milestone {
  id: string;
  tag: string; // e.g. "v0.1"
  title: string;
  levelId: string;
  goal: string;
  checklist: string[];
  linkedLessons: string[];
  optional?: boolean;
}

export const MILESTONES: Milestone[] = [
  {
    id: 'pulse-v0.1',
    tag: 'v0.1',
    title: 'Pulse v0.1 — CLI that checks one URL',
    levelId: 'level-1-foundations',
    goal: 'Build a small command-line Pulse that checks a single URL over HTTP and prints whether it is up, as your first Go program outside the browser.',
    checklist: [
      'A main package that takes a URL from the command line',
      'Sends an HTTP request with a timeout and prints UP or DOWN with the status code',
      'Exits with a non-zero status when the check fails',
      'Tagged release v0.1.0 pushed to GitHub',
    ],
    linkedLessons: ['level-1-foundations/hello-go', 'level-1-foundations/control-flow'],
  },
  {
    id: 'pulse-v0.2',
    tag: 'v0.2',
    title: 'Pulse v0.2 — YAML config and typed errors',
    levelId: 'level-2-types-and-errors',
    goal: 'Give Pulse a YAML config file for its targets and timeout, and model failures as typed Go errors you can inspect with errors.Is and errors.As.',
    checklist: [
      'Reads targets and timeout from a YAML config file',
      'Defines typed errors for DNS, connection and timeout failures',
      'Wraps errors with context using %w',
      'Tagged release v0.2.0 pushed to GitHub',
    ],
    linkedLessons: ['level-2-types-and-errors/errors-as-values', 'level-2-types-and-errors/packages-and-modules'],
  },
  {
    id: 'pulse-v0.3',
    tag: 'v0.3',
    title: 'Pulse v0.3 — HTTP, TCP and DNS checkers behind an interface',
    levelId: 'level-3-interfaces-and-testing',
    goal: 'Refactor Pulse around a Checker interface with HTTP, TCP and DNS implementations, covered by table-driven tests.',
    checklist: [
      'A Checker interface with HTTP, TCP and DNS implementations',
      'Table-driven tests for each checker, including failure cases',
      'Fake checkers used in tests of the runner (no real network in unit tests)',
      'Tagged release v0.3.0 pushed to GitHub',
    ],
    linkedLessons: ['level-3-interfaces-and-testing/interfaces', 'level-3-interfaces-and-testing/table-driven-tests'],
  },
  {
    id: 'pulse-v0.4',
    tag: 'v0.4',
    title: 'Pulse v0.4 — Concurrent checks with a worker pool',
    levelId: 'level-4-concurrency',
    goal: 'Run checks concurrently with a bounded worker pool, per-check timeouts via context, and clean cancellation. The race detector must pass.',
    checklist: [
      'Worker pool with a configurable number of workers',
      'Per-check timeouts and shutdown via context cancellation',
      'go test -race passes',
      'Tagged release v0.4.0 pushed to GitHub',
    ],
    linkedLessons: ['level-4-concurrency/channels', 'level-4-concurrency/concurrency-patterns'],
  },
  {
    id: 'pulse-v0.5',
    tag: 'v0.5',
    title: 'Pulse v0.5 — REST API with Postgres history',
    levelId: 'level-5-web-and-data',
    goal: 'Expose Pulse over a REST API (create/list checks, view history) and store check history in Postgres with database/sql.',
    checklist: [
      'REST endpoints for targets and check history, tested with httptest',
      'History persisted in Postgres; migrations committed to the repo',
      'Structured JSON logging and config from the environment',
      'Tagged release v0.5.0 pushed to GitHub',
    ],
    linkedLessons: ['level-5-web-and-data/http-servers-and-routing', 'level-5-web-and-data/database-sql-and-sql'],
  },
  {
    id: 'pulse-v1.0',
    tag: 'v1.0',
    title: 'Pulse v1.0 — Production service',
    levelId: 'level-6-production-go',
    goal: 'Package Pulse as a Docker image with CI, metrics, alerts on failed checks, and a simple status page. This is the portfolio release.',
    checklist: [
      'Multi-stage Dockerfile; image runs as a non-root user',
      'GitHub Actions workflow runs tests (with -race) and builds on every push',
      'Metrics endpoint and health/readiness endpoints',
      'README with overview, architecture diagram, how to run, design decisions and benchmarks',
      'Tagged release v1.0.0 pushed to GitHub',
    ],
    linkedLessons: ['level-6-production-go/docker-and-multi-stage-builds', 'level-6-production-go/ci-with-github-actions-and-linting'],
  },
  {
    id: 'pulse-v1.1',
    tag: 'v1.1',
    title: 'Pulse v1.1 — Multi-node Pulse with Raft (optional)',
    levelId: 'bonus-distributed-go',
    goal: 'Optional bonus: run Pulse as a small cluster that reaches consensus with Raft, so one node going down does not stop monitoring.',
    checklist: [
      'Nodes elect a leader using Raft (request votes and heartbeats)',
      'Check results are replicated through a replicated log',
      'A node can be killed and the cluster keeps working',
      'Tagged release v1.1.0 pushed to GitHub',
    ],
    linkedLessons: ['bonus-distributed-go/raft-leader-election'],
    optional: true,
  },
];

export const milestoneById = (id: string): Milestone | undefined =>
  MILESTONES.find((m) => m.id === id);

export const milestoneForLevel = (levelId: string): Milestone | undefined =>
  MILESTONES.find((m) => m.levelId === levelId && !m.optional);

export function tagMatches(tag: string, required: string): boolean {
  if (tag === required) return true;
  if (!tag.startsWith(`${required}.`)) return false;
  const rest = tag.slice(required.length + 1);
  return /^\d+(\.\d+)?$/.test(rest);
}

export interface RepoSnapshot {
  /** null when the repository is missing or private. */
  isPublic: boolean;
  tags: string[];
  hasReadme: boolean;
  hasWorkflow: boolean;
  hasSuccessfulRunForTag: boolean;
}

export interface VerifyOutcome {
  verified: boolean;
  failedChecks: string[];
}

export const MESSAGES = {
  repoNotVisible: "We can't see this repository. Make sure it exists and is public.",
  githubUnavailable: 'GitHub is unavailable right now. Try verifying again later.',
} as const;

export function tagFailureMessage(requiredTag: string): string {
  return `No tag ${requiredTag} or ${requiredTag}.x found. Push a tag with \`git tag ${requiredTag}.0 && git push --tags\`.`;
}

/** Pure milestone verification over a gathered repository snapshot (capstone-labs spec). */
export function evaluateRepo(milestone: Milestone, repo: RepoSnapshot): VerifyOutcome {
  const failedChecks: string[] = [];
  if (!repo.isPublic) {
    return { verified: false, failedChecks: [MESSAGES.repoNotVisible] };
  }
  const hasTag = repo.tags.some((t) => tagMatches(t, milestone.tag));
  if (!hasTag) failedChecks.push(tagFailureMessage(milestone.tag));

  if (milestone.tag === 'v1.0') {
    if (!repo.hasReadme) failedChecks.push('No README found in the repository. Add a README.md describing Pulse.');
    if (!repo.hasWorkflow) failedChecks.push('No GitHub Actions workflow found. Add a workflow under .github/workflows/.');
    if (hasTag && !repo.hasSuccessfulRunForTag) {
      failedChecks.push('No successful workflow run found for the tagged commit. Make CI pass on the tagged commit.');
    }
  }
  return { verified: failedChecks.length === 0, failedChecks };
}

export function shippedCount(statuses: Record<string, string>): number {
  return MILESTONES.filter((m) => !m.optional && statuses[m.id] === 'verified').length;
}
