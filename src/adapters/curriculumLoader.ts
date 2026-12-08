/**
 * Server/build-time curriculum loader: reads src/content YAML files.
 * Used by prerendered pages and the content validator script. Client
 * components receive plain props instead of importing this fs reader.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'js-yaml';
import { lessonSchema, levelSchema, type Lesson, type Level } from '../domain/schemas.js';
import { buildCourseMap, type CourseMap } from '../domain/curriculum.js';

export function contentDir(): string {
  return join(process.cwd(), 'src', 'content');
}

export function loadLevels(dir: string = contentDir()): Level[] {
  const raw = load(readFileSync(join(dir, 'levels.yaml'), 'utf8'));
  return levelSchema.array().parse(raw);
}

export function loadLessons(dir: string = contentDir()): Lesson[] {
  const lessonsRoot = join(dir, 'lessons');
  const lessons: Lesson[] = [];
  if (!existsSync(lessonsRoot)) return lessons;
  for (const levelDir of readdirSync(lessonsRoot, { withFileTypes: true })) {
    if (!levelDir.isDirectory()) continue;
    const levelPath = join(lessonsRoot, levelDir.name);
    for (const file of readdirSync(levelPath)) {
      if (!file.endsWith('.yaml') && !file.endsWith('.yml')) continue;
      const raw = load(readFileSync(join(levelPath, file), 'utf8'));
      lessons.push(lessonSchema.parse(raw));
    }
  }
  return lessons.sort((a, b) => a.id.localeCompare(b.id));
}

export function loadCourseMap(dir: string = contentDir()): CourseMap {
  return buildCourseMap(loadLevels(dir), loadLessons(dir));
}

let cached: CourseMap | null = null;
export function getCourseMap(): CourseMap {
  cached ??= loadCourseMap();
  return cached;
}
