// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: While the app is offline on a phone, the banner says that everything the
 * keeper saves stays on this device, and its Try again button asks the app to check the connection.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * NETWORK-GAIN-LOSS-1-E. The shell's mobile offline banner in `src/App.tsx` shows the main
 * sentence and a `Try again` button for the default offline reason; pressing it calls
 * `connectivity.probeNow()` once.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ConnectivityStatusSnapshot } from '../../storage/storageProtection';
import App from '../../App';

const { mocks } = vi.hoisted(() => ({
  mocks: {
    route: 'home',
    probeNow: vi.fn(async () => ({})),
    connectivity: {
      navigatorOnline: false,
      manualOffline: false,
      probeStatus: 'idle',
      probeDetail: '',
      lastProbeAtIso: null,
      clockSkewMs: null,
      clockDriftWarning: false,
      isEffectivelyOnline: false,
      reason: 'navigator_offline',
      setManualOffline: vi.fn(),
      probeNow: vi.fn(),
    } as ConnectivityStatusSnapshot & {
      setManualOffline: ReturnType<typeof vi.fn>;
      probeNow: ReturnType<typeof vi.fn>;
    },
  },
}));

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return {
    ...actual,
    useConnectivityStatus: () => mocks.connectivity,
  };
});

vi.mock('@utils/lazyRoute', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/lazyRoute')>();
  return {
    ...actual,
    lazyNamedRoute:
      (
        _importer: Parameters<typeof actual.lazyNamedRoute>[0],
        _exportName: string,
        label: string
      ) =>
      function RouteStub() {
        return <div data-testid="route-stub">{label}</div>;
      },
    RouteLoadingFallback: () => null,
  };
});

vi.mock('../../hooks/useWorkspaceStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../hooks/useWorkspaceStore')>();
  const { buildFullPredefinedSampleSnapshot: buildSnapshot } = await import('../../domain/sampleData');
  const { activeDataFrom } = await import('./activeSpeciesDataFixture');
  const snapshot = buildSnapshot();
  const activeSpeciesData = activeDataFrom(snapshot, snapshot.speciesProfiles[0].name);
  const values: Record<string, unknown> = {
    isLoading: false,
    snapshot,
    activeSpeciesName: snapshot.speciesProfiles[0].name,
    activeSpeciesData,
    get route() {
      return mocks.route;
    },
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
  mocks.connectivity.probeNow = mocks.probeNow;
  mocks.connectivity.clockSkewMs = null;
  mocks.connectivity.clockDriftWarning = false;
  mocks.connectivity.isEffectivelyOnline = false;
  mocks.connectivity.reason = 'navigator_offline';
});

describe('mobile offline banner', () => {
  it('shows the main sentence and Try again, and pressing it calls probeNow once', async () => {
    mocks.connectivity.isEffectivelyOnline = false;
    mocks.connectivity.reason = 'navigator_offline';
    mocks.connectivity.probeNow = mocks.probeNow;

    render(<App />);

    expect(
      await screen.findByText('No connection. Everything you save stays on this device.')
    ).toBeTruthy();
    const button = screen.getByRole('button', { name: 'Check the connection again' });
    expect(button.textContent).toBe('Try again');

    fireEvent.click(button);
    expect(mocks.probeNow).toHaveBeenCalledTimes(1);
  });
});

describe('keeper clock warning on the first screen', () => {
  it('shows the clock-wrong warning for a six-hour slow clock, hides on Dismiss, and returns on the next load', async () => {
    mocks.connectivity.isEffectivelyOnline = true;
    mocks.connectivity.reason = 'online';
    mocks.connectivity.clockSkewMs = 6 * 60 * 60_000;
    mocks.connectivity.clockDriftWarning = true;

    render(<App />);

    const title = await screen.findByText(/This device's clock looks wrong/i);
    expect(screen.getByText(/6 hours off/i)).toBeTruthy();
    expect(screen.getByText(/Dates saved now may be wrong\./i)).toBeTruthy();

    const clockBanner = title.closest('[role="status"]') as HTMLElement;
    fireEvent.click(within(clockBanner).getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText(/This device's clock looks wrong/i)).toBeNull();

    cleanup();
    render(<App />);
    expect(await screen.findByText(/This device's clock looks wrong/i)).toBeTruthy();
  });

  it('does not show the clock-wrong warning for a skew under one hour', async () => {
    mocks.connectivity.isEffectivelyOnline = true;
    mocks.connectivity.reason = 'online';
    mocks.connectivity.clockSkewMs = 26 * 60_000;
    mocks.connectivity.clockDriftWarning = true;

    render(<App />);

    expect(screen.queryByText(/This device's clock looks wrong/i)).toBeNull();
  });
});
