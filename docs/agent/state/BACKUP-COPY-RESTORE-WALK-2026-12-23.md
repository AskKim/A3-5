SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Backup Copy restore browser walk (BACKUP-COPY-RESTORE-WALK-1) (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23
**Job:** `BACKUP-COPY-RESTORE-WALK-1` (read-only look job; changes no app code, no test, no keeper wording, no gate, cap, ceiling, deploy file or staging file).
**Base:** `AskKim/A3-5` `origin/main` `66e4eb7ee674bcb1cf6e9ead288500a3e52155c5`; walk branch `backup-copy-restore-walk-1`.
**Keeper build walked:** `npm run build` on `66e4eb7ee`; base `/`; `dist/build.json` → entry `assets/index-B0oyrdm5.js`, 378,608 B (369.73 KiB), sha256 `7d39f8630a29effa2a5f37ec80c0243e6fd8f65741f1318c627ea1db532770b3`, `builtAt` `2026-12-23T16:56:49.915Z`, `commit` `66e4eb7e`, `appVersion` `0.1.0-alpha.4`, `dev` false; PWA precache 124 entries / 4,649.29 KiB. **The walk ran on the pre-merge tree from `66e4eb7ee`, before this docs landing.**
**Browser and server:** Playwright 1.65.2 headless Chromium build 1255, fresh browser context, `serviceWorkers: 'block'`, 1280 × 900, loopback static server on `127.0.0.1:38795` serving `dist/`. One desktop width only. **0 console errors, 0 page errors.**
**Screenshot folder:** `docs/agent/state/backup-copy-restore-walk-2026-12-23/` — **12 PNG files**, every one shown on this page.

## PART 1 — FOR HUMANS

### Result in one line

**PASS — verdict MET.** On the keeper build of main `66e4eb7ee`, a fresh Rabbit workspace with 4 animals, 4 photos and 3 seeded tasks (plus the app's own `Tidy app data` chore, 4 tasks total) saved a Backup Copy, was wiped through Settings `Start over`, and came back through `Open Backup Copy from Device` with **0 field differences** in every animal, photo and task. The one-byte-changed copy was refused in one plain sentence with an empty change to the records, and 2A's refusal named `Open Backup Copy from Device`, which is where the words say. **No defect found; no fix row left.**

### What was seeded

Fresh empty Rabbit workspace `Backup Restore Walk Farm`; no sample data. Optional show/feed record was not added because this was a fresh empty workspace, not the sample workspace.

| Kind | Seeded records |
| --- | --- |
| Animals (4) | `Backup Walk Atlas` `BW-101` Male · `Backup Walk Briar` `BW-102` Female · `Backup Walk Clover` `BW-103` Female · `Backup Walk Dune` `BW-104` Male; all Rabbit, Active, no breed set |
| Photos (4) | One primary photo per animal, `walk-animal-1.png` … `walk-animal-4.png` → stored WebP 320 × 240, 702 / 696 / 705 / 699 B (original 779 / 780 / 780 / 780 B). Each row carries both `thumbnail_data_url` and `data_url` |
| Keeper tasks (3) | `Walk task trim Atlas nails` due 2026-12-24 linked to Atlas · `Walk task weigh Clover` due 2026-12-30 linked to Clover · `Walk task check Dune` due 2026-12-31 linked to Dune; all open, Care, Normal |
| App task (1) | `Tidy app data` due 2027-04-23, added by the app when Import/Export opened; not a keeper record, but it was saved in the Backup Copy and compared too |

Baseline SQLite was 327,680 B, sha256 `0ea2ae0e631129b6c7d7f6893a8350d0b3a87fe8bd8033dd566d03385c7b703b`: 4 animals, 4 photos, 4 tasks, 1 species profile, 1 settings row, 18 zero-row tables.

### Steps in the walk

| Step | What was done through the screens | What the keeper saw |
| --- | --- | --- |
| 1. Seed | Added 4 rabbits and 4 photos through the Herd / Add Rabbit screens; added 3 tasks through Tasks; then opened Import/Export to reach Local Backups | Herd `Active (4)` with all 4 names; Tasks `3 open · 0 done` for the 3 seeded tasks; after adding the photos the screen summary read `4 animals · 1 species · 4 tasks` and `4 photos · 2.7 KB` |
| 2. Save Backup Copy | Settings → Import/Export → `Local Backups` → `Save Local Backup Now` (the Local Backups button; the Herd banner button is `Save a backup`), then downloaded the `.vault.zip` | Status `Saved Backup Copy (4 animals, 4 photos · 3.7 KB).`; file `manual-vault-202612231709244-b3278f.vault.zip`, **3,810 B**, sha256 `6285a3aaaaf6e710381806afc07d1e45fd1453559b3047adae84f1724352f664`. ZIP has one entry `vault-backup.json` (17,183 B), envelope `pedigree-vault-backup`, version 5, `_schemaVersion` 6, kind `manual`, with 4 animals, 4 photos and 4 tasks. Local Backups heading went `(4)` → `(5)` |
| 3. Wipe | Settings → `Start over: erase everything in this browser` → typed `erase everything` → `Erase everything, permanently` | App reset to Getting Started `STEP 1 OF 3`, empty workspace, OPFS `/backups` gone (`NotFoundError`). After onboarding back in (`Import my records`) and opening Import/Export: `Local Backups (1)` with one new empty `Monthly Backup Copy` (1.8 KB) created after the reset. **No pre-wipe Backup Copy survived in the panel** |
| 4. Restore | `Open Backup Copy from Device` → picked the downloaded file → row showed `Manual Backup Copy` (`Local backup · v6 · 4 animals · 4 photos · 3.7 KB · Manual Backup Copy saved`) → `Confirm Restore` | Status `Restored 4 animals (4 active, 0 archived) & 4 photos from local backup.`; Local Backups `(3)`: the restored manual copy, the empty monthly copy, and one rolling fallback. OPFS `/backups` held only the manual zip, the monthly zip and `vault-index.json` — no pre-reset copy was saved because the wiped workspace had no keeper records. Herd `Active (4)` showed all 4 names |
| 5. One-byte-changed file | Copied the same `.vault.zip`, changed one byte inside `vault-backup.json` (`Backup Walk Atlas` → `Backup Walk Btlas`, same length; changed byte at offset 2,997 of the 17,183 B JSON), rezipped as `manual-vault-one-byte-changed.vault.zip` (3,738 B, sha256 `04b773a02a7bad502958659e49333ba522ecc4db0b75933be9f4b7b833960a59`), picked through the same `Open Backup Copy from Device` control | Exact sentence: `"manual-vault-one-byte-changed.vault.zip" is not a whole Backup Copy from this app, so it was not opened and nothing in your records were changed.` Local Backups stayed `(3)`, OPFS files stayed unchanged, and the SQLite file stayed byte-identical (sha256 `4035b91ed92544291db39c8b92abb1449909a2dc849428e2777560b80650ad1b`) |
| 6. 2A check | Sent the original `manual-vault-202612231709244-b3278f.vault.zip` to 2A `Restore / Replace` in Import/Export | Exact sentence: `"manual-vault-202612231709244-b3278f.vault.zip" is a local backup. Restore it from Local Backups in Import/Export by choosing Open Backup Copy from Device, not from this file picker. Nothing in your records were changed.` The sentence names `Open Backup Copy from Device`; that control was visible in Local Backups. SQLite and OPFS stayed unchanged |

### Field-by-field comparison after restore

SQLite before wipe and after restore were compared row-by-row by primary key across every column in all 23 tables with Python `sqlite3`.

| Table / record group | Before | After | Field differences |
| --- | --- | --- | --- |
| `animals` (4 rows, 49 columns each) | 4 | 4 | **0** — every field of Atlas, Briar, Clover and Dune identical, including ids, names, tattoos, sex, status, species, timestamps |
| `animal_photos` (4 rows, 16 columns each) | 4 | 4 | **0** — every field identical, including `data_url`, `thumbnail_data_url`, names, sizes, dimensions, animal link, timestamps |
| `workspace_tasks` (4 rows, 13 columns each) | 4 | 4 | **0** — the 3 seeded keeper tasks and the app `Tidy app data` chore all identical by id, title, due date, completed flag, linked animal and timestamps |
| `species_profiles` | 1 | 1 | 0 |
| 18 zero-row tables (`breedings`, `care_logs`, `shows`, etc.) | 0 | 0 | 0 |
| `workspace_settings` (not a keeper record) | 1 | 1 | 2 metadata fields differ: `extra_settings_json` (before: `lastBackupMeta` and `backupReminderSnoozedUntilMs`; after: `lastRestoreMeta` with `restoredAtIso: 2026-12-23T17:09:32.961Z`) and `updated_at` (2026-12-23T17:09:13.147Z). All other fields identical |

**Requested records: 0 differences by field name across 4 animals, 4 photos and 3 seeded tasks (4 tasks including the Tidy chore).** The only database difference anywhere is the expected settings metadata that records when the restore happened.

### Refusal left the records alone

- Before refusal SQLite sha256 `4035b91ed92544291db39c8b92abb1449909a2dc849428e2777560b80650ad1b`; after refusal the same, byte-identical 327,680 B file.
- Animals, photos and tasks identical before and after; `workspace_settings` identical; all 23 tables identical.
- OPFS `/backups` unchanged: `manual-vault-202612231709244-b3278f.vault.zip` 3,810 B, `monthly-2026-12-202612231709310-1968d7.vault.zip` 1,813 B, `vault-index.json` 1,186 B.
- Local Backups heading stayed `(3)`.
- 2A refusal also left SQLite byte-identical (`4035b91e…`) and OPFS unchanged.

### Keeper-facing point: 2A refusal names the control

- The 2A sentence names **`Open Backup Copy from Device`** and says it is in `Local Backups` in Import/Export. The control is in Local Backups in the same Import/Export screen, next to the hint `Opens a downloaded Backup Copy (.zip) from this device. It checks the whole file before anything is saved.` **Match: yes.**
- A keeper following the sentence lands on the control that does the restore (the same control used in step 4).

### Screenshots (all 12 PNG in `docs/agent/state/backup-copy-restore-walk-2026-12-23/`)

**Seeded workspace, Backup Copy and wipe**

![Seeded herd: 4 rabbits, Active (4)](./backup-copy-restore-walk-2026-12-23/01-seeded-herd.png)
![Seeded tasks: 3 open keeper tasks plus the app Tidy chore](backup-copy-restore-walk-2026-12-23/02-seeded-tasks.png)
![Local Backups after Save Local Backup Now and download](./backup-copy-restore-walk-2026-12-23/03-local-backups-saved.png)
![After Start over: empty Getting Started step 1 of 3](./backup-copy-restore-walk-2026-12-23/04-after-wipe-getting-started.png)
![After wipe Local Backups shows 1 fresh empty Monthly Backup Copy](./backup-copy-restore-walk-2026-12-23/05-after-wipe-local-backups.png)

**Open Backup Copy from Device and restore**

![Open Backup Copy from Device control and hint](./backup-copy-restore-walk-2026-12-23/06-open-control.png)
![Confirm Restore row for the opened Manual Backup Copy](./backup-copy-restore-walk-2026-12-23/07-confirm-restore.png)
![After restore: Local Backups (3) with the manual copy and rolling fallback](./backup-copy-restore-walk-2026-12-23/08-restored-local-backups.png)
![After restore: Herd Active (4) with all 4 names](./backup-copy-restore-walk-2026-12-23/09-restored-herd.png)
![After restore: Tasks with 4 open tasks including the 3 seeded tasks and Tidy](./backup-copy-restore-walk-2026-12-23/10-restored-tasks.png)

**Refusals**

![One-byte-changed .vault.zip refused in one plain sentence](./backup-copy-restore-walk-2026-12-23/11-bad-file-refusal.png)
![2A Restore / Replace refusal names Open Backup Copy from Device](./backup-copy-restore-walk-2026-12-23/12-2a-refusal.png)

### Not seen

- Only 1280 × 900 was walked; no 390 phone width, touch targets, focus-order or visual-design audit was part of this order.
- The OS-native file picker was not driven; Playwright set the hidden `Downloaded Backup Copy file` input directly, as on the earlier walks of this screen.
- No show or feed record was seeded (optional; fresh workspace, not sample data).
- No test or gate was run for this walk; `npm run build` passed and the browser walk ran on that build.

## PART 2 — FOR AI / DEVELOPERS

- **Scope:** docs only for this walk: this page, its 12 screenshots under `docs/agent/state/backup-copy-restore-walk-2026-12-23/`, the verdict update in `BACKUP-COPY-RESTORE-1-2026-12-23.md`, the three docs index entries, and one chats wire entry. No app code, test, keeper wording, gate, cap, ceiling, deploy file, prompt, `AGENTS.md` or `AskKim/Pedigree` change; no work order and no staging file change.
- **Build proof:** `npm run build` on `66e4eb7ee` produced `assets/index-B0oyrdm5.js` 378,608 B, sha256 `7d39f8630a29effa2a5f37ec80c0243e6fd8f65741f1318c627ea1db532770b3`, `builtAt` `2026-12-23T16:56:49.915Z`, `commit` `66e4eb7e`, `appVersion` `0.1.0-alpha.4`, `dev` false, precache 124 entries / 4,649.29 KiB. Walk ran on the pre-merge tree before this docs landing.
- **Method:** Playwright headless Chromium build 1255, 1280 × 900, fresh context, `serviceWorkers: 'block'`, static loopback server on `dist/`; seeded through app screens only; downloaded the Backup Copy through the browser download event; wiped through Settings `Start over`; restored through Local Backups → `Open Backup Copy from Device` → `Confirm Restore`; copied the SQLite bytes from OPFS `/db/pedigree_master.sqlite` at baseline, after restore, before refusal, after refusal and after 2A; compared all 23 tables in Python `sqlite3` by primary key and every column. Read OPFS `/backups` listing at the same points. Built the changed copy outside the app with Python `zipfile`: changed one byte in `vault-backup.json` (`A` → `B` at offset 2,997) and rezipped with the same entry name.
- **Anchors for the checked behaviour:** device-file input and button `src/components/UnifiedBackupVaultPanel.tsx:407-431` (`aria-label="Downloaded Backup Copy file"`, `accept=".zip,application/zip"` at `:411`, hint and `Open Backup Copy from Device` at `:419-431`); import action `src/hooks/workspaceStore/importDownloadedBackupCopy.ts:20`; ZIP envelope and checksum verification `src/domain/backupVault.ts:432`; OPFS write under `/backups` and `vault-index.json` `src/storage/opfsNamespaceAndCanary.ts:601`; 2A refusal sentence `src/components/hub/backupSentences.ts:131`; restore metadata write is the source of the `extra_settings_json` / `updated_at` settings difference (`workspace_settings`).
- **DB facts:** baseline `0ea2ae0e631129b6…` (327,680 B), after restore/refusal/2A `4035b91ed9254429…` (327,680 B). `animals` 4 rows × 49 columns, `animal_photos` 4 rows × 16 columns (including full data URLs), `workspace_tasks` 4 rows × 13 columns all equal; `species_profiles` 1/1 equal; 18 zero-row tables equal; only `workspace_settings.extra_settings_json` and `workspace_settings.updated_at` changed (lastBackupMeta + backupReminderSnoozedUntilMs → lastRestoreMeta; restoredAtIso `2026-12-23T17:09:32.961Z`). Backup envelope `pedigree-vault-backup` version 5, `_schemaVersion` 6, kind `manual`, 4 animals / 4 photos / 4 tasks, checksum `a4b381c25923c667c49e48215c777763bb72dfee79451b23f9a06251def7a943`.
- **Defects / fix rows:** none found; verdict MET. No fix row left.
- **Limits:** one width (1280 × 900); hidden file input set directly instead of OS picker; fresh empty workspace, so no optional show/feed record; tests and gates not run. Screenshots are all 12 walk states, not a design audit.
