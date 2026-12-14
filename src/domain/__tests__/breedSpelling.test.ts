/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * F10-4: one herd must hold one spelling per breed key. A keeper who types a spelling the herd
 * already uses (same trim + lowercase key) lands on the herd's spelling, not a second one.
 */

import { describe, expect, it } from 'vitest';
import { resolveHerdBreedSpelling } from '../breedSpelling';
import { listHerdBreeds } from '../../components/herd/herdSelectors';
import { makeAnimal } from './testFixtures';

describe('resolveHerdBreedSpelling', () => {
  it("lands a hand-typed spelling on the herd's spelling for the same breed key", () => {
    const herd = [makeAnimal('a1', { breed: 'New Zealand Red' })];
    expect(resolveHerdBreedSpelling(herd, 'new zealand red')).toBe('New Zealand Red');
    expect(resolveHerdBreedSpelling(herd, '  NEW ZEALAND RED  ')).toBe('New Zealand Red');
  });

  it('does not invent an alias between two different breed keys', () => {
    const herd = [makeAnimal('a1', { breed: 'New Zealand Red' })];
    expect(resolveHerdBreedSpelling(herd, 'New Zealand')).toBe('New Zealand');
  });

  it('keeps the record spelling it already has when editing an unchanged breed', () => {
    const herd = [
      makeAnimal('a1', { breed: 'New Zealand Red' }),
      makeAnimal('a2', { breed: 'new zealand red' }),
    ];
    expect(resolveHerdBreedSpelling(herd, 'new zealand red', 'New Zealand Red')).toBe(
      'New Zealand Red'
    );
  });

  it('keeps a new breed as typed when the herd has no match, and keeps empty empty', () => {
    const herd = [makeAnimal('a1', { breed: 'New Zealand Red' })];
    expect(resolveHerdBreedSpelling(herd, ' Rex ')).toBe('Rex');
    expect(resolveHerdBreedSpelling(herd, '   ')).toBe('');
  });

  it('groups two case spellings of one breed into one herd count', () => {
    const herd = [
      makeAnimal('a1', { breed: 'New Zealand Red' }),
      makeAnimal('a2', { breed: 'new zealand red' }),
    ];
    expect(listHerdBreeds(herd)).toEqual([{ breed: 'New Zealand Red', count: 2 }]);
  });
});
