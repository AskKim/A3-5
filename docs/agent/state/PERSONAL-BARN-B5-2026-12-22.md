SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Personal Barn B5 quick animal skeletons — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `HANDOFF-B-B5` — close the three quick-animal gaps from the V4 baseline walk so a keeper can add and find a rabbit with only Name + Ear Number in one press, at 390 × 844 and 1280 × 900.
**Base:** fresh `AskKim/A3-5` `origin/main` `971606555`, merged forward to `origin/main` `550e4ff47` before landing.
**Build walked:** keeper build (base `/`), entry `assets/index-DmcD4UCs.js`. Console errors: 0 at both widths. The walk ran on commit `e60498f30` before merge `3bf36336d`.
**Outcome:** all three B5 gaps closed: **W3-1**, **W3-2**, **W3-3**. No ceiling, budget, dependency, master-prompt, scorecard, deploy or protected boot-entry file changed. `src/domain/csvExport.ts` and its CSV header part of W3-1 stay untouched for B6.

## PART 1 — FOR HUMANS

### What changed

- **W3-1 — `Ear Number` in the form, placeholder and Herd search.** For a rabbit, `getSpeciesIdentifierLabels` now returns `fieldLabel: 'Ear Number'`, `shortLabel: 'Ear Number'`, and `placeholder: 'Ear Number, e.g. NZR-301'` (`src/domain/models/helpers.ts`). Herd search reads the species identifier from that label: its accessible label is `Search Rabbit by name, Ear Number, registration, GC number, breed, variety` and its visible placeholder is `Name, Ear Number, reg, breed…` (`src/components/HerdScreen.tsx`). Other species keep their existing words. The CSV header `Tattoo_ID` is B6 and was not touched.
- **W3-2 — one-press save for a Name + Ear Number skeleton.** The blank-breed/blank-variety second step (`No breed or variety/color — save without a breed?` with focus on `Go Back`) is removed from `src/components/AnimalEditorModal.tsx`. A new rabbit with only Name + Ear Number saves on the first press of `Save Rabbit`, with breed and variety left blank. Real data-risk warnings stay: duplicate ear number, capacity, withdrawal and sex-change guards are unchanged.
- **W3-3 — visible selected sex and ownership buttons.** The active button class no longer renders as `[object Object]`: both the sex row and the ownership row use the string `EDITOR_ACTIVE_FILL_CLASS` instead of an object literal in the template (`src/components/herd/AnimalEditorSections.tsx`). The existing default stays `Doe`; no default choice changed.

### Measured in the running keeper build

| Check | 390 × 844 | 1280 × 900 |
| --- | --- | --- |
| `Ear Number` field label | `Ear Number` | `Ear Number` |
| Ear Number placeholder | `Ear Number, e.g. NZR-301` | `Ear Number, e.g. NZR-301` |
| Herd search accessible label | `Search Rabbit by name, Ear Number, registration, GC number, breed, variety` | same |
| Herd search placeholder | `Name, Ear Number, reg, breed…` | same |
| `Doe` selected | `aria-pressed="true"`, computed background `rgb(120, 53, 25)` | same |
| `Owned` selected | `aria-pressed="true"`, computed background `rgb(120, 53, 25)` | same |
| Blank-breed warning after Save Rabbit | absent (`0`) | absent (`0`) |
| `Go Back` button after Save Rabbit | absent (`0`) | absent (`0`) |
| Saved on the first press | `B5 Kit 390 (B5-390) saved.` | `B5 Kit 1280 (B5-1280) saved.` |
| Herd search finds the saved row | `B5 Kit 390` | `B5 Kit 1280` |
| Console errors | `0` | `0` |

The active sex and ownership buttons had no `[object Object]` in their class attribute after the fix.

### Gaps closed and the screenshots that prove them

- **W3-1 (label, placeholder, Herd search):** the empty and filled form shots show the `Ear Number` label and the `Ear Number, e.g. NZR-301` placeholder; the search-empty shots show `Name, Ear Number, reg, breed…`; the found shots show the search for `B5-390` / `B5-1280` returning the saved rabbit. The accessible label was read from the running input as recorded in the table above.
- **W3-2 (one-press save):** the filled form shots show only `Animal Name` and `Ear Number` filled; the saved-one-press shots show the saved toast after one press of `Save Rabbit`, with no blank-breed warning and no `Go Back` choice.
- **W3-3 (visible selected state):** the form and ownership shots show `Doe` and `Owned` with the filled active style instead of three identical buttons; the saved row reads `Doe · Active`.

| View | What it proves | Screenshot |
| --- | --- | --- |
| 390 form, empty | W3-1 label + placeholder; W3-3 `Doe` visible | [add-rabbit-empty](./personal-barn-b5-390-add-rabbit-empty.webp) |
| 390 form, filled | W3-1 `Ear Number` value; W3-3 `Doe` visible; only Name + Ear Number filled | [add-rabbit-filled](./personal-barn-b5-390-add-rabbit-filled.webp) |
| 390 details open | W3-3 `Owned` visible; `Doe` still visible | [ownership-selected](./personal-barn-b5-390-ownership-selected.webp) |
| 390 after Save Rabbit | W3-2 one-press save toast, no warning | [saved-one-press](./personal-barn-b5-390-saved-one-press.webp) |
| 390 Herd search, empty | W3-1 search placeholder with `Ear Number` | [herd-search-empty](./personal-barn-b5-390-herd-search-empty.webp) |
| 390 Herd search, found | W3-1 search by `B5-390` finds `B5 Kit 390` | [herd-found](./personal-barn-b5-390-herd-found.webp) |
| 1280 form, empty | W3-1 label + placeholder; W3-3 `Doe` visible | [add-rabbit-empty](./personal-barn-b5-1280-add-rabbit-empty.webp) |
| 1280 form, filled | W3-1 `Ear Number` value; W3-3 `Doe` visible; only Name + Ear Number filled | [add-rabbit-filled](./personal-barn-b5-1280-add-rabbit-filled.webp) |
| 1280 details open | W3-3 `Owned` visible; `Doe` still visible | [ownership-selected](./personal-barn-b5-1280-ownership-selected.webp) |
| 1280 after Save Rabbit | W3-2 one-press save toast, no warning | [saved-one-press](./personal-barn-b5-1280-saved-one-press.webp) |
| 1280 Herd search, empty | W3-1 search placeholder with `Ear Number` | [herd-search-empty](./personal-barn-b5-1280-herd-search-empty.webp) |
| 1280 Herd search, found | W3-1 search by `B5-1280` finds `B5 Kit 1280` | [herd-found](./personal-barn-b5-1280-herd-found.webp) |

![Add Rabbit at 390 with Ear Number label, placeholder and visible Doe](./personal-barn-b5-390-add-rabbit-empty.webp)
![Add Rabbit at 390 filled with only Name and Ear Number](./personal-barn-b5-390-add-rabbit-filled.webp)
![Add Rabbit at 390 after one Save Rabbit press: saved toast, no warning](./personal-barn-b5-390-saved-one-press.webp)
![Herd search at 390 with Ear Number placeholder](./personal-barn-b5-390-herd-search-empty.webp)
![Herd search at 390 finds B5 Kit 390](./personal-barn-b5-390-herd-found.webp)
![Add Rabbit at 1280 with Ear Number label, placeholder and visible Doe](./personal-barn-b5-1280-add-rabbit-empty.webp)
![Ownership row at 1280 with Owned visibly selected](./personal-barn-b5-1280-ownership-selected.webp)
![Herd search at 1280 finds B5 Kit 1280](./personal-barn-b5-1280-herd-found.webp)

## PART 2 — FOR AI / DEVELOPERS

### Run and evidence

- Fresh `AskKim/A3-5` `origin/main` `971606555`, merged forward to `550e4ff47`. Keeper build (`npm run build`, PASS), served from `dist/` on `http://127.0.0.1:3010`; Chromium headless, fresh browser contexts per width.
- Onboarding steps 1–3 were finished with `Finish with sample herd` at each width. Walk: Herd → Add Rabbit → `Keep both` on the sample-data gate → check labels and computed styles → fill only `Animal Name` and `Ear Number` → press `Save Rabbit` once → check no warning and the saved toast → Herd search by the ear number.
- Targeted tests updated and added:
  - `src/domain/__tests__/modelsHelpers.test.ts`: rabbit label/short/placeholder `Ear Number`; goat stays `ID`.
  - `src/domain/__tests__/syncAndExports.test.ts`: rabbit placeholder `Ear Number, e.g. NZR-301`.
  - `src/components/__tests__/animalEditorModal.render.test.tsx`: targeted tests for the `Ear Number` label + placeholder and for the active fill class on `Doe` and `Owned` with no `[object Object]`; blank-breed save helper now asserts one press.
  - `src/components/__tests__/animalEditorBlankBreed.render.test.tsx`: Name + Ear Number one-press save, edit with blank breed one press, no warning when one field is filled.
  - `src/components/__tests__/animalEditorFocusOrder.render.test.tsx`: blank-breed skeleton saves one press without `Go Back` / `Save Anyway`.
  - `src/components/__tests__/animalEditor.deep.render.test.tsx`, `animalEditorModalRefusals.render.test.tsx`, `benchQuickAddModal.render.test.tsx`: rabbit identifier label updated to `Ear Number`; collision dialog button updated to `Edit Ear Number`; blank-breed warning steps removed.
  - `herdRegistry.render.test.tsx`, `herdPanels.render.test.tsx`, `herdScreenBulkAndFilters.render.test.tsx`, `cagesHiddenModule.render.test.tsx`: rabbit search label and placeholder updated to `Ear Number`.
- Targeted suite: 12 files / 288 tests. After the merge, the one stale herd search label assertion in `herdScreenBulkAndFilters.render.test.tsx` was updated and rerun (42/42 pass); the other 11 files passed in the same run.
- `npm run lint` PASS; `npm run verify:gates` PASS (54 gates); `npm run verify:bundle-budget` PASS both directions:
  - dev preview (base `/A3-5/`): 114 chunks, 647 static edges, 132 precache entries / 4940 KiB, largest code 369 KiB `index-BxwVIv1k.js`, boot 21 chunks / 1187 KiB.
  - keeper (base `/`): 106 chunks, 601 static edges, 125 precache entries / 4624 KiB, largest code 368 KiB `index-DmcD4UCs.js`, boot 21 chunks / 1184 KiB.
  - No ceiling was raised; keeper precache stayed under its unchanged ceiling.
- Protected and off-limits files untouched: `src/main.tsx`, `src/App.tsx`, `index.html`, `prompts/master_system_prompt.md`, `release`, deploy workflows, `AskKim/Pedigree`, `AskKim/A3-6`, scorecard, chunk ceilings, `src/domain/csvExport.ts`, and the staging plan status/`next_action`.
