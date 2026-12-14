// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the keeper sees the Breeding Tick Sheet button and its 35 / 60 day
 * choice on the Tasks screen, and that pressing it opens the paper copy of the breedings in that
 * window.
 * PART 2 — FOR AI / DEVELOPERS: The button's own render test (the sheet's contents are proven in
 * `src/domain/__tests__/breedingTickSheetPrint.test.ts`). The preview modal is lazy, so the click is
 * read through `findByRole`, and the sheet is read from the frame's `srcdoc`.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BreedingRecord } from '../../domain/models';
import { makeSettings } from '../../domain/__tests__/testFixtures';
import { BreedingTickSheetPrintButton } from '../breeding/BreedingTickSheetPrintButton';

const TS = '2026-11-01T00:00:00.000Z';

function breeding(overrides: Partial<BreedingRecord> = {}): BreedingRecord {
  return {
    id: 'b-1',
    species: 'Rabbit',
    sireId: 'sire-1',
    damId: 'dam-1',
    sireName: 'Older Buck',
    damName: 'Older Doe',
    bredDateIso: '2026-10-25',
    expectedDueDateIso: '2026-11-25',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  } as BreedingRecord;
}

// 2026-12-11 is inside 35 days of today at this writing; the button prints from the real clock, so
// the two rows are dated relative to today instead of a fixed date.
function daysAgoIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const SETTINGS = makeSettings({ workspaceName: 'Meadowbrook Rabbitry' });

async function openSheet() {
  fireEvent.click(screen.getByRole('button', { name: /Breeding Tick Sheet/i }));
  const dialog = await screen.findByRole('dialog', {}, { timeout: 5000 });
  const frame = await screen.findByTitle('Rabbit Breeding Tick Sheet', {}, { timeout: 5000 });
  return { dialog, html: (frame as HTMLIFrameElement).getAttribute('srcdoc') ?? '' };
}

describe('BreedingTickSheetPrintButton', () => {
  it('starts on 35 days and prints the breedings made inside it', async () => {
    render(
      <BreedingTickSheetPrintButton
        breedings={[
          breeding({ id: 'recent', sireName: 'Recent Buck', damName: 'Recent Doe', bredDateIso: daysAgoIso(10) }),
          breeding({ id: 'old', sireName: 'Old Buck', damName: 'Old Doe', bredDateIso: daysAgoIso(45) }),
        ]}
        speciesName="Rabbit"
        settings={SETTINGS}
      />
    );

    expect(screen.queryByRole('dialog')).toBeNull();
    expect((screen.getByLabelText(/Last/i) as HTMLSelectElement).value).toBe('35');

    const { dialog, html } = await openSheet();
    expect(dialog.textContent).toContain('Rabbit Breeding Tick Sheet');
    expect(html).toContain('Breedings, last 35 days');
    expect(html).toContain('Recent Buck');
    expect(html).not.toContain('Old Buck');
  });

  it('prints 60 days when the keeper picks that window', async () => {
    render(
      <BreedingTickSheetPrintButton
        breedings={[breeding({ sireName: 'Old Buck', damName: 'Old Doe', bredDateIso: daysAgoIso(45) })]}
        speciesName="Rabbit"
        settings={SETTINGS}
      />
    );

    fireEvent.change(screen.getByLabelText(/Last/i), { target: { value: '60' } });

    const { html } = await openSheet();
    expect(html).toContain('Breedings, last 60 days');
    expect(html).toContain('Old Buck');
  });
});
