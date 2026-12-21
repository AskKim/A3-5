SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ERROR-WORDS fix — every dead end now gives a way out — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

**Job:** follow-up to idle work shape 5 (`docs/agent/state/ERROR-WORDS-2026-12-21.md`): give every dead-end message a plain way out. Copy only: no new screen, no new behaviour, no new check. `src/App.tsx` untouched; no ceiling or budget file change.

**Base:** fresh `origin/main` `cf0328722` from `AskKim/A3-5`.

**Chat / branch:** Freebuff chat `34633767ad918e1ce28feee4`, branch `freebuff/34633767ad918e1ce28feee4`.

## PART 1 — FOR HUMANS

All changes are copy only. The error page listed 36 dead-end message families on 2026-12-21 morning. In this round:

- **35 families went from dead end to a sentence with a way out.** Each now says what went wrong and what to do next in one or two short plain sentences.
- **1 family stays a dead end:** the slow-boot notice (`This workspace holds {N} rows. Opening it took {S} seconds on this device.`). A keeper has no action to take for that notice, so the words are left as they are and the error page says so.
- **New count on the error page:** 101 message families are a plain sentence with a way out, 1 is a dead end; total 102.

Examples of the new words:

- Sample parent warning (Add Rabbit/Edit): `This animal has a sample parent, so saving makes it sample data too. Remove the sample parent to save it as your own.`
- Kit overcount (litter outcome): `More kits are weaned or died than were born alive. Lower Weaned or Died to fit Born alive.`
- Task with no due date: `Selected task(s) have no due date to add to calendar. Add a due date first.`
- Empty file: `File "{file}" is empty (0 bytes). Pick another file.`
- XPEDX backup refusal: `"{file}" is an Evans .XPEDX pedigree file, not an app backup. Pick an app backup instead; nothing was changed.`
- Calendar skip with no title: `No title, so nothing can be saved. Fix it or skip it.`

Long dead-end messages were rewritten shorter where possible (the sample-parent note, broken-parent warning and sync-outbox notice are shorter than before), so the dev preview stays inside the unchanged 4961 KiB ceiling. No ceiling, budget, gate or boot-lock entry moved.

**390 wide walk.** Headless Chromium at 390x844 over the built app (`dist/`, base `/A3-5/`), fresh sample herd. It reached six changed message families and saw the new words in each: Add Rabbit sample-parent warning; Import/Export empty-file warning, no-rows spreadsheet warning and XPEDX importer warning; native XPEDX backup refusal; calendar no-title skip reason. No horizontal scroll on those screens (`scrollWidth = clientWidth = 390`), 0 page errors. Changed messages that only appear on simulated storage failure, native date input blocking, or hidden modules were checked by source and updated focused tests, not walked.

**Checks run.** `npm run lint` (tsc --noEmit) PASS; `npm run verify:bundle-budget` PASS in both directions (dev preview 134 entries / 4959 KiB and entry chunk 371 KiB, both under the unchanged ceilings, precache ceiling 4961 KiB; keeper 127 entries / 4605 KiB under 4639 KiB); `npm run verify:gates` PASS; `npm run verify:landing-tree` PASS; `node prompts/preflight/uni/scripts/gen-preflight.mjs` PASS; focused Vitest 36 changed test files PASS (637 tests); 390x844 walk PASS for six message families.

**Checks not run.** `verify:coverage`; `verify:reflow` and `verify:reflow-browser`; `verify:click-through` and `screens:walk`; the full Vitest suite (only the 36 test files that pin the changed words were run); real devices or real browsers; simulated failure paths (`Sync queue`, safety-copy, backup-download, offload-missing, Google Calendar errors, local-backup errors); the slow-boot notice (no action, unchanged); Admin/Developer and hidden modules; the long 400 percent placeholder copy (left untouched by owner ruling).

## PART 2 — FOR AI / DEVELOPERS

- **Copy only in `src/`:** 36 dead-end families were changed across `src/components/herd/AnimalEditorSections.tsx`, `src/components/bench/BenchQuickAddModal.tsx`, `src/components/animalEditor/AnimalEditorSpeciesFields.tsx`, `src/domain/models/helpers.ts`, `src/domain/litterKitCount.ts`, `src/components/breeding/LitterOutcomeModal.tsx`, `src/domain/models/breedingDateRules.ts`, `src/hooks/workspaceStore/useBreedingAndTasks.ts`, `src/hooks/workspaceStore/useTaskCalendarActions.ts`, `src/components/SpeciesHubBlocks.tsx`, `src/hooks/workspaceStore/useAnimalsCrud.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/hub/useHubBackupActions.ts`, `src/components/hub/backupSentences.ts`, `src/engine/primitives/sanitization.ts`, `src/components/settings-sync/useSettingsSyncBindings.tsx`, `src/hooks/workspaceStore/useOpfsVaultActions.ts`, `src/hooks/workspaceStore/useSyncActions.ts`, `src/components/UnifiedBackupVaultPanel.tsx`, `src/components/ColdStoreModal.tsx`, `src/hooks/workspaceStore/useOpfsColdOffload.ts`, `src/domain/calendarImportMatching.ts`, `src/domain/calendarImportApply.ts`, `src/domain/importers/csvPedigreeImporter.ts`, `src/domain/importers/pedigreeImportEngine.ts`, `src/domain/workspaceBackupParsing.ts`, `src/domain/backupArchive.ts`, and `src/components/HelpDocumentationModal.tsx` (quoted error words only).
- **Slow boot left unchanged:** `slowBootNote` in `src/hooks/workspaceStore/useStartupHydration.ts:656`; the error page notes no keeper action, so it stays the only DEAD END row.
- **Calendar error formatting:** `formatGoogleCalendarError` in `src/components/settings-sync/useSettingsSyncBindings.tsx:114` now appends ` Check your connection; try again.` to messages matching `/Google Calendar/` (raw status errors and fallbacks); auth-expired keeps its old reconnect line. No new branch in data flow, copy formatting only.
- **Budget:** no ceiling, budget file, prompt, gate or `known-red-tests.json` entry changed. `verify:bundle-budget` PASS both directions. `src/App.tsx` not touched.
- **Tests:** 36 existing test files updated to assert the new words (no new test file, no new check script); focused run `npx vitest run <36 files>` passed 637/637; `verify:extraction` PASS. Test updates touched only expected copy and the sample-parent text regexes.
- **Docs:** error page `docs/agent/state/ERROR-WORDS-2026-12-21.md` updated rows, counts (101 OK / 1 dead end), notes and walk line; new state page (this file); index rows in `docs/README.md` and `docs/agent/README.md`; `docs/agent/LIVE_DOCS.txt` updated; wire entry appended by `npm run wire:append`.
