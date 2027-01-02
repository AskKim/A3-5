/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Fixture builders and light contract mocks for the Home species flow render suite. The screen,
 * its cards, alerts, agenda and sample-data notice stay real; only the storage port, the device
 * capability card and two unrelated model re-exports are replaced by light contracts.
 */
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../../domain/__tests__/testFixtures';
import type {
  BreedingRecord,
  CageLocation,
  CareLog,
  SpeciesProfile,
  WorkspaceSnapshot,
  WorkspaceTask,
} from '../../../domain/models';
import { todayDateIso } from '../../../domain/models';

export const TODAY = todayDateIso();

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const rabbit = makeSpeciesProfile('Rabbit');
export const sheep = makeSpeciesProfile('Sheep');
export const goat = makeSpeciesProfile('Goat');

export const memoRabbit: SpeciesProfile = {
  ...rabbit,
  memoText: 'Breed the red doe back in spring.\nCheck the nest boxes first.',
  memoUpdatedAt: '2026-06-01T09:00:00.000Z',
};

export function makeTask(
  overrides: Partial<WorkspaceTask> & Pick<WorkspaceTask, 'id' | 'species'>
): WorkspaceTask {
  return {
    title: 'Feed the herd',
    category: 'Care',
    priority: 'High',
    dueDateIso: TODAY,
    startDateIso: '',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: '2026-06-01T10:00:00.000Z',
    updatedAt: '2026-06-01T10:00:00.000Z',
    ...overrides,
  };
}

export function makeBreeding(overrides: Partial<BreedingRecord> = {}): BreedingRecord {
  return {
    id: 'b1',
    species: 'Rabbit',
    sireId: 's1',
    damId: 'd1',
    sireName: 'Copper Creek Rufus',
    damName: 'Copper Creek Clover',
    bredDateIso: addDays(TODAY, -29),
    expectedDueDateIso: addDays(TODAY, 2),
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: '2026-06-01T10:00:00.000Z',
    updatedAt: '2026-06-01T10:00:00.000Z',
    ...overrides,
  };
}

export function makeCareLog(overrides: Partial<CareLog> = {}): CareLog {
  return {
    id: 'l1',
    species: 'Rabbit',
    animalId: 'a1',
    dateIso: addDays(TODAY, -2),
    type: 'Health / Vet',
    title: 'Vet treatment',
    weightGrams: 0,
    showLegEarned: false,
    medicationName: 'Ivermectin',
    dosage: '0.2 mL',
    administrationRoute: 'SubQ',
    withdrawalDays: 7,
    withdrawalClearDateIso: addDays(TODAY, 5),
    notes: '',
    createdAt: '2026-06-01T10:00:00.000Z',
    updatedAt: '2026-06-01T10:00:00.000Z',
    ...overrides,
  };
}

export function makeCage(overrides: Partial<CageLocation> = {}): CageLocation {
  return {
    id: 'c1',
    species: 'Rabbit',
    label: 'R-9',
    section: 'Barn A',
    capacity: 1,
    notes: '',
    createdAt: '2026-06-01T10:00:00.000Z',
    updatedAt: '2026-06-01T10:00:00.000Z',
    ...overrides,
  };
}

export function baseSnapshot(overrides: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot {
  return makeEmptySnapshot({
    settings: makeSettings({ workspaceNameOnboarded: true, workspaceName: 'Meadowbrook' }),
    speciesProfiles: [memoRabbit, sheep, goat],
    animals: [
      makeAnimal('a1', { name: 'Willow', cageLocation: 'R-9' }),
      makeAnimal('a2', { name: 'Juniper', cageLocation: 'R-9' }),
      makeAnimal('a3', { name: 'Marlow', cageLocation: 'R-2', needsAttention: true }),
    ],
    cages: [makeCage()],
    breedings: [makeBreeding()],
    tasks: [
      makeTask({ id: 't-rabbit', species: 'Rabbit', title: 'Feed the herd' }),
      makeTask({ id: 't-sheep', species: 'Sheep', title: 'Trim hooves' }),
    ],
    careLogs: [makeCareLog()],
    ...overrides,
  });
}

/** Light storage port: the suite never renders the Pause App Updates notice. */
export function sp() {
  return {
    useConnectivityStatus: () => ({
      manualOffline: false,
      setManualOffline: () => undefined,
    }),
  };
}

/** Light device card: capability props are never passed by this suite. */
export function dcap() {
  return {
    DeviceCapabilityCard: () => null,
  };
}
