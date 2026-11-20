import { useEffect, useRef } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOnline } from '@/lib/useOnline';
import { Button } from '@/components/ui/Button';
import { Logo } from './Logo';
import { MigrationNotice } from './AccountSync';
import { SideMenu } from './SideMenu';
import { NewsColumn } from './NewsColumn';
import { SiteFooter } from './SiteFooter';

export function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:border-2 focus:border-frame focus:bg-menu focus:px-4 focus:py-3 focus:font-bold focus:text-text"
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
    <div role="status" className="sticky top-0 z-40 border-b-2 border-frame bg-warning-soft">
      <div className="mx-auto flex max-w-[1024px] items-center gap-3 px-4 py-2">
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
      <div className="mx-auto w-full max-w-[1024px] px-2 pt-2 retro:px-0">
        <header className="mb-3 flex items-center border-b-[3px] border-frame pb-2">
          <Link to="/" className="no-underline hover:no-underline">
            <Logo decorative />
            <span className="sr-only"> — {t('nav.home')}</span>
          </Link>
        </header>
        <div className="flex flex-col gap-3 retro:grid retro:grid-cols-[180px_minmax(0,1fr)_230px] retro:items-start">
          <SideMenu />
          <main id="main" tabIndex={-1} className="min-w-0 px-1 outline-none retro:px-0">
            <MigrationNotice />
            <Outlet />
          </main>
          <NewsColumn />
        </div>
        <SiteFooter />
      </div>
      <ScrollRestoration />
    </div>
  );
}
