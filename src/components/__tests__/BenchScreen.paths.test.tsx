// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Remaining BenchScreen paths: quick-add open/close/create, archive advance, pedigree and queue
 * scroll callbacks, unassigned toggle, auto-advance switch, active-row reset and focus refocus.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BenchScreen } from '../BenchScreen';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { CageLocation } from '../../domain/models';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

const TS = '2026-01-10T09:00:00.000Z';
const cage = (id: string, label: string, capacity = 1): CageLocation => ({
  id,
  species: 'Rabbit',
  label,
  section: 'Row A',
  capacity,
  notes: '',
  createdAt: TS,
  updatedAt: TS,
});

function renderBench(
  overrides: Partial<Parameters<typeof BenchScreen>[0]> = {},
  animals = [
    makeAnimal('a1', { name: 'Maple', cageLocation: 'R-1' }),
    makeAnimal('a2', { name: 'Juniper', cageLocation: 'R-2', status: 'Junior' }),
    makeAnimal('a3', { name: 'Willow', cageLocation: 'R-3' }),
  ],
  cages = [cage('c1', 'R-1'), cage('c2', 'R-2'), cage('c3', 'R-3')]
) {
  const snapshot = makeEmptySnapshot({
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals,
    cages,
    settings: makeSettings(),
  });
  const activeData = activeDataFrom(snapshot, 'Rabbit');
  const onCommitEntry = vi.fn(async (draft: { animalId: string }) => ({
    ok: true,
    animalId: draft.animalId,
    summary: ['Weight 2.2 kg'],
  }));
  const view = render(
    <BenchScreen
      activeData={activeData}
      settings={snapshot.settings}
      onCommitEntry={onCommitEntry}
      onOpenAnimal={vi.fn()}
      onBackToHub={vi.fn()}
      {...overrides}
    />
  );
  return { ...view, onCommitEntry, snapshot };
}

const nativeScrollIntoView = Object.getOwnPropertyDescriptor(
  Element.prototype,
  'scrollIntoView'
);

beforeEach(() => {
  setSandboxModuleOverride('cages', 'active');
  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    configurable: true,
    writable: true,
    value: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  if (nativeScrollIntoView) {
    Object.defineProperty(Element.prototype, 'scrollIntoView', nativeScrollIntoView);
  } else {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  }
  vi.restoreAllMocks();
});

describe('BenchScreen additional paths', () => {
  it('opens and closes quick add, then runs its created callback', async () => {
    const onQuickAddAnimal = vi.fn(async () => 'new-id');
    const onOpenAnimal = vi.fn();
    renderBench({ onQuickAddAnimal, onOpenAnimal }, [], []);
    fireEvent.click(screen.getByRole('button', { name: 'Add Rabbit' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close quick add animal' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Add Rabbit' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Clover' } });
    fireEvent.submit(screen.getByRole('button', { name: /Add & Open in Clipboard/ }).closest('form')!);
    await waitFor(() => expect(onQuickAddAnimal).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByText('No rabbit records yet')).toBeTruthy();
  });

  it('archives the active animal and advances to the next queued row', async () => {
    const onArchiveAnimal = vi.fn(async () => undefined);
    renderBench({ onArchiveAnimal });
    fireEvent.click(screen.getByRole('button', { name: /Move to Archived/ }));
    await screen.findByText(/Move Maple to Archived\? Saved records stay\./);
    fireEvent.click(screen.getByRole('button', { name: /Move to Archived/ }));
    await waitFor(() => expect(onArchiveAnimal).toHaveBeenCalledWith('a1'));
    await waitFor(() =>
      expect(screen.getByTestId('bench-working-on').textContent).toContain('Juniper')
    );
  });

  it('opens pedigree, scrolls the queue, toggles unassigned and auto-advance', async () => {
    const onOpenPedigree = vi.fn();
    renderBench(
      { onOpenPedigree },
      [
        makeAnimal('a1', { name: 'Maple', cageLocation: '' }),
        makeAnimal('a2', { name: 'Juniper', cageLocation: 'R-2' }),
      ],
      [cage('c2', 'R-2')]
    );
    const queueSection = screen.getByRole('heading', { name: /Walkthrough Queue/ }).closest('section')!;
    fireEvent.click(screen.getByRole('button', { name: 'Queue' }));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    const scrollCalls = vi.mocked(Element.prototype.scrollIntoView).mock.calls;
    expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts).toContain(queueSection);

    fireEvent.click(screen.getByRole('button', { name: /Pedigree \/ Print/ }));
    expect(onOpenPedigree).toHaveBeenCalledWith(expect.stringMatching(/^a[12]$/));

    const unassigned = screen.getByRole('button', { name: /Unassigned \(/ });
    fireEvent.click(unassigned);
    expect(unassigned.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(unassigned);
    expect(unassigned.getAttribute('aria-pressed')).toBe('false');

    const auto = screen.getByRole('checkbox');
    expect(auto).toHaveProperty('checked', true);
    fireEvent.click(auto);
    expect(auto).toHaveProperty('checked', false);
    expect(screen.getByRole('button', { name: 'Save Entry' })).toBeTruthy();
    expect(scrollCalls.length).toBeGreaterThan(0);
  });

  it('clears the active row when a filter removes it from the queue', async () => {
    renderBench();
    const queueSection = screen.getByRole('heading', { name: /Walkthrough Queue/ }).closest('section')!;
    const juniperButton = within(queueSection).getByRole('button', { name: /Juniper/ });
    fireEvent.click(juniperButton);
    await waitFor(() =>
      expect(screen.getByTestId('bench-working-on').textContent).toContain('Juniper')
    );

    fireEvent.change(screen.getByLabelText('Herd Group'), { target: { value: 'active_only' } });
    await waitFor(() =>
      expect(screen.getByTestId('bench-working-on').textContent).toContain('Maple')
    );
  });

  it('refocuses the weight field after auto-advancing in Weights mode', async () => {
    renderBench();
    fireEvent.click(screen.getByRole('button', { name: 'Weights' }));
    const weight = screen.getByLabelText('Weight');
    fireEvent.change(weight, { target: { value: '2.2' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Next Cage/ }));
    await waitFor(() =>
      expect(screen.getByTestId('bench-working-on').textContent).toContain('Juniper')
    );
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Weight')));
  });
});
