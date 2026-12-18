/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The welcome-back backup summary lists only what this browser really holds:
 * named vault indexes, rolling mirrors and cold-store bundles. A missing or broken read gives an
 * empty list, never an invented backup.
 * PART 2 — FOR AI / DEVELOPERS: Exercises `loadBrowserBackups` against real OPFS-directory shapes
 * (stubbed on `navigator.storage`) and the rolling-snapshot port, covering index rows, file
 * fallback, unreadable directories and empty rolling entries.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listRollingSnapshotBackups } from '../storageProtection';
import { loadBrowserBackups } from '../welcomeBackBackups';

vi.mock('../storageProtection', () => ({
  listRollingSnapshotBackups: vi.fn(),
}));

const rollingMock = vi.mocked(listRollingSnapshotBackups);

interface FakeEntry {
  name: string;
  kind: 'file' | 'directory';
}

interface FakeDir {
  files: Record<string, string>;
  entries?: FakeEntry[];
  noEntries?: boolean;
  entriesThrow?: boolean;
}

function fakeDir(spec: FakeDir): unknown {
  return {
    getFileHandle: async (name: string) => {
      if (Object.prototype.hasOwnProperty.call(spec.files, name)) {
        return { getFile: async () => ({ text: async () => spec.files[name] }) };
      }
      throw new Error('missing file');
    },
    ...(spec.noEntries
      ? {}
      : {
          entries: async function* () {
            if (spec.entriesThrow) throw new Error('unreadable directory');
            for (const entry of spec.entries ?? []) {
              yield [entry.name, { kind: entry.kind }] as [string, { kind: string }];
            }
          },
        }),
  };
}

function stubOpfs(dirs: Record<string, FakeDir | null>): void {
  vi.stubGlobal('navigator', {
    storage: {
      getDirectory: async () => ({
        getDirectoryHandle: async (name: string) => {
          const dir = dirs[name];
          if (!dir) throw new Error('missing directory');
          return fakeDir(dir);
        },
      }),
    },
  });
}

beforeEach(() => {
  rollingMock.mockReset();
  rollingMock.mockResolvedValue([]);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('welcome-back backup port', () => {
  it('returns an empty list when OPFS is unavailable and keeps only real rolling snapshots', async () => {
    vi.stubGlobal('navigator', { storage: {} });
    rollingMock.mockResolvedValue([
      {
        key: 'rolling-1',
        savedAtIso: '2026-12-01T10:00:00.000Z',
        animalCount: 4,
        photoCount: 2,
        speciesCount: 1,
        byteSize: 1200,
      },
      {
        key: 'rolling-empty',
        savedAtIso: '2026-12-01T10:00:00.000Z',
        animalCount: 0,
        photoCount: 0,
        speciesCount: 0,
        byteSize: 10,
      },
      {
        key: 'rolling-undated',
        savedAtIso: 'not-a-date',
        animalCount: 1,
        photoCount: 0,
        speciesCount: 0,
        byteSize: 20,
      },
    ]);

    const items = await loadBrowserBackups();

    expect(items.map((item) => item.key)).toEqual(['rolling:rolling-1', 'rolling:rolling-undated']);
    expect(items[0]).toMatchObject({
      label: expect.stringContaining('Rolling backup · '),
      detail: '4 animals · 2 photos',
    });
    expect(items[1]?.label).toContain('saved copy');
    expect(items[1]?.detail).toBe('1 animals · 0 photos');
  });

  it('reads vault and cold indexes, skips malformed rows and falls back to index keys and labels', async () => {
    stubOpfs({
      backups: {
        files: {
          'vault-index.json': JSON.stringify([
            { fileName: 'vault-one.zip', animalCount: 3, photoCount: 2 },
            { key: 'legacy-key' },
            { animalCount: 9 },
            null,
            { fileName: 'vault-two.zip', animalCount: 'many', photoCount: 1 },
          ]),
        },
      },
      cold: {
        files: {
          'cold-index.json': JSON.stringify([
            { fileName: 'cold-one.cold.zip', animalCount: 7, photoCount: 0 },
          ]),
        },
      },
    });

    const items = await loadBrowserBackups();

    expect(items).toEqual([
      {
        key: 'vault:vault-one.zip',
        label: 'vault-one.zip',
        detail: '3 animals · 2 photos',
      },
      {
        key: 'vault:legacy-key',
        label: 'Browser backup',
        detail: '0 animals · 0 photos',
      },
      {
        key: 'vault:vault-two.zip',
        label: 'vault-two.zip',
        detail: '0 animals · 1 photos',
      },
      {
        key: 'cold:cold-one.cold.zip',
        label: 'cold-one.cold.zip',
        detail: '7 animals · 0 photos',
      },
    ]);
  });

  it('falls back to matching files when an index is missing or unreadable', async () => {
    stubOpfs({
      backups: {
        files: { 'vault-index.json': '{not-json' },
        entries: [
          { name: 'older.vault.zip', kind: 'file' },
          { name: 'notes.txt', kind: 'file' },
          { name: 'folder.vault.zip', kind: 'directory' },
        ],
      },
      cold: {
        files: { 'cold-index.json': 'null' },
        noEntries: true,
      },
    });

    const items = await loadBrowserBackups();

    expect(items).toEqual([
      {
        key: 'vault:older.vault.zip',
        label: 'older.vault.zip',
        detail: 'backup file in this browser',
      },
    ]);
  });

  it('treats missing directories, unreadable listings and a failing rolling read as empty', async () => {
    stubOpfs({
      backups: { files: {}, entriesThrow: true },
      cold: null,
    });
    rollingMock.mockRejectedValueOnce(new Error('IndexedDB closed'));

    expect(await loadBrowserBackups()).toEqual([]);
  });
});
