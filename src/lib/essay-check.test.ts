// @vitest-environment node
import { contentRows } from '@/test/render';
import { checkEssay } from './essay-check';

const rows = contentRows();
const task = (id: string) => rows.writing_tasks.find((t) => t.id === id)!;
const status = (checks: ReturnType<typeof checkEssay>) => Object.fromEntries(checks.map((c) => [c.id, c.status]));

describe('checkEssay', () => {
  it('every sample answer in the guides passes every check (samples are models)', () => {
    let n = 0;
    for (const l of rows.lessons)
      for (const b of l.blocks)
        if (b.type === 'sample' && b.task_id) {
          n++;
          const warns = checkEssay(b.body.replace(/\*/g, ''), task(b.task_id)).filter((c) => c.status === 'warn');
          expect(warns.map((w) => `${w.id}: ${w.details.join(', ')}`), b.task_id).toEqual([]);
        }
    expect(n).toBe(12);
  });

  it('flags the typical problems of a weak Task 2 answer', () => {
    const t2 = task('t2-free-university');
    const text = [
      'Some people believe that university education should be free for every student, with the cost paid by the government.',
      "I think it's a good idea. Kids don't have a lot of money and you really need a degree nowadays to get a job and the cost of a degree is huge and many families cannot pay for it so students take loans and loans are stressful and students worry about loans for years after they graduate from university.",
      '- free is fair\n- government has money',
    ].join('\n');
    const s = status(checkEssay(text, t2));
    expect(s).toMatchObject({
      length: 'warn',
      paragraphs: 'warn',
      notes: 'warn',
      contractions: 'warn',
      informal: 'warn',
      you: 'warn',
      longSentences: 'warn',
      linking: 'warn',
      conclusion: 'warn',
      position: 'pass',
      copied: 'warn',
    });
    const contr = checkEssay(text, t2).find((c) => c.id === 'contractions')!;
    expect(contr.details).toEqual(expect.arrayContaining(["it's", "don't"]));
    expect(contr.lesson_id).toBe('academic-style');
  });

  it('Task 1: requires an overview and no personal opinion', () => {
    const t1 = task('t1-line-transport');
    const s = status(checkEssay('The graph shows trips.\nI think cycling is great.\nCars fell.', t1));
    expect(s.overview).toBe('warn');
    expect(s.noOpinion).toBe('warn');
    expect(s).not.toHaveProperty('conclusion');
    expect(status(checkEssay('Overall, cars were used most.', t1)).overview).toBe('pass');
  });

  it('problem–solution essays do not need a personal position', () => {
    expect(status(checkEssay('Some text.', task('t2-food-waste')))).not.toHaveProperty('position');
  });

  it('repetition ignores topic words from the question and the chart', () => {
    const t1 = task('t1-table-museums');
    const text = Array.from({ length: 8 }, () => 'Museums had many visitors.').join(' ');
    const rep = checkEssay(text, t1).find((c) => c.id === 'repetition')!;
    expect(rep.status).toBe('pass');
    const other = checkEssay(Array.from({ length: 8 }, () => 'Elephants attracted crowds.').join(' '), t1).find((c) => c.id === 'repetition')!;
    expect(other.status).toBe('warn');
    expect(other.details[0]).toMatch(/^(elephants|attracted|crowds) ×8$/);
  });
});

describe('check texts', () => {
  it('every check id has a title, pass and warn text in both languages', async () => {
    const kk = (await import('@/i18n/kk.json')).default as { check: Record<string, Record<string, string>> };
    const ru = (await import('@/i18n/ru.json')).default as { check: Record<string, Record<string, string>> };
    const ids = new Set([...checkEssay('x', task('t1-line-transport')), ...checkEssay('x', task('t2-free-university'))].map((c) => c.id));
    expect(ids.size).toBe(14);
    for (const id of ids)
      for (const file of [kk, ru]) for (const k of ['title', 'pass', 'warn']) expect(file.check[id]?.[k], `${id}.${k}`).toBeTruthy();
  });
});
