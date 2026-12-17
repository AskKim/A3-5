SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — retrigger cloud-sync scheduler on online and switch-off (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

The hidden cloud-sync auto path was not retriggered when the browser came back online or Manual App Offline Mode was turned off. The walk record is [`docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`](../findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md) and the earlier decision page is [`queue-stuck-1-8-outcome-2026-12-17.md`](./queue-stuck-1-8-outcome-2026-12-17.md).

**Outcome: fixed the retrigger in the hidden cloud-sync path. Red-first test added and green.**

### What changed

- `src/hooks/workspaceStore/useSyncActions.ts` now calls the existing `useConnectivityStatus()` hook and, on the transition from not effectively online to effectively online, calls `scheduleBackgroundCloudSync()`. The call is gated by the existing `getEffectiveOnlineStatus()` check, so a save queued offline or in Manual Offline Mode waits until both the browser is online and the switch is off. No new dependency, transport, hidden-module rule or budget change.
- `src/hooks/__tests__/syncOrchestration.test.tsx` adds two red-first tests: a save queued while manual-offline then the switch turns off, and a save queued while the browser is offline then the `online` event fires. Each asserts the existing cloud sync port (`runCloudAppFolderSync`) is offered the queued work once and that no attempt happens while the switch is on or the browser is offline.
- The queued items still do not drain in the keeper build because cloud sync is hidden and disabled with no token; that keeper drain/clear decision stays Kim's and is not changed here. `QUEUE-STALE-1`, `QUEUE-STALE-2` and `QUEUE-UI-3` stay recorded.

### Checks run

- `npx vitest run src/hooks/__tests__/syncOrchestration.test.tsx src/hooks/__tests__/syncActionsResiduals.test.tst` — 41/41 PASS after 2/2 red.
- `npx tsc --noEmit` — PASS.
- `npm run verify:gates`, `npm run verify:bundle-budget` (keeper boot stays 1213 KiB), `npm run verify:landing-tree`, `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:wire-index` — PASS.

## PART 2 — FOR AI / DEVELOPERS

- **Defects:** `QUEUE-STUCK-1`–`QUEUE-STUCK-8` retrigger fixed in the hidden cloud-sync path; keeper drain transport still absent. `QUEUE-STALE-1`, `QUEUE-STALE-2`, `QUEUE-UI-3` recorded.
- **Code anchors:** `src/hooks/workspaceStore/useSyncActions.ts` (`useConnectivityStatus` + transition effect after `scheduleBackgroundCloudSync`), `src/hooks/__tests__/syncOrchestration.test.tsx` (`cloud app-folder sync` retrigger tests), `src/storage/storageProtection.ts` (`getEffectiveOnlineStatus`, `useConnectivityStatus`).
- **Red proof:** new tests failed with `cloud.run` called 0 times after switch-off and after `online`; green after the effect change (41/41 across both suites).
- **Files edited:** `src/hooks/workspaceStore/useSyncActions.ts`, `src/hooks/__tests__/syncOrchestration.test.tsx`, `docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`, `docs/agent/state/queue-stuck-1-8-outcome-2026-12-17.md`, this page, `docs/README.md` and `docs/agent/README.md` rows, `docs/agent/team/wire/chats.md` and rebuilt `INDEX.md`.
