// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Bench actions a keeper can take beside the entry form: open the pedigree,
 * move an animal to Archived, filter to unassigned pens, switch auto-advance, open Quick Add and
 * jump back to the queue.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `BenchScreen` (`src/components/BenchScreen.tsx`) action paths not reached by benchScreenFlows:
 * the optional header callbacks, the unassigned section toggle, the auto-advance checkbox, the
 * Queue scroll button and the Quick Add modal open/close.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { BenchScreen } from '../BenchScreen';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import type { CageLocation, WorkspaceSnapshot } from '../../domain/models';

const TS = '2026-01-10T09:00:00.000Z';

function cage(id: string, label: string, capacity: number): CageLocation {
  return {
    id,
    species: 'Rabbit',
    label,
    section: 'Row A',
    capacity,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

function makeBench(
  animals = [makeAnimal('a1', { name: 'Maple', cageLocation: 'R-1' })],
  cages: CageLocation[] = [cage('c1', 'R-1', 2)]
) {
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals,
    cages,
    settings: makeSettings(),
  });
  return { snapshot, activeData: activeDataFrom(snapshot, 'Rabbit') };
}

function renderBench(overrides: Partial<Parameters<typeof BenchScreen>[0]> = {}, animals?: Parameters<typeof makeBench>[0], cages?: Parameters<typeof makeBench>[1]) {
  const { snapshot, activeData } = makeBench(animals, cages);
  const spies = {
    onCommitEntry: vi.fn(async (draft: { animalId: string }) => ({
      ok: true,
      animalId: draft.animalId,
      summary: ['Weight 2.2 kg'],
    })),
    onOpenAnimal: vi.fn(),
    onOpenPedigree: vi.fn(),
    onQuickAddAnimal: vi.fn(async () => 'new-id'),
    onArchiveAnimal: vi.fn(async () => undefined),
    onBackToHub: vi.fn(),
  };
  const view = render(
    <BenchScreen
      activeData={activeData}
      settings={snapshot.settings}
      {...spies}
      {...overrides}
    />
  );
  return { ...spies, ...view, snapshot };
}

beforeEach(() => {
  setSandboxModuleOverride('cages', 'active');
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.restoreAllMocks();
});

describe('BenchScreen header actions', () => {
  it('opens the pedigree and moves the active animal to Archived, advancing to the next', async () => {
    const animals = [
      makeAnimal('a1', { name: 'Maple', cageLocation: 'R-1' }),
      makeAnimal('a2', { name: 'Juniper', cageLocation: 'R-2' }),
    ];
    const { onOpenPedigree, onArchiveAnimal } = renderBench({}, animals);

    fireEvent.click(screen.getByRole('button', { name: 'Pedigree / Print' }));
    expect(onOpenPedigree).toHaveBeenCalledWith('a1');

    fireEvent.click(screen.getByRole('button', { name: 'Move to Archived' }));
    await screen.findByText(/Move Maple to Archived\? Saved records stay\./);
    fireEvent.click(screen.getByRole('button', { name: 'Move to Archived' }));
    await waitFor(() => expect(onArchiveAnimal).toHaveBeenCalledWith('a1'));
    await waitFor(() => expect(screen.getByRole('region', { name: 'Entry for Juniper' })).toBeTruthy());
  });

  it('keeps the single remaining animal active after archiving it', async () => {
    const { onArchiveAnimal } = renderBench();
    fireEvent.click(screen.getByRole('button', { name: 'Move to Archived' }));
    await screen.findByText(/Move Maple to Archived\? Saved records stay\./);
    fireEvent.click(screen.getByRole('button', { name: 'Move to Archived' }));
    await waitFor(() => expect(onArchiveAnimal).toHaveBeenCalledWith('a1'));
    expect(screen.getByRole('region', { name: 'Entry for Maple' })).toBeTruthy();
  });

  it('filters to unassigned pens and back, and flips the auto-advance choice', () => {
    const animals = [
      makeAnimal('a1', { name: 'Maple', cageLocation: '' }),
      makeAnimal('a2', { name: 'Juniper', cageLocation: 'R-1' }),
    ];
    renderBench({}, animals);

    const unassigned = screen.getByRole('button', { name: 'Unassigned (1)' });
    expect(unassigned.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(unassigned);
    expect(screen.getByRole('button', { name: 'Unassigned (1)' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('region', { name: 'Entry for Maple' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Unassigned (1)' }));
    expect(screen.getByRole('button', { name: 'Unassigned (1)' }).getAttribute('aria-pressed')).toBe('false');

    const auto = screen.getByRole('checkbox', { name: /Auto-advance to next/ }) as HTMLInputElement;
    expect(auto.checked).toBe(true);
    fireEvent.click(auto);
    expect(auto.checked).toBe(false);
  });

  it('scrolls back to the queue when the sticky Queue button is pressed', () => {
    const scrollIntoView = vi.fn();
    const original = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollIntoView,
    });
    try {
      renderBench();
      fireEvent.click(screen.getByRole('button', { name: 'Queue' }));
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    } finally {
      if (original) Object.defineProperty(Element.prototype, 'scrollIntoView', original);
      else delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
    }
  });

  it('opens Quick Add from the header and closes it from its close button', async () => {
    renderBench();
    fireEvent.click(screen.getByRole('button', { name: 'Add Rabbit' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText(/Quick Add Rabbit/)).toBeTruthy();

    await act(async () => {
      fireEvent.click(screen.getByLabelText('Close quick add animal'));
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('offers the Quick Add entry point in the empty herd too', () => {
    renderBench({}, []);
    expect(screen.getByRole('button', { name: 'Add Rabbit' })).toBeTruthy();
  });

  it('keeps the only animal active when Skip or Prev is pressed', () => {
    renderBench();
    const skip = screen.queryByRole('button', { name: /Skip/ });
    const prev = screen.queryByRole('button', { name: /Prev/ });
    if (skip) fireEvent.click(skip);
    if (prev) fireEvent.click(prev);
    expect(screen.getByRole('region', { name: 'Entry for Maple' })).toBeTruthy();
  });

  it('moves focus to the next weight box after Save & Next in Weights mode', async () => {
    const animals = [
      makeAnimal('a1', { name: 'Maple', cageLocation: 'R-1' }),
      makeAnimal('a2', { name: 'Juniper', cageLocation: 'R-2' }),
    ];
    renderBench({}, animals);
    fireEvent.click(screen.getByRole('button', { name: 'Weights' }));
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2.2' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Next Cage/ }));
    await waitFor(() => expect(screen.getByRole('region', { name: 'Entry for Juniper' })).toBeTruthy());
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByLabelText('Weight'))
    );
  });
});
