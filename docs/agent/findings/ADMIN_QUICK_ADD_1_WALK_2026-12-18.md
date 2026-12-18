SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ADMIN-QUICK-ADD-1 browser walk and fresh-eyes check — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Fresh-eyes browser walk of `ADMIN-QUICK-ADD-1` (ADMIN_QUICK_ADD_1_2026-12-18.md) — retired 2026-12-18; see docs/agent/state/admin-quick-add-1-2026-12-18.md on fresh
`origin/main` `3346a58872ac80087bbbe32ee84c709e209e803e` (`3346a5887`). The feature landed as merge
`3346a5887`; this is the real-screen walk its original findings page said had not been done.

**Original walk — 3 of 5 checks pass; 2 fail on the 390 × 844 phone width.** The panel, text-only
rabbits, fresh batches, qadd-only Clear, the photo pack, offline use after one download, and keeper
absence all work. Two defects were found and no app code was changed in that docs-only walk:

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

**Fix — both defects are fixed in commit `68a48a74c34b66b7da556e81265304cae1d582b4` (`68a48a74c`).**
The re-walk after the fix passes all 5 checks at 390 × 844 and 1280 × 900, admin and keeper. The
`1 animals` plural slip in the reset toast is fixed to `1 animal` in the same commit; the toast's
internal-sounding wording and `QADD-NIT-2` (open-panel header height, now 475 px) remain open nits.
See [Fix re-walk — 2026-12-18](#fix-re-walk--2026-12-18) for geometry, test and budget evidence.

### Build stamp beside the walk

| Item | Value |
| --- | --- |
| Fresh `origin/main` | `3346a58872ac80087bbbe32ee84c709e209e803e` (short `3346a5887`) |
| Dev/admin build (checks 1–4) | `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npx vite build --base /A3-5/`; `admin` active; `build.json`: entry `assets/index-BgrYTx2P.js`, `builtAt` `2026-12-18T03:28:07.710Z`, `commit` `3346a588`, `dev: false`; served on loopback port 3008 under `/A3-5/` |
| Keeper build (check 5) | `npm run build`, base `/`; `build.json`: entry `assets/index-DXhtEASy.js`, `builtAt` `2026-12-18T03:50:25.774Z`, `commit` `3346a588`, `dev: false`; served on loopback port 3009 |
| Browser | Playwright Chromium 159 (Chrome for Testing 159.0.8154.6), headless on Linux; fresh browser context per width; **390 × 844** and **1280 × 900**, DPR 1 |
| Workspace | fresh empty Rabbit workspace plus one real rabbit `Real Walk Rabbit` / `WALK-REAL-1`; no sample herd; the photo pack was downloaded once in each width's fresh context |
| Screenshots | 30 PNGs under [`docs/screenshots/admin-quick-add-walk-2026-12-18/`](../../screenshots/admin-quick-add-walk-2026-12-18/) — 15 at 390 × 844 and 15 at 1280 × 900 |

### Fix re-walk build stamp

| Item | Value |
| --- | --- |
| Base `origin/main` before fix | `70c5f7e29714d9ed1d397e906bc161c90aa80f15` (`70c5f7e29`), which includes this walk page; merged concurrent `origin/main` landings (`276e2037b`, `17c92382b`, `df3240757`) before landing |
| Fix commits | initial `00048feebedac709ad7b11a5b27fe512ae8b1f8a` (`00048feeb`) and final budget-safe commit `68a48a74c34b66b7da556e81265304cae1d582b4` (`68a48a74c`) |
| Dev preview build | `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npx vite build --base /A3-5/`; `admin` active; entry hash varies with the build timestamp |
| Keeper build | `npm run build`, base `/`; entry hash varies with the build timestamp |
| Browser | Playwright Chromium 159, headless on Linux; fresh browser context per width; **390 × 844** and **1280 × 900**, DPR 1; zero console/page errors |
| Screenshots | 20 PNGs under [`docs/screenshots/admin-quick-add-fix-2026-12-18/`](../../screenshots/admin-quick-add-fix-2026-12-18/) — 10 at 390 × 844 and 10 at 1280 × 900 |

### The five checks

| # | Check | Result | Exact words on screen and evidence | Screenshots |
| --- | --- | --- | --- | --- |
| 1 | Add Rabbit Record header: **Admin Quick Add** visible top center/right, no wrap or crowd of title or close at both widths | **PASS after fix** — `QADD-HEADER-1` fixed in `68a48a74c` (original walk: FAIL at 390, PASS at 1280) | Title `Add Rabbit Record`, subtitle `Species: Rabbit · Parent links restricted to Rabbit herd`, button `Admin Quick Add`. **1280:** title x281–586 y62–90, button x825–951 y65–103, close x959–999 y64–104 — one row, button right of centre, close at header right, no overlap or overflow. **390:** title x33–338 y59–87, button x33–159 y112–150 (second row, left), close x167–207 y111–151 (second row, not right edge); label stays one line, no overlap or overflow. Keeper 390 shows the close button wrapping alone, so the header wrap is pre-existing. | `01-add-rabbit-header-390.png`, `01-add-rabbit-header-1280.png`; keeper comparison `05-keeper-add-rabbit-390.png` |
| 2 | Press it: panel opens; presets 5/10/25/50 and custom number work, including blank/out-of-range with a plain message and no crash; no pack: text-only rabbits with `qadd-` ids, `admin-quick-add` tag and varied fields | **PASS after fix** — `QADD-CUSTOM-1` fixed in `68a48a74c` (original walk: FAIL at both widths) | Panel: `Random test rabbits for Rabbit: qadd- ids, admin-quick-add tag; Clear removes only those.` / `Count:` `5` `10` `25` `50` `Custom` / `No cached pack — text-only works. Download on Admin → Installer builds.` / `Add 10 quick-add rabbits` / `Clear quick-add rabbits (0)`. Each preset selected (`aria-pressed="true"`) and the label read `Add 5`, `Add 10`, `Add 25`, `Add 50 quick-add rabbits`; custom `2` read `Add 2 quick-add rabbits` and was enabled. **Blank / `0`:** `Add 1 quick-add rabbits`, button disabled, no alert text. **`201`:** `Add 200 quick-add rabbits`, button disabled, no alert text. No crash at either width. Backup JSON after Add `5` then Add `2`: 7 `qadd-a-…` animals with `admin-quick-add` tag; examples (390): `qadd-a-mxsg6fpj26fntq-1`, `Hazel Hopkins`, `QA-6868-01`, `New Zealand` / `Blue`, DOB `2026-11-17`, 4931 g, `admin-quick-add \| long note: kept indoors in the cold snap then moved back to the barn`; `qadd-a-mxsg6fjw175p7k-2`, `Pepper Hopkins of Meadow`, `Lionhead` / `Himalayan`, DOB `2025-07-05`, 0 g, `admin-quick-add \| name has "quotes" & an apostrophe`; other rows varied names (`Willow Burrow`, `Juniper Meadow`), breeds (`Holland Lop`, `Flemish Giant`, `New Zealand White`), DOBs `2022-07-16`–`2026-11-17`, weights 0–4931 g, tattoos `QA-4163-05`–`QA-6868-01`, notes including blank suffix and `picked up at show`. 1280 repeated the same varied fields (e.g. `Ash Burrow of Barn`, `Dutch` / `Chestnut`, DOB `2024-11-29`, 1357 g; `Maple Cottontail`, `Lionhead` / `Himalayan`, 3858 g). | `02-panel-no-pack-390.png`, `02-panel-no-pack-1280.png`, `02-custom-201-disabled-390.png`, `02-custom-201-disabled-1280.png`, `02-panel-two-batches-390.png`, `02-panel-two-batches-1280.png` |
| 3 | Add again: new batch differs; Clear removes only `qadd-` rows and photos, real or sample rabbit stays; counts before/after | **PASS** | After first Add `Clear quick-add rabbits (5)`; after second Add `Clear quick-add rabbits (7)`. Batch ids differed per click (`mxsg6fpj26fntq` vs `mxsg6fjw175p7k` at 390; `mxsg78dk19khry` vs `mxsg78q6222yxl` at 1280) with different names, breeds, DOBs, weights, tattoos and notes. Backup before Clear: **8 animals** (7 `qadd-a-…` + `Real Walk Rabbit` `WALK-REAL-1`), **0 photos**; Herd before Clear showed the qadd rows alongside `Real Walk Rabbit`. Panel before Clear: `Clear quick-add rabbits (7)`; after: `Clear quick-add rabbits (0)`. Backup after Clear: **1 animal** (`Real Walk Rabbit`, `WALK-REAL-1`), **0 qadd**, **0 photos**; Herd `Viewing 1–1 of 1`. Toasts: before `Local database connection reset (8 animals & 0 photos intact).`; after `Local database connection reset (1 animals & 0 photos intact).` | `03-herd-before-clear-390.png`, `03-herd-before-clear-1280.png`, `03-herd-after-clear-390.png`, `03-herd-after-clear-1280.png` |
| 4 | Admin → Installer builds: photo pack card downloads, validates and caches; next Add shows photos; Clear removes qadd photos; offline reload + Add with pack cached | **PASS** | Before download: `Quick-add photo pack`, `Rabbit photos for Admin Quick Add. Download once; cached offline. Text-only works without it.`, `Download & cache quick-add pack`, `Not cached yet.` After: `Cached on this device: 4 photos. Saved admin-quick-add-pack.json (4 photos), cached offline.` Downloaded file 112,602 B, version 1, 4 `image/jpeg` data-URL photos (480×320, 400×297, 420×420, 300×555). Cache `pedigree-admin-quick-add-pack-v1` held key `https://pedigree.local/admin-quick-add-pack.v1.json` with 4 photos. Panel next Add: `Photo pack: 4 cached.`; Add `5` produced 5 qadd rabbits + 3 photos, `Clear quick-add rabbits (8)`, toast `Local database connection reset (6 animals & 3 photos intact).` Backup: 6 animals (5 qadd + real), 3 photos with `qadd-p-…` ids, `qadd-a-…` animalIds and captions `admin-quick-add \| hutch-flash-400.jpg` (390) / `admin-quick-add \| barn-sunlight-480.jpg`, `patio-shade-300.jpg` (1280). Clear: `(0)`, backup 1 animal + 0 photos, toast `Local database connection reset (1 animals & 0 photos intact).` **Offline:** context set offline (`navigator.onLine=false`, service worker controlling); reload of `/A3-5/herd/` had no error, showed `Real Walk Rabbit` and `Offline Workspace Mode — all records saved locally on device.` (390) / `Offline Ready` (1280); 0 failed requests; cache still held 4 photos; panel still said `Photo pack: 4 cached.` Offline Add `5`: 390 `Clear quick-add rabbits (8)` with toast `Local database connection reset (6 animals & 3 photos intact).` and Herd image `Clover Meadow` (`data:image/jpeg`); 1280 `Clear quick-add rabbits (10)` with toast `Local database connection reset (6 animals & 5 photos intact).` and 3 Herd thumbnails (`Daisy Meadow of Meadow`, `Daisy Whiskers`, `Juniper`). **Plain answer: PASS** — after one download the pack is usable offline; Add generated qadd rabbits with photos from Cache Storage with no network requests. | `04-installer-pack-cached-390.png`, `04-installer-pack-cached-1280.png`, `04-panel-cached-390.png`, `04-panel-cached-1280.png`, `04-panel-with-photos-390.png`, `04-panel-with-photos-1280.png`, `04-herd-with-photos-390.png`, `04-herd-with-photos-1280.png`, `04-herd-after-pack-clear-390.png`, `04-herd-after-pack-clear-1280.png`, `04-offline-reloaded-390.png`, `04-offline-reloaded-1280.png`, `04-offline-panel-after-add-390.png`, `04-offline-panel-after-add-1280.png`, `04-offline-herd-with-photos-390.png`, `04-offline-herd-with-photos-1280.png` |
| 5 | Keeper build: button absent on Add Rabbit Record; chunk/boot numbers match findings | **PASS** | Keeper Add Rabbit Record header text was only `Add Rabbit Record` / `Species: Rabbit · Parent links restricted to Rabbit herd` plus the close button; **no `Admin Quick Add` button** at either width, no Admin header button, zero page errors. `npm run verify:chunks`: `108 chunks, 630 static edges, 0 distinct cycle(s)`; largest code chunk 371 KiB (`index-DXhtEASy.js`), precache 129 entries / 4574 KiB, **boot 25 chunks / 1213 KiB** — matches the findings page's 108 chunks, 630 edges, 1,213 KiB. `npm run verify:bundle-budget` PASS for both directions (dev preview 115 chunks / 674 edges / 136 precache / 4939 KiB / boot 25 / 1216 KiB; keeper 108 / 630 / 129 / 4574 KiB / boot 25 / 1213 KiB). | `05-keeper-add-rabbit-390.png`, `05-keeper-add-rabbit-1280.png` |

### Defect and nit rows

| Id | Kind | Failing check | What happened / words | Catching check | Timing |
| --- | --- | --- | --- | --- | --- |
| `QADD-HEADER-1` | Defect — **FIXED in `68a48a74c`** | Walk check 1 at 390 × 844 | Original walk: header wraps, `Admin Quick Add` moves to a second row at left (x=33), close moves to x=167; keeper 390 also wraps close with no Admin button. Fixed: header is a three-column grid (inline `grid-template-columns: 1fr auto auto`), title block `min-w-0`, trigger/close `ml-2`, panel `col-span-full order-last`; admin title/button/close share row 1 at 390 and 1280, keeper close stays at right edge, panel sits below. | Width-aware checks in `src/components/__tests__/adminQuickAdd.render.test.tsx` at 390 and 1280 for admin and keeper (fail on old main, pass after); repeatable Playwright geometry assertions in the fix re-walk. | Fixed before tag in `68a48a74c`; re-walk check 1 passes at both widths in admin and keeper builds. |
| `QADD-CUSTOM-1` | Defect — **FIXED in `68a48a74c`** | Walk check 2 at both widths | Original walk: blank/`0`/`201` custom count disables Add with no plain message; shows `Add 1 quick-add rabbits` (blank/`0`) or `Add 200 quick-add rabbits` (`201`); `Enter 1–200.` is never shown. Fixed: every invalid custom value (blank, zero, negative, over 200, not whole) shows visible `Enter 1–200.` in the alert while Add stays disabled; label is `1 quick-add rabbit` for one and `N quick-add rabbits` for more. | Component tests in `adminQuickAdd.render.test.tsx` cover blank/`0`/`-1`/`201`/`1.5`, the visible alert, disabled Add, singular/plural labels and valid Add 1/2; browser re-walk checks the same at 390 and 1280. | Fixed before tag in `68a48a74c`; re-walk check 2 passes at both widths. |
| `QADD-NIT-1` | Wording nit — singular **FIXED in `68a48a74c`**; internal wording open | None (check 2/3/4 pass) | Every Add/Clear shows `Local database connection reset (N animals & P photos intact).`; internal-sounding and `1 animals`. Fixed the singular slip: reset toast now says `1 animal` (`useDiagnosticsMaintenance.ts`); internal-sounding wording left as recorded per work order. | Human read of the success toast; diagnostics tests assert singular/plural animal count. | After tag is fine for remaining wording. |
| `QADD-NIT-2` | Layout nit — still open | None (check 2 passes) | At 390 the open panel makes the modal header 475 px tall (panel 330 px) after the header fix (was 463 px); controls fit with no overflow, but the form below is pushed down. | 390-width visual read. | After tag is fine. |

### Fix re-walk — 2026-12-18

Work order from Kim via Casey after this walk: fix `QADD-HEADER-1` and `QADD-CUSTOM-1`, fix the
one-line toast plural if small, leave the other nits recorded, and do not edit gates, ceilings, budget
files, deploy files or prompts. Base `origin/main` was `70c5f7e29`; after merging concurrent main landings (`276e2037b`, `17c92382b`, then `df3240757`) the final budget-safe fix is commit `68a48a74c` (initial fix `00048feeb`).

**Code changes.** `src/components/AnimalEditorModal.tsx`: inside the shared `flex flex-wrap`
header the title block now uses inline `style={{ flex: 1, minWidth: 0 }}` instead of `mr-auto
min-w-0`. That gives it a zero flex basis and lets it grow to the remaining width, while escaping the
global `.flex-wrap > div.flex-1.min-w-0` rule that gave the title a 15rem basis; the Admin Quick Add
trigger, close button and open panel keep their existing classes (`order-last basis-full` puts the
open panel on its own row). The title, button and close share row 1 at 390 and 1280 in admin and
keeper builds, close stays at the header's right edge, and no CSS utilities or budget file are added.
`src/components/AdminQuickAddPanel.tsx`: `COUNT_ERROR` holds `Enter 1–200.`, `shownError` is
`customInRange ? error : COUNT_ERROR`, the visible `role="alert"` renders while Add stays disabled
for blank/zero/negative/over-200/non-whole values, and the label uses `1 quick-add rabbit` for one
and `quick-add rabbits` for more. `src/hooks/workspaceStore/useDiagnosticsMaintenance.ts`: the reset
toast uses `1 animal` when the count is one.

**Tests (red first).** New component checks in `src/components/__tests__/adminQuickAdd.render.test.tsx`
cover both widths for the title inline-flex/close right-edge contract and panel row-2 placement (admin and keeper), every invalid
custom value, the visible `Enter 1–200.` alert, disabled Add and the singular/plural labels; toast
tests in `diagnosticsMaintenance.test.ts` and `diagnosticsAndCleanupWrites.test.tsx` expect
`1 animal`. The red run on old main failed 7 of 44 focused tests (3 header checks, 2 invalid-custom
checks, 2 singular-toast expectations); after the fix all 5 focused files pass (55 tests).

**Re-walk geometry (final source tree, Chromium 159, DPR 1).**
- Admin 390 × 844: header x9–381 y43.2–180.2; title block x33–175 y59.2–163.2; **Admin Quick Add**
  x183–309 y92.2–130.2; close x317–357 y91.2–131.2; all three centers y=111.2 (one row), close
  right edge x357 matches the header inner right edge; no overlap or overflow. Open panel: header
  475 px tall, panel x33–357 y171.2–501.2, top row unchanged (`QADD-NIT-2` still open, 475 vs 463).
- Admin 1280 × 900: header x257–1023 y46–123; title block x281–817 y62–106; button x825–951
  y65–103; close x959–999 y64–104; one row, close at right edge, no overlap or overflow; open panel
  x281–999 y114–308.
- Keeper 390 × 844: no Admin button; header height 93; title block x33–309 y59.2–119.2; close
  x317–357 y69.2–109.2; Edit modal header the same. Keeper 1280 × 900: title block x281–951
  y62–106; close x959–999 y64–104; Edit modal header the same. No overlap or overflow.
- Other dialogs using the same header were walked at both widths in the fix run (Edit modal, Ear
  number already used, Update Kindling, Add Livestock Species, Offloaded animals): close stayed at
  the header right edge, title did not overlap, zero overflow. The final class adjustment touched
  only the AnimalEditorModal header and AdminQuickAddPanel classes; final re-walk rechecked Add and
  keeper Edit at both widths.
- Invalid custom checks at both widths: `''`, `0`, `-1`, `201`, `1.5` each show alert `Enter 1–200.`,
  Add disabled; labels `Add 1 quick-add rabbit` for blank/`0`/`-1`, `Add 200 quick-add rabbits` for
  `201`, `Add 2 quick-add rabbits` for `1.5`; valid `1` reads `Add 1 quick-add rabbit` enabled and
  valid `2` reads `Add 2 quick-add rabbits`. Reset toast after Quick Add 1 then Clear read
  `Local database connection reset (1 animal & 0 photos intact).`

**Checks after the fix.** `npx tsc --noEmit` exit 0; focused tests 5 files / 55 tests pass;
`npm run build` and `npm run verify:chunks` pass: keeper 108 chunks, 630 edges, 0 cycles, largest
371 KiB, precache 129 entries / 4584 KiB, boot 25 chunks / 1213 KiB. Dev preview: 115 chunks, 674
edges, largest 372 KiB, precache 136 entries / 4950 KiB, boot 25 chunks / 1216 KiB.
`npm run verify:bundle-budget` PASS for both directions against the merged main ceilings (dev
preview precache 4950 KiB against 4955 KiB, keeper boot 1213 KiB). A first queue attempt on the
earlier merged main was quarantined because dev preview measured 4950 KiB against its then 4949 KiB
ceiling; the final inline `flex: 1; minWidth: 0` header layout and the later main merge pass with
5 KiB precache headroom. No `chunk-budget.json`, gate, ceiling, deploy file or prompt was edited. `npm run verify:gates`,
`npm run audit:docs -- --check` and `git diff --check` are run on the docs/fix tree before landing;
landing evidence is in the final report.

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
