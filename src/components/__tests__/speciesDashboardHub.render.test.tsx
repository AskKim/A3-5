// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Species hub behaviour coverage: the reorderable module blocks (stored order, arrow moves, drag
 * reorder), the chore list/gantt switch and its lazy Gantt boundary, the chore form and row actions,
 * and the breeding checkoff shortcuts (palpation result buttons and the inline birth tray).
 *
 * The SchedulerGantt child is stubbed: it has its own suites, and the boundary this file is
 * responsible for is that the lazy module resolves inside the errors/lazy wrappers with the hub's
 * task list handed to it. Everything else is the real component against the predefined sample workspace
 * with only the tasks, breedings and settings this file needs swapped in.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type {
  WorkspaceSnapshot,
  WorkspaceTask,
  BreedingRecord,
  SpeciesProfile,
} from '../../domain/models';
import { todayDateIso } from '../../domain/models';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';

vi.mock('../SchedulerGantt', () => ({
  SchedulerGantt: ({
    speciesProfile,
    tasks,
  }: {
    speciesProfile: SpeciesProfile;
    tasks: WorkspaceTask[];
  }) => (
    <div data-testid="gantt-stub">
      {`${speciesProfile.name} scheduler · ${tasks.length} chores`}
    </div>
  ),
}));

// jsdom has no layout engine, so the highlight effect would throw on scrollIntoView.
Object.defineProperty(Element.prototype, 'scrollIntoView', {
  configurable: true,
  value: vi.fn(),
});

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

const snapshot = buildFullPredefinedSampleSnapshot();
const baseActiveData = activeDataFrom(snapshot, snapshot.speciesProfiles[0].name);
const species = baseActiveData.speciesProfile;
const speciesKey = species.name.trim().toLowerCase();
const dam = baseActiveData.animals[0];
const sire = baseActiveData.animals[1] ?? baseActiveData.animals[0];
const timestamps = { createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };

const breeding: BreedingRecord = {
  id: 'breed-hub-test',
  species: species.name,
  sireId: sire.id,
  damId: dam.id,
  sireName: sire.name,
  damName: dam.name,
  bredDateIso: '2026-10-01',
  expectedDueDateIso: '2026-12-01',
  actualBirthDateIso: '',
  projectedCoiPercent: 3.25,
  liveCount: 0,
  stillbornCount: 0,
  fosteredCount: 0,
  weanedCount: 0,
  offspringCreated: false,
  status: 'Bred',
  notes: '',
  ...timestamps,
};

function task(overrides: Partial<WorkspaceTask> & Pick<WorkspaceTask, 'id' | 'title'>): WorkspaceTask {
  return {
    species: species.name,
    category: 'Care',
    priority: 'Normal',
    dueDateIso: '2026-12-05',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    ...timestamps,
    ...overrides,
  };
}

const palpationTask = task({
  id: 'task-palpation',
  title: 'Palpation check',
  category: 'Palpation',
  priority: 'High',
  linkedBreedingId: breeding.id,
  linkedAnimalId: dam.id,
  linkedAnimalName: dam.name,
});
const birthCheckTask = task({
  id: 'task-birth-check',
  title: 'Birth check scan',
  category: 'Birth Check',
  linkedBreedingId: breeding.id,
});
const overdueTask = task({
  id: 'task-overdue',
  title: 'Scrub water bottles',
  dueDateIso: '2026-01-02',
});
const doneTask = task({
  id: 'task-done',
  title: 'Weigh the litter',
  completed: true,
  dueDateIso: '2026-11-20',
});

const hubTasks = [palpationTask, birthCheckTask, overdueTask, doneTask];
const hubActiveData: ActiveSpeciesData = {
  ...baseActiveData,
  breedings: [breeding],
  tasks: hubTasks,
};

function renderHub(options?: {
  activeData?: ActiveSpeciesData;
  settings?: WorkspaceSnapshot['settings'];
  highlightedTaskId?: string | null;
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
  render(
    <SpeciesDashboardScreen
      snapshot={snapshot}
      activeData={options?.activeData ?? hubActiveData}
      settings={options?.settings ?? snapshot.settings}
      isPinned={false}
      existingSpeciesNames={snapshot.speciesProfiles.map((profile) => profile.name)}
      deviceId="test-device"
      highlightedTaskId={options?.highlightedTaskId ?? null}
      onNavigate={handlers.onNavigate}
      onOpenAnimal={handlers.onOpenAnimal}
      onToggleTask={handlers.onToggleTask}
      onCompleteBreedingTask={handlers.onCompleteBreedingTask}
      onRecalculatePostBirthTasks={handlers.onRecalculatePostBirthTasks}
      onSaveTask={handlers.onSaveTask}
      onDeleteTask={handlers.onDeleteTask}
      onSaveCage={vi.fn()}
      onDeleteCage={vi.fn()}
      onAssignAnimalToCage={vi.fn()}
      onSaveShow={vi.fn()}
      onDeleteShow={vi.fn()}
      onSeedSpeciesSample={handlers.onSeedSpeciesSample}
      onTogglePinSpecies={vi.fn()}
      onSaveSpecies={vi.fn()}
      onDeleteSpecies={vi.fn()}
      onDeleteSpeciesTestingData={vi.fn()}
      onDeleteSpeciesNonTestingData={vi.fn()}
      onDeleteAllSpeciesRecords={vi.fn()}
      onDownloadTimestampedSpeciesBackup={vi.fn()}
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
  return handlers;
}

function reorderLabels(): string[] {
  return screen
    .getAllByRole('group')
    .map((group) => group.getAttribute('aria-label') ?? '')
    .filter((label) => label.startsWith('Reorder '));
}

function blockSection(headingPattern: RegExp): HTMLElement {
  const heading = screen.getByRole('heading', { name: headingPattern });
  const section = heading.closest('section');
  if (!section) throw new Error('Block section not found');
  return section;
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('SpeciesDashboardScreen module blocks', () => {
  it('renders blocks in the stored order and exposes the arrow reorder controls', () => {
    const handlers = renderHub({
      settings: {
        ...snapshot.settings,
        speciesHubBlockOrder: {
          [speciesKey]: ['feed', 'shows', 'tasks', 'breedings', 'cages'],
        },
      },
    });

    expect(reorderLabels()).toEqual([
      `Reorder ${species.name} Feed & Lot Ledger block`,
      'Reorder Shows & Events block',
      `Reorder ${species.name} Master Task List block`,
      `Reorder Upcoming ${species.birthEventLabel}s & Active Pairings block`,
      `Reorder ${species.name} Cages & Pens block`,
    ]);

    const tasksGroup = screen.getByRole('group', {
      name: `Reorder ${species.name} Master Task List block`,
    });
    fireEvent.click(within(tasksGroup).getByRole('button', { name: `Move ${species.name} Master Task List up` }));
    fireEvent.click(within(tasksGroup).getByRole('button', { name: `Move ${species.name} Master Task List down` }));
    fireEvent.click(within(tasksGroup).getByRole('button', { name: `Move ${species.name} Master Task List to top` }));

    expect(handlers.onMoveHubBlock.mock.calls).toEqual([
      ['tasks', 'up'],
      ['tasks', 'down'],
      ['tasks', 'top'],
    ]);
  });

  it('reorders the blocks when one card is dropped on another', () => {
    const handlers = renderHub({
      settings: {
        ...snapshot.settings,
        speciesHubBlockOrder: {
          [speciesKey]: ['feed', 'shows', 'tasks', 'breedings', 'cages'],
        },
      },
    });

    const dataTransfer = { effectAllowed: '', setData: vi.fn() };
    const feedSection = blockSection(/Feed Inventory & Lot Ledger/);
    const tasksSection = blockSection(new RegExp(`${species.name} Master Task List`));

    fireEvent.dragStart(feedSection, { dataTransfer });
    expect(dataTransfer.effectAllowed).toBe('move');
    fireEvent.dragOver(tasksSection, { dataTransfer });
    fireEvent.drop(tasksSection, { dataTransfer });

    expect(handlers.onReorderHubBlocks).toHaveBeenCalledWith([
      'shows',
      'tasks',
      'feed',
      'breedings',
      'cages',
    ]);
  });

  it('switches the chore block to the lazily loaded Gantt and back to the checklist', async () => {
    renderHub();

    const viewModeGroup = screen.getByRole('group', { name: 'Chore view mode' });
    expect(within(viewModeGroup).getByRole('button', { name: 'List' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByTestId('gantt-stub')).toBeNull();

    fireEvent.click(within(viewModeGroup).getByRole('button', { name: 'Gantt' }));

    const gantt = await screen.findByTestId('gantt-stub');
    expect(gantt.textContent).toBe(`${species.name} scheduler · ${hubTasks.length} chores`);
    expect(screen.queryByRole('button', { name: /^Open \(/ })).toBeNull();

    fireEvent.click(within(viewModeGroup).getByRole('button', { name: 'List' }));
    await waitFor(() => expect(screen.queryByTestId('gantt-stub')).toBeNull());
    expect(screen.getByRole('button', { name: /^Open \(/ })).toBeTruthy();
  });
});

describe('SpeciesDashboardScreen chore list', () => {
  it('toggles, filters, exports and deletes chores from the list rows', async () => {
    const handlers = renderHub();

    const palpationRow = document.getElementById(`pedigree-task-${palpationTask.id}`);
    if (!palpationRow) throw new Error('palpation row missing');
    expect(palpationRow.textContent).toContain('High priority');
    expect(palpationRow.textContent).toContain('Due ');

    const overdueRow = document.getElementById(`pedigree-task-${overdueTask.id}`);
    if (!overdueRow) throw new Error('overdue row missing');
    expect(overdueRow.textContent).toContain('Overdue:');

    fireEvent.click(within(palpationRow).getByRole('button', { name: /^Complete / }));
    await waitFor(() => expect(handlers.onToggleTask).toHaveBeenCalledWith(palpationTask));

    fireEvent.click(
      within(palpationRow).getByRole('button', { name: /to system calendar$/ })
    );
    expect(handlers.onExportTaskToCalendar).toHaveBeenCalledWith(palpationTask);
    fireEvent.click(within(palpationRow).getByRole('button', { name: /^Copy app link for / }));
    expect(handlers.onCopyTaskAppLink).toHaveBeenCalledWith(palpationTask);

    fireEvent.click(screen.getByRole('button', { name: /^Done \(/ }));
    expect(document.getElementById(`pedigree-task-${doneTask.id}`)).toBeTruthy();
    expect(document.getElementById(`pedigree-task-${overdueTask.id}`)).toBeNull();

    const doneRow = document.getElementById(`pedigree-task-${doneTask.id}`);
    if (!doneRow) throw new Error('done row missing');
    fireEvent.click(within(doneRow).getByRole('button', { name: /^Mark / }));
    await waitFor(() => expect(handlers.onToggleTask).toHaveBeenCalledWith(doneTask));

    fireEvent.click(within(doneRow).getByRole('button', { name: /^Delete chore / }));
    expect(handlers.onDeleteTask).toHaveBeenCalledWith(doneTask.id);
  });

  it('saves a new chore through the inline form', async () => {
    const handlers = renderHub();

    fireEvent.click(screen.getByRole('button', { name: 'Add Chore' }));
    fireEvent.change(screen.getByLabelText('Chore title'), {
      target: { value: 'Soak the feed bowls' },
    });
    fireEvent.change(screen.getByLabelText('Chore category'), { target: { value: 'Health' } });
    fireEvent.change(screen.getByLabelText('Chore priority'), { target: { value: 'High' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Chore' }));

    await waitFor(() =>
      expect(handlers.onSaveTask).toHaveBeenCalledWith(
        expect.objectContaining({
          species: species.name,
          title: 'Soak the feed bowls',
          category: 'Health',
          priority: 'High',
          dueDateIso: todayDateIso(),
          completed: false,
          linkedAnimalId: '',
          linkedBreedingId: '',
        })
      )
    );
    await waitFor(() => expect(screen.queryByLabelText('Chore title')).toBeNull());
  });

  it('jumps to a highlighted chore from the calendar and clears the highlight', async () => {
    const handlers = renderHub({ highlightedTaskId: doneTask.id });

    const doneRow = await waitFor(() => {
      const row = document.getElementById(`pedigree-task-${doneTask.id}`);
      if (!row) throw new Error('highlighted row missing');
      return row;
    });

    await waitFor(() => expect(Element.prototype.scrollIntoView).toHaveBeenCalled());
    fireEvent.click(within(doneRow).getByRole('button', { name: /Opened from calendar \(dismiss\)/ }));
    expect(handlers.onClearHighlightedTask).toHaveBeenCalled();
  });
});

describe('SpeciesDashboardScreen breeding chore shortcuts', () => {
  it('records palpation outcomes straight from the chore row', async () => {
    const handlers = renderHub();

    const palpationRow = document.getElementById(`pedigree-task-${palpationTask.id}`);
    if (!palpationRow) throw new Error('palpation row missing');

    fireEvent.click(within(palpationRow).getByRole('button', { name: 'Palpated +' }));
    await waitFor(() =>
      expect(handlers.onCompleteBreedingTask).toHaveBeenCalledWith(palpationTask, {
        kind: 'palpated_positive',
      })
    );

    fireEvent.click(within(palpationRow).getByRole('button', { name: 'Missed / Open' }));
    await waitFor(() =>
      expect(handlers.onCompleteBreedingTask).toHaveBeenCalledWith(palpationTask, {
        kind: 'missed',
      })
    );
  });

  it('opens the inline birth tray and submits the litter counts', async () => {
    const handlers = renderHub();

    const birthRow = document.getElementById(`pedigree-task-${birthCheckTask.id}`);
    if (!birthRow) throw new Error('birth-check row missing');

    const trayButton = within(birthRow).getByRole('button', {
      name: `Record ${species.birthEventLabel}`,
    });
    fireEvent.click(trayButton);
    expect(trayButton.getAttribute('aria-expanded')).toBe('true');

    fireEvent.change(within(birthRow).getByLabelText('Live Born'), { target: { value: '6' } });
    fireEvent.change(within(birthRow).getByLabelText('Stillborn'), { target: { value: '1' } });
    fireEvent.click(
      within(birthRow).getByRole('checkbox', {
        name: /Shift pending weaning\/rebreed chores/,
      })
    );
    fireEvent.click(within(birthRow).getByRole('button', { name: 'Save & Complete' }));

    await waitFor(() =>
      expect(handlers.onCompleteBreedingTask).toHaveBeenCalledWith(
        birthCheckTask,
        expect.objectContaining({
          kind: 'birth_recorded',
          liveCount: 6,
          stillbornCount: 1,
          shiftPostBirthTasks: false,
        })
      )
    );

    expect(trayButton.getAttribute('aria-expanded')).toBe('false');
  });

  it('closes the birth tray without recording when cancelled', () => {
    const handlers = renderHub();

    const birthRow = document.getElementById(`pedigree-task-${birthCheckTask.id}`);
    if (!birthRow) throw new Error('birth-check row missing');

    fireEvent.click(within(birthRow).getByRole('button', { name: `Record ${species.birthEventLabel}` }));
    fireEvent.click(within(birthRow).getByRole('button', { name: 'Cancel' }));

    expect(within(birthRow).queryByLabelText('Live Born')).toBeNull();
    expect(handlers.onCompleteBreedingTask).not.toHaveBeenCalled();
  });
});

describe('SpeciesDashboardScreen empty species', () => {
  it('shows the ready-to-start hub and seeds testing records', () => {
    const handlers = renderHub({
      activeData: {
        ...baseActiveData,
        animals: [],
        activeAnimals: [],
        archivedAnimals: [],
        herdById: new Map(),
        breedings: [],
        tasks: [],
        totalRecordCount: 0,
        nonTestingRecordCount: 0,
      },
    });

    expect(screen.getByText(`${species.name} Workspace Hub is Ready`)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'Add Testing Data' })[0]);
    expect(handlers.onSeedSpeciesSample).toHaveBeenCalledWith(species.name);

    fireEvent.click(screen.getByRole('button', { name: `Open ${species.name} Herd` }));
    expect(handlers.onNavigate).toHaveBeenCalledWith('herd');
  });
});
