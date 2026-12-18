SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — M5 E2 browserStorageAdapters arms (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M5 E2 of `workorder-coverage-repo-sweep-3` named
`src/engine/storage/browserStorageAdapters.ts` and asked for a quota refusal on write, a missing
capability "the ladder must fall past", and a read from an adapter that never opened. This file
has no capability ladder. The three shapes map to real behaviour: an IndexedDB write refused for
quota retries once after the cleanup hook (and rethrows with no hook or a second refusal), a
browser whose IndexedDB or OPFS capability is missing or blocked reports unsupported and refuses
to open, and a first read on an adapter that never called `initialize` opens the store on its own.
The new suite covers those and the remaining dark arms. No source file changed and the module
under test is never mocked.

**Changed (tests and docs only):**

- New `src/engine/__tests__/browserStorageAdaptersArms.test.ts` (16 tests) drives the memory,
  IndexedDB and OPFS adapters through the real module. Its stand-ins sit at the edges: a scripted
  `indexedDB` factory with queued request errors, VersionError resets and every `deleteDatabase`
  answer; `navigator.storage` present, absent, throwing or answering odd quota estimates; and an
  in-memory OPFS tree with quota, missing-entry and concurrent-delete hooks.
- The suite asserts the keeper-facing answers: a quota retry keeps the value and the third
  refusal raises the "device is full" warning, a missing or blocked capability answers unsupported
  and refuses to open, and a lazy first read returns stored data or null as the store says.

**Measured pair:** `npx vitest run src/engine/__tests__ --coverage --coverage.include=src/engine/storage/browserStorageAdapters.ts`

- Before (14 files, 269 tests): statements 78.91 (262/332), branches 63.69 (107/168), functions
  76.82 (63/82), lines 81.57 (248/304).
- After (15 files, 285 tests): statements 99.39 (330/332), branches 98.80 (166/168), functions
  100.00 (82/82), lines 99.34 (302/304).

**Stays dark, with the reason:**

- 325, `throw new Error('IndexedDB failed to initialize')` in `ensureDb`: after `initialize()`
  returns, `this.db` is always set; the method either sets it or throws, so the second guard
  cannot fire.
- 568, `throw new Error('OPFS root directory unavailable')` in `ensureDir`: `initialize()` either
  throws or sets `rootDir`, so the second guard cannot fire.

No fake test was written for either line. Both are recorded in `docs/agent/rules/COVERAGE.md`.

## PART 2 — FOR AI / DEVELOPERS

- **Row:** `docs/plans/workorder-coverage-repo-sweep-3.yaml` → `src/engine/storage/browserStorageAdapters.ts`
  `M5 E2`, now `[DONE]` with the measured pair and the two remaining dark statements. The row was
  wrong-shaped (no capability ladder); the real dark arms were covered instead.
- **Base and branch:** fresh `origin/main` at `35d6910c9`, branch
  `freebuff/0e1844bd3d7e858431893ace`.
- **Test file:** `src/engine/__tests__/browserStorageAdaptersArms.test.ts` (16 tests). No mock of
  `browserStorageAdapters.ts` itself.
- **COVERAGE.md:** an unreachable-arm row was added for lines 325 and 568 (with branch arms
  324/325 and 567/568).
- **No other changes:** no source, gate, floor, budget, ceiling, prompt, deploy file, scorecard,
  `known-red-tests.json`, `AskKim/Pedigree`, `export/`, `import/`, `upload/` or `old/` file changed.
