SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Network and update edge cases — fresh-eyes game — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This page is the “what else could go wrong” game for A3-5’s network and update handling, from Kim at 17:32 and 17:35 and shape 77 in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`. It starts from fresh `origin/main` `375a04346`, reads the two existing network findings pages and the plan `docs/plans/workorder-network-gain-loss-1.yaml`, then lists new state chains that are not already cases on those pages. Each idea was tested against the code and, where useful, a temporary focused test. No app code was changed.

**Counts:** **40 ideas**; **7 real defects** recorded as `NETWORK-GAIN-LOSS-1-H` through `-N`; **33 ruled out** with the reason and check below. The two existing network findings pages were not edited. The new defects are recorded for the network chat to fix; none was fixed in this job.

**Base and method:** branch `docs/network-edge-cases-2026-12-17` from fresh `origin/main` `375a04346`; source inspection across `pwaUpdateManager.ts`, `sw.ts`, `storageProtection.ts`, `weatherForecast.ts`, `cloudAppFolderSync.ts`, `lazyRoute.tsx`, `staleShell.ts`, `freshShellReload.ts`, `incomingFile.tsx`, `shareTargetIntake.ts`, `useSyncActions.ts`, `webFileActions.ts`, `AdminBuildStamp.tsx`, `LostAndFoundPage.tsx`, `PromptsDirectoryScreen.tsx`, `DevBuildBanner.tsx`, `crossTabSync.ts` and the update/weather/service-worker tests; seven temporary jsdom/vitest probes were run and all seven failed on the current code, proving the defects. The temporary test files were removed before landing. No live 390 x 844 browser walk was run for these new chains; the evidence is code plus focused tests.

### The 40 ideas

| # | Idea / state chain | Check | Result |
| --- | --- | --- | --- |
| 1 | First visit: page boots with no controller, the first worker claims it, a later update waits, Apply sends `SKIP_WAITING`, and `controllerchange` is ignored | `attachControllerChangeReloadGuard` captures `bootedWithController` once at init; temporary test H | **Defect H** |
| 2 | Update downloaded, then applied days later while offline | `applyPwaUpdateNow` waiting path sends `SKIP_WAITING`; `hardReload` uses a plain reload offline; waiting worker already installed its precache; existing `updateApplyRecovery` offline test | Ruled out |
| 3 | Update arrives while the tab is hidden | `onFocusOrVisible` returns while hidden; `onNeedRefresh` can still mark the update; auto apply waits for idle (no write, dialog or focused editor) | Ruled out |
| 4 | Two tabs update at once | Each tab has its own guard; `controllerchange` fires in all controlled clients; `refreshing` reloads once per tab; existing race test | Ruled out (a first-visit tab is covered by H) |
| 5 | Queue drains after the data changed | Keeper build has no active drain (`cloud-sync` and `p2p-sync` hidden); outbox stays in IndexedDB; recorded `QUEUE-STUCK-*` and `NETWORK_BACK_AFTER_QUEUE` | Ruled out (recorded) |
| 6 | Session expires while offline | Google Calendar token is memory-only; offline guard A; a 401 clears the token; no refresh token or background sync | Ruled out (`GCAL-HANG` recorded) |
| 7 | Flaky connection half-delivers a fetch | Weather, update and cloud sync catch parse and transport failures; Google Calendar and service-worker navigation are already recorded | Ruled out for weather/update/cloud; recorded `GCAL-HANG` and `SW-NAV-FLAKY` |
| 8 | App clock behind or ahead: weather cache freshness | `fetchedAtIso` uses adjusted `nowIsoUtc()`; `isWeatherCacheFresh` compares with raw `Date.now()`; temporary test I | **Defect I** |
| 9 | App clock behind or ahead: stale-shell reload marker | `freshReloadPending` and `markFreshReloadPending` use raw `Date.now()` for a 5-minute marker; temporary test J | **Defect J** |
| 10 | App clock behind or ahead: update notice dismissal | `dismissedAtMs` uses raw `Date.now()`; a clock jump only changes when the reminder returns, not data or update state | Ruled out (cosmetic) |
| 11 | Captive portal answers every request with a login page: weather, update, build stamp, stale shell | Weather F fixed; update manifest rejects non-JSON content type; build stamp catches JSON errors; stale shell answers `unknown` | Ruled out (F fixed; Date header is N) |
| 12 | Captive portal Date header sets clock skew | `fetchJsonNoStore` records the `Date` header before checking `res.ok` and content type; temporary test N | **Defect N** |
| 13 | Storage full during a fetch: `cacheFirst` quota | `sw.ts` `cacheFirst` awaits `cache.put` without a catch; temporary test K | **Defect K** |
| 14 | Storage full during a fetch: weather cache, cloud sync, photo add, OPFS | Weather cache write catches quota; cloud sync catches; photo and OPFS paths have quota recovery; existing tests | Ruled out |
| 15 | Service-worker cache deleted by the browser under the app | `cacheFirst` misses fetch from network; navigation falls back to network; offline with no cache has no app copy; `UPDATE-PRECACHE-EMPTY-1` recorded | Ruled out (recorded) |
| 16 | Resume after weeks offline | Cold offline boot works; update check runs on focus; no online retrigger recorded; outbox no drain recorded | Ruled out (recorded) |
| 17 | Share-target POST intake: partial read loses earlier files | `collectSharedTargetFiles` deletes each key after reading; a later read throws and the catch returns `[]`; temporary test M | **Defect M** |
| 18 | Share-target POST intake: origin, size and storage checks | `shareTargetIntake` tests cover foreign origin, declared and streamed size caps, and storage failure; `serviceWorker.test.ts` covers the redirect | Ruled out |
| 19 | Photo add offline | Photos are optimized and saved locally; quota handled; existing offline photo walk | Ruled out |
| 20 | OCR and feed hidden in the keeper build | `ocr-parser` and feed are hidden; OCR timeout fixed; K applies to the OCR runtime cache if enabled | Ruled out for keeper (K for OCR cache) |
| 21 | Weather and geocode offline, timeout or captive portal | C, F and G fixed; 6 s timeout; I covers clock skew | Ruled out (I) |
| 22 | Google Calendar and Drive connect offline | A and B fixed; `GCAL-HANG` and `GCAL-CONNECT-OFFLINE` recorded; Drive has a 20 s timeout and 403/507 breaker | Ruled out (recorded) |
| 23 | `LostAndFoundPage` and `PromptsDirectoryScreen` fetch no timeout | Already recorded in case 23 of the second network page | Ruled out (recorded) |
| 24 | `DevBuildBanner` fetch no timeout | DEV only; not in the keeper build | Ruled out |
| 25 | `AdminBuildStamp` hang, captive portal or clock drift | 8 s timeout fixed; JSON parse error caught; clock drift warning; existing tests | Ruled out |
| 26 | Service-worker navigation fetch no timeout | Already recorded as `SW-NAV-FLAKY-1` | Ruled out (recorded) |
| 27 | Update-check manifest fetch no timeout | Already recorded as `UPDATE-CHECK-HANG-1` | Ruled out (recorded) |
| 28 | Update check `registration.update()` hangs | `checkForPwaUpdateNow` awaits `waitingRegistration.update()` with no timeout; temporary test L | **Defect L** |
| 29 | Update manager has no online listener; deferred SW registration offline | Already recorded as `ONLINE-NO-RETRIGGER-1` | Ruled out (recorded) |
| 30 | Cross-tab commit bus and Web Lock timeout | Web Lock falls back after 5 s; commit bus uses BroadcastChannel plus storage event; no network call | Ruled out |
| 31 | Backup, restore, import and export offline | Local paths; OPFS staging falls back; quota errors reported; existing walks | Ruled out |
| 32 | Manual Offline Mode toggle leaves a stale notice | Fixed as `MANUAL-OFFLINE-NOTICE-STALE-1`; existing test | Ruled out (fixed) |
| 33 | Offline banner lacks a plain sentence and Retry | Open `NETWORK-GAIN-LOSS-1-E` with Bea; boot-locked `src/App.tsx` | Ruled out (already open) |
| 34 | Crash-loop guard false trip offline | Fixed as `NETWORK-GAIN-LOSS-1-D`; existing test | Ruled out (fixed) |
| 35 | `fetchJsonNoStore` cache-bust with a frozen clock | Request uses `cache: 'no-store'`; the timestamp is only a query value | Ruled out |
| 36 | `applyPwaUpdateNow` preflight fetch hangs | 10 s apply timeout clears the busy state and shows the fallback; the background promise continues but no data is lost | Ruled out |
| 37 | `lazyRoute` stale-shell detection fetch has no timeout | Not awaited on a successful route; capped at 1.5 s when a chunk fails | Ruled out |
| 38 | `lazyRoute` offline chunk failure memoises the route | Error boundary offers Reload App; no data loss; existing `OFFLINE-NET-2` tests | Ruled out |
| 39 | `refreshPrecacheThroughServiceWorker` timeout or no purge fallback | 1.5 s cap; keeping the old precache is intentional; existing tests | Ruled out |
| 40 | Two apply presses, duplicate `controllerchange`, or offline `hardReload` | Existing `pwaUpdateManager.test.ts` and `updateApplyRecovery.test.ts` cover the race, one reload and plain offline reload | Ruled out |

### Defects found (recorded, not fixed)

| Defect ID | What goes wrong | Evidence and check | Status |
| --- | --- | --- | --- |
| `NETWORK-GAIN-LOSS-1-H` | A page that booted with no controller ignores every later `controllerchange`. After the first worker claims the page, a later waiting update is applied with `SKIP_WAITING`, but the guard still sees `bootedWithController === false` and never reloads. `applyPwaUpdateNow` stays `applying` until the 10 s timeout and shows `Update did not finish. Try again or reload the page.` | `src/storage/pwaUpdateManager.ts:342-362` and `:770-775`; temporary test H failed (`reload` called 0 times). Existing `controllerChangeReloadGuard.test.ts` covers only the first claim and a controlled page, not first claim then later update. | Recorded |
| `NETWORK-GAIN-LOSS-1-I` | Weather cache freshness compares a server-adjusted `fetchedAtIso` with raw `Date.now()`. If the device clock is behind the server, a just-fetched forecast looks like it is in the future and is treated as stale, so every open fetches again; if the device clock is ahead, a stale forecast stays fresh longer. | `src/storage/weatherForecast.ts:118-122` and `:306`; temporary test I failed (`isWeatherCacheFresh` returned `false` right after a live fetch with a +2 h server clock). | Recorded |
| `NETWORK-GAIN-LOSS-1-J` | The one-reload stale-shell marker uses raw `Date.now()` for its 5-minute window. A forward clock jump expires the marker early, so a second failure can reload again; a backward jump keeps the marker recent and blocks recovery for the skew window. | `src/utils/staleShell.ts:130-143`, `src/utils/freshShellReload.ts:65`, `src/utils/lazyRoute.tsx:444`, `src/storage/pwaUpdateManager.ts:324`; temporary test J failed (`freshReloadPending` returned `false` after a +6 min clock jump). | Recorded |
| `NETWORK-GAIN-LOSS-1-K` | `cacheFirst` in the service worker awaits `caches.match` and `cache.put` without a catch. A full cache (`QuotaExceededError`) or unavailable Cache Storage turns a successful diagnostics, developer-console or OCR fetch into a failed request. | `src/sw.ts:333-348`; temporary test K failed with `QuotaExceededError` thrown from `src/sw.ts:346` instead of answering with the network response. | Recorded |
| `NETWORK-GAIN-LOSS-1-L` | `checkForPwaUpdateNow` awaits `waitingRegistration.update()` with no timeout. If `/version.json` and `/status.json` answer but `/sw.js` hangs, `checking` stays `true` forever. This is separate from `UPDATE-CHECK-HANG-1`, which covers only the two manifest fetches. | `src/storage/pwaUpdateManager.ts:520-530`; temporary test L failed (`checking` was still `true` after 50 ms with a never-settling `update()`). | Recorded |
| `NETWORK-GAIN-LOSS-1-M` | `collectSharedTargetFiles` deletes each share-inbox key after reading it. If a later key read or name decode throws, the catch returns `[]`; files already read and deleted are lost. | `src/app/ports/incomingFile.tsx:226-260`; temporary test M failed (`[]` instead of `['a.json']` when the second key read threw). | Recorded |
| `NETWORK-GAIN-LOSS-1-N` | `fetchJsonNoStore` records the response `Date` header before checking `res.ok` and content type. A captive portal that answers `/version.json` or `/status.json` with HTTP 200 HTML and a wrong clock sets the app’s core clock skew even though the manifest is rejected. | `src/storage/pwaUpdateManager.ts:445-455`; temporary test N failed (`getRecordedClockSkewMs()` was `7199196` ms instead of `null` for a 200 HTML portal response). | Recorded |

### Ruled-out summary

The 33 ruled-out ideas are in the table above. The main reasons are: already recorded on the two existing network pages (`UPDATE-CHECK-HANG-1`, `GCAL-HANG-1`, `GCAL-CONNECT-OFFLINE-1`, `SW-NAV-FLAKY-1`, `CAPTIVE-NO-AUTOCHECK-1`, `ONLINE-NO-RETRIGGER-1`, `QUEUE-STUCK-*`, `UPDATE-PRECACHE-EMPTY-1`, `NETWORK-GAIN-LOSS-1-E`); already fixed (`MANUAL-OFFLINE-NOTICE-STALE-1`, `NETWORK-GAIN-LOSS-1-D`, weather C/F/G, Google A/B); hidden in the keeper build (OCR, feed, cloud sync, DEV banner); or covered by a local fallback, timeout, catch or existing test (offline update apply, hidden tab, two tabs, cross-tab lock, backup/restore/import/export, photo add, Admin build stamp, preflight timeout, lazy-route caps, two apply presses).

## PART 2 — FOR AI / DEVELOPERS

- **Base:** fresh `origin/main` `375a043465f25f76163a7abdcecdb2ae689d09af`; branch `docs/network-edge-cases-2026-12-17`; docs only. No app code, gates, scripts, workflows or other pages changed. The two existing network findings pages were read and not edited.
- **Existing pages read:** `docs/agent/findings/NETWORK_GAIN_LOSS_2026-12-17.md` (15 cases, defects A–G) and the second network page (23 cases, recorded rows; later merged into `docs/agent/findings/NETWORK_GAIN_LOSS_2026-12-17.md`). Plan read: `docs/plans/workorder-network-gain-loss-1.yaml`.
- **Temporary probes:** `src/storage/__tests__/networkEdgeCasesTmp.test.ts` (H, I, J, L, M, N) and `src/__tests__/networkEdgeCacheTmp.test.ts` (K). Command: `npx vitest run src/storage/__tests__/networkEdgeCasesTmp.test.ts` (6 failed) and `npx vitest run src/__tests__/networkEdgeCacheTmp.test.ts` (1 failed). All seven failed on the current code as expected; both files were removed after the run.
- **Exact failing evidence:** H `reload` called 0 times; I `isWeatherCacheFresh` `false`; J `freshReloadPending` `false`; L `checking` `true` after 50 ms; M `[]` instead of `['a.json']`; N skew `7199196` ms instead of `null`; K `QuotaExceededError` from `src/sw.ts:346`.
- **Source references:** `src/storage/pwaUpdateManager.ts` (`attachControllerChangeReloadGuard` 342-362, `fetchJsonNoStore` 445-455, `checkForPwaUpdateNow` 520-530, `applyPwaUpdateNow` 770-775), `src/storage/weatherForecast.ts` 118-122 and 306, `src/utils/staleShell.ts` 130-143, `src/utils/freshShellReload.ts` 65, `src/utils/lazyRoute.tsx` 444, `src/sw.ts` 333-348, `src/app/ports/incomingFile.tsx` 226-260.
- **Coverage:** 40 ideas; 7 defects (`NETWORK-GAIN-LOSS-1-H` through `-N`); 33 ruled out. No existing recorded defect was duplicated as a new child id; where an idea matched an existing row, the row is named in the table.
- **Limits:** no live 390 x 844 browser walk for these new chains; evidence is code inspection plus focused jsdom/vitest probes. OCR, feed and cloud sync are hidden in the keeper build; no real phone, installed PWA or real network handoff was used. The temporary probes were not kept as tests because this job is docs only.
- **Housekeeping:** temporary test files removed; no app code, gates, scripts, workflows or other pages changed; two README rows added (`docs/README.md`, `docs/agent/README.md`); seven `[TODO]` defect rows added to `docs/plans/workorder-network-gain-loss-1.yaml`; working tree left with only the intended docs changes.
