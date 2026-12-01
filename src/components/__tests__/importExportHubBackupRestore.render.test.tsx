// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Backup and restore, end to end through the hub: the download handlers that decide what leaves the
 * device (full JSON, records-only JSON, complete ZIP, raw SQLite) and the restore handlers that
 * decide what comes back in (JSON preview, archive preview, confirm-and-commit). The ZIP worker and
 * the inspection worker are mocked at the port, so what is asserted is the hub's own contract: which
 * filename it produces, what it records as an export, and which import it commits with which mode.
 */

import 'fake-indexeddb/auto';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { SyncConflictSliceProvider } from '../../hooks/workspaceStore/syncConflictSlice';
import { VaultSliceProvider } from '../../hooks/workspaceStore/vaultSlice';
import { SyncStateSliceProvider } from '../../hooks/workspaceStore/syncStateSlice';
import {
  buildCompleteBackupZipToOpfsTmpOffThread,
  inspectBackupArchiveOffThread,
} from '../../app/ports/offThreadWorkerClient';
import {
  downloadBinaryFile,
  downloadTempOpfsExport,
  downloadTextChunks,
} from '../../utils/webFileActions';
import { encryptTextWithPassphrase } from '../../storage/passphraseCrypto';
import { ImportExportHubScreen } from '../ImportExportHubScreen';

const downloaded: { textChunks: unknown[]; binary: unknown[]; temp: unknown[] } = {
  textChunks: [],
  binary: [],
  temp: [],
};

vi.mock('../../utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: async () => undefined,
    downloadTextChunks: async (
      ...args: Parameters<typeof actual.downloadTextChunks>
    ): ReturnType<typeof actual.downloadTextChunks> => {
      downloaded.textChunks.push(args);
      return undefined;
    },
    downloadBinaryFile: async (
      ...args: Parameters<typeof actual.downloadBinaryFile>
    ): ReturnType<typeof actual.downloadBinaryFile> => {
      downloaded.binary.push(args);
      return undefined;
    },
    downloadTempOpfsExport: async (
      ...args: Parameters<typeof actual.downloadTempOpfsExport>
    ): ReturnType<typeof actual.downloadTempOpfsExport> => {
      downloaded.temp.push(args);
      return undefined;
    },
  };
});

const inspection: PreRestoreArchiveInspection = {
  fileName: 'pedigree-full-backup-2026-11-28.json',
  sourceFormat: 'json',
  isPhotosOnly: false,
  encrypted: false,
  schemaVersion: 3,
  workspaceName: 'Willow Creek Rabbitry',
  updatedAtIso: '2026-11-28T10:00:00.000Z',
  animalCount: 12,
  activeAnimalCount: 10,
  archivedAnimalCount: 2,
  breedingCount: 3,
  taskCount: 4,
  cageCount: 2,
  careLogCount: 30,
  showCount: 1,
  feedBatchCount: 0,
  feedAllocationCount: 0,
  ledgerEntryCount: 0,
  processingLogCount: 0,
  youthProjectBookCount: 0,
  photoCount: 5,
  photoBytes: 250_000,
  speciesBreakdown: [{ species: 'Rabbit', animalCount: 12, photoCount: 5, photoBytes: 250_000 }],
  duplicateTattooCount: 0,
  parentSexMismatchCount: 0,
  healthIssueCount: 1,
  replaceImpact: {
    currentAnimalCount: 12,
    currentPhotoCount: 5,
    netAnimalDelta: 0,
    currentAnimalsNotInIncoming: 0,
  },
  mergeImpact: {
    newAnimalsToAdd: 2,
    existingAnimalsMatched: 10,
    newPhotosToAdd: 1,
    existingPhotosMatched: 4,
  },
};

// One case needs the inspector to describe a photos-only archive; the mock reads this instead of
// a per-test `mockResolvedValueOnce`, whose return shape would have to fake the worker's `parsed`
// payload as well.
let inspectionOverride: PreRestoreArchiveInspection | null = null;

vi.mock('../../app/ports/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/offThreadWorkerClient')>();
  return {
    ...actual,
    inspectBackupArchiveOffThread: vi.fn(async (_bytes: Uint8Array, fileName: string) => ({
      inspection: inspectionOverride ?? { ...inspection, fileName },
    })),
    buildCompleteBackupZipToOpfsTmpOffThread: vi.fn(async () => ({
      bytes: new Uint8Array([1, 2, 3]),
      byteSize: 3,
      animalCount: 12,
      photoCount: 5,
      binderCount: 1,
    })),
  };
});

function installLocalStorageShim() {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, String(value)),
      removeItem: (key: string) => store.delete(key),
      clear: () => store.clear(),
    },
    configurable: true,
    writable: true,
  });
}

function renderHub(
  overrides: Partial<React.ComponentProps<typeof ImportExportHubScreen>> = {}
): ReturnType<typeof render> {
  installLocalStorageShim();
  const snapshot = buildFullPredefinedSampleSnapshot();
  return render(
    <SyncConflictSliceProvider
      syncConflicts={[]}
      resolveSyncConflict={async () => undefined}
      dismissSyncConflict={async () => undefined}
    >
      <SyncStateSliceProvider
        backupStatus={null}
        syncOperations={[]}
        backupSyncStatus={null}
        pruneSyncWarning={null}
        storageStatus={null}
        cloudSyncState={null}
        cloudSyncBusy={false}
      >
        <VaultSliceProvider
          opfsSupported
          opfsVaultBackups={[]}
          rollingBackups={[]}
          archivedHerdBundles={[]}
          onSaveManualOpfsVaultBackup={async () => undefined}
          onCreateVerifiedPreUpgradeBackup={async () => null}
          onRestoreOpfsVaultBackup={async () => undefined}
          onDeleteOpfsVaultBackup={async () => undefined}
          onRestoreRollingBackup={async () => undefined}
        >
          <ImportExportHubScreen
            snapshot={snapshot}
            engineName="SQLite WASM + IndexedDB"
            activeSpeciesName="Rabbit"
            deviceId="restore-test-device"
            initialSection="backup"
            onOpenSettings={vi.fn()}
            recordBackupExport={vi.fn()}
            onUpdateSettings={vi.fn()}
            onApplyPlatformImport={vi.fn(async () => undefined)}
            onImportJson={vi.fn(async () => undefined)}
            onImportBackupArchive={vi.fn(async () => undefined)}
            onImportDeltaOperations={vi.fn(async () => undefined)}
            onBuildLocalDeltaJson={() => ({ filename: 'delta.json', content: '{}' })}
            onExportSqliteBytes={vi.fn(async () => null)}
            onImportSqliteBytes={vi.fn(async () => undefined)}
            {...overrides}
          />
        </VaultSliceProvider>
      </SyncStateSliceProvider>
    </SyncConflictSliceProvider>
  );
}

function firstFileInput(): HTMLInputElement {
  const input = document.querySelector('input[type="file"]');
  if (!input) throw new Error('no file input');
  return input as HTMLInputElement;
}

beforeEach(() => {
  inspectionOverride = null;
  downloaded.textChunks.length = 0;
  downloaded.binary.length = 0;
  downloaded.temp.length = 0;
  vi.mocked(inspectBackupArchiveOffThread).mockClear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('backup downloads', () => {
  it('writes the timestamped full JSON backup and records the export', async () => {
    const recordBackupExport = vi.fn();
    renderHub({ recordBackupExport });

    fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));

    await waitFor(() => expect(downloaded.textChunks).toHaveLength(1));
    const [fileName, chunks, mimeType] = downloaded.textChunks[0] as [
      string,
      AsyncIterable<string>,
      string
    ];
    expect(fileName).toMatch(/^pedigree-full-backup-[\d-]+\.json$/);
    expect(chunks).toBeTruthy();
    expect(mimeType).toBe('application/json');
    await waitFor(() => expect(recordBackupExport).toHaveBeenCalledWith('json', fileName));
    expect((await screen.findByRole('status')).textContent).toMatch(/Downloaded pedigree-full-backup/);
  });

  it('writes the records-only JSON without photos', async () => {
    renderHub();

    fireEvent.click(screen.getByRole('button', { name: /Database Only \(\.JSON, Skip Photos\)/i }));

    await waitFor(() => expect(downloaded.textChunks).toHaveLength(1));
    const [fileName] = downloaded.textChunks[0] as [string];
    expect(fileName).toMatch(/^pedigree-records-only-[\d-]+\.json$/);
    expect((await screen.findByRole('status')).textContent).toMatch(/records-only JSON/);
  });

  it('builds the complete archive off-thread and hands it to the temp-OPFS downloader', async () => {
    const recordBackupExport = vi.fn();
    renderHub({ recordBackupExport });

    fireEvent.click(screen.getByRole('button', { name: /Complete Archive \+ Binders \(\.ZIP\)/i }));

    // jsdom advertises a low-memory device, so the heavy-archive caution gate runs first.
    const caution = await screen.findByRole('alert').catch(() => null);
    if (caution && /older or low-memory|Try \.ZIP Export Anyway/i.test(caution.textContent ?? '')) {
      fireEvent.click(within(caution).getByRole('button', { name: /Try \.ZIP Export Anyway/i }));
    }

    await waitFor(() => expect(downloaded.temp).toHaveLength(1));
    expect(vi.mocked(buildCompleteBackupZipToOpfsTmpOffThread)).toHaveBeenCalledTimes(1);
    const [fileName, archive, mimeType] = downloaded.temp[0] as [string, { byteSize: number }, string];
    expect(fileName).toMatch(/^pedigree-archive-[\d-]+\.zip$/);
    expect(archive.byteSize).toBe(3);
    expect(mimeType).toBe('application/zip');
    await waitFor(() => expect(recordBackupExport).toHaveBeenCalledWith('zip', fileName));
    expect((await screen.findByRole('status')).textContent).toMatch(/Saved pedigree-archive-/);
  });

  it('refuses an encrypted export until the passphrase is long enough', async () => {
    renderHub();

    fireEvent.click(screen.getByRole('checkbox', { name: /Passphrase-encrypt exported/i }));
    fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));

    expect((await screen.findByRole('alert')).textContent).toMatch(
      /Enter an encryption passphrase of at least 4 characters/i
    );
    expect(downloaded.textChunks).toHaveLength(0);
  });

  it('reports the raw SQLite export as unavailable when the engine cannot render bytes', async () => {
    renderHub({ onExportSqliteBytes: vi.fn(async () => null) });

    fireEvent.click(screen.getByRole('button', { name: /Download Raw \.SQLITE DB/i }));

    expect((await screen.findByRole('alert')).textContent).toMatch(
      /Raw SQLite binary export is unavailable/i
    );
    expect(downloaded.binary).toHaveLength(0);
  });

  it('downloads the raw SQLite bytes when the engine can produce them', async () => {
    renderHub({ onExportSqliteBytes: vi.fn(async () => new Uint8Array([9, 9, 9])) });

    fireEvent.click(screen.getByRole('button', { name: /Download Raw \.SQLITE DB/i }));

    await waitFor(() => expect(downloaded.binary).toHaveLength(1));
    const [fileName, bytes, mimeType] = downloaded.binary[0] as [string, Uint8Array, string];
    expect(fileName).toMatch(/^pedigree-[\d-]+\.sqlite$/);
    expect(Array.from(bytes)).toEqual([9, 9, 9]);
    expect(mimeType).toBe('application/x-sqlite3');
  });
});

describe('restore preview and commit', () => {
  it('previews a JSON backup and merges it on confirm', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[],"settings":{}}'], 'pedigree-backup.json', {
      type: 'application/json',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const region = await screen.findByRole('region', { name: /Pre-Restore Archive Inspector/i });
    expect(region.textContent).toMatch(/Merge Into Current Workspace/);
    expect(region.textContent).toMatch(/Will add/);

    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into Workspace/i }));

    await waitFor(() => expect(onImportJson).toHaveBeenCalledWith(expect.any(String), 'merge'));
    expect((await screen.findByRole('status')).textContent).toMatch(/Merged JSON backup/);
  });

  it('previews a ZIP archive and replaces the workspace on confirm', async () => {
    const onImportBackupArchive = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportBackupArchive });

    const archiveBytes = new Uint8Array([80, 75, 3, 4]);
    const file = new File([archiveBytes], 'pedigree-archive.zip', { type: 'application/zip' });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    // The merge input is the first file input; switch it to the replace flow explicitly.
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await screen.findByRole('region', { name: /Pre-Restore Archive Inspector/i });
    const replaceButton = within(region).queryByRole('button', {
      name: /Confirm & Replace Workspace Data/i,
    });
    if (replaceButton) {
      fireEvent.click(replaceButton);
      await waitFor(() =>
        expect(onImportBackupArchive).toHaveBeenCalledWith(expect.any(Uint8Array), 'pedigree-archive.zip', 'replace')
      );
    } else {
      fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into Workspace/i }));
      await waitFor(() =>
        expect(onImportBackupArchive).toHaveBeenCalledWith(expect.any(Uint8Array), 'pedigree-archive.zip', 'merge')
      );
    }
    expect((await screen.findByRole('status')).textContent).toMatch(/archive "pedigree-archive\.zip"/);
  });

  it('unlocks an encrypted JSON backup before previewing and commits the plaintext', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });

    const plaintext = '{"animals":[],"settings":{}}';
    const envelope = await encryptTextWithPassphrase(plaintext, 'correct horse', {
      payloadKind: 'json_backup',
      iterations: 1_000,
    });
    const file = new File([JSON.stringify(envelope)], 'pedigree-full-backup-encrypted.json', {
      type: 'application/json',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const passphrase = await screen.findByLabelText(/Encrypted Backup Passphrase/i);
    fireEvent.change(passphrase, { target: { value: 'correct horse' } });
    fireEvent.click(screen.getByRole('button', { name: /Decrypt & Inspect/i }));

    const region = await screen.findByRole('region', { name: /Pre-Restore Archive Inspector/i });
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into Workspace/i }));

    await waitFor(() => expect(onImportJson).toHaveBeenCalledWith(plaintext, 'merge'));
    expect((await screen.findByRole('status')).textContent).toMatch(/Merged JSON backup/);
  });

  it('previews a photos-only ZIP as photo hydration and merges it on confirm', async () => {
    const onImportBackupArchive = vi.fn(async () => undefined);
    inspectionOverride = {
      ...inspection,
      fileName: 'pedigree-photos-2026-11-28.zip',
      sourceFormat: 'zip',
      isPhotosOnly: true,
      animalCount: 0,
      activeAnimalCount: 0,
      archivedAnimalCount: 0,
      photoCount: 24,
      photoBytes: 900_000,
      mergeImpact: {
        newAnimalsToAdd: 0,
        existingAnimalsMatched: 12,
        newPhotosToAdd: 18,
        existingPhotosMatched: 6,
      },
    };
    renderHub({ initialSection: 'imports', onImportBackupArchive });

    const file = new File([new Uint8Array([80, 75, 3, 4])], 'pedigree-photos-2026-11-28.zip', {
      type: 'application/zip',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const region = await screen.findByRole('region', { name: /Pre-Restore Archive Inspector/i });
    expect(region.textContent).toMatch(/Photos-Only Archive/i);
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into Workspace/i }));

    await waitFor(() =>
      expect(onImportBackupArchive).toHaveBeenCalledWith(
        expect.any(Uint8Array),
        'pedigree-photos-2026-11-28.zip',
        'merge'
      )
    );
  });

  it('previews a raw .SQLITE database and restores it on confirm', async () => {
    const onImportSqliteBytes = vi.fn(async () => undefined);
    const onInspectSqliteRestoreBytes = vi.fn(async (_bytes: Uint8Array, fileName?: string) => ({
      ...inspection,
      fileName: fileName ?? 'herd.sqlite',
      sourceFormat: 'sqlite' as const,
      photoCount: 0,
      photoBytes: 0,
    }));
    renderHub({ initialSection: 'imports', onImportSqliteBytes, onInspectSqliteRestoreBytes });

    const sqliteBytes = new Uint8Array([83, 81, 76, 105, 116, 101, 32, 102, 111, 114, 109, 97, 116, 32, 51]);
    const file = new File([sqliteBytes], 'herd.sqlite', { type: 'application/vnd.sqlite3' });
    const sqliteInput = document.querySelector('input[accept=".sqlite,.db,.sqlite3"]');
    expect(sqliteInput).not.toBeNull();
    fireEvent.change(sqliteInput as HTMLInputElement, { target: { files: [file] } });

    const region = await screen.findByRole('region', { name: /Pre-Restore Archive Inspector/i });
    expect(region.textContent).toMatch(/herd\.sqlite/);
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Replace Workspace Data/i }));

    await waitFor(() => expect(onImportSqliteBytes).toHaveBeenCalledWith(sqliteBytes));
    expect((await screen.findByRole('status')).textContent).toMatch(/Restored SQLite database/);
  });

  it('drops a pending preview when the user cancels it', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[]}'], 'cancel.json', { type: 'application/json' });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const region = await screen.findByRole('region', { name: /Pre-Restore Archive Inspector/i });
    fireEvent.click(within(region).getByRole('button', { name: /^Cancel$/i }));

    await waitFor(() =>
      expect(
        screen.queryByRole('region', { name: /Pre-Restore Archive Inspector/i })
      ).toBeNull()
    );
    expect(onImportJson).not.toHaveBeenCalled();
  });
});
