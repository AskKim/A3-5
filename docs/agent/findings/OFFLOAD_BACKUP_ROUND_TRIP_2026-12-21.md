SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Findings — offload and Admin backup round trip, one rich animal (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Base:** `AskKim/A3-5` fresh `origin/main` `feed7bde2`.
**Scope:** one animal with as much as a record can hold, through (1) offload and restore and
(2) Admin backup export, wipe and restore, in the real app at 390 × 844. No app code changed.

## PART 1 — FOR HUMANS

All animal data survived both round trips. The ARBA registration number survived every path
unchanged. Two fields moved, both expected or benign:

| Path | Field | Before | After | What it means |
| --- | --- | --- | --- | --- |
| Offload → restore | `animals[0].status` | `Sold` | `Active` | `Restore to Active Herd` puts the animal back in the active herd. The sale fields (`soldDateIso`, `salePriceCents`, `buyerName`) were kept. |
| Offload → restore | `animals[0].updatedAt` | pre-offload save time | restore timestamp `2026-12-21T09:10:02.421Z` | Restore stamps the record as changed. Not data loss. |
| Offload → restore (first pass) | `animalPhotos[0].storedBytes` | `561` | `560` | The stored image bytes were identical (`dataUrl` and `thumbnailDataUrl` matched exactly, 560 decoded bytes). The old value overcounted by 1; restore stores the exact decoded length. A second offload → restore left it at `560`. |
| Admin backup export → wipe → restore | — | — | — | Every animal, photo, show, care log and wool field matched exactly (`updatedAt` included). Only `settings` backup/restore bookkeeping (`lastBackupMeta`, `lastRestoreMeta`, `backupReminderSnoozedUntilMs`) differed. |

**What the animal held:** Rabbit `Keeper Doe`, tattoo `KD-001`, breed Mini Rex, variety Castor,
birth date `2024-02-29`, weight 7 lb 1 oz, sex Doe, 2 show legs, `registrationNumber`
`ARBA-1234567`, `grandChampionNumber` `GC-201`, cage `Row 2 Hutch`, acquisition cost $80,
breeder `Willow Farm`, owner `Meadowbrook`, two-line notes, 1 photo, 3 care logs (two weight
checks and one health entry), 2 shows with placements, awards, legs, points, judge names, judge
remarks, E-Leg certificate numbers and an attached E-Leg photo, and 1 wool harvest (a hidden
module row).

**Counts before and after:**

- Before: 1 animal, 1 photo, 3 care logs, 2 shows, 1 wool harvest.
- After offload → restore: 1 animal, 1 photo, 3 care logs, 2 shows, 1 wool harvest (no duplicates).
- After Admin export → wipe → restore: 1 animal, 1 photo, 3 care logs, 2 shows, 1 wool harvest (no duplicates).

### Exact steps run

1. Started a Vite dev server with Admin/dev-preview env, opened the preview at 390 × 844, and
   finished Getting Started with an empty Rabbit workspace.
2. Enabled hidden modules through the browser-local dev override
   (`pedigree.dev.moduleStatusOverrides.v1`: shows, wool, cages, economics, e-legs, growth, admin).
3. Added `Keeper Doe` in the Add Rabbit form and filled every field above, including a photo.
4. Recorded two weight-check care logs and one Health / Vet care log, two ARBA shows with
   Results (BOB/BOS, legs, points, judge, E-Leg cert, E-Leg photo), and one wool harvest.
5. Took a baseline export with Admin → `Back Up Now` (full JSON backup).
6. Offloaded: Edit → Herd Status `Sold` + sold date, price and buyer → `Save Rabbit` →
   `Offload photos and logs` (the animal left the herd: Active 0, Archived 0).
7. Restored: Import/Export → `Offloaded animals (1 · 1 animal)` → `Restore to Active Herd`.
8. Exported again with Admin → `Back Up Now` and compared every field recursively.
9. Admin backup path: wiped the workspace with Settings → `Start over: erase everything in this
   browser` → typed `erase everything` → `Erase everything, permanently`, finished setup empty,
   restored the full JSON through Import/Export → `Restore / Replace (.JSON / .ZIP)` →
   `Confirm & Replace App Data`, then exported again with Admin → `Back Up Now` and compared.
10. Re-ran offload → restore once more from a clean pre-offload export so the only changes were
    the round trip itself.

**Limits:** the photo was a 1 × 1 synthetic PNG, the run was on the dev server rather than a
production build, and hidden modules were switched on with the local dev override. Other species,
the `.zip` and `.SQLite` backup paths, and other devices were not tested.

## PART 2 — FOR AI / DEVELOPERS

- **Paths proven.** Offload used `offloadAnimalsToColdStore` in
  `src/hooks/workspaceStore/useOpfsColdOffload.ts` → `buildColdStoreBundle` in
  `src/domain/backupVaultMerge.ts`; restore used `ColdStoreModal` → `mergeRestoredBundleIntoSnapshot`.
  Admin `Back Up Now` used `src/app/backupNowAction.ts`; wipe used the Settings factory reset;
  restore used `Restore / Replace` → `parseWorkspaceBackupJsonWithStamp` /
  `installImportedSnapshot`.
- **Diff method.** Exports were compared recursively in Node, ignoring only `exportedAtIsoUtc`
  and `exportedAtLocal`. First offload diff (scratch pre-sold baseline): sold fields added by the
  test setup and `updatedAt`; second clean diff: `animals[0].updatedAt` only; backup diff: settings
  bookkeeping only. `storedBytes` was compared as `561` vs `560`: both `dataUrl` and
  `thumbnailDataUrl` strings were equal and decode to 560 bytes.
- **No code change.** No test, gate, rule, workflow or budget file changed. Scratch probe and
  exported JSON files were deleted before landing.
