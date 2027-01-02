/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared fixtures and dependency builder for the breeding hook tests.
 * This helper has no jsdom directive and does not render hooks or components.
 */

import { vi } from 'vitest';
import type { Animal, WorkspaceSnapshot, WorkspaceTask, BreedingRecord } from '../../domain/models';
import type { BreedingDeps } from '../workspaceStore/useBreeding';
import { PENDING_KEEPER_ACTION_STORAGE_KEY } from '../workspaceStore/pendingKeeperAction';
import { planKindlingImport } from '../../domain/importers/kindlingCsvImport';
import {
  countHerdFilterTabCounts,
  filterAndSortHerdAnimals,
} from '../../components/herd/herdSelectors';
import { isAnimalActive, normalizeAnimalStatus, promoteAgedKits } from '../../domain/models/helpers';
import { prepareHerdBossImport } from '../../domain/importers/herdBossRunState';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import {
  completeBreedingTaskWithOutcomeAction,
  deleteBreedingAction,
  logBreedingAction,
  recalculateBreedingPostBirthTasksAction,
  updateBreedingOutcomeAction,
  useBreeding,
} from '../workspaceStore/useBreeding';

const sire = { id: 's1', name: 'Buck', species: 'Rabbit', sex: 'Male', tattoo: 'B1' } as Animal;
const dam = { id: 'd1', name: 'Doe', species: 'Rabbit', sex: 'Female', tattoo: 'D1' } as Animal;

const breeding = (over: Partial<BreedingRecord> = {}): BreedingRecord =>
  ({
    id: 'b1',
    species: 'Rabbit',
    sireId: 's1',
    damId: 'd1',
    sireName: 'Buck',
    damName: 'Doe',
    bredDateIso: '2026-01-01',
    expectedDueDateIso: '2026-01-31',
    actualBirthDateIso: '',
    status: 'Bred',
    notes: '',
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    _rev: 1,
    ...over,
  }) as BreedingRecord;

const task = (over: Partial<WorkspaceTask> = {}): WorkspaceTask =>
  ({
    id: 't1',
    title: 'Palpate Doe',
    completed: false,
    dueDateIso: '2026-01-15',
    linkedBreedingId: 'b1',
    linkedAnimalIds: [],
    _rev: 1,
    ...over,
  }) as WorkspaceTask;

const snapshotOf = (over: Partial<WorkspaceSnapshot> = {}) =>
  ({
    animals: [sire, dam],
    breedings: [breeding()],
    tasks: [],
    speciesProfiles: [],
    settings: { workspaceName: 'Workspace', breederName: 'Kim' },
    ...over,
  }) as unknown as WorkspaceSnapshot;

function makeDeps(over: Partial<WorkspaceSnapshot> = {}) {
  const snapshot = snapshotOf(over);
  const deps: BreedingDeps = {
    snapshot,
    snapshotRef: { current: snapshot },
    activeSpeciesName: 'Rabbit',
    enqueueStoreMutation: vi.fn(async (fn: () => Promise<unknown>) => fn()) as unknown as <
      T,
    >(
      fn: () => Promise<T>
    ) => Promise<T>,
    adapter: {
      saveAnimalsBatch: vi.fn(async () => undefined),
      saveBreedingsBatch: vi.fn(async () => undefined),
      saveBreeding: vi.fn(async () => undefined),
      saveTasksBatch: vi.fn(async () => undefined),
      saveTask: vi.fn(async () => undefined),
      deleteTasksBatch: vi.fn(async () => undefined),
      deleteBreeding: vi.fn(async () => undefined),
    },
    deviceId: 'dev-1',
    nextEntityRev: vi.fn((_id: string, rev?: number) => (rev ?? 0) + 1),
    allocateNextLogicalCounter: vi.fn(() => 1),
    nowIsoUtc: vi.fn(() => '2026-01-20T10:00:00.000Z'),
    recordOutboxOps: vi.fn(async () => undefined),
    reloadFromAdapter: vi.fn(async () => undefined),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    isOnline: vi.fn(() => false),
    setPendingCalendarSync: vi.fn(),
  };
  return deps;
}

export {
  PENDING_KEEPER_ACTION_STORAGE_KEY,
  breeding,
  completeBreedingTaskWithOutcomeAction,
  countHerdFilterTabCounts,
  dam,
  deleteBreedingAction,
  filterAndSortHerdAnimals,
  isAnimalActive,
  logBreedingAction,
  makeAnimal,
  makeDeps,
  makeEmptySnapshot,
  makeSpeciesProfile,
  normalizeAnimalStatus,
  planKindlingImport,
  prepareHerdBossImport,
  promoteAgedKits,
  recalculateBreedingPostBirthTasksAction,
  sire,
  snapshotOf,
  task,
  updateBreedingOutcomeAction,
  useBreeding,
  vi,
};
export type { Animal, WorkspaceSnapshot, WorkspaceTask, BreedingRecord, BreedingDeps };
