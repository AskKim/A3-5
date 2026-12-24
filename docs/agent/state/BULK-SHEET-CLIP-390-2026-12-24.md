SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Bulk action sheet clipping fix (2026-12-24)

**Last-Edited Timestamp:** 2026-12-24
**Job:** Fix finding 1 of `docs/agent/walks/SEARCH-BULK-390-2026-12-24.md`: the Target Livestock Species select cut its selected value and the sheet heading broke words at 200% text.
**Base:** `AskKim/A3-5` fresh `origin/main` `b8e5d56f3`, merged with `origin/main` `b92124cc2` (merge commit `2ce51c6fd`); branch `fix/bulk-sheet-clip-390-2026-12-24`; `packages/engine` at `b0d65fc8`. No protected prompt, `AGENTS.md`, deploy file, budget image, `AskKim/Pedigree`, `AskKim/A3-6` or `release` file changed.
**Build walked:** keeper build on the merged tree (`npm run verify:bundle-budget` keeper direction, base `/`); `dist/build.json` → entry `assets/index-BVhhaahw.js`, `builtAt` `2026-12-24T23:21:46.263Z`, `commit` `2ce51c6f`, `appVersion` `0.1.0-alpha.4`, `dev` false. Keeper precache measured 122 entries / 4,649 KiB.
**Browser:** Playwright 1.65.2 headless Chromium 159 (build 1255), loopback server on `127.0.0.1` serving `dist/`, fresh profile, `serviceWorkers: 'block'`, 0 console errors, 0 page errors. Fresh Rabbit sample workspace, Settings → Open All → Warm Parchment Light.
**Views per case:** 390 × 844 DPR 2 touch; 200% text (CSS 195 × 422 DPR 2); print (`page.emulateMedia({ media: 'print' })`, 390 × 844). Select and heading scrolled into view; screenshots are viewport shots.
**Screenshots (3):** `docs/agent/walks/img/bulk-action-sheet-fixed-{390,200,print}.png`.

## PART 1 — FOR HUMANS

### Result

**Finding 1 is fixed in headless Chromium 159 at 390, 200% text and print.** The closed select shows the whole value `Goat — Buck · Doe · 150d gestation (auto-creates hub)` wrapped over lines. The heading `Migrate 161 Animals` shows whole words `Migrate` / `161` / `Animals` at 200%. Wording is unchanged.

| Case | Select scrollWidth / clientWidth | Select box | Text width before wrap | Heading | Document width | Controls off screen | Screenshot |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 390 × 844 | 322 / 322 px | 324 × 63.7 px | 414 px | `Migrate 161 Animals`, one line, 18 px | 390 / 390 | 0 | [390](../walks/img/bulk-action-sheet-fixed-390.png) |
| 200% text (195 × 422 CSS) | 127 / 127 px | 129 × 48 px | 181 px | 3 lines, `Migrate` / `161` / `Animals`, 11 px; each word one rect | 195 / 195 | 0 | [200%](../walks/img/bulk-action-sheet-fixed-200.png) |
| Print media at 390 × 844 | 322 / 322 px | 324 × 63.7 px | 414 px | `Migrate 161 Animals`, one line, 18 px | 390 / 390 | 0 | [print](../walks/img/bulk-action-sheet-fixed-print.png) |

Picker bounds when opened: 390 px — picker width 357 px (max 374 px), option right maximum 389 px, left minimum 34 px, max height 384 px; 200% — picker width 162 px (max 179 px), option right maximum 194 px, left minimum 34 px, max height 211 px. Options wrap inside the picker.

**Browsers proved:** headless Chromium 159 only. `appearance: base-select` and `::picker(select)` are Chromium-only; Firefox and Safari ignore them and stay on the native select, which was not proved. No other width, dark theme or real phone was walked.

### What changed

- `src/components/SpeciesMigrationModal.tsx`: added class hooks `bsm-heading` to the sheet heading and `bsm-select` to the target select. No wording changed.
- `src/index.css`: one block before `@media print` sets `.bsm-select` to `appearance: base-select; height: auto; white-space: normal; overflow-wrap: normal`, bounds `.bsm-select::picker(select)` to the screen width and a scrollable height, wraps `.bsm-select option`, and in `@media (max-width: 24rem)` gives `.bsm-heading` an 11 px size with normal wrapping so each word stays whole.

### Size limit

Dev preview measured 113 chunks, 616 static edges, largest 370 KiB (`index-JVitjMh1.js`), 130 entries / **4,981 KiB of 4,982 KiB**; boot 18 chunks / 1,201 KiB. Keeper measured 105 chunks, 569 static edges, largest 369 KiB (`index-BVhhaahw.js`), 122 entries / 4,649 KiB of 4,655 KiB; boot 18 chunks / 1,198 KiB. `npm run verify:bundle-budget` passed both directions. `scripts/chunk-budget.json` was not edited.

## PART 2 — FOR AI / DEVELOPERS

- **Root cause:** native select draws its selected option on one line, so the 414 px value clipped inside the 324 px / usable 280 px box at 390 and print, and the 181 px value clipped inside the 129 px / usable 85 px box at 200%. At 200% the global high-zoom heading rule `h1..h4 { overflow-wrap: anywhere }` split `Migrate` and `Animals` inside the narrow heading column.
- **Fix:** `appearance: base-select` makes the closed select wrap in Chromium; `overflow-wrap: normal` keeps option words whole; `.bsm-heading` at `max-width: 24rem` sets 11 px and `overflow-wrap: normal`, `word-break: normal`, `hyphens: none`.
- **Measured after fix:** select `scrollWidth === clientWidth` at 390 (322/322), 200% (127/127) and print (322/322); select height 63.7 px, 48 px, 63.7 px so wrapped lines stay inside the box. Heading words measured with `Range.getClientRects()`: each of `Migrate`, `161`, `Animals` has 1 rect at 390, 200% and print. Document width equals viewport in all three cases, 0 visible controls outside `0..innerWidth`.
- **Method:** fresh profile on the merged keeper build, Getting Started sample Rabbit herd, Settings → Open All → Warm Parchment Light, `/herd/`, ticked `Cinnamon Hollow Ember`, `Copper Creek Blaze`, `Copper Creek Crimson Clover`, pressed `Move to Species`. Closed select measured, then opened to measure picker width and option bounds, then closed before each screenshot. Playwright script was scratch under `/tmp` and removed after landing. Same numbers were measured on the pre-merge keeper build (`assets/index-COcW1Rwt.js`, `b8e5d56f3`) and again on the merged keeper build (`assets/index-BVhhaahw.js`, `2ce51c6f`).
- **Checks:** `tsc --noEmit`, focused components tests (`componentsModalBacklogResiduals.test.tsx`, `herdOverlays.render.test.tsx`, `photoHomeMigration.render.test.tsx`), `npm run verify:gates`, `npm run verify:bundle-budget`.
- **Docs:** this page, walk page rows 1 and 3 ticked, index rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`, one `chats` wire entry with rebuilt `docs/agent/team/wire/INDEX.md`.
