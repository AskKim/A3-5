SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage floors tests, 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

The five coverage misses reported for `main` did not reproduce on fresh `origin/main` `9c6d07db2`: `npm run verify:coverage` already exited 0 and all five metrics were above their floors. New real tests still landed in the three named areas so every metric moved further above its floor.

| Metric | Floor | Before (`9c6d07db2`) | After |
| --- | --- | --- | --- |
| components statements | 91 | 91.76 | 91.94 |
| app lines | 89 | 95.06 | 96.78 |
| app functions | 87 | 91.48 | 95.08 |
| app statements | 89 | 94.59 | 96.11 |
| utils branches | 83 | 89.32 | 90.88 |

## PART 2 — FOR AI / DEVELOPERS

- **Branch and base:** `docs/coverage-floors-2026-12-17` from fresh `origin/main` `9c6d07db2`.
- **Tests added:** 32 tests across `animalProfileSchema.test.ts` (new, 9), `pedigreeAppWiringHooks.test.ts` (new, 3), `pedigreeAppWiringRefusals.test.ts` (+1), `utilsFeaturesAppResiduals.test.tsx` under `src/app/__tests__` (+7), `utilsFeaturesAppResiduals.test.tsx` under `src/hooks/__tests__` (+5), `tasksScreen.render.test.tsx` (+5), `storageStressPage.export.test.tsx` (new, 2).
- **Proof:** focused 7 files 191 tests passed; `npx tsc --noEmit` exit 0; `npm run verify:coverage` exit 0 before (94.14/83.72/92.03/95.52) and after (94.24/83.81/92.21/95.62); suite 8555 tests, 8552 passed, 0 failed, 3 skipped.
- **Findings page:** `docs/agent/findings/COVERAGE_FLOORS_2026-12-17.md`.
- **Dead/defensive arms recorded, not tested:** `animalProfileSchema.ts` 127-128 weight guard unreachable after normalisation; `moduleSharedCode.ts` build-time prose table has no runtime caller; `useAccessibleDialog.ts` 110 null-ref guard; `es2018Shims.ts` non-globalThis host chain and `!proto` guard.
- **Limits:** no threshold, exclude list, ignore comment, prompt, scorecard, deploy file, budget, ceiling, `AskKim/Pedigree` or `export/`, `import/`, `upload/`, `old/` file changed.
