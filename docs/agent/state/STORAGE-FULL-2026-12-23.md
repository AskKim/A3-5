SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Full-storage walk — Add Rabbit, Save a backup, photo fail and retry (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23

**Job:** look job, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` shape 31: "Fill the disk to the edge, then add a record. Done when the app says what happened, keeps what it had, and gives a way out." No work order opened; no plan claimed. Docs only: no app source, test, gate, ceiling, prompt, `AGENTS.md` or `AskKim/Pedigree` change. No fix built in this look job.

**Base walked:** fresh `AskKim/A3-5` `origin/main` `c47abe170` (branch `freebuff/34633767ad918e1ce28feee4`). Docs were merged forward to the then-current `origin/main` `452db35e3` before landing, which carries only later docs and registry commits; the walks ran on `c47abe170` only.

**Keeper build:** `npm run build` on `c47abe170`, base `/`; `dist/build.json` = `{"entry":"assets/index-D95OGn6T.js","appVersion":"0.1.0-alpha.4","builtAt":"2026-12-23T09:48:19.503Z","commit":"c47abe17","dev":false}`. PWA precache 126 entries / 4,766,559 B = 4,654.84 KiB (`verify:chunks` prints `precache 126 entries / 4655 KiB`, 107 chunks, 610 static edges, boot 21 chunks / 1,195 KiB).

**Browser and server:** Playwright headless Chromium build 1255 (`159.0.8154.6`), one fresh persistent profile copy per run, viewport 1280 × 900, service workers allowed; loopback static server on `127.0.0.1:3019` serving `dist/` (with `Cache-Control: no-store` for `sw.js`, `version.json`, `status.json`, `build.json`). Not a phone or installed PWA.

**Known herd in every fresh profile:** `Storage Full Farm`, Rabbit, onboarding finished with the empty workspace (no sample herd); three rabbits added through `Add Rabbit` — `Amber` (1 optimized photo), `Bramble` (no photo), `Cedar` (1 optimized photo): Herd `Active (3)`, 3 animals, 2 stored photos (2.2 KB each). Baseline browser profile before each run: `navigator.storage.estimate()` usage 8,095,818–8,095,819 B, quota 10,745,514,058 B; OPFS `/db/pedigree_master.sqlite` 323,584 B; OPFS `/backups` holds one scheduled monthly ZIP `monthly-2026-12-202612230951138-d4703a.vault.zip` 6,117 B and `vault-index.json` 593 B (one monthly entry, 1 animal, 1 photo); Hub `Local Backups` 3 Backup Copies = `1 saved locally · 2 rolling`; IndexedDB `pedigree_rolling_backups` store `snapshots` count 1.

**Fill method (browser profile only, never host disk):** CDP `Storage.overrideQuotaForOrigin` on `http://127.0.0.1:3019` set the origin quota just above current usage. Runs 1 and 2 set it to `usage + 1,000 B` (Run 1: 8,096,818 B; Run 2: 8,096,819 B) and the next database write failed with quota refusal. Run 3 set it to `usage + 1,500,000 B` (9,595,819 B) and then wrote a 1,400,000 B OPFS filler file `filler.bin` at the OPFS root, leaving about 100 KB of headroom (usage after filler 9,495,985 B); the photo save failed. `navigator.storage.estimate()` did not show the CDP override (it kept reporting the 10.7 GB normal quota), so its quota/free readout is not proof of writable space.

## PART 1 — FOR HUMANS

**Done-when verdict (shape 31): NOT MET as a whole.** Run 1 (`Add Rabbit`) and Run 3 (photo fail, free space, retry) meet shape 31: the app says what happened, keeps what it had, gives a working way out, and the retry succeeds after freeing space. Run 2 (`Save a backup`) does **not** meet it: the manual local Backup Copy write failed at full storage and the app did not say the save failed. It showed a success toast blaming unavailable local file storage and offered no way out; the rolling fallback copy was saved and the local backup was not.

### Settled

- `STORAGE-FULL-BACKUP-SILENT-1` is fixed on main. Fixed in commit `b9d9060d3d`; merged by `d8c8cd3bc6` on 2026-12-23.
- A refused or missing manual OPFS Backup Copy now reports a save failure, so the keeper sees the full-storage banner and no success message. A later successful backup or database write clears the full-storage marker. The success messages are unchanged.

### Run 1 — fill storage, then `Add Rabbit` and save

| Step | What happened | What the keeper sees |
| --- | --- | --- |
| Before | Fresh profile copy; known herd `Active (3)`, 3 animals, 2 photos; OPFS DB 323,584 B; `/backups` one monthly ZIP 6,117 B and `vault-index.json` 593 B; Hub 3 Backup Copies. Quota set to usage + 1,000 B (8,096,818 B). | Normal Herd screen; no full-storage banner yet. |
| Add Rabbit | Opened `Add Rabbit`, typed `Dune` into `Animal Name *`, pressed `Save Rabbit`. | Save starts briefly as `Saving Rabbit...`; the dialog stays open. |
| Failure | At 608 ms in the measured run (334 ms in the first pass) the save was refused by quota. | Dialog stays open with `Dune` still in `Animal Name *`. Dialog alert: `Could not save record to browser storage — your typed entries have been kept intact. Open Recovery & Backups to export or free space, then try again.` Button: `Open Recovery & Backups`. Top banner: `This app's storage in this browser is full. Free some space, or export a backup first.` with `Open Recovery & Backups` and `Dismiss`. |
| Spinner check | Waited 3 s after the alert. | The Save button returned to `Save Rabbit`, `disabled: false`, `aria-busy="false"`; no endless spinner. |
| Record kept? | `Dune` is not in the herd; Herd stayed `Active (3)` / `3 animals`; photos stayed 2; OPFS `/db/pedigree_master.sqlite` stayed 323,584 B; `/backups` and `vault-index.json` unchanged. Only `localStorage.sf = "1"` was added. | The typed name stayed in the open dialog; no new animal appears. 0 page errors, 0 console errors. |
| Way out | Pressed `Open Recovery & Backups` inside the dialog. | The dialog closed and the app opened `/import-export/` (`Import/Export`, `System Backup`); the full-storage banner stayed at the top with `Dismiss`. The top banner's own `Open Recovery & Backups` is behind the modal and not clickable while the dialog is open; the dialog's button works. |

**Run 1 verdict: MET.** The app named the full storage, kept the typed entries and the existing herd, did not hang, and the way out opened Recovery & Backups.

### Run 2 — fill storage, then `Save a backup`

| Step | What happened | What the keeper sees |
| --- | --- | --- |
| Before | Fresh profile copy; same known herd `Active (3)`, 2 photos; OPFS DB 323,584 B; `/backups` one monthly ZIP 6,117 B and `vault-index.json` 593 B; Hub 3 Backup Copies (`1 saved locally · 2 rolling`); IndexedDB `pedigree_rolling_backups.snapshots` count 1. Quota set to usage + 1,000 B (8,096,819 B). | Herd top banner: `No copy saved off this device yet` with `Save a backup`, `Open Backups`, `Remind me in 24 hours`. |
| Save a backup | Pressed `Save a backup` in the Herd top backup banner (the button reads `Saving...` while working). | No dialog. |
| Result | At about 409 ms a status toast appeared. | Exact status words: `Saved Backup Copy to rolling browser storage (local file storage is unavailable in this browser).` with `Dismiss`. No error alert, no full-storage banner, no `Not saved. Open the warning` line. |
| Spinner check | Sampled for 6 s and again after 9 s. | No spinner or button stayed stuck; the toast cleared itself by about 5,282 ms (the top backup banner was gone because a backup was recorded). No endless spinner. |
| What was saved? | OPFS `/backups` got **no** new manual file: still only the monthly ZIP 6,117 B and `vault-index.json` 593 B with one monthly entry. `/db/pedigree_master.sqlite` stayed 323,584 B. IndexedDB `pedigree_rolling_backups.snapshots` went 1 → 2 (one rolling fallback copy added). `localStorage` gained `pedigree.lastBackupMeta.v1` = `{"exportedAtIso":"2026-12-23T09:53:23.071Z","format":"json","fileName":"rolling-local-snapshot","contentFingerprint":"e20f8e85b0861019"}` and `sf = "1"`. | The local Backup Copy did not save; one rolling fallback copy did. The toast says local file storage is unavailable even though OPFS is supported here and `/backups` exists; the real refusal was the storage quota. |
| Record kept? | Herd stayed `Active (3)`, 3 animals, 2 photos; DB image unchanged. | No animal or photo was lost. |
| Reload / counts | Relaunched the same profile. `/herd/` showed the full-storage banner (`This app's storage in this browser is full. Free some space, or export a backup first.` + `Open Recovery & Backups`, `Dismiss`) from the persisted `sf = "1"` marker even though the CDP quota override was gone on relaunch. Hub `Local Backups` read `4 Backup Copies` = `1 saved locally · 3 rolling` with `Backup Copy (Fallback)` rows; no new manual Backup Copy. | The full-storage sentence appears only after relaunch, not when the backup failed. |
| Way out | At the moment of the failure: none offered — no error alert, no full-storage banner, no Recovery button; the normal top navigation was still usable and `Import/Export` opened the Hub manually. | No way out tied to the failure; the success-looking toast disappears on its own. 0 page errors, 0 console errors. |

**Run 2 verdict: NOT MET (silent partial failure).** The app did not say the local/manual Backup Copy failed, gave a false reason (`local file storage is unavailable`), offered no way out, and still recorded a backup and cleared the backup reminder. A rolling fallback Backup Copy did save and no records were lost. This is the worst kind of result in this look job: a save target failed without an error message or way out.

### Run 3 — fill until a photo save fails, free a little space, retry

| Step | What happened | What the keeper sees |
| --- | --- | --- |
| Before | Fresh profile copy; same known herd `Active (3)`, 2 photos; Amber page shows `Animal Photos (1)`, `Stored footprint: 2.2 KB · Saved 54% (from 4.9 KB)`. Quota set to usage + 1,500,000 B (9,595,819 B), then OPFS root filler `filler.bin` 1,400,000 B written (browser usage 9,495,985 B, about 100 KB headroom). | `+ Add Photos` available on Amber. |
| Photo save | Uploaded `Dune.png` (same 192 × 192 PNG source, 4.9 KB → 2.2 KB optimized) to Amber's photo input. | Optimization finishes quickly; then the save fails. |
| Failure | At 336 ms the save was refused by quota. | Gallery alert: `The database could not be written to /db (The operation failed because it would cause the application to exceed its storage quota.). Your last saved records are unchanged.` Short line near photos: `Not saved. Open the warning` with button `Open the warning`. Top banner: `This app's storage in this browser is full. Free some space, or export a backup first.` with `Open Recovery & Backups` and `Dismiss`. |
| Spinner check | Waited 3 s after the alert. | `+ Add Photos` returned, enabled; no optimization text or spinner left. No endless spinner. |
| Record kept? | Amber stayed `Animal Photos (1)`, stored footprint 2.2 KB; total stored photos stayed 2; OPFS `/db/pedigree_master.sqlite` stayed 323,584 B; `filler.bin` stayed 1,400,000 B. | The failed photo is not in the gallery; the existing photo and records are untouched. 0 page errors, 0 console errors. |
| Way out | Pressed `Open Recovery & Backups` in the top full-storage banner. | Opened `/import-export/`; Hub showed `All Records 3 animals · 0 breedings`, `Stored Photos 2 photos · 4.5 KB`; full-storage banner stayed at the top with `Dismiss`. |
| Free space and retry | Returned to `/herd/`, opened Amber, removed the OPFS filler file `filler.bin` (1,400,000 B freed; browser usage 8,209,681 B), and uploaded the same `Dune.png` again. | At 288 ms: status `Added 1 photo to Amber (4.9 KB → 2.2 KB · saved 54%).` |
| After retry | Amber shows `Animal Photos (2)`, stored footprint `4.5 KB · Saved 54% (from 9.7 KB)`; total stored photos 3; OPFS `/db/pedigree_master.sqlite` grew 323,584 → 335,872 B. | All alerts cleared; no full-storage banner; no errors. |

**Run 3 verdict: MET.** The failed photo save is announced (though the message includes the technical `/db` path), the existing record and photo stay intact, the way out opens Recovery & Backups, and freeing the filler then retrying the same photo succeeds.

### Exact message words seen

| Run | Surface | Exact words |
| --- | --- | --- |
| 1, 3 | Top full-storage banner | `This app's storage in this browser is full. Free some space, or export a backup first.` with buttons `Open Recovery & Backups` and `Dismiss`. |
| 1 | Add Rabbit dialog alert | `Could not save record to browser storage — your typed entries have been kept intact. Open Recovery & Backups to export or free space, then try again.` with button `Open Recovery & Backups`. |
| 1, 3 | Short line by save control | `Not saved. Open the warning` with button `Open the warning`. |
| 1 | Save button while submitting | `Saving Rabbit...` (returns to `Save Rabbit` by 3 s). |
| 2 | Status toast after `Save a backup` | `Saved Backup Copy to rolling browser storage (local file storage is unavailable in this browser).` with `Dismiss`. |
| 3 | Photo gallery alert | `The database could not be written to /db (The operation failed because it would cause the application to exceed its storage quota.). Your last saved records are unchanged.` |
| 3 | Status after free and retry | `Added 1 photo to Amber (4.9 KB → 2.2 KB · saved 54%).` |

### Counts before and after

| Run | Before | After refused / failed save | After recovery |
| --- | --- | --- | --- |
| 1 `Add Rabbit` | Herd `Active (3)`, 3 animals, 2 photos; OPFS DB 323,584 B; `/backups` 1 monthly 6,117 B; `vault-index.json` 593 B (1 entry); Hub 3 Backup Copies | No new animal; dialog keeps `Dune`; Herd `Active (3)`, 3 animals, 2 photos; OPFS DB 323,584 B; `/backups` unchanged; `sf=1` marker added | Way out opened `/import-export/`; banner stayed with `Dismiss` |
| 2 `Save a backup` | Herd `Active (3)`, 3 animals, 2 photos; OPFS DB 323,584 B; `/backups` 1 monthly 6,117 B; `vault-index.json` 593 B (1 entry); Hub 3 Backup Copies (`1 saved locally · 2 rolling`); IDB rolling snapshots 1 | Herd 3 animals, 2 photos; OPFS DB 323,584 B; `/backups` still 1 monthly, `vault-index.json` 593 B (no manual file); IDB rolling snapshots 1 → 2; `lastBackupMeta` written (`rolling-local-snapshot`); `sf=1` marker added | Relaunch: Herd showed stale full banner; Hub 4 Backup Copies (`1 saved locally · 3 rolling`), still no manual local Backup Copy |
| 3 Photo fail and retry | Amber `Animal Photos (1)`, 2.2 KB; total 2 photos; OPFS DB 323,584 B; filler 1,400,000 B; usage 9,495,985 B | Amber `Animal Photos (1)`, 2.2 KB; total 2 photos; OPFS DB 323,584 B; filler still 1,400,000 B; banner + short line + gallery alert | Removed filler (usage 8,209,681 B); retry succeeded: Amber `Animal Photos (2)`, 4.5 KB; total 3 photos; OPFS DB 335,872 B |

### What the keeper should check

- Run 2: the `Save a backup` path should tell the keeper when the local Backup Copy fails at full storage, instead of saying `local file storage is unavailable in this browser`, and should give the same full-storage banner / `Open Recovery & Backups` way out as Runs 1 and 3. This note records the finding; no code was changed here.
- Run 3: the gallery error is clear about keeping records, but exposes `/db` and the raw browser quota sentence; worth plain wording in a later work order.
- The top banner's `Open Recovery & Backups` is behind an open modal; the dialog's own button is the working one.

## PART 2 — FOR AI / DEVELOPERS

### Shape and verdict

- Shape 31 (`AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): "Fill the disk to the edge, then add a record. Done when the app says what happened, keeps what it had, and gives a way out."
- Overall verdict: **NOT MET** on the three-run requirement:
  - Run 1 `Add Rabbit`: **MET**. Quota refusal at 608 ms; dialog alert and top banner; typed `Dune` kept; Herd `Active (3)` / 3 animals / 2 photos; no hang; `Open Recovery & Backups` in dialog opens `/import-export/`.
  - Run 2 `Save a backup`: **NOT MET** — silent partial failure. `saveManualOpfsVaultBackupAction` treated the rejected OPFS backup as a missing-metadata fallback (`meta = null`), wrote `rolling-local-snapshot` to `lastBackupMeta`, and called `notify('Saved Backup Copy to rolling browser storage (local file storage is unavailable in this browser).')`. No `reportPersistenceFailure`, no error alert, no full-storage banner, no way out. OPFS `/backups` unchanged; rolling snapshots 1 → 2; `sf=1` marker persisted and produced the full-storage banner only after relaunch on `/herd/`.
  - Run 3 photo fail / free / retry: **MET**. Quota refusal at 336 ms; gallery alert and top banner; Amber `Animal Photos (1)` stayed; way out opens `/import-export/`; deleting OPFS `filler.bin` freed 1,400,000 B; retry saved at 288 ms with `Added 1 photo to Amber (4.9 KB → 2.2 KB · saved 54%).`, Amber `Animal Photos (2)`, total photos 3, OPFS DB 323,584 → 335,872 B.
- Defect name for the open finding (no fix in this look job): `STORAGE-FULL-BACKUP-SILENT-1`.

### Method

1. Fresh checkout at `origin/main` `c47abe170`; `npm run build` gave keeper build `assets/index-D95OGn6T.js`, `build.json` above, precache 126 entries / 4,654.84 KiB. The walk ran on this build, served from `dist/` by a loopback static server on `127.0.0.1:3019`.
2. Seeded one persistent Chromium profile at `/tmp/sf-profile`: onboarding `Storage Full Farm` → `Continue` → `Continue` → `empty` → `Finish setup`; `/herd/`; three `Add Rabbit` saves with photos from `public/pedigree-192x192.png` on Amber and Cedar (`Amber saved with 1 optimized photo(s).`, `Bramble (No ID) saved.`, `Cedar saved with 1 optimized photo(s).`). Closed the context; copied the profile directory as a fresh profile per run and removed `SingletonLock`/`SingletonCookie`/`SingletonSocket` from the copy.
3. Opened `/herd/` in a persistent context per run (`serviceWorkers: 'allow'`, 1280 × 900), read `navigator.storage.estimate()`, OPFS file list, `vault-index.json`, localStorage keys and IndexedDB store counts.
4. Quota fill: created a CDP session with `context.newCDPSession(page)` and sent `Storage.overrideQuotaForOrigin {origin: 'http://127.0.0.1:3019', quotaSize: usage + 1000}` for Runs 1 and 2. For Run 3 sent `quotaSize: usage + 1500000`, then wrote `/filler.bin` 1,400,000 B through `navigator.storage.getDirectory()` / `getFileHandle('filler.bin', {create:true})` / `createWritable()`; verified file size and usage. No host disk fill, no app source hook, no fake in-app quota stub.
5. Run 1: `Add Rabbit` → `fill('Dune')` in `Animal Name *` → `Save Rabbit`; polled until an alert appeared; waited 3 s; read `role="alert"` texts, dialog button states, name value, body lines, `estimate()`, OPFS and localStorage; clicked the dialog's `Open Recovery & Backups` (not the covered banner button) and read URL/body.
6. Run 2: clicked the Herd top-banner `Save a backup` button; sampled status/alerts/buttons every 250 ms for 6 s and once more at 9 s; read OPFS files (including `vault-index.json` text), localStorage and IDB counts; relaunched a copy of that profile to inspect `/herd/` and `/import-export/` after quota override was gone.
7. Run 3: opened Amber (`button` name matching `Amber` on `/herd/`), set `input[type=file]` to a `Dune.png` buffer (same 192 × 192 PNG bytes, name `Dune.png`) to trigger the real photo upload path; polled `role="alert"`; waited 3 s; read alerts/buttons/photo counts/OPFS; clicked top-banner `Open Recovery & Backups`; navigated back to `/herd/`, opened Amber, removed `filler.bin` through OPFS root `removeEntry('filler.bin')`, checked usage, uploaded the same `Dune.png` again; waited for status and read counts/OPFS/alerts.
8. Page/console errors were collected per run (`pageerror` and `console.error`); all three runs had 0 errors.

### Measurements (browser-reported and OPFS)

- Baseline estimate before each run: usage 8,095,818–8,095,819 B, quota 10,745,514,058 B; after Run 1 failure: usage 8,101,272 B, quota displayed 10,745,519,512 B (estimate ignored the override); after Run 2: usage 8,118,366 B; Run 3 before filler: 8,095,819 B, override 9,595,819 B; after 1,400,000 B filler: usage 9,495,985 B, quota displayed 10,746,914,225 B; after removing filler: usage 8,209,681 B; after success: usage 8,324,144 B.
- Run 1 timestamps: alert detected at 608 ms after pressing `Save Rabbit` (first pass 334 ms); 3 s after alert, button `Save Rabbit`, `aria-busy="false"`; `Open Recovery & Backups` opened `/import-export/`, dialog count 0, and the captured banner alert on the hub was `This app's storage in this browser is full. Free some space, or export a backup first.\nDismiss` (`Open Recovery & Backups` is hidden on the hub route; `Dismiss` remains).
- Run 2 timestamps and counts: status toast at 409 ms; toast gone by 5,282 ms; sampled through 9,043 ms; OPFS `/backups` unchanged (monthly ZIP 6,117 B; `vault-index.json` 593 B; no manual file); `/db/pedigree_master.sqlite` 323,584 B; IDB `pedigree_rolling_backups.snapshots` 1 → 2; `pedigree_sync_v1.sync_outbox` 3; localStorage `pedigree.lastBackupMeta.v1` as quoted above, `sf="1"`.
- Run 3 timestamps and counts: alert at 336 ms; 3 s later `+ Add Photos` enabled and no optimizing spinner; gallery alert exact words quoted above; top banner + `Not saved. Open the warning`; OPFS `/db/pedigree_master.sqlite` 323,584 B before/after failure, 335,872 B after success; retry status at 288 ms: `Added 1 photo to Amber (4.9 KB → 2.2 KB · saved 54%).`; Amber `Animal Photos (1)` → `(2)`; stored footprint 2.2 KB → 4.5 KB; total photos 2 → 3.
- Note on estimate: `navigator.storage.estimate()` ignored the CDP quota override in all runs (kept reporting ~10.7 GB quota); only actual writes showed the refusal. Same family as earlier `STORAGE-FULL-ESTIMATE-MISMATCH-1`, not re-opened here.

### Code paths behind the observed behaviour

- Add Rabbit save failure: `src/components/AnimalEditorModal.tsx:1073-1082` maps a null save result to `Could not save record to browser storage — your typed entries have been kept intact. Open Recovery & Backups to export or free space, then try again.`; button rendered at `:1951-1968`; `useAnimalsCrud.ts:348` calls `reportPersistenceFailure('save ' + animal.name, err)`; `useWorkspaceStore.ts:359-404` detects quota error, calls `writeStorageFullKnown()` and sets `STORAGE_FULL_BANNER_MESSAGE` (`src/storage/storageProtection.ts:45-47`); banner and buttons at `src/App.tsx:892-930`; short line at `src/components/SaveFailureNotice.tsx:39-57`.
- Photo save failure: `src/hooks/workspaceStore/usePhotoMutations.ts:139` reports `save photo(s) for <animal>`; `AnimalPhotoGallery.tsx:398-409` shows the thrown error message at the gallery alert; `src/storage/databaseStore.ts:373` builds `The database could not be written to /db (...). Your last saved records are unchanged.`; short line `SaveFailureNotice` scope `photos` at `AnimalPhotoGallery.tsx:560`.
- Backup partial failure: `saveManualOpfsVaultBackupAction` (`src/hooks/workspaceStore/useOpfsVaultActions.ts:110-150`) runs `Promise.allSettled([saveRollingSnapshotBackup, saveOpfsVaultBackup, mirrorToNativeVault])`; line 128 takes `meta = opfsRes.status === 'fulfilled' ? opfsRes.value : null`, so a rejected OPFS backup becomes `null`; lines 143-147 record `'rolling-local-snapshot'` and call `notify` with `Saved Backup Copy to rolling browser storage (local file storage is unavailable in this browser).`; there is no `reportPersistenceFailure` call on this fallback path (only the outer catch at `:152-155`, not reached because `allSettled` resolved). The plain `notify` does not run `localSaveNotice`'s `clearStorageFullKnown`, which matches the observed persisted `sf="1"` marker and stale banner after relaunch.
- Precache/budget on the walked build: `verify:chunks` PASS — 107 chunks, 610 static edges, precache 126 entries / 4655 KiB; largest code chunk 370 KiB (`index-D95OGn6T.js`), boot 21 chunks / 1195 KiB.

### Smallest fix suggested (not built here)

- In `saveManualOpfsVaultBackupAction`, when `opfsRes.status === 'rejected'` and the error is a quota error (`isQuotaExceededError`), report it through `deps.reportPersistenceFailure('save backup snapshot', opfsRes.reason)` (or set the full-storage banner through the same path) while still keeping the rolling fallback copy, so the keeper sees the full-storage sentence and `Open Recovery & Backups` instead of the misleading `local file storage is unavailable` toast. A focused test can reject `saveOpfsVaultBackup` with `QuotaExceededError` and assert the full banner/notice while the rolling backup is still recorded. No work order was opened and no code was changed in this look job.

### Limits

- Desktop headless Chromium 159 (Playwright build 1255) at 1280 × 900 only; not a phone, installed PWA, Firefox, Safari or WebView. Service workers were allowed; no network cut was part of this job.
- The full disk was simulated with CDP `Storage.overrideQuotaForOrigin` (usage + 1,000 B in Runs 1–2; usage + 1,500,000 B plus an OPFS filler in Run 3), not by filling the host disk. The exact browser quota figure in `estimate()` did not reflect the override; write failures were real `QuotaExceededError` refusals.
- Run 2 walked only the Herd top-banner `Save a backup` action. Complete Backup (.ZIP), Timestamped Full Backup (.JSON), Database Only (.JSON), Herd (.CSV), Photos Folder Backup and Download Database from the Hub were not walked under full storage.
- Run 3 freed space by deleting the OPFS filler file through browser page code, then retried the same upload; no app UI delete-backup/delete-photo flow was used as the space-freeing step. The way out was tested before freeing space.
- Only one desktop viewport; the 390 × 844 phone layout, installed PWA storage behavior and other browsers are unverified. Build `c47abe170` was walked once per run; the docs landing commit may sit on later docs/registry-only commits.

### Checks and landing

Docs-only change: this page, its rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`, plus one `chats` wire entry. No plan was opened, so nothing for the staging assistant to close. `npm run verify:gates`, `npm run verify:landing-tree`, `npm run verify:wire`, `npm run verify:wire-index`, and `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` are the checks for the landing tree; no app source, test, gate, ceiling, prompt, `AGENTS.md` or `AskKim/Pedigree` file changed. Scratch profiles, filler file, server and `/tmp` scripts were removed after the walks.
