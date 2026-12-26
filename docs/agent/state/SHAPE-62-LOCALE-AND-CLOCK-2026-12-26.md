SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 62 — locale and time assumptions: dates, time zones, clocks, month names (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Job:** idle work shape 62 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "locale and time assumptions: dates, time zones, clocks, month names. Done when each is named with its file." Look-and-measure only: code read and one page written. No app code, test, gate, workflow, deploy file, `AGENTS.md` or keeper wording changed.

**Base read:** `AskKim/A3-5` `origin/main` **`28fd49a75`** (`28fd49a75`), engine submodule `packages/engine` at pinned **`5e0758a27`**. App source swept: `src/` (non-test files) and the keeper-reachable engine features in `packages/engine/src/`. Excluded: build/CI scripts, tests, prompts/preflight scripts, the Android diagnostics ring buffer, and the bundled OCR WASM blob.

**Build stamp (fix tree `f8e7d262d`):** keeper release build from `npm run verify:gates` at **`builtAt` `2026-12-26T16:27:44.806Z`**, entry **`assets/index-D1YeC2Ik.js`**, `appVersion` `0.1.0-alpha.4`, `commit` `f8e7d262`, `dev: false`.

**Checked first, not repeated (one line):** shape 34 (`SHAPE-34-CLOCK-ZONE-2026-12-26.md`) already covers the device clock and time-zone moves of new-record defaults (Breeding Date, care Entry date, Task due date), expected kindling and auto-scheduled task dates, print `Generated`/`Issued` footers on Pedigree, Birth Certificate and Breeding Certificate, task `Today`/`Due`/`Overdue` words, and the clock-skew warning; those rows are skipped here. New in this page: UTC-timestamp slices that show or save a wrong day, raw-clock defaults outside shape 34, 12-hour/US-order displays, English month/day/week and US holiday assumptions, and file names built for print or download.

**Follow-up (2026-12-26):** the four raw-clock and filename rows below were triaged and fixed where the keeper can see a wrong day or time; the engine CSV row remains an open gap for Kim because it needs an engine package bump.

## PART 1 — FOR HUMANS

### Worst findings (wrong date or wrong day shown or saved — defects)

| Id | Screen | File and line | What a keeper sees or gets | Why it is wrong | Fixed |
| --- | --- | --- | --- | --- | --- |
| `LOCALE-PALPATION-UTC-DAY-1` | Breeding → Record births / counts (palpation result), Breeding ledger | `src/hooks/workspaceStore/useBreeding.ts:524` (with `ts = deps.nowIsoUtc()` at `:458`) | A palpation recorded without its own date is saved as `ts.slice(0, 10)`, the **UTC** day. At 8 PM Dec 26 in Chicago (UTC−6), the stored palpation date is **2026-12-27**, a future day. | A saved calendar day comes from a UTC timestamp slice, not the keeper's local day. | Fixed in `38b5b6e7f`. |
| `LOCALE-MEMO-UTC-DAY-1` | Memo (species memo footer `Last saved …`) | `src/components/SpeciesMemoScreen.tsx:659` | `Last saved Dec 27, 2026` when the keeper saved at 8 PM Dec 26 in Chicago. | `persistedUpdatedAt.slice(0, 10)` takes the UTC day of an instant. | Fixed in `38b5b6e7f`. |
| `LOCALE-BINDER-UTC-DAY-1` | Printed/exported Species Binder (certificate footer `Generated`, overview `Memo Pad (Updated …)`, header date) | `src/domain/binder.ts:429`; `src/domain/binderSections.ts:385`, `:489` | Binder printed at 8 PM Dec 26 Chicago reads `Generated 2026-12-27` and `Updated Dec 27, 2026`. | `nowIsoUtc().slice(0, 10)` and `memoUpdatedAt.slice(0, 10)` are UTC days. | Fixed in `38b5b6e7f`. |
| `LOCALE-VETDOCS-DUE-UTC-DAY-1` | Health / Vet Docs backup reminder (`Next N-day reminder scheduled for …`) | `src/domain/healthReference.ts:1130` | Marked backed up at 8 PM Dec 26 Chicago (2026-12-27T02:00Z) with a 7-day interval: the next due instant is 2027-01-03T02:00Z, whose local day is **Jan 2**, but the line reads `Next 7-day reminder scheduled for 2027-01-03`. | `nextDueAtIso.slice(0, 10)` is a UTC day, shown unlabelled as a date. | Fixed in `38b5b6e7f`. |
| `LOCALE-FEED-PURGED-UTC-DAY-1` | Feed Ledger → Inventory (`Tag photo biosecurity-purged on …`) and Feed batch CSV export (`Purged …`) | `src/components/feed-ledger/FeedLedgerInventoryTab.tsx:316`; `src/domain/feedInventory.ts:694` | Purge done at 8 PM Dec 26 Chicago reads `purged on Dec 27, 2026` on screen and `Purged 2026-12-27` in the CSV. | `tagPhotoPurgedAtIso.slice(0, 10)` is a UTC day. | Fixed in `38b5b6e7f`. |
| `LOCALE-REPORTS-FALLBACK-UTC-DAY-1` | Reports (generated reports, report print and CSV) when a real date field is empty | `src/domain/reportGenerators/reports/stockReports.ts:316`, `incomeReports.ts:54/139/151/248`, `healthReports.ts:321`, `weightReports.ts:54` | A report falls back to `a.updatedAt.slice(0, 10)` (UTC day of the last edit) for cull, sold, deceased or latest-weight dates; an edit at 8 PM Dec 26 Chicago reports **Dec 27**. | Fallback dates are UTC slices of timestamps, not local days. | Fixed in `38b5b6e7f`. |
| `LOCALE-IMPORT-FUTURE-UTC-DAY-1` | Import preview warnings (`future birth date …`) | `src/domain/importers/conflictResolver.ts:990`, `:1027` | At 8 PM Dec 26 Chicago, an imported animal born **today, Dec 26**, is not warned (UTC is Dec 27), but a keeper in a zone ahead of UTC importing a birth date of their local today can be warned against the UTC day. The check uses the UTC day, not the keeper's day. | `today = nowIsoUtc().slice(0, 10)` compares a local birth date with a UTC day. | Fixed in `38b5b6e7f`. |

### Grouped table — every keeper-reachable locale or clock assumption

Rows are grouped worst first: A wrong day shown or saved; B raw-clock or UTC-based defaults outside shape 34; C 12-hour clock or US slash order; D English month/day/week names and US holidays; E print and file names.

#### A. Wrong day shown or saved (UTC timestamp slice)

| File and line | Produces on screen or in a file | Assumes | Keeper in another country or on a 24-hour clock sees |
| --- | --- | --- | --- |
| `src/hooks/workspaceStore/useBreeding.ts:524` | Saved palpation date when no date is typed (`ts.slice(0, 10)`) | UTC day of `nowIsoUtc()` is the keeper's day | Wrong day saved (one day ahead in evening west of UTC); see `LOCALE-PALPATION-UTC-DAY-1` |
| `src/components/SpeciesMemoScreen.tsx:659` | Memo footer `Last saved <date>` | UTC day of `memoUpdatedAt` | Wrong day in evening west of UTC; see `LOCALE-MEMO-UTC-DAY-1` |
| `src/domain/binder.ts:429`, `src/domain/binderSections.ts:385`, `:489` | Binder `Generated <date>`, certificate footer `Generated YYYY-MM-DD`, `Memo Pad (Updated <date>)` | UTC day (`nowIsoUtc().slice(0, 10)`, `memoUpdatedAt.slice(0, 10)`) | Wrong day west of UTC; see `LOCALE-BINDER-UTC-DAY-1` |
| `src/domain/healthReference.ts:1130` | Vet Docs reminder detail `Next N-day reminder scheduled for <YYYY-MM-DD>` | UTC day of the next due instant | Wrong day west of UTC; see `LOCALE-VETDOCS-DUE-UTC-DAY-1` |
| `src/components/feed-ledger/FeedLedgerInventoryTab.tsx:316`, `src/domain/feedInventory.ts:694` | Purged date on screen and in feed CSV | UTC day of `tagPhotoPurgedAtIso` | Wrong day west of UTC; see `LOCALE-FEED-PURGED-UTC-DAY-1` |
| `src/domain/reportGenerators/reports/stockReports.ts:316`, `incomeReports.ts:54/139/151/248`, `healthReports.ts:321`, `weightReports.ts:54` | Report cull, sold, deceased and latest-weight dates when the real field is empty | UTC day of `updatedAt` | Wrong day west of UTC; see `LOCALE-REPORTS-FALLBACK-UTC-DAY-1` |
| `src/domain/importers/conflictResolver.ts:990`, `:1027` | Import preview `future birth date` warning | UTC day is today | Warning can disagree with the keeper's local day; see `LOCALE-IMPORT-FUTURE-UTC-DAY-1` |

#### B. Raw device clock, UTC clock or local time with no zone

| File and line | Produces on screen or in a file | Assumes | Keeper in another country or on a 24-hour clock sees |
| --- | --- | --- | --- |
| `src/domain/calendarImportSample.ts:78` (`compactDayOffsetIso`) | Sample calendar events dated from today in the Calendar Import sample | Raw device clock (`new Date()`), not the skew-adjusted `todayDateIso()` | Sample dates move with a wrong device clock; shape 34's clock work does not cover this path |
| `packages/engine/src/features/csv-exporter/csvExporter.ts:59` (`localDateSlug`, used by `exportRecordsToCsv` via `src/app/pedigreeAppWiring.ts:445`) | Dated CSV export file name when no date slug is passed | Raw device clock (`new Date()`), not the app's skew-adjusted today | Export file name can carry the wrong day when the device clock is off |
| `src/domain/syncAndExports.ts:1142` (`formatTimestampedBackupSlug`) | Backup, error-log, ideas and fault file names `…-YYYY-MM-DD-HHmmss` (used by Hub backup, Diagnostics, Crash boundary, Development, Ideas) | Device local time zone and clock (skew-adjusted clock, no zone in the name) | File name shows the device's local date/time with no zone; two devices in different zones name the same instant differently |
| `src/components/FactoryResetPanel.tsx:74` | Pre-reset backup file name `pedigree-before-reset-<UTC ISO>.JSON` | UTC clock for a file name | Evening west of UTC gives a file named with tomorrow's date |
| `src/components/AdminBuildStamp.tsx:144-150` (`formatBuiltAt`) | Settings Admin build stamp `built YYYY-MM-DD HH:MM` | Device local time zone, 24-hour clock, no zone label | A keeper in another zone reads a different day/time than the UTC build time (compare `src/app/installerBuilds.ts:233` `formatUtc`, which labels `UTC`) |
| `src/domain/lostAndFound.ts:202` (`todayIso`) | Admin Lost & Found 30-day window counts | Raw device local day (`new Date()`), not `todayDateIso()` | Admin screen only; moves with a wrong device clock |

##### Follow-up status for the four raw-clock and filename rows

| Row | Wrong for a keeper? | Status |
| --- | --- | --- |
| `src/domain/calendarImportSample.ts:78` (`compactDayOffsetIso`) | Yes: the sample events moved with a wrong raw device clock instead of the app's skew-adjusted local day. | Fixed in `f8e7d262d`; uses `todayDateIso()` and `addDaysIso()`; test in `src/domain/__tests__/calendarImportSample.test.ts`. |
| `packages/engine/src/features/csv-exporter/csvExporter.ts:59` (`localDateSlug`) | Yes: the default CSV file name can carry a wrong day when the device clock is off. | Open gap for Kim: the engine is a separate repository and the pinned package needs a version bump; not changed here and no engine version bumped. |
| `src/components/FactoryResetPanel.tsx:74` | Yes: the pre-reset backup file name used the UTC clock, so an evening west of UTC showed tomorrow's date. | Fixed in `f8e7d262d`; uses `formatTimestampedBackupSlug()`; test in `src/components/__tests__/factoryResetPanel.test.tsx`. |
| `src/domain/lostAndFound.ts:202` (`todayIso`) | Yes: the Admin Lost & Found seen day and 30-day window moved with a wrong raw device clock. | Fixed in `f8e7d262d`; uses `nowEpochMs()` through the clock-skew-adjusted default; test in `src/domain/__tests__/lostAndFound.test.ts`. |

#### C. 12-hour clock and US slash date order

| File and line | Produces on screen or in a file | Assumes | Keeper in another country or on a 24-hour clock sees |
| --- | --- | --- | --- |
| `src/domain/backupStatus.ts:95-104` (`formatLocalDateTimeReadable`) | Hub backup panel and Settings `Last backup: …`, `Latest change: …`, plus row `detail` sentences | `en-US` `month: 'short'`, 12-hour `hour: 'numeric'` with AM/PM, device local zone, no zone label | `Dec 26, 2026, 8:30 PM` on a 24-hour clock; English month abbreviation; no time zone shown |
| `src/components/WipedStorageRecoveryModal.tsx:391`, `:406`, `:493` | Recovery modal backup-copy times and `Restore Backup Copy (…)` button | `en-US` default `toLocaleString`: `M/D/YYYY, h:mm:ss AM/PM` | `12/26/2026, 8:30:45 PM` — US month-first order and 12-hour clock |
| `src/components/UnifiedBackupVaultPanel.tsx:596`, `:631` | Backup vault copy time and delete confirmation | Same `en-US` `toLocaleString` format | Same US order and 12-hour clock |
| `src/components/SuggestionsBacklogScreen.tsx:830` | `Captured <M/D/YYYY, h:mm:ss AM/PM>` on an offline captured idea | Same `en-US` `toLocaleString` format | Same US order and 12-hour clock |
| `src/components/diagnostics/DiagnosticsLogViewer.tsx:212` | Log row time `h:mm:ss AM/PM` (UTC shown only when the row is expanded) | `toLocaleTimeString('en-US')` 12-hour clock, device local zone | 24-hour keeper reads AM/PM; the collapsed row has no zone label |
| `src/components/PromptsDirectoryScreen.tsx:405` | Admin prompts catalog `Checked <h:mm:ss AM/PM>` | `toLocaleTimeString('en-US')` 12-hour clock | 24-hour keeper reads AM/PM; no date shown |
| `src/components/HealthReferencePanel.tsx:709` via `src/domain/models/helpers.ts:1145-1164` (`formatIsoDateForDisplay`) | Vet Docs folder status `Scanned <M/D/YYYY>` | `toLocaleDateString('en-US')` default: US slash order; full timestamps use device local zone | `12/26/2026` — US month-first order; a date near midnight can differ from the UTC date of the scan stamp |
| `src/components/herd/AnimalProfileView.tsx:542` via `formatIsoDateForDisplay` | Profile `offloaded on <M/D/YYYY>` | Same US slash order | `12/26/2026` — US month-first order |
| `src/components/HealthReferencePanel.tsx:893` | Vet PDF file list modified date `M/D/YYYY` | `toLocaleDateString('en-US')` default | US month-first order |
| `src/app/ports/welcomeBackBackups.ts:26` | Getting Started welcome-back backup label `Rolling backup · <date>` | Device locale (`toLocaleDateString()` with no locale) — no fixed assumption | Follows the device's locale order; not a fixed assumption, noted for completeness |

#### D. English month/day names, month-first labels, Sunday-first week and US holidays

| File and line | Produces on screen or in a file | Assumes | Keeper in another country or on a 24-hour clock sees |
| --- | --- | --- | --- |
| `src/domain/models/helpers.ts:1118-1136` (`formatReadableDate`) | `Dec 26, 2026` on Herd, profile, Breeding ledger, Tasks, Calendar, Shows, Journal, Memo, CRM, Pedigree and certificate previews/PDFs, task/stock/tick print sheets, reports | `en-US` short month name and US order (month first); calendar dates rendered with `timeZone: 'UTC'` so the day itself does not move | `Dec 26, 2026` everywhere in English and month-first order; the day is correct |
| `src/components/hub/TidyPanel.tsx:40-49` (`formatDay`) | Tidy plan dates `Dec 26, 2026` | Duplicate of `formatReadableDate` format (`en-US`, short month, UTC day) | Same English month-first label |
| `src/components/calendar/MonthGrid.tsx:23` (`WEEKDAY_HEADERS`) | `Sun Mon Tue Wed Thu Fri Sat` column headers | Hard-coded English three-letter weekday names and Sunday-first week | English abbreviations and Sunday-first week |
| `src/components/calendar/MonthGrid.tsx:26-37` (`DAY_LABEL`, `monthGridDayLabel`) | Screen-reader name per day cell `Sat 26 December 2026, …` | `Intl.DateTimeFormat('en-GB')` fixed to English day-first long form, parsed at local noon | Screen-reader label is always English day-first, even on a non-English device |
| `src/domain/breedingCalendar.ts:376-398` (`getHolidaysForYear`) | Holiday markers on Breeding Calendar and Calendar: MLK Day, Presidents' Day, Memorial Day, Juneteenth, Columbus/Indigenous Peoples Day, Thanksgiving, July 4th, plus Easter, Halloween, Christmas and equinoxes/solstices | Standard US holiday list and English names | Non-US keepers see US holidays as fixed markers |
| `src/domain/breedingCalendar.ts:498-511`, `:781` | Calendar month heading `December 2026` | Hard-coded English `MONTH_NAMES` | English month names |
| `src/domain/journal.ts:69-90` (`formatJournalMonthLabel`), `:83`, `:292` | Journal month filter and group heading `December 2026` | Hard-coded English `MONTH_LABELS` | English month names |
| `src/components/JournalScreen.tsx:608` | Journal month filter option `All Months` | Hard-coded English wording; also listed under wording assumptions only | English label |
| `src/domain/scheduler.ts:106-107`, `:333-334`; rendered at `src/components/SchedulerGantt.tsx:1029` | Scheduler Gantt day headers `Sat`, month labels `Dec` | Hard-coded English `WEEKDAY_NAMES` and `MONTH_NAMES` | English abbreviations |
| `src/domain/feedManufacturerDirectory.ts:44`, `:60`, `:76`, `:92`, `:108`, `:124`, `:156`, `:172`, `:188`, `:204` | Feed hotline hours `Mon–Fri 8:00 AM–4:30 PM CT` / `ET` / `MT` | English day name, 12-hour AM/PM clock, US time-zone abbreviations in reference data | 12-hour clock and US zone names; M–F hours are not local to the keeper |

#### E. Strings built for a printed page or a file name

| File and line | Produces | Assumes | Keeper in another country or on a 24-hour clock sees |
| --- | --- | --- | --- |
| `src/domain/pdf/pedigreePdf.ts:493`; `src/domain/pdf/petBirthCertificatePdf.ts:229`; `src/domain/pdf/breedingCertificatePdf.ts:316`; `src/domain/syncExportBuilders.ts:439` | Pedigree `Generated <Dec 26, 2026>`, Birth/Breeding Certificate `Issued <Dec 26, 2026>` | `todayDateIso()` (skew-aware local day) formatted by `formatReadableDate` (`en-US`) | Day is the keeper's local day (shape 34 covers clock moves); the month word and order are English/US |
| `src/domain/taskListPrint.ts:260`, `:217`, `:240`; `src/domain/tasksScreenPrint.ts:135`, `:175`; `src/domain/stockSheetPrint.ts:159`, `:216`, `:235`; `src/domain/breedingTickSheetPrint.ts:207`, `:260`, `:278` | Printed sheet stamp and footer `Printed Dec 26, 2026`; task due labels `Due Dec 26, 2026` / `Today:` / `Overdue:` | `printedOnIso` defaults to `todayDateIso()`; `formatReadableDate` English month-first; date-only, no zone | Correct local day, English month-first label; no 24-hour time appears |
| `src/domain/printPageBox.ts:24-32` (`buildPrintFileName`) | Print file names `<workspace>-<species>-<kind>-<YYYY-MM-DD>.htm` | `printedOnIso` (local calendar day) | Date in the name is the keeper's local day; YYYY-MM-DD is international order |
| `src/domain/exporters/registry.ts:82-86` and call sites `:119`, `:173`, `:214`, `:243`, `:463`, `:500`, `:501`, `:788`, `:821`, `:972`, `:1013`; `src/components/EconomicsLedgerScreen.tsx:340`, `:352` | CSV/ZIP/JSON/XML export file names with `todayDateIso()` (local day) | Skew-aware local day, not UTC (comment at `:84` records the old UTC bug) | Date in the name is the keeper's local day; safe from a day shift |
| `src/domain/reportGenerators/exportFormats.ts:45` | Report CSV/HTML file names `<workspace>-<species>-<report>-<date>` | `generatedAtDateIso` or `todayDateIso()` | Date is the keeper's local day |
| `src/domain/journal.ts:351`, `:488` | Journal export header `Exported: <date>` and printed footer `Printed: <date>` | `todayDateIso()` + `formatReadableDate` | Correct local day, English month-first |
| `src/domain/syncExportBuilders.ts:147` and `:859-860` comment | Pedigree file name with date slug; emergency backup suffix `YYYY-MM-DD-HHmmss` | Date slug is `todayDateIso()`; suffix helper is documented in UTC/local time without a zone label | Date slug is local; timestamp suffix has no zone |
| `src/domain/binderSections.ts:385`, `src/domain/binder.ts:429` | Binder file/certificate footer date `YYYY-MM-DD` from UTC `nowIsoUtc()` | UTC day | Wrong day west of UTC in the evening; see `LOCALE-BINDER-UTC-DAY-1` |

### Checks and landing

Docs only: this page, its `docs/README.md` row, and its `docs/agent/LIVE_DOCS.txt` line. No app code, test, gate, budget, workflow, deploy file, `AGENTS.md` or keeper wording changed. No suite run. Landed through the Merge Train on the current `origin/main` tip.

**Next job this revealed:** `LOCALE-UTC-DAY-1` — make every displayed or saved calendar day come from the keeper's local calendar day instead of a UTC timestamp slice (palpation default, Memo `Last saved`, Binder `Generated`/`Updated`, Vet Docs reminder date, feed `Purged` date and CSV, report fallback dates, import future-date check), with one focused test per site.

## PART 2 — FOR AI / DEVELOPERS

- Sweep scope: `src/` non-test files and keeper-reachable `packages/engine/src/` features; patterns: `new Date(`, `Date.now()`, `toISOString()`, `toLocaleDateString`, `toLocaleTimeString`, `toLocaleString`, `Intl.*`, `getTimezoneOffset`, `slice(0, 10)`, hard-coded month/weekday arrays, and export/print filename builders.
- Date-only calendar fields (`YYYY-MM-DD`) use explicit `Date.UTC` arithmetic and are not wrong-day risks; the wrong-day rows above are all UTC timestamp slices or raw device-clock defaults.
- Safe by design and not defects: `formatReadableDate` renders pure dates with `timeZone: 'UTC'`; `getLocalDateSlug()` in `src/domain/exporters/registry.ts` already uses `todayDateIso()`; `formatUtc()` in `src/app/installerBuilds.ts` labels `UTC`; `.ics` builders (`src/domain/calendarExport.ts`, `packages/engine/src/features/ics-calendar/icsBuilder.ts`) use UTC stamps by format specification; `engine/codecs/icsStamp.ts` normalises to UTC with `Z`.
- Shape 34 overlap intentionally skipped: `todayDateIso()`-based new-record defaults, breed/due/auto-task dates, print `Generated`/`Issued` footers, task relative words, and the clock-skew warning (`CLOCK-REWIND-UNSEEN-1`, `CLOCK-SKEW-UNSEEN-OFFLINE-1`).
