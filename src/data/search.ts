import type { CategoryRow, LessonRow, PassageRow, WritingTaskRow } from '../content/schema';
import { links } from './links';
import type { SearchHit } from './types';

export interface SearchIndexInput {
  categories: CategoryRow[];
  lessons: Pick<LessonRow, 'id' | 'slug' | 'title' | 'summary_kk' | 'category_id' | 'level'>[];
  passages: Pick<PassageRow, 'id' | 'slug' | 'title' | 'topic' | 'is_mock'>[];
  tasks: Pick<WritingTaskRow, 'id' | 'task' | 'type' | 'topic' | 'prompt'>[];
}

export function normalizeSearch(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Simple ranked search: every query word must appear somewhere;
 * matches in the title weigh more than in the description.
 */
export function search(index: SearchIndexInput, query: string, limit = 30): SearchHit[] {
  const words = normalizeSearch(query).split(' ').filter((w) => w.length > 0);
  if (!words.length) return [];
  const cats = new Map(index.categories.map((c) => [c.id, c]));

  const score = (title: string, rest: string): number => {
    const t = normalizeSearch(title);
    const r = normalizeSearch(rest);
    let s = 0;
    for (const w of words) {
      if (t.includes(w)) s += t.startsWith(w) ? 5 : t.includes(` ${w}`) ? 4 : 3;
      else if (r.includes(w)) s += 1;
      else return 0;
    }
    return s;
  };

  const hits: SearchHit[] = [];
  for (const l of index.lessons) {
    const c = cats.get(l.category_id);
    if (!c) continue;
    const s = score(l.title, `${c.title} ${c.title_kk} ${l.summary_kk} ${l.level}`);
    if (s) hits.push({ kind: 'lesson', section: c.section, id: l.id, title: l.title, subtitle: c.title_kk, href: links.lesson(l, c), score: s, categoryId: c.id });
  }
  for (const p of index.passages) {
    if (p.is_mock) continue;
    const s = score(p.title, `${p.topic} reading passage`);
    if (s) hits.push({ kind: 'passage', section: 'reading', id: p.id, title: p.title, subtitle: p.topic, href: links.passage(p.slug), score: s });
  }
  for (const t of index.tasks) {
    const s = score(t.prompt.slice(0, 120), `${t.topic} ${t.type} ${t.task} writing`);
    if (s)
      hits.push({
        kind: 'task',
        section: 'writing',
        id: t.id,
        title: t.prompt.length > 90 ? `${t.prompt.slice(0, 90).trimEnd()}…` : t.prompt,
        subtitle: `${t.task === 'task1' ? 'Task 1' : 'Task 2'} · ${t.topic}`,
        href: links.writingTask(t.id),
        score: s,
      });
  }
  return hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, limit);
}
