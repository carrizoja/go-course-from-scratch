import { describe, expect, it } from 'vitest';
import { validateCurriculum } from '../src/domain/validator.js';

const levels = [
  { id: 'level-1-foundations', title: 'Foundations', description: 'd' },
  { id: 'bonus-distributed-go', title: 'Distributed Go', description: 'd', optional: true },
];

function lesson(overrides: Record<string, unknown> = {}) {
  return {
    id: 'level-1-foundations/l1',
    title: 'L1',
    description: 'd',
    order: 1,
    topics: ['foundations'],
    blocks: [
      { id: 't1', type: 'text', body: 'hello' },
      { id: 'q1', type: 'mcq', prompt: 'p?', options: ['a', 'b'], correctIndex: 0, explanation: 'e' },
      { id: 'x1', type: 'exercise', exerciseId: 'ex-1', title: 'Do it', instructions: 'do' },
    ],
    ...overrides,
  };
}

const opts = { exerciseIds: new Set(['ex-1']) };

describe('content validator', () => {
  it('passes a well-formed curriculum', () => {
    expect(validateCurriculum(levels, [lesson()], opts)).toEqual([]);
  });

  it('reports duplicate lesson id', () => {
    const errs = validateCurriculum(levels, [lesson(), lesson()], opts);
    expect(errs.some((e) => e.includes('Duplicate lesson id') && e.includes('level-1-foundations/l1'))).toBe(true);
  });

  it('reports a lesson without topic tags', () => {
    const errs = validateCurriculum(levels, [lesson({ topics: [] })], opts);
    expect(errs.length).toBeGreaterThan(0);
    expect(errs.join(' ')).toContain('level-1-foundations/l1');
  });

  it('reports duplicate block id with lesson and block identifiers', () => {
    const errs = validateCurriculum(
      levels,
      [lesson({ blocks: [...lesson().blocks, { id: 't1', type: 'text', body: 'again' }] })],
      opts,
    );
    expect(errs.some((e) => e.includes('Duplicate block id "t1"') && e.includes('level-1-foundations/l1'))).toBe(true);
  });

  it('reports an unsupported block type with lesson id and position', () => {
    const bad = lesson();
    (bad.blocks as unknown[]).push({ id: 'v1', type: 'video', src: 'x' });
    const errs = validateCurriculum(levels, [bad], opts);
    expect(errs.some((e) => e.includes('level-1-foundations/l1') && /unsupported type/.test(e))).toBe(true);
  });

  it('reports an MCQ without a single correct option', () => {
    const errs = validateCurriculum(
      levels,
      [lesson({ blocks: [
        { id: 't1', type: 'text', body: 'x' },
        { id: 'q1', type: 'mcq', prompt: 'p', options: ['a', 'b'], correctIndex: 5, explanation: 'e' },
        { id: 'x1', type: 'exercise', exerciseId: 'ex-1', title: 't', instructions: 'i' },
      ] })],
      opts,
    );
    expect(errs.some((e) => e.includes('exactly one correct option'))).toBe(true);
  });

  it('reports a blank without accepted answers', () => {
    const errs = validateCurriculum(
      levels,
      [lesson({ blocks: [
        { id: 't1', type: 'text', body: 'x' },
        { id: 'q1', type: 'blank', prompt: 'fill ___', blanks: [[]], explanation: 'e' },
        { id: 'x1', type: 'exercise', exerciseId: 'ex-1', title: 't', instructions: 'i' },
      ] })],
      opts,
    );
    expect(errs.length).toBeGreaterThan(0);
  });

  it('reports an incomplete lesson (no exercise block)', () => {
    const errs = validateCurriculum(
      levels,
      [lesson({ blocks: [
        { id: 't1', type: 'text', body: 'x' },
        { id: 'q1', type: 'mcq', prompt: 'p', options: ['a', 'b'], correctIndex: 0, explanation: 'e' },
      ] })],
      opts,
    );
    expect(errs.some((e) => e.includes('incomplete') && e.includes('level-1-foundations/l1'))).toBe(true);
  });

  it('reports an unknown exercise reference', () => {
    const errs = validateCurriculum(
      levels,
      [lesson({ blocks: [
        { id: 't1', type: 'text', body: 'x' },
        { id: 'q1', type: 'mcq', prompt: 'p', options: ['a', 'b'], correctIndex: 0, explanation: 'e' },
        { id: 'x1', type: 'exercise', exerciseId: 'nope', title: 't', instructions: 'i' },
      ] })],
      opts,
    );
    expect(errs.some((e) => e.includes('unknown exercise "nope"'))).toBe(true);
  });

  it('requires the bonus level to be the optional one', () => {
    const errs = validateCurriculum(
      [
        { id: 'level-1-foundations', title: 'F', description: 'd', optional: true },
        { id: 'bonus-distributed-go', title: 'B', description: 'd', optional: true },
      ],
      [lesson()],
      opts,
    );
    expect(errs.some((e) => e.includes('level-1-foundations') && e.includes('optional'))).toBe(true);
  });
});
