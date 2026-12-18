SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `NETWORK-GAIN-LOSS-1-J` stale-shell reload marker clock skew (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The app allows one automatic reload when an old copy fails to open a screen after a deploy. A five-minute marker in the tab's session memory stops a second reload loop, and lets a later deploy recover after the window passes.

Before this fix, the marker compared raw device clock times. If the device clock jumped forward, the marker looked more than five minutes old too soon, so the guard expired early. If the device clock jumped backward, the marker looked new for longer, so recovery was blocked.

Now the marker uses one clock that does not jump with the device clock. The five-minute window is real elapsed time. A marker that is ahead of the clock is treated as expired, so a backward jump does not block recovery.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `NETWORK-GAIN-LOSS-1-J` from `docs/agent/findings/NETWORK_EDGE_CASES_2026-12-17.md` (idea 9), row in `docs/plans/workorder-network-gain-loss-1.yaml`.
- **Code anchors:** `src/utils/freshShellReload.ts` (`freshReloadNowMs`, `isFreshReloadMarkerRecent`), `src/utils/staleShell.ts` (`freshReloadPending`, `markFreshReloadPending`, `freshShellReloadUrl`), and the fresh-marker URL callers `src/utils/lazyRoute.tsx` and `src/storage/pwaUpdateManager.ts`.
- **Time base:** the rest of the app stamps records with the server-adjusted clock (`nowEpochMs`), but that clock still moves when the device wall clock jumps. A marker duration needs a monotonic base: `freshReloadNowMs = () => performance.timeOrigin + performance.now()`, anchored to wall time at page load and unaffected by wall-clock jumps while the page is open. `isFreshReloadMarkerRecent` rejects a stamp ahead of `nowMs` (backward jump), so recovery is not blocked.
- **Fix commits:** `3f78d33e4` — `fix(network): put stale-shell reload marker on a monotonic clock base (NETWORK-GAIN-LOSS-1-J)`; `28e78c682` and final `f84d5bdc1` shrank the helper and check to hold the unchanged keeper boot ceiling (measured 1,242,109 B = 1,213 KiB, 3 B under).
- **Red-first failing checks:** `src/utils/__tests__/staleShell.test.ts` on main before the fix:
  - `keeps the one-reload marker pending across a forward clock jump (NETWORK-GAIN-LOSS-1-J)` failed `AssertionError: expected false to be true` after one real minute plus a +6 minute system-time jump.
  - `allows recovery after five real minutes when the clock jumps backward (NETWORK-GAIN-LOSS-1-J)` failed `AssertionError: expected true to be false` after six real minutes plus a -6 minute system-time jump.
- **Build check:** `npm run build` then keeper boot closure measured 1,242,109 B against the unchanged 1,213 KiB (1,242,112 B) ceiling; `npm run verify:bundle-budget` PASS for both dev preview and keeper.
- **Checks:** focused suites `staleShell.test.ts`, `lazyRouteStaleShell.test.tsx`, `lazyRoute.test.ts`, `offlineNet2StaleShell.test.ts`, `pwaUpdateStaleShell.test.ts`, `pwaUpdateManager.test.ts` — 6 files, 64 tests pass; `npx tsc --noEmit` exit 0. Gate and landing checks are recorded in the final landing report.
- **Behaviour kept:** a marker is still pending within five real minutes, expires after five real minutes, survives reload via the existing sessionStorage key, and storage-blocked hosts still allow the reload. The marker stays a plain numeric stamp, so an older stored value still reads.
- **Scope:** rows I and K–Y, gates, ceilings, scorecard, master prompt, boot-locked files and the live repo were not changed.
- **Limits:** the proof is a focused jsdom test with fake timers; no live 390 x 844 browser walk was run for this row. A wall-clock jump that happens exactly between marking and the reload (milliseconds) is not covered by the new page's monotonic anchor.
