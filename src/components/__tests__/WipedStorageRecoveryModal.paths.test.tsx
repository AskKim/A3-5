// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Wiped-storage recovery paths: ZIP and SQLite uploads, size and header refusals, pending-upload
 * failures, report export refusal, reset cancellation and the hidden file-picker button.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { strToU8, zipSync } from 'fflate';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BACKUP_UNSEALED_WARNING } from '../../domain/backupIntegrity';
import {
  MAX_JSON_BACKUP_BYTES,
  MAX_SQLITE_DB_BYTES,
} from '../../domain/inputSanitization';
import { exportWorkspaceBackupJson } from '../../domain/syncAndExports';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WipedStorageRecoveryContext } from '../../app/ports/opfsStorage';
import { WipedStorageRecoveryModal } from '../WipedStorageRecoveryModal';

type RecoveryWindow = Window & {
  __RECOVERY_REPORT__?: (prefix?: string, keeperAction?: string | null) => Promise<unknown>;
};

const originalReportAction = window.__RECOVERY_REPORT__;

const sealedBackupText = exportWorkspaceBackupJson(
  makeEmptySnapshot({
    animals: [makeAnimal('a-1', { name: 'Copper Creek Ruby Rose', tattoo: 'C-1' })],
  })
);
const olderBackupText = (() => {
  const older = JSON.parse(sealedBackupText) as Record<string, unknown>;
  delete older._backupByteLength;
  delete older._backupSha256;
  return JSON.stringify(older, null, 2);
})();

const context: WipedStorageRecoveryContext = {
  detected: true,
  reason: 'sentinel',
  sentinel: null,
  latestOpfsBackup: null,
  opfsBackupsCount: 0,
  opfsColdCount: 0,
  rollingBackupsCount: 0,
};

function makeHandlers() {
  return {
    onRestoreLatestOpfs: vi.fn(async () => undefined),
    onImportJsonReplace: vi.fn(async (_text: string) => undefined),
    onImportArchiveReplace: vi.fn(async (_bytes: Uint8Array, _fileName: string) => undefined),
    onImportSqlite: vi.fn(async (_bytes: Uint8Array) => undefined),
    onReloadSampleData: vi.fn(async () => undefined),
    onStartOverEmpty: vi.fn(async () => undefined),
  };
}

function renderWiped(handlers = makeHandlers()) {
  const view = render(<WipedStorageRecoveryModal context={context} {...handlers} />);
  return { ...handlers, ...view };
}

function sqliteFile(bytes: Uint8Array, name = 'backup.sqlite'): File {
  return new File([new Uint8Array(bytes)], name, { type: 'application/octet-stream' });
}

function validSqliteBytes(): Uint8Array {
  const bytes = new Uint8Array(100);
  bytes.set(new TextEncoder().encode('SQLite format 3\0'));
  return bytes;
}

function upload(file: File | undefined) {
  fireEvent.change(screen.getByLabelText('Choose a backup file to recover from'), {
    target: { files: file ? [file] : [] },
  });
}

afterEach(() => {
  cleanup();
  if (originalReportAction) {
    (window as RecoveryWindow).__RECOVERY_REPORT__ = originalReportAction;
  } else {
    delete (window as RecoveryWindow).__RECOVERY_REPORT__;
  }
  vi.restoreAllMocks();
});

describe('WipedStorageRecoveryModal paths', () => {
  it('returns early when the file picker reports no chosen file', async () => {
    const handlers = renderWiped();
    upload(undefined);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(handlers.onImportJsonReplace).not.toHaveBeenCalled();
  });

  it('shows the unsealed warning for an older ZIP backup and restores it after confirm', async () => {
    const handlers = renderWiped();
    const zip = new File(
      [zipSync({ 'pedigree-backup.json': strToU8(olderBackupText) })],
      'older-backup.zip',
      { type: 'application/zip' }
    );

    upload(zip);
    await waitFor(() => expect(screen.getByText(BACKUP_UNSEALED_WARNING)).toBeTruthy());
    expect(handlers.onImportArchiveReplace).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Restore from backup file/i }));
    await waitFor(() =>
      expect(handlers.onImportArchiveReplace).toHaveBeenCalledWith(
        expect.any(Uint8Array),
        'older-backup.zip'
      )
    );
    expect(handlers.onImportArchiveReplace.mock.calls[0]?.[0]).toBeInstanceOf(Uint8Array);
  });

  it('restores a sealed ZIP immediately and ignores a ZIP with no pedigree backup entry', async () => {
    const handlers = renderWiped();
    const sealedZip = new File(
      [
        zipSync({
          'notes.txt': strToU8('not a backup'),
          'nested/pedigree-backup.json': strToU8(sealedBackupText),
        }),
      ],
      'sealed.zip',
      { type: 'application/zip' }
    );
    upload(sealedZip);
    await waitFor(() =>
      expect(handlers.onImportArchiveReplace).toHaveBeenCalledWith(
        expect.any(Uint8Array),
        'sealed.zip'
      )
    );
    expect(screen.queryByText(BACKUP_UNSEALED_WARNING)).toBeNull();

    cleanup();
    const noBackupHandlers = renderWiped();
    const otherZip = new File([zipSync({ 'notes.txt': strToU8('hello') })], 'other.zip', {
      type: 'application/zip',
    });
    upload(otherZip);
    await waitFor(() =>
      expect(noBackupHandlers.onImportArchiveReplace).toHaveBeenCalledWith(
        expect.any(Uint8Array),
        'other.zip'
      )
    );
  });

  it('surfaces a failed pending ZIP upload with the plain restore sentence', async () => {
    const handlers = makeHandlers();
    handlers.onImportArchiveReplace.mockRejectedValueOnce(new Error('rebuild failed'));
    renderWiped(handlers);
    const zip = new File(
      [zipSync({ 'pedigree-backup.json': strToU8(olderBackupText) })],
      'older-fail.zip',
      { type: 'application/zip' }
    );

    upload(zip);
    await waitFor(() => expect(screen.getByText(BACKUP_UNSEALED_WARNING)).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /Restore from backup file/i }));

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        '"older-fail.zip" could not be restored. Nothing in your records was changed. Try that file again, or pick another backup.'
      )
    );
    expect(screen.queryByText(BACKUP_UNSEALED_WARNING)).toBeNull();
  });

  it('refuses a ZIP that fails during restore and reports an unreadable file', async () => {
    const handlers = makeHandlers();
    handlers.onImportArchiveReplace.mockRejectedValueOnce(new Error('bad archive'));
    renderWiped(handlers);
    const broken = new File([new Uint8Array([0x50, 0x4b, 0x03, 0x04, 9, 9])], 'broken.zip', {
      type: 'application/zip',
    });

    upload(broken);
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.getByRole('alert').textContent).toContain('broken.zip');
    expect(screen.getByRole('alert').textContent).toMatch(/could not be read as a backup/i);
  });

  it('refuses oversized JSON and SQLite uploads and a bad SQLite header, then imports a good SQLite file', async () => {
    const handlers = renderWiped();

    const hugeJson = new File(['{}'], 'huge.json', { type: 'application/json' });
    Object.defineProperty(hugeJson, 'size', { value: MAX_JSON_BACKUP_BYTES + 1 });
    upload(hugeJson);
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    const jsonAlert = screen.getByRole('alert').textContent;
    expect(jsonAlert).toMatch(/too large|limit/i);

    cleanup();
    const sqliteHandlers = renderWiped();
    const hugeSqlite = sqliteFile(validSqliteBytes(), 'huge.sqlite');
    Object.defineProperty(hugeSqlite, 'size', { value: MAX_SQLITE_DB_BYTES + 1 });
    upload(hugeSqlite);
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.getByRole('alert').textContent).toMatch(/too large|limit/i);

    const badSqlite = sqliteFile(new Uint8Array(120), 'bad.sqlite');
    upload(badSqlite);
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(/is not a backup file from this app/i)
    );

    const goodBytes = validSqliteBytes();
    upload(sqliteFile(goodBytes, 'good.sqlite'));
    await waitFor(() =>
      expect(sqliteHandlers.onImportSqlite).toHaveBeenCalledWith(expect.any(Uint8Array))
    );
    expect(handlers.onImportSqlite).not.toHaveBeenCalled();
  });

  it('opens the hidden file picker from the Restore From Backup File button', () => {
    renderWiped();
    const clickSpy = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => undefined);

    fireEvent.click(screen.getByRole('button', { name: /Restore from backup file/i }));
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('lets the keeper cancel either reset confirmation without rebooting', () => {
    renderWiped();
    fireEvent.click(screen.getByRole('button', { name: /Reload Sample Data/i }));
    expect(screen.getByText(/This clears the corrupted\/prior-use flag and reloads/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: /Confirm Reload Sample Data/i })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Start Over with an Empty App/i }));
    expect(screen.getByText(/starts again with an empty workspace/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: /Confirm Start Over Empty/i })).toBeNull();
  });

  it('allows clicking the report button when no report action is installed and shows its failure', async () => {
    delete (window as RecoveryWindow).__RECOVERY_REPORT__;
    renderWiped();
    fireEvent.click(screen.getByRole('button', { name: /Download Error Logs/i }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByRole('alert')).toBeNull();

    const report = vi.fn(async () => {
      throw new Error('export failed');
    });
    (window as RecoveryWindow).__RECOVERY_REPORT__ = report;
    cleanup();
    renderWiped();
    fireEvent.click(screen.getByRole('button', { name: /Download Error Logs/i }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Could not export the report. Try again.'
      )
    );
    expect(report).toHaveBeenCalledWith('pedigree-storage-recovery', '');
  });
});
