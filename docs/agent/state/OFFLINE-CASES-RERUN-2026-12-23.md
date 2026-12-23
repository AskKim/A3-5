# Idle shape 75 — offline fixed cases re-run on the current build (2026-12-23)

**Job:** idle shape 75. Read-only re-run of the offline cases fixed or accepted this week. Docs only: no app code, test, gate, ceiling, budget, `prompts/`, `AGENTS.md` or `AskKim/Pedigree` change.
**Base:** fresh `origin/main` `a0c8b434a` (branch `dana-offline-cases-rerun`).
**Keeper build:** base `/`, entry `assets/index-DmXbKU2d.js`, `builtAt` `2026-12-23T15:27:21.656Z`, commit `a0c8b434`, dev false, precache 124 entries (4,645.16 KiB Workbox).
**Dev-preview build:** base `/A3-5/`, entry `/A3-5/assets/index-CqlAGSD4.js`, `builtAt` `2026-12-23T15:27:37.090Z`, commit `a0c8b434`, dev false, precache 132 entries (5,287.95 KiB Workbox).
**Build used:** the walk used the pre-merge build made from current `origin/main` `a0c8b434a` before this docs-only landing; it already contains the earlier fix merges `6328c9abf`, `15807aa16` and `c5f31eced`.
**Browser:** Playwright headless Chromium 159 (build 1255), fresh profile per width, one online load, reload waiting for the service worker controller, `finishGettingStarted(page)` from `scripts/browser-harness.ts`, wait for the full precache (124 keeper entries, 132 dev-preview entries), then `context.setOffline(true)`. Widths 390 x 844 and 1280 x 900. After the network cut the app's own controls were used; the deep-link case opens the published paths.
**Script:** `/tmp/rerun-cases.mts` (scratch, not committed), importing `serveDist`, `launchBrowser`, `applyUserFontConfig`, `applyPrivateBrowserLibs` and `finishGettingStarted` from `scripts/browser-harness.ts` and `deepLinkPath`, `parseRouteTitles`, `rowProblems` from `scripts/lib/offline-deep-links.ts`. Logs: `/tmp/rerun-keeper.json`, `/tmp/rerun-dev.json`, `/tmp/rerun-deeplink-check.log`.

## PART 1 — FOR HUMANS

### Result

Three fixed cases pass at both widths. The Teamwork viewer still fails at both widths, which is its accepted state, not a defect.

### Cases

| Case | What a keeper does | Width | Build stamp | Pass or fail | What the keeper saw |
| --- | --- | --- | --- | --- | --- |
| Developer cold offline (keeper; fixed by merge `6328c9abf`, `src/domain/supportBundleText.ts` split) | Settings → Developer; open each of the four tabs; press `Open All Sections`; check the diagnostics ledger | 390 x 844 | `assets/index-DmXbKU2d.js` | **PASS** | Heading `Development`; tabs `Storage & OPFS`, `Runtime & Sync`, `Logs & Support`, `Maintenance & Resets`; `Open All Sections` pressed; `Crash Logs and Bug Reports` present; 0 failed requests, 0 console errors, 0 page errors |
| Developer cold offline (keeper; fixed by merge `6328c9abf`, `src/domain/supportBundleText.ts` split) | Settings → Developer; open each of the four tabs; press `Open All Sections`; check the diagnostics ledger | 1280 x 900 | `assets/index-DmXbKU2d.js` | **PASS** | Same as 390 x 844: heading `Development`; all four tabs, `Open All Sections` and `Crash Logs and Bug Reports` present; 0 failed requests, 0 console errors, 0 page errors |
| Simulate errors opens offline (dev preview only; fixed by merge `15807aa16`, commit `f4decb33c`; `assets/SimulateErrorsPage-*.js` precached) | Settings → Admin → Simulate errors (the keeper build omits Admin) | 390 x 844 | `/A3-5/assets/index-CqlAGSD4.js` | **PASS** | Heading `Simulate errors`; the error heading `"Development" Diagnostic Panel Hit an Isolated Error` did not appear; 0 failed requests, 0 console errors, 0 page errors |
| Simulate errors opens offline (dev preview only; fixed by merge `15807aa16`, commit `f4decb33c`; `assets/SimulateErrorsPage-*.js` precached) | Settings → Admin → Simulate errors (the keeper build omits Admin) | 1280 x 900 | `/A3-5/assets/index-CqlAGSD4.js` | **PASS** | Same as 390 x 844: heading `Simulate errors`; no isolated-error heading; 0 failed requests, 0 console errors, 0 page errors |
| Teamwork viewer marked accepted as out (dev preview only; decision merge `15807aa16`; not a defect) | Settings → Admin → Teamwork viewer | 390 x 844 | `/A3-5/assets/index-CqlAGSD4.js` | **FAIL (accepted out, not a defect)** | Heading `Teamwork viewer`; alert `Could not load this file from the build. Reload the app and try again.`; failed request `GET /A3-5/assets/teamwork/README.md net::ERR_INTERNET_DISCONNECTED`; console error `Failed to load resource: net::ERR_INTERNET_DISCONNECTED`. The four files stay out of the precache as decided; accepted, not open |
| Teamwork viewer marked accepted as out (dev preview only; decision merge `15807aa16`; not a defect) | Settings → Admin → Teamwork viewer | 1280 x 900 | `/A3-5/assets/index-CqlAGSD4.js` | **FAIL (accepted out, not a defect)** | Same as 390 x 844: heading `Teamwork viewer`; same alert, failed `README.md` request and console error; accepted out, not a defect |
| Offline deep links (keeper; fixed by merge `c5f31eced`, commit `132b96373`) | Open the nine published deep-link paths with the network cut: `/dashboard/`, `/herd/`, `/bench/`, `/breeding/`, `/tasks/`, `/pedigree/`, `/memo/`, `/import-export/`, `/settings/` | 390 x 844 | `assets/index-DmXbKU2d.js` | **PASS (9 of 9)** | Headings `Species Hub`, `Herd`, `Bench · Rabbit`, `Breeding Record`, `Tasks — Rabbit`, `Pedigree`, `Rabbit Memo Pad`, `Import/Export`, `Settings & Preferences`; every document title matched its route; 0 network hits and 0 failed requests. `npm run check:offline-deep-links`: PASS — 9 deep link(s) opened offline |
| Offline deep links (keeper; fixed by merge `c5f31eced`, commit `132b96373`) | Open the nine published deep-link paths with the network cut: `/dashboard/`, `/herd/`, `/bench/`, `/breeding/`, `/tasks/`, `/pedigree/`, `/memo/`, `/import-export/`, `/settings/` | 1280 x 900 | `assets/index-DmXbKU2d.js` | **PASS (9 of 9)** | Same as 390 x 844: all nine headings and titles matched; 0 network hits and 0 failed requests. `npm run check:offline-deep-links`: PASS — 9 deep link(s) opened offline |

### Result in one line

- Fixed cases: **3 of 3 pass at both widths** — Developer cold offline, Simulate errors, offline deep links (9 of 9).
- Accepted out: **Teamwork viewer fails at both widths** on `assets/teamwork/README.md`, as decided on 2026-12-23; not a defect.

## PART 2 — FOR AI / DEVELOPERS

### Method

1. `npm run build` on fresh `origin/main` `a0c8b434a` (keeper, base `/`, entry `assets/index-DmXbKU2d.js`, precache 124 entries / 4,645.16 KiB); `dist/` copied to `/tmp/rerun-keeper-dist`.
2. Dev-preview build: `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npx vite build --base /A3-5/` (entry `/A3-5/assets/index-CqlAGSD4.js`, precache 132 entries / 5,287.95 KiB); `dist/` copied to `/tmp/rerun-dev-dist`, then the keeper `dist/` restored for `npm run check:offline-deep-links`.
3. `/tmp/rerun-cases.mts keeper` and `/tmp/rerun-cases.mts dev`: one fresh browser context per case per width; `serveDist` serves the build at its base; `page.goto` online, reload, wait for `navigator.serviceWorker.controller`, `finishGettingStarted(page)`, wait for the precache entry count, clear event arrays, `context.setOffline(true)`, then click through the app's own controls or open the nine published paths.
4. `npm run check:offline-deep-links` ran against the keeper `dist/` (base `/`): PASS — 9 deep link(s) opened offline.
5. Events recorded per case: `requestfailed`, console errors, page errors; deep links also counted non-service-worker responses that reached the origin (all 0).

### Limits

- One browser engine (Playwright headless Chromium 159, build 1255), fresh profile per width; no real phone, Firefox or Safari.
- Admin is omitted from the keeper build, so Simulate errors and Teamwork viewer ran on the dev-preview build at base `/A3-5/`; the two keeper cases ran on the keeper build at base `/`.
- No screenshots were taken; the evidence is the rendered headings, titles, alerts, request failures and event logs.
- The walk used the pre-merge build made from `origin/main` `a0c8b434a` before this docs-only landing.

### Checks

All run on the branch before landing:

- `npm run verify:live-docs` — PASS.
- `npm run verify:agent-doc-links` — PASS.
- `npm run check:doc-claims` — PASS.
