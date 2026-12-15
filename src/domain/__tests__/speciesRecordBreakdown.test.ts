/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The clear-data buttons name what they remove in plain words, such as
 * "2 rabbits, 1 breeding, 1 chore", and the words must add up to the real record counts.
 * PART 2 — FOR AI / DEVELOPERS: Unit coverage for the per-kind species record breakdown.
 */

import { describe, expect, it } from 'vitest';
import { makeCompactSampleSnapshot } from './testFixtures';
import {
  countSpeciesNonTestingRecords,
  countSpeciesTestingRecords,
} from '../models/helpers';
import {
  countSpeciesRecordBreakdown,
  formatSpeciesRecordBreakdown,
} from '../speciesRecordBreakdown';
import type { WorkspaceSnapshot } from '../models';

function realRabbitSnapshot(): WorkspaceSnapshot {
  const base = makeCompactSampleSnapshot();
  const realDoe = {
    ...base.animals[0],
    id: 'animal-real-doe',
    name: 'Real Doe',
    tattoo: 'REAL1',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };
  const realBuck = {
    ...base.animals[1],
    id: 'animal-real-buck',
    name: 'Real Buck',
    tattoo: 'REAL2',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };
  const realBreeding = {
    ...base.breedings[0],
    id: 'breeding-real-1',
    sireId: realBuck.id,
    damId: realDoe.id,
    sireName: realBuck.name,
    damName: realDoe.name,
  };
  const realChore = {
    ...base.tasks[0],
    id: 'task-real-1',
    title: 'Fill hay feeders',
    linkedAnimalId: realDoe.id,
    linkedAnimalName: realDoe.name,
    linkedBreedingId: realBreeding.id,
  };
  return {
    ...base,
    animals: [...base.animals, realDoe, realBuck],
    breedings: [...base.breedings, realBreeding],
    tasks: [...base.tasks, realChore],
  };
}

describe('species record breakdown wording', () => {
  it('breaks non-testing records down by kind in plain words', () => {
    const snapshot = realRabbitSnapshot();
    const breakdown = countSpeciesRecordBreakdown(snapshot, 'Rabbit', 'non-testing');

    expect(countSpeciesRecordBreakdown(snapshot, 'Rabbit', 'all').total).toBe(
      countSpeciesRecordBreakdown(snapshot, 'Rabbit', 'testing').total + breakdown.total
    );
    expect(countSpeciesRecordBreakdown(snapshot, 'Rabbit', 'testing').total).toBe(
      countSpeciesTestingRecords(snapshot, 'Rabbit')
    );
    expect(breakdown.total).toBe(countSpeciesNonTestingRecords(snapshot, 'Rabbit'));
    expect(breakdown).toMatchObject({ animals: 2, breedings: 1, chores: 1 });
    expect(formatSpeciesRecordBreakdown(breakdown, 'Rabbit')).toBe(
      '2 rabbits, 1 breeding, 1 chore'
    );
  });

  it('names the sample records by kind instead of a bare number', () => {
    const breakdown = countSpeciesRecordBreakdown(makeCompactSampleSnapshot(), 'Rabbit', 'testing');
    const text = formatSpeciesRecordBreakdown(breakdown, 'Rabbit');

    expect(breakdown.animals).toBeGreaterThan(0);
    expect(text).toMatch(/\d+ rabbits?/);
    expect(text).not.toMatch(/^\d+$/);
  });

  it('says no records when the breakdown is empty', () => {
    expect(
      formatSpeciesRecordBreakdown(countSpeciesRecordBreakdown(makeCompactSampleSnapshot(), 'Rabbit', 'non-testing'), 'Rabbit')
    ).toBe('no records');
  });
});
