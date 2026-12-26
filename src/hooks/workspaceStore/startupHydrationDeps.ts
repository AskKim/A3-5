/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The input list the startup hook takes from the store.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Dependency types for `useStartupHydration`, split out so the hook file imports one type module
 * instead of every storage and domain module it describes.
 */
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type {
  PedigreeGenerationDepth,
  WorkspaceSnapshot,
} from '../../domain/models';
import type { SyncConflictEntry } from '../../domain/syncOutbox';
import type { WipedStorageRecoveryContext } from '../../storage/opfsStorage';
import type { StorageProtectionStatus } from '../../storage/storageProtection';
import type { StorageAdapter } from '../../storage/storageAdapter';
import type { WorkspaceRoute } from './workspaceRoutes';

export interface StartupHydrationDeps {
  adapterRef: MutableRefObject<StorageAdapter | null>;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  setSnapshot: Dispatch<SetStateAction<WorkspaceSnapshot | null>>;
  setIsLoading: Dispatch<SetStateAction<boolean>>;
  setWipedRecoveryContext: Dispatch<SetStateAction<WipedStorageRecoveryContext | null>>;
  setErrorMessage: Dispatch<SetStateAction<string | null>>;
  /** The boot-time notice about a database from a newer build; kept apart from real errors so one
   * dismissal cannot silently swallow the other. */
  setStartupSchemaNotice: Dispatch<SetStateAction<string | null>>;
  setStatusMessage: Dispatch<SetStateAction<string | null>>;
  setPedigreeGenerations: Dispatch<SetStateAction<PedigreeGenerationDepth>>;
  setActiveSpeciesName: Dispatch<SetStateAction<string>>;
  setSelectedAnimalId: Dispatch<SetStateAction<string | null>>;
  setHighlightedCageId: Dispatch<SetStateAction<string | null>>;
  setHighlightedTaskId: Dispatch<SetStateAction<string | null>>;
  setRoute: Dispatch<SetStateAction<WorkspaceRoute>>;
  setStorageStatus: Dispatch<SetStateAction<StorageProtectionStatus | null>>;
  setSyncConflicts: Dispatch<SetStateAction<SyncConflictEntry[]>>;
  syncConflictsRef: MutableRefObject<SyncConflictEntry[]>;
  refreshVaultAndColdStore: () => Promise<void>;
  ensureMaxRevIndexInitialized: () => Promise<void>;
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
}
