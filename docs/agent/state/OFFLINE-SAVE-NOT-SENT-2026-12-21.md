SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# OFFLINE-SAVE-NOT-SENT — a save must say it stayed on this device and was not sent — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

## PART 1 — FOR HUMANS

**The defect.** When requests failed while the browser still said it was online, the app swallowed the
failed request, showed no offline banner, and a weight or care save still toasted `Weight Check
logged.`. The keeper could believe the work was sent when it was only on this device. This was the
open finding in `docs/agent/findings/OFFLINE_SIGNAL_LOSS_KEEPER_WALK_2026-12-21.md`.

**What the keeper sees now.** A failed request while `navigator.onLine` stays true marks connectivity
unreachable, so the existing mobile offline banner shows (`Unreachable or captive Wi-Fi — saving
locally.` with `Try again`). A care-log save while unreachable says `Weight Check saved on this device
only. Not sent.` (any entry type uses its own name). The local entry, the weight update and the list
row are saved as before. A later accepted response clears the unreachable state.

**Plain words used.** `saved on this device only. Not sent.` No retry is promised. The not-sent screen
state is the existing connectivity banner driven by `getConnectivitySnapshot()`; it was chosen
because the app already uses it for the offline / unreachable state and its `Try again` door, and it
sits at the top of every mobile screen.

**Not touched:** `prompts/master_system_prompt.md`, the scorecard, `release.yml`, `deploy-pages.yml`,
the live repo `AskKim/Pedigree`, the keep-off list, and every ceiling or budget. `src/App.tsx`,
`src/main.tsx` and `index.html` stay locked and unchanged. No branch was deleted.

**Browser proof at 390x844 on the keeper build.** Build entry `assets/index-B02z5BTd.js` (sha256
prefix `8860b3438f56`, base `/`, keeper direction, `commit` on the printed build). Served a fresh copy
of `dist/` on the chat preview host. Onboarded `Offline Truth Farm`, Rabbit only, added `Bramble`, and
opened Bramble's profile. Then set requests to fail with `context.setOffline(true)`; `navigator.onLine`
stayed `true` and `fetch('/build.json?probe=...')` rejected. Dispatched `focus` so the app's update
check requests failed. The screen then showed `Unreachable or captive Wi-Fi — saving locally.` with
`Try again`. Opened `Log weight or care`, Weight `5#4`, short note `Offline weigh-in 3`, pressed `Save
Entry`. The screen showed `Weight Check saved on this device only. Not sent.` with `Dismiss` above the
form, the `Unreachable or captive Wi-Fi — saving locally.` banner remained, the weight card showed
`5 lb 4 oz`, and the journal grew to 3 entries. No `Weight Check logged.` text appeared.

Screens:
- `docs/agent/state/offline-save-not-sent-2026-12-21-banner-390.webp` — banner state before the save.
- `docs/agent/state/offline-save-not-sent-2026-12-21-toast-390.webp` — toast plus banner after the save.

## PART 2 — FOR AI / DEVELOPERS

**Base.** Fresh `origin/main` `4b5c1835f` (fetched and merged into this branch before edits).

**Root cause.** `fetchJsonNoStore` in `src/storage/pwaUpdateManager.ts` swallowed a failed request
while `navigator.onLine` stayed true, so connectivity stayed `online`, no offline banner rendered, and
`addCareLogAction` in `src/hooks/workspaceStore/useCareLogActions.ts` always called
`deps.notify(`${draft.type} logged.`)`.

**Source changes.**
- `src/storage/storageProtection.ts` — new `markNetworkUnreachable()` sets the existing
  `probeStatusState = 'unreachable'` and notifies listeners; `recordAcceptedResponseDateSkew()` clears
  the unreachable state on an accepted response. Several `probeDetail` strings were shortened to keep
  boot bytes under the cap; every substring asserted by tests is kept.
- `src/storage/pwaUpdateManager.ts` — the `fetchJsonNoStore` catch calls `markNetworkUnreachable()` so
  a failed request while the browser says online shows the offline state.
- `src/hooks/workspaceStore/useCareLogActions.ts` — the care-log success notice reads
  `getEffectiveOnlineStatus()`: online keeps `${draft.type} logged.`; otherwise
  `${draft.type} saved on this device only. Not sent.`.

**Red-first test.** New `src/hooks/__tests__/offlineSaveTruth.test.tsx` > `a save while requests fail
but navigator.onLine stays true` > `marks the app unreachable and says the work is on this device only
and was not sent`. It boots the real `useWorkspaceStore`, stubs `fetch` to reject with
`navigator.onLine` true, runs `checkForPwaUpdateNow()`, then saves a weight care log.
- Before the fix: failed at `expect(connectivity.isEffectivelyOnline).toBe(false)` (it was `true`), then
  the toast would have been `Weight Check logged.`.
- After the fix: passes; snapshot is `captive_or_unreachable`, `statusMessage` is
  `Weight Check saved on this device only. Not sent.`, and the care log row exists.

**Focused tests.** 11 files / 123 tests pass: `offlineSaveTruth.test.tsx`,
`storageProtection.test.ts`, `pwaUpdateManager.test.ts`, `pwaUpdateRemainder.test.ts`,
`pwaUpdateFinalSeams.test.ts`, `pwaUpdateStaleShell.test.ts`, `pwaUpdateAutoApply.test.ts`,
`es2018AndPwaUpdate.test.ts`, `careLogActions.test.ts`, `taskAndCareLogWrites.test.tsx`,
`loadedStoreSaveWrites.test.ts`.

**Checks.** `npx tsc --noEmit` PASS; `npm run build` PASS; `npm run verify:chunks` PASS;
`npm run verify:gates` PASS; `npm run verify:bundle-budget` PASS in both directions. Coverage,
`preflight:lint` and `gen-preflight` were not run locally; the Merge Train runs `preflight:lint` and
`gen-preflight` on the merged tree.

**Keeper boot bytes (base `/`, keeper direction, `readBootClosure`, cap 1,242,112 B = 1213 KiB,
ceiling unchanged).**
- Before this change: **1,242,089 B** (23 boot chunks, 23 B headroom), entry `index-DNCDWfVn.js`.
- After this change before landing: **1,242,069 B** (23 boot chunks, 43 B headroom), entry
  `index-B02z5BTd.js` — **20 B less** than the base, still the same 23 boot chunks. Trims were the
  shortened `probeDetail` strings in `src/storage/storageProtection.ts`; no ceiling, budget, chunk
  list or gate moved.
- After merging `origin/main` `44f8f2ee3` and after landing: **1,242,069 B** (23 boot chunks, 43 B
  headroom), entry `index-14Y5Z79Z.js` on the merged tree (`verify:chunks` PASS, `verify:bundle-budget`
  PASS both directions on the pre-merge tree). The 390x844 browser proof was captured on the pre-merge
  commit `56df9b3e0` build `index-B02z5BTd.js`; no source file of this fix changed in the merge.

**Landed.** Branch commit `56df9b3e0`, merge of `origin/main` `44e79f032`, landed on `main` in merge
`911ea657e` (queue `queue-1797875560768-44e79f032`).
