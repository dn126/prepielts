import { emailSchema, passwordSchema } from './validation';
import { LocalUserRepo, storageKey, uuid } from './user-local';
import { AuthError, type AuthService, type AuthUser, type SignUpInput } from './types';

/*
 * Demo-mode auth (no Supabase configured). Accounts live in this browser's localStorage;
 * passwords are stored only as salted PBKDF2-SHA-256 hashes. Behaves like the real backend:
 * "email taken", "wrong password", sessions, sign-out, delete account.
 */

interface DemoAccount {
  id: string;
  email: string;
  display_name: string | null;
  salt: string;
  hash: string;
  created_at: string;
}

const ACCOUNTS = 'rw.demo.accounts';
const SESSION = 'rw.demo.session';
const ITERATIONS = 60_000;

const toHex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const fromHex = (h: string) => new Uint8Array(h.match(/.{2}/g)!.map((x) => parseInt(x, 16)));

async function hashPassword(password: string, saltHex: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations: ITERATIONS },
    key,
    256,
  );
  return toHex(bits);
}

function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export class DemoAuth implements AuthService {
  readonly mode = 'demo' as const;
  private listeners = new Set<(u: AuthUser | null) => void>();

  private accounts(): DemoAccount[] {
    try {
      const v = JSON.parse(localStorage.getItem(ACCOUNTS) ?? '[]');
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  }
  private saveAccounts(a: DemoAccount[]) {
    localStorage.setItem(ACCOUNTS, JSON.stringify(a));
  }
  private toUser(a: DemoAccount): AuthUser {
    return { id: a.id, email: a.email, display_name: a.display_name };
  }
  private emit(u: AuthUser | null) {
    this.listeners.forEach((cb) => cb(u));
  }

  async getUser() {
    const id = localStorage.getItem(SESSION);
    const acc = id ? this.accounts().find((a) => a.id === id) : undefined;
    return acc ? this.toUser(acc) : null;
  }

  onChange(cb: (u: AuthUser | null) => void) {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  async signUp({ email, password, displayName, uiLang }: SignUpInput) {
    const e = emailSchema.safeParse(email);
    if (!e.success) throw new AuthError('invalid_email');
    if (!passwordSchema.safeParse(password).success) throw new AuthError('weak_password');
    const normalized = e.data.toLowerCase();
    const accounts = this.accounts();
    if (accounts.some((a) => a.email === normalized)) throw new AuthError('email_taken');
    const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
    const acc: DemoAccount = {
      id: uuid(),
      email: normalized,
      display_name: displayName?.trim() || null,
      salt,
      hash: await hashPassword(password, salt),
      created_at: new Date().toISOString(),
    };
    this.saveAccounts([...accounts, acc]);
    // like the Supabase trigger: the profile starts with the language chosen at sign-up
    await new LocalUserRepo(acc.id).updateProfile({ display_name: acc.display_name, ui_lang: uiLang ?? 'kk' });
    localStorage.setItem(SESSION, acc.id);
    const user = this.toUser(acc);
    this.emit(user);
    return { user, needsConfirmation: false };
  }

  async signIn({ email, password }: { email: string; password: string }) {
    const normalized = email.trim().toLowerCase();
    const acc = this.accounts().find((a) => a.email === normalized);
    // same error for unknown email and wrong password (no account enumeration)
    if (!acc || !timingSafeEqual(await hashPassword(password, acc.salt), acc.hash)) throw new AuthError('invalid_credentials');
    localStorage.setItem(SESSION, acc.id);
    const user = this.toUser(acc);
    this.emit(user);
    return user;
  }

  async signOut() {
    localStorage.removeItem(SESSION);
    this.emit(null);
  }

  async resetPassword(email: string) {
    if (!emailSchema.safeParse(email).success) throw new AuthError('invalid_email');
    // Demo mode cannot send e-mail; the UI explains this. Always resolves (no account enumeration).
  }

  async updatePassword(password: string) {
    if (!passwordSchema.safeParse(password).success) throw new AuthError('weak_password');
    const user = await this.getUser();
    if (!user) throw new AuthError('invalid_credentials');
    const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await hashPassword(password, salt);
    this.saveAccounts(this.accounts().map((a) => (a.id === user.id ? { ...a, salt, hash } : a)));
  }

  async deleteAccount() {
    const user = await this.getUser();
    if (!user) return;
    this.saveAccounts(this.accounts().filter((a) => a.id !== user.id));
    localStorage.removeItem(storageKey(user.id));
    localStorage.removeItem(SESSION);
    this.emit(null);
  }
}
