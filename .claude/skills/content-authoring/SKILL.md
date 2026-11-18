---
name: content-authoring
description: Templates and quality rules for writing R&W Prep learning content in content/ — grammar lessons, Writing guides and tasks, Reading guides, passages, word lists, mock tests. Use whenever creating or editing files under content/.
---

# Writing content for R&W Prep

Source of truth for the schema: `src/content/schema.ts` and `src/content/blocks.ts`; cross-file rules: `checkBundle()` in `src/content/bundle.ts`. Validate with `npm run content:check` after every file (a hook also runs it automatically).

## Files

| File | Shape |
|---|---|
| `content/categories.json` | `{ id, section: grammar|writing|reading, slug, title, title_kk, title_ru, icon (lucide name), sort_order }[]` |
| `content/lessons/<section>/<category-id>.json` | `{ category_id, lessons: Lesson[] }` — order in the array = sort order |
| `content/passages/<id>.json` | one passage |
| `content/writing-tasks.json`, `word-lists.json`, `mock-tests.json` | arrays |

## Lesson

```json
{
  "id": "kebab-case-slug", "title": "English title", "level": "A2|B1|B2|C1",
  "summary_kk": "1–2 Kazakh sentences.", "read_minutes": 5,
  "blocks": [ ... ], "questions": [ ... ]
}
```

Block types: `text {md}`, `rule {title?, formula?, body}`, `examples {title?, items:[{en, note?}]}`, `table {caption, headers, rows}` (every row has as many cells as headers), `mistakes {items:[{wrong, right, why?}]}`, `tip {title?, body}`, and guide blocks `steps {items}`, `structure {items:[{label,text}]}`, `phrases {title, items}`, `sample {title?, task_id?, body, note?}`, `checklist {items}`, `chart {task_id}`.
Inline markdown: `**bold**`, `*italic*`, `` `code` ``; blank line = new paragraph.

**Grammar lessons must have**: rule, examples (≥5 items total), table, mistakes, tip blocks, and 5–8 questions. Follow the existing files in `content/lessons/grammar/` for tone and length.

## Questions

- `mcq`: ≥3 options `{key, text}`, exactly one answer key. Lesson prompts must be unique within a lesson ("Choose the correct sentence." can appear only once).
- `gap` / completion / `short_answer`: `answer` lists **every** acceptable variant (contractions, synonyms); set `word_limit` and make sure each variant fits it. One `___` per prompt.
- `tfng` → `TRUE|FALSE|NOT GIVEN`; `ynng` → `YES|NO|NOT GIVEN`; no options.
- `explanation` (≥10 chars) says **why**, referring to the rule.
- Lesson MCQ options are **shuffled and re-lettered** in the quiz: never write "Option B…" or "A is too general" in an explanation — quote the option text instead (the validator rejects option letters).
- Avoid questions with two defensible answers (e.g. `data` + singular/plural verb). Checking is case-insensitive.

## Passages

- Paragraph labels `A, B, C…` in order; total 700–900 words; ≥13 questions in ≥3 types (mock passages: 3 passages totalling exactly 40 questions, `is_mock: true`).
- Questions live in `groups` `{key, type, instructions, options?, questions}`; headings/matching/mcq groups share `options`.
- Every question has `evidence {paragraph, quote}`; the quote must be copied **verbatim** from that paragraph (validator checks it).
- Original academic topics; no invented precise statistics, no quotes attributed to real people. Prefer hedged, general claims.

## Writing tasks

- Task 2: `{id, task:"task2", type: opinion|discussion|adv_disadv|problem_solution|two_part, topic, prompt, guide_lesson_id}` — topics: education, technology, environment, health, work, society, cities.
- Task 1: also `chart_data` with `hypothetical: true`; kinds `line|bar` (categories + series, equal lengths), `pie` (slices sum to 100), `table`, `process` (≥4 steps), `map` (two maps, features in compass zones), `mixed` (two parts). `type` must equal `chart_data.kind`.
- Sample answers: Task 2 ≈270 words, Task 1 ≥150 words with an overview; no personal opinion in Task 1.

## Kazakh text (`summary_kk`, `title_kk`)

Natural, simple Kazakh. The validator counts sentences by `.`/`!`/`?`, so do not use `...`, `т.б.`, or quote an English sentence that ends with a full stop.

## Accuracy

Re-read every rule, example and answer key before validating — content errors are unacceptable in this project. When unsure about a usage, choose a less ambiguous example rather than a borderline one.
