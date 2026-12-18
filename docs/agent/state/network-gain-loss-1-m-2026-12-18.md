SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `NETWORK-GAIN-LOSS-1-M` share-inbox partial read

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The app now keeps the shared files it has already read when a later file in the share inbox
fails. Before this fix, `collectSharedTargetFiles` read, pushed and deleted each share-inbox key
in one loop inside a single `try`. If a later key's body read or name decode threw, the outer
`catch` returned `[]`, so files already read and deleted from the inbox were lost. Now each key is
read in its own `try`: a bad key is skipped and not deleted, and the files already read are still
returned.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `NETWORK-GAIN-LOSS-1-M`, row in `docs/plans/workorder-network-gain-loss-1.yaml`,
  recorded on `docs/agent/findings/NETWORK_GAIN_LOSS_2026-12-17.md` (also
  `docs/agent/findings/NETWORK_EDGE_CASES_2026-12-17.md`).
- **Fix commit:** `37d0ec8fa` — `src/app/ports/incomingFile.tsx` (`collectSharedTargetFiles`):
  each share-inbox key read, decode and delete sits in a per-key `try`/`catch`. A throwing key is
  skipped without `cache.delete`, so earlier files already deleted stay in the returned list and
  the bad key remains in the inbox for a later retry. The outer `try` still returns `[]` when the
  cache cannot open or `keys()` fails.
- **Red-first failing check:** `src/app/ports/__tests__/incomingFilePort.test.ts` →
  `web file launch port > keeps earlier shared files when a later key read throws (NETWORK-GAIN-LOSS-1-M)`
  and `keeps earlier shared files when a later key name cannot be decoded (NETWORK-GAIN-LOSS-1-M)`.
  Before the fix both failed with `expected [] to deeply equal [ 'a.json' ]`; after the fix both
  pass and only the first key is deleted.
- **Checks:** focused suites `incomingFilePort.test.ts` and `incomingFilePortArms.test.tsx` — 2
  files / 40 tests pass; `npx tsc --noEmit` passes; `npm run verify:silent-catches` passes.
- **Scope:** `collectSharedTargetFiles` and its two focused tests only; no gate, ceiling, budget,
  master prompt, scorecard, findings page or boot-locked file was changed.
- **Limits:** the proof is a jsdom port test with a stubbed `caches`; no live browser walk at
  390 x 844 was run for this row.
