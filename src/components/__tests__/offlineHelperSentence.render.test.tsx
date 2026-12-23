// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When a newer offline helper was downloaded, the shell shows one plain
 * sentence under 15 words and does not say an update has finished.
 * PART 2 — FOR AI / DEVELOPERS: OFFLINE-SW-BROWSER-UPDATE-1 render proof on the keeper shell.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../../App';


vi.mock('../../storage/pwaUpdateManager', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/pwaUpdateManager')>();
  return {
    ...actual,
    usePwaUpdateStatus: () => ({
      state: {
        updateAvailable: false,
        offlineReady: true,
        applying: false,
        applyError: null,
        dismissed: false,
        policy: 'auto',
        checking: false,
        lastCheckedAtIso: null,
        remoteVersion: null,
        remoteStatus: null,
        gateDecision: null,
        preUpgradeBackupVerified: false,
        offlineHelperDownloaded: true,
      },
      applyUpdate: vi.fn(async () => true),
      dismissUpdate: vi.fn(),
      setPolicy: vi.fn(),
      checkNow: vi.fn(async () => 'checked' as const),
      markBackupVerified: vi.fn(),
    }),
  };
});

vi.mock('@utils/lazyRoute', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/lazyRoute')>();
  return {
    ...actual,
    lazyNamedRoute: () =>
      function RouteStub() {
        return <div data-testid="route-stub" />;
      },
    RouteLoadingFallback: () => null,
  };
});

vi.mock('../../hooks/useWorkspaceStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../hooks/useWorkspaceStore')>();
  const { buildFullPredefinedSampleSnapshot } = await import('../../domain/sampleData');
  const { activeDataFrom } = await import('./activeSpeciesDataFixture');
  const snapshot = buildFullPredefinedSampleSnapshot();
  const values: Record<string, unknown> = {
    isLoading: false,
    snapshot,
    activeSpeciesName: snapshot.speciesProfiles[0].name,
    activeSpeciesData: activeDataFrom(snapshot, snapshot.speciesProfiles[0].name),
    route: 'home',
    setRoute: vi.fn(),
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
    backupStatus: { detail: '', detailOnHub: '', headline: '', showDismissibleBanner: false },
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
});

describe('newer offline helper sentence', () => {
  it('shows one plain sentence under 15 words and never says an update has finished', async () => {
    render(<App />);

    const sentence = await screen.findByText('A newer offline helper was downloaded.');
    expect(sentence.closest('[role="status"]')).not.toBeNull();
    expect(sentence.textContent!.split(/\s+/).length).toBeLessThan(15);
    expect(document.body.textContent).not.toMatch(/update (has )?finished|updated successfully/i);
  });
});
