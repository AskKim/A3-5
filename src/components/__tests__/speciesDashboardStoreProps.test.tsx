// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The dashboard props builder is the seam between the store facades and the screen: it decides which
 * store call answers which prop. Most of that mapping is a rename the compiler checks, but three
 * things are not. The adapters that close over the active species can forward the wrong name and
 * still typecheck; the `void` wrappers can start returning a promise the screen never awaits; and
 * the settings patch hidden in `onHideSummaryGrid` can lose its `silent` option. Those are pinned
 * here, against a real store mounted on the in-memory adapter so the facade type stays honest.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { useWorkspaceStore } from '../../hooks/useWorkspaceStore';
import { createMemoryStorageAdapter } from '../../hooks/__tests__/support/memoryStorageAdapter';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  buildSpeciesDashboardScreenProps,
  type SpeciesDashboardStore,
  type SpeciesDashboardStoreProps,
} from '../speciesDashboardStoreProps';

afterEach(cleanup);

const SPECIES = 'Rabbit';

interface MountedDashboard {
  store: SpeciesDashboardStore;
  snapshot: WorkspaceSnapshot;
  activeSpeciesData: ActiveSpeciesData;
}

/** Mounts the real store so the builder is handed a genuine facade surface, not a hand-made stub. */
async function mountDashboard(): Promise<MountedDashboard> {
  const view = renderHook(() =>
    useWorkspaceStore({
      storageAdapter: createMemoryStorageAdapter(buildFullPredefinedSampleSnapshot()),
    })
  );
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await act(async () => {
    view.result.current.setRoute('dashboard');
  });
  await waitFor(() => expect(view.result.current.activeSpeciesData).not.toBeNull(), {
    timeout: 10_000,
  });

  const current = view.result.current;
  const snapshot = current.snapshot;
  const activeSpeciesData = current.activeSpeciesData;
  if (!snapshot || !activeSpeciesData) {
    throw new Error('the workspace store did not expose a loaded species snapshot');
  }
  return { store: current, snapshot, activeSpeciesData };
}

function buildProps(
  mounted: MountedDashboard,
  store: SpeciesDashboardStore = mounted.store
): SpeciesDashboardStoreProps {
  const navigate = vi.fn();
  const openSettings = vi.fn();
  return buildSpeciesDashboardScreenProps({
    store,
    snapshot: mounted.snapshot,
    activeSpeciesData: mounted.activeSpeciesData,
    activeSpeciesName: SPECIES,
    isPinned: false,
    navigate,
    openAnimal: vi.fn(),
    openSettings,
  });
}

describe('buildSpeciesDashboardScreenProps', () => {
  it('forwards the active species to the hub, conflict and migration adapters', async () => {
    const mounted = await mountDashboard();
    const moveHubBlock = vi.fn<SpeciesDashboardStore['moveSpeciesHubBlock']>();
    const reorderHubBlocks = vi.fn<SpeciesDashboardStore['reorderSpeciesHubBlocks']>();
    const locateConflicts = vi.fn<SpeciesDashboardStore['locateConflictsInHerd']>();
    const migrateAnimalsSpecies = vi.fn<SpeciesDashboardStore['migrateAnimalsSpecies']>();

    const props = buildProps(mounted, {
      ...mounted.store,
      moveSpeciesHubBlock: moveHubBlock,
      reorderSpeciesHubBlocks: reorderHubBlocks,
      locateConflictsInHerd: locateConflicts,
      migrateAnimalsSpecies,
    });

    expect(props.onMoveHubBlock?.('tasks', 'up')).toBeUndefined();
    expect(moveHubBlock).toHaveBeenCalledWith(SPECIES, 'tasks', 'up');

    expect(props.onReorderHubBlocks?.(['tasks', 'breedings'])).toBeUndefined();
    expect(reorderHubBlocks).toHaveBeenCalledWith(SPECIES, ['tasks', 'breedings']);

    expect(props.onLocateConflicts?.()).toBeUndefined();
    expect(locateConflicts).toHaveBeenCalledWith(SPECIES);

    await expect(props.onMigrateAnimalsSpecies(['a1'], 'Other')).resolves.toBeUndefined();
    expect(migrateAnimalsSpecies).toHaveBeenCalledWith(['a1'], 'Other', undefined);
  });

  it('keeps the void wrappers fire-and-forget and the summary-grid patch silent', async () => {
    const mounted = await mountDashboard();
    const profile = mounted.snapshot.speciesProfiles[0];
    if (!profile) throw new Error('the sample snapshot carries no species profile');

    const togglePinSpecies = vi.fn<SpeciesDashboardStore['togglePinSpeciesLanding']>();
    const deleteSpecies = vi.fn<SpeciesDashboardStore['deleteSpeciesProfile']>();
    const deleteSpeciesTestingData = vi.fn<SpeciesDashboardStore['deleteSpeciesTestingData']>();
    const deleteAllSpeciesRecords = vi.fn<SpeciesDashboardStore['deleteAllSpeciesRecords']>();
    const updateSettings = vi.fn<SpeciesDashboardStore['updateSettings']>();
    const setHighlightedTaskId = vi.fn<SpeciesDashboardStore['setHighlightedTaskId']>();
    const setHighlightedCageId = vi.fn<SpeciesDashboardStore['setHighlightedCageId']>();

    const props = buildProps(mounted, {
      ...mounted.store,
      togglePinSpeciesLanding: togglePinSpecies,
      deleteSpeciesProfile: deleteSpecies,
      deleteSpeciesTestingData,
      deleteAllSpeciesRecords,
      updateSettings,
      setHighlightedTaskId,
      setHighlightedCageId,
    });

    expect(props.onTogglePinSpecies(SPECIES)).toBeUndefined();
    expect(togglePinSpecies).toHaveBeenCalledWith(SPECIES);

    expect(props.onDeleteSpecies?.(profile)).toBeUndefined();
    expect(deleteSpecies).toHaveBeenCalledWith(profile);
    expect(props.onDeleteSpeciesTestingData?.(SPECIES)).toBeUndefined();
    expect(deleteSpeciesTestingData).toHaveBeenCalledWith(SPECIES);
    expect(props.onDeleteAllSpeciesRecords?.(SPECIES)).toBeUndefined();
    expect(deleteAllSpeciesRecords).toHaveBeenCalledWith(SPECIES);

    expect(props.onClearHighlightedTask?.()).toBeUndefined();
    expect(setHighlightedTaskId).toHaveBeenCalledWith(null);
    expect(props.onClearHighlightedCage?.()).toBeUndefined();
    expect(setHighlightedCageId).toHaveBeenCalledWith(null);

    expect(props.onHideSummaryGrid?.()).toBeUndefined();
    expect(updateSettings).toHaveBeenCalledWith({ showHomeSummaryGrid: false }, { silent: true });
  });

  it('hands plain store calls through untouched and derives the snapshot-shaped props', async () => {
    const mounted = await mountDashboard();
    const props = buildProps(mounted);

    expect(props.snapshot).toBe(mounted.snapshot);
    expect(props.activeData).toBe(mounted.activeSpeciesData);
    expect(props.settings).toBe(mounted.snapshot.settings);
    expect(props.existingSpeciesNames).toEqual(
      mounted.snapshot.speciesProfiles.map((sp) => sp.name)
    );
    expect(props.onSaveTask).toBe(mounted.store.saveTask);
    expect(props.onToggleTask).toBe(mounted.store.toggleTaskCompleted);
  });
});
