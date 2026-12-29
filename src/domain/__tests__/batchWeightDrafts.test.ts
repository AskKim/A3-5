/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import { evaluateBatchWeightDrafts } from '../batchWeightDrafts';

describe('evaluateBatchWeightDrafts (WO-82)', () => {
  it('reads decimal and # weights exactly in the active unit', () => {
    const result = evaluateBatchWeightDrafts(
      [
        { animalId: 'a1', weightInput: '9.5' },
        { animalId: 'a2', weightInput: '9#5' },
      ],
      'lbs'
    );
    expect(result.invalidCount).toBe(0);
    expect(result.changedCount).toBe(2);
    expect(result.savePayload).toEqual([
      { animalId: 'a1', weightGrams: 4309 },
      { animalId: 'a2', weightGrams: 4224 },
    ]);
  });

  it('skips blank New Wt rows and counts them', () => {
    const result = evaluateBatchWeightDrafts(
      [
        { animalId: 'a1', weightInput: '2.2' },
        { animalId: 'a2', weightInput: '   ', notes: 'still here' },
        { animalId: 'a3', weightInput: '' },
      ],
      'kg'
    );
    expect(result.savePayload).toHaveLength(1);
    expect(result.savePayload[0]).toEqual({ animalId: 'a1', weightGrams: 2200 });
    expect(result.blankCount).toBe(2);
    expect(result.changedCount).toBe(1);
    expect(result.invalidCount).toBe(0);
  });

  it('flags invalid weights and keeps them out of the payload', () => {
    const result = evaluateBatchWeightDrafts(
      [
        { animalId: 'a1', weightInput: '10#20' },
        { animalId: 'a2', weightInput: 'heavy' },
        { animalId: 'a3', weightInput: '4#8' },
      ],
      'lbs_oz_hash'
    );
    expect(result.invalidCount).toBe(2);
    expect(result.changedCount).toBe(1);
    expect(result.rows[0].weightError).toMatch(/15 or less/i);
    expect(result.rows[1].weightError).toMatch(/could not be read/i);
    expect(result.savePayload).toEqual([{ animalId: 'a3', weightGrams: 2041 }]);
  });

  it('carries BCS and notes with a valid weight row and flags a bad BCS', () => {
    const result = evaluateBatchWeightDrafts(
      [
        { animalId: 'a1', weightInput: '450', bcsInput: '5', notes: '  Bright eyes ' },
        { animalId: 'a2', weightInput: '460', bcsInput: 'ten' },
      ],
      'grams'
    );
    expect(result.savePayload).toEqual([
      { animalId: 'a1', weightGrams: 450, bodyConditionScore: 5, notes: 'Bright eyes' },
    ]);
    expect(result.invalidCount).toBe(1);
    expect(result.rows[1].bcsError).toMatch(/BCS/);
    expect(result.rows[1].weightError).toBeNull();
  });
});
