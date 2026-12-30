// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two of the riskiest things a breeder does on the species hub are now proven:
 * putting one more animal into a pen that is already full asks first instead of silently
 * over-crowding it, and logging a show tells you when an animal is still inside a medication
 * withdrawal window on the show date instead of letting the entry go out quietly.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Cage assignment and show-editor behaviour (`src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx`).
 *
 * The hub is mounted with the same real component and handler surface as
 * `speciesDashboardHub.render.test.tsx`, with the cage and show data swapped in:
 *   - `handleQuickAssignSelect` over capacity → the confirm panel, Cancel then Assign Anyway;
 *   - `handleUnassignFromCage` through the row's remove control;
 *   - a new show saved with one entered animal and no empty result rows;
 *   - `submitShow`'s withdrawal conflict, then Adjust Selection and Save Show Anyway;
 *   - `openEditShowEditor` prefill plus an award toggle reaching `onSaveShow`;
 *   - the cage location editor: a new location with its feed/maintenance links, a refused
 *     save keeping the form, an in-place edit of label/section/capacity, and the row delete;
 *   - the species settings section: the pin toggle, the three sample/all-records/non-testing
 *     confirmations with their safety-backup reasons, the empty-species removal gate, the
 *     printable binder (including its hydrated snapshot) and the schedule / bulk-migrate dialogs;
 *   - the full-screen facility board opening and closing, and the hub's batch QR cage-card
 *     preview for every housed animal.
 */

import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import { buildDashboardStoreStub } from './support/dashboardStoreStub';
import type { SpeciesDashboardStore } from '../speciesDashboardStoreProps';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { activeDataFrom } from './activeSpeciesDataFixture';
import type {
  CageLocation,
  CareLog,
  ShowAnimalResult,
  ShowEvent,
  WorkspaceSnapshot,
} from '../../domain/models';
import { todayDateIso } from '../../domain/models';
import { countSpeciesRecordBreakdown } from '../../domain/models';
import { formatSpeciesRecordBreakdown } from '../../domain/speciesRecordBreakdown';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import {
  resetImageOptimizerPort,
} from '../../app/ports/imageOptimizer';
import { clearSandboxModuleOverrides, setSandboxModuleOverride } from '../../app/moduleHiderIds';

// The hub panels and their controls are decorated with lucide icons; these cases assert text,
// roles and counts, never the SVG artwork. Stubbing the icons keeps the same DOM hooks while
// avoiding rebuilt icon trees on every render.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

// Flush pending promises and React updates instead of polling with wall-clock timeouts. The first
// pass is pure microtasks; a retry yields one macrotask so native async work can finish without
// Testing Library's 50 ms poll interval.
async function flushUi<T>(check: () => T): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 1000; attempt += 1) {
    await act(async () => {
      if (attempt > 0) await new Promise<void>((resolve) => setTimeout(resolve, 0));
      for (let i = 0; i < 10; i += 1) await Promise.resolve();
    });
    try {
      return check();
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

// The binder is switched off in the shipped build, and the opener follows that switch. These cases
// exercise the binder preview plumbing, so they keep the module on rather than losing their subject.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      id === 'binder' || id === 'judge' ? true : actual.isModuleEnabled(config, id),
  };
});

Object.defineProperty(Element.prototype, 'scrollIntoView', {
  configurable: true,
  writable: true,
  value: vi.fn(),
});

const snapshot = makeCompactSampleSnapshot();
const species = snapshot.speciesProfiles[0];
const timestamps = { createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };

const baseActiveData = activeDataFrom(snapshot, species.name);

function cageFixture(label: string, capacity: number): CageLocation {
  return {
    id: `cage-${label.replace(/\s+/g, '-').toLowerCase()}`,
    species: species.name,
    label,
    section: 'Barn',
    capacity,
    notes: '',
    ...timestamps,
  };
}

type HerdAnimal = ActiveSpeciesData['animals'][number];

function animalFixture(id: string, name: string, cageLocation: string): HerdAnimal {
  return {
    ...baseActiveData.animals[0],
    id,
    name,
    cageLocation,
    tattoo: id.toUpperCase(),
    status: 'Active',
    archived: false,
    offloadedColdKey: undefined,
  };
}

function showFixture(overrides: Partial<ShowEvent> & Pick<ShowEvent, 'id' | 'name'>): ShowEvent {
  return {
    species: species.name,
    location: 'Fairgrounds',
    sanctioningBody: 'ARBA',
    eventDateIso: '2026-12-05',
    entryDeadlineIso: '',
    enteredAnimalIds: [],
    notes: '',
    ...timestamps,
    ...overrides,
  };
}

function resultFixture(animalId: string, overrides?: Partial<ShowAnimalResult>): ShowAnimalResult {
  return {
    animalId,
    classPlacement: '',
    awards: [],
    judgeName: '',
    judgeNotes: '',
    legsEarned: 0,
    legCertificateNumber: '',
    eLegAttachments: [],
    ...overrides,
  };
}

function withdrawLog(animalId: string): CareLog {
  return {
    id: `care-withdrawal-${animalId}`,
    species: species.name,
    animalId,
    dateIso: todayDateIso(),
    type: 'Health / Vet',
    title: 'Antibiotic course',
    weightGrams: 0,
    showLegEarned: false,
    medicationName: 'Baytril',
    withdrawalDays: 30,
    notes: '',
    ...timestamps,
  };
}

const cagesFirstSettings: WorkspaceSnapshot['settings'] = {
  ...snapshot.settings,
  speciesHubBlockOrder: {
    [species.name.trim().toLowerCase()]: ['cages', 'shows', 'tasks', 'breedings', 'feed'],
  },
};

function renderHub(options?: {
  snapshot?: WorkspaceSnapshot;
  activeData?: ActiveSpeciesData;
  settings?: WorkspaceSnapshot['settings'];
  isPinned?: boolean;
  existingSpeciesNames?: string[];
  onAssignAnimalToCage?: Mock<SpeciesDashboardStore['assignAnimalToCage']>;
  onSaveShow?: Mock<SpeciesDashboardStore['saveShow']>;
  onSaveCage?: Mock<SpeciesDashboardStore['saveCage']>;
  onDeleteCage?: Mock<SpeciesDashboardStore['deleteCage']>;
  onTogglePinSpecies?: Mock<SpeciesDashboardStore['togglePinSpeciesLanding']>;
  onDeleteSpeciesTestingData?: Mock<SpeciesDashboardStore['deleteSpeciesTestingData']>;
  onDeleteSpeciesNonTestingData?: Mock<SpeciesDashboardStore['deleteSpeciesNonTestingData']>;
  onDeleteAllSpeciesRecords?: Mock<SpeciesDashboardStore['deleteAllSpeciesRecords']>;
  onDeleteSpecies?: Mock<SpeciesDashboardStore['deleteSpeciesProfile']>;
  onDownloadTimestampedSpeciesBackup?: Mock<SpeciesDashboardStore['exportTimestampedSpeciesBackup']>;
  onHydrateSnapshotForExport?: Mock<SpeciesDashboardStore['hydrateSnapshotForExport']>;
}) {
  const baseSnapshot = options?.snapshot ?? snapshot;
  const viewSnapshot: WorkspaceSnapshot =
    options?.settings || options?.existingSpeciesNames
      ? {
          ...baseSnapshot,
          ...(options?.settings ? { settings: options.settings } : {}),
          ...(options?.existingSpeciesNames
            ? {
                speciesProfiles: options.existingSpeciesNames.map(
                  (name) =>
                    baseSnapshot.speciesProfiles.find((profile) => profile.name === name) ?? {
                      ...species,
                      name,
                    }
                ),
              }
            : {}),
        }
      : baseSnapshot;
  const onAssignAnimalToCage =
    options?.onAssignAnimalToCage ??
    vi.fn<SpeciesDashboardStore['assignAnimalToCage']>(async () => true);
  const onSaveShow =
    options?.onSaveShow ?? vi.fn<SpeciesDashboardStore['saveShow']>(async () => true);
  const onSaveCage =
    options?.onSaveCage ?? vi.fn<SpeciesDashboardStore['saveCage']>(async () => true);
  const onDeleteCage = options?.onDeleteCage ?? vi.fn<SpeciesDashboardStore['deleteCage']>();
  const onTogglePinSpecies =
    options?.onTogglePinSpecies ?? vi.fn<SpeciesDashboardStore['togglePinSpeciesLanding']>();
  const onDeleteSpeciesTestingData =
    options?.onDeleteSpeciesTestingData ?? vi.fn<SpeciesDashboardStore['deleteSpeciesTestingData']>();
  const onDeleteSpeciesNonTestingData =
    options?.onDeleteSpeciesNonTestingData ??
    vi.fn<SpeciesDashboardStore['deleteSpeciesNonTestingData']>();
  const onDeleteAllSpeciesRecords =
    options?.onDeleteAllSpeciesRecords ?? vi.fn<SpeciesDashboardStore['deleteAllSpeciesRecords']>();
  const onDeleteSpecies =
    options?.onDeleteSpecies ?? vi.fn<SpeciesDashboardStore['deleteSpeciesProfile']>();
  const onDownloadTimestampedSpeciesBackup =
    options?.onDownloadTimestampedSpeciesBackup ??
    vi.fn<SpeciesDashboardStore['exportTimestampedSpeciesBackup']>();
  const onHydrateSnapshotForExport =
    options?.onHydrateSnapshotForExport ??
    vi.fn<SpeciesDashboardStore['hydrateSnapshotForExport']>(async () => viewSnapshot);
  const store = buildDashboardStoreStub(viewSnapshot, {
    activeSpeciesName: species.name,
    assignAnimalToCage: onAssignAnimalToCage,
    saveShow: onSaveShow,
    saveCage: onSaveCage,
    deleteCage: onDeleteCage,
    togglePinSpeciesLanding: onTogglePinSpecies,
    deleteSpeciesTestingData: onDeleteSpeciesTestingData,
    deleteSpeciesNonTestingData: onDeleteSpeciesNonTestingData,
    deleteAllSpeciesRecords: onDeleteAllSpeciesRecords,
    deleteSpeciesProfile: onDeleteSpecies,
    exportTimestampedSpeciesBackup: onDownloadTimestampedSpeciesBackup,
    hydrateSnapshotForExport: onHydrateSnapshotForExport,
  });
  render(
    <SpeciesDashboardScreen
      store={store}
      snapshot={viewSnapshot}
      activeData={options?.activeData ?? baseActiveData}
      isPinned={options?.isPinned ?? false}
      onNavigate={vi.fn()}
      onOpenAnimal={vi.fn()}
      onOpenSettings={vi.fn()}
      onOpenImportExportHub={vi.fn()}
      onOpenHealthReference={vi.fn()}
    />
  );
  return {
    onAssignAnimalToCage,
    onSaveShow,
    onSaveCage,
    onDeleteCage,
    onTogglePinSpecies,
    onDeleteSpeciesTestingData,
    onDeleteSpeciesNonTestingData,
    onDeleteAllSpeciesRecords,
    onDeleteSpecies,
    onDownloadTimestampedSpeciesBackup,
    onHydrateSnapshotForExport,
  };
}

function switchToCageList(): void {
  const mode = screen.getByRole('group', { name: 'Housing view mode' });
  fireEvent.click(within(mode).getByRole('button', { name: 'List' }));
}

function tickAnimalCheckbox(animalName: string): void {
  const label = screen.getByText(animalName).closest('label');
  if (!label) throw new Error(`No checkbox label for ${animalName}`);
  fireEvent.click(within(label).getByRole('checkbox'));
}

beforeEach(() => {
  // This suite exercises the Cages module's own hub and facility surfaces, so it keeps the
  // module switched on while hidden surfaces are covered by cagesHiddenModule.render.test.tsx.
  setSandboxModuleOverride('cages', 'active');
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetImageOptimizerPort();
  vi.clearAllMocks();
});

describe('SpeciesDashboardScreen cage assignment', () => {
  it('asks before filling a cage that is already at capacity and only assigns on confirm', async () => {
    const occupant = animalFixture('animal-occupant', 'Barn Doe', 'Cage A');
    const candidate = animalFixture('animal-candidate', 'Spare Buck', '');
    const cage = cageFixture('Cage A', 1);
    const activeData: ActiveSpeciesData = {
      ...baseActiveData,
      animals: [occupant, candidate],
      activeAnimals: [occupant, candidate],
      herdById: new Map([
        [occupant.id, occupant],
        [candidate.id, candidate],
      ]),
      cages: [cage],
    };
    const { onAssignAnimalToCage } = renderHub({
      activeData,
      settings: cagesFirstSettings,
    });

    switchToCageList();
    const picker = screen.getByLabelText('Assign animal to Cage A');
    fireEvent.change(picker, { target: { value: candidate.id } });

    const prompt = screen.getByRole('alert');
    expect(prompt.textContent).toContain('Cage A');
    fireEvent.click(within(prompt).getByRole('button', { name: 'Cancel' }));
    expect(onAssignAnimalToCage).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();

    fireEvent.change(picker, { target: { value: candidate.id } });
    fireEvent.click(
      within(screen.getByRole('alert')).getByRole('button', { name: 'Assign Anyway' })
    );
    await flushUi(() =>
      expect(onAssignAnimalToCage).toHaveBeenCalledWith(candidate.id, 'Cage A')
    );
  });

  it('assigns straight through when the cage has room and removes an occupant on request', async () => {
    const occupant = animalFixture('animal-occupant', 'Barn Doe', 'Cage B');
    const candidate = animalFixture('animal-candidate', 'Spare Buck', '');
    const cage = cageFixture('Cage B', 3);
    const activeData: ActiveSpeciesData = {
      ...baseActiveData,
      animals: [occupant, candidate],
      activeAnimals: [occupant, candidate],
      herdById: new Map([
        [occupant.id, occupant],
        [candidate.id, candidate],
      ]),
      cages: [cage],
    };
    const { onAssignAnimalToCage } = renderHub({
      activeData,
      settings: cagesFirstSettings,
    });

    switchToCageList();
    fireEvent.change(screen.getByLabelText('Assign animal to Cage B'), {
      target: { value: candidate.id },
    });
    await flushUi(() =>
      expect(onAssignAnimalToCage).toHaveBeenCalledWith(candidate.id, 'Cage B')
    );
    expect(screen.queryByRole('alert')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Remove Barn Doe from Cage B' }));
    await flushUi(() => expect(onAssignAnimalToCage).toHaveBeenCalledWith(occupant.id, ''));
  });
});

describe('SpeciesDashboardScreen cage location editor', () => {
  it('saves a new location with trimmed fields, a clamped capacity and its feed and maintenance links', async () => {
    setSandboxModuleOverride('feed', 'active');
    const { onSaveCage } = renderHub({ settings: cagesFirstSettings });
    switchToCageList();

    fireEvent.click(screen.getByRole('button', { name: 'Add Location' }));
    fireEvent.change(screen.getByLabelText('Cage or pen label'), {
      target: { value: '  Hutch R-09  ' },
    });
    fireEvent.change(screen.getByLabelText('Cage capacity'), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText('Row or section'), {
      target: { value: '  Row B  ' },
    });
    fireEvent.change(screen.getByLabelText('Housing unit type'), { target: { value: 'hutch' } });

    fireEvent.click(
      screen.getByRole('button', {
        name: '+ Link Feedlot Inventory & Recurring Maintenance (Optional)',
      })
    );
    fireEvent.change(screen.getByLabelText('Feedlot or feed bin name'), {
      target: { value: '16% Pellet Bin' },
    });
    fireEvent.change(screen.getByLabelText('Daily ration note'), {
      target: { value: '4 oz/head' },
    });
    fireEvent.change(screen.getByLabelText('Feed stock remaining'), {
      target: { value: '12.5' },
    });
    fireEvent.change(screen.getByLabelText('Feed stock unit'), { target: { value: ' bales ' } });
    fireEvent.change(screen.getByLabelText('Low feed warning threshold'), {
      target: { value: '3' },
    });
    fireEvent.change(screen.getByLabelText('Recurring maintenance task label'), {
      target: { value: 'Sanitize & bedding' },
    });
    fireEvent.change(screen.getByLabelText('Maintenance interval in days'), {
      target: { value: '400' },
    });

    // The capacity and interval boxes are below/above their own min/max, so the browser would
    // refuse the click; the submit handler's clamps are what this case is about.
    const form = screen.getByLabelText('Cage or pen label').closest('form');
    if (!form) throw new Error('No location form rendered');
    fireEvent.submit(form);

    await flushUi(() => expect(onSaveCage).toHaveBeenCalledTimes(1));
    const draft = onSaveCage.mock.calls[0][0];
    expect(draft).toMatchObject({
      species: species.name,
      label: 'Hutch R-09',
      section: 'Row B',
      capacity: 1,
      notes: '',
      unitType: 'hutch',
      feedLotName: '16% Pellet Bin',
      feedStockRemaining: 12.5,
      feedStockUnit: 'bales',
      feedLowThreshold: 3,
      dailyRationNote: '4 oz/head',
      maintenanceTaskLabel: 'Sanitize & bedding',
      maintenanceIntervalDays: 365,
    });
    expect(draft).not.toHaveProperty('id');
    await flushUi(() => expect(screen.queryByLabelText('Cage or pen label')).toBeNull());
  });

  it('hides feedlot copy and fields while keeping maintenance when feed is hidden', () => {
    renderHub({ settings: cagesFirstSettings });

    expect(screen.queryByText(/feedlot links/)).toBeNull();
    expect(screen.queryByText(/low feed/)).toBeNull();

    switchToCageList();
    fireEvent.click(screen.getByRole('button', { name: 'Add Location' }));
    expect(screen.queryByRole('button', { name: /Feedlot Inventory/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '+ Recurring Maintenance (Optional)' }));

    expect(screen.getByLabelText('Recurring maintenance task label')).toBeTruthy();
    expect(screen.queryByLabelText('Feedlot or feed bin name')).toBeNull();
    expect(screen.queryByLabelText('Feed stock remaining')).toBeNull();
  });

  it('keeps the location form and the typed label when the save is refused', async () => {
    const onSaveCage = vi.fn<SpeciesDashboardStore['saveCage']>(async () => false);
    renderHub({ settings: cagesFirstSettings, onSaveCage });
    switchToCageList();

    fireEvent.click(screen.getByRole('button', { name: 'Add Location' }));
    fireEvent.change(screen.getByLabelText('Cage or pen label'), {
      target: { value: 'Hutch Z-1' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Location' }));

    await flushUi(() => expect(onSaveCage).toHaveBeenCalledTimes(1));
    expect((screen.getByLabelText('Cage or pen label') as HTMLInputElement).value).toBe(
      'Hutch Z-1'
    );
  });

  it('edits a stored location in place and saves its new label, section and capacity', async () => {
    const cage = cageFixture('Cage C', 2);
    const { onSaveCage } = renderHub({
      activeData: { ...baseActiveData, cages: [cage] },
      settings: cagesFirstSettings,
    });
    switchToCageList();

    fireEvent.click(screen.getByRole('button', { name: 'Edit Cage C capacity or section' }));
    const labelInput = screen.getByLabelText('Edit label for Cage C');
    fireEvent.change(labelInput, { target: { value: '   ' } });
    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(
      true
    );
    expect(onSaveCage).not.toHaveBeenCalled();

    fireEvent.change(labelInput, { target: { value: 'Cage C-2' } });
    fireEvent.change(screen.getByLabelText('Edit section for Cage C'), {
      target: { value: 'North Wall' },
    });
    fireEvent.change(screen.getByLabelText('Edit capacity for Cage C'), {
      target: { value: '4' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await flushUi(() => expect(onSaveCage).toHaveBeenCalledTimes(1));
    expect(onSaveCage.mock.calls[0][0]).toMatchObject({
      id: cage.id,
      species: species.name,
      label: 'Cage C-2',
      section: 'North Wall',
      capacity: 4,
      notes: '',
    });
    await flushUi(() =>
      expect(screen.queryByLabelText('Edit label for Cage C')).toBeNull()
    );
  });

  it('removes a location from its row and closes the open editor with it', async () => {
    const cage = cageFixture('Cage D', 1);
    const { onDeleteCage } = renderHub({
      activeData: { ...baseActiveData, cages: [cage] },
      settings: cagesFirstSettings,
    });
    switchToCageList();

    fireEvent.click(screen.getByRole('button', { name: 'Edit Cage D capacity or section' }));
    expect(screen.getByLabelText('Edit label for Cage D')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Remove location Cage D' }));

    expect(onDeleteCage).toHaveBeenCalledWith(cage.id);
    expect(screen.queryByLabelText('Edit label for Cage D')).toBeNull();
  });
});

describe('SpeciesDashboardScreen species settings section', () => {
  it('puts Settings before Import / Export Hub on the species settings panel', () => {
    renderHub({});

    const appSettings = screen.getByRole('button', { name: 'Settings' });
    const hub = screen.getByRole('button', { name: 'Import/Export' });
    expect(
      appSettings.compareDocumentPosition(hub) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Workspace Settings' })).toBeNull();
  });

  it('names what each clear button removes in plain words', () => {
    const realDoe = animalFixture('animal-real-doe', 'Real Doe', '');
    const realBuck = animalFixture('animal-real-buck', 'Real Buck', '');
    const realBreeding = {
      ...snapshot.breedings[0],
      id: 'breeding-real-1',
      sireId: realBuck.id,
      damId: realDoe.id,
      sireName: realBuck.name,
      damName: realDoe.name,
    };
    const realChore = {
      ...snapshot.tasks[0],
      id: 'task-real-1',
      title: 'Fill hay feeders',
      linkedAnimalId: realDoe.id,
      linkedAnimalName: realDoe.name,
      linkedBreedingId: realBreeding.id,
    };
    const realSnapshot: WorkspaceSnapshot = {
      ...snapshot,
      animals: [...snapshot.animals, realDoe, realBuck],
      breedings: [...snapshot.breedings, realBreeding],
      tasks: [...snapshot.tasks, realChore],
    };
    renderHub({
      snapshot: realSnapshot,
      activeData: {
        ...baseActiveData,
        animals: [...baseActiveData.animals, realDoe, realBuck],
        activeAnimals: [...baseActiveData.activeAnimals, realDoe, realBuck],
        herdById: new Map([
          ...baseActiveData.herdById,
          [realDoe.id, realDoe],
          [realBuck.id, realBuck],
        ]),
        breedings: [...baseActiveData.breedings, realBreeding],
        tasks: [...baseActiveData.tasks, realChore],
      },
    });

    const clearButton = screen.getByRole('button', {
      name: 'Clear Non-Testing Data (2 rabbits, 1 breeding, 1 task)',
    });
    expect((clearButton as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(clearButton);
    expect(
      screen.getByText(
        'Recommend Backing Up Before Clearing Non-Testing Data (2 rabbits, 1 breeding, 1 task)'
      )
    ).toBeTruthy();
  });

  it('labels the sample-data button by kind and explains when it is unavailable', () => {
    renderHub({});
    expect(screen.getByRole('button', { name: /^Remove sample data \(\d+ rabbits?, / })).toBeTruthy();
    expect(screen.queryByText(/Delete Sample Data/)).toBeNull();

    cleanup();
    const noSampleSnapshot: WorkspaceSnapshot = {
      ...snapshot,
      animals: snapshot.animals.filter((a) => a.species !== species.name || !a.id.startsWith('seed-')),
      breedings: snapshot.breedings.filter((b) => b.species !== species.name),
      tasks: snapshot.tasks.filter((t) => t.species !== species.name),
      careLogs: snapshot.careLogs.filter((l) => l.species !== species.name),
      shows: snapshot.shows.filter((s) => s.species !== species.name),
      cages: snapshot.cages.filter((c) => c.species !== species.name),
      animalPhotos: [],
      feedBatches: [],
      feedAllocations: [],
      ledgerEntries: [],
      processingLogs: [],
      youthProjectBooks: [],
      clientContacts: [],
      waitlistEntries: [],
      animalReservations: [],
      woolHarvests: [],
      mileageLogs: [],
      journalEntries: [],
      judgeClubs: [],
      judgeAssignments: [],
      judgeExpenses: [],
    };
    renderHub({ snapshot: noSampleSnapshot });
    const unavailable = screen.getByRole('button', {
      name: 'Remove sample data (unavailable: no sample records)',
    });
    expect((unavailable as HTMLButtonElement).disabled).toBe(true);
  });

  it('pins the species from the settings row and names itself pinned once it is', () => {
    const { onTogglePinSpecies } = renderHub({});

    fireEvent.click(screen.getByRole('button', { name: `Pin ${species.name} as Startup Page` }));
    expect(onTogglePinSpecies).toHaveBeenCalledWith(species.name);

    cleanup();
    renderHub({ isPinned: true });
    const pinned = screen.getByRole('button', { name: 'Pinned as Startup Page' });
    expect(pinned.getAttribute('aria-pressed')).toBe('true');
  });

  it('asks before deleting sample records and only confirms through the panel button', () => {
    const { onDeleteSpeciesTestingData } = renderHub({});
    const testingLabel = formatSpeciesRecordBreakdown(
      countSpeciesRecordBreakdown(snapshot, species.name, 'testing'),
      species.name
    );
    const buttonName = `Remove sample data (${testingLabel})`;
    const panelTitle = `Remove ${testingLabel} of sample data in ${species.name}?`;

    fireEvent.click(screen.getByRole('button', { name: buttonName }));
    let panel = screen.getByText(panelTitle).parentElement;
    if (!panel) throw new Error('No delete-testing panel');
    expect(panel.textContent).toContain(
      `Real and imported ${species.name} animals, breedings, and photos stay intact.`
    );

    fireEvent.click(within(panel).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText(panelTitle)).toBeNull();
    expect(onDeleteSpeciesTestingData).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: buttonName }));
    panel = screen.getByText(panelTitle).parentElement;
    if (!panel) throw new Error('No delete-testing panel');
    fireEvent.click(
      within(panel).getByRole('button', { name: `Confirm Delete ${species.name} Sample Data` })
    );
    expect(onDeleteSpeciesTestingData).toHaveBeenCalledWith(species.name);
    expect(screen.queryByText(panelTitle)).toBeNull();
  });

  it('offers the safety backup with its own reason before deleting every record', () => {
    const { onDeleteAllSpeciesRecords, onDownloadTimestampedSpeciesBackup } = renderHub({
      activeData: { ...baseActiveData, testingRecordCount: 2, totalRecordCount: 5 },
    });

    fireEvent.click(screen.getByRole('button', { name: `Delete All ${species.name} Records (5)` }));
    expect(
      screen.getByText(
        `Recommend Backing Up Before Deleting All 5 ${species.name} Records`
      )
    ).toBeTruthy();

    fireEvent.click(
      screen.getAllByRole('button', {
        name: `Backup ${species.name} (.ZIP)`,
      }).at(-1) as HTMLElement
    );
    expect(onDownloadTimestampedSpeciesBackup).toHaveBeenCalledWith(
      species.name,
      'pre-remove-species'
    );

    fireEvent.click(
      screen.getByRole('button', { name: `Confirm Delete All ${species.name} Records` })
    );
    expect(onDeleteAllSpeciesRecords).toHaveBeenCalledWith(species.name);
  });

  it('gates removing an empty species on another species surviving beside it', () => {
    const emptyData: ActiveSpeciesData = {
      ...baseActiveData,
      animals: [],
      activeAnimals: [],
      archivedAnimals: [],
      herdById: new Map(),
      breedings: [],
      tasks: [],
      careLogs: [],
      shows: [],
      cages: [],
      testingRecordCount: 0,
      nonTestingRecordCount: 0,
      totalRecordCount: 0,
    };
    const { onDeleteSpecies } = renderHub({
      activeData: emptyData,
      existingSpeciesNames: [species.name, 'Cavy'],
    });

    const removeButton = screen.getByRole('button', {
      name: `Remove Empty ${species.name} Species`,
    });
    expect((removeButton as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(removeButton);
    expect(
      screen.getByText(`Remove empty ${species.name} species from your species list?`)
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: `Confirm Remove ${species.name}` }));
    expect(onDeleteSpecies).toHaveBeenCalledWith(species);
    expect(
      screen.queryByText(`Remove empty ${species.name} species from your species list?`)
    ).toBeNull();

    cleanup();
    renderHub({ activeData: emptyData, existingSpeciesNames: [species.name] });
    expect(
      (
        screen.getByRole('button', {
          name: `Remove Empty ${species.name} Species`,
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
  });

  it('opens the printable binder on a hydrated snapshot and closes it again', async () => {
    const { onHydrateSnapshotForExport } = renderHub({});

    fireEvent.click(
      screen.getByRole('button', { name: `Printable ${species.name} Binder` })
    );
    const dialog = await flushUi(() => screen.getByRole('dialog', { name: `${species.name} Binder` }));
    await flushUi(() =>
      expect(onHydrateSnapshotForExport).toHaveBeenCalledWith(snapshot, species.name)
    );

    fireEvent.click(within(dialog).getAllByRole('button', { name: 'Close preview' })[0]);
    await flushUi(() =>
      expect(screen.queryByRole('dialog', { name: `${species.name} Binder` })).toBeNull()
    );
  });

  it('opens the species schedule editor and the bulk migration dialog and closes each', () => {
    renderHub({});

    fireEvent.click(
      screen.getByRole('button', {
        name: `Edit ${species.name} Schedule, Weight Unit & Milestones`,
      })
    );
    const configDialog = screen.getByRole('dialog', { name: `Configure ${species.name}` });
    fireEvent.click(within(configDialog).getByRole('button', { name: 'Close modal' }));
    expect(screen.queryByRole('dialog', { name: `Configure ${species.name}` })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: `Migrate All ${species.name} Stock` }));
    const migrateDialog = screen.getByRole('dialog', {
      name: `Migrate All ${species.name} (${baseActiveData.animals.length} Animals + All Records)`,
    });
    fireEvent.click(within(migrateDialog).getByRole('button', { name: 'Close migration modal' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('SpeciesDashboardScreen non-testing clear and facility board', () => {
  // Both cases read the same housed herd; build it once per file instead of in each test.
  const housedActiveData: ActiveSpeciesData = (() => {
    const doe = animalFixture('animal-hutch-doe', 'Hutch Doe', 'Cage A');
    const buck = animalFixture('animal-hutch-buck', 'Hutch Buck', 'Cage A');
    return {
      ...baseActiveData,
      animals: [doe, buck],
      activeAnimals: [doe, buck],
      herdById: new Map([
        [doe.id, doe],
        [buck.id, buck],
      ]),
      cages: [cageFixture('Cage A', 3)],
      breedings: [],
      tasks: [],
      careLogs: [],
      shows: [],
    };
  })();

  it('clears non-testing records only through the safety-backup panel', () => {
    const realDoe = animalFixture('animal-real-doe', 'Real Doe', '');
    const realBuck = animalFixture('animal-real-buck', 'Real Buck', '');
    const realSnapshot: WorkspaceSnapshot = {
      ...snapshot,
      animals: [...snapshot.animals, realDoe, realBuck],
    };
    const { onDeleteSpeciesNonTestingData, onDownloadTimestampedSpeciesBackup } = renderHub({
      snapshot: realSnapshot,
      activeData: {
        ...baseActiveData,
        animals: [...baseActiveData.animals, realDoe, realBuck],
        activeAnimals: [...baseActiveData.activeAnimals, realDoe, realBuck],
        herdById: new Map([
          ...baseActiveData.herdById,
          [realDoe.id, realDoe],
          [realBuck.id, realBuck],
        ]),
      },
    });

    const panelTitleText = 'Recommend Backing Up Before Clearing Non-Testing Data (2 rabbits)';
    const buttonName = 'Clear Non-Testing Data (2 rabbits)';
    fireEvent.click(screen.getByRole('button', { name: buttonName }));
    const panel = screen.getByText(panelTitleText).parentElement;
    if (!panel) throw new Error('No non-testing clear panel');
    expect(panel.textContent).toContain(
      `Removes your real/imported ${species.name} animals, breedings, tasks, and photos while keeping starter sample data intact.`
    );
    expect(panel.textContent).toContain('This removes 2 rabbits.');

    fireEvent.click(within(panel).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText(panelTitleText)).toBeNull();
    expect(onDeleteSpeciesNonTestingData).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: buttonName }));
    fireEvent.click(
      screen.getAllByRole('button', { name: `Backup ${species.name} (.ZIP)` }).at(-1) as HTMLElement
    );
    expect(onDownloadTimestampedSpeciesBackup).toHaveBeenCalledWith(
      species.name,
      'pre-remove-non-testing'
    );

    fireEvent.click(
      screen.getByRole('button', { name: `Confirm Clear ${species.name} Non-Testing Data` })
    );
    expect(onDeleteSpeciesNonTestingData).toHaveBeenCalledWith(species.name);
    expect(screen.queryByText(panelTitleText)).toBeNull();
  });

  it('expands the facility board full screen and closes it again', () => {
    renderHub({ activeData: housedActiveData, settings: cagesFirstSettings });

    fireEvent.click(screen.getByRole('button', { name: 'Expand' }));
    const board = screen.getByRole('dialog', {
      name: `${species.name} Facility Pen & Hutch-Row Board`,
    });
    expect(board.textContent).toContain('Cage A');
    expect(
      within(board).queryByRole('button', { name: 'Print All QR Cards' })
    ).toBeNull();

    fireEvent.click(
      within(board).getByRole('button', { name: 'Close full-screen facility board' })
    );
    expect(
      screen.queryByRole('dialog', {
        name: `${species.name} Facility Pen & Hutch-Row Board`,
      })
    ).toBeNull();
  });

  it('hides QR cage cards button when qr-codes module is hidden', () => {
    renderHub({ activeData: housedActiveData, settings: cagesFirstSettings });

    expect(screen.queryByRole('button', { name: 'QR Cards' })).toBeNull();
  });
});
