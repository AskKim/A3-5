SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Finding 5: the sample herd and the import doors on the first screen

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

The keeper walk of 2026-12-14 (finding 5,
`KEEPER_WALK_SETUP_AND_FIRST_ANIMAL_2026-12-14.md` — retired 2026-12-18; see docs/agent/state/fix-wizard-2026-12-14.md, docs/agent/state/fix-first-animal-door-2026-12-15.md and docs/agent/state/fix-finding-5-first-screens-2026-12-15.md)
found that two of the three setup choices ended on a first screen whose next step was below the fold.
A keeper who chose the sample herd saw only **Remove sample data**, and a keeper who chose Import saw a
sentence and a selected tab, with the first import button 311 px below an 844 px screen.

Both screens now show the next step at once:

- The sample banner has one new button, **Open Rabbit herd**, which opens the sample herd itself.
- The import screen opens with its **02 · Imports** section already in view, so **Merge (.JSON / .ZIP)**
  is on the first screen.

Seen at 390 × 844 on 2026-12-15:

![The sample banner with its own door at 390](fix-finding-5-sample-390.png)

![The import screen opening on its imports section at 390](fix-finding-5-import-390.png)

## PART 2 — FOR AI / DEVELOPERS

**Commit:** `0391d7301` (`fix(first screen): put the sample herd and the import doors on it`).

**What changed, in two places.**

| File | Change |
| --- | --- |
| `src/components/SampleDataNotice.tsx` | New optional prop `onOpenSpecies`, and one button in the sample branch: `Open {setup.sampleSpeciesNames[0]} herd`. Settings renders the strip without the prop, so no button appears there. |
| `src/components/HomeSpeciesScreen.tsx` | Passes `onOpenSpecies={(name) => onOpenSpecies(name, 'herd')}` to the strip. |
| `src/components/ImportExportHubScreen.tsx` | `sectionPanelRef` on `#hub-sections-panel` (plus `scroll-mt-4`), and the existing `initialSection` effect now calls `scrollIntoView({ block: 'start' })` before it consumes the section. The unified `all` view is untouched. |

**Why the herd route for the sample door.** The card's `Open Hub` goes to the species dashboard, and its
accessible name is already `Open {species} hub`; a second button with that name would be a duplicate for
a screen reader. `Open {species} herd` is distinct, and it lands on the sample rows themselves, which is
what "explore the sample herd" means.

**Why a scroll for the import screen.** The header, its sentence and the four telemetry tiles put the
tabs at y 681–740 and the panel at y 835 at 390. Removing the tiles would still leave the first import
door at about y 960, so no layout trim reaches the first screen; the walk's own suggestion was to scroll
the chosen section into view, and that needs no copy and no layout change.

**Measured at 390 × 844** (`window.innerWidth` 390 and `window.innerHeight` 844 read back at each
measurement in the Playwright browser, so this is a real 844 px first screen; the 2026-12-14 walk had to
use document-y checks because its window capped at 686 px inner height):

| Screen | Before | After |
| --- | --- | --- |
| Sample, first usable control | `Remove sample data` at y 243 (the only control); `Open Hub` at y 997 | `Open Rabbit herd` at y 243; `Remove sample data` at y 287; `Open Hub` at y 1041 |
| Import, first import door | `Merge (.JSON / .ZIP)` at y 1155 (tabs 681–740, panel 835) | `Merge (.JSON / .ZIP)` at y 392 (`Restore / Replace` 446, `Load .SQLITE File` 500); the page opens scrolled to the section, `scrollY` 689 |

The sample banner grew one row, so everything below it on Home moves down 44 px. Nothing else on Home
moved: the empty-herd sentences, the setup flow, the one-click first-animal path and the
`Remove sample data` menu and its confirmation are unchanged.

**Bytes, measured on this tree (two builds, `ls -l dist/assets`):**

| Chunk | Before | After | Cost |
| --- | --- | --- | --- |
| `index-*.js` (entry / boot) | 380,907 B | 380,907 B | 0 B |
| `SampleDataNotice-*.js` | 8,750 B | 9,129 B | +379 B |
| `ImportExportHubScreen-*.js` | 188,300 B | 188,427 B | +127 B |
| `HomeSpeciesScreen-*.js` | 29,617 B | 29,646 B | +29 B |

`npm run verify:chunks`: PASS — 110 chunks, 631 static edges, 0 cycles, largest code chunk 372 KiB
(`index`), boot 26 chunks / 1195 KiB, precache 130 entries / 4392 KiB. The boot closure reads 1195 KiB
on the same tree with and without this change; the 6 KiB it gained since the last record came from
`main`, not from here. No budget, ceiling or keep-off list was touched.

**Tests written first, red on the old code, green after.**

- `src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx` ›
  `HomeSpeciesScreen — sample herd door › offers the sample herd itself on the first screen` (red: no
  `Open Rabbit herd` button).
- `src/components/__tests__/importExportHubModes.render.test.tsx` ›
  `ImportExportHubScreen — the section a keeper chose › brings that section into view when the hub opens
  on it` (red: no scroll) and `… › leaves the unified view at the top of the page` (the control, green
  before and after).

Suites run together: `importExportHubModes`, `homeSpeciesScreenFlows`, `sampleDataNudges`,
`importExportHubBackupRestore`, `gettingStarted` and `herdScreenBulkAndFilters` — 149 tests, all green.

**Checks.** `npx tsc --noEmit` exit 0 · `npm run build` exit 0 · `npm run verify:chunks` PASS ·
`npm run verify:gates` PASS (after `npm run knowledge:write`). `verify:coverage` is CI-owned.

**What this does not prove.** No real phone, no touch tap, no screen reader; the walk is a desktop
Chromium at a 390 × 844 viewport. The scroll is a browser behaviour, so jsdom only proves the call, not
the position — the position is the browser measurement above. A keeper who scrolls back up on the import
screen sees the header and tabs as before.

**Label settled 2026-12-15.** Kim accepted the one new label, `Open {species} herd`, in the sample
banner. It reads that way because it opens the sample herd itself, and it does not reuse the hub's
accessible name (`Open {species} hub`), because two buttons with one name confuse a screen reader.
Finding 4 (the install hint's wording) stays open and is Kim's call.

**What waits on Kim.** Nothing for finding 5.
