import { useEffect, useRef, useState } from 'react';
import { Flag, MapPin, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Attempt } from '@/data/schema';
import type { Evidence, PassageRow, QuestionRow } from '@/content/schema';
import { useAddAttempt } from '@/data/hooks';
import { useA11y } from '@/lib/A11yProvider';
import { withExtraTime } from '@/lib/a11y';
import { grade, prepareQuiz, readingBand, type Grade, type PreparedQuestion } from '@/lib/quiz';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { QuestionView } from '@/components/quiz/QuestionView';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Choice';
import { Alert, Card, ProgressBar } from '@/components/ui/Display';
import { Dialog } from '@/components/ui/Dialog';
import { Tabs } from '@/components/ui/Tabs';
import { TimerDisplay } from '@/components/ui/Quiz';
import { PassageText } from './PassageText';

export interface ReadingPart {
  passage: PassageRow;
  paragraphs: { label: string; text: string }[];
  questions: QuestionRow[];
}

interface Group {
  key: string;
  instructions: string;
  type: QuestionRow['type'];
  options: QuestionRow['options'];
  items: { p: PreparedQuestion; n: number }[];
}

function groupsOf(prepared: PreparedQuestion[], offset: number): Group[] {
  const out: Group[] = [];
  prepared.forEach((p, i) => {
    const last = out.at(-1);
    if (last && last.key === p.q.group_key) last.items.push({ p, n: offset + i + 1 });
    else
      out.push({ key: p.q.group_key ?? `g${i}`, instructions: p.q.instructions ?? '', type: p.q.type, options: p.q.options, items: [{ p, n: offset + i + 1 }] });
  });
  return out;
}

/**
 * Timed Reading test over one passage (practice) or three (mock). Text and questions are tabs on
 * phones and two columns on wide screens. In review, each answer can be shown in the text.
 */
export function ReadingTest({
  parts,
  minutes,
  kind,
  refId,
  autoSubmit,
  backTo,
  backLabel,
  onRetry,
}: {
  parts: ReadingPart[];
  minutes: number;
  kind: Attempt['kind'];
  refId: string;
  /** mock test: submit automatically when time runs out (as in the exam) */
  autoSubmit: boolean;
  backTo: string;
  backLabel: string;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  const { settings } = useA11y();
  const wide = useMediaQuery('(min-width: 1024px)');
  const save = useAddAttempt();

  const [prepared] = useState(() => parts.map((part) => prepareQuiz(part.questions, refId, { shuffleOptions: false })));
  const offsets = prepared.map((_, i) => prepared.slice(0, i).reduce((s, x) => s + x.length, 0));
  const all = prepared.flat();
  const total = all.length;

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<Record<string, Grade> | null>(null);
  const [part, setPart] = useState(0);
  const [view, setView] = useState<'text' | 'questions'>('text');
  const [highlight, setHighlight] = useState<Evidence | null>(null);
  const [confirm, setConfirm] = useState(false);
  // time is measured from timestamps, not by counting ticks: background tabs throttle intervals
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(startedAt);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  const limit = withExtraTime(minutes * 60, settings);
  const elapsed = Math.floor((now - startedAt) / 1000);
  const left = Math.max(0, limit - elapsed);
  const answered = all.filter((p) => (answers[p.q.id] ?? '').trim()).length;

  const finish = () => {
    setConfirm(false);
    const g = Object.fromEntries(all.map((p) => [p.q.id, grade(p, answers[p.q.id])]));
    setGrades(g);
    const score = Object.values(g).filter((x) => x.correct).length;
    save.mutate({
      kind,
      ref_id: refId,
      score,
      total,
      answers: all.map((p) => ({ question_id: p.q.id, given: g[p.q.id].stored, correct: g[p.q.id].correct })),
      duration_sec: elapsed,
    });
    requestAnimationFrame(() => resultHeading.current?.focus());
  };

  // timer; the mock test submits itself at 0
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });
  const running = !grades;
  useEffect(() => {
    if (!running) return;
    const h = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (autoSubmit && t - startedAt >= limit * 1000) finishRef.current();
    }, 1000);
    return () => clearInterval(h);
  }, [running, autoSubmit, limit, startedAt]);

  const showEvidence = (partIndex: number, ev: Evidence) => {
    setPart(partIndex);
    setHighlight(ev);
    setView('text');
    requestAnimationFrame(() => {
      const mark = document.getElementById('evidence-mark');
      mark?.scrollIntoView({ block: 'center', behavior: settings.reduceMotion ? 'auto' : 'smooth' });
      mark?.focus({ preventScroll: true });
    });
  };

  const current = parts[part];
  const partAnswered = prepared[part].filter((p) => (answers[p.q.id] ?? '').trim()).length;
  const text = <PassageText passage={current.passage} paragraphs={current.paragraphs} highlight={highlight} />;
  const questions = (
    <div className="flex flex-col gap-6">
      {groupsOf(prepared[part], offsets[part]).map((g) => (
        <section key={g.key} aria-labelledby={`grp-${g.key}`} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1 rounded-xl bg-surface-2 p-3">
            <h3 id={`grp-${g.key}`} className="font-extrabold">
              {t('reading.questionsRange', { from: g.items[0].n, to: g.items.at(-1)!.n })}
            </h3>
            <p lang="en" className="text-text-2">
              {g.instructions}
            </p>
            {g.options && g.options.length > 4 && (
              <ul lang="en" className="mt-1 flex flex-col gap-0.5 text-sm">
                {g.options.map((o) => (
                  <li key={o.key}>
                    <strong>{o.key}</strong> {o.text}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {g.items.map(({ p, n }) => (
            <Card key={p.q.id}>
              <QuestionView
                p={p}
                number={n}
                value={answers[p.q.id] ?? ''}
                onChange={grades ? undefined : (v) => setAnswers((a) => ({ ...a, [p.q.id]: v }))}
                result={grades?.[p.q.id]}
                extra={
                  grades && p.q.evidence ? (
                    <Button variant="secondary" className="self-start" leftIcon={<MapPin aria-hidden className="size-5" />} onClick={() => showEvidence(part, p.q.evidence!)}>
                      {t('reading.showInText', { paragraph: p.q.evidence.paragraph })}
                    </Button>
                  ) : undefined
                }
              />
            </Card>
          ))}
        </section>
      ))}
      {!grades && (
        <Button size="lg" leftIcon={<Flag aria-hidden className="size-5" />} onClick={() => (answered < total ? setConfirm(true) : finish())}>
          {t('reading.finish')}
        </Button>
      )}
    </div>
  );

  const score = grades ? Object.values(grades).filter((g) => g.correct).length : 0;

  return (
    <div className="flex flex-col gap-4">
      {grades ? (
        <Card className="flex flex-col gap-3">
          <h2 ref={resultHeading} tabIndex={-1} className="text-xl font-extrabold outline-none">
            {t('quiz.resultTitle')}
          </h2>
          <p className="text-3xl font-extrabold">
            {t('quiz.score', { score, total })} <span className="text-lg font-bold text-text-2">({Math.round((score / total) * 100)}%)</span>
          </p>
          <ProgressBar value={score} max={total} label={t('quiz.correctAnswers')} showText={false} tone="success" />
          {kind === 'mock' && (
            <>
              <p className="text-lg font-bold">{t('reading.bandApprox', { band: readingBand(score).toFixed(1) })}</p>
              <p className="text-sm text-text-2">{t('reading.bandNote')}</p>
            </>
          )}
          <p>{t('reading.reviewHint')}</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button leftIcon={<RotateCcw aria-hidden className="size-5" />} onClick={onRetry}>
              {t('quiz.retry')}
            </Button>
            <ButtonLink to={backTo} variant="secondary">
              {backLabel}
            </ButtonLink>
          </div>
        </Card>
      ) : (
        <div className="sticky top-0 z-20 -mx-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-border bg-bg px-4 py-2">
          <TimerDisplay secondsLeft={left} />
          <p className="font-bold">{t('reading.answered', { count: answered, total })}</p>
          <Button variant="ghost" className="ml-auto" onClick={() => (answered < total ? setConfirm(true) : finish())}>
            {t('reading.finish')}
          </Button>
        </div>
      )}

      {!grades && left === 0 && !autoSubmit && (
        <Alert tone="warning" title={t('timer.timeUp')}>
          {t('reading.timeUpPractice')}
        </Alert>
      )}

      {parts.length > 1 && (
        <Segmented
          legend={t('reading.part')}
          name="reading-part"
          value={part}
          onChange={(v) => {
            setPart(v);
            setHighlight(null);
          }}
          options={parts.map((_, i) => ({ value: i, label: t('reading.partN', { n: i + 1 }) }))}
        />
      )}

      {wide ? (
        <div className="grid grid-cols-2 gap-6">
          <div className="sticky top-16 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl" tabIndex={0} role="region" aria-label={t('reading.textTab')}>
            {text}
          </div>
          <div>{questions}</div>
        </div>
      ) : (
        <Tabs
          label={t('reading.view')}
          value={view}
          onChange={(v) => setView(v as 'text' | 'questions')}
          items={[
            { id: 'text', label: t('reading.textTab'), panel: text },
            { id: 'questions', label: `${t('reading.questionsTab')} · ${partAnswered}/${prepared[part].length}`, panel: questions },
          ]}
        />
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
