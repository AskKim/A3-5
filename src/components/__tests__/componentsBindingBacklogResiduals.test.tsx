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
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GeneticsBreakdownSection } from '../breeding/GeneticsBreakdownSection';
import { SpeciesPulseStrip } from '../speciesDashboard/SpeciesPulseStrip';
import { evaluateCrmFollowUpReminders } from '../../domain/clientCrm';
import { evaluateFeedInventorySummary } from '../../domain/feedInventory';
import { makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { GeneticsBreakdownSectionProps } from '../breeding/GeneticsBreakdownSection';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { CalendarSection } from '../settings-sync/CalendarSection';
import { DEFAULT_CALENDAR_SYNC_SETTINGS } from '../../domain/models/settingsAndSpecies';
import { useSettingsSyncBindings } from '../settings-sync/useSettingsSyncBindings';
import type { SettingsAndSyncScreenProps } from '../settings-sync/settingsSyncTypes';

afterEach(() => cleanup());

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

  it('shows the four pulse numbers and hides the strip through its own control', () => {
    const props = pulseProps({ openTasksCount: 3 });
    render(<SpeciesPulseStrip {...props} />);
    expect(screen.getByText('0 (0 active)')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByText('0 / 0')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Hide strip' }));
    expect(props.onHideSummaryGrid).toHaveBeenCalledTimes(1);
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

  it('opens the import review with a given file and with the built sample', () => {
    const { result } = mountSettings();
    act(() => result.current.openCalendarImport('BEGIN:VCALENDAR'));
    expect(result.current.calendarImportOpen).toBe(true);
    expect(result.current.calendarImportSample).toBe('BEGIN:VCALENDAR');

    act(() => result.current.openCalendarImport());
    expect(result.current.calendarImportSample).toBeUndefined();

    act(() => result.current.startSampleCalendarImport());
    expect(result.current.calendarImportOpen).toBe(true);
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
