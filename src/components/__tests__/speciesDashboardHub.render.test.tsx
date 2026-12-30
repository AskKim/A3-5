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

import fs from 'node:fs';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import { buildDashboardStoreStub } from './support/dashboardStoreStub';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { activeDataFrom } from './activeSpeciesDataFixture';
import type {
  WorkspaceSnapshot,
  WorkspaceTask,
  BreedingRecord,
  SpeciesProfile,
} from '../../domain/models';
import { formatReadableDate, todayDateIso } from '../../domain/models';
import { makeAnimal, makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';

// `feed`, `shows` and `healthReference` are switched off in the shipped build; these cases exercise
// the cards they add to the hub, so the module switches are forced on here.
const { HIDDEN_MODULES } = vi.hoisted(() => ({ HIDDEN_MODULES: new Set<string>() }));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const forced = new Set([
    'cages',
    'feed',
    'shows',
    'healthReference',
    'judge',
    'economics',
    'journal',
    'youth-4h-books',
    'youth-ffa-books',
  ]);
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      HIDDEN_MODULES.has(id)
        ? false
        : forced.has(id)
          ? true
          : actual.isModuleEnabled(config, id),
  };
});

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

// The hub and its child blocks are decorated with lucide icons; the cases assert text, roles and
// counts, never the SVG artwork. Stubbing the icon components keeps the same DOM labels and button
// names without rebuilding icon trees on every hub render.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

// jsdom has no layout engine, so the highlight effect would throw on scrollIntoView.
Object.defineProperty(Element.prototype, 'scrollIntoView', {
  configurable: true,
  writable: true,
  value: vi.fn(),
});

const snapshot = makeCompactSampleSnapshot();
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
    dueDateIso: todayDateIso(),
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
const weanedBreeding: BreedingRecord = {
  ...breeding,
  id: 'breed-wean-test',
  status: 'Born',
  actualBirthDateIso: '2026-11-15',
  liveCount: 4,
};
const weaningTask = task({
  id: 'task-wean',
  title: 'Wean kits: first litter',
  category: 'Weaning',
  linkedBreedingId: weanedBreeding.id,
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
const noTasksActiveData: ActiveSpeciesData = { ...baseActiveData, tasks: [] };
const weanedActiveData: ActiveSpeciesData = {
  ...baseActiveData,
  breedings: [weanedBreeding],
  tasks: [weaningTask],
};
const emptyActiveData: ActiveSpeciesData = {
  ...baseActiveData,
  animals: [],
  activeAnimals: [],
  archivedAnimals: [],
  herdById: new Map(),
  breedings: [],
  tasks: [],
  totalRecordCount: 0,
  nonTestingRecordCount: 0,
};
const storedOrderSettings: WorkspaceSnapshot['settings'] = {
  ...snapshot.settings,
  speciesHubBlockOrder: {
    [speciesKey]: ['feed', 'shows', 'tasks', 'breedings', 'cages'],
  },
};

function renderHub(options?: {
  activeData?: ActiveSpeciesData;
  settings?: WorkspaceSnapshot['settings'];
  highlightedTaskId?: string | null;
}) {
  const viewSnapshot = options?.settings ? { ...snapshot, settings: options.settings } : snapshot;
  const navigate = vi.fn();
  const openAnimal = vi.fn();
  const toggleTaskCompleted = vi.fn();
  const completeBreedingTaskWithOutcome = vi.fn();
  const recalculateBreedingPostBirthTasks = vi.fn();
  const saveTask = vi.fn();
  const deleteTask = vi.fn();
  const moveSpeciesHubBlock = vi.fn();
  const reorderSpeciesHubBlocks = vi.fn();
  const exportTasksToCalendar = vi.fn();
  const copyTaskAppLink = vi.fn();
  const setHighlightedTaskId = vi.fn();
  const seedSpeciesSampleData = vi.fn();
  const store = buildDashboardStoreStub(viewSnapshot, {
    activeSpeciesName: species.name,
    toggleTaskCompleted,
    completeBreedingTaskWithOutcome,
    recalculateBreedingPostBirthTasks,
    saveTask,
    deleteTask,
    moveSpeciesHubBlock,
    reorderSpeciesHubBlocks,
    exportTasksToCalendar,
    copyTaskAppLink,
    setHighlightedTaskId,
    seedSpeciesSampleData,
    highlightedTaskId: options?.highlightedTaskId ?? null,
  });
  render(
    <SpeciesDashboardScreen
      store={store}
      snapshot={viewSnapshot}
      activeData={options?.activeData ?? hubActiveData}
      isPinned={false}
      onNavigate={navigate}
      onOpenAnimal={openAnimal}
      onOpenSettings={vi.fn()}
      onOpenImportExportHub={vi.fn()}
      onOpenHealthReference={vi.fn()}
    />
  );
  return {
    navigate,
    openAnimal,
    toggleTaskCompleted,
    completeBreedingTaskWithOutcome,
    recalculateBreedingPostBirthTasks,
    saveTask,
    deleteTask,
    moveSpeciesHubBlock,
    reorderSpeciesHubBlocks,
    exportTasksToCalendar,
    copyTaskAppLink,
    setHighlightedTaskId,
    seedSpeciesSampleData,
  };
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
  HIDDEN_MODULES.clear();
  vi.clearAllMocks();
});

describe('SpeciesDashboardScreen module blocks', () => {
  it('puts Upcoming Kindlings & Breeding Record at the top of the default block order', () => {
    renderHub();

    expect(reorderLabels()).toEqual([
      `Reorder Upcoming ${species.birthEventLabel}s & Breeding Record block`,
      `Reorder Tasks — ${species.name} block`,
      `Reorder ${species.name} Cages & Pens block`,
      `Reorder ${species.name} Feed & Lot Ledger block`,
      'Reorder Shows & Events block',
    ]);
  });

  it('offers the drag wording only where the drag affordance shows', () => {
    renderHub();
    const hint = screen.getByText(/Use ↑ ↓ arrows/);
    expect(within(hint).getByText('(or drag a block)').className).toContain('hidden sm:inline');
  });

  it('shows the kit count on the hub pairing row', () => {
    const kindledAtHub: BreedingRecord = {
      ...breeding,
      id: 'breed-kits-hub',
      status: 'Born',
      actualBirthDateIso: '2026-11-15',
      liveCount: 4,
      offspringCreated: true,
    };
    const kits = [1, 2, 3, 4].map((n) =>
      makeAnimal(`hub-kit-${n}`, {
        name: `Hub Kit #${n}`,
        tattoo: `HK-${n}`,
        species: species.name,
        status: 'Kit',
        birthDateIso: '2026-11-15',
        sireId: sire.id,
        damId: dam.id,
        notes: `Auto-registered from ${sire.name} × ${dam.name} litter.`,
      })
    );
    renderHub({
      activeData: {
        ...baseActiveData,
        animals: [...baseActiveData.animals, ...kits],
        herdById: new Map([...baseActiveData.herdById, ...kits.map((kit) => [kit.id, kit] as const)]),
        breedings: [kindledAtHub],
      },
    });

    expect(screen.getByText(/4 live kits/)).toBeTruthy();
    expect(screen.queryByText(/4 live Kits/)).toBeNull();
    expect(screen.getByText(/4 kits in the herd/)).toBeTruthy();
  });

  it('renders blocks in the stored order and exposes the arrow reorder controls', () => {
    const handlers = renderHub({ settings: storedOrderSettings });

    expect(reorderLabels()).toEqual([
      `Reorder ${species.name} Feed & Lot Ledger block`,
      'Reorder Shows & Events block',
      `Reorder Tasks — ${species.name} block`,
      `Reorder Upcoming ${species.birthEventLabel}s & Breeding Record block`,
      `Reorder ${species.name} Cages & Pens block`,
    ]);

    const tasksGroup = screen.getByRole('group', {
      name: `Reorder Tasks — ${species.name} block`,
    });
    fireEvent.click(within(tasksGroup).getByRole('button', { name: `Move Tasks — ${species.name} up` }));
    fireEvent.click(within(tasksGroup).getByRole('button', { name: `Move Tasks — ${species.name} down` }));
    fireEvent.click(within(tasksGroup).getByRole('button', { name: `Move Tasks — ${species.name} to top` }));

    expect(handlers.moveSpeciesHubBlock.mock.calls).toEqual([
      [species.name, 'tasks', 'up'],
      [species.name, 'tasks', 'down'],
      [species.name, 'tasks', 'top'],
    ]);
  });

  it('reorders the blocks when one card is dropped on another', () => {
    const handlers = renderHub({ settings: storedOrderSettings });

    const dataTransfer = { effectAllowed: '', setData: vi.fn() };
    const feedSection = blockSection(/Feed Inventory & Lot Ledger/);
    const tasksSection = blockSection(new RegExp(`Tasks — ${species.name}`));

    fireEvent.dragStart(feedSection, { dataTransfer });
    expect(dataTransfer.effectAllowed).toBe('move');
    fireEvent.dragOver(tasksSection, { dataTransfer });
    fireEvent.drop(tasksSection, { dataTransfer });

    expect(handlers.reorderSpeciesHubBlocks).toHaveBeenCalledWith(species.name, [
      'shows',
      'tasks',
      'feed',
      'breedings',
      'cages',
    ]);
  });

  it('switches the chore block to the lazily loaded Gantt and back to the checklist', async () => {
    renderHub();

    const viewModeGroup = screen.getByRole('group', { name: 'Task view mode' });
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
  it('names the Add Task next step when the Open chore list is empty', () => {
    renderHub({ activeData: noTasksActiveData });

    expect(
      screen.getByText('All rabbit tasks are caught up. Press Add Task above to add one.')
    ).toBeTruthy();
  });

  it('names the add-and-tick next step when the Done chore list is empty', () => {
    renderHub({ activeData: noTasksActiveData });

    fireEvent.click(screen.getByRole('button', { name: 'Done (0)' }));
    expect(
      screen.getByText(
        'No completed tasks yet. Add a task above and tick it off when it is done, and it will show here.'
      )
    ).toBeTruthy();
  });

  it('keeps a chore linked to a sold animal and marks the animal Sold', () => {
    const soldAnimal = {
      ...dam,
      id: 'sold-clover',
      name: 'Clover',
      status: 'Sold' as const,
      archived: true,
    };
    const soldTask = task({
      id: 'task-clover',
      title: 'Clover health check',
      linkedAnimalId: 'sold-clover',
      linkedAnimalName: 'Clover',
    });
    renderHub({
      activeData: {
        ...baseActiveData,
        herdById: new Map([...baseActiveData.herdById, ['sold-clover', soldAnimal]]),
        tasks: [soldTask],
      },
    });

    expect(screen.getByRole('button', { name: 'Open (1)' })).toBeTruthy();
    const row = document.getElementById('pedigree-task-task-clover');
    expect(row?.textContent).toContain('Clover health check');
    expect(row?.textContent).toContain('Sold');
  });

  it('asks with the count and clears every open outdated task from the Master Task List, imported or not', async () => {
    const manualOutdated = task({
      id: 'task-outdated-manual',
      title: 'Replace nestbox bedding',
      dueDateIso: '2020-01-02',
    });
    const handlers = renderHub({
      activeData: { ...hubActiveData, tasks: [...hubTasks, manualOutdated] },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }));
    expect(document.body.textContent).toContain('Clear 2 outdated (overdue) tasks? They will be deleted.');
    fireEvent.click(screen.getByRole('button', { name: 'Clear 2 tasks' }));
    await waitFor(() => expect(handlers.deleteTask).toHaveBeenCalledTimes(2));
    expect(handlers.deleteTask.mock.calls.map((call) => call[0]).sort()).toEqual(
      [overdueTask.id, manualOutdated.id].sort()
    );
  });

  it('wraps the task row and its actions on the page at high zoom', () => {
    renderHub();
    const row = document.getElementById(`pedigree-task-${overdueTask.id}`);
    if (!row) throw new Error('overdue row missing');
    expect(row.querySelector('.hub-task-row')).toBeTruthy();
    const actions = within(row).getByRole('button', { name: /^Copy app link for / }).parentElement;
    expect(actions?.className).toContain('hub-task-actions');
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/\.hub-task-row,[^{]*\.hub-task-actions[^{]*\{[^}]*flex-wrap:\s*wrap/);
    expect(css).toMatch(/\.hub-task-actions button\s*\{[^}]*min-width:\s*44px/);
  });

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
    await waitFor(() => expect(handlers.toggleTaskCompleted).toHaveBeenCalledWith(palpationTask));

    fireEvent.click(
      within(palpationRow).getByRole('button', { name: /to system calendar$/ })
    );
    await waitFor(() =>
      expect(handlers.exportTasksToCalendar).toHaveBeenCalledWith([palpationTask], expect.any(String))
    );
    fireEvent.click(within(palpationRow).getByRole('button', { name: /^Copy app link for / }));
    expect(handlers.copyTaskAppLink).toHaveBeenCalledWith(palpationTask);

    fireEvent.click(screen.getByRole('button', { name: /^Done \(/ }));
    expect(document.getElementById(`pedigree-task-${doneTask.id}`)).toBeTruthy();
    expect(document.getElementById(`pedigree-task-${overdueTask.id}`)).toBeNull();

    const doneRow = document.getElementById(`pedigree-task-${doneTask.id}`);
    if (!doneRow) throw new Error('done row missing');
    fireEvent.click(within(doneRow).getByRole('button', { name: /^Mark / }));
    await waitFor(() => expect(handlers.toggleTaskCompleted).toHaveBeenCalledWith(doneTask));

    fireEvent.click(within(doneRow).getByRole('button', { name: /^Delete task / }));
    expect(handlers.deleteTask).toHaveBeenCalledWith(doneTask.id);
  });

  it('shows a ticked chore done in place with a near-tick confirmation before it leaves the open list', async () => {
    const handlers = renderHub();
    handlers.toggleTaskCompleted.mockResolvedValue(true);

    const row = document.getElementById(`pedigree-task-${overdueTask.id}`);
    if (!row) throw new Error('overdue row missing');
    fireEvent.click(within(row).getByRole('button', { name: /^Complete / }));

    await waitFor(() => expect(handlers.toggleTaskCompleted).toHaveBeenCalledWith(overdueTask));
    await waitFor(() =>
      expect(within(row).getByRole('button', { name: /^Mark / }).getAttribute('aria-pressed')).toBe(
        'true'
      )
    );
    expect(row.textContent).toContain('Done');
    expect(within(row).getByRole('button', { name: new RegExp(`Undo ${overdueTask.title}`) })).toBeTruthy();
    const notice = within(row).getByRole('status');
    expect(notice.textContent).toContain('Done');
    expect(notice.textContent).toContain(overdueTask.title);
    expect(notice.getAttribute('data-notice-tone')).toBe('success');
    expect(notice.className).not.toMatch(/terracotta|danger/);

    // A filter change re-sorts the list, so the held row may leave the open list now.
    fireEvent.click(screen.getByRole('button', { name: /^Done \(/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Open \(/ }));
    await waitFor(() =>
      expect(document.getElementById(`pedigree-task-${overdueTask.id}`)).toBeNull()
    );
  });

  it('takes the chore calendar buttons away with the ics-calendar module', () => {
    HIDDEN_MODULES.add('ics-calendar');
    renderHub();

    const palpationRow = document.getElementById(`pedigree-task-${palpationTask.id}`);
    if (!palpationRow) throw new Error('palpation row missing');
    expect(
      within(palpationRow).queryByRole('button', { name: /to system calendar$/ })
    ).toBeNull();
    // The other row actions are not the calendar module and stay.
    expect(within(palpationRow).getByRole('button', { name: /^Copy app link for / })).toBeTruthy();
  });

  it('saves a new chore through the inline form', async () => {
    const handlers = renderHub();

    fireEvent.click(screen.getByRole('button', { name: 'Add Task' }));
    fireEvent.change(screen.getByLabelText('Task title'), {
      target: { value: 'Soak the feed bowls' },
    });
    fireEvent.change(screen.getByLabelText('Task category'), { target: { value: 'Health' } });
    fireEvent.change(screen.getByLabelText('Task priority'), { target: { value: 'High' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Task' }));

    await waitFor(() =>
      expect(handlers.saveTask).toHaveBeenCalledWith(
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
    await waitFor(() => expect(screen.queryByLabelText('Task title')).toBeNull());
  });

  it('starts the next chore from the species dashboard with no linked animal and today as its due date', async () => {
    const handlers = renderHub({ activeData: noTasksActiveData });
    const animal = baseActiveData.activeAnimals[0]!;

    fireEvent.click(screen.getByRole('button', { name: 'Add Task' }));
    fireEvent.change(screen.getByLabelText('Task title'), {
      target: { value: 'Trim nails' },
    });
    fireEvent.change(screen.getByLabelText('Task due date'), {
      target: { value: '2099-01-02' },
    });
    fireEvent.change(screen.getByLabelText('Linked animal'), {
      target: { value: animal.id },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Task' }));

    await waitFor(() =>
      expect(handlers.saveTask).toHaveBeenCalledWith(
        expect.objectContaining({ linkedAnimalId: animal.id, dueDateIso: '2099-01-02' })
      )
    );
    await waitFor(() => expect(screen.queryByLabelText('Task title')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Add Task' }));

    expect((screen.getByLabelText('Linked animal') as HTMLSelectElement).value).toBe('');
    expect((screen.getByLabelText('Task due date') as HTMLInputElement).value).toBe(
      todayDateIso()
    );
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
    expect(handlers.setHighlightedTaskId).toHaveBeenCalled();
  });
});

describe('SpeciesDashboardScreen breeding chore shortcuts', () => {
  it('asks for a palpation result instead of completing the chore silently', () => {
    const handlers = renderHub();

    const palpationRow = document.getElementById(`pedigree-task-${palpationTask.id}`);
    if (!palpationRow) throw new Error('palpation row missing');

    fireEvent.click(within(palpationRow).getByRole('button', { name: 'Palpate' }));

    expect(handlers.completeBreedingTaskWithOutcome).not.toHaveBeenCalled();
    const choice = within(palpationRow).getByRole('group', { name: 'Palpation result' });
    expect(within(choice).getByRole('button', { name: 'Probably pregnant' })).toBeTruthy();
    expect(within(choice).getByRole('button', { name: 'Probably not' })).toBeTruthy();
    expect(within(choice).getByRole('button', { name: 'Unsure' })).toBeTruthy();
    expect(within(choice).getByRole('button', { name: 'Cancel' })).toBeTruthy();
    expect(within(choice).getByRole('button', { name: 'Dismiss' })).toBeTruthy();
  });

  it('saves the chosen palpation result with the date and keeps the row done with Undo', async () => {
    const handlers = renderHub();
    handlers.completeBreedingTaskWithOutcome.mockResolvedValue(true);

    const palpationRow = document.getElementById(`pedigree-task-${palpationTask.id}`);
    if (!palpationRow) throw new Error('palpation row missing');

    fireEvent.click(within(palpationRow).getByRole('button', { name: 'Palpate' }));
    fireEvent.click(within(palpationRow).getByRole('button', { name: 'Probably pregnant' }));

    await waitFor(() =>
      expect(handlers.completeBreedingTaskWithOutcome).toHaveBeenCalledWith(palpationTask, {
        kind: 'palpation_recorded',
        result: 'Probably pregnant',
        dateIso: todayDateIso(),
        suppressStatusMessage: true,
      })
    );

    await waitFor(() =>
      expect(within(palpationRow).getByRole('button', { name: /^Mark / }).getAttribute('aria-pressed')).toBe(
        'true'
      )
    );
    expect(within(palpationRow).queryByRole('group', { name: 'Palpation result' })).toBeNull();
    expect(palpationRow.textContent).toContain('Done');
    expect(
      within(palpationRow).getByRole('button', { name: new RegExp(`Undo ${palpationTask.title}`) })
    ).toBeTruthy();
    const notice = await within(palpationRow).findByRole('status');
    expect(notice.textContent).toContain('Probably pregnant');
    expect(notice.textContent).toContain(formatReadableDate(todayDateIso()));
    expect(notice.getAttribute('data-notice-tone')).toBe('success');
  });

  it('leaves the chore open when the palpation choice is cancelled', () => {
    const handlers = renderHub();

    const palpationRow = document.getElementById(`pedigree-task-${palpationTask.id}`);
    if (!palpationRow) throw new Error('palpation row missing');

    fireEvent.click(within(palpationRow).getByRole('button', { name: 'Palpate' }));
    fireEvent.click(within(palpationRow).getByRole('button', { name: 'Cancel' }));

    expect(within(palpationRow).queryByRole('group', { name: 'Palpation result' })).toBeNull();
    expect(handlers.completeBreedingTaskWithOutcome).not.toHaveBeenCalled();
    expect(palpationRow.textContent).not.toContain('Done');
    expect(
      within(palpationRow).getByRole('button', { name: /^Complete / }).getAttribute('aria-pressed')
    ).toBe('false');
  });

  it('shows an existing palpation result and lets the keeper change it', async () => {
    const handlers = renderHub({
      activeData: {
        ...hubActiveData,
        breedings: [
          { ...breeding, palpationResult: 'Probably pregnant', palpationDateIso: '2026-12-10' },
        ],
      },
    });
    handlers.completeBreedingTaskWithOutcome.mockResolvedValue(true);

    const breedingsSection = blockSection(/Upcoming .* & Breeding Record/);
    expect(breedingsSection.textContent).toContain('Probably pregnant');
    expect(breedingsSection.textContent).toContain(formatReadableDate('2026-12-10'));

    const palpationRow = document.getElementById(`pedigree-task-${palpationTask.id}`);
    if (!palpationRow) throw new Error('palpation row missing');
    expect(palpationRow.textContent).toContain('Probably pregnant');

    fireEvent.click(within(palpationRow).getByRole('button', { name: 'Palpate' }));
    const choice = within(palpationRow).getByRole('group', { name: 'Palpation result' });
    expect(choice.textContent).toContain('Probably pregnant');
    fireEvent.click(within(choice).getByRole('button', { name: 'Probably not' }));

    await waitFor(() =>
      expect(handlers.completeBreedingTaskWithOutcome).toHaveBeenCalledWith(palpationTask, {
        kind: 'palpation_recorded',
        result: 'Probably not',
        dateIso: todayDateIso(),
        suppressStatusMessage: true,
      })
    );
    const notice = await within(palpationRow).findByRole('status');
    expect(notice.textContent).toContain('Probably not');
    expect(notice.textContent).toContain('was Probably pregnant');
  });

  it('records a missed pairing from the palpation row', async () => {
    const handlers = renderHub();
    const palpationRow = document.getElementById(`pedigree-task-${palpationTask.id}`);
    if (!palpationRow) throw new Error('palpation row missing');

    fireEvent.click(within(palpationRow).getByRole('button', { name: 'Missed / Open' }));
    await waitFor(() =>
      expect(handlers.completeBreedingTaskWithOutcome).toHaveBeenCalledWith(palpationTask, {
        kind: 'missed',
      })
    );
  });

  it('names the expected-kindling missed button with its action and subject (SR-7)', async () => {
    const handlers = renderHub();
    const birthRow = document.getElementById(`pedigree-task-${birthCheckTask.id}`);
    if (!birthRow) throw new Error('birth-check row missing');

    const missed = within(birthRow).getByRole('button', {
      name: `Mark expected ${species.birthEventLabel.toLowerCase()} as missed or false`,
    });
    fireEvent.click(missed);
    await waitFor(() =>
      expect(handlers.completeBreedingTaskWithOutcome).toHaveBeenCalledWith(birthCheckTask, {
        kind: 'missed',
      })
    );
  });

  it('opens the inline birth tray and submits the litter counts', async () => {
    const handlers = renderHub();
    handlers.completeBreedingTaskWithOutcome.mockResolvedValue(true);

    const birthRow = document.getElementById(`pedigree-task-${birthCheckTask.id}`);
    if (!birthRow) throw new Error('birth-check row missing');

    const trayButton = within(birthRow).getByRole('button', {
      name: `Record ${species.birthEventLabel}`,
    });
    fireEvent.click(trayButton);
    expect(trayButton.getAttribute('aria-expanded')).toBe('true');

    fireEvent.change(within(birthRow).getByLabelText(/^Live Born/), { target: { value: '6' } });
    fireEvent.change(within(birthRow).getByLabelText(/^Stillborn/), { target: { value: '1' } });
    fireEvent.click(
      within(birthRow).getByRole('checkbox', {
        name: /Shift pending weaning\/rebreed tasks/,
      })
    );
    fireEvent.click(within(birthRow).getByRole('button', { name: 'Save & Complete' }));

    await waitFor(() =>
      expect(handlers.completeBreedingTaskWithOutcome).toHaveBeenCalledWith(
        birthCheckTask,
        expect.objectContaining({
          kind: 'birth_recorded',
          liveCount: 6,
          stillbornCount: 1,
          shiftPostBirthTasks: false,
        })
      )
    );

    expect(within(birthRow).queryByLabelText(/^Live Born/)).toBeNull();
    expect(within(birthRow).getByRole('button', { name: /^Mark / }).getAttribute('aria-pressed')).toBe(
      'true'
    );
    expect(birthRow.textContent).toContain('Done');
    const notice = await within(birthRow).findByRole('status');
    expect(notice.textContent).toContain('Saved');
    expect(notice.textContent).toContain('6 live');
    expect(notice.textContent).toContain('1 stillborn');
    expect(notice.textContent).toContain(breeding.damName);
    expect(notice.getAttribute('data-notice-tone')).toBe('success');
    expect(notice.className).not.toMatch(/terracotta|danger/);
  });

  it('closes the birth tray without recording when cancelled', () => {
    const handlers = renderHub();

    const birthRow = document.getElementById(`pedigree-task-${birthCheckTask.id}`);
    if (!birthRow) throw new Error('birth-check row missing');

    fireEvent.click(within(birthRow).getByRole('button', { name: `Record ${species.birthEventLabel}` }));
    fireEvent.click(within(birthRow).getByRole('button', { name: 'Cancel' }));

    expect(within(birthRow).queryByLabelText(/^Live Born/)).toBeNull();
    expect(handlers.completeBreedingTaskWithOutcome).not.toHaveBeenCalled();
  });

  it('asks for a weaning date and count and accepts zero weaned on purpose', async () => {
    const handlers = renderHub({ activeData: weanedActiveData });
    handlers.completeBreedingTaskWithOutcome.mockResolvedValue(true);

    const weanRow = document.getElementById(`pedigree-task-${weaningTask.id}`);
    if (!weanRow) throw new Error('weaning row missing');

    const weanButton = within(weanRow).getByRole('button', { name: 'Record Weaning' });
    fireEvent.click(weanButton);
    expect(weanButton.getAttribute('aria-expanded')).toBe('true');

    const dateInput = within(weanRow).getByLabelText('Weaning Date') as HTMLInputElement;
    expect(dateInput.value).toBe(todayDateIso());
    const countInput = within(weanRow).getByLabelText('Weaned (kits)') as HTMLInputElement;
    expect(countInput.value).toBe('0');
    fireEvent.change(countInput, { target: { value: '0' } });
    fireEvent.click(within(weanRow).getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(handlers.completeBreedingTaskWithOutcome).toHaveBeenCalledWith(
        weaningTask,
        expect.objectContaining({
          kind: 'weaned',
          weaningDateIso: todayDateIso(),
          weanedCount: 0,
          suppressStatusMessage: true,
        })
      )
    );

    expect(within(weanRow).queryByLabelText('Weaned (kits)')).toBeNull();
    expect(within(weanRow).getByRole('button', { name: /^Mark / }).getAttribute('aria-pressed')).toBe(
      'true'
    );
    expect(weanRow.textContent).toContain('Done');
    const notice = await within(weanRow).findByRole('status');
    expect(notice.textContent).toContain('Saved 0 weaned');
    expect(notice.textContent).toContain(weanedBreeding.damName);
    expect(notice.getAttribute('data-notice-tone')).toBe('success');
  });

  it('saves a positive weaned count with the chosen weaning date', async () => {
    const handlers = renderHub({ activeData: weanedActiveData });
    handlers.completeBreedingTaskWithOutcome.mockResolvedValue(true);

    const weanRow = document.getElementById(`pedigree-task-${weaningTask.id}`);
    if (!weanRow) throw new Error('weaning row missing');
    fireEvent.click(within(weanRow).getByRole('button', { name: 'Record Weaning' }));
    fireEvent.change(within(weanRow).getByLabelText('Weaning Date'), {
      target: { value: '2026-12-14' },
    });
    fireEvent.change(within(weanRow).getByLabelText('Weaned (kits)'), {
      target: { value: '5' },
    });
    fireEvent.click(within(weanRow).getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(handlers.completeBreedingTaskWithOutcome).toHaveBeenCalledWith(
        weaningTask,
        expect.objectContaining({
          kind: 'weaned',
          weaningDateIso: '2026-12-14',
          weanedCount: 5,
          suppressStatusMessage: true,
        })
      )
    );
    const notice = await within(weanRow).findByRole('status');
    expect(notice.textContent).toContain('Saved 5 weaned');
  });
});

describe('SpeciesDashboardScreen empty species', () => {
  it('shows the ready-to-start hub and seeds testing records', () => {
    const handlers = renderHub({ activeData: emptyActiveData });

    expect(screen.getByText(`${species.name} Hub is Ready`)).toBeTruthy();
    expect(
      screen.getByText(
        /No rabbit records are logged yet\. Register your first buck or doe to start your own herd, or load a sample herd to look around\./
      )
    ).toBeTruthy();
    expect(screen.queryByText(/Master Task List cascading/)).toBeNull();
    expect(screen.getAllByText(/Add Rabbit/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: 'Add sample data' })[0]);
    expect(handlers.seedSpeciesSampleData).toHaveBeenCalledWith(species.name);

    const register = screen.getByRole('button', {
      name: `Add ${species.name}`,
    });
    const sample = screen.getAllByRole('button', { name: 'Add sample data' })[0]!;
    expect(
      register.compareDocumentPosition(sample) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    fireEvent.click(register);
    expect(handlers.navigate).toHaveBeenCalledWith('herd');
  });

  it('asks the species dashboard for the add form before it opens the herd', () => {
    window.sessionStorage.clear();
    const handlers = renderHub({ activeData: emptyActiveData });

    fireEvent.click(
      screen.getByRole('button', { name: `Add ${species.name}` })
    );

    // The herd screen reads this one-shot ask on arrival and opens the register form, so the keeper
    // types the animal at once instead of pressing a second Register button.
    expect(window.sessionStorage.getItem('app.firstAnimalDoor.v1')).toBe('Rabbit');
    expect(handlers.navigate).toHaveBeenCalledWith('herd');
  });
});
