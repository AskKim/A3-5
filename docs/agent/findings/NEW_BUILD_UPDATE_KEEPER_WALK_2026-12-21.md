SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Findings — a new build publishes: what the keeper sees and whether old code can write new data (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** look and record only. One keeper walk at 390 wide while a second build is published on the same origin. No source, copy, test, rule, gate, prompt, workflow or budget changed.
**Base:** fresh `AskKim/A3-5` `main` `d8ce325ca` (`d8ce325c` is the commit the build reports).
**Build walked, before:** production build of `d8ce325c` — `dist/build.json` says `appVersion: 0.1.0-alpha.3`, `commit: d8ce325c`, `builtAt: 2026-12-21T09:13:45.805Z`, `dev: false`, `entry: assets/index-Dd-30VPg.js`.
**Build walked, after:** a marked copy of the same tree (`Getting Started` heading gains ` (second build)`, its own commit `e4f9d2ea`) — `dist/build.json` says `appVersion: 0.1.0-alpha.3`, `commit: e4f9d2ea`, `builtAt: 2026-12-21T09:14:20.348Z`, `dev: false`, `entry: assets/index-DJ74iEWQ.js`.
Both builds carry the same database schema: SQLite `user_version` 19 and backup schema 6. The keeper build hides the Admin build stamp, so the keeper's own screens show no build id; the stamp read here is the entry script the page boots (`<script type="module" src="…assets/index-….js">`) and the deployed `/build.json`.

## PART 1 — FOR HUMANS

I opened the production build at phone width (390 × 844) on the chat preview host, completed Getting Started with the sample herd (`Update Walk Farm`, Rabbit, `Explore with a sample herd`, `327 records across 1 species`), and left the tab on Herd (`/herd/`, `Herd`, `Active (11)`).

### The walk at a glance

| Step | Keeper action | What the keeper sees | Build running |
| --- | --- | --- | --- |
| 1. Load | Open the app, finish setup, open Herd | Getting Started, then `Herd` with `Active (11)` and the sample rows. No build stamp on keeper screens. `/build.json` reports `d8ce325c`, entry `index-Dd-30VPg.js`, built `2026-12-21T09:13:45.805Z`. | **A** `d8ce325c` / `index-Dd-30VPg.js` |
| 2. Publish | Swap the served site to build B. No manual reload. The app's own check runs on window focus / visibility change. | Nothing at first. The new worker installs over about 17 seconds (127 precache entries, 4602.67 KiB over the preview tunnel). Then the card `App Update Ready Offline` appears with `A newer cached version of The Free Pedigree Project is ready. Apply now to reload cleanly across open tabs.` and the button shows `Applying Update...`. After about 1.5 seconds the page reloads itself. | **A** until the reload |
| 3. Reload | The app reloads itself to `/herd/?fresh=…` (no keeper action) | `Herd` loads again with `Active (11)` and the same rows. Page boots `index-DJ74iEWQ.js`; `/build.json` reports `e4f9d2ea`, entry `index-DJ74iEWQ.js`, built `2026-12-21T09:14:20.348Z`. | **B** `e4f9d2ea` / `index-DJ74iEWQ.js` |
| 4. Half-filled form | On B, open `Add Rabbit`, keep the sample-data question open (`Keep both`), type `Half Filled Kit` in `Animal Name`, then publish A and let the app notice | The update installs and waits. The card says `App Update Ready Offline` / `Update deferred while a dialog or editor is open. Save and close your open window before applying so unsaved edits are protected.` The button `Finish Editing First` is disabled; `Later` is offered. The typed name stays `Half Filled Kit` in the open form. | **B** stays while the dialog is open |
| 5. Close the form | Press `Cancel` (the form asks `Discard changes` / `Keep editing`), then press `Discard changes` | The card changes to `App Update Ready Offline` / `A newer cached version … is ready.` with `Apply Update & Reload`, then to `Applying Update...`. About 1.5–1.9 seconds later the page reloads by itself onto A (`index-Dd-30VPg.js`, `d8ce325c`). The typed name was discarded by the keeper's own `Discard changes` press, not by the swap. | **A** after the reload |

### How the app notices a new build

- **Focus / visibility check.** `initPwaUpdater` (`src/storage/pwaUpdateManager.ts`) listens to `window` `focus` and `document` `visibilitychange`. On the default `auto` policy, returning to the tab runs `checkForPwaUpdateNow()`: it fetches `/version.json` and `/status.json` with `cache: 'no-store'` and calls `registration.update()`, which pulls the new `/sw.js`.
- **Service worker install.** The new worker installs its precache, then fires `updatefound` / `onNeedRefresh`. The page marks `updateAvailable` and schedules `applyPwaUpdateNow({ requireIdle: true })`.
- **Idle gate.** The automatic swap runs only when no dialog (`[role="dialog"]`) is open, no input / textarea / select is focused, and no database write is pending. Otherwise it retries every 250 ms until the screen is idle.
- **Swap.** The page sends `SKIP_WAITING` to the waiting worker; `controllerchange` reloads to the same address with a `?fresh=` marker, so the navigation comes from the network and the precache is not the stale copy. A manual browser reload is not required and is not the path the app uses.

### Is the keeper told about a new version?

- **On Herd with no dialog or editor open (the default `auto` policy): no real notice.** A status card appears only while the update is already applying (`Applying Update...`) for about 1.5 seconds, then the page reloads by itself. There is no prompt, no question and no choice to keep the old copy in that case. The card heading reads `App Update Ready Offline` even though the device was online and the swap was going ahead.
- **With a dialog or editor open: yes, clearly.** The keeper sees `Update deferred while a dialog or editor is open…`, the disabled `Finish Editing First` button and a `Later` button. The form keeps its typed values. Once the dialog closes, the app applies the update by itself in about two seconds; the card briefly shows `Apply Update & Reload` first, but no keeper press is needed.
- **`Later` hides the notice for 6 hours** (`UPDATE_NOTICE_REARM_MS` in `src/storage/pwaUpdateManager.ts`); the update card returns on the next focus after that window.

### Data-risk answer

**In this walk: no.** Both builds use the same database schema (SQLite `user_version` 19, backup schema 6), so there was no new data shape. The old copy reloads onto the new copy only when no dialog, editor or write is pending; the Herd rows (`Active (11)`) were the same before and after the swap. No old code wrote new data and no new code wrote old data without the keeper knowing.

**Across a future schema-changing deploy: one narrow path exists, and it is reported here, not fixed.**

1. An old copy can stay open after the new build is published: the keeper keeps a dialog or editor open (the update is deferred, as seen in step 4), or presses `Later`, or a second tab or installed copy stayed on old code.
2. Another tab or an installed copy on the same device loads the new build and migrates the shared database to a higher SQLite `user_version`.
3. The still-open old copy re-reads the newer database bytes from IndexedDB before its next write (`syncFromPersistedStorageIfStaleLocked` in `src/storage/webSqliteAdapter.ts`). That path checks whether the stored version is lower and migrates, but it does not set the newer-schema notice and does not refuse a newer database. Its writes use `INSERT OR REPLACE` with only the columns that build knows (`src/storage/sqliteRowWriters.ts`), so columns added by the newer build are reset to their defaults when that row is saved.
4. The newer-schema warning (`This device's database was written by a newer version of the app … saving from this older build can discard fields the newer one added.`) is set only when a copy opens the database at startup (`initializeLocked`), and it warns in the banner; it does not block saving. An old tab that was already open when the other tab migrated never shows that warning.
5. Separately, the update gate reads `version.json` `schemaVersion` (the backup schema, currently 6) and `minDirectUpgradeSchema`, not the live SQLite `user_version` (19). A deploy that adds SQLite columns without changing the backup schema is not measured by that gate.

This path needs a schema-changing deploy plus an old copy held open on the same device while another copy runs the new build. It did not occur in this walk because the two builds share the schema. No code was changed.

### What this walk could not check

- **A real deploy on the dev site.** The second build was published by swapping the served `dist/` on the same preview origin, the same origin-level effect as a new deploy. No GitHub Pages workflow or production deploy was run.
- **A real installed PWA on a phone.** The walk used the built app in Chromium in the cloud browser at 390 × 844, not an installed Android or iOS app.
- **An actual schema-changing build.** Both builds carried SQLite schema 19 and backup schema 6; the old-code-to-newer-database path is from reading the code paths above, not reproduced with a bumped schema.
- **Saving the half-filled form after deferral.** The form kept its typed name and the swap waited; I did not press `Save Rabbit` while the update was waiting.
- **Keeper Settings at 390.** A Settings check timed out and was not repeated; the keeper build ships the Admin stamp hidden, so the stamp read is from `/build.json` and the entry script.
- **A second open tab and `Later`.** Deferral was checked with one open dialog in one tab; a second tab migrating the database and the 6-hour `Later` window were not run in the browser.

## PART 2 — FOR AI / DEVELOPERS

### Method and measurements

- **Tree:** `/workspace/chats/0c64c27d4a6f93d4ac21528c`, branch `freebuff/0c64c27d4a6f93d4ac21528c`, `HEAD` `d8ce325ca` (`main` at start). `npm ci` from the lockfile; `npm run build` exited 0 (`dist/assets/index-Dd-30VPg.js`, precache 127 entries, 4602.67 KiB, `builtAt 2026-12-21T09:13:45.805Z`).
- **Build B:** `git archive HEAD` into `/tmp/upwalk/tree`, `src/components/GettingStartedScreen.tsx` heading changed to `Welcome to The Free Pedigree Project (second build)`, a new git commit in that temp tree (`e4f9d2ea`), `npm run build` there (`dist/assets/index-DJ74iEWQ.js`, `builtAt 2026-12-21T09:14:20.348Z`, precache 127 entries). Working tree untouched.
- **Serving:** build A copied to `/tmp/upwalk/serve`, `python3 -m http.server 3001 --bind 0.0.0.0`; served to the cloud browser through the chat preview host (`https://pv-0c64c27d4a6f-agent37-875ff957-8c2d-40f5-9d3b-5108bc7f2401.freebuff.site/`) with the chat's browser ticket. Builds were published by replacing `/tmp/upwalk/serve` contents with the other build's `dist/`. When swapping back to the older copy, file mtimes were touched because Python's `http.server` answered the older `sw.js` with `304` against the newer copy's `If-Modified-Since`; after `touch` the worker fetched it and installed. This is a local static-server artifact, not an app result.
- **Browser:** cloud browser Chromium, `page.setViewportSize({ width: 390, height: 844 })` before each read. Clean start: cleared `localStorage`, `sessionStorage`, IndexedDB, Cache Storage and service-worker registrations, reloaded twice, waited for `navigator.serviceWorker.ready` and `navigator.serviceWorker.controller === true`. Onboarding: `Update Walk Farm` → `Continue` → `Keep Rabbit` → `Continue` → `Explore with a sample herd` (default) → `Finish setup`; dismissed the install offer; opened bottom-nav `Herd` (`/herd/`).
- **Focus check:** dispatched the app's real events from the page (`window.dispatchEvent(new Event('focus'))`, `document.dispatchEvent(new Event('visibilitychange'))`); `document.visibilityState` was `visible`. Polled `/build.json` and the page every 100–250 ms.
- **Step 2 timing (A → B on Herd):** at `t=19 ms` still `index-Dd-30VPg.js`, no status card; at `t≈17.0 s` card `App Update Ready Offline … Applying Update...` with entry still `index-Dd-30VPg.js`; at `t≈18.5 s` page on `/herd/?fresh=1797844656120.1` with entry `index-DJ74iEWQ.js`. Service worker registration: one `activated` worker; new worker had installed and taken over. `build.json` now `e4f9d2ea`.
- **Step 4–5 (B → A with open dialog):** opened `Add Rabbit`, clicked `Keep both` on the sample-data question, typed `Half Filled Kit` in `Animal Name` (`input[id="_r_0_-name"]`). Focus check: worker `installing` at `t≈0.55 s`, `waiting: installed` and card `Update deferred while a dialog or editor is open…` at `t≈15.4 s`; dialog stayed open, input value stayed `Half Filled Kit`, `Finish Editing First` disabled, `Later` enabled. Pressing dialog `Cancel` revealed the inline `Discard changes` / `Keep editing` prompt. Pressing `Discard changes` closed the dialog; the card changed to the `Apply Update & Reload` copy at `t≈16 ms`, `Applying Update...` at `t≈233 ms`, and the page reloaded to `index-Dd-30VPg.js` at `t≈1.9 s`; `/build.json` back to `d8ce325c`, URL `/herd/`, Herd rendered.

### Code paths behind the observations (read only, nothing changed)

- **Trigger and idle gate:** `src/storage/pwaUpdateManager.ts` — `initPwaUpdater` adds `focus` / `visibilitychange` listeners; default policy `auto` (`readPersistedUpdatePolicy`); `checkForPwaUpdateNow` fetches `version.json` / `status.json` with `cache: 'no-store'` and calls `waitingRegistration.update()`; `onNeedRefresh` / `installing.state === 'installed'` sets `updateAvailable` and `scheduleAutoApplyCheck()`; `tryAutoApplyUpdate` requires `isAutoUpdateIdle()` = `!isDatabaseWritePending() && !hasBlockingModalOpen() && !hasActiveFormEditor()`; retry every 250 ms (`AUTO_APPLY_RETRY_MS`); `applyPwaUpdateNow` posts `SKIP_WAITING`; `attachControllerChangeReloadGuard` calls `hardReload()` (adds `?fresh=`). `UPDATE_NOTICE_REARM_MS` = 6 hours.
- **Update card:** `src/App.tsx:1029-1115` renders the `App Update Ready Offline` card for policy `auto` when `updateAvailable && !dismissed`; `hasOpenModal` selects the deferred sentence and disabled `Finish Editing First`; the `notify` policy copy is separate. The card's "Offline" word belongs to the auto-policy heading and is shown online too.
- **Service worker navigation:** `src/sw.ts` `respondToNavigation` answers `?fresh=` from the origin first and falls back to the precache; `precacheAndRoute` + `cleanupOutdatedCaches`; `SKIP_WAITING` calls `skipWaiting()`.
- **Newer database warning and write path:** `src/storage/webSqliteAdapter.ts` `initializeLocked` sets `newerSchemaNotice` when `readSqliteUserVersion(db) > SQLITE_SCHEMA_VERSION` (19); `applySchemaMigrations` returns without changes when `currentVersion >= SQLITE_SCHEMA_VERSION`; `syncFromPersistedStorageIfStaleLocked` reloads newer persisted bytes and migrates only when `< SQLITE_SCHEMA_VERSION`, without setting `newerSchemaNotice` or refusing a newer version; row writers in `src/storage/sqliteRowWriters.ts` use `INSERT OR REPLACE INTO …` with the build's own column list. `newerSchemaNotice` is surfaced by `src/hooks/workspaceStore/useStartupHydration.ts` / `startupSchemaNotice.ts` as a banner and does not block writes.
- **Upgrade gate schema:** `src/domain/upgradeGate.ts` compares `CURRENT_BACKUP_SCHEMA_VERSION` (6) with `version.json` `schemaVersion` / `minDirectUpgradeSchema`; `SQLITE_SCHEMA_VERSION` (19) is not read there. `public/version.json` carries `schemaVersion: 6`, `minDirectUpgradeSchema: 4`.
- **Existing coverage:** `npm run check:worker-update` (`scripts/check-worker-update.ts`) builds two trees and checks worker/reload/cache rows on a fixed port; this walk focuses on what a keeper sees at 390, the focus trigger, the open-dialog deferral and the plain data-risk answer.

### Checks and landing

- Docs-only change: this findings page, one row in `docs/agent/README.md`, one row in `docs/README.md`, one line in `docs/agent/LIVE_DOCS.txt`, and one wire entry. No source, test, copy, rule, gate, prompt, workflow or budget file changed.
- `npm run verify:gates` ran on the docs-only tree; scripts and local preview server were stopped and `/tmp/upwalk` removed afterwards.
