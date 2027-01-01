// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The chores a calendar breeding implies, and the rule that a chore already on
 * that animal and that day is linked instead of added a second time.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Guards for `planCalendarImportTasks` and `findCoveringTask`: the same generator the Breeding page
 * uses, the split into `create` and `linked`, and the three ways an existing chore covers an implied
 * one (animal link, animal name in the title, same title).
 */
import { describe, expect, it } from 'vitest';
import type { BreedingRecord, SpeciesProfile, WorkspaceTask } from '../models';
import { addDaysIso } from '../models';
import { findCoveringTask } from '../taskMaster';
import { planCalendarImportTasks, selectOutdatedTasks } from '../calendarImportTasks';
import { buildCalendarImportTaskPlans } from '../../components/calendarImport/tasks';
import { makeAnimal, makeSpeciesProfile } from './testFixtures';

const profile = makeSpeciesProfile('Rabbit');

const breeding: BreedingRecord = {
  id: 'b1',
  species: 'Rabbit',
  sireId: 'a-buck',
  damId: 'a-doe',
  sireName: 'Copper Creek Buck',
  damName: 'Daisy',
  bredDateIso: '2026-12-03',
  expectedDueDateIso: addDaysIso('2026-12-03', profile.gestationDays),
  actualBirthDateIso: '',
  projectedCoiPercent: 0,
  liveCount: 0,
  stillbornCount: 0,
  fosteredCount: 0,
  weanedCount: 0,
  offspringCreated: false,
  status: 'Bred',
  notes: '',
  createdAt: '',
  updatedAt: '',
};

function chore(over: Partial<WorkspaceTask> = {}): WorkspaceTask {
  return {
    id: 't-existing',
    species: 'Rabbit',
    title: 'Wean kits: Daisy (× Copper Creek Buck)',
    category: 'Weaning',
    priority: 'Normal',
    dueDateIso: addDaysIso(breeding.expectedDueDateIso, profile.weanDaysAfterBirth),
    linkedAnimalId: 'a-doe',
    linkedAnimalName: 'Daisy',
    linkedBreedingId: '',
    completed: false,
    createdAt: '',
    updatedAt: '',
    ...over,
  };
}

describe('planCalendarImportTasks', () => {
  it('offers the chores the breeding implies when the keeper has none', () => {
    const plan = planCalendarImportTasks({ breeding, speciesProfile: profile, existingTasks: [] });
    expect(plan.linked).toHaveLength(0);
    expect(plan.create.length).toBeGreaterThan(0);
    expect(plan.create.every((task) => task.dueDateIso > breeding.bredDateIso)).toBe(true);
    expect(plan.create.some((task) => task.category === 'Weaning')).toBe(true);
  });

  it('links a chore already on that animal and that day instead of adding a second', () => {
    const existing = chore();
    const plan = planCalendarImportTasks({
      breeding,
      speciesProfile: profile,
      existingTasks: [existing],
    });
    expect(plan.linked).toHaveLength(1);
    expect(plan.linked[0]).toMatchObject({
      existingId: 't-existing',
      dueDateIso: existing.dueDateIso,
    });
    expect(plan.create.some((task) => task.category === 'Weaning')).toBe(false);
  });

  it('does not link a chore on another day', () => {
    const plan = planCalendarImportTasks({
      breeding,
      speciesProfile: profile,
      existingTasks: [chore({ dueDateIso: '2027-06-01' })],
    });
    expect(plan.linked).toHaveLength(0);
  });
});

describe('buildCalendarImportTaskPlans', () => {
  it('uses the dam-first breed profile for the review chores, the same profile the save uses', () => {
    const baseProfile: SpeciesProfile = {
      ...makeSpeciesProfile('Rabbit'),
      gestationDays: 31,
      breedOverrides: [{ breed: 'Holland Lop', gestationDays: 28 }],
    };
    const dam = makeAnimal('a-doe', { name: 'Daisy', species: 'Rabbit', sex: 'Female', breed: 'Holland Lop' });
    const sire = makeAnimal('a-buck', { name: 'Copper Creek Buck', species: 'Rabbit', sex: 'Male' });
    const plan = {
      pairings: [
        {
          eventId: 'e-1',
          speciesName: 'Rabbit',
          entryDateIso: '2026-12-03',
          dateKind: 'bred' as const,
          bredDateIso: '2026-12-03',
          status: 'Bred' as const,
          sire: { animalId: sire.id, name: sire.name, create: false },
          dam: { animalId: dam.id, name: dam.name, create: false },
        },
      ],
      skipped: [],
    };
    const taskPlans = buildCalendarImportTaskPlans(plan, [baseProfile], [], [dam, sire]);
    const due = '2026-12-31';
    expect(addDaysIso('2026-12-03', 28)).toBe(due);
    const dates = taskPlans.get('e-1')!.create.map((task) => task.dueDateIso);
    expect(dates).toContain(due);
    expect(dates).not.toContain(addDaysIso('2026-12-03', 31));
  });
});

describe('selectOutdatedTasks', () => {
  it('selects only open tasks due before today, imported or not', () => {
    const tasks = [
      chore({ id: 'old-imported', dueDateIso: '2026-12-15', completed: false, linkedBreedingId: 'b1' }),
      chore({ id: 'old-manual', dueDateIso: '2026-11-01', completed: false, linkedBreedingId: '' }),
      chore({ id: 'due-today', dueDateIso: '2026-12-16', completed: false }),
      chore({ id: 'future', dueDateIso: '2026-12-17', completed: false }),
      chore({ id: 'old-done', dueDateIso: '2026-11-01', completed: true }),
      chore({ id: 'no-date', dueDateIso: '', completed: false }),
    ];
    expect(selectOutdatedTasks(tasks, '2026-12-16').map((task) => task.id)).toEqual([
      'old-imported',
      'old-manual',
    ]);
  });
});

describe('findCoveringTask', () => {
  const implied = chore({ id: 'implied', linkedBreedingId: 'b1' });

  it('covers by the animal link', () => {
    expect(findCoveringTask(implied, [chore({ title: 'Something else' })])?.id).toBe('t-existing');
  });

  it('covers by the animal name in a chore the keeper typed', () => {
    const typed = chore({ linkedAnimalId: '', linkedAnimalName: '', title: 'Wean Daisy kits' });
    expect(findCoveringTask(implied, [typed])?.id).toBe('t-existing');
  });

  it('covers by the same title', () => {
    const sameTitle = chore({ linkedAnimalId: '', linkedAnimalName: '' });
    expect(findCoveringTask(implied, [sameTitle])?.id).toBe('t-existing');
  });

  it('covers a chore whose saved title carries a trailing species tag (re-imported export)', () => {
    const tagged = chore({
      linkedAnimalId: '',
      linkedAnimalName: '',
      title: 'Wean kits: Daisy (× Copper Creek Buck) [Rabbit]',
    });
    expect(findCoveringTask(implied, [tagged])?.id).toBe('t-existing');
  });

  it('covers nothing when the day or the animal differs', () => {
    expect(findCoveringTask(implied, [chore({ dueDateIso: '2027-06-01' })])).toBeNull();
    expect(
      findCoveringTask(implied, [
        chore({ linkedAnimalId: 'other', linkedAnimalName: 'Clover', title: 'Wean kits: Clover' }),
      ])
    ).toBeNull();
  });
});
