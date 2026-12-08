import type { APIRoute } from 'astro';
import { getCourseMap } from '../../adapters/curriculumLoader.js';
import { completionKeySet, deriveLesson } from '../../domain/progress.js';
import { isGradable } from '../../domain/schemas.js';
import { getRepository, json, requireUser, unauthorized } from '../../lib/server.js';

export const GET: APIRoute = async (context) => {
  const user = requireUser(context);
  if (!user) return unauthorized();
  const repo = getRepository(context);
  const completions = await repo.listCompletions(user.id);
  const lessonId = context.url.searchParams.get('lessonId');
  const filtered = lessonId ? completions.filter((c) => c.lessonId === lessonId) : completions;

  const map = getCourseMap();
  const completedIds = completionKeySet(completions);
  const lessonStatuses: Record<string, string> = {};
  for (const lesson of map.orderedLessons) {
    lessonStatuses[lesson.id] = deriveLesson(lesson, completedIds).status;
  }

  return json({ completions: filtered, lessonStatuses });
};

export const POST: APIRoute = async (context) => {
  const user = requireUser(context);
  if (!user) return unauthorized();

  let body: { lessonId?: unknown; blockId?: unknown };
  try {
    body = (await context.request.json()) as typeof body;
  } catch {
    return json({ error: 'invalid JSON body' }, 400);
  }
  const lessonId = typeof body.lessonId === 'string' ? body.lessonId : '';
  const blockId = typeof body.blockId === 'string' ? body.blockId : '';
  const map = getCourseMap();
  const lesson = map.orderedLessons.find((l) => l.id === lessonId);
  const block = lesson?.blocks.find((b) => b.id === blockId);
  if (!lesson || !block || !isGradable(block)) {
    return json({ error: 'unknown gradable block' }, 400);
  }
  const repo = getRepository(context);
  const rec = await repo.recordBlock(user.id, lessonId, blockId);
  return json({ ok: true, completion: rec });
};
