SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M7 X2 (`framework-paths.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M7 X2 of `workorder-coverage-repo-sweep-3` is done. The row's three shapes are proved: a path
inside the framework, one outside it, and one that is exactly a framework directory root. The new
suite `scripts/lib/__tests__/frameworkPaths.test.ts` (6 tests) also covers sibling-prefix refusals
(`src/engineer/index.ts`), backslash paths, the environment root with and without `./` and a
trailing slash, `frameworkDir` with an explicit root and the default, and the frozen layer lists.

`scripts/` had no owned test suite before, so this is the first one. Its first run showed a real
wiring defect: the vitest projects scanned only `src/`, and `coverage:scripts` ran only
`src/domain/__tests__`, so a test under `scripts/lib/__tests__/` could not run at all. The fix
keeps the test, adds `scripts` to the scanned roots in `vitest.config.ts`, and adds `scripts` to
the `coverage:scripts` test filter in `package.json`.

Measured with `COVERAGE_AREA=scripts npx vitest run src/domain/__tests__ scripts --coverage
--coverage.reportOnFailure=true` on `scripts/lib/framework-paths.ts` (248 files, 2,371 tests before;
249 files, 2,377 tests after, with one unrelated failure in `alpha3ModularWiring.test.ts` on
`src/features/csv-importer/__tests__/csvImporterArms.test.ts`): statements 71.42% (10/14) →
100.00% (14/14), branches 44.44% (4/9) → 100.00% (9/9), functions 50.00% (2/4) → 100.00% (4/4),
lines 75.00% (9/12) → 100.00% (12/12). No dark statement remains.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M7 X2 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/cda7ea5371abeedc70ccb113` from fresh `origin/main` `310fed0ab`.
- **Changed files:** `scripts/lib/__tests__/frameworkPaths.test.ts` (new, 6 tests), `vitest.config.ts` (scan `scripts` for test projects), `package.json` (`coverage:scripts` runs `src/domain/__tests__ scripts`), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/agent/README.md`, `docs/README.md`, `docs/agent/state/coverage-sweep-3-m7-x2-2026-12-18.md`, plus the wire append and rebuilt index.
- **Fixture shapes:** the module under test is never mocked. The only edge is `process.env.FRAMEWORK_ROOT`, saved and restored around every test: unset, blank, `packages/engine`, `./packages/engine/`, `  ./packages/engine  `. Paths: `src/engine/index.ts`, `src/domain/genetics.ts`, `src/engine`, `src/engineer/index.ts`, `src\\engine\\index.ts`.
- **Proof command:** `COVERAGE_AREA=scripts npx vitest run src/domain/__tests__ scripts --coverage --coverage.reportOnFailure=true` (same shard as `npm run coverage:scripts`; `--coverage.reportOnFailure=true` because the unrelated `alpha3ModularWiring.test.ts` failure blocks the report on current main), plus the focused `COVERAGE_AREA=scripts npx vitest run scripts/lib/__tests__/frameworkPaths.test.ts --coverage --coverage.include=scripts/lib/framework-paths.ts`.
- **Remaining dark:** none.
- **Landing:** committed the row, tests and docs, merged fresh `origin/main`, and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
