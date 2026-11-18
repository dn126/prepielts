import { z } from 'zod';
import { blockSchema } from './blocks';
import { countWords } from '../lib/text';

/*
 * Content schemas.
 *  - *Source* schemas describe the JSON files in content/ (what authors write).
 *  - *Row* types describe database rows (what the app reads, in Supabase and in demo mode).
 * src/content/bundle.ts converts sources → rows and checks cross-references.
 */

export const slugId = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'id must be kebab-case: a-z, 0-9, -');
const str = z.string().trim().min(1);

export const SECTIONS = ['grammar', 'writing', 'reading'] as const;
export const LEVELS = ['A2', 'B1', 'B2', 'C1'] as const;
export const QUESTION_TYPES = [
  'mcq',
  'gap',
  'tfng',
  'ynng',
  'headings',
  'matching',
  'sentence_completion',
  'summary_completion',
  'short_answer',
] as const;
export const TEXT_ANSWER_TYPES = ['gap', 'sentence_completion', 'summary_completion', 'short_answer'] as const;
export const OPTION_TYPES = ['mcq', 'headings', 'matching'] as const;
export const TFNG = ['TRUE', 'FALSE', 'NOT GIVEN'] as const;
export const YNNG = ['YES', 'NO', 'NOT GIVEN'] as const;

export type Section = (typeof SECTIONS)[number];
export type Level = (typeof LEVELS)[number];
export type QuestionType = (typeof QUESTION_TYPES)[number];

// ───────────── categories ─────────────

export const categorySchema = z.object({
  id: slugId,
  section: z.enum(SECTIONS),
  slug: slugId,
  title: str,
  title_kk: str,
  title_ru: str,
  icon: str.default('book'),
  sort_order: z.number().int().default(0),
});
export type CategoryRow = z.infer<typeof categorySchema>;

// ───────────── questions ─────────────

export const optionSchema = z.object({ key: z.string().trim().min(1).max(8), text: str });
export type QuestionOption = z.infer<typeof optionSchema>;

export const evidenceSchema = z.object({
  paragraph: z.string().regex(/^[A-Z]$/),
  quote: z.string().trim().min(5),
});
export type Evidence = z.infer<typeof evidenceSchema>;

const questionBase = z.object({
  type: z.enum(QUESTION_TYPES),
  prompt: str,
  options: z.array(optionSchema).min(2).optional(),
  answer: z.array(str).min(1),
  word_limit: z.number().int().min(1).max(5).optional(),
  explanation: z.string().trim().min(10, 'explanation must be at least 10 characters'),
  evidence: evidenceSchema.optional(),
});
type QuestionBase = z.infer<typeof questionBase>;

/** Type-specific rules shared by lesson and passage questions. */
export function checkQuestion(q: QuestionBase, ctx: z.RefinementCtx) {
  const issue = (message: string, path: (string | number)[] = []) => ctx.addIssue({ code: 'custom', message, path });
  const isOptionType = (OPTION_TYPES as readonly string[]).includes(q.type);
  const isTextType = (TEXT_ANSWER_TYPES as readonly string[]).includes(q.type);

  if (isOptionType) {
    if (!q.options) return issue(`${q.type} needs options`, ['options']);
    const keys = q.options.map((o) => o.key);
    if (new Set(keys).size !== keys.length) issue('option keys must be unique', ['options']);
    if (q.type === 'mcq' && q.options.length < 3) issue('mcq needs at least 3 options', ['options']);
    for (const a of q.answer) if (!keys.includes(a)) issue(`answer "${a}" is not an option key`, ['answer']);
    if (q.type === 'mcq' && q.answer.length !== 1) issue('mcq has exactly one correct key', ['answer']);
  }
  if (q.type === 'tfng' || q.type === 'ynng') {
    const allowed: readonly string[] = q.type === 'tfng' ? TFNG : YNNG;
    if (q.options) issue(`${q.type} must not define options`, ['options']);
    if (q.answer.length !== 1 || !allowed.includes(q.answer[0])) issue(`answer must be one of ${allowed.join(' / ')}`, ['answer']);
  }
  if (isTextType) {
    if (q.options) issue(`${q.type} must not define options`, ['options']);
    if (q.word_limit) {
      for (const a of q.answer) {
        if (countWords(a) > q.word_limit) issue(`accepted answer "${a}" exceeds word_limit ${q.word_limit}`, ['answer']);
      }
    }
  } else if (q.word_limit) {
    issue('word_limit only applies to text answers', ['word_limit']);
  }
}

export const lessonQuestionSource = questionBase.superRefine(checkQuestion);
export type LessonQuestionSource = z.infer<typeof lessonQuestionSource>;

export interface QuestionRow {
  id: string;
  lesson_id: string | null;
  category_id: string | null;
  passage_id: string | null;
  type: QuestionType;
  prompt: string;
  options: QuestionOption[] | null;
  answer: string[];
  word_limit: number | null;
  explanation: string;
  evidence: Evidence | null;
  group_key: string | null;
  instructions: string | null;
  sort_order: number;
}

// ───────────── lessons ─────────────

export const lessonSource = z.object({
  id: slugId,
  title: str,
  level: z.enum(LEVELS),
  summary_kk: str,
  read_minutes: z.number().int().min(1).max(60),
  blocks: z.array(blockSchema).min(1),
  questions: z.array(lessonQuestionSource).default([]),
});
export type LessonSource = z.infer<typeof lessonSource>;

/** One file in content/lessons/<section>/<category>.json */
export const lessonFileSchema = z.object({
  category_id: slugId,
  lessons: z.array(lessonSource).min(1),
});

export interface LessonRow {
  id: string;
  category_id: string;
  slug: string;
  title: string;
  level: Level;
  summary_kk: string;
  blocks: z.infer<typeof blockSchema>[];
  read_minutes: number;
  sort_order: number;
}

// ───────────── passages ─────────────

export const paragraphSchema = z.object({ label: z.string().regex(/^[A-Z]$/), text: str });

const passageQuestionSource = questionBase
  .omit({ options: true })
  .extend({ evidence: evidenceSchema });

export const questionGroupSchema = z.object({
  key: slugId,
  type: z.enum(QUESTION_TYPES).exclude(['gap']),
  /** e.g. "Do the following statements agree with the information in the passage?" */
  instructions: str,
  options: z.array(optionSchema).min(2).optional(),
  questions: z.array(passageQuestionSource.omit({ type: true })).min(1),
});

export const passageSource = z.object({
  id: slugId,
  title: str,
  topic: str,
  level: z.enum(LEVELS),
  minutes: z.number().int().positive().default(20),
  is_mock: z.boolean().default(false),
  sort_order: z.number().int().default(0),
  paragraphs: z.array(paragraphSchema).min(4),
  groups: z.array(questionGroupSchema).min(1),
});
export type PassageSource = z.infer<typeof passageSource>;

export interface PassageRow {
  id: string;
  slug: string;
  title: string;
  topic: string;
  level: Level;
  /** "[A] paragraph text\n\n[B] …" — parsed by parsePassageBody() */
  body_md: string;
  word_count: number;
  minutes: number;
  is_mock: boolean;
  sort_order: number;
}

// ───────────── writing tasks & charts ─────────────

const numbers = z.array(z.number().finite());
const lineBar = z.object({
  kind: z.enum(['line', 'bar']),
  title: str,
  /** axis / unit label, e.g. "% of households" */
  unit: str,
  categories: z.array(str).min(2),
  series: z.array(z.object({ name: str, values: numbers })).min(1),
});
const pie = z.object({
  kind: z.literal('pie'),
  title: str,
  unit: z.literal('%'),
  charts: z.array(z.object({ label: str, slices: z.array(z.object({ name: str, value: z.number().nonnegative() })).min(2) })).min(1),
});
const table = z.object({
  kind: z.literal('table'),
  title: str,
  unit: str.optional(),
  columns: z.array(str).min(2),
  rows: z.array(z.array(z.union([z.string(), z.number()]))).min(2),
});
const processChart = z.object({
  kind: z.literal('process'),
  title: str,
  steps: z.array(z.object({ label: str, detail: str.optional() })).min(4),
  cyclic: z.boolean().default(false),
});
const ZONES = ['north-west', 'north', 'north-east', 'west', 'centre', 'east', 'south-west', 'south', 'south-east'] as const;
const mapChart = z.object({
  kind: z.literal('map'),
  title: str,
  maps: z
    .array(z.object({ label: str, features: z.array(z.object({ name: str, zone: z.enum(ZONES) })).min(2) }))
    .length(2),
});
const singleChart = z.discriminatedUnion('kind', [lineBar, pie, table, processChart, mapChart]);
const mixedChart = z.object({ kind: z.literal('mixed'), title: str, parts: z.array(z.discriminatedUnion('kind', [lineBar, pie, table])).length(2) });

export const chartDataSchema = z
  .union([singleChart, mixedChart])
  .and(z.object({ hypothetical: z.literal(true, { message: 'chart data must be marked hypothetical: true' }) }))
  .superRefine((c, ctx) => {
    const checkLineBar = (lb: z.infer<typeof lineBar>) => {
      for (const s of lb.series)
        if (s.values.length !== lb.categories.length)
          ctx.addIssue({ code: 'custom', message: `series "${s.name}" needs ${lb.categories.length} values` });
    };
    const checkPie = (p: z.infer<typeof pie>) => {
      for (const ch of p.charts) {
        const sum = ch.slices.reduce((a, s) => a + s.value, 0);
        if (Math.abs(sum - 100) > 0.5) ctx.addIssue({ code: 'custom', message: `pie "${ch.label}" sums to ${sum}, not 100` });
      }
    };
    const checkTable = (t: z.infer<typeof table>) => {
      for (const r of t.rows)
        if (r.length !== t.columns.length) ctx.addIssue({ code: 'custom', message: 'table row length must match columns' });
    };
    const one = (x: z.infer<typeof singleChart>) => {
      if (x.kind === 'line' || x.kind === 'bar') checkLineBar(x);
      if (x.kind === 'pie') checkPie(x);
      if (x.kind === 'table') checkTable(x);
    };
    if (c.kind === 'mixed') c.parts.forEach(one);
    else one(c);
  });
export type ChartData = z.infer<typeof chartDataSchema>;

export const TASK2_TYPES = ['opinion', 'discussion', 'adv_disadv', 'problem_solution', 'two_part'] as const;
export const TASK1_TYPES = ['line', 'bar', 'pie', 'table', 'process', 'map', 'mixed'] as const;
export const TOPICS = ['education', 'technology', 'environment', 'health', 'work', 'society', 'cities', 'data'] as const;

export const writingTaskSource = z
  .object({
    id: slugId,
    task: z.enum(['task1', 'task2']),
    type: z.enum([...TASK2_TYPES, ...TASK1_TYPES]),
    topic: z.enum(TOPICS),
    prompt: str,
    chart_data: chartDataSchema.optional(),
    guide_lesson_id: slugId,
    sort_order: z.number().int().default(0),
  })
  .superRefine((t, ctx) => {
    const isT1 = t.task === 'task1';
    if (isT1 !== (TASK1_TYPES as readonly string[]).includes(t.type))
      ctx.addIssue({ code: 'custom', message: `type ${t.type} does not belong to ${t.task}`, path: ['type'] });
    if (isT1 && !t.chart_data) ctx.addIssue({ code: 'custom', message: 'task1 needs chart_data', path: ['chart_data'] });
    if (!isT1 && t.chart_data) ctx.addIssue({ code: 'custom', message: 'task2 has no chart_data', path: ['chart_data'] });
    if (isT1 && t.chart_data && t.chart_data.kind !== t.type)
      ctx.addIssue({ code: 'custom', message: `chart kind ${t.chart_data.kind} ≠ type ${t.type}`, path: ['chart_data'] });
  });
export type WritingTaskSource = z.infer<typeof writingTaskSource>;
export type WritingTaskRow = Omit<WritingTaskSource, 'chart_data'> & { chart_data: ChartData | null; min_words: 150 | 250 };

// ───────────── word lists ─────────────

export const wordListSchema = z.discriminatedUnion('kind', [
  z.object({
    id: slugId,
    kind: z.literal('linking'),
    data: z.array(z.object({ function: slugId, label_kk: str, label_ru: str, words: z.array(str).min(2) })).min(1),
  }),
  z.object({
    id: slugId,
    kind: z.literal('trend'),
    data: z.array(z.object({ group: slugId, label_kk: str, label_ru: str, items: z.array(str).min(2) })).min(1),
  }),
  z.object({
    id: slugId,
    kind: z.literal('informal'),
    data: z.array(z.object({ informal: str, formal: str })).min(1),
  }),
  z.object({
    id: slugId,
    kind: z.literal('synonyms'),
    data: z.array(z.object({ word: str, synonyms: z.array(str).min(1) })).min(1),
  }),
]);
export type WordListRow = z.infer<typeof wordListSchema>;

// ───────────── mock tests ─────────────

export const mockTestSchema = z.object({
  id: slugId,
  title: str,
  passage_ids: z.array(slugId).length(3),
  minutes: z.number().int().positive().default(60),
});
export type MockTestRow = z.infer<typeof mockTestSchema>;
