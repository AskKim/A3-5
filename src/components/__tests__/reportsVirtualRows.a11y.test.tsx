// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The reports table draws only the rows on screen, so a screen reader used to
 * be told a row was "row 3" with no idea whether the report held 3 rows or 300. This test keeps the
 * table announcing the report's real size and each drawn row's real position.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Windowed Reports table ARIA (`ReportsScreen`). `aria-rowcount` must count every report row plus
 * the sticky header row, and each drawn row's `aria-rowindex` must be its index in the report, not
 * its index in the window — the virtualization spacers are `aria-hidden` and stay uncounted.
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReportsScreen } from '../ReportsScreen';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';

const snapshot = buildFullPredefinedSampleSnapshot();
const speciesName = snapshot.speciesProfiles[0].name;

afterEach(cleanup);

describe('ReportsScreen windowed table', () => {
  it('announces the report size and a true row position', () => {
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName={speciesName}
        speciesProfiles={snapshot.speciesProfiles}
        onOpenAnimal={vi.fn()}
      />
    );

    fireEvent.click(screen.getAllByText('Rabbit Roster Report')[0]);

    const table = screen.getByRole('table', { name: 'Report results' });
    const rowCount = Number(table.getAttribute('aria-rowcount'));

    const footer = /of\s+([\d,]+)\s+rows/.exec(document.body.textContent ?? '');
    const totalRows = footer ? Number(footer[1].replace(/,/g, '')) : Number.NaN;
    expect(totalRows).toBeGreaterThan(0);
    expect(rowCount).toBe(totalRows + 1);

    const dataRows = within(table)
      .getAllByRole('row')
      .filter((row) => row.querySelector('td') !== null);
    expect(dataRows.length).toBeGreaterThan(0);
    dataRows.forEach((row, index) => {
      expect(row.getAttribute('aria-rowindex')).toBe(String(index + 2));
    });
  });

  it('gives the scrolling table a keyboard entry point', () => {
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName={speciesName}
        speciesProfiles={snapshot.speciesProfiles}
        onOpenAnimal={vi.fn()}
      />
    );

    fireEvent.click(screen.getAllByText('Rabbit Roster Report')[0]);

    const region = screen.getByRole('region', { name: /results table$/ });
    expect(region.getAttribute('tabindex')).toBe('0');
  });
});
