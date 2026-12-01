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

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type {
  CageLocation,
  CareLog,
  ShowAnimalResult,
  ShowEvent,
  SpeciesProfile,
  WorkspaceSnapshot,
} from '../../domain/models';
import { todayDateIso } from '../../domain/models';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import {
  resetImageOptimizerPort,
  setImageOptimizerPort,
  type ImageOptimizerPort,
} from '../../app/ports/imageOptimizer';

Object.defineProperty(Element.prototype, 'scrollIntoView', {
  configurable: true,
  value: vi.fn(),
});

const snapshot = buildFullPredefinedSampleSnapshot();
const species = snapshot.speciesProfiles[0];
const timestamps = { createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };

function activeDataFrom(snapshot: WorkspaceSnapshot, speciesName: string): ActiveSpeciesData {
  const speciesProfile =
    snapshot.speciesProfiles.find((profile) => profile.name === speciesName) ??
    snapshot.speciesProfiles[0];
  const animals = snapshot.animals.filter((animal) => animal.species === speciesProfile.name);
  return {
    speciesProfile,
    animals,
    activeAnimals: animals.filter((animal) => animal.status !== 'Archived'),
    archivedAnimals: animals.filter((animal) => animal.status === 'Archived'),
    animalPhotos: snapshot.animalPhotos,
    photosByAnimalId: new Map(),
    primaryPhotoByAnimalId: new Map(),
    herdById: new Map(animals.map((animal) => [animal.id, animal])),
    conflictsByAnimalId: new Map(),
    conflictedAnimalCount: 0,
    activeConflictAnimalCount: 0,
    coiByAnimalId: new Map(),
    cages: snapshot.cages.filter((cage) => cage.species === speciesProfile.name),
    breedings: snapshot.breedings.filter((breeding) => breeding.species === speciesProfile.name),
    tasks: snapshot.tasks.filter((task) => task.species === speciesProfile.name),
    careLogs: snapshot.careLogs.filter((log) => log.species === speciesProfile.name),
    shows: snapshot.shows.filter((show) => show.species === speciesProfile.name),
    feedBatches: snapshot.feedBatches,
    feedAllocations: snapshot.feedAllocations,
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
    nonTestingRecordCount: animals.length,
    totalRecordCount: animals.length,
  };
}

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
    offloadedArchiveKey: undefined,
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

type AssignCageFn = (animalId: string, nextCageLabel: string) => void | Promise<void | boolean>;
type SaveShowFn = (
  draft: Omit<ShowEvent, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
) => void | Promise<void | boolean>;
type SaveCageFn = (
  draft: Omit<CageLocation, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
) => void | Promise<void | boolean>;
type DeleteCageFn = (id: string) => void;
type BackupFn = (speciesName: string, reason?: string) => void | Promise<void>;
type HydrateFn = (
  targetSnapshot?: WorkspaceSnapshot,
  filterSpecies?: string
) => Promise<WorkspaceSnapshot>;

function renderHub(options?: {
  snapshot?: WorkspaceSnapshot;
  activeData?: ActiveSpeciesData;
  settings?: WorkspaceSnapshot['settings'];
  isPinned?: boolean;
  existingSpeciesNames?: string[];
  onAssignAnimalToCage?: Mock<AssignCageFn>;
  onSaveShow?: Mock<SaveShowFn>;
  onSaveCage?: Mock<SaveCageFn>;
  onDeleteCage?: Mock<DeleteCageFn>;
  onTogglePinSpecies?: Mock<(name: string) => void>;
  onDeleteSpeciesTestingData?: Mock<(name: string) => void>;
  onDeleteSpeciesNonTestingData?: Mock<(name: string) => void>;
  onDeleteAllSpeciesRecords?: Mock<(name: string) => void>;
  onDeleteSpecies?: Mock<(profile: SpeciesProfile) => void>;
  onDownloadTimestampedSpeciesBackup?: Mock<BackupFn>;
  onHydrateSnapshotForExport?: Mock<HydrateFn>;
}) {
  const handlers = {
    onNavigate: vi.fn(),
    onOpenAnimal: vi.fn(),
    onToggleTask: vi.fn(),
    onCompleteBreedingTask: vi.fn(),
    onRecalculatePostBirthTasks: vi.fn(),
    onSaveTask: vi.fn(),
    onDeleteTask: vi.fn(),
    onMoveHubBlock: vi.fn(),
    onReorderHubBlocks: vi.fn(),
    onExportTaskToCalendar: vi.fn(),
    onCopyTaskAppLink: vi.fn(),
    onClearHighlightedTask: vi.fn(),
    onSeedSpeciesSample: vi.fn(),
  };
  const onAssignAnimalToCage =
    options?.onAssignAnimalToCage ?? vi.fn<AssignCageFn>(async () => undefined);
  const onSaveShow = options?.onSaveShow ?? vi.fn<SaveShowFn>(async () => true);
  const onSaveCage = options?.onSaveCage ?? vi.fn<SaveCageFn>(async () => true);
  const onDeleteCage = options?.onDeleteCage ?? vi.fn<DeleteCageFn>();
  const onTogglePinSpecies = options?.onTogglePinSpecies ?? vi.fn<(name: string) => void>();
  const onDeleteSpeciesTestingData =
    options?.onDeleteSpeciesTestingData ?? vi.fn<(name: string) => void>();
  const onDeleteSpeciesNonTestingData =
    options?.onDeleteSpeciesNonTestingData ?? vi.fn<(name: string) => void>();
  const onDeleteAllSpeciesRecords =
    options?.onDeleteAllSpeciesRecords ?? vi.fn<(name: string) => void>();
  const onDeleteSpecies = options?.onDeleteSpecies ?? vi.fn<(profile: SpeciesProfile) => void>();
  const onDownloadTimestampedSpeciesBackup =
    options?.onDownloadTimestampedSpeciesBackup ?? vi.fn<BackupFn>();
  const onHydrateSnapshotForExport =
    options?.onHydrateSnapshotForExport ?? vi.fn<HydrateFn>(async () => snapshot);
  render(
    <SpeciesDashboardScreen
      snapshot={options?.snapshot ?? snapshot}
      activeData={options?.activeData ?? baseActiveData}
      settings={options?.settings ?? snapshot.settings}
      isPinned={options?.isPinned ?? false}
      existingSpeciesNames={
        options?.existingSpeciesNames ?? snapshot.speciesProfiles.map((profile) => profile.name)
      }
      deviceId="test-device"
      highlightedTaskId={null}
      onNavigate={handlers.onNavigate}
      onOpenAnimal={handlers.onOpenAnimal}
      onToggleTask={handlers.onToggleTask}
      onCompleteBreedingTask={handlers.onCompleteBreedingTask}
      onRecalculatePostBirthTasks={handlers.onRecalculatePostBirthTasks}
      onSaveTask={handlers.onSaveTask}
      onDeleteTask={handlers.onDeleteTask}
      onSaveCage={onSaveCage}
      onDeleteCage={onDeleteCage}
      onAssignAnimalToCage={onAssignAnimalToCage}
      onSaveShow={onSaveShow}
      onDeleteShow={vi.fn()}
      onSeedSpeciesSample={handlers.onSeedSpeciesSample}
      onTogglePinSpecies={onTogglePinSpecies}
      onSaveSpecies={vi.fn()}
      onDeleteSpecies={onDeleteSpecies}
      onDeleteSpeciesTestingData={onDeleteSpeciesTestingData}
      onDeleteSpeciesNonTestingData={onDeleteSpeciesNonTestingData}
      onDeleteAllSpeciesRecords={onDeleteAllSpeciesRecords}
      onDownloadTimestampedSpeciesBackup={onDownloadTimestampedSpeciesBackup}
      onMigrateAnimalsSpecies={vi.fn()}
      onMoveHubBlock={handlers.onMoveHubBlock}
      onReorderHubBlocks={handlers.onReorderHubBlocks}
      onExportTaskToCalendar={handlers.onExportTaskToCalendar}
      onCopyTaskAppLink={handlers.onCopyTaskAppLink}
      onClearHighlightedTask={handlers.onClearHighlightedTask}
      onClearHighlightedCage={vi.fn()}
      onHideSummaryGrid={vi.fn()}
      onLocateConflicts={vi.fn()}
      onOpenSettings={vi.fn()}
      onOpenImportExportHub={vi.fn()}
      onHydrateSnapshotForExport={onHydrateSnapshotForExport}
      onRescheduleTask={vi.fn()}
      onApplySmartEscalations={vi.fn()}
      onReconcileOutboxOps={vi.fn()}
      onResolveSyncConflict={vi.fn()}
      onDismissSyncConflict={vi.fn()}
      onBuildLocalDeltaJson={vi.fn(() => ({ filename: 'delta.json', content: '{}' }))}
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

afterEach(() => {
  cleanup();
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
    await waitFor(() =>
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
    await waitFor(() =>
      expect(onAssignAnimalToCage).toHaveBeenCalledWith(candidate.id, 'Cage B')
    );
    expect(screen.queryByRole('alert')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Remove Barn Doe from Cage B' }));
    await waitFor(() => expect(onAssignAnimalToCage).toHaveBeenCalledWith(occupant.id, ''));
  });
});

describe('SpeciesDashboardScreen show editor', () => {
  it('saves a new show with one entered animal and no empty result rows', async () => {
    const animal = animalFixture('animal-show-one', 'Rosie', '');
    const activeData: ActiveSpeciesData = {
      ...baseActiveData,
      animals: [animal],
      activeAnimals: [animal],
      herdById: new Map([[animal.id, animal]]),
      shows: [],
    };
    const { onSaveShow } = renderHub({ activeData });

    fireEvent.click(screen.getByRole('button', { name: 'Add Show' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Show & Results' });
    fireEvent.change(within(dialog).getByLabelText('Show Name *'), {
      target: { value: '  Spring Classic  ' },
    });
    tickAnimalCheckbox('Rosie');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Show' }));

    await waitFor(() => expect(onSaveShow).toHaveBeenCalledTimes(1));
    const payload = onSaveShow.mock.calls[0][0] as {
      name: string;
      species: string;
      enteredAnimalIds: string[];
      results?: ShowAnimalResult[];
    };
    expect(payload.name).toBe('Spring Classic');
    expect(payload.species).toBe(species.name);
    expect(payload.enteredAnimalIds).toEqual([animal.id]);
    expect(payload.results).toBeUndefined();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('warns when a withdrawal hold overlaps the show date and saves anyway on confirmation', async () => {
    const animal = animalFixture('animal-withdrawal', 'Hazel', '');
    const activeData: ActiveSpeciesData = {
      ...baseActiveData,
      animals: [animal],
      activeAnimals: [animal],
      herdById: new Map([[animal.id, animal]]),
      shows: [],
      careLogs: [withdrawLog(animal.id)],
    };
    const { onSaveShow } = renderHub({ activeData });

    fireEvent.click(screen.getByRole('button', { name: 'Add Show' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Show & Results' });
    fireEvent.change(within(dialog).getByLabelText('Show Name *'), {
      target: { value: 'Fall Double Open' },
    });
    tickAnimalCheckbox('Hazel');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Show' }));

    const warning = await screen.findByRole('alert');
    expect(warning.textContent).toContain('Medication Withdrawal Overlaps Show Date');
    expect(warning.textContent).toContain('Baytril');
    expect(onSaveShow).not.toHaveBeenCalled();

    fireEvent.click(within(warning).getByRole('button', { name: 'Adjust Selection' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(onSaveShow).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Show' }));
    fireEvent.click(
      within(await screen.findByRole('alert')).getByRole('button', { name: 'Save Show Anyway' })
    );
    await waitFor(() => expect(onSaveShow).toHaveBeenCalledTimes(1));
  });

  it('opens the stored show for editing with its results and saves a toggled award', async () => {
    const animal = animalFixture('animal-results', 'Willow', '');
    const storedShow = showFixture({
      id: 'show-results',
      name: 'Heartland Classic',
      enteredAnimalIds: [animal.id],
      results: [resultFixture(animal.id, { classPlacement: '1st Sr. Doe', awards: ['BOB'] })],
    });
    const activeData: ActiveSpeciesData = {
      ...baseActiveData,
      animals: [animal],
      activeAnimals: [animal],
      herdById: new Map([[animal.id, animal]]),
      shows: [storedShow],
    };
    const { onSaveShow } = renderHub({ activeData });

    fireEvent.click(screen.getByRole('button', { name: 'Results' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit Show & Results' });
    expect((within(dialog).getByLabelText('Show Name *') as HTMLInputElement).value).toBe(
      'Heartland Classic'
    );
    expect(
      (within(dialog).getByLabelText(`Class placement for ${animal.name}`) as HTMLInputElement)
        .value
    ).toBe('1st Sr. Doe');
    expect(within(dialog).getByRole('button', { name: 'BOB' }).getAttribute('aria-pressed')).toBe(
      'true'
    );

    fireEvent.click(within(dialog).getByRole('button', { name: 'BOS' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Show & Results' }));

    await waitFor(() => expect(onSaveShow).toHaveBeenCalledTimes(1));
    const payload = onSaveShow.mock.calls[0][0] as {
      id?: string;
      results?: ShowAnimalResult[];
    };
    expect(payload.id).toBe('show-results');
    expect(payload.results?.[0].awards).toEqual(['BOB', 'BOS']);
    expect(payload.results?.[0].classPlacement).toBe('1st Sr. Doe');
  });
});

const ELEG_DATA_URL = 'data:image/png;base64,eleg';

function optimizedFixture(fileName: string) {
  return {
    originalFileName: fileName,
    mimeType: 'image/png',
    width: 640,
    height: 480,
    originalBytes: 2048,
    storedBytes: 1024,
    savingsPercent: 50,
    thumbnailDataUrl: ELEG_DATA_URL,
    dataUrl: ELEG_DATA_URL,
  };
}

function installOptimizer(
  impl: ImageOptimizerPort['optimizeImageFile']
): Mock<ImageOptimizerPort['optimizeImageFile']> {
  const spy = vi.fn(impl);
  setImageOptimizerPort({
    optimizeImageFile: spy as unknown as ImageOptimizerPort['optimizeImageFile'],
    optimizeStagedImporterPhotos: vi.fn() as unknown as ImageOptimizerPort['optimizeStagedImporterPhotos'],
  });
  return spy;
}

function certificateFiles(count: number): File[] {
  return Array.from(
    { length: count },
    (_, index) => new File(['cert'], `cert-${index + 1}.png`, { type: 'image/png' })
  );
}

function openShowEditorFor(animalName: string): HTMLElement {
  fireEvent.click(screen.getByRole('button', { name: 'Add Show' }));
  const dialog = screen.getByRole('dialog', { name: 'Add Show & Results' });
  fireEvent.change(within(dialog).getByLabelText('Show Name *'), {
    target: { value: 'E-Leg Classic' },
  });
  tickAnimalCheckbox(animalName);
  return dialog;
}

function eLegFileInput(): HTMLInputElement {
  const input = document.querySelector('input[type="file"]');
  if (!input) throw new Error('No E-Leg file input rendered');
  return input as HTMLInputElement;
}

function attachCertificateFiles(files: File[]): void {
  fireEvent.change(eLegFileInput(), { target: { files } });
}

function vaultLabel(): string {
  return screen.getByText(/E-Leg Certificate Vault \(/).textContent ?? '';
}

describe('SpeciesDashboardScreen E-Leg certificate vault', () => {
  const animal = animalFixture('animal-eleg', 'Juniper', '');
  const activeData: ActiveSpeciesData = {
    ...baseActiveData,
    animals: [animal],
    activeAnimals: [animal],
    herdById: new Map([[animal.id, animal]]),
    shows: [],
  };

  it('attaches an optimized certificate, keeps its caption and saves it with the result', async () => {
    const optimize = installOptimizer(async (file) => optimizedFixture('optimized.png'));
    const { onSaveShow } = renderHub({ activeData });
    const dialog = openShowEditorFor('Juniper');

    attachCertificateFiles(certificateFiles(1));

    await waitFor(() => expect(vaultLabel()).toContain('(1/6)'));
    expect(optimize).toHaveBeenCalledTimes(1);
    expect(optimize.mock.calls[0][1]).toBe('balanced');
    expect(screen.getByAltText('optimized.png').getAttribute('src')).toBe(ELEG_DATA_URL);

    fireEvent.change(within(dialog).getByLabelText('Caption for optimized.png'), {
      target: { value: 'Sr. Doe e-leg' },
    });
    fireEvent.change(within(dialog).getByLabelText('Class placement for Juniper'), {
      target: { value: '1st Sr. Doe' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Show' }));

    await waitFor(() => expect(onSaveShow).toHaveBeenCalledTimes(1));
    const payload = onSaveShow.mock.calls[0][0] as { results?: ShowAnimalResult[] };
    const attachment = payload.results?.[0].eLegAttachments[0];
    expect(attachment?.fileName).toBe('optimized.png');
    expect(attachment?.caption).toBe('Sr. Doe e-leg');
    expect(attachment?.storedBytes).toBe(1024);
  });

  it('stops the selection at the six-certificate cap and says why', async () => {
    const optimize = installOptimizer(async (file) => optimizedFixture('optimized.png'));
    renderHub({ activeData });
    openShowEditorFor('Juniper');

    attachCertificateFiles(certificateFiles(7));

    await waitFor(() => expect(vaultLabel()).toContain('(6/6)'));
    expect(optimize).toHaveBeenCalledTimes(6);
    expect(eLegFileInput().disabled).toBe(true);

    attachCertificateFiles(certificateFiles(1));
    expect(screen.getByRole('alert').textContent).toContain(
      'Maximum 6 e-leg certificates per animal per show reached.'
    );
    expect(optimize).toHaveBeenCalledTimes(6);
  });

  it('reports an optimizer failure, attaches nothing and clears the busy state', async () => {
    installOptimizer(async () => {
      throw new Error('Canvas unavailable');
    });
    renderHub({ activeData });
    openShowEditorFor('Juniper');

    attachCertificateFiles(certificateFiles(1));

    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Canvas unavailable'));
    expect(vaultLabel()).toContain('(0/6)');
    expect(screen.getByText('Attach E-Leg Photo')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Save Show' }) as HTMLButtonElement).disabled
    ).toBe(false);
  });

  it('holds the busy state across an in-flight upload instead of accepting a second one', async () => {
    let resolveUpload: (value: ReturnType<typeof optimizedFixture>) => void = () => undefined;
    installOptimizer(
      () =>
        new Promise((resolve) => {
          resolveUpload = resolve;
        }) as unknown as ReturnType<ImageOptimizerPort['optimizeImageFile']>
    );
    renderHub({ activeData });
    openShowEditorFor('Juniper');

    attachCertificateFiles(certificateFiles(1));

    await waitFor(() => expect(screen.getByText('Compressing...')).toBeTruthy());
    expect(
      (screen.getByRole('button', { name: 'Save Show' }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(eLegFileInput().disabled).toBe(true);

    resolveUpload(optimizedFixture('cert-1.png'));

    await waitFor(() => expect(vaultLabel()).toContain('(1/6)'));
    expect(
      (screen.getByRole('button', { name: 'Save Show' }) as HTMLButtonElement).disabled
    ).toBe(false);
  });
});

describe('SpeciesDashboardScreen cage location editor', () => {
  it('saves a new location with trimmed fields, a clamped capacity and its feed and maintenance links', async () => {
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

    await waitFor(() => expect(onSaveCage).toHaveBeenCalledTimes(1));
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
    await waitFor(() => expect(screen.queryByLabelText('Cage or pen label')).toBeNull());
  });

  it('keeps the location form and the typed label when the save is refused', async () => {
    const onSaveCage = vi.fn<SaveCageFn>(async () => false);
    renderHub({ settings: cagesFirstSettings, onSaveCage });
    switchToCageList();

    fireEvent.click(screen.getByRole('button', { name: 'Add Location' }));
    fireEvent.change(screen.getByLabelText('Cage or pen label'), {
      target: { value: 'Hutch Z-1' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Location' }));

    await waitFor(() => expect(onSaveCage).toHaveBeenCalledTimes(1));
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

    await waitFor(() => expect(onSaveCage).toHaveBeenCalledTimes(1));
    expect(onSaveCage.mock.calls[0][0]).toMatchObject({
      id: cage.id,
      species: species.name,
      label: 'Cage C-2',
      section: 'North Wall',
      capacity: 4,
      notes: '',
    });
    await waitFor(() =>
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
    const { onDeleteSpeciesTestingData } = renderHub({
      activeData: { ...baseActiveData, testingRecordCount: 4, totalRecordCount: 4 },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Delete Testing Data (4)' }));
    let panel = screen.getByText(`Delete 4 sample/testing records in ${species.name}?`).parentElement;
    if (!panel) throw new Error('No delete-testing panel');
    expect(panel.textContent).toContain(
      `Real and imported ${species.name} animals, breedings, and photos stay intact.`
    );

    fireEvent.click(within(panel).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText(`Delete 4 sample/testing records in ${species.name}?`)).toBeNull();
    expect(onDeleteSpeciesTestingData).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Testing Data (4)' }));
    panel = screen.getByText(`Delete 4 sample/testing records in ${species.name}?`).parentElement;
    if (!panel) throw new Error('No delete-testing panel');
    fireEvent.click(
      within(panel).getByRole('button', { name: `Confirm Delete ${species.name} Testing Data` })
    );
    expect(onDeleteSpeciesTestingData).toHaveBeenCalledWith(species.name);
    expect(screen.queryByText(`Delete 4 sample/testing records in ${species.name}?`)).toBeNull();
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
      screen.getByRole('button', {
        name: `Download Timestamped ${species.name} Safety Backup`,
      })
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
      screen.getByText(`Remove empty ${species.name} species from your workspace?`)
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: `Confirm Remove ${species.name}` }));
    expect(onDeleteSpecies).toHaveBeenCalledWith(species);
    expect(
      screen.queryByText(`Remove empty ${species.name} species from your workspace?`)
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
    const dialog = await screen.findByRole('dialog', { name: `${species.name} Binder` });
    await waitFor(() =>
      expect(onHydrateSnapshotForExport).toHaveBeenCalledWith(snapshot, species.name)
    );

    fireEvent.click(within(dialog).getAllByRole('button', { name: 'Close preview' })[0]);
    await waitFor(() =>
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
  function housedData(): ActiveSpeciesData {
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
  }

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

    const panelTitleText = `Recommend Backing Up Before Clearing 2 Non-Testing ${species.name} Records`;
    fireEvent.click(screen.getByRole('button', { name: 'Clear Non-Testing Data (2)' }));
    const panel = screen.getByText(panelTitleText).parentElement;
    if (!panel) throw new Error('No non-testing clear panel');
    expect(panel.textContent).toContain(
      `Removes your real/imported ${species.name} animals, breedings, chores, and photos while keeping starter sample data intact.`
    );

    fireEvent.click(within(panel).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText(panelTitleText)).toBeNull();
    expect(onDeleteSpeciesNonTestingData).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Clear Non-Testing Data (2)' }));
    fireEvent.click(
      screen.getByRole('button', { name: `Download Timestamped ${species.name} Safety Backup` })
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
    renderHub({ activeData: housedData(), settings: cagesFirstSettings });

    fireEvent.click(screen.getByRole('button', { name: 'Expand' }));
    const board = screen.getByRole('dialog', {
      name: `${species.name} Facility Pen & Hutch-Row Board`,
    });
    expect(board.textContent).toContain('Cage A');
    expect(
      within(board).getByRole('button', { name: 'Print All QR Cards' })
    ).toBeTruthy();

    fireEvent.click(
      within(board).getByRole('button', { name: 'Close full-screen facility board' })
    );
    expect(
      screen.queryByRole('dialog', {
        name: `${species.name} Facility Pen & Hutch-Row Board`,
      })
    ).toBeNull();
  });

  it('previews QR cage cards for every housed animal and closes the preview', async () => {
    renderHub({ activeData: housedData(), settings: cagesFirstSettings });

    fireEvent.click(screen.getByRole('button', { name: 'QR Cards' }));
    const previewTitle = `QR Cage Cards — ${species.name} Facility (2)`;
    const preview = await screen.findByRole('dialog', { name: previewTitle }, { timeout: 5000 });
    expect(preview.textContent).toContain(
      'Scanning any printed QR code with a phone camera opens that animal'
    );

    fireEvent.click(within(preview).getAllByRole('button', { name: 'Close preview' })[0]);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: previewTitle })).toBeNull());
  });
});
