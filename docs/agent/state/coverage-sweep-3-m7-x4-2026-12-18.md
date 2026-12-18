SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M7 X4 (`skip-table.ts`, `module-cycles.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M7 X4 of `workorder-coverage-repo-sweep-3` is done. The new suite
`scripts/lib/__tests__/architectureTables.test.ts` (9 tests) drives both real modules and proves
the two shapes the row named: a skip-table pattern that matches nothing, and a cycle scan on a
graph with no cycle. It also covers a skip-table digit run too large to be finite, rewriting a skip
row and leaving another line unchanged, a mismatched figure and an unresolved path, and cycles
through relative, alias, index and self imports sorted by path.

Measured with `COVERAGE_AREA=scripts npx vitest run src/domain/__tests__ scripts --coverage
--coverage.reportOnFailure=true` (249 files, 2,377 tests before; 250 files, 2,386 tests after, one
unrelated failure in `alpha3ModularWiring.test.ts`):

| File | Before (st / branch / fn / lines) | After (st / branch / fn / lines) |
| --- | --- | --- |
| `scripts/lib/skip-table.ts` | 95.83 (23/24) / 92.85 (13/14) / 100.00 (5/5) / 100.00 (21/21) | 100.00 (24/24) / 100.00 (14/14) / 100.00 (5/5) / 100.00 (21/21) |
| `scripts/lib/module-cycles.ts` | 98.63 (72/73) / 95.34 (41/43) / 100.00 (8/8) / 100.00 (58/58) | 100.00 (73/73) / 97.67 (42/43) / 100.00 (8/8) / 100.00 (58/58) |

One branch arm stays dark in `module-cycles.ts` at line 112 (`adjacency.get(node) ?? []` fallback)
and is recorded in `docs/agent/rules/COVERAGE.md` as unreachable.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M7 X4 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Changed files:** `scripts/lib/__tests__/architectureTables.test.ts` (new, 9 tests), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/agent/README.md`, `docs/README.md`, `docs/agent/state/coverage-sweep-3-m7-x4-2026-12-18.md`, plus the wire append and rebuilt index.
- **Fixture shapes:** the modules under test are never mocked. Skip-table tests pass literal lines and page text. Cycle tests build a throwaway tree under `os.tmpdir()` and remove it in `afterEach`; the acyclic tree holds a nested directory, skipped `__tests__`/`node_modules`/`dist` folders, a `.test.ts` file, a `.md` file, a `.json` target, a missing target, a bare package import, every alias form (`@engine`, `@engine/helper`, `@features`, `@features/thing`, `@app`, `@app/thing`), `.tsx` and `index.tsx` resolution, and a missing scan directory. The cycle tree holds two relative cycles, a self-import and an alias-plus-relative cycle.
- **Proof command:** `COVERAGE_AREA=scripts npx vitest run src/domain/__tests__ scripts --coverage --coverage.reportOnFailure=true` (same shard as `npm run coverage:scripts`; `--coverage.reportOnFailure=true` because the unrelated `alpha3ModularWiring.test.ts` failure blocks the report on current main), plus the focused `COVERAGE_AREA=scripts npx vitest run scripts/lib/__tests__/architectureTables.test.ts --coverage --coverage.include=scripts/lib/skip-table.ts --coverage.include=scripts/lib/module-cycles.ts`.
- **Remaining dark:** one branch arm, `scripts/lib/module-cycles.ts` line 112 (`adjacency.get(node) ?? []` fallback), recorded as unreachable in `docs/agent/rules/COVERAGE.md`.
- **Landing:** committed the row, tests and docs, merged fresh `origin/main`, and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
