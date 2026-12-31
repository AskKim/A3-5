// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Tier A render coverage: the recovery modals and the animal editor. These are the screens
 * where a rendering regression is indistinguishable from data loss, so each test drives a
 * user-visible control and asserts the callback contract or the surfaced error.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ColdStoreIndexEntry, VaultBackupMetadata } from '../../domain/backupVault';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';

import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { exportWorkspaceBackupJson } from '../../domain/syncAndExports';
import { BACKUP_UNSEALED_WARNING } from '../../domain/backupIntegrity';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { RollingBackupMeta } from '../../storage/storageProtection';
import { ColdStoreModal } from '../ColdStoreModal';
import { UnifiedBackupVaultPanel } from '../UnifiedBackupVaultPanel';
import { WipedStorageRecoveryModal } from '../WipedStorageRecoveryModal';
import { AnimalEditorModal } from '../AnimalEditorModal';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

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

function makeColdStoreEntry(overrides: Partial<ColdStoreIndexEntry> = {}): ColdStoreIndexEntry {
  return {
    coldKey: 'archive-1',
    fileName: 'herd-2026-11-20.cold.zip',
    createdAtIso: '2026-11-20T10:00:00.000Z',
    schemaVersion: 6,
    byteSize: 8192,
    checksumSha256: 'cafebabe',
    speciesSummary: ['Rabbit'],
    animalCount: 2,
    photoCount: 4,
    careLogCount: 6,
    animals: [
      {
        id: 'archived-1',
        name: 'Clover',
        tattoo: 'CLV1',
        species: 'Rabbit',
        breed: 'New Zealand',
        variety: 'Red',
        sex: 'Female',
        status: 'Sold',
        birthDateIso: '2025-02-01',
        buyerName: 'Meadow Farm',
        hasPedigreeStubInDb: true,
      },
    ],
    ...overrides,
  };
}

describe('WipedStorageRecoveryModal', () => {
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
  const baseProps = {
    onRestoreLatestOpfs: vi.fn(async () => undefined),
    onImportJsonReplace: vi.fn(async () => undefined),
    onImportArchiveReplace: vi.fn(async () => undefined),
    onImportSqlite: vi.fn(async () => undefined),
    onReloadSampleData: vi.fn(async () => undefined),
    onStartOverEmpty: vi.fn(async () => undefined),
  };

  it('renders nothing without an eviction context', () => {
    render(<WipedStorageRecoveryModal context={null} {...baseProps} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('offers the surviving OPFS backup with its record count and restores it', async () => {
    const onRestoreLatestOpfs = vi.fn(async () => undefined);
    render(
      <WipedStorageRecoveryModal
        context={{
          detected: true,
          reason: 'opfs_backups',
          sentinel: {
            workspaceName: 'Willow Warrening',
            animalCount: 12,
            nonTestingCount: 12,
            lastSeenIso: '2026-11-27T00:00:00.000Z',
          },
          latestOpfsBackup: makeVaultBackup(),
          opfsBackupsCount: 1,
          opfsColdCount: 0,
          rollingBackupsCount: 0,
        }}
        {...baseProps}
        onRestoreLatestOpfs={onRestoreLatestOpfs}
      />
    );

    expect(screen.getByText(/Browser Storage Cleared/i)).toBeTruthy();
    expect(screen.getByText(/12 prior records/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Restore Latest Local Backup \(12 animals\)/i }));
    await waitFor(() => expect(onRestoreLatestOpfs).toHaveBeenCalledTimes(1));
  });

  it('does not claim the herd was cleared or count records when only the old marker survived', () => {
    // The prior-use marker lives in localStorage and outlives cleared site data. With the database
    // empty and no backup to restore, it cannot support a claim of prior use or a record count. The
    // card says plainly that the herd could not be found and keeps the upload and start doors.
    render(
      <WipedStorageRecoveryModal
        context={{
          detected: true,
          reason: 'sentinel',
          sentinel: {
            workspaceName: 'Willow Warrening',
            animalCount: 20000,
            nonTestingCount: 20000,
            lastSeenIso: '2026-11-27T00:00:00.000Z',
          },
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 0,
          rollingBackupsCount: 0,
        }}
        {...baseProps}
      />
    );

    expect(screen.getByText(/could not find your herd/i)).toBeTruthy();
    expect(screen.queryByText(/Browser Storage Cleared/i)).toBeNull();
    expect(screen.queryByText(/prior use/i)).toBeNull();
    expect(screen.queryByText(/prior records/i)).toBeNull();
    expect(screen.queryByText(/Willow Warrening/)).toBeNull();
    expect(screen.queryByText(/20000/)).toBeNull();
    expect(screen.getByRole('button', { name: /Restore from backup file/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Start Over with an Empty App/i })).toBeTruthy();
  });

  it('surfaces a restore failure as an alert instead of silently closing', async () => {
    const onRestoreLatestOpfs = vi.fn(async () => {
      throw new Error('Checksum mismatch on vault envelope');
    });
    render(
      <WipedStorageRecoveryModal
        context={{
          detected: true,
          reason: 'opfs_backups',
          sentinel: null,
          latestOpfsBackup: makeVaultBackup(),
          opfsBackupsCount: 1,
          opfsColdCount: 0,
          rollingBackupsCount: 0,
        }}
        {...baseProps}
        onRestoreLatestOpfs={onRestoreLatestOpfs}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Restore Latest Local Backup/i }));
    // T7: our sentence, never the thrown text.
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'The latest local backup could not be restored.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toContain('Checksum mismatch');
  });

  it('requires an explicit confirmation before reloading the sample herds', async () => {
    const onReloadSampleData = vi.fn(async () => undefined);
    render(
      <WipedStorageRecoveryModal
        context={{
          detected: true,
          reason: 'sentinel',
          sentinel: null,
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 0,
          rollingBackupsCount: 0,
        }}
        {...baseProps}
        onReloadSampleData={onReloadSampleData}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Reload Sample Data/i }));
    expect(onReloadSampleData).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Confirm Reload Sample Data/i }));
    await waitFor(() => expect(onReloadSampleData).toHaveBeenCalledTimes(1));
  });

  it('says what the reload is rebuilding while it runs', async () => {
    let release: () => void = () => undefined;
    const onReloadSampleData = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        })
    );
    render(
      <WipedStorageRecoveryModal
        context={{
          detected: true,
          reason: 'sentinel',
          sentinel: null,
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 0,
          rollingBackupsCount: 0,
        }}
        {...baseProps}
        onReloadSampleData={onReloadSampleData}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Reload Sample Data/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Reload Sample Data/i }));

    expect(screen.getByRole('button', { name: /Initializing/ })).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(
        /Rebuilding the local database and loading the sample herds\. This can take a few seconds on a phone/
      )
    );
    release();
    await waitFor(() => expect(onReloadSampleData).toHaveBeenCalledTimes(1));
  });

  it('offers an empty-workspace reset as its own plainly named action', async () => {
    const onStartOverEmpty = vi.fn(async () => undefined);
    render(
      <WipedStorageRecoveryModal
        context={{
          detected: true,
          reason: 'sentinel',
          sentinel: null,
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 0,
          rollingBackupsCount: 0,
        }}
        {...baseProps}
        onStartOverEmpty={onStartOverEmpty}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Start Over with an Empty App/i }));
    expect(onStartOverEmpty).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Confirm Start Over Empty/i }));
    await waitFor(() => expect(onStartOverEmpty).toHaveBeenCalledTimes(1));
  });

  it('offers rolling IndexedDB snapshots and restores the chosen key', async () => {
    const onRestoreRollingBackup = vi.fn(async () => undefined);
    render(
      <WipedStorageRecoveryModal
        context={{
          detected: true,
          reason: 'rolling_backups',
          sentinel: null,
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 0,
          rollingBackupsCount: 1,
        }}
        rollingBackups={[makeRollingBackup({ animalCount: 9 })]}
        onRestoreRollingBackup={onRestoreRollingBackup}
        {...baseProps}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Restore Backup Copy/i }));
    await waitFor(() => expect(onRestoreRollingBackup).toHaveBeenCalledWith('rolling-1'));
  });

  it('names the saved data that could not be opened safely and hides the raw error', () => {
    render(
      <WipedStorageRecoveryModal
        context={{
          detected: true,
          reason: 'corrupted_sqlite',
          corruptionError: 'integrity check failed',
          sentinel: null,
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 0,
          rollingBackupsCount: 0,
        }}
        {...baseProps}
      />
    );

    expect(
      screen.getByText('Saved Data Could Not Be Opened Safely — Choose a Recovery Option')
    ).toBeTruthy();
    expect(screen.getByText(/The saved data could not be opened safely\. Your stored backups were kept/)).toBeTruthy();
    expect(screen.queryByText(/integrity check failed/)).toBeNull();
  });

  it('restores an archived herd bundle, and reports a failed restore', async () => {
    const onRestoreColdBundle = vi.fn(async () => {
      throw new Error('Archive checksum failed');
    });
    render(
      <WipedStorageRecoveryModal
        context={{
          detected: true,
          reason: 'sentinel',
          sentinel: null,
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 1,
          rollingBackupsCount: 0,
        }}
        coldStoreBundles={[makeColdStoreEntry()]}
        onRestoreColdBundle={onRestoreColdBundle}
        {...baseProps}
      />
    );

    expect(screen.getByText(/Found offloaded animals in 1 saved file/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Restore offloaded animals \(Rabbit/ }));

    await waitFor(() => expect(onRestoreColdBundle).toHaveBeenCalledWith('archive-1'));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'Those offloaded animals could not be restored.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toContain('Archive checksum failed');
  });

  it('imports a chosen JSON backup file', async () => {
    const onImportJsonReplace = vi.fn(async () => undefined);
    render(
      <WipedStorageRecoveryModal
        context={{
          detected: true,
          reason: 'sentinel',
          sentinel: null,
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 0,
          rollingBackupsCount: 0,
        }}
        {...baseProps}
        onImportJsonReplace={onImportJsonReplace}
      />
    );

    const file = new File(['{"speciesProfiles":[]}'], 'backup.json', {
      type: 'application/json',
    });
    fireEvent.change(screen.getByLabelText('Choose a backup file to recover from'), {
      target: { files: [file] },
    });

    await waitFor(() =>
      expect(screen.getByText(BACKUP_UNSEALED_WARNING)).toBeTruthy()
    );
    fireEvent.click(screen.getByRole('button', { name: /Restore from backup file/i }));
    await waitFor(() =>
      expect(onImportJsonReplace).toHaveBeenCalledWith('{"speciesProfiles":[]}')
    );
  });

  it('shows the older-backup warning in the dialog before the restore button is pressed', async () => {
    const onImportJsonReplace = vi.fn(async () => undefined);
    render(
      <WipedStorageRecoveryModal
        context={{
          detected: true,
          reason: 'sentinel',
          sentinel: null,
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 0,
          rollingBackupsCount: 0,
        }}
        {...baseProps}
        onImportJsonReplace={onImportJsonReplace}
      />
    );

    const file = new File([olderBackupText], 'older-backup.json', {
      type: 'application/json',
    });
    fireEvent.change(screen.getByLabelText('Choose a backup file to recover from'), {
      target: { files: [file] },
    });

    await waitFor(() => expect(screen.getByText(BACKUP_UNSEALED_WARNING)).toBeTruthy());
    expect(onImportJsonReplace).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Restore from backup file/i }));
    await waitFor(() => expect(onImportJsonReplace).toHaveBeenCalledWith(olderBackupText));
  });

  it('shows no warning for a sealed backup file', async () => {
    const onImportJsonReplace = vi.fn(async () => undefined);
    render(
      <WipedStorageRecoveryModal
        context={{
          detected: true,
          reason: 'sentinel',
          sentinel: null,
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 0,
          rollingBackupsCount: 0,
        }}
        {...baseProps}
        onImportJsonReplace={onImportJsonReplace}
      />
    );

    const file = new File([sealedBackupText], 'sealed-backup.json', {
      type: 'application/json',
    });
    fireEvent.change(screen.getByLabelText('Choose a backup file to recover from'), {
      target: { files: [file] },
    });

    await waitFor(() => expect(onImportJsonReplace).toHaveBeenCalledWith(sealedBackupText));
    expect(screen.queryByText(BACKUP_UNSEALED_WARNING)).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('refuses a file it cannot import and names the kinds it takes', async () => {
    render(
      <WipedStorageRecoveryModal
        context={{
          detected: true,
          reason: 'sentinel',
          sentinel: null,
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 0,
          rollingBackupsCount: 0,
        }}
        {...baseProps}
      />
    );

    const file = new File(['notes'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(screen.getByLabelText('Choose a backup file to recover from'), {
      target: { files: [file] },
    });

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'Please choose a .JSON, .ZIP, or .SQLITE backup file.'
      )
    );
  });

  it('refuses a wrong-type recovery file before import and sanitizes its name', async () => {
    const onImportJsonReplace = vi.fn(async () => undefined);
    render(
      <WipedStorageRecoveryModal
        context={{
          detected: true,
          reason: 'sentinel',
          sentinel: null,
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 0,
          rollingBackupsCount: 0,
        }}
        {...baseProps}
        onImportJsonReplace={onImportJsonReplace}
      />
    );

    const file = new File(['<html>'], 'C:\\temp/bad\u0007.json', { type: 'application/json' });
    fireEvent.change(screen.getByLabelText('Choose a backup file to recover from'), {
      target: { files: [file] },
    });

    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('C:tempbad.json'));
    expect(screen.getByRole('alert').textContent).not.toContain('C:\\');
    expect(screen.getByRole('alert').textContent).toMatch(/could not be read as a backup/i);
    expect(onImportJsonReplace).not.toHaveBeenCalled();
  });

  it('keeps the reset offer on screen when an empty restart fails', async () => {
    const onStartOverEmpty = vi.fn(async () => {
      throw new Error('Could not clear the prior-use flag');
    });
    render(
      <WipedStorageRecoveryModal
        context={{
          detected: true,
          reason: 'sentinel',
          sentinel: null,
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 0,
          rollingBackupsCount: 0,
        }}
        {...baseProps}
        onStartOverEmpty={onStartOverEmpty}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Start Over with an Empty App/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Start Over Empty/i }));

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'The workspace could not be rebuilt.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toContain('prior-use flag');
    expect(screen.getByRole('button', { name: /Confirm Start Over Empty/i })).toBeTruthy();
  });
});

describe('ColdStoreModal', () => {
  const handlers = {
    onToggleAutoOffload: vi.fn(),
    onRestoreArchive: vi.fn(async () => undefined),
    onDownloadArchive: vi.fn(async () => undefined),
    onDeleteArchive: vi.fn(async () => undefined),
    onClose: vi.fn(),
  };

  it('explains when cold store entries are unavailable in this browser', () => {
    render(
      <ColdStoreModal
        isOpen
        opfsSupported={false}
        coldBundles={[]}
        autoOffloadEnabled={false}
        {...handlers}
      />
    );
    expect(screen.getByText(/This browser cannot store offloaded animals/i)).toBeTruthy();
    expect((screen.getByRole('checkbox') as HTMLInputElement).disabled).toBe(true);
  });

  it('filters archives by animal name and by species', () => {
    render(
      <ColdStoreModal
        isOpen
        opfsSupported
        coldBundles={[
          makeColdStoreEntry(),
          makeColdStoreEntry({
            coldKey: 'archive-2',
            fileName: 'goats.cold.zip',
            speciesSummary: ['Goat'],
            animals: [
              {
                id: 'archived-2',
                name: 'Bramble',
                tattoo: 'BR2',
                species: 'Goat',
                breed: 'Nubian',
                variety: 'Black',
                sex: 'Male',
                status: 'Deceased',
                birthDateIso: '2024-03-01',
                hasPedigreeStubInDb: false,
              },
            ],
          }),
        ]}
        autoOffloadEnabled
        {...handlers}
      />
    );

    fireEvent.change(screen.getByLabelText(/Search offloaded animals/i), {
      target: { value: 'bramble' },
    });
    expect(screen.queryByText(/Clover/)).toBeNull();
    expect(screen.getByText(/Bramble/)).toBeTruthy();
  });

  it('explains the filtered empty state and resets the search and species filter', () => {
    render(
      <ColdStoreModal
        isOpen
        opfsSupported
        coldBundles={[
          makeColdStoreEntry(),
          makeColdStoreEntry({
            coldKey: 'archive-2',
            fileName: 'goats.cold.zip',
            speciesSummary: ['Goat'],
            animals: [
              {
                id: 'archived-2',
                name: 'Bramble',
                tattoo: 'BR2',
                species: 'Goat',
                breed: 'Nubian',
                variety: 'Black',
                sex: 'Male',
                status: 'Deceased',
                birthDateIso: '2024-03-01',
                hasPedigreeStubInDb: false,
              },
            ],
          }),
        ]}
        autoOffloadEnabled={false}
        {...handlers}
      />
    );
    const search = screen.getByLabelText(/Search offloaded animals/i) as HTMLInputElement;
    const speciesSelect = screen.getByLabelText(
      /Filter offloaded animals by species/i
    ) as HTMLSelectElement;

    fireEvent.change(search, { target: { value: 'zzz' } });
    fireEvent.change(speciesSelect, { target: { value: 'Goat' } });
    expect(
      screen.getByText(
        'No offloaded animals match your current filter. Clear the search or set the species filter to All Species to see them again.'
      )
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reset Offloaded Filter' }));

    expect(search.value).toBe('');
    expect(speciesSelect.value).toBe('all');
    expect(screen.getByText(/Clover/)).toBeTruthy();
    expect(screen.getByText(/Bramble/)).toBeTruthy();
  });

  it('gates deletion behind a confirm button', async () => {
    render(
      <ColdStoreModal
        isOpen
        opfsSupported
        coldBundles={[makeColdStoreEntry()]}
        autoOffloadEnabled={false}
        {...handlers}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Delete offloaded animals/i }));
    expect(handlers.onDeleteArchive).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toContain('This cannot be undone.');
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(handlers.onDeleteArchive).toHaveBeenCalledWith('archive-1'));
  });

  it('reports a failed restore without raw detail', async () => {
    const onRestoreArchive = vi.fn(async () => {
      throw new Error('Archive checksum failed');
    });
    render(
      <ColdStoreModal
        isOpen
        opfsSupported
        coldBundles={[makeColdStoreEntry()]}
        autoOffloadEnabled={false}
        {...handlers}
        onRestoreArchive={onRestoreArchive}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Restore to Active/i }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Could not restore the archived herd. Check device storage, then try again.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toContain('Archive checksum failed');
  });

  it('restores to active status and requests the bundle be removed after restore', async () => {
    render(
      <ColdStoreModal
        isOpen
        opfsSupported
        coldBundles={[makeColdStoreEntry()]}
        autoOffloadEnabled={false}
        {...handlers}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Restore to Active/i }));
    await waitFor(() =>
      expect(handlers.onRestoreArchive).toHaveBeenCalledWith('archive-1', {
        restoreToActiveStatus: true,
        deleteColdBundleAfterRestore: true,
      })
    );
  });
});

describe('UnifiedBackupVaultPanel', () => {
  const handlers = {
    onSaveManualVaultBackup: vi.fn(async () => undefined),
    onRestoreOpfsBackup: vi.fn(async () => undefined),
    onDownloadOpfsBackup: vi.fn(async () => undefined),
    onDeleteOpfsBackup: vi.fn(async () => undefined),
    onRestoreRollingBackup: vi.fn(async () => undefined),
    onDeleteRollingBackup: vi.fn(async () => undefined),
    onOpenColdStoreModal: vi.fn(),
  };

  function renderPanel(overrides: Partial<React.ComponentProps<typeof UnifiedBackupVaultPanel>> = {}) {
    return render(
      <UnifiedBackupVaultPanel
        opfsSupported
        opfsBackups={[]}
        rollingBackups={[]}
        coldBundlesCount={0}
        archivedAnimalsCount={0}
        {...handlers}
        {...overrides}
      />
    );
  }

  it('shows the empty state when no snapshot tiers exist', () => {
    renderPanel();
    expect(screen.getByText(/No local backups saved yet/i)).toBeTruthy();
    expect(
      screen.getByLabelText('Downloaded Backup Copy file').getAttribute('accept')
    ).toBe('.zip,application/zip');
  });

  it('refuses a wrong-type Backup Copy file before import and sanitizes its name', async () => {
    renderPanel();
    const file = new File(['not a zip'], 'C:\\temp/bad\u0007.zip', { type: 'application/zip' });
    fireEvent.change(screen.getByLabelText('Downloaded Backup Copy file'), {
      target: { files: [file] },
    });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('C:tempbad.zip');
    expect(alert.textContent).not.toContain('C:\\');
    expect(alert.textContent).toMatch(/not a valid Backup Copy \.ZIP file/i);
  });

  it('saves a manual snapshot with the entered note', async () => {
    const onSaveManualVaultBackup = vi.fn(async () => undefined);
    renderPanel({ onSaveManualVaultBackup });

    fireEvent.change(screen.getByLabelText(/Optional Backup Copy note/i), {
      target: { value: 'Pre-show weekend check' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Local Backup Now/i }));
    await waitFor(() =>
      expect(onSaveManualVaultBackup).toHaveBeenCalledWith('Pre-show weekend check')
    );
  });

  it('surfaces a failed manual save instead of claiming success', async () => {
    const onSaveManualVaultBackup = vi.fn(async () => {
      throw new Error('QuotaExceededError while writing vault snapshot');
    });
    renderPanel({ onSaveManualVaultBackup });

    fireEvent.click(screen.getByRole('button', { name: /Save Local Backup Now/i }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Could not save this Backup Copy. Try again.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toContain('QuotaExceededError');
  });

  it('confirms before restoring an OPFS snapshot', async () => {
    const onRestoreOpfsBackup = vi.fn(async () => undefined);
    renderPanel({ opfsBackups: [makeVaultBackup()], onRestoreOpfsBackup });

    fireEvent.click(screen.getByRole('button', { name: /^Restore Manual Backup Copy from /i }));
    expect(onRestoreOpfsBackup).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Confirm Restore/i }));
    await waitFor(() => expect(onRestoreOpfsBackup).toHaveBeenCalledWith(makeVaultBackup().key));
  });

  it('confirms before deleting a rolling snapshot', async () => {
    const onDeleteRollingBackup = vi.fn(async () => undefined);
    renderPanel({ rollingBackups: [makeRollingBackup()], onDeleteRollingBackup });

    fireEvent.click(screen.getByRole('button', { name: /Delete Backup Copy/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(onDeleteRollingBackup).toHaveBeenCalledWith('rolling-1'));
  });

  it('keeps the label placeholder short and keeps every Backup Copy date whole on a phone', () => {
    const vault = makeVaultBackup();
    const rolling = makeRollingBackup();
    const { container } = renderPanel({ opfsBackups: [vault], rollingBackups: [rolling] });

    expect(screen.getByLabelText(/Optional Backup Copy note/i).getAttribute('placeholder')).toBe(
      'Backup Copy label (optional)'
    );
    const dateSpans = Array.from(container.querySelectorAll('span.tabular-nums'));
    expect(dateSpans).toHaveLength(2);
    expect(dateSpans.map((span) => span.textContent)).toEqual([
      new Date(vault.createdAtIso).toLocaleString('en-US'),
      new Date(rolling.savedAtIso).toLocaleString('en-US'),
    ]);
    for (const span of dateSpans) {
      expect(span.className).toContain('shrink-0');
      expect(span.className).toContain('sm:font-mono');
      expect(span.className).not.toContain(' font-mono');
    }
  });
});

describe('AnimalEditorModal', () => {
  function renderEditor(overrides: Partial<React.ComponentProps<typeof AnimalEditorModal>> = {}) {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const speciesProfile = snapshot.speciesProfiles[0];
    const speciesAnimals = snapshot.animals.filter((a) => a.species === speciesProfile.name);
    return render(
      <AnimalEditorModal
        initialAnimal={speciesAnimals[0]}
        speciesProfile={speciesProfile}
        speciesAnimals={speciesAnimals}
        speciesCages={snapshot.cages.filter((c) => c.species === speciesProfile.name)}
        preferredUnit="kg"
        defaultBreederName="Willow Warrening"
        defaultOwnerName="Willow Warrening"
        onSave={vi.fn()}
        onClose={vi.fn()}
        {...overrides}
      />
    );
  }

  it('opens in edit mode for the selected animal', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const animal = snapshot.animals[0];
    renderEditor({ initialAnimal: animal });

    expect(screen.getByRole('dialog', { name: `Edit ${animal.name}` })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: `Save ${animal.species}` })
    ).toBeTruthy();
  });

  it('submits the prefilled animal instead of discarding the edit', async () => {
    const onSave = vi.fn(async (_draft: AnimalSaveDraft) => undefined);
    const snapshot = buildFullPredefinedSampleSnapshot();
    const animal = snapshot.animals[0];
    renderEditor({ initialAnimal: animal, onSave });

    fireEvent.click(
      screen.getByRole('button', { name: `Save ${animal.species}` })
    );
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].id).toBe(animal.id);
  });

});
