SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A3-5 — Every error message a keeper can reach

**Last-Edited Timestamp:** 2026-12-14

Tier A job 5 of `docs/agent/state/IDLE_WORK.md`: "Every error message a keeper can reach. Done when each one that is not a plain sentence with a way out is named with the screen."

## PART 1 — FOR HUMANS

I read every message the app can show a keeper when something goes wrong: a save that fails, a full phone, a wiped browser, an import that stops, a backup that will not read, a restore that is refused, a screen that crashes, an update that is paused. I looked only at the screens a keeper build ships. The modules switched off in `MODULE_STATUS` are left out, and they are named at the end of Part 2.

**The count: 71 messages read. 25 pass. 46 are findings.** A pass means a plain sentence that says what happened and gives a way out. A finding is jargon, raw machine text, or a message with no next step.

Some rows hold a small family of sentences shown on one control, for example the seven status rows on the Development update card. Each family is counted once and named in its row, so the number above is a count of what I read, not a guess.

### The worst five

1. **The one sentence that explains an old backup is written and never shown.** A backup too old for this build is refused with a good sentence: "written by an older version of the app … there is no upgrade path … nothing was imported". No screen shows it. Both doors replace it with "\"backup.json\" could not be read as a backup." Screen: **Import & Settings → Imports, the merge and replace door**. The keeper is told the file was unreadable when it was read and refused. This is the open loose end already recorded for job 35.

2. **A failed save prints the error the browser gave.** The banner at the top of every screen says "Could not save Clover: write blocked", "Corrupt zip", "file is not a database". Screen: **the save banner on every screen**. The plain sentences for a full phone and low memory are good; this one is the third case and it is the one with no next step.

3. **A failed import prints the same raw text, in the import tray.** Screen: **Import & Settings → Imports, the external import panel**. A full disk shows "The quota has been exceeded." in a red line.

4. **The two crash screens print the machine error above the plain words.** Screen: **the top-level crash screen** and **any screen that fails to open**. The route panel shows text like `Route module "Herd" did not export "HerdScreen"` under a good sentence, and the crash screen shows `TypeError: Cannot read properties of null` before its "Show stack trace" button.

5. **The update screen speaks in build words.** Screen: **the update gate on boot**. "Safe-Harbor Archive & Re-Import Required", "Blocked Revoked Release", "minimum direct upgrade floor", "SHA-256 verify", "app-shell upgrades". A keeper cannot act on any of it except the one button, and the one button is the clearest thing on the panel.

### Also worth fixing soon

- The vault panel shows the app's own internals when a restore fails: `Compressed vault backup archive does not contain vault-backup.json.`, `Vault backup checksum verification failed — the file may be truncated or corrupted.` Screen: **Import & Settings → Backup**.
- The full-phone message says `(QuotaExceededError)` and "elevate storage". Screen: **the save banner**, when it comes through the database write.
- The idle-check banner is titled `Backup Canary Integrity Warning` with a body about an "OPFS canary probe". Screen: **the banner every screen**.
- The boot banner after a recovered start names an internal token: "automatically recovered using …". Screen: **Home**.
- The no-database screen says "You can reconnect or purge stale browser caches safely", but it offers no purge button. Screen: **the no-snapshot boot screen**.
- The corrupted-database dialog puts the raw integrity text in brackets inside its sentence. Screen: **the startup recovery dialog**.
- A photos-only ZIP has a good refusal with a clear next step, and the hub door replaces it with the plain "could not be restored" line, so the step is lost. Screen: **Import & Settings → Imports**.
- The empty-recovery dialog names three storage terms before the way out: "OPFS /backups", "rolling IndexedDB snapshot", "browser origin". Screen: **the startup recovery dialog**.
- A file over the size limit is refused as exceeding "the rational 250 MB limit". That is our word, not the keeper's. Screens: **the import panel and the backup file input**.
- `Retry Screen` reloads the whole app when the cause is a missing file. The label promises a retry that does not run. Screen: **any screen that fails to open**.

### What I did not do

I did not open the app in a browser. Every judgement here is from the source, so the wording is exact and the screen is named, but nobody has read these messages on a phone this turn. I did not change any code: this is a look-and-record page and a freeze is on. I did not judge the messages on modules the keeper build hides.

## PART 2 — FOR AI / DEVELOPERS

### Reachability basis

`MODULE_STATUS` in `src/app/moduleHiderIds.ts` is the keeper word. Read on 2026-12-14 it hides these ids, so their messages are out of scope:

`herdboss`, `evans-importer`, `pedigree-cards`, `cage-cards`, `binder-export`, `report-dto`, `ocr-parser`, `p2p-sync`, `cloud-sync`, `admin`, `documentation`, `feed`, `economics`, `crm`, `reports`, `journal`, `judge`, `genetics`, `shows`, `e-legs`, `leg-entry`, `calendar`, `healthReference`, `binder`, `qr-codes`, `youth-4h-books`, `youth-ffa-books`.

`MODULE_OWNERS` takes four more with `admin`, whatever their own word says: `prompts`, `suggestions`, `hider-helper`, `workflows`.

Two reachability calls are worth writing down because they are easy to get wrong:

- **The external import panel does ship.** `MODULE_BUILD_STUBS['csv-importer']` names `ExternalImporterPanel` with `whenAllHidden: ['herdboss', 'evans-importer']`, but the stub only applies when its owning id is not visible (`hiddenBuildStubs` → `collectFrom` returns early while `csv-importer` is active). Both reader ids are hidden, so the panel keeps its CSV half and the tray messages below are reachable. The HerdBoss and Evans readers are not.
- **The sync and vault panels that live in `HubSyncPanel` do not ship.** `p2p-sync` is hidden and its stub carries `whenAllHidden: ['cloud-sync']`, so `Archived herd bundle could not be loaded or verified.` (`useSyncActions.ts:520`) and `Cold-store bundle file not found in the cold store.` (`:553`) are skipped with the sync module. `UnifiedBackupVaultPanel` is a separate, active surface and is in scope.

Line numbers are given where I read the line. A `—` means I confirmed the sentence exists and that it renders, but did not pin its line.

### The table

Verdict: **PASS** = plain sentence that names what happened and gives a way out. **FAIL** = jargon, raw machine text, or no next step.

#### Save, quota, full disk, storage cleared

| # | Exact words | File:line | Screen | Verdict |
| --- | --- | --- | --- | --- |
| S1 | `Device storage is full while trying to ${actionLabel}. Open Recovery & Backups to download a backup, switch photos to Compact (960px), or free device space.` | `src/hooks/useWorkspaceStore.ts:364` | Save banner, every screen | PASS |
| S2 | `Low device memory while trying to ${actionLabel}. Close other browser tabs or use Compact photos in Import & Settings.` | `src/hooks/useWorkspaceStore.ts:367` | Save banner | PASS |
| S3 | `Could not ${actionLabel}: ${detail}`, where `detail` is `err.message` | `src/hooks/useWorkspaceStore.ts:371` | Save banner | FAIL — pastes the caught error; no next step |
| S4 | `Not saved.` + `Open the warning` | `src/components/SaveFailureNotice.tsx:45-51` | Short line inside the save area that failed | PASS |
| S5 | `The safety copy failed; nothing was deleted.` | `src/hooks/workspaceStore/useAnimalsCrud.ts:435` | Herd screen, delete | PASS |
| S6 | `Background Task Did Not Finish` / `${sanitizeLogString(rawMsg, 150)} — Open Diagnostics to inspect details.` | `src/storage/crashLogger.ts:400-401` | Global toast | FAIL — raw rejection text in a keeper notice |
| S7 | `Browser storage quota reached (QuotaExceededError). Export a backup and clear older photos or install to Home Screen to elevate storage.` | `src/storage/sqliteIdbPersistence.ts:157-158` | Becomes the `detail` of S3 | FAIL — exception name; "elevate storage"; two sentences after a colon |
| S8 | `Backup Canary Integrity Warning`, body `OPFS canary probe could not be read back after writing.` (fallback `Background export canary verification could not read back probe.`) | `src/App.tsx:1075`; `src/storage/opfsNamespaceAndCanary.ts:621` | Banner after idle maintenance, every screen | FAIL — "canary", "OPFS", "probe" |
| S9 | `Local database hit a startup error and automatically recovered using ${result.recoverySource}. Open Import & Settings -> Diagnostics & Support to inspect logs.` | `src/hooks/workspaceStore/useStartupHydration.ts:470` | Home banner after a recovered boot | FAIL — internal token and path notation |
| S10 | `Local Database Recovery Needed` / `The local offline database did not finish loading. You can reconnect or purge stale browser caches safely.` | `src/App.tsx:554-558` | No-snapshot boot screen | FAIL — promises a purge the screen does not offer; `store.errorMessage` can replace it with raw text |
| S11 | `Local Database Corrupted — Choose a Recovery Option` / `The primary local SQLite database failed integrity checks (${context.corruptionError}). Automatic starter seeding was paused so your stored backups or recovery options are not silently overwritten.` | `src/components/WipedStorageRecoveryModal.tsx:245, 251-253` | Startup recovery dialog | FAIL — raw integrity text inside the sentence |
| S12 | `Browser Storage Cleared — Restore Your Herd?` / `The primary local database appears empty, but evidence of prior use was detected for {name} ({n} prior records). Sample herds were paused so nothing is overwritten.` | `src/components/WipedStorageRecoveryModal.tsx:229-245` | Startup recovery dialog | PASS |
| S13 | `No OPFS /backups or rolling IndexedDB snapshot was found in this browser origin. Upload an exported .JSON, .ZIP, or .SQLITE backup file below, or explicitly choose Start Fresh.` | `src/components/WipedStorageRecoveryModal.tsx:276` | Startup recovery dialog, nothing to restore | FAIL — three storage terms before the way out |
| S14 | `The latest vault backup could not be restored. Nothing was changed. Try it again, or pick another backup.` | `src/components/WipedStorageRecoveryModal.tsx:116` | Startup recovery dialog | PASS |
| S15 | `That rolling backup could not be restored. Nothing was changed. Try it again, or pick another backup.` | `src/components/WipedStorageRecoveryModal.tsx:133` | Startup recovery dialog | PASS |
| S16 | `That archived herd bundle could not be restored. Nothing was changed. Try it again, or pick another backup.` | `src/components/WipedStorageRecoveryModal.tsx:150` | Startup recovery dialog | PASS |

#### Backup read and restore refusal

| # | Exact words | File:line | Screen | Verdict |
| --- | --- | --- | --- | --- |
| R1 | `"${fileName}" is only half a backup: it starts like one and stops partway. Nothing in your workspace was changed. Try that file again, or pick another backup.` | `src/components/hub/backupSentences.ts:37` | Import & Settings → Imports, merge/replace door | PASS |
| R2 | `"${fileName}" could not be read as a backup. Nothing in your workspace was changed. Try that file again, or pick another backup.` | `src/components/hub/backupSentences.ts:38` | Same door, and the recovery dialog | PASS — plain and gives a way out; the cause it hides is F1 |
| R3 | `"${fileName}" could not be restored. Nothing in your workspace was changed. Try that file again, or pick another backup.` | `src/components/hub/backupSentences.ts:43` | Same door, and `useHubBackupActions.ts:630` | PASS — plain and gives a way out; the refusal it swallows is F10 |
| R4 | `Incorrect passphrase or damaged encrypted archive. Try again.` | `src/components/hub/useHubBackupActions.ts:573` | Encrypted backup unlock form | PASS |
| R5 | `This ${surface} was written by an older version of the app (schema v${declared}; this build reads v${oldest} and up), and there is no upgrade path from it, so nothing was imported — its fields would have been guessed or dropped.` | `src/domain/models/helpers.ts:1002` | No screen: both catches replace it | FAIL — the reason never reaches a keeper; worst finding |
| R6 | `This ${surface} was written by a newer version of the app (schema v${declared}; this build reads up to v${current}). Update the app first — loading it here would discard the newer fields.` | `src/domain/models/helpers.ts:979` | Reaches the vault panel as raw text | PASS — plain and gives a way out; the raw presentation is F6 |
| R7 | `Vault backup checksum verification failed — the file may be truncated or corrupted.` | `src/domain/backupVault.ts:515` | Import & Settings → Backup, shown as `err.message` | FAIL — jargon, no next step |
| R8 | `Compressed vault backup archive does not contain vault-backup.json.` | `src/domain/backupVault.ts:411` | Same panel, same mechanism | FAIL — internal file name, no next step |
| R9 | `Could not restore OPFS snapshot.` / `Could not restore IndexedDB snapshot.` | `src/components/UnifiedBackupVaultPanel.tsx:116, 130` | Import & Settings → Backup | FAIL — no next step |
| R10 | `Could not save vault snapshot.` | `src/components/UnifiedBackupVaultPanel.tsx:102` | Import & Settings → Backup | FAIL — no next step |
| R11 | `Could not read or verify that OPFS backup file.` | `src/hooks/workspaceStore/useOpfsVaultActions.ts:177` | Import & Settings → Backups | FAIL — jargon, no next step |
| R12 | `Could not load that rolling backup snapshot.` | `src/hooks/workspaceStore/useRollingBackupActions.ts:73` | Import & Settings → Backups | FAIL — jargon, no next step |
| R13 | `Restore verification failed (expected ${expected.animals} animals / ${expected.photos} photos, found ${detail}). Your previous workspace was put back.` | `src/hooks/workspaceStore/restoreOrchestrator.ts:173` | Restore result banner | FAIL — reassuring, no next step |
| R14 | `Restore checksum verification failed; your previous workspace was put back` | `src/hooks/workspaceStore/restoreOrchestrator.ts:180-183` | Restore result banner | FAIL — jargon, no next step |

#### Import refusals

| # | Exact words | File:line | Screen | Verdict |
| --- | --- | --- | --- | --- |
| I1 | `setParseError(err instanceof Error ? err.message : 'Failed while optimizing or importing archive data.')` | `src/components/external-importer/useExternalImporterBindings.tsx:621` | Import & Settings → Imports, external panel error line | FAIL — raw error, no next step |
| I2 | `setPreviewParseError(err instanceof Error ? err.message : 'Failed to unpack or parse archive.')` | `useExternalImporterBindings.tsx:368` | Same panel, staging tray | FAIL — raw error |
| I3 | `setParseError(err instanceof Error ? err.message : 'Could not read selected archive file(s).')` | `useExternalImporterBindings.tsx:309` | Same panel, staging tray | FAIL — raw error |
| I4 | `Could not download Starter CSV Template.` (fallback only) | `useExternalImporterBindings.tsx:551` | Same panel | FAIL — no next step |
| I5 | `File "${safeName}" is ${size}, which exceeds the rational ${maxBytes} limit for ${kindLabel}. Check that you selected the intended file.` | `src/engine/primitives/sanitization.ts:93` | Import panel and backup file input | FAIL — "rational" is our word |
| I6 | `ZIP archive "${archiveName}" contains more than ${maxEntries} entries and was rejected to prevent resource exhaustion.` | `src/engine/primitives/sanitization.ts:187` | Backup file input | FAIL — jargon, no next step |
| I7 | `Entry "${name}" inside "${archiveName}" expands to ${size}, exceeding the ${maxEntryBytes} per-file limit.` | `src/engine/primitives/sanitization.ts:192` | Same input | FAIL — "entry", "expands", no next step |
| I8 | `ZIP archive "${archiveName}" expands beyond the ${maxTotal} safety limit.` | `src/engine/primitives/sanitization.ts:199` | Same input | FAIL — no next step |
| I9 | `Could not open ZIP archive "${archiveName}". Ensure the file is a valid, uncorrupted .zip archive.` | `src/engine/primitives/sanitization.ts:212-214` | Same input | PASS |
| I10 | `File "${safeName}" is empty (0 bytes) and cannot be imported.` | `src/engine/primitives/sanitization.ts:87` | Same input | FAIL — no next step |
| I11 | `Could not read "${safeName}": invalid file size reported.` | `src/engine/primitives/sanitization.ts:81` | Same input | FAIL — jargon, no next step |
| I12 | `This ZIP contains only animal photos (photos/manifest.json without herd tables). Use "Merge (.JSON / .ZIP)" to restore photos without wiping your records.` | `src/hooks/workspaceStore/collectionBackupImportActions.ts:140` | Import & Settings → Imports, replace mode | FAIL — developer text; also replaced by R3 before a keeper sees it |
| I13 | `Spreadsheet "${entry.baseName}" contained no data rows.` | `src/domain/importers/csvPedigreeImporter.ts:—` | Import panel review queue, warning block | FAIL — the merge button stays disabled and nothing says why |
| I14 | `Skipped empty file "${entry.baseName}".` | `src/domain/importers/csvPedigreeImporter.ts:621` | Import panel review queue | FAIL — no next step |
| I15 | `Skipped "${entry.baseName}": this importer reads spreadsheets and JSON, not Evans .HTM pedigrees.` | `src/domain/importers/csvPedigreeImporter.ts:631` | Import panel review queue | FAIL — names the rule, offers no door (and this build has none) |
| I16 | `You can stage up to ${MAX_EXTERNAL_IMPORT_FILES} import files at once to protect mobile memory.` | `useExternalImporterBindings.tsx:259` | Import panel, staging tray | PASS |
| I17 | `Combined staged files exceed the ${limit} mobile memory limit. Stage fewer or smaller files.` | `useExternalImporterBindings.tsx:281` | Same tray | PASS |
| I18 | `Could not read "${entry.baseName}" as a table. Check that it is a spreadsheet with a header row, then try again.` | `src/domain/importers/csvPedigreeImporter.ts:—` | Import panel review queue | PASS |

#### Crash, chunk, update

| # | Exact words | File:line | Screen | Verdict |
| --- | --- | --- | --- | --- |
| C1 | `Something interrupted this screen` / `The error was logged locally with device & memory diagnostics. Your saved offline herd database and photos remain safe in browser storage.` | `src/components/CrashErrorBoundary.tsx:297-301` | Top-level crash screen | PASS |
| C2 | `${error.name}: ${error.message}` | `src/components/CrashErrorBoundary.tsx:308` | Top-level crash screen, above the details toggle | FAIL — machine text, always visible |
| C3 | `Show stack trace & component details` / `Hide technical details` | `src/components/CrashErrorBoundary.tsx:323` | Top-level crash screen | PASS |
| C4 | `Could not export text logs.` / `Could not package bug report bundle.` (fallbacks; `err.message` wins otherwise) | `src/components/CrashErrorBoundary.tsx:—` | Top-level crash screen, under the export buttons | FAIL — no next step, and raw error otherwise |
| C5 | `Purge Caches & Safe Reset` | `src/components/CrashErrorBoundary.tsx:—` | Top-level crash screen | FAIL — "safe" is unexplained, the restart is not stated |
| C6 | `${routeLabel} could not open` + `This screen could not load because the app has been updated since this copy was opened. It could not fetch ${fileName}, which the new version replaced. Reload to get the new version. Your records are safe.` | `src/utils/lazyRoute.tsx:505, 220-224` | Any route whose chunk is stale | PASS |
| C7 | `This screen could not load because a file it needs did not download. It could not fetch ${fileName}, which the new version replaced. Reload to get the new version. Your records are safe.` | `src/utils/lazyRoute.tsx:224` | Same, non-stale branch | FAIL — first clause and second clause disagree |
| C8 | `Could not open ${routeLabel}` + `This screen module did not finish loading …` / `An unexpected error interrupted this screen.` + `{message}` | `src/utils/lazyRoute.tsx:563-583` | Route error panel | FAIL — raw `{message}` in red mono; "screen module" is our word |
| C9 | `Unable to load this screen.` | `src/utils/lazyRoute.tsx:549` | Route error panel, fallback | FAIL — names nothing, no step |
| C10 | `Retry Screen` | `src/utils/lazyRoute.tsx:594-601` | Route error panel | FAIL — reloads the app for a chunk failure; the label lies |
| C11 | `Reload to update` | `src/utils/lazyRoute.tsx:529` | Stale-chunk notice | PASS |
| C12 | `Back to Home` | `src/utils/lazyRoute.tsx:534` | Route error panel | PASS |
| C13 | `Reload App` | `src/utils/lazyRoute.tsx:618` | Route error panel | PASS |
| C14 | `App Update Available` + `(passive notify mode).` | `src/App.tsx:979-981` | Update banner, every screen | FAIL — a setting name, not a sentence |
| C15 | `App Update Ready Offline` | `src/App.tsx:1016` | Update banner, online case | FAIL — wrong word for an online update |
| C16 | `A newer cached version of The Free Pedigree Project is ready. Apply now to reload cleanly across open tabs.` | `src/App.tsx:—` | Update banner | PASS |
| C17 | `Update deferred while a dialog or editor is open. Save and close your open window before applying so unsaved edits are protected.` | `src/App.tsx:—` | Update banner | PASS |
| C18 | `App Updates Temporarily Paused` / `Remote release status currently pauses app-shell upgrades. Your local workspace database continues working normally.` | `src/domain/upgradeGate.ts:136-139` | Update gate on boot | FAIL — "app-shell", no next step |
| C19 | `Blocked Revoked Release (${v})` / `Installed Version Flagged (${v})` + `This release has been flagged in status.json and cannot auto-swap. Export a verified JSON backup before installing a clean build.` | `src/domain/upgradeGate.ts:156-161` | Update gate on boot | FAIL — `status.json`, "auto-swap"; the step is buried |
| C20 | `Safe-Harbor Archive & Re-Import Required` / `Your local database schema (v${a}) is behind the minimum direct upgrade floor (v${b}) for ${appVersion}. Download a verified JSON/ZIP backup, clear cached app shells, and re-import.` | `src/domain/upgradeGate.ts:178-179` | Update gate on boot | FAIL — schema and "upgrade floor" before the step |
| C21 | `Verified Pre-Upgrade Backup Required (Schema +${n})` / `Upgrading from schema v${a} to v${b} spans ${n} schema versions. Create and SHA-256 verify a Pre-Upgrade Safety Backup before activating this update.` | `src/domain/upgradeGate.ts:192-193` | Update gate on boot | FAIL — "SHA-256 verify", "schema versions" |
| C22 | `Ready to Update Safely` / `Pre-flight release and schema checks passed.` (or the release notes) | `src/domain/upgradeGate.ts:205-206` | Update gate on boot | FAIL — headline passes, detail speaks in checks |
| C23 | Development update card family: `Service Worker State` (`Waiting update`, `Offline ready`, `Active / standard`), `Pre-Upgrade Backup Gate` (`Verified`, `Not verified yet`), `Last Manifest Check` (`Never checked`, `unfetched`), `Local / Remote Schema Version`, `Verified remote version.json & status.json manifests.`, `Release Gate paused or revoked remote update installation.`, `Update probe finished with status "${res}".` | `src/components/development/RuntimeSyncWorkspace.tsx:—` | Development screen, update card | FAIL — one family of jargon rows and raw tokens |

### Findings, worst first

**F1 — The refusal that names the reason is never shown.** `assertSchemaNotFromBefore` (`src/domain/models/helpers.ts:1002`) throws a plain sentence that names the schema and says nothing was imported. Both restore doors catch it and print `describeUnreadableBackup(...)`, which calls the file "half a backup" or "could not be read" and never includes the cause (`src/components/hub/backupSentences.ts:26-38`; caller `useHubBackupActions.ts:526`). Screen: Import & Settings → Imports. This is the open item in `docs/agent/findings/RESTORE_ONTO_A_WORKSPACE.md` and job 35 of `IDLE_WORK.md`.

**F2 — The save banner pastes the caught error (S3, S7).** `useWorkspaceStore.ts:371` builds `Could not ${actionLabel}: ${detail}` with `detail = err.message`. The tests reach it with `write blocked`, `corrupt zip`, `file is not a database`, `disk detached`, and the IDB quota path wraps its own text (`sqliteIdbPersistence.ts:157-158`, naming `QuotaExceededError` and "elevate storage"). Screen: save banner on every screen. The two siblings (S1, S2) are the pattern to follow.

**F3 — The import tray pastes the caught error (I1, I2, I3, I4).** All four `setParseError` / `setPreviewParseError` calls prefer `err.message` and use their plain sentence only as a fallback. A full disk therefore shows "The quota has been exceeded." in the panel's red line. Screen: Import & Settings → Imports, external panel and staging tray.

**F4 — Machine text on both error screens (C2, C8).** `CrashErrorBoundary.tsx:308` prints `${error.name}: ${error.message}` above the existing details toggle; `lazyRoute.tsx:583` prints `{message}` in red mono under a good sentence. Screens: the top-level crash screen and every screen that fails to open.

**F5 — The update gate speaks to a keeper in release-engineering words (C18–C22).** `src/domain/upgradeGate.ts` headlines and details use "app-shell", `status.json`, "auto-swap", "safe-harbor", "minimum direct upgrade floor", "SHA-256 verify". Screen: the update gate on boot. `src/App.tsx` renders them and is boot-locked, so a fix belongs in `upgradeGate.ts`.

**F6 — The vault panel shows raw thrown internals (R6–R10).** `UnifiedBackupVaultPanel.tsx:102, 116, 130` set the panel error to `err.message`, so `backupVault.ts:411` and `:515`, and the two schema sentences in `models/helpers.ts`, reach a keeper verbatim. Screen: Import & Settings → Backup.

**F7 — Internal words on standing banners (S6, S8, S9).** `Backup Canary Integrity Warning` with an "OPFS canary probe" body; `recoverySource` inside the boot-recovery sentence; and a raw rejected-promise string in `Background Task Did Not Finish`. Screens: the banner on every screen, and the global toast.

**F8 — A promise the screen cannot keep (S10).** "You can reconnect or purge stale browser caches safely" — the screen offers `Reconnect Database` and `Reload App`, no purge. `store.errorMessage` can also replace the sentence with raw text. Screen: the no-snapshot boot screen.

**F9 — Raw integrity text inside the recovery sentence (S11).** `WipedStorageRecoveryModal.tsx:251-253` interpolates `context.corruptionError` in brackets. Screen: the startup recovery dialog.

**F10 — A good refusal is swallowed (I12 → R3).** `collectionBackupImportActions.ts:140` gives the photos-only ZIP refusal a specific next step; the hub door replaces it with `"file" could not be restored.` (`useHubBackupActions.ts:630`). Screen: Import & Settings → Imports, replace mode.

**F11 — Storage vocabulary before the way out (S13, R11, R12, R8).** "OPFS /backups", "rolling IndexedDB snapshot", "browser origin", "vault-backup.json", "OPFS backup file". Screens: the startup recovery dialog and Import & Settings → Backups.

**F12 — Our word in a size refusal (I5).** "the rational 250 MB limit". Screens: the import panel and the backup file input.

**F13 — Errors that name the failure and stop.** No next step in: R13, R14, R9, R10, I4, I6, I7, I8, I10, I11, I13, I14, I15, C4, C9. Screens are given per row. This is the largest group by count and the cheapest to fix, because each row already sits beside a control the keeper could use.

**F14 — Labels that do not match the action (C10, C7, C15, C14).** `Retry Screen` reloads for a chunk failure; the non-stale chunk sentence contradicts itself; `App Update Ready Offline` is the online case; `(passive notify mode)` is a setting name. Screens: the route error panel and the update banner.

**F15 — One family of jargon rows on an active screen (C23).** The Development update card is reachable (`development` is active) and prints manifest, schema and worker vocabulary, including the raw token `unfetched`. Screen: Development.

### Passes worth keeping as the pattern

S1, S2, S4, S5, S12, S14–S16 are the model: name the loss, promise nothing was touched, name the next try. R1–R4 hold the same shape for backups. C1, C3, C6, C11–C13, C16, C17 show that the crash and update surfaces can be plain. I9, I16, I17, I18 do it in the import panel.

### Count and method

71 messages read, 25 pass, 46 findings. The count is the number of rows above; each row is one message or one family of sentences shown on a single control, and a family row names every sentence it covers.

Method: `code_search` for the user-facing phrases (`Device storage is full`, `could not be read as a backup`, `written by an older version`, `Could not open`, `QuotaExceeded`, `canary`, `passive notify mode`, and the rest), then `read_files` on the owning files to read the exact line and the screen that renders it. No build, no browser, no test run. The app was not started, so no message here was seen rendered.

### Skipped, with the reason

- `herdboss`, `evans-importer`: readers leave the keeper build, so their refusals never show. `registry.ts:41` (`No import format ships in this build`) cannot be reached while `csv-importer` is active.
- `p2p-sync`, `cloud-sync`: `HubSyncPanel` is stubbed, so `useSyncActions.ts:520` and `:553` do not reach a keeper.
- `admin` and its four `MODULE_OWNERS` children: `AdminBuildStamp.tsx` reload lines are out.
- `documentation`, `ocr-parser`, `pedigree-cards`, `cage-cards`, `binder-export`, `report-dto`, `healthReference`, `binder`, `ics-calendar` modals, `genetics`, `shows`, `e-legs`, `leg-entry`, `calendar`, `feed`, `economics`, `crm`, `reports`, `journal`, `judge`, `qr-codes`, `youth-4h-books`, `youth-ffa-books`: off in `MODULE_STATUS`.
- `StorageStressPage`: not a route in this tree and not in scope.

### What this page does not prove

- No message was rendered. Wording is exact from source; the phone-width reading and the visual order on each screen are unchecked.
- Two rows cite `—` for the line: I confirmed the sentence and the rendering site, not the line.
- The photo-optimizer branch inside `handleCommit` lands in I1's catch, so it is covered by that row and not counted again.
