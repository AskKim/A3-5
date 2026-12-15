// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A reload onto any page with an empty workspace still in first run lands on
 * Home and shows Getting Started, never that page.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * First-run gate in the shell. One case per deep-linked route plus a reload straight onto
 * `/breeding/` with an empty, uncleared first-run workspace. The wizard covers every route until
 * `evaluateSetupState(snapshot).needsGettingStarted` is false; the old empty-workspace notice never
 * appears.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEEP_LINKABLE_ROUTE_NAMES } from '../../domain/deepLinkRoutes';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { buildEmptyShellSnapshot } from '../../domain/models';
import type { WorkspaceRoute } from '../../hooks/workspaceStore/workspaceRoutes';
import App from '../../App';

/**
 * The empty first-run workspace is built inside the mock factory: `vi.mock` is hoisted above the
 * imports, so a top-level fixture there would not be initialised yet.
 */
const { mocks } = vi.hoisted(() => ({
  mocks: {
    route: 'home',
    setRoute: vi.fn(),
    snapshot: null as unknown as ReturnType<typeof buildEmptyShellSnapshot>,
  },
}));

vi.mock('../../utils/lazyRoute', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/lazyRoute')>();
  return {
    ...actual,
    // One stub per screen, labelled with the route it stands for, so a case reads which screen the
    // shell mounted without pulling a heavy screen (and its storage) into this suite.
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
  const { buildEmptyShellSnapshot: buildEmpty } = await import('../../domain/models');
  const { activeDataFrom } = await import('./activeSpeciesDataFixture');
  const emptySnapshot = buildEmpty();
  mocks.snapshot = emptySnapshot;
  const activeSpeciesData = activeDataFrom(emptySnapshot, emptySnapshot.speciesProfiles[0].name);
  const values: Record<string, unknown> = {
    isLoading: false,
    snapshot: emptySnapshot,
    activeSpeciesName: emptySnapshot.speciesProfiles[0].name,
    activeSpeciesData,
    setRoute: mocks.setRoute,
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
    // The Import / Export hub reads these as lists, not calls, so the proxy's no-op would break it.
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
      // Read live, so each case opens the route it names instead of the one first captured here.
      if (property === 'route') return mocks.route;
      if (typeof property === 'string' && property in target) return target[property];
      if (typeof property === 'symbol') return undefined;
      if (!noopCache.has(property)) noopCache.set(property, () => undefined);
      return noopCache.get(property);
    },
  });
  return { ...actual, useWorkspaceStore: () => store };
});

// jsdom has no layout engine, and the shell's highlight effects would throw on scrollIntoView.
Object.defineProperty(Element.prototype, 'scrollIntoView', {
  configurable: true,
  writable: true,
  value: vi.fn(),
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  window.history.replaceState({}, '', '/');
});

describe('first run holds every screen', () => {
  it('reloads onto /breeding/ with an empty, uncleared first-run workspace and shows Getting Started, not Breeding', async () => {
    window.history.replaceState({}, '', '/breeding/');
    mocks.route = 'breeding';
    render(<App />);

    expect((await screen.findByTestId('route-stub')).textContent).toBe('Getting Started');
    expect(screen.queryByRole('heading', { name: 'Breeding' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'This workspace is empty' })).toBeNull();
  });

  it('shows the wizard on the root and never the old empty-workspace notice', async () => {
    mocks.route = 'home';
    render(<App />);

    expect((await screen.findByTestId('route-stub')).textContent).toBe('Getting Started');
    expect(screen.queryByRole('heading', { name: 'This workspace is empty' })).toBeNull();
  });

  // A route whose module this build hides never opens: the shell takes it to All Species first,
  // which the first-run wizard owns. That is the module switch, not the deep link.
  it('sends a hidden module to All Species, which the wizard owns', async () => {
    const hidden = DEEP_LINKABLE_ROUTE_NAMES.find((name) => !isAppRouteEnabled(name));
    if (!hidden) return;
    mocks.route = hidden as WorkspaceRoute;
    render(<App />);

    expect((await screen.findByTestId('route-stub')).textContent).toBe('Getting Started');
  });

  // One case per published route in this build, so a screen that opens before setup finishes
  // fails by name.
  for (const routeName of DEEP_LINKABLE_ROUTE_NAMES.filter((name) => isAppRouteEnabled(name))) {
    it(`shows Getting Started instead of ${routeName} with no finished setup`, async () => {
      mocks.route = routeName as WorkspaceRoute;
      render(<App />);

      // The screen is a lazy chunk, so it arrives one tick after the shell paints.
      const stub = await screen.findByTestId('route-stub');
      expect(stub.textContent).toBe('Getting Started');
      expect(screen.queryByRole('heading', { name: 'This workspace is empty' })).toBeNull();
    });
  }
});

describe('shell skip link', () => {
  for (const routeName of DEEP_LINKABLE_ROUTE_NAMES.filter((name) => isAppRouteEnabled(name))) {
    it(`is the first Tab stop and focuses main on ${routeName}`, () => {
      mocks.route = routeName as WorkspaceRoute;
      const { unmount } = render(<App />);
      const skip = screen.getByRole('link', { name: 'Skip to main content' });
      const firstFocusable = document.querySelector(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      expect(firstFocusable).toBe(skip);

      skip.focus();
      fireEvent.click(skip);
      expect(document.activeElement).toBe(document.getElementById('main-content'));
      unmount();
    });
  }
});
