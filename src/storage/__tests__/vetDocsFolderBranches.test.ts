/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What a keeper sees when the vet-PDF folder is missing, refused, refreshed,
 * disconnected or holding notes — plus the reminder cadence around it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual coverage for `src/storage/vetDocsFolder.ts`: the status/permission arms, refresh and
 * reauthorize, disconnect-with-note, reminder clamping, the change subscriptions and the preview
 * refusals that `vetDocsFolder.test.ts` does not drive.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SyncDirectoryHandleLike, SyncFileHandleLike } from '../localSyncChannels';
import {
  addCustomRestrictedWikiSource,
  clearAllVetDocsFolderState,
  disconnectVetDocsFolder,
  getVetDocsFolderStatus,
  readAllowedWikiLanguages,
  readLocalVetDocsMeta,
  reauthorizeVetDocsFolder,
  readVetPdfFromHandle,
  refreshVetDocsFolderScan,
  saveVetDocsLocationNote,
  setVetDocsHandleForTest,
  setVetDocsReminderIntervalDays,
  setAllowedWikiLanguages,
  snoozeVetDocsBackupReminder,
  subscribeAllowedWikiLanguagesChange,
  subscribePreferredWikiSourcesChange,
  subscribeRestrictedWikiSourcesChange,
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

function createMockPdfFileHandle(name: string, sizeBytes = 256): SyncFileHandleLike {
  return {
    kind: 'file',
    name,
    async getFile() {
      return {
        name,
        size: sizeBytes,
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

function createMockDirHandle(
  name: string,
  children: Array<[string, SyncFileHandleLike]>,
  permission: 'granted' | 'prompt' | 'denied' = 'granted',
  request: 'granted' | 'denied' = 'granted'
): SyncDirectoryHandleLike {
  return {
    kind: 'directory',
    name,
    async queryPermission() {
      return permission;
    },
    async requestPermission() {
      return request;
    },
    async *entries(): AsyncIterable<[string, SyncFileHandleLike]> {
      for (const [entryName, handle] of children) {
        yield [entryName, handle];
      }
    },
  };
}

// The suite runs in `node`, which has no `window`: the folder picker code reads
// `window.showDirectoryPicker`, and `vi.stubGlobal` writes to `globalThis`, so aliasing the two keeps
// a stubbed picker visible. Hoisted so the alias exists before any module reads it.
vi.hoisted(() => {
  const scope = globalThis as unknown as { window?: unknown };
  if (scope.window === undefined) scope.window = globalThis;
});

describe('vetDocsFolder — status, permissions and folder lifecycle', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryLocalStorage());
    setVetDocsHandleForTest(null);
  });

  afterEach(() => {
    setVetDocsHandleForTest(null);
    vi.unstubAllGlobals();
  });

  it('reports the folder as unsupported when the browser cannot pick a directory', async () => {
    const status = await getVetDocsFolderStatus();

    expect(status.supported).toBe(false);
    expect(status.hasDirectoryHandle).toBe(false);
    expect(status.permissionState).toBe('unsupported');
  });

  it('asks for a folder when the browser supports picking but none is connected', async () => {
    vi.stubGlobal('showDirectoryPicker', vi.fn());

    const status = await getVetDocsFolderStatus();

    expect(status.supported).toBe(true);
    expect(status.hasDirectoryHandle).toBe(false);
    expect(status.permissionState).toBe('prompt');
  });

  it('reports the granted permission and the connected folder for a saved handle', async () => {
    setVetDocsHandleForTest(createMockDirHandle('Clinic PDFs', [['gi.pdf', createMockPdfFileHandle('gi.pdf')]]));

    const status = await getVetDocsFolderStatus();

    expect(status.supported).toBe(true);
    expect(status.hasDirectoryHandle).toBe(true);
    expect(status.permissionState).toBe('granted');
    expect(status.reminder).toBeTruthy();
  });

  it('reports a refused folder instead of pretending it is readable', async () => {
    setVetDocsHandleForTest(
      createMockDirHandle('Clinic PDFs', [], 'denied', 'denied')
    );

    const status = await getVetDocsFolderStatus();

    expect(status.permissionState).toBe('denied');
    expect(status.hasDirectoryHandle).toBe(true);
  });

  it('refreshes nothing when no folder is connected', async () => {
    vi.stubGlobal('showDirectoryPicker', vi.fn());

    const { status, scan } = await refreshVetDocsFolderScan();

    expect(scan).toBeNull();
    expect(status.hasDirectoryHandle).toBe(false);
  });

  it('rescans a granted folder and records the PDF count the keeper sees', async () => {
    setVetDocsHandleForTest(
      createMockDirHandle('Clinic PDFs', [
        ['gi-stasis.pdf', createMockPdfFileHandle('gi-stasis.pdf')],
        ['dosage.pdf', createMockPdfFileHandle('dosage.pdf')],
      ])
    );

    const { status, scan } = await refreshVetDocsFolderScan();

    expect(scan?.entries.map((e) => e.name)).toEqual(['dosage.pdf', 'gi-stasis.pdf']);
    expect(readLocalVetDocsMeta().pdfCount).toBe(2);
    expect(status.hasDirectoryHandle).toBe(true);
  });

  it('refuses to reauthorize when the keeper declines read access', async () => {
    setVetDocsHandleForTest(createMockDirHandle('Clinic PDFs', [], 'prompt', 'denied'));

    const { status, scan } = await reauthorizeVetDocsFolder();

    expect(scan).toBeNull();
    expect(status.permissionState).toBe('prompt');
  });

  it('reauthorizes and scans when read access is granted again', async () => {
    setVetDocsHandleForTest(
      createMockDirHandle('Clinic PDFs', [['notes.pdf', createMockPdfFileHandle('notes.pdf')]])
    );

    const { scan } = await reauthorizeVetDocsFolder();

    expect(scan?.entries).toHaveLength(1);
  });

  it('keeps the folder-location note when the folder itself is disconnected', async () => {
    writeLocalVetDocsMeta({
      ...readLocalVetDocsMeta(),
      folderName: 'Clinic PDFs',
      folderLocationNote: 'On the clinic USB stick',
      pdfCount: 3,
    });

    const status = await disconnectVetDocsFolder();
    const meta = readLocalVetDocsMeta();

    expect(meta.folderName).toBeNull();
    expect(meta.pdfCount).toBeNull();
    expect(meta.folderLocationNote).toBe('On the clinic USB stick');
    expect(status.hasDirectoryHandle).toBe(false);
  });

  it('clears the stored note when the keeper empties it and no folder is connected', async () => {
    saveVetDocsLocationNote('Temporary note');
    expect(readLocalVetDocsMeta().folderLocationNote).toBe('Temporary note');

    saveVetDocsLocationNote('   ');

    expect(readLocalVetDocsMeta().folderLocationNote).toBe('');
  });

  it('clamps a snooze to one day at the low end and ninety days at the high end', () => {
    const nowMs = Date.UTC(2026, 0, 10);
    const day = 86_400_000;

    expect(snoozeVetDocsBackupReminder(0, nowMs).snoozedUntilMs).toBe(nowMs + day);
    expect(snoozeVetDocsBackupReminder(400, nowMs).snoozedUntilMs).toBe(nowMs + 90 * day);
  });

  it('stores the reminder cadence the keeper picks', () => {
    const meta = setVetDocsReminderIntervalDays(14);
    expect(meta.reminderIntervalDays).toBe(14);
    expect(readLocalVetDocsMeta().reminderIntervalDays).toBe(14);
  });

  it('survives a listener that throws and stops notifying after unsubscribe', () => {
    const throwing = vi.fn(() => {
      throw new Error('subscriber bug');
    });
    const seen = vi.fn();
    const unsubThrow = subscribeVetDocsMetaChange(throwing);
    const unsubSeen = subscribeVetDocsMetaChange(seen);

    expect(() => writeLocalVetDocsMeta({ ...readLocalVetDocsMeta(), folderName: 'Clinic PDFs' })).not.toThrow();
    expect(seen).toHaveBeenCalledTimes(1);

    unsubThrow();
    unsubSeen();
    writeLocalVetDocsMeta({ ...readLocalVetDocsMeta(), folderName: 'Other' });
    expect(seen).toHaveBeenCalledTimes(1);
  });

  it('notifies restricted, preferred and language subscribers on change and stops on unsubscribe', () => {
    const restricted = vi.fn();
    const preferred = vi.fn();
    const languages = vi.fn();
    const unsubRestricted = subscribeRestrictedWikiSourcesChange(restricted);
    const unsubPreferred = subscribePreferredWikiSourcesChange(preferred);
    const unsubLanguages = subscribeAllowedWikiLanguagesChange(languages);

    addCustomRestrictedWikiSource({ name: 'Local clinic wiki', domain: 'clinic.example' });
    setAllowedWikiLanguages(['en']);

    expect(restricted).toHaveBeenCalled();
    expect(preferred).not.toHaveBeenCalled();
    expect(languages).toHaveBeenCalledWith(['en']);

    unsubRestricted();
    unsubPreferred();
    unsubLanguages();
    const before = restricted.mock.calls.length;
    addCustomRestrictedWikiSource({ name: 'Second clinic wiki' });
    expect(restricted.mock.calls.length).toBe(before);
  });

  it('ignores a built-in restricted source and merges repeated custom domains', () => {
    const baseline = addCustomRestrictedWikiSource({ name: 'House Rabbit Society' });
    expect(baseline.filter((s) => !s.builtIn)).toHaveLength(0);

    addCustomRestrictedWikiSource({ name: 'Clinic Wiki', domain: 'clinic.example' });
    const merged = addCustomRestrictedWikiSource({ name: 'Clinic Wiki', domain: 'second.example' });
    const custom = merged.filter((s) => !s.builtIn);
    expect(custom).toHaveLength(1);
    expect(custom[0].domains.sort()).toEqual(['clinic.example', 'second.example']);
  });

  it('resets the language filter to the defaults when the keeper clears it', () => {
    setAllowedWikiLanguages(['fr', 'de']);
    expect(readAllowedWikiLanguages()).toEqual(['fr', 'de']);

    setAllowedWikiLanguages([]);
    expect(readAllowedWikiLanguages().length).toBeGreaterThan(0);
  });

  it('falls back to default metadata when the stored value is corrupt', () => {
    localStorage.setItem('pedigree.vetDocsMeta.v1', '{not json');
    expect(readLocalVetDocsMeta().folderName).toBeNull();
  });

  it('refuses a non-PDF, an oversized PDF and a handle it cannot read', async () => {
    const notPdf: SyncFileHandleLike = {
      kind: 'file',
      name: 'notes.txt',
      async getFile() {
        return new File(['hello'], 'notes.txt', { type: 'text/plain' });
      },
    };
    await expect(readVetPdfFromHandle(notPdf, 'notes.txt')).rejects.toThrow(
      'does not appear to be a PDF'
    );

    const oversized = createMockPdfFileHandle('huge.pdf', 60 * 1024 * 1024);
    await expect(readVetPdfFromHandle(oversized, 'huge.pdf')).rejects.toThrow(
      /over the 50 MB limit/i
    );

    const unreadable: SyncFileHandleLike = { kind: 'file', name: 'ghost.pdf' };
    await expect(readVetPdfFromHandle(unreadable, 'ghost.pdf')).rejects.toThrow(
      'Cannot read "ghost.pdf"'
    );
  });

  it('clears every stored vet-docs list along with the folder state', async () => {
    addCustomRestrictedWikiSource({ name: 'Clinic Wiki', domain: 'clinic.example' });
    setAllowedWikiLanguages(['fr']);
    writeLocalVetDocsMeta({ ...readLocalVetDocsMeta(), folderName: 'Clinic PDFs' });

    await clearAllVetDocsFolderState();

    expect(readLocalVetDocsMeta().folderName).toBeNull();
    expect(readAllowedWikiLanguages().includes('fr')).toBe(false);
  });
});
