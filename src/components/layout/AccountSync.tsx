import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { useData } from '@/data/DataProvider';
import { useA11y } from '@/lib/A11yProvider';
import { parseA11y } from '@/lib/a11y';
import { setLang, type Lang } from '@/i18n';
import { Alert } from '@/components/ui/Display';
import { IconButton } from '@/components/ui/Button';

/**
 * Keeps the interface language and accessibility settings in the account:
 * after sign-in the saved values are applied, later changes are saved (debounced).
 * Guests keep them in localStorage only.
 */
export function ProfileSync() {
  const { user, repo } = useData();
  const { settings, replace } = useA11y();
  const { i18n } = useTranslation();
  const loadedFor = useRef<string | null>(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    loadedFor.current = null;
    if (!userId) return;
    let alive = true;
    repo
      .getProfile()
      .then((p) => {
        if (!alive) return;
        if (p?.a11y && Object.keys(p.a11y).length) replace(parseA11y(p.a11y));
        if (p?.ui_lang && p.ui_lang !== i18n.language) void setLang(p.ui_lang);
      })
      .catch(() => {})
      .finally(() => alive && (loadedFor.current = userId));
    return () => {
      alive = false;
    };
  }, [userId, repo, replace, i18n]);

  const lang = i18n.language as Lang;
  useEffect(() => {
    if (!userId || loadedFor.current !== userId) return;
    const h = setTimeout(() => void repo.updateProfile({ a11y: settings, ui_lang: lang }).catch(() => {}), 800);
    return () => clearTimeout(h);
  }, [settings, lang, userId, repo]);

  return null;
}

/** One-time notice after guest data was moved into the new account. */
export function MigrationNotice() {
  const { t } = useTranslation();
  const { migrated, clearMigrated } = useData();
  if (!migrated) return null;
  return (
    <Alert
      tone="success"
      live="polite"
      className="mb-4"
      title={t('auth.migratedTitle')}
      action={
        <IconButton label={t('common.close')} icon={<X />} onClick={clearMigrated} className="-mb-2" />
      }
    >
      {t('auth.migrated', { favorites: migrated.favorites, attempts: migrated.attempts, essays: migrated.essays })}
    </Alert>
  );
}
