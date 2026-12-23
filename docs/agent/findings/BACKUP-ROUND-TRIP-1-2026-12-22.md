SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# BACKUP-ROUND-TRIP-1 — Keeper backup out and back in, whole, at 390 × 844 and 1280 × 900 — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Order:** `BACKUP-ROUND-TRIP-1`
**Goal:** prove in a real browser, on current `AskKim/A3-5` `main`, that a keeper backup comes out whole and goes back in whole.
**Base:** fresh `origin/main` `2e1f2ed56`. Worktree branch `freebuff/bb7ae537b1f68489a18e8ee8`.
**Build walked (before fix):** local keeper build from `origin/main` `2e1f2ed56` (`npm run build`, base `/`), entry `assets/index-DK06UdCl.js`, `appVersion 0.1.0-alpha.4`, `builtAt 2026-12-22T10:52:42.887Z`, `dev false`, precache 126 entries / 4,631.24 KiB. Served from a copy of `dist/` at `http://127.0.0.1:3008/`.
**Build walked (after fix):** local keeper build at commit `cdb94a8e9`, entry `assets/index-DHjT1TlM.js`, `builtAt 2026-12-22T11:06:18.449Z`, `dev false`, served the same way.
**Workspace used:** Rabbit sample workspace loaded through Getting Started → `Continue` → `Continue` → `Explore with a sample herd` (`293 sample animals · 327 sample records across 1 species`) → `Finish setup`.
**Browser:** Playwright headless Chromium 159 with a fresh persistent browser profile per width and route; local `dist/` served at `/`. Console and page errors collected: none at either width.
**Screenshots:** `docs/agent/findings/backup-round-trip-1-2026-12-22/`.
**Commits:** fix `cdb94a8e9` (refusal sentence says `was changed`); this findings page, screenshots and wire entry in a later docs landing.

## Before and after at a glance

| # | Before (local `2e1f2ed5`) | After (local `cdb94a8e9`) |
| --- | --- | --- |
| 1 | ![Sample workspace before export at 390](backup-round-trip-1-2026-12-22/before-export-390.webp) | ![Backup saved notice and counts after restore at 390](backup-round-trip-1-2026-12-22/after-restore-390.webp) |
| 2 | ![Sample workspace before export at 1280](backup-round-trip-1-2026-12-22/before-export-1280.webp) | ![Restore result card and counts after restore at 1280](backup-round-trip-1-2026-12-22/after-restore-1280.webp) |
| 3 | ![Refusal sentence with old words at 390](backup-round-trip-1-2026-12-22/before-fix-refusal-390.webp) | ![Refusal sentence with fixed words at 390](backup-round-trip-1-2026-12-22/refusal-390.webp) |
| 4 | ![Refusal sentence with old words at 1280](backup-round-trip-1-2026-12-22/before-fix-refusal-1280.webp) | ![Refusal sentence with fixed words at 1280](backup-round-trip-1-2026-12-22/refusal-1280.webp) |

## PART 1 — FOR HUMANS

**Short answer: the backup came out whole and went back in whole at both widths.** All 293 animals, 81 registration numbers, 3 grand champion numbers, 1 photo, 8 care logs, 3 breedings, 8 tasks, 2 shows and 13 cages came back unchanged. The app's own counts matched before the export, on the cleared workspace and after the restore. A file that is not a backup was refused with one plain sentence and changed nothing.

### The backup file

| Width | File exported | Size |
| --- | --- | --- |
| 390 × 844 | `pedigree-full-backup-2026-12-22-110635.json` | 595,169 bytes (before the fix: `pedigree-full-backup-2026-12-22-105438.json`, 595,169 bytes) |
| 1280 × 900 | `pedigree-full-backup-2026-12-22-110720.json` | 595,169 bytes (before the fix: `pedigree-full-backup-2026-12-22-105731.json`, 595,169 bytes) |

The export notice read `Saved pedigree-full-backup-2026-12-22-110635.json to your browser's Downloads folder (293 animals, 1 embedded photo).` at both widths.

### Counts the app shows, before and after

| What the app shows | Before export (390 and 1280) | Cleared workspace (after factory reset and empty setup) | After restore (390 and 1280) |
| --- | --- | --- | --- |
| Import/Export header `All Records` | `293 animals · 3 breedings` | `0 animals · 0 breedings` | `293 animals · 3 breedings` |
| Import/Export header second line | `1 species · 8 tasks` | `1 species · 1 task` | `1 species · 8 tasks` |
| Import/Export header `Stored Photos` | `1 photo · 313 B` | `0 photos · 0 B` | `1 photo · 313 B` |
| Backup check before confirming | — | `Animals 293 (11 active / 282 archived) · Photos 1 · 313 B · Breedings / Tasks 3 / 8 · Shows 2` | — |
| Restore result sentence | — | — | `Restored JSON backup "<file>" — 293 animals (11 active, 282 archived) and 1 photo.` |
| Stored Photos | `1 photo · 313 B` | — | `1 photo · 313 B` |

The cleared workspace says `1 task` because opening Import/Export adds the repeating four-month `Tidy app data` chore; the Tasks screen itself reads `0 open · 0 done` before Import/Export is opened. That is the same reason the Tasks screen and the hub can differ on an untouched workspace; it is not caused by the restore.

### What the exported backup holds, before and after the restore

Compared field by field in Node between the export before the round trip and a fresh export taken after the restore:

| Data | Before export | After restore |
| --- | --- | --- |
| Animals | 293 | 293 |
| Registration numbers (`animals[].registrationNumber`, the ARBA registration field) | 81 | 81, identical sorted list |
| Grand Champion numbers (`animals[].grandChampionNumber`) | 3 | 3, identical |
| Photos (`animalPhotos`) | 1 | 1 |
| Care logs (`careLogs`) | 8 | 8 |
| Breedings (`breedings`) | 3 | 3 |
| Tasks (`tasks`) | 8 | 8 |
| Shows (`shows`) | 2 | 2 |
| Cages (`cages`) | 13 | 13 |
| Species profiles (`speciesProfiles`) | 1 | 1 |

The full recursive diff of the two exports is **3 entries** at each width, and none of them is a record:

- `exportedAtIsoUtc` — the new export timestamp.
- `exportedAtLocal` — the new export timestamp in words.
- `settings.lastRestoreMeta` — added by the restore itself.

Example registration numbers seen before and after: `REG-NZR-8919`, `REG-NZR-9208`, `REG-NZR-9201`, `REG-NZR-9418`, `REG-NZR-9426`.

### The refusal case

A plain text file named `not-a-backup.json` was sent to `Restore / Replace (.JSON / .ZIP)` after the restore at both widths. The app refused it with:

> `"not-a-backup.json" could not be read as a backup: no backup header or workspace records were found. Nothing in your records was changed. Try that file again, or pick another backup.`

The header still read `293 animals · 3 breedings · 1 species · 8 tasks` and `1 photo · 313 B` afterwards, and a fresh export still matched the baseline. Before the fix the last part of the sentence read `Nothing in your records were changed.`; that is finding 1 below.

### Finding

| # | Finding | 390 / 1280 | Evidence | Status |
| --- | --- | --- | --- | --- |
| 1 | **BACKUP-REFUSAL-GRAMMAR** — Every refused restore or import ended with `Nothing in your records were changed.` The plural subject takes `was`, and the same refusal is shared by every refused file. | Both widths. Refusal of `not-a-backup.json` showed the old words before the fix. | Before `before-fix-refusal-390.webp`, `before-fix-refusal-1280.webp`; after `refusal-390.webp`, `refusal-1280.webp` | **Fixed** in `cdb94a8e9`. Tests changed first (red: `importRestorePlainSentences.test.tsx` failed 4 tests), then the shared constant `NOTHING_CHANGED_TEXT` in `src/components/hub/backupSentences.ts`, the CSV refusal in `src/components/ImportExportHubScreen.tsx` and the Help text in `src/components/HelpDocumentationModal.tsx` now read `Nothing in your records was changed.` Seen in the rebuilt keeper build at both widths. |

### Checked and clean (no defect reported)

- **Export:** `Timestamped Full Backup (.JSON)` produced a 595,169-byte `.json` file at both widths; the notice named the file, `293 animals, 1 embedded photo`, and the file parsed as a full backup with the whole workspace.
- **Clear:** Settings → `Erase everything in this browser` → typed `erase everything` → `Erase everything, permanently` reset to the first-run screen, and finishing setup empty gave `0 animals · 0 breedings` and `0 photos`.
- **Restore:** the Backup check preview named the file, showed `Replace all data in this app`, the incoming counts, duplicate tattoos 0, parent sex mismatch 0, health issues 0, and the change line `0 animals → 293 animals (11 active, 282 archived, 293 more animals)`. `Confirm & Replace App Data` wrote the workspace and the result card came into view and stayed visible in the viewport at both widths (card top y 381 at 390, header bottom y 56; card top y 425 at 1280, header bottom y 56).
- **No sideways scroll or clipped controls** on the Import/Export hub, the backup check, the refusal or the restore result at 390 or 1280.
- **Console:** 0 console or page errors at either width in both builds.

### Owner-level question

None raised by this walk. The grammar fix changed wording only and needs no decision. The cleared-workspace `1 task` is the existing `Tidy app data` chore and is not changed here.

## PART 2 — FOR AI / DEVELOPERS

- **Scope:** Import/Export backup export, factory reset, `Restore / Replace (.JSON / .ZIP)` restore and refusal. No prompt, rule page, memory ceiling, deploy file, boot-locked file or budget changed.
- **Paths proven:** export used `Timestamped Full Backup (.JSON)` in `src/components/hub/HubBackupPanel.tsx` → `useHubBackupActions.ts` → `exportWorkspaceBackupJson` in `src/domain/syncAndExports.ts`. Reset used `FactoryResetPanel.tsx` (`Erase everything in this browser` → phrase `erase everything` → `Erase everything, permanently`). Restore used the hidden replace file input beside `Restore / Replace (.JSON / .ZIP)` in `src/components/hub/HubImportsPanel.tsx` → `parseWorkspaceBackupJsonWithStamp` / `installImportedSnapshot` → `RestoreResultCard` in `src/components/ImportExportHubScreen.tsx`. Refusal used `describeUnreadableBackup` in `src/components/hub/backupSentences.ts`.
- **Fix anchors:** `src/components/hub/backupSentences.ts:19` (`NOTHING_CHANGED_TEXT`), `src/components/ImportExportHubScreen.tsx` (2A CSV refusal), `src/components/HelpDocumentationModal.tsx` (refusal sentence list). Test expectations updated: `componentsBindingResiduals.test.tsx`, `hubImportsPanel.render.test.tsx`, `importExportHubBackupRestore.render.test.tsx`, `importOutcomeMessages.test.tsx`, `importRestorePlainSentences.test.tsx`, `keeperFailureSentences.test.ts` (the map already held a `was changed` entry, duplicate removed), `webSqliteAdapterEphemeral.test.ts`.
- **Observed numbers:** backup 595,169 bytes; `animals` 293 (11 active / 282 archived), `animalPhotos` 1 (313 B), `careLogs` 8, `breedings` 3, `tasks` 8, `shows` 2, `cages` 13, `speciesProfiles` 1; `registrationNumber` non-empty 81, `grandChampionNumber` non-empty 3. Recursive export diff before vs after: 3 entries (`exportedAtIsoUtc`, `exportedAtLocal`, `settings.lastRestoreMeta`).
- **Checks run:** red first — `npx vitest run src/components/__tests__/importRestorePlainSentences.test.tsx` failed 4 tests on the changed expectations before the source edit. After the fix: `npx tsc --noEmit` PASS; focused suites (`importRestorePlainSentences`, `hubImportsPanel.render`, `importOutcomeMessages`, `componentsBindingResiduals`, `keeperFailureSentences`, `webSqliteAdapterEphemeral`) 139/139 PASS; `HelpDocumentationModal.test.tsx` 11/11 PASS; refusal tests in `importExportHubBackupRestore.render.test.tsx` 7/7 PASS. The encryption tests in `importExportHubBackupRestore.render.test.tsx` fail in this sandbox on clean `HEAD` too (9 failures before the change vs 6 after; unrelated to copy). `npm run verify:gates` ran on the branch: 52 of 53 gates PASS; `verify:extraction` fails in this sandbox on `packages/engine/src/engine/__tests__/engineBacklogResiduals.test.ts` (`TextDecoder('windows-1252')` decodes `0x80` to U+0080 instead of `€` on both Node 24 and Node 22 here — a sandbox ICU gap, no engine file changed). `verify:coverage` is CI-owned and not run. `npm run build` PASS, keeper build base `/`, precache 126 entries / 4,631.24 KiB, no ceiling raised.
- **After browser check:** rebuilt keeper build `cdb94a8e9` served from a fresh copy of `dist/`, full round trip and refusal re-run at 390 × 844 and 1280 × 900 with fresh profiles: counts and file sizes unchanged, refusal sentence now reads `was changed`, 0 console errors.
- **Landing:** fix `cdb94a8e9` and this docs landing go through the Merge Train; no direct push to `main`.
