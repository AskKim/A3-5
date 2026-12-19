SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `NETWORK-GAIN-LOSS-1-U` and `NETWORK-GAIN-LOSS-1-V`

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

Choosing a weather location or saving manual coordinates now sends one forecast request instead of
two. The calendar's settings-change effect does the single fetch, so the saved cache and offline
rules still apply, and a failed manual-coordinate fetch still shows the plain sentence and Retry.

Manual Offline Mode now follows a switch made in another tab. The second tab hears the `storage`
change, updates its own status, and tells the service worker, so it stops making network calls
without a reload.

## PART 2 — FOR AI / DEVELOPERS

- **Defects:** `NETWORK-GAIN-LOSS-1-U` and `NETWORK-GAIN-LOSS-1-V`, rows U and V in
  `docs/plans/workorder-network-gain-loss-1.yaml`; the findings page `NETWORK_FRESH_EYES_2026-12-18.md`
  that recorded them was retired and removed in `ea885b4aa` (2026-12-18; listed in
  `docs/agent/state/findings-retirement-landed-2026-12-18.md:96`).
- **Fix commit:** `218732366` — `src/components/BreedingCalendarPanel.tsx`: `handleSelectLocation`
  and `handleSaveManualCoordinates` now only persist the weather settings and clear stale messages;
  the settings-change effect is the one forecast fetch, so it sets `weatherFailed` and applies the
  cache and offline rules. `src/storage/storageProtection.ts`: the connectivity hook's existing
  browser-listener attach block sets `window.onstorage`; a `storage` event for
  `pedigree_manual_offline_v1` calls `setManualOfflineMode(event.newValue === 'true')`, which
  updates the snapshot and `probeDetail`, posts `{ type: 'OFFLINE', on }` to the service worker and
  notifies listeners. Follow-up commit `b3b144e0c` moved the listener into that block and dropped
  the shared helper to fit the unchanged keeper boot budget: boot closure 1,242,072 B, 40 B under
  1,213 KiB.
- **Red-first failing checks:** before the fix, on `95816bdf9`:
  - `src/components/__tests__/breedingCalendarPanelFlows.render.test.tsx` →
    `saves manual coordinates with exactly one forecast request (NETWORK-GAIN-LOSS-1-U)` and
    `selects a searched location with exactly one forecast request (NETWORK-GAIN-LOSS-1-U)` both
    failed with `expected "vi.fn()" to be called 1 times, but got 2 times`.
  - `src/storage/__tests__/storageProtection.test.ts` →
    `connectivity hooks > follows a manual offline change made in another tab (NETWORK-GAIN-LOSS-1-V)`
    failed with `expected false to be true` for `result.current.manualOffline`.
  After the fix all pass, including the Retry-on-failed-manual-fetch check.
- **Checks:** focused suites `storageProtection.test.ts`,
  `breedingCalendarPanelFlows.render.test.tsx`, `offlineNet1ServiceWorkerMessage.test.ts` and
  `weatherDrawer.render.test.tsx` — 4 files / 83 tests pass; `npx tsc --noEmit` passes.
- **390 x 844 walk:** headless Chromium 159 against the Vite dev server on fresh source, sample
  herd, Open-Meteo forecast requests routed and aborted:
  - saving manual coordinates `45, -72` sent 1 forecast request, showed the plain failure sentence
    and an enabled `Retry`; selecting the searched result `Madison, WI` sent 1 forecast request and
    showed `Retry`;
  - a second tab on `/settings/` showed `Manual Offline — network held, work saved here.` after
    `pedigree_manual_offline_v1` was set to `true` in the first tab, and cleared after it was set
    to `false`;
  - page errors: 0.
- **Scope:** `src/components/BreedingCalendarPanel.tsx`, `src/storage/storageProtection.ts`, their
  focused tests, `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md`,
  `src/app/adminPlanRunSummary.ts`, this page, `docs/plans/workorder-network-gain-loss-1.yaml` rows
  U and V, `docs/plans/claims/workorder-network-gain-loss-1.json`, both README rows, the
  `docs/agent/findings/NETWORK_GAIN_LOSS_1_U_V_FRESH_EYES_2026-12-18.md` findings page, the chats
  wire entry and `docs/agent/team/wire/INDEX.md`; no gate, ceiling, budget, master prompt,
  `release.yml` or boot-locked file was changed.
- **Limits:** the walk used the dev server and routed forecast requests, not a production build or a
  physical phone; the second tab change was made by setting the storage key in the first tab, not
  by pressing the Settings switch.
