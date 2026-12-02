// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The dashboard's store seam has two halves: `buildSpeciesDashboardScreenProps` narrows the shell's
 * facades to the screen's door, and `bindSpeciesDashboardActions` answers the props its panels take.
 * Most of the binding is a rename the compiler checks, but three things are not. The adapters that
 * close over the active species can forward the wrong name and still typecheck; the `void` wrappers
 * can start returning a promise the screen never awaits; and the settings patch hidden in
 * `onHideSummaryGrid` can lose its `silent` option. Those are pinned here, against a real store
 * mounted on the in-memory adapter so the facade type stays honest.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import type { ActiveSpeciesData, WorkspaceStore } from '../../hooks/workspaceStore/storeFacades';
import { useWorkspaceStore } from '../../hooks/useWorkspaceStore';
import { createMemoryStorageAdapter } from '../../hooks/__tests__/support/memoryStorageAdapter';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  bindSpeciesDashboardActions,
  buildSpeciesDashboardScreenProps,
  type SpeciesDashboardStore,
} from '../speciesDashboardStoreProps';

afterEach(cleanup);

const SPECIES = 'Rabbit';

interface MountedDashboard {
  store: WorkspaceStore;
  snapshot: WorkspaceSnapshot;
  activeSpeciesData: ActiveSpeciesData;
}

/** Mounts the real store so the seam is handed a genuine facade surface, not a hand-made stub. */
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
  store: WorkspaceStore = mounted.store
): ReturnType<typeof buildSpeciesDashboardScreenProps> {
  return buildSpeciesDashboardScreenProps({
    store,
    snapshot: mounted.snapshot,
    activeSpeciesData: mounted.activeSpeciesData,
    isPinned: false,
    navigate: vi.fn(),
    openAnimal: vi.fn(),
    openSettings: vi.fn(),
  });
}

describe('the dashboard store seam', () => {
  it('forwards the active species to the hub, conflict and migration adapters', async () => {
    const mounted = await mountDashboard();
    const moveHubBlock = vi.fn<SpeciesDashboardStore['moveSpeciesHubBlock']>();
    const reorderHubBlocks = vi.fn<SpeciesDashboardStore['reorderSpeciesHubBlocks']>();
    const locateConflicts = vi.fn<SpeciesDashboardStore['locateConflictsInHerd']>();
    const migrateAnimalsSpecies = vi.fn<SpeciesDashboardStore['migrateAnimalsSpecies']>();

    const actions = bindSpeciesDashboardActions(
      {
        ...mounted.store,
        activeSpeciesName: SPECIES,
        moveSpeciesHubBlock: moveHubBlock,
        reorderSpeciesHubBlocks: reorderHubBlocks,
        locateConflictsInHerd: locateConflicts,
        migrateAnimalsSpecies,
      },
      mounted.snapshot
    );

    expect(actions.onMoveHubBlock('tasks', 'up')).toBeUndefined();
    expect(moveHubBlock).toHaveBeenCalledWith(SPECIES, 'tasks', 'up');

    expect(actions.onReorderHubBlocks(['tasks', 'breedings'])).toBeUndefined();
    expect(reorderHubBlocks).toHaveBeenCalledWith(SPECIES, ['tasks', 'breedings']);

    expect(actions.onLocateConflicts()).toBeUndefined();
    expect(locateConflicts).toHaveBeenCalledWith(SPECIES);

    await expect(actions.onMigrateAnimalsSpecies(['a1'], 'Other')).resolves.toBeUndefined();
    expect(migrateAnimalsSpecies).toHaveBeenCalledWith(['a1'], 'Other', undefined);
  });

  it('keeps the void wrappers fire-and-forget and the summary-grid patch silent', async () => {
    const mounted = await mountDashboard();
    const profile = mounted.snapshot.speciesProfiles[0];
    if (!profile) throw new Error('the sample snapshot carries no species profile');

    const togglePinSpecies = vi.fn<SpeciesDashboardStore['togglePinSpeciesLanding']>();
    const deleteSpecies = vi.fn<SpeciesDashboardStore['deleteSpeciesProfile']>();
    const deleteSpeciesTestingData =
      vi.fn<SpeciesDashboardStore['deleteSpeciesTestingData']>();
    const deleteAllSpeciesRecords = vi.fn<SpeciesDashboardStore['deleteAllSpeciesRecords']>();
    const updateSettings = vi.fn<SpeciesDashboardStore['updateSettings']>();
    const setHighlightedTaskId = vi.fn<SpeciesDashboardStore['setHighlightedTaskId']>();
    const setHighlightedCageId = vi.fn<SpeciesDashboardStore['setHighlightedCageId']>();

    const actions = bindSpeciesDashboardActions(
      {
        ...mounted.store,
        togglePinSpeciesLanding: togglePinSpecies,
        deleteSpeciesProfile: deleteSpecies,
        deleteSpeciesTestingData,
        deleteAllSpeciesRecords,
        updateSettings,
        setHighlightedTaskId,
        setHighlightedCageId,
      },
      mounted.snapshot
    );

    expect(actions.onTogglePinSpecies(SPECIES)).toBeUndefined();
    expect(togglePinSpecies).toHaveBeenCalledWith(SPECIES);

    expect(actions.onDeleteSpecies(profile)).toBeUndefined();
    expect(deleteSpecies).toHaveBeenCalledWith(profile);
    expect(actions.onDeleteSpeciesTestingData(SPECIES)).toBeUndefined();
    expect(deleteSpeciesTestingData).toHaveBeenCalledWith(SPECIES);
    expect(actions.onDeleteAllSpeciesRecords(SPECIES)).toBeUndefined();
    expect(deleteAllSpeciesRecords).toHaveBeenCalledWith(SPECIES);

    expect(actions.onClearHighlightedTask()).toBeUndefined();
    expect(setHighlightedTaskId).toHaveBeenCalledWith(null);
    expect(actions.onClearHighlightedCage()).toBeUndefined();
    expect(setHighlightedCageId).toHaveBeenCalledWith(null);

    expect(actions.onHideSummaryGrid()).toBeUndefined();
    expect(updateSettings).toHaveBeenCalledWith({ showHomeSummaryGrid: false }, { silent: true });
  });

  it('narrows the facades to the screen door and hands plain store calls through untouched', async () => {
    const mounted = await mountDashboard();
    const props = buildProps(mounted);

    expect(props.store).toBe(mounted.store);
    expect(props.snapshot).toBe(mounted.snapshot);
    expect(props.activeData).toBe(mounted.activeSpeciesData);

    const actions = bindSpeciesDashboardActions(mounted.store, mounted.snapshot);
    expect(actions.onSaveTask).toBe(mounted.store.saveTask);
    expect(actions.onToggleTask).toBe(mounted.store.toggleTaskCompleted);
  });
});
