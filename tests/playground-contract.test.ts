import { describe, expect, it } from 'vitest';
import { PlaygroundCodeRunner } from '../src/adapters/playground.js';
import { buildCheckTxtar, gradeTestOutput } from '../src/domain/grading.js';

/**
 * Live contract test against https://go.dev/_/compile (task 5.2).
 * Set PLAYGROUND_CONTRACT=0 to skip in offline environments.
 */
const describeLive = process.env.PLAYGROUND_CONTRACT === '0' ? describe.skip : describe;

describeLive('Go Playground contract (live)', () => {
  it('runs a hello program', async () => {
    const runner = new PlaygroundCodeRunner();
    const res = await runner.compile('package main\nimport "fmt"\nfunc main() { fmt.Println("hello, gopher") }\n');
    expect(res.errors).toBe('');
    expect(res.output).toContain('hello, gopher');
  }, 30_000);

  it('runs hidden-test-first txtar and parses per-test results', async () => {
    const runner = new PlaygroundCodeRunner();
    const hidden = 'package main\nimport "testing"\nfunc TestAdd(t *testing.T) { if Add(2,3) != 5 { t.Errorf("want 5") } }\n';
    const learner = 'package main\nfunc Add(a, b int) int { return a + b }\n';
    const res = await runner.compile(buildCheckTxtar(hidden, learner));
    expect(res.errors).toBe('');
    const grade = gradeTestOutput(res.output);
    expect(grade.passed).toBe(true);
    expect(grade.tests[0].name).toBe('TestAdd');
  }, 30_000);
});
