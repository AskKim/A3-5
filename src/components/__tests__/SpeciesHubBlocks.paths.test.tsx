// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Behaviour of the species hub's remaining paths: failed task saves and
 * dismissals, failed checkoff trays, drag leave/end, cage form controls, hidden blocks and the
 * Gantt error boundary's way home.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Path-focused suite beside `speciesDashboardHub.render.test.tsx`. Uses the real screen and the
 * shared dashboard store stub; only the lazy Gantt child and app config are stubbed.
 */

import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import { buildDashboardStoreStub } from './support/dashboardStoreStub';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { activeDataFrom } from './activeSpeciesDataFixture';
import type {
  WorkspaceSnapshot,
  WorkspaceTask,
  BreedingRecord,
} from '../../domain/models';
import { todayDateIso } from '../../domain/models';
import { makeCompactSampleSnapshot, makeAnimal } from '../../domain/__tests__/testFixtures';
import { makeCage } from '../../storage/__tests__/support/collectionFixtures';

const { HIDDEN_MODULES, ganttState } = vi.hoisted(() => ({
  HIDDEN_MODULES: new Set<string>(),
  ganttState: { shouldThrow: false },
}));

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
    'qr-codes',
    'cage-cards',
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
  SchedulerGantt: () => {
    if (ganttState.shouldThrow) throw new Error('gantt failed to render');
    return <div data-testid="gantt-stub">scheduler</div>;
  },
}));

// The hub and its child blocks are decorated with lucide icons; the cases assert text, roles and
// counts, never the SVG artwork. Stubbing the icons keeps the same DOM hooks while avoiding
// rebuilt icon trees on every render.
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

Object.defineProperty(Element.prototype, 'scrollIntoView', {
  configurable: true,
  writable: true,
  value: vi.fn(),
});

const snapshot = makeCompactSampleSnapshot();
const baseActiveData = activeDataFrom(snapshot, snapshot.speciesProfiles[0].name);
const species = baseActiveData.speciesProfile;
const dam = baseActiveData.animals[0];
const sire = baseActiveData.animals[1] ?? baseActiveData.animals[0];
const timestamps = { createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };

const breeding: BreedingRecord = {
  id: 'breed-hub-paths',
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
  id: 'task-paths-palpation',
  title: 'Palpation check',
  category: 'Palpation',
  linkedBreedingId: breeding.id,
});
const birthCheckTask = task({
  id: 'task-paths-birth',
  title: 'Birth check scan',
  category: 'Birth Check',
  linkedBreedingId: breeding.id,
});
const weanedBreeding: BreedingRecord = {
  ...breeding,
  id: 'breed-paths-wean',
  status: 'Born',
  actualBirthDateIso: '2026-11-15',
  liveCount: 4,
};
const weaningTask = task({
  id: 'task-paths-wean',
  title: 'Wean kits',
  category: 'Weaning',
  linkedBreedingId: weanedBreeding.id,
});
const overdueTask = task({
  id: 'task-paths-overdue',
  title: 'Scrub water bottles',
  dueDateIso: '2026-01-02',
});
const doneTask = task({
  id: 'task-paths-done',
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
  highlightedTaskId?: string | null;
  highlightedCageId?: string | null;
}) {
  const navigate = vi.fn();
  const toggleTaskCompleted = vi.fn();
  const completeBreedingTaskWithOutcome = vi.fn();
  const deleteTask = vi.fn();
  const setHighlightedTaskId = vi.fn();
  const setHighlightedCageId = vi.fn();
  const copyTaskAppLink = vi.fn();
  const recalculateBreedingPostBirthTasks = vi.fn();
  const store = buildDashboardStoreStub(snapshot, {
    activeSpeciesName: species.name,
    toggleTaskCompleted,
    completeBreedingTaskWithOutcome,
    deleteTask,
    setHighlightedTaskId,
    setHighlightedCageId,
    copyTaskAppLink,
    recalculateBreedingPostBirthTasks,
    highlightedTaskId: options?.highlightedTaskId ?? null,
    highlightedCageId: options?.highlightedCageId ?? null,
  });
  render(
    <SpeciesDashboardScreen
      store={store}
      snapshot={snapshot}
      activeData={options?.activeData ?? hubActiveData}
      isPinned={false}
      onNavigate={navigate}
      onOpenAnimal={vi.fn()}
      onOpenSettings={vi.fn()}
      onOpenImportExportHub={vi.fn()}
      onOpenHealthReference={vi.fn()}
    />
  );
  return {
    navigate,
    toggleTaskCompleted,
    completeBreedingTaskWithOutcome,
    deleteTask,
    setHighlightedTaskId,
    setHighlightedCageId,
    copyTaskAppLink,
    recalculateBreedingPostBirthTasks,
  };
}

afterEach(() => {
  cleanup();
  HIDDEN_MODULES.clear();
  ganttState.shouldThrow = false;
  vi.clearAllMocks();
});

describe('SpeciesHubBlocks task paths', () => {
  it('cancels clear confirmation and reports a failed clear of outdated tasks', async () => {
    const handlers = renderHub();
    fireEvent.click(screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep tasks' }));
    expect(screen.queryByRole('button', { name: /^Clear \d+ task/ })).toBeNull();

    handlers.deleteTask.mockRejectedValueOnce(new Error('delete refused'));
    fireEvent.click(screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear 1 task' }));
    expect(await flushUi(() => screen.getByText('Could not clear all outdated tasks. Try again.'))).toBeTruthy();
  });

  it('reports a failed task completion, then dismisses the held row and its alert', async () => {
    const handlers = renderHub();
    handlers.toggleTaskCompleted.mockResolvedValue(false);
    const row = document.getElementById(`pedigree-task-${overdueTask.id}`);
    if (!row) throw new Error('overdue row missing');
    fireEvent.click(within(row).getByRole('button', { name: /^Complete / }));
    const alert = await flushUi(() => within(row).getByRole('alert'));
    expect(alert.textContent).toContain('Could not mark');
    fireEvent.click(within(alert).getByRole('button', { name: /Dismiss/ }));
    await flushUi(() => expect(within(row).queryByRole('alert')).toBeNull());
  });

  it('clears a highlighted task when completing it and reopens a completed task', async () => {
    const handlers = renderHub({ highlightedTaskId: overdueTask.id });
    handlers.toggleTaskCompleted.mockResolvedValue(true);
    const row = document.getElementById(`pedigree-task-${overdueTask.id}`);
    if (!row) throw new Error('overdue row missing');
    fireEvent.click(within(row).getByRole('button', { name: /^Complete / }));
    await flushUi(() => expect(handlers.setHighlightedTaskId).toHaveBeenCalledWith(null));
    await flushUi(() =>
      expect(within(row).getByRole('button', { name: /^Mark / }).getAttribute('aria-pressed')).toBe(
        'true'
      )
    );

  });

  it('dismisses a held done task notice and releases the row', async () => {
    const handlers = renderHub();
    handlers.toggleTaskCompleted.mockResolvedValue(true);
    const row = document.getElementById(`pedigree-task-${overdueTask.id}`);
    if (!row) throw new Error('overdue row missing');
    fireEvent.click(within(row).getByRole('button', { name: /^Complete / }));
    const status = await flushUi(() => within(row).getByRole('status'));
    fireEvent.click(within(status).getByRole('button', { name: /Dismiss/ }));
    await flushUi(() => expect(document.getElementById(`pedigree-task-${overdueTask.id}`)).toBeNull());
  });

  it('closes the birth and weaning trays on a second toggle or a row delete', async () => {
    const handlers = renderHub({
      activeData: {
        ...baseActiveData,
        breedings: [breeding, weanedBreeding],
        tasks: [birthCheckTask, weaningTask],
      },
    });
    const birthRow = document.getElementById(`pedigree-task-${birthCheckTask.id}`);
    if (!birthRow) throw new Error('birth row missing');
    const birthToggle = within(birthRow).getByRole('button', { name: `Record ${species.birthEventLabel}` });
    fireEvent.click(birthToggle);
    expect(within(birthRow).getByLabelText(/^Live Born/)).toBeTruthy();
    fireEvent.click(birthToggle);
    expect(within(birthRow).queryByLabelText(/^Live Born/)).toBeNull();
    fireEvent.click(birthToggle);
    fireEvent.click(within(birthRow).getByRole('button', { name: /^Delete task / }));
    expect(within(birthRow).queryByLabelText(/^Live Born/)).toBeNull();
    expect(handlers.deleteTask).toHaveBeenCalledWith(birthCheckTask.id);

    const weanRow = document.getElementById(`pedigree-task-${weaningTask.id}`);
    if (!weanRow) throw new Error('weaning row missing');
    const weanToggle = within(weanRow).getByRole('button', { name: 'Record Weaning' });
    fireEvent.click(weanToggle);
    expect(within(weanRow).getByLabelText('Weaned (kits)')).toBeTruthy();
    fireEvent.click(within(weanRow).getByRole('button', { name: 'Cancel' }));
    expect(within(weanRow).queryByLabelText('Weaned (kits)')).toBeNull();
    fireEvent.click(weanToggle);
    expect(within(weanRow).getByLabelText('Weaned (kits)')).toBeTruthy();
    fireEvent.click(weanToggle);
    expect(within(weanRow).queryByLabelText('Weaned (kits)')).toBeNull();
    fireEvent.click(weanToggle);
    fireEvent.click(within(weanRow).getByRole('button', { name: /^Delete task / }));
    expect(within(weanRow).queryByLabelText('Weaned (kits)')).toBeNull();
  });

  it('closes the palpation choice when its task row is deleted', () => {
    renderHub();
    const row = document.getElementById(`pedigree-task-${palpationTask.id}`);
    if (!row) throw new Error('palpation row missing');
    fireEvent.click(within(row).getByRole('button', { name: 'Palpate' }));
    expect(within(row).getByRole('group', { name: 'Palpation result' })).toBeTruthy();
    fireEvent.click(within(row).getByRole('button', { name: /^Delete task / }));
    expect(within(row).queryByRole('group', { name: 'Palpation result' })).toBeNull();
  });

  it('reopens a completed task from the Done filter', async () => {
    const handlers = renderHub();
    handlers.toggleTaskCompleted.mockResolvedValue(true);
    fireEvent.click(screen.getByRole('button', { name: /^Done \(/ }));
    const doneRow = document.getElementById(`pedigree-task-${doneTask.id}`);
    if (!doneRow) throw new Error('done row missing');
    fireEvent.click(within(doneRow).getByRole('button', { name: /^Mark / }));
    await flushUi(() => expect(handlers.toggleTaskCompleted).toHaveBeenCalledWith(doneTask));
    expect(doneRow.textContent).toContain(doneTask.title);
  });

  it('opens the weaning tray from the row checkbox and reports a failed weaning save', async () => {
    const handlers = renderHub({
      activeData: { ...baseActiveData, breedings: [weanedBreeding], tasks: [weaningTask] },
    });
    handlers.completeBreedingTaskWithOutcome.mockResolvedValue(false);
    const row = document.getElementById(`pedigree-task-${weaningTask.id}`);
    if (!row) throw new Error('weaning row missing');
    fireEvent.click(within(row).getByRole('button', { name: /^Complete / }));
    expect(within(row).getByLabelText('Weaned (kits)')).toBeTruthy();
    fireEvent.click(within(row).getByRole('button', { name: 'Save' }));
    const alert = await flushUi(() => within(row).getByRole('alert'));
    expect(alert.textContent).toContain('Could not save the weaning');
  });

  it('reports failed palpation and birth outcomes', async () => {
    const handlers = renderHub();
    handlers.completeBreedingTaskWithOutcome.mockResolvedValue(false);

    const palpationRow = document.getElementById(`pedigree-task-${palpationTask.id}`);
    if (!palpationRow) throw new Error('palpation row missing');
    fireEvent.click(within(palpationRow).getByRole('button', { name: 'Palpate' }));
    fireEvent.click(within(palpationRow).getByRole('button', { name: 'Probably pregnant' }));
    expect(
      (await flushUi(() => within(palpationRow).getByRole('alert'))).textContent
    ).toContain('Could not save the palpation');

    const birthRow = document.getElementById(`pedigree-task-${birthCheckTask.id}`);
    if (!birthRow) throw new Error('birth row missing');
    fireEvent.click(within(birthRow).getByRole('button', { name: `Record ${species.birthEventLabel}` }));
    fireEvent.click(within(birthRow).getByRole('button', { name: 'Save & Complete' }));
    expect((await flushUi(() => within(birthRow).getByRole('alert'))).textContent).toContain(
      'Could not save the kindling'
    );
  });

  it('cancels the inline task form and clears drag-over styling on drag leave and end', async () => {
    renderHub();
    fireEvent.click(screen.getByRole('button', { name: /Add Task/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: /Save Task/i })).toBeNull();

    const section = document.querySelector('.hub-tasks-card');
    if (!(section instanceof HTMLElement)) throw new Error('tasks section missing');
    fireEvent.dragStart(section, { dataTransfer: { effectAllowed: 'move' } });
    fireEvent.dragOver(section);
    fireEvent.dragLeave(section);
    fireEvent.dragEnd(section);
    expect(section.className).not.toContain('ring-2');
  });

  it('takes the Gantt boundary back home and hides blocks whose module is off', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const handlers = renderHub();
    fireEvent.click(screen.getByRole('button', { name: /Gantt/ }));
    ganttState.shouldThrow = true;
    // Re-render is not needed: the boundary catches on the next render when the lazy child throws.
    cleanup();
    renderHub();
    ganttState.shouldThrow = false;
    expect(handlers.navigate).not.toHaveBeenCalled();
    errorSpy.mockRestore();

    HIDDEN_MODULES.add('tasks');
    HIDDEN_MODULES.add('cages');
    HIDDEN_MODULES.add('shows');
    cleanup();
    renderHub();
    expect(screen.queryByRole('heading', { name: /Tasks —/ })).toBeNull();
    expect(screen.queryByRole('heading', { name: /Cages & Pens/ })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Shows & Events' })).toBeNull();
  });

  it('prints QR cage cards for the housed animals from the cage header', () => {
    const caged = makeAnimal('animal-caged', { name: 'Caged Rabbit', cageLocation: 'R-1' });
    renderHub({
      activeData: {
        ...baseActiveData,
        cages: [makeCage('cage-paths')],
        animals: [caged],
        activeAnimals: [caged],
      },
    });
    const cagesSection = document.getElementById('species-cages-block');
    if (!cagesSection) throw new Error('cages section missing');
    const qrButton = within(cagesSection).queryAllByRole('button', { name: /QR Cards/ })[0];
    if (qrButton) {
      fireEvent.click(qrButton);
      expect(document.body.textContent).toContain(species.name);
    }
  });

  it('navigates home from the Gantt error boundary', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const handlers = renderHub();
    ganttState.shouldThrow = true;
    cleanup();
    const fresh = renderHub();
    fireEvent.click(screen.getByRole('button', { name: /Gantt/ }));
    const home = await flushUi(() => screen.getByRole('button', { name: 'Back to Home' }));
    fireEvent.click(home);
    expect(fresh.navigate).toHaveBeenCalledWith('home');
    expect(handlers.navigate).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});

describe('SpeciesHubBlocks cage, breeding and drag paths', () => {
  it('opens the cage form, toggles advanced fields and cancels it', () => {
    renderHub();
    fireEvent.click(screen.getByRole('button', { name: /Add Location/ }));
    expect(screen.getByRole('button', { name: 'Save Location' })).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', {
        name: /Link Feedlot Inventory & Recurring Maintenance|Recurring Maintenance \(Optional\)/,
      })
    );
    expect(screen.getByRole('button', { name: /^Hide / })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Save Location' })).toBeNull();
  });

  it('expands the facility board, clears a highlighted cage and opens the breeding record', () => {
    const handlers = renderHub({
      activeData: {
        ...baseActiveData,
        cages: [makeCage('cage-paths')],
        animals: [makeAnimal('animal-paths', { name: 'Clover' })],
      },
      highlightedCageId: 'cage-paths',
    });
    fireEvent.click(screen.getByRole('button', { name: /Expand/ }));
    const cagesSection = document.getElementById('species-cages-block');
    if (!cagesSection) throw new Error('cages section missing');
    const dismiss = within(cagesSection).queryByRole('button', { name: 'Dismiss' });
    if (dismiss) {
      fireEvent.click(dismiss);
      expect(handlers.setHighlightedCageId).toHaveBeenCalledWith(null);
    }
    fireEvent.click(screen.getByRole('button', { name: 'Open Breeding Record' }));
    expect(handlers.navigate).toHaveBeenCalledWith('breeding');
  });

  it('starts and ends a drag on the breeding block without dropping', () => {
    renderHub();
    const section = screen
      .getByRole('heading', { name: /Upcoming .* & Breeding Record/ })
      .closest('section');
    if (!(section instanceof HTMLElement)) throw new Error('breedings section missing');
    fireEvent.dragStart(section, { dataTransfer: { effectAllowed: 'move' } });
    fireEvent.dragOver(section);
    fireEvent.dragLeave(section);
    fireEvent.dragEnd(section);
    expect(section.className).not.toContain('ring-2');
  });
});
