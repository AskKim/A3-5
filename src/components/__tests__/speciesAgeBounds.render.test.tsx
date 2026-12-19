// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * SPECIES-AGE-BOUNDS-1: the non-blocking species age warning beside Save on Add Rabbit and
 * Edit Rabbit, and its absence for a plausible long-lived animal.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnimalEditorModal } from '../AnimalEditorModal';
import { makeAnimal, makeCompactSampleSnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { todayDateIso } from '../../domain/models/helpers';

const snapshot = makeCompactSampleSnapshot();
const rabbitProfile = makeSpeciesProfile('Rabbit');
const rabbit = snapshot.animals.find((animal) => animal.species === 'Rabbit')!;

function renderEditor(
  initialAnimal: typeof rabbit | null = null,
  speciesProfile = rabbitProfile
) {
  const onSave = vi.fn(async (_draft: { name: string; birthDateIso: string; species: string }) => null);
  render(
    <AnimalEditorModal
      initialAnimal={initialAnimal}
      speciesProfile={speciesProfile}
      speciesAnimals={snapshot.animals.filter((animal) => animal.species === speciesProfile.name)}
      speciesCages={snapshot.cages.filter((cage) => cage.species === speciesProfile.name)}
      animalCareLogs={snapshot.careLogs.filter((log) => log.species === speciesProfile.name)}
      preferredUnit="lbs_oz"
      currencyCode="USD"
      defaultBreederName="Breeder"
      defaultOwnerName="Owner"
      onSave={onSave}
      onDelete={vi.fn(async () => undefined)}
      onClose={vi.fn()}
    />
  );
  return { onSave };
}

function setBirthDate(iso: string) {
  const picker = document.querySelector('input[type="date"]') as HTMLInputElement;
  fireEvent.change(picker, { target: { value: iso } });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('SPECIES-AGE-BOUNDS-1 animal editor age warning', () => {
  it('warns beside Save for Add Rabbit born in 2001, and saving still goes through', async () => {
    const { onSave } = renderEditor(null);
    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Old Kit' } });
    fireEvent.change(screen.getByLabelText('Breed'), { target: { value: 'New Zealand' } });
    setBirthDate('2001-01-01');

    const warning = screen.getByText(/older than the species maximum age/i);
    expect(warning.textContent).toContain('Check the birth date or the species.');
    expect(warning.closest('[data-dialog-footer]')).not.toBeNull();
    expect(warning.closest('[data-dialog-footer]')?.contains(
      screen.getByRole('button', { name: 'Save Rabbit' })
    )).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0]?.[0]).toMatchObject({
      birthDateIso: '2001-01-01',
      species: 'Rabbit',
    });
  });

  it('warns for Edit Rabbit born in 2001 and clears when the date is fixed', () => {
    renderEditor({ ...rabbit, birthDateIso: '2001-01-01', status: 'Active', archived: false });
    expect(screen.getByText(/older than the species maximum age/i)).toBeTruthy();
    expect(screen.getByText(/marked Active/i)).toBeTruthy();

    setBirthDate('2024-01-15');
    expect(screen.queryByText(/older than the species maximum age/i)).toBeNull();
  });

  it('does not warn for a 31-year-old pony', () => {
    const horseProfile = makeSpeciesProfile('Horse');
    const year = Number(todayDateIso().slice(0, 4)) - 31;
    const pony = makeAnimal('a-pony', {
      name: 'Old Pony',
      species: 'Horse',
      birthDateIso: `${year}-01-01`,
      status: 'Active',
    });
    renderEditor(pony, horseProfile);
    expect(screen.queryByText(/older than the species maximum age/i)).toBeNull();
    expect(screen.queryByText(/negative age/i)).toBeNull();
  });
});
