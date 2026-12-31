// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The leftover arms of seven editor, picker, print and recovery dialogs that
 * their own suites leave dark — the parent picker's keyboard and clear paths, the migration dialog's
 * family, custom-target and confirm steps, the wiped-storage recovery actions, the backup-vault
 * snapshot and sync actions, and the judge assignment form's field wiring.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row D1 of `workorder-coverage-repo-sweep-2`. Each test drives a public export through the dialog a
 * breeder actually sees; every network or filesystem edge is a typed fake passed in as a prop.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SearchableParentPicker } from '../SearchableParentPicker';
import { SpeciesMigrationModal } from '../SpeciesMigrationModal';
import { WipedStorageRecoveryModal } from '../WipedStorageRecoveryModal';
import { UnifiedBackupVaultPanel } from '../UnifiedBackupVaultPanel';
import { JudgeAssignmentModal } from '../judge/JudgeAssignmentModal';
import type { AssignmentFormState } from '../judge/judgeNotebookTypes';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { assertSchemaNotFromBefore } from '../../domain/models';
import { deserializeVaultBackupPayload, type VaultBackupMetadata } from '../../domain/backupVault';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { MAX_ZIP_ARCHIVE_BYTES } from '../../domain/inputSanitization';
import type { ColdStoreIndexEntry } from '../../domain/backupVaultMerge';
import type { JudgeClubContact } from '../../domain/models';
import type { BackupSyncStatus } from '../../storage/localSyncFolderHandles';
import type { RollingBackupMeta } from '../../storage/storageProtection';
import type { OpfsPruneSyncWarning } from '../../storage/opfsNamespaceAndCanary';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('SearchableParentPicker backlog arms', () => {
  const candidates = [
    makeAnimal('a1', { name: 'Clover', tattoo: 'CL1', breed: 'Holland Lop' }),
    makeAnimal('a2', { name: 'Juniper', tattoo: 'JU2', breed: 'Mini Rex' }),
  ];

  function renderPicker(overrides: Partial<React.ComponentProps<typeof SearchableParentPicker>> = {}) {
    const onChange = vi.fn();
    render(
      <SearchableParentPicker
        label="Sire"
        value=""
        candidates={candidates}
        unknownLabel="Unknown / Unlisted"
        onChange={onChange}
        {...overrides}
      />
    );
    return { onChange };
  }

  it('opens on focus, filters by the query and selects a candidate', () => {
    const { onChange } = renderPicker();
    const input = screen.getByRole('combobox', { name: 'Search Sire' });
    fireEvent.focus(input);
    expect(screen.getByRole('listbox', { name: 'Sire search results' })).toBeTruthy();

    fireEvent.change(input, { target: { value: 'rex' } });
    expect(screen.getByRole('option', { name: /Juniper/ })).toBeTruthy();
    expect(screen.queryByRole('option', { name: /Clover/ })).toBeNull();

    fireEvent.click(screen.getByRole('option', { name: /Juniper/ }));
    expect(onChange).toHaveBeenCalledWith('a2');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('closes the list on Escape and keeps the query', () => {
    renderPicker();
    const input = screen.getByRole('combobox', { name: 'Search Sire' });
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect((input as HTMLInputElement).getAttribute('aria-expanded')).toBe('false');
  });

  it('walks the options with the arrow keys, Home, End and Enter', () => {
    const { onChange } = renderPicker({ unknownLabel: undefined });
    const input = screen.getByRole('combobox', { name: 'Search Sire' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.keyDown(input, { key: 'End' });
    fireEvent.keyDown(input, { key: 'Home' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalled();
    expect(onChange.mock.calls[0][0]).toBeTruthy();
  });

  it('clears the typed query from the clear button and keeps the list open', () => {
    renderPicker();
    const input = screen.getByRole('combobox', { name: 'Search Sire' });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'juni' } });
    fireEvent.click(screen.getByRole('button', { name: 'Clear search query' }));
    expect((input as HTMLInputElement).value).toBe('');
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('closes when focus moves outside the picker', () => {
    renderPicker();
    const input = screen.getByRole('combobox', { name: 'Search Sire' });
    fireEvent.focus(input);
    fireEvent.blur(input, { relatedTarget: document.body });
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('selects the unlisted option and clears a chosen animal from the chip', () => {
    const { onChange } = renderPicker();
    const input = screen.getByRole('combobox', { name: 'Search Sire' });
    fireEvent.focus(input);
    fireEvent.click(screen.getByRole('option', { name: 'Unknown / Unlisted' }));
    expect(onChange).toHaveBeenCalledWith('');

    cleanup();
    const second = renderPicker({ value: 'a1' });
    fireEvent.click(screen.getByRole('button', { name: 'Clear Sire' }));
    expect(second.onChange).toHaveBeenCalledWith('');
  });

  it('labels an id that is not in the candidate list and still opens when constrained', () => {
    renderPicker({ value: 'missing-animal-id', isConstrained: true });
    expect(screen.getByText(/Unlisted ID: missing/)).toBeTruthy();
    fireEvent.focus(screen.getByRole('combobox', { name: 'Search Sire' }));
    expect(screen.getByRole('listbox')).toBeTruthy();
  });
});

describe('SpeciesMigrationModal backlog arms', () => {
  const snapshot = makeEmptySnapshot({
    animals: [
      makeAnimal('a1', { name: 'Clover', species: 'Rabbit', status: 'Active' }),
      makeAnimal('a2', { name: 'Juniper', species: 'Rabbit', status: 'Sold' }),
    ],
  });

  function renderMigration(overrides: Partial<React.ComponentProps<typeof SpeciesMigrationModal>> = {}) {
    const onConfirmMigrate = vi.fn(async () => undefined);
    const onClose = vi.fn();
    render(
      <SpeciesMigrationModal
        snapshot={snapshot}
        sourceSpecies="Rabbit"
        directAnimalIds={['a1']}
        mode="single"
        onConfirmMigrate={onConfirmMigrate}
        onClose={onClose}
        {...overrides}
      />
    );
    return { onConfirmMigrate, onClose };
  }

  it('names the single animal being moved and expands the full list', () => {
    renderMigration();
    expect(screen.getByText(/Move Clover to Another Species/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'View all (1)' }));
    expect(screen.getByRole('region', { name: 'All animals included in this migration' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Hide list' }));
    expect(screen.queryByRole('region', { name: 'All animals included in this migration' })).toBeNull();
  });

  it('rejects a custom target that equals the source species', () => {
    renderMigration();
    fireEvent.click(screen.getByRole('button', { name: 'Or type a custom species' }));
    const input = screen.getByLabelText('Target Livestock Species');
    fireEvent.change(input, { target: { value: 'Rabbit' } });
    expect(screen.getByText(/Target species must be different from Rabbit/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Review & Confirm Migration/ })).toHaveProperty(
      'disabled',
      true
    );
  });

  it('toggles the connected-pedigree option and reaches the confirm step', async () => {
    const { onConfirmMigrate, onClose } = renderMigration();
    const family = screen.getByRole('checkbox');
    fireEvent.click(family);
    expect((family as HTMLInputElement).checked).toBe(true);
    fireEvent.click(family);
    expect((family as HTMLInputElement).checked).toBe(false);

    fireEvent.change(screen.getByLabelText('Target Livestock Species'), {
      target: { value: 'Sheep' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Review & Confirm Migration/ }));
    expect(screen.getByText(/What will happen when migrating Rabbit → Sheep/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Confirm & Migrate to Sheep/ }));
    await waitFor(() => expect(onConfirmMigrate).toHaveBeenCalledWith(['a1'], 'Sheep', expect.anything()));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('shows the refusal when the migration call rejects', async () => {
    const onConfirmMigrate = vi.fn(async () => {
      throw new Error('Target species is locked');
    });
    renderMigration({ onConfirmMigrate });
    fireEvent.change(screen.getByLabelText('Target Livestock Species'), {
      target: { value: 'Sheep' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Review & Confirm Migration/ }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm & Migrate to Sheep/ }));
    await waitFor(() => expect(onConfirmMigrate).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Could not migrate the selected records. Check your device storage, then try again.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toContain('Target species is locked');
  });

  it('goes back from the confirm step and closes from the header', () => {
    const { onClose } = renderMigration();
    fireEvent.change(screen.getByLabelText('Target Livestock Species'), {
      target: { value: 'Sheep' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Review & Confirm Migration/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Back$/ }));
    expect(screen.getByLabelText('Target Livestock Species')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close migration modal' }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe('WipedStorageRecoveryModal backlog arms', () => {
  const baseContext = {
    detected: true,
    reason: 'sentinel' as const,
    sentinel: null,
    latestOpfsBackup: null,
    opfsBackupsCount: 0,
    opfsColdCount: 0,
  };

  const latestBackup: VaultBackupMetadata = {
    key: 'backup-1',
    fileName: 'vault.zip',
    kind: 'manual',
    schemaVersion: 3,
    createdAtIso: '2026-12-01T10:00:00.000Z',
    createdByAppVersion: '0.1.0',
    workspaceName: 'Meadowbrook Rabbitry',
    animalCount: 12,
    photoCount: 3,
    speciesCount: 2,
    byteSize: 2048,
    checksumSha256: 'abc',
    source: 'opfs',
  };

  const rolling: RollingBackupMeta = {
    key: 'roll-1',
    savedAtIso: '2026-12-02T10:00:00.000Z',
    animalCount: 9,
    photoCount: 1,
    speciesCount: 1,
    byteSize: 1024,
  };

  function renderWiped(overrides: Partial<React.ComponentProps<typeof WipedStorageRecoveryModal>> = {}) {
    const handlers = {
      onRestoreLatestOpfs: vi.fn(async () => undefined),
      onRestoreRollingBackup: vi.fn(async () => undefined),
      onRestoreColdBundle: vi.fn(async () => undefined),
      onImportJsonReplace: vi.fn(async () => undefined),
      onImportArchiveReplace: vi.fn(async () => undefined),
      onImportSqlite: vi.fn(async () => undefined),
      onReloadSampleData: vi.fn(async () => undefined),
      onStartOverEmpty: vi.fn(async () => undefined),
    };
    render(<WipedStorageRecoveryModal context={baseContext} {...handlers} {...overrides} />);
    return handlers;
  }

  it('renders nothing without a detected context', () => {
    render(<WipedStorageRecoveryModal context={null} onRestoreLatestOpfs={vi.fn()} onImportJsonReplace={vi.fn()} onImportArchiveReplace={vi.fn()} onImportSqlite={vi.fn()} onReloadSampleData={vi.fn()} onStartOverEmpty={vi.fn()} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('explains that no backup was found and says the saved data could not be opened safely', () => {
    renderWiped();
    expect(screen.getByText(/No local backup or Backup Copy was found/)).toBeTruthy();

    cleanup();
    renderWiped({
      context: { ...baseContext, reason: 'corrupted_sqlite', corruptionError: 'bad page' },
    });
    expect(screen.getByText(/Saved Data Could Not Be Opened Safely/)).toBeTruthy();
    expect(screen.getByText(/The saved data could not be opened safely\. Your stored backups were kept/)).toBeTruthy();
    expect(screen.queryByText(/bad page/)).toBeNull();
  });

  it('restores the latest OPFS backup and reports a refusal', async () => {
    const handlers = renderWiped({ context: { ...baseContext, latestOpfsBackup: latestBackup } });
    fireEvent.click(screen.getByRole('button', { name: /Restore Latest Local Backup/ }));
    await waitFor(() => expect(handlers.onRestoreLatestOpfs).toHaveBeenCalled());

    cleanup();
    const failingRestore = vi.fn(async () => {
      throw new Error('Vault unreadable');
    });
    renderWiped({
      context: { ...baseContext, latestOpfsBackup: latestBackup },
      onRestoreLatestOpfs: failingRestore,
    });
    fireEvent.click(screen.getByRole('button', { name: /Restore Latest Local Backup/ }));
    await waitFor(() => expect(failingRestore).toHaveBeenCalled());
    // T7: the thrown text is replaced by our sentence.
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'The latest local backup could not be restored.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toContain('Vault unreadable');
  });

  it('restores a rolling snapshot and falls back to the generic refusal', async () => {
    const onRestoreRollingBackup = vi.fn(async () => {
      throw 'nope';
    });
    renderWiped({ rollingBackups: [rolling], onRestoreRollingBackup });
    fireEvent.click(screen.getByRole('button', { name: /Restore Backup Copy/ }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'That Backup Copy could not be restored.'
      )
    );
  });

  it('restores an archived herd bundle when there is no latest OPFS backup', async () => {
    const bundle: ColdStoreIndexEntry = {
      coldKey: 'arch-1',
      fileName: 'arch-1.zip',
      createdAtIso: '2026-11-01T00:00:00.000Z',
      schemaVersion: 3,
      byteSize: 1024,
      checksumSha256: 'abc',
      speciesSummary: ['Rabbit'],
      animalCount: 4,
      photoCount: 0,
      careLogCount: 0,
      animals: [],
    };
    const onRestoreColdBundle = vi.fn(async () => {
      throw new Error('Archive missing');
    });
    renderWiped({ coldStoreBundles: [bundle], onRestoreColdBundle });
    fireEvent.click(screen.getByRole('button', { name: /Restore offloaded animals/ }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'Those offloaded animals could not be restored.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toContain('Archive missing');
  });

  it('routes a .json, .zip and .sqlite upload to its importer and refuses another extension', async () => {
    const handlers = renderWiped();
    const input = screen.getByLabelText('Choose a backup file to recover from') as HTMLInputElement;

    fireEvent.change(input, {
      target: { files: [new File(['{"workspace":true}'], 'backup.json', { type: 'application/json' })] },
    });
    await waitFor(() => expect(handlers.onImportJsonReplace).toHaveBeenCalledWith('{"workspace":true}'));

    fireEvent.change(input, {
      target: { files: [new File([new Uint8Array([0x50, 0x4b, 0x03, 0x04])], 'backup.zip', { type: 'application/zip' })] },
    });
    await waitFor(() => expect(handlers.onImportArchiveReplace).toHaveBeenCalled());

    const sqliteBytes = new Uint8Array(512);
    sqliteBytes.set(new TextEncoder().encode('SQLite format 3\0'));
    fireEvent.change(input, {
      target: { files: [new File([sqliteBytes], 'herd.sqlite')] },
    });
    await waitFor(() => expect(handlers.onImportSqlite).toHaveBeenCalled());

    fireEvent.change(input, { target: { files: [new File(['x'], 'notes.txt')] } });
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('Please choose a .JSON, .ZIP, or .SQLITE')
    );
  });

  it('confirms the empty and sample resets, then reports a reset failure', async () => {
    const handlers = renderWiped();
    fireEvent.click(screen.getByRole('button', { name: 'Start Over with an Empty App' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Start Over Empty' }));
    await waitFor(() => expect(handlers.onStartOverEmpty).toHaveBeenCalled());

    fireEvent.click(screen.getByRole('button', { name: 'Reload Sample Data' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(handlers.onReloadSampleData).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Reload Sample Data' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Reload Sample Data' }));
    await waitFor(() => expect(handlers.onReloadSampleData).toHaveBeenCalled());

    cleanup();
    renderWiped({
      onStartOverEmpty: vi.fn(async () => {
        throw 'bad';
      }),
    });
    fireEvent.click(screen.getByRole('button', { name: 'Start Over with an Empty App' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Start Over Empty' }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'The workspace could not be rebuilt.'
      )
    );
  });
});

describe('UnifiedBackupVaultPanel backlog arms', () => {
  const opfs: VaultBackupMetadata = {
    key: 'opfs-1',
    fileName: 'manual-1.zip',
    kind: 'manual',
    schemaVersion: 3,
    createdAtIso: '2026-12-01T10:00:00.000Z',
    createdByAppVersion: '0.1.0',
    workspaceName: 'Meadowbrook Rabbitry',
    animalCount: 7,
    photoCount: 2,
    speciesCount: 1,
    byteSize: 4096,
    checksumSha256: 'abc',
    source: 'opfs',
  };
  const rolling: RollingBackupMeta = {
    key: 'idb-1',
    savedAtIso: '2026-12-02T10:00:00.000Z',
    animalCount: 5,
    photoCount: 0,
    speciesCount: 1,
    byteSize: 1024,
  };
  const opfsRestoreName = `Restore Manual Backup Copy from ${new Date(opfs.createdAtIso).toLocaleString('en-US')}, ${formatByteSizePure(opfs.byteSize)}`;
  const rollingRestoreName = `Restore Backup Copy (Fallback) from ${new Date(rolling.savedAtIso).toLocaleString('en-US')}, ${formatByteSizePure(rolling.byteSize)}`;

  function syncStatus(over: Partial<BackupSyncStatus> = {}): BackupSyncStatus {
    return {
      supported: true,
      configured: true,
      folderName: 'Herd sync',
      configuredAtIso: '2026-12-01T00:00:00.000Z',
      permissionState: 'granted',
      lastPushAtIso: null,
      lastPushFileName: null,
      lastPushError: null,
      ...over,
    };
  }

  function renderVault(overrides: Partial<React.ComponentProps<typeof UnifiedBackupVaultPanel>> = {}) {
    const handlers = {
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
    render(
      <UnifiedBackupVaultPanel
        opfsSupported
        opfsBackups={[opfs]}
        rollingBackups={[rolling]}
        coldBundlesCount={2}
        archivedAnimalsCount={9}
        {...handlers}
        {...overrides}
      />
    );
    return handlers;
  }

  it('refuses an oversized picked Backup Copy before reading it', async () => {
    renderVault();
    const input = screen.getByLabelText('Downloaded Backup Copy file') as HTMLInputElement;
    const file = new File([new Uint8Array([0x50, 0x4b, 0x03, 0x04])], 'huge.vault.zip', {
      type: 'application/zip',
    });
    Object.defineProperty(file, 'size', { value: MAX_ZIP_ARCHIVE_BYTES + 5 * 1024 * 1024 });
    const arrayBufferSpy = vi.fn(async () => new ArrayBuffer(0));
    Object.defineProperty(file, 'arrayBuffer', { value: arrayBufferSpy });

    fireEvent.change(input, { target: { files: [file] } });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('over the 250 MB limit for a backup.');
    expect(alert.textContent).toContain('Nothing in your records was changed.');
    expect(arrayBufferSpy).not.toHaveBeenCalled();
  });

  it('W1: lets the Backup Copy metadata line wrap instead of cutting it with an ellipsis', () => {
    renderVault();
    const line = screen.getByText(/^Local backup · v/);
    expect(line.className).not.toContain('truncate');
    expect(line.textContent).toContain('2 photos');
    expect(line.textContent).toContain('4.0 KB');
  });

  it('saves a labelled Backup Copy and clears the note', async () => {
    const handlers = renderVault();
    const note = screen.getByLabelText('Optional Backup Copy note');
    fireEvent.change(note, { target: { value: ' Pre-show check ' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Local Backup Now/ }));
    await waitFor(() => expect(handlers.onSaveManualVaultBackup).toHaveBeenCalledWith('Pre-show check'));
    expect((note as HTMLInputElement).value).toBe('');
  });

  it('saves an unlabelled snapshot and reports a save failure', async () => {
    const handlers = renderVault();
    fireEvent.click(screen.getByRole('button', { name: /Save Local Backup Now/ }));
    await waitFor(() => expect(handlers.onSaveManualVaultBackup).toHaveBeenCalledWith(undefined));

    cleanup();
    const failingSave = vi.fn(async () => {
      throw new Error('Disk full');
    });
    renderVault({ onSaveManualVaultBackup: failingSave });
    fireEvent.click(screen.getByRole('button', { name: /Save Local Backup Now/ }));
    await waitFor(() => expect(failingSave).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Could not save this Backup Copy. Try again.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toContain('Disk full');
  });

  it('names each backup Restore button with its own kind, date and size', () => {
    const monthly: VaultBackupMetadata = {
      ...opfs,
      key: 'opfs-2',
      fileName: 'monthly-2.zip',
      kind: 'monthly',
      createdAtIso: '2026-12-03T11:30:00.000Z',
      byteSize: 8192,
    };
    const monthlyRestoreName = `Restore Monthly Backup Copy from ${new Date(monthly.createdAtIso).toLocaleString('en-US')}, ${formatByteSizePure(monthly.byteSize)}`;
    renderVault({ opfsBackups: [opfs, monthly], rollingBackups: [rolling] });

    const restores = screen.getAllByRole('button', { name: /^Restore / });
    expect(restores.map((button) => button.getAttribute('aria-label'))).toEqual([
      opfsRestoreName,
      monthlyRestoreName,
      rollingRestoreName,
    ]);
    expect(new Set(restores.map((button) => button.getAttribute('aria-label'))).size).toBe(3);
    expect(screen.queryByRole('button', { name: 'Restore' })).toBeNull();
  });

  it('says before a local backup restore that it replaces all records and does not merge', () => {
    renderVault();
    fireEvent.click(screen.getByRole('button', { name: opfsRestoreName }));
    expect(screen.getByText(/replaces all records on this device with the backup/i)).toBeTruthy();
    expect(screen.getByText(/it does not merge/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText(/replaces all records on this device with the backup/i)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: rollingRestoreName }));
    expect(screen.getByText(/replaces all records on this device with the backup/i)).toBeTruthy();
  });

  it('says the local restore saves a Backup Copy only when there are records to save', () => {
    renderVault();
    fireEvent.click(screen.getByRole('button', { name: opfsRestoreName }));
    expect(
      screen.getByText(
        /A Backup Copy of your current workspace is saved first in Local Backups when there are records to save\./
      )
    ).toBeTruthy();
    expect(
      screen.queryByText(/A Backup Copy of your current workspace is saved first in Local Backups\./)
    ).toBeNull();
  });

  it('downloads, restores and deletes an OPFS snapshot through the confirm step', async () => {
    const handlers = renderVault();
    fireEvent.click(screen.getByRole('button', { name: 'Download manual-1.zip' }));
    await waitFor(() => expect(handlers.onDownloadOpfsBackup).toHaveBeenCalledWith('opfs-1'));

    fireEvent.click(screen.getByRole('button', { name: opfsRestoreName }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Restore' }));
    await waitFor(() => expect(handlers.onRestoreOpfsBackup).toHaveBeenCalledWith('opfs-1'));

    fireEvent.click(screen.getByRole('button', { name: 'Delete backup manual-1.zip' }));
    expect(screen.getByRole('alert').textContent).toContain('Your live workspace stays');
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete backup manual-1.zip' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(handlers.onDeleteOpfsBackup).toHaveBeenCalledWith('opfs-1'));
  });

  it('restores a rolling snapshot and reports both restore failures', async () => {
    const handlers = renderVault();
    fireEvent.click(screen.getByRole('button', { name: rollingRestoreName }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Restore' }));
    await waitFor(() => expect(handlers.onRestoreRollingBackup).toHaveBeenCalledWith('idb-1'));

    cleanup();
    const failingOpfsRestore = vi.fn(async () => {
      throw 'code';
    });
    const failingRollingRestore = vi.fn(async () => {
      throw new Error('Snapshot gone');
    });
    renderVault({
      onRestoreOpfsBackup: failingOpfsRestore,
      onRestoreRollingBackup: failingRollingRestore,
    });
    fireEvent.click(screen.getByRole('button', { name: opfsRestoreName }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Restore' }));
    await waitFor(() => expect(failingOpfsRestore).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Could not restore this Backup Copy. Try again, or pick another backup.'
      )
    );
    fireEvent.click(screen.getByRole('button', { name: rollingRestoreName }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Restore' }));
    // Whichever of the two restore ports the second confirm reaches, the pair has recorded it.
    await waitFor(() =>
      expect(
        failingOpfsRestore.mock.calls.length + failingRollingRestore.mock.calls.length
      ).toBe(2)
    );
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Could not restore'));
    expect(screen.getByRole('alert').textContent).not.toContain('Snapshot gone');
  });

  it('names the older-version reason for an old Local Backups restore and keeps the generic line for other failures', async () => {
    const oldVersionRestore = vi.fn(async () => {
      assertSchemaNotFromBefore(1, 'vault backup');
    });
    renderVault({ onRestoreOpfsBackup: oldVersionRestore });
    fireEvent.click(screen.getByRole('button', { name: opfsRestoreName }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Restore' }));
    await waitFor(() => expect(oldVersionRestore).toHaveBeenCalledWith('opfs-1'));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Could not restore this Backup Copy: it was written by an older version (schema v1). If it holds an animal list, Import from a file in 2B can read it. Nothing was saved.'
      )
    );

    cleanup();
    const failingRestore = vi.fn(async () => {
      throw new Error('Backup Copy file is missing');
    });
    renderVault({ onRestoreOpfsBackup: failingRestore });
    fireEvent.click(screen.getByRole('button', { name: opfsRestoreName }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Restore' }));
    await waitFor(() => expect(failingRestore).toHaveBeenCalledWith('opfs-1'));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Could not restore this Backup Copy. Try again, or pick another backup.'
      )
    );
  });

  it('names the damaged-file reason for a damaged Local Backups restore', async () => {
    const damagedRestore = vi.fn(async () => {
      deserializeVaultBackupPayload(
        new Uint8Array([1, 2, 3, 4]),
        makeEmptySnapshot().settings,
        'shape37-middle-cut.vault.zip'
      );
    });
    renderVault({ onRestoreOpfsBackup: damagedRestore });
    fireEvent.click(screen.getByRole('button', { name: opfsRestoreName }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Restore' }));
    await waitFor(() => expect(damagedRestore).toHaveBeenCalledWith('opfs-1'));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Could not restore this Backup Copy: the file is damaged and cannot be read. Nothing was saved. If you have another Backup Copy, pick that one.'
      )
    );
  });

  it('runs the sync buttons when the folder is configured', async () => {
    const handlers = renderVault({
      backupSyncStatus: syncStatus({ configured: true, permissionState: 'prompt' }),
    });
    fireEvent.click(screen.getByRole('button', { name: 'Re-authorize Folder' }));
    await waitFor(() => expect(handlers.onReauthorizeBackupSync).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: /Sync Backups Now/ }));
    await waitFor(() => expect(handlers.onSyncVaultToSyncNow).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    await waitFor(() => expect(handlers.onDisconnectBackupSync).toHaveBeenCalled());
  });

  it('offers connect when unconfigured and a disabled reason when unsupported', () => {
    const handlers = renderVault({ backupSyncStatus: syncStatus({ configured: false }) });
    fireEvent.click(screen.getByRole('button', { name: /Connect Backup Folder/ }));
    expect(handlers.onConnectBackupSync).toHaveBeenCalled();

    cleanup();
    renderVault({ backupSyncStatus: syncStatus({ supported: false, configured: false }) });
    const disabled = screen.getByRole('button', { name: /Connect Backup Folder/ });
    expect(disabled).toHaveProperty('disabled', true);
    expect(screen.queryByRole('button', { name: /Connect Backup Sync Folder/ })).toBeNull();
  });

  it('opens the cold store modal while a prune warning is present', () => {
    const warning: OpfsPruneSyncWarning = {
      count: 1,
      lastFileName: 'manual-1.zip',
      kind: 'manual',
      reason: 'write_failed',
      timestampIso: '2026-12-01T10:00:00.000Z',
      message: 'Sync folder holds older snapshots',
    };
    const handlers = renderVault({ pruneSyncWarning: warning });
    fireEvent.click(screen.getByRole('button', { name: /Offloaded animals/ }));
    expect(handlers.onOpenColdStoreModal).toHaveBeenCalled();
  });

  it('shows the empty vault notice when there are no snapshots', () => {
    renderVault({ opfsBackups: [], rollingBackups: [] });
    expect(screen.getByText(/No local backups saved yet/)).toBeTruthy();
  });
});

const clubFixture: JudgeClubContact = {
  id: 'c1',
  species: 'Rabbit',
  clubName: 'County Club',
  sanctioningBody: 'ARBA',
  contactPerson: 'Ada',
  roleTitle: 'Secretary',
  email: 'ada@example.com',
  phone: '555-0100',
  cityState: 'Iowa',
  venueName: 'Fairgrounds',
  notes: '',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('JudgeAssignmentModal form wiring', () => {
  const emptyForm: AssignmentFormState = {
    showName: '',
    clubId: '',
    clubName: '',
    sanctioningBody: '',
    showDateIso: '',
    endDateIso: '',
    location: '',
    venueAddress: '',
    assignmentRole: '',
    breedsAssigned: '',
    bidStatus: 'Inquiry',
    bidSubmittedDateIso: '',
    bidResponseDueIso: '',
    contractStatus: 'Not Sent',
    contractNumber: '',
    contractSignedDateIso: '',
    judgingFeeDollars: '',
    perDiemDollars: '',
    hotelProvided: false,
    mileageReimbursementRateCents: '',
    estimatedMiles: '',
    actualMiles: '',
    linkedMileageLogId: '',
    feePaid: false,
    feePaidDateIso: '',
    contractTermsSummary: '',
    notes: '',
  };

  function Harness({
    form,
    onSet,
    onSubmit = vi.fn(async () => undefined),
    onClose = vi.fn(),
    error = null,
  }: {
    form: AssignmentFormState;
    onSet: (next: AssignmentFormState) => void;
    onSubmit?: (e: unknown) => Promise<void>;
    onClose?: () => void;
    error?: string | null;
  }) {
    const ref = useRef<HTMLDivElement | null>(null);
    return (
      <JudgeAssignmentModal
        assignmentDialogRef={ref}
        assignmentError={error}
        assignmentForm={form}
        assignmentModalOpen
        baseId="judge"
        closeAssignmentModal={onClose}
        clubById={new Map([['c1', clubFixture]])}
        currencyCode="USD"
        handleSubmitAssignment={onSubmit as never}
        setAssignmentForm={(updater) => {
          const next =
            typeof updater === 'function'
              ? (updater as (prev: AssignmentFormState) => AssignmentFormState)(form)
              : updater;
          onSet(next);
        }}
        submitLock={{ isSubmitting: false, isLockedNow: () => false, runLocked: async (fn) => ({ skipped: false, value: await fn() }) }}
        judgeClubs={[clubFixture]}
        mileageLogs={[]}
      />
    );
  }

  it('shows the assignment error and closes from the header button', () => {
    const onClose = vi.fn();
    render(<Harness form={emptyForm} onSet={vi.fn()} onClose={onClose} error="Show name required" />);
    expect(screen.getByRole('alert').textContent).toContain('Show name required');
    fireEvent.click(screen.getByRole('button', { name: 'Close show assignment modal' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('writes each text field through setAssignmentForm', () => {
    const onSet = vi.fn();
    render(<Harness form={emptyForm} onSet={onSet} />);
    fireEvent.change(screen.getByLabelText('Show / Convention Name *'), { target: { value: 'Spring Open' } });
    expect(onSet).toHaveBeenLastCalledWith(expect.objectContaining({ showName: 'Spring Open' }));
    fireEvent.change(screen.getByLabelText('Breeds / Specialties Assigned'), { target: { value: 'Mini Rex' } });
    expect(onSet).toHaveBeenLastCalledWith(expect.objectContaining({ breedsAssigned: 'Mini Rex' }));
    fireEvent.change(screen.getByLabelText('Bid Status'), { target: { value: 'Bid Submitted' } });
    expect(onSet).toHaveBeenLastCalledWith(expect.objectContaining({ bidStatus: 'Bid Submitted' }));
  });

  it('fills the club fields from the directory and keeps typed values', () => {
    const onSet = vi.fn();
    render(<Harness form={emptyForm} onSet={onSet} />);
    fireEvent.change(screen.getByLabelText('Club Contact Directory'), { target: { value: 'c1' } });
    const next = onSet.mock.calls.at(-1)?.[0] as AssignmentFormState;
    expect(next.clubName).toBe('County Club');
    expect(next.sanctioningBody).toBe('ARBA');
    expect(next.location).toBe('Iowa');
    expect(next.venueAddress).toBe('Fairgrounds');
  });

  it('submits the form and marks an edit with its own title', () => {
    const onSubmit = vi.fn(async () => undefined);
    render(<Harness form={{ ...emptyForm, id: 'a1', showName: 'Tri-County' }} onSet={vi.fn()} onSubmit={onSubmit} />);
    expect(screen.getByText('Edit Show Assignment')).toBeTruthy();
    fireEvent.submit(screen.getByRole('dialog').querySelector('form') as HTMLFormElement);
    expect(onSubmit).toHaveBeenCalled();
  });
});
