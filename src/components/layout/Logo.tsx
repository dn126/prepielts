import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { PixelIcon } from '@/components/retro/RetroBits';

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
  if (variant === 'mark') {
    return <img src="/logo.svg" width={size} height={size} alt={decorative ? '' : t('app.logoAlt')} className="shrink-0" />;
  }
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <PixelIcon name="star" size={22} motion="twinkle" className="self-start" />
      <span className="flex flex-col">
        <span className="retro-logo text-4xl text-text">
          R<span className="text-[var(--error-strong)]">&amp;</span>W Prep
        </span>
        <span className="text-xs font-bold text-text">{t('app.tagline')}</span>
      </span>
      <PixelIcon name="star" size={16} motion="twinkle" className="self-end" />
    </span>
  );
}
