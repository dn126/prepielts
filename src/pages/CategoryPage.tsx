import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ListChecks } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { PageHeader } from '@/components/layout/PageHeader';
import { LessonList } from '@/components/lesson/LessonList';
import { useCategories, useCategoryTitle, useLessons } from '@/data/hooks';
import { NotFoundPage } from './StatusPages';
import { LoadError, PageLoading } from './states';

/** Grammar topic: list of its lessons. */
export default function CategoryPage() {
  const { t } = useTranslation();
  const { categorySlug } = useParams();
  const cats = useCategories('grammar');
  const category = cats.data?.find((c) => c.slug === categorySlug);
  const lessons = useLessons(category?.id);
  const catTitle = useCategoryTitle();

  if (cats.isPending || (category && lessons.isPending)) return <PageLoading />;
  if (cats.isError || lessons.isError) return <LoadError onRetry={() => (cats.isError ? cats.refetch() : lessons.refetch())} />;
  if (!category) return <NotFoundPage />;

  return (
    <>
      <PageHeader
        back="/grammar"
        title={catTitle(category)}
        subtitle={
          <>
            <span lang="en">{category.title}</span> · {t('common.lessonsCount', { count: lessons.data?.length ?? 0 })}
          </>
        }
      />
      <LessonList lessons={lessons.data ?? []} category={category} />
      <ButtonLink to={`/quiz/category/${category.id}`} variant="secondary" size="lg" className="mt-5" leftIcon={<ListChecks aria-hidden className="size-5" />}>
        {t('quiz.topicTest')}
      </ButtonLink>
    </>
  );
}
