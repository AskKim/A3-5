/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Small pure helpers exported from the species-data action units: dropping cached photo bytes for
 * removed animals, clearing selection ids that point at removed animals, and the parent-link
 * sentence wording.
 */
import { describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { SpeciesDataActionsDeps } from '../workspaceStore/speciesDataTypes';
import {
  clearSelectionForRemovedAnimals,
  clearedParentLinksSentence,
  forgetRemovedPhotos,
} from '../workspaceStore/speciesDataActionUnits';

describe('speciesDataActionUnits helpers', () => {
  it('forgets only the cached photos whose ids are gone from the next snapshot', () => {
    const previous = makeEmptySnapshot({
      animalPhotos: [
        { id: 'p1', animalId: 'a1' } as never,
        { id: 'p2', animalId: 'a1' } as never,
      ],
    });
    const next = makeEmptySnapshot({
      animalPhotos: [{ id: 'p1', animalId: 'a1' } as never],
    });
    const cache = new Map<string, string>([
      ['p1', 'one'],
      ['p2', 'two'],
      ['p3', 'three'],
    ]);
    const deps = { photoCacheRef: { current: cache } } as unknown as SpeciesDataActionsDeps;

    forgetRemovedPhotos(deps, previous, next);

    expect(cache.has('p1')).toBe(true);
    expect(cache.has('p2')).toBe(false);
    expect(cache.has('p3')).toBe(true);
  });

  it('clears selected and pedigree ids only when the removed animals own them', () => {
    const setSelectedAnimalId = vi.fn();
    const setPedigreeAnimalId = vi.fn();
    const deps = {
      selectedAnimalId: 'a1',
      pedigreeAnimalId: 'a2',
      setSelectedAnimalId,
      setPedigreeAnimalId,
    } as unknown as SpeciesDataActionsDeps;

    clearSelectionForRemovedAnimals(deps, new Set(['a1']));

    expect(setSelectedAnimalId).toHaveBeenCalledWith(null);
    expect(setPedigreeAnimalId).not.toHaveBeenCalled();

    clearSelectionForRemovedAnimals(deps, new Set(['a2']));
    expect(setPedigreeAnimalId).toHaveBeenCalledWith(null);
  });

  it('keeps a selection that does not point at a removed animal', () => {
    const setSelectedAnimalId = vi.fn();
    const setPedigreeAnimalId = vi.fn();
    const deps = {
      selectedAnimalId: 'a9',
      pedigreeAnimalId: 'a8',
      setSelectedAnimalId,
      setPedigreeAnimalId,
    } as unknown as SpeciesDataActionsDeps;

    clearSelectionForRemovedAnimals(deps, new Set(['a1']));

    expect(setSelectedAnimalId).not.toHaveBeenCalled();
    expect(setPedigreeAnimalId).not.toHaveBeenCalled();
  });

  it('words cleared parent links only when at least one link was cleared', () => {
    expect(clearedParentLinksSentence(0)).toBe('');
    expect(clearedParentLinksSentence(1)).toBe(' Cleared 1 sample parent link on real animals.');
    expect(clearedParentLinksSentence(3)).toBe(' Cleared 3 sample parent links on real animals.');
  });

  it('handles a missing photo cache and a snapshot with no photos', () => {
    const deps = { photoCacheRef: { current: new Map() } } as unknown as SpeciesDataActionsDeps;
    const previous = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    expect(() => forgetRemovedPhotos(deps, previous, makeEmptySnapshot())).not.toThrow();
  });
});
