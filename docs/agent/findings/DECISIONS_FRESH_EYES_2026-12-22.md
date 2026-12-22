SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Decisions fresh-eyes read — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** Fresh-eyes read of `docs/agent/team/DECISIONS.md`, the page every team page cites as where a decision is written down, then fix the 14 BREAK claims where the tree or the page's own record is the evidence. No decision is rewritten.
**Base:** fresh `origin/main` from `AskKim/A3-5`, `3727943ec8c81021d23d173dc14c6c5e509ec353` (`3727943ec`), read 2026-12-22. Fix follow-up on fresh main `33163273c` (after `498ff6815`).
**Rule respected:** no ruling was added, removed or reworded; row order is unchanged. Eight rows gained a `Not built as of 2026-12-22` line; three rows had stale factual wording corrected; three breaks stay for the owner.

## PART 1 — FOR HUMANS

**Short answer: the page has 51 checkable claims. 34 HOLD, 3 FIXED, 8 NOT BUILT, 3 OWNER, 3 unproven.**

### The 14 breaks and what they became

**Fixed by correcting stale wording or a wrong repo claim (3):**

1. **Rule number (line 37) — FIXED.** Old: `Written as rule 8 in AskKim/buffy agent/WORKING_TOGETHER.md`. New: `Written as rule 9 in AskKim/buffy agent/WORKING_TOGETHER.md`. `AskKim/buffy` `main` `agent/WORKING_TOGETHER.md:49` is rule 8 ("These rules bind the whole team") and `:52` is rule 9 ("A file stays on dev only if..."). Note: the recorded text in `docs/decisions/decisions.json` for `2026-12-16-dev-repo-keeps-only-what-the-build-check-or-poll-reads` still says "rule 8"; it was left as the recorded decision.
2. **Live repo assistant files (line 41) — FIXED.** Old: "its recent assistant files are not there." New: "recent assistant files are there: `docs/agent/team/DECISIONS.md` (last commit 2026-12-20), `docs/agent/rules/` and `docs/agent/state/` are on `main`." Checked on `AskKim/Pedigree` `main`: `docs/agent/team/` holds 7 entries including `DECISIONS.md`, `docs/agent/rules/` 40 entries, `docs/agent/state/` 72 entries; last commit touching `docs/agent/team/DECISIONS.md` is `8cd24b0d3` on 2026-12-20.
3. **Document depth enforcement (line 67) — FIXED.** The row said `PEDIGREE_QR_GENERATIONS` enforces the depth rule and is used by `shareablePedigreeCard.ts`. It is declared once at `src/domain/pedigreeDepthRules.ts:39` and referenced by no runtime code; `src/domain/shareablePedigreeCard.ts:39,86` uses `resolveDocumentPedigreeDepth` with the document default. The enforcement sentence now lists the document and blank-form constants and functions, and says the QR constant is declared but referenced by no runtime code.

**Not built, marked with a `Not built as of 2026-12-22` line and the decision text left as it was (8):**

4. **Early breeding (line 7) — NOT BUILT.** No early-breeding setting or age field exists in `SpeciesProfile` (`src/domain/models/settingsAndSpecies.ts:586-612`); no warning code exists in `src/`; only the non-adult parent-picker filter exists (`src/components/breeding/useBreedingBindings.tsx:237-245`).
5. **Shared repair screen (line 21) — NOT BUILT.** No repair screen exists (`rg -n -i "repair.?screen" src` finds none); the shared `ExternalImporterPanel` is stubbed when all importers are hidden (`src/app/moduleHiderIds.ts:349-353`).
6. **Calendar contract (line 57) — NOT BUILT.** `docs/agent/rules/MODULES_AND_OVERLAPS.md:20` says modules do not yet write entries into the calendar; `:24` says the one shared contract is not built.
7. **One path for every reader (line 73) — NOT BUILT.** No repair screen or repair report exists in `src/`; separate review surfaces remain (`src/components/CalendarImportModal.tsx`, `src/components/ExternalImporterPanel.tsx`) and no per-reader same-shape test exists.
8. **Repair screen never in a module (line 75) — NOT BUILT.** The shared import panel is stubbed when all importer modules are hidden (`src/app/moduleHiderIds.ts:349-353`, `src/app/__tests__/hiddenOmissionPlan.test.ts:310-314`); no guard test with a repair name exists.
9. **Warn is not repair (line 77) — NOT BUILT.** No raw-text or keeper-answer field exists in the importer components (`src/components/ExternalImporterPanel.tsx`, `src/components/CalendarImportModal.tsx`); `docs/agent/findings/MESSY_IMPORTS_2026-12-21.md:19,36-37` records values left blank or 0 with warnings only.
10. **Engine-shaped repair logic (line 79) — NOT BUILT.** No repair logic exists in `packages/engine/src/` or the importer code; no browser-free reuse proof exists in this repo.
11. **Early breeding or birth soft warning (line 103) — NOT BUILT.** Same absence as line 7: no early-breeding warning in `src/`, no field or age in `SpeciesProfile`, only the non-adult picker filter.

**Left for the owner as questions (3):**

12. **QR depth drawing rule (line 23, row `C10`) — OWNER.** Line 23 says "Inside a QR code the drawing stops at three". `PEDIGREE_QR_GENERATIONS = 3` at `src/domain/pedigreeDepthRules.ts:39` is not referenced by runtime code. Question: should the QR drawing stop at three (apply `PEDIGREE_QR_GENERATIONS = 3`) or be retired? `src/domain/humanAttentionRegister.ts:573` records the same open question (`apply or retire PEDIGREE_QR_GENERATIONS = 3`).
13. **QR depth drawing rule (line 71, row `C29`) — OWNER.** Line 71 repeats "Inside a QR code the drawing stops at three"; same unused constant and same question as line 23. `src/app/adminModuleReference.ts:597` also lists "apply or retire PEDIGREE_QR_GENERATIONS = 3" as waiting for Kim.
14. **"Each line keeps its reason" (line 27, row `C50`) — OWNER.** Rows at lines 83, 89, 91, 95, 97, 103, 107 and 109 state no reason. Question: should reasons be added to those eight rows (and if so, what reasons), or should the page rule "Each line keeps its reason" change? The rule was left untouched and no reason was invented.

### Test line numbers

`Page line` in the table below is the line at the original read (`3727943ec`). The fix added eight `Not built as of 2026-12-22` continuation lines, so current `DECISIONS.md` lines shift by up to eight after line 7; the changed lines are listed above.

## PART 2 — FOR AI / DEVELOPERS

### Claims and verdicts

| ID | Page line | Claim | Verdict | Evidence |
| --- | --- | --- | --- | --- |
| `C01` | 7 | Early breeding warns and never blocks; one on/off setting per species with one age. | **Not built** | Added line 8: no such setting or age field exists (`SpeciesProfile` at `src/domain/models/settingsAndSpecies.ts:586-612`), no warning code in `src/`; only the non-adult picker filter exists at `src/components/breeding/useBreedingBindings.tsx:237-245`. Decision text unchanged. |
| `C02` | 9 | Starter herd is encouraged; sample opens selected and Recommended; only a too-small device falls back and says why. | HOLD | `src/components/GettingStartedScreen.tsx:112-116,231`; test `src/components/__tests__/gettingStarted.render.test.tsx:245`; budget `src/domain/onboarding.ts:249`. |
| `C03` | 11 | A birth is one litter on the dam: live, stillborn, fostered and weaned counts; animals optional. | HOLD | Litter shape `src/domain/models/herdRecords.ts:234-237`; dialog counts and optional offspring `src/components/breeding/LitterOutcomeModal.tsx:661,678,853`. |
| `C04` | 13 | Legs are a number on the herd animal record. | HOLD | `legsCount: number` at `src/domain/models/herdRecords.ts:64`. |
| `C05` | 15 | Offline first, offline stable, never offline only. | HOLD | Service worker and share paths exist (`src/__tests__/serviceWorker.test.ts:365`; `src/storage/deviceCapabilityDetector.ts:299`); no offline-only mode found. |
| `C06` | 17 | Deleting an animal in use shows counts first, offers keep or archive before delete. | HOLD | `src/components/animalEditor/DeleteAnimalDialog.tsx:6-12,104,132,142`. |
| `C07` | 19 | Backup is a copy, not a promise; delete moves the record to Archived and clears details. | HOLD | `src/hooks/workspaceStore/useAnimalsCrud.ts:452-456` sets `status: 'Archived'`, `archived: true` and clears notes, cage, weight, genotype and legs; dialog asks for the keeper's own backup at `DeleteAnimalDialog.tsx:66-67`. |
| `C08` | 21 | A messy file gets one shared repair screen that can never be switched off by a module. | **Not built** | Added line 22: no repair screen exists (`rg -n -i "repair.?screen" src` finds none); the shared import panel is stubbed when importer modules are hidden (`src/app/moduleHiderIds.ts:349-353`; `src/app/__tests__/hiddenOmissionPlan.test.ts:310-314`). Decision text unchanged. |
| `C09` | 23 | Screen floor 3 / target 8; document floor 4 / target 8; 3 allowed for documents; blank 3; nine not a rule; seven not a landmark; herd never cut; every cap says where it stopped. | HOLD | `src/domain/pedigreeDepthRules.ts:39-105,118`; `src/components/__tests__/pedigreeExplorer.render.test.tsx:256`; blank loop `scripts/verify-blank-print-pages.ts:51`; screen floor `src/components/pedigree/usePedigreeScreenBindings.tsx:79`. |
| `C10` | 23 | Inside a QR code the drawing stops at three. | **Owner** | Left untouched. `PEDIGREE_QR_GENERATIONS = 3` at `src/domain/pedigreeDepthRules.ts:39` is referenced by no runtime code; `src/domain/humanAttentionRegister.ts:573` asks whether it should apply or be retired. Question for owner. |
| `C11` | 31 | App-read docs live under `docs/app/`; admin ones under `docs/app/admin/`; the 13 evidence pages moved there. | HOLD | Commit `970c50dda` moves 13 pages plus `docs/app/README.md` (14 files); `docs/app/admin/` holds 13 files. Note: the register also names `docs/agent/state/windows-shell-phase2-2026-12-21.md`, which stays in A3-5. |
| `C12` | 33 | A3-5 holds only what the app and other platform AIs need; retires the 2026-12-16 keep decision; recorded id and ruling pointer. | HOLD | Ruling `AskKim/buffy` `agent/team/RULINGS_2026-12-19.md`; `2026-12-19-only-what-an-ai-platform-needs-stays` present active in `docs/decisions/decisions.json`; `agent/START_AS_A_NEW_ASSISTANT.md:56` states it. |
| `C13` | 37 | Dev keeps only what build, check or poll reads; written as rule 8 in `AskKim/buffy` `agent/WORKING_TOGETHER.md`. | **FIXED** | Line 37 now says rule 9. `AskKim/buffy` `main` `agent/WORKING_TOGETHER.md:49` is rule 8 (team-binding line), `:52` is rule 9 (dev-only file rule). Ledger row in `docs/decisions/decisions.json:1606` still records "rule 8"; left as the recorded decision. |
| `C14` | 39 | Rules, findings, decisions, state pages, wire, ask and memory jogger stay; start pages live in buffy; wire/ask move is a plan; superseded 2026-12-19. | HOLD | Page marks "Superseded 2026-12-19"; `AskKim/buffy` `agent/START_FAST.md` and `agent/START_AS_A_NEW_ASSISTANT.md` exist; wire and ask remain at `docs/agent/team/wire` and `docs/agent/team/ask`; ledger status is superseded. |
| `C15` | 41 | The live repo (`AskKim/Pedigree`) has no recent assistant files; fetch from A3-5 and buffy or add a pointer. | **FIXED** | Line 41 now says recent assistant files are there. `AskKim/Pedigree` `main` API check: `docs/agent/team/` 7 entries including `DECISIONS.md`, `docs/agent/rules/` 40 entries, `docs/agent/state/` 72 entries; last commit touching `docs/agent/team/DECISIONS.md` is `8cd24b0d3` on 2026-12-20. |
| `C16` | 45 | A spreadsheet weight stays on the animal, not a dated care-journal entry; `csvPedigreeImporter.ts`. | HOLD | `src/domain/importers/csvPedigreeImporter.ts:148,396-440` writes `weightGrams` on the animal; the import engine adds no care log (`src/domain/importers/pedigreeImportEngine.ts:1023` has `careLogs: []`). |
| `C17` | 47 | Readiness badge says `15 things to fix in the 3-gen tree`, never bare `ARBA Reg (15)`; `PedigreeCanvas.tsx`. | HOLD | `src/components/pedigree/PedigreeCanvas.tsx:563`; test `src/components/__tests__/pedigreeScreenModes.render.test.tsx:465-466`. |
| `C18` | 49 | Merge button prints no zero; `& N Records` only for breedings/care; weights not named; `ImportCommitSection.tsx`. | HOLD | `src/components/external-importer/ImportCommitSection.tsx:37,138`. |
| `C19` | 51 | Breed alias warns on the Add form when a typed breed is a variety in the herd; `breedSpelling.ts`. | HOLD | `src/components/animalEditor/AnimalEditorSpeciesFields.tsx:92-99`; `src/components/AnimalEditorModal.tsx:791`; `src/domain/breedSpelling.ts:51`. |
| `C20` | 53 | Herd chips row, superseded 2026-12-15 by compact selects (`adc939376`). | HOLD | Marked "Superseded 2026-12-15"; commit `adc939376` exists; selects in `src/components/HerdScreen.tsx:1449,1464,1477`. |
| `C21` | 55 | V3 gate; Evans/Everbreed post-V3; no claim until a real export; samples are ours; `evans-importer` retired; `.XPEDX` post-V3; written in `STATE_OF_PLAY.md`. | HOLD | `AskKim/buffy` `agent/team/STATE_OF_PLAY.md:39-43` matches; `docs/fixtures/import-samples/` exists; `evans-importer` is absent from the module registry and the hidden `evans` module reads XML, not `.XPEDX`. |
| `C22` | 57 | Calendar gathers dated entries each module writes in, under one contract; breeding calendar stays on the breeding page; written in `MODULES_AND_OVERLAPS.md`. | **Not built** | Added line 58: `docs/agent/rules/MODULES_AND_OVERLAPS.md:20` says modules do not yet write entries into it and `:24` says that one contract is not built. Decision text unchanged. |
| `C23` | 59 | Module off leaves the menu and drops from keeper build; hiding removes screen and payloads; measured on `73e3177db`; `MODULES_AND_OVERLAPS.md` and `HIDE_MODULE.md`. | HOLD | `docs/agent/rules/MODULES_AND_OVERLAPS.md:102-105`; `docs/agent/rules/HIDE_MODULE.md`; commit `73e3177db` exists. |
| `C24` | 61 | Cull soft/hard, marked vs culled, flagged stays editable; `SHAPES_AND_WORDS.md`; `BARN_UX_SPEC.md` `sell`/`butcher` lifecycle. | HOLD | `docs/agent/rules/SHAPES_AND_WORDS.md:66-72`; `AskKim/buffy` `specs/BARN_UX_SPEC.md:12,24`. |
| `C25` | 63 | Starter herd encouraged; comment states the rule; test named after the rule cites the row; only two fallbacks; contents and size unchanged. | HOLD | `GettingStartedScreen.tsx:112-116`; `gettingStarted.render.test.tsx:245`; `onboarding.ts:249`. "Unchanged" is history and not checked here. |
| `C26` | 65 | Blank write-in prints one page at 3-6; classes; 85% warning names 3; `printPageBox.ts`, `verify-blank-print-pages.ts`, `printPageBox.test.ts`. | HOLD | `src/domain/printPageBox.ts:22`; `src/domain/syncExportBuilders.ts:850-852`; `src/components/PrintPreviewModal.tsx:965-973`; `scripts/verify-blank-print-pages.ts:51`; `src/domain/__tests__/printPageBox.test.ts`. |
| `C27` | 67 | Document depth rule; enforced by `PEDIGREE_QR_GENERATIONS`, ... used by `shareablePedigreeCard.ts`, `syncExportBuilders.ts` and the PDF builders; one test per number. | **FIXED** | Enforcement sentence corrected: `PEDIGREE_QR_GENERATIONS` is declared at `src/domain/pedigreeDepthRules.ts:39` but referenced by no runtime code; `src/domain/shareablePedigreeCard.ts:39,86` uses `resolveDocumentPedigreeDepth`; sync and PDF builders use `resolveDocumentPedigreeDepth`, `resolveBlankWriteInPedigreeDepth` and the blank/document constants. |
| `C28` | 71 | Drawing: floor 3, target 8, nine not built, seven not a landmark, cap note visible, never a data cap. | HOLD | `src/domain/pedigreeDepthRules.ts:39-105`; `src/components/pedigree/usePedigreeScreenBindings.tsx:79,88-90`; cut-note test `src/components/__tests__/pedigreeExplorer.render.test.tsx:256`. |
| `C29` | 71 | Inside a QR code the drawing stops at three. | **Owner** | Left untouched. Same unused constant as `C10`; `src/domain/humanAttentionRegister.ts:573` and `src/app/adminModuleReference.ts:597` ask whether `PEDIGREE_QR_GENERATIONS = 3` applies or is retired. Question for owner. |
| `C30` | 73 | Many readers, one path: one repair screen, report, sentences and rules; a new way in costs a reader; per-reader list-shape test and module-off repair check. | **Not built** | Added line 74: no repair screen or repair report exists in `src/`; separate review surfaces remain (`src/components/CalendarImportModal.tsx`, `src/components/ExternalImporterPanel.tsx`); no per-reader same-shape test exists. Decision text unchanged. |
| `C31` | 75 | Repair screen is never inside a toggleable module; three named guards enforce it. | **Not built** | Added line 76: the shared import panel is stubbed when all importer modules are hidden (`src/app/moduleHiderIds.ts:349-353`, `src/app/__tests__/hiddenOmissionPlan.test.ts:310-314`); no guard test with a repair name exists. Decision text unchanged. |
| `C32` | 77 | Warn is not repair: raw text, keeper answer box kept as theirs, file-wide column rule, a check per warning shape. | **Not built** | Added line 78: no raw-text or keeper-answer field exists in the importer components; `docs/agent/findings/MESSY_IMPORTS_2026-12-21.md:19,36-37` records values left blank or 0 with warnings only. Decision text unchanged. |
| `C33` | 79 | Repair logic is engine-shaped, the engine's second consumer, with a browser-free reuse proof and a non-rabbit starter; not extracted before alpha.3. | **Not built** | Added line 80: no repair logic exists in `packages/engine/src/` or the importer code and no browser-free reuse proof exists in this repo. Decision text unchanged. |
| `C34` | 81 | ARBA registration and Grand Champion numbers are identity in core record, storage, backups and exports; profile shows them with module off; `arbaIdentityFields.test.ts`. | HOLD | `src/domain/arbaIdentity.ts:13,33`; test file `src/domain/__tests__/arbaIdentityFields.test.ts` exists. |
| `C35` | 83 | Licence AGPL-3.0 with dual-licence grant so Apache 2.0 can follow; audience novice developers working with AI, not companies. | HOLD | `LICENSE` is AGPL-3.0-or-later; dual grant at `CONTRIBUTING.md:10`; `LICENSE-APACHE` exists; audience in `PRODUCT_CHARTER.md:5` (4-H/FFA youth, homesteaders, small breeders; never a company). |
| `C36` | 85 | The V3 tag outranks the engine pretest. | HOLD | `docs/agent/V3_TAG.md:7` records the tag cut and published 2026-12-21; pretest script exists at `scripts/pedigree-from-backup.mjs`. |
| `C37` | 87 | Engine pretest comes after the tag: a browser-free script opens a backup and prints a pedigree. | HOLD | `scripts/pedigree-from-backup.mjs` exists; `docs/agent/rules/PEDIGREE_FROM_BACKUP.md:28-38` describes it and the 196 ms run. |
| `C38` | 87 | The ten files that touch browser globals are routed through the bridge. | unproven | No list of ten files or bridge routing found; `docs/agent/rules/PEDIGREE_FROM_BACKUP.md:43` says the bridge is not browser-free; only `DECISIONS.md` has the phrase. |
| `C39` | 89 | `main` is protected; CI runs on every PR including docs-only; land docs-only through the train. | HOLD | GitHub ruleset `Main` active with `deletion`, `non_fast_forward` and `update` rules (`repos/AskKim/A3-5/rulesets/28299945`); `.github/workflows/ci.yml:21-27` triggers `pull_request` unfiltered; `docs/agent/rules/LANDING.md:277` landing through the train. |
| `C40` | 91 | A higher-tier model's coding suggestions come to Buffy to judge and shape. | unproven | Process rule; no anchor found in A3-5 or the buffy pages read; not checkable here. |
| `C41` | 95 | A fix names its defect and the failing check; never write "independently verified" unless a deterministic check did it. | HOLD | Defect-named fix comment e.g. `src/hooks/workspaceStore/useAnimalsCrud.ts:545` (DEF-DEL-INUSE); repo search finds "independently verified" only in `DECISIONS.md` and a findings quote of it. |
| `C42` | 97 | Guessing is allowed if declared, and any guess can be walked back with no blame. | unproven | Process rule; no anchor found; not checkable here. |
| `C43` | 99 | Functionality over styling; basics work on old devices and browsers; no screen scrolls sideways. | HOLD | `verify:reflow` gate listed at `scripts/gates.json:31`; existing reflow walk findings; no contrary source found. |
| `C44` | 101 | Deleting an animal in use shows exact counts, offers keep or archive, deletes only after silent internal backup plus prompt for keeper's own backup. | HOLD | `DeleteAnimalDialog.tsx:66-67,104,132,142`; internal backup before delete at `useAnimalsCrud.ts:545-555`. |
| `C45` | 103 | Early breeding or birth is a soft warning, per species, off by default, and never blocks. | **Not built** | Added line 104: no early-breeding warning exists in `src/`; `SpeciesProfile` (`src/domain/models/settingsAndSpecies.ts:586-612`) has no early-breeding field or age; only the non-adult picker filter exists (`src/components/breeding/useBreedingBindings.tsx:237-245`). Decision text unchanged. |
| `C46` | 105 | A birth is one litter unit with live, stillborn, fostered and weaned counts; individuals optional; warns rather than blocks. | HOLD | `src/domain/models/herdRecords.ts:234-237`; `src/components/breeding/LitterOutcomeModal.tsx:360-365,661,678,853`. |
| `C47` | 107 | Legs are a number on the animal; sample foundation animals carry stored legs with no fabricated show results. | HOLD | `src/domain/models/herdRecords.ts:64`; foundation animals carry `legs: 4` and `legs: 3` at `src/domain/sampleData.ts:732,747`; show results name herd animals only (`sampleData.ts:1299-1431`), not the foundation animals. |
| `C48` | 109 | Offline first, offline stable, never offline only; QR handoff and OS share sheet matter. | HOLD | `src/storage/deviceCapabilityDetector.ts:299`; `src/storage/localSyncFolderHandles.ts:1275`; `src/__tests__/serviceWorker.test.ts:365`. |
| `C49` | 27 | Newest first. | HOLD | Date headings run 2026-12-19, 2026-12-16, 2026-12-14, 2026-12-13, 2026-12-12 at original lines 29, 35, 43, 69, 93. |
| `C50` | 27 | Each line keeps its reason. | **Owner** | Left untouched. Rows at original lines 83, 89, 91, 95, 97, 103, 107 and 109 state no reason. Question for owner: add reasons to those rows or change the page rule. |
| `C51` | 33, 37, 39, 53 | Every `docs/decisions/decisions.json` id named in the page exists and its status matches (active, superseded or retired). | HOLD | All named ids present: `2026-12-19-only-what-an-ai-platform-needs-stays` (active), `2026-12-16-dev-repo-keeps-only-what-the-build-check-or-poll-reads` (active), `2026-12-16-team-prose-in-buffy-wire-and-ask-move-later` (superseded by the 12-19 id), `2026-12-15-herd-compact-selects-replace-chips` (active). |

### Counts

- Total claims: **51**
- HOLD: **34**
- FIXED: **3** (`C13`, `C15`, `C27`)
- Not built: **8** (`C01`, `C08`, `C22`, `C30`, `C31`, `C32`, `C33`, `C45`)
- Owner: **3** (`C10`, `C29`, `C50`)
- unproven: **3** (`C38`, `C40`, `C42`)

### Commands run on this fix

- `npm run rules:load` — 0
- `npm run verify:decisions` — 0
- `npm run check:doc-claims` — 0
- `npm run verify:gates` — 0
- `npm run audit:docs -- --check` — 0
- `npm run verify:wire` — 0; `npm run verify:wire-index` — 0
- `git diff --check` — 0

### About the page's own rules and `verify:decisions`

- **Who decides, how a row is added:** the page itself does not state either. `docs/agent/team/README.md:61` says whoever settles a decision adds a line to `DECISIONS.md`; `AskKim/buffy` `agent/team/OWNERSHIP.md:13` says Kim owns the decisions the record names as hers and cites this page. The page only states "Newest first. Each line keeps its reason." (`C49`, `C50`).
- **`verify:decisions`:** the page makes no claim about this script; rows only say "Recorded in `docs/decisions/decisions.json`". `scripts/verify-decisions.ts` checks the ledger JSON, not this page's prose. All ledger ids named in the page pass those checks (`C51`).
- **Superseded and retired:** the 2026-12-16 keep row (line 39) is plainly marked "Superseded 2026-12-19", the herd-chips row (line 53) is plainly marked "Superseded 2026-12-15", and line 33 plainly retires the 2026-12-16 keep id. No row still presented as current was found superseded in `docs/decisions/decisions.json`.
- **Duplicates and contradictions:** no two rows on the page contradict each other. The stale-code contradictions found on the read are now fixed or marked `Not built as of 2026-12-22`: line 57 vs `MODULES_AND_OVERLAPS.md:20,24`; lines 21 and 73-79 vs the absent repair screen and the hidden/stubbed import panel; lines 7 and 103 vs the absent early-breeding setting; line 67 vs the unused QR constant; line 37 vs current rule 9 in `WORKING_TOGETHER.md:52`. The QR drawing question on lines 23 and 71 and the missing-reasons question on line 27 remain for the owner.
- **Note for a later row (not a `DECISIONS.md` claim):** `docs/agent/team/README.md:23` still calls `RULINGS_2026-12-13.md` the newest ruling page, while `AskKim/buffy` `agent/team/RULINGS_2026-12-19.md` exists and line 33 cites it.
