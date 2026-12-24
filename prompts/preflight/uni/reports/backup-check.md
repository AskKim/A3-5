# Backup Check — 2026-12-24T06:41:02Z — freebuff — freebuff/e7e1770682ef472fb1e8c1f7 @ 1a9685afe

**Base:** `1a9685afeccdaea0c57e81dd1ee94727483b6abf` (fresh `origin/main`, 2026-12-24T06:34:29Z).
**Engine pin:** submodule `packages/engine` at `54dd577aaaf69415da44c7e938c781c168c4a64f` (`v0.1.0-alpha.3-1-g54dd577`); npm dependency `@askkim/offline-pwa-engine` `0.1.0-alpha.3`.
**Mode:** full sweep step `backup-check`, round-2 audit and fix. No ceiling or budget raised, no test skipped or narrowed, nothing under `prompts/` changed except this report, no manifest edit, no `AGENTS.md`, master prompt, deploy file or live-repo change.

## Verdict

SCORE: 68/100 — FLAG (flagged=4 unresolved=4)

The core protections hold on current main: sealed JSON backups refuse a one-byte cut inside a value, current-schema and un-stamped vault envelopes refuse a missing or wrong SHA-256, the vault loader verifies the checksum before restore, SQLite restore rolls back its working copy on a rejected image, and the orchestrator puts the previous workspace back when row or checksum verification fails. Four findings remain open: two restore doors bypass the pre-read size cap, refusal copy drops the real reason for size limits and post-read restore failures, and a restore can leave the replaced workspace stored when a step after the replace throws. The three browser/device round trips remain `UNVERIFIED` in this headless run and are carried by `HUM-3`.

Score rule: start at 100, minus 6 per open MED finding, minus 8 while the three device round trips are `UNVERIFIED` (carried by `HUM-3`, not counted as findings).

## Inventory

### Checks run (command — exit — result)

| Command | Exit | Result |
| --- | ---: | --- |
| `git fetch origin refs/heads/main:refs/remotes/origin/main` | 0 | `origin/main` = `1a9685afeccdaea0c57e81dd1ee94727483b6abf` |
| `npx vitest run src/domain/__tests__/backup*.test.ts src/hooks/__tests__/backup*.test.ts src/hooks/__tests__/restore*.test.ts src/storage/__tests__/backup*.test.ts src/storage/__tests__/opfsVaultCorruption.test.ts src/storage/__tests__/opfsStorage.test.ts src/storage/__tests__/webSqliteAdapterRefusals.test.ts src/storage/__tests__/durabilityKillPoints.test.ts src/storage/__tests__/snapshotRestoreRoundTrip.test.ts src/components/__tests__/importRestorePlainSentences.test.tsx src/components/__tests__/adminRescueRestore.render.test.tsx src/components/__tests__/tierARecoveryAndEditor.render.test.tsx` | 0 | 28 files, 303 tests passed |
| `npx vitest run src/storage/__tests__/opfsVaultCorruption.test.ts src/storage/__tests__/opfsStorageSalvage.test.ts src/storage/__tests__/passphraseAndClockSkew.test.ts` | 0 | `backup-check` §2 test form passed (vault corruption, salvage and passphrase/clock-skew suites) |

### What was checked, with evidence

| Surface | Evidence |
| --- | --- |
| JSON backup seal writer | `src/domain/syncAndExports.ts:809,881` calls `sealBackupPayload`; `src/domain/backupIntegrity.ts:38-67` hashes the compact body and stores `_backupByteLength` / `_backupSha256`. |
| JSON backup seal reader | `src/domain/syncAndExports.ts:967-974` calls `checkedBackupPayload` before mapping rows; a mismatch throws `BACKUP_MISMATCH_REFUSAL` (`src/domain/backupIntegrity.ts:18-20`). Older files with neither field still load with `BACKUP_UNSEALED_WARNING` (`src/domain/backupIntegrity.ts:23-24`), shown before restore. |
| Cut/corrupt JSON and ZIP | A sealed JSON one-byte cut is refused by `src/domain/__tests__/backupArchiveGuards.test.ts` (`CORRUPT-STRING-ACCEPTED-1`); damaged ZIP open errors become the plain archive refusal in `src/components/hub/backupSentences.ts:118-125`; a corrupt `photos/manifest.json` throws in `src/domain/backupArchive.ts:1096-1104`. File/wrong-product/schema refusals are mapped by `src/components/hub/backupSentences.ts:25-144,145-190`. |
| Vault checksum on write | `src/domain/backupVault.ts:178-190` hashes `JSON.stringify(snapshot)` for the envelope; `src/domain/backupVault.ts:44-70` streams the same text for chunked writes; `src/domain/backupVault.ts:386-415` compresses the same envelope. |
| Vault checksum on load | `src/domain/backupVault.ts:610-635` requires a checksum for current-schema and un-stamped envelopes, recomputes it over `rawSnapshot`, and throws `Vault backup checksum verification failed — the file may be truncated or corrupted.` on mismatch; `src/storage/opfsStorage.ts:284-290` loads OPFS backups through `deserializeVaultBackupPayload` → `migrateAndValidateBackupEnvelope`; `src/domain/backupVault.ts:462-501` checks the downloaded `.vault.zip` checksum before it is stored. |
| Checksum-verified load path in tests | `src/domain/__tests__/backupVault.test.ts` (13 tests) covers round-trip, cut field, stripped checksum, tampered snapshot, older schema and corrupt `.vault.zip`; `src/hooks/__tests__/backupCopyRestore.test.ts` covers a one-byte-changed downloaded copy refused without a write. |
| SQLite restore guard and rollback | `src/storage/webSqliteAdapter.ts:1367-1438` validates the header, identity and schema before swapping the working database; a failed load or persist restores `previousDb` and closes the rejected copy (`:1406-1434`). `src/storage/__tests__/durabilityKillPoints.test.ts` (19 tests) covers write/persist kill points and malformed/cut SQLite refusal. |
| Destructive restore ordering and verification | `src/hooks/workspaceStore/restoreOrchestrator.ts:105-188` writes the safety snapshot, clears the photo cache, strips backup bookkeeping, replaces, reads back committed rows, compares row counts and stated values, and rolls back on a verification mismatch. `src/hooks/__tests__/restoreOrchestrator.test.ts` (15 tests) covers count/checksum rollback. |
| Size caps and user message | Caps are `MAX_JSON_BACKUP_BYTES = 150 MB`, `MAX_ZIP_ARCHIVE_BYTES = 250 MB`, `MAX_SQLITE_DB_BYTES = 250 MB` (`packages/engine/src/engine/primitives/sanitization.ts:24,30,40`); `validateUploadFileSize` names the file, actual size, limit and kind (`:71-93`). The Hub checks before reading (`src/components/hub/useHubBackupActions.ts:558-566,763-771`); the recovery dialog checks before reading (`src/components/WipedStorageRecoveryModal.tsx:243-275`). Gaps are findings 1 and 2 below. |
| Export/import round trips in tests | `src/domain/__tests__/backupArchive.test.ts`, `backupArchiveArms.test.ts`, `backupFieldRoundTrip.test.ts`, `src/storage/__tests__/snapshotRestoreRoundTrip.test.ts` cover archive build/parse, species-scoped and streamed archives, photo round trip and SQLite row round trip. |

### Known external limit (not re-scored here)

- `security-audit-deep.md` F7 remains open in `packages/engine/src/engine/primitives/sanitization.ts:214-263`: `safeUnzipArchive` still uses `unzipSync` and trusts each ZIP entry's declared `originalSize`, so a forged entry size can clip or hide bytes. The patch is parked on the engine publish and cannot land in A3-5 alone (app imports `@askkim/offline-pwa-engine@0.1.0-alpha.3`). No A3-5 ceiling changed here. The JSON-main and vault checksum checks still catch changed backup payloads; photo binaries inside a forged ZIP are the remaining exposure.

### Browser/device paths not exercised

- Full backup archive export → import round trip (counts: animals, photos, breeding records, barn tasks): **UNVERIFIED** — no browser/device in this run; carried by `HUM-3`.
- CSV export → importer preview, zero unexplained conflicts: **UNVERIFIED** — headless run; carried by `HUM-3`.
- OPFS vault list/download/restore, encrypted archive re-open with the same passphrase, wiped-storage canary: **UNVERIFIED** — headless run; carried by `HUM-3`.
- No destructive restore was run against a real vault or profile.

## Findings

| # | Severity | Status | Finding, evidence and required fix |
| --- | --- | --- | --- |
| 1 | med | OPEN | **Downloaded Backup Copy door reads the whole file before the size cap, and the verifier discards the size reason.** `src/components/UnifiedBackupVaultPanel.tsx:144-161` calls `file.arrayBuffer()` at `:149` before any `validateUploadFileSize` call; `src/domain/backupVault.ts:440-454` runs the size check only after the bytes are in memory and calls `refuse()`, so an oversized `.vault.zip` gets `"… is not a whole Backup Copy from this app…"` instead of the stated 250 MB limit. Fix: check `file.size` with `MAX_ZIP_ARCHIVE_BYTES` before reading in the panel, and throw the size-limit sentence with the nothing-changed promise from `verifyDownloadedVaultBackupZip` when the cap fails. |
| 2 | med | OPEN | **Admin rescue restore has no pre-read size cap.** `src/components/AdminScreen.tsx:243-275` reads a selected `.zip`/`.pedigree` through `readBlobAsArrayBuffer(file)` at `:256` and any other file through `readBlobAsText(file)` at `:265` without `validateUploadFileSize`; the size check for JSON happens only later inside `parseWorkspaceBackupHeader`, after the whole file is in memory, and ZIP bytes are checked only in the worker. Fix: check `file.size` against `MAX_ZIP_ARCHIVE_BYTES` or `MAX_JSON_BACKUP_BYTES` before the read, show the existing clear size refusal, and add a focused test for an oversized rescue pick. |
| 3 | med | OPEN | **Refusal copy drops the real reason for size-limit and post-read restore failures.** `src/components/hub/backupSentences.ts:145-190` recognises damaged/wrong-file/schema causes, but size-limit errors from `safeUnzipArchive` (`packages/engine/src/engine/primitives/sanitization.ts:214-263`: per-file, total or entry-count limits) and `parseWorkspaceBackupHeader` (`src/domain/workspaceBackupParsing.ts:131-136,193-196`) fall through to `no backup header or workspace records were found`, or to half-a-backup if `SyntaxError`. The same function is used on the recovery dialog for errors thrown by `onImportJsonReplace` / `onImportArchiveReplace` (`src/components/WipedStorageRecoveryModal.tsx:285,306-311`), so a post-read restore/write failure (for example `Restore verification failed; your previous workspace was put back`) is reported as an unreadable file instead of a failed restore. Fix: map size-limit errors to their clear cap sentence with the nothing-changed promise, and map post-read restore failures (including the rollback sentence) to `describeFailedRestore` copy; keep the existing parser and wrong-file sentences. |
| 4 | med | OPEN | **A failed restore can leave the replaced workspace stored when a step after the replace throws, and verification does not roll back when no safety snapshot was taken.** `src/hooks/workspaceStore/restoreOrchestrator.ts:143-187` rolls back only inside the verification-mismatch branch (`:161-168`) and only when `safetySnapshot` exists; throws from `clearLocalSyncAndBackupReminderState`, `afterReplace` or `reloadFromAdapter` hit the catch at `:190-193` with no rollback, and the verification mismatch branch replaces nothing when `safetySnapshot` is null (empty or wiped workspace). `src/hooks/workspaceStore/backupImportController.ts:159-162` replaces the snapshot for JSON/ZIP restore and then clears sync state and reloads with no catch/rollback; `src/hooks/workspaceStore/useBackupFileTransfers.ts:173-187` imports and persists SQLite bytes, then calls `saveSettings` and clears sync state with no rollback if a later step throws. Fix: track whether the replacement/import was committed, roll back to the loaded current snapshot on any later failure in all three paths, and keep the existing "put back" wording when rollback succeeds. |

## Unresolved

| Item | Status | Carried by |
| --- | --- | --- |
| Full backup archive export → import round trip (animals, photos, breeding records, barn tasks) | UNVERIFIED (headless) | HUM-3 |
| CSV export → importer preview, zero unexplained conflicts | UNVERIFIED (headless) | HUM-3 |
| OPFS vault restore + encrypted-archive decrypt with the same passphrase; wiped-storage canary | UNVERIFIED (headless) | HUM-3 |

## Files Changed

`prompts/preflight/uni/reports/backup-check.md` — report-only first landing; no source or prompt-rule changed.

SEVERITY: crit=0 high=0 med=4 low=0 info=0

Estimated Backup & Restore: 68/100 — core checksum, cut-file, SQLite image rollback and orchestrator verification are sound, but four code findings stay open (two pre-read cap gaps, refusal-copy cause loss, post-replace rollback gaps); the score is capped 8 points while the three device round trips remain `UNVERIFIED` (HUM-3).
