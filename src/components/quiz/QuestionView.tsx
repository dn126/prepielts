import { Fragment, useId } from 'react';
import type { ReactNode, Ref } from 'react';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { InlineMd } from '@/components/lesson/InlineMd';
import { Select, TextField } from '@/components/ui/Field';
import { AnswerOption, type OptionState } from '@/components/ui/Quiz';
import { correctShownKeys, type Grade, type PreparedQuestion } from '@/lib/quiz';

/** Option lists longer than this (headings, paragraphs A–G) use a native select instead of radios. */
const LONG_LIST = 4;

/** Prompt text: paragraphs, inline markdown, and "___" shown as a blank (read out as "blank"). */
export function PromptText({ text, id }: { text: string; id?: string }) {
  const { t, i18n } = useTranslation();
  return (
    <div id={id} lang="en" className="flex flex-col gap-2 text-lg">
      {text.split(/\n{2,}/).map((para, i) => (
        <p key={i}>
          {para.split('___').map((part, j, all) => (
            <Fragment key={j}>
              <InlineMd text={part} />
              {j < all.length - 1 && (
                <>
                  <span aria-hidden className="mx-1 inline-block w-16 border-b-2 border-text-2 align-baseline" />
                  <span className="sr-only" lang={i18n.language}>
                    {' '}
                    {t('quiz.blank')}{' '}
                  </span>
                </>
              )}
            </Fragment>
          ))}
        </p>
      ))}
    </div>
  );
}

export function ResultLine({ correct, children }: { correct: boolean; children?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <p className={correct ? 'flex items-center gap-2 font-bold text-success' : 'flex items-center gap-2 font-bold text-error'}>
      {correct ? <CheckCircle2 aria-hidden className="size-5 shrink-0" /> : <XCircle aria-hidden className="size-5 shrink-0" />}
      {correct ? t('common.correct') : t('common.incorrect')}
      {children}
    </p>
  );
}

/**
 * One question. While answering: radios (option types) or a text field (completion types).
 * In review (`result` set): the chosen and the correct answers are marked with icon + text, plus the explanation.
 */
export function QuestionView({
  p,
  number,
  total,
  value,
  onChange,
  result,
  headingRef,
  extra,
}: {
  p: PreparedQuestion;
  number: number;
  total?: number;
  value: string;
  onChange?: (v: string) => void;
  result?: Grade;
  headingRef?: Ref<HTMLHeadingElement>;
  /** shown under the explanation in review (e.g. "show in text") */
  extra?: ReactNode;
}) {
  const { t } = useTranslation();
  const uid = useId();
  const promptId = `${uid}-prompt`;
  const review = !!result;
  const correctKeys = review ? correctShownKeys(p) : [];

  const heading = (
    <h2 ref={headingRef} tabIndex={-1} className="text-sm font-bold text-text-2 outline-none">
      {total ? t('quiz.questionOf', { n: number, total }) : t('quiz.question', { n: number })}
    </h2>
  );

  return (
    <div className="flex flex-col gap-3">
      {heading}
      <PromptText text={p.q.prompt} id={promptId} />

      {p.options && p.options.length > LONG_LIST ? (
        <div className="flex flex-col gap-2">
          <Select
            id={`${uid}-select`}
            label={t('quiz.chooseAnswer')}
            aria-describedby={promptId}
            value={value}
            disabled={review}
            onChange={(e) => onChange?.(e.target.value)}
            options={[{ value: '', label: t('quiz.choose') }, ...p.options.map((o) => ({ value: o.key, label: `${o.key}. ${o.text}` }))]}
          />
          {review && (
            <div className="flex flex-col gap-1 rounded-xl bg-surface-2 p-3">
              <ResultLine correct={result.correct}>
                {result.reason === 'empty' && <span className="font-normal text-text-2">· {t('common.notAnswered')}</span>}
              </ResultLine>
              {!result.correct && (
                <p>
                  {t('common.correctAnswer')}:{' '}
                  <strong lang="en">
                    {correctKeys.map((k) => `${k}. ${p.options!.find((o) => o.key === k)?.text ?? ''}`).join(' / ')}
                  </strong>
                </p>
              )}
            </div>
          )}
        </div>
      ) : p.options ? (
        <fieldset aria-describedby={promptId} className="flex flex-col gap-2">
          <legend className="sr-only">{t('quiz.chooseAnswer')}</legend>
          {p.options.map((o) => {
            let state: OptionState = value === o.key ? 'selected' : 'idle';
            if (review) {
              if (value === o.key) state = correctKeys.includes(o.key) ? 'correct' : 'incorrect';
              else if (correctKeys.includes(o.key)) state = 'missed';
              else state = 'idle';
            }
            const showMarker = !['TRUE', 'FALSE', 'NOT GIVEN', 'YES', 'NO'].includes(o.key);
            return (
              <AnswerOption
                key={o.key}
                name={`${uid}-q`}
                value={o.key}
                marker={showMarker ? o.key : undefined}
                label={<InlineMd text={o.text} />}
                state={state}
                disabled={review}
                onSelect={onChange}
              />
            );
          })}
        </fieldset>
      ) : (
        <div className="flex flex-col gap-2">
          <TextField
            id={`${uid}-answer`}
            label={t('quiz.yourAnswer')}
            hint={p.q.word_limit ? t('quiz.wordLimit', { count: p.q.word_limit }) : undefined}
            aria-describedby={[promptId, p.q.word_limit ? `${uid}-answer-hint` : ''].filter(Boolean).join(' ')}
            lang="en"
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            readOnly={review}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          {review && (
            <div className="flex flex-col gap-1 rounded-xl bg-surface-2 p-3">
              <ResultLine correct={result.correct}>
                {result.reason === 'empty' && <span className="font-normal text-text-2">· {t('common.notAnswered')}</span>}
              </ResultLine>
              {result.reason === 'tooManyWords' && <p className="text-sm">{t('quiz.tooManyWords', { count: p.q.word_limit ?? 0 })}</p>}
              {!result.correct && (
                <p>
                  {t('common.correctAnswer')}: <strong lang="en">{p.q.answer.join(' / ')}</strong>
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {review && p.options && p.options.length <= LONG_LIST && result.reason === 'empty' && <ResultLine correct={false}><span className="font-normal text-text-2">· {t('common.notAnswered')}</span></ResultLine>}

      {review && (
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-primary-soft p-3">
          <p className="flex items-start gap-2">
            <Info aria-hidden className="mt-1 size-4 shrink-0 text-link" />
            <span lang="en">
              <InlineMd text={p.q.explanation} />
            </span>
          </p>
          {extra}
        </div>
      )}
    </div>
  );
}
