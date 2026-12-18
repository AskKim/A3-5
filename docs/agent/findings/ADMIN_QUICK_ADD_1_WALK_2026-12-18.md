SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ADMIN-QUICK-ADD-1 browser walk and fresh-eyes check — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Fresh-eyes browser walk of [`ADMIN-QUICK-ADD-1`](./ADMIN_QUICK_ADD_1_2026-12-18.md) on fresh
`origin/main` `3346a58872ac80087bbbe32ee84c709e209e803e` (`3346a5887`). The feature landed as merge
`3346a5887`; this is the real-screen walk its original findings page said had not been done.

**Short answer — 3 of 5 checks pass; 2 fail on the 390 × 844 phone width.** The panel, text-only
rabbits, fresh batches, qadd-only Clear, the photo pack, offline use after one download, and keeper
absence all work. Two defects were found and no app code was changed (docs/findings only):

- **`QADD-HEADER-1` — check 1 fails at 390 × 844.** The **Admin Quick Add** button wraps onto a
  second header line at the left (`x=33`) instead of sitting top center/right; the close button
  also moves off the header's right edge (`x=167`). At 1280 × 900 it sits top right with the close
  button at the right edge. The keeper 390 screenshot shows the close button wrapping the same way
  with no Admin button, so the shared modal header wrap predates this feature; the Admin button now
  lands on that wrapped row. **Pre-tag** (fix before the release tag) and small, but not changed in
  this docs-only walk.
- **`QADD-CUSTOM-1` — check 2 fails at both widths.** A blank, `0`, or `201` custom count leaves
  **Add 1 quick-add rabbits** (blank/`0`) or **Add 200 quick-add rabbits** (`201`) disabled with
  **no plain message**: `role="alert"` is empty. `Enter 1–200.` exists in the panel's Add handler
  but the disabled button never calls it. No crash. **Pre-tag** fix is small (show the plain message
  and fix `1 quick-add rabbits`), but not changed here.

Small wording/layout nits for later: every Add/Clear shows the refresh toast `Local database
connection reset (N animals & P photos intact).` (internal-sounding, and `1 animals`); on 390 the
open panel makes the modal header 463 px tall (panel 330 px), pushing the form below the fold with
no horizontal overflow.

### Build stamp beside the walk

| Item | Value |
| --- | --- |
| Fresh `origin/main` | `3346a58872ac80087bbbe32ee84c709e209e803e` (short `3346a5887`) |
| Dev/admin build (checks 1–4) | `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npx vite build --base /A3-5/`; `admin` active; `build.json`: entry `assets/index-BgrYTx2P.js`, `builtAt` `2026-12-18T03:28:07.710Z`, `commit` `3346a588`, `dev: false`; served on loopback port 3008 under `/A3-5/` |
| Keeper build (check 5) | `npm run build`, base `/`; `build.json`: entry `assets/index-DXhtEASy.js`, `builtAt` `2026-12-18T03:50:25.774Z`, `commit` `3346a588`, `dev: false`; served on loopback port 3009 |
| Browser | Playwright Chromium 159 (Chrome for Testing 159.0.8154.6), headless on Linux; fresh browser context per width; **390 × 844** and **1280 × 900**, DPR 1 |
| Workspace | fresh empty Rabbit workspace plus one real rabbit `Real Walk Rabbit` / `WALK-REAL-1`; no sample herd; the photo pack was downloaded once in each width's fresh context |
| Screenshots | 30 PNGs under [`docs/screenshots/admin-quick-add-walk-2026-12-18/`](../../screenshots/admin-quick-add-walk-2026-12-18/) — 15 at 390 × 844 and 15 at 1280 × 900 |

### The five checks

| # | Check | Result | Exact words on screen and evidence | Screenshots |
| --- | --- | --- | --- | --- |
| 1 | Add Rabbit Record header: **Admin Quick Add** visible top center/right, no wrap or crowd of title or close at both widths | **FAIL at 390; PASS at 1280** — `QADD-HEADER-1` | Title `Add Rabbit Record`, subtitle `Species: Rabbit · Parent links restricted to Rabbit herd`, button `Admin Quick Add`. **1280:** title x281–586 y62–90, button x825–951 y65–103, close x959–999 y64–104 — one row, button right of centre, close at header right, no overlap or overflow. **390:** title x33–338 y59–87, button x33–159 y112–150 (second row, left), close x167–207 y111–151 (second row, not right edge); label stays one line, no overlap or overflow. Keeper 390 shows the close button wrapping alone, so the header wrap is pre-existing. | `01-add-rabbit-header-390.png`, `01-add-rabbit-header-1280.png`; keeper comparison `05-keeper-add-rabbit-390.png` |
| 2 | Press it: panel opens; presets 5/10/25/50 and custom number work, including blank/out-of-range with a plain message and no crash; no pack: text-only rabbits with `qadd-` ids, `admin-quick-add` tag and varied fields | **FAIL at both widths** — `QADD-CUSTOM-1` (blank/out-of-range message); panel, presets, custom `2`, and text-only Add pass | Panel: `Random test rabbits for Rabbit: qadd- ids, admin-quick-add tag; Clear removes only those.` / `Count:` `5` `10` `25` `50` `Custom` / `No cached pack — text-only works. Download on Admin → Installer builds.` / `Add 10 quick-add rabbits` / `Clear quick-add rabbits (0)`. Each preset selected (`aria-pressed="true"`) and the label read `Add 5`, `Add 10`, `Add 25`, `Add 50 quick-add rabbits`; custom `2` read `Add 2 quick-add rabbits` and was enabled. **Blank / `0`:** `Add 1 quick-add rabbits`, button disabled, no alert text. **`201`:** `Add 200 quick-add rabbits`, button disabled, no alert text. No crash at either width. Backup JSON after Add `5` then Add `2`: 7 `qadd-a-…` animals with `admin-quick-add` tag; examples (390): `qadd-a-mxsg6fpj26fntq-1`, `Hazel Hopkins`, `QA-6868-01`, `New Zealand` / `Blue`, DOB `2026-11-17`, 4931 g, `admin-quick-add \| long note: kept indoors in the cold snap then moved back to the barn`; `qadd-a-mxsg6fjw175p7k-2`, `Pepper Hopkins of Meadow`, `Lionhead` / `Himalayan`, DOB `2025-07-05`, 0 g, `admin-quick-add \| name has "quotes" & an apostrophe`; other rows varied names (`Willow Burrow`, `Juniper Meadow`), breeds (`Holland Lop`, `Flemish Giant`, `New Zealand White`), DOBs `2022-07-16`–`2026-11-17`, weights 0–4931 g, tattoos `QA-4163-05`–`QA-6868-01`, notes including blank suffix and `picked up at show`. 1280 repeated the same varied fields (e.g. `Ash Burrow of Barn`, `Dutch` / `Chestnut`, DOB `2024-11-29`, 1357 g; `Maple Cottontail`, `Lionhead` / `Himalayan`, 3858 g). | `02-panel-no-pack-390.png`, `02-panel-no-pack-1280.png`, `02-custom-201-disabled-390.png`, `02-custom-201-disabled-1280.png`, `02-panel-two-batches-390.png`, `02-panel-two-batches-1280.png` |
| 3 | Add again: new batch differs; Clear removes only `qadd-` rows and photos, real or sample rabbit stays; counts before/after | **PASS** | After first Add `Clear quick-add rabbits (5)`; after second Add `Clear quick-add rabbits (7)`. Batch ids differed per click (`mxsg6fpj26fntq` vs `mxsg6fjw175p7k` at 390; `mxsg78dk19khry` vs `mxsg78q6222yxl` at 1280) with different names, breeds, DOBs, weights, tattoos and notes. Backup before Clear: **8 animals** (7 `qadd-a-…` + `Real Walk Rabbit` `WALK-REAL-1`), **0 photos**; Herd before Clear showed the qadd rows alongside `Real Walk Rabbit`. Panel before Clear: `Clear quick-add rabbits (7)`; after: `Clear quick-add rabbits (0)`. Backup after Clear: **1 animal** (`Real Walk Rabbit`, `WALK-REAL-1`), **0 qadd**, **0 photos**; Herd `Viewing 1–1 of 1`. Toasts: before `Local database connection reset (8 animals & 0 photos intact).`; after `Local database connection reset (1 animals & 0 photos intact).` | `03-herd-before-clear-390.png`, `03-herd-before-clear-1280.png`, `03-herd-after-clear-390.png`, `03-herd-after-clear-1280.png` |
| 4 | Admin → Installer builds: photo pack card downloads, validates and caches; next Add shows photos; Clear removes qadd photos; offline reload + Add with pack cached | **PASS** | Before download: `Quick-add photo pack`, `Rabbit photos for Admin Quick Add. Download once; cached offline. Text-only works without it.`, `Download & cache quick-add pack`, `Not cached yet.` After: `Cached on this device: 4 photos. Saved admin-quick-add-pack.json (4 photos), cached offline.` Downloaded file 112,602 B, version 1, 4 `image/jpeg` data-URL photos (480×320, 400×297, 420×420, 300×555). Cache `pedigree-admin-quick-add-pack-v1` held key `https://pedigree.local/admin-quick-add-pack.v1.json` with 4 photos. Panel next Add: `Photo pack: 4 cached.`; Add `5` produced 5 qadd rabbits + 3 photos, `Clear quick-add rabbits (8)`, toast `Local database connection reset (6 animals & 3 photos intact).` Backup: 6 animals (5 qadd + real), 3 photos with `qadd-p-…` ids, `qadd-a-…` animalIds and captions `admin-quick-add \| hutch-flash-400.jpg` (390) / `admin-quick-add \| barn-sunlight-480.jpg`, `patio-shade-300.jpg` (1280). Clear: `(0)`, backup 1 animal + 0 photos, toast `Local database connection reset (1 animals & 0 photos intact).` **Offline:** context set offline (`navigator.onLine=false`, service worker controlling); reload of `/A3-5/herd/` had no error, showed `Real Walk Rabbit` and `Offline Workspace Mode — all records saved locally on device.` (390) / `Offline Ready` (1280); 0 failed requests; cache still held 4 photos; panel still said `Photo pack: 4 cached.` Offline Add `5`: 390 `Clear quick-add rabbits (8)` with toast `Local database connection reset (6 animals & 3 photos intact).` and Herd image `Clover Meadow` (`data:image/jpeg`); 1280 `Clear quick-add rabbits (10)` with toast `Local database connection reset (6 animals & 5 photos intact).` and 3 Herd thumbnails (`Daisy Meadow of Meadow`, `Daisy Whiskers`, `Juniper`). **Plain answer: PASS** — after one download the pack is usable offline; Add generated qadd rabbits with photos from Cache Storage with no network requests. | `04-installer-pack-cached-390.png`, `04-installer-pack-cached-1280.png`, `04-panel-cached-390.png`, `04-panel-cached-1280.png`, `04-panel-with-photos-390.png`, `04-panel-with-photos-1280.png`, `04-herd-with-photos-390.png`, `04-herd-with-photos-1280.png`, `04-herd-after-pack-clear-390.png`, `04-herd-after-pack-clear-1280.png`, `04-offline-reloaded-390.png`, `04-offline-reloaded-1280.png`, `04-offline-panel-after-add-390.png`, `04-offline-panel-after-add-1280.png`, `04-offline-herd-with-photos-390.png`, `04-offline-herd-with-photos-1280.png` |
| 5 | Keeper build: button absent on Add Rabbit Record; chunk/boot numbers match findings | **PASS** | Keeper Add Rabbit Record header text was only `Add Rabbit Record` / `Species: Rabbit · Parent links restricted to Rabbit herd` plus the close button; **no `Admin Quick Add` button** at either width, no Admin header button, zero page errors. `npm run verify:chunks`: `108 chunks, 630 static edges, 0 distinct cycle(s)`; largest code chunk 371 KiB (`index-DXhtEASy.js`), precache 129 entries / 4574 KiB, **boot 25 chunks / 1213 KiB** — matches the findings page's 108 chunks, 630 edges, 1,213 KiB. `npm run verify:bundle-budget` PASS for both directions (dev preview 115 chunks / 674 edges / 136 precache / 4939 KiB / boot 25 / 1216 KiB; keeper 108 / 630 / 129 / 4574 KiB / boot 25 / 1213 KiB). | `05-keeper-add-rabbit-390.png`, `05-keeper-add-rabbit-1280.png` |

### Defect and nit rows

| Id | Kind | Failing check | What happened / words | Catching check | Timing |
| --- | --- | --- | --- | --- | --- |
| `QADD-HEADER-1` | Defect | Walk check 1 at 390 × 844 | Header wraps: `Admin Quick Add` moves to a second row at left (x=33), close moves to x=167; not top center/right at 390. 1280 passes. Keeper 390 also wraps close with no Admin button, so it is the shared modal header wrap. | A 390-width browser layout assertion that title, `Admin Quick Add` and `Close modal` share one row with close at header right and no overlap; the jsdom render test does not measure geometry. | Pre-existing header wrap; **pre-tag** fix recommended (not changed in this docs-only walk). |
| `QADD-CUSTOM-1` | Defect | Walk check 2 at both widths | Blank/`0`/`201` custom count disables Add with no plain message; shows `Add 1 quick-add rabbits` (blank/`0`) or `Add 200 quick-add rabbits` (`201`); `Enter 1–200.` is never shown. No crash. | A focused component test (or browser check) entering blank/`0`/`201` and expecting the visible plain message `Enter 1–200.` plus no crash; existing render test covers only the `5` preset and Clear. | Introduced by this panel; **pre-tag** fix recommended (not changed here). |
| `QADD-NIT-1` | Wording nit | None (check 2/3/4 pass) | Every Add/Clear shows `Local database connection reset (N animals & P photos intact).`; internal-sounding and `1 animals`. | Human read of the success toast; consider silent refresh or plain wording later. | After tag is fine. |
| `QADD-NIT-2` | Layout nit | None (check 2 passes) | At 390 the open panel makes the modal header 463 px tall (panel 330 px); controls fit with no overflow, but the form below is pushed down. | 390-width visual read. | After tag is fine. |

### Limits

- Headless Chromium 159 on Linux through Playwright, loopback static server; no physical phone,
  Android/iOS device, Safari, Firefox or WebKit was tested.
- Each width used a fresh browser context and a fresh empty Rabbit workspace plus one manually added
  real rabbit; no sample herd was seeded. Screenshots are viewport shots at exactly 390 × 844 and
  1280 × 900, DPR 1.
- Offline was browser-context offline (`setOffline(true)`) after the app had been loaded online and
  its service worker was controlling. This is not a cold install with an empty cache. The Admin
  Installer builds list calls GitHub online; only the quick-add pack card and offline Herd/Add were
  walked.
- The pack is a JSON download with generated sample JPEG data URLs (112,602 B); no camera photos
  were used. No app code, copy, test, gate, ceiling, deploy file, live repo or prompt was changed;
  the original findings page got only a pointer to this page.

## PART 2 — FOR AI / DEVELOPERS

- **Walk harness:** Playwright Chromium 159 (`npx playwright install chromium` plus the rootless
  libraries from `scripts/setup-browser-libs.sh`), loopback Python static servers on 3008 (dev
  preview build at `/A3-5/`) and 3009 (keeper build at `/`). Dev preview built with
  `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npx vite build --base /A3-5/`; keeper
  built with `npm run build`. Each width ran in a new browser context; service worker was ready and
  controlling before the offline test. Screenshots were saved under
  `docs/screenshots/admin-quick-add-walk-2026-12-18/` (30 PNGs; 15 at 390 × 844, 15 at 1280 × 900).
- **Check 1 geometry evidence:** 1280 header rect x257–1023 y46–123; title x281–586 y62–90; button
  x825–951 y65–103; close x959–999 y64–104. 390 header rect x9–381 y43–168; title x33–338 y59–87;
  button x33–159 y112–150; close x167–207 y111–151. Both had zero horizontal overflow and zero
  text overlap. Keeper 390 has the close button alone on the second row; keeper 1280 keeps close at
  header right. Root cause is the shared `flex flex-wrap` header in `AnimalEditorModal.tsx` with a
  `mr-auto min-w-0` title block and wrapped children; no app change made here.
- **Check 2 data evidence:** Backups were exported through Import / Export Hub → `Timestamped Full
  Backup (.JSON)` and inspected locally. Before Clear, each width had 8 animals (7 qadd + 1 real),
  0 photos; after Clear, 1 real animal and 0 photos. Qadd rows had `qadd-a-` ids, notes starting
  `admin-quick-add |` (or `admin-quick-add | ` with empty suffix), and varied names, breeds,
  varieties, DOBs, grams, tattoos and notes. The panel's `Enter 1–200.` error is unreachable from
  the UI because `disabled={busy || !customInRange}` disables the only Add control; `customCount=''`
  and `'0'` both compute `count = clampAdminQuickAddCount(custom || 1)` = 1, and `'201'` clamps to
  200.
- **Check 4 pack and offline evidence:** `public/admin-quick-add-pack.json` downloaded as 112,602 B,
  `version: 1`, 4 photos (`barn-sunlight-480.jpg` 480×320, `hutch-flash-400.jpg` 400×297,
  `grass-bright-420.jpg` 420×420, `patio-shade-300.jpg` 300×555). Cache Storage key
  `https://pedigree.local/admin-quick-add-pack.v1.json` in `pedigree-admin-quick-add-pack-v1` held
  4 photos before and after the offline reload. After pack Add `5`: 6 animals / 5 qadd / 3 photos
  (photos had `qadd-p-` ids, `qadd-a-` animalIds, caption `admin-quick-add | <file>`); after Clear:
  1 animal / 0 photos. Offline reload had `navigator.onLine=false`, controller `true`, 0 failed
  requests; Add `5` created 3 photos (390) and 5 photos (1280) (`Local database connection reset (6
  animals & 3 photos intact).` / `(6 animals & 5 photos intact).`), and Herd images used
  `data:image/jpeg;base64,` sources. This confirms the pack alone is usable from Cache Storage once
  the app shell is cached and the service worker controls the page.
- **Check 5 numbers on fresh `origin/main` `3346a5887`:** `npm run build` → keeper `dist/build.json`
  entry `assets/index-DXhtEASy.js`, commit `3346a588`, `dev: false`; `npm run verify:chunks` → 108
  chunks, 630 static edges, 0 cycles, largest 371 KiB, precache 129 entries / 4574 KiB, boot 25
  chunks / 1213 KiB; `npm run verify:bundle-budget` → PASS for dev preview and keeper (dev preview
  115 chunks, 674 edges, 136 entries / 4939 KiB, boot 25 chunks / 1216 KiB; keeper unchanged from
  findings). Keeper browser modal had no `Admin Quick Add` button and no Admin header button at
  either width, with zero page errors.
- **Checks and scope:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links` and
  `git diff --check` run on this docs branch before landing; results are in the landing report.
  Files changed: this findings page, one pointer bullet in `ADMIN_QUICK_ADD_1_2026-12-18.md`, one
  README row in `docs/README.md` and one in `docs/agent/README.md`, and the 30 PNGs. No app code,
  tests, gates, ceilings, deploy files, prompts or live repo were touched. Scratch `/tmp` exports,
  build copies and logs are removed after landing.
