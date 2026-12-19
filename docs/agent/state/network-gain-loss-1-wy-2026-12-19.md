SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `NETWORK-GAIN-LOSS-1-W` offline Reload and `-Y` rolling backup order (2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

When the About build stamp shows a new version, Reload clears the old worker and caches before it opens a fresh address. Before fix W, that cleanup also ran while the device was offline, so the cached app shell was lost. Now an offline Reload keeps the installed worker and every cache, stays on the cached page, and says plainly: `You are offline. The app stays on the copy already installed. Reconnect and reload to update.`

Rolling local backups keep the newest few recovery points. Before fix Y, the backup stamp used the adjusted clock and pruning sorted those stamps newest-first. After a backward clock correction, the new backup sorted as the oldest and was deleted. Now each new backup is stamped no earlier than the last saved backup plus 1 ms, so pruning and the listing keep the just-written backup newest and restorable.

## PART 2 — FOR AI / DEVELOPERS

- **Defects:** `NETWORK-GAIN-LOSS-1-W` and `NETWORK-GAIN-LOSS-1-Y`, rows in `docs/plans/workorder-network-gain-loss-1.yaml`, recorded from the findings page `NETWORK_FRESH_EYES_2026-12-18.md`, retired and removed in `ea885b4aa` (2026-12-18; listed in `docs/agent/state/findings-retirement-landed-2026-12-18.md:96`).
- **Fix commit:** `3a6a60c32` — `fix(network): keep offline reload caches and rolling backup order`.
- **W code anchor:** `src/components/AdminBuildStamp.tsx` (`reloadFromNetwork`, `RELOAD_OFFLINE_MESSAGE`, `handleReload`). `reloadFromNetwork()` returns false before cleanup when `isOfflineNow()`, and `handleReload` shows the offline sentence instead of the blocked-navigation sentence. The online path still unregisters workers, deletes caches and replaces with `?fresh=`.
- **W red-first failing checks:** `src/components/__tests__/adminBuildStamp.updateCheck.test.tsx` — `keeps the installed worker and caches when Reload runs offline (NETWORK-GAIN-LOSS-1-W)` failed `expected true to be false`; `shows a plain offline message and keeps caches when the network drops before Reload (NETWORK-GAIN-LOSS-1-W)` failed with the offline sentence missing. Both pass after the fix.
- **Y code anchor:** `src/storage/storageProtection.ts` `saveRollingSnapshotBackup`: reads `listRollingSnapshotBackups()`, uses `Date.parse(recent[0]?.savedAtIso ?? '')` and `Math.max(getAdjustedNowMs(), lastSavedMs + 1 || 0)` for both the rolling key and `savedAtIso`. Existing newest-first pruning and listing then keep the just-written backup newest under backward clock movement.
- **Y red-first failing check:** `src/storage/__tests__/storageProtectionRollingBackups.test.ts` — `keeps the just-written backup and lists it newest when the clock moves backward (NETWORK-GAIN-LOSS-1-Y)` failed `expected 2 to be 3` before the fix and passes after.
- **Checks:** focused suites `adminBuildStamp.updateCheck.test.tsx`, `adminBuildStamp.render.test.tsx`, `storageProtectionRollingBackups.test.ts`, `storageProtection.test.ts` — 4 files / 90 tests pass; `npx tsc --noEmit` exit 0; keeper build base `/`, `npm run build && npm run verify:chunks` PASS, boot 25 chunks / 1213 KiB (1,242,102 B, 10 B under the unchanged 1,242,112 B ceiling).
- **390 x 844 walk:** on the dev preview build base `/A3-5/` served locally in headless Chromium 159. W: outdated build banner shown from a stubbed `build.json`; dropped offline (`navigator.onLine` false); tapped Reload; URL stayed `/A3-5/settings/`, registrations stayed 1, caches stayed `workbox-precache-v2-http://127.0.0.1:3017/A3-5/` and `pedigree-manual-offline`, offline sentence shown, 0 page errors. Y: called the built `saveRollingSnapshotBackup` with 1, 2 and 3 animals and cap 2; `listRollingSnapshotBackups` kept 2 with the 3-animal save first; reloaded `/A3-5/import-export/`, opened Backup Vault, restored the `3 animals` rolling row, saw `Restored rolling snapshot: 3 animals (1 active, 2 archived).`, 0 page errors. The browser Y walk did not move the browser clock backward; that case is proved by the mocked-clock unit test.
- **Scope:** `src/components/AdminBuildStamp.tsx`, `src/storage/storageProtection.ts`, their focused tests, `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md`, `src/app/adminPlanRunSummary.ts`, this page, `docs/plans/workorder-network-gain-loss-1.yaml` rows W and Y, both README rows, the chats wire entry and `docs/agent/team/wire/INDEX.md`; no gate, ceiling, budget, master prompt or boot-locked file changed.
