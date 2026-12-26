SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 21 — tap targets and contrast at phone width (2026-12-25)

**Last-Edited Timestamp:** 2026-12-26

**Job:** idle work shape 21 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Tap targets and contrast at phone width. Done when every control a thumb would miss is named with its size." Look only: no app code, no test, no gate, no prompt, no workflow file, no `AGENTS.md`.

**Base and build stamp:** clean `main` on `AskKim/A3-5` at **`7d8f879cc`**, keeper build from `npm run build` at **`builtAt` `2026-12-25T23:05:27.724Z`**, entry **`assets/index-D30rGmgP.js`**, `appVersion` `0.1.0-alpha.4`, `dev: false`, served from `dist/` on port 3023, measured in headless Chromium 159 with Playwright at **390 × 844, touch on**, fresh sample Rabbit herd (11 active animals).

## PART 1 — FOR HUMANS

### Count line

**317 control appearances checked across 8 screens, 0 too small, 0 low-contrast text, 116 low-contrast control edges (1.24:1 to 1.59:1 vs the 3:1 line).**

Screens covered: home, herd list, animal record (`Copper Creek Firestorm`), edit animal form (with both `More details (optional)` sections open), add animal form, breeding, tasks, settings.

### What is fine

- **No control a thumb would miss.** Every button, link, input, select and summary is at least 48 px high. The only visibly small boxes are native checkboxes: 20 × 20 px on the herd list and 13 × 13 px on breeding and the add/edit forms. Each one sits inside a clickable `<label>` whose box is 44 to 117 px high (144 to 290 px wide), so the touch target meets 44 × 44. `Select All Shown (11)` has a 145 × 48 label; each `Select <animal>` row has a 48 × 48 label.
- **No low-contrast text.** Every visible text run passes its line: normal text 4.5:1, large text 3:1. The lowest measured text ratio is **4.56:1** (home and settings).
- The primary green buttons (`Edit` 71 × 48, `+ Add Photos` 122 × 48) have a 6.94:1 fill against their background.

### What fails: low-contrast control edges, worst first

All of these are controls whose only boundary is the 1 px `rgb(205, 196, 183)` border on the cream surface. Measured border against its own background; every one misses the **3:1 control-edge line**.

| # | Screen | Control by its visible words (width × height, measured ratio) | Pass line missed |
| --- | --- | --- | --- |
| 1 | Home | `Clear Alert` (78 × 48, **1.24:1**), `Ignore Permanently` (124 × 48, **1.24:1**), `Settings` (91 × 48, 1.43:1), `Add Species (Configure Livestock & Prefix in Settings)` (366 × 58, 1.43:1), `Open Import / Export` (366 × 48, 1.43:1), `Open Memo Pad` (105 × 48, 1.59:1), `Close Rabbit memo reminder` (48 × 48, 1.59:1) | 3:1 control edge |
| 2 | Edit animal form | `Settings` (91 × 48, 1.43:1), `Back` (86 × 48, 1.43:1), `Move to Archived` (138 × 48, 1.43:1), `Move to Species` (134 × 48, 1.43:1), `Rabbit` species picker (271 × 48, 1.59:1), `Pedigree` (98 × 48, 1.59:1), `Print or save PDF` (141 × 48, 1.59:1), `Birth Certificate` (136 × 48, 1.59:1), `+ Add Photos` text area (332 × 83, 1.59:1), `Log weight or care` (133.9 × 48, 1.59:1), fields: `Copper Creek Firestorm` (324 × 48), `NZR-201` (324 × 48), status select (324 × 48), `New Zealand` (324 × 48), `Red` (324 × 48), `Weight` (324 × 48), `Weight unit` (324 × 48), `Search Sire (Buck)` (290 × 48), `Search Dam (Doe)` (290 × 48), `REG-NZR-9201` (290 × 48), `Copper Creek Rabbitry` (290 × 48), `My Workspace` (290 × 48), notes (290 × 63.7), `+ Choose photos` (144 × 48), `Delete Animal` (113 × 48), `Cancel` (74 × 48) — all 1.59:1 | 3:1 control edge |
| 3 | Add animal form | `Settings` (91 × 48, 1.43:1), `Back` (86 × 48, 1.43:1), `Move to Archived` (138 × 48, 1.43:1), `Move to Species` (134 × 48, 1.43:1), `Rabbit` species picker (271 × 48, 1.59:1), `Pedigree` (98 × 48, 1.59:1), `Print or save PDF` (141 × 48, 1.59:1), `Birth Certificate` (136 × 48, 1.59:1), `+ Add Photos` text area (332 × 83, 1.59:1), `Log weight or care` (133.9 × 48, 1.59:1), fields: `e.g. Copper Creek Ruby Rose` (324 × 48), `Ear Number, e.g. NZR-301` (324 × 48), status select (324 × 48), breed select `_r_0_-breed` (324 × 48), `e.g. Red` (324 × 48), `Weight` (324 × 48), `Weight unit` (324 × 48), `Search Sire (Buck)` (290 × 48), `Search Dam (Doe)` (290 × 48), `_r_0_-reg` (290 × 48), `_r_0_-breeder` (290 × 48), `_r_0_-owner` (290 × 48), `_r_0_-notes` (290 × 63.7), `+ Choose photos` (144 × 48), `Cancel` (74 × 48) — all 1.59:1 | 3:1 control edge |
| 4 | Settings | `Settings` (91 × 48, 1.43:1), colour swatch buttons `Primary Action Fill`, `Warm Copper / Dam Chip`, `Sire / Male Accent`, `Parchment Background`, `Card & Panel Surface` (each 48 × 48, 1.43:1), `Back to All Species` (176 × 48, 1.59:1), `Collapse top quick links & status` (132 × 48, 1.59:1), `Jump to Farm & Breeder Identity`, `Jump to Species & Pedigree Standards`, `Jump to Calendar Integration & Task Alarms`, `Jump to Device Storage, Photos & Memory`, `Jump to Backup, Install & Shortcuts` (each 324 × 48, 1.59:1), five theme cards `Original Woodland & Copper`, `Heritage Red`, `Harvest Meadow & Ochre`, `Homestead Espresso & Sage`, `Accessible High Contrast` (each 324 × 85, 1.59:1), `About The Free Pedigree Project` (86 × 48, 1.59:1) | 3:1 control edge |
| 5 | Breeding | `Settings` (91 × 48, 1.43:1), `Breeding Calendar` (183 × 48, 1.43:1), `Rabbit` species picker (271 × 48, 1.59:1), `Search Sire (Buck)` (316 × 48), `Search Dam (Doe)` (316 × 48), date field `2026-12-25` (316 × 48), status select (316 × 48), `Breeding notes` (316 × 63.7), `Filter breeding ledger` (316 × 48), `Filter breeding status` (260 × 48), two `Record births / counts for …` buttons (each 156 × 48), `Generate printable breeding certificate` (161 × 48) — all 1.59:1 | 3:1 control edge |
| 6 | Animal record | `Settings` (91 × 48, 1.43:1), `Back` (86 × 48, 1.43:1), `Move to Archived` (138 × 48, 1.43:1), `Move to Species` (134 × 48, 1.43:1), `Rabbit` species picker (271 × 48, 1.59:1), `Pedigree` (98 × 48, 1.59:1), `Print or save PDF` (141 × 48, 1.59:1), `Birth Certificate` (136 × 48, 1.59:1), `+ Add Photos` area (332 × 83, 1.59:1), `Log weight or care` (133.9 × 48, 1.59:1) | 3:1 control edge |
| 7 | Tasks | `Settings` (91 × 48, 1.43:1), `Back to Rabbit Hub` (178 × 48, 1.43:1), `Done` (57 × 48, 1.43:1), `All` (48 × 48, 1.43:1), the two print buttons (159 × 48 and 119 × 48, 1.43:1), `Clear outdated and overdue tasks` (220 × 48, 1.43:1), `Rabbit` species picker (271 × 48, 1.59:1), `Copper Creek Crimson Clover` (175 × 48, 1.59:1) | 3:1 control edge |
| 8 | Herd list | `Settings` (91 × 48, 1.43:1), `Search Rabbit …` (366 × 48, 1.43:1), `Sort herd list` (257 × 48, 1.43:1), `Herd breed view` (284 × 48, 1.43:1), `Rabbit` species picker (271 × 48, 1.59:1), `Sex` (108 × 48, 1.59:1), `Age` (113 × 48, 1.59:1) | 3:1 control edge |

**Not checked / limits:** settings sections are taken in their default folded state; the script's expand attempt did not open them. Print previews, open modals other than the add/edit animal forms, and other modules are outside this walk. No screen failed to render. Console showed 0 errors.

### Landing

**Commit:** `bd0421f34` (this page, `docs/README.md` row and `docs/agent/LIVE_DOCS.txt` line only). **Merge on `main`:** `8d3bc601b`. **Train wait:** 96 seconds.

## PART 2 — FOR AI / DEVELOPERS

**Method.** One headless Chromium 159 context (Playwright 1.65.1) at 390 × 844, `hasTouch: true`, `isMobile: true`, against the keeper `dist/` served on port 3023. Getting Started finished with the sample mode radio (`getting-started-mode=sample`), then each screen was opened by its route (`/`, `/herd/`, `/breeding/`, `/tasks/`, `/settings/`) or by click (herd row `Copper Creek Firestorm`, `Edit`, `Add Rabbit` → `Keep both`). For each screen the script read every visible `button`, `a[href]`, `input`, `select`, `textarea`, `summary` and ARIA button/tab/link/checkbox/switch: bounding rect, computed border width/colour, effective background by compositing ancestor backgrounds, and for checkboxes the nearest `<label>` rect. Text contrast walked every visible text node with a range rect, resolved its computed colour over its composited background, and compared to 4.5:1 (normal) or 3:1 (font ≥ 24 px, or ≥ 18.66 px bold). Edge ratios are the 1 px border colour `rgb(205, 196, 183)` (or alert-button border) against the parent background: 1.24:1 on the warm alert surface `rgb(250, 245, 235)`, 1.43:1 on `rgb(250, 245, 235)`, 1.59:1 on `rgb(242, 233, 218)`. Counts: 29 home + 41 herd + 26 animal + 59 edit + 57 add + 27 breeding + 34 tasks + 44 settings = 317 control appearances; low edges 7 + 7 + 10 + 26 + 25 + 13 + 9 + 19 = 116. Text minima: 4.56 home/settings, 5.26 herd/breeding/tasks/animal/add, 4.61 edit. No app code, test, gate, prompt, workflow, `AGENTS.md` or Pedigree file changed.

### Accessible High Contrast theme check (follow-up)

**Count line: 116 edges failing on the default theme; 0 failing with Accessible High Contrast; lowest 3.77:1. Lowest text ratio 4.67:1 (passes 4.5:1).**

Measured 2026-12-25 at 390 × 844 with touch on, same method and 8 screens as above, on keeper build `assets/index-C6ej2L8r.js` (`builtAt` `2026-12-25T23:39:16.140Z`, `commit` `52b97aa5`, `dev: false`). In Settings the script clicked the `Accessible High Contrast` theme card; the preset applied (page border token changed from `#CDC4B7` to `#807A74`, survives reload). On the page, no theme card shows a selected marker and the `Active Theme` tile still reads `Light · Warm Parchment`; only the computed colours confirm the preset.

| Screen | Edges below 3:1 | Lowest edge ratio (control) | Lowest text ratio |
| --- | --- | --- | --- |
| Home | 0 | 3.77:1 (`Card & Panel Surface` swatch) | 4.67:1 |
| Herd list | 0 | 3.77:1 (`Herd breed view`) | 5.53:1 |
| Animal record | 0 | 3.77:1 (`Move to Species`) | 5.53:1 |
| Edit animal form | 0 | 3.77:1 (`Move to Species`) | 4.83:1 |
| Add animal form | 0 | 3.77:1 (`Move to Species`) | 5.53:1 |
| Breeding | 0 | 3.77:1 (`Breeding Calendar`) | 5.53:1 |
| Tasks | 0 | 3.77:1 (`Clear outdated and overdue tasks`) | 5.53:1 |
| Settings | 0 | 3.77:1 (`Card & Panel Surface` swatch) | 4.67:1 |

**What changes:** the 1 px border colour moves from `rgb(205, 196, 183)` to `rgb(128, 122, 116)` on a button (`Back to All Species`), a text field (herd search field), and a card (theme card). The theme meets the 3:1 edge line on all 8 screens.

### Theme card selection (follow-up)

**Cause:** the Settings labels (`Active Theme` tile and Appearance panel header) were hard-coded to `isDark ? 'Dark · Woodland' : 'Light · Warm Parchment'`, and the theme cards had no selected state; both ignored the stored `customColors` preset.

**Fix:** added `resolveActiveThemeName` in `src/domain/themePalette.ts` to match the stored colours to a preset (empty means the default preset, a hand-edited colour means `Custom`), and reused it for the high-contrast check. `src/components/settings-sync/useSettingsSyncBindings.tsx` computes the active theme name. `src/components/settings-sync/AppearanceSection.tsx` marks the active card with `aria-pressed` and a sage ring. `src/components/settings-sync/SettingsOverviewPanel.tsx` shows the active theme name in the `Active Theme` tile.

**Checked:** in headless Chromium at 390 × 844 on the built keeper app, clicked `Accessible High Contrast`: its card shows `aria-pressed="true"` and the sage ring, and the `Active Theme` tile reads `Accessible High Contrast` at once and after a reload. Existing Settings and theme tests pass, plus `npx tsc --noEmit` and `npm run verify:chunks`.
