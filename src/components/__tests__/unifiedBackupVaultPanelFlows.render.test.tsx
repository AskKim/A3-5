// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Failure and sync paths of the Local Backups panel: a failed manual save, the three restore
 * refusal sentences, failed rolling restore, the open-downloaded-Backup-Copy checks, and the
 * sync-folder buttons (connect, reauthorize, sync now, disconnect) including their cleanup.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { zipSync, strToU8 } from 'fflate';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { VaultBackupMetadata } from '../../domain/backupVault';
import type { RollingBackupMeta } from '../../storage/storageProtection';
import {
  makeAnimal,
  makeBreeding,
  makeEmptySnapshot,
  makePhoto,
  makeSettings,
  makeShow,
  makeTask,
} from '../../domain/__tests__/testFixtures';

const imported = vi.hoisted(() => ({
  importDownloadedOpfsVaultBackupAction: vi.fn(),
}));
const opfs = vi.hoisted(() => ({
  loadBackup: vi.fn(),
}));

vi.mock('../../hooks/workspaceStore/importDownloadedBackupCopy', () => imported);

vi.mock('../../app/ports/opfsStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/opfsStorage')>();
  return { ...actual, loadOpfsVaultBackup: opfs.loadBackup };
});

import { UnifiedBackupVaultPanel } from '../UnifiedBackupVaultPanel';

function backup(overrides: Partial<VaultBackupMetadata> = {}): VaultBackupMetadata {
  return {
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
    ...overrides,
  };
}

function rolling(): RollingBackupMeta {
  return {
    key: 'rolling-1',
    savedAtIso: '2026-12-17T09:00:00.000Z',
    animalCount: 3,
    photoCount: 1,
    speciesCount: 1,
    byteSize: 2048,
  };
}

function makeHandlers() {
  return {
    onSaveManualVaultBackup: vi.fn(async () => undefined),
    onRestoreOpfsBackup: vi.fn(async () => undefined),
    onDownloadOpfsBackup: vi.fn(async () => undefined),
    onDeleteOpfsBackup: vi.fn(async () => undefined),
    onRestoreRollingBackup: vi.fn(async () => undefined),
    onDeleteRollingBackup: vi.fn(async () => undefined),
    onOpenColdStoreModal: vi.fn(),
    onConnectBackupSync: vi.fn(async () => undefined),
    onReauthorizeBackupSync: vi.fn(async () => undefined),
    onDisconnectBackupSync: vi.fn(async () => undefined),
    onSyncVaultToSyncNow: vi.fn(async () => undefined),
    onDismissPruneWarning: vi.fn(),
  };
}

function renderPanel(
  props: Partial<ComponentProps<typeof UnifiedBackupVaultPanel>> = {}
) {
  const handlers = makeHandlers();
  render(
    <UnifiedBackupVaultPanel
      opfsSupported
      opfsBackups={[backup()]}
      rollingBackups={[rolling()]}
      coldBundlesCount={0}
      archivedAnimalsCount={0}
      {...handlers}
      {...props}
    />
  );
  return handlers;
}

beforeEach(() => {
  imported.importDownloadedOpfsVaultBackupAction.mockReset();
  opfs.loadBackup.mockReset();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('UnifiedBackupVaultPanel save and restore failures', () => {
  it('reports a failed manual Backup Copy save', async () => {
    const handlers = renderPanel();
    handlers.onSaveManualVaultBackup.mockRejectedValueOnce(new Error('quota'));
    fireEvent.click(screen.getByRole('button', { name: /Save Local Backup Now/ }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'Could not save this Backup Copy. Try again.'
      )
    );
  });

  it('saves a manual Backup Copy with the typed note and clears it', async () => {
    const handlers = renderPanel();
    fireEvent.change(screen.getByLabelText('Optional Backup Copy note'), {
      target: { value: '  before show  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Local Backup Now/ }));
    await waitFor(() =>
      expect(handlers.onSaveManualVaultBackup).toHaveBeenCalledWith('before show')
    );
    expect((screen.getByLabelText('Optional Backup Copy note') as HTMLInputElement).value).toBe('');
  });

  it('names an older-version refusal when restoring an OPFS backup fails', async () => {
    const handlers = renderPanel();
    handlers.onRestoreOpfsBackup.mockRejectedValueOnce(
      new Error('written by an older version v3')
    );
    fireEvent.click(screen.getAllByRole('button', { name: /^Restore / })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Confirm Restore' })[0]);
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'it was written by an older version (schema v3)'
      )
    );
  });

  it('names a damaged-file refusal when restoring an OPFS backup fails', async () => {
    const handlers = renderPanel();
    handlers.onRestoreOpfsBackup.mockRejectedValueOnce(new Error('could not open zip archive'));
    fireEvent.click(screen.getAllByRole('button', { name: /^Restore / })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Confirm Restore' })[0]);
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'the file is damaged and cannot be read'
      )
    );
  });

  it('uses the plain refusal when restoring an OPFS backup fails for another reason', async () => {
    const handlers = renderPanel();
    handlers.onRestoreOpfsBackup.mockRejectedValueOnce(new Error('unknown'));
    fireEvent.click(screen.getAllByRole('button', { name: /^Restore / })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Confirm Restore' })[0]);
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'Could not restore this Backup Copy. Try again, or pick another backup.'
      )
    );
  });

  it('reports a failed rolling Backup Copy restore', async () => {
    const handlers = renderPanel();
    handlers.onRestoreRollingBackup.mockRejectedValueOnce(new Error('idb'));
    fireEvent.click(screen.getAllByRole('button', { name: /^Restore / })[1]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Confirm Restore' })[0]);
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'Could not restore this local backup. Try again, or pick another backup.'
      )
    );
  });
});

describe('UnifiedBackupVaultPanel downloaded Backup Copy file', () => {
  it('refuses a non-ZIP file chosen as a Backup Copy', async () => {
    const handlers = renderPanel();
    fireEvent.change(screen.getByLabelText('Downloaded Backup Copy file'), {
      target: { files: [new File(['nope'], 'backup.zip', { type: 'application/zip' })] },
    });
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('is not a valid Backup Copy .ZIP file')
    );
    expect(imported.importDownloadedOpfsVaultBackupAction).not.toHaveBeenCalled();
    expect(handlers.onRestoreOpfsBackup).not.toHaveBeenCalled();
  });

  it('opens a valid Backup Copy ZIP, checks its contents, and stages its restore confirmation', async () => {
    const opened = backup({ key: 'opened.json', fileName: 'opened.json' });
    imported.importDownloadedOpfsVaultBackupAction.mockResolvedValueOnce(opened);
    const checkSnapshot = makeEmptySnapshot({
      settings: makeSettings({ workspaceName: 'Handoff Farm' }),
      animals: [
        makeAnimal('a1', { status: 'Active', sex: 'Male' }),
        makeAnimal('a2', { status: 'Active', sex: 'Female' }),
        makeAnimal('a3', { status: 'Archived', archived: true }),
        makeAnimal('a4', { status: 'Archived', archived: true }),
      ],
      animalPhotos: [makePhoto('photo-1', 'a1', { storedBytes: 313, isPrimary: true })],
      breedings: [makeBreeding('b1', { sireId: 'a1', damId: 'a2' })],
      tasks: [makeTask({ id: 't1' })],
      shows: [makeShow('s1')],
    });
    opfs.loadBackup.mockResolvedValueOnce({
      meta: opened,
      migrated: { snapshot: checkSnapshot },
    });
    renderPanel({
      snapshot: makeEmptySnapshot({ settings: makeSettings({ workspaceName: 'Device Two Farm' }) }),
    });
    const bytes = zipSync({ 'pedigree-backup.json': strToU8('{}') });
    fireEvent.change(screen.getByLabelText('Downloaded Backup Copy file'), {
      target: {
        files: [new File([bytes.buffer as ArrayBuffer], 'opened.zip', { type: 'application/zip' })],
      },
    });
    await waitFor(() =>
      expect(imported.importDownloadedOpfsVaultBackupAction).toHaveBeenCalledTimes(1)
    );
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Confirm Restore' }).length).toBeGreaterThan(0));
    const check = screen.getByRole('region', { name: 'Backup Copy check' });
    expect(check.textContent).toContain('Backup Copy check: opened.json');
    expect(check.textContent).toContain('Handoff Farm');
    expect(check.textContent).toContain('4 (2 active / 2 archived)');
    expect(check.textContent).toContain('1 · 313 B');
    expect(check.textContent).toContain('1 / 1');
    expect(check.textContent).toContain('Shows1');
    expect(check.textContent).toContain('Duplicate tattoos: 0');
    expect(check.textContent).toContain('Parent sex mismatch: 0');
    expect(check.textContent).toContain('Health issues: 0');
    expect(check.textContent).toContain(
      'Current workspace (0 animals: 0 active, 0 archived) → Incoming (4 animals: 2 active, 2 archived, 4 more animals).'
    );
    expect(
      screen.getByText(/Restoring replaces all records on this device with the backup\. It does not merge\./)
    ).toBeTruthy();
  });

  it('says when an opened Backup Copy cannot be read and keeps Confirm Restore out of reach', async () => {
    const opened = backup({ key: 'unreadable.json', fileName: 'unreadable.json' });
    imported.importDownloadedOpfsVaultBackupAction.mockResolvedValueOnce(opened);
    opfs.loadBackup.mockResolvedValueOnce(null);
    renderPanel({ snapshot: makeEmptySnapshot() });
    const bytes = zipSync({ 'pedigree-backup.json': strToU8('{}') });
    fireEvent.change(screen.getByLabelText('Downloaded Backup Copy file'), {
      target: {
        files: [new File([bytes.buffer as ArrayBuffer], 'unreadable.zip', { type: 'application/zip' })],
      },
    });
    await waitFor(() =>
      expect(imported.importDownloadedOpfsVaultBackupAction).toHaveBeenCalledTimes(1)
    );
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not read this Backup Copy.');
    expect(alert.textContent).toContain('Confirm Restore is not available.');
    expect(screen.queryByRole('button', { name: 'Confirm Restore' })).toBeNull();
    expect(screen.getByText(/Restoring replaces all records on this device/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
  });

  it('reports an open failure with the file name sanitized', async () => {
    imported.importDownloadedOpfsVaultBackupAction.mockRejectedValueOnce(
      new Error('bad file C:\\tmp\\x.zip')
    );
    renderPanel();
    const bytes = zipSync({ 'a.txt': strToU8('x') });
    fireEvent.change(screen.getByLabelText('Downloaded Backup Copy file'), {
      target: {
        files: [new File([bytes.buffer as ArrayBuffer], 'C:\\tmp\\x.zip', { type: 'application/zip' })],
      },
    });
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.getByRole('alert').textContent).not.toContain('C:\\');
    expect(screen.getByRole('alert').textContent).toContain('Pick another Backup Copy');
  });
});

describe('UnifiedBackupVaultPanel sync-folder controls', () => {
  it('connects a backup folder when sync is supported but not configured', async () => {
    const handlers = renderPanel({
      backupSyncStatus: {
        supported: true,
        configured: false,
        folderName: '',
        permissionState: 'prompt',
      } as never,
    });
    fireEvent.click(screen.getByRole('button', { name: /Connect Backup Folder/ }));
    await waitFor(() => expect(handlers.onConnectBackupSync).toHaveBeenCalledTimes(1));
  });

  it('re-authorizes, syncs now and disconnects a connected folder', async () => {
    const handlers = renderPanel({
      backupSyncStatus: {
        supported: true,
        configured: true,
        folderName: 'Backup Folder',
        permissionState: 'prompt',
      } as never,
    });
    fireEvent.click(screen.getByRole('button', { name: /Re-authorize Folder/ }));
    await waitFor(() => expect(handlers.onReauthorizeBackupSync).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: /Sync Backups Now/ }));
    await waitFor(() => expect(handlers.onSyncVaultToSyncNow).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: /^Disconnect$/ }));
    await waitFor(() => expect(handlers.onDisconnectBackupSync).toHaveBeenCalledTimes(1));
  });

  it('shows and dismisses a retained prune/sync warning', () => {
    const handlers = renderPanel({
      pruneSyncWarning: { retained: true, message: 'Two backups wait for a sync copy.' } as never,
    });
    expect(screen.getByText(/Expiring Local Backups Retained Pending Sync/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss prune warning' }));
    expect(handlers.onDismissPruneWarning).toHaveBeenCalledTimes(1);
  });

  it('downloads and confirms deletion of an OPFS Backup Copy', async () => {
    const handlers = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Download manual-1.json' }));
    await waitFor(() => expect(handlers.onDownloadOpfsBackup).toHaveBeenCalledWith('manual-1.json'));
    fireEvent.click(screen.getByRole('button', { name: 'Delete backup manual-1.json' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(handlers.onDeleteOpfsBackup).toHaveBeenCalledWith('manual-1.json'));
  });
});
