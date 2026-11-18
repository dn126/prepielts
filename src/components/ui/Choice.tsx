import { useId } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { Check, Heart } from 'lucide-react';
import { cn } from '@/lib/cn';

/** On/off setting. Uses role="switch" with a visible label (whole row is clickable, ≥48 px). */
export function Switch({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: ReactNode;
  hint?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex min-h-12 items-center justify-between gap-4 py-2">
      <div className="flex flex-col">
        <label htmlFor={id} className="font-semibold cursor-pointer">
          {label}
        </label>
        {hint && (
          <span id={`${id}-hint`} className="text-sm text-text-2">
            {hint}
          </span>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={hint ? `${id}-hint` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="group relative flex h-12 w-16 shrink-0 items-center cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span
          aria-hidden
          className={cn(
            'absolute inset-x-1 h-8 rounded-full border-2 transition-colors',
            checked ? 'border-primary bg-primary' : 'border-border-strong bg-surface-2',
          )}
        />
        <span
          aria-hidden
          className={cn(
            'absolute flex size-6 items-center justify-center rounded-full bg-surface shadow transition-transform',
            checked ? 'translate-x-8' : 'translate-x-2',
          )}
        >
          {checked && <Check className="size-4 text-primary" strokeWidth={3} />}
        </span>
      </button>
    </div>
  );
}

export function Checkbox({ label, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  const id = useId();
  return (
    <div className={cn('flex min-h-12 items-center gap-3', className)}>
      <input id={id} type="checkbox" className="size-6 shrink-0 cursor-pointer accent-[var(--primary)]" {...rest} />
      <label htmlFor={id} className="cursor-pointer">
        {label}
      </label>
    </div>
  );
}

/** Segmented control built from native radios (arrow keys work out of the box). */
export function Segmented<T extends string | number>({
  legend,
  name,
  value,
  options,
  onChange,
  hideLegend,
}: {
  legend: ReactNode;
  name: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  hideLegend?: boolean;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className={cn('mb-2 font-semibold', hideLegend && 'sr-only')}>{legend}</legend>
      <div className="flex flex-wrap gap-1 rounded-2xl border border-border bg-surface-2 p-1">
        {options.map((o) => {
          const checked = o.value === value;
          return (
            <label
              key={String(o.value)}
              className={cn(
                'flex min-h-12 min-w-[5.5rem] flex-1 cursor-pointer items-center justify-center rounded-xl px-3 text-center font-semibold',
                'has-[:focus-visible]:outline-[length:var(--focus-width)] has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-focus',
                checked ? 'bg-surface text-link shadow-card ring-2 ring-primary' : 'text-text-2 hover:text-text',
              )}
            >
              <input
                type="radio"
                name={name}
                className="sr-only"
                checked={checked}
                onChange={() => onChange(o.value)}
              />
              {checked && <Check aria-hidden className="mr-1 size-4" strokeWidth={3} />}
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format = (v) => String(v),
}: {
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        <output htmlFor={id} className="rounded-lg bg-primary-soft px-2 py-0.5 font-semibold text-link">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-12 w-full cursor-pointer accent-[var(--primary)]"
      />
    </div>
  );
}

/** ♡ toggle. Accessible name stays constant; state is conveyed by aria-pressed. */
export function FavoriteToggle({
  pressed,
  onToggle,
  label,
  size = 'md',
}: {
  pressed: boolean;
  onToggle: () => void;
  label: string;
  size?: 'md' | 'lg';
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      onClick={onToggle}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-xl transition-colors cursor-pointer hover:bg-surface-2',
        size === 'lg' ? 'size-14' : 'size-12',
        pressed ? 'text-error' : 'text-text-2',
      )}
    >
      <Heart aria-hidden className={cn('size-6', pressed && 'fill-current')} />
    </button>
  );
}

/** Toggleable filter chip (e.g. essay topics). */
export function Chip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-12 items-center gap-1.5 rounded-full border px-4 font-semibold cursor-pointer transition-colors',
        pressed ? 'border-primary bg-primary-soft text-link' : 'border-border-strong bg-surface text-text hover:bg-surface-2',
      )}
    >
      {pressed && <Check aria-hidden className="size-4" strokeWidth={3} />}
      {children}
    </button>
  );
}
