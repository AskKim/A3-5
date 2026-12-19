SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — red-main animal editor test expectations, 2026-12-19

**Last-Edited Timestamp:** 2026-12-19
**Job:** Red-main fix job from Bea 2026-12-19 02:12 CST: two older editor test files still expected a first-click blank-breed save after `BLANK-BREED-SAVE-GUIDE-1`.
**Chat / branch:** Freebuff chat, branch `freebuff/61d61a3395ed8dab67342250`.
**Base:** fresh `origin/main` at `d4e36294862c64f0afb8fe0af21d0dc2546f10a8` on 2026-12-19. Work only in `AskKim/A3-5`; land through the Merge Train.

## PART 1 — FOR HUMANS

All 12 failures were old test expectations, not code regressions. The ruled blank-breed warning still shows, still lets the keeper choose Go Back or Save Anyway, and never blocks. The two tests files now press Save, check the warning and that nothing saved yet, then press Save Anyway and check the blanks were saved unchanged. No app code, warning words, gates, ceilings or budget changed.

### Failures confirmed on `d4e362948`

`src/components/__tests__/animalEditorModal.render.test.tsx` — 10 failed:
1. `AnimalEditorModal weight unit > WEIGHT-UNITS-ENTRY-1: accepts # on a phone keyboard and shows examples for the active unit`
2. `AnimalEditorModal weight unit > WEIGHT-UNITS-ENTRY-1: reads 10.5 as 10 lb 5 oz in both pound-ounce units`
3. `AnimalEditorModal weight unit > WEIGHT-UNITS-ENTRY-1: reads a bare number in grams and shows the grams example`
4. `AnimalEditorModal weight unit > saves the weight in the unit the keeper picks`
5. `AnimalEditorModal weight unit > keeps the weight when the unit changes after the number is typed`
6. `AnimalEditorModal weight unit > remembers the unit the keeper picked as the species default`
7. `AnimalEditorModal weight unit > leaves the species default alone when the keeper keeps it`
8. `AnimalEditorModal photos > adds a photo to an animal whose breed, species and photo list fields are missing`
9. `AnimalEditorModal save failures > shows the thrown error and keeps the typed entries`
10. `AnimalEditorModal save failures > explains a failed browser-storage write when the store returns null`

`src/components/__tests__/animalEditor.deep.render.test.tsx` — 2 failed:
11. `AnimalEditorModal guards > opens the collision dialog for a reused same-sex ear number and saves on Add anyway`
12. `AnimalEditorModal guards > returns to the ear number field instead of saving when Edit is chosen`

Run before the fix: 2 files failed, 12 failed | 40 passed (52).

### What changed — tests only

- `animalEditorModal.render.test.tsx`: added helper `saveWithBlankBreedWarning(onSave)` that clicks Save Rabbit, checks the `No breed or variety/color` warning and both buttons, checks `onSave` was not called yet, clicks `Save Anyway`, waits for one save, and asserts the draft has `breed: ''` and `variety: ''`. The 10 failing tests now use it and keep every original weight, photo, species, storage-error and remembered-unit assertion. The sparse-animal photo test is an Edit Rabbit case, so Add and Edit both cover the warning and Save Anyway.
- `animalEditor.deep.render.test.tsx`: both failing tests first click Save Rabbit, check the blank-breed warning, then click `Save Anyway` before the existing ear-number collision assertions. The Add anyway test also asserts the saved draft kept the blank breed and variety and still sets `needsFixLater: true`; the Edit ear number test still asserts no save.
- No app code changed. No check was deleted or weakened.

### Checks

- The two files: 2 passed, 52 passed.
- `npx tsc --noEmit`: PASS (exit 0).
- Focused related tests (both files plus `animalEditorBlankBreed.render.test.tsx`, `animalEditor.render.test.tsx`, `animalEditorModalRefusals.render.test.tsx`, `speciesAgeBounds.render.test.tsx`, `editorValidation.test.ts`): 7 files / 100 tests passed.
- `npm run verify:bundle-budget`: PASS both directions. Dev preview 114 chunks, 674 static edges, largest code chunk 372 KiB, precache 134 entries / 4955 KiB, boot 25 chunks / 1216 KiB; keeper 107 chunks, 628 static edges, largest code chunk 371 KiB, precache 127 entries / 4589 KiB, boot 25 chunks / 1213 KiB.
- `npm run verify:gates`: PASS — every gate in this half is green (the coverage floor is not run by that command; the Merge Train / `npm run verify` runs it next).
- Docs: `npm run audit:docs -- --check` PASS (4,968 files, 72 READMEs, 0 findings); `npm run verify:readmes` PASS; `npm run verify:wire` PASS (7 author files, 647 entries); `npm run verify:wire-index` PASS; `npm run verify:landing-tree` PASS.
- Landing: through the Merge Train; the landed merge commit and main tip are in the chat reply.

### Files changed

- Tests only: `src/components/__tests__/animalEditorModal.render.test.tsx`, `src/components/__tests__/animalEditor.deep.render.test.tsx`.
- Docs: this page, its rows in `docs/README.md` and `docs/agent/README.md`, wire entry in `docs/agent/team/wire/chats.md` (index rebuilt), `KNOWLEDGE_BASE.md` regenerated if needed.

### Housekeeping

- Removed scratch logs and PIDs under `/tmp`; removed no worktree needed beyond the scratch check; kept only the committed test changes, state page, README rows, wire entry/index and regenerated `KNOWLEDGE_BASE.md`. The Merge Train deletes the remote queue branch. No kept file, live repo, other chat worktree/branch, `release.yml`, gates, ceilings, budget or master prompt was touched.

## PART 2 — FOR AI / DEVELOPERS

- **Behavior confirmed:** `AnimalEditorModal.tsx` keeps `pendingBlankBreedWarning`; first Save with `breed.trim()` and `variety.trim()` both empty stops before other save work and shows `EditorWarning` with `Go Back` and `Save Anyway`. `Save Anyway` calls `submitAnimalForm(true)` and saves the values unchanged. Not a hard block.
- **Test helper:** `saveWithBlankBreedWarning` lives in `animalEditorModal.render.test.tsx`; the deep test file asserts the same warning and Save Anyway path inline before the ear-number collision dialog. All original assertions remain.
- **Red evidence:** confirmed 12 failing tests on `d4e362948` before edits; after edits 2 files / 52 tests pass and focused 7 files / 100 tests pass.
