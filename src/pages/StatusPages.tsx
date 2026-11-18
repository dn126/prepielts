import { isRouteErrorResponse, useRouteError } from 'react-router';
import { FileQuestion, RefreshCw, ServerCrash } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ButtonLink, Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Display';
import { SkipLink } from '@/components/layout/AppShell';
import { Logo } from '@/components/layout/Logo';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <>
      <h1 className="sr-only">404 — {t('errors.notFoundTitle')}</h1>
      <EmptyState
        icon={<FileQuestion />}
        title={<span aria-hidden>404 · {t('errors.notFoundTitle')}</span>}
        text={t('errors.notFoundText')}
        action={<ButtonLink to="/">{t('errors.goHome')}</ButtonLink>}
      />
    </>
  );
}

/** Route-level error boundary (React Router errorElement). Renders outside the shell. */
export function ErrorPage() {
  const { t } = useTranslation();
  const error = useRouteError();
  const is404 = isRouteErrorResponse(error) && error.status === 404;
  if (import.meta.env.DEV) console.error(error);
  return (
    <div className="min-h-dvh">
      <SkipLink />
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex min-h-16 max-w-[1100px] items-center px-4">
          <Logo />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-[1100px] px-4 py-6 outline-none">
        {is404 ? (
          <NotFoundPage />
        ) : (
          <>
            <h1 className="sr-only">{t('errors.title')}</h1>
            <EmptyState
              icon={<ServerCrash />}
              title={<span aria-hidden>{t('errors.title')}</span>}
              text={t('errors.text')}
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button leftIcon={<RefreshCw aria-hidden className="size-5" />} onClick={() => window.location.reload()}>
                    {t('common.retry')}
                  </Button>
                  <ButtonLink to="/" variant="secondary" reloadDocument>
                    {t('errors.goHome')}
                  </ButtonLink>
                </div>
              }
            />
          </>
        )}
      </main>
    </div>
  );
}
