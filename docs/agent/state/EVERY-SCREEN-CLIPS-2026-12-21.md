SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Pedigree and clipped-line fixes (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** `workorder-after-tag-tidy` PHASE B row `Pedigree and clipped-line fixes (EVERY-SCREEN-CLIPS-1)`, run by Buffy on the owner's waiver of the V3 start gate.
**Base:** fresh `AskKim/A3-5` main `703315801`; the row landed after `8176ff9fd`. Branch `freebuff/407605bc7c013502b8314011`.
**Method:** built app (`npm run build`), Chromium 159 headless through Playwright at 390 × 844 and 1280 × 900, fresh profile finished through Getting Started with the Rabbit sample herd, same leaf clipping test as `EVERY_SCREEN_390_1280_2026-12-17.md`: a visible leaf line clips when `text-overflow: ellipsis` or `overflow-x: hidden/clip` and `scrollWidth > clientWidth + 1`. The script was temporary and deleted before the commit.

## PART 1 — FOR HUMANS

Seven places on keeper screens used to hide the ends of lines with an ellipsis. They now wrap instead, so every word is shown:

- **Home — All Species:** the summary lines under the alert boxes (due tasks, due-soon dams, withdrawal holds, records needing attention, memo preview) and the Week Ahead item title wrap to a second line.
- **Dashboard — Species Hub:** the `Upcoming Kindlings & Active Pairings` heading and the pulse strip labels (`Rabbit Herd`, `Kindlings`, `Open Tasks`, `Cages / Shows`) wrap instead of cutting words at 1280.
- **Development:** the four tab descriptions wrap under their labels (opened from Settings → About → Development).
- **Animal record:** `Grand Champion GC-NZR-201 (3 legs)` under Show Legs / GC wraps, and the photo dropzone helper line wraps.
- **Edit animal:** the selected sire and dam chips (`Copper Creek Red Baron (NZR-101)`) wrap instead of cutting the ear tag.
- **Settings, all sections open:** the alarm lead-time chip `At scheduled task time` wraps.
- **Pedigree, 390 phone width:** the subject picker is a native select, and a phone browser forces selects to 16 px text, so the full label `Cinnamon Hollow Ember (NZR-104) — Doe` cannot fit beside the arrow at 390. The screen now repeats the full selected subject label as a wrapping line under the picker on phone widths only (`sm:hidden`); the desktop picker is unchanged and already shows the whole label.

After the changes the recheck found no clipped leaf text on Home, Dashboard, Development, Animal record, Edit animal and Settings all-open at both 390 × 844 and 1280 × 900, and no sideways page scroll on any of them.

The recheck also showed a defect the row marked as done: the Pedigree cards still cut names and detail lines with an ellipsis at both widths (14 names + 7 detail lines at 390; 5 names + 15 detail lines at 1280). The earlier 8 Gen fix grew the card boxes and counted overflow of the card box, not text cut inside a line. That is left for its own row, named in PART 2.

## PART 2 — FOR AI / DEVELOPERS

### Code changed (class-only, no wording changed)

| File | Change |
| --- | --- |
| `src/components/HomeSpeciesScreen.tsx` | Week Ahead item title and six alert summary lines: `truncate` → `break-words whitespace-normal`. |
| `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx` | `h2` heading: `truncate` → `break-words whitespace-normal`. |
| `src/components/speciesDashboard/SpeciesPulseStrip.tsx` | Four strip labels: `sm:truncate` → `break-words`. |
| `src/components/development/ConsoleWorkspaceTabs.tsx` | Tab subtitle: `truncate` → `break-words whitespace-normal`. |
| `src/components/herd/AnimalProfileView.tsx` | Show Legs / GC honor label: `truncate` → `break-words whitespace-normal`. |
| `src/components/AnimalPhotoGallery.tsx` | Empty-state dropzone helper line: `truncate` → `break-words whitespace-normal`. |
| `src/components/SearchableParentPicker.tsx` | Selected-parent chip: outer chip span loses `truncate` and gains `flex-wrap`; name span loses `truncate` and gains `break-words whitespace-normal min-w-0`. |
| `src/components/settings-sync/CalendarSection.tsx` | Alarm lead-time option label: `truncate` → `break-words whitespace-normal`. |
| `src/components/pedigree/PedigreeControlsPanel.tsx` | Added a `sm:hidden` wrapping `<p>` under `#pedigree-subject-select` that repeats the full selected label (`name (tattoo) — sex`); select classes unchanged. |
| `src/components/__tests__/parentPickerAndMemory.test.ts` | Chip lookup in the selected-parent test now finds the chip container instead of a `truncate` class. |

### Browser recheck (after the changes)

| Screen | 390 × 844 | 1280 × 900 |
| --- | --- | --- |
| Home — All Species | clean | clean |
| Dashboard — Species Hub | clean | clean |
| Development (Settings → About → Development) | clean | clean |
| Animal record (`Copper Creek Firestorm`) | clean | clean |
| Edit animal dialog (both More details open) | clean | clean |
| Settings, all sections open | clean | clean |
| Pedigree | subject helper wraps; select text itself still clipped natively; **21 card lines clipped** | **20 card lines clipped** |

- **Next job revealed — Pedigree card text still clips:** on fresh main `703315801` the leaf check finds `button.ped-name … truncate` (14 at 390, 5 at 1280) and `div.ped-id … truncate` (7 at 390, 15 at 1280) with `scrollWidth > clientWidth`, for example `NZR-N301 · Broken Red · 10 lb 4 oz` at 238 > 172 px on 1280. `8f67f912a` enlarged the 8 Gen card box to 170 × 68 and counted card-box overflow, so `PEDIGREE_DESKTOP_8GEN_2026-12-20.md` reported 0/15 while the line text still ellipsizes. This row left the card lines alone because the workorder row says "Already fixed on main, do not redo". A new row should decide how Pedigree card text wraps or widens without breaking the 8 Gen box height.
- **Native select note:** the subject select shows 16 px text at 390 (mobile form-control rule) and needs 322 px of text in a 330 px box; the full label is now readable in the helper line, not inside the select.
- Two `SELECT` lines that the heuristic flags (`All-Species Home Page (Summary Cards)` in Settings, `lb/oz` unit select in Edit) are native selects sized to their content and did not clip on screen; they are not part of the row.

### Checks

- `npx tsc --noEmit` — PASS.
- Focused Vitest on `pedigreeExplorer`, `homeSpeciesScreenFlows`, `speciesPulseStrip`, `parentPickerAndMemory`, `animalProfileView` — PASS, 5 files / 127 tests (first run failed one `parentPickerAndMemory` test that looked up the chip by `truncate`; test updated, then PASS).
- `npm run build` — PASS.
- `npm run verify:gates` — PASS.
- `npm run audit:docs -- --check` — PASS, 0 findings.
- `npm run verify:agent-doc-links` — PASS.
- `npm run verify:live-docs` — PASS.
- `npm run check:doc-claims` — PASS on fresh `origin/main` `8176ff9fd` (1086 sources; the old `MEMORY_MAP.md:244` claim is gone) and PASS on this branch (1087 sources).
- `KNOWLEDGE_BASE.md` lines/test counts regenerated with `npm run knowledge:write`.
- `git diff --check`, `npm run verify:landing-tree` — PASS.
