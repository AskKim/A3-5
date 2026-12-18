SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Silent catch reasons fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/SILENT_CATCH_REASONS.md`](../rules/SILENT_CATCH_REASONS.md)
on fresh `origin/main` `4f4330e34` (`4f4330e342d89bffaf2432927c40d23baa7cc84e`), fast-forwarded
from `e08316a47` after the read started at `706c43ee9`. The source page and every probed code, gate
and baseline file are unchanged across those refreshes (`17fb466661b7902823ff1b544306fd2177b5586b`,
120 lines, 100 non-blank, 11,321 B). All 120 lines were read word for word. Every path, command,
gate, count, quoted wording and pointer was checked against the current tree, `scripts/verify-silent-catches.ts`,
`scripts/silent-catch-baseline.json`, git history and live probes. The source page was not edited;
docs only.

**Result: 7 breaks.**

| Lines | What the page says | What the tree shows | Proposed wording |
| --- | --- | --- | --- |
| 1 | Title: "Silent Catch Reasons (23 August 2026 audit, continued)". | The page's own scope says "the 2026-12-01 audit" (line 11). The page was created on 2026-12-02 in `21f3cad06`; the repository's first commit is 2026-11-27, and `git log` has no August 2026 audit commit. | "Silent Catch Reasons (2026-12-01 audit, continued)". |
| 29-30 | "`[§4](#4-standing-rule)` re-measures the same tree with the gate's reporter-aware token list (472 silent, 231 without a written reason); treat that as the current number". | §4 is "Standing rule" (lines 91-97) and has no measurement. The reporter-aware re-measurement and its numbers are in §5, "The ratchet that holds this file to its own rule" (lines 99-120). | Link `[§5](#5-the-ratchet-that-holds-this-file-to-its-own-rule)` here. |
| 30-31, 115-118 | Says 472 silent / 231 without a written reason across 75 files is the current number, and 527 silent / 281 without a reason across 95 files is the recorded baseline (measured 2026-12-02). | `npm run verify:silent-catches` prints `677 silent catch(es); 3 uncommented across 1 file(s), within the recorded baseline`. `scripts/silent-catch-baseline.json` has `"measuredOn": "2026-12-05"` and only `"src/App.tsx": 3`. Commit `c992bb5f7` (2026-12-05) burned components/ down to 0 with only boot-locked `App.tsx` left; the old baseline at `8eee3ab46` did hold 95 files sum 281. | Keep the 2026-12-02 figures as the dated measurement; state current gate: 677 silent across 175 files, 3 uncommented in `src/App.tsx`, baseline measured 2026-12-05. |
| 40, 56 | Row 3 puts `crashLogger` persistence, pruning and clear behind `reportLoggerSelfFailure`; the §3 row lists `src/storage/crashLogger.ts` with 23 silent catches and calls the rest console-interceptor re-entrancy/ring-buffer code. | `src/storage/crashLogger.ts:9-10` says the storage/ring-buffer/IDB/toast core lives in `src/storage/crashLogStore.ts` and is re-exported here. `reportLoggerSelfFailure` is defined at `src/storage/crashLogStore.ts:151` and is not exported by `crashLogger.ts`. Current scan: `crashLogger.ts` has 1 silent catch (`// Ignore malformed heartbeat`, line 234); `crashLogStore.ts` has 20 silent catches, all commented. | Row 3 path: "`crashLogStore` persistence, pruning and clear (re-exported by `crashLogger.ts`)". In §3 split or replace the row: `src/storage/crashLogger.ts` 1 (heartbeat read, commented) and `src/storage/crashLogStore.ts` 20 (storage arms report; the rest commented re-entrancy/ring-buffer cleanup). |
| 52-85 | §3's "Silent" column gives unchanged per-file counts. | 19 of the 32 rows no longer match the current tree. Changed rows: `localSyncChannels.ts` 31→7 (54), `opfsStorage.ts` 23→6 (55), `crashLogger.ts` 23→1 (56), `capturedIdeasStore.ts` 22→17 (57), `storageProtection.ts` 19→17 (58), `browserProbes.ts` 19→20 (60), `webSqliteAdapter.ts` 18→15 (61), `es2018Shims.ts` 14→13 (64), `ImportExportHubScreen.tsx` 11→0 (69), `sqliteIdbPersistence.ts` 9→6 (70), `platformBridge.ts` 9→10 (71), `pwaUpdateManager.ts` 8→13 (73), `webFileActions.ts` 8→6 (74), `SchedulerGantt.tsx` 7→8 (76), `reminderScheduler.ts` 6→8 (77), `DevelopmentScreen.tsx` 6→5 (79), `archiveAndCsvUtils.ts` 5→4 (82), `WipedStorageRecoveryModal.tsx` + `DiagnosticsAndSupportPanel.tsx` 10→5 (84), `sw.ts` 4→6 (85). The table's rows total 383 on the page and 298 now; the whole gate reports 677 silent across 175 files. | Label the column `Silent (2026-12-02 snapshot)` and add a current-gate note (677 silent across 175 files, 3 uncommented in `src/App.tsx`), or refresh every changed count. |
| 69, 84 | Lists `src/components/ImportExportHubScreen.tsx` with 11 silent catches and pairs `WipedStorageRecoveryModal.tsx` with `DiagnosticsAndSupportPanel.tsx` for 10. | `ImportExportHubScreen.tsx` and `DiagnosticsAndSupportPanel.tsx` have 0 `catch` clauses now; the latter's header says it is a composition shell whose nine cards live in `src/components/diagnostics/`. `WipedStorageRecoveryModal.tsx` has 5 silent catches, all commented. The moved diagnostics catches are in `src/components/diagnostics/DiagnosticsCacheRecoveryCard.tsx` (2 silent, both commented). | Delete the `ImportExportHubScreen.tsx` row; replace the combined row with `WipedStorageRecoveryModal.tsx` 5 (comment-only), and add `DiagnosticsCacheRecoveryCard.tsx` 2 (comment-only) if the diagnostics card is kept in the table. |
| 71 | "The three behaviour-changing arms report ([§2], row 8)." | `src/engine/bridge/platformBridge.ts` has 18 `this.logDiagnostic(...)` calls and 10 silent catches (all commented capability/cleanup arms); it already had 18 `this.logDiagnostic` calls at the page's initial commit `21f3cad06`. | "The behaviour-changing arms report ([§2], row 8). The rest are capability checks." |

### Fix status — 2026-12-17

All seven breaks were still present on fresh `origin/main` `2a2e7e459` when the fix started; none was
moot. Each was fixed in the source page in commit `207173704` (`20717370475f75b436e349d69f897ff9e8a4efcd`).

| Break | Lines in the read | Status | Evidence |
| --- | --- | --- | --- |
| 1 | 1, 11-15 | Fixed | Title now `2026-12-01 audit, continued`; scope records `2026-12-01 audit (recorded here on 2026-12-02)`, matching creation commit `21f3cad06` on 2026-12-02. |
| 2 | 29-30 | Fixed | Link now points to `[§5](#5-the-ratchet-that-holds-this-file-to-its-own-rule)`. |
| 3 | 30-31, 115-120 | Fixed | Right before editing, `npm run verify:silent-catches` printed `679 silent catch(es); 3 uncommented across 1 file(s), within the recorded baseline`; the per-file scan found 679 silent catches across 177 files, 3 uncommented in `src/App.tsx`. The baseline JSON says `measuredOn: 2026-12-05` and records only `src/App.tsx: 3`. |
| 4 | 40, 56 | Fixed | Row 3 path is `crashLogStore` re-exported by `crashLogger.ts`; §3 now has `src/storage/crashLogStore.ts` 20 and `src/storage/crashLogger.ts` 1 (heartbeat read, commented). |
| 5 | 52-85 | Fixed | Re-counted against fresh main right before editing; all rows match the current scan, and the table rows total 320. |
| 6 | 69, 84 | Fixed | Removed `ImportExportHubScreen.tsx` (0 catches; 0 silent); replaced the combined row with `WipedStorageRecoveryModal.tsx` 5 (all commented) and added `DiagnosticsCacheRecoveryCard.tsx` 2 (all commented). |
| 7 | 71 | Fixed | Removed "three"; `platformBridge.ts` has 18 `this.logDiagnostic(...)` calls and 10 silent catches, all commented. |

### What matched

- Shape and references: both PART 1 and PART 2 exist, 120 lines (100 non-blank), 11,321 B; the
  internal anchors `#1-how-the-number-was-measured`, `#2-what-this-handoff-made-observable` and
  `#4-standing-rule` resolve. The page names neither `AskKim/Misc` nor `AskKim/staging`, so the
  bridge-repo rename leaves nothing stale. All `src/` paths in the §2 and §3 tables exist.
- §2 row 2: `src/components/CrashErrorBoundary.tsx` keeps `omissionReason` for
  `loadBestAvailableSnapshotForSupport` and sends it through `getDiagnosticsPort().logDiagnosticEvent`;
  `src/domain/supportBundle.ts` carries `omissionReason`.
- §2 row 4: `src/sw.ts` logs `[sw] ${line.message}` and `notifyShareIntake` posts
  `{ type: SHARE_INTAKE_MESSAGE_TYPE, result }` to open clients;
  `src/domain/shareTargetIntake.ts:73` defines `SHARE_INTAKE_MESSAGE_TYPE = 'PEDIGREE_SHARE_INTAKE'`.
- §2 row 5: `src/hooks/useWorkspaceStore.ts` `reportPersistenceFailure` has quota and generic
  branches with `logDiagnosticEvent` + `setErrorMessage`, plus the post-outbox safeguard catch;
  `src/hooks/__tests__/persistenceFailureReporting.test.tsx` keeps the local write when the
  background cloud scheduler throws. (The current function also has background-paused and memory
  branches; the named branches still exist.)
- §2 row 6: `src/domain/importers/herdBossNormalization.ts` has `onParseError`, and
  `src/domain/importers/herdBossSecondaryAndPhotos.ts` emits the "N entries could not be read"
  warning.
- §2 rows 7-8: `localSyncChannels.ts`, `opfsStorage.ts`, `capturedIdeasStore.ts` and
  `storageProtection.ts` use `logDiagnosticEvent`; `opfsStream.ts` takes `onReadError`;
  `platformBridge.ts` uses `logDiagnostic`; `reminderScheduler.ts` and `incomingFile.tsx` use
  `logDiagnosticEvent`; `incomingFile.tsx` emits the dropped-file diagnostics. All qualitative
  reporter claims hold.
- §3 reasons that did not move: the unchanged rows (`opfsStream.ts` 19, `vetDocsFolder.ts` 14,
  `deviceCapabilityDetector.ts` 14, `cloudAppFolderSync.ts` 13, `lifecycleCoordinator.ts` 12,
  `crossTabSync.ts` 11, `browserStorageAdapters.ts` 11, `HealthReferencePanel.tsx` 9,
  `backupReminder.ts` 7, `useWorkspaceStore.ts` 6, `weatherForecast.ts` 5, `canvasUtils.ts` 5,
  `useLastRouteMemory.ts` 5) still fit their stated reasons, and the current gate confirms every
  silent catch outside `src/App.tsx` has a comment.
- §5 gate mechanics: `package.json` has `verify:silent-catches`; `scripts/gates.json` lists it;
  `.github/workflows/ci.yml` runs it; `scripts/verify-silent-catches.ts` scans tracked non-test
  `.ts`/`.tsx` under `src/` and `scripts/`, matches the listed reporter tokens plus
  `onParseError`/`onDiagnosticEvent`, requires a comment inside a silent catch, ratchets by
  `scripts/silent-catch-baseline.json`, fails above baseline with `file:line` and the remedy, and
  keeps `--write-baseline` as the raise path with a shrink reminder.

### Notes (not counted as breaks)

- The 2026-12-01 audit figures (663 catches across 120 non-test files, 459 passing the failure to
  nothing, 103 not executed by any test) and the 2026-12-02 original-pass figure (494 silent
  across 92 files) were not re-derived; they are dated audit measurements, not current-tree claims.
  The gate script's own header records a different 2026-12-02 audit count (436 silent / 197
  without a reason), so the historical numbers are not consistent across pages; only the current
  gate and baseline are.
- `handoff-error-logging` is a historical plan name; it is not in `docs/plans`, which is expected
  for a completed handoff and is not counted.
- §2 row 5 says "quota/generic branches" while current `reportPersistenceFailure` also handles
  background-paused and memory failures; the stated branches still exist, so this is an omission
  rather than a false claim.
- The table's `WipedStorageRecoveryModal.tsx` row is 5 silent catches, not 0; all carry comments,
  so its stated empty-state reason remains plausible.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `4f4330e342d89bffaf2432927c40d23baa7cc84e` (`4f4330e34`),
fetched during the read and fast-forwarded from `e08316a47`; the read began on `706c43ee9`.
`docs/agent/rules/SILENT_CATCH_REASONS.md` is blob
`17fb466661b7902823ff1b544306fd2177b5586b`, 120 lines (100 non-blank), 11,321 B; its last change is
`ad82a13d3` on 2026-12-14 (docs sort). It was created in `21f3cad06` on 2026-12-02 and changed in
`2d46c1535`, `8eee3ab46`, `fb5d5a8d5`, `f1ec44564` and `ad82a13d3`. The source page, gate,
baseline and probed code files are identical at `706c43ee9`, `e08316a47` and `4f4330e34`. No
source-page edit, code or copy change; docs only.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git rev-parse HEAD origin/main`; `git log -1 --format='%H %cI %s'` | read tip `4f4330e34`; branch started at `706c43ee9`, refreshed through `e08316a47` to `4f4330e34`; source page unchanged |
| `wc -l -c`, non-blank count, `git hash-object` on source page | 120 lines, 100 non-blank, 11,321 B, blob `17fb466661b7902823ff1b544306fd2177b5586b` |
| `npm run rules:load` | PASS; receipt `/tmp/pf-rules-receipt.54a333c108e9.json` |
| `npm run plans:sync` | WARN only: claim `workorder-android-sign-in-return` is stale; no unlanded plans this branch |
| `npm run verify:silent-catches` | PASS — `677 silent catch(es); 3 uncommented across 1 file(s), within the recorded baseline` |
| `scripts/silent-catch-baseline.json` | `version: 1`, `measuredOn: 2026-12-05`, `counts: { "src/App.tsx": 3 }` |
| Current per-file scan via `scanSource` from `scripts/verify-silent-catches.ts` | 677 silent across 175 files; 3 uncommented in `src/App.tsx`; 19 of 32 §3 rows changed (details in break 5); table rows total 383 page / 298 current |
| `git show 21f3cad06:scripts/silent-catch-baseline.json` and `git show 8eee3ab46:...` | `8eee3ab46` baseline: `measuredOn: 2026-12-02`, 95 files sum 281; `c992bb5f7` 2026-12-05 baseline: 1 file sum 3 |
| `git log --reverse --format='%ci'`, `git log --follow -- docs/agent/rules/SILENT_CATCH_REASONS.md` | first repo commit 2026-11-27; page created 2026-12-02 06:04:19 UTC in `21f3cad06`; no August 2026 audit in history |
| `grep -n 'this.logDiagnostic(' src/engine/bridge/platformBridge.ts` | 18 calls, 10 commented silent catches; same 18 calls at `21f3cad06` |
| `grep -n 'function reportLoggerSelfFailure' src/storage/crashLogStore.ts`; header of `crashLogger.ts` | definition at `crashLogStore.ts:151`; `crashLogger.ts:9-10` says core is in `crashLogStore.ts` and re-exported; `crashLogger.ts` has 1 silent catch at line 234 |
| `catch`/`scanSource` probes on `ImportExportHubScreen.tsx`, `DiagnosticsAndSupportPanel.tsx`, `WipedStorageRecoveryModal.tsx`, `DiagnosticsCacheRecoveryCard.tsx` | 0, 0, 5 (all commented), 2 (all commented) silent catches respectively |
| `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check` | run on this branch before landing; results in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-7 | Title, Part 1 intro | break 1 at line 1 (title date conflicts with scope and history); intro matches |
| 9-18 | Part 2 scope, 2026-12-01 audit figures, status of rows 2-8 | scope/paths match; dated audit figures historical (note); status matches landed handoff commits |
| 20-33 | §1 scan, token list, 2026-12-02 494/92 figure, §4 pointer and 472/231 "current" claim | break 2 at 29-30 (wrong section pointer); break 3 at 30-31 (stale current count); original pass figures historical |
| 35-45 | §2 rows 2-8 reporter claims | break 4 at row 3 (line 40); rows 2, 4, 5, 6, 7, 8 match current code |
| 47-50 | §3 intro: comment-only vs absent-value returns | matches gate behavior (only `src/App.tsx` has 3 uncommented silent catches) |
| 52-85 | §3 table paths, counts and reasons | break 4 at line 56 (moved crash store); break 5 at 52-85 (19 stale counts); break 6 at lines 69 and 84 (dead/ moved rows); break 7 at line 71 ("three" arms); surviving paths/reasons match |
| 87-89 | Four classes for the long tail | matches current scan classes (capability, cache, cleanup, absence) |
| 91-97 | §4 standing rule | matches gate rule; no measurement here (break 2) |
| 99-114 | §5 gate scan, reporter tokens, comment rule, baseline ratchet, `--write-baseline`, shrink reminder | matches `scripts/verify-silent-catches.ts` and `scripts/silent-catch-baseline.json` behavior |
| 115-120 | 2026-12-02 472/231 and 527/281/95 baseline measurements and §1 supersession | break 3 (stale current/baseline counts); the 2026-12-02 historical baseline did exist at `8eee3ab46`; current baseline is 2026-12-05 `src/App.tsx: 3` |

**Checks for this findings page.** On this branch before landing: `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check`; exit codes and counts are in the landing
report. No source-page edit, code or copy change.
