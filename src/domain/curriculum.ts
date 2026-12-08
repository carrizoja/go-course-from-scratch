import { gradableBlocks, type Lesson, type Level } from './schemas.js';

export interface CourseMap {
  levels: Level[];
  lessonsByLevel: Map<string, Lesson[]>;
  orderedLessons: Lesson[];
}

export function buildCourseMap(levels: Level[], lessons: Lesson[]): CourseMap {
  const lessonsByLevel = new Map<string, Lesson[]>();
  for (const level of levels) lessonsByLevel.set(level.id, []);
  for (const lesson of lessons) {
    const levelId = lesson.id.split('/')[0];
    const arr = lessonsByLevel.get(levelId);
    if (arr) arr.push(lesson);
  }
  for (const arr of lessonsByLevel.values()) arr.sort((a, b) => a.order - b.order);
  const orderedLessons = levels.flatMap((l) => lessonsByLevel.get(l.id) ?? []);
  return { levels, lessonsByLevel, orderedLessons };
}

export function lessonById(map: CourseMap, id: string): Lesson | undefined {
  return map.orderedLessons.find((l) => l.id === id);
}

export function neighbors(map: CourseMap, lessonId: string): { prev?: Lesson; next?: Lesson } {
  const idx = map.orderedLessons.findIndex((l) => l.id === lessonId);
  if (idx === -1) return {};
  return {
    prev: idx > 0 ? map.orderedLessons[idx - 1] : undefined,
    next: idx < map.orderedLessons.length - 1 ? map.orderedLessons[idx + 1] : undefined,
  };
}

export function exerciseLessonIndex(map: CourseMap): Map<string, Lesson> {
  const out = new Map<string, Lesson>();
  for (const lesson of map.orderedLessons) {
    for (const block of lesson.blocks) {
      if (block.type === 'exercise') out.set(block.exerciseId, lesson);
    }
  }
  return out;
}

export function gradableCount(lessons: Lesson[]): number {
  return lessons.reduce((n, l) => n + gradableBlocks(l).length, 0);
}
