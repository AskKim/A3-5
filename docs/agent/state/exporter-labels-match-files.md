SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — finding 6: an exporter card names the file its exporter makes, once

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Chat:** Freebuff `f605b31a` (`cf605b3`). **Branch:** `freebuff/f605b31a7dbca16af0c44f17`.
**Source:** `docs/agent/findings/KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md`, finding 6.
**Commit:** `1b8780287` (the label, the rule and the test); the record commit after it carries
this page.

The Formal Pedigree card said `Formal Pedigree (.HTM / PDF)`, showed a `.HTM` badge, and its button
read `Export Formal Pedigree (.HTM / PDF) (.HTM)`. The extension was listed twice, and PDF is not a
file that exporter makes — the browser's print dialog makes it.

### What a keeper sees now

| Before | After |
| --- | --- |
| Heading `Formal Pedigree (.HTM / PDF)` | Heading `Formal Pedigree` |
| Badge `.HTM` | Badge `.HTM` (unchanged) |
| Button `Export Formal Pedigree (.HTM / PDF) (.HTM)` | Button `Export Formal Pedigree (.HTM)` |

Every other card was already true and is unchanged. Nothing about the voice of a card changed, no card
was added, no exporter was added, and no format was added.

## PART 2 — FOR AI / DEVELOPERS

### What each exporter really made

Every exporter was run on the sample herd (`buildFullPredefinedSampleSnapshot()`, Rabbit scope, 5
generations, `appBaseUrl` set), and the file each one wrote was read:

| Exporter id | Card heading | Badge | File it made |
| --- | --- | --- | --- |
| `clean-csv` | Herd Roster Spreadsheet | `.CSV` | `copper-creek-rabbit-export-2026-12-15.csv` |
| `kindling-records-csv` | Kindling & Litter Records Spreadsheet | `.CSV` | `copper-creek-kindling-2026-12-15.csv` |
| `handover-pack` | Handover Pack | `.ZIP` | `copper-creek-rabbit-handover-2026-12-15.zip` |
| `formal-pedigree-htm` | Formal Pedigree | `.HTM` | `pedigree-nzr-101-5gen-2026-12-15.htm` |
| `shareable-pedigree-card` | Shareable Pedigree Card | `.HTML` | `pedigree-card-nzr-101.html` |
| `breeder-showcase-html` | Zero-Server Breeder Showcase & For-Sale Catalog | `.HTML` | `copper-creek-rabbit-for-sale-showcase-2026-12-15.html` |
| `binder-htm` | Printable Binder | `.HTM` | `copper-creek-rabbit-binder-2026-12-15.htm` |
| `pdf-report-dto-json` | Normalized Species Report DTO | `.JSON` | `workspace-report-rabbit-2026-12-15.json` |
| `calendar-ics` | Chores & Breeding Calendar | `.ICS` | `rabbit-tasks-2026-12-15.ics` |
| `herdboss-transfer-bundle` | HerdBoss Transfer Tables | `.ZIP` | `copper-creek-rabbit-herdboss-transfer-2026-12-15.zip` |
| `registry-worksheet-csv` | Breed Registry & Show Worksheets | `.CSV` | `copper-creek-rabbit-registry-worksheet-2026-12-15.csv` |

One mismatch: `formal-pedigree-htm` named PDF and listed `.HTM` twice.

### The change

| File | What changed |
| --- | --- |
| `src/domain/exporters/registry.ts` | The `formal-pedigree-htm` heading is `Formal Pedigree`. A comment says why the heading names no format. |
| `src/domain/exporters/exporterLabels.ts` (new) | `exporterButtonText` builds the button string the screen renders, `fileExtension` reads a produced file's extension, and `labelProblems` returns what is wrong with one card: a heading that names a format, a badge that disagrees with the file, or a button with two extensions. |
| `src/components/importExport/ExportersSection.tsx` | The button now calls `exporterButtonText`, so the string the test judges is the string a keeper sees. |
| `src/app/adminModuleReference.ts` | The hide note names the card `Formal Pedigree`, not the old heading. |
| `src/components/__tests__/backupExportSurfaces.render.test.tsx` | The gating test finds the heading by its new name. |
| `src/domain/__tests__/exporterLabelsMatchFiles.test.ts` (new) | Runs every exporter, records the file it made, and fails a card whose heading, badge or button disagrees with it. |

### Proof seen on this branch

- **Red first:** with the rule in place and the old heading, the new test failed with
  `formal-pedigree-htm: the heading "Formal Pedigree (.HTM / PDF)" names .HTM — the badge already
  shows the format, so a heading that names one lists it twice` and
  `formal-pedigree-htm: the button "Export Formal Pedigree (.HTM / PDF) (.HTM)" names 2 extension(s)`.
- **Green after the fix:** 4 tests pass; `exportersRegistry.test.ts` and
  `backupExportSurfaces.render.test.tsx` pass (26 tests across the three files).
- `npx tsc --noEmit` clean; `npm run build` exit 0; `npm run verify:chunks` PASS; `npm run verify:gates`
  PASS; `npm run audit:docs -- --check` 0 findings.

### Left for Kim (wording, not correctness)

- The walk's own suggestion was `Formal Pedigree (.HTM — print to PDF)`. That is a hint about the
  browser's print dialog, not a format claim, so this job did not add it.
- The animal page's own button still reads `.HTM / PDF`, and the print-photo toggles say
  `.HTM / PDF pedigree`. Those are not exporter cards; they are the pedigree preview surface, and the
  walk's P1 finding covers that button.
