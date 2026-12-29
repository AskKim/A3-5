import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';

const hoisted = vi.hoisted(() => ({
  isOpfsSupported: vi.fn(() => true),
  saveOpfsColdBundle: vi.fn(async (..._args: unknown[]) => true),
  rebuild: vi.fn(),
  log: vi.fn(),
}));

vi.mock('../../storage/opfsStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsStorage')>();
  return {
    ...actual,
    isOpfsSupported: () => hoisted.isOpfsSupported(),
    saveOpfsColdBundle: (...args: unknown[]) => hoisted.saveOpfsColdBundle(...args),
  };
});

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return { ...actual, logDiagnosticEvent: (entry: unknown) => hoisted.log(entry) };
});

vi.mock('../workspaceStore/slicePorts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../workspaceStore/slicePorts')>();
  return {
    ...actual,
    loadBackupVault: async () => ({
      rebuildColdStoreBundlesFromRestoredSnapshot: (snapshot: WorkspaceSnapshot) =>
        hoisted.rebuild(snapshot),
    }),
  };
});

import {
  logImport,
  notifyImportInstalled,
  restoreOffloadedColdBundlesAction,
} from '../workspaceStore/collectionBackupImportPorts';

beforeEach(() => {
  vi.clearAllMocks();
  hoisted.isOpfsSupported.mockReturnValue(true);
  hoisted.saveOpfsColdBundle.mockResolvedValue(true);
});

describe('restoreOffloadedColdBundlesAction', () => {
  it('returns immediately when no animal is offloaded or OPFS is unavailable', async () => {
    const plain = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    await expect(restoreOffloadedColdBundlesAction(plain)).resolves.toBe(plain);
    expect(hoisted.rebuild).not.toHaveBeenCalled();

    const offloaded = makeEmptySnapshot({
      animals: [makeAnimal('a1', { offloadedColdKey: 'cold-1' })],
    });
    hoisted.isOpfsSupported.mockReturnValueOnce(false);
    await expect(restoreOffloadedColdBundlesAction(offloaded)).resolves.toBe(offloaded);
    expect(hoisted.rebuild).not.toHaveBeenCalled();
  });

  it('saves every rebuilt bundle and refreshes the vault list', async () => {
    const source = makeEmptySnapshot({
      animals: [makeAnimal('a1', { offloadedColdKey: 'cold-1' })],
    });
    const restored = { ...source, animals: [] };
    hoisted.rebuild.mockReturnValueOnce({
      snapshot: restored,
      bundles: [
        { indexEntry: { key: 'cold-1' }, zipBytes: new Uint8Array([1]) },
        { indexEntry: { key: 'cold-2' }, zipBytes: new Uint8Array([2]) },
      ],
    });
    const refresh = vi.fn(async () => {});

    await expect(restoreOffloadedColdBundlesAction(source, refresh)).resolves.toBe(restored);

    expect(hoisted.saveOpfsColdBundle).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('returns the restored snapshot without refreshing when no bundles were produced', async () => {
    const source = makeEmptySnapshot({
      animals: [makeAnimal('a1', { offloadedColdKey: 'cold-1' })],
    });
    const restored = { ...source, animals: [] };
    hoisted.rebuild.mockReturnValueOnce({ snapshot: restored, bundles: [] });
    const refresh = vi.fn(async () => {});

    await expect(restoreOffloadedColdBundlesAction(source, refresh)).resolves.toBe(restored);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('stops the import when a rebuilt cold bundle cannot be saved', async () => {
    const source = makeEmptySnapshot({
      animals: [makeAnimal('a1', { offloadedColdKey: 'cold-1' })],
    });
    hoisted.rebuild.mockReturnValueOnce({
      snapshot: source,
      bundles: [{ indexEntry: { key: 'cold-1' }, zipBytes: new Uint8Array([1]) }],
    });
    hoisted.saveOpfsColdBundle.mockResolvedValueOnce(false);

    await expect(restoreOffloadedColdBundlesAction(source)).rejects.toThrow(
      /could not be saved/
    );
  });
});

describe('notifyImportInstalled and logImport', () => {
  it('words replace toasts for one photo and many photos with and without alerts', () => {
    const notify = vi.fn();
    const animals = makeEmptySnapshot().animals;

    notifyImportInstalled(
      notify,
      { snapshot: makeEmptySnapshot(), alertMessage: null },
      'replace',
      animals,
      1,
      'zip',
      'Merged'
    );
    notifyImportInstalled(
      notify,
      { snapshot: makeEmptySnapshot(), alertMessage: 'Check duplicates.' },
      'replace',
      animals,
      3,
      'json',
      'Merged'
    );

    expect(notify.mock.calls[0][0]).toContain('1 photo from zip backup.');
    expect(notify.mock.calls[1][0]).toContain('3 photos from json backup. Check duplicates.');
  });

  it('words merge toasts for missing and present merge details', () => {
    const notify = vi.fn();
    const animals = makeEmptySnapshot().animals;

    notifyImportInstalled(
      notify,
      {
        snapshot: makeEmptySnapshot(),
        merged: { animalsAdded: 0, animalsUpdated: 0, animalsKeptNewer: 0, breedsFolded: 0, photosMerged: 0 },
      },
      'merge',
      animals,
      0,
      'json',
      'Merge'
    );
    notifyImportInstalled(
      notify,
      {
        snapshot: makeEmptySnapshot(),
        merged: { animalsAdded: 2, animalsUpdated: 1, animalsKeptNewer: 0, breedsFolded: 0, photosMerged: 4 },
        mergeSuffix: ', 1 breed spelling folded',
        alertMessage: 'Review imported rows.',
      },
      'merge',
      animals,
      4,
      'zip',
      'Combined'
    );

    expect(notify.mock.calls[0][0]).toBe('Merge: +0 added, 0 updated, 0 photos merged.');
    expect(notify.mock.calls[1][0]).toBe(
      'Combined: +2 added, 1 updated, 1 breed spelling folded, 4 photos merged. Review imported rows.'
    );
  });

  it('classifies memory-like import errors separately from storage errors', () => {
    logImport('error', 'Out of memory', new RangeError('Array buffer allocation failed'));
    logImport('info', 'Imported');
    logImport('error', 'Disk error', new Error('quota exceeded'));

    expect(hoisted.log.mock.calls[0][0].category).toBe('memory');
    expect(hoisted.log.mock.calls[1][0].category).toBe('storage');
    expect(hoisted.log.mock.calls[2][0].category).toBe('storage');
  });
});
