// @vitest-environment jsdom
/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import 'fake-indexeddb/auto';
import {
  setupBindingResidualsHooks,
  ports,
  calendarPorts,
  bridgePorts,
  optimizerPorts,
  homeScreen,
} from './componentsBindingResiduals.helper';
import { Suspense } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { act, fireEvent, waitFor } from '@testing-library/react';
import { render, renderHook } from './support/hostUiRender';
import { describe, expect, it, vi } from 'vitest';
import { PREDEFINED_SPECIES_PRESETS } from '../../domain/models';
import {
  makeAnimal,
  makeCompactSampleSnapshot,
  makeEmptySnapshot,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { makeSettingsProps, mountSettings } from './activeSpeciesDataFixture';
import { useSettingsSyncBindings } from '../settings-sync/useSettingsSyncBindings';
import { homeRoute } from '../routes/home';
import type { RouteRenderContext } from '../routes/types';
import { buildDevelopmentScreenProps } from '../developmentScreenStoreProps';
import { PairingComparisonMatrix } from '../PairingComparisonMatrix';

setupBindingResidualsHooks();

describe('routes/home — the props the shell hands the home screen', () => {
  const makeStore = () => ({
    selectSpeciesWorkspace: vi.fn(),
    moveSpeciesCard: vi.fn(),
    reorderSpeciesCards: vi.fn(),
    updateSettings: vi.fn(),
    ignoreTaskAlertsPermanently: vi.fn(),
    clearTaskAlertGroup: vi.fn(),
    dismissSpeciesMemoAlert: vi.fn(),
    toggleTaskCompleted: vi.fn(),
    exportTasksToCalendar: vi.fn(),
    removeAllSampleData: vi.fn(),
    addSampleData: vi.fn(),
    setOpenAddSpeciesInSettings: vi.fn(),
  });

  const makeContext = (over: Partial<RouteRenderContext> = {}): RouteRenderContext => {
    const store = makeStore();
    return {
      store: store as unknown as RouteRenderContext['store'],
      snapshot: makeCompactSampleSnapshot(),
      deviceCapability: {} as RouteRenderContext['deviceCapability'],
      calendarModuleEnabled: true,
      openHubDoor: vi.fn(),
      navigate: vi.fn(),
      dismissedWithdrawalSpecies: ['Rabbit'],
      onDismissWithdrawalSpecies: vi.fn(),
      onRequestWithdrawalFocus: vi.fn(),
      ...over,
    } as RouteRenderContext;
  };

  const renderHome = async (context: RouteRenderContext) => {
    render(
      <Suspense fallback={<div data-testid="loading-home" />}>{homeRoute.render(context)}</Suspense>
    );
    await waitFor(() => expect(homeScreen.props).toBeTruthy());
    return homeScreen.props as Record<string, unknown>;
  };

  const call = (props: Record<string, unknown>, name: string, ...args: unknown[]) =>
    (props[name] as (...values: unknown[]) => unknown)(...args);

  it('forwards each workspace callback to the store it was built from', async () => {
    const context = makeContext();
    const store = context.store as unknown as ReturnType<typeof makeStore>;
    const props = await renderHome(context);

    call(props, 'onOpenSpecies', 'Rabbit');
    call(props, 'onMoveSpeciesCard', 'Rabbit', -1);
    call(props, 'onReorderSpeciesCards', ['Rabbit', 'Guinea Pig']);
    call(props, 'onSaveWorkspaceName', 'Hill Farm');
    call(props, 'onIgnoreTaskAlerts', ['t1']);
    call(props, 'onClearTaskAlertGroup', 'Rabbit', ['t1']);
    call(props, 'onDismissMemoAlert', 'Rabbit', 'sig-1');
    call(props, 'onDismissWithdrawalAlert', 'Rabbit');
    call(props, 'onToggleTaskCompleted', { id: 't1' });
    call(props, 'onRemoveAllSampleData');
    call(props, 'onLoadSampleData', ['Rabbit']);
    call(props, 'onNavigateToAddSpecies');
    call(props, 'onApplyLowMemorySettings', { freeTextNote: 'low' });
    call(props, 'onOpenSettings');
    call(props, 'onOpenImportExportHub', 'backup');
    call(props, 'onOpenWithdrawalHerd', 'Rabbit');

    expect(store.selectSpeciesWorkspace).toHaveBeenCalledWith('Rabbit');
    expect(store.selectSpeciesWorkspace).toHaveBeenCalledWith('Rabbit', 'herd');
    expect(store.moveSpeciesCard).toHaveBeenCalledWith('Rabbit', -1);
    expect(store.reorderSpeciesCards).toHaveBeenCalledWith(['Rabbit', 'Guinea Pig']);
    expect(store.updateSettings).toHaveBeenCalledWith(
      { workspaceName: 'Hill Farm', workspaceNameOnboarded: true },
      { silent: false }
    );
    expect(store.ignoreTaskAlertsPermanently).toHaveBeenCalledWith(['t1']);
    expect(store.clearTaskAlertGroup).toHaveBeenCalledWith('Rabbit', ['t1']);
    expect(store.dismissSpeciesMemoAlert).toHaveBeenCalledWith('Rabbit', 'sig-1');
    expect(store.toggleTaskCompleted).toHaveBeenCalledWith({ id: 't1' });
    expect(store.removeAllSampleData).toHaveBeenCalledTimes(1);
    expect(store.addSampleData).toHaveBeenCalledWith(['Rabbit']);
    expect(store.setOpenAddSpeciesInSettings).toHaveBeenCalledWith(true);
    expect(store.updateSettings).toHaveBeenCalledWith({ freeTextNote: 'low' });
    expect(context.navigate).toHaveBeenCalledWith('settings');
    expect(context.openHubDoor).toHaveBeenCalledWith('backup');
    expect(context.onDismissWithdrawalSpecies).toHaveBeenCalledWith('Rabbit');
    expect(context.onRequestWithdrawalFocus).toHaveBeenCalledTimes(1);
    expect(props.dismissedWithdrawalSpecies).toEqual(['Rabbit']);
  });

  it('passes the calendar export only while the calendar module is enabled', async () => {
    const enabledContext = makeContext({ calendarModuleEnabled: true });
    const enabledStore = enabledContext.store as unknown as ReturnType<typeof makeStore>;
    const enabled = await renderHome(enabledContext);
    expect(enabled.onExportTasksToCalendar).toBeTruthy();
    call(enabled, 'onExportTasksToCalendar', [{ id: 't1' }], 'hint');
    expect(enabledStore.exportTasksToCalendar).toHaveBeenCalledWith([{ id: 't1' }], 'hint');

    const disabled = await renderHome(makeContext({ calendarModuleEnabled: false }));
    expect(disabled.onExportTasksToCalendar).toBeUndefined();
  });
});

describe('developmentScreenStoreProps — the developer console prop map', () => {
  const makeStore = () => ({
    engineName: 'Browser storage',
    storageStatus: 'ok',
    opfsSupported: true,
    opfsVaultBackups: [],
    deviceId: 'device-1',
    rollingBackups: [],
    syncOperations: [],
    syncConflicts: [],
    backupSyncStatus: 'idle',
    cloudSyncState: 'offline',
    syncVaultBackupsToSyncNow: vi.fn(),
    refreshStorageStatus: vi.fn(),
    triggerPersistentStorageRequest: vi.fn(),
    purgeOpfsTempWorkspace: vi.fn(),
    clearLocalSyncAndBackupReminderState: vi.fn(),
    recordBackupExport: vi.fn(),
    analyzePhotoStorageFootprint: vi.fn(),
    pruneOrphanAnimalPhotos: vi.fn(),
    reoptimizeOversizedAnimalPhotos: vi.fn(),
    pruneFullResPhotoPayloadsKeepingThumbnails: vi.fn(),
    scanDatabaseHealth: vi.fn(),
    runHealthCheckAndRepair: vi.fn(),
    resetDatabaseConnection: vi.fn(),
    purgeCorruptedCachesAndRecover: vi.fn(),
    locateConflictsInHerd: vi.fn(),
    hydrateSnapshotForExport: vi.fn(),
    saveManualOpfsVaultBackup: vi.fn(),
    createAndVerifyPreUpgradeBackup: vi.fn(),
    addSampleData: vi.fn(),
    clearAllRecordsKeepSpecies: vi.fn(),
    restoreFactoryDefaults: vi.fn(),
  });

  const makeSources = (over: Record<string, unknown> = {}) => {
    const store = makeStore();
    return {
      store,
      sources: {
        store: store as unknown as Parameters<typeof buildDevelopmentScreenProps>[0]['store'],
        snapshot: makeCompactSampleSnapshot(),
        activeSpeciesName: 'Rabbit',
        deviceCapability: {} as Parameters<typeof buildDevelopmentScreenProps>[0]['deviceCapability'],
        openSettings: vi.fn(),
        ...over,
      } as Parameters<typeof buildDevelopmentScreenProps>[0],
    };
  };

  it('maps every store facet onto the screen prop of the same meaning', () => {
    const { store, sources } = makeSources();
    const props = buildDevelopmentScreenProps(sources);

    expect(props.engineName).toBe('Browser storage');
    expect(props.deviceId).toBe('device-1');
    expect(props.snapshot).toBe(sources.snapshot);
    expect(props.onBackToSettings).toBe(sources.openSettings);
    expect(props.onSyncVaultToSyncFolderNow).toBe(store.syncVaultBackupsToSyncNow);
    expect(props.onScanDatabaseHealth).toBe(store.scanDatabaseHealth);
    expect(props.onCreateVerifiedPreUpgradeBackup).toBe(store.createAndVerifyPreUpgradeBackup);
    expect(props.onRefreshStorageStatus).toBe(store.refreshStorageStatus);
  });

  it('routes the console actions, including the species-scoped conflict locate', () => {
    const { store, sources } = makeSources();
    const props = buildDevelopmentScreenProps(sources);

    props.onLocateConflicts?.();
    props.onSeedAllSpecies();
    props.onClearAllRecords();
    props.onRestoreFactoryDefaults();

    expect(store.locateConflictsInHerd).toHaveBeenCalledWith('Rabbit');
    expect(store.addSampleData).toHaveBeenCalledWith(
      PREDEFINED_SPECIES_PRESETS.map((preset) => preset.name)
    );
    expect(store.clearAllRecordsKeepSpecies).toHaveBeenCalledTimes(1);
    expect(store.restoreFactoryDefaults).toHaveBeenCalledTimes(1);
  });

  it('passes the hub opener through when the shell offers one', () => {
    const openImportExportHub = vi.fn();
    const { sources } = makeSources({ openImportExportHub });
    const props = buildDevelopmentScreenProps(sources);

    expect(props.onOpenImportExportHub).toBe(openImportExportHub);
  });
});

describe('PairingComparisonMatrix — species switch reset', () => {
  it('clears the filters and re-seeds the anchor when the species changes', () => {
    const speciesProfile = makeSpeciesProfile('Rabbit');
    const dam = makeAnimal('dam-1', { name: 'Amber Rose', sex: 'Female', breed: 'New Zealand' });
    const sire = makeAnimal('sire-1', { name: 'Shadow Oak', sex: 'Male', breed: 'New Zealand' });
    const props = {
      speciesProfile,
      males: [sire],
      females: [dam],
      herdById: new Map([
        [dam.id, dam],
        [sire.id, sire],
      ]),
      activeDamId: dam.id,
      onLoadPairingInLogger: vi.fn(),
    };

    const { rerender } = render(<PairingComparisonMatrix {...props} />);
    expect((screenAnchor() as HTMLSelectElement).value).toBe(dam.id);
    const maxCoi = document.querySelector('select[id$="-max-coi"]') as HTMLSelectElement;
    expect(maxCoi).toBeTruthy();
    fireEvent.change(maxCoi, { target: { value: '0' } });
    expect(maxCoi.value).toBe('0');

    rerender(
      <PairingComparisonMatrix {...props} speciesProfile={{ ...speciesProfile, name: 'Guinea Pig' }} />
    );

    expect((document.querySelector('select[id$="-max-coi"]') as HTMLSelectElement).value).toBe('all');
    expect((screenAnchor() as HTMLSelectElement).value).toBe(dam.id);
  });
});

const screenAnchor = (): HTMLElement => {
  const select = document.querySelector('select[id$="-anchor"]');
  if (!select) throw new Error('anchor select not found');
  return select as HTMLElement;
};

describe('useSettingsSyncBindings — preference form, notices and launchers', () => {
  it('keeps unsaved edits and warns on a settings reload conflict', () => {
    const baseSnapshot = makeEmptySnapshot();
    const props = makeSettingsProps({
      snapshot: {
        ...baseSnapshot,
        settings: { ...baseSnapshot.settings, workspaceName: 'Old', breederName: 'Old Breeder' },
      },
    });
    const { result, rerender } = renderHook(
      ({ current }) => useSettingsSyncBindings(current),
      { initialProps: { current: props } }
    );

    act(() => result.current.setWorkspaceName('My Unsaved'));
    const next = makeSettingsProps({
      snapshot: {
        ...baseSnapshot,
        settings: {
          ...baseSnapshot.settings,
          workspaceName: 'Other Tab',
          breederName: 'Remote Breeder',
        },
      },
    });
    rerender({ current: next });

    expect(result.current.workspaceName).toBe('My Unsaved');
    expect(result.current.savedError).toContain('another tab');
  });

  it('saves trimmed preferences and defaults a blank workspace name', () => {
    const props = makeSettingsProps();
    const { result } = renderHook(() => useSettingsSyncBindings(props));

    act(() => {
      result.current.setWorkspaceName('   ');
      result.current.setBreederName('  Kim  ');
      result.current.setBreederEmail('  kim@example.com ');
    });
    act(() =>
      result.current.handleSavePreferences({ preventDefault: vi.fn() } as unknown as FormEvent)
    );

    expect(props.onUpdateSettings).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceName: 'My Workspace',
        workspaceNameOnboarded: true,
        breederName: 'Kim',
        breederEmail: 'kim@example.com',
      })
    );
    expect(result.current.savedNotice).toContain('saved');
  });

  it('clears the saved notice after the settle window and on unmount', () => {
    vi.useFakeTimers();
    const props = makeSettingsProps();
    const { result, unmount } = renderHook(() => useSettingsSyncBindings(props));

    act(() => result.current.triggerSavedFeedback('Saved!'));
    expect(result.current.savedNotice).toBe('Saved!');
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(result.current.savedNotice).toBeNull();

    act(() => result.current.triggerSavedFeedback('Again'));
    const clearSpy = vi.spyOn(window, 'clearTimeout');
    unmount();
    expect(clearSpy).toHaveBeenCalled();
  });

  it('ignores an invalid colour and stores a valid one upper-cased', () => {
    const props = makeSettingsProps();
    const { result } = renderHook(() => useSettingsSyncBindings(props));

    act(() => result.current.handleColorPick('lightPrimary', 'not-a-colour'));
    expect(props.onUpdateSettings).not.toHaveBeenCalled();

    act(() => result.current.handleColorPick('lightPrimary', '#aabbcc'));
    expect(props.onUpdateSettings).toHaveBeenCalledWith(
      { customColors: expect.objectContaining({ lightPrimary: '#AABBCC' }) },
      { silent: true }
    );

    act(() => result.current.handleApplyPreset({ lightPrimary: '#112233' }));
    expect(props.onUpdateSettings).toHaveBeenCalledWith({
      customColors: { lightPrimary: '#112233' },
    });
    act(() => result.current.handleResetColors());
    expect(props.onUpdateSettings).toHaveBeenCalledWith({ customColors: {} });
  });

  it('clears the breeder logo and reports it', () => {
    const props = makeSettingsProps();
    const { result } = renderHook(() => useSettingsSyncBindings(props));

    act(() => result.current.handleClearBreederLogo());

    expect(props.onUpdateSettings).toHaveBeenCalledWith(
      { breederLogoDataUrl: undefined },
      { silent: true }
    );
    expect(result.current.savedNotice).toContain('removed');
  });

  it('uploads a logo, reports a failed optimisation and ignores an empty pick', async () => {
    const props = makeSettingsProps();
    const { result } = renderHook(() => useSettingsSyncBindings(props));

    await act(async () => {
      await result.current.handleUploadBreederLogo({
        target: { files: [], value: '' },
      } as unknown as ChangeEvent<HTMLInputElement>);
    });
    expect(optimizerPorts.optimizeImageFile).not.toHaveBeenCalled();

    optimizerPorts.optimizeImageFile.mockRejectedValueOnce(new Error('bad image'));
    await act(async () => {
      await result.current.handleUploadBreederLogo({
        target: { files: [new File(['x'], 'logo.png')], value: '' },
      } as unknown as ChangeEvent<HTMLInputElement>);
    });
    expect(result.current.logoError).toBe(
      'Choose a JPG or PNG logo image.'
    );

    optimizerPorts.optimizeImageFile.mockResolvedValueOnce({
      thumbnailDataUrl: 'data:image/png;base64,AAAA',
      dataUrl: 'data:image/png;base64,BBBB',
    });
    await act(async () => {
      await result.current.handleUploadBreederLogo({
        target: { files: [new File(['x'], 'logo.png')], value: '' },
      } as unknown as ChangeEvent<HTMLInputElement>);
    });
    expect(props.onUpdateSettings).toHaveBeenCalledWith(
      { breederLogoDataUrl: 'data:image/png;base64,AAAA' },
      { silent: true }
    );
    expect(result.current.savedNotice).toContain('uploaded');
  });

  it('routes the About and Prompts launchers', () => {
    const onOpenAbout = vi.fn();
    const withAbout = mountSettings({ onOpenAbout });
    act(() => withAbout.result.current.handleOpenAboutTrigger());
    expect(onOpenAbout).toHaveBeenCalledTimes(1);
    withAbout.unmount();

    const withoutAbout = mountSettings();
    act(() => withoutAbout.result.current.handleOpenAboutTrigger());
    expect(withoutAbout.result.current.showInternalAboutModal).toBe(true);
    act(() => withoutAbout.result.current.handleOpenPromptsTrigger());
    expect(withoutAbout.result.current.showPromptsModal).toBe(true);
  });

  it('adds and removes alarm offsets without emptying the list', () => {
    const props = makeSettingsProps();
    const { result } = renderHook(() => useSettingsSyncBindings(props));

    const present = result.current.selectedAlarmOffsets[0];
    const absent = [5, 10, 30, 60, 120, 1440].find(
      (minutes) => !result.current.selectedAlarmOffsets.includes(minutes)
    )!;
    act(() => result.current.toggleAlarmOffset(absent));
    const added = (props.onUpdateSettings as ReturnType<typeof vi.fn>).mock.calls.at(-1)?.[0] as {
      calendarSync: { alarmMinutesBeforeList: number[] };
    };
    expect(added.calendarSync.alarmMinutesBeforeList).toContain(absent);

    act(() => result.current.toggleAlarmOffset(present));
    const kept = (props.onUpdateSettings as ReturnType<typeof vi.fn>).mock.calls.at(-1)?.[0] as {
      calendarSync: { alarmMinutesBeforeList: number[] };
    };
    // The last selected offset is never dropped: an empty alarm list is not a state the owner can mean.
    expect(kept.calendarSync.alarmMinutesBeforeList).toContain(present);
  });

  it('falls back to window.open for the Android releases when the bridge declines', () => {
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
    const { result } = mountSettings();

    act(() => result.current.openAndroidReleases());

    expect(bridgePorts.openExternalUrl).toHaveBeenCalled();
    expect(openSpy).toHaveBeenCalled();
    openSpy.mockRestore();
  });

  it('opens a section and toggles every section open and closed', () => {
    const { result } = mountSettings();

    act(() => result.current.jumpToSection('identity'));
    expect(result.current.subunitOpen.identity).toBe(true);

    act(() => result.current.handleToggleOpenAll());
    expect(result.current.isEverythingOpen).toBe(true);
    act(() => result.current.handleToggleOpenAll());
    expect(result.current.isEverythingOpen).toBe(false);
  });

  it('counts only the calendar breedings the store accepted', async () => {
    const writeCalendarBreeding = vi
      .fn()
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);
    const saveCalendarAnimal = vi.fn(async () => 'new-animal-id');
    const { result } = mountSettings({ writeCalendarBreeding, saveCalendarAnimal });
    const row = {
      sire: null,
      sireName: 'Buck',
      dam: null,
      damName: 'Doe',
      bredDateIso: '2026-01-01',
      speciesName: 'Rabbit',
      status: 'Bred',
    } as unknown as Parameters<NonNullable<typeof result.current.onCreateCalendarBreedings>>[0][number];

    let created = 0;
    await act(async () => {
      created = await result.current.onCreateCalendarBreedings!([row, row]);
    });

    expect(created).toBe(1);
    expect(writeCalendarBreeding).toHaveBeenCalledTimes(2);
  });

  it('applies a pasted Google token and reports a refused one', async () => {
    const onConnectGoogleCalendar = vi.fn(async () => true);
    const { result } = mountSettings({ onConnectGoogleCalendar });

    act(() => result.current.setGoogleTokenDraft('   '));
    await act(async () => {
      await result.current.applyGoogleTokenDraft();
    });
    expect(calendarPorts.setGoogleCalendarAccessToken).not.toHaveBeenCalled();

    calendarPorts.setGoogleCalendarAccessToken.mockImplementationOnce(() => {
      throw new Error('token refused');
    });
    act(() => result.current.setGoogleTokenDraft('ya29.token'));
    await act(async () => {
      await result.current.applyGoogleTokenDraft();
    });
    expect(result.current.googleEventsError).toBe(
      'That token could not be used. Paste a fresh token.'
    );

    act(() => result.current.setGoogleTokenDraft('ya29.good'));
    await act(async () => {
      await result.current.applyGoogleTokenDraft();
    });
    expect(onConnectGoogleCalendar).toHaveBeenCalled();
  });

  it('refuses to read Google events without a token', async () => {
    calendarPorts.getGoogleCalendarAccessToken.mockReturnValue(null);
    const { result } = mountSettings();

    await act(async () => {
      await result.current.readUpcomingGoogleEvents();
    });

    expect(result.current.googleEventsError).toBe('Connect Google Calendar first.');
  });

  it('opens the calendar review only when fetched events exist', () => {
    const { result } = mountSettings();

    act(() => result.current.reviewGoogleCalendarEvents());
    expect(result.current.calendarImportOpen).toBe(false);

    act(() =>
      result.current.setGoogleEvents([
        {
          id: 'e1',
          summary: 'Breeding',
          startIso: '2026-02-01',
          endIso: '2026-02-01',
          allDay: true,
        },
      ])
    );
    act(() => result.current.reviewGoogleCalendarEvents());
    expect(result.current.calendarImportOpen).toBe(true);
    expect(result.current.calendarImportEvents?.[0]?.id).toBe('e1');
  });

  it('downloads every Google Calendar event as one .ics file', async () => {
    calendarPorts.getGoogleCalendarAccessToken.mockReturnValue('tok-1');
    calendarPorts.fetchAllGoogleCalendarData.mockResolvedValueOnce({
      calendars: [{ id: 'primary', summary: 'Personal', primary: true }],
      events: [
        {
          id: 'evt-1',
          calendarId: 'primary',
          calendarSummary: 'Personal',
          summary: 'RAB - bred Buck x Dam',
          description: 'Bring records',
          allDay: true,
          startDate: '2026-12-04',
          endDate: '2026-12-05',
        },
      ],
    });
    const { result } = mountSettings();

    await act(async () => {
      await result.current.downloadGoogleCalendarIcs();
    });

    expect(ports.shareTextFileOrDownload).toHaveBeenCalledTimes(1);
    const call = ports.shareTextFileOrDownload.mock.calls[0][0];
    expect(call.filename).toBe('google-calendar.ics');
    expect(call.mimeType).toBe('text/calendar');
    expect(call.content).toContain('BEGIN:VCALENDAR\r\n');
    expect(call.content).toContain('UID:evt-1@primary');
    expect(call.content).toContain('DTSTART;VALUE=DATE:20261204');
    expect(call.content).toContain('DTEND;VALUE=DATE:20261205');
    expect(result.current.googleEvents).toHaveLength(1);
    expect(result.current.googleCalendarNotice).toContain('Saved 1 Google Calendar event');
  });

  it('reports a cancelled download and opens the review from Google without a file', async () => {
    calendarPorts.getGoogleCalendarAccessToken.mockReturnValue('tok-1');
    calendarPorts.fetchAllGoogleCalendarData.mockResolvedValue({
      calendars: [{ id: 'primary', summary: 'Personal', primary: true }],
      events: [
        {
          id: 'evt-2',
          calendarId: 'primary',
          calendarSummary: 'Personal',
          summary: 'Palpation check',
          allDay: false,
          startDateTime: '2026-12-04T09:30:00Z',
          endDateTime: '2026-12-04T10:00:00Z',
        },
      ],
    });
    ports.shareTextFileOrDownload.mockResolvedValueOnce('cancelled');
    const { result } = mountSettings();

    await act(async () => {
      await result.current.downloadGoogleCalendarIcs();
    });
    expect(result.current.googleCalendarNotice).toBe('Google Calendar download canceled.');

    await act(async () => {
      await result.current.importGoogleCalendarEvents();
    });
    expect(result.current.calendarImportOpen).toBe(true);
    expect(result.current.calendarImportEvents?.[0]).toMatchObject({
      id: 'primary:evt-2',
      summary: 'Palpation check',
      dateIso: '2026-12-04T09:30:00Z',
      allDay: false,
    });
  });

  it('refuses the Google download and import without a token and reports a read error', async () => {
    calendarPorts.getGoogleCalendarAccessToken.mockReturnValue(null);
    const { result } = mountSettings();
    await act(async () => {
      await result.current.downloadGoogleCalendarIcs();
    });
    expect(result.current.googleEventsError).toBe('Connect Google Calendar first.');
    await act(async () => {
      await result.current.importGoogleCalendarEvents();
    });
    expect(result.current.googleEventsError).toBe('Connect Google Calendar first.');

    calendarPorts.getGoogleCalendarAccessToken.mockReturnValue('tok-1');
    calendarPorts.fetchAllGoogleCalendarData.mockRejectedValueOnce(new Error('GOOGLE_AUTH_EXPIRED'));
    await act(async () => {
      await result.current.downloadGoogleCalendarIcs();
    });
    expect(result.current.googleEventsError).toBe(
      'The Google session expired; reconnect or paste a fresh access token.'
    );
  });

  it('opens the add-species modal on mount and consumes the request', () => {
    const onConsumedOpenAddSpecies = vi.fn();
    const { result } = mountSettings({
      openAddSpeciesOnMount: true,
      onConsumedOpenAddSpecies,
    });

    expect(result.current.showCustomSpeciesModal).toBe(true);
    expect(result.current.subunitOpen.species_standards).toBe(true);
    expect(onConsumedOpenAddSpecies).toHaveBeenCalledTimes(1);
  });
});
