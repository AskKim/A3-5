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
| Add animal | `add-animal-390-200.png`, `add-animal-390-200-details.png`, `add-animal-390-200-parents.png`, `add-animal-390-400.png`, `add-animal-390-400-details.png`, `add-animal-390-400-parents.png` | 8 | 19 | No (`scrollWidth` stays at the viewport width) |
| Shows | `shows-390-200.png`, `shows-390-200-top.png`, `shows-390-400.png`, `shows-390-400-top.png` | 10 | 23 | No (`scrollWidth` stays at the viewport width) |
| Reports | `reports-390-200.png`, `reports-390-200-top.png`, `reports-390-400.png`, `reports-390-400-top.png` | 37 | 41 | No (`scrollWidth` stays at the viewport width) |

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
| [pedigree-390-200.png](../state/zoom-reflow-2026-12-20/pedigree-390-200.png) | Pedigree at 390 wide, 200% zoom, full page |
| [pedigree-390-200-top.png](../state/zoom-reflow-2026-12-20/pedigree-390-200-top.png) | Pedigree at 390 wide, 200% zoom, top of viewport |
| [pedigree-390-400.png](../state/zoom-reflow-2026-12-20/pedigree-390-400.png) | Pedigree at 390 wide, 400% zoom, full page |
| [pedigree-390-400-top.png](../state/zoom-reflow-2026-12-20/pedigree-390-400-top.png) | Pedigree at 390 wide, 400% zoom, top of viewport |

### Add animal form

Route `/herd/` → `Add Rabbit` → `Keep both` in the sample-data dialog. The dialog is `[role="dialog"]` titled `Add Rabbit`, full-screen (390 × 844 at normal zoom), with its own header, a scrolling form body, and a footer with `Cancel` and `Save Rabbit`.

At 200% (`add-animal-390-200.png`, `add-animal-390-200-details.png`, `add-animal-390-200-parents.png`):

| Zoom | Control | Where it sits | What happens |
| --- | --- | --- | --- |
| 200% | `Buck` sex segmented button | dialog form, `Sex` row | 36 px box, 39 px label text clipped |
| 200% | `Doe` sex segmented button | `Sex` row | 36 px box, `Doe` touches the edges of its box |
| 200% | `Unknown` sex segmented button | `Sex` row | 36 px box, 64 px label clipped |
| 200% | `Owned` ownership segmented button | `More details (optional) — ownership, cost and cull`, `Ownership Classification` row | 24 px box, 59 px label clipped to a sliver |
| 200% | `Reference` ownership segmented button | `Ownership Classification` row | 24 px box, 76 px label clipped |
| 200% | `Outside` ownership segmented button | `Ownership Classification` row | 24 px box, 63 px label clipped |
| 200% | `Choose a birth date` calendar button | `Birth Date` row, right of the month/day/year inputs | clipped horizontally by its card; only part of the 32 px button shows |
| 200% | Form body: `Animal Name *`, `ID`, `Herd Status`, `Breed`, `Variety / Color`, `Birth Date`, `Weight`, `Weight unit`, `Sire (Buck)`, `Dam (Doe)`, notes fields, `+ Select Photo(s)` | dialog middle | the whole form lives in a 48 px-tall scrolling slot (1496 px of form content in 48 px); one line shows at a time and the `More below` pill sits over that slot |

Also seen at 200%: the dialog title `Add Rabbit` wraps to two lines and the note `Species: Rabbit · Parent links restricted to Rabbit herd` wraps to five lines, taking the top half of the 422 px viewport; the `More below` pill overlays the visible form line; `Cancel` and `Save Rabbit` stay visible in the footer. The page behind is inert.

At 400% (`add-animal-390-400.png`, `add-animal-390-400-details.png`, `add-animal-390-400-parents.png`):

| Zoom | Control | Where it sits | What happens |
| --- | --- | --- | --- |
| 400% | `Buck` sex segmented button | dialog form, `Sex` row | 20 px box, 39 px label clipped |
| 400% | `Doe` sex segmented button | `Sex` row | 20 px box, 34 px label clipped |
| 400% | `Unknown` sex segmented button | `Sex` row | 20 px box, 64 px label clipped |
| 400% | `Herd Status` select | dialog form, after `Sex` | 32 px wide; the selected value cannot be read |
| 400% | `More details (optional) — ownership, cost and cull` summary | form body, before `Breed` | 32 px box, 81 px title text clipped |
| 400% | `Owned` ownership segmented button | `Ownership Classification` row | 16 px box, 59 px label clipped |
| 400% | `Reference` ownership segmented button | `Ownership Classification` row | 16 px box, 76 px label clipped |
| 400% | `Outside` ownership segmented button | `Ownership Classification` row | 16 px box, 63 px label clipped |
| 400% | `Birth day` input | `Birth Date` row | right edge at x=106 against 98 px; clipped by its card |
| 400% | `Birth year` input | `Birth Date` row | right edge at x=162; clipped by its card |
| 400% | `Choose a birth date` calendar button | `Birth Date` row, right end | right edge at x=194; clipped by its card |
| 400% | `Weight unit` select | `Weight` row | right edge at x=159; clipped by its card |
| 400% | `Sire (Buck)` select | `Parents (Rabbit Only)` row | 26 px wide; the selected value cannot be read |
| 400% | `Dam (Doe)` select | `Parents (Rabbit Only)` row | 26 px wide; the selected value cannot be read |
| 400% | `More details (optional) — genetics, registry numbers and notes` summary | form body, after the parent selects | 32 px box, 73 px title text clipped |
| 400% | `+ Select Photo(s)` button | `Attach Animal Photos` section | 30 px box, 67 px label clipped |
| 400% | `Cancel` button | dialog footer, left | right edge at x=108 against 98 px; clipped, and it sits over the scrolled form content at 400% |
| 400% | `Save Rabbit` button | dialog footer, left | right edge at x=112 against 98 px; clipped, and it sits over the scrolled form content |
| 400% | Form body controls | dialog middle | the form lives in the same 48 px-tall scrolling slot (2053 px of content in 48 px); the `More above` / `More below` pills sit over the slot and over the footer buttons |

Also seen at 400%: the dialog title scrolls out of view (the top shows only the tail of the species note `links restricted to Rabbit herd` and the `Close modal` X); the `Close modal` button fits at 40 × 40; `Breed` and `Variety / Color` inputs are 54 px wide and their dropdown buttons sit on the same row.

**Add animal form reflows cleanly?** No. It never scrolls sideways, but the dialog gives the form only a 48 px-high window at both zooms, 7 controls clip at 200% and 18 controls clip at 400%, and at 400% the footer `Cancel` and `Save Rabbit` buttons overlap the form body and leave the viewport.

Screenshots for this screen:

| File | What it shows |
| --- | --- |
| [add-animal-390-200.png](../state/zoom-reflow-2026-12-20/add-animal-390-200.png) | Add Rabbit dialog at 390 wide, 200% zoom, top |
| [add-animal-390-200-details.png](../state/zoom-reflow-2026-12-20/add-animal-390-200-details.png) | Add Rabbit at 200% with the form scrolled to the ownership section |
| [add-animal-390-200-parents.png](../state/zoom-reflow-2026-12-20/add-animal-390-200-parents.png) | Add Rabbit at 200% with the form scrolled to the parents section |
| [add-animal-390-400.png](../state/zoom-reflow-2026-12-20/add-animal-390-400.png) | Add Rabbit dialog at 390 wide, 400% zoom, top |
| [add-animal-390-400-details.png](../state/zoom-reflow-2026-12-20/add-animal-390-400-details.png) | Add Rabbit at 400% with the form scrolled to the ownership section |
| [add-animal-390-400-parents.png](../state/zoom-reflow-2026-12-20/add-animal-390-400-parents.png) | Add Rabbit at 400% with the form scrolled to the parents section |

### Shows screen

Route `/?route=shows` (shown as `/shows/`), `Shows & Events` for Rabbit, sample herd with two shows (`Pacific Northwest ARBA All-Breed Show`, `Nov 29, 2026` and `Jan 7, 2027`). The audit build ships the screen; the browser-local override `pedigree.dev.moduleStatusOverrides.v1` turned `shows` on, because the keeper build hides it (`src/app/moduleHiderIds.ts`).

At 200% (`shows-390-200.png`, `shows-390-200-top.png`):

| Zoom | Control | Where it sits | What happens |
| --- | --- | --- | --- |
| 200% | `Settings` button | top header, right end | right edge at x=253 against 195 px; only the gear icon shows, clipped by the sticky header |
| 200% | `Species` select (`Rabbit`) | top card, `Species:` row | selected text renders as `Ra`; clipped inside the 75 px select |
| 200% | `Remove` button (show 1, `Pacific Northwest ARBA All-Breed Show`, `Nov 29, 2026`) | show card action column, right side, bottom button | 58 px box, 61 px label clipped |
| 200% | `Remove` button (show 2, `Pacific Northwest ARBA All-Breed Show`, `Jan 7, 2027`) | second show card action column, bottom button | 58 px box, 61 px label clipped |
| 200% | `Add Show` button | top of the show list card, under `Show strings & entry deadlines for Rabbit` | at scroll top it is covered by the fixed bottom nav bar |
| 200% | `All Species` bottom-nav button | fixed bottom nav, first item | 33 px box, 39 px text clipped (six nav items now, with `Reports`) |
| 200% | `Dashboard` bottom-nav button | fixed bottom nav, second item | 33 px box, 53 px text clipped |
| 200% | `Breeding Record` bottom-nav button | fixed bottom nav, fourth item | 33 px box, 44 px text clipped |
| 200% | `Pedigree` bottom-nav button | fixed bottom nav, fifth item | 33 px box, 44 px text clipped |
| 200% | `Reports` bottom-nav button | fixed bottom nav, sixth item | 33 px box, 38 px text clipped |

Also seen at 200% (not controls): the card heading truncates to `Shows & …` and the show title wraps to six narrow lines; the panel title `Shows & Events` and the description wrap but fit; the show action column (`Entry Form`, `Remark Cards`, `Results`, `Remove`) fits beside the title; the two rabbit entry buttons `Copper Creek Firestorm (NZR-201)` and `Copper Creek Rabbitry Ember Cross (NZR-405)` wrap inside their cards and fit.

At 400% (`shows-390-400.png`, `shows-390-400-top.png`):

| Zoom | Control | Where it sits | What happens |
| --- | --- | --- | --- |
| 400% | `The Free Pedigree Project` header link | top header, left | 143 px wide in a 98 px viewport; clipped to `The Free Pedi` |
| 400% | `Settings` button | top header, right end | right edge at x=253 against 98 px; disappears off the right edge |
| 400% | `Species` select (`Rabbit`) | top card, `Species:` row | 26 px wide; right edge past the viewport, only the arrow shows |
| 400% | `Add Show` button | top of the show list card | 30 px box, 62 px label clipped |
| 400% | `Entry Form` button (show 1) | show 1 action column | 20 px box, 44 px label clipped |
| 400% | `Remark Cards` button (show 1) | show 1 action column | 20 px box, 58 px label clipped |
| 400% | `Results` button (show 1) | show 1 action column | 20 px box, 56 px label clipped |
| 400% | `Remove` button (show 1) | show 1 action column | 20 px box, 61 px label clipped |
| 400% | `Copper Creek Firestorm (NZR-201)` entry button | entry card 1 of show 1 | 10 px wide box, 56 px text clipped |
| 400% | `Copper Creek Rabbitry Ember Cross (NZR-405)` entry button | entry card 2 of show 1 | 10 px wide box, 50 px text clipped |
| 400% | `Entry Form` button (show 2) | show 2 action column | 20 px box, 44 px label clipped |
| 400% | `Remark Cards` button (show 2) | show 2 action column | 20 px box, 58 px label clipped |
| 400% | `Results` button (show 2) | show 2 action column | 20 px box, 56 px label clipped |
| 400% | `Remove` button (show 2) | show 2 action column | 20 px box, 61 px label clipped |
| 400% | `Copper Creek Firestorm (NZR-201)` entry button | entry card 1 of show 2 | 10 px wide box, 56 px text clipped |
| 400% | `Copper Creek Ruby Rose (NZR-301)` entry button | entry card 2 of show 2 | 10 px wide box, 45 px text clipped |
| 400% | `Copper Creek Rabbitry Ember Cross (NZR-405)` entry button | entry card 3 of show 2 | 10 px wide box, 50 px text clipped |
| 400% | `All Species` bottom-nav button | fixed bottom nav, first item | 16 px box, 39 px text clipped |
| 400% | `Dashboard` bottom-nav button | fixed bottom nav, second item | 16 px box, 53 px text clipped |
| 400% | `Herd` bottom-nav button | fixed bottom nav, third item | 16 px box, 24 px text clipped |
| 400% | `Breeding Record` bottom-nav button | fixed bottom nav, fourth item | 16 px box, 44 px text clipped |
| 400% | `Pedigree` bottom-nav button | fixed bottom nav, fifth item | 16 px box, 44 px text clipped |
| 400% | `Reports` bottom-nav button | fixed bottom nav, sixth item | 16 px box, 38 px text clipped |

Also seen at 400%: the show cards become one very narrow column; the judge note and show details wrap one word per line but stay readable; `Back to Rabbit Hub` fits wrapped; the fixed bottom nav overlaps the heading area at scroll top.

**Shows reflows cleanly?** No. The page never scrolls sideways, but 10 controls clip or are covered at 200% and 23 controls clip at 400%: the two `Remove` buttons clip at 200%, the whole show action column and entry cards clip at 400%, and the bottom-nav labels clip at both zooms.

Screenshots for this screen:

| File | What it shows |
| --- | --- |
| [shows-390-200.png](../state/zoom-reflow-2026-12-20/shows-390-200.png) | Shows & Events at 390 wide, 200% zoom, full page |
| [shows-390-200-top.png](../state/zoom-reflow-2026-12-20/shows-390-200-top.png) | Shows & Events at 390 wide, 200% zoom, top of viewport |
| [shows-390-400.png](../state/zoom-reflow-2026-12-20/shows-390-400.png) | Shows & Events at 390 wide, 400% zoom, full page |
| [shows-390-400-top.png](../state/zoom-reflow-2026-12-20/shows-390-400-top.png) | Shows & Events at 390 wide, 400% zoom, top of viewport |

### Reports screen

Route `/?route=reports` (shown as `/reports/`), `Reports` for Rabbit, sample herd (`Rabbit Only · 28 reports · Unit: Pounds & Oz`). The audit build ships the screen; the browser-local override `pedigree.dev.moduleStatusOverrides.v1` turned `reports` on, because the keeper build hides it (`src/app/moduleHiderIds.ts`).

At 200% (`reports-390-200.png`, `reports-390-200-top.png`):

| Zoom | Control | Where it sits | What happens |
| --- | --- | --- | --- |
| 200% | `Settings` button | top header, right end | right edge at x=253 against 195 px; only the gear icon shows, clipped by the sticky header |
| 200% | `Species` select (`Rabbit`) | top card, `Species:` row | selected text renders as `Ra`; clipped inside the 75 px select |
| 200% | `Sex & Age Filter` select | filters card, first filter row | 180 px box, right edge at x=205 against 195 px; selected value cut (`All (Male & Female`) |
| 200% | `Category` select | filters card, second filter row | at scroll top it is covered by the fixed bottom nav bar (box sits at y=364, nav at y=367–422) |
| 200% | `All Species` bottom-nav button | fixed bottom nav, first item | 33 px box, 39 px text clipped |
| 200% | `Dashboard` bottom-nav button | fixed bottom nav, second item | 33 px box, 53 px text clipped |
| 200% | `Breeding Record` bottom-nav button | fixed bottom nav, fourth item | 33 px box, 44 px text clipped |
| 200% | `Pedigree` bottom-nav button | fixed bottom nav, fifth item | 33 px box, 44 px text clipped |
| 200% | `Reports` bottom-nav button | fixed bottom nav, sixth item | 33 px box, 39 px text clipped |
| 200% | 28 report list row buttons (`Kindling Calendar (By ID)`, `Kindling Calendar (Ultrasounds)`, `Rabbit Roster Report`, `ID Tags & Housing Labels Report`, `Male Income Report`, `Female Income Report`, `Unidentified / Missing ID Report`, `Weight Gain Report`, `Breeding History Report`, `Litter Survival & Parent Performance Report`, `Medicine & Treatment Report`, `Body Condition & Parasite Score Report`, `Ultrasound & Pregnancy Scan Report`, `Mortality / Loss Report`, `Sold Rabbit Report`, `Non-Adults (Male & Female) Report`, `Male Report`, `Female Report`, `Cull Decision Report`, `ID Cross-Reference Report`, `Breed With Compatibility Report`, `My Owned Rabbit Report`, `Outside / Reference Rabbit Report`, `Rabbit Economics & P&L Margin Report`, `Rabbit Meat & Pelt Yield Report`, `4-H / FFA Youth Project Books (Rabbit)`, `Buyer Waitlist Queue (Rabbit)`, `Reservations & Deposit Tracking (Rabbit)`) | report list card, one row each | each row gives its title and description a 71 px text box; every title and description is cut with an ellipsis (for example `Kindling …`, `Calendar …`, `Rabbit R…`, `Inventory …`) |

Also seen at 200%: the `Search Rabbit reports` box shows only `Filter Rabl` of its placeholder; `From Date` and `To Date` inputs fit; the `Rabbit Only · 28 reports · Unit: Pounds & Oz` line wraps to two lines; the report list rows keep their icons and chevrons.

At 400% (`reports-390-400.png`, `reports-390-400-top.png`):

| Zoom | Control | Where it sits | What happens |
| --- | --- | --- | --- |
| 400% | `The Free Pedigree Project` header link | top header, left | 143 px wide in a 98 px viewport; clipped to `The Free Pedi` |
| 400% | `Settings` button | top header, right end | right edge at x=253 against 98 px; disappears off the right edge |
| 400% | `Species` select (`Rabbit`) | top card, `Species:` row | 26 px wide; right edge past the viewport, only the arrow shows |
| 400% | `Sex & Age Filter` select | filters card, first filter row | right edge at x=205 against 98 px; clipped |
| 400% | `Category` select | filters card, second filter row | right edge at x=175 against 98 px; clipped |
| 400% | `From Date` input | filters card, `From Date` row | right edge at x=165 against 98 px; clipped |
| 400% | `To Date` input | filters card, `To Date` row | right edge at x=165 against 98 px; clipped |
| 400% | `All Species` bottom-nav button | fixed bottom nav, first item | 16 px box, 39 px text clipped |
| 400% | `Dashboard` bottom-nav button | fixed bottom nav, second item | 16 px box, 53 px text clipped |
| 400% | `Herd` bottom-nav button | fixed bottom nav, third item | 16 px box, 24 px text clipped |
| 400% | `Breeding Record` bottom-nav button | fixed bottom nav, fourth item | 16 px box, 44 px text clipped |
| 400% | `Pedigree` bottom-nav button | fixed bottom nav, fifth item | 16 px box, 44 px text clipped |
| 400% | `Reports` bottom-nav button | fixed bottom nav, sixth item | 16 px box, 39 px text clipped |
| 400% | The same 28 report list row buttons as at 200% | report list card, one row each | each row gives its title and description a 0 px text box at 400%; only the icon and the chevron show, no report name is readable |

Also seen at 400%: the `Search Rabbit reports` box shows only its magnifier icon (no placeholder); the `Rabbit Only · 28 reports · Unit: Pounds & Oz` line wraps one word per line; `Rabbit` and `Reports` headings wrap but fit.

**Reports reflows cleanly?** No. The page never scrolls sideways, but 37 controls clip or are covered at 200% and 41 controls clip at 400%: the filter selects leave the viewport, all 28 report rows truncate their names and descriptions at 200% and lose their text completely at 400%, and the bottom-nav labels clip at both zooms.

Screenshots for this screen:

| File | What it shows |
| --- | --- |
| [reports-390-200.png](../state/zoom-reflow-2026-12-20/reports-390-200.png) | Reports at 390 wide, 200% zoom, full page |
| [reports-390-200-top.png](../state/zoom-reflow-2026-12-20/reports-390-200-top.png) | Reports at 390 wide, 200% zoom, top of viewport |
| [reports-390-400.png](../state/zoom-reflow-2026-12-20/reports-390-400.png) | Reports at 390 wide, 400% zoom, full page |
| [reports-390-400-top.png](../state/zoom-reflow-2026-12-20/reports-390-400-top.png) | Reports at 390 wide, 400% zoom, top of viewport |

### What this look could not check

- **A real phone or a real browser zoom menu.** 200% and 400% were emulated by shrinking the CSS viewport (195 and 98 CSS pixels at 390 wide, with touch emulation on), which is how browser zoom lays out a page. Text rendering and font fallback on a real phone were not checked.
- **The keeper build for Shows and Reports.** Those two modules are hidden in the keeper build (`shows: 'hidden'`, `reports: 'hidden'`), so only the all-modules audit build could show them. Their screens are the same code as the release build when the module is switched on.
- **Deeper scrolled states of the Add animal form.** The form is confined to a 48 px scroll slot at both zooms; screenshots were taken at the top, the ownership section and the parents section, not at every field.
