/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared fixtures, prop builder and mock reset for the BreedingScreen deep render tests.
 * This helper has no jsdom directive and does not render components.
 */

import { vi } from 'vitest';
import type { ComponentProps } from 'react';
import type { BreedingScreen } from '../BreedingScreen';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import {
  getSpeciesIdentifierLabels,
  type Animal,
  type WorkspaceTask,
  type BreedingRecord,
} from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { clearSandboxModuleOverrides } from '../../app/moduleHiderIds';

// Every icon in the breeding screen and its child panels is decorative; the tests assert text,
// roles and classes, never the SVG artwork. Stubbing the icon components keeps the same DOM hooks
// while avoiding icon trees rebuilt on every render.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

const TS = '2026-01-15T12:00:00.000Z';

const profile = makeSpeciesProfile('Rabbit');
const settings = makeSettings();
const idLabels = getSpeciesIdentifierLabels(profile.name);

const sire = makeAnimal('sire-1', { name: 'Clover', tattoo: 'CL1', sex: 'Male' });
const dam = makeAnimal('dam-1', { name: 'Willow', tattoo: 'WL2', sex: 'Female' });
const rivalBuck = makeAnimal('sire-2', { name: 'Juniper', tattoo: 'JP3', sex: 'Male' });
const rivalDoe = makeAnimal('dam-2', { name: 'Fern', tattoo: 'FN4', sex: 'Female' });
const archivedDoe = makeAnimal('dam-arch', {
  name: 'Hazel',
  tattoo: 'HZ9',
  sex: 'Female',
  status: 'Archived',
});

function makeBreeding(
  overrides: Partial<BreedingRecord> & Pick<BreedingRecord, 'id'>
): BreedingRecord {
  return {
    species: profile.name,
    sireId: sire.id,
    damId: dam.id,
    sireName: sire.name,
    damName: dam.name,
    bredDateIso: '2026-03-01',
    expectedDueDateIso: '2026-04-01',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

const bredRecord = makeBreeding({ id: 'br-bred', notes: 'East nestbox, 2 fall-offs' });
const bornRecord = makeBreeding({
  id: 'br-born',
  status: 'Born',
  bredDateIso: '2026-03-05',
  expectedDueDateIso: '2026-04-05',
  actualBirthDateIso: '2026-04-02',
  liveCount: 7,
  stillbornCount: 1,
  notes: 'West nestbox litter of 8',
});
const missedRecord = makeBreeding({
  id: 'br-missed',
  status: 'Missed',
  notes: 'Cancelled pairing',
});

const staleWeaningTask: WorkspaceTask = {
  id: 'task-wean',
  species: profile.name,
  title: 'Wean kits: 8-week check',
  category: 'Weaning',
  priority: 'Normal',
  startDateIso: '',
  dueDateIso: '2026-04-20',
  linkedAnimalId: dam.id,
  linkedAnimalName: dam.name,
  linkedBreedingId: bornRecord.id,
  completed: false,
  createdAt: TS,
  updatedAt: TS,
};

const defaultAnimals = [sire, dam, rivalBuck, rivalDoe];
const defaultBreedings = [bredRecord, bornRecord, missedRecord];
const defaultSnapshot = makeEmptySnapshot({
  speciesProfiles: [profile],
  animals: defaultAnimals,
  breedings: defaultBreedings,
  tasks: [],
});
const defaultActiveData = activeDataFrom(defaultSnapshot, profile.name);

function makeActiveData(
  overrides: {
    animals?: Animal[];
    breedings?: BreedingRecord[];
    tasks?: WorkspaceTask[];
  } = {}
): ActiveSpeciesData {
  if (!overrides.animals && !overrides.breedings && !overrides.tasks) {
    return defaultActiveData;
  }
  const animals = overrides.animals ?? defaultAnimals;
  const breedings = overrides.breedings ?? defaultBreedings;
  return activeDataFrom(
    {
      ...defaultSnapshot,
      animals,
      breedings,
      tasks: overrides.tasks ?? [],
    },
    profile.name
  );
}

type ScreenProps = ComponentProps<typeof BreedingScreen>;
type LogParams = Parameters<ScreenProps['onLogBreeding']>[0];
type OutcomePatch = Parameters<ScreenProps['onUpdateOutcome']>[1];

function deferAnswer<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((nextResolve, nextReject) => {
    resolve = nextResolve;
    reject = nextReject;
  });
  return { promise, resolve, reject };
}

function buildScreenProps(overrides: Partial<ScreenProps> = {}) {
  return {
    activeData: makeActiveData(),
    settings,
    onLogBreeding: vi.fn(async (_params: LogParams) => true),
    onUpdateOutcome: vi.fn(async (_record: BreedingRecord, _patch: OutcomePatch) => true),
    onRecalculatePostBirthTasks: vi.fn(async (_id: string) => true),
    onDeleteBreeding: vi.fn(),
    onConsumePreselectedGrowthAnimalIds: vi.fn(),
    onSaveTargetWeightCurve: vi.fn(async () => true),
    onUpdateSettings: vi.fn(),
    ...overrides,
  };
}

function resetBreedingTestMocks(): void {
  vi.restoreAllMocks();
  clearSandboxModuleOverrides();
}

export {
  TS,
  profile,
  settings,
  idLabels,
  sire,
  dam,
  rivalBuck,
  rivalDoe,
  archivedDoe,
  makeBreeding,
  bredRecord,
  bornRecord,
  missedRecord,
  staleWeaningTask,
  defaultAnimals,
  defaultBreedings,
  defaultSnapshot,
  defaultActiveData,
  makeActiveData,
  buildScreenProps,
  deferAnswer,
  resetBreedingTestMocks,
};

export type { ScreenProps, LogParams, OutcomePatch };
