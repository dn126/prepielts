// @vitest-environment node
/**
 * Runs the real migration on PGlite (Postgres compiled to WASM) with a minimal stand-in for
 * Supabase's auth schema and roles, then checks constraints, triggers and RLS policies.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { buildContent } from '../src/content/bundle';
import { readContentFiles } from './content-files';
import { contentToSql } from './sql';

const root = path.resolve(import.meta.dirname, '..');
const A = '00000000-0000-4000-8000-00000000000a';
const B = '00000000-0000-4000-8000-00000000000b';

// What Supabase provides before user migrations run
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb not null default '{}');
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

let db: PGlite;
const content = buildContent(readContentFiles(root));

async function as<T>(who: 'anon' | string, fn: () => Promise<T>): Promise<T> {
  if (who === 'anon') await db.exec(`set role anon; set request.jwt.claim.sub = '';`);
  else await db.exec(`set role authenticated; set request.jwt.claim.sub = '${who}';`);
  try {
    return await fn();
  } finally {
    await db.exec(`reset role; set request.jwt.claim.sub = '';`);
  }
}
const count = async (sql: string, params: unknown[] = []) =>
  Number((await db.query<{ n: number }>(`select count(*)::int as n from (${sql}) t`, params)).rows[0].n);

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  const dir = path.join(root, 'supabase', 'migrations');
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(path.join(dir, f), 'utf8'));
  await db.exec(contentToSql(content.rows));
  await db.exec(`
    insert into auth.users (id, email, raw_user_meta_data) values
      ('${A}', 'a@test.kz', '{"display_name": "Aru", "ui_lang": "ru"}'),
      ('${B}', 'b@test.kz', '{}');
  `);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('content', () => {
  it('content files are valid', () => {
    expect(content.issues).toEqual([]);
  });

  it('seed loads every row and is idempotent', async () => {
    await db.exec(contentToSql(content.rows));
    expect(await count('select * from categories')).toBe(content.rows.categories.length);
    expect(await count('select * from lessons')).toBe(content.rows.lessons.length);
    expect(await count('select * from questions')).toBe(content.rows.questions.length);
    expect(await count('select * from passages')).toBe(content.rows.passages.length);
  });

  it('anon can read content but not write it', async () => {
    await as('anon', async () => {
      expect(await count('select * from lessons')).toBe(content.rows.lessons.length);
      await expect(
        db.query(`insert into categories (id, section, slug, title, title_kk, title_ru) values ('x','grammar','x','x','x','x')`),
      ).rejects.toThrow(/row-level security/);
      await db.query(`update lessons set title = 'hacked'`); // silently affects 0 rows
      await db.query(`delete from questions`);
    });
    expect(await count(`select * from lessons where title = 'hacked'`)).toBe(0);
    expect(await count('select * from questions')).toBe(content.rows.questions.length);
  });

  it('signed-in users cannot write content either', async () => {
    await as(A, async () => {
      await expect(db.query(`insert into word_lists (id, kind, data) values ('x', 'trend', '[]')`)).rejects.toThrow(/row-level security/);
    });
  });

  it('random_questions returns grammar questions only, at most n', async () => {
    const r = await as('anon', () => db.query<{ lesson_id: string | null }>('select * from random_questions(3)'));
    expect(r.rows.length).toBeLessThanOrEqual(3);
    expect(r.rows.every((q) => q.lesson_id !== null)).toBe(true);
  });

  it('questions must belong to exactly one lesson or passage', async () => {
    await expect(
      db.query(`insert into questions (id, type, prompt, answer, explanation) values ('orphan', 'gap', 'p', '["a"]', 'long enough text')`),
    ).rejects.toThrow(/check constraint/);
  });
});

describe('user data & RLS', () => {
  const lessonId = content.rows.lessons[0]?.id ?? 'present-perfect';
  const taskId = 'rls-test-task';

  beforeAll(async () => {
    // a writing task to attach essays to (content is written by the owner/service role)
    const guide = content.rows.lessons[0].id;
    await db.exec(`
      insert into categories (id, section, slug, title, title_kk, title_ru) values ('rls-writing', 'writing', 'rls', 't', 't', 't') on conflict do nothing;
      insert into lessons (id, category_id, slug, title, level, summary_kk, blocks, read_minutes)
        values ('rls-guide', 'rls-writing', 'rls-guide', 'g', 'B1', 'Сабақ.', '[]', 3) on conflict do nothing;
      insert into writing_tasks (id, task, type, topic, prompt, min_words, guide_lesson_id)
        values ('${taskId}', 'task2', 'opinion', 'education', 'Prompt', 250, 'rls-guide') on conflict do nothing;
    `);
    void guide;
  });

  it('profile is created by the sign-up trigger with metadata', async () => {
    const r = await db.query<{ display_name: string; ui_lang: string }>(`select display_name, ui_lang from profiles where id = $1`, [A]);
    expect(r.rows[0]).toEqual({ display_name: 'Aru', ui_lang: 'ru' });
    const rb = await db.query<{ display_name: string | null; ui_lang: string }>(`select display_name, ui_lang from profiles where id = $1`, [B]);
    expect(rb.rows[0]).toEqual({ display_name: null, ui_lang: 'kk' });
  });

  it('a user sees and edits only their own profile', async () => {
    await as(A, async () => {
      expect(await count('select * from profiles')).toBe(1);
      await db.query(`update profiles set target_band = 7.5`);
    });
    await as(B, async () => {
      await db.query(`update profiles set display_name = 'evil' where id = $1`, [A]);
    });
    const r = await db.query<{ target_band: string; display_name: string }>(`select target_band, display_name from profiles where id = $1`, [A]);
    expect(Number(r.rows[0].target_band)).toBe(7.5);
    expect(r.rows[0].display_name).toBe('Aru');
    await as('anon', async () => expect(await count('select * from profiles')).toBe(0));
  });

  it('band must be 4–9 in steps of 0.5', async () => {
    await as(A, async () => {
      await expect(db.query(`update profiles set target_band = 7.3`)).rejects.toThrow(/check constraint/);
      await expect(db.query(`update profiles set target_band = 9.5`)).rejects.toThrow(/numeric field overflow|check constraint/);
    });
  });

  it('favorites, attempts and essays are private to the owner', async () => {
    await as(A, async () => {
      await db.query(`insert into favorites (lesson_id) values ($1)`, [lessonId]);
      await db.query(`insert into attempts (kind, ref_id, score, total) values ('lesson', $1, 5, 7)`, [lessonId]);
      await db.query(`insert into essays (task_id, text, word_count) values ($1, 'Some text', 2)`, [taskId]);
      expect(await count('select * from favorites')).toBe(1);
    });
    await as(B, async () => {
      expect(await count('select * from favorites')).toBe(0);
      expect(await count('select * from attempts')).toBe(0);
      expect(await count('select * from essays')).toBe(0);
      // cannot write rows on behalf of A
      await expect(db.query(`insert into favorites (user_id, lesson_id) values ($1, $2)`, [A, lessonId])).rejects.toThrow(
        /row-level security/,
      );
      await expect(
        db.query(`insert into attempts (user_id, kind, score, total) values ($1, 'random', 1, 1)`, [A]),
      ).rejects.toThrow(/row-level security/);
      // cannot modify A's essay
      await db.query(`update essays set text = 'hacked'`);
      await db.query(`delete from essays`);
    });
    expect(await count(`select * from essays where user_id = $1 and text = 'Some text'`, [A])).toBe(1);
    await as('anon', async () => {
      expect(await count('select * from essays')).toBe(0);
      await expect(db.query(`insert into favorites (lesson_id) values ($1)`, [lessonId])).rejects.toThrow();
    });
  });

  it('constraints reject impossible data', async () => {
    await as(A, async () => {
      await expect(db.query(`insert into attempts (kind, score, total) values ('lesson', 8, 7)`)).rejects.toThrow(/check constraint/);
      await expect(db.query(`insert into attempts (kind, score, total) values ('speaking', 1, 1)`)).rejects.toThrow(/check constraint/);
      await expect(db.query(`insert into essays (task_id, status) values ($1, 'published')`, [taskId])).rejects.toThrow(/check constraint/);
      await expect(db.query(`insert into favorites (lesson_id) values ('no-such-lesson')`)).rejects.toThrow(/foreign key/);
    });
  });

  it('essays.updated_at is maintained by a trigger', async () => {
    const before = await db.query<{ updated_at: Date }>(`select updated_at from essays where user_id = $1`, [A]);
    await new Promise((r) => setTimeout(r, 20));
    await as(A, () => db.query(`update essays set text = 'Edited text', word_count = 2`));
    const after = await db.query<{ updated_at: Date }>(`select updated_at from essays where user_id = $1`, [A]);
    expect(after.rows[0].updated_at.getTime()).toBeGreaterThan(before.rows[0].updated_at.getTime());
  });

  it('delete_my_account removes the user and all their data, and only theirs', async () => {
    await as(B, () => db.query(`insert into favorites (lesson_id) values ($1)`, [lessonId]));
    await as('anon', async () => {
      await expect(db.query(`select delete_my_account()`)).rejects.toThrow(/permission denied/);
    });
    await as(A, () => db.query(`select delete_my_account()`));
    expect(await count(`select * from auth.users where id = $1`, [A])).toBe(0);
    for (const t of ['profiles', 'favorites', 'attempts', 'essays']) {
      expect(await count(`select * from ${t} where ${t === 'profiles' ? 'id' : 'user_id'} = $1`, [A]), t).toBe(0);
    }
    expect(await count(`select * from favorites where user_id = $1`, [B])).toBe(1);
  });
});
