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
import { isModuleEnabled } from '../../engine/primitives/appConfig';
import {
  DEEP_LINKABLE_ROUTE_NAMES,
  resolveDeepLinkableRouteName,
} from '../../domain/deepLinkRoutes';
import App from '../../App';
import { HerdScreen } from '../HerdScreen';
import { SettingsAndSyncScreen } from '../SettingsAndSyncScreen';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { BackupStatusEvaluation } from '../../domain/backupStatus';
import type { StorageProtectionStatus } from '../../storage/storageProtection';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';

const { HIDDEN_MODULES, mocks } = vi.hoisted(() => ({
  /** Modules this file treats as flipped to `hidden`; each case adds what it needs. */
  HIDDEN_MODULES: new Set<string>(['breeding']),
  mocks: { route: 'breeding', setRoute: vi.fn() },
}));

const HIDDEN_MODULE_ID = 'breeding';
const HEALTH_MODULE_ID = 'healthReference';

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      HIDDEN_MODULES.has(id) ? false : actual.isModuleEnabled(config, id),
  };
});

vi.mock('../../utils/lazyRoute', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/lazyRoute')>();
  return {
    ...actual,
    lazyNamedRoute:
      (_importer: unknown, _exportName: string, label: string) =>
      function RouteStub() {
        return <div data-testid="route-stub" data-label={label} />;
      },
    RouteLoadingFallback: () => null,
  };
});

vi.mock('../../hooks/useWorkspaceStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../hooks/useWorkspaceStore')>();
  const { buildFullPredefinedSampleSnapshot: buildSnapshot } = await import(
    '../../domain/sampleData'
  );
  const snapshot = buildSnapshot();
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
    // The route a shortcut or deep link would have set before its module was hidden.
    route: mocks.route,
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

const snapshot = buildFullPredefinedSampleSnapshot();
const speciesProfile = snapshot.speciesProfiles[0];

function activeDataFrom(source: WorkspaceSnapshot, speciesName: string): ActiveSpeciesData {
  const profile = source.speciesProfiles.find((item) => item.name === speciesName) ?? speciesProfile;
  const animals = source.animals.filter((animal) => animal.species === profile.name);
  return {
    speciesProfile: profile,
    animals,
    activeAnimals: animals.filter((animal) => animal.status !== 'Archived'),
    archivedAnimals: animals.filter((animal) => animal.status === 'Archived'),
    animalPhotos: source.animalPhotos,
    photosByAnimalId: new Map(),
    primaryPhotoByAnimalId: new Map(),
    herdById: new Map(animals.map((animal) => [animal.id, animal])),
    conflictsByAnimalId: new Map(),
    conflictedAnimalCount: 0,
    activeConflictAnimalCount: 0,
    coiByAnimalId: new Map(),
    cages: source.cages.filter((cage) => cage.species === profile.name),
    breedings: source.breedings.filter((breeding) => breeding.species === profile.name),
    tasks: source.tasks.filter((task) => task.species === profile.name),
    careLogs: source.careLogs.filter((log) => log.species === profile.name),
    shows: source.shows.filter((show) => show.species === profile.name),
    feedBatches: source.feedBatches,
    feedAllocations: source.feedAllocations,
    ledgerEntries: source.ledgerEntries ?? [],
    processingLogs: source.processingLogs ?? [],
    youthProjectBooks: source.youthProjectBooks ?? [],
    clientContacts: source.clientContacts ?? [],
    waitlistEntries: source.waitlistEntries ?? [],
    animalReservations: source.animalReservations ?? [],
    woolHarvests: source.woolHarvests ?? [],
    mileageLogs: source.mileageLogs ?? [],
    journalEntries: source.journalEntries ?? [],
    judgeClubs: source.judgeClubs ?? [],
    judgeAssignments: source.judgeAssignments ?? [],
    judgeExpenses: source.judgeExpenses ?? [],
    testingRecordCount: 0,
    nonTestingRecordCount: animals.length,
    totalRecordCount: animals.length,
  };
}

function renderHub(options?: {
  settings?: WorkspaceSnapshot['settings'];
  activeData?: ActiveSpeciesData;
}) {
  render(
    <SpeciesDashboardScreen
      snapshot={snapshot}
      activeData={options?.activeData ?? activeDataFrom(snapshot, speciesProfile.name)}
      settings={options?.settings ?? snapshot.settings}
      isPinned={false}
      existingSpeciesNames={snapshot.speciesProfiles.map((profile) => profile.name)}
      deviceId="test-device"
      highlightedTaskId={null}
      onNavigate={vi.fn()}
      onOpenAnimal={vi.fn()}
      onToggleTask={vi.fn()}
      onCompleteBreedingTask={vi.fn()}
      onRecalculatePostBirthTasks={vi.fn()}
      onSaveTask={vi.fn()}
      onDeleteTask={vi.fn()}
      onSaveCage={vi.fn()}
      onDeleteCage={vi.fn()}
      onAssignAnimalToCage={vi.fn()}
      onSaveShow={vi.fn()}
      onDeleteShow={vi.fn()}
      onSeedSpeciesSample={vi.fn()}
      onTogglePinSpecies={vi.fn()}
      onSaveSpecies={vi.fn()}
      onDeleteSpecies={vi.fn()}
      onDeleteSpeciesTestingData={vi.fn()}
      onDeleteSpeciesNonTestingData={vi.fn()}
      onDeleteAllSpeciesRecords={vi.fn()}
      onDownloadTimestampedSpeciesBackup={vi.fn()}
      onMigrateAnimalsSpecies={vi.fn()}
      onMoveHubBlock={vi.fn()}
      onReorderHubBlocks={vi.fn()}
      onExportTaskToCalendar={vi.fn()}
      onCopyTaskAppLink={vi.fn()}
      onClearHighlightedTask={vi.fn()}
      onClearHighlightedCage={vi.fn()}
      onHideSummaryGrid={vi.fn()}
      onLocateConflicts={vi.fn()}
      onOpenSettings={vi.fn()}
      onOpenImportExportHub={vi.fn()}
      onHydrateSnapshotForExport={vi.fn(async () => snapshot)}
      onRescheduleTask={vi.fn()}
      onApplySmartEscalations={vi.fn()}
      onReconcileOutboxOps={vi.fn()}
      onResolveSyncConflict={vi.fn()}
      onDismissSyncConflict={vi.fn()}
      onBuildLocalDeltaJson={vi.fn(() => ({ filename: 'delta.json', content: '{}' }))}
      onOpenHealthReference={vi.fn()}
    />
  );
}

function renderHerd() {
  const activeData = activeDataFrom(snapshot, speciesProfile.name);
  render(
    <HerdScreen
      snapshot={snapshot}
      activeData={activeData}
      allAnimals={snapshot.animals}
      speciesProfiles={snapshot.speciesProfiles}
      settings={snapshot.settings}
      selectedAnimalId={activeData.animals[0].id}
      onSelectAnimal={vi.fn()}
      onOpenPedigreeForAnimal={vi.fn()}
      onSaveAnimal={vi.fn()}
      onAddAnimalPhotos={vi.fn()}
      onSetPrimaryAnimalPhoto={vi.fn()}
      onUpdateAnimalPhotoCaption={vi.fn()}
      onDeleteAnimalPhoto={vi.fn()}
      onDeleteAnimal={vi.fn()}
      onArchiveAnimals={vi.fn()}
      onDeleteAnimalsBatch={vi.fn()}
      onMigrateAnimalsSpecies={vi.fn()}
      onToggleIncludePhotoOnPedigree={vi.fn()}
      onAddCareLog={vi.fn()}
      onDeleteCareLog={vi.fn()}
      onIgnoreConflicts={vi.fn()}
      onRestoreConflictAlert={vi.fn()}
      onConsumeWithdrawalFocus={vi.fn()}
      onLoadFullPhoto={vi.fn(async () => null)}
      onLoadFullPhotosBatch={vi.fn(async () => ({}))}
      onOffloadAnimalsToOpfsArchive={vi.fn(async () => undefined)}
      onRestoreArchivedHerdBundle={vi.fn(async () => undefined)}
      onDownloadArchivedHerdBundle={vi.fn(async () => undefined)}
      onDeleteArchivedHerdBundle={vi.fn(async () => undefined)}
      onOpenBench={vi.fn()}
      onCompareGrowthForAnimals={vi.fn()}
      onUpdateSettings={vi.fn()}
      onSaveWoolHarvest={vi.fn()}
      onDeleteWoolHarvest={vi.fn()}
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
  lastExportLabel: 'ZIP export',
  lastExportRelative: '4 days ago',
  latestChangeLabel: 'Yesterday',
};

function renderSettings() {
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
    />
  );
}

// jsdom has no layout engine, so the dashboard's highlight effect would throw on scrollIntoView.
Object.defineProperty(Element.prototype, 'scrollIntoView', {
  configurable: true,
  value: vi.fn(),
});

beforeEach(() => {
  HIDDEN_MODULES.clear();
  HIDDEN_MODULES.add(HIDDEN_MODULE_ID);
  mocks.route = HIDDEN_MODULE_ID;
});

afterEach(() => {
  cleanup();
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

  it('drops the hidden module from navigation, shortcuts, help and footer hints', () => {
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
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).queryByText(/breeding/i)).toBeNull();
    expect(within(dialog).getByText('Bench')).toBeTruthy();
  });

  it('withdraws every import/export door, including the shortcut-help row', () => {
    HIDDEN_MODULES.add('importExport');
    render(<App />);

    expect(screen.queryByRole('button', { name: 'Import / Export Hub' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /keyboard shortcuts help/i }));
    expect(within(screen.getByRole('dialog')).queryByText(/Import \/ Export Hub/)).toBeNull();
    cleanup();

    HIDDEN_MODULES.delete('importExport');
    render(<App />);
    expect(screen.getAllByRole('button', { name: 'Import / Export Hub' }).length).toBeGreaterThan(0);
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
    const pulseStrip = screen.getByText('Open Chores').closest('section') as HTMLElement;
    expect(pulseStrip).not.toBeNull();
    expect(within(pulseStrip).queryByText(new RegExp(`${speciesProfile.birthEventLabel}s`))).toBeNull();
    expect(within(pulseStrip).getAllByText(new RegExp(speciesProfile.name)).length).toBeGreaterThan(0);

    // Hub block: its reorder handle and its own entry point are gone with the module.
    expect(screen.queryByRole('group', { name: /reorder .*active pairings/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /open breeding lab/i })).toBeNull();
    expect(screen.getByRole('group', { name: /reorder .*master task list/i })).toBeTruthy();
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
    expect(screen.getAllByText(/bench mode/i).length).toBeGreaterThan(0);
    cleanup();

    renderHub({ settings: { ...snapshot.settings, showHomeSummaryGrid: false } });
    expect(screen.queryByText(/health wikis/i)).toBeNull();
    cleanup();

    renderHub({ activeData: emptyActiveData() });
    expect(screen.queryByText(/health wikis/i)).toBeNull();
  });

  it('keeps the species-page launcher while the module is active', () => {
    renderHub();
    expect(screen.getAllByText(/health wikis/i).length).toBeGreaterThan(0);
  });

  it('drops the animal-page launcher and keeps its neighbours', () => {
    HIDDEN_MODULES.add(HEALTH_MODULE_ID);
    renderHerd();
    expect(screen.queryByText(/health wikis/i)).toBeNull();
    expect(screen.getAllByText(/growth chart/i).length).toBeGreaterThan(0);
    cleanup();

    HIDDEN_MODULES.delete(HEALTH_MODULE_ID);
    renderHerd();
    expect(screen.getAllByText(/health wikis/i).length).toBeGreaterThan(0);
  });

  it('drops both Settings entry points', () => {
    HIDDEN_MODULES.add(HEALTH_MODULE_ID);
    renderSettings();
    expect(screen.queryByText(/health library/i)).toBeNull();
    expect(screen.queryByText(/health wikis/i)).toBeNull();
    cleanup();

    HIDDEN_MODULES.delete(HEALTH_MODULE_ID);
    renderSettings();
    expect(screen.getByText('Health Library')).toBeTruthy();
  });
});

/**
 * Every route the shell knows is read from the route registry rather than restated here: the sweep
 * only means something if a screen added to the route map without a module registration fails
 * loudly.
 */
const SHELL_ROUTE_IDS = ['home', 'settings', 'development', 'prompts', 'suggestions'];

/** Content modules whose launcher is a modal rather than a route; each is gated at its opener. */
const NON_ROUTE_MODULE_IDS = ['genetics', 'healthReference', 'binder'];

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
  return [...block[1].matchAll(/^\s{2}([A-Za-z]+):/gm)].map((match) => match[1]);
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

  it.each(MODULE_ROUTE_IDS)(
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
    renderHub();
    expect(
      screen.getByRole('button', { name: `Printable ${speciesProfile.name} Binder` })
    ).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^printable binder/i }).length).toBeGreaterThan(0);
  });
});
