SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — M3 H1 (`useWorkspaceStore.ts` refusal suite)

## PART 1 — FOR HUMANS

Row M3 H1 of `workorder-coverage-repo-sweep-3` is done with no source change. A new suite drives the
real workspace store hook through its edge failures: saves refused by the storage port, deletes of
records that are already gone, actions called before hydration, and the slice callbacks the store
wires. The file moved from 92.75/83.76/76.81/94.11 to 99.16/90.25/97.10/100.00.

## PART 2 — FOR AI / DEVELOPERS

## The row

- **Chat and plan:** chat `6e17cdf2217a771b9c599c6b` (claim `c6e17cd`), branch
  `freebuff/6e17cdf2217a771b9c599c6b`, plan `workorder-coverage-repo-sweep-3` in `AskKim/A3-5`.
- **What is done:** `src/hooks/__tests__/useWorkspaceStoreRefusals.test.ts` (21 tests) covers the
  refusal half of the store actions via the real `useWorkspaceStore`: refused species-profile, photo
  batch, photo delete, cage delete and settings saves; photo, cage and animal ids already gone;
  settings and pedigree-depth actions before hydration; photo cache remember/forget and public
  `forgetPhoto`; `isOpfsSupported` on an auto-offload archive; Google-mode `setPendingCalendarSync`
  from both task export and `logBreedingWithCascade`; rolling-vault restore with committed-row
  verification; OPFS vault save/restore and native mirror; cold-store offload clearing selected and
  pedigree animals; cloud background timer clear; popstate hash guard; non-deep-linkable address bar;
  default-adapter mount; and the `performance.memory` heap monitor. The module under test is never
  mocked. Switches sit at its edges: the in-memory `StorageAdapter` methods, the real IndexedDB
  rolling vault, the in-memory OPFS directory tree, and a partial mock of
  `app/pedigreeAppWiring` only to avoid loading sql.js WASM in jsdom for the default-adapter mount.
- **Measured pair:** `npx vitest run src/hooks/__tests__ --coverage --coverage.include=src/hooks/useWorkspaceStore.ts`
  before: statements 92.75, branches 83.76, functions 76.81, lines 94.11 (25 dark statements, 16
  uncalled functions). After: statements 99.16, branches 90.25, functions 97.10, lines 100.00
  (3 dark statements, 2 uncalled functions). 111 files / 1,326 tests pass.
- **Unreachable/backlog:** three dark statements (503, 1087, 1101), two uncalled default closures
  (197, 314) and two impossible branch arms (1242, 1417) are recorded with reasons in
  `docs/agent/rules/COVERAGE.md`. Remaining one-armed branches are backlog there too.
- **Checks:** focused 21-test suite PASS; `npx tsc --noEmit` exits 0; `verify:wire`,
  `verify:wire-index`, `verify:plans` and the coverage command run as part of this row.
- **Landed:** merged `origin/main` `e3427ea9d` into the branch after main turned green and queued
  the merged commit through the Merge Train.
- **Files touched:** `src/hooks/__tests__/useWorkspaceStoreRefusals.test.ts`,
  `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`,
  `docs/agent/team/wire/bo.md`, `docs/agent/team/wire/INDEX.md`, this state page.
- **Next exact step:** wait for the Merge Train to land the queued commit; no source change to
  re-verify.
- **Housekeeping:** plan claim released, dev server not started, no `/tmp` worktree created.

## Judgement calls

- The old COVERAGE.md note called the `performance.memory` interval unreachable because only Chromium
  exposes it. This row covers it honestly by installing the standard Chromium-shaped `performance.memory`
  object and running the captured interval callback, and hides the global to cover the
  missing-`performance` return.
- No source change: all dark lines were wrapper callbacks and guards in `useWorkspaceStore.ts`, not
  bugs in the store.
