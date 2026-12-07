// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Three things a breeder does on the species hub that were never proven: following
 * a link straight to a chore (including a finished one), dragging one hub card above another, and
 * opening a show's entry form or remark cards to fill in the exhibitor details before printing them.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual dashboard flows (`src/components/__tests__/speciesDashboardScreenFlows.render.test.tsx`).
 *
 * The hub is mounted with the real screen and the shared store stub; this file picks up the arms the
 * hub, cage/show and store-props suites leave dark:
 *   - `highlightedTaskId` deep links: an open chore scrolls into view, a completed one flips the list
 *     to Done and shows it;
 *   - drag-and-drop reordering of the hub cards (`handleDropOnBlock`), asserting the order handed to
 *     `reorderSpeciesHubBlocks`;
 *   - the show document preview (`openShowDocumentPreview` and `renderedShowDocument`): the entry
 *     form, the switch to remark cards and back, the division, exhibitor, secretary, fee and
 *     fur/wool controls, and the remark layout.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import { buildDashboardStoreStub } from './support/dashboardStoreStub';
import type { SpeciesDashboardStore } from '../speciesDashboardStoreProps';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { activeDataFrom } from './activeSpeciesDataFixture';
import type { ShowEvent, WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';

// `feed` and `healthReference` are switched off in the shipped build; these cases exercise the hub
// cards they add, so the module switches are forced on here.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const forced = new Set([
    'feed',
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
      forced.has(id) ? true : actual.isModuleEnabled(config, id),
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

const openTask = task({ id: 'task-open', title: 'Scrub water bottles' });
const doneTask = task({
  id: 'task-done',
  title: 'Weigh the litter',
  completed: true,
  dueDateIso: '2026-11-20',
});

const show: ShowEvent = {
  id: 'show-spring',
  species: species.name,
  name: 'Spring Classic',
  location: 'Fairgrounds',
  sanctioningBody: 'ARBA',
  eventDateIso: '2026-12-20',
  entryDeadlineIso: '2026-12-10',
  enteredAnimalIds: [],
  notes: '',
  ...timestamps,
};

type HubOptions = {
  activeData?: ActiveSpeciesData;
  highlightedTaskId?: string | null;
};

function renderHub(options: HubOptions = {}) {
  const activeData: ActiveSpeciesData = options.activeData ?? {
    ...baseActiveData,
    tasks: [openTask, doneTask],
    shows: [show],
  };
  const reorderSpeciesHubBlocks = vi.fn<SpeciesDashboardStore['reorderSpeciesHubBlocks']>();
  const store = buildDashboardStoreStub(snapshot, {
    activeSpeciesName: species.name,
    highlightedTaskId: options.highlightedTaskId ?? null,
    reorderSpeciesHubBlocks,
  });
  render(
    <SpeciesDashboardScreen
      store={store}
      snapshot={snapshot}
      activeData={activeData}
      isPinned={false}
      onNavigate={vi.fn()}
      onOpenAnimal={vi.fn()}
      onOpenSettings={vi.fn()}
      onOpenImportExportHub={vi.fn()}
      onOpenHealthReference={vi.fn()}
    />
  );
  return { reorderSpeciesHubBlocks };
}

function hubSection(heading: RegExp): HTMLElement {
  const section = screen.getByRole('heading', { name: heading }).closest('section');
  if (!section) throw new Error(`No hub section for ${heading}`);
  return section;
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('species dashboard residual flows', () => {
  it('scrolls straight to an open chore when a link highlights it', async () => {
    renderHub({ highlightedTaskId: openTask.id });
    await waitFor(() =>
      expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
        behavior: 'smooth',
        block: 'center',
      })
    );
    expect(screen.getByText('Scrub water bottles')).toBeTruthy();
  });

  it('switches to Done when the highlighted chore is already completed', async () => {
    renderHub({ highlightedTaskId: doneTask.id });
    const done = await screen.findByRole('button', { name: /^Done \(/ });
    await waitFor(() => expect(done.getAttribute('aria-pressed')).toBe('true'));
    expect(screen.getByText('Weigh the litter')).toBeTruthy();
    expect(screen.queryByText('Scrub water bottles')).toBeNull();
  });

  it('ignores a highlighted chore that is not in this species list', async () => {
    renderHub({ highlightedTaskId: 'task-gone' });
    const open = await screen.findByRole('button', { name: /^Open \(/ });
    expect(open.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('Scrub water bottles')).toBeTruthy();
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
  });

  it('leaves the hub order alone when a card is dropped on itself', async () => {
    const { reorderSpeciesHubBlocks } = renderHub();
    const shows = hubSection(/Shows & Events/);

    fireEvent.dragStart(shows, { dataTransfer: { effectAllowed: 'move' } });
    fireEvent.drop(shows, { dataTransfer: {} });

    expect(reorderSpeciesHubBlocks).not.toHaveBeenCalled();
  });

  it('reorders the hub cards when one is dragged onto another', async () => {
    const { reorderSpeciesHubBlocks } = renderHub();
    const shows = hubSection(/Shows & Events/);
    const cages = hubSection(/Cages & Pens/);

    fireEvent.dragStart(shows, { dataTransfer: { effectAllowed: 'move' } });
    fireEvent.dragOver(cages, { dataTransfer: {} });
    fireEvent.drop(cages, { dataTransfer: {} });

    expect(reorderSpeciesHubBlocks).toHaveBeenCalledTimes(1);
    const [reorderedSpecies, order] = reorderSpeciesHubBlocks.mock.calls[0];
    expect(reorderedSpecies).toBe(species.name);
    expect(order.indexOf('shows')).toBe(order.indexOf('cages') - 1);
    expect(order).toHaveLength(5);
  });

  it('opens the show entry form and fills in the exhibitor details', async () => {
    renderHub();
    fireEvent.click(await screen.findByRole('button', { name: /Entry Form/ }));

    expect(
      await screen.findByRole('heading', { name: 'Show Entry Form — Spring Classic' })
    ).toBeTruthy();

    const documentKind = screen.getByLabelText('Document');
    fireEvent.change(documentKind, { target: { value: 'remark_cards' } });
    expect(
      await screen.findByRole('heading', { name: 'Show Remark Cards — Spring Classic' })
    ).toBeTruthy();
    expect(screen.getByLabelText('Card Layout')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Card Layout'), { target: { value: '1up' } });
    fireEvent.change(screen.getByLabelText('Division'), { target: { value: 'Youth' } });
    fireEvent.change(screen.getByLabelText('Exhibitor'), { target: { value: 'Ada Lovelace' } });
    expect((screen.getByLabelText('Exhibitor') as HTMLInputElement).value).toBe('Ada Lovelace');

    fireEvent.change(documentKind, { target: { value: 'entry_form' } });
    expect(
      await screen.findByRole('heading', { name: 'Show Entry Form — Spring Classic' })
    ).toBeTruthy();

    const secretary = screen.getByLabelText('Secretary Email');
    fireEvent.change(secretary, { target: { value: 'secretary@club.org' } });
    expect((secretary as HTMLInputElement).value).toBe('secretary@club.org');

    const fee = screen.getByLabelText('Fee / Animal ($)');
    fireEvent.change(fee, { target: { value: '5.00' } });
    expect((fee as HTMLInputElement).value).toBe('5.00');

    const furWool = screen.getByRole('checkbox', { name: 'Enter Fur / Wool' });
    fireEvent.click(furWool);
    expect((furWool as HTMLInputElement).checked).toBe(true);

    fireEvent.click(screen.getAllByLabelText('Close preview')[0]);
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: /Show Entry Form/ })).toBeNull()
    );
  });
});
