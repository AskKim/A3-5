SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# HIDE-CROSSBREED-1 — crossbreeding controls leave the keeper screens

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Kim ruled on 2026-12-15 10:15 CST: crossbreeding cannot be finished for this release, so all
crossbreeding goes out of sight for V3. She said the crossbreeding percentage and crossbreed-into-
full-breed handling will not get handled in this release, all the crossbreeding stuff needs to
vanish for now, and the animals do not need a V3-to-V4 migration.

The cheapest route the repo allows is to hide the controls and sentences directly, without a new
module id. Crossbreeding has no screen, route or panel of its own; its controls sit inside the
species editor, the animal editor and the animal profile, and its settings are shared by stored
species records, backups and the SQLite reader. Adding a module id would mean stubbing or
declaring shared code for staying screens, not a smaller change.

While the controls are hidden, a keeper sees:

- no `Crossbreed Naming` block in the species editor: no `Naming` choice, no `Mutt breed name`
  field, no `Pedigree generations` select and no promote-offspring checkbox;
- no `Crossbreed split:` line and no `Crossbreed check:` warning sentence in the animal editor;
- the stored breed on the animal profile, not a crossbreed or mutt name;
- the stored breed in the pedigree HTML and PDF, not a crossbreed or mutt name.

Hiding is not deleting. Existing crossbreed settings stay in the workspace, backups, imports and
SQLite rows, and they round-trip unchanged. The crossbreed deduction code in
`src/domain/crossbreedFractions.ts`, the model normalizer, storage columns and backup/storage
readers were not changed.

## PART 2 — FOR AI / DEVELOPERS

### What changed

- `src/components/SpeciesEditorModal.tsx`: removed the `Crossbreed Naming` block and its draft
  state. Saving keeps `normalizeCrossbreedSettings(initialProfile?.crossbreed)` unchanged; new
  species get the normalized defaults. Presets no longer write crossbreed settings through the
  hidden controls.
- `src/components/AnimalEditorModal.tsx`: removed the crossbreed split and parent-warning
  calculations and stopped passing their props.
- `src/components/animalEditor/AnimalEditorSpeciesFields.tsx`: removed the `crossbreedNote` prop
  and the `Crossbreed split:` line. No breed-mix percentage input existed in the editor.
- `src/components/herd/AnimalEditorSections.tsx`: removed the `parentCrossbreedWarnings` prop, the
  option warning marks and the `Crossbreed check:` sentence.
- `src/components/herd/AnimalProfileView.tsx`: displays `activeAnimal.breed` instead of
  `resolveCrossbreedBreedName(...)`.
- `src/domain/pdf/pedigreePdf.ts` and `src/domain/syncExportBuilders.ts`: print the stored
  `subject.breed` instead of `resolveCrossbreedBreedName(...)`.

### Stored data and no migration

- `src/domain/models/settingsAndSpecies.ts`, `src/domain/crossbreedFractions.ts`,
  `src/domain/workspaceBackupParsing.ts`, `src/domain/inputSanitization.ts`,
  `src/domain/snapshotChecksum.ts`, `src/domain/importers/herdBossTables.ts` and every
  `src/storage/*` schema, mapper and writer were left untouched.
- A stored species `crossbreed` block survives loading, saving another field in the species
  editor, JSON backup export and restore, and SQLite/backup parsing.
- No schema change, no migration and no deletion of the crossbreed deduction code.

### Keep-off and gates

No module id was added because crossbreeding is not modular, so the module keep-off table and
`scripts/gates.json` stay as they are; `verify:keep-off` accepts only registered module ids. The
keep-off page carries a prose note for HIDE-CROSSBREED-1, and the decision is recorded in
`docs/decisions/decisions.json`.

### Failing-first test

`src/components/__tests__/crossbreedHidden.render.test.tsx` (4 tests) renders the real species and
animal editors with stored crossbreed data, generates the formal pedigree HTML and PDF, and
round-trips a backup:

- no `Crossbreed Naming` block, labels or sentence in the species editor, and the stored block is
  saved unchanged when another field changes;
- no `Crossbreed split` or `Crossbreed check` sentence in the animal editor;
- pedigree HTML and PDF print `New Zealand`, not `Mutt - Meat Type` or `New Zealand x Rex`;
- the stored crossbreed block survives backup export and restore unchanged.

Red first: on the old tree the new suite and the updated existing tests failed (5 files, 7 tests),
with the crossbreed controls, split, profile mutt name and printed crossbreed name still present.
Green after the edits. Existing tests updated for the hidden controls:
`src/components/__tests__/speciesEditorModal.deep.render.test.tsx`,
`src/components/__tests__/animalEditor.deep.render.test.tsx`,
`src/components/__tests__/animalProfileView.render.test.tsx` and
`src/domain/__tests__/syncAndExports.test.ts`.

### Checks run

- Touched suites (new suite, species editor, animal editor, animal profile, sync/exports and
  crossbreed fractions): PASS — 6 files, 131 tests, including the new 4-test suite.
- `npx tsc --noEmit`: PASS (exit 0).
- `npm run verify:gates`: PASS — every gate green after `npm run knowledge:write` and
  `npm run regen:agent-config`.
- `npm run build`: PASS; `npm run verify:chunks`: PASS — 107 chunks, 616 static edges, 0 cycles,
  boot 25 chunks / 1202 KiB, precache 127 entries / 4357 KiB; `npm run verify:hidden-omission`: PASS.
- Browser look on the built app at 390 × 844 and 1280 × 900 (fresh Rabbit sample workspace, Home,
  species dashboard, Rabbit species editor, Herd, crossbred animal profile and its editor): zero
  `crossbreed` or `mutt` text matches in the page body on every screen, empty console errors, and
  the species editor jumps from Ear number uniqueness to Custom Master Task List Milestone Dates.

### Files touched

- `src/components/SpeciesEditorModal.tsx`, `src/components/AnimalEditorModal.tsx`
- `src/components/animalEditor/AnimalEditorSpeciesFields.tsx`,
  `src/components/herd/AnimalEditorSections.tsx`, `src/components/herd/AnimalProfileView.tsx`
- `src/domain/pdf/pedigreePdf.ts`, `src/domain/syncExportBuilders.ts`
- `src/components/__tests__/crossbreedHidden.render.test.tsx` (new),
  `src/components/__tests__/speciesEditorModal.deep.render.test.tsx`,
  `src/components/__tests__/animalEditor.deep.render.test.tsx`,
  `src/components/__tests__/animalProfileView.render.test.tsx`,
  `src/domain/__tests__/syncAndExports.test.ts`
- `docs/agent/state/MODULE_KEEP_OFF.md`, `docs/agent/state/crossbreed-hide-1.md`,
  `docs/decisions/decisions.json`, `docs/README.md`, `docs/agent/team/wire/chats.md`
- Generated renders refreshed by the pre-commit hook.

### Left alone

`src/domain/crossbreedFractions.ts`, its unit tests, the crossbreed data model, backup parsing,
SQLite schema/mappers/writers, CSV/importer code, sample data and the keep-off gate script.
