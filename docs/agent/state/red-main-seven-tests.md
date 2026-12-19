<!--
SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later
-->

# State — the red `main`: seven tests in four files

## PART 1 — FOR HUMANS

This page is the state of one job: `main` went red at rest with seven failing tests in four files.
Another agent can pick the job up from this page alone.

- **The chat and the plan:** Freebuff chat `b72191dc34b422c78c668003`, on branch
  `freebuff/b72191dc34b422c78c668003`. No plan file: the job is the red suite itself.
- **What is done:** the seven tests were reproduced on a clean `origin/main` (`ce2468e05`), each was
  judged test-side or code-side, and each fix is made (see Part 2).
- **The landing:** landed on `main` in merge `10ef1185f` (2026-12-14 22:19:11 UTC) from queue
  branch `queue-1797286728813-8579059` (branch head `857905917`).
- **What waits on whom:** nothing waits on the owner; the fix is on `main`.
- **The files touched:** three test files and one source file below, plus
  `scripts/verify-rule-duplication.ts` and the two more test files
  `src/app/__tests__/offlineDeepLinks.test.ts` and `src/domain/__tests__/sweepParity.test.ts` for
  three extra reds found in the same run. The fix commit `d9b3fd983` also added this state page and
  its `docs/README.md` row, and refreshed generated `KNOWLEDGE_BASE.md`.
- **The next exact step:** none; the fix is landed. The pre-landing step was `npm run verify:fast`,
  then `npm run land`.

## PART 2 — FOR AI / DEVELOPERS

Reproduced at `origin/main` `ce2468e05` with `npx vitest run` (the full suite, because
`vitest run --changed` finds no changed files on a clean tree and exits 0).

**Red on the base tree, the named seven.**

1. `src/components/__tests__/externalImporterPanel.deep.render.test.tsx` — "surfaces an unreadable
   file instead of staging a partial archive". Test stale: the panel now answers a stage failure with
   the app's sentence, not the reader's (`describeExternalImportFailure`, `READER_OWNED_REFUSALS`).
2. Same file — "reports a starter-template download failure and offers the spreadsheet importer after
   success". Test stale: the template failure is the app's sentence now.
3. Same file — "skips the optimiser when photo import is switched off, and reports a failed batch".
   Test stale: an optimizer rejection is a commit failure, reported in the app's words.
4. Same file — "keeps the staged files and reports the error when the merge itself fails". Test
   stale, same reason.
5. `src/components/__tests__/componentsBindingResiduals.test.tsx` — "shows the parser answer and its
   failure". Code wrong: the parse sentence named `stagedArchives[0]`, the file that had already
   parsed, instead of the file just added. Fixed in
   `src/components/external-importer/useExternalImporterBindings.tsx`.
6. `src/components/__tests__/adminScreen.render.test.tsx` — "reads the project state from the
   generated queue snapshot, not from its own numbers". Test stale: `LANDING_WINDOW.md` was merged
   into `docs/agent/rules/LANDING.md`, and `src/app/adminDocs/PROJECT_RULES.md` links the merged page.
7. `src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx` — "says when the horizon holds
   nothing". Test stale: the empty agenda now names the next step (empty-state landing,
   `AskKim/buffy` `audits/EMPTY_STATES_2026-12-14.md` row 7).

**Also red at rest, beyond the named seven** (found in the same full run, fixed in the same landing
so `main` is green):

8. `src/app/__tests__/offlineDeepLinks.test.ts` — the missing-browser message names
   `BROWSER_EVIDENCE.md`; the test still asked for `BROWSER_GATES_ROOTLESS.md`, which was merged into
   it. Test stale.
9. `src/domain/__tests__/ruleDuplication.test.ts` — the gate's source list must include
   `docs/agent/rules/WORK_ORDER_PROTOCOL.md`. Code wrong: `discoverSources` scanned
   `docs/agent/*.md` one level deep only, so every page under `docs/agent/rules/` was out of scope.
   Fixed in `scripts/verify-rule-duplication.ts` (adds `RULES_DIR`); a scan of `AGENTS.md`,
   `docs/agent/*.md`, `docs/agent/rules/*.md` and `docs/agent/platforms/*.md` finds no duplicate
   block (54 sources, 1376 blocks, 78 in the pinned carriers).
10. `src/domain/__tests__/sweepParity.test.ts` (13 tests) — the fixture wrote
    `docs/agent/rules/FULL_SWEEP_RUNBOOK.md` after creating only `docs/agent`, so every case died on
    `ENOENT`. Test wrong: the fixture now creates `docs/agent/rules`.
