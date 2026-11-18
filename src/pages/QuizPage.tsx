import { useState } from 'react';
import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import { ListChecks } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CategoryRow, LessonRow, QuestionRow } from '@/content/schema';
import type { Attempt } from '@/data/schema';
import { PageHeader } from '@/components/layout/PageHeader';
import { QuizRunner } from '@/components/quiz/QuizRunner';
import { EmptyState } from '@/components/ui/Display';
import { useCategories, useCategoryQuestions, useCategoryTitle, useLesson, useLessonQuestions, useRandomQuestions } from '@/data/hooks';
import { links } from '@/data/links';
import { NotFoundPage } from './StatusPages';
import { LoadError, PageLoading } from './states';

const RANDOM_QUIZ_SIZE = 10;

const newSeed = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function categoryHref(c: CategoryRow) {
  return c.section === 'grammar' ? links.grammarCategory(c) : `/${c.section}`;
}

function Shell({
  title,
  subtitle,
  back,
  backLabel,
  questions,
  kind,
  refId,
  seed,
  onRetry,
}: {
  title: string;
  subtitle?: ReactNode;
  back: string;
  backLabel: string;
  questions: QuestionRow[];
  kind: Attempt['kind'];
  refId: string | null;
  seed: string;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} back={back} />
      {questions.length === 0 ? (
        <EmptyState icon={<ListChecks />} title={t('quiz.noQuestions')} />
      ) : (
        <QuizRunner key={seed} questions={questions} seed={seed} kind={kind} refId={refId} backTo={back} backLabel={backLabel} onRetry={onRetry} />
      )}
    </>
  );
}

/** /quiz/lesson/:lessonId — the lesson's self-check questions. */
export function LessonQuizPage() {
  const { t } = useTranslation();
  const { lessonId } = useParams();
  const [seed, setSeed] = useState(newSeed);
  const lesson = useLesson(lessonId);
  const cats = useCategories();
  const qs = useLessonQuestions(lesson.data?.id);

  if (lesson.isPending || cats.isPending || (lesson.data && qs.isPending)) return <PageLoading />;
  if (lesson.isError || cats.isError || qs.isError) return <LoadError onRetry={() => void lesson.refetch().then(() => qs.refetch())} />;
  const l: LessonRow | null = lesson.data;
  const c = l ? cats.data.find((x) => x.id === l.category_id) : undefined;
  if (!l || !c) return <NotFoundPage />;

  return (
    <Shell
      title={t('common.selfCheck')}
      subtitle={<span lang="en">{l.title}</span>}
      back={links.lesson(l, c)}
      backLabel={t('quiz.backToLesson')}
      questions={qs.data ?? []}
      kind="lesson"
      refId={l.id}
      seed={seed}
      onRetry={() => setSeed(newSeed())}
    />
  );
}

/** /quiz/category/:categoryId — all questions of a topic. */
export function CategoryQuizPage() {
  const { t } = useTranslation();
  const { categoryId } = useParams();
  const [seed, setSeed] = useState(newSeed);
  const cats = useCategories();
  const qs = useCategoryQuestions(categoryId);
  const catTitle = useCategoryTitle();

  if (cats.isPending || qs.isPending) return <PageLoading />;
  if (cats.isError || qs.isError) return <LoadError onRetry={() => void cats.refetch().then(() => qs.refetch())} />;
  const c = cats.data.find((x) => x.id === categoryId);
  if (!c) return <NotFoundPage />;

  return (
    <Shell
      title={t('quiz.topicTest')}
      subtitle={catTitle(c)}
      back={categoryHref(c)}
      backLabel={t('quiz.backToTopic')}
      questions={qs.data}
      kind="category"
      refId={c.id}
      seed={seed}
      onRetry={() => setSeed(newSeed())}
    />
  );
}

/** /quiz/random — 10 random lesson questions; "retry" draws a new set. */
export function RandomQuizPage() {
  const { t } = useTranslation();
  const [seed, setSeed] = useState(newSeed);
  const qs = useRandomQuestions(RANDOM_QUIZ_SIZE, seed);

  if (qs.isPending) return <PageLoading />;
  if (qs.isError) return <LoadError onRetry={() => qs.refetch()} />;
  return (
    <Shell
      title={t('quiz.randomTitle')}
      subtitle={t('quiz.randomText', { count: RANDOM_QUIZ_SIZE })}
      back="/"
      backLabel={t('errors.goHome')}
      questions={qs.data}
      kind="random"
      refId={null}
      seed={seed}
      onRetry={() => setSeed(newSeed())}
    />
  );
}
