/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared breeding types. The breeding hook and its lazy-loaded helpers both import this file, so they never import types from each other.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Type-only contracts for `useBreeding.ts` and its lazy helpers
 * (`logBreedingActionLazy.ts`, `closeKindlingCheckChoresLazy.ts`). Keeping them in this leaf
 * module breaks the import cycles without changing the lazy loading or any runtime behaviour.
 */
import type {
  Animal,
  BreedingRecord,
  ServiceFeeDirection,
  WorkspaceSnapshot,
  WorkspaceTask,
} from '../../domain/models';
import type { SyncOperation } from '../../domain/syncOutbox';
import type { SnapshotWritePatch } from './snapshotWritePatch';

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
