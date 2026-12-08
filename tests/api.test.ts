import { describe, expect, it, vi, beforeEach } from 'vitest';
import { POST as runPost, runDeps } from '../src/pages/api/run.js';
import { POST as blocksPost } from '../src/pages/api/progress/blocks.js';
import { POST as milestonePost, verifierDeps } from '../src/pages/api/milestones.js';
import { memoryRepo } from '../src/adapters/memoryRepo.js';
import { PlaygroundUnavailableError } from '../src/ports/index.js';
import type { PlaygroundCodeRunner } from '../src/adapters/playground.js';

function ctx(userId: string | null, body: unknown, headers: Record<string, string> = {}) {
  return {
    locals: { user: userId ? { id: userId } : null },
    request: new Request('http://localhost/api/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    }),
    url: new URL('http://localhost/api/run'),
    cookies: { get: () => undefined, set: () => undefined, delete: () => undefined },
    redirect: (p: string) => new Response(null, { status: 302, headers: { Location: p } }),
  } as never;
}

const PASS = '=== RUN   TestSum\n--- PASS: TestSum (0.00s)\nPASS\n';

let compileCalls = 0;
function stubRunner(result: () => { output: string; errors: string; vetErrors: string }) {
  compileCalls = 0;
  runDeps.createRunner = () => ({
    compile: async () => {
      compileCalls += 1;
      return result();
    },
  }) as unknown as PlaygroundCodeRunner;
}

beforeEach(() => {
  compileCalls = 0;
});

describe('/api/run', () => {
  it('refuses unauthenticated requests without contacting the Playground', async () => {
    stubRunner(() => ({ output: PASS, errors: '', vetErrors: '' }));
    const res = await runPost(ctx(null, { exerciseId: 'ex-sum-slice', mode: 'run', code: 'package main' }));
    expect(res.status).toBe(401);
    expect(compileCalls).toBe(0);
  });

  it('rejects code over 64 KB before any Playground call', async () => {
    stubRunner(() => ({ output: '', errors: '', vetErrors: '' }));
    const big = 'x'.repeat(70 * 1024);
    const res = await runPost(
      ctx('big-user', { exerciseId: 'ex-sum-slice', mode: 'run', code: big }),
    );
    expect(res.status).toBe(413);
    const body = (await res.json()) as { message: string };
    expect(body.message).toBe('Code is too large to run (limit 64 KB).');
    expect(compileCalls).toBe(0);
  });

  it('checks code, returns per-test results, and records a hash-only attempt', async () => {
    stubRunner(() => ({ output: PASS, errors: '', vetErrors: '' }));
    const user = 'check-user';
    const code = 'package main\nfunc Sum(xs []int) int { return 0 }';
    const res = await runPost(
      ctx(user, {
        exerciseId: 'ex-sum-slice',
        lessonId: 'level-1-foundations/arrays-slices-and-maps',
        blockId: 'x1',
        mode: 'check',
        code,
      }),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { passed: boolean; tests: unknown[]; };
    expect(body.passed).toBe(true);
    expect(body.tests).toHaveLength(1);
    const attempts = await memoryRepo.listAttempts(user);
    expect(attempts).toHaveLength(1);
    expect(attempts[0].passed).toBe(true);
    expect(attempts[0].codeHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(attempts[0])).not.toContain('func Sum');
  });

  it('rejects func main in tests-mode check without calling the Playground', async () => {
    stubRunner(() => ({ output: '', errors: '', vetErrors: '' }));
    const res = await runPost(
      ctx('main-user', { exerciseId: 'ex-sum-slice', mode: 'check', code: 'package main\nfunc main() {}' }),
    );
    const body = (await res.json()) as { message: string };
    expect(body.message).toBe('Remove func main(): this exercise is graded with tests.');
    expect(compileCalls).toBe(0);
  });

  it('reports Playground unavailability and records no attempt', async () => {
    runDeps.createRunner = () => ({
      compile: async () => {
        throw new PlaygroundUnavailableError();
      },
    }) as unknown as PlaygroundCodeRunner;
    const user = 'unavail-user';
    const res = await runPost(
      ctx(user, {
        exerciseId: 'ex-sum-slice',
        lessonId: 'level-1-foundations/arrays-slices-and-maps',
        blockId: 'x1',
        mode: 'check',
        code: 'package main\nfunc Sum(xs []int) int { return 1 }',
      }),
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as { message: string; unavailable: boolean };
    expect(body.unavailable).toBe(true);
    expect(body.message).toContain('The Go Playground is unavailable right now.');
    expect(await memoryRepo.listAttempts(user)).toEqual([]);
  });

  it('rate-limits the 21st request in a minute', async () => {
    stubRunner(() => ({ output: 'ok\n', errors: '', vetErrors: '' }));
    const user = 'ratelimit-user';
    for (let i = 0; i < 20; i++) {
      const r = await runPost(ctx(user, { exerciseId: 'ex-hello-print', mode: 'run', code: 'package main\nfunc main(){println(1)}' }));
      expect(r.status).toBe(200);
    }
    const r21 = await runPost(ctx(user, { exerciseId: 'ex-hello-print', mode: 'run', code: 'package main\nfunc main(){println(1)}' }));
    expect(r21.status).toBe(429);
    const body = (await r21.json()) as { message: string };
    expect(body.message).toContain("You're running code too fast.");
  });

  it('does not record Run requests as attempts', async () => {
    stubRunner(() => ({ output: '1\n', errors: '', vetErrors: '' }));
    const user = 'runonly-user';
    await runPost(ctx(user, { exerciseId: 'ex-hello-print', mode: 'run', code: 'package main\nfunc main(){println(1)}' }));
    expect(await memoryRepo.listAttempts(user)).toEqual([]);
  });
});

describe('/api/progress/blocks', () => {
  it('keeps the original completion time on re-answer', async () => {
    const user = 'progress-user';
    const make = () =>
      ctx(user, { lessonId: 'level-1-foundations/hello-go', blockId: 'q1' });
    const first = (await (await blocksPost(make())).json()) as { completion: { completedAt: string } };
    const second = (await (await blocksPost(make())).json()) as { completion: { completedAt: string } };
    expect(second.completion.completedAt).toBe(first.completion.completedAt);
  });

  it('refuses unknown or non-gradable blocks', async () => {
    const res = await blocksPost(ctx('progress-user2', { lessonId: 'level-1-foundations/hello-go', blockId: 't1' }));
    expect(res.status).toBe(400);
  });
});

describe('/api/milestones', () => {
  it('refuses invalid repository URLs with the spec message', async () => {
    verifierDeps.createVerifier = () => ({ verify: vi.fn() }) as never;
    const res = await milestonePost(
      ctx('ms-user', { milestoneId: 'pulse-v0.1', repoUrl: 'https://gitlab.com/ana/pulse' }),
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { message: string };
    expect(body.message).toBe('Enter a public GitHub repository URL, like https://github.com/you/pulse.');
  });

  it('saves a verified submission', async () => {
    verifierDeps.createVerifier = () => ({
      verify: async () => ({ verified: true, failedChecks: [] }),
    }) as never;
    const user = 'ms-ok-user';
    const res = await milestonePost(ctx(user, { milestoneId: 'pulse-v0.1', repoUrl: 'https://github.com/ana/pulse' }));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { submission: { status: string } };
    expect(body.submission.status).toBe('verified');
    const stored = await memoryRepo.getMilestone(user, 'pulse-v0.1');
    expect(stored?.status).toBe('verified');
  });

  it('offers the previous submission URL as default when none is given', async () => {
    const user = 'ms-default-user';
    await memoryRepo.upsertMilestone({
      userId: user, milestoneId: 'pulse-v0.2', repoUrl: 'https://github.com/ana/pulse2',
      status: 'submitted', failedChecks: [], updatedAt: new Date().toISOString(),
    });
    verifierDeps.createVerifier = () => ({
      verify: async () => ({ verified: false, failedChecks: ['No tag v0.2 or v0.2.x found. Push a tag with `git tag v0.2.0 && git push --tags`.'] }),
    }) as never;
    const res = await milestonePost(ctx(user, { milestoneId: 'pulse-v0.2', repoUrl: '' }));
    expect(res.status).toBe(200);
    const stored = await memoryRepo.getMilestone(user, 'pulse-v0.2');
    expect(stored?.repoUrl).toBe('https://github.com/ana/pulse2');
    expect(stored?.failedChecks[0]).toContain('No tag v0.2');
  });

  it('leaves status unchanged when GitHub is unavailable', async () => {
    const { RepoVerifierUnavailableError } = await import('../src/ports/index.js');
    verifierDeps.createVerifier = () => ({
      verify: async () => {
        throw new RepoVerifierUnavailableError();
      },
    }) as never;
    const user = 'ms-down-user';
    const res = await milestonePost(ctx(user, { milestoneId: 'pulse-v0.3', repoUrl: 'https://github.com/ana/pulse' }));
    const body = (await res.json()) as { message: string; submission: { status: string; failedChecks: string[] } };
    expect(body.message).toContain('GitHub is unavailable right now.');
    expect(body.submission.status).toBe('submitted');
    expect(body.submission.failedChecks).toEqual([]);
  });
});
