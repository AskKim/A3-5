SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Update during save — idle shape 39 walk (2026-12-23)

**Job:** look job, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` shape 39: "An app update arriving during a save. Done when nothing is lost and no update lands mid-write." No work order opened; no plan claimed.
**Base:** fresh `AskKim/A3-5` `origin/main` `4b2a2d0b9` (branch `freebuff/34633767ad918e1ce28feee4`). This tip contains the guard fix merge `6322e483c` (`705b3d570`) and docs merge `4b2a2d0b9`. Docs only: no app source, test, gate, ceiling, prompt, `AGENTS.md` or `AskKim/Pedigree` change. No fix built in this repeat job.
**Keeper build A:** fresh `origin/main` `4b2a2d0b9`, base `/`, keeper build; `npm run build` on `4b2a2d0b9` — `dist/build.json` `entry: assets/index-C-sfwRxr.js`, `appVersion: 0.1.0-alpha.4`, `builtAt: 2026-12-23T08:19:04.716Z`, `commit: 4b2a2d0b`, `dev: false`; PWA precache 126 entries / 4652.95 KiB.
**Marker build B:** same tree with `Welcome to The Free Pedigree Project` changed to `Welcome to The Free Pedigree Project (second build)` at `src/components/GettingStartedScreen.tsx:369`, built in `/tmp` from `git archive HEAD` — `entry: assets/index-CaHRhgMP.js`, `appVersion: 0.1.0-alpha.4`, `builtAt: 2026-12-23T08:19:38.600Z`, `commit: unknown`, `dev: false`; PWA precache 126 entries / 4652.98 KiB. Same backup schema (6) and SQLite schema; no upgrade-gate block.
**Browser and server:** headless Chromium (Playwright build 1255), fresh browser context per run, viewport 1280 × 900; loopback static server on `127.0.0.1:3017` with an active-build switch (`a`/`b`) and request log; service workers allowed. Not a phone or installed PWA.
**Workspace:** fresh profile per run; onboarding `Update Walk Farm`, Rabbit, empty workspace; then three rabbits added through `Add Rabbit` with one optimized photo each: `Amber`, `Bramble`, `Cedar` (3 animals, 3 photos; saved toasts `Amber saved with 1 optimized photo(s).`, `Bramble (No ID) saved.`, `Cedar saved with 1 optimized photo(s).`). Service worker active `activated`, precache 126 entries, entry `index-C-sfwRxr.js`.

## PART 1 — FOR HUMANS

**Done-when verdict (shape 39): MET.** This repeat walk ran on fresh `origin/main` `4b2a2d0b9`, which contains the guard fix (merge `6322e483c`). It did **not** use a pre-merge build. Run 1: build B arrived while the `Save a backup` file close was held; the page stayed on build A for the whole hold, then after release the backup finished with its real size, `vault-index.json` and `lastBackupMeta` updated, and the update applied after that. Run 2: the delete database close was held; the page stayed on build A, then after release the delete completed before the update applied. The update card showed `Apply Update & Reload` disabled and faint while a write was pending, and `Later` enabled and underlined; clicking `Later` hid the card, and the automatic update still applied after release. Nothing was lost and no update landed mid-write. An independent repeat walk on the same base (`4b2a2d0b9`, run 1 at `2026-12-23T08:33:46.457Z`, repeat at `2026-12-23T08:34:48.880Z`; keeper build A `assets/index-C-sfwRxr.js`, marker build B `assets/index-CaHRhgMP.js`) matched: with the backup close held the page stayed on build A through the old +1,373/+1,717 ms landing times; `SKIP_WAITING` was posted only after release (+5,906/+5,802 ms), the page reloaded to build B at +7,169/+7,012 ms, the whole ZIP (6,595 B / 6,590 B, intact `vault-backup.json`) landed in `/backups`, was listed in `vault-index.json` (3 animals, 3 photos) and the backup list with `Protected & Current` and the banner cleared, and `Active (3)` with 3 photos stayed intact.
**0-byte leftover check (no fix):** a stray 0-byte `manual-vault-202612230735049-357310.vault.zip` already in `/backups` is neither shown nor pruned: `listOpfsVaultBackups()` (`src/storage/opfsStorage.ts:250`, `readVaultIndex` call at `:254`) returns only `readVaultIndex()` entries (`src/storage/opfsNamespaceAndCanary.ts:253`), the self-heal scan skips 0-byte files (`src/storage/opfsNamespaceAndCanary.ts:287`), and `enforceVaultRetention()` (`src/storage/opfsNamespaceAndCanary.ts:368`) prunes only indexed entries passed from `saveOpfsVaultBackup()` (`:540-543`, removal at `:445`); the stray stayed 0 B and out of the list and `vault-index.json` across both runs.

**0-byte leftover guard (fixed in `BACKUP-PARTIAL-FILE-1`):** a backup write that throws now removes its partial file and writes no index row; the next successful backup clears an unindexed 0-byte `manual-vault-` or `pre-upgrade-` file inside the backups lock, and boot does not sweep `/backups`. Landed in merge `c47abe170` (commit `17f3c8b81`); no keeper message added.

### What "Save a backup" does

The `Save a backup` button in the top backup banner on the Herd screen runs one action that writes a backup and records:

1. It writes the backup file `manual-vault-….vault.zip` into browser storage `/backups`, then rewrites `vault-index.json`.
2. It records the backup in the database (`lastBackupMeta` in settings), which writes the database image `/db/pedigree_master.sqlite`.

### Repeat Run 1 — `Save a backup` with the backup write held

| Step | What happened | What the keeper sees |
| --- | --- | --- |
| Save starts | Pressed `Save a backup`. The test page held the browser's OPFS `close()` for `manual-vault-202612230824449-292fe9.vault.zip` (test hook, no app change). | The save is in progress; no dialog; no toast yet. |
| Build B published | Switched the server from build A to build B at t=0; the page's own focus hook ran its update check (`window` `focus` event). | Nothing yet. |
| Worker installs | t=+80 ms worker `installing`; precache entries 126 → 138 → 155 → 170 → 181 → 193 → 202 → 209; t=+496 ms worker `waiting` = `installed` and the update card appeared with `Apply Update & Reload` disabled. | Brief `App Update Ready Offline` card; page stays on build A. |
| While the write is held | Hold sampled from t=0 through +5,237 ms: the page stayed on build A (`index-C-sfwRxr.js`); no reload and no `controllerchange`. The card did not apply while the write was pending. | Card shows `Apply Update & Reload` disabled and `Later` enabled. `Later` was clicked during the hold and hid the card. |
| Release and finish | Hold released at +5,535 ms (released event +5,537 ms); backup file close completed at +5,538 ms; `vault-index.json` close completed at +5,542 ms; database close for the backup record completed at +5,561 ms. | The backup now finishes: `/backups/manual-vault-202612230824449-292fe9.vault.zip` is **6,473 B** (real size, not 0 B); `vault-index.json` is **1,161 B** and lists that manual entry with 3 animals, 3 photos and `byteSize: 6473`. |
| Record updated | `pedigree.lastBackupMeta.v1` in local storage reads `{"exportedAtIso":"2026-12-23T08:24:50.538Z","format":"json","fileName":"manual-vault-202612230824449-292fe9.vault.zip","contentFingerprint":"6bbc3a42a4c9c6be"}` (updated after release). | The backup banner no longer shows the `No copy saved off this device yet` text. |
| Update applies after that | t=+6,634 ms: page reloaded to `/herd/?fresh=…` **after** the backup finished and the update applied. Page boots `index-CaHRhgMP.js` (build B). | Build B opens `/herd/`; no update landed mid-write. |
| After reload | OPFS `/backups`: `manual-vault-202612230824449-292fe9.vault.zip` 6,473 B, `monthly-2026-12-202612230824411-b64317.vault.zip` 6,120 B, `vault-index.json` 1,161 B; `/db/pedigree_master.sqlite` 335,872 B. Request log: 268 requests, 93 for build B; 0 console/page errors. | Herd still has `Active (3)`: Amber, Bramble and Cedar with their 3 photos are intact. |

### Repeat Run 2 — record save (`Delete Selected` → `Confirm Delete` on Cedar) with the database write held

`Delete Selected` → `Confirm Delete (1)` first writes a safety backup (`pre-reset-202612230826562-d78439.vault.zip`, 6,489 B, listed in `vault-index.json`) and then writes records (deletes and keeps the pedigree stub); the test page held the database image write close.

| Step | What happened | What the keeper sees |
| --- | --- | --- |
| Save starts | Confirmed delete of `Cedar`. `/db/pedigree_master.sqlite` close held. | No dialog; focus on the page body. |
| Build B published | t=0 focus hook ran the update check. | — |
| Worker installs | t=+92 ms `installing`; precache 126 → 136 → 149 → 159 → 172 → 183 → 194 → 206 → 209; t=+587 ms `waiting` = `installed` and the update card appeared. | Card appears: `App Update Ready Offline` / `A newer cached version of The Free Pedigree Project is ready. Apply now to reload cleanly across open tabs.` with buttons `Apply Update & Reload` and `Later`. |
| While the write is held | Hold sampled through +5,248 ms: the page stayed on build A (`index-C-sfwRxr.js`); no reload, no `controllerchange`. | Card shows disabled `Apply Update & Reload` and enabled `Later`; clicking `Later` hid the card. |
| Release and apply | Hold released at +5,549 ms (released event +5,554 ms, first database close completed +5,556 ms; the delete's second database close completed +5,590 ms); the page reloaded to build B at +6,646 ms. | Build B opens `/herd/`. `Active (2)`: Amber and Bramble; Cedar is gone from the active herd. Records and photos are intact; 269 requests, 94 for build B; 0 page errors (one resource 404 console message). |

**What was lost:** nothing. Run 1 kept the full backup and records; Run 2 kept the delete result and surviving records.

### Update card buttons while a write is pending

In both runs the card appeared while the write close was held, with this text:

`App Update Ready Offline`
`A newer cached version of The Free Pedigree Project is ready. Apply now to reload cleanly across open tabs.`
`Apply Update & Reload` `Later`

- `Apply Update & Reload` looked faded and disabled: `disabled` was true, computed `opacity` was `0.5`, computed `cursor` was `not-allowed`, and the title was `Activate waiting update and reload cleanly`.
- `Later` looked active: `disabled` was false, computed `opacity` was `1`, and it was an underlined text button.
- Clicking `Later` in each run hid the update card immediately. The automatic update still applied after the write was released, so `Later` dismissed the card without cancelling the pending update.

### Earlier walk — pre-fix history (`0d95043fe`)

The first walk ran on `origin/main` `0d95043fe` with a pre-merge keeper build (`assets/index-B-XmO-z6.js`, builtAt `2026-12-23T07:24:35.293Z`, commit `0d95043f`, precache 125 / 4652.93 KiB; marker build B `assets/index-BeuJHsFy.js`, precache 125 / 4652.95 KiB). On that build, Run 1 reloaded to build B at +1,717 ms (+1,373 ms repeat) while the `manual-vault-….vault.zip` close was held, leaving a 0-byte file, `vault-index.json` unchanged at 592 B, no saved toast and `No copy saved off this device yet`; records stayed `Active (3)`. Run 2 held the database close for 5.3 s and applied the update only after release at +6,661 ms, with delete intact (`Active (2)`). The update card showed `Apply Update & Reload` **enabled** during the hold. That walk recorded defect `UPDATE-MID-BACKUP-WRITE-1`: backup writes bypassed `beginDatabaseWrite()` / `isDatabaseWritePending()`. The guard fix landed as commit `705b3d570`, merge `6322e483c`; the earlier page kept the verdict NOT MET because the walk was not repeated then. The repeat walk above is on fresh main `4b2a2d0b9` and sets the verdict MET.

### Where the guard lives

- The automatic update path is `initPwaUpdater()` → `onNeedRefresh` / `installing` `statechange` sets `updateAvailable` and calls `scheduleAutoApplyCheck()` → `tryAutoApplyUpdate()` → `applyPwaUpdateNow({ requireIdle: true })` in `src/storage/pwaUpdateManager.ts`.
- Its idle gate is `isAutoUpdateIdle()` at `src/storage/pwaUpdateManager.ts:266-267`: `!isDatabaseWritePending() && !hasBlockingModalOpen() && !hasActiveFormEditor()`.
- `isDatabaseWritePending()` reads `pendingWrites` in `src/storage/databaseChange.ts:80-84`. The counter is raised by `beginDatabaseWrite()` (`src/storage/databaseChange.ts:112`) in the database store (`databaseStore.ts:195`, `:300`, `:408`) and, after `UPDATE-MID-BACKUP-WRITE-1`, in both backup actions: `saveManualOpfsVaultBackupAction` (`src/hooks/workspaceStore/useOpfsVaultActions.ts:118`) and `saveSafetyRollingBackupAction` (`src/hooks/workspaceStore/useBackupExports.ts:174`). Each releases on every exit (`finally` in the manual action, both settle paths in the safety action).
- When the gate is clear, the page posts `{ type: 'SKIP_WAITING' }` to the waiting worker; `src/sw.ts` calls `skipWaiting()` on that message; `attachControllerChangeReloadGuard()` reloads on `controllerchange` with `hardReload()` (`?fresh=`).

### Defect `UPDATE-MID-BACKUP-WRITE-1` — fixed and confirmed by this repeat walk

  - **Defect (proven in the earlier Run 1, now fixed):** an automatic app update landed and reloaded the page while a backup file was being written. `saveManualOpfsVaultBackupAction` (`src/hooks/workspaceStore/useOpfsVaultActions.ts`) and `saveSafetyRollingBackupAction` (`src/hooks/workspaceStore/useBackupExports.ts`) ran their backup writes without calling `beginDatabaseWrite()`, so `isDatabaseWritePending()` was false during the backup write and `isAutoUpdateIdle()` let `applyPwaUpdateNow({ requireIdle: true })` swap workers and reload. **Fixed in `UPDATE-MID-BACKUP-WRITE-1` (commit `705b3d570`, merge `6322e483c`):** both actions call `beginDatabaseWrite()` before the first backup byte and release on every exit. The test `waits for a backup write to finish, then applies the waiting update` in `src/storage/__tests__/pwaUpdateAutoApply.test.ts` failed before the fix at `expect(waitForUpdate).not.toHaveBeenCalled()` and passes after it. The repeat walk on `4b2a2d0b9` confirms the fix in Run 1 and Run 2.
- **Related gap (fixed and confirmed):** while a write was pending, the earlier walk saw the update card with an enabled `Apply Update & Reload` button. The button is now disabled by `disabled={hasOpenModal || databaseWritePending || pwaUpdate.applying}` at `src/App.tsx:1130`; `Later` still works (click hid the card in both repeat runs) and the automatic update still applies after release. The card sentence is unchanged. `src/storage/__tests__/pwaUpdateAutoApply.test.ts` still pins manual apply as instant when the button is enabled.

### Limits

- Browser only: headless Chromium at 1280 × 900 on loopback, not a phone, installed PWA, Firefox, Safari or WebView. Focus was script-dispatched through the app's own listener; no real deploy; build B was a scratch exported-tree marker build on the same origin.
- Slow writes were injected by wrapping the browser's OPFS `FileSystemFileHandle.createWritable` close in the test page; no app file was changed.
- The automatic update path was walked; manual Apply was not pressed. One backup-write path (`Save a backup`) and one database-write path (bulk delete, including its safety backup) were walked. ZIP/file-download backups (worker) were not slowed.

### Build line check

The repeat walk did **not** use a pre-merge build. Build A was built from fresh `origin/main` `4b2a2d0b9`, which contains the guard fix merge `6322e483c` (`705b3d570`): `entry: assets/index-C-sfwRxr.js`, `commit: 4b2a2d0b`, `builtAt: 2026-12-23T08:19:04.716Z`, `dev: false`, precache 126 entries / 4652.95 KiB. Build B was built from the same HEAD (`git archive HEAD` plus the Getting Started marker change only): `entry: assets/index-CaHRhgMP.js`, `commit: unknown`, `builtAt: 2026-12-23T08:19:38.600Z`, `dev: false`, precache 126 entries / 4652.98 KiB. The earlier pre-fix walk used the pre-merge build of `0d95043fe` (`assets/index-B-XmO-z6.js`); that is history only and is not the build walked here.

## PART 2 — FOR AI / DEVELOPERS

### Shape and verdict

- Shape 39 (`AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`, section "the app must never half-write"): "An app update arriving during a save. Done when nothing is lost and no update lands mid-write."
- Verdict: **MET**. Repeat walk on fresh `origin/main` `4b2a2d0b9` (post-fix, keeper build A `assets/index-C-sfwRxr.js`, marker build B `assets/index-CaHRhgMP.js`; not a pre-merge build): Run 1 held the manual backup file close; the new worker installed and waited, the page stayed build A through the 5.2 s hold with `Apply Update & Reload` disabled, release at +5,535 ms completed the backup file (6,473 B), `vault-index.json` (1,161 B, manual entry 3 animals 3 photos) and `lastBackupMeta` (`exportedAtIso` `2026-12-23T08:24:50.538Z`), and the update applied at +6,634 ms with `Active (3)` intact. Run 2 held the delete database close; the page stayed build A, `Later` hid the card, release at +5,549 ms let the delete complete before the update applied at +6,646 ms, leaving `Active (2)` (Amber, Bramble; Cedar gone) and the pre-reset backup listed. `UPDATE-MID-BACKUP-WRITE-1` landed as commit `705b3d570`, merge `6322e483c`; this repeat confirms it. Independent repeat walk at `2026-12-23T08:33:46.457Z` (repeat `2026-12-23T08:34:48.880Z`; build A `assets/index-C-sfwRxr.js`, build B `assets/index-CaHRhgMP.js`) matched: page stayed build A through +1,373/+1,717 ms, `SKIP_WAITING` only after release (+5,906/+5,802 ms), reload at +7,169/+7,012 ms, whole ZIP 6,595 B / 6,590 B indexed (3 animals, 3 photos), `Protected & Current`, `Active (3)` with 3 photos intact.

### Exact update hook used

- App code read first: `src/storage/pwaUpdateManager.ts` and `src/sw.ts`.
- Trigger: page's own `initPwaUpdater` lifecycle listener (`window.addEventListener('focus', onFocusOrVisible)` and `document.addEventListener('visibilitychange', onFocusOrVisible)` → `checkForPwaUpdateNow()` with default `auto` policy) — dispatched with `window.dispatchEvent(new Event('focus'))` after flipping the server's active build from A to B.
- Install / wait: `onNeedRefresh` and `installing.addEventListener('statechange')` set `updateAvailable` and call `scheduleAutoApplyCheck()`; `tryAutoApplyUpdate()` calls `applyPwaUpdateNow({ requireIdle: true })`; the gate is `isAutoUpdateIdle()` (`pwaUpdateManager.ts:266-267`); the manager posts `SKIP_WAITING` to the waiting worker, `src/sw.ts` message listener calls `self.skipWaiting()`, and `attachControllerChangeReloadGuard()` (`pwaUpdateManager.ts:371-400`) reloads via `hardReload()` with `?fresh=`. No manual Apply button was pressed; `Later` was clicked once per run while held.

### Method

1. Fresh checkout at `origin/main` `4b2a2d0b9`; `npm run build` gave build A (`dist/build.json` above; entry `assets/index-C-sfwRxr.js`, precache 126 entries / 4652.95 KiB).
2. Build B built from `git archive HEAD` in `/tmp/uds-b/tree` with the Getting Started heading marker; `npm run build`, entry `assets/index-CaHRhgMP.js`, precache 126 entries / 4652.98 KiB.
3. `/tmp/uds-server.mjs` on `127.0.0.1:3017` serves `/tmp/uds/a` or `/tmp/uds/b` from `/tmp/uds/active.txt`, logs each request as JSON (`/tmp/uds/requests.log`), and sends `Cache-Control: no-store` for `sw.js`, `version.json`, `status.json`, `build.json`.
4. `/tmp/uds-walk.cjs` launches Playwright headless Chromium with `serviceWorkers: 'allow'`, 1280 × 900, fresh context; an init script wraps `FileSystemDirectoryHandle.getFileHandle` to tag the parent directory and `FileSystemFileHandle.createWritable` to log `open`/`close-start`/`held`/`released`/`close-done` to session storage, and holds `close()` when `window.__udsSlowRule` matches (`dir === 'backups'` and `name` starts `manual-vault-` in Run 1; `dir === 'db'`, `name === 'pedigree_master.sqlite'` in Run 2). Browser-level instrumentation only; no app source changed.
5. Onboarding: `Update Walk Farm` → `Continue` → `Continue` → select `empty` → `Finish setup`; `/herd/`; three `Add Rabbit` saves (`Amber`, `Bramble`, `Cedar`, each `Doe`, each one file `input[type=file]` photo from `public/pedigree-192x192.png`); service worker `ready` and `controller` true; precache 126.
6. Run 1: click `Save a backup`; wait for held close; flip `active` to `b`; dispatch focus; sample page state and service worker/precache every 60 ms; after ~5.2 s confirm card/buttons, click `Later`, clear the rule, release the held close; wait for reload and inspect OPFS, local storage and Herd.
7. Run 2: check `Select Cedar`; `Delete Selected`; `Confirm Delete (1)`; wait for held database close; flip `active` to `b`; dispatch focus; sample every 60 ms; after ~5.2 s confirm card/buttons, click `Later`, clear the rule, release; wait for reload and inspect Herd, OPFS and `vault-index.json`.

### Measurements

- Run 1 (`Save a backup`, backup close held): held file `manual-vault-202612230824449-292fe9.vault.zip`; new worker `installing` +80 ms, precache 126/138/155/170/181/193/202/209, `waiting` `installed` +496 ms; card appeared +496 ms with `Apply Update & Reload` `disabled: true`, `opacity: 0.5`, `cursor: not-allowed` and `Later` `disabled: false`, `opacity: 1`, underline; no reload through +5,237 ms (`reloadDuringHold` null); `Later` click hid card; release call +5,535 ms (released event +5,537 ms); close-done manual zip +5,538 ms, `vault-index.json` +5,542 ms, `db/pedigree_master.sqlite` +5,561 ms; reload to build B +6,634 ms (`+1,099 ms` after release call); after reload entry `assets/index-CaHRhgMP.js`, precache 126; OPFS `/backups/manual-vault-202612230824449-292fe9.vault.zip` 6,473 B, `/backups/vault-index.json` 1,161 B (manual entry `byteSize: 6473`, 3 animals, 3 photos, checksum `a87249895627189db5b484ba97145f69c7e203ef4070d079a035d33ac07c19ab`; monthly entry 6,120 B, 1 animal, 1 photo), `/db/pedigree_master.sqlite` 335,872 B; `pedigree.lastBackupMeta.v1` = `exportedAtIso: 2026-12-23T08:24:50.538Z`, `format: json`, `fileName: manual-vault-202612230824449-292fe9.vault.zip`, `contentFingerprint: 6bbc3a42a4c9c6be`; Herd `Active (3)` Amber/Bramble/Cedar; 268 requests, 93 `active: b`; 0 console/page errors.
- Run 2 (`Delete Selected` → `Confirm Delete (1)` on Cedar, database close held): held file `db/pedigree_master.sqlite`; new worker `installing` +92 ms, precache 126/136/149/159/172/183/194/206/209, `waiting` `installed` +587 ms; card appeared +587 ms with same disabled `Apply Update & Reload` (`opacity: 0.5`, `cursor: not-allowed`) and enabled underlined `Later`; no reload through +5,248 ms; `Later` click hid card; release call +5,549 ms (released event +5,554 ms), first db close-done +5,556 ms, second db close-done +5,590 ms; reload to build B +6,646 ms; after reload entry `assets/index-CaHRhgMP.js`, `Active (2)` (Amber, Bramble; Cedar gone), pre-reset backup `pre-reset-202612230826562-d78439.vault.zip` 6,489 B and `vault-index.json` 1,174 B listing pre_reset 3 animals 3 photos (and monthly 6,121 B 1/1); `/db/pedigree_master.sqlite` 335,872 B; 269 requests, 94 `active: b`; 1 resource-404 console message, 0 page errors.
- Build counts: build A entry `assets/index-C-sfwRxr.js`, commit `4b2a2d0b`, builtAt `2026-12-23T08:19:04.716Z`, precache 126 / 4652.95 KiB; build B entry `assets/index-CaHRhgMP.js`, commit `unknown`, builtAt `2026-12-23T08:19:38.600Z`, precache 126 / 4652.98 KiB; workspace 3 animals, 3 photos.

### Code path behind the guard

- `isAutoUpdateIdle()` (`src/storage/pwaUpdateManager.ts:266-267`) checks `isDatabaseWritePending()`, `hasBlockingModalOpen()`, `hasActiveFormEditor()`.
- `beginDatabaseWrite()` (`src/storage/databaseChange.ts:112-124`) is called from `databaseStore.ts:195` (`migrateOnce`), `:300` (`writeDatabaseBytes`) and `:408` (`clearDatabaseBytes`), and from `useOpfsVaultActions.ts:118` (`saveManualOpfsVaultBackupAction`) and `useBackupExports.ts:174` (`saveSafetyRollingBackupAction`).
- Manual backup: `useOpfsVaultActions.ts` `saveManualOpfsVaultBackupAction` → `Promise.allSettled([saveRollingSnapshotBackup(hydrated), saveOpfsVaultBackup(hydrated, {kind:'manual', …}), mirrorToNativeVault(hydrated)])`; `saveOpfsVaultBackup` (`src/storage/opfsNamespaceAndCanary.ts:463`) writes the zip via `writeFileToOpfsDir` (`:499`) or `writeChunksToOpfsDir` (`:514`), then `writeVaultIndex` (`:547`). `saveRollingSnapshotBackup` is `src/storage/storageProtection.ts:329`.
- Destructive safety backup: `useBackupExports.ts` `saveSafetyRollingBackupAction` → `Promise.allSettled([saveRollingSnapshotBackup(hydrated), saveOpfsVaultBackup(hydrated, {kind:'pre_reset'…}), mirrorSnapshotToNativeVaultIfWrappedAction(…'pre_reset')])`. `deleteAnimalsBatchAction` calls it at `useAnimalsCrud.ts:554` before any record write.
- The record half of `Save a backup` (`recordBackupExport` → settings `lastBackupMeta`) writes through `writeDatabaseBytes` and is guarded; both the backup file half and the record half now hold the pending-write counter, so the automatic update waits for all three closes.
- Manual update path: `usePwaUpdateStatus().applyUpdate` is `applyPwaUpdateNow()` without `requireIdle`; the banner button is disabled only for `hasOpenModal || databaseWritePending || pwaUpdate.applying` (`App.tsx:1130`), so while a write is pending it is disabled; after the write it can apply. Test `pwaUpdateAutoApply.test.ts` pins manual apply as instant while a dialog and write are open when called directly.

### Smallest fix (built and landed in `UPDATE-MID-BACKUP-WRITE-1`)

In `src/hooks/workspaceStore/useOpfsVaultActions.ts` (`saveManualOpfsVaultBackupAction`) and `src/hooks/workspaceStore/useBackupExports.ts` (`saveSafetyRollingBackupAction`), import `beginDatabaseWrite` from `../../storage/databaseChange`, call `const finish = beginDatabaseWrite();` at the start of the guarded block and `finish()` on every exit (`finally` / both settle paths). `isAutoUpdateIdle()` then defers the automatic swap until the backup write finishes; no change to `src/sw.ts` or the manual handshake. Add a focused test in `src/storage/__tests__/pwaUpdateAutoApply.test.ts` with a deferred backup write proving the swap waits for the backup close and still applies after release.

### Checks and landing

Docs-only change: this page, its rows in `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`, and one `chats` wire entry; no plan opened, so nothing for the staging assistant to close. `npm run verify:gates`, `npm run verify:landing-tree`, `npm run verify:wire`, `npm run verify:wire-index`, and `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` passed on the landing tree. Landed through the Merge Train on fresh base `4b2a2d0b9` (docs-only; app source unchanged). Scratch files `/tmp/uds*` and the local server were stopped after the repeat walk.
