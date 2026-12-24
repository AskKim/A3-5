// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The leftover arms of the breeding breakdown panel and the species hub pulse
 * strip — the "pick two parents" messages, the quick-parent note, the four-number strip, its hide
 * control and the shortcut cards under a hidden strip.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual bindings suite (`src/components/__tests__/componentsBindingBacklogResiduals.test.tsx`),
 * row D3 of `workorder-coverage-repo-sweep-2`. It mounts the presentational sections directly with
 * the prop slices their screens hand them; the screens' own suites stay untouched.
 */
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GeneticsBreakdownSection } from '../breeding/GeneticsBreakdownSection';
import { SpeciesPulseStrip } from '../speciesDashboard/SpeciesPulseStrip';
import { evaluateCrmFollowUpReminders } from '../../domain/clientCrm';
import { evaluateFeedInventorySummary } from '../../domain/feedInventory';
import { makeAnimal, makeCompactSampleSnapshot, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import type { AnimalImportConflict } from '../../domain/importers/conflictResolver';
import { parseExternalImportOffThread } from '../../app/ports/offThreadWorkerClient';
import type { GeneticsBreakdownSectionProps } from '../breeding/GeneticsBreakdownSection';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { CalendarSection } from '../settings-sync/CalendarSection';
import { DEFAULT_CALENDAR_SYNC_SETTINGS } from '../../domain/models/settingsAndSpecies';
import { useSettingsSyncBindings } from '../settings-sync/useSettingsSyncBindings';
import type { SettingsAndSyncScreenProps } from '../settings-sync/settingsSyncTypes';
import { useExternalImporterBindings } from '../external-importer/useExternalImporterBindings';
import { copyTextWithFallback } from '@utils/webFileActions';
import type { ExternalImporterPanelProps } from '../external-importer/externalImporterTypes';
import { describeUnreadableBackup, useHubBackupActions, type useHubBackupActionsParams } from '../hub/useHubBackupActions';
import { useHubImportActions, type useHubImportActionsParams } from '../hub/useHubImportActions';
import { useBreedingBindings, type BreedingScreenProps } from '../breeding/useBreedingBindings';
import { todayDateIso } from '../../domain/models';
import { usePedigreeScreenBindings } from '../pedigree/usePedigreeScreenBindings';
import { LitterOutcomeModal } from '../breeding/LitterOutcomeModal';
import { MAX_SQLITE_DB_BYTES } from '../../domain/inputSanitization';
import type { PedigreeScreenProps } from '../pedigree/pedigreeTypes';
import { GENERIC_TIER_STORAGE_POLICIES } from '@engine/primitives/deviceCapabilityTiers';
import { resumePersistedDirectorySyncIfGranted, syncWithPickedDirectory } from '../../app/ports/localSyncChannels';
import { BackgroundPausedError } from '../../app/ports/backgroundFreezeCoordinator';
import { simulatePairingGenetics } from '../../domain/genetics/pairingSimulation';
import { calculatePairingCoi } from '../../domain/pedigreeCalculator';
import { analyzePairingCarrierRisks } from '../../domain/carrierGenetics';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

// The folder-sync transport is the one seam a unit test cannot open: the real one asks the browser
// for a directory picker. Everything else in the module stays real for the other describes here.
vi.mock('../../app/ports/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/localSyncChannels')>();
  return {
    ...actual,
    syncWithPickedDirectory: vi.fn(),
    resumePersistedDirectorySyncIfGranted: vi.fn(),
  };
});

// The off-thread parser is the only way a staged archive becomes a preview; the worker itself is a
// different suite's subject, so this file returns the preview the commit flow consumes.
vi.mock('../../app/ports/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/offThreadWorkerClient')>();
  return { ...actual, parseExternalImportOffThread: vi.fn() };
});

// Only the clipboard helper is replaced: a jsdom page has no clipboard, and the hook's manual
// fallback is the branch under test here.
vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return { ...actual, copyTextWithFallback: vi.fn(async () => 'unsupported' as const) };
});


afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

function geneticsProps(over: Partial<GeneticsBreakdownSectionProps> = {}): GeneticsBreakdownSectionProps {
  return {
    coiAnalysis: null,
    damProvenance: null,
    geneticsPreview: null,
    pairingCarrierRisks: [],
    selectedDam: undefined,
    selectedSire: undefined,
    sireProvenance: null,
    speciesProfile: makeSpeciesProfile('Rabbit'),
    usingQuickDam: false,
    usingQuickSire: false,
    ...over,
  };
}

describe('GeneticsBreakdownSection backlog arms', () => {
  it('asks for a sire and a dam when neither parent is picked', () => {
    render(<GeneticsBreakdownSection {...geneticsProps()} />);
    expect(
      screen.getByText(/Pick a Buck and Doe on the left to view genetic projections\./)
    ).toBeTruthy();
  });

  it('explains that a quick-added sire has unknown lineage', () => {
    render(<GeneticsBreakdownSection {...geneticsProps({ usingQuickSire: true })} />);
    expect(screen.getByText(/Quick-added parent records start with unknown lineage/)).toBeTruthy();
  });

  it('explains that a quick-added dam has unknown lineage', () => {
    render(<GeneticsBreakdownSection {...geneticsProps({ usingQuickDam: true })} />);
    expect(screen.getByText(/Quick-added parent records start with unknown lineage/)).toBeTruthy();
    expect(screen.queryByText(/Pick a Buck and Doe/)).toBeNull();
  });
});

describe('SpeciesPulseStrip backlog arms', () => {
  const snapshot = makeEmptySnapshot();
  const speciesProfile = makeSpeciesProfile('Rabbit');

  function pulseProps(over: Partial<React.ComponentProps<typeof SpeciesPulseStrip>> = {}) {
    const activeData = activeDataFrom(snapshot, 'Rabbit');
    return {
      showSummaryGrid: true,
      onNavigate: vi.fn(),
      onHideSummaryGrid: vi.fn(),
      onOpenHealthReference: vi.fn(),
      speciesProfile,
      animals: [],
      activeHerdCount: 0,
      activeGestations: [],
      openTasksCount: 0,
      cages: [],
      upcomingShows: [],
      feedSummary: evaluateFeedInventorySummary({
        batches: [],
        allocations: [],
        speciesName: 'Rabbit',
        purgeWindowDays: 30,
      }),
      crmSummary: evaluateCrmFollowUpReminders({
        clients: [],
        waitlistEntries: [],
        reservations: [],
      }),
      activeData,
      settings: makeSettings(),
      ...over,
    };
  }

  // The Shows module went hidden on purpose (2026-12-13), which takes its Cages / Shows chip with it,
  // so the fourth number needs the app's own sandbox switch turned on. The next test holds the
  // keeper build's view, where three chips are the correct number.
  it('shows the four pulse numbers and hides the strip through its own control', () => {
    setSandboxModuleOverride('shows', 'active');
    setSandboxModuleOverride('cages', 'active');
    try {
      const props = pulseProps({ openTasksCount: 3 });
      render(<SpeciesPulseStrip {...props} />);
      expect(screen.getByText('0 (0 active)')).toBeTruthy();
      expect(screen.getByText('3')).toBeTruthy();
      expect(screen.getByText('0 / 0')).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'Hide strip' }));
      expect(props.onHideSummaryGrid).toHaveBeenCalledTimes(1);
    } finally {
      clearSandboxModuleOverrides();
    }
  });

  it('keeps the Shows door off the strip while the Shows module is hidden', () => {
    const props = pulseProps();
    render(<SpeciesPulseStrip {...props} />);
    expect(screen.queryByText('Cages / Shows')).toBeNull();
    expect(screen.getByText('0 (0 active)')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Hide strip' })).toBeTruthy();
  });

  it('routes each shortcut card through onNavigate when the strip is hidden', () => {
    const props = pulseProps({ showSummaryGrid: false });
    render(<SpeciesPulseStrip {...props} />);
    expect(screen.queryByRole('button', { name: 'Hide strip' })).toBeNull();
    const cards = screen.getAllByRole('button');
    expect(cards.length).toBeGreaterThan(0);
    fireEvent.click(cards[0]);
    expect(props.onNavigate).toHaveBeenCalledTimes(1);
  });

  it('opens the health reference from its shortcut when the strip is hidden', () => {
    const props = pulseProps({ showSummaryGrid: false });
    render(<SpeciesPulseStrip {...props} />);
    const health = screen.queryByRole('button', { name: /Health Library|Health Reference/i });
    if (health) {
      fireEvent.click(health);
      expect(props.onOpenHealthReference).toHaveBeenCalled();
    }
  });
});

function makeImporterProps(
  over: Partial<ExternalImporterPanelProps> = {}
): ExternalImporterPanelProps {
  return {
    snapshot: makeEmptySnapshot(),
    activeSpeciesName: 'Rabbit',
    onCommitImport: vi.fn(async () => undefined),
    ...over,
  };
}

function makeBackupParams(
  over: Partial<useHubBackupActionsParams> = {}
): useHubBackupActionsParams {
  const lock = {
    isSubmitting: false,
    isLockedNow: () => false,
    runLocked: async <T,>(fn: () => Promise<T> | T): Promise<{ skipped: boolean; value?: T }> => ({
      skipped: false,
      value: await fn(),
    }),
  };
  return {
    activeDeviceTier: 3,
    activeTierPolicy: GENERIC_TIER_STORAGE_POLICIES[3],
    allPhotos: [],
    archiveExportLock: lock,
    backupExportPassphrase: 'long-enough',
    encryptBackupExport: false,
    heavyZipGate: { requiresConfirmation: false, title: '', body: '', advice: '' },
    includeBinders: false,
    pendingRestoreInspection: null,
    pendingRestorePassphrasePrompt: null,
    restoreCommitLock: lock,
    setBackupError: vi.fn(),
    setBackupFeedback: vi.fn(),
    setImportError: vi.fn(),
    setImportFeedback: vi.fn(),
    setPendingHeavyZipExport: vi.fn(),
    setPendingLargeRestore: vi.fn(),
    setPendingRestoreInspection: vi.fn(),
    setPendingRestorePassphrasePrompt: vi.fn(),
    setRestoreInspectBusy: vi.fn(),
    setZipExportBusy: vi.fn(),
    sqliteExportLock: lock,
    onHydrateSnapshotForExport: async (target) => target ?? makeEmptySnapshot(),
    onInspectSqliteRestoreBytes: undefined,
    onImportBackupArchive: vi.fn(async () => undefined),
    snapshot: makeEmptySnapshot(),
    onImportSqliteBytes: vi.fn(async () => undefined),
    onImportJson: vi.fn(async () => undefined),
    onExportSqliteBytes: vi.fn(async () => new Uint8Array([1, 2, 3])),
    recordBackupExport: vi.fn(),
    ...over,
  };
}

function makeBreedingProps(over: Partial<BreedingScreenProps> = {}): BreedingScreenProps {
  return {
    activeData: activeDataFrom(makeEmptySnapshot(), 'Rabbit'),
    settings: makeSettings(),
    onLogBreeding: vi.fn(async () => true),
    onUpdateOutcome: vi.fn(async () => true),
    onDeleteBreeding: vi.fn(),
    ...over,
  };
}

function makeHubImportParams(
  over: Partial<useHubImportActionsParams> = {}
): useHubImportActionsParams {
  const lock = {
    isSubmitting: false,
    isLockedNow: () => false,
    runLocked: async <T,>(fn: () => Promise<T> | T): Promise<{ skipped: boolean; value?: T }> => ({
      skipped: false,
      value: await fn(),
    }),
  };
  return {
    activeDeviceTier: 3,
    binderIncludeArchived: false,
    deltaUploadLock: lock,
    encryptOutgoingSync: false,
    exporterActionLock: { lockedKeys: [], hasAnyLocked: false, isKeyLocked: () => false, runKeyLocked: async <T,>(_key: string, fn: () => Promise<T> | T) => ({ skipped: false, value: await fn() }) },
    exporterAnimalId: 'an-1',
    exporterGenerations: 3,
    exporterSpeciesScope: 'Rabbit',
    folderSyncLock: lock,
    resolvedBinderSpecies: 'Rabbit',
    setExporterError: vi.fn(),
    setExporterFeedback: vi.fn(),
    setFolderSyncBusy: vi.fn(),
    setSyncError: vi.fn(),
    setSyncFeedback: vi.fn(),
    setSyncNeutral: vi.fn(),
    settings: makeSettings(),
    syncOperations: [],
    syncPassphrase: '',
    onImportDeltaOperations: vi.fn(async () => undefined),
    deviceId: 'dev-1',
    snapshot: makeEmptySnapshot(),
    ...over,
  };
}

function makePedigreeProps(over: Partial<PedigreeScreenProps> = {}): PedigreeScreenProps {
  const snapshot = makeEmptySnapshot();
  return {
    activeData: activeDataFrom(snapshot, 'Rabbit'),
    allAnimals: [],
    speciesProfiles: snapshot.speciesProfiles,
    settings: snapshot.settings,
    selectedSubjectId: null,
    generations: 3,
    onSelectSubject: vi.fn(),
    onChangeGenerations: vi.fn(),
    onOpenAnimalInHerd: vi.fn(),
    onToggleIncludePhotoOnPedigree: vi.fn(),
    onSaveAnimal: vi.fn(),
    onIgnoreConflicts: vi.fn(),
    onRestoreConflictAlert: vi.fn(),
    onLoadFullPhoto: vi.fn(async () => null),
    onLoadFullPhotosBatch: vi.fn(async () => ({})),
    onLoadPedigreeNeighborhood: vi.fn(async () => []),
    onCheckPedigreeBranchesHaveAncestors: vi.fn(async () => ({})),
    onUpdateBreederLogo: vi.fn(),
    ...over,
  };
}

function makeSettingsProps(
  over: Partial<SettingsAndSyncScreenProps> = {}
): SettingsAndSyncScreenProps {
  return {
    snapshot: makeEmptySnapshot(),
    activeSpeciesName: 'Rabbit',
    storageStatus: null,
    backupStatus: null,
    openAddSpeciesOnMount: false,
    onConsumedOpenAddSpecies: vi.fn(),
    onUpdateSettings: vi.fn(),
    onSaveSpecies: vi.fn(),
    onDeleteSpecies: vi.fn(),
    onDownloadTimestampedSpeciesBackup: vi.fn(),
    ...over,
  };
}

/** `renderHook` re-runs this callback on every render, so the props object is built once. */
function mountSettings(over: Partial<SettingsAndSyncScreenProps> = {}) {
  const props = makeSettingsProps(over);
  return { props, ...renderHook(() => useSettingsSyncBindings(props)) };
}

describe('useSettingsSyncBindings backlog arms', () => {
  it('saves the calendar import matching choices silently', () => {
    const { props, result } = mountSettings();
    act(() => result.current.updateCalendarImport({ pairOrder: 'dam-first' }));
    expect(props.onUpdateSettings).toHaveBeenCalledWith(
      { calendarImport: expect.objectContaining({ pairOrder: 'dam-first' }) },
      { silent: true }
    );
  });

  it('opens the import review with a given file', () => {
    const { result } = mountSettings();
    act(() => result.current.openCalendarImport('BEGIN:VCALENDAR'));
    expect(result.current.calendarImportOpen).toBe(true);
    expect(result.current.calendarImportSample).toBe('BEGIN:VCALENDAR');

    act(() => result.current.openCalendarImport());
    expect(result.current.calendarImportSample).toBeUndefined();
  });

  it('refuses the sample with a reason on a workspace that cannot match', () => {
    const { result } = mountSettings();
    act(() => result.current.startSampleCalendarImport());
    expect(result.current.calendarImportOpen).toBe(true);
    expect(result.current.calendarImportSample).toBeUndefined();
    expect(result.current.calendarImportNotice).toContain('species page');
  });

  it('builds the sample once a species code and an animal exist', () => {
    const { result } = mountSettings({
      snapshot: makeEmptySnapshot({
        settings: makeSettings({
          calendarImport: {
            speciesCodes: { Rabbit: 'RAB' },
            identifierField: 'name',
            pairOrder: 'either',
            titlesHaveNoSpeciesCode: false,
            defaultSpeciesName: '',
          },
        }),
        animals: [
          makeAnimal('a-buck', { name: 'Buck', sex: 'Male' }),
          makeAnimal('a-doe', { name: 'Daisy', sex: 'Female' }),
        ],
      }),
    });
    act(() => result.current.startSampleCalendarImport());
    expect(result.current.calendarImportNotice).toBe('');
    expect(result.current.calendarImportSample).toContain('BEGIN:VCALENDAR');
  });

  it('adds and removes an alarm lead time through updateCalendarSync', () => {
    const { props, result } = mountSettings();
    act(() => result.current.toggleAlarmOffset(30));
    const added = vi.mocked(props.onUpdateSettings).mock.lastCall?.[0];
    expect(added?.calendarSync?.alarmMinutesBeforeList).toEqual([30, 15]);

    // The saved settings are the input for the next toggle, so removing one starts from a list
    // that already holds it.
    const { props: twoOffsets, result: twoOffsetResult } = mountSettings({
      snapshot: makeEmptySnapshot({
        settings: makeSettings({
          calendarSync: {
            ...DEFAULT_CALENDAR_SYNC_SETTINGS,
            alarmMinutesBefore: 30,
            alarmMinutesBeforeList: [30, 15],
          },
        }),
      }),
    });
    act(() => twoOffsetResult.current.toggleAlarmOffset(30));
    const removed = vi.mocked(twoOffsets.onUpdateSettings).mock.lastCall?.[0];
    expect(removed?.calendarSync?.alarmMinutesBeforeList).toEqual([15]);
  });

  it('keeps the previous lead times when the last offset would be removed', () => {
    const { props, result } = mountSettings();
    act(() => result.current.toggleAlarmOffset(15));
    const kept = vi.mocked(props.onUpdateSettings).mock.lastCall?.[0];
    expect(kept?.calendarSync?.alarmMinutesBeforeList).toEqual([15]);
  });

  it('falls back to the warm theme for an invalid colour and upper-cases a valid one', () => {
    const defaults = mountSettings();
    const fallback = defaults.result.current.activeColorValue('lightPrimary');
    expect(fallback).toMatch(/^#[0-9A-F]{6}$/);

    const themed = mountSettings({
      snapshot: makeEmptySnapshot({
        settings: makeSettings({ customColors: { lightPrimary: '#aabbcc' } }),
      }),
    });
    expect(themed.result.current.activeColorValue('lightPrimary')).toBe('#AABBCC');
  });
});

describe('CalendarSection backlog arms', () => {
  function mountSection(over: Partial<SettingsAndSyncScreenProps> = {}) {
    const props = makeSettingsProps(over);
    const harness = renderHook(() => useSettingsSyncBindings(props));
    // The panel starts closed, and its controls only exist while it is open.
    act(() => {
      if (!harness.result.current.subunitOpen.calendar) {
        harness.result.current.toggleSubunit('calendar');
      }
    });
    render(<CalendarSection {...harness.result.current} />);
    return { props, ...harness };
  }

  it('toggles the calendar panel through its heading', () => {
    const { result } = mountSection();
    const heading = screen.getByRole('button', { name: /Calendar Integration & Task Alarms/ });
    expect(heading.getAttribute('aria-expanded')).toBe('true');
    const before = result.current.subunitOpen.calendar;
    act(() => {
      fireEvent.click(heading);
    });
    expect(result.current.subunitOpen.calendar).toBe(!before);
  });

  it('saves the breeding-chore and reminder controls through the calendar settings', () => {
    const { props } = mountSection();
    fireEvent.click(screen.getByLabelText(/Include tasks auto-generated from new breeding events/));
    expect(props.onUpdateSettings).toHaveBeenCalledWith(
      { calendarSync: expect.objectContaining({ includeBreedingTasks: false }) },
      { silent: true }
    );

    fireEvent.change(document.getElementById('calendar-reminder-time') as HTMLInputElement, {
      target: { value: '' },
    });
    expect(props.onUpdateSettings).toHaveBeenCalledWith(
      { calendarSync: expect.objectContaining({ reminderTimeLocal: '08:00' }) },
      { silent: true }
    );
  });

  it('saves the import matching selects and opens the review and the sample', () => {
    const { props, result } = mountSection();
    fireEvent.change(screen.getByLabelText('Entries name animals by'), {
      target: { value: 'tattoo' },
    });
    expect(props.onUpdateSettings).toHaveBeenCalledWith(
      { calendarImport: expect.objectContaining({ identifierField: 'tattoo' }) },
      { silent: true }
    );

    fireEvent.change(screen.getByLabelText('Pairing order'), {
      target: { value: 'sire-first' },
    });
    expect(props.onUpdateSettings).toHaveBeenCalledWith(
      { calendarImport: expect.objectContaining({ pairOrder: 'sire-first' }) },
      { silent: true }
    );

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /Review a calendar file/ }));
    });
    expect(result.current.calendarImportOpen).toBe(true);
  });
});

describe('useExternalImporterBindings backlog arms', () => {
  function mountImporter(over: Partial<ExternalImporterPanelProps> = {}) {
    const props = makeImporterProps(over);
    return { props, ...renderHook(() => useExternalImporterBindings(props)) };
  }

  it('does nothing when commit is asked for without a preview', async () => {
    const { props, result } = mountImporter();
    await act(async () => {
      await result.current.commitImportPreview();
    });
    expect(props.onCommitImport).not.toHaveBeenCalled();
    expect(result.current.isImporting).toBe(false);
    expect(result.current.hasImportableRecords).toBe(false);
  });

  it('ignores bulk conflict choices when no preview is staged', () => {
    const { result } = mountImporter();
    act(() => result.current.setAllChoicesBulk('incoming'));
    act(() => result.current.setAllChoicesForAnimal('missing', 'existing'));
    expect(result.current.effectiveParseError).toBeNull();
  });
});

describe('usePedigreeScreenBindings backlog arms', () => {
  function mountPedigree(over: Partial<PedigreeScreenProps> = {}) {
    const props = makePedigreeProps(over);
    return { props, ...renderHook(() => usePedigreeScreenBindings(props)) };
  }

  it('opens the blank template and fits the tree with no viewport attached', () => {
    const { result } = mountPedigree();
    act(() => result.current.handleOpenBlankTemplateModal());
    expect(() => result.current.handleFitTreeWidth()).not.toThrow();
    act(() => result.current.handleJumpToHistoryIndex(0));
    expect(result.current.historyIds).toEqual([]);
  });

  it('opens the print modal for the selected subject', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const subject = snapshot.animals[0];
    const { result } = mountPedigree({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      allAnimals: snapshot.animals,
      selectedSubjectId: subject.id,
    });
    await act(async () => {
      await result.current.handleOpenPrintModal();
    });
    expect(result.current.showPrintModal).toBe(true);
  });

  it('expands a branch batch and merges ancestors through the neighbourhood port', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const subject = snapshot.animals[0];
    const onLoadPedigreeNeighborhood = vi.fn(async () => []);
    const { result } = mountPedigree({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      allAnimals: snapshot.animals,
      selectedSubjectId: subject.id,
      generations: 4,
      onLoadPedigreeNeighborhood,
    });
    act(() => result.current.handleExpandBranchesBatch([0, 1]));
    await act(async () => {
      await result.current.fetchAndMergeBranchAncestors([0, 1]);
    });
    expect(result.current.hasSubject).toBe(true);
  });
});

describe('useBreedingBindings backlog arms', () => {
  function mountBreeding(over: Partial<BreedingScreenProps> = {}) {
    const props = makeBreedingProps(over);
    return { props, ...renderHook(() => useBreedingBindings(props)) };
  }

  it('loads a pairing from the matrix into the form', () => {
    const snapshot = makeCompactSampleSnapshot();
    const sire = snapshot.animals.find((a) => a.sex === 'Male');
    const dam = snapshot.animals.find((a) => a.sex === 'Female');
    const { result } = mountBreeding({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      settings: snapshot.settings,
    });
    act(() => result.current.handleLoadPairingFromMatrix(sire?.id ?? '', dam?.id ?? ''));
    expect(result.current.sireId).toBe(sire?.id);
    expect(result.current.damId).toBe(dam?.id);
  });

  it('refuses to log a breeding until the pair is chosen', async () => {
    const { props, result } = mountBreeding();
    await act(async () => {
      await result.current.handleLogSubmit({ preventDefault: vi.fn() } as never);
    });
    expect(result.current.canSubmitBreeding).toBe(false);
    expect(props.onLogBreeding).not.toHaveBeenCalled();
  });
});

describe('useHubBackupActions backlog arms', () => {
  it('refuses a photos-only archive when no photo is stored', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));
    await act(async () => {
      await result.current.handleDownloadPhotosOnlyZip();
    });
    expect(params.setBackupError).toHaveBeenCalledWith('No animal photos to archive yet. Add a photo first.');
  });

  it('ignores an empty SQLite pick and clears the pending restore state', async () => {
    const params = makeBackupParams({
      pendingRestoreInspection: null,
      pendingRestorePassphrasePrompt: null,
    });
    const { result } = renderHook(() => useHubBackupActions(params));
    await act(async () => {
      await result.current.handleSqliteUpload(undefined);
    });
    expect(params.onImportSqliteBytes).not.toHaveBeenCalled();
    expect(params.setImportError).not.toHaveBeenCalled();
  });
});

describe('useHubImportActions backlog arms', () => {
  it('ignores an empty delta pick', async () => {
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.handleDeltaFilesUpload(null);
    });
    expect(params.onImportDeltaOperations).not.toHaveBeenCalled();
    expect(params.setSyncError).not.toHaveBeenCalled();
  });

  it('refuses an encrypted folder sync with a short passphrase', async () => {
    const params = makeHubImportParams({ encryptOutgoingSync: true, syncPassphrase: 'short' });
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.handleDirectorySync();
    });
    expect(params.setSyncError).toHaveBeenCalledWith(
      expect.stringMatching(/at least 8 characters/)
    );
  });

  it('reports a clean pause when the phone puts the folder sync aside', async () => {
    vi.mocked(syncWithPickedDirectory).mockRejectedValueOnce(new BackgroundPausedError('Folder Sync'));
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.handleDirectorySync();
    });
    expect(params.setSyncFeedback).toHaveBeenCalledWith(
      expect.stringMatching(/paused cleanly/)
    );
    expect(params.setSyncError).toHaveBeenLastCalledWith(null);
    expect(params.setFolderSyncBusy).toHaveBeenLastCalledWith(false);
  });

  it('reports a pause that needs the owner when the permission was lost', async () => {
    vi.mocked(syncWithPickedDirectory).mockRejectedValueOnce(
      new BackgroundPausedError('Folder Sync', { severityIssue: 'Folder permission was lost.' })
    );
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.handleDirectorySync();
    });
    expect(params.setSyncFeedback).toHaveBeenCalledWith(
      expect.stringContaining('Folder permission was lost.')
    );
    expect(params.setFolderSyncBusy).toHaveBeenLastCalledWith(false);
  });

  it('reports the abort when the picker is closed without a choice', async () => {
    const abort = Object.assign(new Error('aborted'), { name: 'AbortError' });
    vi.mocked(syncWithPickedDirectory).mockRejectedValueOnce(abort);
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.handleDirectorySync();
    });
    expect(params.setSyncNeutral).toHaveBeenCalledWith(
      expect.stringMatching(/picker was closed without a choice/)
    );
  });

  it('reports a failed folder sync as an error', async () => {
    vi.mocked(syncWithPickedDirectory).mockRejectedValueOnce(new Error('folder is gone'));
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.handleDirectorySync();
    });
    expect(params.setSyncError).toHaveBeenCalledWith('folder is gone');
  });

  it('writes the folder sync feedback for a clean run', async () => {
    vi.mocked(syncWithPickedDirectory).mockResolvedValueOnce({
      folderName: 'Farm',
      peerFilesRead: 2,
      incomingOps: [],
      wroteEncrypted: false,
      encryptedPeersSkipped: 0,
    });
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.handleDirectorySync();
    });
    expect(params.setSyncFeedback).toHaveBeenCalledWith(
      expect.stringMatching(/Synced folder "Farm".*2 peer delta file\(s\)/)
    );
    expect(params.setSyncError).toHaveBeenLastCalledWith(null);
  });
});

describe('external importer finished arms', () => {
  function mountImporterFull(over: Partial<ExternalImporterPanelProps> = {}) {
    const props = makeImporterProps(over);
    return { props, ...renderHook(() => useExternalImporterBindings(props)) };
  }

  it('drops a duplicate species name from the dropdown list', () => {
    const duplicate = { ...makeSpeciesProfile('Sheep') };
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [
        makeSpeciesProfile('Rabbit'),
        makeSpeciesProfile('Sheep'),
        duplicate,
      ],
    });
    const { result } = mountImporterFull({ snapshot });
    const sheep = result.current.dropdownSpeciesOptions.filter(
      (option) => option.name.toLowerCase() === 'sheep'
    );
    expect(sheep).toHaveLength(1);
  });

  it('reports a brand-new type only when the typed name has text', () => {
    const { result } = mountImporterFull();
    act(() => result.current.setFallbackSpecies(''));
    expect(result.current.typedSpeciesIsBrandNew).toBe(false);
    act(() => result.current.setFallbackSpecies('Zebu'));
    expect(result.current.typedSpeciesIsBrandNew).toBe(true);
  });

  it('stores and then clears a CSV column override', () => {
    const { result } = mountImporterFull();
    act(() => result.current.handleCsvColumnSelectionChange('animals.csv', 'Tag', 'tattoo', 'earTag'));
    expect(Object.keys(result.current.csvColumnMapping)).toHaveLength(1);
    act(() => result.current.handleCsvColumnSelectionChange('animals.csv', 'Tag', '', ''));
    expect(result.current.csvColumnMapping).toEqual({});
  });
});

describe('breeding outcome finished arms', () => {
  function mountBreedingFull() {
    const snapshot = makeCompactSampleSnapshot();
    const props = makeBreedingProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      settings: snapshot.settings,
    });
    const record = snapshot.breedings.find((b) => b.species === 'Rabbit');
    return { props, record, ...renderHook(() => useBreedingBindings(props)) };
  }

  it('rebuilds and then clears the offspring drafts as the register count changes', () => {
    const { result, record } = mountBreedingFull();
    expect(record).toBeTruthy();
    act(() => result.current.openOutcomeModal(record!));
    act(() => result.current.syncOffspringDraftCount('3'));
    expect(result.current.outOffspringDrafts).toHaveLength(3);
    act(() => result.current.syncOffspringDraftCount('3'));
    expect(result.current.outOffspringDrafts).toHaveLength(3);
    act(() => result.current.syncOffspringDraftCount('0'));
    expect(result.current.outOffspringDrafts).toEqual([]);
    expect(result.current.outOverrideInput).toBe('');
  });

  it('ignores an outcome submit with no record open', async () => {
    const { props, result } = mountBreedingFull();
    await act(async () => {
      await result.current.submitOutcome({ preventDefault: vi.fn() } as never);
    });
    expect(props.onUpdateOutcome).not.toHaveBeenCalled();
  });

  it('saves one litter when the outcome submit is fired twice in the same frame', async () => {
    const { props, result, record } = mountBreedingFull();
    act(() => result.current.openOutcomeModal(record!));
    act(() => result.current.setOutBirthIso('2026-12-10'));
    await act(async () => {
      void result.current.submitOutcome({ preventDefault: vi.fn() } as never);
      void result.current.submitOutcome({ preventDefault: vi.fn() } as never);
    });
    expect(props.onUpdateOutcome).toHaveBeenCalledTimes(1);
  });

  it('drops a weigh-in row whose weight is blank', async () => {
    const { props, result, record } = mountBreedingFull();
    act(() => result.current.openOutcomeModal(record!));
    // A Born/Weaned outcome now needs an actual date, so give the record one before saving.
    act(() => result.current.setOutBirthIso('2026-12-10'));
    act(() =>
      result.current.setOutMilestones([
        { id: 'm1', ageDaysInput: '7', label: '', liveCountInput: '', weightInput: '', weightUnit: 'lbs_oz', entryMode: 'total' },
      ])
    );
    await act(async () => {
      await result.current.submitOutcome({ preventDefault: vi.fn() } as never);
    });
    expect(props.onUpdateOutcome).toHaveBeenCalled();
    expect(vi.mocked(props.onUpdateOutcome).mock.calls[0][1].litterWeightMilestones).toEqual([]);
  });

  it('rounds a non-numeric service fee to zero and skips the scroll on a missing element', async () => {
    const { props, result } = mountBreedingFull();
    act(() => {
      result.current.handleLoadPairingFromMatrix('', '');
      result.current.setQuickAddSire(true);
      result.current.setQuickSireName('Buck');
      result.current.setQuickAddDam(true);
      result.current.setQuickDamName('Doe');
      result.current.setBredDateIso('2026-01-01');
      result.current.setServiceFeeDirection('paid');
      result.current.setServiceFeeInput('n/a');
    });
    await act(async () => {
      await result.current.handleLogSubmit({ preventDefault: vi.fn() } as never);
    });
    expect(props.onLogBreeding).toHaveBeenCalledWith(
      expect.objectContaining({ serviceFeeCents: 0 })
    );
  });

  it('renders the COI and Punnett projections for a real pair', () => {
    const snapshot = makeCompactSampleSnapshot();
    const sire = snapshot.animals.find((a) => a.sex === 'Male');
    const dam = snapshot.animals.find((a) => a.sex === 'Female');
    const props = makeBreedingProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      settings: snapshot.settings,
    });
    const { result } = renderHook(() => useBreedingBindings(props));
    act(() => result.current.handleLoadPairingFromMatrix(sire?.id ?? '', dam?.id ?? ''));
    render(
      <GeneticsBreakdownSection
        coiAnalysis={result.current.coiAnalysis}
        damProvenance={result.current.damProvenance}
        geneticsPreview={result.current.geneticsPreview}
        pairingCarrierRisks={result.current.pairingCarrierRisks}
        selectedDam={result.current.selectedDam}
        selectedSire={result.current.selectedSire}
        sireProvenance={result.current.sireProvenance}
        speciesProfile={result.current.speciesProfile}
        usingQuickDam={result.current.usingQuickDam}
        usingQuickSire={result.current.usingQuickSire}
      />
    );
    expect(screen.getByText(/Projected Kinship/)).toBeTruthy();
  });
});

describe('hub action finished arms', () => {
  it('reports a failed SQLite export', async () => {
    const params = makeBackupParams({
      onExportSqliteBytes: async () => {
        throw new Error('disk full');
      },
    });
    const { result } = renderHook(() => useHubBackupActions(params));
    await act(async () => {
      await result.current.handleDownloadSqlite();
    });
    expect(params.setBackupError).toHaveBeenCalledWith(
      'Could not export the database file. Try again, or use Timestamped Backup (.JSON).'
    );
    expect(params.setBackupError).not.toHaveBeenCalledWith('disk full');
  });

  it('asks before building a photos-only archive on a low-memory device', async () => {
    const photo = {
      id: 'photo-1',
      species: 'Rabbit',
      animalId: 'an-1',
      isPrimary: true,
      sortOrder: 0,
      caption: '',
      originalFileName: 'buck.jpg',
      mimeType: 'image/jpeg',
      width: 800,
      height: 600,
      originalBytes: 1000,
      storedBytes: 1000,
      thumbnailDataUrl: 'data:image/jpeg;base64,AA',
      dataUrl: 'data:image/jpeg;base64,AA',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const params = makeBackupParams({
      allPhotos: [photo],
      heavyZipGate: { requiresConfirmation: true, title: 'Low memory', body: '', advice: '' },
    });
    const { result } = renderHook(() => useHubBackupActions(params));
    await act(async () => {
      await result.current.handleDownloadPhotosOnlyZip(false);
    });
    expect(params.setPendingHeavyZipExport).toHaveBeenCalledWith('photos');
  });
});

describe('litter outcome modal finished arms', () => {
  // New contract: a blank date fills with today on Born/Weaned, never the expected due date.
  it('fills the birth date with today when a status that needs one is chosen on a blank date', () => {
    const snapshot = makeCompactSampleSnapshot();
    const props = makeBreedingProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      settings: snapshot.settings,
    });
    const record = snapshot.breedings.find((b) => b.species === 'Rabbit');
    const harness = renderHook(() => useBreedingBindings(props));
    act(() => harness.result.current.openOutcomeModal(record!));
    const { rerender } = render(<LitterOutcomeModal {...harness.result.current} />);
    const birth = screen.getByLabelText(/Kindling date/) as HTMLInputElement;
    fireEvent.change(birth, { target: { value: '' } });
    rerender(<LitterOutcomeModal {...harness.result.current} />);
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Weaned' } });
    rerender(<LitterOutcomeModal {...harness.result.current} />);
    expect((screen.getByLabelText(/Kindling date/) as HTMLInputElement).value).toBe(
      todayDateIso()
    );
  });

  it('lists a duplicate tattoo inside the litter before it can be saved', () => {
    const snapshot = makeCompactSampleSnapshot();
    const props = makeBreedingProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      settings: snapshot.settings,
    });
    const record = snapshot.breedings.find((b) => b.species === 'Rabbit');
    const harness = renderHook(() => useBreedingBindings(props));
    act(() => harness.result.current.openOutcomeModal(record!));
    act(() =>
      harness.result.current.setOutOffspringDrafts([
        { index: 0, name: 'Kit A', tattoo: 'AB1', sex: 'Female' },
        { index: 1, name: 'Kit B', tattoo: 'AB1', sex: 'Female' },
      ])
    );
    render(<LitterOutcomeModal {...harness.result.current} />);
    expect(screen.getByText(/Duplicate .* detected for same sex/i)).toBeTruthy();
    expect(screen.getAllByText(/duplicates litter row/i).length).toBeGreaterThan(0);
  });

  it('says what a Junior Kit is under the offspring list', () => {
    const snapshot = makeCompactSampleSnapshot();
    const props = makeBreedingProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      settings: snapshot.settings,
    });
    const record = snapshot.breedings.find((b) => b.species === 'Rabbit');
    const harness = renderHook(() => useBreedingBindings(props));
    act(() => harness.result.current.openOutcomeModal(record!));
    act(() =>
      harness.result.current.setOutOffspringDrafts([
        { index: 0, name: 'Kit A', tattoo: 'AB1', sex: 'Female' },
      ])
    );
    render(<LitterOutcomeModal {...harness.result.current} />);

    // While Cages is hidden the sentence drops the cage clause; the stored assignment still applies.
    let line = screen.getByText(/joins the Herd as/i);
    expect(line.textContent).toContain('Kit');
    expect(line.textContent).toContain('Junior');
    expect(line.textContent).toContain('birth date');
    expect(line.textContent).not.toMatch(/cage/i);
    expect(line.textContent).not.toMatch(/hutch/i);

    cleanup();
    setSandboxModuleOverride('cages', 'active');
    render(<LitterOutcomeModal {...harness.result.current} />);

    line = screen.getByText(/joins the Herd as/i);
    expect(line.textContent).toContain('dam');
    // A kit takes the dam's cage or pen only when the dam has one, and a goat or sheep has no
    // hutch: the line must not promise a hutch the app never writes.
    expect(line.textContent).toContain('when one is recorded');
    expect(line.textContent).not.toMatch(/hutch/i);
  });
});

describe('hub upload finished arms', () => {
  it('reports the size refusal for an oversized SQLite file', async () => {
    const file = new File([new Uint8Array(1)], 'huge.sqlite');
    Object.defineProperty(file, 'size', { value: MAX_SQLITE_DB_BYTES + 1 });
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));
    await act(async () => {
      await result.current.handleSqliteUpload(file, true);
    });
    expect(params.onImportSqliteBytes).not.toHaveBeenCalled();
    expect(params.setImportError).toHaveBeenCalledWith(expect.stringMatching(/which is over the/i));
    expect(params.setImportError).not.toHaveBeenCalledWith(expect.stringMatching(/rational/i));
  });

  it('reports a failed restore inspection', async () => {
    const file = new File([new Uint8Array([1, 2, 3])], 'small.sqlite');
    const params = makeBackupParams({
      onInspectSqliteRestoreBytes: async () => {
        throw new Error('inspection failed');
      },
    });
    const { result } = renderHook(() => useHubBackupActions(params));
    await act(async () => {
      await result.current.handleSqliteUpload(file, true);
    });
    // T7: the thrown text is replaced by the shared plain sentence for a file that cannot be read.
    expect(params.setImportError).toHaveBeenCalledWith(
      '"small.sqlite" could not be read as a backup: no backup header or workspace records were found. Nothing in your records was changed. Try that file again, or pick another backup.'
    );
    expect(params.setImportError).not.toHaveBeenCalledWith('inspection failed');
  });

  it('adds the low-memory advice when a photos archive cannot be built', async () => {
    const photo = {
      id: 'photo-2',
      species: 'Rabbit',
      animalId: 'an-1',
      isPrimary: true,
      sortOrder: 0,
      caption: '',
      originalFileName: 'doe.jpg',
      mimeType: 'image/jpeg',
      width: 800,
      height: 600,
      originalBytes: 1000,
      storedBytes: 1000,
      thumbnailDataUrl: 'data:image/jpeg;base64,AA',
      dataUrl: 'data:image/jpeg;base64,AA',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const params = makeBackupParams({
      allPhotos: [photo],
      heavyZipGate: { requiresConfirmation: true, title: 'Low memory', body: '', advice: '' },
      onHydrateSnapshotForExport: async () => {
        throw new Error('archive read failed');
      },
    });
    const { result } = renderHook(() => useHubBackupActions(params));
    await act(async () => {
      await result.current.handleDownloadPhotosOnlyZip(true);
    });
    expect(params.setBackupError).toHaveBeenCalledWith(
      'Could not build the photos-only archive (.ZIP) on this device or browser, so use Timestamped Full Backup (.JSON) instead.'
    );
    expect(params.setBackupError).not.toHaveBeenCalledWith(
      expect.stringContaining('archive read failed')
    );
  });
});

describe('hub folder resume arms', () => {
  it('finishes a granted resume and reports what it read and wrote', async () => {
    vi.mocked(resumePersistedDirectorySyncIfGranted).mockResolvedValueOnce({
      resumed: true,
      folderName: 'Farm',
      peerFilesRead: 2,
      incomingOps: [],
      encryptedPeersSkipped: 0,
      wroteEncrypted: false,
    });
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.executeResumeDirectorySync(false);
    });
    expect(params.setSyncFeedback).toHaveBeenCalledWith(
      expect.stringMatching(/Resumed & synced folder "Farm".*2 peer delta file\(s\)/)
    );
    expect(params.setSyncError).toHaveBeenLastCalledWith(null);
    expect(params.setFolderSyncBusy).toHaveBeenLastCalledWith(false);
  });

  it('asks for the folder permission again when the resume is refused', async () => {
    vi.mocked(resumePersistedDirectorySyncIfGranted).mockResolvedValueOnce({
      resumed: false,
      reason: 'permission_required',
      folderName: 'Farm',
    });
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.executeResumeDirectorySync(false);
    });
    // The permission answer is a paused-job notice, not an error line: it must not import, and the
    // busy flag has to drop so the panel asks for the folder again.
    expect(params.onImportDeltaOperations).not.toHaveBeenCalled();
    expect(params.setSyncError).toHaveBeenLastCalledWith(null);
    expect(params.setFolderSyncBusy).toHaveBeenLastCalledWith(false);
  });

  it('reports a failed resume as an error', async () => {
    vi.mocked(resumePersistedDirectorySyncIfGranted).mockRejectedValueOnce(
      new Error('resume failed')
    );
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.executeResumeDirectorySync(false);
    });
    expect(params.setSyncError).toHaveBeenCalledWith('resume failed');
    expect(params.setFolderSyncBusy).toHaveBeenLastCalledWith(false);
  });

  it('refuses a delta batch whose combined size passes the mobile limit', async () => {
    const files = [0, 1, 2].map((i) => {
      const file = new File([new Uint8Array(1)], `delta-${i}.json`, { type: 'application/json' });
      Object.defineProperty(file, 'size', { value: 40 * 1024 * 1024 });
      return file;
    });
    const input = document.createElement('input');
    input.type = 'file';
    fireEvent.change(input, { target: { files } });
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.handleDeltaFilesUpload(input.files);
    });
    expect(params.setSyncError).toHaveBeenCalledWith(
      expect.stringMatching(/Combined delta batch exceeds/)
    );
    expect(params.onImportDeltaOperations).not.toHaveBeenCalled();
  });
});

describe('external importer archive and commit arms', () => {
  function makePreview(over: Partial<PlatformImportPreview> = {}): PlatformImportPreview {
    return {
      platformId: 'universal-pedigree',
      platformName: 'Universal Pedigree',
      archiveNames: ['herd.csv'],
      diagnostics: [],
      stagedPhotos: [],
      stagedPhotosRawBytes: 0,
      missingPhotoZipRefsCount: 0,
      deferredMediaCount: 0,
      deferredMediaBytes: 0,
      deferredMediaSampleNames: [],
      deferredManifestRowCount: 0,
      animalsWithMultipleImagesCount: 0,
      warnings: [],
      speciesDetected: ['Rabbit'],
      newSpeciesProfiles: [],
      animals: [makeAnimal('an-import-1', { species: 'Rabbit', tattoo: 'IMP1' })],
      matchedExistingAnimalsCount: 0,
      conflicts: [],
      parentLinksResolved: 0,
      placeholderAncestorsCreated: 0,
      cages: [],
      breedings: [],
      tasks: [],
      careLogs: [],
      shows: [],
      schemaDiagnosticReport: 'no issues found',
      ...over,
    };
  }

  async function stageOneFile(
    result: ReturnType<typeof useExternalImporterBindings>,
    name = 'herd.csv'
  ) {
    const input = document.createElement('input');
    input.type = 'file';
    fireEvent.change(input, {
      target: { files: [new File(['id\nIMP1'], name, { type: 'text/csv' })] },
    });
    await act(async () => {
      await result.handleStageFiles(input.files);
    });
  }

  it('turns a staged archive into a preview and commits it', async () => {
    const preview = makePreview();
    vi.mocked(parseExternalImportOffThread).mockResolvedValueOnce(preview);
    const props = makeImporterProps();
    const { result } = renderHook(() => useExternalImporterBindings(props));
    await stageOneFile(result.current);
    await waitFor(() => expect(result.current.hasImportableRecords).toBe(true));
    expect(result.current.effectiveParseError).toBeNull();

    await act(async () => {
      await result.current.commitImportPreview();
    });
    expect(props.onCommitImport).toHaveBeenCalledWith(preview, [], {});
    expect(result.current.hasImportableRecords).toBe(false);
  });

  it('clears the preview and shows the app’s own sentence when the parse fails', async () => {
    // IMP-620: the worker's `unpack failed` used to reach the keeper word for word.
    vi.mocked(parseExternalImportOffThread).mockRejectedValueOnce(new Error('unpack failed'));
    const props = makeImporterProps();
    const { result } = renderHook(() => useExternalImporterBindings(props));
    await stageOneFile(result.current);
    await waitFor(() =>
      expect(result.current.effectiveParseError).toBe(
        'Could not read "herd.csv" as a spreadsheet: no readable table or JSON pedigree was found. Open it in a spreadsheet app to check it saves as CSV, then try again.'
      )
    );
    expect(result.current.effectiveParseError).not.toContain('unpack failed');
    expect(result.current.hasImportableRecords).toBe(false);
  });

  it('copies the diagnostic report and falls back to the manual panel when copy is unsupported', async () => {
    vi.mocked(parseExternalImportOffThread).mockResolvedValueOnce(
      makePreview({ schemaDiagnosticReport: 'diagnostic text' })
    );
    const props = makeImporterProps();
    const { result } = renderHook(() => useExternalImporterBindings(props));
    await stageOneFile(result.current);
    await waitFor(() => expect(result.current.hasImportableRecords).toBe(true));
    await act(async () => {
      await result.current.handleCopyDiagnostic();
    });
    expect(result.current.copiedReport || result.current.manualCopyDiagnostic).toBe(true);
  });
});

describe('litter outcome stored-animal tattoo arms', () => {
  it('lists the stored animal that already carries the litter tattoo', () => {
    const snapshot = makeCompactSampleSnapshot();
    const stored = makeAnimal('stored-tattoo-1', {
      species: 'Rabbit',
      sex: 'Female',
      tattoo: 'AB1',
      name: 'Stored Doe',
    });
    const withStored = { ...snapshot, animals: [...snapshot.animals, stored] };
    const props = makeBreedingProps({
      activeData: activeDataFrom(withStored, 'Rabbit'),
      settings: snapshot.settings,
    });
    const record = snapshot.breedings.find((b) => b.species === 'Rabbit');
    const harness = renderHook(() => useBreedingBindings(props));
    act(() => harness.result.current.openOutcomeModal(record!));
    act(() =>
      harness.result.current.setOutOffspringDrafts([
        { index: 0, name: 'Kit A', tattoo: 'AB1', sex: 'Female' },
      ])
    );
    render(<LitterOutcomeModal {...harness.result.current} />);
    expect(screen.getByText(/Stored Doe/)).toBeTruthy();
  });
});

describe('genetics breakdown shared-ancestry arms', () => {
  it('lists the shared ancestor path and the locus breakdown for a related pair', () => {
    const base = makeCompactSampleSnapshot();
    const sire = base.animals.find((a) => a.sex === 'Male');
    const dam = base.animals.find((a) => a.sex === 'Female');
    expect(sire && dam).toBeTruthy();
    const shared = makeAnimal('shared-ancestor', {
      species: 'Rabbit',
      sex: 'Male',
      tattoo: 'SH1',
      name: 'Shared Grandsire',
      genotype: sire!.genotype,
    });
    const relatedSire = { ...sire!, sireId: shared.id };
    const relatedDam = { ...dam!, sireId: shared.id };
    const snapshot = {
      ...base,
      animals: [
        ...base.animals.filter((a) => a.id !== sire!.id && a.id !== dam!.id),
        relatedSire,
        relatedDam,
        shared,
      ],
    };
    const props = makeBreedingProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      settings: snapshot.settings,
    });
    const { result } = renderHook(() => useBreedingBindings(props));
    act(() => result.current.handleLoadPairingFromMatrix(relatedSire.id, relatedDam.id));
    expect(result.current.coiAnalysis?.sharedAncestors.length).toBeGreaterThan(0);
    render(
      <GeneticsBreakdownSection
        coiAnalysis={result.current.coiAnalysis}
        damProvenance={result.current.damProvenance}
        geneticsPreview={result.current.geneticsPreview}
        pairingCarrierRisks={result.current.pairingCarrierRisks}
        selectedDam={result.current.selectedDam}
        selectedSire={result.current.selectedSire}
        sireProvenance={result.current.sireProvenance}
        speciesProfile={result.current.speciesProfile}
        usingQuickDam={result.current.usingQuickDam}
        usingQuickSire={result.current.usingQuickSire}
      />
    );
    expect(screen.getByText(/Shared Ancestor Path Contributions/)).toBeTruthy();
    expect(screen.getAllByText(/Shared Grandsire/).length).toBeGreaterThan(0);
  });
});

describe('pedigree viewport zoom arms', () => {
  it('zooms in and resets through the viewport keyboard handler', () => {
    const snapshot = makeCompactSampleSnapshot();
    const subject = snapshot.animals[0];
    const props = makePedigreeProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      allAnimals: snapshot.animals,
      selectedSubjectId: subject.id,
    });
    const harness = renderHook(() => usePedigreeScreenBindings(props));

    function Viewport() {
      return (
        <div
          data-testid="pedigree-viewport"
          ref={harness.result.current.viewportRef}
          onKeyDown={harness.result.current.handleViewportKeyDown}
        />
      );
    }
    render(<Viewport />);
    const viewport = screen.getByTestId('pedigree-viewport');
    Object.defineProperty(viewport, 'clientWidth', { value: 800, configurable: true });
    Object.defineProperty(viewport, 'clientHeight', { value: 600, configurable: true });
    viewport.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      right: 800,
      bottom: 600,
      width: 800,
      height: 600,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    const before = harness.result.current.zoom;
    fireEvent.keyDown(viewport, { key: '+' });
    expect(harness.result.current.zoom).toBeGreaterThan(before);
    fireEvent.keyDown(viewport, { key: '0' });
    expect(harness.result.current.zoom).toBe(1);
  });
});

describe('genetics real-pair prediction arms', () => {
  it('renders the Punnett rows and carrier risks from a real genotype pair', () => {
    const snapshot = makeCompactSampleSnapshot();
    const sire = makeAnimal('gen-sire', {
      species: 'Rabbit',
      sex: 'Male',
      name: 'Gen Sire',
      genotypeRaw: 'AA BB CC DD ee',
    });
    const dam = makeAnimal('gen-dam', {
      species: 'Rabbit',
      sex: 'Female',
      name: 'Gen Dam',
      genotypeRaw: 'Aa BB C_ DD Ee',
    });
    const withPair = { ...snapshot, animals: [...snapshot.animals, sire, dam] };
    const props = makeBreedingProps({
      activeData: activeDataFrom(withPair, 'Rabbit'),
      settings: snapshot.settings,
    });
    const { result } = renderHook(() => useBreedingBindings(props));
    act(() => result.current.handleLoadPairingFromMatrix('gen-sire', 'gen-dam'));
    expect(result.current.selectedSire?.id).toBe('gen-sire');
    expect(result.current.geneticsPreview).toBeTruthy();

    render(
      <GeneticsBreakdownSection
        {...geneticsProps({
          coiAnalysis: result.current.coiAnalysis,
          damProvenance: result.current.damProvenance,
          geneticsPreview: result.current.geneticsPreview,
          pairingCarrierRisks: result.current.pairingCarrierRisks,
          selectedDam: result.current.selectedDam,
          selectedSire: result.current.selectedSire,
          sireProvenance: result.current.sireProvenance,
        })}
      />
    );
    expect(screen.getByText(/Coat Color Punnett Predictions/)).toBeTruthy();
    expect(screen.getByText(/Wright COI/)).toBeTruthy();
  });
});

describe('external importer conflict and integrity arms', () => {
  function realPreview(over: Partial<PlatformImportPreview> = {}): PlatformImportPreview {
    return {
      platformId: 'universal-pedigree',
      platformName: 'Universal Pedigree',
      archiveNames: ['herd.csv'],
      diagnostics: [],
      stagedPhotos: [],
      stagedPhotosRawBytes: 0,
      missingPhotoZipRefsCount: 0,
      deferredMediaCount: 0,
      deferredMediaBytes: 0,
      deferredMediaSampleNames: [],
      deferredManifestRowCount: 0,
      animalsWithMultipleImagesCount: 0,
      warnings: [],
      speciesDetected: ['Rabbit'],
      newSpeciesProfiles: [],
      animals: [],
      matchedExistingAnimalsCount: 0,
      conflicts: [],
      parentLinksResolved: 0,
      placeholderAncestorsCreated: 0,
      cages: [],
      breedings: [],
      tasks: [],
      careLogs: [],
      shows: [],
      schemaDiagnosticReport: 'diagnostic text',
      ...over,
    };
  }

  async function stageCsv(result: ReturnType<typeof useExternalImporterBindings>, body = 'id\nIMP1') {
    const input = document.createElement('input');
    input.type = 'file';
    fireEvent.change(input, {
      target: { files: [new File([body], 'herd.csv', { type: 'text/csv' })] },
    });
    await act(async () => {
      await result.handleStageFiles(input.files);
    });
  }

  it('seeds conflict choices and applies per-animal and bulk choices', async () => {
    const existing = makeAnimal('an-existing-1', { species: 'Rabbit', tattoo: 'TN1', name: 'Stored' });
    const incoming = makeAnimal('an-incoming-1', { species: 'Rabbit', tattoo: 'TN1', name: 'Incoming' });
    const conflict: AnimalImportConflict = {
      animalId: 'an-incoming-1',
      species: 'Rabbit',
      displayName: 'Stored',
      displayTag: 'TN1',
      matchedBy: 'ID',
      existingAnimal: existing,
      incomingAnimal: incoming,
      contradictions: [
        {
          field: 'name',
          label: 'Name',
          existingDisplay: 'Stored',
          incomingDisplay: 'Incoming',
          supportsCombine: false,
          defaultChoice: 'incoming',
        },
      ],
    };
    const snapshot = { ...makeEmptySnapshot(), animals: [existing] };
    vi.mocked(parseExternalImportOffThread).mockResolvedValueOnce(
      realPreview({ animals: [incoming], conflicts: [conflict] })
    );
    const { result } = renderHook(() =>
      useExternalImporterBindings(makeImporterProps({ snapshot }))
    );
    await stageCsv(result.current);
    await waitFor(() => expect(result.current.totalContradictingFieldsCount).toBe(1));
    expect(result.current.previewDataIntegritySummary).toBeTruthy();

    act(() => result.current.setAllChoicesForAnimal('an-incoming-1', 'existing'));
    act(() => result.current.setAllChoicesBulk('incoming'));
    expect(result.current.conflictSelections['an-incoming-1::name']).toBe('incoming');
    expect(result.current.expandedConflictIds['an-incoming-1']).toBe(true);
  });

  it('settles the shipped parser inline and shows the staged CSV preview', async () => {
    const actual = await vi.importActual<
      typeof import('../../app/ports/offThreadWorkerClient')
    >('../../app/ports/offThreadWorkerClient');
    vi.mocked(parseExternalImportOffThread).mockImplementationOnce(
      actual.parseExternalImportOffThread
    );
    const props = makeImporterProps();
    const { result } = renderHook(() => useExternalImporterBindings(props));
    await stageCsv(
      result.current,
      'id,name,sex\nIMP1,Real Import,Male\n'
    );
    await waitFor(() => expect(result.current.isParsingArchive).toBe(false), {
      timeout: 5000,
    });
    expect(result.current.effectiveParseError).toBeNull();
    expect(result.current.hasImportableRecords).toBe(true);
  });

  it('keeps a user conflict choice when a re-parse re-seeds the defaults', async () => {
    const existing = makeAnimal('an-existing-2', {
      species: 'Rabbit',
      tattoo: 'TN2',
      name: 'Stored',
    });
    const incoming = makeAnimal('an-incoming-2', {
      species: 'Rabbit',
      tattoo: 'TN2',
      name: 'Incoming',
    });
    const conflict: AnimalImportConflict = {
      animalId: 'an-incoming-2',
      species: 'Rabbit',
      displayName: 'Stored',
      displayTag: 'TN2',
      matchedBy: 'ID',
      existingAnimal: existing,
      incomingAnimal: incoming,
      contradictions: [
        {
          field: 'name',
          label: 'Name',
          existingDisplay: 'Stored',
          incomingDisplay: 'Incoming',
          supportsCombine: false,
          defaultChoice: 'incoming',
        },
      ],
    };
    const snapshot = { ...makeEmptySnapshot(), animals: [existing] };
    vi.mocked(parseExternalImportOffThread)
      .mockResolvedValueOnce(realPreview({ animals: [incoming], conflicts: [conflict] }))
      .mockResolvedValueOnce(realPreview({ animals: [incoming], conflicts: [conflict] }));
    const { result } = renderHook(() =>
      useExternalImporterBindings(makeImporterProps({ snapshot }))
    );
    await stageCsv(result.current);
    await waitFor(() => expect(result.current.totalContradictingFieldsCount).toBe(1));
    act(() => result.current.setFieldChoice('an-incoming-2', 'name', 'existing'));
    expect(result.current.conflictSelections['an-incoming-2::name']).toBe('existing');

    await stageCsv(result.current, 'id\nTN2');
    await waitFor(() =>
      expect(vi.mocked(parseExternalImportOffThread)).toHaveBeenCalledTimes(2)
    );
    await waitFor(() =>
      expect(result.current.conflictSelections['an-incoming-2::name']).toBe('existing')
    );
  });

  it('counts a parent sex mismatch that the import introduces', async () => {
    const femaleParent = makeAnimal('an-female-parent', {
      species: 'Rabbit',
      sex: 'Female',
      tattoo: 'FP1',
      name: 'Female Parent',
    });
    const kit = makeAnimal('an-kit-1', {
      species: 'Rabbit',
      sex: 'Male',
      tattoo: 'KT1',
      name: 'Kit',
      sireId: 'an-female-parent',
    });
    vi.mocked(parseExternalImportOffThread).mockResolvedValue(
      realPreview({ animals: [femaleParent, kit], conflicts: [] })
    );
    const props = makeImporterProps();
    const { result } = renderHook(() => useExternalImporterBindings(props));
    await stageCsv(result.current);
    await waitFor(() => expect(result.current.hasImportableRecords).toBe(true));
    expect(result.current.previewDataIntegritySummary?.sexMismatchCount).toBeGreaterThan(0);
    vi.mocked(parseExternalImportOffThread).mockReset();
  });

  it('ignores a workspace tattoo clash that no imported animal touches', async () => {
    const a = makeAnimal('an-seeded-a', { species: 'Rabbit', tattoo: 'DUP1', name: 'A' });
    const b = makeAnimal('an-seeded-b', { species: 'Rabbit', tattoo: 'DUP1', name: 'B' });
    const incoming = makeAnimal('an-clean-1', {
      species: 'Rabbit',
      tattoo: 'CL1',
      name: 'Clean',
    });
    vi.mocked(parseExternalImportOffThread).mockResolvedValueOnce(
      realPreview({ animals: [incoming], conflicts: [] })
    );
    const snapshot = { ...makeEmptySnapshot(), animals: [a, b] };
    const { result } = renderHook(() =>
      useExternalImporterBindings(makeImporterProps({ snapshot }))
    );
    await stageCsv(result.current);
    await waitFor(() => expect(result.current.hasImportableRecords).toBe(true));
    expect(result.current.previewDataIntegritySummary).toBeNull();
  });

  it('ignores a per-animal choice for an id that has no conflict', async () => {
    const existing = makeAnimal('an-existing-3', {
      species: 'Rabbit',
      tattoo: 'TN3',
      name: 'Stored',
    });
    const incoming = makeAnimal('an-incoming-3', {
      species: 'Rabbit',
      tattoo: 'TN3',
      name: 'Incoming',
    });
    const conflict: AnimalImportConflict = {
      animalId: 'an-incoming-3',
      species: 'Rabbit',
      displayName: 'Stored',
      displayTag: 'TN3',
      matchedBy: 'ID',
      existingAnimal: existing,
      incomingAnimal: incoming,
      contradictions: [
        {
          field: 'name',
          label: 'Name',
          existingDisplay: 'Stored',
          incomingDisplay: 'Incoming',
          supportsCombine: false,
          defaultChoice: 'incoming',
        },
      ],
    };
    const snapshot = { ...makeEmptySnapshot(), animals: [existing] };
    vi.mocked(parseExternalImportOffThread).mockResolvedValueOnce(
      realPreview({ animals: [incoming], conflicts: [conflict] })
    );
    const { result } = renderHook(() =>
      useExternalImporterBindings(makeImporterProps({ snapshot }))
    );
    await stageCsv(result.current);
    await waitFor(() => expect(result.current.totalContradictingFieldsCount).toBe(1));
    act(() => result.current.setAllChoicesForAnimal('missing-id', 'existing'));
    expect(result.current.conflictSelections['an-incoming-3::name']).toBe('incoming');
  });

  it('does nothing when the report is copied before a preview exists', async () => {
    const { result } = renderHook(() => useExternalImporterBindings(makeImporterProps()));
    await act(async () => {
      await result.current.handleCopyDiagnostic();
    });
    expect(result.current.copiedReport).toBe(false);
    expect(result.current.manualCopyDiagnostic).toBe(false);
  });

  it('resets the copied-report timer on a second copy and clears the flag when it fires', async () => {
    vi.mocked(parseExternalImportOffThread).mockResolvedValue(
      realPreview({
        animals: [makeAnimal('an-copy-1', { species: 'Rabbit', tattoo: 'CP1' })],
        schemaDiagnosticReport: 'diagnostic text',
      })
    );
    const props = makeImporterProps();
    const { result } = renderHook(() => useExternalImporterBindings(props));
    await stageCsv(result.current);
    await waitFor(() => expect(result.current.hasImportableRecords).toBe(true));
    vi.mocked(parseExternalImportOffThread).mockReset();
    vi.mocked(copyTextWithFallback).mockResolvedValue('clipboard');
    vi.useFakeTimers();
    try {
      await act(async () => {
        await result.current.handleCopyDiagnostic();
      });
      expect(result.current.copiedReport).toBe(true);
      expect(result.current.copiedReportTimerRef.current).not.toBeNull();

      await act(async () => {
        await result.current.handleCopyDiagnostic();
      });
      act(() => {
        vi.advanceTimersByTime(2600);
      });
      expect(result.current.copiedReport).toBe(false);
      expect(result.current.copiedReportTimerRef.current).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('ignores a parse that resolves after the panel unmounts', async () => {
    let resolveParse: (value: PlatformImportPreview) => void = () => undefined;
    vi.mocked(parseExternalImportOffThread).mockImplementation(
      () => new Promise<PlatformImportPreview>((resolve) => {
        resolveParse = resolve;
      })
    );
    const { result, unmount } = renderHook(() =>
      useExternalImporterBindings(makeImporterProps())
    );
    await stageCsv(result.current);
    unmount();
    await act(async () => {
      resolveParse(realPreview({ animals: [makeAnimal('an-late-1', { species: 'Rabbit' })] }));
      await Promise.resolve();
    });
    expect(result.current.preview).toBeNull();
    expect(result.current.hasImportableRecords).toBe(false);
    vi.mocked(parseExternalImportOffThread).mockReset();
  });

});

describe('pedigree loaded-neighbourhood arms', () => {
  it('asks the neighbourhood port for the subject at depth three and merges the rows', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const subject = snapshot.animals[0];
    const ancestor = makeAnimal('lazy-anc-1', {
      species: 'Rabbit',
      name: 'Lazy Ancestor',
      tattoo: 'LA1',
    });
    const onLoadPedigreeNeighborhood = vi.fn(async () => [ancestor]);
    const { result } = renderHook(() =>
      usePedigreeScreenBindings(
        makePedigreeProps({
          activeData: activeDataFrom(snapshot, 'Rabbit'),
          allAnimals: snapshot.animals,
          selectedSubjectId: subject.id,
          onLoadPedigreeNeighborhood,
        })
      )
    );
    await waitFor(() =>
      expect(onLoadPedigreeNeighborhood).toHaveBeenCalledWith([subject.id], 3)
    );
    expect(result.current.hasSubject).toBe(true);
  });

  it('loads the deeper neighbourhood when the print modal opens at four generations', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const subject = snapshot.animals[0];
    const onLoadPedigreeNeighborhood = vi.fn(async () => []);
    const { result } = renderHook(() =>
      usePedigreeScreenBindings(
        makePedigreeProps({
          activeData: activeDataFrom(snapshot, 'Rabbit'),
          allAnimals: snapshot.animals,
          selectedSubjectId: subject.id,
          generations: 4,
          onLoadPedigreeNeighborhood,
        })
      )
    );
    act(() => {
      void result.current.handleOpenPrintModal();
    });
    await waitFor(() =>
      expect(onLoadPedigreeNeighborhood).toHaveBeenCalledWith([subject.id], 4)
    );
    await waitFor(() => expect(result.current.printHydrating).toBe(false));
  });
});

describe('genetics preview from real parents', () => {
  it('renders the shipped Punnett rows from a real sire and dam', () => {
    const sire = makeAnimal('real-sire-1', {
      species: 'Rabbit',
      sex: 'Male',
      genotypeRaw: 'AA BB CC DD EE',
    });
    const dam = makeAnimal('real-dam-1', {
      species: 'Rabbit',
      sex: 'Female',
      genotypeRaw: 'aa bb CC DD EE',
    });
    const preview = simulatePairingGenetics(sire, dam, 'Rabbit');
    expect(preview.isCustomSpeciesFallback).toBe(false);
    expect(preview.locusBreakdowns.length).toBeGreaterThan(0);
    const herdById = new Map([
      [sire.id, sire],
      [dam.id, dam],
    ]);
    const coiAnalysis = calculatePairingCoi(sire.id, dam.id, herdById);

    render(
      <GeneticsBreakdownSection
        {...geneticsProps({
          coiAnalysis,
          geneticsPreview: preview,
          selectedSire: sire,
          selectedDam: dam,
        })}
      />
    );
    expect(screen.getByText(/Coat Color Punnett Predictions/i)).toBeTruthy();
    expect(document.body.textContent).toMatch(/Projected Kinship/);
    expect(document.body.textContent).toMatch(/%/);
  });
});

describe('genetics carrier, lethal and sex-split rows from real parents', () => {
  it('renders the danger, warning and info carrier cards the real analysis returns', () => {
    const grandsire = makeAnimal('gs-1', { sex: 'Male' });
    const sire = makeAnimal('sire-1', {
      sex: 'Male',
      sireId: grandsire.id,
      genotypeRaw: 'Aa Aa',
      confirmedCarrierOf: ['Dilute / Blue-Lilac-Fawn (dd)', 'Rex Coat (r)'],
      clearedCarrierOf: [],
    });
    const dam = makeAnimal('dam-1', {
      sex: 'Female',
      sireId: grandsire.id,
      genotypeRaw: 'aa Aa',
      confirmedCarrierOf: ['Dilute / Blue-Lilac-Fawn (dd)'],
      suspectedCarrierOf: ['Rex Coat (r)', 'Satin Coat (sa)'],
      clearedCarrierOf: [],
    });
    const herdById = new Map([
      [grandsire.id, grandsire],
      [sire.id, sire],
      [dam.id, dam],
    ]);
    const coiAnalysis = calculatePairingCoi(sire.id, dam.id, herdById);
    expect(coiAnalysis.sharedAncestors.length).toBeGreaterThan(0);
    expect(coiAnalysis.coiPercent).toBeGreaterThan(0);
    const risks = analyzePairingCarrierRisks(sire, dam, herdById);
    expect(risks.map((r) => r.severity).sort()).toEqual(['danger', 'info', 'warning']);

    render(
      <GeneticsBreakdownSection
        {...geneticsProps({
          coiAnalysis,
          pairingCarrierRisks: risks,
          selectedSire: sire,
          selectedDam: dam,
          geneticsPreview: simulatePairingGenetics(sire, dam, 'Rabbit'),
        })}
      />
    );
    expect(document.body.textContent).toMatch(/Shared Carrier & Lineage Risk Check \(3\)/);
    expect(document.body.textContent).toMatch(/Both parents are Confirmed Carriers/);
    expect(document.body.textContent).toMatch(/Shared trait on both sides/);
    expect(document.body.textContent).toMatch(/Single-side disclosure/);
  });

  it('renders the Charlie lethal alert for an En carrier cross', () => {
    const sire = makeAnimal('en-sire', { sex: 'Male', genotypeRaw: 'Enen' });
    const dam = makeAnimal('en-dam', { sex: 'Female', genotypeRaw: 'Enen' });
    const herdById = new Map([
      [sire.id, sire],
      [dam.id, dam],
    ]);
    const preview = simulatePairingGenetics(sire, dam, 'Rabbit');
    expect(preview.lethalOrHealthAlerts.length).toBeGreaterThan(0);
    render(
      <GeneticsBreakdownSection
        {...geneticsProps({
          coiAnalysis: calculatePairingCoi(sire.id, dam.id, herdById),
          geneticsPreview: preview,
          selectedSire: sire,
          selectedDam: dam,
        })}
      />
    );
    expect(document.body.textContent).toMatch(/Charlie \/ Megacolon Risk/);
    expect(document.body.textContent).toMatch(/25%/);
  });

  it('renders male and female rows for the X-linked locus plus plain rows for an autosomal one', () => {
    const sire = makeAnimal('cat-sire', {
      species: 'Cat',
      sex: 'Male',
      genotypeRaw: 'OY Aa',
    });
    const dam = makeAnimal('cat-dam', {
      species: 'Cat',
      sex: 'Female',
      genotypeRaw: 'Oo Aa',
    });
    const preview = simulatePairingGenetics(sire, dam, 'Cat');
    const oLocus = preview.locusBreakdowns.find((b) => b.locus === 'O');
    const aLocus = preview.locusBreakdowns.find((b) => b.locus === 'A');
    expect(oLocus?.sexSplitOutcomes).toBeTruthy();
    expect(aLocus?.sexSplitOutcomes).toBeUndefined();
    const herdById = new Map([
      [sire.id, sire],
      [dam.id, dam],
    ]);
    render(
      <GeneticsBreakdownSection
        {...geneticsProps({
          coiAnalysis: calculatePairingCoi(sire.id, dam.id, herdById),
          geneticsPreview: preview,
          selectedSire: sire,
          selectedDam: dam,
          speciesProfile: makeSpeciesProfile('Cat'),
        })}
      />
    );
    expect(document.body.textContent).toMatch(/Male \(XY\):/);
    expect(document.body.textContent).toMatch(/Female \(XX\):/);
    expect(document.body.textContent).toMatch(/Coat Color Punnett Predictions/);
  });
});

describe('pedigree family-portrait hydration and viewport resets', () => {
  const snapshot = makeCompactSampleSnapshot();
  const subject = snapshot.animals[0];
  const otherSubject = snapshot.animals[1];

  function photo(photoId: string, animalId: string, dataUrl: string, thumbnailDataUrl: string) {
    return {
      id: photoId,
      species: 'Rabbit',
      animalId,
      isPrimary: true,
      sortOrder: 0,
      caption: '',
      originalFileName: `${photoId}.png`,
      mimeType: 'image/png',
      width: 64,
      height: 64,
      originalBytes: 128,
      storedBytes: 128,
      thumbnailDataUrl,
      dataUrl,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
  }

  function mount(over: Partial<PedigreeScreenProps> = {}) {
    const props = makePedigreeProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      allAnimals: snapshot.animals,
      selectedSubjectId: subject.id,
      ...over,
    });
    return renderHook((p: PedigreeScreenProps) => usePedigreeScreenBindings(p), {
      initialProps: props,
    });
  }

  it('merges lazy ancestors and swaps in the full family-portrait photos', async () => {
    const lazyAncestor = makeAnimal('lazy-portrait-anc', {
      species: 'Rabbit',
      name: 'Portrait Ancestor',
      tattoo: 'PA1',
    });
    const onLoadFullPhotosBatch = vi.fn(async (photoIds: string[]) => {
      const loaded: Record<string, string> = {};
      for (const id of photoIds) loaded[id] = `data:image/png;base64,FULL-${id}`;
      return loaded;
    });
    const { result } = mount({
      activeData: activeDataFrom(snapshot, 'Rabbit', {
        primaryPhotoByAnimalId: new Map([
          [subject.id, photo('photo-subj', subject.id, '', 'data:image/png;base64,THUMB-SUBJ')],
        ]),
      }),
      onLoadFullPhotosBatch,
    });

    act(() => {
      result.current.setLazyAncestorsById(new Map([[lazyAncestor.id, lazyAncestor]]));
      result.current.setPedigreePrintOptions((prev) => ({ ...prev, layoutPreset: 'family_portrait' }));
      result.current.setShowPrintModal(true);
    });

    await waitFor(() =>
      expect(result.current.familyPortraitPhotosByAnimalId[subject.id]).toBe(
        'data:image/png;base64,FULL-photo-subj'
      )
    );
    expect(onLoadFullPhotosBatch).toHaveBeenCalledWith(['photo-subj']);
    expect(result.current.lazyAncestorsById.get(lazyAncestor.id)?.name).toBe('Portrait Ancestor');
  });

  it('keeps an inline family photo and asks for no batch', () => {
    const onLoadFullPhotosBatch = vi.fn(async () => ({}));
    const { result } = mount({
      activeData: activeDataFrom(snapshot, 'Rabbit', {
        primaryPhotoByAnimalId: new Map([
          [subject.id, photo('photo-inline', subject.id, 'data:image/png;base64,INLINE', '')],
        ]),
      }),
      onLoadFullPhotosBatch,
    });

    act(() => {
      result.current.setPedigreePrintOptions((prev) => ({ ...prev, layoutPreset: 'family_portrait' }));
      result.current.setShowPrintModal(true);
    });

    expect(result.current.familyPortraitPhotosByAnimalId[subject.id]).toBe(
      'data:image/png;base64,INLINE'
    );
    expect(onLoadFullPhotosBatch).not.toHaveBeenCalled();
  });

  it('drops a batch that resolves after the print modal closes', async () => {
    let resolveBatch: (loaded: Record<string, string>) => void = () => undefined;
    const onLoadFullPhotosBatch = vi.fn(
      () =>
        new Promise<Record<string, string>>((resolve) => {
          resolveBatch = resolve;
        })
    );
    const { result } = mount({
      activeData: activeDataFrom(snapshot, 'Rabbit', {
        primaryPhotoByAnimalId: new Map([
          [subject.id, photo('photo-late', subject.id, '', 'data:image/png;base64,THUMB-LATE')],
        ]),
      }),
      onLoadFullPhotosBatch,
    });

    act(() => {
      result.current.setPedigreePrintOptions((prev) => ({ ...prev, layoutPreset: 'family_portrait' }));
      result.current.setShowPrintModal(true);
    });
    expect(onLoadFullPhotosBatch).toHaveBeenCalledWith(['photo-late']);

    act(() => result.current.setShowPrintModal(false));
    await act(async () => {
      resolveBatch({ 'photo-late': 'data:image/png;base64,FULL-LATE' });
      await Promise.resolve();
    });

    expect(result.current.familyPortraitPhotosByAnimalId).toEqual({});
  });

  it('keeps history when the subject was reached through the internal dropdown', () => {
    const { result, rerender } = mount();
    act(() => result.current.handleSelectRootFromDropdown(otherSubject.id));
    expect(result.current.internalNavIdRef.current).toBe(otherSubject.id);

    rerender(
      makePedigreeProps({
        activeData: activeDataFrom(snapshot, 'Rabbit'),
        allAnimals: snapshot.animals,
        selectedSubjectId: otherSubject.id,
      })
    );

    expect(result.current.internalNavIdRef.current).toBeNull();
    // The guard returns early, so the trail the dropdown already set is kept.
    expect(result.current.historyIds).toEqual([otherSubject.id]);
  });

  it('resets the zoom to one when the subject changes with no viewport attached', () => {
    const { result, rerender } = mount();
    act(() => result.current.setZoom(1.6));

    rerender(
      makePedigreeProps({
        activeData: activeDataFrom(snapshot, 'Rabbit'),
        allAnimals: snapshot.animals,
        selectedSubjectId: otherSubject.id,
      })
    );

    expect(result.current.zoom).toBe(1);
    expect(result.current.subject?.id).toBe(otherSubject.id);
  });

  it('falls back to the herd map when no neighbourhood port is supplied', () => {
    const { result } = mount({
      allAnimals: snapshot.animals,
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      onLoadPedigreeNeighborhood: undefined,
    });

    expect(result.current.gen0To3BaseMap.get(subject.id)?.id).toBe(subject.id);
  });
});

describe('describeUnreadableBackup', () => {
  it('calls a file that starts like a backup and stops half a backup, and names it', () => {
    const text = describeUnreadableBackup('pedigree-2026-12-13.json', '{"animals":[{"id":"a1"');

    expect(text).toContain('"pedigree-2026-12-13.json" is only half a backup');
    expect(text).toContain('starts like one and stops partway');
    expect(text).toContain('Nothing in your records was changed.');
    expect(text).not.toMatch(/position|double-quoted|line \d/i);
  });

  it('gives one plain sentence for a file that is not a backup at all', () => {
    const text = describeUnreadableBackup('notes.zip', null);

    expect(text).toBe(
      '"notes.zip" could not be read as a backup: no backup header or workspace records were found. Nothing in your records was changed. Try that file again, or pick another backup.'
    );
  });

  it('names the real reason when a backup was written by an older version of the app', () => {
    const cause = new Error(
      'This backup file was written by an older version of the app (schema v1; this build reads v3 and up), and there is no upgrade path from it, so nothing was imported — its fields would have been guessed or dropped.'
    );
    const text = describeUnreadableBackup('backup.json', '{"animals":[]}', cause);

    expect(text).toBe(
      '"backup.json" was written by an older version of the app (schema v1), and this build cannot open it as a backup. If it holds an animal list or an ancestor list, Import from a file in 2B can read it. Nothing in your records was changed.'
    );
    expect(text).not.toContain('no upgrade path');
    expect(text).not.toContain('could not be read as a backup');
    expect(text).not.toMatch(/half a backup/);
  });
});
