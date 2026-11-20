import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { FileText } from 'lucide-react';
import { CardLink, SectionTitle } from '@/components/ui/Display';
import { CategoryIcon } from '@/components/CategoryIcon';
import { LessonList } from '@/components/lesson/LessonList';
import { TaskList } from '@/components/writing/TaskList';
import { useCategoryTitle, useEssays, useSectionLessons, useWritingTasks } from '@/data/hooks';
import { LoadError, PageLoading } from './states';
import { MemeCard } from '@/components/retro/RetroBits';

/** Writing hub: guides (by category) and practice tasks. */
export default function WritingPage() {
  const { t } = useTranslation();
  const guides = useSectionLessons('writing');
  const tasks = useWritingTasks();
  const essays = useEssays();
  const catTitle = useCategoryTitle();

  const body = () => {
    if (guides.isPending || tasks.isPending) return <PageLoading />;
    if (guides.isError || tasks.isError) return <LoadError onRetry={() => (guides.isError ? guides.refetch() : tasks.refetch())} />;
    const task1 = tasks.data.filter((x) => x.task === 'task1');
    const task2 = tasks.data.filter((x) => x.task === 'task2');
    return (
      <div className="flex flex-col gap-8">
        <CardLink
          to="/writing/essays"
          icon={<FileText />}
          title={t('essay.myEssays')}
          description={t('essay.myEssaysText')}
          meta={essays.data ? t('essay.count', { count: essays.data.length }) : undefined}
        />
        <section aria-labelledby="writing-guides">
          <SectionTitle id="writing-guides">{t('writing.guides')}</SectionTitle>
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
        <section aria-labelledby="writing-task1">
          <SectionTitle id="writing-task1">{t('writing.task1Practice')}</SectionTitle>
          <p className="mb-3 text-text-2">{t('writing.task1Text')}</p>
          <TaskList tasks={task1} />
        </section>
        <section aria-labelledby="writing-task2">
          <SectionTitle id="writing-task2">{t('writing.task2Practice')}</SectionTitle>
          <p className="mb-3 text-text-2">{t('writing.task2Text')}</p>
          <TaskList tasks={task2} />
        </section>
      </div>
    );
  };

  return (
    <>
      <PageHeader title="Writing" subtitle={t('writing.subtitle')} />
      {body()}
      <MemeCard headingLevel="h2" className="card mt-6 bg-surface-2 p-3" />
    </>
  );
}
