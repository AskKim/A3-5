/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The app asks one question in many places — "does this workspace hold the
 * keeper's own data, or only the sample herd?" A wrong answer hides the Getting Started screen,
 * nags about a backup that is not needed, or deletes a record the keeper typed. These tests pin the
 * boundary with the real sample herd and the real reflow fixture, so a change to either cannot move
 * it quietly.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The boundary is the `seed-` id marker, never a row count. Every case here builds the sample herd
 * with `buildFullPredefinedSampleSnapshot()` (which now ships its own `seed-` photos) or imports
 * `scripts/fixtures/reflow-seed.json` through the app's own parser, then checks the four readers:
 * `hasNonTestingWorkspaceData`, `evaluateSetupState`, `hasWorkspaceDataToProtect` and
 * `purgeSpeciesTestingDataPure`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  hasNonTestingWorkspaceData,
  hasWorkspaceDataToProtect,
} from '../backupStatus';
import { evaluateSetupState } from '../onboarding';
import { buildFullPredefinedSampleSnapshot } from '../sampleData';
import { purgeSpeciesTestingDataPure } from '../sampleDataPurge';
import { parseWorkspaceBackupJson } from '../syncAndExports';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';

const REFLOW_FIXTURE = path.join(process.cwd(), 'scripts/fixtures/reflow-seed.json');

describe('the sample herd never reads as real use', () => {
  it('does not count the herd’s own seed- photos as the keeper’s data', () => {
    const sampleHerd = buildFullPredefinedSampleSnapshot();
    expect(sampleHerd.animalPhotos?.length ?? 0).toBeGreaterThan(0);
    expect(sampleHerd.animalPhotos!.every((photo) => photo.id.startsWith('seed-'))).toBe(true);

    expect(hasNonTestingWorkspaceData(sampleHerd)).toBe(false);
    expect(evaluateSetupState(sampleHerd).isPristineWorkspace).toBe(true);
  });

  it('counts a photo the keeper adds to a sample animal as real use', () => {
    const sampleHerd = buildFullPredefinedSampleSnapshot();
    const seedPhoto = sampleHerd.animalPhotos![0];
    const withKeeperPhoto = {
      ...sampleHerd,
      animalPhotos: [...sampleHerd.animalPhotos!, { ...seedPhoto, id: 'photo-keeper-1' }],
    };

    expect(hasNonTestingWorkspaceData(withKeeperPhoto)).toBe(true);
    const state = evaluateSetupState(withKeeperPhoto);
    expect(state.isPristineWorkspace).toBe(false);
    expect(state.realRecordCount).toBe(1);
    expect(state.needsGettingStarted).toBe(false);
  });

  it('keeps the keeper’s own rows and clears the link to the sample animal', () => {
    const sampleHerd = buildFullPredefinedSampleSnapshot();
    const seedRabbit = sampleHerd.animals.find(
      (animal) =>
        animal.species === 'Rabbit' &&
        animal.id.startsWith('seed-') &&
        sampleHerd.animalPhotos!.some((photo) => photo.animalId === animal.id)
    )!;
    const seedPhoto = sampleHerd.animalPhotos!.find((photo) => photo.animalId === seedRabbit.id)!;
    const seedTask = sampleHerd.tasks[0];
    const seedCareLog = sampleHerd.careLogs[0];
    const withKeeperRows = {
      ...sampleHerd,
      animalPhotos: [...sampleHerd.animalPhotos!, { ...seedPhoto, id: 'photo-keeper-1' }],
      tasks: [
        ...sampleHerd.tasks,
        {
          ...seedTask,
          id: 'task-keeper-1',
          species: 'Rabbit',
          linkedAnimalId: seedRabbit.id,
          linkedAnimalName: seedRabbit.name,
        },
      ],
      careLogs: [
        ...sampleHerd.careLogs,
        {
          ...seedCareLog,
          id: 'care-keeper-1',
          species: 'Rabbit',
          animalId: seedRabbit.id,
          notes: 'Weighed after kindling',
        },
      ],
    };

    const result = purgeSpeciesTestingDataPure(withKeeperRows, 'Rabbit');
    expect(result.keptAttachedRecords).toBe(3);

    // The photo is kept as an orphan, with its caption and bytes intact.
    const keptPhoto = result.nextSnapshot.animalPhotos!.find((photo) => photo.id === 'photo-keeper-1');
    expect(keptPhoto?.animalId).toBe('');

    // The chore is kept, unlinked, with the sample animal's name still on it.
    const keptTask = result.nextSnapshot.tasks.find((task) => task.id === 'task-keeper-1');
    expect(keptTask?.linkedAnimalId).toBe('');
    expect(keptTask?.linkedBreedingId).toBe('');
    expect(keptTask?.linkedAnimalName).toBe(seedRabbit.name);

    // The care log is kept, unlinked, with the name in its note.
    const keptLog = result.nextSnapshot.careLogs.find((log) => log.id === 'care-keeper-1');
    expect(keptLog?.animalId).toBe('');
    expect(keptLog?.notes).toContain('Weighed after kindling');
    expect(keptLog?.notes).toContain(`Sample animal: ${seedRabbit.name} (removed)`);

    // A herd with nothing but seed rows keeps nothing extra.
    expect(purgeSpeciesTestingDataPure(sampleHerd, 'Rabbit').keptAttachedRecords).toBe(0);
  });

  it('protects a workspace that holds real records but no animals yet', () => {
    const memoOnly = makeEmptySnapshot({
      speciesProfiles: [
        { ...makeEmptySnapshot().speciesProfiles[0], memoText: 'Spring weigh-in notes' },
      ],
    });

    expect(hasWorkspaceDataToProtect(memoOnly)).toBe(true);
    expect(hasWorkspaceDataToProtect(makeEmptySnapshot())).toBe(false);
    // A sample-only workspace still gets a safety copy, as it did before.
    expect(hasWorkspaceDataToProtect(buildFullPredefinedSampleSnapshot())).toBe(true);
    expect(hasWorkspaceDataToProtect(makeEmptySnapshot({ animals: [makeAnimal('a1')] }))).toBe(true);
  });
});

describe('the reflow fixture never reads as the sample herd', () => {
  it('imports as real use, so no sample prompt or sample purge touches it', () => {
    const json = fs.readFileSync(REFLOW_FIXTURE, 'utf8');
    const snapshot = parseWorkspaceBackupJson(json, makeSettings());

    expect(hasNonTestingWorkspaceData(snapshot)).toBe(true);
    const state = evaluateSetupState(snapshot);
    expect(state.isPristineWorkspace).toBe(false);
    expect(state.realRecordCount).toBeGreaterThan(0);
    expect(state.needsGettingStarted).toBe(false);
    expect(state.sampleRecordCount).toBe(0);
  });
});
