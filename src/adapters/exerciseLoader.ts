/**
 * SERVER-ONLY exercise loader. Reads exercises/<id>/ from disk.
 * Never import this from a client component: it exposes hidden tests and
 * reference solutions, which must stay on the server (design D3/D6).
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'js-yaml';
import { exerciseMetaSchema, type ExerciseMeta } from '../domain/schemas.js';

export interface LoadedExercise {
  meta: ExerciseMeta;
  starterCode: string;
  runCode?: string;
  solutionCode?: string;
  hiddenTestCode?: string;
  expectedOutput?: string;
}

const ID_RE = /^[a-z0-9][a-z0-9-]*$/;

export function exercisesDir(): string {
  return join(process.cwd(), 'exercises');
}

export function listExerciseIds(dir: string = exercisesDir()): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

function readIf(dir: string, name: string): string | undefined {
  const p = join(dir, name);
  return existsSync(p) ? readFileSync(p, 'utf8') : undefined;
}

export function loadExercise(id: string, dir: string = exercisesDir()): LoadedExercise {
  if (!ID_RE.test(id)) throw new Error(`Invalid exercise id "${id}".`);
  const exerciseDir = join(dir, id);
  const rawMeta = load(readFileSync(join(exerciseDir, 'exercise.yaml'), 'utf8'));
  const meta = exerciseMetaSchema.parse(rawMeta);
  if (meta.id !== id) {
    throw new Error(`Exercise "${id}" declares mismatched id "${meta.id}" in exercise.yaml.`);
  }
  const starterCode = readFileSync(join(exerciseDir, 'starter.go'), 'utf8');
  return {
    meta,
    starterCode,
    runCode: readIf(exerciseDir, 'run.go'),
    solutionCode: readIf(exerciseDir, 'solution.go'),
    hiddenTestCode: readIf(exerciseDir, 'hidden_test.go'),
    expectedOutput: readIf(exerciseDir, 'expected_output.txt'),
  };
}
