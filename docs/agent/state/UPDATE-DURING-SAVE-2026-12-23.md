SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Update during save — idle shape 39 walk (2026-12-23)

**Job:** look job, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` shape 39: "An app update arriving during a save. Done when nothing is lost and no update lands mid-write." No work order opened; no plan claimed.
**Base:** fresh `AskKim/A3-5` `origin/main` `0d95043fe` (branch `freebuff/update-during-save`). Docs only: no app source, test, gate, ceiling, prompt, `AGENTS.md` or `AskKim/Pedigree` change. No fix built.
**Keeper build A:** base `/`, keeper build; `npm run build` on `0d95043fe` — `dist/build.json` `entry: assets/index-B-XmO-z6.js`, `appVersion: 0.1.0-alpha.4`, `builtAt: 2026-12-23T07:24:35.293Z`, `commit: 0d95043f`, `dev: false`; PWA precache 125 entries / 4652.93 KiB.
**Marker build B:** base `/`, keeper build; same tree with `Welcome to The Free Pedigree Project` changed to `Welcome to The Free Pedigree Project (second build)` at `src/components/GettingStartedScreen.tsx:369`, built in `/tmp` from `git archive HEAD` — `entry: assets/index-BeuJHsFy.js`, `appVersion: 0.1.0-alpha.4`, `builtAt: 2026-12-23T07:24:54.924Z`, `commit: unknown`, `dev: false`; PWA precache 125 entries / 4652.95 KiB. Same backup schema (6) and SQLite schema; no upgrade-gate block.
**Browser and server:** headless Chromium (Playwright build 1255), fresh browser context per run, viewport 1280 × 900; loopback static server on `127.0.0.1:3017` with an active-build switch (`a`/`b`) and request log; service workers allowed. Not a phone or installed PWA.
**Workspace:** fresh profile; onboarding `Update Walk Farm`, Rabbit, empty workspace; then three rabbits added through `Add Rabbit` with one optimized photo each: `Amber`, `Bramble`, `Cedar` (3 animals, 3 photos; saved toasts `Amber saved with 1 optimized photo(s).`, `Bramble (No ID) saved.`, `Cedar saved with 1 optimized photo(s).`). Service worker active `activated`, precache 125 entries, entry `index-B-XmO-z6.js`.

## PART 1 — FOR HUMANS

**Done-when verdict (shape 39): MET.** Repeated walk on `4b2a2d0b9` (run 1 at 2026-12-23T08:33:46.457Z; repeat at 2026-12-23T08:34:48.880Z; keeper build A `assets/index-C-sfwRxr.js`, marker build B `assets/index-CaHRhgMP.js`): with the `manual-vault-….vault.zip` close held, the page stayed on build A and the update waited (no `SKIP_WAITING`), then applied only after release at +5.7 s, landed the whole ZIP (6,595 B / 6,590 B, intact `vault-backup.json`), indexed it in `vault-index.json`, showed it in the backup list and `Protected & Current` status with the banner cleared, and left `Active (3)` with 3 photos intact. The earlier pre-fix run left a 0-byte file and lost the requested backup; UPDATE-MID-BACKUP-WRITE-1 (merge `6322e483c`) is verified fixed.
**0-byte leftover check (no fix):** a stray 0-byte `manual-vault-202612230735049-357310.vault.zip` already in `/backups` is neither shown nor pruned: `listOpfsVaultBackups()` (`src/storage/opfsStorage.ts:250`, `readVaultIndex` call at `:254`) returns only `readVaultIndex()` entries (`src/storage/opfsNamespaceAndCanary.ts:253`), the self-heal scan skips 0-byte files (`src/storage/opfsNamespaceAndCanary.ts:287`), and `enforceVaultRetention()` (`src/storage/opfsNamespaceAndCanary.ts:368`) prunes only indexed entries passed from `saveOpfsVaultBackup()` (`:540-543`, removal at `:445`); the stray stayed 0 B and out of the list and `vault-index.json` across both runs.

### What "Save a backup" does

The `Save a backup` button in the top backup banner on the Herd screen runs one action that writes a backup and records:

1. It writes the backup file `manual-vault-….vault.zip` into browser storage `/backups`, then rewrites `vault-index.json`.
2. It records the backup in the database (`lastBackupMeta` in settings), which writes the database image `/db/pedigree_master.sqlite`.

### Run 1 — `Save a backup` with the backup write held

| Step | What happened | What the keeper sees |
| --- | --- | --- |
| Save starts | Pressed `Save a backup`. The test page held the browser's OPFS `close()` for `manual-vault-202612230735049-357310.vault.zip` while the file was written (test hook, no app change). | The save is in progress; no dialog; no toast yet. |
| Build B published | Switched the server from build A to build B at t=0; the page's own focus hook ran its update check (`window` `focus` event). | Nothing yet. |
| Worker installs | t=+114 ms worker `installing`; precache entries 125 → 140 → 160 → 173 → 187 → 207; t=+574 ms worker `waiting` = `installed`. | Brief `App Update Ready Offline` card while applying; page stays on build A. |
| Update lands mid-write | t=+1,717 ms: `controllerchange` reloaded to `/herd/?fresh=…` **while the backup close was still held**. Page boots `index-BeuJHsFy.js` (build B). | The page reloads to build B by itself. No "Saved Backup Copy" sentence; the backup banner still says `No copy saved off this device yet`. |
| After reload | OPFS `/backups` holds `manual-vault-202612230735049-357310.vault.zip` at **0 bytes**; `vault-index.json` is unchanged at 592 B and still lists only the monthly backup. Request log: 275 requests, 95 for build B. | Herd still has `Active (3)`: Amber, Bramble and Cedar with their 3 photos are intact. |

A second run repeated the same result: the page reloaded to build B at +1,373 ms while the backup close was held; the `manual-vault-…vault.zip` file was left at 0 bytes, `vault-index.json` stayed 592 B, and `Active (3)` stayed intact.

**What was lost:** the backup the keeper asked for. It is not in the backup list and the banner still says no copy was saved off the device yet. A 0-byte `manual-vault-….vault.zip` is left in `/backups`, not listed in `vault-index.json`. No workspace record was lost.

### Run 2 — record save (`Delete Selected` → `Confirm Delete` on Cedar) with the database write held

`Delete Selected` → `Confirm Delete (1)` first writes a safety backup (`pre-reset-….vault.zip`, 6,492 B) and then writes records (deletes and keeps the pedigree stub); the test page held the database image write close.

| Step | What happened | What the keeper sees |
| --- | --- | --- |
| Save starts | Confirmed delete of `Cedar`. `/db/pedigree_master.sqlite` close held. | No dialog (`dialogs: 0`); focus on the page body. |
| Build B published | t=0 focus hook ran the update check. | — |
| Worker installs | t=+133 ms `installing`; t=+457 ms `waiting` = `installed`. | Card appears: `App Update Ready Offline` / `A newer cached version of The Free Pedigree Project is ready. Apply now to reload cleanly across open tabs.` with buttons `Apply Update & Reload` and `Later`. |
| While the write is held | 5.3 s hold: the page stayed on build A (`index-B-XmO-z6.js`); no reload, no `controllerchange`. The card did not say the update was deferred (that sentence appears only when a dialog is open). | The keeper sees the normal update card with an enabled `Apply Update & Reload` button while the write is pending. |
| Release and apply | Hold released at +5,293 ms (the database close completed); the card then showing `Applying Update...` and the page reloaded to build B at +6,661 ms. | Build B opens `/herd/`. `Active (2)`: Amber and Bramble; Cedar is gone from the active herd. Records and photos are intact; 276 requests, 96 for build B. |

**What was lost:** nothing. The delete finished before the update landed.

### Where the guard lives

- The automatic update path is `initPwaUpdater()` → `onNeedRefresh` / `installing` `statechange` sets `updateAvailable` and calls `scheduleAutoApplyCheck()` → `tryAutoApplyUpdate()` → `applyPwaUpdateNow({ requireIdle: true })` in `src/storage/pwaUpdateManager.ts` (lines 323–337, 849–853).
- Its idle gate is `isAutoUpdateIdle()` at `src/storage/pwaUpdateManager.ts:266-267`: `!isDatabaseWritePending() && !hasBlockingModalOpen() && !hasActiveFormEditor()`.
- `isDatabaseWritePending()` reads `pendingWrites` in `src/storage/databaseChange.ts:80-84`. The counter is raised by `beginDatabaseWrite()` (`src/storage/databaseChange.ts:112`) only in the database store: migration (`src/storage/databaseStore.ts:195`), `writeDatabaseBytes` (`:300`) and clear (`:408`).
- When the gate is clear, the page posts `{ type: 'SKIP_WAITING' }` to the waiting worker; `src/sw.ts` calls `skipWaiting()` on that message; `attachControllerChangeReloadGuard()` reloads on `controllerchange` with `hardReload()` (`?fresh=`).

### Defect — backup writes are not in the update idle guard

  - **Defect (proven in Run 1):** an automatic app update lands and reloads the page while a backup file is being written. `saveManualOpfsVaultBackupAction` (`src/hooks/workspaceStore/useOpfsVaultActions.ts:109-125`) runs `saveRollingSnapshotBackup` and `saveOpfsVaultBackup` (file write in `src/storage/opfsNamespaceAndCanary.ts:463-548`) without calling `beginDatabaseWrite()`, so `isDatabaseWritePending()` is false during the backup write and `isAutoUpdateIdle()` lets `applyPwaUpdateNow({ requireIdle: true })` swap workers and reload. The same gap is in `saveSafetyRollingBackupAction` (`src/hooks/workspaceStore/useBackupExports.ts:167-180`), which every destructive save (delete, restore, maintenance) runs before writing records. **Fixed (`UPDATE-MID-BACKUP-WRITE-1`, landed merge `6322e483c`, commit `705b3d570`):** the guard now covers backup writes. Both actions call `beginDatabaseWrite()` before the first backup byte and release on every exit (`finally` in the manual action, both settle paths in the safety action). The Apply button is disabled while a database write is pending and `Later` still works. The test `waits for a backup write to finish, then applies the waiting update` in `src/storage/__tests__/pwaUpdateAutoApply.test.ts` failed before the fix at `expect(waitForUpdate).not.toHaveBeenCalled()` and passes after it. `npx tsc --noEmit`, `npm run verify:gates` and `npm run verify:landing-tree` pass.
- **Smallest fix (not built):** wrap the backup write in the existing pending-write counter. Call `beginDatabaseWrite()` from `src/storage/databaseChange.ts:112` before the backup work in `saveManualOpfsVaultBackupAction` and `saveSafetyRollingBackupAction` and call its finish function in `finally` (or call it inside `saveOpfsVaultBackup` and `saveRollingSnapshotBackup`). The automatic path then defers on `isAutoUpdateIdle()` until the backup write finishes. Add one test beside `src/storage/__tests__/pwaUpdateAutoApply.test.ts` with a deferred backup write.

### Related gap seen, not pressed

While the database write was held in Run 2, the update card stayed on screen with an enabled `Apply Update & Reload` button and no deferred sentence. The button is disabled only for a dialog or while applying (`src/App.tsx:1124` `disabled={hasOpenModal || pwaUpdate.applying}`); it calls `applyPwaUpdateNow()` without `requireIdle` (`src/storage/pwaUpdateManager.ts:965`), and `src/storage/__tests__/pwaUpdateAutoApply.test.ts:178` pins manual apply as instant. Pressing that button during a save would reload mid-write. The card's deferred sentence at `src/App.tsx:1114-1116` also checks only `hasOpenModal`. Smallest fix if manual apply must also wait: pass `{ requireIdle: true }` or add `isDatabaseWritePending()` to the button's disabled condition. Fixed in `UPDATE-MID-BACKUP-WRITE-1` (merge `6322e483c`): the button is disabled while `isDatabaseWritePending()` is true and `Later` still works; the card sentence is unchanged.

### Limits

- Browser only: headless Chromium at 1280 × 900 on loopback, not a phone, installed PWA, Firefox, Safari or WebView. Focus was script-dispatched through the app's own listener; no real deploy; build B was a scratch exported-tree marker build on the same origin.
- Slow writes were injected by wrapping the browser's OPFS `FileSystemFileHandle.createWritable` close in the test page; no app file was changed.
- Only the automatic update path was walked; manual Apply was not pressed. One backup-write path (`Save a backup`) and one database-write path (bulk delete) were walked. ZIP/file-download backups (worker) were not slowed.

### Build line check

The walk used the **pre-merge build** of base `0d95043fe`, entry `assets/index-B-XmO-z6.js` (built before the landing merge). A fresh build of the landed tree (`9b1028fff`, docs-only merge of this page, its index rows and the wire entry) gives `dist/build.json` `entry: assets/index-DA7vAink.js`, `commit: 9b1028ff`, `builtAt: 2026-12-23T07:44:51.125Z`, `dev: false`, precache 125 entries / 4652.94 KiB; the only source difference is the commit stamp baked into the bundle, so the walked bundle is not byte-identical to the landed build.

## PART 2 — FOR AI / DEVELOPERS

### Shape and verdict

- Shape 39 (`AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`, section "the app must never half-write"): "An app update arriving during a save. Done when nothing is lost and no update lands mid-write."
- Verdict: **MET**. Repeated shape 39 walk on `4b2a2d0b9` (run 1 at 2026-12-23T08:33:46.457Z; repeat at 2026-12-23T08:34:48.880Z; build A entry `assets/index-C-sfwRxr.js`, build B entry `assets/index-CaHRhgMP.js`): with the `manual-vault-….vault.zip` close held, the page stayed on build A through the old +1,373/+1,717 ms landing times; `SKIP_WAITING` was posted only after the close was released (+5,906/+5,802 ms), the page reloaded to build B at +7,169/+7,012 ms, and the whole ZIP (6,595 B / 6,590 B, intact `vault-backup.json`) landed in `/backups`, was listed in `vault-index.json` (3 animals, 3 photos) and the backup list with `Protected & Current` and the banner cleared, with `Active (3)` and 3 photos intact; defect `UPDATE-MID-BACKUP-WRITE-1` (merge `6322e483c`) is verified fixed.

### Exact update hook used

- App code read first: `src/storage/pwaUpdateManager.ts` and `src/sw.ts`.
- Trigger: page's own `initPwaUpdater` lifecycle listener (`window.addEventListener('focus', onFocusOrVisible)` and `document.addEventListener('visibilitychange', onFocusOrVisible)` → `checkForPwaUpdateNow()` with default `auto` policy) — dispatched with `window.dispatchEvent(new Event('focus'))` and `document.dispatchEvent(new Event('visibilitychange'))` after flipping the server's active build from A to B.
- Install / wait: `onNeedRefresh` and `installing.addEventListener('statechange')` set `updateAvailable` and call `scheduleAutoApplyCheck()`; `tryAutoApplyUpdate()` calls `applyPwaUpdateNow({ requireIdle: true })`; the gate is `isAutoUpdateIdle()` (`pwaUpdateManager.ts:266-267`); the manager posts `SKIP_WAITING` to the waiting worker (`pwaUpdateManager.ts:908-911` region), `src/sw.ts` message listener calls `self.skipWaiting()`, and `attachControllerChangeReloadGuard()` (`pwaUpdateManager.ts:371-400`) reloads via `hardReload()` with `?fresh=`. No manual Apply button was pressed.

### Method

1. Fresh checkout at `origin/main` `0d95043fe`; `npm run build` (exit 0) gave build A (`dist/build.json` above; entry `assets/index-B-XmO-z6.js`, precache 125 entries / 4652.93 KiB).
2. Build B built from `git archive HEAD` in `/tmp/uds-b/tree` with the Getting Started heading marker; `npm run build` (exit 0), entry `assets/index-BeuJHsFy.js`, precache 125 entries / 4652.95 KiB.
3. `/tmp/uds-server.mjs` on `127.0.0.1:3017` serves `/tmp/uds/a` or `/tmp/uds/b` from `/tmp/uds-active.txt`, logs each request as JSON (`/tmp/uds-requests.log`), and sends `Cache-Control: no-store` for `sw.js`, `version.json`, `status.json`, `build.json`.
4. `/tmp/uds-common.cjs` launches Playwright headless Chromium with `serviceWorkers: 'allow'`, 1280 × 900, fresh context; an init script wraps `FileSystemDirectoryHandle.getDirectoryHandle` / `getFileHandle` / `FileSystemFileHandle.createWritable` to tag `dir`/`name`, log `open`/`write`/`close-start`/`close-done`, and hold `close()` when `window.__udsSlowRule` matches (`dir === 'backups'` and `name` starts `manual-vault-` in Run 1; `dir === 'db'`, `name === 'pedigree_master.sqlite'` in Run 2). This is browser-level instrumentation only; no app source changed.
5. Onboarding: `Update Walk Farm` → `Continue` → `Continue` → select `empty` → `Finish setup`; `/herd/`; three `Add Rabbit` saves (`Amber`, `Bramble`, `Cedar`, each `Doe`, each one file `input[type=file]` photo from `public/pedigree-192x192.png`, each saved toast); service worker `ready` and `controller` true; precache 125.
6. Run 1: click `Save a backup`; wait for held close; flip `active` to `b`; dispatch focus; sample page state every 100 ms.
7. Run 2: check `Select Cedar`; `Delete Selected`; `Confirm Delete (1)`; wait for held database close; flip `active` to `b`; dispatch focus; sample every 100 ms; after 5.2 s clear the rule and call `window.__udsRelease()`; wait for reload and settle.

### Measurements

- Run 1 (`Save a backup`, backup close held): held file `manual-vault-202612230735049-357310.vault.zip`; new worker `installing` +114 ms, precache 140/160/173/187/207, `waiting` `installed` +574 ms; reload to build B +1,717 ms while `held` still set (repeat +1,373 ms). After reload: build B entry `assets/index-BeuJHsFy.js`; entry script list `index-BeuJHsFy.js`; precache back to 125; `/backups` files: `vault-index.json` 592 B (unchanged, lists monthly only), `monthly-2026-12-202612230734565-4978fa.vault.zip` 6,118 B, `manual-vault-202612230735049-357310.vault.zip` **0 B**; status texts only `No copy saved off this device yet…`; Herd `Active (3)` with Amber, Bramble, Cedar; 275 requests, 95 with `active: b`; rolling snapshot IndexedDB store (`pedigree_rolling_backups` → `snapshots`) count 2; 0 page console errors (one run had a 404 console message from the server's initial favicon/asset probe, no page error).
- Run 2 (`Delete Selected` → `Confirm Delete (1)` on Cedar, database close held): held file `db/pedigree_master.sqlite`; new worker `installing` +133 ms, `waiting` `installed` +457 ms; update card text `App Update Ready Offline / A newer cached version of The Free Pedigree Project is ready. Apply now to reload cleanly across open tabs. / Apply Update & Reload / Later`; no dialog; focus `BODY`; page stayed build A through the hold; release at +5,293 ms; reload to build B +6,661 ms; after reload `Active (2)` (Amber, Bramble; Cedar gone from the active herd), Herd banner text unchanged; 276 requests, 96 with `active: b`; 0 console/page errors besides one resource 404.
- Build counts: build A entry `assets/index-B-XmO-z6.js`, precache 125 / 4652.93 KiB; build B entry `assets/index-BeuJHsFy.js`, precache 125 / 4652.95 KiB; workspace 3 animals, 3 photos.

### Code path behind the defect

- `isAutoUpdateIdle()` (`src/storage/pwaUpdateManager.ts:266-267`) checks `isDatabaseWritePending()`, `hasBlockingModalOpen()`, `hasActiveFormEditor()`.
- `beginDatabaseWrite()` (`src/storage/databaseChange.ts:112-124`) is called only from `databaseStore.ts:195` (`migrateOnce`), `:300` (`writeDatabaseBytes`) and `:408` (`clearDatabaseBytes`). No backup module imports it (grep for `beginDatabaseWrite` has 5 matches: definition + 3 calls + import).
- Manual backup: `useOpfsVaultActions.ts:109` `saveManualOpfsVaultBackupAction` → `Promise.allSettled([saveRollingSnapshotBackup(hydrated), saveOpfsVaultBackup(hydrated, {kind:'manual', …}), mirrorToNativeVault(hydrated)])` (`:117-125`); `saveOpfsVaultBackup` (`src/storage/opfsNamespaceAndCanary.ts:463`) writes the zip via `writeFileToOpfsDir` (`:499`) or `writeChunksToOpfsDir` (`:514`), then `writeVaultIndex` (`:547`). `saveRollingSnapshotBackup` is `src/storage/storageProtection.ts:329`.
- Destructive safety backup: `useBackupExports.ts:167` `saveSafetyRollingBackupAction` → `Promise.allSettled([saveRollingSnapshotBackup(hydrated), saveOpfsVaultBackup(hydrated, {kind:'pre_reset'…}), mirrorSnapshotToNativeVaultIfWrappedAction(…'pre_reset')])` (`:173-180`). `deleteAnimalsBatchAction` calls it at `useAnimalsCrud.ts:554` before any record write.
- The record half of `Save a backup` (`recordBackupExport` → settings `lastBackupMeta`) writes through `writeDatabaseBytes` and would be guarded; the backup file half runs before it and is not guarded.
- Manual update path: `usePwaUpdateStatus().applyUpdate` is `applyPwaUpdateNow()` without `requireIdle` (`pwaUpdateManager.ts:965`); banner button disabled only for `hasOpenModal || pwaUpdate.applying` (`App.tsx:1124`). Test `pwaUpdateAutoApply.test.ts:178-201` explicitly pins manual apply as instant while a dialog and write are open.

### Smallest fix (built and landed in `UPDATE-MID-BACKUP-WRITE-1`)

In `src/hooks/workspaceStore/useOpfsVaultActions.ts:109` (`saveManualOpfsVaultBackupAction`) and `src/hooks/workspaceStore/useBackupExports.ts:167` (`saveSafetyRollingBackupAction`), import `beginDatabaseWrite` from `../../storage/databaseChange`, call `const finish = beginDatabaseWrite();` at the start of the try block and `finish()` in `finally`. Optionally put the same pair inside `saveOpfsVaultBackup` and `saveRollingSnapshotBackup` so any direct caller is covered. `isAutoUpdateIdle()` then defers the automatic swap until the backup write finishes; no change to `src/sw.ts` or the manual handshake. Add a focused test in `src/storage/__tests__/pwaUpdateAutoApply.test.ts` with a deferred backup write proving the swap waits for the backup close and still applies after release.

### Checks and landing

Docs-only change: this page, its rows in `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`, and one `chats` wire entry; no plan opened, so nothing for the staging assistant to close. `npm run verify:gates`, `npm run verify:landing-tree`, and `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` passed on the landing tree. Landed on `origin/main` as `9b1028fff`; its docs-only CI checks `Classify changed paths`, `Validate Workflows, Protected Folders & Architecture`, `preflight`, `lint-workflows`, and `schema-guard` passed, while `Test, Typecheck & Build` and `Build & Size Checks` were skipped for a docs-only change. Scratch files `/tmp/uds*` and the local server were stopped after the walk; the landed-tree build was done in a temporary worktree and removed.
