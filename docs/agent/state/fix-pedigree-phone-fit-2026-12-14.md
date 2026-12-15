SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fix — the pedigree tree at phone and tablet width — 2026-12-14

**Last-Edited Timestamp:** 2026-12-14
**Branch:** `fix/pedigree-phone-fit`, cut from `origin/main` `f7dfbbfa40a71127309cc0aafcac1a077c6cc433`
(2026-12-15 01:26:16 +0000, read with a fresh `git fetch origin main`)
**Keeper finding:** C11, `docs/agent/state/FRIEND_READY_FLOOR.md:88` — "The tree is below the fold; the
chart starts at `Fit 31%`"

## PART 1 — FOR HUMANS

The pedigree tree opened auto-fitted to the whole width, so at 390 px the boxes were drawn at about a
third of their size and a keeper had to pinch before they could read one name. The record is right and
the zoom works; only the opening state was wrong.

What I did: a phone or a tablet screen now opens at the chart's drawn size (100%) and the keeper pans
for the rest of the tree. A desktop screen (1024 px and wider) keeps the fitted view, and the `Fit`
button still fits the whole chart to the width at any size. 1024 px is the same line the offline
notice uses, so the two screens agree on where a small screen starts.

What I saw, in a real browser on the built app (the keeper build, `/`, served from `dist/`):

- **Before, 390 × 844:** the tree opened at `35%` (measured scale 0.349). A box was 59 × 20 px and the
  animal's name inside it was drawn at **3.7 px** on screen — not readable. The whole five-generation
  chart sat in the left third of the chart area with empty space to its right.
- **Before, 1280 × 900:** the tree opened at `100%`, which is the fitted view there: the 902 px chart
  fits inside the 1205 px viewport, so every box (170 × 56 px, 10.5 px names) is readable.
- **After, 390 × 844:** opens at `100%`. The subject box reads "Cinnamon Hollow Ember · NZR-104 · Red"
  at 10.5 px — **readable without zooming**. The chart is 926 px wide inside a 339 px viewport, so the
  keeper pans right for the rest of the tree.
- **After, 768 × 900:** opens at `100%`. The chart is 934 px wide inside a 693 px viewport, so a tablet
  keeper pans a little instead of reading 8 px words.
- **After, 1280 × 900:** `100%`, the whole chart on screen, nothing moved.

The screen already says the tree can be zoomed and panned ("Pinch to zoom or use +/- buttons
(20%–200%) · Drag inside chart to pan"), and the `Fit`, `−`, `%`, `+` controls sit above the chart at
phone width; they wrap onto two lines but all are on screen. No new panel, tour, setting or word was
added.

Still true and not changed: at 390 px the chart itself starts about 700 px down the page, under the
species picker, the subject picker, the COI line and the export buttons, so the keeper scrolls once to
reach it. That order is the other half of C11 and was not in this job.

## PART 2 — FOR AI / DEVELOPERS

### Where the opening fit is decided — one sentence

The opening zoom is decided in the mount-time auto-fit effect at
`src/components/pedigree/usePedigreeScreenBindings.tsx:937` — its decision line `:951` was
`const fit = clampTreeZoom(Math.min(1, availableWidth / canvasDimsRef.current.width));` and is now
`resolveOpeningTreeZoom(viewport.clientWidth, canvasDimsRef.current.width)` — and it fit to
`viewport.clientWidth - 24` measured against `canvasDimsRef.current.width`, the drawn canvas width
(902 px for the five-generation floor layout), so a 339 px phone viewport gave
`(339 - 24) / 902 = 0.349`.

### The shape of the fix

The fitted view was never a layout limit: the chart is drawn once at fixed pixel sizes and scaled by
one number (`transform: scale(zoom)` on the stage, `width * zoom` on the sizer). Rebuilding the tree
layout was not needed.

- `src/components/pedigree/pedigreeTypes.ts`: added `READABLE_TREE_VIEWPORT_MAX_WIDTH = 1024` (the
  same line the offline notice uses), `READABLE_TREE_ZOOM = 1`, and
  `resolveOpeningTreeZoom(viewportWidth, canvasWidth)`. Below 1024 px it returns the larger of the
  fitted scale and 1; at 1024 px and wider it returns the fitted scale unchanged.
- `src/components/pedigree/usePedigreeScreenBindings.tsx`: the mount-time effect now calls
  `resolveOpeningTreeZoom(viewport.clientWidth, canvasDimsRef.current.width)` instead of the inline
  fit. `handleFitTreeWidth` (the `Fit` button) is untouched and still fits the whole chart at any
  width. No data, drawing rule, screen, field, setting or module changed.

### Red first

- `usePedigreeScreenBindings — zoom and keyboard panning > opens a phone-width tree at the drawn size instead of shrinking it to fit`
  — red on `main`: `expected 0.406 to be 1` at a 390 px viewport (jsdom, 902 px canvas); green after
  the change.
- `usePedigreeScreenBindings — zoom and keyboard panning > opens a tablet-width tree at the drawn size too`
  — 768 px opens at 1, where fitting would give `(768 - 24) / 902 = 0.825`.
- `usePedigreeScreenBindings — zoom and keyboard panning > keeps the fitted view at desktop widths`
  — 1280 px opens at the fitted value.
- `usePedigreeScreenBindings — zoom and keyboard panning > switches from the drawn size to the fitted view at 1024 px`
  — on a 1600 px canvas, 1023 px opens at 1 and 1024 px opens at `(1024 - 24) / 1600`.

All four are in `src/components/__tests__/usePedigreeScreenBindings.test.tsx`; the helper
`mountWithViewportWidth` attaches a viewport of a fixed width in a ref callback, so the mount effect is
what decides the opening zoom. That file: 25 tests passed. `npx tsc --noEmit`: exit 0.

### Entry chunk bytes (keeper build, base `/`, `npm run build` then `npm run verify:chunks`)

| | Entry chunk | Bytes | Budget |
| --- | --- | --- | --- |
| Before | `dist/assets/index-CY5pOr2t.js` | 380,907 B (371.98 KiB) | 372 KiB ceiling, unchanged |
| After | `dist/assets/index-C46Ji8Le.js` | 380,907 B (371.98 KiB) | 372 KiB ceiling, unchanged |

The pedigree screen is a lazy route, so the change costs the entry chunk nothing. No budget, ceiling or
gate file was touched: `scripts/chunk-budget.json` keeps keeper 372 KiB and dev preview 373 KiB.

### Proof in the browser

Built at the changed tip, served with `npx vite preview --port 3015 --host 0.0.0.0 --strictPort`,
walked in the cloud browser with the sample herd (327 records), in-app navigation Dashboard →
Pedigree (the path that auto-fits):

| Viewport | Before | After |
| --- | --- | --- |
| 390 × 844 | `35%`, scale 0.349, box 59 × 20 px, name 3.7 px — unreadable | `100%`, name 10.5 px — readable; chart 926 px in a 339 px viewport, pans |
| 768 × 900 | fitted to `82%` by the same rule | `100%`, name 10.5 px — readable; chart 934 px in a 693 px viewport |
| 1280 × 900 | `100%` (fitted: 902 px canvas in 1205 px viewport) | `100%`, unchanged, whole chart on screen |

At 390 px after the change the `Fit` button still fits the tree to `35%` — the fitted view remains an
option. The zoom controls and the pan/zoom hint are on screen above the chart at every width.

Screenshots in [`docs/screenshots/pedigree-phone-fit-2026-12-14/`](../../screenshots/pedigree-phone-fit-2026-12-14/):

- `390-before-chart.png` — before, 390 px, the chart at `35%`
- `390-after-open.png` — after, 390 px, first screen on arrival
- `390-after-chart.png` — after, 390 px, the chart at `100%`
- `768-after-chart.png` — after, 768 px, the chart at `100%`
- `1280-before-chart.png` — before, 1280 px
- `1280-after-chart.png` — after, 1280 px

### Not done, by design

- The page order above the chart is unchanged, so the chart still starts below the fold at 390 px.
- Not landed by this page alone: the landing record is the `LANDED.md` bullet and the merge sha.
- No deploy file, wire file, ask file, budget, ceiling or gate file was touched.
