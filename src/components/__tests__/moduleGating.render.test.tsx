// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Module gating end to end: a module flipped to `hidden` must vanish from every surface that can
 * reach it — desktop navigation, its keyboard shortcut, its shortcut-help row, its footer hint, the
 * dashboard quick-action card, its reorderable hub block — and its route must land on All Species
 * without mounting the screen. The health-reference (local wiki + vet PDF) library is checked the
 * same way across the species hub, the animal page and Settings, the three places it launches from.
 *
 * The flip is mocked at `isModuleEnabled` rather than by mutating `APP_MODULES`: the registry is a
 * frozen module-scope object, so a real flip is a different build. Everything above that call is the
 * real code — `isAppRouteEnabled`, the shell, the dashboard — and the lazy routes are stubbed so the
 * assertion is that the hidden screen was never requested at all, not merely that it looked absent.
 */

import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_MODULES, PEDIGREE_APP_CONFIG } from '../../app/ModuleHider';
import { isModuleEnabled } from '@engine/primitives/appConfig';
import {
  DEEP_LINKABLE_ROUTE_NAMES,
  resolveDeepLinkableRouteName,
} from '../../domain/deepLinkRoutes';
import App from '../../App';
import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { SettingsAndSyncScreen } from '../SettingsAndSyncScreen';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import { buildDashboardStoreStub } from './support/dashboardStoreStub';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { ImportExportHubSection } from '../ImportExportHubScreen';
import type { WorkspaceSnapshot } from '../../domain/models';
import { activeDataFrom } from './activeSpeciesDataFixture';
import type { BackupStatusEvaluation } from '../../domain/backupStatus';
import type { StorageProtectionStatus } from '../../storage/storageProtection';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';

const { HIDDEN_MODULES, FORCED_ENABLED, mocks, sharedSnapshot } = vi.hoisted(() => ({
  /** Holds the full snapshot built inside the store mock so the suite does not build it twice. */
  sharedSnapshot: { current: null as unknown },
  /** Modules this file treats as flipped to `hidden`; each case adds what it needs. */
  HIDDEN_MODULES: new Set<string>(['breeding']),
  /**
   * Ids this file keeps on even when the shipped switch is `hidden`, so a case can test the
   * `active` direction of a module the release now leaves out (the binder, for one).
   */
  FORCED_ENABLED: new Set<string>(),
  mocks: {
    route: 'breeding',
    setRoute: vi.fn(),
    statusMessage: '',
    clearStatusMessage: vi.fn(),
    setSelectedAnimalId: vi.fn(),
  },
}));

const HIDDEN_MODULE_ID = 'breeding';
const HEALTH_MODULE_ID = 'healthReference';

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) => {
      if (FORCED_ENABLED.has(id)) return true;
      return HIDDEN_MODULES.has(id) ? false : actual.isModuleEnabled(config, id);
    },
  };
});

vi.mock('@utils/lazyRoute', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/lazyRoute')>();
  return {
    ...actual,
        lazyNamedRoute: (
      importer: Parameters<typeof actual.lazyNamedRoute>[0],
      exportName: string,
      label: string
    ) =>
      // The shortcuts dialog is a lazy chunk too, and this suite reads its rows, so it keeps the
      // real component; Settings also loads for real so the shell and the screen's own back
      // control are counted together. Other screen routes stay stubbed.
      label === 'Keyboard Shortcuts' ||
      label === 'Settings' ||
      label === 'Menu' ||
      label === 'Shell Banner'
        ? actual.lazyNamedRoute(importer, exportName, label)
        : function RouteStub() {
            return <div data-testid="route-stub" data-label={label} />;
          },
    RouteLoadingFallback: () => null,
  };
});

vi.mock('../../hooks/useWorkspaceStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../hooks/useWorkspaceStore')>();
  const { makeCompactSampleSnapshot: buildSnapshot } = await import(
    '../../domain/__tests__/testFixtures'
  );
  const snapshot = buildSnapshot();
  sharedSnapshot.current = snapshot;
  const speciesProfile = snapshot.speciesProfiles[0];
  const activeAnimals = snapshot.animals.filter(
    (animal) => animal.species === speciesProfile.name && animal.status !== 'Archived'
  );
  const scoped = <T extends { species: string }>(rows: T[] | undefined): T[] =>
    (rows ?? []).filter((row) => row.species === speciesProfile.name);
  const activeSpeciesData: ActiveSpeciesData = {
    speciesProfile,
    animals: scoped(snapshot.animals),
    activeAnimals,
    archivedAnimals: [],
    animalPhotos: snapshot.animalPhotos ?? [],
    photosByAnimalId: new Map(),
    primaryPhotoByAnimalId: new Map(),
    herdById: new Map(scoped(snapshot.animals).map((animal) => [animal.id, animal])),
    conflictsByAnimalId: new Map(),
    conflictedAnimalCount: 0,
    activeConflictAnimalCount: 0,
    coiByAnimalId: new Map(),
    cages: scoped(snapshot.cages),
    breedings: scoped(snapshot.breedings),
    tasks: scoped(snapshot.tasks),
    careLogs: scoped(snapshot.careLogs),
    shows: scoped(snapshot.shows),
    feedBatches: snapshot.feedBatches ?? [],
    feedAllocations: snapshot.feedAllocations ?? [],
    ledgerEntries: snapshot.ledgerEntries ?? [],
    processingLogs: snapshot.processingLogs ?? [],
    youthProjectBooks: snapshot.youthProjectBooks ?? [],
    clientContacts: snapshot.clientContacts ?? [],
    waitlistEntries: snapshot.waitlistEntries ?? [],
    animalReservations: snapshot.animalReservations ?? [],
    woolHarvests: snapshot.woolHarvests ?? [],
    mileageLogs: snapshot.mileageLogs ?? [],
    journalEntries: snapshot.journalEntries ?? [],
    judgeClubs: snapshot.judgeClubs ?? [],
    judgeAssignments: snapshot.judgeAssignments ?? [],
    judgeExpenses: snapshot.judgeExpenses ?? [],
    testingRecordCount: 0,
    nonTestingRecordCount: 0,
    totalRecordCount: 0,
  };

  // Only the hook is replaced: the shell reads many store fields and actions, and stubbing the whole
  // module would also strip the helpers other statically imported components pull from it.
  const values: Record<string, unknown> = {
    isLoading: false,
    snapshot,
    activeSpeciesName: speciesProfile.name,
    activeSpeciesData,
    // Read live so a case can set `mocks.route` before `render(<App />)` and the shell sees it.
    get route() {
      return mocks.route;
    },
    setRoute: mocks.setRoute,
    setSelectedAnimalId: mocks.setSelectedAnimalId,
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
    get statusMessage() {
      return mocks.statusMessage;
    },
    clearStatusMessage: mocks.clearStatusMessage,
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

const snapshot = sharedSnapshot.current
  ? structuredClone(sharedSnapshot.current as WorkspaceSnapshot)
  : makeCompactSampleSnapshot();
const speciesProfile = snapshot.speciesProfiles[0];

function renderHub(options?: {
  settings?: WorkspaceSnapshot['settings'];
  activeData?: ActiveSpeciesData;
}) {
  const viewSnapshot = options?.settings ? { ...snapshot, settings: options.settings } : snapshot;
  const store = buildDashboardStoreStub(viewSnapshot, { activeSpeciesName: speciesProfile.name });
  render(
    <SpeciesDashboardScreen
      store={store}
      snapshot={viewSnapshot}
      activeData={options?.activeData ?? activeDataFrom(viewSnapshot, speciesProfile.name)}
      isPinned={false}
      onNavigate={vi.fn()}
      onOpenAnimal={vi.fn()}
      onOpenSettings={vi.fn()}
      onOpenImportExportHub={vi.fn()}
      onOpenHealthReference={vi.fn()}
    />
  );
}

function renderHerd() {
  const activeData = activeDataFrom(snapshot, speciesProfile.name);
  render(
        <HerdScreen
      store={buildHerdStoreStub(snapshot, { selectedAnimalId: activeData.animals[0].id })}
      snapshot={snapshot}
      activeData={activeData}
      onOpenPedigreeForAnimal={vi.fn()}
      onConsumeWithdrawalFocus={vi.fn()}
      onOpenBench={vi.fn()}
              onOpenHealthReference={vi.fn()}
        />
  );
}

const storageStatus: StorageProtectionStatus = {
  supported: true,
  persisted: true,
  usageBytes: 12_000_000,
  quotaBytes: 2_000_000_000,
  percentUsed: 0.6,
  checkedAtIso: '2026-11-28T10:00:00.000Z',
  isNativeWrapper: false,
  nativeContainerInfo: null,
};

const backupStatus: BackupStatusEvaluation = {
  level: 'changes_pending',
  hasRealData: true,
  hasChangesSinceBackup: true,
  ageDays: 4,
  latestRecordUpdatedAt: '2026-11-24T08:00:00.000Z',
  needsReminder: true,
  showDismissibleBanner: false,
  headline: 'Changes since your last backup',
  detail: 'Four days of edits are not in an external file yet.',
  detailOnHub: 'Four days of edits are not in an external file yet.',
  lastExportLabel: 'ZIP export',
  lastExportRelative: '4 days ago',
  latestChangeLabel: 'Yesterday',
};

function renderSettings(onOpenImportExportHub?: (section?: ImportExportHubSection) => void) {
  render(
    <SettingsAndSyncScreen
      snapshot={snapshot}
      activeSpeciesName={speciesProfile.name}
      storageStatus={storageStatus}
      backupStatus={backupStatus}
      openAddSpeciesOnMount={false}
      onConsumedOpenAddSpecies={vi.fn()}
      onUpdateSettings={vi.fn()}
      onSaveSpecies={vi.fn()}
      onDeleteSpecies={vi.fn()}
      onDownloadTimestampedSpeciesBackup={vi.fn()}
      onOpenHealthReference={vi.fn()}
      onOpenImportExportHub={onOpenImportExportHub}
    />
  );
}

// jsdom has no layout engine, so the dashboard's highlight effect would throw on scrollIntoView.
Object.defineProperty(Element.prototype, 'scrollIntoView', {
  configurable: true,
  writable: true,
  value: vi.fn(),
});

beforeEach(() => {
  HIDDEN_MODULES.clear();
  HIDDEN_MODULES.add(HIDDEN_MODULE_ID);
  mocks.route = HIDDEN_MODULE_ID;
  mocks.statusMessage = '';
});

afterEach(() => {
  cleanup();
  mocks.statusMessage = '';
  vi.clearAllMocks();
});

describe('module gating in the shell', () => {
  it('lands a hidden route on All Species without mounting it', () => {
    render(<App />);

    expect(screen.getByTestId('route-stub').dataset.label).toBe('All Species');
    expect(screen.getAllByTestId('route-stub')).toHaveLength(1);
    expect(mocks.setRoute).toHaveBeenCalledWith('home');
    expect(mocks.setRoute).not.toHaveBeenCalledWith(HIDDEN_MODULE_ID);
  });

  it('clears the open animal record when Herd is tapped in the nav (WALK-BEHAVIOUR-1)', () => {
    mocks.route = 'pedigree';
    render(<App />);

    const bottomNav = screen.getByRole('navigation', { name: 'Mobile Bottom Navigation' });
    fireEvent.click(within(bottomNav).getByRole('button', { name: 'Herd' }));

    expect(mocks.setSelectedAnimalId).toHaveBeenCalledWith(null);
    expect(mocks.setRoute).toHaveBeenCalledWith('herd');
  });

  it('names the status banner dismiss button for what it dismisses (SR-6)', () => {
    mocks.statusMessage = 'Screen Reader Walk saved.';
    render(<App />);

    const dismiss = screen.getByRole('button', { name: 'Dismiss save notice' });
    expect(dismiss.textContent).toBe('Dismiss');
    fireEvent.click(dismiss);
    expect(mocks.clearStatusMessage).toHaveBeenCalledTimes(1);
  });

  it('hides Admin in the hamburger menu while the admin module is hidden', async () => {
    HIDDEN_MODULES.add('admin');
    try {
      render(<App />);
      fireEvent.click(within(screen.getByRole('banner')).getByRole('button', { name: 'Menu' }));
      expect(await screen.findByRole('menuitem', { name: /Settings/ })).toBeTruthy();
      expect(screen.queryByRole('menuitem', { name: /Admin/ })).toBeNull();
      expect(screen.getByRole('menuitem', { name: /Developer/ })).toBeTruthy();
      expect(screen.getByRole('menuitem', { name: /Import \/ Export/ })).toBeTruthy();
      expect(screen.getByRole('menuitem', { name: /Memo Pad/ })).toBeTruthy();
      expect(screen.getByRole('menuitem', { name: /Refresh app/ })).toBeTruthy();
    } finally {
      HIDDEN_MODULES.delete('admin');
    }
  });

  it('hides Developer in the hamburger menu while the development module is hidden', async () => {
    HIDDEN_MODULES.add('development');
    try {
      render(<App />);
      fireEvent.click(within(screen.getByRole('banner')).getByRole('button', { name: 'Menu' }));
      expect(await screen.findByRole('menuitem', { name: /Settings/ })).toBeTruthy();
      expect(screen.queryByRole('menuitem', { name: /Developer/ })).toBeNull();
    } finally {
      HIDDEN_MODULES.delete('development');
    }
  });

  it('keeps Settings, Search sketch and Admin in the hamburger menu at 390 x 844 and 1280 x 800 when admin is active', async () => {
    FORCED_ENABLED.add('admin');
    try {
      for (const [width, height] of [[390, 844], [1280, 800]] as const) {
        const originalWidth = window.innerWidth;
        const originalHeight = window.innerHeight;
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
        Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
        try {
          render(<App />);
          const header = screen.getByRole('banner');
          const menu = within(header).getByRole('button', { name: 'Menu' });
          expect(menu.className).toContain('min-h-11');
          fireEvent.click(menu);
          expect(await screen.findByRole('menuitem', { name: /Settings/ })).toBeTruthy();
          expect(screen.getByRole('menuitem', { name: /Search/ })).toBeTruthy();
          expect(screen.getByRole('menuitem', { name: /Admin/ })).toBeTruthy();
          const brand = within(header).getByRole('link', { name: /The Free Pedigree ?Project/ });
          expect(brand.textContent).toContain('The Free Pedigree');
        } finally {
          Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth });
          Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalHeight });
          cleanup();
        }
      }
    } finally {
      FORCED_ENABLED.delete('admin');
    }
  });

  it('keeps the keyboard-hint footer on an administrative route too', () => {
    // The footer is shell chrome, not page content: it used to disappear on Settings, Import / Export
    // and four more administrative screens, so the frame changed shape between pages for no gain.
    // The owner settled it on 2026-12-12 — it renders on every route — and this case is what keeps a
    // later route exception from creeping back in.
    mocks.route = 'settings';
    render(<App />);

    expect(document.querySelector('footer')).not.toBeNull();

    mocks.route = HIDDEN_MODULE_ID;
  });

  it('shows exactly one back control on Settings: its own Back to All Species, never a shell Back', async () => {
    mocks.route = 'settings';
    render(<App />);

    const back = await screen.findByRole('button', { name: 'Back to All Species' });
    expect(back.getAttribute('data-back-control')).toBe('');
    expect(document.querySelectorAll('[data-back-control]')).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /^Back(\s|$)/ })).toHaveLength(1);

    // The shell header (the screen has its own `<header>` card, so pick the shell bar by its brand link).
    const banner = screen.getByRole('link', { name: /The Free Pedigree ?Project/ }).closest('header') as HTMLElement;
    expect(within(banner).queryByRole('button', { name: /^Back(\s|$)/ })).toBeNull();
    expect(within(banner).getByRole('button', { name: 'Menu' })).toBeTruthy();

    mocks.route = HIDDEN_MODULE_ID;
  });

  it('drops the hidden module from navigation, shortcuts, help and footer hints', async () => {
    render(<App />);

    // Primary navigation renders real anchors (`?route=` hrefs) so the app has a crawlable link
    // graph; the hidden-module assertion is unchanged, only the role it is queried by.
    const primaryNav = screen.getByRole('navigation', { name: 'Primary Navigation' });
    expect(within(primaryNav).queryByRole('link', { name: /breeding/i })).toBeNull();
    expect(within(primaryNav).getByRole('link', { name: 'Herd' })).toBeTruthy();

    const footer = document.querySelector('footer');
    expect(footer).not.toBeNull();
    expect(within(footer as HTMLElement).queryByText(/breeding/i)).toBeNull();
    expect(within(footer as HTMLElement).getByText(/bench/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /keyboard shortcuts help/i }));
    // The shortcuts dialog is a lazy chunk now, so wait for it before reading its rows.
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByText(/breeding/i)).toBeNull();
    expect(within(dialog).getByText('Clipboard')).toBeTruthy();
  });

  it('withdraws the import/export shortcut-help row', async () => {
    // The header door is gone (the hub now lives in Settings), so the shortcut-help row is the
    // remaining shell door this gate can withdraw.
    HIDDEN_MODULES.add('importExport');
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /keyboard shortcuts help/i }));
    const hiddenDialog = await screen.findByRole('dialog');
    expect(within(hiddenDialog).queryByText(/Import\/Export/)).toBeNull();
    cleanup();

    HIDDEN_MODULES.delete('importExport');
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /keyboard shortcuts help/i }));
    const shownDialog = await screen.findByRole('dialog');
    expect(within(shownDialog).getByText(/Import\/Export/)).toBeTruthy();
  });

  it('ignores the hidden module key while its neighbour still navigates', () => {
    render(<App />);
    mocks.setRoute.mockClear();

    fireEvent.keyDown(document.body, { key: 'b' });
    expect(mocks.setRoute).not.toHaveBeenCalled();

    fireEvent.keyDown(document.body, { key: 'k' });
    expect(mocks.setRoute).toHaveBeenCalledWith('bench');
  });
});

describe('module gating in the species hub', () => {
  it('hides the card and the reorderable block, keeping every other surface', () => {
    renderHub();

    // Pulse strip: the breeding metric card is driven by the species' birth-event label.
    const pulseStrip = screen.getByText('Open Tasks').closest('section') as HTMLElement;
    expect(pulseStrip).not.toBeNull();
    expect(within(pulseStrip).queryByText(new RegExp(`${speciesProfile.birthEventLabel}s`))).toBeNull();
    expect(within(pulseStrip).getAllByText(new RegExp(speciesProfile.name)).length).toBeGreaterThan(0);

    // Hub block: its reorder handle and its own entry point are gone with the module.
    expect(screen.queryByRole('group', { name: /reorder .*active pairings/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /open breeding lab/i })).toBeNull();
    expect(
      screen.getByRole('group', { name: new RegExp(`reorder tasks — ${speciesProfile.name} block`, 'i') })
    ).toBeTruthy();
  });
});

describe('module gating — wiki / local library', () => {
  const emptyActiveData = (): ActiveSpeciesData => ({
    ...activeDataFrom(snapshot, speciesProfile.name),
    animals: [],
    activeAnimals: [],
    archivedAnimals: [],
    breedings: [],
    tasks: [],
    testingRecordCount: 0,
    nonTestingRecordCount: 0,
    totalRecordCount: 0,
  });

  it('drops the species-page launcher in every hub layout', () => {
    HIDDEN_MODULES.add(HEALTH_MODULE_ID);

    renderHub();
    expect(screen.queryByText(/health wikis/i)).toBeNull();
    expect(screen.getAllByText(/clipboard/i).length).toBeGreaterThan(0);
    cleanup();

    renderHub({ activeData: emptyActiveData() });
    expect(screen.queryByText(/health wikis/i)).toBeNull();
  });

  it('keeps the species-page launcher while the module is active', () => {
    // The shipped switch now leaves the library out, so this case forces it on to test the
    // `active` direction rather than the default catalogue.
    FORCED_ENABLED.add(HEALTH_MODULE_ID);
    renderHub();
    expect(screen.getAllByText(/health wikis/i).length).toBeGreaterThan(0);
    FORCED_ENABLED.delete(HEALTH_MODULE_ID);
  });

  it('drops the animal-page launcher and keeps its neighbours', () => {
    // Growth ships hidden (HIDE-GROWTH-1) and follows its owner module breeding (MODULE_OWNERS), so
    // keep breeding on and force growth on while checking that hiding healthReference alone leaves
    // the Growth Chart neighbour in place.
    HIDDEN_MODULES.delete(HIDDEN_MODULE_ID);
    HIDDEN_MODULES.add(HEALTH_MODULE_ID);
    FORCED_ENABLED.add('growth');
    renderHerd();
    expect(screen.queryByText(/health wikis/i)).toBeNull();
    expect(screen.getAllByText(/growth chart/i).length).toBeGreaterThan(0);
    cleanup();

    HIDDEN_MODULES.delete(HEALTH_MODULE_ID);
    FORCED_ENABLED.add(HEALTH_MODULE_ID);
    renderHerd();
    expect(screen.getAllByText(/health wikis/i).length).toBeGreaterThan(0);
    FORCED_ENABLED.delete(HEALTH_MODULE_ID);
    FORCED_ENABLED.delete('growth');
    HIDDEN_MODULES.add(HIDDEN_MODULE_ID);
  });

  it('drops Import/Export buttons in Settings when the importExport module is hidden', () => {
    HIDDEN_MODULES.add('importExport');
    renderSettings(vi.fn());
    expect(screen.queryByRole('button', { name: 'Import/Export' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Open Import/Export' })).toBeNull();
    cleanup();

    HIDDEN_MODULES.delete('importExport');
    renderSettings(vi.fn());
    expect(screen.getByRole('button', { name: 'Import/Export' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open Import/Export' })).toBeTruthy();
  });

  it('drops both Settings entry points', () => {
    HIDDEN_MODULES.add(HEALTH_MODULE_ID);
    renderSettings();
    expect(screen.queryByText(/health library/i)).toBeNull();
    expect(screen.queryByText(/health wikis/i)).toBeNull();
    cleanup();

    HIDDEN_MODULES.delete(HEALTH_MODULE_ID);
    FORCED_ENABLED.add(HEALTH_MODULE_ID);
    renderSettings();
    expect(screen.getByText('Health Library')).toBeTruthy();
    FORCED_ENABLED.delete(HEALTH_MODULE_ID);
  });
});

/**
 * Every route the shell knows is read from the route registry rather than restated here: the sweep
 * only means something if a screen added to the route map without a module registration fails
 * loudly.
 */
const SHELL_ROUTE_IDS = ['home', 'settings', 'development', 'prompts', 'suggestions'];

/** Content modules whose launcher is a modal rather than a route; each is gated at its opener. */
const NON_ROUTE_MODULE_IDS = [
  // A stub module with no screen of its own: it owns the herd screen's E-Legs button
  // (`docs/agent/rules/MODULE_FIELD_HOMES.md`, Kim's ruling of 2026-12-13).
  'healthReference',
  'binder',
  'qr-codes',
  'youth-4h-books',
  'youth-ffa-books',
  'wool',
  'cages',
  'storage-forecast',
  'rescue-bundle',
  'withdrawal-poster',
  'scoped-cache-reset',
  // The for-sale showcase is opened from the herd screen, so it owns no route of its own.
  'for-sale',
];

function readWorkspaceRoutes(): string[] {
  // Vitest runs from the repo root, so the route map is read from the source the shell ships.
  const source = readFileSync('src/components/routes/index.tsx', 'utf8');
  const block =
    /const ROUTES = \{([\s\S]*?)\} as const satisfies Record<WorkspaceRoute, WorkspaceRoute>;/.exec(
      source
    );
  if (!block) {
    throw new Error('Workspace route map not found in src/components/routes/index.tsx');
  }
  // A quoted key (`'e-legs'`) is the same route id as a bare one (`herd`); the quotes are stripped so
  // a hyphenated route is read here exactly as the shell reads it.
  return [...block[1].matchAll(/^\s{2}'?([A-Za-z][A-Za-z-]*)'?:/gm)].map((match) => match[1]);
}

const WORKSPACE_ROUTE_IDS = readWorkspaceRoutes();
const MODULE_ROUTE_IDS = WORKSPACE_ROUTE_IDS.filter((id) => !SHELL_ROUTE_IDS.includes(id));

describe('module registry gating coverage', () => {
  it('registers every non-shell route so the module can be hidden at all', () => {
    const registered = new Set(APP_MODULES.map((module) => module.id));
    expect(MODULE_ROUTE_IDS.length).toBeGreaterThan(0);
    expect(MODULE_ROUTE_IDS.filter((id) => !registered.has(id))).toEqual([]);
  });

  it('leaves only the declared non-route modules without a screen', () => {
    const contentIds = APP_MODULES.filter((module) => module.category === 'content').map(
      (module) => module.id
    );
    expect(
      contentIds.filter(
        (id) => !WORKSPACE_ROUTE_IDS.includes(id) && !NON_ROUTE_MODULE_IDS.includes(id)
      )
    ).toEqual([]);
  });

  // Admin is the one exemption: the top-bar Admin button must open it even while the
  // admin module is hidden (keeper builds drop Admin via the hide-module step instead).
  it.each(MODULE_ROUTE_IDS.filter((id) => id !== 'admin'))(
    'mounts %s as All Species and rewinds the stored route when it is hidden',
    (moduleId) => {
      HIDDEN_MODULES.add(moduleId);
      mocks.route = moduleId;

      render(<App />);

      expect(screen.getAllByTestId('route-stub')).toHaveLength(1);
      expect(screen.getByTestId('route-stub').dataset.label).toBe('All Species');
      expect(mocks.setRoute).toHaveBeenCalledWith('home');
      expect(mocks.setRoute).not.toHaveBeenCalledWith(moduleId);
    }
  );

  it('mounts Admin and does not rewind the stored route when the admin module is hidden', () => {
    HIDDEN_MODULES.add('admin');
    mocks.route = 'admin';

    render(<App />);

    expect(screen.getAllByTestId('route-stub')).toHaveLength(1);
    expect(screen.getByTestId('route-stub').dataset.label).toBe('Admin');
    expect(mocks.setRoute).not.toHaveBeenCalledWith('home');
  });

  it('accepts the growth deep link while its module is visible', () => {
    expect(resolveDeepLinkableRouteName('growth')).toBe('growth');
    expect(resolveDeepLinkableRouteName('growth', (candidate) => candidate !== 'growth')).toBeNull();
  });

  it('rejects a deep link into any hidden route module', () => {
    for (const routeId of MODULE_ROUTE_IDS) {
      if (!(DEEP_LINKABLE_ROUTE_NAMES as readonly string[]).includes(routeId)) continue;
      expect(resolveDeepLinkableRouteName(routeId)).toBe(routeId);
      expect(resolveDeepLinkableRouteName(routeId, (candidate) => candidate !== routeId)).toBeNull();
    }
  });

  it('accepts `hidden` for every registered id, framework and content alike', () => {
    // The flip is applied to a real registration list and read through the real predicate, so this
    // is the contract itself: no id is reserved, and hiding one leaves every other registration on.
    for (const { id: moduleId } of APP_MODULES) {
      HIDDEN_MODULES.clear();
      const config = {
        ...PEDIGREE_APP_CONFIG,
        modules: APP_MODULES.map((module) =>
          module.id === moduleId ? { ...module, status: 'hidden' as const } : module
        ),
      };
      const enabledBefore = APP_MODULES.filter((module) =>
        isModuleEnabled(PEDIGREE_APP_CONFIG, module.id)
      ).map((module) => module.id);
      expect(isModuleEnabled(config, moduleId)).toBe(false);
      expect(
        APP_MODULES.filter((module) => module.id !== moduleId && isModuleEnabled(config, module.id)).map(
          (module) => module.id
        )
      ).toEqual(enabledBefore.filter((id) => id !== moduleId));
    }
  });

  it('reports the same on/off state through the pre-registry feature switches', () => {
    expect(PEDIGREE_APP_CONFIG.features.length).toBeGreaterThan(0);
    for (const feature of PEDIGREE_APP_CONFIG.features) {
      expect(feature.enabled).toBe(isModuleEnabled(PEDIGREE_APP_CONFIG, feature.featureId));
    }
  });

  it('removes every binder door — header button and both hub cards — when the binder is hidden', () => {
    HIDDEN_MODULES.add('binder');
    renderHub();
    expect(
      screen.queryByRole('button', { name: `Printable ${speciesProfile.name} Binder` })
    ).toBeNull();
    expect(screen.queryAllByRole('button', { name: /^printable binder/i })).toHaveLength(0);
    cleanup();

    HIDDEN_MODULES.delete('binder');
    FORCED_ENABLED.add('binder');
    renderHub();
    expect(
      screen.getByRole('button', { name: `Printable ${speciesProfile.name} Binder` })
    ).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^printable binder/i }).length).toBeGreaterThan(0);
    FORCED_ENABLED.delete('binder');
  });
});
