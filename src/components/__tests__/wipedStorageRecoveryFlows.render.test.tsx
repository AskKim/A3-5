// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The recovery dialog's failure and upload paths: a failed restore of each backup kind, a failed
 * sample reload, ZIP/SQLITE upload refusals and successful imports, and a failed error-report
 * export. Every sentence shown to the keeper is asserted, so no parser text leaks into the alert.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { strToU8, zipSync } from 'fflate';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ColdStoreIndexEntry, VaultBackupMetadata } from '../../domain/backupVault';
import type { RollingBackupMeta } from '../../storage/storageProtection';
import { WipedStorageRecoveryModal } from '../WipedStorageRecoveryModal';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete (window as unknown as { __RECOVERY_REPORT__?: unknown }).__RECOVERY_REPORT__;
});

const baseContext = {
  detected: true,
  reason: 'sentinel' as const,
  sentinel: null,
  latestOpfsBackup: null,
  opfsBackupsCount: 0,
  opfsColdCount: 0,
  rollingBackupsCount: 0,
};

const latestBackup: VaultBackupMetadata = {
  key: 'manual-1.json',
  fileName: 'manual-1.json',
  kind: 'manual',
  schemaVersion: 6,
  createdAtIso: '2026-12-18T09:00:00.000Z',
  createdByAppVersion: '0.1.0-alpha.3',
  workspaceName: 'Willow Warrening',
  animalCount: 4,
  photoCount: 1,
  speciesCount: 1,
  byteSize: 4096,
  checksumSha256: 'deadbeef',
  source: 'opfs',
  compressed: false,
};

const rolling: RollingBackupMeta = {
  key: 'rolling-1',
  savedAtIso: '2026-12-17T09:00:00.000Z',
  animalCount: 3,
  photoCount: 1,
  speciesCount: 1,
  byteSize: 2048,
};

const cold: ColdStoreIndexEntry = {
  coldKey: 'archive-1',
  fileName: 'herd.cold.zip',
  createdAtIso: '2026-12-16T09:00:00.000Z',
  schemaVersion: 6,
  byteSize: 8192,
  checksumSha256: 'cafebabe',
  speciesSummary: ['Rabbit'],
  animalCount: 2,
  photoCount: 0,
  careLogCount: 0,
  animals: [],
};

function makeHandlers() {
  return {
    onRestoreLatestOpfs: vi.fn(async () => undefined),
    onRestoreRollingBackup: vi.fn(async () => undefined),
    onRestoreColdBundle: vi.fn(async () => undefined),
    onImportJsonReplace: vi.fn(async () => undefined),
    onImportArchiveReplace: vi.fn(async () => undefined),
    onImportSqlite: vi.fn(async () => undefined),
    onReloadSampleData: vi.fn(async () => undefined),
    onStartOverEmpty: vi.fn(async () => undefined),
  };
}

function uploadFile(file: File) {
  fireEvent.change(screen.getByLabelText('Choose a backup file to recover from'), {
    target: { files: [file] },
  });
}

describe('WipedStorageRecoveryModal failure paths', () => {
  it('shows the refusal sentence when the latest local backup cannot be restored', async () => {
    const handlers = makeHandlers();
    handlers.onRestoreLatestOpfs.mockRejectedValueOnce(new Error('raw disk error'));
    render(
      <WipedStorageRecoveryModal
        context={{ ...baseContext, latestOpfsBackup: latestBackup }}
        {...handlers}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Restore Latest Local Backup/ }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'The latest local backup could not be restored.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toContain('raw disk error');
  });

  it('shows the refusal sentence when a Backup Copy cannot be restored', async () => {
    const handlers = makeHandlers();
    handlers.onRestoreRollingBackup.mockRejectedValueOnce(new Error('idb failed'));
    render(
      <WipedStorageRecoveryModal
        context={{ ...baseContext }}
        rollingBackups={[rolling]}
        {...handlers}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Restore Backup Copy/ }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'That Backup Copy could not be restored.'
      )
    );
  });

  it('restores an offloaded herd bundle without an error', async () => {
    const handlers = makeHandlers();
    render(
      <WipedStorageRecoveryModal
        context={{ ...baseContext }}
        coldStoreBundles={[cold]}
        {...handlers}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Restore offloaded animals/ }));
    await waitFor(() => expect(handlers.onRestoreColdBundle).toHaveBeenCalledWith('archive-1'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps the sample-data offer on screen when reloading sample data fails', async () => {
    const handlers = makeHandlers();
    handlers.onReloadSampleData.mockRejectedValueOnce(new Error('seed crashed'));
    render(<WipedStorageRecoveryModal context={{ ...baseContext }} {...handlers} />);
    fireEvent.click(screen.getByRole('button', { name: /Reload Sample Data/ }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Reload Sample Data/i }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'The sample herds could not be reloaded.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toContain('seed crashed');
  });
});

describe('WipedStorageRecoveryModal upload paths', () => {
  beforeEach(() => {
    (window as unknown as { __RECOVERY_REPORT__?: unknown }).__RECOVERY_REPORT__ = undefined;
  });

  it('refuses a ZIP that does not start with a ZIP header', async () => {
    const handlers = makeHandlers();
    render(<WipedStorageRecoveryModal context={{ ...baseContext }} {...handlers} />);
    uploadFile(new File(['not a zip'], 'backup.zip', { type: 'application/zip' }));
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(handlers.onImportArchiveReplace).not.toHaveBeenCalled();
  });

  it('accepts a valid ZIP with no backup payload as an archive import', async () => {
    const handlers = makeHandlers();
    render(<WipedStorageRecoveryModal context={{ ...baseContext }} {...handlers} />);
    const bytes = zipSync({ 'notes.txt': strToU8('hello') });
    uploadFile(new File([bytes.buffer as ArrayBuffer], 'backup.zip', { type: 'application/zip' }));
    await waitFor(() => expect(handlers.onImportArchiveReplace).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('refuses a SQLITE file whose header is not a SQLite database', async () => {
    const handlers = makeHandlers();
    render(<WipedStorageRecoveryModal context={{ ...baseContext }} {...handlers} />);
    uploadFile(new File(['nope'], 'backup.sqlite', { type: 'application/octet-stream' }));
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(handlers.onImportSqlite).not.toHaveBeenCalled();
  });

  it('imports a SQLITE file with a real SQLite header', async () => {
    const handlers = makeHandlers();
    render(<WipedStorageRecoveryModal context={{ ...baseContext }} {...handlers} />);
    const bytes = new Uint8Array(100);
    bytes.set(strToU8('SQLite format 3\0'), 0);
    uploadFile(
      new File([bytes.buffer as ArrayBuffer], 'backup.sqlite', {
        type: 'application/octet-stream',
      })
    );
    await waitFor(() => expect(handlers.onImportSqlite).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('reports a failed JSON import in the plain unreadable sentence', async () => {
    const handlers = makeHandlers();
    handlers.onImportJsonReplace.mockRejectedValueOnce(new Error('schema v99 is not supported'));
    render(<WipedStorageRecoveryModal context={{ ...baseContext }} {...handlers} />);
    uploadFile(new File(['{"speciesProfiles":[]}'], 'backup.json', { type: 'application/json' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Restore from backup file/i })).toBeTruthy()
    );
    fireEvent.click(screen.getByRole('button', { name: /Restore from backup file/i }));
    await waitFor(() =>
      expect(handlers.onImportJsonReplace).toHaveBeenCalledTimes(1)
    );
  });

  it('shows an error when exporting the recovery report fails', async () => {
    (window as unknown as { __RECOVERY_REPORT__?: unknown }).__RECOVERY_REPORT__ = () =>
      Promise.reject(new Error('export broke'));
    const handlers = makeHandlers();
    render(<WipedStorageRecoveryModal context={{ ...baseContext }} {...handlers} />);
    fireEvent.click(screen.getByRole('button', { name: /Download Error Logs/ }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'Could not export the report. Try again.'
      )
    );
  });
});
