# R&W Prep

**IELTS Reading және Writing дайындығы** — a PWA for IELTS Academic Reading and Writing
(no Speaking / Listening). Final project for Lab 10–12.

The interface is styled after early-2000s websites: a 1024 px three-column page (yellow menu on the left,
content in the centre, an olive "news" column on the right), thick black borders, Verdana text, cartoon
headings, Windows 98 grey buttons, pixel icons and NEW! / FREE! / HOT! badges. Below 832 px the columns
stack into one. There is a single light theme.

## Quick start

```bash
npm install
npx playwright install chromium   # once, for e2e tests
npm run dev                        # http://localhost:5173
```

Without `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` the app runs in **demo mode**
(content from `content/*.json`, user data in `localStorage`). See `.env.example`.

| Script | What it does |
| --- | --- |
| `npm run dev` | dev server |
| `npm run build` | typecheck + production build (PWA service worker included) |
| `npm test` | unit tests (Vitest): contrast of all colour tokens, i18n parity, components, helpers |
| `npm run test:e2e` | Playwright at 390×844 + axe (WCAG 2.1 AA, 0 serious/critical); always builds in demo mode, even when `.env.local` has Supabase keys |
| `npm run icons` | regenerate favicon / PWA icons from `public/logo.svg` |
| `npm run lint` | ESLint |

## Backend: Supabase or demo mode

| Mode | When | Content | User data & auth |
| --- | --- | --- | --- |
| **demo** | `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` empty | `content/**/*.json`, bundled as lazy chunks | `localStorage` (accounts hashed with PBKDF2) |
| **supabase** | both variables set | Postgres tables (filled by `npm run seed`) | Supabase Auth + tables protected by RLS |

Both modes implement the same interfaces (`src/data/types.ts`: `ContentRepo`, `UserRepo`, `AuthService`),
so the UI never knows which backend it talks to. A guest's favorites, history and essays are moved into the
account after sign-up/sign-in (`src/data/migrate.ts`, idempotent).

### Connecting Supabase

1. Create a project at supabase.com → *Project Settings → API*.
2. Run the migration: SQL editor → paste `supabase/migrations/20261118000001_init.sql`
   (or `npx supabase link && npx supabase db push`).
3. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and
   `SUPABASE_SERVICE_ROLE_KEY`.
4. `npm run seed` — validates all content with Zod and upserts it (rows removed from `content/` are deleted).
5. *Authentication → URL Configuration*: set the Site URL to the app origin and add
   `<origin>/auth/update-password` to the redirect URLs (target of the password-reset e-mail).

`SUPABASE_SERVICE_ROLE_KEY` is read only by the Node seed script. The Vite config refuses to build if it is
exposed through a `VITE_` variable.

| Command | What it does |
| --- | --- |
| `npm run content:check` | validate `content/` and print statistics (no network) |
| `npm run seed` | validate and upload content to Supabase |
| `npm run seed -- --sql` | validate and write `supabase/seed.sql` (for `supabase db reset`) |

### Content layout

```
content/categories.json                    sections (grammar / writing / reading)
content/lessons/<section>/<category>.json  { category_id, lessons: [...] } — blocks + questions
content/passages/<id>.json                 paragraphs A, B, C… + question groups with evidence
content/writing-tasks.json                 Task 1 (with hypothetical chart_data) and Task 2 prompts
content/word-lists.json                    linking / trend / informal→formal / synonyms
content/mock-tests.json                    full Reading test: 3 passages, 40 questions
```

Validation (`src/content/schema.ts`, `src/content/bundle.ts`) rejects, among other things: a grammar lesson
without rule / examples / table / tip blocks, fewer than 5 examples, fewer or more than 5–8
questions, a question without an explanation, an MCQ answer that is not an option, an accepted answer longer
than its word limit, a passage outside 700–900 words or with fewer than 13 questions or 3 types, and **an
evidence quote that does not appear in the cited paragraph**.

### Database

RLS: content tables are readable by everyone and writable only with the service role; `profiles`,
`favorites`, `attempts` and `essays` are visible only to their owner. `scripts/db.test.ts` runs the real
migration on PGlite (Postgres in WASM) and checks the policies, triggers and constraints.

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "trigger creates"
  AUTH_USERS ||--o{ FAVORITES : has
  AUTH_USERS ||--o{ ATTEMPTS : has
  AUTH_USERS ||--o{ ESSAYS : writes
  CATEGORIES ||--o{ LESSONS : contains
  CATEGORIES ||--o{ QUESTIONS : "category test"
  LESSONS ||--o{ QUESTIONS : "self-check"
  PASSAGES ||--o{ QUESTIONS : "reading"
  LESSONS ||--o{ FAVORITES : "♡"
  LESSONS ||--o{ WRITING_TASKS : "guide for"
  WRITING_TASKS ||--o{ ESSAYS : "answered by"
  MOCK_TESTS }o--|{ PASSAGES : "3 passages"

  PROFILES {
    uuid id PK "= auth.uid()"
    text display_name
    numeric target_band
    date exam_date
    text ui_lang
    jsonb a11y
    timestamptz created_at
  }
  CATEGORIES {
    text id PK
    text section "grammar|writing|reading"
    text slug
    text title
    text title_kk
    text title_ru
    text icon
    int sort_order
  }
  LESSONS {
    text id PK
    text category_id FK
    text slug
    text title
    text level "A2-C1"
    text summary_kk
    jsonb blocks
    int read_minutes
    int sort_order
  }
  QUESTIONS {
    text id PK
    text lesson_id FK
    text category_id FK
    text passage_id FK
    text type
    text prompt
    jsonb options
    jsonb answer
    int word_limit
    text explanation
    jsonb evidence
    text group_key
    text instructions
    int sort_order
  }
  PASSAGES {
    text id PK
    text slug
    text title
    text topic
    text level
    text body_md
    int word_count
    int minutes
    bool is_mock
  }
  WRITING_TASKS {
    text id PK
    text task
    text type
    text topic
    text prompt
    jsonb chart_data
    int min_words
    text guide_lesson_id FK
  }
  WORD_LISTS {
    text id PK
    text kind "linking|trend|informal|synonyms"
    jsonb data
  }
  MOCK_TESTS {
    text id PK
    text title
    text_array passage_ids
    int minutes
  }
  FAVORITES {
    uuid user_id PK
    text lesson_id PK
    timestamptz created_at
  }
  ATTEMPTS {
    uuid id PK
    uuid user_id FK
    text kind
    text ref_id
    int score
    int total
    jsonb answers
    int duration_sec
    timestamptz created_at
  }
  ESSAYS {
    uuid id PK
    uuid user_id FK
    text task_id FK
    text text
    int word_count
    int duration_sec
    jsonb checks
    text status
    timestamptz updated_at
  }
```

## Retro assets

| Path | What it is |
| --- | --- |
| `public/retro/*.svg` | pixel icons (house, book, pen, abc, user, star, bulb, news, poll, smile, heart, clock) and the "under construction" sign |
| `public/memes/*.svg` | placeholder memes about English grammar; replace the files to change the pictures |
| `src/content/memes.ts` | meme data: image, English caption, alt text and a short rule in Kazakh and Russian; a random one is shown |

Animations (twinkling stars, glowing bulb, wiggling sign) are CSS, run at most ~4 s and stop with the
"reduce motion" setting or the system preference.

## Figma

The Figma file has three pages (Starter plan limit): **UI Kit** (cover, foundations, icons, core, retro and
forms/feedback/layout components), **Screens** (mobile 390 px flows and desktop 1024 px) and **UX Flow**.

`tools/figma-finish/` is a local development plugin that adds the account, mock-test, status and extra desktop
screens and fixes the Home screens (pixel-star section titles, HOT/FREE/NEW badges, centred hero, full-height
mobile frames). Run it in Figma Desktop: *Plugins → Development → Import plugin from manifest…*, pick
`tools/figma-finish/manifest.json`, then run it in the file. It is safe to run again: it replaces its own sections.

## Structure

```
public/logo.svg, favicon.*, icons/   brand + PWA icons (generated by scripts/gen-icons.mjs)
public/retro/, public/memes/          pixel icons and meme pictures
content/                              learning content (JSON, validated by Zod)
supabase/migrations/                  schema, RLS, triggers, functions
scripts/seed.ts, sql.ts, db.test.ts   seed / SQL generation / database tests
src/content/                          content schemas, bundle validation, sources → rows
src/data/                             repositories (demo + Supabase), auth, guest migration, search
src/data/hooks.ts                     TanStack Query hooks used by the screens (content, favourites, profile, search)
src/styles/tokens.css                 colour tokens of the single retro theme, Atkinson font option
src/i18n/{kk,ru}.json                 all UI strings (Kazakh default, Russian)
src/lib/a11y.ts, A11yProvider.tsx     accessibility settings
src/lib/essay-check.ts                rule-based feedback on essays (form only, not a band score); samples must pass it
src/components/writing/*              essay editor (timer, word count, autosave), results, task list
src/lib/quiz.ts                       quiz engine: seeded option shuffle, grading, approximate Reading band
src/components/quiz/*                 question view (radios / select / text), practice quiz runner
src/components/reading/*              timed Reading test (passage or 3-part mock), evidence highlighting
src/components/ui/*                   UI Kit components
src/components/lesson/*               lesson blocks, lesson list, text-to-speech button
src/components/charts/TaskChart.tsx   Task 1 visuals (line, bar, pie, table, process, map, mixed) with text alternatives
src/components/settings/*             language and accessibility settings (profile)
src/components/layout/*               three-column shell: side menu with search, news column (tip, word, meme, poll),
                                      footer, skip link, offline banner, page header, profile sync, migration notice
src/components/retro/RetroBits.tsx    pixel icons, NEW!/FREE!/HOT! badges, meme card, "under construction" sign
src/pages/                            screens (/ui-kit lists every component)
e2e/                                  Playwright + axe
```

## Notes

- Atkinson Hyperlegible has no Cyrillic glyphs: with the accessibility font enabled, English learning
  content uses Atkinson and the Kazakh/Russian interface falls back to Verdana.
- Chewy (logo) has no Cyrillic either; Kazakh/Russian headings use Comic Sans MS (or the closest system
  cartoon font).
