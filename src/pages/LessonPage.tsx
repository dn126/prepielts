import { Link, useParams } from 'react-router';
import { ArrowLeft, ArrowRight, ListChecks, Play } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { useTranslation } from 'react-i18next';
import { blockText } from '@/content/blocks';
import type { Section } from '@/content/schema';
import { PageHeader } from '@/components/layout/PageHeader';
import { LessonBlocks } from '@/components/lesson/LessonBlocks';
import { ListenButton } from '@/components/lesson/ListenButton';
import { FavoriteToggle } from '@/components/ui/Choice';
import { Badge, LevelBadge } from '@/components/ui/Display';
import { useCategories, useCategoryTitle, useFavorites, useLesson, useLessonQuestions, useLessons, useToggleFavorite } from '@/data/hooks';
import { links } from '@/data/links';
import { NotFoundPage } from './StatusPages';
import { LoadError, PageLoading } from './states';

/**
 * One lesson. Grammar: /grammar/:categorySlug/:lessonSlug; guides: /writing/guides/:lessonSlug, /reading/guides/:lessonSlug.
 */
export default function LessonPage({ section }: { section: Section }) {
  const { t } = useTranslation();
  const { categorySlug, lessonSlug } = useParams();
  const lessonQ = useLesson(lessonSlug);
  const cats = useCategories(section);
  const lesson = lessonQ.data;
  const category = lesson ? cats.data?.find((c) => c.id === lesson.category_id) : undefined;
  const siblings = useLessons(category?.id);
  const questions = useLessonQuestions(lesson?.id);
  const favs = useFavorites();
  const toggleFav = useToggleFavorite();
  const catTitle = useCategoryTitle();

  if (lessonQ.isPending || cats.isPending) return <PageLoading />;
  if (lessonQ.isError || cats.isError) return <LoadError onRetry={() => (lessonQ.isError ? lessonQ.refetch() : cats.refetch())} />;
  if (!lesson || !category || (section === 'grammar' && category.slug !== categorySlug)) return <NotFoundPage />;

  const isFav = (favs.data ?? []).some((f) => f.lesson_id === lesson.id);
  const backTo = section === 'grammar' ? links.grammarCategory(category) : `/${section}`;
  const list = siblings.data ?? [];
  const idx = list.findIndex((l) => l.id === lesson.id);
  const prev = idx > 0 ? list[idx - 1] : undefined;
  const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : undefined;
  const nQuestions = questions.data?.length ?? 0;
  const ttsText = [lesson.title, ...lesson.blocks.map(blockText)].filter(Boolean).join('.\n\n');

  return (
    <article>
      <PageHeader
        back={backTo}
        title={<span lang="en">{lesson.title}</span>}
        subtitle={catTitle(category)}
        actions={
          <FavoriteToggle
            pressed={isFav}
            label={t('common.favoriteAdd', { title: lesson.title })}
            onToggle={() => toggleFav.mutate({ lessonId: lesson.id, on: !isFav })}
          />
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <LevelBadge level={lesson.level} />
        <Badge>{t('common.minutes', { count: lesson.read_minutes })}</Badge>
        {nQuestions > 0 && <Badge>{t('common.questionsCount', { count: nQuestions })}</Badge>}
        <ListenButton text={ttsText} className="ml-auto" />
      </div>

      <section aria-labelledby="lesson-summary" className="mb-6 rounded-2xl border border-border bg-surface p-4">
        <h2 id="lesson-summary" className="mb-1 text-sm font-bold text-text-2">
          {t('lesson.summary')}
        </h2>
        <p lang="kk">{lesson.summary_kk}</p>
      </section>

      <h2 className="sr-only">{t('lesson.content')}</h2>
      <LessonBlocks blocks={lesson.blocks} />

      {nQuestions > 0 && (
        <section aria-labelledby="lesson-check" className="card mt-6 flex items-start gap-4 p-4">
          <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success">
            <ListChecks className="size-6" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 id="lesson-check" className="text-lg font-bold">
              {t('common.selfCheck')}
            </h2>
            <p className="text-text-2">{t('common.questionsCount', { count: nQuestions })}</p>
            <ButtonLink to={`/quiz/lesson/${lesson.id}`} className="mt-2 self-start" leftIcon={<Play aria-hidden className="size-5" />}>
              {t('common.start')}
            </ButtonLink>
          </div>
        </section>
      )}

      {(prev || next) && (
        <nav aria-label={t('lesson.pager')} className="mt-6 grid gap-3 sm:grid-cols-2">
          {prev ? (
            <Link to={links.lesson(prev, category)} className="card flex min-h-16 items-center gap-3 p-4 text-text no-underline hover:border-primary">
              <ArrowLeft aria-hidden className="size-5 shrink-0 text-link" />
              <span className="flex min-w-0 flex-col">
                <span className="text-sm text-text-2">{t('lesson.prev')}</span>
                <span lang="en" className="font-semibold">
                  {prev.title}
                </span>
              </span>
            </Link>
          ) : (
            <span className="hidden sm:block" />
          )}
          {next && (
            <Link
              to={links.lesson(next, category)}
              className="card flex min-h-16 items-center justify-end gap-3 p-4 text-right text-text no-underline hover:border-primary"
            >
              <span className="flex min-w-0 flex-col">
                <span className="text-sm text-text-2">{t('lesson.next')}</span>
                <span lang="en" className="font-semibold">
                  {next.title}
                </span>
              </span>
              <ArrowRight aria-hidden className="size-5 shrink-0 text-link" />
            </Link>
          )}
        </nav>
      )}
    </article>
  );
}
