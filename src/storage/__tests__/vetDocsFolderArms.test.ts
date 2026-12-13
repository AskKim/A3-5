/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the vet-PDF folder walk must survive a messy real folder — a subfolder of
 * certificates inside it, a stray file that is not a PDF, a folder entry the browser will not open,
 * and a folder so large the scan has to stop early and say it was cut short.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S8 of `workorder-coverage-repo-sweep-3`. This file drives the folder walk (nested subfolder,
 * unreadable directory entry, a non-PDF name, the entry cap) and the "no localStorage" reads of the
 * three wiki-source settings. The picker arms (607-618) need a stand-in `showDirectoryPicker` and are
 * backlog in the row.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SyncDirectoryHandleLike, SyncFileHandleLike } from '../localSyncChannels';
import {
  readAllowedWikiLanguages,
  readLocalVetDocsMeta,
  readPreferredWikiSources,
  readRestrictedWikiSources,
  scanVetDocsDirectory,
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

afterEach(() => {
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
});
