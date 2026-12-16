SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — Add Rabbit above the herd list on a phone (HERD-ADD-BELOW-LIST-1), 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** `freebuff/3e4962505c05f5762810316a`
**Branch:** `freebuff/3e4962505c05f5762810316a`
**Base:** `origin/main` at `9d5f06700` (`9d5f06700dbeae1ce5dabc944ab7fdce37361718`), fetched 2026-12-16.
**Fix commit:** `b7d7c42da491a3d1fcfc405d95fb73fd65062b6c` (`b7d7c42da`).
**Scope:** move the phone Add Rabbit button ahead of the herd list; no new screen, modal, wording or layout move elsewhere.

## PART 1 — FOR HUMANS

- **The defect.** On a phone, `Add Rabbit` sat inside the sort/actions row (`max-sm:order-6`),
  which renders after the whole herd list (order 4). With 11 or 25 animals the keeper had to
  scroll past every row to reach it. Confirmed in
  `src/components/HerdScreen.tsx` around the old line 1422, and in a 390 × 844 render of the
  built base: the button was at y 1026 (44 px tall) while the viewport was only 844 px tall.
- **The fix.** The Add button now has its own phone slot at `max-sm:order-3`, between the
  filter row (order 2) and the list (order 4). The sort controls keep order 6 below the list.
  On sm and up the inner control group is `sm:contents`, so the desktop row is unchanged.
- **Empty rules kept.** An empty herd still shows only its own `Register First Rabbit` door, with
  no duplicate `Add Rabbit`. The empty Archived view still shows `Add Rabbit`. Wording stays
  `Add Rabbit` and the phone touch height stays 44 px.
- **Measured at 390 × 844** (Chromium 159, touch phone emulation, sample Rabbit herd, `Active (11)`,
  built keeper base `/`):
  - Add Rabbit before: y 1026, 44 px tall, not visible without scrolling.
  - Add Rabbit after: y 242–286, 44 px tall, visible without scrolling, computed order 3.
  - First animal row: y 280 before, y 326 after (+46 px from the new button row); bottom 417,
    371 px clear above the phone bottom bar at 788. List top 314; sort select stays at order 6,
    y 980.
  - `scrollWidth` 390, body 390; 0 console errors, 0 page errors.
  - Screenshots: [`before-phone-390x844-herd.png`](../../screenshots/herd-add-above-list-2026-12-16/before-phone-390x844-herd.png)
    and [`after-phone-390x844-herd.png`](../../screenshots/herd-add-above-list-2026-12-16/after-phone-390x844-herd.png).
- **Measured at 1280 × 900** (same build and sample herd): layout is pixel-identical before and
  after — Add Rabbit at x 1137, y 156, 119 × 42; sort select y 156; filter bar y 210; list top
  355; first row y 367; `scrollHeight` 940; `scrollWidth` 1280; 0 console and page errors.
  Screenshots: [`before-desktop-1280x900-herd.png`](../../screenshots/herd-add-above-list-2026-12-16/before-desktop-1280x900-herd.png)
  and [`after-desktop-1280x900-herd.png`](../../screenshots/herd-add-above-list-2026-12-16/after-desktop-1280x900-herd.png).
- **Not checked.** No real phone or touch tap; measurement used headless Chromium at 390 × 844
  (touch emulation) and 1280 × 900 with the sample herd, not Kim's 25-animal herd.

## PART 2 — FOR AI / DEVELOPERS

- **Changed:** `src/components/HerdScreen.tsx` — split the old sort row into an outer
  `max-sm:contents lg:order-2` wrapper, an inner `max-sm:order-6 ... sm:contents` sort/controls
  group, and an Add wrapper `max-sm:order-3 max-w-full`. Added
  `HERD-ADD-BELOW-LIST-1` tests in `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx`
  pinning the phone orders, unique Add button, empty-herd Register First door and empty Archived
  Add button. Regenerated `KNOWLEDGE_BASE.md` footprint counts.
- **Tests:** `npx vitest run src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx`
  → 37 passed; `npm run verify:fast` → tsc exit 0, 20 related files / 283 tests passed;
  `npm run verify:gates` PASS (56 gates).
- **Build identity:** `assets/index-Cxu65j9o.js`, built `2026-12-16T23:08:21.531Z`,
  commit `9d5f0670`, `dev: false`, keeper base `/`.
- **No wire signature.**
