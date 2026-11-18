import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';

/**
 * Brand logo. The word mark uses the text colour (not amber) so it passes contrast in every theme.
 * `decorative` hides it from screen readers when a visible name is already next to it.
 */
export function Logo({
  variant = 'full',
  size = 40,
  decorative,
  className,
}: {
  variant?: 'mark' | 'full';
  size?: number;
  decorative?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const img = (
    <img
      src="/logo.svg"
      width={size}
      height={size}
      alt={decorative || variant === 'full' ? '' : t('app.logoAlt')}
      className="shrink-0"
    />
  );
  if (variant === 'mark') return img;
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      {img}
      <span className="flex flex-col leading-tight">
        <span className="text-lg font-extrabold tracking-tight text-text">
          R<span className="text-accent-text">&amp;</span>W Prep
        </span>
        <span className="text-xs font-semibold text-text-2">{t('app.tagline')}</span>
      </span>
    </span>
  );
}
