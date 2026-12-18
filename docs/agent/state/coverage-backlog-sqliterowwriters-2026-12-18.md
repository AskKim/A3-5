SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage backlog, `src/storage/sqliteRowWriters.ts`

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The second backlog file in the repo sweep is done with no source change. The new suite
`src/storage/__tests__/sqliteRowWritersCoverage.test.ts` (31 tests) drives every `upsert*Row`
writer through a real SQLite database built from the real schema.

The suite proves two shapes for each writer: a sparse record that takes every default and
fallback, and a filled record that takes every rounding, sanitising and normaliser arm. It also
covers non-finite and negative numbers, both body-condition scales, all three waitlist sex values,
the for-sale status and archive guards, photo restore and removal arms on animal, feed-batch and
ledger rows, and the judge normalizer fallbacks when a required name is blank.

The file moved from 59.25/39.31/54.16/62.33 to 98.76/100.00/100.00/98.70. One statement stays
dark: the private image-lookup catch at line 104, recorded in `docs/agent/rules/COVERAGE.md`.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** backlog line in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, marked `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/backlog-sqliterowwriters` from fresh `origin/main` `e1518a1c7`.
- **Changed files:** `src/storage/__tests__/sqliteRowWritersCoverage.test.ts` (new, 31 tests), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/README.md`, `docs/agent/README.md`, `docs/agent/state/coverage-backlog-sqliterowwriters-2026-12-18.md`, plus regenerated plan summary/remaining-work/knowledge files, the wire append and rebuilt index. No source file changed.
- **Dark behaviour reached:** the eleven writer functions that had no test at all (feed allocations, processing logs, youth project books, client contacts, waitlist entries, animal reservations, mileage logs, journal entries, judge clubs, judge assignments, judge expenses), the settings defaults, species defaults, animal photo preserve/read arms, cage numeric guards, breeding and care-log defaults, show lists, feed-batch and ledger image fallback chains, and every numeric guard's non-finite and negative arm.
- **Fixture shapes:** real `sql.js` database with `PEDIGREE_SQLITE_SCHEMA`; the shared collection fixtures and domain fixtures with sparse overrides and explicit blank/negative/non-finite values; invalid enum strings to hit normalizer defaults; stored image rows updated to plain text and empty values to hit the lookup arms.
- **Proof command (after):** `npx vitest run src/storage/__tests__/sqliteRowWritersCoverage.test.ts --coverage --coverage.include=src/storage/sqliteRowWriters.ts --coverage.reportOnFailure=true` (1 file, 31 tests).
- **Proof command (before):** `npx vitest run src/domain/__tests__/arbaIdentityFields.test.ts src/storage/__tests__/settingsRoundTripChecksum.test.ts src/storage/__tests__/tagAndReceiptThumbnailPreserved.test.ts src/storage/__tests__/snapshotRestoreRoundTrip.test.ts --coverage --coverage.include=src/storage/sqliteRowWriters.ts --coverage.reportOnFailure=true` (4 files, 17 tests).
- **Measured pair:** statements 59.25 (48/81) to 98.76 (80/81), branches 39.31 (285/725) to 100.00 (725/725), functions 54.16 (13/24) to 100.00 (24/24), lines 62.33 (48/77) to 98.70 (76/77).
- **Remaining dark:** line 104, the `catch` in private `queryExistingImageColumnValue` (the fixed table and column names always exist in the real schema), recorded in `docs/agent/rules/COVERAGE.md`. No branch arm stays dark.
- **Landing:** committed the tests and docs and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
