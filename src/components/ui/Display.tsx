import type { HTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, CheckCircle2, ChevronRight, Info, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';

export function Card({
  as: Tag = 'div',
  className,
  padded = true,
  ...rest
}: HTMLAttributes<HTMLElement> & { as?: 'div' | 'section' | 'article' | 'li'; padded?: boolean }) {
  return <Tag className={cn('card', padded && 'p-4 sm:p-5', className)} {...rest} />;
}

/** Whole card is one link (no nested interactive elements). */
export function CardLink({
  to,
  icon,
  title,
  description,
  meta,
  className,
}: {
  to: string;
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={cn(
        'card group flex items-start gap-4 p-4 sm:p-5 text-text no-underline transition-colors hover:border-primary',
        className,
      )}
    >
      {icon && (
        <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-link [&>svg]:size-6">
          {icon}
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-lg font-bold leading-snug">{title}</span>
        {description && <span className="text-text-2">{description}</span>}
        {meta && <span className="text-sm font-semibold text-text-2">{meta}</span>}
      </span>
      <ChevronRight aria-hidden className="mt-3 size-5 shrink-0 text-text-2 group-hover:text-link" />
    </Link>
  );
}

/** Row in a list: main link + optional trailing control (e.g. ♡) as a sibling, never nested. */
export function ListItem({
  to,
  leading,
  title,
  subtitle,
  badge,
  trailing,
}: {
  to: string;
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  badge?: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <li className="flex items-center gap-1 border-b border-border last:border-b-0">
      <Link to={to} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 pl-4 pr-2 text-text no-underline hover:bg-surface-2 rounded-xl">
        {leading && (
          <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-2 font-bold text-text-2 [&>svg]:size-5">
            {leading}
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-semibold leading-snug">{title}</span>
          {subtitle && <span className="text-sm text-text-2">{subtitle}</span>}
        </span>
        {badge}
        {!trailing && <ChevronRight aria-hidden className="size-5 shrink-0 text-text-2" />}
      </Link>
      {trailing && <div className="pr-2">{trailing}</div>}
    </li>
  );
}

export type Tone = 'neutral' | 'primary' | 'success' | 'error' | 'warning' | 'accent';
const BADGE: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-text-2 border-border',
  primary: 'bg-primary-soft text-link border-transparent',
  success: 'bg-success-soft text-success border-transparent',
  error: 'bg-error-soft text-error border-transparent',
  warning: 'bg-warning-soft text-warning border-transparent',
  accent: 'bg-warning-soft text-accent-text border-transparent',
};

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-0.5 text-sm font-bold', BADGE[tone], className)}>
      {children}
    </span>
  );
}

const LEVEL_TONE: Record<string, Tone> = { A2: 'success', B1: 'primary', B2: 'accent', C1: 'error' };
export function LevelBadge({ level }: { level: 'A2' | 'B1' | 'B2' | 'C1' }) {
  return (
    <Badge tone={LEVEL_TONE[level]}>
      <span className="sr-only">Level </span>
      {level}
    </Badge>
  );
}

type AlertTone = 'info' | 'success' | 'warning' | 'error';
const ALERT: Record<AlertTone, { cls: string; icon: ReactNode }> = {
  info: { cls: 'bg-primary-soft border-primary text-text', icon: <Info className="text-link" /> },
  success: { cls: 'bg-success-soft border-success text-text', icon: <CheckCircle2 className="text-success" /> },
  warning: { cls: 'bg-warning-soft border-warning text-text', icon: <AlertTriangle className="text-warning" /> },
  error: { cls: 'bg-error-soft border-error text-text', icon: <XCircle className="text-error" /> },
};

export function Alert({
  tone = 'info',
  title,
  children,
  action,
  live,
  className,
}: {
  tone?: AlertTone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  /** 'polite' → role=status, 'assertive' → role=alert */
  live?: 'polite' | 'assertive';
  className?: string;
}) {
  const role = live === 'assertive' ? 'alert' : live === 'polite' ? 'status' : undefined;
  return (
    <div role={role} className={cn('flex gap-3 rounded-2xl border-l-4 border p-4', ALERT[tone].cls, className)}>
      <span aria-hidden className="mt-0.5 shrink-0 [&>svg]:size-6">
        {ALERT[tone].icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className="text-text">{children}</div>}
        {action && <div className="mt-2 flex flex-wrap gap-2">{action}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: ReactNode; text?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <span aria-hidden className="flex size-16 items-center justify-center rounded-full bg-primary-soft text-link [&>svg]:size-8">
        {icon}
      </span>
      <h2 className="text-xl font-bold">{title}</h2>
      {text && <p className="max-w-sm text-text-2">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Skeleton({ lines = 3, className }: { lines?: number; className?: string }) {
  const { t } = useTranslation();
  return (
    <div role="status" className={cn('flex flex-col gap-3', className)}>
      <span className="sr-only">{t('common.loading')}</span>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} aria-hidden className={cn('h-5 animate-pulse rounded-lg bg-surface-2', i === lines - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}

export function ProgressBar({
  value,
  max,
  label,
  showText = true,
  tone = 'primary',
}: {
  value: number;
  max: number;
  label: string;
  showText?: boolean;
  tone?: 'primary' | 'success';
}) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      {showText && (
        <div className="flex justify-between text-sm font-semibold text-text-2">
          <span>{label}</span>
          <span>
            {value} / {max}
          </span>
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value} / ${max}`}
        className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2 border border-border"
      >
        <div
          className={cn('h-full rounded-full transition-[width] duration-300', tone === 'success' ? 'bg-success' : 'bg-primary')}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function SectionTitle({ children, id, action }: { children: ReactNode; id?: string; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-2">
      <h2 id={id} className="text-xl font-extrabold">
        {children}
      </h2>
      {action}
    </div>
  );
}
