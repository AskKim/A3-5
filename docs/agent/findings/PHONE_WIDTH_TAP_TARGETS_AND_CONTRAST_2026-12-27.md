SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Phone-width tap targets and contrast — 2026-12-27

**Last-Edited Timestamp:** 2026-12-27

## PART 1 — FOR HUMANS

Shape 21 look job on the keeper build, online, at 390 × 844 and 360 × 800. It walks; it changes
no app code, adds no test, takes no screenshots and adds no cached file.

Build walked: keeper build `assets/index-BAz8Toyv.js`, fresh `origin/main` `ee447ef77`, base `/`,
built with `env -u DEV_PAGES_REPO -u GITHUB_REPOSITORY=AskKim/A3-5 npx vite build --base /`
(precache 120 entries). Workspace: Getting Started sample Rabbit herd (293 animals, 327 records).

The homepage up-down arrows are an accepted override (decision `2026-12-26`, Kim's ruling); they
were disabled at 24 × 24 with one species and are not counted as defects.

### What was walked

Both widths: Home (menu closed), the open Menu panel, Getting Started steps 1–3 (390), Species Hub
(`/dashboard/`), Herd list (`/herd/`), one animal profile, the Edit animal dialog, the Add Rabbit
dialog and form, Tasks list and Add Task form, Breeding list, the Update Kindling dialog, Pedigree,
the pedigree print preview dialog, Memo Pad, Bench, Import / Export, Settings with all six sections
open, and Development with all sections open.

Hidden modules omitted from the keeper build were not walked: admin, calendar, crm, e-legs,
economics, feed, genetics, growth, journal, judge, prompts, reports, shows, suggestions, workflows.

### The numbers

- **102 distinct enabled controls under 44 px**: 99 at 390 × 844, 102 at 360 × 800 (three more
  fail only at 360: the two Species Hub stat buttons and the preview fit toggle).
- **Contrast: 0 failures** at either width across every walked screen and dialog. Text and
  placeholders were measured at 4.5:1, large text and icons at 3:1. Lowest text pair seen was
  4.56:1 (muted `#645f57` on terracotta-tint `#e8d8cb`, Home week card). No placeholder or icon
  fell below its floor.
- **Controls closer than 8 px to another control** are listed in row 15.

### Findings, worst first

| # | Screen | Control | Size at 390 × 844 | Size at 360 × 800 |
| --- | --- | --- | --- | --- |
| 1 | Animal profile | Dam link `Copper Creek Crimson Clover (NZR-202)` | 232.6 × 16 | 213.2 × 14.7 |
| 2 | Animal profile | Parent links `Timberline Sterling N1-1 (NZR-N101) [Archived]` and `Ironwood Celeste N1-2 (NZR-N102) [Archived]` | 296 × 40 | 266 × 15.7 |
| 3 | Pedigree | 15 ancestor card buttons `Name — Click to focus` (N3-1…N3-8, N2-1…N2-4, N1-1, N1-2, Cinnamon Hollow Ember) | 142.8–168 × 24 (some 27.5–30) | 142.8–168 × 24 (some 27.5) |
| 4 | Species Hub (`/dashboard/`) | `Rabbit Herd 293 (11 active)` and `Kindlings 2 active` — 360 only; at 390 they are 169 × 45. Both lack the `min-h-[44px]` that `Open Tasks 5` has | 169 × 45 (pass) | 312 × 28.5 |
| 5 | Home | `Open Rabbit hub` | 108.1 × 24 | 86.1 × 24 |
| 6 | Home | `Go to Rabbit tasks` 60.8 × 28; `View Breeding` 97 × 32; `Open Rabbit memo pad` 58.7 × 36 (55.7 × 36 at 360) | as shown | as shown |
| 7 | Pedigree toolbar | `3 Gen`…`8 Gen` 50.1–53.9 × 34; `Export .HTM / Print PDF` 181.4 × 38 (170.3 at 360); blank write-in template 133.1 × 38 (125.9 at 360); `Expand Known Gen 4+ (8)` 157.4 × 30; `Expand All Gen 4+` 116 × 30; `No repeated linebred ancestors…` 87.4 × 34 (82 at 360); `Highlight Gen 0–3 nodes…` 79.6 × 34 (74.8 at 360); `Fit` 36.6 × 34; `Zoom out pedigree` 34 × 34; `Reset zoom to 100%` 46.8 × 34; `Zoom in pedigree` 34 × 34; 8 `Expand generation 4 plus ancestors for …` buttons 66 × 28 (70.8 at 360); subject select `♀ Copper Creek Crimson Clover (NZR-202)` 269.9 × 34 (249.5 at 360) | as shown | as shown |
| 8 | Memo Pad | 28 controls: scope select 131 × 38 (104 at 360); `Saved` 84.3 × 38; `Write` 75 × 34; `Formatted View` 136.7 × 34; `Bold`, `Italic`, `Heading`, `Bullet List`, `Checklist Item`, `Insert Date` 36 × 34 each; `Toggle emoji buttons` 71.8 × 34; `Clear Pad` 94.5 × 34; 16 emoji buttons (`Insert Rabbit emoji` … `Insert Star emoji`) 34 × 32 (32 × 32 at 360) | as shown | as shown |
| 9 | Bench | 9 controls: `Entry date` 164 × 38 (123 at 360); `Herd Group` select 322 × 42 (292 at 360); `Quick Jump / Filter` search 322 × 42 (292 at 360); filter chips `All Fields` 74.7 × 36, `Weights` 73.9 × 36, `BCS` 51.4 × 36, `Nail Trim` 73.7 × 36; `Auto-advance to next unlogged animal` label 246.3 × 24; `Custom (1–9)` BCS input 112 × 36 | as shown | as shown |
| 10 | Update Kindling dialog | 11 controls at 40 px high: `Close Update Kindling dialog` 40 × 40; status select 167 × 40 (316 at 360); birth date 167 × 40 (316 at 360); weaned date 346 × 40 (316 at 360); four count inputs 80.5 × 40 (316 at 360); `Breeding Certificate` 166.5 × 40; `Cancel` 74.5 × 40; `Save kindling outcome` 171.1 × 40 | as shown | as shown |
| 11 | Edit animal dialog | two `Clear` date buttons 27.8 × 44; `Delete Animal` 113.1 × 42 (106.5 × 42 at 360) | as shown | as shown |
| 12 | Pedigree print preview dialog | `Toggle fit width / 100%` — 360 only (at 390 it is 44 × 44) | pass | 41.8 × 44 |
| 13 | Animal profile | `Start a breeding` | 140.9 × 40 | 133.2 × 40 |
| 14 | All other walked states | 0 controls under 44 px: Getting Started steps 1–3, Herd list, Add Rabbit form, Tasks list, Add Task form, Breeding list, Import / Export, Settings all open, Development all open, Menu panel | 0 | 0 |
| 15 | Gaps under 8 px | Home metric chips `Species`, `Gestations`, `Open Tasks`, `Startup`: 2 px apart. Menu panel rows (8 buttons, 238 × 44): 4 px apart. Memo formatting toolbar and its 16 emoji buttons: 4 px apart (5.7 px diagonal). Install-app banner at 360 (install link and `Dismiss install offer`): 4 px. Species Hub stat rows `Rabbit Herd…`, `Kindlings…`, `Open Tasks…`: 4–5.7 px. Species Hub pairing card button and its `Edit pairing` button: 6 px; `Record Kindling` and `Mark expected kindling as missed or false`: 6 px. Pedigree toolbar toggles and zoom buttons: 6 px. Preview dialog toolbar buttons (photo toggle, zoom, fit, Share, Save HTML, Save PDF, Print): 6 px. Breeding `Or type a new name` and `Search Sire (Buck)` / `Search Dam (Doe)`: 6 px. Bench filter chips and keypad digits 0–9: 6 px. Import / Export `Restore Backup Copy (Fallback)` and `Delete IndexedDB Backup Copy`: 6 px. Settings `5 Gen` / `6 Gen` and the reminder-timing chips: 6 px. Development section cards and `3 Days` / `7 Days` / `14 Days`: 6 px. Edit and Add animal `Buck` / `Doe` / `Unknown` chips: 6 px. Bottom tab bar `All Species`, `Dashboard`, `Herd`, `Breeding`, `Pedigree`: 0 px (segmented tabs, 76 × 55 at 390 and about 68 × 55 at 360, so no thumb miss) | as shown | as shown |

### Next job this walk reveals

Fix the four Home links and the Pedigree/Memo/Bench/Animal/Kindling under-44 controls listed in
rows 1–13; the 360-only Species Hub stat collapse (row 4) and preview fit toggle (row 12) are the
smallest fixes.

## PART 2 — FOR AI / DEVELOPERS

- Method: headless Chromium at 390 × 844 and 360 × 800 on the local keeper build served at the
  chat preview URL, online. Interactive candidates were `a[href]`, `button`, `input`, `select`,
  `textarea`, `summary` and ARIA button/link/tab/checkbox/radio/switch/menuitem/option; disabled,
  hidden and `aria-disabled="true"` controls were skipped; checkbox/radio inputs were measured by
  their label box. Under-44 means width < 44 or height < 44 CSS px.
- Gaps: edge-to-edge distance between control rects, excluding ancestor/descendant pairs and the
  fixed bottom tab bar when it overlapped scrolled content.
- Contrast: computed `color` with ancestor `opacity` and alpha-composited ancestor backgrounds
  (including any background image presence), thresholds 4.5:1 normal text and placeholders, 3:1
  large text and SVG icons. Runs covered both widths on every route and key dialog.
- Accepted overrides not raised: Home `Move Rabbit up` / `Move Rabbit down` (24 × 24, decision
  `2026-12-26-home-up-down-arrow-tap-target-override`).
- This page is a report only; no code, test, cached asset or screenshot was added. No dated state
  page was written.
