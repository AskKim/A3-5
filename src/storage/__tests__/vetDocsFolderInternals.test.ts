/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The vet-PDF folder has a few plain answers the keeper only meets once: the
 * browser cannot open a folder picker at all, the keeper declines read access, or the keeper cancels
 * the picker. This file also proves the three wiki-source lists still answer and still notify when the
 * browser refuses to store anything, and that a folder that cannot be listed is an empty scan, not a
 * crash.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S8b of `workorder-coverage-repo-sweep-3` (the rest of `vetDocsFolder.ts`, split out of S8).
 * Covered here: the picker path (`connectVetDocsFolder` with no `window`, no
 * `window.showDirectoryPicker`, a picked handle whose `requestPermission` answers 'denied', a picker
 * the keeper cancels, and a picked handle with no name); `reauthorizeVetDocsFolder` with nothing saved;
 * `refreshVetDocsFolderScan` when the saved handle lost read access; `disconnectVetDocsFolder` with no
 * location note; a root handle that cannot be listed; and the wiki-source add/update arms plus the
 * blocked-`localStorage` writes.
 *
 * Two dark statements stay dark on purpose, and no guard was deleted to close them:
 *  - line 502 (`asSubdirectoryHandle` answering null for a handle that is not a directory): the only
 *    caller checks `handle.kind === 'directory'` first, so the arm cannot be taken;
 *  - lines 524-525 (the cap guard at the top of `visit`): the loop head one line below breaks as soon
 *    as the cap is reached, so recursion never enters a folder with the list already full.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_PREFERRED_WIKI_SOURCES } from '../../domain/healthReference';
import type { SyncDirectoryHandleLike, SyncFileHandleLike } from '../localSyncChannels';
import {
  addCustomPreferredWikiSource,
  addCustomRestrictedWikiSource,
  connectVetDocsFolder,
  disconnectVetDocsFolder,
  readAllowedWikiLanguages,
  readLocalVetDocsMeta,
  readPreferredWikiSources,
  readRestrictedWikiSources,
  reauthorizeVetDocsFolder,
  refreshVetDocsFolderScan,
  scanVetDocsDirectory,
  setAllowedWikiLanguages,
  setVetDocsHandleForTest,
  subscribeVetDocsMetaChange,
  writeLocalVetDocsMeta,
} from '../vetDocsFolder';

function createMemoryLocalStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

/** A localStorage that refuses every write, the way a browser in a locked-down mode answers. */
function createRefusingLocalStorage(): Storage {
  return {
    length: 0,
    clear() {
      throw new Error('storage is not available');
    },
    getItem() {
      return null;
    },
    key() {
      return null;
    },
    removeItem() {
      throw new Error('storage is not available');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
  };
}

function pdfHandle(name: string): SyncFileHandleLike {
  return {
    kind: 'file',
    name,
    async getFile() {
      return {
        name,
        size: 2048,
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

interface FolderOptions {
  name?: string;
  children?: Array<[string, SyncFileHandleLike | SyncDirectoryHandleLike]>;
  permission?: 'granted' | 'prompt' | 'denied';
  request?: 'granted' | 'prompt' | 'denied';
  withRequestPermission?: boolean;
}

function folderHandle(options: FolderOptions = {}): SyncDirectoryHandleLike {
  const { name = 'Clinic PDFs', children = [], permission = 'granted', request = 'granted', withRequestPermission = true } =
    options;
  const handle: Record<string, unknown> = {
    kind: 'directory',
    name,
    async queryPermission() {
      return permission;
    },
    async *entries() {
      for (const entry of children) {
        yield entry;
      }
    },
  };
  if (withRequestPermission) {
    handle.requestPermission = async () => request;
  }
  return handle as unknown as SyncDirectoryHandleLike;
}

// The suite runs in `node`, which has no `window`: the picker code reads `window.showDirectoryPicker`,
// and `vi.stubGlobal` writes to `globalThis`, so aliasing the two keeps a stubbed picker visible.
vi.hoisted(() => {
  const scope = globalThis as unknown as { window?: unknown };
  if (scope.window === undefined) scope.window = globalThis;
});

beforeEach(() => {
  vi.stubGlobal('localStorage', createMemoryLocalStorage());
  setVetDocsHandleForTest(null);
});

afterEach(() => {
  setVetDocsHandleForTest(null);
  Reflect.deleteProperty(globalThis as unknown as { showDirectoryPicker?: unknown }, 'showDirectoryPicker');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('asking the browser for a folder', () => {
  it('says folder pointers need a window when the page has none', async () => {
    vi.stubGlobal('window', undefined);

    await expect(connectVetDocsFolder()).rejects.toThrow(
      'This browser cannot keep a folder link for vet PDFs. Save a folder path note, or pick PDF files directly instead.'
    );
  });

  it('says this browser has no folder picker, and connects nothing', async () => {
    Reflect.deleteProperty(globalThis as unknown as { showDirectoryPicker?: unknown }, 'showDirectoryPicker');

    await expect(connectVetDocsFolder()).rejects.toThrow(
      'This browser cannot keep a folder link for vet PDFs. Save a folder path note, or pick PDF files directly instead.'
    );
    expect(readLocalVetDocsMeta().folderName).toBeNull();
  });

  it('refuses a picked folder when the keeper does not grant read access', async () => {
    vi.stubGlobal(
      'showDirectoryPicker',
      async () => folderHandle({ request: 'denied', children: [['gi.pdf', pdfHandle('gi.pdf')]] })
    );

    await expect(connectVetDocsFolder()).rejects.toThrow(
      'Read permission was not granted for the selected veterinary PDF folder.'
    );
    expect(readLocalVetDocsMeta().folderName).toBeNull();
    expect(readLocalVetDocsMeta().pdfCount).toBeNull();
  });

  it('connects nothing when the keeper cancels the picker', async () => {
    const cancelled = Object.assign(new Error('The user aborted a request.'), { name: 'AbortError' });
    vi.stubGlobal('showDirectoryPicker', async () => {
      throw cancelled;
    });

    await expect(connectVetDocsFolder()).rejects.toMatchObject({ name: 'AbortError' });
    expect(readLocalVetDocsMeta().folderName).toBeNull();
  });

  it('names a picked folder that carries no name and counts its PDFs', async () => {
    vi.stubGlobal(
      'showDirectoryPicker',
      async () => folderHandle({ name: '', children: [['gi.pdf', pdfHandle('gi.pdf')]] })
    );

    const { status, scan } = await connectVetDocsFolder();

    expect(scan.entries.map((entry) => entry.name)).toEqual(['gi.pdf']);
    expect(status.meta.folderName).toBe('Veterinary PDFs');
    expect(status.meta.pdfCount).toBe(1);
  });
});

describe('reconnecting, refreshing and disconnecting', () => {
  it('asks the keeper for a folder when reauthorizing with nothing saved', async () => {
    vi.stubGlobal(
      'showDirectoryPicker',
      async () => folderHandle({ name: 'Barn Folder', children: [['worming.pdf', pdfHandle('worming.pdf')]] })
    );

    const { status, scan } = await reauthorizeVetDocsFolder();

    expect(scan?.entries.map((entry) => entry.name)).toEqual(['worming.pdf']);
    expect(status.meta.folderName).toBe('Barn Folder');
  });

  it('refuses to rescan a saved folder the browser no longer grants read access to', async () => {
    setVetDocsHandleForTest(
      folderHandle({ name: 'Clinic PDFs', permission: 'denied', children: [['gi.pdf', pdfHandle('gi.pdf')]] })
    );

    const { status, scan } = await refreshVetDocsFolderScan();

    expect(scan).toBeNull();
    expect(status.permissionState).toBe('denied');
    expect(status.hasDirectoryHandle).toBe(true);
  });

  it('clears the stored folder state on disconnect when no location note was saved', async () => {
    const status = await disconnectVetDocsFolder();

    expect(status.meta.folderName).toBeNull();
    expect(status.meta.pdfCount).toBeNull();
    expect(readLocalVetDocsMeta().folderLocationNote).toBe('');
  });
});

describe('a folder the walk cannot list', () => {
  it('answers with an empty, complete scan when the root cannot be listed', async () => {
    const root = { kind: 'directory', name: 'Unlistable' } as unknown as SyncDirectoryHandleLike;

    const scan = await scanVetDocsDirectory(root);

    expect(scan.entries).toEqual([]);
    expect(scan.truncated).toBe(false);
  });
});

describe('wiki source lists', () => {
  it('falls back to the built-in restricted list when the saved list is corrupt', () => {
    localStorage.setItem('pedigree.restrictedWikiSources.v1', '{not json');

    const sources = readRestrictedWikiSources();

    expect(sources.some((source) => source.builtIn)).toBe(true);
  });

  it('ignores an empty restricted source the keeper tries to add', () => {
    const before = readRestrictedWikiSources();

    const after = addCustomRestrictedWikiSource({ name: '   ' });

    expect(after).toHaveLength(before.length);
    expect(after.filter((source) => !source.builtIn)).toHaveLength(0);
  });

  it('falls back to the built-in preferred list when the saved list is corrupt', () => {
    localStorage.setItem('pedigree.preferredWikiSources.v1', 'not json at all');

    expect(readPreferredWikiSources().some((source) => source.builtIn)).toBe(true);
  });

  it('ignores an empty preferred source the keeper tries to add', () => {
    const before = readPreferredWikiSources();

    expect(addCustomPreferredWikiSource({ name: '  ' })).toHaveLength(before.length);
  });

  it('ignores a preferred source that is already built in', () => {
    const builtInName = DEFAULT_PREFERRED_WIKI_SOURCES[0].name;
    const before = readPreferredWikiSources();

    const after = addCustomPreferredWikiSource({ name: builtInName });

    expect(after).toHaveLength(before.length);
    expect(after.filter((source) => !source.builtIn)).toHaveLength(0);
  });

  it('merges a second domain suffix into the custom preferred source it already has', () => {
    addCustomPreferredWikiSource({ name: 'Clinic Wiki', domain: 'clinic.example' });

    const merged = addCustomPreferredWikiSource({
      name: 'Clinic Wiki',
      domainSuffix: 'second.example',
    });

    const custom = merged.filter((source) => !source.builtIn);
    expect(custom).toHaveLength(1);
    expect(custom[0].domains).toEqual(['clinic.example']);
    // The list stores a suffix with its leading dot, whatever the keeper typed.
    expect(custom[0].domainSuffixes).toEqual(['.second.example']);
  });

  it('falls back to the default languages when the saved list is corrupt', () => {
    localStorage.setItem('pedigree.allowedWikiLanguages.v1', '["en",');

    expect(readAllowedWikiLanguages().length).toBeGreaterThan(0);
  });

  it('still answers and still notifies when the browser refuses to store anything', () => {
    vi.stubGlobal('localStorage', createRefusingLocalStorage());
    const seen = vi.fn();
    const unsubscribe = subscribeVetDocsMetaChange(seen);

    const meta = writeLocalVetDocsMeta({ ...readLocalVetDocsMeta(), folderName: 'Clinic PDFs' });
    const restricted = addCustomRestrictedWikiSource({ name: 'Clinic Wiki', domain: 'clinic.example' });
    const preferred = addCustomPreferredWikiSource({ name: 'Clinic Wiki', domain: 'clinic.example' });
    const languages = setAllowedWikiLanguages(['fr']);

    expect(meta.folderName).toBe('Clinic PDFs');
    expect(restricted.some((source) => source.name === 'Clinic Wiki')).toBe(true);
    expect(preferred.some((source) => source.name === 'Clinic Wiki')).toBe(true);
    expect(languages).toEqual(['fr']);
    expect(seen).toHaveBeenCalled();
    unsubscribe();
  });

  it('keeps the change when the page refuses to dispatch the change event', () => {
    vi.stubGlobal(
      'CustomEvent',
      class {
        constructor() {
          throw new Error('the page blocks custom events');
        }
      }
    );

    const meta = writeLocalVetDocsMeta({ ...readLocalVetDocsMeta(), folderName: 'Clinic PDFs' });

    expect(meta.folderName).toBe('Clinic PDFs');
    expect(readLocalVetDocsMeta().folderName).toBe('Clinic PDFs');
  });
});
