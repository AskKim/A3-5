SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 61 — the text feed of one restore (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 61 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "A full text feed of one restore. Done when the feed shows every step a keeper could see, and every step that is silent is marked silent." Run-and-write-one-page only: no engine source change, no app change, no new test or check.

**Base used:** `AskKim/A3-5` `origin/main` **`6a2b74a1bfce37ed6f6f2a761d31010743bad86d`** (`6a2b74a1b`) on branch `shape61-work`.

**Engine walked:** `AskKim/offline-pwa-engine` `main` **`c169fd134e9545969fc58eef957d659212bfaf93`** (`c169fd13`), fetched as a GitHub codeload tarball and unpacked into `/tmp/shape61` (no clone). This is newer than the engine used by shapes 57–60 (`e6052188`); it includes the sealed vault (`checksumVersion: 2`), epoch/format downgrade guards, legacy checksum opt-in, and the authenticated passphrase envelope header (`aadVersion: 1`). The engine has no build script and exports TypeScript source directly, so the scratch script ran with the workspace `tsx` against that source (same pattern as shapes 57–60).

## PART 1 — FOR HUMANS

### Short answer

**A successful restore is silent from engine start to finish.** I took one real locked portable vault from a file on disk, checked it, unlocked it with its passphrase, wrote its 3 records over 2 old records in a fresh storage adapter, and read the records back. Every write and read-back matched.

The engine emitted **0 sentences** on that successful path. **All 8 steps in the keeper flow are silent in the engine** (table below). The only sentences in this flow are thrown when something fails. The final sentence a keeper would see on success — in this scratch run, `Restored 3 records.` — comes from the caller, not from the engine.

Most failures do have clear engine sentences that tell the keeper what went wrong and often that nothing was changed. There are **two gaps** where engine text alone cannot tell the keeper where the restore stopped or what state the records are in:

1. **Picking/checking a bad locked file is silent.** `tryExtractGenericEncryptedEnvelopeFromZip` returns `null` for an empty file, junk text, or a damaged locked ZIP. It catches `safeUnzipArchive` errors and drops the detailed sentence (`File "empty.zip" is empty (0 bytes). Pick another file.`). The keeper gets nothing from the engine unless the caller adds its own text or calls the size/ZIP check separately.
2. **A write failure that rolls back cleanly throws only the raw storage error.** In the probe the engine rethrew `Device storage is full (scratch test).` after it had already put the 2 old records back. No engine sentence says the restore stopped at the write, that the old records were put back, or that the new records are gone. The keeper cannot tell the record state from the engine text alone. (If rollback also fails, the engine throws a combined sentence that says the previous entries could not be restored.)

Two more things a keeper would want to hear are caller-owned, not engine text: the replacement warning before `clearExisting: true` clears the current records, and a warning when an older vault with `legacyChecksum: true` is accepted through `allowLegacyChecksum`. The engine flags legacy vaults in the returned object, but emits no sentence.

### The restore I ran

| Item | Value from the run |
| --- | --- |
| Locked file | `/tmp/shape61/vehicle-register-locked.zip`, **1365 bytes**, created by the scratch setup and read back from disk for the pick step. |
| Source records | `vehicles:veh-001` (delivery van JSON), `vehicles:veh-002` (pool car JSON), `settings:locale` (`en-GB`). |
| Vault export | `appFormatTag: "vehicle-register"`, `schemaVersion: 1`, `epoch: 8`, `formatVersion: 2`, `compressZip: true`; format `engine-portable-vault-v1`, `checksumVersion: 2`, 3 entries, `legacyChecksum: false`. |
| Lock wrapper | `encryptBytesWithPassphraseGeneric` with passphrase `correct-horse-battery`, format `engine-encrypted-vault-v1`, `payloadKind: "portable-vault"`, `originalFileName: "vehicle-register-2026-12-25.zip"`, `iterations: 10000`, `aadVersion: 1`, AES-256-GCM, PBKDF2-SHA256; wrapped by `wrapGenericEncryptedZip`. |
| Destination before restore | Fresh `MemoryStorageAdapter` with 2 old records: `old:keep-1`, `old:keep-2`. |
| Restore call | `restorePortableVault(target, vaultBytes, { expectedAppFormatTag: "vehicle-register", expectedSchemaVersion: 1, clearExisting: true, currentEpoch: 7, currentFormatVersion: 2 })`. |
| Result | `restoredCount: 3`, returned envelope tag `vehicle-register`, `legacyChecksum: false`; final keys `settings:locale`, `vehicles:veh-001`, `vehicles:veh-002`; old keys gone; read-back `vehicles:veh-002` = `{ id: "veh-002", name: "Pool car", odometerKm: 12000 }`. |
| Adapter trace during restore | `clear`, `set:settings:locale`, `set:vehicles:veh-001`, `set:vehicles:veh-002`; no flush call because `MemoryStorageAdapter` has no `flush` operation. |

### The feed, in order

Every step below was executed in that order by the scratch script. “Silent” means the engine emitted no sentence; it returned data or changed state and moved the keeper forward with no text.

| # | Step (keeper action) | What the engine does | Sentence a keeper sees | File, function, line | Mark |
| --- | --- | --- | --- | --- | --- |
| 1 | **Pick the file** from disk | Caller reads the chosen file bytes; no engine call yet. | None. | Caller step (scratch script); no engine file or line. | **SILENT** |
| 2 | **Check the locked file** and read its header | `tryExtractGenericEncryptedEnvelopeFromZip` checks ZIP magic, calls `safeUnzipArchive` (max 16 entries, only `ENCRYPTED-PAYLOAD.json`), parses the envelope shape and expected format, and returns the header (`aadVersion: 1`, AES-256-GCM, PBKDF2-SHA256, 10000 iterations, payloadKind `portable-vault`, original file name, date). | None. | `src/engine/primitives/crypto.ts:353-379` `tryExtractGenericEncryptedEnvelopeFromZip` (helper `tryParseGenericEncryptedEnvelopeJson` at `:338-351`; errors swallowed at `:376-378`). | **SILENT** |
| 3 | **Unlock** with the passphrase | `decryptBytesWithPassphraseGeneric` rejects empty/legacy/short input, derives the key, authenticates the header labels, and decrypts to vault ZIP bytes. | None. | `src/engine/primitives/crypto.ts:549-612` `decryptBytesWithPassphraseGeneric`. | **SILENT** |
| 4 | **Check the vault seal** | `parseAndVerifyPortableVault` unzips `vault-backup.json` with `safeUnzipArchive`, checks format, schema version, app format tag, header shape, and recomputes the canonical SHA-256 over the whole envelope except the checksum. Returns the verified envelope with `legacyChecksum: false`. `restorePortableVault` repeats the parse at `:439`. | None. | `src/features/backup-vault/portableVault.ts:312-416` `parseAndVerifyPortableVault`; repeat at `:439`. | **SILENT** |
| 5 | **Check current-state guards** | `restorePortableVault` checks the guard inputs are finite, requires a recorded vault epoch, and checks vault epoch `8 >= currentEpoch 7` and vault format version `2 >= currentFormatVersion 2`. | None. | `src/features/backup-vault/portableVault.ts:437-478` `restorePortableVault`. | **SILENT** |
| 6 | **Snapshot and clear current records** | `restorePortableStorageBundle` with `clearExisting: true` reads every existing key into `priorEntries`, then calls `adapter.clear()`. Adapter trace starts with `clear`. | None. | `src/engine/storage/resilientStorageAdapter.ts:581-591` `restorePortableStorageBundle`. | **SILENT** |
| 7 | **Write the records and flush** | Loops the parsed entries in sorted key order and calls `adapter.setItem`; calls `flush` only if the adapter supports it. Trace: 3 `setItem` calls; no flush on this adapter. | None. | `src/engine/storage/resilientStorageAdapter.ts:593-606` `restorePortableStorageBundle`. | **SILENT** |
| 8 | **Report the result** | `restorePortableVault` returns `{ restoredCount: 3, envelope }`. No engine function prints or returns a sentence. The scratch caller printed `Restored 3 records.` — caller-supplied, not engine text. | None from engine; caller sentence in this run: `Restored 3 records.` | `src/features/backup-vault/portableVault.ts:485-488` `restorePortableVault` (return only). | **SILENT** in engine |

**Silent-step count: 8. Engine sentences on the successful feed: 0.**

### What a keeper sees if the restore stops at each point

These are real messages captured by the same scratch run from failure probes at each feed step. A sentence in quotes is the exact engine error message unless marked caller/adapter-supplied.

| Failure point (feed step) | Probe input | Exact sentence or result | File, function, line | Can a keeper tell from text alone where it stopped? |
| --- | --- | --- | --- | --- |
| 1–2. Pick/check: empty file | 0-byte file | `tryExtractGenericEncryptedEnvelopeFromZip` returns `null`, no sentence. Direct `safeUnzipArchive` says `File "empty.zip" is empty (0 bytes). Pick another file.` but `tryExtract...` catches and drops it. `validateUploadFileSize` returns the same sentence if called directly. | `crypto.ts:353-379`, catch at `:376-378`; `sanitization.ts:71-96` `validateUploadFileSize`, `:251-258` in `safeUnzipArchive`. | **No.** Engine text is nothing; only the caller's generic text appears. The detailed ZIP/size sentence is swallowed in this path. |
| 2. Check: junk non-ZIP file | UTF-8 text `not a backup` | `tryExtractGenericEncryptedEnvelopeFromZip` returns `null`, no sentence. | `crypto.ts:353-379` (magic check at `:362`; catch `:376-378`). | **No.** Same silence; engine text cannot tell wrong type from damaged backup in this path. |
| 3. Unlock: missing passphrase | Empty passphrase | `Passphrase required to unlock encrypted file.` | `crypto.ts:554-557` `decryptBytesWithPassphraseGeneric`. | **Yes.** Names the passphrase. |
| 3. Unlock: short passphrase | `short` with minimum 8 | `Enter a passphrase of at least 8 characters.` | `crypto.ts:407-415` `deriveAesGcmKeyGeneric`, called from `decryptBytesWithPassphraseGeneric` at `:584-590`. | **Yes.** Names passphrase length. |
| 3. Unlock: wrong passphrase | Wrong passphrase | `Incorrect passphrase or corrupted encrypted archive. Verify the passphrase and try again.` | `crypto.ts:592-610` `decryptBytesWithPassphraseGeneric`. | **Yes** for “unlock failed”; cause is ambiguous between wrong passphrase and corrupted archive. |
| 3. Unlock: tampered outer label | Changed `originalFileName` in the outer envelope | Same sentence: `Incorrect passphrase or corrupted encrypted archive. Verify the passphrase and try again.` The header authentication (AAD) makes decryption fail. | `crypto.ts:593-610` `decryptBytesWithPassphraseGeneric`. | **Partly.** Tells the keeper the file could not be unlocked, but not that a label was tampered with. It stops before any write. |
| 3. Unlock: old outer file with no authenticated labels | Removed `aadVersion` | `This encrypted file was written by an older version whose labels (format, kind, file name, date) were not authenticated, so they cannot be trusted as shown. Refusing to open it without explicit confirmation.` | `crypto.ts:566-573` `decryptBytesWithPassphraseGeneric`. | **Yes.** Names the older version and why it was refused. |
| 4. Check vault: tampered header label | Changed `appFormatTag` in the decrypted vault (and expected the forged tag) | `Portable vault SHA-256 verification failed` | `portableVault.ts:408-412` `parseAndVerifyPortableVault`. | **Yes** for “verification failed before write”; the sentence does not say “nothing changed” and does not name which label differed. |
| 4. Check vault: newer schema | `schemaVersion: 2` | `This backup comes from a newer version of the app (backup version 2; this app reads up to 1). Update the app, then restore this file. Nothing was changed in this app.` | `portableVault.ts:365-368` `parseAndVerifyPortableVault`. | **Yes.** Says newer version and that nothing changed. |
| 4. Check vault: wrong app tag | Expected `other-app` | `Vault app format mismatch (expected other-app)` | `portableVault.ts:371-377` `parseAndVerifyPortableVault`. | **Yes.** Names the mismatch; no write has happened. |
| 4. Check vault: legacy vault without header seal | Removed `checksumVersion`, left legacy bundle checksum | Parse succeeds and returns `legacyChecksum: true` with **no sentence**. Restore without opt-in says `This vault was written by an older version whose checksum does not cover its labels (app, schema, date), so they cannot be trusted as shown. Refusing to restore it without explicit confirmation.` Restore with `allowLegacyChecksum: true` succeeds (`restoredCount: 3`) with **no warning sentence**. | `portableVault.ts:396-415` `parseAndVerifyPortableVault`; refusal `:445-451` `restorePortableVault`. | **Refusal yes; silent accept no.** If the caller accepts a legacy vault quietly, the keeper never hears that its labels are unverified. Caller must surface the flag before opt-in. |
| 5. Guards: older epoch | Vault epoch 8, target `currentEpoch: 9` | `Portable vault epoch is older than the current records; refusing downgrade without explicit confirmation` | `portableVault.ts:462-466` `restorePortableVault`. | **Yes.** Names the older epoch and refusal. |
| 5. Guards: missing epoch | Vault exported without epoch, target `currentEpoch: 7` | `Portable vault does not record an epoch, so it cannot prove it is not older than the current records; refusing to overwrite them without explicit confirmation` | `portableVault.ts:456-460` `restorePortableVault`. | **Yes.** Names missing epoch and refusal. |
| 5. Guards: older format version | Vault format 2, target `currentFormatVersion: 3` | `Portable vault format version is older than the current pool; refusing to migrate a newer pool downward without explicit confirmation` | `portableVault.ts:471-475` `restorePortableVault`. | **Yes.** Names the format downgrade and refusal. |
| 6–7. Write fails, rollback succeeds | Scratch adapter throws `Device storage is full (scratch test).` on writing `vehicles:veh-002`; `clearExisting: true` | Engine rethrows only the raw adapter error `Device storage is full (scratch test).` after restoring the old keys. Final keys: `old:keep-1`, `old:keep-2` (old records intact; new records gone). The adapter sentence is scratch-supplied; engine adds nothing. | `resilientStorageAdapter.ts:593-627` `restorePortableStorageBundle` (rollback `:607-625`, rethrow `:626`). | **No.** Engine text alone does not say the restore stopped at the write, that the old records were put back, or that the new records were removed. Caller must add the “put back” sentence. |
| 7. Write fails, rollback fails | Scratch adapter throws `Device storage is full (scratch test).` on `vehicles:veh-002`, then `Rollback write failed (scratch test).` while restoring old keys | `Portable storage bundle restore failed (Device storage is full (scratch test).) and the previous entries could not be restored (Rollback write failed (scratch test).)` Final keys: `[]` (empty destination). | `resilientStorageAdapter.ts:607-624` `restorePortableStorageBundle`. | **Yes** for bad state: says the restore failed and the previous entries could not be restored. It does not list which keys survived (none here). |
| 8. Report success | Normal restore | `restorePortableVault` returns `{ restoredCount: 3, envelope }`; no sentence. Caller printed `Restored 3 records.` | `portableVault.ts:485-488` `restorePortableVault` (return only). | **No.** Engine text alone is silent on success; the caller must report completion and count. |

### Judging the silent steps

| # | Silent step | Fine quiet or keeper should hear? | Reason |
| --- | --- | --- | --- |
| 1 | Pick the file | **Fine quiet in the engine.** | The file picker is caller UI and already shows the chosen file. The engine is not involved until bytes are read. |
| 2 | Check the locked file and read its header | **Fine quiet on success; not fine on failure.** | Nothing needs saying when a valid locked file is recognised. When it is not recognised, `tryExtract...` returns `null` silently, so the keeper would want a clear rejection sentence (empty, wrong file type, damaged ZIP, missing encrypted payload) from the caller. |
| 3 | Unlock with passphrase | **Fine quiet on success.** | The passphrase was just entered; success needs no sentence. Failures already speak clearly (missing, short, wrong/corrupted, old unauthenticated header). If key derivation takes long, a caller busy state helps, but no text is needed. |
| 4 | Check the vault seal | **Fine quiet on success; not fully fine for a legacy vault.** | Normal failures give clear sentences. A legacy vault accepted via `allowLegacyChecksum` emits no sentence, so the keeper would want the caller to say the labels are unverified before accepting it. |
| 5 | Check current-state guards | **Fine quiet.** | On success the guards need no text. Every refusal tested has a specific sentence naming the reason and saying explicit confirmation is needed. |
| 6 | Snapshot and clear current records | **Keeper should hear before this step.** | This clears all current records. The engine takes a snapshot and clears with no confirmation and no text. The caller should warn the keeper that restore replaces current records before calling with `clearExisting: true`; the engine itself gives no warning. |
| 7 | Write the records and flush | **Fine quiet on success; not fine when write fails and rollback succeeds.** | Per-record progress would be noise, and success is covered by the final report. But on a clean rollback the engine throws only the raw storage error with no sentence that old records were put back, so the keeper would want the caller to say that. |
| 8 | Report the result | **Keeper should hear; not fine as engine-only silence.** | A restore is a big state change. The keeper needs “Restored 3 records” (or the app's equivalent) and should know it finished. The engine returns the count but emits no sentence; the caller must report it. |

### Verdict

**A keeper cannot rely on engine text alone to follow a successful restore.** The engine emits **0 sentences** across all **8 steps** of a successful restore; it returns data and changes storage in silence. The caller must supply the success report, the replacement warning, and the legacy-vault warning.

**If a restore fails, most pre-write failures do tell the keeper where it stopped**, because the engine throws specific sentences for the passphrase step, header authentication, vault format/schema/app tag, checksum verification, epoch/format downgrade guards, and a failed rollback. Two points do not:

- **Bad file at pick/check:** `tryExtractGenericEncryptedEnvelopeFromZip` returns `null` with no sentence and drops the detailed ZIP/size error. The keeper cannot tell from engine text alone what was wrong with the file.
- **Write fails but rollback succeeds:** the engine rethrows only the raw adapter error. The old records were put back, but no engine sentence says so. The keeper cannot tell from engine text alone where the restore stopped or that the old state was restored.

Also, **a legacy vault accepted with `allowLegacyChecksum`** succeeds silently; only the caller can tell the keeper that its labels were not covered by the checksum.

## PART 2 — FOR AI / DEVELOPERS

- **Engine SHA:** `c169fd134e9545969fc58eef957d659212bfaf93`; codeload tar unpacked to `/tmp/shape61`, no clone. No build script: engine exports TypeScript source directly. Scratch script `/tmp/shape61/scratch-restore-feed.ts` ran with `./node_modules/.bin/tsx` (workspace `node_modules` symlinked into `/tmp/shape61`) against engine source; exit 0.
- **Scratch run values:** locked file `vehicle-register-locked.zip` = 1365 bytes; vault format `engine-portable-vault-v1`; `appFormatTag: "vehicle-register"`; `schemaVersion: 1`; `checksumVersion: 2`; 3 entries; `epoch: 8`; `formatVersion: 2`; outer envelope format `engine-encrypted-vault-v1`; `aadVersion: 1`; cipher `AES-256-GCM`; kdf `PBKDF2-SHA256`; iterations 10000; payloadKind `portable-vault`; original file name `vehicle-register-2026-12-25.zip`; createdAtIso `2026-12-25T02:34:01.000Z`.
- **Raw successful run:** `CHECK_VAULT {"legacyChecksum":false,"entryCount":3}`; `RESTORE_RESULT {"restoredCount":3,"adapterOps":["clear","set:settings:locale","set:vehicles:veh-001","set:vehicles:veh-002"],"finalKeys":["settings:locale","vehicles:veh-001","vehicles:veh-002"],"oldKeyStillThere":false,"restoredVehicle":{"id":"veh-002","name":"Pool car","odometerKm":12000}}`; caller report `Restored 3 records.` (not engine).
- **Feed anchors:** step 1 caller read; step 2 `crypto.ts:353-379` `tryExtractGenericEncryptedEnvelopeFromZip` (magic gate `:362`, parse helper `:338-351`, swallowed error `:376-378`); step 3 `crypto.ts:549-612` `decryptBytesWithPassphraseGeneric`; step 4 `portableVault.ts:312-416` `parseAndVerifyPortableVault` (repeat at `:439`); step 5 `portableVault.ts:437-478` `restorePortableVault`; step 6 `resilientStorageAdapter.ts:581-591` `restorePortableStorageBundle` (snapshot/clear); step 7 `resilientStorageAdapter.ts:593-606` (write loop/flush); step 8 `portableVault.ts:485-488` (return only).
- **Failure anchors and exact captures:**
  - Empty/junk outer: `tryExtractGenericEncryptedEnvelopeFromZip` returns `null` silently (`emptyOuterIsNull: true`, `junkOuterIsNull: true`); `safeUnzipArchive` direct error `File "empty.zip" is empty (0 bytes). Pick another file.` (`sanitization.ts:84-88`, thrown via `:251-258`); `validateUploadFileSize` same sentence at `:71-96`.
  - Unlock: missing passphrase `crypto.ts:554-557` -> `Passphrase required to unlock encrypted file.`; short passphrase `deriveAesGcmKeyGeneric` `crypto.ts:407-415` -> `Enter a passphrase of at least 8 characters.`; wrong passphrase or tampered outer label `crypto.ts:592-610` -> `Incorrect passphrase or corrupted encrypted archive. Verify the passphrase and try again.`; legacy outer no AAD `crypto.ts:566-573` -> the older-version labels sentence quoted in PART 1.
  - Vault check: tampered header SHA-256 `portableVault.ts:408-412` -> `Portable vault SHA-256 verification failed`; newer schema `:365-368` -> the newer-version sentence ending `Nothing was changed in this app.`; wrong app tag `:371-377` -> `Vault app format mismatch (expected other-app)`; legacy parse `:396-415` flags `legacyChecksum: true` silently; restore refusal `:445-451` -> older-checksum labels sentence; with `allowLegacyChecksum: true` returns `{"restoredCount":3}` with no warning text.
  - Guards: missing epoch `:456-460`; older epoch `:462-466`; older format version `:471-475`.
  - Write failure rollback success: adapter throws on `vehicles:veh-002`; final keys `["old:keep-1","old:keep-2"]`; thrown message is exactly the adapter error (`Device storage is full (scratch test).`), rethrown at `resilientStorageAdapter.ts:626` with no engine wrapper sentence. Rollback success path is `:607-625`.
  - Write failure rollback failure: final keys `[]`; thrown message `Portable storage bundle restore failed (Device storage is full (scratch test).) and the previous entries could not be restored (Rollback write failed (scratch test).)` at `resilientStorageAdapter.ts:618-623`.
  - Report success: `restorePortableVault` returns only `{ restoredCount, envelope }` at `portableVault.ts:485-488`; no success string anywhere in the engine restore path.
- **Silent count:** 8 silent steps in the successful feed; 0 engine-emitted keeper sentences on success.
- **Cleanup:** `/tmp/shape61`, `/tmp/shape61-backup`, backup file and `/tmp/shape61-*.log` removed after landing; no engine or app file changed; no new tests or checks added.
- **Timing:** UTC start `2026-12-25T02:34:25Z`; scratch feed run end `2026-12-25T02:37:07Z`; one landing through the Merge Train on a `queue-*` branch.
- **Checks run:** existing docs checks only (`wire:index`, `audit:docs -- --check`, `verify:live-docs`, `verify:agent-doc-links`, `verify:wire`, `verify:wire-index`, `verify:landing-tree`, preflight check, `git diff --check`).
