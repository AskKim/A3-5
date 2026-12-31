/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Unit tests for `src/domain/litterGrowthRace.ts` (WO-105).
 */

import { describe, expect, it } from 'vitest';
import { buildLitterGrowthRace, type LitterRaceKit } from '../litterGrowthRace';

const TODAY = '2026-12-31';

function weigh(dateIso: string, weightGrams: number) {
  return { dateIso, weightGrams };
}

/** Birth 2026-01-01, so day 28 = 2026-01-29, day 42 = 2026-02-12, day 56 = 2026-02-26. */
const BIRTH = '2026-01-01';
const DAY_28 = '2026-01-29';
const DAY_42 = '2026-02-12';
const DAY_56 = '2026-02-26';

function kit(id: string, name: string, weighIns: LitterRaceKit['weighIns']): LitterRaceKit {
  return { id, name, birthDateIso: BIRTH, weighIns };
}

function weekOf(result: ReturnType<typeof buildLitterGrowthRace>, week: 4 | 6 | 8) {
  const row = result.weeks.find((item) => item.week === week);
  if (!row) throw new Error(`missing week ${week}`);
  return row;
}

describe('buildLitterGrowthRace', () => {
  it('names the fastest gainer, the runt and the spread for 4, 6 and 8 weeks', () => {
    const result = buildLitterGrowthRace(
      [
        kit('a', 'Maple', [weigh(DAY_28, 400), weigh(DAY_42, 800), weigh(DAY_56, 1200)]),
        kit('b', 'Willow', [weigh(DAY_28, 250), weigh(DAY_42, 500), weigh(DAY_56, 900)]),
        kit('c', 'Juniper', [weigh(DAY_28, 300), weigh(DAY_42, 650), weigh(DAY_56, 1000)]),
      ],
      { todayIso: TODAY }
    );

    expect(result.hasUsefulWeights).toBe(true);
    expect(result.kitCount).toBe(3);
    expect(result.weeks.map((row) => row.week)).toEqual([4, 6, 8]);

    const four = weekOf(result, 4);
    expect(four.ageDays).toBe(28);
    expect(four.fastest?.kitName).toBe('Maple');
    expect(four.fastest?.weightGrams).toBe(400);
    expect(four.runt?.kitName).toBe('Willow');
    expect(four.runt?.weightGrams).toBe(250);
    expect(four.spreadGrams).toBe(150);

    const six = weekOf(result, 6);
    expect(six.fastest?.kitName).toBe('Maple');
    expect(six.runt?.kitName).toBe('Willow');
    expect(six.spreadGrams).toBe(300);

    const eight = weekOf(result, 8);
    expect(eight.fastest?.kitName).toBe('Maple');
    expect(eight.runt?.kitName).toBe('Willow');
    expect(eight.spreadGrams).toBe(300);
  });

  it('compares a single kit against itself with a zero spread', () => {
    const result = buildLitterGrowthRace(
      [kit('one', 'Solo', [weigh(DAY_28, 410), weigh(DAY_42, 820), weigh(DAY_56, 1230)])],
      { todayIso: TODAY }
    );

    expect(result.hasUsefulWeights).toBe(true);
    expect(result.kitCount).toBe(1);
    for (const week of [4, 6, 8] as const) {
      const row = weekOf(result, week);
      expect(row.fastest?.kitName).toBe('Solo');
      expect(row.runt?.kitName).toBe('Solo');
      expect(row.fastest?.kitId).toBe(row.runt?.kitId);
      expect(row.spreadGrams).toBe(0);
    }
  });

  it('returns a safe empty result for a litter with no weigh-ins', () => {
    const result = buildLitterGrowthRace(
      [kit('a', 'Maple', []), kit('b', 'Willow', [])],
      { todayIso: TODAY }
    );

    expect(result.hasUsefulWeights).toBe(false);
    expect(result.kitCount).toBe(2);
    expect(result.weeks).toHaveLength(3);
    for (const row of result.weeks) {
      expect(row.fastest).toBeNull();
      expect(row.runt).toBeNull();
      expect(row.spreadGrams).toBeNull();
    }
  });

  it('leaves out a kit with a missing week instead of inventing a weight', () => {
    const result = buildLitterGrowthRace(
      [
        kit('a', 'Maple', [weigh(DAY_28, 400), weigh(DAY_42, 800), weigh(DAY_56, 1200)]),
        // Missing the day-42 weigh-in: its day-35 log is too far from 6 weeks (7 days off).
        kit('b', 'Willow', [weigh(DAY_28, 250), weigh('2026-02-05', 450), weigh(DAY_56, 900)]),
      ],
      { todayIso: TODAY }
    );

    const four = weekOf(result, 4);
    expect(four.fastest?.kitName).toBe('Maple');
    expect(four.runt?.kitName).toBe('Willow');
    expect(four.spreadGrams).toBe(150);

    const six = weekOf(result, 6);
    expect(six.fastest?.kitName).toBe('Maple');
    expect(six.fastest?.weightGrams).toBe(800);
    // Willow has no weigh-in near 6 weeks, so it is not compared and no weight is made up.
    expect(six.runt?.kitName).toBe('Maple');
    expect(six.spreadGrams).toBe(0);

    const eight = weekOf(result, 8);
    expect(eight.fastest?.kitName).toBe('Maple');
    expect(eight.runt?.kitName).toBe('Willow');
  });

  it('ignores invalid birth dates and invalid weigh-in dates', () => {
    const result = buildLitterGrowthRace(
      [
        { id: 'bad-birth', name: 'Bad Birth', birthDateIso: '2026-02-31', weighIns: [weigh(DAY_28, 500)] },
        kit('a', 'Maple', [
          weigh('not-a-date', 999),
          weigh('2026-02-30', 999),
          weigh(DAY_28, 400),
        ]),
        kit('b', 'Willow', [weigh(DAY_28, 250)]),
      ],
      { todayIso: TODAY }
    );

    expect(result.kitCount).toBe(2);
    const four = weekOf(result, 4);
    expect(four.fastest?.kitName).toBe('Maple');
    expect(four.fastest?.weightGrams).toBe(400);
    expect(four.runt?.kitName).toBe('Willow');
    expect(four.spreadGrams).toBe(150);

    const six = weekOf(result, 6);
    expect(six.fastest).toBeNull();
    expect(six.runt).toBeNull();
    expect(six.spreadGrams).toBeNull();
  });

  it('ignores future dates so a weigh-in after today never counts', () => {
    const result = buildLitterGrowthRace(
      [
        kit('a', 'Maple', [weigh(DAY_28, 400), weigh('2027-01-05', 5000)]),
        // Born after "today": the whole kit is ignored.
        {
          id: 'future',
          name: 'Future Kit',
          birthDateIso: '2027-01-01',
          weighIns: [weigh('2027-01-29', 900)],
        },
      ],
      { todayIso: TODAY }
    );

    expect(result.kitCount).toBe(1);
    expect(result.hasUsefulWeights).toBe(true);
    const four = weekOf(result, 4);
    expect(four.fastest?.kitName).toBe('Maple');
    expect(four.fastest?.weightGrams).toBe(400);
    expect(four.runt?.kitName).toBe('Maple');
    expect(four.spreadGrams).toBe(0);

    // No weigh-in near 6 or 8 weeks, and the future log is not used.
    expect(weekOf(result, 6).fastest).toBeNull();
    expect(weekOf(result, 8).fastest).toBeNull();
  });
});
