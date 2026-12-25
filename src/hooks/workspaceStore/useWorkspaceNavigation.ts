/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Switches species, opens the shared memo pad, builds the active species view and wires backup exports and restore steps.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species navigation and the species-isolated view: `selectSpeciesWorkspace`, `openAllSpeciesMemo`,
 * `setRouteWithMemoReset`, `useSpeciesSelection`, `activeSpeciesData`, `useBackupExports` and the
 * shared `restorePorts` bundle, moved from `useWorkspaceStore.ts` unchanged.
 */
import { useCallback, useMemo } from 'react';
import { isSameSpecies } from '../../domain/models';
import { requireAdapter } from '../../domain/models/helpers';
import { clearPhotoCache } from './usePhotoCache';
import { createSliceRestorePorts, type SliceRestorePorts } from './slicePorts';
import { useBackupExports } from './useBackupExports';
import { useSpeciesSelection } from './useSpeciesSelection';
import type { ActiveSpeciesData, StoreState } from './storeTypes';
import type { WorkspaceRoute } from './workspaceRoutes';

interface WorkspaceNavigationDeps {
  state: StoreState;
  refreshVaultAndColdStore: () => Promise<void>;
  clearLocalSyncAndBackupReminderState: () => Promise<void>;
}

export function useWorkspaceNavigation({
  state,
  refreshVaultAndColdStore,
  clearLocalSyncAndBackupReminderState,
}: WorkspaceNavigationDeps) {
  const {
    activeSpeciesNameRef,
    pedigreeAncestorCacheRef,
    loadedPedigreeArchiveKeysRef,
    setActiveSpeciesName,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    setHighlightedTaskId,
    setMemoScope,
    setRoute,
    activeSpeciesName,
    route,
    pedigreeAnimalId,
    selectedAnimalId,
    snapshot,
    localLastBackupMeta,
    localSnoozedUntilMs,
    clockSkewMs,
    writeQueueRef,
    snapshotRef,
    adapterRef,
    photoCacheRef,
    activeBridge,
    wipedRecoveryContext,
    setWipedRecoveryContext,
  } = state;

  /**
   * Switches the active livestock species and clears any cross-species animal selection
   * so records from another species can NEVER bleed into the new species workspace.
   */
  const selectSpeciesWorkspace = useCallback(
    (speciesName: string, targetRoute: WorkspaceRoute = 'dashboard') => {
      if (!isSameSpecies(activeSpeciesNameRef.current, speciesName)) {
        pedigreeAncestorCacheRef.current.clear();
        loadedPedigreeArchiveKeysRef.current.clear();
      }
      setActiveSpeciesName(speciesName);
      setSelectedAnimalId(null);
      setPedigreeAnimalId(null);
      setHighlightedTaskId(null);
      setMemoScope('species');
      setRoute(targetRoute);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }
    },
    []
  );

  /** Opens the shared All species memo pad directly, from Home or the memo scope dropdown. */
  const openAllSpeciesMemo = useCallback(() => {
    setMemoScope('all');
    setRoute('memo');
  }, []);

  /** Shell navigation always returns the memo pad to the active species pad. */
  const setRouteWithMemoReset = useCallback((next: WorkspaceRoute) => {
    setMemoScope('species');
    setRoute(next);
  }, []);

  const { baseSpeciesData, conflictsBySpeciesAnimalId, coiByAnimalId } = useSpeciesSelection({
    snapshot,
    activeSpeciesName,
    route,
    pedigreeAnimalId,
    selectedAnimalId,
  });

  const activeSpeciesData: ActiveSpeciesData | null = useMemo(() => {
    if (!baseSpeciesData) return null;
    return {
      ...baseSpeciesData,
      conflictsByAnimalId: conflictsBySpeciesAnimalId.map,
      conflictedAnimalCount: conflictsBySpeciesAnimalId.conflictedAnimalCount,
      activeConflictAnimalCount: conflictsBySpeciesAnimalId.activeConflictAnimalCount,
      coiByAnimalId,
    };
  }, [baseSpeciesData, conflictsBySpeciesAnimalId, coiByAnimalId]);

  // =============================================================================================
  // Backup meta, export hydration and native vault mirroring
  // =============================================================================================

  const {
    backupStatus,
    hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped,
    saveSafetyRollingBackup,
  } = useBackupExports({
    snapshot,
    localLastBackupMeta,
    localSnoozedUntilMs: route === 'home' ? Infinity : localSnoozedUntilMs,
    clockSkewMs,
    writeQueueRef,
    snapshotRef,
    adapterRef,
    photoCacheRef,
    activeBridge,
    refreshVaultAndColdStore,
  });

  /**
   * The one restore order both vaults run: safety backup, cache clear, snapshot replace, sync-state
   * clear, vault refresh. Built once so the rolling and OPFS paths cannot drift apart.
   */
  const restorePorts = useMemo<SliceRestorePorts>(
    () =>
      createSliceRestorePorts({
        wipedRecoveryDetected: Boolean(wipedRecoveryContext?.detected),
        saveSafetyRollingBackup,
        replaceSnapshot: (snap) => requireAdapter(adapterRef).replaceSnapshot(snap),
        clearPhotoCache: () => clearPhotoCache(photoCacheRef),
        clearLocalSyncAndBackupReminderState,
        clearWipedRecoveryContext: () => setWipedRecoveryContext(null),
        refreshVaultAndColdStore,
      }),
    [
      saveSafetyRollingBackup,
      clearLocalSyncAndBackupReminderState,
      refreshVaultAndColdStore,
      wipedRecoveryContext,
    ]
  );

  return {
    selectSpeciesWorkspace,
    openAllSpeciesMemo,
    setRouteWithMemoReset,
    activeSpeciesData,
    backupStatus,
    hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped,
    saveSafetyRollingBackup,
    restorePorts,
  };
}
