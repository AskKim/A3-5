// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the Gantt wall schedule preview opens with an explicit labeled
 * range picker and switches the sheet between the 2-Week and 30-Day windows.
 * PART 2 — FOR AI / DEVELOPERS: Renders `GanttPrintSheet` and reads the preview iframe's srcdoc
 * after changing the labeled select.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GanttPrintSheet } from '../GanttPrintSheet';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('GanttPrintSheet', () => {
  it('labels the range picker and switches between 2-Week and 30-Day sheets', async () => {
    render(
      <GanttPrintSheet
        events={[
          {
            id: 't1',
            label: 'Clean nestbox',
            startIso: '2026-12-30',
            endIso: '2027-01-02',
          },
        ]}
        startIso="2026-12-29"
        speciesName="Rabbit"
        workspaceName="Home Barn"
        onClose={vi.fn()}
      />
    );

    const select = screen.getByLabelText('Print range') as HTMLSelectElement;
    expect(select.value).toBe('14');

    const twoWeekSheet = await screen.findByTitle(
      'Gantt Wall Schedule — Rabbit (2-Week)',
      {},
      { timeout: 5000 }
    );
    expect(twoWeekSheet.getAttribute('srcdoc') ?? '').toContain('Clean nestbox');

    fireEvent.change(select, { target: { value: '30' } });
    const thirtyDaySheet = await screen.findByTitle(
      'Gantt Wall Schedule — Rabbit (30-Day)',
      {},
      { timeout: 5000 }
    );
    const html = thirtyDaySheet.getAttribute('srcdoc') ?? '';
    expect(html).toContain('Clean nestbox');
    expect(html).toContain('30-Day');
  });
});
