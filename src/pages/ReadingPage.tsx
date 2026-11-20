import { ClipboardList } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MOCK_QUESTIONS } from '@/content/bundle';
import { PageHeader } from '@/components/layout/PageHeader';
import { CardLink, LevelBadge, ListItem, SectionTitle } from '@/components/ui/Display';
import { CategoryIcon } from '@/components/CategoryIcon';
import { LessonList } from '@/components/lesson/LessonList';
import { useCategoryTitle, useMockTest, usePassages, useSectionLessons } from '@/data/hooks';
import { links } from '@/data/links';
import { LoadError, PageLoading } from './states';
import { MemeCard } from '@/components/retro/RetroBits';

/** Reading hub: mock test, practice passages, guides. */
export default function ReadingPage() {
  const { t } = useTranslation();
  const guides = useSectionLessons('reading');
  const passages = usePassages();
  const mock = useMockTest();
  const catTitle = useCategoryTitle();

  const body = () => {
    if (guides.isPending || passages.isPending) return <PageLoading />;
    if (guides.isError || passages.isError) return <LoadError onRetry={() => (guides.isError ? guides.refetch() : passages.refetch())} />;
    return (
      <div className="flex flex-col gap-8">
        {mock.data && (
          <CardLink
            to="/reading/mock"
            icon={<ClipboardList />}
            title={<span lang="en">{mock.data.title}</span>}
            description={t('home.mockText')}
            meta={`${t('common.questionsCount', { count: MOCK_QUESTIONS })} · ${t('common.minutes', { count: mock.data.minutes })}`}
          />
        )}
        <section aria-labelledby="reading-passages">
          <SectionTitle id="reading-passages">{t('reading.passages')}</SectionTitle>
          <p className="mb-3 text-text-2">{t('reading.passagesText')}</p>
          <ul className="card p-1">
            {passages.data.map((p) => (
              <ListItem
                key={p.id}
                to={links.passage(p.slug)}
                leading={<CategoryIcon name="scan-search" />}
                title={<span lang="en">{p.title}</span>}
                subtitle={`${t('form.words', { count: p.word_count })} · ${t('common.minutes', { count: p.minutes })}`}
                badge={<LevelBadge level={p.level} />}
              />
            ))}
          </ul>
        </section>
        <section aria-labelledby="reading-guides">
          <SectionTitle id="reading-guides">{t('reading.guides')}</SectionTitle>
          <div className="flex flex-col gap-5">
            {guides.data.categories.map((c) => (
              <section key={c.id} aria-labelledby={`cat-${c.id}`}>
                <h3 id={`cat-${c.id}`} className="mb-2 flex items-center gap-2 text-lg font-bold">
                  <CategoryIcon name={c.icon} className="size-5 text-link" />
                  {catTitle(c)}
                </h3>
                <LessonList lessons={guides.data.lessons.get(c.id) ?? []} category={c} />
              </section>
            ))}
          </div>
        </section>
      </div>
    );
  };

  return (
    <>
      <PageHeader title="Reading" subtitle={t('reading.subtitle')} />
      {body()}
      <MemeCard headingLevel="h2" className="card mt-6 bg-surface-2 p-3" />
    </>
  );
}
