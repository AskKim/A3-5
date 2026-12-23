SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Update arrives during a typed keeper save — shape 39 walk (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23

**Job:** look job, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` shape 39: "An app update arriving during a save. Done when nothing is lost and no update lands mid-write." No work order opened; no plan claimed. Docs only: no app code, copy, test, gate, cap, budget, prompt, `AGENTS.md` or `AskKim/Pedigree` change.

**Build stamp (keeper build A):** `AskKim/A3-5` `origin/main` `174e663f0`, base `/`, keeper build; `dist/build.json` entry `assets/index-BhGvXbqF.js`, **378,567 B**, sha256 `57de2a9e74f2bed0edc5cfb0eb510febca3c466c8d69ec2f2662d939fa80a956`, `appVersion 0.1.0-alpha.4`, `builtAt 2026-12-23T19:50:53.189Z`, `commit 174e663f`, `dev false`; `sw.js` 39,827 B sha256 `fff4d40def20fa54a9b998c35da8aee818fe847c401ad345157319e047af4726`; PWA precache 124 entries / 4,649.84 KiB. The keeper build has no Admin door; Admin exists only in the dev-preview build. No Admin screen was used.

**Marker build B:** same tree with `Welcome to The Free Pedigree Project` changed to `Welcome to The Free Pedigree Project (second build)` at `src/components/GettingStartedScreen.tsx:369`, built in `/tmp` from `git archive HEAD`; base `/`, entry `assets/index-mDiDYkPZ.js`, 378,566 B, sha256 `750bf82a27859d5c76ee7d03f55cb440660e73a72b2da15f98017b7302f1e232`, `builtAt 2026-12-23T19:50:59.059Z`, `commit unknown`, `dev false`, precache 124 entries / 4,649.87 KiB. Same `version.json` and `status.json`; the new worker and changed entry are what the update check finds.

**Merge timing:** build A was made from `174e663f0`, the newest `origin/main` tip at walk time, and the walk ran **after** that merge (it already contained `16e8af50e`). Main then moved to `0f185ddeb` (settings checkbox 44 px hit-area fix in merge `b7ab41657`, commit `5616933ac`) before this page landed; the walk ran **before** that newer merge. This docs page was merged forward onto `0f185ddeb` before landing. No app file was changed by this walk.

**Browser and server:** local headless Chrome for Testing `159.0.8154.6` (Playwright build 1255) at 1280 × 900, fresh browser context per run, service workers allowed; loopback static server `127.0.0.1:3000` with an active-build switch (`a`/`b`) and request log. Not a phone, installed PWA, Firefox, Safari or Android WebView. Workspace per run: `Shape 39 Save Farm`, Rabbit, empty onboarding (1 species, 0 animals).

## PART 1 — FOR HUMANS

**Short answer: shape 39 is MET — nothing was lost, nothing was saved twice, nothing was shown as saved when it was not, and no update landed mid-write. No defect was found.** The save was a typed `Add Rabbit` record on the real keeper Herd screen. While the database write was held open, the update check found marker build B and offered the update; the save finished and the record came through whole on build B. A second run tried to activate the update during the save; the keeper control was disabled and could not be pressed. A third run made the write fail while the update waited; the app said nothing was saved, kept the typed entries in the form, and still waited for the dialog before updating.

### What the keeper saw, in order

The update card was present behind the open `Add Rabbit` dialog while the save was held. In all three runs the card showed the same deferred words and the same disabled first button during the save:

`App Update Ready Offline`

`Update deferred while a dialog or editor is open. Save and close your open window before applying so unsaved edits are protected.`

Buttons: `Finish Editing First` (disabled, opacity 0.5, cursor `not-allowed`, title `Close the active editor dialog first to protect unsaved changes`) and `Later` (enabled). The modal showed `Saving Rabbit...` on its submit button.

#### Run 1 — update offered during a successful save; finish the save while the prompt is open

| Step | What was done | Exact words the keeper saw | Stored state / page |
| --- | --- | --- | --- |
| Save starts | Filled `Add Rabbit` with `Waits Whole Doe`, ear number `UD-1`, sex `Doe`, breed `New Zealand`, variety `Red`, birth date `03 / 15 / 2024`, weight `8.5`; pressed `Save Rabbit`. Test page held the OPFS close of `/db/pedigree_master.sqlite`. | Dialog button changed to `Saving Rabbit...`; the form stayed open with every typed value visible. | No animal row yet; database write pending. |
| Update check | Switched server from build A to build B, dispatched the app's own focus hook. Card appeared at flip +744 ms. | `App Update Ready Offline` / `Update deferred while a dialog or editor is open. Save and close your open window before applying so unsaved edits are protected.` / `Finish Editing First` (disabled) / `Later` | Page stayed on build A (`assets/index-BhGvXbqF.js`); service worker waiting, nothing reloaded through 3.4 s of hold. |
| Finish the save | Released the held close at flip +3,421 ms. | At +49 ms: toast `Waits Whole Doe (UD-1) saved.` with `Dismiss`. Dialog closed. At +83 ms the card changed to `App Update Ready Offline` / `A newer cached version of The Free Pedigree Project is ready. Apply now to reload cleanly across open tabs.` / `Apply Update & Reload` / `Later`. At +288 ms the first button read `Applying Update...`. | Backup/DB write completed before the reload; page stayed build A until the update applied. |
| Reload to build B | Automatic update replaced the worker and reloaded with `?fresh=`. | At +1,376 ms after release the page opened build B (`assets/index-mDiDYkPZ.js`); Herd showed `Active (1)`: `Waits Whole Doe` `UD-1`, `Doe · New Zealand — Red · Active`, `8 lb 5 oz`. | Record survived whole. Edit form showed `Waits Whole Doe`, `UD-1`, `New Zealand`, `Red`, `03` / `15` / `2024`, `8 lb 5 oz`, owner `Shape 39 Save Farm`; name counted once; `sync_outbox` 1 op. |

Screenshots: `run1-01-form-filled.png`, `run1-02-save-held.png`, `run1-03-update-card-while-save-held.png`, `run1-04-after-reload.png`, `run1-05-record-after-reload.png`.

#### Run 2 — update activated (attempted) during the save

| Step | What was done | Exact words the keeper saw | Stored state / page |
| --- | --- | --- | --- |
| Save starts | Filled `Add Rabbit` with `Activated Doe`, `UD-2`, `Doe`, `New Zealand`, `Red`, `03 / 15 / 2024`, `8.5`; pressed `Save Rabbit`; OPFS close held. | `Saving Rabbit...`; form open with typed values. | No row yet; write pending. |
| Update offered | Flipped to build B and dispatched focus. Card appeared at flip +550 ms. | `App Update Ready Offline` / `Update deferred while a dialog or editor is open. Save and close your open window before applying so unsaved edits are protected.` / `Finish Editing First` (disabled) / `Later` | Page stayed build A. |
| Activation attempt | While the write was still held, a script click on the card's first button and a real mouse click at its centre (`1070, 87`, 118 × 44 px) were sent. | Button stayed `Finish Editing First`, `disabled` true, opacity `0.5`, cursor `not-allowed`; title `Close the active editor dialog first to protect unsaved changes`. No change after 1.1 s. | Page stayed build A; dialog stayed open; the update did not jump in. The keeper cannot activate the update while the editor dialog and database write are open. |
| Finish and reload | Released the held close at flip +4,523 ms. | At +89 ms: toast `Activated Doe (UD-2) saved.`. Dialog closed; card switched to `A newer cached version of The Free Pedigree Project is ready. Apply now to reload cleanly across open tabs.` / `Apply Update & Reload` / `Later`; `Applying Update...` at +252 ms. At +1,340 ms the page opened build B. | Herd `Active (1)`: `Activated Doe` `UD-2`, `Doe · New Zealand — Red · Active`; edit form held all typed values; `sync_outbox` 1 op. |

Screenshots: `run2-01-form-filled.png`, `run2-02-save-held.png`, `run2-03-update-card-while-save-held.png`, `run2-04-activation-attempt-during-save.png`, `run2-04-after-reload.png`, `run2-05-record-after-reload.png`.

#### Run 3 — failed write while the update waits

| Step | What was done | Exact words the keeper saw | Stored state / page |
| --- | --- | --- | --- |
| Save starts | Filled `Add Rabbit` with `Failed Write Doe`, `UD-3`, `Doe`, `New Zealand`, `Red`, `03 / 15 / 2024`, `8.5`; pressed `Save Rabbit`; OPFS close held. | `Saving Rabbit...`; form open. | No row yet; write pending. |
| Update offered | Flipped to build B and dispatched focus. Card appeared at flip +551 ms. | `App Update Ready Offline` / `Update deferred while a dialog or editor is open. Save and close your open window before applying so unsaved edits are protected.` / `Finish Editing First` (disabled) / `Later` | Page stayed build A. |
| Write fails | Released the held close with a failure at flip +3,163 ms (simulated disk-full error on close). | Within 39 ms the page alert read `Could not save Failed Write Doe. Nothing was saved; try again.` with `Open Recovery & Backups` and `Dismiss`; the dialog error read `Could not save record to browser storage — your typed entries have been kept intact. Open Recovery & Backups to export or free space, then try again.` with `Open Recovery & Backups`. Typed values stayed in the form: `Failed Write Doe`, `UD-3`, `New Zealand`, `Red`, `03 / 15 / 2024`, `8.5`. Card stayed deferred with `Finish Editing First` disabled. | No saved toast; page stayed build A; update waited for more than 900 ms while the dialog stayed open. Herd still `Active (0)` behind the dialog. |
| Close the dialog | Pressed the dialog close button. | Confirm appeared: `Close without saving? The changes to "Failed Write Doe" will be lost.` with `Discard changes` and `Keep editing`. Pressed `Discard changes` (dialog closed at release +2,677 ms). | Card switched to `A newer cached version of The Free Pedigree Project is ready. Apply now to reload cleanly across open tabs.` / `Apply Update & Reload` / `Later`; `Applying Update...` at release +2,905 ms; build B loaded at +3,966 ms. |
| After reload | Checked build B Herd and storage. | Herd `Active (0)`; `Failed Write Doe` not present; no saved notice. | `sync_outbox` 0 ops; the failed record was not stored or queued. |

Screenshots: `run3-01-form-filled.png`, `run3-02-save-held.png`, `run3-03-update-card-while-save-held.png`, `run3-04-write-failed-update-waits.png`, `run3-04-after-reload.png`, `run3-05-herd-after-failure-reload.png`.

### Defects

**None.** Nothing was lost, nothing appeared twice, and nothing was shown as saved when it was not.

- Run 1 and Run 2: each record appeared once after reload, with every typed field intact (name, ear number, sex, breed, variety, birth date, weight); both saved notices matched the stored row; `sync_outbox` held 1 op each.
- Run 3: the failed write said `Nothing was saved` and `your typed entries have been kept intact`; the record was absent from Herd after reload and `sync_outbox` held 0 ops.
- No update landed mid-write: in all three runs the page stayed on build A through the held write; the waiting worker was skipped only after the save finished or the failed write settled and the dialog was closed.

**Related earlier page (not edited):** `UPDATE-DURING-SAVE-2026-12-23.md` records the earlier shape 39 repeat walk on `4b2a2d0b9` using `Save a backup` and delete, and the pre-fix `UPDATE-MID-BACKUP-WRITE-1` history. This page walks the typed keeper save on `174e663f0`.

### Screenshots

All 17 PNGs are in `docs/agent/state/shape-39-update-during-save-2026-12-23/`.

![Add Rabbit form with update waiting during held save](shape-39-update-during-save-2026-12-23/run1-02-save-held.png)
![Herd after automatic update to build B](shape-39-update-during-save-2026-12-23/run1-04-after-reload.png)
![Failed write error with typed entries kept](shape-39-update-during-save-2026-12-23/run3-04-write-failed-update-waits.png)

| File | Shows |
| --- | --- |
| `run1-01-form-filled.png` | Typed `Add Rabbit` form for `Waits Whole Doe` before save |
| `run1-02-save-held.png` | Save held mid-write: `Add Rabbit` modal with `Saving Rabbit...` |
| `run1-03-update-card-while-save-held.png` | Same held save with the update card present behind the dialog |
| `run1-04-after-reload.png` | Build B Herd `Active (1)` with `Waits Whole Doe` `UD-1` |
| `run1-05-record-after-reload.png` | Edit form after reload with all typed fields intact |
| `run2-01-form-filled.png` | Typed `Add Rabbit` form for `Activated Doe` |
| `run2-02-save-held.png` | Save held mid-write (Run 2) |
| `run2-03-update-card-while-save-held.png` | Update offered while Run 2 save is held |
| `run2-04-activation-attempt-during-save.png` | Activation attempt during the held save; form still open |
| `run2-04-after-reload.png` | Build B Herd `Active (1)` with `Activated Doe` |
| `run2-05-record-after-reload.png` | Edit form after reload with all typed fields intact |
| `run3-01-form-filled.png` | Typed `Add Rabbit` form for `Failed Write Doe` |
| `run3-02-save-held.png` | Save held mid-write (Run 3) |
| `run3-03-update-card-while-save-held.png` | Update offered while Run 3 save is held |
| `run3-04-write-failed-update-waits.png` | Failed write: alert + dialog error, typed entries kept, card still deferred |
| `run3-04-after-reload.png` | Build B Herd `Active (0)` after the failed write and update |
| `run3-05-herd-after-failure-reload.png` | Herd after reload; `Failed Write Doe` absent |

### Done-when verdict

**Shape 39: MET.** Nothing was lost, nothing was saved twice, nothing was shown as saved when it was not, and no update landed mid-write. Three orderings are recorded with what the keeper saw and the exact words on screen: update offered during a successful typed save; activation attempted during the save (refused while the dialog and write were open); failed write while the update waited. No defect is named.

### Limits

- One headless desktop Chrome 159 at 1280 × 900 on loopback; not a phone, installed PWA, Firefox, Safari or Android WebView.
- Slow writes were injected in the test page by wrapping the browser's OPFS `FileSystemFileHandle.createWritable` close for `/db/pedigree_master.sqlite`; no app file was changed. Run 3 made that close throw `Simulated disk full` (not a browser `QuotaExceededError`).
- The update came from a same-origin marker build B with only the Getting Started heading changed; `version.json` and `status.json` were identical. Focus was script-dispatched through the app's own listener; no real deploy or network loss was used.
- The keeper's own Admin door was not present in the keeper build (`dev false`); the Admin door exists only in the dev-preview build and was not part of this walk. The update prompt was not pressed to completion manually in Run 1; the automatic update policy applied it after the save. In Run 2 activation was attempted and refused; no forced worker skip was used.

## PART 2 — FOR AI / DEVELOPERS

- **Build and profile:** keeper build A from `origin/main` `174e663f0`, base `/`, `assets/index-BhGvXbqF.js` 378,567 B sha256 `57de2a9e…`, `builtAt` `2026-12-23T19:50:53.189Z`, commit `174e663f`, dev false; `sw.js` 39,827 B sha256 `fff4d40de…`; precache 124 entries / 4,649.84 KiB; service worker `activated`, controlling, 124 precache entries. Marker build B `assets/index-mDiDYkPZ.js` 378,566 B sha256 `750bf82a…`, `builtAt` `2026-12-23T19:50:59.059Z`, commit `unknown`, dev false; precache 124 / 4,649.87 KiB. Each run: fresh browser context, `Shape 39 Save Farm`, Rabbit, empty onboarding; 0 console messages, 0 page errors.
- **Run 1 procedure:** fill `Add Rabbit` (`Waits Whole Doe`, `UD-1`, Doe, `New Zealand`, `Red`, `03 / 15 / 2024`, `8.5`); wrap OPFS `createWritable` close to hold `/db/pedigree_master.sqlite`; press `Save Rabbit`; hold seen at +122 ms after click; flip server `active` to `b`; dispatch `window.dispatchEvent(new Event('focus'))`; card found at flip +744 ms with `Update deferred…` and disabled `Finish Editing First`; no reload through 3.4 s; release close at flip +3,421 ms; toast +49 ms; card standard sentence +83 ms; `Applying Update...` +288 ms; reload to build B at +1,376 ms; Herd `Active (1)`; edit form values `Waits Whole Doe`, `UD-1`, `New Zealand`, `Red`, `03`, `15`, `2024`, `8 lb 5 oz`; `sync_outbox` 1. 271 requests.
- **Run 2 procedure:** same with `Activated Doe` / `UD-2`; card at flip +550 ms; while held, DOM click on `Finish Editing First` and real mouse click at its centre (rect x 1070, y 87, 118 × 44) both left `disabled: true`, `opacity: 0.5`, `cursor: not-allowed`, title `Close the active editor dialog first to protect unsaved changes`, dialog open, build A; release at flip +4,523 ms; toast +89 ms; standard card +140 ms; `Applying Update...` +252 ms; build B +1,340 ms; Herd `Active (1)`; edit form values intact; `sync_outbox` 1. 271 requests.
- **Run 3 procedure:** same with `Failed Write Doe` / `UD-3`; card at flip +551 ms; release close with rejection at flip +3,163 ms; alerts by +39 ms (`Could not save Failed Write Doe. Nothing was saved; try again.` plus dialog error `Could not save record to browser storage — your typed entries have been kept intact. Open Recovery & Backups to export or free space, then try again.`); typed input values still all present; card stayed deferred/disabled for >900 ms; close button produced `Close without saving? The changes to "Failed Write Doe" will be lost.`; `Discard changes` closed dialog at release +2,677 ms; card standard prompt; `Applying Update...` +2,905 ms; build B +3,966 ms; Herd `Active (0)`, name count 0, `sync_outbox` 0. 270 requests.
- **Update hook and gate (read, not changed):** app's own focus listener in `initPwaUpdater` (`src/storage/pwaUpdateManager.ts:678-687`) → `checkForPwaUpdateNow()` → `waitingRegistration.update()`; worker install sets `updateAvailable` and calls `scheduleAutoApplyCheck()` (`src/storage/pwaUpdateManager.ts`, `onNeedRefresh` / `installing` `statechange`), `tryAutoApplyUpdate()` (`:330-341`), retry `AUTO_APPLY_RETRY_MS = 250` (`:137`), `isAutoUpdateIdle()` = `!isDatabaseWritePending() && !hasBlockingModalOpen() && !hasActiveFormEditor()` (`:269-271`), `applyPwaUpdateNow({ requireIdle: true })` (`:880-885`). Page posts `SKIP_WAITING`; `src/sw.ts:503-511` calls `skipWaiting()` on that message; `attachControllerChangeReloadGuard()` reloads via `hardReload()` with `?fresh=`.
- **Save write path (read, not changed):** `saveAnimalAction` (`src/hooks/workspaceStore/useAnimalsCrud.ts:92-350`) calls `adapter.saveAnimal(animal)` (`:256`), then `recordOutboxOps` (`:258-...`), then `reloadFromAdapter()` and `localSaveNotice(...)` / `deps.notify(...)` (`:336-346`); catch calls `reportPersistenceFailure(\`save ${animal.name}\`, err)` (`:348`). `writeDatabaseBytes` (`src/storage/databaseStore.ts:298-306`) raises `beginDatabaseWrite()` (`src/storage/databaseChange.ts:112-124`) around `writeDatabaseBytesNow`; `/db` write failure message at `src/storage/databaseStore.ts:373`. `AnimalEditorModal` keeps the dialog open while `onSave` runs, shows `Saving ${speciesProfile.name}...` (`src/components/AnimalEditorModal.tsx:2094`), and on `null` sets `Could not save record to browser storage — your typed entries have been kept intact. Open Recovery & Backups to export or free space, then try again.` (`:1084`); `reportPersistenceFailure` sets the banner `Could not ${actionLabel}. Nothing was saved; try again.` (`src/hooks/useWorkspaceStore.ts:403`). Save toast comes from `useAnimalsCrud.ts:336-346`.
- **Update card (read, not changed):** `src/App.tsx:1117-1143`; `App Update Ready Offline` (`:1117`), deferred sentence when `hasOpenModal` (`:1120-1122`), standard sentence (`:1123`), `disabled={hasOpenModal || databaseWritePending || pwaUpdate.applying}` (`:1130`), button labels `Applying Update...` / `Finish Editing First` / `Apply Update & Reload` (`:1139-1143`). `hasOpenModal` is `openDomModalCount > 0` (`:163`); `databaseWritePending` reads the store (`:164`).
- **Defect ids:** none new. Related historical id `UPDATE-MID-BACKUP-WRITE-1` (fixed before this build, recorded in `UPDATE-DURING-SAVE-2026-12-23.md`) was not seen; no backup write was used in this walk.
- **Screenshots:** 17 PNGs under `docs/agent/state/shape-39-update-during-save-2026-12-23/`; embedded and listed in Part 1.
- **Docs only:** this page, its screenshots folder, its three docs index rows, and one `chats` wire entry. No `src/`, `scripts/` or test file changed by this walk. Admin door exists only in the dev-preview build; the keeper build `dev false` hides it.
- **Checks to run before landing (on this docs change):** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:wire`, `npm run verify:landing-tree`, `npm run verify:gates -- --skip-build`, `git diff --check`.
