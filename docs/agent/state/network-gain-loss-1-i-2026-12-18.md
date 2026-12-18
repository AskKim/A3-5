SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `NETWORK-GAIN-LOSS-1-I` weather cache clock skew

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The saved 7-day weather forecast now checks its age on the same server-adjusted clock it used
when it was saved. Before this fix, a phone clock behind the server made a just-fetched forecast
look stale, and a phone clock ahead made a fresh forecast look stale too soon, so the app
fetched more often than it should.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `NETWORK-GAIN-LOSS-1-I`, row in `docs/plans/workorder-network-gain-loss-1.yaml`,
  recorded from `docs/agent/findings/NETWORK_EDGE_CASES_2026-12-17.md`.
- **Fix commit:** `a9bbc8dcd` — `src/storage/weatherForecast.ts` now imports `nowEpochMs` beside
  `nowIsoUtc` from `../domain/models` and defaults `isWeatherCacheFresh(..., nowMs = nowEpochMs())`.
  `nowIsoUtc()` writes `fetchedAtIso` from `nowEpochMs() + skew`, so the freshness check now uses
  the same adjusted time base. An explicit `nowMs` argument is unchanged.
- **Red-first failing check:** `src/storage/__tests__/weatherForecast.test.ts` →
  `uses the server-adjusted clock for a fresh cache when the device clock is behind (NETWORK-GAIN-LOSS-1-I)`
  and `uses the server-adjusted clock for cache freshness when the device clock is ahead (NETWORK-GAIN-LOSS-1-I)`.
  On `36d610969` before the fix, both failed with `expected 'live' to be 'cache'` (the raw clock made
  the cache look stale, so `fetchWeeklyWeatherForecast` called the network). After the fix the full
  file passes 19/19.
- **Checks:** `npx vitest run src/storage/__tests__/weatherForecast.test.ts` — 19 tests pass;
  `npx tsc --noEmit` — exit 0.
- **Scope:** no other defect row, gate, ceiling, bundle budget, master prompt or boot-locked file
  was changed.
- **Limits:** the proof is a focused jsdom test with fake timers and a stubbed `fetch`; no live
  browser walk at 390 x 844 was run for this row.
