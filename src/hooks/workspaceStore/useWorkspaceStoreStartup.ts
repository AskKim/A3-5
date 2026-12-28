/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The store's opening steps: shell effects, route history and the first screen after loading.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shell effects, route history and startup hydration wiring, split by job out of
 * `useWorkspaceStore`. Hook order is unchanged: shell effects, route history, startup hydration.
 */
import type { IPlatformBridge } from '@engine/bridge/index';
import { useWorkspaceShellEffects } from './useWorkspaceShellEffects';
import { useWorkspaceRouteHistory } from './workspaceStoreConcerns';
import { useStartupHydration } from './useStartupHydration';
import type { WorkspaceShellEffectsDeps } from './workspaceShellEffectsDeps';
import type { StartupHydrationDeps } from './startupHydrationTypes';

export interface UseWorkspaceStoreStartupDeps
  extends WorkspaceShellEffectsDeps,
    StartupHydrationDeps {
  activeBridge: IPlatformBridge;
  selectedAnimalId: string | null;
}

export function useWorkspaceStoreStartup(deps: UseWorkspaceStoreStartupDeps) {
  const {
    activeBridge,
    route,
    selectedAnimalId,
    setSelectedAnimalId,
    setRoute,
  } = deps;

  // Sync active route into diagnostic logger
  // =============================================================================================
  // Startup: snapshot load, hydration and wiped-recovery detection
  // =============================================================================================

  useWorkspaceShellEffects({
    route,
    isLoading: deps.isLoading,
    snapshot: deps.snapshot,
    statusMessage: deps.statusMessage,
    statusMessageId: deps.statusMessageId,
    setStatusMessage: deps.setStatusMessage,
    setGoogleAuthConnected: deps.setGoogleAuthConnected,
    setGoogleUserEmail: deps.setGoogleUserEmail,
    syncOperationsRef: deps.syncOperationsRef,
    syncOperationsHydratedRef: deps.syncOperationsHydratedRef,
    setSyncOperations: deps.setSyncOperations,
    loadSyncOperationsFromIdbAndIndex: deps.loadSyncOperationsFromIdbAndIndex,
  });

  // Route history, the address-bar sync and the phone's Back stack live in
  // `useWorkspaceRouteHistory`.
  const { stepBack } = useWorkspaceRouteHistory({
    activeBridge,
    route,
    isLoading: deps.isLoading,
    selectedAnimalId,
    setSelectedAnimalId,
    setRoute,
  });

  // Initialize local SQLite / IndexedDB store for fast first paint; defer non-critical probes & auto-repair
  const { retryStartup } = useStartupHydration({
    adapterRef: deps.adapterRef,
    snapshotRef: deps.snapshotRef,
    setSnapshot: deps.setSnapshot,
    setIsLoading: deps.setIsLoading,
    setWipedRecoveryContext: deps.setWipedRecoveryContext,
    setErrorMessage: deps.setErrorMessage,
    setStartupSchemaNotice: deps.setStartupSchemaNotice,
    setStatusMessage: deps.setStatusMessage,
    setPedigreeGenerations: deps.setPedigreeGenerations,
    setActiveSpeciesName: deps.setActiveSpeciesName,
    setSelectedAnimalId,
    setHighlightedCageId: deps.setHighlightedCageId,
    setHighlightedTaskId: deps.setHighlightedTaskId,
    setRoute,
    setStorageStatus: deps.setStorageStatus,
    setSyncConflicts: deps.setSyncConflicts,
    syncConflictsRef: deps.syncConflictsRef,
    refreshVaultAndColdStore: deps.refreshVaultAndColdStore,
    ensureMaxRevIndexInitialized: deps.ensureMaxRevIndexInitialized,
    enqueueStoreMutation: deps.enqueueStoreMutation,
  });

  return { stepBack, retryStartup };
}
