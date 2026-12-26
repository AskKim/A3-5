/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared types for the reload slice — what a reload reads and which selections it re-checks.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useSnapshotReload.ts` so the reload action module and the watcher hook share the
 * deps type and the selection shape without importing the hook.
 */
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { Animal, PedigreeGenerationDepth, WorkspaceSnapshot } from '../../domain/models';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import type { WipedStorageRecoveryContext } from '../../storage/opfsStorage';
import type { BoundedPhotoDataCache } from '../../storage/photoHydration';
import type { StorageAdapter } from '../../storage/storageAdapter';
import type { SnapshotWritePatch } from './snapshotWritePatch';

/** The four pieces of selection a reload has to re-validate against the fresh snapshot. */
export interface ReloadSelections {
  selectedAnimalId: string | null;
  pedigreeAnimalId: string | null;
  highlightedTaskId: string | null;
  activeSpeciesName: string;
}

export interface SnapshotReloadDeps {
  isLoading: boolean;
  adapterRef: MutableRefObject<StorageAdapter | null>;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  photoCacheRef: MutableRefObject<BoundedPhotoDataCache>;
  pedigreeAncestorCacheRef: MutableRefObject<Map<string, Animal>>;
  loadedPedigreeArchiveKeysRef: MutableRefObject<Set<string>>;
  syncOperationsRef: MutableRefObject<SyncOperation[]>;
  syncConflictsRef: MutableRefObject<SyncConflictEntry[]>;
  syncOperationsHydratedRef: MutableRefObject<boolean>;
  snapshot: WorkspaceSnapshot | null;
  wipedRecoveryContext: WipedStorageRecoveryContext | null;
  setSnapshot: Dispatch<SetStateAction<WorkspaceSnapshot | null>>;
  setPedigreeGenerations: Dispatch<SetStateAction<PedigreeGenerationDepth>>;
  setSyncOperations: Dispatch<SetStateAction<SyncOperation[]>>;
  setSyncConflicts: Dispatch<SetStateAction<SyncConflictEntry[]>>;
  setSelectedAnimalId: Dispatch<SetStateAction<string | null>>;
  setPedigreeAnimalId: Dispatch<SetStateAction<string | null>>;
  setHighlightedTaskId: Dispatch<SetStateAction<string | null>>;
  setActiveSpeciesName: Dispatch<SetStateAction<string>>;
  rebuildMaxRevIndex: (ops: SyncOperation[]) => void;
  refreshStorageStatus: () => unknown;
  refreshVaultAndColdStore: () => Promise<void>;
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  notify: (message: string) => void;
}

export interface SnapshotReload {
  reloadFromAdapter: (patch?: SnapshotWritePatch) => Promise<void>;
  reloadFromAdapterSilently: () => Promise<void>;
}
