SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Findings — ZIP and SQLite restore round trips, Rabbit and Sheep (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Base:** the brief's fresh `main` `ef1f75ec96`; the worktree was prepared on `467ecaaaa`, which contains it.
**Scope:** two restore routes that had no walk coverage — `.zip` archive and `.SQLite` database file — each restored into a fresh profile for one dense Rabbit and one dense Sheep. No app code changed.

## PART 1 — FOR HUMANS

Both recovery keys survived every run unchanged. On both species:

- Rabbit `Keeper Doe`: ARBA registration number `ARBA-1234567` and Grand Champion number `GC-201` were the same before and after ZIP restore, and before and after SQLite restore.
- Sheep `Meadow Ewe`: registration number `REG-7654321` and Grand Champion number `GC-777` were the same before and after ZIP restore, and before and after SQLite restore.

Nothing else in the records was lost or changed by SQLite. ZIP changed one photo size number by 1 byte, the same benign correction the earlier JSON/offload check saw:

| Path | Species | Field | Before | After | Meaning |
| --- | --- | --- | --- | --- | --- |
| Complete Backup (.ZIP) → fresh profile restore | Rabbit | `animalPhotos[0].storedBytes` | `537` | `536` | The image itself did not change: the base64 string was identical (739 chars), `thumbnailDataUrl` matched `dataUrl`, and both decode to `536` bytes. The old value overcounted by 1. |
| Complete Backup (.ZIP) → fresh profile restore | Sheep | `animalPhotos[0].storedBytes` | `537` | `536` | Same as Rabbit; image bytes identical, stored length written exactly. |
| Replace Workspace (.SQLITE) → fresh profile restore | Rabbit and Sheep | — | — | — | Recursive comparison found 0 differences. |

**What each dense record held:** one photo, two show events with results and awards, three care entries, weight history and two-line notes.

- Rabbit `Keeper Doe` (KD-001, Doe, Mini Rex, Castor, Row 2 Hutch, 7 lb 1 oz, breeder Willow Farm, owner Meadowbrook): `ARBA-1234567`, `GC-201`, 2 legs; shows `County Fair Open` (ARBA, 2026-03-01, 1st, BOB, +1 leg, 2.5 pts, Judge A, E-48219) and `State Show` (ARBA, 2026-04-01, 2nd, BOS, +1 leg, 2 pts, Judge B, E-48220); care logs `January weigh-in` (2026-01-10, Weight Check, 6 lb 14 oz), `February weigh-in` (2026-02-10, Weight Check, 7 lb 1 oz) and `Nail trim` (2026-02-15, Health / Vet); notes `Line one note. Line two note.`
- Sheep `Meadow Ewe` (EW-001, Ewe, Katahdin, White, Pasture 1, 150 lb, breeder Willow Farm, owner Meadowbrook): `REG-7654321`, `GC-777`, 2 legs; shows `County Fair Sheep Show` (County / State Fair, 2026-03-01, 1st, BOB, +1 leg, 2 pts, Judge A, LEG-001) and `State Sheep Show` (Specialty Club, 2026-04-01, 2nd, BOS, +1 leg, 1.5 pts, Judge B, LEG-002); care logs `January weigh-in` (2026-01-10, Weight Check, 145 lb), `February weigh-in` (2026-02-10, Weight Check, 150 lb) and `Hoof trim` (2026-02-15, Health / Vet); notes `Sheep line one note. Sheep line two note.`

**Counts before and after every run:** 1 animal, 1 photo, 3 care logs, 2 shows, no duplicates. The exported JSON after each restore matched the baseline export on every keeper field except `storedBytes` on the two ZIP runs.

### Exact steps run

1. Started the Vite dev server on port 3000 and opened it in Chromium at 390 × 844. Enabled hidden modules with the browser-local override `pedigree.dev.moduleStatusOverrides.v1` (`shows`, `wool`, `cages`, `economics`, `e-legs`, `growth`, `admin`).
2. Fresh profile, Rabbit only. Added `Keeper Doe` in Add Rabbit with fields, notes and one photo; recorded two Weight Check care logs and one Health / Vet entry; recorded two ARBA shows with Results (awards, legs, points, judge, E-leg notes and cert numbers); edited the animal to add `GC-201` after a show with a judge existed. The form blocks a Grand Champion number until a judged show exists.
3. Exported the baseline with Timestamped Full Backup (.JSON), Complete Backup (.ZIP) and Download Raw .SQLITE DB.
4. Fresh profile (storage cleared), restored `tmp-rabbit-base.zip` through Import/Export → `Restore / Replace (.JSON / .ZIP)` → `Confirm & Replace App Data` (`Restored archive "tmp-rabbit-base.zip".`), exported JSON again and compared.
5. Fresh profile, restored `tmp-rabbit-base.sqlite` through `Replace Workspace (.SQLITE)` → `Confirm & Replace App Data` (`Loaded SQLite database (1 animal, 1 photo).`), exported JSON again and compared.
6. Repeated steps 2–5 with a Sheep-only profile and `Meadow Ewe`, exporting and restoring `tmp-sheep-base.zip` and `tmp-sheep-base.sqlite` into fresh Sheep profiles.

**Limits:** this ran on the dev server, not a production build or an installed phone app. Photos were a 1 × 1 synthetic PNG (stored as a small WebP, 536 bytes). Hidden modules were switched on with the browser-local dev override. Only Rabbit and Sheep were walked; cattle and other species were not.

## PART 2 — FOR AI / DEVELOPERS

- **ZIP path:** import used `parseBackupArchiveInput` in `src/domain/backupArchive.ts` off-thread via `inspectBackupArchiveOffThread`, then `installImportedSnapshot` in `src/hooks/workspaceStore/backupImportController.ts`. Exports came from `Complete Backup (.ZIP)` in `src/components/hub/useHubBackupActions.ts`.
- **SQLite path:** inspection used `inspectSqliteRestoreBytesAction` (`src/hooks/workspaceStore/useBackupFileTransfers.ts`) and commit used `importSqliteBytesAction` → `WebSqliteAdapter.importRawSqliteBytes` (`src/storage/webSqliteAdapter.ts`).
- **Diff method:** each baseline and restored workspace was exported through `Timestamped Full Backup (.JSON)` and compared in Node, ignoring only `exportedAtIsoUtc`, `exportedAtLocal`, `workspaceSummary`, schema envelope fields and settings backup/restore bookkeeping (`lastBackupMeta`, `lastRestoreMeta`, `backupReminderSnoozedUntilMs`, `updatedAt`). Arrays were matched by `id`.
- **Observed diffs:** Rabbit ZIP: `animalPhotos[0].storedBytes` `537 -> 536` only. Sheep ZIP: same single field. Both SQLite runs: `{ count: 0, diffs: [] }`. The base64 image string was byte-for-byte equal before and after (`dataUrl` 739 chars, `thumbnailDataUrl === dataUrl`, decoded length 536); only the stored-byte metadata corrected from an overcount.
- **Pre-landing code check:** a temporary Vitest scratch exercised the same ZIP (`buildCompleteBackupZipArchive` → `parseBackupArchiveInput`) and SQLite (`WebSqliteAdapter.replaceSnapshot` → `exportRawSqliteBytes` → `importRawSqliteBytes`) paths for Rabbit and Sheep; every set field survived. Scratch test and temporary exports were deleted before landing; no code changed because no field loss was found.
- **Landing:** docs-only change (this page plus index rows and one wire entry). `verify:gates` run per the docs-only rule; `verify:coverage` skipped (docs-only).
