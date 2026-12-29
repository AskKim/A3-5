// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Durable coverage for the panels lifted out of `HerdScreen.tsx`: the herd list card (rows, empty
 * state, per-row withdrawal and conflict notes), the full animal profile view and the overlay stack
 * (here: the animal editor opened from the screen).
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { Animal, CareLog, WorkspaceSnapshot } from '../../domain/models';
import { addDaysIso, todayDateIso } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

const TS = '2026-01-15T12:00:00.000Z';
const willow = makeAnimal('a-doe', {
  name: 'Willow', sex: 'Female', tattoo: 'A-9', breed: 'New Zealand', variety: 'Red',
  cageLocation: 'R-1', birthDateIso: '2025-03-01',
});
const cedar = makeAnimal('a-buck', {
  name: 'Cedar', sex: 'Male', tattoo: 'C-2', cageLocation: 'R-2', birthDateIso: '2024-06-01',
});

const logs: CareLog[] = [
  {
    id: 'log-vet', species: 'Rabbit', animalId: 'a-buck', dateIso: todayDateIso(),
    type: 'Health / Vet', title: 'Deworming', medicationName: 'Ivermectin', weightGrams: 1600,
    withdrawalDays: 10, withdrawalClearDateIso: addDaysIso(todayDateIso(), 10),
    showLegEarned: false, notes: '', createdAt: TS, updatedAt: TS,
  },
];

function renderHerd(selectedAnimalId: string | null = null, animals: Animal[] = [willow, cedar]) {
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings: makeSettings({ preferredUnit: 'grams' }),
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals,
    careLogs: logs,
  });
  const activeData: ActiveSpeciesData = activeDataFrom(snapshot, 'Rabbit');
  return render(
    <HerdScreen
      store={buildHerdStoreStub(snapshot, {
        selectedAnimalId,
        setSelectedAnimalId: vi.fn(),
        saveAnimal: vi.fn(),
        archiveAnimals: vi.fn(),
        deleteAnimalsBatch: vi.fn(),
        openGrowthCompareForAnimals: vi.fn(),
        deleteCareLog: vi.fn(),
        addCareLog: vi.fn(async () => true),
        deleteSpeciesTestingData: vi.fn(async () => undefined),
      })}
      snapshot={snapshot}
      activeData={activeData}
      onOpenPedigreeForAnimal={vi.fn()}
      onConsumeWithdrawalFocus={vi.fn()}
      onOpenBench={vi.fn()}
      onOpenHealthReference={vi.fn()}
    />
  );
}

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

describe('herd list card', () => {
  it('renders one row per animal with tattoo, cage and withdrawal note', () => {
    // Cage locations belong to the Cages module, which ships hidden; this row check keeps it on.
    setSandboxModuleOverride('cages', 'active');
    renderHerd();
    expect(screen.getByText('Willow')).toBeTruthy();
    expect(screen.getByText('Cedar')).toBeTruthy();
    expect(screen.getByText('A-9')).toBeTruthy();
    expect(screen.getByText(/R-2/)).toBeTruthy();
    expect(screen.getByText(/Withdrawal:/)).toBeTruthy();
  });

  it('names the row button with the ear number and the row details (screen-reader flow row 1)', () => {
    renderHerd();
    const row = screen.getByRole('button', { name: /^Open Willow/ });
    const name = row.getAttribute('aria-label') ?? '';
    expect(name).toContain('A-9');
    expect(name).toContain('Doe');
    expect(name).toContain('New Zealand');
    expect(name).toContain('Active');
  });

  it('keeps the herd list in the page scroll, with no height-capped nested scroll box', () => {
    const archived = makeAnimal('a-archived', {
      name: 'Autumn',
      sex: 'Female',
      status: 'Archived',
      archived: true,
    });
    renderHerd(null, [willow, cedar, archived]);
    for (const status of ['Active', 'Archived']) {
      fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: status } });
      const region = screen.getByRole('region', { name: 'Rabbit herd list' });
      expect(region.className).not.toMatch(/\bmax-h-/);
      expect(region.className).not.toMatch(/\boverflow-(?:x-|y-)?(?:auto|scroll)\b/);
    }
  });

  it('announces the filtered herd count only after typing pauses', async () => {
    const { container } = renderHerd();
    const input = screen.getByLabelText(
      'Search Rabbit by name, Ear Number, registration, GC number, breed, variety, notes'
    );
    const live = container.querySelector('[aria-live="polite"]')!;
    expect(live.textContent).toBe('');
    fireEvent.change(input, { target: { value: 'Willow' } });
    expect(live.textContent).toBe('');
    expect(container.textContent).toContain('1 animal');
    await waitFor(() => expect(live.textContent).toBe('1 animal'), { timeout: 1500 });
  });

  it('shows the taught empty state when nothing matches', () => {
    renderHerd();
    fireEvent.change(
      screen.getByLabelText('Search Rabbit by name, Ear Number, registration, GC number, breed, variety, notes'),
      {
      target: { value: 'zzz-no-such-animal' },
    });
    expect(screen.queryByText('Willow')).toBeNull();
    expect(screen.getByText(/No .*match/i)).toBeTruthy();
  });

  it('selects an animal from its row checkbox', () => {
    renderHerd();
    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    expect(screen.getByText(/1 Rabbit selected/)).toBeTruthy();
  });

  it('marks a deleted marker Deleted and a normal Archived animal Archived', () => {
    const deletedMarker = makeAnimal('a-deleted', {
      name: 'Freya',
      sex: 'Female',
      status: 'Archived',
      archived: true,
      deletedAtIso: TS,
    });
    const archivedAnimal = makeAnimal('a-archived', {
      name: 'Autumn',
      sex: 'Female',
      status: 'Archived',
      archived: true,
    });
    renderHerd(null, [deletedMarker, archivedAnimal]);
    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Archived' } });

    const freyaRow = screen.getByRole('button', { name: /^Open Freya,/ });
    expect(freyaRow.textContent).toContain('· Deleted');
    expect(freyaRow.textContent).not.toContain('Archived');
    const autumnRow = screen.getByRole('button', { name: /^Open Autumn,/ });
    expect(autumnRow.textContent).toContain('· Archived');
  });
});

describe('animal profile view', () => {
  it('renders the profile header, vital cards and care journal', () => {
    renderHerd('a-doe');
    expect(screen.getByRole('heading', { name: 'Willow' })).toBeTruthy();
    expect(screen.getByText(/Care Journal/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Log weight or care/ })).toBeTruthy();
  });

  it('opens the log form from the journal', () => {
    renderHerd('a-doe');
    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));
    expect(screen.getByLabelText('Entry date')).toBeTruthy();
  });
});

describe('herd overlays', () => {
  it('opens the animal editor over the screen', async () => {
    renderHerd();
    fireEvent.click(screen.getByRole('button', { name: /Add Rabbit/ }));
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy(), { timeout: 5_000 });
  });

  it('falls back to the herd list heading when the editor opener is gone', async () => {
    renderHerd();
    const addButton = screen.getByRole('button', { name: /Add Rabbit/ });
    addButton.focus();
    fireEvent.click(addButton);
    const dialog = await screen.findByRole('dialog', { name: /Add Rabbit/ }, { timeout: 5_000 });
    addButton.remove();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close modal' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Herd list' }))
    );
  });
});
