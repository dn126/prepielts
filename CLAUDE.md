# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

R&W Prep — mobile-first PWA for IELTS Academic **Reading and Writing only** (never add Speaking or Listening; "Тыңдау" is text-to-speech for accessibility, not a Listening section). University Lab 10–12 project; the full spec, labs and logos are in `reference/`.

## Workflow

- Work in the numbered stages agreed with the user. After each stage (or each content part): run checks (`/stage-check`), commit on `main`, report briefly **in Russian**.
- Stage progress lives in `git log`; README documents setup, seed, data layer and the ER diagram — keep it current when those change.

## Commands

- `npm run content:check` — Zod + cross-file validation of `content/` (no network). Run after any content edit.
- `npm run seed` (`-- --check`, `-- --sql`) — validate and upsert content to Supabase with `SUPABASE_SERVICE_ROLE_KEY` from `.env.local`.
- `npm run test:e2e` builds the app itself (`vite preview` on :4173, viewport 390×844). Single test: `npx playwright test -g "name"`; unit: `npx vitest run path/to/file`.
- `scripts/db.test.ts` runs the real migration on PGlite (no Docker): use it to verify any SQL/RLS change.

## Architecture decisions

- Two backends behind the same interfaces in `src/data/types.ts`: **demo** (no `VITE_SUPABASE_*` env → `content/**/*.json` + localStorage, demo auth with PBKDF2) and **supabase**. UI code must only use `useData()`; never import a concrete repo.
- Content ids are stable kebab-case slugs (question ids are generated: `<lesson>-q<n>`, `<passage>-q<n>`) so guest data can migrate into an account. Do not rename ids casually.
- `src/content/bundle.ts` (`buildContent`) turns source JSON into DB rows; the same function feeds demo mode, seed and tests.
- `SUPABASE_SERVICE_ROLE_KEY` is Node-only; `vite.config.ts` refuses to build if it appears in a `VITE_` var.
- New migrations go in `supabase/migrations/`; every user table needs owner-only RLS, content tables read-only.

## UI rules (WCAG 2.1 AA is a hard requirement)

- Colours only via tokens in `src/styles/tokens.css` (light/dark/high-contrast); `tokens.test.ts` enforces 4.5:1 text / 3:1 UI contrast. Accent `#F59E0B` is decoration only.
- Every string goes to both `src/i18n/kk.json` (default) and `ru.json`; a test enforces identical keys and `{{vars}}`.
- Icon-only buttons use `IconButton` (label required); targets ≥48px; correct/incorrect always icon + text; no `text-align: justify`; nothing gesture-only.
- Timers: `role="timer"`, announce via aria-live only at 5 minutes left and at 0. Apply `withExtraTime()` (+25 % setting) to every timer.
- English learning content is wrapped in `lang="en"`. Atkinson Hyperlegible has no Cyrillic (falls back to Manrope) — expected.
- The quiz (`src/lib/quiz.ts`) shuffles lesson MCQ options with a seed and re-letters them by position (authored answers are mostly "B"); passage options keep their order. Attempts store the original option key.

## Content rules

- Original British English; nothing copied from Cambridge IELTS or websites. Reading passages: 700–900 words, no invented precise statistics or quotes from real people; every answer has `evidence` whose quote must appear verbatim in the cited paragraph. Task 1 chart data must be marked `hypothetical: true`.
- `summary_kk`: 1–2 Kazakh sentences; the validator counts `.`, so avoid `...`, abbreviations and example sentences ending in a full stop.
- Lesson MCQ explanations quote the option text, never the letter ("Option B…") — options are shuffled; the validator rejects letters.
- Details and templates: `.claude/skills/content-authoring/SKILL.md`.

## Gotchas

- Library versions are newer than usual: React 19, **react-router 8** (import from `react-router`), Vite 8, Vitest 5, TypeScript 6 (`types` array is explicit in `tsconfig.json`), Tailwind 4 (theme in `src/styles/index.css` `@theme inline`), Zod 4.
- Tests run in jsdom by default; Node-only tests need `// @vitest-environment node` (setup skips DOM code there).
- `npx -y <pkg>` downloads are blocked by the sandbox; add dev dependencies with `npm i -D` instead.
