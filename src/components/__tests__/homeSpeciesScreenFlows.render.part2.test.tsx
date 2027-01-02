// @vitest-environment jsdom
/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
// Home species screen flows part 2 — card alerts, empty workspace and redesigned home order

import type { ComponentProps } from 'react';
import fs from 'node:fs';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  HIDDEN_MODULES,
  HomeSpeciesScreen,
  TODAY,
  addDays,
  baseSnapshot,
  clearSandboxModuleOverrides,
  makeAnimal,
  makeBreeding,
  makeSettings,
  makeTask,
  memoRabbit,
  rabbit,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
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
      expect(order.indexOf(titleSection)).toBeLessThan(order.indexOf(notices));
      expect(order.indexOf(notices)).toBeLessThan(order.indexOf(weekAhead));
      expect(order.indexOf(weekAhead)).toBeLessThan(order.indexOf(livestock));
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
    expect(children.indexOf(notices)).toBeGreaterThan(children.indexOf(titleSection));
    expect(children.indexOf(weekAhead)).toBeGreaterThan(children.indexOf(notices));
    expect(children.indexOf(livestock)).toBeGreaterThan(children.indexOf(weekAhead));
    expect(screen.getByText('Startup')).toBeTruthy();
    for (const child of children) {
      expect((child as HTMLElement).style.order).toBe('');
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

    expect(order.indexOf(titleSection)).toBeLessThan(order.indexOf(notices));
    expect(order.indexOf(notices)).toBeLessThan(order.indexOf(emptyLivestock));
    expect(screen.queryByRole('button', { name: /Week Ahead/ })).toBeNull();
    expect(screen.getByRole('note').textContent).toContain('Early testing version');
    expect(
      screen
        .getByRole('heading', { name: 'Species (0)' })
        .compareDocumentPosition(addSpecies) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });
});
