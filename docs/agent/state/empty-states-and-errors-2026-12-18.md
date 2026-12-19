SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — empty states and error messages a keeper can reach, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18
**Job:** idle look, shapes 4 and 5 of `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`
**Build walked:** `origin/main` tip `0ae4f481d`; walker tree `629ddbf38` (same `src/` as the tip; later commits are docs and wire only)

## PART 1 — FOR HUMANS

All keeper-facing screens were walked on the local dev server at 1280 × 900 and 390 × 844, in a fresh empty Rabbit workspace and in the sample workspace. The hidden modules (`shows`, `e-legs`, `economics`, `reports`, `growth`, `calendar`, `feed`, `crm`, `journal`, `judge`, `genetics`, `cages`) and the Admin-only screens have no keeper door, so they were not walked. The old `2026-12-15` findings pages were used as a map only and were not edited.

### Empty state fixed after the walk

| # | Screen | Exact words shown | Why it fails |
| --- | --- | --- | --- |
| 1 | Settings → Calendar Integration & Task Alarms (empty workspace, reached at 390 and 1280) | `0 open dated tasks available`; disabled button `Export 0 Open Tasks (.ICS)` | Gives the count only. It does not say why the list is empty (no open chore has a date) or what to do next (add a dated chore in Tasks). |

The Settings → Calendar Integration empty state was fixed after the walk by `2af6b88de`:
`src/components/settings-sync/CalendarSection.tsx:827-829` now says `No open chore has a date yet, so add a date to a chore in Tasks, then come back to export the calendar.` The state page `docs/agent/state/calendar-empty-state-1-2026-12-18.md` records the fix. No failing empty state remains.

The empty states reached on Home, Dashboard, Herd, Bench, Breeding (empty herd and empty pairing ledger), Pedigree, Memo, Tasks (open and done), Import / Export (local backups and exporters), Settings backup, Animal record (photos, sire and dam slots, care journal, breeding) and the Cold Store modal all say why the space is empty and what to do next. `No sample herd for this species` in Getting Started step 2 is not reachable: every preset species has a sample herd.

### Error messages that fail

Rows marked **reached** were shown on screen; rows marked **source-read** were read from the current source and not provoked.

| # | Screen | Exact words shown | Why it fails |
| --- | --- | --- | --- |
| 1 | Save-failure banner (any save) — source-read | `Low device memory while trying to <action>. Close other browser tabs or use Compact photos in Import & Settings.` and `Could not <action>: <raw detail>.` | Names controls that do not exist (`Compact photos`, `Import & Settings`); the real control is Settings → Device Storage, Photos & Memory → `Compact View · 960px`. The fallback shows a raw driver error. |
| 2 | Background task toast — source-read | Title `Low Memory During Background Action` with `Close other tabs or switch to Compact photos in Import & Settings, then retry your action.`; or title `Background Task Did Not Finish` with `<raw message> — Open Diagnostics to inspect details.` | Same nonexistent control for low memory; the other title shows a raw internal message. |
| 3 | Startup recovery banner — source-read | `Local database hit a startup error and automatically recovered using <recoverySource>. Open Settings -> Developer -> Diagnostics & Support to inspect logs.` and `Primary SQLite database could not be read (<primarySqliteCorruptedError>) and was recovered from <source> (<details>). Please review recent edits and download a backup.` | Raw source names and database error codes. |
| 4 | Update gate banner — source-read | `This release has been flagged in status.json and cannot auto-swap. Export a verified JSON backup before installing a clean build.` | `status.json` and `auto-swap` are developer terms; the keeper is not told where `status.json` is or who flagged it. |
| 5 | Backup canary warning — source-read | Heading `Backup Canary Integrity Warning` with the raw canary reason, or `Background export canary verification could not read back probe.` | Diagnostic wording that does not say in plain words what the keeper should do. |
| 6 | Animal editor save fallback — source-read | `Could not save record — your typed entries have been kept intact.` | Says the entries are kept but names no way out (no retry or storage help). |
| 7 | Photo gallery on an animal record — source-read | `Could not load full photo: <raw error>` / `Could not load full-resolution photo from local storage.`; caption, primary and delete failures show the raw `err.message`, or `Could not save photo caption.` / `Could not update primary photo.` / `Could not delete photo.` | Raw browser or storage detail, or a bare failure with no way out. |
| 8 | Bench entry save — source-read | `Could not save <animal>. <animal> was not saved. Your entries are still here.` | Does not say what to do next; the notice offers only Dismiss. |
| 9 | Tasks done / reopen toggle — source-read | `Could not mark "<title>" done. It was not saved.` and `Could not reopen "<title>". It was not saved.` | No way out named. |
| 10 | Breeding pairing logger — source-read | `Could not log the Rabbit pairing. Your entries were kept.` and `Could not update the Rabbit pairing. Your entries were kept.` | No way out named. |
| 11 | Move Species modal — source-read | The raw `err.message`, or `Could not migrate selected records.` | Raw detail, or a bare failure with no way out. |
| 12 | Store change banner (Herd / animal record) — source-read | `Not saved. Another tab changed it.` and `Delete failed. Some may remain.` | No way out named (for example reload or check the other tab, or check which records remain). |
| 13 | Import / Export Hub → Restore / Replace with a Photos-Only `.ZIP` — reached | `"photos-only.zip" could not be restored. Nothing in your records were changed. Try that file again, or pick another backup.` | Tells the keeper to try the same file again, which cannot work in Replace mode; the working way out, Merge (`.JSON / .ZIP`), is not named. The helpful photos-only error thrown by the store is swallowed before display. |
| 14 | Import / Export Hub → Restore / Replace with a ZIP whose image file is missing — source-read | No error is shown; the summary still says `Restored ... & N photos from ZIP backup.` The missing image is skipped in `parseBackupArchive`. | Silent loss: the keeper is told the restore worked and is never told a photo was missing. |
| 15 | Import / Export Hub → export and backup buttons — source-read | The raw `err.message`, or `Could not prepare full JSON backup.` / `Could not prepare records-only JSON backup.` / `Could not build Complete Archive (.ZIP).` / `Could not build Photos-Only (.ZIP) archive.` / `Could not export SQLite database.` / `Could not prepare records CSV.` The Complete Archive low-memory suffix adds `Because this device or browser is older or low-memory, please use Timestamped Backup (.JSON) instead.` | Raw detail can reach the screen; the bare fallbacks name no way out. |
| 16 | Import / Export Hub → empty export guard — source-read | `Blocked empty backup export: serialized snapshot contained 0 animals while <n> animal(s) are loaded in memory. Please wait for pending saves or reload the page.` and the records-only variant without the last sentence. | Developer wording (`serialized snapshot`); the records-only variant names no way out. |
| 17 | Unified Backup Vault in the hub — source-read | The raw `err.message`, or `Could not save backup snapshot.` / `Could not restore backup snapshot.` / `Could not restore IndexedDB snapshot.` | Raw detail, or a bare failure with no way out. |
| 18 | External exporters in the hub — source-read | The raw `err.message`, or `Could not export <exporter name>.` | Raw detail, or a bare failure with no way out. |
| 19 | File checks in the hub and external importer — source-read | `Could not read "<name>": invalid file size reported.`; `File "<name>" is <size>, which exceeds the rational <limit> limit for <kind>. Check that you selected the intended file.`; `File "<name>" is empty (0 bytes) and cannot be imported. Open the file in a spreadsheet app and fix that row, then try again.`; `Text table exceeds the rational <n> MB limit and was rejected. Open the file in a spreadsheet app and fix that row, then try again.` | `rational` is not plain English; an empty file has no row to fix, so the added advice is wrong. |
| 20 | Calendar import modal → apply — source-read | `Nothing was written — the pairings could not be created.` | No way out named in this line. |
| 21 | Cold Store modal → Restore archived herd — source-read | The raw `err.message`, or `Could not restore archived herd.` | Raw detail, or a bare failure with no way out. |
| 22 | Settings / Tasks → Connect Google Calendar — source-read | `Could not connect Google Calendar: <raw message>` | Raw browser or Google detail. |
| 23 | Settings → Upload Logo — source-read | The raw `err.message`, or `Could not process the selected logo image.` / `Could not optimize logo image.` | Raw detail, or a bare failure with no way out. |
| 24 | Settings → erase-everything box — source-read | `The backup could not be downloaded (<raw error>). Nothing was deleted.`; `The app was not reset. <failures> Reload this page and press the button again.`; `The app was not reset (<raw error>). Nothing else was changed.` | Raw error details; the backup-download failure names no way out. |
| 25 | Print preview — reached for Save PDF; source-read for Save Web Page and Share | Title `Could Not Export .PDF File` with `Exporting "pedigree-NZR-202.pdf" as PDF failed (Download blocked by browser policy). Try Print or Save Web Page.`; source-read titles `Could Not Download .HTM File` with `Downloading "<file>" failed (<raw detail>). Free device storage or try Save PDF.` and `Could Not Share .HTM File` with `"<file>" was not shared: <raw detail>. Try Save Web Page or Print.` | Raw error detail and `.HTM` / `.PDF` jargon in the title and sentence. |
| 26 | iOS Home Screen share and export — source-read | `Could not share "<filename>" from the iOS Home Screen app (<raw message>). Open in Safari or try again.` and `Could not export "<filename>" from the iOS Home Screen app (<raw message>). Try opening in Safari or freeing device storage.` | Raw message inside the sentence. |

## PART 2 — FOR AI / DEVELOPERS

- **Method:** fresh `origin/main` walk on a local Vite dev server from the chat tree (keeper module set, base `/`). Headless Chromium at 1280 × 900 and 390 × 844; fresh browser context per run; empty and sample workspaces finished through Getting Started. Browser errors: none.
- **Reached here:** the Settings Calendar empty state at both widths, the Photos-Only ZIP restore failure, the Print Preview Save PDF failure, the bad-photo decode pass, and the unreadable-backup pass. The other rows are source-read against the current `src/` on tree `629ddbf38` (`src/` identical to `0ae4f481d`).
- **Counts at the walk:** 1 failing empty state (26 reached empty states passed); 26 failing error rows. At the tip the empty state is fixed by `2af6b88de` and all 26 error rows are fixed by `ERROR-COPY-RAW-DETAIL-1` batches 1–5.
- **Source anchors:** `src/components/settings-sync/CalendarSection.tsx:823-843`; `src/hooks/useWorkspaceStore.ts:388-395`; `src/storage/crashLogger.ts:384-402`; `src/hooks/workspaceStore/useStartupHydration.ts:488`; `src/storage/webSqliteAdapter.ts:688`; `src/domain/upgradeGate.ts:161`; `src/hooks/workspaceStore/useIdleMaintenance.ts:138`; `src/components/AnimalEditorModal.tsx:535,949-963`; `src/components/AnimalPhotoGallery.tsx:265-267,422,432,450`; `src/components/BenchScreen.tsx:462`; `src/components/TasksScreen.tsx:223,259`; `src/components/breeding/PairingLoggerSection.tsx:173-174`; `src/components/SpeciesMigrationModal.tsx:187`; `src/hooks/workspaceStore/useAnimalsCrud.ts:181,533`; `src/components/hub/useHubBackupActions.ts:199,235,261,297,328,387-388,448-449,463,473,764`; `src/components/hub/backupSentences.ts:114-121`; `src/domain/backupArchive.ts:1153-1155`; `src/components/UnifiedBackupVaultPanel.tsx:102,116,130`; `src/components/hub/useHubImportActions.ts:395`; `src/engine/primitives/sanitization.ts:81,87,93`; `src/components/external-importer/useExternalImporterBindings.tsx:115-121`; `src/engine/codecs/archiveAndCsvUtils.ts:443`; `src/components/CalendarImportModal.tsx:524`; `src/components/ColdStoreModal.tsx:111`; `src/hooks/workspaceStore/useTaskCalendarActions.ts:166`; `src/components/settings-sync/useSettingsSyncBindings.tsx:687,694`; `src/components/FactoryResetPanel.tsx:73-105`; `src/components/PrintPreviewModal.tsx:63-90`; `src/utils/webFileActions.ts:340,616`.
- **Not touched:** app code, tests, `AskKim/Pedigree`, `release.yml`, the live deploy, gates, ceilings, budgets, prompts, the master prompt, the old `2026-12-15` findings pages, and the `docs/agent/state/empty-fails-2026-12-15.md` page.
- **Next job:** none for this page. The Settings → Calendar Integration empty state was fixed by `2af6b88de`, and the 26 raw-error rows were fixed by `ERROR-COPY-RAW-DETAIL-1` batches 1–5.

## FIX LOG — ERROR-COPY-RAW-DETAIL-1

**Job:** Bea, 2026-12-18 17:44 CST. Fresh `origin/main`, landed through the Merge Train in small batches. Each batch has a red-first test pinning the new words. No layout or behaviour change. No gate, ceiling, budget, prompt or live-repo change. Boot ceilings stay unchanged.

### Batch 1 — rows 1–5 (save banner, background toast, startup recovery, update gate, backup canary)

Red-first: 7 focused tests failed on the old words before the source change; after it, the focused tests and `tsc --noEmit` pass.

| Row | New keeper words |
| --- | --- |
| 1 | `Low memory while trying to <action>. Close tabs, or use Settings -> Device Storage, Photos & Memory -> Compact View · 960px.` Generic fallback: `Could not <action>. Nothing was saved; try again.` |
| 2 | Low memory: `Close tabs, or use Settings -> Device Storage, Photos & Memory -> Compact View · 960px.` Generic toast detail: `Open Diagnostics for details, or try again.` |
| 3 | Startup: `The database could not be opened, so the app used a saved copy. Review recent edits and download a backup.` Primary database: `The main database could not be read, so the app used a saved copy. Review edits and download a backup.` |
| 4 | `This release was withdrawn and cannot update itself. Export a verified JSON backup before installing a clean build.` |
| 5 | `The backup check failed to read its test file. Save a new backup.` The heading stays `Backup Canary Integrity Warning` because it sits in boot-locked `src/App.tsx`, which was not edited. |

Code commit: `0166eedbc`. That landing was quarantined for 390 B over the keeper boot budget (1214 KiB against 1213 KiB), so the same messages were shortened in the batch 1–2 landing commit `7e9daef1d`, which keeps the boot ceiling unchanged (measured 1,241,987 B = 1213 KiB, ceiling 1213 KiB).

### Batch 2 — rows 6–12 (animal editor, photo gallery, bench, tasks, pairing logger, move species, store change)

Red-first: 19 focused tests failed on the old words before the source change; after it, the focused tests and `tsc --noEmit` pass.

| Row | New keeper words |
| --- | --- |
| 6 | Save failure: `Could not save this record. Your typed entries are still here. Open Recovery & Backups to export a backup or free space, then try again.` Photo picker: `Could not prepare "<file>" as a photo. Choose a JPG, PNG, or WebP image and try again.` |
| 7 | Load: `Could not open this photo. Try again, or close other tabs to free memory.` Caption: `Could not save the photo caption. Try again.` Primary: `Could not make this the primary photo. Try again.` Delete: `Could not delete this photo. Try again.` |
| 8 | `Could not save <animal>; your entries are still here, so check your device storage and try again.` |
| 9 | `Could not mark "<title>" done; it was not saved, so try again.` and `Could not reopen "<title>"; it was not saved, so try again.` |
| 10 | `Could not log the <species> pairing; your entries were kept, so check your device storage and try again.` and `Could not update the <species> pairing; your entries were kept, so check your device storage and try again.` |
| 11 | `Could not migrate the selected records. Check your device storage, then try again.` |
| 12 | `Not saved: another tab changed this record. Reload the page to retry.` and `Delete failed; some records may remain. Check the herd list.` |

Code commit: `7e9daef1d` (carries batch 1 and batch 2). Landed through the Merge Train as merge `bdd627891`.

### Batch 3 — rows 13–19 (photos-only restore, missing photo, export failures, empty guard, vault, exporters, file checks)

Red-first: 19 focused tests failed on the old words before the source change (all 13 focused test files failed); after it, 394 focused tests and `tsc --noEmit` pass. Boot check passes: measured 1,241,995 B, 117 B under the 1213 KiB ceiling (unchanged).

| Row | New keeper words |
| --- | --- |
| 13 | `"<file>" holds only animal photos, so it cannot replace your records. Use Merge (.JSON / .ZIP) to add its photos. Nothing in your records were changed.` The restore catch now passes the cause to `describeFailedRestore`; other restore failures keep `"<file>" could not be restored. Nothing in your records were changed. Try that file again, or pick another backup.` |
| 14 | Read warning on the restore summary: `<n> photo file(s) named in "<file>" were missing, so they were left out. Every other record was restored.` |
| 15 | Full JSON: `Could not prepare the full JSON backup. Nothing was changed; try again.` Records-only: `Could not prepare the records-only JSON backup. Nothing was changed; try again.` Complete ZIP: `Could not build the complete archive (.ZIP). Try again, or use Timestamped Backup (.JSON).` Low-memory variants: `Could not build the complete archive (.ZIP); this device or browser is older or low-memory, so use Timestamped Backup (.JSON) instead.` and the same for `the photos-only archive (.ZIP)`. SQLite catch: `Could not export the database file. Try again, or use Timestamped Backup (.JSON).` SQLite fallback: `Could not export the database file here. Use Timestamped Backup (.JSON) instead.` |
| 16 | `The backup was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.` and the archive variant `The archive was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.` The same sentence is used by `saveBackupNowAction`. |
| 17 | `Could not save this backup snapshot. Try again.` / `Could not restore this backup snapshot. Try again, or pick another backup.` / `Could not restore this local backup. Try again, or pick another backup.` |
| 18 | `Could not export <exporter name>. Try again, or use a JSON backup instead.` |
| 19 | Invalid size: `Could not read "<name>": file size is not valid. Pick the file again.` Over limit: `File "<name>" is <size>, which is over the <limit> limit for <kind>. Check that you selected the intended file.` Text table: `Text table is over the <n> MB limit and cannot be imported.` Advice for an empty file: `Pick a file that has data in it, then try again.` Advice for a text table over the limit: `Split it into smaller files, then try again.` Quoted-field and row-safety refusals keep `Open the file in a spreadsheet app and fix that row, then try again.` |

Code commit: `986a01fa1`. Landed through the Merge Train as merge `1e49733b8`.

### Batch 4 — rows 20–24 (calendar import, cold store, Google Calendar, logo, factory reset)

Red-first: 9 focused tests failed on the old words before the source change; after it, 209 focused tests and `tsc --noEmit` pass. Boot check passes with the ceiling unchanged (boot 1213 KiB).

| Row | New keeper words |
| --- | --- |
| 20 | `Nothing was written because the pairings could not be created. Try again.` |
| 21 | `Could not restore the archived herd. Check device storage, then try again.` |
| 22 | Offline keeps `No connection. Reconnect, then press Connect to try again.` Other failures: `Could not connect to Google Calendar. Allow pop-ups for this app and check your connection, then try again.` |
| 23 | `Could not use the selected logo image. Choose a JPG, PNG, or WebP image and try again.` The print preview logo upload uses the same sentence instead of raw detail. |
| 24 | Backup download: `The backup could not be downloaded, so nothing was deleted. Check that your browser allows downloads, then try again.` Wipe failure: `The app was not reset because this browser would not clear all its data. Reload this page and try again.` Other failure: `The app was not reset, and nothing else was changed. Reload this page and try again.` The alert keeps its existing `Nothing was erased by this press.` lead-in. |

Code commit: `9e2884d3c`. Landed through the Merge Train as merge `cd4cbd498`.

### Batch 5 — rows 25–26 (print preview, iOS share and export)

Red-first: 12 focused tests failed on the old words before the source change; after it, 246 focused tests and `tsc --noEmit` pass. Boot check passes with the ceiling unchanged (boot 1213 KiB).

| Row | New keeper words |
| --- | --- |
| 25 | Titles: `Could Not Share This Page`, `Could Not Save the PDF`, `Could Not Download This Page`. Details: `"<file>" was not shared. Try Save Web Page or Print.` / `Could not save "<file>" as a PDF. Try Print or Save Web Page.` / `Could not download "<file>". Free device storage or try Save PDF.` Diagnostics keep the raw internal detail for logs only. |
| 26 | Export: `Could not export "<file>" from the iOS Home Screen app. Open this page in Safari, or free device storage and try again.` Share: `Could not share "<file>" from the iOS Home Screen app. Open this page in Safari and try again.` Diagnostics keep the raw internal detail for logs only. |

Code commit: `39cf425b6`. Landed through the Merge Train as merge `9de75d811`.

### All 26 rows fixed

All 26 failing error-message rows are fixed, with the wrong control names corrected to `Settings -> Device Storage, Photos & Memory -> Compact View · 960px`. No layout or behaviour change, and the boot ceilings stay unchanged.

### Follow-up 2026-12-19 — 17 red tests on `c743c9a1d` (Bea fix job)

A full `npx vitest run` on fresh `origin/main` `c743c9a1d` failed 17 of 9,509 tests. All 17 were in the landed error-copy area:

- **15 stale assertions** in 11 test files held the old raw-detail wording instead of the new plain sentences listed above: `animalPhotoGalleryEdges` (rows 7), `crossTabLockAndReload` (row 3), `localSyncFolderHandlesArms` and `vetDocsFolderBranches` (row 19), `componentsBindingResiduals` and `printPreviewCoverage` (rows 23 and 25), `sqliteRestoreAndBootRouting`, `startupHydrationArms` and `wipedStorageFreshStart` (row 3), and `workspaceStoreFacadeResiduals` (row 1). Updated to check the new keeper sentences and to reject the raw detail.
- **One stale seam with a just-landed network change:** `passphraseAndClockSkew` put the skewed `Date` header on the HTTP 409 response. `NETWORK-GAIN-LOSS-1-N/X` (`6951816db`) records clock skew only from an accepted response, so the test now puts the skewed header on the accepted PUT 200 and still checks the 409 retry.
- **One real defect in main:** `useHubImportActions` replaced every exporter error with `Could not export <name>. Try again, or use a JSON backup instead.` This swallowed the domain exporter's own plain `Nothing to export: no litters for Rabbit yet.` sentence, so the empty-herd case was reported as a failure. The catch now keeps an `Nothing to export:` sentence and uses the generic sentence for all other errors. The existing `backupExportSurfaces` test was the red-first check.

Red check: the 17 failed before the edits. After the edits, 12 focused test files (235 tests) and `tsc --noEmit` pass.
