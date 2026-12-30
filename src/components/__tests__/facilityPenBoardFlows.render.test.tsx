// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Facility board coverage: the filter chips and their counts, section grouping and the section
 * picker, the print-all and per-section print hand-offs, the auto-schedule maintenance toggle, the
 * feedlot rollup strip, unregistered labels and the unassigned-stock bar, the empty and no-match
 * states, the highlighted-pen scroll, the full-screen shell, and the board-level handlers behind
 * the pen cards (edit save, quick assign with its over-capacity confirmation, unassign, feed
 * adjustment, maintenance logging and delete).
 */

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useMemo, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildFacilityBoardModel } from '@askkim/cages/facilityBoard';
import type { Animal, CageLocation, WorkspaceTask } from '../../domain/models';
import { todayDateIso } from '../../domain/models';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { FacilityPenBoard } from '../FacilityPenBoard';

// Plain cards belong to the `cage-cards` framework module and QR cards to `qr-codes`; the board has
// to keep a print action whichever of the two is hidden, so each case drives one of the sets.
const { HIDDEN_MODULES, FORCED_MODULES } = vi.hoisted(() => ({
  HIDDEN_MODULES: new Set<string>(),
  FORCED_MODULES: new Set<string>(),
}));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      HIDDEN_MODULES.has(id)
        ? false
        : FORCED_MODULES.has(id) || actual.isModuleEnabled(config, id),
  };
});

const TS = '2026-01-15T12:00:00.000Z';
const TODAY = '2026-01-15';
const speciesProfile = makeSpeciesProfile('Rabbit');

function penCage(over: Partial<CageLocation> = {}): CageLocation {
  return {
    id: 'c1',
    species: 'Rabbit',
    label: 'R-1',
    section: 'Row A',
    capacity: 2,
    notes: '',
    unitType: 'hutch',
    createdAt: TS,
    updatedAt: TS,
    ...over,
  };
}

const cages: CageLocation[] = [
  penCage({
    id: 'c1',
    label: 'R-1',
    capacity: 1,
    feedLotName: '18% Show Pellet (Bin A)',
    feedStockRemaining: 4,
    feedStockUnit: 'lbs',
    feedLowThreshold: 10,
    maintenanceIntervalDays: 7,
    maintenanceTaskLabel: 'Sanitize tray & waterer',
    lastMaintenanceDateIso: '2025-01-01',
  }),
  penCage({ id: 'c2', label: 'R-2', capacity: 3, unitType: 'hutch' }),
  penCage({ id: 'c3', label: 'P-1', section: 'Pasture', capacity: 5, unitType: 'pasture' }),
];

const animals: Animal[] = [
  makeAnimal('a1', { name: 'Willow', sex: 'Female', cageLocation: 'R-1', tattoo: 'A-9' }),
  makeAnimal('a2', { name: 'Juniper', sex: 'Female', cageLocation: 'R-1', tattoo: 'A-10' }),
  makeAnimal('a3', { name: 'Maple', sex: 'Female', cageLocation: 'R-2' }),
  makeAnimal('a4', { name: 'Clover', sex: 'Female', cageLocation: '' }),
  makeAnimal('a5', { name: 'Sage', sex: 'Female', cageLocation: 'R-99' }),
];

const tasks: WorkspaceTask[] = [];
const boardModel = buildFacilityBoardModel({
  cages,
  animals,
  tasks,
  speciesName: 'Rabbit',
  todayIso: TODAY,
});

type BoardProps = Parameters<typeof FacilityPenBoard>[0];

function moduleOn(id: string, defaultOn = false): boolean {
  return !HIDDEN_MODULES.has(id) && (FORCED_MODULES.has(id) || defaultOn);
}

function boardProps(over: Partial<BoardProps> = {}): BoardProps {
  return {
    speciesProfile,
    cages,
    animals,
    assignableAnimals: animals,
    boardModel,
    onOpenAnimal: vi.fn(),
    onSaveCage: vi.fn(async () => true),
    onDeleteCage: vi.fn(),
    onAssignAnimalToCage: vi.fn(async () => true),
    onSaveTask: vi.fn(async () => true),
    onPrintCageCardsForAnimals: vi.fn(),
    feedBatches: [],
    feedEnabled: moduleOn('feed'),
    cageCardsEnabled: moduleOn('cage-cards'),
    qrCodesEnabled: moduleOn('qr-codes'),
    tasksEnabled: moduleOn('tasks', true),
    ...over,
  };
}

function renderBoard(over: Partial<BoardProps> = {}) {
  const props = boardProps(over);
  return { props, ...render(<FacilityPenBoard {...props} />) };
}

const text = () => document.body.textContent ?? '';

beforeEach(() => {
  // These cases exercise feed-lot links, Low Feed filtering and the feed ledger controls.
  FORCED_MODULES.add('feed');
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  HIDDEN_MODULES.clear();
  FORCED_MODULES.clear();
});

describe('FacilityPenBoard — filters and grouping', () => {
  it('hides the Low Feed filter, feed rollup and feed controls when feed is hidden', () => {
    HIDDEN_MODULES.add('feed');
    renderBoard();

    expect(screen.getByRole('button', { name: /All\s*\(3\)/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Low Feed/ })).toBeNull();
    expect(screen.queryByText(/Linked Feedlot Inventories/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Open Feed Ledger' })).toBeNull();
    expect(screen.queryByText('18% Show Pellet (Bin A)')).toBeNull();
    expect(screen.queryByLabelText('Increase feed stock for R-1')).toBeNull();
  });

  it('shows the five filter chips with their live counts and the section picker', () => {
    renderBoard();
    expect(screen.getByRole('button', { name: /All\s*\(3\)/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Over Cap\s*\(1\)/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Maint Due\s*\(1\)/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Low Feed\s*\(1\)/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Open Spots\s*\(1\)/ })).toBeTruthy();
    const picker = screen.getByLabelText('Filter by facility section') as HTMLSelectElement;
    expect(Array.from(picker.options).map((o) => o.textContent)).toEqual([
      'All Sections (2)',
      'Pasture (1)',
      'Row A (2)',
    ]);
  });

  it('narrows the board to the pens a filter matches and restores it from the reset action', () => {
    renderBoard();
    fireEvent.click(screen.getByRole('button', { name: /Over Cap\s*\(1\)/ }));
    expect(screen.getByText('R-1')).toBeTruthy();
    expect(screen.queryByText('R-2')).toBeNull();
    expect(screen.queryByText('Pasture')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Open Spots\s*\(1\)/ }));
    expect(screen.getByText('P-1')).toBeTruthy();
    expect(screen.queryByText('R-1')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Maint Due\s*\(1\)/ }));
    fireEvent.click(screen.getByRole('button', { name: /Low Feed\s*\(1\)/ }));
    fireEvent.click(screen.getByRole('button', { name: /Over Cap\s*\(1\)/ }));
    expect(screen.getByText('R-1')).toBeTruthy();
  });

  it('shows the no-match state and resets both the filter and the section', () => {
    renderBoard();
    const picker = screen.getByLabelText('Filter by facility section') as HTMLSelectElement;
    fireEvent.change(picker, { target: { value: 'pasture' } });
    expect(screen.getByText('P-1')).toBeTruthy();
    expect(screen.queryByText('R-1')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Over Cap\s*\(1\)/ }));
    expect(screen.getByText('No pens match the active board filter.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reset board filters' }));
    expect(screen.getByText('R-1')).toBeTruthy();
    expect(screen.getByText('P-1')).toBeTruthy();
  });

  it('prints every occupied animal from the board header and one section at a time', () => {
    FORCED_MODULES.add('qr-codes');
    const { props } = renderBoard();
    fireEvent.click(screen.getByRole('button', { name: /Print All QR Cards/ }));
    expect(props.onPrintCageCardsForAnimals).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ name: 'Willow' }),
        expect.objectContaining({ name: 'Juniper' }),
        expect.objectContaining({ name: 'Maple' }),
      ]),
      'Rabbit Facility'
    );

    const rowA = screen.getByRole('region', { name: 'Facility section Row A' });
    fireEvent.click(within(rowA).getByRole('button', { name: /Print Row QR Cards \(3\)/ }));
    expect(props.onPrintCageCardsForAnimals).toHaveBeenLastCalledWith(
      expect.arrayContaining([expect.objectContaining({ name: 'Maple' })]),
      'Row A'
    );
  });

  it('prints plain cage cards from the header, a row and a pen with qr-codes hidden', () => {
    FORCED_MODULES.add('cage-cards');
    HIDDEN_MODULES.add('qr-codes');
    const { props } = renderBoard();

    fireEvent.click(screen.getByRole('button', { name: /Print All Cage Cards/ }));
    expect(props.onPrintCageCardsForAnimals).toHaveBeenCalledWith(
      expect.arrayContaining([expect.objectContaining({ name: 'Willow' })]),
      'Rabbit Facility',
      { qr: false }
    );

    const rowA = screen.getByRole('region', { name: 'Facility section Row A' });
    fireEvent.click(within(rowA).getByRole('button', { name: /Print Row Cards \(3\)/ }));
    expect(props.onPrintCageCardsForAnimals).toHaveBeenLastCalledWith(
      expect.arrayContaining([expect.objectContaining({ name: 'Maple' })]),
      'Row A',
      { qr: false }
    );

    fireEvent.click(screen.getByRole('button', { name: 'Print cage cards for R-1' }));
    expect(props.onPrintCageCardsForAnimals).toHaveBeenLastCalledWith(
      expect.arrayContaining([expect.objectContaining({ name: 'Willow' })]),
      'R-1',
      { qr: false }
    );

    expect(screen.queryByRole('button', { name: /Print All QR Cards/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Print Row QR Cards/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Print QR cage cards for R-1' })).toBeNull();
  });

  it('drops the plain card buttons with cage-cards and keeps the QR ones', () => {
    FORCED_MODULES.add('qr-codes');
    renderBoard();
    expect(screen.queryByRole('button', { name: /Print All Cage Cards/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Print Row Cards/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Print cage cards for R-1' })).toBeNull();
    expect(screen.getByRole('button', { name: /Print All QR Cards/ })).toBeTruthy();
  });

  it('renders the section header occupancy and its maintenance/over-cap flags', () => {
    renderBoard();
    const rowA = screen.getByRole('region', { name: 'Facility section Row A' });
    expect(rowA.textContent).toContain('2/2 occupied · 3/4 head');
    expect(rowA.textContent).toContain('1 over cap');
    expect(rowA.textContent).toContain('1 maint due');
  });

  it('says so when the facility has no pens at all', () => {
    const emptyModel = buildFacilityBoardModel({
      cages: [],
      animals: [],
      tasks: [],
      speciesName: 'Rabbit',
      todayIso: TODAY,
    });
    renderBoard({ cages: [], animals: [], assignableAnimals: [], boardModel: emptyModel });
    expect(text()).toContain('No cages, hutches, or pastures added yet.');
    expect(screen.queryByLabelText('Filter by facility section')).toBeNull();
  });
});

describe('FacilityPenBoard — rollups and queues', () => {
  it('rolls up the linked feedlot with its low-stock warning and opens the ledger', () => {
    const onOpenFeedLedger = vi.fn();
    renderBoard({ onOpenFeedLedger });
    expect(screen.getByText('Linked Feedlot Inventories (1)')).toBeTruthy();
    expect(screen.getAllByText('18% Show Pellet (Bin A)').length).toBeGreaterThan(1);
    expect(screen.getByText('LOW (1)')).toBeTruthy();
    expect(screen.getByText('1 pen · 2 head · 4 lbs')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Open Feed Ledger' }));
    expect(onOpenFeedLedger).toHaveBeenCalledTimes(1);
  });

  it('registers an unregistered pen label from the animals carrying it', async () => {
    const { props } = renderBoard();
    expect(screen.getByText('Unregistered pen labels on animals:')).toBeTruthy();
    expect(screen.getByText(/active rabbit record has no cage\/pen assigned yet/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /R-99\s*\(1\)/ }));
    await waitFor(() =>
      expect(props.onSaveCage).toHaveBeenCalledWith({
        species: 'Rabbit',
        label: 'R-99',
        section: '',
        capacity: 1,
        notes: '',
      })
    );
  });
});

describe('FacilityPenBoard — maintenance scheduling', () => {
  it('schedules the next maintenance task when the toggle is on', async () => {
    const { props } = renderBoard();
    expect(
      screen.getByLabelText(/automatically schedule the next reminder in Master Task List/)
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Log Done/ }));
    await waitFor(() => expect(props.onSaveCage).toHaveBeenCalled());
    expect(props.onSaveCage).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'c1', lastMaintenanceDateIso: todayDateIso() })
    );
    await waitFor(() => expect(props.onSaveTask).toHaveBeenCalledTimes(1));
    expect(props.onSaveTask).toHaveBeenCalledWith(
      expect.objectContaining({ title: '[R-1] Sanitize tray & waterer', category: 'Care' })
    );
  });

  it('adds no second maintenance task when Log Done is pressed again on the same pen', async () => {
    const onSaveCageSpy = vi.fn(async () => true);
    const onSaveTaskSpy = vi.fn(
      async (_draft: Omit<WorkspaceTask, 'id' | 'createdAt' | 'updatedAt'>) => true
    );
    function Harness() {
      const [tasks, setTasks] = useState<WorkspaceTask[]>([]);
      const [expanded, setExpanded] = useState(false);
      const model = useMemo(
        () =>
          buildFacilityBoardModel({
            cages,
            animals,
            tasks,
            speciesName: 'Rabbit',
            todayIso: todayDateIso(),
          }),
        [tasks]
      );
      const saveTask = vi.fn(
        async (draft: Omit<WorkspaceTask, 'id' | 'createdAt' | 'updatedAt'>) => {
          onSaveTaskSpy(draft);
          setTasks((prev) => [
            ...prev,
            {
              ...draft,
              id: `task-${prev.length + 1}`,
              _rev: 1,
              createdAt: TS,
              updatedAt: TS,
            },
          ]);
          return true;
        }
      );
      const props = boardProps({
        boardModel: model,
        onSaveCage: onSaveCageSpy,
        onSaveTask: saveTask,
        fullScreen: expanded,
        onCloseFullScreen: () => setExpanded(false),
      });
      return (
        <div>
          <button type="button" onClick={() => setExpanded(true)}>
            Open expanded test board
          </button>
          <FacilityPenBoard {...props} />
        </div>
      );
    }

    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: /Log Done/ }));
    await waitFor(() => expect(onSaveTaskSpy).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByText(/1 open task:/)).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'Open expanded test board' }));
    const dialog = screen.getByRole('dialog', {
      name: 'Rabbit Facility Pen & Hutch-Row Board',
    });
    fireEvent.click(within(dialog).getByRole('button', { name: /Log Done/ }));
    await waitFor(() => expect(onSaveCageSpy).toHaveBeenCalledTimes(2));
    await act(async () => {});

    expect(onSaveTaskSpy).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/2 open tasks:/)).toBeNull();
  });

  it('logs maintenance without scheduling when the toggle is switched off', async () => {
    const { props } = renderBoard();
    const toggle = screen.getByLabelText(
      /automatically schedule the next reminder in Master Task List/
    ) as HTMLInputElement;
    expect(toggle.checked).toBe(true);
    fireEvent.click(toggle);
    expect(toggle.checked).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /Log Done/ }));
    await waitFor(() => expect(props.onSaveCage).toHaveBeenCalled());
    expect(props.onSaveTask).not.toHaveBeenCalled();
  });
});

describe('FacilityPenBoard — pen actions through the board', () => {
  it('saves an edited pen with its parsed feed and maintenance values', async () => {
    const { props } = renderBoard();
    fireEvent.click(screen.getByLabelText('Edit R-1 pen details'));
    const labelInput = screen.getByDisplayValue('R-1');
    fireEvent.change(labelInput, { target: { value: 'R-1A' } });
    fireEvent.change(screen.getByDisplayValue('18% Show Pellet (Bin A)'), {
      target: { value: '18% Show Pellet' },
    });
    fireEvent.change(screen.getByDisplayValue('4'), { target: { value: '12.5' } });
    fireEvent.click(screen.getByText('Save Pen'));
    await waitFor(() =>
      expect(props.onSaveCage).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'c1',
          label: 'R-1A',
          capacity: 1,
          feedLotName: '18% Show Pellet',
          feedStockRemaining: 12.5,
          feedStockUnit: 'lbs',
          feedLowThreshold: 10,
          maintenanceIntervalDays: 7,
        })
      )
    );
  });

  it('assigns an animal straight away when the pen has room', async () => {
    const { props } = renderBoard();
    const picker = screen.getByLabelText('Assign animal to R-2') as HTMLSelectElement;
    fireEvent.change(picker, { target: { value: 'a4' } });
    await waitFor(() =>
      expect(props.onAssignAnimalToCage).toHaveBeenCalledWith('a4', 'R-2')
    );
  });

  it('asks before moving an animal into a pen that is over capacity', async () => {
    const { props } = renderBoard();
    const picker = screen.getByLabelText('Assign animal to R-1') as HTMLSelectElement;
    fireEvent.change(picker, { target: { value: 'a4' } });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('capacity');
    expect(props.onAssignAnimalToCage).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Assign Anyway'));
    await waitFor(() =>
      expect(props.onAssignAnimalToCage).toHaveBeenCalledWith('a4', 'R-1')
    );
  });

  it('unassigns an occupant and adjusts feed stock by one', async () => {
    const { props } = renderBoard();
    fireEvent.click(screen.getByLabelText('Remove Willow from R-1'));
    await waitFor(() =>
      expect(props.onAssignAnimalToCage).toHaveBeenCalledWith('a1', '')
    );
    fireEvent.click(screen.getByLabelText('Increase feed stock for R-1'));
    await waitFor(() =>
      expect(props.onSaveCage).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'c1', feedStockRemaining: 5 })
      )
    );
  });

  it('deletes a pen from its card', () => {
    const { props } = renderBoard();
    fireEvent.click(screen.getByLabelText('Remove location R-1'));
    expect(props.onDeleteCage).toHaveBeenCalledWith('c1');
  });
});

describe('FacilityPenBoard — highlight and full screen', () => {
  it('scrolls a highlighted pen into view once', () => {
    const scrollSpy = vi.fn();
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      value: scrollSpy,
      configurable: true,
      writable: true,
    });
    renderBoard({ highlightedCageId: 'c2' });
    expect(scrollSpy).toHaveBeenCalledTimes(1);
  });

  it('wraps the board in the full-screen shell with a titled close action', () => {
    const onCloseFullScreen = vi.fn();
    renderBoard({ fullScreen: true, onCloseFullScreen });
    expect(screen.getByText('Rabbit Facility Pen & Hutch-Row Board')).toBeTruthy();
    expect(text()).toContain('3 pens across 2 sections');
    expect(text()).toContain('3/9 total occupancy');
    fireEvent.click(screen.getByLabelText('Close full-screen facility board'));
    expect(onCloseFullScreen).toHaveBeenCalledTimes(1);
  });
});
