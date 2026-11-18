import { useParams } from 'react-router';
import { BookOpen, PenLine } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { Paragraphs } from '@/components/lesson/InlineMd';
import { TaskChart } from '@/components/charts/TaskChart';
import { ButtonLink } from '@/components/ui/Button';
import { Badge, CardLink } from '@/components/ui/Display';
import { useCategories, useLesson, useWritingTask } from '@/data/hooks';
import { links } from '@/data/links';
import { NotFoundPage } from './StatusPages';
import { LoadError, PageLoading } from './states';

/** A Writing task: prompt, chart (Task 1), requirements, link to its guide. */
export default function WritingTaskPage() {
  const { t } = useTranslation();
  const { taskId } = useParams();
  const taskQ = useWritingTask(taskId);
  const task = taskQ.data;
  const guide = useLesson(task?.guide_lesson_id);
  const cats = useCategories('writing');

  if (taskQ.isPending) return <PageLoading />;
  if (taskQ.isError) return <LoadError onRetry={() => taskQ.refetch()} />;
  if (!task) return <NotFoundPage />;

  const isT1 = task.task === 'task1';
  const guideCat = guide.data ? cats.data?.find((c) => c.id === guide.data!.category_id) : undefined;

  return (
    <article className="flex flex-col gap-5">
      <PageHeader back="/writing" title={`${isT1 ? 'Task 1' : 'Task 2'} · ${t(`task.type.${task.type}`)}`} subtitle={t(`task.topic.${task.topic}`)} />

      <section aria-labelledby="task-prompt" className="card flex flex-col gap-3 p-4 sm:p-5">
        <h2 id="task-prompt" className="text-lg font-bold">
          {t('lesson.task')}
        </h2>
        <div lang="en" className="reading-text flex flex-col gap-3">
          <Paragraphs text={task.prompt} />
        </div>
        <p lang="en" className="text-sm font-semibold text-text-2">
          Write at least {task.min_words} words.
        </p>
        <div className="flex flex-wrap gap-2">
          <Badge tone="primary">{t('task.minWords', { count: task.min_words })}</Badge>
          <Badge>{t('task.suggestedTime', { count: isT1 ? 20 : 40 })}</Badge>
        </div>
      </section>

      {task.chart_data && <TaskChart data={task.chart_data} />}

      <div className="flex flex-col gap-3 sm:flex-row">
        <ButtonLink to={`${links.writingTask(task.id)}/write`} size="lg" leftIcon={<PenLine aria-hidden className="size-5" />}>
          {t('task.write')}
        </ButtonLink>
      </div>

      {guide.data && guideCat && (
        <section aria-labelledby="task-guide">
          <h2 id="task-guide" className="mb-2 text-lg font-bold">
            {t('task.guide')}
          </h2>
          <CardLink
            to={links.lesson(guide.data, guideCat)}
            icon={<BookOpen />}
            title={<span lang="en">{guide.data.title}</span>}
            meta={t('common.minutes', { count: guide.data.read_minutes })}
          />
        </section>
      )}
    </article>
  );
}
