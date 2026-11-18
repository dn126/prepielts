import { attemptSchema, essaySchema, userDataSchema, type Attempt, type Essay, type EssayInput, type NewAttempt, type Profile, type ProfilePatch, type UserData } from './schema';
import type { UserRepo } from './types';

export function uuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const now = () => new Date().toISOString();
export const storageKey = (ns: string) => `rw.data.${ns}`;
const MAX_ATTEMPTS = 500;

/**
 * User data in localStorage. Used for guests (ns = "guest") and for demo-mode accounts (ns = user id).
 * Corrupted data is moved aside (….corrupt) instead of crashing the app.
 */
export class LocalUserRepo implements UserRepo {
  readonly kind: 'guest' | 'demo';
  constructor(
    private ns: string,
    private profileDefaults: Partial<Profile> = {},
  ) {
    this.kind = ns === 'guest' ? 'guest' : 'demo';
  }

  read(): UserData {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(storageKey(this.ns));
    } catch {
      /* storage blocked */
    }
    if (!raw) return userDataSchema.parse({});
    try {
      const parsed = userDataSchema.safeParse(JSON.parse(raw));
      if (parsed.success) return parsed.data;
    } catch {
      /* invalid JSON */
    }
    try {
      localStorage.setItem(`${storageKey(this.ns)}.corrupt`, raw);
    } catch {
      /* ignore */
    }
    return userDataSchema.parse({});
  }

  private write(d: UserData) {
    try {
      localStorage.setItem(storageKey(this.ns), JSON.stringify(d));
    } catch (e) {
      // QuotaExceeded: drop the oldest attempts and retry once
      d.attempts = d.attempts.slice(0, 100);
      try {
        localStorage.setItem(storageKey(this.ns), JSON.stringify(d));
      } catch {
        throw e;
      }
    }
  }

  private update(fn: (d: UserData) => void) {
    const d = this.read();
    fn(d);
    this.write(d);
    return d;
  }

  clear() {
    try {
      localStorage.removeItem(storageKey(this.ns));
    } catch {
      /* ignore */
    }
  }

  isEmpty() {
    const d = this.read();
    return !d.favorites.length && !d.attempts.length && !d.essays.length;
  }

  async getProfile(): Promise<Profile | null> {
    const p = this.read().profile;
    return {
      id: this.ns,
      display_name: null,
      target_band: null,
      exam_date: null,
      ui_lang: 'kk',
      a11y: {},
      created_at: now(),
      ...this.profileDefaults,
      ...p,
    } as Profile;
  }
  async updateProfile(patch: ProfilePatch) {
    this.update((d) => {
      d.profile = { ...d.profile, ...patch };
    });
    return this.getProfile();
  }

  async favorites() {
    return [...this.read().favorites].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async setFavorite(lessonId: string, on: boolean) {
    this.update((d) => {
      d.favorites = d.favorites.filter((f) => f.lesson_id !== lessonId);
      if (on) d.favorites.push({ lesson_id: lessonId, created_at: now() });
    });
  }

  async attempts() {
    return [...this.read().attempts].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async addAttempt(a: NewAttempt): Promise<Attempt> {
    const attempt = attemptSchema.parse({ ...a, id: a.id ?? uuid(), created_at: a.created_at ?? now() });
    this.update((d) => {
      d.attempts = [attempt, ...d.attempts.filter((x) => x.id !== attempt.id)].slice(0, MAX_ATTEMPTS);
    });
    return attempt;
  }

  async essays() {
    return [...this.read().essays].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }
  async essay(id: string) {
    return this.read().essays.find((e) => e.id === id) ?? null;
  }
  async saveEssay(input: EssayInput): Promise<Essay> {
    let saved!: Essay;
    this.update((d) => {
      const existing = input.id ? d.essays.find((e) => e.id === input.id) : undefined;
      saved = essaySchema.parse({
        checks: null,
        status: 'draft',
        created_at: now(),
        ...existing,
        ...input,
        id: input.id ?? uuid(),
        updated_at: now(),
      });
      d.essays = [saved, ...d.essays.filter((e) => e.id !== saved.id)];
    });
    return saved;
  }
  async deleteEssay(id: string) {
    this.update((d) => {
      d.essays = d.essays.filter((e) => e.id !== id);
    });
  }
}
