// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * HANDOFF-B-B5: a Name + Ear Number skeleton saves in one press. A blank breed and variety/color
 * is allowed without a warning step for a new animal; clearing both on an edit also saves in one
 * press.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnimalEditorModal } from '../AnimalEditorModal';
import { makeCompactSampleSnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const snapshot = makeCompactSampleSnapshot();
const speciesProfile = makeSpeciesProfile('Rabbit');
const subject = snapshot.animals.find((animal) => animal.species === 'Rabbit')!;

function renderEditor(initialAnimal = null as typeof subject | null) {
  const onSave = vi.fn(async (_draft: { name: string; breed: string; variety: string }) => 'a-new');
  const onClose = vi.fn();
  render(
    <AnimalEditorModal
      initialAnimal={initialAnimal}
      speciesProfile={speciesProfile}
      speciesAnimals={snapshot.animals.filter((animal) => animal.species === 'Rabbit')}
      speciesCages={snapshot.cages.filter((cage) => cage.species === 'Rabbit')}
      animalCareLogs={snapshot.careLogs.filter((log) => log.species === 'Rabbit')}
      preferredUnit="lbs_oz"
      currencyCode="USD"
      defaultBreederName="Breeder"
      defaultOwnerName="Owner"
      onSave={onSave}
      onDelete={vi.fn(async () => undefined)}
      onClose={onClose}
    />
  );
  return { onSave, onClose };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HANDOFF-B-B5 quick animal skeleton save', () => {
  it('saves Add Rabbit with only Name + Ear Number in one press', async () => {
    const { onSave } = renderEditor(null);
    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Blank Kit' } });
    fireEvent.change(screen.getByLabelText('Ear Number'), { target: { value: 'NZR-301' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0]?.[0]).toMatchObject({
      name: 'Blank Kit',
      tattoo: 'NZR-301',
      breed: '',
      variety: '',
    });
    expect(screen.queryByText(/No breed or variety\/color/i)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Go Back' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save Anyway' })).toBeNull();
  });

  it('saves Edit Rabbit in one press when breed and variety are blank', async () => {
    const { onSave } = renderEditor({ ...subject, breed: '', variety: '' });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0]?.[0]).toMatchObject({ breed: '', variety: '' });
    expect(screen.queryByText(/No breed or variety\/color/i)).toBeNull();
  });

  it('does not warn when one of breed or variety is filled', async () => {
    const { onSave } = renderEditor(null);
    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Some Breed' } });
    fireEvent.change(screen.getByLabelText('Breed'), { target: { value: 'New Zealand' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(screen.queryByText(/will not show under a breed in herd viewing/i)).toBeNull();
  });
});
