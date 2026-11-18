import type { QuestionOption, QuestionRow } from '@/content/schema';
import { TFNG, YNNG, TEXT_ANSWER_TYPES } from '@/content/schema';
import { countWords, normalizeAnswer } from './text';

/*
 * Quiz engine (pure). Multiple-choice options are shuffled with a seed and re-lettered by position,
 * so the authored order (often "B") never gives the answer away; the seed makes a run reproducible.
 * Answers are stored with the ORIGINAL option key, which stays stable across shuffles.
 */

/** Deterministic PRNG from a string seed (xmur3 → mulberry32). */
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(arr: T[], rnd: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface PreparedQuestion {
  q: QuestionRow;
  /** Options as shown (keys re-lettered for shuffled MCQs). null for text answers. */
  options: QuestionOption[] | null;
  /** shown key → original key */
  toOriginal: Record<string, string>;
  isText: boolean;
}

const LETTERS = 'ABCDEFGH';

export function prepareQuestion(q: QuestionRow, rnd: () => number, shuffle: boolean): PreparedQuestion {
  if (q.type === 'tfng' || q.type === 'ynng') {
    const opts = (q.type === 'tfng' ? TFNG : YNNG).map((k) => ({ key: k, text: k }));
    return { q, options: opts, toOriginal: Object.fromEntries(opts.map((o) => [o.key, o.key])), isText: false };
  }
  if (q.options) {
    // only MCQs are shuffled: headings (i, ii…) and matching (A–G = paragraphs, people) keep their meaning
    if (q.type === 'mcq' && shuffle) {
      const mixed = shuffled(q.options, rnd);
      const options = mixed.map((o, i) => ({ key: LETTERS[i], text: o.text }));
      return { q, options, toOriginal: Object.fromEntries(mixed.map((o, i) => [LETTERS[i], o.key])), isText: false };
    }
    return { q, options: q.options, toOriginal: Object.fromEntries(q.options.map((o) => [o.key, o.key])), isText: false };
  }
  return { q, options: null, toOriginal: {}, isText: (TEXT_ANSWER_TYPES as readonly string[]).includes(q.type) };
}

export function prepareQuiz(questions: QuestionRow[], seed: string, opts: { shuffleOptions?: boolean } = {}): PreparedQuestion[] {
  const rnd = seededRandom(seed);
  return questions.map((q) => prepareQuestion(q, rnd, opts.shuffleOptions ?? true));
}

export type GradeReason = 'empty' | 'tooManyWords' | 'wrong';
export interface Grade {
  correct: boolean;
  reason?: GradeReason;
  /** answer in the stored form: original option key, or the typed text */
  stored: string;
}

const cleanText = (s: string) => normalizeAnswer(s).replace(/[.,;:!?]+$/, '');

/** `given` is the shown option key, or the typed text. */
export function grade(p: PreparedQuestion, given: string | undefined): Grade {
  const raw = (given ?? '').trim();
  if (!raw) return { correct: false, reason: 'empty', stored: '' };
  if (p.options) {
    const original = p.toOriginal[raw] ?? raw;
    const ok = p.q.answer.includes(original);
    return { correct: ok, reason: ok ? undefined : 'wrong', stored: original };
  }
  if (p.q.word_limit && countWords(raw) > p.q.word_limit) return { correct: false, reason: 'tooManyWords', stored: raw };
  const ok = p.q.answer.some((a) => cleanText(a) === cleanText(raw));
  return { correct: ok, reason: ok ? undefined : 'wrong', stored: raw };
}

/** Shown keys of the correct option(s). */
export function correctShownKeys(p: PreparedQuestion): string[] {
  return Object.entries(p.toOriginal)
    .filter(([, orig]) => p.q.answer.includes(orig))
    .map(([shown]) => shown);
}

/**
 * Approximate Academic Reading band for a raw score out of 40.
 * The official conversion varies slightly between test versions; the UI says "approximately".
 */
export function readingBand(raw: number): number {
  const table: [number, number][] = [
    [39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5],
  ];
  return table.find(([min]) => raw >= min)?.[1] ?? 0;
}
