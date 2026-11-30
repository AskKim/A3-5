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

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../App';
import { HerdScreen } from '../HerdScreen';
import { SettingsAndSyncScreen } from '../SettingsAndSyncScreen';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import type { ActiveSpeciesData } from '../../hooks/useWorkspaceStore';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { BackupStatusEvaluation } from '../../domain/backupStatus';
import type { StorageProtectionStatus } from '../../storage/storageProtection';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';

const { HIDDEN_MODULES, mocks } = vi.hoisted(() => ({
  /** Modules this file treats as flipped to `hidden`; each case adds what it needs. */
  HIDDEN_MODULES: new Set<string>(['breeding']),
  mocks: { setRoute: vi.fn() },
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
    // The route a shortcut or deep link would have set before `breeding` was hidden.
    route: 'breeding',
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

    const primaryNav = screen.getByRole('navigation', { name: 'Primary Navigation' });
    expect(within(primaryNav).queryByRole('button', { name: /breeding/i })).toBeNull();
    expect(within(primaryNav).getByRole('button', { name: 'Herd' })).toBeTruthy();

    const footer = document.querySelector('footer');
    expect(footer).not.toBeNull();
    expect(within(footer as HTMLElement).queryByText(/breeding/i)).toBeNull();
    expect(within(footer as HTMLElement).getByText(/bench/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /keyboard shortcuts help/i }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).queryByText(/breeding/i)).toBeNull();
    expect(within(dialog).getByText('Bench')).toBeTruthy();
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
