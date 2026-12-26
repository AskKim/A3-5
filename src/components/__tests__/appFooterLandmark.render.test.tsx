// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: On the home route with Getting Started done, the app footer is the page's
 * one contentinfo landmark, it sits outside <main>, and it starts with "Shortcuts:".
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * A11Y-F2-FOOTER-LANDMARK-TEST-1. One test on the real App shell: real `App`, stubbed lazy routes
 * and a store mock that returns a finished sample workspace. The footer is the only `<footer>` and
 * renders after `</main>` when `!showGettingStarted`, so it carries the implicit `contentinfo` role.
 */

import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../../App';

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
        return <h1 data-testid="route-stub">{label}</h1>;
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

describe('app footer landmark', () => {
  it('is the one contentinfo landmark outside main and starts with Shortcuts:', () => {
    render(<App />);

    const node = screen.getByRole('contentinfo');
    expect(screen.getAllByRole('contentinfo')).toHaveLength(1);
    expect(within(node).getByText(/Shortcuts:/)).toBeTruthy();
    expect(node.closest('main')).toBeNull();
    expect(node.getAttribute('role')).toBeNull();
  });
});
