// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behavioural paths for SpeciesMigrationModal: custom targets, same-species rejection, preview
 * counts, bulk migration copy, expandable animal list, confirm errors and close actions.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesMigrationModal } from '../SpeciesMigrationModal';
import type { CareLog, ShowEvent, WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const TS = '2026-01-01T00:00:00.000Z';

function makeSnapshot(animals = [
  makeAnimal('a1', { name: 'Maple', species: 'Rabbit', sex: 'Female', tattoo: 'M-1' }),
  makeAnimal('a2', { name: 'Juniper', species: 'Rabbit', sex: 'Male', status: 'Junior' }),
  makeAnimal('a3', { name: 'Willow', species: 'Rabbit', sex: 'Female', status: 'Retired' }),
]): WorkspaceSnapshot {
  return makeEmptySnapshot({
    speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
    animals,
    ...(animals[0]
      ? {
          careLogs: [
            {
              id: 'log-1',
              species: 'Rabbit',
              animalId: animals[0].id,
              dateIso: '2026-01-01',
              type: 'Show / Leg',
              title: 'Checkup',
              weightGrams: 0,
              showLegEarned: true,
              notes: '',
              createdAt: TS,
              updatedAt: TS,
            } as CareLog,
          ],
          shows: [
            {
              id: 'show-1',
              species: 'Rabbit',
              name: 'Fair',
              location: 'Hall',
              sanctioningBody: 'ARBA',
              eventDateIso: '2026-02-01',
              entryDeadlineIso: '',
              enteredAnimalIds: [animals[0].id],
              results: [],
              notes: '',
              createdAt: TS,
              updatedAt: TS,
            } as ShowEvent,
          ],
        }
      : {}),
  });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('SpeciesMigrationModal paths', () => {
  it('rejects a custom target that matches the source, then migrates to a valid custom target', async () => {
    const onConfirmMigrate = vi.fn(async () => undefined);
    const onClose = vi.fn();
    render(
      <SpeciesMigrationModal
        snapshot={makeSnapshot()}
        sourceSpecies="Rabbit"
        directAnimalIds={['a1']}
        mode="single"
        onConfirmMigrate={onConfirmMigrate}
        onClose={onClose}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Or type a custom species' }));
    const input = screen.getByPlaceholderText(/Swine \/ Pig/);
    fireEvent.change(input, { target: { value: 'Rabbit' } });
    expect(screen.getByText('Target species must be different from Rabbit.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Review & Confirm Migration/ })).toHaveProperty(
      'disabled',
      true
    );
    fireEvent.click(screen.getByRole('button', { name: /Review & Confirm Migration/ }));

    fireEvent.click(screen.getByRole('button', { name: 'Pick from species list' }));
    expect(screen.getByLabelText('Target Livestock Species')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Target Livestock Species'), {
      target: { value: 'Goat' },
    });
    fireEvent.change(screen.getByLabelText(/Include connected pedigree family/), {
      target: { checked: true },
    });
    fireEvent.change(screen.getByLabelText(/Include connected pedigree family/), {
      target: { checked: false },
    });
    fireEvent.click(screen.getByRole('button', { name: 'View all (1)' }));
    expect(screen.getByRole('region', { name: 'All animals included in this migration' })).toBeTruthy();
    expect(screen.getByText('Maple (M-1)')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Hide list' }));

    fireEvent.click(screen.getByRole('button', { name: /Review & Confirm Migration/ }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm & Migrate to Goat/ }));

    await waitFor(() => expect(onConfirmMigrate).toHaveBeenCalledTimes(1));
    expect(onConfirmMigrate).toHaveBeenCalledWith(['a1'], 'Goat', {
      migrateEntireSpecies: false,
      sourceSpeciesName: 'Rabbit',
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows a failure message when migration rejects and allows navigating back and closing', async () => {
    const onConfirmMigrate = vi.fn(async () => {
      throw new Error('disk full');
    });
    const onClose = vi.fn();
    render(
      <SpeciesMigrationModal
        snapshot={makeSnapshot()}
        sourceSpecies="Rabbit"
        directAnimalIds={['a1']}
        mode="single"
        onConfirmMigrate={onConfirmMigrate}
        onClose={onClose}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Review & Confirm Migration/ }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm & Migrate to Goat/ }));
    expect(
      await screen.findByText(
        'Could not migrate the selected records. Check your device storage, then try again.'
      )
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('button', { name: /Review & Confirm Migration/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    cleanup();

    const secondClose = vi.fn();
    render(
      <SpeciesMigrationModal
        snapshot={makeSnapshot()}
        sourceSpecies="Rabbit"
        directAnimalIds={['a1']}
        mode="single"
        onConfirmMigrate={vi.fn()}
        onClose={secondClose}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Close migration modal' }));
    expect(secondClose).toHaveBeenCalledTimes(1);
  });

  it('shows bulk-all status breakdown, record preview, long animal list and created-target copy', () => {
    const animals = Array.from({ length: 8 }, (_, index) =>
      makeAnimal(`bulk-${index}`, {
        name: `Animal ${index + 1}`,
        species: 'Rabbit',
        sex: index % 2 === 0 ? 'Female' : 'Male',
        status: index === 0 ? 'Kit' : index === 1 ? 'Junior' : 'Active',
        tattoo: index % 2 === 0 ? `T-${index}` : '',
      })
    );
    const snapshot = makeSnapshot(animals);
    render(
      <SpeciesMigrationModal
        snapshot={snapshot}
        sourceSpecies="Rabbit"
        directAnimalIds={[]}
        mode="bulk-all"
        onConfirmMigrate={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText(/Migrate All Rabbit \(8 Animals \+ All Records\)/)).toBeTruthy();
    expect(screen.getByText(/Moving ALL 8 Rabbit animals/)).toBeTruthy();
    expect(screen.getByText(/Statuses included:/)).toBeTruthy();
    expect(screen.getByText(/and 2 more/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Review & Confirm Migration/ }));
    expect(screen.getByText(/100% of Rabbit animals across ALL statuses/)).toBeTruthy();
    expect(screen.getByText(/Linked records moving:/)).toBeTruthy();
    expect(screen.getAllByText('Animal 8').length).toBeGreaterThan(0);
    cleanup();

    // Bulk-all with zero matching animals shows the 'all' fallback in the confirm summary.
    const noAnimals = makeSnapshot([]);
    render(
      <SpeciesMigrationModal
        snapshot={noAnimals}
        sourceSpecies="Rabbit"
        directAnimalIds={[]}
        mode="bulk-all"
        onConfirmMigrate={vi.fn()}
        onClose={vi.fn()}
      />
    );
    expect(screen.getByText(/Migrate All Rabbit \(0 Animals \+ All Records\)/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Review & Confirm Migration/ })).toBeTruthy();
  });

  it('groups hidden-module counts quietly and never names hidden features in the preview (IDEA-233)', async () => {
    render(
      <SpeciesMigrationModal
        snapshot={makeSnapshot()}
        sourceSpecies="Rabbit"
        directAnimalIds={['a1']}
        mode="single"
        onConfirmMigrate={vi.fn()}
        onClose={vi.fn()}
      />
    );

    // Configure preview: the hidden shows record is counted as one grouped record, and no show UI is named.
    expect(document.body.textContent).toContain(
      '1 record from hidden modules will also move — nothing is lost.'
    );
    expect(document.body.textContent).not.toContain('show entry');

    fireEvent.click(screen.getByRole('button', { name: /Review & Confirm Migration/ }));
    expect(document.body.textContent).toContain('Linked records moving:');
    expect(document.body.textContent).toContain(
      '1 record from hidden modules will also move — nothing is lost.'
    );
    expect(document.body.textContent).not.toContain('show entry');
    expect(document.body.textContent).not.toContain('show entries');
  });

  it('expands a multi-select pedigree family with relatives and shows split warnings', () => {
    const sire = makeAnimal('sire', { name: 'Sire', sex: 'Male', species: 'Rabbit', tattoo: '' });
    const dam = makeAnimal('dam', { name: 'Dam', sex: 'Female', species: 'Rabbit' });
    const kit = makeAnimal('kit', {
      name: 'Kit',
      sex: 'Female',
      species: 'Rabbit',
      sireId: 'sire',
      damId: 'dam',
    });
    const coParent = makeAnimal('coparent', { name: 'Other', sex: 'Male', species: 'Rabbit' });
    const kit2 = makeAnimal('kit2', {
      name: 'Kit Two',
      sex: 'Female',
      species: 'Rabbit',
      sireId: 'kit',
      damId: 'coparent',
    });
    const snapshot = makeSnapshot([sire, dam, kit, coParent, kit2]);
    render(
      <SpeciesMigrationModal
        snapshot={snapshot}
        sourceSpecies="Rabbit"
        directAnimalIds={['kit']}
        mode="multi-select"
        onConfirmMigrate={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText(/Migrate \d+ Animals/)).toBeTruthy();
    expect(screen.getByText(/Parents\/ancestors/)).toBeTruthy();
    expect(screen.getByText(/Offspring\/descendants/)).toBeTruthy();
    expect(screen.getByText(/Linked co-parents/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Review & Confirm Migration/ }));
    expect(document.body.textContent).toContain('connected pedigree relatives');
  });
});
