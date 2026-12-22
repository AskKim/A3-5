SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Error messages walk — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** Shape 5 of `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: walk every error message a keeper can reach; report only, no app code changed, no gate, ceiling, budget, master prompt, `release.yml`, `AskKim/Pedigree` or live deploy touched.
**Base:** fresh `origin/main` from `AskKim/A3-5`, `ed1fb180625689e398bdc6d656131fc0ae45dfa9` (`ed1fb1806`), read 2026-12-21.
**Keeper build:** production keeper build at base `/`, served from `dist/` (`assets/index-D0jd49go.js`, built at `ed1fb180`), headless Chromium at 390×844 and 1280×900. Admin, Developer and hidden modules are out of scope.

## PART 1 — FOR HUMANS

**Short answer: 3 message families fail the three questions on this tip. One gives the wrong reason and the wrong way out and contradicts the panel; two are dead ends with no next step. The single worst message is still the Google Calendar connect error below.**

A copy round landed earlier today (`ERROR-WORDS`, commits `f4c17a503` and `6c4a95676`) and gave 35 of the 36 earlier dead-end message families a way out. All 35 rechecked here pass. The slow-boot notice stayed as written, and this walk finds two more failures: the unchanged Google Calendar connect error and a new skipped-PDF sentence from `50af3ac91` that sends the keeper to a scanner that is hidden in the keeper build.

### The single worst message

**`ERR-WRONG-WAY-GCAL-CONNECT-1` — `Could not connect to Google Calendar. Allow pop-ups for this app and check your connection, then try again.`**

- **Where:** a red banner at the top of the screen after Settings → Calendar & Alarms → Google Calendar Web Links + .ICS Fallback → Advanced: paste a short-lived access token → **Use access token** with an expired or rejected token (Google returns 401).
- **What is wrong:** it gives the wrong cause and the wrong way out. The token was rejected, so allowing pop-ups or checking the connection will not fix it. The screen also contradicts itself: the same panel then shows **`Connected as Google Account`** with **Refresh** and **Sign out** controls, and pressing **Fetch next 14 days** shows **`Connect Google Calendar first.`**
- **Seen at both widths:** 390 px and 1280 px, same words and same contradiction. The correct sentence for this case already exists for the fetch button: **`The Google session expired; reconnect or paste a fresh access token.`** (seen at both widths when a token was connected first and then rejected on fetch).

### The other two failures

- **`ERR-DEADEND-PDF-HIDDEN-SCANNER-1`:** **`Skipped "doc.pdf": PDF file; use the Paper & PDF Pedigree Scanner in section 2B below.`** appears at the bottom of Imports 2B after dropping or picking a `.pdf` in the External Platform Importer. The message is a plain sentence and says the PDF was skipped, but its way out points to a control that is absent from the keeper build. The 2B heading in the keeper build is **`2B · Other Platform Spreadsheets & JSON`**, and the page has no **Paper** or **Scanner** text or controls because `ocr-parser` is hidden (`ocrScannerEnabled` is false at `src/components/ImportExportHubScreen.tsx:592`; the scanner panel is gated at `src/components/hub/HubImportsPanel.tsx:903`). Seen at both widths. The sentence was added by commit `50af3ac91`; telling the keeper to turn the PDF into a CSV or copy its rows as CSV would give a way out that exists in the keeper build, or mention the scanner only when it is enabled.
- **`ERR-DEADEND-SLOW-BOOT-1`:** **`This workspace holds {N} rows. Opening it took {S} seconds on this device.`** appears as a top banner after a slow startup on a very large workspace or slow device. It is a plain sentence and says what happened, but it gives the keeper no action. Source only; not triggered in the browser walk.

### Live walk at 390 px and 1280 px

All triggers below were driven in the keeper build served from `dist/` at both widths:

- **Bad import file** — `bad.json` containing `{bad json` into Imports 2A → Merge. Banner: **`"bad.json" is only half a backup: it starts like one and stops partway. Nothing in your records were changed. Try that file again, or pick another backup.`** Passes.
- **Wrong file type** — `notes.txt` into Merge/Restore: **`"notes.txt" could not be read as a backup: no backup header or workspace records were found. Nothing in your records were changed. Try that file again, or pick another backup.`** `notes.txt` and `foreign.csv` into Import Herd (.CSV): **`"<file>" belongs in section 2B below if it is the 15-column starter template or another program's spreadsheet. Import Herd (.CSV) in 2A takes only the 41-column Herd export this app writes in 01 · System Backup. Nothing in your records were changed.`** `fake.sqlite` (17 bytes) into Load .SQLITE File: **`"fake.sqlite" is only 17 bytes, too small to be a complete SQLite backup. Pick the complete backup file. Nothing in your records were changed.`** All pass.
- **External importer wrong file type** — `wrong.xlsx` into 2B: **`Skipped "wrong.xlsx": Excel workbook; save it as CSV, then pick it here.`** Passes. `doc.pdf` gives the hidden-scanner dead end above.
- **Storage full** — after a CDP quota cap (usage + 1000 B), Register First Rabbit → Save Rabbit → Save Anyway. Top banner: **`This app's storage in this browser is full. Free some space, or export a backup first.`** with **Open Recovery & Backups** and **Dismiss**. In the editor: **`Could not save record to browser storage — your typed entries have been kept intact. Open Recovery & Backups to export or free space, then try again.`** Both pass at both widths; typed entries stay in the editor.
- **Offline save** — with the browser offline, Register First Rabbit → Save Rabbit saved normally (**`Offline Test (No ID) saved.`**) and nothing failed. At 390 px the connection banner read **`No connection. Everything you save stays on this device.`** with **Try again**; at 1280 px the header showed **Offline Ready**. No error message blocked the save.
- **Expired sign-in** — after connecting a token, **Fetch next 14 days** with a 401 response showed **`The Google session expired; reconnect or paste a fresh access token.`** under the button at both widths; this one passes. Pasting an expired token first produced the worst message above.

The earlier source-only walk (`docs/agent/findings/KEEPER-ERROR-MESSAGES_2026-12-20.md`, archived to `AskKim/staging`) found 64 passing families and 36 dead ends on `06734cdb9`. On `ed1fb1806`, 35 of those 36 dead ends now pass per the landed `ERROR-WORDS` copy round (source and `docs/agent/state/ERROR-WORDS-2026-12-21.md` rechecked; the changed messages were not all driven in the browser here). The other passing families still give the next step. This fresh walk adds the PDF hidden-scanner failure and keeps the Google connect failure and slow-boot note.

## PART 2 — FOR AI / DEVELOPERS

### Method

- Read keeper-facing error strings and their raising paths in `src/` on `ed1fb1806`, excluding tests, Admin, Developer/dev preview and hidden modules (`shows`, `p2p-sync`, `cloud-sync`, `ocr-parser`, etc.).
- Built a fresh production keeper `dist/` from the same tree (`commit: ed1fb180`, entry `assets/index-D0jd49go.js`) and served it at `http://127.0.0.1:4173/` with `vite preview`; drove it in headless Chromium (Playwright) at 390×844 and 1280×900.
- Checked every message against three questions: **Plain** = one plain sentence without raw codes or parser text; **Happened** = says what happened; **Way out** = says what the keeper can do next. A message fails if any answer is no or wrong.
- Likelihood labels: **common**, **uncommon**, **only when something is broken** (same scale as the 2026-12-20 walk).

### Failing messages, worst first

| Rank | ID | Likelihood | Exact words the keeper sees | Screen and trigger | Plain | Happened | Way out | What is wrong |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `ERR-WRONG-WAY-GCAL-CONNECT-1` | uncommon | `Could not connect to Google Calendar. Allow pop-ups for this app and check your connection, then try again.` | Top red banner after Settings → Calendar & Alarms → Advanced → paste an expired/rejected token → Use access token (390 and 1280). Panel then says `Connected as Google Account`; Fetch next 14 days says `Connect Google Calendar first.` | yes | **no** — rejected token (401) is not pop-ups or connection | **no** — allowing pop-ups or checking the connection does not fix a rejected token | Gives the wrong cause and wrong way out, and contradicts the panel's `Connected as Google Account`. Use the existing expired-session sentence: `The Google session expired; reconnect or paste a fresh access token.` and drop the false connected state. `src/hooks/workspaceStore/useTaskCalendarActions.ts:163-166,170-174`; `src/components/settings-sync/CalendarSection.tsx:471`; `src/components/settings-sync/useSettingsSyncBindings.tsx:278,320,354` |
| 2 | `ERR-DEADEND-PDF-HIDDEN-SCANNER-1` | uncommon | `Skipped "doc.pdf": PDF file; use the Paper & PDF Pedigree Scanner in section 2B below.` | Imports 2B → External Platform Importer → drop or pick a `.pdf` (390 and 1280). Keeper 2B heading is `2B · Other Platform Spreadsheets & JSON`; no scanner text or controls appear | yes | yes | **no** — the Paper & PDF Pedigree Scanner is hidden in the keeper build (`ocr-parser` hidden) and is not on the screen | Points to a hidden feature in section 2B below, so the keeper has no next step. For a PDF in the keeper build, say to copy or export the pedigree rows as CSV and import that CSV, or mention the scanner only when `ocrScannerEnabled` is true. `src/domain/importers/pedigreeImportEngine.ts:826`; `src/components/ImportExportHubScreen.tsx:592`; `src/components/hub/HubImportsPanel.tsx:893-904`; added by `50af3ac91` |
| 3 | `ERR-DEADEND-SLOW-BOOT-1` | uncommon | `This workspace holds {N} rows. Opening it took {S} seconds on this device.` | Top banner after a slow startup — very large workspace or slow device | yes | yes | **no** — reports size and wait only | Warning without guidance. Add a next step such as `This is a large workspace. Expect a short wait on opening, and keep backups.` `src/hooks/workspaceStore/useStartupHydration.ts:656-665` |

### Messages observed in the browser walk that pass

- **Storage full:** `This app's storage in this browser is full. Free some space, or export a backup first.` (top banner, plus **Open Recovery & Backups** / **Dismiss**) and `Could not save record to browser storage — your typed entries have been kept intact. Open Recovery & Backups to export or free space, then try again.` (editor alert). Both plain, both say what happened, both give a way out; seen at 390 and 1280.
- **Offline save:** no error blocked the save. At 390 px: `No connection. Everything you save stays on this device.` with **Try again**; at 1280 px: **Offline Ready**. Save completed offline.
- **Expired Google session:** `The Google session expired; reconnect or paste a fresh access token.` under **Fetch next 14 days** on Settings → Calendar & Alarms after a connected token got a 401. Plain, says what happened, gives a way out; seen at 390 and 1280.
- **Bad import file:** `"bad.json" is only half a backup: it starts like one and stops partway. Nothing in your records were changed. Try that file again, or pick another backup.` Passes the three questions for the keeper. Note for a future copy pass: any JSON parse failure on text starting with `{` is called "half a backup" even when the file is a few bytes of malformed JSON; the source comment deliberately treats a `SyntaxError` on `{` as "stopped partway" (`src/components/hub/backupSentences.ts`).
- **Wrong file types:** `"notes.txt" could not be read as a backup: no backup header or workspace records were found. Nothing in your records were changed. Try that file again, or pick another backup.`; `"notes.txt" belongs in section 2B below if it is the 15-column starter template or another program's spreadsheet. Import Herd (.CSV) in 2A takes only the 41-column Herd export this app writes in 01 · System Backup. Nothing in your records were changed.`; `"foreign.csv"` gives the same sentence with its filename; `"fake.sqlite" is only 17 bytes, too small to be a complete SQLite backup. Pick the complete backup file. Nothing in your records were changed.` All pass.
- **External importer `.xlsx`:** `Skipped "wrong.xlsx": Excel workbook; save it as CSV, then pick it here.` Passes. `doc.pdf` fails as rank 2.
- **35 fixed dead-end families:** the landed `ERROR-WORDS` copy round changed these to plain sentences with a way out; rechecked in current source and the state page on `ed1fb1806`. They were not each driven in this browser walk.
- The other passing families in `KEEPER-ERROR-MESSAGES_2026-12-20.md` still already tell the keeper the next step; this walk did not re-list them.

### Limits

- The 3 failures in the table are source-verified on `ed1fb1806`; Google connect and PDF skip were driven in the browser at 390 and 1280 px. Slow boot was source-verified only and not triggered.
- The live browser triggers covered bad import file, wrong file type (JSON, TXT, CSV, SQLITE, PDF, XLSX), storage full, offline save and expired Google sign-in at 390 and 1280 px. The 35 fixed families were checked against current source and the landed state page, not all driven in the browser. Hidden modules were excluded, including `shows` (its empty-show errors are not keeper-reachable), `p2p-sync`, `cloud-sync`, `ocr-parser`, Admin and Developer. No app code, gate, ceiling, budget, master prompt, `release.yml`, `AskKim/Pedigree` or live deploy was changed.
