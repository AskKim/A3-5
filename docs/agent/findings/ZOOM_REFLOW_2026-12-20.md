SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Zoom reflow look, 2026-12-20: Pedigree, Add animal, Shows and Reports at 200% and 400%

**Last-Edited Timestamp:** 2026-12-21
**Job:** seventh job on form controls at 390 wide and 200% / 400% browser zoom: `Species` and filter selects, date inputs, search boxes and page-card controls on the finding page's four screens. Earlier jobs in the same finding fixed the app header and bottom nav, ancestor cards, report list rows, the Add animal dialog container and show card actions.
**Base:** fresh `origin/main` `a7053e2db` (fetched from `AskKim/A3-5`; branch `freebuff/bef8eb512895b3440fb924a3`). After merging newer `origin/main` `fa43472a9` and `cc6ec31d0` (which grew the precache and removed tests), the seventh job's tree is measured after its CSS trim at dev-preview precache `5,075,956 B` of `5,075,968 B` (base `/A3-5/`), leaving `12 B` headroom; the keeper direction (base `/`) is also under its ceiling. No ceiling, budget file, prompt, scorecard or deploy file changed.
**Build walked:** `npm run build:audit` from this tree (`dist/` base `/`), with Shows and Reports enabled through the browser-local override `pedigree.dev.moduleStatusOverrides.v1` because the keeper build hides those two modules (`src/app/moduleHiderIds.ts`).

## PART 1 — FOR HUMANS

The job walked Pedigree, Reports and Shows at 100%, 200% and 400% in the browser, and rechecked the Add animal form numbers already recorded below (its dialog CSS was not changed by this job). At 200% the page has 195 CSS pixels to lay out in; at 400% it has 98 CSS pixels.

### Screenshots and counts at a glance

| Screen | Screenshots | Clipped boxes / text limits at 200% | Clipped boxes / text limits at 400% | Pushes the page sideways? |
| --- | --- | --- | --- | --- |
| Pedigree | 6 updated in `docs/agent/state/zoom-reflow-2026-12-20/`: `pedigree-390-100.png`, `pedigree-390-100-top.png`, `pedigree-390-200.png`, `pedigree-390-200-top.png`, `pedigree-390-400.png`, `pedigree-390-400-top.png` | 0 offscreen/under-44 boxes. 1 native select text cut: `Choose a rabbit`; `Species` fixed, page-card buttons and offspring chip fit and read. | 0 offscreen/under-44 boxes. 1 native select text cut: `Choose a rabbit`; `Species`, `Export .HTM / Print PDF`, `Blank Template`, `Expand Known Gen 4+ (8)`, `Expand All Gen 4+`, `Dim Unique` and the offspring chip fixed. | No (`scrollWidth` equals 390 / 195 / 98) |
| Add animal | 12 existing in `docs/agent/state/add-animal-zoom-fix-2026-12-20/`: `add-animal-390-{100,200,400}.png` and the `-{details,parents,bottom}` views | 0 control boxes. `Sire (Buck)` and `Dam (Doe)` native selected text still cut. | 0 control boxes. `Herd Status`, `Sire (Buck)` and `Dam (Doe)` native selected text still cut; birth-date inputs fit. | No (`scrollWidth` equals 390 / 195 / 98) |
| Shows | 6 updated in `docs/agent/state/zoom-reflow-2026-12-20/`: `shows-390-100.png`, `shows-390-100-top.png`, `shows-390-200.png`, `shows-390-200-top.png`, `shows-390-400.png`, `shows-390-400-top.png` | 0 remaining on the list screen: header/nav, `Species`, `Add Show`, show action buttons and all 5 entry buttons fit and read. | 0 remaining on the list screen: header/nav, `Species`, `Add Show`, show action buttons and all 5 entry buttons fit and read; entry buttons wrap to 44 × 100/132 px. | No (`scrollWidth` equals 390 / 195 / 98) |
| Reports | 6 updated in `docs/agent/state/zoom-reflow-2026-12-20/`: `reports-390-100.png`, `reports-390-100-top.png`, `reports-390-200.png`, `reports-390-200-top.png`, `reports-390-400.png`, `reports-390-400-top.png` | 0 offscreen/under-44 boxes. 1 native select text cut: `Sex & Age Filter`; `Species`, category/date boxes and search box fit; catalog search placeholder still cut. | 0 offscreen/under-44 boxes. 1 native select text cut: `Sex & Age Filter`; `Species`, category/date/search boxes fit; category/date/search native text still cut. | No (`scrollWidth` equals 390 / 195 / 98) |

### Method

- **Browser:** Cloud browser Playwright (Chromium, Linux) on the chat's own browser tab; sample herd seeded once (`Explore with a sample herd`). Service worker unregistered and caches cleared before the walk; IndexedDB kept.
- **Zoom emulation:** CDP `Emulation.setDeviceMetricsOverride` with `mobile: true` and touch emulation on. 100%: width 390, height 844, `deviceScaleFactor: 2`, screen 390 × 844. 200%: width 195, height 422, `deviceScaleFactor: 2`, screen 390 × 844. 400%: width 98, height 211, `deviceScaleFactor: 4`, screen 392 × 844 (98 × 4 = 392 physical).
- **What was measured:** every visible control box at each zoom (rect x/y/width/height/right, content width, selected option text width, placeholder width, computed white-space/overflow-wrap/display/font-size), overlap with header/nav at scroll top, and `document.documentElement.scrollWidth` against `window.innerWidth`.
- **Minimum target:** every control in scope at 200% and 400% keeps at least a 44 × 44 px box; page-card buttons grow in height to hold wrapped text, and no label was shortened.

### Shared `Species` select (`ActiveSpeciesSwitcher`)

Fixed at 200% and 400% with `.ass` rules in `src/index.css` (inside the existing `max-width: 24rem` and `max-width: 12rem` blocks); the 390 px width is outside those queries, so 100% is unchanged. The outer card uses 0.25rem padding, the inner row wraps (`flex-wrap: wrap`), and the select takes `flex: 1 1 100%` with zero padding; at 400% the select uses 10px CSS text (40px physical) so `Rabbit` fits beside the arrow.

| Zoom | Control | Box and fit |
| --- | --- | --- |
| 100% | `Species` select (`Rabbit`) | Unchanged: card keeps its original padding and inline row. |
| 200% | `Species` select (`Rabbit`) | 161 × 44 px at x=17–178 inside the 195 px viewport; `Rabbit` is 51 px in 159 px content; fully readable and clickable. |
| 400% | `Species` select (`Rabbit`) | 64 × 44 px at x=17–81 inside the 98 px viewport; `Rabbit` is 33 px in 62 px content at 10px CSS; arrow visible, readable and clickable. |

### Pedigree screen

Route `/pedigree/`, default subject `Cinnamon Hollow Ember (NZR-104) — Doe`, 4 Gen selected, sample herd. Header/nav and ancestor-card fixes from the sixth job remain in place. This job adds `pbtn` to `Export .HTM / Print PDF`, `Blank Template`, `Expand Known Gen 4+ (8)`, `Expand All Gen 4+`, `Dim Unique`, and `ped-k` to the offspring chip; at `max-width: 12rem` `.pbtn`/`.ped-k` set `white-space: normal; overflow-wrap: anywhere; padding-inline: 0`, and `.pbtn` also sets `flex-wrap: wrap; justify-content: center`. At 200% these controls already fit and read, so their 200% layout is unchanged.

| Zoom | Control | Box | What is true now |
| --- | --- | --- | --- |
| 100% | All Pedigree controls | unchanged | 390 px layout unchanged; no `.pbtn`/`.ped-k`/`.ass` rules apply above 384 px. |
| 200% | `Species` select | 161 × 44 | fixed via `.ass`; `Rabbit` fully visible. |
| 200% | `Choose a rabbit` select | 137 × 44, content 107 | `Cinnamon Hollow Ember (NZR-104) — Doe` is 322 px, cut to `Cinnamon`; unchanged native select text, left per rule 3 (cannot fit at 400% without shortening copy). |
| 200% | `Export .HTM / Print PDF` | 137 × 44 | fits and reads; unchanged at 200%. |
| 200% | `Blank Template` | 133 × 44 | fits and reads; unchanged at 200%. |
| 200% | `Expand Known Gen 4+ (8)` | 145 × 44 | fits and reads; unchanged at 200%. |
| 200% | `Expand All Gen 4+` | 116 × 44 | fits and reads; unchanged at 200%. |
| 200% | `Dim Unique` | 87 × 44 | fits and reads; unchanged at 200%. |
| 200% | `♀ Copper Creek Crimson Clover (NZR-202)` offspring chip | 137 × 56 | fits and reads; unchanged at 200%. |
| 400% | `Species` select | 64 × 44 | fixed via `.ass`; `Rabbit` fully visible at 10px CSS. |
| 400% | `Choose a rabbit` select | 44 × 44, content 14 | native selected text still cut (only arrow/text sliver); left per rule 3 (cannot fit without shortening the name). |
| 400% | `Export .HTM / Print PDF` | 44 × 84 | fixed: button wraps icon and text inside 44 × 84 px; no clipping. |
| 400% | `Blank Template` | 44 × 70 | fixed: text wraps to 44 × 70 px; no clipping. |
| 400% | `Expand Known Gen 4+ (8)` | 48 × 68 | fixed: wraps inside 48 × 68 px; no clipping. |
| 400% | `Expand All Gen 4+` | 48 × 51.5 | fixed: wraps inside 48 × 51.5 px; no clipping. |
| 400% | `Dim Unique` | 48 × 44 | fixed: fits at 48 × 44 px; no clipping. |
| 400% | `♀ Copper Creek Crimson Clover (NZR-202)` offspring chip | 44 × 128 | fixed: wraps inside 44 × 128 px; no clipping. |
| 400% | Ancestor cards, branch buttons, subject card, header, bottom nav | earlier fixes | unchanged from the sixth-job rows; all readable and ≥44 × 44 px. |

**Correction (2026-12-21).** The 100% row above and the `pedigree-390-100.png` caption say the Pedigree layout at 100% is unchanged. That holds only for the seventh job's `.pbtn`/`.ped-k`/`.ass` rules, which stop at 384 px. The tree at 390 is not a two-column tree: `resolveStackedTreeLayout` stacks one generation per row below 640 px (`src/components/pedigree/pedigreeTypes.ts:88-92`), landed in commit `4329b1817`, and 390 px runs that stacked layout. This page has no open-list item for the 100% tree, so nothing is dropped from an open list.

At 200% and 400% the page scroll widths are 195 and 98 (`documentElement.scrollWidth` equals viewport); page heights are 4235 and 7055 px.

**Pedigree reflows cleanly?** For control boxes, yes: every control box stays inside the viewport at 200% and 400% and keeps a 44 × 44 px minimum; all page-card buttons and the offspring chip wrap and read. The subject native select still cuts its long selected name at both zooms; that copy cannot fit at 400% without shortening the label, so it is recorded and left as required.

Screenshots for this screen (updated after the seventh job):

| File | What it shows |
| --- | --- |
| [pedigree-390-100.png](../state/zoom-reflow-2026-12-20/pedigree-390-100.png) | Pedigree at 390 wide, 100% zoom, full page (unchanged) |
| [pedigree-390-100-top.png](../state/zoom-reflow-2026-12-20/pedigree-390-100-top.png) | Pedigree at 390 wide, 100% zoom, top of viewport |
| [pedigree-390-200.png](../state/zoom-reflow-2026-12-20/pedigree-390-200.png) | Pedigree at 200%, full page; `Species` and wrapped page-card controls |
| [pedigree-390-200-top.png](../state/zoom-reflow-2026-12-20/pedigree-390-200-top.png) | Pedigree at 200%, top of viewport |
| [pedigree-390-400.png](../state/zoom-reflow-2026-12-20/pedigree-390-400.png) | Pedigree at 400%, full page; wrapped Export/Blank/toolbar/offspring controls |
| [pedigree-390-400-top.png](../state/zoom-reflow-2026-12-20/pedigree-390-400-top.png) | Pedigree at 400%, top of viewport |

### Shows screen

Route `/?route=shows`, `Shows & Events` for Rabbit, sample herd with two shows. Shows is hidden in the keeper build and turned on with the browser-local module override for the audit walk. The header/nav, `Add Show` and show-card action columns from earlier jobs remain fixed. This job adds `shw-e` to each entered-animal button in `src/components/speciesDashboard/SpeciesShowsList.tsx`; at `max-width: 12rem`, `.shw-e` sets `display: block; max-width: 100%; overflow-wrap: anywhere`. At 200% the five entry buttons already fit and read, so their 200% layout is unchanged (135 × 44 px or 135 × 52 px). The shared `Species` select is fixed by `.ass` as on the other screens.

| Zoom | Control | Box | What is true now |
| --- | --- | --- | --- |
| 100% | All Shows controls | unchanged | 390 px layout unchanged. |
| 200% | `Species` select (`Rabbit`) | 161 × 44 | fixed via `.ass`; fully readable. |
| 200% | `Add Show` | 95 × 44 | fits and reads; no longer covered at scroll top (bottom nav is in flow). |
| 200% | Show action buttons (`Entry Form`, `Remark Cards`, `Results`, `Remove`; 8 buttons) | ≥70 × 44 | fit and read; earlier fix unchanged. |
| 200% | 5 entered-animal buttons (`Copper Creek Firestorm (NZR-201)`, `Copper Creek Rabbitry Ember Cross (NZR-405)`, `Copper Creek Ruby Rose (NZR-301)` across the two shows) | 135 × 44 or 135 × 52 | fit and read; unchanged at 200%. |
| 400% | `Species` select (`Rabbit`) | 64 × 44 | fixed via `.ass`; readable at 10px CSS. |
| 400% | `Add Show` | 60 × 64 | fits and reads; wrapped label. |
| 400% | Show action buttons | 60 × 44 or 60 × 60 | fit and read; earlier fix unchanged. |
| 400% | 5 entered-animal buttons | 44 × 96 or 44 × 128 | fixed: `display: block`, wraps inside the card with `overflow-wrap: anywhere`; no clipping. |
| 400% | Header, Settings, bottom nav | earlier fixes | unchanged; each target ≥44 × 44 px, no clipping or sideways scroll. |

At 200% and 400% the page scroll widths are 195 and 98; page heights are 1832 and 3551 px.

**Shows reflows cleanly?** Yes for the list screen controls: 0 clipped boxes and 0 cut control labels at 200% and 400%; every control box is inside the viewport with a 44 × 44 px minimum. (The Show editor modal is not part of this finding page's list rows; see out of scope below.)

Screenshots for this screen (updated after the seventh job):

| File | What it shows |
| --- | --- |
| [shows-390-100.png](../state/zoom-reflow-2026-12-20/shows-390-100.png) | Shows & Events at 390 wide, 100% zoom, full page |
| [shows-390-100-top.png](../state/zoom-reflow-2026-12-20/shows-390-100-top.png) | Shows & Events at 390 wide, 100% zoom, top of viewport |
| [shows-390-200.png](../state/zoom-reflow-2026-12-20/shows-390-200.png) | Shows at 200%, full page; fixed header/nav, Species, actions and entry buttons |
| [shows-390-200-top.png](../state/zoom-reflow-2026-12-20/shows-390-200-top.png) | Shows at 200%, top of viewport |
| [shows-390-400.png](../state/zoom-reflow-2026-12-20/shows-390-400.png) | Shows at 400%, full page; wrapped entry buttons and fixed frame |
| [shows-390-400-top.png](../state/zoom-reflow-2026-12-20/shows-390-400-top.png) | Shows at 400%, top of viewport |

### Reports screen

Route `/?route=reports`, `Reports` for Rabbit, sample herd (`Rabbit Only · 28 reports · Unit: Pounds & Oz`), audit build with module override for Reports. The header/nav and 28 report-list rows from earlier jobs remain fixed. This job adds `rpt-f` to the filter strip in `src/components/ReportsScreen.tsx`; inside the existing `max-width: 24rem` block, `.rpt-f > *` sets `flex: 1 1 100%; min-width: 0`, so the filter blocks stack one per row at 200% and 400% and every select/date box stays inside the viewport. The shared `Species` select is fixed by `.ass`.

| Zoom | Control | Box | What is true now |
| --- | --- | --- | --- |
| 100% | All Reports controls | unchanged | 390 px layout unchanged. |
| 200% | `Species` select (`Rabbit`) | 161 × 44 | fixed via `.ass`; fully readable. |
| 200% | `Sex & Age Filter` select | 145 × 44 at x=25–170 | box fits inside viewport and card; selected text `All (Male & Female)` is 144 px in 119 px content, so native selected text is still cut; left per rule 3 (cannot fit at 400% without shortening copy). |
| 200% | `Category` select | 145 × 44 | box fits; `All` reads. |
| 200% | `From Date` input | 145 × 44 | box fits inside viewport; `mm/dd/yyyy` reads at 200%. |
| 200% | `To Date` input | 145 × 44 | box fits inside viewport; `mm/dd/yyyy` reads at 200%. |
| 200% | Catalog search box (`Filter Rabbit reports...`) | 145 × 44 at x=25–170, content 99 | box fits; placeholder is 165 px in 99 px content and is still cut (`Filter Rab`); left unchanged because the full placeholder cannot fit without shortening copy. |
| 200% | 28 report list rows, header, bottom nav | earlier fixes | unchanged; rows and nav fit and read, no control covered at scroll top. |
| 400% | `Species` select (`Rabbit`) | 64 × 44 | fixed via `.ass`; readable at 10px CSS. |
| 400% | `Sex & Age Filter` select | 48 × 44 at x=25–73 | box fits inside viewport/card; selected text is 144 px in 22 px content, cut; left per rule 3. |
| 400% | `Category` select | 48 × 44 at x=25–73 | box fits; selected `All` is 19 px in 22 px content, still tight beside the native arrow; no copy changed. |
| 400% | `From Date` and `To Date` inputs | 48 × 44 at x=25–73 | boxes fit inside viewport/card; native date text/placeholder cannot show a full date in 26 px content; left per rule 3 (cannot fit at 400% without changing the control/copy). |
| 400% | Catalog search box | 48 × 44 at x=25–73, content 2 | box fits; only the search icon/2 px content can show; placeholder 165 px cannot fit at 400% without shorter copy; left unchanged. |
| 400% | 28 report list rows, header, bottom nav | earlier fixes | unchanged; rows wrap, nav in flow, no control covered at scroll top. |

At 200% and 400% the page scroll widths are 195 and 98; page heights are 6196 and 10475 px.

**Reports reflows cleanly?** For control boxes, yes: every filter select, date input and search box fits inside the 195 px and 98 px viewport and keeps a 44 × 44 px minimum; the header, report rows and bottom nav also fit. Native text is still constrained by copy length on the `Sex & Age Filter` select, the 400% category/date controls and the search placeholder; those are recorded limitations left without shortening labels or copy, per rule 3.

Screenshots for this screen (updated after the seventh job):

| File | What it shows |
| --- | --- |
| [reports-390-100.png](../state/zoom-reflow-2026-12-20/reports-390-100.png) | Reports at 390 wide, 100% zoom, full page |
| [reports-390-100-top.png](../state/zoom-reflow-2026-12-20/reports-390-100-top.png) | Reports at 390 wide, 100% zoom, top of viewport |
| [reports-390-200.png](../state/zoom-reflow-2026-12-20/reports-390-200.png) | Reports at 200%, full page; stacked filter card and wrapped rows |
| [reports-390-200-top.png](../state/zoom-reflow-2026-12-20/reports-390-200-top.png) | Reports at 200%, top of viewport |
| [reports-390-400.png](../state/zoom-reflow-2026-12-20/reports-390-400.png) | Reports at 400%, full page; each filter box inside the viewport |
| [reports-390-400-top.png](../state/zoom-reflow-2026-12-20/reports-390-400-top.png) | Reports at 400%, top of viewport |

### Add animal form

Route `/herd/` → `Add Rabbit` → `Keep both` in the sample-data dialog. The dialog container/touch rules from the earlier fix remain unchanged this job. Recheck at 200% and 400%: 0 control boxes pass the viewport edges or fall under 44 × 44 px; the birth-date/day inputs and `Choose a birth date` button wrap inside the card; `Cancel` and `Save Rabbit` sit below the form in flow. Native select text limits stay: `Sire (Buck)` and `Dam (Doe)` selected text is cut at 200% and 400%, and `Herd Status` can cut at 400%; text was not shrunk, as agreed. Screenshots remain the 12 files in `docs/agent/state/add-animal-zoom-fix-2026-12-20/` (`add-animal-390-100.png`, `-100-details.png`, `-100-parents.png`, `-100-bottom.png`, and the same four at 200 and 400).

## PART 2 — FOR AI / DEVELOPERS

### Bytes and tests

- **CSS additions:** `.ass` (shared Species switcher), `.rpt-f` (Reports filter strip), `.pbtn`/`.ped-k` (Pedigree page-card controls), `.shw-e` (Shows entry buttons).
- **Bytes paid inside the job:** after merging newer `origin/main` `fa43472a9` and `cc6ec31d0`, the merged dev-preview tree (base `/A3-5/`) is `5,075,956 B` of `5,075,968 B`, leaving `12 B`; the keeper tree (base `/`) is `4,714,967 B` of `4,750,336 B`, leaving `35,369 B`. The job's CSS/JS growth is paid inside this job, and the merge overage was cleared without moving the ceiling. No existing selector was removed; the freed bytes come from merging the duplicate `@media (max-width: 24rem)` and `@media (max-width: 12rem)` blocks, removing the duplicate `flex-basis: 15rem` declaration from `.flex-wrap > div.flex-1.min-w-0`, and trimming the new rules: `.ass` uniform 0.25rem padding, `.ass select` zero padding, shared `.pbtn`/`.ped-k`/`.shw-e` `overflow-wrap`/zero padding, and dropped redundant `gap`, `width`, `justify-content`, `white-space` and `max-width` declarations. No ceiling or budget file changed.
- **Red-first tests:** added at 195 px and 98 px in `src/components/__tests__/activeSpeciesSwitcher.render.test.tsx`, `reportsJournalBench.render.test.tsx`, `pedigreeExplorer.render.test.tsx` and `showsScreen.render.test.tsx`; all four files failed before the CSS/JSX fix (8 failing assertions across 4 files) and passed after (74 tests passed). `npx tsc --noEmit` passed; focused tests, `verify:gates`, `verify:bundle-budget` both directions, `verify:wire` and `verify:landing-tree` are run before landing.

### What this look could not check / out of scope

- **A real phone or real browser zoom menu.** 200% and 400% are emulated by shrinking the CSS viewport with touch emulation on; real font fallback rendering was not checked.
- **Keeper build for Shows and Reports.** Those modules are hidden in the keeper build (`shows` and `reports` hidden), so the audit build is the one that shows them.
- **Native select/date/search text limits.** The long selected values on Pedigree's subject select, Reports' `Sex & Age Filter` select (and tight 400% category/date controls), the catalog search placeholder, and Add animal's `Sire (Buck)`/`Dam (Doe)`/`Herd Status` selects cannot show their full copy at 400% (and some at 200%) without shortening labels or changing the control; they are recorded and left, as rule 3 requires. Boxes themselves fit and keep 44 × 44 px minimums.
- **Out of scope this job:** the Reports mobile preview state and the Show editor modal were not part of the finding page's current rows and were not changed; other app screens beyond this finding page that own selects, date inputs, search boxes or card buttons were not walked or changed in this job.
