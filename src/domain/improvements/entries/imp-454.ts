/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A new keeper now chooses how the workspace starts — an empty one of their
 * own, a labelled sample herd, or an import — instead of inheriting 11 testing herds and 2,192
 * sample records they never asked for.
 * PART 2 — FOR AI / DEVELOPERS: IMP-454. Registered through `./index.ts`, which is generated; the
 * prose lives in `../prose/imp-454.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_454: ImprovementEntry = {
  id: 'IMP-454',
  claimToken: 'a834bd2f-19d6-40bd-a8a4-022b6663efaa',
  title: 'First Run Chooses Sample, Empty Or Import',
  category: 'species-ux',
  topic: 'app-shell-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/onboarding.ts',
    'src/domain/models.ts',
    'src/domain/inputSanitization.ts',
    'src/domain/syncAndExports.ts',
    'src/storage/webSqliteAdapter.ts',
    'src/storage/storageAdapter.ts',
    'src/storage/sqliteRowMappers.ts',
    'src/storage/sqliteRowWriters.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/workspaceStore/useStartupHydration.ts',
    'src/hooks/workspaceStore/useSyncActions.ts',
    'src/hooks/workspaceStore/useSpeciesDataActions.ts',
    'src/hooks/workspaceStore/useBackupFileTransfers.ts',
    'src/hooks/workspaceStore/storeFacades.ts',
    'src/components/GettingStartedScreen.tsx',
    'src/components/SampleDataNotice.tsx',
    'src/components/HomeSpeciesScreen.tsx',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/components/ExternalImporterPanel.tsx',
    'src/components/WipedStorageRecoveryModal.tsx',
    'src/components/routes/home.tsx',
    'src/components/settingsScreenStoreProps.ts',
    'src/App.tsx',
    'src/domain/__tests__/onboarding.test.ts',
    'src/components/__tests__/gettingStarted.render.test.tsx',
    'src/components/__tests__/tierARecoveryAndEditor.render.test.tsx',
    'src/domain/improvements/claims/IMP-454.json',
    'src/domain/improvements/entries/imp-454.ts',
    'src/domain/improvements/prose/imp-454.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/onboarding.ts',
      requiredSubstrings: [
        'evaluateSetupState',
        'countSampleRecords',
        'collectSampleSpeciesNames',
        'evaluateSampleSizeBudget',
        'buildSetupCompletionPatch',
        'needsGettingStarted',
      ],
      rationale:
        'The classifier is the single answer to “is this workspace new, sample-only or real”; the shell gate, the Home strip and the global remove action all read it, so one missing piece would silently split their verdicts.',
    },
    {
      filePath: 'src/storage/webSqliteAdapter.ts',
      requiredSubstrings: ["initialSeed", 'buildEmptyShellSnapshot', "seedMode === 'sample'"],
      rationale:
        'Every automatic path (fresh, empty, ephemeral, corrupt, fallback) must land on the empty shell; only an explicit `initialSeed: sample` reset may seed the herds.',
    },
    {
      filePath: 'src/hooks/workspaceStore/useStartupHydration.ts',
      requiredSubstrings: ['buildEmptyShellSnapshot'],
      rationale:
        'Emergency startup recovery is an automatic path too: a crash must never fill a real workspace with sample records.',
    },
    {
      filePath: 'src/hooks/workspaceStore/useSpeciesDataActions.ts',
      requiredSubstrings: [
        'addSampleDataForSpeciesAction',
        'removeAllSampleDataAction',
        'completeGettingStartedAction',
        'collectSampleSpeciesNames',
      ],
      rationale:
        'The global add/remove pair and the setup completion write are the only ways sample rows appear or disappear by choice; they must stay one write each so a partial setup cannot be observed.',
    },
    {
      filePath: 'src/hooks/workspaceStore/useBackupFileTransfers.ts',
      requiredSubstrings: ['purgeSpeciesTestingDataPure', 'removedSampleNote'],
      rationale:
        'An import must replace the sample herd of every species it brings, inside the same `replaceSnapshot` write, and say so in the receipt — otherwise sample and real records mix silently.',
    },
    {
      filePath: 'src/components/GettingStartedScreen.tsx',
      requiredSubstrings: [
        'evaluateSampleSizeBudget',
        'Start with an empty workspace',
        'Import my records',
        'Explore with a sample herd',
      ],
      rationale:
        'The three choices and the device-budget gate are the screen’s whole purpose; losing the budget check hands a Tier 1 phone a sample herd it cannot hold.',
    },
    {
      filePath: 'src/components/WipedStorageRecoveryModal.tsx',
      requiredSubstrings: ['onStartOverEmpty', 'onReloadSampleData'],
      rationale:
        'Recovery must not hide a sample reload behind a “start fresh” label again: the two resets stay separate, plainly named actions.',
    },
  ],
};
