/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import {
  describeSkippedImportedAnimals,
  isIdentifiableImportedAnimal,
  partitionIdentifiableImportedAnimals,
} from '../importedAnimalCompleteness';

describe('importedAnimalCompleteness — an incoming record has to name its animal', () => {
  it('keeps a record with a name or a tattoo and skips the anonymous one', () => {
    expect(isIdentifiableImportedAnimal({ name: 'Clover', tattoo: '' })).toBe(true);
    expect(isIdentifiableImportedAnimal({ name: '   ', tattoo: 'A-12' })).toBe(true);
    // The audit's failing record: `{ id, species }` installed cleanly and rendered as "Unnamed".
    expect(isIdentifiableImportedAnimal({ name: '', tattoo: '' })).toBe(false);
    expect(isIdentifiableImportedAnimal({})).toBe(false);

    const { kept, skipped } = partitionIdentifiableImportedAnimals([
      { id: 'a', name: 'Clover' },
      { id: 'b' },
      { id: 'c', tattoo: 'A-12' },
    ]);
    expect(kept.map((animal) => animal.id)).toEqual(['a', 'c']);
    expect(skipped.map((animal) => animal.id)).toEqual(['b']);
  });

  it('words the skip count once, and not at all when nothing was skipped', () => {
    expect(describeSkippedImportedAnimals(0)).toBeNull();
    expect(describeSkippedImportedAnimals(1)).toContain('1 imported record skipped');
    expect(describeSkippedImportedAnimals(3)).toContain('3 imported records skipped');
  });
});
