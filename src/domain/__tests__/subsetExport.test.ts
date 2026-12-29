/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the subset export keeps only chosen animals and their ancestors,
 * handles parent loops, reports missing parents honestly, keeps sample records intact and never
 * changes the herd.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Focused Vitest suite for WO-56 `src/domain/subsetExport.ts`.
 */
import { describe, expect, it } from 'vitest';
import type { Animal, AnimalPhoto } from '../models';
import { isSampleTestingId } from '../models';
import {
  ANIMAL_SUBSET_FORMAT_ID,
  buildAnimalSubsetExport,
  collectAnimalSubsetWithAncestors,
} from '../subsetExport';
import { makeAnimal } from './testFixtures';

function photo(id: string, animalId: string): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId,
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.png`,
    mimeType: 'image/png',
    width: 10,
    height: 10,
    originalBytes: 100,
    storedBytes: 50,
    thumbnailDataUrl: 'data:image/png;base64,AA==',
    dataUrl: 'data:image/png;base64,AA==',
    createdAt: '2026-06-01T12:00:00.000Z',
    updatedAt: '2026-06-01T12:00:00.000Z',
  };
}

describe('collectAnimalSubsetWithAncestors', () => {
  it('returns nothing for zero selected ids', () => {
    const herd = [makeAnimal('a-1')];
    expect(collectAnimalSubsetWithAncestors(herd, [])).toEqual({
      animals: [],
      includedAncestorCount: 0,
      missingAncestorIds: [],
    });
  });

  it('collects selected animals plus their shared ancestor chain, deterministically', () => {
    const herd = [
      makeAnimal('sire-1', { name: 'Sire' }),
      makeAnimal('dam-1', { name: 'Dam' }),
      makeAnimal('grand-1', { name: 'Grandsire' }),
      makeAnimal('a-1', { sireId: 'sire-1', damId: 'dam-1' }),
      makeAnimal('a-2', { sireId: 'sire-1' }),
      makeAnimal('unrelated', { name: 'Stranger' }),
    ];
    herd[0] = { ...herd[0]!, sireId: 'grand-1' };

    const result = collectAnimalSubsetWithAncestors(herd, ['a-2', 'a-1']);

    expect(result.animals.map((a) => a.id)).toEqual(['a-1', 'a-2', 'dam-1', 'grand-1', 'sire-1']);
    expect(result.includedAncestorCount).toBe(3);
    expect(result.missingAncestorIds).toEqual([]);
    expect(result.animals.some((a) => a.id === 'unrelated')).toBe(false);
  });

  it('is cycle-safe when parents link back into a loop', () => {
    const herd = [
      makeAnimal('a-1', { sireId: 'a-2', damId: 'a-2' }),
      makeAnimal('a-2', { sireId: 'a-1', damId: 'a-1' }),
    ];
    const result = collectAnimalSubsetWithAncestors(herd, ['a-1']);
    expect(result.animals.map((a) => a.id)).toEqual(['a-1', 'a-2']);
    expect(result.includedAncestorCount).toBe(1);
    expect(result.missingAncestorIds).toEqual([]);

    // Self-parent loops also stop.
    const selfLoop = [makeAnimal('a-1', { sireId: 'a-1', damId: 'a-1' })];
    expect(collectAnimalSubsetWithAncestors(selfLoop, ['a-1']).animals.map((a) => a.id)).toEqual([
      'a-1',
    ]);
  });

  it('reports missing ancestor ids once, sorted, while keeping the found ones', () => {
    const herd = [
      makeAnimal('a-1', { sireId: 'ghost-sire', damId: 'sire-1' }),
      makeAnimal('a-2', { sireId: 'ghost-sire', damId: 'ghost-dam' }),
      makeAnimal('sire-1'),
    ];
    const result = collectAnimalSubsetWithAncestors(herd, ['a-1', 'a-2']);
    expect(result.animals.map((a) => a.id)).toEqual(['a-1', 'a-2', 'sire-1']);
    expect(result.includedAncestorCount).toBe(1);
    expect(result.missingAncestorIds).toEqual(['ghost-dam', 'ghost-sire']);
  });

  it('honours maxGenerations depth', () => {
    const herd = [
      makeAnimal('great', { name: 'Great' }),
      makeAnimal('grand', { sireId: 'great' }),
      makeAnimal('parent', { sireId: 'grand' }),
      makeAnimal('child', { sireId: 'parent' }),
    ];
    const one = collectAnimalSubsetWithAncestors(herd, ['child'], 1);
    expect(one.animals.map((a) => a.id)).toEqual(['child', 'parent']);
    const two = collectAnimalSubsetWithAncestors(herd, ['child'], 2);
    expect(two.animals.map((a) => a.id)).toEqual(['child', 'grand', 'parent']);
    expect(collectAnimalSubsetWithAncestors(herd, ['child'], 0).animals.map((a) => a.id)).toEqual([
      'child',
    ]);
  });

  it('preserves sample animal flags and never mutates the herd', () => {
    const sampleSire = makeAnimal('seed-sire-1', { name: 'Sample Sire' });
    const sampleChild = makeAnimal('seed-rabbit-1', { sireId: 'seed-sire-1' });
    const herd: Animal[] = [sampleSire, sampleChild];
    const before = JSON.stringify(herd);

    const result = collectAnimalSubsetWithAncestors(herd, ['seed-rabbit-1']);

    expect(result.animals.every((a) => isSampleTestingId(a.id))).toBe(true);
    expect(result.animals.find((a) => a.id === 'seed-rabbit-1')).toBe(sampleChild);
    expect(JSON.stringify(herd)).toBe(before);
  });
});

describe('buildAnimalSubsetExport', () => {
  it('writes a clearly labelled subset JSON with only the selected animals and ancestors', () => {
    const herd = [
      makeAnimal('sire-1'),
      makeAnimal('a-1', { sireId: 'sire-1' }),
      makeAnimal('a-2', { sireId: 'sire-1' }),
      makeAnimal('unrelated', { name: 'Other' }),
    ];
    const file = buildAnimalSubsetExport(herd, ['a-1', 'a-2'], {
      workspaceName: 'My Barn',
      exportedAtIsoUtc: '2026-06-01T12:00:00.000Z',
      includePhotos: false,
    });
    const raw = JSON.parse(file.content) as {
      format: string;
      transferShape: string;
      warning: string;
      selectedCount: number;
      ancestorCount: number;
      animals: Animal[];
      animalPhotos?: unknown[];
    };

    expect(raw.format).toBe(ANIMAL_SUBSET_FORMAT_ID);
    expect(raw.transferShape).toBe('animal-subset');
    expect(raw.warning).toContain('Portable Animal Subset Share');
    expect(raw.selectedCount).toBe(2);
    expect(raw.ancestorCount).toBe(1);
    expect(raw.animals.map((a) => a.id)).toEqual(['a-1', 'a-2', 'sire-1']);
    expect(raw.animals.some((a) => a.id === 'unrelated')).toBe(false);
    expect(raw.animalPhotos).toBeUndefined();
    expect(file.filename).toBe('my-barn-animal-subset-3-animals.json');
    expect(file.photoCount).toBe(0);
  });

  it('keeps photos only for included animals when the keeper opts in, and omits them otherwise', () => {
    const herd = [makeAnimal('a-1', { sireId: 'sire-1' }), makeAnimal('sire-1'), makeAnimal('other')];
    const photos = [photo('p-a1', 'a-1'), photo('p-sire', 'sire-1'), photo('p-other', 'other')];

    const without = buildAnimalSubsetExport(herd, ['a-1'], {
      includePhotos: false,
      photos,
      exportedAtIsoUtc: '2026-06-01T12:00:00.000Z',
    });
    expect((JSON.parse(without.content) as { animalPhotos?: unknown[] }).animalPhotos).toBeUndefined();

    const withPhotos = buildAnimalSubsetExport(herd, ['a-1'], {
      includePhotos: true,
      photos,
      exportedAtIsoUtc: '2026-06-01T12:00:00.000Z',
    });
    const raw = JSON.parse(withPhotos.content) as { animalPhotos: AnimalPhoto[]; includesPhotos: boolean };
    expect(raw.includesPhotos).toBe(true);
    expect(raw.animalPhotos.map((p) => p.id)).toEqual(['p-a1', 'p-sire']);
    expect(withPhotos.photoCount).toBe(2);
  });
});
