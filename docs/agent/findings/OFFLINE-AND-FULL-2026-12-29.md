SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Offline and near-full storage core-loop walk on the production keeper build

Build walked: production keeper build **49d2dbb5 / assets/index-CUmMoovd.js**, `builtAt`
`2026-12-29T11:09:52.144Z` (`dist/build.json`, `dev false`). The stamp sits beside every row and
applies to the numbers and words measured in that row.

## PART 1 — FOR HUMANS

I walked the core loop in the production keeper build at 1280 × 900 in Chromium (Playwright
1.66.1) on the built `dist` served at `http://127.0.0.1:3022`, with the browser's own controls:

- **Network cut:** `context.setOffline(true)` for the whole loop (`navigator.onLine` read `false`).
  A fresh Rabbit workspace was set up online, the app precache finished (Workbox controlled the
  page), then the network was cut and the app opened from cache.
- **Storage near full:** fresh Rabbit workspace, then CDP
  `Storage.overrideQuotaForOrigin` with `quotaSize = usage - 1` from
  `Storage.getUsageAndQuota(origin)` on each run (for example usage `7,705,905`, quota
  `7,705,904` B; repeat runs used `8,041,426` / `8,041,427`). `Storage.getUsageAndQuota` then
  returned `overrideActive: true` and the set quota. No app code or app setting was changed.

Both workspaces were empty-mode Rabbit workspaces, named `My Workspace`. Each was seeded online
with two animals (`Offline Buck` / `Offline Doe`, or `Storage Buck` / `Storage Doe`) so a breeding
could be logged. The core loop then opened the app, added one animal, added one Journal Note care
entry, logged one breeding, and saved backups.

### Offline walk — core loop results

| Step | Screen | What happened | Time to say anything |
| --- | --- | --- | --- |
| Open app with network cut | `/` loaded from cache, then Herd | App opened from precache; no error page | 351 ms at `/`; 394 ms at `/herd/` |
| Add an animal (`Offline Kit`, Doe) | Herd — Add Rabbit | Saved; alert `Offline Kit (No ID) saved on this device only. Not sent.`; herd went 2 → 3 animals | 186 ms |
| Add a care note (Journal Note, 2026-12-29, `Offline care check`) | Herd — animal profile — Log weight or care | Saved; alert `Journal Note saved on this device only. Not sent.`; journal showed 1 entry | 124 ms |
| Log a breeding (`Offline Buck` × `Offline Doe`, bred 2026-12-29) | Breeding Record | Saved; alert `Saved Offline Doe × Offline Buck and scheduled 6 tasks on this device only. Not sent.`; ledger showed 1 record | 115 ms |
| Save a backup (`Complete Backup (.ZIP)`) | Import/Export — System Backup | Download `pedigree-archive-2026-12-29-112131-clj5.zip`, 4,740 B; alert `Saved pedigree-archive-2026-12-29-112131-clj5.zip to your browser's Downloads folder (3 animals · 0 photo files · 4.6 KB).` | 154 ms to download |
| Save a local backup (`Save Local Backup Now`) | Import/Export — Local Backups | Saved; alert `Saved Backup Copy (3 animals, 0 photos · 2.9 KB).`; Local Backups went 4 → 5 | 191 ms |

No offline core-loop step stalled. All three records were present in the UI after the save and
still present after the network came back and the page reloaded.

### Storage near full walk — core loop results

With the quota just below current usage, opening `/` took 156 ms and showed no storage warning.
Hard-loading `/herd/`, `/breeding/` or `/import-export/` brought up the global banner
`This app's storage in this browser is full. Free some space, or export a backup first.` within
about 192 ms, before any keeper action (on Import/Export the banner has only `Dismiss`, because
the recovery controls are already on that screen).

| Step | Screen | What happened | Time to say anything |
| --- | --- | --- | --- |
| Open app | `/` then Herd / Breeding / Import-Export | App opened; storage-full banner on the Herd / Breeding / Import-Export loads; reads still worked | 156 ms open at `/`; banner 192 ms after nav |
| Add an animal (`Full House`, Doe) | Herd — Add Rabbit | Blocked. Global storage-full banner plus inline `Could not save record to browser storage — your typed entries have been kept intact. Open Recovery & Backups to export or free space, then try again.` Modal stayed open with `Full House` kept; herd stayed at 2 animals | 189 ms |
| Add a care note (`Full-storage care check`, Journal Note, 2026-12-29) | Herd — animal profile — Log weight or care | Blocked silently. Modal stayed open, entry count stayed 0, note and date stayed filled. No new alert or inline message after pressing `Save Entry`; only the global storage-full banner already on screen before the form | No message for this save (checked 4.0 s). `Save Entry` went away during the attempt and came back by 486 ms |
| Log a breeding (`Storage Buck` × `Storage Doe`, bred 2026-12-29) | Breeding Record | Blocked. Global storage-full banner plus toast `Could not log the Rabbit pairing; your entries were kept, so check your device storage and try again.` and inline `Not saved. Open the warning`; ledger stayed at 0 records; parents and date stayed in the form | 162 ms |
| Save a local backup (`Save Local Backup Now`) | Import/Export — Local Backups | Reported `Not saved. Open the warning` plus the global banner, but Local Backups count rose 3 → 4 (2 → 3 on the first run), a new `Backup Copy (Fallback)` snapshot appeared in `pedigree_rolling_backups` (`rolling-1798543694248`, 2 animals, 2,292 B), and both survived reload. After reload an alert said `Your last backup did not finish. Nothing was changed. Open Recovery & Backups and save again.`; `Last backup:` still said `No copy saved off this device yet` | 182 ms (status); reload notice seen on next load |
| Save a backup (`Complete Backup (.ZIP)`) | Import/Export — Downloadable Backups | Blocked. Toast `Could not build the complete archive (.ZIP), so use Timestamped Full Backup (.JSON) instead.` plus inline `Not saved. Open the warning` and the global banner; no download event, no file | 287 ms |
| Follow the message (`Timestamped Full Backup (.JSON)`) | Import/Export — Downloadable Backups | Worked. Download `pedigree-full-backup-2026-12-29-112939-r6fy.json`, 7,537 B, 32 top-level keys; alert `Saved pedigree-full-backup-2026-12-29-112939-r6fy.json to your browser's Downloads folder (2 animals, 0 embedded photos).` | 70 ms to download |

### The two settings at a glance

| Question | Network cut (offline) | Storage near full (network up) |
| --- | --- | --- |
| Does the app say plainly that it is offline? | At 1280 × 900, **no**: the banner `No connection. Everything you save stays on this device. Try again` exists in the DOM but is hidden (`display: none`, class `lg:hidden`); only the header chip `Offline Ready` is visible. At 390 × 844 the banner is visible (366 × 62 px). | Not applicable: the network stayed up (`navigator.onLine` true), and the app did not claim offline. |
| Does it say what happened to the save? | **Yes.** Add, care note and breeding alerts end `saved on this device only. Not sent.`; ZIP and local backup alerts say what file or Backup Copy was saved and where. | **Mostly yes, with two exceptions.** Add, breeding, ZIP and JSON name the failure or result and keep typed entries. Row 4 (care note) adds no message after `Save Entry`; row 6 (local backup) says `Not saved` / `Nothing was changed` while adding a Fallback snapshot and raising the count. |
| Does queued work arrive once the network comes back? (how I know) | **No.** After the offline loop, IndexedDB `pedigree_sync_v1.sync_outbox` held 13 rows (6 `task`, 3 `animal`, 1 `careLog`, 1 `breeding`, 2 `settings`). After `setOffline(false)` and a 4 s wait, and again after reload, the outbox was still 13 rows with the same breakdown, `sync_checkpoints` was 0, and no sync request was made (only page and `sql-wasm` requests). All records were already saved on this device and were present after reload. | No network cut, so no reconnect test applies. `sync_outbox` held only the 2 seeded `animal:__create__` rows; the failed saves added no outbox rows, `sync_checkpoints` stayed 0, and no sync destination exists in this build. |

### Numbered rows

Rows 1 and 2 are offline-walk notice/queue results. Rows 3–7 are the blocked or wrong steps in the
near-full storage walk. Stamps in the row headings apply to that row.

1. **[49d2dbb5 / assets/index-CUmMoovd.js] Open app with network cut — offline banner hidden at desktop width (notice gap). FIXED 2026-12-29.**
   **Verify (92d3d2d1 / assets/index-XKlrBaXX.js): FIXED** — banner shows at 1280 px and 390 px with the same words and place.
   Step: open the app from cache with the network cut at 1280 × 900, then move through Herd,
   Breeding Record and Import/Export.
   Screen: header on every screen at 1280 × 900; checked at 390 × 844 for comparison.
   Saw: no plain sentence says the app is offline. The banner `No connection. Everything you save
   stays on this device. Try again` is in the DOM but hidden (`display: none`, class `lg:hidden`).
   The only visible state word is the header chip `Offline Ready`. At 390 × 844 the banner is
   visible (366 × 62 px). Saves still work and say `saved on this device only. Not sent.`
   Time to say anything: 0 ms for the banner at 1280 × 900 (never shown; checked 1.5 s after load
   and on later screens); the app was usable in 351–394 ms and the `Offline Ready` chip was present.
   Carry on: **Yes** — all core-loop steps saved and were usable.
   **Fix (2026-12-29):** `src/index.css` lets this banner show at every width; the words and
   place are unchanged.

2. **[49d2dbb5 / assets/index-CUmMoovd.js] Bring network back after the offline loop — queued outbox rows stay queued (wrong result if arrival was expected).**
   Step: after the offline core loop, turn the network back on, wait 4 s, reload, and read
   IndexedDB.
   Screen: Breeding Record / Herd / Import-Export; no Sync screen is shown in the keeper build.
   Saw: no message about sending or sync. `pedigree_sync_v1.sync_outbox` stayed at 13 rows (same
   6 tasks, 3 animals, 1 care log, 1 breeding, 2 settings rows), `sync_checkpoints` stayed 0, and
   no sync request appeared in the request log. The added animal, care note and breeding were
   already local and still present after reload; no copy arrived anywhere else.
   Time to say anything: no message; unchanged after 4.0 s online and after a 2.5 s reload wait.
   Carry on: **Yes** — records are usable on this device; the app says `Not sent.` and has no
   sync destination in this build. How I know: outbox row count and breakdown before and after,
   `sync_checkpoints` count, and the request log.

3. **[49d2dbb5 / assets/index-CUmMoovd.js] Add an animal — Save Rabbit blocked by full storage (stall, clearly reported).**
   Step: Herd → Add Rabbit, name `Full House`, Doe, press `Save Rabbit` with quota just below usage.
   Screen: Herd — Add Rabbit modal.
   Saw: global banner `This app's storage in this browser is full. Free some space, or export a
   backup first.` with `Open Recovery & Backups`, plus inline alert `Could not save record to
   browser storage — your typed entries have been kept intact. Open Recovery & Backups to export
   or free space, then try again.` The modal stayed open with `Full House` typed and the herd
   stayed at 2 animals.
   Time to say anything: 189 ms after pressing `Save Rabbit`.
   Carry on: **No for this animal** (it was not added); **yes for the rest of the walk** — the
   modal could be cancelled and the existing animals used.

4. **[49d2dbb5 / assets/index-CUmMoovd.js] Add a care note — Save Entry fails with no message (stall, silent; FIXED 2026-12-29).**
   **Verify (92d3d2d1 / assets/index-XKlrBaXX.js): FIXED** — `Not saved. Open the warning` shows at 1280 px and 390 px beside `Save Entry`; entries stay 0 and the note stays filled.
   Step: Herd → `Storage Buck` → `Log weight or care`, Journal Note, date 2026-12-29, note
   `Full-storage care check`, press `Save Entry` with quota just below usage.
   Screen: Herd — animal profile — Weights & Care Journal modal.
   Saw: modal stayed open, `Weights & Care Journal` stayed at 0 entries, and the note and date
   stayed filled. `Save Entry` went away during the attempt and came back; nothing new was said in
   the modal or in an alert. The only warning was the global storage-full banner already visible
   before the form was opened. Nothing says the entry failed or was kept.
   Time to say anything: no message for this save (checked 4.0 s after the click); `Save Entry`
   was absent at 159 ms and back by 486 ms. The global banner appeared before the click (at Herd
   load, about 192 ms after navigation in a separate check).
   Carry on: **Yes** — cancel and continue; typed values stay in the fields for copying or retry.
   **Named small fix (not fixed here):** the modal already mounts `<SaveFailureNotice scope="care" />`
   (`HerdCareJournal.tsx` line 645) and the store reports `save Journal Note entry`, but the first
   rule in `saveFailureScope.ts` matches `journal` and sends that action to `'screen'`, so the
   short `Not saved. Open the warning` line never shows beside `Save Entry`. One small fix is to
   let the care-log `\bentry\b` rule win for `save ... entry` (or name the action `save care log
   entry`) so the existing failure line appears at the form.
   **Fix (2026-12-29):** `src/components/saveFailureScope.ts` now maps the care-log action
   `save <type> entry` (all eight care-log types, including `Journal Note`) to the `care` area,
   so `SaveFailureNotice` beside `Save Entry` shows the existing `Not saved. Open the warning`
   line. Nothing else in that save path changed.

5. **[49d2dbb5 / assets/index-CUmMoovd.js] Log a breeding — Log Rabbit Breeding blocked by full storage (stall, clearly reported).**
   Step: Breeding Record, Sire `Storage Buck`, Dam `Storage Doe`, bred date 2026-12-29, press
   `Log Rabbit Breeding` with quota just below usage.
   Screen: Breeding Record.
   Saw: global banner plus toast `Could not log the Rabbit pairing; your entries were kept, so
   check your device storage and try again.` and inline `Not saved. Open the warning`. The ledger
   stayed at 0 records; chosen parents and date stayed in the form.
   Time to say anything: 162 ms after the click.
   Carry on: **No for this pairing** (not logged); **yes for the rest of the walk** — entries were
   kept, and the keeper could save a backup or free space and retry.

6. **[49d2dbb5 / assets/index-CUmMoovd.js] Save Local Backup Now — “Not saved” / “Nothing was changed” but a Fallback backup is added (wrong result; FIXED 2026-12-29).**
   **Verify (92d3d2d1 / assets/index-XKlrBaXX.js): FIXED** — at 1280 px the fallback lands and the list keeps it with the saved message; at 390 px neither copy lands and the list stays unchanged under `Not saved. Open the warning` / `Nothing was changed`.
   Step: Import/Export → `Save Local Backup Now` with quota just below usage; then reload.
   Screen: Import/Export — System Backup — Local Backups.
   Saw: at the click the inline status read `Not saved. Open the warning` with the global
   storage-full banner. Yet Local Backups rose from 3 to 4 (2 to 3 on the first run) and a new
   `Backup Copy (Fallback)` appeared in the list from a new `pedigree_rolling_backups` snapshot
   (`rolling-1798543694248`, 2 animals, 2,292 B; the first run added `rolling-1798543629273`).
   After reload the count and Fallback backup were still there, an alert said `Your last backup did
   not finish. Nothing was changed. Open Recovery & Backups and save again.`, and `Last backup:`
   still read `No copy saved off this device yet`.
   Time to say anything: 182 ms (status message). The reload notice appeared on the next load.
   Carry on: **Yes** — the app stayed usable, but the message and the Local Backups list disagree
   about whether anything was saved or changed.
   **Fix (2026-12-29):** the rolling fallback is a real, restorable copy, so the list keeps it.
   When the local file copy fails but the fallback lands, `saveManualOpfsVaultBackupAction` now
   reports `Saved Backup Copy (Fallback) to browser storage. Open Recovery & Backups to see it.`,
   clears the unfinished-action mark, and shows no `Not saved` line or reload alert. If no copy
   lands, the failure report and unfinished-action alert stay as before.

7. **[49d2dbb5 / assets/index-CUmMoovd.js] Complete Backup (.ZIP) — archive fails by full storage, JSON works (stall, workaround given and proven).**
   Step: Import/Export → `Complete Backup (.ZIP)` with quota just below usage; then follow the
   message and press `Timestamped Full Backup (.JSON)`.
   Screen: Import/Export — System Backup — Downloadable Backups.
   Saw: no download; toast `Could not build the complete archive (.ZIP), so use Timestamped Full
   Backup (.JSON) instead.` plus inline `Not saved. Open the warning` and the global banner.
   Following that message, JSON produced `pedigree-full-backup-2026-12-29-112939-r6fy.json`
   (7,537 B, valid JSON, 32 top-level keys) with alert `Saved
   pedigree-full-backup-2026-12-29-112939-r6fy.json to your browser's Downloads folder (2 animals,
   0 embedded photos).`
   Time to say anything: ZIP failure 287 ms; JSON download 70 ms.
   Carry on: **Yes** — the suggested JSON backup worked and gave a valid file.

The walk itself changed no app code. A later message-fix pass (2026-12-29) fixed rows 1, 4 and
6: the offline banner now shows at every width, the care-note save failure now shows the existing
short line, and the local-backup fallback result now matches the Local Backups list. Rows 2, 3
and 5 were left alone: row 2 is queued work for a separate sync question; rows 3 and 5 already
report the blocked save plainly. Row 7 was left alone because its message and JSON workaround
already work. No new automated test was added.

### Limits

- One browser engine (Chromium headless 1260), at 1280 × 900, with one extra 390 × 844 check for
  the offline banner. Phone touch, Safari and Firefox were not walked.
- The quota was forced with CDP's origin quota override, per the browser's own storage control,
  not by filling a real disk. `navigator.storage.estimate()` did not show the override; the
  active quota was read with `Storage.getUsageAndQuota` (`overrideActive: true`).
- The offline walk used a previously opened workspace whose precache was ready. A first-ever cold
  visit with no cache was not tested here.
- Backups were checked by download size and JSON/ZIP validity only; a restore was not run in this
  walk. Photos were not seeded. The offline ZIP had 4 entries and passed `zipfile.testzip()`; the
  JSON had 32 top-level keys and parsed.

## PART 2 — FOR AI / DEVELOPERS

### Walk method

- Base: `origin/main` at `49d2dbb57`; `npm run build` produced `dist/build.json` with
  `commit` `49d2dbb5`, entry `assets/index-CUmMoovd.js`, `builtAt` `2026-12-29T11:09:52.144Z`,
  `appVersion` `0.1.0-alpha.4`, `dev false`.
- Served `dist` at `http://127.0.0.1:3022/` (static HTTP). Drove Chromium headless 1260 through
  Playwright 1.66.1 with persistent profiles: `/tmp/pw-seed` for the offline walk, `/tmp/pw-full`
  for the storage-near-full walk. Viewport 1280 × 900; one 390 × 844 check for the offline banner.
- Offline state: `context.setOffline(true)` (Playwright network emulation; `navigator.onLine`
  false). The workspace was seeded online and the Workbox precache was ready (`caches` held
  `pedigree-manual-offline` and `workbox-precache-v2-http://127.0.0.1:3022/`).
- Quota state: `Storage.getUsageAndQuota({origin})` gave the live usage; then
  `Storage.overrideQuotaForOrigin({origin, quotaSize: usage - 1})`; `Storage.getUsageAndQuota`
  was read again and showed `overrideActive: true` with the forced quota. This was repeated in
  every script because the override lives only for that CDP session. No app setting or code was
  changed. `navigator.storage.estimate()` did not reflect the override.
- Workspaces: fresh empty-mode Rabbit workspace (`My Workspace`), two animals seeded online so a
  breeding can be logged (`Offline Buck` / `Offline Doe`; `Storage Buck` / `Storage Doe`). No
  sample herd, photos or memos.
- Outbox read through IndexedDB `pedigree_sync_v1`, store `sync_outbox` (and `sync_checkpoints`).
  Offline after the loop: 13 rows (`task:__create__` 6, `animal:__create__` 3,
  `careLog:__create__` 1, `breeding:__create__` 1, `settings:lastBackupMeta` 1,
  `settings:backupReminderSnoozedUntilMs` 1). After reconnect and after reload: still 13 rows,
  same breakdown, checkpoints 0. Full-walk outbox: only the 2 seeded `animal:__create__` rows.

### Source anchors

- Offline header chip and banner: `src/App.tsx` lines 870-888 (`Offline Ready`, wrapper class
  `hidden lg:inline-flex`, so desktop only) and lines 1011-1037 (`!isOnline` banner wrapper class
  `lg:hidden`, so below the `lg` breakpoint only; words `No connection. Everything you save stays
  on this device.`, `Try again`). The two halves never show together at 1280 px.
- Offline save truth: `src/app/localSaveNotice.ts` (`localSaveNotice`, `on this device only. Not
  sent.`); care log calls it in `src/components/herd/HerdCareJournal.tsx` / `useCareLogActions.ts`.
- Storage-full banner sentence: `src/storage/storageProtection/fullState.ts` line 31. Add-animal
  inline failure: `src/components/animalEditor/animalEditorSaveHandlers.ts` line 159.
- Care-log failure path: `src/hooks/workspaceStore/useCareLogActions.ts` lines 194 and 280
  (`reportPersistenceFailure(\`save ${draft.type} entry\`, err)`);
  `src/components/herd/HerdCareJournal.tsx` line 638 (`Save Entry`) and line 645
  (`<SaveFailureNotice scope="care" />`). Scope mismatch: `src/components/saveFailureScope.ts`
  line 34 matches `/...|journal|.../` to `'screen'` before the `\bentry\b` → `'care'` rule at
  line 49, so the action `save Journal Note entry` is not in the `care` scope. This is the row 4
  small fix.
- Breeding failure: `src/components/breeding/PairingLoggerSection.tsx` lines 248-249
  (`Could not log the ${speciesProfile.name} pairing; your entries were kept...`).
- Local backup button and list: `src/components/UnifiedBackupVaultPanel.tsx` line 698
  (`Save Local Backup Now`), line 314 (`totalEntries = shownOpfsBackups.length +
  rollingBackups.length`), line 908 (`rollingBackups.map`), line 101
  (`ROLLING_BACKUP_KIND_LABEL = 'Backup Copy (Fallback)'`); rolling store
  `src/storage/storageProtection/rollingBackups.ts` (IndexedDB `pedigree_rolling_backups`).
- Interrupted-backup alert: `src/domain/interruptedActionNotice.ts` line 20 (`Your last backup did
  not finish. Nothing was changed. Open Recovery & Backups and save again.`).
- ZIP failure chart: `src/components/hub/hubBackupArchiveActions.ts` lines 147-148 (`Could not
  build the complete archive (.ZIP), so use Timestamped Full Backup (.JSON) instead.`). JSON
  fallback: `src/components/hub/hubBackupJsonActions.ts`.
- Short save line: `src/components/SaveFailureNotice.tsx` (`Not saved. Open the warning`).
  Observed on breeding, local backup and ZIP failure; absent on the care note (row 4).

### Next job this revealed

Row 4 is one small fix: align the care-log action label with `saveFailureScopeFor` (or pass the
right scope) so the existing `Not saved. Open the warning` line appears beside `Save Entry` when a
care note fails to save. Rows 3, 5 and 7 already give a clear failure message and next step. Row 6
needs a look at why a fallback snapshot is written while the manual Backup Copy is reported
`Not saved` and the reload notice says `Nothing was changed`. Both row 4 and row 6 were fixed in
the 2026-12-29 message-fix pass recorded in those rows.
