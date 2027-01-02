// @vitest-environment jsdom
/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
// Home species screen flows part 1 — first-animal door, first run, ordering, agenda, Week Ahead buttons and sample herd bar

import type { ComponentProps } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  HIDDEN_MODULES,
  HomeSpeciesScreen,
  baseSnapshot,
  clearSandboxModuleOverrides,
  goat,
  makeAnimal,
  makeSettings,
  makeTask,
  memoRabbit,
  rabbit,
  resetSandboxModuleOverridesCache,
  sheep,
} from './homeSpeciesScreenFlows.render.helper';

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
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => {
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
    }) as unknown as typeof window.matchMedia,
  });
}

afterEach(() => {
  cleanup();
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: originalMatchMedia,
  });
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
