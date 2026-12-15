# Cold-store backup export fix — finding 6 of the keeper backup/cold-store walk

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

The app called its export complete while leaving cold-store animals, their photos, their care logs
and their cold-store flag out of the file. The fix takes the include path: the ZIP and JSON exports
now carry the cold-store records, and a restore lands those animals in the active herd with the
same ids, ARBA registration numbers, status, photos and care logs. This was chosen because it fits
one landing and gives the keeper every record rather than a warning about a missing one.

The failing-first test offloaded Flint, exported the backup, and proved the ZIP and JSON now hold
Flint's `ARBA-501`, `photo-flint`, `log-flint` and `offloadedColdKey`. The restore path clears the
cold-store flag on a restored snapshot, because a new phone has no matching cold store bundle to
load from, so the animal is immediately usable in the herd instead of an offloaded stub.

The screens were then walked in the agent browser at 390x844 and 1280x900. Flint was offloaded with
one photo and one care log, the complete ZIP and the JSON were exported, and each was restored into
a clean workspace in a new browser profile. The restored animal kept the same id, `ARBA-501`, Sold
status, photo and care log, and the cold-store total was 0 after each restore. The walk found two
copy faults, both fixed and tested: the hub telemetry said 0 animals and 0 photos while the cold
store held 1 of each, and the export/restore lines said `1 animals` and `1 photo files`.

## PART 2 — FOR AI / DEVELOPERS

### Path taken and why

Preferred include path. `mergeColdStoreBundlesIntoExportSnapshot` in
`src/domain/backupVaultMerge.ts` merges unpacked cold-store bundles into every export snapshot
(full JSON, database-only JSON, complete ZIP, photos-only ZIP and records CSV). The hub action
loads bundles through `loadOpfsColdBundlesForExport` in `src/storage/opfsStorage.ts`; a bundle that
cannot be read is counted and named in the export feedback sentence. Cold animals keep their own id,
ARBA registration number, status, photos, care logs and `offloadedColdKey` / `offloadedAtIso`.

Restore uses `releaseRestoredColdStoreFlags` in `src/domain/backupStatus.ts`, called once in
`installImportedSnapshot` (`src/hooks/workspaceStore/backupImportController.ts`) for both JSON and
archive imports, so the cold-store flag is cleared before replace or merge and the animal lands in
the active herd with the same identity.

`hydrateSnapshotForExport` was left unchanged because cold offload uses it and a global change would
re-include offloaded animals into the active snapshot outside export.

### Browser walk

Dev server on port 3013 at base `/`, Chromium through the agent browser. The walk used a fresh
workspace named `Cold Store Walk`, one Rabbit named Flint (`NZR-501`, `ARBA-501`, Sold), one photo
and one care log (`Cold store walk note`). Flint was offloaded from the editor prompt. The complete
ZIP was 6,859 B and the JSON was 11,148 B. Each file was restored into a separate clean workspace
(`New Phone ZIP`, `New Phone JSON`) in a new browser profile.

| Check | ZIP restore | JSON restore |
| --- | --- | --- |
| Animal id | `b7d927f8-93a3-4f75-a8ba-c069f1cc93a2` | same |
| ARBA number | `ARBA-501` | same |
| Status | Sold, archived | same |
| Photo id | `01c66c6d-d125-4903-a995-03ba21ac4ad6` | same |
| Care log id | `b145cd7b-1197-4a0d-aaaf-aa2c365c9cc2` | same |
| Cold-store flag after restore | cleared | cleared |
| Offloaded animals total after restore | `Offloaded animals (0)` | `Offloaded animals (0)` |

The restored profile read `NZR-501 · Rabbit · Sold · Archived (Pedigree Retained)`,
`Registration / GC ARBA-501`, `Animal Photos (1)` and
`Weights, Show Legs & Care Journal (1 entry)` with `Cold store walk note`.

### Copy read at both widths

- Complete Archive button: `Complete Archive (.ZIP)` at 390 and 1280. Its title reads
  `Includes database JSON (with cold-store animals), records CSV, and organized animal photos (with cold-store photos)`.
- Photos Folder Archive button: `Photos Folder Archive (1) (.ZIP)` at 390 and 1280. Its title reads
  `Download all animal images, including cold-store photos, organized into species & animal folders (.ZIP)`.
- Export feedback after the complete ZIP: `Saved pedigree-archive-...zip to your browser's Downloads folder (1 animal · 1 photo file · 6.7 KB).` at 390 and 1280.
- ZIP README title: `The Free Pedigree Project — Complete Portable Backup Archive (.ZIP)`.
- ZIP README restore sentence:
  `To restore or merge everything back into The Free Pedigree Project on any phone or PC (a cold-store animal lands in the herd when its cold-store bundle is not on that phone):`
  The README is plain text inside the ZIP, so it has no width-dependent layout; it was read from
  both exported files.

### Faults found and fixed

1. Hub telemetry left cold-store records out. With one cold-store animal and photo it read
   `Workspace Records 0 animals` and `Stored Photos 0 photos · 0 B`, while the same screen offered
   `Photos Folder Archive (1) (.ZIP)` and `Cold store (1 · 1 animals)`. The header now counts the
   cold-store records in the totals and names them: `1 animal · 0 breedings`,
   `1 species · 0 chores · 1 cold-store animal`, `1 photo`, and
   `1 cold-store photo · preserved in .ZIP & full .JSON`. The button now reads
   `Offloaded animals (1 · 1 animal)` after the destination-copy rename.
2. Singular counts used plural words. The export line read
   `Saved pedigree-archive-...zip (1 animals · 1 photo files · 6.7 KB).` and the restore inspector
   read `Rabbit: 1 animals, 1 photos` and `Incoming (1 animals, net +1)`. They now read
   `Saved pedigree-archive-...zip to your browser's Downloads folder (1 animal · 1 photo file · 6.7 KB).`,
   `Rabbit: 1 animal, 1 photo` and `Incoming (1 animal, net +1)`.

### Screenshots

All screenshots are in `docs/agent/state/backup-cold-store-export-2026-12-15/`.

| File | State |
| --- | --- |
| `01-hub-with-cold-store-390.png` | Hub at 390 with one cold-store animal and photo; header counts and cold-store wording. |
| `01-hub-with-cold-store-1280.png` | Same hub at 1280. |
| `02-hub-backup-copy-390.png` | Backup buttons and photo-count words at 390. |
| `02-hub-backup-copy-1280.png` | Backup buttons and photo-count words at 1280. |
| `03-hub-export-done-390.png` | Export feedback after the complete ZIP at 390: `1 animal · 1 photo file`. |
| `03-hub-export-done-1280.png` | Same export feedback at 1280. |
| `04-restore-inspector-zip-390.png` | ZIP pre-restore inspector with singular species and incoming counts. |
| `04-restore-inspector-json-390.png` | JSON pre-restore inspector with the same singular counts. |
| `05-restored-hub-390.png` | Restored ZIP workspace hub at 390. |
| `05-restored-hub-1280.png` | Restored ZIP workspace hub at 1280. |
| `06-hub-cold-store-button-390.png` | Offloaded animals button at 390: `Offloaded animals (1 · 1 animal)`. |
| `07-restored-profile-390.png` | Restored Flint profile at 390. |
| `07-restored-profile-1280.png` | Restored Flint profile at 1280, with `ARBA-501` and the photo. |
| `08-restored-profile-care-390.png` | Restored care journal at 390. |
| `08-restored-profile-care-1280.png` | Restored care journal at 1280. |
| `09-restored-json-hub-390.png` | Restored JSON workspace hub at 390. |
| `10-restored-cold-store-390.png` | Offloaded animals total after restore at 390: `Offloaded animals (0)`. |
| `10-restored-cold-store-1280.png` | Offloaded animals total after restore at 1280: `Offloaded animals (0)`. |
| `11-restored-json-profile-390.png` | Restored JSON Flint profile at 390. |
| `11-restored-json-profile-1280.png` | Restored JSON Flint profile at 1280. |

### Proof

- Failing first: `src/domain/__tests__/backupColdStoreExport.test.ts` failed with
  `mergeColdStoreBundlesIntoExportSnapshot is not a function` before the helper existed; it now
  proves ZIP and JSON content after an offload and the restore flag release.
- `src/components/__tests__/componentsBindingResiduals.test.tsx` adds a hub-level export proof with
  cold animal `cold-flint` / `ARBA-501` / `photo-cold` / `offloadedColdKey: cold-key-1`.
- `src/hooks/__tests__/backupImportController.test.ts` adds a restore proof that clears the flag
  while keeping `id` and `ARBA-501`.
- The two copy faults were red first: `hubHeader.render.test.tsx` failed on `1 animal · 0 breedings`
  and the cold-store button, `backupSavedSentence.test.ts` failed on `1 animals · 1 photo files`, and
  `importExportHubBackupRestore.render.test.tsx` failed on `Rabbit: 1 animals, 1 photos`.

### Checks

- Focused suites: 9 files / 170 tests pass (hub header, saved sentence, restore inspector, hub
  imports, hub panels, binding residuals, cold-store export, restore controller and legacy v4 fixture).
- `npx tsc --noEmit`: pass
- `npm run build`: pass
- `npm run verify:chunks`: PASS, 108 chunks, 620 static edges, 0 cycles, largest code chunk 372 KiB
  (`index`), boot 25 chunks / 1,203 KiB.
- `npm run verify:gates`: pass (all gates green after `npm run knowledge:write`)
- `npm run audit:docs -- --check`: pass, 0 findings
- Browser look: viewed at 390x844 and 1280x900 in the agent browser; screenshots above.

### Files

- `src/domain/backupVaultMerge.ts`, `src/domain/backupVault.ts` — export merge helper and export.
- `src/storage/opfsStorage.ts` — `loadOpfsColdBundlesForExport`.
- `src/components/hub/useHubBackupActions.ts`, `src/components/hub/HubBackupPanel.tsx` — every
  export carries cold-store bundles; copy names them.
- `src/components/hub/HubHeader.tsx`, `src/components/ImportExportHubScreen.tsx`,
  `src/components/UnifiedBackupVaultPanel.tsx` — hub totals include cold-store records and photos;
  the cold-store button uses the singular for one animal.
- `src/components/hub/backupSavedSentence.ts`, `src/components/hub/HubImportsPanel.tsx` — singular
  animal and photo words in the export and restore lines.
- `src/domain/backupStatus.ts`, `src/hooks/workspaceStore/backupImportController.ts` — restore
  releases the cold-store flag.
- `src/domain/backupArchive.ts` — ZIP README contents and restore wording.
- Tests: `src/domain/__tests__/backupColdStoreExport.test.ts`,
  `src/components/__tests__/componentsBindingResiduals.test.tsx`,
  `src/hooks/__tests__/backupImportController.test.ts`,
  `src/components/__tests__/hubHeader.render.test.tsx`,
  `src/components/__tests__/backupSavedSentence.test.ts`,
  `src/components/__tests__/importExportHubBackupRestore.render.test.tsx`,
  `src/components/__tests__/support/hubFixture.tsx`.
- `docs/README.md` — this state page row.
