// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The hub's three small suites in one file: the sync panel's transports and passphrase gate, the
 * backup handler group (archive shape, filename, MIME type, and what it records), and the import
 * handler group (delta batch guard, merge summary, exporter runner). The download port, the zip
 * worker, the delta parser and the folder transport are all mocked, so what is asserted is the hub's
 * own contract rather than the transport under it.
 *
 * Merged from `hubSyncPanel.render.test.tsx`, `useHubBackupActions.test.tsx` and
 * `useHubImportActions.test.tsx` so one jsdom environment covers all three; every assertion is the
 * original one, unchanged.
 */
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { button, deltaInput, jsonFile, renderHub } from './support/hubFixture';
import { parseDeltaFileTextAsync } from '../../app/ports/localSyncChannels';
import type { SyncOperation } from '../../domain/syncOutbox';

// `p2p-sync` and `cloud-sync` ship hidden, which leaves the shared panel and the delta workspace out
// of the release; this suite keeps both on to cover the panel's own behaviour.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const { withForcedEnabledModules } = await import('./support/forcedEnabledModules');
  return { ...actual, isModuleEnabled: withForcedEnabledModules(actual.isModuleEnabled) };
});

// Every download shape the hub can reach, recorded rather than written, so a test can assert which
// archive left the device under which name and MIME type.
const downloaded: { text: unknown[]; textChunks: unknown[]; binary: unknown[]; temp: unknown[] } = {
  text: [],
  textChunks: [],
  binary: [],
  temp: [],
};

vi.mock('../../utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: async (...args: unknown[]) => {
      downloaded.text.push(args);
      return undefined;
    },
    downloadTextChunks: async (...args: unknown[]) => {
      downloaded.textChunks.push(args);
      return undefined;
    },
    downloadBinaryFile: async (...args: unknown[]) => {
      downloaded.binary.push(args);
      return undefined;
    },
    downloadTempOpfsExport: async (...args: unknown[]) => {
      downloaded.temp.push(args);
      return undefined;
    },
  };
});

vi.mock('../../app/ports/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/offThreadWorkerClient')>();
  return {
    ...actual,
    buildCompleteBackupZipOffThread: vi.fn(async () => ({
      bytes: new Uint8Array([80, 75, 3, 4]),
      animalCount: 12,
      photoCount: 5,
      binderCount: 2,
    })),
    buildPhotosOnlyZipOffThread: vi.fn(async () => ({ bytes: new Uint8Array([80, 75]), animalCount: 1, photoCount: 1 })),
  };
});

vi.mock('../../app/ports/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/localSyncChannels')>();
  const op: SyncOperation = {
    op_id: 'op-peer-1',
    entity_type: 'animal',
    entity_uuid: 'animal-peer-1',
    device_id: 'peer-device',
    timestamp: '2026-12-01T10:00:00.000Z',
    logical_counter: 1,
    field_name: '__create__',
    new_value: { name: 'Peer Buck' },
  };
  return {
    ...actual,
    parseDeltaFileTextAsync: vi.fn(async () => ({ operations: [op], wasEncrypted: false })),
    syncWithPickedDirectory: vi.fn(async () => ({
      folderName: 'Family Share',
      peerFilesRead: 2,
      incomingOps: [op],
      encryptedPeersSkipped: 0,
      wroteEncrypted: false,
    })),
    shareOrDownloadFile: vi.fn(async () => 'downloaded' as const),
  };
});

beforeEach(() => {
  vi.clearAllMocks();
  downloaded.text.length = 0;
  downloaded.textChunks.length = 0;
  downloaded.binary.length = 0;
  downloaded.temp.length = 0;
});

describe('HubSyncPanel', () => {
  it('offers the peer, folder and device-delta transports', () => {
    renderHub({ section: 'sync' });
    expect(button(/Merge Peer Delta Files/)).toBeTruthy();
    expect(button(/Share \/ Export Device Delta/)).toBeTruthy();
    expect(button(/Sync Local Shared Folder/)).toBeTruthy();
  });

  it('reveals the shared passphrase only when sync encryption is on', () => {
    const { container } = renderHub({ section: 'sync' });
    expect(container.querySelector('[id$="-sync-passphrase"]')).toBeNull();

    fireEvent.click(container.querySelector('[id$="-sync-encrypt-toggle"]') as HTMLElement);
    expect(container.querySelector('[id$="-sync-passphrase"]')).toBeTruthy();
  });

  it('labels the section for its heading', () => {
    const { container } = renderHub({ section: 'sync' });
    const section = container.querySelector('#hub-section-sync');
    expect(section).toBeTruthy();
    expect(section?.getAttribute('aria-labelledby')).toMatch(/-sync-heading$/);
  });
});

describe('useHubBackupActions', () => {
  it('writes the timestamped full backup and records it', async () => {
    const recordBackupExport = vi.fn();
    renderHub({ section: 'backup', props: { recordBackupExport } });

    fireEvent.click(button(/Timestamped Full Backup/));

    await waitFor(() => expect(downloaded.textChunks).toHaveLength(1));
    const [fileName, chunks, mimeType] = downloaded.textChunks[0] as [string, unknown, string];
    expect(fileName).toMatch(/^pedigree-full-backup-[\d-]+\.json$/);
    expect(chunks).toBeTruthy();
    expect(mimeType).toBe('application/json');
    await waitFor(() => expect(recordBackupExport).toHaveBeenCalledWith('json', fileName));
  });

  it('writes the records-only JSON without photos', async () => {
    renderHub({ section: 'backup' });

    fireEvent.click(button(/Database Only/));

    await waitFor(() => expect(downloaded.textChunks).toHaveLength(1));
    const [fileName] = downloaded.textChunks[0] as [string];
    expect(fileName).toMatch(/^pedigree-records-only-[\d-]+\.json$/);
    expect((await screen.findByRole('status')).textContent).toMatch(/Downloaded lightweight records-only/);
  });

  it('asks before a heavy complete-archive export on a small device', async () => {
    const { container } = renderHub({ section: 'backup' });

    // `binder-export` ships hidden, so the shipped archive button is the plain complete archive.
    fireEvent.click(button(/Complete Archive \(\.ZIP\)/));

    await waitFor(() => expect(container.textContent).toMatch(/device|memory|caution/i));
    expect(downloaded.binary).toHaveLength(0);
  });
});

describe('useHubImportActions', () => {
  it('refuses a delta batch above the per-batch file cap', async () => {
    renderHub({ section: 'sync' });

    const files = Array.from({ length: 51 }, (_, index) => jsonFile(`delta-${index}.json`));
    fireEvent.change(deltaInput(), { target: { files } });

    expect((await screen.findByRole('alert')).textContent).toMatch(/upload at most 50 per batch/i);
    expect(parseDeltaFileTextAsync).not.toHaveBeenCalled();
  });

  it('merges a picked delta file and reports the summary', async () => {
    const onImportDeltaOperations = vi.fn(async () => undefined);
    renderHub({ section: 'sync', props: { onImportDeltaOperations } });

    fireEvent.change(deltaInput(), { target: { files: [jsonFile('peer-a.json')] } });

    await waitFor(() => expect(onImportDeltaOperations).toHaveBeenCalledTimes(1));
    expect((await screen.findByRole('status')).textContent).toMatch(/Processed 1 operation/);
  });

  it('runs the species roster exporter through the export port', async () => {
    renderHub({ section: 'exporters' });

    fireEvent.click(button(/Export Rabbit Herd Roster Spreadsheet/));

    await waitFor(() => expect(screen.getByRole('status')).toBeTruthy());
    expect(screen.getByRole('status').textContent).toMatch(/Export|CSV|roster/i);
  });
});
