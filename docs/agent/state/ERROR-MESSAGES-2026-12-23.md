SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper error messages reached without a terminal — 2026-12-23

**Last-Edited Timestamp:** 2026-12-23
**Job:** idle work shape 5 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` — every error message a keeper can reach. No work order and no claim: the queue had no open row for this chat (`plans/` holds only Dana's MVP importer row). Read-only walk and docs page; no app code, copy, test, gate, ceiling, prompt or deploy file changed.
**Base:** fresh `AskKim/A3-5` `origin/main` `73fff8ba` (`73fff8bae`), branch `freebuff/b817bfa267a888f20c373f7a`.
**Build walked:** keeper build from that tree, `dist/build.json`: entry `assets/index-BQm0dd3O.js`, `builtAt` `2026-12-23T01:20:19.851Z`, `commit` `73fff8ba`, `appVersion` `0.1.0-alpha.4`, `dev: false`; PWA precache `125 entries` / `4649.82 KiB`. Served at loopback `http://127.0.0.1:3031/`. The walk ran on commit `73fff8ba` before merge `1c05cc5cd`.
**Browser:** Playwright headless Chromium, fresh browser context for every path at every width. 390 × 844: Android phone UA, touch on, mobile on, DPR 2. 1280 × 900: desktop viewport, DPR 1. Each run started on the built app, finished Getting Started on an empty Rabbit workspace (`My Workspace`), and recorded 0 console errors and 0 page errors.

## PART 1 — FOR HUMANS

**Short answer: 7 message paths reached, 1 fails the test and 6 pass. The worst one is the duplicate-row conflict card:** on an empty workspace with two new rows in one CSV, it says `Preexisting Animal Contradictions Detected` and `These animals already exist in this app with different values.`, and labels row one's breed `CURRENT IN APP` although nothing was in the app before the file arrived.

**Fixtures and setup (no app change):**
- `notes.csv` is a two-column spreadsheet (`Name,Tattoo`). `broken-tail.json` is a real `Timestamped Full Backup (.JSON)` downloaded on the empty workspace with the last 100 bytes removed. `unsealed.json` is that backup with `_backupByteLength` and `_backupSha256` removed.
- `duplicate-row-conflict.csv` holds one file with two rows for `Breed Choice`, same ear tag `BC-1`, breed `New Zealand` then `Californian`.
- The save failure and the storage-near-full refusal were reached through `Add Rabbit` → `Save Rabbit` by patching the page's `FileSystemFileHandle.prototype.createWritable` and `createSyncAccessHandle` to throw a generic `Error` (save fails) or `DOMException(..., 'QuotaExceededError')` (storage full). The app code was not edited.
- The refused restore used one animal `Recovery Doe` `RD-1`, `Save Local Backup Now`, a closed page, then removal of the main IndexedDB databases and OPFS `/db` while keeping the prior-use sentinel in localStorage and the local vault backup in OPFS `/backups`. Reload opened `Browser Storage Cleared — Restore Your Herd?` with one animal in `Restore Latest Local Backup (1 animals)`; the page's write methods were patched to fail, then the restore button was pressed.

### Table — all 7 paths

| # | Path | Screen | Exact words shown (untidied) | Plain sentence? | Way out? | Test |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | A refused backup import | Import/Export → 2A `Restore / Replace (.JSON / .ZIP)`, error alert after choosing `notes.csv` | `"notes.csv" is a spreadsheet, not an app backup. The app's 41-column Herd export goes in Import Herd (.CSV) in 2A. The 15-column starter template and other programs' spreadsheets belong in section 2B below. Or pick the app's own JSON/ZIP/SQLITE backup. Nothing in your records were changed.` | Yes | Yes — names 2A `Import Herd (.CSV)`, section 2B, and another backup; the same screen keeps all its picker buttons | PASS |
| 2 | A broken backup file | Import/Export → 2A `Restore / Replace (.JSON / .ZIP)`, error alert after choosing `broken-tail.json` | `"broken-tail.json" is only half a backup: it starts like one and stops partway. Nothing in your records were changed. Try that file again, or pick another backup.` | Yes | Yes — `Try that file again, or pick another backup.`; the picker remains on screen | PASS |
| 3 | An old file with no integrity value | Import/Export → 2A `Merge (.JSON / .ZIP)`, warning in the `Backup check` preview after choosing `unsealed.json` | `This backup was made before the app could check that a backup is complete, so it cannot tell whether this file was cut short. Check what it brings back before you rely on it.` | Yes — plain words, two sentences (closest call) | Yes — the preview shows the counts and record checks below, with `Confirm & Merge Into App Data` and `Cancel` on the same card | PASS |
| 4 | A duplicate-row merge that cannot proceed | Import/Export → 2B external importer review, conflict card on an empty workspace after choosing `duplicate-row-conflict.csv` | `Preexisting Animal Contradictions Detected (1 animal · 1 field)` / `These animals already exist in this app with different values. Click the value you want to keep for each contradicting field below (or apply a bulk rule).` / `Breed` / `CURRENT IN APP` `New Zealand` / `INCOMING IMPORT` `Californian` / `Merge 1 Animal (1 Conflict Choices Applied) Into This App` | **No** — says `Preexisting Animal Contradictions Detected` and `already exist in this app` when both rows are new in one file and the workspace is empty; labels row one's value `CURRENT IN APP` | Yes — choices, bulk buttons (`Keep All Current`, `Use All Incoming`, `All Current`, `All Incoming`) and the enabled merge button work on the same card | **FAIL** |
| 5 | A save that fails | Herd → `Add Rabbit` → `Save Rabbit`, after a refused generic storage write | `Could not save Maple Seed. Nothing was saved; try again.` / inline form alert: `Could not save record to browser storage — your typed entries have been kept intact. Open Recovery & Backups to export or free space, then try again.` | Yes | Yes — `Open Recovery & Backups`, `Dismiss`, and the editor stays open with `Maple Seed` still typed and `Save Rabbit` on screen | PASS |
| 6 | A storage-near-full refusal | Herd → `Add Rabbit` → `Save Rabbit`, after a `QuotaExceededError` write refusal | `This app's storage in this browser is full. Free some space, or export a backup first.` / inline form alert: `Could not save record to browser storage — your typed entries have been kept intact. Open Recovery & Backups to export or free space, then try again.` | Yes (closest call: `Free some space` does not name where) | Yes — the banner carries `Open Recovery & Backups` and `Dismiss`; the form stays open with `Save Rabbit` | PASS |
| 7 | A refused restore | `Browser Storage Cleared — Restore Your Herd?` recovery dialog, after pressing `Restore Latest Local Backup (1 animals)` with a refused write | `The latest local backup could not be restored. Nothing was changed. Try it again, or pick another backup.` | Yes | Yes — `Restore Latest Local Backup (1 animals)` and `Restore from backup file (.JSON, .ZIP or .SQLITE)` remain on the dialog | PASS |

Both widths showed the same words in every row. The extra global alerts seen on rows 5–7 were: save failure and near-full refusal both also showed the inline form alert quoted above; the refused restore also showed the top banner `Could not restore backup. Nothing was saved; try again.` with `Open Recovery & Backups` and `Dismiss`, plus `Not saved. Open the warning`. They are recorded here for transparency and were not counted as separate requested paths.

### The one failing message and the fix to name (not applied here)

**FAIL — duplicate-row conflict card (`src/components/external-importer/ImportReviewSection.tsx`, lines 405–425 and conflict choices).** On an empty workspace the keeper drops one CSV with two rows for `Breed Choice` / `BC-1`; the review blocks the automatic fold and shows the herd-conflict card. Its heading calls the rows `Preexisting Animal Contradictions Detected`, its sentence says `These animals already exist in this app with different values.`, and the two values are labelled `CURRENT IN APP` (`New Zealand`, from the first row) and `INCOMING IMPORT` (`Californian`, from the second row). Nothing is in the app yet, and both values came from the same file. The way out works, but the words do not plainly name what happened.

**Named fix:** for row-fold conflicts, use plain words that name two rows in the file, for example heading `Two rows in this file disagree about Breed` and sentence `Row 1 says New Zealand; row 2 says Californian. Pick the value to keep before merging.`, and label the choices by row (`First row` / `Second row` or `Keep first value` / `Keep second value`) instead of `CURRENT IN APP` / `INCOMING IMPORT`. This job stops at naming the fix; no code or copy was changed.

### Worst three at both widths

The failing duplicate-row card is worst. The other two are the closest calls among the passes: the unsealed warning says `Check what it brings back before you rely on it.` but the preview only shows counts and record checks (and the separate recovery dialog has no preview at all), and the storage-full banner says `Free some space` without naming where, relying on the `Open Recovery & Backups` button beside it.

| File | Width | Path | Shows |
| --- | --- | --- | --- |
| `duplicate-row-conflict-390.png` | 390 × 844 | 4 — duplicate-row merge | Conflict card heading and sentence with `CURRENT IN APP` / `INCOMING IMPORT` and the enabled merge button |
| `duplicate-row-conflict-1280.png` | 1280 × 900 | 4 — duplicate-row merge | Same conflict card at desktop width |
| `unsealed-warning-390.png` | 390 × 844 | 3 — old file with no integrity value | `Backup check` preview with the unsealed warning and confirm/cancel buttons |
| `unsealed-warning-1280.png` | 1280 × 900 | 3 — old file with no integrity value | Same preview at desktop width |
| `storage-full-390.png` | 390 × 844 | 6 — storage-near-full refusal | Top storage-full banner and inline form alert with `Open Recovery & Backups` while the Add Rabbit form stays open |
| `storage-full-1280.png` | 1280 × 900 | 6 — storage-near-full refusal | Same stall at desktop width |

All six files are in `docs/agent/state/error-messages-2026-12-23/`.

![Duplicate-row conflict card, 390](./error-messages-2026-12-23/duplicate-row-conflict-390.png)
![Duplicate-row conflict card, 1280](./error-messages-2026-12-23/duplicate-row-conflict-1280.png)
![Unsealed warning preview, 390](./error-messages-2026-12-23/unsealed-warning-390.png)
![Unsealed warning preview, 1280](./error-messages-2026-12-23/unsealed-warning-1280.png)
![Storage-full refusal, 390](./error-messages-2026-12-23/storage-full-390.png)
![Storage-full refusal, 1280](./error-messages-2026-12-23/storage-full-1280.png)

## PART 2 — FOR AI / DEVELOPERS

- **Source anchors for the exact words:** `src/components/hub/backupSentences.ts` (`describeUnreadableBackup`, CSV wrong-file and stopped-partway branches), `src/domain/backupIntegrity.ts` (`BACKUP_UNSEALED_WARNING`), `src/components/external-importer/ImportReviewSection.tsx:405-425` (conflict card heading and helper), `src/components/external-importer/ImportCommitSection.tsx:132` (merge button wording), `src/hooks/useWorkspaceStore.ts:393` (`Could not {action}. Nothing was saved; try again.`) and `:398` (`STORAGE_FULL_BANNER_MESSAGE`), `src/components/AnimalEditorModal.tsx:1080` (inline browser-storage alert), `src/components/WipedStorageRecoveryModal.tsx:191` and `:65-66` (refused restore sentence and `REFUSED` tail).
- **Observed file inputs:** Import/Export 2A has two hidden `.json,.zip` inputs; index 0 is `Merge (.JSON / .ZIP)` and index 1 is `Restore / Replace (.JSON / .ZIP)`. The 2B external importer input is index 4 (`.csv,.tsv,.txt,.json,.zip`).
- **Running state-page example used:** `ERROR-WORDS-2026-12-21.md` definitions (a message passes only when it names the problem and the keeper can act from the same screen: a button, setting path, or next try offered on that screen) and the `STORAGE-FULL-2026-12-21.md`, `BACKUP-RESTORE-CSV-2026-12-22.md` and `DUPLICATE-ROW-CONFLICT-2026-12-22.md` screens. The current unsealed warning in the built app is the two-sentence version quoted on this page, not the older `Look at the preview before you restore it.` quote on `CORRUPT-STRING-ACCEPTED-2026-12-22.md`.
- **Not touched:** no app source, no test, no gate, no ceiling, no keeper sentence rewrite, no prompt, no deploy file, no claim. Only this page, its six screenshots, the three docs index rows (`docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`) and the `chats` wire entry.
- **Checks:** `npm run verify:gates` PASS, `npm run verify:landing-tree` PASS, `npm run verify:wire` PASS, `npm run verify:wire-index` PASS, `npm run verify:agent-doc-links` PASS, `npm run audit:docs -- --check` PASS, `npm run preflight:lint` PASS, `git diff --check` PASS. Browser: 7 paths × 2 widths = 14/14 reached with 0 console or page errors. Full test suite and `verify:coverage` were not run (docs-only change).
