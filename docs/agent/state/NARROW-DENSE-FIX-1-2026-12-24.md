SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# NARROW-DENSE-FIX-1 — 320 px calendar grid and herd weight (2026-12-24)

**Last-Edited Timestamp:** 2026-12-24
**Job:** work order `AskKim/staging` `plans/workorder-narrow-dense-fix-1.yml` (staging `fefe5dc`), rows R1 and R2 from `docs/agent/state/SHAPE-3-NARROW-DENSE-2026-12-24.md`. Branch `freebuff/narrow-dense-fix-1`, based on `AskKim/A3-5` `origin/main` `515b6a83a`. No keeper word, gate, cap, ceiling, boot lock, deploy file or live repo changed.
**Keeper build walked:** `npm run build` on the branch with the fixes applied, base `/`; `dist/build.json`: entry `assets/index-DY8mnjZv.js`, 378,456 B, sha256 `175e0ea94f3abb29eb54aaa9cef7351b572cf35752b2fd81f7bcd576f4800abc`, `builtAt` `2026-12-24T11:07:11.129Z`, `commit` `515b6a83`, `appVersion` `0.1.0-alpha.4`, `dev` false; `dist/sw.js` 40,169 B, PWA precache 123 entries / 4,644 KiB.
**Browser and server:** Playwright 1.65.2 headless Chromium 159, Android phone UA, mobile/touch, DPR 2, `320 × 568` CSS, fresh persistent profile seeded from `docs/fixtures/mock-herds/stonebridge-rabbitry-large.json` (1,500 animals, 1,035 active, 465 archived, 408 breedings), loopback `vite preview` on `127.0.0.1:3213`. 0 console errors, 0 page errors. 1280 × 900 desktop recheck used the same seed.
**Evidence:** `docs/agent/state/NARROW-DENSE-FIX-1-2026-12-24/` — `05-herd-list-320.png`, `09-breeding-calendar-top-320.png`, `10-breeding-calendar-grid-320.png`, `11-breeding-calendar-grid-scrolled-320.png`, `12-add-rabbit-400-form-grids-320.png`, `13-edit-rabbit-400-form-grids-320.png`, `14-settings-400-form-grids-320.png`. The before shots are the shape 3 files `05-herd-list-320.png`, `09-breeding-calendar-top-320.png`, `10-breeding-calendar-grid-320.png`, `11-breeding-calendar-grid-scrolled-320.png` under `docs/agent/state/SHAPE-3-NARROW-DENSE-2026-12-24/`.

## PART 1 — FOR HUMANS

### Result in one line

**Both rows met at 320 × 568.** The Breeding Calendar is a seven-column month again, 1,157 px tall inside its panel (was 4,385 px in one column); the herd row weight `4 lb 5 oz` renders at 16 px, 21.33 px high (was 0 px high).

| Row | Before at 320 × 568 | After at 320 × 568 | Code changed |
| --- | --- | --- | --- |
| **R1** Breeding Calendar | Header `grid-template-columns` = `758px` (1 track); 7 weekday labels on 7 rows; day cell 758 × 146 px; month grid 760 × **4,385 px**; wrapper 288 client / 760 scroll; two scroll axes. | Header 2,198 × 41 px, `grid-template-columns` = seven tracks (310.56–310.58 px each); 7 weekday labels on **1 row** (y 650.91); week rows 7 tracks; month grid 2,200 × **1,157 px**; wrapper 288 client / 2,200 scroll width, scrollHeight = clientHeight 1,157 (horizontal scroll only); body 320 / 320. | `src/index.css` scope rule; `src/components/calendar/MonthGrid.tsx` narrow floor |
| **R2** Herd row weight | Weight element **0 px** high, `innerText` empty, 0 Range rects (`textContent` still `4 lb 5 oz`); row tap 149.67 px. | Weight element **21.33 px** high, `innerText` `4 lb 5 oz`, 1 Range rect (90 × 21 px), computed 16 px / 21.33 px line-height; row tap **171 px** (≥ 44 px); body 320 / 320. At 1280 × 900: weight **21.33 px**, 1 Range rect, row tap 46.17 px, body 1280 / 1280. | `src/components/herd/HerdListCard.tsx` weight class |

### Why the fixes had to go beyond the first guess

- **R1:** the catch-all `[class*='col']` at `src/index.css` matched both `grid-cols-7` on the header/week rows **and** `flex-col` on every day button. Removing only `grid-cols-7` from the match left each day button with `grid-column: 1`, so all 7 days still stacked in implicit rows (month 15,605 px). The rule is now scoped to `[class*='grid-cols-']:not(.grid-cols-7), [class*='col-span-']`; `flex-col` no longer matches, and form `grid-cols-2/3/4` grids still receive the one-column rule.
- With that scope and the existing `min-w-[760px]`, the month was 7 columns but **3,093 px** tall: the 104 px cells wrap the full event titles (the `e9245c16e` contract: full titles, no truncation or line clamp) into tall rows. I therefore added `max-[24rem]:min-w-[2200px]` to the `MonthGrid` root and left the base `min-w-[760px]` for wider screens. At 320 the cell width is about 310 px and the month is **1,157 px**, under the ~1,200 px proof line, with no word cut or clamped. The trade-off is a wider horizontal pan (2,200 px) inside the panel; the page body stays 320 / 320.
- **R2:** the weight line (`text-xs font-medium`, weight 500) inherits `font-mono` (JetBrains Mono). At 320 on this profile the JetBrains Mono face failed (`FontFace` status `error`) and fell back to a generic face; in this Chromium/fontconfig environment fallback text at **weight 500** has a zero-height line box while 400, 450, 550, 600 and 700 render, and the loaded JetBrains Mono face renders at 500. Changing the weight line to `font-semibold` (600) keeps the 16 px readable floor and lets the line render in both the loaded and fallback cases. No wrap rule or readable-floor rule changed.

### Form screens at 400% still collapse

At `320 × 568` (the app's 400% zoom geometry) the base multi-column form grids measure **1 track**:

- Add Rabbit: `grid-cols-3` sex group `Buck / Doe / Unknown` = 1 track (276 px); second `grid-cols-3` = 1 track (242 px). Screenshot `12-add-rabbit-400-form-grids-320.png`.
- Edit Rabbit: `grid-cols-2 sm:grid-cols-4` weight/COI grid = 1 track (262 px); both `grid-cols-3` groups = 1 track. Screenshot `13-edit-rabbit-400-form-grids-320.png`.
- Settings: `grid-cols-2 sm:grid-cols-4` summary grid = 1 track (254 px). Screenshot `14-settings-400-form-grids-320.png`.
- Calendar legend: all 10 calendar grids are 1 track except the MonthGrid header and 5 week rows, which are 7 tracks.

### Shape 2 changed screens

No new finding. R1 changes only `MonthGrid`, which none of the shape 2 screens contain; R2 only changes the weight line in the Herd row. Rechecked the Herd screen at the shape 2 geometry `195 × 422` (200%) and `98 × 211` (400%) on fresh profiles: the weight text renders in the same existing column and wraps to the same 2 lines (monospace advance width is unchanged at 600), at the same bounds as before; no new text/clip/overlap geometry is added.

### Checks run

`npm run build` PASS; `npx tsc --noEmit` PASS; `npx vitest run src/components/__tests__/monthGridLayout.render.test.tsx` PASS (9/9); `npm run verify:reflow` PASS (35 flex-1 controls state a shrink policy; 17 routes swept at 320x512@2x / 640x512@2x); `npm run verify:reflow-browser` PASS (10 link-openable routes × 3 viewports = 30 rendered measurements; same 9 unmeasured/hidden screens noted by the gate as on main); `npm run verify:bundle-budget` PASS for dev preview and keeper (keeper 106 chunks, 123 entries / 4,644 KiB, boot 1,197 KiB).

### Limits

- One seed (`stonebridge-rabbitry-large.json`) and two viewport families (320 × 568 phone; 1280 × 900 desktop recheck) plus the shape 2 geometry targeted recheck. No real device or browser zoom menu.
- The calendar's 2,200 px narrow floor means a keeper sees roughly one weekday column at a time in the 288 px panel and must scroll sideways; it is a wider pan than the old 760 px floor.
- `/calendar/` is still hidden in the keeper build; the calendar was walked in the Breeding → Breeding Calendar dialog.

## PART 2 — FOR AI / DEVELOPERS

- **Files changed:** `src/index.css` (rule scope at the high-zoom deadline), `src/components/herd/HerdListCard.tsx` (weight line `font-medium` → `font-semibold`), `src/components/calendar/MonthGrid.tsx` (`max-[24rem]:min-w-[2200px]` added beside `min-w-[760px]`); this state page, its evidence folder, and additive ledger rows in `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`.
- **R1 anchors:** `src/index.css:1061-1069`; `MonthGrid.tsx:136` (header), `:146` (week row), root floor `:135`.
- **R2 anchors:** `HerdListCard.tsx:398-405` (`font-semibold`), row wrap `:235-243`, readable floor `src/index.css:429-445`, narrow wrap `:1047-1052`.
- **Measurements (320 × 568):** calendar header `getComputedStyle(...).gridTemplateColumns` 7 tracks; grid rect 2,200 × 1,157; wrapper client 288 / scrollWidth 2,200 / scrollHeight = clientHeight 1,157; weekday y all 650.91; herd weight rect 160 × 21.33, Range rect 90 × 21, innerText `4 lb 5 oz`; row tap 171 × 210; body/document widths 320 / 320; at 1280 × 900 weight 21.33, row tap 46.17, widths 1280 / 1280.
- **Verification scripts (scratch, not in tree):** `/tmp/narrow-cal-before.mjs`, `/tmp/narrow-after-measure.mjs`, `/tmp/narrow-forms-proof.mjs`, `/tmp/narrow-shape2-fresh.mjs`; server log `/tmp/narrow-preview.log`.
