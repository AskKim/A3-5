SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — sample-parent reminder and child tagging, 2026-12-19

**Last-Edited Timestamp:** 2026-12-19
**Request:** `SAMPLE-PARENT-REMINDER-1` / `SAMPLE-PARENT-CHILD-TAG-1`
**Branch:** `freebuff/3a0b14d148bcebe28c38d70a`, from fresh `origin/main` `23842337f7`.

## PART 1 — FOR HUMANS

### What Kim asked for

A non-sample animal with a built-in sample rabbit as Sire or Dam must warn before save that it
becomes sample data too: in the sample delete group, removed on sample-data removal, and left out
of backups that exclude sample animals unless the keeper chooses to include them. The warning stays
while a sample parent is selected, clears when the parent becomes a keeper animal or Unknown, and
does not show when editing a built-in sample animal itself. Any animal with a sample parent must be
sample-managed in counts, cleanup, backup exclusion and related sample-aware paths; built-in sample
animals keep their sample marker and identity through selection, edit and save.

### What was already on main and what was still wrong

The main reminder, child tagging, counts, cleanup, backup exclusion and confirmation counts were
already on `main` in `45632adfc` (`feat(sample): warn on sample parents and manage sample-parent
children`). Rechecking that work against the request found three gaps fixed here:

1. **Sample-parent detection stopped after three passes.** `collectSampleManagedAnimalIds` walked
   the herd only three times, so a descendant four or more links below a sample animal could be
   missed when records arrived out of parent-first order (for example after an import or restore).
   It now runs to a fixed point, so every descendant of a sample animal is sample-managed at any
   depth, in counts, cleanup and backup exclusion.
2. **The prior-use sentinel counted a sample-parent child as keeper data.** `markPriorUseSentinelFromSnapshot`
   in OPFS storage used only the `seed-` id prefix to find sample animals, so a non-seed child with
   a sample parent could make a sample-only workspace look like it held real keeper records and
   trigger wiped-storage recovery. It now excludes sample-managed animals from `nonTestingCount`.
3. **The warning disagreed with the tagging rule for edited built-in sample animals.** The parent
   fields treated any `seed-` id as a sample parent, even after the keeper had edited that built-in
   animal (when it becomes the keeper's own record and is not sample-managed). The warning now uses
   the same sample-managed set as tagging, counts, cleanup and backups.

Built-in sample animals still keep their `seed-` id and sample marker through Add/Edit Rabbit,
Bench quick add and save.

### Files touched

- `src/domain/models/helpers.ts` — fixed-point sample-managed collection.
- `src/components/herd/AnimalEditorSections.tsx` — parent warning follows the sample-managed set.
- `src/components/bench/BenchQuickAddModal.tsx` — quick-add warning follows the sample-managed set.
- `src/storage/opfsStorage.ts` — prior-use sentinel excludes sample-parent children.
- `src/domain/__tests__/sampleParentChild.test.ts` — deep descendant coverage.
- `src/components/__tests__/sampleParentReminder.render.test.tsx` — edited built-in sample parent
  warning coverage.
- `src/storage/__tests__/opfsStorageSalvage.test.ts` — sentinel count coverage.
- This state page, rows in `docs/README.md` and `docs/agent/README.md`, and the `chats` wire entry
  rebuilt into `docs/agent/team/wire/INDEX.md`.
- `KNOWLEDGE_BASE.md` — generated footprint counts refreshed by `npm run knowledge:write`.

No `AskKim/Pedigree`, `release.yml`, live deploy, gate, ceiling, budget, prompt or master prompt was
changed.

### Checks

- Red-first focused run before the fix: **2 failed | 32 passed (34 tests)** across the three
  focused files.
- After the fix: focused **4 files | 39 tests passed** (`sampleParentChild.test.ts`,
  `sampleParentReminder.render.test.tsx`, `opfsStorageSalvage.test.ts`,
  `sampleParentChildCrud.test.ts`), including the 17 tests already on main.
- `npx tsc --noEmit`, `npm run verify:gates`, `npm run build`, `npm run verify:chunks` and the
  bundle budget check pass as recorded in the final reply.
- Browser look at 390 × 844: not taken for this follow-up; the warning layout and copy are
  unchanged from `45632adfc`.

## PART 2 — FOR AI / DEVELOPERS

- `collectSampleManagedAnimalIds` in `src/domain/models/helpers.ts` seeds from unedited built-in
  sample animals (`isSampleRecordAnimal`) then loops until no new id is added. A non-seed animal,
  or an unedited sample record, is added when `sireId` or `damId` is already in the set. Edited
  built-in sample animals stay out, matching `isSampleRecordAnimal` and purge behavior.
- `AnimalEditorSections` and `BenchQuickAddModal` derive `isSampleParent` from `sampleManagedIds`
  (with the old prefix fallback only when the section gets no set).
- `markPriorUseSentinelFromSnapshot` counts `!isSampleTestingId(a.id) && !sampleManagedIds.has(a.id)`.
- Existing behavior from `45632adfc`: warning in Add/Edit Rabbit and Bench Quick Add for Sire and
  Dam; counts in `countSpeciesTestingRecords`, `countSpeciesTestingAnimals`,
  `evaluateSetupState`, `evaluateSampleDataNudges`, `countSpeciesRecordBreakdown`; removal in
  `purgeSpeciesTestingDataPure`; exclusion in `exportWorkspaceBackupJson` and
  `stripSampleDataFromSnapshot`; `SampleDataNotice` banner/confirmation and `SampleDataNudges`
  backup warning; `HerdScreen` Sample filter/chip; `Storage Stress Clear` leaves the child because
  it removes only its own marked rows.
