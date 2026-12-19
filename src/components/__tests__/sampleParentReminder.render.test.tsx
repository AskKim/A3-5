// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Reminder at Sire and Dam when a sample animal is chosen on a non-sample animal, in the editor
 * and in Bench quick add. It clears when the parent is cleared or changed to a keeper animal, and
 * never shows while editing a sample animal itself.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnimalEditorModal } from '../AnimalEditorModal';
import { BenchQuickAddModal } from '../bench/BenchQuickAddModal';
import { SampleDataNotice } from '../SampleDataNotice';
import { SampleDataNudges } from '../SampleDataNudges';
import type { Animal } from '../../domain/models';
import { purgeSpeciesTestingDataPure } from '../../domain/sampleDataPurge';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';

const speciesProfile = makeSpeciesProfile('Rabbit');
const seedSire = makeAnimal('seed-sire', { name: 'Sample Buck', sex: 'Male' });
const seedDam = makeAnimal('seed-dam', { name: 'Sample Doe', sex: 'Female' });
const keeperBuck = makeAnimal('keeper-buck', { name: 'Keeper Buck', sex: 'Male' });
const keeperDoe = makeAnimal('keeper-doe', { name: 'Keeper Doe', sex: 'Female' });
const keeperChild = makeAnimal('keeper-child', {
  name: 'Keeper Child',
  sex: 'Female',
  sireId: 'seed-sire',
});
const animals = [seedSire, seedDam, keeperBuck, keeperDoe, keeperChild];

function renderEditor(animal: Animal | null = null) {
  return render(
    <AnimalEditorModal
      initialAnimal={animal}
      speciesProfile={speciesProfile}
      speciesAnimals={animals}
      speciesCages={[]}
      animalCareLogs={[]}
      preferredUnit="lbs_oz"
      currencyCode="USD"
      defaultBreederName="Breeder"
      defaultOwnerName="Owner"
      onSave={vi.fn(async () => animal?.id ?? 'new-animal')}
      onDelete={vi.fn(async () => undefined)}
      onClose={vi.fn()}
    />
  );
}

const warning = () => screen.queryByTestId('sample-parent-warning');

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('sample parent reminder in Add/Edit Rabbit', () => {
  it('warns immediately for a sample Sire and clears for a keeper Sire or Unknown', () => {
    renderEditor();
    const sire = screen.getByLabelText(/^Sire/) as HTMLSelectElement;
    expect(warning()).toBeNull();

    fireEvent.change(sire, { target: { value: 'seed-sire' } });
    const text = warning()?.textContent || '';
    expect(text).toMatch(/sample data too/i);
    expect(text).toMatch(/sample delete group/i);
    expect(text).toMatch(/removed when/i);
    expect(text).toMatch(/backups that exclude sample animals/i);
    expect(text).toMatch(/include sample animals/i);
    expect(text).toMatch(/new animal/i);

    fireEvent.change(sire, { target: { value: 'keeper-buck' } });
    expect(warning()).toBeNull();

    fireEvent.change(sire, { target: { value: 'seed-sire' } });
    expect(warning()).not.toBeNull();
    fireEvent.change(sire, { target: { value: '' } });
    expect(warning()).toBeNull();
  });

  it('warns for a sample Dam and clears when the Dam changes to a keeper', () => {
    renderEditor();
    const dam = screen.getByLabelText(/^Dam/) as HTMLSelectElement;
    fireEvent.change(dam, { target: { value: 'seed-dam' } });
    expect(warning()?.textContent).toMatch(/sample delete group/i);
    fireEvent.change(dam, { target: { value: 'keeper-doe' } });
    expect(warning()).toBeNull();
  });

  it('does not warn when editing the sample animal itself', () => {
    renderEditor(seedSire);
    const dam = screen.getByLabelText(/^Dam/) as HTMLSelectElement;
    fireEvent.change(dam, { target: { value: 'seed-dam' } });
    expect(warning()).toBeNull();
  });

  it('warns on Edit Rabbit when a keeper animal already has a sample parent', () => {
    renderEditor(keeperChild);
    expect(warning()?.textContent).toMatch(/sample delete group/i);
  });

  it('does not warn for a built-in sample animal the keeper already edited', () => {
    const editedSeedSire = makeAnimal('seed-edited-sire', {
      name: 'Edited Sample Buck',
      sex: 'Male',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });
    render(
      <AnimalEditorModal
        initialAnimal={null}
        speciesProfile={speciesProfile}
        speciesAnimals={[editedSeedSire, keeperBuck, keeperDoe]}
        speciesCages={[]}
        animalCareLogs={[]}
        preferredUnit="lbs_oz"
        currencyCode="USD"
        defaultBreederName="Breeder"
        defaultOwnerName="Owner"
        onSave={vi.fn(async () => 'new-animal')}
        onDelete={vi.fn(async () => undefined)}
        onClose={vi.fn()}
      />
    );
    const sire = screen.getByLabelText(/^Sire/) as HTMLSelectElement;
    fireEvent.change(sire, { target: { value: 'seed-edited-sire' } });
    expect(warning()).toBeNull();
  });
});

describe('sample counts include an animal with a sample parent', () => {
  const snapshot = makeEmptySnapshot({
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals: [
      makeAnimal('seed-sire', { species: 'Rabbit', sex: 'Male' }),
      makeAnimal('keeper-child', { species: 'Rabbit', sireId: 'seed-sire' }),
    ],
  });

  it('shows the child in the banner, cleanup confirmation and backup warning, then drops it', () => {
    const { rerender } = render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );
    expect(screen.getByText(/Sample data: 2 records across 1 species/)).toBeTruthy();
    expect(screen.getByText(/2 sample animals/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /choose a species or all/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Remove all sample data/ }));
    expect(
      screen.getByText(/Remove 2 sample records \(2 sample animals\) across 1 species\?/)
    ).toBeTruthy();

    const nudges = render(<SampleDataNudges snapshot={snapshot} variant="export" />);
    expect(screen.getByText(/2 sample animals will be in this backup/)).toBeTruthy();
    nudges.unmount();

    const after = purgeSpeciesTestingDataPure(snapshot, 'Rabbit').nextSnapshot;
    rerender(
      <SampleDataNotice
        snapshot={after}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );
    expect(screen.queryByText(/Sample data: 2 records/)).toBeNull();
    expect(screen.queryByText(/2 sample animals/)).toBeNull();
  });
});

describe('sample parent reminder in Bench Quick Add', () => {
  it('warns when quick add selects a sample animal as parent', () => {
    render(
      <BenchQuickAddModal
        open
        onClose={vi.fn()}
        speciesProfile={speciesProfile}
        animals={animals}
        breedings={[]}
        cages={[]}
        weightUnit="kg"
        onSaveAnimal={vi.fn(async () => 'new-animal')}
        onCreated={vi.fn()}
      />
    );
    const sire = screen.getByLabelText(/^Sire/) as HTMLSelectElement;
    fireEvent.change(sire, { target: { value: 'seed-sire' } });
    expect(warning()?.textContent).toMatch(/sample delete group/i);
    fireEvent.change(sire, { target: { value: 'keeper-buck' } });
    expect(warning()).toBeNull();
  });
});
