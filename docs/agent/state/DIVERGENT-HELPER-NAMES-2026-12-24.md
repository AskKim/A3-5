SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Divergent helper names — state page

**Last-Edited Timestamp:** 2026-12-24
**Branch:** `spaghetti/divergent-helper-names-2026-12-24` from fresh `origin/main` `9e0d66e05`, `packages/engine` submodule at `b0d65fc8`
**Job:** open [LOW] row in `prompts/preflight/uni/reports/spaghetti-audit.md`: helper names defined in two or more non-test files with different bodies.

## PART 1 — FOR HUMANS

The audit row says 34 helper names and the brief says today's main reports 29. On fresh
`origin/main` `9e0d66e05`, `npm run scan:duplicate-helpers -- --details` reports **COUNT 62**.
This branch works through all 62:

- Same behaviour under a different layout: `requireAdapter` (17 files) now lives once in
  `src/domain/models/helpers.ts` with a test; the three fixed two-digit `pad` copies now have
  identical body text.
- Different behaviour: every other group was renamed so one name means one behaviour, with
  callers and tests updated and public entry points kept.
- Facades kept on purpose: `detectCurrentDeviceTier` (app port delegates to the storage
  optimizer, pinned by `src/app/__tests__/imageOptimizerTierParity.test.ts`) and the
  engine/storage facades the earlier pass on this branch kept.
- Re-scan on the branch: **COUNT 1** (`detectCurrentDeviceTier`).

Three engine-submodule pairs (`escapeCsvCell`, `gfMultiply`, `shouldMaskFlip`) were listed by
the earlier broader scan that also read `packages/engine/src/`; they need a change in
`AskKim/offline-pwa-engine`, which cannot be pushed from here.

The findings page is `docs/agent/findings/DIVERGENT-HELPER-NAMES-2026-12-24.md`: one row per
one of the 62 names on main, with its files and body count.

## PART 2 — FOR AI / DEVELOPERS

### Commits on this branch

Earlier pass on the same branch (already pushed before this pass):

- `68717a247` docs(findings): list divergent helper names on fresh main
- `6566723ec` refactor(helpers): give each divergent helper one name or one body
- `deee9ed20` chore(bundle): shorten the lazy breeding export to fit the dev preview chunk
- `26874cfbe` docs: add divergent helper names state page and chats wire entry
- `a2435d44a` merge of `origin/main` `9e0d66e05`
- `78c5e5c13`, `97dba614b` docs updates

This pass, one small batch per commit:

- `94a1c8632` merge same-behaviour `requireAdapter` into `src/domain/models/helpers.ts`
  (17 workspaceStore modules; `modelsHelpers.test.ts` pins return and throw).
- `729e6560a` rename divergent domain helpers: `ensureLane`, `finiteNum`/`finiteNonNeg`
  (backup and wool copies), `norm`, `count`, `push`, `at`, `refuse`, `skip`, `pad`; harmonise
  the three two-digit `pad` bodies.
- `fe33bfe71` rename divergent local UI/PDF helpers: `measure`, `move`, `load`, `sync`,
  `push`, `renderCard`, `renderAlleleOptions`, `openSaveFailureWarning`, and the PDF
  `drawLine`/`drawRect`/`drawText` copies.
- `0c5db09f8` rename divergent closures and gesture handlers: `add`, `count`, `run`, `finish`,
  `finishReject`, `clearOutdatedTasks`, `recordShowLeg`, pinch/touch/wheel handlers; export
  the kindling closer as `closeKindlingCheckChoresForPairing`.
- `9750dddd4` rename per-screen `handle*` callbacks and the two importer `ensureSpecies`
  state helpers; propagate prop/type keys to child components and tests.
- `075139b5c` findings page at the job path, doc index rows, owner-register anchor fix.

### Proof

- `npx tsc --noEmit`: PASS.
- Focused tests along the batches: `modelsHelpers`, `scheduler`, `backupVault`,
  `backupVaultMergeRefusals`, `calendarImportApply`, `pedigreeImportEngineRefusals`,
  `databaseStore`, `backupArchiveGuards`, `pdfExporter`, `pdfDocument`,
  `alternativeCertificates`, `pdfPrimitives`, `breedPicker`, `adminInstallerBuildsPage`,
  `lostAndFoundPage`, `animalEditorGeneticsSection` (render + states),
  `coatExplorerSandboxFlows`, `gettingStarted`, `lostAndFound`,
  `componentsBindingBacklogResiduals`, `componentsBindingResiduals`,
  `importCommitSectionCounts`, `importOutcomeMessages`, `calendarImportModal`,
  `dataHealthCheck`, `importedAnimalCompleteness`, `capturedIdeasStore`, `factoryWipe`,
  `pwaUpdateManager`, `sqliteIdbPersistenceArms`, `humanAttentionRegisterPage`,
  `taskCalendarActionsResiduals`: PASS.
- Full unit suite (`npx vitest run`): first run 850 of 852 files / 9351 of 9353 tests
  passed; the two failures were this pass's own and are fixed and re-run green
  (`humanAttentionRegisterPage.render`, `taskCalendarActionsResiduals`). Second run: 851 of
  852 files / 9352 of 9353 tests passed; the one failure was
  `eLegsScreen.render.test.tsx` (a `scrollIntoView` timing assertion under load, in a screen
  this branch does not touch), which passes 3 of 3 standalone runs.
- `npm run verify:gates`: PASS (53 gates, after fixing the owner-register anchor and the
  offline Calendar message string that a rename touched).
- `npm run verify:bundle-budget` (base `/A3-5/` dev preview and base `/` keeper): PASS with no
  budget number edited. After merging `origin/main` `dfd770c7d`: dev preview 113 chunks / 616
  static edges, 130 entries / 4980 of 4982 KiB, largest code chunk 370 of 371 KiB, boot 18
  chunks / 1201 KiB; keeper 105 chunks / 569 edges, 122 entries / 4648 of 4655 KiB, largest
  369 KiB, boot 18 chunks / 1198 KiB. (Before that merge the same build measured 130 / 4979 KiB
  and 122 / 4647 KiB.)
- Merge of `origin/main` `dfd770c7d` into the branch (`e4c1ac92d`): one conflict in
  `src/storage/factoryWipe.ts`, resolved to main's 10 s timeout and blocked comment with this
  branch's renamed `resolveFactoryWipe`. After the merge: `npx tsc --noEmit` PASS,
  `verify:gates` PASS, `factoryWipe.test.ts` 6/6 pass, full unit suite 9357 of 9358 tests pass
  (852 of 853 files; the same unrelated `eLegsScreen` `scrollIntoView` timing flake under load).
- `npm run scan:duplicate-helpers`: COUNT 1 (`detectCurrentDeviceTier` facade).
