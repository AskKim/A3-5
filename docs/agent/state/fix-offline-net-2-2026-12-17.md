SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — OFFLINE-NET-2 stale-shell fetch held by Manual Offline Mode (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Job 45's network walk found `OFFLINE-NET-2`: with Manual App Offline Mode on, opening a route still made `GET /build.json` reach the origin. The route loader called `detectStaleShell()` on first render, and that function fetched the deployed build manifest without asking the offline switch.

**Fixed in `491896798`.** `detectStaleShell()` now takes the host's connectivity check. The app wires the existing `getEffectiveOnlineStatus()` check from `src/storage/storageProtection.ts` into the route loader's defaults, so while Manual Offline Mode is on the route open makes no `/build.json` request. When the switch is off, it checks as before. An offline answer is not cached, so a later route open checks once the switch is off again.

The service worker was not changed. It cannot read the page's `localStorage` switch, and its `/build.json` handler only runs if a page or browser asks for the file. `OFFLINE-NET-1` (`GET /settings/`, service worker network-first navigation) and `OFFLINE-NET-3` (`GET /sw.js`, browser update check) are not covered by the same page-side gate and stay recorded. `OFFLINE-NET-4` is the deliberate About external link and stays recorded. The five-path notice does not name `OFFLINE-NET-2`, so it was left unchanged.

### Red and green proof

- Red: the new offline tests failed before the fix. The `detectStaleShell()` offline case returned `current` and fetched `/build.json`; route open made one `/build.json` call while the switch was on. The switch-off cases passed.
- Green: after the change the affected suites pass (42 tests). `verify:extraction` required the storage-backed Manual Offline Mode tests to live under `src/storage/__tests__`, so they moved to `src/storage/__tests__/offlineNet2StaleShell.test.ts` in `e13ba6f5a`; `src/utils/__tests__/staleShell.test.ts` keeps the host `isOnline` gate case.

### Checks run

- `npx vitest run src/utils/__tests__/staleShell.test.ts src/utils/__tests__/lazyRouteStaleShell.test.tsx src/storage/__tests__/offlineNet2StaleShell.test.ts src/utils/__tests__/lazyRoute.test.ts src/storage/__tests__/pwaUpdateStaleShell.test.ts src/app/__tests__/pedigreeAppWiringHooks.test.ts` — 42 passed in 6 suites.
- `npx tsc --noEmit` — exit 0.
- `npm run verify:gates` — PASS.
- `npm run verify:landing-tree` — PASS.
- `npm run audit:docs -- --check` — PASS.
- `npm run verify:agent-doc-links` — PASS.
- `npm run verify:wire-index` — PASS.

### What the tests cover and do not cover

The tests cover the page-side gate: `detectStaleShell()` makes no `/build.json` fetch when its `isOnline` check says offline, and the route loader uses the wired `getEffectiveOnlineStatus` check with the switch on and off. They do not drive a real browser or service worker. The service worker was not changed, and `OFFLINE-NET-1`, `OFFLINE-NET-3` and `OFFLINE-NET-4` remain as recorded in the findings page.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `OFFLINE-NET-2`, recorded in [`docs/agent/findings/OFFLINE_SWITCH_NETWORK_LOG_2026-12-17.md`](../findings/OFFLINE_SWITCH_NETWORK_LOG_2026-12-17.md).
- **Commits:** `491896798` (fix) and `e13ba6f5a` (moved storage-backed tests under `src/storage/__tests__`) on `freebuff/40e9237881b075ab5d398d90`.
- **Files changed:** `src/utils/staleShell.ts` adds `DetectStaleShellOptions.isOnline` and returns `unknown` before fetching or memoising when it is false; `src/utils/lazyRoute.tsx` adds the `isOnline` default and passes it from `loadWithSingleRetry`; `src/app/pedigreeAppWiring.ts` wires `getEffectiveOnlineStatus`; tests in `src/utils/__tests__/staleShell.test.ts`, `src/storage/__tests__/offlineNet2StaleShell.test.ts` and `src/app/__tests__/pedigreeAppWiringHooks.test.ts`.
- **Why not the service worker:** the switch lives in page `localStorage`; the worker cannot read it, and the page-side gate stops the request at its source. `OFFLINE-NET-1` and `OFFLINE-NET-3` are outside that same gate and were left recorded.
- **Red/green:** tests added first and seen red (`expected 'current' to be 'unknown'`; `expected [ [ '/build.json', …(1) ] ] to have a length of +0 but got 1`), then green after the change.
- **No change:** no new dependency, no new module or screen, no service worker change, no notice copy change, and no gate, budget, ceiling or scorecard change.
