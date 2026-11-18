import { z } from 'zod';

/** Lesson content blocks (lessons.blocks jsonb). Inline text supports **bold**, *italic*, `code`. */
export const textBlock = z.object({ type: z.literal('text'), md: z.string().min(1) });
export const ruleBlock = z.object({
  type: z.literal('rule'),
  title: z.string().optional(),
  body: z.string().min(1),
  formula: z.string().optional(),
});
export const examplesBlock = z.object({
  type: z.literal('examples'),
  title: z.string().optional(),
  items: z.array(z.object({ en: z.string().min(1), note: z.string().optional() })).min(1),
});
export const tableBlock = z.object({
  type: z.literal('table'),
  caption: z.string().min(1),
  headers: z.array(z.string()).min(2),
  rows: z.array(z.array(z.string())).min(1),
});
export const mistakesBlock = z.object({
  type: z.literal('mistakes'),
  items: z.array(z.object({ wrong: z.string().min(1), right: z.string().min(1), why: z.string().optional() })).min(1),
});
export const tipBlock = z.object({ type: z.literal('tip'), title: z.string().optional(), body: z.string().min(1) });

export const blockSchema = z.discriminatedUnion('type', [
  textBlock,
  ruleBlock,
  examplesBlock,
  tableBlock,
  mistakesBlock,
  tipBlock,
]);
export type Block = z.infer<typeof blockSchema>;
export type BlockOf<T extends Block['type']> = Extract<Block, { type: T }>;
