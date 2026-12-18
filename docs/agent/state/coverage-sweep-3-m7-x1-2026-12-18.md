SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M7 X1 (`chunk-budget-dev-preview.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M7 X1 of `workorder-coverage-repo-sweep-3` is done, tests only for the module. The new suite
`scripts/lib/__tests__/chunkBudgetDevPreview.test.ts` (14 tests) proves the preview budget against
a budget tree shaped like `scripts/chunk-budget.json` with a `devPreview` branch, and against the
same tree with no dev preview block. The writer moves only the five measured totals and keeps
every keeper leaf, the boot branch, the reason and the allowance; it refuses every bad shape. The
caps helper judges a keeper build by keeper leaves and a dev build by its own totals plus the
keeper boot size and allowance, never a keeper chunk allowance.

The row's quoted baseline was stale. On current main the scripts shard read 0.00% of 51 statements
(not 47). A test already existed at `src/app/__tests__/chunkBudgetDevPreview.test.ts` and imported
the module, but the scripts shard runs only `src/domain/__tests__` and `scripts`, so that suite was
never part of the shard. `scripts/` had no owned suite before this milestone; X2 landed the first
one (`frameworkPaths.test.ts`) earlier the same day, so this is the second suite under
`scripts/lib/__tests__/`.

Measured with `npm run coverage:scripts` (the exact script exits 1 on the pre-existing unrelated
`alpha3ModularWiring.test.ts` domain-term failure in `src/features/csv-importer/__tests__/csvImporterArms.test.ts`,
so the report was taken with the same shard command plus `--coverage.reportOnFailure=true`;
249 files, 2,377 tests before; 250 files, 2,391 after) on `scripts/lib/chunk-budget-dev-preview.ts`:
statements 0.00% (0/51) -> 98.03% (50/51), branches 0.00% (0/63) -> 96.82% (61/63), functions
0.00% (0/6) -> 100.00% (6/6), lines 0.00% (0/48) -> 97.91% (47/48). Three unreachable arms stay dark
and are recorded in `docs/agent/rules/COVERAGE.md`.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M7 X1 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/de68010748c9f0e14ba315c8` from fresh `origin/main` `f8ace68eb`.
- **Changed files:** `scripts/lib/__tests__/chunkBudgetDevPreview.test.ts` (new, 14 tests), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/agent/README.md`, `docs/README.md`, `docs/agent/state/coverage-sweep-3-m7-x1-2026-12-18.md`, plus the wire append and rebuilt index.
- **Fixture shapes:** the module under test is never mocked and there is no file system. `budgetTree()` is a fresh tree shaped like `scripts/chunk-budget.json` with keeper leaves, a `boot` branch and a `devPreview` branch; `treeWithoutDevPreview()` is the same tree minus `devPreview`; `measured()` gives the five new totals. Invalid shapes cover null/non-object budgets, missing or non-numeric keeper leaves, bad `boot` branches, missing/blank/non-string reason, non-numeric/infinite allowance, and non-whole/negative/missing measured keys.
- **Proof command:** `COVERAGE_AREA=scripts npx vitest run src/domain/__tests__ scripts --coverage --coverage.reportOnFailure=true` (same shard as `npm run coverage:scripts`; `--coverage.reportOnFailure=true` because the unrelated `alpha3ModularWiring.test.ts` failure blocks the report on current main), plus the focused `COVERAGE_AREA=scripts npx vitest run scripts/lib/__tests__/chunkBudgetDevPreview.test.ts --coverage --coverage.include=scripts/lib/chunk-budget-dev-preview.ts` (14 tests).
- **Remaining dark:** statement 171 and branch arm 170 (belt-and-braces keeper comparison, unreachable while the spread copies keeper keys unchanged); branch arm 71 (`?? {}` fallback in `stable`, unreachable because the guard only passes non-null objects).
- **Landing:** committed the row, tests and docs, merged fresh `origin/main`, and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
