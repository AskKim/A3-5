// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The animal editor's form state now lives in `useAnimalEditorForm`, so the reducer owns the
 * initial values and the setters the modal used to get from `useState`.
 */

import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { buildAnimalEditorFormState, useAnimalEditorForm } from '../animalEditor/useAnimalEditorForm';

const snapshot = buildFullPredefinedSampleSnapshot();
const speciesProfile = makeSpeciesProfile('Rabbit');
const subject = snapshot.animals.find((animal) => animal.species === 'Rabbit') ?? null;
const speciesAnimals = snapshot.animals.filter((animal) => animal.species === 'Rabbit');

function init(initialAnimal = subject) {
  return {
    initialAnimal,
    speciesProfile,
    speciesAnimals,
    forcedSex: undefined,
    defaultPrefix: '',
    defaultBreederName: 'Breeder',
    defaultOwnerName: 'Owner',
    preferredUnit: 'lbs_oz' as const,
  };
}

describe('useAnimalEditorForm', () => {
  it('seeds the form from the edited animal', () => {
    expect(subject).not.toBeNull();
    const state = buildAnimalEditorFormState(init());
    expect(state.name).toBe(subject?.name);
    expect(state.tattoo).toBe(subject?.tattoo || '');
    expect(state.status).toBe(subject?.status);
    expect(state.suspectedCarrierOf).toEqual(subject?.suspectedCarrierOf ?? []);
  });

  it('starts a new animal from the species defaults', () => {
    const state = buildAnimalEditorFormState(init(null));
    expect(state.name).toBe('');
    expect(state.status).toBe('Active');
    // F10-4: no invented breed default; the Breed box starts empty.
    expect(state.breed).toBe('');
    expect(state.legsCount).toBe('0');
  });

  it('sets a field without touching its neighbours, and accepts an updater', () => {
    const { result } = renderHook(() => useAnimalEditorForm(init()));
    const originalTattoo = result.current.tattoo;

    act(() => result.current.setName('Renamed In Test'));
    expect(result.current.name).toBe('Renamed In Test');
    expect(result.current.tattoo).toBe(originalTattoo);

    act(() => result.current.setSuspectedCarrierOf((prev) => [...prev, 'Test Trait']));
    expect(result.current.suspectedCarrierOf).toContain('Test Trait');
  });

  it('keeps setters stable across renders so memoised children do not churn', () => {
    const { result, rerender } = renderHook(() => useAnimalEditorForm(init()));
    const first = result.current.setName;
    rerender();
    expect(result.current.setName).toBe(first);
  });
});
