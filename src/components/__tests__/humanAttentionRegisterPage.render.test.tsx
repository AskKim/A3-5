// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The register page is a tick list, so the suite checks the three things a tick list must do:
 * every section is on the page, a tick survives a remount, and clearing puts every row back. The
 * tier field is data, so the suite also proves it renders. The freshness of the rows themselves is
 * `verify:human-register`'s job, not this suite's.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HumanAttentionRegisterPage } from '../HumanAttentionRegisterPage';
import {
  HUMAN_REGISTER_HARD_ITEM_IDS,
  HUMAN_REGISTER_ITEMS,
  HUMAN_REGISTER_SECTIONS,
} from '../../domain/humanAttentionRegister';

const TICKS_STORAGE_KEY = 'pedigree.humanAttentionRegister.ticks.v1';

const REPORTS_ECONOMICS_DECISION_ROWS = [
  {
    id: 'decision-reports-catalogue-hidden-modules',
    title: 'Decide whether Reports filters the catalogue by hidden modules',
    summary:
      'On the Reports catalogue at 390 and 1280, with `economics`, `crm`, `youth-4h-books`, `youth-ffa-books` and `calendar` hidden, the catalogue still counts and lists Economics & P&L, Meat & Pelt Yield, 4-H / FFA Youth Project Books, Buyer Waitlist, Reservations and the Calendar entries. The hidden youth report opens and says only “No rabbit records matched this report.”, and the Male Report card still says it includes show summaries while show columns are hidden.',
    action:
      'Decide whether Reports filters the 28-report catalogue by module switches or keeps it whole, and reword report descriptions that name hidden data such as the Male Report show summaries.',
    doneWhen:
      'The Reports catalogue and its descriptions agree with the module switches, and the findings page records the policy.',
  },
  {
    id: 'decision-reports-ledger-project-book-field',
    title: 'Decide whether the ledger modal still offers a hidden 4-H / FFA project-book field',
    summary:
      'On Economics → Add Expense / Income at 390, with both youth modules off the ledger entry modal still shows “Link 4-H / FFA Project Book (optional)” with only None in the select. It also lists every saved project book without filtering by `youth-4h-books` or `youth-ffa-books`, so a book from a hidden organization would still be offered.',
    action:
      'Decide whether the modal hides the project-book field when both youth modules are off, and whether its options are filtered by the active youth organization.',
    doneWhen:
      'The ledger entry modal shows only the active youth organizations’ books, or hides the field when neither youth module is on.',
  },
  {
    id: 'decision-reports-mileage-export-error-presentation',
    title: 'Decide how a failed Mileage tax export tells the keeper',
    summary:
      'On Economics → Mileage & Tax Log at 390, a failed Export Tax CSV raises the global “Background Task Did Not Finish / Error: … — Open Diagnostics” alert instead of an inline action notice like the ledger and processing exports. `MileageTaxPanel.tsx` does not wrap `downloadMileageTaxCsv` in a local error handler.',
    action:
      'Decide whether the failed export uses the screen’s inline action notice or the diagnostics alert is the documented behavior, and choose the failure copy.',
    doneWhen:
      'A failed Mileage CSV export either shows an inline action notice in wording you chose or the findings page records that the diagnostics alert is accepted.',
  },
  {
    id: 'decision-reports-processed-harvest-scheduled-date',
    title: 'Decide how a processed harvest shows its Scheduled date',
    summary:
      'On Economics → Meat & Pelt Yields at 390 and 1280, the Holiday fryer batch saved as Processed with Harvested Dec 12, 2026 also shows Scheduled: Dec 15, 2026 because the scheduled date defaults to today. The harvest data is stored, but the extra line reads like a future appointment.',
    action:
      'Decide whether a processed harvest hides the Scheduled line or the scheduled date default is required or blanked.',
    doneWhen:
      'A processed harvest row no longer shows a later Scheduled date, or the findings page records the chosen data rule.',
  },
  {
    id: 'decision-reports-hub-card-hidden-module-naming',
    title: 'Decide whether the Rabbit hub card names 4-H while the youth modules are hidden',
    summary:
      'On the Rabbit hub at 390 and 1280, the Economics card still reads “Economics & 4-H Ledger” and counts “0 4-H” while the youth modules are hidden (observed as “Economics & 4-H Ledger · 4 ledger · 1 yield · 0 4-H”).',
    action:
      'Decide whether the hub card’s 4-H word and count are gated on `youth-4h-books` and `youth-ffa-books`.',
    doneWhen: 'The Rabbit hub card names or counts 4-H only when a youth module is on.',
  },
  {
    id: 'decision-reports-empty-copy',
    title: 'Decide the empty sentence Reports shows for each report',
    summary:
      'On Reports → Roster with no animals at 390 and 1280, and on a hidden-module Youth report, the screen says “No rabbit records matched this report.” even when the empty cause is no animals, no data of that report type, or a module that is not enabled.',
    action:
      'Decide whether each report gets its own empty copy or module-aware empty copy instead of the generic sentence.',
    doneWhen:
      'Empty Reports say why they are empty in wording you chose, or the findings page records that the generic sentence is accepted.',
  },
  {
    id: 'decision-reports-projects-tab-youth-wording',
    title: 'Decide the ProjectsTab words when only one youth organization is on',
    summary:
      'On Economics → Projects, with only one youth organization on, ProjectsTab names both organizations in its empty heading (“No 4-H or FFA Project Record Books Yet”) and its button (“New 4-H / FFA Book”).',
    action:
      'Decide whether the empty heading and the button name only the active youth organization.',
    doneWhen:
      'The ProjectsTab heading and button name only the youth organization whose switch is on.',
  },
] as const;

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(cleanup);

function renderPage() {
  const props = { onBackToAdmin: vi.fn() };
  render(<HumanAttentionRegisterPage {...props} />);
  return props;
}

describe('HumanAttentionRegisterPage', () => {
  it('renders the title, every section and the two tiers', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: /Human attention/i })).toBeTruthy();
    // Sections live in the register, so a section that is added or retired (its plan closed) moves
    // this assertion with it instead of leaving a hard-coded title that only the data knows is gone.
    for (const section of HUMAN_REGISTER_SECTIONS) {
      expect(screen.getByRole('heading', { level: 2, name: section.title })).toBeTruthy();
    }
    expect(
      screen.getByRole('heading', { level: 2, name: /Hard and soft rows/i })
    ).toBeTruthy();
    expect(screen.getAllByText(/^hard$/).length).toBeGreaterThanOrEqual(
      HUMAN_REGISTER_HARD_ITEM_IDS.length
    );
  });

  it('shows only open rows, with no sign-off badge', () => {
    renderPage();

    // The register is open-only: a finished row is deleted, so no row can read as signed off.
    expect(screen.queryAllByText(/signed off/i).length).toBe(0);
    expect(screen.getByText(/Press the release workflow/i)).toBeTruthy();
  });

  it('tracks a tick across a remount and keeps it in local storage', () => {
    renderPage();

    const row = screen.getByRole('checkbox', { name: /Exercise the \d+ module surfaces/i });
    expect((row as HTMLInputElement).checked).toBe(false);

    fireEvent.click(row);
    expect((row as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText(/[012] of \d+ owner rows ticked on this device/i)).toBeTruthy();
    expect(window.localStorage.getItem(TICKS_STORAGE_KEY)).toContain('release-human-testing');

    cleanup();
    renderPage();
    const restored = screen.getByRole('checkbox', { name: /Exercise the \d+ module surfaces/i });
    expect((restored as HTMLInputElement).checked).toBe(true);
  });

  it('clears every tick and returns to the untouched list', () => {
    renderPage();

    fireEvent.click(screen.getByRole('checkbox', { name: /Exercise the \d+ module surfaces/i }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Add the four Android signing secrets/i }));
    expect(screen.getByText(/[012] of \d+ owner rows ticked on this device/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Clear ticks/i }));
    expect(screen.getByText(/[012] of \d+ owner rows ticked on this device/i)).toBeTruthy();
    expect(
      (screen.getByRole('checkbox', {
        name: /Exercise the \d+ module surfaces/i,
      }) as HTMLInputElement).checked
    ).toBe(false);
  });

  it('HumanAttentionRegisterPage returns to Admin from the back button', () => {
    const props = renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Back to Admin/i }));
    expect(props.onBackToAdmin).toHaveBeenCalledTimes(1);
  });

  it('names each Reports and Economics decision row and its wording', () => {
    for (const expected of REPORTS_ECONOMICS_DECISION_ROWS) {
      const row = HUMAN_REGISTER_ITEMS.find((item) => item.id === expected.id);
      expect(row, expected.id).toBeTruthy();
      expect(row?.title).toBe(expected.title);
      expect(row?.summary).toBe(expected.summary);
      expect(row?.action).toBe(expected.action);
      expect(row?.doneWhen).toBe(expected.doneWhen);
      expect(row?.tier).toBe('soft');
      expect(row?.note).toBe('Raised by the 2026-12-15 Reports and Economics keeper walk.');
      expect(row?.evidence.length).toBeGreaterThan(0);
    }
  });

  it('names the seven 2026-12-22 walk decision rows with their evidence', () => {
    const rows = [
      { id: 'decision-tasks-breeding-hidden', note: 'Raised by the 2026-12-22 Tasks screen keeper walk (WALK-TASKS-1).' },
      { id: 'decision-tasks-desktop-control-size', note: 'Raised by the 2026-12-22 Tasks screen keeper walk (WALK-TASKS-1).' },
      { id: 'decision-tasks-open-filter-empty-copy', note: 'Raised by the 2026-12-22 Tasks screen keeper walk (WALK-TASKS-1).' },
      { id: 'decision-tasks-delete-notice', note: 'Raised by the 2026-12-22 Tasks screen keeper walk (WALK-TASKS-1).' },
      { id: 'decision-animal-empty-parent-wording', note: 'Raised by the 2026-12-22 animal page keeper walk (WALK-ANIMAL-1).' },
      { id: 'decision-animal-no-copy-banner', note: 'Raised by the 2026-12-22 animal page keeper walk (WALK-ANIMAL-1).' },
      { id: 'decision-animal-h1-heading', note: 'Raised by the 2026-12-22 animal page keeper walk (WALK-ANIMAL-1).' },
    ];
    for (const expected of rows) {
      const row = HUMAN_REGISTER_ITEMS.find((item) => item.id === expected.id);
      expect(row, expected.id).toBeTruthy();
      expect(row?.title.length).toBeGreaterThan(0);
      expect(row?.summary.length).toBeGreaterThan(0);
      expect(row?.action.length).toBeGreaterThan(0);
      expect(row?.doneWhen.length).toBeGreaterThan(0);
      expect(row?.tier).toBe('soft');
      expect(row?.note).toBe(expected.note);
      expect(row?.evidence.length).toBeGreaterThan(0);
    }
  });

  it('names the four WALK-DASHBOARD-1 decision rows with their evidence', () => {
    const ids = [
      'decision-dashboard-kindlings-active-count',
      'decision-dashboard-task-filter-remember',
      'decision-dashboard-hide-strip-restore',
      'decision-dashboard-pedigree-calendar-doors',
    ];
    for (const id of ids) {
      const row = HUMAN_REGISTER_ITEMS.find((item) => item.id === id);
      expect(row, id).toBeTruthy();
      expect(row?.title.length).toBeGreaterThan(0);
      expect(row?.summary.length).toBeGreaterThan(0);
      expect(row?.action.length).toBeGreaterThan(0);
      expect(row?.doneWhen.length).toBeGreaterThan(0);
      expect(row?.tier).toBe('soft');
      expect(row?.note).toBe(
        'Raised by the 2026-12-22 Dashboard hub keeper walk (WALK-DASHBOARD-1).'
      );
      expect(row?.evidence.length).toBeGreaterThan(0);
    }
  });
});
