#!/usr/bin/env tsx
/** `npm run validate`: validate levels/lessons with the domain validator. */
import { load } from 'js-yaml';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { validateCurriculum } from '../src/domain/validator.js';
import { listExerciseIds } from '../src/adapters/exerciseLoader.js';

const root = process.cwd();
const levels = load(readFileSync(join(root, 'src/content/levels.yaml'), 'utf8'));

const lessonFiles: unknown[] = [];
const lessonsRoot = join(root, 'src/content/lessons');
const { readdirSync } = await import('node:fs');
for (const levelDir of readdirSync(lessonsRoot, { withFileTypes: true })) {
  if (!levelDir.isDirectory()) continue;
  for (const file of readdirSync(join(lessonsRoot, levelDir.name))) {
    if (file.endsWith('.yaml')) {
      lessonFiles.push(load(readFileSync(join(lessonsRoot, levelDir.name, file), 'utf8')));
    }
  }
}

const exerciseIds = new Set(listExerciseIds(join(root, 'exercises')));
const errors = validateCurriculum(levels, lessonFiles, { exerciseIds });
if (existsSync(join(root, 'exercises')) && exerciseIds.size === 0) {
  errors.push('No exercises found under exercises/.');
}
if (errors.length > 0) {
  console.error(`Content validation failed with ${errors.length} error(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`Content OK: ${lessonFiles.length} lessons, ${exerciseIds.size} exercises.`);
