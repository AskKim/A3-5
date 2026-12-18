SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — M3 H3 startup hydration coverage arms (2026-12-18)

## PART 1 — FOR HUMANS

Row M3 H3 of `workorder-coverage-repo-sweep-3` is done. A new proof suite covers the startup
hydration cases the row named: a stored workspace from a newer app version, an absent stored
workspace, and a storage port that throws on read. It also covers the remaining reachable dark
branches in `useStartupHydration.ts` without changing the source file. Two statements and a few
branch arms stay dark because no honest caller can take them, and they are written down in
`docs/agent/rules/COVERAGE.md`. Main is CI-red, so the branch is pushed and not landed.

## PART 2 — FOR AI / DEVELOPERS

- **Chat and plan:** chat `ed3411b087e9e735a0d625c9` (claim `ced3411`), plan
  `workorder-coverage-repo-sweep-3`, row M3 H3, order file
  `docs/plans/workorder-coverage-repo-sweep-3.yaml`.
- **Base and branch:** fresh `git fetch origin main`; branch
  `freebuff/ed3411b087e9e735a0d625c9` from `origin/main` at `6a1b61fef`.
- **What is done:** added `src/hooks/__tests__/startupHydrationArms.test.ts` (21 tests) with the
  module under test never mocked; switches are at its edges (`storageProtection`,
  `localSyncChannels`, `bootLog`, `crashLogger`). Covers the row's newer-schema, absent-snapshot
  and throwing-port hydrations, plus aged-kit promotion, snapshot without `animalPhotos`, no
  adapter, unmount during recovery/persistence/timer, large-workspace notice and corruption
  precedence, remembered-route restore, path deep-link canonicalisation, failed sync-conflict
  read, and health-scan skip/clean/changed-snapshot/unmounted-save arms.
- **Measured pair:** exact command
  `npx vitest run src/hooks/__tests__ --coverage --coverage.include=src/hooks/workspaceStore/useStartupHydration.ts`
  on the current tree. Before (110 files, 1305 tests): statements 92.99 (199/214), branches
  81.76, functions 88.46 (23/26), lines 96.5. After (111 files, 1326 tests): statements 99.06
  (212/214), branches 96.22, functions 96.15 (25/26), lines 99.5.
- **Dark paths recorded:** `docs/agent/rules/COVERAGE.md` has the rows for lines 337, 464, 513,
  549/556-558 and 574 with why no honest caller can take them. No source change was made.
- **Checks:** focused suite `npx vitest run src/hooks/__tests__/startupHydrationArms.test.ts`
  (21 passed); `npx tsc --noEmit`; `npm run verify:gates`; `git diff --check`.
- **Landing:** main is CI-red, so the branch is pushed and not queued through the Merge Train.
  Branch `freebuff/ed3411b087e9e735a0d625c9`, SHA reported with the push; claim released.
- **Files touched:** `src/hooks/__tests__/startupHydrationArms.test.ts`,
  `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, this page,
  wire entry in `docs/agent/team/wire/bo.md` and its generated index.
- **Next exact step:** land the branch when main is green; nothing else is open in this row.
