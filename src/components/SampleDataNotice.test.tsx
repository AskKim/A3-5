// @vitest-environment jsdom
/**
 * Two-species sample-notice lifecycle: home slim banner stays while ANY species
 * holds sample data, the Delete dropdown offers only species that still hold
 * sample data, and the per-species count (the inside-species notice predicate)
 * drops to zero for a purged species while the other species keeps its notice.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SampleDataNotice } from './SampleDataNotice';
import {
  buildEmptyShellSnapshot,
  countSpeciesTestingRecords,
  createEmptyAnimal,
  type WorkspaceSnapshot,
} from '../domain/models';
import { purgeSpeciesTestingDataPure } from '../domain/sampleDataPurge';

function twoSpeciesSampleSnapshot(): WorkspaceSnapshot {
  const snapshot = buildEmptyShellSnapshot();
  snapshot.speciesProfiles = snapshot.speciesProfiles.filter((p) =>
    ['Rabbit', 'Goat'].includes(p.name)
  );
  const seed = (id: string, species: string) =>
    createEmptyAnimal({ id, name: id, species, sex: 'Female' });
  snapshot.animals = [
    seed('seed-rabbit-1', 'Rabbit'),
    seed('seed-goat-1', 'Goat'),
    createEmptyAnimal({ id: 'real-1', name: 'Mine', species: 'Rabbit', sex: 'Female' }),
  ];
  return snapshot;
}

const renderBar = (snapshot: WorkspaceSnapshot) =>
  render(
    <SampleDataNotice
      snapshot={snapshot}
      slim
      onRemoveAllSampleData={() => {}}
      onRemoveSpeciesSampleData={() => {}}
    />
  );

describe('SampleDataNotice slim home bar, two sample species', () => {
  it('shows banner and both species in Delete dropdown; after purging one, banner stays and dropdown drops it', () => {
    const both = twoSpeciesSampleSnapshot();
    // Inside-species notice predicate: both species hold sample data.
    expect(countSpeciesTestingRecords(both, 'Rabbit')).toBeGreaterThan(0);
    expect(countSpeciesTestingRecords(both, 'Goat')).toBeGreaterThan(0);

    const { rerender } = renderBar(both);
    expect(screen.getByText('Sample herd added.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Delete/ }));
    expect(screen.getByRole('menuitem', { name: /Remove Rabbit sample data/ })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: /Remove Goat sample data/ })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: /Remove all sample data/ })).toBeTruthy();

    const afterRabbit = purgeSpeciesTestingDataPure(both, 'Rabbit').nextSnapshot;
    // Purged species: inside notice predicate off; other species: still on.
    expect(countSpeciesTestingRecords(afterRabbit, 'Rabbit')).toBe(0);
    expect(countSpeciesTestingRecords(afterRabbit, 'Goat')).toBeGreaterThan(0);
    expect(afterRabbit.animals.map((a) => a.id)).toContain('real-1');

    rerender(
      <SampleDataNotice
        snapshot={afterRabbit}
        slim
        onRemoveAllSampleData={() => {}}
        onRemoveSpeciesSampleData={() => {}}
      />
    );
    // Home banner remains because Goat sample data remains.
    expect(screen.getByText('Sample herd added.')).toBeTruthy();
    // Menu may still be open from before the purge; its items must already be updated.
    if (!screen.queryByRole('menu')) {
      fireEvent.click(screen.getByRole('button', { name: /Delete/ }));
    }
    expect(screen.queryByRole('menuitem', { name: /Remove Rabbit sample data/ })).toBeNull();
    expect(screen.getByRole('menuitem', { name: /Remove Goat sample data/ })).toBeTruthy();

    const afterAll = purgeSpeciesTestingDataPure(afterRabbit, 'Goat').nextSnapshot;
    rerender(
      <SampleDataNotice
        snapshot={afterAll}
        slim
        onRemoveAllSampleData={() => {}}
        onRemoveSpeciesSampleData={() => {}}
      />
    );
    expect(screen.queryByText('Sample herd added.')).toBeNull();
  });
});
