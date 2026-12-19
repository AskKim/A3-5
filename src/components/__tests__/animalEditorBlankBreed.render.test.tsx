// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * BLANK-BREED-SAVE-GUIDE-1: Add and Edit Rabbit ask before saving an animal with no breed and no
 * variety/color, say what it costs, and never block the keeper's choice.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnimalEditorModal } from '../AnimalEditorModal';
import { makeCompactSampleSnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const snapshot = makeCompactSampleSnapshot();
const speciesProfile = makeSpeciesProfile('Rabbit');
const subject = snapshot.animals.find((animal) => animal.species === 'Rabbit')!;

function renderEditor(initialAnimal = null as typeof subject | null) {
  const onSave = vi.fn(async (_draft: { name: string; breed: string; variety: string }) => null);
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

describe('BLANK-BREED-SAVE-GUIDE-1 blank breed save warning', () => {
  it('warns on Add Rabbit with a blank breed and variety, and does not save yet', async () => {
    const { onSave } = renderEditor(null);
    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Blank Kit' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    expect(onSave).not.toHaveBeenCalled();
    expect(
      screen.getByText(/will not show under a breed in herd viewing/i)
    ).toBeTruthy();
    expect(screen.getByText(/left out of breed pedigrees/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Go Back' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save Anyway' })).toBeTruthy();
  });

  it('keeps the warning visible until Go Back or Save Anyway, and leaves the keeper choice intact', async () => {
    const { onSave } = renderEditor(null);
    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Blank Kit' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    // Still there on a later render/update, with no silent breed filled in.
    expect((screen.getByLabelText('Breed') as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText('Variety / Color') as HTMLInputElement).value).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Go Back' }));
    expect(screen.queryByText(/will not show under a breed in herd viewing/i)).toBeNull();
    expect(onSave).not.toHaveBeenCalled();
    expect((screen.getByLabelText('Breed') as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText('Variety / Color') as HTMLInputElement).value).toBe('');

    // Asking again shows the same warning; Save Anyway saves exactly the blanks chosen.
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    expect(screen.getByText(/will not show under a breed in herd viewing/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save Anyway' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0]?.[0]).toMatchObject({ breed: '', variety: '' });
  });

  it('warns on Edit Rabbit when both breed and variety are cleared, and saves only on Save Anyway', async () => {
    const { onSave } = renderEditor({ ...subject, breed: '', variety: '' });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText(/will not show under a breed in herd viewing/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save Anyway' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0]?.[0]).toMatchObject({ breed: '', variety: '' });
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
