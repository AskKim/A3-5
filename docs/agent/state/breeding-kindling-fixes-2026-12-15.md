SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fix the clearing walk's breeding and kindling defects (2026-12-15)

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

All four clearing defects from
[`KEEPER_WALK_BREEDING_AND_KINDLING_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_BREEDING_AND_KINDLING_2026-12-15.md)
are fixed on branch `freebuff/99614ed565c9d4b141a43f82` in code commit `02379da63`. Each one started
with a failing test, then the fix. No keeper ceiling, gate, budget or allowlist changed, and
`src/main.tsx`, `src/App.tsx`, `index.html`, `prompts/**`, `release`, the deploy workflows and
`AskKim/Pedigree` were not touched.

1. **Saving an outcome again updates its own kits, never duplicates them.** The reopened litter
   prefills its existing kits and excludes them from the tattoo check. Saving changes those kit
   records in place; the toast says `updated` when no new kit was added.
2. **A future kindling date refuses with one plain sentence.** `2027-01-25` (with today
   2026-12-15) shows `Kindling cannot come after today.` beside the date field, Save refuses, the
   modal stays open, and no kits or chores are written.
3. **The empty-date refusal prints once, beside the field.** `Pick the actual kindling date before
   saving.` appears once with `aria-invalid` and `aria-describedby` on the date input.
4. **The doe's record shows her breeding, due date and kindling.** Her record has a `Breeding`
   section with `Start a breeding`, each pairing with status, Bred/Due/Kindling dates and
   `Open breeding`. `Start a breeding` opens Breeding with her preselected as dam.

### What I checked

- `npx tsc --noEmit` — PASS.
- `npm run build` — PASS.
- `npm run verify:chunks` — PASS after merging `origin/main` `7f0cc5c66`: 108 chunks, 621 static
  edges, 0 cycles; largest chunk `index-qaTtNHKa.js` is 372 KiB (380,204 B, under the unchanged
  372 KiB budget of 380,928 B); precache 128 entries / 4420 KiB; boot 25 chunks / 1205 KiB.
- `npm run verify:gates` — PASS (`every gate in this half is green`) after merging `origin/main`
  `7f0cc5c66`.
- Focused tests after the fix — 102 passed across the five changed test files, re-run after the
  merge. Earlier red-first run had 7 failing / 87 passed.
- Browser look on the local dev server (workspace `Breeding Walk`, Rabbit, Briar `BW-001` Doe,
  Atlas `BW-002` Buck) at 390 × 844 and 1280 × 900: doe record section and door, preselected dam,
  future-date refusal, single empty-date message, reopened kindled litter, Herd still `Active (6)`
  after re-save, and the due/kindling lines on the doe record.

### Screenshots (390 × 844)

- [Doe record with Breeding section and Start a breeding](./breeding-kindling-fixes-2026-12-15/390-01-doe-record-breeding-door.png)
- [Breeding screen with Briar preselected as dam](./breeding-kindling-fixes-2026-12-15/390-02-breeding-dam-preselected.png)
- [Future kindling date refused](./breeding-kindling-fixes-2026-12-15/390-03-future-date-refused.png)
- [Empty kindling date sentence printed once](./breeding-kindling-fixes-2026-12-15/390-04-empty-date-once.png)
- [Reopened already-kindled litter prefilled](./breeding-kindling-fixes-2026-12-15/390-05-reopened-kindled-litter.png)
- [Herd still Active (6) after re-saving outcome](./breeding-kindling-fixes-2026-12-15/390-06-herd-after-resave.png)
- [Doe record showing due date and kindling](./breeding-kindling-fixes-2026-12-15/390-07-doe-record-due-kindling.png)

### Screenshots (1280 × 900)

- [Doe record showing breeding, due date and kindling](./breeding-kindling-fixes-2026-12-15/1280-01-doe-record-due-kindling.png)
- [Reopened already-kindled litter prefilled](./breeding-kindling-fixes-2026-12-15/1280-02-reopened-kindled-litter.png)
- [Future kindling date refused](./breeding-kindling-fixes-2026-12-15/1280-03-future-date-refused.png)
- [Empty kindling date sentence printed once](./breeding-kindling-fixes-2026-12-15/1280-04-empty-date-once.png)
- [Herd still Active (6) after re-saving outcome](./breeding-kindling-fixes-2026-12-15/1280-05-herd-after-resave.png)

### What this does not prove

- A real phone or screen reader, another browser, offline mode, or a hidden-module switch.
- Removing kits when a keeper lowers Live Born below the number already created; that is not one
  of the four defects fixed here.
- Landing on `main`; that is recorded on the wire entry and by the Merge Train result.

## PART 2 — FOR AI / DEVELOPERS

- **Finding 1 store fix:** `planLitterKitRecords` and `listBreedingLitterKits` in
  `src/domain/animalConflicts.ts` build updated existing kit records and only new extras for the
  litter; `updateBreedingOutcomeAction` in `src/hooks/workspaceStore/useBreeding.ts` saves the plan
  and reports `created` / `updated` counts in the toast. The helpers live in the shared domain
  chunk so the entry chunk stays inside its unchanged 372 KiB budget.
- **Finding 1 dialog:** `src/components/breeding/useBreedingBindings.tsx` prefills existing kit
  drafts on reopen, excludes the litter's own kits from the tattoo conflict check, and exposes
  `outExistingLitterKitCount`; `LitterOutcomeModal.tsx` uses the reopened copy
  (`Keep these kits…`, `N kit records in your herd will be updated.`).
- **Finding 2:** `KINDLING_FUTURE_MESSAGE` and `kindlingAfterTodayError` in
  `src/domain/models/breedingDateRules.ts`; enforced in `submitOutcome`, shown beside the date
  field, and suppresses the gap warning.
- **Finding 3:** one date-field message with `aria-invalid` and `aria-describedby`; the duplicate
  draft-block alert is suppressed for empty-date, before-bred and future messages.
- **Finding 4:** `AnimalProfileView` takes optional `breedings` and `onStartBreedingForAnimal` and
  renders the `Breeding` section; `herdScreenStoreProps.ts` maps `openBreeding`;
  `src/components/routes/herd.tsx` sets `preselectedGrowthAnimalIds` and navigates to `breeding`;
  `useBreedingBindings.tsx` consumes that existing store key to preselect the single dam.
- **Tests added or extended:** `breedingDateValidation.test.ts` (4 pass),
  `breeding.test.ts` (26 pass), `breedingScreen.deep.render.test.tsx` (27 pass),
  `animalProfileView.render.test.tsx` (37 pass), `herdScreenStoreProps.test.ts` (8 pass).
- **Generated docs:** `npm run knowledge:write` regenerated `KNOWLEDGE_BASE.md`; `npm run
  rules:load` refreshed the session receipt.
