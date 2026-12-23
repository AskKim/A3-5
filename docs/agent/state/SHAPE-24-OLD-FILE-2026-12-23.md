SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 24 old and foreign files walk — 2026-12-23

**Last-Edited Timestamp:** 2026-12-23

**Job:** look job, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` shape 24: "An old backup or file from a previous version or another product. Done when the app refuses it in one clear sentence, names the reason, and a check proves the refusal." No work order opened; no plan claimed. Docs only: no app code, copy, test, gate, cap, ceiling, prompt, `AGENTS.md` or `AskKim/Pedigree` change.

**Base walked:** `AskKim/A3-5` branch `freebuff/f569c04eca10332333d56a9a` at `c2e4aee48`. Keeper build `npm run build` on that tree, base `/`. `dist/build.json`: entry `assets/index-Gy0FNKsw.js`, 378,770 B (sha256 `e97b4d023d8fa44d2b156652fb3b66b130a60f9923bb041a0b5a751a46968bb8`), `appVersion 0.1.0-alpha.4`, `builtAt 2026-12-23T11:23:22.898Z`, `commit c2e4aee4`, `dev false`; PWA precache 126 entries / 4,653.38 KiB.

**Merge timing:** the walk ran **before the merge**, on `c2e4aee48` before this page and its docs rows were committed and landed through the Merge Train.

**Work order OLD-FILE-WORDS-1:** landed in merge `21d8b30a9` on `origin/main` (staging plan `workorder-old-file-words.yaml`); the 2A and Local Backups restore rows below name the new words.

**Browser and server:** the chat's cloud preview browser (Chromium, Chrome 158 user agent), viewport 1024 × 659, through the chat preview host `https://pv-f569c04eca10-agent37-03d3acad-8497-4f7c-aa37-e67bf4b8a127.freebuff.site/`; `python3 -m http.server 3000 --bind 0.0.0.0 --directory dist` served `dist/`. Not a phone, installed PWA, Firefox, Safari or WebView.

**Workspace:** fresh profile, `Shape 24 Farm`, Rabbit, empty start (`Add your first animal` → `Finish setup`), 0 animals / 0 breedings.

**Sample files kept (small, beside this page):** `docs/agent/state/shape-24-old-file-2026-12-23/old-schema-v1-backup.json.sample` (372 B, sha256 `373527ec03a47d85…`; walked as `old-schema-v1-backup.json`, kept with a `.sample` suffix so `verify:landing-tree` does not refuse it as an exported backup; `format: pedigree-backup`, `package: Pedigree`, `version: 1`, `_schemaVersion: 1`, one animal) and `docs/agent/state/shape-24-old-file-2026-12-23/other-product-export.json` (265 B, sha256 `8fcf55be37411e3b…`; `format: other-product-export-v1`, `product: BarnLedger`, `flock`, `feedPlans`, no app fields).

## PART 1 — FOR HUMANS

**Short answer: the Import / Export backup doors refuse both files in one clear sentence and name the reason. The other doors do not: the Local Backups `Restore` and Offloaded animals `Restore to Active` paths show a generic failure, and 2B Import from a file accepts the old-schema backup as an external JSON pedigree. Shape 24 is NOT MET on those doors.**

### What each door showed

| Door | `old-schema-v1-backup.json` | `other-product-export.json` | Verdict |
| --- | --- | --- | --- |
| Import / Export → 2A `Merge (.JSON / .ZIP)` | `"old-schema-v1-backup.json" was written by an older version of the app (schema v1), and this build cannot open it as a backup. If it holds an animal list or an ancestor list, Import from a file in 2B can read it. Nothing in your records were changed.` Refused, no preview, 0 animals. | `"other-product-export.json" is not a backup file from this app: its format tag is not one this app writes. Choose a .JSON, .ZIP or .SQLITE backup. Nothing in your records were changed.` Refused, no preview, 0 animals. | **Clear sentence, names reason and the 2B route. Landed in merge `21d8b30a9`.** |
| Import / Export → 2A `Restore / Replace (.JSON / .ZIP)` | Same older-version sentence (cannot open as backup; Import from a file in 2B; nothing changed). Refused, no preview. | Same format-tag sentence. Refused, no preview. | **Clear sentence, names reason and the 2B route. Landed in merge `21d8b30a9`.** |
| Import / Export → 2A `Replace Workspace (.SQLITE)` (fed the `.json` files; the app judges by contents) | Same older-version sentence (cannot open as backup; Import from a file in 2B; nothing changed). Refused. | Same format-tag sentence. Refused. | **Clear sentence, names reason and the 2B route. Landed in merge `21d8b30a9`.** |
| Import / Export → 2A `Import Herd (.CSV)` | `"old-schema-v1-backup.json" belongs in section 2B below if it is the 15-column starter template or another program's spreadsheet. Import Herd (.CSV) in 2A takes only the 41-column Herd export this app writes in 01 · System Backup. Nothing in your records were changed.` Refused. | Same sentence for `other-product-export.json`. Refused. | **Clear redirect; CSV door only.** |
| Import / Export → 2B `Import from a file` | **Accepted as an external JSON pedigree.** Preview opens with `Animals & Ancestors 1`, `Species in this file: Rabbit`, `Merge 1 Animal Into This App` enabled; no refusal. | Warning `JSON file "other-product-export.json" contained no recognizable animal or pedigree objects. Use keys like name and earTag.`; `Merge 0 Animals Into This App` disabled; no animal added. It also shows `New Custom Livestock Species Detected (1)` / `"Goat" isn't in your configured species yet.` | **Old backup NOT refused (defect `OLD-FILE-9`). Foreign warning is clear; spurious Goat species shown.** |
| Import / Export → Local Backups list `Restore` → `Confirm Restore` (file placed in `/backups`, as a previous build could leave it) | Row: `Manual Backup Copy · 5/1/2024, 8:00:00 AM · Local backup · v1 · 1 animal · 0 photos · 280 B`. Confirm replaces notice shown. After confirm: `Could not restore this Backup Copy: it was written by an older version (schema v1). If it holds an animal list, Import from a file in 2B can read it. Nothing was saved.` Records stayed 0 animals; 2 Backup Copies before and after. | Row: `Manual Backup Copy · 12/23/2026, 6:30:48 AM · Local backup · v6 · 0 animals · 0 photos · 177 B`. Same three generic failure lines. | **Clear version reason (defect `OLD-FILE-10` fixed); other failures keep the generic line. Landed in merge `21d8b30a9`.** |
| Import / Export → `Offloaded animals` → `Restore to Active` (old cold-store bundle, schema v2, placed in `/cold`) | List: `Rabbit · 1 animal` / `Offloaded 5/1/2024, 8:00:00 AM · 0 photos · 0 care logs · 573 B`; press `Restore to Active` → `Could not restore the archived herd. Check device storage, then try again.` Records unchanged; bundle stays listed. | No file picker exists there; no keeper way to put a foreign file in this list. | **Generic error, no reason (defect `OLD-FILE-11`).** |
| Any drop target | No backup-file drop target exists in the browser keeper build. A synthetic file drop on the Import / Export main area showed no message and kept `/import-export/`. | Same. | **No door.** |

### Defects

| Defect | Exact words on screen | Screen | Produced at | Missing check |
| --- | --- | --- | --- | --- |
| **`OLD-FILE-9`** — 2B accepts an old-schema app backup as an external JSON pedigree | `Animals & Ancestors 1`, `Species in this file: Rabbit`, `Merge 1 Animal Into This App` (enabled); no refusal sentence | Import / Export → 2B `Import from a file` preview | `src/domain/importers/csvPedigreeImporter.ts:184-196` reads `parsed.animals` and ingests each row; external preview renders counts and the enabled merge button (`src/components/external-importer/ImportCommitSection.tsx:138`) | No check feeds an app backup to 2B and expects a refusal. Existing `src/domain/__tests__/schemaStampGuard.test.ts` and native-door render tests cover 2A only. |
| **`OLD-FILE-10`** — Local Backups restore hides the reader's refusal reason — **FIXED in merge `21d8b30a9`** | `Could not restore this Backup Copy: it was written by an older version (schema v1). If it holds an animal list, Import from a file in 2B can read it. Nothing was saved.` (other failures keep `Could not restore this Backup Copy. Try again, or pick another backup.`) | Import / Export → Local Backups list `Restore` → `Confirm Restore` | `src/components/UnifiedBackupVaultPanel.tsx:116-129` (`handleRestoreOpfs` checks the older-version error, names the schema version, and falls back to the generic line); the older-version error still comes from `src/domain/backupVault.ts:496` → `src/domain/models/helpers.ts:1300` | Focused check `src/components/__tests__/componentsModalBacklogResiduals.test.tsx` (`names the older-version reason for an old Local Backups restore and keeps the generic line for other failures`) pins both sentences. |
| **`OLD-FILE-11`** — Offloaded animals `Restore to Active` hides the schema reason | `Could not restore the archived herd. Check device storage, then try again.` | Import / Export → Offloaded animals → `Restore to Active` | `src/components/ColdStoreModal.tsx:103-113` (`handleRestore` catches every error and sets the fixed line at `:112`); the real older-version error comes from `src/domain/backupVaultMerge.ts:485` → `src/domain/models/helpers.ts:1300` | No check asserts an old-schema cold-store bundle's `Restore to Active` refusal words. `src/components/__tests__/tierARecoveryAndEditor.render.test.tsx:683` pins only the generic sentence. |

### Refusals that are already clear, with the check that proves them

- **Older-schema backup at 2A backup doors:** `"…" was written by an older version of the app (schema v1), and this build cannot open it as a backup. If it holds an animal list or an ancestor list, Import from a file in 2B can read it. Nothing in your records were changed.` Proven by `src/domain/__tests__/schemaStampGuard.test.ts` (`refuses a v1 JSON backup in one sentence that names the reason`), `src/components/__tests__/importExportHubBackupRestore.render.test.tsx:806` (`names the older-version reason when a backup is too old to open`) and `src/components/__tests__/componentsBindingBacklogResiduals.test.tsx:2107`.
- **Foreign-product file at 2A backup doors:** `"…" is not a backup file from this app: its format tag is not one this app writes. Choose a .JSON, .ZIP or .SQLITE backup. Nothing in your records were changed.` Proven by `src/domain/__tests__/schemaStampGuard.test.ts:153-178` (real `parseWorkspaceBackupJson` on a foreign JSON in direct and ZIP form) and `src/components/__tests__/importRestorePlainSentences.test.tsx:180` (real `parseWorkspaceBackupHeader` + `describeUnreadableBackup`). Source: `src/domain/workspaceBackupParsing.ts:163`, `src/components/hub/backupSentences.ts:99`.

**Done-when verdict: NOT MET.** The 2A backup doors and the Local Backups restore refuse an old-version file with the version reason, and 2A points to the 2B route, but the `Restore to Active` door still shows a generic failure instead of the reason, and 2B accepts the old-schema backup.

## PART 2 — FOR AI / DEVELOPERS

### Sample files

| File | Bytes | SHA-256 | Look |
| --- | ---: | --- | --- |
| `docs/agent/state/shape-24-old-file-2026-12-23/old-schema-v1-backup.json.sample` (walked as `old-schema-v1-backup.json`) | 372 | `373527ec03a47d8511ede28b0b7de596bdf2cbbdf35145f8d734f3c0f6054a06` | `format: pedigree-backup`, `package: Pedigree`, `version: 1`, `_schemaVersion: 1`, one animal `Old Version Doe` (`OLD-1`), `settings.workspaceName: Old Farm Backup` |
| `docs/agent/state/shape-24-old-file-2026-12-23/other-product-export.json` | 265 | `8fcf55be37411e3bad237d1596ec64a256aef792daeb89d8b8e6cb32df6c83c2` | `format: other-product-export-v1`, `product: BarnLedger`, `version: 3`, `flock`, `feedPlans` (no `animals` or `settings`) |

### Door setup details

- 2A doors use five file inputs in `ImportExportHubBackupRestore` order: `[0]` Merge, `[1]` Restore / Replace, `[2]` Replace Workspace (.SQLITE), `[3]` Import Herd (.CSV), `[4]` 2B Import from a file. Content sniffing means `.json` files set on the SQLITE input still reach the JSON reader with the 2A refusal sentence.
- Local Backups and Offloaded animals have no file input. To reach the stored-backup refusal paths, the sample files were written into the browser's OPFS `/backups` (with `vault-index.json` removed so self-heal rebuilt the list) and an old v2 `cold-store-bundle.json` ZIP plus `cold-index.json` was written into `/cold`. The list then showed the old backup as `Local backup · v1 · 1 animal` and the cold bundle as `Rabbit · 1 animal`. This simulates a backup left by a previous build; no app code was changed.
- Drop target: `src` search found no backup-file `onDrop`/`dragover` handler in the browser keeper build. The only drop handlers are `AnimalPhotoGallery.tsx:485-494` (images), `HomeSpeciesScreen.tsx:599-615` and `SpeciesHubBlocks.tsx:451-466` (card reorder). A `DragEvent` `dragenter`/`dragover`/`drop` with a JSON `File` on `main` at `/import-export/` produced no alert and no navigation.
- The wiped-storage recovery door was not walked in this run; `src/components/WipedStorageRecoveryModal.tsx:285,307` calls the same `describeUnreadableBackup` used by 2A.

### Code path anchors

- Older-schema reader guard: `src/domain/workspaceBackupParsing.ts:172` → `src/domain/models/helpers.ts:1293-1300` (`assertSchemaNotFromBefore`, reads v3 and up).
- Foreign format tag guard: `src/domain/workspaceBackupParsing.ts:156-164` (`This backup file has a format this app does not read as a backup, so nothing was imported.`).
- Keeper refusal sentences: `src/components/hub/backupSentences.ts:30-38` (older) and `:96-100` (foreign); hub calls at `src/components/hub/useHubBackupActions.ts:640,810`; recovery modal at `src/components/WipedStorageRecoveryModal.tsx:285,307`.
- Local Backups restore: `src/components/UnifiedBackupVaultPanel.tsx:116-124` (OPFS Backup Copy), `:130-138` (rolling); underlying restore `src/hooks/workspaceStore/useOpfsVaultActions.ts:188-215` → `restoreOrchestrator.ts:191` → `useWorkspaceStore.ts:403`; old-schema throw `src/domain/backupVault.ts:496`.
- Offloaded animals `Restore to Active`: `src/components/ColdStoreModal.tsx:103-113`; old-schema throw `src/domain/backupVaultMerge.ts:485`.
- 2B JSON ingest: `src/domain/importers/csvPedigreeImporter.ts:184-196` reads `parsed.animals`; warning at `:207`; new species card `src/components/external-importer/ImportReviewSection.tsx:172`; merge button `src/components/external-importer/ImportCommitSection.tsx:138`.

### Limits

- One desktop cloud browser (Chromium 158, Chrome 158 user agent) at 1024 × 659, one profile; no phone width (390), installed PWA, Firefox, Safari or Android WebView.
- Stored-list cases used OPFS fixtures written in the page; a keeper cannot add those files through a file picker, but a previous build's `/backups` or `/cold` entry would appear the same way.
- The wiped-storage recovery door was not walked.
- No screenshots were taken by the walk; it changed no test, app code, copy, gate, cap, ceiling or deploy file. Work order OLD-FILE-WORDS-1 later changed the 2A and restore sentences and added one focused test in `componentsModalBacklogResiduals.test.tsx`, landed in merge `21d8b30a9`.
