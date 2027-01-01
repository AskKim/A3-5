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
import fs from 'node:fs';
import path from 'node:path';
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalendarImportModal, type CalendarImportApplyRow } from '../CalendarImportModal';
import { createEmptyAnimal, type BreedingRecord, type SpeciesProfile, type WorkspaceTask } from '../../domain/models';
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

/**
 * The dialog as the Settings section mounts it: a real opener button, and the sample calendar cleared
 * on close exactly the way `CalendarSection` clears it, so a second open carries no seed.
 */
function Harness({ sampleSeed }: { sampleSeed?: string }) {
  const [open, setOpen] = useState(false);
  const [seed, setSeed] = useState<string | undefined>(undefined);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setSeed(undefined);
          setOpen(true);
        }}
      >
        Review a calendar file (.ics)…
      </button>
      <button
        type="button"
        onClick={() => {
          setSeed(sampleSeed);
          setOpen(true);
        }}
      >
        Load the sample calendar
      </button>
      <CalendarImportModal
        open={open}
        onClose={() => {
          setOpen(false);
          setSeed(undefined);
        }}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialIcsText={seed}
      />
    </>
  );
}

function openFromTheButton() {
  const opener = screen.getByRole('button', { name: 'Review a calendar file (.ics)…' });
  opener.focus();
  fireEvent.click(opener);
  return opener;
}

function pickRadio(container: HTMLElement, labelText: string): HTMLInputElement {
  const label = Array.from(container.querySelectorAll('label')).find(
    (candidate) => candidate.textContent?.trim() === labelText
  );
  const input = label?.querySelector('input[type="radio"]');
  if (!(input instanceof HTMLInputElement)) {
    throw new Error(`radio ${labelText} was not found`);
  }
  return input;
}

describe('CalendarImportModal', () => {
  const bodyText = () => document.body.textContent || '';

  it('shows the matched pairing and keeps the rest behind the checkbox', () => {
    renderModal();
    expect(bodyText()).toContain('Copper Creek Buck');
    expect(bodyText()).toContain('×');
    expect(bodyText()).toContain('Daisy');
    expect(bodyText()).toContain('3 entries');
    expect(bodyText()).toContain('1 matched');
    // A dated chore is not a pairing row, so the pairing list leaves it out; it now has its own
    // Dated tasks list, which is where the keeper reviews it.
    expect(bodyText()).toContain('Dated tasks (0 ready of 1)');
    expect(bodyText()).toContain('Vet visit');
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
    expect(screen.getByText(/Creating records from these rows is the next step/)).toBeTruthy();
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

  it('K3: a repeat import shows the saved breeding match, starts on Skip, and lets the keeper import it again', async () => {
    const saved: BreedingRecord = {
      id: 'b-1',
      species: 'Rabbit',
      sireId: 'a-buck',
      damId: 'a-doe',
      sireName: 'Copper Creek Buck',
      damName: 'Daisy',
      bredDateIso: '2026-12-03',
      expectedDueDateIso: '2027-01-03',
      actualBirthDateIso: '',
      projectedCoiPercent: 0,
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      offspringCreated: false,
      status: 'Bred',
      notes: '',
      createdAt: '',
      updatedAt: '',
    };
    const onCreateBreedings = vi.fn(async (_rows: CalendarImportApplyRow[]) => 1);
    const { container } = render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        breedings={[saved]}
        initialIcsText={ICS}
        onCreateBreedings={onCreateBreedings}
      />
    );
    expect(bodyText()).toContain(
      'Already saved as a breeding for 2026-12-03.'
    );
    expect(bodyText()).toContain('1 entry matches a saved breeding and starts on Skip.');
    expect(bodyText()).not.toContain('could not be saved as a pairing');
    for (const text of ['Use an animal in the herd', 'Create the animals the title names', 'Skip']) {
      const label = Array.from(container.querySelectorAll('label')).find(
        (item) => item.textContent?.trim() === text
      );
      expect(label?.className).toContain('min-h-11');
      expect(label?.className).toContain('px-2');
    }
    expect(bodyText()).toContain('Read 3 entries in Sample calendar — no breeding pairings ready.');
    const zero = screen.getByRole('button', { name: 'Create' });
    expect(zero.hasAttribute('disabled')).toBe(true);

    const herdRadio = Array.from(container.querySelectorAll('label')).find(
      (label) => label.textContent?.trim() === 'Use an animal in the herd'
    )?.querySelector('input[type="radio"]');
    expect(herdRadio).toBeTruthy();
    fireEvent.click(herdRadio!);
    const create = screen.getByRole('button', { name: 'Create 1 pairing' });
    expect(create.hasAttribute('disabled')).toBe(false);
    fireEvent.click(create);
    await waitFor(() => expect(onCreateBreedings).toHaveBeenCalledTimes(1));
    expect(onCreateBreedings.mock.calls[0]?.[0]?.[0]).toMatchObject({
      eventId: 'e-1',
      bredDateIso: '2026-12-03',
    });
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

  it('consumes the matching Due entry after its Bred entry is created, so it is not offered twice', async () => {
    const pairingIcs = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'DTSTART;VALUE=DATE:20261203',
      'UID:bred-1',
      'SUMMARY:Bred - Copper Creek Buck x Daisy',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'DTSTART;VALUE=DATE:20270103',
      'UID:due-1',
      'SUMMARY:Due - Copper Creek Buck x Daisy',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const onCreateBreedings = vi.fn(async (_rows: CalendarImportApplyRow[]) => 1);
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialIcsText={pairingIcs}
        onCreateBreedings={onCreateBreedings}
      />
    );
    expect(screen.getByRole('button', { name: 'Create 1 pairing' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Create 1 pairing' }));
    await waitFor(() => expect(onCreateBreedings).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(document.body.textContent).toContain(
        'Created 1 breeding record. 1 entry skipped.'
      )
    );
    expect(screen.queryByRole('button', { name: 'Create 1 pairing' })).toBeNull();
    expect(screen.queryByText(/Due - Copper Creek Buck x Daisy/)).toBeNull();
  });

  it('moves focus into the dialog on open and keeps Tab inside it', async () => {
    // jsdom has no layout, and the house dialog hook only traps the elements the browser would paint.
    const rects = vi
      .spyOn(Element.prototype, 'getClientRects')
      .mockReturnValue([{ width: 1, height: 1 }] as unknown as DOMRectList);
    render(<Harness />);
    const opener = openFromTheButton();
    const dialog = await screen.findByRole('dialog');

    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    // The page behind the dialog is inert for a keyboard, not only for a screen reader.
    expect(opener.hasAttribute('inert')).toBe(true);

    const focusables = Array.from(
      dialog.querySelectorAll<HTMLElement>('button, input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter((el) => !el.hasAttribute('disabled'));
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(first);

    first.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
    rects.mockRestore();
  });

  it('closes on Escape', async () => {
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
    await screen.findByRole('dialog');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('returns focus to the button that opened it when it closes', async () => {
    render(<Harness sampleSeed={ICS} />);
    const opener = openFromTheButton();
    await screen.findByRole('dialog');
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it('reopens with a clean review, not the last file\u2019s rows', async () => {
    render(<Harness sampleSeed={ICS} />);
    fireEvent.click(screen.getByRole('button', { name: 'Load the sample calendar' }));
    expect(await screen.findByText(/3 entries/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(screen.getByRole('button', { name: 'Review a calendar file (.ics)…' }));
    await screen.findByRole('dialog');
    expect(screen.queryByText(/3 entries/)).toBeNull();
    expect(document.body.textContent).not.toContain('Sample calendar');
    expect(screen.queryByText(/Nothing matched/)).toBeNull();
  });

  it('reads Kim\u2019s unprefixed Bred and Due titles, and shows the one missing name with its species', () => {
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialEvents={[
          { id: 'k-bred', summary: 'Bred - Copper Creek Buck x Daisy', dateIso: '2026-12-03' },
          { id: 'k-due', summary: 'Due - Copper Creek Buck x Daisy', dateIso: '2027-01-03' },
          { id: 'k-skip', summary: 'Bred - Copper Creek Buck x Dasey', dateIso: '2026-12-05' },
        ]}
      />
    );
    expect(document.body.textContent).toContain('2 matched');
    expect(document.body.textContent).toContain('1 ready');
    expect(document.body.textContent).toContain('2 skipped');
    // The row with one missing animal is shown by default now so the keeper can choose Create.
    expect(document.body.textContent).toContain('Bred - Copper Creek Buck x Dasey');
    expect(document.body.textContent).toContain('No Rabbit animal matches dam "Dasey".');
    fireEvent.click(screen.getByLabelText(/Show every calendar entry/));
  });

  it('shows missing-animal pairings by default, offers Create, and keeps a ? placeholder skipped', async () => {
    const fallbackSettings = {
      ...settings,
      titlesHaveNoSpeciesCode: true,
      defaultSpeciesName: 'Rabbit',
    };
    const onCreateBreedings = vi.fn(async (_rows: CalendarImportApplyRow[]) => 3);
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={fallbackSettings}
        todayIso="2026-12-16"
        onCreateBreedings={onCreateBreedings}
        initialEvents={[
          { id: 'm1', summary: 'Bred - New Dam x New Sire', dateIso: '2026-12-01' },
          { id: 'm2', summary: 'Bred - Daisy x Another Sire', dateIso: '2026-12-02' },
          { id: 'm3', summary: 'Bred - ? Doe x B478', dateIso: '2026-12-03' },
          { id: 'm4', summary: 'T033 - Due (Jake)', dateIso: '2026-12-31' },
        ]}
      />
    );
    const body = () => document.body.textContent || '';
    expect(body()).toContain('4 entries in Google Calendar · 0 matched · 2 ready · 2 skipped');
    expect(body()).toContain('Bred - New Dam x New Sire');
    expect(body()).toContain('Bred - Daisy x Another Sire');
    expect(body()).toContain('T033 - Due (Jake)');
    expect(body()).toContain('unknown parent');

    const placeholderDecision = screen.getByRole('group', {
      name: 'Decision for Bred - ? Doe x B478',
    });
    expect(pickRadio(placeholderDecision, 'Create the animals the title names').disabled).toBe(
      true
    );
    const oneMissingDecision = screen.getByRole('group', {
      name: 'Decision for Bred - Daisy x Another Sire',
    });
    fireEvent.click(pickRadio(oneMissingDecision, 'Create the animals the title names'));
    fireEvent.click(screen.getByRole('button', { name: 'Create 3 pairings' }));
    await waitFor(() => expect(onCreateBreedings).toHaveBeenCalledTimes(1));
    const rows = onCreateBreedings.mock.calls[0]?.[0] ?? [];
    expect(rows.map((row) => row.eventId)).toEqual(['m1', 'm2', 'm4']);
    expect(rows[0]).toMatchObject({
      sireName: 'New Sire',
      damName: 'New Dam',
      bredDateIso: '2026-12-01',
    });
    expect(rows[0].sire).toBeNull();
    expect(rows[0].dam).toBeNull();
    expect(rows[1]).toMatchObject({
      sireName: 'Another Sire',
      damName: 'Daisy',
      bredDateIso: '2026-12-02',
    });
    expect(rows[1].dam?.id).toBe('a-doe');
    expect(rows[2]).toMatchObject({
      sireName: 'Jake',
      damName: 'T033',
      bredDateIso: '2026-11-30',
    });
  });

  it('shows species-unknown pairing titles by default, keeps both choices off, and never guesses a parent', () => {
    const onCreateBreedings = vi.fn(async (_rows: CalendarImportApplyRow[]) => 0);
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        todayIso="2026-12-16"
        onCreateBreedings={onCreateBreedings}
        initialEvents={[
          { id: 'u1', summary: 'Bred - New Buck x New Dam', dateIso: '2026-12-01' },
          { id: 'u2', summary: 'Vet visit', dateIso: '2026-12-02' },
        ]}
      />
    );
    const text = document.body.textContent || '';
    // The pairing title with no species is shown without ticking the checkbox.
    expect(text).toContain('Bred - New Buck x New Dam');
    expect(text).toContain('Neither "New Buck" nor "New Dam" matches an animal in your herd');
    expect(document.querySelectorAll('[aria-label^="Decision for"]').length).toBe(1);
    expect(screen.queryByRole('group', { name: 'Decision for Vet visit' })).toBeNull();
    const decision = screen.getByRole('group', {
      name: 'Decision for Bred - New Buck x New Dam',
    });
    // No species means no herd picker and no create; the row stays skipped and invents no parent.
    expect(pickRadio(decision, 'Use an animal in the herd').disabled).toBe(true);
    expect(pickRadio(decision, 'Create the animals the title names').disabled).toBe(true);
    expect(pickRadio(decision, 'Skip').checked).toBe(true);
    expect(
      (screen.getByRole('button', { name: 'Create' }) as HTMLButtonElement).disabled
    ).toBe(true);
    fireEvent.click(screen.getByLabelText(/Show every calendar entry/));
    expect(screen.getByRole('group', { name: 'Decision for Vet visit' })).toBeTruthy();
  });

  it('says what was read and why each kind stayed skipped when no pairing rows exist', () => {
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialEvents={[
          { id: 'k-skip', summary: 'Bred - Copper Creek Buck x Dasey', dateIso: '2026-12-05' },
          { id: 'k-1', summary: 'T057 - Kindled (Jake)', dateIso: '2026-12-06' },
          { id: 'k-2', summary: 'T057 - Due (Jake)', dateIso: '2026-12-07' },
          { id: 'k-3', summary: 'Rabbit Show - Anytown, ST', dateIso: '2026-12-08' },
          { id: 'k-4', summary: 'Show - Sampleton, ST (Double)', dateIso: '2026-12-09' },
        ]}
      />
    );
    const text = document.body.textContent || '';
    expect(text).toContain('Read 5 entries in Google Calendar — no breeding pairings ready.');
    expect(text).toContain('3 titles are not a pairing');
    expect(text).toContain('1 pairing title names an animal that is not in your herd');
    expect(text).toMatch(/Names not in your herd \(\d+\)/);
    expect(text).toContain('Dasey');
    expect(text).toContain('1 title names a species, but the herd does not match both animals');
    expect(text).not.toContain('0 matched');
    expect(text).not.toContain('Nothing matched');
    // The tick still reveals every entry and its own reason.
    fireEvent.click(screen.getByLabelText(/Show every calendar entry/));
    expect(document.body.textContent).toContain('T057 - Kindled (Jake)');
    expect(document.body.textContent).toContain('T057 - Due (Jake)');
    expect(document.body.textContent).toContain('Dasey');
  });

  it('defaults to 4 months back and 3 months ahead, shows the left-out count, and leaves outside and no-date entries out', () => {
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        todayIso="2026-12-16"
        initialEvents={[
          { id: 'before', summary: 'RAB - bred Copper Creek Buck x Daisy', dateIso: '2026-08-15' },
          { id: 'from-edge', summary: 'RAB - bred Copper Creek Buck x Daisy', dateIso: '2026-08-16' },
          { id: 'to-edge', summary: 'RAB - bred Copper Creek Buck x Daisy', dateIso: '2027-03-16' },
          { id: 'after', summary: 'RAB - bred Copper Creek Buck x Daisy', dateIso: '2027-03-17' },
          { id: 'no-date', summary: 'RAB - bred Copper Creek Buck x Daisy', dateIso: '' },
        ]}
      />
    );
    expect((screen.getByLabelText('From date') as HTMLInputElement).value).toBe('2026-08-16');
    expect((screen.getByLabelText('To date') as HTMLInputElement).value).toBe('2027-03-16');
    expect(document.body.textContent).toContain('The date window left out 3 entries.');
    expect(document.body.textContent).toContain('Entries left out by the date window (3)');
    expect(document.body.textContent).toContain('no date — RAB - bred Copper Creek Buck x Daisy');
    expect(document.body.textContent).toContain('2 entries');
    fireEvent.click(screen.getByLabelText(/Show every calendar entry/));
    expect(document.querySelectorAll('[aria-label^="Decision for"]').length).toBe(2);
  });

  it('offers a wider 12-month back / 3-month ahead preset and free dates', () => {
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        todayIso="2026-12-16"
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Wider: 12 months back, 3 months ahead/ }));
    expect((screen.getByLabelText('From date') as HTMLInputElement).value).toBe('2025-12-16');
    expect((screen.getByLabelText('To date') as HTMLInputElement).value).toBe('2027-03-16');
    fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2026-01-02' } });
    expect((screen.getByLabelText('From date') as HTMLInputElement).value).toBe('2026-01-02');
  });

  it('keeps the sage focus ring on the inner date-picker stop where the host stops matching :focus-visible', () => {
    renderModal();
    for (const label of ['From date', 'To date']) {
      const input = screen.getByLabelText(label) as HTMLInputElement;
      expect(input.type).toBe('date');
      // The ring comes from the global rule, not per-field focus classes.
      expect(input.className).not.toContain('focus-visible');
      expect(input.className).not.toContain('focus-within');
    }
    const css = fs.readFileSync(path.resolve('src/index.css'), 'utf8');
    const selector = "input[type='date']:focus-within:not(:focus-visible)";
    const dateRule = css.indexOf(selector);
    expect(dateRule).toBeGreaterThan(-1);
    const ruleOpen = css.indexOf('{', dateRule);
    const body = css.slice(ruleOpen, css.indexOf('}', ruleOpen));
    expect(body).toMatch(/outline:\s*2px solid var\(--workspace-sage\)/);
    expect(body).toMatch(/outline-offset:\s*2px/);
  });

  it('asks with the count and clears every open outdated task from the review, imported or not', async () => {
    const onDeleteTask = vi.fn(async (_taskId: string) => undefined);
    const onDeleteTasks = vi.fn(async (_taskIds: string[]) => undefined);
    const baseTask = (overrides: Partial<WorkspaceTask> & Pick<WorkspaceTask, 'id'>): WorkspaceTask => ({
      species: 'Rabbit',
      title: 'Scrub water bottles',
      category: 'Care',
      priority: 'Normal',
      dueDateIso: '2026-12-01',
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: '',
      completed: false,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      ...overrides,
    });
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        todayIso="2026-12-16"
        tasks={[
          baseTask({ id: 'outdated-imported', dueDateIso: '2026-08-01', linkedBreedingId: 'b1' }),
          baseTask({ id: 'outdated-manual', dueDateIso: '2026-12-15' }),
          baseTask({ id: 'outdated-done', dueDateIso: '2026-11-01', completed: true }),
          baseTask({ id: 'due-today', dueDateIso: '2026-12-16' }),
          baseTask({ id: 'future', dueDateIso: '2026-12-17' }),
        ]}
        onDeleteTask={onDeleteTask}
        onDeleteTasks={onDeleteTasks}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }));
    expect(document.body.textContent).toContain('Clear 2 outdated (overdue) tasks? They will be deleted.');
    fireEvent.click(screen.getByRole('button', { name: 'Clear 2 tasks' }));
    await waitFor(() => expect(onDeleteTasks).toHaveBeenCalledTimes(1));
    expect((onDeleteTasks.mock.calls[0]?.[0] as string[]).slice().sort()).toEqual([
      'outdated-imported',
      'outdated-manual',
    ]);
    expect(onDeleteTask).not.toHaveBeenCalled();
  });

  it('gives the picker a real Choose calendar file button', async () => {
    render(<Harness />);
    openFromTheButton();
    await screen.findByRole('dialog');
    expect(screen.getByRole('button', { name: 'Choose calendar file' })).toBeTruthy();
  });

  it('shows a busy line from the moment a file is picked until the review shows', async () => {
    render(<Harness />);
    openFromTheButton();
    await screen.findByRole('dialog');
    let resolveText: ((text: string) => void) | undefined;
    const file = new File([''], 'long-export.ics', { type: 'text/calendar' });
    Object.defineProperty(file, 'text', {
      value: () =>
        new Promise<string>((resolve) => {
          resolveText = resolve;
        }),
    });
    const input = screen.getByLabelText(/Calendar file \(\.ics\)/) as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });
    expect(screen.getByText(/Reading long-export\.ics/)).toBeTruthy();
    expect(screen.queryByText(/is not a calendar export|is a calendar file with no events/)).toBeNull();
    await act(async () => {
      resolveText?.(ICS);
    });
    await waitFor(() => expect(document.body.textContent).toContain('3 entries'));
    expect(screen.queryByText(/Reading long-export\.ics/)).toBeNull();
  });

  it('opens a renamed phone calendar by its BEGIN:VCALENDAR text and sanitizes its name', async () => {
    render(<Harness />);
    openFromTheButton();
    await screen.findByRole('dialog');
    const input = screen.getByLabelText(/Calendar file \(\.ics\)/) as HTMLInputElement;
    const file = new File([ICS], 'C:\\secret\\notes.txt', { type: 'text/plain' });
    const read = vi.spyOn(file, 'text');
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(document.body.textContent).toContain('notes.txt'));
    expect(screen.queryByText(/is not a calendar file/)).toBeNull();
    expect(read).toHaveBeenCalled();
  });

  it('refuses a renamed file with no calendar text and sanitizes its name', async () => {
    render(<Harness />);
    openFromTheButton();
    await screen.findByRole('dialog');
    const input = screen.getByLabelText(/Calendar file \(\.ics\)/) as HTMLInputElement;
    const file = new File(['just some notes'], 'C:\\secret\\notes.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(
      await screen.findByText(
        '“C:secretnotes.txt” is not a calendar file. Choose an .ics or .cal calendar export.'
      )
    ).toBeTruthy();
  });

  it('says a file that is not a calendar export, instead of going blank', async () => {
    render(<Harness />);
    openFromTheButton();
    await screen.findByRole('dialog');
    const input = screen.getByLabelText(/Calendar file \(\.ics\)/) as HTMLInputElement;
    fireEvent.change(input, {
      target: {
        files: [new File(['this file is not a calendar at all'], 'notes-renamed.ics', { type: 'text/calendar' })],
      },
    });
    await waitFor(() => expect(document.body.textContent).toContain('notes-renamed.ics'));
    expect(document.body.textContent).toContain(
      '“notes-renamed.ics” is not a calendar export, so pick a .ics calendar file from your calendar app.'
    );
  });

  it('MESSY-3 counts an untitled entry and recovers an unclosed entry from the messy fixture', async () => {
    const icsText = fs.readFileSync(
      path.join(process.cwd(), 'docs/fixtures/import-samples/messy-2026-12-16/calendar-defects.ics'),
      'utf8'
    );
    const messyAnimals = [
      createEmptyAnimal({ id: 'm-buck', name: 'Copper Creek Firestorm', species: 'Rabbit', sex: 'Male' }),
      createEmptyAnimal({ id: 'm-doe', name: 'Ember Cross', species: 'Rabbit', sex: 'Female' }),
      createEmptyAnimal({ id: 'm-tansy', name: 'Copper Creek Rabbitry Tansy', species: 'Rabbit', sex: 'Female' }),
    ];
    const onCreateBreedings = vi.fn(async (_rows: CalendarImportApplyRow[]) => 2);
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={messyAnimals}
        settings={settings}
        todayIso="2026-12-16"
        onCreateBreedings={onCreateBreedings}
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
    expect(text).toContain('Bred - Firestorm x Tansy');
    expect(text).toContain('2026-12-24');
    fireEvent.click(screen.getByLabelText(/Show every calendar entry/));
    expect(document.querySelectorAll('[aria-label^="Decision for"]').length).toBe(6);
    expect(document.body.textContent).toContain('Entry with no title');
    expect(document.body.textContent).toContain('No title, so nothing can be saved. Fix it or skip it.');
    expect(document.body.textContent).toContain(
      'Date could not be read, so nothing can be saved. Fix it or skip it.'
    );
    expect(document.body.textContent).toContain('Skipped Entry with no title');
    expect(document.body.textContent).toContain('Skipped Bred - Firestorm x Tansy — Date could not be read, so nothing can be saved. Fix it or skip it.');
  });

  it('MESSY-6 names an impossible calendar date as a date that could not be read', async () => {
    const icsText = fs.readFileSync(
      path.join(process.cwd(), 'docs/fixtures/import-samples/messy-2026-12-16/calendar-defects.ics'),
      'utf8'
    );
    const messyAnimals = [
      createEmptyAnimal({ id: 'm-buck', name: 'Copper Creek Firestorm', species: 'Rabbit', sex: 'Male' }),
      createEmptyAnimal({ id: 'm-doe', name: 'Ember Cross', species: 'Rabbit', sex: 'Female' }),
      createEmptyAnimal({ id: 'm-tansy', name: 'Copper Creek Rabbitry Tansy', species: 'Rabbit', sex: 'Female' }),
    ];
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
    expect(text).not.toContain('The date window left out 1 entry.');
    expect(text).toContain('The date window left out no entries.');
    expect(text).toContain('6 entries in calendar-defects.ics · 3 matched · 3 ready · 3 skipped');
    expect(text).toContain(
      'Skipped Bred - Firestorm x Tansy — Date could not be read, so nothing can be saved. Fix it or skip it.'
    );
  });
});

describe('CalendarImportModal sample-parent rows', () => {
  it('flags a pairing matched to a sample animal before anything is written', () => {
    const sampleAnimals = [
      createEmptyAnimal({
        id: 'seed-rabbit-sire',
        name: 'Sample Sire',
        species: 'Rabbit',
        sex: 'Male',
      }),
      createEmptyAnimal({ id: 'a-doe', name: 'Daisy', species: 'Rabbit', sex: 'Female' }),
    ];
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'UID:e-sample',
      'SUMMARY:RAB - bred Sample Sire x Daisy',
      'DTSTART;VALUE=DATE:20261203',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={sampleAnimals}
        settings={settings}
        initialIcsText={ics}
      />
    );
    expect(screen.getByText(/Sample parent warning: Sample Sire is a sample animal/)).toBeTruthy();
    expect(screen.getByText(/offspring will be sample data too/)).toBeTruthy();
  });
});
