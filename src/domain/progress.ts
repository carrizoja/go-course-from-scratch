import { gradableBlocks, type Lesson, type Level } from './schemas.js';
import type { CourseMap } from './curriculum.js';

export type LessonStatus = 'not-started' | 'in-progress' | 'completed';

export interface DerivedLesson {
  lesson: Lesson;
  completed: number;
  total: number;
  percent: number;
  status: LessonStatus;
}

/** Block ids repeat across lessons (q1, x1, ...), so completion keys are lesson-scoped. */
export const blockKey = (lessonId: string, blockId: string): string => `${lessonId}/${blockId}`;

export function completionKeySet(
  completions: Iterable<{ lessonId: string; blockId: string }>,
): Set<string> {
  return new Set([...completions].map((c) => blockKey(c.lessonId, c.blockId)));
}

export function deriveLesson(lesson: Lesson, completedKeys: ReadonlySet<string>): DerivedLesson {
  const gradable = gradableBlocks(lesson);
  const total = gradable.length;
  const completed = gradable.filter((b) => completedKeys.has(blockKey(lesson.id, b.id))).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  const status: LessonStatus =
    total > 0 && completed === total ? 'completed' : completed > 0 ? 'in-progress' : 'not-started';
  return { lesson, completed, total, percent, status };
}

export interface DerivedLevel {
  level: Level;
  lessons: DerivedLesson[];
  completed: number;
  total: number;
  percent: number;
  completedLessons: number;
}

export function deriveLevel(level: Level, lessons: Lesson[], completedKeys: ReadonlySet<string>): DerivedLevel {
  const derived = lessons.map((l) => deriveLesson(l, completedKeys));
  const total = derived.reduce((n, d) => n + d.total, 0);
  const completed = derived.reduce((n, d) => n + d.completed, 0);
  return {
    level,
    lessons: derived,
    completed,
    total,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
    completedLessons: derived.filter((d) => d.status === 'completed').length,
  };
}

export interface DerivedCourse {
  levels: DerivedLevel[];
  /** Completion over non-optional levels only (bonus excluded). */
  completed: number;
  total: number;
  percent: number;
}

export function deriveCourse(map: CourseMap, completedKeys: ReadonlySet<string>): DerivedCourse {
  const levels = map.levels.map((level) =>
    deriveLevel(level, map.lessonsByLevel.get(level.id) ?? [], completedKeys),
  );
  const counted = levels.filter((l) => !l.level.optional);
  const completed = counted.reduce((n, l) => n + l.completed, 0);
  const total = counted.reduce((n, l) => n + l.total, 0);
  return { levels, completed, total, percent: total === 0 ? 0 : Math.round((completed / total) * 100) };
}
