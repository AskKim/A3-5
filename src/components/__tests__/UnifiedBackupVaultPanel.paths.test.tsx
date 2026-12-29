// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Backup vault panel paths: failed restores with each plain sentence, opening a downloaded .zip
 * from the device, cancelling and confirming deletes, file-size refusals, and the backup-sync
 * folder actions.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VaultBackupMetadata } from '../../domain/backupVault';
import type { RollingBackupMeta } from '../../storage/storageProtection';
import type { BackupSyncStatus } from '../../storage/localSyncFolderHandles';
import { MAX_ZIP_ARCHIVE_BYTES } from '../../domain/inputSanitization';
import { makeEmptySnapshot, makeSettings } from '../../domain/__tests__/testFixtures';

const imported = vi.hoisted(() => ({
  importBackup: vi.fn(),
}));
const opfs = vi.hoisted(() => ({
  loadBackup: vi.fn(),
}));

vi.mock('../../hooks/workspaceStore/importDownloadedBackupCopy', () => ({
  importDownloadedOpfsVaultBackupAction: imported.importBackup,
}));

vi.mock('../../app/ports/opfsStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/opfsStorage')>();
  return { ...actual, loadOpfsVaultBackup: opfs.loadBackup };
});

import { UnifiedBackupVaultPanel } from '../UnifiedBackupVaultPanel';

function makeVaultBackup(overrides: Partial<VaultBackupMetadata> = {}): VaultBackupMetadata {
  return {
    key: 'manual-2026-11-28-a1b2c3.json',
    fileName: 'manual-2026-11-28-a1b2c3.json',
    kind: 'manual',
    schemaVersion: 6,
    createdAtIso: '2026-11-28T09:00:00.000Z',
    createdByAppVersion: '0.1.0-alpha.3',
    workspaceName: 'Willow Warrening',
    animalCount: 12,
    photoCount: 3,
    speciesCount: 2,
    byteSize: 4096,
    checksumSha256: 'deadbeef',
    source: 'opfs',
    compressed: false,
    ...overrides,
  };
}

function makeRollingBackup(overrides: Partial<RollingBackupMeta> = {}): RollingBackupMeta {
  return {
    key: 'rolling-1',
    savedAtIso: '2026-11-27T08:00:00.000Z',
    animalCount: 9,
    photoCount: 1,
    speciesCount: 1,
    byteSize: 2048,
    ...overrides,
  };
}

function makeBackupSyncStatus(overrides: Partial<BackupSyncStatus> = {}): BackupSyncStatus {
  return {
    supported: true,
    configured: true,
    folderName: 'BackupFolder',
    configuredAtIso: '2026-11-01T00:00:00.000Z',
    permissionState: 'prompt',
    lastPushAtIso: null,
    lastPushFileName: null,
    lastPushError: null,
    ...overrides,
  };
}

function zipFile(name = 'downloaded.zip'): File {
  return new File([new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3, 4])], name, {
    type: 'application/zip',
  });
}

function renderPanel(
  overrides: Partial<React.ComponentProps<typeof UnifiedBackupVaultPanel>> = {}
) {
  const handlers = {
    onSaveManualVaultBackup: vi.fn(async () => undefined),
    onRestoreOpfsBackup: vi.fn(async () => undefined),
    onDownloadOpfsBackup: vi.fn(async () => undefined),
    onDeleteOpfsBackup: vi.fn(async () => undefined),
    onRestoreRollingBackup: vi.fn(async () => undefined),
    onDeleteRollingBackup: vi.fn(async () => undefined),
    onOpenColdStoreModal: vi.fn(),
  };
  render(
    <UnifiedBackupVaultPanel
      opfsSupported
      opfsBackups={[]}
      rollingBackups={[]}
      coldBundlesCount={1}
      archivedAnimalsCount={1}
      {...handlers}
      {...overrides}
    />
  );
  return { ...handlers, ...overrides };
}

afterEach(() => {
  cleanup();
  imported.importBackup.mockReset();
  opfs.loadBackup.mockReset();
  vi.restoreAllMocks();
});

describe('UnifiedBackupVaultPanel paths', () => {
  it('reports older-version, damaged and generic OPFS restore failures without raw details', async () => {
    const onRestoreOpfsBackup = vi
      .fn()
      .mockRejectedValueOnce(new Error('This backup was written by an older version v4'))
      .mockRejectedValueOnce(new Error('vault-backup.json checksum mismatch'))
      .mockRejectedValueOnce(new Error('disk busy'));
    renderPanel({ opfsBackups: [makeVaultBackup()], onRestoreOpfsBackup });

    fireEvent.click(screen.getByRole('button', { name: /^Restore Manual Backup Copy from /i }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Restore' }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'it was written by an older version (schema v4)'
      )
    );

    fireEvent.click(screen.getByRole('button', { name: 'Confirm Restore' }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'the file is damaged and cannot be read'
      )
    );

    fireEvent.click(screen.getByRole('button', { name: 'Confirm Restore' }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Could not restore this Backup Copy. Try again, or pick another backup.'
      )
    );
    expect(onRestoreOpfsBackup).toHaveBeenCalledTimes(3);
  });

  it('reports a failed rolling restore and lets the keeper cancel the confirm and delete prompts', async () => {
    const onRestoreRollingBackup = vi.fn(async () => {
      throw new Error('idb read failed');
    });
    const onDeleteRollingBackup = vi.fn(async () => undefined);
    renderPanel({
      rollingBackups: [makeRollingBackup()],
      onRestoreRollingBackup,
      onDeleteRollingBackup,
    });

    fireEvent.click(screen.getByRole('button', { name: /^Restore Backup Copy \(Fallback\)/i }));
    expect(screen.getByText(/Restoring replaces all records/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Confirm Restore' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /^Restore Backup Copy \(Fallback\)/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Restore' }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Could not restore this local backup. Try again, or pick another backup.'
      )
    );
    expect(onRestoreRollingBackup).toHaveBeenCalledWith('rolling-1');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    fireEvent.click(screen.getByRole('button', { name: /Delete Backup Copy/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull();
    expect(onDeleteRollingBackup).not.toHaveBeenCalled();
  });

  it('opens an uploaded Backup Copy, shows it in the list, and handles cancel and confirmed delete', async () => {
    const existing = makeVaultBackup();
    const opened = makeVaultBackup({
      key: 'imported-1.zip',
      fileName: 'imported-1.zip',
      note: 'Imported copy',
    });
    imported.importBackup.mockResolvedValue(opened);
    opfs.loadBackup.mockResolvedValueOnce({
      meta: opened,
      migrated: { snapshot: makeEmptySnapshot({ settings: makeSettings({ workspaceName: 'Handoff Farm' }) }) },
    });
    const onDeleteOpfsBackup = vi.fn(async () => undefined);
    renderPanel({
      opfsBackups: [existing],
      onDeleteOpfsBackup,
      snapshot: makeEmptySnapshot({ settings: makeSettings({ workspaceName: 'Device Two Farm' }) }),
    });

    fireEvent.click(screen.getByRole('button', { name: 'Open Backup Copy from Device' }));
    const input = screen.getByLabelText('Downloaded Backup Copy file') as HTMLInputElement;
    const clickSpy = vi.spyOn(input, 'click').mockImplementation(() => undefined);
    fireEvent.click(screen.getByRole('button', { name: 'Open Backup Copy from Device' }));
    expect(clickSpy).toHaveBeenCalledTimes(1);

    fireEvent.change(input, { target: { files: [] } });
    expect(imported.importBackup).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { files: [zipFile('imported-1.zip')] } });
    await waitFor(() => expect(imported.importBackup).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByText(/Imported copy/)).toBeTruthy());
    await waitFor(() => expect(screen.getByRole('button', { name: 'Confirm Restore' })).toBeTruthy());
    expect(screen.getByRole('region', { name: 'Backup Copy check' }).textContent).toContain(
      'Handoff Farm'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Confirm Restore' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Delete backup imported-1.zip' }));
    expect(screen.getByRole('button', { name: 'Yes, delete' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Delete backup imported-1.zip' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(onDeleteOpfsBackup).toHaveBeenCalledWith('imported-1.zip');
    await waitFor(() => expect(screen.queryByText(/Imported copy/)).toBeNull());
  });

  it('keeps a single list row when an uploaded Backup Copy is already in the vault list', async () => {
    const existing = makeVaultBackup();
    imported.importBackup.mockResolvedValue(existing);
    opfs.loadBackup.mockResolvedValueOnce({
      meta: existing,
      migrated: { snapshot: makeEmptySnapshot() },
    });
    renderPanel({ opfsBackups: [existing], snapshot: makeEmptySnapshot() });

    fireEvent.change(screen.getByLabelText('Downloaded Backup Copy file'), {
      target: { files: [zipFile('same-key.zip')] },
    });
    await waitFor(() => expect(imported.importBackup).toHaveBeenCalled());
    expect(screen.getAllByText(/Local backup · v6 · 12 animals/)).toHaveLength(1);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Confirm Restore' })).toBeTruthy());
  });

  it('refuses an oversized file before reading it', async () => {
    renderPanel();
    const file = zipFile('huge.zip');
    Object.defineProperty(file, 'size', { value: MAX_ZIP_ARCHIVE_BYTES + 1 });

    fireEvent.change(screen.getByLabelText('Downloaded Backup Copy file'), {
      target: { files: [file] },
    });

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(/Nothing in your records was changed\./)
    );
    expect(imported.importBackup).not.toHaveBeenCalled();
  });

  it('sanitizes the original file name in an import error and falls back for a non-Error refusal', async () => {
    imported.importBackup
      .mockRejectedValueOnce(new Error('Could not read bad\\name.zip header'))
      .mockRejectedValueOnce('plain refusal');
    renderPanel();
    const input = screen.getByLabelText('Downloaded Backup Copy file');

    fireEvent.change(input, { target: { files: [zipFile('bad\\name.zip')] } });
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'Could not read badname.zip header Pick another Backup Copy, or try that file again.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toContain('bad\\name.zip');

    fireEvent.change(input, { target: { files: [zipFile('other.zip')] } });
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'Could not open this Backup Copy from this device. Nothing in your records were changed. Pick another Backup Copy, or try that file again.'
      )
    );
  });

  it('shows the full-field note hint at 120 characters', () => {
    renderPanel();
    const note = screen.getByLabelText('Optional Backup Copy note');
    fireEvent.change(note, { target: { value: 'x'.repeat(120) } });
    expect(screen.getByText('Field is full (120 characters max). Extra text is not added.')).toBeTruthy();
  });

  it('wires the re-authorize, sync-now, disconnect and connect backup-folder buttons', async () => {
    const onReauthorizeBackupSync = vi.fn(async () => undefined);
    const onSyncVaultToSyncNow = vi.fn(async () => undefined);
    const onDisconnectBackupSync = vi.fn(async () => undefined);
    const onConnectBackupSync = vi.fn(async () => undefined);
    renderPanel({
      opfsBackups: [makeVaultBackup()],
      backupSyncStatus: makeBackupSyncStatus({
        permissionState: 'prompt',
        lastPushFileName: 'manual.json',
        lastPushAtIso: '2026-11-28T09:00:00.000Z',
        lastPushError: 'was busy',
      }),
      onReauthorizeBackupSync,
      onSyncVaultToSyncNow,
      onDisconnectBackupSync,
      onConnectBackupSync,
    });

    expect(screen.getByText('Needs re-authorization')).toBeTruthy();
    expect(screen.getByText(/Last synced manual\.json/)).toBeTruthy();
    expect(screen.getByText(/was busy/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Re-authorize Folder' }));
    await waitFor(() => expect(onReauthorizeBackupSync).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: /Sync Backups Now/ }));
    await waitFor(() => expect(onSyncVaultToSyncNow).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    await waitFor(() => expect(onDisconnectBackupSync).toHaveBeenCalledTimes(1));

    cleanup();
    renderPanel({
      backupSyncStatus: makeBackupSyncStatus({ configured: false, permissionState: 'granted' }),
      onConnectBackupSync,
    });
    expect(screen.queryByText(/Last synced/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Connect Backup Folder' }));
    await waitFor(() => expect(onConnectBackupSync).toHaveBeenCalledTimes(1));
  });

  it('shows the granted permission state, prune warning and dismiss action', () => {
    const onDismissPruneWarning = vi.fn();
    renderPanel({
      backupSyncStatus: makeBackupSyncStatus({
        permissionState: 'granted',
        folderName: 'ReadyFolder',
        lastPushAtIso: null,
        lastPushFileName: null,
        lastPushError: null,
      }),
      pruneSyncWarning: {
        count: 2,
        lastFileName: 'old.json',
        kind: 'monthly',
        reason: 'permission_required',
        retained: true,
        timestampIso: '2026-11-28T09:00:00.000Z',
        message: 'Old local backups are waiting for the sync folder.',
      },
      onDismissPruneWarning,
    });

    expect(screen.getByText('Ready (auto-offload active)')).toBeTruthy();
    expect(screen.getByText(/Expiring Local Backups Retained Pending Sync/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss prune warning' }));
    expect(onDismissPruneWarning).toHaveBeenCalledTimes(1);
  });
});
