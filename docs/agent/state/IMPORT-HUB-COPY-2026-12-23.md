SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# IMPORT-HUB-COPY-1 — Import / Export hub words now match the code (2026-12-23)

**State page for:** `IMPORT-HUB-COPY-1`.
**Kind:** copy fix (keeper words only). No behaviour change, no gate, cap, ceiling or deploy file change, no edit to `prompts/master_system_prompt.md`, `AGENTS.md` or `AskKim/Pedigree`.
**Base:** fresh `origin/main` `0f14d1981` (branch `freebuff/d1daeccefb11ad7967b5b8cd`; engine submodule `d2117287456...`).
**Files changed:** `src/components/hub/HubBackupPanel.tsx`, `src/components/UnifiedBackupVaultPanel.tsx`, `src/components/hub/TidyPanel.tsx`, `src/components/CalendarImportModal.tsx`, `src/components/hub/HubHeader.tsx`, `src/components/importExport/ExportersSection.tsx`.
**Tests changed:** one new red-first test in `src/components/__tests__/hubBackupPanel.render.test.tsx` and one in `src/components/__tests__/componentsModalBacklogResiduals.test.tsx`. Both failed on the old code (2 failed, 43 passed in the two files) and pass after the fix.
**Keeper build:** base `/`, entry `assets/index-CY0Ot2HM.js` (walk ran on the tree before merge `d323d2865`), `npm run build` PASS, precache 125 entries (4650.19 KiB) of the unchanged 4655 KiB ceiling.
**Browser:** Playwright 1.65.2 Chromium headless (`scripts/setup-browser-libs.sh`), keeper `dist/` served at `http://127.0.0.1:3000`, service workers blocked. Two fresh contexts: 390 × 844 touch (DPR 2) and 1280 × 900 (DPR 1). Each finished Getting Started with the Rabbit sample workspace, then opened `?route=importExport`. Console errors: 0 at 390, 0 at 1280.
**Screenshots:** `docs/agent/state/import-hub-copy-2026-12-23/` (14 WebP files, 7 per width).

## PART 1 — FOR HUMANS

### Each finding checked against the code first

The read-only look page `IMPORT-HUB-LOOK-2026-12-23.md` named eight sentences. Each one below was compared with the code before editing. All eight matched the look page.

| # | Where | Code check | Old words | New words |
| --- | --- | --- | --- | --- |
| 1 | `HubBackupPanel.tsx` System Backup intro | 2A restores `.JSON`, `.ZIP` and raw `.SQLITE` (`HubImportsPanel.tsx` `Replace Workspace (.SQLITE)`) | `Only .JSON and .ZIP backups can be restored.` | `Backup files in .JSON, .ZIP, or raw .SQLITE can be restored.` |
| 2 | `HubBackupPanel.tsx` passphrase helper | `handleDownloadSqlite` (`useHubBackupActions.ts`) writes raw `.sqlite` with no passphrase branch; only the `.ZIP` and `.JSON` downloads encrypt; CSV and Verified Pre-Upgrade Backup ignore the passphrase | `Write down this passphrase — it is never stored in browser memory or backups. Leave unchecked for unencrypted exports.` | `Write this passphrase down. It stays in memory only while this screen is open, and it is never written into a backup file. The passphrase protects the .ZIP and .JSON backup downloads only. Raw .SQLITE, CSV, and pre-upgrade downloads are never encrypted. Leave unchecked for unencrypted exports.` |
| 3 | `HubBackupPanel.tsx` passphrase placeholder | value lives in React state in browser memory while the screen is open | `Enter export passphrase (min 8 chars — kept in memory only)` | `Passphrase (min 8 chars)` |
| 4 | `UnifiedBackupVaultPanel.tsx` local restore notice | `runDestructiveRestore` saves the safety copy only when `hasWorkspaceDataToProtect(currentSnapshot)` | `Restoring replaces all records on this device with the backup. It does not merge. A Backup Copy of your current workspace is saved first in Local Backups.` | `Restoring replaces all records on this device with the backup. It does not merge. A Backup Copy of your current workspace is saved first in Local Backups when there are records to save.` |
| 5 | `TidyPanel.tsx` Tidy card | mount effect saves the `Tidy app data` task when missing | `Tidy removes finished chores older than 12 months and task reminder entries that point to no task. It keeps every animal, breeding, care log and photo, plus all open chores and anything from the last 12 months. Nothing is removed until you agree.` | `Tidy removes finished chores older than 12 months and task reminder entries that point to no task. It keeps every animal, breeding, care log and photo, plus all open chores and anything from the last 12 months. Opening this screen adds the four-month Tidy app data chore to Tasks if it is missing. Nothing is removed until you agree.` |
| 6 | `CalendarImportModal.tsx` intro and footer | `Create N pairings` calls `onCreateBreedings`; `Clear outdated and overdue tasks` calls `onDeleteTasks` after its own confirm | `Nothing is written to your records here: this is the review of what matched.` / `Creating pairings from these rows is the next step; this review writes nothing.` | `Nothing is written to your records here until you press Create or Clear.` / `Creating pairings from these rows is the next step; nothing is written here until you press Clear.` |
| 7 | `HubHeader.tsx` Backup Status strip | `lastExportLabel` is already `No copy saved off this device yet` when no backup exists | `Last: No copy saved off this device yet` | `No copy saved off this device yet` |
| 8 | `ExportersSection.tsx` intro | the section also holds `Export Rabbit Handover Pack (.ZIP)`, which is a `.ZIP` but not a backup | `A spreadsheet is not a backup: photos and archived records travel only in the ZIP or SQLite backup.` | `A spreadsheet is not a backup: photos and archived records travel only in Complete Backup (.ZIP) or the raw .SQLITE backup.` |

### Screenshots

Every changed line seen at 390 × 844 and 1280 × 900:

- Hub top strip (finding 7): `390-hub-top-strip.webp`, `1280-hub-top-strip.webp`
- System Backup intro (finding 1): `390-system-backup-intro.webp`, `1280-system-backup-intro.webp`
- Passphrase panel (findings 2 and 3): `390-passphrase-panel.webp`, `1280-passphrase-panel.webp`
- Local restore notice (finding 4): `390-local-restore-notice.webp`, `1280-local-restore-notice.webp`
- Tidy card (finding 5): `390-tidy-card.webp`, `1280-tidy-card.webp`
- Exporters intro (finding 8): `390-exporters-intro.webp`, `1280-exporters-intro.webp`
- Calendar dialog intro (finding 6): `390-calendar-dialog-intro.webp`, `1280-calendar-dialog-intro.webp`

![390 hub top strip](./import-hub-copy-2026-12-23/390-hub-top-strip.webp)
![390 System Backup intro](./import-hub-copy-2026-12-23/390-system-backup-intro.webp)
![390 passphrase panel](./import-hub-copy-2026-12-23/390-passphrase-panel.webp)
![390 local restore notice](./import-hub-copy-2026-12-23/390-local-restore-notice.webp)
![390 Tidy card](./import-hub-copy-2026-12-23/390-tidy-card.webp)
![390 Exporters intro](./import-hub-copy-2026-12-23/390-exporters-intro.webp)
![390 Calendar dialog intro](./import-hub-copy-2026-12-23/390-calendar-dialog-intro.webp)
![1280 hub top strip](./import-hub-copy-2026-12-23/1280-hub-top-strip.webp)
![1280 System Backup intro](./import-hub-copy-2026-12-23/1280-system-backup-intro.webp)
![1280 passphrase panel](./import-hub-copy-2026-12-23/1280-passphrase-panel.webp)
![1280 local restore notice](./import-hub-copy-2026-12-23/1280-local-restore-notice.webp)
![1280 Tidy card](./import-hub-copy-2026-12-23/1280-tidy-card.webp)
![1280 Exporters intro](./import-hub-copy-2026-12-23/1280-exporters-intro.webp)
![1280 Calendar dialog intro](./import-hub-copy-2026-12-23/1280-calendar-dialog-intro.webp)

### What the look showed and fixed

- The first pass showed `Enter passphrase (min 8 characters)` cut off on the 390 px screen. The placeholder was shortened to `Passphrase (min 8 chars)`, which fits whole at 390, and the shots were retaken.
- The Calendar modal footer line (`nothing is written here until you press Clear.`) only renders when a host mounts the modal without `onCreateBreedings`. Both app hosts (the hub and Settings → Calendar) pass `onCreateBreedings`, so the footer is not drawn in the running app; the changed intro line is shown in the screenshots and the footer line is covered by the component tests.
- No clipped or wrapped-off line was seen in the other changed sentences at either width. The 1280 page has no sideways scroll (`scrollWidth 1280 / innerWidth 1280`). Console errors: 0 at both widths.

### Labels left for the owner

Labels from the recent terms pass were kept. Two labels still say more or less than the code does, so they are listed here and left alone:

1. **`Download Database`** (`HubBackupPanel.tsx`, raw `.SQLITE` download): the label does not say backup or `.SQLITE`, and it sits beside `Database Only (.JSON, Skip Photos)`. Terms-pass row W2 renamed it from `Download Raw .SQLITE DB`. The helper words now say the raw `.SQLITE` download is never encrypted.
2. **`Protect exported backups with a passphrase`** (`HubBackupPanel.tsx` checkbox): the label says all exported backups, but the passphrase only protects the `.ZIP` and `.JSON` backup downloads. Raw `.SQLITE`, `Herd (.CSV)` and `Verified Pre-Upgrade Backup` ignore it. The helper words now say this.

## PART 2 — FOR AI / DEVELOPERS

- **Red-first proof:** `npx vitest run src/components/__tests__/hubBackupPanel.render.test.tsx src/components/__tests__/componentsModalBacklogResiduals.test.tsx` on the old code gave 2 failed / 43 passed (the two new tests). After the fix and the checks it passed.
- **Focused tests after the fix:** 8 files, 167 tests PASS (`hubBackupPanel`, `componentsModalBacklogResiduals`, `hubHeader`, `calendarImportModal`, `calendarImportModalArms`, `tidyPanel`, `importExportHubBackupRestore`, `hubPanelsAndActions`).
- **Screenshot method:** keeper `dist/` served with `python3 -m http.server 3000`; Playwright headless Chromium with `scripts/setup-browser-libs.sh` libraries; element screenshots converted to WebP at quality 80 in the browser canvas.
- **Checks on the final tree:** `git submodule update --init packages/engine` and `npm ci` ran first. `npm run verify:gates` — PASS; `npm run build` — PASS (precache 125 entries, 4650.19 KiB, ceiling 4655 KiB unchanged); `npm run verify:landing-tree` — PASS.
- **Landing:** lands through the Merge Train from this branch; the landed commit is recorded in the `chats` wire entry.
- **Wire:** `npm run wire:append -- --author chats --chat "freebuff/d1daeccefb11ad7967b5b8cd" …`, the first entry of 2026-12-23, signed `Chat: freebuff/d1daeccefb11ad7967b5b8cd`.
