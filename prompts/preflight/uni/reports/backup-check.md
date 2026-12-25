# Backup Check — 2026-12-25T08:55:00Z — freebuff — scorecard-job4-sweep-2026-12-25 @ 8565af041

**Base:** `1a9685afeccdaea0c57e81dd1ee94727483b6abf` (fresh `origin/main`, 2026-12-24T06:34:29Z).
**Fix tip:** `0ac2a1c550eee46141bcf338fc58b0c30682990c` (fresh `origin/main`, 2026-12-24T08:48Z; four fix landings below).
**Re-verification tip:** `8565af041` (current `origin/main`, 2026-12-25; scorecard job 4 alpha.4 sweep on main).
**Engine pin:** submodule `packages/engine` at `c169fd134e9545969fc58eef957d659212bfaf93` (`v0.1.0-alpha.5`); npm dependency `@askkim/offline-pwa-engine` `0.1.0-alpha.5`.
**Mode:** full sweep step `backup-check`, re-verified on the current main tip by focused tests only (no browser/build in this sweep step). No ceiling or budget raised, no test skipped or narrowed, nothing under `prompts/` changed except this report, no manifest edit, no `AGENTS.md`, master prompt, deploy file or live-repo change.

**Current sweep run (2026-12-25T08:55Z, `8565af041`):** `npx vitest run src/domain/__tests__/backupVault.test.ts src/domain/__tests__/backupArchive.test.ts src/domain/__tests__/backupArchiveGuards.test.ts src/storage/__tests__/durabilityKillPoints.test.ts src/hooks/__tests__/restoreOrchestrator.test.ts src/hooks/__tests__/backupImportController.test.ts src/hooks/__tests__/backupFileTransfers.test.ts src/hooks/__tests__/backupCopyRestore.test.ts src/storage/__tests__/snapshotRestoreRoundTrip.test.ts src/storage/__tests__/opfsVaultCorruption.test.ts src/storage/__tests__/opfsStorageSalvage.test.ts src/storage/__tests__/passphraseAndClockSkew.test.ts src/components/__tests__/importRestorePlainSentences.test.tsx` exit 0 → 13 files, 169 tests passed. Since `10e732051`, 46 Phase-A scope files changed; `src/components/hub/backupSentences.ts` adds a storage-full restore refusal sentence using the existing engine `isStorageFullError` check, and no backup/vault/restore suite or cap/rollback path changed. No fresh backup archive snapshot or browser round trip was run in this sweep step; the three browser/device rows below stay `UNVERIFIED` under `HUM-3`.

## Verdict

SCORE: 92/100 — PASS (flagged=0 unresolved=0)

The core protections hold on current main: sealed JSON backups refuse a one-byte cut inside a value, current-schema and un-stamped vault envelopes refuse a missing or wrong SHA-256, the vault loader verifies the checksum before restore, SQLite restore rolls back its working copy on a rejected image, and all three restore paths put the previous workspace back when a post-read step fails. All four findings are fixed on main: every restore door checks the size cap before reading, refusal copy keeps the size limit and failed-restore reason, and post-replace failures roll back in every path. The three browser/device round trips remain `UNVERIFIED` in this headless run and are carried by `HUM-3`. Engine F7 is now fixed in `@askkim/offline-pwa-engine` 0.1.0-alpha.4: `safeUnzipArchive` checks each entry's declared size while streaming and refuses a declared/actual mismatch.

Score rule: start at 100, minus 6 per open MED finding, minus 8 while the three device round trips are `UNVERIFIED` (carried by `HUM-3`, not counted as findings).

## Inventory

### Checks run (command — exit — result)

| Command | Exit | Result |
| --- | ---: | --- |
| `git fetch origin refs/heads/main:refs/remotes/origin/main` | 0 | `origin/main` = `1a9685afeccdaea0c57e81dd1ee94727483b6abf` |
| `npx vitest run src/domain/__tests__/backup*.test.ts src/hooks/__tests__/backup*.test.ts src/hooks/__tests__/restore*.test.ts src/storage/__tests__/backup*.test.ts src/storage/__tests__/opfsVaultCorruption.test.ts src/storage/__tests__/opfsStorage.test.ts src/storage/__tests__/webSqliteAdapterRefusals.test.ts src/storage/__tests__/durabilityKillPoints.test.ts src/storage/__tests__/snapshotRestoreRoundTrip.test.ts src/components/__tests__/importRestorePlainSentences.test.tsx src/components/__tests__/adminRescueRestore.render.test.tsx src/components/__tests__/tierARecoveryAndEditor.render.test.tsx` | 0 | 28 files, 303 tests passed |
| `npx vitest run src/storage/__tests__/opfsVaultCorruption.test.ts src/storage/__tests__/opfsStorageSalvage.test.ts src/storage/__tests__/passphraseAndClockSkew.test.ts` | 0 | `backup-check` §2 test form passed (vault corruption, salvage and passphrase/clock-skew suites) |
| `npx vitest run src/hooks/__tests__/restoreOrchestrator.test.ts src/hooks/__tests__/backupImportController.test.ts src/hooks/__tests__/backupFileTransfers.test.ts src/components/__tests__/importRestorePlainSentences.test.tsx src/hooks/__tests__/backupCopyRestore.test.ts src/components/__tests__/adminRescueRestore.render.test.tsx src/components/__tests__/componentsModalBacklogResiduals.test.tsx src/hooks/__tests__/restoreVerificationNotice.render.test.tsx src/domain/__tests__/backupVault.test.ts` | 0 | Focused fix suites: 9 files, 114 tests passed |
| `npm run lint` | 0 | `tsc --noEmit` passed |
| `npm run verify:bundle-budget` | 0 | PASS — dev preview and keeper under every ceiling; no ceiling raised (largest chunk 371 KiB, dev precache 4976 KiB, keeper precache 4644 KiB) |
| `npm run verify:gates` | 0 | PASS — every gate green |
| `npm run verify:knowledge-base` | 0 | PASS — 10 chapters, 30 dependencies, 25 routes, 138 decisions synced |
| `npm run verify:landing-tree` | 0 | PASS — no test-made file in the tree or branch commits |
| `npm run preflight:lint` | 0 | `PREFLIGHT_LINT_OK` |
| `git diff --check` | 0 | Clean |
| Re-verify @ `6344e6f86`: `npx vitest run src/domain/__tests__/backupVault.test.ts src/domain/__tests__/backupArchive.test.ts src/domain/__tests__/backupArchiveGuards.test.ts src/storage/__tests__/durabilityKillPoints.test.ts src/hooks/__tests__/restoreOrchestrator.test.ts src/hooks/__tests__/backupImportController.test.ts src/hooks/__tests__/backupFileTransfers.test.ts src/hooks/__tests__/backupCopyRestore.test.ts src/storage/__tests__/snapshotRestoreRoundTrip.test.ts` | 0 | 9 files, 113 tests passed |
| Re-verify @ `6344e6f86`: `npx vitest run src/storage/__tests__/opfsVaultCorruption.test.ts src/storage/__tests__/opfsStorageSalvage.test.ts src/storage/__tests__/passphraseAndClockSkew.test.ts src/hooks/__tests__/safetyBackupGating.test.ts src/hooks/__tests__/backupExports.test.ts src/hooks/__tests__/backupExportsResiduals.test.ts src/domain/__tests__/backupVault.test.ts src/domain/__tests__/backupArchiveGuards.test.ts` | 0 | 8 files, 86 tests passed |
| Re-verify @ `6344e6f86`: `npx tsc --noEmit` | 0 | PASS |
| Current sweep @ `10e732051`: the 12 backup/vault/restore suites listed in the 10e732051 note | 0 | 12 files, 151 tests passed |
| Current sweep @ `8565af041`: the 13 backup/vault/restore suites listed in the current-run note above | 0 | 13 files, 169 tests passed |

### What was checked, with evidence

| Surface | Evidence |
| --- | --- |
| JSON backup seal writer | `src/domain/syncAndExports.ts:809,881` calls `sealBackupPayload`; `src/domain/backupIntegrity.ts:38-67` hashes the compact body and stores `_backupByteLength` / `_backupSha256`. |
| JSON backup seal reader | `src/domain/syncAndExports.ts:967-974` calls `checkedBackupPayload` before mapping rows; a mismatch throws `BACKUP_MISMATCH_REFUSAL` (`src/domain/backupIntegrity.ts:18-20`). Older files with neither field still load with `BACKUP_UNSEALED_WARNING` (`src/domain/backupIntegrity.ts:23-24`), shown before restore. |
| Cut/corrupt JSON and ZIP | A sealed JSON one-byte cut is refused by `src/domain/__tests__/backupArchiveGuards.test.ts` (`CORRUPT-STRING-ACCEPTED-1`); damaged ZIP open errors become the plain archive refusal in `src/components/hub/backupSentences.ts:111-118`; a corrupt `photos/manifest.json` throws in `src/domain/backupArchive.ts:1223-1279`. File/wrong-product/schema refusals are mapped by `src/components/hub/backupSentences.ts:25-190`. `safeUnzipArchive` in engine alpha.4 refuses any entry whose actual decompressed size differs from its declared size (`packages/engine/src/engine/primitives/sanitization.ts:186-310`). |
| Vault checksum on write | `src/domain/backupVault.ts:178-190` hashes `JSON.stringify(snapshot)` for the envelope; `src/domain/backupVault.ts:44-70` streams the same text for chunked writes; `src/domain/backupVault.ts:386-415` compresses the same envelope. |
| Vault checksum on load | `src/domain/backupVault.ts:610-629` requires a checksum for current-schema and un-stamped envelopes, recomputes it over `rawSnapshot`, and throws `Vault backup checksum verification failed — the file may be truncated or corrupted.` on mismatch; `src/storage/opfsStorage.ts:296-297` loads OPFS backups through `deserializeVaultBackupPayload` → `migrateAndValidateBackupEnvelope`; `src/domain/backupVault.ts:432-470` checks the downloaded `.vault.zip` checksum before it is stored. |
| Checksum-verified load path in tests | `src/domain/__tests__/backupVault.test.ts` (13 tests) covers round-trip, cut field, stripped checksum, tampered snapshot, older schema and corrupt `.vault.zip`; `src/hooks/__tests__/backupCopyRestore.test.ts` covers a one-byte-changed downloaded copy refused without a write. |
| SQLite restore guard and rollback | `src/storage/webSqliteAdapter.ts:1433-1482` validates the header, identity and schema before swapping the working database; a failed load or persist restores `previousDb` and closes the rejected copy (`:1471-1480`); snapshot replacement also restores the pre-replacement database on a refused persist (`:1199-1248`). `src/storage/__tests__/durabilityKillPoints.test.ts` (19 tests) covers write/persist kill points and malformed/cut SQLite refusal. |
| Destructive restore ordering and verification | `src/hooks/workspaceStore/restoreOrchestrator.ts` writes the safety snapshot, clears the photo cache, strips backup bookkeeping, replaces, reads back committed rows, compares row counts and stated values, and puts the loaded current snapshot back on verification mismatch or any post-replace failure; `backupImportController.ts` and `useBackupFileTransfers.ts` also roll back after a post-replace or post-import failure. `src/hooks/__tests__/restoreOrchestrator.test.ts` (17 tests) plus `backupImportController.test.ts` and `backupFileTransfers.test.ts` cover count/checksum rollback and post-replace failures. |
| Size caps and user message | Caps are `MAX_JSON_BACKUP_BYTES = 150 MB`, `MAX_ZIP_ARCHIVE_BYTES = 250 MB`, `MAX_SQLITE_DB_BYTES = 250 MB` (`packages/engine/src/engine/primitives/sanitization.ts:24,30,40`); `validateUploadFileSize` names the file, actual size, limit and kind (`:71-93`). The Hub checks before reading (`src/components/hub/useHubBackupActions.ts:566-567,771`), the recovery dialog checks before reading (`src/components/WipedStorageRecoveryModal.tsx:245,258,272`), the Admin rescue pick checks before reading (`src/components/AdminScreen.tsx:261-262`), and the downloaded Backup Copy checks before reading (`src/components/UnifiedBackupVaultPanel.tsx:150-151`). Findings 1 and 2 are fixed below. |
| Export/import round trips in tests | `src/domain/__tests__/backupArchive.test.ts`, `backupArchiveArms.test.ts`, `backupFieldRoundTrip.test.ts`, `src/storage/__tests__/snapshotRestoreRoundTrip.test.ts` cover archive build/parse, species-scoped and streamed archives, photo round trip and SQLite row round trip. |

### Engine F7 — fixed in `@askkim/offline-pwa-engine` 0.1.0-alpha.4

- `packages/engine/src/engine/primitives/sanitization.ts:186-310` `safeUnzipArchive` now streams each entry, refuses an entry whose actual decompressed size exceeds its declared size or differs at end of entry, and caps entries, entry bytes and total uncompressed bytes. The app-side wrapper (`src/domain/inputSanitization.ts:122-131`) still rejects absolute, drive-letter, `..` and NUL entry paths. The streaming writer (`src/domain/backupArchive.ts:664-946`, fix `cb3354a85`) emits real sizes in local headers so alpha.4 reads its archives. No A3-5 ceiling changed; JSON-main and vault checksum checks remain unchanged.

### Browser/device paths not exercised

- Full backup archive export → import round trip (counts: animals, photos, breeding records, barn tasks): **UNVERIFIED** — no browser/device in this run; carried by `HUM-3`.
- CSV export → importer preview, zero unexplained conflicts: **UNVERIFIED** — headless run; carried by `HUM-3`.
- OPFS vault list/download/restore, encrypted archive re-open with the same passphrase, wiped-storage canary: **UNVERIFIED** — headless run; carried by `HUM-3`.
- No destructive restore was run against a real vault or profile.

## Findings

| # | Severity | Status | Finding, evidence and required fix |
| --- | --- | --- | --- |
| 1 | med | FIXED | **Downloaded Backup Copy door reads the whole file before the size cap, and the verifier discards the size reason.** Fixed in `1337cada5` (merge `71b309f7c`): `UnifiedBackupVaultPanel.tsx` checks `file.size` with `MAX_ZIP_ARCHIVE_BYTES` before `arrayBuffer()` and appends `Nothing in your records was changed.`; `backupVault.ts` passes the size reason to `refuse()` so `verifyDownloadedVaultBackupZip` keeps the stated 250 MB cap sentence and nothing-changed promise. Covered by `componentsModalBacklogResiduals.test.tsx` and `backupCopyRestore.test.ts`. |
| 2 | med | FIXED | **Admin rescue restore has no pre-read size cap.** Fixed in `4b6af283c` (merge `3f7ca7960`): `AdminScreen.tsx` checks `file.size` against `MAX_ZIP_ARCHIVE_BYTES` for ZIP picks and `MAX_JSON_BACKUP_BYTES` for JSON picks before reading, shows the clear cap sentence plus `Nothing in your records was changed.`, and calls the store only for allowed files. Covered by an oversized rescue-pick test in `adminRescueRestore.render.test.tsx`. |
| 3 | med | FIXED | **Refusal copy drops the real reason for size-limit and post-read restore failures.** Fixed in `32e24f6b3` (merge `e06580f46`): `backupSentences.ts` maps size-limit causes to the cap sentence and maps post-read restore failures, including rollback and verification errors, to the failed-restore copy; `WipedStorageRecoveryModal.tsx` uses the failed-restore copy for pending restore failures while keeping the existing rollback wording `Your previous workspace was put back.` and the `Nothing in your records was changed.` tail on new refusal sentences. Covered by `importRestorePlainSentences.test.tsx` (18 tests) and `restoreVerificationNotice.render.test.tsx`. |
| 4 | med | FIXED | **A failed restore can leave the replaced workspace stored when a step after the replace throws, and verification does not roll back when no safety snapshot was taken.** Fixed in `34930117e` (merge `015b7cff1`): `restoreOrchestrator.ts` rolls back to the loaded current snapshot on verification mismatch and on post-replace failures; `backupImportController.ts` and `useBackupFileTransfers.ts` catch after replace/import and restore the current snapshot plus reload, keeping the put-back wording when rollback succeeds. Covered by `restoreOrchestrator.test.ts` (17 tests), `backupImportController.test.ts` (12 tests) and `backupFileTransfers.test.ts` (8 tests). |

## Fix landing log

| Finding | Commit | Merge onto main | Landed |
| --- | --- | --- | --- |
| 1 | `1337cada5796a7570e1c09669184a4f95c8f4bad` | `71b309f7c59ec7289b9ba0b3b10380f1b844a520` | 2026-12-24T08:47Z |
| 2 | `4b6af283cc509c4d5d0c6950fc58f386e8a0797c` | `3f7ca7960fab2844f1256f44355024b0ecce50b3` | 2026-12-24T08:47Z |
| 3 | `32e24f6b3a6e7fad25a01396bf788935f417eb0b` | `e06580f46e5da13b12c5e2b5ffbd1d72b5d6e46bb` | 2026-12-24T08:47Z |
| 4 | `34930117e72492d6cdc81d1f220cbb09f78cb5c3` | `015b7cff161a97a11ee0611a21c0af02e8c1173d` | 2026-12-24T08:47Z |

Final tip after the four landings: `0ac2a1c550eee46141bcf338fc58b0c30682990c`. `KNOWLEDGE_BASE.md` was regenerated in each fix commit; no budget file was edited.

## Unresolved

| Item | Status | Carried by |
| --- | --- | --- |
| Full backup archive export → import round trip (animals, photos, breeding records, barn tasks) | UNVERIFIED (headless) | HUM-3 |
| CSV export → importer preview, zero unexplained conflicts | UNVERIFIED (headless) | HUM-3 |
| OPFS vault restore + encrypted-archive decrypt with the same passphrase; wiped-storage canary | UNVERIFIED (headless) | HUM-3 |

## Files Changed

- `src/components/UnifiedBackupVaultPanel.tsx`, `src/domain/backupVault.ts` — pre-read Backup Copy cap and preserved cap reason (finding 1).
- `src/components/AdminScreen.tsx` — pre-read Admin rescue cap (finding 2).
- `src/components/hub/backupSentences.ts`, `src/components/WipedStorageRecoveryModal.tsx` — size and failed-restore copy (finding 3).
- `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/hooks/workspaceStore/backupImportController.ts`, `src/hooks/workspaceStore/useBackupFileTransfers.ts` — rollback after post-replace failures (finding 4).
- Tests: `src/components/__tests__/adminRescueRestore.render.test.tsx`, `src/components/__tests__/componentsModalBacklogResiduals.test.tsx`, `src/components/__tests__/importRestorePlainSentences.test.tsx`, `src/hooks/__tests__/backupCopyRestore.test.ts`, `src/hooks/__tests__/backupFileTransfers.test.ts`, `src/hooks/__tests__/backupImportController.test.ts`, `src/hooks/__tests__/restoreOrchestrator.test.ts`.
- `KNOWLEDGE_BASE.md` regenerated in each fix commit; `prompts/preflight/uni/reports/backup-check.md` updated for the fixed status, landings and final score. No ceiling or budget raised, no test skipped or narrowed, no manifest edit, no `AGENTS.md`, master prompt, deploy file or live-repo change.
- Current sweep 2026-12-25 (`10e732051`): `prompts/preflight/uni/reports/backup-check.md` updated only; no source, test, gate or configuration change. No backup/vault/restore test files changed between `9bf8663c7` and `10e732051`.
- Current sweep 2026-12-25 (`8565af041`): `prompts/preflight/uni/reports/backup-check.md` updated only; no source, test, gate or configuration change. `backupSentences.ts` is the only backup-related source file changed since `10e732051`; the storage-full copy is covered by the 13-file run above.

SEVERITY: crit=0 high=0 med=0 low=0 info=0

Estimated Backup & Restore: 92/100 — all four findings are fixed and verified; engine F7 is fixed in 0.1.0-alpha.4; the score is capped 8 points while the three device round trips remain `UNVERIFIED` (HUM-3).
