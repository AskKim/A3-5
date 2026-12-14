// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A calendar import must not double a chore the keeper already has. This check
 * logs the same pairing twice: the second time the chores already exist, and the chore count does not
 * grow.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Proves `logBreedingWithCascade({ dedupeCascadedTasks: true })` — the flag the calendar import sets —
 * against the real cascade generator. The first write records the chores a pairing implies; the second
 * write runs with those chores already in the snapshot and must save none of them.
 */
import { describe, expect, it, vi } from 'vitest';
import type { Animal, WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';
import type { BreedingDeps } from '../workspaceStore/useBreeding';
import { logBreedingAction } from '../workspaceStore/useBreeding';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

vi.mock('../../utils/webFileActions', () => ({
  downloadTextFile: vi.fn(async () => undefined),
}));

const sire = makeAnimal('a-buck', {
  name: 'Copper Creek Buck',
  species: 'Rabbit',
  sex: 'Male',
});
const dam = makeAnimal('a-doe', { name: 'Daisy', species: 'Rabbit', sex: 'Female' });

function depsFor(tasks: WorkspaceTask[]) {
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals: [sire, dam],
    tasks,
  });
  const saved: WorkspaceTask[][] = [];
  const deps: BreedingDeps = {
    snapshot,
    snapshotRef: { current: snapshot },
    activeSpeciesName: 'Rabbit',
    enqueueStoreMutation: (async <T,>(fn: () => Promise<T>) =>
      fn()) as BreedingDeps['enqueueStoreMutation'],
    adapter: {
      saveAnimalsBatch: async () => undefined,
      saveBreeding: async () => undefined,
      saveTasksBatch: async (batch: WorkspaceTask[]) => {
        saved.push(batch);
      },
      saveTask: async () => undefined,
      deleteTasksBatch: async () => undefined,
      deleteBreeding: async () => undefined,
    },
    deviceId: 'dedupe-test-device',
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => '2026-12-14T10:00:00.000Z',
    recordOutboxOps: async () => undefined,
    reloadFromAdapter: async () => undefined,
    notify: () => undefined,
    reportPersistenceFailure: () => undefined,
    isOnline: () => false,
    setPendingCalendarSync: () => undefined,
  };
  return { deps, saved };
}

const pairing = {
  sire,
  dam,
  bredDateIso: '2026-12-03',
  status: 'Bred' as const,
  notes: 'Imported from the calendar (Rabbit)',
  autoScheduleChores: true,
};

describe('a calendar import does not double a chore', () => {
  it('leaves the chore count unchanged when every implied chore already exists', async () => {
    // First write: the chores this pairing implies, exactly as the Breeding page would make them.
    const first = depsFor([]);
    await logBreedingAction(first.deps, pairing);
    const cascade = first.saved.flat();
    expect(cascade.length).toBeGreaterThan(0);

    // Second write: the same pairing, with those chores already on the workspace.
    const second = depsFor(cascade);
    const ok = await logBreedingAction(second.deps, { ...pairing, dedupeCascadedTasks: true });

    expect(ok).toBe(true);
    expect(second.saved.flat()).toHaveLength(0);
    expect(cascade.length + second.saved.flat().length).toBe(cascade.length);
  });

  it('adds only the chores that are missing', async () => {
    const first = depsFor([]);
    await logBreedingAction(first.deps, pairing);
    const cascade = first.saved.flat();
    const weaning = cascade.find((task) => task.category === 'Weaning');
    expect(weaning).toBeTruthy();

    const second = depsFor([weaning!]);
    await logBreedingAction(second.deps, { ...pairing, dedupeCascadedTasks: true });
    const added = second.saved.flat();

    expect(added.some((task) => task.category === 'Weaning')).toBe(false);
    expect(added).toHaveLength(cascade.length - 1);
  });

  it('still writes every chore when the flag is off', async () => {
    const first = depsFor([]);
    await logBreedingAction(first.deps, pairing);
    const cascade = first.saved.flat();

    const second = depsFor(cascade);
    await logBreedingAction(second.deps, pairing);
    expect(second.saved.flat()).toHaveLength(cascade.length);
  });
});
