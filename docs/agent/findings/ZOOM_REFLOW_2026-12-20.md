SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Zoom reflow look, 2026-12-20: Pedigree, Add animal, Shows and Reports at 200% and 400%

**Last-Edited Timestamp:** 2026-12-21
**Job:** eighth job on the Reports mobile preview state and the Show editor modal at 390 wide and 200% / 400% browser zoom. The seventh job covered `Species` and filter selects, date inputs, search boxes and page-card controls; earlier jobs fixed the app header and bottom nav, ancestor cards, report list rows, the Add animal dialog container and show card actions.
**Base:** fresh `origin/main` `cfb47a2ec` (fetched from `AskKim/A3-5`; branch `freebuff/bef8eb512895b3440fb924a3`), which still carried the seventh job's dev-preview precache `5,075,956 B` of `5,075,968 B` (base `/A3-5/`), leaving `12 B` headroom. After merging newer `origin/main` `da26afe1b` (domain refactor, docs archive tidy) and regenerating, the eighth job's tree is measured at dev-preview precache `5,075,951 B` of `5,075,968 B` (base `/A3-5/`), leaving `17 B` headroom (its own branch before the merge measured `5,075,957 B`, so its CSS/JS net was +1 B against the fresh base and its removed selectors paid the growth); the keeper direction (base `/`) is `4,714,973 B` of `4,750,336 B`, leaving `35,363 B` headroom. No ceiling, budget file, prompt, scorecard or deploy file changed.
**Build walked:** `npm run build:audit` from this tree (`dist/` base `/`), with Shows and Reports enabled through the browser-local override `pedigree.dev.moduleStatusOverrides.v1` because the keeper build hides those two modules (`src/app/moduleHiderIds.ts`).

## PART 1 — FOR HUMANS

The eighth job walked Reports mobile preview (Rabbit Roster Report and Breed With Compatibility Report) and the Show editor modal (Add Show and Edit Show with entered animals and results) at 100%, 200% and 400% in the browser. Earlier screens remain as recorded below. At 200% the page has 195 CSS pixels to lay out in; at 400% it has 98 CSS pixels.

### Screenshots and counts at a glance

| Screen | Screenshots | Clipped boxes / text limits at 200% | Clipped boxes / text limits at 400% | Pushes the page sideways? |
| --- | --- | --- | --- | --- |
| Pedigree | 6 updated in `docs/agent/state/zoom-reflow-2026-12-20/`: `pedigree-390-100.png`, `pedigree-390-100-top.png`, `pedigree-390-200.png`, `pedigree-390-200-top.png`, `pedigree-390-400.png`, `pedigree-390-400-top.png` | 0 offscreen/under-44 boxes. 1 native select text cut: `Choose a rabbit`; `Species` fixed, page-card buttons and offspring chip fit and read. | 0 offscreen/under-44 boxes. 1 native select text cut: `Choose a rabbit`; `Species`, `Export .HTM / Print PDF`, `Blank Template`, `Expand Known Gen 4+ (8)`, `Expand All Gen 4+`, `Dim Unique` and the offspring chip fixed. | No (`scrollWidth` equals 390 / 195 / 98) |
| Add animal | 14 updated in `docs/agent/state/add-animal-zoom-fix-2026-12-20/`: `add-animal-390-{100,200,400}.png`, the `-{details,parents,bottom}` views, and 400% `-{fields,notes}` | 0 clipped boxes; 24 visible controls all at least 44 × 44 px, 0 under 44. `Sire (Buck)` and `Dam (Doe)` native selected text still cut. | 0 clipped boxes; 24 visible controls (34 with optional details open) all at least 44 × 44 px, 0 under 44; birth-date inputs fit. `Herd Status`, `Sire (Buck)` and `Dam (Doe)` native selected text still cut. | No (`scrollWidth` equals 390 / 195 / 98) |
| Shows | 6 updated in `docs/agent/state/zoom-reflow-2026-12-20/`: `shows-390-100.png`, `shows-390-100-top.png`, `shows-390-200.png`, `shows-390-200-top.png`, `shows-390-400.png`, `shows-390-400-top.png` | 0 remaining on the list screen: header/nav, `Species`, `Add Show`, show action buttons and all 5 entry buttons fit and read. | 0 remaining on the list screen: header/nav, `Species`, `Add Show`, show action buttons and all 5 entry buttons fit and read; entry buttons wrap to 44 × 100/132 px. | No (`scrollWidth` equals 390 / 195 / 98) |
| Reports | 6 updated in `docs/agent/state/zoom-reflow-2026-12-20/`: `reports-390-100.png`, `reports-390-100-top.png`, `reports-390-200.png`, `reports-390-200-top.png`, `reports-390-400.png`, `reports-390-400-top.png` | 0 offscreen/under-44 boxes. 1 native select text cut: `Sex & Age Filter`; `Species`, category/date boxes and search box fit; catalog search placeholder still cut. | 0 offscreen/under-44 boxes. 1 native select text cut: `Sex & Age Filter`; `Species`, category/date/search boxes fit; category/date/search native text still cut. | No (`scrollWidth` equals 390 / 195 / 98) |
| Reports mobile preview (Roster and Breed With) | 4 added in `docs/agent/state/zoom-reflow-2026-12-20/`: `reports-preview-390-{100,200,400}.png`, `reports-breed-390-400.png` | 0 clipped boxes; preview section `scrollWidth` 169 = client 169. Search placeholder and the Breed With select option text are still cut (copy limits); table scrolls sideways inside its own region (169 of 976 px). | 0 clipped boxes; preview section `scrollWidth` 72 = client 72; back/export buttons wrap (56 × 78 / 56 × 88 / 56 × 86 px). Search placeholder, Breed With option text, summary metric labels and long words are cut/wrapped at the 98 px width (copy limits); table scrolls sideways inside its own region (72 of 976 px). | No (`scrollWidth` equals 390 / 195 / 98) |
| Show editor modal (Add and Edit with results) | 6 added in `docs/agent/state/zoom-reflow-2026-12-20/`: `shows-editor-390-{100,200,400}.png`, `shows-edit-390-{100,200,400}.png` | 0 clipped boxes; form 374 × 776.5, internal scroll body 538.5 px, header 137, footer 73/125 (unchanged). | 0 clipped boxes; whole form scrolls in the overlay (Add 179 × 1094; Edit 179 × 2911); fields 161 × 44; footer buttons wrap; long placeholders/text inputs cut (copy limits). | No (`scrollWidth` equals 390 / 195 / 98) |
| Show editor modal at 400% | same 6 | — | — | 0 clipped boxes; whole form scrolls in the overlay (Add 82 × 1630; Edit 82 × 4369); fields 64 × 44; results 3-column grid stacked to one column; footer buttons wrap inside 64 px; native select/date/placeholder copy still cut. | No (`scrollWidth` equals 98) |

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

**Shows reflows cleanly?** Yes for the list screen controls: 0 clipped boxes and 0 cut control labels at 200% and 400%; every control box is inside the viewport with a 44 × 44 px minimum. (The Show editor modal is covered in its own section below.)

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

### Reports mobile preview state

Route `/?route=reports`, Rabbit Roster Report and Breed With Compatibility Report, sample herd. This job adds `rpt-b` (back bar), `rpt-k` (back button), `rpt-p` (preview header), `rpt-x` (export group), `rpt-c` (controls row), `rpt-g` (Breed With focus row) and `rpt-s` (row search wrapper) in `src/components/ReportsScreen.tsx`; inside the existing `max-width: 24rem` block, `.rpt-b` wraps and tightens padding, `.rpt-k` wraps and allows anywhere breaks, `.rpt-p h2, .rpt-p p` allow anywhere breaks, `.rpt-x > button` takes `flex: 1 1 100%` and wraps, `.rpt-g` wraps and clears `min-width: 0`, `.rpt-g select` takes `flex: 1 1 100%`, and `.rpt-s input` tightens horizontal padding. The `whitespace-nowrap` class was removed from the back button and the `Focus Animal:` label. At 390 px none of these rules apply, so 100% is unchanged. The filter strip above the preview remains fixed by the seventh job's `.rpt-f`.

| Zoom | Control | Box | What is true now |
| --- | --- | --- | --- |
| 100% | All Reports preview controls | unchanged | back 145 × 44, exports 139 × 44 and 146 × 44, search 332 × 44, Breed With select 245 × 44; same as before this job. |
| 200% | `All Rabbit Reports` back button | 133 × 44 at x=21–154 | fits on one line; no clipping. |
| 200% | `Download CSV` / `Print / Save PDF` | 153 × 44 each at x=21–174 | boxes fit header; labels read. |
| 200% | Table search | 153 × 44 at x=21–174, content 123 | box fits; placeholder 203 px is cut (`Search rows in`); copy limit, left unchanged. |
| 200% | Breed With `Focus Animal:` select | 153 × 44 at x=21–174, content 131 | box fits under a stacked label; selected option copy is 197 px and cut; copy limit, left unchanged. |
| 200% | Preview section and table region | section 171 wide, scrollWidth 169 = client 169; table region 169 wide, scrollWidth 976, `overflow-x: auto` | no page sideways scroll; table scrolls inside its own region; 0 clipped control boxes. |
| 400% | `All Rabbit Reports` back button | 56 × 78 at x=21–77, scrollWidth 54 = client 54 | wraps to 3 lines; no clipped text; label unchanged. |
| 400% | `Download CSV` | 56 × 88 at x=21–77 | wraps icon and text; no clipped text; label unchanged. |
| 400% | `Print / Save PDF` | 56 × 86 at x=21–77 | wraps icon and text; no clipped text; label unchanged. |
| 400% | Table search | 56 × 44 at x=21–77, content 26 | box fits; only the first part of the 203 px placeholder can show; copy limit, left unchanged. |
| 400% | Breed With `Focus Animal:` select | 56 × 44 at x=21–77, content 34 | box fits; select shows `All` + arrow; the 197 px option copy cannot fit at 400% without shortening copy; left per rule 3. |
| 400% | Preview section and table region | section 74 wide, scrollWidth 72 = client 72; table region 72 wide, scrollWidth 976, `overflow-x: auto` | no page sideways scroll; table scrolls inside its own region; 0 clipped control boxes. |
| 400% | Preview title, description, summary metrics | text wraps/truncates at 56 px content | `overflow-wrap: anywhere` prevents title/description overflow; existing summary `truncate` still trims labels; not controls, left unchanged. |

At 200% and 400% the preview page scroll widths stay 195 and 98 (page heights 1659 and about 2170–2400 px depending on report). **Reports mobile preview reflows cleanly?** Yes for controls: all back/export/search/Breed With select boxes fit inside 195 and 98 along with a 44 × 44 px minimum; no control text is clipped. Search placeholder, Breed With option text, native table columns and summary labels remain copy-width limits.

Screenshots for this state:

| File | What it shows |
| --- | --- |
| [reports-preview-390-100.png](../state/zoom-reflow-2026-12-20/reports-preview-390-100.png) | Roster preview at 390 wide, 100% (unchanged) |
| [reports-preview-390-200.png](../state/zoom-reflow-2026-12-20/reports-preview-390-200.png) | Roster preview at 200%; wrapped back bar, full-width export buttons and controls |
| [reports-preview-390-400.png](../state/zoom-reflow-2026-12-20/reports-preview-390-400.png) | Roster preview at 400%; back/export buttons wrapped, search and table region inside 98 px |
| [reports-breed-390-400.png](../state/zoom-reflow-2026-12-20/reports-breed-390-400.png) | Breed With preview at 400%; stacked `Focus Animal:` row and wrapped header/exports |

### Show editor modal

Route `/?route=shows` → `Add Show` and → `Results` on a sample show with entered animals. The modal now reuses the Add animal dialog container classes: `aad-ov` on `DialogShell`, `aad-p aad-f` on the form, `aad-h`/`aad-t` in `SpeciesShowEditorHeader`, `aad-b` on `DialogScrollBody` and `aad-foot` + `data-dialog-footer` on `SpeciesShowFooter`. At `max-width: 24rem` the existing `.aad-*` rules make the overlay scroll the whole sheet, let the header wrap, keep inputs inside the panel (`.aad-p input, .aad-p select, .aad-p textarea`), and let footer actions wrap. The per-animal results cards get `shw-rc` (0.5rem padding) and `shw-r3` (single-column grid) so the 3-column Legs/Points/Cert grid stacks instead of overlapping. The footer's Cancel/Save group uses Tailwind `flex-wrap`. At 390 px none of these media rules apply, so 100% is unchanged.

| Zoom / state | Control or container | Box | What is true now |
| --- | --- | --- | --- |
| 100% Add/Edit | form, header, body, footer, close, actions | form 374 × 776.5 at y=33.8–810.2; header 137; internal scroll body 538.5 (Add) / 486.5 (Edit) `overflow-y: auto`; footer 73/125 | unchanged: still the original sheet cap with internal body scroll; all controls inside viewport. |
| 200% Add | form + overlay | form 179 × 1094 at x=8–187, y=8–1102; overlay `scrollHeight` 1110 vs client 422; body overflow visible 177 × 702 | whole sheet scrolls in overlay instead of a 40 px inner slot; footer follows body; no "More below" cut-off. |
| 200% Add | close button | 44 × 44 at x=17–61, y=213–257 | inside header and viewport. |
| 200% Add | show fields (`Show Name`, `Location`, `Sanctioning Body`, `Event Date`, `Entry Deadline`, `Notes`) | 161 × 44 each at x=17–178 | boxes fit; `ARBA` 41 px in 135 px content reads; long placeholders/notes copy cut (e.g. 303 px show name hint), copy limits left unchanged. |
| 200% Add | `Cancel` / `Save Show` | 74 × 44 at x=17–91; 96 × 44 at x=17–113 | footer stacks/wraps inside 177 px; readable, no clipping. |
| 200% Edit | form, header, body, footer | form 179 × 2911 at x=8–187; header 177 × 261; body visible 177 × 2425; footer 177 × 223; overlay scrollHeight 2927 vs 422 | whole editor and results list scroll as one body. |
| 200% Edit | results row controls | `Remove from Show` 102 × 44; class placement/judge inputs 143 × 44; awards 44 × 44; legs/points/cert 143 × 44; remarks 143 × 56.7; footer `Entry Form` 108 × 44, `Remark Cards` 126 × 44, `Cancel` 74 × 44, `Save Show & Results` 151 × 44 | all inside viewport; results grid stacked to one column; long placeholders cut by copy width only. |
| 400% Add | form + overlay | form 82 × 1630 at x=8–90, y=8–1638; overlay scrollHeight 1646 vs client 211; header 80 × 589; body visible 80 × 910; footer 80 × 129 | whole sheet scrolls in overlay; header title wraps; no inner 40 px slot. |
| 400% Add | close button | 44 × 44 at x=17–61, y=541–585 | inside viewport and header. |
| 400% Add | show fields | 64 × 44 each at x=17–81 | boxes fit; selected `ARBA` 41 px in 38 px content is cut; date inputs and 303/399 px placeholders show only the front; native copy limits, left per rule 3. |
| 400% Add | `Cancel` / `Save Show` | 53.2 × 44 at x=17–70.2; 64 × 44 at x=17–81 | wrapped inside footer; no clipped labels. |
| 400% Edit | form, header, body, footer | form 82 × 4369 at x=8–90; header 80 × 533; body visible 80 × 3551; footer 80 × 283; overlay scrollHeight 4369 vs 211 | all results rows in flow; overlay scrolls everything. |
| 400% Edit | results row controls | `Remove from Show` 46 × 58.6; class placement/judge inputs 46 × 44; awards 44 × 44; legs/points/cert 46 × 44; remarks 46 × 56.7; footer `Entry Form` 64 × 66, `Remark Cards` 64 × 66, `Cancel` 53.2 × 44, `Save Show & Results` 64 × 60 | boxes fit inside viewport; results cards keep 46 px inner controls; labels wrap; placeholders and native text are cut by copy width at 98 px. |
| 400% Edit | results 3-column grid | `.shw-r3` single column | Legs/Points/Cert each get their own row (46 px wide) instead of overlapping 44 px boxes; 0 offscreen boxes. |
| 200% / 400% | checkboxes in show string list | native 13 × 13 dot inside labels | box not resized (existing pattern); wrapping labels keep the touch target and names ellipsize with existing `truncate`; not changed. |

At 200% and 400% the modal overlay scroll widths equal 195 / 98 (form 179 / 82 inside 8 px padding), so the dialog never pushes the page sideways. **Show editor modal reflows cleanly?** Yes for control boxes: 0 offscreen or under-44 control boxes at 200% and 400% in both Add and Edit states; all buttons keep at least 44 × 44 px and the whole form scrolls as one body. Native select/date/input copy and long placeholders still cut at 400% (and some at 200%) without shortening copy; the show-string checkbox names keep their existing ellipsis.

Screenshots for this modal:

| File | What it shows |
| --- | --- |
| [shows-editor-390-100.png](../state/zoom-reflow-2026-12-20/shows-editor-390-100.png) | Add Show editor at 390 wide, 100% (unchanged sheet with inner scroll body) |
| [shows-editor-390-200.png](../state/zoom-reflow-2026-12-20/shows-editor-390-200.png) | Add Show editor at 200%; whole sheet in overlay, stacked header and wrapped footer |
| [shows-editor-390-400.png](../state/zoom-reflow-2026-12-20/shows-editor-390-400.png) | Add Show editor at 400%; all fields/controls inside 98 px, footer stacked |
| [shows-edit-390-100.png](../state/zoom-reflow-2026-12-20/shows-edit-390-100.png) | Edit Show & Results at 390 wide, 100% (unchanged) |
| [shows-edit-390-200.png](../state/zoom-reflow-2026-12-20/shows-edit-390-200.png) | Edit Show & Results at 200%; results grid stacked, footer actions wrapped |
| [shows-edit-390-400.png](../state/zoom-reflow-2026-12-20/shows-edit-390-400.png) | Edit Show & Results at 400%; results cards and footer in flow inside 98 px |

### Add animal form

Route `/herd/` → `Add Rabbit` → `Keep both` in the sample-data dialog. The earlier container fix stays: `.aad-ov`/`.aad-p` remove the 90vh sheet cap and inner 48 px slot at narrow or short viewports, so the overlay scrolls the whole dialog as a page body. This run adds the `ap` class on the Add animal panel only (so the Show editor that shares `.aad-p` is unchanged) and folds the nested-panel padding into the existing `max-width: 12rem` rule: `.ap section` and `.ap details > div` use `padding: 0.25rem` (4px), so nested cards keep 44 px-wide controls inside the 98 px viewport. Main's high-zoom rules already keep touch controls at 44 px (`hover: none`) and set `min-height: 44px` at `max-width: 12rem`; native checkbox dots keep their wrapping 44 px `label` target. The 100% layout is unchanged and this job did not shrink text.

Re-walked on merged `origin/main` `d472e5ab3` (keeper build base `/`, Cloud Chromium, CDP `Emulation.setDeviceMetricsOverride` with touch on):

| Zoom | Panel / body / footer | Controls | `Cancel` / `Save Rabbit` |
| --- | --- | --- | --- |
| 100% | panel 374 × 759.6; inner scroll body 581.6 `overflow-y: auto`; footer 372 × 77 | unchanged 100% layout | 74.5 × 44 / 109 × 44, both visible |
| 200% (195 CSS wide) | panel 179 × 1777.5 at x=8; body visible 177 × 1545.5 `overflow: visible`, footer 177 × 133 below the form | 24 visible controls, 0 clipped, 0 under 44 × 44; with both optional details open 34 controls, 0 clipped, 0 under 44; `scrollWidth` 195 | 71.2 × 44 / 103.3 × 44, both reachable at the bottom |
| 400% (98 CSS wide) | panel 82 × 2601.1 at x=8; body visible 80 × 2245.8 `overflow: visible`, footer 80 × 134.3 below the form | 24 visible controls, 0 clipped, 0 under 44 × 44; with both optional details open 34 controls, 0 clipped, 0 under 44 (notes textarea 54 wide); `scrollWidth` 98 | 64 × 44 / 64 × 45.3, both reachable at the bottom |

Native select text limits stay: `Sire (Buck)` and `Dam (Doe)` selected text is cut at 200% and 400%, and `Herd Status` can cut at 400%; this job did not shrink text, as agreed. The 14 screenshots in `docs/agent/state/add-animal-zoom-fix-2026-12-20/` were refreshed: `add-animal-390-{100,200,400}.png`, `-{details,parents,bottom}` at each zoom, plus `add-animal-390-400-fields.png` and `add-animal-390-400-notes.png`.

## PART 2 — FOR AI / DEVELOPERS

### Bytes and tests

- **CSS additions (eighth job):** `.rpt-b`, `.rpt-k`, `.rpt-p`, `.rpt-x`, `.rpt-c`, `.rpt-g`, `.rpt-s` for the Reports mobile preview; `.shw-rc`, `.shw-r3` for Show results cards; shared `.aad-ov`/`.aad-p`/`.aad-h`/`.aad-t`/`.aad-f`/`.aad-b`/`.aad-foot` reused by the Show editor; new `.aad-p .aad-h` flex-wrap and `.aad-p input, .aad-p select, .aad-p textarea` containment. The seventh job's `.ass`, `.rpt-f`, `.pbtn`, `.ped-k` and `.shw-e` remain.
- **Bytes paid inside the job:** the final merged eighth-job tree (base `/A3-5/`) is `5,075,951 B` of `5,075,968 B`, leaving `17 B`; the keeper tree (base `/`) is `4,714,973 B` of `4,750,336 B`, leaving `35,363 B`. The pre-job tree was `5,075,956 B` (12 B headroom); the job branch before merging `da26afe1b` measured `5,075,957 B` (+1 B after trims), and the merged main refactor brought the final tree to `5,075,951 B`. No ceiling or budget file changed. Freed bytes come from redundant/duplicate CSS selectors removed from `src/index.css`: duplicate custom `.font-display` and `.tabular-nums` rules (identical Tailwind utilities remain generated), unused `.scrollbar-hidden` and `.scrollbar-hidden::-webkit-scrollbar`, unused `.kb-sheet-70`, `.kb-sheet-76`, `.kb-sheet-88vh` and `.kb-h-88vh` in the base utilities and `@supports` fallbacks, unused `@supports` fallback `.h-\[92dvh\]`, `.max-h-\[92dvh\]` and `.max-h-\[88dvh\]`, and a merged duplicate `.header-admin-button` rule; plus trimming the new rules (dropped the redundant `white-space` declaration, wrapper `.rpt-s` rule, media-scoped header wrap and compact selector lists).
- **Red-first tests:** added at 195 px and 98 px in `src/components/__tests__/reportsJournalBench.render.test.tsx` (Roster preview controls and Breed With focus row) and `src/components/__tests__/showsScreen.render.test.tsx` (whole-sheet scroll and results/footer stacking); 8 tests failed before the fix (4 in Reports, 4 in Shows) and all 8 focused tests passed after. `npx tsc --noEmit` passed; `verify:gates`, `verify:bundle-budget` both directions, `verify:wire` and `verify:landing-tree` are run before landing.

### What this look could not check / out of scope

- **A real phone or real browser zoom menu.** 200% and 400% are emulated by shrinking the CSS viewport with touch emulation on; real font fallback rendering was not checked.
- **Keeper build for Shows and Reports.** Those modules are hidden in the keeper build (`shows` and `reports` hidden), so the audit build is the one that shows them.
- **Native select/date/search text limits.** The long selected values on Pedigree's subject select, Reports' `Sex & Age Filter` select (and tight 400% category/date controls), the catalog search placeholder, and Add animal's `Sire (Buck)`/`Dam (Doe)`/`Herd Status` selects cannot show their full copy at 400% (and some at 200%) without shortening labels or changing the control; they are recorded and left, as rule 3 requires. Boxes themselves fit and keep 44 × 44 px minimums.
- **Reports mobile preview text limits:** the table search placeholder (203 px) and Breed With selected option copy (197 px) cannot show at 200%/400%; the preview title/description wrap anywhere at 400%; summary metric labels keep existing `truncate`; the report table keeps its own horizontal scroll (976 px) inside the 169/72 px region; these are copy/data display limits, not control boxes, and were left.
- **Show editor modal text limits:** at 400% native select/date/input text and long placeholders cannot show in 64 × 44 px boxes (Sanctioning `ARBA` 41 px in 38 px content; Event Date/Deadline, show name/location/notes hints, results placeholders and judge remarks); the show-string checkbox names keep their existing `truncate` ellipsis; labels/title wrap anywhere at 400%. Boxes fit and keep 44 × 44 px minimums; copy was not shortened.
- **Add animal scope:** re-walked and fixed through the `ap` class on the Add animal panel only; the Show editor that shares `.aad-p` was not changed. Native select text still cuts at 200%/400% without copy changes.
- **Out of scope this job:** other app screens beyond this finding page that own selects, date inputs, search boxes or card buttons were not walked or changed in this job.
