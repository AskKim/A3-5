SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State: the sample-count gap (Goat offered 326, arrived 325)

**Last-Edited:** 2026-12-14

## PART 1 — FOR HUMANS

**Done.** The sample herd Getting Started offers is the count the herd holds again, for every
species. The one out was the "Explore more" door: it wrote the animals, pens, breedings, chores,
care logs and shows, but not the sample photo or (for Alpaca) the fleece. So Goat was offered 326
records and arrived with 325. The door now writes the photo and the fleece too.

Measured at 390 px in Chromium (Playwright):

| Screen and door | Before | After |
| --- | --- | --- |
| Getting Started, Goat row | 293 animals · 326 records | 293 animals · 326 records |
| Home sample-data card, Goat row (Explore more) | 325 | 326 |
| Home sample-data card, Rabbit row (Getting Started) | 327 | 327 |
| Getting Started, Alpaca row | 324 animals · 358 records | 324 animals · 358 records |
| Home sample-data card, Alpaca row (Explore more) | 356 | 358 |

## PART 2 — FOR AI / DEVELOPERS

### Chat and branch

- Chat: `freebuff/231cd728c7135ee427be84ee` (workspace folder); dev copy `AskKim/A3-5`.
- Branch: `fix/sample-count-gap`, cut from `origin/main` at `1e904c63e`.
- Not landed. Pushed only; `main` untouched.

### What was measured (2026-12-14, 390 × 844, dev server, Playwright Chromium)

1. A fresh workspace finished Getting Started with the default Rabbit sample: card read 327, Rabbit
   row read 327, species step offered 327.
2. Goat added via **Add Species → Goat (150d)**. The species step offered Goat 326 records. The
   card's **Explore more** button (`addSampleDataForSpeciesAction`) then loaded Goat: card read
   `652 records across 2 species`, menu read Rabbit 327, **Goat 325**, all 652.
3. Goat loaded through Getting Started itself (`completeGettingStartedAction`) read 326 on the card
   and 326 in the menu. So the gap belonged to the Explore more door, not to the builder or the
   counter.

### Which number was right, and the arithmetic

The offer (326) is right. `buildSampleDataForSpecies('Goat')` holds 293 animals + 1 photo + 13
cages + 3 breedings + 6 tasks + 8 care logs + 2 shows + 0 fleece = **326** records. The Getting
Started preview counts all eight lists (`src/components/GettingStartedScreen.tsx:141-158`, including
`bundle.animalPhotos` and `bundle.woolHarvests`). The sample-data row counts the stored snapshot
with `countSpeciesTestingRecords` (`src/domain/models/helpers.ts:1157`).

The cause: `addSampleDataForSpeciesAction` in `src/hooks/workspaceStore/useSpeciesDataActions.ts`
passed `animalPhotos: []` (line 544) and `woolHarvests: []` (line 558) to `mergeWorkspaceSnapshots`,
so the door dropped the photo (1 record; Goat 326 → 325) and, for Alpaca, the fleece too (2 records;
358 → 356). Rabbit matched only because it had been seeded by Getting Started, which includes both
lists. No row was counted twice; one photo row never arrived.

### The fix

`src/hooks/workspaceStore/useSpeciesDataActions.ts` — in `addSampleDataForSpeciesAction` only:

- `animalPhotos: bundles.flatMap((bundle) => bundle.animalPhotos)`
- `woolHarvests: bundles.flatMap((bundle) => bundle.woolHarvests)`

This matches the other two doors (`completeGettingStartedAction` and `seedSpeciesSampleDataAction`)
and the comment already in `completeGettingStartedAction`. No constant changed, no counter changed.

### The test that pins the rule

`src/hooks/__tests__/speciesDataActions.test.ts` — "writes every sample row Getting Started offers,
for every species". It runs `addSampleDataForSpeciesAction` for each of the 11 presets and expects
`countSpeciesTestingRecords(next, species)` to equal the offer the bundle makes (animals, photos,
pens, breedings, chores, care logs, shows, fleece).

- Before the fix: failed — `Rabbit seeded rows: expected 326 to be 327`.
- After the fix: passes for all 11 species (Alpaca includes the fleece).

### Proved in the browser at 390 px (after the fix)

- Getting Started Goat row: `Sample herd: 293 animals · 326 records`.
- Explore more Goat: card `653 records across 2 species`; menu Rabbit 327, Goat 326, all 653.
- Explore more Alpaca: card `685 records across 2 species`; menu Rabbit 327, Alpaca 358, all 685.
- Rabbit: 327 on Getting Started and on the card.

Screenshots in `docs/screenshots/sample-count-gap-2026-12-14/`:

- `00-before-explore-more-goat-325-390.png` — before: Rabbit 327, Goat 325.
- `01-getting-started-goat-offer-390.png` — Getting Started step 2, Goat offered 326.
- `02-home-card-menu-goat-390.png` — after: Rabbit 327, Goat 326, all 653.

### Checks

- `npx tsc --noEmit` — PASS.
- `npx vitest run src/hooks/__tests__/speciesDataActions.test.ts` — PASS (29 tests, new one included).
- `npm run verify:gates` — PASS (after `npm run rules:load` and `npm run knowledge:write`; the
  latter updated only the generated line counts in `KNOWLEDGE_BASE.md`).
- `npm run audit:docs -- --check` — PASS (0 findings over 2,277 files).

### Done

- Cause measured in the browser and in code; fixed in the Explore more door.
- Failing test written first, then passing for all 11 species.
- Browser check at 390 px for Goat, Alpaca and Rabbit after the fix; screenshots saved.
- State page written; branch pushed.

### In flight

- Nothing.

### Waiting on

- The owner's review and landing decision (the branch is pushed, not landed; this chat does not run
  `npm run land`).

### Files touched

- `src/hooks/workspaceStore/useSpeciesDataActions.ts`
- `src/hooks/__tests__/speciesDataActions.test.ts`
- `docs/README.md`
- `KNOWLEDGE_BASE.md` (generated line counts)
- `docs/agent/state/fix-sample-count-gap.md`
- `docs/screenshots/sample-count-gap-2026-12-14/00-before-explore-more-goat-325-390.png`
- `docs/screenshots/sample-count-gap-2026-12-14/01-getting-started-goat-offer-390.png`
- `docs/screenshots/sample-count-gap-2026-12-14/02-home-card-menu-goat-390.png`

### Next exact step

Push `fix/sample-count-gap` (already done in this run) and stop; the owner lands it with
`npm run land` when ready.
