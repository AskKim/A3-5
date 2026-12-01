/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Nothing written by a newer build is silently flattened any more — JSON
 * backups, vault envelopes, archive ZIP bundles, imported databases and the database already on the
 * device all refuse it by name, from one shared guard.
 * PART 2 — FOR AI / DEVELOPERS: IMP-397. Registered through `./index.ts`, which is generated; the
 * rendered prose lives in `../prose/imp-397.ts` so it stays out of the data chunk.
 */

import type { ImprovementEntry } from '../types';

export const IMP_397: ImprovementEntry = {
  id: 'IMP-397',
  claimToken: '998ac42c-02c3-4b1b-836a-14a98c8d7428',
  title: 'Every Restore Path Refuses A Newer File, From One Guard',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'src/domain/models.ts',
    'src/domain/syncAndExports.ts',
    'src/domain/backupVault.ts',
    'src/domain/backupArchive.ts',
    'src/domain/archiveInspector.ts',
    'src/storage/archiveAndImport.worker.ts',
    'src/storage/offThreadWorkerClient.ts',
    'src/storage/storageAdapter.ts',
    'src/storage/webSqliteAdapter.ts',
    'src/hooks/workspaceStore/useStartupHydration.ts',
    'src/hooks/workspaceStore/startupSchemaNotice.ts',
    'src/hooks/workspaceStore/storeNoticeActions.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/engine/primitives/crypto.ts',
    'src/domain/improvements/entries/imp-397.ts',
    'src/domain/improvements/prose/imp-397.ts',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
    'src/domain/__tests__/backupVault.test.ts',
    'src/domain/__tests__/syncAndExports.test.ts',
    'src/domain/__tests__/archiveInspector.test.ts',
    'src/domain/__tests__/schemaStampGuard.test.ts',
    'src/hooks/__tests__/newerSchemaNotice.test.ts',
    'src/hooks/__tests__/newerSchemaNoticeStore.test.ts',
    'src/hooks/__tests__/startupSchemaNotice.test.ts',
    'src/hooks/__tests__/storeNoticeActions.test.ts',
    'src/hooks/__tests__/support/newerSchemaDatabase.ts',
    'src/engine/__tests__/storageAndCrypto.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/domain/models.ts',
      requiredSubstrings: [
        'export function readDeclaredSchemaVersion(',
        'export function assertSchemaNotFromFuture(',
      ],
      rationale:
        'The guard needs one owner: the archive ZIP path was missed precisely because three surfaces each read the stamp their own way.',
    },
    {
      filePath: 'src/domain/backupVault.ts',
      requiredSubstrings: [
        'function validateArchiveBundleRoot(',
        'assertSchemaNotFromFuture(declaredSchemaVersion',
      ],
      rationale:
        'The synthetic `pedigree-backup` root built from an archive bundle is where a newer bundle used to become a current one.',
    },
    {
      filePath: 'src/hooks/workspaceStore/startupSchemaNotice.ts',
      requiredSubstrings: [
        'export function resolveBannerMessage(',
        'export function resolveBannerDismissal(',
      ],
      rationale:
        'The notice shares one banner slot with real errors, so the precedence and the dismissal rule must live in one pure place instead of being re-derived in the store and in App.tsx.',
    },
    {
      filePath: 'src/storage/webSqliteAdapter.ts',
      requiredSubstrings: ['getNewerSchemaNotice(): string | null', 'assertDatabaseNotFromFuture'],
      rationale:
        'Boot still opens a database from a newer build, so the notice is the only thing standing between the user and editing into a loss.',
    },
  ],
};
