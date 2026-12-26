/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared types for species backup and migration — what the hook and its two actions take.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useSpeciesBackupAndMigration.ts` so the ZIP backup action and the migration action
 * share one deps type and one adapter port without importing the hook.
 */
import type { MutableRefObject } from 'react';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { SyncOperation } from '../../domain/syncOutbox';

/** The one persistence call migration needs; the store's full `StorageAdapter` satisfies it. */
export interface SpeciesBackupAndMigrationAdapterPort {
  replaceSnapshot(snapshot: WorkspaceSnapshot): Promise<void>;
}

export interface SpeciesBackupAndMigrationDeps {
  /** Serializes writes through the store's single write queue. */
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  adapterRef: MutableRefObject<SpeciesBackupAndMigrationAdapterPort | null>;
  deviceId: string;
  allocateNextLogicalCounter: () => number;
  recordOutboxOps: (operations: SyncOperation[]) => Promise<void>;
  reloadFromAdapter: () => Promise<void>;
  notify: (message: string) => void;
  reportPersistenceFailure: (action: string, error: unknown) => void;
  /** Pre-destructive snapshot, taken before the whole-species rewrite. */
  saveSafetyRollingBackup: (snapshot: WorkspaceSnapshot, note?: string) => Promise<unknown>;
  /** The rendered snapshot: the export must match what the breeder is looking at. */
  snapshot: WorkspaceSnapshot | null;
  hydrateSnapshotForExport: (
    snapshot: WorkspaceSnapshot,
    filterSpecies?: string
  ) => Promise<WorkspaceSnapshot>;
  recordBackupExport: (format: 'zip' | 'json', fileName?: string) => Promise<void>;
  selectedAnimalId: string | null;
  pedigreeAnimalId: string | null;
  setSelectedAnimalId: (id: string | null) => void;
  setPedigreeAnimalId: (id: string | null) => void;
}

/** Label differences between the two slices that share these action bodies. */
export interface SpeciesBackupLabelStyle {
  /** Name the records CSV in the saved-archive notice. */
  recordsCsvLabel: boolean;
  /** Name the binder only when the archive actually wrote binder files. */
  binderLabelNeedsFiles: boolean;
}
