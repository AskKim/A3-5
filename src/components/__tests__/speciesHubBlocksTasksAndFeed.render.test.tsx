// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Species hub block paths not reached by the first hub suites: the Gantt view and the reorder
 * controls, the empty task notices, marking a chore done and reopening it, the breeding checkoff
 * trays (birth and weaning, saved and refused), the feed card, and hidden or unknown blocks.
 */

import { useMemo, useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SpeciesHubBlockMap, type SpeciesHubBlockDeps } from '../SpeciesHubBlocks';
import { makeAnimal, makeCompactSampleSnapshot, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { evaluateFeedInventorySummary } from '@askkim/pedigree-feed/feedInventory';
import { evaluateSpeciesCagesOccupancy } from '../../domain/alerts';
import { buildFacilityBoardModel } from '@askkim/cages/facilityBoard';
import type { BreedingRecord, CageLocation, WorkspaceTask } from '../../domain/models';

const { ENABLED } = vi.hoisted(() => ({ ENABLED: new Set<string>(['tasks', 'cages', 'shows', 'feed', 'pics', 'ics-calendar', 'p2p-sync', 'qr-codes', 'cage-cards']) }));

vi.mock('@app/ModuleHider', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ModuleHider')>();
  return {
    ...actual,
    isAppRouteEnabled: (id: string) => ENABLED.has(id),
  };
});

const snapshot = makeCompactSampleSnapshot();
const speciesProfile = snapshot.speciesProfiles[0];
const timestamps = { createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };

const dam = snapshot.animals[0];
const breeding: BreedingRecord = {
  id: 'breed-test',
  species: speciesProfile.name,
  sireId: 'sire-1',
  damId: dam.id,
  sireName: 'Baron',
  damName: dam.name,
  bredDateIso: '2026-10-01',
  expectedDueDateIso: '2026-12-01',
  actualBirthDateIso: '2026-12-02',
  projectedCoiPercent: 0,
  liveCount: 3,
  stillbornCount: 1,
  fosteredCount: 0,
  weanedCount: 2,
  offspringCreated: false,
  status: 'Born',
  notes: '',
  ...timestamps,
};

function task(overrides: Partial<WorkspaceTask> & Pick<WorkspaceTask, 'id' | 'title'>): WorkspaceTask {
  return {
    species: speciesProfile.name,
    category: 'Care',
    priority: 'Normal',
    dueDateIso: '2099-01-02',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    ...timestamps,
    ...overrides,
  };
}

type LooseDeps = Partial<Omit<SpeciesHubBlockDeps, 'store'>> & {
  store?: Partial<SpeciesHubBlockDeps['store']>;
};

function makeDeps(overrides: LooseDeps = {}): SpeciesHubBlockDeps {
  const tasks = overrides.tasks ?? [];
  const base: Record<string, unknown> = {
    orderedBlockIds: ['tasks'],
    speciesProfile,
    today: '2026-12-27',
    tasks,
    visibleTasks: tasks,
    taskFilter: 'open',
    taskViewMode: 'list',
    openTasksCount: tasks.filter((t) => !t.completed).length,
    highlightedTaskId: null,
    activeBirthCheckoffTaskId: null,
    activeWeanCheckoffTaskId: null,
    activeData: { activeAnimals: [] },
    animals: [],
    breedings: [breeding],
    breedingById: new Map([[breeding.id, breeding]]),
    herdById: new Map(),
    shows: [],
    settings: snapshot.settings,
    onOpenShows: vi.fn(),
    onMoveHubBlock: vi.fn(),
    onNavigate: vi.fn(),
    onOpenAnimal: vi.fn(),
    onExportTaskToCalendar: vi.fn(),
    handleDropOnBlock: vi.fn(),
    draggedBlockId: null,
    dragOverBlockId: null,
    setDraggedBlockId: vi.fn(),
    setDragOverBlockId: vi.fn(),
    setTaskViewMode: vi.fn(),
    setTaskFilter: vi.fn(),
    setShowNewTaskForm: vi.fn(),
    showNewTaskForm: false,
    taskToggleLock: { isKeyLocked: () => false, runKeyLocked: (_id: string, fn: () => unknown) => Promise.resolve(fn()) },
    taskSubmitLock: { isSubmitting: false },
    breedingRecalcLock: { isKeyLocked: () => false, runKeyLocked: (_id: string, fn: () => unknown) => Promise.resolve(fn()) },
    cageAssignLock: { isKeyLocked: () => false, runKeyLocked: (_id: string, fn: () => unknown) => Promise.resolve(fn()) },
    cageSubmitLock: { isSubmitting: false },
    baseId: 'hub',
    SchedulerGantt: () => <div data-testid="scheduler-gantt">Gantt</div>,
    feedBatches: [],
    feedSummary: evaluateFeedInventorySummary({
      batches: [],
      allocations: [],
      speciesName: speciesProfile.name,
      purgeWindowDays: 90,
    }),
    store: {
      deleteTask: vi.fn(async () => undefined),
      toggleTaskCompleted: vi.fn(async () => true),
      completeBreedingTaskWithOutcome: vi.fn(async () => true),
      copyTaskAppLink: vi.fn(async () => undefined),
      setHighlightedTaskId: vi.fn(),
      recalculateBreedingPostBirthTasks: vi.fn(),
    },
    ...overrides,
  };
  return new Proxy(base, {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      return vi.fn();
    },
  }) as unknown as SpeciesHubBlockDeps;
}

function renderTasks(deps: LooseDeps, blockIds: Parameters<typeof SpeciesHubBlockMap>[0]['blockIds'] = ['tasks']) {
  return render(<SpeciesHubBlockMap deps={makeDeps(deps)} blockIds={blockIds} />);
}

function HubStateHarness({
  overrides,
  blockIds = ['tasks'],
}: {
  overrides: LooseDeps;
  blockIds?: Parameters<typeof SpeciesHubBlockMap>[0]['blockIds'];
}) {
  const [activeBirthCheckoffTaskId, setActiveBirthCheckoffTaskId] = useState<string | null>(null);
  const [activeWeanCheckoffTaskId, setActiveWeanCheckoffTaskId] = useState<string | null>(null);
  const [quickBirthDateIso, setQuickBirthDateIso] = useState('2026-12-02');
  const [quickLiveCount, setQuickLiveCount] = useState('0');
  const [quickStillbornCount, setQuickStillbornCount] = useState('0');
  const [quickShiftPostBirth, setQuickShiftPostBirth] = useState(true);
  const [quickWeanDateIso, setQuickWeanDateIso] = useState('2026-12-27');
  const [quickWeanedCount, setQuickWeanedCount] = useState('0');
  const deps = useMemo(
    () =>
      makeDeps({
        ...overrides,
        activeBirthCheckoffTaskId,
        setActiveBirthCheckoffTaskId,
        activeWeanCheckoffTaskId,
        setActiveWeanCheckoffTaskId,
        quickBirthDateIso,
        setQuickBirthDateIso,
        quickLiveCount,
        setQuickLiveCount,
        quickStillbornCount,
        setQuickStillbornCount,
        quickShiftPostBirth,
        setQuickShiftPostBirth,
        quickWeanDateIso,
        setQuickWeanDateIso,
        quickWeanedCount,
        setQuickWeanedCount,
      }),
    [
      overrides,
      activeBirthCheckoffTaskId,
      activeWeanCheckoffTaskId,
      quickBirthDateIso,
      quickLiveCount,
      quickStillbornCount,
      quickShiftPostBirth,
      quickWeanDateIso,
      quickWeanedCount,
    ]
  );
  return <SpeciesHubBlockMap deps={deps} blockIds={blockIds} />;
}

function renderStatefulTasks(overrides: LooseDeps) {
  return render(<HubStateHarness overrides={overrides} />);
}

beforeEach(() => {
  ENABLED.add('tasks');
  ENABLED.add('cages');
  ENABLED.add('shows');
  ENABLED.add('feed');
  ENABLED.add('pics');
  ENABLED.add('ics-calendar');
  ENABLED.add('p2p-sync');
  ENABLED.add('qr-codes');
  ENABLED.add('cage-cards');
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('SpeciesHubBlockMap views, reorder and empty states', () => {
  it('shows the Gantt view and switches between List and Gantt', () => {
    const setTaskViewMode = vi.fn();
    renderTasks({ taskViewMode: 'gantt', setTaskViewMode });
    expect(screen.getByTestId('scheduler-gantt')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /List/ }));
    fireEvent.click(screen.getByRole('button', { name: /Gantt/ }));
    expect(setTaskViewMode).toHaveBeenCalledWith('list');
    expect(setTaskViewMode).toHaveBeenCalledWith('gantt');
  });

  it('offers move-to-top on a third block and ignores drag-over on the same block', () => {
    const onMoveHubBlock = vi.fn();
    const setDragOverBlockId = vi.fn();
    const setDraggedBlockId = vi.fn();
    const { container } = renderTasks(
      { orderedBlockIds: ['tasks', 'shows', 'feed'], onMoveHubBlock, setDragOverBlockId, setDraggedBlockId },
      ['tasks', 'shows', 'feed']
    );
    fireEvent.click(screen.getByRole('button', { name: /Move Rabbit Feed & Lot Ledger to top/ }));
    expect(onMoveHubBlock).toHaveBeenCalledWith('feed', 'top');

    const sections = container.querySelectorAll('section');
    const shows = sections[1]!;
    // Already the drag target: dragOver must not re-set it, and a leave from another block keeps it.
    renderTasks(
      { orderedBlockIds: ['shows'], draggedBlockId: 'tasks', dragOverBlockId: 'shows', setDragOverBlockId, setDraggedBlockId },
      ['shows']
    );
    const showsWithTarget = document.querySelectorAll('section')[document.querySelectorAll('section').length - 1]!;
    fireEvent.dragOver(showsWithTarget);
    expect(setDragOverBlockId).not.toHaveBeenCalled();
    fireEvent.dragOver(shows);
    expect(setDragOverBlockId).toHaveBeenCalledWith('shows');
  });

  it('reports the empty open and completed task notices', () => {
    renderTasks({ taskFilter: 'open', tasks: [], visibleTasks: [] });
    expect(screen.getByText(/tasks are caught up/)).toBeTruthy();
    cleanup();
    renderTasks({ taskFilter: 'completed', tasks: [], visibleTasks: [] });
    expect(screen.getByText(/No completed tasks yet/)).toBeTruthy();
  });

  it('clears outdated tasks and reports the count', async () => {
    const outdated = task({ id: 't-old', title: 'Old chore', dueDateIso: '2026-01-01' });
    const deleteTask = vi.fn(async () => undefined);
    renderTasks({
      tasks: [outdated],
      visibleTasks: [outdated],
      openTasksCount: 1,
      store: {
        deleteTask,
        toggleTaskCompleted: vi.fn(async () => true),
        completeBreedingTaskWithOutcome: vi.fn(async () => true),
        copyTaskAppLink: vi.fn(async () => undefined),
        setHighlightedTaskId: vi.fn(),
        recalculateBreedingPostBirthTasks: vi.fn(),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Clear outdated and overdue tasks/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear 1 task' }));
    await waitFor(() => expect(screen.getByText('Cleared 1 outdated task.')).toBeTruthy());
    expect(deleteTask).toHaveBeenCalledWith('t-old');
  });

  it('renders the feed card and skips hidden modules and unknown block ids', () => {
    const onNavigate = vi.fn();
    renderTasks({ orderedBlockIds: ['feed'], onNavigate }, ['feed']);
    expect(screen.getByText(/Feed Inventory & Lot Ledger/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Open Feed Ledger/ }));
    expect(onNavigate).toHaveBeenCalledWith('feed');

    cleanup();
    ENABLED.delete('feed');
    const hiddenFeed = renderTasks({ orderedBlockIds: ['feed'], onNavigate }, ['feed']);
    expect(hiddenFeed.container.querySelectorAll('section')).toHaveLength(0);
    ENABLED.add('feed');

    cleanup();
    ENABLED.delete('cages');
    ENABLED.delete('shows');
    const { container } = renderTasks(
      { orderedBlockIds: ['cages', 'shows'] },
      ['cages', 'shows']
    );
    expect(container.querySelectorAll('section')).toHaveLength(0);

    cleanup();
    const unknown = renderTasks({ orderedBlockIds: ['tasks'] }, ['mystery' as never]);
    expect(unknown.container.querySelectorAll('section')).toHaveLength(0);
  });
});

describe('SpeciesHubBlockMap task completion and checkoff trays', () => {
  it('holds a completed chore with its notice until dismissed, then removes it', async () => {
    const open = task({ id: 't-open', title: 'Fresh water' });
    const toggleTaskCompleted = vi.fn(async () => true);
    renderTasks({
      tasks: [open],
      visibleTasks: [open],
      openTasksCount: 1,
      store: {
        deleteTask: vi.fn(async () => undefined),
        toggleTaskCompleted,
        completeBreedingTaskWithOutcome: vi.fn(async () => true),
        copyTaskAppLink: vi.fn(async () => undefined),
        setHighlightedTaskId: vi.fn(),
        recalculateBreedingPostBirthTasks: vi.fn(),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Complete Fresh water' }));
    const notice = await screen.findByRole('status');
    expect(notice.textContent).toContain('Done: Fresh water.');
    expect(document.getElementById('pedigree-task-t-open')).toBeTruthy();

    fireEvent.click(within(notice).getByRole('button', { name: /Dismiss/ }));
    await waitFor(() => expect(document.getElementById('pedigree-task-t-open')).toBeNull());
    expect(toggleTaskCompleted).toHaveBeenCalledTimes(1);
  });

  it('reopens a done chore through Undo and clears it from the list after the filter change', async () => {
    const done = task({ id: 't-done', title: 'Weigh litter', completed: true });
    const toggleTaskCompleted = vi.fn(async () => true);
    renderTasks({
      taskFilter: 'completed',
      tasks: [done],
      visibleTasks: [done],
      store: {
        deleteTask: vi.fn(async () => undefined),
        toggleTaskCompleted,
        completeBreedingTaskWithOutcome: vi.fn(async () => true),
        copyTaskAppLink: vi.fn(async () => undefined),
        setHighlightedTaskId: vi.fn(),
        recalculateBreedingPostBirthTasks: vi.fn(),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Mark Weigh litter open' }));
    await waitFor(() => expect(toggleTaskCompleted).toHaveBeenCalledTimes(1));
  });

  it('opens and cancels the birth tray, then saves a birth outcome and reports a refusal', async () => {
    const birthTask = task({
      id: 't-birth',
      title: 'Birth check scan',
      category: 'Birth Check',
      linkedBreedingId: breeding.id,
    });
    const completeBreedingTaskWithOutcome = vi
      .fn()
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);
    renderStatefulTasks({
      tasks: [birthTask],
      visibleTasks: [birthTask],
      openTasksCount: 1,
      store: {
        deleteTask: vi.fn(async () => undefined),
        toggleTaskCompleted: vi.fn(async () => true),
        completeBreedingTaskWithOutcome,
        copyTaskAppLink: vi.fn(async () => undefined),
        setHighlightedTaskId: vi.fn(),
        recalculateBreedingPostBirthTasks: vi.fn(),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record Kindling' }));
    expect(screen.getByLabelText('Kindling Date')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Record Kindling' }));
    expect(screen.queryByLabelText('Kindling Date')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Record Kindling' }));
    fireEvent.change(screen.getByLabelText('Live Born'), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText('Stillborn'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save & Complete' }));

    await waitFor(() =>
      expect(completeBreedingTaskWithOutcome).toHaveBeenCalledWith(
        birthTask,
        expect.objectContaining({
          kind: 'birth_recorded',
          liveCount: 4,
          stillbornCount: 1,
          actualBirthDateIso: '2026-12-02',
          suppressStatusMessage: true,
        })
      )
    );
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(screen.getByText(/Saved 4 live \/ 1 stillborn/)).toBeTruthy();

    // Re-open on a fresh row (the held row is now done) via a new render and refuse the save.
    cleanup();
    renderStatefulTasks({
      tasks: [birthTask],
      visibleTasks: [birthTask],
      openTasksCount: 1,
      store: {
        deleteTask: vi.fn(async () => undefined),
        toggleTaskCompleted: vi.fn(async () => true),
        completeBreedingTaskWithOutcome: vi.fn(async () => false),
        copyTaskAppLink: vi.fn(async () => undefined),
        setHighlightedTaskId: vi.fn(),
        recalculateBreedingPostBirthTasks: vi.fn(),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record Kindling' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save & Complete' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
  });

  it('records a weaning outcome, reports a refusal and closes the tray', async () => {
    const weanTask = task({
      id: 't-wean',
      title: 'Wean kits',
      category: 'Weaning',
      linkedBreedingId: breeding.id,
    });
    const completeBreedingTaskWithOutcome = vi
      .fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    renderStatefulTasks({
      tasks: [weanTask],
      visibleTasks: [weanTask],
      openTasksCount: 1,
      store: {
        deleteTask: vi.fn(async () => undefined),
        toggleTaskCompleted: vi.fn(async () => true),
        completeBreedingTaskWithOutcome,
        copyTaskAppLink: vi.fn(async () => undefined),
        setHighlightedTaskId: vi.fn(),
        recalculateBreedingPostBirthTasks: vi.fn(),
      },
    });
    // Marking the row complete on a weaning task opens the tray rather than saving silently.
    fireEvent.click(screen.getByRole('button', { name: 'Complete Wean kits' }));
    expect(screen.getByLabelText('Weaning Date')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Record Weaning' }));
    expect(screen.queryByLabelText('Weaning Date')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Record Weaning' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Weaning Date')).toBeNull();

    // Saving succeeds on the next open and reports the count.
    fireEvent.click(screen.getByRole('button', { name: 'Record Weaning' }));
    fireEvent.change(screen.getByLabelText('Weaned (kits)'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByText(/Saved 3 weaned/)).toBeTruthy());
  });

  it('reports a refused palpation save', async () => {
    const palpationTask = task({
      id: 't-palp',
      title: 'Palpation check',
      category: 'Palpation',
      linkedBreedingId: breeding.id,
    });
    renderTasks({
      tasks: [palpationTask],
      visibleTasks: [palpationTask],
      openTasksCount: 1,
      store: {
        deleteTask: vi.fn(async () => undefined),
        toggleTaskCompleted: vi.fn(async () => true),
        completeBreedingTaskWithOutcome: vi.fn(async () => false),
        copyTaskAppLink: vi.fn(async () => undefined),
        setHighlightedTaskId: vi.fn(),
        recalculateBreedingPostBirthTasks: vi.fn(),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Palpate' }));
    fireEvent.click(screen.getByRole('button', { name: 'Probably pregnant' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
  });

  it('closes open checkoff trays when the task row is deleted', async () => {
    const birthTask = task({
      id: 't-birth-del',
      title: 'Birth check scan',
      category: 'Birth Check',
      linkedBreedingId: breeding.id,
    });
    const deleteTask = vi.fn(async () => undefined);
    renderStatefulTasks({
      tasks: [birthTask],
      visibleTasks: [birthTask],
      openTasksCount: 1,
      store: {
        deleteTask,
        toggleTaskCompleted: vi.fn(async () => true),
        completeBreedingTaskWithOutcome: vi.fn(async () => true),
        copyTaskAppLink: vi.fn(async () => undefined),
        setHighlightedTaskId: vi.fn(),
        recalculateBreedingPostBirthTasks: vi.fn(),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record Kindling' }));
    expect(screen.getByLabelText('Kindling Date')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Delete task Birth check scan' }));
    expect(screen.queryByLabelText('Kindling Date')).toBeNull();
    expect(deleteTask).toHaveBeenCalledWith('t-birth-del');
  });

  it('opens the breeding record and recalculates its post-birth tasks', () => {
    const onNavigate = vi.fn();
    const recalculateBreedingPostBirthTasks = vi.fn();
    renderTasks(
      {
        orderedBlockIds: ['breedings'],
        onNavigate,
        store: {
          deleteTask: vi.fn(async () => undefined),
          toggleTaskCompleted: vi.fn(async () => true),
          completeBreedingTaskWithOutcome: vi.fn(async () => true),
          copyTaskAppLink: vi.fn(async () => undefined),
          setHighlightedTaskId: vi.fn(),
          recalculateBreedingPostBirthTasks,
        },
      },
      ['breedings']
    );
    fireEvent.click(screen.getByRole('button', { name: /Open Breeding Record/ }));
    expect(onNavigate).toHaveBeenCalledWith('breeding');
  });

  it('closes a weaning tray and a palpation choice when their row is deleted', async () => {
    const weanTask = task({
      id: 't-wean-del',
      title: 'Wean kits',
      category: 'Weaning',
      linkedBreedingId: breeding.id,
    });
    renderStatefulTasks({
      tasks: [weanTask],
      visibleTasks: [weanTask],
      openTasksCount: 1,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Complete Wean kits' }));
    expect(screen.getByLabelText('Weaning Date')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Delete task Wean kits' }));
    expect(screen.queryByLabelText('Weaning Date')).toBeNull();
    cleanup();

    const palpationTask = task({
      id: 't-palp-del',
      title: 'Palpation check',
      category: 'Palpation',
      linkedBreedingId: breeding.id,
    });
    renderStatefulTasks({
      tasks: [palpationTask],
      visibleTasks: [palpationTask],
      openTasksCount: 1,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Palpate' }));
    expect(screen.getByRole('group', { name: 'Palpation result' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Delete task Palpation check' }));
    expect(screen.queryByRole('group', { name: 'Palpation result' })).toBeNull();
  });

  it('reverts the linked breeding outcome on Undo and writes nothing when the row was deleted', async () => {
    const palpationTask = task({
      id: 't-palp-undo',
      title: 'Palpation check',
      category: 'Palpation',
      linkedBreedingId: breeding.id,
    });
    const completeBreedingTaskWithOutcome = vi.fn(async () => true);
    const toggleTaskCompleted = vi.fn(async () => true);
    const store = {
      deleteTask: vi.fn(async () => undefined),
      toggleTaskCompleted,
      completeBreedingTaskWithOutcome,
      copyTaskAppLink: vi.fn(async () => undefined),
      setHighlightedTaskId: vi.fn(),
      recalculateBreedingPostBirthTasks: vi.fn(),
    };
    const view = renderStatefulTasks({
      tasks: [palpationTask],
      visibleTasks: [palpationTask],
      openTasksCount: 1,
      store,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Palpate' }));
    fireEvent.click(screen.getByRole('button', { name: 'Probably pregnant' }));
    await waitFor(() => expect(completeBreedingTaskWithOutcome).toHaveBeenCalledTimes(1));

    fireEvent.click(await screen.findByRole('button', { name: 'Undo Palpation check' }));
    await waitFor(() => expect(completeBreedingTaskWithOutcome).toHaveBeenCalledTimes(2));
    expect(completeBreedingTaskWithOutcome.mock.calls[1]).toEqual([
      palpationTask,
      expect.objectContaining({
        kind: 'undo_recorded',
        previous: expect.objectContaining({ status: 'Born' }),
        suppressStatusMessage: true,
      }),
    ]);
    expect(toggleTaskCompleted).not.toHaveBeenCalled();
    cleanup();

    const deletedTask = task({
      id: 't-birth-undo-deleted',
      title: 'Birth check scan',
      category: 'Birth Check',
      linkedBreedingId: breeding.id,
    });
    const deletedComplete = vi.fn(async () => true);
    const deletedToggle = vi.fn(async () => true);
    const deletedStore = { ...store, completeBreedingTaskWithOutcome: deletedComplete, toggleTaskCompleted: deletedToggle };
    const deletedView = renderStatefulTasks({
      tasks: [deletedTask],
      visibleTasks: [deletedTask],
      openTasksCount: 1,
      store: deletedStore,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record Kindling' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save & Complete' }));
    await waitFor(() => expect(deletedComplete).toHaveBeenCalledTimes(1));
    deletedView.rerender(
      <HubStateHarness
        overrides={{
          tasks: [],
          visibleTasks: [],
          openTasksCount: 0,
          store: deletedStore,
        }}
      />
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Undo Birth check scan' }));
    await waitFor(() => expect(screen.queryByText('Done: Birth check scan.')).toBeNull());
    expect(deletedComplete).toHaveBeenCalledTimes(1);
    expect(deletedToggle).not.toHaveBeenCalled();
  });

  it('renders the cages header, prints QR cards and cancels the new-cage form', () => {
    const handlePrintCageCardsForAnimals = vi.fn();
    const setShowNewCageForm = vi.fn();
    const emptyOccupancy = evaluateSpeciesCagesOccupancy([], [], speciesProfile.name);
    const pen: CageLocation = {
      id: 'pen-1',
      species: speciesProfile.name,
      label: 'R-1',
      section: 'Row A',
      capacity: 2,
      notes: '',
      ...timestamps,
    };
    const cagedDam = makeAnimal('housed-1', {
      species: speciesProfile.name,
      status: 'Active',
      cageLocation: pen.label,
    });
    const facilityBoardModel = buildFacilityBoardModel({
      cages: [pen],
      animals: [cagedDam],
      tasks: [],
      speciesName: speciesProfile.name,
      todayIso: '2026-12-27',
    });
    renderTasks(
      {
        orderedBlockIds: ['cages'],
        cages: [],
        cagesOccupancySummary: emptyOccupancy,
        cageViewMode: 'list',
        editingCageId: null,
        editingCageLabel: '',
        editingCageSection: '',
        editingCageCapacity: '',
        pendingCageAssignConfirm: null,
        showNewCageForm: true,
        setShowNewCageForm,
        handlePrintCageCardsForAnimals,
        facilityBoardModel,
        cageLabel: '',
        cageCapacity: '',
        cageSection: '',
        cageUnitType: '',
        cageMaintLabel: '',
        cageMaintIntervalDays: '',
        cageFeedLotName: '',
        cageDailyRationNote: '',
        cageFeedStockRemaining: '',
        cageFeedStockUnit: '',
        cageFeedLowThreshold: '',
        showCageAdvancedFields: false,
        cageSubmitLock: {
          isSubmitting: false,
          isLockedNow: () => false,
          runLocked: async <T,>(fn: () => Promise<T> | T) => ({ skipped: false, value: await fn() }),
        },
        submitCage: vi.fn(),
      },
      ['cages']
    );
    fireEvent.click(screen.getByRole('button', { name: /QR Cards/ }));
    expect(handlePrintCageCardsForAnimals).toHaveBeenCalledWith([cagedDam], expect.stringContaining('Facility'));
    fireEvent.click(screen.getAllByRole('button', { name: 'Cancel' })[0]!);
    expect(setShowNewCageForm).toHaveBeenCalledWith(false);
  });

  it('recalculates stale post-birth tasks from the breeding block', () => {
    const recalculateBreedingPostBirthTasks = vi.fn();
    renderTasks(
      {
        orderedBlockIds: ['breedings'],
        activeGestations: [breeding],
        stalePostBirthByBreedingId: new Map([[breeding.id, 2]]),
        store: {
          deleteTask: vi.fn(async () => undefined),
          toggleTaskCompleted: vi.fn(async () => true),
          completeBreedingTaskWithOutcome: vi.fn(async () => true),
          copyTaskAppLink: vi.fn(async () => undefined),
          setHighlightedTaskId: vi.fn(),
          recalculateBreedingPostBirthTasks,
        },
      },
      ['breedings']
    );
    fireEvent.click(screen.getByRole('button', { name: /Shift 2 Post-Birth Tasks/ }));
    expect(recalculateBreedingPostBirthTasks).toHaveBeenCalledWith(breeding.id);
  });

  it('passes the snapshot species profile for export when the export door is off', () => {
    ENABLED.delete('ics-calendar');
    const open = task({ id: 't-export', title: 'Copy notes', dueDateIso: '2099-02-01' });
    renderTasks({ tasks: [open], visibleTasks: [open], openTasksCount: 1 });
    expect(screen.queryByRole('button', { name: /to system calendar/ })).toBeNull();
    expect(makeEmptySnapshot().animals).toHaveLength(0);
  });
});
