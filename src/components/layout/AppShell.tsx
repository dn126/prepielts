import { useEffect, useRef } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { RefreshCw, Search, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOnline } from '@/lib/useOnline';
import { Button } from '@/components/ui/Button';
import { Logo } from './Logo';
import { TabBar } from './TabBar';
import { MigrationNotice } from './AccountSync';

export function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-3 focus:font-bold focus:text-on-primary"
    >
      {t('nav.skipToContent')}
    </a>
  );
}

export function OfflineBanner() {
  const { t } = useTranslation();
  const online = useOnline();
  if (online) return null;
  return (
    <div role="status" className="sticky top-0 z-40 border-b border-warning bg-warning-soft">
      <div className="mx-auto flex max-w-[1100px] items-center gap-3 px-4 py-2">
        <WifiOff aria-hidden className="size-5 shrink-0 text-warning" />
        <p className="flex-1 text-sm">
          <strong>{t('offline.title')}.</strong> {t('offline.text')}
        </p>
        <Button variant="ghost" leftIcon={<RefreshCw aria-hidden className="size-4" />} onClick={() => window.location.reload()}>
          {t('common.retry')}
        </Button>
      </div>
    </div>
  );
}

/** Moves focus to <main> on route change so screen-reader users hear the new page. */
function useFocusMainOnNavigate() {
  const { pathname } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [pathname]);
}

export function AppShell() {
  const { t } = useTranslation();
  useFocusMainOnNavigate();
  return (
    <div className="min-h-dvh">
      <SkipLink />
      <OfflineBanner />
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex min-h-16 max-w-[1100px] items-center gap-4 px-4">
          <Link to="/" className="rounded-xl no-underline">
            <Logo decorative />
            <span className="sr-only"> — {t('nav.home')}</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <TabBar variant="top" />
            <Link
              to="/search"
              aria-label={t('nav.search')}
              className="flex size-12 items-center justify-center rounded-xl text-text hover:bg-surface-2"
            >
              <Search aria-hidden className="size-6" />
            </Link>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1100px] px-4 pt-5 pb-tabbar lg:pb-12 outline-none">
        <MigrationNotice />
        <Outlet />
      </main>
      <TabBar variant="bottom" />
      <ScrollRestoration />
    </div>
  );
}
