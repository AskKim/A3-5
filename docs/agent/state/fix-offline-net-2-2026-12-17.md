SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — OFFLINE-NET-2 stale-shell fetch held by Manual Offline Mode (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Job 45's network walk found `OFFLINE-NET-2`: with Manual App Offline Mode on, opening a route still made `GET /build.json` reach the origin. The route loader called `detectStaleShell()` on first render, and that function fetched the deployed build manifest without asking the offline switch.

**Fixed in `491896798`, with the boot-budget trim in `db9aaacf7`.** The app wires the existing `getEffectiveOnlineStatus()` check from `src/storage/storageProtection.ts` into the route loader's defaults. `loadWithSingleRetry()` checks it before calling `detectStaleShell()`, so while Manual Offline Mode is on the route open makes no `/build.json` request and does not cache an offline answer. When the switch is off, it calls `detectStaleShell()` and checks as before. The first version added 146 bytes to the boot chunk and failed the keeper bundle budget by 103 bytes, so the gate moved to the caller and the defaults update dropped avoidable bytes; both bundle directions now pass with the keeper boot at the 1213 KiB ceiling.

The service worker was not changed. It cannot read the page's `localStorage` switch, and its `/build.json` handler only runs if a page or browser asks for the file. `OFFLINE-NET-1` (`GET /settings/`, service worker network-first navigation) and `OFFLINE-NET-3` (`GET /sw.js`, browser update check) are not covered by the same page-side gate and stay recorded. `OFFLINE-NET-4` is the deliberate About external link and stays recorded. The five-path notice does not name `OFFLINE-NET-2`, so it was left unchanged.

### Red and green proof

- Red: the new offline tests failed before the fix. Route open made one `/build.json` call while the switch was on (`expected [ [ '/build.json', …(1) ] ] to have a length of +0 but got 1`), and the direct `detectStaleShell()` offline check returned `current` and fetched `/build.json`. The switch-off cases passed.
- Green: after the final change the affected suites pass (41 tests in 6 files). `verify:extraction` required the storage-backed Manual Offline Mode tests to live under `src/storage/__tests__`, so they moved there in `e13ba6f5a`; the route-open gate cases are in `src/storage/__tests__/offlineNet2StaleShell.test.ts`, including a later route open after the switch turns off. `src/utils/__tests__/staleShell.test.ts` is back to its original tests because the gate now sits in the caller.

### Checks run

- `npx vitest run src/utils/__tests__/staleShell.test.ts src/utils/__tests__/lazyRouteStaleShell.test.tsx src/storage/__tests__/offlineNet2StaleShell.test.ts src/utils/__tests__/lazyRoute.test.ts src/storage/__tests__/pwaUpdateStaleShell.test.ts src/app/__tests__/pedigreeAppWiringHooks.test.ts` — 41 passed in 6 files.
- `npx tsc --noEmit` — exit 0.
- `npm run verify:bundle-budget` — PASS for both dev preview (base `/A3-5/`) and keeper (base `/`); keeper boot 25 chunks / 1213 KiB, at the ceiling.
- `npm run verify:gates` — PASS.
- `npm run verify:landing-tree` — PASS.
- `npm run audit:docs -- --check` — PASS.
- `npm run verify:agent-doc-links` — PASS.
- `npm run verify:wire-index` — PASS.

### What the tests cover and do not cover

The tests cover the page-side gate: `loadWithSingleRetry()` uses the wired `getEffectiveOnlineStatus` check, makes no `/build.json` fetch while Manual Offline Mode is on, still checks when it is off, and checks again after the switch turns off. They do not drive a real browser or service worker. The service worker was not changed, and `OFFLINE-NET-1`, `OFFLINE-NET-3` and `OFFLINE-NET-4` remain as recorded in the findings page.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `OFFLINE-NET-2`, recorded in `OFFLINE_SWITCH_NETWORK_LOG_2026-12-17.md` — retired 2026-12-18; fixed in `e062ac391` and `db9aaacf7`; see docs/agent/state/offline-switch-network-log-2026-12-17.md.
- **Commits:** `491896798` (initial fix), `e13ba6f5a` (moved storage-backed tests under `src/storage/__tests__`), `db9aaacf7` (moved gate to caller and trimmed boot bytes to pass the bundle budget) on `freebuff/40e9237881b075ab5d398d90`.
- **Files changed:** `src/utils/lazyRoute.tsx` adds `ChunkReloadOptions.isOnline`, keeps it through `configureLazyRouteDefaults`, and checks it in `loadWithSingleRetry` before calling `detectStaleShell()`; `src/app/pedigreeAppWiring.ts` wires `getEffectiveOnlineStatus`; tests in `src/storage/__tests__/offlineNet2StaleShell.test.ts` and `src/app/__tests__/pedigreeAppWiringHooks.test.ts`. `src/utils/staleShell.ts` has no net change.
- **Why not the service worker:** the switch lives in page `localStorage`; the worker cannot read it, and the page-side gate stops the request at its source. `OFFLINE-NET-1` and `OFFLINE-NET-3` are outside that same gate and were left recorded.
- **Red/green:** tests added first and seen red (`expected 'current' to be 'unknown'`; `expected [ [ '/build.json', …(1) ] ] to have a length of +0 but got 1`), then green after the change.
- **No change:** no new dependency, no new module or screen, no service worker change, no notice copy change, and no gate, budget, ceiling or scorecard change.
