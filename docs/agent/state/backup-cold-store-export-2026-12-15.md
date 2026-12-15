# Cold-store backup export fix — finding 6 of the keeper backup/cold-store walk

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

The app called its export complete while leaving cold-store animals, their photos, their care logs
and their cold-store flag out of the file. The fix takes the include path: the ZIP and JSON exports
now carry the cold-store records, and a restore lands those animals in the active herd with the
same ids, ARBA registration numbers, status, photos and care logs. This was chosen because it fits
one landing and gives the keeper every record rather than a warning about a missing one.

The failing-first test offloaded Flint, exported the backup, and proved the ZIP and JSON now hold
five animals with Flint's `ARBA-501`, `photo-flint`, `log-flint` and `offloadedColdKey`. The restore
path clears the cold-store flag on a restored snapshot, because a new phone has no matching cold
store bundle to load from, so the animal is immediately usable in the herd instead of an offloaded
stub. No user-facing copy still calls the file complete while leaving cold-store data out: the ZIP
README, the hub export buttons and photo counts name cold-store animals and photos.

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

### Copy checked and corrected

- ZIP README title stays `Complete Portable Backup Archive (.ZIP)` and its contents list now names
  shows and cold-store animals/photos/care logs/flag; both the in-memory and streaming builders carry
  the same wording, with the restore line noting a cold-store animal lands in the herd when its
  bundle is not on that phone.
- `HubBackupPanel.tsx` button titles and photo counts include cold-store animals and photos.
- `src/domain/backupStatus.ts` "Download a complete .ZIP backup ... safeguard your records, database,
  and images" is left as written because the archive now carries those cold-store records and
  images.

### Proof

- Failing first: `src/domain/__tests__/backupColdStoreExport.test.ts` failed with
  `mergeColdStoreBundlesIntoExportSnapshot is not a function` before the helper existed; it now
  proves ZIP and JSON content after an offload and the restore flag release.
- `src/components/__tests__/componentsBindingResiduals.test.tsx` adds a hub-level export proof with
  cold animal `cold-flint` / `ARBA-501` / `photo-cold` / `offloadedColdKey: cold-key-1`.
- `src/hooks/__tests__/backupImportController.test.ts` adds a restore proof that clears the flag
  while keeping `id` and `ARBA-501`.

### Checks

- Focused backup suites: 22 files / 294 tests pass across the backup domain, hub, import and render suites
- `npx tsc --noEmit`: pass
- `npm run build`: pass
- `npm run verify:chunks`: PASS, 108 chunks, 620 static edges, 0 cycles, largest code chunk 372 KiB
  (`index`), boot 25 chunks / 1,203 KiB; entry chunk measured 380,432 B.
- `npm run verify:gates`: pass (all gates green after `npm run knowledge:write`)
- `npm run audit:docs -- --check`: pass, 0 findings
- Browser look: not viewed in a browser this run; the changed UI is covered by render tests.

### Files

- `src/domain/backupVaultMerge.ts`, `src/domain/backupVault.ts` — export merge helper and export.
- `src/storage/opfsStorage.ts` — `loadOpfsColdBundlesForExport`.
- `src/components/hub/useHubBackupActions.ts`, `src/components/hub/HubBackupPanel.tsx` — every
  export carries cold-store bundles; copy names them.
- `src/domain/backupStatus.ts`, `src/hooks/workspaceStore/backupImportController.ts` — restore
  releases the cold-store flag.
- `src/domain/backupArchive.ts` — ZIP README contents and restore wording.
- `src/domain/__tests__/backupColdStoreExport.test.ts`,
  `src/components/__tests__/componentsBindingResiduals.test.tsx`,
  `src/hooks/__tests__/backupImportController.test.ts` — tests.
- `docs/README.md` — this state page row.
