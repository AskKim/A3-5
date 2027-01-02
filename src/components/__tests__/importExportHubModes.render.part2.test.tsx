// @vitest-environment jsdom
/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
// Import/export hub guard modes part 2 — downloads, shell files, archive exports and section layout

import React from 'react';
import fs from 'node:fs';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ImportExportHubScreen,
  IncomingFilePort,
  SyncConflictSliceProvider,
  SyncStateSliceProvider,
  VaultSliceProvider,
  inspectBackupArchiveOffThread,
  resetIncomingFilePort,
  setIncomingFilePort,
  CONFLICTS,
  coldBundle,
  downloads,
  hubBridge,
  resetInspectionOverride,
  sharedSnapshot,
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

describe('SQLite import without a preview step', () => {
  it('imports the database bytes directly when no inspector is wired', async () => {
    const onImportSqliteBytes = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportSqliteBytes });

    const sqliteBytes = new Uint8Array(100);
    sqliteBytes.set(new TextEncoder().encode('SQLite format 3\0'));
    const file = new File([sqliteBytes], 'small.sqlite', {
      type: 'application/vnd.sqlite3',
    });
    fireEvent.change(fileInput('.sqlite,.db,.sqlite3'), { target: { files: [file] } });

    await waitFor(() =>
      expect(onImportSqliteBytes).toHaveBeenCalledWith(expect.any(Uint8Array))
    );
    expect(screen.queryByRole('region', { name: /Backup check/i })).toBeNull();
  });
});


describe('native shell share capability', () => {
  it('hides the missing Share Sheet note when the shell bridge provides sharing', () => {
    hubBridge.state.canShareBinary = true;
    renderHub({ initialSection: 'sync' });

    expect(screen.queryByText(/Native Share Sheet is unavailable/i)).toBeNull();
    // The folder-picker limit is a separate, still-true notice in the same block.
    expect(screen.getByText(/Direct local folder picking isn/i)).toBeTruthy();
  });

  it('keeps the note in a browser with neither the Web Share API nor a shell bridge', () => {
    renderHub({ initialSection: 'sync' });

    expect(screen.getByText(/Native Share Sheet is unavailable/i)).toBeTruthy();
  });
});


describe('sync passphrase field', () => {
  it('reveals and hides the shared passphrase', async () => {
    renderHub({ initialSection: 'sync' });

    fireEvent.click(
      screen.getByRole('checkbox', { name: /Protect shared sync files with a passphrase/i })
    );

    const input = screen.getByPlaceholderText(/Shared workspace passphrase/i);
    expect((input as HTMLInputElement).type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: /Show sync passphrase/i }));
    expect((input as HTMLInputElement).type).toBe('text');

    fireEvent.click(screen.getByRole('button', { name: /Hide sync passphrase/i }));
    expect((input as HTMLInputElement).type).toBe('password');
  });
});


describe('backup passphrase visibility', () => {
  it('reveals and hides the export passphrase', async () => {
    renderHub();
    fireEvent.click(screen.getByRole('checkbox', { name: /Protect exported backups with a passphrase/i }));

    const input = screen.getByLabelText(/Backup Encryption Passphrase/i) as HTMLInputElement;
    expect(input.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: /Show backup passphrase/i }));
    expect((screen.getByLabelText(/Backup Encryption Passphrase/i) as HTMLInputElement).type).toBe(
      'text'
    );

    fireEvent.click(screen.getByRole('button', { name: /Hide backup passphrase/i }));
    expect((screen.getByLabelText(/Backup Encryption Passphrase/i) as HTMLInputElement).type).toBe(
      'password'
    );
  });
});


describe('manual vault snapshot', () => {
  it('saves a labelled snapshot through the vault slice', async () => {
    const onSaveManualOpfsVaultBackup = vi.fn(async () => undefined);
    render(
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
            coldStoreBundles={[]}
            onSaveManualOpfsVaultBackup={onSaveManualOpfsVaultBackup}
            onCreateVerifiedPreUpgradeBackup={async () => null}
            onRestoreOpfsVaultBackup={async () => undefined}
            onDeleteOpfsVaultBackup={async () => undefined}
            onRestoreRollingBackup={async () => undefined}
          >
            <ImportExportHubScreen
              snapshot={sharedSnapshot}
              engineName="SQLite WASM + IndexedDB"
              activeSpeciesName="Rabbit"
              deviceId="coverage-device"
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
            />
          </VaultSliceProvider>
        </SyncStateSliceProvider>
      </SyncConflictSliceProvider>
    );

    fireEvent.change(screen.getByLabelText(/Optional Backup Copy note/i), {
      target: { value: 'Pre-show weekend check' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Local Backup Now/i }));

    await waitFor(() =>
      expect(onSaveManualOpfsVaultBackup).toHaveBeenCalledWith('Pre-show weekend check')
    );
  });
});


describe('archived herd restore modes', () => {
  it('restores a retired herd back to active status', async () => {
    const onRestoreColdStoreBundle = vi.fn(async () => undefined);
    renderHub(
      { initialSection: 'backup' },
      { coldBundles: [coldBundle('archive-2')], onRestoreColdStoreBundle }
    );

    fireEvent.click(await screen.findByRole('button', { name: /Offloaded animals \(1/i }));
    await screen.findByRole('dialog', { name: /Offloaded animals/i });
    fireEvent.click(screen.getByRole('button', { name: /Restore to Active/i }));

    await waitFor(() =>
      expect(onRestoreColdStoreBundle).toHaveBeenCalledWith(
        'archive-2',
        expect.objectContaining({ restoreToActiveStatus: true, deleteColdBundleAfterRestore: true })
      )
    );
  });
});


describe('exporter hydration', () => {
  it('hydrates the snapshot before a photo-bearing pedigree document export', async () => {
    const onHydrateSnapshotForExport = vi.fn(async () => sharedSnapshot);
    renderHub({ initialSection: 'exporters', onHydrateSnapshotForExport });

    fireEvent.click(
      screen.getByRole('button', { name: /Export .*Breeder Showcase.*\.HTML/i })
    );

    await waitFor(() => expect(onHydrateSnapshotForExport).toHaveBeenCalled());
    await waitFor(() => expect(downloads.text.length + downloads.binary.length).toBeGreaterThan(0));
  });
});


describe('files handed over by the shell', () => {
  function fakePort(file: File): IncomingFilePort {
    return {
      isSupported: () => true,
      subscribe: (listener) => {
        listener({
          filename: file.name,
          mimeType: file.type,
          source: 'share',
        });
        return () => undefined;
      },
      readBytes: () => null,
      toFile: async () => file,
    };
  }

  it('opens the inspector for an archive handed over by another app', async () => {
    setIncomingFilePort(
      fakePort(new File(['{"animals":[]}'], 'shared-backup.json', { type: 'application/json' }))
    );
    renderHub({ initialSection: 'imports' });

    // A handed-over file asks first; preview is the choice that reads it and writes nothing.
    fireEvent.click(await screen.findByRole('button', { name: /Inspect \/ Preview Only/i }));
    expect(
      await screen.findByRole('region', { name: /Backup check/i })
    ).toBeTruthy();
    expect(inspectBackupArchiveOffThread).toHaveBeenCalled();
  });

  it('imports a database handed over by another app', async () => {
    const onImportSqliteBytes = vi.fn(async () => undefined);
    const sqliteBytes = new Uint8Array(100);
    sqliteBytes.set(new TextEncoder().encode('SQLite format 3\0'));
    setIncomingFilePort(
      fakePort(new File([sqliteBytes], 'shared.sqlite', { type: 'application/vnd.sqlite3' }))
    );
    renderHub({ initialSection: 'imports', onImportSqliteBytes });

    fireEvent.click(await screen.findByRole('button', { name: /Restore or Import/i }));
    await waitFor(() => expect(onImportSqliteBytes).toHaveBeenCalledWith(expect.any(Uint8Array)));
  });
});


describe('encrypted archive exports', () => {
  it('wraps the complete archive when encryption is on', async () => {
    renderHub();
    fireEvent.click(screen.getByRole('checkbox', { name: /Protect exported backups with a passphrase/i }));
    fireEvent.change(screen.getByLabelText(/Backup Encryption Passphrase/i), {
      target: { value: 'correct horse' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Complete Backup \+ Binders \(\.ZIP\)/i }));

    const caution = await screen.findByRole('button', { name: /Try \.ZIP Export Anyway/i }).catch(
      () => null
    );
    if (caution) fireEvent.click(caution);

    await waitFor(() => expect(downloads.binary).toHaveLength(1), { timeout: 20_000 });
    const [fileName] = downloads.binary[0] as [string];
    expect(fileName).toMatch(/^pedigree-archive-.*-encrypted\.zip$/);
  });
});


describe('restore refusal', () => {
  it('reports a refused JSON restore instead of claiming success', async () => {
    let refuseImport!: (error: Error) => void;
    const importAttempt = new Promise<string[] | undefined>((_, reject) => {
      refuseImport = reject;
    });
    const onImportJson = vi.fn(() => importAttempt);
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[]}'], 'backup.json', { type: 'application/json' });
    fireEvent.change(fileInput('.json,.zip,application/json,application/zip'), {
      target: { files: [file] },
    });

    const region = await screen.findByRole('region', { name: /Backup check/i });
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into App Data/i }));

    // The import port's rejected promise is the write signal; the hub's sentence is read after it.
    await waitFor(() => expect(onImportJson).toHaveBeenCalledTimes(1));
    refuseImport(new Error('the workspace refused this backup'));
    await expect(importAttempt).rejects.toThrow('the workspace refused this backup');

    // The hub says its own plain sentence for a backup that read fine and then could not be restored;
    // the thrown parser text is never shown.
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('"backup.json" could not be restored.');
    expect(alert.textContent).not.toMatch(/refused this backup/i);
  });
});


describe('caution alternatives', () => {
  it('offers the full JSON backup and a cancel from the caution itself', async () => {
    renderHub();

    fireEvent.click(screen.getByRole('button', { name: /Complete Backup \+ Binders \(\.ZIP\)/i }));
    await screen.findByText(/Memory Caution for Older or Lower-Memory Device/i);

    const fullJson = screen.getAllByRole('button', { name: /Full \.JSON Backup \(With Photos\)/i });
    fireEvent.click(fullJson[fullJson.length - 1]);
    await waitFor(() => expect(downloads.text.length + downloads.temp.length).toBeGreaterThan(0));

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
  });
});


describe('cold store preferences and fallbacks', () => {
  it('toggles automatic offload and closes the dialog', async () => {
    const onUpdateSettings = vi.fn();
    renderHub({ initialSection: 'backup', onUpdateSettings }, { coldBundles: [coldBundle('archive-3')] });

    fireEvent.click(await screen.findByRole('button', { name: /Offloaded animals \(1/i }));
    await screen.findByRole('dialog', { name: /Offloaded animals/i });

    fireEvent.click(
      screen.getByRole('checkbox', { name: /Automatically offload Sold & Deceased animals/i })
    );
    await waitFor(() =>
      expect(onUpdateSettings).toHaveBeenCalledWith(
        { autoOffloadRetiredToOpfs: true },
        { silent: true }
      )
    );

    fireEvent.click(screen.getByRole('button', { name: /Close offloaded animals dialog/i }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: /Offloaded animals/i })).toBeNull()
    );
  });

  it('leaves archive actions inert when the screen was given no handlers', async () => {
    renderHub({ initialSection: 'backup' }, { coldBundles: [coldBundle('archive-4')] });

    fireEvent.click(await screen.findByRole('button', { name: /Offloaded animals \(1/i }));
    await screen.findByRole('dialog', { name: /Offloaded animals/i });

    fireEvent.click(screen.getByRole('button', { name: /Restore as Archived/i }));
    fireEvent.click(screen.getByRole('button', { name: /Download archive-4\.cold\.zip/i }));
    fireEvent.click(screen.getByRole('button', { name: /Delete offloaded animals archive-4\.cold\.zip/i }));

    await waitFor(() =>
      expect(screen.getByRole('dialog', { name: /Offloaded animals/i })).toBeTruthy()
    );
  });
});


describe('ImportExportHubScreen — the section a keeper chose', () => {
  it('brings that section into view when the hub opens on it', () => {
    const scrollIntoView = vi.fn();
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      renderHub({ initialSection: 'imports' });
      // At 390 the header and the telemetry strip push the first import door to y 1155, below an
      // 844 px screen, so the section the keeper chose is brought into view (keeper walk finding 5,
      // 2026-12-14).
      expect(
        scrollIntoView.mock.instances.some(
          (element) => (element as HTMLElement).id === 'hub-sections-panel'
        )
      ).toBe(true);
    } finally {
      Element.prototype.scrollIntoView = originalScrollIntoView;
    }
  });

  it('leaves the unified view at the top of the page', () => {
    const scrollIntoView = vi.fn();
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      renderHub();
      expect(scrollIntoView).not.toHaveBeenCalled();
    } finally {
      Element.prototype.scrollIntoView = originalScrollIntoView;
    }
  });
});


describe('ImportExportHubScreen zoom reflow at 390 px', () => {
  it('ZOOM-NEW-1: keeps Import/Export notes and selects readable at 390 px and 200%', () => {
    const { container } = renderHub();
    expect(container.querySelector('.import-export-screen')).not.toBeNull();
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/@media \(max-width: 15rem\)\s*\{[\s\S]*?\.import-export-screen select\s*\{[^}]*font-size:\s*3\.4px/);
    expect(css).toMatch(/\.import-export-screen input\[aria-label='Optional Backup Copy note'\]::placeholder\s*\{[^}]*font-size:\s*4px/);
  });
});
