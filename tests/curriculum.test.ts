import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadCourseMap } from '../src/adapters/curriculumLoader.js';
import { listExerciseIds } from '../src/adapters/exerciseLoader.js';
import { validateCurriculum } from '../src/domain/validator.js';
import { load } from 'js-yaml';
import { deriveCourse } from '../src/domain/progress.js';
import { completionKeySet } from '../src/domain/progress.js';

const map = loadCourseMap();

const titlesOf = (levelId: string) => (map.lessonsByLevel.get(levelId) ?? []).map((l) => l.title);

describe('real curriculum (course-content spec)', () => {
  it('levels are in order with the bonus last and optional', () => {
    expect(map.levels.map((l) => l.title)).toEqual([
      'Foundations',
      'Types and Errors',
      'Interfaces and Testing',
      'Concurrency',
      'Web and Data',
      'Production Go',
      'Distributed Go',
    ]);
    expect(map.levels.at(-1)?.optional).toBe(true);
  });

  it('Level 1 lessons are the six required titles in order', () => {
    expect(titlesOf('level-1-foundations')).toEqual([
      'Hello Go and the toolchain',
      'Variables, constants and basic types',
      'Control flow',
      'Functions and multiple return values',
      'Arrays, slices and maps',
      'Strings, bytes and runes',
    ]);
  });

  it('Level 2 lessons are the five required titles in order', () => {
    expect(titlesOf('level-2-types-and-errors')).toEqual([
      'Structs and methods',
      'Pointers',
      'Errors as values',
      'defer, panic and recover',
      'Packages and modules',
    ]);
  });

  it('Level 3 lessons are the five required titles in order', () => {
    expect(titlesOf('level-3-interfaces-and-testing')).toEqual([
      'Interfaces',
      'Embedding and composition',
      'io.Reader and io.Writer',
      'Generics',
      'Table-driven tests',
    ]);
  });

  it('Level 4 lessons are the six required titles in order', () => {
    expect(titlesOf('level-4-concurrency')).toEqual([
      'Goroutines',
      'Channels',
      'select and timeouts',
      'context',
      'sync primitives and errgroup',
      'Concurrency patterns',
    ]);
  });

  it('Level 5 lessons are the six required titles in order', () => {
    expect(titlesOf('level-5-web-and-data')).toEqual([
      'HTTP servers and routing',
      'JSON encoding and decoding',
      'HTTP clients and middleware',
      'Testing HTTP handlers',
      'database/sql and SQL',
      'Configuration and structured logging',
    ]);
  });

  it('Level 6 lessons are the six required titles in order', () => {
    expect(titlesOf('level-6-production-go')).toEqual([
      'Project layout and architecture',
      'Graceful shutdown',
      'Docker and multi-stage builds',
      'CI with GitHub Actions and linting',
      'Observability with metrics and traces',
      'Profiling and benchmarks',
    ]);
  });

  it('slices lesson includes a slice-header diagram', () => {
    const lesson = map.orderedLessons.find((l) => l.id === 'level-1-foundations/arrays-slices-and-maps');
    const diagram = lesson?.blocks.find((b) => b.type === 'diagram');
    expect(diagram).toBeTruthy();
    if (diagram?.type === 'diagram') {
      expect(diagram.alt.toLowerCase()).toContain('pointer');
      expect(diagram.alt.toLowerCase()).toContain('capacity');
    }
  });

  it('channels and patterns lessons include diagrams', () => {
    for (const id of ['level-4-concurrency/channels', 'level-4-concurrency/concurrency-patterns']) {
      const lesson = map.orderedLessons.find((l) => l.id === id);
      expect(lesson?.blocks.some((b) => b.type === 'diagram'), id).toBe(true);
    }
  });

  it('errors lesson exercise checks errors.Is wrapping', () => {
    const hidden = readFileSync(join(process.cwd(), 'exercises/ex-parse-positive/hidden_test.go'), 'utf8');
    expect(hidden).toContain('errors.Is');
    expect(hidden).toContain('ErrNotPositive');
  });

  it('the shipped curriculum passes the content validator', () => {
    const levels = load(readFileSync(join(process.cwd(), 'src/content/levels.yaml'), 'utf8'));
    const rawLessons = map.orderedLessons;
    const errors = validateCurriculum(levels, rawLessons, {
      exerciseIds: new Set(listExerciseIds()),
    });
    expect(errors).toEqual([]);
  });

  it('bonus level is excluded from overall completion (100% without it)', () => {
    const completions = map.orderedLessons
      .filter((l) => !l.id.startsWith('bonus-distributed-go'))
      .flatMap((l) =>
        l.blocks
          .filter((b) => b.type === 'mcq' || b.type === 'blank' || b.type === 'exercise')
          .map((b) => ({ lessonId: l.id, blockId: b.id })),
      );
    const course = deriveCourse(map, completionKeySet(completions));
    expect(course.percent).toBe(100);
  });
});
