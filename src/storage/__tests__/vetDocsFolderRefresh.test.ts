// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When the browser forgets permission or the folder changes, the vet PDF
 * folder is re-authorized or re-scanned instead of silently showing old files. These tests cover
 * both repair paths and their refusals.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `reauthorizeVetDocsFolder` and `refreshVetDocsFolderScan` in
 * `src/storage/vetDocsFolder.ts`, exercised with mock directory handles whose permission and
 * entries can change between calls.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SyncDirectoryHandleLike, SyncFileHandleLike } from '../localSyncChannels';
import {
  connectVetDocsFolder,
  readLocalVetDocsMeta,
  reauthorizeVetDocsFolder,
  refreshVetDocsFolderScan,
  setVetDocsHandleForTest,
} from '../vetDocsFolder';
import { createMemoryLocalStorage } from './support/memoryLocalStorage';

function pdfHandle(name: string, size = 256): SyncFileHandleLike {
  return {
    kind: 'file',
    name,
    async getFile() {
      return {
        name,
        size,
        type: 'application/pdf',
        lastModified: 1_760_000_000_000,
        slice: () => new Blob(['%PDF-1.4']),
        arrayBuffer: async () => new Uint8Array([0x25, 0x50, 0x44, 0x46]).buffer,
        text: async () => '%PDF-1.4',
        stream: () => new Blob(['%PDF-1.4']).stream(),
      } as unknown as File;
    },
  };
}

interface MockFolderOptions {
  name: string;
  files: string[];
  query?: PermissionState;
  request?: PermissionState;
}

function mockFolder(options: MockFolderOptions): SyncDirectoryHandleLike {
  const handle: SyncDirectoryHandleLike = {
    kind: 'directory',
    name: options.name,
    async queryPermission() {
      return (handle as unknown as { _query: PermissionState })._query;
    },
    async requestPermission() {
      return (handle as unknown as { _request: PermissionState })._request;
    },
    async *entries(): AsyncIterable<[string, SyncFileHandleLike]> {
      const files = (handle as unknown as { _files: string[] })._files;
      for (const file of files) yield [file, pdfHandle(file)];
    },
  };
  (handle as unknown as { _query: PermissionState })._query = options.query ?? 'granted';
  (handle as unknown as { _request: PermissionState })._request = options.request ?? 'granted';
  (handle as unknown as { _files: string[] })._files = options.files;
  return handle;
}

beforeEach(() => {
  vi.stubGlobal('localStorage', createMemoryLocalStorage());
  setVetDocsHandleForTest(null);
});

afterEach(() => {
  setVetDocsHandleForTest(null);
  vi.unstubAllGlobals();
});

describe('reauthorizeVetDocsFolder', () => {
  it('opens the picker and connects when no folder handle is stored yet', async () => {
    const picked = mockFolder({ name: 'Picked PDFs', files: ['new-guide.pdf'] });
    vi.stubGlobal('showDirectoryPicker', undefined);
    const picker = vi.fn(async () => picked);
    (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker = picker;

    const result = await reauthorizeVetDocsFolder();

    expect(picker).toHaveBeenCalledWith({ id: 'pedigree-vet-pdfs', mode: 'read' });
    expect(result.scan?.entries.map((e) => e.name)).toEqual(['new-guide.pdf']);
    expect(result.status.meta.folderName).toBe('Picked PDFs');
    expect(result.status.meta.pdfCount).toBe(1);
  });

  it('returns the stored folder status with no scan when the user refuses permission', async () => {
    setVetDocsHandleForTest(mockFolder({ name: 'Clinic', files: ['a.pdf'], query: 'prompt', request: 'denied' }));

    const result = await reauthorizeVetDocsFolder();

    expect(result.scan).toBeNull();
    expect(result.status.hasDirectoryHandle).toBe(true);
    expect(result.status.permissionState).not.toBe('granted');
  });

  it('re-scans and updates the stored meta after permission is granted again', async () => {
    const folder = mockFolder({ name: 'Clinic', files: ['a.pdf', 'b.pdf'], request: 'granted' });
    setVetDocsHandleForTest(folder);
    (folder as unknown as { _files: string[] })._files.push('c.pdf');

    const result = await reauthorizeVetDocsFolder();

    expect(result.scan?.entries.map((e) => e.name)).toEqual(['a.pdf', 'b.pdf', 'c.pdf']);
    expect(result.status.permissionState).toBe('granted');
    expect(readLocalVetDocsMeta().pdfCount).toBe(3);
  });

  it('re-requests permission for a handle that exposes no requestPermission helper', async () => {
    const folder = mockFolder({ name: 'Plain', files: ['plain.pdf'] });
    delete (folder as { requestPermission?: unknown }).requestPermission;
    setVetDocsHandleForTest(folder);

    const result = await reauthorizeVetDocsFolder();

    expect(result.scan?.entries.map((e) => e.name)).toEqual(['plain.pdf']);
  });
});

describe('refreshVetDocsFolderScan', () => {
  it('reports status with no scan when nothing has been connected', async () => {
    const result = await refreshVetDocsFolderScan();

    expect(result.scan).toBeNull();
    expect(result.status.hasDirectoryHandle).toBe(false);
    expect(result.status.meta.folderName).toBeNull();
  });

  it('reports status with no scan when the stored handle is not currently readable', async () => {
    setVetDocsHandleForTest(mockFolder({ name: 'Clinic', files: ['a.pdf'], query: 'prompt' }));

    const result = await refreshVetDocsFolderScan();

    expect(result.scan).toBeNull();
    expect(result.status.hasDirectoryHandle).toBe(true);
  });

  it('scans the stored handle, keeps the previous location note and records the new count', async () => {
    await connectVetDocsFolder(mockFolder({ name: 'Clinic', files: ['a.pdf'] }));
    const folder = mockFolder({ name: 'Clinic', files: ['a.pdf', 'b.pdf'] });
    setVetDocsHandleForTest(folder);

    const result = await refreshVetDocsFolderScan();

    expect(result.scan?.entries.map((e) => e.name)).toEqual(['a.pdf', 'b.pdf']);
    expect(result.status.meta.folderName).toBe('Clinic');
    expect(result.status.meta.pdfCount).toBe(2);
    expect(readLocalVetDocsMeta().pdfCount).toBe(2);
  });

  it('drops a stored meta folder name when the folder has a fresh name but keeps the configured time', async () => {
    await connectVetDocsFolder(mockFolder({ name: 'Old name', files: [] }));
    const before = readLocalVetDocsMeta();
    setVetDocsHandleForTest(mockFolder({ name: 'New name', files: ['fresh.pdf'] }));

    const result = await refreshVetDocsFolderScan();

    expect(result.status.meta.folderName).toBe('Old name');
    expect(result.status.meta.configuredAtIso).toBe(before.configuredAtIso);
    expect(result.status.meta.lastScannedAtIso).not.toBeNull();
  });
});
