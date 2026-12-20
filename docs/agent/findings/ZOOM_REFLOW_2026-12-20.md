SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Zoom reflow look, 2026-12-20: Pedigree, Add animal, Shows and Reports at 200% and 400%

**Last-Edited Timestamp:** 2026-12-20
**Job:** idle-work job 2. Report only: look at each screen in the browser at 390 wide with 200% and 400% browser zoom, take one screenshot per setting, and name every control that clips, overlaps, disappears or pushes the page sideways. No source, test, copy, gate, ceiling, master prompt, scorecard or deploy file changed.
**Base:** fresh `origin/main` `d62025d4c` (fetched from `AskKim/A3-5`; branch `freebuff/57135d6998001892195a7ed8`, head `b81399fae` before this landing).
**Build walked:** `npm run build:audit` from this tree (`dist/` base `/`, entry `assets/index-BUpCB7GI.js`), served with `vite preview` on the chat preview host. Shows and Reports are hidden modules in the keeper build (`src/app/moduleHiderIds.ts`), so the audit build is the one that shows those two screens; Pedigree and the Add animal form are the same screens in both builds.

## PART 1 — FOR HUMANS

The job walked four screens on a phone-width viewport (390 wide, 844 tall, touch emulation) at two browser zoom levels: 200% and 400%. At 200% the page has 195 CSS pixels to lay out in; at 400% it has 98 CSS pixels. That is how browser zoom works: the same 390-pixel phone width holds fewer CSS pixels as the zoom grows.

Each screen is one table below. A row names the control, where it sits on the screen, and what went wrong. A screen that reflows cleanly says so in one line.

### Screenshots and counts at a glance

| Screen | Screenshots | Clipped controls at 200% | Clipped controls at 400% | Pushes the page sideways? |
| --- | --- | --- | --- | --- |
| Pedigree | `pedigree-390-200.png`, `pedigree-390-200-top.png`, `pedigree-390-400.png`, `pedigree-390-400-top.png` | 21 | 24 | No (`scrollWidth` stays at the viewport width) |
| Add animal | pending | pending | pending | pending |
| Shows | pending | pending | pending | pending |
| Reports | pending | pending | pending | pending |

## PART 2 — FOR AI / DEVELOPERS

### Method

- **Browser:** Cloud browser Playwright (Chromium, Linux) on the chat's own browser tab, `https://pv-57135d699800-agent37-36305a25-1273-4576-9722-4907bd1be5a6.freebuff.site/`, seeded once with the built-in sample herd (`Explore with a sample herd`; `327 records across 1 species`). The service worker was unregistered and its caches cleared before the walk; IndexedDB was kept.
- **Zoom emulation:** CDP `Emulation.setDeviceMetricsOverride` with `mobile: true` and touch emulation on. 200%: width 195, height 422, `deviceScaleFactor: 2`, screen 390 × 844 (screenshots are 390 wide). 400%: width 98 (97.5 was refused by CDP as a non-integer width; 98 × 4 = 392 physical, screen 392 × 844), height 211, `deviceScaleFactor: 4`. The 400% layout is 0.5 CSS px wider than a strict 97.5, which does not change any finding.
- **What counts as a clipped control:** an interactive control (`button`, `a[href]`, `input`, `select`, `textarea`, `summary`, `[role="button"]`) whose box passes the right or left viewport edge, whose text is wider than its box, that is cut by an ancestor with `overflow: hidden/clip`, that overlaps another control by more than about a third of the smaller one, or whose visible option text is cut by the browser (selects). Purely visually-hidden skip links are excluded. Counts are per zoom setting and are not deduplicated across settings.
- **Sideways push:** reported when `document.documentElement.scrollWidth` is greater than `window.innerWidth`.
- **Screenshots:** full-page captures plus a top-of-viewport capture for each setting, in `docs/agent/state/zoom-reflow-2026-12-20/`.

### Pedigree screen

Route `/pedigree/`, default subject `Cinnamon Hollow Ember (NZR-104) — Doe`, 4 Gen selected, sample herd.

At 200% (`pedigree-390-200.png`, `pedigree-390-200-top.png`):

| Zoom | Control | Where it sits | What happens |
| --- | --- | --- | --- |
| 200% | `Settings` button | top header, right end | right edge at x=253 against a 195 px viewport; only the gear icon shows, the label is clipped by the sticky header |
| 200% | `Species` select (`Rabbit`) | top of the page card, first row | selected text renders as `Rab`; the rest of the word is cut inside the 75 px select |
| 200% | `Choose a rabbit` select (`Cinnamon Hollow Ember (NZR-104) — Doe`) | under `Species`, second row of the top card | selected text renders as `Cinnamon`; the rest of the name is cut inside the 137 px select |
| 200% | `Timberline Sterling N1-1` ancestor card button (Sire, Gen 1) | Pedigree tree, left column | card box is 17 px wide; 135 px of text (`Sire`, name, ID) is clipped to slivers |
| 200% | `Ironwood Celeste N1-2` ancestor card button (Dam, Gen 1) | Pedigree tree, right column | card box is 13 px wide; 134 px of text clipped |
| 200% | `Ironwood Champion N2-1` ancestor card button (Sire) | Pedigree tree, Gen 2 row 1 left | 17 px box, 149 px text clipped |
| 200% | `Briarwood Camellia N2-2` ancestor card button (Dam) | Pedigree tree, Gen 2 row 1 right | 13 px box, 146 px text clipped |
| 200% | `Oakridge Commodore N2-3` ancestor card button (Sire) | Pedigree tree, Gen 2 row 2 left | 17 px box, 165 px text clipped |
| 200% | `Timberline Rosette N2-4` ancestor card button (Dam) | Pedigree tree, Gen 2 row 2 right | 13 px box, 142 px text clipped |
| 200% | `Briarwood Baron N3-1` ancestor card button (Sire) | Pedigree tree, Gen 3 row 1 left | 17 px box, 128 px text clipped |
| 200% | `Cloverdale Duchess N3-2` ancestor card button (Dam) | Pedigree tree, Gen 3 row 1 right | 13 px box, 149 px text clipped |
| 200% | `Timberline Cavalier N3-3` ancestor card button (Sire) | Pedigree tree, Gen 3 row 2 left | 17 px box, 143 px text clipped |
| 200% | `Ironwood Autumn N3-4` ancestor card button (Dam) | Pedigree tree, Gen 3 row 2 right | 13 px box, 137 px text clipped |
| 200% | `Meadowlark Vanguard N3-5` ancestor card button (Sire) | Pedigree tree, Gen 3 row 3 left | 17 px box, 163 px text clipped |
| 200% | `Oakridge Saffron N3-6` ancestor card button (Dam) | Pedigree tree, Gen 3 row 3 right | 13 px box, 133 px text clipped |
| 200% | `Redwood Sterling N3-7` ancestor card button (Sire) | Pedigree tree, Gen 3 row 4 left | 17 px box, 136 px text clipped |
| 200% | `Suncrest Celeste N3-8` ancestor card button (Dam) | Pedigree tree, Gen 3 row 4 right | 13 px box, 133 px text clipped |
| 200% | `Dashboard` bottom-nav button | fixed bottom nav, second item | 39 px box, 53 px text wider than the box; label runs into the next item |
| 200% | `Breeding Record` bottom-nav button | fixed bottom nav, fourth item | 39 px box, 44 px text wider than the box; wraps to two lines and clips |
| 200% | `Pedigree` bottom-nav button | fixed bottom nav, fifth item | 39 px box, 44 px text; label clipped at the right viewport edge (nav scrollWidth 200 > 195) |

Also seen at 200% (not controls): the subject card `Cinnamon Hollow Ember (NZR-104) · Broke…` clips its own name and ID; the top bar `The Free Pedigree Project` fits, but the header strip is 253 px wide in a 195 px box. The fixed bottom nav covers the 5 Gen and 6 Gen buttons at scroll top until the page scrolls.

At 400% (`pedigree-390-400.png`, `pedigree-390-400-top.png`):

| Zoom | Control | Where it sits | What happens |
| --- | --- | --- | --- |
| 400% | `The Free Pedigree Project` header link | top header, left | 143 px wide in a 98 px viewport; clipped to `The Free Pedi` by the sticky header |
| 400% | `Settings` button | top header, right end | right edge at x=253 against 98 px; disappears off the right edge |
| 400% | `Species` select (`Rabbit`) | top card, first row | box is 26 px wide; only the dropdown arrow shows |
| 400% | `Choose a rabbit` select | top card, second row | box is 40 px wide; the subject name is gone, only the arrow shows |
| 400% | `Export .HTM / Print PDF` button | Export row of the top card | 40 px box, 59 px text clipped |
| 400% | `Blank Template` button | Export row, second button | 38 px box, 71 px text clipped |
| 400% | `Expand Known Gen 4+ (8)` button | tree toolbar above the family | 46 px box, 50 px text clipped |
| 400% | `Expand All Gen 4+` button | tree toolbar | 46 px box, 50 px text clipped |
| 400% | `Dim Unique` button | tree toolbar | 46 px box, 51 px text clipped |
| 400% | `Expand generation 4 plus ancestors for Briarwood Baron N3-1` | tree, Gen 3 row 1 left (`+ Gen 4+`) | 66 px button clipped by its ancestor; overlaps the right `+ Gen 4+` button |
| 400% | `Expand generation 4 plus ancestors for Cloverdale Duchess N3-2` | tree, Gen 3 row 1 right (`+ Gen 4+`) | right edge at x=119 against 98 px; overlaps the left `+ Gen 4+` button |
| 400% | `Expand generation 4 plus ancestors for Timberline Cavalier N3-3` | tree, Gen 3 row 2 left | overlaps the right `+ Gen 4+` button and clips |
| 400% | `Expand generation 4 plus ancestors for Ironwood Autumn N3-4` | tree, Gen 3 row 2 right | right edge past the viewport; overlaps |
| 400% | `Expand generation 4 plus ancestors for Meadowlark Vanguard N3-5` | tree, Gen 3 row 3 left | overlaps the right `+ Gen 4+` button and clips |
| 400% | `Expand generation 4 plus ancestors for Oakridge Saffron N3-6` | tree, Gen 3 row 3 right | right edge past the viewport; overlaps |
| 400% | `Expand generation 4 plus ancestors for Redwood Sterling N3-7` | tree, Gen 3 row 4 left | overlaps the right `+ Gen 4+` button and clips |
| 400% | `Expand generation 4 plus ancestors for Suncrest Celeste N3-8` | tree, Gen 3 row 4 right | right edge past the viewport; overlaps |
| 400% | `Cinnamon Hollow Ember` subject card button | Subject (Gen 0) card | 18 px box, 142 px text clipped to `C` |
| 400% | `♀ Copper Creek Crimson Clover (NZR-202)` kit button | Kit (1) chip at the bottom | 40 px box, 60 px text clipped |
| 400% | `All Species` bottom-nav button | fixed bottom nav, first item | 20 px box, 39 px text clipped |
| 400% | `Dashboard` bottom-nav button | fixed bottom nav, second item | 20 px box, 53 px text clipped |
| 400% | `Herd` bottom-nav button | fixed bottom nav, third item | 20 px box, 26 px text clipped |
| 400% | `Breeding Record` bottom-nav button | fixed bottom nav, fourth item | 20 px box, 44 px text clipped |
| 400% | `Pedigree` bottom-nav button | fixed bottom nav, fifth item | 20 px box, 44 px text clipped |

Also seen at 400% (not controls): the 15 ancestor cards render as narrow non-button cards 30 px wide; almost every name, ID, and the words `Sire`/`Dam` are clipped to first letters; the three generation buttons (`3 Gen`–`8 Gen`) stack in one column and fit, wrapped to two lines; the ARBA Reg button fits.

**Pedigree reflows cleanly?** No. The page never scrolls sideways (scrollWidth equals the viewport width at both zooms), but 21 controls clip at 200% and 24 at 400%: the header Settings button goes offscreen, both selects cut their selected text, all 15 ancestor cards are unreadable at 200% and the tree cards at 400%, and the fixed bottom-nav labels clip at both zooms.

Screenshots for this screen:

| File | What it shows |
| --- | --- |
| [pedigree-390-200.png](../../state/zoom-reflow-2026-12-20/pedigree-390-200.png) | Pedigree at 390 wide, 200% zoom, full page |
| [pedigree-390-200-top.png](../../state/zoom-reflow-2026-12-20/pedigree-390-200-top.png) | Pedigree at 390 wide, 200% zoom, top of viewport |
| [pedigree-390-400.png](../../state/zoom-reflow-2026-12-20/pedigree-390-400.png) | Pedigree at 390 wide, 400% zoom, full page |
| [pedigree-390-400-top.png](../../state/zoom-reflow-2026-12-20/pedigree-390-400-top.png) | Pedigree at 390 wide, 400% zoom, top of viewport |
