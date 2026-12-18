SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `NETWORK-GAIN-LOSS-1-L` registration.update hang

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The app's update check now has a time limit on the service worker update request. Before this fix,
if `/version.json` and `/status.json` answered but `/sw.js` never answered, `checkForPwaUpdateNow`
waited forever and `checking` stayed true. Now the request is raced against an 8 second bound. When
the bound passes, the check ends with its existing plain failure answer (`unavailable`) and
`checking` is false, so the keeper can try again.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `NETWORK-GAIN-LOSS-1-L`, row in `docs/plans/workorder-network-gain-loss-1.yaml`,
  recorded on `docs/agent/findings/NETWORK_GAIN_LOSS_2026-12-17.md`.
- **Fix commit:** `19ae14119` — `src/storage/pwaUpdateManager.ts`: `UPDATE_CHECK_TIMEOUT_MS = 8_000`
  and `checkForPwaUpdateNow` now races `waitingRegistration.update()` with a timer that rejects on
  the bound and is cleared in `finally`. The existing `catch` maps the rejection to `'unavailable'`
  and `finally` sets `checking: false` and refreshes `lastCheckedAtIso`. Manifest fetches
  (`UPDATE-CHECK-HANG-1`) are unchanged.
- **Red-first failing check:** `src/storage/__tests__/pwaUpdateFinalSeams.test.ts` →
  `checkForPwaUpdateNow — a stalled registration update > settles within the bound and reports unavailable (NETWORK-GAIN-LOSS-1-L)`.
  Before the fix, after `vi.advanceTimersByTimeAsync(8_000)`, `getPwaUpdateState().checking` was
  still `true` (test failed `expected true to be false`). After the fix it passes and the check
  resolves `'unavailable'` with `update` called.
- **Checks:** focused suites `pwaUpdateFinalSeams.test.ts`, `pwaUpdateManager.test.ts`,
  `offlineNet3ServiceWorkerRegistration.test.ts` and `controllerChangeReloadGuard.test.ts` —
  4 files / 31 tests pass; `npx tsc --noEmit` passes. Keeper boot closure measured 1,242,103 B =
  1,213 KiB, 9 B under the unchanged 1,242,112 B ceiling.
- **Scope:** no change to manifest fetch handling, other defect rows, gates, ceilings, budgets,
  master prompt, scorecard or boot-locked files.
- **Limits:** the proof is a node test with fake timers and a never-settling `registration.update()`;
  no live browser walk at 390 x 844 was run for this row.
