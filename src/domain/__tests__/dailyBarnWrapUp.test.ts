/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the daily wrap-up counts only today's exact calendar day, keeps a
 * quiet day calm, caps each list at five with a "+N more" count, and never changes its input.
 * PART 2 — FOR AI / DEVELOPERS: Vitest coverage for `src/domain/dailyBarnWrapUp.ts` (WO-84).
 */
import { describe, expect, it } from 'vitest';
import { buildDailyBarnWrapUp, MAX_ITEMS_PER_GROUP } from '../dailyBarnWrapUp';

const TODAY = '2026-12-30';
const YESTERDAY = '2026-12-29';
const TOMORROW = '2026-12-31';

const animals = [{ id: 'a1', name: 'Bella' }];

describe('buildDailyBarnWrapUp (WO-84)', () => {
  it('matches today exactly and excludes yesterday and tomorrow on every stream', () => {
    const result = buildDailyBarnWrapUp({
      todayIso: TODAY,
      animals,
      tasks: [
        {
          id: 't1',
          title: 'Today chore',
          completed: true,
          dueDateIso: TODAY,
          updatedAt: `${TODAY}T15:00:00.000Z`,
        },
        {
          id: 't2',
          title: 'Yesterday chore',
          completed: true,
          dueDateIso: YESTERDAY,
          updatedAt: `${YESTERDAY}T15:00:00.000Z`,
        },
        {
          id: 't3',
          title: 'Tomorrow chore',
          completed: true,
          dueDateIso: TOMORROW,
          updatedAt: `${TOMORROW}T15:00:00.000Z`,
        },
        {
          id: 'slipped',
          title: 'Slipped chore',
          completed: false,
          dueDateIso: YESTERDAY,
        },
        {
          id: 'due-today',
          title: 'Due today chore',
          completed: false,
          dueDateIso: TODAY,
        },
      ],
      breedings: [
        {
          id: 'b1',
          damName: 'Bella',
          sireName: 'Bucky',
          bredDateIso: TODAY,
          actualBirthDateIso: '',
          liveCount: 0,
        },
        {
          id: 'b2',
          damName: 'Bella',
          sireName: 'Bucky',
          bredDateIso: YESTERDAY,
          actualBirthDateIso: YESTERDAY,
          liveCount: 4,
        },
        {
          id: 'b3',
          damName: 'Bella',
          sireName: 'Bucky',
          bredDateIso: TOMORROW,
          actualBirthDateIso: TOMORROW,
          liveCount: 2,
        },
      ],
      careEntries: [
        {
          id: 'c1',
          animalId: 'a1',
          dateIso: TODAY,
          type: 'Health / Vet',
          title: 'Checkup',
          medicationName: 'Ivermectin',
        },
        {
          id: 'c2',
          animalId: 'a1',
          dateIso: YESTERDAY,
          type: 'Health / Vet',
          title: 'Old checkup',
          medicationName: 'Penicillin',
        },
        {
          id: 'c3',
          animalId: 'a1',
          dateIso: TOMORROW,
          type: 'Health / Vet',
          title: 'Next checkup',
          medicationName: 'Baytril',
        },
      ],
      weightLogs: [
        { id: 'w1', animalId: 'a1', dateIso: TODAY, type: 'Weight Check', title: 'Monthly weigh' },
        { id: 'w2', animalId: 'a1', dateIso: YESTERDAY, type: 'Weight Check', title: 'Old weigh' },
        { id: 'w3', animalId: 'a1', dateIso: TOMORROW, type: 'Weight Check', title: 'Next weigh' },
      ],
    });

    expect(result.todayIso).toBe(TODAY);
    expect(result.loggedToday.weights.count).toBe(1);
    expect(result.loggedToday.weights.items).toEqual(['Bella: Monthly weigh']);
    expect(result.loggedToday.tasksCompleted.count).toBe(1);
    expect(result.loggedToday.tasksCompleted.items).toEqual(['Today chore']);
    expect(result.loggedToday.breedings.count).toBe(1);
    expect(result.loggedToday.breedings.items[0]).toMatch(/breeding/);
    expect(result.loggedToday.treatments.count).toBe(1);
    expect(result.loggedToday.treatments.items).toEqual(['Bella: Ivermectin']);
    expect(result.slippedToTomorrow.count).toBe(1);
    expect(result.slippedToTomorrow.items).toEqual(['Slipped chore']);
    expect(result.totalLoggedToday).toBe(4);
    expect(result.isQuietDay).toBe(false);
  });

  it('counts a late-evening Central completed task on the keeper local day', () => {
    const originalTz = process.env.TZ;
    process.env.TZ = 'America/Chicago';
    try {
      const lateEveningIso = new Date('2026-12-31T23:30:00-06:00').toISOString();
      expect(lateEveningIso).toBe('2027-01-01T05:30:00.000Z');
      const common = {
        animals,
        tasks: [
          {
            id: 't1',
            title: 'Late chore',
            completed: true,
            dueDateIso: '2026-12-31',
            updatedAt: lateEveningIso,
          },
        ],
        breedings: [],
      };
      const dec31 = buildDailyBarnWrapUp({ todayIso: '2026-12-31', ...common });
      expect(dec31.loggedToday.tasksCompleted.count).toBe(1);
      expect(dec31.loggedToday.tasksCompleted.items).toEqual(['Late chore']);
      const jan1 = buildDailyBarnWrapUp({ todayIso: '2027-01-01', ...common });
      expect(jan1.loggedToday.tasksCompleted.count).toBe(0);
    } finally {
      if (originalTz === undefined) delete process.env.TZ;
      else process.env.TZ = originalTz;
    }
  });

  it('keeps a day with nothing logged calm and neutral', () => {
    const result = buildDailyBarnWrapUp({
      todayIso: TODAY,
      animals: [],
      tasks: [],
      breedings: [],
      careEntries: [],
      weightLogs: [],
    });

    expect(result.isQuietDay).toBe(true);
    expect(result.totalLoggedToday).toBe(0);
    expect(result.loggedToday.weights).toEqual({ count: 0, items: [], moreCount: 0 });
    expect(result.loggedToday.tasksCompleted).toEqual({ count: 0, items: [], moreCount: 0 });
    expect(result.loggedToday.breedings).toEqual({ count: 0, items: [], moreCount: 0 });
    expect(result.loggedToday.treatments).toEqual({ count: 0, items: [], moreCount: 0 });
    expect(result.slippedToTomorrow).toEqual({ count: 0, items: [], moreCount: 0 });
  });

  it('caps each group at five items and reports the overflow count', () => {
    const weightLogs = Array.from({ length: MAX_ITEMS_PER_GROUP + 2 }, (_, index) => ({
      id: `w${index}`,
      animalId: 'a1',
      dateIso: TODAY,
      type: 'Weight Check',
      title: `Weigh ${index + 1}`,
    }));
    const result = buildDailyBarnWrapUp({
      todayIso: TODAY,
      animals,
      tasks: [],
      breedings: [],
      careEntries: [],
      weightLogs,
    });

    expect(result.loggedToday.weights.count).toBe(7);
    expect(result.loggedToday.weights.items).toHaveLength(5);
    expect(result.loggedToday.weights.moreCount).toBe(2);
    expect(result.loggedToday.weights.items[0]).toBe('Bella: Weigh 1');
  });

  it('derives weights from care entries when no separate weight list is passed', () => {
    const result = buildDailyBarnWrapUp({
      todayIso: TODAY,
      animals,
      tasks: [],
      breedings: [],
      careEntries: [
        { id: 'w1', animalId: 'a1', dateIso: TODAY, type: 'Weight Check', title: 'Weigh' },
        {
          id: 'c1',
          animalId: 'a1',
          dateIso: TODAY,
          type: 'Health / Vet',
          title: 'Vet visit',
          medicationName: 'Penicillin',
        },
      ],
    });

    expect(result.loggedToday.weights.count).toBe(1);
    expect(result.loggedToday.treatments.count).toBe(1);
  });

  it('does not change the arrays passed in', () => {
    const tasks = Object.freeze([
      Object.freeze({ id: 't1', title: 'Today chore', completed: true, updatedAt: `${TODAY}T08:00:00.000Z` }),
    ]);
    const logs = Object.freeze([
      Object.freeze({ id: 'w1', animalId: 'a1', dateIso: TODAY, type: 'Weight Check', title: 'Weigh' }),
    ]);
    const snapshotBefore = JSON.stringify({ tasks, logs });

    buildDailyBarnWrapUp({
      todayIso: TODAY,
      animals: Object.freeze(animals),
      tasks,
      breedings: Object.freeze([]),
      careEntries: logs,
      weightLogs: logs,
    });

    expect(JSON.stringify({ tasks, logs })).toBe(snapshotBefore);
  });
});
