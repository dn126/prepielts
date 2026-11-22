import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { FileText, PenLine } from 'lucide-react';
import { CardLink, SectionTitle } from '@/components/ui/Display';
import { CategoryIcon } from '@/components/CategoryIcon';
import { LessonList } from '@/components/lesson/LessonList';
import { TaskList } from '@/components/writing/TaskList';
import { useCategoryTitle, useEssays, useSectionLessons, useWritingTasks } from '@/data/hooks';
import { LoadError, PageLoading } from './states';
import { MemeCard, PixelIcon, RetroBadge } from '@/components/retro/RetroBits';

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
        <section aria-labelledby="writing-how" className="card flex flex-col gap-3 bg-surface-2 p-4">
          <h2 id="writing-how" className="flex items-center gap-2 text-xl font-bold">
            <PixelIcon name="pen" size={24} />
            {t('writing.howTitle')} <RetroBadge kind="new" />
          </h2>
          <ol className="flex list-decimal flex-col gap-1 pl-6">
            <li>{t('writing.howStep1')}</li>
            <li>{t('writing.howStep2')}</li>
            <li>{t('writing.howStep3')}</li>
          </ol>
          <div className="flex flex-wrap gap-2">
            <a href="#writing-task2" className="retro-btn inline-flex min-h-12 items-center gap-2 px-4 font-bold text-text no-underline hover:no-underline">
              <PenLine aria-hidden className="size-4" />
              {t('writing.writeTask2')}
            </a>
            <a href="#writing-task1" className="retro-btn inline-flex min-h-12 items-center gap-2 px-4 text-text no-underline hover:no-underline">
              <PenLine aria-hidden className="size-4" />
              {t('writing.writeTask1')}
            </a>
          </div>
        </section>
        <section aria-labelledby="writing-task2" className="scroll-mt-4">
          <SectionTitle id="writing-task2">{t('writing.task2Practice')}</SectionTitle>
          <p className="mb-3 text-text-2">{t('writing.task2Text')}</p>
          <TaskList tasks={task2} />
        </section>
        <section aria-labelledby="writing-task1" className="scroll-mt-4">
          <SectionTitle id="writing-task1">{t('writing.task1Practice')}</SectionTitle>
          <p className="mb-3 text-text-2">{t('writing.task1Text')}</p>
          <TaskList tasks={task1} />
        </section>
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
