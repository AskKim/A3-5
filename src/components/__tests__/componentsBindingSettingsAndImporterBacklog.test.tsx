// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import 'fake-indexeddb/auto';
import { copyTextWithFallback, parseExternalImportOffThread, setupBindingTestHooks } from './componentsBindingBacklogResiduals.helper';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import type { AnimalImportConflict } from '../../domain/importers/conflictResolver';
import { makeImporterProps, makeSettingsProps, mountSettings } from './activeSpeciesDataFixture';
import { CalendarSection } from '../settings-sync/CalendarSection';
import { DEFAULT_CALENDAR_SYNC_SETTINGS } from '../../domain/models/settingsAndSpecies';
import { useSettingsSyncBindings } from '../settings-sync/useSettingsSyncBindings';
import type { SettingsAndSyncScreenProps } from '../settings-sync/settingsSyncTypes';
import { useExternalImporterBindings } from '../external-importer/useExternalImporterBindings';
import type { ExternalImporterPanelProps } from '../external-importer/externalImporterTypes';

setupBindingTestHooks();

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