import type { LocalUserRepo } from './user-local';
import type { UserRepo } from './types';

export interface MigrationResult {
  favorites: number;
  attempts: number;
  essays: number;
}

/**
 * Moves guest data (favorites, history, essays) into the signed-in account.
 * Idempotent: ids are kept, so running it twice does not duplicate anything.
 * Guest storage is cleared only after everything was written.
 */
export async function migrateGuestData(guest: LocalUserRepo, target: UserRepo): Promise<MigrationResult> {
  const data = guest.read();
  const existingFav = new Set((await target.favorites()).map((f) => f.lesson_id));
  let favorites = 0;
  for (const f of data.favorites) {
    if (existingFav.has(f.lesson_id)) continue;
    await target.setFavorite(f.lesson_id, true);
    favorites++;
  }
  for (const a of data.attempts) await target.addAttempt(a);
  for (const e of data.essays) await target.saveEssay(e);

  const p = data.profile;
  const patch = Object.fromEntries(
    Object.entries({ target_band: p.target_band, exam_date: p.exam_date, a11y: p.a11y, ui_lang: p.ui_lang }).filter(
      ([, v]) => v !== undefined && v !== null,
    ),
  );
  if (Object.keys(patch).length) await target.updateProfile(patch);

  guest.clear();
  return { favorites, attempts: data.attempts.length, essays: data.essays.length };
}
