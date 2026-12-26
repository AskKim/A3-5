SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 37 — deliberately corrupted backup (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Job:** idle work shape 37 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "A deliberately corrupted backup: one byte cut, then the tail cut. Done when both are refused cleanly and nothing is half imported." Look only: no app code, no test, no gate, no prompt, no workflow file, no `AGENTS.md`.

**Base and build stamp:** `AskKim/A3-5` `origin/main` **`6656e1c2`**, keeper build from `npm run build` at **`builtAt` `2026-12-26T15:21:38.762Z`**, entry **`assets/index-BORYy2Ww.js`**, `appVersion` `0.1.0-alpha.4`, `commit` `6656e1c2`, `dev: false`. Served from `dist/` on port 3002, walked in the Cloud browser **Chrome 158** at **1024 × 659** (DPR 1).

## PART 1 — FOR HUMANS

### Seeded workspace and untouched backup

Fresh empty Rabbit workspace, seeded through the app screens:

- **Animals by herd state:** 3 active (Atlas `A-1` Buck, Maple `M-1` Doe, Willow `W-1` Doe), 0 archived.
- **Breeding records:** 1 (Maple × Atlas, Bred Dec 1, 2026; this also scheduled 6 tasks).
- **Care log rows:** 1 (Maple, `Well check`, Health / Vet, Dec 20, 2026).
- **Photos:** 2 (both on Maple, 3.1 KB stored).
- **Tasks:** 6 (scheduled by the breeding record).

One **`Timestamped Full Backup (.JSON)`** was downloaded from Import/Export: `pedigree-full-backup-2026-12-26-103029.json`, **23,195 bytes**. An untouched copy was kept as `/tmp/shape37/good.json`. Parsed counts in the untouched backup: 3 animals (all `Active`), 1 breeding, 1 care log row, 2 photos, 6 tasks. The file carries its own `_backupByteLength` and `_backupSha256` check.

The middle byte (offset **11,597** of 23,195) sits inside photo base64 data (`…tIMUAA2QD6AAla5pE4OLjzEkODA9mI…`), byte `p` (`0x70`).

### Results

Every case was tried through **Import/Export → 2A → `Restore / Replace (.JSON / .ZIP)`** with the file picker. No case showed a `Backup check` preview, no case wrote to the workspace, and the app kept working after each refusal (Herd showed Active 3 / Archived 0, Maple showed 2 photos and 1 care log row, Import/Export showed 3 animals · 1 breeding · 6 tasks · 2 photos).

| Case | What was changed in the copy | Words the app showed | Named a reason? | Counts before → after (animals active/archived · breedings · care log · photos · tasks) | Verdict | Defect id |
| --- | --- | --- | --- | --- | --- | --- |
| A — one byte cut | Deleted the single byte at offset 11,597 (`p`, inside photo base64); 23,195 → 23,194 bytes | `This backup was not restored: its contents do not match the check saved with it, so the file is damaged. Nothing in your records was changed. Try another backup.` | Yes — contents do not match the saved check; file is damaged | 3/0 · 1 · 1 · 2 · 6 → 3/0 · 1 · 1 · 2 · 6 | PASS — refused cleanly, nothing written | none |
| B — tail cut | Dropped the last 300 bytes; 23,195 → 22,895 bytes | `"case-b-tail-cut.json" is only half a backup: it starts like one and stops partway. Nothing in your records was changed. Try that file again, or pick another backup.` | Yes — half a backup; starts like one and stops partway | 3/0 · 1 · 1 · 2 · 6 → 3/0 · 1 · 1 · 2 · 6 | PASS — refused cleanly, nothing written | none |
| C — one wrong byte | Replaced byte 11,597 (`p`, `0x70`) with `A` (`0x41`) in photo base64; still 23,195 bytes | `This backup was not restored: its contents do not match the check saved with it, so the file is damaged. Nothing in your records was changed. Try another backup.` | Yes — contents do not match the saved check; file is damaged | 3/0 · 1 · 1 · 2 · 6 → 3/0 · 1 · 1 · 2 · 6 | PASS — refused cleanly, nothing written | none |

**Count line: 3 corrupted copies tried (1-byte cut, tail cut, 1 wrong byte), 3 refused with a plain reason, 0 half imported, 0 counts changed, 0 defects.**

### What is fine

- Both the cut-byte case and the wrong-byte case hit the backup's own integrity check and give the same plain damaged-file sentence. The tail cut gives the half-a-backup sentence.
- No parser message, stack or code reached the screen; each sentence names a reason and says nothing in the records was changed.
- No `Backup check` preview or `Confirm & Replace App Data` button appeared for any corrupted copy.
- The workspace kept its 3 active animals, 1 breeding, 1 care log row, 2 photos and 6 tasks after every case, and the app stayed usable.

**Limits:** only the `.JSON` full backup and the `Restore / Replace` door were tried; `.ZIP` and `.SQLITE` backups and the `Merge (.JSON / .ZIP)` door were not part of this job. Walked at 1024 × 659 only.

## PART 2 — FOR AI / DEVELOPERS

**Method.** Seeded through the app: Getting Started → Rabbit → `Add your first animal` → Finish setup; added Atlas (`A-1`, Buck), Maple (`M-1`, Doe, 2 staged photos) and Willow (`W-1`, Doe) from Herd → Add Rabbit; logged one breeding (Atlas × Maple, 2026-12-01) in Breeding Record; added one `Well check` (Health / Vet, 2026-12-20) from Maple's `Log weight or care`. Downloaded one `Timestamped Full Backup (.JSON)` from Import/Export and kept `/tmp/shape37/good.json` untouched. Built three copies with Node: Case A removed byte 11,597; Case B dropped the last 300 bytes; Case C changed byte 11,597 from `0x70` (`p`) to `0x41` (`A`). Each copy was uploaded through `input[aria-label="Restore backup file"]` on `/import-export/`, then the `role="alert"` text, `aria-label="Backup check"` count and page counts were read. After each case the Herd, Maple profile and Import/Export summary were re-read. No app code, test, gate, prompt, workflow, `AGENTS.md` or deploy file changed; the scratch files were removed before landing.

---

## Follow-up — `.ZIP`, `.SQLITE` and Merge door corruption walk (2026-12-26)

**Job:** repeat the three corruption cases (one middle byte cut, tail cut, one middle byte changed with the same size) for Complete Backup `.ZIP` through `Restore / Replace`, raw `.SQLITE` through `Replace Workspace`, and the full `.JSON` backup through `Merge (.JSON / .ZIP)`. Stop and fix only if a case silently accepts a corrupt file.

**Base and build stamps walked:**

- Work started from `AskKim/A3-5` `origin/main` merge **`1bd0f0db6`**; first walk ran on `origin/main` **`9e00dcc0`**, keeper build from `npm run build` with entry **`assets/index-tvWc1-UP.js`**, `builtAt` **`2026-12-26T16:16:02.081Z`**, `appVersion` `0.1.0-alpha.4`, `commit` `9e00dcc0`, `dev: false`.
- First walk found **one silent accept**: `sqlite-flip.sqlite` showed a `Backup check` preview with no refusal (see below). The walk stopped there and only that defect was fixed.
- Fix commit **`4c4704f95`**. The second walk ran on build entry **`assets/index-CXj7rUwU.js`**, `builtAt` **`2026-12-26T16:35:59.337Z`**, `appVersion` `0.1.0-alpha.4`, `commit` `4c4704f9`, `dev: false`.
- Both walks served `dist/` on port 3012 and ran in Playwright Chromium (headless shell) at **1024 × 659**.

### Seeded workspace and untouched backups

The same small seeded Rabbit workspace was used: **3 active animals, 0 archived; 1 breeding; 1 care log row; 2 photos; 6 tasks; 0 shows**. Backups downloaded from the fixed build before corrupting them: `good.zip` **7,062 bytes**, `good.json` **17,945 bytes**, `good.sqlite` **323,672 bytes** (a 323,584-byte SQLite database plus the 88-byte seal trailer). The middle byte for each format is `Math.floor(fileLength / 2)`. The browser database was **323,584 bytes** with SHA-256 **`de083846a0bf9b8e42551e69af61513d26f89cd9270e93a2beb44b4e31bd9c88`** before and after every case.

### First walk (before the fix)

- `.ZIP` through `Restore / Replace`: cut, tail cut and swapped byte (`zip-cut.zip` 6,958 B, `zip-tail.zip` 6,659 B, `zip-flip.zip` 6,959 B) were all refused with `"<file>" could not be opened as a backup archive. Check that it is a complete .ZIP backup, or pick another backup. Nothing in your records was changed.` No preview; nothing written.
- `.SQLITE` through `Replace Workspace`: `sqlite-cut.sqlite` (323,583 B) was refused with `"sqlite-cut.sqlite" is cut short: its header names 323584 bytes and the file holds 323583. Pick the complete backup file. Nothing in your records was changed.`; `sqlite-tail.sqlite` (323,284 B) was refused with the same sentence naming `323284`. **`sqlite-flip.sqlite` (323,584 B, middle byte offset 161,792, `0x00` → `0x41` in empty index page 40) showed no alert and opened a `Backup check` preview (`Animals 3 (3 active / 0 archived), Photos 2 · 1.1 KB, Breedings/Tasks 1 / 6, Shows No shows`).** That is a silent accept of a corrupt file: defect **`SQLITE-FLIP-ACCEPTED-1`**. The preview was cancelled and nothing was written.
- `.JSON` through `Merge (.JSON / .ZIP)`: cut, tail cut and swapped byte were all refused with `"<file>" is only half a backup: it starts like one and stops partway. Nothing in your records was changed. Try that file again, or pick another backup.` No preview; nothing written.

### Fix for `SQLITE-FLIP-ACCEPTED-1`

SQLite has no checksum of its own, so a changed byte in an unused page still opens as a valid database. The fix mirrors the JSON backup seal:

- `src/domain/backupIntegrity.ts`: add a fixed 88-byte trailer (`PEDIGREE-SQLITE-SEAL-v1:` plus 64 lowercase hex characters of SHA-256 over the SQLite pages named by the header), with seal, check and strip helpers and a mismatch error message.
- `src/storage/webSqliteAdapter.ts`: `exportRawSqliteBytes()` appends the seal; `inspectRawSqliteBytes()` and `importRawSqliteBytes()` verify it before opening SQLite (after the existing header size check) and strip it from a valid sealed copy. A mismatch throws the malformed/damaged error and writes nothing. Older unsealed SQLite backups (no trailer) still open as before.
- `src/components/hub/backupSentences.ts`: map the SQLite seal mismatch to the same plain damaged-file refusal sentence already used for the JSON seal in both `describeUnreadableBackup` and `describeFailedRestore`.
- One focused test in `src/storage/__tests__/durabilityKillPoints.test.ts`: exported sealed SQLite with one middle byte changed, same size, is rejected by `inspectRawSqliteBytes` and `importRawSqliteBytes`, and the reopened herd rows are unchanged.

Checks for the fix: `npx vitest run src/storage/__tests__/durabilityKillPoints.test.ts src/storage/__tests__/webSqliteAdapterEphemeral.test.ts src/components/__tests__/importRestorePlainSentences.test.tsx` passed (53 tests), `npx tsc --noEmit` passed, and `npm run build` passed.

### Second walk (after the fix)

Fresh backups were downloaded from the fixed build and corrupted again at each file's midpoint; each was uploaded through its door, then alerts, preview count, database hash, table counts and UI counts were read.

| Case | What was changed in the copy | Words the app showed | Named a reason? | Counts before → after (animals active/archived · breedings · care log · photos · tasks; shows) | Verdict | Defect id |
| --- | --- | --- | --- | --- | --- | --- |
| D — `.ZIP` middle byte cut | Deleted byte 3,531 (`0x02`); 7,062 → 7,061 bytes; Restore / Replace | `"zip-cut.zip" could not be opened as a backup archive. Check that it is a complete .ZIP backup, or pick another backup. Nothing in your records was changed.` | Yes — archive could not be opened; pick a complete .ZIP backup | 3/0 · 1 · 1 · 2 · 6 → 3/0 · 1 · 1 · 2 · 6; shows 0 → 0 | PASS — refused cleanly, nothing written | none |
| E — `.ZIP` tail cut | Dropped last 300 bytes; 7,062 → 6,762 bytes; Restore / Replace | `"zip-tail.zip" could not be opened as a backup archive. Check that it is a complete .ZIP backup, or pick another backup. Nothing in your records was changed.` | Yes — archive could not be opened; pick a complete .ZIP backup | 3/0 · 1 · 1 · 2 · 6 → 3/0 · 1 · 1 · 2 · 6; shows 0 → 0 | PASS — refused cleanly, nothing written | none |
| F — `.ZIP` middle byte changed | Changed byte 3,531 (`0x02` → `0x41`); still 7,062 bytes; Restore / Replace | `This backup was not restored: its contents do not match the check saved with it, so the file is damaged. Nothing in your records were changed. Try another backup.` | Yes — contents do not match the saved check; file is damaged | 3/0 · 1 · 1 · 2 · 6 → 3/0 · 1 · 1 · 2 · 6; shows 0 → 0 | PASS — refused cleanly, nothing written | none |
| G — `.SQLITE` middle byte cut | Deleted byte 161,836 (`0x00`, page 40); 323,672 → 323,671 bytes; Replace Workspace | `This backup was not restored: its contents do not match the check saved with it, so the file is damaged. Nothing in your records were changed. Try another backup.` | Yes — contents do not match the saved check; file is damaged | 3/0 · 1 · 1 · 2 · 6 → 3/0 · 1 · 1 · 2 · 6; shows 0 → 0 | PASS — refused cleanly, nothing written | none |
| H — `.SQLITE` tail cut | Dropped last 300 bytes; 323,672 → 323,372 bytes; Replace Workspace | `"sqlite-tail.sqlite" is cut short: its header names 323584 bytes and the file holds 323372. Pick the complete backup file. Nothing in your records was changed.` | Yes — cut short; header size and file size named | 3/0 · 1 · 1 · 2 · 6 → 3/0 · 1 · 1 · 2 · 6; shows 0 → 0 | PASS — refused cleanly, nothing written | none |
| I — `.SQLITE` middle byte changed | Changed byte 161,836 (`0x00` → `0x41`, page 40); still 323,672 bytes; Replace Workspace | `This backup was not restored: its contents do not match the check saved with it, so the file is damaged. Nothing in your records were changed. Try another backup.` | Yes — contents do not match the saved check; file is damaged | 3/0 · 1 · 1 · 2 · 6 → 3/0 · 1 · 1 · 2 · 6; shows 0 → 0 | **DEFECT FOUND in first walk — silently accepted; FIXED, now refused cleanly** | `SQLITE-FLIP-ACCEPTED-1` |
| J — Merge `.JSON` middle byte cut | Deleted byte 8,972 (`0x22`); 17,945 → 17,944 bytes; Merge | `"json-cut.json" is only half a backup: it starts like one and stops partway. Nothing in your records was changed. Try that file again, or pick another backup.` | Yes — half a backup; starts like one and stops partway | 3/0 · 1 · 1 · 2 · 6 → 3/0 · 1 · 1 · 2 · 6; shows 0 → 0 | PASS — refused cleanly, nothing written | none |
| K — Merge `.JSON` tail cut | Dropped last 300 bytes; 17,945 → 17,645 bytes; Merge | `"json-tail.json" is only half a backup: it starts like one and stops partway. Nothing in your records were changed. Try that file again, or pick another backup.` | Yes — half a backup; starts like one and stops partway | 3/0 · 1 · 1 · 2 · 6 → 3/0 · 1 · 1 · 2 · 6; shows 0 → 0 | PASS — refused cleanly, nothing written | none |
| L — Merge `.JSON` middle byte changed | Changed byte 8,972 (`0x22` → `0x41`); still 17,945 bytes; Merge | `"json-flip.json" is only half a backup: it starts like one and stops partway. Nothing in your records was changed. Try that file again, or pick another backup.` | Yes — half a backup; starts like one and stops partway | 3/0 · 1 · 1 · 2 · 6 → 3/0 · 1 · 1 · 2 · 6; shows 0 → 0 | PASS — refused cleanly, nothing written | none |

**Count line: 9 corrupted copies tried on the fixed build (3 file types × 3 corruption cases), 9 refused with a plain reason, 0 `Backup check` previews, 0 half imported, 0 counts changed, 0 page errors; 1 defect found in the first walk and fixed (`SQLITE-FLIP-ACCEPTED-1`).**

### What is fine and limits

- After the fix every corrupted copy was refused with a plain sentence that names a reason and promises nothing was changed. The app stayed usable after every refusal: Herd showed Active 3 / Archived 0, Maple kept 2 photos and 1 care log row, the breeding ledger kept 1 record, the hub summary kept `3 animals · 1 breeding / 1 species · 6 tasks / 2 photos · 1.1 KB`, and the database SHA-256 stayed `de083846a0bf…`.
- **Limits:** the Merge door was tried with the complete `.JSON` backup only (not `.ZIP` through Merge). The seeded workspace had 0 shows. Walked at 1024 × 659 only. Raw SQLite backups exported before this fix carry no seal trailer and are still accepted as legacy files; only newly exported sealed SQLite backups get the changed-byte refusal.

## PART 2 — follow-up (for AI / developers)

**Method.** Rebuilt with `npm run build` after the fix, served `dist/` with `vite preview` on port 3012, cleared the service worker and cache in the persistent Playwright profile (kept IndexedDB/OPFS workspace), and confirmed the page loaded the new entry asset. Downloaded fresh `Complete Backup (.ZIP)`, `Timestamped Full Backup (.JSON)` and `Download Database` files, then built the three corrupted copies per format with Node at `Math.floor(length / 2)` (cut = remove that byte, tail = drop last 300 bytes, flip = replace that byte with `0x41`). Uploaded each through `input[aria-label="Restore backup file"]` (`.ZIP`), `input[aria-label="Replace from SQLite file"]` (`.SQLITE`) and `input[aria-label="Merge backup file"]` (`.JSON`). Recorded `role="alert"` text, `aria-label="Backup check"` count, OPFS database bytes/SHA-256 and SQLite table counts before and after, plus Herd/Maple/Breeding/hub UI counts. New app code is limited to `src/domain/backupIntegrity.ts`, `src/storage/webSqliteAdapter.ts`, `src/components/hub/backupSentences.ts` and the one focused test in `src/storage/__tests__/durabilityKillPoints.test.ts`; `KNOWLEDGE_BASE.md` was regenerated by the repo hook and commit checks.

---

## Follow-up 2 — `.ZIP` through Merge with shows, and older unsealed `.SQLITE` honesty (2026-12-26)

**Build stamp walked:** commit **`28b340f62`**, keeper build from `npm run build` with entry **`assets/index-kKe-6TqV.js`**, `builtAt` **`2026-12-26T17:50:08.034Z`**, `appVersion` `0.1.0-alpha.4`, `dev: false`. Served from `dist/` on port 3012 and walked in Playwright Chromium (headless shell) at **1024 × 659**.

**Seeded workspace:** 3 animals (Atlas `A-1`, Maple `M-1`, Willow `W-1`), 1 breeding, 1 care log row, 1 photo, 6 tasks, and **1 show** (County Fair, 2027-05-01, entered Atlas). The Shows module is hidden in the shipped build, so the show row was seeded directly in the app's SQLite table; the Backup check and `.ZIP` export read it as `Shows 1`. One extra animal, Clover `C-1`, was added after exporting `good.zip` (6,152 bytes), so the Merge destination already held records the file did not. Before the good merge: **4 active / 0 archived animals · 1 breeding · 1 care log · 1 photo · 6 tasks · 1 show**, database 323,584 bytes, SHA-256 `f521529981f2…`.

1. **Good `.ZIP` through Merge (`Merge backup file` → `good.zip`).** Backup check showed `ZIP · My Workspace · Add to this app`, `Animals 3 (3 active / 0 archived)`, `Photos 1 · 526 B`, `Breedings / Tasks 1 / 6`, `Shows 1`; `Will add 0 new animals & 0 new photos, while matching 3 existing animals and 1 photo: p1.png. Of the matched animals, 0 will be replaced by the file copy and 3 keep the copy already here.` Pressed `Confirm & Merge Into App Data`; feedback: `Merge complete: +0 added, 0 updated, 3 kept the copy already here, 1 photos merged.` Counts after: **4 active / 0 archived · 1 · 1 · 1 · 6 · 1** (Clover stayed; all backup rows matched; show stayed 1), database SHA-256 changed to `5050230f31ca…`. App stayed usable; no page errors.
2. **`.ZIP` middle byte cut through Merge (`zip-cut.zip`).** Deleted byte 3,076 (`0x8e`); 6,152 → 6,151 bytes. Exact alert: `"zip-cut.zip" could not be opened as a backup archive. Check that it is a complete .ZIP backup, or pick another backup. Nothing in your records was changed.` No `Backup check` preview. Counts before → after: **4/0 · 1 · 1 · 1 · 6 · 1 → 4/0 · 1 · 1 · 1 · 6 · 1**; database SHA-256 unchanged `5050230f31ca…`.
3. **`.ZIP` tail cut through Merge (`zip-tail.zip`).** Dropped last 300 bytes; 6,152 → 5,852 bytes. Exact alert: `"zip-tail.zip" could not be opened as a backup archive. Check that it is a complete .ZIP backup, or pick another backup. Nothing in your records was changed.` No preview. Counts unchanged **4/0 · 1 · 1 · 1 · 6 · 1**; database hash unchanged.
4. **`.ZIP` middle byte changed through Merge (`zip-flip.zip`).** Changed byte 3,076 (`0x8e` → `0x41`); still 6,152 bytes. Exact alert: `"zip-flip.zip" could not be read as a backup: no backup header or workspace records were found. Nothing in your records was changed. Try that file again, or pick another backup.` No preview. Counts unchanged **4/0 · 1 · 1 · 1 · 6 · 1**; database hash unchanged. The app stayed usable after every refusal and no page error was raised.

**Older unsealed `.SQLITE` honesty:** `src/domain/backupIntegrity.ts` adds `SQLITE_BACKUP_UNSEALED_WARNING`; `src/hooks/workspaceStore/useBackupFileTransfers.ts` passes it in `fileWarnings` when `checkSqliteBackupSeal(bytes) === 'unsealed'`, so the Backup check shows one plain sentence while the older file still opens. Walk check on the same build: an unsealed 323,584-byte SQLite copy (seal trailer removed) opened the Backup check with `This older SQLite backup has no damage check, so the app could not check this file for damage; it opened, and you should check that the records look right before you rely on it.`; the sealed 323,672-byte copy showed no such warning. Sealed mismatch refusal is unchanged. One focused test in `src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx` checks the unsealed warning opens and a sealed file has no warning; it failed before the change because the unsealed path said nothing.

**Count line: 4 `.ZIP` Merge cases tried, 1 good file merged with counts matching (preview and result), 3 corrupt files refused in one plain sentence with 0 previews and 0 records changed; 0 half imported; no kept defect.**

---

## Follow-up 3 — `.ZIP` added-count path with shows and photos (2026-12-26)

**Build stamp walked:** commit **`0c35d0fc6`**, keeper build from `npm run build` with entry **`assets/index-6PvzTt1M.js`**, `builtAt` **`2026-12-26T18:05:51.916Z`**, `appVersion` `0.1.0-alpha.4`, `dev: false`. Served from `dist/` on port 3012 and walked in Playwright Chromium (headless shell) at **1024 × 659**.

**Seeded workspace:** 3 animals (Atlas `A-1`, Maple `M-1`, Willow `W-1`), 1 breeding, 1 care log row, 1 photo (`p1.png` on Maple), 6 tasks, and **1 show** (County Fair `show-1`, entered Atlas). The Shows module is hidden in the shipped build, so the show rows were seeded directly in the app's SQLite table; the Backup check and `.ZIP` export read them. A source copy added **2 new animals** (Clover `C-1`, Juniper `J-1`) through `Add Rabbit`, **1 new photo** (`p2ok.png` on Maple) through `+ Add Photos`, and **1 new show** (Autumn Show `show-2`, entered Clover) before exporting `new-rows.zip` (7,232 bytes). A second source copy added only the new show `show-2` before exporting `new-show-only.zip` (6,185 bytes). Each `.ZIP` was merged into a fresh copy of the seeded destination workspace.

1. **`.ZIP` with new animals, photo and show through Merge (`new-rows.zip`).** Destination before: **3 active / 0 archived animals · 1 breeding · 1 care log · 1 photo · 6 tasks · 1 show**. Preview: `Animals 5 (5 active / 0 archived)`, `Photos 2 · 1.0 KB`, `Breedings / Tasks 1 / 6`, `Shows 2`; `Will add 2 new animals & 1 new photo, while matching 3 existing animals and 1 photo: p1.png. Of the matched animals, 0 will be replaced by the file copy and 3 keep the copy already here.` Pressed `Confirm & Merge Into App Data`; exact toast: `Merge complete: +2 added, 0 updated, 3 kept the copy already here, 2 photos merged.` Summary card: `Imported 3 records: 2 animals, 1 other record. They are saved in My Workspace on this device — open Herd to see them. Skipped 3 duplicate ids.` Counts after: **5 active / 0 archived · 1 · 1 · 2 · 6 · 2**. Checks: Clover and Juniper each present once; Maple had 2 photos (`p1.png`, `p2ok.png`), no double photos; all animal IDs/names, photo IDs, and show IDs unique; existing Atlas, Maple, Willow, `show-1`, breeding, care log and 6 tasks kept; Herd showed `Active (5)` / `Archived (0)`, hub showed `5 animals · 1 breeding`, `6 tasks`, `2 photos · 1.0 KB`; no page errors.
2. **`.ZIP` with a new show only through Merge (`new-show-only.zip`).** Destination before: **3 active / 0 archived animals · 1 breeding · 1 care log · 1 photo · 6 tasks · 1 show**. Preview: `Animals 3 (3 active / 0 archived)`, `Photos 1 · 526 B`, `Breedings / Tasks 1 / 6`, `Shows 2` (the backup's total: `show-1` plus new `show-2`; the app already had 1 show); `Will add 0 new animals & 0 new photos, while matching 3 existing animals and 1 photo: p1.png. Of the matched animals, 0 will be replaced by the file copy and 3 keep the copy already here.` Pressed `Confirm & Merge Into App Data`; exact toast: `Merge complete: +0 added, 0 updated, 3 kept the copy already here, 1 photos merged.` Summary card: `Imported 1 record: 1 other record. They are saved in My Workspace on this device — open Herd to see them. Skipped 3 duplicate ids.` Counts after: **3 active / 0 archived · 1 · 1 · 1 · 6 · 2 shows** (`show-1` kept, `show-2` added once, no duplicate show). Herd stayed `Active (3)` / `Archived (0)`, Maple kept 1 photo, hub kept `3 animals · 1 breeding`, `6 tasks`, `1 photo · 526 B`; no page errors. The preview `Shows 2` is the file's show count rather than a delta, and the card reports the new show as `1 other record`.

**Count line: 2 `.ZIP` Merge cases tried; 1 added 2 animals, 1 photo and 1 show once each, 1 added 1 show only once; 0 duplicates, 0 double photos, all existing rows kept, 0 page errors; no kept defect.**
