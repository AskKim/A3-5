SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The sample-data rows: is `327` on both rows right?

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

**Verdict: correct.**

The sample-data card counts sample records one species at a time, and its last row counts every
species. With only the sample herd loaded there is one species, so its row and the "Remove all"
row both read `327`. That is the same total shown in two places, and both are right.

Two species prove it. With Rabbit and Goat both holding sample data at 390 px, the card read
`652 records across 2 species`, and the menu read:

| Row | Count |
| --- | --- |
| Remove Rabbit sample data | 327 |
| Remove Goat sample data | 325 |
| Remove all sample data | 652 |

327 + 325 = 652. Each row is its own species' records, and the last row is their sum. Removing only
the Goat sample data dropped the card to `327 records across 1 species` and left the Rabbit row and
the total row at `327`. Nothing is printed twice.

### What was done

1. A fresh workspace finished Getting Started with the Rabbit sample herd: 293 sample animals, 327
   records. The Settings card read `327 records across 1 species`; its menu read `327` for Rabbit and
   `327` for Remove all. That is the reported pair of equal numbers, and it is correct.
2. A second species, Goat, was added through the normal Add Species screen (Goat preset), then one
   goat was registered through the normal add-animal screen.
3. The card's **Explore more** button loaded the Goat sample herd. The card read `652 records across
   2 species`; the two species rows read 327 and 325, and the total row read 652.
4. Each row was opened: the confirmation said "Remove 327 sample records in Rabbit" and "Remove 325
   sample records in Goat" — each row carries its own number.
5. The Goat sample data was removed. The card returned to `327 records across 1 species`, and its
   menu returned to `327` for Rabbit and `327` for Remove all.

### Screenshots (390 × 844)

All in [`docs/screenshots/sample-rows-counts-2026-12-14/`](../screenshots/sample-rows-counts-2026-12-14/):

- `01-card-one-species-390.png` — card: 327 records across 1 species.
- `02-menu-one-species-390.png` — menu: Rabbit 327, Remove all 327.
- `03-two-species-home-390.png` — Home with Rabbit and Goat cards.
- `04-goat-added-390.png` — Herd after the first goat was saved.
- `05-card-two-species-390.png` — card: 652 records across 2 species.
- `06-menu-two-species-390.png` — menu: Rabbit 327, Goat 325, Remove all 652.
- `07-confirm-goat-390.png` — Goat confirmation: "Remove 325 sample records in Goat".
- `08-confirm-rabbit-390.png` — Rabbit confirmation: "Remove 327 sample records in Rabbit".
- `09-card-after-goat-removed-390.png` — card after the Goat removal: 327 across 1 species.
- `10-menu-after-goat-removed-390.png` — menu after the Goat removal: Rabbit 327, all 327.

### Also seen, not fixed here

Getting Started's species step said Goat's sample herd is 326 records, and the Goat row said 325.
Rabbit matched exactly (327 and 327). That one-record gap is a separate question about the
Getting Started estimate and the counted set; this job measured it and did not change it.

## PART 2 — FOR AI / DEVELOPERS

### Where the number is built

- `src/components/SampleDataNotice.tsx:99-105` — `perSpecies` maps every species profile to
  `{ name, count: countSpeciesTestingRecords(snapshot, sp.name) }` and drops the zero rows.
- `src/components/SampleDataNotice.tsx:219-231` — each row prints `row.count` beside
  "Remove {species} sample data".
- `src/components/SampleDataNotice.tsx:236-246` — the "Remove all sample data" row prints
  `setup.sampleRecordCount`.
- `src/domain/onboarding.ts:77-83` — `sampleRecordCount` is the sum of
  `countSpeciesTestingRecords` over the species that hold sample rows, so the total and the rows use
  one definition.
- `src/domain/models/helpers.ts:1157-1267` — `countSpeciesTestingRecords(snapshot, speciesName)`
  filters each collection with `isSameSpecies(row.species, speciesName)` and `isSampleTestingId`
  (or a link to a seed animal/breeding/feed batch), then sums the per-collection counts. It counts
  sample rows for that species only; it never counts every sample row.

So each row is records for that species, and the last row is records overall. With one species they
are the same number, and that equality is correct.

### The test that pins the rule

`src/components/__tests__/sampleDataNudges.render.test.tsx` — "gives each species row its own count,
and the total row their sum": Rabbit 2 sample animals, Goat 1, total row 3.

### What this measurement does not cover

- It used the dev server in the sandbox's Chromium at 390 × 844; it did not use the chat's panel
  browser.
- It covers the Settings card only. Home shows the same `SampleDataNotice`.
- It does not prove the Goat 325 / Getting Started 326 gap; that needs its own measurement.
