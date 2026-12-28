/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The species view the screens read: switching species, filtering the active species and its due counts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species switching, species selection, due-count publishing and the shaped active species data,
 * split by job out of `useWorkspaceStore`.
 */
import {
  useCallback,
  useEffect,
  useMemo,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react';
import { Animal, WorkspaceSnapshot, isSameSpecies } from '../../domain/models';
import { todayDateIso } from '../../domain/models/helpers';
import type { WorkspaceRoute } from './workspaceRoutes';
import type { ActiveSpeciesData } from './workspaceStoreTypes';
import { useSpeciesSelection } from './useSpeciesSelection';

export interface UseWorkspaceStoreSpeciesViewDeps {
  activeSpeciesNameRef: MutableRefObject<string>;
  pedigreeAncestorCacheRef: MutableRefObject<Map<string, Animal>>;
  loadedPedigreeArchiveKeysRef: MutableRefObject<Set<string>>;
  setActiveSpeciesName: Dispatch<SetStateAction<string>>;
  setSelectedAnimalId: Dispatch<SetStateAction<string | null>>;
  setPedigreeAnimalId: Dispatch<SetStateAction<string | null>>;
  setHighlightedTaskId: Dispatch<SetStateAction<string | null>>;
  setHighlightedCageId: Dispatch<SetStateAction<string | null>>;
  setPreselectedGrowthAnimalIds: Dispatch<SetStateAction<string[] | null>>;
  setMemoScope: Dispatch<SetStateAction<'species' | 'all'>>;
  setRoute: Dispatch<SetStateAction<WorkspaceRoute>>;
  snapshot: WorkspaceSnapshot | null;
  activeSpeciesName: string;
  route: WorkspaceRoute;
  pedigreeAnimalId: string | null;
  selectedAnimalId: string | null;
}

export function useWorkspaceStoreSpeciesView(deps: UseWorkspaceStoreSpeciesViewDeps) {
  const {
    activeSpeciesNameRef,
    pedigreeAncestorCacheRef,
    loadedPedigreeArchiveKeysRef,
    setActiveSpeciesName,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    setHighlightedTaskId,
    setHighlightedCageId,
    setPreselectedGrowthAnimalIds,
    setMemoScope,
    setRoute,
    snapshot,
    activeSpeciesName,
    route,
    pedigreeAnimalId,
    selectedAnimalId,
  } = deps;

  // Hydrate full syncOperations array only on routes that render sync/outbox UI; release on other routes
  // =============================================================================================
  // Route guard and workspace navigation
  // =============================================================================================

  /**
   * Switches the active livestock species and clears any cross-species animal selection
   * so records from another species can NEVER bleed into the new species workspace.
   */
  // =============================================================================================
  // Species selection and active species data
  // =============================================================================================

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
      setHighlightedCageId(null);
      setPreselectedGrowthAnimalIds(null);
      setMemoScope('species');
      setRoute(targetRoute);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }
    },
    []
  );

  const { baseSpeciesData, conflictsBySpeciesAnimalId, coiByAnimalId } = useSpeciesSelection({
    snapshot,
    activeSpeciesName,
    route,
    pedigreeAnimalId,
    selectedAnimalId,
  });

  useEffect(() => {
    const tasks = snapshot?.tasks;
    const todayIso = todayDateIso();
    let cancelled = false;
    void (async () => {
      const [{ computeDueCountsBySpecies }, { publishSpeciesDueCounts }] = await Promise.all([
        import('../../domain/speciesDueCounts'),
        import('../../app/speciesDueCountsStore'),
      ]);
      if (!cancelled) publishSpeciesDueCounts(tasks ? computeDueCountsBySpecies(tasks, todayIso) : {});
    })();
    return () => {
      cancelled = true;
    };
  }, [snapshot?.tasks]);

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

  return { selectSpeciesWorkspace, activeSpeciesData };
}
