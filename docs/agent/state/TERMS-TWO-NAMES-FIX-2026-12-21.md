SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — terms fix for the 15 two-name keeper pairs (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** `TERMS-TWO-NAMES-1` fix row for `docs/agent/findings/TERMS-TWO-NAMES-2026-12-21.md`, from Bea on 2026-12-21 06:25 CST.
**Base:** fresh `origin/main` `5782dc24b` in `AskKim/A3-5`.
**Build stamp:** keeper build served from `dist/` at base `/`: `assets/index-BLPXMyE5.js`, `commit: 5782dc24`, `builtAt: 2026-12-21T12:32:58.153Z`, `appVersion: 0.1.0-alpha.3`, `dev: false`. Walked on `http://127.0.0.1:3005/` at 390×844 and 1280×900.

## PART 1 — FOR HUMANS

Fourteen of the fifteen rows in the terms page now use one name from the page's `Keep` word. Row 3 (`TERMS-BENCH-1`, `Task Date`) was not touched in that landing because its fix needed a new label, and that was Kim's call. No new word was invented: every new string uses a name that already appears on a keeper screen in the page.

**Update 2026-12-21:** Bea decided `Entry date` for `TERMS-BENCH-1`. The Bench header field label changed from `Task Date` to `Entry date`; the `Add Task` dialog label `Task due date` is unchanged. All 15 rows are now fixed.

| ID | Old second name or old text | Now on screen | Screen |
| --- | --- | --- | --- |
| `TERMS-EXPORTERS-1` | `kindling CSV` | `Litter Records Spreadsheet` in the helper and button | Breeding Record import card |
| `TERMS-IMPORT-EXPORT-1` | `Remove sample animals` | `Remove sample data` | Home and Import/Export sample-data notice |
| `TERMS-BENCH-1` | `Task Date` | `Entry date` on Bench (Bea decided 2026-12-21); `Task due date` unchanged in Add Task | Bench and Add Task |
| `TERMS-IMPORT-EXPORT-2` | `Verified Pre-Upgrade Snapshot` | `Verified Pre-Upgrade Backup` | Import/Export System Backup |
| `TERMS-DASHBOARD-1` | `Download Timestamped Rabbit Safety Backup` | `Backup Rabbit (.ZIP)` | Dashboard delete-all confirmation |
| `TERMS-SETTINGS-1` | `demo records`, `demo animals` | `sample animals`, `sample records` | Getting Started and sample-data notice |
| `TERMS-IMPORT-EXPORT-3` | `Save Snapshot Now` | `Save Local Backup Now` | Import/Export Local Backups |
| `TERMS-BREEDING-1` | `Import birth records (CSV)`, `kindling CSV` | `Import Litter Records Spreadsheet (CSV)`, `Litter Records Spreadsheet` | Breeding Record import card |
| `TERMS-BREEDING-2` | `pairings` | `breeding records` | Breeding Record ledger footer, empty and filter text |
| `TERMS-BENCH-2` | `Quick Add Animal` | `Add Rabbit` (species name) | Bench header, empty state and modal door |
| `TERMS-TASKS-1` | `Rabbit Master Task List` | `Tasks — Rabbit` | Dashboard task block, print title and body |
| `TERMS-ANIMAL-1` | `Ear number` | `ID` in the placeholder and collision dialog | Herd Add Rabbit form |
| `TERMS-PEDIGREE-1` | `Pedigree Tree` | `Pedigree` | Animal record button, hint and notices banner |
| `TERMS-BREEDING-3` | `Bred today / mating confirmed` | `Bred` | Breeding Record pairing logger status |
| `TERMS-HERD-1` | `Register First Rabbit` | `Add Rabbit` | Herd empty-state card and Hub empty state |

### Browser walk after the fix

The keeper build was walked at 390×844 and 1280×900 in fresh sample Rabbit and empty workspaces. All 22 checks passed at both widths with 0 page errors. The walk saw `Import Litter Records Spreadsheet (CSV)`, its helper and `Choose Litter Records Spreadsheet` on Breeding Record; `Litter Records Spreadsheet` on Import/Export; `Remove sample data`, `Verified Pre-Upgrade Backup`, `Save Local Backup Now` and no `Save Snapshot Now` on Import/Export; `Backup Rabbit (.ZIP)` twice in the Dashboard delete-all confirmation; `sample animals, not your own` on Settings and `sample animals · ... sample records` in Getting Started; `Showing 1–3 of 3 breeding records` and the `Bred` status option on Breeding Record; `Add Rabbit` on Bench and the empty Herd; `Tasks — Rabbit` on Dashboard and Tasks; `ID, e.g. NZR-301` in the Herd form; `Pedigree` on an animal record; and no `kindling CSV`, `Remove sample animals`, `Verified Pre-Upgrade Snapshot`, `Download Timestamped Rabbit Safety Backup`, `demo records`, `demo animals`, `Bred today / mating confirmed`, `Quick Add Animal`, `Pedigree Tree`, `Register First Rabbit`, `Rabbit Master Task List` or `pairings` on the walked row screens. `Task Date` stayed on Bench as asked.

## PART 2 — FOR AI / DEVELOPERS

- **Red first, then green.** The 26 focused test files were updated to the new strings and run before the source edits: 26 files failed, 43 tests failed. After the source edits and the test expectation fixes, all 26 files pass, 641 tests. `npm run lint` (`tsc --noEmit`) passes.
- **Source files changed:** `src/components/breeding/KindlingCsvImportCard.tsx`, `src/components/SampleDataNudges.tsx`, `src/components/hub/HubBackupPanel.tsx`, `src/components/speciesDashboard/SpeciesDashboardOverlays.tsx`, `src/components/GettingStartedScreen.tsx`, `src/components/SampleDataNotice.tsx`, `src/components/UnifiedBackupVaultPanel.tsx`, `src/components/breeding/BreedingLedgerSection.tsx`, `src/components/BenchScreen.tsx`, `src/components/SpeciesHubBlocks.tsx`, `src/domain/taskListPrint.ts`, `src/domain/models/helpers.ts`, `src/components/animalEditor/EarNumberCollisionDialog.tsx`, `src/components/herd/AnimalProfileView.tsx`, `src/components/pedigree/PedigreeControlsPanel.tsx`, `src/components/breeding/PairingLoggerSection.tsx`, `src/components/herd/HerdListCard.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/domain/reportGenerators.ts`, `scripts/screens-walk.mjs` (demo text predicate).
- **Tests changed:** `kindlingCsvImportCard.render.test.tsx`, `sampleDataNudges.render.test.tsx`, `homeBannerCalm.render.test.tsx`, `gettingStarted.render.test.tsx`, `speciesDashboardCageAndShow.render.test.tsx`, `hubBackupPanel.render.test.tsx`, `importExportHubBackupRestore.render.test.tsx`, `componentsModalBacklogResiduals.test.tsx`, `tierARecoveryAndEditor.render.test.tsx`, `importExportHubModes.render.test.tsx`, `breedingScreen.deep.render.test.tsx`, `pairingEditFlow.render.test.tsx`, `benchScreenFlows.render.test.tsx`, `componentsScreenResiduals.test.tsx`, `speciesDashboardHub.render.test.tsx`, `cagesHiddenModule.render.test.tsx`, `speciesTaskListPrintButton.render.test.tsx`, `taskListPrint.test.ts`, `animalProfileView.render.test.tsx`, `pedigreeScreenModes.render.test.tsx`, `syncAndExports.test.ts`, `earNumberCollisionDialog.render.test.tsx`, `reportModules.test.ts`, `reportsJournalBench.render.test.tsx`, `herdRegistry.render.test.tsx`, `herdScreenBulkAndFilters.render.test.tsx`.
- **Browser proof:** `assets/index-BLPXMyE5.js` (`5782dc24`, `builtAt 2026-12-21T12:32:58.153Z`, `dev: false`), served from `dist/` on port 3005; fresh Chromium contexts per width, sample and empty workspaces; 22/22 checks each at 390×844 and 1280×900; 0 `pageerror`.
- **Limits:** only the Rabbit sample workspace and an empty Rabbit workspace were walked; the duplicate-ID collision dialog and Pedigree route itself were not opened this walk (the form placeholder and animal-record button were); no other species, real phone/touch, screen reader, print preview, Admin, Developer or hidden module was walked. `TERMS-BENCH-1` was decided by Bea on 2026-12-21 and its Bench label changed to `Entry date`.
- **Not changed:** no gate list, ceiling, budget, master prompt, `release.yml`, live deploy, `AskKim/Pedigree` or `AskKim/A3-6` change. No staging plan claimed or closed; no row in `AskKim/staging` owns this job.
- **Docs:** this page, its rows in `docs/README.md` and `docs/agent/README.md`, its line in `docs/agent/LIVE_DOCS.txt`, the fixed statuses in `docs/agent/findings/TERMS-TWO-NAMES-2026-12-21.md`, and the `bea.md` wire entry.
