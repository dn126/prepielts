import type { WritingTaskRow } from '@/content/schema';
import type { EssayCheck } from '@/data/schema';
import { countWords } from './text';

/*
 * Rule-based feedback on the FORM of an answer (length, paragraphs, register, cohesion…).
 * It is deliberately not a band score: ideas, grammar and vocabulary range need a human examiner.
 * Every check has an id; the UI shows localised text from `check.<id>.<status>` with `params`,
 * plus `details` (the exact words / sentences found) and a lesson to review.
 */

type Task = Pick<WritingTaskRow, 'task' | 'type' | 'prompt' | 'min_words'> & Partial<Pick<WritingTaskRow, 'chart_data'>>;

const CONTRACTION =
  /\b(?:[a-z]+n't|i'm|(?:it|that|there|what|who|he|she|let)'s|(?:you|we|they)'re|(?:i|you|we|they)'ve|(?:i|you|we|they|it|he|she|there)'ll|(?:i|you|we|they|he|she)'d)\b/gi;
const INFORMAL = ['kids', 'a lot of', 'lots of', 'stuff', 'gonna', 'wanna', 'okay', 'ok', 'awesome', 'totally', 'guys', 'a bit', 'pretty much', 'really', 'maybe', 'anyway'];
const LINKERS = [
  'however', 'moreover', 'furthermore', 'in addition', 'therefore', 'as a result', 'consequently', 'for example',
  'for instance', 'such as', 'although', 'whereas', 'on the other hand', 'in contrast', 'firstly', 'secondly',
  'finally', 'overall', 'in conclusion', 'despite', 'because', 'thus', 'similarly', 'nevertheless', 'meanwhile', 'while',
  // typical of Task 1 reports
  'first', 'next', 'then', 'after that', 'after which', 'by contrast', 'in comparison', 'turning to', 'respectively', 'as for',
];
const STOP = new Set(
  'about above after again against among because before being below between could during every found other people their there these those through under until where which while would should might shall cannot about also into than then them they this that with from have more most some such very what when your been were will make made many much only over same each both just like well even still'.split(' '),
);
const OVERVIEW = /\b(overall|in general|generally|it is clear that|it is evident that|in summary|to summarise|to summarize)\b/i;
const OPINION = /\b(i think|i believe|in my opinion|in my view|i feel|i agree|i disagree|i am convinced|from my perspective|this essay will argue)\b/gi;
const CONCLUSION = /\b(in conclusion|to conclude|to sum up|in summary|overall|on balance)\b/i;
const NOTE_LINE = /^\s*(?:[-*•–]|\d+[.)])\s+/;

const LONG_SENTENCE = 40;
const COPY_RUN = 8;

const norm = (s: string) => s.replace(/[’‘]/g, "'").toLowerCase();
const words = (s: string) => norm(s).match(/[a-z][a-z'-]*/g) ?? [];
export const paragraphsOf = (s: string) => s.split(/\n+/).map((p) => p.trim()).filter(Boolean);
const sentencesOf = (s: string) =>
  s
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((x) => x.trim())
    .filter(Boolean);
const unique = <T,>(a: T[]) => [...new Set(a)];
const snippet = (s: string, n = 7) => {
  const w = s.split(/\s+/);
  return w.length > n ? `${w.slice(0, n).join(' ')} …` : s;
};
const findPhrases = (text: string, list: string[]) => list.filter((p) => new RegExp(`\\b${p.replace(/ /g, '\\s+')}\\b`, 'i').test(text));

export function checkEssay(text: string, task: Task): EssayCheck[] {
  const t = norm(text);
  const wc = countWords(text);
  const lines = paragraphsOf(text);
  const notes = lines.filter((p) => NOTE_LINE.test(p));
  // list items are notes, not paragraphs
  const paras = lines.filter((p) => !NOTE_LINE.test(p));
  const out: EssayCheck[] = [];
  const add = (id: string, pass: boolean, params: EssayCheck['params'] = {}, details: string[] = [], lesson_id?: string) =>
    out.push({ id, status: pass ? 'pass' : 'warn', params, details, ...(lesson_id ? { lesson_id } : {}) });
  const isT1 = task.task === 'task1';

  // 1. length
  add('length', wc >= task.min_words, { count: wc, min: task.min_words }, [], 'writing-test-overview');

  // 2. paragraphs
  const minParas = isT1 ? 3 : 4;
  add('paragraphs', paras.length >= minParas, { count: paras.length, min: minParas }, [], 'planning-paragraphs');

  // 3. note form (bullets, numbered lists)
  add('notes', notes.length === 0, { count: notes.length }, notes.slice(0, 3).map((n) => snippet(n)), 'writing-test-overview');

  // 4. contractions
  const contr = unique((t.match(CONTRACTION) ?? []).map((x) => x.toLowerCase()));
  add('contractions', contr.length === 0, { count: contr.length }, contr.slice(0, 6), 'academic-style');

  // 5. informal words
  const informal = findPhrases(t, INFORMAL);
  add('informal', informal.length === 0, { count: informal.length }, informal, 'academic-style');

  // 6. addressing the reader
  const you = (t.match(/\byou(?:r|rs|rself)?\b/g) ?? []).length;
  add('you', you === 0, { count: you }, [], 'academic-style');

  // 7. repeated content words (topic words from the question and labels from the chart are expected to repeat)
  const stem = (w: string) => w.replace(/(?:es|s)$/, '');
  const promptWords = new Set([...words(task.prompt), ...(task.chart_data ? words(JSON.stringify(task.chart_data)) : [])].map(stem));
  const freq = new Map<string, number>();
  for (const w of words(text)) if (w.length >= 5 && !STOP.has(w) && !promptWords.has(stem(w))) freq.set(w, (freq.get(w) ?? 0) + 1);
  const limit = Math.max(4, Math.ceil(wc / 50));
  const repeated = [...freq].filter(([, n]) => n > limit).sort((a, b) => b[1] - a[1]).slice(0, 3);
  add('repetition', repeated.length === 0, { count: repeated.length, limit }, repeated.map(([w, n]) => `${w} ×${n}`), 'cohesion-substitution');

  // 8. very long sentences
  const long = sentencesOf(text).filter((s) => countWords(s) > LONG_SENTENCE);
  add('longSentences', long.length === 0, { count: long.length, max: LONG_SENTENCE }, long.slice(0, 3).map((s) => snippet(s)), 'run-on-sentences');

  // 9. variety of linking words
  const linkers = findPhrases(t, LINKERS);
  const minLinkers = isT1 ? 3 : 4;
  add('linking', linkers.length >= minLinkers, { count: linkers.length, min: minLinkers }, linkers, 'linking-addition-contrast');

  if (isT1) {
    // 10. overview
    const m = text.match(OVERVIEW);
    add('overview', !!m, {}, m ? [m[0]] : [], 'task1-overview');
    // 11. no personal opinion in a report
    const op = unique((text.match(OPINION) ?? []).map((x) => x.toLowerCase()));
    add('noOpinion', op.length === 0, { count: op.length }, op, 'task1-overview');
  } else {
    // 10. conclusion paragraph
    const last = paras.at(-1) ?? '';
    add('conclusion', paras.length >= 2 && CONCLUSION.test(last), {}, [], 'task2-introductions-conclusions');
    // 11. clear position (not required in problem–solution essays)
    if (task.type !== 'problem_solution') {
      const op = unique((text.match(OPINION) ?? []).map((x) => x.toLowerCase()));
      add('position', op.length > 0, {}, op.slice(0, 3), 'task2-opinion');
    }
  }

  // 12. long runs copied from the question
  const pw = words(task.prompt);
  const tw = ` ${words(text).join(' ')} `;
  const copied: string[] = [];
  for (let i = 0; i + COPY_RUN <= pw.length; i++) {
    const run = pw.slice(i, i + COPY_RUN).join(' ');
    if (tw.includes(` ${run} `) && !copied.some((c) => c.includes(run.split(' ').slice(0, 4).join(' ')))) copied.push(run);
  }
  add('copied', copied.length === 0, { count: copied.length, n: COPY_RUN }, copied.slice(0, 2).map((c) => `${c} …`), 'paraphrasing-the-task');

  return out;
}
