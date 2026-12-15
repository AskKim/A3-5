// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Pen card coverage: the card's own output (label, unit type, capacity ratio, occupants, feed strip,
 * maintenance strip, linked task line) and the wiring of its extracted children — the inline editor's
 * field changes and save, the assign menu's optgroups and over-capacity confirmation, printing a pen's
 * QR cards, and removing an occupant.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildFacilityBoardModel } from '../../domain/facilityBoard';
import type { Animal, CageLocation, WorkspaceTask } from '../../domain/models';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

import type { CageAssignmentCapacityWarning } from '../../domain/alerts';
import { FacilityPenCard } from '../facility/FacilityPenCard';
import { buildEditDraftFromCage } from '../facility/FacilityPenEditDraft';
import type { PendingCageAssignConfirm } from '../facility/FacilityPenAssignment';

// QR-card printing belongs to the `qr-codes` content module; this suite hides it once to prove the
// pen card loses the button without losing the card itself.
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
    feedLotName: '18% Show Pellet (Bin A)',
    feedStockRemaining: 4,
    feedStockUnit: 'lbs',
    feedLowThreshold: 10,
    dailyRationNote: '6 oz/day',
    maintenanceIntervalDays: 7,
    maintenanceTaskLabel: 'Sanitize tray & waterer',
    lastMaintenanceDateIso: '2025-01-01',
    createdAt: TS,
    updatedAt: TS,
    ...over,
  };
}

const cages: CageLocation[] = [penCage(), penCage({ id: 'c2', label: 'R-2', capacity: 3, feedLotName: '', maintenanceIntervalDays: undefined, maintenanceTaskLabel: '', feedLowThreshold: undefined, feedStockRemaining: undefined })];
const animals: Animal[] = [
  makeAnimal('a1', { name: 'Willow', sex: 'Female', cageLocation: 'R-1', tattoo: 'A-9' }),
  makeAnimal('a2', { name: 'Juniper', sex: 'Female', cageLocation: 'R-1', tattoo: 'A-10' }),
  makeAnimal('a3', { name: 'Maple', sex: 'Female', cageLocation: 'R-2' }),
  makeAnimal('a4', { name: 'Clover', sex: 'Female', cageLocation: '' }),
];
const tasks: WorkspaceTask[] = [
  {
    id: 't1',
    species: 'Rabbit',
    title: 'Weigh Willow',
    category: 'Care',
    priority: 'Normal',
    dueDateIso: '2026-01-20',
    linkedAnimalId: 'a1',
    linkedAnimalName: 'Willow',
    linkedBreedingId: '',
    completed: false,
    createdAt: TS,
    updatedAt: TS,
  },
];

const boardModel = buildFacilityBoardModel({
  cages,
  animals,
  tasks,
  speciesName: 'Rabbit',
  todayIso: '2026-01-15',
});

const warning: CageAssignmentCapacityWarning = {
  cage: penCage(),
  capacity: 2,
  currentOccupantCount: 2,
  projectedOccupantCount: 3,
  overBy: 1,
  wouldExceed: true,
  alreadyInTargetCage: false,
  alreadyOverCapacity: false,
  headline: 'Pen R-1 is at capacity',
  detail: 'Moving Clover here makes 3 animals for 2 spaces.',
};

const pendingConfirm: PendingCageAssignConfirm = {
  cageId: 'c1',
  cageLabel: 'R-1',
  animalId: 'a4',
  animalName: 'Clover',
  warning,
};

type CardProps = Parameters<typeof FacilityPenCard>[0];

function cardProps(over: Partial<CardProps> = {}): CardProps {
  const pen = boardModel.byCageId.get('c1');
  if (!pen) throw new Error('fixture pen missing');
  return {
    pen,
    highlightedCageId: null,
    onClearHighlightedCage: vi.fn(),
    editingCageId: null,
    setEditingCageId: vi.fn(),
    editDraft: null,
    setEditDraft: vi.fn(),
    pendingCageAssignConfirm: null,
    setPendingCageAssignConfirm: vi.fn(),
    assignableAnimals: animals,
    feedBatches: [],
    speciesProfile,
    actionLock: {
      lockedKeys: [],
      hasAnyLocked: false,
      isKeyLocked: () => false,
      runKeyLocked: async <T,>(_key: string, fn: () => Promise<T> | T) => ({
        skipped: false,
        value: await fn(),
      }),
    },
    onOpenAnimal: vi.fn(),
    onPrintCageCardsForAnimals: vi.fn(),
    onDeleteCage: vi.fn(),
    onAssignAnimalToCage: vi.fn(async () => true),
    handleUnassign: vi.fn(async () => undefined),
    handleLogMaintenanceDone: vi.fn(async () => undefined),
    handleAdjustFeedStock: vi.fn(async () => undefined),
    handleQuickAssign: vi.fn(async () => undefined),
    handleConfirmOverCapacityAssign: vi.fn(async () => undefined),
    handleSaveEditedCage: vi.fn(async () => undefined),
    ...over,
  };
}

function renderCard(over: Partial<CardProps> = {}) {
  const props = cardProps(over);
  return { props, ...render(<FacilityPenCard {...props} />) };
}

beforeEach(() => {
  FORCED_MODULES.add('feed');
});

afterEach(() => {
  cleanup();
  HIDDEN_MODULES.clear();
  FORCED_MODULES.clear();
});

describe('FacilityPenCard', () => {
  it('renders the pen label, unit type, capacity, occupants, feed and maintenance strips', () => {
    renderCard();
    expect(screen.getByText('R-1')).toBeTruthy();
    expect(screen.getByText('Hutch')).toBeTruthy();
    expect(screen.getByText(/2\s*\/\s*2/)).toBeTruthy();
    expect(screen.getByText('Willow')).toBeTruthy();
    expect(screen.getByText('(A-9)')).toBeTruthy();
    expect(screen.getByText('Low stock')).toBeTruthy();
    expect(screen.getByText(/4 lbs/)).toBeTruthy();
    expect(screen.getByText('Sanitize tray & waterer')).toBeTruthy();
    expect(screen.getByText(/1 open task/)).toBeTruthy();
    expect(screen.getByText('Weigh Willow')).toBeTruthy();
  });

  it('hides the feed strip and stock controls when feed is hidden', () => {
    HIDDEN_MODULES.add('feed');
    renderCard();

    expect(screen.getByText('R-1')).toBeTruthy();
    expect(screen.getByText('Sanitize tray & waterer')).toBeTruthy();
    expect(screen.queryByText('18% Show Pellet (Bin A)')).toBeNull();
    expect(screen.queryByText('Low stock')).toBeNull();
    expect(screen.queryByLabelText('Increase feed stock for R-1')).toBeNull();
  });

  it('prints a pen card and opens the animal from its occupant chip', () => {
    FORCED_MODULES.add('qr-codes');
    const { props } = renderCard();
    fireEvent.click(screen.getByLabelText('Print QR cage cards for R-1'));
    expect(props.onPrintCageCardsForAnimals).toHaveBeenCalledWith(
      expect.arrayContaining([expect.objectContaining({ name: 'Willow' })]),
      'R-1 (2)'
    );
    fireEvent.click(screen.getByText('Willow'));
    expect(props.onOpenAnimal).toHaveBeenCalledWith('a1');
  });

  it('keeps the pen card but takes the QR print button away with qr-codes', () => {
    HIDDEN_MODULES.add('qr-codes');
    renderCard();
    expect(screen.getByText('R-1')).toBeTruthy();
    expect(screen.queryByLabelText('Print QR cage cards for R-1')).toBeNull();
  });

  it('drops the task line while tasks is hidden, keeping the pen card and cage assign control', () => {
    HIDDEN_MODULES.add('tasks');
    renderCard();
    expect(screen.getByText('R-1')).toBeTruthy();
    expect(screen.queryByText(/open task/)).toBeNull();
    expect(screen.queryByText('Weigh Willow')).toBeNull();
    // Assigning an animal to a cage belongs to the cages surface, not to tasks.
    expect(screen.getByLabelText('Assign animal to R-1')).toBeTruthy();
  });

  it('prints a plain card from the cage-cards button while qr-codes is hidden', () => {
    FORCED_MODULES.add('cage-cards');
    HIDDEN_MODULES.add('qr-codes');
    const { props } = renderCard();
    fireEvent.click(screen.getByLabelText('Print cage cards for R-1'));
    expect(props.onPrintCageCardsForAnimals).toHaveBeenCalledWith(
      expect.arrayContaining([expect.objectContaining({ name: 'Willow' })]),
      'R-1 (2)',
      { qr: false }
    );
    expect(screen.queryByLabelText('Print QR cage cards for R-1')).toBeNull();
  });

  it('keeps the pen card but takes the plain print button away with cage-cards', () => {
    FORCED_MODULES.add('qr-codes');
    HIDDEN_MODULES.add('cage-cards');
    renderCard();
    expect(screen.getByText('R-1')).toBeTruthy();
    expect(screen.queryByLabelText('Print cage cards for R-1')).toBeNull();
    expect(screen.getByLabelText('Print QR cage cards for R-1')).toBeTruthy();
  });

  it('removes an occupant through the chip button', () => {
    const { props } = renderCard();
    fireEvent.click(screen.getByLabelText('Remove Willow from R-1'));
    expect(props.handleUnassign).toHaveBeenCalledWith('c1', 'a1');
  });

  it('opens the edit draft and reports its saves', () => {
    const draft = buildEditDraftFromCage(penCage());
    const { props } = renderCard({ editingCageId: 'c1', editDraft: draft });
    expect(screen.getByDisplayValue('R-1')).toBeTruthy();
    expect(screen.getByDisplayValue('2')).toBeTruthy();
    fireEvent.change(screen.getByDisplayValue('R-1'), { target: { value: 'R-1A' } });
    expect(props.setEditDraft).toHaveBeenCalledWith({ ...draft, label: 'R-1A' });
    fireEvent.click(screen.getByText('Save Pen'));
    expect(props.handleSaveEditedCage).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' }));
    fireEvent.click(screen.getByText('Cancel'));
    expect(props.setEditingCageId).toHaveBeenCalledWith(null);
    expect(props.setEditDraft).toHaveBeenCalledWith(null);
  });

  it('lists unassigned and other-pen candidates and reports a picked animal', () => {
    const { props } = renderCard();
    const picker = screen.getByLabelText('Assign animal to R-1') as HTMLSelectElement;
    const groups = Array.from(picker.querySelectorAll('optgroup')).map((g) => g.label);
    expect(groups).toEqual(['Unassigned', 'Move from another pen']);
    fireEvent.change(picker, { target: { value: 'a4' } });
    expect(props.handleQuickAssign).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' }), 'a4');
  });

  it('shows the over-capacity confirmation and wires both buttons', () => {
    const { props } = renderCard({ pendingCageAssignConfirm: pendingConfirm });
    expect(screen.getByRole('alert').textContent).toContain('Pen R-1 is at capacity');
    expect(screen.getByText('Moving Clover here makes 3 animals for 2 spaces.')).toBeTruthy();
    fireEvent.click(screen.getByText('Assign Anyway'));
    expect(props.handleConfirmOverCapacityAssign).toHaveBeenCalled();
    fireEvent.click(screen.getByText('Cancel'));
    expect(props.setPendingCageAssignConfirm).toHaveBeenCalledWith(null);
  });

  it('adjusts feed stock and logs maintenance done', () => {
    const { props } = renderCard();
    fireEvent.click(screen.getByLabelText('Increase feed stock for R-1'));
    expect(props.handleAdjustFeedStock).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' }), 1);
    fireEvent.click(screen.getByLabelText('Decrease feed stock for R-1'));
    expect(props.handleAdjustFeedStock).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' }), -1);
    fireEvent.click(screen.getByText('Log Done'));
    expect(props.handleLogMaintenanceDone).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' }));
  });
});
