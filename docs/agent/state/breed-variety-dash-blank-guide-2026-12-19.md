SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — breed/variety dash, sample ARBA varieties, blank-breed save guide, 2026-12-19

**Last-Edited Timestamp:** 2026-12-19
**Job:** fix three defects Kim reported on 2026-12-17 from her Windows portable and Herd list, from Bea, 2026-12-19 00:45 CST: `BREED-VARIETY-DASH-1`, `SAMPLE-BREED-VARIETY-1` and `BLANK-BREED-SAVE-GUIDE-1`.
**Chat / branch:** Freebuff chat, branch `freebuff/10d6434243caae03996dc973`.
**Base:** fresh `origin/main` at `c1ce79cce` when fetched on 2026-12-19 UTC. Work only in `AskKim/A3-5`; landing through the Merge Train.

## PART 1 — FOR HUMANS

All three defects are fixed in one pass, each with its own red-first check and its own row below. The built-in sample rabbits and guinea pigs now carry real ARBA varieties for their breed, and the sample counts and animal ids are unchanged. Breed and variety now print with one dash (`New Zealand — Red`) through one shared formatter; a blank breed never leaves `Doe · · Active`. Add Rabbit and Edit Rabbit warn before saving when both breed and variety/color are empty, say plainly what it costs, and let the keeper choose Go Back or Save Anyway without filling anything in for them. Quick Add and imports still save blanks without the dialog.

### `BREED-VARIETY-DASH-1` — breed and variety never run together

- **Failing check (red first):** new `src/domain/__tests__/breedVarietyDash.test.ts`. On the old code its four tests failed: `joins breed and variety with one dash, not a space` and `drops the separator when breed or variety is empty` and `uses the shared dash for the sample crossbreed labels` with `TypeError: formatBreedVariety is not a function`; `uses the same label on the thermal cage card and its PDF-ready record` failed with the HTML not containing `Californian — Red`.
- **Fix:** added one shared `formatBreedVariety(breed, variety)` in `src/domain/models/helpers.ts` (re-exported by `src/domain/models.ts`). It joins both non-empty values with `' — '` and drops the separator when either side is empty, returning the other side or `''` when both are empty. Used in `ColdStoreModal.tsx`, `herd/AnimalProfileView.tsx`, `herd/HerdListCard.tsx` (row subtitle text/tooltip and row JSX, with the breed segment omitted when empty), `syncAndExports/thermalCageCard.ts` (card HTML and `breedAndVariety`), plus the unseparated `batchPrint.ts` and `pdf/pedigreePdf.ts` outputs.
- **Blank proof:** `herdRegistry.render.test.tsx` checks a blank-breed/blank-variety row shows `Doe · Active` and never `Doe · · Active`; existing Herd/profile tests now expect `New Zealand — Red`.
- **Sample crossbreed labels:** rendered through the same formatter: `New Zealand × Californian — Red` and `Californian × (New Zealand × Californian) — Standard`.

### `SAMPLE-BREED-VARIETY-1` — real ARBA varieties for sample animals

- **Failing check (red first):** new test `SAMPLE-BREED-VARIETY-1: uses real ARBA varieties for every seeded breed and keeps sample counts and ids stable` in `src/domain/__tests__/sampleData.test.ts`. On the old code it failed with `expected [ …(171) ] to deeply equal []`, including `seed-rabbit-alt-found-sire: Californian / Red`, `seed-rabbit-alt-sire: Californian / Red`, `seed-rabbit-alt-dam: Californian / Red`, `seed-rabbit-linebred-dam: Californian / Red`, `seed-rabbit-linebred-prospect: Californian / Red` and 168 guinea-pig entries (for example `seed-guinea-pig-alt-found-sire: Teddy / Brindle`). The same test pins Rabbit 293 animals and Guinea Pig 324 animals and a SHA-256 of their ordered ids; those stayed unchanged.
- **Fix:** `SeedFamilySpec` now has an optional `secondBreedVariety` (defaults to `varietyB` for species with no ARBA list). Rabbit uses `varietyA: 'Red'`, `varietyB: 'Broken Red'` (both New Zealand) and `secondBreedVariety: 'Standard'` (Californian's only ARBA variety). Guinea Pig uses `varietyA: 'Agouti'`, `varietyB: 'Brindle'` (both Abyssinian) and `secondBreedVariety: 'Red'` (Teddy). Second-breed foundation/herd/linebred animals and the back-cross animal use `secondBreedVariety`; all remaining pure-breed animals use valid ARBA varieties for their breed. No sample animal id or count changed.
- **Fixtures/tests updated:** Herd list expects `/^Doe · New Zealand — Red · Active/`; profile expects `/Unknown · New Zealand — Red/`; existing animal-editor tests that save a new rabbit now fill Breed so they test their original concern rather than the new blank-breed guide.

### `BLANK-BREED-SAVE-GUIDE-1` — warn before saving with no breed and no variety/color

- **Failing check (red first):** new `src/components/__tests__/animalEditorBlankBreed.render.test.tsx`. On the old code three tests failed: `warns on Add Rabbit with a blank breed and variety, and does not save yet` (`expected "vi.fn()" to not be called at all, but actually been called 1 times`); `keeps the warning visible until Go Back or Save Anyway, and leaves the keeper choice intact` (`Unable to find an accessible element with the role "button" and name "Go Back"`); `warns on Edit Rabbit when both breed and variety are cleared, and saves only on Save Anyway` (`expected "vi.fn()" to not be called at all, but actually been called 1 times`).
- **Fix:** `AnimalEditorModal.tsx` has `pendingBlankBreedWarning`. The first Save in Add Rabbit or Edit Rabbit with `breed.trim()` and `variety.trim()` both empty stops the save and shows the app's existing terracotta warning style in the sticky footer, so it stays visible at 390 × 844 without scrolling. It stays until the keeper chooses:
  - **Go Back** clears the warning and focuses the Breed field; it changes no field values.
  - **Save Anyway** clears the warning and runs the save with the blank breed and variety exactly as the keeper left them.
  - The main Save button does not silently bypass a still-visible warning; if the keeper fills a breed or variety and saves, the save proceeds normally.
  - Existing warnings (withdrawal hold and over-capacity) now share the same internal `EditorWarning` box, keeping their words, buttons, icons, tone and disabled state; the blank warning is the third caller. Nothing is hard-blocked, filled in, or defaulted.
- **Keeper wording (new sentence):**
  - Headline: `No breed or variety/color — save without a breed?`
  - Detail: `This animal will not show under a breed in herd viewing and will be left out of breed pedigrees. Go Back to add one, or Save Anyway. Your entries are unchanged.`
  - Buttons: `Go Back` and `Save Anyway`.
- **Shared form paths checked:** Bench Quick Add (`src/components/bench/BenchQuickAddModal.tsx`) is a separate form and its existing test saving a draft with no breed still passes; it has no blank-breed dialog. Import review paths (`ExternalImporterPanel`, `ImportExportHubScreen`, `ExternalImporterPanel`/external-importer) do not mount `AnimalEditorModal`; Admin Quick Add is a separate panel. They keep saving blank breeds without this dialog.

### 390 × 844 browser look (keeper build)

Built with `npm run build` (`dist/build.json`: entry `assets/index-CFczvzBi.js`, appVersion `0.1.0-alpha.3`, `commit: c1ce79cc`, `dev: false`), served from the reserved preview port 3014, played in the cloud browser at 390 × 844 after loading the Rabbit sample herd.

- **Herd list:** rows read `Doe · New Zealand — Broken Red · Active`, `Doe · New Zealand — Red · Active`, `Buck · New Zealand — Red · Active`, `Doe · New Zealand × Californian — Red · Active`, `Doe · Californian — Standard · Active`; the phone line truncates cleanly and the page has no horizontal overflow (`scrollWidth 380 / clientWidth 380`). Screenshot: `390-herd-list.png`.
- **Add Rabbit blank-save warning:** filled the name only and pressed Save Rabbit. The terracotta warning appeared above the footer actions inside the 390 × 844 dialog (`alert` rect `top 535 / bottom 731`, height 196), fully visible with both buttons; dialog `scrollWidth 390 / clientWidth 390` and page `scrollWidth 380 / clientWidth 380`. Screenshot: `390-add-rabbit-blank-warning.png`.
- **Sample profile:** opened sample rabbit `Copper Creek Rabbitry Ember Cross` (NZR-405) from the Herd list; header read `Doe · New Zealand × Californian — Red · Birth Date Feb 13, 2026`, no horizontal overflow (`scrollWidth 380 / clientWidth 380`), console had no page errors observed. Screenshot: `390-sample-profile.png`.

### Checks

- Red-first run on old `c1ce79cce`: 3 files / 8 failed | 10 passed (18).
- Focused tests on final tree: 7 files / 149 passed (the 3 new files plus the 4 edited test files), and 14 related editor/herd/print/export/import files / 150 passed; 21 files / 299 tests in all, 0 failed.
- `npx tsc --noEmit` PASS (exit 0).
- `npm run verify:gates` PASS after `npm run knowledge:write` regenerated the `KNOWLEDGE_BASE.md` inventory block for the two new test files and changed lines; no gate, ceiling, budget or prompt file was edited.
- `npm run verify:bundle-budget` PASS for both directions: dev preview 134 entries / 4955 KiB, largest 372 KiB, boot 25 chunks / 1216 KiB; keeper 127 entries / 4589 KiB, largest 371 KiB, boot 25 chunks / 1213 KiB. Ceilings unchanged.
- `npm run build` PASS (exit 0; keeper `assets/index-CFczvzBi.js`, 379.49 kB, `dist/build.json` `commit: c1ce79cc`, `dev: false`, precache 127 entries / 4586.20 KiB) and `npm run verify:chunks` PASS (107 chunks, 627 static edges, 0 cycles).
- Docs: `npm run audit:docs -- --check` PASS (4948 files scanned, 72 READMEs, 0 findings); `npm run verify:landing-tree` PASS; `npm run verify:wire` PASS (7 author files, 629 entries) and `npm run verify:wire-index` PASS.

### Files changed

- New shared helper: `src/domain/models/helpers.ts`.
- Display fix: `src/components/ColdStoreModal.tsx`, `src/components/herd/AnimalProfileView.tsx`, `src/components/herd/HerdListCard.tsx`, `src/domain/syncAndExports/thermalCageCard.ts`, `src/domain/batchPrint.ts`, `src/domain/pdf/pedigreePdf.ts`.
- Sample fix: `src/domain/sampleData.ts`.
- Blank-save guide and shared warning box: `src/components/AnimalEditorModal.tsx`.
- Tests: new `src/domain/__tests__/breedVarietyDash.test.ts`, new `src/components/__tests__/animalEditorBlankBreed.render.test.tsx`, `src/domain/__tests__/sampleData.test.ts`, `src/components/__tests__/animalEditor.render.test.tsx`, `src/components/__tests__/animalEditorModalRefusals.render.test.tsx`, `src/components/__tests__/animalProfileView.render.test.tsx`, `src/components/__tests__/herdRegistry.render.test.tsx`.
- Docs: this page, its screenshot folder `docs/agent/state/breed-variety-dash-blank-guide-2026-12-19/`, one row in `docs/README.md`, one row in `docs/agent/README.md`, and one wire entry in `docs/agent/team/wire/chats.md` (index rebuilt by `wire:append`); `KNOWLEDGE_BASE.md` inventory regenerated by `npm run knowledge:write`.

### Housekeeping

- Removed the temporary base-build worktree `.tmp-base` and its symlink; removed scratch logs and the preview server PID files under `$HOME`; kept this chat branch and the three 390 × 844 screenshots under the state folder as evidence. The Merge Train queue branch is remote-only and deleted by the train after merge.

## PART 2 — FOR AI / DEVELOPERS

- **Formatter:** `formatBreedVariety(breed?: string | null, variety?: string | null): string` in `src/domain/models/helpers.ts`; trims both, returns `` `${b} — ${v}` `` when both are non-empty, otherwise `b || v`. `HerdListCard` builds `breedVariety` once per row and uses it in both `rowSubtitle` and JSX so the tooltip and visible line can never disagree; the row subtitle concatenates `${sex}${breedVariety ? ` · ${breedVariety}` : ''} · ${status}`.
- **Sample specs:** `SeedFamilySpec.secondBreedVariety` added; `secondBreedVariety = spec.secondBreedVariety ?? spec.varietyB`; Rabbit/Guinea Pig values above; `secondBreedVariety` is applied to `alt-found-sire`, `alt-found-dam`, `alt-sire`, `alt-dam`, `cross-male`, `linebred-dam`, `linebred-prospect`. `attachAncestors` is unchanged (it keeps the species-primary breed and `varietyA`/`varietyB`, both valid for the primary ARBA breed), so sample ids/counts and ancestry stay exactly as before. The new test computes `arbaBreedsForSpecies(species)` and `suggestVarietiesForBreed` and ignores crossbreed labels (not ARBA breeds) only.
- **Blank-breed guard:** `submitAnimalForm(allowBlankBreed)` holds the former `handleSubmit` body; `handleSubmit` calls `submitAnimalForm(false)`. After the identity, birth-date, weight and show-entry guards and before the duplicate-tattoo warning, `!allowBlankBreed && !breed.trim() && !variety.trim()` sets `pendingBlankBreedWarning` and returns. The warning is rendered in the sticky footer using `EditorWarning` (shared by pending withdrawal warning and over-capacity warning; same role `alert`, headline, detail, terracotta/danger border tone, icon, disabled state and button classes). **Go Back** clears it and focuses `${baseId}-breed`; **Save Anyway** clears it and calls `submitAnimalForm(true)`. `executeSave` also clears the warning. Blank breed/variety only triggers this in `AnimalEditorModal` (Add/Edit); no shared form hook was changed.
- **Red-first logs and evidence:** `$HOME/breedvar-red.log` was the red run (3 files / 8 failed | 10 passed on old code), and browser screenshots are the three PNGs named above under `docs/agent/state/breed-variety-dash-blank-guide-2026-12-19/`. Temporary build/measure logs and `.tmp-base` are removed before landing.
- **Budget note:** the dev-preview precache had only 47 B slack on the base `c1ce79cce` (5,073,873 B vs 5,073,920 B). Adding the warning alone grew the precache by ~1,508 B, so the shared `EditorWarning` component replaced the duplicated withdrawal and over-capacity warning markup while keeping their behaviour; the final dev preview measured 5,073,859 B (61 B under the unchanged ceiling) with keeper under its own ceilings.
