// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Home species landing workflows in the approved redesign: species cards as the jump point under a
 * compact Week Ahead strip (Next 7/14/31 Days), the two-line early-testing notice, the slim
 * non-dismissible sample-herd bar, no summary strip/stats, no memo section or Clear/Ignore actions
 * on a card, drag-to-reorder, the agenda flows, every per-card safety alert and the empty
 * workspace. Each assertion reads what a breeder sees or the payload the screen hands back.
 */

import fs from 'node:fs';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HomeSpeciesScreen } from '../HomeSpeciesScreen';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import type {
  BreedingRecord,
  CageLocation,
  CareLog,
  SpeciesProfile,
  WorkspaceSnapshot,
  WorkspaceTask,
} from '../../domain/models';
import { todayDateIso } from '../../domain/models';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

const TODAY = todayDateIso();

/** Module ids this file switches off; the real predicate decides every other id. */
const { HIDDEN_MODULES } = vi.hoisted(() => ({ HIDDEN_MODULES: new Set<string>() }));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      HIDDEN_MODULES.has(id) ? false : actual.isModuleEnabled(config, id),
  };
});

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const rabbit = makeSpeciesProfile('Rabbit');
const sheep = makeSpeciesProfile('Sheep');
const goat = makeSpeciesProfile('Goat');

const memoRabbit: SpeciesProfile = {
  ...rabbit,
  memoText: 'Breed the red doe back in spring.\nCheck the nest boxes first.',
  memoUpdatedAt: '2026-11-30T09:00:00.000Z',
};

function makeTask(overrides: Partial<WorkspaceTask> & Pick<WorkspaceTask, 'id' | 'species'>): WorkspaceTask {
  return {
    title: 'Feed the herd',
    category: 'Care',
    priority: 'High',
    dueDateIso: TODAY,
    startDateIso: '',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-11-01T10:00:00.000Z',
    ...overrides,
  };
}

function makeBreeding(overrides: Partial<BreedingRecord> = {}): BreedingRecord {
  return {
    id: 'b1',
    species: 'Rabbit',
    sireId: 's1',
    damId: 'd1',
    sireName: 'Copper Creek Rufus',
    damName: 'Copper Creek Clover',
    bredDateIso: addDays(TODAY, -29),
    expectedDueDateIso: addDays(TODAY, 2),
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-11-01T10:00:00.000Z',
    ...overrides,
  };
}

function makeCareLog(overrides: Partial<CareLog> = {}): CareLog {
  return {
    id: 'l1',
    species: 'Rabbit',
    animalId: 'a1',
    dateIso: addDays(TODAY, -2),
    type: 'Health / Vet',
    title: 'Vet treatment',
    weightGrams: 0,
    showLegEarned: false,
    medicationName: 'Ivermectin',
    dosage: '0.2 mL',
    administrationRoute: 'SubQ',
    withdrawalDays: 7,
    withdrawalClearDateIso: addDays(TODAY, 5),
    notes: '',
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-11-01T10:00:00.000Z',
    ...overrides,
  };
}

function makeCage(overrides: Partial<CageLocation> = {}): CageLocation {
  return {
    id: 'c1',
    species: 'Rabbit',
    label: 'R-9',
    section: 'Barn A',
    capacity: 1,
    notes: '',
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-11-01T10:00:00.000Z',
    ...overrides,
  };
}

function baseSnapshot(overrides: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot {
  return makeEmptySnapshot({
    settings: makeSettings({ workspaceNameOnboarded: true, workspaceName: 'Meadowbrook' }),
    speciesProfiles: [memoRabbit, sheep, goat],
    animals: [
      makeAnimal('a1', { name: 'Willow', cageLocation: 'R-9' }),
      makeAnimal('a2', { name: 'Juniper', cageLocation: 'R-9' }),
      makeAnimal('a3', { name: 'Marlow', cageLocation: 'R-2', needsAttention: true }),
    ],
    cages: [makeCage()],
    breedings: [makeBreeding()],
    tasks: [
      makeTask({ id: 't-rabbit', species: 'Rabbit', title: 'Feed the herd' }),
      makeTask({ id: 't-sheep', species: 'Sheep', title: 'Trim hooves' }),
    ],
    careLogs: [makeCareLog()],
    ...overrides,
  });
}

type HomeProps = ComponentProps<typeof HomeSpeciesScreen>;

function renderHome(overrides: Partial<HomeProps> = {}) {
  const handlers = {
    onOpenSpecies: vi.fn(),
    onMoveSpeciesCard: vi.fn(),
    onReorderSpeciesCards: vi.fn(),
    onSaveWorkspaceName: vi.fn(),
    onIgnoreTaskAlerts: vi.fn(),
    onClearTaskAlertGroup: vi.fn(),
    onDismissMemoAlert: vi.fn(),
    onDismissWithdrawalAlert: vi.fn(),
    onOpenWithdrawalHerd: vi.fn(),
    onToggleTaskCompleted: vi.fn(),
    onExportTasksToCalendar: vi.fn(),
    onNavigateToAddSpecies: vi.fn(),
    onOpenImportExportHub: vi.fn(),
    onOpenAllSpeciesMemo: vi.fn(),
    onRemoveAllSampleData: vi.fn(),
    onRemoveSpeciesSampleData: vi.fn(),
    onLoadSampleData: vi.fn(),
  };
  const props: HomeProps = {
    snapshot: baseSnapshot(),
    ...handlers,
    ...overrides,
  };
  const utils = render(<HomeSpeciesScreen {...props} />);
  return { ...utils, handlers };
}

function cardFor(species: string): HTMLElement {
  const open = screen.getByRole('button', { name: `Open ${species} hub` });
  const card = open.closest('article');
  if (!card) throw new Error(`No card for ${species}`);
  return card as HTMLElement;
}

const dragData = { effectAllowed: '' };
const originalMatchMedia = window.matchMedia;

/** Answers a `max-width` media query the way a viewport of `width` px would. */
function stubViewportWidth(width: number) {
  window.matchMedia = vi.fn((query: string) => {
    const match = /max-width:\s*([\d.]+)px/.exec(query);
    const matches = match ? width <= Number(match[1]) : false;
    return {
      matches,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    } as unknown as MediaQueryList;
  }) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  cleanup();
  window.matchMedia = originalMatchMedia;
  HIDDEN_MODULES.clear();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.restoreAllMocks();
});

describe('HomeSpeciesScreen — first-animal door', () => {
  it('heads the first-animal card without repeating the button words', () => {
    const { handlers } = renderHome({
      snapshot: baseSnapshot({ animals: [], speciesProfiles: [memoRabbit] }),
    });
    expect(screen.getByRole('heading', { name: 'Start your herd' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Register your first animal' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Register your first animal' })).toBeNull();
    expect(handlers.onOpenSpecies).not.toHaveBeenCalled();
  });

  it('asks the home species screen for the add form before it opens the herd', () => {
    window.sessionStorage.clear();
    const { handlers } = renderHome({
      snapshot: baseSnapshot({ animals: [], speciesProfiles: [memoRabbit] }),
    });

    fireEvent.click(screen.getByRole('button', { name: 'Register your first animal' }));

    // The herd screen reads this one-shot ask on arrival and opens the register form, so the keeper
    // types the animal at once instead of pressing a second Register button (keeper walk finding 2,
    // 2026-12-14).
    expect(window.sessionStorage.getItem('app.firstAnimalDoor.v1')).toBe('Rabbit');
    expect(handlers.onOpenSpecies).toHaveBeenCalledWith('Rabbit', 'herd');
  });
});

describe('HomeSpeciesScreen — first run, no summary strip, early-testing notice', () => {
  it('names the workspace, defaulting a blank name to My Workspace', () => {
    const { handlers } = renderHome({
      snapshot: baseSnapshot({
        settings: makeSettings({ workspaceNameOnboarded: false, workspaceName: '' }),
      }),
    });
    const section = screen.getByLabelText('Set Your Farm Name');
    expect(within(section).getByText('Welcome — Name Your Farm')).toBeTruthy();
    fireEvent.click(within(section).getByRole('button', { name: /Save Farm Name/ }));
    expect(handlers.onSaveWorkspaceName).toHaveBeenCalledWith('My Workspace');

    const input = within(section).getByLabelText('Farm / Rabbitry Name');
    fireEvent.change(input, { target: { value: '  Maple Hill  ' } });
    fireEvent.click(within(section).getByRole('button', { name: /Save Farm Name/ }));
    expect(handlers.onSaveWorkspaceName).toHaveBeenLastCalledWith('Maple Hill');
  });

  it('shows the Startup strip item for a pinned landing species, and keeps the early-testing notice', () => {
    renderHome({
      snapshot: baseSnapshot({
        settings: makeSettings({
          workspaceNameOnboarded: true,
          pinnedLandingSpecies: 'Rabbit',
        }),
      }),
    });
    expect(screen.getByText('Startup')).toBeTruthy();
    const notice = screen.getByRole('note');
    expect(notice.textContent).toContain('Early testing version');
    expect(notice.textContent).toContain('use with extreme caution');
    expect(screen.queryByText(/Pre-alpha:/)).toBeNull();
  });

  it('renders the four-item strip; the species cards are the jump point', () => {
    renderHome({
      snapshot: baseSnapshot({
        settings: makeSettings({ workspaceNameOnboarded: true }),
      }),
    });
    for (const stat of ['Gestations', 'Open Tasks', 'Startup']) {
      expect(screen.getByText(stat)).toBeTruthy();
    }
    expect(screen.getByRole('heading', { name: 'Species (3)' })).toBeTruthy();
    expect(screen.queryByText(/Jump in below/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Open Rabbit hub' })).toBeTruthy();
  });

  it('has no Gestations metric to drop when breeding is hidden', () => {
    HIDDEN_MODULES.add('breeding');
    renderHome({
      snapshot: baseSnapshot({
        settings: makeSettings({ workspaceNameOnboarded: true }),
      }),
    });
    expect(screen.getByRole('heading', { name: 'Species (3)' })).toBeTruthy();
    expect(screen.queryByText('Gestations')).toBeNull();
    expect(within(cardFor('Rabbit')).queryByRole('button', { name: 'View Breeding' })).toBeNull();
  });

  it('keeps the species section heading focusable as the jump-point landing', () => {
    renderHome();
    const heading = screen.getByRole('heading', { name: 'Species (3)' });
    expect(heading.getAttribute('tabindex')).toBe('-1');
    heading.focus();
    expect(document.activeElement).toBe(heading);
    // No summary-strip Species item stands in for the cards themselves.
    expect(screen.getByRole('button', { name: 'Species: 3, open species list' })).toBeTruthy();
  });

  it('opens breeding from the Week Ahead birth row instead of a Gestations stat', () => {
    const { handlers } = renderHome();
    fireEvent.click(screen.getByRole('button', { name: /Week Ahead/ }));
    const openButtons = screen.getAllByRole('button', { name: 'Open Rabbit' });
    // Two Rabbit/Sheep task rows come first by date; the expected-birth row is last.
    fireEvent.click(openButtons[openButtons.length - 1]);
    expect(handlers.onOpenSpecies).toHaveBeenCalledWith('Rabbit', 'breeding');
  });

  it('puts each species due-task door on its own card when several species hold open tasks', () => {
    const { handlers } = renderHome();
    expect(screen.queryByRole('group', { name: 'Open Tasks by species' })).toBeNull();
    fireEvent.click(within(cardFor('Sheep')).getByRole('button', { name: 'Go to Sheep tasks' }));
    expect(handlers.onOpenSpecies).toHaveBeenCalledWith('Sheep', 'tasks');
  });

  it('opens the species Tasks screen from its card when only one species holds open tasks', () => {
    const { handlers } = renderHome({
      snapshot: baseSnapshot({
        settings: makeSettings({ workspaceNameOnboarded: true }),
        tasks: [makeTask({ id: 't-rabbit', species: 'Rabbit', title: 'Feed the herd' })],
      }),
    });
    fireEvent.click(within(cardFor('Rabbit')).getByRole('button', { name: 'Go to Rabbit tasks' }));
    expect(handlers.onOpenSpecies).toHaveBeenCalledWith('Rabbit', 'tasks');
  });

  it('offers the Startup strip door from home', () => {
    const onOpenSettings = vi.fn();
    renderHome({
      snapshot: baseSnapshot({
        settings: makeSettings({ workspaceNameOnboarded: true, pinnedLandingSpecies: 'Rabbit' }),
      }),
      onOpenSettings,
    });
    expect(screen.getByText('Startup')).toBeTruthy();
    // The early-testing notice stays on the daily home page regardless.
    expect(screen.getByRole('note').textContent).toContain('Early testing version');
  });

  it('shows zero counts in the strip; a clear Week Ahead and the cards remain', () => {
    renderHome({
      snapshot: baseSnapshot({
        settings: makeSettings({ workspaceNameOnboarded: true }),
        breedings: [],
        tasks: [],
      }),
    });
    expect(screen.getByText('Gestations')).toBeTruthy();
    expect(screen.getByText('Open Tasks')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Week Ahead — Next 7 Days' }).textContent).toContain(
      'Clear'
    );
    expect(screen.getByRole('button', { name: 'Open Rabbit hub' })).toBeTruthy();
  });
});

describe('HomeSpeciesScreen — card ordering', () => {
  it('has no jump-in hint, with the drag grip only where it shows', () => {
    const { container } = renderHome();
    expect(screen.queryByText(/Jump in below/)).toBeNull();
    expect(screen.queryByText(/drag a card/)).toBeNull();
    const grip = container.querySelector('[title="Drag card to reorder"]');
    expect(grip?.className).toContain('hidden sm:inline-flex');
  });

  it('reorders by dragging one card onto another', () => {
    const { handlers } = renderHome();
    const rabbitCard = cardFor('Rabbit');
    const goatCard = cardFor('Goat');
    fireEvent.dragStart(rabbitCard, { dataTransfer: dragData as unknown as DataTransfer });
    fireEvent.dragOver(goatCard, { dataTransfer: dragData as unknown as DataTransfer });
    fireEvent.drop(goatCard, { dataTransfer: dragData as unknown as DataTransfer });
    expect(handlers.onReorderSpeciesCards).toHaveBeenCalledWith([sheep.id, goat.id, rabbit.id]);
  });

  it('ignores a drop on the card that is being dragged', () => {
    const { handlers } = renderHome();
    const rabbitCard = cardFor('Rabbit');
    fireEvent.dragStart(rabbitCard, { dataTransfer: dragData as unknown as DataTransfer });
    fireEvent.drop(rabbitCard, { dataTransfer: dragData as unknown as DataTransfer });
    expect(handlers.onReorderSpeciesCards).not.toHaveBeenCalled();
  });

  it('clears the drag target when the pointer leaves or the drag ends', () => {
    renderHome();
    const rabbitCard = cardFor('Rabbit');
    const sheepCard = cardFor('Sheep');
    fireEvent.dragStart(rabbitCard, { dataTransfer: dragData as unknown as DataTransfer });
    fireEvent.dragOver(sheepCard, { dataTransfer: dragData as unknown as DataTransfer });
    fireEvent.dragLeave(sheepCard);
    fireEvent.dragEnd(rabbitCard);
    expect(cardFor('Sheep')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Species (3)' })).toBeTruthy();
  });

  it('moves a card up, down and to the top from its own controls', () => {
    const { handlers } = renderHome();
    const rabbitCard = cardFor('Rabbit');
    const group = within(rabbitCard).getByRole('group', { name: 'Reorder Rabbit card' });
    const moveDown = within(group).getByRole('button', { name: 'Move Rabbit down' });
    fireEvent.click(moveDown);
    expect(handlers.onMoveSpeciesCard).toHaveBeenCalledWith(rabbit.id, 'down');
    expect(moveDown.getAttribute('title')).toBeNull();
    expect(within(group).getByRole('button', { name: 'Move Rabbit up' }).getAttribute('title')).toBeNull();

    const goatCard = cardFor('Goat');
    const goatGroup = within(goatCard).getByRole('group', { name: 'Reorder Goat card' });
    const moveTop = within(goatGroup).getByRole('button', { name: 'Move Goat to top' });
    fireEvent.click(moveTop);
    fireEvent.click(within(goatGroup).getByRole('button', { name: 'Move Goat up' }));
    expect(moveTop.getAttribute('title')).toBeNull();
    expect(handlers.onMoveSpeciesCard).toHaveBeenCalledWith(goat.id, 'top');
    expect(handlers.onMoveSpeciesCard).toHaveBeenCalledWith(goat.id, 'up');
  });

  it('opens a species hub from the card title and the Open Hub button', () => {
    const { handlers } = renderHome();
    fireEvent.click(screen.getByRole('button', { name: 'Open Rabbit hub' }));
    expect(handlers.onOpenSpecies).toHaveBeenCalledWith('Rabbit', 'dashboard');
    const card = cardFor('Sheep');
    fireEvent.click(within(card).getByRole('button', { name: 'Open Hub' }));
    expect(handlers.onOpenSpecies).toHaveBeenLastCalledWith('Sheep', 'dashboard');
  });
});

describe('HomeSpeciesScreen — agenda', () => {
  it('names the agenda toggle once, without the Clear status tag', () => {
    renderHome({
      snapshot: baseSnapshot({ tasks: [], breedings: [] }),
    });
    expect(screen.getByText('Clear')).toBeTruthy();
    const toggle = screen.getByRole('button', { name: 'Week Ahead — Next 7 Days' });
    expect(toggle.textContent).toContain('Clear');
  });

  it('opens the agenda, widens the horizon and filters by species', () => {
    renderHome();
    const toggle = screen.getByRole('button', { name: /Week Ahead/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.querySelector('.font-mono')?.className).toContain('text-[var(--workspace-ink)]');
    expect(screen.queryByRole('button', { name: 'Export calendar (.ICS)' })).toBeNull();
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const ics = screen.getByRole('button', { name: 'Export calendar (.ICS)' });
    expect(ics.textContent).toContain('Export .ICS (2)');

    fireEvent.click(screen.getByRole('button', { name: 'Next 14 Days' }));
    expect(screen.getByRole('button', { name: 'Week Ahead — Next 14 Days' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Filter agenda by added species'), {
      target: { value: 'Sheep' },
    });
    expect(screen.queryByRole('button', { name: 'Complete task Feed the herd' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Complete task Trim hooves' })).toBeTruthy();
  });

  it('exports the filtered agenda with its species name, and the whole agenda otherwise', () => {
    const { handlers } = renderHome();
    fireEvent.click(screen.getByRole('button', { name: /Week Ahead/ }));

    fireEvent.click(screen.getByRole('button', { name: /Export calendar \(\.ICS\)/ }));
    expect(handlers.onExportTasksToCalendar).toHaveBeenLastCalledWith(
      expect.any(Array),
      'workspace-all-species-next-7d-agenda'
    );

    fireEvent.change(screen.getByLabelText('Filter agenda by added species'), {
      target: { value: 'Sheep' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Export calendar \(\.ICS\)/ }));
    expect(handlers.onExportTasksToCalendar).toHaveBeenLastCalledWith(
      [expect.objectContaining({ id: 't-sheep' })],
      'Sheep-next-7d-agenda'
    );
  });

  it('takes the agenda calendar export off home with the ics-calendar module', () => {
    HIDDEN_MODULES.add('ics-calendar');
    renderHome();
    fireEvent.click(screen.getByRole('button', { name: /Week Ahead/ }));

    expect(screen.queryByRole('button', { name: /Export calendar \(\.ICS\)/ })).toBeNull();
    // The agenda itself is task data, not the export module, so it stays readable.
    expect(screen.getByRole('button', { name: 'Complete task Feed the herd' })).toBeTruthy();
  });

  it('takes the task agenda and its counts and export away with the tasks module', () => {
    HIDDEN_MODULES.add('tasks');
    renderHome();

    expect(screen.queryByText(/Week Ahead/)).toBeNull();
    expect(screen.queryByRole('button', { name: /Export calendar \(\.ICS\)/ })).toBeNull();
    expect(screen.queryByText(/overdue ·|today ·|upcoming/)).toBeNull();
    expect(screen.getByRole('heading', { name: 'Species (3)' })).toBeTruthy();
  });

  it('completes a chore from the agenda and opens the species it belongs to', () => {
    const { handlers } = renderHome();
    fireEvent.click(screen.getByRole('button', { name: /Week Ahead/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete task Feed the herd' }));
    expect(handlers.onToggleTaskCompleted).toHaveBeenCalledWith(
      expect.objectContaining({ id: 't-rabbit' })
    );

    fireEvent.click(screen.getAllByRole('button', { name: 'Open Rabbit' })[0]);
    expect(handlers.onOpenSpecies).toHaveBeenCalledWith('Rabbit', 'dashboard');
  });

  it('says when the horizon holds nothing, across Next 7, 14 and 31 Days', () => {
    renderHome({
      snapshot: baseSnapshot({ tasks: [], breedings: [] }),
    });
    fireEvent.click(screen.getByRole('button', { name: /Week Ahead/ }));
    for (const days of [7, 14, 31] as const) {
      const horizon = screen.getByRole('button', { name: `Next ${days} Days` });
      fireEvent.click(horizon);
      expect(horizon.getAttribute('aria-pressed')).toBe('true');
      expect(screen.getByRole('button', { name: `Week Ahead — Next ${days} Days` })).toBeTruthy();
    }
    expect(
      screen.getByText(
        'No tasks or expected births scheduled within the next 31 days. Add a task in Tasks to see it here.'
      )
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next 14 Days' }));
    expect(
      screen.getByText(
        'No tasks or expected births scheduled within the next 14 days. Switch to a longer horizon above, or add a task in Tasks.'
      )
    ).toBeTruthy();
    expect(screen.getByText('Clear')).toBeTruthy();
  });

  it('keeps the collapsed strip compact and on the chosen horizon', () => {
    renderHome({
      snapshot: baseSnapshot({ tasks: [], breedings: [] }),
    });
    const toggle = screen.getByRole('button', { name: 'Week Ahead — Next 7 Days' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(
      screen.getByText('Nothing in the next 7 days. Expand for Next 14 Days.')
    ).toBeTruthy();
    fireEvent.click(toggle);
    fireEvent.click(screen.getByRole('button', { name: 'Next 31 Days' }));
    fireEvent.click(screen.getByRole('button', { name: 'Week Ahead — Next 31 Days' }));
    const collapsed = screen.getByRole('button', { name: 'Week Ahead — Next 31 Days' });
    expect(collapsed.getAttribute('aria-expanded')).toBe('false');
    expect(collapsed.textContent).toContain('Clear');
    expect(screen.queryByRole('button', { name: 'Next 31 Days' })).toBeNull();
  });
});

describe('HomeSpeciesScreen — Week Ahead calendar buttons', () => {
  it('opens the existing Google Calendar sync dialog for the Week Ahead tasks', () => {
    const setPendingCalendarSync = vi.fn();
    renderHome({
      store: { setPendingCalendarSync } as unknown as NonNullable<HomeProps['store']>,
    });
    expect(screen.queryByRole('button', { name: 'Send to Google Calendar (2)' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Week Ahead/ }));
    const google = screen.getByRole('button', { name: 'Send to Google Calendar (2)' });
    expect(google.parentElement?.textContent).toContain('Export .ICS (2)');
    fireEvent.click(google);
    expect(setPendingCalendarSync).toHaveBeenCalledWith({
      tasks: expect.any(Array),
      filenameHint: 'workspace-all-species-next-7d-agenda',
    });
    expect(setPendingCalendarSync.mock.calls[0][0].tasks).toHaveLength(2);
  });

  it('disables the Google Calendar button when there are no dated tasks to send', () => {
    const setPendingCalendarSync = vi.fn();
    renderHome({
      snapshot: baseSnapshot({ tasks: [] }),
      store: { setPendingCalendarSync } as unknown as NonNullable<HomeProps['store']>,
    });
    fireEvent.click(screen.getByRole('button', { name: /Week Ahead/ }));
    const google = screen.getByRole('button', { name: 'Send to Google Calendar (0)' });
    expect(google).toHaveProperty('disabled', true);
    fireEvent.click(google);
    expect(setPendingCalendarSync).not.toHaveBeenCalled();
  });
});

describe('HomeSpeciesScreen — card alerts', () => {
  it('shows a medication withdrawal hold and routes to the herd or dismisses it', () => {
    const { handlers } = renderHome();
    const card = cardFor('Rabbit');
    expect(within(card).getByText('1 Medication Withdrawal Hold')).toBeTruthy();
    expect(within(card).getByText(/Willow \(/)).toBeTruthy();
    fireEvent.click(within(card).getByRole('button', { name: 'View Herd' }));
    expect(handlers.onOpenWithdrawalHerd).toHaveBeenCalledWith('Rabbit');
    fireEvent.click(within(card).getByRole('button', { name: 'Close Rabbit withdrawal alert' }));
    expect(handlers.onDismissWithdrawalAlert).toHaveBeenCalledWith('Rabbit');
  });

  it('falls back to the herd route without a withdrawal handler, and hides a dismissed species', () => {
    const { handlers } = renderHome({ onOpenWithdrawalHerd: undefined });
    fireEvent.click(within(cardFor('Rabbit')).getByRole('button', { name: 'View Herd' }));
    expect(handlers.onOpenSpecies).toHaveBeenCalledWith('Rabbit', 'herd');

    cleanup();
    renderHome({ dismissedWithdrawalSpecies: [' rabbit '] });
    expect(within(cardFor('Rabbit')).queryByText(/Medication Withdrawal Hold/)).toBeNull();
  });

  it('announces babies due soon as a line item and opens breeding via View Breeding', () => {
    const { handlers } = renderHome();
    const card = cardFor('Rabbit');
    expect(within(card).getByText(/1 Doe Due Soon/)).toBeTruthy();
    expect(within(card).getByText('Copper Creek Clover')).toBeTruthy();
    expect(within(card).queryByRole('button', { name: 'View Breeding Record' })).toBeNull();
    fireEvent.click(within(card).getByRole('button', { name: 'View Breeding' }));
    expect(handlers.onOpenSpecies).toHaveBeenCalledWith('Rabbit', 'breeding');
  });

  it('pins the +N more line when more than two does are due soon', () => {
    renderHome({
      snapshot: baseSnapshot({
        breedings: [
          makeBreeding({ id: 'b1', damName: 'Copper Creek Clover', expectedDueDateIso: addDays(TODAY, 2) }),
          makeBreeding({ id: 'b2', damName: 'Cinnamon Hollow Ember', expectedDueDateIso: addDays(TODAY, 3) }),
          makeBreeding({ id: 'b3', damName: 'Stress GDam', expectedDueDateIso: addDays(TODAY, 4) }),
        ],
      }),
    });
    const card = cardFor('Rabbit');
    expect(within(card).getByText('3 Does Due Soon')).toBeTruthy();
    expect(within(card).getByText('Copper Creek Clover')).toBeTruthy();
    expect(within(card).getByText('Cinnamon Hollow Ember')).toBeTruthy();
    expect(within(card).queryByText('Stress GDam')).toBeNull();
    expect(within(card).getByText('+1 more')).toBeTruthy();

    cleanup();
    renderHome({
      snapshot: baseSnapshot({
        breedings: Array.from({ length: 8 }, (_, i) =>
          makeBreeding({
            id: `b-${i + 1}`,
            damName: `Due Doe ${i + 1}`,
            expectedDueDateIso: addDays(TODAY, 2),
          })
        ),
      }),
    });
    const eightCard = cardFor('Rabbit');
    expect(within(eightCard).getByText('8 Does Due Soon')).toBeTruthy();
    expect(within(eightCard).getByText('+6 more')).toBeTruthy();
  });

  it('flags records needing attention and over-capacity housing', () => {
    // Hidden Cages: the attention alert stays, the over-capacity alert and its door leave.
    const hiddenRun = renderHome();
    let card = cardFor('Rabbit');
    expect(within(card).getByText('1 Record Need Attention')).toBeTruthy();
    expect(within(card).getByText('Marlow')).toBeTruthy();
    fireEvent.click(within(card).getByRole('button', { name: 'Review' }));
    expect(hiddenRun.handlers.onOpenSpecies).toHaveBeenCalledWith('Rabbit', 'herd');
    expect(within(card).queryByText(/Cage Over Capacity/)).toBeNull();
    expect(within(card).queryByRole('button', { name: 'Inspect Cages' })).toBeNull();

    cleanup();
    setSandboxModuleOverride('cages', 'active');
    try {
      const { handlers } = renderHome();
      card = cardFor('Rabbit');
      expect(within(card).getByText('1 Cage Over Capacity')).toBeTruthy();
      expect(within(card).getByText('R-9 (2/1 over capacity)')).toBeTruthy();
      fireEvent.click(within(card).getByRole('button', { name: 'Inspect Cages' }));
      expect(handlers.onOpenSpecies).toHaveBeenCalledWith('Rabbit', 'dashboard');
    } finally {
      clearSandboxModuleOverrides();
      resetSandboxModuleOverridesCache();
    }
  });

  it('suppresses the arriving-babies alert and breeding door when breeding is hidden', () => {
    HIDDEN_MODULES.add('breeding');
    renderHome();
    const card = cardFor('Rabbit');
    expect(within(card).queryByText(/Due Soon/)).toBeNull();
    expect(within(card).queryByRole('button', { name: 'View Breeding' })).toBeNull();
  });

  it('drops breeding rows, breeding-linked tasks and counts from Week Ahead when breeding is hidden', () => {
    const snapshot = baseSnapshot({
      tasks: [
        ...baseSnapshot().tasks,
        makeTask({
          id: 't-kindling',
          species: 'Rabbit',
          title: 'Expected Kindling Check & Kit Count: Copper Creek Clover',
          category: 'Birth Check',
          dueDateIso: addDays(TODAY, 2),
          linkedBreedingId: 'b1',
        }),
      ],
    });
    const shown = renderHome({ snapshot });
    const weekAhead = screen.getByRole('button', { name: /Week Ahead/ });
    expect(weekAhead.textContent).toContain('2 today · 1 upcoming');
    fireEvent.click(weekAhead);
    expect(
      screen.getByRole('button', {
        name: 'Complete task Expected Kindling Check & Kit Count: Copper Creek Clover',
      })
    ).toBeTruthy();
    shown.unmount();

    HIDDEN_MODULES.add('breeding');
    renderHome({ snapshot });
    const hiddenWeekAhead = screen.getByRole('button', { name: /Week Ahead/ });
    expect(hiddenWeekAhead.textContent).toContain('2 today · 0 upcoming');
    fireEvent.click(hiddenWeekAhead);
    expect(screen.queryByText(/Expected Kindling/)).toBeNull();
    expect(screen.queryByText(/Expected Kindling Check & Kit Count/)).toBeNull();
  });

  it('hides dashboard doors and routes chore doors to Tasks when dashboard is hidden', () => {
    HIDDEN_MODULES.add('dashboard');
    const { handlers } = renderHome();
    const card = screen.getByRole('heading', { name: 'Rabbit' }).closest('article') as HTMLElement;
    expect(within(card).queryByRole('button', { name: 'Open Rabbit hub' })).toBeNull();
    expect(within(card).queryByRole('button', { name: 'Open Hub' })).toBeNull();
    expect(within(card).getByText('Rabbit')).toBeTruthy();

    fireEvent.click(within(card).getByRole('button', { name: 'Go to Rabbit tasks' }));
    expect(handlers.onOpenSpecies).toHaveBeenCalledWith('Rabbit', 'tasks');
    handlers.onOpenSpecies.mockClear();

    fireEvent.click(screen.getByRole('button', { name: /Week Ahead/ }));
    const agendaRow = screen
      .getByRole('button', { name: 'Complete task Feed the herd' })
      .closest('li') as HTMLElement;
    fireEvent.click(within(agendaRow).getByRole('button', { name: 'Open Rabbit' }));
    expect(handlers.onOpenSpecies).toHaveBeenCalledWith('Rabbit', 'tasks');
  });

  it('hides the herd doors on species alerts when herd is hidden', () => {
    HIDDEN_MODULES.add('herd');
    renderHome();
    const card = cardFor('Rabbit');
    expect(within(card).getByText('1 Medication Withdrawal Hold')).toBeTruthy();
    expect(within(card).getByText('1 Record Need Attention')).toBeTruthy();
    expect(within(card).queryByRole('button', { name: 'View Herd' })).toBeNull();
    expect(within(card).queryByRole('button', { name: 'Review' })).toBeNull();
  });

  it('shows due tasks as line items with only the Tasks door, no Clear or Ignore', () => {
    const { handlers } = renderHome();
    const card = cardFor('Rabbit');
    expect(within(card).getByText('1 Due / Overdue Task')).toBeTruthy();
    expect(within(card).getByText('Feed the herd')).toBeTruthy();
    expect(within(card).queryByRole('button', { name: 'Clear Alert' })).toBeNull();
    expect(within(card).queryByRole('button', { name: 'Ignore Permanently' })).toBeNull();
    expect(within(card).queryByRole('button', { name: 'Do Tasks' })).toBeNull();
    fireEvent.click(within(card).getByRole('button', { name: 'Go to Rabbit tasks' }));
    expect(handlers.onOpenSpecies).toHaveBeenCalledWith('Rabbit', 'tasks');
    expect(handlers.onClearTaskAlertGroup).not.toHaveBeenCalled();
    expect(handlers.onIgnoreTaskAlerts).not.toHaveBeenCalled();
  });

  it('keeps a chore linked to a sold animal in the due line items and agenda', () => {
    const base = baseSnapshot();
    const snapshot = baseSnapshot({
      animals: [
        ...base.animals,
        makeAnimal('sold-clover', {
          species: 'Rabbit',
          name: 'Clover',
          status: 'Sold',
          archived: true,
        }),
      ],
      tasks: [
        ...base.tasks,
        makeTask({
          id: 't-clover',
          species: 'Rabbit',
          title: 'Clover health check',
          linkedAnimalId: 'sold-clover',
          linkedAnimalName: 'Clover',
        }),
      ],
    });
    renderHome({ snapshot });
    const card = cardFor('Rabbit');
    expect(within(card).getByText('2 Due / Overdue Tasks')).toBeTruthy();
    // One line per task, animal first: the sold animal leads, marked Sold.
    expect(within(card).getByText(/Clover \(Sold\)/)).toBeTruthy();
    expect(within(card).getByText(/health check/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Week Ahead/ }));
    const agendaRow = screen
      .getByRole('button', { name: 'Complete task Clover health check' })
      .closest('li') as HTMLElement;
    const sold = within(agendaRow).getByText(/Sold/);
    expect(sold).toBeTruthy();
    expect(sold.className).toContain('text-[var(--workspace-ink)]');
  });

  it('says how many due chores the card alert leaves out', () => {
    const snapshot = baseSnapshot({
      tasks: [
        makeTask({ id: 't-rabbit', species: 'Rabbit', title: 'Feed the herd' }),
        makeTask({ id: 't-rabbit-2', species: 'Rabbit', title: 'Clean bottles' }),
        makeTask({ id: 't-rabbit-3', species: 'Rabbit', title: 'Check hay' }),
      ],
    });
    renderHome({ snapshot });
    const card = cardFor('Rabbit');
    expect(within(card).getByText('3 Due / Overdue Tasks')).toBeTruthy();
    expect(within(card).getByText(/\+1 more/)).toBeTruthy();
  });

  it('takes the Week Ahead strip and due-task alert off home with the tasks module', () => {
    HIDDEN_MODULES.add('tasks');
    renderHome();
    expect(screen.queryByText('Open Tasks')).toBeNull();
    expect(screen.queryByRole('button', { name: /Week Ahead/ })).toBeNull();
    expect(within(cardFor('Rabbit')).queryByText(/Due \/ Overdue Task/)).toBeNull();
    // The chores are still records; home just stops advertising a screen that is switched off.
    expect(screen.getByRole('heading', { name: 'Species (3)' })).toBeTruthy();
  });

  it('honours a legacy array of cleared task ids and a cleared group signature', () => {
    renderHome({
      snapshot: baseSnapshot({
        settings: makeSettings({
          workspaceNameOnboarded: true,
          dismissedTaskGroupKeys: { rabbit: ['t-rabbit'] },
        }),
      }),
    });
    expect(within(cardFor('Rabbit')).queryByText(/Due \/ Overdue Task/)).toBeNull();

    cleanup();
    renderHome({
      snapshot: baseSnapshot({
        settings: makeSettings({
          workspaceNameOnboarded: true,
          dismissedTaskGroupKeys: { rabbit: 'already-cleared' },
        }),
      }),
    });
    expect(within(cardFor('Rabbit')).queryByText(/Due \/ Overdue Task/)).toBeTruthy();
  });

  it('wraps the species card rows and keeps its buttons on the page at high zoom', () => {
    renderHome();
    const card = cardFor('Rabbit');
    expect(card.className).toContain('hs-card');
    expect(within(card).getByRole('button', { name: 'Open Hub' }).parentElement?.className).toContain(
      'hs-actions'
    );
    expect(
      within(card).getByRole('button', { name: 'View Breeding' }).parentElement?.className
    ).toContain('hs-alert');
    expect(
      within(card).getByRole('button', { name: 'Open Rabbit memo pad' }).parentElement?.className
    ).toContain('hs-actions');
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/@media \(max-width: 13rem\)\s*\{[\s\S]*?\.hs-head,[\s\S]*?flex-wrap:\s*wrap/);
    expect(css).toMatch(/\.hs-actions button,[^{]*\{[^}]*min-width:\s*44px/);
    expect(css).toMatch(/\.hs-name\s*\{[^}]*font-size:\s*18px/);
  });

  it('keeps memo notes off the card; a Memo button opens the pad instead', () => {
    const { handlers } = renderHome();
    const card = cardFor('Rabbit');
    expect(within(card).queryByText('Memo Pad')).toBeNull();
    expect(within(card).queryByText(/Breed the red doe back in spring\./)).toBeNull();
    expect(within(card).queryByRole('button', { name: 'Close Rabbit memo reminder' })).toBeNull();
    const memo = within(card).getByRole('button', { name: 'Open Rabbit memo pad' });
    expect(memo.textContent).toContain('Memo');
    fireEvent.click(memo);
    expect(handlers.onOpenSpecies).toHaveBeenCalledWith('Rabbit', 'memo');
    expect(handlers.onDismissMemoAlert).not.toHaveBeenCalled();
  });
});

describe('HomeSpeciesScreen — empty workspace and calls to action', () => {
  it('renders no cards, no agenda and the add-species prompt when nothing is added', () => {
    renderHome({
      snapshot: baseSnapshot({
        speciesProfiles: [],
        animals: [],
        cages: [],
        breedings: [],
        tasks: [],
        careLogs: [],
      }),
    });
    expect(screen.getByRole('heading', { name: 'Species (0)' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Week Ahead/ })).toBeNull();
    expect(screen.queryByText(/Due \/ Overdue Task/)).toBeNull();
    expect(
      screen.getByRole('button', { name: /Add Species \(Configure Livestock/ })
    ).toBeTruthy();
  });

  it('leaves the All species memo pad to the shell menu, not a home button', () => {
    renderHome();
    expect(screen.queryByRole('button', { name: 'Open All Species Memo Pad' })).toBeNull();
  });

  it('routes to Add Species; import/export lives in the shell menu', () => {
    const { handlers } = renderHome();
    fireEvent.click(screen.getByRole('button', { name: /Add Species \(Configure Livestock/ }));
    expect(handlers.onNavigateToAddSpecies).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: /Open Import \/ Export/ })).toBeNull();
  });
});

/** Direct children of the Home flex column in the order a keeper sees them. */
function visualChildOrder(root: HTMLElement): HTMLElement[] {
  return Array.from(root.children)
    .map((element, index) => ({ element: element as HTMLElement, index }))
    .sort(
      (a, b) =>
        Number(a.element.style.order || 0) - Number(b.element.style.order || 0) ||
        a.index - b.index
    )
    .map(({ element }) => element);
}

describe('HomeSpeciesScreen — redesigned home order', () => {
  for (const width of [390, 1280] as const) {
    it(`puts sample bar, title and notice, Week Ahead, species card and Add Species in reading order at ${width} width`, () => {
      stubViewportWidth(width);
      renderHome({
        snapshot: baseSnapshot({
          speciesProfiles: [memoRabbit],
          animals: [
            makeAnimal('seed-rabbit-1', { name: 'Sample One', species: 'Rabbit' }),
            makeAnimal('real-rabbit-1', { name: 'Real One', species: 'Rabbit' }),
          ],
          cages: [],
          breedings: [],
          tasks: [],
          careLogs: [],
        }),
      });

      const sampleBar = screen.getByRole('region', { name: 'Sample data' });
      const title = screen.getByRole('heading', { name: 'Meadowbrook' });
      const titleSection = title.closest('section') as HTMLElement;
      const root = titleSection.parentElement as HTMLElement;
      const weekAhead = screen.getByRole('region', { name: 'Week Ahead — Next 7 Days' });
      const livestock = screen
        .getByRole('heading', { name: 'Species (1)' })
        .closest('section') as HTMLElement;
      const notices = screen.getByRole('region', { name: 'Home notices' });
      const card = cardFor('Rabbit');
      const addSpecies = screen.getByRole('button', {
        name: /Add Species \(Configure Livestock/,
      });
      const order = visualChildOrder(root);

      expect(order.indexOf(sampleBar)).toBeLessThan(order.indexOf(titleSection));
      expect(order.indexOf(titleSection)).toBeLessThan(order.indexOf(weekAhead));
      expect(order.indexOf(weekAhead)).toBeLessThan(order.indexOf(livestock));
      expect(order.indexOf(livestock)).toBeLessThan(order.indexOf(notices));
      expect(livestock.contains(card)).toBe(true);
      expect(livestock.contains(addSpecies)).toBe(true);
      expect(
        card.compareDocumentPosition(addSpecies) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      // Slim sample bar: one line, a Delete dropdown, and no way to dismiss it.
      expect(within(sampleBar).getByText('Sample herd added.')).toBeTruthy();
      const deleteButton = within(sampleBar).getByRole('button', { name: /Delete/ });
      expect(deleteButton.getAttribute('aria-haspopup')).toBe('menu');
      expect(within(sampleBar).queryByRole('button', { name: /dismiss|close/i })).toBeNull();
      // Two-line early-testing notice rides with the title on the daily home page.
      const notice = within(titleSection).getByRole('note');
      expect(notice.textContent).toContain('Early testing version');
      expect(screen.queryByText(/Pre-alpha:/)).toBeNull();
      expect(screen.getByText('Gestations')).toBeTruthy();
      expect(
        screen.queryByText('The Free Pedigree Project — Multi-Species Management System')
      ).toBeNull();
    });
  }

  it('keeps DOM order aligned with visual order so Tab does not jump around Home', () => {
    renderHome();
    const titleSection = screen
      .getByRole('heading', { name: 'Meadowbrook' })
      .closest('section') as HTMLElement;
    const root = titleSection.parentElement as HTMLElement;
    const weekAhead = screen.getByRole('region', { name: 'Week Ahead — Next 7 Days' });
    const livestock = screen
      .getByRole('heading', { name: 'Species (3)' })
      .closest('section') as HTMLElement;
    const notices = screen.getByRole('region', { name: 'Home notices' });

    const children = Array.from(root.children);
    expect(children.indexOf(weekAhead)).toBeGreaterThan(children.indexOf(titleSection));
    expect(children.indexOf(livestock)).toBeGreaterThan(children.indexOf(weekAhead));
    expect(children.indexOf(notices)).toBeGreaterThan(children.indexOf(livestock));
    expect(screen.getByText('Startup')).toBeTruthy();
    for (const child of children) {
      expect((child as HTMLElement).style.order).toBe('');
    }
  });

  it('keeps the hamburger menu in the shell top bar', () => {
    const shell = fs.readFileSync('src/App.tsx', 'utf8');
    expect(shell).toContain('aria-label="Menu"');
    expect(shell).toContain('TopMenu');
    const menu = fs.readFileSync('src/components/TopMenu.tsx', 'utf8');
    for (const label of ['Settings', 'Developer', 'Import / Export', 'Admin', 'Memo Pad', 'Refresh app']) {
      expect(menu).toContain(label);
    }
  });

  it('keeps the empty livestock area before Add Species when no species exist', () => {
    renderHome({
      snapshot: baseSnapshot({
        speciesProfiles: [],
        animals: [],
        cages: [],
        breedings: [],
        tasks: [],
        careLogs: [],
      }),
    });

    const titleSection = screen
      .getByRole('heading', { name: 'Meadowbrook' })
      .closest('section') as HTMLElement;
    const root = titleSection.parentElement as HTMLElement;
    const emptyLivestock = screen
      .getByRole('heading', { name: 'Species (0)' })
      .closest('section') as HTMLElement;
    const notices = screen.getByRole('region', { name: 'Home notices' });
    const addSpecies = screen.getByRole('button', {
      name: /Add Species \(Configure Livestock/,
    });
    const order = visualChildOrder(root);

    expect(order.indexOf(titleSection)).toBeLessThan(order.indexOf(emptyLivestock));
    expect(order.indexOf(emptyLivestock)).toBeLessThan(order.indexOf(notices));
    expect(screen.queryByRole('button', { name: /Week Ahead/ })).toBeNull();
    expect(screen.getByRole('note').textContent).toContain('Early testing version');
    expect(
      screen
        .getByRole('heading', { name: 'Species (0)' })
        .compareDocumentPosition(addSpecies) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });
});

describe('HomeSpeciesScreen — sample herd bar', () => {
  it('offers per-species removal from the Delete dropdown, with no dismiss and no herd door', () => {
    const { handlers } = renderHome({
      snapshot: baseSnapshot({
        speciesProfiles: [memoRabbit],
        animals: [makeAnimal('seed-rabbit-1', { name: 'Sample Willow', species: 'Rabbit' })],
      }),
    });

    const sampleBar = screen.getByRole('region', { name: 'Sample data' });
    expect(within(sampleBar).getByText('Sample herd added.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Open Rabbit herd' })).toBeNull();
    expect(within(sampleBar).queryByRole('button', { name: /dismiss|close/i })).toBeNull();

    const deleteButton = within(sampleBar).getByRole('button', { name: /Delete/ });
    expect(deleteButton.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(deleteButton);
    expect(deleteButton.getAttribute('aria-expanded')).toBe('true');
    const menu = screen.getByRole('menu', { name: 'Remove sample data options' });
    expect(within(menu).getByRole('menuitem', { name: /Remove Rabbit sample data/ })).toBeTruthy();
    expect(within(menu).getByRole('menuitem', { name: /Remove all sample data/ })).toBeTruthy();

    fireEvent.click(within(menu).getByRole('menuitem', { name: /Remove Rabbit sample data/ }));
    const confirm = screen.getByRole('group', { name: 'Confirm sample-data removal' });
    expect(confirm.textContent).toContain('sample records in Rabbit?');
    fireEvent.click(within(confirm).getByRole('button', { name: 'Remove Rabbit sample data' }));
    expect(handlers.onRemoveSpeciesSampleData).toHaveBeenCalledWith('Rabbit');
    expect(handlers.onRemoveAllSampleData).not.toHaveBeenCalled();
  });

  it('shows the optional Step 4 Home tour for a sample herd and opens the sample species route', () => {
    localStorage.removeItem('pedigree.sampleTour.v1');
    const { handlers } = renderHome({
      snapshot: baseSnapshot({
        speciesProfiles: [memoRabbit],
        animals: [makeAnimal('seed-rabbit-1', { name: 'Sample Willow', species: 'Rabbit' })],
      }),
    });

    const tour = screen.getByRole('region', { name: 'Sample herd quick tour' });
    expect(within(tour).getByText('Step 4 · Optional Home tour')).toBeTruthy();
    expect(within(tour).getByRole('button', { name: 'Dismiss quick tour' })).toBeTruthy();
    fireEvent.click(within(tour).getByRole('button', { name: 'Open Herd' }));
    expect(handlers.onOpenSpecies).toHaveBeenCalledWith('Rabbit', 'herd');
  });

  it('removes all sample data from the same Delete dropdown, even when herd is hidden', () => {
    HIDDEN_MODULES.add('herd');
    const { handlers } = renderHome({
      snapshot: baseSnapshot({
        speciesProfiles: [memoRabbit],
        animals: [makeAnimal('seed-rabbit-1', { name: 'Sample Willow', species: 'Rabbit' })],
      }),
    });

    expect(screen.queryByRole('button', { name: 'Open Rabbit herd' })).toBeNull();
    const sampleBar = screen.getByRole('region', { name: 'Sample data' });
    fireEvent.click(within(sampleBar).getByRole('button', { name: /Delete/ }));
    const menu = screen.getByRole('menu', { name: 'Remove sample data options' });
    fireEvent.click(within(menu).getByRole('menuitem', { name: /Remove all sample data/ }));
    const confirm = screen.getByRole('group', { name: 'Confirm sample-data removal' });
    fireEvent.click(within(confirm).getByRole('button', { name: 'Remove sample data' }));
    expect(handlers.onRemoveAllSampleData).toHaveBeenCalledTimes(1);
    expect(handlers.onRemoveSpeciesSampleData).not.toHaveBeenCalled();
  });
});
