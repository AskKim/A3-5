// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The calendar review lists an impossible date as a skipped row with a plain
 * reason and does not call it left out by the date window.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Red-first render guard for MESSY-6 in docs/agent/findings/MESSY_DATA_2026-12-16.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalendarImportModal } from '../CalendarImportModal';
import { createEmptyAnimal, type SpeciesProfile } from '../../domain/models';
import { makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const profiles: SpeciesProfile[] = [makeSpeciesProfile('Rabbit')];
const settings = {
  speciesCodes: { Rabbit: 'RAB' },
  identifierField: 'name' as const,
  pairOrder: 'either' as const,
  titlesHaveNoSpeciesCode: false,
  defaultSpeciesName: '',
};
const messyAnimals = [
  createEmptyAnimal({ id: 'm-buck', name: 'Copper Creek Firestorm', species: 'Rabbit', sex: 'Male' }),
  createEmptyAnimal({ id: 'm-doe', name: 'Ember Cross', species: 'Rabbit', sex: 'Female' }),
  createEmptyAnimal({ id: 'm-tansy', name: 'Copper Creek Rabbitry Tansy', species: 'Rabbit', sex: 'Female' }),
];
const UNREADABLE_DATE_REASON =
  'This calendar entry has a date that could not be read, so there is nothing to save.';

afterEach(cleanup);

describe('CalendarImportModal MESSY-6', () => {
  it('counts an impossible date as skipped with its reason, not as left out by the date window', async () => {
    const icsText = fs.readFileSync(
      path.join(process.cwd(), 'docs/fixtures/import-samples/messy-2026-12-16/calendar-defects.ics'),
      'utf8'
    );
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={messyAnimals}
        settings={settings}
        todayIso="2026-12-16"
        onCreateBreedings={vi.fn(async () => 3)}
      />
    );
    const input = screen.getByLabelText(/Calendar file \(\.ics\)/) as HTMLInputElement;
    fireEvent.change(input, {
      target: {
        files: [new File([icsText], 'calendar-defects.ics', { type: 'text/calendar' })],
      },
    });
    await waitFor(() => expect(document.body.textContent).toContain('calendar-defects.ics'));
    const text = document.body.textContent || '';
    expect(text).toContain('6 entries in calendar-defects.ics · 3 matched · 3 ready · 3 skipped');
    expect(text).toContain('The date window left out no entries.');
    expect(text).not.toContain('The date window left out 1 entry.');
    expect(text).toContain(`Skipped Bred - Firestorm x Tansy — ${UNREADABLE_DATE_REASON}`);

    fireEvent.click(screen.getByLabelText(/Show every calendar entry/));
    expect(document.querySelectorAll('[aria-label^="Decision for"]').length).toBe(6);
    expect(document.body.textContent).toContain('2026-12-32');
    expect(document.body.textContent).toContain(UNREADABLE_DATE_REASON);
  });
});
