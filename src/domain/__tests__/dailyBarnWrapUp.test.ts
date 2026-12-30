/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import {
  BARN_WRAP_UP_ITEM_CAP,
  buildDailyBarnWrapUp,
  type DailyBarnWrapUpInput,
} from '../dailyBarnWrapUp';

const TODAY = '2026-12-29';

function baseInput(overrides: Partial<DailyBarnWrapUpInput> = {}): DailyBarnWrapUpInput {
  return {
    todayIso: TODAY,
    animals: [
      { id: 'a1', name: 'Hazel' },
      { id: 'a2', name: 'Clover' },
    ],
    tasks: [],
    breedings: [],
    careEntries: [],
    weightLogs: [],
    ...overrides,
  };
}

describe('dailyBarnWrapUp (WO-84)', () => {
  it('returns a calm empty day when nothing was logged today', () => {
    const wrap = buildDailyBarnWrapUp(baseInput());
    expect(wrap.isEmpty).toBe(true);
    expect(wrap.totalLogged).toBe(0);
    expect(wrap.weights).toEqual({ count: 0, items: [], overflowCount: 0 });
    expect(wrap.tasksCompleted.count).toBe(0);
    expect(wrap.breedingsBirths.count).toBe(0);
    expect(wrap.treatments.count).toBe(0);
    expect(wrap.slippedTasks.count).toBe(0);
  });

  it('matches today exactly and excludes yesterday and tomorrow records', () => {
    const wrap = buildDailyBarnWrapUp(
      baseInput({
        weightLogs: [
          { id: 'w1', animalId: 'a1', dateIso: '2026-12-28', weightGrams: 3000 },
          { id: 'w2', animalId: 'a1', dateIso: TODAY, weightGrams: 3100 },
          { id: 'w3', animalId: 'a2', dateIso: '2026-12-30', weightGrams: 3200 },
          { id: 'w4', animalId: 'a2', dateIso: '2026-12-29T23:59:00.000Z', weightGrams: 3300 },
        ],
        careEntries: [
          { id: 'c1', animalId: 'a1', dateIso: '2026-12-28', type: 'Health / Vet', title: 'Vet check' },
          { id: 'c2', animalId: 'a1', dateIso: TODAY, type: 'Health / Vet', title: 'Vet check' },
          { id: 'c3', animalId: 'a2', dateIso: '2026-12-30', type: 'Health / Vet', title: 'Vet check' },
        ],
        tasks: [
          {
            id: 't1',
            title: 'Fresh water',
            completed: true,
            updatedAt: '2026-12-28T12:00:00.000Z',
          },
          {
            id: 't2',
            title: 'Feed hay',
            completed: true,
            updatedAt: '2026-12-29T12:00:00.000Z',
          },
          {
            id: 't3',
            title: 'Clean pens',
            completed: true,
            updatedAt: '2026-12-30T12:00:00.000Z',
          },
        ],
        breedings: [
          {
            id: 'b1',
            sireName: 'Bramble',
            damName: 'Hazel',
            bredDateIso: '2026-12-28',
            actualBirthDateIso: '2026-12-30',
            liveCount: 4,
          },
          {
            id: 'b2',
            sireName: 'Bramble',
            damName: 'Clover',
            bredDateIso: TODAY,
            actualBirthDateIso: '2026-12-28',
            liveCount: 3,
          },
        ],
      })
    );

    expect(wrap.isEmpty).toBe(false);
    expect(wrap.weights.count).toBe(2);
    expect(wrap.weights.items).toEqual(['Hazel · 3100 g', 'Clover · 3300 g']);
    expect(wrap.treatments.count).toBe(1);
    expect(wrap.treatments.items).toEqual(['Hazel · Vet check']);
    expect(wrap.tasksCompleted.count).toBe(1);
    expect(wrap.tasksCompleted.items).toEqual(['Feed hay']);
    expect(wrap.breedingsBirths.count).toBe(1);
    expect(wrap.breedingsBirths.items).toEqual(['Bred: Bramble × Clover']);
    expect(wrap.slippedTasks.count).toBe(0);
  });

  it('counts only open chores due before today as slipped', () => {
    const wrap = buildDailyBarnWrapUp(
      baseInput({
        tasks: [
          { id: 't1', title: 'Old chore', completed: false, dueDateIso: '2026-12-28' },
          { id: 't2', title: 'Due today', completed: false, dueDateIso: TODAY },
          { id: 't3', title: 'Tomorrow', completed: false, dueDateIso: '2026-12-30' },
          { id: 't4', title: 'Done old chore', completed: true, dueDateIso: '2026-12-27' },
          { id: 't5', title: 'Open chore', completed: false, dueDateIso: '2026-12-01' },
        ],
      })
    );

    expect(wrap.slippedTasks.count).toBe(2);
    expect(wrap.slippedTasks.items).toEqual([
      'Old chore · due 2026-12-28',
      'Open chore · due 2026-12-01',
    ]);
    expect(wrap.tasksCompleted.count).toBe(0);
  });

  it('caps each group at 5 items and reports the overflow count', () => {
    const weightLogs = Array.from({ length: 8 }, (_, index) => ({
      id: `w${index}`,
      animalId: 'a1',
      dateIso: TODAY,
      weightGrams: 3000 + index,
    }));
    const tasks = Array.from({ length: 7 }, (_, index) => ({
      id: `t${index}`,
      title: `Chore ${index}`,
      completed: true,
      updatedAt: `${TODAY}T10:00:00.000Z`,
    }));

    const wrap = buildDailyBarnWrapUp(baseInput({ weightLogs, tasks }));
    expect(wrap.weights.count).toBe(8);
    expect(wrap.weights.items).toHaveLength(BARN_WRAP_UP_ITEM_CAP);
    expect(wrap.weights.items[0]).toBe('Hazel · 3000 g');
    expect(wrap.weights.overflowCount).toBe(3);
    expect(wrap.tasksCompleted.count).toBe(7);
    expect(wrap.tasksCompleted.items).toHaveLength(BARN_WRAP_UP_ITEM_CAP);
    expect(wrap.tasksCompleted.overflowCount).toBe(2);
  });
});
