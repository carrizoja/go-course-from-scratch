import type { CourseMap } from './curriculum.js';
import { exerciseLessonIndex } from './curriculum.js';
import { completionKeySet, deriveCourse, deriveLesson, type DerivedCourse } from './progress.js';

export interface CompletionFact {
  lessonId: string;
  blockId: string;
  completedAt: string; // ISO timestamp
}

export interface AttemptFact {
  exerciseId: string;
  passed: boolean;
  createdAt: string; // ISO timestamp
}

export interface ReportFacts {
  completions: CompletionFact[];
  attempts: AttemptFact[];
}

export interface Streaks {
  current: number;
  longest: number;
}

export interface HeatmapDay {
  date: string; // YYYY-MM-DD in learner tz
  count: number;
}

export interface WeakTopic {
  topic: string;
  passRate: number; // 0..1
  attemptedExercises: number;
  lessonId: string;
}

export interface DashboardReport {
  course: DerivedCourse;
  continueLessonId: string | null;
  firstTryPassRate: number | null; // 0..1, null when no attempts
  attemptedExercises: number;
  weakestTopics: WeakTopic[];
  streaks: Streaks;
  heatmap: HeatmapDay[];
  weeklySummary: { weekStart: string; count: number }[];
}

export function localDateKey(iso: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(iso));
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
}

function todayKey(timeZone: string, now: Date): string {
  return localDateKey(now.toISOString(), timeZone);
}

function addDaysKey(key: string, delta: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + delta));
  const iso = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}-${iso(date.getUTCMonth() + 1)}-${iso(date.getUTCDate())}`;
}

function diffDays(a: string, b: string): number {
  const parse = (k: string) => {
    const [y, m, d] = k.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((parse(b) - parse(a)) / 86_400_000);
}

export function computeStreaks(activityIso: string[], timeZone: string, now: Date): Streaks {
  const days = new Set(activityIso.map((iso) => localDateKey(iso, timeZone)));
  if (days.size === 0) return { current: 0, longest: 0 };

  const sorted = [...days].sort();
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (diffDays(sorted[i - 1], sorted[i]) === 1) {
      run += 1;
      longest = Math.max(longest, run);
    } else {
      run = 1;
    }
  }

  const today = todayKey(timeZone, now);
  const yesterday = addDaysKey(today, -1);
  let cursor: string | null = null;
  if (days.has(today)) cursor = today;
  else if (days.has(yesterday)) cursor = yesterday;
  let current = 0;
  while (cursor && days.has(cursor)) {
    current += 1;
    cursor = addDaysKey(cursor, -1);
  }
  return { current, longest };
}

export function buildHeatmap(
  activityIso: string[],
  timeZone: string,
  now: Date,
  weeks = 26,
): HeatmapDay[] {
  const counts = new Map<string, number>();
  for (const iso of activityIso) {
    const k = localDateKey(iso, timeZone);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const today = todayKey(timeZone, now);
  const totalDays = weeks * 7;
  const days: HeatmapDay[] = [];
  for (let i = totalDays - 1; i >= 0; i--) {
    const date = addDaysKey(today, -i);
    days.push({ date, count: counts.get(date) ?? 0 });
  }
  return days;
}

export function weeklySummary(heatmap: HeatmapDay[]): { weekStart: string; count: number }[] {
  const weeks: { weekStart: string; count: number }[] = [];
  for (let i = 0; i < heatmap.length; i += 7) {
    const slice = heatmap.slice(i, i + 7);
    weeks.push({ weekStart: slice[0].date, count: slice.reduce((n, d) => n + d.count, 0) });
  }
  return weeks;
}

/** First attempt (chronologically) per exercise. */
export function firstAttempts(attempts: AttemptFact[]): Map<string, AttemptFact> {
  const sorted = [...attempts].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const out = new Map<string, AttemptFact>();
  for (const a of sorted) if (!out.has(a.exerciseId)) out.set(a.exerciseId, a);
  return out;
}

export function firstTryPassRate(attempts: AttemptFact[]): number | null {
  const firsts = firstAttempts(attempts);
  if (firsts.size === 0) return null;
  const passed = [...firsts.values()].filter((a) => a.passed).length;
  return passed / firsts.size;
}

export function weakestTopics(
  facts: ReportFacts,
  map: CourseMap,
  minExercises = 3,
  limit = 3,
): WeakTopic[] {
  const firsts = firstAttempts(facts.attempts);
  const byExercise = exerciseLessonIndex(map);
  const perTopic = new Map<string, { attempted: Set<string>; passedFirst: number; lessonIds: string[] }>();

  for (const [exerciseId, attempt] of firsts) {
    const lesson = byExercise.get(exerciseId);
    if (!lesson) continue;
    for (const topic of lesson.topics) {
      const entry = perTopic.get(topic) ?? { attempted: new Set<string>(), passedFirst: 0, lessonIds: [] };
      entry.attempted.add(exerciseId);
      if (attempt.passed) entry.passedFirst += 1;
      if (!entry.lessonIds.includes(lesson.id)) entry.lessonIds.push(lesson.id);
      perTopic.set(topic, entry);
    }
  }

  const topics: WeakTopic[] = [];
  for (const [topic, entry] of perTopic) {
    if (entry.attempted.size < minExercises) continue;
    topics.push({
      topic,
      passRate: entry.passedFirst / entry.attempted.size,
      attemptedExercises: entry.attempted.size,
      lessonId: entry.lessonIds[0],
    });
  }
  topics.sort((a, b) => a.passRate - b.passRate || a.topic.localeCompare(b.topic));
  return topics.slice(0, limit);
}

export function continueLessonId(facts: ReportFacts, map: CourseMap): string | null {
  const completedIds = completionKeySet(facts.completions);
  const byExercise = exerciseLessonIndex(map);

  interface Event { lessonId: string; at: string }
  const events: Event[] = [];
  for (const c of facts.completions) events.push({ lessonId: c.lessonId, at: c.completedAt });
  for (const a of facts.attempts) {
    const lesson = byExercise.get(a.exerciseId);
    if (lesson) events.push({ lessonId: lesson.id, at: a.createdAt });
  }
  events.sort((x, y) => y.at.localeCompare(x.at));

  for (const ev of events) {
    const lesson = map.orderedLessons.find((l) => l.id === ev.lessonId);
    if (!lesson) continue;
    const derived = deriveLesson(lesson, completedIds);
    if (derived.status === 'in-progress') return lesson.id;
  }
  for (const lesson of map.orderedLessons) {
    if (deriveLesson(lesson, completedIds).status !== 'completed') return lesson.id;
  }
  return null;
}

export function buildReport(
  facts: ReportFacts,
  map: CourseMap,
  opts: { timeZone?: string; now?: Date } = {},
): DashboardReport {
  const timeZone = opts.timeZone ?? 'UTC';
  const now = opts.now ?? new Date();
  const completedIds = completionKeySet(facts.completions);
  const activity = [
    ...facts.completions.map((c) => c.completedAt),
    ...facts.attempts.map((a) => a.createdAt),
  ];
  const heatmap = buildHeatmap(activity, timeZone, now);
  const firsts = firstAttempts(facts.attempts);
  return {
    course: deriveCourse(map, completedIds),
    continueLessonId: continueLessonId(facts, map),
    firstTryPassRate: firstTryPassRate(facts.attempts),
    attemptedExercises: firsts.size,
    weakestTopics: weakestTopics(facts, map),
    streaks: computeStreaks(activity, timeZone, now),
    heatmap,
    weeklySummary: weeklySummary(heatmap),
  };
}
