/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the Read-Only Safe Mode backup action: it saves the full backup
 * without touching workspace storage, refuses an empty export over a non-empty herd, and still
 * saves when the cold-store read fails.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Covers `src/app/readOnlySafeModeBackup.ts` with the local chunk download and OPFS cold-bundle
 * reader swapped for recording fakes; the backup envelope and merge helpers stay real.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { UnpackedColdStoreBundle } from '../../domain/backupVaultMerge';

const mocks = vi.hoisted(() => ({
  downloadTextChunks: vi.fn(
    async (
      _filename: string,
      _chunks: Iterable<string | Uint8Array> | AsyncIterable<string | Uint8Array>,
      _mimeType: string
    ) => undefined
  ),
  loadColdBundles: vi.fn(
    async (_settings: unknown): Promise<{ bundles: UnpackedColdStoreBundle[]; unreadableCount: number }> => ({
      bundles: [],
      unreadableCount: 0,
    })
  ),
}));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextChunks: (
      filename: string,
      chunks: Iterable<string | Uint8Array> | AsyncIterable<string | Uint8Array>,
      mimeType: string
    ) => mocks.downloadTextChunks(filename, chunks, mimeType),
  };
});

vi.mock('../../storage/opfsStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsStorage')>();
  return {
    ...actual,
    loadOpfsColdBundlesForExport: (settings: Parameters<typeof actual.loadOpfsColdBundlesForExport>[0]) =>
      mocks.loadColdBundles(settings),
  };
});

import { saveReadOnlySafeModeBackup } from '../readOnlySafeModeBackup';

async function readChunks(
  chunks: Iterable<string | Uint8Array> | AsyncIterable<string | Uint8Array>
): Promise<string> {
  let text = '';
  for await (const chunk of chunks) {
    text += typeof chunk === 'string' ? chunk : new TextDecoder().decode(chunk);
  }
  return text;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.loadColdBundles.mockResolvedValue({ bundles: [], unreadableCount: 0 });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('saveReadOnlySafeModeBackup', () => {
  it('saves the hydrated full backup with a timestamped filename and JSON type', async () => {
    const live = makeEmptySnapshot();
    const hydrated = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    const hydrate = vi.fn(async () => hydrated);

    const result = await saveReadOnlySafeModeBackup({
      liveSnapshot: live,
      hydrateSnapshotForExport: hydrate,
    });

    expect(hydrate).toHaveBeenCalledTimes(1);
    expect(result.filename).toMatch(/^pedigree-full-backup-[A-Za-z0-9-]+\.json$/);
    expect(mocks.loadColdBundles).toHaveBeenCalledWith(hydrated.settings);
    expect(mocks.downloadTextChunks).toHaveBeenCalledTimes(1);
    const [filename, chunks, mimeType] = mocks.downloadTextChunks.mock.calls[0];
    expect(filename).toBe(result.filename);
    expect(mimeType).toBe('application/json');
    const json = JSON.parse(await readChunks(chunks)) as { animals?: unknown[] };
    expect(json.animals?.length).toBeGreaterThanOrEqual(1);
  });

  it('uses the live snapshot when no hydrate function is provided', async () => {
    const live = makeEmptySnapshot({ animals: [makeAnimal('live-1')] });

    const result = await saveReadOnlySafeModeBackup({ liveSnapshot: live });

    expect(result.filename).toMatch(/^pedigree-full-backup-/);
    expect(mocks.downloadTextChunks).toHaveBeenCalledTimes(1);
  });

  it('refuses an empty export over a non-empty live herd without saving anything', async () => {
    const live = makeEmptySnapshot({ animals: [makeAnimal('live-1')] });
    const hydrated = makeEmptySnapshot();

    await expect(
      saveReadOnlySafeModeBackup({
        liveSnapshot: live,
        hydrateSnapshotForExport: async () => hydrated,
      })
    ).rejects.toThrow('No backup saved: could not read the herd records. Reload, then try again.');

    expect(mocks.loadColdBundles).toHaveBeenCalledWith(hydrated.settings);
    expect(mocks.downloadTextChunks).not.toHaveBeenCalled();
  });

  it('still saves when reading cold-store bundles fails, treating them as absent', async () => {
    const hydrated = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    mocks.loadColdBundles.mockRejectedValue(new Error('OPFS unavailable'));

    const result = await saveReadOnlySafeModeBackup({
      liveSnapshot: hydrated,
      hydrateSnapshotForExport: async () => hydrated,
    });

    expect(result.filename).toMatch(/^pedigree-full-backup-/);
    expect(mocks.downloadTextChunks).toHaveBeenCalledTimes(1);
  });

  it('allows an empty herd to save an empty backup', async () => {
    const live = makeEmptySnapshot();
    const result = await saveReadOnlySafeModeBackup({ liveSnapshot: live });

    expect(result.filename).toMatch(/^pedigree-full-backup-/);
    expect(mocks.downloadTextChunks).toHaveBeenCalledTimes(1);
  });
});
