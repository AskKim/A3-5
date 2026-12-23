SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Backup, restore and CSV gaps closed (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** `HANDOFF-B-B6` — reliable export, closing the three backup / restore / CSV gaps W4-1, W4-2 and W4-3 from the V4 baseline walk (`PERSONAL-BARN-BASELINE-2026-12-22.md`), workflow 4.
**Base:** fresh `AskKim/A3-5` `origin/main` `971606555246217c4d558c2fa65adf12b7150982`; fresh `origin/main` `550e4ff4786bb4c235a03fafde8deeafecfbc494` merged before landing. Branch `freebuff/2ebbed1c6a883a3b4b9f5e06`.
**Outcome:** the keeper now sees the saved confirmation beside the backup buttons at 390 and 1280; the restore result card comes into view after confirm and names the counts plainly; and the backup confirmation reads `1 embedded photo` for one photo and `embedded photos` for many. The CSV header `Tattoo_ID` / `Sire_Tattoo_ID` / `Dam_Tattoo_ID` is unchanged and left for Kim's decision.

## PART 1 — FOR HUMANS

### What the keeper now sees

- **W4-1 (confirmation placement):** `Saved …` is rendered in the Downloadable Backups block directly below the button grid, next to the button just pressed, and scrolls into view. At 390 × 844 after `Timestamped Full Backup (.JSON)` the green status sits at y 706–780 inside the 844 px viewport. After `Herd (.CSV)` it sits at y 614–720. Both fit inside 390 × 844 with no sideways scroll (`scrollWidth` 380 = `clientWidth` 380). At 1280 × 900 the backup status sits at y 588–630 and the CSV status at y 534–592; page width 1270 / 1270.
- **W4-2 (restore result in view and plain words):** after `Confirm & Replace App Data`, the result card scrolls into view at the center of the screen. It reads `Restored JSON backup "b6-backup-390.json" — 293 animals (11 active, 282 archived) and 1 photo.` At 390 × 844 the card is visible at y 389–447; at 1280 × 900 at y 425–467. The screen no longer stays on the import section after confirm.
- **W4-3 (one photo word):** the backup confirmation now reads `Saved pedigree-full-backup-…json to your browser's Downloads folder (293 animals, 1 embedded photo).` at both widths. The shared helper also gives `2 embedded photos` for more than one photo (pinned by a unit test).

### Browser walk at 390 × 844 and 1280 × 900

Fresh keeper build (`npm run build`, base `/`), served from `dist/` through the chat dev preview, fresh browser profile finished through Getting Started with **Finish with sample herd** (293 sample animals, 3 breedings, 8 tasks, 1 photo). The walk ran on commit `77e025df4` before merge `cc752f4d9`. At each width the walk downloaded a timestamped full backup, exported the Herd (.CSV), and restored from the downloaded backup through `Restore / Replace (.JSON / .ZIP)` and `Confirm & Replace App Data`.

| Width | Backup file | Bytes | Animals / breedings / tasks / photos | CSV bytes / data rows | Restore result card | Page width |
| --- | --- | ---: | --- | --- | --- | --- |
| 390 × 844 | `pedigree-full-backup-2026-12-22-021439.json` | 595,421 | 293 / 3 / 8 / 1 | 106,474 / 293 | visible at y 389–447 | 380 / 380 |
| 1280 × 900 | `pedigree-full-backup-2026-12-22-021601.json` | 595,270 | 293 / 3 / 8 / 1 | 106,474 / 293 | visible at y 425–467 | 1270 / 1270 |

The CSV header stayed `Species,Tattoo_ID,Name,Breed,Variety,Sex,Birth_Date,Status,Archived,Sire,Sire_Tattoo_ID,Dam,Dam_Tattoo_ID,…` and carried all 293 data rows at both widths. The downloaded backup files were restored whole and the result card counted the same 293 animals, 11 active, 282 archived and 1 photo. No app console errors appeared; the cloud-preview proxy logged its own 403 manifest and blocked Cloudflare beacon lines.

![390 × 844: Saved backup confirmation visible beside the backup buttons, saying 1 embedded photo](./handoff-b6-2026-12-22-01-backup-saved-390.webp)

![390 × 844: Saved CSV confirmation visible beside the Herd (.CSV) button](./handoff-b6-2026-12-22-02-csv-saved-390.webp)

![390 × 844: restore result card in view after Confirm & Replace App Data](./handoff-b6-2026-12-22-03-restore-done-390.webp)

![1280 × 900: Saved backup confirmation beside the backup buttons, saying 1 embedded photo](./handoff-b6-2026-12-22-04-backup-saved-1280.webp)

![1280 × 900: Saved CSV confirmation beside the Herd (.CSV) button](./handoff-b6-2026-12-22-05-csv-saved-1280.webp)

![1280 × 900: restore result card in view after Confirm & Replace App Data](./handoff-b6-2026-12-22-06-restore-done-1280.webp)

### CSV header left for Kim (W3-1 CSV half)

The roster CSV still writes `Tattoo_ID`, `Sire_Tattoo_ID` and `Dam_Tattoo_ID` while the app labels the rabbit field **Ear Number**. This run did not change it because the header is a file contract keepers already hold: the app's own JSON/CSV round-trip header check, spreadsheet columns and any saved import mappings read or match those exact names. **What I would do:** keep the stable machine header and add one plain-English note beside the download (for example `Tattoo_ID is the Ear Number for rabbits`), or, if Kim wants the new words in the file, accept both old and new headers in the importer while writing the new header and give keepers a migration note. Both touch keeper-held files and the importer contract, so this is Kim's call, not an agent edit in this run.

## PART 2 — FOR AI / DEVELOPERS

### Code changed

- `src/components/hub/HubBackupPanel.tsx`: the green `backupFeedback` block moved from the top of the System Backup section into the Downloadable Backups block directly after the button grid; a new `backupFeedbackRef` effect calls `scrollIntoView({ block: 'nearest', inline: 'nearest' })` when feedback appears and there is no error. The existing error auto-scroll is unchanged.
- `src/components/hub/useHubBackupActions.ts`: added `embeddedPhotosNote(count)` and used it in both timestamped backup saved lines (plain and encrypted), so one photo reads `1 embedded photo` and many read `N embedded photos`. Added `restoredBackupLine(kind, fileName, inspection)` and used it for the replace-mode JSON, archive and SQLite result-card fallback lines, which now name counts and the file; merge fallbacks and importer-supplied summary lines are unchanged.
- `src/components/ImportExportHubScreen.tsx`: added `restoreResultRef` and an effect that scrolls the `RestoreResultCard` wrapper into view when `restoreResultLines` is set after confirm.
- No change to the CSV header (`src/domain/csvExport.ts`), no change to boot/entry files, module wiring, ceilings, deploy files, plan status, or `next_action`.

### Tests added

- `src/components/__tests__/importExportHubBackupRestore.render.test.tsx`:
  - round-trip test: clicks `Timestamped Full Backup (.JSON)`, joins the downloaded JSON chunks, parses them with the real `parseWorkspaceBackupJsonWithStamp`, restores through the hub replace door with the real inspector, and checks every animal id, all breeding and task counts, the photo id and the plain result-card line;
  - placement test for W4-1: the saved status follows the `Herd (.CSV)` button in document order and is scrolled into view;
  - placement test for W4-2: the restore result card is scrolled into view after confirm.
- `src/components/__tests__/componentsBindingResiduals.test.tsx`: W4-3 wording test for `1 embedded photo` and `2 embedded photos`.

### Checks

- **Focused tests:** `npx vitest run src/components/__tests__/importExportHubBackupRestore.render.test.tsx src/components/__tests__/componentsBindingResiduals.test.tsx src/components/__tests__/hubBackupPanel.render.test.tsx` — 3 files, 137 tests pass.
- **Lint:** `npm run lint` (`tsc --noEmit`) — PASS.
- **Gates:** `npm run verify:gates` — PASS after `npm run knowledge:write` and `npm run rules:load` (the coverage floor is not run by that half-gate command).
- **Budget:** `npm run verify:bundle-budget` — PASS both directions with no ceiling raised, on the merged tree (`550e4ff47` merged in). Dev preview (base `/A3-5/`): 115 chunks / 676 edges / 133 precache entries / 4941 KiB, boot 21 chunks / 1187 KiB. Keeper (base `/`): 106 chunks / 601 edges / 125 precache entries / 4626 KiB, boot 21 chunks / 1184 KiB. The keeper precache stays under the 4643 KiB ceiling and the boot under 1218 KiB.
- **Browser checks:** 390 × 844 and 1280 × 900 walks described above; downloaded backup JSON and CSV row counts checked from the saved files; six screenshots kept under `docs/agent/state/` with the `handoff-b6-2026-12-22-` prefix.
- **Checks not run:** full test suite and `verify:coverage` (CI-owned outer gate).
