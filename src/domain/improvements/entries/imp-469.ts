/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Getting Started screen, one-click sample add/remove on Home and Settings,
 * import that replaces the sample herd, and recovery buttons that say what they do.
 * PART 2 — FOR AI / DEVELOPERS: IMP-469, allocated from `claims/IMP-469.json` (claimToken below).
 * The setup-state half of `handoff-new-user-onboarding` is IMP-454; this entry is rows 3–7 on top of
 * it, and its prose lives in `../prose/imp-469.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_469: ImprovementEntry = {
  id: 'IMP-469',
  claimToken: 'd6b2a9a5-1e41-4521-9556-55c8cd04a2cd',
  title: 'Getting Started And One-Click Sample Data',
  category: 'species-ux',
  topic: 'app-shell-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/GettingStartedScreen.tsx',
    'src/components/SampleDataNotice.tsx',
    'src/components/HomeSpeciesScreen.tsx',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/components/ExternalImporterPanel.tsx',
    'src/components/HerdScreen.tsx',
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/herdScreenStoreProps.ts',
    'src/components/development/DestructiveResetLab.tsx',
    'src/components/developmentScreenStoreProps.ts',
    'src/components/WipedStorageRecoveryModal.tsx',
    'src/components/routes/home.tsx',
    'src/components/settingsScreenStoreProps.ts',
    'src/App.tsx',
    'src/domain/onboarding.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/workspaceStore/useSpeciesDataActions.ts',
    'src/hooks/workspaceStore/useBackupFileTransfers.ts',
    'src/hooks/workspaceStore/useSyncActions.ts',
    'src/hooks/workspaceStore/storeFacades.ts',
    'src/storage/webSqliteAdapter.ts',
    'src/storage/sampleSeedSnapshot.ts',
    'src/components/__tests__/gettingStarted.render.test.tsx',
    'src/components/__tests__/tierARecoveryAndEditor.render.test.tsx',
    'src/domain/__tests__/onboarding.test.ts',
    'src/domain/improvements/claims/IMP-469.json',
    'src/domain/improvements/entries/imp-469.ts',
    'src/domain/improvements/prose/imp-469.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/onboarding.ts',
      requiredSubstrings: [
        'countSampleRecords',
        'collectSampleSpeciesNames',
        'evaluateSampleSizeBudget',
        'buildSetupCompletionPatch',
        'selectPresetSpeciesProfiles',
      ],

    },
    {
      filePath: 'src/components/GettingStartedScreen.tsx',
      requiredSubstrings: [
        'evaluateSampleSizeBudget',
        'Start with an empty workspace',
        'Import my records',
        'Explore with a sample herd',
      ],

    },
    {
      filePath: 'src/hooks/workspaceStore/useSpeciesDataActions.ts',
      requiredSubstrings: [
        'addSampleDataForSpeciesAction',
        'removeAllSampleDataAction',
        'completeGettingStartedAction',
        'collectSampleSpeciesNames',
      ],

    },
    {
      filePath: 'src/hooks/workspaceStore/useBackupFileTransfers.ts',
      requiredSubstrings: ['purgeSpeciesTestingDataPure', 'removedSampleNote'],

    },
    {
      filePath: 'src/components/WipedStorageRecoveryModal.tsx',
      requiredSubstrings: ['onStartOverEmpty', 'onReloadSampleData'],

    },
    {
      filePath: 'src/components/HerdScreen.tsx',
      requiredSubstrings: ['isSampleTestingId(a.id)', 'speciesSampleRecordCount', 'Sample'],
      rationale:
        'The herd registry is where silent mixing would hurt most: sample rows keep a visible chip and filter, and the first own animal in a species that still holds sample rows is asked about before it is written.',
    },
    {
      filePath: 'src/storage/webSqliteAdapter.ts',
      requiredSubstrings: ["options?.initialSeed ?? 'empty'"],

    },
  ],
};
