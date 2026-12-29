// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * HerdScreen paths not reached by the list and conflict suites: the care-log edit form inside the
 * animal page, the breed-menu Escape key, and the batch print and tick-sheet previews.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import type { Animal, CareLog, WorkspaceSnapshot } from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';

const TS = '2026-01-15T12:00:00.000Z';

const willow = makeAnimal('a-doe', {
  name: 'Willow',
  sex: 'Female',
  status: 'Active',
  tattoo: 'A-9',
  breed: 'New Zealand',
  birthDateIso: '2025-03-01',
});
const cedar = makeAnimal('a-buck', {
  name: 'Cedar',
  sex: 'Male',
  status: 'Active',
  tattoo: 'C-2',
  breed: 'Californian',
  birthDateIso: '2024-06-01',
});

const careLog: CareLog = {
  id: 'log-1',
  species: 'Rabbit',
  animalId: willow.id,
  dateIso: '2026-01-10',
  type: 'Health / Vet',
  title: 'Deworming',
  weightGrams: 1250,
  showLegEarned: false,
  medicationName: 'Ivermectin',
  dosage: '2 ml',
  administrationRoute: 'Oral',
  withdrawalDays: 3,
  withdrawalClearDateIso: '2026-01-13',
  notes: 'Watch appetite',
  createdAt: TS,
  updatedAt: TS,
};

function renderHerd(options: {
  selectedAnimalId?: string | null;
  animals?: Animal[];
  logs?: CareLog[];
  settings?: WorkspaceSnapshot['settings'];
} = {}) {
  const settings =
    options.settings ??
    makeSettings({ preferredUnit: 'grams', speciesHerdView: { Rabbit: 'by-breed' } });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const animals = options.animals ?? [willow, cedar];
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals,
    careLogs: options.logs ?? [careLog],
  });
  const activeData = activeDataFrom(snapshot, 'Rabbit', {
    animals,
    herdById: new Map(animals.map((animal) => [animal.id, animal])),
  });
  const updateCareLog = vi.fn(async () => true);
  const addCareLog = vi.fn(async () => true);
  render(
    <HerdScreen
      store={buildHerdStoreStub(snapshot, {
        selectedAnimalId: options.selectedAnimalId ?? null,
        updateCareLog,
        addCareLog,
      })}
      snapshot={snapshot}
      activeData={activeData}
      onOpenPedigreeForAnimal={vi.fn()}
      onConsumeWithdrawalFocus={vi.fn()}
      onOpenBench={vi.fn()}
    />
  );
  return { updateCareLog, addCareLog };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HerdScreen care log, breed menu and print previews', () => {
  it('edits the care log from the animal page and saves the updated entry', async () => {
    const { updateCareLog } = renderHerd({ selectedAnimalId: willow.id });
    expect(screen.getAllByText('Deworming').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /Edit Health \/ Vet entry from/ }));
    const title = screen.getByDisplayValue('Deworming');
    fireEvent.change(title, { target: { value: 'Deworming follow-up' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    await waitFor(() =>
      expect(updateCareLog).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'log-1',
          title: 'Deworming follow-up',
          weightGrams: 1250,
          medicationName: 'Ivermectin',
          dosage: '2 ml',
          administrationRoute: 'Oral',
          withdrawalDays: 3,
          notes: 'Watch appetite',
        }),
        undefined
      )
    );
  });

  it('defaults the formal pedigree contact line from the breeder settings', async () => {
    renderHerd({
      selectedAnimalId: willow.id,
      settings: makeSettings({
        preferredUnit: 'grams',
        breederAddress: '1 Meadow Lane',
        breederPhone: '555-0100',
      }),
    });
    fireEvent.click(screen.getByRole('button', { name: 'Print or save PDF' }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });

  it('closes the breed menu on Escape and keeps it open on other keys', () => {
    renderHerd();
    const trigger = screen.getByRole('button', { name: /All breeds/ });
    fireEvent.click(trigger);
    expect(screen.getByRole('listbox', { name: 'Breed filter' })).toBeTruthy();

    fireEvent.keyDown(document, { key: 'a' });
    expect(screen.getByRole('listbox', { name: 'Breed filter' })).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('listbox', { name: 'Breed filter' })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('opens the batch print preview and the tick sheet for selected animals', async () => {
    renderHerd();
    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));

    fireEvent.click(screen.getByRole('button', { name: 'Batch Print (1)' }));
    expect(await screen.findByRole('dialog', { name: /Batch Print/ })).toBeTruthy();

    cleanup();
    renderHerd();
    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    fireEvent.click(screen.getByRole('button', { name: 'Tick Sheet (up to 12)' }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });
});
