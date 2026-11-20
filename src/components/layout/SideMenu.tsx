import { useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { PixelIcon, type PixelName } from '@/components/retro/RetroBits';

const MENU: { to: string; key: string; icon: PixelName; end?: boolean }[] = [
  { to: '/', key: 'nav.home', icon: 'house', end: true },
  { to: '/reading', key: 'nav.reading', icon: 'book' },
  { to: '/writing', key: 'nav.writing', icon: 'pen' },
  { to: '/grammar', key: 'nav.grammar', icon: 'abc' },
  { to: '/profile', key: 'nav.profile', icon: 'user' },
];

export function SideMenu() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [q, setQ] = useState('');

  function onSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const query = q.trim();
    navigate(query ? `/search?q=${encodeURIComponent(query)}` : '/search');
  }

  return (
    <aside className="flex flex-col gap-3 border-[3px] border-frame bg-menu p-2 rounded-br-[28px] retro:rounded-tr-none">
      <nav aria-label={t('nav.main')}>
        <ul className="flex flex-wrap gap-1 retro:flex-col">
          {MENU.map(({ to, key, icon, end }) => (
            <li key={to} className="grow retro:grow-0">
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-[48px] min-w-[48px] items-center gap-2 border-2 px-2 font-display text-lg font-bold text-text no-underline hover:underline retro:px-1.5 retro:text-base',
                    isActive ? 'border-frame bg-surface' : 'border-transparent',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <PixelIcon name={icon} size={24} />
                    <span>{t(key)}</span>
                    {isActive && (
                      <span aria-hidden className="ml-auto text-sm retro:hidden">
                        ◄
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <form role="search" onSubmit={onSearch} className="flex flex-col gap-1">
        <label htmlFor="side-search" className="text-sm font-bold">
          {t('retro.searchLabel')}
        </label>
        <div className="flex gap-1">
          <input
            id="side-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="retro-input min-h-12 w-full min-w-0 px-2 text-base"
          />
          <button type="submit" className="retro-btn min-h-12 shrink-0 cursor-pointer px-2 font-bold">
            {t('retro.go')}
          </button>
        </div>
      </form>

      <nav aria-label={t('retro.extraLinks')} className="text-sm">
        <ul className="flex flex-wrap gap-x-3 gap-y-1 retro:flex-col retro:items-center">
          <li>
            <Link to="/favorites" className="inline-flex min-h-8 items-center gap-1">
              <PixelIcon name="heart" size={16} />
              {t('nav.favorites')}
            </Link>
          </li>
          <li>
            <Link to="/history" className="inline-flex min-h-8 items-center gap-1">
              <PixelIcon name="clock" size={16} />
              {t('history.title')}
            </Link>
          </li>
        </ul>
      </nav>
    </aside>
  );
}
