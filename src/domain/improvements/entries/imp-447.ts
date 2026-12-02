/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A brand-new install no longer opens on eleven species and 1,988 sample
 * animals. It opens empty, with the preset species ready, and the app now knows the difference
 * between "nobody has said what this workspace is yet" and "somebody's barn" instead of guessing.
 * PART 2 — FOR AI / DEVELOPERS: IMP-447, allocated from `claims/IMP-447.json` (claimToken below).
 *
 * The setup-state half of `handoff-new-user-onboarding`, deliberately shipped before the Getting
 * Started screen so the screen has a decision to read rather than a guess to make.
 *
 * 1. `src/domain/onboarding.ts` adds `evaluateSetupState(snapshot)`: `isPristineWorkspace` from
 *    `hasNonTestingWorkspaceData`, `sampleRecordCount` / `sampleSpeciesNames` from
 *    `countSpeciesTestingRecords` (the badge predicate), `realRecordCount` from non-`seed-` rows,
 *    and `needsGettingStarted` only for a workspace with no records at all, no `setupCompletedAt`
 *    and no onboarded name. A grandfathered sample-only install has sample rows, an imported backup
 *    carries `workspaceNameOnboarded`, so neither is re-prompted.
 * 2. `WorkspaceSettings` gains optional `setupCompletedAt` and `initialWorkspaceMode`
 *    (`'sample' | 'empty' | 'import'`), round-tripped through the SQLite row mapper/writer, the
 *    backup reader and the field allowlist. Nothing persisted was renamed.
 * 3. Every automatic seed path now writes `buildEmptyShellSnapshot()` instead of
 *    `buildFullPredefinedSampleSnapshot()`: the ephemeral/private-browsing session, a fresh install,
 *    an empty database, the fallback store, the read path with no database, and the emergency
 *    startup recovery. Sample rows appear only from an explicit action (`useSpeciesDataActions`),
 *    which still owns the seed and factory-reset calls.
 *
 * `allowSeedFresh` keeps its meaning as "this is the owner's fresh start after corruption"; it now
 * yields an empty workspace instead of reloading samples, which is what its recovery button will be
 * split into on the next row.
 */
import type { ImprovementEntry } from '../types';

export const IMP_447: ImprovementEntry = {
  id: 'IMP-447',
  claimToken: '64e0ce4a-8f50-438e-8c80-565fec8a1ce9',
  title: 'A Brand-New Workspace Starts Empty, And Says So',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/onboarding.ts',
    'src/domain/models.ts',
    'src/domain/syncAndExports.ts',
    'src/domain/inputSanitization.ts',
    'src/storage/webSqliteAdapter.ts',
    'src/storage/sqliteRowMappers.ts',
    'src/storage/sqliteRowWriters.ts',
    'src/hooks/workspaceStore/useStartupHydration.ts',
    'src/domain/__tests__/onboarding.test.ts',
    'src/storage/__tests__/webSqliteAdapterEphemeral.test.ts',
    'src/storage/__tests__/webSqliteAdapterJsonFallback.test.ts',
    'src/storage/__tests__/webSqliteAdapterRecovery.test.ts',
    'src/storage/__tests__/crossTabLockAndReload.test.ts',
    'src/storage/__tests__/nativeBackingStore.test.ts',
    'src/storage/__tests__/restrictedBrowserAndBfcache.test.ts',
    'src/domain/improvements/claims/IMP-447.json',
    'src/domain/improvements/entries/imp-080.ts',
    'src/domain/improvements/entries/imp-350.ts',
    'src/domain/improvements/entries/imp-359.ts',
    'src/domain/improvements/entries/imp-439.ts',
    'src/domain/improvements/entries/imp-447.ts',
    'src/domain/improvements/prose/imp-447.ts',
    'docs/plans/handoff-new-user-onboarding.yaml',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/onboarding.ts',
      requiredSubstrings: ['evaluateSetupState', 'needsGettingStarted', 'sampleRecordCount'],
      rationale:
        'This module is the only definition of "brand new" versus "somebody uses this"; a screen or a strip that re-implements it will drift from the prompt the user already answered.',
    },
    {
      filePath: 'src/storage/webSqliteAdapter.ts',
      requiredSubstrings: ['initializeFreshEmptyShell', 'buildEmptyShellSnapshot'],
      forbiddenSubstrings: [
        'initializeFreshSeed',
        'initializeEphemeralSeed',
        'initializeSeedEmptySqlite',
      ],
      rationale:
        'These are the automatic boot paths. One reintroduced sample seed fills a real breeder workspace with test animals on a crash, a private-browsing session or a corrupt database.',
    },
    {
      filePath: 'src/hooks/workspaceStore/useStartupHydration.ts',
      requiredSubstrings: ['buildEmptyShellSnapshot'],
      forbiddenSubstrings: ['buildFullPredefinedSampleSnapshot'],
      rationale:
        'Emergency startup recovery is the last place that must not invent records: it runs when the database just failed, and the owner is about to be asked what to do.',
    },
    {
      filePath: 'src/domain/models.ts',
      requiredSubstrings: ['setupCompletedAt', 'initialWorkspaceMode'],
      rationale:
        'Both settings are optional and additive on purpose: an older build must round-trip a newer backup without dropping the flag that keeps Getting Started from re-prompting.',
    },
    {
      filePath: 'src/storage/sqliteRowWriters.ts',
      requiredSubstrings: ['setupCompletedAt', 'initialWorkspaceMode'],
      rationale:
        'The fields only survive a save and a restart if the writer emits them; the mapper alone would read a key nothing writes.',
    },
  ],
};
