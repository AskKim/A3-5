SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# CSV import date window — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17
**Chat:** Freebuff (this chat, branch `freebuff/62b95ee801bb95bfab93042d`)
**Base:** fresh `origin/main` at `60e098cf1`, merged into the branch
**Job:** Kim's pre-tag checklist — the CSV tool can be set to not pull in more than a specified range (past to future for now)
**Images:** [`./csv-date-window-2026-12-17/`](./csv-date-window-2026-12-17/)

## PART 1 — FOR HUMANS

The CSV import review now has a **Date window** card. A keeper chooses one of four answers in its
drop-down:

- `All dates (no limit)` — the default, so every row still comes in as before.
- `Recent: 4 months back, 3 months ahead` — the calendar import's recent preset.
- `Wider: 12 months back, 3 months ahead` — the calendar import's wider preset.
- `Custom range` — shows `From date` and `To date` fields, filled with the recent dates until
  changed.

The limit is by **birth date** (the row's `DOB` / birth-date cell). Both edges are inclusive. When a
range is set, a row outside the range and a row with no readable birth date are left out before
they can enter the review or the write. The review says which dates apply and what the range left
out, in the calendar dialog's words:

- `The date window left out 2 rows.` / `The date window left out 1 row.` / `The date window left out no rows.`
- `No rows in this file are inside the date window. Widen the dates to review them.` when every row
  is outside the range.
- The receipt names those rows as `outside the date window, so they were left out.` instead of calling
  them rows with no animal name or ear tag.

### Red first, then green

- On the unmodified tree on 2026-12-17 the new domain test file
  `src/domain/__tests__/csvDateWindow.test.ts` failed: the importer still pulled in all six rows
  (windowed expected only the three inside dates), the undated row was still pulled in,
  `csvDateWindowLeftOutCount` was `undefined` instead of `0`, and the preset helper module did not
  exist yet. The new render test file failed to load because the date-window module did not exist.
- After the fix both new files pass: 2 files, 11 tests. The existing CSV and importer suites also
  pass (11 files, 100 tests in the first focused run; 5 more importer/hub files, 69 tests, in the
  second run).
- `npx tsc --noEmit` exits 0; `npm run build` exits 0.

### Browser look at 390 × 844 and 1280 × 900

Local production build `assets/index-DGgdSrt6.js` (sha256 prefix `956baab634d6`, built
`2026-12-17T07:12:50.061Z`, `dev: false`) served on the chat preview host, fresh empty Rabbit
workspace, opened at `/import-export/`. Staged `date-window-check.csv` (4 rows: `Inside One`
born `2026-11-15`, `Old One` born `2024-01-01`, `Future One` born `2027-09-01`, `No Date` born blank)
through the real file input:

- With `Recent: 4 months back, 3 months ahead` selected, the card said
  `Only rows with a birth date from 2026-08-17 to 2027-03-17 come into the review. Rows outside the
  window, and rows with no birth date, are left out.` and `The date window left out 3 rows.`
  The review showed `Animals & Ancestors 1` and `Merge 1 Animals Into This App`; no warnings for
  the left-out rows.
- `Wider` showed `2025-12-17` to `2027-03-17` and the same `The date window left out 3 rows.`
- `Custom range` showed `From date` `2026-08-17` and `To date` `2027-03-17`.
- Back on `All dates (no limit)`, the card said `No date range is set. Every row in the spreadsheet
  comes into the review.`, `The date window left out no rows.`, and the review showed
  `Animals & Ancestors 4`.
- Page errors and console errors: 0.

Screenshots:

- [`390-date-window-review.png`](./csv-date-window-2026-12-17/390-date-window-review.png) — the
  Date window card and review summary at 390 × 844 with Recent selected.
- [`1280-date-window-review.png`](./csv-date-window-2026-12-17/1280-date-window-review.png) — the
  same review at 1280 × 900.

### Left open

- Only one date window exists for all staged spreadsheets, and only the CSV/table reader uses it.
  JSON trees, ZIP photos and other formats are not filtered by the CSV date window.
- `All dates (no limit)` is the default. If Kim wants the recent window on by default for CSV too,
  that is a one-line default change.
- The shared `@features/csv-importer` engine (`parseAndValidateCsv` / `runCsvImport`) is untouched;
  both CSV doors in the app route through the universal spreadsheet reader where the limit is
  enforced. Calendar import, tasks and CSV export were not touched.

## PART 2 — FOR AI / DEVELOPERS

- **New module:** `src/domain/importers/csvDateWindow.ts` — `CsvDateWindow`, `CsvDateWindowChoice`,
  `CsvDateWindowPreset`, `shiftCsvDateByMonths`, `csvDateWindowPreset(preset, referenceIso)`
  (recent = 4 months back / 3 ahead, wider = 12 / 3, month-end clamped, same values as
  `calendarImportDateWindowPreset`), and `isCsvBirthDateInWindow` (inclusive edges; empty or invalid
  birth date returns false).
- **Importer:** `src/domain/importers/csvPedigreeImporter.ts` `importCsvPedigreeEntryPass1` checks
  the row's birth date against `options.csvDateWindow` before the name/tag check and before any
  animal or parent-link work; left-out rows increment `state.csvDateWindowLeftOutCount`. Diagnostic
  `rowCount` stays the file row count and `animalsRead` counts only rows that came in.
- **Types and engine:** `src/domain/importers/importerTypes.ts` adds `csvDateWindow?: CsvDateWindow | null`
  to `ImporterRunOptions` and `csvDateWindowLeftOutCount?: number` to `PlatformImportPreview`;
  `src/domain/importers/pedigreeImportEngine.ts` carries the counter on the state and copies it into
  the preview. `src/domain/importers/README.md` lists the new module.
- **UI:** `src/components/external-importer/useExternalImporterBindings.tsx` owns the choice, custom
  dates, memoized window and re-parse dependency; passes `csvDateWindow` in `runOptions` only when
  set; adds `rowsLeftOutByDateWindow` to the receipt; `countSkippedImportRows` subtracts window rows;
  `describeImportLeftOutRows` keeps the old receipt sentences unchanged when no window rows exist.
  `src/components/ExternalImporterPanel.tsx` passes the bindings to `ArchiveStagingSection`, which
  renders the Date window card for `universal-pedigree` only. The card uses the calendar dialog's
  left-out wording with `rows` in place of `entries`.
- **Tests:** `src/domain/__tests__/csvDateWindow.test.ts` (window filtering, inclusive edges,
  undated row, no-window default, presets, month-end clamp) and
  `src/components/__tests__/externalImporterPanelDateWindow.render.test.tsx` (default All dates,
  recent window passed to the parser and shown, left-out wording for 2/1/0 rows, custom dates,
  all-rows-out sentence, receipt wording).
- **Checks and landing:** recorded on the branch and in the `bo` wire entry. `npm run verify:gates`
  was run before landing; the Merge Train ran its own gates on the merged tree. No prompt,
  scorecard, deploy file, budget, ceiling, keep-off list, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` or `old/` file was touched.
