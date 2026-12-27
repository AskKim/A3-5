SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 74 rewalk — slow/timeout network and captive portal: three open findings

## PART 1 — FOR HUMANS

Shape 74 rewalk tested slow and timed-out networks and a captive portal. It records three findings: two are fixed, and a first load that stalls with only `Loading… please wait.` remains open.

## PART 2 — FOR AI / DEVELOPERS

**Date:** 2026-12-27
**Status:** open, not fixed.
**Repo:** `AskKim/A3-5`, base `origin/main` `dda13255a`
**Build walked:** production keeper build, entry `assets/index-BfWe3_ZN.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-27T08:38:02.349Z`, `commit` `dda13255`, `dev: false`, base `/`, 122 precache entries (4672.01 KiB).
**Device and screen:** cloud preview browser (Playwright), fresh context per scenario with the preview sign-in cookie only, viewports 390 × 844 (phone) and 1280 × 900 (desktop), sample Rabbit herd seeded through Getting Started. All network stalls were made with browser request interception on app-origin requests.

## Walked moments and exact keeper words

| # | Moment / network | Build state | Exactly what the keeper saw | Verdict |
| --- | --- | --- | --- | --- |
| 1 | First load `/` — all `/assets/*`, `/boot/*`, `/version.json`, `/status.json`, `/build.json`, `/sw.js` delayed 12 s then aborted (`timedout`) | Cold profile, no service worker (390 × 844) | Static page ending `Loading… please wait.`; after **26.8 s** still the same words, no failure card, no buttons, no way back in the app. | **Finding `SLOW-FIRST-LOAD-STUCK-74`, screen: First load (`/`).** `/boot/guard.js` was among the timed-out requests, so its error handler and 30 s watchdog never ran; the page stays on the static loading words. |
| 2 | Move Herd → `/herd/` — `/assets/*` delayed 12 s then continued | Warm app, no service worker (1280 × 900) | `Loading Herd Registry…` for 12.0 s; Herd screen rendered at **12.8 s** after the click. | No finding — loading sentence shown; navigation stayed usable. |
| 3 | Save animal `Copper Creek Firestorm` → `Slow 74 Net Blaze`, press `Save Rabbit` — update/data requests (`/version.json`, `/status.json`, `/build.json`, `/sw.js`) delayed 12 s then aborted | Warm Herd screen (1280 × 900) | Button `Saving Rabbit...` at 150 ms; toast `Slow 74 Net Blaze (NZR-201) saved.` at 320 ms; dialog closed; new name on the animal page. | No finding — local save finished and persisted on screen. |
| 4 | Update check — Development → Runtime & Sync → `App Update Policy & Release Gate Inspector` → `Check Release Manifest Now`; `/version.json`, `/status.json`, `/build.json` each delayed 10 s then aborted | Warm Development screen (1280 × 900) | Button disabled as `Checking...` for **21.1 s**, then `Check Release Manifest Now`; feedback `Verified remote version.json & status.json manifests.` while the header showed `No Internet`, telemetry showed `Offline`, and the panel showed `Status: Unreachable / Captive Portal`. | **Finding `SLOW-UPDATE-FALSE-VERIFIED-74`, screen: Development → Runtime & Sync → App Update Policy & Release Gate Inspector.** Both manifest requests timed out and the app marked itself unreachable, but the check reported the old gate decision as a successful remote verification. |
| 5 | Captive portal, warm cached app — every app-origin request answered 200 with HTML title `Wi-Fi sign-in`, body `Wi-Fi sign-in required — Sign in to this network to continue.` | Service worker active and controlling, Home reloaded then Herd opened (1280 × 900) | Precache served Home `/` and Herd `/herd/`; no portal page in the app and **no warning sentence at all** (`Unreachable or captive Wi-Fi — saving locally.`, `No connection. Everything you save stays on this device.`, `No Internet` all absent). Console: `Failed to load module script: Expected a JavaScript-or-Wasm module script but the server responded with a MIME type of "text/html"` for `assets/workbox-window.prod.es5-DpWH9BwC.js`. Portal answered `/version.json`, `/status.json`, `/build.json` with HTML. | **Finding `CAPTIVE-PORTAL-NO-WARNING-74`, screen: Home (`/`) and Herd (`/herd/`).** The cached app gives the keeper no sentence that the network is a captive portal or unreachable. |
| 6 | Captive portal, cold profile — every app-origin request answered with the same HTML login page | No service worker, no cache (390 × 844) | Browser showed the portal page itself: title `Wi-Fi sign-in`, body `Wi-Fi sign-in required — Sign in to this network to continue.`; no `#root`, no app code ran. | Expected browser behavior, not an app finding. |

**Longest stall measured:** **26.8 s** and still stuck on first load with only `Loading… please wait.` (row 1). The update check stalled **21.1 s** before its false `Verified remote version.json & status.json manifests.` sentence (row 4).

## Finding rows

| Id | Screen | Keeper sentence / gap | Status |
| --- | --- | --- | --- |
| `SLOW-FIRST-LOAD-STUCK-74` | First load (`/`) | "On a cold first load when the app files time out, I only see `Loading… please wait.` forever; no error card and no button to recover." | Open, not fixed. |
| `SLOW-UPDATE-FALSE-VERIFIED-74` | Development → Runtime & Sync → App Update Policy & Release Gate Inspector | "After 21 seconds it says `Verified remote version.json & status.json manifests.` while the header says `No Internet` and the panel says `Status: Unreachable / Captive Portal`." | Fixed. |
| `CAPTIVE-PORTAL-NO-WARNING-74` | Home (`/`) and Herd (`/herd/`) | "On a Wi-Fi sign-in portal the cached app opens and shows no warning that the network is captive or unreachable." | Fixed. |

## Cause notes, no fix in this run

- Row 1: `public/boot/guard.js` attaches the boot error handler and 30 s watchdog; when its own request times out the static HTML has no recovery path beyond the browser reload. Earlier open case `NET-ROW-77-3` covers the >30 s slow load where the guard does run and blocks arriving modules; this timed-out-guard path leaves no card at all.
- Row 2: `src/utils/lazyRoute.tsx` renders `RouteLoadingFallback` (`Loading {label}…`); `src/components/routes/herd.tsx` uses the label `Herd Registry`.
- Row 4: `src/storage/pwaUpdateManager.ts` `fetchUpgradeGateDecision()` returns `currentState.gateDecision` when both manifest reads return null; `checkNow()` treats any non-blocked decision as `'checked'`, so `RuntimeSyncWorkspace.tsx` prints `Verified remote version.json & status.json manifests.` from the cached decision. `fetchJsonNoStore()` marks the network unreachable after the retry fails.
- Row 5: `fetchJsonNoStore()` returns null on a non-JSON content type without calling `markNetworkUnreachable()`; `probeNetworkConnectivity()` did not run on reload, so no banner sentence appeared. The `workbox-window` chunk fails its module MIME check and the registration error stays in the console.

## Checks

No source, tests, gates, workflows, deploy files, boot-locked files, engine pin or chunk budget changed. Docs only.
