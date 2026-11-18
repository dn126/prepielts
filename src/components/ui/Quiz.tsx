import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { CheckCircle2, Circle, CircleDot, Clock, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';

export type OptionState = 'idle' | 'selected' | 'correct' | 'incorrect' | 'missed';

/**
 * One answer option (radio). In review mode the state is shown with an icon AND text,
 * never with colour only.
 */
export function AnswerOption({
  name,
  value,
  label,
  state = 'idle',
  onSelect,
  disabled,
  marker,
}: {
  name: string;
  value: string;
  label: ReactNode;
  state?: OptionState;
  onSelect?: (value: string) => void;
  disabled?: boolean;
  /** e.g. "A" */
  marker?: string;
}) {
  const { t } = useTranslation();
  // 'correct' / 'incorrect' = the option the user picked; 'missed' = right answer the user did not pick
  const checked = state === 'selected' || state === 'correct' || state === 'incorrect';
  const review = state === 'correct' || state === 'incorrect' || state === 'missed';

  const styles: Record<OptionState, string> = {
    idle: 'border-border-strong bg-surface hover:bg-surface-2',
    selected: 'border-primary bg-primary-soft ring-1 ring-primary',
    correct: 'border-success bg-success-soft ring-1 ring-success',
    incorrect: 'border-error bg-error-soft ring-1 ring-error',
    missed: 'border-success border-dashed bg-surface',
  };
  const icon = {
    idle: <Circle className="text-text-2" />,
    selected: <CircleDot className="text-link" />,
    correct: <CheckCircle2 className="text-success" />,
    incorrect: <XCircle className="text-error" />,
    missed: <CheckCircle2 className="text-success" />,
  }[state];
  const statusText = {
    idle: null,
    selected: null,
    correct: t('common.correct'),
    incorrect: t('common.incorrect'),
    missed: t('common.correctAnswer'),
  }[state];

  return (
    <label
      className={cn(
        'flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border-2 p-3 transition-colors',
        'has-[:focus-visible]:outline-[length:var(--focus-width)] has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
        disabled && 'cursor-default',
        styles[state],
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={() => onSelect?.(value)}
        className="sr-only"
      />
      <span aria-hidden className="mt-0.5 shrink-0 [&>svg]:size-6">
        {icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span lang="en">
          {marker && <span className="mr-1.5 font-bold">{marker}.</span>}
          {label}
        </span>
        {review && statusText && (
          <span className={cn('text-sm font-bold', state === 'incorrect' ? 'text-error' : 'text-success')}>{statusText}</span>
        )}
      </span>
    </label>
  );
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0');
  const ss = String(sec).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/**
 * Countdown display. role="timer" is not announced every second;
 * a separate polite live region speaks only at 5 minutes left and at 0.
 */
export function TimerDisplay({ secondsLeft, warnAt = 300 }: { secondsLeft: number; warnAt?: number }) {
  const { t } = useTranslation();
  const [announcement, setAnnouncement] = useState('');
  const announced = useRef<{ warn: boolean; end: boolean }>({ warn: false, end: false });

  useEffect(() => {
    if (secondsLeft <= 0 && !announced.current.end) {
      announced.current.end = true;
      setAnnouncement(t('timer.timeUp'));
    } else if (secondsLeft <= warnAt && secondsLeft > 0 && !announced.current.warn) {
      announced.current.warn = true;
      setAnnouncement(t('timer.fiveMinutes'));
    }
  }, [secondsLeft, warnAt, t]);

  const warn = secondsLeft <= warnAt;
  return (
    <>
      <div
        role="timer"
        aria-label={t('timer.label')}
        className={cn(
          'inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 font-bold tabular-nums',
          warn ? 'border-error bg-error-soft text-error' : 'border-border bg-surface text-text',
        )}
      >
        <Clock aria-hidden className="size-5" />
        {formatClock(secondsLeft)}
      </div>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
    </>
  );
}

/** Small numbered square used in the question navigator. */
export function QuestionDot({
  n,
  state,
  current,
  onClick,
  label,
}: {
  n: number;
  state: 'empty' | 'answered' | 'correct' | 'incorrect';
  current?: boolean;
  onClick?: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-current={current ? 'step' : undefined}
      className={cn(
        'relative flex size-12 items-center justify-center rounded-xl border-2 font-bold cursor-pointer',
        state === 'empty' && 'border-border-strong bg-surface text-text',
        state === 'answered' && 'border-primary bg-primary-soft text-link',
        state === 'correct' && 'border-success bg-success-soft text-success',
        state === 'incorrect' && 'border-error bg-error-soft text-error',
        current && 'ring-2 ring-offset-2 ring-primary ring-offset-bg',
      )}
    >
      {n}
      {state === 'correct' && <CheckCircle2 aria-hidden className="absolute -right-1.5 -top-1.5 size-4 rounded-full bg-surface" />}
      {state === 'incorrect' && <XCircle aria-hidden className="absolute -right-1.5 -top-1.5 size-4 rounded-full bg-surface" />}
    </button>
  );
}
