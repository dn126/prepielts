import { RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Alert, Skeleton } from '@/components/ui/Display';

/** Shared loading / error states for data-driven pages. */
export function PageLoading() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton lines={2} className="max-w-md" />
      <Skeleton lines={6} />
    </div>
  );
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <Alert
      tone="error"
      live="assertive"
      title={t('errors.title')}
      action={
        <Button variant="secondary" leftIcon={<RefreshCw aria-hidden className="size-5" />} onClick={onRetry}>
          {t('common.retry')}
        </Button>
      }
    >
      {t('errors.loadText')}
    </Alert>
  );
}
