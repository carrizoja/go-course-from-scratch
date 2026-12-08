/**
 * Pure grading helpers for the Go Playground (design D4).
 * Fixture strings below are shaped exactly like real Playground responses
 * recorded on 2026-12-08 (see tests/grading.test.ts).
 */

export interface TestResult {
  name: string;
  passed: boolean;
  message: string;
}

const TXTAR_SEP = (name: string) => `-- ${name} --`;

/** Check (tests mode): hidden tests FIRST as prog.go, then learner.go. */
export function buildCheckTxtar(hiddenTestCode: string, learnerCode: string): string {
  return `${TXTAR_SEP('prog.go')}\n${ensureNewline(hiddenTestCode)}${TXTAR_SEP('learner.go')}\n${ensureNewline(learnerCode)}`;
}

/** Run (tests mode): learner code plus the public demo run.go with main(). */
export function buildRunTxtar(learnerCode: string, runCode?: string): string {
  if (!runCode) return ensureNewline(learnerCode);
  return `${TXTAR_SEP('prog.go')}\n${ensureNewline(learnerCode)}${TXTAR_SEP('run.go')}\n${ensureNewline(runCode)}`;
}

/** Output mode: the learner program on its own. */
export function buildOutputTxtar(learnerCode: string): string {
  return ensureNewline(learnerCode);
}

function ensureNewline(code: string): string {
  return code.endsWith('\n') ? code : `${code}\n`;
}

export function hasMain(code: string): boolean {
  return /^\s*func\s+main\s*\(/m.test(code);
}

/**
 * Parse `go test -v` stdout into per-test results.
 * Lines look like:
 *   === RUN   TestAdd
 *       prog_test.go:3: want 5 got -1
 *   --- FAIL: TestAdd (0.00s)
 */
export function parseTestOutput(output: string): TestResult[] {
  const results: TestResult[] = [];
  const messages = new Map<string, string[]>();
  let currentRun: string | null = null;

  for (const rawLine of output.split('\n')) {
    const runMatch = rawLine.match(/^=== RUN\s+(\S+)/);
    if (runMatch) {
      currentRun = runMatch[1];
      if (!messages.has(currentRun)) messages.set(currentRun, []);
      continue;
    }
    const resultMatch = rawLine.match(/^---\s+(PASS|FAIL):\s+(\S+)\s+\((?:[^)]*)\)/);
    if (resultMatch) {
      const [, verdict, name] = resultMatch;
      const msgs = messages.get(name) ?? [];
      results.push({
        name,
        passed: verdict === 'PASS',
        message: msgs.join('\n').trim(),
      });
      currentRun = null;
      continue;
    }
    if (currentRun && rawLine.trim().length > 0 && !/^(PASS|FAIL|ok\s)/.test(rawLine)) {
      messages.get(currentRun)?.push(cleanMessage(rawLine));
    }
  }
  return results;
}

function cleanMessage(line: string): string {
  // Strip leading "file.go:N: " prefix from test failure messages.
  return line.trim().replace(/^\S+\.go:\d+:\s*/, '');
}

/** Output-mode comparison: trailing whitespace per line (and trailing blank lines) ignored. */
export function outputsMatch(actual: string, expected: string): boolean {
  return normalizeOutput(actual) === normalizeOutput(expected);
}

export function normalizeOutput(s: string): string {
  const lines = s.replace(/\r\n/g, '\n').split('\n').map((l) => l.replace(/[ \t]+$/, ''));
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}

export interface GradeOutcome {
  tests: TestResult[];
  passed: boolean;
}

/** Grade a Playground test-mode stdout payload. */
export function gradeTestOutput(output: string): GradeOutcome {
  const tests = parseTestOutput(output);
  return { tests, passed: tests.length > 0 && tests.every((t) => t.passed) };
}

/** Grade an output-mode run. */
export function gradeOutput(actualStdout: string, expectedOutput: string): GradeOutcome {
  const passed = outputsMatch(actualStdout, expectedOutput);
  return {
    tests: [
      {
        name: 'Output',
        passed,
        message: passed ? '' : `Expected:\n${normalizeOutput(expectedOutput)}\nGot:\n${normalizeOutput(actualStdout)}`,
      },
    ],
    passed,
  };
}
