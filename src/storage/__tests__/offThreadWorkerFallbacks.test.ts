/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: On a browser without background workers, backups, imports and archive
 * checks still run on the main thread with short pauses. These tests cover that fallback path.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Main-thread fallbacks of `src/storage/offThreadWorkerClient.ts` with `Worker` unavailable,
 * plus `buildImporterWorkerSnapshot`'s photo stripping and the fallback error reporting.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildEmptyShellSnapshot } from '../../domain/models';
import {
  buildCompleteBackupZipOffThread,
  buildCompleteBackupZipToOpfsTmpOffThread,
  buildImporterWorkerSnapshot,
  buildPhotosOnlyZipOffThread,
  buildPhotosOnlyZipToOpfsTmpOffThread,
  inspectBackupArchiveOffThread,
  isArchiveWorkerDisabled,
  parseBackupArchiveOffThread,
  parseExternalImportOffThread,
  resetArchiveWorkerForTests,
} from '../offThreadWorkerClient';

const snapshot = buildEmptyShellSnapshot();

beforeEach(() => {
  resetArchiveWorkerForTests();
  vi.stubGlobal('Worker', undefined);
});

afterEach(() => {
  resetArchiveWorkerForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('buildImporterWorkerSnapshot', () => {
  it('returns the snapshot unchanged when there are no photos', () => {
    expect(buildImporterWorkerSnapshot(snapshot)).toBe(snapshot);
  });

  it('blanks heavy image payloads while keeping photo metadata', () => {
    const withPhotos = {
      ...snapshot,
      animalPhotos: [
        {
          id: 'p1',
          animalId: 'a1',
          dataUrl: 'data:image/png;base64,heavy',
          thumbnailDataUrl: 'data:image/png;base64,thumb',
        },
      ],
    } as never;

    const light = buildImporterWorkerSnapshot(withPhotos);

    expect(light.animalPhotos).toHaveLength(1);
    expect(light.animalPhotos![0].dataUrl).toBe('');
    expect(light.animalPhotos![0].thumbnailDataUrl).toBe('');
    expect(light.animalPhotos![0].id).toBe('p1');
  });
});

describe('main-thread archive fallbacks', () => {
  it('reports the worker as disabled when Worker is unavailable', () => {
    expect(isArchiveWorkerDisabled()).toBe(true);
  });

  it('builds a complete backup ZIP on the main thread', async () => {
    const result = await buildCompleteBackupZipOffThread(snapshot);

    expect(result.bytes).toBeInstanceOf(Uint8Array);
    expect(result.bytes.byteLength).toBeGreaterThan(0);
  });

  it('builds a photos-only ZIP on the main thread', async () => {
    const result = await buildPhotosOnlyZipOffThread(snapshot);

    expect(result.bytes.byteLength).toBeGreaterThan(0);
  });

  it('streams both ZIP variants into a main-thread buffer when OPFS is absent', async () => {
    const complete = await buildCompleteBackupZipToOpfsTmpOffThread(snapshot);
    expect(complete.byteSize).toBeGreaterThan(0);
    expect(complete.bytes?.byteLength ?? complete.byteSize).toBeGreaterThan(0);
    expect(complete.opfsTempFileName).toBeNull();

    const photos = await buildPhotosOnlyZipToOpfsTmpOffThread(snapshot);
    expect(photos.byteSize).toBeGreaterThan(0);
    expect(photos.opfsTempFileName).toBeNull();
  });

  it('passes an unreadable archive through the parser and reports its rejection', async () => {
    await expect(
      parseBackupArchiveOffThread(new Uint8Array([1, 2, 3]), 'broken.zip', snapshot.settings)
    ).rejects.toThrow();
  });

  it('passes an unreadable archive through the inspection path and reports its rejection', async () => {
    await expect(
      inspectBackupArchiveOffThread(new Uint8Array([1, 2, 3]), 'broken.zip', snapshot)
    ).rejects.toThrow();
  });

  it('falls back to the default importer for an unknown platform id', async () => {
    const result = await parseExternalImportOffThread(
      'no-such-platform',
      [],
      snapshot,
      {} as never
    );

    expect(result.platformId).toBe('herdboss');
    expect(result.animals).toEqual([]);
    expect(result.warnings.length).toBeGreaterThan(0);
  });
});
