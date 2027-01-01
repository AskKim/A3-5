/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * T2-10a: a file saved without photos says so on its own header, and the photos already on the
 * receiving device stay through the merge.
 */
import { describe, expect, it } from 'vitest';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';
import {
  exportWorkspaceBackupJson,
  mergeWorkspaceSnapshots,
  parseWorkspaceBackupJsonWithStamp,
} from '../syncAndExports';
import { PHOTOS_OMITTED_WARNING } from '../syncAndExports/parseBackup';
import { stripPhotoDataUrlsFromSnapshot } from '../../storage/photoHydration';

const TS = '2026-01-15T12:00:00.000Z';

const makePhoto = (id: string) => ({
  id,
  species: 'Rabbit',
  animalId: 'a1',
  isPrimary: id === 'p1',
  sortOrder: 0,
  caption: '',
  originalFileName: `${id}.jpg`,
  mimeType: 'image/jpeg',
  width: 100,
  height: 100,
  originalBytes: 10,
  storedBytes: 10,
  createdAt: TS,
  updatedAt: TS,
  thumbnailDataUrl: 'data:image/jpeg;base64,QUJD',
  dataUrl: 'data:image/jpeg;base64,REVG',
});

describe('T2-10a records-only file says it holds no photos', () => {
  it('marks the file, warns on the way in, and keeps both local photos through a merge', () => {
    const local = makeEmptySnapshot({
      animals: [makeAnimal('a1', { name: 'Clover' })],
      animalPhotos: [makePhoto('p1'), makePhoto('p2')],
    });
    const file = exportWorkspaceBackupJson(stripPhotoDataUrlsFromSnapshot(local), {
      photosOmitted: true,
    });
    expect(JSON.parse(file).photosOmitted).toBe(true);

    const arrived = parseWorkspaceBackupJsonWithStamp(file, makeSettings());
    expect(arrived.readWarnings).toContain(PHOTOS_OMITTED_WARNING);
    expect(arrived.snapshot.animalPhotos.every((p) => !p.dataUrl)).toBe(true);

    const editedElsewhere = {
      ...arrived.snapshot,
      animals: [makeAnimal('a1', { name: 'Clover Two', updatedAt: '2026-02-01T00:00:00.000Z' })],
    };
    const merged = mergeWorkspaceSnapshots(local, editedElsewhere).snapshot;
    expect(merged.animals[0].name).toBe('Clover Two');
    expect(merged.animalPhotos.map((p) => p.id).sort()).toEqual(['p1', 'p2']);
    expect(merged.animalPhotos.every((p) => p.dataUrl.startsWith('data:image/jpeg'))).toBe(true);
  });
});
