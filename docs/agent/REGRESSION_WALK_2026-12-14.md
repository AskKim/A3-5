SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Regression walk — 2026-12-14 (tip `f40d5e656`)

**Tip built and walked:** `f40d5e6562fe7f2da538543883e6e56d69001bf0` (`origin/main`, "chore(registry): auto-claim, renumber, and rebuild renders")
**Date:** 2026-12-15
**Last-Edited Timestamp:** 2026-12-15
**Branch:** `regression-walk-2026-12-14`, cut from that tip

## PART 1 — FOR HUMANS

This is a report-only walk. I fetched `origin/main` fresh, built the exact tip `f40d5e656`, and walked seven screens at 390×844 in a real browser. No app code was changed. Six steps pass. One fails: the Herd chip row no longer has its `Filter:` label, although the chips still narrow the list.

The tip is nine or more fixes past the tag walk's `84e9bb3a6`. The regression is in the chip row, and the commit that most likely caused it is `0f209f9a5 fix(herd): read the chip row as Sex and Age facets`, which landed after the tag walk and replaced the `Filter:` label with `Sex` and `Age` group labels.

| # | Check | Result | Evidence, one line |
| --- | --- | --- | --- |
| 1 | Herd chip row: `[ Active (n) ▾ ] Filter: Bucks (n) Does (n)`; chips narrow the list | **FAIL** | Row read `Active (11)`, `Archived (282)`, `Sex`, `Bucks (5)`, `Does (6)`, `Age`, `Kits (0)`, `Juniors (4)`, `Adults (7)`, `Flags`, `Sample`; there is no `Filter:` label. `Bucks (5)` gave `Viewing 1–5 of 5` and all five rows were male; `Does (6)` gave `Viewing 1–6 of 6` and all six rows were female. The chips work; the requested label is gone. |
| 2 | Archived with nothing archived: its own sentence, no `Register First Rabbit` | PASS | `Archived (0)`; `No rabbit has been archived yet. Retired, sold and deceased records show here.`; `Register First Rabbit` count `0`. |
| 3 | Sample data: press `Add <species> sample data` twice; counts match Goat 326 and Alpaca 358 | PASS | Two presses total, one in the Goat hub and one in the Alpaca hub. Goat: `Delete Testing Data (326)`, Home `Sample data: 326 records across 1 species`. Alpaca: `Delete Testing Data (358)`, Home `Sample data: 684 records across 2 species`; menu `Remove Goat sample data 326`, `Remove Alpaca sample data 358`, `Remove all sample data 684`. |
| 4 | CSV import of `willow-lane-rabbits.csv`: weight count, button names animals, toast names what landed | PASS | Clean Rabbit workspace: preview `Animals & Ancestors 5 / 6 parent links`, `Weights & Care Logs 5 / 0 care logs · 0 scheduled chores`; button `Merge 5 Animals Into Workspace`; toast `Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.` |
| 5 | Manual offline: bar reads `Manual Offline — network held, work saved here.`; Settings pressable | PASS | Bar text exact, `clientWidth 275` / `scrollWidth 275` (not clipped); Settings visible at `left 287`, `right 378` inside `innerWidth 390`, enabled; pressing it opened `/settings/` with title `Settings & Preferences`. |
| 6 | Pedigree: how far down the chart starts; opens at 100% with readable names | PASS | Chart starts `699.5 px` down the document (`chartViewportTop 699.5`, `chartHeight 472.6`, `chartWidth 364`); zoom `100%`, `transform scale(1)`; subject `Cinnamon Hollow Ember`, font `10.5 px`, name `clientWidth 126` / `scrollWidth 126` (not clipped). |
| 7 | Certificate/pedigree print dialog: four doors, no clipped label | PASS | Doors read `Share Web Page`, `Save Web Page`, `Save PDF`, `Print`; old labels `Share .HTM`, `Download .HTM`, `Download .PDF`, `Print / Save PDF` all count `0`; `anyClipped false`. The four door labels are not clipped. |

**Decision amended 2026-12-14:** the row `2026-12-14-herd-chips-are-filters-not-a-breakdown` now records that `0f209f9a5` grouped the chips under `Sex`, `Age` and `Flags`, replacing the single `Filter:` label; the row and the app no longer disagree, and the measurement above stands as written.

Screenshots are in [`docs/screenshots/regression-walk-2026-12-14/`](../screenshots/regression-walk-2026-12-14/), 16 PNGs at 390×844. The primary frames are `01-herd-chips-390.png`, `02-archived-empty-390.png`, `03-sample-counts-390.png`, `04-csv-preview-clean-390.png`, `04-csv-toast-clean-390.png`, `05-offline-bar-390.png`, `06-pedigree-chart-390.png`, and `07-print-doors-390.png`.

### What I pressed, step by step

1. Fresh Rabbit sample workspace → Herd. Read the chip row, pressed `Bucks (5)`, read `Viewing 1–5 of 5` and the five rows, pressed `Does (6)`, read `Viewing 1–6 of 6` and the six rows.
2. Fresh Rabbit workspace with one active rabbit and nothing archived → Herd status `Archived (0)`.
3. Fresh Rabbit sample workspace → Settings → Add Livestock `Goat (150d)` and `Alpaca (345d)` → Home → Goat hub → `Add sample data`; then Alpaca hub → `Add sample data`. The button is replaced by `Delete Testing Data (count)` after one press in each hub.
4. Fresh empty Rabbit workspace → Import / Export Hub → `Select CSV / JSON / .ZIP File(s)` → `willow-lane-rabbits.csv` → `Merge 5 Animals Into Workspace`.
5. Fresh Rabbit sample workspace → Settings → Developer → `Enable Manual Offline Mode` → Home → Settings.
6. Fresh Rabbit sample workspace → Pedigree. Read the chart's document position, zoom, transform, and the subject card's font and name widths.
7. Same Pedigree screen → certificate/pedigree print dialog. Read the four doors and their clipping metrics.

### The one regression

**The Herd chip row lost its `Filter:` label.** The decision `2026-12-14-herd-chips-are-filters-not-a-breakdown` says one `Filter:` label marks the row, and the tag walk's fix put it at `src/components/HerdScreen.tsx:1197-1201`. The current row renders `Sex` and `Age` group labels instead (`src/components/HerdScreen.tsx:1239`), and the built screen shows no `Filter:` at all. The chips still filter correctly, so this is a wording and reading regression, not a count regression. Commit `0f209f9a5` is the likely cause: its diff removes `Filter:` and adds the `Sex` / `Age` facet labels. I did not fix it.

### Two notes, neither a break in the seven

- **The sample-data import path counts net parent links.** On a workspace holding the Rabbit sample herd, the same CSV import said `5 new animals (0 parent links), 5 weights ... Removed 327 sample Rabbit records.` The clean import says `6 parent links`. The count is net of the sample purge (`countPlatformImportGained` runs after `purgeImportedSpeciesSamplesPure`), so the sample-data path does not name the file's six links even though the imported animals carry them. The requested clean import passes; this variant is recorded so the difference is not silent.
- **The print dialog title truncates at 390 px.** The title reads `5-Generation Pedigree — Cinnamon Hollow ...`; the four door labels are not clipped. The title is a heading, not one of the four doors, so step 7 stays PASS.

### What this walk does not prove

- It is desktop Chromium (headless, 159.0.8154.6) on Linux, not a phone. Only 390×844 was walked; 1280 and other widths were not.
- Only these seven screens were walked. Other screens, import formats, and offline network requests were not.
- The sample-data import variant is a note, not a full walk of sample replacement.
- One sandbox step was needed and is not an app finding: I installed Playwright Chromium 159.0.8154.6 and ran `sh scripts/setup-browser-libs.sh`. The script's auto-detected `LIBDIR` was wrong and it reported 24 missing libraries, so the walk set `LD_LIBRARY_PATH` to `~/.local/pw-libs/usr/lib/x86_64-linux-gnu` and `FONTCONFIG_FILE` to `~/.config/fontconfig/fonts.conf` before launching. With that, the screens drew text and no Skia font abort appeared.

## PART 2 — FOR AI / DEVELOPERS

### The job

| Item | Value |
| --- | --- |
| Chat | `freebuff/255365287f9f6529a4556d3e` |
| Branch | `regression-walk-2026-12-14`, cut from `origin/main` at `f40d5e6562fe7f2da538543883e6e56d69001bf0` |
| `main` tip built | `f40d5e6562fe7f2da538543883e6e56d69001bf0`, read with a fresh fetch; `dist/build.json` is `{"entry":"assets/index-C8Ey8zqb.js","commit":"f40d5e65","dev":false}` |
| Build | `npm ci`, then `npm run build`; `dist/` served with `npx vite preview --port 3016 --host 0.0.0.0 --strictPort` (base `/`) |
| Browser | Playwright Chromium 159.0.8154.6 (headless), viewport 390×844, `deviceScaleFactor 1`, `chromium.launchPersistentContext` |
| Profiles | `walk-a` (steps 1, 6, 7, 4, 5), `walk-b` (steps 2, 3), `clean-import-2` (step 4 clean import) |
| Screenshots | `docs/screenshots/regression-walk-2026-12-14/`, 16 PNGs, all 390×844 |
| App code, tests, gates, deploy files | Untouched. This branch carries the report, its `docs/README.md` row, and the screenshots only. |

### The exact strings, per step

1. `Herd status | Active (11) | Archived (282) | Sex | Bucks (5) | Does (6) | Age | Kits (0) | Juniors (4) | Adults (7) | Flags | Sample`; `Viewing 1–5 of 5`; `Viewing 1–6 of 6`; `hasFilterLabel false`.
2. `Archived (0)`; `No rabbit has been archived yet. Retired, sold and deceased records show here.`; `Register First Rabbit` count `0`.
3. `Add sample data`; `Delete Testing Data (326)`; `Delete Testing Data (358)`; `Sample data: 326 records across 1 species`; `Sample data: 684 records across 2 species`; menu `Remove Goat sample data | 326 | Remove Alpaca sample data | 358 | Remove all sample data | 684`.
4. `Animals & Ancestors | 5 | 6 parent links`; `Weights & Care Logs | 5 | 0 care logs · 0 scheduled chores`; `Merge 5 Animals Into Workspace`; toast `Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.` Sample-data variant: `... 5 new animals (0 parent links), 5 weights ... Removed 327 sample Rabbit records.`
5. `Manual Offline — network held, work saved here.`; `Settings & Preferences`; URL `/settings/`; `clientWidth 275`, `scrollWidth 275`.
6. `chartDocTop 699.5`, `chartViewportTop 699.5`, `chartHeight 472.6`, `chartWidth 364`, `zoomText 100%`, `transform scale(1)`, `fontSize 10.5`, `nameClientWidth 126`, `nameScrollWidth 126`, `subject Cinnamon Hollow Ember`.
7. `Share Web Page`, `Save Web Page`, `Save PDF`, `Print`; old labels count `0`; `anyClipped false`.

### Regression evidence

- The built row has no `Filter:` label. The decision row `2026-12-14-herd-chips-are-filters-not-a-breakdown` still says one `Filter:` label marks the row.
- `git show 0f209f9a5 -- src/components/HerdScreen.tsx` removes `Filter:` and adds the `Sex` / `Age` facet labels. The current source renders `Sex` and `Age` at `src/components/HerdScreen.tsx:1239`.
- The chips still narrow the list: `Bucks (5)` → `Viewing 1–5 of 5`, all male; `Does (6)` → `Viewing 1–6 of 6`, all female.
