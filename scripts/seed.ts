/*
 * npm run seed               validate content/ and upload it to Supabase (service_role key from .env.local)
 * npm run seed -- --check    validate only, print statistics (no network)
 * npm run seed -- --sql      validate and write supabase/seed.sql (for `supabase db reset`)
 *
 * The service_role key bypasses RLS: it is read only here (Node), never by the Vite client.
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { buildContent, type ContentRows } from '../src/content/bundle';
import { readContentFiles } from './content-files';
import { contentToSql, TABLE_ORDER } from './sql';

const args = new Set(process.argv.slice(2));
const root = path.resolve(import.meta.dirname, '..');

function stats(rows: ContentRows) {
  const grammarCats = new Set(rows.categories.filter((c) => c.section === 'grammar').map((c) => c.id));
  const grammarLessons = rows.lessons.filter((l) => grammarCats.has(l.category_id));
  return {
    categories: rows.categories.length,
    'grammar lessons': grammarLessons.length,
    'all lessons': rows.lessons.length,
    passages: rows.passages.filter((p) => !p.is_mock).length,
    'mock passages': rows.passages.filter((p) => p.is_mock).length,
    questions: rows.questions.length,
    'writing tasks (task1/task2)': `${rows.writing_tasks.filter((t) => t.task === 'task1').length}/${rows.writing_tasks.filter((t) => t.task === 'task2').length}`,
    'word lists': rows.word_lists.length,
    'mock tests': rows.mock_tests.length,
  };
}

async function main() {
  const { rows, issues } = buildContent(readContentFiles(root));
  if (issues.length) {
    console.error(`✗ ${issues.length} content issue(s):`);
    for (const i of issues) console.error(`  ${i.file}${i.path ? ` › ${i.path}` : ''}: ${i.message}`);
    process.exit(1);
  }
  console.log('✓ content is valid');
  console.table(stats(rows));

  if (args.has('--check')) return;

  if (args.has('--sql')) {
    const file = path.join(root, 'supabase', 'seed.sql');
    writeFileSync(file, contentToSql(rows));
    console.log(`✓ wrote ${path.relative(root, file)}`);
    return;
  }

  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('✗ Set VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local (see .env.example).');
    process.exit(1);
  }
  if (Object.entries(process.env).some(([k, v]) => k.startsWith('VITE_') && v === key)) {
    console.error('✗ The service_role key is exposed through a VITE_ variable. Remove it — VITE_ vars are shipped to the browser.');
    process.exit(1);
  }

  const db = createClient(url, key, { auth: { persistSession: false } });
  for (const table of TABLE_ORDER) {
    const list = rows[table] as unknown as Record<string, unknown>[];
    for (let i = 0; i < list.length; i += 200) {
      const { error } = await db.from(table).upsert(list.slice(i, i + 200), { onConflict: 'id' });
      if (error) throw new Error(`${table}: ${error.message}`);
    }
    console.log(`  ↑ ${table}: ${list.length}`);
  }
  // remove rows that were deleted from content/
  for (const table of [...TABLE_ORDER].reverse()) {
    const ids = (rows[table] as unknown as { id: string }[]).map((r) => r.id);
    const q = db.from(table).delete();
    const { error, count } = await (ids.length ? q.not('id', 'in', `(${ids.map((x) => `"${x}"`).join(',')})`) : q.neq('id', ''));
    if (error) throw new Error(`${table} cleanup: ${error.message}`);
    if (count) console.log(`  ✗ ${table}: removed ${count} stale row(s)`);
  }
  console.log('✓ seed complete');
}

main().catch((e) => {
  console.error('✗', e.message ?? e);
  process.exit(1);
});
