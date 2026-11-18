import type { ContentRows } from '../content/bundle';
import type { Section } from '../content/schema';
import { search } from './search';
import type { ContentRepo } from './types';

export function shuffle<T>(arr: T[], random = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Content repository over in-memory rows (demo mode, tests). */
export class LocalContentRepo implements ContentRepo {
  private rows: Promise<ContentRows>;
  constructor(
    rows: ContentRows | Promise<ContentRows>,
    private random: () => number = Math.random,
  ) {
    this.rows = Promise.resolve(rows);
  }

  async categories(section?: Section) {
    const r = await this.rows;
    return r.categories.filter((c) => !section || c.section === section);
  }
  async category(id: string) {
    return (await this.rows).categories.find((c) => c.id === id) ?? null;
  }
  async lessons(categoryId: string) {
    return (await this.rows).lessons.filter((l) => l.category_id === categoryId).sort((a, b) => a.sort_order - b.sort_order);
  }
  async lesson(slug: string) {
    return (await this.rows).lessons.find((l) => l.slug === slug) ?? null;
  }
  async lessonsByIds(ids: string[]) {
    const set = new Set(ids);
    return (await this.rows).lessons.filter((l) => set.has(l.id));
  }
  async questions(filter: { lessonId: string } | { categoryId: string } | { passageId: string }) {
    const qs = (await this.rows).questions;
    const list =
      'lessonId' in filter
        ? qs.filter((q) => q.lesson_id === filter.lessonId)
        : 'categoryId' in filter
          ? qs.filter((q) => q.category_id === filter.categoryId)
          : qs.filter((q) => q.passage_id === filter.passageId);
    return list.sort((a, b) => a.sort_order - b.sort_order);
  }
  async randomQuestions(n: number) {
    const qs = (await this.rows).questions.filter((q) => q.lesson_id !== null);
    return shuffle(qs, this.random).slice(0, Math.min(Math.max(n, 1), 40));
  }
  async passages(opts?: { includeMock?: boolean }) {
    return (await this.rows).passages.filter((p) => opts?.includeMock || !p.is_mock).sort((a, b) => a.sort_order - b.sort_order);
  }
  async passage(slug: string) {
    return (await this.rows).passages.find((p) => p.slug === slug) ?? null;
  }
  async writingTasks(task?: 'task1' | 'task2') {
    return (await this.rows).writing_tasks.filter((t) => !task || t.task === task).sort((a, b) => a.sort_order - b.sort_order);
  }
  async writingTask(id: string) {
    return (await this.rows).writing_tasks.find((t) => t.id === id) ?? null;
  }
  async wordLists() {
    return (await this.rows).word_lists;
  }
  async mockTest(id?: string) {
    const m = (await this.rows).mock_tests;
    return (id ? m.find((x) => x.id === id) : m[0]) ?? null;
  }
  async search(query: string) {
    const r = await this.rows;
    return search({ categories: r.categories, lessons: r.lessons, passages: r.passages, tasks: r.writing_tasks }, query);
  }
}
