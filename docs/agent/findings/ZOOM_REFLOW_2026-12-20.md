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
| Pedigree | 6 in `docs/agent/state/zoom-reflow-2026-12-20/`: `pedigree-390-100.png`, `pedigree-390-100-top.png`, `pedigree-390-200.png`, `pedigree-390-200-top.png`, `pedigree-390-400.png`, `pedigree-390-400-top.png` | 2 remaining (14 ancestor card buttons, header, Settings and all six bottom-nav items fixed) | 8 remaining (8 Gen 4+ branch buttons and the subject card button fixed; 14 ancestor cards readable; header, Settings and all six bottom-nav items fixed) | No (`scrollWidth` stays at the viewport width at all three zooms) |
| Add animal | 12 in `docs/agent/state/add-animal-zoom-fix-2026-12-20/`: `add-animal-390-100.png` and `-100-{details,parents,bottom}.png`, plus the same four at 200 and 400 (`add-animal-390-200*.png`, `add-animal-390-400*.png`); before-fix shots stay in `zoom-reflow-2026-12-20/` | 0 control boxes (`Sire (Buck)` and `Dam (Doe)` native selects still cut their long selected text) | 0 control boxes (`Herd Status`, `Sire (Buck)` and `Dam (Doe)` native selects still cut their long selected text) | No (`scrollWidth` stays at the viewport width at all three zooms) |
| Shows | 6 in `docs/agent/state/zoom-reflow-2026-12-20/`: `shows-390-100.png`, `shows-390-100-top.png`, `shows-390-200.png`, `shows-390-200-top.png`, `shows-390-400.png`, `shows-390-400-top.png` | 8 remaining (show card action columns and `Add Show` label fixed; `Add Show` still covered at scroll top by bottom nav) | 14 remaining (show card action columns and `Add Show` fixed) | No (`scrollWidth` stays at the viewport width at all three zooms) |
| Reports | 6 in `docs/agent/state/zoom-reflow-2026-12-20/`: `reports-390-100.png`, `reports-390-100-top.png`, `reports-390-200.png`, `reports-390-200-top.png`, `reports-390-400.png`, `reports-390-400-top.png` | 2 remaining (28 report list rows, header, Settings and all six bottom-nav items fixed; `Category` select no longer covered at scroll top) | 5 remaining (28 report list rows, header, Settings and all six bottom-nav items fixed) | No (`scrollWidth` stays at the viewport width at all three zooms) |

## PART 2 — FOR AI / DEVELOPERS

### Method

- **Browser:** Cloud browser Playwright (Chromium, Linux) on the chat's own browser tab, `https://pv-57135d699800-agent37-36305a25-1273-4576-9722-4907bd1be5a6.freebuff.site/`, seeded once with the built-in sample herd (`Explore with a sample herd`; `327 records across 1 species`). The service worker was unregistered and its caches cleared before the walk; IndexedDB was kept.
- **Zoom emulation:** CDP `Emulation.setDeviceMetricsOverride` with `mobile: true` and touch emulation on. 200%: width 195, height 422, `deviceScaleFactor: 2`, screen 390 × 844 (screenshots are 390 wide). 400%: width 98 (97.5 was refused by CDP as a non-integer width; 98 × 4 = 392 physical, screen 392 × 844), height 211, `deviceScaleFactor: 4`. The 400% layout is 0.5 CSS px wider than a strict 97.5, which does not change any finding.
- **What counts as a clipped control:** an interactive control (`button`, `a[href]`, `input`, `select`, `textarea`, `summary`, `[role="button"]`) whose box passes the right or left viewport edge, whose text is wider than its box, that is cut by an ancestor with `overflow: hidden/clip`, that overlaps another control by more than about a third of the smaller one, or whose visible option text is cut by the browser (selects). Purely visually-hidden skip links are excluded. Counts are per zoom setting and are not deduplicated across settings.
- **Sideways push:** reported when `document.documentElement.scrollWidth` is greater than `window.innerWidth`.
- **Screenshots:** full-page captures plus a top-of-viewport capture for each setting, in `docs/agent/state/zoom-reflow-2026-12-20/`.

### Pedigree screen

Route `/pedigree/`, default subject `Cinnamon Hollow Ember (NZR-104) — Doe`, 4 Gen selected, sample herd.

**Header and bottom nav fixed 2026-12-20 (sixth job).** At `max-width: 24rem` the top header wraps: the brand link takes the remaining width and wraps its text inside a 44 px target, while Settings stays beside it at 200% and moves to its own row at 400%. The bottom nav leaves `position: fixed` and moves into the page flow at the bottom, wrapping its items into three columns at 200% and two columns at 400%, so every item keeps at least a 44 × 44 px target, labels wrap or scale inside the button, and no control is covered at scroll top. At 100% (390 px wide) neither element changes: the header stays one line and the bottom bar stays fixed. No nav label was shortened; the six labels remain `All Species`, `Dashboard`, `Herd`, `Breeding Record`, `Pedigree` and `Reports`. The frame rules add 376 B of CSS; after merging the newer `origin/main` (which added 340 B of app code) the change also trims redundant CSS selectors (the low-power blur list and the `kb-sheet-*` lists in base and keyboard-open rules), freeing 564 B, so the merged dev-preview tree (base `/A3-5/`) is 5,075,714 B of 5,075,968 B, leaving 254 B, and the keeper tree (base `/`) is 4,714,725 B of 4,750,336 B, leaving 35,611 B. No ceiling, budget file, prompt, scorecard or deploy file changed. No source JSX or keeper-facing copy changed.

**Ancestor cards fixed 2026-12-20.** The cause was the tree container: at phone width the stacked tree put Gen 1–3 ancestor cards in a two-column grid (`grid-cols-2`). At 200% (195 CSS px) each column was 68.5 px wide and at 400% (98 CSS px) each was 20 px wide, so the card's 12 px side padding and the Sire/Dam mark squeezed each name button and ID line into 13–44 px, and `truncate` cut the text. The container now follows the viewport width in `src/index.css`: at `max-width: 24rem` the ancestor generation grid becomes one column (`grid-template-columns: minmax(0, 1fr)`), ancestor names and ID lines wrap (`white-space: normal; overflow-wrap: anywhere`) instead of truncating, and each name button keeps a `44 × 44 px` minimum. At `max-width: 12rem` the tree viewport and card padding shrink to `0.25rem` and the Sire/Dam mark sits on its own line above the full-width name button. Generation headings and Sire/Dam marks stay clear. No field, label, data, save path, print path, toolbar button, header link or bottom-nav item changed, and no existing test was weakened or removed. At 390 px and 100% zoom the two-column phone tree is unchanged.

At 200% (`pedigree-390-200.png`, `pedigree-390-200-top.png`; 195 × 422 CSS px):

| Zoom | Control | Where it sits | What is true now |
| --- | --- | --- | --- |
| 200% | `The Free Pedigree Project` header link | top header, left | fixed: 72 × 48 px at x=12; wraps to three lines (`The Free` / `Pedigree` / `Project`) inside the 195 px header; fully readable and clickable |
| 200% | `Settings` button | top header, right end | fixed: x=92 to 183, 91 × 44 px; gear icon and `Settings` label fit inside the 195 px header and are clickable |
| 200% | `Species` select (`Rabbit`) | top of the page card, first row | selected text renders as `Rab`; the rest of the word is cut inside the 75 px select (unchanged; out of scope) |
| 200% | `Choose a rabbit` select (`Cinnamon Hollow Ember (NZR-104) — Doe`) | under `Species`, second row of the top card | selected text renders as `Cinnamon`; the rest of the name is cut inside the 137 px select (unchanged; out of scope) |
| 200% | `Timberline Sterling N1-1` and `Ironwood Celeste N1-2` Gen 1 ancestor card buttons (Sire, Dam) | Parents (Gen 1), one column | one readable column; each card is 145 px wide; name buttons are 94 × 44 px and 90 × 44 px; Sire/Dam mark stays beside the name; name, ID and variety/weight wrap inside the card with no clipping |
| 200% | Gen 2 ancestor card buttons (`Ironwood Champion N2-1` … `Timberline Rosette N2-4`) | Grandparents (Gen 2), one column | all 4 cards are 145 px wide in one column; each name button is at least 90 × 44 px; names and IDs are visible with no clipping |
| 200% | Gen 3 ancestor card buttons (`Briarwood Baron N3-1` … `Suncrest Celeste N3-8`) | Great-Grandparents (Gen 3), one column | all 8 cards are 145 px wide in one column; each name button is at least 90 × 44 px; names and IDs are visible; Sire/Dam rows stack vertically and do not overlap |
| 200% | Bottom-nav items: `All Species`, `Dashboard`, `Herd`, `Breeding Record`, `Pedigree`, `Reports` | page bottom in flow (not fixed at this zoom) | fixed: nav is 195 × 90 px in two rows of three; each item is 65 × 44/45 px with its label inside (All Species 51 px, Dashboard 55 px, Herd 24 px, Breeding Record wraps to two lines, Pedigree 44 px, Reports 39 px); no clipping and no control covered at scroll top |

Also seen at 200%: the subject card now wraps its name and ID inside its 145 px card with no clipping, so the old `Cinnamon Hollow Ember (NZR-104) · Broke…` cut is gone; the header now fits the 195 px box with the brand on three lines and Settings beside it; the bottom nav sits below the page content in flow and no longer covers the 5 Gen and 6 Gen buttons at scroll top. All 14 known Gen 1–3 ancestor cards keep their names and IDs visible; `documentElement.scrollWidth` stays at 195.

At 400% (`pedigree-390-400.png`, `pedigree-390-400-top.png`; 98 × 211 CSS px):

| Zoom | Control | Where it sits | What is true now |
| --- | --- | --- | --- |
| 400% | `The Free Pedigree Project` header link | top header, first row | fixed: 98 × 44 px full width at x=0; wraps to two lines (`The Free Pedigree` / `Project`), the text right edge is 97.9 inside 98; fully readable and clickable |
| 400% | `Settings` button | top header, second row | fixed: x=0 to 91, 91 × 44 px on its own row under the link; gear icon and `Settings` label fit inside 98 px and are clickable |
| 400% | `Species` select (`Rabbit`) | top card, first row | box is 26 px wide; only the dropdown arrow shows (unchanged; out of scope) |
| 400% | `Choose a rabbit` select | top card, second row | box is 40 px wide; the subject name is gone, only the arrow shows (unchanged; out of scope) |
| 400% | `Export .HTM / Print PDF` button | Export row of the top card | 40 px box, 59 px text clipped (unchanged; out of scope) |
| 400% | `Blank Template` button | Export row, second button | 38 px box, 71 px text clipped (unchanged; out of scope) |
| 400% | `Expand Known Gen 4+ (8)` button | tree toolbar above the family | 46 px box, 50 px text clipped (unchanged; tree toolbar item, out of scope) |
| 400% | `Expand All Gen 4+` button | tree toolbar | 46 px box, 50 px text clipped (unchanged; tree toolbar item, out of scope) |
| 400% | `Dim Unique` button | tree toolbar | 46 px box, 51 px text clipped (unchanged; tree toolbar item, out of scope) |
| 400% | Gen 1–3 ancestor card buttons (14 cards: `Timberline Sterling N1-1` … `Suncrest Celeste N3-8`) | tree, Gen 1–3, one column | each card is 64 px wide; each name button is at least 54 × 48 px; Sire/Dam mark sits on its own line above the name; name, ID and variety/weight wrap inside the card with no clipping; no sideways scroll |
| 400% | Tree branch buttons (`Expand generation 4 plus ancestors for Briarwood Baron N3-1` … `Suncrest Celeste N3-8`, `+ Gen 4+`) | tree, under each Gen 3 card | each is 66 × 44 px, fits its label, sits one per ancestor in the single column, overlaps neither another branch button nor a card, and stays inside the viewport. They were not edited directly; the one-column tree gives them room. |
| 400% | `Cinnamon Hollow Ember` subject card button | Subject (Gen 0) card | shares the single-column container; card is 64 px wide and the button is 54 × 48 px; the name wraps inside the card with no clipping |
| 400% | `♀ Copper Creek Crimson Clover (NZR-202)` kit button | Kit (1) chip at the bottom | 40 px box, 60 px text clipped (unchanged; out of scope) |
| 400% | Bottom-nav items: `All Species`, `Dashboard`, `Herd`, `Breeding Record`, `Pedigree`, `Reports` | page bottom in flow (not fixed at this zoom) | fixed: nav is 98 × 133 px in three rows of two; each item is 49 × 44 px with its label inside at 8 px CSS (32 px physical): All Species 41 px, Dashboard 43 px, Herd 19 px, Breeding Record wraps to two lines 49 px, Pedigree 35 px, Reports 30 px; no label shortened, no clipping and no control covered at scroll top |

Also seen at 400%: ancestor cards are now readable cards 64 px wide in one column per generation; names and IDs wrap inside their cards (long words may break mid-word), and the 14 ancestor cards are no longer narrow 30 px slivers. The three generation buttons (`3 Gen`–`8 Gen`) still stack in one column and fit wrapped to two lines; the ARBA Reg button still fits. The header is two rows (brand then Settings), the bottom nav is at the page bottom in flow, and `documentElement.scrollWidth` stays at 98.

**Pedigree reflows cleanly?** For the ancestor cards and the app frame, yes: at 200% and 400% Gen 1–3 ancestor cards form one readable column, every ancestor card button is at least 54 × 48 px, all 14 names and IDs wrap inside their cards without clipping or overlap, the header link and Settings are inside the viewport, every bottom-nav item is at least 49 × 44 px in flow, and the page never scrolls sideways (`scrollWidth` equals the 195 px and 98 px viewport). The screen as a whole still does not reflow cleanly: 2 other controls remain clipped at 200% (the `Species` and `Choose a rabbit` selects) and 8 at 400% (`Species` and `Choose a rabbit` selects, `Export .HTM / Print PDF`, `Blank Template`, the three Gen 4+ toolbar buttons and the offspring chip — all out of scope this turn).

Screenshots for this screen (after fix; heights at 200% and 400% grew because the tree is now one column):

| File | What it shows |
| --- | --- |
| [pedigree-390-100.png](../state/zoom-reflow-2026-12-20/pedigree-390-100.png) | Pedigree at 390 wide, 100% zoom, full page (unchanged two-column tree) |
| [pedigree-390-100-top.png](../state/zoom-reflow-2026-12-20/pedigree-390-100-top.png) | Pedigree at 390 wide, 100% zoom, top of viewport |
| [pedigree-390-200.png](../state/zoom-reflow-2026-12-20/pedigree-390-200.png) | Pedigree at 390 wide, 200% zoom, full page; ancestor cards one readable column |
| [pedigree-390-200-top.png](../state/zoom-reflow-2026-12-20/pedigree-390-200-top.png) | Pedigree at 390 wide, 200% zoom, top of viewport |
| [pedigree-390-400.png](../state/zoom-reflow-2026-12-20/pedigree-390-400.png) | Pedigree at 390 wide, 400% zoom, full page; ancestor cards one readable column |
| [pedigree-390-400-top.png](../state/zoom-reflow-2026-12-20/pedigree-390-400-top.png) | Pedigree at 390 wide, 400% zoom, top of viewport |

### Add animal form

Route `/herd/` → `Add Rabbit` → `Keep both` in the sample-data dialog. The dialog is `[role="dialog"]` titled `Add Rabbit`, with its own header, a scrolling form body, and a footer with `Cancel` and `Save Rabbit`.

**Fixed 2026-12-20.** The cause was the dialog container: the sheet is capped at `kb-sheet-90vh` (`max-height: 90vh`) inside the full-height overlay, and at 200% (195 × 422 CSS px) and 400% (98 × 211 CSS px) the wrapped header and footer took almost all of that cap, leaving the body a 48 px scroll slot. The container now follows the viewport height and width in `src/index.css`: at `max-width: 24rem` or `max-height: 34rem` the sheet's height cap is removed, the inner body stops scrolling, and the overlay scrolls the whole dialog as a page body (`align-items: flex-start`). Container-scoped rules at `max-width: 24rem` stack the sex and ownership segmented rows, wrap the birth-date row and weight field, and reduce the sheet padding so every control keeps a 44 px touch target; at `max-width: 12rem` controls wrap text and the footer buttons take full rows. No field, label, validation or save path changed. Desktop and 100% phone widths keep the capped sheet and its inner scroll body.

At 100% (390 × 844; `add-animal-390-100.png`, `-100-details.png`, `-100-parents.png`, `-100-bottom.png`): unchanged. The sheet stays 374 × 760 px with its inner form body (562 px of 1329 px) and the footer below it. 0 controls are offscreen or below 44 × 44 px; `Cancel` and `Save Rabbit` stay inside the viewport.

At 200% (`add-animal-390-200.png`, `-200-details.png`, `-200-parents.png`, `-200-bottom.png`; 195 × 422 CSS px):

| Zoom | Control | Where it sits | What is true now |
| --- | --- | --- | --- |
| 200% | Sheet and form body | dialog middle | sheet is 179 × 1874 px and the form body is 1586 px tall with `overflow-y: visible`; the overlay scrolls 1890 px in the 422 px viewport as a page body. No 48 px slot and no `More below` pill over a field. |
| 200% | `Buck`, `Doe`, `Unknown` sex segmented buttons | `Sex` row | single column inside the dialog container; each button is 154 × 44 px and the labels fit, with no clipping. |
| 200% | `Owned`, `Reference`, `Outside` ownership segmented buttons | `More details (optional) — ownership, cost and cull`, `Ownership Classification` row | single column; each button fits its label with a 44 px height. |
| 200% | `Choose a birth date` calendar button and the three birth-date inputs | `Birth Date` row | the row wraps onto two lines; `mm / dd /` and `yyyy` with the 44 px calendar button all stay inside the card. |
| 200% | `Weight` input and `Weight unit` select | `Weight` row | stay on one line, 101 px and 44 px wide, both inside the card. |
| 200% | `Sire (Buck)` and `Dam (Doe)` selects | `Parents (Rabbit Only)` row | full-width 161 px, 44 px tall; the long `Unknown / Foundation …` selected text is still cut to `Unknown /` inside the native select. |
| 200% | `+ Select Photo(s)` button | `Attach Animal Photos` section | fits its label on one line at 44 px height. |
| 200% | `Cancel` and `Save Rabbit` buttons | dialog footer, after the form | sit below the form in flow (footer at y=1748 in the 1890 px sheet) and wrap onto two rows when wide; both stay inside the 195 px viewport. |

Also seen at 200%: the dialog title wraps to two lines, the species note wraps to three lines and the `Close modal` button sits on its own row under them; `Animal Name` and `ID` placeholders are cut inside their 161 px inputs; no control box passes either viewport edge and `documentElement.scrollWidth` stays at 195.

At 400% (`add-animal-390-400.png`, `-400-details.png`, `-400-parents.png`, `-400-bottom.png`; 98 × 211 CSS px):

| Zoom | Control | Where it sits | What is true now |
| --- | --- | --- | --- |
| 400% | Sheet and form body | dialog middle | sheet is 82 × 2702 px and the form body is 2318 px tall with `overflow-y: visible`; the overlay scrolls 2718 px in the 211 px viewport as a page body. No 48 px slot, no footer overlap. |
| 400% | `Buck`, `Doe`, `Unknown` sex segmented buttons | `Sex` row | single column, full-width rows at 44 px height; labels wrap where needed and stay inside the viewport. |
| 400% | `Herd Status` select | after `Sex` | 64 px wide, 44 px tall; the selected status text can still be cut inside the native select. |
| 400% | `Owned`, `Reference`, `Outside` ownership segmented buttons | `Ownership Classification` row | single column, full-width rows at 44 px height; labels are no longer truncated inside the button. |
| 400% | `Birth month`, `Birth day`, `Birth year` inputs and `Choose a birth date` button | `Birth Date` row | wrap one control per line inside the card; each input and button is at least 44 × 44 px, none leaves the viewport. |
| 400% | `Weight` input and `Weight unit` select | `Weight` row | wrap onto separate lines; the select is 44 px wide and the input at least 44 px wide, both inside the card. |
| 400% | `Sire (Buck)` and `Dam (Doe)` selects | `Parents (Rabbit Only)` row | 64 px wide, 44 px tall; the selected option text is still cut inside the native select. |
| 400% | `More details (optional) — ownership, cost and cull` and `… — genetics, registry numbers and notes` summaries | form body | wrap to several lines inside their 64 px cards; no text is cut by the card. |
| 400% | `+ Select Photo(s)` button | `Attach Animal Photos` section | wraps to two lines with its icon and keeps a 44 px target. |
| 400% | `Cancel` and `Save Rabbit` buttons | dialog footer, after the form | stack as two full-width rows below the form (footer at y=2572 in the 2702 px sheet); both are inside the 98 px viewport and sit over no form content. |

Also seen at 400%: the dialog title and species note take the first screen and wrap one word per line; `Include Archived (282)` wraps mid-word (`Archive` / `d (282)`); input placeholders and long selected texts are cut by their boxes; `documentElement.scrollWidth` stays at 98. Every visible interactive control measures at least 44 × 44 px, and no control box passes the left or right viewport edge.

**Add animal form reflows cleanly?** Yes for the dialog container and touch targets: at 100%, 200% and 400% every control box is inside the viewport and at least 44 × 44 px, the footer sits below the form in flow, and at 200% and 400% the form scrolls as a page body with no inner slot. The remaining thin text is native select text: the long `Sire (Buck)` and `Dam (Doe)` options cut to `Unknown /` at 200% and to a few letters at 400%, and `Herd Status` can cut at 400%; text was not shrunk, as agreed.

Screenshots for this screen (after fix; before-fix screenshots remain in `../state/zoom-reflow-2026-12-20/`):

| File | What it shows |
| --- | --- |
| [add-animal-390-100.png](../state/add-animal-zoom-fix-2026-12-20/add-animal-390-100.png) | Add Rabbit dialog at 390 wide, 100% zoom, top |
| [add-animal-390-100-bottom.png](../state/add-animal-zoom-fix-2026-12-20/add-animal-390-100-bottom.png) | Add Rabbit at 100%, form scrolled to the photo controls and footer |
| [add-animal-390-200.png](../state/add-animal-zoom-fix-2026-12-20/add-animal-390-200.png) | Add Rabbit dialog at 390 wide, 200% zoom, page-body top |
| [add-animal-390-200-details.png](../state/add-animal-zoom-fix-2026-12-20/add-animal-390-200-details.png) | Add Rabbit at 200%, scrolled to the ownership section and birth date |
| [add-animal-390-200-parents.png](../state/add-animal-zoom-fix-2026-12-20/add-animal-390-200-parents.png) | Add Rabbit at 200%, scrolled to the parents section |
| [add-animal-390-200-bottom.png](../state/add-animal-zoom-fix-2026-12-20/add-animal-390-200-bottom.png) | Add Rabbit at 200%, scrolled to the photo controls and footer |
| [add-animal-390-400.png](../state/add-animal-zoom-fix-2026-12-20/add-animal-390-400.png) | Add Rabbit dialog at 390 wide, 400% zoom, page-body top |
| [add-animal-390-400-details.png](../state/add-animal-zoom-fix-2026-12-20/add-animal-390-400-details.png) | Add Rabbit at 400%, scrolled to the ownership section |
| [add-animal-390-400-parents.png](../state/add-animal-zoom-fix-2026-12-20/add-animal-390-400-parents.png) | Add Rabbit at 400%, scrolled to the parents section |
| [add-animal-390-400-bottom.png](../state/add-animal-zoom-fix-2026-12-20/add-animal-390-400-bottom.png) | Add Rabbit at 400%, scrolled to the photo controls and footer |

### Shows screen

Route `/?route=shows` (shown as `/shows/`), `Shows & Events` for Rabbit, sample herd with two shows (`Pacific Northwest ARBA All-Breed Show`, `Nov 29, 2026` and `Jan 7, 2027`). The audit build ships the screen; the browser-local override `pedigree.dev.moduleStatusOverrides.v1` turned `shows` on, because the keeper build hides it (`src/app/moduleHiderIds.ts`).

**Show card action columns and Add Show fixed 2026-12-20.** The cause was the show row: the action column stayed beside the title at every width and its buttons kept a single `whitespace-nowrap` line with `px-2.5`, so the labels needed more room than their boxes had at 200% and 400%; the `Add Show` button also could not wrap its icon and label. At `max-width: 24rem` the show card in `src/components/ShowsScreen.tsx` now uses the `.shw` padding of 6 px, the show row in `SpeciesShowsList.tsx` uses `.shw-r` (`flex-wrap`), and the action column uses `.shw-a` (`width: 100%`) so it stacks under the show title. The four action buttons and `Add Show` in `SpeciesShowsHeader.tsx` now use `flex-wrap`, tighter `px-1`/`px-2` padding and no `whitespace-nowrap`; the buttons keep the 44 px touch floor. The three narrow-width rules total 58 B in `src/index.css`; they are paid for by removing two redundant declarations from `.aad-p button` (`text-overflow: clip` and its own `overflow: visible`, since `.aad-p` already sets `overflow: visible`). No budget or ceiling changed: dev-preview precache is 5,075,967 B of 5,075,968 B, leaving 1 byte. No field, dialog, data, save path, header link, select, bottom nav, card heading or entry button changed, and no existing test was weakened or removed. At 100% the card keeps its 20 px padding and the action column stays beside the title.

At 200% (`shows-390-200.png`, `shows-390-200-top.png`; 195 × 422 CSS px):

| Zoom | Control | Where it sits | What is true now |
| --- | --- | --- | --- |
| 200% | `Settings` button | top header, right end | right edge at x=253 against 195 px; only the gear icon shows, clipped by the sticky header (unchanged; out of scope) |
| 200% | `Species` select (`Rabbit`) | top card, `Species:` row | selected text renders as `Ra`; clipped inside the 75 px select (unchanged; out of scope) |
| 200% | `Add Show` button | top of the show list card, under `Show strings & entry deadlines for Rabbit` | fixed: 95 × 44 px, label fully inside the button; at scroll top it is still covered by the fixed bottom nav bar (unchanged; out of scope) |
| 200% | Show card action columns (`Entry Form`, `Remark Cards`, `Results`, `Remove` for each of the 2 shows; 8 buttons) | show card, below the show title, full card width | fixed: each button is at least 70 × 44 px; every label is 42 px wide or more and sits fully inside its button; the action column stacks under the show title; no clipping, overlap or offscreen button |
| 200% | `All Species` bottom-nav button | fixed bottom nav, first item | 33 px box, 39 px text clipped (unchanged; out of scope) |
| 200% | `Dashboard` bottom-nav button | fixed bottom nav, second item | 33 px box, 53 px text clipped (unchanged; out of scope) |
| 200% | `Breeding Record` bottom-nav button | fixed bottom nav, fourth item | 33 px box, 44 px text clipped (unchanged; out of scope) |
| 200% | `Pedigree` bottom-nav button | fixed bottom nav, fifth item | 33 px box, 44 px text clipped (unchanged; out of scope) |
| 200% | `Reports` bottom-nav button | fixed bottom nav, sixth item | 33 px box, 39 px text clipped (unchanged; out of scope) |

Also seen at 200% (not controls): the card heading still truncates to `Shows & …` (out of scope); the show title wraps to narrow lines; the panel title `Shows & Events` and the description wrap but fit; the two rabbit entry buttons `Copper Creek Firestorm (NZR-201)` and `Copper Creek Rabbitry Ember Cross (NZR-405)` wrap inside their cards and fit. The page is 1770 px tall; `documentElement.scrollWidth` stays at 195.

At 400% (`shows-390-400.png`, `shows-390-400-top.png`; 98 × 211 CSS px):

| Zoom | Control | Where it sits | What is true now |
| --- | --- | --- | --- |
| 400% | `The Free Pedigree Project` header link | top header, left | 143 px wide in a 98 px viewport; clipped to `The Free Pedi` (unchanged; out of scope) |
| 400% | `Settings` button | top header, right end | right edge at x=253 against 98 px; disappears off the right edge (unchanged; out of scope) |
| 400% | `Species` select (`Rabbit`) | top card, `Species:` row | 26 px wide; right edge past the viewport, only the arrow shows (unchanged; out of scope) |
| 400% | `Add Show` button | top of the show list card | fixed: 60 × 64 px; the label wraps to two lines (`Add` / `Show`) inside the button; no clipping or offscreen overflow |
| 400% | Show card action columns (`Entry Form`, `Remark Cards`, `Results`, `Remove` for each of the 2 shows; 8 buttons) | show card, below the show title, full card width | fixed: each button is at least 60 × 44 px (`Entry Form` and `Remark Cards` are 60 × 60 px; `Results` and `Remove` are 60 × 44 px); labels wrap to two lines inside the 60 px button where needed and are fully readable; the action column stacks under the show title; no clipping, overlap or offscreen button |
| 400% | `Copper Creek Firestorm (NZR-201)` entry button | entry card 1 of show 1 | 10 px wide box, 56 px text clipped (unchanged; out of scope) |
| 400% | `Copper Creek Rabbitry Ember Cross (NZR-405)` entry button | entry card 2 of show 1 | 10 px wide box, 50 px text clipped (unchanged; out of scope) |
| 400% | `Copper Creek Firestorm (NZR-201)` entry button | entry card 1 of show 2 | 10 px wide box, 56 px text clipped (unchanged; out of scope) |
| 400% | `Copper Creek Ruby Rose (NZR-301)` entry button | entry card 2 of show 2 | 10 px wide box, 45 px text clipped (unchanged; out of scope) |
| 400% | `Copper Creek Rabbitry Ember Cross (NZR-405)` entry button | entry card 3 of show 2 | 10 px wide box, 50 px text clipped (unchanged; out of scope) |
| 400% | Bottom-nav items: `All Species`, `Dashboard`, `Herd`, `Breeding Record`, `Pedigree`, `Reports` | page bottom in flow (not fixed at this zoom) | fixed: nav is 98 × 133 px in three rows of two; each item is 49 × 44 px with its label inside at 8 px CSS (32 px physical): All Species 41 px, Dashboard 43 px, Herd 19 px, Breeding Record wraps to two lines 49 px, Pedigree 35 px, Reports 30 px; no label shortened, no clipping and no control covered at scroll top |

Also seen at 400%: the show cards become one very narrow column; the card heading still truncates (out of scope); the judge note and show details wrap one word per line but stay readable; `Back to Rabbit Hub` fits wrapped; the fixed bottom nav overlaps the heading area at scroll top. The page is 3361 px tall; `documentElement.scrollWidth` stays at 98.

**Shows reflows cleanly?** The show card action columns and the `Add Show` label do: at 200% and 400% all 8 action buttons and `Add Show` have readable wrapped labels and at least a 44 × 44 px target, with no clipping, overlap or sideways scroll. The screen as a whole does not yet: 8 controls still clip or are covered at 200% and 14 at 400% (the header link, `Settings`, `Species`, `Add Show` covered by the bottom nav at scroll top, the five entry buttons at 400% and the bottom-nav labels), all out of this turn's scope.

Screenshots for this screen (after fix; these Shows files replace the before-fix shots in the same folder):

| File | What it shows |
| --- | --- |
| [shows-390-100.png](../state/zoom-reflow-2026-12-20/shows-390-100.png) | Shows & Events at 390 wide, 100% zoom, full page |
| [shows-390-100-top.png](../state/zoom-reflow-2026-12-20/shows-390-100-top.png) | Shows & Events at 390 wide, 100% zoom, top of viewport |
| [shows-390-200.png](../state/zoom-reflow-2026-12-20/shows-390-200.png) | Shows & Events at 390 wide, 200% zoom, full page with wrapped action buttons under the show title |
| [shows-390-200-top.png](../state/zoom-reflow-2026-12-20/shows-390-200-top.png) | Shows & Events at 390 wide, 200% zoom, top of viewport |
| [shows-390-400.png](../state/zoom-reflow-2026-12-20/shows-390-400.png) | Shows & Events at 390 wide, 400% zoom, full page with wrapped action buttons under the show title |
| [shows-390-400-top.png](../state/zoom-reflow-2026-12-20/shows-390-400-top.png) | Shows & Events at 390 wide, 400% zoom, top of viewport |

### Reports screen

Route `/?route=reports` (shown as `/reports/`), `Reports` for Rabbit, sample herd (`Rabbit Only · 28 reports · Unit: Pounds & Oz`). The audit build ships the screen; the browser-local override `pedigree.dev.moduleStatusOverrides.v1` turned `reports` on, because the keeper build hides it (`src/app/moduleHiderIds.ts`).

**Header and bottom nav fixed 2026-12-20 (sixth job).** The same frame rules as Pedigree apply on Reports: at `max-width: 24rem` the header wraps its brand link beside Settings (200%) or above Settings (400%), and the bottom nav moves from fixed to page flow at the bottom, wrapping into three columns at 200% and two at 400%. At 100% the header and fixed bottom bar are unchanged. No nav label was shortened; all six labels stay as written. The CSS addition and the new budget are recorded under the Pedigree screen.

**Report list rows fixed 2026-12-20.** The cause was the row markup: each report row button laid its icon, text column and chevron on one non-wrapping line, and the title and description carried `truncate`; at 200% the text column was 71 px and at 400% it collapsed to 0 px. The row button in `src/components/ReportsScreen.tsx` now wraps (`flex-wrap`, `px-2`), the text column is `rpt-w flex-1 min-w-[44px]` with `truncate` removed from both title and description, and the inner row wrapper is a `<span>` so the global `.flex-wrap > div.flex` guard cannot reset its 44 px minimum. The new `.rpt-w` rule in `src/index.css` uses `overflow-wrap: anywhere`, so long words break only when they do not fit. No field, filter, search box, date input, bottom-nav item, header link, data or save path changed, and no existing test was weakened or removed; the 30-byte CSS rule is paid for by removing the redundant `text-overflow: clip` from `.ped-t`, leaving 22 bytes of dev-preview precache headroom. At 100% the report list layout is unchanged.

At 200% (`reports-390-200.png`, `reports-390-200-top.png`; 195 × 422 CSS px):

| Zoom | Control | Where it sits | What is true now |
| --- | --- | --- | --- |
| 200% | `The Free Pedigree Project` header link | top header, left | fixed: 72 × 48 px at x=12; wraps to three lines (`The Free` / `Pedigree` / `Project`) inside the 195 px header; fully readable and clickable |
| 200% | `Settings` button | top header, right end | fixed: x=92 to 183, 91 × 44 px; gear icon and `Settings` label fit inside the 195 px header and are clickable |
| 200% | `Species` select (`Rabbit`) | top card, `Species:` row | selected text renders as `Ra`; clipped inside the 75 px select (unchanged; out of scope) |
| 200% | `Sex & Age Filter` select | filters card, first filter row | 180 px box, right edge at x=205 against 195 px; selected value cut (`All (Male & Female`) (unchanged; out of scope) |
| 200% | `Category` select | filters card, second filter row | no longer covered at scroll top: the bottom nav now sits at the page bottom in flow, not over this select; select width remains out of scope |
| 200% | Bottom-nav items: `All Species`, `Dashboard`, `Herd`, `Breeding Record`, `Pedigree`, `Reports` | page bottom in flow (not fixed at this zoom) | fixed: nav is 195 × 90 px in two rows of three; each item is 65 × 44/45 px with its label inside (All Species 51 px, Dashboard 55 px, Herd 24 px, Breeding Record wraps to two lines, Pedigree 44 px, Reports 40 px); no clipping and no control covered at scroll top |
| 200% | 28 report list row buttons (`Kindling Calendar (By ID)` through `Reservations & Deposit Tracking (Rabbit)`) | report list card, one row each | fixed: each row is at least 169 × 139 px; the text column is at least 83 px wide; every report name and description wraps and stays readable, with no ellipsis; each row keeps its icon and chevron and no text box passes the viewport or another control |

Also seen at 200%: the `Search Rabbit reports` box shows only `Filter Rabl` of its placeholder (unchanged; out of scope); `From Date` and `To Date` inputs fit; the `Rabbit Only · 28 reports · Unit: Pounds & Oz` line wraps to two lines; the report list rows keep their icons and chevrons. The header now fits the 195 px box and the bottom nav sits below the page content in flow. The page is 6159 px tall because every report row wraps its text; `documentElement.scrollWidth` stays at 195.

At 400% (`reports-390-400.png`, `reports-390-400-top.png`; 98 × 211 CSS px):

| Zoom | Control | Where it sits | What is true now |
| --- | --- | --- | --- |
| 400% | `The Free Pedigree Project` header link | top header, first row | fixed: 98 × 44 px full width at x=0; wraps to two lines (`The Free Pedigree` / `Project`), the text right edge is 97.9 inside 98; fully readable and clickable |
| 400% | `Settings` button | top header, second row | fixed: x=0 to 91, 91 × 44 px on its own row under the link; gear icon and `Settings` label fit inside 98 px and are clickable |
| 400% | `Species` select (`Rabbit`) | top card, `Species:` row | 26 px wide; right edge past the viewport, only the arrow shows (unchanged; out of scope) |
| 400% | `Sex & Age Filter` select | filters card, first filter row | right edge at x=205 against 98 px; clipped (unchanged; out of scope) |
| 400% | `Category` select | filters card, second filter row | right edge at x=175 against 98 px; clipped (unchanged; out of scope) |
| 400% | `From Date` input | filters card, `From Date` row | right edge at x=165 against 98 px; clipped (unchanged; out of scope) |
| 400% | `To Date` input | filters card, `To Date` row | right edge at x=165 against 98 px; clipped (unchanged; out of scope) |
| 400% | Bottom-nav items: `All Species`, `Dashboard`, `Herd`, `Breeding Record`, `Pedigree`, `Reports` | page bottom in flow (not fixed at this zoom) | fixed: nav is 98 × 133 px in three rows of two; each item is 49 × 44 px with its label inside at 8 px CSS (32 px physical): All Species 41 px, Dashboard 43 px, Herd 19 px, Breeding Record wraps to two lines 49 px, Pedigree 35 px, Reports 30 px; no label shortened, no clipping and no control covered at scroll top |
| 400% | The same 28 report list row buttons as at 200% | report list card, one row each | fixed: each row is at least 72 × 260 px; the text column is at least 56 px wide; the icon sits above the name and the chevron wraps inside the row; every report name and description wraps and stays readable, with no ellipsis and nothing offscreen |

Also seen at 400%: the `Search Rabbit reports` box shows only its magnifier icon (no placeholder; unchanged; out of scope); the `Rabbit Only · 28 reports · Unit: Pounds & Oz` line wraps one word per line; `Rabbit` and `Reports` headings wrap but fit. The header is two rows (brand then Settings), the bottom nav is at the page bottom in flow, and `documentElement.scrollWidth` stays at 98.

**Reports reflows cleanly?** The report list rows and the app frame do: at 200% and 400% all 28 rows keep readable wrapped names and descriptions and at least a 44 × 44 px target; the header link and Settings are inside the viewport, every bottom-nav item is at least 49 × 44 px in flow, no control is covered by the header or nav at scroll top, and the page never scrolls sideways. The screen as a whole does not yet: 2 controls still clip at 200% (`Species` and `Sex & Age Filter` selects) and 5 at 400% (`Species` and `Sex & Age Filter` selects, `Category` select and `From Date` and `To Date` inputs), all out of this turn's scope.

Screenshots for this screen (after fix; these Reports files replace the before-fix shots in the same folder):

| File | What it shows |
| --- | --- |
| [reports-390-100.png](../state/zoom-reflow-2026-12-20/reports-390-100.png) | Reports at 390 wide, 100% zoom, full page |
| [reports-390-100-top.png](../state/zoom-reflow-2026-12-20/reports-390-100-top.png) | Reports at 390 wide, 100% zoom, top of viewport |
| [reports-390-200.png](../state/zoom-reflow-2026-12-20/reports-390-200.png) | Reports at 390 wide, 200% zoom, full page with wrapped report rows |
| [reports-390-200-top.png](../state/zoom-reflow-2026-12-20/reports-390-200-top.png) | Reports at 390 wide, 200% zoom, top of viewport |
| [reports-390-400.png](../state/zoom-reflow-2026-12-20/reports-390-400.png) | Reports at 390 wide, 400% zoom, full page with wrapped report rows |
| [reports-390-400-top.png](../state/zoom-reflow-2026-12-20/reports-390-400-top.png) | Reports at 390 wide, 400% zoom, top of viewport |

### What this look could not check

- **A real phone or a real browser zoom menu.** 200% and 400% were emulated by shrinking the CSS viewport (195 and 98 CSS pixels at 390 wide, with touch emulation on), which is how browser zoom lays out a page. Text rendering and font fallback on a real phone were not checked.
- **The keeper build for Shows and Reports.** Those two modules are hidden in the keeper build (`shows: 'hidden'`, `reports: 'hidden'`), so only the all-modules audit build could show them. Their screens are the same code as the release build when the module is switched on.
- **Deeper scrolled states of the Add animal form.** Before the 2026-12-20 fix the form was confined to a 48 px scroll slot, so the walk took screenshots at the top, the ownership section and the parents section, not at every field. The after-fix walk in `docs/agent/state/add-animal-zoom-fix-2026-12-20/` adds the bottom (photo controls and footer) at 100%, 200% and 400%.
