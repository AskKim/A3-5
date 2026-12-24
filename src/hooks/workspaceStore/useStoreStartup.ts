/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Loads the saved workspace at startup and recovers it if needed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Wire-up of `useStartupHydration`, moved from `useWorkspaceStore.ts` unchanged.
 */
import { useStartupHydration } from './useStartupHydration';
import type { StoreState } from './storeTypes';

interface StoreStartupDeps {
  state: StoreState;
  refreshVaultAndColdStore: () => Promise<void>;
  ensureMaxRevIndexInitialized: () => Promise<void>;
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
}

export function useStoreStartup({
  state,
  refreshVaultAndColdStore,
  ensureMaxRevIndexInitialized,
  enqueueStoreMutation,
}: StoreStartupDeps) {
  const {
    adapterRef,
    snapshotRef,
    setSnapshot,
    setIsLoading,
    setWipedRecoveryContext,
    setErrorMessage,
    setStartupSchemaNotice,
    setStatusMessage,
    setPedigreeGenerations,
    setActiveSpeciesName,
    setSelectedAnimalId,
    setHighlightedCageId,
    setHighlightedTaskId,
    setRoute,
    setStorageStatus,
    setSyncConflicts,
    syncConflictsRef,
  } = state;

  // Initialize local SQLite / IndexedDB store for fast first paint; defer non-critical probes & auto-repair
  useStartupHydration({
    adapterRef,
    snapshotRef,
    setSnapshot,
    setIsLoading,
    setWipedRecoveryContext,
    setErrorMessage,
    setStartupSchemaNotice,
    setStatusMessage,
    setPedigreeGenerations,
    setActiveSpeciesName,
    setSelectedAnimalId,
    setHighlightedCageId,
    setHighlightedTaskId,
    setRoute,
    setStorageStatus,
    setSyncConflicts,
    syncConflictsRef,
    refreshVaultAndColdStore,
    ensureMaxRevIndexInitialized,
    enqueueStoreMutation,
  });
}
