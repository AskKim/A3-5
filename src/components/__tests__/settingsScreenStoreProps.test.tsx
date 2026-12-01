// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The settings props builder is the seam between the store facades and the screen. Most of the
 * mapping is a rename the compiler checks, but three things are not: the `ics-calendar` gate decides
 * whether the calendar launcher exists at all, the `void` wrappers must stay fire-and-forget, and the
 * settings patch must keep forwarding its options untouched. Those are pinned here, against a real
 * store mounted on the in-memory adapter so the facade type stays honest.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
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

function buildProps(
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

describe('buildSettingsScreenProps', () => {
  it('offers the calendar launcher only while the ics-calendar module is on', async () => {
    const mounted = await mountStore();

    const enabled = buildProps(mounted, { calendarModuleEnabled: true });
    expect(enabled.onExportTasksToCalendar).toBe(mounted.store.exportTasksToCalendar);

    const disabled = buildProps(mounted, { calendarModuleEnabled: false });
    expect(disabled.onExportTasksToCalendar).toBeUndefined();
  });

  it('keeps the void wrappers fire-and-forget and forwards the settings options', async () => {
    const mounted = await mountStore();
    const profile = mounted.snapshot.speciesProfiles[0];
    if (!profile) throw new Error('the sample snapshot carries no species profile');

    const deleteSpeciesProfile = vi.fn<SettingsScreenStore['deleteSpeciesProfile']>();
    const updateSettings = vi.fn<SettingsScreenStore['updateSettings']>();
    const setOpenAddSpeciesInSettings = vi.fn<SettingsScreenStore['setOpenAddSpeciesInSettings']>();

    const props = buildProps(mounted, {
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
