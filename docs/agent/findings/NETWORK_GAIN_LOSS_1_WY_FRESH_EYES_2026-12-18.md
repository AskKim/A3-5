SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# NETWORK-GAIN-LOSS-1-W and -Y state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/network-gain-loss-1-wy-2026-12-19.md`](../state/network-gain-loss-1-wy-2026-12-19.md)
on fresh `origin/main` `e5a170817` (`e5a17081745b708f1ef69da6f7e3a6fdd32d36cd`), fetched on
2026-12-19. All 24 lines (4,321 bytes) were read. The page was added in `e1f7596b5` (parent
`3a6a60c32`) and has no later edits. The target page, code, workflows, plans and old wire entries
were not edited; only this findings page, one row in each README and one wire entry are added.

**Result: 2 breaks — a cold reader can be misled in two places.**

**Fix status (2026-12-19, fix round on fresh `origin/main` `613d5fb58`).** Both breaks are fixed in [`docs/agent/state/network-gain-loss-1-wy-2026-12-19.md`](../state/network-gain-loss-1-wy-2026-12-19.md): line 16 now marks `NETWORK_FRESH_EYES_2026-12-18.md` retired and removed in `ea885b4aa`, with `docs/agent/state/findings-retirement-landed-2026-12-18.md:96` as the carrier; line 24 now names all 13 changed paths, adding `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md`, `src/app/adminPlanRunSummary.ts` and `docs/agent/team/wire/INDEX.md`. Both state README rows did not repeat either wrong claim and are unchanged. The old wire entry is left as written history and a new chats wire entry records this fix. The break count stays 2 and the read below is kept as written.

**Breaks.**

1. **Line 16 names a retired findings page as the source.** The line says the defects were
   `recorded from docs/agent/findings/NETWORK_FRESH_EYES_2026-12-18.md`, but that file is absent at
   the tip: `ea885b4aa` (2026-12-18T21:21:57Z, before fix `3a6a60c32` and record `e1f7596b5`)
   retired and removed it with 150 other findings files. The old file at `ea885b4aa^` (59 lines)
   did list defects W and Y, but a cold reader who follows the path finds nothing. Mark the path
   retired or name the carrier (`docs/agent/state/findings-retirement-landed-2026-12-18.md:96`).
   The same stale path is on the U/V, N/X and R state pages; those are outside this page's scope.
2. **Line 24's `Scope ... only` list is false.** The two commits together changed 13 paths:
   `3a6a60c32` changed `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md` and
   `src/app/adminPlanRunSummary.ts` in addition to the code and two test files, and `e1f7596b5`
   also changed `docs/agent/team/wire/INDEX.md`. The scope names nine files (the two code files, two
   tests, this page, the plan, both READMEs and the chats wire entry) and omits those four. The
   last clause (no gate, ceiling, budget, master prompt or boot-locked file changed) is true.

**What matched.**

- **Fix and landing history.** `3a6a60c32` (2026-12-19T02:52:56Z, parent `95816bdf9`) changed the
  W/Y code and red-first tests plus generated/registry files; `e1f7596b5` (02:54:08Z, parent
  `3a6a60c32`) added the page, README rows, plan rows and wire entry. Both are on `origin/main`
  through merge `c743c9a1d` (second parent `855ca6945`, queue branch
  `queue-1797649265584-855ca6945`, after `f0841de8c` and `855ca6945` merged main and the author
  branch). No gate, ceiling, budget, master-prompt or boot-locked file changed.
- **W — offline Reload.** In `src/components/AdminBuildStamp.tsx`, `reloadFromNetwork()` returns
  `false` at line 180 before the cleanup when `isOfflineNow()`; `handleReload` (line 271) sets
  `RELOAD_BLOCKED_MESSAGE` when online but blocked and `RELOAD_OFFLINE_MESSAGE` when offline. The
  exact sentence is `You are offline. The app stays on the copy already installed. Reconnect and
  reload to update.` The online path still unregisters every worker, deletes every cache and calls
  `location.replace` with `withFreshReloadMarker(...)` (`?fresh=`) at line 206, then falls back to
  `location.reload()`. The pre-fix diff shows the cleanup had no offline guard.
- **W red-first tests.** Both test names on line 19 exist exactly in
  `src/components/__tests__/adminBuildStamp.updateCheck.test.tsx` (lines 383 and 405). The first
  calls `reloadFromNetwork()` offline and expects `false` with no unregister, cache delete,
  `replace` or `reload`; the second drops `navigator.onLine` after the outdated banner appears,
  clicks Reload and expects the offline sentence with no cleanup. The page's `expected true to be
  false` and missing offline sentence match the pre-fix assertions; both pass at the tip.
- **Y — rolling backup order.** `saveRollingSnapshotBackup` in `src/storage/storageProtection.ts`
  (lines 321-326) reads `listRollingSnapshotBackups()`, sets
  `lastSavedMs = Date.parse(recent[0]?.savedAtIso ?? '')` and
  `nowMs = Math.max(getAdjustedNowMs(), lastSavedMs + 1 || 0)`, and uses `rolling-${nowMs}` and
  `new Date(nowMs).toISOString()` for the key and stamp. Pruning sorts stamps newest-first
  (`b.savedAtIso.localeCompare(a.savedAtIso)`) and deletes past the cap; the listing sorts the same
  way (line 424). This matches line 20.
- **Y red-first test.** The test name on line 21 exists exactly in
  `src/storage/__tests__/storageProtectionRollingBackups.test.ts` (line 167). It saves 1, 2 and 3
  animals at times 12:00:00, 12:00:01 and a backward 11:59:59 with cap 2, then expects 2 kept
  entries with the 3-animal save first and restorable. Before the fix the backward save sorted
  oldest and was pruned, so `kept[0].animalCount` was 2: `expected 2 to be 3`. It passes at the tip.
- **Checks.** At `3a6a60c32` the four named suites hold 18 + 16 + 11 + 45 = 90 tests, matching
  line 22; at the tip they hold 20 + 17 + 11 + 48 = 96, and the focused run passed all 96. `npx
  tsc --noEmit` exited 0. The ceiling in `scripts/chunk-budget.json` is 1213 KiB = 1,242,112 B, so
  the page's 1,242,102 B is 10 B under; the historical keeper build/verify:chunks run was not
  replayed. A later U/V state page records 1,242,072 B after later compaction.
- **Plan rows W and Y.** Both are `[DONE]` at `docs/plans/workorder-network-gain-loss-1.yaml:61,63`
  and repeat the fix commit, behavior, red-first names, 90-test count, tsc 0, keeper boot and
  390 x 844 walk details. Plan row W says `navigator.onLine` is false; at the tip the page and code
  use `isOfflineNow()` (`!getEffectiveOnlineStatus()`, which also covers Manual Offline Mode) — the
  page line 18 is right.
- **README rows and wire entry.** `docs/README.md` (new row) and `docs/agent/README.md` (new row)
  match the page summary; links resolve. The wire entry at `docs/agent/team/wire/chats.md:140-145`
  matches the fix, red-first result, checks, walk and landing; its `Do not repeat` line is a dated
  snapshot (at the `e1f7596b5` tree rows N, S, T, U, V and X were `[TODO]`; at the tip all six are
  `[DONE]`).
- **Walk record.** No separate walk file exists; the record is line 23 and the matching plan rows.
  `Restored rolling snapshot:` comes from `useRollingBackupActions.ts:78` with
  `formatAnimalCountsByHerd`, which yields `3 animals (1 active, 2 archived)`; `Backup Vault` is in
  `HubBackupPanel.tsx:569`; `pedigree-manual-offline` is in `src/sw.ts`; the offline sentence is
  exact. The Chromium 159 / 390 x 844 measurements and the `127.0.0.1:3017` cache name could not be
  replayed here.

**What could not be checked.**

- The red-first failing run on `95816bdf9` (`3a6a60c32^`), the 390 x 844 dev-preview walk, the
  historical keeper build and `verify:chunks` run, and the browser backward-clock claim (the page
  itself says the unit test, not the walk, proves it) were not replayed. The target page, code,
  workflows, plans and old wire entries were not edited.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `e5a17081745b708f1ef69da6f7e3a6fdd32d36cd`, fetched 2026-12-19.
Target page `docs/agent/state/network-gain-loss-1-wy-2026-12-19.md`: 24 lines, 4,321 bytes, blob
`d21237e60823dfe2bfb1bd4db9f14c9224edcd3a`; added in `e1f7596b5` (2026-12-19T02:54:08Z), no later
edits. Fix commit `3a6a60c32` (parent `95816bdf9`); landing merge `c743c9a1d` (queue
`queue-1797649265584-855ca6945`, second parent `855ca6945`).

**Checks run.** Read all 24 target lines; `git show` on `3a6a60c32`, `e1f7596b5`, `95816bdf9`,
`ea885b4aa`, `c743c9a1d`, `855ca6945`, `f0841de8c`; read `src/components/AdminBuildStamp.tsx`,
`src/storage/storageProtection.ts`, the three W/Y test files, the plan rows, README rows and wire
entry; counted tests at `3a6a60c32` (90) and `origin/main` (96); focused Vitest run of the four
suites (4 files, 96 tests pass); `npx tsc --noEmit` exit 0; `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links`, `npm run verify:gates` and `git diff --check` after this docs-only
change.

**Break count.** 2. Both are false claims on the page (retired source path; incomplete `Scope ...
only` file list); the W/Y code, tests, walk strings, plan rows, README rows and wire entry match.
