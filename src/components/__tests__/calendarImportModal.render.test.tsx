// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The calendar-import review, driven with a fake .ics — matched entries first, every
 * entry behind one checkbox, and a picker for the ones the importer could not place.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Render guards for `CalendarImportModal`. The modal takes `initialIcsText` so the whole read → match →
 * review path runs without a file picker.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalendarImportModal, type CalendarImportApplyRow } from '../CalendarImportModal';
import { createEmptyAnimal, type SpeciesProfile } from '../../domain/models';
import { makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const profiles: SpeciesProfile[] = [makeSpeciesProfile('Rabbit')];
const animals = [
  createEmptyAnimal({ id: 'a-buck', name: 'Copper Creek Buck', species: 'Rabbit', sex: 'Male' }),
  createEmptyAnimal({ id: 'a-doe', name: 'Daisy', species: 'Rabbit', sex: 'Female' }),
];

const settings = {
  speciesCodes: { Rabbit: 'RAB' },
  identifierField: 'name' as const,
  pairOrder: 'either' as const,
  titlesHaveNoSpeciesCode: false,
  defaultSpeciesName: '',
};

const ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:e-1',
  'SUMMARY:RAB - bred Copper Creek Buck x Daisy',
  'DTSTART;VALUE=DATE:20261203',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:e-2',
  'SUMMARY:RAB - bread Copper Creek Buck x Dasey',
  'DTSTART;VALUE=DATE:20261210',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:e-3',
  'SUMMARY:Vet visit',
  'DTSTART;VALUE=DATE:20261211',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

function renderModal() {
  const onClose = vi.fn();
  render(
    <CalendarImportModal
      open
      onClose={onClose}
      speciesProfiles={profiles}
      animals={animals}
      settings={settings}
      initialIcsText={ICS}
    />
  );
  return { onClose };
}

afterEach(cleanup);

describe('CalendarImportModal', () => {
  const bodyText = () => document.body.textContent || '';

  it('shows the matched pairing and keeps the rest behind the checkbox', () => {
    renderModal();
    expect(bodyText()).toContain('Copper Creek Buck');
    expect(bodyText()).toContain('×');
    expect(bodyText()).toContain('Daisy');
    expect(bodyText()).toContain('3 entries');
    expect(bodyText()).toContain('1 matched');
    expect(bodyText()).not.toContain('Vet visit');
  });

  it('reveals every entry, including the unreadable one, when asked', () => {
    renderModal();
    fireEvent.click(screen.getByLabelText(/Show every calendar entry/));
    expect(bodyText()).toContain('Vet visit');
    expect(bodyText()).toContain('No Rabbit animal matches dam "Dasey"');
  });

  it('offers the closest animal as the preselected dam for a near miss', () => {
    renderModal();
    fireEvent.click(screen.getByLabelText(/Show every calendar entry/));
    const values = Array.from(document.querySelectorAll('select')).map(
      (select) => (select as HTMLSelectElement).value
    );
    expect(values).toContain('a-doe');
    expect(values).toContain('a-buck');
  });

  it('closes on request and writes nothing', () => {
    const { onClose } = renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Creating pairings from these rows is the next step/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Create .* pairing/ })).toBeNull();
  });

  it('reviews fetched account entries through the same matcher as an .ics file', () => {
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialEvents={[
          {
            id: 'g-1',
            summary: 'RAB - bred Copper Creek Buck x Daisy',
            dateIso: '2026-12-05',
            allDay: true,
          },
        ]}
      />
    );
    expect(document.body.textContent).toContain('1 matched');
    expect(document.body.textContent).toContain('Copper Creek Buck');
    expect(document.body.textContent).toContain('Google Calendar');
  });

  it('hands only confirmed rows to the host write path, with the event date', async () => {
    const onCreateBreedings = vi.fn(async (_rows: CalendarImportApplyRow[]) => 1);
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialIcsText={ICS}
        onCreateBreedings={onCreateBreedings}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Create 1 pairing' }));
    await waitFor(() => expect(onCreateBreedings).toHaveBeenCalledTimes(1));
    const rows = onCreateBreedings.mock.calls[0]?.[0] ?? [];
    // The near miss on e-2 and the unknown code on e-3 are suggestions, not confirmations.
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      eventId: 'e-1',
      speciesName: 'Rabbit',
      bredDateIso: '2026-12-03',
    });
    expect(rows[0].sire?.id).toBe('a-buck');
    expect(rows[0].dam?.id).toBe('a-doe');
    expect(rows[0].status).toBe('Bred');
    expect(screen.getByRole('status').textContent).toContain('Created 1 breeding record.');
  });
});
