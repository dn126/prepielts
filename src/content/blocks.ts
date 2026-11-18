import { z } from 'zod';

/**
 * Lesson content blocks (lessons.blocks jsonb).
 * Inline text supports **bold**, *italic*, `code`; blank line = new paragraph.
 */
const str = z.string().trim().min(1);

export const textBlock = z.object({ type: z.literal('text'), md: str });
export const ruleBlock = z.object({ type: z.literal('rule'), title: str.optional(), body: str, formula: str.optional() });
export const examplesBlock = z.object({
  type: z.literal('examples'),
  title: str.optional(),
  items: z.array(z.object({ en: str, note: str.optional() })).min(1),
});
export const tableBlock = z
  .object({
    type: z.literal('table'),
    caption: str,
    headers: z.array(str).min(2),
    rows: z.array(z.array(z.string())).min(1),
  })
  .refine((t) => t.rows.every((r) => r.length === t.headers.length), {
    message: 'every table row must have as many cells as headers',
  });
export const mistakesBlock = z.object({
  type: z.literal('mistakes'),
  items: z.array(z.object({ wrong: str, right: str, why: str.optional() })).min(1),
});
export const tipBlock = z.object({ type: z.literal('tip'), title: str.optional(), body: str });

// Writing / Reading guides
export const stepsBlock = z.object({ type: z.literal('steps'), title: str.optional(), items: z.array(str).min(2) });
export const structureBlock = z.object({
  type: z.literal('structure'),
  title: str.optional(),
  items: z.array(z.object({ label: str, text: str })).min(2),
});
export const phrasesBlock = z.object({ type: z.literal('phrases'), title: str, items: z.array(str).min(2) });
export const sampleBlock = z.object({
  type: z.literal('sample'),
  title: str.optional(),
  task_id: str.optional(),
  body: str,
  note: str.optional(),
});
export const checklistBlock = z.object({ type: z.literal('checklist'), title: str.optional(), items: z.array(str).min(2) });
/** Renders the chart of a writing task (Task 1 guides). */
export const chartBlock = z.object({ type: z.literal('chart'), task_id: str });

export const blockSchema = z.discriminatedUnion('type', [
  textBlock,
  ruleBlock,
  examplesBlock,
  tableBlock,
  mistakesBlock,
  tipBlock,
  stepsBlock,
  structureBlock,
  phrasesBlock,
  sampleBlock,
  checklistBlock,
  chartBlock,
]);
export type Block = z.infer<typeof blockSchema>;
export type BlockOf<T extends Block['type']> = Extract<Block, { type: T }>;

/** Plain text of a block (search, TTS). Inline markdown markers are stripped. */
export function blockText(b: Block): string {
  const parts: string[] = [];
  switch (b.type) {
    case 'text':
      parts.push(b.md);
      break;
    case 'rule':
      parts.push(b.title ?? '', b.formula ?? '', b.body);
      break;
    case 'examples':
      parts.push(b.title ?? 'Examples', ...b.items.map((i) => i.en));
      break;
    case 'table':
      parts.push(b.caption, b.headers.join(', '), ...b.rows.map((r) => r.join(', ')));
      break;
    case 'mistakes':
      parts.push(...b.items.flatMap((i) => [i.wrong, i.right, i.why ?? '']));
      break;
    case 'tip':
    case 'sample':
      parts.push(b.title ?? '', b.body);
      break;
    case 'steps':
    case 'checklist':
      parts.push(b.title ?? '', ...b.items);
      break;
    case 'phrases':
      parts.push(b.title, ...b.items);
      break;
    case 'structure':
      parts.push(b.title ?? '', ...b.items.map((i) => `${i.label}. ${i.text}`));
      break;
    case 'chart':
      break;
  }
  return parts
    .filter(Boolean)
    .join('\n')
    .replace(/\*\*|`/g, '')
    .replace(/(^|\W)\*(\S[^*]*)\*/g, '$1$2');
}
