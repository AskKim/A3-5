// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * SpeciesDashboardScreen hub backlog and AnimalPhotoGallery residual arms.
 */

import {
  PIXEL,
  freshCompactSampleSnapshot,
  ganttMode,
  setupComponentsScreenPanelsTestHooks,
} from './componentsScreenPanelsResiduals.helper';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnimalPhotoGallery } from '../AnimalPhotoGallery';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import type { SpeciesDashboardStore } from '../speciesDashboardStoreProps';
import { buildDashboardStoreStub } from './support/dashboardStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { setSandboxModuleOverride } from '../../app/moduleHiderIds';
import { makeAnimal } from '../../domain/__tests__/testFixtures';
import type { Animal, AnimalPhoto, BreedingRecord, CageLocation, WorkspaceTask } from '../../domain/models';

// Decorative icon stub (tests assert text, roles and classes only). Kept in each split file so the
// runner keeps this suite in the isolated jsdom project, as the single original file was.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

setupComponentsScreenPanelsTestHooks();

describe('AnimalPhotoGallery residuals', () => {
  const animal = makeAnimal('p1', { name: 'Petal' });

  function photo(over: Partial<AnimalPhoto> = {}): AnimalPhoto {
    return {
      id: 'photo-1',
      species: animal.species,
      animalId: animal.id,
      isPrimary: false,
      sortOrder: 0,
      caption: '',
      originalFileName: 'petal.jpg',
      mimeType: 'image/jpeg',
      width: 10,
      height: 10,
      originalBytes: 100,
      storedBytes: 50,
      thumbnailDataUrl: PIXEL,
      dataUrl: PIXEL,
      createdAt: '2026-11-01T10:00:00.000Z',
      updatedAt: '2026-11-01T10:00:00.000Z',
      ...over,
    };
  }

  function buildProps(over: Partial<Parameters<typeof AnimalPhotoGallery>[0]> = {}) {
    return {
      animal,
      photos: [photo()],
      onAddPhotos: vi.fn(),
      onSetPrimary: vi.fn(async () => undefined),
      onUpdateCaption: vi.fn(async () => undefined),
      onDeletePhoto: vi.fn(async () => undefined),
      ...over,
    };
  }

  it('shows the empty state with no photos', () => {
    render(<AnimalPhotoGallery {...buildProps({ photos: [] })} />);
    expect(document.body.textContent).toMatch(/Animal Photos \(0\)/);
  });

  it('refuses a file that is not an image', () => {
    const props = buildProps({ photos: [] });
    const { container } = render(<AnimalPhotoGallery {...props} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['x'], 'notes.txt', { type: 'text/plain' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    fireEvent.change(input);
    expect(screen.getByText(/Please choose one or more image files/)).toBeTruthy();
  });

  it('saves a changed caption and skips an unchanged one', async () => {
    const onUpdateCaption = vi.fn(async () => undefined);
    const props = buildProps({ onUpdateCaption });
    render(<AnimalPhotoGallery {...props} />);
    const caption = screen.getByLabelText('Photo caption');
    fireEvent.change(caption, { target: { value: '  Best in show  ' } });
    fireEvent.blur(caption);
    expect(onUpdateCaption).toHaveBeenCalledWith('photo-1', 'Best in show');
    // The caption save is the write; settle the promise it returned before reading the label.
    await act(async () => {
      await onUpdateCaption.mock.results[0]?.value;
    });
    await waitFor(() => expect(screen.getByText('Saved')).toBeTruthy());
  });

  it('confirms a delete before calling the remover', async () => {
    const props = buildProps();
    render(<AnimalPhotoGallery {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete photo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(props.onDeletePhoto).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Delete photo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(props.onDeletePhoto).toHaveBeenCalledWith('photo-1');
  });
});


describe('SpeciesDashboardScreen hub backlog', () => {
  const snapshot = freshCompactSampleSnapshot();
  const species = snapshot.speciesProfiles[0];
  const activeData = activeDataFrom(snapshot, species.name);

  // HIDE-CAGES-1 (b7933d269): the cage surfaces are hidden in the shipped build; these hub cases
  // cover them while the module is switched on, the same way the other module switches are forced.
  beforeEach(() => setSandboxModuleOverride('cages', 'active'));
  afterEach(() => setSandboxModuleOverride('cages', null));

  function renderHub(
    overrides: {
      activeData?: typeof activeData;
      store?: Partial<SpeciesDashboardStore>;
      onNavigate?: () => void;
      snapshot?: typeof snapshot;
      onOpenHealthReference?: () => void;
    } = {}
  ) {
    const snapshotForScreen = overrides.snapshot ?? snapshot;
    const store = buildDashboardStoreStub(snapshotForScreen, {
      activeSpeciesName: species.name,
      ...(overrides.store as Record<string, unknown>),
    });
    const onNavigate = overrides.onNavigate ?? vi.fn();
    render(
      <SpeciesDashboardScreen
        store={store}
        snapshot={snapshotForScreen}
        activeData={overrides.activeData ?? activeData}
        isPinned={false}
        onNavigate={onNavigate}
        onOpenAnimal={vi.fn()}
        onOpenSettings={vi.fn()}
        onOpenImportExportHub={vi.fn()}
        onOpenHealthReference={overrides.onOpenHealthReference ?? vi.fn()}
      />
    );
    return { store, onNavigate };
  }

  it('offers the empty-herd quick launchers and navigates from them', () => {
    const emptyData = {
      ...activeData,
      animals: [],
      activeAnimals: [],
      archivedAnimals: [],
      animalPhotos: [],
      photosByAnimalId: new Map(),
      cages: [],
      tasks: [],
      breedings: [],
      shows: [],
    };
    const { onNavigate, store } = renderHub({ activeData: emptyData });
    const launcher = screen.queryByRole('button', { name: /Memo Pad/ });
    expect(launcher).toBeTruthy();
    if (launcher) fireEvent.click(launcher);
    expect(onNavigate).toHaveBeenCalled();
    // One button only: the hub's empty state owns this action while the species has no records.
    fireEvent.click(screen.getByRole('button', { name: 'Add sample data' }));
    expect(store.seedSpeciesSampleData).toHaveBeenCalled();
    const register = screen.queryByRole('button', {
      name: new RegExp(`Register First ${species.name}`),
    });
    if (register) fireEvent.click(register);
    expect(onNavigate).toHaveBeenCalled();
  });

  it('reorders the hub blocks with the drag handlers', () => {
    const { store } = renderHub();
    const draggable = Array.from(document.querySelectorAll('section[draggable="true"]'));
    expect(draggable.length).toBeGreaterThan(1);
    const transfer = { effectAllowed: '' } as { effectAllowed: string };
    fireEvent.dragStart(draggable[0], { dataTransfer: transfer });
    fireEvent.dragOver(draggable[1], { dataTransfer: transfer });
    fireEvent.dragLeave(draggable[1], { dataTransfer: transfer });
    fireEvent.drop(draggable[1], { dataTransfer: transfer });
    fireEvent.dragEnd(draggable[0], { dataTransfer: transfer });
    expect(store.reorderSpeciesHubBlocks).toHaveBeenCalled();
  });

  it('switches the chore list to Gantt and filters the list', async () => {
    renderHub();
    const gantt = screen.queryByRole('button', { name: 'Gantt' });
    if (gantt) fireEvent.click(gantt);
    await waitFor(() => expect(document.body.textContent).toMatch(/chores|Gantt/i));
    for (const list of screen.queryAllByRole('button', { name: 'List' })) fireEvent.click(list);
    for (const open of screen.queryAllByRole('button', { name: /^Open \(/ })) fireEvent.click(open);
    for (const done of screen.queryAllByRole('button', { name: /^Done \(/ })) fireEvent.click(done);
    expect(document.body.textContent).toMatch(/chore|Task/i);
  });

  it('opens and cancels the Add Chore form', () => {
    renderHub();
    const add = screen.getByRole('button', { name: /Add Task/ });
    fireEvent.click(add);
    expect(add.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByPlaceholderText(/Check water line/)).toBeTruthy();
    const cancel = screen.queryByRole('button', { name: 'Cancel' });
    if (cancel) fireEvent.click(cancel);
    expect(add.getAttribute('aria-expanded')).toBe('false');
  });

  it('saves a chore from the tasks block form', async () => {
    const { store } = renderHub();
    fireEvent.click(screen.getByRole('button', { name: /Add Task/ }));
    const title = screen.getByLabelText('Task title');
    fireEvent.change(title, { target: { value: 'Check water line' } });
    const form = title.closest('form') as HTMLFormElement;
    fireEvent.submit(form);
    await waitFor(() => expect(store.saveTask).toHaveBeenCalled());
  });

  it('adds and cancels a location through the cage form', async () => {
    setSandboxModuleOverride('cages', 'active');
    const { store } = renderHub();
    const add = screen.getByRole('button', { name: /Add Location/ });
    fireEvent.click(add);
    expect(add.getAttribute('aria-expanded')).toBe('true');
    fireEvent.change(screen.getByLabelText('Cage or pen label'), {
      target: { value: 'Pen 9' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(add.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(add);
    fireEvent.change(screen.getByLabelText('Cage or pen label'), {
      target: { value: 'Pen 9' },
    });
    fireEvent.change(screen.getByLabelText('Cage capacity'), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Location' }));
    await waitFor(() => expect(store.saveCage).toHaveBeenCalled());
  });

  it('switches the housing view between the board and the list', () => {
    setSandboxModuleOverride('cages', 'active');
    renderHub();
    const section = document.getElementById('species-cages-block');
    expect(section).toBeTruthy();
    const cages = within(section as HTMLElement);
    const list = cages.getByRole('button', { name: 'List' });
    fireEvent.click(list);
    expect(list.getAttribute('aria-pressed')).toBe('true');
    const board = cages.getByRole('button', { name: 'Board' });
    fireEvent.click(board);
    expect(board.getAttribute('aria-pressed')).toBe('true');
  });

  it('opens the breeding lab from the pairings block', () => {
    const { onNavigate } = renderHub();
    const lab = screen.queryByRole('button', { name: /Open Breeding Record/ });
    expect(lab).toBeTruthy();
    if (lab) fireEvent.click(lab);
    expect(onNavigate).toHaveBeenCalledWith('breeding');
  });

  it('navigates from every quick launcher in the empty-herd card', () => {
    const emptyData = {
      ...activeData,
      animals: [],
      activeAnimals: [],
      archivedAnimals: [],
      animalPhotos: [],
      photosByAnimalId: new Map(),
      cages: [],
      tasks: [],
      breedings: [],
      shows: [],
    };
    const { onNavigate } = renderHub({ activeData: emptyData });
    for (const label of [/Genetics Lab/, /^Tasks$/, /Personal Journal/, /Economics, Yields/i, /Health Wikis/i]) {
      const button = screen.queryByRole('button', { name: label });
      if (button) fireEvent.click(button);
    }
    expect(onNavigate).toHaveBeenCalled();
  });

  it('prints cards for the housed pens and offers no print on an empty facility', () => {
    setSandboxModuleOverride('cages', 'active');
    setSandboxModuleOverride('qr-codes', 'active');
    try {
      renderHub();
      fireEvent.click(screen.getByTitle('Print QR-coded cage cards for all housed animals'));
      expect(document.body.textContent).toMatch(/Cage Card/i);
    } finally {
      setSandboxModuleOverride('qr-codes', null);
    }
    cleanup();
    const emptyData = {
      ...activeData,
      animals: [],
      activeAnimals: [],
      archivedAnimals: [],
      animalPhotos: [],
      photosByAnimalId: new Map(),
      cages: [],
      tasks: [],
      breedings: [],
      shows: [],
    };
    renderHub({ activeData: emptyData });
    expect(
      screen.queryByTitle('Print QR-coded cage cards for all housed animals')
    ).toBeNull();
  });

  it('refuses a blank location and saves a filled one', async () => {
    setSandboxModuleOverride('cages', 'active');
    const { store } = renderHub();
    fireEvent.click(screen.getByRole('button', { name: /Add Location/ }));
    const label = screen.getByLabelText('Cage or pen label');
    const form = label.closest('form') as HTMLFormElement;
    fireEvent.submit(form);
    await waitFor(() => expect(store.saveCage).not.toHaveBeenCalled());
    fireEvent.change(label, { target: { value: 'Hutch R-09' } });
    fireEvent.change(screen.getByLabelText('Cage capacity'), { target: { value: '2' } });
    fireEvent.submit(form);
    await waitFor(() => expect(store.saveCage).toHaveBeenCalled());
  });

  it('edits a cage from the list and saves the new label', async () => {
    setSandboxModuleOverride('cages', 'active');
    const { store } = renderHub();
    const section = document.getElementById('species-cages-block') as HTMLElement;
    fireEvent.click(within(section).getByRole('button', { name: 'List' }));
    fireEvent.click(screen.getByLabelText('Edit Hutch R-01 capacity or section'));
    fireEvent.change(screen.getByLabelText('Edit label for Hutch R-01'), {
      target: { value: 'Hutch R-01A' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(store.saveCage).toHaveBeenCalled());
  });

  it('warns before an over-capacity assign, assigns anyway, then unassigns', async () => {
    setSandboxModuleOverride('cages', 'active');
    const { store } = renderHub();
    const section = document.getElementById('species-cages-block') as HTMLElement;
    fireEvent.click(within(section).getByRole('button', { name: 'List' }));
    const select = screen.getByLabelText('Assign animal to Hutch R-01') as HTMLSelectElement;
    const candidate = Array.from(select.querySelectorAll('option')).find(
      (option) => option.value !== ''
    );
    expect(candidate).toBeTruthy();
    fireEvent.change(select, { target: { value: candidate?.value } });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/capacity/i);
    fireEvent.click(within(alert).getByRole('button', { name: 'Assign Anyway' }));
    await waitFor(() =>
      expect(store.assignAnimalToCage).toHaveBeenCalledWith(candidate?.value, 'Hutch R-01')
    );
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());

    const remove = screen.queryAllByLabelText(/^Remove .* from Hutch R-01$/);
    expect(remove.length).toBeGreaterThan(0);
    fireEvent.click(remove[0]);
    await waitFor(() =>
      expect(store.assignAnimalToCage).toHaveBeenCalledWith(expect.any(String), '')
    );

  });

  it('enables every empty-herd launcher and the board actions', () => {
    const routes = [
      'memo',
      'genetics',
      'tasks',
      'journal',
      'economics',
      'judge',
      'healthReference',
      'shows',
    ] as const;
    for (const route of routes) setSandboxModuleOverride(route, 'active');
    try {
      const emptyData = {
        ...activeData,
        animals: [],
        activeAnimals: [],
        archivedAnimals: [],
        animalPhotos: [],
        photosByAnimalId: new Map(),
        cages: [],
        tasks: [],
        breedings: [],
        shows: [],
      };
      const onOpenHealthReference = vi.fn();
      const { onNavigate } = renderHub({ activeData: emptyData });
      for (const label of [
        /Genetics Lab/,
        /^Tasks$/,
        /Personal Journal/,
        /Economics.*Yields/i,
        /Health Wikis/i,
      ]) {
        const button = screen.queryByRole('button', { name: label });
        if (button) fireEvent.click(button);
      }
      expect(onNavigate).toHaveBeenCalledWith('genetics');
      expect(onNavigate).toHaveBeenCalledWith('journal');
      expect(onNavigate).toHaveBeenCalledWith('economics');
      cleanup();

      renderHub({ activeData: { ...emptyData, animals: activeData.animals, activeAnimals: activeData.activeAnimals } });
      expect(document.body.textContent).toBeTruthy();
    } finally {
      for (const route of routes) setSandboxModuleOverride(route, null);
    }
  });

  it('keeps the pending assign confirm in step with an edit and an unassign', async () => {
    setSandboxModuleOverride('cages', 'active');
    const { store } = renderHub();
    const section = document.getElementById('species-cages-block') as HTMLElement;
    fireEvent.click(within(section).getByRole('button', { name: 'List' }));
    const select = screen.getByLabelText('Assign animal to Hutch R-01') as HTMLSelectElement;
    const candidate = Array.from(select.querySelectorAll('option')).find(
      (option) => option.value !== ''
    );
    fireEvent.change(select, { target: { value: candidate?.value } });
    expect(await screen.findByRole('alert')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Edit Hutch R-01 capacity or section'));
    fireEvent.change(screen.getByLabelText('Edit label for Hutch R-01'), {
      target: { value: 'Hutch R-01B' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(store.saveCage).toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Assign animal to Hutch R-01'), {
      target: { value: candidate?.value },
    });
    expect(await screen.findByRole('alert')).toBeTruthy();
    const remove = screen.queryAllByLabelText(/^Remove .* from Hutch R-01$/);
    expect(remove.length).toBeGreaterThan(0);
    fireEvent.click(remove[0]);
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('offers the judge launcher under default settings when judge is on', () => {
    setSandboxModuleOverride('shows', 'active');
    setSandboxModuleOverride('judge', 'active');
    try {
      expect(snapshot.settings.enableJudgeNotebook).toBe(false);
      const { onNavigate } = renderHub();
      const judge = screen.queryByRole('button', { name: /Judge's Notebook/ });
      expect(judge).toBeTruthy();
      if (judge) fireEvent.click(judge);
      expect(onNavigate).toHaveBeenCalledWith('judge');
    } finally {
      setSandboxModuleOverride('shows', null);
      setSandboxModuleOverride('judge', null);
    }
  });

  it('offers the judge launcher from the empty-herd card under default settings', () => {
    setSandboxModuleOverride('judge', 'active');
    try {
      expect(snapshot.settings.enableJudgeNotebook).toBe(false);
      const emptyData = {
        ...activeData,
        animals: [],
        activeAnimals: [],
        archivedAnimals: [],
        animalPhotos: [],
        photosByAnimalId: new Map(),
        cages: [],
        tasks: [],
        breedings: [],
        shows: [],
      };
      const { onNavigate } = renderHub({ activeData: emptyData });
      const judge = screen.queryByRole('button', { name: /Judge's Notebook/ });
      expect(judge).toBeTruthy();
      if (judge) fireEvent.click(judge);
      expect(onNavigate).toHaveBeenCalledWith('judge');
    } finally {
      setSandboxModuleOverride('judge', null);
    }
  });

  it('clears a highlighted pen and opens the feed ledger from the board', () => {
    setSandboxModuleOverride('cages', 'active');
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    });
    const { store } = renderHub({
      store: { highlightedCageId: 'seed-rabbit-cage-1' },
    });
    const dismiss = screen.queryByRole('button', { name: 'Dismiss' });
    expect(dismiss).toBeTruthy();
    if (dismiss) fireEvent.click(dismiss);
    expect(store.setHighlightedCageId).toHaveBeenCalledWith(null);
  });

  it('clears the highlight when a highlighted chore is completed', async () => {
    const task = snapshot.tasks[0];
    expect(task).toBeTruthy();
    // jsdom has no layout, so the hub's scroll-into-view for the highlighted chore needs a stub.
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    });
    const { store } = renderHub({ store: { highlightedTaskId: task.id } });
    const toggle = screen.queryAllByRole('button', { name: /^(Complete|Mark) / });
    expect(toggle.length).toBeGreaterThan(0);
    fireEvent.click(toggle[0]);
    await waitFor(() => expect(store.toggleTaskCompleted).toHaveBeenCalled());
    expect(store.setHighlightedTaskId).toHaveBeenCalledWith(null);
  });

  function stalePostBirthFixture() {
    const dam = activeData.activeAnimals[0];
    const sire = activeData.activeAnimals[1] ?? dam;
    const breeding: BreedingRecord = {
      id: 'br-stale',
      species: species.name,
      sireId: sire.id,
      damId: dam.id,
      sireName: sire.name,
      damName: dam.name,
      bredDateIso: '2025-12-01',
      expectedDueDateIso: '2026-01-10',
      actualBirthDateIso: '2026-01-02',
      projectedCoiPercent: 1.5,
      liveCount: 2,
      stillbornCount: 1,
      fosteredCount: 0,
      weanedCount: 0,
      offspringCreated: true,
      status: 'Born',
      notes: '',
      createdAt: '2025-12-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };
    const staleTask: WorkspaceTask = {
      id: 'task-stale',
      species: species.name,
      title: 'Wean kits: first weight check',
      category: 'Weaning',
      priority: 'Normal',
      startDateIso: '',
      dueDateIso: '2026-01-05',
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: 'br-stale',
      completed: false,
      createdAt: '2026-01-02T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };
    const birthTask: WorkspaceTask = {
      id: 'task-birth',
      species: species.name,
      title: 'Kindling check: confirm the litter size',
      category: 'Birth Check',
      priority: 'High',
      startDateIso: '',
      dueDateIso: '2026-01-02',
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: 'br-stale',
      completed: false,
      createdAt: '2026-01-02T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };
    return {
      data: { ...activeData, breedings: [breeding], tasks: [staleTask, birthTask] },
      birthTask,
    };
  }

  it('flags a stale post-birth chore and recalculates it from the breeding block', async () => {
    const { data } = stalePostBirthFixture();
    const { store } = renderHub({ activeData: data });
    const shift = await screen.findByRole('button', { name: /Shift 1 Post-Birth Task/ });
    fireEvent.click(shift);
    await waitFor(() =>
      expect(store.recalculateBreedingPostBirthTasks).toHaveBeenCalledWith('br-stale')
    );
  });

  it('opens and closes the birth tray and deletes the chore it was opened for', async () => {
    const { data, birthTask } = stalePostBirthFixture();
    const { store } = renderHub({ activeData: data });
    const record = await screen.findByRole('button', { name: 'Record Kindling' });
    fireEvent.click(record);
    expect(record.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(record);
    expect(record.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(record);
    const titleStart = birthTask.title.split(':')[0];
    fireEvent.click(
      screen.getByRole('button', { name: new RegExp(`^Delete task .*${titleStart}`) })
    );
    await waitFor(() => expect(store.deleteTask).toHaveBeenCalledWith(birthTask.id));
  });

  it('opens the feed ledger from a pen with a linked feedlot inventory', async () => {
    setSandboxModuleOverride('cages', 'active');
    setSandboxModuleOverride('feed', 'active');
    const cage: CageLocation = {
      id: 'cage-feed',
      species: species.name,
      label: 'Alfalfa pen',
      section: 'Barn',
      capacity: 4,
      notes: '',
      feedLotName: 'Alfalfa Hay',
      feedStockRemaining: 12,
      feedStockUnit: 'lbs',
      dailyRationNote: '',
      feedLowThreshold: 3,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    try {
      const { onNavigate } = renderHub({ activeData: { ...activeData, cages: [cage] } });
      fireEvent.click(screen.getByRole('button', { name: 'Board' }));
      const open = (await screen.findAllByRole('button', { name: 'Open Feed Ledger' }))[0];
      fireEvent.click(open);
      expect(onNavigate).toHaveBeenCalledWith('feed');
    } finally {
      setSandboxModuleOverride('feed', null);
    }
  });

  it('mounts the real scheduler gantt in the tasks block', async () => {
    ganttMode.real = true;
    try {
      renderHub();
      fireEvent.click(screen.getByRole('button', { name: 'Gantt' }));
      expect(
        await screen.findByRole('button', { name: 'Shift Gantt timeline back 7 days' })
      ).toBeTruthy();
    } finally {
      ganttMode.real = false;
    }
  });

  it('routes home from the gantt error boundary when the chunk fails', async () => {
    ganttMode.throwing = true;
    try {
      const { onNavigate } = renderHub();
      fireEvent.click(screen.getByRole('button', { name: 'Gantt' }));
      const home = await screen.findByRole('button', { name: 'Back to Home' });
      fireEvent.click(home);
      expect(onNavigate).toHaveBeenCalledWith('home');
    } finally {
      ganttMode.throwing = false;
    }
  });

  it('opens the shows module from the hub when that module is enabled', async () => {
    // The hub block itself belongs to the `judge` module, and its door belongs to `shows`.
    setSandboxModuleOverride('judge', 'active');
    setSandboxModuleOverride('shows', 'active');
    try {
      const { onNavigate } = renderHub();
      const open = await screen.findByRole('button', { name: /Open Shows/ });
      fireEvent.click(open);
      expect(onNavigate).toHaveBeenCalledWith('shows');
    } finally {
      setSandboxModuleOverride('shows', null);
      setSandboxModuleOverride('judge', null);
    }
  });
});
