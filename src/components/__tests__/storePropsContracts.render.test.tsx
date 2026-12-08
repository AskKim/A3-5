// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The two store-prop seams that a typecheck cannot protect, in one file.
 *
 * Settings: most of the settings props mapping is a rename the compiler checks, but three things are
 * not — the `ics-calendar` gate decides whether the calendar launcher exists at all, the `void`
 * wrappers must stay fire-and-forget, and the settings patch must keep forwarding its options
 * untouched.
 *
 * Dashboard: `buildSpeciesDashboardScreenProps` narrows the shell's facades to the screen's door,
 * and `bindSpeciesDashboardActions` answers the few calls a panel cannot take straight from the
 * store — the adapters that close over the active species can forward the wrong name, the migration
 * result must not reach its modal, and the settings patch hidden in `onHideSummaryGrid` can lose its
 * `silent` option.
 *
 * Both halves run against a real store mounted on the in-memory adapter, so the facade type stays
 * honest. Merged from `settingsScreenStoreProps.test.tsx` and `speciesDashboardStoreProps.test.tsx`
 * so one jsdom environment covers both; every assertion is the original one, unchanged.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import type { ActiveSpeciesData, WorkspaceStore } from '../../hooks/workspaceStore/storeFacades';
import { useWorkspaceStore } from '../../hooks/useWorkspaceStore';
import { useDeviceCapability } from '../../storage/deviceCapabilityDetector';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import { createMemoryStorageAdapter } from '../../hooks/__tests__/support/memoryStorageAdapter';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  buildSettingsScreenProps,
  type SettingsScreenStore,
  type SettingsScreenStoreProps,
} from '../settingsScreenStoreProps';
import {
  bindSpeciesDashboardActions,
  buildSpeciesDashboardScreenProps,
  type SpeciesDashboardStore,
} from '../speciesDashboardStoreProps';

afterEach(cleanup);

const SPECIES = 'Rabbit';

interface MountedStore {
  store: SettingsScreenStore;
  snapshot: WorkspaceSnapshot;
  deviceCapability: DeviceCapabilityController;
}

/** Mounts the real store so the builder is handed a genuine facade surface, not a hand-made stub. */
async function mountStore(): Promise<MountedStore> {
  const view = renderHook(() =>
    useWorkspaceStore({
      storageAdapter: createMemoryStorageAdapter(buildFullPredefinedSampleSnapshot()),
    })
  );
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  const snapshot = view.result.current.snapshot;
  if (!snapshot) throw new Error('the workspace store did not expose a loaded snapshot');
  const deviceCapability = renderHook(() => useDeviceCapability()).result.current;
  return { store: view.result.current, snapshot, deviceCapability };
}

function buildSettingsProps(
  mounted: MountedStore,
  overrides: { store?: Partial<SettingsScreenStore>; calendarModuleEnabled?: boolean } = {}
): SettingsScreenStoreProps {
  return buildSettingsScreenProps({
    store: { ...mounted.store, ...overrides.store },
    snapshot: mounted.snapshot,
    activeSpeciesName: SPECIES,
    deviceCapability: mounted.deviceCapability,
    calendarModuleEnabled: overrides.calendarModuleEnabled ?? true,
    openDevelopment: vi.fn(),
    openAdmin: vi.fn(),
    openHelpDocs: vi.fn(),
  });
}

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

function buildDashboardProps(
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

describe('buildSettingsScreenProps', () => {
  it('offers the calendar launcher only while the ics-calendar module is on', async () => {
    const mounted = await mountStore();

    const enabled = buildSettingsProps(mounted, { calendarModuleEnabled: true });
    expect(enabled.onExportTasksToCalendar).toBe(mounted.store.exportTasksToCalendar);

    const disabled = buildSettingsProps(mounted, { calendarModuleEnabled: false });
    expect(disabled.onExportTasksToCalendar).toBeUndefined();
  });

  it('keeps the void wrappers fire-and-forget and forwards the settings options', async () => {
    const mounted = await mountStore();
    const profile = mounted.snapshot.speciesProfiles[0];
    if (!profile) throw new Error('the sample snapshot carries no species profile');

    const deleteSpeciesProfile = vi.fn<SettingsScreenStore['deleteSpeciesProfile']>();
    const updateSettings = vi.fn<SettingsScreenStore['updateSettings']>();
    const setOpenAddSpeciesInSettings = vi.fn<SettingsScreenStore['setOpenAddSpeciesInSettings']>();

    const props = buildSettingsProps(mounted, {
      store: { deleteSpeciesProfile, updateSettings, setOpenAddSpeciesInSettings },
    });

    expect(props.onDeleteSpecies(profile)).toBeUndefined();
    expect(deleteSpeciesProfile).toHaveBeenCalledWith(profile);

    expect(props.onConsumedOpenAddSpecies()).toBeUndefined();
    expect(setOpenAddSpeciesInSettings).toHaveBeenCalledWith(false);

    expect(props.onUpdateSettings({ showHomeSummaryGrid: false }, { silent: true })).toBeUndefined();
    expect(updateSettings).toHaveBeenCalledWith(
      { showHomeSummaryGrid: false },
      { silent: true }
    );
  });

  it('hands plain store calls through untouched and forwards the shell callbacks', async () => {
    const mounted = await mountStore();
    const openImportExportHub = vi.fn();
    const openDevelopment = vi.fn();
    const openAdmin = vi.fn();
    const openHealthReference = vi.fn();
    const openHelpDocs = vi.fn();

    const props = buildSettingsScreenProps({
      store: mounted.store,
      snapshot: mounted.snapshot,
      activeSpeciesName: SPECIES,
      deviceCapability: mounted.deviceCapability,
      calendarModuleEnabled: true,
      openImportExportHub,
      openDevelopment,
      openAdmin,
      openHealthReference,
      openHelpDocs,
    });

    expect(props.snapshot).toBe(mounted.snapshot);
    expect(props.activeSpeciesName).toBe(SPECIES);
    expect(props.storageStatus).toBe(mounted.store.storageStatus);
    expect(props.backupStatus).toBe(mounted.store.backupStatus);
    expect(props.recordBackupExport).toBe(mounted.store.recordBackupExport);
    expect(props.onDownloadTimestampedSpeciesBackup).toBe(
      mounted.store.exportTimestampedSpeciesBackup
    );
    expect(props.onResetAndRetryCloudSync).toBe(mounted.store.resetAndRetryCloudSync);

    expect(props.onOpenImportExportHub).toBe(openImportExportHub);
    expect(props.onOpenDevelopment).toBe(openDevelopment);
    expect(props.onOpenAdmin).toBe(openAdmin);
    expect(props.onOpenHealthReference).toBe(openHealthReference);
    expect(props.onOpenHelpDocs).toBe(openHelpDocs);
  });
});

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

  it('keeps the summary-grid patch silent and answers only the calls that are not a rename', async () => {
    const mounted = await mountDashboard();
    const updateSettings = vi.fn<SpeciesDashboardStore['updateSettings']>();

    const actions = bindSpeciesDashboardActions(
      { ...mounted.store, updateSettings },
      mounted.snapshot
    );

    expect(actions.onHideSummaryGrid()).toBeUndefined();
    expect(updateSettings).toHaveBeenCalledWith({ showHomeSummaryGrid: false }, { silent: true });

    expect(Object.keys(actions).sort()).toEqual([
      'onExportTaskToCalendar',
      'onHideSummaryGrid',
      'onLocateConflicts',
      'onMigrateAnimalsSpecies',
      'onMoveHubBlock',
      'onReorderHubBlocks',
    ]);
  });

  it('narrows the facades to the screen door and hands plain store calls through untouched', async () => {
    const mounted = await mountDashboard();
    const props = buildDashboardProps(mounted);

    expect(props.store).toBe(mounted.store);
    expect(props.snapshot).toBe(mounted.snapshot);
    expect(props.activeData).toBe(mounted.activeSpeciesData);

    expect(props.store.saveTask).toBe(mounted.store.saveTask);
    expect(props.store.toggleTaskCompleted).toBe(mounted.store.toggleTaskCompleted);
  });
});
