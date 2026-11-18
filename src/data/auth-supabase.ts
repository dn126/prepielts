import type { AuthError as SbAuthError, SupabaseClient, User } from '@supabase/supabase-js';
import { AuthError, type AuthErrorCode, type AuthService, type AuthUser, type SignUpInput } from './types';

function toUser(u: User): AuthUser {
  return { id: u.id, email: u.email ?? '', display_name: (u.user_metadata?.display_name as string | undefined) ?? null };
}

/** Maps Supabase Auth errors to our codes (texts are localised in the UI). */
export function mapAuthError(e: SbAuthError | Error): AuthError {
  const code = (e as SbAuthError).code ?? '';
  const status = (e as SbAuthError).status ?? 0;
  const msg = e.message ?? '';
  const by: [boolean, AuthErrorCode][] = [
    [code === 'user_already_exists' || code === 'email_exists' || /already registered/i.test(msg), 'email_taken'],
    [code === 'invalid_credentials' || /invalid login credentials/i.test(msg), 'invalid_credentials'],
    [code === 'weak_password' || /password should be/i.test(msg), 'weak_password'],
    [code === 'email_address_invalid' || code === 'validation_failed', 'invalid_email'],
    [code === 'email_not_confirmed', 'email_not_confirmed'],
    [status === 429 || code.startsWith('over_'), 'rate_limited'],
    [/fetch|network|failed to/i.test(msg) || status === 0, 'network'],
  ];
  return new AuthError(by.find(([hit]) => hit)?.[1] ?? 'unknown', msg);
}

export class SupabaseAuth implements AuthService {
  readonly mode = 'supabase' as const;
  constructor(private db: SupabaseClient) {}

  async getUser() {
    const { data } = await this.db.auth.getSession();
    return data.session?.user ? toUser(data.session.user) : null;
  }

  onChange(cb: (u: AuthUser | null) => void) {
    const { data } = this.db.auth.onAuthStateChange((_event, session) => cb(session?.user ? toUser(session.user) : null));
    return () => data.subscription.unsubscribe();
  }

  async signUp({ email, password, displayName, uiLang }: SignUpInput) {
    const { data, error } = await this.db.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { display_name: displayName?.trim() || null, ui_lang: uiLang ?? 'kk' },
        emailRedirectTo: `${window.location.origin}/`,
      },
    });
    if (error) throw mapAuthError(error);
    // With e-mail confirmation on, an existing address returns a user with no identities
    if (data.user && data.user.identities && data.user.identities.length === 0) throw new AuthError('email_taken');
    return { user: data.session?.user ? toUser(data.session.user) : null, needsConfirmation: !data.session };
  }

  async signIn({ email, password }: { email: string; password: string }) {
    const { data, error } = await this.db.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw mapAuthError(error);
    return toUser(data.user);
  }

  async signOut() {
    const { error } = await this.db.auth.signOut();
    if (error) throw mapAuthError(error);
  }

  async resetPassword(email: string) {
    const { error } = await this.db.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/update-password`,
    });
    if (error) throw mapAuthError(error);
  }

  async updatePassword(password: string) {
    const { error } = await this.db.auth.updateUser({ password });
    if (error) throw mapAuthError(error);
  }

  async deleteAccount() {
    const { error } = await this.db.rpc('delete_my_account');
    if (error) throw new AuthError('unknown', error.message);
    await this.db.auth.signOut();
  }
}
