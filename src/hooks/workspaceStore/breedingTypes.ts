/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared types for breeding writes, kept in their own file so the lazy breeding code and the hook that calls it do not import each other.
 * PART 2 — FOR AI / DEVELOPERS: Types used by `useBreeding.ts` and its lazy helpers (`logBreedingActionLazy.ts`, `closeKindlingCheckChoresLazy.ts`).
 */
import type {
  Animal,
  BreedingRecord,
  ServiceFeeDirection,
  WorkspaceSnapshot,
  WorkspaceTask,
} from '../../domain/models';
import type { SnapshotWritePatch } from './snapshotWritePatch';
import type { SyncOperation } from '../../domain/syncOutbox';

export interface LogBreedingParams {
  sire?: Animal;
  quickSireName?: string;
  dam?: Animal;
  quickDamName?: string;
  bredDateIso: string;
  status: BreedingRecord['status'];
  serviceFeeCents?: number;
  serviceFeeDirection?: ServiceFeeDirection;
  notes: string;
  autoScheduleChores: boolean;
  editBreeding?: BreedingRecord;
  /** Revision the edit form opened on, so a stale save can be refused. */
  editBreedingBaseRev?: number;
  /**
   * Skip a cascaded chore an existing task already covers (same animal, same day). The calendar
   * import turns this on, so a chore the keeper already has is linked, never doubled.
   */
  dedupeCascadedTasks?: boolean;
  /** The screen shows its own placed notice, so the page-wide banner stays quiet. */
  suppressStatusMessage?: boolean;
}

export interface BreedingAdapter {
  saveAnimalsBatch(animals: Animal[]): Promise<void>;
  saveBreeding(breeding: BreedingRecord): Promise<void>;
  /** Optional: one batch write for the kindling CSV import so a failure cannot leave half the rows. */
  saveBreedingsBatch?(breedings: BreedingRecord[]): Promise<void>;
  /** Optional: one verified write for the pairing, its new quick parents and its cascaded chores. */
  saveBreedingWithTasks?(
    breeding: BreedingRecord,
    animals: Animal[],
    tasks: WorkspaceTask[],
    mirrorSnapshot?: WorkspaceSnapshot
  ): Promise<void>;
  saveTasksBatch(tasks: WorkspaceTask[]): Promise<void>;
  saveTask(task: WorkspaceTask): Promise<void>;
  deleteTasksBatch(taskIds: string[]): Promise<void>;
  deleteBreeding(breedingId: string): Promise<void>;
}

export interface BreedingDeps {
  snapshot: WorkspaceSnapshot | null;
  snapshotRef: { current: WorkspaceSnapshot | null };
  activeSpeciesName: string;
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  adapter: BreedingAdapter;
  deviceId: string;
  nextEntityRev: (entityUuid: string, currentRev?: number) => number;
  allocateNextLogicalCounter: () => number;
  nowIsoUtc: () => string;
  recordOutboxOps: (operations: SyncOperation[]) => Promise<void>;
  reloadFromAdapter: (patch?: SnapshotWritePatch) => Promise<void>;
  notify: (message: string) => void;
  reportPersistenceFailure: (action: string, error: unknown) => void;
  isOnline: () => boolean;
  setPendingCalendarSync: (payload: { tasks: WorkspaceTask[]; filenameHint: string }) => void;
}
