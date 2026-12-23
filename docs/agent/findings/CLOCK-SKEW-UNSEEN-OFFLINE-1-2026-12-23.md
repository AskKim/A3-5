SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# CLOCK-SKEW-UNSEEN-OFFLINE-1 — a wrong device clock with no server `Date` header writes a wrong date and nothing warns — 2026-12-23

**Last-Edited Timestamp:** 2026-12-23
**Job:** idle shape 16, "one cheap check that would have caught a defect found this week", applied to the finding `CLOCK-SKEW-UNSEEN-OFFLINE-1` from the shape 34 follow-up walk (`docs/agent/state/SHAPE-34-TIMEZONE-OFFLINE-2026-12-23.md`). Check job only; no fix written.
**Base:** fresh `origin/main` `729f4faf6` (walk evidence on `452db35e3`).
**Status:** open, pending fix. The check is expected red on `main` until the fix lands.

## PART 1 — FOR HUMANS

**The defect.** With no server `Date` header, the app never learns that the device clock is wrong. No banner shows. If the clock is set ahead, the app writes that wrong local date into a new record with no mark.

**Evidence from the walk.** Build stamp: base `/`, keeper build on `452db35e3`, entry `assets/index-Ch1SRxmS.js` (378,698 B = 369.82 KiB), `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-23T09:48:05.587Z`, `commit` `452db35e`, `dev` false, precache 126 entries / 4652.84 KiB. In `Pacific/Kiritimati` at local Dec 25, 2026 12:30 AM, the keeper saved Cedar's care log `Offline walk note 2` (date `2026-12-25`, row `Dec 25, 2026 · Journal Note · Added after the change`) and task `Offline walk task` (due `2026-12-25`). After the device moved back to `America/Chicago` at local Dec 24, 2026 4:30 AM, both still read `Dec 25, 2026` — one day ahead of today (`2026-12-24`) — and no banner showed in any state. Home read `1 overdue · 0 today · 1 upcoming`; the care-log date guard then refused `2026-12-25` with `That date is after today. Pick today or earlier.` The walk page holds the full tables and 64 screenshots.

**Why nothing catches it (code path).**

- `src/storage/storageProtection.ts:620` — `clockSkewMsState` starts as `null` on every load.
- `:672-687` — `recordServerDateHeaderSkew(dateHeader)` returns `null` when the header is missing or empty, so it never sets `clockSkewMsState` or calls `setCoreClockSkewMs`.
- `:692-703` — `recordAcceptedResponseDateSkew(response)` passes `response.headers.get('date')` to that function.
- `:580`, `:725-735` — `clockDriftWarning` needs a non-null `clockSkewMsState` beyond the 5-minute `CLOCK_DRIFT_WARNING_THRESHOLD_MS`, so it stays `false`.
- `src/App.tsx:1366` — the clock banner renders only when `connectivity.clockDriftWarning` is true.
- `src/domain/models/helpers.ts:174-176` — `todayDateIso()` reads `nowEpochMs()`, which adds `0` when no skew was recorded, so it follows the device clock.
- `:186-200` — `recordDateRefusalMessage(recordDateIso, birthDateIso, todayIso = todayDateIso())` compares against that device-inferred today, so a date the wrong clock made appears valid.
- `src/components/HerdScreen.tsx:708` — care-log `Entry date` defaults to `todayDateIso()`; `src/components/herd/HerdCareJournal.tsx:253`, `:300` uses the guard and sets `max` to the same today; `src/components/TasksScreen.tsx:200` sets the Add Task default due the same way. No screen or record marks a date as device-inferred.

**The check (pending fix).** `checks/clock-skew-offline/clockSkewUnseenOffline.test.ts` runs headless in Node under its own Vitest config. It starts a loopback HTTP server with `res.sendDate = false`, confirms 2 responses carry 0 `Date` headers, sets the device clock one day ahead of the true time (Chicago local `2026-12-25` vs true local `2026-12-24`), then calls the real app functions above.

- **Command:** `npm run check:clock-skew-offline`
- **Fails today because:** `clockSkewMsState` stays `null`, `clockDriftWarning` stays `false`, `todayDateIso()` gives `2026-12-25`, and `recordDateRefusalMessage('2026-12-25', '2025-11-20')` returns `null` — the wrong local date is accepted and nothing warns.
- **Number it gives today:** `guardsFired=0/2` (clock warning shown 0, wrong date refused 0); `wrongDateAcceptedUnmarked=1/1`; exit code 1.
- **Passes only when a later fix makes either guard fire:** a clock warning shows (`clockDriftWarning` true or a recorded `clockSkewMs`) or the care-log date guard refuses the device-ahead date. No fix was written in this job.
- **Why it is a pending fix, not a known-red entry:** `docs/agent/known-red-tests.json` is empty and may only shrink — a new red row is a hard failure in `verify:test-baseline` — and a check wired into `scripts/gates.json` would turn `verify:gates` red and block landings. So the check is not in `scripts/gates.json`; it runs only by this command, and it sits outside the root Vitest scan (`src/` and `scripts/` only), so the main suite, CI and `verify:coverage` do not run it.

**The ledger line.** `docs/decisions/decisions.json` row `2026-12-23-clock-skew-unseen-offline-pending-check` and its line in `docs/decisions/INDEX.md`: a defect found by a walk gets one deterministic check that fails on today's code; while red it stays out of the gates and the known-red list, marked pending fix with the defect id.

**Next job this revealed:** the fix itself — an offline-safe clock guard (or a device-inferred date mark) that makes `npm run check:clock-skew-offline` pass and can then move into the suite or a gate. Not written here.

## PART 2 — FOR AI / DEVELOPERS

- **Defect id:** `CLOCK-SKEW-UNSEEN-OFFLINE-1`.
- **Check files:** `checks/clock-skew-offline/clockSkewUnseenOffline.test.ts`, `checks/clock-skew-offline/vitest.config.ts`; script `package.json` `check:clock-skew-offline`; listed in `prompts/preflight/uni/manifest/preflight.manifest.json` `coverage.excludedGates` and in `scripts/README.md`; not in `scripts/gates.json`.
- **Deterministic setup:** loopback HTTP server on `127.0.0.1:0` with `res.sendDate = false`; `vi.useFakeTimers()` + `vi.setSystemTime('2026-12-25T16:30:00.000Z')`; `TZ=America/Chicago` from the check's own Vitest config; no browser, no network.
- **Guards counted (2):** (1) clock warning shown — `getConnectivitySnapshot().clockDriftWarning` or a non-null `clockSkewMs` after `recordAcceptedResponseDateSkew`; (2) wrong date refused — `recordDateRefusalMessage(todayDateIso(), '2025-11-20')` non-null.
- **No app source, banner, date guard, ceiling, cap, gate, `scripts/gates.json`, `docs/agent/known-red-tests.json`, prompt, work order, `AGENTS.md` or Pedigree change.**
