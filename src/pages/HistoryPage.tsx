import type { ReactNode } from 'react';
import { BookOpen, ClipboardList, History, ListChecks, ScanSearch, Shuffle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Attempt } from '@/data/schema';
import { PageHeader } from '@/components/layout/PageHeader';
import { ButtonLink } from '@/components/ui/Button';
import { Badge, Card, EmptyState } from '@/components/ui/Display';
import { useAttempts, useCategories, useCategoryTitle, useLessonsByIds, useMockTest, usePassages } from '@/data/hooks';
import { readingBand } from '@/lib/quiz';
import { LoadError, PageLoading } from './states';

const KIND_ICON: Record<Attempt['kind'], ReactNode> = {
  lesson: <BookOpen />,
  category: <ListChecks />,
  random: <Shuffle />,
  reading: <ScanSearch />,
  mock: <ClipboardList />,
};

/** All saved quiz and test results, newest first. */
export default function HistoryPage() {
  const { t, i18n } = useTranslation();
  const attempts = useAttempts();
  const lessonIds = [...new Set((attempts.data ?? []).filter((a) => a.kind === 'lesson' && a.ref_id).map((a) => a.ref_id!))];
  const lessons = useLessonsByIds(lessonIds);
  const cats = useCategories();
  const passages = usePassages();
  const mock = useMockTest();
  const catTitle = useCategoryTitle();
  const dateFmt = new Intl.DateTimeFormat(i18n.language === 'ru' ? 'ru-RU' : 'kk-KZ', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  const titleOf = (a: Attempt): ReactNode => {
    if (a.kind === 'random') return t('quiz.randomTitle');
    if (a.kind === 'lesson') {
      const l = lessons.data?.find((x) => x.id === a.ref_id);
      return l ? <span lang="en">{l.title}</span> : a.ref_id;
    }
    if (a.kind === 'category') {
      const c = cats.data?.find((x) => x.id === a.ref_id);
      return c ? catTitle(c) : a.ref_id;
    }
    if (a.kind === 'reading') {
      const p = passages.data?.find((x) => x.id === a.ref_id);
      return p ? <span lang="en">{p.title}</span> : a.ref_id;
    }
    return <span lang="en">{mock.data?.title ?? a.ref_id}</span>;
  };

  const body = () => {
    if (attempts.isPending) return <PageLoading />;
    if (attempts.isError) return <LoadError onRetry={() => attempts.refetch()} />;
    const list = attempts.data;
    if (!list.length)
      return (
        <EmptyState
          icon={<History />}
          title={t('history.emptyTitle')}
          text={t('history.emptyText')}
          action={<ButtonLink to="/quiz/random">{t('quiz.randomTitle')}</ButtonLink>}
        />
      );
    const avg = Math.round((list.reduce((s, a) => s + a.score / a.total, 0) / list.length) * 100);
    return (
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-3">
          <Card>
            <p className="text-sm font-semibold text-text-2">{t('history.attempts')}</p>
            <p className="text-2xl font-extrabold">{list.length}</p>
          </Card>
          <Card>
            <p className="text-sm font-semibold text-text-2">{t('history.average')}</p>
            <p className="text-2xl font-extrabold">{avg}%</p>
          </Card>
        </div>
        <ul className="card p-1">
          {list.map((a) => {
            const pct = Math.round((a.score / a.total) * 100);
            return (
              <li key={a.id} className="flex items-center gap-3 border-b border-border p-3 last:border-b-0">
                <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-text-2 [&>svg]:size-5">
                  {KIND_ICON[a.kind]}
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="font-semibold leading-snug">{titleOf(a)}</p>
                  <p className="text-sm text-text-2">
                    {t(`history.kind.${a.kind}`)} · {dateFmt.format(new Date(a.created_at))}
                    {a.kind === 'mock' && ` · ${t('reading.bandApprox', { band: readingBand(a.score).toFixed(1) })}`}
                  </p>
                </div>
                <Badge tone={pct >= 80 ? 'success' : pct >= 50 ? 'primary' : 'neutral'}>
                  {t('quiz.score', { score: a.score, total: a.total })}
                </Badge>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  return (
    <>
      <PageHeader title={t('history.title')} back />
      {body()}
    </>
  );
}
