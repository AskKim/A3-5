// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The sample-data nudges and the one removal drop-down: both are choices, never blocks, and every
 * removal calls the action the screen passed in.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SampleDataNudges } from '../SampleDataNudges';
import { SampleDataNotice } from '../SampleDataNotice';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const snapshot = makeEmptySnapshot({
  speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
  animals: [
    makeAnimal('seed-rabbit-1', { species: 'Rabbit' }),
    makeAnimal('seed-rabbit-2', { species: 'Rabbit' }),
    makeAnimal('live-rabbit-1', { species: 'Rabbit' }),
    makeAnimal('seed-goat-1', { species: 'Goat' }),
  ],
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('SampleDataNudges', () => {
  it('names the species on Home and offers the sample-only removal', () => {
    const onRemove = vi.fn();
    render(<SampleDataNudges snapshot={snapshot} variant="home" onRemoveSampleAnimals={onRemove} />);

    expect(screen.getByText('Real records sit beside sample animals')).toBeTruthy();
    expect(screen.getByText(/Rabbit: 1 real record, 2 sample animals/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove sample data' })).toBeTruthy();
  });

  it('asks one confirm that names what will be removed before removing sample data', () => {
    const onRemove = vi.fn();
    render(<SampleDataNudges snapshot={snapshot} variant="home" onRemoveSampleAnimals={onRemove} />);

    fireEvent.click(screen.getByRole('button', { name: 'Remove sample data' }));
    expect(onRemove).not.toHaveBeenCalled();
    expect(
      screen.getByText(
        'Remove 3 sample animals? Only sample animals leave; your own animals stay. This cannot be undone.'
      )
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('cancels the removal confirm without removing anything', () => {
    const onRemove = vi.fn();
    render(<SampleDataNudges snapshot={snapshot} variant="home" onRemoveSampleAnimals={onRemove} />);

    fireEvent.click(screen.getByRole('button', { name: 'Remove sample data' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(onRemove).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Remove sample data' })).toBeTruthy();
  });

  it('tells the export surface that sample animals are in the backup and never blocks', () => {
    render(<SampleDataNudges snapshot={snapshot} variant="export" />);

    expect(screen.getByText(/3 sample animals will be in this backup/)).toBeTruthy();
    expect(screen.getByText(/You can still export/)).toBeTruthy();
  });

  it('stays dismissed until the counts change', () => {
    const { rerender } = render(<SampleDataNudges snapshot={snapshot} variant="export" />);
    fireEvent.click(screen.getByRole('button', { name: 'Keep sample animals in this backup' }));
    expect(screen.queryByText(/will be in this backup/)).toBeNull();

    rerender(<SampleDataNudges snapshot={snapshot} variant="export" />);
    expect(screen.queryByText(/will be in this backup/)).toBeNull();

    const changed = {
      ...snapshot,
      animals: [...snapshot.animals, makeAnimal('live-rabbit-2', { species: 'Rabbit' })],
    };
    rerender(<SampleDataNudges snapshot={changed} variant="export" />);
    expect(screen.getByText(/3 sample animals will be in this backup/)).toBeTruthy();
  });

  it('renders nothing on Home when no real record sits beside a sample animal', () => {
    const sampleOnly = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [makeAnimal('seed-rabbit-1')],
    });
    const { container } = render(
      <SampleDataNudges snapshot={sampleOnly} variant="home" onRemoveSampleAnimals={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });
});

describe('SampleDataNotice removal menu', () => {
  const removalButton = () => screen.getByRole('button', { name: /choose a species or all/i });
  const openMenu = () => fireEvent.click(removalButton());

  it('says on the button that it opens a menu, and opens one list of choices', () => {
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );

    expect(screen.getByText(/sample animals, not your own/i)).toBeTruthy();
    expect(screen.queryByText(/demo records/i)).toBeNull();
    expect(screen.queryByRole('menu')).toBeNull();
    expect(removalButton().getAttribute('aria-expanded')).toBe('false');
    openMenu();
    expect(removalButton().getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('menu', { name: 'Remove sample data options' })).toBeTruthy();
  });

  it('offers one option per added species with sample records, then Remove all', () => {
    const withEmptySpecies = {
      ...snapshot,
      speciesProfiles: [...snapshot.speciesProfiles, makeSpeciesProfile('Dog')],
    };
    render(
      <SampleDataNotice
        snapshot={withEmptySpecies}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );
    openMenu();

    const items = screen.getAllByRole('menuitem').map((item) => item.textContent);
    expect(items).toHaveLength(3);
    expect(items[0]).toContain('Remove Rabbit sample data');
    expect(items[1]).toContain('Remove Goat sample data');
    expect(items[2]).toContain('Remove all sample data');
    // The profile exists but holds no sample records, so it has nothing to remove.
    expect(screen.queryByRole('menuitem', { name: /Remove Dog sample data/ })).toBeNull();
  });

  it('moves through menu items with ArrowDown, ArrowUp, Home and End, and Enter picks', () => {
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );
    const button = removalButton();
    button.focus();
    openMenu();

    const items = screen.getAllByRole('menuitem');
    expect(items).toHaveLength(3);
    expect(document.activeElement).toBe(items[0]);

    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[2]);
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(items[2]);
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement).toBe(items[2]);
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });

    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByText(/sample records in Rabbit/)).toBeTruthy();
  });

  it('gives each species row its own count, and the total row their sum', () => {
    // Measured in a browser on 2026-12-14: two species with samples read 327 and 325, and the
    // header said 652. The rows are per-species counts, not one number printed twice.
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );
    openMenu();

    expect(
      screen.getByRole('menuitem', { name: /Remove Rabbit sample data/ }).textContent
    ).toMatch(/2$/);
    expect(
      screen.getByRole('menuitem', { name: /Remove Goat sample data/ }).textContent
    ).toMatch(/1$/);
    expect(
      screen.getByRole('menuitem', { name: /Remove all sample data/ }).textContent
    ).toMatch(/3$/);
  });

  it('closes the menu when a choice opens the confirmation', () => {
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );
    openMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: /Remove Rabbit sample data/ }));

    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByText(/sample records in Rabbit/)).toBeTruthy();
  });

  it('confirms one species and calls that species action, not Remove all', () => {
    const removeAll = vi.fn();
    const removeSpecies = vi.fn();
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={removeAll}
        onRemoveSpeciesSampleData={removeSpecies}
      />
    );

    openMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: /Remove Rabbit sample data/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove Rabbit sample data' }));

    expect(removeSpecies).toHaveBeenCalledWith('Rabbit');
    expect(removeAll).not.toHaveBeenCalled();
  });

  it('brings the confirmation into view when a species option opens it', async () => {
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );
    const scrollIntoView = vi.fn();
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView');
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollIntoView,
    });
    try {
      openMenu();
      fireEvent.click(screen.getByRole('menuitem', { name: /Remove Rabbit sample data/ }));
      await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
    } finally {
      if (original) Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', original);
      else Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
    }
  });

  it('closes the menu when the keeper taps anywhere outside it', () => {
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );
    openMenu();
    expect(screen.queryByRole('menu')).toBeTruthy();

    fireEvent.mouseDown(document.body);

    expect(screen.queryByRole('menu')).toBeNull();
    expect(removalButton().getAttribute('aria-expanded')).toBe('false');
    // Nothing was chosen, so no confirmation panel opened.
    expect(screen.queryByText(/Only sample data is removed/)).toBeNull();
  });

  it('closes the menu on Escape and puts focus back on the menu button', () => {
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );
    openMenu();
    expect(screen.queryByRole('menu')).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(removalButton());
    expect(screen.queryByText(/Only sample data is removed/)).toBeNull();
  });

  it('keeps the menu open when the keeper taps inside it', () => {
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );
    openMenu();

    fireEvent.mouseDown(screen.getByRole('menu'));

    expect(within(screen.getByRole('menu')).getAllByRole('menuitem').length).toBeGreaterThan(0);
  });

  it('names the removal in progress and clears it when the removal ends', async () => {
    let release: () => void = () => undefined;
    const onRemoveAllSampleData = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        })
    );
    render(<SampleDataNotice snapshot={snapshot} onRemoveAllSampleData={onRemoveAllSampleData} />);
    fireEvent.click(screen.getByRole('button', { name: /Remove sample data — choose a species or all/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Remove all sample data/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Remove sample data$/ }));

    expect(screen.getByRole('button', { name: 'Removing…' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(
      /Removing [\d,]+ sample records\. This can take a few seconds on a phone/
    );
    release();
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  });

  it('names the load in progress and clears it when the load ends', async () => {
    let release: () => void = () => undefined;
    const onLoadSampleData = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        })
    );
    render(
      <SampleDataNotice
        snapshot={makeEmptySnapshot({
          speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
        })}
        onLoadSampleData={onLoadSampleData}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Load a sample herd' }));
    expect(onLoadSampleData).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Rabbit' }));

    expect(screen.getByRole('button', { name: 'Loading…' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(
      /Loading sample herd for 1 species\. This can take a few seconds on a phone/
    );
    release();
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(screen.getByRole('button', { name: 'Load a sample herd' })).toBeTruthy();
  });

  it('keeps the drop-down button alone when no removal action is passed in', () => {
    render(<SampleDataNotice snapshot={snapshot} />);
    expect(screen.queryByRole('button', { name: /choose a species or all/i })).toBeNull();
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

describe('SampleDataNotice sample chooser', () => {
  const chooser = () => screen.getByRole('group', { name: 'Choose a species to load sample data' });
  const twoEmptySpecies = makeEmptySnapshot({
    speciesProfiles: [
      makeSpeciesProfile('Rabbit'),
      makeSpeciesProfile('Goat'),
      makeSpeciesProfile('Alpaca'),
    ],
    animals: [
      makeAnimal('seed-rabbit-1', { species: 'Rabbit' }),
      makeAnimal('seed-rabbit-2', { species: 'Rabbit' }),
    ],
  });
  const allEmptySpecies = makeEmptySnapshot({
    speciesProfiles: [
      makeSpeciesProfile('Rabbit'),
      makeSpeciesProfile('Goat'),
      makeSpeciesProfile('Alpaca'),
    ],
  });

  it('says the sample herd is removable at any time instead of promising one click', () => {
    render(
      <SampleDataNotice
        snapshot={makeEmptySnapshot({ speciesProfiles: [makeSpeciesProfile('Rabbit')] })}
        onLoadSampleData={vi.fn()}
      />
    );

    expect(screen.getByText(/it is labeled and removable at any time/)).toBeTruthy();
    expect(screen.queryByText(/removable in one click/)).toBeNull();
  });

  it('asks which species before loading when the workspace has no samples', () => {
    const onLoadSampleData = vi.fn();
    render(
      <SampleDataNotice snapshot={allEmptySpecies} onLoadSampleData={onLoadSampleData} />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Load a sample herd' }));

    expect(onLoadSampleData).not.toHaveBeenCalled();
    expect(within(chooser()).getByRole('button', { name: 'Rabbit' })).toBeTruthy();
    expect(within(chooser()).getByRole('button', { name: 'Goat' })).toBeTruthy();
    expect(within(chooser()).getByRole('button', { name: 'Alpaca' })).toBeTruthy();
  });

  it('loads only the picked species from the chooser', async () => {
    let release: () => void = () => undefined;
    const onLoadSampleData = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        })
    );
    render(
      <SampleDataNotice snapshot={twoEmptySpecies} onLoadSampleData={onLoadSampleData} />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Explore more' }));
    expect(onLoadSampleData).not.toHaveBeenCalled();
    expect(within(chooser()).queryByRole('button', { name: 'Rabbit' })).toBeNull();
    fireEvent.click(within(chooser()).getByRole('button', { name: 'Goat' }));

    expect(onLoadSampleData).toHaveBeenCalledTimes(1);
    expect(onLoadSampleData).toHaveBeenCalledWith(['Goat']);
    expect(screen.getByRole('button', { name: 'Loading…' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(
      /Loading sample herd for 1 species\. This can take a few seconds on a phone/
    );
    release();
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  });

  it('keeps the count and the remove rows in step after two picks', async () => {
    const addedRecords: Record<string, number> = { Goat: 3, Alpaca: 4 };
    function StatefulNotice() {
      const [snap, setSnap] = useState(twoEmptySpecies);
      return (
        <SampleDataNotice
          snapshot={snap}
          onRemoveAllSampleData={vi.fn()}
          onRemoveSpeciesSampleData={vi.fn()}
          onLoadSampleData={(speciesNames) => {
            setSnap((current) => ({
              ...current,
              animals: [
                ...current.animals,
                ...speciesNames.flatMap((name) =>
                  Array.from({ length: addedRecords[name] ?? 0 }, (_, index) =>
                    makeAnimal(`seed-${name.toLowerCase()}-${index + 1}`, { species: name })
                  )
                ),
              ],
            }));
          }}
        />
      );
    }
    render(<StatefulNotice />);

    expect(screen.getByText(/Sample data: 2 records across 1 species/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Explore more' }));
    fireEvent.click(within(chooser()).getByRole('button', { name: 'Goat' }));
    await waitFor(() =>
      expect(screen.getByText(/Sample data: 5 records across 2 species/)).toBeTruthy()
    );

    fireEvent.click(screen.getByRole('button', { name: 'Explore more' }));
    expect(within(chooser()).queryByRole('button', { name: 'Goat' })).toBeNull();
    fireEvent.click(within(chooser()).getByRole('button', { name: 'Alpaca' }));
    await waitFor(() =>
      expect(screen.getByText(/Sample data: 9 records across 3 species/)).toBeTruthy()
    );
    expect(screen.queryByRole('button', { name: 'Explore more' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /choose a species or all/i }));
    const items = screen.getAllByRole('menuitem').map((item) => item.textContent ?? '');
    expect(items).toHaveLength(4);
    expect(items[0]).toMatch(/Remove Rabbit sample data2$/);
    expect(items[1]).toMatch(/Remove Goat sample data3$/);
    expect(items[2]).toMatch(/Remove Alpaca sample data4$/);
    expect(items[3]).toMatch(/Remove all sample data9$/);
  });
});
