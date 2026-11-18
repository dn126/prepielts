import { useState } from 'react';
import { useNavigate } from 'react-router';
import { FileText, Heart, History, LogIn, LogOut, Palette, Trash2, UserPlus, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Select, TextField } from '@/components/ui/Field';
import { Alert, Badge, Card, ListItem, SectionTitle, Skeleton } from '@/components/ui/Display';
import { Dialog } from '@/components/ui/Dialog';
import { A11ySettingsPanel, DisplaySettings } from '@/components/settings/Settings';
import { useData } from '@/data/DataProvider';
import { useAttempts, useEssays, useFavorites, useProfile, useUpdateProfile } from '@/data/hooks';
import { daysUntil, localIsoDate } from '@/lib/date';

const BANDS = ['5', '5.5', '6', '6.5', '7', '7.5', '8', '8.5', '9'];

export default function ProfilePage() {
  const { t } = useTranslation();
  const { user, auth } = useData();
  const navigate = useNavigate();
  const profile = useProfile();
  const update = useUpdateProfile();
  const favs = useFavorites();
  const essays = useEssays();
  const attempts = useAttempts();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(false);

  const p = profile.data;
  const days = p?.exam_date ? daysUntil(p.exam_date) : null;
  const todayIso = localIsoDate(new Date());

  const onDelete = async () => {
    setDeleting(true);
    setDeleteError(false);
    try {
      await auth.deleteAccount();
      setConfirmDelete(false);
      navigate('/', { replace: true });
    } catch {
      setDeleteError(true);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={t('profile.title')} />

      <section aria-labelledby="profile-account">
        <h2 id="profile-account" className="sr-only">
          {t('profile.account')}
        </h2>
        {user === undefined ? (
          <Skeleton lines={2} />
        ) : user ? (
          <Card className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <span aria-hidden className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-extrabold text-on-primary">
                {(p?.display_name || user.display_name || user.email).charAt(0).toUpperCase()}
              </span>
              <div className="flex min-w-0 flex-col">
                <p className="text-lg font-bold">{p?.display_name || user.display_name || t('profile.noName')}</p>
                <p className="break-all text-text-2">{user.email}</p>
              </div>
              {auth.mode === 'demo' && (
                <Badge tone="neutral" className="ml-auto">
                  {t('profile.demoBadge')}
                </Badge>
              )}
            </div>
            <Button variant="secondary" leftIcon={<LogOut aria-hidden className="size-5" />} onClick={() => void auth.signOut()} className="self-start">
              {t('auth.signOut')}
            </Button>
          </Card>
        ) : (
          <Card className="flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-2 text-text-2">
                <UserRound className="size-6" />
              </span>
              <div>
                <p className="text-lg font-bold">{t('profile.guestTitle')}</p>
                <p className="text-text-2">{t('profile.guestText')}</p>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <ButtonLink to="/auth/sign-up" leftIcon={<UserPlus aria-hidden className="size-5" />}>
                {t('auth.signUp')}
              </ButtonLink>
              <ButtonLink to="/auth/sign-in" variant="secondary" leftIcon={<LogIn aria-hidden className="size-5" />}>
                {t('auth.signIn')}
              </ButtonLink>
            </div>
          </Card>
        )}
      </section>

      <section aria-labelledby="profile-goals">
        <SectionTitle id="profile-goals">{t('profile.goals')}</SectionTitle>
        <Card className="flex flex-col gap-4">
          {profile.isPending ? (
            <Skeleton lines={3} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label={t('profile.targetBand')}
                value={p?.target_band != null ? String(p.target_band) : ''}
                onChange={(e) => update.mutate({ target_band: e.target.value ? Number(e.target.value) : null })}
                options={[{ value: '', label: t('profile.noTarget') }, ...BANDS.map((b) => ({ value: b, label: Number(b).toFixed(1) }))]}
              />
              <TextField
                label={t('profile.examDate')}
                type="date"
                min={todayIso}
                value={p?.exam_date ?? ''}
                onChange={(e) => update.mutate({ exam_date: e.target.value || null })}
                hint={
                  days === null
                    ? undefined
                    : days > 0
                      ? t('profile.daysLeft', { count: days })
                      : days === 0
                        ? t('profile.examToday')
                        : t('profile.examPast')
                }
              />
            </div>
          )}
          <p role="status" className="text-sm font-semibold text-success">
            {update.isSuccess ? t('profile.saved') : ''}
          </p>
          {update.isError && (
            <Alert tone="error" live="assertive">
              {t('errors.saveText')}
            </Alert>
          )}
        </Card>
      </section>

      <section aria-labelledby="profile-materials">
        <SectionTitle id="profile-materials">{t('profile.materials')}</SectionTitle>
        <ul className="card p-1">
          <ListItem
            to="/favorites"
            leading={<Heart />}
            title={t('nav.favorites')}
            badge={favs.data ? <Badge tone="primary">{favs.data.length}</Badge> : undefined}
          />
          <ListItem
            to="/writing/essays"
            leading={<FileText />}
            title={t('essay.myEssays')}
            badge={essays.data ? <Badge tone="primary">{essays.data.length}</Badge> : undefined}
          />
          <ListItem
            to="/history"
            leading={<History />}
            title={t('history.title')}
            badge={attempts.data ? <Badge tone="primary">{attempts.data.length}</Badge> : undefined}
          />
          <ListItem to="/ui-kit" leading={<Palette />} title={t('profile.uiKit')} subtitle={t('profile.uiKitText')} />
        </ul>
      </section>

      <section aria-labelledby="profile-display">
        <SectionTitle id="profile-display">{t('profile.display')}</SectionTitle>
        <Card>
          <DisplaySettings />
        </Card>
      </section>

      <section aria-labelledby="profile-a11y">
        <SectionTitle id="profile-a11y">{t('a11y.title')}</SectionTitle>
        <Card>
          <A11ySettingsPanel />
        </Card>
      </section>

      {user && (
        <section aria-labelledby="profile-danger">
          <SectionTitle id="profile-danger">{t('profile.dangerZone')}</SectionTitle>
          <Card className="flex flex-col gap-3">
            <p className="text-text-2">{t('profile.deleteText')}</p>
            <Button variant="danger" className="self-start" leftIcon={<Trash2 aria-hidden className="size-5" />} onClick={() => setConfirmDelete(true)}>
              {t('profile.delete')}
            </Button>
          </Card>
        </section>
      )}

      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        role="alertdialog"
        title={t('profile.deleteTitle')}
        description={t('profile.deleteConfirm')}
        actions={
          <>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" loading={deleting} loadingLabel={t('common.loading')} onClick={() => void onDelete()}>
              {t('profile.delete')}
            </Button>
          </>
        }
      >
        {deleteError && (
          <Alert tone="error" live="assertive">
            {t('errors.saveText')}
          </Alert>
        )}
      </Dialog>
    </div>
  );
}
