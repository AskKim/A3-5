// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the WO-86 Health Watch screen pieces: pinning from the animal profile,
 * the card's check-in text, Still Watching (+3 days), Better (clears), Log Care, and hidden at 0 pins.
 * PART 2 — FOR AI / DEVELOPERS: Focused render tests for `src/components/HealthWatchUi.tsx`.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HealthWatchCard, WatchCloselyControl } from '../HealthWatchUi';
import {
  getHealthWatchStorageKey,
  loadHealthWatchPins,
  upsertHealthWatchPin,
} from '../../domain/healthWatchPins';

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('HealthWatchUi (WO-86)', () => {
  it('pins an animal from the profile control with a reason and duration', () => {
    render(<WatchCloselyControl animalId="a1" animalName="Mabel" species="Rabbit" />);
    expect(screen.queryByLabelText('Observation reason')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Watch Closely' }));
    fireEvent.change(screen.getByLabelText('Observation reason'), {
      target: { value: 'Soft stool' },
    });
    fireEvent.change(screen.getByLabelText('Watch for'), { target: { value: '7' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Watch' }));

    const pins = loadHealthWatchPins('Rabbit');
    expect(pins).toHaveLength(1);
    expect(pins[0]).toMatchObject({
      animalId: 'a1',
      species: 'Rabbit',
      reason: 'Soft stool',
      durationDays: 7,
    });
    expect(screen.getByRole('status').textContent).toContain('pinned for 7 days');
    expect(screen.queryByLabelText('Observation reason')).toBeNull();
  });

  it('shows an inline error when the reason is blank', () => {
    render(<WatchCloselyControl animalId="a1" animalName="Mabel" species="Rabbit" />);
    fireEvent.click(screen.getByRole('button', { name: 'Watch Closely' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save Watch' }));
    expect(screen.getByRole('alert').textContent).toContain('Add a short reason');
    expect(loadHealthWatchPins('Rabbit')).toEqual([]);
  });

  it('is hidden when 0 pins and shows due, overdue, Still Watching, Better and Log Care', () => {
    const onOpenAnimal = vi.fn();
    const animals = [{ id: 'a1', name: 'Mabel', tattoo: 'M1' }];
    const first = render(
      <HealthWatchCard
        species="Rabbit"
        animals={animals}
        todayIso="2026-12-29"
        onOpenAnimal={onOpenAnimal}
      />
    );
    expect(first.container.innerHTML).toBe('');
    first.unmount();

    upsertHealthWatchPin(
      'Rabbit',
      { animalId: 'a1', reason: 'Low appetite', durationDays: 3 },
      undefined,
      '2026-12-29T12:00:00.000Z'
    );
    const { rerender } = render(
      <HealthWatchCard
        species="Rabbit"
        animals={animals}
        todayIso="2026-12-29"
        onOpenAnimal={onOpenAnimal}
      />
    );
    expect(screen.getByRole('heading', { name: 'Health Watch' })).toBeTruthy();
    expect(screen.getByText('Mabel')).toBeTruthy();
    expect(screen.getByText('Check-in due 2027-01-01')).toBeTruthy();

    rerender(
      <HealthWatchCard
        species="Rabbit"
        animals={animals}
        todayIso="2027-01-02"
        onOpenAnimal={onOpenAnimal}
      />
    );
    expect(screen.getByText('Check-in overdue · due 2027-01-01')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Still Watching' }));
    expect(screen.getByRole('status').textContent).toContain('Next check-in 2027-01-04');
    expect(loadHealthWatchPins('Rabbit')[0].checkInIso).toBe('2027-01-04');

    fireEvent.click(screen.getByRole('button', { name: 'Log Care' }));
    expect(onOpenAnimal).toHaveBeenCalledWith('a1');

    fireEvent.click(screen.getByRole('button', { name: 'Better' }));
    expect(screen.getByRole('status').textContent).toContain('marked better');
    expect(loadHealthWatchPins('Rabbit')).toEqual([]);
    expect(screen.queryByRole('heading', { name: 'Health Watch' })).toBeNull();
  });

  it('does not crash when localStorage is blocked', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(() =>
      render(<WatchCloselyControl animalId="a1" animalName="Mabel" species="Rabbit" />)
    ).not.toThrow();
    fireEvent.click(screen.getByRole('button', { name: 'Watch Closely' }));
    fireEvent.change(screen.getByLabelText('Observation reason'), {
      target: { value: 'Sneeze' },
    });
    expect(() => fireEvent.click(screen.getByRole('button', { name: 'Save Watch' }))).not.toThrow();
    expect(screen.getByRole('status').textContent).toContain('Could not save');
    getItem.mockRestore();
    setItem.mockRestore();
  });

  it('reads pins from the species-scoped storage key', () => {
    window.localStorage.setItem(
      getHealthWatchStorageKey('Cavy'),
      JSON.stringify([
        {
          animalId: 'c1',
          species: 'Cavy',
          reason: 'Slight sneeze',
          startedIso: '2026-12-29T00:00:00.000Z',
          checkInIso: '2027-01-05',
          durationDays: 7,
        },
      ])
    );
    render(
      <HealthWatchCard
        species="Cavy"
        animals={[{ id: 'c1', name: 'Pip' }]}
        todayIso="2026-12-29"
        onOpenAnimal={vi.fn()}
      />
    );
    expect(screen.getByText('Pip')).toBeTruthy();
    expect(screen.getByText('Slight sneeze')).toBeTruthy();
  });
});
