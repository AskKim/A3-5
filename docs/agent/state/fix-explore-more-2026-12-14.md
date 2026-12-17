SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fix — one press adds one species, and the button names it

**Last-Edited Timestamp:** 2026-12-15
**Chat:** Freebuff (this chat)
**Branch:** `fix/explore-more-one-species`, cut from `origin/main` at
`0a8ca9de811c8a2d0c0cea13a14b5081e571cdf0` (fetched 2026-12-15); `origin/main` `61daf6203` was
merged in before landing. Landed through the Merge Train; the merge sha is in the chat reply.
**Finding:** `AskKim/buffy` `audits/TAG_WALK_2026-12-14.md` finding 3,
`src/components/SampleDataNotice.tsx` (`onLoadSampleData(missingSampleSpecies)` on the walked tip).

## PART 1 — FOR HUMANS

The sample-data card had a button labelled **Explore more**. One press called the loader with every
species profile that had no sample records yet, so a keeper with Goat and Alpaca added and no samples
received both herds at once. The words said "explore more", not "load two sample herds".

The change is one button's words and what it loads:

- With samples already present, the button now names the next empty species in profile order:
  **Add Goat sample data**. One press loads Goat, and only Goat.
- The card then redraws from the snapshot. The button becomes **Add Alpaca sample data**; a second
  press loads Alpaca, and only Alpaca. When no empty species remains, the add button is gone.
- The record count and the remove rows read the same snapshot at render time, so they stay in step
  with no separate counter to update.
- No panel, chooser dialog, setting or module was added.

The dashed first-run prompt with **Load a sample herd** is unchanged. It appears only when the
workspace has no sample records at all, not in the card with samples. That is a separate door from
finding 3 and is noted under "Next exact step" for the owner.

### The change at a glance

| State | Button words | Card count (390 px browser) | Remove rows |
| --- | --- | --- | --- |
| Before any press | `Add Goat sample data` | `327 records across 1 species` | Rabbit 327 · all 327 |
| After press 1 | `Add Alpaca sample data` | `653 records across 2 species` | Rabbit 327 · Goat 326 · all 653 |
| After press 2 | none | `1,011 records across 3 species` | Rabbit 327 · Goat 326 · Alpaca 358 · all 1,011 |

## PART 2 — FOR AI / DEVELOPERS

### How the notice decides what to load, and how it counts species

`src/domain/onboarding.ts:71-84` builds `setup.sampleSpeciesNames` from the species profiles whose
`countSpeciesTestingRecords(snapshot, profile.name)` (`src/domain/models/helpers.ts:1163`) is above
zero, and `setup.sampleRecordCount` is the sum of those same per-species counts. In the card
(`src/components/SampleDataNotice.tsx:106-111`), `missingSampleSpecies` is every profile not in
`setup.sampleSpeciesNames` (trimmed, case-insensitive), and the header count, the remove rows and
the per-species confirmation counts all come from those two values and `countSpeciesTestingRecords`
at lines 116, 172 and 272.

### The change

| File | Change |
| --- | --- |
| `src/components/SampleDataNotice.tsx` | `nextMissingSpecies = missingSampleSpecies[0]` (line 161); the button renders only when it exists (line 192), calls `onLoadSampleData([nextMissingSpecies])` with `loadNote(1)` (lines 198-199), and its label is `` `Add ${nextMissingSpecies} sample data` `` (line 204). Header comment and `missingSampleSpecies` comment updated. The merge with `origin/main` kept both main's `Open {species} herd` button and this add button. |
| `src/components/__tests__/sampleDataNudges.render.test.tsx` | Two tests in a new `SampleDataNotice adds one species per press` block. |
| `src/components/README.md` | `SampleDataNotice.tsx` row names the new button words instead of `Explore more`. |
| `docs/README.md` | Row for this state page. |
| `KNOWLEDGE_BASE.md` | Regenerated with `npm run knowledge:write`; the INVENTORY line counts follow the changed source and README. |
| `docs/agent/state/fix-explore-more-2026-12-14.md` | This page. |
| `docs/agent/team/LANDED.md` | Landing bullet at the end of the `### 2026-12-14` section. |
| `docs/screenshots/fix-explore-more-2026-12-14-390-{before,goat,alpaca}.png` | The three 390 px looks. |

### Tests

| Test | What it holds |
| --- | --- |
| `SampleDataNotice adds one species per press › names the next empty species on the button and loads only that species` | Rabbit has samples, Goat and Alpaca are empty. The button is `Add Goat sample data` (not `Explore more`), and one press calls `onLoadSampleData` once with `['Goat']`. |
| `SampleDataNotice adds one species per press › keeps the count and the remove rows in step after two presses` | A stateful wrapper adds sample animals on each load. Two presses read `2 → 5 → 9 records across 1 → 2 → 3 species`; the open remove menu shows Rabbit 2, Goat 3, Alpaca 4 and all 9 (2 + 3 + 4 = 9). |

Both tests were written first and failed on the old component (`2 failed | 16 passed` in
`npx vitest run src/components/__tests__/sampleDataNudges.render.test.tsx`). After the change the
same file passes 18/18.

### Browser look at 390 px

Built with `npm run build` on the branch (base `/`, entry `index-gRJzPY31.js`), served from `dist/`
with `python3 -m http.server 3009 --bind 0.0.0.0` and walked with the repo's Playwright Chromium
(headless, 159.0.8154.6) using a persistent profile at 390×844; `window.innerWidth` read back as
390. The workspace "Explore Walk" was made through Getting Started with the recommended Rabbit
sample (327 records across 1 species), then Goat (150d) and Alpaca (345d) were added and saved in
Settings and never loaded. No console message or page error was recorded.

| Step | Card words | Button | Remove menu rows |
| --- | --- | --- | --- |
| Before any press | `Sample data: 327 records across 1 species` / `293 sample animals` | `Add Goat sample data` | `Remove Rabbit sample data 327`, `Remove all sample data 327` |
| Press 1 | `Sample data: 653 records across 2 species` / `586 sample animals` | `Add Alpaca sample data` | `Remove Rabbit sample data 327`, `Remove Goat sample data 326`, `Remove all sample data 653` |
| Press 2 | `Sample data: 1,011 records across 3 species` / `910 sample animals` | none | `Remove Rabbit sample data 327`, `Remove Goat sample data 326`, `Remove Alpaca sample data 358`, `Remove all sample data 1,011` |

Goat's row reads 326 and Alpaca's row reads 358, as the walk measured. The toasts read `Loaded
sample data for Goat (293 sample animals).` and `Loaded sample data for Alpaca (324 sample animals).`
(those are the animals in each bundle; the record rows count animals plus the rows attached to
them). Screenshots: `docs/screenshots/fix-explore-more-2026-12-14-390-before.png`,
`…-390-goat.png`, `…-390-alpaca.png`.

### Bundle bytes

Measured on the same machine, base `/`:

| Chunk | Before (`origin/main` `0a8ca9de8`) | After (this branch) | Change |
| --- | --- | --- | --- |
| Keeper entry `index-*.js` | 380,818 B = 371.89 KiB (`index-DvzQ2ZRW.js`) | 380,818 B = 371.89 KiB (`index-gRJzPY31.js`) | 0 B |
| Lazy `SampleDataNotice-*.js` | 8,750 B (`SampleDataNotice-0GbIKM8B.js`) | 8,751 B (`SampleDataNotice-CDMH7D39.js`) | +1 B |

The entry chunk keeps 110 B of room under the 372 KiB (380,928 B) ceiling on that base. After
merging `origin/main` `61daf6203` (which added the `Open Rabbit herd` button to the same card) the
merged keeper entry chunk is `index-xFpWffVi.js`, 380,824 B = 371.90 KiB, 104 B under 372 KiB, and
the merged lazy `SampleDataNotice-*.js` chunk is 9,130 B. `npm run verify:chunks` PASS on the merged
tree (110 chunks, 631 static edges, 130 precache entries / 4,395 KiB, boot 26 chunks / 1,196 KiB)
and `npm run verify:bundle-budget` PASS in both directions (keeper 372, dev preview 373). No budget,
ceiling, gate or deploy file was touched.

### Done, in flight, waiting, next

- **Done:** code change; red-first tests and their green run; `npx tsc --noEmit` clean; `npm run
  build` and `npm run verify:chunks` PASS; 390 px browser walk and screenshots; `npm run
  verify:gates` PASS (54 gates); this page.
- **In flight:** merged with `origin/main` `61daf6203` and queued to the Merge Train as one landing.
  The queue branch is pushed from this tree; the merge sha is in the chat reply.
- **Waiting on the owner:** nothing for the landing itself; future work on the separate first-run
  `Load a sample herd` door is the owner's call, and the owner's ruling was to leave it unchanged.
- **Files touched:** `src/components/SampleDataNotice.tsx`,
  `src/components/__tests__/sampleDataNudges.render.test.tsx`, `src/components/README.md`,
  `docs/README.md`, `KNOWLEDGE_BASE.md`, `docs/agent/state/fix-explore-more-2026-12-14.md`, and the
  three screenshots under `docs/screenshots/`. Nothing was written to `docs/agent/team/wire/` or
  `docs/agent/team/ask/`.
- **Next exact step:** review the branch and land it, then decide whether the separate first-run
  `Load a sample herd` prompt (shown only when the workspace has no sample records at all) should
  also add one named species per press. Its current test
  `SampleDataNotice residuals › loads a sample herd for every profile when the workspace is empty`
  pins the current all-profiles behaviour.

### Gates run

- `npx vitest run src/components/__tests__/sampleDataNudges.render.test.tsx` — 18/18 PASS.
- `npx tsc --noEmit` — clean.
- `npm run build` and `npm run verify:chunks` — PASS (bytes above).
- `npm run verify:gates` — PASS (54 gates). It was red first on `verify:agent-config` (a fresh
  sandbox needed `npm run rules:load` again) and `verify:knowledge-base` (`npm run knowledge:write`
  re-recorded the line counts). `verify:coverage` is CI-owned and was not run locally.
