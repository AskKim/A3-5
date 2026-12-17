SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Stale update replaced the recovery notice with Page not found — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17
**Base:** fresh `origin/main` (baseline repro `e578e205b`; final merge `bc2431cbd`)
**Branch:** `freebuff/ae8af607f6c4bbf3fbea2f2b`

## PART 1 — FOR HUMANS

### Kim's report and the live log

Kim reported on 2026-12-17 at 09:17 CST that her iPhone installed copy of A3-5 showed a near-blank
`Page not found` page. She had opened the app on **Herd**, tapped **Admin** (the log says `admin`),
and the phone status bar showed **SOS** (no cellular). Back took her to **Settings**, and after that
**Admin** and **Settings** both loaded. Her pre-saved litter was still saved.

Live Diagnostic Logs at **9:17:14 AM** showed two entries:

- `FATAL [react] · admin` — `React Render Crash: RouteChunkError: This screen could not load because the app has been updated since this copy was opened. It could not fetch ., which the new version replaced. Reload to get the new version. Your records are safe.`
- `ERROR [console] · admin` — `This screen could not load because the app has been updated since this copy was opened. It could not fetch ., which the new version replaced. Reload to get the new version. Your records are safe.`

The app detected the stale route chunk and wrote a useful message to the log, but the screen did not
show it. The message also had a blank file name (`could not fetch .`).

### The short answer

Three defects combined to make the failure:

1. **`STALE-NOTICE-REPLACED-BY-404-1`** — offline, the stale-screen recovery still navigated the page
   to `?fresh=<ms>` and cleared the service-worker precache. The `?fresh=` navigation asks the network
   only, the network was down, and the worker answered with the 404 page. That replaced the recovery
   notice. **Fixed** by keeping the notice and the precache while offline.
2. **`STALE-CHUNK-BLANK-FILENAME-1`** — Safari/iOS reports `Importing a module script failed.` with no
   file name. The parser captured the trailing full stop as the file name, giving `could not fetch .`.
   **Fixed**: the parser strips sentence punctuation and requires a real file token, and the sentence
   names `the Admin screen file` when no file name exists. The sentence now also says
   `Connect to the internet, then reload to get the new version. Your records are safe.`
3. **`STALE-ADMIN-DEV-BOUNDARY-1`** — the Admin route (and the other Admin-tool routes) wrapped the
   lazy screen in `DevelopmentErrorBoundary` *outside* the lazy component, so it caught the
   `RouteChunkError` first, logged `FATAL [react]` and showed the developer crash panel instead of the
   calm refresh notice. **Fixed**: the developer boundary re-throws a `RouteChunkError` to the outer
   `RouteErrorBoundary` and does not record it as a React crash.

The immediate failure is fixed on the branch. The wider loading evaluation is recorded below.
**No part of Admin or a cold Developer screen can load offline today without raising the budget or
changing the owner's online-only rule.** Settings and Import/Export already load fully from the
already-loaded old app. The decision needed from Kim is in “Follow-up plan and decision needed”.

### Reproduction with two same-origin builds

Build A (`/tmp/iphone-0917/build-a-fixed`, built from this branch with
`DEV_PAGES_REPO=AskKim/A3-5 GITHUB_REPOSITORY=AskKim/A3-5 npm run build -- --base=/A3-5/`):
`build.json` = `{ "entry": "assets/index-BNgvSa2r.js", "appVersion": "0.1.0-alpha.3", "builtAt": "2026-12-17T16:54:04.927Z", "commit": "99be4244", "dev": false }`;
entry 379,537 B, sha256 `9a71e9c9a0bf7ce84b7e8bbb14dac606db67dc8445e2b1e19ebe6e434a20dd41`;
`sw.js` 36,542 B, sha256 `2404016b4111396d4600d37781e37fa3b59910c5d28bd878a17bcf1c25dccf73`;
precache **130 entries** on the dev-preview build.

Build B (`/tmp/iphone-0917/build-b-fixed`, a scratch copy of the fixed files with visible marker words):
`build.json` = `{ "entry": "assets/index-CLQbPXLX.js", "appVersion": "0.1.0-alpha.3", "builtAt": "2026-12-17T16:54:06.513Z", "commit": "unknown", "dev": false }`;
entry 379,566 B, sha256 `3a8d60383daea8eb9e7798583487e32f68470f575896113113c23fb4536a9738`;
`sw.js` 36,542 B, sha256 `0730a86e7e272e891b65395b62bf731b380a63b5bfbac43214c2f05bab085f12`.
Marker differences: Admin description `(second build)`, Settings title `Settings (second build)`,
Herd heading `Herd (second build)`, `data-build="b"`.

Method: loopback HTTP server on `127.0.0.1:43192`, base `/A3-5/`, viewport **390 × 844**, headless
Chromium (Chrome for Testing 159) with service workers allowed. Fresh context finishes sample Rabbit
onboarding, opens Herd, waits for the service worker controller, reloads once, then switches the
server to build B. Offline is both `context.setOffline(true)` (`navigator.onLine = false`) and a
server-side socket destroy, because Playwright `setOffline` alone does not stop service-worker
network fetches. Startup Recovery Guard keys are cleared on each document start.

**Baseline on unmodified `origin/main` (`e578e205b`), old builds** (same harness):

- Offline Admin from Herd: after the tap, URL became `/A3-5/herd/?fresh=1797522492796`, title
  `Page not found — The Free Pedigree Project`, h1 `Page not found`, body only `Page not found`,
  and the Workbox precache dropped from **130 entries to 0** (`workbox-precache-v2` cache existed
  with 130, then 0; all caches empty). Network failed on `AdminScreen-uVPd_qko.js` with
  `net::ERR_INTERNET_DISCONNECTED`.
- Offline Developer from Settings: same `?fresh` address and `Page not found`; precache emptied.
- Offline Settings and Import/Export from the already-loaded A shell loaded from the precache with
  130 entries intact.
- Online Admin: auto reload to `?fresh` fetched B shell and landed on B Herd
  (`Herd (second build)`); online Settings showed A then B after auto update.

### Screen-by-screen evaluation in the stale state

Fixed builds A → B, offline (socket down + `navigator.onLine = false`) unless noted. Every screen was
walked at 390 × 844. “A cached” means the old app copy loaded from the precache or runtime cache.
No screen showed `Page not found`; every screen that cannot load in A now shows the calm refresh
notice with `Reload to update`, `Back to Home`, the missing file name and
`Connect to the internet, then reload to get the new version. Your records are safe.`

| Area and screen/part | Result in stale state | Detail |
| --- | --- | --- |
| **Settings top panel and Quick Launchers** | **Loads A cached** | `Settings & Preferences`; `Open All (6 closed)`, `Hide Top Panel`, `Import / Export & Backup`, `Developer`, `Admin`, `About` all present; build stamp shows A `build BNgvSa2r · 99be4244`. |
| Settings section `identity` | **Loads A cached** | `Farm & Breeder Identity`; form present. |
| Settings section `species_standards` | **Loads A cached** | `Species & Pedigree Standards`. |
| Settings section `appearance` | **Loads A cached** | `Appearance & Custom Color Studio`. |
| Settings section `calendar` | **Loads A cached** | `Calendar Integration & Task Alarms` (`Two-way`). |
| Settings section `storage_memory` | **Loads A cached** | `Device Storage, Photos & Memory`; `Erase everything in this browser` control present. |
| Settings section `backup_install_shortcuts` | **Loads A cached** | `Backup, Install & Shortcuts`; includes Keyboard Navigation Shortcuts and `Shortcuts (?)`; `ShortcutsHelpDialog-BbscWCPp.js` is precached. |
| Settings → About dialog | **Loads A cached** | `The Free Pedigree Project v0.1.0-alpha.3`, pillars and links dialog opened and closed; no refresh notice. |
| Settings → Health Library / Help Guides | **Not offered** | Hidden modules by default (`healthReference: 'hidden'`, `documentation: 'hidden'` in `src/app/moduleHiderIds.ts`), so the launchers are absent; `HealthReferenceModal` / `HelpDocumentationModal` lazy chunks are also hidden. |
| Settings → Developer (warm: opened before deploy) | **Loads A cached** | Verified separately: `DevelopmentRouteView-pSTtaCq9.js` was in `on-demand-chunks` from the earlier open; after B deployed offline, all four tabs loaded from A: `Storage & OPFS` (`Storage Protection & Quota Pre-Flight`, `OPFS Namespace & Canary Inspector`, `Database Collection Footprint & Rolling Mirrors`), `Runtime & Sync` (`Connectivity Governor & Clock Causality`, `App Update Policy & Release Gate Inspector`, `Browser Capability Matrix & Worker Pool Control`), `Logs & Support` (`Diagnostic & Crash Logs · Support Bundle`, `Boot and crash log`, `Manual Diagnostic Event`), `Maintenance & Resets` (`Database Health, Photo Pruner & Cache Recovery`, `Safeguarded Cache, Sync & Data Reset Controls`). |
| Settings → Developer (cold: never opened) | **Needs new build → notice** | Title `Development — The Free Pedigree Project`; heading `Development could not open`; notice says `It could not fetch DevelopmentRouteView-pSTtaCq9.js, which the new version replaced. Connect to the internet, then reload to get the new version. Your records are safe.` with `Reload to update` and `Back to Home`; no `Page not found`, no dev crash panel. Back returned to A Settings. |
| Settings → Import / Export Hub (`All Sections`) | **Loads A cached** | `Import / Export Hub`; `System Backup`, `Local Backups (1)`, `Imports`, `2A · Native Restore, Merge & Herd Roster CSV`, `External Platform Importer`, `Date window`, `Match chores from your breeding calendar`. |
| Import / Export tab `01 · System Backup` | **Loads A cached** | `System Backup`, `Local Backups (1)`. |
| Import / Export tab `02 · Imports` | **Loads A cached** | `Imports`, `2A · Native Restore, Merge & Herd Roster CSV`, `External Platform Importer`, `Date window`, `Match chores from your breeding calendar`. |
| Import / Export tab `03 · Exporters` | **Loads A cached** | `Exporters (Non-Native Formats)`, `Herd Roster Spreadsheet`, `Kindling & Litter Records Spreadsheet`, `Task List Spreadsheet`, `Handover Pack`, `Formal Pedigree`. |
| Import / Export tab `Sync / Multi-Device` | **Not offered** | `p2p-sync` and `cloud-sync` are hidden in the dev-preview build (`syncEnabled = false`), so the tab is absent. |
| Import / Export → Back to Settings | **Works** | Returned to A `Settings & Preferences`. |
| Settings → Admin | **Needs new build → notice** | Title `Admin — The Free Pedigree Project`; heading `Admin could not open`; notice says `It could not fetch AdminScreen-D_L19GQc.js, which the new version replaced. Connect to the internet, then reload to get the new version. Your records are safe.` with `Reload to update` and `Back to Home`; no `Page not found`, no dev crash panel. Browser Back returned to A Settings. |
| Admin from Herd (Kim's tap) | **Needs new build → notice** | Same notice at the same URL `/A3-5/herd/`; no document navigation; precache stayed **130 entries**; diagnostic ring recorded `warn` `Route "Admin" needs reload: AdminScreen-D_L19GQc.js missing`, not `FATAL [react]`; console printed the `RouteChunkError` stack and failed resource, page errors 0. |
| Admin: Project state, Rules an agent follows, Needs the owner, Admin tools (Prompts, Suggestion backlog, Workflows, Human attention, Lost & Found, Storage Stress, Run page), Hide Module Helper, Documentation dialogs | **All inside the missing Admin chore/child chunks** | None are present in the A shell; the A shell has no Admin screen file, no Admin runtime cache (`vite.config.ts` excludes `AdminScreen-*`, `AdminWorkflowsScreen-*`, `HideModuleHelperPage-*`, `SuggestionsBacklogScreen-*`, `PromptsDirectoryScreen-*` under the owner's online-only rule). All need the refresh, so the calm notice covers them. After reconnect + `Reload to update`, Admin opened on B with `The owner's tools in one room (second build)` and headings `Admin`, `Project state`, `Rules an agent follows`, `Needs the owner (64)`, `Admin tools`, `Hide Module Helper`, `Documentation`. |
| Admin child routes (Prompts Directory, Suggestion Backlog, Workflows, Hide Module Helper, Human Attention, Lost & Found, Storage Stress, Run page) | **Need new build** | Their chunks are excluded from precache (same owner rule) and are not in A's shell; they require the new build like the Admin room. |
| Back from the notice | **Works** | From Herd → Admin notice, `history.back()` returned to A `Herd` with no notice and no crash. From Settings → Admin or Developer notice, `history.back()` returned to A Settings. |
| Reload to update after network returns | **Works** | Reconnected (`context.setOffline(false)` and socket restored) and tapped `Reload to update`: page reloaded onto B `Herd (second build)`; tapping Admin loaded B Admin (`(second build)`). Cold online Developer tap auto-reloaded to B `Settings (second build)` at the current address, so the user taps Developer again on the new build. |

### What was fixed

- `src/utils/lazyRoute.tsx`
  - `extractChunkFileName`: Safari's `Importing a module script failed.` matches with no token because
    the pattern rejects a leading full stop (`[^\s.]\S*`); the fallback is `the <Route> screen file`,
    never `.`.
  - `routeChunkSentence`: always uses the provided whole file name and says `Connect to the internet,
    then reload to get the new version. Your records are safe.` The failed-route fallback names
    `the <Route> screen file`.
  - `loadWithSingleRetry`: computes `online` from the existing host hook
    `activeChunkReloadDefaults.isOnline` (wired in production to `getEffectiveOnlineStatus`, which
    covers `navigator.onLine === false`, Manual Offline Mode and a probe marked unreachable). Offline,
    shell detection stays `unknown` and `recoverFreshShellOnce` is not called on either stale/failed
    path, so no `?fresh=` navigation, no reload marker and no precache refresh happen; the notice keeps
    the precache. Online recovery is unchanged. Existing `applyPwaUpdateNow` already guards its
    precache purge with `getEffectiveOnlineStatus`, so an offline Reload keeps the cache.
  - Internal warning/retry diagnostic strings were shortened to fit the boot closure budget (for
    example `Route "Admin" needs reload: AdminScreen-D_L19GQc.js missing`); no keeper-facing notice
    wording was shortened.
- `src/sw.ts`: the `PEDIGREE_REFRESH_PRECACHE` message handler replies
  `{ type: PEDIGREE_REFRESH_PRECACHE_DONE, cleared: 0, offline: true }` and returns before deleting
  caches when `navigator.onLine === false`.
- `src/components/DevelopmentErrorBoundary.tsx`: ignores `RouteChunkError` in `componentDidCatch`
  (no `recordReactCrash`, no `FATAL [react]`) and rethrows it from `render`, so the outer
  `RouteErrorBoundary` shows the calm notice.
- `src/storage/pwaUpdateManager.ts`: no change; its existing offline purge guard is used.

No gates, ceilings, budgets, master prompt or live-repo files changed. Existing online recovery tests
still pass; the new branch is the offline skip of native recovery via the existing host hook.

### Red-first tests (failed on current `origin/main` before the fix)

- `src/utils/__tests__/lazyRouteStaleShell.test.tsx`
  - `names the screen instead of a blank full stop when Safari reports a module script failure` —
    failed on main with `fileName === '.'`.
  - `keeps the notice on screen without reloading or clearing the precache while offline` — sets the
    host hook `isOnline: () => false` and failed on main because `onRefreshPrecache` was called once.
- `src/components/__tests__/DevelopmentErrorBoundary.render.test.tsx`
  - `passes a route chunk update failure to the outer refresh notice instead of the crash panel` —
    failed on main because the `role="alert"` developer crash panel rendered in place of the notice.
- Added `src/__tests__/serviceWorker.test.ts`:
  - `keeps the precache when a fresh-precache request arrives while offline` — covers the SW offline
    guard; passes with the fix (40 tests in that file).

### Proof on the fixed tree

- Focused tests: 7 files, **77 tests passed**:
  `lazyRouteStaleShell.test.tsx`, `DevelopmentErrorBoundary.render.test.tsx`,
  `lazyRouteBoundary.render.test.tsx`, `lazyRoute.test.ts`, `serviceWorker.test.ts`,
  `pwaUpdateStaleShell.test.ts`, `offlineNet2StaleShell.test.ts`.
- `npx tsc --noEmit`: exit 0.
- `npm run build`: exit 0; production keeper build precache **128 entries (4407.81 KiB)**.
- `npm run verify:chunks`: PASS; production keeper build (base `/`) 108 chunks, 630 static edges, 0
  cycles, largest 370 KiB, boot closure 25 chunks / **1,242,095 B** (17 B under the 1,213 KiB limit of
  1,242,112 B). The first landing was quarantined for 1,214 KiB > 1,213 KiB; trimming the boot
  closure fixed it without changing any budget or ceiling.
- `npm run verify:gates`: PASS after regenerating `KNOWLEDGE_BASE.md` with `npm run knowledge:write`.
- `npm run verify:extraction`: PASS (52 test files / 697 tests).
- Browser verification (fixed A → B, 390 × 844): offline Admin notice, Back, reconnect + Reload to
  update → B Herd → B Admin; offline Settings all 6 sections + About + Import/Export hub all tabs;
  offline cold Developer notice; offline warm Developer all 4 tabs; online Admin/Settings auto update;
  no `Page not found`, no developer crash panel, no document navigation on offline notice, precache
  stayed 130 at notice; 7 screenshots taken in scratch (`shots-fixed/`), exact words recorded here.

### Limits and existing side finding

- Headless Chromium 159 on a shared Linux host, viewport 390 × 844, loopback HTTP on `127.0.0.1:43192`,
  dev-preview `/A3-5/` build (Admin active). This is not a physical iPhone, not installed iOS Safari,
  and not a real deploy. Network cut set `navigator.onLine = false` and destroyed sockets; guard keys
  were cleared on each document start.
- **Online-but-unreachable network:** the route-open offline skip uses the host's effective online
  status, which covers `navigator.onLine === false`, Manual Offline Mode and a probe recorded as
  unreachable. If packets fail while the browser still reports online and no probe has marked the
  device unreachable yet, `?fresh=` and the precache refresh can still run; a follow-up should make
  the SW precache refresh failure-safe rather than relying on the connectivity snapshot.
- **`UPDATE-PRECACHE-EMPTY-1` (already recorded in `OFFLINE_SWITCH_UPDATE_2026-12-17.md`):** after the
  online `Reload to update` completed, the Workbox precache in this harness was 0 entries (the new
  build had loaded from network); the new worker's install fill was not observed before the context
  closed. Not fixed here; follow-up together with the update path.
- Hidden-by-default modules (Health Library, Help Guides, Sync / Multi-Device) were not reachable in
  this dev-preview state, so their stale-screen behavior was not walked.
- Startup Recovery Guard keys were cleared on each document start; a real keeper reloading several
  times within 60 seconds may meet the guard.

### Follow-up plan and decision needed

**Decision needed from Kim before any further loading split:** the stale update cannot load Admin or a
cold Developer screen from the old app because their code is not in the old app's precache or runtime
cache. The files left out by `vite.config.ts` are:

- `AdminScreen-D_L19GQc.js` 173,247 B, `AdminWorkflowsScreen-BlHGDY1e.js` 24,324 B,
  `HideModuleHelperPage-C0MX6W73.js` 75,494 B, `SuggestionsBacklogScreen-UjR6sXGo.js` 36,034 B,
  `PromptsDirectoryScreen-R1EJqoXR.js` 25,077 B (Admin cluster ~334 KB raw; the config comment calls
  the owner rule online-only: "~141 KiB off the install budget", no runtime cache).
- `DevelopmentRouteView-pSTtaCq9.js` 154,277 B.

The production keeper precache is already **128 entries / 4408.50 KiB** near the recorded 4439 KiB
ceiling, and the owner rule deliberately excludes these chunks. Therefore the safe choice near the
tag is to keep the fixes above and decide on one of these options:

1. **Keep online-only / cold-refresh (no budget change):** accept the calm refresh notice for Admin
   and cold Developer; warm Developer works if opened before the update. (Current state.)
2. **Precache Developer (and/or a read-only Developer subset):** needs an owner-approved precache
   ceiling raise of at least ~154 KiB for the whole Developer chunk, or a split of the 4 tabs into
   smaller chunks so `Logs & Support` and read-only status can load offline without maintenance
   tools; requires build/ceiling follow-up, not safe near tag.
3. **Precache Admin or a read-only Admin summary:** needs an explicit change to the owner online-only
   rule plus ~334 KiB of ceiling (or a split of Admin into small read-only tiles such as Project
   state / Documentation); not safe near tag. Admin child routes would stay refresh-required unless
   split too.
4. **Failure-safe SW refresh:** move the precache delete after a successful fresh worker install /
   verified `?fresh` response, and re-check the `UPDATE-PRECACHE-EMPTY-1` behavior, so an
   online-but-unreachable phone never loses the only offline copy.

Concrete first follow-up after Kim's decision: for option 2/3, extract the read-only panels into small
lazy chunks with their own precache entries under a new approved ceiling; add the offline stale-shell
test per chunk; and re-run the same A → B harness at 390 × 844 offline to prove each panel loads from
the old build or shows the notice. Until then, this page records the evaluation and lands the
immediate fix only.

### Cleanup

Scratch `/tmp/iphone-0917/` (two old build outputs, two fixed build outputs, marker tree, harnesses,
results JSON, logs, screenshots) is removed after landing; the loopback server is closed. Only this
findings page, `KNOWLEDGE_BASE.md`, the two README index rows and the wire entry remain from this
work, together with the source and test edits on the branch.

### Resolution — ADMIN-DEV-BULLETPROOF-1 (2026-12-17)

Kim ruled on 2026-12-17: "admin and dev have to be bullet proof, we can't do a rescue if we can't
get in." Her ruling overrides the earlier online-only owner rule for Admin and Developer only. The
follow-up landed on `origin/main` on 2026-12-17:

- `vite.config.ts` no longer ignores `AdminScreen-*`, `AdminWorkflowsScreen-*`,
  `HideModuleHelperPage-*`, `SuggestionsBacklogScreen-*`, `PromptsDirectoryScreen-*` or
  `DevelopmentRouteView-*`. The other `globIgnores` entries (screenshots, privacy, desktop print,
splash, OCR, prerendered screen pages) stay. The Admin child pages (Human Attention, Lost &
  Found, Storage Stress, Run page, Installer builds, Documentation dialogs) are bundled into the
  Admin chunk and are offline too. Admin stays `hidden` in the keeper build because `MODULE_STATUS`
is unchanged.
- `scripts/chunk-budget.json`: dev preview precache ceiling raised from 131 entries / 4,439 KiB to
  137 entries / 4,935 KiB; keeper raised from 132 / 4,488 to 133 / 4,639, both with the measured
  reason naming Kim's ruling. Measured keeper build before: 128 entries / 4,411 KiB; after: 129 /
  4,562 KiB (+1 entry, +151 KiB, `DevelopmentRouteView` only because Admin is hidden there).
  Measured dev preview build before: 130 entries / 4,414 KiB; after: 136 / 4,910 KiB (+6 entries,
  +496 KiB: Admin cluster 353,121 B + Developer 154,272 B). Boot ceilings are unchanged: keeper
  boot 25 chunks / 1,241,537 B (1,213 KiB, 575 B under 1,242,112 B); dev preview boot 25 chunks /
  1,244,375 B (1,216 KiB, 1,833 B under the 1,217 KiB allowance). No chunk split was needed.
- `src/sw.ts` and `src/storage/pwaUpdateManager.ts` (option 4): the fresh-precache refresh never
  deletes the old precache. The worker asks `registration.update()`, reports `cleared: 0` and
  whether a fresh worker appeared (`refreshed`), and keeps the old cache whether the update fails
  (online but unreachable) or succeeds; the new worker fills its precache on install. The page no
  longer purges as a timeout/no-worker fallback. `UPDATE-PRECACHE-EMPTY-1` still holds: the waiting
  worker's precache is kept in `applyPwaUpdateNow`, and the online update walk kept a non-empty
  precache.
- Red-first: `src/app/__tests__/rescuePrecache.test.ts` failed on current `main` (2 of 4 tests: the
  rescue globs were in `globIgnores`, and the budget reasons lacked Kim's ruling). Focused tests:
  `rescuePrecache.test.ts`, `src/__tests__/serviceWorker.test.ts` (new refresh-ordering tests),
  `src/storage/__tests__/updateApplyRecovery.test.ts` (timeout keeps the only offline copy),
  `src/storage/__tests__/pwaUpdateRemainder.test.ts` — 4 files / 68 tests passed.
- Stale two-build browser harness at 390 × 844 (dev preview base `/A3-5/`, build A vs build B with
  `(second build)` markers in Admin and Development, offline via `context.setOffline(true)` plus
  socket destroy): 56/56 checks passed, 0 network requests during the walk, 0 console errors.
  Offline from old build A: Admin and all child doors/panels (Prompts directory, Suggestion backlog,
  Workflows, Hide Module Helper, Human attention, Lost & Found, Storage Stress, Installer builds,
  Run page, Documentation dialog) opened with the old marker; cold Developer and all four tabs
  (Storage & OPFS, Runtime & Sync, Logs & Support, Maintenance & Resets) opened from the old copy;
  no refresh notice, no Page not found, no `(second build)` text, precache stayed 136 entries.
  Online reconnect reloaded onto build B with a non-empty precache (217 entries during the check).
- Not tested: physical iPhone/PWA install, real deploy/CDN, online-but-unreachable stale-refresh in
  a browser (covered by SW/page unit tests).

## PART 2 — FOR AI / DEVELOPERS

- **Base and builds:** fresh `origin/main` (baseline repro `e578e205b`; final merge `bc2431cbd`);
  branch `freebuff/ae8af607f6c4bbf3fbea2f2b`. Build A built the verified working tree on branch tip
  `99be4244f` with `DEV_PAGES_REPO=AskKim/A3-5 GITHUB_REPOSITORY=AskKim/A3-5 npm run build --
  --base=/A3-5/` (entry `assets/index-BNgvSa2r.js`, 379,537 B, sha256
  `9a71e9c9a0bf7ce84b7e8bbb14dac606db67dc8445e2b1e19ebe6e434a20dd41`, `sw.js` 36,542 B, sha256
  `2404016b4111396d4600d37781e37fa3b59910c5d28bd878a17bcf1c25dccf73`, precache 130 entries on
  dev preview). Build B reused the marker tree at `/tmp/iphone-0917/tree-b` with the final fixed
  `lazyRoute.tsx` and reverted `pwaUpdateManager.ts` copied in, built with the same base/env; entry
  `assets/index-CLQbPXLX.js`, 379,566 B, sha256
  `3a8d60383daea8eb9e7798583487e32f68470f575896113113c23fb4536a9738`, `sw.js` 36,542 B, sha256
  `0730a86e7e272e891b65395b62bf731b380a63b5bfbac43214c2f05bab085f12`; `build.json` has commit
  `unknown` and `builtAt` `2026-12-17T16:54:06.513Z`. Marker chunks:
  A `AdminScreen-D_L19GQc.js`, `DevelopmentRouteView-pSTtaCq9.js`,
  `ImportExportHubScreen-CW6_EyLQ.js`, `SettingsRouteView-Jh9xfpUQ.js`;
  B `AdminScreen-BiVdXrQO.js`, `DevelopmentRouteView-4T1x75yf.js`,
  `ImportExportHubScreen-BCK2T6H-.js`, `SettingsRouteView-BbIvSKwE.js`.
- **Harness:** `/tmp/iphone-0917/verify.mjs` (scratch; removed), plain Node `http` server on
  `127.0.0.1:43192` serving A or B at `/A3-5/`; offline flag destroys sockets and (`context.setOffline(true)`)
  sets `navigator.onLine = false`; `addInitScript` clears `pedigree_boot_crash_ts`,
  `pedigree_pending_boot_ts`, `pedigree_preboot_reload_ts`; Playwright Chromium
  `--no-sandbox --disable-dev-shm-usage --disable-gpu`, viewport 390 × 844, `serviceWorkers: 'allow'`,
  timezone `America/Chicago`; cases: offlineAdmin, offlineSettings, onlineAdmin, onlineSettings,
  developerWarmCache, developerWarmWalk, onlineDeveloperCold. Results JSON
  `/tmp/iphone-0917/verify-results.json` (scratch). Diagnostic ring key
  `a3-5__pedigree_crash_ring_v1`; after the fix the route failure is logged as
  `level: "warn", category: "runtime", route: "admin"`,
  `message: 'Route "Admin" needs reload: AdminScreen-D_L19GQc.js missing'`.
- **Exact notice text (offline Admin from Herd):**
  `Admin could not open` / `This screen could not load because the app has been updated since this
  copy was opened. It could not fetch AdminScreen-D_L19GQc.js, which the new version replaced.
  Connect to the internet, then reload to get the new version. Your records are safe.` / buttons
  `Reload to update` and `Back to Home`. URL stayed `/A3-5/herd/`; document request log had only
  initial `/A3-5/` and `/A3-5/herd/`; `workbox-precache-v2-http://127.0.0.1:43192/A3-5/` stayed 130
  entries at the notice; page errors 0; no response status ≥ 400 in the offlineAdmin case (failed
  requests only `net::ERR_INTERNET_DISCONNECTED` on the chunk and `/sw.js` probe).
- **Cache details after reload:** while offline at notice, precache 130 with no `AdminScreen` or
  `DevelopmentRouteView` entries; after warm Developer, `on-demand-chunks` held one entry
  (`DevelopmentRouteView-pSTtaCq9.js`) and precache stayed 130; after reconnect + Reload to update,
  precache was 0 (new build served from network; matches `UPDATE-PRECACHE-EMPTY-1`).
- **Files changed:** `src/utils/lazyRoute.tsx` (`extractChunkFileName`, `routeChunkSentence`,
  `loadWithSingleRetry` offline skip via `isOnline`, shortened internal diagnostics),
  `src/components/DevelopmentErrorBoundary.tsx` (`componentDidCatch`/`render` for `RouteChunkError`),
  `src/sw.ts` (offline guard in `PEDIGREE_REFRESH_PRECACHE`), three test files above,
  `KNOWLEDGE_BASE.md` regenerated by `npm run knowledge:write`, this page, two README rows, wire entry.
- **Tests:** red-first on `e578e205b` — `lazyRouteStaleShell.test.tsx` two new tests failed
  (`fileName` `.`; `onRefreshPrecache` called 1×), `DevelopmentErrorBoundary.render.test.tsx` new
  test failed (dev crash panel `role="alert"` rendered). Green after fix: 7 files / 77 tests. SW test
  added to `src/__tests__/serviceWorker.test.ts` (file total 40 tests). `npx tsc --noEmit` exit 0;
  `npm run build` exit 0; `npm run verify:gates` PASS after `npm run knowledge:write`.
- **Not tested:** iOS Safari's real `Importing a module script failed.` browser message (covered by
  unit test with the exact Safari string), physical iPhone/PWA install, real cellular SOS, real
  deploy/CDN, online-but-unreachable network, hidden modules Health Library/Help Guides/Sync, Admin
  warm runtime cache (none exists per config), repeated reload guard behavior, `UPDATE-PRECACHE-EMPTY-1`
  install completion.
- **Checks run for this change:** focused vitest (7 files / 77 tests), `npx tsc --noEmit`,
  `npm run verify:chunks`, `npm run verify:extraction`,
  `npm run build`, `npm run knowledge:write`, `npm run verify:gates`, docs/wire checks as listed in
  final checks after landing.
