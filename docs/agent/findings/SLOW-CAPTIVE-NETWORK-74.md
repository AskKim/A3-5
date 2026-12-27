SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 74 — slow 3G and captive portal: saves stay local and finish; no new defect

## PART 1 — FOR HUMANS

Shape 74 ran saves and screen opens on slow 3G and behind a captive portal. Saves stayed local and finished, records survived reload, and no new defect was found; a cached app behind a portal showed no warning.

## PART 2 — FOR AI / DEVELOPERS

**Date:** 2026-12-27
**Repo:** `AskKim/A3-5`, base `origin/main` `c76c8a803`
**Build walked:** production keeper build, entry `assets/index-CDps9dGc.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-27T04:03:03.332Z`, `commit` `21acc226`, `dev: false`, base `/`, 121 precache entries.
**Device and screen:** Playwright headless Chromium `161.0.8219.4`, fresh persistent profile per scenario, viewport 390 × 844 (phone) and 1280 × 900 (desktop), local static server, sample Rabbit herd seeded through Getting Started, service worker active and controlling (`/sw.js`), Manual Offline Mode OFF.

## Results, one row per action

| # | Network | Viewport | Action | Exactly what the app said | Stayed after reload? |
| --- | --- | --- | --- | --- | --- |
| 1 | Slow 3G (`latency 2000ms`, `download 50KB/s`, `upload 50KB/s`) | 390 × 844 | Edit animal `Copper Creek Firestorm` → `Slow Net 74 Blaze`, press `Save Rabbit` | Button changed from `Save Rabbit` to `Saving Rabbit...`, disabled, `aria-busy="true"`; toast `Slow Net 74 Blaze (NZR-201) saved.`; dialog closed at 495 ms; animal page showed the new name. Frame max gap 117 ms, timer max lag 50 ms. | Yes. Herd listed `Slow Net 74 Blaze`. |
| 2 | Slow 3G | 390 × 844 | Log a breeding with quick-added parents `Slow Net 74 Buck` × `Slow Net 74 Doe`, notes `Slow link note 74`, press `Log Rabbit Breeding` | Button changed from `Log Rabbit Breeding` to `Saving Rabbit Breeding...`, disabled, `aria-busy="true"`; notice `Logged Slow Net 74 Doe × Slow Net 74 Buck and scheduled 6 tasks. Added Slow Net 74 Buck & Slow Net 74 Doe to the Herd. Check its details.`; total 169 ms. Frame max gap 17 ms. | Yes. `Slow link note 74` was still on the Breeding Record after reload. |
| 3 | Slow 3G | 1280 × 900 | Edit animal `Copper Creek Firestorm` → `Slow Desk 74 Blaze`, press `Save Rabbit` | Button `Saving Rabbit...`, disabled, `aria-busy="true"`; toast `Slow Desk 74 Blaze (NZR-201) saved.`; dialog closed at 772 ms; animal page showed the new name. Frame max gap 167 ms, timer max lag 101 ms. | Yes. |
| 4 | Slow 3G | 1280 × 900 | Log a breeding with quick-added parents `Slow Desk 74 Buck` × `Slow Desk 74 Doe`, notes `Slow desktop note 74`, press `Log Rabbit Breeding` | Button `Saving Rabbit Breeding...`, disabled, `aria-busy="true"`; notice `Logged Slow Desk 74 Doe × Slow Desk 74 Buck and scheduled 6 tasks.`; total 288 ms. | Yes. |
| 5 | Captive portal: every request got status 200 HTML `<title>Wi-Fi sign-in</title>`, body `Wi-Fi sign-in required — Sign in to this network to continue.` | 390 × 844 | Open `/` and `/herd/`, then edit animal `Copper Creek Firestorm` → `Portal 74 Blaze` and press `Save Rabbit` | Service worker served the precached app (entry `assets/index-CDps9dGc.js`): Home and Herd rendered; no portal page in the app; no warning banner (`Unreachable or captive Wi-Fi` / `No connection` absent), `navigator.onLine` true. Console: 3 errors `Failed to load module script: Expected a JavaScript-or-Wasm module script but the server responded with a MIME type of "text/html"` for `assets/workbox-window.prod.es5-DpWH9BwC.js`. Save showed `Saving Rabbit...`, disabled, `aria-busy="true"`; toast `Portal 74 Blaze (NZR-201) saved.`; dialog closed at 332 ms. | Yes. Herd still showed `Portal 74 Blaze` after reload with the portal still on. |
| 6 | Captive portal | 1280 × 900 | Open `/`, then edit animal `Copper Creek Firestorm` → `PortalC Desk 74 Blaze` and press `Save Rabbit` | Cached Home rendered with no portal page and no warning banner. Save showed `Saving Rabbit...`, disabled, `aria-busy="true"`; toast `PortalC Desk 74 Blaze (NZR-201) saved.`; dialog closed at 367 ms. Console: 3 same `workbox-window` module MIME errors. | Yes. Herd still showed `PortalC Desk 74 Blaze` after reload. |
| 7 | Captive portal, cold profile with no service worker and no cache | 390 × 844 | Open `/herd/` | Browser showed the portal page itself: title `Wi-Fi sign-in`, body `Wi-Fi sign-in required Sign in to this network to continue.`, no `#root`, no guard marker, no service worker registered. No app code ran. | Not applicable. |
| 8 | Captive portal, warm keeper | 390 × 844 | Open other screens from cache | `/breeding/`, `/tasks/`, `/memo/`, `/settings/` all rendered their cached screens. Direct `/development/` showed the 404 page `This page is not here`. | Not applicable. |

## Defects

None. No screen showed nothing, no save claimed success without saving (every edited record and breeding note was still there after reload), and no captive portal page was shown as the app.

The warm captive-portal open is a cached app with no captive warning. Local saves worked and persisted. The `workbox-window` module request fails against the portal's HTML answer and its error stays in the console; the chunk is deliberately kept out of the precache in `vite.config.ts`, and the app catches the failed registration. The captive warning banner waits for a connectivity probe or `navigator.onLine` false; `probeNetworkConnectivity` detects a non-JSON portal answer as `Unexpected captive portal.`, while the manifest fetch in `fetchJsonNoStore` (`src/storage/pwaUpdateManager.ts`) treats a non-JSON answer as no decision and does not mark the app unreachable. This is recorded as the observed "stale app with no warning" case, not one of the three defect conditions in the brief. No app code changed.

The cold no-worker open shows the portal page at the app address because the browser has no cached app yet; no app file can run in that state. The earlier deep-link defect `CAPTIVE-PORTAL-DEEP-LINK-1` remains fixed in `src/sw.ts` (`isPortalHtml`), and cached deep links were not reopened here.

## Checks

`npm run verify:gates`, `npm run verify:live-docs`, `npm run verify:landing-tree`, `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` and `git diff --check` PASS. Docs only.
