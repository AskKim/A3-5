// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * EVANS-READER-1 part 2 row 1: the Evans XML entry in the Import/Export File type picker, behind the
 * hidden `evans` module (Bea's 2026-12-21 ruling). The mock turns `evans` on for the first case and
 * off for the second, so the test proves the entry is offered only while its own module is on.
 */
import 'fake-indexeddb/auto';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { SyncConflictSliceProvider } from '../../hooks/workspaceStore/syncConflictSlice';
import { VaultSliceProvider } from '../../hooks/workspaceStore/vaultSlice';
import { SyncStateSliceProvider } from '../../hooks/workspaceStore/syncStateSlice';
import { ImportExportHubScreen } from '../ImportExportHubScreen';

const { HIDDEN_MODULES } = vi.hoisted(() => ({ HIDDEN_MODULES: new Set<string>() }));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) => {
      if (HIDDEN_MODULES.has(id)) return false;
      if (id === 'evans') return true;
      return actual.isModuleEnabled(config, id);
    },
  };
});

afterEach(() => {
  cleanup();
  HIDDEN_MODULES.clear();
});

function renderHub(initialSection: 'imports' | 'exporters' = 'imports') {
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
  const snapshot = makeCompactSampleSnapshot();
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
            initialSection={initialSection}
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
}

describe('Evans XML entry behind the evans module', () => {
  it('offers the Evans XML export in the file type picker while the evans module is on', () => {
    renderHub();
    expect(
      within(screen.getByRole('combobox', { name: /File type/i })).getAllByRole('option', {
        name: /Evans XML/i,
      }).length
    ).toBe(1);
  });

  it('does not offer the Evans XML export once the evans module is hidden', () => {
    HIDDEN_MODULES.add('evans');
    renderHub();
    expect(
      within(screen.getByRole('combobox', { name: /File type/i })).queryByRole('option', {
        name: /Evans XML/i,
      })
    ).toBeNull();
  });

  it('names the Evans XML export heading once and shows the ExportedData XML target row', () => {
    renderHub('exporters');
    const heading = screen.getByRole('heading', { name: 'Evans XML export' });
    const card = heading.closest('article');
    expect(card).not.toBeNull();
    expect(within(card as HTMLElement).getAllByText('Evans XML export')).toEqual([heading]);
    expect(within(card as HTMLElement).getByText('ExportedData XML')).toBeTruthy();
  });
});
