SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — delete words tell the truth, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

Words only, on branch `fix/delete-words-tell-the-truth` from fresh `origin/main` `17cf3c13d`
(green: all 12 check runs `completed` / `success`). The first queue was quarantined because
`main` advanced to `d4e760e19` and the merge conflicted in `docs/README.md`, wire `bo.md` and wire
`INDEX.md`; merged fresh `d4e760e19`, kept both sides and rebuilt the wire index. The retry was not queued:
`origin/main` at `d4e760e19` was red (`build` and `Test, Typecheck & Build` failed on unrelated
workspace store tests), and the branch waits for a green main before queueing.

- The delete dialog, the editor delete notice and the Herd delete toast no longer say `for good`
  or `A deletion is permanent`. They say the animal moves to Archived, that `Restore to Active Herd`
  brings the row back without its cleared details, and what is cleared (photos, weights, care logs,
  notes, cage) beside what stays linked (breeding records, expense records, offspring marks).
- The delete toast keeps true numbers and names what it counts: cleared weights (`2 weights` for
  Clover and Hazel) and still-linked breeding records (`1 breeding record` for Maple). It no longer
  calls a kept pairing part of what went with the animal.
- Restore sentences count stored rows with the Herd split: `Restored 5 animals (3 active, 2 archived)
  & 0 photos from local backup.`, JSON/ZIP/rolling/vault busy notes, and the replace preview
  `Current workspace (5 animals: 3 active, 2 archived) → Incoming (...)`.
- Restore from Archived says `Moved 1 animal back to Active herd. Details cleared by a delete stay
  cleared.` The archived profile line says the same instead of promising the record returns.
- `docs/agent/team/DECISIONS.md` now says keepers are told the record moves to Archived and can be
  brought back to Active, but its details are cleared.

Red first: `tells the truth: the record moves to Archived and its details are cleared, never
permanent` in `deleteAnimalInUse.test.tsx` failed on `Delete Bramble for good? ... A deletion is
permanent`; `names the cleared weights and the still-linked breeding record in the delete toast`
in `animalsCrud.test.ts` failed on `Clover and Hazel are gone for good. With them: 1 pairing.`;
`says how many restored animals are active and how many are archived` in `opfsVaultActions.test.ts`
failed on `Restored 5 animals & 1 photo from local backup.` After the change all 3 pass, and the
13 focused files pass with 272 tests.

Looked at the built app in the cloud browser: opened Herd, `Cinnamon Hollow Ember`, Edit, Delete
anyway at 390×844 and 1280×900; the delete notice reads the new wording, wraps inside the modal and
stays readable at both widths. No truncation or overflow found.

Not changed: no stored shape, no `deleted_at` column, no delete or restore behaviour, no ceiling or
budget, no prompt, scorecard, deploy file, keep-off list or AskKim/Pedigree file. Left for a
behaviour change: the bulk `Restore to Active` button still shows on Active animals and silently
skips a hard cull while counting it (`decision-herd-archive-restore-controls`); batch delete still
asks no confirmation question before `Confirm Delete (N)`.

Open question for Kim: should a deleted animal's Archived row keep `Restore to Active Herd` and
the `Restore to Active Herd` label, or should the stub leave the Archived list (which needs a stored
delete marker in SQLite)?

## PART 2 — FOR AI / DEVELOPERS

- **Branch and base:** `fix/delete-words-tell-the-truth` from `origin/main` `17cf3c13d`, merged
  fresh `origin/main` `d4e760e19` after the first queue quarantined for the three docs conflicts;
  code and tests commit `c0243aa70`.
- **Copy sources changed:** `src/components/animalEditor/DeleteAnimalDialog.tsx`,
  `src/components/AnimalEditorModal.tsx` (`describeDeletedAnimal`), `src/hooks/workspaceStore/useAnimalsCrud.ts`
  (`archiveAnimalsAction`, `describeDeletedAnimals`), `src/hooks/workspaceStore/useOpfsVaultActions.ts`,
  `src/hooks/workspaceStore/useRollingBackupActions.ts`,
  `src/hooks/workspaceStore/collectionBackupImportActions.ts`,
  `src/components/hub/useHubBackupActions.ts`, `src/components/hub/HubImportsPanel.tsx`,
  `src/components/herd/AnimalProfileView.tsx`, and `docs/agent/team/DECISIONS.md`.
- **Count helpers:** `formatAnimalCountsByHerd` in `src/domain/models/helpers.ts`;
  `replaceImpact.currentActiveAnimalCount` / `currentArchivedAnimalCount` in
  `src/domain/archiveInspector.ts`; weight count in `describeDeletedAnimals` from
  `weightGrams > 0`; linked count from untouched `breedings` / `ledgerEntries` rows.
- **Tests added:** `src/hooks/__tests__/deleteAnimalInUse.test.tsx` (render test, dialog),
  `src/hooks/__tests__/animalsCrud.test.ts` (delete count sentence),
  `src/hooks/__tests__/opfsVaultActions.test.ts` (mixed active/archived restore count).
- **Tests updated:** existing expected strings in `animalEditor.deep.render.test.tsx`,
  `animalEditorModal.render.test.tsx`, `animalsCrud.test.ts`, `animalsCrudResiduals.test.ts`,
  `collectionActions.test.tsx`, `rollingBackupActions.test.ts`, `opfsVaultActions.test.ts`,
  `importExportHubBackupRestore.render.test.tsx`, `hubImportsPanel.render.test.tsx`,
  `importExportHubModes.render.test.tsx`, `archiveInspectorBranches.test.ts`,
  `stageBResilience.test.ts`.
- **Checks:** `npx vitest run` on the 13 changed test files: 272 passed; `npx tsc --noEmit`: 0;
  `npm run verify:human-register`: PASS; `npm run verify:gates`: PASS (all gates); `npm run build`:
  PASS; `npm run audit:docs -- --check`: 0 findings; `npm run verify:agent-doc-links`: PASS;
  `npm run verify:wire`, `verify:wire-index`, `verify:cold-store`: PASS. Main green at `17cf3c13d`
  before queueing (12/12 check runs success).
- **Wire:** one `bo` entry appended with `npm run wire:append`, `docs/agent/team/wire/INDEX.md`
  rebuilt with `npm run wire:index`.
