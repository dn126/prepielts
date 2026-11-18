import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';
import type {
  CategoryRow,
  LessonRow,
  MockTestRow,
  PassageRow,
  QuestionRow,
  Section,
  WordListRow,
  WritingTaskRow,
} from '../content/schema';
import { search, type SearchIndexInput } from './search';
import { DataError, type ContentRepo } from './types';

export function unwrap<T>(res: { data: T | null; error: PostgrestError | null }): T {
  if (res.error) {
    const offline = /fetch|network/i.test(res.error.message);
    throw new DataError(res.error.message, offline);
  }
  return res.data as T;
}

/** Content from Supabase tables (RLS: readable by anon and authenticated). */
export class SupabaseContentRepo implements ContentRepo {
  private index: Promise<SearchIndexInput> | null = null;
  constructor(private db: SupabaseClient) {}

  async categories(section?: Section) {
    let q = this.db.from('categories').select('*').order('sort_order');
    if (section) q = q.eq('section', section);
    return unwrap<CategoryRow[]>(await q);
  }
  async category(id: string) {
    return unwrap<CategoryRow | null>(await this.db.from('categories').select('*').eq('id', id).maybeSingle());
  }
  async lessons(categoryId: string) {
    return unwrap<LessonRow[]>(await this.db.from('lessons').select('*').eq('category_id', categoryId).order('sort_order'));
  }
  async lesson(slug: string) {
    return unwrap<LessonRow | null>(await this.db.from('lessons').select('*').eq('slug', slug).maybeSingle());
  }
  async lessonsByIds(ids: string[]) {
    if (!ids.length) return [];
    return unwrap<LessonRow[]>(await this.db.from('lessons').select('*').in('id', ids));
  }
  async questions(filter: { lessonId: string } | { categoryId: string } | { passageId: string }) {
    const [col, val] =
      'lessonId' in filter
        ? ['lesson_id', filter.lessonId]
        : 'categoryId' in filter
          ? ['category_id', filter.categoryId]
          : ['passage_id', filter.passageId];
    return unwrap<QuestionRow[]>(await this.db.from('questions').select('*').eq(col, val).order('sort_order'));
  }
  async randomQuestions(n: number) {
    return unwrap<QuestionRow[]>(await this.db.rpc('random_questions', { n }));
  }
  async passages(opts?: { includeMock?: boolean }) {
    let q = this.db.from('passages').select('*').order('sort_order');
    if (!opts?.includeMock) q = q.eq('is_mock', false);
    return unwrap<PassageRow[]>(await q);
  }
  async passage(slug: string) {
    return unwrap<PassageRow | null>(await this.db.from('passages').select('*').eq('slug', slug).maybeSingle());
  }
  async writingTasks(task?: 'task1' | 'task2') {
    let q = this.db.from('writing_tasks').select('*').order('sort_order');
    if (task) q = q.eq('task', task);
    return unwrap<WritingTaskRow[]>(await q);
  }
  async writingTask(id: string) {
    return unwrap<WritingTaskRow | null>(await this.db.from('writing_tasks').select('*').eq('id', id).maybeSingle());
  }
  async wordLists() {
    return unwrap<WordListRow[]>(await this.db.from('word_lists').select('*'));
  }
  async mockTest(id?: string) {
    let q = this.db.from('mock_tests').select('*');
    if (id) q = q.eq('id', id);
    const rows = unwrap<MockTestRow[]>(await q.limit(1));
    return rows[0] ?? null;
  }
  async search(query: string) {
    this.index ??= (async () => {
      const [categories, lessons, passages, tasks] = await Promise.all([
        this.categories(),
        this.db.from('lessons').select('id, slug, title, summary_kk, category_id, level').then(unwrap),
        this.db.from('passages').select('id, slug, title, topic, is_mock').then(unwrap),
        this.db.from('writing_tasks').select('id, task, type, topic, prompt').then(unwrap),
      ]);
      return { categories, lessons, passages, tasks } as SearchIndexInput;
    })().catch((e) => {
      this.index = null;
      throw e;
    });
    return search(await this.index, query);
  }
}
