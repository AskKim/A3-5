SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# With no network: what works and what fails, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

**Job:** idle-work job 14 (Tier A, look and record only; no code, copy or test changed).

## PART 1 — FOR HUMANS

### The short answer

The published keeper preview at `https://askkim.github.io/A3-5/` works offline across its main
screens. Of the 16 routes and features this job names, **13 work with no network in the keeper build**,
**1 (QR handoff) works only when its hidden module is switched on**, and **2 (Reports, Economics) are
not switched on in this keeper build**. **No route itself failed offline.** One action on Settings
fails, and its words are untrue; one recovery screen can appear short of clean words; one install
button gave no words at all.

### Build stamp beside the lists

| Item | Value |
| --- | --- |
| Preview walked | `https://askkim.github.io/A3-5/` (Pages deploy) |
| Build stamp | `assets/index-BIkf6OoB.js`, commit `17cf3c13`, appVersion `0.1.0-alpha.3`, built `2026-12-16T09:41:51.499Z` |
| Stamp on screen (Settings top bar) | `v0.1.0-alpha.3 · build BIkf6OoB · 17cf3c13 · built 2026-12-16 04:41` |
| Fresh `origin/main` at start | `c865f7b4c` (all 12 GitHub check runs on that commit `completed / success`) |
| Device/browser | Cloud browser, Chrome 158 on Windows; viewports 390 × 844 and 1280 × 900 |
| State folder | [`docs/agent/state/offline-inventory-2026-12-16/`](../state/offline-inventory-2026-12-16/) (35 PNGs) |

### Method

1. Loaded the preview with the network on and finished Getting Started: farm `Offline Walk Herd`,
   Rabbit only, empty mode. Added Bramble (`OW-1`, Doe, New Zealand Red) and Hazel (`OW-2`) online.
2. Confirmed the service worker was registered and controlling the page (`1` registration), then set
   the browser context offline. A cross-origin `fetch` to `https://example.com` then failed with
   `Failed to fetch`; the app's own files came from the service worker cache.
3. Walked the routes with in-app taps/links first at 390 × 844 and then at 1280 × 900. Saves made
   offline: Clover (`OW-3`) added (`Clover (OW-3) saved.`, herd `Active (3)`), a `Weight Check`
   logged (`Weight Check logged.`), and a breeding logged (`Logged Hazel × Bramble and cascaded 6
   chores.`, ledger `Bramble × Hazel · Bred · COI 0.00%` / `Bred Dec 16, 2026 · Due Jan 16, 2027`).
   The breeding auto-added a fourth animal, `Hazel (No ID) — Buck` (`Needs Attention`), which is why
   later screens read `Active (4)` and the Import / Export hub read `4 animals · 1 breeding`.
4. Reports and Economics are not on in the keeper build; their direct URLs return the build's
   "not switched on" page at both widths. QR handoff (`qr-codes`) is also hidden at rest; to see
   what it does offline it was switched on with the app's browser-local override
   (`pedigree.dev.moduleStatusOverrides.v1 = {"qr-codes":"active"}`), then removed again. The
   override is a test aid, not a keeper-reachable switch.
5. No app code, copy, test, ceiling or budget was changed.

### Works with no network

All screens below loaded and showed the workspace records with the network cut, at both 390 × 844
and 1280 × 900 unless noted.

| # | Route / feature | What the keeper saw offline |
| --- | --- | --- |
| 1 | **Home** | `Offline Walk Herd — All Species`; species card `Rabbit`, `6 Open Chores`, `Export Agenda .ICS (0)`. |
| 2 | **Herd** | `Active (4)`, `Bucks (1)`, `Does (3)`; rows Bramble (`OW-1`, `5 lb 12 oz`), Clover (`OW-3`), Hazel (`OW-2`), Hazel (`Needs Attention`); `Viewing 1–4 of 4`. |
| 3 | **Animal record** | Bramble record `OW-1 · Rabbit · Active`, `Doe · New Zealand Red · DOB Unset`, `Weight 5 lb 12 oz`, breeding `Bramble × Hazel · Bred`, journal and photo area. |
| 4 | **Add animal** | `Add Rabbit Record` form opens; Clover saved offline with toast `Clover (OW-3) saved.`, herd `Active (3)` at that moment. |
| 5 | **Breeding** | `Rabbit Pairing & Breeding Notes`; saved a pairing offline: toast `Logged Hazel × Bramble and cascaded 6 chores.`; ledger `Rabbit Breeding & Kindling Ledger (1)` / `Bramble × Hazel · Bred · COI 0.00%` / `Bred Dec 16, 2026 · Due Jan 16, 2027`. |
| 6 | **Weights & care journal** | `Log Weight / Care` form opened inline; `Save Entry` saved offline with toast `Weight Check logged.`; journal showed `Offline weigh 5 lb 12 oz` and `Second offline weigh`. |
| 7 | **Tasks** | `/tasks/` shows `Tasks — Rabbit`, `6 open · 0 done. Overdue chores first; tick one off or link it to an animal.`, the six chores from the offline breeding (Palpation Check, Place Nestbox, Expected Kindling Check & Kit Count, Remove & Clean Nestbox, Rebreed Readiness Check, Wean Kits) with due dates and animal links. |
| 8 | **Pedigree** | Subject picker, `Wright COI: 0.00% (Outcross)`, `4-Gen` tree, `15 things to fix in the 3-gen tree`; `Export .HTM / Print PDF` opened the `4-Generation Pedigree — Bramble` print preview with Share / Save PDF / Print and style controls. |
| 9 | **Print preview** | Birth certificate modal `Pet Birth Certificate — Bramble` rendered the full certificate; Batch Print modal `Batch Print — Stacked Formal Pedigrees (1-Up) (1 Rabbit)` rendered its preview; `Share Web Page` offline fell back to a saved file with the notice `"offline-walk-herd-rabbit-stacked-pedigrees-1-2026-12-16.htm" was not shared, so it was saved instead.` |
| 10 | **Import / Export hub** | Loaded with live counts `4 animals · 1 breeding`, `1 species · 6 chores`, `Local Backups 4 snapshots`, sections 01–03. `Complete Archive (.ZIP)` downloaded offline: `Saved pedigree-archive-2026-12-16-051628.zip to your browser's Downloads folder (4 animals · 0 photo files · 4.9 KB).` |
| 11 | **Settings** | Loaded with build stamp, quick launchers and six settings sections. (Its `Check for update` action is the one failure below.) |
| 12 | **Storage** | Settings → `Device Storage, Photos & Memory` showed `On-Device Storage Quota`, `Protected`, `8.18 MB / 10248.18 MB (0.1%)`, `Image Optimization Profile: 0 photos · 0 B`, `Your Current Local Workspace: 12 saved records`. |
| 13 | **Calendar import** | `Review a Calendar (.ICS) File` opened `Import from a calendar file` with the date window `2026-08-16 to 2027-03-16`. A local `.ics` read offline gave `Read 1 entry in scratch-offline-test.ics — no breeding pairings ready.` and `Skipped RAB - bred OffBunny x OffDoe — Code RAB is not assigned to a species yet.` (the 1024-wide evidence shot is noted below). |
| 14 | **QR handoff** (needs hidden `qr-codes` switched on) | With the module override, Batch Print listed `QR Cards (8-Up)`; the preview `Batch Print — QR Cage Cards (8-Up) (1 Rabbit)` rendered a signed QR cage card for Clover offline at 390 and 1280. In the keeper build as shipped the QR layout and `QR Profile Code` button are absent, because `qr-codes` is `hidden` in `MODULE_STATUS`. The receiving phone still needs to load the app address over a network once; that receiving side was not walked here. |

### Fails with the network cut

1. **Settings → `Check for update`** — shows **`· up to date`** and **`· checked just now`**.
   Exact top-bar text seen offline at 390 and 1280:
   `v0.1.0-alpha.3 · build BIkf6OoB · 17cf3c13 · built 2026-12-16 04:41 · up to date · checked just now`.
   The network is cut, yet the app reports the build is current. It compares a cached
   `/build.json` served by the service worker (`fetch` to `/A3-5/build.json` returned `200` offline;
   `https://example.com` failed), so the check cannot know what the server serves. This is the worst
   message in the walk: it tells the keeper something untrue and gives no way out.
   Screenshots: [19-update-check-offline-390.png](../state/offline-inventory-2026-12-16/19-update-check-offline-390.png),
   [d07b-update-check-offline-1280.png](../state/offline-inventory-2026-12-16/d07b-update-check-offline-1280.png).
2. **Startup Recovery Guard** — seen once during the offline route sweep (moving between offline
   page loads inside 60 seconds). The whole screen reads:
   `Startup Recovery Guard` / `Crash-Loop Protection Activated` /
   `The Free Pedigree Project detected 3 interrupted startups within 60 seconds and cleared cached Service Worker scripts automatically to break any reload loop.` /
   `Your offline IndexedDB herd records and photos remain safely intact.` /
   `Cached offline bundles were purged so the app can fetch clean files.` /
   `Next step: Reload now, or open ?emergency_reset=true anytime you need a clean cache reset.` /
   button `Reload Clean App`.
   The screen tells the keeper their records are safe, which is true, but its way out assumes the
   network: after purging cached bundles offline, `Reload now` cannot fetch clean files. The screen
   never says that an offline device must wait for the network before reloading. It could not be
   reproduced a second time when the pages were left to settle; the captured walk above is the one
   sighting, and it is recorded here as a defect (`OFFLINE-2`). No 390 screenshot of this screen was
   kept (the earlier capture was removed with the first pass).
3. **Install app pressed offline (no words)** — tapping `Install app` in the banner removed the
   `Install app` and `Dismiss` buttons and showed no dialog, toast or message in the app. The
   browser's own install prompt is native UI and cannot be seen in this automated browser, so
   whether Chrome opened one is not proved; what is proved is that the app itself said nothing.
   Recorded as `OFFLINE-3` (silent action).

### Not in this keeper build (not an offline failure)

- **Reports** — `/A3-5/reports/` (390 and 1280) shows:
  `This page is not here` / `Address /A3-5/reports/. Reports is not switched on in this build. It is one of the app’s screens, and this copy of The Free Pedigree Project has that part turned off.` / `Screens: Dashboard Herd Bench Breeding Growth Pedigree Memo Import Settings.` / `click here to open The Free Pedigree Project`.
  `reports` is `hidden` in the keeper build's `MODULE_STATUS`; this page is plain and has a link home.
- **Economics** — `/A3-5/economics/` shows the same page with `Address /A3-5/economics/. Economics is not switched on in this build.`; `economics` is `hidden` in the keeper build.
- **QR handoff** and **Reports/Economics with a module override**: switching them on through the
  browser-local override gave an in-app Reports page with an empty content area even online (the
  omitted screen chunk is not in the keeper build), so no offline verdict for those screens is
  offered here. QR handoff rendered offline with the override, as listed above.

### Failures whose words do not explain themselves, worst first

1. **`OFFLINE-1` — `Check for update` offline says `up to date · checked just now`** (Settings).
   Untrue claim, no mention of the network, no next step. A keeper would believe the app checked
   and is current. It should say the check could not be made while offline and that records and
   work are unaffected. No fix made in this job (docs only).
2. **`OFFLINE-2` — `Crash-Loop Protection Activated` short of an offline way out**
   (Startup Recovery Guard). It names what happened and that records are intact, but the only way
   out it gives (`Reload now` / `Reload Clean App`, or `?emergency_reset=true`) cannot fetch clean
   files while the network is cut; it does not say so. No fix made.
3. **`OFFLINE-3` — `Install app` offline gives no words at all** (Home banner). Silent on screen
   after the buttons disappear. Caveat above about the native browser prompt. No fix made.

Everything else that went wrong by design explained itself and named a way out: `Share Web Page`
said `"…json" was not shared, so it was saved instead.`; the calendar import said which entry was
skipped and why (`Code RAB is not assigned to a species yet.`); Reports/Economics said they are not
switched on and linked home; offline reloads of `/` and `/import-export/` came back from the service
worker with the same records.

### What was not proven / left open

- Not a phone or installed PWA: cloud Chrome 158 on Windows at 390 × 844 and 1280 × 900, no touch
  emulation, no real airplane mode, no print dialog fired (print preview rendered instead).
- QR receiving side (what a buyer's phone shows after scanning) was not walked; job 13 covers the
  QR handoff itself.
- Save App Preferences, Add a chore, photo upload, and restoring a backup offline were not walked
  in this job.
- The Crash-Loop guard screening was seen once and not reproduced deliberately; the exact trigger
  timing was not measured.
- `OFFLINE-1`, `OFFLINE-2` and `OFFLINE-3` are recorded for a later fix; this job changes no code,
  copy or test.

### Screenshot files

All under [`docs/agent/state/offline-inventory-2026-12-16/`](../state/offline-inventory-2026-12-16/).
All are 390 × 844 or 1280 × 900 except `17-calendar-import-matched-1024.png` (the match result was
captured before the second pass at the right widths; the 390 dialog is `16-calendar-import-390.png`).

- **390 × 844:** [01-home-390.png](../state/offline-inventory-2026-12-16/01-home-390.png),
  [02-herd-390.png](../state/offline-inventory-2026-12-16/02-herd-390.png),
  [03-animal-record-390.png](../state/offline-inventory-2026-12-16/03-animal-record-390.png),
  [04-weigh-form-390.png](../state/offline-inventory-2026-12-16/04-weigh-form-390.png),
  [05-weigh-saved-390.png](../state/offline-inventory-2026-12-16/05-weigh-saved-390.png),
  [05-reports-390.png](../state/offline-inventory-2026-12-16/05-reports-390.png),
  [06-birth-cert-390.png](../state/offline-inventory-2026-12-16/06-birth-cert-390.png),
  [06-economics-390.png](../state/offline-inventory-2026-12-16/06-economics-390.png),
  [07-add-animal-390.png](../state/offline-inventory-2026-12-16/07-add-animal-390.png),
  [08-breeding-390.png](../state/offline-inventory-2026-12-16/08-breeding-390.png),
  [11-tasks-390.png](../state/offline-inventory-2026-12-16/11-tasks-390.png),
  [13-pedigree-390.png](../state/offline-inventory-2026-12-16/13-pedigree-390.png),
  [14-pedigree-print-preview-390.png](../state/offline-inventory-2026-12-16/14-pedigree-print-preview-390.png),
  [15-import-export-390.png](../state/offline-inventory-2026-12-16/15-import-export-390.png),
  [16-calendar-import-390.png](../state/offline-inventory-2026-12-16/16-calendar-import-390.png),
  [17-calendar-import-matched-1024.png](../state/offline-inventory-2026-12-16/17-calendar-import-matched-1024.png),
  [18-settings-390.png](../state/offline-inventory-2026-12-16/18-settings-390.png),
  [19-update-check-offline-390.png](../state/offline-inventory-2026-12-16/19-update-check-offline-390.png),
  [20-storage-settings-390.png](../state/offline-inventory-2026-12-16/20-storage-settings-390.png),
  [21-batch-print-preview-390.png](../state/offline-inventory-2026-12-16/21-batch-print-preview-390.png),
  [22-print-share-offline-390.png](../state/offline-inventory-2026-12-16/22-print-share-offline-390.png),
  [24-qr-handoff-390.png](../state/offline-inventory-2026-12-16/24-qr-handoff-390.png).
- **1280 × 900:** [d01-home-1280.png](../state/offline-inventory-2026-12-16/d01-home-1280.png),
  [d02-herd-1280.png](../state/offline-inventory-2026-12-16/d02-herd-1280.png),
  [d03-animal-record-1280.png](../state/offline-inventory-2026-12-16/d03-animal-record-1280.png),
  [d04-add-animal-1280.png](../state/offline-inventory-2026-12-16/d04-add-animal-1280.png),
  [d05-breeding-1280.png](../state/offline-inventory-2026-12-16/d05-breeding-1280.png),
  [d06-pedigree-1280.png](../state/offline-inventory-2026-12-16/d06-pedigree-1280.png),
  [d07-settings-1280.png](../state/offline-inventory-2026-12-16/d07-settings-1280.png),
  [d07b-update-check-offline-1280.png](../state/offline-inventory-2026-12-16/d07b-update-check-offline-1280.png),
  [d08-storage-1280.png](../state/offline-inventory-2026-12-16/d08-storage-1280.png),
  [d09-import-export-1280.png](../state/offline-inventory-2026-12-16/d09-import-export-1280.png),
  [d10-tasks-1280.png](../state/offline-inventory-2026-12-16/d10-tasks-1280.png),
  [d11-reports-1280.png](../state/offline-inventory-2026-12-16/d11-reports-1280.png),
  [d12-economics-1280.png](../state/offline-inventory-2026-12-16/d12-economics-1280.png),
  [24-qr-handoff-1280.png](../state/offline-inventory-2026-12-16/24-qr-handoff-1280.png).

## PART 2 — FOR AI / DEVELOPERS

- **Build walked:** `https://askkim.github.io/A3-5/build.json` on 2026-12-16 read
  `{"entry":"assets/index-BIkf6OoB.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T09:41:51.499Z","commit":"17cf3c13","dev":false}`.
  Settings showed the same stamp locally. Fresh `git fetch origin main` at start read `c865f7b4c`;
  all 12 check runs on `c865f7b4c` were `completed / success`.
- **Offline proof:** service worker registered and controlling before the cut; after
  `context.setOffline(true)`, `fetch('https://example.com')` rejected with `Failed to fetch`, while
  same-origin `fetch('/A3-5/build.json')` returned `200` from the service worker and
  `/A3-5/this-is-random-…` returned the cached `404` shell. Workbox precache
  (`workbox-precache-v2-https://askkim.github.io/A3-5/`) held 130 entries.
- **Defect OFFLINE-1 (update check claim):** `src/components/AdminBuildStamp.tsx` `runCheck` uses
  `fetch(buildJsonCheckUrl(), { cache: 'no-store' })`; the comment at lines 262–264 says every real
  failure is `Could not check`, never `up to date`. Offline, the service worker answers the request
  with the cached manifest, `compareBuildManifest` returns `current`, and the UI renders
  `· up to date` + `· checked just now` (lines 379, 387). The fix (a later job) is to detect an
  offline/cached answer or refuse `current` when the request came from the service worker cache.
- **Defect OFFLINE-2 (crash-loop guard offline):** `public/boot/guard.js` lines 226–245 reads the
  pending-boot marker, purges SW/caches via `purgeSwAndCachesPreservingDb()` and shows the
  `Startup Recovery Guard` card with `Reload now` / `?emergency_reset=true`. The copy promises the
  app can "fetch clean files", which is false while offline; a later fix should name the offline
  state and say to reconnect before reloading. Seen when offline startups were navigated away from
  inside the 60 s window (`isAppRouteEnabled`/boot not yet stable).
- **Defect OFFLINE-3 (install banner silent):** `Install app` handler removes the banner actions with
  no visible app message in the automated browser; verify on a real Chrome install flow before
  changing copy.
- **Hidden modules on the keeper preview:** `reports` and `economics` are `hidden` in
  `MODULE_STATUS` (`src/app/moduleHiderIds.ts:179-181`), and their prerendered URLs serve the
  hidden-omission page (`docs/agent/findings/HIDDEN_MODULE_SURFACE_SWEEP_2026-12-15.md`).
  `qr-codes` is `hidden` at `src/app/moduleHiderIds.ts:200`; the browser-local override
  `pedigree.dev.moduleStatusOverrides.v1` enabled it for the QR check only and was removed before
  the final 1280 pass.
- **Change set:** docs and screenshots only — this findings page,
  `docs/agent/state/offline-inventory-2026-12-16/` (35 PNGs), `docs/README.md` row,
  `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`) job 14 done line, and one wire entry in
  `docs/agent/team/wire/bo.md` (with `npm run wire:index`). No source, test, plan, copy, budget,
  ceiling, gate, deploy, decision, scorecard, keep-off, `prompts/master_system_prompt.md` or
  `AskKim/Pedigree` file changed.
