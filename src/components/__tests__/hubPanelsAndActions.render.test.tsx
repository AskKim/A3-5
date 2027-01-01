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
import { act, fireEvent, renderHook, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { button, deltaInput, jsonFile, renderHub } from './support/hubFixture';
import {
  EncryptedSyncPassphraseError,
  parseDeltaFileTextAsync,
  reauthorizeBackupSyncFolder,
  resumePersistedDirectorySyncIfGranted,
  syncWithPickedDirectory,
} from '../../app/ports/localSyncChannels';
import {
  BackgroundPausedError,
  getPausedBackgroundJobs,
  resetBackgroundFreezeCoordinatorForTests,
} from '../../app/ports/backgroundFreezeCoordinator';
import { useHubImportActions, type useHubImportActionsParams } from '../hub/useHubImportActions';
import { EXTERNAL_EXPORTERS } from '../../domain/exporters/registry';
import { MAX_DELTA_JSON_BYTES } from '../../domain/inputSanitization';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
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

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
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
    resumePersistedDirectorySyncIfGranted: vi.fn(async () => ({ resumed: false, reason: 'no_handle' as const })),
    reauthorizeBackupSyncFolder: vi.fn(async () => undefined),
    shareOrDownloadFile: vi.fn(async () => 'downloaded' as const),
  };
});

beforeEach(() => {
  vi.clearAllMocks();
  downloaded.text.length = 0;
  downloaded.textChunks.length = 0;
  downloaded.binary.length = 0;
  downloaded.temp.length = 0;
  resetBackgroundFreezeCoordinatorForTests();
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
    expect(fileName).toMatch(/^pedigree-full-backup-[\dA-Za-z-]+\.json$/);
    expect(chunks).toBeTruthy();
    expect(mimeType).toBe('application/json');
    await waitFor(() => expect(recordBackupExport).toHaveBeenCalledWith('json', fileName));
  });

  it('useHubBackupActions writes the records-only JSON without photos', async () => {
    renderHub({ section: 'backup' });

    fireEvent.click(button(/Database Only/));

    await waitFor(() => expect(downloaded.textChunks).toHaveLength(1));
    const [fileName] = downloaded.textChunks[0] as [string];
    expect(fileName).toMatch(/^pedigree-records-only-[\dA-Za-z-]+\.json$/);
    expect((await screen.findByRole('status')).textContent).toMatch(
      /Saved lightweight records-only JSON to your browser's Downloads folder/
    );
  });

  it('asks before a heavy complete-archive export on a small device', async () => {
    const { container } = renderHub({ section: 'backup' });

    // `binder` ships hidden, so the shipped archive button is the plain complete archive.
    fireEvent.click(button(/Complete Backup \(\.ZIP\)/));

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

    fireEvent.click(button(/Export Rabbit Herd/));

    await waitFor(() => expect(screen.getByRole('status')).toBeTruthy());
    expect(screen.getByRole('status').textContent).toMatch(/Export|CSV|roster/i);
  });
});

// The hook's own branches (delta guards, folder sync outcomes, resume, exporter errors) are driven
// directly so each one names the message or payload the owner sees, without a full screen render.
describe('useHubImportActions handler group', () => {
  const op: SyncOperation = {
    op_id: 'op-hook-1',
    entity_type: 'animal',
    entity_uuid: 'animal-hook-1',
    device_id: 'hook-device',
    timestamp: '2026-12-10T10:00:00.000Z',
    logical_counter: 1,
    field_name: '__create__',
    new_value: { name: 'Hook Buck' },
  };

  const fileList = (files: File[]) => files as unknown as FileList;

  const folderSyncResult = (overrides: Record<string, unknown> = {}) => ({
    folderName: 'Family Share',
    peerFilesRead: 2,
    incomingOps: [op],
    encryptedPeersSkipped: 0,
    wroteEncrypted: false,
    ...overrides,
  });

  const hookProps = (
    overrides: Partial<useHubImportActionsParams> = {}
  ): useHubImportActionsParams => {
    const snapshot = makeCompactSampleSnapshot();
    const lock = {
      isSubmitting: false,
      isLockedNow: () => false,
      runLocked: async <T,>(fn: () => Promise<T> | T) => ({ skipped: false, value: await fn() }),
    };
    return {
      activeDeviceTier: 2,
      binderIncludeArchived: false,
      deltaUploadLock: lock,
      encryptOutgoingSync: false,
      exporterActionLock: {
        lockedKeys: [],
        hasAnyLocked: false,
        isKeyLocked: () => false,
        runKeyLocked: async <T,>(_key: string, fn: () => Promise<T> | T) => ({
          skipped: false,
          value: await fn(),
        }),
      },
      exporterAnimalId: '',
      exporterGenerations: 4,
      exporterSpeciesScope: '',
      folderSyncLock: lock,
      resolvedBinderSpecies: 'Rabbit',
      setExporterError: vi.fn(),
      setExporterFeedback: vi.fn(),
      setFolderSyncBusy: vi.fn(),
      setSyncError: vi.fn(),
      setSyncFeedback: vi.fn(),
      setSyncNeutral: vi.fn(),
      settings: snapshot.settings,
      syncOperations: [],
      syncPassphrase: '',
      onHydrateSnapshotForExport: vi.fn(async (target) => target ?? snapshot),
      onImportDeltaOperations: vi.fn(async () => undefined),
      deviceId: 'hook-device',
      snapshot,
      ...overrides,
    };
  };

  const oversizedDelta = () => {
    const file = new File(['{}'], 'huge-delta.json', { type: 'application/json' });
    Object.defineProperty(file, 'size', { value: MAX_DELTA_JSON_BYTES + 1 });
    return file;
  };

  it('refuses a wrong-type delta file before reading it and sanitizes its name', async () => {
    const setSyncError = vi.fn();
    const { result } = renderHook(() => useHubImportActions(hookProps({ setSyncError })));
    const file = new File(['not json'], 'C:\\temp/bad\u0007.json', { type: 'application/json' });

    await act(async () => {
      await result.current.handleDeltaFilesUpload(fileList([file]));
    });

    const message = setSyncError.mock.calls.at(-1)?.[0] as string;
    expect(message).toContain('C:tempbad.json');
    expect(message).not.toContain('C:\\');
    expect(parseDeltaFileTextAsync).not.toHaveBeenCalled();
  });

  it('refuses an oversized delta file before reading it', async () => {
    const setSyncError = vi.fn();
    const { result } = renderHook(() => useHubImportActions(hookProps({ setSyncError })));

    await act(async () => {
      await result.current.handleDeltaFilesUpload(fileList([oversizedDelta()]));
    });

    expect(setSyncError).toHaveBeenCalledWith(expect.stringMatching(/which is over the/));
    expect(parseDeltaFileTextAsync).not.toHaveBeenCalled();
  });

  it('surfaces an encrypted passphrase error', async () => {
    vi.mocked(parseDeltaFileTextAsync).mockRejectedValueOnce(
      new EncryptedSyncPassphraseError('PASSPHRASE_INCORRECT', 'Wrong passphrase for this delta file.')
    );
    const setSyncError = vi.fn();
    const { result } = renderHook(() => useHubImportActions(hookProps({ setSyncError })));

    await act(async () => {
      await result.current.handleDeltaFilesUpload(fileList([jsonFile('locked.json')]));
    });

    expect(setSyncError).toHaveBeenCalledWith('Wrong passphrase for this delta file.');
  });

  it('reports an unknown parse failure in plain words', async () => {
    vi.mocked(parseDeltaFileTextAsync).mockRejectedValueOnce('not an error');
    const setSyncError = vi.fn();
    const { result } = renderHook(() => useHubImportActions(hookProps({ setSyncError })));

    await act(async () => {
      await result.current.handleDeltaFilesUpload(fileList([jsonFile('broken.json')]));
    });

    expect(setSyncError).toHaveBeenCalledWith(
      'Could not parse delta sync JSON file. Check the file and try again.'
    );
  });

  it('counts the encrypted deltas in the merge summary', async () => {
    vi.mocked(parseDeltaFileTextAsync).mockResolvedValueOnce({ operations: [op], wasEncrypted: true });
    const setSyncFeedback = vi.fn();
    const { result } = renderHook(() => useHubImportActions(hookProps({ setSyncFeedback })));

    await act(async () => {
      await result.current.handleDeltaFilesUpload(fileList([jsonFile('encrypted.json')]));
    });

    expect(setSyncFeedback).toHaveBeenCalledWith(
      expect.stringMatching(/Processed 1 operation\(s\).*\(1 encrypted\)/)
    );
  });

  it('refuses folder sync with a short passphrase when encryption is on', async () => {
    const setSyncError = vi.fn();
    const { result } = renderHook(() =>
      useHubImportActions(
        hookProps({ encryptOutgoingSync: true, syncPassphrase: 'short', setSyncError })
      )
    );

    await act(async () => {
      await result.current.handleDirectorySync();
    });

    expect(setSyncError).toHaveBeenCalledWith(
      'Enter a sync passphrase of at least 8 characters or turn off encrypted folder sync.'
    );
    expect(syncWithPickedDirectory).not.toHaveBeenCalled();
  });

  it('imports the peer operations and reports the encrypted, skipped notes', async () => {
    vi.mocked(syncWithPickedDirectory).mockResolvedValueOnce(
      folderSyncResult({ encryptedPeersSkipped: 1, wroteEncrypted: true }) as never
    );
    const onImportDeltaOperations = vi.fn(async () => undefined);
    const setSyncFeedback = vi.fn();
    const setFolderSyncBusy = vi.fn();
    const { result } = renderHook(() =>
      useHubImportActions(hookProps({ onImportDeltaOperations, setSyncFeedback, setFolderSyncBusy }))
    );

    await act(async () => {
      await result.current.handleDirectorySync();
    });

    expect(onImportDeltaOperations).toHaveBeenCalledWith([op]);
    expect(setSyncFeedback).toHaveBeenCalledWith(
      expect.stringMatching(
        /Synced folder "Family Share" \(password-locked\).*1 password-locked sync file from other devices was skipped/
      )
    );
    expect(setFolderSyncBusy).toHaveBeenLastCalledWith(false);
  });

  it('treats a closed folder picker as neutral, not an error', async () => {
    vi.mocked(syncWithPickedDirectory).mockRejectedValueOnce(
      Object.assign(new Error('cancelled'), { name: 'AbortError' })
    );
    const setSyncNeutral = vi.fn();
    const setSyncError = vi.fn();
    const { result } = renderHook(() =>
      useHubImportActions(hookProps({ setSyncNeutral, setSyncError }))
    );

    await act(async () => {
      await result.current.handleDirectorySync();
    });

    expect(setSyncNeutral).toHaveBeenCalledWith(
      'Folder not connected — the picker was closed without a choice, so nothing was read or written.'
    );
    expect(setSyncError).not.toHaveBeenCalledWith(expect.any(String));
  });

  it('pauses with a severity when the folder sync is interrupted', async () => {
    vi.mocked(syncWithPickedDirectory).mockRejectedValueOnce(
      new BackgroundPausedError('Folder Sync', { severityIssue: 'Battery is low' })
    );
    const setSyncFeedback = vi.fn();
    const { result } = renderHook(() => useHubImportActions(hookProps({ setSyncFeedback })));

    await act(async () => {
      await result.current.handleDirectorySync();
    });

    expect(setSyncFeedback).toHaveBeenCalledWith('Folder Sync paused: Battery is low');
    expect(getPausedBackgroundJobs()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ taskId: 'directory_sync', severity: 'severity' }),
      ])
    );
  });

  it('resumes a granted folder and imports its operations', async () => {
    vi.mocked(resumePersistedDirectorySyncIfGranted).mockResolvedValueOnce(
      { resumed: true, ...folderSyncResult() } as never
    );
    const onImportDeltaOperations = vi.fn(async () => undefined);
    const setSyncFeedback = vi.fn();
    const { result } = renderHook(() =>
      useHubImportActions(hookProps({ onImportDeltaOperations, setSyncFeedback }))
    );

    await act(async () => {
      await result.current.executeResumeDirectorySync(true);
    });

    expect(reauthorizeBackupSyncFolder).toHaveBeenCalledTimes(1);
    expect(onImportDeltaOperations).toHaveBeenCalledWith([op]);
    expect(setSyncFeedback).toHaveBeenCalledWith(
      expect.stringMatching(/Resumed and synced folder "Family Share"/)
    );
  });

  it('registers a paused job when the resume needs write permission', async () => {
    vi.mocked(resumePersistedDirectorySyncIfGranted).mockResolvedValueOnce({
      resumed: false,
      reason: 'permission_required',
      folderName: 'Family Share',
    });
    const setSyncFeedback = vi.fn();
    const { result } = renderHook(() => useHubImportActions(hookProps({ setSyncFeedback })));

    await act(async () => {
      await result.current.executeResumeDirectorySync(false);
    });

    expect(getPausedBackgroundJobs()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          taskId: 'directory_sync',
          severityReason: expect.stringMatching(/must be re-confirmed/),
        }),
      ])
    );
    expect(setSyncFeedback).not.toHaveBeenCalled();
  });

  it('downloads a binary exporter artifact and reports its summary', async () => {
    const descriptor = EXTERNAL_EXPORTERS.find((entry) => entry.id === 'herdboss-transfer-bundle');
    expect(descriptor).toBeTruthy();
    const setExporterFeedback = vi.fn();
    const { result } = renderHook(() => useHubImportActions(hookProps({ setExporterFeedback })));

    await act(async () => {
      await result.current.handleRunExporter(descriptor!);
    });

    expect(downloaded.binary).toHaveLength(1);
    expect(setExporterFeedback).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringMatching(/HerdBoss 4-table \.ZIP file/) })
    );
  });

  it('reports an exporter failure in plain words', async () => {
    const descriptor = EXTERNAL_EXPORTERS.find((entry) => entry.id === 'herdboss-transfer-bundle');
    const setExporterError = vi.fn();
    const { result } = renderHook(() => useHubImportActions(hookProps({ setExporterError })));

    await act(async () => {
      await result.current.handleRunExporter({ ...descriptor!, id: 'missing-exporter', name: 'Missing Export' });
    });

    expect(setExporterError).toHaveBeenCalledWith(
      'Could not export Missing Export. Try again, or use a JSON backup instead.'
    );
    expect(setExporterError).not.toHaveBeenCalledWith(expect.stringMatching(/missing-exporter|unknown/i));
  });
});
