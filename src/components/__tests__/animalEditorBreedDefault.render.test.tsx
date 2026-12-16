// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * F10-4: Add Rabbit must not pre-fill a breed spelling the herd does not use, and a hand-typed
 * spelling of a breed already in the herd must save as the herd's one spelling.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnimalEditorModal } from '../AnimalEditorModal';
import { listHerdBreeds } from '../herd/herdSelectors';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { buildAnimalEditorFormState } from '../animalEditor/useAnimalEditorForm';

const speciesProfile = makeSpeciesProfile('Rabbit');
const redDoe = makeAnimal('a-doe', {
  name: 'Cedar',
  sex: 'Female',
  breed: 'New Zealand Red',
  variety: '',
});
const zealandDoe = makeAnimal('a-nz', {
  name: 'Fern',
  sex: 'Female',
  breed: 'New Zealand',
  variety: '',
});

function renderEditor(
  initialAnimal = null as ReturnType<typeof makeAnimal> | null,
  herd: ReturnType<typeof makeAnimal>[] = [redDoe]
) {
  const onSave = vi.fn(async (_draft: AnimalSaveDraft) => 'a-new');
  render(
    <AnimalEditorModal
      initialAnimal={initialAnimal}
      speciesProfile={speciesProfile}
      speciesAnimals={herd}
      speciesCages={[]}
      animalCareLogs={[]}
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

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Add Rabbit breed default (F10-4)', () => {
  it('starts the Breed box empty and adds no breed chip that splits the herd count', () => {
    const state = buildAnimalEditorFormState({
      initialAnimal: null,
      speciesProfile,
      speciesAnimals: [redDoe],
      defaultPrefix: '',
      defaultBreederName: 'Breeder',
      defaultOwnerName: 'Owner',
      preferredUnit: 'lbs_oz',
    });
    expect(state.breed).toBe('');

    const savedNew = makeAnimal('a-new', { breed: state.breed });
    expect(listHerdBreeds([redDoe, savedNew])).toEqual([
      { breed: 'New Zealand Red', count: 1 },
    ]);
  });

  it("saves a hand-typed spelling in the herd's one spelling", async () => {
    const { onSave } = renderEditor(null);
    expect((screen.getByLabelText('Breed') as HTMLInputElement).value).toBe('');

    fireEvent.change(screen.getByLabelText('Animal Name *'), {
      target: { value: 'New Kit' },
    });
    fireEvent.change(screen.getByLabelText('Breed'), {
      target: { value: 'new zealand red' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save this rabbit' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].breed).toBe('New Zealand Red');
  });
});

describe('Add form breed variety warning (2026-12-14 ruling)', () => {
  it('warns on the Add form when the typed breed is a variety of a herd breed and names it', () => {
    renderEditor(null, [zealandDoe]);
    fireEvent.change(screen.getByLabelText('Animal Name *'), {
      target: { value: 'New Kit' },
    });
    fireEvent.change(screen.getByLabelText('Breed'), {
      target: { value: 'New Zealand Red' },
    });

    expect(screen.getByRole('note').textContent).toContain('Did you mean New Zealand?');
  });

  it('shows no warning for a recognised herd breed or an unrelated breed', () => {
    renderEditor(null, [zealandDoe]);
    fireEvent.change(screen.getByLabelText('Breed'), { target: { value: 'new zealand' } });
    expect(screen.queryByRole('note')).toBeNull();

    fireEvent.change(screen.getByLabelText('Breed'), { target: { value: 'Holland Lop' } });
    expect(screen.queryByRole('note')).toBeNull();
  });

  it('still saves the typed breed while the warning shows', async () => {
    const { onSave } = renderEditor(null, [zealandDoe]);
    fireEvent.change(screen.getByLabelText('Animal Name *'), {
      target: { value: 'New Kit' },
    });
    fireEvent.change(screen.getByLabelText('Breed'), {
      target: { value: 'New Zealand Red' },
    });
    expect(screen.getByRole('note').textContent).toContain('Did you mean New Zealand?');

    fireEvent.click(screen.getByRole('button', { name: 'Save this rabbit' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].breed).toBe('New Zealand Red');
  });
});
