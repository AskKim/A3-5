SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# RESCUE-OFFLINE-73 — rescue and recovery pages under a network cut

## PART 1 — FOR HUMANS

Shape 73 opened the rescue and recovery pages with the network cut. It records five defects: two are fixed and three remain open.

## PART 2 — FOR AI / DEVELOPERS

**Date:** 2026-12-27
**Status:** open, none fixed.
**Repo:** `AskKim/A3-5`, base `origin/main` `915411cc2` (contains `72abfe697`)
**Build walked:** production keeper build (`npm run build`), entry `assets/index-C6e-I9h-.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-27T03:29:37.754Z`, `commit` `915411cc`, `dev: false`, base `/`, 121 precache entries, 4654.87 KiB.
**Device and screen:** Cloud preview browser, Chrome/158 UA, viewport 390 × 844 (phone) and 1280 × 900 (desktop), fresh profile, one tab, same-origin content served through the chat preview hostname, service worker active and controlling.

## How the network was cut

The service worker was installed and controlling online, then the network was taken off before every rescue page open: the page and every service-worker target were set offline through CDP `Network.emulateNetworkConditions` and `Network.overrideNetworkState`, and the page context was set offline. The origin request log showed **0 page or asset requests** for every walked row (the only lines were the browser's background `/sw.js` update check and the app's `/build.json` poll, both noted as `OFFLINE-SW-BROWSER-UPDATE-1` in `OFFLINE-SWITCH-RELOAD-REQUESTS-1.md`). The app's own header pill changed to `No Internet` and the Development telemetry changed to `Offline`.

## Pages opened offline

| Page | How reached | Offline result |
| --- | --- | --- |
| Home `/` | Direct open | 200 from the service-worker cache; Home rendered, sample herd present. |
| Settings `/settings/` | Direct open | 200 from cache; Settings rendered, `Tools for troubleshooting` → `Developer` button present. |
| Import/Export `/import-export/` | Direct open, and `02 · Imports` / `01 · System Backup` / `03 · Exporters` / `All Sections` | 200 from cache; System Backup, Restore / Replace (`.JSON / .ZIP`), Replace Workspace (`.SQLITE`) and Merge controls rendered and enabled. |
| `/import-export/?fresh=1` | Direct open while offline | 200 from cache; Import/Export rendered (fresh-reload fallback kept the cached shell). |
| Developer screen | Settings → `Tools for troubleshooting` → `Developer` | Rendered from cache at `/settings/`; title `Development — The Free Pedigree Project`; tabs `Storage & OPFS`, `Runtime & Sync`, `Logs & Support`, `Maintenance & Resets` all rendered with headings, descriptions and buttons; Host Telemetry Summary read `Offline`. Its `Read the Privacy Policy` link hits row 4. |
| 404 document `/not-a-page/`, `/shows/`, `/journal/`, `/calendar/` | Direct open | 404 from the cached `404.html` with plain words: `This page is not here`, the screen list, `click here to open The Free Pedigree Project`, and the Developer link (row 2). Hidden screens say `… is not switched on in this build`. |
| `/?route=development` and `/?route=admin` | Direct open | 200 Home with a plain notice: Development `cannot be opened from a link alone`; admin `needs a screen this app does not include`. |
| Wiped Storage Recovery dialog (`Could Not Find Your Herd`) | Returning-user marker kept, local records removed, reloaded offline | Rendered from cache. Plain options: `Restore from backup file (.JSON, .ZIP or .SQLITE)`, `Start Over with an Empty App`, `Reload Sample Data` (confirm step), `Download Error Logs (.TXT)`. `Confirm Reload Sample Data` worked offline and restored the sample herds. Its `Open the Developer page` link hits row 2. |
| Emergency Cache Reset `/settings/?emergency_reset=true` | Direct open, and Crash boundary `Clear Cache and Reset` target | Page rendered from cache, but see row 3. |

## Defects — one row per defect

| # | Defect id | What the keeper sees offline | Where the keeper reaches it | Cause found | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | `RESCUE-OFFLINE-73-1` | The Admin rescue page is blank: title changes to `Admin — The Free Pedigree Project`, the URL stays where it was, and the screen shows no heading, no sentence and no controls. Same at 390 × 844 and desktop. | Top-bar `Admin` button on every screen, in the production keeper build. (`/admin/` by address answers with the cached 404 document and plain words; `/?route=admin` answers Home with a plain notice.) | `admin` is hidden in the keeper build (`MODULE_STATUS`, `src/app/moduleHiderIds.ts`); hidden omission stubs `AdminScreen` in `src/components/routes/admin.tsx` to `() => null` (`dist/assets/_hidden-screen_hiddenScreens-*.js`), and the Admin chunk is not built or precached. `src/App.tsx` still renders the top-bar Admin button unconditionally and exempts `admin` from the route guard. This contradicts `docs/agent/state/SITE_FIELD_GUIDE.md` §10.1, which says the rescue screens open offline in an installed copy. | **OPEN** |
| 2 | `RESCUE-OFFLINE-73-2` | The `Open the Developer page` rescue link lands on `Page not found` (`/development/`), which shows the same 404 document and the same link again. The Developer page never opens from the rescue link. | `DeveloperRescueLink` on the 404 document, `CrashErrorBoundary`, `DevelopmentErrorBoundary` and `WipedStorageRecoveryModal`; the 404 document's own link; direct `/development/`. | `development` is not in `DEEP_LINKABLE_ROUTE_NAMES` (`src/domain/deepLinkRoutes.ts`), so no `development/index.html` is built and `routeNameFromPathname` rejects it. `respondToNavigation` in `src/sw.ts` treats `/development/` as not-found and answers with cached `404.html`. The Developer page has no path route; it is reachable only by in-app navigation from Settings. `src/app/__tests__/deepLinkRoutes.test.ts` pins `development` as not deep-linkable, and `routeHrefFor('development')` still emits `/development/`. | **FIXED in `19aa7288e` (merge `8fd765a32`)** |
| 3 | `RESCUE-OFFLINE-73-3` | `?emergency_reset=true` loads from the cache, unregisters the service worker and purges the app caches on arrival; its single action `Launch Fresh App` then lands on the browser offline error page `ERR_INTERNET_DISCONNECTED`. The card says `launching fresh below will restore clean startup` and never says the network is needed. The keeper is left with no app until the network returns (records are kept). | Direct `?emergency_reset=true`; `CrashErrorBoundary` → `Clear Cache and Reset`; the boot crash-loop card's reset link. | `public/boot/guard.js`: the `isEmergencyReset` branch calls `purgeSwAndCachesPreservingDb()` immediately and renders the card; its `Launch Fresh App` does `window.location.href = window.location.pathname`. Only the later crash-loop card has an offline branch that says `Connect, then press Reload Clean App`. The emergency card has no offline check and its tests pin the online footer. | **FIXED in `3abbda152` (merge `4dbc65905`)** |
| 4 | `RESCUE-OFFLINE-73-4` | `/privacy.html` returns the browser offline error `net::ERR_INTERNET_DISCONNECTED`: no cached page and no plain sentence. | Developer screen `Read the Privacy Policy`; Settings → About → `Privacy and data map`; desktop footer `Privacy Policy`. | Same as `UPDATE-CHAIN-PRIVACY-OFFLINE-1` (shape 71): `privacy.html` is in `globIgnores` in `vite.config.ts`; `isAppNavigation` in `src/sw.ts` rejects paths whose last segment has an extension. `src/app/__tests__/rescuePrecache.test.ts` pins the exclusion and the precache ceiling is budgeted. | **OPEN** (known defect, same cause) |
| 5 | `RESCUE-OFFLINE-73-5` | `/THIRD_PARTY_NOTICES.txt` returns `net::ERR_INTERNET_DISCONNECTED`: no cached file and no plain sentence. | Settings → About → `Third-party notices`. | Same as `UPDATE-CHAIN-NOTICES-OFFLINE-1` (shape 71): the text file is not precached; the worker treats `.txt` as a file, not an app navigation, and has no offline route for it. | **OPEN** (known defect, same cause) |

## Fix decision for this turn

No code was changed. Row 1 needs a boot-locked `src/App.tsx` change (`BOOT_ENTRY_LOCK_CHECKSUMS` in `src/domain/bootEntryLocks.ts`) or shipping Admin and its precache entries, which touches the pinned precache ceiling. Row 2 needs a new path route for Developer (deep-link allowlist, prerender, worker `SHELL_ROUTES`, pinned route test and precache). Row 3 needs a boot-guard offline branch and copy/test changes in `public/boot/guard.js`. Rows 4 and 5 are the pinned precache exclusions and worker file-path rule from shape 71. None is small and safe without changing a budget, gate or boot lock, so all stay open with the cause recorded. No `AGENTS.md`, prompt, workflow, deploy file, `package.json` gate, budget or `scripts/chunk-budget.json` was changed.

## Checks run

`npm run verify:gates`, `npm run verify:live-docs`, `npm run verify:landing-tree` and `git diff --check` PASS. Docs only.
