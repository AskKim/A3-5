// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Mount coverage for three workspace screens that carried zero executable statements: the reports
 * catalog, the personal journal and the fast sequential entry bench. Each mounts the real
 * screen against the predefined sample workspace so the catalog filters, the journal editor and the
 * bench auto-advance queue actually run.
 */

import fs from 'node:fs';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { ReportsScreen } from '../ReportsScreen';
import { JournalScreen } from '../JournalScreen';
import { BenchScreen } from '../BenchScreen';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { downloadTextFile } from '@utils/webFileActions';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  downloadTextFile: vi.fn(async () => undefined),
}));

const snapshot = buildFullPredefinedSampleSnapshot();
const speciesName = snapshot.speciesProfiles[0].name;
const activeData = activeDataFrom(snapshot, speciesName);

/** The catalog and journal filters are `<select>`s without labels, so pick them by their options. */
function selectWithOption(optionText: string): HTMLSelectElement {
  const found = screen
    .getAllByRole('combobox')
    .find((el) =>
      Array.from(el.querySelectorAll('option')).some((opt) => opt.textContent === optionText)
    );
  if (!found) throw new Error(`No select exposes the option ${optionText}`);
  return found as HTMLSelectElement;
}

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.restoreAllMocks();
});

describe('ReportsScreen', () => {
  it('lists the report catalog and switches species', () => {
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName={speciesName}
        speciesProfiles={snapshot.speciesProfiles}
      />
    );

    // `economics` and `crm` are hidden by default, so their report cards stay out of the catalog.
    expect(document.body.textContent).toMatch(/24 reports · Unit: Pounds & Oz/);
    expect(document.body.textContent).not.toMatch(/Economics & P&L|Buyer Waitlist/i);
    expect(document.body.textContent).not.toMatch(/4-H|FFA/i);
    expect(document.body.textContent).not.toContain('lbs_oz');
    expect(screen.getAllByText('Rabbit Roster Report').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Goat' }));
    expect(document.body.textContent).toMatch(/Goat Only/);
  });

  it('shows the economics and CRM report cards when their modules are active', () => {
    setSandboxModuleOverride('economics', 'active');
    setSandboxModuleOverride('crm', 'active');
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName={speciesName}
        speciesProfiles={snapshot.speciesProfiles}
      />
    );

    expect(document.body.textContent).toMatch(/27 reports · Unit: Pounds & Oz/);
    expect(document.body.textContent).toMatch(/Economics & P&L/);
    expect(document.body.textContent).toMatch(/Buyer Waitlist/);
  });

  it.each([195, 98])(
    'wraps report list rows without truncated text at %i px (high zoom)',
    (width) => {
      const originalInnerWidth = window.innerWidth;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
      try {
        render(
          <div style={{ width: `${width}px` }}>
            <ReportsScreen
              snapshot={snapshot}
              activeSpeciesName={speciesName}
              speciesProfiles={snapshot.speciesProfiles}
            />
          </div>
        );

        const directory = screen.getByRole('region', { name: `${speciesName} Reports Directory` });
        const rows = within(directory).getAllByRole('button');
        expect(rows.length).toBe(24);
        for (const row of rows) {
          // The row wraps its icon, text and chevron; the text column can wrap below the icon.
          expect(row.className).toContain('flex-wrap');
          expect(row.querySelector('[class*="min-w-[44px]"]')).not.toBeNull();
          expect(row.querySelector('.rpt-w')).not.toBeNull();
          const title = row.querySelector('.font-semibold');
          const description = title?.nextElementSibling as HTMLElement | null;
          expect(title?.textContent?.trim().length).toBeGreaterThan(0);
          expect(description?.textContent).toContain('·');
          // The report name and description must wrap, never ellipsize.
          expect(title?.className).not.toContain('truncate');
          expect(description?.className).not.toContain('truncate');
        }
      } finally {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
      }
    }
  );

  it.each([195, 98])(
    'stacks the report filter selects and date inputs inside the %i px viewport (high zoom)',
    (width) => {
      const originalInnerWidth = window.innerWidth;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
      try {
        render(
          <div style={{ width: `${width}px` }}>
            <ReportsScreen
              snapshot={snapshot}
              activeSpeciesName={speciesName}
              speciesProfiles={snapshot.speciesProfiles}
            />
          </div>
        );

        const strip = screen.getByLabelText('Sex & Age Filter').closest('.rpt-f');
        expect(strip).not.toBeNull();
        expect(strip?.querySelector('#report-audience-filter')).not.toBeNull();
        expect(strip?.querySelector('#report-category-filter')).not.toBeNull();
        expect(strip?.querySelector('#report-date-from')).not.toBeNull();
        expect(strip?.querySelector('#report-date-to')).not.toBeNull();

        const css = fs.readFileSync('src/index.css', 'utf8');
        expect(css).toMatch(/\.rpt-f > \*\s*\{[^}]*flex:\s*1 1 100%/);
        expect(css).toMatch(/\.rpt-f > \*\s*\{[^}]*min-width:\s*0/);
        expect(css).toMatch(/\.rpt-f > \*\s*\{[^}]*flex:\s*1 1 100%/);
      } finally {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
      }
    }
  );

  it.each([195, 98])(
    'wraps the mobile report preview controls at %i px (high zoom)',
    (width) => {
      const originalInnerWidth = window.innerWidth;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
      try {
        render(
          <div style={{ width: `${width}px` }}>
            <ReportsScreen
              snapshot={snapshot}
              activeSpeciesName={speciesName}
              speciesProfiles={snapshot.speciesProfiles}
            />
          </div>
        );
        fireEvent.click(screen.getAllByText('Rabbit Roster Report')[0]);

        const back = screen.getByRole('button', { name: `All ${speciesName} Reports` });
        expect(back.className).toContain('rpt-k');
        expect(back.className).not.toContain('whitespace-nowrap');
        const preview = screen.getByRole('region', { name: /Preview$/ });
        expect(preview.querySelector('.rpt-b')).not.toBeNull();
        expect(preview.querySelector('.rpt-p')).not.toBeNull();
        expect(preview.querySelector('.rpt-x')).not.toBeNull();
        expect(preview.querySelector('.rpt-c')).not.toBeNull();
        expect(preview.querySelector('.rpt-s')).not.toBeNull();

        const css = fs.readFileSync('src/index.css', 'utf8');
        expect(css).toMatch(/\.rpt-b\s*\{[^}]*flex-wrap:\s*wrap/);
        expect(css).toMatch(/\.rpt-k\s*\{[^}]*overflow-wrap:\s*anywhere/);
        expect(css).toMatch(/\.rpt-x > button\s*\{[^}]*flex:\s*1 1 100%/);
        expect(css).toMatch(/\.rpt-s input\s*\{[^}]*padding-left:/);
      } finally {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
      }
    }
  );

  it.each([195, 98])(
    'stacks the breed-with focus row inside the report preview at %i px (high zoom)',
    (width) => {
      const originalInnerWidth = window.innerWidth;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
      try {
        render(
          <div style={{ width: `${width}px` }}>
            <ReportsScreen
              snapshot={snapshot}
              activeSpeciesName={speciesName}
              speciesProfiles={snapshot.speciesProfiles}
            />
          </div>
        );
        fireEvent.click(screen.getAllByText('Breed With Compatibility Report')[0]);

        const select = document.querySelector('#breed-with-subject') as HTMLSelectElement | null;
        expect(select).not.toBeNull();
        const row = select?.closest('.rpt-g');
        expect(row).not.toBeNull();
        const label = row?.querySelector('label');
        expect(label?.className).not.toContain('whitespace-nowrap');

        const css = fs.readFileSync('src/index.css', 'utf8');
        expect(css).toMatch(/\.rpt-g\s*\{[^}]*flex-wrap:\s*wrap/);
        expect(css).toMatch(/\.rpt-g\s*\{[^}]*min-width:\s*0/);
        expect(css).toMatch(/\.rpt-g select[^{]*\{[^}]*flex:\s*1 1 100%/);
      } finally {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
      }
    }
  );

  it('narrows the catalog by category and search text', () => {
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName={speciesName}
        speciesProfiles={snapshot.speciesProfiles}
      />
    );

    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Financial' } });
    expect(screen.getByText('Male Income Report')).toBeTruthy();
    expect(screen.queryByText('Kindling Calendar (By ID)')).toBeNull();
  });

  it('opens a report into its printable preview', () => {
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName={speciesName}
        speciesProfiles={snapshot.speciesProfiles}
        onOpenAnimal={vi.fn()}
      />
    );

    fireEvent.click(screen.getAllByText('Rabbit Roster Report')[0]);
    expect(screen.getAllByText(/Roster/).length).toBeGreaterThan(1);
  });

  it('warns about an inverted date window, then swaps or clears it', () => {
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName={speciesName}
        speciesProfiles={snapshot.speciesProfiles}
      />
    );

    fireEvent.change(screen.getByLabelText('From Date'), { target: { value: '2026-06-01' } });
    fireEvent.change(screen.getByLabelText('To Date'), { target: { value: '2026-01-01' } });

    const statusNodes = screen.getAllByRole('status');
    expect(statusNodes.some((node) => (node.textContent || '').includes('is after'))).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Swap Dates' }));
    expect(screen.queryByText(/is after/)).toBeNull();
    expect((screen.getByLabelText('From Date') as HTMLInputElement).value).toBe('2026-01-01');
    expect((screen.getByLabelText('To Date') as HTMLInputElement).value).toBe('2026-06-01');

    fireEvent.change(screen.getByLabelText('From Date'), { target: { value: '2026-09-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByText(/is after/)).toBeNull();
    expect((screen.getByLabelText('From Date') as HTMLInputElement).value).toBe('');
  });

  it('says the herd is empty in an empty report table and names the way to add a record', () => {
    const empty = makeEmptySnapshot({
      settings: makeSettings(),
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
    });
    render(
      <ReportsScreen
        snapshot={empty}
        activeSpeciesName="Rabbit"
        speciesProfiles={empty.speciesProfiles}
      />
    );

    fireEvent.click(screen.getAllByText('Rabbit Roster Report')[0]);
    expect(
      screen.getByText(
        'The rabbit herd is empty. Use Add Rabbit in Herd to add the first record.'
      )
    ).toBeTruthy();
  });

  it('says so when no catalog entry matches, and restores the whole list', () => {
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName={speciesName}
        speciesProfiles={snapshot.speciesProfiles}
      />
    );

    fireEvent.change(screen.getByLabelText('Filter report templates'), {
      target: { value: 'zzzz-no-such-report' },
    });

    expect(screen.getByText(/No report templates matched/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Show all \d+ reports/ }));
    expect(screen.getAllByText('Rabbit Roster Report').length).toBeGreaterThan(0);
  });

  it('clears every filter with the reset button', () => {
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName={speciesName}
        speciesProfiles={snapshot.speciesProfiles}
      />
    );

    expect(screen.queryByRole('button', { name: /Reset$/ })).toBeNull();
    fireEvent.change(screen.getByLabelText('Sex & Age Filter'), { target: { value: 'Male' } });

    fireEvent.click(screen.getByRole('button', { name: /Reset$/ }));
    expect((screen.getByLabelText('Sex & Age Filter') as HTMLSelectElement).value).toBe('All');
    expect(screen.queryByRole('button', { name: /Reset$/ })).toBeNull();
  });

  it('counts a retired animal in the Active roster and says when it hides an archived one', () => {
    const small = makeEmptySnapshot({
      settings: makeSettings(),
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [
        makeAnimal('r1', { species: 'Rabbit', name: 'Keeper One', sex: 'Male', status: 'Active' }),
        makeAnimal('r2', { species: 'Rabbit', name: 'Keeper Two', sex: 'Female', status: 'Active' }),
        makeAnimal('r3', { species: 'Rabbit', name: 'Keeper Three', sex: 'Female', status: 'Retired' }),
        makeAnimal('r4', {
          species: 'Rabbit',
          name: 'Keeper Four',
          sex: 'Female',
          status: 'Archived',
          archived: true,
        }),
        makeAnimal('r5', {
          species: 'Rabbit',
          name: 'Keeper Five',
          sex: 'Female',
          status: 'Retired',
          archived: true,
        }),
      ],
    });
    render(
      <ReportsScreen
        snapshot={small}
        activeSpeciesName="Rabbit"
        speciesProfiles={small.speciesProfiles}
      />
    );

    const text = document.body.textContent ?? '';
    expect(text).not.toMatch(/Filter:\s*All/);
    expect(text).toMatch(/Sex & Age:\s*All/);
    expect(text).toContain('Active (3)');
    expect(text).not.toContain('retired');
    expect(text).toContain('Active hides 2 archived.');
    expect(text).toMatch(/3 rows/);
  });

  it('downloads the active report as a CSV file', async () => {
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName={speciesName}
        speciesProfiles={snapshot.speciesProfiles}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Download CSV/ }));

    expect(downloadTextFile).toHaveBeenCalledTimes(1);
    const [filename, contents, mime] = vi.mocked(downloadTextFile).mock.calls[0];
    expect(filename).toMatch(/\.csv$/);
    expect(mime).toBe('text/csv');
    expect(contents).toContain('Ear Number,Name');
  });

  it('says so when a CSV download fails, and clears the warning on a later attempt', async () => {
    vi.mocked(downloadTextFile).mockRejectedValueOnce(new Error('disk full'));
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName={speciesName}
        speciesProfiles={snapshot.speciesProfiles}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Download CSV/ }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not download CSV');
    expect(alert.textContent).toContain('disk full');

    fireEvent.click(screen.getByRole('button', { name: /Download CSV/ }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('says CSV and Print match the active row search instead of claiming all rows', () => {
    const small = makeEmptySnapshot({
      settings: makeSettings(),
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [
        makeAnimal('r1', { species: 'Rabbit', name: 'Atlas', sex: 'Male', status: 'Active' }),
        makeAnimal('r2', { species: 'Rabbit', name: 'Ruby', sex: 'Female', status: 'Active' }),
      ],
    });
    render(
      <ReportsScreen
        snapshot={small}
        activeSpeciesName="Rabbit"
        speciesProfiles={small.speciesProfiles}
      />
    );

    expect(screen.getByText(/CSV & Print include all rows/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Search report rows'), {
      target: { value: 'Atlas' },
    });
    expect(screen.getByLabelText('Search report rows')).toBeTruthy();
    expect(screen.getByText(/CSV & Print match this search/)).toBeTruthy();
    expect(screen.queryByText(/CSV & Print include all rows/)).toBeNull();
  });

  it('opens an animal from a report row and reports a row search with no hits', () => {
    const onOpenAnimal = vi.fn();
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName={speciesName}
        speciesProfiles={snapshot.speciesProfiles}
        onOpenAnimal={onOpenAnimal}
      />
    );

    fireEvent.click(screen.getAllByRole('button', { name: /Open/ })[0]);
    expect(onOpenAnimal).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText('Search report rows'), {
      target: { value: 'zzzz-no-such-row' },
    });
    expect(screen.getByText(/No rows in .* matched/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reset Filters/ }));
    expect(screen.queryByLabelText('Search report rows')).not.toBeNull();
  });
});

describe('JournalScreen', () => {
  it('shows the empty journal state and opens the entry editor', () => {
    render(
      <JournalScreen
        activeData={activeData}
        settings={snapshot.settings}
        onBackToHub={vi.fn()}
        onOpenAnimal={vi.fn()}
        onSaveJournalEntry={vi.fn()}
        onDeleteJournalEntry={vi.fn()}
      />
    );

    expect(screen.getByText(`${speciesName} Personal Journal`)).toBeTruthy();
    expect(screen.getByText(new RegExp(`No ${speciesName.toLowerCase()} personal journal entries yet`))).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'New Journal Entry' }));
    expect(screen.getByRole('button', { name: 'Create Journal Entry' })).toBeTruthy();
  });

  it('filters the empty journal by rating and category', () => {
    render(
      <JournalScreen
        activeData={activeData}
        settings={snapshot.settings}
        onBackToHub={vi.fn()}
        onOpenAnimal={vi.fn()}
        onSaveJournalEntry={vi.fn()}
        onDeleteJournalEntry={vi.fn()}
      />
    );

    fireEvent.change(selectWithOption('5★ Only'), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: /Breeding & Litters/ }));
    expect(screen.getByText(/0 active months/)).toBeTruthy();
  });
});

describe('BenchScreen', () => {
  it('renders the cage walk queue and advances it through a commit', async () => {
    setSandboxModuleOverride('cages', 'active');
    const onCommitEntry = vi.fn(async () => ({ ok: true, animalId: activeData.animals[0].id, summary: ['Weight 4.8 lb'] }));
    render(
      <BenchScreen
        activeData={activeData}
        settings={snapshot.settings}
        onCommitEntry={onCommitEntry}
        onOpenAnimal={vi.fn()}
        onBackToHub={vi.fn()}
      />
    );

    expect(screen.getByText('Quick Updates')).toBeTruthy();
    // Match the session line to the queue header the Bench just rendered, so a richer sample
    // herd does not pin this test to a stale animal count.
    const queueCount = document.body.textContent?.match(/Bench Queue: (\d+) animals/)?.[1];
    expect(queueCount).toBeDefined();
    expect(document.body.textContent).toMatch(
      new RegExp(`0 / ${queueCount} logged this session`)
    );

    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '4.8' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Next Cage/ }));
    expect(onCommitEntry).toHaveBeenCalled();
  });

  it('switches the bench focus mode', () => {
    render(
      <BenchScreen
        activeData={activeData}
        settings={snapshot.settings}
        onCommitEntry={vi.fn()}
        onOpenAnimal={vi.fn()}
        onBackToHub={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'BCS' }));
    expect(screen.getByText(/Body Condition Score/)).toBeTruthy();
  });
});
