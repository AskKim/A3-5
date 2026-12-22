/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Keeper walk 2026-12-15, finding 6: a cold-store animal and its photo vanished from the complete
 * ZIP and full JSON exports, and a new-phone restore brought neither back. This is the failing-first
 * test: offload one animal, build both exports from the remaining workspace, and prove what each
 * file holds.
 */
import { describe, expect, it } from 'vitest';
import { parseBackupArchiveInput, buildCompleteBackupZipArchive } from '../backupArchive';
import {
  buildColdStoreBundle,
  mergeColdStoreBundlesIntoExportSnapshot,
  unpackColdStoreBundle,
} from '../backupVault';
import { rebuildColdStoreBundlesFromRestoredSnapshot } from '../backupVaultMerge';
import { exportWorkspaceBackupJson, parseWorkspaceBackupJsonWithStamp } from '../syncAndExports';
import type { AnimalPhoto, CareLog } from '../models';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

function makeFlintSnapshot() {
  const flint = makeAnimal('flint-id', {
    name: 'Flint',
    tattoo: 'NZR-501',
    sex: 'Male',
    status: 'Sold',
    soldDateIso: '2026-12-01',
    registrationNumber: 'ARBA-501',
    notes: 'Original Flint notes',
  });
  const juniper = makeAnimal('juniper-id', {
    name: 'Juniper',
    tattoo: 'NZR-502',
    sex: 'Female',
  });
  const photo: AnimalPhoto = {
    id: 'photo-flint',
    species: 'Rabbit',
    animalId: 'flint-id',
    isPrimary: true,
    sortOrder: 0,
    caption: 'Flint cover',
    originalFileName: 'flint.png',
    mimeType: 'image/png',
    width: 1,
    height: 1,
    originalBytes: 68,
    storedBytes: 68,
    thumbnailDataUrl: TINY_PNG,
    dataUrl: TINY_PNG,
    createdAt: '2026-01-15T12:00:00.000Z',
    updatedAt: '2026-01-15T12:00:00.000Z',
  };
  const log: CareLog = {
    id: 'log-flint',
    species: 'Rabbit',
    animalId: 'flint-id',
    dateIso: '2026-06-01',
    type: 'Weight Check',
    title: 'Flint weigh-in',
    weightGrams: 4100,
    withdrawalDays: 0,
    withdrawalClearDateIso: '',
    showLegEarned: false,
    notes: '',
    createdAt: '2026-06-01T00:00:00.000Z',
    updatedAt: '2026-06-01T00:00:00.000Z',
  };
  return makeEmptySnapshot({
    settings: makeSettings({ workspaceName: 'Willow Walk Rabbitry' }),
    animals: [flint, juniper],
    animalPhotos: [photo],
    careLogs: [log],
  });
}

describe('exports while an animal sits in the cold store', () => {
  it('writes the cold-store animal, its ARBA number, its cold-store flag and its photo into the ZIP and JSON', () => {
    const original = makeFlintSnapshot();
    const built = buildColdStoreBundle(original, ['flint-id']);

    // Offload removed Flint and his photo from the active workspace, as the keeper saw.
    expect(built.nextActiveSnapshot.animals.map((a) => a.id)).toEqual(['juniper-id']);
    expect(built.nextActiveSnapshot.animalPhotos).toHaveLength(0);

    const unpacked = unpackColdStoreBundle(built.zipBytes, original.settings);
    const merged = mergeColdStoreBundlesIntoExportSnapshot(built.nextActiveSnapshot, [unpacked]);
    expect(merged.coldAnimalCount).toBe(1);
    expect(merged.coldPhotoCount).toBe(1);
    expect(merged.coldCareLogCount).toBe(1);
    // The live snapshot is not changed by the export merge.
    expect(built.nextActiveSnapshot.animals).toHaveLength(1);

    // Complete Backup (.ZIP): the file holds both animals, Flint's photo and his cold-store flag.
    const archive = buildCompleteBackupZipArchive(merged.snapshot, undefined, {
      includeBinders: false,
    });
    const parsedZip = parseBackupArchiveInput(archive.bytes, 'backup.zip', original.settings);
    expect(parsedZip.kind).toBe('full_snapshot');
    if (parsedZip.kind !== 'full_snapshot') return;
    expect(parsedZip.snapshot.animals).toHaveLength(2);
    const zipFlint = parsedZip.snapshot.animals.find((a) => a.id === 'flint-id');
    expect(zipFlint).toBeTruthy();
    expect(zipFlint!.name).toBe('Flint');
    expect(zipFlint!.tattoo).toBe('NZR-501');
    expect(zipFlint!.registrationNumber).toBe('ARBA-501');
    expect(zipFlint!.status).toBe('Sold');
    expect(zipFlint!.offloadedColdKey).toBe(built.coldKey);
    expect(zipFlint!.offloadedAtIso).toBeTruthy();
    expect(zipFlint!.notes).toBe('Original Flint notes');
    expect(parsedZip.snapshot.animalPhotos).toHaveLength(1);
    const zipPhoto = parsedZip.snapshot.animalPhotos[0];
    expect(zipPhoto.id).toBe('photo-flint');
    expect(zipPhoto.animalId).toBe('flint-id');
    expect(zipPhoto.dataUrl).toContain('data:image/png;base64,');
    expect(parsedZip.snapshot.careLogs.map((l) => l.id)).toContain('log-flint');

    // Timestamped Full Backup (.JSON): the same records and flag.
    const jsonText = exportWorkspaceBackupJson(merged.snapshot);
    const { snapshot: jsonSnap } = parseWorkspaceBackupJsonWithStamp(jsonText, original.settings);
    expect(jsonSnap.animals).toHaveLength(2);
    const jsonFlint = jsonSnap.animals.find((a) => a.id === 'flint-id');
    expect(jsonFlint).toBeTruthy();
    expect(jsonFlint!.registrationNumber).toBe('ARBA-501');
    expect(jsonFlint!.offloadedColdKey).toBe(built.coldKey);
    expect(jsonSnap.animalPhotos).toHaveLength(1);
    expect(jsonSnap.animalPhotos[0].animalId).toBe('flint-id');
    expect(jsonSnap.animalPhotos[0].dataUrl).toContain('data:image/png;base64,');
  });

  it('puts a restored cold-store animal back into a cold-store bundle with its original key, time and ARBA number', () => {
    const original = makeFlintSnapshot();
    const built = buildColdStoreBundle(original, ['flint-id']);
    const merged = mergeColdStoreBundlesIntoExportSnapshot(built.nextActiveSnapshot, [
      unpackColdStoreBundle(built.zipBytes, original.settings),
    ]);
    const parsedZip = parseBackupArchiveInput(
      buildCompleteBackupZipArchive(merged.snapshot, undefined, { includeBinders: false }).bytes,
      'backup.zip',
      original.settings
    );
    if (parsedZip.kind !== 'full_snapshot') throw new Error('expected a full snapshot');

    // The export file holds the cold-store flag; a restore rebuilds its bundle and keeps the
    // animal out of the active herd, so it returns under Offloaded animals, not Archived.
    const rebuilt = rebuildColdStoreBundlesFromRestoredSnapshot(parsedZip.snapshot);
    expect(rebuilt.animalCount).toBe(1);
    expect(rebuilt.bundles).toHaveLength(1);
    expect(rebuilt.snapshot.animals.some((a) => a.id === 'flint-id')).toBe(false);
    expect(rebuilt.snapshot.animalPhotos.map((p) => p.id)).not.toContain('photo-flint');
    expect(rebuilt.snapshot.careLogs.map((l) => l.id)).not.toContain('log-flint');

    const bundle = rebuilt.bundles[0];
    expect(bundle.indexEntry.coldKey).toBe(built.coldKey);
    expect(bundle.indexEntry.createdAtIso).toBe(built.indexEntry.createdAtIso);
    expect(bundle.indexEntry.animals[0].status).toBe('Sold');
    expect(bundle.indexEntry.photoCount).toBe(1);
    expect(bundle.indexEntry.careLogCount).toBe(1);

    const unpacked = unpackColdStoreBundle(bundle.zipBytes, original.settings);
    const flint = unpacked.animals.find((a) => a.id === 'flint-id');
    expect(flint).toBeTruthy();
    expect(flint!.name).toBe('Flint');
    expect(flint!.tattoo).toBe('NZR-501');
    expect(flint!.registrationNumber).toBe('ARBA-501');
    expect(unpacked.animalPhotos.map((p) => p.id)).toEqual(['photo-flint']);
    expect(unpacked.careLogs.map((l) => l.id)).toEqual(['log-flint']);
  });
});
