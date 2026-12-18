SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `NETWORK-GAIN-LOSS-1-K` cacheFirst quota failure

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The service worker's cache-first handler now answers with the network response even when the cache
is full or unavailable. Before this fix, a full cache (`QuotaExceededError`) or a broken Cache
Storage turned a successful diagnostics, developer-console or OCR fetch into a failed request.
Now a cache read or write failure is ignored and the fetched file is returned.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `NETWORK-GAIN-LOSS-1-K`, row in `docs/plans/workorder-network-gain-loss-1.yaml`,
  recorded from `docs/agent/findings/NETWORK_GAIN_LOSS_2026-12-17.md` (also
  `docs/agent/findings/NETWORK_EDGE_CASES_2026-12-17.md`).
- **Fix commit:** `4778e28c3` — `src/sw.ts` (`cacheFirst`): `caches.match` is wrapped so a cache
  read failure falls through to the network, and `caches.open` plus `cache.put` are wrapped so a
  full cache or unavailable Cache Storage no longer rejects the route handler. A successful fetch
  is always returned, and the existing rule that a failed answer is not stored stays unchanged.
- **Red-first failing check:** `src/__tests__/serviceWorker.test.ts` →
  `runtime caches — the files kept out of the precache stay usable offline >
  answers with the fetched response when a cache write hits QuotaExceededError (NETWORK-GAIN-LOSS-1-K)`
  and `falls back to the network when reading the cache fails (NETWORK-GAIN-LOSS-1-K)`.
  Before the fix both failed: the write case threw `QuotaExceededError` from `src/sw.ts:351` and
  the read case threw `InvalidStateError` from `src/sw.ts:344`. After the fix both pass.
- **Checks:** focused suite `src/__tests__/serviceWorker.test.ts` — 1 file / 48 tests pass;
  `npx tsc --noEmit` passes. Gates and landing checks are recorded in the final landing report.
- **Scope:** `src/sw.ts` `cacheFirst` and its two focused tests only; no gate, ceiling, budget,
  master prompt, findings page or boot-locked file was changed.
- **Limits:** the proof is a jsdom worker test with stubbed `caches` and `fetch`; no live browser
  walk at 390 x 844 was run for this row. OCR is hidden in the keeper build; the diagnostics route
  is the live keeper consumer of `cacheFirst`.
