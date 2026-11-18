---
name: stage-check
description: Run every R&W Prep check (typecheck, lint, unit, content, e2e + axe), then commit the finished stage and report briefly in Russian.
disable-model-invocation: true
---

Finish the current stage or content part. Optional commit subject: $ARGUMENTS

1. Run, in order, stopping at the first failure:
   - `npx tsc -p .`
   - `npx eslint .` (warnings are OK, errors are not)
   - `npm run content:check`
   - `npx vitest run`
   - `npx playwright test` (builds the app; includes axe — 0 serious/critical required)
2. If something fails: fix the cause (never weaken or skip a test to make it pass), then rerun from the failed step. If a fix is out of scope, stop and tell the user.
3. `git status --short` — make sure no secrets (`.env*`), `dist/`, reports or scratch files are staged.
4. Commit on `main` with a subject like `Stage N: …` or `Content: …` (use $ARGUMENTS if given) and a short body listing what changed, ending with the attribution line from the session's system reminder.
5. Report to the user **in Russian**, briefly: what was done, test counts (unit / e2e / axe), the commit hash, anything they must check by hand, and the next stage.
