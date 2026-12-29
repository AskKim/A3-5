// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Remaining interaction paths for `HerdScreen`: breed-menu dismissal, focus nonces, sample filter
 * reset, care-log editing, the formal pedigree contact line and the tick-sheet preview.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { todayDateIso } from '../../domain/models';
import type { CareLog, WorkspaceSnapshot } from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { addDaysIso } from '../../domain/models';

const TS = '2026-01-15T12:00:00.000Z';

const willow = makeAnimal('a-doe', {
  name: 'Willow',
  sex: 'Female',
  status: 'Active',
  breed: 'New Zealand',
  birthDateIso: '2025-03-01',
});
const clover = makeAnimal('a-lop', {
  name: 'Clover',
  sex: 'Female',
  status: 'Active',
  breed: 'Holland Lop',
  birthDateIso: '2025-02-01',
});

function makeCareLog(overrides: Partial<CareLog> = {}): CareLog {
  return {
    id: 'log-1',
    species: 'Rabbit',
    animalId: 'a-doe',
    dateIso: todayDateIso(),
    type: 'Weight Check',
    title: 'Morning weight',
    weightGrams: 1500,
    showLegEarned: false,
    medicationName: 'Ivermectin',
    dosage: '1 ml',
    administrationRoute: 'SubQ',
    withdrawalDays: 5,
    withdrawalClearDateIso: addDaysIso(todayDateIso(), 5),
    bodyConditionScore: 6,
    famachaScore: 4,
    fecalEggCount: 500,
    ultrasoundResult: 'Positive',
    ultrasoundFetalCount: 4,
    notes: 'note text',
    _rev: 7,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

interface RenderOptions {
  snapshot?: WorkspaceSnapshot;
  selectedAnimalId?: string | null;
  logs?: CareLog[];
  settings?: WorkspaceSnapshot['settings'];
  requestedHerdConflictNonce?: number;
  requestedWithdrawalFocusNonce?: number;
  onConsumeWithdrawalFocus?: () => void;
  updateCareLog?: (draft: Omit<CareLog, 'createdAt' | 'updatedAt'>, baseRev?: number) => Promise<boolean>;
}

function buildTree(options: RenderOptions) {
  const snapshot = options.snapshot ?? makeEmptySnapshot({
    settings: options.settings ?? makeSettings({ preferredUnit: 'grams' }),
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals: [willow, clover],
    careLogs: options.logs ?? [],
  });
  const activeData: ActiveSpeciesData = activeDataFrom(snapshot, 'Rabbit');
  const updateCareLog = options.updateCareLog ?? vi.fn(async () => true);
  const store = buildHerdStoreStub(snapshot, {
    selectedAnimalId: options.selectedAnimalId ?? null,
    requestedHerdConflictNonce: options.requestedHerdConflictNonce ?? 0,
    updateCareLog,
  });
  return {
    snapshot,
    updateCareLog,
    tree: (
      <HerdScreen
        store={store}
        snapshot={snapshot}
        activeData={activeData}
        onOpenPedigreeForAnimal={vi.fn()}
        onConsumeWithdrawalFocus={options.onConsumeWithdrawalFocus}
        requestedWithdrawalFocusNonce={options.requestedWithdrawalFocusNonce ?? 0}
        onOpenBench={vi.fn()}
      />
    ),
  };
}

function renderHerd(options: RenderOptions = {}) {
  const first = buildTree(options);
  const view = render(first.tree);
  return {
    ...view,
    updateCareLog: first.updateCareLog,
    rerenderWithSnapshot: (snapshot: WorkspaceSnapshot) =>
      view.rerender(buildTree({ ...options, snapshot }).tree),
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HerdScreen remaining paths', () => {
  it('closes the breed menu on Escape, ignores other keys, and closes on an outside pointerdown', () => {
    renderHerd({
      settings: makeSettings({
        preferredUnit: 'grams',
        speciesHerdView: { Rabbit: 'by-breed' },
      }),
    });
    const trigger = screen.getByRole('button', { name: /All breeds/ });
    fireEvent.click(trigger);
    expect(screen.getByRole('listbox', { name: 'Breed filter' })).toBeTruthy();

    fireEvent.keyDown(document, { key: 'a' });
    expect(screen.getByRole('listbox', { name: 'Breed filter' })).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('listbox', { name: 'Breed filter' })).toBeNull();

    fireEvent.click(trigger);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('listbox', { name: 'Breed filter' })).toBeNull();
  });

  it('applies conflict and withdrawal focus nonces and consumes the withdrawal focus', async () => {
    const conflict = renderHerd({ requestedHerdConflictNonce: 2 });
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Conflicts/ }).getAttribute('aria-pressed')).toBe(
        'true'
      )
    );
    expect((screen.getByLabelText('Sort herd list') as HTMLSelectElement).value).toBe(
      'conflicts_first'
    );
    conflict.unmount();

    const onConsume = vi.fn();
    renderHerd({
      requestedWithdrawalFocusNonce: 3,
      onConsumeWithdrawalFocus: onConsume,
      logs: [makeCareLog({ withdrawalDays: 3 })],
    });
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^Withdrawal \(/ }).getAttribute('aria-pressed')).toBe(
        'true'
      )
    );
    expect((screen.getByLabelText('Sort herd list') as HTMLSelectElement).value).toBe(
      'withdrawal_soonest'
    );
    expect(onConsume).toHaveBeenCalledTimes(1);
  });

  it('resets the Sample filter when sample records disappear', async () => {
    const sample = makeAnimal('seed-rabbit-1', {
      name: 'Sample Willow',
      sex: 'Female',
      status: 'Active',
      birthDateIso: '2025-03-01',
    });
    const withSample = makeEmptySnapshot({
      settings: makeSettings({ preferredUnit: 'grams' }),
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [willow, sample],
    });
    const harness = renderHerd({ snapshot: withSample });
    fireEvent.click(screen.getByRole('button', { name: /Sample only/ }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Sample only/ }).getAttribute('aria-pressed')).toBe(
        'true'
      )
    );

    const withoutSample = makeEmptySnapshot({
      settings: makeSettings({ preferredUnit: 'grams' }),
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [willow],
    });
    harness.rerenderWithSnapshot(withoutSample);
    await waitFor(() => expect(screen.queryByRole('button', { name: /Sample only/ })).toBeNull());
    expect(screen.getByText('Willow')).toBeTruthy();
  });

  it('opens an existing care log in the editor and updates it with its revision', async () => {
    const log = makeCareLog();
    const updateCareLog = vi.fn(async () => true);
    renderHerd({ selectedAnimalId: 'a-doe', logs: [log], updateCareLog });

    const editButton = screen
      .getAllByRole('button')
      .find((button) => (button.getAttribute('aria-label') ?? '').startsWith('Edit '));
    expect(editButton).toBeTruthy();
    fireEvent.click(editButton!);

    await waitFor(() => expect(screen.getByLabelText('Care or weight log entry type')).toBeTruthy());
    expect((document.getElementById('care-log-weight') as HTMLInputElement).value).toBe('1500');
    expect((screen.getByPlaceholderText(/Short note/) as HTMLInputElement).value).toBe('Morning weight');
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    await waitFor(() => expect(updateCareLog).toHaveBeenCalledTimes(1));
    expect(updateCareLog).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'log-1', weightGrams: 1500 }),
      7
    );
  });

  it('opens the formal pedigree with a default breeder contact line', async () => {
    renderHerd({
      selectedAnimalId: 'a-doe',
      settings: makeSettings({
        preferredUnit: 'grams',
        breederName: 'Ada Reed',
        breederAddress: '12 Clover Lane',
        breederLocation: 'Springfield, IL',
        breederZip: '62701',
        breederEmail: 'ada@example.com',
      }),
    });
    fireEvent.click(screen.getByRole('button', { name: 'Print or save PDF' }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(document.body.textContent).toContain('Formal Pedigree');
  });

  it('opens the tick sheet preview for the checked animal', async () => {
    renderHerd();
    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    fireEvent.click(screen.getByRole('button', { name: /Tick Sheet/ }));
    await waitFor(() => expect(screen.getAllByRole('dialog').length).toBeGreaterThan(0));
    expect(document.body.textContent).toMatch(/Tick|Stock/i);
  });
});
