import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/Button';

export function PageHeader({
  title,
  subtitle,
  back,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: boolean | string;
  actions?: ReactNode;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <div className="mb-4 flex items-start gap-2 border-b-2 border-dotted border-[var(--hr)] pb-3">
      {back && (
        <IconButton
          label={t('nav.back')}
          icon={<ArrowLeft />}
          onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))}
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1 pt-1.5">
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {subtitle && <p className="text-text-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </div>
  );
}
