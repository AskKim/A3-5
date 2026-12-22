/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The bundle of store ports every collection action family needs, in one place
 * so the composer and the per-family hooks cannot drift apart.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `useCollectionActions` (IMP-4xx). `CollectionActionsDeps` is still exported
 * from `useCollectionActions.ts` for its callers; this module is the definition, not a new contract.
 */
import type { MutableRefObject } from 'react';
import type { StorageAdapter } from '../../storage/storageAdapter';
import type { EntityCrudPorts } from './entityCrudController';
import type { SliceCorePorts } from './slicePorts';
import type { WorkspaceSnapshot } from '../../domain/models';
import { clearPhotoCache } from './usePhotoCache';

/** The collection persistence calls this slice needs, picked from the storage adapter. */
type CollectionActionsAdapterPort = Pick<
  StorageAdapter,
  'deleteAnimalReservation' |
  'deleteClientContact' |
  'deleteJournalEntry' |
  'deleteJudgeAssignment' |
  'deleteJudgeClub' |
  'deleteJudgeExpense' |
  'deleteLedgerEntry' |
  'deleteMileageLog' |
  'deleteProcessingLog' |
  'deleteWaitlistEntry' |
  'deleteWoolHarvest' |
  'deleteYouthProjectBook' |
  'replaceSnapshot' |
  'saveAnimal' |
  'saveAnimalReservation' |
  'saveClientContact' |
  'saveJournalEntry' |
  'saveJudgeAssignment' |
  'saveJudgeClub' |
  'saveJudgeExpense' |
  'saveLedgerEntry' |
  'saveMileageLog' |
  'saveProcessingLog' |
  'saveTask' |
  'saveWaitlistEntry' |
  'saveWoolHarvest' |
  'saveYouthProjectBook'
>;

export interface CollectionActionsDeps extends SliceCorePorts {
  entityCrudPorts: EntityCrudPorts;
  adapterRef: MutableRefObject<CollectionActionsAdapterPort | null>;
  snapshot: WorkspaceSnapshot | null;
  photoCacheRef: Parameters<typeof clearPhotoCache>[0];
  saveSafetyRollingBackup: (snapshot: WorkspaceSnapshot) => Promise<unknown>;
  /** Refreshes the Local Backups and Offloaded animals lists after a restore writes cold bundles. */
  refreshVaultAndColdStore?: () => Promise<void>;
  activeSpeciesNameRef: MutableRefObject<string>;
  clearLocalSyncAndBackupReminderState: () => Promise<void>;
  setWipedRecoveryContext: (
    context: import('../../storage/opfsStorage').WipedStorageRecoveryContext | null
  ) => void;
  setImportConflictAlert: (
    alert: { message: string; speciesNames: string[]; conflictedCount: number } | null
  ) => void;
}
