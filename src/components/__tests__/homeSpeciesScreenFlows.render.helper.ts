/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared mocks, fixtures and builders for the home species screen flow tests.
 * No jsdom directive and no render setup.
 */

import type { ComponentProps } from 'react';
import { vi } from 'vitest';
import { HomeSpeciesScreen } from '../HomeSpeciesScreen';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import type {
  BreedingRecord,
  CageLocation,
  CareLog,
  SpeciesProfile,
  WorkspaceSnapshot,
  WorkspaceTask,
} from '../../domain/models';
import { todayDateIso } from '../../domain/models';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

const TODAY = todayDateIso();

/** Module ids this file switches off; the real predicate decides every other id. */
const { HIDDEN_MODULES } = vi.hoisted(() => ({ HIDDEN_MODULES: new Set<string>() }));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      HIDDEN_MODULES.has(id) ? false : actual.isModuleEnabled(config, id),
  };
});

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const rabbit = makeSpeciesProfile('Rabbit');
const sheep = makeSpeciesProfile('Sheep');
const goat = makeSpeciesProfile('Goat');

const memoRabbit: SpeciesProfile = {
  ...rabbit,
  memoText: 'Breed the red doe back in spring.\nCheck the nest boxes first.',
  memoUpdatedAt: '2026-11-30T09:00:00.000Z',
};

function makeTask(overrides: Partial<WorkspaceTask> & Pick<WorkspaceTask, 'id' | 'species'>): WorkspaceTask {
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
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-11-01T10:00:00.000Z',
    ...overrides,
  };
}

function makeBreeding(overrides: Partial<BreedingRecord> = {}): BreedingRecord {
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
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-11-01T10:00:00.000Z',
    ...overrides,
  };
}

function makeCareLog(overrides: Partial<CareLog> = {}): CareLog {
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
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-11-01T10:00:00.000Z',
    ...overrides,
  };
}

function makeCage(overrides: Partial<CageLocation> = {}): CageLocation {
  return {
    id: 'c1',
    species: 'Rabbit',
    label: 'R-9',
    section: 'Barn A',
    capacity: 1,
    notes: '',
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-11-01T10:00:00.000Z',
    ...overrides,
  };
}

function baseSnapshot(overrides: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot {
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

export {
  HIDDEN_MODULES,
  HomeSpeciesScreen,
  TODAY,
  addDays,
  baseSnapshot,
  clearSandboxModuleOverrides,
  goat,
  makeAnimal,
  makeBreeding,
  makeCage,
  makeCareLog,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
  makeTask,
  memoRabbit,
  rabbit,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
  sheep,
  todayDateIso,
  vi,
};
export type { BreedingRecord, CageLocation, CareLog, SpeciesProfile, WorkspaceSnapshot, WorkspaceTask };
