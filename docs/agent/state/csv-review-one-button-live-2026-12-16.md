SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — CSV one-button review live-preview proof, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** `freebuff/9d193ec95c1d2791d231d2e9`
**Branch:** `docs/csv-review-one-button-live-2026-12-16`
**Base:** fresh `origin/main` at `2f9c2766f` (`2f9c2766f2868a010560dbacbab744aca075c795`), fetched 2026-12-16.
**Scope:** live-preview proof of the CSV review one-button change (Bea's ruling, fix `a7e9620e5`) on
`https://askkim.github.io/A3-5/`. No app code, wording, test, verdict or `TAG_READINESS` change.

## PART 1 — FOR HUMANS

- **Live site identity.** At 14:16:41 CST, 14:18:22 CST and 14:19:22 CST, live `build.json` read
  commit `885310a7` (older than the CSV fix). At 14:19:52 CST it moved to commit `2f9c2766`,
  entry `assets/index-CjwTzvIu.js`, builtAt `2026-12-16T20:19:08.284Z`, appVersion
  `0.1.0-alpha.3`, `dev: false`; it still read the same at 14:22:29 CST and 14:24:55 CST. Live HTML
  references `assets/index-CjwTzvIu.js` (HTTP 200, 379,436 B, last-modified
  `Wed, 16 Dec 2026 20:19:27 GMT`). Both fix `a7e9620e5` and live commit `2f9c2766` are ancestors of
  fresh `origin/main` `2f9c2766f`.
- **Fresh herds and walk flow.** One fresh browser context per width (390 × 844 and 1280 × 900) with
  service workers blocked. Each walked a fresh empty Rabbit workspace: `Use My Workspace` → `Use
  Rabbit` → choose empty start (`getting-started-mode=empty`) → `Finish setup` → open
  `/import-export/`. Hub started at `0 animals · 0 breedings` and `1 species · 0 chores` at both
  widths. No page reload happened mid-walk; only `build.json` was polled before the walk.
- **Invented fixtures.** Generated with `exportAnimalsCsv` from invented Silverbrook / Hollyhock /
  Bluebell records, kept outside the commit:
  - `other-program.csv` (187 B, 6 columns, 2 rows: Hollyhock `OP-201`, Bluebell `OP-202`) —
    staged through 2B `#external-platform-importer input[type="file"]`.
  - `silverbrook-herd.csv` (1,060 B, 3 rows: Silverbrook Juniper `SB-101`, Clover `SB-102`,
    Rowan `SB-103`) — staged through 2A `input[type="file"][accept=".csv,text/csv"]`.
  - `silverbrook-herd-fill.csv` (1,078 B, same 3 with `Cage_Location` = `Barn A`).
  - `silverbrook-herd-update.csv` (1,280 B, same 3 plus new Silverbrook Willow `SB-104`).
  - `silverbrook-herd-changed.csv` (1,281 B, 4 animals; Juniper weight 3912 g = `8 lb 10 oz` and
    cage `Barn B`; the other 3 stay `Barn A`).
- **States walked at both widths (readings identical at 390 × 844 and 1280 × 900).** In walk order:
  1. other-program new animals (2 new) — merge clicked;
  2. app's own export adds 3 new (3 new) — merge clicked;
  3. blank-fill update (all 3 already match) — merge clicked;
  4. all matched, no change (same 3 matched) — review left uncommitted;
  5. mixed add and update (3 matched + 1 new) — merge clicked;
  6. changed-value conflict (4 matched, 1 animal · 2 fields) — review left uncommitted.

### Exact headings, badges and message lines (both widths)

| State | Heading | Badge | Warning / matched sentence | Own-export sentence | Other-programs summary and 2B lines |
| --- | --- | --- | --- | --- | --- |
| other-program new animals | `External Platform Importer` | `Other platforms · CSV · JSON` | none on review | none (not an own file) | **Shown.** 2B line `2B · OTHER PLATFORM SPREADSHEETS & JSON`; description `Other programs’ spreadsheets and JSON pedigrees. The app’s own Herd Records Spreadsheet (.CSV) is imported in 2A above.`; summary `Imports other programs’ spreadsheets — Kintracs / ZooEasy / Hutch / Everbreed / CattleMax multi-generation CSV/TSV/pipe files (UTF-8, UTF-16, or Windows-1252) — and generic JSON pedigrees. For the app’s own Herd Records Spreadsheet (.CSV), use Import Herd Roster (.CSV) in 2A above.` |
| app's own export adds 3 new | `Herd Records Spreadsheet Review` | `This app's own CSV` | none on review (0 already matched; receipt has 0 matched) | `This file is the app's own herd roster export. Use Merge 3 Animals Into This App below; the column list is still here if you want to check it.` | **Hidden:** no 2B heading, no 2B description, no other-programs summary. |
| blank-fill update | `Herd Records Spreadsheet Review` | `This app's own CSV` | `No new animals will be added: all 3 animals in this file already match animals in this workspace.` | `This file is the app's own herd roster export. Use Merge 3 Animals Into This App below; the column list is still here if you want to check it.` | **Hidden:** no 2B heading, no 2B description, no other-programs summary. |
| all matched | `Herd Records Spreadsheet Review` | `This app's own CSV` | `No new animals will be added: all 3 animals in this file already match animals in this workspace.` | `This file is the app's own herd roster export. Use Merge 3 Animals Into This App below; the column list is still here if you want to check it.` | **Hidden:** no 2B heading, no 2B description, no other-programs summary. |
| mixed add and update | `Herd Records Spreadsheet Review` | `This app's own CSV` | `Matched 3 existing animals already in this workspace with zero data contradictions — importing will add 1 new animal and fill any blank fields, pedigree links, logs, and photos on the matched animals.` | `This file is the app's own herd roster export. Use Merge 4 Animals Into This App below; the column list is still here if you want to check it.` | **Hidden:** no 2B heading, no 2B description, no other-programs summary. |
| changed-value conflict | `Herd Records Spreadsheet Review` | `This app's own CSV` | `Preexisting Animal Contradictions Detected (1 animal · 2 fields)` and `No new animals will be added: all 4 animals in this file already match animals in this workspace.` (see conflict detail below) | `This file is the app's own herd roster export. Use Merge 4 Animals Into This App below; the column list is still here if you want to check it.` | **Hidden:** no 2B heading, no 2B description, no other-programs summary. |

### Review button labels and commit-button count (both widths)

Only one commit button appeared in every state. `Import N Animals From This Export` was absent in
all six, and the old `one press` own-export sentence, old `Nothing new will be added` warning and
`Blank fields on matched animals will be filled.` line were absent in all six.

| State | Review-panel button labels (in order seen) | Only commit button (count = 1) |
| --- | --- | --- |
| other-program new animals | `Add Another File (#2)`; `Download Starter CSV Template`; `Clear Staged Files`; `Review Active / Archived (2 animals)`; `Inspect CSV file & detected columns (1 table)`; `Merge 2 Animals Into This App` | `Merge 2 Animals Into This App` |
| app's own export adds 3 new | `Add Another File (#2)`; `Download Starter CSV Template`; `Clear Staged Files`; `View 41 columns`; `Review Active / Archived (3 animals)`; `Inspect CSV file & detected columns (1 table)`; `Merge 3 Animals Into This App` | `Merge 3 Animals Into This App` |
| blank-fill update | `Add Another File (#2)`; `Download Starter CSV Template`; `Clear Staged Files`; `View 41 columns`; `Review Active / Archived (3 animals)`; `Inspect CSV file & detected columns (1 table)`; `Merge 3 Animals Into This App` | `Merge 3 Animals Into This App` |
| all matched | `Add Another File (#2)`; `Download Starter CSV Template`; `Clear Staged Files`; `View 41 columns`; `Review Active / Archived (3 animals)`; `Inspect CSV file & detected columns (1 table)`; `Merge 3 Animals Into This App` | `Merge 3 Animals Into This App` |
| mixed add and update | `Add Another File (#2)`; `Download Starter CSV Template`; `Clear Staged Files`; `View 41 columns`; `Review Active / Archived (4 animals)`; `Inspect CSV file & detected columns (1 table)`; `Merge 4 Animals Into This App` | `Merge 4 Animals Into This App` |
| changed-value conflict | `Add Another File (#2)`; `Download Starter CSV Template`; `Clear Staged Files`; `View 41 columns`; `Review Active / Archived (4 animals)`; `Keep All Current`; `Use All Incoming`; `All Current`; `All Incoming`; `Inspect CSV file & detected columns (1 table)`; `Merge 4 Animals (1 Conflict Choices Applied) Into This App` | `Merge 4 Animals (1 Conflict Choices Applied) Into This App` |

Conflict detail shown above the commit button:

- `Preexisting Animal Contradictions Detected (1 animal · 2 fields)`
- `These animals already exist in this app with different values. Click the value you want to keep for each contradicting field below (or apply a bulk rule).`
- Row: `Silverbrook Juniper(SB-101)Rabbit · Matched by ID · 2 conflicts` (screen shows
  `Silverbrook Juniper`, `(SB-101)`, `Rabbit · Matched by ID · 2 conflicts` as separate adjacent text)
- `Current Weight`: `CURRENT IN APP` `8 lb 4 oz` vs `INCOMING IMPORT` `8 lb 10 oz`
- `Cage / Group Location`: `CURRENT IN APP` `Barn A` vs `INCOMING IMPORT` `Barn B`
- Review buttons include `Keep All Current`, `Use All Incoming`, `All Current`, `All Incoming`.
- Note: the own-export sentence above reads `Use Merge 4 Animals Into This App below`, while the sole
  commit button label includes the suffix `(1 Conflict Choices Applied)`; both exact labels are
  recorded here without a verdict change.

### Receipts and follow-up counts (both widths)

- **other-program new animals — receipt:**
  `Import receipt — Spreadsheet & JSON Pedigree Importer` /
  `Came in: 2 animal rows from a 2-row file.` /
  `Already in your herd: 0 matched existing animals.` /
  `New animals added: 2.` /
  `Left out: 0 rows — every row had an animal name or ear tag.`
  Toast: `Spreadsheet & JSON Pedigree Importer import complete: 2 new animals (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries.` /
  `Import worked: 2 animals added from Spreadsheet & JSON Pedigree Importer.`
  Hub after merge: `2 animals · 0 breedings`, `1 species · 0 chores`.
- **app's own export adds 3 new — receipt:**
  `Import receipt — Spreadsheet & JSON Pedigree Importer` /
  `Came in: 3 animal rows from a 3-row file.` /
  `Already in your herd: 0 matched existing animals.` /
  `New animals added: 3.` /
  `Left out: 0 rows — every row had an animal name or ear tag.`
  Toast: `Spreadsheet & JSON Pedigree Importer import complete: 3 new animals (0 parent links), 3 weights saved on the animals, 0 breedings, 0 care journal entries.` /
  `Import worked: 3 animals and 3 weights added from Spreadsheet & JSON Pedigree Importer.`
  Hub after merge: `5 animals · 0 breedings`, `1 species · 0 chores`.
- **blank-fill update — receipt:**
  `Import receipt — Spreadsheet & JSON Pedigree Importer` /
  `Came in: 3 animal rows from a 3-row file.` /
  `Already in your herd: 3 matched existing animals.` /
  `New animals added: 0.` /
  `Left out: 0 rows — every row had an animal name or ear tag.`
  Toast: `Spreadsheet & JSON Pedigree Importer import complete: 3 rows matched to animals already in your herd; no new animals added. No new animals will be added: all 3 animals in this file already match animals in this workspace.`
  Hub after merge: `5 animals · 0 breedings`, `1 species · 0 chores`.
- **all matched — no receipt:** review was not committed; Hub stayed at `5 animals · 0 breedings`,
  `1 species · 0 chores`.
- **mixed add and update — receipt:**
  `Import receipt — Spreadsheet & JSON Pedigree Importer` /
  `Came in: 4 animal rows from a 4-row file.` /
  `Already in your herd: 3 matched existing animals.` /
  `New animal added: 1.` /
  `Left out: 0 rows — every row had an animal name or ear tag.`
  Toast: `Spreadsheet & JSON Pedigree Importer import complete: 1 new animal (0 parent links), 1 weight saved on the animals, 0 breedings, 0 care journal entries.` /
  `Import worked: 1 animal and 1 weight added from Spreadsheet & JSON Pedigree Importer.`
  Hub after merge: `6 animals · 0 breedings`, `1 species · 0 chores`.
- **changed-value conflict — no receipt:** review was left uncommitted so no conflict choice was
  applied; Hub stayed at `6 animals · 0 breedings`, `1 species · 0 chores`.
- **Errors:** both widths recorded **0 page errors** and **0 console errors**; the page loaded
  `assets/index-CjwTzvIu.js` and `build.json` with HTTP 200 and finished at
  `https://askkim.github.io/A3-5/import-export/`.
- **Screenshots:** 24 PNGs under
  [`docs/screenshots/csv-review-one-button-live-2026-12-16/`](../../screenshots/csv-review-one-button-live-2026-12-16/),
  one pair (`-top`, `-button`) per state per width.

| State (slug) | 390 × 844 top | 390 × 844 button | 1280 × 900 top | 1280 × 900 button |
| --- | --- | --- | --- | --- |
| other-program new animals (`other-add`) | [top](../../screenshots/csv-review-one-button-live-2026-12-16/390-other-add-top.png) | [button](../../screenshots/csv-review-one-button-live-2026-12-16/390-other-add-button.png) | [top](../../screenshots/csv-review-one-button-live-2026-12-16/1280-other-add-top.png) | [button](../../screenshots/csv-review-one-button-live-2026-12-16/1280-other-add-button.png) |
| app's own export (`own-add`) | [top](../../screenshots/csv-review-one-button-live-2026-12-16/390-own-add-top.png) | [button](../../screenshots/csv-review-one-button-live-2026-12-16/390-own-add-button.png) | [top](../../screenshots/csv-review-one-button-live-2026-12-16/1280-own-add-top.png) | [button](../../screenshots/csv-review-one-button-live-2026-12-16/1280-own-add-button.png) |
| blank-fill update (`fill-update`) | [top](../../screenshots/csv-review-one-button-live-2026-12-16/390-fill-update-top.png) | [button](../../screenshots/csv-review-one-button-live-2026-12-16/390-fill-update-button.png) | [top](../../screenshots/csv-review-one-button-live-2026-12-16/1280-fill-update-top.png) | [button](../../screenshots/csv-review-one-button-live-2026-12-16/1280-fill-update-button.png) |
| all matched (`all-matched`) | [top](../../screenshots/csv-review-one-button-live-2026-12-16/390-all-matched-top.png) | [button](../../screenshots/csv-review-one-button-live-2026-12-16/390-all-matched-button.png) | [top](../../screenshots/csv-review-one-button-live-2026-12-16/1280-all-matched-top.png) | [button](../../screenshots/csv-review-one-button-live-2026-12-16/1280-all-matched-button.png) |
| mixed add and update (`mixed-update`) | [top](../../screenshots/csv-review-one-button-live-2026-12-16/390-mixed-update-top.png) | [button](../../screenshots/csv-review-one-button-live-2026-12-16/390-mixed-update-button.png) | [top](../../screenshots/csv-review-one-button-live-2026-12-16/1280-mixed-update-top.png) | [button](../../screenshots/csv-review-one-button-live-2026-12-16/1280-mixed-update-button.png) |
| changed-value conflict (`conflict-update`) | [top](../../screenshots/csv-review-one-button-live-2026-12-16/390-conflict-update-top.png) | [button](../../screenshots/csv-review-one-button-live-2026-12-16/390-conflict-update-button.png) | [top](../../screenshots/csv-review-one-button-live-2026-12-16/1280-conflict-update-top.png) | [button](../../screenshots/csv-review-one-button-live-2026-12-16/1280-conflict-update-button.png) |

- **Not changed:** `TAG_READINESS` untouched; no verdict changed; no app code or tests changed; no
  wire entry signed.

## PART 2 — FOR AI / DEVELOPERS

- **Live `build.json` at walk time (14:19:52–14:24:55 CST):**
  `{"entry":"assets/index-CjwTzvIu.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T20:19:08.284Z","commit":"2f9c2766","dev":false}`.
  Initially (14:16:41–14:19:22 CST) it read commit `885310a7`, older than fix `a7e9620e5`.
- **Ancestry:** fix `a7e9620e5` and live commit `2f9c2766` are ancestors of fresh `origin/main`
  `2f9c2766f2868a010560dbacbab744aca075c795` (`FETCH_HEAD`). Live HTML references
  `assets/index-CjwTzvIu.js`; HTTP 200, content-length 379,436 B, last-modified
  `Wed, 16 Dec 2026 20:19:27 GMT`.
- **Browser capture:** Playwright fresh contexts, `serviceWorkers: 'block'`, viewports 390 × 844 and
  1280 × 900. Each context onboarded `https://askkim.github.io/A3-5/` → `Use My Workspace` → `Use
  Rabbit` → `input[name="getting-started-mode"][value="empty"]` → `Finish setup` → `GET
  /import-export/`; no navigation or reload after staging started. Other-program file through
  `#external-platform-importer input[type="file"]`; own files through
  `input[type="file"][accept=".csv,text/csv"]`. Both widths produced identical headings, badges,
  lines, button labels, receipts, counts and visibility results; errors arrays were empty and
  `index-CjwTzvIu.js` / `build.json` responses were 200.
- **Review button capture:** all visible button labels in DOM order were filtered to the review
  panel; unlabeled icon buttons are not labels. Each state had exactly one visible commit button
  matching `Merge N Animals... Into This App`; no `Import N Animals From This Export` occurred.
- **Fixture files (all deleted before commit):** `other-program.csv` 187 B (2 rows, 6 columns);
  `silverbrook-herd.csv` 1,060 B; `silverbrook-herd-fill.csv` 1,078 B;
  `silverbrook-herd-update.csv` 1,280 B; `silverbrook-herd-changed.csv` 1,281 B. Generated with
  `exportAnimalsCsv` and `makeAnimal` / `makeSettings` in `/tmp`, then removed from
  `scratch/csv-live-2026-12-16/` before commit.
- **Files touched:** this state page, `docs/README.md`, `docs/agent/README.md`, and 24 PNGs under
  `docs/screenshots/csv-review-one-button-live-2026-12-16/`. No `TAG_READINESS` edit, no verdict
  change, no wire entry.
- **Checks:** `npm run verify:decisions`, `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `npm run check:doc-claims`, `npm run verify:landing-tree`,
  `npm run verify:gates` and `git diff --check` pass.
