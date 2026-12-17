/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour coverage for the snapshot write patch arms behind COVERAGE-WEAK-HOOKS-1: animals
 * insert in name order at the start, middle and end, an upsert keeps its id in place, care logs
 * and breedings order newest first, chores order open before done, and an empty patch keeps every
 * untouched collection by reference.
 */

import { describe, expect, it } from 'vitest';
import type {
  Animal,
  BreedingRecord,
  CareLog,
  WorkspaceSnapshot,
  WorkspaceTask,
} from '../../domain/models';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { applySnapshotWritePatch } from '../workspaceStore/snapshotWritePatch';

function animal(id: string, name: string): Animal {
  return { id, name } as Animal;
}

function careLog(id: string, dateIso: string): CareLog {
  return { id, dateIso } as CareLog;
}

function breeding(id: string, bredDateIso: string): BreedingRecord {
  return { id, bredDateIso } as BreedingRecord;
}

function task(id: string, dueDateIso: string, completed: boolean): WorkspaceTask {
  return { id, dueDateIso, completed } as WorkspaceTask;
}

function snapshot(partial: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot {
  return { ...makeEmptySnapshot(), ...partial };
}

describe('applySnapshotWritePatch', () => {
  it('returns a new snapshot with unchanged collection references for an empty patch', () => {
    const base = snapshot({
      animals: [animal('a', 'Alpha')],
      careLogs: [careLog('c', '2026-01-01')],
      breedings: [breeding('b', '2026-01-01')],
      tasks: [task('t', '2026-01-01', false)],
    });
    const next = applySnapshotWritePatch(base, {});
    expect(next).not.toBe(base);
    expect(next.animals).toBe(base.animals);
    expect(next.careLogs).toBe(base.careLogs);
    expect(next.breedings).toBe(base.breedings);
    expect(next.tasks).toBe(base.tasks);

    const empty = applySnapshotWritePatch(base, {
      animals: [],
      careLogs: [],
      breedings: [],
      tasks: [],
    });
    expect(empty.animals).toBe(base.animals);
    expect(empty.careLogs).toBe(base.careLogs);
    expect(empty.breedings).toBe(base.breedings);
    expect(empty.tasks).toBe(base.tasks);
  });

  it('inserts animals at the start, middle and end in name order and replaces an id in place', () => {
    const base = snapshot({
      animals: [animal('m', 'Moose'), animal('z', 'Zebra')],
    });
    const next = applySnapshotWritePatch(base, {
      animals: [animal('a', 'Ant'), animal('r', 'Rabbit'), animal('zz', 'Zzz'), animal('m', 'Aardvark')],
    });
    expect(next.animals.map((row) => row.id)).toEqual(['a', 'm', 'r', 'z', 'zz']);
    expect(next.animals.find((row) => row.id === 'm')?.name).toBe('Aardvark');
    // The original snapshot collection is untouched.
    expect(base.animals.map((row) => row.id)).toEqual(['m', 'z']);
  });

  it('inserts a blank-named animal ahead of named rows without reordering existing blank rows', () => {
    const base = snapshot({ animals: [animal('b', 'Beta'), animal('blank', '')] });
    const next = applySnapshotWritePatch(base, {
      animals: [animal('a', 'Alpha'), animal('blank2', '')],
    });
    expect(next.animals.map((row) => row.id)).toEqual(['blank2', 'a', 'b', 'blank']);
  });

  it('orders care logs and breedings newest first, including blank dates last', () => {
    const base = snapshot({
      careLogs: [careLog('c-mid', '2026-05-01'), careLog('c-empty', '')],
      breedings: [breeding('b-mid', '2026-05-01'), breeding('b-empty', '')],
    });
    const next = applySnapshotWritePatch(base, {
      careLogs: [careLog('c-new', '2026-06-01'), careLog('c-old', '2026-04-01')],
      breedings: [breeding('b-new', '2026-06-01'), breeding('b-old', '2026-04-01')],
    });
    expect(next.careLogs.map((row) => row.id)).toEqual(['c-new', 'c-mid', 'c-old', 'c-empty']);
    expect(next.breedings.map((row) => row.id)).toEqual(['b-new', 'b-mid', 'b-old', 'b-empty']);
  });

  it('orders open chores first by due date, then completed chores by due date', () => {
    const base = snapshot({
      tasks: [
        task('open-late', '2026-05-10', false),
        task('done-early', '2026-05-01', true),
        task('done-late', '2026-05-20', true),
      ],
    });
    const next = applySnapshotWritePatch(base, {
      tasks: [task('open-early', '2026-05-02', false), task('done-mid', '2026-05-15', true)],
    });
    expect(next.tasks.map((row) => row.id)).toEqual([
      'open-early',
      'open-late',
      'done-early',
      'done-mid',
      'done-late',
    ]);
  });
});
