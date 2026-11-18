import { useState } from 'react';
import { useParams } from 'react-router';
import { FileText, PenLine, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { WritingTaskRow } from '@/content/schema';
import type { Essay } from '@/data/schema';
import { PageHeader } from '@/components/layout/PageHeader';
import { EssayEditor } from '@/components/writing/EssayEditor';
import { Button, ButtonLink, IconButton } from '@/components/ui/Button';
import { Alert, Badge, EmptyState, ListItem } from '@/components/ui/Display';
import { Dialog } from '@/components/ui/Dialog';
import { useDeleteEssay, useEssay, useEssays, useWritingTask, useWritingTasks } from '@/data/hooks';
import { links } from '@/data/links';
import { NotFoundPage } from './StatusPages';
import { LoadError, PageLoading } from './states';

function EditorHeader({ task }: { task: WritingTaskRow }) {
  const { t } = useTranslation();
  return (
    <PageHeader
      back={links.writingTask(task.id)}
      title={`${task.task === 'task1' ? 'Task 1' : 'Task 2'} · ${t(`task.type.${task.type}`)}`}
      subtitle={t('essay.title')}
    />
  );
}

/**
 * /writing/tasks/:taskId/write — reopens the latest essay for this task (draft or checked, so that
 * "back" from a lesson linked in the feedback returns to the same text), or starts a new one.
 */
export function EssayWritePage() {
  const { t } = useTranslation();
  const { taskId } = useParams();
  const task = useWritingTask(taskId);
  const essays = useEssays();
  // chosen once: later autosaves must not swap the editor under the user's hands
  const [draft, setDraft] = useState<Essay | null | undefined>(undefined);
  const [fresh, setFresh] = useState(false);
  // wait for fresh data: a cached list may predate the last autosave
  if (draft === undefined && essays.data && !essays.isFetching) setDraft(essays.data.find((e) => e.task_id === taskId) ?? null);

  if (task.isPending || draft === undefined) return essays.isError ? <LoadError onRetry={() => essays.refetch()} /> : <PageLoading />;
  if (task.isError) return <LoadError onRetry={() => task.refetch()} />;
  if (!task.data) return <NotFoundPage />;

  return (
    <>
      <EditorHeader task={task.data} />
      {draft && !fresh && (
        <Alert
          tone="info"
          className="mb-4"
          title={t('essay.draftResumed')}
          action={
            <Button variant="secondary" onClick={() => setFresh(true)}>
              {t('essay.startNew')}
            </Button>
          }
        />
      )}
      <EssayEditor key={fresh ? 'fresh' : (draft?.id ?? 'new')} task={task.data} initial={fresh ? null : draft} />
    </>
  );
}

/** /writing/essays/:id — an existing essay (draft or checked). */
export function EssayPage() {
  const { id } = useParams();
  const essay = useEssay(id);
  const task = useWritingTask(essay.data?.task_id);

  if (essay.isPending || (essay.data && task.isPending)) return <PageLoading />;
  if (essay.isError || task.isError) return <LoadError onRetry={() => (essay.isError ? essay.refetch() : task.refetch())} />;
  if (!essay.data || !task.data) return <NotFoundPage />;
  return (
    <>
      <EditorHeader task={task.data} />
      <EssayEditor key={essay.data.id} task={task.data} initial={essay.data} />
    </>
  );
}

/** /writing/essays — all essays of the user (or guest). */
export function EssaysPage() {
  const { t, i18n } = useTranslation();
  const essays = useEssays();
  const tasks = useWritingTasks();
  const del = useDeleteEssay();
  const [toDelete, setToDelete] = useState<Essay | null>(null);
  const dateFmt = new Intl.DateTimeFormat(i18n.language === 'ru' ? 'ru-RU' : 'kk-KZ', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  const body = () => {
    if (essays.isPending || tasks.isPending) return <PageLoading />;
    if (essays.isError || tasks.isError) return <LoadError onRetry={() => (essays.isError ? essays.refetch() : tasks.refetch())} />;
    if (!essays.data.length)
      return (
        <EmptyState
          icon={<FileText />}
          title={t('essay.emptyTitle')}
          text={t('essay.emptyText')}
          action={
            <ButtonLink to="/writing" leftIcon={<PenLine aria-hidden className="size-5" />}>
              {t('essay.chooseTask')}
            </ButtonLink>
          }
        />
      );
    return (
      <ul className="card p-1">
        {essays.data.map((e) => {
          const task = tasks.data.find((x) => x.id === e.task_id);
          const name = task ? `${task.task === 'task1' ? 'Task 1' : 'Task 2'} · ${t(`task.type.${task.type}`)}` : e.task_id;
          return (
            <ListItem
              key={e.id}
              to={links.essay(e.id)}
              leading={<FileText />}
              title={name}
              subtitle={`${t('form.words', { count: e.word_count })} · ${dateFmt.format(new Date(e.updated_at))}`}
              badge={<Badge tone={e.status === 'checked' ? 'success' : 'neutral'}>{e.status === 'checked' ? t('essay.statusChecked') : t('essay.statusDraft')}</Badge>}
              trailing={<IconButton label={t('essay.delete', { name })} icon={<Trash2 />} onClick={() => setToDelete(e)} />}
            />
          );
        })}
      </ul>
    );
  };

  return (
    <>
      <PageHeader title={t('essay.myEssays')} back="/writing" />
      {body()}
      <Dialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        role="alertdialog"
        title={t('essay.deleteTitle')}
        description={t('essay.deleteText')}
        actions={
          <>
            <Button variant="secondary" onClick={() => setToDelete(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              loading={del.isPending}
              onClick={() => toDelete && del.mutate(toDelete.id, {
                  onSuccess: () => {
                    setToDelete(null);
                    // the row (and its button) is gone: move focus to the page instead of losing it
                    requestAnimationFrame(() => document.getElementById('main')?.focus());
                  },
                })}
            >
              {t('essay.deleteConfirm')}
            </Button>
          </>
        }
      />
    </>
  );
}
