import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { lessonSchema } from './domain/schemas.js';

/**
 * Typed Astro content collection for lessons (task 2.1). The zod schema is
 * shared with the standalone validator (`npm run validate`) so build-time
 * type checks and authoring checks enforce exactly the same rules.
 * Lesson YAML files live at src/content/lessons/<level>/<lesson>.yaml and
 * each carries its stable `level/lesson` id.
 */
export const lessons = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/lessons' }),
  schema: lessonSchema,
});

export const collections = { lessons };
