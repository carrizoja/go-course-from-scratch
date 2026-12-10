import { describe, expect, it } from 'vitest';
import { PlaygroundCodeRunner } from '../src/adapters/playground.js';
import { loadExercise, listExerciseIds } from '../src/adapters/exerciseLoader.js';
import { MemoryProgressRepository } from '../src/adapters/memoryRepo.js';
import { SupabaseProgressRepository } from '../src/adapters/supabaseRepo.js';
import { PlaygroundUnavailableError } from '../src/ports/index.js';

describe('PlaygroundCodeRunner adapter (recorded fixtures)', () => {
  it('returns stdout events on success', async () => {
    const fetchFn = (async () =>
      ({
        ok: true,
        status: 200,
        json: async () => ({
          Errors: '',
          Events: [{ Message: 'hi\n', Kind: 'stdout', Delay: 0 }],
          VetErrors: '',
        }),
      }) as Response) as unknown as typeof fetch;
    const runner = new PlaygroundCodeRunner(fetchFn);
    const res = await runner.compile('package main');
    expect(res.output).toBe('hi\n');
    expect(res.errors).toBe('');
  });

  it('surfaces compiler errors without throwing', async () => {
    const fetchFn = (async () =>
      ({
        ok: true,
        status: 200,
        json: async () => ({ Errors: './prog.go:2:14: declared and not used: x\n', Events: null, VetErrors: '' }),
      }) as Response) as unknown as typeof fetch;
    const runner = new PlaygroundCodeRunner(fetchFn);
    const res = await runner.compile('package main');
    expect(res.errors).toContain('declared and not used: x');
  });

  it('throws Unavailable on HTTP 500, network failure, and unexpected shapes', async () => {
    const fiveHundred = (async () => ({ ok: false, status: 500, json: async () => ({}) }) as Response) as unknown as typeof fetch;
    await expect(new PlaygroundCodeRunner(fiveHundred).compile('x')).rejects.toBeInstanceOf(PlaygroundUnavailableError);

    const netFail = (async () => {
      throw new Error('timeout');
    }) as unknown as typeof fetch;
    await expect(new PlaygroundCodeRunner(netFail).compile('x')).rejects.toBeInstanceOf(PlaygroundUnavailableError);

    const weird = (async () =>
      ({ ok: true, status: 200, json: async () => ({ hello: 'world' }) }) as Response) as unknown as typeof fetch;
    await expect(new PlaygroundCodeRunner(weird).compile('x')).rejects.toBeInstanceOf(PlaygroundUnavailableError);
  });
});

describe('exercise loader (server-only)', () => {
  it('loads a sample exercise with starter, solution and hidden tests', () => {
    const ex = loadExercise('ex-sum-slice');
    expect(ex.meta.mode).toBe('tests');
    expect(ex.starterCode).toContain('func Sum');
    expect(ex.solutionCode).toContain('total += x');
    expect(ex.hiddenTestCode).toContain('hidden:ex-sum-slice');
    expect(ex.runCode).toContain('func main');
  });

  it('loads output-mode exercises with expected output', () => {
    const ex = loadExercise('ex-hello-print');
    expect(ex.meta.mode).toBe('output');
    expect(ex.expectedOutput).toContain('hello, gopher');
  });

  it('rejects path traversal ids', () => {
    expect(() => loadExercise('../etc')).toThrow();
  });

  it('finds all shipped exercises', () => {
    expect(listExerciseIds().length).toBeGreaterThanOrEqual(37);
  });
});

describe('MemoryProgressRepository', () => {
  it('keeps the original completion time on re-answer (idempotent)', async () => {
    const repo = new MemoryProgressRepository();
    const first = await repo.recordBlock('u1', 'l1/a', 'q1');
    const second = await repo.recordBlock('u1', 'l1/a', 'q1');
    expect(second.completedAt).toBe(first.completedAt);
    expect(await repo.listCompletions('u1')).toHaveLength(1);
  });

  it('isolates learners from each other', async () => {
    const repo = new MemoryProgressRepository();
    await repo.recordBlock('alice', 'l1/a', 'q1');
    expect(await repo.listCompletions('bob')).toEqual([]);
  });

  it('records identical resubmissions as two attempts with the same hash', async () => {
    const repo = new MemoryProgressRepository();
    await repo.recordAttempt('u1', 'ex-1', false, 'abc123', 'l1/a', 'x1');
    await repo.recordAttempt('u1', 'ex-1', false, 'abc123', 'l1/a', 'x1');
    const attempts = await repo.listAttempts('u1');
    expect(attempts).toHaveLength(2);
    expect(attempts[0].codeHash).toBe('abc123');
    expect(attempts[1].codeHash).toBe('abc123');
  });

  it('allows 20 runs per minute and rejects the 21st', async () => {
    const repo = new MemoryProgressRepository();
    for (let i = 0; i < 20; i++) {
      expect(await repo.consumeRunQuota('quota-user')).toBe(true);
    }
    expect(await repo.consumeRunQuota('quota-user')).toBe(false);
  });

  it('reset removes completions, attempts and milestones but keeps the user', async () => {
    const repo = new MemoryProgressRepository();
    await repo.recordBlock('u1', 'l1/a', 'q1');
    await repo.recordAttempt('u1', 'ex-1', true, 'h', 'l1/a', 'x1');
    await repo.upsertMilestone({
      userId: 'u1', milestoneId: 'pulse-v0.1', repoUrl: 'https://github.com/a/b',
      status: 'verified', failedChecks: [], updatedAt: new Date().toISOString(),
    });
    await repo.resetProgress('u1');
    expect(await repo.listCompletions('u1')).toEqual([]);
    expect(await repo.listAttempts('u1')).toEqual([]);
    expect(await repo.listMilestones('u1')).toEqual([]);
  });
});

describe('SupabaseProgressRepository', () => {
  it('returns existing completion when PostgREST ignoreDuplicates yields 0 rows on re-answer', async () => {
    const preserved = {
      lesson_id: 'level-1-foundations/hello-go',
      block_id: 'q1',
      completed_at: '2026-12-08T12:00:00.000Z',
    };
    const fakeSupabase = {
      from: () => ({
        upsert: () => ({
          select: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        }),
        select: () => ({
          eq: () => ({
            eq: () => ({
              eq: () => ({
                single: async () => ({ data: preserved, error: null }),
              }),
            }),
          }),
        }),
      }),
    };

    const repo = new SupabaseProgressRepository(fakeSupabase as never);
    const rec = await repo.recordBlock('00000000-0000-0000-0000-000000000001', preserved.lesson_id, preserved.block_id);
    expect(rec).toEqual({
      lessonId: preserved.lesson_id,
      blockId: preserved.block_id,
      completedAt: preserved.completed_at,
    });
  });
});
