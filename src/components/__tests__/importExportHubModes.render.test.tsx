// @vitest-environment jsdom
/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
// Import/export hub guard modes part 1 — constrained devices, warnings, passphrases, conflicts, vault and exports

import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ImportExportHubScreen,
  SyncConflictSliceProvider,
  SyncStateSliceProvider,
  VaultSliceProvider,
  encryptTextWithPassphrase,
  getTierStoragePolicy,
  inspectBackupArchiveOffThread,
  resetIncomingFilePort,
  wrapEncryptedZipContainer,
  CONFLICTS,
  coldBundle,
  downloads,
  hubBridge,
  inspection,
  opfsBackup,
  resetInspectionOverride,
  rollingBackup,
  sharedSnapshot,
  snapshotWithPhoto,
  tierOneDevice,
} from './importExportHubModes.render.helper';
import type { ColdStoreIndexEntry, RollingBackupMeta, VaultBackupMetadata } from './importExportHubModes.render.helper';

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
  overrides: Partial<React.ComponentProps<typeof ImportExportHubScreen>> = {},
  slices: {
    conflicts?: typeof CONFLICTS;
    opfsBackups?: VaultBackupMetadata[];
    rolling?: RollingBackupMeta[];
    coldBundles?: ColdStoreIndexEntry[];
    resolveSyncConflict?: (
      id: string | readonly string[],
      choice: 'winning' | 'losing'
    ) => Promise<void>;
    dismissSyncConflict?: (id: string) => Promise<void>;
    onRestoreColdStoreBundle?: (key: string, opts?: unknown) => Promise<void>;
    onDownloadColdStoreBundle?: (key: string) => Promise<void>;
    onDeleteColdStoreBundle?: (key: string) => Promise<void>;
    onRestoreOpfsVaultBackup?: (key: string) => Promise<void>;
    onDeleteOpfsVaultBackup?: (key: string) => Promise<void>;
    onRestoreRollingBackup?: (key: string) => Promise<void>;
  } = {}
): ReturnType<typeof render> {
  installLocalStorageShim();
  const snapshot = sharedSnapshot;
  return render(
    <SyncConflictSliceProvider
      syncConflicts={slices.conflicts ?? []}
      resolveSyncConflict={slices.resolveSyncConflict ?? (async () => undefined)}
      dismissSyncConflict={slices.dismissSyncConflict ?? (async () => undefined)}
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
          opfsVaultBackups={slices.opfsBackups ?? []}
          rollingBackups={slices.rolling ?? []}
          coldStoreBundles={slices.coldBundles ?? []}
          onSaveManualOpfsVaultBackup={async () => undefined}
          onCreateVerifiedPreUpgradeBackup={async () => null}
          onRestoreOpfsVaultBackup={slices.onRestoreOpfsVaultBackup ?? (async () => undefined)}
          onDeleteOpfsVaultBackup={slices.onDeleteOpfsVaultBackup ?? (async () => undefined)}
          onRestoreRollingBackup={slices.onRestoreRollingBackup ?? (async () => undefined)}
        >
          <ImportExportHubScreen
            snapshot={snapshot}
            engineName="SQLite WASM + IndexedDB"
            activeSpeciesName="Rabbit"
            deviceId="coverage-device"
            initialSection={overrides.initialSection ?? 'all'}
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
            onRestoreColdStoreBundle={slices.onRestoreColdStoreBundle}
            onDownloadColdStoreBundle={slices.onDownloadColdStoreBundle}
            onDeleteColdStoreBundle={slices.onDeleteColdStoreBundle}
            {...overrides}
          />
        </VaultSliceProvider>
      </SyncStateSliceProvider>
    </SyncConflictSliceProvider>
  );
}

function fileInput(accept: string): HTMLInputElement {
  const input = document.querySelector(`input[type="file"][accept="${accept}"]`);
  if (!input) throw new Error(`no file input accepting ${accept}`);
  return input as HTMLInputElement;
}

beforeEach(() => {
  hubBridge.state.canShareBinary = false;
  resetInspectionOverride();
  downloads.binary.length = 0;
  downloads.temp.length = 0;
  downloads.text.length = 0;
  downloads.failText = false;
  vi.mocked(inspectBackupArchiveOffThread).mockClear();
});

afterEach(() => {
  cleanup();
  resetIncomingFilePort();
  vi.restoreAllMocks();
});

describe('constrained-device export cautions', () => {
  it('asks before a heavy .ZIP and falls back to the records-only backup on request', async () => {
    renderHub({ deviceCapability: tierOneDevice() });

    fireEvent.click(screen.getByRole('button', { name: /Complete Backup \+ Binders \(\.ZIP\)/i }));

    await screen.findByText(/Memory Caution for Older or Lower-Memory Device/i);
    expect(screen.getByRole('button', { name: /Try \.ZIP Export Anyway/i })).toBeTruthy();

    const fallbacks = screen.getAllByRole('button', {
      name: /Database Only \(\.JSON, Skip Photos\)/i,
    });
    fireEvent.click(fallbacks[fallbacks.length - 1]);

    await waitFor(() => expect(downloads.text).toHaveLength(1));
    expect((downloads.text[0] as [string])[0]).toMatch(/^pedigree-records-only-/);
  });

  it('builds the .ZIP anyway once the owner confirms the caution', async () => {
    renderHub({ deviceCapability: tierOneDevice() });

    fireEvent.click(screen.getByRole('button', { name: /Complete Backup \+ Binders \(\.ZIP\)/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Try \.ZIP Export Anyway/i }));

    await waitFor(() => expect(downloads.temp).toHaveLength(1));
    expect((downloads.temp[0] as [string])[0]).toMatch(/^pedigree-archive-.*\.zip$/);
  });

  it('cancels the caution without exporting anything', async () => {
    renderHub({ deviceCapability: tierOneDevice() });

    const zipAgain = screen.getByRole('button', {
      name: /Complete Backup \+ Binders \(\.ZIP\)/i,
    }) as HTMLButtonElement;
    await waitFor(() => expect(zipAgain.disabled).toBe(false));
    fireEvent.click(zipAgain);
    const caution = await screen.findByText(/Memory Caution for Older or Lower-Memory Device/i);
    const card = caution.closest('div')?.parentElement ?? caution;
    fireEvent.click(within(card as HTMLElement).getByRole('button', { name: /^Cancel$/i }));

    await waitFor(() =>
      expect(screen.queryByText(/Memory Caution for Older or Lower-Memory Device/i)).toBeNull()
    );
    expect(downloads.temp).toHaveLength(0);
    expect(downloads.text).toHaveLength(0);
  });
});


describe('large restore warnings', () => {
  const limit = getTierStoragePolicy(1).maxSafeImportBytesHint;

  it('warns before an over-ceiling archive restore and lets the owner back out', async () => {
    renderHub({ deviceCapability: tierOneDevice(), initialSection: 'imports' });

    const big = new File(['{"animals":[]}'.padEnd(limit + 1024, ' ')], 'huge-backup.json', {
      type: 'application/json',
    });
    fireEvent.change(fileInput('.json,.zip,application/json,application/zip'), {
      target: { files: [big] },
    });

    await screen.findByText(/Large Restore Warning/i);
    expect(document.body.textContent).toMatch(/huge-backup\.json/);
    expect(document.body.textContent).toMatch(/is large for this device\./);
    expect(document.body.textContent).toMatch(/Close other browser tabs first, or continue anyway\./);
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));

    await waitFor(() => expect(screen.queryByText(/Large Restore Warning/i)).toBeNull());
    expect(inspectBackupArchiveOffThread).not.toHaveBeenCalled();
  });

  it('proceeds with the warned archive restore and opens the inspector', async () => {
    renderHub({ deviceCapability: tierOneDevice(), initialSection: 'imports' });

    const big = new File(['{"animals":[]}'.padEnd(limit + 2048, ' ')], 'huge-backup.json', {
      type: 'application/json',
    });
    fireEvent.change(fileInput('.json,.zip,application/json,application/zip'), {
      target: { files: [big] },
    });

    fireEvent.click(await screen.findByRole('button', { name: /Proceed with Restore/i }));

    const region = await screen.findByRole('region', { name: /Backup check/i });
    expect(region.textContent).toMatch(/huge-backup\.json/);
  });

  it('proceeds with the warned SQLite restore and inspects the bytes', async () => {
    const onInspectSqliteRestoreBytes = vi.fn(async (_bytes: Uint8Array, fileName?: string) => ({
      ...inspection,
      fileName: fileName ?? 'huge.sqlite',
      sourceFormat: 'sqlite' as const,
    }));
    renderHub({
      deviceCapability: tierOneDevice(),
      initialSection: 'imports',
      onInspectSqliteRestoreBytes,
    });

    const sqliteBytes = new Uint8Array(limit + 2048);
    sqliteBytes.set(new TextEncoder().encode('SQLite format 3\0'));
    const big = new File([sqliteBytes], 'huge.sqlite', {
      type: 'application/vnd.sqlite3',
    });
    fireEvent.change(fileInput('.sqlite,.db,.sqlite3'), { target: { files: [big] } });

    fireEvent.click(await screen.findByRole('button', { name: /Proceed with Restore/i }));

    await waitFor(() => expect(onInspectSqliteRestoreBytes).toHaveBeenCalledTimes(1));
    expect(
      await screen.findByRole('region', { name: /Backup check/i })
    ).toBeTruthy();
  });
});


describe('encrypted archive restore', () => {
  it('refuses the wrong passphrase and unlocks with the right one', async () => {
    renderHub({ initialSection: 'imports' });

    const envelope = await encryptTextWithPassphrase('{"animals":[],"settings":{}}', 'right horse', {
      payloadKind: 'json_backup',
      iterations: 1_000,
    });
    const zipBytes = wrapEncryptedZipContainer(envelope, 'pedigree-archive.zip');
    const file = new File([new Uint8Array(zipBytes)], 'pedigree-archive-encrypted.zip', {
      type: 'application/zip',
    });
    fireEvent.change(fileInput('.json,.zip,application/json,application/zip'), {
      target: { files: [file] },
    });

    const passphrase = await screen.findByLabelText(/Encrypted Backup Passphrase/i);
    fireEvent.change(passphrase, { target: { value: 'wrong horse' } });
    fireEvent.click(screen.getByRole('button', { name: /Decrypt & Inspect/i }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Decrypt & Inspect/i })).toBeTruthy()
    );
    expect(document.body.textContent).toMatch(/Incorrect passphrase|corrupt|decrypt/i);
    expect(screen.queryByRole('region', { name: /Backup check/i })).toBeNull();

    fireEvent.change(screen.getByLabelText(/Encrypted Backup Passphrase/i), {
      target: { value: 'right horse' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Decrypt & Inspect/i }));

    expect(
      await screen.findByRole('region', { name: /Backup check/i })
    ).toBeTruthy();
  });
});


describe('conflict review log', () => {
  it('resolves every row with one bulk decision', async () => {
    const resolveSyncConflict = vi.fn(async () => undefined);
    renderHub({ initialSection: 'sync' }, { conflicts: CONFLICTS, resolveSyncConflict });

    fireEvent.click(screen.getByRole('button', { name: /Keep all applied/i }));
    await waitFor(() =>
      expect(resolveSyncConflict).toHaveBeenCalledWith(['conflict-1', 'conflict-2'], 'winning')
    );

    fireEvent.click(screen.getByRole('button', { name: /Use all alternate/i }));
    await waitFor(() =>
      expect(resolveSyncConflict).toHaveBeenCalledWith(['conflict-1', 'conflict-2'], 'losing')
    );
  });

  it('resolves and dismisses a single conflict row', async () => {
    const resolveSyncConflict = vi.fn(async () => undefined);
    const dismissSyncConflict = vi.fn(async () => undefined);
    renderHub(
      { initialSection: 'sync' },
      { conflicts: [CONFLICTS[0]], resolveSyncConflict, dismissSyncConflict }
    );

    fireEvent.click(screen.getByRole('button', { name: /Keep Applied/i }));
    await waitFor(() => expect(resolveSyncConflict).toHaveBeenCalledWith('conflict-1', 'winning'));

    await waitFor(() =>
      expect((screen.getByRole('button', { name: /Use Alternate/i }) as HTMLButtonElement).disabled).toBe(false)
    );
    fireEvent.click(screen.getByRole('button', { name: /Use Alternate/i }));
    await waitFor(() => expect(resolveSyncConflict).toHaveBeenCalledWith('conflict-1', 'losing'));

    fireEvent.click(screen.getByRole('button', { name: /Dismiss/i }));
    await waitFor(() => expect(dismissSyncConflict).toHaveBeenCalledWith('conflict-1'));
  });
});


describe('backup vault actions', () => {
  it('restores a vault backup only after the confirmation', async () => {
    const onRestoreOpfsVaultBackup = vi.fn(async () => undefined);
    renderHub({ initialSection: 'backup' }, { opfsBackups: [opfsBackup('vault-1')], onRestoreOpfsVaultBackup });

    fireEvent.click(await screen.findByRole('button', { name: /^Restore Manual Backup Copy from /i }));
    fireEvent.click(await screen.findByRole('button', { name: /Confirm Restore/i }));

    await waitFor(() =>
      expect(onRestoreOpfsVaultBackup).toHaveBeenCalledWith('vault-1')
    );
  });

  it('downloads and deletes a vault backup through the panel callbacks', async () => {
    const onDownloadOpfsVaultBackup = vi.fn(async () => undefined);
    const onDeleteOpfsVaultBackup = vi.fn(async () => undefined);
    renderHub(
      { initialSection: 'backup', onDownloadOpfsVaultBackup },
      { opfsBackups: [opfsBackup('vault-2')], onDeleteOpfsVaultBackup }
    );

    fireEvent.click(await screen.findByRole('button', { name: /Download vault-2\.json/i }));
    await waitFor(() => expect(onDownloadOpfsVaultBackup).toHaveBeenCalledWith('vault-2'));

    fireEvent.click(screen.getByRole('button', { name: /Delete backup vault-2\.json/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(onDeleteOpfsVaultBackup).toHaveBeenCalledWith('vault-2'));
  });

  it('restores a rolling fallback backup', async () => {
    const onRestoreRollingBackup = vi.fn(async () => undefined);
    renderHub(
      { initialSection: 'backup' },
      { rolling: [rollingBackup('rolling-1')], onRestoreRollingBackup }
    );

    fireEvent.click(
      await screen.findByRole('button', { name: /^Restore Backup Copy \(Fallback\) from /i })
    );
    fireEvent.click(await screen.findByRole('button', { name: /Confirm Restore/i }));

    await waitFor(() => expect(onRestoreRollingBackup).toHaveBeenCalledWith('rolling-1'));
  });
});


describe('cold store dialog', () => {
  it('restores, downloads and deletes an archived herd', async () => {
    const onRestoreColdStoreBundle = vi.fn(async () => undefined);
    const onDownloadColdStoreBundle = vi.fn(async () => undefined);
    const onDeleteColdStoreBundle = vi.fn(async () => undefined);
    renderHub(
      { initialSection: 'backup' },
      {
        coldBundles: [coldBundle('archive-1')],
        onRestoreColdStoreBundle,
        onDownloadColdStoreBundle,
        onDeleteColdStoreBundle,
      }
    );

    fireEvent.click(await screen.findByRole('button', { name: /Offloaded animals \(1/i }));

    const dialog = await screen.findByRole('dialog', { name: /Offloaded animals/i });
    expect(dialog).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Restore as Archived/i }));
    await waitFor(() =>
      expect(onRestoreColdStoreBundle).toHaveBeenCalledWith('archive-1', expect.any(Object))
    );

    fireEvent.click(screen.getByRole('button', { name: /Download archive-1\.cold\.zip/i }));
    await waitFor(() => expect(onDownloadColdStoreBundle).toHaveBeenCalledWith('archive-1'));

    fireEvent.click(screen.getByRole('button', { name: /Delete offloaded animals archive-1\.cold\.zip/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(onDeleteColdStoreBundle).toHaveBeenCalledWith('archive-1'));
  });
});


describe('binary exporter hand-off', () => {
  it('downloads the HerdBoss transfer .ZIP instead of writing text', async () => {
    renderHub({ initialSection: 'exporters' });

    fireEvent.click(
      screen.getByRole('button', { name: /Export .*HerdBoss Transfer Tables/i })
    );

    await waitFor(() => expect(downloads.binary).toHaveLength(1));
    const [fileName, bytes, mime] = downloads.binary[0] as [string, Uint8Array, string];
    expect(fileName).toMatch(/herdboss-transfer-.*\.zip$/);
    expect(bytes.byteLength).toBeGreaterThan(0);
    expect(mime).toBe('application/zip');
    expect(downloads.text).toHaveLength(0);
  });
});


describe('delta batch guard', () => {
  it('refuses a batch larger than the mobile-memory ceiling', async () => {
    renderHub({ initialSection: 'sync' });

    const input = document.querySelector('input[type="file"][accept=".json,application/json"]');
    expect(input).not.toBeNull();
    const files = Array.from({ length: 51 }, (_, i) => new File(['{}'], `delta-${i}.json`));
    Object.defineProperty(input, 'files', { value: files, configurable: true });
    fireEvent.change(input as HTMLInputElement, { target: { files } });

    await waitFor(() =>
      expect(document.body.textContent).toMatch(/upload at most 50 per batch/i)
    );
  });
});


describe('encrypted export guards', () => {
  it('refuses every encrypted export until the passphrase is long enough', async () => {
    renderHub({ snapshot: snapshotWithPhoto() });
    fireEvent.click(
      screen.getByRole('checkbox', { name: /Protect exported backups with a passphrase/i })
    );

    for (const name of [
      /Timestamped Full Backup \(\.JSON\)/i,
      /Database Only \(\.JSON, Skip Photos\)/i,
      /Complete Backup \+ Binders \(\.ZIP\)/i,
      /Photos Folder Backup \(1\) \(\.ZIP\)/i,
    ]) {
      const buttons = screen.getAllByRole('button', { name });
      const button = buttons[0] as HTMLButtonElement;
      await waitFor(() => expect(button.disabled).toBe(false));
      fireEvent.click(button);
      await waitFor(() =>
        expect((screen.getAllByRole('alert').map((a) => a.textContent) ?? []).join(' ')).toMatch(
          /Enter an encryption passphrase of at least 8 characters/i
        )
      );
    }

    expect(downloads.text).toHaveLength(0);
    expect(downloads.binary).toHaveLength(0);
    expect(downloads.temp).toHaveLength(0);
  });

  it('wraps the photos-only archive when encryption is on', async () => {
    renderHub({ snapshot: snapshotWithPhoto() });
    fireEvent.click(screen.getByRole('checkbox', { name: /Protect exported backups with a passphrase/i }));
    fireEvent.change(screen.getByLabelText(/Backup Encryption Passphrase/i), {
      target: { value: 'correct horse' },
    });

    const photosButton = screen.getByRole('button', {
      name: /Photos Folder Backup \(1\) \(\.ZIP\)/i,
    }) as HTMLButtonElement;
    await waitFor(() => expect(photosButton.disabled).toBe(false));
    fireEvent.click(photosButton);

    const caution = await screen.findByRole('button', { name: /Try \.ZIP Export Anyway/i }).catch(
      () => null
    );
    if (caution) fireEvent.click(caution);

    await waitFor(() => expect(downloads.binary).toHaveLength(1), { timeout: 20_000 });
    const [fileName, bytes, mime] = downloads.binary[0] as [string, Uint8Array, string];
    expect(fileName).toMatch(/^pedigree-photos-.*-encrypted\.zip$/);
    expect(mime).toBe('application/zip');
    expect(bytes.byteLength).toBeGreaterThan(0);
    expect(downloads.temp).toHaveLength(0);
  });
});


describe('empty-hydration export blocks', () => {
  const emptySnapshot = () => ({ ...sharedSnapshot, animals: [] });

  it('blocks each export when hydration comes back with no animals', async () => {
    renderHub({ onHydrateSnapshotForExport: async () => emptySnapshot() });

    fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'The backup was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.'
      )
    );

    const recordsButton = screen.getByRole('button', {
      name: /Database Only \(\.JSON, Skip Photos\)/i,
    }) as HTMLButtonElement;
    await waitFor(() => expect(recordsButton.disabled).toBe(false));
    fireEvent.click(recordsButton);
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'The backup was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.'
      )
    );

    const zipButton = screen.getByRole('button', {
      name: /Complete Backup \+ Binders \(\.ZIP\)/i,
    }) as HTMLButtonElement;
    await waitFor(() => expect(zipButton.disabled).toBe(false));
    fireEvent.click(zipButton);

    const caution = await screen.findByRole('button', { name: /Try \.ZIP Export Anyway/i }).catch(
      () => null
    );
    if (caution) fireEvent.click(caution);

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'The archive was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.'
      )
    );

    expect(downloads.text).toHaveLength(0);
    expect(downloads.temp).toHaveLength(0);
  });
});


describe('download failures', () => {
  it('reports a blocked download instead of claiming a backup', async () => {
    downloads.failText = true;
    renderHub();

    fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Could not prepare the full JSON backup. Nothing was changed; try again.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toMatch(/blocked the download/i);
  });
});
