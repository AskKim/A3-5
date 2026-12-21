SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Zoom control walk, 2026-12-21: per-control check at 200% and 400%

**Last-Edited Timestamp:** 2026-12-21
**Job:** read-only per-control zoom walk for the leftover part of `ZOOM-REFLOW-200-400-1` from `AskKim/staging` `plans/pretag-waiver-2026-12-21.md`. No app code, copy, test, gate, ceiling, prompt or deploy file changed.
**Base:** fresh `origin/main` `7178641c5` from `AskKim/A3-5`. Bea named tip `63f8bbbb64`; `origin/main` had moved on when this run fetched it at 2026-12-21 07:05 UTC (01:05 CST).
**Build walked:** the local `vite` dev server from this tree (repo `7178641c5`, page `7178641c`), served to the cloud browser through the chat preview host, seeded once with the built-in sample herd (`327 records across 1 species`).

## PART 1 — FOR HUMANS

This walk checked every pressable control on the named surfaces, one by one, at two screen widths and two zoom levels: phone width (390 px) at 200% and 400%, and desktop width (1280 px) at 200% and 400%. Browser zoom shrinks the CSS viewport: at 390 px, 200% gives 195 CSS px and 400% gives 98 CSS px; at 1280 px, 200% gives 640 CSS px and 400% gives 320 CSS px.

A control passed when its box stayed inside the viewport, no hidden container cut it, no other element covered it, and its label was readable. All 195 controls measured had a label. Some controls passed at every setting; those show as `Pass` in the full tables in Part 2.

### Counts at a glance

| Surface | 390 px, 200% | 390 px, 400% | 1280 px, 200% | 1280 px, 400% |
| --- | --- | --- | --- | --- |
| Top bar | 0 / 2 clipped | 0 / 2 clipped | 0 / 3 clipped | 0 / 2 clipped |
| Bottom navigation | 0 / 5 clipped | 0 / 5 clipped | 0 / 5 clipped | 0 / 5 clipped |
| Home hub | 0 / 16 clipped | 5 / 16 clipped | 0 / 16 clipped | 0 / 16 clipped |
| Species hub (`/dashboard/`) | 1 / 52 clipped | 12 / 52 clipped | 0 / 57 clipped | 0 / 57 clipped |
| Tasks | 1 / 30 clipped | 3 / 30 clipped | 0 / 30 clipped | 0 / 30 clipped |
| Pedigree toolbar | 2 / 14 clipped | 2 / 14 clipped | 0 / 18 clipped | 1 / 14 clipped |
| Add Rabbit dialog | 6 / 23 clipped | 7 / 23 clipped | 3 / 23 clipped | 3 / 23 clipped |
| Sample-data question dialog | 0 / 2 clipped | 0 / 2 clipped | 0 / 2 clipped | 0 / 2 clipped |
| Birth certificate preview dialog | 2 / 11 clipped | 11 / 11 clipped | 1 / 11 clipped | 3 / 11 clipped |
| Print preview dialog | 1 / 10 clipped | 10 / 10 clipped | 5 / 25 clipped | 2 / 10 clipped |
| **All surfaces** | **13 / 165 clipped** | **50 / 165 clipped** | **9 / 190 clipped** | **9 / 170 clipped** |

In total, 195 controls were checked across the four settings (690 control checks). 81 checks were clipped, across 55 distinct controls. That count includes controls whose placeholder or selected option text is cut inside an otherwise fitting box; the sentences mark those as text cuts.

### What stays clean

- **Top bar:** the brand link, `Settings` and `Keyboard shortcuts help` fit and stay labelled at all settings.
- **Bottom navigation:** all five items (`All Species`, `Dashboard`, `Herd`, `Breeding Record`, `Pedigree`) fit at all settings; no item clips and none covers content.
- **Sample-data question dialog:** both buttons (`Remove 327 sample records, then add`, `Keep both`) pass at all settings.
- **Pedigree toolbar buttons:** the six generation buttons (`3 Gen` to `8 Gen`), `Export .HTM / Print PDF`, `Blank Template`, `Expand Known Gen 4+ (8)`, `Expand All Gen 4+`, `Dim Unique` and `ARBA Reg` pass at 390 px and 400% now. The zoom controls (`Fit`, `Zoom out pedigree`, `100%`, `Zoom in pedigree`) appear only at 1280 px and 200% and pass there.
- **Every other control** not named in the sentences below shows as `Pass` in its table.

### Clipped controls, one sentence each

Each sentence names the control, the width and zoom where it fails, and what goes wrong. A text cut means the box fits but the hint or selected value inside it is cut.

**Home hub**

- `Open All species Memo Pad`: at 390 px and 400% the 101 px button reaches 113 px on a 98 px page, so its right side is cut.
- `Open Hub`: at 390 px and 400% the 90 px button sits at 41 to 131 px and its right side is cut by its card.
- `View Breeding Record`: at 390 px and 400% the 138 px button sits at 54 to 192 px, so its right side is cut and partly covered.
- `Open Memo Pad`: at 390 px and 400% the 106 px button sits at 52 to 158 px, so its right side is cut and partly covered.
- `Close Rabbit memo reminder`: at 390 px and 400% the 28 px close button sits at 162 to 190 px, outside the 98 px page, so it is cut and cannot be reached.

**Species hub**

- `Species` select: at 390 px and 200% the selected word `Rabbit` is cut inside the 75 px box; at 390 px and 400% the 26 px box reaches 117 px on a 98 px page and shows only the arrow.
- Copy link button for `Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover`: at 390 px and 400% the 36 px button sits at 79 to 115 px and is cut by the task row on the 98 px page.
- Delete button for `Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover`: at 390 px and 400% the 36 px button sits at 117 to 153 px, off the 98 px page and cut.
- Copy link button for `Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)`: at 390 px and 400% the 36 px button sits at 79 to 115 px and is cut by the task row on the 98 px page.
- Delete button for `Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)`: at 390 px and 400% the 36 px button sits at 117 to 153 px, off the 98 px page and cut.
- Copy link button for `Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)`: at 390 px and 400% the 36 px button sits at 79 to 115 px and is cut by the task row on the 98 px page.
- Delete button for `Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)`: at 390 px and 400% the 36 px button sits at 117 to 153 px, off the 98 px page and cut.
- `Record Weaning`: at 390 px and 400% the 26 px button sits at 75 to 101 px and its right edge is cut on the 98 px page.
- Copy link button for `Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm)`: at 390 px and 400% the 36 px button sits at 79 to 115 px and is cut by the task row on the 98 px page.
- Delete button for `Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm)`: at 390 px and 400% the 36 px button sits at 117 to 153 px, off the 98 px page and cut.
- Copy link button for `Rebreed Readiness Check: Copper Creek Crimson Clover`: at 390 px and 400% the 36 px button sits at 79 to 115 px and is cut by the task row on the 98 px page.
- Delete button for `Rebreed Readiness Check: Copper Creek Crimson Clover`: at 390 px and 400% the 36 px button sits at 117 to 153 px, off the 98 px page and cut.

**Tasks**

- `Species` select: at 390 px and 200% the selected word `Rabbit` is cut inside the 75 px box; at 390 px and 400% the 26 px box reaches 117 px on a 98 px page and shows only the arrow.
- `Back to Rabbit Hub`: at 390 px and 400% the 180 px button sits at 12 to 192 px and is cut and partly covered on the 98 px page.
- `Last` filter select (35 days / 60 days): at 390 px and 400% the 82 px box sits at 51 to 133 px and is cut on the 98 px page; at 390 px and 200% its selected text fits.

**Pedigree toolbar**

- `Species` select: at 390 px and 200% the selected word `Rabbit` is cut inside the 75 px box; at 390 px and 400% the 26 px box reaches 117 px on a 98 px page and shows only the arrow.
- `Choose a rabbit` select: at 390 px and 200% and 400%, and at 1280 px and 400%, the long selected rabbit name is cut inside the subject select; at 1280 px and 200% it fits.

**Add Rabbit dialog**

- `Animal Name`: at 390 px and 200% and 400% the hint `e.g. Copper Creek Ruby Rose` is cut inside the name box (161 px and 64 px wide).
- `ID`: at all four settings the hint `Ear number, e.g. NZR-301` is cut inside the ID box.
- `Variety / Color`: at 390 px and 200% and 400% the hint `e.g. Red` is cut inside the variety box.
- `Weight`: at 390 px and 200%, 390 px and 400%, and 1280 px and 200% the hint `e.g. 10.5 or 10#5 (10 lb 5 oz)` is cut inside the weight box.
- `Sire (Buck)`: at all four settings the selected `Unknown / Foundation Buck` is cut inside the Sire select.
- `Dam (Doe)`: at 390 px and 200%, 390 px and 400%, and 1280 px and 400% the selected `Unknown / Foundation Doe` is cut inside the Dam select.
- `Herd Status`: at 390 px and 400% the selected status is cut inside the 64 px Herd Status select.

**Birth certificate preview dialog**

- `Companion or adopter family name`: the 200 px input passes the right edge at 390 px and 200% and 400%, and its hint text is cut at all four settings; at 1280 px and 400% the preview panel also cuts the input.
- `Optional keepsake welcome note`: the 200 px input passes the right edge at 390 px and 200% and 400%, and its hint text is cut at 390 px and 1280 px at 200%, 390 px at 400% and 1280 px at 400%; at 1280 px and 400% the preview panel also cuts the input.
- `Close preview`: at 390 px and 400% the preview panel cuts the lower part of the button because the wrapped header is taller than the panel.
- `Include Primary Photo (This Export)`: at 390 px and 400% the preview panel cuts the checkbox.
- `Zoom out preview`: at 390 px and 400% the preview panel cuts the button.
- `25%` zoom button: at 390 px and 400% the preview panel cuts the button.
- `Zoom in preview`: at 390 px and 400% the preview panel cuts the button.
- `Share HTML File`: at 390 px and 400% the preview panel cuts the button.
- `Save HTML File`: at 390 px and 400% the preview panel cuts the button.
- `Save PDF`: at 390 px and 400% the preview panel cuts the button.
- `Print`: at 390 px and 400%, and at 1280 px and 400%, the preview panel cuts the button.

**Print preview dialog**

The panel in both preview dialogs has a fixed height and `overflow: hidden`. When its wrapped header, toolbar or footer is taller than the panel, the panel cuts the controls below the edge and a keeper cannot scroll them into view.

- `Style` summary button: at 390 px and 200%, 390 px and 400%, and 1280 px and 400% the preview panel cuts the button; at 1280 px and 400% its lower part is cut.
- `Close preview`: at 390 px and 400% the preview panel cuts the lower part of the button.
- `Include Primary Photo (This Export)`: at 390 px and 400% the preview panel cuts the checkbox.
- `Zoom out preview`: at 390 px and 400% the preview panel cuts the button.
- `25%` zoom button: at 390 px and 400% the preview panel cuts the button.
- `Zoom in preview`: at 390 px and 400% the preview panel cuts the button.
- `Share HTML File`: at 390 px and 400% the preview panel cuts the button.
- `Save HTML File`: at 390 px and 400% the preview panel cuts the button.
- `Save PDF`: at 390 px and 400% the preview panel cuts the button.
- `Print`: at 390 px and 400%, and at 1280 px and 400%, the preview panel cuts the button.
- `Show Weights`: at 1280 px and 200% the preview panel cuts the checkbox.
- `ARBA lbs.oz (10.04)`: at 1280 px and 200% the preview panel cuts the radio button.
- `Upload Farm Logo`: at 1280 px and 200% the preview panel cuts the button.
- `Breeder Signature Footer`: at 1280 px and 200% the preview panel cuts the checkbox.
- `Optional breeder website or contact footer line`: at 1280 px and 200% the preview panel cuts the input, and its hint text is also cut inside the 391 px box.

### What this walk could not check

- **A real browser zoom menu on a real phone or laptop.** 200% and 400% were emulated by shrinking the CSS viewport in Chromium with touch emulation at phone width, the same method as the 2026-12-20 zoom reflow page. Font rendering and real text-size settings on a device were not checked.
- **Controls inside closed `More details` sections of the Add Rabbit dialog.** Those controls are not pressable until the section is opened, so they were skipped; the open dialog's 23 visible controls were checked.
- **The collapsed style options at phone width.** The print preview style panel shows as one summary button at 390 px; its options were checked only where the panel is open (1280 px and 200%).
- **Hidden modules.** Reports and Shows are hidden in this build, so they were not part of this walk.

## PART 2 — FOR AI / DEVELOPERS

### Method

- **Source:** fresh `origin/main` `7178641c5`, zero source edits. The dev server (`npx vite --host 0.0.0.0 --port 3025`) served the app at `https://pv-ea90f3d152c4-agent37-dc2b25ae-b2e5-47d3-a5bc-4059a9e17298.freebuff.site/`; the cloud browser tab ran Chromium.
- **Data:** sample herd loaded once through the 3-step welcome flow (`Explore with a sample herd`, 327 records, Rabbit). The `Species` select, `Tasks`, `Herd`, `Pedigree`, Add Rabbit, the sample question, the Birth Cert preview and the pedigree print preview all ran on that sample herd.
- **Routes and entry points:** Home `/`; species hub `/dashboard/` (opened by `Open Hub`); Tasks `/tasks/` (opened by `Open Tasks`); Add Rabbit on `/herd/` -> `Add Rabbit` -> `Keep both`; pedigree `/pedigree/`; Birth Cert on `/herd/` -> animal row `Cinnamon Hollow Ember` -> `Birth Cert`; print preview on `/pedigree/` -> `Export .HTM / Print PDF`.
- **Zoom emulation:** CDP `Emulation.setDeviceMetricsOverride`. Phone 390 px: 200% -> 195 x 422 CSS px, dsf 2, mobile and touch on, screen 390 x 844; 400% -> 98 x 211 CSS px, dsf 4, screen 392 x 844 (98 x 4 = 392 physical px, same half-pixel rounding as the 2026-12-20 page). Desktop 1280 px: 200% -> 640 x 400 CSS px, dsf 2, screen 1280 x 800; 400% -> 320 x 200 CSS px, dsf 4, screen 1280 x 800.
- **Scopes:** `header` for the top bar; `nav[aria-label="Mobile Bottom Navigation"]` for the bottom navigation; `main` for the hub, Tasks, and pedigree toolbar (filtered to the toolbar controls listed on the page); `[role="dialog"]` for each dialog. Visually hidden skip links, `[hidden]`, `.sr-only`, controls inside a closed `<details>` and display-none controls were skipped.
- **Pass test:** visible (`width` and `height` > 2, not `display:none` / `visibility:hidden` / `pointer-events:none`); box left >= 0 and right <= viewport width; no `overflow: hidden/clip` ancestor cuts the control horizontally or vertically in its own content coordinates (so a panel with `overflow: hidden` and lower `scrollHeight` flags controls outside its box even when `scrollIntoView` can scroll it programmatically); input hint and select selected-option text fit inside the control's content box (select reserve 16 px for a native arrow, 0 for an `appearance: none` control with its own padding); after `scrollIntoView({block: 'center'})`, at least one of the centre, near-top or near-bottom points returns the control, a child or a wrapping label from `document.elementFromPoint`; and an accessible label exists (aria-label, aria-labelledby, associated label, selected option, textContent, title or placeholder). All 195 controls passed the label test.
- **Counts:** 690 control checks across 195 distinct controls (a control is counted at each setting where it is shown); clipped = any failed check. 81 checks failed, across 55 distinct controls. `document.documentElement.scrollWidth` equalled the viewport width at every setting on every screen (no page scrolled sideways).

### Full control tables

#### Top bar

| Control | Width | Zoom | Result |
| --- | --- | --- | --- |
| The Free Pedigree Project | 390 px | 200% | Pass |
| Settings | 390 px | 200% | Pass |
| The Free Pedigree Project | 390 px | 400% | Pass |
| Settings | 390 px | 400% | Pass |
| The Free Pedigree Project | 1280 px | 200% | Pass |
| Keyboard shortcuts help | 1280 px | 200% | Pass |
| Settings | 1280 px | 200% | Pass |
| The Free Pedigree Project | 1280 px | 400% | Pass |
| Settings | 1280 px | 400% | Pass |

#### Bottom navigation

| Control | Width | Zoom | Result |
| --- | --- | --- | --- |
| All Species | 390 px | 200% | Pass |
| Dashboard | 390 px | 200% | Pass |
| Herd | 390 px | 200% | Pass |
| Breeding Record | 390 px | 200% | Pass |
| Pedigree | 390 px | 200% | Pass |
| All Species | 390 px | 400% | Pass |
| Dashboard | 390 px | 400% | Pass |
| Herd | 390 px | 400% | Pass |
| Breeding Record | 390 px | 400% | Pass |
| Pedigree | 390 px | 400% | Pass |
| All Species | 1280 px | 200% | Pass |
| Dashboard | 1280 px | 200% | Pass |
| Herd | 1280 px | 200% | Pass |
| Breeding Record | 1280 px | 200% | Pass |
| Pedigree | 1280 px | 200% | Pass |
| All Species | 1280 px | 400% | Pass |
| Dashboard | 1280 px | 400% | Pass |
| Herd | 1280 px | 400% | Pass |
| Breeding Record | 1280 px | 400% | Pass |
| Pedigree | 1280 px | 400% | Pass |

#### Home hub (`/`)

| Control | Width | Zoom | Result |
| --- | --- | --- | --- |
| Open Rabbit herd | 390 px | 200% | Pass |
| Remove sample data — choose a species or all | 390 px | 200% | Pass |
| Open All species Memo Pad | 390 px | 200% | Pass |
| Hide strip | 390 px | 200% | Pass |
| Week Ahead — Next 7 Days1 overdue · 0 today · 1 upcoming | 390 px | 200% | Pass |
| Export Agenda .ICS (2) | 390 px | 200% | Pass |
| Open Rabbit hub | 390 px | 200% | Pass |
| Open Hub | 390 px | 200% | Pass |
| View Breeding Record | 390 px | 200% | Pass |
| Do Tasks | 390 px | 200% | Pass |
| Clear Alert | 390 px | 200% | Pass |
| Ignore Permanently | 390 px | 200% | Pass |
| Open Memo Pad | 390 px | 200% | Pass |
| Close Rabbit memo reminder | 390 px | 200% | Pass |
| Add Species (Configure Livestock & Prefix in Settings) | 390 px | 200% | Pass |
| Open Import/Export (Backups, Restore & Sync) | 390 px | 200% | Pass |
| Open Rabbit herd | 390 px | 400% | Pass |
| Remove sample data — choose a species or all | 390 px | 400% | Pass |
| Open All species Memo Pad | 390 px | 400% | Clipped — off the side |
| Hide strip | 390 px | 400% | Pass |
| Week Ahead — Next 7 Days1 overdue · 0 today · 1 upcoming | 390 px | 400% | Pass |
| Export Agenda .ICS (2) | 390 px | 400% | Pass |
| Open Rabbit hub | 390 px | 400% | Pass |
| Open Hub | 390 px | 400% | Clipped — off the side |
| View Breeding Record | 390 px | 400% | Clipped — off the side |
| Do Tasks | 390 px | 400% | Pass |
| Clear Alert | 390 px | 400% | Pass |
| Ignore Permanently | 390 px | 400% | Pass |
| Open Memo Pad | 390 px | 400% | Clipped — off the side |
| Close Rabbit memo reminder | 390 px | 400% | Clipped — off the side |
| Add Species (Configure Livestock & Prefix in Settings) | 390 px | 400% | Pass |
| Open Import/Export (Backups, Restore & Sync) | 390 px | 400% | Pass |
| Open Rabbit herd | 1280 px | 200% | Pass |
| Remove sample data — choose a species or all | 1280 px | 200% | Pass |
| Open All species Memo Pad | 1280 px | 200% | Pass |
| Hide strip | 1280 px | 200% | Pass |
| Week Ahead — Next 7 Days1 overdue · 0 today · 1 upcoming | 1280 px | 200% | Pass |
| Export Agenda .ICS (2) | 1280 px | 200% | Pass |
| Open Rabbit hub | 1280 px | 200% | Pass |
| Open Hub | 1280 px | 200% | Pass |
| View Breeding Record | 1280 px | 200% | Pass |
| Do Tasks | 1280 px | 200% | Pass |
| Clear Alert | 1280 px | 200% | Pass |
| Ignore Permanently | 1280 px | 200% | Pass |
| Open Memo Pad | 1280 px | 200% | Pass |
| Close Rabbit memo reminder | 1280 px | 200% | Pass |
| Add Species (Configure Livestock & Prefix in Settings) | 1280 px | 200% | Pass |
| Open Import/Export (Backups, Restore & Sync) | 1280 px | 200% | Pass |
| Open Rabbit herd | 1280 px | 400% | Pass |
| Remove sample data — choose a species or all | 1280 px | 400% | Pass |
| Open All species Memo Pad | 1280 px | 400% | Pass |
| Hide strip | 1280 px | 400% | Pass |
| Week Ahead — Next 7 Days1 overdue · 0 today · 1 upcoming | 1280 px | 400% | Pass |
| Export Agenda .ICS (2) | 1280 px | 400% | Pass |
| Open Rabbit hub | 1280 px | 400% | Pass |
| Open Hub | 1280 px | 400% | Pass |
| View Breeding Record | 1280 px | 400% | Pass |
| Do Tasks | 1280 px | 400% | Pass |
| Clear Alert | 1280 px | 400% | Pass |
| Ignore Permanently | 1280 px | 400% | Pass |
| Open Memo Pad | 1280 px | 400% | Pass |
| Close Rabbit memo reminder | 1280 px | 400% | Pass |
| Add Species (Configure Livestock & Prefix in Settings) | 1280 px | 400% | Pass |
| Open Import/Export (Backups, Restore & Sync) | 1280 px | 400% | Pass |

#### Species hub (`/dashboard/`)

| Control | Width | Zoom | Result |
| --- | --- | --- | --- |
| Species select | 390 px | 200% | Clipped text — selected value cut |
| Rabbit Herd293 (11 active) | 390 px | 200% | Pass |
| Kindlings2 active | 390 px | 200% | Pass |
| Open Tasks5 | 390 px | 200% | Pass |
| Hide strip | 390 px | 200% | Pass |
| Bench ModeFast row weights, BCS & trims | 390 px | 200% | Pass |
| Rabbit Memo PadOpen the permanent Memo Pad | 390 px | 200% | Pass |
| Move Upcoming Kindlings & Active Pairings down | 390 px | 200% | Pass |
| Open Breeding Record | 390 px | 200% | Pass |
| Edit pairing Copper Creek Crimson Clover × Copper Creek Firestorm | 390 px | 200% | Pass |
| Edit pairing Copper Creek Crimson Clover × Copper Creek Firestorm | 390 px | 200% | Pass |
| Edit pairing Copper Creek Rabbitry Ember Cross × Copper Creek Rab | 390 px | 200% | Pass |
| Edit pairing Copper Creek Rabbitry Ember Cross × Copper Creek Rab | 390 px | 200% | Pass |
| Move Rabbit Master Task List up | 390 px | 200% | Pass |
| List | 390 px | 200% | Pass |
| Gantt | 390 px | 200% | Pass |
| Print list | 390 px | 200% | Pass |
| Clear outdated and overdue tasks | 390 px | 200% | Pass |
| Open (5) | 390 px | 200% | Pass |
| Done (2) | 390 px | 200% | Pass |
| Add Task | 390 px | 200% | Pass |
| Complete Pre-Kindling Health & Bedding Check: Copper Creek Crimso | 390 px | 200% | Pass |
| Add Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clo | 390 px | 200% | Pass |
| Copy app link for Pre-Kindling Health & Bedding Check: Copper Cre | 390 px | 200% | Pass |
| Delete task Pre-Kindling Health & Bedding Check: Copper Creek Cri | 390 px | 200% | Pass |
| Complete Expected Kindling Check & Kit Count: Copper Creek Crimso | 390 px | 200% | Pass |
| Record Kindling | 390 px | 200% | Pass |
| Mark expected kindling as missed or false | 390 px | 200% | Pass |
| Add Expected Kindling Check & Kit Count: Copper Creek Crimson Clo | 390 px | 200% | Pass |
| Copy app link for Expected Kindling Check & Kit Count: Copper Cre | 390 px | 200% | Pass |
| Delete task Expected Kindling Check & Kit Count: Copper Creek Cri | 390 px | 200% | Pass |
| Complete Remove & Clean Nestbox: Copper Creek Crimson Clover (× C | 390 px | 200% | Pass |
| Add Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper | 390 px | 200% | Pass |
| Copy app link for Remove & Clean Nestbox: Copper Creek Crimson Cl | 390 px | 200% | Pass |
| Delete task Remove & Clean Nestbox: Copper Creek Crimson Clover ( | 390 px | 200% | Pass |
| Complete Wean Kits: Copper Creek Crimson Clover (× Copper Creek F | 390 px | 200% | Pass |
| Record Weaning | 390 px | 200% | Pass |
| Add Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firest | 390 px | 200% | Pass |
| Copy app link for Wean Kits: Copper Creek Crimson Clover (× Coppe | 390 px | 200% | Pass |
| Delete task Wean Kits: Copper Creek Crimson Clover (× Copper Cree | 390 px | 200% | Pass |
| Complete Rebreed Readiness Check: Copper Creek Crimson Clover | 390 px | 200% | Pass |
| Add Rebreed Readiness Check: Copper Creek Crimson Clover to syste | 390 px | 200% | Pass |
| Copy app link for Rebreed Readiness Check: Copper Creek Crimson C | 390 px | 200% | Pass |
| Delete task Rebreed Readiness Check: Copper Creek Crimson Clover | 390 px | 200% | Pass |
| App Settings | 390 px | 200% | Pass |
| Import/Export | 390 px | 200% | Pass |
| Pin Rabbit as Startup Page | 390 px | 200% | Pass |
| Edit Rabbit Schedule, Weight Unit & Milestones | 390 px | 200% | Pass |
| Delete Sample Data (293 rabbits, 3 breedings, 7 tasks, 1 photo, 1 | 390 px | 200% | Pass |
| Backup Rabbit (.ZIP) | 390 px | 200% | Pass |
| Migrate All Rabbit Stock | 390 px | 200% | Pass |
| Delete All Rabbit Records (327) | 390 px | 200% | Pass |
| Species select | 390 px | 400% | Clipped — off the side; Clipped text — selected value cut |
| Rabbit Herd293 (11 active) | 390 px | 400% | Pass |
| Kindlings2 active | 390 px | 400% | Pass |
| Open Tasks5 | 390 px | 400% | Pass |
| Hide strip | 390 px | 400% | Pass |
| Bench ModeFast row weights, BCS & trims | 390 px | 400% | Pass |
| Rabbit Memo PadOpen the permanent Memo Pad | 390 px | 400% | Pass |
| Move Upcoming Kindlings & Active Pairings down | 390 px | 400% | Pass |
| Open Breeding Record | 390 px | 400% | Pass |
| Edit pairing Copper Creek Crimson Clover × Copper Creek Firestorm | 390 px | 400% | Pass |
| Edit pairing Copper Creek Crimson Clover × Copper Creek Firestorm | 390 px | 400% | Pass |
| Edit pairing Copper Creek Rabbitry Ember Cross × Copper Creek Rab | 390 px | 400% | Pass |
| Edit pairing Copper Creek Rabbitry Ember Cross × Copper Creek Rab | 390 px | 400% | Pass |
| Move Rabbit Master Task List up | 390 px | 400% | Pass |
| List | 390 px | 400% | Pass |
| Gantt | 390 px | 400% | Pass |
| Print list | 390 px | 400% | Pass |
| Clear outdated and overdue tasks | 390 px | 400% | Pass |
| Open (5) | 390 px | 400% | Pass |
| Done (2) | 390 px | 400% | Pass |
| Add Task | 390 px | 400% | Pass |
| Complete Pre-Kindling Health & Bedding Check: Copper Creek Crimso | 390 px | 400% | Pass |
| Add Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clo | 390 px | 400% | Pass |
| Copy app link for Pre-Kindling Health & Bedding Check: Copper Cre | 390 px | 400% | Clipped — off the side |
| Delete task Pre-Kindling Health & Bedding Check: Copper Creek Cri | 390 px | 400% | Clipped — off the side |
| Complete Expected Kindling Check & Kit Count: Copper Creek Crimso | 390 px | 400% | Pass |
| Record Kindling | 390 px | 400% | Pass |
| Mark expected kindling as missed or false | 390 px | 400% | Pass |
| Add Expected Kindling Check & Kit Count: Copper Creek Crimson Clo | 390 px | 400% | Pass |
| Copy app link for Expected Kindling Check & Kit Count: Copper Cre | 390 px | 400% | Clipped — off the side |
| Delete task Expected Kindling Check & Kit Count: Copper Creek Cri | 390 px | 400% | Clipped — off the side |
| Complete Remove & Clean Nestbox: Copper Creek Crimson Clover (× C | 390 px | 400% | Pass |
| Add Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper | 390 px | 400% | Pass |
| Copy app link for Remove & Clean Nestbox: Copper Creek Crimson Cl | 390 px | 400% | Clipped — off the side |
| Delete task Remove & Clean Nestbox: Copper Creek Crimson Clover ( | 390 px | 400% | Clipped — off the side |
| Complete Wean Kits: Copper Creek Crimson Clover (× Copper Creek F | 390 px | 400% | Pass |
| Record Weaning | 390 px | 400% | Clipped — off the side |
| Add Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firest | 390 px | 400% | Pass |
| Copy app link for Wean Kits: Copper Creek Crimson Clover (× Coppe | 390 px | 400% | Clipped — off the side |
| Delete task Wean Kits: Copper Creek Crimson Clover (× Copper Cree | 390 px | 400% | Clipped — off the side |
| Complete Rebreed Readiness Check: Copper Creek Crimson Clover | 390 px | 400% | Pass |
| Add Rebreed Readiness Check: Copper Creek Crimson Clover to syste | 390 px | 400% | Pass |
| Copy app link for Rebreed Readiness Check: Copper Creek Crimson C | 390 px | 400% | Clipped — off the side |
| Delete task Rebreed Readiness Check: Copper Creek Crimson Clover | 390 px | 400% | Clipped — off the side |
| App Settings | 390 px | 400% | Pass |
| Import/Export | 390 px | 400% | Pass |
| Pin Rabbit as Startup Page | 390 px | 400% | Pass |
| Edit Rabbit Schedule, Weight Unit & Milestones | 390 px | 400% | Pass |
| Delete Sample Data (293 rabbits, 3 breedings, 7 tasks, 1 photo, 1 | 390 px | 400% | Pass |
| Backup Rabbit (.ZIP) | 390 px | 400% | Pass |
| Migrate All Rabbit Stock | 390 px | 400% | Pass |
| Delete All Rabbit Records (327) | 390 px | 400% | Pass |
| Species select | 1280 px | 200% | Pass |
| Rabbit Herd293 (11 active) | 1280 px | 200% | Pass |
| Kindlings2 active | 1280 px | 200% | Pass |
| Open Tasks5 | 1280 px | 200% | Pass |
| Hide strip | 1280 px | 200% | Pass |
| Bench ModeFast row weights, BCS & trims | 1280 px | 200% | Pass |
| Rabbit Memo PadOpen the permanent Memo Pad | 1280 px | 200% | Pass |
| Move Upcoming Kindlings & Active Pairings down | 1280 px | 200% | Pass |
| Open Breeding Record | 1280 px | 200% | Pass |
| Edit pairing Copper Creek Crimson Clover × Copper Creek Firestorm | 1280 px | 200% | Pass |
| Edit pairing Copper Creek Crimson Clover × Copper Creek Firestorm | 1280 px | 200% | Pass |
| Edit pairing Copper Creek Rabbitry Ember Cross × Copper Creek Rab | 1280 px | 200% | Pass |
| Edit pairing Copper Creek Rabbitry Ember Cross × Copper Creek Rab | 1280 px | 200% | Pass |
| Move Rabbit Master Task List up | 1280 px | 200% | Pass |
| List | 1280 px | 200% | Pass |
| Gantt | 1280 px | 200% | Pass |
| Print list | 1280 px | 200% | Pass |
| Clear outdated and overdue tasks | 1280 px | 200% | Pass |
| Open (5) | 1280 px | 200% | Pass |
| Done (2) | 1280 px | 200% | Pass |
| Add Task | 1280 px | 200% | Pass |
| Complete Pre-Kindling Health & Bedding Check: Copper Creek Crimso | 1280 px | 200% | Pass |
| Copper Creek Crimson Clover | 1280 px | 200% | Pass |
| Add Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clo | 1280 px | 200% | Pass |
| Copy app link for Pre-Kindling Health & Bedding Check: Copper Cre | 1280 px | 200% | Pass |
| Delete task Pre-Kindling Health & Bedding Check: Copper Creek Cri | 1280 px | 200% | Pass |
| Complete Expected Kindling Check & Kit Count: Copper Creek Crimso | 1280 px | 200% | Pass |
| Copper Creek Crimson Clover | 1280 px | 200% | Pass |
| Record Kindling | 1280 px | 200% | Pass |
| Mark expected kindling as missed or false | 1280 px | 200% | Pass |
| Add Expected Kindling Check & Kit Count: Copper Creek Crimson Clo | 1280 px | 200% | Pass |
| Copy app link for Expected Kindling Check & Kit Count: Copper Cre | 1280 px | 200% | Pass |
| Delete task Expected Kindling Check & Kit Count: Copper Creek Cri | 1280 px | 200% | Pass |
| Complete Remove & Clean Nestbox: Copper Creek Crimson Clover (× C | 1280 px | 200% | Pass |
| Copper Creek Crimson Clover | 1280 px | 200% | Pass |
| Add Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper | 1280 px | 200% | Pass |
| Copy app link for Remove & Clean Nestbox: Copper Creek Crimson Cl | 1280 px | 200% | Pass |
| Delete task Remove & Clean Nestbox: Copper Creek Crimson Clover ( | 1280 px | 200% | Pass |
| Complete Wean Kits: Copper Creek Crimson Clover (× Copper Creek F | 1280 px | 200% | Pass |
| Copper Creek Crimson Clover | 1280 px | 200% | Pass |
| Record Weaning | 1280 px | 200% | Pass |
| Add Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firest | 1280 px | 200% | Pass |
| Copy app link for Wean Kits: Copper Creek Crimson Clover (× Coppe | 1280 px | 200% | Pass |
| Delete task Wean Kits: Copper Creek Crimson Clover (× Copper Cree | 1280 px | 200% | Pass |
| Complete Rebreed Readiness Check: Copper Creek Crimson Clover | 1280 px | 200% | Pass |
| Copper Creek Crimson Clover | 1280 px | 200% | Pass |
| Add Rebreed Readiness Check: Copper Creek Crimson Clover to syste | 1280 px | 200% | Pass |
| Copy app link for Rebreed Readiness Check: Copper Creek Crimson C | 1280 px | 200% | Pass |
| Delete task Rebreed Readiness Check: Copper Creek Crimson Clover | 1280 px | 200% | Pass |
| App Settings | 1280 px | 200% | Pass |
| Import/Export | 1280 px | 200% | Pass |
| Pin Rabbit as Startup Page | 1280 px | 200% | Pass |
| Edit Rabbit Schedule, Weight Unit & Milestones | 1280 px | 200% | Pass |
| Delete Sample Data (293 rabbits, 3 breedings, 7 tasks, 1 photo, 1 | 1280 px | 200% | Pass |
| Backup Rabbit (.ZIP) | 1280 px | 200% | Pass |
| Migrate All Rabbit Stock | 1280 px | 200% | Pass |
| Delete All Rabbit Records (327) | 1280 px | 200% | Pass |
| Species select | 1280 px | 400% | Pass |
| Rabbit Herd293 (11 active) | 1280 px | 400% | Pass |
| Kindlings2 active | 1280 px | 400% | Pass |
| Open Tasks5 | 1280 px | 400% | Pass |
| Hide strip | 1280 px | 400% | Pass |
| Bench ModeFast row weights, BCS & trims | 1280 px | 400% | Pass |
| Rabbit Memo PadOpen the permanent Memo Pad | 1280 px | 400% | Pass |
| Move Upcoming Kindlings & Active Pairings down | 1280 px | 400% | Pass |
| Open Breeding Record | 1280 px | 400% | Pass |
| Edit pairing Copper Creek Crimson Clover × Copper Creek Firestorm | 1280 px | 400% | Pass |
| Edit pairing Copper Creek Crimson Clover × Copper Creek Firestorm | 1280 px | 400% | Pass |
| Edit pairing Copper Creek Rabbitry Ember Cross × Copper Creek Rab | 1280 px | 400% | Pass |
| Edit pairing Copper Creek Rabbitry Ember Cross × Copper Creek Rab | 1280 px | 400% | Pass |
| Move Rabbit Master Task List up | 1280 px | 400% | Pass |
| List | 1280 px | 400% | Pass |
| Gantt | 1280 px | 400% | Pass |
| Print list | 1280 px | 400% | Pass |
| Clear outdated and overdue tasks | 1280 px | 400% | Pass |
| Open (5) | 1280 px | 400% | Pass |
| Done (2) | 1280 px | 400% | Pass |
| Add Task | 1280 px | 400% | Pass |
| Complete Pre-Kindling Health & Bedding Check: Copper Creek Crimso | 1280 px | 400% | Pass |
| Copper Creek Crimson Clover | 1280 px | 400% | Pass |
| Add Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clo | 1280 px | 400% | Pass |
| Copy app link for Pre-Kindling Health & Bedding Check: Copper Cre | 1280 px | 400% | Pass |
| Delete task Pre-Kindling Health & Bedding Check: Copper Creek Cri | 1280 px | 400% | Pass |
| Complete Expected Kindling Check & Kit Count: Copper Creek Crimso | 1280 px | 400% | Pass |
| Copper Creek Crimson Clover | 1280 px | 400% | Pass |
| Record Kindling | 1280 px | 400% | Pass |
| Mark expected kindling as missed or false | 1280 px | 400% | Pass |
| Add Expected Kindling Check & Kit Count: Copper Creek Crimson Clo | 1280 px | 400% | Pass |
| Copy app link for Expected Kindling Check & Kit Count: Copper Cre | 1280 px | 400% | Pass |
| Delete task Expected Kindling Check & Kit Count: Copper Creek Cri | 1280 px | 400% | Pass |
| Complete Remove & Clean Nestbox: Copper Creek Crimson Clover (× C | 1280 px | 400% | Pass |
| Copper Creek Crimson Clover | 1280 px | 400% | Pass |
| Add Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper | 1280 px | 400% | Pass |
| Copy app link for Remove & Clean Nestbox: Copper Creek Crimson Cl | 1280 px | 400% | Pass |
| Delete task Remove & Clean Nestbox: Copper Creek Crimson Clover ( | 1280 px | 400% | Pass |
| Complete Wean Kits: Copper Creek Crimson Clover (× Copper Creek F | 1280 px | 400% | Pass |
| Copper Creek Crimson Clover | 1280 px | 400% | Pass |
| Record Weaning | 1280 px | 400% | Pass |
| Add Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firest | 1280 px | 400% | Pass |
| Copy app link for Wean Kits: Copper Creek Crimson Clover (× Coppe | 1280 px | 400% | Pass |
| Delete task Wean Kits: Copper Creek Crimson Clover (× Copper Cree | 1280 px | 400% | Pass |
| Complete Rebreed Readiness Check: Copper Creek Crimson Clover | 1280 px | 400% | Pass |
| Copper Creek Crimson Clover | 1280 px | 400% | Pass |
| Add Rebreed Readiness Check: Copper Creek Crimson Clover to syste | 1280 px | 400% | Pass |
| Copy app link for Rebreed Readiness Check: Copper Creek Crimson C | 1280 px | 400% | Pass |
| Delete task Rebreed Readiness Check: Copper Creek Crimson Clover | 1280 px | 400% | Pass |
| App Settings | 1280 px | 400% | Pass |
| Import/Export | 1280 px | 400% | Pass |
| Pin Rabbit as Startup Page | 1280 px | 400% | Pass |
| Edit Rabbit Schedule, Weight Unit & Milestones | 1280 px | 400% | Pass |
| Delete Sample Data (293 rabbits, 3 breedings, 7 tasks, 1 photo, 1 | 1280 px | 400% | Pass |
| Backup Rabbit (.ZIP) | 1280 px | 400% | Pass |
| Migrate All Rabbit Stock | 1280 px | 400% | Pass |
| Delete All Rabbit Records (327) | 1280 px | 400% | Pass |

#### Tasks (`/tasks/`)

| Control | Width | Zoom | Result |
| --- | --- | --- | --- |
| Species select | 390 px | 200% | Clipped text — selected value cut |
| Back to Rabbit Hub | 390 px | 200% | Pass |
| Open | 390 px | 200% | Pass |
| Done | 390 px | 200% | Pass |
| All | 390 px | 200% | Pass |
| Last filter select (35 days / 60 days) | 390 px | 200% | Pass |
| Breeding Tick Sheet | 390 px | 200% | Pass |
| Print task list | 390 px | 200% | Pass |
| Clear outdated and overdue tasks | 390 px | 200% | Pass |
| Add Task | 390 px | 200% | Pass |
| Complete Pre-Kindling Health & Bedding Check: Copper Creek Crimso | 390 px | 200% | Pass |
| Copper Creek Crimson Clover | 390 px | 200% | Pass |
| Edit Pre-Kindling Health & Bedding Check: Copper Creek Crimson Cl | 390 px | 200% | Pass |
| Delete Pre-Kindling Health & Bedding Check: Copper Creek Crimson  | 390 px | 200% | Pass |
| Complete Expected Kindling Check & Kit Count: Copper Creek Crimso | 390 px | 200% | Pass |
| Copper Creek Crimson Clover | 390 px | 200% | Pass |
| Edit Expected Kindling Check & Kit Count: Copper Creek Crimson Cl | 390 px | 200% | Pass |
| Delete Expected Kindling Check & Kit Count: Copper Creek Crimson  | 390 px | 200% | Pass |
| Complete Remove & Clean Nestbox: Copper Creek Crimson Clover (× C | 390 px | 200% | Pass |
| Copper Creek Crimson Clover | 390 px | 200% | Pass |
| Edit Remove & Clean Nestbox: Copper Creek Crimson Clover (× Coppe | 390 px | 200% | Pass |
| Delete Remove & Clean Nestbox: Copper Creek Crimson Clover (× Cop | 390 px | 200% | Pass |
| Complete Rebreed Readiness Check: Copper Creek Crimson Clover | 390 px | 200% | Pass |
| Copper Creek Crimson Clover | 390 px | 200% | Pass |
| Edit Rebreed Readiness Check: Copper Creek Crimson Clover | 390 px | 200% | Pass |
| Delete Rebreed Readiness Check: Copper Creek Crimson Clover | 390 px | 200% | Pass |
| Complete Wean Kits: Copper Creek Crimson Clover (× Copper Creek F | 390 px | 200% | Pass |
| Copper Creek Crimson Clover | 390 px | 200% | Pass |
| Edit Wean Kits: Copper Creek Crimson Clover (× Copper Creek Fires | 390 px | 200% | Pass |
| Delete Wean Kits: Copper Creek Crimson Clover (× Copper Creek Fir | 390 px | 200% | Pass |
| Species select | 390 px | 400% | Clipped — off the side; Clipped text — selected value cut |
| Back to Rabbit Hub | 390 px | 400% | Clipped — off the side |
| Open | 390 px | 400% | Pass |
| Done | 390 px | 400% | Pass |
| All | 390 px | 400% | Pass |
| Last filter select (35 days / 60 days) | 390 px | 400% | Clipped — off the side |
| Breeding Tick Sheet | 390 px | 400% | Pass |
| Print task list | 390 px | 400% | Pass |
| Clear outdated and overdue tasks | 390 px | 400% | Pass |
| Add Task | 390 px | 400% | Pass |
| Complete Pre-Kindling Health & Bedding Check: Copper Creek Crimso | 390 px | 400% | Pass |
| Copper Creek Crimson Clover | 390 px | 400% | Pass |
| Edit Pre-Kindling Health & Bedding Check: Copper Creek Crimson Cl | 390 px | 400% | Pass |
| Delete Pre-Kindling Health & Bedding Check: Copper Creek Crimson  | 390 px | 400% | Pass |
| Complete Expected Kindling Check & Kit Count: Copper Creek Crimso | 390 px | 400% | Pass |
| Copper Creek Crimson Clover | 390 px | 400% | Pass |
| Edit Expected Kindling Check & Kit Count: Copper Creek Crimson Cl | 390 px | 400% | Pass |
| Delete Expected Kindling Check & Kit Count: Copper Creek Crimson  | 390 px | 400% | Pass |
| Complete Remove & Clean Nestbox: Copper Creek Crimson Clover (× C | 390 px | 400% | Pass |
| Copper Creek Crimson Clover | 390 px | 400% | Pass |
| Edit Remove & Clean Nestbox: Copper Creek Crimson Clover (× Coppe | 390 px | 400% | Pass |
| Delete Remove & Clean Nestbox: Copper Creek Crimson Clover (× Cop | 390 px | 400% | Pass |
| Complete Rebreed Readiness Check: Copper Creek Crimson Clover | 390 px | 400% | Pass |
| Copper Creek Crimson Clover | 390 px | 400% | Pass |
| Edit Rebreed Readiness Check: Copper Creek Crimson Clover | 390 px | 400% | Pass |
| Delete Rebreed Readiness Check: Copper Creek Crimson Clover | 390 px | 400% | Pass |
| Complete Wean Kits: Copper Creek Crimson Clover (× Copper Creek F | 390 px | 400% | Pass |
| Copper Creek Crimson Clover | 390 px | 400% | Pass |
| Edit Wean Kits: Copper Creek Crimson Clover (× Copper Creek Fires | 390 px | 400% | Pass |
| Delete Wean Kits: Copper Creek Crimson Clover (× Copper Creek Fir | 390 px | 400% | Pass |
| Species select | 1280 px | 200% | Pass |
| Back to Rabbit Hub | 1280 px | 200% | Pass |
| Open | 1280 px | 200% | Pass |
| Done | 1280 px | 200% | Pass |
| All | 1280 px | 200% | Pass |
| Last filter select (35 days / 60 days) | 1280 px | 200% | Pass |
| Breeding Tick Sheet | 1280 px | 200% | Pass |
| Print task list | 1280 px | 200% | Pass |
| Clear outdated and overdue tasks | 1280 px | 200% | Pass |
| Add Task | 1280 px | 200% | Pass |
| Complete Pre-Kindling Health & Bedding Check: Copper Creek Crimso | 1280 px | 200% | Pass |
| Copper Creek Crimson Clover | 1280 px | 200% | Pass |
| Edit Pre-Kindling Health & Bedding Check: Copper Creek Crimson Cl | 1280 px | 200% | Pass |
| Delete Pre-Kindling Health & Bedding Check: Copper Creek Crimson  | 1280 px | 200% | Pass |
| Complete Expected Kindling Check & Kit Count: Copper Creek Crimso | 1280 px | 200% | Pass |
| Copper Creek Crimson Clover | 1280 px | 200% | Pass |
| Edit Expected Kindling Check & Kit Count: Copper Creek Crimson Cl | 1280 px | 200% | Pass |
| Delete Expected Kindling Check & Kit Count: Copper Creek Crimson  | 1280 px | 200% | Pass |
| Complete Remove & Clean Nestbox: Copper Creek Crimson Clover (× C | 1280 px | 200% | Pass |
| Copper Creek Crimson Clover | 1280 px | 200% | Pass |
| Edit Remove & Clean Nestbox: Copper Creek Crimson Clover (× Coppe | 1280 px | 200% | Pass |
| Delete Remove & Clean Nestbox: Copper Creek Crimson Clover (× Cop | 1280 px | 200% | Pass |
| Complete Rebreed Readiness Check: Copper Creek Crimson Clover | 1280 px | 200% | Pass |
| Copper Creek Crimson Clover | 1280 px | 200% | Pass |
| Edit Rebreed Readiness Check: Copper Creek Crimson Clover | 1280 px | 200% | Pass |
| Delete Rebreed Readiness Check: Copper Creek Crimson Clover | 1280 px | 200% | Pass |
| Complete Wean Kits: Copper Creek Crimson Clover (× Copper Creek F | 1280 px | 200% | Pass |
| Copper Creek Crimson Clover | 1280 px | 200% | Pass |
| Edit Wean Kits: Copper Creek Crimson Clover (× Copper Creek Fires | 1280 px | 200% | Pass |
| Delete Wean Kits: Copper Creek Crimson Clover (× Copper Creek Fir | 1280 px | 200% | Pass |
| Species select | 1280 px | 400% | Pass |
| Back to Rabbit Hub | 1280 px | 400% | Pass |
| Open | 1280 px | 400% | Pass |
| Done | 1280 px | 400% | Pass |
| All | 1280 px | 400% | Pass |
| Last filter select (35 days / 60 days) | 1280 px | 400% | Pass |
| Breeding Tick Sheet | 1280 px | 400% | Pass |
| Print task list | 1280 px | 400% | Pass |
| Clear outdated and overdue tasks | 1280 px | 400% | Pass |
| Add Task | 1280 px | 400% | Pass |
| Complete Pre-Kindling Health & Bedding Check: Copper Creek Crimso | 1280 px | 400% | Pass |
| Copper Creek Crimson Clover | 1280 px | 400% | Pass |
| Edit Pre-Kindling Health & Bedding Check: Copper Creek Crimson Cl | 1280 px | 400% | Pass |
| Delete Pre-Kindling Health & Bedding Check: Copper Creek Crimson  | 1280 px | 400% | Pass |
| Complete Expected Kindling Check & Kit Count: Copper Creek Crimso | 1280 px | 400% | Pass |
| Copper Creek Crimson Clover | 1280 px | 400% | Pass |
| Edit Expected Kindling Check & Kit Count: Copper Creek Crimson Cl | 1280 px | 400% | Pass |
| Delete Expected Kindling Check & Kit Count: Copper Creek Crimson  | 1280 px | 400% | Pass |
| Complete Remove & Clean Nestbox: Copper Creek Crimson Clover (× C | 1280 px | 400% | Pass |
| Copper Creek Crimson Clover | 1280 px | 400% | Pass |
| Edit Remove & Clean Nestbox: Copper Creek Crimson Clover (× Coppe | 1280 px | 400% | Pass |
| Delete Remove & Clean Nestbox: Copper Creek Crimson Clover (× Cop | 1280 px | 400% | Pass |
| Complete Rebreed Readiness Check: Copper Creek Crimson Clover | 1280 px | 400% | Pass |
| Copper Creek Crimson Clover | 1280 px | 400% | Pass |
| Edit Rebreed Readiness Check: Copper Creek Crimson Clover | 1280 px | 400% | Pass |
| Delete Rebreed Readiness Check: Copper Creek Crimson Clover | 1280 px | 400% | Pass |
| Complete Wean Kits: Copper Creek Crimson Clover (× Copper Creek F | 1280 px | 400% | Pass |
| Copper Creek Crimson Clover | 1280 px | 400% | Pass |
| Edit Wean Kits: Copper Creek Crimson Clover (× Copper Creek Fires | 1280 px | 400% | Pass |
| Delete Wean Kits: Copper Creek Crimson Clover (× Copper Creek Fir | 1280 px | 400% | Pass |

#### Pedigree toolbar (`/pedigree/`)

Toolbar controls only: `Species` select, `Choose a rabbit` select, `3 Gen` to `8 Gen`, `Export .HTM / Print PDF`, `Blank Template`, `Expand Known Gen 4+ (8)`, `Expand All Gen 4+`, `Dim Unique`, `ARBA Reg`, `Fit`, `Zoom out pedigree`, `100%` and `Zoom in pedigree`. The four zoom controls are shown only at 1280 px and 200%, so that setting has 18 controls and the other three have 14.

| Control | Width | Zoom | Result |
| --- | --- | --- | --- |
| Species select | 390 px | 200% | Clipped text — selected value cut |
| Choose a rabbit select | 390 px | 200% | Clipped text — selected value cut |
| 3 Gen | 390 px | 200% | Pass |
| 4 Gen | 390 px | 200% | Pass |
| 5 Gen | 390 px | 200% | Pass |
| 6 Gen | 390 px | 200% | Pass |
| 7 Gen | 390 px | 200% | Pass |
| 8 Gen | 390 px | 200% | Pass |
| Export .HTM / Print PDF | 390 px | 200% | Pass |
| Blank Template | 390 px | 200% | Pass |
| Expand Known Gen 4+ (8) | 390 px | 200% | Pass |
| Expand All Gen 4+ | 390 px | 200% | Pass |
| Dim Unique | 390 px | 200% | Pass |
| ARBA Reg | 390 px | 200% | Pass |
| Species select | 390 px | 400% | Clipped — off the side; Clipped text — selected value cut |
| Choose a rabbit select | 390 px | 400% | Clipped text — selected value cut |
| 3 Gen | 390 px | 400% | Pass |
| 4 Gen | 390 px | 400% | Pass |
| 5 Gen | 390 px | 400% | Pass |
| 6 Gen | 390 px | 400% | Pass |
| 7 Gen | 390 px | 400% | Pass |
| 8 Gen | 390 px | 400% | Pass |
| Export .HTM / Print PDF | 390 px | 400% | Pass |
| Blank Template | 390 px | 400% | Pass |
| Expand Known Gen 4+ (8) | 390 px | 400% | Pass |
| Expand All Gen 4+ | 390 px | 400% | Pass |
| Dim Unique | 390 px | 400% | Pass |
| ARBA Reg | 390 px | 400% | Pass |
| Species select | 1280 px | 200% | Pass |
| Choose a rabbit select | 1280 px | 200% | Pass |
| 3 Gen | 1280 px | 200% | Pass |
| 4 Gen | 1280 px | 200% | Pass |
| 5 Gen | 1280 px | 200% | Pass |
| 6 Gen | 1280 px | 200% | Pass |
| 7 Gen | 1280 px | 200% | Pass |
| 8 Gen | 1280 px | 200% | Pass |
| Export .HTM / Print PDF | 1280 px | 200% | Pass |
| Blank Template | 1280 px | 200% | Pass |
| Expand Known Gen 4+ (8) | 1280 px | 200% | Pass |
| Expand All Gen 4+ | 1280 px | 200% | Pass |
| Dim Unique | 1280 px | 200% | Pass |
| ARBA Reg | 1280 px | 200% | Pass |
| Fit | 1280 px | 200% | Pass |
| Zoom out pedigree | 1280 px | 200% | Pass |
| 100% | 1280 px | 200% | Pass |
| Zoom in pedigree | 1280 px | 200% | Pass |
| Species select | 1280 px | 400% | Pass |
| Choose a rabbit select | 1280 px | 400% | Clipped text — selected value cut |
| 3 Gen | 1280 px | 400% | Pass |
| 4 Gen | 1280 px | 400% | Pass |
| 5 Gen | 1280 px | 400% | Pass |
| 6 Gen | 1280 px | 400% | Pass |
| 7 Gen | 1280 px | 400% | Pass |
| 8 Gen | 1280 px | 400% | Pass |
| Export .HTM / Print PDF | 1280 px | 400% | Pass |
| Blank Template | 1280 px | 400% | Pass |
| Expand Known Gen 4+ (8) | 1280 px | 400% | Pass |
| Expand All Gen 4+ | 1280 px | 400% | Pass |
| Dim Unique | 1280 px | 400% | Pass |
| ARBA Reg | 1280 px | 400% | Pass |

#### Add Rabbit dialog

23 visible pressable controls; controls inside the two closed `More details` sections are excluded until opened.

| Control | Width | Zoom | Result |
| --- | --- | --- | --- |
| Close modal | 390 px | 200% | Pass |
| Animal Name * | 390 px | 200% | Clipped text — hint cut |
| ID | 390 px | 200% | Clipped text — hint cut |
| Buck | 390 px | 200% | Pass |
| Doe | 390 px | 200% | Pass |
| Unknown | 390 px | 200% | Pass |
| Herd Status | 390 px | 200% | Pass |
| More details (optional) — ownership, cost and cull | 390 px | 200% | Pass |
| Breed | 390 px | 200% | Pass |
| Variety / Color | 390 px | 200% | Clipped text — hint cut |
| Birth month | 390 px | 200% | Pass |
| Birth day | 390 px | 200% | Pass |
| Birth year | 390 px | 200% | Pass |
| Choose a birth date | 390 px | 200% | Pass |
| Weight | 390 px | 200% | Clipped text — hint cut |
| Weight unit | 390 px | 200% | Pass |
| Include Archived (282) | 390 px | 200% | Pass |
| Sire (Buck) | 390 px | 200% | Clipped text — selected value cut |
| Dam (Doe) | 390 px | 200% | Clipped text — selected value cut |
| More details (optional) — genetics, registry numbers and notes | 390 px | 200% | Pass |
| + Select Photo(s) | 390 px | 200% | Pass |
| Cancel | 390 px | 200% | Pass |
| Save Rabbit | 390 px | 200% | Pass |
| Close modal | 390 px | 400% | Pass |
| Animal Name * | 390 px | 400% | Clipped text — hint cut |
| ID | 390 px | 400% | Clipped text — hint cut |
| Buck | 390 px | 400% | Pass |
| Doe | 390 px | 400% | Pass |
| Unknown | 390 px | 400% | Pass |
| Herd Status | 390 px | 400% | Clipped text — selected value cut |
| More details (optional) — ownership, cost and cull | 390 px | 400% | Pass |
| Breed | 390 px | 400% | Pass |
| Variety / Color | 390 px | 400% | Clipped text — hint cut |
| Birth month | 390 px | 400% | Pass |
| Birth day | 390 px | 400% | Pass |
| Birth year | 390 px | 400% | Pass |
| Choose a birth date | 390 px | 400% | Pass |
| Weight | 390 px | 400% | Clipped text — hint cut |
| Weight unit | 390 px | 400% | Pass |
| Include Archived (282) | 390 px | 400% | Pass |
| Sire (Buck) | 390 px | 400% | Clipped text — selected value cut |
| Dam (Doe) | 390 px | 400% | Clipped text — selected value cut |
| More details (optional) — genetics, registry numbers and notes | 390 px | 400% | Pass |
| + Select Photo(s) | 390 px | 400% | Pass |
| Cancel | 390 px | 400% | Pass |
| Save Rabbit | 390 px | 400% | Pass |
| Close modal | 1280 px | 200% | Pass |
| Animal Name * | 1280 px | 200% | Pass |
| ID | 1280 px | 200% | Clipped text — hint cut |
| Buck | 1280 px | 200% | Pass |
| Doe | 1280 px | 200% | Pass |
| Unknown | 1280 px | 200% | Pass |
| Herd Status | 1280 px | 200% | Pass |
| More details (optional) — ownership, cost and cull | 1280 px | 200% | Pass |
| Breed | 1280 px | 200% | Pass |
| Variety / Color | 1280 px | 200% | Pass |
| Birth month | 1280 px | 200% | Pass |
| Birth day | 1280 px | 200% | Pass |
| Birth year | 1280 px | 200% | Pass |
| Choose a birth date | 1280 px | 200% | Pass |
| Weight | 1280 px | 200% | Clipped text — hint cut |
| Weight unit | 1280 px | 200% | Pass |
| Include Archived (282) | 1280 px | 200% | Pass |
| Sire (Buck) | 1280 px | 200% | Clipped text — selected value cut |
| Dam (Doe) | 1280 px | 200% | Pass |
| More details (optional) — genetics, registry numbers and notes | 1280 px | 200% | Pass |
| + Select Photo(s) | 1280 px | 200% | Pass |
| Cancel | 1280 px | 200% | Pass |
| Save Rabbit | 1280 px | 200% | Pass |
| Close modal | 1280 px | 400% | Pass |
| Animal Name * | 1280 px | 400% | Pass |
| ID | 1280 px | 400% | Clipped text — hint cut |
| Buck | 1280 px | 400% | Pass |
| Doe | 1280 px | 400% | Pass |
| Unknown | 1280 px | 400% | Pass |
| Herd Status | 1280 px | 400% | Pass |
| More details (optional) — ownership, cost and cull | 1280 px | 400% | Pass |
| Breed | 1280 px | 400% | Pass |
| Variety / Color | 1280 px | 400% | Pass |
| Birth month | 1280 px | 400% | Pass |
| Birth day | 1280 px | 400% | Pass |
| Birth year | 1280 px | 400% | Pass |
| Choose a birth date | 1280 px | 400% | Pass |
| Weight | 1280 px | 400% | Pass |
| Weight unit | 1280 px | 400% | Pass |
| Include Archived (282) | 1280 px | 400% | Pass |
| Sire (Buck) | 1280 px | 400% | Clipped text — selected value cut |
| Dam (Doe) | 1280 px | 400% | Clipped text — selected value cut |
| More details (optional) — genetics, registry numbers and notes | 1280 px | 400% | Pass |
| + Select Photo(s) | 1280 px | 400% | Pass |
| Cancel | 1280 px | 400% | Pass |
| Save Rabbit | 1280 px | 400% | Pass |

#### Sample-data question dialog

| Control | Width | Zoom | Result |
| --- | --- | --- | --- |
| Remove 327 sample records, then add | 390 px | 200% | Pass |
| Keep both | 390 px | 200% | Pass |
| Remove 327 sample records, then add | 390 px | 400% | Pass |
| Keep both | 390 px | 400% | Pass |
| Remove 327 sample records, then add | 1280 px | 200% | Pass |
| Keep both | 1280 px | 200% | Pass |
| Remove 327 sample records, then add | 1280 px | 400% | Pass |
| Keep both | 1280 px | 400% | Pass |

#### Birth certificate preview dialog

| Control | Width | Zoom | Result |
| --- | --- | --- | --- |
| Close preview | 390 px | 200% | Pass |
| Include Primary Photo (This Export) | 390 px | 200% | Pass |
| Zoom out preview | 390 px | 200% | Pass |
| 25% | 390 px | 200% | Pass |
| Zoom in preview | 390 px | 200% | Pass |
| Share HTML File | 390 px | 200% | Pass |
| Save HTML File | 390 px | 200% | Pass |
| Save PDF | 390 px | 200% | Pass |
| Print | 390 px | 200% | Pass |
| Companion or adopter family name | 390 px | 200% | Clipped — off the side; Clipped text — hint cut |
| Optional keepsake welcome note | 390 px | 200% | Clipped — off the side; Clipped text — hint cut |
| Close preview | 390 px | 400% | Clipped — cut by hidden panel |
| Include Primary Photo (This Export) | 390 px | 400% | Clipped — cut by hidden panel |
| Zoom out preview | 390 px | 400% | Clipped — cut by hidden panel |
| 25% | 390 px | 400% | Clipped — cut by hidden panel |
| Zoom in preview | 390 px | 400% | Clipped — cut by hidden panel |
| Share HTML File | 390 px | 400% | Clipped — cut by hidden panel |
| Save HTML File | 390 px | 400% | Clipped — cut by hidden panel |
| Save PDF | 390 px | 400% | Clipped — cut by hidden panel |
| Print | 390 px | 400% | Clipped — cut by hidden panel |
| Companion or adopter family name | 390 px | 400% | Clipped — off the side; Clipped text — hint cut |
| Optional keepsake welcome note | 390 px | 400% | Clipped — off the side; Clipped text — hint cut |
| Include Primary Photo (This Export) | 1280 px | 200% | Pass |
| Zoom out preview | 1280 px | 200% | Pass |
| 57% | 1280 px | 200% | Pass |
| Zoom in preview | 1280 px | 200% | Pass |
| Share HTML File | 1280 px | 200% | Pass |
| Save HTML File | 1280 px | 200% | Pass |
| Save PDF | 1280 px | 200% | Pass |
| Print | 1280 px | 200% | Pass |
| Close preview | 1280 px | 200% | Pass |
| Companion or adopter family name | 1280 px | 200% | Clipped text — hint cut |
| Optional keepsake welcome note | 1280 px | 200% | Pass |
| Close preview | 1280 px | 400% | Pass |
| Include Primary Photo (This Export) | 1280 px | 400% | Pass |
| Zoom out preview | 1280 px | 400% | Pass |
| 27% | 1280 px | 400% | Pass |
| Zoom in preview | 1280 px | 400% | Pass |
| Share HTML File | 1280 px | 400% | Pass |
| Save HTML File | 1280 px | 400% | Pass |
| Save PDF | 1280 px | 400% | Pass |
| Print | 1280 px | 400% | Clipped — cut by hidden panel |
| Companion or adopter family name | 1280 px | 400% | Clipped — cut by hidden panel; Clipped text — hint cut |
| Optional keepsake welcome note | 1280 px | 400% | Clipped — cut by hidden panel; Clipped text — hint cut |

#### Print preview dialog

10 controls at 390 px (style options collapsed) and 25 at 1280 px and 200% (style options open).

| Control | Width | Zoom | Result |
| --- | --- | --- | --- |
| Close preview | 390 px | 200% | Pass |
| Include Primary Photo (This Export) | 390 px | 200% | Pass |
| Zoom out preview | 390 px | 200% | Pass |
| 25% | 390 px | 200% | Pass |
| Zoom in preview | 390 px | 200% | Pass |
| Share HTML File | 390 px | 200% | Pass |
| Save HTML File | 390 px | 200% | Pass |
| Save PDF | 390 px | 200% | Pass |
| Print | 390 px | 200% | Pass |
| Style summary button (Formal Certificate · Landscape · Classic Full Tree Show) | 390 px | 200% | Clipped — cut by hidden panel |
| Close preview | 390 px | 400% | Clipped — cut by hidden panel |
| Include Primary Photo (This Export) | 390 px | 400% | Clipped — cut by hidden panel |
| Zoom out preview | 390 px | 400% | Clipped — cut by hidden panel |
| 25% | 390 px | 400% | Clipped — cut by hidden panel |
| Zoom in preview | 390 px | 400% | Clipped — cut by hidden panel |
| Share HTML File | 390 px | 400% | Clipped — cut by hidden panel |
| Save HTML File | 390 px | 400% | Clipped — cut by hidden panel |
| Save PDF | 390 px | 400% | Clipped — cut by hidden panel |
| Print | 390 px | 400% | Clipped — cut by hidden panel |
| Style summary button (Formal Certificate · Landscape · Classic Full Tree Show) | 390 px | 400% | Clipped — cut by hidden panel |
| Include Primary Photo (This Export) | 1280 px | 200% | Pass |
| Zoom out preview | 1280 px | 200% | Pass |
| 58% | 1280 px | 200% | Pass |
| Zoom in preview | 1280 px | 200% | Pass |
| Share HTML File | 1280 px | 200% | Pass |
| Save HTML File | 1280 px | 200% | Pass |
| Save PDF | 1280 px | 200% | Pass |
| Print | 1280 px | 200% | Pass |
| Close preview | 1280 px | 200% | Pass |
| Style summary button (Formal Certificate · Landscape · Classic Full Tree Show) | 1280 px | 200% | Pass |
| Landscape (11×8.5) | 1280 px | 200% | Pass |
| Portrait (8.5×11) | 1280 px | 200% | Pass |
| Pedigree print color preset | 1280 px | 200% | Pass |
| Pedigree border style | 1280 px | 200% | Pass |
| Pedigree layout preset | 1280 px | 200% | Pass |
| Classic Full Tree | 1280 px | 200% | Pass |
| Grand Champion Cert | 1280 px | 200% | Pass |
| Family Photo Keepsake | 1280 px | 200% | Pass |
| Deep 8-Gen Ledger | 1280 px | 200% | Pass |
| Laser Ink Saver | 1280 px | 200% | Pass |
| Show Weights | 1280 px | 200% | Clipped — cut by hidden panel |
| ARBA lbs.oz (10.04) | 1280 px | 200% | Clipped — cut by hidden panel |
| Upload Farm Logo | 1280 px | 200% | Clipped — cut by hidden panel |
| Breeder Signature Footer | 1280 px | 200% | Clipped — cut by hidden panel |
| Optional breeder website or contact footer line | 1280 px | 200% | Clipped — cut by hidden panel; Clipped text — hint cut |
| Close preview | 1280 px | 400% | Pass |
| Include Primary Photo (This Export) | 1280 px | 400% | Pass |
| Zoom out preview | 1280 px | 400% | Pass |
| 27% | 1280 px | 400% | Pass |
| Zoom in preview | 1280 px | 400% | Pass |
| Share HTML File | 1280 px | 400% | Pass |
| Save HTML File | 1280 px | 400% | Pass |
| Save PDF | 1280 px | 400% | Pass |
| Print | 1280 px | 400% | Clipped — cut by hidden panel |
| Style summary button (Formal Certificate · Landscape · Classic Full Tree Show) | 1280 px | 400% | Clipped — cut by hidden panel |
