import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { buildContent, type ContentRows } from '../content/bundle';
import { LocalContentRepo } from './content-local';
import { SupabaseContentRepo } from './content-supabase';
import { DemoAuth } from './auth-demo';
import { SupabaseAuth } from './auth-supabase';
import { LocalUserRepo } from './user-local';
import { SupabaseUserRepo } from './user-supabase';
import type { AuthService, AuthUser, ContentRepo, UserRepo } from './types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Demo mode = no Supabase keys: content from content/*.json, user data in localStorage. */
export const backend: 'supabase' | 'demo' = url && anonKey ? 'supabase' : 'demo';

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!url || !anonKey) throw new Error('Supabase is not configured');
  client ??= createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  return client;
}

/** Loads all content/*.json lazily (separate chunks, precached by the service worker). */
export async function loadLocalContent(): Promise<ContentRows> {
  const loaders = import.meta.glob('/content/**/*.json', { import: 'default' });
  const entries = await Promise.all(Object.entries(loaders).map(async ([path, load]) => [path, await load()] as const));
  const { rows, issues } = buildContent(Object.fromEntries(entries));
  if (issues.length && import.meta.env.DEV) {
    console.warn(`[content] ${issues.length} issue(s) — run "npm run seed -- --check"`, issues.slice(0, 10));
  }
  return rows;
}

let contentRepo: ContentRepo | null = null;
export function content(): ContentRepo {
  contentRepo ??= backend === 'supabase' ? new SupabaseContentRepo(supabase()) : new LocalContentRepo(loadLocalContent());
  return contentRepo;
}

let authService: AuthService | null = null;
export function auth(): AuthService {
  authService ??= backend === 'supabase' ? new SupabaseAuth(supabase()) : new DemoAuth();
  return authService;
}

export const guestRepo = () => new LocalUserRepo('guest');

export function userRepoFor(user: AuthUser | null): UserRepo {
  if (!user) return guestRepo();
  if (backend === 'supabase') return new SupabaseUserRepo(supabase(), user.id);
  return new LocalUserRepo(user.id, { display_name: user.display_name });
}

export * from './types';
