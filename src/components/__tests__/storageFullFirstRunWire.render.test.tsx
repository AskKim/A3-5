// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: STORAGE-FULL-OUTCOME-WIRE-1. Under a full quota, `Finish setup` on Getting
 * Started step 3 shows the storage-full alert with its own `Open Recovery & Backups` button, and
 * that button opens the Import / Export hub (Recovery & Backups).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One test on the real App shell wire: real `App`, real `GettingStartedScreen`, real
 * `completeGettingStartedAction` whose adapter write throws `QuotaExceededError`. The store mock
 * returns no `'storage-full'` value; the outcome comes from the real action.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildEmptyShellSnapshot } from '../../domain/models';
import type { GettingStartedChoice } from '../GettingStartedScreen';
import type { GettingStartedSaveOutcome } from '../../domain/onboarding';
import {
  completeGettingStartedAction,
  type SpeciesDataActionsDeps,
} from '../../hooks/workspaceStore/useSpeciesDataActions';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import App from '../../App';

const { mocks } = vi.hoisted(() => ({
  mocks: {
    route: 'home',
    setRoute: vi.fn<(route: string) => void>(),
    reportPersistenceFailure: vi.fn(),
  },
}));

vi.mock('@utils/lazyRoute', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/lazyRoute')>();
  const { GettingStartedScreen } = await import('../GettingStartedScreen');
  return {
    ...actual,
    lazyNamedRoute:
      (
        _importer: Parameters<typeof actual.lazyNamedRoute>[0],
        _exportName: string,
        label: string
      ) =>
        label === 'Getting Started'
          ? GettingStartedScreen
          : function RouteStub() {
              return <h1 data-testid="route-stub">{label}</h1>;
            },
    RouteLoadingFallback: () => null,
  };
});

vi.mock('../../hooks/useWorkspaceStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../hooks/useWorkspaceStore')>();
  const { buildEmptyShellSnapshot: buildEmpty } = await import('../../domain/models');
  const { activeDataFrom } = await import('./activeSpeciesDataFixture');
  const emptySnapshot = buildEmpty();
  const activeSpeciesData = activeDataFrom(emptySnapshot, emptySnapshot.speciesProfiles[0].name);

  const deps: SpeciesDataActionsDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: { current: emptySnapshot },
    deviceId: 'test-device',
    nextEntityRev: () => 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => '2026-12-25T12:00:00.000Z',
    recordOutboxOps: async () => undefined,
    reloadFromAdapter: async () => undefined,
    notify: vi.fn(),
    reportPersistenceFailure: mocks.reportPersistenceFailure,
    adapterRef: {
      current: {
        replaceSnapshot: async () => {
          throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
        },
      },
    },
    snapshot: emptySnapshot,
    saveSafetyRollingBackup: async () => undefined,
    photoCacheRef: { current: new BoundedPhotoDataCache(4) },
    selectedAnimalId: null,
    pedigreeAnimalId: null,
    setSelectedAnimalId: () => undefined,
    setPedigreeAnimalId: () => undefined,
    clearLocalSyncAndBackupReminderState: async () => undefined,
    hydrateSnapshotForExport: async () => emptySnapshot,
    recordBackupExport: async () => undefined,
    setPedigreeGenerations: () => undefined,
    setActiveSpeciesName: () => undefined,
    setRoute: () => undefined,
  };

  const values: Record<string, unknown> = {
    isLoading: false,
    snapshot: emptySnapshot,
    activeSpeciesName: emptySnapshot.speciesProfiles[0].name,
    activeSpeciesData,
    setRoute: mocks.setRoute,
    completeGettingStarted: (choice: GettingStartedChoice): Promise<GettingStartedSaveOutcome> =>
      completeGettingStartedAction(deps, choice),
    reportPersistenceFailure: mocks.reportPersistenceFailure,
    pendingCalendarSync: null,
    wipedRecoveryContext: null,
    errorMessage: '',
    pedigreeAnimalId: null,
    pedigreeGenerations: 4,
    selectedAnimalId: null,
    highlightedTaskId: null,
    highlightedCageId: null,
    preselectedGrowthAnimalIds: null,
    deviceId: 'test-device',
    syncOperations: [],
    backupSyncStatus: null,
    backupStatus: { detail: '', headline: '', showDismissibleBanner: false },
    cloudSyncState: { circuitBreaker: { tripped: false } },
    importConflictAlert: { conflictedCount: 0, message: '', speciesNames: [] },
    syncConflicts: [],
    opfsVaultBackups: [],
    rollingBackups: [],
    coldStoreBundles: [],
    storageStatus: null,
    cloudSyncBusy: false,
    pruneSyncWarning: null,
    statusMessage: '',
  };
  const noopCache = new Map<PropertyKey, () => void>();
  const store = new Proxy(values, {
    get(target, property) {
      if (property === 'route') return mocks.route;
      if (typeof property === 'string' && property in target) return target[property];
      if (typeof property === 'symbol') return undefined;
      if (!noopCache.has(property)) noopCache.set(property, () => undefined);
      return noopCache.get(property);
    },
  });
  return { ...actual, useWorkspaceStore: () => store };
});

Object.defineProperty(Element.prototype, 'scrollIntoView', {
  configurable: true,
  writable: true,
  value: vi.fn(),
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  mocks.route = 'home';
  window.history.replaceState({}, '', '/');
});

describe('STORAGE-FULL-OUTCOME-WIRE-1', () => {
  it('shows the storage-full alert through the real App wire and its own button opens the Recovery & Backups hub', async () => {
    mocks.setRoute.mockImplementation((route: string) => {
      mocks.route = route;
    });
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    await waitFor(() => expect(screen.queryByText(/Calculating sample herd size/i)).toBeNull());
    fireEvent.click(screen.getByRole('radio', { name: /Add your first animal/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Finish setup$/ }));

    const sentence = await screen.findByText(
      'Could not save your workspace to browser storage — storage is full. Free some space, or export a backup, then try again.'
    );
    expect(screen.getByRole('heading', { name: 'Choose how to start' })).toBeTruthy();
    expect(mocks.reportPersistenceFailure).toHaveBeenCalledWith(
      'finish workspace setup',
      expect.any(DOMException)
    );
    expect(mocks.setRoute).not.toHaveBeenCalled();

    const alertBox = sentence.closest('[role="alert"]') as HTMLElement;
    fireEvent.click(
      within(alertBox.parentElement as HTMLElement).getByRole('button', {
        name: 'Open Recovery & Backups',
      })
    );

    expect(mocks.setRoute).toHaveBeenCalledWith('importExport');
    await waitFor(() => expect(screen.getByTestId('route-stub').textContent).toBe('Import/Export'));
    expect(screen.queryByRole('heading', { name: 'Choose how to start' })).toBeNull();
  });
});
