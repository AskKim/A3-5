// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Paths for SampleDataNotice: slim strip, keyboard menu openings, cancel, chooser escapes and
 * outside taps, and every action callback that mutates or navigates.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SampleDataNotice } from '../SampleDataNotice';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const snapshot = makeEmptySnapshot({
  speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
  animals: [
    makeAnimal('seed-rabbit-1', { species: 'Rabbit' }),
    makeAnimal('seed-goat-1', { species: 'Goat' }),
  ],
});

const emptySnapshot = makeEmptySnapshot({
  speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('SampleDataNotice slim and navigation paths', () => {
  it('uses the slim strip for Open herd and Delete with keyboard opening', () => {
    const onRemoveAllSampleData = vi.fn();
    render(
      <SampleDataNotice
        snapshot={snapshot}
        slim
        onRemoveAllSampleData={onRemoveAllSampleData}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );

    expect(screen.queryByText(/sample animals, not your own/i)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Open Rabbit herd' })).toBeNull();

    const deleteButton = screen.getByRole('button', { name: 'Delete' });
    fireEvent.keyDown(deleteButton, { key: 'ArrowDown' });
    expect(screen.getByRole('menu')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: /Remove Rabbit/ }));

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.keyDown(deleteButton, { key: 'ArrowUp' });
    expect(screen.getByRole('menu')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: /Remove all sample data/ }));
  });

  it('offers the Open herd button on the full notice too', () => {
    const onOpenSpecies = vi.fn();
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onOpenSpecies={onOpenSpecies}
        onRemoveAllSampleData={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open Rabbit herd' }));
    expect(onOpenSpecies).toHaveBeenCalledWith('Rabbit');
  });

  it('cancels a removal confirmation and supports Space/Home/End/Tab on the menu', () => {
    const onRemoveAllSampleData = vi.fn();
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={onRemoveAllSampleData}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );
    const menuButton = screen.getByRole('button', { name: /choose a species or all/i });
    fireEvent.keyDown(menuButton, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: /Remove all sample data/ }));

    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    fireEvent.keyDown(document.activeElement!, { key: ' ' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByText(/sample records in Rabbit/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText(/sample records in Rabbit/)).toBeNull();
    expect(onRemoveAllSampleData).not.toHaveBeenCalled();
    cleanup();

    render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={onRemoveAllSampleData}
      />
    );
    const button = screen.getByRole('button', { name: /choose a species or all/i });
    fireEvent.keyDown(button, { key: 'ArrowDown' });
    expect(screen.getByRole('menu')).toBeTruthy();
    const menu = screen.getByRole('menu');
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' });
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
  });
});

describe('SampleDataNotice chooser dismissal paths', () => {
  it('closes the chooser on an outside tap, while keeping inside taps open', () => {
    render(<SampleDataNotice snapshot={emptySnapshot} onLoadSampleData={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Load a sample herd' }));
    const chooser = screen.getByRole('group', { name: 'Choose a species to load sample data' });

    fireEvent.mouseDown(chooser);
    expect(screen.getByRole('group', { name: 'Choose a species to load sample data' })).toBeTruthy();

    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('group', { name: 'Choose a species to load sample data' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Load a sample herd' }));
    fireEvent.touchStart(document.body);
    expect(screen.queryByRole('group', { name: 'Choose a species to load sample data' })).toBeNull();
  });

  it('closes the chooser on Escape and restores focus to the load button', async () => {
    render(<SampleDataNotice snapshot={emptySnapshot} onLoadSampleData={vi.fn()} />);
    const loadButton = screen.getByRole('button', { name: 'Load a sample herd' });
    fireEvent.click(loadButton);
    expect(screen.getByRole('group', { name: 'Choose a species to load sample data' })).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() =>
      expect(screen.queryByRole('group', { name: 'Choose a species to load sample data' })).toBeNull()
    );
    expect(document.activeElement).toBe(loadButton);
  });

  it('closes the removal menu on a touch tap outside and ignores unrelated keys', () => {
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /choose a species or all/i }));
    fireEvent.keyDown(document, { key: 'a' });
    expect(screen.getByRole('menu')).toBeTruthy();
    fireEvent.touchStart(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.queryByText(/sample records in Rabbit/)).toBeNull();
  });
});
