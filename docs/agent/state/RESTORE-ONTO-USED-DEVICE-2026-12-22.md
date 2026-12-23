SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Restore onto a used device — ZIP, JSON and SQLite at 390 and 1280 — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Shape:** 35 of `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` — restore a backup onto a device that already has a workspace. Done when the app says before it acts whether it merges, overwrites or refuses.
**Base:** fresh `AskKim/A3-5` `origin/main` `948b88430`; branch `freebuff/36af88d2ec2dae65f666cebf`.
**Keeper build measured:** `assets/index-Ao_o4Bhq.js` (commit `948b88430`, built `2026-12-22T17:17:31.952Z`, 125 precache entries, 4637.60 KiB). The walk ran on commit `948b88430` before merge `aa07c014f`.
**Method:** local keeper build served by `npx vite preview`; Chromium at 390 × 844 and 1280 × 900; real Import/Export controls and file inputs. Source workspace **Willow Bend** held Clover (`WB-1`, Doe) and Bramble (`WB-2`, Buck). Used device **Maple Hill** held Hazel (`MH-1`, Doe) and Juniper (`MH-2`, Buck). Backups were real app downloads from Willow Bend: `source-wb.zip` (3,932 B), `source-wb.json` (8,143 B), `source-wb.sqlite` (323,584 B). Each restore case started from a freshly wiped origin and a fresh Getting Started run, so no earlier restore coloured the next one.
**Landing:** commit `a31a73fcf` (ready `2026-12-22T17:35:42Z`) landed on `origin/main` as merge `aa07c014f` at `2026-12-22T17:36:54Z`, wait 67 s.
**Outcome:** the app says **overwrite** before it acts, in all three formats and at both widths, on an empty workspace and on a used one. It does not merge and does not refuse a valid backup. The old herd does not survive the replace; the card says a Backup Copy is saved first, and Local Backups grew from 3 copies to 5 after the ZIP replace. A same-name plus same-tattoo record from another workspace is **not** merged silently by a restore: the merge door adds it, flags both rows with Conflict Alert, and says so. That silent-match path lives in the spreadsheet/CSV importer and is not reachable from the JSON/ZIP/SQLite backup restore doors.

## PART 1 — FOR HUMANS

### What the app says before it acts

Every ZIP, JSON and SQLITE file opened with **Restore / Replace** (or **Replace Workspace (.SQLITE)**) showed the same **Backup check** card before any write:

- Title line: `Backup check: source-wb.zip` (or `source-wb.json`, `source-wb.sqlite`) with a `ZIP` / `JSON` / `SQLITE` tag.
- Mode line: `Willow Bend · Replace all data in this app`.
- Buttons: `Confirm & Replace App Data` and `Cancel`.
- Counts: `Animals 2 (2 active / 0 archived)`, `Photos 0 · 0 B`, `Breedings / Tasks 0 / 1`, `Shows No shows`, `Record checks Duplicate tattoos: 0 / Parent sex mismatch: 0 / Health issues: 0`, `Species in this backup file Rabbit: 2 animals, 0 photos (0 B)`.
- Heading `What replacing will change`, then the exact sentence:
  - Used device (both widths, all three formats): `Current workspace (2 animals: 2 active, 0 archived) → Incoming (2 animals: 2 active, 0 archived, same number of animals). 2 existing local animals are not in this backup: Hazel, Juniper. A Backup Copy of your current workspace is saved first in Local Backups, under Section 01. Restore it from there.`
  - Empty device (both widths, all three formats): `Current workspace (0 animals: 0 active, 0 archived) → Incoming (2 animals: 2 active, 0 archived, 2 more animals). A Backup Copy of your current workspace is saved first in Local Backups, under Section 01. Restore it from there.`

Above the card, the section's own helper already said: `Merge adds new records and keeps what you already have; a matching record is replaced only when the file copy is newer. Restore replaces all records on this device with the backup, and saves a Backup Copy first when there is something to save.` Under the SQLite button it says: `This replaces everything on this device. It cannot merge two herds.`

A keeper can tell beforehand: **replace/overwrite**, not merge, not refuse. The card names the 2 local animals that will be lost. The words are identical at 390 × 844 and 1280 × 900.

### What actually happened

| Width | Format | Workspace before | Result card / toast | Counts after | Old herd (Hazel, Juniper) |
| --- | --- | --- | --- | --- | --- |
| 390 × 844 | ZIP | Maple Hill: Hazel, Juniper | `Restored archive "source-wb.zip" — 2 animals (2 active, 0 archived) and 0 photos.` / `Restored 2 animals (2 active, 0 archived) & 0 photos from ZIP backup.` | All Records `2 animals · 0 breedings`; Herd `Active (2)`: Bramble, Clover | Gone from the live herd |
| 390 × 844 | JSON | Maple Hill: Hazel, Juniper | `Restored JSON backup "source-wb.json" — 2 animals (2 active, 0 archived) and 0 photos.` / `Restored 2 animals (2 active, 0 archived) & 0 photos from JSON backup.` | All Records `2 animals · 0 breedings`; Herd `Active (2)`: Bramble, Clover | Gone from the live herd |
| 390 × 844 | SQLITE | Maple Hill: Hazel, Juniper | `Restored SQLite database "source-wb.sqlite" — 2 animals (2 active, 0 archived) and 0 photos.` / `Loaded SQLite database (2 animals, 0 photos).` | All Records `2 animals · 0 breedings`; Herd `Active (2)`: Bramble, Clover | Gone from the live herd |
| 390 × 844 | ZIP, JSON, SQLITE | Empty workspace (0 animals) | Same three result lines as above | All Records `2 animals · 0 breedings`; Herd `Active (2)`: Bramble, Clover | No old herd to keep |
| 1280 × 900 | ZIP | Maple Hill: Hazel, Juniper | Same ZIP result line | All Records `2 animals · 0 breedings`; Herd `Active (2)`: Bramble, Clover | Gone from the live herd |
| 1280 × 900 | JSON | Maple Hill: Hazel, Juniper | Same JSON result line | All Records `2 animals · 0 breedings`; Herd `Active (2)`: Bramble, Clover | Gone from the live herd |
| 1280 × 900 | SQLITE | Maple Hill: Hazel, Juniper | Same SQLite result line | All Records `2 animals · 0 breedings`; Herd `Active (2)`: Bramble, Clover | Gone from the live herd |

The old herd is not lost outright: the card promised a Backup Copy, and the Import/Export header's `Local Backups` went from `3 Backup Copies · 1 saved locally · 2 rolling` before the ZIP replace to `5 Backup Copies · 2 saved locally · 3 rolling` after it.

### The same-name plus same-tattoo watch

On a used **Maple Hill** workspace holding Hazel (`MH-1`) and a local Clover (`WB-1`, different record from the source workspace), I opened `source-wb.json` with the **Merge (.JSON / .ZIP)** door. Before it acted the card said:

`Backup check: source-wb.json` · `JSON` · `Willow Bend · Add to this app` · buttons `Confirm & Merge Into App Data` and `Cancel` · `What adding will change` · `Will add 2 new animals & 0 new photos, while matching 0 existing animals and 0 photos. A matched record is replaced only when the file copy is newer; otherwise the copy already here stays.`

So the card said **merge (add)**, and it said it matched 0 existing animals even though a Clover with the same name and `WB-1` tattoo was already there. After `Confirm & Merge Into App Data`:

- All Records: `4 animals · 0 breedings`; Herd `Active (4)`.
- The Herd list held **two** Clover `WB-1` rows, both marked `Needs Attention · Conflict Alert`, plus Bramble `WB-2` and Hazel `MH-1`.
- Toast: `UUID/Timestamp sync complete: +2 added, 0 updated, 0 photos merged. Import completed with 2 record(s) needing review (2 with duplicate ID/tattoo). Profiles & pedigrees were flagged for attention.`
- Card: `Imported 3 records: 2 animals, 1 task. They are saved in Maple Hill on this device — open Herd to see them. 1 duplicate tattoo imported and flagged for review.`

No silent merge. The backup merge path matches records by **id**, not by name or tattoo: two records made in different workspaces have different ids, so both survive and the duplicate-tattoo conflict is shown. The same-name-plus-tattoo match rule lives in `findPreexistingAnimalMatch` (`src/domain/importers/conflictResolver.ts`), used by the spreadsheet/CSV importers; no JSON, ZIP or SQLITE restore door calls it. SQLITE has no merge door at all: `Replace Workspace (.SQLITE)` only replaces.

### Screenshots

![390 × 844: used device, ZIP replace preview names Hazel and Juniper as not in the backup](./shape35-2026-12-22-01-used-390-zip-preview.webp)

![390 × 844: used device after ZIP replace, restores Willow Bend over Maple Hill](./shape35-2026-12-22-02-used-390-zip-after.webp)

![390 × 844: used device, JSON replace preview with the same replace words](./shape35-2026-12-22-03-used-390-json-preview.webp)

![390 × 844: used device after JSON replace result card](./shape35-2026-12-22-04-used-390-json-after.webp)

![390 × 844: used device, SQLITE replace preview](./shape35-2026-12-22-05-used-390-sqlite-preview.webp)

![390 × 844: used device after SQLITE replace result card](./shape35-2026-12-22-06-used-390-sqlite-after.webp)

![390 × 844: empty device, ZIP replace preview says 0 animals to 2 animals](./shape35-2026-12-22-07-empty-390-zip-preview.webp)

![390 × 844: empty device, JSON replace preview](./shape35-2026-12-22-08-empty-390-json-preview.webp)

![390 × 844: empty device after JSON replace result card](./shape35-2026-12-22-09-empty-390-json-after.webp)

![390 × 844: empty device, SQLITE replace preview](./shape35-2026-12-22-10-empty-390-sqlite-preview.webp)

![1280 × 900: used device, ZIP replace preview names Hazel and Juniper](./shape35-2026-12-22-11-used-1280-zip-preview.webp)

![1280 × 900: used device after ZIP replace result card](./shape35-2026-12-22-12-used-1280-zip-after.webp)

![1280 × 900: used device, JSON replace preview](./shape35-2026-12-22-13-used-1280-json-preview.webp)

![1280 × 900: used device after JSON replace result card](./shape35-2026-12-22-14-used-1280-json-after.webp)

![1280 × 900: used device, SQLITE replace preview](./shape35-2026-12-22-15-used-1280-sqlite-preview.webp)

![1280 × 900: used device after SQLITE replace result card](./shape35-2026-12-22-16-used-1280-sqlite-after.webp)

![390 × 844: Merge door with local Clover WB-1 already present says add 2 new animals and match 0](./shape35-2026-12-22-17-used-390-merge-samename-preview.webp)

![390 × 844: after merge, the card reports one duplicate tattoo imported and flagged](./shape35-2026-12-22-18-used-390-merge-samename-after.webp)

![390 × 844: Herd list after merge shows two Clover WB-1 rows, both flagged Conflict Alert](./shape35-2026-12-22-19-used-390-merge-samename-herd.webp)

### Not checked

- Encrypted backups, damaged or cut-short files, and photos-only ZIP files onto a used device were not walked here.
- Large tier-2 "Large Restore Warning" path was not walked; both workspaces were 2 rabbits with 0 photos.
- The source backups were 2-animal real downloads; no large-herd restore timing was measured.

## PART 2 — FOR AI / DEVELOPERS

- **No app code, tests, ceilings or deploy files changed.** This is a look-only shape 35 job; the only changes are this page, its 19 screenshots, the docs rows and the wire entry.
- **Preview source:** `src/components/hub/HubImportsPanel.tsx` renders the `Backup check` region. Replace mode shows `Replace all data in this app`, `Confirm & Replace App Data`, and the `What replacing will change` block from `inspection.replaceImpact`; merge mode shows `Add to this app`, `Confirm & Merge Into App Data`, and `What adding will change` from `inspection.mergeImpact`. `inspectSnapshotBeforeRestorePure` in `src/domain/archiveInspector.ts` computes both impacts by id set difference (`computeCollectionSetImpact`) and names dropped local animals.
- **Install path:** `src/hooks/workspaceStore/backupImportController.ts` `installImportedSnapshot` runs `replace` (safety rolling backup, replace snapshot, clear sync/recovery state, reload) or `merge` (`mergeWorkspaceSnapshots`). SQLite uses `importSqliteBytesAction` in `src/hooks/workspaceStore/useBackupFileTransfers.ts`, which saves a safety rolling backup and replaces; the SQLite door has no merge mode.
- **Same-name plus same-tattoo:** `mergeWorkspaceSnapshots` in `src/domain/syncAndExports.ts` uses `mergeByIdAndTimestamp` — matching only on `id`. The duplicate was observed on the running keeper build: local Clover `WB-1` plus incoming Clover `WB-1` with a different id → 4 animals, two flagged rows. The name/tattoo match rule `findPreexistingAnimalMatch` (step 3 exact Tag / Tattoo in `src/domain/importers/conflictResolver.ts`) is called from spreadsheet/CSV import paths, not from the native JSON/ZIP/SQLITE backup restore doors, so that silent path is not reachable from a restore.
- **Empty-workspace wording observation:** on a 0-animal workspace the replace card still says `A Backup Copy of your current workspace is saved first in Local Backups, under Section 01.` No defect raised; recorded as the exact shown words.
- **Build and checks:** `npm run build` PASS (keeper, entry `assets/index-Ao_o4Bhq.js`, `builtAt` `2026-12-22T17:17:31.952Z`, 125 precache entries, 4637.60 KiB); `npm run verify:gates` PASS after docs edits; `git diff --check` PASS; browser walk at 390 × 844 and 1280 × 900 on the local keeper build with 19 screenshots kept under `docs/agent/state/` with the `shape35-2026-12-22-` prefix; no app console errors were required to be cleared beyond the preview tunnel's own manifest/beacon lines. Full `verify:coverage` is CI-owned and not run locally.
- **Scratch cleanup:** downloaded backup files lived in `scratch-restore/` during measurement and were deleted before landing; the preview server was stopped and `/tmp` logs removed.
