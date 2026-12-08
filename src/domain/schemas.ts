import { z } from 'zod';

export const textBlock = z.object({
  id: z.string().min(1),
  type: z.literal('text'),
  body: z.string().min(1),
});

export const diagramBlock = z.object({
  id: z.string().min(1),
  type: z.literal('diagram'),
  title: z.string().min(1),
  alt: z.string().min(1),
  description: z.string().min(1),
});

export const mcqBlock = z.object({
  id: z.string().min(1),
  type: z.literal('mcq'),
  prompt: z.string().min(1),
  options: z.array(z.string().min(1)).min(2),
  correctIndex: z.number().int().min(0),
  explanation: z.string().min(1),
});

export const blankBlock = z.object({
  id: z.string().min(1),
  type: z.literal('blank'),
  prompt: z.string().min(1),
  blanks: z.array(z.array(z.string()).min(1)).min(1),
  explanation: z.string().min(1),
});

export const exerciseBlock = z.object({
  id: z.string().min(1),
  type: z.literal('exercise'),
  exerciseId: z.string().min(1),
  title: z.string().min(1),
  instructions: z.string().min(1),
});

export const blockSchema = z.discriminatedUnion('type', [
  textBlock,
  diagramBlock,
  mcqBlock,
  blankBlock,
  exerciseBlock,
]);

export const lessonSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  order: z.number().int().min(1),
  topics: z.array(z.string().min(1)).min(1),
  blocks: z.array(blockSchema).min(1),
});

export const levelSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  optional: z.boolean().optional().default(false),
});

export const exerciseMetaSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  mode: z.enum(['tests', 'output']),
  instructions: z.string().min(1),
  topics: z.array(z.string().min(1)).default([]),
  fixError: z.boolean().optional().default(false),
});

export type Block = z.infer<typeof blockSchema>;
export type TextBlock = z.infer<typeof textBlock>;
export type DiagramBlock = z.infer<typeof diagramBlock>;
export type McqBlock = z.infer<typeof mcqBlock>;
export type BlankBlock = z.infer<typeof blankBlock>;
export type ExerciseBlock = z.infer<typeof exerciseBlock>;
export type Lesson = z.infer<typeof lessonSchema>;
export type Level = z.infer<typeof levelSchema>;
export type ExerciseMeta = z.infer<typeof exerciseMetaSchema>;

export const isGradable = (b: Block): boolean =>
  b.type === 'mcq' || b.type === 'blank' || b.type === 'exercise';

export const gradableBlocks = (lesson: Lesson): Block[] => lesson.blocks.filter(isGradable);
