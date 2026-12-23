SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Import hub keeper walk (IMPORT-HUB-WALK-1) (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23
**Job:** `IMPORT-HUB-WALK-1` (read-only walk; report only).
**Scope:** no app code, no test, no keeper wording, no gate, budget, cap, ceiling or deploy change. Only this page, its 7 screenshots, and the three docs index entries.
**Build walked:** `npm run build` on current local `main` commit `4338c914400dbd1bc4abcb2a660a97dda5a30b7f` (`4338c9144`). Build base `/`, entry `assets/index--k9TOuxk.js`, `dist/build.json` `builtAt: 2026-12-23T15:59:12.039Z`, `appVersion: 0.1.0-alpha.4`, `dev: false`; PWA precache **124 entries (4648.85 KiB)**. The walk ran on this commit before the docs-only landing merge.
**Browser:** Playwright 1.65.2, headless Chromium 159.0.8154.6, fresh browser context per width, local `dist/` served on a loopback ephemeral port. Widths: **390 × 844** touch/mobile, DPR 2; **1280 × 900** desktop, DPR 1.
**Workspace seeded:** fresh Rabbit workspace through Getting Started, then 3 animals added through `/herd/` → `Add Rabbit` → `Save Rabbit`: `Walk Buck` (`WLK-1`, Buck), `Walk Doe` (`WLK-2`, Doe), `Walk Kit` (`WLK-3`, Doe). All 3 active. No sample herd.
**Fake files used (scratch, not committed):** `herd-animal-import.csv` (946 B, the app's 41-column Herd CSV with the 3 seeded rows plus 1 new row `Walk Import` `WLK-4`); `ancestor-list.csv` (304 B, 3 rows: `Ancestor Sire` `ANC-1`, `Ancestor Dam` `ANC-2`, `Ancestor Kit` `ANC-3` with Sire/Dam links, 11 columns); `wrong-type.pdf` (49 B); `broken-row.csv` (204 B, valid header, 1 good row, row 3 has an unclosed quote); `empty.csv` (0 B).
**Console errors:** 0 at 390 and 0 at 1280. **Sideways scroll:** none (`scrollWidth` 390 / `innerWidth` 390, and 1280 / 1280).

## PART 1 — FOR HUMANS

### Findings — numbered rows

| # | Finding | Numbers and evidence | Smallest fix | Screenshot |
| --- | --- | --- | --- | --- |
| 1 | **Opening the hub writes a Tidy chore and shows a save toast before the keeper presses anything.** On arrival at `/import-export/`, the record strip changes to `1 species · 1 task` and a status toast reads `Task Tidy app data saved. Next due 2027-04-23.` with `Dismiss`. The Tidy card now says `Opening this screen adds the four-month Tidy app data chore to Tasks if it is missing.`, so the words match the code; the write and toast still happen at 0 presses. Already raised as an owner decision in `IMPORT-HUB-LOOK-2026-12-23.md` finding 5 / decision 3. | Mount effect at `src/components/hub/TidyPanel.tsx:68-78`; screenshot shows the toast and `1 task` at both widths. | Make the mount write silent (no save toast) or write the chore only when the keeper presses `Tidy`; owner call on which. | ![Finding 1: Tidy chore and toast on hub arrival at 390](./import-hub-walk-2026-12-23/f1-390-tidy-auto-task.png) |
| 2 | **Every Local Backup Copy row hides its date at 390.** The rows read `Monthly Backup Copy ·` and `Backup Copy (Fallback) ·` with nothing after the dot; the date span is 0 × 0 px at 390. At 1280 the same span is 154 × 15 px and reads `12/23/2026, 4:14:29 PM`. The date is in the DOM text but cannot be read on the phone. | 390: 3 of 3 Backup Copy rows show no date; `Monthly Backup Copy` span 127 × 16, `·` 4 × 16, date 0 × 0. 1280: date 154 × 15. Source `src/components/UnifiedBackupVaultPanel.tsx:464-467`. | Add `shrink-0` to the date span (or put the date on its own line) so the flex row wraps it instead of shrinking it to 0. | ![Finding 2: Backup Copy rows have no date at 390](./import-hub-walk-2026-12-23/f2-390-backup-dates.png) |
| 3 | **The Optional Backup Copy label placeholder is cut off at 390.** The field shows `Optional Backup Copy label (e.g. Pre-s` and stops mid-word. The placeholder needs 462 px; the input is 298–324 px wide at 16 px text. At 1280 it fits (342 px text in a 959 px field). | 390: placeholder 462 px vs input 298 px; visible cut after `Pre-s`. Source `src/components/UnifiedBackupVaultPanel.tsx:389`. | Shorten the placeholder (for example `Backup Copy label (optional)`) or give it a visible label above the field. | ![Finding 3: clipped Backup Copy label placeholder at 390](./import-hub-walk-2026-12-23/f3-390-note-placeholder.png) |
| 4 | **A file with one broken row is refused with a wrong reason and no row number.** `broken-row.csv` has a valid header on row 1 and one unclosed quote on row 3. The screen says `Could not read "broken-row.csv" as a table. Check that it is a spreadsheet with a header row, then try again.` That blames a header that is already there and does not name row 3. | Same sentence at 390 and 1280; preview shows 0 animals and `Merge 0 Animals Into This App` disabled. Catch at `src/domain/importers/csvPedigreeImporter.ts:529-532` replaces the reader's row-specific refusal; `READER_OWNED_REFUSALS` at `src/components/external-importer/useExternalImporterBindings.tsx:91-96` already has the row-aware wording. | Keep the quoted-field refusal in the catch: `CSV ends inside a quoted field opened on row 3. Open the file in a spreadsheet app and fix that row, then try again.` | ![Finding 4: broken-row refusal blames the header at 390](./import-hub-walk-2026-12-23/f4-390-broken-row.png) |
| 5 | **After staging a file in 2B, the review and the Merge button are below the fold, and the page does not move.** From the top of `02 · Imports`, picking `ancestor-list.csv` leaves `scrollY` 0. The preview starts at y 2568 (390) / 1572 (1280); `Merge 3 Animals Into This App` sits at y 3487 at 390 (2,643 px below the 844 fold) and y 2233 at 1280 (1,333 px below the 900 fold). For a 2A `Import Herd (.CSV)` pick the page scrolls to the importer (scrollY 1565 / 971), but the merge button is still at y 1840 (996 px below the fold) at 390 and y 1064 (164 px below) at 1280. | Measured button top/bottom: 390 ancestor 3487–3531, CSV 1840–1884; 1280 ancestor 2233–2277, CSV 1064–1108. The 2A preview already scrolls its confirm row into view at `src/components/hub/HubImportsPanel.tsx:216-222`; the 2B preview has no matching scroll or focus. | After a 2B file stages (and after the 2A preview opens), scroll the preview summary or commit row into view and move focus there. | ![Finding 5: 2B staged file, review and Merge button are far below the viewport at 390](./import-hub-walk-2026-12-23/f5-390-merge-below-fold.png) |
| 6 | **Most hub text is under 16 px.** On `All Sections` 239 text nodes at 390 and 269 at 1280 are under 16 px; the smallest is 10 px. `01 · System Backup` 124 / 154, `02 · Imports` 85 / 112, `03 · Exporters` 106 / 133; ancestor preview 172 / 199. Sizes are mostly 10, 11, 12 and 14 px. Helper lines, warnings, receipts and refusal boxes are included. | Counts from visible text nodes (non-whitespace, not `aria-hidden`). Examples: `HUB_MUTED_TEXT_CLASS` `text-[11px]` and `text-xs`/`text-[11px]` lines in `src/components/hub/HubHeader.tsx`, `HubImportsPanel.tsx`, `HubBackupPanel.tsx`, `src/components/external-importer/*`. | Raise the hub's keeper sentences (intro, helper, warning, refusal and receipt lines) to 16 px; leave small chips and mono badges alone. | ![Finding 6: dense 10–12 px hub text at 390](./import-hub-walk-2026-12-23/f6-390-small-text.png) |
| 7 | **At 1280, 41 of 63 controls on the hub are under 44 px in at least one direction.** `01 · System Backup` 25 of 40, `02 · Imports` 15 of 29, `03 · Exporters` 23 of 30. Examples: top nav links 30 px high, `Settings` 99 × 38, `Spreadsheet or backup file` select 585 × 40, `Date window` 1156 × 36, Backup Copy/Download buttons 40–42 px high, `Remove` trash buttons 30 × 30, `Shortcuts (?)` 82 × 24. At 390 touch the only under-44 controls are 13 × 13 checkbox inputs inside wrapping labels (2 on System Backup, 3 with the Offloaded animals dialog open); all import and exporter buttons/fields meet 44 px there. | 1280 counts from visible controls (`a[href], button, input, select, textarea, summary, [role=button], [role=link]`). This matches the existing pointer-fine pattern noted in `SETTINGS-WALK-2026-12-23.md` and `SHOWS-WALK-2026-12-23.md`. | Apply the 44 px minimum hit area to hub links, selects and buttons at desktop widths too; or keep the touch-only floor as the owner's call. | ![Finding 7: 1280 hub controls and nav under 44 px](./import-hub-walk-2026-12-23/f7-1280-desktop-targets.png) |

### What the keeper pressed and what the screen said

**Steps shared by both widths.** Seeds: `Add Rabbit` → `Save Rabbit` × 3. Hub: opened `/import-export/`; pressed tabs `01 · System Backup`, `02 · Imports`, `03 · Exporters`, `All Sections`; opened `Tidy` and `Offloaded animals (0)` dialogs and closed them.

| Step | Pressed | File | What the screen said |
| --- | --- | --- | --- |
| Hub arrival | Opened `/import-export/` | — | Toast `Task Tidy app data saved. Next due 2027-04-23.` + `Dismiss`; strip `3 animals · 0 breedings`, `1 species · 1 task`, `Local Backups 3 Backup Copies`, `Off-device backup recommended`, `No copy saved off this device yet`. |
| 01 System Backup | Tab `01 · System Backup` | — | Headings `System Backup`, `Tidy app data`, `Local Backups (3)`. |
| 02 Imports | Tab `02 · Imports` | — | Headings `Imports`, `2A · Native Restore & Herd CSV`, `Import from a file`, `Date window`, `Match tasks from your breeding calendar`. |
| 03 Exporters | Tab `03 · Exporters` | — | 8 cards: `Herd`, `Litter Records Spreadsheet`, `Task List Spreadsheet`, `Handover Pack`, `Formal Pedigree`, `Tasks & Breeding Calendar`, `Animal Transfer File`, `Breed Registry & Show Worksheets`. |
| Tidy dialog | `Tidy` | — | Alert `Nothing old to remove. Tidy sets the four-month reminder chore.` |
| Offloaded animals | `Offloaded animals (0)` | — | Dialog: `Offloaded animals are kept in this browser, not in your active herd. Their photos and care logs stay with them. Press Restore to Active to bring one back. Clearing this browser's site data removes them.` plus `Automatically offload`. |
| CSV preview | 2A `Import Herd (.CSV)` → file input | `herd-animal-import.csv` | Heading `Herd Review`; button label `Merge 4 Animals Into This App` (3 existing animals matched + 1 new). |
| CSV merge | `Merge 4 Animals Into This App` | `herd-animal-import.csv` | `Herd (.CSV) import complete: 1 new animal (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries.` + `Import worked: 1 animal added from Herd (.CSV).` Receipt: `Came in: 4 animal rows from a 4-row file. Already in your herd: 3 matched existing animals. New animal added: 1. Left out: 0 rows — every row had an animal name or ear tag. A CSV file does not carry photos, breedings, the care journal or tasks — use a .JSON or .ZIP backup to bring those too.` + `Close receipt`. |
| Ancestor preview | 2B `Choose files to import` → file input | `ancestor-list.csv` | Preview with `Merge 3 Animals Into This App`; 3 rows, 11 columns mapped; preview top and Merge button below the fold (finding 5). |
| Ancestor merge | `Merge 3 Animals Into This App` | `ancestor-list.csv` | `Spreadsheet or backup file import complete: 3 new animals (2 parent links), 3 weights saved on the animals, 0 breedings, 0 care journal entries.` + `Import worked: 3 animals and 3 weights added from Spreadsheet or backup file.` Receipt: `Came in: 3 animal rows from a 3-row file. Already in your herd: 0 matched existing animals. New animals added: 3. Left out: 0 rows — every row had an animal name or ear tag.` |
| Wrong type | 2B `Choose files to import` → file input | `wrong-type.pdf` | `Skipped "wrong-type.pdf": PDF file; copy or export the pedigree rows as CSV, then import that CSV here.` No records changed. |
| One broken row | 2B `Choose files to import` → file input | `broken-row.csv` | `Could not read "broken-row.csv" as a table. Check that it is a spreadsheet with a header row, then try again.` Preview `Animals & Ancestors 0`, `Merge 0 Animals Into This App` disabled (finding 4). |
| Empty file | 2B `Choose files to import` → file input | `empty.csv` | Alert `The file you picked ("empty.csv") is empty, so pick a file with data instead.` No records changed. |
| Final herd | Opened `/herd/` | — | 7 active animals: `Walk Buck` `WLK-1`, `Walk Doe` `WLK-2`, `Walk Kit` `WLK-3`, `Walk Import` `WLK-4`, `Ancestor Sire` `ANC-1`, `Ancestor Dam` `ANC-2`, `Ancestor Kit` `ANC-3` (`Ancestor Kit` shows `COI 0.0% · 2/14`). |

### Counts at each step

Control = visible `a[href], button, input, select, textarea, summary, [role="button"], [role="link"]`; under 44 = width or height under 44 px. Text = visible non-whitespace text nodes under 16 px, not `aria-hidden`. Below fold = page height minus viewport height; headings below = `h1–h4` whose top is below the viewport. Focus ring = real `Tab` stops from the top; `0/N` means 0 buttons without a visible outline or box-shadow out of N button stops (all stops are counted in `stops`).

**390 × 844 touch**

| Step | Controls / under 44 | Text <16 px (smallest) | Page height / below fold / headings below | Buttons no focus ring |
| --- | --- | --- | --- | --- |
| Hub All Sections | 59 / 2 (13×13 checkbox inputs) | 239 (10 px) | 7934 / 7090 / 16 | 0/53 (65 stops) |
| Tab 01 · System Backup | 36 / 2 (checkbox inputs) | 124 (10 px) | 3259 / 2415 / 2 | 0/23 (26 stops) |
| Tab 02 · Imports | 25 / 0 | 85 (10 px) | 2741 / 1897 / 3 | 0/23 (26 stops) |
| Tab 03 · Exporters | 26 / 0 | 106 (10 px) | 3600 / 2756 / 8 | 0/13 (17 stops) |
| Dialog Tidy | 38 / 2 (checkbox inputs) | 128 (10 px) | 3456 / 2612 / 0 | 0/18 (19 stops) |
| Dialog Offloaded animals | 37 / 3 (checkbox inputs) | 126 (10 px) | 3197 / 2353 / 0 | 0/1 (2 stops) |
| CSV preview | 30 / 0 | 138 (10 px) | 3669 / 2825 / 1 | 0/25 (28 stops) |
| CSV after merge | 26 / 0 | 107 (10 px) | 3093 / 2249 / 0 | 0/7 (7 stops) |
| Ancestor preview | 41 / 0 | 172 (10 px) | 3927 / 3083 / 1 | 0 buttons; 5 stops, 0 without ring |
| Ancestor after merge | 26 / 0 | 106 (10 px) | 3053 / 2209 / 0 | 0/7 (7 stops) |
| Wrong type | 29 / 0 | 118 (10 px) | 3328 / 2484 / 1 | 0/7 (7 stops) |
| Broken row | 28 / 0 | 116 (10 px) | 3238 / 2394 / 1 | 0/9 (9 stops) |
| Empty file | 24 / 0 | 84 (10 px) | 2729 / 1885 / 0 | 0/6 (6 stops) |

**1280 × 900 desktop**

| Step | Controls / under 44 | Text <16 px (smallest) | Page height / below fold / headings below | Buttons no focus ring |
| --- | --- | --- | --- | --- |
| Hub All Sections | 63 / 41 | 269 (10 px) | 4543 / 3643 / 16 | 0/50 (69 stops) |
| Tab 01 · System Backup | 40 / 25 | 154 (10 px) | 2033 / 1133 / 2 | 0/19 (22 stops) |
| Tab 02 · Imports | 29 / 15 | 112 (10 px) | 1753 / 853 / 3 | 0/19 (22 stops) |
| Tab 03 · Exporters | 30 / 23 | 133 (10 px) | 1988 / 1088 / 6 | 0/9 (13 stops) |
| Dialog Tidy | 42 / 25 | 158 (10 px) | 2161 / 1261 / 0 | 0/14 (15 stops) |
| Dialog Offloaded animals | 42 / 27 | 158 (10 px) | 2057 / 1157 / 0 | 0/1 (2 stops) |
| CSV preview | 34 / 19 | 165 (10 px) | 2280 / 1380 / 1 | 0/21 (24 stops) |
| CSV after merge | 30 / 16 | 134 (10 px) | 2045 / 1145 / 0 | 0/3 (3 stops) |
| Ancestor preview | 45 / 30 | 199 (10 px) | 2610 / 1710 / 1 | 0 buttons; 9 stops, 0 without ring |
| Ancestor after merge | 30 / 16 | 133 (10 px) | 2021 / 1121 / 0 | 0/3 (3 stops) |
| Wrong type | 33 / 18 | 145 (10 px) | 2118 / 1218 / 0 | 0/3 (3 stops) |
| Broken row | 32 / 17 | 143 (10 px) | 2052 / 1152 / 0 | 0/5 (5 stops) |
| Empty file | 28 / 14 | 111 (10 px) | 1745 / 845 / 0 | 0/2 (2 stops) |

### Clean checks and limits

- **All hub sections and cards opened:** 4 section tabs, 8 exporter cards, Tidy dialog and Offloaded animals dialog opened and closed without error.
- **Both imports worked:** CSV added 1 new animal (`WLK-4`) from a 4-row file; ancestor list added 3 animals and 2 parent links. Final Herd shows 7 active animals, including `Ancestor Kit` with `2/14` known ancestors. Wrong-type and empty files wrote nothing; broken-row file wrote nothing and kept Merge disabled.
- **Focus rings:** 0 buttons without a visible focus ring in every focus-walked state at both widths (192 button stops at 390 and 149 at 1280 over the measured states; 0 missing).
- **No sideways scroll:** 390/390 and 1280/1280 at every measured state.
- **0 console errors** at both widths.
- **Not tested:** the OS-native file picker (Playwright set the hidden file inputs directly; the visible `Import Herd (.CSV)` and `Choose files to import` buttons open those inputs), export/download buttons and their files, the Sync section (not present in this keeper build), encrypted backup passphrase flow, Local Backups Restore/Delete, and non-empty Offloaded animals. Screenshots are one per finding; finding 7 is the only 1280 screenshot, and findings 1–6 are shown at 390 with 1280 counts in the tables.

## PART 2 — FOR AI / DEVELOPERS

- **Build identity:** main commit `4338c914400dbd1bc4abcb2a660a97dda5a30b7f`; keeper `npm run build`; base `/`; entry `assets/index--k9TOuxk.js`; PWA precache 124 entries / 4648.85 KiB; `dist/build.json` `builtAt` `2026-12-23T15:59:12.039Z`, `commit` `4338c914`, `appVersion` `0.1.0-alpha.4`, `dev` false. Walk ran before the docs-only landing merge.
- **Source anchors for findings:** 1 `src/components/hub/TidyPanel.tsx:68-78`; 2 `src/components/UnifiedBackupVaultPanel.tsx:464-467`; 3 `src/components/UnifiedBackupVaultPanel.tsx:389`; 4 `src/domain/importers/csvPedigreeImporter.ts:529-532` and `src/components/external-importer/useExternalImporterBindings.tsx:91-96`; 5 `src/components/hub/HubImportsPanel.tsx:216-222` (2A scroll pattern) and 2B `ImportPreviewSection` / `useExternalImporterBindings` staging path; 6 `src/components/hub/HubHeader.tsx` (`HUB_MUTED_TEXT_CLASS`), `HubImportsPanel.tsx` (`HUB_CLASS_10` and `text-xs`/`text-[11px]` warning/receipt lines), `src/components/external-importer/*`; 7 same controls list with 1280 pointer-fine sizes.
- **Measurement method:** Playwright `getBoundingClientRect()` at the two viewports; 390 context has `isMobile: true`, `hasTouch: true`, DPR 2 (no pointer-fine emulation); 1280 context is DPR 1. Focus-ring walk sends real `Tab` presses from the top of the page, records `document.activeElement`, and counts a ring when computed `outline-style` is not `none` with width > 0 or `box-shadow` is not `none`. Focus walks run after the screenshot-independent state is settled; screenshots for findings were re-taken without tabbing so no focus scroll moved the view.
- **Files delivered:** this page and `docs/agent/state/import-hub-walk-2026-12-23/` with 7 PNG screenshots, plus one additive row in `docs/README.md`, one additive row in `docs/agent/README.md`, and one line in `docs/agent/LIVE_DOCS.txt`. No app, test, gate, cap, ceiling, prompt, `AGENTS.md` or deploy file changed.
- **Screenshots (all 7 PNG in `docs/agent/state/import-hub-walk-2026-12-23/`):**

![Finding 1: Tidy chore and toast on hub arrival at 390](./import-hub-walk-2026-12-23/f1-390-tidy-auto-task.png)
![Finding 2: Backup Copy rows have no date at 390](./import-hub-walk-2026-12-23/f2-390-backup-dates.png)
![Finding 3: clipped Backup Copy label placeholder at 390](./import-hub-walk-2026-12-23/f3-390-note-placeholder.png)
![Finding 4: broken-row refusal blames the header at 390](./import-hub-walk-2026-12-23/f4-390-broken-row.png)
![Finding 5: 2B staged file, review and Merge button are far below the viewport at 390](./import-hub-walk-2026-12-23/f5-390-merge-below-fold.png)
![Finding 6: dense 10–12 px hub text at 390](./import-hub-walk-2026-12-23/f6-390-small-text.png)
![Finding 7: 1280 hub controls and nav under 44 px](./import-hub-walk-2026-12-23/f7-1280-desktop-targets.png)
