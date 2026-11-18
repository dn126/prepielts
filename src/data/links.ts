import type { CategoryRow, LessonRow } from '../content/schema';

/** Canonical URLs — one place, so routes and search results never drift apart. */
export const links = {
  grammarCategory: (c: Pick<CategoryRow, 'slug'>) => `/grammar/${c.slug}`,
  lesson: (l: Pick<LessonRow, 'slug'>, c: Pick<CategoryRow, 'slug' | 'section'>) =>
    c.section === 'grammar' ? `/grammar/${c.slug}/${l.slug}` : `/${c.section}/guides/${l.slug}`,
  passage: (slug: string) => `/reading/passages/${slug}`,
  writingTask: (id: string) => `/writing/tasks/${id}`,
  essay: (id: string) => `/writing/essays/${id}`,
};

/** Only same-site paths are allowed as ?next= after sign-in (no open redirects, no loops back to /auth). */
export function safeNext(next: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') && !next.startsWith('/auth/') ? next : '/profile';
}
