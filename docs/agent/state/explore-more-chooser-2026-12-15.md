SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Sample-data chooser: ask which species before loading

**Last-Edited Timestamp:** 2026-12-15
**Author:** Casey
**Branch:** `fix/explore-more-chooser`
**Base:** `origin/main` at `41a261fd1c9d652493293d59961425b058cceb16`, fetched fresh on 2026-12-15; merged fresh `origin/main` `1f7e23b5e90050a14433840bdccb3bc2d80dd8b9` before landing.

## PART 1 — FOR HUMANS

The brief named `Explore more` on the dashboard. Fresh `main` no longer has that button:
`fix-explore-more-2026-12-14` already changed the sample card's add button to `Add Goat sample
data` and it loads one species per press. Two sample-loading doors were measured on the built app
at 390 × 844 and 1280 × 900 with Rabbit, Goat and Alpaca profiles:

| Door and state | Button words before | What one press did before |
| --- | --- | --- |
| Home `/`, empty workspace, all 3 species hold no records | `Load a sample herd` (in the dashed `Sample data` card: "Trying things out? Load a sample herd to explore the screens — it is labelled and removable in one click.") | Loaded **all 3** empty species in one press: `Loading…`, status `Loading sample herds for 3 species. This can take a few seconds on a phone — keep this screen open.`, then `Sample data: 1,011 records across 3 species` / `910 sample animals`. |
| Home `/`, Rabbit has samples, Goat and Alpaca hold none | `Add Goat sample data` (there is no `Explore more` button) | Loaded **1** species, Goat: `Loading…`, status `Loading sample herd for 1 species. This can take a few seconds on a phone — keep this screen open.`, then `Sample data: 653 records across 2 species` / `586 sample animals` and the button became `Add Alpaca sample data`. |

So the only press that still loaded every empty species at once was the empty-workspace
`Load a sample herd`; the card door had already stopped doing that, but had no chooser either.

**What the press does now.** Both sample doors open one short chooser, and nothing loads until the
keeper picks a species. The chooser names only the species with no sample records. Picking one uses
the existing single-species load path unchanged (`onLoadSampleData([picked])`, the same
`Loading sample herd for 1 species…` status and sample bundle).

Walked in the built app at both widths (390 × 844 and 1280 × 900); behaviour and layout matched:

- **Empty workspace, 3 empty species.** Press `Load a sample herd` → the chooser reads
  `Choose a species to load sample data` with buttons `Rabbit`, `Goat`, `Alpaca`; the card still
  reads "Trying things out?" and shows no count. Pick `Goat` → `Loading…` and
  `Loading sample herd for 1 species. This can take a few seconds on a phone — keep this screen open.`
  → `Sample data: 326 records across 1 species` / `293 sample animals`; buttons `Open Goat herd`,
  `Explore more`, `Remove sample data — choose a species or all`; the remove menu lists only
  `Remove Goat sample data 326` and `Remove all sample data 326`. Press `Explore more` → the chooser
  now names only `Rabbit` and `Alpaca`; pick `Rabbit` → `653 records across 2 species`.
- **Rabbit has samples, Goat and Alpaca empty.** The card button now reads `Explore more`. Press it
  → chooser names `Goat` and `Alpaca` only, card stays `327 records across 1 species` (no load).
  Pick `Goat` → `Loading…`, singular status, then `653 records across 2 species` /
  `586 sample animals`; `Explore more` stays for the remaining species. Press `Explore more` again →
  chooser names only `Alpaca`; pick `Alpaca` → `1,011 records across 3 species` / `910 sample
  animals`, and `Explore more` disappears because no empty species remains.

Before, empty workspace at 390 × 844 and 1280 × 900 (one press loaded all three):

![Empty workspace before: Load a sample herd](../../screenshots/explore-more-chooser-2026-12-15/before-390-empty-before-press.png)

After, the chooser at 390 × 844 (empty workspace, then the existing-sample card):

![Empty workspace chooser at 390](../../screenshots/explore-more-chooser-2026-12-15/after-390-empty-chooser.png)

![Explore more chooser at 390](../../screenshots/explore-more-chooser-2026-12-15/after-390-card-chooser.png)

After, the chooser at 1280 × 900 (empty workspace, then the existing-sample card):

![Empty workspace chooser at 1280](../../screenshots/explore-more-chooser-2026-12-15/after-1280-empty-chooser.png)

![Explore more chooser at 1280](../../screenshots/explore-more-chooser-2026-12-15/after-1280-card-chooser.png)

## PART 2 — FOR AI / DEVELOPERS

### The change

One source file changed: `src/components/SampleDataNotice.tsx`.

- Added one `loadChooserOpen` state with refs and a document listener so a tap outside or Escape
  closes the chooser and Escape returns focus to its button.
- Added one shared `loadSpeciesChooser(speciesNames)` panel (`role="group"`,
  `aria-label="Choose a species to load sample data"`, one 44 px button per species name). The
  chosen name calls `run(() => onLoadSampleData?.([speciesName]), loadNote(1))`, the same single
  species path as before.
- Existing-sample card: the add button returns to `Explore more` when `missingSampleSpecies` is
  non-empty; it opens the chooser with `missingSampleSpecies` (profiles without sample records).
  There is no per-press direct load now.
- Empty workspace dashed card: `Load a sample herd` opens the same chooser with every profile
  name; it no longer calls `onLoadSampleData(names)` for every profile in one press.
- No store action, sample bundle, sample count, route, shell, boot-locked file, budget or ceiling
  changed.

**Existing chooser check:** `ShellModals` has a `Select Livestock Herd` modal, but it takes shell
deps and routes into a herd workspace; `PlatformSpeciesSelector` is the external importer's
combobox. Neither is a sample-load chooser. The one chooser lives inside `SampleDataNotice` and is
shared by both sample doors; no second component was added.

### Tests

Red-first in `src/components/__tests__/sampleDataNudges.render.test.tsx` (run before the code
change: 5 failed | 80 passed across this file and `componentsScreenPanelsResiduals.test.tsx`):

| Test name | Red on old code | Green after |
| --- | --- | --- |
| `SampleDataNotice sample chooser › asks which species before loading when the workspace has no samples` | `Load a sample herd` called `onLoadSampleData` once with all 3 species, with no chooser. | Opens the chooser, calls nothing, lists Rabbit, Goat and Alpaca. |
| `SampleDataNotice sample chooser › loads only the picked species from the chooser` | There was no `Explore more` button (fresh main had `Add Goat sample data`). | Opens the chooser, lists only Goat and Alpaca, picking Goat calls `onLoadSampleData(['Goat'])` once and shows the singular loading status. |

Also updated to the chooser flow (part of the same 5 reds, 85/85 green after):

- `SampleDataNotice removal menu › names the load in progress and clears it when the load ends`
  (now picks Rabbit from the chooser and expects the 1-species status).
- `SampleDataNotice sample chooser › keeps the count and the remove rows in step after two picks`
  (two chooser picks Goat then Alpaca; counts 2 → 5 → 9 across 1 → 2 → 3 species; remove rows
  Rabbit 2, Goat 3, Alpaca 4, all 9; `Explore more` gone when none remain).
- `SampleDataNotice residuals › asks which species to load when the workspace is empty` in
  `src/components/__tests__/componentsScreenPanelsResiduals.test.tsx` (opens the chooser, calls
  nothing yet, picking Sheep calls `onLoadSampleData(['Sheep'])`).

### Chunk bytes (keeper build, base `/`, `npm run build`)

| Tree | Entry chunk | Entry bytes | Room under 372 KiB (380,928 B) | Lazy `SampleDataNotice-*.js` |
| --- | --- | ---: | ---: | ---: |
| `origin/main` `41a261fd1` (branch start) | `index-doxWdD56.js` | 376,579 B | 4,349 B | 9.13 kB (`SampleDataNotice-D5sA5Wsb.js`) |
| branch before merge | `index-BGx71WH1.js` | 376,579 B (0 B change) | 4,349 B | 10.81 kB / 10,813 B (`SampleDataNotice-zwLYIWBw.js`) |
| merged `origin/main` `1f7e23b5e` + branch | `index-De_x9__1.js` | 376,545 B | 4,383 B | `SampleDataNotice-xIjELU-5.js` |

Entry change from this fix: **0 B**; the chooser lives in the already-lazy `SampleDataNotice`
chunk (+1.68 kB on the branch base). The merged tree reads 376,545 B because main changed between
the branch start and the merge; this branch adds no entry bytes.
`npm run verify:chunks`: PASS before and after — 108 → 107 chunks, 625 → 616 static edges,
0 cycles, largest code chunk 368 KiB. Precache: 128 entries / 4426 KiB → 127 entries / 4359 KiB.
Boot: 25 chunks / 1202 KiB both. No budget or ceiling file was touched.

### Checks and limits

- `npx vitest run src/components/__tests__/sampleDataNudges.render.test.tsx src/components/__tests__/componentsScreenPanelsResiduals.test.tsx` — 85/85 passed on the branch and again after merging `1f7e23b5e`.
- `npx tsc --noEmit` exit 0; `npm run build` exit 0; `npm run verify:chunks` PASS; `npm run verify:gates` PASS; `npm run audit:docs -- --check` 0 findings; `npm run verify:knowledge-base` PASS.
- Walked the built app in headless Chromium at 390 × 844 and 1280 × 900 in both workspace states; loading state was captured with a DOM mutation observer. No real phone, touch or screen reader was used; Escape/outside-tap close was not walked in the browser (unit tests cover the chooser pick flow and the same pattern as the removal menu).
- Screenshots for every before and after step are under
  `docs/screenshots/explore-more-chooser-2026-12-15/`.
- `docs/agent/TAG_READINESS_2026-12-14.md`, `docs/agent/team/wire/`, `docs/agent/team/ask/`, deploy
  files and the live repo were not touched. `src/components/README.md` and `docs/README.md` were
  updated for the new button words.
