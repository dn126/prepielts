import { useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { LogIn, Mail, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, ButtonLink } from '@/components/ui/Button';
import { PasswordField, TextField } from '@/components/ui/Field';
import { Alert, Card } from '@/components/ui/Display';
import { useData } from '@/data/DataProvider';
import { AuthError } from '@/data/types';
import { safeNext } from '@/data/links';
import {
  fieldErrors,
  PASSWORD_MIN,
  resetSchema,
  signInSchema,
  signUpSchema,
  updatePasswordSchema,
} from '@/data/validation';
import type { Lang } from '@/i18n';
import { PageLoading } from './states';

function useForm<T extends Record<string, string>>(schema: z.ZodType, initial: T) {
  const { t } = useTranslation();
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const validate = (v: T) => {
    const r = schema.safeParse(v);
    setErrors(r.success ? {} : fieldErrors(r.error));
    return r;
  };

  const field = (name: keyof T & string) => ({
    name,
    value: values[name],
    error: errors[name] ? t(errors[name]) : undefined,
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      const v = { ...values, [name]: e.target.value };
      setValues(v);
      if (submitted) validate(v);
    },
  });

  const onSubmit =
    (action: (data: T) => Promise<void>) => async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = e.currentTarget;
      setSubmitted(true);
      setServerError(null);
      const r = validate(values);
      if (!r.success) {
        // move focus to the first invalid field once React has rendered the errors
        requestAnimationFrame(() =>
          form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
        );
        return;
      }
      setBusy(true);
      try {
        await action(r.data as T);
      } catch (err) {
        setServerError(t(`auth.error.${err instanceof AuthError ? err.code : 'unknown'}`));
      } finally {
        setBusy(false);
      }
    };

  return { values, field, onSubmit, busy, serverError };
}

function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { t } = useTranslation();
  const { auth } = useData();
  return (
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <PageHeader title={title} subtitle={subtitle} back />
      {auth.mode === 'demo' && <Alert tone="info">{t('auth.demoNotice')}</Alert>}
      <Card>{children}</Card>
      {footer && <div className="flex flex-col items-center gap-1 text-center">{footer}</div>}
    </div>
  );
}

function ServerError({ message }: { message: string | null }) {
  return message ? (
    <Alert tone="error" live="assertive">
      {message}
    </Alert>
  ) : null;
}

const linkCls = 'inline-flex min-h-12 items-center font-semibold';

export function SignInPage() {
  const { t } = useTranslation();
  const { auth, user } = useData();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const f = useForm(signInSchema, { email: '', password: '' });

  if (user === undefined) return <PageLoading />;
  if (user) return <Navigate to={next} replace />;

  return (
    <AuthLayout
      title={t('auth.signInTitle')}
      subtitle={t('auth.signInSubtitle')}
      footer={
        <>
          <Link to="/auth/reset" className={linkCls}>
            {t('auth.forgot')}
          </Link>
          <p>
            {t('auth.noAccount')}{' '}
            <Link
              to={`/auth/sign-up${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`}
              className={linkCls}
            >
              {t('auth.signUp')}
            </Link>
          </p>
        </>
      }
    >
      <form
        noValidate
        onSubmit={f.onSubmit(async (d) => {
          await auth.signIn(d);
          navigate(next, { replace: true });
        })}
        className="flex flex-col gap-4"
      >
        <ServerError message={f.serverError} />
        <TextField
          label={t('form.email')}
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          {...f.field('email')}
        />
        <PasswordField
          label={t('form.password')}
          autoComplete="current-password"
          required
          {...f.field('password')}
        />
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={f.busy}
          loadingLabel={t('common.loading')}
          leftIcon={<LogIn aria-hidden className="size-5" />}
        >
          {t('auth.signIn')}
        </Button>
      </form>
    </AuthLayout>
  );
}

export function SignUpPage() {
  const { t, i18n } = useTranslation();
  const { auth, user } = useData();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const [confirmSent, setConfirmSent] = useState(false);
  const f = useForm(signUpSchema, { displayName: '', email: '', password: '', confirm: '' });

  if (user === undefined) return <PageLoading />;
  if (user) return <Navigate to={next} replace />;

  if (confirmSent)
    return (
      <AuthLayout title={t('auth.signUpTitle')}>
        <Alert tone="success" live="polite" title={t('auth.confirmTitle')}>
          {t('auth.confirmText', { email: f.values.email })}
        </Alert>
        <ButtonLink to="/auth/sign-in" variant="secondary" fullWidth className="mt-4">
          {t('auth.signIn')}
        </ButtonLink>
      </AuthLayout>
    );

  return (
    <AuthLayout
      title={t('auth.signUpTitle')}
      subtitle={t('auth.signUpSubtitle')}
      footer={
        <p>
          {t('auth.haveAccount')}{' '}
          <Link to="/auth/sign-in" className={linkCls}>
            {t('auth.signIn')}
          </Link>
        </p>
      }
    >
      <form
        noValidate
        onSubmit={f.onSubmit(async (d) => {
          const r = await auth.signUp({
            email: d.email,
            password: d.password,
            displayName: d.displayName,
            uiLang: i18n.language as Lang,
          });
          if (r.needsConfirmation) setConfirmSent(true);
          else navigate(next, { replace: true });
        })}
        className="flex flex-col gap-4"
      >
        <ServerError message={f.serverError} />
        <TextField
          label={t('form.name')}
          optional
          autoComplete="name"
          {...f.field('displayName')}
        />
        <TextField
          label={t('form.email')}
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          {...f.field('email')}
        />
        <PasswordField
          label={t('form.password')}
          hint={t('auth.passwordHint', { count: PASSWORD_MIN })}
          autoComplete="new-password"
          required
          {...f.field('password')}
        />
        <PasswordField
          label={t('form.confirmPassword')}
          autoComplete="new-password"
          required
          {...f.field('confirm')}
        />
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={f.busy}
          loadingLabel={t('common.loading')}
          leftIcon={<UserPlus aria-hidden className="size-5" />}
        >
          {t('auth.signUp')}
        </Button>
      </form>
    </AuthLayout>
  );
}

export function ResetPage() {
  const { t } = useTranslation();
  const { auth } = useData();
  const [sent, setSent] = useState(false);
  const f = useForm(resetSchema, { email: '' });

  return (
    <AuthLayout
      title={t('auth.resetTitle')}
      subtitle={t('auth.resetSubtitle')}
      footer={
        <Link to="/auth/sign-in" className={linkCls}>
          {t('auth.backToSignIn')}
        </Link>
      }
    >
      {sent ? (
        <Alert tone="success" live="polite" title={t('auth.resetSentTitle')}>
          {auth.mode === 'demo' ? t('auth.resetDemo') : t('auth.resetSent')}
        </Alert>
      ) : (
        <form
          noValidate
          onSubmit={f.onSubmit(async (d) => {
            await auth.resetPassword(d.email);
            setSent(true);
          })}
          className="flex flex-col gap-4"
        >
          <ServerError message={f.serverError} />
          <TextField
            label={t('form.email')}
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            {...f.field('email')}
          />
          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={f.busy}
            loadingLabel={t('common.loading')}
            leftIcon={<Mail aria-hidden className="size-5" />}
          >
            {t('auth.resetSend')}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

/** Target of the password-reset e-mail link (Supabase signs the user in with a recovery session). */
export function UpdatePasswordPage() {
  const { t } = useTranslation();
  const { auth, user } = useData();
  const [done, setDone] = useState(false);
  const f = useForm(updatePasswordSchema, { password: '', confirm: '' });

  if (user === undefined) return <PageLoading />;

  return (
    <AuthLayout title={t('auth.updateTitle')}>
      {!user ? (
        <Alert
          tone="warning"
          title={t('auth.linkExpiredTitle')}
          action={<ButtonLink to="/auth/reset">{t('auth.resetSend')}</ButtonLink>}
        >
          {t('auth.linkExpired')}
        </Alert>
      ) : done ? (
        <Alert
          tone="success"
          live="polite"
          title={t('auth.updated')}
          action={<ButtonLink to="/profile">{t('nav.profile')}</ButtonLink>}
        />
      ) : (
        <form
          noValidate
          onSubmit={f.onSubmit(async (d) => {
            await auth.updatePassword(d.password);
            setDone(true);
          })}
          className="flex flex-col gap-4"
        >
          <ServerError message={f.serverError} />
          <PasswordField
            label={t('auth.newPassword')}
            hint={t('auth.passwordHint', { count: PASSWORD_MIN })}
            autoComplete="new-password"
            required
            {...f.field('password')}
          />
          <PasswordField
            label={t('form.confirmPassword')}
            autoComplete="new-password"
            required
            {...f.field('confirm')}
          />
          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={f.busy}
            loadingLabel={t('common.loading')}
          >
            {t('common.save')}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
