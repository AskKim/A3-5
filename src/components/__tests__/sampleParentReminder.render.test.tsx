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

function pickParent(label: RegExp, candidate: Animal) {
  fireEvent.change(screen.getByLabelText(label), { target: { value: candidate.name } });
  fireEvent.click(screen.getByRole('option', { name: new RegExp(candidate.name) }));
}

function clearParent(label: RegExp) {
  const input = screen.getByLabelText(label);
  fireEvent.focus(input);
  fireEvent.click(screen.getByRole('option', { name: /Unknown or outside herd/ }));
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('sample parent reminder in Add/Edit Rabbit', () => {
  it('warns immediately for a sample Sire and clears for a keeper Sire or Unknown', () => {
    renderEditor();
    expect(screen.getByLabelText(/^Sire/)).toBeTruthy();
    expect(warning()).toBeNull();

    pickParent(/^Sire/, seedSire);
    const text = warning()?.textContent || '';
    expect(text).toMatch(/sample data too/i);
    expect(text).toMatch(/sample parent/i);
    expect(text).toMatch(/save it as your own/i);

    pickParent(/^Sire/, keeperBuck);
    expect(warning()).toBeNull();

    pickParent(/^Sire/, seedSire);
    expect(warning()).not.toBeNull();
    clearParent(/^Sire/);
    expect(warning()).toBeNull();
  });

  it('warns for a sample Dam and clears when the Dam changes to a keeper', () => {
    renderEditor();
    pickParent(/^Dam/, seedDam);
    expect(warning()?.textContent).toMatch(/remove the sample parent/i);
    pickParent(/^Dam/, keeperDoe);
    expect(warning()).toBeNull();
  });

  it('does not warn when editing the sample animal itself', () => {
    renderEditor(seedSire);
    pickParent(/^Dam/, seedDam);
    expect(warning()).toBeNull();
  });

  it('warns on Edit Rabbit when a keeper animal already has a sample parent', () => {
    renderEditor(keeperChild);
    expect(warning()?.textContent).toMatch(/remove the sample parent/i);
  });

  it('still warns for a built-in sample animal the keeper already edited', () => {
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
    pickParent(/^Sire/, editedSeedSire);
    // Sample animals are always sample animals; editing the parent does not unflag offspring.
    expect(warning()?.textContent).toMatch(/sample data too/i);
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

  it('shows the child in the banner, cleanup confirmation and backup warning, then stops flagging it', () => {
    const { rerender } = render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );
    expect(screen.getByText(/Sample data: 1 records across 1 species/)).toBeTruthy();
    expect(screen.getByText(/1 sample animals/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /choose a species or all/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Remove all sample data/ }));
    expect(
      screen.getByText(/Remove 1 sample records \(1 sample animals\) across 1 species\?/)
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
    expect(screen.queryByText(/Sample data: 1 records/)).toBeNull();
    expect(screen.queryByText(/1 sample animals/)).toBeNull();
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
    expect(warning()?.textContent).toMatch(/remove the sample parent/i);
    fireEvent.change(sire, { target: { value: 'keeper-buck' } });
    expect(warning()).toBeNull();
  });
});
