SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — finding 6: exporter file names carry the keeper's local day

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Source:** `docs/agent/findings/KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md`, finding 6 ("Dates in
exporter filenames are UTC while backup names are local"). **Commit:** `623d25c66`.

A keeper exporting at 8 PM Central on Dec 14 saw `2026-12-15` in the file name, because the exporter
asked UTC for the date. Backup files already used the local day (`2026-12-14-195032`). Now every
exporter file name uses the keeper's own calendar day, the same one backups and printed pages use.

| File at 20:00 Central, Dec 14 | Before | After |
| --- | --- | --- |
| Herd Roster | `copper-creek-rabbit-export-2026-12-15.csv` | `copper-creek-rabbit-export-2026-12-14.csv` |
| Formal Pedigree | `pedigree-nzr-101-5gen-2026-12-15.htm` | `pedigree-nzr-101-5gen-2026-12-14.htm` |
| Calendar feed | `rabbit-tasks-2026-12-15.ics` | `rabbit-tasks-2026-12-14.ics` |
| Breeder Showcase | `copper-creek-rabbit-for-sale-showcase-2026-12-15.html` | `copper-creek-rabbit-for-sale-showcase-2026-12-14.html` |

The prefix, slug, extension and order of parts are the same as before.

### When the day turns

- **Just after local midnight** (00:05 local on Dec 15): the file is named `2026-12-15`. The new day
  starts at the keeper's own midnight.
- **Travel:** the name uses the device's time zone at the moment of export. If the phone is set to
  New York time, an 8 PM Central evening export gets New York's day. Flying west can repeat a
  calendar day and flying east across the date line can skip one; the name follows the device clock.
- **Ambiguity:** a single export is never ambiguous — it takes the device's current local calendar
  day. Daylight-saving fall-back repeats an hour (1–2 AM), not a date. The only repeated or skipped
  date comes from crossing the date line, and the simple honest choice is: always the device's local
  calendar day at the moment the file is written. The file name stores no time zone or offset.

## PART 2 — FOR AI / DEVELOPERS

### Where the date came from

One shared function, `getLocalDateSlug()` in `src/domain/exporters/registry.ts`, despite its name
returned `nowIsoUtc().slice(0, 10)`. It fed `clean-csv`, `kindling-records-csv`, `handover-pack`,
`binder-htm`, `pdf-report-dto-json`, `herdboss-transfer-bundle` and `registry-worksheet-csv`. Two
builders had their own UTC default: `buildIcsCalendarForTasks` (`src/domain/calendarExport.ts`) and
`buildBreederShowcaseFileName` (`src/domain/breederShowcase.ts`). The feature CSV helper
`buildDatedCsvFilename` (`src/features/csv-exporter/csvExporter.ts`) also defaulted to UTC.
`buildFormalPedigreeFileName`, `buildBinderFileName`, `buildCleanCsvExportFileName` and
`buildBreederShowcaseResult` already defaulted to `todayDateIso()` in `src/domain/models/helpers.ts`
— the local, clock-skew-adjusted day. Backups used local getters already.

### The change

| File | What changed |
| --- | --- |
| `src/domain/exporters/registry.ts` | `getLocalDateSlug()` now returns `todayDateIso()`; `nowIsoUtc` import dropped. |
| `src/domain/calendarExport.ts` | The feed filename stamp is `todayDateIso()`. |
| `src/domain/breederShowcase.ts` | `buildBreederShowcaseFileName` default and fallback are `todayDateIso()`. |
| `src/features/csv-exporter/csvExporter.ts` | `buildDatedCsvFilename` defaults to a local `YYYY-MM-DD` from Date getters (the feature layer cannot import `@domain`). |
| `src/domain/__tests__/exporterFilenameLocalDate.test.ts` (new) | Freezes the clock with fake timers under `TZ=America/Chicago` at 20:00 Central (already the next UTC day), runs every built-in exporter and requires the local date; also checks local midnight, name shape and the other three builders. |

A new exporter that puts a date in its name is caught by this test: if it takes the date from UTC,
its file name shows `2026-12-15` at 20:00 Central and the test fails.

### Proof seen on this branch

- **Red first:** at 20:00 Central, `clean-csv: copper-creek-rabbit-export-2026-12-15.csv` and
  `inventory-export-2026-12-15.csv` failed against `2026-12-14`.
- **Green after:** `exporterFilenameLocalDate.test.ts` 4/4; exporter and related suites 73 tests
  across 9 files; `npx tsc --noEmit` 0; `npm run build` 0; `verify:chunks` PASS; `verify:gates` PASS;
  `audit:docs --check` 0 findings.

### Left for Kim

- Backup file names keep their local timestamp (`2026-12-14-195032`); they were already local and
  are not an exporter.
- Date-based `.ics` names for one task or one show use that task's or show's own date, not today's;
  that is unchanged.
