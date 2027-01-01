// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import 'fake-indexeddb/auto';
import {
  makeHubImportParams,
  resumePersistedDirectorySyncIfGranted,
  setupBindingTestHooks,
  syncWithPickedDirectory,
} from './componentsBindingBacklogResiduals.helper';
import { act, fireEvent, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { makeBackupParams } from './activeSpeciesDataFixture';
import { describeUnreadableBackup, useHubBackupActions } from '../hub/useHubBackupActions';
import { useHubImportActions } from '../hub/useHubImportActions';
import { MAX_SQLITE_DB_BYTES } from '../../domain/inputSanitization';
import { BackgroundPausedError } from '../../app/ports/backgroundFreezeCoordinator';

setupBindingTestHooks();

describe('useHubBackupActions backlog arms', () => {
  it('refuses a photos-only archive when no photo is stored', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));
    await act(async () => {
      await result.current.handleDownloadPhotosOnlyZip();
    });
    expect(params.setBackupError).toHaveBeenCalledWith('No animal photos to archive yet. Add a photo first.');
  });

  it('ignores an empty SQLite pick and clears the pending restore state', async () => {
    const params = makeBackupParams({
      pendingRestoreInspection: null,
      pendingRestorePassphrasePrompt: null,
    });
    const { result } = renderHook(() => useHubBackupActions(params));
    await act(async () => {
      await result.current.handleSqliteUpload(undefined);
    });
    expect(params.onImportSqliteBytes).not.toHaveBeenCalled();
    expect(params.setImportError).not.toHaveBeenCalled();
  });
});

describe('useHubImportActions backlog arms', () => {
  it('ignores an empty delta pick', async () => {
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.handleDeltaFilesUpload(null);
    });
    expect(params.onImportDeltaOperations).not.toHaveBeenCalled();
    expect(params.setSyncError).not.toHaveBeenCalled();
  });

  it('refuses an encrypted folder sync with a short passphrase', async () => {
    const params = makeHubImportParams({ encryptOutgoingSync: true, syncPassphrase: 'short' });
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.handleDirectorySync();
    });
    expect(params.setSyncError).toHaveBeenCalledWith(
      expect.stringMatching(/at least 8 characters/)
    );
  });

  it('reports a clean pause when the phone puts the folder sync aside', async () => {
    vi.mocked(syncWithPickedDirectory).mockRejectedValueOnce(new BackgroundPausedError('Folder Sync'));
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.handleDirectorySync();
    });
    expect(params.setSyncFeedback).toHaveBeenCalledWith(
      expect.stringMatching(/paused cleanly/)
    );
    expect(params.setSyncError).toHaveBeenLastCalledWith(null);
    expect(params.setFolderSyncBusy).toHaveBeenLastCalledWith(false);
  });

  it('reports a pause that needs the owner when the permission was lost', async () => {
    vi.mocked(syncWithPickedDirectory).mockRejectedValueOnce(
      new BackgroundPausedError('Folder Sync', { severityIssue: 'Folder permission was lost.' })
    );
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.handleDirectorySync();
    });
    expect(params.setSyncFeedback).toHaveBeenCalledWith(
      expect.stringContaining('Folder permission was lost.')
    );
    expect(params.setFolderSyncBusy).toHaveBeenLastCalledWith(false);
  });

  it('reports the abort when the picker is closed without a choice', async () => {
    const abort = Object.assign(new Error('aborted'), { name: 'AbortError' });
    vi.mocked(syncWithPickedDirectory).mockRejectedValueOnce(abort);
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.handleDirectorySync();
    });
    expect(params.setSyncNeutral).toHaveBeenCalledWith(
      expect.stringMatching(/picker was closed without a choice/)
    );
  });

  it('reports a failed folder sync as an error', async () => {
    vi.mocked(syncWithPickedDirectory).mockRejectedValueOnce(new Error('folder is gone'));
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.handleDirectorySync();
    });
    expect(params.setSyncError).toHaveBeenCalledWith('folder is gone');
  });

  it('writes the folder sync feedback for a clean run', async () => {
    vi.mocked(syncWithPickedDirectory).mockResolvedValueOnce({
      folderName: 'Farm',
      peerFilesRead: 2,
      incomingOps: [],
      wroteEncrypted: false,
      encryptedPeersSkipped: 0,
    });
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.handleDirectorySync();
    });
    expect(params.setSyncFeedback).toHaveBeenCalledWith(
      expect.stringMatching(/Synced folder "Farm".*2 sync files and saved this device's own sync file/)
    );
    expect(params.setSyncError).toHaveBeenLastCalledWith(null);
  });
});
describe('hub action finished arms', () => {
  it('reports a failed SQLite export', async () => {
    const params = makeBackupParams({
      onExportSqliteBytes: async () => {
        throw new Error('disk full');
      },
    });
    const { result } = renderHook(() => useHubBackupActions(params));
    await act(async () => {
      await result.current.handleDownloadSqlite();
    });
    expect(params.setBackupError).toHaveBeenCalledWith(
      'Could not export the database file. Try again, or use Timestamped Backup (.JSON).'
    );
    expect(params.setBackupError).not.toHaveBeenCalledWith('disk full');
  });

  it('asks before building a photos-only archive on a low-memory device', async () => {
    const photo = {
      id: 'photo-1',
      species: 'Rabbit',
      animalId: 'an-1',
      isPrimary: true,
      sortOrder: 0,
      caption: '',
      originalFileName: 'buck.jpg',
      mimeType: 'image/jpeg',
      width: 800,
      height: 600,
      originalBytes: 1000,
      storedBytes: 1000,
      thumbnailDataUrl: 'data:image/jpeg;base64,AA',
      dataUrl: 'data:image/jpeg;base64,AA',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const params = makeBackupParams({
      allPhotos: [photo],
      heavyZipGate: { requiresConfirmation: true, title: 'Low memory', body: '', advice: '' },
    });
    const { result } = renderHook(() => useHubBackupActions(params));
    await act(async () => {
      await result.current.handleDownloadPhotosOnlyZip(false);
    });
    expect(params.setPendingHeavyZipExport).toHaveBeenCalledWith('photos');
  });
});
describe('hub upload finished arms', () => {
  it('reports the size refusal for an oversized SQLite file', async () => {
    const file = new File([new Uint8Array(1)], 'huge.sqlite');
    Object.defineProperty(file, 'size', { value: MAX_SQLITE_DB_BYTES + 1 });
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));
    await act(async () => {
      await result.current.handleSqliteUpload(file, true);
    });
    expect(params.onImportSqliteBytes).not.toHaveBeenCalled();
    expect(params.setImportError).toHaveBeenCalledWith(expect.stringMatching(/which is over the/i));
    expect(params.setImportError).not.toHaveBeenCalledWith(expect.stringMatching(/rational/i));
  });

  it('reports a failed restore inspection', async () => {
    const file = new File([new Uint8Array([1, 2, 3])], 'small.sqlite');
    const params = makeBackupParams({
      onInspectSqliteRestoreBytes: async () => {
        throw new Error('inspection failed');
      },
    });
    const { result } = renderHook(() => useHubBackupActions(params));
    await act(async () => {
      await result.current.handleSqliteUpload(file, true);
    });
    // T7: the thrown text is replaced by the shared plain sentence for a file that cannot be read.
    expect(params.setImportError).toHaveBeenCalledWith(
      '"small.sqlite" is only 3 bytes, too small to be a complete SQLite backup. Pick the complete backup file. Nothing in your records was changed.'
    );
    expect(params.setImportError).not.toHaveBeenCalledWith('inspection failed');
  });

  it('adds the low-memory advice when a photos archive cannot be built', async () => {
    const photo = {
      id: 'photo-2',
      species: 'Rabbit',
      animalId: 'an-1',
      isPrimary: true,
      sortOrder: 0,
      caption: '',
      originalFileName: 'doe.jpg',
      mimeType: 'image/jpeg',
      width: 800,
      height: 600,
      originalBytes: 1000,
      storedBytes: 1000,
      thumbnailDataUrl: 'data:image/jpeg;base64,AA',
      dataUrl: 'data:image/jpeg;base64,AA',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const params = makeBackupParams({
      allPhotos: [photo],
      heavyZipGate: { requiresConfirmation: true, title: 'Low memory', body: '', advice: '' },
      onHydrateSnapshotForExport: async () => {
        throw new Error('archive read failed');
      },
    });
    const { result } = renderHook(() => useHubBackupActions(params));
    await act(async () => {
      await result.current.handleDownloadPhotosOnlyZip(true);
    });
    expect(params.setBackupError).toHaveBeenCalledWith(
      'Could not build the photos-only archive (.ZIP) on this device or browser, so use Timestamped Full Backup (.JSON) instead.'
    );
    expect(params.setBackupError).not.toHaveBeenCalledWith(
      expect.stringContaining('archive read failed')
    );
  });
});
describe('hub folder resume arms', () => {
  it('finishes a granted resume and reports what it read and wrote', async () => {
    vi.mocked(resumePersistedDirectorySyncIfGranted).mockResolvedValueOnce({
      resumed: true,
      folderName: 'Farm',
      peerFilesRead: 2,
      incomingOps: [],
      encryptedPeersSkipped: 0,
      wroteEncrypted: false,
    });
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.executeResumeDirectorySync(false);
    });
    expect(params.setSyncFeedback).toHaveBeenCalledWith(
      expect.stringMatching(/Resumed and synced folder "Farm".*2 sync files and saved this device's own sync file/)
    );
    expect(params.setSyncError).toHaveBeenLastCalledWith(null);
    expect(params.setFolderSyncBusy).toHaveBeenLastCalledWith(false);
  });

  it('asks for the folder permission again when the resume is refused', async () => {
    vi.mocked(resumePersistedDirectorySyncIfGranted).mockResolvedValueOnce({
      resumed: false,
      reason: 'permission_required',
      folderName: 'Farm',
    });
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.executeResumeDirectorySync(false);
    });
    // The permission answer is a paused-job notice, not an error line: it must not import, and the
    // busy flag has to drop so the panel asks for the folder again.
    expect(params.onImportDeltaOperations).not.toHaveBeenCalled();
    expect(params.setSyncError).toHaveBeenLastCalledWith(null);
    expect(params.setFolderSyncBusy).toHaveBeenLastCalledWith(false);
  });

  it('reports a failed resume as an error', async () => {
    vi.mocked(resumePersistedDirectorySyncIfGranted).mockRejectedValueOnce(
      new Error('resume failed')
    );
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.executeResumeDirectorySync(false);
    });
    expect(params.setSyncError).toHaveBeenCalledWith('resume failed');
    expect(params.setFolderSyncBusy).toHaveBeenLastCalledWith(false);
  });

  it('refuses a delta batch whose combined size passes the mobile limit', async () => {
    const files = [0, 1, 2].map((i) => {
      const file = new File(['{"operations":[]}'], `delta-${i}.json`, { type: 'application/json' });
      Object.defineProperty(file, 'size', { value: 40 * 1024 * 1024 });
      return file;
    });
    const input = document.createElement('input');
    input.type = 'file';
    fireEvent.change(input, { target: { files } });
    const params = makeHubImportParams();
    const { result } = renderHook(() => useHubImportActions(params));
    await act(async () => {
      await result.current.handleDeltaFilesUpload(input.files);
    });
    expect(params.setSyncError).toHaveBeenCalledWith(
      expect.stringMatching(/Combined delta batch exceeds/)
    );
    expect(params.onImportDeltaOperations).not.toHaveBeenCalled();
  });
});
describe('describeUnreadableBackup', () => {
  it('calls a file that starts like a backup and stops half a backup, and names it', () => {
    const text = describeUnreadableBackup('pedigree-2026-12-13.json', '{"animals":[{"id":"a1"');

    expect(text).toContain('"pedigree-2026-12-13.json" is only half a backup');
    expect(text).toContain('starts like one and stops partway');
    expect(text).toContain('Nothing in your records was changed.');
    expect(text).not.toMatch(/position|double-quoted|line \d/i);
  });

  it('gives one plain sentence for a file that is not a backup at all', () => {
    const text = describeUnreadableBackup('notes.zip', null);

    expect(text).toBe(
      '"notes.zip" could not be read as a backup: no backup header or workspace records were found. Nothing in your records was changed. Try that file again, or pick another backup.'
    );
  });

  it('names the real reason when a backup was written by an older version of the app', () => {
    const cause = new Error(
      'This backup file was written by an older version of the app (schema v1; this build reads v3 and up), and there is no upgrade path from it, so nothing was imported — its fields would have been guessed or dropped.'
    );
    const text = describeUnreadableBackup('backup.json', '{"animals":[]}', cause);

    expect(text).toBe(
      '"backup.json" was written by an older version of the app (schema v1), and this build cannot open it as a backup. If it holds an animal list or an ancestor list, Import from a file in 2B can read it. Nothing in your records was changed.'
    );
    expect(text).not.toContain('no upgrade path');
    expect(text).not.toContain('could not be read as a backup');
    expect(text).not.toMatch(/half a backup/);
  });
});