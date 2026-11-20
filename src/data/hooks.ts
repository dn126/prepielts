import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { CategoryRow, Section } from '../content/schema';
import { useData } from './DataProvider';
import type { EssayInput, NewAttempt, ProfilePatch } from './schema';

/*
 * TanStack Query hooks over useData(). Content keys start with 'content' (cached for the
 * session), user keys with 'user' (DataProvider invalidates them on sign-in / sign-out).
 */

export function useCategories(section?: Section) {
  const { content } = useData();
  return useQuery({ queryKey: ['content', 'categories', section ?? 'all'], queryFn: () => content.categories(section) });
}

export function useLessons(categoryId: string | undefined) {
  const { content } = useData();
  return useQuery({
    queryKey: ['content', 'lessons', categoryId],
    queryFn: () => content.lessons(categoryId!),
    enabled: !!categoryId,
  });
}

/** Lessons of every category in a section, as a map categoryId → lessons. */
export function useSectionLessons(section: Section) {
  const { content } = useData();
  return useQuery({
    queryKey: ['content', 'section-lessons', section],
    queryFn: async () => {
      const cats = await content.categories(section);
      const lists = await Promise.all(cats.map((c) => content.lessons(c.id)));
      return { categories: cats, lessons: new Map(cats.map((c, i) => [c.id, lists[i]])) };
    },
  });
}

export function useWordLists() {
  const { content } = useData();
  return useQuery({ queryKey: ['content', 'word-lists'], queryFn: () => content.wordLists() });
}

export function useLesson(slug: string | undefined) {
  const { content } = useData();
  return useQuery({ queryKey: ['content', 'lesson', slug], queryFn: () => content.lesson(slug!), enabled: !!slug });
}

export function useLessonsByIds(ids: string[]) {
  const { content } = useData();
  return useQuery({ queryKey: ['content', 'lessons-by-ids', ids], queryFn: () => content.lessonsByIds(ids) });
}

export function useLessonQuestions(lessonId: string | undefined) {
  const { content } = useData();
  return useQuery({
    queryKey: ['content', 'questions', 'lesson', lessonId],
    queryFn: () => content.questions({ lessonId: lessonId! }),
    enabled: !!lessonId,
  });
}

export function useWritingTasks(task?: 'task1' | 'task2') {
  const { content } = useData();
  return useQuery({ queryKey: ['content', 'writing-tasks', task ?? 'all'], queryFn: () => content.writingTasks(task) });
}

export function useWritingTask(id: string | undefined) {
  const { content } = useData();
  return useQuery({ queryKey: ['content', 'writing-task', id], queryFn: () => content.writingTask(id!), enabled: !!id });
}

export function usePassages() {
  const { content } = useData();
  return useQuery({ queryKey: ['content', 'passages'], queryFn: () => content.passages() });
}

export function useMockTest() {
  const { content } = useData();
  return useQuery({ queryKey: ['content', 'mock-test'], queryFn: () => content.mockTest() });
}

function useUserKey() {
  const { user } = useData();
  return user?.id ?? 'guest';
}

export function useFavorites() {
  const { repo } = useData();
  const key = useUserKey();
  return useQuery({ queryKey: ['user', key, 'favorites'], queryFn: () => repo.favorites() });
}

/** Optimistic ♡ toggle. */
export function useToggleFavorite() {
  const { repo } = useData();
  const key = useUserKey();
  const qc = useQueryClient();
  const queryKey = ['user', key, 'favorites'];
  return useMutation({
    mutationFn: ({ lessonId, on }: { lessonId: string; on: boolean }) => repo.setFavorite(lessonId, on),
    onMutate: async ({ lessonId, on }) => {
      await qc.cancelQueries({ queryKey });
      const prev = qc.getQueryData<{ lesson_id: string; created_at: string }[]>(queryKey);
      qc.setQueryData(queryKey, (old: typeof prev = []) =>
        on ? [...old.filter((f) => f.lesson_id !== lessonId), { lesson_id: lessonId, created_at: new Date().toISOString() }] : old.filter((f) => f.lesson_id !== lessonId),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(queryKey, ctx?.prev),
    onSettled: () => qc.invalidateQueries({ queryKey }),
  });
}

/** Category title in the current UI language. */
export function useCategoryTitle() {
  const { i18n } = useTranslation();
  return (c: Pick<CategoryRow, 'title_kk' | 'title_ru'>) => (i18n.language === 'ru' ? c.title_ru : c.title_kk);
}

export function useProfile() {
  const { repo } = useData();
  const key = useUserKey();
  return useQuery({ queryKey: ['user', key, 'profile'], queryFn: () => repo.getProfile() });
}

export function useUpdateProfile() {
  const { repo } = useData();
  const key = useUserKey();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: ProfilePatch) => repo.updateProfile(patch),
    onSuccess: (p) => qc.setQueryData(['user', key, 'profile'], p),
  });
}

export function useSearch(query: string) {
  const { content } = useData();
  const q = query.trim();
  return useQuery({ queryKey: ['content', 'search', q], queryFn: () => content.search(q), enabled: q.length >= 2 });
}

export function useEssays() {
  const { repo } = useData();
  const key = useUserKey();
  return useQuery({ queryKey: ['user', key, 'essays'], queryFn: () => repo.essays() });
}

export function useEssay(id: string | undefined) {
  const { repo } = useData();
  const key = useUserKey();
  return useQuery({ queryKey: ['user', key, 'essay', id], queryFn: () => repo.essay(id!), enabled: !!id });
}

/** Saves an essay and refreshes the essay list / item caches. */
export function useSaveEssay() {
  const { repo } = useData();
  const key = useUserKey();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (e: EssayInput) => repo.saveEssay(e),
    onSuccess: (saved) => {
      qc.setQueryData(['user', key, 'essay', saved.id], saved);
      void qc.invalidateQueries({ queryKey: ['user', key, 'essays'] });
    },
  });
}

export function useDeleteEssay() {
  const { repo } = useData();
  const key = useUserKey();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repo.deleteEssay(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['user', key, 'essays'] }),
  });
}

export function useCategoryQuestions(categoryId: string | undefined) {
  const { content } = useData();
  return useQuery({
    queryKey: ['content', 'questions', 'category', categoryId],
    queryFn: () => content.questions({ categoryId: categoryId! }),
    enabled: !!categoryId,
  });
}

/** A new random set on every mount (not cached between visits). */
export function useRandomQuestions(n: number, nonce: string) {
  const { content } = useData();
  return useQuery({ queryKey: ['content', 'random', n, nonce], queryFn: () => content.randomQuestions(n), staleTime: Infinity, gcTime: 0 });
}

export function usePassage(slug: string | undefined) {
  const { content } = useData();
  return useQuery({ queryKey: ['content', 'passage', slug], queryFn: () => content.passage(slug!), enabled: !!slug });
}

export function usePassageQuestions(passageId: string | undefined) {
  const { content } = useData();
  return useQuery({
    queryKey: ['content', 'questions', 'passage', passageId],
    queryFn: () => content.questions({ passageId: passageId! }),
    enabled: !!passageId,
  });
}

export function useAttempts() {
  const { repo } = useData();
  const key = useUserKey();
  return useQuery({ queryKey: ['user', key, 'attempts'], queryFn: () => repo.attempts() });
}

export function useAddAttempt() {
  const { repo } = useData();
  const key = useUserKey();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (a: NewAttempt) => repo.addAttempt(a),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['user', key, 'attempts'] }),
  });
}
