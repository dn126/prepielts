import { z } from 'zod';
import {
  categorySchema,
  lessonFileSchema,
  mockTestSchema,
  passageSource,
  wordListSchema,
  writingTaskSource,
  OPTION_TYPES,
  TEXT_ANSWER_TYPES,
  type CategoryRow,
  type LessonRow,
  type LessonSource,
  type MockTestRow,
  type PassageRow,
  type PassageSource,
  type QuestionRow,
  type WordListRow,
  type WritingTaskRow,
  type WritingTaskSource,
} from './schema';
import { countWords } from '../lib/text';

/*
 * content/ layout
 *   categories.json                      CategoryRow[]
 *   lessons/<section>/<category>.json     { category_id, lessons: LessonSource[] }
 *   passages/<id>.json                    PassageSource
 *   writing-tasks.json                    WritingTaskSource[]
 *   word-lists.json                       WordListRow[]
 *   mock-tests.json                       MockTestRow[]
 */

export interface ContentIssue {
  file: string;
  path: string;
  message: string;
}

export interface ContentBundle {
  categories: CategoryRow[];
  lessons: { file: string; section: string; category_id: string; lesson: LessonSource; sort: number }[];
  passages: { file: string; passage: PassageSource }[];
  writingTasks: WritingTaskSource[];
  wordLists: WordListRow[];
  mockTests: MockTestRow[];
}

export interface ContentRows {
  categories: CategoryRow[];
  lessons: LessonRow[];
  passages: PassageRow[];
  questions: QuestionRow[];
  writing_tasks: WritingTaskRow[];
  word_lists: WordListRow[];
  mock_tests: MockTestRow[];
}

/** Grammar lessons must follow the full lesson template. */
export const GRAMMAR_RULES = { minExamples: 5, minQuestions: 5, maxQuestions: 8 };
export const PASSAGE_RULES = { minWords: 700, maxWords: 900, minQuestions: 13, minTypes: 3 };
export const MOCK_QUESTIONS = 40;
/** Lesson MCQ options are shuffled and re-lettered in the quiz, so explanations must not name option letters. */
export const OPTION_LETTER_REF =
  /\b[Oo]ptions?\s+[A-H]\b|\b[A-H]\s+(?:is|are|has|have|uses|needs|says|gives|answers|reports|repeats|changes|invents|states|summarises|reuses|and|or|also|wrongly|express|announce)\b|\b(?:In|in|Only|only)\s+[A-H]\b|\b[A-H]\s*,\s*[A-H]\b/;

function zodIssues(file: string, err: z.ZodError): ContentIssue[] {
  return err.issues.map((i) => ({ file, path: i.path.join('.'), message: i.message }));
}

function norm(s: string) {
  return s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();
}

/** Parses raw JSON files (path → value) into a typed bundle; schema errors are collected, not thrown. */
export function assembleBundle(files: Record<string, unknown>): { bundle: ContentBundle; issues: ContentIssue[] } {
  const issues: ContentIssue[] = [];
  const bundle: ContentBundle = { categories: [], lessons: [], passages: [], writingTasks: [], wordLists: [], mockTests: [] };
  const entries = Object.entries(files)
    .map(([p, v]) => [p.replace(/^.*?content\//, 'content/'), v] as const)
    .sort(([a], [b]) => a.localeCompare(b));

  const parseArray = <T,>(file: string, data: unknown, schema: z.ZodType<T>): T[] => {
    const r = z.array(schema).safeParse(data);
    if (!r.success) {
      issues.push(...zodIssues(file, r.error));
      return [];
    }
    return r.data;
  };

  for (const [file, data] of entries) {
    if (file === 'content/categories.json') bundle.categories = parseArray(file, data, categorySchema);
    else if (file === 'content/writing-tasks.json') bundle.writingTasks = parseArray(file, data, writingTaskSource);
    else if (file === 'content/word-lists.json') bundle.wordLists = parseArray(file, data, wordListSchema);
    else if (file === 'content/mock-tests.json') bundle.mockTests = parseArray(file, data, mockTestSchema);
    else if (/^content\/lessons\/(grammar|writing|reading)\/[^/]+\.json$/.test(file)) {
      const section = file.split('/')[2];
      const r = lessonFileSchema.safeParse(data);
      if (!r.success) issues.push(...zodIssues(file, r.error));
      else r.data.lessons.forEach((lesson, i) => bundle.lessons.push({ file, section, category_id: r.data.category_id, lesson, sort: i }));
    } else if (/^content\/passages\/[^/]+\.json$/.test(file)) {
      const r = passageSource.safeParse(data);
      if (!r.success) issues.push(...zodIssues(file, r.error));
      else bundle.passages.push({ file, passage: r.data });
    } else {
      issues.push({ file, path: '', message: 'unknown content file (check the folder layout)' });
    }
  }
  return { bundle, issues };
}

/** Content rules that need more than one file, plus editorial rules (lesson template, passage length, evidence). */
export function checkBundle(b: ContentBundle): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const add = (file: string, path: string, message: string) => issues.push({ file, path, message });

  // unique ids
  const seen = new Map<string, string>();
  const unique = (kind: string, id: string, file: string) => {
    const k = `${kind}:${id}`;
    if (seen.has(k)) add(file, id, `duplicate ${kind} id (also in ${seen.get(k)})`);
    seen.set(k, file);
  };
  b.categories.forEach((c) => unique('category', c.id, 'content/categories.json'));
  b.lessons.forEach((l) => unique('lesson', l.lesson.id, l.file));
  b.passages.forEach((p) => unique('passage', p.passage.id, p.file));
  b.writingTasks.forEach((t) => unique('writing_task', t.id, 'content/writing-tasks.json'));
  b.wordLists.forEach((w) => unique('word_list_kind', w.kind, 'content/word-lists.json'));

  const categories = new Map(b.categories.map((c) => [c.id, c]));
  const lessons = new Map(b.lessons.map((l) => [l.lesson.id, l]));
  const tasks = new Map(b.writingTasks.map((t) => [t.id, t]));
  const passages = new Map(b.passages.map((p) => [p.passage.id, p.passage]));

  for (const { file, section, category_id, lesson } of b.lessons) {
    const cat = categories.get(category_id);
    if (!cat) add(file, 'category_id', `unknown category "${category_id}"`);
    else if (cat.section !== section) add(file, 'category_id', `category "${category_id}" is in section ${cat.section}, file is in ${section}`);

    const p = (s: string) => `${lesson.id}.${s}`;
    if (!/[а-яәғқңөұүһі]/i.test(lesson.summary_kk)) add(file, p('summary_kk'), 'summary_kk must be in Kazakh');
    const sentences = lesson.summary_kk.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim()).length;
    if (sentences > 2) add(file, p('summary_kk'), `summary_kk must be 1–2 sentences (has ${sentences})`);

    for (const block of lesson.blocks) {
      if ((block.type === 'chart' || (block.type === 'sample' && block.task_id)) && !tasks.has(block.task_id!))
        add(file, p('blocks'), `unknown writing task "${block.task_id}"`);
    }

    if (section === 'grammar') {
      const types = new Set(lesson.blocks.map((x) => x.type));
      for (const need of ['rule', 'examples', 'table', 'mistakes', 'tip'] as const)
        if (!types.has(need)) add(file, p('blocks'), `grammar lesson needs a "${need}" block`);
      const examples = lesson.blocks.reduce((n, x) => n + (x.type === 'examples' ? x.items.length : 0), 0);
      if (examples < GRAMMAR_RULES.minExamples) add(file, p('blocks'), `needs ≥${GRAMMAR_RULES.minExamples} examples (has ${examples})`);
      const nq = lesson.questions.length;
      if (nq < GRAMMAR_RULES.minQuestions || nq > GRAMMAR_RULES.maxQuestions)
        add(file, p('questions'), `needs ${GRAMMAR_RULES.minQuestions}–${GRAMMAR_RULES.maxQuestions} questions (has ${nq})`);
    }
    const prompts = new Set<string>();
    lesson.questions.forEach((q, i) => {
      if (q.type === 'mcq' && OPTION_LETTER_REF.test(q.explanation))
        add(file, p(`questions.${i}`), 'explanation names an option letter, but options are shuffled in the quiz: refer to the option text');
      if (prompts.has(norm(q.prompt))) add(file, p(`questions.${i}`), 'duplicate question prompt');
      prompts.add(norm(q.prompt));
    });
  }

  for (const { file, passage } of b.passages) {
    const p = (s: string) => `${passage.id}.${s}`;
    passage.paragraphs.forEach((para, i) => {
      const expected = String.fromCharCode(65 + i);
      if (para.label !== expected) add(file, p(`paragraphs.${i}`), `label should be ${expected}`);
    });
    const words = passage.paragraphs.reduce((n, x) => n + countWords(x.text), 0);
    if (words < PASSAGE_RULES.minWords || words > PASSAGE_RULES.maxWords)
      add(file, p('paragraphs'), `passage must have ${PASSAGE_RULES.minWords}–${PASSAGE_RULES.maxWords} words (has ${words})`);

    const qs = passage.groups.flatMap((g) => g.questions);
    if (!passage.is_mock && qs.length < PASSAGE_RULES.minQuestions)
      add(file, p('groups'), `needs ≥${PASSAGE_RULES.minQuestions} questions (has ${qs.length})`);
    const types = new Set(passage.groups.map((g) => g.type));
    if (types.size < PASSAGE_RULES.minTypes) add(file, p('groups'), `needs ≥${PASSAGE_RULES.minTypes} question types (has ${types.size})`);

    const paraText = new Map(passage.paragraphs.map((x) => [x.label, norm(x.text)]));
    passage.groups.forEach((g, gi) => {
      const isOption = (OPTION_TYPES as readonly string[]).includes(g.type);
      if (isOption && !g.options) add(file, p(`groups.${gi}`), `${g.type} group needs options`);
      if (!isOption && g.options) add(file, p(`groups.${gi}`), `${g.type} group must not have options`);
      const isText = (TEXT_ANSWER_TYPES as readonly string[]).includes(g.type);
      g.questions.forEach((q, qi) => {
        const qp = p(`groups.${gi}.questions.${qi}`);
        if (isText && !q.word_limit) add(file, qp, 'completion / short answer questions need word_limit');
        const text = paraText.get(q.evidence.paragraph);
        if (!text) add(file, qp, `evidence paragraph ${q.evidence.paragraph} does not exist`);
        else if (!text.includes(norm(q.evidence.quote))) add(file, qp, `evidence quote not found in paragraph ${q.evidence.paragraph}`);
        if (isOption && g.options) {
          const keys = g.options.map((o) => o.key);
          for (const a of q.answer) if (!keys.includes(a)) add(file, qp, `answer "${a}" is not an option key`);
        }
        if (g.type === 'tfng' && !['TRUE', 'FALSE', 'NOT GIVEN'].includes(q.answer[0])) add(file, qp, 'TFNG answer');
        if (g.type === 'ynng' && !['YES', 'NO', 'NOT GIVEN'].includes(q.answer[0])) add(file, qp, 'YNNG answer');
        if (q.word_limit) for (const a of q.answer) if (countWords(a) > q.word_limit) add(file, qp, `answer "${a}" exceeds word_limit`);
      });
    });
  }

  for (const t of b.writingTasks) {
    const guide = lessons.get(t.guide_lesson_id);
    if (!guide) add('content/writing-tasks.json', t.id, `unknown guide lesson "${t.guide_lesson_id}"`);
    else if (guide.section !== 'writing') add('content/writing-tasks.json', t.id, 'guide lesson must be in the writing section');
  }

  for (const m of b.mockTests) {
    let total = 0;
    for (const id of m.passage_ids) {
      const ps = passages.get(id);
      if (!ps) add('content/mock-tests.json', m.id, `unknown passage "${id}"`);
      else {
        if (!ps.is_mock) add('content/mock-tests.json', m.id, `passage "${id}" must have is_mock: true`);
        total += ps.groups.reduce((n, g) => n + g.questions.length, 0);
      }
    }
    if (total !== MOCK_QUESTIONS) add('content/mock-tests.json', m.id, `mock test must have ${MOCK_QUESTIONS} questions (has ${total})`);
  }
  return issues;
}

export function passageBody(p: PassageSource): string {
  return p.paragraphs.map((x) => `[${x.label}] ${x.text.trim()}`).join('\n\n');
}

/** Converts sources into database rows (same shape in Supabase and in demo mode). */
export function toRows(b: ContentBundle): ContentRows {
  const lessons: LessonRow[] = [];
  const questions: QuestionRow[] = [];

  for (const { category_id, lesson, sort } of b.lessons) {
    lessons.push({
      id: lesson.id,
      category_id,
      slug: lesson.id,
      title: lesson.title,
      level: lesson.level,
      summary_kk: lesson.summary_kk,
      blocks: lesson.blocks,
      read_minutes: lesson.read_minutes,
      sort_order: sort,
    });
    lesson.questions.forEach((q, i) =>
      questions.push({
        id: `${lesson.id}-q${i + 1}`,
        lesson_id: lesson.id,
        category_id,
        passage_id: null,
        type: q.type,
        prompt: q.prompt,
        options: q.options ?? null,
        answer: q.answer,
        word_limit: q.word_limit ?? null,
        explanation: q.explanation,
        evidence: null,
        group_key: null,
        instructions: null,
        sort_order: i,
      }),
    );
  }

  const passages: PassageRow[] = b.passages.map(({ passage: p }) => {
    let n = 0;
    for (const g of p.groups) {
      for (const q of g.questions) {
        n += 1;
        questions.push({
          id: `${p.id}-q${n}`,
          lesson_id: null,
          category_id: null,
          passage_id: p.id,
          type: g.type,
          prompt: q.prompt,
          options: g.options ?? null,
          answer: q.answer,
          word_limit: q.word_limit ?? null,
          explanation: q.explanation,
          evidence: q.evidence,
          group_key: g.key,
          instructions: g.instructions,
          sort_order: n,
        });
      }
    }
    return {
      id: p.id,
      slug: p.id,
      title: p.title,
      topic: p.topic,
      level: p.level,
      body_md: passageBody(p),
      word_count: p.paragraphs.reduce((acc, x) => acc + countWords(x.text), 0),
      minutes: p.minutes,
      is_mock: p.is_mock,
      sort_order: p.sort_order,
    };
  });

  const writing_tasks: WritingTaskRow[] = b.writingTasks.map((t) => ({
    ...t,
    chart_data: t.chart_data ?? null,
    min_words: t.task === 'task1' ? 150 : 250,
  }));

  return {
    categories: [...b.categories].sort((a, c) => a.sort_order - c.sort_order),
    lessons,
    passages,
    questions,
    writing_tasks,
    word_lists: b.wordLists,
    mock_tests: b.mockTests,
  };
}

/** assemble + check + rows in one go. */
export function buildContent(files: Record<string, unknown>) {
  const { bundle, issues } = assembleBundle(files);
  return { bundle, rows: toRows(bundle), issues: [...issues, ...checkBundle(bundle)] };
}

/** "[A] text\n\n[B] text" → paragraphs. */
export function parsePassageBody(body: string): { label: string; text: string }[] {
  return body
    .split(/\n{2,}/)
    .map((chunk) => {
      const m = chunk.match(/^\[([A-Z])\]\s*([\s\S]*)$/);
      return m ? { label: m[1], text: m[2].trim() } : { label: '', text: chunk.trim() };
    })
    .filter((p) => p.text);
}
