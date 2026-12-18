SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M6 F2 (`csvImporter.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M6 F2 of `workorder-coverage-repo-sweep-3` is done with no source change. The row asked for a
duplicate header column, a row shorter than its header, and an import where every row fails
validation. A new proof file, `src/features/csv-importer/__tests__/csvImporterArms.test.ts`
(22 tests), covers those three shapes and the rest of the file's reachable arms: column overrides
and unsafe headers, every field type and refusal, field and record validation, unmapped columns,
the save callback outcomes and the feature module lifecycle.

Measured with `npx vitest run src/features/csv-importer --coverage
--coverage.include=src/features/csv-importer/csvImporter.ts --coverage.reportOnFailure=true`
(2 files, 17 tests before; 3 files, 39 tests after): statements 59.15% (84/142) → 99.29%
(141/142), branches 41.26% (52/126) → 98.41% (124/126), functions 53.33% (8/15) → 100.00%
(15/15), lines 59.55% (81/136) → 100.00% (136/136). The row's quoted 91.5/85.7/100 came from the
full suite; the focused csv-importer run started lower. Two dark arms stay and are recorded in
`docs/agent/rules/COVERAGE.md`: statement 222 (`if (!field) continue`) and branch 227 (`?? ''`),
both unreachable through `parseCsvTable`.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M6 F2 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/m6-f2` from fresh `origin/main` `b1322ec2d`.
- **Changed files:** `src/features/csv-importer/__tests__/csvImporterArms.test.ts` (new, 22 tests; no source file changed), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/agent/README.md`, `docs/README.md`, `docs/agent/state/coverage-sweep-3-m6-f2-2026-12-18.md`, plus the wire append and rebuilt index.
- **Fixture shapes:** the module under test is never mocked. A duplicate header `name,name` is renamed to `name (2)` by `parseCsvTable` and stays unmapped until `columnOverrides: { 'name (2)': 'name' }` maps it back to the same field; a short row `name,weight,note` with two cells reaches the missing required cell; a two-row table with an empty name and a non-number weight fails every row and proves `runCsvImport` never calls the save callback. A direct `resolveColumnMappings` call supplies the label, alias, override, unsafe-header (`__proto__`) and sample-value arms; a typed schema supplies every field type, `validate`, `defaultValue`, `validateRecord` and unmapped columns; `runCsvImport` covers dry-run, void, counted, non-numeric and error save outcomes; the feature module covers initialize with and without config, snapshot and dispose.
- **Proof command:** `npx vitest run src/features/csv-importer --coverage --coverage.include=src/features/csv-importer/csvImporter.ts --coverage.reportOnFailure=true`.
- **Remaining dark:** statements 222 and branch 227 (`?? ''`), recorded in `docs/agent/rules/COVERAGE.md`; no fake tests added.
- **Landing:** committed the row, tests and docs, merged fresh `origin/main`, and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
