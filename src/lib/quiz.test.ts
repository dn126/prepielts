// @vitest-environment node
import type { QuestionRow } from '@/content/schema';
import { contentRows } from '@/test/render';
import { correctShownKeys, grade, prepareQuestion, prepareQuiz, readingBand, seededRandom } from './quiz';

const base: QuestionRow = {
  id: 'x-q1',
  lesson_id: 'x',
  category_id: 'c',
  passage_id: null,
  type: 'mcq',
  prompt: 'Pick one',
  options: [
    { key: 'A', text: 'alpha' },
    { key: 'B', text: 'beta' },
    { key: 'C', text: 'gamma' },
    { key: 'D', text: 'delta' },
  ],
  answer: ['B'],
  word_limit: null,
  explanation: 'Because beta.',
  evidence: null,
  group_key: null,
  instructions: null,
  sort_order: 0,
};

describe('seededRandom', () => {
  it('is deterministic per seed and differs between seeds', () => {
    const a = seededRandom('s1');
    const b = seededRandom('s1');
    const c = seededRandom('s2');
    const xs = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(xs);
    expect([c(), c(), c()]).not.toEqual(xs);
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
  });
});

describe('MCQ shuffling', () => {
  it('re-letters options by position and keeps the right answer correct', () => {
    for (let s = 0; s < 30; s++) {
      const p = prepareQuestion(base, seededRandom(`seed-${s}`), true);
      expect(p.options!.map((o) => o.key)).toEqual(['A', 'B', 'C', 'D']);
      expect(p.options!.map((o) => o.text).sort()).toEqual(['alpha', 'beta', 'delta', 'gamma']);
      const [shown] = correctShownKeys(p);
      expect(p.options!.find((o) => o.key === shown)!.text).toBe('beta');
      expect(grade(p, shown)).toEqual({ correct: true, reason: undefined, stored: 'B' });
    }
  });

  it('spreads authored "B" answers over all positions', () => {
    const counts: Record<string, number> = {};
    for (let s = 0; s < 400; s++) {
      const [shown] = correctShownKeys(prepareQuestion(base, seededRandom(`n${s}`), true));
      counts[shown] = (counts[shown] ?? 0) + 1;
    }
    for (const k of ['A', 'B', 'C', 'D']) expect(counts[k], k).toBeGreaterThan(60);
  });

  it('same seed → same order (a run can be reproduced)', () => {
    const qs = contentRows().questions.filter((q) => q.type === 'mcq').slice(0, 20);
    const order = (seed: string) => prepareQuiz(qs, seed).map((p) => p.options!.map((o) => o.text).join('|'));
    expect(order('abc')).toEqual(order('abc'));
    expect(order('abc')).not.toEqual(order('xyz'));
  });

  it('headings and matching keep their keys; TFNG gets fixed options', () => {
    const headings = { ...base, type: 'headings' as const, options: [{ key: 'i', text: 'one' }, { key: 'ii', text: 'two' }], answer: ['ii'] };
    expect(prepareQuestion(headings, seededRandom('a'), true).options!.map((o) => o.key)).toEqual(['i', 'ii']);
    const tf = prepareQuestion({ ...base, type: 'tfng', options: null, answer: ['NOT GIVEN'] }, seededRandom('a'), true);
    expect(tf.options!.map((o) => o.key)).toEqual(['TRUE', 'FALSE', 'NOT GIVEN']);
    expect(grade(tf, 'NOT GIVEN').correct).toBe(true);
    expect(grade(tf, 'FALSE').correct).toBe(false);
  });
});

describe('text answers', () => {
  const gap: QuestionRow = { ...base, type: 'sentence_completion', options: null, answer: ['remarkably strong', 'strong'], word_limit: 2 };
  const p = prepareQuestion(gap, seededRandom('a'), true);
  it('ignores case, spaces and final punctuation', () => {
    expect(grade(p, '  Remarkably   STRONG. ').correct).toBe(true);
    expect(grade(p, 'strong').correct).toBe(true);
  });
  it('over the word limit is wrong even if it contains the answer', () => {
    expect(grade(p, 'very remarkably strong')).toMatchObject({ correct: false, reason: 'tooManyWords' });
  });
  it('empty is reported separately', () => {
    expect(grade(p, '   ')).toMatchObject({ correct: false, reason: 'empty' });
    expect(grade(p, 'weak')).toMatchObject({ correct: false, reason: 'wrong' });
  });
  it('every authored answer in the content is accepted by the grader', () => {
    for (const q of contentRows().questions) {
      const pq = prepareQuestion(q, seededRandom(q.id), true);
      const given = pq.options ? correctShownKeys(pq)[0] : q.answer[0];
      expect(grade(pq, given).correct, q.id).toBe(true);
    }
  });
});

describe('readingBand', () => {
  it('maps raw scores to approximate bands', () => {
    expect(readingBand(40)).toBe(9);
    expect(readingBand(30)).toBe(7);
    expect(readingBand(29)).toBe(6.5);
    expect(readingBand(23)).toBe(6);
    expect(readingBand(15)).toBe(5);
    expect(readingBand(0)).toBe(0);
  });
});
