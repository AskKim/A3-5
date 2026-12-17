SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Sample-data row counts — state

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

- **Question:** with the sample herd loaded, both rows read `327`. Is that right?
- **Answer:** correct. Rows are per species; with one species the species row and the total row are
  the same number. Two species read 327 and 325, total 652, at 390 px.
- **Evidence:** [`audits/SAMPLE_ROW_COUNTS_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/SAMPLE_ROW_COUNTS_2026-12-14.md) and
  `docs/screenshots/sample-rows-counts-2026-12-14/`.
- **Open, not fixed:** Getting Started said Goat's sample herd is 326 records; the Goat row said 325.
- **App code changed:** none. The only code change is a test.

## PART 2 — FOR AI / DEVELOPERS

- **Code:** `src/components/SampleDataNotice.tsx:99-105` (per-species rows),
  `src/domain/models/helpers.ts:1157-1267` (`countSpeciesTestingRecords`), and
  `src/domain/onboarding.ts:77-83` (the summed total).
- **Test:** `src/components/__tests__/sampleDataNudges.render.test.tsx` — "gives each species row
  its own count, and the total row their sum".
- **Screenshots:** ten PNGs at 390 × 844 in `docs/screenshots/sample-rows-counts-2026-12-14/`.
- **Left open:** the one-record gap between Getting Started's Goat estimate (326) and the counted
  Goat sample rows (325).
