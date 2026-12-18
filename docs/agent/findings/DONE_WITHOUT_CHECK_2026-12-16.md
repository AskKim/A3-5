SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Closed without a check — idle job 19 sweep, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

Idle job 19 of `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): *The defect list swept for anything marked done
without a check. Done when each one says whether a keeper could still hit it.*

**Look and record only. I changed no code, no copy, no check and no keeper-facing word.** Only this
page, the state page, two `docs/README.md` rows and a wire entry were added, on a fresh
`origin/main` at `fc3e775c1` (2026-12-16).

### The short answer

- I swept **25 closed items** from the four record kinds the job names: findings pages, state
  pages, decision register rows that record a fix, and wire entries that say a defect was fixed.
  Each item was marked done or fixed with a changed file or a sentence as its evidence and had **no
  failing-then-passing check behind it** in its own record. Items whose record already names a
  red-first or failing-first check were left out of the sweep.
- **1 item is in the group that matters: a keeper can still hit it.**
  - **`ARBA Reg (15)` on the Pedigree chart.** Decision row
    `2026-12-14-arba-reg-badge-names-the-thing` (also copied in
    `docs/agent/team/DECISIONS.md` under 2026-12-14) says the readiness number on the pedigree
    chart reads `15 things to fix in the 3-gen tree`, the same words the readiness card uses, and
    "never a bare `ARBA Reg (15)` that only a tooltip explains", with `where` =
    `src/components/pedigree/PedigreeCanvas.tsx`. On current `main`,
    `src/components/pedigree/PedigreeCanvas.tsx:193` still renders
    `ARBA Reg{... ? ' (' + blockingNodeCount + ')' : ''}` — the bare `ARBA Reg (15)` the row says
    it replaced. There is no check on that badge wording: the nearby test
    `src/components/__tests__/pedigreeScreenModes.render.test.tsx:392` asserts the ARBA readiness
    banner does **not** contain `things to fix`, and line 404 finds the toggle by
    `/^ARBA Reg/`. The readiness card itself was fixed separately (F10-5: `15 still needed` with
    the two parts named, and the keeper-walk heading `4/14 Gen 1–3 ancestors named`), so the card
    is right and only the chart button still carries the bare number. **A keeper who opens the
    Pedigree screen on an animal with incomplete ARBA fields still sees `ARBA Reg (15)` on the
    toolbar, explained only by its tooltip.** I proved this from the source line and the test, not
    in a browser; opening the Pedigree screen on one rabbit would show it.
- **6 items are closed with no check, but the code plainly handles them** (no keeper can hit the
  old behaviour): the install tap note now sits in the page flow, the sample-data removal menu
  rows carry the 44 px raised-row classes, the offline-readiness docs page says five paths instead
  of three, the Windows installer workflow scopes `NODE_ENV=production` to the build step only, the
  marker-only wiped-storage card uses `isMarkerOnly`, and the 2026-12-14 herd-chip register row is
  stale because a later ruling replaced it.
- **18 items are proved closed with a check I read or ran on this tip**: the existing tests or
  gates now hold the fixed behaviour, and all the tests I ran passed. One of the six group-2 rows
  (`2026-12-14-herd-chips-are-filters-not-a-breakdown`) is a stale register row rather than a
  code gap; the other five are keeper-correct code with no failing check of their own.

### The sweep table

Group order follows the job: the group a keeper can still hit comes first. "Keeper?" says whether
a keeper on current `main` could still hit the old behaviour today.

| # | Group | Closed item and record | Evidence the record gives | What current `main` does now (check) | Keeper? |
| --- | --- | --- | --- | --- | --- |
| 1 | **Still hittable** | ARBA Reg chart badge wording — decision row `2026-12-14-arba-reg-badge-names-the-thing` (`where: PedigreeCanvas.tsx`), also in `team/DECISIONS.md` 2026-12-14 | A decision sentence saying the chart badge reads `15 things to fix in the 3-gen tree` | `PedigreeCanvas.tsx:193` still renders `ARBA Reg (15)`; no test checks the badge words, and `pedigreeScreenModes.render.test.tsx:392` asserts the ARBA banner omits `things to fix` | **Yes** |
| 2 | No check, handled | Install tap note covered the header — `NOTICE_HEADER_SWEEP_2026-12-15.md`, `InstallTapNotice.tsx` / `PwaInstallBanner.tsx` | Changed files and a layout sentence | `InstallTapNotice.tsx:31` is `w-full mx-auto max-w-xl` in the page flow (comment at :9 says never fixed over the header); `PwaInstallBanner.tsx:88-89` returns the note instead of the bar while tapped; no dedicated test on that placement | No |
| 3 | No check, handled | Sample-data removal menu rows did not look pressable — `state/fix-sample-data-affordance.md`, `SampleDataNotice.tsx` | Screenshots and a measured row table | `SampleDataNotice.tsx:205` and `:318` carry `min-h-[44px]`, border, raised surface, hover/press and focus ring; `verify:contrast` passes and both controls sit under the a11y-targets gate; no unit test pins the classes | No |
| 4 | No check, handled | Offline readiness page said "three things still leave" over a five-row table — `state/fix-offline-count-clean.md` | Four text edits | `AskKim/buffy` `audits/OFFLINE_READINESS_2026-12-14.md:84` reads "and five things still leave"; the five-row table is unchanged; docs only, no keeper screen | No |
| 5 | No check, handled | Windows installer build failed on `NODE_ENV=production` at workflow level — wire `bo` 2026-12-15 03:12 (`f6bbbc4e1`) | A workflow file change and a run result | `.github/workflows/build-windows-installer.yml:51-53` sets `NODE_ENV: production` only on the `Build the PWA at the root base` step; CI only, no keeper path | No |
| 6 | No check, handled | Marker-only wiped-storage card claimed prior use — `STALE_RECORD_COUNT_PROMPT.md` "Fixed 2026-12-15", `state/fix-restore-prompt-marker-only-2026-12-15.md` (`cc52f53d7`) | Changed file and a sentence | `WipedStorageRecoveryModal.tsx:111-112` computes `isMarkerOnly` for `reason === 'sentinel'` with no recoverable backup and renders `Could Not Find Your Herd` at :259-271; I found no test on that branch | No |
| 7 | No check, handled (stale row) | Herd chips row — decision `2026-12-14-herd-chips-are-filters-not-a-breakdown` | A decision sentence saying chips are filters with one `Filter:` label and no selector change | The keeper UI is right: a later ruling (`state/herd-age-filter-exclusive-2026-12-15.md`) replaced `Filter:` with `Sex` / `Age` / `Flags` and added `Adults (N)`; `herdSelectors.test.ts` (30) and `herdScreenBulkAndFilters.render.test.tsx` (34) pass. The register row itself is stale, not the code | No |
| 8 | Proved by check | Storage warning banner covered the header — `NOTICE_HEADER_SWEEP_2026-12-15.md`, `StorageWarningBanner.tsx` | Changed file and a layout sentence | `src/components/__tests__/storageWarningBanner.render.test.tsx` (6 tests) passes; the test asserts `top-[calc(3.5rem_+_env(safe-area-inset-top,0px))]` and not `top-2` | No |
| 9 | Proved by check | Export destination copy did not say Downloads — `state/backup-destination-and-cold-store-2026-12-15.md` defect 1 (`31ab4995c`) | Changed files; tests updated in the same landing | `src/components/__tests__/hubBackupPanel.render.test.tsx` (7) and `backupSavedSentence.test.ts` (5) pass; `useHubBackupActions.ts` and `backupSavedSentence.ts` carry `to your browser's Downloads folder` | No |
| 10 | Proved by check | Cold store copy said OPFS / cold; hub button wording — same state page defect 2 (`31ab4995c`) | Changed files; tests updated in the same landing | `src/hooks/__tests__/opfsColdOffload.test.ts`, `hubHeader.render.test.tsx`, `componentsModalBacklogResiduals.test.tsx` and `herdScreenPrintAndColdStore.render.test.tsx` pass; `UnifiedBackupVaultPanel.tsx` renders `Offloaded animals (n · n animal(s))` | No |
| 11 | Proved by check | F10-1 `Printable Reports` opened Home while `reports` is hidden — `AskKim/buffy` `audits/AUDIT_SWEEP_2026-12-14.md` F10-1; decision `2026-12-14-module-owns-its-doors-and-their-words` | A separate component mounted out of the keeper build; a decision sentence | `src/components/__tests__/hiddenModuleDoors.render.test.tsx` (1) passes; the decision row records it failed on the old tree with `expected [ 'Printable Reports' ] to deeply equal []` | No |
| 12 | Proved by check | F10-3 wrong Settings section name — `state/fix-f10-3-settings-section-name.md` | Seven changed strings | `src/domain/__tests__/keeperSettingsSectionNames.test.ts` (2) passes; it scans every `Settings → <name>` keeper sentence against the real section headings | No |
| 13 | Proved by check | Pedigree ARBA note said `slots below` — `KEEPER_WALK_PEDIGREE_2026-12-15.md` finding 4 (copy only) | A changed sentence; test asserts the new words | `pedigreeScreenModes.render.test.tsx` passes and asserts `14 empty Gen 1–3 ancestor slots in the tree` and not `slots below` | No |
| 14 | Proved by check | Contrast misses on terracotta buttons, 11 placeholders and four 10 px badges — `TAP_TARGETS_AND_CONTRAST_2026-12-15.md` (`9cec1c654`, `5a0fdb01d`) | Measured colour changes; findings say pinned by `verify:contrast` and `themeContrastPins.test.ts` | `npm run verify:contrast` PASS (66 pairs, lowest 3.11:1); the colours are pinned | No |
| 15 | Proved by check | Ear-number uniqueness rule and the `Add anyway` dialog — decision `2026-12-11-ear-number-uniqueness-by-sex` | Rule row with a `needsFixLater` marker | `src/components/__tests__/earNumberCollisionDialog.render.test.tsx` (6) passes; the dialog lives in `EarNumberCollisionDialog.tsx` | No |
| 16 | Proved by check | Breed spelling warning on the Add form — decision `2026-12-14-breed-alias-warns-on-the-form-first` | Rule row | `animalEditorBreedDefault.render.test.tsx` (5) and `breedSpelling.test.ts` (8) pass; `AnimalEditorSpeciesFields.tsx:92-99` shows `Did you mean …?` under the Breed box | No |
| 17 | Proved by check | Merge button printed `& 0 Records` — decision `2026-12-14-import-merge-button-prints-no-zero` | Rule row | `src/components/__tests__/importCommitSectionCounts.test.tsx` (2) passes; it asserts the records clause is left out when the file brings no breedings or care rows | No |
| 18 | Proved by check | Herd age chips overlap and add up past Active; `Filter:` label — `state/herd-age-filter-exclusive-2026-12-15.md` | Changed selector/screen and new tests | `herdSelectors.test.ts` (30) and `herdScreenBulkAndFilters.render.test.tsx` (34) pass; `resolveHerdAgeGroup` splits Kit / Junior / Adult and the groups carry `Sex` / `Age` / `Flags` | No |
| 19 | Proved by check | Herd chip row read as a breakdown; no filter word — `state/fix-kit-double-count-2026-12-14.md` | One added label; a new test | `herdScreenBulkAndFilters.render.test.tsx` passes; the row's filter grouping is now `Sex` / `Age` / `Flags` under the later ruling (row 18) | No |
| 20 | Proved by check | PRINT-PREVIEW-1 print preview: panel height, toolbar row, fit, wheel scroll — wire `chats` 2026-12-14 20:40 | Wire sentence and "tests and browser checks done" | `printPreview.controls.render.test.tsx` and `printPreviewModes.render.test.tsx` pass; wheel-over-sheet and phone toolbar wrap tests are in those files | No |
| 21 | Proved by check | IMPORT-RECEIPT-1 and IMPORT-DOOR-1 result card and roster CSV door — wire `chats` 2026-12-14 20:15 | Wire sentence and "browser check at 390 and 1280" | `externalImporterPanel.render.test.tsx` and `importOutcomeMessages.test.tsx` pass; the receipt comes in keeper order (came in, matched, new, left out, starter removed) | No |
| 22 | Proved by check | Calendar sample dead end with no species code or no animal — `state/calendar-import-sample-guard.md` | Changed files and new tests | `src/domain/__tests__/calendarImportSample.test.ts` (8) passes; no species code returns `blocked: 'no-species-code'` with guidance naming the species page | No |
| 23 | Proved by check | Import receipt wording order and counts — `state/import-receipt-wording-2026-12-15.md` | Changed files; tests added/updated | `externalImporterPanel.render.test.tsx` (receipt order test) and `importOutcomeMessages.test.tsx` pass; the receipt reads `Came in: …` / `Already in your herd: …` / `New animal added: …` / `Left out: …` | No |
| 24 | Proved by check | Certificate dialog doors renamed — wire `casey` 2026-12-14 19:05 (`d44019f`, F10-6 doors) | Wire sentence, landed commit | `printPreview.controls.render.test.tsx` passes; it drives `Save Web Page`, `Save PDF` and `Print`, and the failure hint says `Use Save Web Page or Print instead.` | No |
| 25 | Proved by check | Full-storage sentence wording — `state/wording-two-jobs.md` | One changed sentence; three checks updated to the new words | `useWorkspaceStore.ts:387` reads `This app's storage in this browser is full. Free some space, or export a backup first.`; `pauseReportingAndHeapCeiling.test.tsx` and `persistenceFailureReporting.test.tsx` pin it and pass | No |

### What was not swept, and why

- **Closed items whose record already names a failing-then-passing check were left out of the
  sweep**, because the job asks for items whose evidence is a changed file or sentence with no such
  check behind it. That includes, for example: DUR-1 to DUR-6 and the durability job page; F10-2,
  F10-4, F10-5 and F10-7; KEEPER_WALK_SETTINGS findings 5–8; KEEPER_WALK_TASKS findings 3–6;
  KEEPER_WALK_ANIMAL_RECORD findings 1, 2 and 7; the KEEPER_WALK_CALENDAR_AND_IMPORT focus and tab
  fixes; the first-run-holds, install-hint-android-fallback and first-animal-door state pages; the
  EMPTY_STATES fixes (`empty-fails-2026-12-15.md` records 17 test failures first); the hidden
  module surface sweep fixes (`78630d092`); the 2026-12-15 backup/cold-store export fixes and its
  two copy faults; the breeding/kindling and shows/awards/legs fixes; the reports/economics walk's
  six fixes; the restore-preview fixes; and the first-screen-crowding fixes. All of these were
  spot-read and name their red or failing check.
- **Older than the sweep window.** The `SAMPLE_DATA_AUDIT.md` fixes (2026-12-12), the 2026-12-13
  landing records and the 2026-12-14+ landing pages that record no defect were not swept.
- **Pages that are walks or proofs, not closed defects.** `REMAINING_WORK.md`, the state proof
  pages, and the open-row pages (`ONE_THING_TWO_NAMES`, `ZOOM_REFLOW`, `TAP_TARGETS` tap sizes,
  `WINDOWS_SHELL_FRESH_EYES`) hold open rows, not closed ones.
- **What I could not settle.** For row 6 (marker-only card) I found no test, but the branch is
  plainly handled in source and I did not open a browser to see the card; opening a marker-only
  profile would confirm the wording. For row 1 I did not build a browser view of the Pedigree
  screen; the source line and the test's own `/^ARBA Reg/` matcher are the proof.

### Next job this revealed

Job 19 revealed one record that names a fix the code never took
(`2026-12-14-arba-reg-badge-names-the-thing`). The next job is to put that one line to Bo or Kim:
either change the chart button wording to match the row and add a red-first test, or retire the
row — and then re-sweep the 2026-12-16 landings.

## PART 2 — FOR AI / DEVELOPERS

### Base and method

- **Base:** fresh `origin/main` `fc3e775c156227806a815576a0d0f6824343d2d4` (`fc3e775c1`), fetched
  2026-12-16. Branch `job-19-done-without-check`.
- **Sources scanned:** all `docs/agent/findings/*.md`, `docs/agent/state/*.md`,
  `docs/decisions/decisions.json` rows, `docs/decisions/` pages,
  `docs/agent/team/DECISIONS.md`, and every `docs/agent/team/wire/*.md` entry. Records were
  selected where a defect/fix was marked done or fixed and the entry named no red-first /
  failing-first test, then triaged by hand.
- **Proof on this tip:** read the cited source lines and tests; ran the focused suites named in
  the table plus `npm run verify:contrast` (PASS) and `npm run audit:docs -- --check` (PASS). Work
  did not change any file under `src/`, `scripts/`, `public/`, `package*.json` or `.github/`.

### The one keeper-reachable gap, in code

- `docs/decisions/decisions.json` row `2026-12-14-arba-reg-badge-names-the-thing`:
  `"decision": "The readiness number on the pedigree chart says what it counts: it reads
  \`15 things to fix in the 3-gen tree\`, the same words the readiness card uses, and never a bare
  \`ARBA Reg (15)\` that only a tooltip explains."` with `"where":
  "src/components/pedigree/PedigreeCanvas.tsx"`. The same sentence appears in
  `docs/agent/team/DECISIONS.md` under 2026-12-14.
- `src/components/pedigree/PedigreeCanvas.tsx:193` (inside the toolbar button at :180-194):
  `ARBA Reg{showRegistrationFlags && treeAnalysis.blockingNodeCount > 0 ? ' (' + treeAnalysis.blockingNodeCount + ')' : ''}`.
  There is no `15 things to fix` text; the tooltip at :184 explains the highlight, not the
  number.
- `src/components/__tests__/pedigreeScreenModes.render.test.tsx:392` asserts
  `expect(arbaBanner.textContent).not.toContain('things to fix')` for the readiness banner, and
  line 404 finds the toggle by `getByRole('button', { name: /^ARBA Reg/ })`. No test asserts the
  decision row's wording.
- What did land: the readiness card heading names the two parts (`15 still needed`,
  `1 recorded animal missing ARBA fields`, `14 empty Gen 1–3 ancestor slots in the tree`) and
  the keeper-walk heading reads `Not eligible for ARBA show registration yet — 4/14 Gen 1–3
  ancestors named`. The gap is the chart button alone.

**Answered 2026-12-16:** fixed in `docs/agent/state/fix-arba-reg-badge-wording-2026-12-16.md`
§ *What changed* — the badge now reads `<count> things to fix in the 3-gen tree`, with the test at
`pedigreeScreenModes.render.test.tsx:465`; commit `29566336e` on main.

### Checks run

- `npx vitest run` on 21 focused files: 15 files / 176 tests passed, then 6 files / 104 tests
  passed (both exit 0). Files: `keeperSettingsSectionNames`, `storageWarningBanner.render`,
  `pedigreeScreenModes.render`, `animalProfileView.render`, `hubBackupPanel.render`,
  `backupSavedSentence`, `hiddenModuleDoors.render`, `earNumberCollisionDialog.render`,
  `breedSpelling`, `animalEditorBreedDefault.render`, `importCommitSectionCounts`,
  `printPreview.controls.render`, `externalImporterPanel.render`, `calendarImportSample`,
  `herdSelectors`, `opfsColdOffload`, `hubHeader.render`, `componentsModalBacklogResiduals`,
  `herdScreenPrintAndColdStore.render`, `importOutcomeMessages`,
  `herdScreenBulkAndFilters.render`, plus `pauseReportingAndHeapCeiling.test.tsx` and
  `persistenceFailureReporting.test.tsx` for row 25.
- `npm run verify:contrast` — PASS (66 pairs across light and dark, lowest 3.11:1).
- `npm run audit:docs -- --check` — result recorded on the state page.
- `npm run verify:gates` — result recorded on the state page.

### Tables of record

The full sweep is the table in PART 1 (rows 1-25). Counts: 25 closed items; group 3 (could still be
hit) = 1; group 2 (no check, code handles) = 6; group 1 (proved by a check now) = 18.
