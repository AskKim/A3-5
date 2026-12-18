SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M8 A1 (`pedigreeAppWiring.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M8 A1 of `workorder-coverage-repo-sweep-3` is done with no source change. The proof file
`src/app/__tests__/pedigreeAppWiringRefusals.test.ts` already existed with 9 tests; this run kept
all 9 and added 13, for 22 tests. The module under test is never mocked.

The row's three shapes are proved:

- **Storage port absent.** An iOS bridge that reports `requiresIosStorageBridge` and
  `hasNativeBridge` but has no `invokeStorageBridge` leaves the captured ideas backing store null,
  still builds the plain domain adapter, and makes `createPedigreeStorageRuntime` refuse with
  "requires a working native SQLite storage bridge" while the bridge logs
  `IOS_STORAGE_BRIDGE_MISSING`.
- **Bridge absent.** On a fresh module, `getDefaultPedigreeBridge()` creates and caches the default
  platform adapter, `createPedigreePlatformBridge()` and `createPedigreeBridgeAdapter()` both build a
  web-browser bridge with no options, and `createPedigreeStorageRuntime()` with no bridge refuses
  when no persistent adapter is available.
- **Update port answers nothing.** The lazy-route callbacks (`onBeforeReload`, `onApplyUpdate`,
  `onRefreshPrecache`) still resolve when the update manager answers `unavailable`, zero purged
  caches, not applied and zero refreshed.

The suite also covers an injected bridge and native bridge merged into a pedigree adapter, a
working native storage port that returns the native adapter, the forwarded lazy-route, browser-file,
OPFS scratchpad and Google Calendar callbacks, portable vault export and restore in plain and
zipped form, document print and HTML download dispatch, encrypted ZIP wrap/extract and a foreign
ZIP refused, P2P signal round-trip and a bad token refused, record deep links with and without a
base and tab, the QR SVG, and the Rabbit fallback for a saved profile with no species.

Measured with `npx vitest run src/app/__tests__/pedigreeAppWiringRefusals.test.ts --coverage
--coverage.include=src/app/pedigreeAppWiring.ts --coverage.reportOnFailure=true` (1 file, 9 tests
before; 22 after): statements 64.92% (87/134) → 100.00% (134/134), branches 55.38% (36/65) →
100.00% (65/65), functions 38.88% (21/54) → 100.00% (54/54), lines 64.12% (84/131) → 100.00%
(131/131). The row's quoted 78.7/68.1/77.8 with 29 dark came from the full suite, where other app
suites also import the file; the focused command started lower. No statement or branch arm stays
dark.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M8 A1 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/m8-a1-wiring-refusals` from fresh `origin/main` `185f5d596`.
- **Changed files:** `src/app/__tests__/pedigreeAppWiringRefusals.test.ts` (extended from 9 to 22 tests; no source file changed), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/agent/README.md`, `docs/README.md`, `docs/agent/state/coverage-sweep-3-m8-a1-2026-12-18.md`, plus the wire append and rebuilt index.
- **Fixture shapes:** the real module is called; the stand-ins are an `IPlatformBridge` with capability and `invokeStorageBridge` spies, the capture wrappers around `configureLazyRouteDefaults`, `configureWebFileBridge`, `configureWebFileRuntime` and `configureGoogleCalendarClient` (which still call the real functions), the mocked crash-logger exit/crash hooks, and the update-manager functions answering `unavailable` / 0 / false / 0. OPFS scratchpad calls run in jsdom with no OPFS, so they answer null. `vi.resetModules()` gives the bridge-absent test a fresh module with no cached default bridge.
- **Proof command:** `npx vitest run src/app/__tests__/pedigreeAppWiringRefusals.test.ts --coverage --coverage.include=src/app/pedigreeAppWiring.ts --coverage.reportOnFailure=true`.
- **Remaining dark:** none; `docs/agent/rules/COVERAGE.md` gets the closed note only.
- **Landing:** committed the row, tests and docs and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
