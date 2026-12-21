SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — screen-walk copy row (SCREEN-WALK-COPY-1), 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `SCREEN-WALK-COPY-1`, one copy-only row from the screen walk: plain keeper words for the backup banner, import preview and restore/merge check card.
**Base:** fresh `origin/main` `b9d93367c142b0ef2581365deec8596b53d7223f`.
**Chat / branch:** Freebuff chat `freebuff/7b58b49298be6d4a6d5801cc`.
**Row status.** Landed on `AskKim/A3-5` main through the Merge Train as merge `1fc198cbecd4e68e3144f22a6b2e49e4e9cf0500` of queue `queue-1797838702954-ca23cbd` (code commit `e2091c7c3`, branch merge `ca23cbda0`). The first queue `queue-1797838429124-47fea83` was quarantined for a `docs/agent/LIVE_DOCS.txt` conflict with newer main; the conflict was resolved by keeping both index lines and the branch was enqueued again.

## PART 1 — FOR HUMANS

All changes are words only. No route, data path, stored status value, click handler, gate, ceiling, bundle budget, prompt or live deploy changed. `src/App.tsx` was not touched and the boot lock is unchanged.

### What changed

- **Backup banner** (`src/domain/backupStatus.ts`): `No external backup saved yet` → `No backup file saved yet`; `No external backup has been saved yet.` → `No backup file has been saved yet.`; the changed-records detail no longer shows `(.JSON)`. It now reads `Your last backup was saved <date>. Records were updated <date>.` The same plain backup-date sentence is used in the overdue detail. The Hub/Settings last-backup date label still carries the format tag; only the banner detail was in this row.
- **Import preview file type** (`src/components/external-importer/PlatformSpeciesSelector.tsx`): `Source Platform` → `File type`.
- **Import preview staged files** (`src/components/external-importer/ArchiveStagingSection.tsx`): `Staged Files` → `Files to import` (non-HerdBoss heading); `Clear Staged Files` → `Remove all files`. The HerdBoss `Staged Export Archives` heading and the OCR `Clear Staged OCR Scan` button were left as they were because they were not in this row.
- **Import preview helper** (`src/components/external-importer/PlatformSpeciesSelector.tsx`): the `Smart Merge & Image Compression` paragraph is now `What happens on import: New species get their own schedule. If an animal is already in this workspace, compare both records side by side and choose which fields to keep. Photos in the file are made smaller to save space.` No `preexisting workspace animals`, `contradicting fields` or `WebP-optimized`.
- **Backup check card** (`src/components/hub/HubImportsPanel.tsx`): `Pre-Restore Inspector: <file>` → `Backup check: <file>` and the region's accessible name `Pre-Restore Archive Inspector` → `Backup check`; `Mode: Replace Current App Data` → `Replace all data in this app`; `Mode: Merge Into Current App Data` → `Add to this app`; `Integrity Checks` → `Record checks`; `Species Breakdown in Archive` → `Species in this backup file`; `Replace Impact Summary` → `What replacing will change`; `Merge Impact Summary` → `What adding will change`. The confirm buttons keep their labels, handlers and order.
- **Help page** (`src/components/HelpDocumentationModal.tsx`): the restore and before-restore sections now name the `Backup check`, the two plain mode choices, `record checks` and the plain replacing-all-data wording instead of the old inspector/mode names.
- **Stale text anchors** (`src/app/adminModuleReference.ts`, `src/domain/humanAttentionRegister.ts`, `scripts/generate-tier-sample-sets.ts`): descriptions that named the old `Source Platform` selector or `Pre-Restore Inspector` now use `File type` or `Backup check`; the owner-register evidence anchor for the Herd alert follows the new headline.

### Left alone as asked

- The duplicated Home backup banner is unchanged. That is a behaviour change for Kim.
- The cut sample helper lines on the import preview are unchanged; no CSS was touched.
- `src/App.tsx` is unchanged. No ceiling or prompt changed.

### Checks

- Focused suites: 10 files / 259 tests PASS (`backupStatus.test.ts`, `importExportHubInspectionWords.render.test.tsx`, `importExportHubBackupRestore.render.test.tsx`, `hubImportsPanel.render.test.tsx`, `hubImportsPanel.states.render.test.tsx`, `importExportHubModes.render.test.tsx`, `componentsScreenPanelsResiduals.test.tsx`, `externalImporterPanelDateWindow.render.test.tsx`, `externalImporterPanel.deep.render.test.tsx`, `backupExportSurfaces.render.test.tsx`).
- `npm run lint`: PASS.
- `npm run verify:bundle-budget`: PASS. Dev preview built at 134 precache entries / 4961 KiB inside the unchanged 4961 KiB ceiling; keeper at 127 entries / 4610 KiB; boot 1216 KiB dev / 1212 KiB keeper. No ceiling raised.
- `npm run verify:gates`: PASS after `npm run knowledge:write`.
- `npm run verify:landing-tree`: PASS before queue.
- `git diff --check`: clean.

### Skipped / not run

- `npm run verify:android` was skipped because no Android wrapper file, version, manifest flag, bridge name or `src/native/pedigreeBridge.ts` changed.
- Full `npm run verify` was not run; its coverage half was not run.
- No browser walk this row. The copy was selected from the earlier walk; only focused render/domain tests were run.
- No live deploy.

## PART 2 — FOR AI / DEVELOPERS

- **Backup status:** `src/domain/backupStatus.ts` adds `lastBackupSavedLabel` (local readable date only) for the default, overdue and pending details. `lastExportLabel`, `lastExportRelative`, `latestChangeLabel`, level, reminder and snooze logic are unchanged. Tests in `src/domain/__tests__/backupStatus.test.ts` assert the new headline, new detail sentence, and that the pending detail has no `(.JSON)`.
- **Import preview:** `PlatformSpeciesSelector.tsx` keeps the same `<label htmlFor>` and `<select>`; only label and paragraph text changed. `ArchiveStagingSection.tsx` keeps the same heading and button conditions. Tests updated their combobox accessible-name locators from `Source Platform` to `File type`.
- **Backup check card:** `HubImportsPanel.tsx` keeps the same region role, stat cards, guards and handlers; only the accessible name, title, mode text, stat heading, species heading and two impact headings changed. `src/components/__tests__/importExportHubInspectionWords.render.test.tsx` checks the new card words and that the old words are absent; other Hub render suites locate the region as `/Backup check/i`.
- **Help:** `HelpDocumentationModal.tsx` quotes the new `Backup check` and mode words; `Confirm & Replace App Data` and `Confirm & Merge Into App Data` button names are unchanged.
- **Indexes:** this page is indexed in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`; `KNOWLEDGE_BASE.md` is regenerated with `npm run knowledge:write`.
- **No behaviour change:** no route, snapshot schema, storage key, worker message, gate, ceiling, budget, prompt or live repo changed. `src/App.tsx` and boot-entry locks are untouched.
