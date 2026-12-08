import type { APIRoute } from 'astro';
import { createHash } from 'node:crypto';
import { getCourseMap } from '../../adapters/curriculumLoader.js';
import { exerciseLessonIndex } from '../../domain/curriculum.js';
import { loadExercise } from '../../adapters/exerciseLoader.js';
import { PlaygroundCodeRunner } from '../../adapters/playground.js';
import {
  buildCheckTxtar,
  buildOutputTxtar,
  buildRunTxtar,
  gradeOutput,
  gradeTestOutput,
  hasMain,
} from '../../domain/grading.js';
import { PlaygroundUnavailableError } from '../../ports/index.js';
import { getRepository, json, requireUser, unauthorized, MAX_CODE_BYTES } from '../../lib/server.js';

export const UNAVAILABLE_MESSAGE =
  'The Go Playground is unavailable right now. Your code is safe; try again in a moment.';

interface RunRequest {
  exerciseId?: unknown;
  lessonId?: unknown;
  blockId?: unknown;
  mode?: unknown;
  code?: unknown;
}

// Indirection so tests can stub the runner without network access.
export const runDeps: { createRunner: () => PlaygroundCodeRunner } = {
  createRunner: () => new PlaygroundCodeRunner(),
};

export const POST: APIRoute = async (context) => {
  const user = requireUser(context);
  if (!user) return unauthorized();

  let body: RunRequest;
  try {
    body = (await context.request.json()) as RunRequest;
  } catch {
    return json({ error: 'invalid JSON body' }, 400);
  }
  const exerciseId = typeof body.exerciseId === 'string' ? body.exerciseId : '';
  const mode = body.mode === 'check' ? 'check' : body.mode === 'run' ? 'run' : null;
  const code = typeof body.code === 'string' ? body.code : null;
  if (!exerciseId || !mode || code === null) {
    return json({ error: 'exerciseId, mode (run|check) and code are required' }, 400);
  }
  // 64 KB limit checked before any database call (design D5).
  if (new TextEncoder().encode(code).byteLength > MAX_CODE_BYTES) {
    return json({ error: 'too_large', message: 'Code is too large to run (limit 64 KB).' }, 413);
  }

  let exercise;
  try {
    exercise = loadExercise(exerciseId); // server-only: hidden material never leaves the server
  } catch {
    return json({ error: 'unknown_exercise' }, 404);
  }

  const repo = getRepository(context);
  const allowed = await repo.consumeRunQuota(user.id);
  if (!allowed) {
    return json(
      { error: 'rate_limited', message: "You're running code too fast. Try again in a few seconds." },
      429,
    );
  }

  const map = getCourseMap();
  const lesson = exerciseLessonIndex(map).get(exerciseId);
  const blockId =
    typeof body.blockId === 'string'
      ? body.blockId
      : lesson?.blocks.find((b) => b.type === 'exercise' && b.exerciseId === exerciseId)?.id ?? '';
  const lessonId = typeof body.lessonId === 'string' ? body.lessonId : (lesson?.id ?? '');
  const codeHash = createHash('sha256').update(code).digest('hex');

  const recordAttempt = async (passed: boolean) => {
    if (mode === 'check' && lessonId && blockId) {
      await repo.recordAttempt(user.id, exerciseId, passed, codeHash, lessonId, blockId);
    }
  };

  const runner = runDeps.createRunner();

  try {
    if (exercise.meta.mode === 'tests') {
      if (mode === 'check') {
        if (hasMain(code)) {
          await recordAttempt(false);
          return json({
            ok: false,
            message: 'Remove func main(): this exercise is graded with tests.',
            tests: [],
            passed: false,
          });
        }
        const hidden = exercise.hiddenTestCode ?? '';
        const res = await runner.compile(buildCheckTxtar(hidden, code));
        if (res.errors) {
          await recordAttempt(false);
          return json({ ok: false, errors: res.errors, vetErrors: res.vetErrors, tests: [], passed: false });
        }
        const grade = gradeTestOutput(res.output);
        const passed = grade.passed && !res.vetErrors;
        await recordAttempt(passed);
        return json({
          ok: passed,
          output: '',
          vetErrors: res.vetErrors,
          tests: grade.tests,
          passed,
        });
      }
      // Run in tests mode: learner code + public demo main.
      const res = await runner.compile(buildRunTxtar(code, exercise.runCode));
      return json({ ok: !res.errors, output: res.output, errors: res.errors, vetErrors: res.vetErrors });
    }

    // output mode
    const res = await runner.compile(buildOutputTxtar(code));
    if (res.errors) {
      if (mode === 'check') await recordAttempt(false);
      return json({ ok: false, errors: res.errors, vetErrors: res.vetErrors, tests: [], passed: false });
    }
    if (mode === 'run') {
      return json({ ok: true, output: res.output, errors: '', vetErrors: res.vetErrors });
    }
    const grade = gradeOutput(res.output, exercise.expectedOutput ?? '');
    const passed = grade.passed && !res.vetErrors;
    await recordAttempt(passed);
    return json({ ok: passed, output: res.output, vetErrors: res.vetErrors, tests: grade.tests, passed });
  } catch (err) {
    if (err instanceof PlaygroundUnavailableError) {
      // No attempt recorded when the Playground is unavailable (code-runner spec).
      return json({ error: 'unavailable', unavailable: true, message: UNAVAILABLE_MESSAGE }, 502);
    }
    throw err;
  }
};
