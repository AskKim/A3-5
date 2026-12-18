SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# 5,000 animals and 5,000 photos — first screen, herd list and search, 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Idle job 27 of `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): *5,000 animals and 5,000 photos. Done when the first screen, the herd list and one search are timed and the numbers are written with the build stamp.*

**Build walked:** production keeper build from fresh `origin/main` `67d1228b5`; `dist/build.json` reads `entry: assets/index-BIT14fWI.js`, `appVersion: 0.1.0-alpha.3`, `builtAt: 2026-12-17T09:08:39.152Z`, `commit: 67d1228b`, `dev: false`. Entry hash from `node scripts/check-bundle-hash.mjs`: `f9d37c9f15d3`. Base `/`. No app code, copy, gate, ceiling or budget changed.

**Machine and method:** shared cloud Linux host, Ubuntu 24.04.5 LTS, 4 visible CPUs (AMD Ryzen 7 3800X 8-Core Processor), 7.8 GiB RAM, no GPU. Headless Chromium `159.0.8154.6` through Playwright `1.65.2`, Node `v24.22.1`, viewport 1280 × 900, loopback `vite preview` of `dist/` on port 3199. Wall-clock times, three fresh browser processes on the same persistent profile after one warm-up open (service worker registered). This is a desktop headless host, not a phone.

**The herd:** one Rabbit species, workspace `Bulk Perf 5000`, 5,000 Active animals (2,500 Bucks, 2,500 Does; New Zealand Standard; 8 lb 6 oz; 0 breedings, 0 chores). Each animal has one valid 1 × 1 PNG photo record: 5,000 photos, 68 bytes each, 332.0 KB stored in total. The keeper build showed `All Records 5000 animals · 0 breedings`, `Stored Photos 5000 photos · 332.0 KB`, and Herd `Active (5000)` with `Viewing 1–18 of 5000`. The keeper build wrote its SQLite file to `/db/pedigree_master.sqlite` at 3,997,696 B (`SQLite format 3`).

### The timings

| Screen or action | Measured path | Runs (ms) | Median | Range |
| --- | --- | --- | --- | --- |
| First screen | Fresh browser process: open `/`, wait for `Bulk Perf 5000 — All Species` and `Your Livestock` | 544, 556, 576 | **556 ms** | 544–576 ms |
| Herd list | From click on `Herd` to `Active (5000)`, `Viewing 1–18 of 5000` and first row `Bulk Rabbit 1` visible | 419, 425, 411 | **419 ms** | 411–425 ms |
| One search | In Herd search: type `Bulk Rabbit 3500` to target row visible and `Viewing 1–1 of 1` | 135, 200, 147 | **147 ms** | 135–200 ms |

- **First screen detail:** browser navigation DOMContentLoaded ended at 65–72 ms and load at 67–72 ms; the app then painted the workspace title and `Your Livestock` by 544–576 ms. The Home banner read `This workspace holds 10,000 rows. Opening it took 1 seconds on this device.` The first-ever open after seeding (SQLite rebuilt from the fallback backup) took 1,003 ms before the warm-up.
- **Search result:** `Bulk Rabbit 3500` `R-3500`, `Doe · New Zealand Standard · Active`, `8 lb 6 oz`, `COI 0.0% · 0/14`, `Viewing 1–1 of 1`, `Select All Shown (1)`. The search value was `Bulk Rabbit 3500`.
- **Errors:** 0 console errors and 0 page errors in all three measured runs.

### How the herd was made

The production keeper build hides Admin and its Storage Stress page, so the herd was seeded the same way a real restore is read: a scratch script read a 5,000-row CSV through the app's own `UniversalPedigreeImporter.parse`, attached one 1 × 1 PNG photo record to each animal, exported the snapshot with `exportWorkspaceBackupJson` (7,327,104 bytes), wrote it to IndexedDB `pedigree_local_db → sqlite_files → pedigree_fallback_json` with scripts blocked, and let the keeper build boot and build its own SQLite store. No generated row entered the repo.

### What this does not prove

- Not a phone, touch screen, slow CPU, GPU raster or low-memory device; this is one shared headless Linux host.
- Photos are 1 × 1 PNG placeholders (68 B each), not real 50–500 KB keeper photos. This measures 5,000 animal records and 5,000 photo records, not decoding 5,000 full-size photos or a large disk quota.
- First-screen runs had a warm service worker and disk cache after one warm-up. The 1,003 ms first-ever boot is the only cold build of SQLite from the fallback backup.
- Timings are harness wall-clock timings; Playwright polling can add about one frame. No keeper was timed by hand.

## PART 2 — FOR AI / DEVELOPERS

- **Base:** `67d1228b56cc50baf7971012bfa5fdd3f8d8ae89` (`67d1228b5`), fetched 2026-12-17; branch `freebuff/0235c0d7f343d1fc039b9708`.
- **Build:** `npm run build` exit 0; keeper base `/`, `dev: false`; `dist/build.json` as above; `node scripts/check-bundle-hash.mjs` entry sha256 `f9d37c9f15d3`; precache 128 entries, 4399.92 KiB.
- **Server:** `npx vite preview --port 3199 --strictPort --host 127.0.0.1`; stopped after measurement (port 3199 confirmed closed).
- **Scratch steps (all under `/tmp/job27`, removed before landing):** `build-backup.ts` (5,000-row CSV, importer, `AnimalPhoto` × 5,000, `exportWorkspaceBackupJson`), `run.mjs` (seed + three measured runs), `measurements.json`, `shots/`.
- **Timing definitions:** first screen = `process.hrtime` before `page.goto('/')` until `#page-title` contains `Bulk Perf 5000` and body text contains `Your Livestock` (`waitForFunction` polling `raf`). Herd = before clicking the first visible `a, button` with exact text `Herd` until `main` text matches `Active (5000)` and `Viewing 1–\d+ of 5000` plus `Bulk Rabbit 1` visible. Search = after focusing `input[aria-label^="Search Rabbit by"]`, before `page.keyboard.type('Bulk Rabbit 3500', { delay: 0 })`, until `Bulk Rabbit 3500` visible and `Viewing 1–1 of 1`; footer wait included in each run.
- **Warm-up:** one unrecorded open on the seeded profile; `navigator.serviceWorker.getRegistration()` returned registered before the three runs.
- **Data shape:** 5,000 animals, 5,000 photos, 1 Rabbit species, 0 breedings; 7,327,104-byte fallback JSON; OPFS SQLite 3,997,696 bytes. Seed values verified in Hub top cards (`All Records 5000 animals · 0 breedings`, `Stored Photos 5000 photos · 332.0 KB`), Herd (`Active (5000)`, `Viewing 1–18 of 5000`), and the search result.
- **Cleanup:** generated profile `/tmp/job27/profile`, seed CSV/backup JSON, scratch scripts, screenshots, measurements and logs were removed; the preview server was stopped; no repo test data was added. No code, copy, gate, ceiling, budget, prompt, scorecard, deploy file, keep-off list or `AskKim/Pedigree` file changed.
