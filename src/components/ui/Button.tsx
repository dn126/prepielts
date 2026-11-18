import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Link, type LinkProps } from 'react-router';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'lg';

interface StyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover border border-transparent',
  secondary: 'bg-surface text-link border border-border-strong hover:bg-primary-soft',
  ghost: 'bg-transparent text-link border border-transparent hover:bg-primary-soft',
  danger: 'bg-surface text-error border border-error hover:bg-error-soft',
};

export function buttonClasses({ variant = 'primary', size = 'md', fullWidth }: StyleProps = {}) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold no-underline select-none',
    'transition-colors duration-150 cursor-pointer',
    'disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60',
    size === 'lg' ? 'min-h-14 px-6 text-lg' : 'min-h-12 px-5 text-base',
    fullWidth && 'w-full',
    VARIANTS[variant],
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, StyleProps {
  loading?: boolean;
  /** Text read by screen readers while loading */
  loadingLabel?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

export function Button({
  variant,
  size,
  fullWidth,
  loading,
  loadingLabel,
  leftIcon,
  rightIcon,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonClasses({ variant, size, fullWidth }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Loader2 aria-hidden className="size-5 animate-spin" /> : leftIcon}
      <span>{children}</span>
      {loading && loadingLabel ? <span className="sr-only">{loadingLabel}</span> : null}
      {!loading && rightIcon}
    </button>
  );
}

interface ButtonLinkProps extends LinkProps, StyleProps {
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export function ButtonLink({ variant, size, fullWidth, leftIcon, rightIcon, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={cn(buttonClasses({ variant, size, fullWidth }), className)} {...rest}>
      {leftIcon}
      <span>{children as ReactNode}</span>
      {rightIcon}
    </Link>
  );
}

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label' | 'children'> {
  /** Required: icon-only buttons must have an accessible name */
  label: string;
  icon: ReactNode;
  variant?: 'ghost' | 'secondary' | 'primary';
  ref?: Ref<HTMLButtonElement>;
}

export function IconButton({ label, icon, variant = 'ghost', className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        'inline-flex size-12 shrink-0 items-center justify-center rounded-xl transition-colors cursor-pointer',
        'disabled:cursor-not-allowed disabled:opacity-60',
        variant === 'ghost' && 'text-text hover:bg-surface-2',
        variant === 'secondary' && 'bg-surface text-link border border-border-strong hover:bg-primary-soft',
        variant === 'primary' && 'bg-primary text-on-primary hover:bg-primary-hover',
        className,
      )}
      {...rest}
    >
      <span aria-hidden className="flex [&>svg]:size-6">
        {icon}
      </span>
    </button>
  );
}
