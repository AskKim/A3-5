SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Offline cold boot: airplane mode after one online load — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Idle job 47 of `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): *Offline cold boot: one online load, airplane mode, force-close, reopen. Done when the app opens fully and a keeper can add an animal and print.*

**The short answer — the done condition is MET. The app opened fully on an offline cold boot with no error, a keeper added an animal offline, and the pedigree and birth-certificate previews opened and produced PDF downloads offline. No defect was found and no defect ID is needed.**

This walk covers a cold boot from offline. It does not repeat job 43 (warm Manual Offline Mode day) or job 46 (network cut in the middle of a save). I did not turn Manual Offline Mode on, and I did not cut the network during a save.

### Build, base and widths

| Item | Value |
| --- | --- |
| Base commit | fresh `origin/main` `948116b8cc79eeab1d60ab33bb5af949c6fc2bb4` |
| Build | production keeper build (`npm run build`, exit 0, base `/`) |
| `dist/build.json` | `{"entry":"assets/index-BQ0MpXhC.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-17T14:13:58.592Z","commit":"948116b8","dev":false}` |
| Entry | 378,402 B, sha256 `b16a5638444bd3f3eddab032e99c540e57f78215c14f2f6b1250fad66aadfd`; precache 128 entries / 4407.78 KiB |
| Browser | Cloud browser through `preview_playwright` (Chrome 158 UA on Windows; `hardwareConcurrency` 16, `deviceMemory` 16), chat preview host over HTTPS; static server on port 3004 serving a fresh copy of `dist/` with `.wasm` as `application/wasm` |
| Widths used | **390 × 844** (online onboarding, offline cold boot, repeat add + print), **1280 × 900** (second offline cold boot and Herd check), and **1024 × 633** (the preview tool resets its viewport to this default between calls, so the first add + print sequence ran there) |
| State page | [`../state/offline-cold-boot-2026-12-17.md`](../state/offline-cold-boot-2026-12-17.md) |

### Method

1. Opened the fresh keeper build online at 390 × 844. Finished Getting Started: closed the `Device Setup Check` card with `Close`, `Continue`, `Continue`, chose the sample mode, `Finish setup`. The Home first screen read `My Workspace — All Species`, `Sample data: 327 records across 1 species`, `293 sample animals. These are demo records, not your own — remove them whenever you like.`; OPFS `/db/pedigree_master.sqlite` was 520,192 B.
2. Waited until the service worker was activated and controlling the page (`sw.js`), with `workbox-precache-v2-https://…/` holding 128 entries; the page ran `assets/index-BQ0MpXhC.js`.
3. Cut the browser network with `context.setOffline(true)`. A cross-origin `fetch('https://example.com/')` failed with `Failed to fetch`; a same-origin `fetch('/', { cache: 'no-store' })` returned `200` with 20,186 B from the service worker.
4. Force-closed the tab (`page.close()`), then opened a new tab in the same browser context and storage state, and loaded `/` while still offline. Observed the first screen, timings, console, failed requests and service worker.
5. Walked the offline keeper steps through the app controls: Herd → Add Rabbit → Save, animal record → `.HTM / PDF` → preview and `Save PDF`, then `Birth Cert` → preview and `Save PDF`. Repeated add + print at 390 × 844, then force-closed and reopened at 1280 × 900 to check the saved animal survived.

### What was seen, step by step

| Step | Screen and exact words | Measured | Result |
| --- | --- | --- | --- |
| Network cut | `navigator.onLine` stayed `true` in this cloud browser even though requests were cut; cross-origin probe `Failed to fetch`; same-origin `/` `200`, 20,186 B from `sw.js` | — | Network is really cut; `navigator.onLine` is a harness quirk, not app behaviour |
| Offline cold boot #1 (390 × 844) | Home first screen `My Workspace — All Species`; `Install app`; `Sample data: 327 records across 1 species`; `293 sample animals. These are demo records, not your own — remove them whenever you like.`; `Open Rabbit herd`; `Remove sample data — choose a species or all`; species card `Rabbit SAMPLE · 327`; `Open Chores 5`; `Week Ahead — Next 7 Days`; `Export Agenda .ICS (2)`; `Your Livestock (1)`. No error banner, message or raw error | DOMContentLoaded **264 ms**; `#page-title` **757 ms**; script `assets/index-BQ0MpXhC.js`; controller `sw.js` | **Opened fully** |
| Offline cold boot console | `Banner not shown: beforeinstallpromptevent.preventDefault() called…` (info); background probes `/version.json?_ts=…`, `/status.json?_ts=…` failed `net::ERR_INTERNET_DISCONNECTED` and `/build.json` failed `net::ERR_FAILED`, each logged `Failed to load resource` as a console error; **0 page errors** | — | Background network attempts; no screen error |
| Herd offline | `/herd/`, title `Herd`; `Herd status`; `Active (11)`; `Archived (282)`; install banner `Install app` / `Dismiss`; `Add Rabbit`; rows such as `Cinnamon Hollow Ember NZR-104 Sample Doe · New Zealand Red · Active 10 lb 9 oz COI 0.0% · 14/14` | — | Loaded |
| Add Rabbit offline — sample dialog | `Sample rabbit data is still here` / `This species holds 327 sample records. Remove them before you add your own rabbit, or keep both? Only records that came with the sample herd are removed — your own are never touched.` / `Remove 327 sample records, then add` / `Keep both` | — | Chose `Keep both` |
| Add Rabbit offline — form and save | Dialog `Add Rabbit Record` (`Species: Rabbit · Parent links restricted to Rabbit herd`); fields `Animal Name *`, `Ear Tattoo / Tag ID`, `Sex` (`Buck` / `Doe` / `Unknown`), `Herd Status` (`Active`), `Save Rabbit` (accessible name `Save this rabbit`). Filled `Job47 Cold Boot Rabbit`, `CB-47`, chose `Doe`, saved. Toast/status `Job47 Cold Boot Rabbit (CB-47) saved.`; Herd `Active (12)` (from 11), `Archived (282)`, `Does (7)` (from 6), `Adults (8)` (from 7), new row present | Dialog closed **1,356 ms** after click | **Added offline** |
| Add Rabbit repeat at 390 × 844 | Same form, `Job47 Phone Width Rabbit`, `CB-47P`, `Doe`; toast `Job47 Phone Width Rabbit (CB-47P) saved.`; `Active (13)` (from 12); new row present. Banner also read `No external backup exported yet` / `Download a complete .ZIP backup (Import / Export Hub → Complete Archive (.ZIP)) to safeguard your records, database, and images.` with `Save to Vault`, `Open Backups`, `Snooze 24h` | Dialog closed **907 ms** after click | **Added offline** |
| Animal record offline | `CB-47 · Rabbit · Active`; `Job47 Cold Boot Rabbit`; `Doe · · DOB Unset`; `Breeder: Not recorded · Owner: Not recorded`; buttons `Pedigree Tree`, `.HTM / PDF`, `Birth Cert`, `Edit`; `Wright COI 0.00% (Outcross)`; `0/14 3-gen (0%) · incomplete pedigree`; `No sire is recorded yet. One parent is missing — use Edit Details or Pedigree Tree to add or link one.` (same for dam); `No breeding recorded for Job47 Cold Boot Rabbit yet.` | — | Loaded |
| Pedigree preview offline | Dialog `Formal Pedigree (.HTM / PDF) — Job47 Cold Boot Rabbit`; toolbar `Include Primary Photo (This Export)`, `96%`, `Share Web Page`, `Save Web Page`, `Save PDF`, `Print`; style `Formal Certificate · Landscape · Classic Full Tree`. Embedded preview (14,529 chars): `My Workspace` / `Official 5-Generation Rabbit Pedigree Certificate · This document holds 5 generations.` / `Generated Dec 17, 2026 · Wright COI: 0.00% (Outcross)` / `Name: Job47 Cold Boot Rabbit` / `Tattoo / ID: CB-47` / `Sex: Doe` / `DOB: Unset` / `Weight: Unweighed`, with `Unknown` ancestor cards. No error notice | Opened **1,529 ms** | **Preview rendered offline** |
| Pedigree `Save PDF` and `Print` | `Save PDF` gave a download event named `pedigree-CB-47.pdf` (twice, 1,364 ms and 1,324 ms). `Print` left the dialog open, no text change and no notice | Print observed **4,945 ms** | PDF download triggered; native print dialog not observable in headless |
| Birth certificate offline | `Pet Birth Certificate — Job47 Cold Boot Rabbit`; toolbar `Include Primary Photo (This Export)`, `96%`, `Share Web Page`, `Save Web Page`, `Save PDF`, `Print`; note `Privacy mode: Breeder contact info & pricing omitted.` Embedded preview (5,265 chars): `COMPANION LIVESTOCK KEEPSAKE` / `Certificate of Birth` / `Official Companion Rabbit Birth Record` / `Job47 Cold Boot Rabbit` / `This certifies the birth of Job47 Cold Boot Rabbit, a Rabbit (Doe), born on Unset.` / `IDENTIFICATION / EAR ID CB-47`. `Save PDF` gave a download event named `birth-certificate-job47-cold-boot-rabbit.pdf` (1,336 ms). `Print` left the dialog open with no notice | Opened **992 ms**; Print observed **3,500 ms** | **Preview and PDF download offline** |
| Pedigree repeat at 390 × 844 | `Formal Pedigree (.HTM / PDF) — Job47 Phone Width Rabbit`; preview 14,535 chars (`My Workspace` / `Official 5-Generation Rabbit Pedigree Certificate · This document holds 5 generations.` / `Name: Job47 Phone Width Ra…`); `Save PDF` download `pedigree-CB-47P.pdf` | Preview **1,022 ms**; Save PDF **805 ms** | **Print path works at phone width** |
| Offline cold boot #2 (1280 × 900) | Force-closed again and reopened `/` offline: `My Workspace — All Species` fully rendered, controller `sw.js`, script `assets/index-BQ0MpXhC.js`; Herd showed `Active (12)`, `Archived (282)`, `Does (7)`, `Adults (8)`, `Viewing 1–8 of 8`, `Select All Shown (8)`, and the earlier offline animal `Job47 Cold Boot Rabbit` / `CB-47` was still there | `#page-title` **867 ms** | **Reopened fully; offline save persisted** |

### What failed, hung, or showed a raw error

- **Nothing in the app failed or hung.** The offline cold boot opened at 757 ms (390 × 844) and 867 ms (1280 × 900). Adding an animal closed in 1,356 ms and 907 ms. Both print previews opened and `Save PDF` raised downloads.
- **Defect ids: none.** No defect ID was assigned and no code was changed.
- **Console noise:** the first offline cold boot logged three failed background probes (`version.json`, `status.json`, `build.json`) as console errors and one info install-banner note. The app showed no error on screen. One repeat navigation at 390 × 844 logged a Cloudflare beacon CSP error injected by the preview tunnel (documented as tunnel-only in `FREEBUFF.md`, not a build fault).

### Storage and persistence

- OPFS `/db/pedigree_master.sqlite` was 520,192 B before the walk and still 520,192 B after the saves (one row fitted existing pages; the table size did not grow).
- IndexedDB names after the walk: `pedigree_diagnostics_v1`, `pedigree_local_db`, `pedigree_rolling_backups`, `pedigree_sync_v1`.
- The second offline cold boot at 1280 × 900 read `Job47 Cold Boot Rabbit` from the reopened workspace, so the offline save survived a force-close.

### Limits

- The Cloud browser is not a phone and not an installed PWA; no real airplane-mode switch, touch screen or native print dialog was used.
- `context.setOffline(true)` cut all requests, but `navigator.onLine` stayed `true` in this cloud browser. The app still opened fully.
- `preview_playwright` resets its viewport to 1024 × 633 between calls. The two cold-boot opens were measured with the viewport set inside the call (390 × 844 and 1280 × 900), the first save/print sequence ran at the 1024 × 633 default, and the full add + print was repeated at 390 × 844.
- Download events were captured with their file names, but the cloud browser did not expose the downloaded bytes (`download.path()` and `saveAs` returned `ENOENT`; `createReadStream` returned 0 B), so PDF page count and byte size were not checked here.
- Headless Chrome cannot show the system print dialog. `Print` left both preview dialogs open with no notice; this matches the job 43 limit.
- No screenshots were committed; exact screen words and timings are recorded above.

### Cleanup

No app code, copy, test, gate, ceiling, budget, dependency, prompt, scorecard, deploy file or protected folder changed. Scratch server and `/tmp/job47-*` files were removed; the static server on port 3004 was stopped. Only this findings page, the state page, the two README index rows, `IDLE_WORK.md` job 47 and one wire entry remain.

## PART 2 — FOR AI / DEVELOPERS

- **Build:** `origin/main` `948116b8cc79eeab1d60ab33bb5af949c6fc2bb4`; `npm run build` exit 0; `dist/build.json` = `{"entry":"assets/index-BQ0MpXhC.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-17T14:13:58.592Z","commit":"948116b8","dev":false}`; entry 378,402 B, sha256 `b16a5638444bd3f3eddab032e99c540e57f78215c14f2f6b1250fad66aadfd`; precache 128 entries / 4407.78 KiB; base `/`.
- **Server/browser:** fresh copy of `dist/` served from `/tmp/job47-serve` on port 3004 behind the chat preview hostname, `python3 -m http.server` with `.wasm` served as `application/wasm`; Cloud browser via `preview_playwright`, UA `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36`, `hardwareConcurrency` 16, `deviceMemory` 16; viewports 390 × 844, 1024 × 633 and 1280 × 900; service workers allowed.
- **Online phase:** Getting Started step 1 `Welcome to The Free Pedigree Project` (`GETTING STARTED · STEP 1 OF 3`), closed `Device Setup Check` with `Close`, `Continue` ×2, checked `input[name="getting-started-mode"][value="sample"]`, clicked `Finish setup`; Home `My Workspace — All Species` with 293 sample animals / 327 records; OPFS `pedigree_master.sqlite` 520,192 B. Earlier in the online phase the worker was `installing` with 109 cache entries; after waiting, the registration was `activated`, `navigator.serviceWorker.controller = https://<preview-host>/sw.js`, and `workbox-precache-v2-https://<preview-host>/` held 128 entries. Page script was `assets/index-BQ0MpXhC.js`.
- **Offline cut:** `context.setOffline(true)`; in-page cross-origin `fetch('https://example.com/', { mode: 'no-cors' })` rejected `Failed to fetch`; `fetch('/', { cache: 'no-store' })` resolved `ok: true, status: 200, bytes: 20186` from the service worker. `navigator.onLine` stayed `true` before and after the cut (environment quirk; requests failed with `net::ERR_INTERNET_DISCONNECTED`).
- **Force-close and reopen:** `await page.close()`, then `const p2 = await context.newPage()` in the same context (same OPFS, IndexedDB, service worker and localStorage); `p2.setViewportSize({ width: 390, height: 844 })`; `p2.goto(origin + '/', { waitUntil: 'domcontentloaded' })` returned in 264 ms; `#page-title` read `My Workspace — All Species` at 757 ms. Reopened page script `assets/index-BQ0MpXhC.js`; controller `sw.js`. `p2` console: info install note, failed probes `/version.json?_ts=1797516972879` (`ERR_INTERNET_DISCONNECTED`), `/status.json?_ts=1797516972880` (`ERR_INTERNET_DISCONNECTED`), `/build.json` (`ERR_FAILED`), each with `Failed to load resource`; 0 `pageerror`.
- **Offline add:** `/herd/` via nav link; clicked `Add Rabbit`; `role=dialog` text `Sample rabbit data is still here`; clicked `Keep both`; `Add Rabbit Record` dialog; filled `input[id$="-name"]` = `Job47 Cold Boot Rabbit`, `input[id$="-tattoo"]` = `CB-47`, clicked button `Doe`, clicked button `Save this rabbit` (aria-label); dialog count went 0 in 1,356 ms; status `Job47 Cold Boot Rabbit (CB-47) saved.`; `Active (11)` → `Active (12)`, `Does (6)` → `Does (7)`, `Adults (7)` → `Adults (8)`. Repeat at 390 × 844: `Job47 Phone Width Rabbit` / `CB-47P`, closed in 907 ms, `Active (12)` → `Active (13)`.
- **Offline print:** `.HTM / PDF` button opened dialog `Formal Pedigree (.HTM / PDF) — Job47 Cold Boot Rabbit` in 1,529 ms; iframe `srcdoc` length 14,529; `Save PDF` produced `download` event `pedigree-CB-47.pdf` in 1,364 ms and again in 1,324 ms; `Print` click waited 4,945 ms with dialog still open and no notice. `Birth Cert` opened `Pet Birth Certificate — Job47 Cold Boot Rabbit` in 992 ms; iframe `srcdoc` length 5,265; `Save PDF` produced `birth-certificate-job47-cold-boot-rabbit.pdf` in 1,336 ms; `Print` waited 3,500 ms with dialog still open. Repeat at 390 × 844: `Formal Pedigree (.HTM / PDF) — Job47 Phone Width Rabbit` opened in 1,022 ms, iframe 14,535 chars, `pedigree-CB-47P.pdf` in 805 ms. Cloud browser downloads could not be read back (`ENOENT` on `path()`/`saveAs()`, 0 B stream), so PDF bytes were not inspected.
- **Second cold boot:** closed `p2`, new page `setViewportSize({ width: 1280, height: 900 })`, `goto('/')` offline; `#page-title` `My Workspace — All Species` at 867 ms; controller `sw.js`; script `assets/index-BQ0MpXhC.js`; Herd `Active (12)`, `Archived (282)`, `Viewing 1–8 of 8`, row `Job47 Cold Boot Rabbit` present. Storage after walk: OPFS `/db/pedigree_master.sqlite` 520,192 B; `indexedDB.databases()` names listed above.
- **Change set:** docs only — this findings page, [`../state/offline-cold-boot-2026-12-17.md`](../state/offline-cold-boot-2026-12-17.md), README rows in `docs/README.md` and `docs/agent/README.md`, `docs/agent/state/IDLE_WORK.md` job 47, one `chats` wire entry and the regenerated wire index. No source, test, copy, gate, ceiling, budget, dependency, prompt, scorecard, deploy, decision, keep-off or `AskKim/Pedigree` file changed.
