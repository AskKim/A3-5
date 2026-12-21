SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# CSV date reading — row 16 — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** R8 section 1 duplicate rows row 16, with Bea's ruling of 2026-12-21.
**Base:** fresh `origin/main` `c37280e36707aab56824058911c207d84c52ad95`, branch `freebuff/r8-row16-csv-date-reading-2026-12-21`.
**Outcome:** row 16 landed on its own branch.

## PART 1 — FOR HUMANS

A date the file does not settle is not read.

- A dot date with both parts 12 or under is left blank and reported, never guessed. `03.05.2024` is now blank, and the importer reports `A date the file does not settle is not read.` for it; every other unreadable date still reports `Unrecognized birth date format`.
- The rule is in the decisions log: `2026-12-21-csv-dot-date-reading`.
- Unambiguous dot dates still read: `13.05.2024` and `05.13.2024` are both `2024-05-13`; `31.12.2023` is `2023-12-31`.
- Slashed dates keep the US reading: `04/01/2024` is `2024-04-01`; `5/6/24` is `2024-05-06`.
- Partial dates stay blank (`2023-01`); impossible dates stay blank (`2023-02-30`); the serial `45123` is `2023-07-16`; `14 Nov 2025` is `2025-11-14`.
- Named-month dates now use the engine's local getters where the importer used UTC getters. This is the one behaviour change beyond the dot rule, and the table test pins the same reading on both sides. No message string changed.

## PART 2 — FOR AI / DEVELOPERS

- `src/engine/codecs/archiveAndCsvUtils.ts`: `normalizeFlexibleDateIso` now returns `''` for a dot date with both first and second numbers between 1 and 12 and a four-digit year. It keeps the `p1 > 12` day-first branch, the `p2 > 12` US branch and slash handling. One comment names Bea's rule and the 2026-12-21 date.
- `src/features/csv-importer/csvParser.ts`: deleted private `formatUtcYmd`; `normalizeDateStringIso(raw: string): string` is now a one-line call to the engine `normalizeFlexibleDateIso`, keeping its name, export and signature.
- `src/domain/__tests__/resilienceAndUniversalImport.test.ts`: one old expectation for ambiguous `05.11.2024` now expects `''`; every test remains.
- New table test: `src/features/csv-importer/__tests__/csvDateReading.test.ts` pins all ten readings on both `normalizeDateStringIso` and `normalizeFlexibleDateIso`. Before the source change it failed only on `03.05.2024` (`2024-03-05`) and `2023-01` (`2023-01-01`); after the fix all ten pass. `src/app/__tests__/csvRealKeeperFiles.test.ts:99-102` passes as written.
- `src/engine/codecs/archiveAndCsvUtils.ts`: exported `isUnsettledDotDate` lets the dot-date rule and its summary sentence read from one check. `src/app/animalCsvConfig.ts` uses it to give a blank dot date the sentence `A date the file does not settle is not read.` while every other unreadable date keeps `Unrecognized birth date format`.
- No suitable import rules or CSV date reading page exists under `docs/agent/rules/`, so no rule page or TO REPO line was invented.

### Checks

- Focused tests: 7 files / 257 tests pass.
- `npm run verify:bundle-budget`: PASS; dev preview and keeper numbers match base `c37280e36` exactly (dev 115 chunks / 673 edges / 134 precache entries / 4938 KiB / boot 23 chunks / 1216 KiB; keeper 107 / 627 / 127 / 4627 KiB / boot 23 / 1213 KiB). No chunk graph edge or budget number moved.
- `npx tsc --noEmit`: PASS.
- `npm run lint`: PASS.
- `npm run verify:gates`: PASS after regeneration.
- `npm test`: PASS — 894 files / 9841 tests passed, 1 skipped.
- No screenshots; this is a data-reading change.
