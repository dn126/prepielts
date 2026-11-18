import { NavLink } from 'react-router';
import { BookOpenText, House, PenLine, SpellCheck, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';

export const TABS = [
  { to: '/', key: 'nav.home', icon: House, end: true },
  { to: '/reading', key: 'nav.reading', icon: BookOpenText },
  { to: '/writing', key: 'nav.writing', icon: PenLine },
  { to: '/grammar', key: 'nav.grammar', icon: SpellCheck },
  { to: '/profile', key: 'nav.profile', icon: UserRound },
] as const;

/** Bottom tab bar on phones/tablets, horizontal nav in the header on desktop (≥1024 px). */
export function TabBar({ variant }: { variant: 'bottom' | 'top' }) {
  const { t } = useTranslation();
  const bottom = variant === 'bottom';
  return (
    <nav
      aria-label={t('nav.main')}
      className={cn(
        bottom
          ? 'fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden'
          : 'hidden lg:block',
      )}
    >
      <ul className={cn('mx-auto flex', bottom ? 'max-w-xl justify-around' : 'gap-1')}>
        {TABS.map(({ to, key, icon: Icon, ...rest }) => (
          <li key={to} className={bottom ? 'flex-1' : undefined}>
            <NavLink
              to={to}
              end={'end' in rest ? rest.end : false}
              className={({ isActive }) =>
                cn(
                  'flex items-center no-underline font-semibold transition-colors',
                  bottom
                    ? 'min-h-[var(--tabbar-h)] flex-col justify-center gap-0.5 px-1 text-[0.75rem]'
                    : 'min-h-12 gap-2 rounded-xl px-3 text-base',
                  isActive ? 'text-link' : 'text-text-2 hover:text-text',
                  !bottom && isActive && 'bg-primary-soft',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    aria-hidden
                    className={cn(
                      'flex items-center justify-center rounded-full',
                      bottom && 'h-8 w-14',
                      bottom && isActive && 'bg-primary-soft',
                    )}
                  >
                    <Icon className="size-6" strokeWidth={isActive ? 2.5 : 2} />
                  </span>
                  <span className="truncate">{t(key)}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
