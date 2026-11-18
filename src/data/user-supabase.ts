import type { SupabaseClient } from '@supabase/supabase-js';
import { unwrap } from './content-supabase';
import type { Attempt, Essay, EssayInput, Favorite, NewAttempt, Profile, ProfilePatch } from './schema';
import type { UserRepo } from './types';
import { uuid } from './user-local';

/** User data in Supabase. RLS guarantees a user only ever sees their own rows. */
export class SupabaseUserRepo implements UserRepo {
  readonly kind = 'supabase' as const;
  constructor(
    private db: SupabaseClient,
    private userId: string,
  ) {}

  async getProfile() {
    return unwrap<Profile | null>(await this.db.from('profiles').select('*').eq('id', this.userId).maybeSingle());
  }
  async updateProfile(patch: ProfilePatch) {
    return unwrap<Profile | null>(await this.db.from('profiles').update(patch).eq('id', this.userId).select().maybeSingle());
  }

  async favorites() {
    return unwrap<Favorite[]>(
      await this.db.from('favorites').select('lesson_id, created_at').eq('user_id', this.userId).order('created_at', { ascending: false }),
    );
  }
  async setFavorite(lessonId: string, on: boolean) {
    if (on) {
      unwrap(
        await this.db
          .from('favorites')
          .upsert({ user_id: this.userId, lesson_id: lessonId }, { onConflict: 'user_id,lesson_id', ignoreDuplicates: true }),
      );
    } else {
      unwrap(await this.db.from('favorites').delete().eq('user_id', this.userId).eq('lesson_id', lessonId));
    }
  }

  async attempts() {
    return unwrap<Attempt[]>(
      await this.db
        .from('attempts')
        .select('id, kind, ref_id, score, total, answers, duration_sec, created_at')
        .eq('user_id', this.userId)
        .order('created_at', { ascending: false })
        .limit(500),
    );
  }
  async addAttempt(a: NewAttempt) {
    const row = { ...a, id: a.id ?? uuid(), user_id: this.userId };
    return unwrap<Attempt>(
      await this.db.from('attempts').upsert(row, { onConflict: 'id', ignoreDuplicates: false }).select().single(),
    );
  }

  async essays() {
    return unwrap<Essay[]>(
      await this.db.from('essays').select('*').eq('user_id', this.userId).order('updated_at', { ascending: false }),
    );
  }
  async essay(id: string) {
    return unwrap<Essay | null>(await this.db.from('essays').select('*').eq('id', id).maybeSingle());
  }
  async saveEssay(e: EssayInput) {
    const row = { ...e, id: e.id ?? uuid(), user_id: this.userId };
    return unwrap<Essay>(await this.db.from('essays').upsert(row, { onConflict: 'id' }).select().single());
  }
  async deleteEssay(id: string) {
    unwrap(await this.db.from('essays').delete().eq('id', id).eq('user_id', this.userId));
  }
}
