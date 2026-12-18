SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Herd breed filter and the no-breed rabbit — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

### The short answer

Kim created a rabbit with no breed. In Herd she can see that rabbit, but the breed filter could
not narrow to it. `listHerdBreeds` skipped empty breed text, `filterAndSortHerdAnimals` rejected any
breed that did not equal the chosen breed, and the breed picker only showed when there was more than
one named breed. One named breed plus no-breed rabbits therefore hid the picker, and the no-breed
rabbits had no group of their own.

The Herd breed view now adds a plain `No breed (N)` option when at least one animal in the status
scope has an empty breed. Choosing it lists only those animals. Counts follow the same status scope
as the named breeds. The picker now shows when there are at least two groups, counting named breeds
plus the no-breed group, so one named breed plus no-breed rabbits gets the picker. The closed label
shows `No breed (N)` when that is the current choice. Named breed grouping, sort order and the
`All breeds` default do not change.

### Defect row

| Defect | Failing check | Root cause | Fix |
| --- | --- | --- | --- |
| `HERD-NOBREED-FILTER-1` | Red-first tests failed 4 of 4 new assertions on the pre-fix tree: `herdSelectors.test.ts` two failures (`HERD_NO_BREED_FILTER` filter returned every animal and `countHerdNoBreedAnimals` was missing), `herdRegistry.render.test.tsx` first two failures (no `No breed (2)` option and no picker for one named breed plus no-breed); after the fix all 79 tests in the two files passed. | `listHerdBreeds` skipped empty breed text; `filterAndSortHerdAnimals` compared every animal's breed against the chosen value; `HerdScreen` showed the picker only when `herdBreeks.length > 1`. | Added `HERD_NO_BREED_FILTER` and `countHerdNoBreedAnimals` in `src/components/herd/herdSelectors.ts`, handled the no-breed filter value in `filterAndSortHerdAnimals`, fixed the wrong `listHerdBreeds` comment, and added the `No breed (N)` option, group count and closed label in `src/components/HerdScreen.tsx`. |

### Limits

- Proven by focused selector and page render tests and the gates; the changed screen was not opened
  in a browser or on a phone in this run.
- `BenchScreen` also reads `listHerdBreeds`; it was left unchanged so the fix stays in the Herd
  breed view and does not widen scope.

## PART 2 — FOR AI / DEVELOPERS

- **Base:** fresh `origin/main` `7a35e65e9` (remote main at the run; the task named earlier main tip
  `0ff0dcbf7`).
- **Code changes:**
  - `src/components/herd/herdSelectors.ts`: `HERD_NO_BREED_FILTER` is the filter value for no breed;
    `countHerdNoBreedAnimals` counts trimmed empty breed text; `filterAndSortHerdAnimals` scopes to
    only empty-breed animals for that value and leaves named breed matching and default sort
    unchanged. The `listHerdBreeds` comment now says empty-breed animals are not in the named list.
  - `src/components/HerdScreen.tsx`: `noBreedCount` and `breedGroupCount` drive the picker visibility
    (`breedGroupCount > 1`), the menu close effect, the `No breed (N)` option at the end of the
    listbox, and the closed label for the no-breed choice.
  - `listHerdBreeds` output is unchanged, so existing named breed grouping and `BenchScreen` are
    untouched.
- **Tests:**
  - `src/components/__tests__/herdSelectors.test.ts`: no-breed filter returns only `''` and `'   '`
    breed animals; named breed filter and empty `All breeds` default still work;
    `countHerdNoBreedAnimals` counts empty and spaces.
  - `src/components/__tests__/herdRegistry.render.test.tsx`: `No breed (2)` appears with the Active
    scope count (archived no-breed animal not counted), choosing it lists only no-breed animals and
    shows the closed label, named breeds still filter; picker shows for one named breed plus
    no-breed; no-breed option is hidden when every animal has a breed.
- **Red-first:** the 4 new failing assertions failed before the fix (2 selector, 2 page); after the
  fix both files passed 79/79, then `npx tsc --noEmit`, `npm run verify:gates` and `npm run build`
  passed.
- **Housekeeping:** no temp branch, scratch file or claim file from this chat remains. The tracked
  `scratch/bulk-3000.csv` and `scratch/goats-3000.csv`, the tracked claim
  `docs/plans/claims/workorder-android-sign-in-return.json` for another chat, and pre-existing local
  branches `fix/dev-preview-admin-module` and `land/wire-chats` were left untouched because they
  are not this chat's temporary work.
