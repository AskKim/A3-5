SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# MESSY-5 unreadable Sex cell warning — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** `freebuff/0b7b38448c6638cd3bd5a21d`
**Branch:** `freebuff/0b7b38448c6638cd3bd5a21d`
**Base:** `origin/main` at `75aa2570c`
**Defect:** MESSY-5 in [`docs/agent/findings/MESSY_DATA_2026-12-16.md`](../findings/MESSY_DATA_2026-12-16.md)

## PART 1 — FOR HUMANS

- **Chat and plan:** this chat owns MESSY-5 only. No plan file was claimed.
- **Done:** a non-empty Sex cell the reader cannot understand no longer becomes `Unknown` in silence.
  The animal is kept, and the review, toast and Import receipt card all show one plain sentence:
  `In "number-as-word.csv", 1 sex value could not be read (for example "3") and was saved as Unknown.`
  Recognised sex words, an explicit `Unknown` and a blank cell stay warning-free.
- **In flight:** none. The fix commit is `1ea3a4af5`; the docs, state page and screenshots commit
  follows it.
- **Waits on whom:** the landing waits on a fresh `origin/main` tip whose checks are successful,
  then the Merge Train.
- **Files touched:** `src/domain/importers/pedigreeImportEngine.ts`,
  `src/domain/importers/csvPedigreeImporter.ts`,
  `src/components/external-importer/useExternalImporterBindings.tsx`,
  `src/components/ExternalImporterPanel.tsx`,
  `src/domain/__tests__/importMessyFiles.test.ts`,
  `src/components/__tests__/externalImporterPanel.render.test.tsx`, `KNOWLEDGE_BASE.md`, this page,
  the MESSY findings page, the two README index rows, the wire entry for `bo` and the regenerated
  wire index, and three screenshots under `docs/agent/state/messy-5-sex-warning-2026-12-16/`.
- **Next exact step:** land the branch through `npm run land` when the newest `origin/main` checks
  are green; if they are not, push the branch and report the tip.

## PART 2 — FOR AI / DEVELOPERS

- **Cause:** `importCsvPedigreeEntryPass1` in `src/domain/importers/csvPedigreeImporter.ts` read the
  Sex cell with `normalizeSexLoose(pickField(row, 'sex'))` (old line 363). `normalizeSexLoose` in
  `src/domain/importers/pedigreeImportEngine.ts` (lines 314-337) returns the `Unknown` fallback for
  any text its male/female regexes do not match, and the CSV warning block (old lines 480-500) had
  no branch for an unrecognised sex value. The receipt card in `ExternalImporterPanel.tsx` also
  showed only counts, not `preview.warnings`.
- **Fix:** `isUnreadableSexCell` (in `pedigreeImportEngine.ts`) returns true for a non-empty cell
  that is not a plain Unknown word and does not normalise to Male or Female. The CSV row loop counts
  those cells and keeps one sanitised sample; after the rows it pushes
  `In "<file>", <n> sex value(s) could not be read (for example "<sample>") and was/were saved as Unknown.`
  `ExternalImportReceipt` now carries `warnings: preview.warnings`, and the receipt card renders
  each warning as a line. The row is kept on purpose: one bad cell is not a bad animal, matching the
  reader's existing weight and date behaviour.
- **Red first:** `npx vitest run src/domain/__tests__/importMessyFiles.test.ts
  src/components/__tests__/externalImporterPanel.render.test.tsx` on unmodified main failed 2 tests:
  `expected [] to include 'In "number-as-word.csv", 1 sex value …'`, and the receipt card text
  contained no warning line. After the fix, 15 focused importer and panel files passed 194 tests.
- **Browser check:** built preview `assets/index-CXXcNjOg.js`, `commit: 1ea3a4af`, `builtAt:
  2026-12-16T16:45:50.957Z`, `dev: false`, at 390 × 844. Fresh Rabbit sample herd (293 sample
  animals), `number-as-word.csv` through the External Platform Importer: review showed `All 5
  columns are mapped.` and the sex warning; after `Merge 1 Animals Into This App` the receipt showed
  `Came in: 1 animal row from a 1-row file.` / `New animal added: 1.` / `Left out: 0 rows — every
  row had an animal name or ear tag.` plus the same sex warning; Herd showed `Number Sex` / `NUM-1` /
  `Unknown · New Zealand Red · Active`. Screenshots:
  `docs/agent/state/messy-5-sex-warning-2026-12-16/review-390.png`,
  `receipt-390.png`, `herd-390.png`.
- **Checks:** recorded in the landing handoff for this branch. No prompt, scorecard, deploy file,
  budget, ceiling, keep-off list or `AskKim/Pedigree` file was touched.
