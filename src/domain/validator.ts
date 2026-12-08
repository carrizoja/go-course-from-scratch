import { lessonSchema, levelSchema, type Lesson } from './schemas.js';

/**
 * Content validator (course-content spec). Returns human-readable failure
 * messages; each message names the offending identifier so authors can find it.
 * Operates on already-parsed YAML values so it can run in Vitest, in
 * `npm run validate`, and against fixtures.
 */
export function validateCurriculum(
  rawLevels: unknown,
  rawLessons: unknown[],
  opts: { exerciseIds?: ReadonlySet<string> } = {},
): string[] {
  const errors: string[] = [];

  const levelsParsed = levelSchema.array().safeParse(rawLevels);
  if (!levelsParsed.success) {
    errors.push(`Invalid levels: ${levelsParsed.error.issues.map((i) => i.message).join('; ')}`);
    return errors;
  }
  const levels = levelsParsed.data;

  const seenLevelIds = new Set<string>();
  for (const level of levels) {
    if (seenLevelIds.has(level.id)) errors.push(`Duplicate level id "${level.id}".`);
    seenLevelIds.add(level.id);
  }
  const bonus = levels.filter((l) => l.optional);
  for (const b of bonus) {
    if (b.id !== 'bonus-distributed-go' && !b.id.startsWith('bonus')) {
      errors.push(`Optional level "${b.id}" must be the bonus level flagged optional.`);
    }
  }

  const lessons: Lesson[] = [];
  const seenLessonIds = new Set<string>();
  for (const raw of rawLessons) {
    const parsed = lessonSchema.safeParse(raw);
    if (!parsed.success) {
      const id = (raw as { id?: unknown })?.id;
      const where = typeof id === 'string' ? `lesson "${id}"` : 'a lesson';
      for (const issue of parsed.error.issues) {
        const path = issue.path.join('.');
        errors.push(
          issue.code === 'invalid_union_discriminator' || /expected one of|Invalid discriminator/.test(issue.message)
            ? `Lesson "${id ?? '(unknown)'}" has a block with an unsupported type at ${path} (${issue.message}).`
            : `Invalid ${where}${path ? ` at ${path}` : ''}: ${issue.message}`,
        );
      }
      continue;
    }
    lessons.push(parsed.data);
  }

  for (const lesson of lessons) {
    if (seenLessonIds.has(lesson.id)) {
      errors.push(`Duplicate lesson id "${lesson.id}".`);
    }
    seenLessonIds.add(lesson.id);

    if (!lesson.topics || lesson.topics.length === 0) {
      errors.push(`Lesson "${lesson.id}" must define at least one topic tag.`);
    }

    const seenBlocks = new Set<string>();
    lesson.blocks.forEach((block, idx) => {
      if (seenBlocks.has(block.id)) {
        errors.push(
          `Duplicate block id "${block.id}" in lesson "${lesson.id}" (block position ${idx + 1}).`,
        );
      }
      seenBlocks.add(block.id);

      if (block.type === 'mcq') {
        if (block.correctIndex < 0 || block.correctIndex >= block.options.length) {
          errors.push(
            `Multiple-choice block "${block.id}" in lesson "${lesson.id}" must have exactly one correct option.`,
          );
        }
        if (block.options.length < 2) {
          errors.push(`Multiple-choice block "${block.id}" in lesson "${lesson.id}" needs at least two options.`);
        }
      }
      if (block.type === 'blank') {
        const blankCount = (block.prompt.match(/___/g) ?? []).length;
        if (blankCount === 0) {
          errors.push(`Fill-in-the-blank block "${block.id}" in lesson "${lesson.id}" must contain at least one blank (___).`);
        }
        if (block.blanks.length !== blankCount) {
          errors.push(
            `Fill-in-the-blank block "${block.id}" in lesson "${lesson.id}" defines ${block.blanks.length} answer set(s) for ${blankCount} blank(s).`,
          );
        }
        block.blanks.forEach((accepted, i) => {
          if (accepted.length === 0) {
            errors.push(
              `Fill-in-the-blank block "${block.id}" in lesson "${lesson.id}" blank ${i + 1} has no accepted answers.`,
            );
          }
        });
      }
      if (block.type === 'exercise' && opts.exerciseIds && !opts.exerciseIds.has(block.exerciseId)) {
        errors.push(
          `Exercise block "${block.id}" in lesson "${lesson.id}" references unknown exercise "${block.exerciseId}".`,
        );
      }
    });

    const levelId = lesson.id.split('/')[0];
    const isBonusLesson = levels.find((l) => l.id === levelId)?.optional ?? false;
    if (!isBonusLesson) {
      const hasText = lesson.blocks.some((b) => b.type === 'text');
      const hasQuestion = lesson.blocks.some((b) => b.type === 'mcq' || b.type === 'blank');
      const hasExercise = lesson.blocks.some((b) => b.type === 'exercise');
      if (!hasText) errors.push(`Lesson "${lesson.id}" is incomplete: it needs at least one text block.`);
      if (!hasQuestion) errors.push(`Lesson "${lesson.id}" is incomplete: it needs at least one multiple-choice or fill-in-the-blank block.`);
      if (!hasExercise) errors.push(`Lesson "${lesson.id}" is incomplete: it needs at least one code exercise block.`);
    }
  }

  // Orders must be unique within a level.
  const byLevel = new Map<string, number[]>();
  for (const l of lessons) {
    const lvl = l.id.split('/')[0];
    const arr = byLevel.get(lvl) ?? [];
    arr.push(l.order);
    byLevel.set(lvl, arr);
  }
  for (const [lvl, orders] of byLevel) {
    if (new Set(orders).size !== orders.length) {
      errors.push(`Duplicate lesson order in level "${lvl}".`);
    }
  }

  return errors;
}
