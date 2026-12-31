/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the vet-docs folder helper stays honest when storage is missing,
 * full or corrupt, when a folder picker or permission is missing, and while scanning odd handles.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Covers the uncovered failure and edge branches of `src/storage/vetDocsFolder.ts` beside
 * `vetDocsFolder.test.ts`. Uses the real handle store through fake-indexeddb and the real
 * localStorage helpers through stubbed Storage implementations.
 */

import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_VET_PDF_PREVIEW_BYTES } from '@askkim/health-reference/healthReference';
import type { SyncDirectoryHandleLike, SyncFileHandleLike } from '../localSyncChannels';
import {
  deleteNamedDirectoryHandleFromIdb,
  saveNamedDirectoryHandleToIdb,
} from '../localSyncChannels';
import { scopeStorageKey } from '../storageNamespace';
import {
  addCustomPreferredWikiSource,
  addCustomRestrictedWikiSource,
  connectVetDocsFolder,
  disconnectVetDocsFolder,
  getVetDocsFolderStatus,
  readAllowedWikiLanguages,
  readLocalVetDocsMeta,
  readPreferredWikiSources,
  readRestrictedWikiSources,
  readVetPdfFromHandle,
  reauthorizeVetDocsFolder,
  refreshVetDocsFolderScan,
  removeCustomPreferredWikiSource,
  removeCustomRestrictedWikiSource,
  saveVetDocsLocationNote,
  scanVetDocsDirectory,
  setAllowedWikiLanguages,
  setVetDocsHandleForTest,
  subscribeAllowedWikiLanguagesChange,
  subscribePreferredWikiSourcesChange,
  subscribeRestrictedWikiSourcesChange,
  subscribeVetDocsMetaChange,
} from '../vetDocsFolder';
import { createMemoryLocalStorage } from './support/memoryLocalStorage';

const K = {
  meta: scopeStorageKey('pedigree.vetDocsMeta.v1'),
  restricted: scopeStorageKey('pedigree.restrictedWikiSources.v1'),
  preferred: scopeStorageKey('pedigree.preferredWikiSources.v1'),
  languages: scopeStorageKey('pedigree.allowedWikiLanguages.v1'),
};

function quotaStorage(): Storage {
  const base = createMemoryLocalStorage();
  return {
    get length() {
      return base.length;
    },
    clear: () => base.clear(),
    getItem: (key: string) => base.getItem(key),
    key: (index: number) => base.key(index),
    removeItem: (key: string) => base.removeItem(key),
    setItem: () => {
      const err = new Error('QuotaExceededError: storage full');
      err.name = 'QuotaExceededError';
      throw err;
    },
  };
}

function pdfHandle(name: string, over: { lastModified?: number; size?: number } = {}): SyncFileHandleLike {
  return {
    kind: 'file',
    name,
    async getFile() {
      return {
        name,
        size: over.size ?? 256,
        type: 'application/pdf',
        ...('lastModified' in over ? { lastModified: over.lastModified } : {}),
        slice: () => new Blob(['%PDF-1.4']),
        arrayBuffer: async () => new Uint8Array([0x25, 0x50, 0x44, 0x46]).buffer,
        text: async () => '%PDF-1.4',
        stream: () => new Blob(['%PDF-1.4']).stream(),
      } as unknown as File;
    },
  };
}

function dirWith(
  name: string,
  children: Array<[string, SyncFileHandleLike | SyncDirectoryHandleLike]>,
  permission: 'granted' | 'prompt' | 'denied' = 'granted'
): SyncDirectoryHandleLike {
  return {
    kind: 'directory',
    name,
    async queryPermission() {
      return permission;
    },
    async requestPermission() {
      return permission;
    },
    async *entries() {
      for (const [childName, handle] of children) {
        yield [childName, handle as SyncFileHandleLike];
      }
    },
  };
}

beforeEach(async () => {
  vi.stubGlobal('localStorage', createMemoryLocalStorage());
  setVetDocsHandleForTest(null);
  await deleteNamedDirectoryHandleFromIdb('vet_docs_folder');
});

afterEach(async () => {
  setVetDocsHandleForTest(null);
  await deleteNamedDirectoryHandleFromIdb('vet_docs_folder');
  vi.unstubAllGlobals();
});

describe('localStorage missing, corrupt and quota-full', () => {
  it('falls back to defaults when localStorage is unavailable and still notifies listeners', () => {
    vi.stubGlobal('localStorage', undefined);
    vi.stubGlobal('window', undefined);

    expect(readLocalVetDocsMeta().folderName).toBeNull();
    expect(readRestrictedWikiSources().some((s) => s.builtIn)).toBe(true);
    expect(readPreferredWikiSources().some((s) => s.builtIn)).toBe(true);
    expect(readAllowedWikiLanguages()).toEqual(['en']);

    const restricted = addCustomRestrictedWikiSource({ name: 'No Storage Blog', domain: 'https://nostorage.example.org' });
    expect(restricted.some((s) => s.name === 'No Storage Blog')).toBe(true);
    const preferred = addCustomPreferredWikiSource({ name: 'No Storage Pref', domainSuffix: 'edu' });
    expect(preferred.some((s) => s.name === 'No Storage Pref')).toBe(true);
    expect(setAllowedWikiLanguages(['es'])).toEqual(['es']);
  });

  it('returns defaults for corrupt stored JSON in every wiki and folder key', () => {
    const storage = createMemoryLocalStorage();
    storage.setItem(K.meta, '{not-json');
    storage.setItem(K.restricted, '{{{');
    storage.setItem(K.preferred, 'not-json');
    storage.setItem(K.languages, '[broken');
    vi.stubGlobal('localStorage', storage);

    expect(readLocalVetDocsMeta().folderName).toBeNull();
    expect(readLocalVetDocsMeta().folderLocationNote).toBe('');
    expect(readRestrictedWikiSources().some((s) => s.builtIn)).toBe(true);
    expect(readPreferredWikiSources().some((s) => s.builtIn)).toBe(true);
    expect(readAllowedWikiLanguages()).toEqual(['en']);
  });

  it('reports each quota failure without throwing and keeps the normalized return values', () => {
    vi.stubGlobal('localStorage', quotaStorage());

    expect(saveVetDocsLocationNote('Quota note').folderLocationNote).toBe('Quota note');
    expect(addCustomRestrictedWikiSource({ name: 'Quota Blog', domain: 'quota.example.org' }).some((s) => s.name === 'Quota Blog')).toBe(true);
    expect(addCustomPreferredWikiSource({ name: 'Quota Pref', domain: 'quota-pref.example.org' }).some((s) => s.name === 'Quota Pref')).toBe(true);
    expect(setAllowedWikiLanguages(['es'])).toEqual(['es']);
  });

  it('treats empty or built-in-matching custom wiki inputs as no-ops', () => {
    const storage = createMemoryLocalStorage();
    vi.stubGlobal('localStorage', storage);

    const restrictedBefore = readRestrictedWikiSources();
    expect(addCustomRestrictedWikiSource({ name: '   ' })).toEqual(restrictedBefore);
    expect(addCustomRestrictedWikiSource({ name: 'House Rabbit Society' })).toEqual(restrictedBefore);
    expect(addCustomRestrictedWikiSource({ name: 'Other', domain: 'https://rabbit.org' })).toEqual(restrictedBefore);

    const preferredBefore = readPreferredWikiSources();
    expect(addCustomPreferredWikiSource({ name: '' })).toEqual(preferredBefore);
    expect(addCustomPreferredWikiSource({ name: 'Merck Veterinary Manual' })).toEqual(preferredBefore);
    expect(addCustomPreferredWikiSource({ name: 'Other', domain: 'https://merckvetmanual.com' })).toEqual(
      preferredBefore
    );
  });

  it('merges repeated custom restricted and preferred wiki sources instead of duplicating them', () => {
    const storage = createMemoryLocalStorage();
    vi.stubGlobal('localStorage', storage);

    addCustomRestrictedWikiSource({ name: 'Unverified Blog', domain: 'https://one.example.org' });
    const mergedRestricted = addCustomRestrictedWikiSource({
      name: 'Unverified Blog',
      domain: 'https://two.example.org',
    });
    const restrictedMatches = mergedRestricted.filter(
      (s) => !s.builtIn && s.name === 'Unverified Blog'
    );
    expect(restrictedMatches).toHaveLength(1);
    expect(restrictedMatches[0].domains).toEqual(['one.example.org', 'two.example.org']);

    addCustomPreferredWikiSource({
      name: 'Custom Pref',
      domain: 'https://one.example.org',
      domainSuffix: 'edu',
    });
    const mergedPreferred = addCustomPreferredWikiSource({
      name: 'Custom Pref',
      domain: 'https://two.example.org',
      domainSuffix: 'ac.uk',
    });
    const preferredMatches = mergedPreferred.filter((s) => !s.builtIn && s.name === 'Custom Pref');
    expect(preferredMatches).toHaveLength(1);
    expect(preferredMatches[0].domains).toEqual(['one.example.org', 'two.example.org']);
    expect(preferredMatches[0].domainSuffixes).toEqual(['.edu', '.ac.uk']);

    // Removing an unknown custom id leaves the list unchanged.
    expect(removeCustomRestrictedWikiSource('missing-id')).toHaveLength(mergedRestricted.length);
    expect(removeCustomPreferredWikiSource('missing-id')).toEqual(mergedPreferred);
  });

  it('swallows listener failures for meta, restricted, preferred and language changes', () => {
    const storage = createMemoryLocalStorage();
    vi.stubGlobal('localStorage', storage);

    const offMeta = subscribeVetDocsMetaChange(() => {
      throw new Error('meta listener failed');
    });
    const offRestricted = subscribeRestrictedWikiSourcesChange(() => {
      throw new Error('restricted listener failed');
    });
    const offPreferred = subscribePreferredWikiSourcesChange(() => {
      throw new Error('preferred listener failed');
    });
    const offLanguages = subscribeAllowedWikiLanguagesChange(() => {
      throw new Error('language listener failed');
    });
    try {
      expect(saveVetDocsLocationNote('/notes').folderLocationNote).toBe('/notes');
      expect(addCustomRestrictedWikiSource({ name: 'Listener Blog', domain: 'listener.example.org' })).toHaveLength(2);
      expect(addCustomPreferredWikiSource({ name: 'Listener Pref', domain: 'listener-pref.example.org' })).toEqual(
        expect.arrayContaining([expect.objectContaining({ name: 'Listener Pref' })])
      );
      expect(setAllowedWikiLanguages(['fr'])).toEqual(['fr']);
    } finally {
      offMeta();
      offRestricted();
      offPreferred();
      offLanguages();
    }
  });
});

describe('folder handle status, picker, permission and IDB persistence', () => {
  it('reports unsupported without a picker and prompt when a picker exists but no handle is stored', async () => {
    vi.stubGlobal('window', {});
    const unsupported = await getVetDocsFolderStatus();
    expect(unsupported).toMatchObject({
      supported: false,
      hasDirectoryHandle: false,
      permissionState: 'unsupported',
    });

    vi.stubGlobal('window', { showDirectoryPicker: vi.fn() });
    const prompt = await getVetDocsFolderStatus();
    expect(prompt).toMatchObject({
      supported: true,
      hasDirectoryHandle: false,
      permissionState: 'prompt',
    });
  });

  it('reads a handle record stored in IndexedDB and reports its queried permission', async () => {
    const plainHandle: SyncDirectoryHandleLike = { kind: 'directory', name: 'Stored Folder' };
    await saveNamedDirectoryHandleToIdb('vet_docs_folder', plainHandle, 'Stored Folder');
    vi.stubGlobal('window', { showDirectoryPicker: vi.fn() });

    const status = await getVetDocsFolderStatus();
    expect(status).toMatchObject({
      supported: true,
      hasDirectoryHandle: true,
      permissionState: 'granted',
    });

    const refreshed = await refreshVetDocsFolderScan();
    expect(refreshed.scan?.entries).toEqual([]);
    expect(refreshed.status.hasDirectoryHandle).toBe(true);
  });

  it('calls the window folder picker and stores the chosen handle', async () => {
    const picked: SyncDirectoryHandleLike = { kind: 'directory', name: 'Picked Folder' };
    const picker = vi.fn(async () => picked);
    vi.stubGlobal('window', { showDirectoryPicker: picker, dispatchEvent: vi.fn() });

    const { status, scan } = await connectVetDocsFolder();
    expect(picker).toHaveBeenCalledWith({ id: 'pedigree-vet-pdfs', mode: 'read' });
    expect(status.meta.folderName).toBe('Picked Folder');
    expect(status.permissionState).toBe('granted');
    expect(scan.entries).toEqual([]);
  });

  it('refuses to connect with no picker and refuses a page whose permission is not granted', async () => {
    vi.stubGlobal('window', {});
    await expect(connectVetDocsFolder()).rejects.toThrow(/cannot keep a folder link/);

    const denied = dirWith('Denied Folder', [], 'prompt');
    await expect(connectVetDocsFolder(denied)).rejects.toThrow(/Read access was not allowed/);
  });

  it('reauthorizes through the picker when no handle is stored, and returns no scan when permission is refused', async () => {
    const picked: SyncDirectoryHandleLike = { kind: 'directory', name: 'Reauthorized Folder' };
    const picker = vi.fn(async () => picked);
    vi.stubGlobal('window', { showDirectoryPicker: picker, dispatchEvent: vi.fn() });

    const connected = await reauthorizeVetDocsFolder();
    expect(picker).toHaveBeenCalledTimes(1);
    expect(connected.status.meta.folderName).toBe('Reauthorized Folder');
    expect(connected.scan?.entries).toEqual([]);

    setVetDocsHandleForTest(dirWith('Refused Folder', [], 'denied'));
    const refused = await reauthorizeVetDocsFolder();
    expect(refused.scan).toBeNull();
    expect(refused.status.permissionState).toBe('denied');

    setVetDocsHandleForTest(dirWith('Allowed Folder', [['guide.pdf', pdfHandle('guide.pdf')]]));
    const allowed = await reauthorizeVetDocsFolder();
    expect(allowed.scan?.entries.map((e) => e.relativePath)).toEqual(['guide.pdf']);
    expect(allowed.status.meta.folderName).toBe('Reauthorized Folder');
  });

  it('refreshes a granted folder scan, and returns no scan when missing or denied', async () => {
    setVetDocsHandleForTest(null);
    const noRecord = await refreshVetDocsFolderScan();
    expect(noRecord.scan).toBeNull();
    expect(noRecord.status.hasDirectoryHandle).toBe(false);

    setVetDocsHandleForTest(
      dirWith('Prompt Folder', [['guide.pdf', pdfHandle('guide.pdf')]], 'prompt')
    );
    const denied = await refreshVetDocsFolderScan();
    expect(denied.scan).toBeNull();
    expect(denied.status.permissionState).toBe('prompt');

    const grantedHandle = dirWith('Granted Folder', [
      ['guide.pdf', pdfHandle('guide.pdf', { size: 777, lastModified: 1_700_000_000_000 })],
    ]);
    setVetDocsHandleForTest(grantedHandle);
    const granted = await refreshVetDocsFolderScan();
    expect(granted.scan?.entries.map((e) => e.relativePath)).toEqual(['guide.pdf']);
    expect(granted.scan?.entries[0].sizeBytes).toBe(777);
  });

  it('clears metadata on disconnect when there is no saved note, and saves an empty note as a reset', async () => {
    const afterDisconnect = await disconnectVetDocsFolder();
    expect(afterDisconnect.meta.folderName).toBeNull();
    expect(afterDisconnect.meta.folderLocationNote).toBe('');

    const reset = saveVetDocsLocationNote('   ');
    expect(reset.folderLocationNote).toBe('');
    expect(readLocalVetDocsMeta().folderName).toBeNull();
  });
});

describe('scan and preview-handle edge cases', () => {
  it('skips blank names, non-callable subdirectories, stat-less or failing PDF handles and missing entries', async () => {
    const failingPdf: SyncFileHandleLike = {
      kind: 'file',
      name: 'failing.pdf',
      async getFile() {
        throw new Error('stat failed');
      },
    };
    const noEntryDir = dirWith('Root', [
      ['', { kind: 'file', name: '' } as SyncFileHandleLike],
      ['loose-dir', { kind: 'directory', name: 'loose-dir' } as SyncFileHandleLike],
      ['no-getfile.pdf', { kind: 'file', name: 'no-getfile.pdf' }],
      ['failing.pdf', failingPdf],
      ['nan.pdf', pdfHandle('nan.pdf', { size: Number.NaN })],
      ['plain.pdf', { kind: 'file', name: 'plain.pdf', async getFile() { return { size: 0, type: 'application/pdf', name: 'plain.pdf' } as unknown as File; } }],
      ['ignored.txt', pdfHandle('ignored.txt')],
    ]);

    const scan = await scanVetDocsDirectory(noEntryDir);
    expect(scan.entries.map((e) => e.relativePath)).toEqual([
      'failing.pdf',
      'nan.pdf',
      'no-getfile.pdf',
      'plain.pdf',
    ]);
    for (const entry of scan.entries) {
      expect(entry.sizeBytes).toBe(0);
      expect(entry.lastModifiedMs).toBe(0);
    }

    const rawRoot = { kind: 'directory', name: 'Raw Root' } as unknown as SyncDirectoryHandleLike;
    expect((await scanVetDocsDirectory(rawRoot)).entries).toEqual([]);
  });

  it('rejects a handle that cannot read a file at all', async () => {
    const handle = { kind: 'file', name: 'missing-getfile.pdf' } as unknown as SyncFileHandleLike;
    await expect(readVetPdfFromHandle(handle, 'missing-getfile.pdf')).rejects.toThrow(
      /Could not open "missing-getfile.pdf"/,
    );
  });

  it('rejects an oversized preview handle with the size-limit message', async () => {
    const oversized = pdfHandle('huge.pdf', { size: MAX_VET_PDF_PREVIEW_BYTES + 1 });
    await expect(readVetPdfFromHandle(oversized, 'huge.pdf')).rejects.toThrow(/over the 50 MB limit/);
  });
});
