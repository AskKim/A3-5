/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import type { Animal } from '../models';
import {
  analyzeRepeatedAncestors,
  linebreedingBadgeLabel,
  MAX_LINEBREEDING_GENERATIONS,
} from '@askkim/pedigree-charts';
import { makeAnimal } from './testFixtures';

function animal(id: string, overrides: Partial<Animal> = {}): Animal {
  return makeAnimal(id, overrides);
}

function byId(list: Animal[]): Map<string, Animal> {
  return new Map(list.map((entry) => [entry.id, entry]));
}

describe('Linebreeding Map analyzer', () => {
  it('counts repeated ancestors on the Sire and Dam sides with exact slot keys', () => {
    // root -> Sire S0 -> (Sire X at 2:0), S0's Dam P -> (Sire X at 3:2, Dam X at 3:3)
    // root -> Dam D1 -> Sire Q -> Sire X at 3:4 (Dam side)
    const list = [
      animal('root', { sireId: 's0', damId: 'd1' }),
      animal('s0', { sireId: 'x', damId: 'p' }),
      animal('p', { sireId: 'x', damId: 'x' }),
      animal('d1', { sireId: 'q', damId: '' }),
      animal('q', { sireId: 'x', damId: '' }),
      animal('x'),
    ];
    const result = analyzeRepeatedAncestors('root', byId(list), 8);
    expect(result.repeatedAncestorIds).toEqual(['x']);
    expect(result.repeatedAncestors).toHaveLength(1);
    expect(result.repeatedAncestors[0]).toMatchObject({
      ancestorId: 'x',
      animalId: 'x',
      badge: 'A',
      slotIndex: 0,
      sireCount: 3,
      damCount: 1,
      totalCount: 4,
      slotKeys: ['2:0', '3:2', '3:3', '3:4'],
    });
    expect(result.byAnimalId.get('x')?.sireCount).toBe(3);
    expect(result.byAnimalId.get('x')?.damCount).toBe(1);
    expect(result.repeatedAncestors[0].occurrences.map((o) => o.side)).toEqual([
      'sire',
      'sire',
      'sire',
      'dam',
    ]);
  });

  it('assigns A, B, C badges in first-appearance order and continues past Z', () => {
    const list = [
      animal('root', { sireId: 's0', damId: 'd1' }),
      animal('s0', { sireId: 'a', damId: 'b' }),
      animal('d1', { sireId: 'a', damId: 'b' }),
      animal('a'),
      animal('b'),
    ];
    const result = analyzeRepeatedAncestors('root', byId(list), 4);
    expect(result.repeatedAncestors.map((entry) => [entry.ancestorId, entry.badge])).toEqual([
      ['a', 'A'],
      ['b', 'B'],
    ]);
    expect(result.repeatedAncestors[0]).toMatchObject({ sireCount: 1, damCount: 1 });
    expect(result.repeatedAncestors[1]).toMatchObject({ sireCount: 1, damCount: 1 });
    expect(linebreedingBadgeLabel(0)).toBe('A');
    expect(linebreedingBadgeLabel(25)).toBe('Z');
    expect(linebreedingBadgeLabel(26)).toBe('AA');
  });

  it('protects against cycles without hanging or counting the root', () => {
    const list = [
      animal('root', { sireId: 'a', damId: 'b' }),
      animal('a', { sireId: 'root', damId: 'b' }),
      animal('b', { sireId: 'a', damId: 'root' }),
    ];
    const result = analyzeRepeatedAncestors('root', byId(list), 8);
    expect(result.repeatedAncestorIds).not.toContain('root');
    // b appears under the Sire and under the Dam only once each through a clean path.
    expect(result.repeatedAncestors.find((entry) => entry.ancestorId === 'b')).toMatchObject({
      sireCount: 1,
      damCount: 1,
      totalCount: 2,
    });

    const pureCycle = [
      animal('root', { sireId: 'a', damId: '' }),
      animal('a', { sireId: 'root', damId: 'root' }),
    ];
    const cycleResult = analyzeRepeatedAncestors('root', byId(pureCycle), 8);
    expect(cycleResult.repeatedAncestors).toEqual([]);
    expect(cycleResult.repeatedAncestorIds).toEqual([]);
  });

  it('caps traversal at 8 generations even when more are requested', () => {
    const list: Animal[] = [animal('root', { sireId: 'n1', damId: 'd1' })];
    for (let depth = 1; depth <= 6; depth++) {
      list.push(animal(`n${depth}`, { sireId: `n${depth + 1}`, damId: depth === 6 ? 'w' : '' }));
    }
    list.push(animal('n7', { sireId: 'x', damId: 'z' }));
    list.push(animal('z', { sireId: '', damId: 'x' }));
    list.push(animal('w', { sireId: 'x', damId: '' }));
    list.push(animal('d1'));
    list.push(animal('x'));

    const result = analyzeRepeatedAncestors('root', byId(list), 12);
    expect(result.maxGenerations).toBe(MAX_LINEBREEDING_GENERATIONS);
    const x = result.byAnimalId.get('x');
    expect(x).toBeDefined();
    expect(x?.slotKeys).toEqual(['8:0', '8:2']);
    expect(x?.sireCount).toBe(2);
    expect(x?.damCount).toBe(0);
    expect(x?.slotKeys).not.toContain('9:3');
  });

  it('returns no repeats for an outcross tree with missing branches', () => {
    const list = [
      animal('root', { sireId: 's0', damId: 'd1' }),
      animal('s0', { sireId: 'a', damId: 'b' }),
      animal('d1', { sireId: 'c', damId: '' }),
      animal('a'),
      animal('b'),
      animal('c'),
    ];
    const result = analyzeRepeatedAncestors('root', byId(list), 8);
    expect(result.repeatedAncestors).toEqual([]);
    expect(result.repeatedAncestorIds).toEqual([]);
    expect(result.byAnimalId.size).toBe(0);
    expect(analyzeRepeatedAncestors('missing', byId(list), 8).repeatedAncestors).toEqual([]);
  });
});
