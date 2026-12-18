SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M8 A3 (`animalCsvConfig.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M8 A3 of `workorder-coverage-repo-sweep-3` is done with no source change. The proof file
`src/app/__tests__/animalCsvConfigArms.test.ts` already held 4 tests on fresh `origin/main`; this
run kept all 4 and added 7 for 11 tests. The module under test is never mocked.

The row's three shapes are proved:

- A config with no weight column (and no other optional columns): a name-only row maps with a blank
  tag, fallback species `Rabbit`, zero weight and every other field blank; a tag-only row uses the
  tag as the name. A separate config with `fallbackSpecies: 'Goat'` and `defaultWeightUnit: 'kg'`
  maps a weight with an explicit `kg` unit, a blank unit cell and no unit column at all.
- A duplicated `Animal Name` header: the parser renames the second one to `Animal Name (2)` and leaves
  it unmapped, so the first value wins; an override on the second column fills the name when the
  first cell is empty.
- An unrecognised birth date (`next tuesday`): the row is refused with the keeper sentence
  `Unrecognized birth date format`, and a blank date stays valid.

The other dark arms were the optional-field `typeof` fallbacks that only ran when a column was
absent, the `Sex` normaliser, `legsCount` defaulting to 0 when the mapper gets no value, and 16 of
the 19 export column formatters plus the empty sire/dam id fallback. All are now covered.

Measured with `npx vitest run src/app/__tests__/animalCsvConfigArms.test.ts --coverage
--coverage.include=src/app/animalCsvConfig.ts --coverage.reportOnFailure=true`: statements 63.04%
(29/46) -> 100.00% (46/46); branches 65.71% (46/70) -> 100.00% (70/70); functions 39.28% (11/28) ->
100.00% (28/28); lines 61.36% (27/44) -> 100.00% (44/44). The row's quoted 90.9/54.4/96.4 came from
the full suite, where other tests also import this file; the focused run is the honest baseline.
No statement, branch arm or function stays dark.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M8 A3 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/m8-a3-animal-csv-config` from fresh `origin/main` `f8ace68eb`.
- **Changed files:** `src/app/__tests__/animalCsvConfigArms.test.ts` (extended, 4 -> 11 tests; no source file changed), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/agent/README.md`, `docs/README.md`, `docs/agent/state/coverage-sweep-3-m8-a3-2026-12-18.md`, plus the wire append and rebuilt index.
- **Fixture shapes:** real `createAnimalCsvSchemaConfig` and `createAnimalCsvExportSchema` calls through `parseAndValidateCsv` and the export column formatters. The fixtures are a name-only row with no optional columns, a tag-only row, a Goat config with `defaultWeightUnit: 'kg'` over explicit/blank/absent unit columns, a duplicated `Animal Name` header with and without an override, an all-columns row plus a blank-species row, a direct `mapRecord({ name })` call for the missing legs-count default, and an animal with distinct values for every export column.
- **Proof command:** `npx vitest run src/app/__tests__/animalCsvConfigArms.test.ts --coverage --coverage.include=src/app/animalCsvConfig.ts --coverage.reportOnFailure=true`.
- **Remaining dark:** none; only a closed note is added to `docs/agent/rules/COVERAGE.md`.
- **Landing:** committed on the row branch, not queued. Fresh `origin/main` (`dbc4bcb5b`) is CI-red: the `build` and `Test, Typecheck & Build` check runs failed at 14:06-14:07 UTC on 2026-12-18. The commit stays on this branch and was pushed for landing when `main` is green.
