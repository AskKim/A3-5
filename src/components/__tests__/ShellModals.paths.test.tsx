// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shell overlay callbacks: the storage warning door, safe-mode banner tools, recovery modal
 * callback props, lazy banner loaders and the error-boundary routes back home.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AppShellModals,
  PwaInstallBanner,
  type AppShellModalDeps,
} from '../ShellModals';
import { makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { ROUTES } from '../routes';
import {
  clearStorageWarning,
  reportStorageWarning,
  STORAGE_WARNING_TEXT,
} from '@engine/storage/storageWatch';

const state = vi.hoisted(() => ({ throwMode: '' }));

vi.mock('../CalendarIntegrationModals', () => ({
  CalendarSyncConfirmModal: () => {
    if (state.throwMode === 'calendar') throw new Error('calendar boom');
    return <div role="dialog" aria-label="Calendar Sync">Calendar sync</div>;
  },
}));

vi.mock('../HelpDocumentationModal', () => ({
  HelpDocumentationModal: ({ onClose }: { onClose: () => void }) => {
    if (state.throwMode === 'docs') throw new Error('docs boom');
    return (
      <div role="dialog" aria-label="Documentation">
        <button type="button" onClick={onClose}>Close docs</button>
      </div>
    );
  },
}));

vi.mock('../WipedStorageRecoveryModal', () => ({
  WipedStorageRecoveryModal: ({
    onRestoreColdBundle,
    onImportArchiveReplace,
    onImportJsonReplace,
  }: {
    onRestoreColdBundle: (key: string) => Promise<unknown> | unknown;
    onImportArchiveReplace: (bytes: Uint8Array, fileName: string) => Promise<unknown> | unknown;
    onImportJsonReplace: (jsonText: string) => Promise<unknown> | unknown;
  }) => {
    if (state.throwMode === 'wiped') throw new Error('wiped boom');
    return (
      <div role="dialog" aria-label="Storage Recovery">
        <button type="button" onClick={() => onRestoreColdBundle('cold-key')}>Restore cold</button>
        <button type="button" onClick={() => onImportArchiveReplace(new Uint8Array([1]), 'backup.zip')}>
          Import archive
        </button>
        <button type="button" onClick={() => onImportJsonReplace('{"a":1}')}>Import json</button>
      </div>
    );
  },
}));

vi.mock('../HealthReferencePanel', () => ({
  HealthReferenceModal: () => {
    if (state.throwMode === 'health') throw new Error('health boom');
    return <div role="dialog" aria-label="Health Reference Library">Health reference</div>;
  },
}));

vi.mock('../ShortcutsHelpDialog', () => ({
  ShellBanner: ({ onOpenDeveloperTools }: { onOpenDeveloperTools: () => void }) => (
    <button type="button" onClick={onOpenDeveloperTools}>Open Developer Tools</button>
  ),
  ShortcutsHelpDialog: () => {
    if (state.throwMode === 'shortcuts') throw new Error('shortcuts boom');
    return <div role="dialog" aria-label="Shortcuts">Shortcuts</div>;
  },
}));

afterEach(() => {
  cleanup();
  state.throwMode = '';
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  clearStorageWarning();
  vi.clearAllMocks();
});

function makeShellDeps(overrides: Partial<AppShellModalDeps> = {}): AppShellModalDeps {
  const snapshot = makeEmptySnapshot({
    settings: makeSettings({ setupCompletedAt: '2026-01-15T12:00:00.000Z' }),
    speciesProfiles: [makeSpeciesProfile('Rabbits'), makeSpeciesProfile('Sheep')],
  });
  const deps: AppShellModalDeps = {
    activeSpeciesName: 'Rabbits',
    calendarModuleEnabled: false,
    healthReferenceSection: null,
    setHealthReferenceSection: vi.fn(),
    herdPickerModalRef: { current: null },
    isOnline: true,
    openHealthReference: undefined,
    setRoute: vi.fn(),
    shortcutsModalRef: { current: null },
    showHelpDocs: false,
    setShowHelpDocs: vi.fn(),
    showHerdSpeciesPicker: false,
    setShowHerdSpeciesPicker: vi.fn(),
    showShortcutsHelp: false,
    setShowShortcutsHelp: vi.fn(),
    snapshot,
    store: {
      pendingCalendarSync: null,
      cancelPendingCalendarSync: vi.fn(),
      googleAuthConnected: false,
      googleUserEmail: '',
      googleSyncBusy: false,
      connectGoogleCalendar: vi.fn(),
      confirmGoogleCalendarSync: vi.fn(),
      fallbackPendingCalendarSyncToIcs: vi.fn(),
      wipedRecoveryContext: null,
      coldStoreBundles: [],
      rollingBackups: [],
      restoreLatestOpfsOnWipedRecovery: vi.fn(),
      restoreRollingBackupByKey: vi.fn(),
      restoreColdStoreBundle: vi.fn(),
      importJsonBackup: vi.fn(),
      importBackupArchiveBytes: vi.fn(),
      importSqliteBytes: vi.fn(),
      startFreshAfterWipedRecovery: vi.fn(),
      startOverEmptyAfterWipedRecovery: vi.fn(),
      selectSpeciesWorkspace: vi.fn(),
      hydrateSnapshotForExport: vi.fn(async () => snapshot),
      setSelectedAnimalId: vi.fn(),
      setHighlightedTaskId: vi.fn(),
      openAllSpeciesMemo: vi.fn(),
    },
  };
  return { ...deps, ...overrides };
}

describe('AppShellModals paths', () => {
  it('uses the server snapshot and renders no overlays server side', () => {
    expect(typeof renderToString(<AppShellModals deps={makeShellDeps()} />)).toBe('string');
  });

  it('routes the storage warning door to import/export and opens developer tools from the safe banner', async () => {
    reportStorageWarning('write-refused', STORAGE_WARNING_TEXT['write-refused']);
    setSandboxModuleOverride('read-only-safe-mode', 'active');
    resetSandboxModuleOverridesCache();
    const deps = makeShellDeps();
    render(<AppShellModals deps={deps} />);

    fireEvent.click(screen.getByRole('button', { name: 'Open Recovery & Backups' }));
    expect(deps.setRoute).toHaveBeenCalledWith(ROUTES.importExport);

    fireEvent.click(await screen.findByRole('button', { name: 'Open Developer Tools' }));
    expect(deps.setRoute).toHaveBeenCalledWith(ROUTES.development);
  });

  it('calls the recovery modal callbacks through the shell wiring', async () => {
    const deps = makeShellDeps({
      store: {
        ...makeShellDeps().store,
        wipedRecoveryContext: {
          detected: true,
          reason: 'sentinel',
          sentinel: null,
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 0,
        },
      },
    });
    render(<AppShellModals deps={deps} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Restore cold' }));
    expect(deps.store.restoreColdStoreBundle).toHaveBeenCalledWith('cold-key');
    fireEvent.click(screen.getByRole('button', { name: 'Import archive' }));
    expect(deps.store.importBackupArchiveBytes).toHaveBeenCalledWith(
      new Uint8Array([1]),
      'backup.zip',
      'replace'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Import json' }));
    expect(deps.store.importJsonBackup).toHaveBeenCalledWith('{"a":1}', 'replace');
  });

  it('loads the lazy install banner entry', async () => {
    const view = render(
      <PwaInstallBanner visible={false} isIos={false} canPromptInstall={false} onInstall={vi.fn()} />
    );
    await waitFor(() => expect(view.container.textContent).toBe(''));
  });

  it.each([
    ['calendar', {
      calendarModuleEnabled: true,
      store: {
        ...makeShellDeps().store,
        pendingCalendarSync: { tasks: [], filenameHint: 'chores' },
      },
    }, ROUTES.home],
    ['wiped', {
      store: {
        ...makeShellDeps().store,
        wipedRecoveryContext: {
          detected: true,
          reason: 'sentinel',
          sentinel: null,
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 0,
        },
      },
    }, ROUTES.home],
    ['health', { healthReferenceSection: 'all' as const, openHealthReference: vi.fn() }, null],
    ['docs', { showHelpDocs: true }, null],
    ['shortcuts', { showShortcutsHelp: true }, null],
  ])('routes %s overlay failures back home from the error boundary', async (mode, overrides, expectedRoute) => {
    state.throwMode = mode;
    const deps = makeShellDeps(overrides as Partial<AppShellModalDeps>);
    render(<AppShellModals deps={deps} />);

    const back = await screen.findByRole('button', { name: 'Back to Home' });
    fireEvent.click(back);
    if (mode === 'calendar') {
      expect(deps.store.cancelPendingCalendarSync).toHaveBeenCalledTimes(1);
    } else if (expectedRoute) {
      expect(deps.setRoute).toHaveBeenCalledWith(expectedRoute);
    } else if (mode === 'health') {
      expect(deps.setHealthReferenceSection).toHaveBeenCalledWith(null);
    } else if (mode === 'docs') {
      expect(deps.setShowHelpDocs).toHaveBeenCalledWith(false);
    } else {
      expect(deps.setShowShortcutsHelp).toHaveBeenCalledWith(false);
    }
  }, 20000);
});
