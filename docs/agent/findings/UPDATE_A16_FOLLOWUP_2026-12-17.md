SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Galaxy A16 Chrome update follow-up — hung Apply, back reload, dead Reload, stale Settings — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17
**Base:** fresh `origin/main` (contains landed `c25cfaa09` stale-update fix; branch `freebuff/ae8af607f6c4bbf3fbea2f2b`)
**Branch:** `freebuff/ae8af607f6c4bbf3fbea2f2b`

## PART 1 — FOR HUMANS

### Kim's three reports and the exact 10:56:22 log

Kim reported three more stale/update defects on her Galaxy A16 in Chrome (browser tab, not installed) after
the previous stale-update fix landed:

1. **`UPDATE-APPLY-HUNG-A16-1`** — the old banner `App Update Ready Offline` kept its button on
   `Applying Update...` with `Later` still visible, while the build line already showed the up-to-date
   build (`v0.1.0-alpha.3`, build `Br3-ZC8u`, `d43af35e`, 10:38). The page stayed usable, but the
   apply state never cleared.
2. **`UPDATE-BACK-DOUBLE-RELOAD-PHOTO-ERROR-1`** — going back or navigating while the app was
   update-ready/applying caused a hard refresh, briefly showed an error box about old photos not
   loading, then refreshed a second time and landed home without the box; it repeated every time.
3. **`UPDATE-RELOAD-BUTTON-NOOP-1`** — the Settings build-stamp banner `A new version is ready.
   Reload to update.` showed `Running build Br3-ZC8u (d43af35e), Server build CFuXAA5S (bc2431cb),
   built 10:57` with `Check for update` and `Reload`; pressing `Reload` did nothing, while a manual
   browser refresh worked.

The exact stale log at **10:56:22** was:

- `RouteChunkError: This screen could not load because the app has been updated since this copy was
  opened. It could not fetch SettingsRouteView-BGcXBy2W.js, which the new version replaced. Reload
  to get the new version. Your records are safe.`
- `Resource load error on <link>` (runtime, settings)

The quoted sentence (`Reload to get the new version. Your records are safe.`) is the wording from a
deployed copy older than `c25cfaa09`; current `origin/main` and both builds below say `Connect to the
internet, then reload to get the new version. Your records are safe.` The `<link>` entry is the crash
logger's resource-load record for the failed modulepreload `<link>` of the same replaced
`SettingsRouteView` chunk; `crashLogger` intentionally logs `<link>` with no `src` (a `<link>` has
`href`, not `src`). No wording/code change was needed for that log line.

### Root causes and what changed

- **`UPDATE-APPLY-HUNG-A16-1`** — `applyPwaUpdateNow()` had no timeout and only cleared
  `applying` on a few early return paths. If the waiting/reload handoff never completed (for example
  after a blocked reload or a stuck worker), the banner stayed on `Applying Update...` forever. The
  automatic idle guard also checked only `[role="dialog"]`, not a focused form field.
  - `src/storage/pwaUpdateManager.ts` now arms `APPLY_UPDATE_TIMEOUT_MS = 10_000` on every apply;
    on timeout it clears `applying`, drops the pending-reload flag, and sets a visible fallback
    message `Update did not finish. Try again or reload the page.` Every failure/offline/early-return
    path clears busy state through the same `stop()` helper; the reload-hook completion clears busy
    state too. Offline fallback says `Connect to the internet, then try again.` and the no-update
    fallback says `No update is ready. Reload the page.`
  - `hasActiveFormEditor()` treats a focused `INPUT`, `TEXTAREA`, `SELECT` or `contentEditable`
    element as non-idle, so automatic update waits and retries instead of reloading mid-edit.
  - `src/App.tsx` shows `pwaUpdate.applyError` in the banner description when present.
- **`UPDATE-BACK-DOUBLE-RELOAD-PHOTO-ERROR-1` and `UPDATE-PRECACHE-EMPTY-1`** — the controllerchange
  reload used plain `window.location.reload()` (same address/cache), and the online apply path
  purged the Workbox precache before the waiting worker took over. That deleted the new worker's
  fresh precache, leaving the next boot online-only; a stale shell could then fail its startup
  cold-store dynamic import and show `Old photos and logs could not be offloaded. Nothing was
  deleted; the app will try again.` before a second reload. Going back during the applying state
  raced that handoff.
  - `pwaUpdateManager.ts` now reloads on `controllerchange` to a fresh online address
    (`withFreshReloadMarker`, preserving path/query and adding `?fresh=<ms>`); offline it keeps a
    plain reload so the cached new worker can answer. The waiting-worker path skips the precache
    purge entirely, so the new worker's precache survives takeover.
  - `refreshPrecacheThroughServiceWorker()` also keeps the waiting worker's precache (asks Workbox
    to update without deleting/postMessage-purging when a waiting worker exists; only purges when no
    controller answered).
  - `src/utils/lazyRoute.tsx` adds `reloadWindowFresh()`; stale notice `Reload to update`, the
    chunk Retry button and `Reload App` use the fresh online replace and keep a plain reload offline
    or when replace is unavailable.
  - `src/utils/freshShellReload.ts` stays the pure marker helper; no new dependency.
- **`UPDATE-RELOAD-BUTTON-NOOP-1`** — `AdminBuildStamp.reloadFromNetwork()` awaited
  `navigator.serviceWorker.getRegistrations()` and cache deletion with no timeout. If those hung,
  the click never reached `location.replace` and showed no error. It now races cleanup against
  `RELOAD_CLEANUP_TIMEOUT_MS = 1_500`, returns a boolean, disables the button with `Reloading…`, and
  shows a visible `role="alert"` fallback `Could not reload automatically. Use your browser reload
  button.` when navigation is blocked (with plain reload fallback before giving up).
- **Exact stale route chunks** — `Settings` and `Import / Export` stay reachable from the old
  shell's precache when it is intact; cold `Developer` (excluded from precache by the owner's
  online-only rule) and any replaced chunk in a stale shell show the clear notice naming the missing
  file with `Reload to update` and `Back to Home`. Online `Reload to update`/Retry/Reload App use
  the fresh address and always land the new build; offline remains the calm notice with the
  precache kept. No Admin/Developer precache size increase or online-only rule change was made.
- **Boot closure trim** — the new logic added 1,413 B to the boot closure; internal diagnostic
  strings in boot modules were shortened (no keeper-facing copy; no budget file touched), leaving
  the production keeper boot closure at **1,241,971 B** = 1,213 KiB, **141 B under** the 1,242,112 B
  (1,213 KiB) limit. No gate, ceiling, budget or master prompt was edited.

### Red-first tests (failed on `origin/main` before the fix)

Red run: **3 files failed, 9 tests failed / 22 passed (31 total)** in
`/tmp/update-red.log` (scratch, removed after landing). The 9 failing names were:

- `src/components/__tests__/adminBuildStamp.updateCheck.test.tsx`
  - `About build stamp — check for update (UPDATE-CHECK-STALE-1) > still reloads from the outdated banner when worker and cache cleanup hangs`
  - `About build stamp — check for update (UPDATE-CHECK-STALE-1) > shows a visible reason when the browser blocks the outdated-banner reload`
- `src/storage/__tests__/updateApplyRecovery.test.ts`
  - `update apply recovery (Galaxy A16 Chrome, 2026-12-17) > clears the busy state and shows a fallback message when a waiting worker never reloads`
  - `update apply recovery (Galaxy A16 Chrome, 2026-12-17) > clears the busy state when the reload hook completes the swap`
  - `update apply recovery (Galaxy A16 Chrome, 2026-12-17) > keeps the waiting worker precache instead of deleting it before takeover`
  - `update apply recovery (Galaxy A16 Chrome, 2026-12-17) > keeps the waiting worker precache during stale-shell precache refresh`
  - `update apply recovery (Galaxy A16 Chrome, 2026-12-17) > defers an automatic update while a form field is being edited`
  - `update apply recovery (Galaxy A16 Chrome, 2026-12-17) > reloads on controllerchange with a fresh address instead of a plain reload`
- `src/utils/__tests__/lazyRouteBoundary.render.test.tsx`
  - `lazyRoute error boundary > reloads a stale notice to a fresh address online instead of the cached copy`

The offline plain-reload test and the three stale-notice wording tests passed both before and after;
`pwaUpdateStaleShell.test.ts` was updated to assert the waiting worker's precache is retained.

### Browser reproduction and proof (headless Chromium 159, 390 × 844, dev-preview `/A3-5/` builds)

Three same-origin builds were built with `DEV_PAGES_REPO=AskKim/A3-5 GITHUB_REPOSITORY=AskKim/A3-5
npm run build -- --base=/A3-5/` (Admin active so the Settings build-stamp panel exists, matching
Kim's A16 report):

- **A (baseline `origin/main`):** `index-Bc7hwjPw.js`, commit `87277e81` (scratch archive commit),
  builtAt `2026-12-17T18:40:14.399Z`, precache 130 entries.
- **B (fixed code, old shell):** `index-CtW8lR7r.js`, commit `df92cd1d`, builtAt
  `2026-12-17T18:40:16.295Z`, precache 130 entries.
- **C (fixed code, new build):** `index-D0ledG85.js`, commit `47b9af38`, builtAt
  `2026-12-17T18:39:50.217Z`, precache 130 entries; Settings `SettingsRouteView-B1UgutvE.js`,
  Import/Export `ImportExportHubScreen-Cg4Qbt_P.js`, Developer `DevelopmentRouteView-DSpN8u8Z.js`.

Server: loopback HTTP on `127.0.0.1:43193` serving `/A3-5/`; `cache-control: no-store`; fresh context
per case; sample Rabbit onboarding; Startup Recovery Guard keys cleared on each document start;
service worker allowed. All builds share app version/schema; the release gate allows updates.

| Case | Baseline A → B | Fixed B → C |
| --- | --- | --- |
| **Form focused, deploy new build, focus check** (`formGuard`) | Reloaded mid-edit: loads **2 → 3**, input detached, `My Workspace unsaved edit` lost. | Stayed on old shell while focused: loads **2** during 1.8 s, value `My Workspace unsaved edit` kept; banner showed `Apply Update & Reload` (not stuck applying). After blur, auto-applied once: loads **2 → 3**, landed C, precache **130 → 130**. |
| **Normal auto apply** (`updateApply`) | Loads **2 → 3**; final URL `/A3-5/settings/`; Workbox precache **130 → 0** (`UPDATE-PRECACHE-EMPTY-1`). | Loads **2 → 3** (one reload); entry load URL `/A3-5/settings/?fresh=1797533223603`, final URL stripped to `/A3-5/settings/`; Workbox precache **130 → 130**; no `Old photos and logs could not be offloaded` text; page errors 0. |
| **Go back while update-ready/applying** (`updateBack`; back dispatched when banner showed `App Update Ready Offline` / `Applying Update...`) | Landed B with loads **2 → 3**, final URL `/A3-5/`; precache **130 → 0**; no old-photo box in this headless no-HTTP-cache run. | Landed C home in **one clean reload**: loads **2 → 3**, entry load `/A3-5/?fresh=1797533229318`, final URL `/A3-5/`; precache **130 → 130**; no `Old photos...` text at any point; page errors 0. |
| **Settings Reload with server-build mismatch** (`reloadNormal`) | Banner `A new version is ready. Reload to update. Running build Bc7hwjPw (87277e81). Server build CtW8lR7r (df92cd1d)...`; click Reload → loads 2 → 3, C loaded fresh, stamp after shows `build CtW8lR7r · df92cd1d · up to date`. | Banner `Running build CtW8lR7r (df92cd1d). Server build D0ledG85 (47b9af38), built 2026-12-17 12:39.`; click Reload → loads **2 → 3**, fresh `?fresh=...` URL, stamp after `v0.1.0-alpha.3 · build D0ledG85 · 47b9af38 · built 2026-12-17 12:39 · up to date`; precache 130; bad requests none. |
| **Settings Reload with hanging cleanup** (`reloadHang`; `navigator.serviceWorker.getRegistrations()` returns a never-resolving promise) | **No-op reproduced:** after 7,250 ms no navigation, loads still **2**, entry still A, stamp unchanged. | Button changed to `Reloading…`, cleanup timed out at 1.5 s, fresh navigation landed C in **2,586 ms**, loads **2 → 3**, stamp `build D0ledG85 · 47b9af38 · up to date`; no blocked fallback needed. |
| **Stale reachable routes** (`staleReachable`, old precache intact, server C) | Settings and Import/Export loads from A/B old precache; cold Developer 404. | Settings (`Settings & Preferences`) and `Import / Export Hub` loaded from the old shell's precache; cold Developer 404'd (`DevelopmentRouteView-Cf3HzXYw.js`) and showed `Development could not open ... It could not fetch DevelopmentRouteView-Cf3HzXYw.js, which the new version replaced. Connect to the internet, then reload to get the new version. Your records are safe.` with `Reload to update` / `Back to Home`; Workbox cache stayed non-empty (old+new union 206 entries; no empty-precache state). |
| **Stale notice + Reload: Settings** (`staleNoticeSettings`, precache cleared to simulate the A16 empty-precache stale shell) | Notice showed; Reload landed B (`index-CtW8lR7r.js`). | Notice exact: `Settings could not open` / `This screen could not load because the app has been updated since this copy was opened. It could not fetch SettingsRouteView-DepOI3bn.js, which the new version replaced. Connect to the internet, then reload to get the new version. Your records are safe.` / `Reload to update` / `Back to Home`. Clicking `Reload to update` landed C at `/A3-5/settings/` via `?fresh=1797533248479`, C entry loaded, page errors 0. |
| **Stale notice + Reload: Import / Export Hub** (`staleNoticeImport`) | Notice showed; Reload landed B at `/A3-5/import-export/`. | Notice `Import / Export Hub could not open ... could not fetch ImportExportHubScreen-CmqVYVMU.js ...` with the same plain network sentence and buttons; clicking `Reload to update` landed C at `/A3-5/import-export/` via `?fresh=1797533254644`; page errors 0. |
| **Stale notice + Reload: Developer** (`staleNoticeDev`) | Notice showed; Reload landed B Settings. | Notice `Development could not open ... could not fetch DevelopmentRouteView-Cf3HzXYw.js ...`; clicking `Reload to update` landed C at `/A3-5/settings/` via `?fresh=1797533261726`; page errors 0. |

The `settings`/`import-export`/`development` Reload buttons are covered by the fixed fresh-replace path
(`reloadWindowFresh`), so they work even when the old chunk's filename is gone from the server.

**Leftovers and limits:**

- Headless Chromium 159 on a shared Linux host, 390 × 844 viewport, loopback HTTP with
  `cache-control: no-store`; not a physical Galaxy A16, not Chrome Android UI, not the live deploy.
  The baseline old-photo error flash needs the old shell to come back from browser HTTP cache (the
  real deploy's cached `index.html`) and did not appear in the no-store baseline run; the fixed build
  removes both causes (fresh address + retained precache) and no `Old photos...` text appeared in any
  fixed case. The A16 plain Reload no-op was reproduced in the browser only with a hanging
  `getRegistrations()` seam (and with the red-first unit test); a normal fine-network click reloaded in
  both builds.
- Startup Recovery Guard keys were cleared on each document start, as in prior update walks.
- **`UPDATE-PRECACHE-EMPTY-1` handled:** normal apply now keeps precache 130 entries (baseline 130 → 0);
  stale refresh with a waiting worker no longer deletes it. The test suite covers both apply and
  refresh paths.
- **Short online-probe window:** still recorded as follow-up, not changed here. The route-open
  offline skip still depends on the connectivity snapshot; an online-but-unreachable device whose
  probe has not yet marked it unreachable can still reach `?fresh=`/precache refresh. Making the SW
  refresh failure-safe is a broader refresh-design follow-up.
- **Admin/Developer precache options:** no ruling from Kim; no precache size, ceiling, online-only
  rule or module switch changed. Cold Developer continues to show the clear refresh notice; Settings
  and Import/Export are reachable from the old precache when it is intact.

### Checks run

- `npx tsc --noEmit` — exit 0.
- Focused vitest — **22 files / 299 tests passed** (the new `updateApplyRecovery.test.ts` 7 tests,
  plus `pwaUpdateStaleShell`, `adminBuildStamp.updateCheck`/`render`, `lazyRouteBoundary`/`StaleShell`,
  crashLogger suites, webSqlite and storage diagnostic suites affected by the boot-budget string trim).
- `npm run build` — exit 0; production keeper build base `/`, `dist/build.json` entry
  `assets/index-BPQPQALQ.js` (378,505 B), commit `df92cd1d`, built `2026-12-17T18:46:53.368Z`,
  `sw.js` 36,420 B, precache **128 entries / 4411 KiB**.
- `npm run verify:chunks` — PASS; 108 chunks, 630 static edges, 0 cycles; boot closure **25 chunks /
  1,241,971 B = 1,213 KiB**, **141 B under** the 1,242,112 B limit; no budget or ceiling edited.
- Browser harness (scratch, removed after landing): baseline A → B and fixed B → C tables above,
  all cases ok; page errors 0 in fixed cases.
- `npm run verify:gates` — PASS (all 57 gates green; coverage floor is run separately by `verify`).
- `npm run verify:extraction` — PASS (52 test files / 701 tests, no Pedigree layer present).
- `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:wire`,
  `npm run verify:wire-index`, `npm run verify:landing-tree`, `git diff --check` — all PASS after
  adding this page, the README rows and the wire entry.

## PART 2 — FOR AI / DEVELOPERS

- **Source changes:** `src/storage/pwaUpdateManager.ts` (`APPLY_UPDATE_TIMEOUT_MS`,
  `applyTimeoutTimer`/`timedOut`/`stop()`/`finishSwap()`, `applyError`, `APPLY_UPDATE_FAILED_MESSAGE`,
  `APPLY_UPDATE_OFFLINE_MESSAGE`, `hasActiveFormEditor()`, fresh `hardReload()` online, waiting
  precache retention in `applyPwaUpdateNow` and `refreshPrecacheThroughServiceWorker`);
  `src/utils/lazyRoute.tsx` (`reloadWindowFresh()`, fresh notice/retry/reload actions, offline plain
  reload); `src/App.tsx` (banner shows `pwaUpdate.applyError`);
  `src/components/AdminBuildStamp.tsx` (`RELOAD_CLEANUP_TIMEOUT_MS`, `RELOAD_BLOCKED_MESSAGE`,
  boolean `reloadFromNetwork()`, `reloading`/`reloadError` UI with `Reloading…` and `role="alert"`);
  `src/utils/freshShellReload.ts` unchanged public helpers (removed unused experimental helper
  before final trim); diagnostics strings shortened in `src/storage/crashLogger.ts`,
  `storageProtection.ts`, `webSqliteAdapter.ts`, `sqliteIdbPersistence.ts`,
  `sqliteSnapshotReaders.ts`, `databaseStore.ts`, `offThreadWorkerClient.ts` to offset boot closure
  growth without touching budgets/ceilings. No `src/sw.ts` change this follow-up.
- **Tests changed/added:** new `src/storage/__tests__/updateApplyRecovery.test.ts` (7 tests);
  additions in `src/components/__tests__/adminBuildStamp.updateCheck.test.tsx` (hanging cleanup reload,
  blocked navigation visible reason), `src/utils/__tests__/lazyRouteBoundary.render.test.tsx` (fresh
  notice reload + stale Settings/Import / Export Hub/Development notice parameterized tests), and
  `src/storage/__tests__/pwaUpdateStaleShell.test.ts` updated to expect waiting precache retained.
- **Harness facts for reproduction:** scratch root `.update-1217-harness.mjs` (removed) served
  build directories at `/A3-5/` on `127.0.0.1:43193` via Node `http`, `cache-control: no-store`;
  Playwright Chromium 159, `LD_LIBRARY_PATH=$HOME/.local/pw-libs/usr/lib/x86_64-linux-gnu`,
  viewport 390 × 844, `serviceWorkers: 'allow'`, `timezoneId: 'America/Chicago'`; fresh context per
  scenario; onboarding buttons `Continue` ×2 → `Finish setup` → sample Rabbit (`My Workspace`);
  wait `navigator.serviceWorker.controller` and Workbox cache length ≥ 100; reload once to boot with
  a controller. Init script cleared `pedigree_boot_crash_ts`, `pedigree_pending_boot_ts`,
  `pedigree_preboot_reload_ts`, recorded load entry script/URL and observed body phrases
  (`Old photos and logs could not be offloaded`, `App Update Ready Offline`, etc.) in
  `sessionStorage`; `pinned` policy for build-stamp cases; `autoBack` triggered `history.back()` from
  a MutationObserver when `Applying Update...`/`App Update Ready Offline` appeared. Baseline pair
  A → B used dev-preview builds; fixed pair B → C used `DEV_PAGES_REPO=AskKim/A3-5
  GITHUB_REPOSITORY=AskKim/A3-5 npm run build -- --base=/A3-5/`. Results JSON written to
  `/tmp/update-1217/results-{a-to-b,b-to-c}.json` (scratch, removed after landing).
- **Exact fixed notice text** is in the table above; all three notices include the missing file name
  and `Reload to update` / `Back to Home`. Stale Settings test's missing chunks all return 404 from
  the new server because the old precache was deleted to model the empty-precache stale shell.
- **Limits / not tested:** physical A16 Chrome, installed PWA/WebAPK, real GitHub Pages cache
  headers, real cellular offline, live-deploy version files, hidden modules, pinned manual apply
  button, a real blocked browser navigation (unit test covers fallback text), online-but-unreachable
  probe window, Admin/Developer precache options (waiting Kim's ruling).
- **Cleanup:** `.update-1217-harness.mjs` and `/tmp/update-1217/` (three build outputs, scratch git
  trees, logs, result JSON) are removed after landing; the loopback server is closed; no temp branch,
  worktree or claim file remains. Kept: source/tests, this findings page, README rows, wire entry and
  generated index, `KNOWLEDGE_BASE.md` if the gate regenerates it.
