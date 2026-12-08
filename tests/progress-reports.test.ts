import { describe, expect, it } from 'vitest';
import { buildCourseMap } from '../src/domain/curriculum.js';
import { deriveCourse, deriveLesson, deriveLevel } from '../src/domain/progress.js';
import {
  buildReport,
  computeStreaks,
  firstTryPassRate,
  localDateKey,
  weakestTopics,
} from '../src/domain/reports.js';
import { lessonSchema, type Lesson } from '../src/domain/schemas.js';

function makeLesson(id: string, order: number, topics: string[], gradable: number): Lesson {
  const blocks: Lesson['blocks'] = [{ id: 't', type: 'text', body: 'x' }];
  for (let i = 0; i < gradable; i++) {
    blocks.push({
      id: `q${i}`,
      type: 'mcq',
      prompt: 'p',
      options: ['a', 'b'],
      correctIndex: 0,
      explanation: 'e',
    });
  }
  return lessonSchema.parse({ id, title: id, description: 'd', order, topics, blocks });
}

const levels = [
  { id: 'l1', title: 'L1', description: 'd', optional: false },
  { id: 'l2', title: 'L2', description: 'd', optional: false },
  { id: 'bonus', title: 'Bonus', description: 'd', optional: true },
];
const lessons = [
  makeLesson('l1/a', 1, ['foundations'], 3),
  makeLesson('l1/b', 2, ['foundations'], 1),
  makeLesson('l2/c', 1, ['concurrency'], 2),
  makeLesson('bonus/d', 1, ['raft'], 1),
];
const map = buildCourseMap(levels, lessons);

describe('progress derivation', () => {
  it('reports a partially completed lesson at 67%', () => {
    const d = deriveLesson(lessons[0], new Set(['l1/a/q0', 'l1/a/q1']));
    expect(d.status).toBe('in-progress');
    expect(d.percent).toBe(67);
  });

  it('excludes text and diagram blocks from denominators', () => {
    const d = deriveLesson(lessons[0], new Set(['l1/a/q0', 'l1/a/q1', 'l1/a/q2']));
    expect(d.status).toBe('completed');
    expect(d.total).toBe(3);
  });

  it('reports a completed level', () => {
    const lv = deriveLevel(levels[1], [lessons[2]], new Set(['l2/c/q0', 'l2/c/q1']));
    expect(lv.percent).toBe(100);
    expect(lv.completedLessons).toBe(1);
  });

  it('excludes the bonus level from overall completion', () => {
    const done = new Set(['l1/a/q0', 'l1/a/q1', 'l1/a/q2', 'l1/b/q0', 'l2/c/q0', 'l2/c/q1']);
    const course = deriveCourse(map, done);
    expect(course.percent).toBe(100);
    expect(course.total).toBe(6); // 3+1+2, bonus excluded
  });
});

describe('streaks', () => {
  const now = new Date('2026-12-08T12:00:00Z');

  it('counts consecutive days ending today', () => {
    const s = computeStreaks(
      ['2026-12-08T01:00:00Z', '2026-12-07T01:00:00Z', '2026-12-06T01:00:00Z', '2026-12-01T01:00:00Z'],
      'UTC',
      now,
    );
    expect(s.current).toBe(3);
    expect(s.longest).toBe(3);
  });

  it('is 0 when last activity was three days ago, longest unchanged', () => {
    const s = computeStreaks(
      ['2026-12-05T01:00:00Z', '2026-12-04T01:00:00Z', '2026-11-20T01:00:00Z'],
      'UTC',
      now,
    );
    expect(s.current).toBe(0);
    expect(s.longest).toBe(2);
  });

  it('uses the learner time zone across UTC boundaries', () => {
    // 2026-12-08T02:00Z is still 2026-12-07 in New York.
    expect(localDateKey('2026-12-08T02:00:00Z', 'America/New_York')).toBe('2026-12-07');
    expect(localDateKey('2026-12-08T02:00:00Z', 'UTC')).toBe('2026-12-08');
    const s = computeStreaks(['2026-12-08T02:00:00Z'], 'America/New_York', new Date('2026-12-08T04:00:00Z'));
    // In NY "today" is 2026-12-07 for the 04:00Z instant? 04:00Z = 23:00 EST previous day -> today key 2026-12-07, active -> streak 1.
    expect(s.current).toBe(1);
  });
});

describe('first-try pass rate and weakest topics', () => {
  it('computes 70% for 7 of 10 first-try passes', () => {
    const attempts = [];
    for (let i = 0; i < 10; i++) {
      attempts.push({ exerciseId: `ex${i}`, passed: i < 7, createdAt: `2026-12-0${(i % 8) + 1}T00:00:00Z` });
    }
    expect(firstTryPassRate(attempts)).toBe(0.7);
    expect(firstTryPassRate([])).toBeNull();
  });

  it('only counts the first attempt per exercise', () => {
    const attempts = [
      { exerciseId: 'e1', passed: false, createdAt: '2026-12-01T00:00:00Z' },
      { exerciseId: 'e1', passed: true, createdAt: '2026-12-02T00:00:00Z' },
    ];
    expect(firstTryPassRate(attempts)).toBe(0);
  });

  it('lists weakest topics only with at least three exercises', () => {
    const facts = {
      completions: [],
      attempts: [
        { exerciseId: 'c1', passed: false, createdAt: '2026-12-01T00:00:00Z' },
        { exerciseId: 'c2', passed: false, createdAt: '2026-12-01T00:00:00Z' },
        { exerciseId: 'c3', passed: true, createdAt: '2026-12-01T00:00:00Z' },
      ],
    };
    // Map exercises c1..c3 to the concurrency lesson via custom curriculum:
    const l2c = lessonSchema.parse({
      id: 'l2/c', title: 'c', description: 'd', order: 1, topics: ['concurrency'],
      blocks: [
        { id: 'x1', type: 'exercise', exerciseId: 'c1', title: 't', instructions: 'i' },
        { id: 'x2', type: 'exercise', exerciseId: 'c2', title: 't', instructions: 'i' },
        { id: 'x3', type: 'exercise', exerciseId: 'c3', title: 't', instructions: 'i' },
      ],
    });
    const m2 = buildCourseMap([levels[1]], [l2c]);
    const weak = weakestTopics(facts, m2);
    expect(weak).toHaveLength(1);
    expect(weak[0].topic).toBe('concurrency');
    expect(weak[0].passRate).toBeCloseTo(1 / 3);
    expect(weak[0].lessonId).toBe('l2/c');
    // Fewer than three exercises -> not enough data.
    expect(weakestTopics({ completions: [], attempts: facts.attempts.slice(0, 2) }, m2)).toEqual([]);
  });
});

describe('dashboard report', () => {
  it('continues at the most recently active in-progress lesson', () => {
    const report = buildReport(
      {
        completions: [
          { lessonId: 'l1/a', blockId: 'q0', completedAt: '2026-12-01T00:00:00Z' },
          { lessonId: 'l2/c', blockId: 'q0', completedAt: '2026-12-07T00:00:00Z' },
        ],
        attempts: [],
      },
      map,
      { timeZone: 'UTC', now: new Date('2026-12-08T12:00:00Z') },
    );
    expect(report.continueLessonId).toBe('l2/c');
    expect(report.course.levels[0].percent).toBe(25); // 1 of 4 l1 blocks
    expect(report.heatmap).toHaveLength(182);
    expect(report.weeklySummary).toHaveLength(26);
    expect(report.weeklySummary.reduce((n, w) => n + w.count, 0)).toBe(2);
  });

  it('new learner: 0% everywhere, continue at first lesson', () => {
    const report = buildReport(
      { completions: [], attempts: [] },
      map,
      { timeZone: 'UTC', now: new Date('2026-12-08T12:00:00Z') },
    );
    expect(report.course.percent).toBe(0);
    expect(report.continueLessonId).toBe('l1/a');
    expect(report.firstTryPassRate).toBeNull();
    expect(report.streaks).toEqual({ current: 0, longest: 0 });
  });
});
