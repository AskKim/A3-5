SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Pre-birth date doors — look job — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19
**Job:** look job from Bea, 2026-12-19 07:31 CST: look at every door for a pre-birth date limit that lives only in the browser date box, prove what is found with a test or a browser run, and open a defect id with a failing check for each bad date that saves.
**Chat / branch:** Freebuff chat, branch `freebuff/61d61a3395ed8dab67342250`.
**Base:** fresh `origin/main` `766fc1625` (`766fc1625`); working tree clean before this page.
**Scope:** app code and tests unchanged by the look job. This look job added this state page, one plan file with four `[TODO]` defect rows, both README rows and one wire entry.
**Fix jobs:** 2026-12-19 08:03 CST fixed `PRE-BIRTH-DATE-CARE-1` on fresh `origin/main` `58f149d2b` in commit `dde68a2de`; 08:25 CST fixed `PRE-BIRTH-DATE-PARENT-1` in commit `a2865cfad` (merged as `c51f61b96`); 09:45 CST fixed `PRE-BIRTH-DATE-KINDLING-1` and `PRE-BIRTH-DATE-RESTORE-1` in commit `5395bfa45`. All four defects are closed and the finished plan file is removed by the plan lifecycle. See the three fix sections below.

## PART 1 — FOR HUMANS

**The short answer:** at the look job the store did not hold the pre-birth date rule, and every named door that writes a record let a bad pre-birth date in. Four defects were recorded and all four are now fixed. The look-job findings and proof stay below:

| Defect ID | Severity | Door(s) that save the bad date | Failing check on fresh `766fc1625` | Status |
| --- | --- | --- | --- | --- |
| `PRE-BIRTH-DATE-CARE-1` | Medium | Herd care journal with its date box bypassed; Bench weight check (`Task Date`) | 2 tests failed: a Weight Check dated `2026-05-01` saved for an animal born `2026-06-01`, from `addCareLogAction` (`ok: true`, `savedWeight: 1200`) and from `commitBenchEntryAction` (`ok: true`, title `Bench Weight Check`). | **FIXED** in `dde68a2de`. |
| `PRE-BIRTH-DATE-KINDLING-1` | Medium | Litter outcome / task quick birth checkoff; kindling CSV import | 3 tests failed: a kindling dated `2026-06-05` for a dam born `2026-06-01` saved in `updateBreedingOutcomeAction` (`ok: true`, saved breeding birth `2026-06-05`, kit birth `2026-06-05`), in `completeBreedingTaskWithOutcomeAction` (`ok: true`, saved birth `2026-06-05`), and in `planKindlingImport` (imported birth `2026-06-05`, `skipped: []`). | **FIXED** in `5395bfa45`. |
| `PRE-BIRTH-DATE-PARENT-1` | Medium | Bench Quick Add; animal save action / animal editor; CSV or spreadsheet pedigree import | 3 tests failed: Bench Quick Add called `onSaveAnimal` with birth `2026-05-01` for a dam born `2026-06-01`; `saveAnimalAction` returned a saved id with birth `2026-05-01` and `damId: d1`; the CSV importer accepted `D-1:2026-06-01` and `K-1:2026-05-01` as a dam and her earlier-born kit with `warnings: []`. | **FIXED** in `a2865cfad`. |
| `PRE-BIRTH-DATE-RESTORE-1` | Medium | Restore / Replace from a JSON backup (same parser used by ZIP and SQLite restore paths) | 2 tests failed: fixture `15-weigh-in-before-birth.json` restored the care log at `2026-05-01` with `warnings: []`; an exported JSON backup restored a breeding birth `2026-05-01` and a kit birth `2026-05-01` before the dam born `2026-06-01` with `warnings: []`. | **FIXED** in `5395bfa45`. |

At the look job no door refused all three bad dates. All four defects are fixed now; what held then is named under **What holds today** below.

### Fix job 2026-12-19 08:25 CST — `PRE-BIRTH-DATE-PARENT-1` fixed

**Status: FIXED** on fresh `origin/main` `c51f61b96`, landed through the Merge Train. No new defect id opened.

- **Shared rule:** `parentBirthOrderMessage` in `src/domain/models/animalEditorGuards.ts` refuses a birth date before a chosen sire or dam with one plain sentence: `Birth date 2026-05-01 is before its Dam Daisy (born 2026-06-01). Fix the birth date or choose another parent.`
- **Store:** `saveAnimalAction` checks the chosen sire and dam before any write, calls `deps.notify` with that sentence and returns `null`; nothing is saved.
- **Bench Quick Add and animal editor:** both run the same rule before `onSaveAnimal`/`onSave`, show the sentence in the form alert and keep every typed value.
- **CSV / spreadsheet import:** chose to **accept the rows and add a warning** (not skip the row), because a warning lets the keeper keep the imported record and fix the exact wrong date. One warning per bad pair names the animal, the parent and both dates: `"Early Kit" (born 2026-05-01) is born before its Dam "Daisy" (born 2026-06-01). One of the two birth dates is wrong.`
- **Red first:** 5 checks named `PRE-BIRTH-DATE-PARENT-1` failed on `c51f61b96` — store dam and sire saves returned ids and wrote, Bench Quick Add called `onSaveAnimal`, the editor called `onSave`, and the CSV import kept rows with `warnings: []`. After the fix the 5 focused files (`animalsCrud.test.ts`, `benchQuickAddModal.render.test.tsx`, `animalEditorModalRefusals.render.test.tsx`, `csvSelfExportRoundTrip.test.ts`, `editorValidation.test.ts`) passed **87 tests**.
- **Budget:** PASS both directions with no ceiling raised — dev preview 4955 KiB, keeper 4589 KiB. Repeated field-label/input classes in the touched screens were folded into constants with no visual change, and the store check is inline so no new chunk joined.
- **Files:** `src/domain/models/animalEditorGuards.ts`, `src/hooks/workspaceStore/useAnimalsCrud.ts`, `src/components/AnimalEditorModal.tsx`, `src/components/herd/AnimalEditorSections.tsx`, `src/components/bench/BenchQuickAddModal.tsx`, `src/domain/importers/csvPedigreeImporter.ts`, `src/domain/importers/pedigreeImportEngine.ts`, the four new checks and this page/plan/wire entry.

### Fix job 2026-12-19 09:45 CST — `PRE-BIRTH-DATE-KINDLING-1` and `PRE-BIRTH-DATE-RESTORE-1` fixed

**Status: FIXED** in commit `5395bfa45` on fresh `origin/main` `b7c60bc86`, landed through the Merge Train. No new defect id opened.

- **Shared rule (kindling):** `kindlingBeforeParentBirthMessage` in `src/domain/models/breedingDateRules.ts` refuses a kindling date before its dam's or sire's birth date with one plain sentence: `Kindling date 2026-05-05 is before its Dam Doe (born 2026-06-01). Pick a later kindling date.`
- **Store and planner:** `updateBreedingOutcomeAction` and `completeBreedingTaskWithOutcomeAction` return `false`, call `deps.notify` with that sentence and write nothing (the task stays open); the task checkoff resolves the birth date and checks it before the task is marked complete. `planKindlingImport` skips the row and puts the sentence in `skipped[].reason`. The existing blank, before-bred, future, due-before-bred and weaning-before-kindling refusals are unchanged.
- **Restore policy:** keep the data and name the bad dates — nothing a keeper saved is dropped. `collectPreBirthDateWarnings` in `src/domain/workspaceBackupParsing.ts` returns keeper-facing sentences naming both dates for each care log before its animal's birth, each breeding kindling before a parent's birth, and each animal born before its chosen dam or sire. `parseWorkspaceBackupJsonWithStamp` adds them to `readWarnings`; `inspectSnapshotBeforeRestorePure` returns them as `preBirthDateWarnings`, and `HubImportsPanel` lists them in the Pre-Restore Inspector under `Dates before birth in this file — kept as written:`. The check lives in shared parsing and inspection, not in a screen.
- **Red first:** 8 checks failed on `b7c60bc86`: 4 in `breeding.test.ts` (litter outcome saved and created kits, task checkoff saved, kindling CSV planner imported, and the sire case saved), 2 in `importMessyFiles.test.ts` (`15-weigh-in-before-birth.json` had `readWarnings: []` and the exported backup with a kindling and child birth before the dam had `readWarnings: []`), 1 in `archiveInspector.test.ts` (no `preBirthDateWarnings`) and 1 in `hubImportsPanel.render.test.tsx` (the Inspector did not name the dates). After the fix the 13 focused files passed **211 tests**.
- **Date note:** the look job wrote "kindling `2026-06-05` for a dam born `2026-06-01`"; June 5 is after June 1, not before it. The red-first checks use true before-birth dates: kindling `2026-05-05` for a dam born `2026-06-01`, and kindling `2026-06-01` for a sire born `2026-06-02`.
- **Files:** `src/domain/models/breedingDateRules.ts`, `src/hooks/workspaceStore/useBreeding.ts`, `src/domain/importers/kindlingCsvImport.ts`, `src/domain/workspaceBackupParsing.ts`, `src/domain/syncAndExports.ts`, `src/domain/archiveInspector.ts`, `src/components/hub/HubImportsPanel.tsx`, the test files and this page/plan/wire entry.
- **Checks after the fix:** focused 13 files / 211 tests PASS; `npx tsc --noEmit` PASS; `npm run lint:code` 0 errors; docs/wire/plan checks, bundle budget and gates results are recorded in the wire entry.

### Door-by-door result

All rows below are the look job's findings on `766fc1625`; every door is now fixed — see the fix sections above.

| Door | Real code path looked at | What holds today | Result and failing check |
| --- | --- | --- | --- |
| Herd care journal, date box bypassed | `HerdCareJournal.tsx:230-269`: `Entry date` input has `min={activeAnimal.birthDateIso}` and `max={todayDateIso()}`. The form `onSubmit` checks only the weight for `Weight Check` and calls `submitCareLog`; `HerdScreen.tsx:1029-1068` sends `logDateIso` straight to `store.addCareLog`; `useCareLogActions.ts:71-145` saves the draft with no date check. | The browser date picker offers no date before birth or after today. | **FAIL** — `addCareLogAction` saved a `Weight Check` dated `2026-05-01` for an animal born `2026-06-01` with weight `1200` (`ok: true`, `savedDates: ['2026-05-01']`). A bypassed browser limit has no submit or store check behind it. |
| Bench weight check | `BenchScreen.tsx:545-557`: `Task Date` input has no `min` or `max`. `BenchScreen.tsx:422-445`: `handleCommit` sends `dateIso: entryDateIso` to `commitBenchEntry`. `domain/bench.ts:294-297`: `buildBenchCommitPlan` accepts any `YYYY-MM-DD` shape, otherwise today. `useCareLogActions.ts:151-244`: `commitBenchEntryAction` writes the plan with no date comparison. | Nothing for this door. | **FAIL** — `commitBenchEntryAction` saved `title: Bench Weight Check` at `2026-05-01` for an animal born `2026-06-01` (`ok: true`). |
| Litter outcome and task quick birth form | `LitterOutcomeModal.tsx:262-273`: actual birth date input has no `min`/`max`. `useBreedingBindings.tsx:923-956`: form refuses blank birth date, kindling before bred date, kindling after today, due before bred, and weaning before kindling; it does not compare the kindling date with the dam or sire birth date. `useBreeding.ts:169-430` `updateBreedingOutcomeAction` and `useBreeding.ts:498-760` `completeBreedingTaskWithOutcomeAction` save `actualBirthDateIso` and create kits with that date without a date check. `SpeciesHubBlocks.tsx:920-947` sends the quick birth date straight to `completeBreedingTaskWithOutcome`. | The Litter outcome form refuses blank, before-bred and future kindling dates. | **FAIL** — `updateBreedingOutcomeAction` saved `actualBirthDateIso: '2026-06-05'` and created a kit with `birthDateIso: '2026-06-05'` for a dam born `2026-06-01`; `completeBreedingTaskWithOutcomeAction` also saved `savedBirth: '2026-06-05'` with `ok: true`. |
| Kindling CSV import | `domain/importers/kindlingCsvImport.ts:117-174`: the reader matches sire and dam in the herd and refuses a missing parent; it copies `Kindled_Date` into `actualBirthDateIso` with no date check. `planKindlingImport` (`:190-240`) returns those records; `KindlingCsvImportCard.tsx:49-60` calls `onSave(plan.records)` and `useBreeding.ts:891` saves each breeding record. | Rows whose sire or dam is not in the herd are skipped. | **FAIL** — `planKindlingImport` imported a row kindled `2026-06-05` for a dam born `2026-06-01`: `importedBirths: ['2026-06-05']`, `skipped: []`. |
| Bench Quick Add | `BenchQuickAddModal.tsx:154-191`: `handleSubmit` checks only a name/tattoo and the weight, then calls `onSaveAnimal(draft)`. The `Birth Date` input (`:291-301`) has no `min`/`max`; a chosen dam/sire or recent litter can fill the date or parent. `routes/bench.tsx:37` wires it to `store.saveAnimal`; `useAnimalsCrud.ts:83-200` `saveAnimalAction` has no parent-birth-order check. | Name/tattoo required; weight format checked. | **FAIL** — the modal called `onSaveAnimal` with `birthDateIso: '2026-05-01'`, `damId: 'd1'` (`calls: 1`) for a dam born `2026-06-01`; `saveAnimalAction` returned a saved id with `savedBirth: '2026-05-01'`, `savedDamId: 'd1'`. |
| Animal editor form / animal save | `AnimalEditorModal.tsx` uses a future-birth guard only (`animalEditorGuards.ts:25-27` `futureBirthDateMessage`) and `speciesAgeWarning`; no parent-birth-order check was found. `saveAnimalAction` (`useAnimalsCrud.ts:83-200`) has none. | Future birth date is refused by the editor guard. | **FAIL** — `saveAnimalAction` saved the earlier-born child as shown in the Bench Quick Add store check. |
| CSV or spreadsheet pedigree import | `UniversalPedigreeImporter.parse` → `csvPedigreeImporter.ts` reads birth dates (`:361-383`) and resolves parent links; `herdBossTables.ts:416-448` dates inline Herd Boss birth and weaning weights from the animal's own birth date. | Impossible or unreadable calendar dates are blanked and counted; parent links resolve. | **FAIL** — exporting a dam born `2026-06-01` and her kit born `2026-05-01` through `exportAnimalsCsv` and parsing it back through `UniversalPedigreeImporter.parse` accepted both (`['D-1:2026-06-01', 'K-1:2026-05-01']`) with `warnings: []`. The Herd Boss inline weight path has no pre-birth date because it uses the animal's own birth date; the universal CSV/TSV/pipe spreadsheet path fails. |
| Restored backup | `workspaceBackupParsing.ts`: animal `birthDateIso` (`:557-563`), breeding `actualBirthDateIso` (`:722-724`), and care-log `dateIso` (`:800-803`) are read without a cross-record date check. `syncAndExports.ts:877-939` returns `readWarnings` only for unreadable values; `archiveInspector.ts:169,250` puts data-health issues into `healthIssueCount`; `HubImportsPanel.tsx:573-578` shows that count, not a refusal. | Data health reports `CARE_LOG_BEFORE_BIRTH` (`dataHealthCheck.ts:395-428`) and `PARENT_BORN_AFTER_CHILD` (`:483-506`) as warnings only; it has no kindling-before-dam-birth check. | **FAIL** — fixture `docs/fixtures/edge-cases/15-weigh-in-before-birth.json` restored `careLogs` dated `2026-05-01` for an animal born `2026-06-01` with `warnings: []`; an exported JSON backup restored `actualBirthDateIso: '2026-05-01'` and kit birth `2026-05-01` before the dam born `2026-06-01` with `warnings: []`. Restore does not block; the Pre-Restore Inspector only counts health issues. |

### What holds today

- The Herd care journal `Entry date` date box sets `min` to the animal birth date and `max` to today (`HerdCareJournal.tsx:264-265`). This is a browser picker limit; no submit check or store check backs it.
- The Litter outcome form refuses a blank kindling date, a kindling before the breeding date, a kindling after today, a due date before breeding, and weaning before kindling (`useBreedingBindings.tsx:923-956`). It does not refuse a kindling before the dam birth.
- Data health warns about `CARE_LOG_BEFORE_BIRTH` and `PARENT_BORN_AFTER_CHILD`, and leaves the rows in place. It does not warn about a kindling before the dam birth.
- The Pre-Restore Inspector computes `healthIssueCount` with `analyzeWorkspaceDataHealth` and shows one count. It does not list the dates, refuse the backup, or stop a restore.
- Herd Boss spreadsheet inline birth and weaning weights are dated from the animal's own birth date or weaning day, so that path does not create an earlier-than-birth care log.
- After the fix jobs: the store actions and kindling CSV planner refuse a kindling dated before the dam or sire birth with `kindlingBeforeParentBirthMessage`; restore keeps the data and `collectPreBirthDateWarnings` names each bad date in `readWarnings` and the Pre-Restore Inspector.

### Proof: failing checks

The temporary probe file `src/domain/__tests__/preBirthDateLook.probe.test.tsx` was run on fresh `766fc1625` and then removed; no failing test is committed (the baseline list is empty and may not gain rows). Command:

```text
npx vitest run src/domain/__tests__/preBirthDateLook.probe.test.tsx --reporter=verbose
```

Result: **1 test file failed, 10 tests failed (10), exit 1**. Observed values:

| Check name | Expected refusal | Received on `766fc1625` |
| --- | --- | --- |
| `PRE-BIRTH-DATE-CARE-1` Herd care-log action saves a Weight Check dated before the animal birth | `ok: false`, `savedDates: []` | `ok: true`, `savedDates: ['2026-05-01']`, `savedWeight: 1200` |
| `PRE-BIRTH-DATE-CARE-1` Bench weight check saves a Task Date before the animal birth | `ok: false`, `savedDates: []` | `ok: true`, `savedDates: ['2026-05-01']`, `title: 'Bench Weight Check'` |
| `PRE-BIRTH-DATE-KINDLING-1` Litter outcome action saves a kindling date before the dam birth and dates kits with it | `ok: false`, no saved birth or kit birth | `ok: true`, `savedBirth: '2026-06-05'`, `kitBirth: '2026-06-05'` |
| `PRE-BIRTH-DATE-KINDLING-1` Task checkoff birth outcome saves a kindling date before the dam birth | `ok: false`, `savedBirth: undefined` | `ok: true`, `savedBirth: '2026-06-05'` |
| `PRE-BIRTH-DATE-KINDLING-1` Kindling CSV import accepts a row kindled before the dam birth | `importedBirths: []`, line 2 skipped | `importedBirths: ['2026-06-05']`, `skipped: []` |
| `PRE-BIRTH-DATE-PARENT-1` Bench Quick Add submits a birth date before the chosen dam birth | `calls: 0` | `calls: 1`, `birthDateIso: '2026-05-01'`, `damId: 'd1'` |
| `PRE-BIRTH-DATE-PARENT-1` Animal save action accepts a birth date before the dam birth | `savedId: null` | `savedId: '<uuid>'`, `savedBirth: '2026-05-01'`, `savedDamId: 'd1'` |
| `PRE-BIRTH-DATE-PARENT-1` CSV/spreadsheet pedigree import accepts a child born before its dam | `accepted: []`, parent warning | `accepted: ['D-1:2026-06-01', 'K-1:2026-05-01']`, `warnings: []` |
| `PRE-BIRTH-DATE-RESTORE-1` Restored JSON backup keeps a weigh-in before birth and says nothing | `restoredLogs: []`, warning | `restoredLogs: ['2026-05-01']`, `warnings: []` |
| `PRE-BIRTH-DATE-RESTORE-1` Restored JSON backup keeps kindling and child birth before the dam birth | no restored breeding or child birth, warning | `restoredBreeding: '2026-05-01'`, `restoredChild: '2026-05-01'`, `warnings: []` |

## Fix — PRE-BIRTH-DATE-CARE-1 (2026-12-19 08:03 CST)

**Status:** Fixed in commit `dde68a2de` on fresh `origin/main` `58f149d2b`, landed with this page. `PRE-BIRTH-DATE-PARENT-1` was closed in `a2865cfad`; `PRE-BIRTH-DATE-KINDLING-1` and `PRE-BIRTH-DATE-RESTORE-1` were closed in `5395bfa45`.

**What changed:** the store now refuses the save, not only the browser date box.

- `src/domain/models/helpers.ts` holds one shared pure guard, `recordDateRefusalMessage(recordDateIso, birthDateIso, todayIso = todayDateIso())`. It returns `That date is before this animal's birth date of YYYY-MM-DD. Pick a later date.` for a date before birth, `That date is after today.` for a date after today, and `null` for a good date; blank or malformed dates fall back to today.
- `addCareLogAction` (`src/hooks/workspaceStore/useCareLogActions.ts`) finds the animal, calls the guard, and returns `false` without saving a log or animal, writing outbox ops, reloading or notifying when the date is refused.
- `commitBenchEntryAction` calls the same guard and returns `{ ok: false, animalId, summary: [], reason }` without building or saving the Bench plan.
- `HerdCareJournal` (`src/components/herd/HerdCareJournal.tsx`) checks the date in the form `onSubmit` (so a bypassed date box is caught), shows the sentence in the inline `role="alert"` refusal beside the form action, and leaves the typed weight and entry date in place. The cancel path still leaves fields untouched.
- `BenchScreen` (`src/components/BenchScreen.tsx`) shows `result.reason` through the existing `ActionNotice` beside Save Entry, keeps the weight and Task Date on refusal, and adds `min={activeRow?.animal.birthDateIso}` to the `Task Date` box.

**Red-first failures before the fix (2026-12-19, source at `58f149d2b`):** adding the tests first made 7 tests fail and 47 pass across the three focused files; all 7 carried `PRE-BIRTH-DATE-CARE-1`: 4 in `src/hooks/__tests__/careLogActions.test.ts` (both `addCareLogAction` and `commitBenchEntryAction` saved pre-birth and after-today dates, returning true/ok instead of false/reason), 1 in `src/components/__tests__/herdScreenResiduals.render.test.tsx` (the Herd form saved with no alert), and 2 in `src/components/__tests__/benchScreenFlows.render.test.tsx` (`Task Date` had no `min`, and the refusal showed the generic save failure instead of the date sentence).

**Checks after the fix:**

- Focused suites `src/hooks/__tests__/careLogActions.test.ts`, `src/components/__tests__/herdScreenResiduals.render.test.tsx`, `src/components/__tests__/benchScreenFlows.render.test.tsx` and `src/components/herd/__tests__/editorValidation.test.ts`: 4 files / 61 tests pass; `npx tsc --noEmit` passes.
- `npm run verify:bundle-budget`: PASS in both directions — dev preview (base `/A3-5/`) 115 chunks / 136 precache entries / 4955 KiB with index 372 KiB; keeper (base `/`) 107 chunks / 127 precache entries / 4590 KiB with index 371 KiB. No ceiling, budget, gate, `release.yml`, live deploy or master prompt changed.
- `npm run verify:gates`: PASS on the final tree.
- Docs and wire checks run after updating this page, both README rows, the plan row and the wire entry: `verify:plans`, `verify:remaining-work`, `verify:wire`, `verify:wire-index`, `verify:readmes`, `verify:agent-doc-links`, `audit:docs -- --check`, `verify:landing-tree` and `git diff --check` pass.

**Housekeeping:** no preview server was started; the temporary baseline check worktree and logs were removed; `dist/` was removed after the budget check; only committed work remains and `git status` is clean after landing.

## PART 2 — FOR AI / DEVELOPERS

- **Defect IDs and owner rows:** all four rows (`PRE-BIRTH-DATE-CARE-1`, `PRE-BIRTH-DATE-KINDLING-1`, `PRE-BIRTH-DATE-PARENT-1`, `PRE-BIRTH-DATE-RESTORE-1`) are `[DONE]` in commits `dde68a2de`, `5395bfa45`, `a2865cfad` and `5395bfa45`. The finished `docs/plans/workorder-pre-birth-date-guards.yaml` plan and its claim are removed after the last row, as `verify:plans` requires; the DONE rows remain in commit history and in the wire.
- **Fix seams used:** KINDING-1 uses `kindlingBeforeParentBirthMessage` in `src/domain/models/breedingDateRules.ts` from `updateBreedingOutcomeAction`, `completeBreedingTaskWithOutcomeAction` and `planKindlingImport`; RESTORE-1 uses `collectPreBirthDateWarnings` in `src/domain/workspaceBackupParsing.ts` from `parseWorkspaceBackupJsonWithStamp` and `inspectSnapshotBeforeRestorePure`, shown in `HubImportsPanel`; CARE-1 uses `recordDateRefusalMessage` in `src/domain/models/helpers.ts`; PARENT-1 uses `parentBirthOrderMessage` in `src/domain/models/animalEditorGuards.ts`.
- **Files touched (look job):** `docs/agent/state/pre-birth-date-doors-2026-12-19.md`, `docs/plans/workorder-pre-birth-date-guards.yaml`, `docs/agent/state/REMAINING_WORK.md` (regenerated with `npm run plans:index -- --write`), `docs/README.md`, `docs/agent/README.md`, `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md`. No app source or test file changed by the look job; the temporary probe test was removed. No gate, ceiling, bundle budget, `release.yml`, live deploy or master prompt changed.
- **Files touched (fix job, commit `dde68a2de`):** `src/domain/models/helpers.ts`, `src/hooks/workspaceStore/useCareLogActions.ts`, `src/components/herd/HerdCareJournal.tsx`, `src/components/BenchScreen.tsx`, `src/hooks/__tests__/careLogActions.test.ts`, `src/components/__tests__/herdScreenResiduals.render.test.tsx`, `src/components/__tests__/benchScreenFlows.render.test.tsx`, `src/components/herd/__tests__/editorValidation.test.ts`; plus the plan row, this state page, both README rows, the regenerated remaining-work/summary files, and the wire entry. `test` counts: `careLogActions.test.ts` 12, `herdScreenResiduals.render.test.tsx` 10, `benchScreenFlows.render.test.tsx` 32, `editorValidation.test.ts` 7 = 61.
- **Checks (fix job):** focused 4 files / 61 tests PASS, `npx tsc --noEmit` PASS, `npm run verify:bundle-budget` PASS both directions, `npm run verify:gates` PASS; docs/wire checks `verify:plans`, `verify:remaining-work`, `verify:wire`, `verify:wire-index`, `verify:readmes`, `verify:agent-doc-links`, `audit:docs -- --check`, `verify:landing-tree` and `git diff --check` PASS.
