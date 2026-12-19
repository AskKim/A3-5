SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — Mutt breed suggestions at the top, 2026-12-19

**Last-Edited Timestamp:** 2026-12-19
**Job:** defect `MUTT-BREEDS-TOP-1` from Bea, 2026-12-19 01:30 CST, from Kim's 19:58 note.
**Base:** fresh `origin/main` `47b1bf3a1` (fetched before edits). Work only in `AskKim/A3-5`; landing through the Merge Train.

## PART 1 — FOR HUMANS

The four Mutt breed suggestions now sit at the top of every breed picker that uses the shared suggestions, above the ARBA named breeds. Only the order changed: no breed names, counts or ids changed, and the ARBA tables are untouched.

**Red-first failing tests on current main (`47b1bf3a1`):**

- `src/domain/__tests__/arbaBreeds.test.ts` — `MUTT-BREEDS-TOP-1 pins the four Mutt breed suggestions to the top of every species list`
- `src/components/__tests__/animalEditorSpeciesFields.render.test.tsx` — `MUTT-BREEDS-TOP-1 pins the four Mutt breeds above the named breeds in Add/Edit Rabbit`
- `src/components/__tests__/benchQuickAddModal.render.test.tsx` — `MUTT-BREEDS-TOP-1 pins the four Mutt breeds above the named breeds in Bench Quick Add`

Before the fix all three failed with `AssertionError: expected [ 'American', …(3) ] to deeply equal [ 'Mutt - Meat Type', …(3) ]` (3 files failed, 3 failed | 39 passed on the old code).

**Fix:** in `src/domain/arbaBreeds.ts`, `breedSuggestionsForSpecies` now walks `[...MUTT_BREED_SUGGESTIONS, ...base]` instead of `[...base, ...MUTT_BREED_SUGGESTIONS]`. The existing trim/lowercase `seen` set still keeps the first occurrence, so a fallback breed list that already names a Mutt type never duplicates it. The four suggestions keep their pinned order: `Mutt - Meat Type`, `Mutt - Pet Type`, `Mutt - Giant Type`, `Mutt - Wool Type`. The fallback expectation in `arbaBreeds.test.ts` was updated to the new order.

**Picker audit — no sorting re-alphabetizes them away from the top:**

- `src/components/BreedPicker.tsx` renders `suggestions.filter(...)` in the given order, then `.map(...)`; it never sorts or re-alphabetizes the list. Both the empty-query list and a filtered list preserve the shared order.
- Add Rabbit and Edit Rabbit use `AnimalEditorSpeciesFields.tsx`, which passes `breedSuggestionsForSpecies(speciesProfile.name, speciesProfile.exampleBreeds)` straight to `BreedPicker`. The Add/Edit test above opens the real listbox and reads the first five options.
- Bench Quick Add (`BenchQuickAddModal.tsx`) memoizes the same `breedSuggestionsForSpecies(...)` call and passes it to `BreedPicker`; its listbox test above reads the first five options.
- Import review (`ImportReviewSection.tsx`) has no breed picker bound to the shared suggestions; it reviews lifecycle, custom species schedules, conflict choices and photos. Imported breed values are data, not picker options.
- No other component imports `BreedPicker` or `breedSuggestionsForSpecies`. `SpeciesEditorModal` edits the species' own breed CSV and does not use the shared suggestions; Herd views and filters are not breed pickers. All shared-suggestion pickers therefore take the new order.

**390 × 844 and 1280 × 900 look (keeper build `assets/index-DMoWIA4v.js`, built from this tree):**

- Opened Add Rabbit from the Rabbit sample herd, kept both, opened the Breed listbox. At both widths the first options were `Mutt - Meat Type`, `Mutt - Pet Type`, `Mutt - Giant Type`, `Mutt - Wool Type`, then `American`, `American Fuzzy Lop`, `American Sable`, `English Angora`.
- No horizontal overflow (`scrollWidth 390 / clientWidth 390` at phone, `1280 / 1280` at desktop) and no page or console errors were captured while resizing and opening the list. Temporary screenshots were deleted; no screenshot is kept in the repo.

**Checks:** `npx tsc --noEmit` PASS; focused tests 6 files / 57 tests PASS; `npm run build` PASS (keeper `assets/index-DMoWIA4v.js`); `npm run verify:chunks` PASS; `npm run verify:bundle-budget` PASS (dev preview 134 entries / 4955 KiB, largest 372 KiB, boot 25 / 1216 KiB; keeper 127 entries / 4588 KiB, largest 371 KiB, boot 25 / 1213 KiB; ceilings unchanged); `npm run verify:gates` PASS after `npm run knowledge:write`; `npm run audit:docs -- --check`, `npm run verify:landing-tree`, `npm run verify:wire`, `npm run verify:wire-index` PASS.

**Housekeeping:** removed the temporary browser screenshots `.mutt-390-preview.png` and `.mutt-1280-preview.png` (the first gates run failed on them, as the landing-tree check should), stopped the local preview server, removed `/tmp/mutt-*` scratch logs and `$HOME/mutt-rules.log`, and deleted the temporary queue branch after its commit was on `origin/main`. Kept only the committed code, tests, docs and wire entry; no count, id, breed data, gate, ceiling, budget or prompt changed.

## PART 2 — FOR AI / DEVELOPERS

- **Implementation:** `src/domain/arbaBreeds.ts` — `MUTT_BREED_SUGGESTIONS` stays a `readonly` tuple in the fixed order; `breedSuggestionsForSpecies` iterates `[...MUTT_BREED_SUGGESTIONS, ...base]` and dedupes on `breed.trim().toLowerCase()`, keeping the first occurrence. `MUTT_BREED_SUGGESTIONS` is not changed, and `ARBA_RABBIT_BREEDS` / `ARBA_CAVY_BREEDS` are untouched.
- **Call sites checked:** `AnimalEditorSpeciesFields.tsx` (Add/Edit Rabbit and the animal editor) and `BenchQuickAddModal.tsx` both call `breedSuggestionsForSpecies` and pass the array unchanged to `BreedPicker`. `BreedPicker.tsx` uses `suggestions.filter(...)` and `.map(...)` with no sort. `ImportReviewSection.tsx` has no breed picker; `SpeciesEditorModal.tsx` edits the species' own breeds CSV, not the shared suggestions; no other `BreedPicker` hosts exist.
- **Tests added/changed:** three red-first tests named above in `src/domain/__tests__/arbaBreeds.test.ts`, `src/components/__tests__/animalEditorSpeciesFields.render.test.tsx` and `src/components/__tests__/benchQuickAddModal.render.test.tsx`; the fallback expectation in `arbaBreeds.test.ts` now expects `[...MUTT_BREED_SUGGESTIONS, 'Suffolk', 'Katahdin']`.
- **Red log:** `/tmp/mutt-red.log` (removed after landing) showed `Test Files 3 failed (3)` / `Tests 3 failed | 39 passed (42)` on old `47b1bf3a1`; error `AssertionError: expected [ 'American', …(3) ] to deeply equal [ 'Mutt - Meat Type', …(3) ]` for all three tests.
- **Browser check:** keeper build `assets/index-DMoWIA4v.js` (built from `47b1bf3a1` plus this change) served on local preview port 3014; Add Rabbit → Keep both → `Open Breed options` read the first eight options from the `Breed options` listbox at 390 × 844 and 1280 × 900. Both returned `Mutt - Meat Type`, `Mutt - Pet Type`, `Mutt - Giant Type`, `Mutt - Wool Type`, `American`, `American Fuzzy Lop`, `American Sable`, `English Angora`; resize/open produced zero page or console errors.
- **Checks:** `npx tsc --noEmit` exit 0; focused `npx vitest run src/domain/__tests__/arbaBreeds.test.ts src/components/__tests__/animalEditorSpeciesFields.render.test.tsx src/components/__tests__/benchQuickAddModal.render.test.tsx src/components/__tests__/animalEditor.render.test.tsx src/components/__tests__/breedPicker.test.tsx src/components/__tests__/breedPickerArms.render.test.tsx` — 6 files / 57 tests passed; `npm run build` exit 0; `npm run verify:chunks` PASS (107 chunks, 627 static edges, 0 cycles); `npm run verify:bundle-budget` PASS (dev preview 134 entries / 4955 KiB, largest 372 KiB, boot 25 / 1216 KiB; keeper 127 entries / 4588 KiB, largest 371 KiB, boot 25 / 1213 KiB); `npm run knowledge:write` regenerated `KNOWLEDGE_BASE.md`; `npm run verify:gates` PASS; docs audits PASS (`audit:docs -- --check` 4953 files / 0 findings, `verify:landing-tree`, `verify:wire`, `verify:wire-index`). No gate, ceiling, budget or master prompt file changed.
