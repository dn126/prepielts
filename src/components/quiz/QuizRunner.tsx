import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Flag, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { QuestionRow } from '@/content/schema';
import type { Attempt } from '@/data/schema';
import { useAddAttempt } from '@/data/hooks';
import { grade, prepareQuiz, type Grade } from '@/lib/quiz';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Choice';
import { Card, ProgressBar } from '@/components/ui/Display';
import { Dialog } from '@/components/ui/Dialog';
import { QuestionDot } from '@/components/ui/Quiz';
import { QuestionView } from './QuestionView';

/**
 * Practice quiz: one question per screen, a numbered navigator, confirmation before finishing
 * with unanswered questions, then score + review with explanations. The attempt is saved once.
 */
export function QuizRunner({
  questions,
  seed,
  kind,
  refId,
  backTo,
  backLabel,
  onRetry,
}: {
  questions: QuestionRow[];
  seed: string;
  kind: Attempt['kind'];
  refId: string | null;
  backTo: string;
  backLabel: string;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  const [prepared] = useState(() => prepareQuiz(questions, seed));
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);
  const [grades, setGrades] = useState<Grade[] | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [onlyMistakes, setOnlyMistakes] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const save = useAddAttempt();
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  const total = prepared.length;
  const answered = prepared.filter((p) => (answers[p.q.id] ?? '').trim()).length;
  const current = prepared[index];

  const goTo = (i: number) => {
    setIndex(i);
    requestAnimationFrame(() => questionHeading.current?.focus());
  };

  const finish = () => {
    setConfirm(false);
    const g = prepared.map((p) => grade(p, answers[p.q.id]));
    setGrades(g);
    const score = g.filter((x) => x.correct).length;
    save.mutate({
      kind,
      ref_id: refId,
      score,
      total,
      answers: prepared.map((p, i) => ({ question_id: p.q.id, given: g[i].stored, correct: g[i].correct })),
      duration_sec: Math.round((Date.now() - startedAt) / 1000),
    });
    requestAnimationFrame(() => resultHeading.current?.focus());
  };

  if (grades) {
    const score = grades.filter((x) => x.correct).length;
    const pct = Math.round((score / total) * 100);
    const message = pct >= 80 ? t('quiz.great') : pct >= 50 ? t('quiz.good') : t('quiz.tryAgain');
    return (
      <div className="flex flex-col gap-6">
        <Card className="flex flex-col gap-3">
          <h2 ref={resultHeading} tabIndex={-1} className="text-xl font-extrabold outline-none">
            {t('quiz.resultTitle')}
          </h2>
          <p className="text-3xl font-extrabold">
            {t('quiz.score', { score, total })} <span className="text-lg font-bold text-text-2">({pct}%)</span>
          </p>
          <ProgressBar value={score} max={total} label={t('quiz.correctAnswers')} showText={false} tone="success" />
          <p>{message}</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button leftIcon={<RotateCcw aria-hidden className="size-5" />} onClick={onRetry}>
              {t('quiz.retry')}
            </Button>
            <ButtonLink to={backTo} variant="secondary">
              {backLabel}
            </ButtonLink>
          </div>
        </Card>

        <section aria-labelledby="quiz-review" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="quiz-review" className="text-xl font-extrabold">
              {t('quiz.review')}
            </h2>
            {score < total && (
              <Chip pressed={onlyMistakes} onClick={() => setOnlyMistakes((v) => !v)}>
                {t('quiz.onlyMistakes')}
              </Chip>
            )}
          </div>
          <ol className="flex flex-col gap-4">
            {prepared.map((p, i) =>
              onlyMistakes && grades[i].correct ? null : (
                <li key={p.q.id} className="card p-4">
                  <QuestionView p={p} number={i + 1} total={total} value={answers[p.q.id] ?? ''} result={grades[i]} />
                </li>
              ),
            )}
          </ol>
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <ProgressBar value={answered} max={total} label={t('quiz.answered')} />

      <Card>
        <QuestionView
          key={current.q.id}
          p={current}
          number={index + 1}
          total={total}
          value={answers[current.q.id] ?? ''}
          onChange={(v) => setAnswers((a) => ({ ...a, [current.q.id]: v }))}
          headingRef={questionHeading}
        />
      </Card>

      <div className="flex gap-2">
        <Button variant="secondary" leftIcon={<ArrowLeft aria-hidden className="size-5" />} disabled={index === 0} onClick={() => goTo(index - 1)}>
          {t('common.previous')}
        </Button>
        {index < total - 1 ? (
          <Button className="ml-auto" rightIcon={<ArrowRight aria-hidden className="size-5" />} onClick={() => goTo(index + 1)}>
            {t('common.next')}
          </Button>
        ) : (
          <Button className="ml-auto" leftIcon={<Flag aria-hidden className="size-5" />} onClick={() => (answered < total ? setConfirm(true) : finish())}>
            {t('common.finish')}
          </Button>
        )}
      </div>

      <nav aria-label={t('quiz.navigator')}>
        <ul className="flex flex-wrap gap-2">
          {prepared.map((p, i) => (
            <li key={p.q.id}>
              <QuestionDot
                n={i + 1}
                current={i === index}
                state={(answers[p.q.id] ?? '').trim() ? 'answered' : 'empty'}
                label={t((answers[p.q.id] ?? '').trim() ? 'quiz.dotAnswered' : 'quiz.dotEmpty', { n: i + 1 })}
                onClick={() => goTo(i)}
              />
            </li>
          ))}
        </ul>
      </nav>
      {index < total - 1 && (
        <Button variant="ghost" className="self-start" onClick={() => (answered < total ? setConfirm(true) : finish())}>
          {t('quiz.finishNow')}
        </Button>
      )}

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        role="alertdialog"
        title={t('quiz.confirmTitle')}
        description={t('quiz.confirmText', { count: total - answered })}
        actions={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              {t('quiz.keepAnswering')}
            </Button>
            <Button onClick={finish}>{t('common.finish')}</Button>
          </>
        }
      />
    </div>
  );
}
