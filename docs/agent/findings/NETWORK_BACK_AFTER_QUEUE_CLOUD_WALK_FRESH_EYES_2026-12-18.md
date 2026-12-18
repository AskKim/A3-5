SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Network back after queue cloud walk state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/network-back-after-queue-cloud-walk-2026-12-17.md`](../state/network-back-after-queue-cloud-walk-2026-12-17.md)
on fresh `origin/main` `f250d58f8` (`f250d58f80294e62aeb8d9872b63de0cfe68df17`), fetched on
2026-12-18. All 86 lines (67 non-blank, 14,895 bytes) were read in one pass; no part was skipped.
Every path, file name, commit, count, verdict, quoted phrase and page pointer was checked against the
current tree and git history. The source page was not edited; docs only. No code, copy, gate,
script, test or workflow file changed.

**Result: 1 break.**

**Fix status (2026-12-18, source-page commit `c7d5c3927`; findings status in the separate job commit).** The one break is fixed in `c7d5c3927` on [`docs/agent/state/network-back-after-queue-cloud-walk-2026-12-17.md`](../state/network-back-after-queue-cloud-walk-2026-12-17.md); the read above is kept as written. The source page now drops `QUEUE-STALE-2` from the current display/control defects and marks its next-job item fixed in `af7e2a624` (`NETWORK-GAIN-LOSS-1`); `QUEUE-STALE-1`, `QUEUE-UI-3` and the keeper outbox drain/clear decision stay open. The source page's Last-Edited Timestamp is now 2026-12-18. No code or other page changed.

| # | Lines | What the page says | What is true now | Proof |
| --- | --- | --- | --- | --- |
| 1 | 57, 76 | Line 57 lists `QUEUE-STALE-2` as a display/control defect: the notice `Manual App Offline Mode active — network actions held locally.` stays under `Status: Online & Reachable` after disabling until a full reload. Line 76's "Next job revealed" asks to clear that notice when the switch is disabled (`QUEUE-STALE-2`). | Fixed in `af7e2a624` (`fix: bound network waits and stale offline notice (NETWORK-GAIN-LOSS-1)`, 2026-12-17T22:46:27Z), after the walk page commit `0a837d2d3` (2026-12-17T16:34:03Z). `setManualOfflineMode(false)` now clears `probeDetailState = ''` unconditionally, even when `probeStatusState` is still `idle`. | `git merge-base --is-ancestor af7e2a624 origin/main` exits 0. `git show af7e2a624 -- src/storage/storageProtection.ts` shows the `else` branch now always sets `probeDetailState = ''`; current `src/storage/storageProtection.ts:688-707` has that clear. `src/storage/__tests__/storageProtection.test.ts:207` adds `NETWORK-GAIN-LOSS-1: clears the active manual-offline notice when the switch turns off without a probe` and asserts `probeDetail` is `''`. |

### What matched

- **Links and named pages:** the cited findings page
  [`NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`](./NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md),
  the earlier headless walk
  `NETWORK_BACK_AFTER_QUEUE_2026-12-17.md` — retired 2026-12-18; carried by docs/agent/state/queue-stuck-1-8-outcome-2026-12-17.md,
  `queue-stuck-1-8-outcome-2026-12-17.md`, `queue-retrigger-on-online-2026-12-17.md` and
  `offline-outbox-drain-or-stop-decision-2026-12-17.md` all exist; the job 47 page named for offline
  cold boot exists.
- **Commits and history:** `cff50d4ea` (build base), `984b0a85a` (branch base) and `0a837d2d3`
  (walk page commit) exist and are ancestors of `origin/main`; `ab61a3b99` last changed the page
  (pointer note only), and `af7e2a624` is the `QUEUE-STALE-2` fix. The page's
  `Last-Edited Timestamp: 2026-12-17` matches `ab61a3b99` at 2026-12-18T04:17:39Z, which is
  22:17 CST on 2026-12-17.
- **Build stamp:** `appVersion: 0.1.0-alpha.3` matches `package.json:7`; the branch name matches the
  page commit. The entry asset name, byte size, sha256, `sw.js` hash, precache count and OPFS DB size
  are dated build facts from `cff50d4ea` and were not re-run.
- **Quoted wording:** current source has `Offline Ready` and `Offline Workspace Mode — all records
  saved locally on device.` (`src/App.tsx`), `Weight Check logged.`, `Preferences saved successfully.`,
  `Chore saved.` with the offline `.ICS` alarm suffix (`src/hooks/workspaceStore/useBreedingAndTasks.ts`),
  `Skipped update check because device is offline.`, `Connect a Backup Sync folder first.`,
  `Could not ${actionLabel}:` with `connect Backup Sync folder`
  (`src/hooks/useWorkspaceStore.ts:352`), `Manual Offline — work saved here`,
  `Manual Offline` / `Online` with `1 minute ahead` (`formatClockSkewHuman`), `Status: Manual App
  Offline Mode`, `Status: Online & Reachable`, `Manual App Offline Mode active — network actions held
  locally.`, `Cloud App-Folder Sync` / `Disabled (opt-in)`, `Backup Sync Folder` / `Not connected`,
  `Connectivity Governor & Clock Causality`, `Sync Outbox, Cloud Gate & Native Events`,
  `Reload Sync Outbox State`, `Open Sync & Delta Channel UI`, `Rabbit Breeding & Kindling Ledger`
  (rendered from `Rabbit` + `Kindling`), `Open All`, `Open Chores`, `Open (` and the Import / Export
  Hub labels `All Sections`, `01 · System Backup`, `02 · Imports` and `03 · Exporters`.
- **Source anchors:** `recordOutboxOps` (`src/hooks/useWorkspaceStore.ts:399`);
  `scheduleBackgroundCloudSync` / `executeCloudAppFolderSync`
  (`src/hooks/workspaceStore/useSyncActions.ts:340`); `loadAllSyncOperationsFromIdb`
  (`src/storage/localSyncChannels.ts:201`) and `queueSyncOperations` (re-exported there from
  `src/storage/localSyncFolderHandles.ts:440`); `p2p-sync` and `cloud-sync` hidden
  (`src/app/moduleHiderIds.ts:155-156`); `liveSyncOps` / `refreshSyncCounters`
  (`src/components/DevelopmentScreen.tsx:161,227`); connectivity governor, outbox panel and the
  button in `src/components/development/RuntimeSyncWorkspace.tsx`; `setManualOfflineMode`
  (`src/storage/storageProtection.ts:688`); `src/components/settings-sync/CalendarSection.tsx` and
  `src/components/UnifiedBackupVaultPanel.tsx` exist.
- **Remaining defects still hold:** `QUEUE-STALE-1` holds because
  `usesSyncOperationsRoute` covers only `importExport` and `dashboard`
  (`src/hooks/workspaceStore/useWorkspaceShellEffects.ts:49-50`), so Development gets
  `syncOperations` as `[]`, `liveSyncOps` starts as `[]` rather than `null`, and the auto-load effect
  skips. `QUEUE-UI-3` holds because the Hub adds its Sync section only when `syncEnabled`, and
  `p2p-sync` / `cloud-sync` are hidden. The keeper outbox still does not drain
  (`QUEUE-STUCK-1`–`QUEUE-STUCK-8`); `b4e6a2ec2` fixed only the hidden cloud-sync retrigger, and
  the keeper drain/clear decision is still open.
- **Records:** both README rows exist (`docs/README.md:155-156`,
  `docs/agent/README.md:108,506`), the wire entry exists (`docs/agent/team/wire/chats.md:613-616`),
  the `IDLE_WORK.md` pointer now names `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`, and the walk page
  commit `0a837d2d3` changed docs only.

### Notes (not counted as breaks)

- Historical walk evidence — entry/SW hashes, precache count, OPFS DB size, 16 op ids, server log
  248/254 lines, screen counts and host/viewport — was not re-run. It is a dated walk record on
  `cff50d4ea` and agrees with the cited findings page and wire entry.
- Line 50's step 9 records the notice observed on `cff50d4ea`; that was true at the walk. The stale
  notice was fixed later in `af7e2a624`, so the fix is counted once on the defect and next-job lines
  57 and 76, not on the dated step.
- Other pages repeat `QUEUE-STALE-2` as recorded (the cited findings page,
  `queue-stuck-1-8-outcome-2026-12-17.md`, `queue-retrigger-on-online-2026-12-17.md`,
  `offline-outbox-drain-or-stop-decision-2026-12-17.md` and README rows); they were left alone
  because this read covers one state page.
- `queueSyncOperations` is defined in `src/storage/localSyncFolderHandles.ts:440` and re-exported
  from `src/storage/localSyncChannels.ts:46`; the anchor is reachable from the named file.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `f250d58f80294e62aeb8d9872b63de0cfe68df17` (`f250d58f8`), fetched on
2026-12-18. Source page 86 lines (67 non-blank, 14,895 bytes), blob
`ba74e3b405fdaf39c6c46d70b7560c6d344b201a`; created `0a837d2d3`, last changed `ab61a3b99`
(pointer note only). Read-only on the source page. Changed files for this job: this findings page
and one row in each of `docs/README.md` and `docs/agent/README.md`. No source page, code, copy, gate,
script, test or workflow changed.

**Evidence read.** `docs/agent/state/network-back-after-queue-cloud-walk-2026-12-17.md`;
`docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`;
`docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_2026-12-17.md`;
`docs/agent/state/queue-stuck-1-8-outcome-2026-12-17.md`;
`docs/agent/state/queue-retrigger-on-online-2026-12-17.md`;
`docs/agent/state/offline-outbox-drain-or-stop-decision-2026-12-17.md`;
`docs/README.md`; `docs/agent/README.md`; `docs/agent/team/wire/chats.md`; `package.json`;
`src/storage/storageProtection.ts`; `src/storage/__tests__/storageProtection.test.ts`;
`src/hooks/workspaceStore/useSyncActions.ts`; `src/hooks/workspaceStore/useWorkspaceShellEffects.ts`;
`src/hooks/useWorkspaceStore.ts`; `src/storage/localSyncChannels.ts`;
`src/storage/localSyncFolderHandles.ts`; `src/app/moduleHiderIds.ts`;
`src/components/DevelopmentScreen.tsx`; `src/components/development/RuntimeSyncWorkspace.tsx`;
`src/components/ImportExportHubScreen.tsx`; `src/components/UnifiedBackupVaultPanel.tsx`;
`src/components/settings-sync/CalendarSection.tsx`; commits `cff50d4ea`, `984b0a85a`, `0a837d2d3`,
`ab61a3b99`, `b4e6a2ec2` and `af7e2a624`.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git fetch origin main` | `f250d58f80294e62aeb8d9872b63de0cfe68df17` |
| `git merge-base --is-ancestor <sha> origin/main` for `cff50d4ea`, `984b0a85a`, `0a837d2d3`, `ab61a3b99`, `b4e6a2ec2`, `af7e2a624` | all exit 0 |
| `git log -1 --format='%h %cI %s' -- docs/agent/state/network-back-after-queue-cloud-walk-2026-12-17.md` | `ab61a3b99 2026-12-18T04:17:39+00:00 docs(agent): retire old A3-5 free-time pages to AskKim/buffy` |
| `wc -l -c docs/agent/state/network-back-after-queue-cloud-walk-2026-12-17.md`; `grep -cve '^[[:space:]]*$'`; `git hash-object` | 86 lines, 67 non-blank, 14,895 bytes, blob `ba74e3b405fdaf39c6c46d70b7560c6d344b201a` |
| `git show af7e2a624 -- src/storage/storageProtection.ts src/storage/__tests__/storageProtection.test.ts` | fix commit after `0a837d2d3`: `setManualOfflineMode(false)` clears `probeDetailState` unconditionally; test added at `storageProtection.test.ts:207` |
| `sed -n '688,707p' src/storage/storageProtection.ts` | current `else` branch clears `probeDetailState = ''` and resets `unreachable` to `idle` |
| `grep -n 'NETWORK-GAIN-LOSS-1' src/storage/__tests__/storageProtection.test.ts` | line 207 test name and clear assertion |
| `grep -rn` quoted wording probes across `src/` | all listed strings/labels found; `manual offline`, `Status: Online & Reachable`, clock skew and outbox labels match rendered templates |
| `grep -n 'p2p-sync\|cloud-sync' src/app/moduleHiderIds.ts` | hidden at lines 155-156; `HubSyncPanel` stub at line 379 |
| `sed -n '570,605p' src/components/ImportExportHubScreen.tsx` | Sync section only when `syncEnabled`; keeper shows `All Sections`, `01 · System Backup`, `02 · Imports`, `03 · Exporters` |
| `sed -n '45,55p' src/hooks/workspaceStore/useWorkspaceShellEffects.ts` | `usesSyncOperationsRoute` = `importExport` or `dashboard` only |
| `grep -rn 'QUEUE-STALE-2' docs/agent/state/network-back-after-queue-cloud-walk-2026-12-17.md` | lines 57 and 76 are the stale mentions |
| `ls`/existence probes for named source and doc files | all exist (`storageProtection.ts`, `useSyncActions.ts`, `localSyncChannels.ts`, `localSyncFolderHandles.ts`, `moduleHiderIds.ts`, `DevelopmentScreen.tsx`, `RuntimeSyncWorkspace.tsx`, `ImportExportHubScreen.tsx`, `UnifiedBackupVaultPanel.tsx`, `CalendarSection.tsx`, cited pages and README/wire rows) |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-8 | SPDX header, title, Last-Edited timestamp | match; `ab61a3b99` is 2026-12-17 22:17 CST |
| 10-12 | Job 48 summary, full-record link, earlier headless walk link | match; both findings pages exist |
| 14-26 | Build and environment table: commits, branch, entry, build stamp, SW, host, width, test data | commits and `appVersion` match; dated build/walk numbers not re-run |
| 28-51 | Ten walk steps and quoted words | quoted wording and paths match current source; dated browser observations not re-run; step 9's notice reproduction was true on `cff50d4ea` |
| 53-58 | What the walk found: duplicates, stuck queue, defects, no network queue | duplicates/stuck/no-queue match; **break 1 at 57** (`QUEUE-STALE-2`) |
| 60-64 | Evidence files, server command, findings link | match; `/tmp` artifacts are dated cleanup notes |
| 66-72 | Limits and no-code-change claim | match; `0a837d2d3` is docs only |
| 74-76 | Next job revealed | **break 1 at 76** (`QUEUE-STALE-2`); other next-job items still open |
| 78-86 | PART 2 job, files, source anchors, outbox, checks, cleanup | match; `queueSyncOperations` is a re-export from `localSyncFolderHandles.ts` |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` on this branch before landing; results are
in the landing report. No source-page, code or copy change.
