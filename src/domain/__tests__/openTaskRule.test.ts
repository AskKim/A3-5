/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves that one rule decides which chores are open, and that no screen has
 * started counting them its own way again. The second test reads the source tree, so a sixth
 * definition fails here instead of showing up as a wrong number on a dashboard.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behaviour of `isTaskOpen` / `selectOpenTasks` / `countOpenTasks` (`src/domain/models/helpers.ts`) on a
 * fixture that covers every case the eleven old copies disagreed about: an open chore with a real due
 * date, an open chore with no date, an open chore dated `2026-13-01`, a completed chore, and a chore
 * for another species. Then a source scan: the only file allowed to filter on `completed` is the
 * owner, and nothing outside a test may compare it to `false`.
 */

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { countOpenTasks, isTaskOpen, selectOpenTasks } from '../scheduler';
import type { WorkspaceTask } from '../models';

const task = (over: Partial<WorkspaceTask> & { id: string }): WorkspaceTask =>
  ({
    species: 'Rabbit',
    title: 'Check water bottles',
    category: 'Care',
    priority: 'Normal',
    dueDateIso: '2026-12-13',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...over,
  }) as WorkspaceTask;

const fixture: WorkspaceTask[] = [
  task({ id: 't-open-dated' }),
  task({ id: 't-open-undated', dueDateIso: '' }),
  task({ id: 't-open-impossible', dueDateIso: '2026-13-01' }),
  task({ id: 't-done', completed: true }),
  task({ id: 't-alpaca', species: 'Alpaca' }),
];

describe('the open-chore rule', () => {
  it('calls a chore open exactly while it is not completed', () => {
    expect(isTaskOpen(fixture[0])).toBe(true);
    expect(isTaskOpen(fixture[3])).toBe(false);
  });

  it('counts every open chore when no query narrows it', () => {
    expect(countOpenTasks(fixture)).toBe(4);
  });

  it('keeps only real due dates when the caller needs a calendar day', () => {
    // `t-open-impossible` is dated 2026-13-01: a string, not a day, so the calendar feed drops it.
    expect(selectOpenTasks(fixture, { requireRealDueDate: true }).map((t) => t.id)).toEqual(['t-open-dated', 't-alpaca']);
  });

  it('scopes to one species without changing the open test', () => {
    expect(selectOpenTasks(fixture, { speciesName: 'alpaca' }).map((t) => t.id)).toEqual(['t-alpaca']);
    expect(countOpenTasks(fixture, { speciesName: 'Rabbit' })).toBe(3);
  });

  it('combines species and a real due date', () => {
    expect(selectOpenTasks(fixture, { speciesName: 'Rabbit', requireRealDueDate: true }).map((t) => t.id)).toEqual([
      't-open-dated',
    ]);
  });
});

/** Walk `src/` and return every file that filters tasks on `completed`, with its first line. */
const openFiltersWrittenByHand = (): string[] => {
  const root = path.join(process.cwd(), 'src');
  const owner = path.join('src', 'domain', 'models', 'helpers.ts');
  const pattern = /\.filter\([\s\S]{0,200}?!\s*[A-Za-z_$][\w$]*\.completed/;
  const offenders: string[] = [];
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.tsx?$/.test(entry.name)) continue;
    const full = path.join(entry.parentPath, entry.name);
    const relative = path.relative(process.cwd(), full).split(path.sep).join('/');
    if (relative.includes('/__tests__/') || relative === owner) continue;
    const source = readFileSync(full, 'utf8');
    const match = pattern.exec(source);
    if (match) offenders.push(`${relative}:${source.slice(0, match.index).split('\n').length}`);
  }
  return offenders;
};

describe('one definition, not two', () => {
  it('leaves the open-chore filter in the owner and nowhere else', () => {
    expect(openFiltersWrittenByHand()).toEqual([]);
  });

  it('never writes the open test as a comparison to false outside the owner', () => {
    const root = path.join(process.cwd(), 'src');
    const owner = path.join('src', 'domain', 'models', 'helpers.ts');
    const offenders: string[] = [];
    for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile() || !/\.tsx?$/.test(entry.name)) continue;
      const full = path.join(entry.parentPath, entry.name);
      const relative = path.relative(process.cwd(), full).split(path.sep).join('/');
      if (relative.includes('/__tests__/') || relative === owner) continue;
      const source = readFileSync(full, 'utf8');
      if (/\.completed\s*===\s*false/.test(source)) offenders.push(relative);
    }
    expect(offenders).toEqual([]);
  });
});
