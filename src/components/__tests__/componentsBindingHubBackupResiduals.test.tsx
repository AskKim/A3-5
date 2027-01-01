// @vitest-environment jsdom
/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import 'fake-indexeddb/auto';
import {
  setupBindingResidualsHooks,
  ports,
  sanitize,
  inspection,
  heavyGate,
  fileWithSize,
} from './componentsBindingResiduals.helper';
import type { FormEvent } from 'react';
import { renderHook } from './support/hostUiRender';
import { describe, expect, it, vi } from 'vitest';
import { MAX_ZIP_ARCHIVE_BYTES } from '../../domain/inputSanitization';
import { GENERIC_TIER_STORAGE_POLICIES } from '@engine/primitives/deviceCapabilityTiers';
import { makeAnimal, makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { makeBackupParams } from './activeSpeciesDataFixture';
import { useHubBackupActions, type useHubBackupActionsParams } from '../hub/useHubBackupActions';
import type { UnpackedColdStoreBundle } from '../../domain/backupVault';

setupBindingResidualsHooks();

describe('useHubBackupActions — backup export arms', () => {
  it('refuses an encrypted timestamped backup with a short passphrase', async () => {
    const params = makeBackupParams({ encryptBackupExport: true, backupExportPassphrase: 'short' });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadTimestampedFullBackup();

    expect(params.setBackupError).toHaveBeenCalledWith(expect.stringMatching(/at least 8/));
    expect(ports.downloadTextChunks).not.toHaveBeenCalled();
    expect(params.recordBackupExport).not.toHaveBeenCalled();
  });

  it('writes the timestamped full backup as JSON chunks and records the format', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadTimestampedFullBackup();

    expect(ports.downloadTextChunks).toHaveBeenCalledTimes(1);
    const [fileName, , mimeType] = ports.downloadTextChunks.mock.calls[0] as unknown as [
      string,
      unknown,
      string,
    ];
    expect(fileName).toMatch(/^pedigree-full-backup-.*\.json$/);
    expect(mimeType).toBe('application/json');
    expect(params.recordBackupExport).toHaveBeenCalledWith('json', fileName);
    expect(params.setBackupFeedback).toHaveBeenCalledWith(expect.stringContaining(fileName));
  });

  it('says one embedded photo for one photo and embedded photos for many', async () => {
    const base = makeCompactSampleSnapshot();
    const photo = (id: string) => ({
      id,
      species: 'Rabbit',
      animalId: 'seed-rabbit-sire',
      isPrimary: true,
      sortOrder: 0,
      caption: '',
      originalFileName: `${id}.png`,
      mimeType: 'image/png',
      width: 1,
      height: 1,
      originalBytes: 68,
      storedBytes: 68,
      thumbnailDataUrl: 'data:image/png;base64,AAAA',
      dataUrl: 'data:image/png;base64,AAAA',
      createdAt: '2026-01-15T12:00:00.000Z',
      updatedAt: '2026-01-15T12:00:00.000Z',
    });
    const one = { ...base, animalPhotos: [photo('p1')] };
    const oneParams = makeBackupParams({
      snapshot: one,
      onHydrateSnapshotForExport: async () => one,
    });
    const oneHook = renderHook(() => useHubBackupActions(oneParams));
    await oneHook.result.current.handleDownloadTimestampedFullBackup();
    expect(oneParams.setBackupFeedback).toHaveBeenCalledWith(
      expect.stringContaining('1 embedded photo)')
    );
    expect(oneParams.setBackupFeedback).not.toHaveBeenCalledWith(
      expect.stringContaining('1 embedded photos')
    );

    const many = { ...base, animalPhotos: [photo('p1'), photo('p2')] };
    const manyParams = makeBackupParams({
      snapshot: many,
      onHydrateSnapshotForExport: async () => many,
    });
    const manyHook = renderHook(() => useHubBackupActions(manyParams));
    await manyHook.result.current.handleDownloadTimestampedFullBackup();
    expect(manyParams.setBackupFeedback).toHaveBeenCalledWith(
      expect.stringContaining('2 embedded photos)')
    );
  });

  it('writes cold-store animals, their ARBA numbers and their photos into the JSON and complete ZIP', async () => {
    const coldAnimal = makeAnimal('cold-flint', {
      name: 'Flint',
      tattoo: 'NZR-501',
      status: 'Sold',
      registrationNumber: 'ARBA-501',
    });
    const coldBundle = {
      coldKey: 'cold-key-1',
      createdAtIso: '2026-12-15T02:18:45.000Z',
      schemaVersion: 6,
      checksumSha256: '',
      animals: [coldAnimal],
      animalPhotos: [
        {
          id: 'photo-cold',
          species: 'Rabbit',
          animalId: 'cold-flint',
          isPrimary: true,
          sortOrder: 0,
          caption: '',
          originalFileName: 'flint.png',
          mimeType: 'image/png',
          width: 1,
          height: 1,
          originalBytes: 68,
          storedBytes: 68,
          thumbnailDataUrl: 'data:image/png;base64,AAAA',
          dataUrl: 'data:image/png;base64,AAAA',
          createdAt: '2026-01-15T12:00:00.000Z',
          updatedAt: '2026-01-15T12:00:00.000Z',
        },
      ],
      careLogs: [],
    } as unknown as UnpackedColdStoreBundle;
    const params = makeBackupParams({
      loadColdStoreBundlesForExport: async () => ({ bundles: [coldBundle], unreadableCount: 0 }),
    });

    const jsonHook = renderHook(() => useHubBackupActions(params));
    await jsonHook.result.current.handleDownloadTimestampedFullBackup();
    const downloadCall = ports.downloadTextChunks.mock.calls[0] as unknown as [
      string,
      Iterable<string>,
      string,
    ];
    const jsonText = Array.from(downloadCall[1]).join('');
    expect(jsonText).toContain('cold-flint');
    expect(jsonText).toContain('ARBA-501');
    expect(jsonText).toContain('photo-cold');

    const zipHook = renderHook(() => useHubBackupActions(params));
    await zipHook.result.current.handleDownloadCompleteZip(true);
    const builtSnapshot = ports.buildCompleteBackupZipToOpfsTmpOffThread.mock.calls[0][0] as {
      animals: Array<{ id: string; registrationNumber: string; offloadedColdKey?: string }>;
      animalPhotos: Array<{ id: string }>;
    };
    const zipFlint = builtSnapshot.animals.find((a) => a.id === 'cold-flint');
    expect(zipFlint?.registrationNumber).toBe('ARBA-501');
    expect(zipFlint?.offloadedColdKey).toBe('cold-key-1');
    expect(builtSnapshot.animalPhotos.some((p) => p.id === 'photo-cold')).toBe(true);
  });

  it('blocks a full backup whose hydrated snapshot lost every animal', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const params = makeBackupParams({
      snapshot,
      onHydrateSnapshotForExport: async () => ({ ...snapshot, animals: [] }),
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadTimestampedFullBackup();

    expect(params.setBackupError).toHaveBeenCalledWith(
      'The backup was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.'
    );
    expect(params.setZipExportBusy).toHaveBeenCalledWith(null);
  });

  it('writes the records-only backup under its own name', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadDatabaseOnlyBackup();

    const [fileName] = ports.downloadTextChunks.mock.calls[0] as unknown as [string];
    expect(fileName).toMatch(/^pedigree-records-only-.*\.json$/);
    expect(params.recordBackupExport).toHaveBeenCalledWith('json', fileName);
  });
});

describe('useHubBackupActions — archive arms', () => {
  it('asks before a heavy complete archive instead of building it', async () => {
    const params = makeBackupParams({ heavyZipGate: heavyGate(true) });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadCompleteZip();

    expect(params.setPendingHeavyZipExport).toHaveBeenCalledWith('complete');
    expect(ports.buildCompleteBackupZipToOpfsTmpOffThread).not.toHaveBeenCalled();
  });

  it('writes the complete ZIP backup to the OPFS temp export and names the counts', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadCompleteZip(true);

    const [fileName, , mimeType] = ports.downloadTempOpfsExport.mock.calls[0] as unknown as [
      string,
      unknown,
      string,
    ];
    expect(fileName).toMatch(/^pedigree-archive-.*\.zip$/);
    expect(mimeType).toBe('application/zip');
    expect(params.recordBackupExport).toHaveBeenCalledWith('zip', fileName);
    expect(params.setBackupFeedback).toHaveBeenCalledWith(expect.stringContaining('animals'));
  });

  it('adds the low-memory advice when a heavy archive build fails', async () => {
    ports.buildCompleteBackupZipToOpfsTmpOffThread.mockRejectedValueOnce(new Error('disk full'));
    const params = makeBackupParams({ heavyZipGate: heavyGate(true) });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadCompleteZip(true);

    const calls = (params.setBackupError as ReturnType<typeof vi.fn>).mock.calls;
    const message = calls[calls.length - 1][0] as string;
    expect(message).toBe(
      'Could not build the complete archive (.ZIP) on this device or browser, so use Timestamped Full Backup (.JSON) instead.'
    );
    expect(message).not.toContain('disk full');
    expect(message).toContain('Timestamped Full Backup (.JSON)');
  });

  it('names the Timestamped Full Backup (.JSON) button when the complete archive fails', async () => {
    ports.buildCompleteBackupZipToOpfsTmpOffThread.mockRejectedValueOnce(new Error('disk full'));
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadCompleteZip(true);

    const calls = (params.setBackupError as ReturnType<typeof vi.fn>).mock.calls;
    const message = calls[calls.length - 1][0] as string;
    expect(message).toBe(
      'Could not build the complete archive (.ZIP), so use Timestamped Full Backup (.JSON) instead.'
    );
    expect(message).not.toContain('Timestamped Backup (');
  });

  it('refuses a photos-only archive when the vault holds no photos', async () => {
    const params = makeBackupParams({ allPhotos: [] });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadPhotosOnlyZip(true);

    expect(params.setBackupError).toHaveBeenCalledWith(expect.stringContaining('No animal photos'));
  });

  it('writes the photos-only archive and reports the image count', async () => {
    const params = makeBackupParams({
      allPhotos: [{ id: 'p1' } as useHubBackupActionsParams['allPhotos'][number]],
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadPhotosOnlyZip(true);

    const [fileName] = ports.downloadTempOpfsExport.mock.calls[0] as unknown as [string];
    expect(fileName).toMatch(/^pedigree-photos-.*\.zip$/);
    expect(params.setBackupFeedback).toHaveBeenCalledWith(expect.stringContaining('image files'));
  });

  it('refuses the SQLite export when the port answers no bytes', async () => {
    const params = makeBackupParams({ onExportSqliteBytes: async () => null });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadSqlite();

    expect(params.setBackupError).toHaveBeenCalledWith(
      'Could not export the database file here. Use Timestamped Backup (.JSON) instead.'
    );
    expect(params.setBackupError).not.toHaveBeenCalledWith(expect.stringContaining('unavailable'));
    expect(ports.downloadBinaryFile).not.toHaveBeenCalled();
  });

  it('downloads the raw SQLite database and records the format', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadSqlite();

    const [fileName, , mimeType] = ports.downloadBinaryFile.mock.calls[0] as unknown as [
      string,
      unknown,
      string,
    ];
    expect(fileName).toMatch(/\.sqlite$/);
    expect(mimeType).toBe('application/x-sqlite3');
    expect(params.recordBackupExport).toHaveBeenCalledWith('sqlite', fileName);
  });
});

describe('useHubBackupActions — restore inspection arms', () => {
  it('ignores an upload with no file', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleBackupArchiveUpload(undefined, 'merge');

    expect(params.setImportError).not.toHaveBeenCalled();
    expect(params.setPendingRestoreInspection).not.toHaveBeenCalled();
  });

  it('refuses an archive the size check rejected', async () => {
    sanitize.validateUploadFileSize.mockReturnValueOnce({
      ok: false,
      error: 'That backup file is too large for this device.',
    });
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleBackupArchiveUpload(
      fileWithSize('huge.zip', MAX_ZIP_ARCHIVE_BYTES + 1),
      'merge'
    );

    expect(params.setImportError).toHaveBeenCalledWith(
      'That backup file is too large for this device.'
    );
    expect(ports.inspectBackupArchiveOffThread).not.toHaveBeenCalled();
  });

  it('asks for confirmation on a low-tier device before inspecting', async () => {
    const params = makeBackupParams({
      activeDeviceTier: 2,
      activeTierPolicy: { ...GENERIC_TIER_STORAGE_POLICIES[2], maxSafeImportBytesHint: 0 },
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleBackupArchiveUpload(fileWithSize('big.zip', 2048), 'merge');

    expect(params.setPendingLargeRestore).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'archive', mode: 'merge' })
    );
    expect(ports.inspectBackupArchiveOffThread).not.toHaveBeenCalled();
  });

  it('inspects a plain JSON backup and offers it for restore', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleBackupArchiveUpload(fileWithSize('backup.json', 128), 'merge');

    expect(ports.inspectBackupArchiveOffThread).toHaveBeenCalledTimes(1);
    expect(params.setPendingRestoreInspection).toHaveBeenCalledWith(
      expect.objectContaining({ inspection, mode: 'merge', jsonText: '{"animals":[]}' })
    );
    expect(params.setRestoreInspectBusy).toHaveBeenLastCalledWith(false);
  });

  it('asks for the passphrase of an encrypted JSON envelope', async () => {
    ports.tryParseEncryptedEnvelopeJson.mockReturnValueOnce({
      payloadKind: 'json_backup',
      ciphertext: 'x',
    } as never);
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleBackupArchiveUpload(fileWithSize('secret.json', 128), 'replace');

    expect(params.setPendingRestorePassphrasePrompt).toHaveBeenCalledWith(
      expect.objectContaining({ sourceFormat: 'json', mode: 'replace', passphrase: '' })
    );
    expect(params.setPendingRestoreInspection).not.toHaveBeenCalledWith(
      expect.objectContaining({ jsonText: expect.anything() })
    );
  });

  it('inspects a plain ZIP archive as raw bytes', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleBackupArchiveUpload(fileWithSize('backup.zip', 256), 'merge');

    expect(params.setPendingRestoreInspection).toHaveBeenCalledWith(
      expect.objectContaining({ inspection, mode: 'merge', archiveBytes: expect.any(Uint8Array) })
    );
  });

  it('surfaces a parse failure instead of a pending restore', async () => {
    ports.readBlobAsText.mockRejectedValueOnce(new Error('unreadable file'));
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleBackupArchiveUpload(fileWithSize('broken.json', 128), 'merge');

    // H5: the keeper gets our sentence with the file name, never the thrown parser text.
    expect(params.setImportError).toHaveBeenCalledWith(
      '"broken.json" could not be read as a backup: no backup header or workspace records were found. Nothing in your records was changed. Try that file again, or pick another backup.'
    );
    expect(params.setImportError).not.toHaveBeenCalledWith('unreadable file');
    expect(params.setPendingRestoreInspection).not.toHaveBeenCalledWith(
      expect.objectContaining({ inspection })
    );
  });

  it('does nothing without a pending passphrase prompt', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDecryptAndInspectBackup({ preventDefault: vi.fn() } as unknown as FormEvent);

    expect(ports.decryptTextWithPassphrase).not.toHaveBeenCalled();
    expect(params.setRestoreInspectBusy).not.toHaveBeenCalled();
  });

  it('decrypts a JSON envelope and hands the plaintext to inspection', async () => {
    const params = makeBackupParams({
      pendingRestorePassphrasePrompt: {
        fileName: 'secret.json',
        sourceFormat: 'json',
        mode: 'merge',
        envelope: { payloadKind: 'json_backup', ciphertext: 'x' } as never,
        passphrase: 'long-enough',
        error: null,
      },
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDecryptAndInspectBackup({ preventDefault: vi.fn() } as unknown as FormEvent);

    expect(params.setPendingRestorePassphrasePrompt).toHaveBeenCalledWith(null);
    expect(params.setPendingRestoreInspection).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'merge', jsonText: '{"animals":[]}' })
    );
  });

  it('records a wrong passphrase on the prompt instead of the workspace', async () => {
    ports.decryptTextWithPassphrase.mockRejectedValueOnce(new Error('bad passphrase'));
    let promptState: Record<string, unknown> | null = {
      fileName: 'secret.json',
      sourceFormat: 'json',
      mode: 'merge',
      envelope: {},
      passphrase: 'wrong',
      error: null,
    };
    const setPendingRestorePassphrasePrompt = vi.fn(
      (next: unknown) => {
        promptState =
          typeof next === 'function'
            ? (next as (prev: unknown) => Record<string, unknown> | null)(promptState)
            : (next as Record<string, unknown> | null);
      }
    );
    const params = makeBackupParams({
      pendingRestorePassphrasePrompt: {
        fileName: 'secret.json',
        sourceFormat: 'json',
        mode: 'merge',
        envelope: {} as never,
        passphrase: 'wrong',
        error: null,
      },
      setPendingRestorePassphrasePrompt:
        setPendingRestorePassphrasePrompt as unknown as useHubBackupActionsParams['setPendingRestorePassphrasePrompt'],
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDecryptAndInspectBackup({ preventDefault: vi.fn() } as unknown as FormEvent);

    // T7: the prompt carries our sentence, never the decrypt library's text.
    expect(promptState).toMatchObject({
      error: 'Incorrect passphrase or damaged encrypted archive. Try again.',
    });
    expect(params.setPendingRestoreInspection).not.toHaveBeenCalled();
  });
});

describe('useHubBackupActions — restore commit arms', () => {
  it('commits a JSON restore and clears the pending inspection', async () => {
    const params = makeBackupParams({
      pendingRestoreInspection: { inspection, mode: 'replace', jsonText: '{"animals":[]}' },
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleConfirmPendingRestore();

    expect(params.onImportJson).toHaveBeenCalledWith('{"animals":[]}', 'replace');
    expect(params.setImportFeedback).toHaveBeenCalledWith(expect.stringContaining('Restored JSON'));
    expect(params.setPendingRestoreInspection).toHaveBeenCalledWith(null);
  });

  it('commits an archive restore through the archive importer', async () => {
    const params = makeBackupParams({
      pendingRestoreInspection: { inspection, mode: 'merge', archiveBytes: new Uint8Array([1]) },
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleConfirmPendingRestore();

    expect(params.onImportBackupArchive).toHaveBeenCalledWith(
      expect.any(Uint8Array),
      'backup.zip',
      'merge'
    );
    expect(params.setImportFeedback).toHaveBeenCalledWith(expect.stringContaining('Merged archive'));
  });

  it('surfaces a failed restore and keeps the pending inspection', async () => {
    const params = makeBackupParams({
      pendingRestoreInspection: { inspection, mode: 'replace', sqliteBytes: new Uint8Array([1]) },
      onImportSqliteBytes: vi.fn(async () => {
        throw new Error('database locked');
      }),
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleConfirmPendingRestore();

    // T7: the refusal is our sentence, so the thrown parser text never reaches a keeper.
    expect(params.setImportError).toHaveBeenCalledWith(
      '"backup.zip" could not be restored. Nothing in your records was changed. Try that file again, or pick another backup.'
    );
    expect(params.setImportError).not.toHaveBeenCalledWith('database locked');
    expect(params.setPendingRestoreInspection).not.toHaveBeenCalledWith(null);
  });

  it('useHubBackupActions sends a photos-only ZIP at restore to the Merge door instead of trying it again', async () => {
    const params = makeBackupParams({
      pendingRestoreInspection: { inspection, mode: 'replace', archiveBytes: new Uint8Array([1]) },
      onImportBackupArchive: vi.fn(async () => {
        throw new Error(
          'This ZIP contains only animal photos (photos/manifest.json without herd tables). Use "Merge (.JSON / .ZIP)" to restore photos without wiping your records.'
        );
      }),
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleConfirmPendingRestore();

    expect(params.setImportError).toHaveBeenCalledWith(
      '"backup.zip" holds only animal photos, so it cannot replace your records. Use Merge (.JSON / .ZIP) to add its photos. Nothing in your records was changed.'
    );
  });

  it('ignores a commit with nothing pending', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleConfirmPendingRestore();

    expect(params.onImportJson).not.toHaveBeenCalled();
    expect(params.onImportBackupArchive).not.toHaveBeenCalled();
  });

  it('writes the records CSV without recording a backup export', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadRecordsCsv();

    const [fileName, , mimeType] = ports.downloadTextFile.mock.calls[0] as unknown as [
      string,
      unknown,
      string,
    ];
    expect(fileName).toMatch(/\.csv$/);
    expect(mimeType).toContain('text/csv');
    expect(params.recordBackupExport).not.toHaveBeenCalled();
    expect(params.setBackupFeedback).toHaveBeenCalledWith(expect.stringContaining('spreadsheet'));
  });
});
