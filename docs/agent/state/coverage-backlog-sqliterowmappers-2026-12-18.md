SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — backlog sqliteRowMappers coverage (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

`src/storage/sqliteRowMappers.ts` is the first unlisted backlog file in
`docs/plans/workorder-coverage-repo-sweep-3.yaml`. It was measured on a fresh `origin/main`
(`95342a210`) before any new test: 9 statements, 3 functions and 206 branch arms were dark.
The new proof file `src/storage/__tests__/sqliteRowMappersCoverage.test.ts` has 30 tests, and
they bring the file to 100% of statements, branches, functions and lines. No production code
changed, because the tests found no defect.

**Changed (tests and docs only, no source change):**

- The module under test is never mocked. Each mapper is called directly with its real row
  object and a real JSON parser passed through `createSqliteRowMapperContext`.
- Every mapper is driven with a rich row (all optional fields and JSON columns present) and a
  sparse or malformed row (missing fields, blank strings, bad numbers, non-string and
  non-array values, invalid images, unknown enums). This reaches the real fallback values and
  the parse-error context labels.
- The dark statements that were closed: task priority fallback and category/care-log unknown
  types (133, 173, 176-177, 184-185), the client contact tag trim/filter callbacks
  (963-964) and the journal linked-animal-id filter (1145). The three dark functions were the
  anonymous callbacks at 963, 964 and 1145.
- The animal `for_sale` guard was driven with sold, deceased, archived, archived-flagged and
  available animals. Mileage odometers were driven with null, undefined, empty, non-numeric
  and negative values on both sides. The three judge mappers were also driven with an empty
  required field, which returns `null`.
- No fake test was written for a dark line; the remaining dark arms were all reachable through
  the public mappers and are now covered.

**Measured pair:** `npx vitest run src/storage/__tests__ --coverage --coverage.include=src/storage/sqliteRowMappers.ts --coverage.reportOnFailure=true`

- Before (121 files, 1,228 tests): statements 92.91 (118/127), branches 70.05 (482/688),
  functions 91.89 (34/37), lines 93.49.
- After (122 files, 1,258 tests): statements 100.00 (127/127), branches 100.00 (688/688),
  functions 100.00 (37/37), lines 100.00.

**Stays dark:** nothing. No unreachable arm was found, so no new row was added to the
unreachable table in `docs/agent/rules/COVERAGE.md`; only the closed note is there.

## PART 2 — FOR AI / DEVELOPERS

- **Backlog item:** `docs/plans/workorder-coverage-repo-sweep-3.yaml` → first unlisted backlog
  file, `src/storage/sqliteRowMappers.ts`. It is recorded as a `[DONE]` backlog line at the
  end of the status list; no work-order row exists for it.
- **Test file:** `src/storage/__tests__/sqliteRowMappersCoverage.test.ts` (30 tests). No mock
  of `sqliteRowMappers.ts`; the only test seam is the `safeParseJson` function passed to the
  mapper context.
- **COVERAGE.md:** a closed note was added under the third-sweep residual arms section; no
  unreachable-arm row was needed.
- **Landing:** see the wire entry for the Merge Train commit and the current `main` tip.
- **No other changes:** no source, gate, floor, budget, ceiling, prompt, deploy file,
  scorecard, `known-red-tests.json`, `AskKim/Pedigree`, `export/`, `import/`, `upload/` or
  `old/` file changed.
