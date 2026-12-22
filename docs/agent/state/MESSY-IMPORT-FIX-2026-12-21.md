# MESSY-IMPORT-FIX — 2026-12-21

## PART 1 — FOR HUMANS

Work order: AskKim/staging `plans/workorder-messy-import-1.yaml` (rows M1 to M6), built on fresh
`AskKim/A3-5` `origin/main` `f21d5b982`. Row M1 had already landed on `main` earlier the same day
as `6e7a2d22d` from chat `freebuff/76ea3e02d5a6ef96ebe83198`; this change reuses that landed
`sharedImportReaders.ts` and keeps its M1 sentences, adds M2 to M5, and folds the partial landed
M1 test into the one table-driven test of row M6.

## What changed

- **M1 (kept from landed `6e7a2d22d`)**: one shared weight and name reader in
  `src/domain/importers/sharedImportReaders.ts` for the external CSV, own herd CSV, JSON and
  HerdBoss doors. A date or text in Weight becomes 0 and prints
  `N weight value(s) were not numbers and were set to 0.` The ear-tag-as-name fallback stays and
  prints `The file had no name for N animal(s), so the ear tag was used.`
- **M2**: `pedigreeImportEngine.ts` counts rows that merge into an animal this import already made
  and exposes `duplicateRowCount`; `csvPedigreeImporter.ts` subtracts that from `animalsRead` for
  CSV and own CSV so diagnostics match the review list, and the preview prints
  `1 duplicate row was dropped for ear tag <tag>.` `herdBossTables.ts` warns before overwriting a
  duplicate animal ID row, with the same sentence naming the ear tag. The false "both were kept"
  sentence is gone for duplicates.
- **M3**: HerdBoss now reads birth dates through the shared helper and prints the same blank-date
  and month-first sentence the CSV door prints, once per animals table:
  `In "<file>", N birth date(s) could not be read and was left blank[, and M more could be day or
  month first and was/were read month first].`
- **M4**: the JSON reader normalizes keys with `normalizeColumnKey` like the CSV header mapper, so
  human-style keys (`Name`, `Ear Tag`, `Birth Date`, `Weight`, and similar) read the same as the
  camelCase keys. Refusal now says:
  `JSON file "<file>" contained no recognizable animal or pedigree objects. Use keys like name and
  earTag.`
- **M5**: `src/features/ics-calendar/icsReader.ts` keeps a non-empty unparseable DTSTART value as
  written, so `03/04/2023` is marked unreadable with the existing unreadable-date sentence instead
  of being treated as dateless.
- **M6**: `src/domain/__tests__/messyImportFixtures.test.ts` is one table-driven test over the
  eight fixtures in `docs/agent/findings/messy-imports-2026-12-21/inputs/`, calling the real readers
  named in the findings page. The landed partial `messyImportWeightAndName.test.ts` was folded into
  this table and removed, so there is one new test file.

## PART 2 — FOR AI / DEVELOPERS

### Red-first evidence

On the clean fresh base `origin/main` `f21d5b982` (with only landed M1 present), the table test
failed 6 of 8 rows and passed 2 (backup JSON and backup ZIP):
`Tests  6 failed | 2 passed (8)` (`/tmp/mi-red2.log`). The failing rows were external CSV, own CSV,
JSON, Title Case JSON, HerdBoss and the calendar `.ics`; then M2 to M5 made all 8 pass.

## Checks

- `npx vitest run src/domain/__tests__/messyImportFixtures.test.ts`: 8 passed (8).
- Focused suites over importers, CSV/HerdBoss/JSON flows and calendar: 22 files / 196 tests passed.
- `npm run lint` (`tsc --noEmit`): passed.
- `npm run verify:gates`: passed after regenerating modules, inventory, knowledge and agent config.
- `npm run verify:bundle-budget`: passed in both directions with no ceiling raised.
  Dev preview: 115 chunks, 673 edges, largest 370 KiB, precache 134 entries / 4950 KiB, boot 1216 KiB.
  Keeper: 107 chunks, 627 edges, largest 368 KiB, precache 127 entries / 4639 KiB, boot 1213 KiB.

## Files touched

- `src/domain/importers/sharedImportReaders.ts`
- `src/domain/importers/csvPedigreeImporter.ts`
- `src/domain/importers/herdBossTables.ts`
- `src/domain/importers/pedigreeImportEngine.ts`
- `src/features/ics-calendar/icsReader.ts`
- `src/domain/__tests__/messyImportFixtures.test.ts` (new); `messyImportWeightAndName.test.ts` (folded/removed)
- `src/domain/__tests__/universalPedigreeImporterFlows.test.ts` (JSON refusal pin)
- `src/domain/importers/README.md` (shared reader row)
- Generated docs: `MODULES.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md`, `AGENT_READING_MAP.md`

## For Bea — new keeper sentences to read

- `N weight value(s) were not numbers and were set to 0.` (M1, already on main)
- `The file had no name for N animal(s), so the ear tag was used.` (M1, already on main)
- `1 duplicate row was dropped for ear tag <tag>.` (M2, new; names the ear tag)
- `In "<file>", N birth date(s) could not be read and was left blank[, and M more could be day or
  month first and was/were read month first].` (M3, HerdBoss now uses the CSV sentence)
- `JSON file "<file>" contained no recognizable animal or pedigree objects. Use keys like name and
  earTag.` (M4, new refusal ending)
- The existing calendar unreadable-date sentence now also covers a US-style `03/04/2023` DTSTART.
