import { readContentFiles } from '../../scripts/content-files';
import { buildContent } from '../content/bundle';
import { LocalContentRepo } from './content-local';
import { LocalUserRepo, storageKey } from './user-local';
import { DemoAuth } from './auth-demo';
import { migrateGuestData } from './migrate';
import { mapAuthError } from './auth-supabase';
import { fieldErrors, signUpSchema } from './validation';
import { AuthError } from './types';

const rows = buildContent(readContentFiles()).rows;

describe('LocalContentRepo (demo mode)', () => {
  const repo = new LocalContentRepo(rows, () => 0.42);

  it('lists categories by section in order', async () => {
    const g = await repo.categories('grammar');
    expect(g.length).toBeGreaterThanOrEqual(14);
    expect(g.map((c) => c.sort_order)).toEqual([...g.map((c) => c.sort_order)].sort((a, b) => a - b));
    expect((await repo.categories('writing')).every((c) => c.section === 'writing')).toBe(true);
  });
  it('finds a lesson with its questions', async () => {
    const l = await repo.lesson('present-perfect');
    expect(l?.title).toBe('Present Perfect');
    const qs = await repo.questions({ lessonId: 'present-perfect' });
    expect(qs.length).toBeGreaterThanOrEqual(5);
    const cat = await repo.questions({ categoryId: 'perfect-tenses' });
    expect(cat.length).toBeGreaterThanOrEqual(qs.length);
    expect(qs.every((q) => cat.some((c) => c.id === q.id))).toBe(true);
    expect(cat.every((q) => q.category_id === 'perfect-tenses')).toBe(true);
  });
  it('random questions come from grammar lessons, capped', async () => {
    const qs = await repo.randomQuestions(3);
    expect(qs).toHaveLength(3);
    expect(qs.every((q) => q.lesson_id)).toBe(true);
  });
  it('search finds lessons in Latin and Kazakh', async () => {
    expect((await repo.search('present perfect'))[0]?.href).toBe('/grammar/perfect-tenses/present-perfect');
    expect((await repo.search('PERFECT')).map((h) => h.id)).toContain('present-perfect');
    expect((await repo.search('трендтерді')).some((h) => h.id === 'present-perfect')).toBe(true);
    // a title that starts with the query ranks above one that only contains it
    expect((await repo.search('passive'))[0]?.title).toMatch(/^Passive/);
    expect(await repo.search('zzzz-nothing')).toEqual([]);
    expect(await repo.search('   ')).toEqual([]);
  });
  it('unknown slug → null', async () => {
    expect(await repo.lesson('nope')).toBeNull();
    expect(await repo.passage('nope')).toBeNull();
  });
});

describe('LocalUserRepo', () => {
  it('favorites toggle and stay unique', async () => {
    const r = new LocalUserRepo('guest');
    await r.setFavorite('present-perfect', true);
    await r.setFavorite('present-perfect', true);
    expect(await r.favorites()).toHaveLength(1);
    await r.setFavorite('present-perfect', false);
    expect(await r.favorites()).toHaveLength(0);
  });
  it('stores attempts newest first and validates them', async () => {
    const r = new LocalUserRepo('guest');
    await r.addAttempt({ kind: 'lesson', ref_id: 'x', score: 3, total: 5, answers: [], duration_sec: 40, created_at: '2026-01-01T00:00:00Z' });
    await r.addAttempt({ kind: 'random', ref_id: null, score: 5, total: 5, answers: [], duration_sec: 60 });
    const list = await r.attempts();
    expect(list[0].kind).toBe('random');
    await expect(r.addAttempt({ kind: 'lesson', ref_id: 'x', score: 9, total: 5, answers: [], duration_sec: 1 })).rejects.toThrow();
  });
  it('saves essays (create, then update keeps id and created_at)', async () => {
    const r = new LocalUserRepo('guest');
    const e1 = await r.saveEssay({ task_id: 't', text: 'Draft', word_count: 1, duration_sec: 10 });
    const e2 = await r.saveEssay({ id: e1.id, task_id: 't', text: 'Draft two', word_count: 2, duration_sec: 20, status: 'checked', checks: [] });
    expect(e2.id).toBe(e1.id);
    expect(e2.created_at).toBe(e1.created_at);
    expect(e2.status).toBe('checked');
    expect(await r.essays()).toHaveLength(1);
  });
  it('survives corrupted storage and keeps a backup', async () => {
    localStorage.setItem(storageKey('guest'), '{not json');
    const r = new LocalUserRepo('guest');
    expect(await r.favorites()).toEqual([]);
    expect(localStorage.getItem(`${storageKey('guest')}.corrupt`)).toBe('{not json');
  });
});

describe('DemoAuth', () => {
  it('sign up → sign out → sign in; errors for taken email and wrong password', async () => {
    const auth = new DemoAuth();
    const events: (string | null)[] = [];
    auth.onChange((u) => events.push(u?.email ?? null));

    const { user } = await auth.signUp({ email: 'Aru@Mail.kz', password: 'secret123', displayName: 'Aru' });
    expect(user?.email).toBe('aru@mail.kz');
    expect(await auth.getUser()).toMatchObject({ email: 'aru@mail.kz', display_name: 'Aru' });
    await expect(auth.signUp({ email: 'aru@mail.kz', password: 'another123' })).rejects.toMatchObject({ code: 'email_taken' });

    await auth.signOut();
    expect(await auth.getUser()).toBeNull();
    await expect(auth.signIn({ email: 'aru@mail.kz', password: 'wrongpass' })).rejects.toMatchObject({ code: 'invalid_credentials' });
    await expect(auth.signIn({ email: 'nobody@mail.kz', password: 'secret123' })).rejects.toMatchObject({ code: 'invalid_credentials' });
    await auth.signIn({ email: ' ARU@mail.kz ', password: 'secret123' });
    expect(events).toEqual(['aru@mail.kz', null, 'aru@mail.kz']);
  });
  it('never stores the password in plain text; updatePassword replaces it', async () => {
    const auth = new DemoAuth();
    await auth.signUp({ email: 'b@mail.kz', password: 'PlainSecret99' });
    await auth.updatePassword('NewSecret123');
    await auth.signOut();
    await expect(auth.signIn({ email: 'b@mail.kz', password: 'PlainSecret99' })).rejects.toMatchObject({ code: 'invalid_credentials' });
    await auth.signIn({ email: 'b@mail.kz', password: 'NewSecret123' });
    await expect(auth.updatePassword('short')).rejects.toMatchObject({ code: 'weak_password' });
    expect(localStorage.getItem('rw.demo.accounts')).not.toContain('PlainSecret99');
  });
  it('new account profile keeps the sign-up language and name', async () => {
    const auth = new DemoAuth();
    const { user } = await auth.signUp({ email: 'ru@mail.kz', password: 'secret123', displayName: 'Аружан', uiLang: 'ru' });
    const p = await new LocalUserRepo(user!.id).getProfile();
    expect(p).toMatchObject({ ui_lang: 'ru', display_name: 'Аружан' });
  });
  it('rejects weak passwords and invalid emails', async () => {
    const auth = new DemoAuth();
    await expect(auth.signUp({ email: 'c@mail.kz', password: 'short' })).rejects.toMatchObject({ code: 'weak_password' });
    await expect(auth.signUp({ email: 'not-an-email', password: 'secret123' })).rejects.toMatchObject({ code: 'invalid_email' });
  });
  it('delete account removes the account and its data', async () => {
    const auth = new DemoAuth();
    const { user } = await auth.signUp({ email: 'd@mail.kz', password: 'secret123' });
    await new LocalUserRepo(user!.id).setFavorite('present-perfect', true);
    await auth.deleteAccount();
    expect(await auth.getUser()).toBeNull();
    expect(localStorage.getItem(storageKey(user!.id))).toBeNull();
    await expect(auth.signIn({ email: 'd@mail.kz', password: 'secret123' })).rejects.toBeInstanceOf(AuthError);
  });
});

describe('guest → account migration', () => {
  it('moves favorites, attempts, essays and is idempotent', async () => {
    const guest = new LocalUserRepo('guest');
    await guest.setFavorite('present-perfect', true);
    await guest.addAttempt({ kind: 'lesson', ref_id: 'present-perfect', score: 4, total: 7, answers: [], duration_sec: 50 });
    await guest.saveEssay({ task_id: 't', text: 'My essay', word_count: 2, duration_sec: 5 });
    await guest.updateProfile({ target_band: 7 });

    const account = new LocalUserRepo('user-1');
    await account.setFavorite('present-perfect', true); // already there
    const r = await migrateGuestData(guest, account);
    expect(r).toEqual({ favorites: 0, attempts: 1, essays: 1 });
    expect(await account.favorites()).toHaveLength(1);
    expect(await account.attempts()).toHaveLength(1);
    expect((await account.getProfile())?.target_band).toBe(7);
    expect(guest.isEmpty()).toBe(true);

    // running again changes nothing
    await migrateGuestData(guest, account);
    expect(await account.attempts()).toHaveLength(1);
    expect(await account.essays()).toHaveLength(1);
  });
});

describe('form validation', () => {
  it('reports each problem with an i18n key', () => {
    const r = signUpSchema.safeParse({ email: 'bad', password: '123', confirm: '1234' });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error)).toEqual({ email: 'errors.email', password: 'errors.passwordMin', confirm: 'errors.passwordsMatch' });
  });
  it('accepts a valid sign-up', () => {
    expect(signUpSchema.safeParse({ email: 'a@b.kz', password: '12345678', confirm: '12345678' }).success).toBe(true);
  });
});

describe('Supabase auth error mapping', () => {
  it('maps codes and messages', () => {
    expect(mapAuthError(Object.assign(new Error('User already registered'), { code: 'user_already_exists' })).code).toBe('email_taken');
    expect(mapAuthError(Object.assign(new Error('Invalid login credentials'), { status: 400 })).code).toBe('invalid_credentials');
    expect(mapAuthError(Object.assign(new Error('x'), { status: 429 })).code).toBe('rate_limited');
    expect(mapAuthError(new TypeError('Failed to fetch')).code).toBe('network');
  });
});
