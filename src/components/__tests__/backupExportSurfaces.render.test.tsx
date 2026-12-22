// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Backup/export surfaces: the Import & Export hub (backup + exporters workspaces) and the
 * diagnostics panel's health-check entry point. These are the screens a breeder uses to get
 * data out of the app, so the tests assert the visible contracts rather than internals.
 */

import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BUILTIN_NON_NATIVE_EXPORTERS } from '../../domain/exporters/registry';
import { analyzeWorkspaceDataHealth } from '../../domain/dataHealthCheck';
import { evaluateBackupStatus } from '../../domain/backupStatus';
import { makeAnimal, makeCompactSampleSnapshot, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { SyncConflictSliceProvider } from '../../hooks/workspaceStore/syncConflictSlice';
import { VaultSliceProvider } from '../../hooks/workspaceStore/vaultSlice';
import { SyncStateSliceProvider } from '../../hooks/workspaceStore/syncStateSlice';
import { DiagnosticsAndSupportPanel } from '../DiagnosticsAndSupportPanel';
import { ImportExportHubScreen } from '../ImportExportHubScreen';
import { useHubBackupActions, type useHubBackupActionsParams } from '../hub/useHubBackupActions';
import { getGenericTierStoragePolicy } from '../../engine/primitives/deviceCapabilityTiers';
import type { useAsyncSubmitLock } from '../../utils/useAsyncSubmitLock';
import { PENDING_KEEPER_ACTION_STORAGE_KEY } from '../../hooks/workspaceStore/pendingKeeperAction';

const downloadTextFileMock = vi.fn(
  async (_fileName: string, _content: string, _mimeType?: string) => undefined
);
const { downloadTempOpfsExportMock, buildCompleteZipMock } = vi.hoisted(() => ({
  downloadTempOpfsExportMock: vi.fn(),
  buildCompleteZipMock: vi.fn(),
}));

vi.mock('../../app/ports/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/offThreadWorkerClient')>();
  return {
    ...actual,
    buildCompleteBackupZipOffThread: buildCompleteZipMock,
    buildCompleteBackupZipToOpfsTmpOffThread: buildCompleteZipMock,
  };
});

/** Framework modules this file flips to `hidden`; the real predicate handles every other id. */
const { HIDDEN_MODULES, FORCED_ENABLED, DEFAULT_FORCED } = vi.hoisted(() => {
  const DEFAULT_FORCED = [
    'p2p-sync',
    'cloud-sync',
    'herdboss',
    'report-dto',
    'binder-export',
    'pedigree-cards',
  ] as const;
  return {
    DEFAULT_FORCED,
    HIDDEN_MODULES: new Set<string>(),
    // Switched off in the shipped build, so this suite forces them back on to test the surfaces they
    // add: the shared sync panel, the HerdBoss transfer bundle, the JSON report export and the share
    // card / breeder showcase cards. A hidden-id assertion does not belong in this file.
    FORCED_ENABLED: new Set<string>(DEFAULT_FORCED),
  };
});

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) => {
      if (HIDDEN_MODULES.has(id)) return false;
      return FORCED_ENABLED.has(id) || actual.isModuleEnabled(config, id);
    },
  };
});

vi.mock('../../utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: (...args: Parameters<typeof actual.downloadTextFile>) =>
      downloadTextFileMock(...args),
    downloadTempOpfsExport: (...args: Parameters<typeof actual.downloadTempOpfsExport>) =>
      downloadTempOpfsExportMock(...args),
  };
});

// `readEmergencySessionTrace` is the first call inside the guarded tail of `refreshDiagnostics`, so
// observing it proves whether a refresh that settled after unmount was applied or dropped. React
// itself cannot show this: an update on an unmounted root is a silent no-op.
const readEmergencyTraceSpy = vi.fn();

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return {
    ...actual,
    readEmergencySessionTrace: () => {
      readEmergencyTraceSpy();
      return actual.readEmergencySessionTrace();
    },
  };
});

afterEach(() => {
  // Unmount before jsdom teardown so deferred React work cannot run without a window.
  cleanup();
  HIDDEN_MODULES.clear();
  FORCED_ENABLED.clear();
  for (const id of DEFAULT_FORCED) FORCED_ENABLED.add(id);
  downloadTextFileMock.mockClear();
  readEmergencyTraceSpy.mockClear();
  downloadTempOpfsExportMock.mockClear();
  buildCompleteZipMock.mockReset();
  vi.restoreAllMocks();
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
  return store;
}

function renderHub(
  overrides: Partial<React.ComponentProps<typeof ImportExportHubScreen>> = {},
  backupStatus: ReturnType<typeof evaluateBackupStatus> | null = null
) {
  installLocalStorageShim();
  const snapshot = makeCompactSampleSnapshot();
  return render(
    <SyncConflictSliceProvider
      syncConflicts={[]}
      resolveSyncConflict={async () => undefined}
      dismissSyncConflict={async () => undefined}
    >
    <SyncStateSliceProvider
      backupStatus={backupStatus}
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
      onSaveManualOpfsVaultBackup={async () => undefined}
      onCreateVerifiedPreUpgradeBackup={async () => null}
      onRestoreOpfsVaultBackup={async () => undefined}
      onDeleteOpfsVaultBackup={async () => undefined}
      onRestoreRollingBackup={async () => undefined}
    >
    <ImportExportHubScreen
      snapshot={snapshot}
      engineName="SQLite WASM + IndexedDB"
      activeSpeciesName={snapshot.speciesProfiles[0]?.name ?? 'Rabbit'}
      deviceId="render-test-device"
      initialSection="exporters"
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

describe('ImportExportHubScreen backup & export workspaces', () => {
  it('opens on the exporters workspace and lists the built-in formats', () => {
    renderHub();

    expect(screen.getByRole('tab', { name: /03 · Exporters/i }).getAttribute('aria-selected')).toBe(
      'true'
    );
    for (const exporter of BUILTIN_NON_NATIVE_EXPORTERS.slice(0, 3)) {
      // Match each name literally, so a heading that gains punctuation still has to be found.
      const literal = exporter.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      expect(screen.getAllByText(new RegExp(literal, 'i')).length).toBeGreaterThan(0);
    }
  });

  it('gives each single-animal exporter its own Subject Animal picker and label', () => {
    renderHub();
    const pickers = screen.getAllByRole('combobox', { name: 'Subject Animal' });
    expect(pickers.length).toBeGreaterThanOrEqual(2);
    const ids = pickers.map((picker) => picker.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const picker of pickers) {
      expect(picker.id).toMatch(/-pedigree-animal-select-/);
      expect((picker as HTMLSelectElement).value).toBeTruthy();
    }
    const formalCard = screen.getByRole('heading', { name: 'Formal Pedigree' }).closest('article');
    const transferCard = screen.getByRole('heading', { name: 'Animal Transfer File' }).closest('article');
    expect(formalCard).not.toBeNull();
    expect(transferCard).not.toBeNull();
    expect(
      within(formalCard as HTMLElement).getByRole('combobox', { name: 'Subject Animal' })
    ).toBeTruthy();
    expect(
      within(transferCard as HTMLElement).getByRole('combobox', { name: 'Subject Animal' })
    ).toBeTruthy();
    expect(screen.queryByRole('combobox', { name: /Subject Animal Subject Animal/ })).toBeNull();
  });

  it('names the full backup Complete Backup in the exporters intro, not Complete Archive', () => {
    renderHub();

    expect(screen.getByText(/use Complete Backup \(\.ZIP\) in Backup/)).toBeTruthy();
    expect(screen.queryByText(/Complete Archive/)).toBeNull();
  });

  it('names the photo backup Photos Folder Backup in the imports intro, not Photos-Only', () => {
    renderHub({ initialSection: 'imports' });

    expect(screen.getByText(/Complete Backup or Photos Folder Backup/)).toBeTruthy();
    expect(screen.queryByText(/Photos-Only/)).toBeNull();
  });

  it('prints on the hub a sentence that does not send a keeper to the hub', () => {
    const nowMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('real-1', { updatedAt: '2026-06-14T11:00:00.000Z' })],
    });
    const status = evaluateBackupStatus(snapshot, null, nowMs, 0);

    renderHub({ initialSection: 'backup', snapshot }, status);

    expect(screen.getByText(/Press Complete Backup \(\.ZIP\) below/)).toBeTruthy();
    expect(screen.queryByText(/Import \/ Export Hub → Complete Backup/)).toBeNull();
    expect(screen.getByRole('button', { name: /Complete Backup/i })).toBeTruthy();
  });

  it('says there is nothing to export for kindling on a herd with no litters and writes no file', async () => {
    downloadTextFileMock.mockClear();
    renderHub({ initialSection: 'exporters', snapshot: makeEmptySnapshot() });

    const card = screen
      .getByRole('heading', { name: /Litter Records Spreadsheet/i })
      .closest('article');
    expect(card).not.toBeNull();
    fireEvent.click(within(card as HTMLElement).getByRole('button', { name: /Export .*\.CSV/i }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Nothing to export: no litters for Rabbit yet.');
    expect(downloadTextFileMock).not.toHaveBeenCalled();
  });

  it('switches to the system backup workspace and shows the backup status card', () => {
    renderHub();

    fireEvent.click(screen.getByRole('tab', { name: /01 · System Backup/i }));

    expect(
      screen.getByRole('tab', { name: /01 · System Backup/i }).getAttribute('aria-selected')
    ).toBe('true');
    expect(screen.getAllByText(/Backup Status/i).length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/Protected & Current|Off-device backup recommended|Ready/i).length
    ).toBeGreaterThan(0);
  });

  it('switches to the imports workspace and keeps the native restore entry point visible', () => {
    renderHub();

    fireEvent.click(screen.getByRole('tab', { name: /02 · Imports/i }));

    expect(screen.getByRole('tab', { name: /02 · Imports/i }).getAttribute('aria-selected')).toBe(
      'true'
    );
    expect(screen.getAllByText(/Import|Restore/i).length).toBeGreaterThan(0);
  });

  it('executes the CSV exporter end to end and hands the file to the download layer', async () => {
    renderHub();
    const snapshot = makeCompactSampleSnapshot();
    const sampleAnimal = snapshot.animals[0];
    const csvCard = screen.getByRole('heading', { name: /^Herd$/i }).closest('article');
    expect(csvCard).not.toBeNull();

    fireEvent.click(within(csvCard as HTMLElement).getByRole('button', { name: /Export .*\.CSV/i }));

    await waitFor(() => expect(downloadTextFileMock).toHaveBeenCalledTimes(1));
    const [fileName, content, mimeType] = downloadTextFileMock.mock.calls[0];
    expect(fileName).toMatch(/\.csv$/i);
    expect(mimeType).toContain('text/csv');
    // RFC-4180 payload: UTF-8 BOM, human-readable header row, and a real animal from the workspace.
    expect(content.startsWith('\uFEFF')).toBe(true);
    expect(content).toMatch(/Species/);
    expect(content).toContain(sampleAnimal.tattoo || sampleAnimal.name);
    await waitFor(() => expect(screen.getByRole('status').textContent).toBeTruthy());
  });

  it('shows a neutral status, not a silent no-op, when the folder picker is dismissed', async () => {
    const picker = vi.fn(async () => {
      throw new DOMException('The user aborted a request.', 'AbortError');
    });
    Object.defineProperty(window, 'showDirectoryPicker', {
      value: picker,
      configurable: true,
      writable: true,
    });
    try {
      renderHub({ initialSection: 'sync' });
      fireEvent.click(screen.getByRole('button', { name: /Sync Local Shared Folder/i }));

      const note = await screen.findByText(/Folder not connected/i);
      expect(note.closest('[role="status"]')).not.toBeNull();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(picker).toHaveBeenCalledTimes(1);
    } finally {
      delete (window as { showDirectoryPicker?: unknown }).showDirectoryPicker;
    }
  });

  it('reports the active species and engine it is exporting from', () => {
    renderHub();
    expect(screen.getAllByText(/SQLite WASM \+ IndexedDB/).length).toBeGreaterThan(0);
  });
});

describe('ImportExportHubScreen framework-module gating', () => {
  it('drops one exporter family at a time and keeps its neighbours', () => {
    HIDDEN_MODULES.add('csv-exporter');
    renderHub();
    expect(screen.queryAllByRole('heading', { name: /^Herd$/i })).toHaveLength(0);
    expect(
      screen.queryAllByRole('heading', { name: /Breed Registry & Show Worksheets/i })
    ).toHaveLength(0);
    expect(screen.getAllByRole('heading', { name: /^Formal Pedigree$/i }).length).toBe(1);
    cleanup();

    HIDDEN_MODULES.clear();
    HIDDEN_MODULES.add('pedigree-print');
    renderHub();
    expect(screen.queryAllByRole('heading', { name: /^Formal Pedigree$/i })).toHaveLength(0);
    expect(screen.getAllByRole('heading', { name: /^Herd$/i }).length).toBe(1);
    cleanup();

    HIDDEN_MODULES.clear();
    HIDDEN_MODULES.add('pedigree-cards');
    renderHub();
    expect(screen.queryAllByRole('heading', { name: /Shareable Pedigree Card/i })).toHaveLength(0);
    expect(screen.queryAllByRole('heading', { name: /Breeder Showcase/i })).toHaveLength(0);
    expect(screen.getAllByRole('heading', { name: /Printable Binder/i }).length).toBe(1);
    cleanup();

    HIDDEN_MODULES.clear();
    HIDDEN_MODULES.add('binder-export');
    renderHub();
    expect(screen.queryAllByRole('heading', { name: /Printable Binder/i })).toHaveLength(0);
    expect(screen.getAllByRole('heading', { name: /Shareable Pedigree Card/i }).length).toBe(1);
    cleanup();

    HIDDEN_MODULES.clear();
    HIDDEN_MODULES.add('report-dto');
    renderHub();
    expect(
      screen.queryAllByRole('heading', { name: /Normalized Species Report DTO/i })
    ).toHaveLength(0);
    expect(screen.getAllByRole('heading', { name: /Printable Binder/i }).length).toBe(1);
    cleanup();

    HIDDEN_MODULES.clear();
    HIDDEN_MODULES.add('herdboss');
    renderHub();
    expect(
      screen.queryAllByRole('heading', { name: /HerdBoss Transfer Tables/i })
    ).toHaveLength(0);
    expect(screen.getAllByRole('heading', { name: /^Herd$/i }).length).toBe(1);
    cleanup();

    HIDDEN_MODULES.clear();
    HIDDEN_MODULES.add('ics-calendar');
    renderHub();
    expect(
      screen.queryAllByRole('heading', { name: /Tasks & Breeding Calendar/i })
    ).toHaveLength(0);
    expect(screen.getAllByRole('heading', { name: /Normalized Species Report DTO/i }).length).toBe(1);
  });

  it('removes the whole exporters workspace once no export format module is active', () => {
    for (const moduleId of [
      'csv-exporter',
      'pedigree-print',
      'pedigree-cards',
      'binder-export',
      'report-dto',
      'ics-calendar',
      'herdboss',
    ]) {
      HIDDEN_MODULES.add(moduleId);
    }
    renderHub();

    expect(screen.queryByRole('tab', { name: /03 · Exporters/i })).toBeNull();
    expect(screen.queryByRole('heading', { name: /Exporters \(Non-Native Formats\)/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Printable Reports/i })).toBeNull();
    // The other workspaces are untouched, so the hub still has somewhere to land.
    expect(screen.getByRole('tab', { name: /01 · System Backup/i })).toBeTruthy();
  });

  it('keeps every native JSON, ZIP and SQLite door with all format modules off', () => {
    for (const moduleId of [
      'herdboss',
      'csv-importer',
      'csv-exporter',
      'pedigree-print',
      'pedigree-cards',
      'binder-export',
      'report-dto',
      'ics-calendar',
      'ocr-parser',
    ]) {
      HIDDEN_MODULES.add(moduleId);
    }

    renderHub({ initialSection: 'imports' });
    expect(screen.getByRole('button', { name: /Merge \(\.JSON \/ \.ZIP\)/i })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Restore \/ Replace \(\.JSON \/ \.ZIP\)/i })
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Replace Workspace (.SQLITE)' })).toBeTruthy();
    // The roster CSV door belongs to the CSV reader module, so it leaves with it.
    expect(screen.queryByRole('button', { name: /Import Herd \(\.CSV\)/i })).toBeNull();
    // No external import surface survives its module.
    expect(screen.queryByText(/Import from a file/i)).toBeNull();
    expect(screen.queryByText(/Offline Paper & PDF Pedigree Scanner/i)).toBeNull();
    cleanup();

    renderHub({ initialSection: 'backup' });
    // No format module is on, so the archive may not promise a binder it will not write; the
    // spreadsheet is a native records door, so it stays.
    expect(screen.queryByRole('button', { name: /Complete Backup \+ Binders/i })).toBeNull();
    expect(screen.getByRole('button', { name: /Complete Backup \(\.ZIP\)/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Herd \(\.CSV\)/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Database Only \(\.JSON, Skip Photos\)/i })
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: /Download Raw \.SQLITE DB/i })).toBeTruthy();
    // With every format module off the hub still has its native workspaces and no exporter grid.
    expect(screen.getByRole('tab', { name: /01 · System Backup/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /02 · Imports/i })).toBeTruthy();
    expect(screen.queryByRole('tab', { name: /03 · Exporters/i })).toBeNull();
  });

  it('drops the peer-delta workspace and its sync tab when nothing syncs any more', () => {
    FORCED_ENABLED.delete('p2p-sync');
    FORCED_ENABLED.delete('cloud-sync');
    renderHub({ initialSection: 'sync' });

    expect(screen.queryByRole('tab', { name: /Sync \/ Multi-Device/i })).toBeNull();
    expect(screen.queryByText(/Merge Peer Delta Files/i)).toBeNull();
    expect(screen.queryByText(/Share \/ Export Device Delta/i)).toBeNull();
  });

  it('keeps the cloud side when only peer sync is hidden', () => {
    FORCED_ENABLED.delete('p2p-sync');
    renderHub({ initialSection: 'sync' });

    expect(screen.getByRole('tab', { name: /Sync \/ Multi-Device/i })).toBeTruthy();
    expect(screen.queryByText(/Merge Peer Delta Files/i)).toBeNull();
  });

  it('drops the backup vault panel and its telemetry tile with `backup-vault`', () => {
    HIDDEN_MODULES.add('backup-vault');
    renderHub({ initialSection: 'backup' });

    expect(screen.queryByText(/Unified Local Backup Vault/i)).toBeNull();
    expect(screen.queryByText(/^Local Backup Vault$/i)).toBeNull();
    // The native Timestamped Full Backup export is the app's own disaster recovery, not a module.
    expect(screen.getAllByText(/Timestamped Full Backup/i).length).toBeGreaterThan(0);
  });

  it('drops the OCR scanner and external importer panels with their modules', () => {
    HIDDEN_MODULES.add('ocr-parser');
    renderHub({ initialSection: 'imports' });
    expect(screen.queryByText(/Offline Paper & PDF Pedigree Scanner/i)).toBeNull();
    expect(screen.getAllByText(/Import from a file/i).length).toBeGreaterThan(0);
    cleanup();

    HIDDEN_MODULES.clear();
    for (const moduleId of ['csv-importer', 'herdboss']) {
      HIDDEN_MODULES.add(moduleId);
    }
    renderHub({ initialSection: 'imports' });
    expect(screen.queryByText(/Import from a file/i)).toBeNull();
    // OCR stages into the importer queue, so it leaves with the importers it feeds.
    expect(screen.queryByText(/Offline Paper & PDF Pedigree Scanner/i)).toBeNull();
  });

  it('offers one external importer per active module, HerdBoss apart from spreadsheets', () => {
    HIDDEN_MODULES.add('herdboss');
    renderHub({ initialSection: 'imports' });
    expect(
      within(screen.getByRole('combobox', { name: /File type/i })).queryByRole('option', {
        name: /HerdBoss/i,
      })
    ).toBeNull();
    expect(
      within(screen.getByRole('combobox', { name: /File type/i })).getAllByRole('option', {
        name: /Spreadsheet or backup file/i,
      }).length
    ).toBe(1);
    cleanup();

    HIDDEN_MODULES.clear();
    HIDDEN_MODULES.add('csv-importer');
    renderHub({ initialSection: 'imports' });
    expect(
      within(screen.getByRole('combobox', { name: /File type/i })).queryByRole('option', {
        name: /Spreadsheet or backup file/i,
      })
    ).toBeNull();
    // HerdBoss import keeps working without the spreadsheet importer module.
    expect(
      within(screen.getByRole('combobox', { name: /File type/i })).getAllByRole('option', {
        name: /HerdBoss/i,
      }).length
    ).toBe(1);
    expect(screen.getAllByText(/Import from a file/i).length).toBeGreaterThan(0);
  });
});

function renderDiagnostics(
  overrides: Partial<React.ComponentProps<typeof DiagnosticsAndSupportPanel>> = {}
) {
  installLocalStorageShim();
  const snapshot = makeCompactSampleSnapshot();
  return render(
    <DiagnosticsAndSupportPanel
      snapshot={snapshot}
      onScanDatabaseHealth={async () => analyzeWorkspaceDataHealth(snapshot)}
      onRepairDatabaseHealth={vi.fn(async () => null)}
      onResetDatabaseConnection={vi.fn(async () => undefined)}
      onPurgeCorruptedCaches={vi.fn(async () => ({
        cachesCleared: 0,
        serviceWorkersUnregistered: 0,
        backupFilename: null,
      }))}
      visibleSections="maintenance"
      {...overrides}
    />
  );
}

describe('HALF-WRITE-NOTICE-1 Complete Backup (.ZIP) pending mark', () => {
  function deferred<T>() {
    let resolve!: (value: T) => void;
    let reject!: (reason: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  }

  function makeParams(overrides: Partial<useHubBackupActionsParams> = {}): useHubBackupActionsParams {
    const lock: ReturnType<typeof useAsyncSubmitLock> = {
      isSubmitting: false,
      isLockedNow: () => false,
      runLocked: async <T,>(fn: () => Promise<T> | T) => ({ skipped: false, value: await fn() }),
    };
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    return {
      activeDeviceTier: 3,
      activeTierPolicy: getGenericTierStoragePolicy(3),
      allPhotos: [],
      archiveExportLock: lock,
      backupExportPassphrase: '',
      encryptBackupExport: false,
      heavyZipGate: { requiresConfirmation: false, title: '', body: '', advice: '' },
      includeBinders: false,
      loadColdStoreBundlesForExport: async () => ({ bundles: [], unreadableCount: 0 }),
      pendingRestoreInspection: null,
      pendingRestorePassphrasePrompt: null,
      restoreCommitLock: lock,
      setBackupError: vi.fn(),
      setBackupFeedback: vi.fn(),
      setImportError: vi.fn(),
      setImportFeedback: vi.fn(),
      setPendingHeavyZipExport: vi.fn(),
      setPendingLargeRestore: vi.fn(),
      setPendingRestoreInspection: vi.fn(),
      setPendingRestorePassphrasePrompt: vi.fn(),
      setRestoreInspectBusy: vi.fn(),
      setZipExportBusy: vi.fn(),
      sqliteExportLock: lock,
      onImportBackupArchive: async () => undefined,
      snapshot,
      onImportSqliteBytes: async () => undefined,
      onImportJson: async () => undefined,
      onExportSqliteBytes: async () => null,
      recordBackupExport: vi.fn(async () => undefined),
      ...overrides,
    };
  }

  const archiveShape = {
    opfsTempFileName: 'tmp.zip',
    byteSize: 10,
    animalCount: 1,
    photoCount: 0,
    binderCount: 0,
    skippedPhotoCount: 0,
  };

  it('writes the mark before the worker build, awaits recordBackupExport, and clears on success', async () => {
    installLocalStorageShim();
    const build = deferred<typeof archiveShape>();
    buildCompleteZipMock.mockReturnValueOnce(build.promise);
    const record = deferred<void>();
    const recordBackupExport = vi.fn(() => record.promise);
    downloadTempOpfsExportMock.mockResolvedValueOnce(undefined);
    const { result } = renderHook(() =>
      useHubBackupActions(makeParams({ recordBackupExport }))
    );

    let run!: Promise<void>;
    act(() => {
      run = result.current.handleDownloadCompleteZip(true);
    });
    await waitFor(() => expect(buildCompleteZipMock).toHaveBeenCalledTimes(1));
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toContain('"action":"backup"');

    await act(async () => {
      build.resolve(archiveShape);
      await Promise.resolve();
    });
    await waitFor(() => expect(recordBackupExport).toHaveBeenCalledWith('zip', expect.any(String)));
    // recordBackupExport is awaited: the mark stays until the last-backup record settles.
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toContain('"action":"backup"');

    await act(async () => {
      record.resolve();
      await run;
    });
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  });

  it('clears the mark when the worker rejects and keeps the error line', async () => {
    installLocalStorageShim();
    const build = deferred<typeof archiveShape>();
    buildCompleteZipMock.mockReturnValueOnce(build.promise);
    const params = makeParams();
    const setBackupError = params.setBackupError as ReturnType<typeof vi.fn>;
    const { result } = renderHook(() => useHubBackupActions(params));

    let run!: Promise<void>;
    act(() => {
      run = result.current.handleDownloadCompleteZip(true);
    });
    await waitFor(() => expect(buildCompleteZipMock).toHaveBeenCalledTimes(1));
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toContain('"action":"backup"');

    await act(async () => {
      build.reject(new Error('worker died'));
      await run;
    });
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
    expect(setBackupError).toHaveBeenCalled();
  });

  it('leaves no mark for another backup or export button', async () => {
    installLocalStorageShim();
    const { result } = renderHook(() => useHubBackupActions(makeParams()));
    await act(async () => {
      await result.current.handleDownloadPhotosOnlyZip(true);
    });
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
    expect(buildCompleteZipMock).not.toHaveBeenCalled();
  });
});

describe('DiagnosticsAndSupportPanel export & repair entry points', () => {
  it('runs the database health scan and renders the all-clear verdict', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const onScanDatabaseHealth = vi.fn(async () => analyzeWorkspaceDataHealth(snapshot));
    renderDiagnostics({ snapshot, onScanDatabaseHealth });

    fireEvent.click(screen.getByRole('button', { name: /Scan Herd & DB Health/i }));

    await waitFor(() => expect(onScanDatabaseHealth).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getAllByText(/All Clear|structural issue/i).length).toBeGreaterThan(0)
    );
  });

  it('keeps the destructive repair action out of reach when nothing is auto-repairable', async () => {
    renderDiagnostics();

    fireEvent.click(screen.getByRole('button', { name: /Scan Herd & DB Health/i }));

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /Auto-Repair/i })).toBeNull()
    );
  });

  it('drops a diagnostics refresh that resolves after the panel unmounts', async () => {
    // CI failed this file with `window is not defined`: the mount refresh awaited its log reads,
    // the panel unmounted first, and the late result was applied into a torn-down jsdom document.
    // Unmounting in the same tick keeps those reads in flight, so this asserts the refresh is
    // dropped rather than applied — the behaviour that used to dispatch the fatal update.
    readEmergencyTraceSpy.mockClear();

    const { unmount } = renderDiagnostics();
    unmount();

    // Two macrotasks: the first lets the deferred log reads settle, the second catches anything
    // they scheduled behind them.
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(readEmergencyTraceSpy).not.toHaveBeenCalled();
  });
});
