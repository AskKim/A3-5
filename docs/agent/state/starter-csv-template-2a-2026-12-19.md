SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — starter CSV template button in 2A, 2026-12-19

**Last-Edited Timestamp:** 2026-12-20
**Job:** keeper first-hour finding 1, the small screen fix only: put "Download Starter CSV Template" beside "Import Herd (.CSV)" in section 2A.
**Base:** fresh `main` `86384190d` from `AskKim/A3-5`.
**Chat / branch:** Freebuff chat `4e111c73885c7eb75a6d60ac`, branch `freebuff/4e111c73885c7eb75a6d60ac`.

## PART 1 — FOR HUMANS

A keeper with a paper rabbit herd book saw the starter spreadsheet button only inside "2B · Other Platform Spreadsheets & JSON", while the door that takes that spreadsheet, "Import Herd (.CSV)", sat in "2A · Native Restore, Merge & Herd CSV". The button now sits beside that door in 2A and stays in 2B as well.

### What changed

- **One shared button:** `StarterCsvTemplateButton` is exported from `src/components/external-importer/ArchiveStagingSection.tsx` and rendered in both sections. No new code file or module.
- **One shared download:** `downloadStarterCsvTemplateFile` is exported from `src/components/external-importer/useExternalImporterBindings.tsx`, so 2A and 2B build and download the same file with the same notice. Wording is unchanged.
- **2A:** the button sits in a full-width two-column row with "Import Herd (.CSV)" (side by side on desktop, directly under it at 390 wide), and shows the same notice under the grid. The row renders only when `csvImportEnabled` is true, the same guard as the Import Herd door.
- **2B:** the same button stays in the staging controls; its own content is unchanged.
- No section heading, label, route, screen, prompt, scorecard, deploy file, budget, gate limit or `AskKim/Pedigree` was changed.

### Browser look (dev server, 390 × 844 and 1280 × 900)

- **390 × 844:** in 2A the buttons run Merge, Restore / Replace, Load .SQLITE File, Import Herd (.CSV), then Download Starter CSV Template at `x 33, y 483, 314 × 44` directly under Import Herd at `x 33, y 429, 314 × 44`; no horizontal overflow. Screenshot `starter-csv-template-2a-2026-12-19/390-2a-template.webp`.
- **1280 × 900:** Import Herd (.CSV) at `x 49, y 468, 581 × 44` and Download Starter CSV Template at `x 640, y 468, 581 × 44` share one row. Screenshot `starter-csv-template-2a-2026-12-19/1280-2a-template.webp`.
- **Download:** a real click on the 2A button at 390 wide downloaded `free-pedigree-starter-template.csv`; the 2A notice read "Downloaded free-pedigree-starter-template.csv with standard columns (Name, Ear_ID, Sex, DOB, Breed, Variety, Weight, Sire_ID, Dam_ID, Reg_No, GC_No) and 3 linked sample rows. Fill it out in Excel or Google Sheets, then upload it using Universal Pedigree / Spreadsheets." Browser console had no messages.

### Checks

- New render test in `src/components/__tests__/hubImportsPanel.render.test.tsx`: finds the heading "2A · Native Restore, Merge & Herd CSV", asserts the template button and Import Herd share a parent, clicks the 2A button and checks `downloadTextFile` gets the same filename, content and MIME type as `buildStarterCsvTemplate('Rabbit', speciesProfiles)` (`free-pedigree-starter-template.csv`, `text/csv;charset=utf-8`), and the 2A status notice appears.
- Focused suites: 8 files / 265 tests passed (hub imports render and states, external importer render, deep, date window, binding residuals, binding backlog residuals, hub modes).
- `npx tsc --noEmit` PASS; `npm run build` PASS; `npm run verify:chunks` PASS (105 chunks, 615 static edges, 0 cycles); `npm run verify:gates` PASS; `npm run verify:landing-tree` PASS; `npm run verify:wire-index` PASS; `git diff --check` clean.

## PART 2 — FOR AI / DEVELOPERS

- **Shared button:** `StarterCsvTemplateButton({ onDownload, className })` in `ArchiveStagingSection.tsx`; default class is the old 2B style, and 2A passes `HUB_CLASS_1` so its height, border and focus match the other 2A controls.
- **Shared handler:** `downloadStarterCsvTemplateFile(fallbackSpecies, activeSpeciesName, snapshot)` in `useExternalImporterBindings.tsx` builds `buildStarterCsvTemplate(targetSpecies, snapshot.speciesProfiles)`, calls `downloadTextFile(template.filename, template.content, 'text/csv;charset=utf-8')` and returns the notice sentence. The 2B hook handler and the new 2A handler in `HubImportsPanel.tsx` both use it; both clear the previous notice and show `describeExternalImportFailure('template', '', err)` in an alert on failure.
- **Test:** `downloadTextFile` is mocked through `vi.mock('../../utils/webFileActions', …)` with `vi.hoisted` in `hubImportsPanel.render.test.tsx`; the existing "keeps the external importer picker and the HerdBoss entry" test now scopes `Download Starter CSV Template` to `#external-platform-importer` because the page has two buttons with that name.
- **Landing:** commit `07c5bc17f`, landed on `main` in merge `d303f5ee4` through the Merge Train.
