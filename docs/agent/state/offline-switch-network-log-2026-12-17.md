SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — Manual App Offline Mode switch-on network log (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Idle job 45 ("The network drop") walked the main keeper paths with Manual App Offline Mode on and recorded every request that still went out. The full record is in `OFFLINE_SWITCH_NETWORK_LOG_2026-12-17.md` — retired 2026-12-18; fixed in `e062ac391` and `db9aaacf7`; see docs/agent/state/offline-switch-network-log-2026-12-17.md.

### Build and environment

| Item | Value |
| --- | --- |
| Fresh `origin/main` | `771a47a1aecea263c99926a0b4e3202974df1f4e` |
| Branch | `docs/offline-switch-network-log-2026-12-17` |
| Build | fresh production keeper build; `dev: false`; base `/` |
| Entry | `assets/index-Dmf87Eoh.js`; 378,402 B; sha256 `1275c850fa5dba61cb04bfd2e4685cf91d0b6da2277554b902f6daed0895c342` |
| Build stamp | `appVersion: 0.1.0-alpha.3`; `builtAt: 2026-12-17T14:19:51.127Z`; `commit: 771a47a1` |
| Service worker | `sw.js`; workbox precache 128 entries / 4407.78 KiB; on-demand chunks 1 (`DevelopmentRouteView-CiRfAvSg.js`); share inbox cache 0 |
| Host | cloud browser Chrome 158 (Windows), default viewport 1024 × 693; local `dist/` served on port 3004 via python `http.server` and the cloud preview tunnel |
| Widths walked | 1280 × 900 primary; 390 × 844 spot pass |
| Test data | sample Rabbit (`My Workspace`: 293 animals, 327 records, 1 photo); added `Job 45 Offline Log` (No ID) → 294 animals |

### Steps

1. Built from fresh `origin/main`; copied `dist/` to a temporary serve directory; started the local static server on port 3004 and opened it through the cloud preview tunnel.
2. Completed Getting Started with sample Rabbit; reloaded once online so the service worker (`sw.js`, 128 precache entries) controlled the page.
3. Cleared the network log. Opened Settings → Developer → Runtime & Sync and clicked `Enable Manual Offline Mode`. Confirmed `Status: Manual App Offline Mode`, `Manual App Offline Mode active — network actions held locally.`, header pill `Manual Offline — work saved here`, `localStorage['pedigree_manual_offline_v1'] = 'true'`, and `navigator.onLine === true`. The toggle made 0 requests.
4. Walked the keeper paths at 1280 × 900, reading the browser network log after each step and comparing with the server access log:
   - first screen (Home, in-app `All Species`) — 0 requests;
   - herd list (`Herd`) — 12 precached scripts, all `fromServiceWorker: true`, no origin hit;
   - animal detail (`Copper Creek Firestorm`) — 0 requests;
   - adding (`Add Rabbit` → `Keep both` → form; saved `Job 45 Offline Log`) — 2 precached scripts plus one data URL on open; 0 requests on save;
   - export (Import / Export Hub open — 6 precached scripts; `Timestamped Full Backup (.JSON)` — 0 requests; downloaded `pedigree-full-backup-2026-12-17-092626.json`, 294 animals, 1 photo; status `Protected & Current`);
   - printing (`.HTM / PDF` preview — 0 requests; `Save PDF` — 1 precached script `/assets/pedigreePdfActions-Db2o7NAW.js`; no origin hit);
   - settings (`Settings`, `About` dialog, `Open All (6 closed)`) — 0 requests at this point; About → `Project releases and app updates` navigated the active page to `https://github.com/AskKim/Pedigree/releases` (external link);
   - page open/reload to `/settings/` — origin hits `GET /settings/ 200`, `GET /build.json 200`, `GET /sw.js 304`;
   - diagnostics/support (Developer open — 4 precached scripts incl. the one on-demand chunk; Logs & Support — 0; Support Bundle expand — 0; `Download Bug Report + Data (.ZIP)` — 1 precached worker script and notice for `pedigree-support-bundle-with-data-2026-12-17-093049.zip`, 173.0 KB, 12 logs, 294 animals);
   - tasks (`Do Tasks` → `/dashboard/` Species Hub — 9 precached scripts; `Open Chores` → `/tasks/` Tasks — 1 precached script; `Add a chore` — 0 requests);
   - breeding (`Breeding` → `/breeding/`) — 6 precached scripts; no weather request observed;
   - first-screen page open `/` — 46 same-origin requests all `fromServiceWorker: true`; origin hits `GET /build.json 200` at 14:33:41 and `GET /sw.js 304` at 14:33:43, no `GET /` in the origin log.
5. Repeated a spot pass at 390 × 844 over Herd, Breeding, Tasks, Settings, Developer and Logs & Support; every observed request was a precached script with `fromServiceWorker: true`; no new origin hits.
6. Inspected service worker caches (`workbox-precache-v2-https://<preview-host>/`, `on-demand-chunks`, `pedigree-share-inbox`) and confirmed every observed script chunk was in cache.
7. Stopped the local server on port 3004 and removed `/tmp/job45-*`.

### What the log found

Four real outbound requests (defects, no fixes in this job):

- `OFFLINE-NET-1` — `GET /settings/` (origin 200) on page open/reload; service worker `respondToNavigation` network-first (`src/sw.ts`); keeper can hit it.
- `OFFLINE-NET-2` — `GET /build.json` (origin 200) on first route render after page open (Settings 14:28:51, Home 14:33:41); `detectStaleShell()` in `src/utils/staleShell.ts` has no manual-offline gate and the service worker passes `/build.json` to origin; keeper can hit it; not named in the five-path notice.
- `OFFLINE-NET-3` — `GET /sw.js` (origin 304) browser service-worker update checks at 14:28:52, 14:30:50, 14:33:43; keeper can hit it; named in the notice.
- `OFFLINE-NET-4` — `GET https://github.com/AskKim/Pedigree/releases` from Settings → About → `Project releases and app updates`; `window.open`/bridge in `AboutModal.tsx`; keeper can hit it by deliberate click; named in the notice. **Not a fault (checked 2026-12-17):** user-clicked outside link only, no app fetch; outcome in [`offline-net-4-2026-12-17.md`](./offline-net-4-2026-12-17.md).

All other browser-log requests while the switch was on were answered by the service worker from local cache (`fromServiceWorker: true`, in workbox precache or `on-demand-chunks`) and did not appear in the origin access log. `/status.json` and `/version.json` checks hit the origin only before the switch was turned on.

### Evidence files and commands

- Capture method: browser request/response listeners in the cloud browser plus python `http.server` access log `/tmp/job45-server.log` (removed after the walk).
- Build log `/tmp/job45-build.log`; server start command `python3 -m http.server 3004 --bind 0.0.0.0 --directory /tmp/job45-serve` (removed after the walk).
- Findings page: `OFFLINE_SWITCH_NETWORK_LOG_2026-12-17.md` — retired 2026-12-18; fixed in `e062ac391` and `db9aaacf7`; see docs/agent/state/offline-switch-network-log-2026-12-17.md.

### Limits

- One cloud Chrome 158 Windows session, one sample workspace, one added animal; a 1280 × 900 walk and a 390 × 844 spot pass. No phone or installed PWA; the browser stayed online (`navigator.onLine` true) on purpose so escaping calls would reach the server.
- OCR scanner hidden/unreachable in this keeper build; worker first-install path already done before the switch; sign-in/share/weather/native mail/native print dialog not exercised. Preview tunnel Cloudflare beacon and cold-load `manifest.webmanifest` 403 are tunnel artifacts, not app requests.
- No code, copy, tests, prompts, scorecard, deploy files, budgets, ceilings or `verify:*` thresholds changed.

### Next job revealed

Gate `detectStaleShell()`'s `/build.json` fetch on Manual Offline Mode (`OFFLINE-NET-2`, the hidden call not named in the notice), and decide whether the service worker navigation fetch (`OFFLINE-NET-1`) should respect the switch. No fix in this job; job 48 remains open.

## PART 2 — FOR AI / DEVELOPERS

- **Job:** idle-work job 45 under "The network drop", record only. Branch `docs/offline-switch-network-log-2026-12-17`, based on `origin/main` `771a47a1aecea263c99926a0b4e3202974df1f4e`.
- **Files added:** `docs/agent/findings/OFFLINE_SWITCH_NETWORK_LOG_2026-12-17.md`, `docs/agent/state/offline-switch-network-log-2026-12-17.md`.
- **Files edited:** `docs/README.md` (findings and state rows), `docs/agent/README.md` (findings and state rows), `docs/agent/team/wire/chats.md` (wire entry via `npm run wire:append -- --author chats --chat "freebuff/350667a980d29f0d60f58ba7"`), `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`) (job 45 done proof). Wire index regenerated by the helper.
- **Source anchors (not changed):** `src/sw.ts` `respondToNavigation` and `/build.json` handler; `src/utils/staleShell.ts` `detectStaleShell()`; `src/components/AboutModal.tsx` `RELEASES_URL`/`handleOpenReleases`; `src/components/development/RuntimeSyncWorkspace.tsx` five-path notice; `src/storage/storageProtection.ts` manual offline storage key.
- **Checks:** `npm run audit:docs -- --check`; `npm run verify:agent-doc-links`; `npm run verify:gates`; `npm run verify:wire-index`.
- **Cleanup:** local server PID stopped, `/tmp/job45-*` removed; no test or browser artifacts in the tree.
