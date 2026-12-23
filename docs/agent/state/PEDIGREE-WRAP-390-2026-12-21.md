SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Pedigree card text wraps at 390 (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** `OWNER-CALLS-ANSWERED-1` K2, from Kim's 2026-12-21 19:16 Central answer to the Pedigree card layout call in `PEDIGREE-CARD-TEXT-2026-12-21.md` and `OWNER-CALLS-2026-12-21.md`.
**Base:** fresh `AskKim/A3-5` `origin/main` `3454f19bf` (after the K1 landing). Branch `freebuff/2ebbed1c6a883a3b4b9f5e06`.
**Outcome:** on the Pedigree page at 390 × 844, the stacked chart keeps its two-column `ped-anc` grid and every card line wraps; no line is cut and the page has no horizontal scroll (`scrollWidth === clientWidth`). The non-compact stacked card no longer carries the `truncate` class on `button.ped-name` or `div.ped-id`. The compact path and the 1280 px canvas truncation are unchanged.
**Method:** Vite dev app in the cloud browser, fresh profile finished through Getting Started with the Rabbit sample herd, subject `Cinnamon Hollow Ember (NZR-104)` (15 cards drawn, 4 Gen), Chromium viewport 390 × 844 and 1280 × 900. A line counts as cut when it is visible, carries `text-overflow: ellipsis` or `overflow-x: hidden/clip`, and has `scrollWidth > clientWidth + 1`.

## PART 1 — FOR HUMANS

**What Kim ruled:** no horizontal scroll. Keep the two-column cards, wrap the text, and leave the 1280 px canvas alone.

**Before this row:** fresh main `3454f19bf` already wrapped phone stacked card lines through a CSS rule landed earlier at `60f45037f7` (`@media (max-width: 40rem) { .ped-t .ped-name, .ped-t .ped-id { white-space: normal; overflow: visible; overflow-wrap: anywhere; } }`). At 390 × 844 the measured result was already 0 cut lines on all 15 cards, 161 px ancestor cards and 106 px tall ancestor cards, and a 2-column grid. The old `truncate` classes were still in the card markup on the non-compact branch, though the phone CSS overrode them. At 1280 × 900 the sideways canvas still cut 20 lines on all 15 cards (5 names, 15 detail lines) because the phone rule does not reach it.

**What changed:** `src/components/pedigree/PedigreeCanvas.tsx` now puts `truncate` on the non-compact `button.ped-name` and `div.ped-id` only when the card is **not** on the stacked tree. The phone stacked card has no `truncate` class, so its normal wrapping no longer depends on the CSS override. The sideways desktop canvas keeps its `truncate` classes, so the 1280 px view is unchanged. The compact path is untouched.

**Height cost, against `PEDIGREE-CARD-TEXT-2026-12-21.md`:** the earlier no-wrap measurement had 15 cards at 82 px each (1230 px total) and predicted about 340 px of growth. The wrapped phone cards now measure 1565.5 px total (subject 81.5 px; 14 ancestors 106 px each), an added **335.5 px** (the 14 ancestor cards grow +24 px each = 336 px). The two-column grid stays 161 px + 161 px with an 8 px gap; no card goes full width.

**No horizontal scroll:** the page viewport is 390 px with a 10 px scrollbar area, so `document.documentElement.clientWidth` and `scrollWidth` are both **380 px**. The chart viewport is 330 px wide inside the card wrapper, and every card stays inside it.

![Before: stacked Pedigree chart at 390 × 844, fresh main 3454f19bf](./pedigree-wrap-390-before-2026-12-21.webp)

![After: stacked Pedigree chart at 390 × 844, this row](./pedigree-wrap-390-after-2026-12-21.webp)

## PART 2 — FOR AI / DEVELOPERS

### Measurements (sample Rabbit herd, subject NZR-104, 15 cards)

| Width × height | Cards | Cards with a cut line | Cut lines | Names cut | Detail lines cut | Card size | Page scrollWidth / clientWidth |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| 390 × 844 before (fresh main `3454f19bf`) | 15 | 0 | **0** | 0 | 0 | subject 330 × 81.5; ancestor 161 × 106 | 380 / 380 |
| 390 × 844 after (this row) | 15 | 0 | **0** | 0 | 0 | subject 330 × 81.5; ancestor 161 × 106 | 380 / 380 |
| 1280 × 900 before (fresh main `3454f19bf`) | 15 | 15 | **20** | 5 | 15 | 198 × 88 | 1270 / 1270 |
| 1280 × 900 after (this row) | 15 | 15 | **20** | 5 | 15 | 198 × 88 | 1270 / 1270 |

At 390 the old clip sources were `button.ped-name` and `div.ped-id` on the non-compact branch; the phone CSS already made them wrap on fresh main, and this row removes the `truncate` class from the stacked non-compact markup. The compact branch keeps its existing markup. At 1280 the desktop canvas is not inside `.ped-t`, so its truncation stays exactly as before (20 cut lines).

### Code changed

- `src/components/pedigree/PedigreeCanvas.tsx`: in the non-compact branch, `button.ped-name` and `div.ped-id` add `truncate` only when `!stacked`. The stacked phone path (`renderCard(slot, true)`) has no `truncate`; the 1280 canvas (`renderCard(slot, false)`) and the compact branch keep it.
- No change to `ped-anc grid-cols-2`, no widening, no one-card-per-row change, no change to the compact path or the 1280 px canvas layout.
- `docs/agent/state/OWNER-CALLS-2026-12-21.md` section 3 records Kim's answer and this result; the answered `decision-pedigree-card-text` row leaves the open owner register. No keeper-visible wording changed.

### Checks

- **Focused tests:** `npx vitest run src/components/__tests__/pedigreeScreenModes.render.test.tsx src/components/__tests__/pedigreeScreenResiduals.render.test.tsx src/components/__tests__/pedigreeExplorer.render.test.tsx` — 3 files, 66 tests pass.
- **Lint:** `npm run lint` (`tsc --noEmit`) — PASS.
- **Human register:** `npm run verify:human-register` — PASS (57 open rows, 12 sections, 98 evidence anchors); `decision-pedigree-card-text` removed from the open queue.
- **Gates:** `npm run verify:gates` — PASS (the coverage floor is not run by that half-gate command); `npm run knowledge:write` regenerated `KNOWLEDGE_BASE.md`.
- **Budget:** `npm run verify:bundle-budget` — PASS both directions with no ceiling raised. Dev preview (base `/A3-5/`): 115 chunks / 676 static edges / 134 prepatch entries / **4957 KiB** of 4961 KiB, boot 24 chunks / 1221 KiB of 1222 KiB. Keeper (base `/`): 107 chunks / 630 static edges / **127 entries / 4643 KiB of 4643 KiB**, boot 24 chunks / 1218 KiB. The keeper precache stays inside the same ceiling; no bytes were added over base `3454f19bf` (the dev preview precache measured 1 KiB lower, 4957 vs 4958 KiB).
- **Browser checks:** 390 × 844 before and after (0 cut lines, 380/380 page width, two-column 161 px grid, 1565.5 px total card height) and 1280 × 900 before and after (20 cut lines, 198 × 88 cards, 1270/1270 page width), all with the Rabbit sample herd and subject `Cinnamon Hollow Ember (NZR-104)`.
- **Checks not run:** full test suite, `verify:coverage` (CI-owned outer gate), and a browser walk of the compact path at 5–8 Gen.
