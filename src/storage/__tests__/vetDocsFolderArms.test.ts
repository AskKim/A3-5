/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the vet-PDF folder walk must survive a messy real folder — a subfolder of
 * certificates inside it, a stray file that is not a PDF, a folder entry the browser will not open,
 * and a folder so large the scan has to stop early and say it was cut short.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S8 of `workorder-coverage-repo-sweep-3`, extended for row S8b. This file drives the folder
 * walk (nested subfolder, unreadable directory entry, a non-PDF name, the entry cap), the
 * "no localStorage" reads and writes of the three wiki-source settings, the folder pointer arms
 * that ask for no permission, and the PDF metadata fallback arms. The landed
 * `vetDocsFolderInternals.test.ts` already covers the picker throw, the denied permission, the
 * cancelled picker and the refresh/disconnect arms; this file adds the remaining reachable branch
 * arms of the same row. Lines 502 and 524-525 stay dark because no honest caller can take them.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SyncDirectoryHandleLike, SyncFileHandleLike } from '../localSyncChannels';
import {
  addCustomPreferredWikiSource,
  addCustomRestrictedWikiSource,
  connectVetDocsFolder,
  PREFERRED_WIKI_SOURCES_LS_KEY,
  readAllowedWikiLanguages,
  readLocalVetDocsMeta,
  readPreferredWikiSources,
  readRestrictedWikiSources,
  reauthorizeVetDocsFolder,
  scanVetDocsDirectory,
  setAllowedWikiLanguages,
  setVetDocsHandleForTest,
} from '../vetDocsFolder';

const pdfFile = (name: string): SyncFileHandleLike => ({
  kind: 'file',
  name,
  async getFile() {
    return { name, size: 1024, type: 'application/pdf', lastModified: 1 } as unknown as File;
  },
});

const plainFile = (name: string): SyncFileHandleLike =>
  ({ kind: 'file', name, async getFile() { return { name, size: 10, type: 'text/plain' } as unknown as File; } });

const dirHandle = (
  entries: Array<[string, SyncFileHandleLike | SyncDirectoryHandleLike]>
): SyncDirectoryHandleLike =>
  ({
    kind: 'directory',
    name: 'vet',
    async *entries() {
      for (const entry of entries) yield entry;
    },
  } as unknown as SyncDirectoryHandleLike);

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

afterEach(() => {
  setVetDocsHandleForTest(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('a messy vet folder', () => {
  it('reaches a PDF one subfolder down and keeps its path', async () => {
    const sub = dirHandle([['vaccine.pdf', pdfFile('vaccine.pdf')]]);
    const root = dirHandle([['Certificates', sub], ['notes.txt', plainFile('notes.txt')]]);

    const scan = await scanVetDocsDirectory(root);

    expect(scan.entries.map((e) => e.relativePath)).toEqual(['Certificates/vaccine.pdf']);
    expect(scan.truncated).toBe(false);
  });

  it('skips a folder entry the browser will not open, and a nameless entry', async () => {
    const unreadable = { kind: 'directory', name: 'Locked' } as unknown as SyncDirectoryHandleLike;
    const root = dirHandle([['Locked', unreadable], ['', pdfFile('')], ['ok.pdf', pdfFile('ok.pdf')]]);

    const scan = await scanVetDocsDirectory(root);

    expect(scan.entries.map((e) => e.relativePath)).toEqual(['ok.pdf']);
  });

  it('stops at the entry cap and says the list was cut short', async () => {
    const root = dirHandle([
      ['a.pdf', pdfFile('a.pdf')],
      ['b.pdf', pdfFile('b.pdf')],
      ['c.pdf', pdfFile('c.pdf')],
    ]);

    const scan = await scanVetDocsDirectory(root, { maxEntries: 2 });

    expect(scan.entries).toHaveLength(2);
    expect(scan.truncated).toBe(true);
  });

  it('does not go deeper than the caller allows', async () => {
    const deep = dirHandle([['deep.pdf', pdfFile('deep.pdf')]]);
    const mid = dirHandle([['Deep', deep]]);
    const root = dirHandle([['Mid', mid]]);

    const scan = await scanVetDocsDirectory(root, { maxDepth: 1 });

    expect(scan.entries).toEqual([]);
  });
});

describe('settings the browser cannot keep', () => {
  it('answers with the defaults rather than throwing', () => {
    vi.stubGlobal('localStorage', undefined);

    expect(readLocalVetDocsMeta()).toBeTruthy();
    expect(readRestrictedWikiSources()).toEqual(expect.any(Array));
    expect(readPreferredWikiSources()).toEqual(expect.any(Array));
    expect(readAllowedWikiLanguages().length).toBeGreaterThan(0);
  });

  it('keeps the new wiki lists and language choice when there is no localStorage', () => {
    vi.stubGlobal('localStorage', undefined);

    const restricted = addCustomRestrictedWikiSource({
      name: 'Clinic Wiki',
      domain: 'clinic.example',
    });
    const preferred = addCustomPreferredWikiSource({
      name: 'Clinic Wiki',
      domain: 'clinic.example',
    });

    expect(restricted.some((source) => source.name === 'Clinic Wiki' && !source.builtIn)).toBe(true);
    expect(preferred.some((source) => source.name === 'Clinic Wiki' && !source.builtIn)).toBe(true);
    expect(setAllowedWikiLanguages(['fr'])).toEqual(['fr']);
  });
});

describe('wiki source add arms', () => {
  it('names a restricted source by its domain and a preferred source by its domain or suffix', () => {
    vi.stubGlobal('localStorage', createMemoryLocalStorage());

    const restricted = addCustomRestrictedWikiSource({ name: '   ', domain: 'clinic.example' });
    expect(restricted.some((source) => source.name === 'clinic.example' && !source.builtIn)).toBe(true);

    const byDomain = addCustomPreferredWikiSource({ name: '', domain: 'clinic.example' });
    expect(byDomain.some((source) => source.name === 'clinic.example' && !source.builtIn)).toBe(true);

    const bySuffix = addCustomPreferredWikiSource({ name: '', domainSuffix: 'suffix.example' });
    expect(bySuffix.some((source) => source.name === '.suffix.example' && !source.builtIn)).toBe(true);
  });

  it('updates a stored custom preferred source whose saved id is not the new slug', () => {
    vi.stubGlobal('localStorage', createMemoryLocalStorage());
    localStorage.setItem(
      PREFERRED_WIKI_SOURCES_LS_KEY,
      JSON.stringify([
        {
          id: 'legacy-preferred-id',
          name: 'Clinic Wiki',
          category: 'custom',
          categoryLabel: 'Custom Preferred Source',
          domains: ['old.example'],
          domainSuffixes: ['.old.example'],
          nameKeywords: ['clinic wiki'],
          description: 'Existing custom source',
          builtIn: false,
        },
      ])
    );

    const merged = addCustomPreferredWikiSource({ name: 'Clinic Wiki', domain: 'new.example' });
    const custom = merged.filter((source) => !source.builtIn);

    expect(custom).toHaveLength(1);
    expect(custom[0].domains).toEqual(expect.arrayContaining(['old.example', 'new.example']));
  });
});

describe('folder pointers and PDF metadata fallbacks', () => {
  it('connects a picked folder that asks for no permission and falls back to a default name', async () => {
    vi.stubGlobal('localStorage', createMemoryLocalStorage());
    const picked = {
      kind: 'directory',
      name: '   ',
      async *entries() {
        yield ['gi.pdf', pdfFile('gi.pdf')] as [string, SyncFileHandleLike];
      },
    } as unknown as SyncDirectoryHandleLike;
    vi.stubGlobal('window', { showDirectoryPicker: async () => picked });

    const { scan } = await connectVetDocsFolder();

    expect(scan.entries.map((entry) => entry.name)).toEqual(['gi.pdf']);
    expect(readLocalVetDocsMeta().folderName).toBe('Veterinary PDFs');
  });

  it('reauthorizes a saved folder that exposes no requestPermission', async () => {
    vi.stubGlobal('localStorage', createMemoryLocalStorage());
    setVetDocsHandleForTest(
      dirHandle([
        ['worming.pdf', pdfFile('worming.pdf')],
      ]) as SyncDirectoryHandleLike
    );

    const { scan } = await reauthorizeVetDocsFolder();

    expect(scan?.entries.map((entry) => entry.name)).toEqual(['worming.pdf']);
  });

  it('keeps PDF entries whose file handle cannot report size or last-modified time', async () => {
    const noStat = { kind: 'file', name: 'nostat.pdf' } as unknown as SyncFileHandleLike;
    const oddFile = {
      kind: 'file',
      name: 'odd.pdf',
      async getFile() {
        return { name: 'odd.pdf', size: Number.NaN, type: 'application/pdf' } as unknown as File;
      },
    } as unknown as SyncFileHandleLike;
    const root = dirHandle([
      ['nostat.pdf', noStat],
      ['odd.pdf', oddFile],
    ]);

    const scan = await scanVetDocsDirectory(root);

    expect(scan.entries.map((entry) => entry.name)).toEqual(['nostat.pdf', 'odd.pdf']);
    expect(scan.entries.every((entry) => entry.sizeBytes === 0 && entry.lastModifiedMs === 0)).toBe(
      true
    );
  });
});
