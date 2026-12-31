import { describe, expect, it } from 'vitest';
import {
  getAnimalsInPen,
  moveAnimalToPen,
  swapTwoPens,
  cloneAnimals,
} from '../penMoveActions';
import { makeAnimal } from './testFixtures';

describe('penMoveActions (WO-100)', () => {
  it('getAnimalsInPen returns occupants of a pen', () => {
    const animals = [
      makeAnimal('a1', { cageLocation: 'R-1' }),
      makeAnimal('a2', { cageLocation: 'R-2' }),
    ];
    expect(getAnimalsInPen(animals, 'R-1').map((a) => a.id)).toEqual(['a1']);
  });

  it('getAnimalsInPen is empty-safe', () => {
    expect(getAnimalsInPen(null as any, 'R-1')).toEqual([]);
    expect(getAnimalsInPen([], '')).toEqual([]);
    expect(getAnimalsInPen(undefined as any, undefined as any)).toEqual([]);
  });

  it('moveAnimalToPen moves one animal and preserves all fields', () => {
    const animals = [
      makeAnimal('a1', { name: 'Willow', tattoo: 'A-9', cageLocation: 'R-1', weightGrams: 1234 }),
    ];
    const next = moveAnimalToPen(animals, 'a1', 'R-2');
    const moved = next.find((a) => a.id === 'a1')!;
    expect(moved.cageLocation).toBe('R-2');
    expect(moved.name).toBe('Willow');
    expect(moved.tattoo).toBe('A-9');
    expect(moved.weightGrams).toBe(1234);
    // input untouched
    expect(animals[0].cageLocation).toBe('R-1');
  });

  it('moveAnimalToPen is no-op for missing animal or invalid dest', () => {
    const animals = [makeAnimal('a1', { cageLocation: 'R-1' })];
    expect(moveAnimalToPen(animals, 'nope', 'R-2').map((a) => a.cageLocation)).toEqual(['R-1']);
    expect(moveAnimalToPen(animals, 'a1', '').map((a) => a.cageLocation)).toEqual(['R-1']);
    expect(moveAnimalToPen(null as any, 'a1', 'R-2')).toEqual([]);
  });

  it('swapTwoPens swaps occupants between two pens preserving fields', () => {
    const animals = [
      makeAnimal('a1', { name: 'Willow', cageLocation: 'R-1' }),
      makeAnimal('a2', { name: 'Maple', cageLocation: 'R-2' }),
    ];
    const next = swapTwoPens(animals, 'R-1', 'R-2');
    expect(next.find((a) => a.id === 'a1')?.cageLocation).toBe('R-2');
    expect(next.find((a) => a.id === 'a2')?.cageLocation).toBe('R-1');
    expect(next.find((a) => a.id === 'a1')?.name).toBe('Willow');
  });

  it('swapTwoPens leaves other pens untouched and is empty-safe', () => {
    const animals = [
      makeAnimal('a1', { cageLocation: 'R-1' }),
      makeAnimal('a2', { cageLocation: 'P-1' }),
    ];
    const next = swapTwoPens(animals, 'R-1', 'R-2');
    expect(next.find((a) => a.id === 'a2')?.cageLocation).toBe('P-1');
    expect(swapTwoPens([], 'R-1', 'R-2')).toEqual([]);
    expect(swapTwoPens(null as any, 'R-1', 'R-2')).toEqual([]);
    expect(swapTwoPens(animals, 'R-1', 'R-1').map((a) => a.cageLocation)).toEqual(['R-1', 'P-1']);
  });

  it('cloneAnimals returns a copy', () => {
    const animals = [makeAnimal('a1', { cageLocation: 'R-1' })];
    const copy = cloneAnimals(animals);
    copy[0].cageLocation = 'X';
    expect(animals[0].cageLocation).toBe('R-1');
  });
});
