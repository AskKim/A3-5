SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Narrow-width walk on the dense screens (320 and 390 px, touch)

Build walked: production keeper build **36f9f09f / index-CecRwpMH.js**, `builtAt`
`2026-12-29T05:06:14.155Z` (`dist/build.json`, `dev false`). The stamp below sits beside every
row number and applies to every measurement in that row.

## PART 1 — FOR HUMANS

I walked the six dense screens at 320 × 568 and 390 × 844 CSS pixels with touch on, in the
production keeper build. No app code changed. Two screens have clear narrow-width breaks: the
pedigree chart does not open on its subject at 320 px, and the Import review file row collapses at
320 px. The breeding certificate, print preview, herd list and Bench held at both widths.

1. **[36f9f09f / index-CecRwpMH.js] Pedigree chart, 320 px, first open.** The chart opens with
   `.pedigree-pinch-viewport` at `scrollLeft=311` (`scrollWidth=1314`, `clientWidth=269`, viewport
   x=13..297). The selected animal card `Cinnamon Hollow Ember` is at x=-257..-89, entirely off
   the left edge; the visible column starts with `PARENTS (GEN 1)`. What the keeper loses: the
   animal the chart is about is not on screen until they drag the chart sideways. At 390 px the
   same fresh open has `scrollLeft=0` and `Cinnamon Hollow Ember` at x=54..222, so this is
   320-only.

2. **[36f9f09f / index-CecRwpMH.js] Pedigree chart, `Fit` control, 320 and 390 px.** `Fit`
   collapses the tree to the chart width (`scrollWidth=clientWidth=284` at 320). The subject card
   `Cinnamon Hollow Ember` shrinks from 168 × 48 px to 34 × 10 px at 320; an ancestor card is
   29 × 10 px. At 390 the subject card is 54 × 16 px. What the keeper loses: readable names in
   the full-tree view; the chart fits but the pedigree cannot be read until they zoom back in.

3. **[36f9f09f / index-CecRwpMH.js] Breeding certificate, 320 and 390 px: no break found.** The
   first `Breeding Certificate` button opens `Breeding Certificate — Copper Creek Crimson Clover
   × Copper Creek Firestorm`. The dialog fits both widths: no page sideways scroll, no clipped
   words, no control outside the viewport. Toolbar controls wrap; the preview iframe is 278 × 222
   at 320 and 348 × 278 at 390; the certificate document is 819 px wide and fits at 28% / 36%
   zoom. All controls stay inside the dialog and are reachable by vertical scroll. The keeper
   loses nothing at these widths.

4. **[36f9f09f / index-CecRwpMH.js] Print preview, 320 and 390 px: no break found.** On
   `/pedigree/`, `Export .HTM / Print PDF` opens `4-Generation Pedigree — Cinnamon Hollow Ember`.
   The dialog and toolbar fit (no horizontal scroller, no clipped text, no out-of-viewport
   control). The preview iframe is 278 × 265 at 320 and 348 × 332 at 390; the print document body
   is 960 px wide and fits at 28% / 36% zoom. The `Style` button (`Style Formal Certificate ·
   Landscape · Classic Full Tree`) opens the `Pedigree print style` panel: `Show Weights`,
   `Pounds & ounces (10.04)`, `Include Coat Genotypes (Unverified · Under Dev)`,
   `Upload Farm Logo`, `Breeder Signature Footer` and the footer input all stay within the panel
   width. The panel scrolls vertically (`scrollHeight=1261` vs `clientHeight=550` at 320;
   `scrollHeight=984` vs `clientHeight=826` at 390) and every control is reachable. The keeper
   loses nothing at these widths.

5. **[36f9f09f / index-CecRwpMH.js] Herd list, 320 and 390 px: no break found.** `/herd/` shows
   11 active rows with no horizontal page scroll (`scrollWidth=clientWidth=310` at 320; 380 at
   390), no cut word, and no control outside the viewport. Each row keeps `Cinnamon Hollow
   Ember`, its tattoo, sex, breed, status, age, `3G: 14/14`, weight and `COI`, and wraps inside
   the row. The keeper loses no column or control at these widths.

6. **[36f9f09f / index-CecRwpMH.js] Bench, 320 and 390 px: no break found.** `/bench/` has no
   horizontal page scroll (`scrollWidth=clientWidth=310` at 320; 380 at 390), no clipped text,
   and no control outside the viewport. `Bench Queue: 11 animals`, `Working on Cinnamon Hollow
   Ember · #1 of 11`, the weight fields, and the BCS and Nail Trim controls all stay reachable and
   wrap. The keeper loses nothing at these widths.

7. **[36f9f09f / index-CecRwpMH.js] Import review step, 320 px: staged file row `File #1:
   herd.csv (58 B)`.** In `Files to import (1)`, the inner flex row is 154 px wide while the
   fixed parts (`File #1:` is 77 px, `(58 B)` is 58 px, plus the icon and gaps) leave the
   `herd.csv` name span 0 px wide. The name wraps one character per line (192 px tall; the row is
   208 px tall). `(58 B)` runs from x=167 to x=224 while the `Remove herd.csv` button begins at
   x=212, so the size text overlaps the remove button. At 390 px the same row is one line (64 px
   tall) and fits. What the keeper loses: the file name is unreadable letter-by-letter and the
   size text collides with the remove control.

8. **[36f9f09f / index-CecRwpMH.js] Import review preview, 320 and 390 px: no break found in the
   mapped-column preview.** With `herd.csv` accepted, the review showed the mapped `Name`,
   `Species`, `Tattoo`, `Sex` columns, `All 4 columns are mapped.` and `Merge 1 Animal Into This
   App`. There was no page-level horizontal scroll, no clipped review word, and no control
   outside the viewport at either width. At 390 the `0 groups/locations` detail now wraps at the
   slash inside its tile: `clientWidth=122`, `scrollWidth=122`, height 48 px (two lines) in a
   146 px tile that stays 152 px tall, with a 10 px grid gap (before the fix it was
   `clientWidth=122`, `scrollWidth=132` and spilled 10 px into the gap). At 320 it is one line
   with `clientWidth=210`, `scrollWidth=210`; at 1280 desktop it is one line with
   `clientWidth=260`, `scrollWidth=260`; the gap is 10 px at all three widths, no word is cut and
   no control is blocked. The preview layout was measured on the
   one successful upload; later re-uploads in
   the same browser profile returned `Could not read "herd.csv" as a spreadsheet: no readable
   table or JSON pedigree was found. Open it in a spreadsheet app to check it saves as CSV, then
   try again.` That upload error is not width-specific and was not fixed in this job.

## PART 2 — FOR AI / DEVELOPERS

### Walk method

- Production build: `npm run build` on `main` at `36f9f09fb`; `dist/build.json` records entry
  `assets/index-CecRwpMH.js`, commit `36f9f09f`, `builtAt` `2026-12-29T05:06:14.155Z`, `dev false`.
- Served `dist/` from the chat's local Node static server; walked through the preview browser at
  `https://pv-7d050cba209d-agent37-ac5c7849-92da-4360-ae0f-fca7e7f88d3d.freebuff.site/`.
- Each viewport used `page.setViewportSize` (320 × 568 / 390 × 844) plus CDP touch emulation;
  `matchMedia('(pointer: coarse)').matches` was true and `innerWidth` matched the requested width.
  The page `clientWidth` was 310 / 380 because the desktop-style scrollbar took 10 px; touch
  emulation itself did not change the doc scroll width.
- Workspace: seeded sample Rabbit workspace (293 sample animals, workspace `My Workspace`); no
  workspace data was edited. No app code changed; only this findings file and one
  `docs/agent/LIVE_DOCS.txt` line are in the landing.

### Screens and selectors

- Pedigree: `/pedigree/`; viewport `.pedigree-pinch-viewport`; subject card button contains
  `Cinnamon Hollow Ember`; `Fit` button text exactly `Fit`.
- Breeding certificate: `/breeding/`; first `Breeding Certificate` button; modal title
  `Breeding Certificate — Copper Creek Crimson Clover × Copper Creek Firestorm`; preview iframe.
- Print preview: `/pedigree/` `Export .HTM / Print PDF`; modal title `4-Generation Pedigree —
  Cinnamon Hollow Ember`; style panel `section[aria-label="Pedigree print style"]`.
- Herd list: `/herd/`; active filter 11 rows; document `scrollWidth` measured against
  `documentElement.clientWidth`.
- Bench: `/bench/`; `Bench Queue: 11 animals`; document scroll width and every visible leaf
  element checked for clipping and viewport overflow.
- Import review: `/import-export/`; staged CSV via the hidden `input[type=file]` with `.csv` in
  `accept`; staging row `Files to import (1)`, filename `herd.csv`; mapping/commit sections.

### Defect details

- **Pedigree initial position.** Fresh 320 px load: `scrollLeft=311`, `scrollTop=365`,
  `scrollWidth=1314`, `clientWidth=269`; subject button rect x=-257..-89 (168 × 48 px); viewport
  rect x=13..297. At 390 px: `scrollLeft=0`; subject x=54..222. A touch drag moved the 320 px
  viewport from `scrollLeft=311` to `16` and brought the subject to x=38..206, so the card is
  reachable; the defect is the first-open position.
- **`Fit` scale.** After clicking `Fit`, `scrollWidth=clientWidth=284` at 320; subject card rect
  34 × 10 px (from 168 × 48) and ancestor `Briarwood Baron` 29 × 10 px. At 390 subject is
  54 × 16 px. Name font-size is still 11 px before card scaling; the cards are transformed to
  roughly 20% / 32% of full size, leaving the full tree visually unreadable without zooming back
  in.
- **Import staging row.** At 320 the inner `.flex.items-center.gap-2.min-w-0` is 154 px wide.
  Children: SVG 16 px; `File #1:` span 77 px; `herd.csv` span with classes
  `font-medium min-w-0 break-words` measures width **0** and height 192 px; `(58 B)` span 58 px
  at x=167..224. Row rect is x=38..272, height 208 px; `Remove herd.csv` button is x=212..260,
  y=9483..9531, overlapping the size span. At 390 the inner row is 224 px wide, the filename
  span is 50 px (row height 64 px), and the remove button starts at x=282 after the text ends
  at x=274. The likely one-line fix is to give the filename flex item the remaining width (for
  example `flex-1`) or allow the row to wrap; not changed in this job.
- **Import preview minor overflow.** At 390 `0 groups/locations` inside the
  `Breedings / Litters` detail has `scrollWidth=132` vs `clientWidth=127`, height 48 px
  (two lines); overflow is visible so the last 5 px extend into the grid gap. No text is clipped
  by its tile and the next tile starts after the 10 px gap, so this is noted, not counted as a
  lost control.

### Limits

- The Import review preview displayed once after the first staged `herd.csv`; later uploads in
  the same browser profile returned the parse error quoted in row 8 even with the same 4-column
  CSV, so the preview layout was not re-measured after that first successful state. The staging
  row was re-measured separately at 320 and 390.
- Herd-list sample data did not include every optional carrier badge; the walk confirms the 11
  sample rows, not hypothetical longer values.
- No screenshots were taken, per the job.
