SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Pedigree card text at 390 and 1280 (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** `PEDIGREE-CARD-TEXT-1`, the row opened by the `EVERY-SCREEN-CLIPS-1` recheck (`docs/agent/state/EVERY-SCREEN-CLIPS-2026-12-21.md`), run by Buffy on the owner's waiver of the V3 start gate.
**Base:** fresh `AskKim/A3-5` `origin/main` `c6610432b`. Branch `freebuff/407605bc7c013502b8314011`.
**Outcome:** measured, then stopped. No app code changed and no keeper-visible change. Showing every word on the phone needs either taller cards or one card per row, and both cost vertical space on the Pedigree screen; that choice is Kim's.
**Method:** built app (`npm run build`), Chromium 159 headless through Playwright at 390 × 844 and 1280 × 900, fresh profile finished through Getting Started with the Rabbit sample herd, 15 Pedigree cards drawn (subject `Cinnamon Hollow Ember (NZR-104)`). A line counts as cut when it is visible, carries `text-overflow: ellipsis` or `overflow-x: hidden/clip`, and has `scrollWidth > clientWidth + 1`. Text width was measured with the element's own computed font.

## PART 1 — FOR HUMANS

**Before:** at 390 × 844, 21 lines on 14 of the 15 Pedigree cards are cut with an ellipsis: 14 ancestor names and 7 detail lines. The subject card is not cut. At 1280 × 900, 20 lines on all 15 cards are cut: 5 names and 15 detail lines.

**After:** still 21 lines at 390 and 20 at 1280. I changed nothing, because every way to show all the words at 390 costs phone screen space:

- **Wrap the lines in the current two-column cards:** no words lost, but the cards get taller. All 14 cut cards need a second line; total growth is about 340 px over the 14 cards (average +24 px per card; a card goes from 82 px to about 106 px).
- **One card per row on the phone:** a full-width card is 340 px wide, and every cut line fits in one line there (widest ancestor name 164 px, widest detail line 161 px). But the ancestor rows double from 7 to 14, which adds about 630 px of vertical scrolling to the chart.
- **Keep two columns and make the lines wider:** not possible. Two cards in 340 px are 166 px wide each; an ancestor name has 115 px for text after the `Sire` / `Dam` label and needs up to 164 px, and a detail line has 140 px and needs up to 161 px.

A taller card or a longer phone list is Kim's call. This page records the numbers and asks for that choice; nothing was built.

## PART 2 — FOR AI / DEVELOPERS

### Measurements (fresh main `c6610432b`, sample herd)

| Width × height | Cards | Cards with a cut line | Cut lines | Names cut | Detail lines cut | Card size |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 390 × 844 (stacked, 2 columns) | 15 | 14 | **21** | 14 | 7 | subject 340 × 82; ancestor 166 × 82 |
| 1280 × 900 (desktop canvas) | 15 | 15 | **20** | 5 | 15 | 198 × 88 |

Clip sources: `button.ped-name` (`truncate`) and `div.ped-id` (`truncate`) in `src/components/pedigree/PedigreeCanvas.tsx` (lines 233 and 283 for the non-compact path). No other Pedigree card line clipped.

At 390 the clipped names span 127–164 px against 111–115 px of available width; clipped detail lines are 161 px (`NZR-N101 · Broken Red · 10 lb 4 oz` and siblings) against 140 px. At 1280 the widest detail line is 238 px (`NZR-N301 · Broken Red · 10 lb 4 oz`) against 172 px.

### Options and their measured cost

1. **Wrap (`truncate` → wrap on `ped-name` / `ped-id`):** every clipped line needs 2 lines at the current widths. Adding `(lines − 1) × line-height` over the 14 clipped 390 cards gives **340 px** total extra height (avg 24.3 px; card height 82 → ~106 px). At 1280 it is **328 px** over 15 cards.
2. **Phone stacked grid one column (`ped-anc grid-cols-2` → one column below `sm`):** ancestor card width becomes the subject width (340 px). All clipped names (max 164 px) and details (max 161 px) then fit on one line at 390. Cost: ancestor rows go from 7 to 14, adding `7 × (82 + 8)` = **630 px** of chart height.
3. **Widen lines inside the two-column grid:** impossible without breaking the two columns; an ancestor name needs about 204 px of card width after the `Sire` / `Dam` label and padding, and two of those plus the 8 px gap exceed the 340 px grid.
4. **Desktop 1280:** cards are fixed-size canvas boxes (`layoutConfig` in `usePedigreeScreenBindings.tsx`; 198 × 88 at 4 Gen, 170 × 68 at 8 Gen). Wrapping needs a taller card; widening needs a wider canvas column. Either is a layout call.

`8f67f912a` enlarged the 8 Gen card box to 170 × 68 and checked that content stays inside the card box; it did not remove the `truncate` classes, so text still ellipsizes inside the box.

### What stayed

- No source file changed. `PedigreeCanvas.tsx`, `usePedigreeScreenBindings.tsx`, `pedigreeTypes.ts`, tests, budgets and images are untouched.
- `PEDIGREE-CARD-TEXT-1` is left open in `AskKim/staging` `plans/workorder-after-tag-tidy.yaml` with these numbers and the question for Kim.

### Checks

- `npm run check:doc-claims` on fresh `origin/main` `c6610432b` at row start — PASS (1090 sources).
- `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:live-docs`, `npm run check:doc-claims` on the landed branch — see the run report.
- `npm run build` — PASS (used for the measurement).

Visual comparison of the three options: `docs/agent/state/pedigree-card-text-options-2026-12-21.webp` (A today with cut names, B every word taller cards, C every word one card per row).
Fourth option: `docs/agent/state/pedigree-card-text-options-4-2026-12-21.webp` (D: names whole, detail line cut) costs 56 px of extra chart height and leaves 7 detail lines cut.
