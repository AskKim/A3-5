/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * A non-sample animal with a sample rabbit as Sire or Dam is sample-managed itself: it is counted
 * with sample data, left out of backups that exclude sample data, and kept by a backup that
 * includes sample animals. Sample cleanup removes only `seed-` animals, so the keeper animal stays
 * and its sample parent link is cleared.
 */

import { describe, expect, it } from 'vitest';
import {
  countSpeciesRecordBreakdown,
  countSpeciesTestingAnimals,
  countSpeciesTestingRecords,
} from '../models';
import { evaluateSetupState } from '../onboarding';
import { hasNonTestingWorkspaceData } from '../backupStatus';
import { evaluateSampleDataNudges } from '../sampleDataNudges';
import { purgeSpeciesNonTestingDataPure, purgeSpeciesTestingDataPure } from '../sampleDataPurge';
import { exportWorkspaceBackupJson } from '../syncAndExports';
import { clearStorageStressRows } from '../storageStress';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';

function linkedSnapshot() {
  return makeEmptySnapshot({
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals: [
      makeAnimal('seed-sire', { species: 'Rabbit', sex: 'Male' }),
      makeAnimal('seed-dam', { species: 'Rabbit', sex: 'Female' }),
      makeAnimal('keeper-child-sire', { species: 'Rabbit', sireId: 'seed-sire' }),
      makeAnimal('keeper-child-dam', { species: 'Rabbit', damId: 'seed-dam' }),
      makeAnimal('keeper-own', { species: 'Rabbit' }),
    ],
  });
}

describe('sample-managed child of a sample parent', () => {
  it('counts the linked child as sample data and leaves it out of real counts before cleanup', () => {
    const snapshot = linkedSnapshot();

    expect(countSpeciesTestingAnimals(snapshot, 'Rabbit')).toBe(4);
    expect(countSpeciesTestingRecords(snapshot, 'Rabbit')).toBe(4);
    const setup = evaluateSetupState(snapshot);
    expect(setup.sampleAnimalCount).toBe(4);
    expect(setup.sampleRecordCount).toBe(4);
    expect(setup.realRecordCount).toBe(1);

    const nudges = evaluateSampleDataNudges(snapshot);
    expect(nudges.sampleAnimalCount).toBe(4);
    expect(nudges.rows[0]).toMatchObject({
      speciesName: 'Rabbit',
      sampleAnimalCount: 4,
      realAnimalCount: 1,
      realRecordCount: 1,
    });

    const testing = countSpeciesRecordBreakdown(snapshot, 'Rabbit', 'testing');
    expect(testing.animals).toBe(4);
    expect(countSpeciesRecordBreakdown(snapshot, 'Rabbit', 'non-testing').animals).toBe(1);
  });

  it('keeps the linked child on sample cleanup, clears its parent link, and drops the counts to zero', () => {
    const before = linkedSnapshot();
    const result = purgeSpeciesTestingDataPure(before, 'Rabbit');
    const after = result.nextSnapshot;

    expect(result.removedAnimalIds.has('keeper-child-sire')).toBe(false);
    expect(result.removedAnimalIds.has('keeper-child-dam')).toBe(false);
    expect(after.animals.map((a) => a.id)).toEqual([
      'keeper-child-sire',
      'keeper-child-dam',
      'keeper-own',
    ]);
    expect(after.animals.find((a) => a.id === 'keeper-child-sire')?.sireId).toBe('');
    expect(after.animals.find((a) => a.id === 'keeper-child-dam')?.damId).toBe('');
    expect(result.clearedParentLinks).toBe(2);
    expect(evaluateSetupState(after).sampleAnimalCount).toBe(0);
    expect(evaluateSetupState(after).sampleRecordCount).toBe(0);
    expect(countSpeciesTestingAnimals(after, 'Rabbit')).toBe(0);
    expect(evaluateSampleDataNudges(after).sampleAnimalCount).toBe(0);
  });

  it('keeps the linked child out of a backup that excludes sample data and keeps it when included', () => {
    const snapshot = linkedSnapshot();

    const excluded = JSON.parse(
      exportWorkspaceBackupJson(snapshot, { includeSampleData: false })
    ) as { animals: Array<{ id: string }> };
    expect(excluded.animals.map((a) => a.id)).toEqual(['keeper-own']);

    const included = JSON.parse(
      exportWorkspaceBackupJson(snapshot, { includeSampleData: true })
    ) as { animals: Array<{ id: string }> };
    expect(included.animals.map((a) => a.id)).toContain('keeper-child-sire');
    expect(included.animals.map((a) => a.id)).toContain('keeper-child-dam');
    expect(included.animals.map((a) => a.id)).toContain('seed-sire');
  });

  it('treats a workspace holding only samples and their children as sample-only for backup prompts', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [
        makeAnimal('seed-sire', { species: 'Rabbit', sex: 'Male' }),
        makeAnimal('keeper-child', { species: 'Rabbit', sireId: 'seed-sire' }),
      ],
    });
    expect(hasNonTestingWorkspaceData(snapshot)).toBe(false);
    expect(hasNonTestingWorkspaceData(linkedSnapshot())).toBe(true);
  });

  it('keeps the linked child when the keeper removes their own non-sample data', () => {
    const snapshot = linkedSnapshot();
    const result = purgeSpeciesNonTestingDataPure(snapshot, 'Rabbit');
    const ids = result.nextSnapshot.animals.map((a) => a.id);
    expect(ids).toContain('keeper-child-sire');
    expect(ids).toContain('keeper-child-dam');
    expect(ids).not.toContain('keeper-own');
  });

  it('leaves the linked child alone when Storage Stress Clear removes its own marked rows', () => {
    const snapshot = linkedSnapshot();
    const cleared = clearStorageStressRows(snapshot);
    expect(cleared.animals.map((a) => a.id)).toContain('keeper-child-sire');
    expect(cleared.animals.map((a) => a.id)).toContain('keeper-child-dam');
  });

  it('tags descendants at any depth under a sample parent, not only three generations', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [
        makeAnimal('gen-5', { species: 'Rabbit', damId: 'gen-4' }),
        makeAnimal('gen-4', { species: 'Rabbit', sireId: 'gen-3' }),
        makeAnimal('gen-3', { species: 'Rabbit', damId: 'gen-2' }),
        makeAnimal('gen-2', { species: 'Rabbit', sireId: 'gen-1' }),
        makeAnimal('gen-1', { species: 'Rabbit', sireId: 'seed-sire' }),
        makeAnimal('seed-sire', { species: 'Rabbit', sex: 'Male' }),
        makeAnimal('keeper-own', { species: 'Rabbit' }),
      ],
    });

    expect(countSpeciesTestingAnimals(snapshot, 'Rabbit')).toBe(6);
    expect(evaluateSetupState(snapshot).sampleAnimalCount).toBe(6);
    expect(evaluateSampleDataNudges(snapshot).sampleAnimalCount).toBe(6);

    const excluded = JSON.parse(
      exportWorkspaceBackupJson(snapshot, { includeSampleData: false })
    ) as { animals: Array<{ id: string }> };
    expect(excluded.animals.map((a) => a.id)).toEqual(['keeper-own']);

    const after = purgeSpeciesTestingDataPure(snapshot, 'Rabbit').nextSnapshot;
    expect(after.animals.map((a) => a.id)).toEqual([
      'gen-5',
      'gen-4',
      'gen-3',
      'gen-2',
      'gen-1',
      'keeper-own',
    ]);
    expect(after.animals.find((a) => a.id === 'gen-1')?.sireId).toBe('');
    expect(evaluateSetupState(after).sampleAnimalCount).toBe(0);
  });
});
