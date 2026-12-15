SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — should the import merge button name weights? No: the preview count is not a gain

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

**Chat:** Freebuff, the merge-button weights question. **Branch:** `fix/merge-button-weights`, cut from
`origin/main` `95e4492e9`. Not landed.

### The question

`Merge 5 Animals Into Workspace` names no weights for a file that brings five. The ask was to name
them from the preview's own count, and only above zero, under the rule that every number on that
button must be one the write will honour.

**Answer: no. The number was not added.** The rule stopped it, and one premise in the ask was not
true on this tip.

### Two things the code says

**One: the preview card does not count weights today.** `ImportPreviewSection.tsx:94-99` is headed
`Weights & Care Logs`, but its big number is `preview.careLogs.length` and its sub-line is
`preview.tasks.length scheduled chores`. A spreadsheet weight is stored only as `animal.weightGrams`
(`csvPedigreeImporter.ts:361-363`, written at `:402`), and the shared preview assembly returns
`careLogs: []` for that path (`pedigreeImportEngine.ts:936`). For the walk file the card reads `0`.
The expression `preview.animals.filter((animal) => animal.weightGrams > 0).length` exists only as a
proposal in `docs/agent/findings/IMPORT_RECEIPT_WORDS.md:145`, not on the card.

**Two: that expression is a file count, and the write lands a gain. They disagree.** The write counts
weights from the before and after snapshots:

```
// src/domain/syncAndExports.ts:390-410  countPlatformImportGained
for (const animal of after.animals) {
  if (animal.weightGrams > 0 && weightBefore.get(animal.id) !== animal.weightGrams) weights += 1;
}
```

So a weight counts only when it is new, or when its value moved. Three cases where the file count and
the write disagree:

| Case | File count says | The write lands | Where |
| --- | --- | --- | --- |
| The same file imported twice | `5 Weights` | `0 weights saved on the animals` | pinned today by `platformImportApply.test.tsx` → `reports what the second import of one file actually added: nothing` |
| A weight conflict, and the keeper keeps the herd's value | `1 Weight` | nothing changes; the file's value is dropped | `conflictResolver.ts:485-493` — `weightChoice` defaults to `incoming`, and an `existing` choice returns the stored value |
| Two file rows with the same id | `2 Weights` | one animal lands, so one weight | `syncAndExports.ts:43-70` — `mergeByIdAndTimestamp` keeps one row per id, and drops the incoming row when the local one is newer or the same age |

The button's `Animals` clause is a file count too (`preview.animals.length`), and today's accepted
wording keeps it. That does not make a second file count right: a `5 Weights` that lands as `0` puts
the old fault on a new line, which is exactly what
`docs/decisions/decisions.json` → `2026-12-14-import-merge-button-prints-no-zero` forbids.

### What was done

Nothing on screen changed. The button still reads `Merge 5 Animals & N Records Into Workspace`, with
the records clause shown only when the file brings breedings or care rows. No test was written,
because the red-first pair belongs to the clause that was not added. No screen, field, setting or
module was added. No budget, ceiling, gate or deploy file was touched, and nothing was measured
against the entry chunk, because no app code changed.

### What would make the number honest, if it is wanted

Two paths, and one is already true:

- **After the write.** The toast and the hub line already name the gained weights
  (`5 weights saved on the animals`, and `5 animals and 5 weights added` above zero). That number is
  the one the write honours.
- **Before the write, honestly.** The preview would need to know the herd's current weight for each
  matching animal and the keeper's conflict choice, then count only the animals whose weight will
  change. That is a new preview count set where each importer builds its animals, with the local
  snapshot in hand — the alternative `IMPORT_RECEIPT_WORDS.md:147-149` already names as "more files;
  not measured for bytes".

The no-browser look: nothing on the import screen changed, so no look was taken and none is claimed.

## PART 2 — FOR AI / DEVELOPERS

### The check that settled it

1. Preview weight source: `src/domain/importers/csvPedigreeImporter.ts:361-363` (read) and `:402`
   (write onto the animal); `careLogs: []` at `src/domain/importers/pedigreeImportEngine.ts:936`.
2. Write path: `applyPlatformImportPreview` (`src/hooks/workspaceStore/useBackupFileTransfers.ts:210`)
   → `resolveAnimalsWithConflictChoices` (`:227`) → `mergeWorkspaceSnapshots` (`:283`) →
   `replaceSnapshot` (`:303`) → `countPlatformImportGained` (`:437-441`).
3. Weight conflict: `src/domain/importers/conflictResolver.ts:328-342` raises it,
   `:485-493` resolves it to the stored value when the choice is `existing`.
4. Id collapse: `src/domain/syncAndExports.ts:43-70`.
5. Pinned proof of the re-import case:
   `src/hooks/__tests__/platformImportApply.test.tsx` → `reports what the second import of one file
   actually added: nothing` expects `0 weights saved on the animals` for the same file that brings 5.

### The rule that governs

`docs/decisions/decisions.json` → `2026-12-14-import-merge-button-prints-no-zero`: the button prints
no zero, and names no total the write will not honour; weights wait until the preview can count them
honestly. This page is the measurement that the preview still cannot.

### Left for the owner

- Say whether the honest count is worth the new preview field, or whether the toast and the hub line
  are enough (they already name the gained weights).
- The card's `Weights & Care Logs` heading over a care-log number is a separate, still-open fault from
  `IMPORT_RECEIPT_WORDS.md`; it was not touched here.
