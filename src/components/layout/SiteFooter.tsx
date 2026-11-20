import { Fragment } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';

const LINKS = [
  { to: '/privacy', key: 'info.privacy' },
  { to: '/contact', key: 'info.contact' },
  { to: '/about', key: 'info.about' },
] as const;

export function SiteFooter() {
  const { t } = useTranslation();
  return (
    <footer className="mt-6 flex flex-col items-center gap-1 border-t-2 border-frame py-4 text-center text-xs text-text-2">
      <p>
        © 2001–2026 R&amp;W Prep. {t('retro.rights')}
      </p>
      <nav aria-label={t('retro.footerNav')}>
        <ul className="flex flex-wrap items-center justify-center gap-x-2">
          {LINKS.map(({ to, key }, i) => (
            <Fragment key={to}>
              {i > 0 && (
                <li aria-hidden className="text-text-2">
                  |
                </li>
              )}
              <li>
                <Link to={to} className="inline-flex min-h-6 items-center">
                  {t(key)}
                </Link>
              </li>
            </Fragment>
          ))}
        </ul>
      </nav>
      <p>{t('retro.bestViewed')}</p>
    </footer>
  );
}
