import { readContentFiles } from '../../scripts/content-files';
import { buildContent, checkBundle, assembleBundle, parsePassageBody, passageBody } from './bundle';
import { chartDataSchema, lessonQuestionSource, writingTaskSource } from './schema';

const LONG = 'This sentence is part of a long passage about cities and the ways they change over time. ';

/** Builds a valid passage of ~`words` words with 13 questions of 3 types. */
function passageFixture(over: Record<string, unknown> = {}) {
  const para = (label: string) => ({ label, text: `${label} paragraph. ` + LONG.repeat(10) });
  const tf = Array.from({ length: 5 }, (_, i) => ({
    prompt: `Statement ${i + 1}`,
    answer: ['TRUE'],
    explanation: 'Paragraph A says so directly.',
    evidence: { paragraph: 'A', quote: 'part of a long passage about cities' },
  }));
  const mcq = Array.from({ length: 4 }, (_, i) => ({
    prompt: `Question ${i + 6}`,
    answer: ['B'],
    explanation: 'Paragraph B explains this.',
    evidence: { paragraph: 'B', quote: 'the ways they change' },
  }));
  const sc = Array.from({ length: 4 }, (_, i) => ({
    prompt: `Cities change over ___ (${i})`,
    answer: ['time'],
    word_limit: 2,
    explanation: 'The last words of the sentence.',
    evidence: { paragraph: 'C', quote: 'change over time' },
  }));
  return {
    id: 'test-passage',
    title: 'Test',
    topic: 'cities',
    level: 'B2',
    paragraphs: ['A', 'B', 'C', 'D', 'E'].map(para),
    groups: [
      { key: 'g1', type: 'tfng', instructions: 'TFNG', questions: tf },
      { key: 'g2', type: 'mcq', instructions: 'Choose', options: ['A', 'B', 'C'].map((k) => ({ key: k, text: k })), questions: mcq },
      { key: 'g3', type: 'sentence_completion', instructions: 'NO MORE THAN TWO WORDS', questions: sc },
    ],
    ...over,
  };
}

describe('real content/ folder', () => {
  const { rows, issues } = buildContent(readContentFiles());
  it('has no validation issues', () => {
    expect(issues).toEqual([]);
  });
  it('every question has an explanation and at least one accepted answer', () => {
    for (const q of rows.questions) {
      expect(q.explanation.length, q.id).toBeGreaterThanOrEqual(10);
      expect(q.answer.length, q.id).toBeGreaterThan(0);
    }
  });
  it('grammar: ≥14 sections, ≥60 lessons, every section has lessons', () => {
    const grammarCats = rows.categories.filter((c) => c.section === 'grammar');
    expect(grammarCats.length).toBeGreaterThanOrEqual(14);
    const lessons = rows.lessons.filter((l) => grammarCats.some((c) => c.id === l.category_id));
    expect(lessons.length).toBeGreaterThanOrEqual(60);
    for (const c of grammarCats) expect(lessons.filter((l) => l.category_id === c.id).length, c.id).toBeGreaterThanOrEqual(3);
  });
  it('grammar lessons: ≥5 examples, 5–8 questions, all with explanations', () => {
    const grammarIds = new Set(rows.categories.filter((c) => c.section === 'grammar').map((c) => c.id));
    for (const l of rows.lessons.filter((x) => grammarIds.has(x.category_id))) {
      const examples = l.blocks.reduce((n, b) => n + (b.type === 'examples' ? b.items.length : 0), 0);
      expect(examples, l.id).toBeGreaterThanOrEqual(5);
      const qs = rows.questions.filter((q) => q.lesson_id === l.id);
      expect(qs.length, l.id).toBeGreaterThanOrEqual(5);
      expect(qs.length, l.id).toBeLessThanOrEqual(8);
    }
  });
  it('has at least 14 grammar categories plus writing and reading', () => {
    const by = (s: string) => rows.categories.filter((c) => c.section === s).length;
    expect(by('grammar')).toBeGreaterThanOrEqual(14);
    expect(by('writing')).toBeGreaterThanOrEqual(1);
    expect(by('reading')).toBeGreaterThanOrEqual(1);
  });
});

describe('question rules', () => {
  const base = { prompt: 'p', explanation: 'A long enough explanation.' };
  it('mcq answer must be an option key', () => {
    const r = lessonQuestionSource.safeParse({ ...base, type: 'mcq', options: [{ key: 'A', text: 'a' }, { key: 'B', text: 'b' }, { key: 'C', text: 'c' }], answer: ['D'] });
    expect(r.success).toBe(false);
  });
  it('mcq needs 3+ options', () => {
    const r = lessonQuestionSource.safeParse({ ...base, type: 'mcq', options: [{ key: 'A', text: 'a' }, { key: 'B', text: 'b' }], answer: ['A'] });
    expect(r.success).toBe(false);
  });
  it('tfng answer must be TRUE / FALSE / NOT GIVEN', () => {
    expect(lessonQuestionSource.safeParse({ ...base, type: 'tfng', answer: ['YES'] }).success).toBe(false);
    expect(lessonQuestionSource.safeParse({ ...base, type: 'tfng', answer: ['NOT GIVEN'] }).success).toBe(true);
  });
  it('accepted answers must fit the word limit', () => {
    expect(lessonQuestionSource.safeParse({ ...base, type: 'gap', answer: ['three words here'], word_limit: 2 }).success).toBe(false);
    expect(lessonQuestionSource.safeParse({ ...base, type: 'gap', answer: ['two words'], word_limit: 2 }).success).toBe(true);
  });
  it('explanation is required', () => {
    expect(lessonQuestionSource.safeParse({ type: 'gap', prompt: 'p', answer: ['a'] }).success).toBe(false);
    expect(lessonQuestionSource.safeParse({ type: 'gap', prompt: 'p', answer: ['a'], explanation: 'short' }).success).toBe(false);
  });
});

describe('grammar lesson template', () => {
  const lesson = (over: Record<string, unknown> = {}) => ({
    id: 'l',
    title: 'L',
    level: 'B1',
    summary_kk: 'Қысқа сипаттама.',
    read_minutes: 5,
    blocks: [
      { type: 'rule', body: 'r' },
      { type: 'examples', items: Array.from({ length: 5 }, (_, i) => ({ en: `Example ${i}` })) },
      { type: 'table', caption: 'c', headers: ['a', 'b'], rows: [['1', '2']] },
      { type: 'mistakes', items: [{ wrong: 'w', right: 'r' }] },
      { type: 'tip', body: 't' },
    ],
    questions: Array.from({ length: 5 }, (_, i) => ({ type: 'gap', prompt: `Q${i}`, answer: ['a'], explanation: 'Because of the rule.' })),
    ...over,
  });
  const files = (l: unknown) => ({
    'content/categories.json': [{ id: 'cat', section: 'grammar', slug: 'cat', title: 'C', title_kk: 'C', title_ru: 'C' }],
    'content/lessons/grammar/cat.json': { category_id: 'cat', lessons: [l] },
  });

  it('a complete lesson passes', () => {
    expect(buildContent(files(lesson())).issues).toEqual([]);
  });
  it('fewer than 5 examples fails', () => {
    const l = lesson();
    (l.blocks[1] as { items: unknown[] }).items.pop();
    expect(buildContent(files(l)).issues.map((i) => i.message).join()).toMatch(/≥5 examples/);
  });
  it('fewer than 5 or more than 8 questions fails', () => {
    expect(buildContent(files(lesson({ questions: [] }))).issues.map((i) => i.message).join()).toMatch(/5–8 questions/);
  });
  it('missing mistakes block fails', () => {
    const l = lesson();
    l.blocks = l.blocks.filter((b) => b.type !== 'mistakes');
    expect(buildContent(files(l)).issues.map((i) => i.message).join()).toMatch(/"mistakes" block/);
  });
  it('summary_kk must be Kazakh, 1–2 sentences', () => {
    expect(buildContent(files(lesson({ summary_kk: 'Only English here.' }))).issues.map((i) => i.message).join()).toMatch(/Kazakh/);
    expect(buildContent(files(lesson({ summary_kk: 'Бір. Екі. Үш.' }))).issues.map((i) => i.message).join()).toMatch(/1–2 sentences/);
  });
  it('unknown category and wrong section are reported', () => {
    const f = files(lesson());
    f['content/lessons/grammar/cat.json'] = { category_id: 'nope', lessons: [lesson()] };
    expect(buildContent(f).issues.map((i) => i.message).join()).toMatch(/unknown category/);
  });
  it('MCQ explanations must not name option letters (options are shuffled)', () => {
    const mcq = (explanation: string) => ({
      type: 'mcq',
      prompt: explanation,
      options: [
        { key: 'A', text: 'one' },
        { key: 'B', text: 'two' },
        { key: 'C', text: 'three' },
      ],
      answer: ['B'],
      explanation,
    });
    const msgs = (e: string) => buildContent(files(lesson({ questions: [...lesson().questions.slice(0, 4), mcq(e)] }))).issues.map((i) => i.message).join();
    for (const bad of ['Option B is right.', 'A is too general.', 'In C the verb is wrong.', 'A and C are facts.', 'Only B has a verb.'])
      expect(msgs(bad), bad).toMatch(/option letter/);
    for (const ok of ['A thesis gives a position.', 'The sentence with *have* is correct.', 'Use a past participle.'])
      expect(msgs(ok), ok).not.toMatch(/option letter/);
  });
  it('duplicate lesson ids are reported', () => {
    const f = { ...files(lesson()), 'content/lessons/grammar/cat2.json': { category_id: 'cat', lessons: [lesson()] } };
    expect(buildContent(f).issues.map((i) => i.message).join()).toMatch(/duplicate lesson/);
  });
});

describe('passages', () => {
  const run = (p: unknown) => {
    const { bundle, issues } = assembleBundle({ 'content/passages/x.json': p });
    return [...issues, ...checkBundle(bundle)].map((i) => i.message).join(' | ');
  };
  it('valid fixture passes', () => {
    expect(run(passageFixture())).toBe('');
  });
  it('evidence quote must really be in the cited paragraph', () => {
    const p = passageFixture();
    p.groups[0].questions[0].evidence = { paragraph: 'B', quote: 'a sentence that is not in the text' };
    expect(run(p)).toMatch(/evidence quote not found in paragraph B/);
  });
  it('word count must be 700–900', () => {
    const p = passageFixture();
    p.paragraphs = p.paragraphs.slice(0, 4).map((x) => ({ ...x, text: 'Short text with few words.' }));
    expect(run(p)).toMatch(/700–900 words/);
  });
  it('needs at least 3 question types and 13 questions', () => {
    const p = passageFixture();
    p.groups = [p.groups[0]];
    const msg = run(p);
    expect(msg).toMatch(/≥3 question types/);
    expect(msg).toMatch(/≥13 questions/);
  });
  it('completion questions need a word limit', () => {
    const p = passageFixture();
    delete (p.groups[2].questions[0] as { word_limit?: number }).word_limit;
    expect(run(p)).toMatch(/need word_limit/);
  });
  it('paragraph labels go A, B, C…', () => {
    const p = passageFixture();
    p.paragraphs[1].label = 'C';
    expect(run(p)).toMatch(/label should be B/);
  });
  it('body round-trips through body_md', () => {
    const { bundle } = assembleBundle({ 'content/passages/x.json': passageFixture() });
    const parsed = parsePassageBody(passageBody(bundle.passages[0].passage));
    expect(parsed.map((p) => p.label)).toEqual(['A', 'B', 'C', 'D', 'E']);
    expect(parsed[0].text.startsWith('A paragraph.')).toBe(true);
  });
  it('rows number questions 1..n across groups with evidence', () => {
    const { rows } = buildContent({ 'content/passages/x.json': passageFixture() });
    expect(rows.questions.map((q) => q.id)).toEqual(Array.from({ length: 13 }, (_, i) => `test-passage-q${i + 1}`));
    expect(rows.questions.every((q) => q.evidence && q.instructions)).toBe(true);
    expect(rows.questions[5].options).toHaveLength(3);
  });
});

describe('writing tasks & charts', () => {
  const t2 = { id: 't2', task: 'task2', type: 'opinion', topic: 'education', prompt: 'P', guide_lesson_id: 'g' };
  it('task2 with chart data is rejected; task1 needs chart data', () => {
    expect(writingTaskSource.safeParse(t2).success).toBe(true);
    expect(writingTaskSource.safeParse({ ...t2, task: 'task1', type: 'bar' }).success).toBe(false);
    expect(writingTaskSource.safeParse({ ...t2, type: 'bar' }).success).toBe(false);
  });
  it('chart data must be marked hypothetical', () => {
    const bar = { kind: 'bar', title: 'T', unit: '%', categories: ['a', 'b'], series: [{ name: 's', values: [1, 2] }] };
    expect(chartDataSchema.safeParse(bar).success).toBe(false);
    expect(chartDataSchema.safeParse({ ...bar, hypothetical: true }).success).toBe(true);
  });
  it('series length must match categories; pies sum to 100', () => {
    const bad = { kind: 'line', title: 'T', unit: '%', categories: ['a', 'b', 'c'], series: [{ name: 's', values: [1, 2] }], hypothetical: true };
    expect(chartDataSchema.safeParse(bad).success).toBe(false);
    const pie = { kind: 'pie', title: 'T', unit: '%', charts: [{ label: '2020', slices: [{ name: 'a', value: 60 }, { name: 'b', value: 30 }] }], hypothetical: true };
    expect(chartDataSchema.safeParse(pie).success).toBe(false);
  });
});
