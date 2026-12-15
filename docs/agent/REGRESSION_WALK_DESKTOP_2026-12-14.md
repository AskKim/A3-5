SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Regression walk desktop — 2026-12-14 (tip `e0ef595a8`)

**Tip built and walked:** `e0ef595a8c7811993221a3f3ae1fcfbd67ca8dab` (`origin/main`, "Merge remote-tracking branch 'origin/queue-1797303635756-fb85bd7'")
**Date:** 2026-12-15
**Last-Edited Timestamp:** 2026-12-15
**Branch:** `regression-walk-desktop-2026-12-14`, cut from that tip

## PART 1 — FOR HUMANS

This is a report-only desktop walk, the same seven checks as the 2026-12-14 phone walk [`REGRESSION_WALK_2026-12-14.md`](./REGRESSION_WALK_2026-12-14.md), at 1280×900. I fetched `origin/main` fresh, built the exact tip `e0ef595a8`, and walked the seven screens in a real browser. No app code was changed. All seven pass at 1280×900.

| # | Check | Result | Evidence, one line |
| --- | --- | --- | --- |
| 1 | Herd chip row (`Active (n)`, `Sex`, `Bucks (n)`, `Does (n)`, `Age`, `Flags`); `Bucks` narrows the list to matching rows | PASS | Row read `Active (11)`, `Sex`, `Bucks (5)`, `Does (6)`, `Age`, `Kits (0)`, `Juniors (4)`, `Adults (7)`, `Flags`, `Sample`; `Archived (282)` is the other status option. Pressing `Bucks (5)` gave `Viewing 1–5 of 5` and all five rows read `Buck` (`Copper Creek Blaze`, `Copper Creek Firestorm`, `Copper Creek Rabbitry Cinder Cross`, `Copper Creek Rabbitry Onyx`, `Copper Creek Rabbitry Regent`). No `Filter:` label (count `0`), the same facet row the phone walk recorded. |
| 2 | Archived with nothing archived: its own sentence, and no `Register First Rabbit` button | PASS | `Active (1)`, `Archived (0)`; sentence `No rabbit has been archived yet. Retired, sold and deceased records show here.`; `Register First Rabbit` count `0`. |
| 3 | Sample data: press the add button twice; counts match the species row counts (Goat 326, Alpaca 358) | PASS | One press in the Goat hub and one in the Alpaca hub. Goat hub: `Delete Testing Data (326)`, toast `Loaded 6-generation testing dataset for Goat.`, `Goat Herd 293 (11 active)`; Home strip `Sample data: 326 records across 1 species`, Goat card badge `SAMPLE · 326`. Alpaca hub: `Delete Testing Data (358)`, toast `Loaded 6-generation testing dataset for Alpaca.`, `Alpaca Herd 324 (12 active)`; Home strip `Sample data: 684 records across 2 species`, Goat card `SAMPLE · 326`, Alpaca card `SAMPLE · 358`; menu `Remove Goat sample data` `326`, `Remove Alpaca sample data` `358`, `Remove all sample data` `684`. |
| 4 | CSV import of `willow-lane-rabbits.csv`: preview weight count, merge button's words, toast | PASS | Preview `Animals & Ancestors 5 / 6 parent links`, `Weights & Care Logs 5 / 0 care logs · 0 scheduled chores`; button `Merge 5 Animals Into Workspace`; toast `Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.` |
| 5 | Manual offline on: the bar's words, and Settings still opens | PASS | Visible header bar reads `Manual Offline — work saved here` (232×26 at left 865, top 15, inside the 1280 window). The phone sentence bar `Manual Offline — network held, work saved here.` is present in the DOM but `display: none` (`lg:hidden`) at 1280. Settings button visible and enabled; pressing it opened `/settings/` with heading `Settings & Preferences`. |
| 6 | Pedigree at desktop width: opens at 100% with the whole chart on screen, and controls sit ABOVE the tree | PASS | Zoom `100%`, transform `matrix(1, 0, 0, 1, 0, 0)`, subject `Cinnamon Hollow Ember (NZR-104) — Doe`; chart canvas 902×632 opened in the 1230×594 tree viewport with `scrollWidth 1230 = clientWidth 1230` (the whole chart width fits, no horizontal pan); controls card `156–303.5` sits above chart card `319.5–996` and tree viewport top `401`. The viewport scrolls vertically (`scrollHeight 664` vs `clientHeight 594`) and the chart card bottom is below the 900 px window, the same desktop layout the 2026-12-14 state pages recorded. |
| 7 | Print dialog: four doors `Share Web Page`, `Save Web Page`, `Save PDF`, `Print`, none clipped | PASS | Each door present once: `Share Web Page` (left 989–1131, top 67–105), `Save Web Page` (left 771–908, top 113–151), `Save PDF` (left 916–1018, top 113–151), `Print` (left 1026–1103, top 113–151); old labels `Share .HTM`, `Download .HTM`, `Download .PDF`, `Print / Save PDF` all count `0`; `anyClipped false` (each `scrollWidth = clientWidth`, `scrollHeight = clientHeight`). The dialog title is full here: `5-Generation Pedigree — Cinnamon Hollow Ember`. |

**Note on step 5:** the two Manual Offline sentences differ on purpose because the phone sentence is `lg:hidden` at 1280, and a keeper reading both would see two different promises; the words are left unchanged.

Screenshots are in [`docs/screenshots/regression-walk-desktop-2026-12-14/`](../screenshots/regression-walk-desktop-2026-12-14/), 14 PNGs at 1280×900. The primary frames are `01-herd-chips-1280.png`, `01-herd-bucks-1280.png`, `02-archived-empty-1280.png`, `03-goat-sample-hub-1280.png`, `03-alpaca-sample-hub-1280.png`, `03-home-after-goat-1280.png`, `03-sample-counts-1280.png`, `04-csv-preview-clean-1280.png`, `04-csv-merge-button-1280.png`, `04-csv-toast-clean-1280.png`, `05-offline-bar-1280.png`, `05-offline-settings-1280.png`, `06-pedigree-chart-1280.png`, and `07-print-doors-1280.png`.

### What I pressed, step by step

1. Fresh Rabbit sample workspace → Herd. Read the chip row, pressed `Bucks (5)`, read `Viewing 1–5 of 5` and the five row buttons.
2. Fresh empty Rabbit workspace → Herd → `Register First Rabbit` → name `Desk Doe` → `Save Rabbit` → Herd status `Archived`.
3. Fresh empty Rabbit workspace → Settings → `Add Livestock` → `Goat (150d)` → `Add Livestock`; then `Add Livestock` → `Alpaca (345d)` → `Add Livestock`. All Species → `Open Goat hub` → `Add sample data`; All Species → `Open Alpaca hub` → `Add sample data`; All Species → `Remove sample data — choose a species or all`.
4. Fresh empty Rabbit workspace → `Open Import / Export Hub (Backups, Restore & Sync)` → the `Select CSV / JSON / .ZIP File(s)` file input → `willow-lane-rabbits.csv` → `Merge 5 Animals Into Workspace`.
5. Fresh Rabbit sample workspace → Settings → `Developer` → `Open All Sections` → `Enable Manual Offline Mode` → All Species → Settings.
6. Fresh Rabbit sample workspace → Pedigree. Read the chart's zoom, transform, stage and viewport rectangles, and the controls card rectangle.
7. Same Pedigree screen → `Export .HTM / Print PDF`. Read the four doors and their clipping metrics.

### Three notes, none a break in the seven

- **Manual Offline has two shapes by design.** At 1280 the phone sentence bar is hidden (`display: none`, 0×0) and the header bar shows `Manual Offline — work saved here`; the sentence `Manual Offline — network held, work saved here.` is the phone shape. This matches the 2026-12-14 offline-words page.
- **The desktop chart fits in width, not in one 900 px window.** The whole 902 px chart width is on screen at 100% (`scrollWidth 1230 = clientWidth 1230`), but the tree viewport is 594 px tall with 664 px of content, and the chart card bottom is 996. The controls stay first, above the chart, as desktop requires; phone is the one that puts the tree first.
- **The print dialog title is not truncated at 1280.** At 390 px the phone walk saw `5-Generation Pedigree — Cinnamon Hollow ...`; here it reads `5-Generation Pedigree — Cinnamon Hollow Ember`.

### What this walk does not prove

- It is desktop Chromium (headless shell, 159.0.8154.6) on Linux, not a phone or a physical desktop window. Only 1280×900 was walked; other widths were not.
- Only these seven screens were walked. Other screens, import formats, and offline network requests were not.
- Sandbox setup, not an app finding: Playwright Chromium 159.0.8154.6 was installed here and `sh scripts/setup-browser-libs.sh` was run. Its detected `LIBDIR` was wrong (it reported 24 missing libraries), so Chromium started with `LD_LIBRARY_PATH=$HOME/.local/pw-libs/usr/lib/x86_64-linux-gnu` and `FONTCONFIG_FILE=$HOME/.config/fontconfig/fonts.conf`; text rendered and no Skia font abort occurred (same setup as the phone walk).

## PART 2 — FOR AI / DEVELOPERS

### The job

| Item | Value |
| --- | --- |
| Chat | `freebuff/d3fc69859ebb56eeced05e0c` |
| Branch | `regression-walk-desktop-2026-12-14`, cut from `origin/main` at `e0ef595a8c7811993221a3f3ae1fcfbd67ca8dab` |
| `main` tip built | `e0ef595a8c7811993221a3f3ae1fcfbd67ca8dab`, read with a fresh fetch; `dist/build.json` is `{"entry":"assets/index-B5JEsb8T.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-15T03:10:49.277Z","commit":"e0ef595a","dev":false}` |
| Build | `npm ci`, then `npm run build`; `dist/` copied to `/tmp/walk-d3fc/serve` and served with `python3 -m http.server 3018 --bind 127.0.0.1` (base `/`) |
| Browser | Playwright Chromium 159.0.8154.6 (headless shell, `chromium-headless-shell` 1255), viewport 1280×900, `deviceScaleFactor 1`, `chromium.launchPersistentContext`; `LD_LIBRARY_PATH=$HOME/.local/pw-libs/usr/lib/x86_64-linux-gnu` and `FONTCONFIG_FILE=$HOME/.config/fontconfig/fonts.conf` |
| Profiles | `walk-a` (steps 1, 6, 7), `walk-b` (step 2), `walk-c` (step 3), `clean-import` (step 4), `walk-d` (step 5) |
| Screenshots | `docs/screenshots/regression-walk-desktop-2026-12-14/`, 14 PNGs, all 1280×900 |
| App code, tests, gates, deploy files | Untouched. This branch carries the report, its `docs/README.md` row, and the screenshots only. |
| Console / page errors | None recorded in any of the five profiles. |

### The exact strings, per step

1. Chip row in order: `Active (11)`, `Sex`, `Bucks (5)`, `Does (6)`, `Age`, `Kits (0)`, `Juniors (4)`, `Adults (7)`, `Flags`, `Sample`; status options `Active (11)`, `Archived (282)`; after `Bucks (5)`: `Viewing 1–5 of 5`; five rows each contain `Buck` (`Copper Creek Blaze` `NZR-302` `Buck · New Zealand Red · Junior · Hutch R-08`, `Copper Creek Firestorm`, `Copper Creek Rabbitry Cinder Cross`, `Copper Creek Rabbitry Onyx`, `Copper Creek Rabbitry Regent`); `filterLabelCount 0`.
2. `Active (1)`, `Archived (0)`; `No rabbit has been archived yet. Retired, sold and deceased records show here.`; `Register First Rabbit` count `0`.
3. `Goat (150d)`, `Alpaca (345d)`; `Goat Herd 293 (11 active)`, `Delete Testing Data (326)`, `Loaded 6-generation testing dataset for Goat.`; `Alpaca Herd 324 (12 active)`, `Delete Testing Data (358)`, `Loaded 6-generation testing dataset for Alpaca.`; Home strip after Goat `Sample data: 326 records across 1 species`; after Alpaca `Sample data: 684 records across 2 species`; cards `Goat SAMPLE · 326`, `Alpaca SAMPLE · 358`; menu items `Remove Goat sample data` `326`, `Remove Alpaca sample data` `358`, `Remove all sample data` `684`.
4. `Animals & Ancestors` / `5` / `6 parent links`; `Weights & Care Logs` / `5` / `0 care logs · 0 scheduled chores`; `Merge 5 Animals Into Workspace`; toast `Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.`
5. Visible header bar `Manual Offline — work saved here` at width `232`, height `26`, left `865`, top `15`; phone sentence bar `Manual Offline — network held, work saved here.` has `display: none`, width `0`, height `0`; Settings button visible and enabled → URL `/settings/`, heading `Settings & Preferences` visible (count `1`).
6. `zoomText 100%`, `transform matrix(1, 0, 0, 1, 0, 0)`, `subject Cinnamon Hollow Ember (NZR-104) — Doe`; `controlsCard top 156 / bottom 303.5`; `chartCard top 319.5 / bottom 996`; `viewport top 401 / bottom 995 / 1230×594`, `clientWidth 1230`, `scrollWidth 1230`, `clientHeight 594`, `scrollHeight 664`; `stage 902×632`, left `41`, top `417`, bottom `1049`; `scrollY 0`, `innerWidth 1280`, `innerHeight 900`.
7. Doors: `Share Web Page` (count `1`, left 989, top 67, 142×38, scroll 140/140 × 36/36), `Save Web Page` (count `1`, left 771, top 113, 137×38, 135/135 × 36/36), `Save PDF` (count `1`, left 916, top 113, 102×38, 100/100 × 36/36), `Print` (count `1`, left 1026, top 113, 77×38, 77/77 × 38/38); `anyClipped false`; old labels count `0`; title `5-Generation Pedigree — Cinnamon Hollow Ember`.

### Result

All seven checks pass at 1280×900. The only phone FAIL in the 2026-12-14 walk, the missing `Filter:` label on the Herd chip row, is still true here as a wording state (`filterLabelCount 0`), and the requested desktop chip row reads as the Sex and Age facet groups named in step 1. Nothing was fixed in this run.
