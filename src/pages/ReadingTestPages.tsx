import { useState } from 'react';
import { useParams } from 'react-router';
import { useQueries } from '@tanstack/react-query';
import { Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MOCK_QUESTIONS, parsePassageBody } from '@/content/bundle';
import { PageHeader } from '@/components/layout/PageHeader';
import { ReadingTest, type ReadingPart } from '@/components/reading/ReadingTest';
import { Button } from '@/components/ui/Button';
import { Badge, Card } from '@/components/ui/Display';
import { useData } from '@/data/DataProvider';
import { useMockTest, usePassage, usePassageQuestions } from '@/data/hooks';
import { useA11y } from '@/lib/A11yProvider';
import { withExtraTime } from '@/lib/a11y';
import { NotFoundPage } from './StatusPages';
import { LoadError, PageLoading } from './states';

/** /reading/passages/:slug — one practice passage, 20 minutes. */
export function PassagePage() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const passage = usePassage(slug);
  const qs = usePassageQuestions(passage.data?.id);
  const [run, setRun] = useState(0);

  if (passage.isPending || (passage.data && qs.isPending)) return <PageLoading />;
  if (passage.isError || qs.isError) return <LoadError onRetry={() => void passage.refetch().then(() => qs.refetch())} />;
  if (!passage.data || passage.data.is_mock) return <NotFoundPage />;

  const part: ReadingPart = { passage: passage.data, paragraphs: parsePassageBody(passage.data.body_md), questions: qs.data ?? [] };
  return (
    <>
      <PageHeader back="/reading" title={<span lang="en">{passage.data.title}</span>} subtitle={`${t('common.questionsCount', { count: part.questions.length })} · ${t('common.minutes', { count: passage.data.minutes })}`} />
      <ReadingTest
        key={run}
        parts={[part]}
        minutes={passage.data.minutes}
        kind="reading"
        refId={passage.data.id}
        autoSubmit={false}
        backTo="/reading"
        backLabel={t('reading.backToReading')}
        onRetry={() => setRun((r) => r + 1)}
      />
    </>
  );
}

/** /reading/mock — intro, then the full 3-passage test with one 60-minute timer. */
export function MockTestPage() {
  const { t } = useTranslation();
  const { content } = useData();
  const { settings } = useA11y();
  const mock = useMockTest();
  const ids = mock.data?.passage_ids ?? [];
  const passages = useQueries({ queries: ids.map((id) => ({ queryKey: ['content', 'passage', id], queryFn: () => content.passage(id) })) });
  const questions = useQueries({ queries: ids.map((id) => ({ queryKey: ['content', 'questions', 'passage', id], queryFn: () => content.questions({ passageId: id }) })) });
  const [run, setRun] = useState<number | null>(null);

  const pending = mock.isPending || passages.some((q) => q.isPending) || questions.some((q) => q.isPending);
  const failed = mock.isError || passages.some((q) => q.isError) || questions.some((q) => q.isError);
  if (pending) return <PageLoading />;
  if (failed) return <LoadError onRetry={() => void mock.refetch()} />;
  if (!mock.data || passages.some((p) => !p.data)) return <NotFoundPage />;

  const parts: ReadingPart[] = passages.map((p, i) => ({
    passage: p.data!,
    paragraphs: parsePassageBody(p.data!.body_md),
    questions: questions[i].data ?? [],
  }));
  const minutes = mock.data.minutes;

  return (
    <>
      <PageHeader back="/reading" title={<span lang="en">{mock.data.title}</span>} subtitle={t('home.mockText')} />
      {run === null ? (
        <Card className="flex flex-col gap-4">
          <h2 className="text-xl font-extrabold">{t('reading.mockRulesTitle')}</h2>
          <div className="flex flex-wrap gap-2">
            <Badge tone="primary">{t('reading.partsCount', { count: parts.length })}</Badge>
            <Badge tone="primary">{t('common.questionsCount', { count: MOCK_QUESTIONS })}</Badge>
            <Badge tone="primary">{t('common.minutes', { count: withExtraTime(minutes * 60, settings) / 60 })}</Badge>
          </div>
          <ul className="flex list-disc flex-col gap-1.5 pl-5">
            <li>{t('reading.rule1')}</li>
            <li>{t('reading.rule2')}</li>
            <li>{t('reading.rule3')}</li>
            {settings.extraTime && <li>{t('reading.ruleExtra')}</li>}
          </ul>
          <Button size="lg" className="self-start" leftIcon={<Play aria-hidden className="size-5" />} onClick={() => setRun(0)}>
            {t('reading.startMock')}
          </Button>
        </Card>
      ) : (
        <ReadingTest
          key={run}
          parts={parts}
          minutes={minutes}
          kind="mock"
          refId={mock.data.id}
          autoSubmit
          backTo="/reading"
          backLabel={t('reading.backToReading')}
          onRetry={() => setRun(run + 1)}
        />
      )}
    </>
  );
}
