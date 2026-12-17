SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — ten empty states and the restore-door reason, 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

Two small fixes approved by the owner on 2026-12-14, in two commits on one branch.

**Branch:** `freebuff/bd5e3cc098e2cd80baf888fc` (not `main`).

| Commit | What it does |
| --- | --- |
| `0e633bca8` | Fix 1 — the ten failed empty states now say why they are empty and what to do next. |
| The second commit on this branch | Fix 2 — the restore door now says an old backup is from an older version and cannot be upgraded, instead of "could not be read as a backup". |

### Fix 1 — the ten empty states

Source of truth: `AskKim/buffy` `audits/EMPTY_STATES_2026-12-14.md`. Only the ten that failed changed. No restyle,
no new component, no new pattern; each uses the sentence shape the passing states already use.

| # | File | New words |
| --- | --- | --- |
| 1 | `src/components/breeding/BreedingLedgerSection.tsx` | "No rabbit pairings recorded yet. Use the pairing logger above to log the first pairing." |
| 2 | `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx` | If pairings exist: "No active rabbit pairings right now — none are open. Open Breeding Lab to log a new pairing." If none exist: "No rabbit pairings logged yet. Open Breeding Lab to log the first pairing." (`SpeciesHubBlocks.tsx` passes `hasAnyBreedings`.) |
| 3 | `src/components/herd/HerdCareJournal.tsx` | "No care or weight entries yet. Use Log Weight / Care above to add the first entry." |
| 4 | `src/components/speciesDashboard/SpeciesCagesList.tsx` | "No locations added yet. Use Add Location above to add your first pen, cage, or pasture and track its occupants." |
| 5 | `src/components/GrowthAndSurvivalLab.tsx` | "No settled rabbit litters recorded yet for does. A breeding settles once its status is past Planned in the Breeding Ledger — record an outcome there to see this ranking." |
| 6 | `src/components/speciesDashboard/SpeciesShowFieldsGrid.tsx` | No animals: "No rabbit animals recorded yet. Add one in the Herd tab, then pick it here for the show string." Only archived: "No active rabbit animals to pick. Tick Include Sold / Deceased / Archived stock above to show archived animals." |
| 7 | `src/components/HomeSpeciesScreen.tsx` | 7-day window: "No chores or expected births scheduled within the next 7 days. Switch to Next 14 Days above, or add a chore in Tasks." 14-day window: "No chores or expected births scheduled within the next 14 days. Add a chore in Tasks to see it here." |
| 8 | `src/components/PromptsDirectoryScreen.tsx` | "No active prompt files were found in /prompts/, so there are no current prompts to show. Use Refresh / Check for New Prompts above to scan the folder again." |
| 9 | `src/components/PromptsDirectoryScreen.tsx` | "No archived prompts were detected in /prompts/, so there are no old versions to compare. Use Refresh / Check for New Prompts above to scan the folder again." |
| 10 | `src/components/importExport/ExportersSection.tsx` | Empty herd: "No animals yet — add one in Herd first". Species scope empty: "No animals in scope — change Export Species Scope above". |

### Fix 2 — the restore door keeps the older-schema reason

`describeUnreadableBackup` in `src/components/hub/backupSentences.ts` now recognises the older-schema
refusal thrown by `assertSchemaNotFromBefore` (`src/domain/models/helpers.ts:1002`) and says, in a
keeper's words: `"<file>" was written by an older version of the app (schema v1), and this build
cannot open it because there is no upgrade path. Nothing in your workspace was changed. Pick another
backup.` The generic unreadable and half-a-backup sentences stay unchanged.

## PART 2 — FOR AI / DEVELOPERS

### What is proved

- **Fix 2 test, failing first:** `npx vitest run src/components/__tests__/componentsBindingBacklogResiduals.test.tsx -t "older version of the app"`
  fails on the old code with `Received: "backup.json" could not be read as a backup...` and passes
  on the new code. The same refusal is also checked through the hub restore door in
  `src/components/__tests__/importExportHubBackupRestore.render.test.tsx`:
  `names the older-version reason when a backup is too old to open`.
- **Fix 1:** pure copy; no new test was added. Proof is `npx tsc --noEmit` plus three existing render
  test files passing (`growthAndSurvivalLab.deep.render.test.tsx`,
  `promptsDirectoryScreenFlows.render.test.tsx`, `speciesDashboardCageAndShow.render.test.tsx`).
  #5 is proved by the existing test that matches the kept first sentence; #8/#9 only their filtered
  branch is covered by an existing test. None of the ten was viewed in a browser this turn.
- Gates run before push: `npm run verify:gates` and `npm run audit:docs -- --check`.

### Files changed

- Fix 1: `BreedingLedgerSection.tsx`, `SpeciesBreedingsBlock.tsx`, `SpeciesHubBlocks.tsx`,
  `HerdCareJournal.tsx`, `SpeciesCagesList.tsx`, `GrowthAndSurvivalLab.tsx`,
  `SpeciesShowFieldsGrid.tsx`, `HomeSpeciesScreen.tsx`, `PromptsDirectoryScreen.tsx`,
  `ExportersSection.tsx`.
- Fix 2: `src/components/hub/backupSentences.ts`,
  `src/components/__tests__/componentsBindingBacklogResiduals.test.tsx`,
  `src/components/__tests__/importExportHubBackupRestore.render.test.tsx`.
- Docs: this page and its `docs/README.md` row.

### What is left

- Push this branch and let the owner sequence the landing (no direct push to `main`, no
  `npm run land` was run).
- A browser look at the changed screens before landing, as required by `AGENTS.md` §5.3.
