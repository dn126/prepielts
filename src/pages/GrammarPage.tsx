import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { CardLink } from '@/components/ui/Display';
import { CategoryIcon } from '@/components/CategoryIcon';
import { useCategoryTitle, useSectionLessons } from '@/data/hooks';
import { links } from '@/data/links';
import { LoadError, PageLoading } from './states';
import { MemeCard } from '@/components/retro/RetroBits';

/** Grammar: all topics as cards. */
export default function GrammarPage() {
  const { t } = useTranslation();
  const q = useSectionLessons('grammar');
  const catTitle = useCategoryTitle();

  return (
    <>
      <PageHeader title={t('grammar.title')} subtitle={t('grammar.subtitle')} />
      {q.isPending ? (
        <PageLoading />
      ) : q.isError ? (
        <LoadError onRetry={() => q.refetch()} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {q.data.categories.map((c) => (
            <li key={c.id}>
              <CardLink
                to={links.grammarCategory(c)}
                icon={<CategoryIcon name={c.icon} />}
                title={catTitle(c)}
                description={<span lang="en">{c.title}</span>}
                meta={t('common.lessonsCount', { count: q.data.lessons.get(c.id)?.length ?? 0 })}
                className="h-full"
              />
            </li>
          ))}
        </ul>
      )}
      <MemeCard headingLevel="h2" className="card mt-6 bg-surface-2 p-3" />
    </>
  );
}
