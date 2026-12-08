import { describe, expect, it } from 'vitest';
import {
  buildCheckTxtar,
  buildRunTxtar,
  gradeOutput,
  gradeTestOutput,
  hasMain,
  outputsMatch,
  parseTestOutput,
} from '../src/domain/grading.js';

// Fixtures shaped exactly like real Playground responses (recorded 2026-12-08).
const PASS_OUTPUT = `=== RUN   TestAdd
--- PASS: TestAdd (0.00s)
=== RUN   TestAddZero
--- PASS: TestAddZero (0.00s)
PASS
`;
const FAIL_OUTPUT = `=== RUN   TestAdd
    prog_test.go:3: want 5 got -1
--- FAIL: TestAdd (0.00s)
=== RUN   TestAddZero
--- PASS: TestAddZero (0.00s)
FAIL
`;

describe('txtar builder', () => {
  it('puts hidden tests first, then learner.go', () => {
    const txtar = buildCheckTxtar('package main\n// hidden\n', 'package main\nfunc Add() {}\n');
    expect(txtar.indexOf('// hidden')).toBeLessThan(txtar.indexOf('learner.go'));
    expect(txtar).toContain('-- prog.go --');
    expect(txtar).toContain('-- learner.go --');
  });

  it('run txtar puts learner code first and run.go second', () => {
    const txtar = buildRunTxtar('func Add() int { return 1 }\n', 'func main() {}\n');
    expect(txtar.indexOf('func Add')).toBeLessThan(txtar.indexOf('func main'));
    expect(txtar).toContain('-- run.go --');
  });
});

describe('go test output parser', () => {
  it('parses passing tests', () => {
    const results = parseTestOutput(PASS_OUTPUT);
    expect(results).toEqual([
      { name: 'TestAdd', passed: true, message: '' },
      { name: 'TestAddZero', passed: true, message: '' },
    ]);
    expect(gradeTestOutput(PASS_OUTPUT).passed).toBe(true);
  });

  it('parses failures with cleaned messages', () => {
    const results = parseTestOutput(FAIL_OUTPUT);
    expect(results[0]).toEqual({ name: 'TestAdd', passed: false, message: 'want 5 got -1' });
    expect(results[1].passed).toBe(true);
    expect(gradeTestOutput(FAIL_OUTPUT).passed).toBe(false);
  });
});

describe('output comparison', () => {
  it('ignores trailing whitespace and trailing blank lines', () => {
    expect(outputsMatch('hello  \nworld\t\n\n', 'hello\nworld')).toBe(true);
    expect(outputsMatch('hello\nworld', 'hello')).toBe(false);
  });

  it('gradeOutput reports a single Output test', () => {
    const g = gradeOutput('hello, gopher\n', 'hello, gopher\n');
    expect(g).toEqual({ tests: [{ name: 'Output', passed: true, message: '' }], passed: true });
  });
});

describe('hasMain', () => {
  it('detects func main declarations only', () => {
    expect(hasMain('package main\nfunc main() {}')).toBe(true);
    expect(hasMain('package main\nfunc Add(a, b int) int { return a + b }')).toBe(false);
    expect(hasMain('// func main() {}\npackage main')).toBe(false);
  });
});
