// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The sample-data nudges and the per-species removal buttons: both are choices, never blocks, and
 * every removal calls the action the screen passed in.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
    fireEvent.click(screen.getByRole('button', { name: /remove sample animals/i }));
    expect(onRemove).toHaveBeenCalledTimes(1);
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

describe('SampleDataNotice per-species removal', () => {
  it('confirms one species and calls that species action, not Remove all', () => {
    const removeAll = vi.fn();
    const removeSpecies = vi.fn();
    render(
      <SampleDataNotice
        snapshot={snapshot}
        variant="settings"
        onRemoveAllSampleData={removeAll}
        onRemoveSpeciesSampleData={removeSpecies}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Remove Rabbit sample data' }));
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Remove Rabbit sample data' }).at(-1) as HTMLElement
    );

    expect(removeSpecies).toHaveBeenCalledWith('Rabbit');
    expect(removeAll).not.toHaveBeenCalled();
  });

  it('brings the confirmation into view when a species row opens it', () => {
    const scrollIntoView = vi.fn();
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      render(
        <SampleDataNotice
          snapshot={snapshot}
          variant="settings"
          onRemoveAllSampleData={vi.fn()}
          onRemoveSpeciesSampleData={vi.fn()}
        />
      );
      fireEvent.click(screen.getByRole('button', { name: 'Remove Rabbit sample data' }));
      expect(scrollIntoView).toHaveBeenCalled();
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it('offers the per-species buttons in the home variant too', () => {
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: 'Remove Rabbit sample data' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove Goat sample data' })).toBeTruthy();
  });
});
