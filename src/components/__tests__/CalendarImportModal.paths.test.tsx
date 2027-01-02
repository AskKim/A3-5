// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Remaining reading, summary, manual-pick and task-clear paths for `CalendarImportModal`.
 */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CalendarImportModal, type CalendarImportApplyRow } from '../CalendarImportModal';
import { createEmptyAnimal, type BreedingRecord, type SpeciesProfile, type WorkspaceTask } from '../../domain/models';
import { makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { generateCascadedTasksForBreeding } from '../../domain/taskMaster';

const profiles: SpeciesProfile[] = [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Chicken')];
const animals = [
  createEmptyAnimal({ id: 'a-buck', name: 'Copper Creek Buck', species: 'Rabbit', sex: 'Male' }),
  createEmptyAnimal({ id: 'a-doe', name: 'Daisy', species: 'Rabbit', sex: 'Female' }),
  createEmptyAnimal({ id: 'c-buck', name: 'Clucky', species: 'Chicken', sex: 'Male' }),
  createEmptyAnimal({ id: 'c-doe', name: 'Daisy', species: 'Chicken', sex: 'Female' }),
];
const settings = {
  speciesCodes: { Rabbit: 'RAB', Chicken: 'CHK' },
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
  'END:VCALENDAR',
].join('\r\n');

function outdatedTask(id: string): WorkspaceTask {
  return {
    id,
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
  };
}

afterEach(() => {
  cleanup();
  vi.clearAllTimers();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('CalendarImportModal remaining paths', () => {
  it('refuses oversized or over-cap seeds before reviewing them', () => {
    const hugeText = 'x'.repeat(2 * 1024 * 1024 + 1);
    const first = render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialIcsText={hugeText}
      />
    );
    expect(screen.getByRole('alert').textContent).toContain('over the 2 MB calendar file limit');
    first.unmount();

    const manyEvents = Array.from({ length: 1001 }, (_, index) => ({
      id: `e-${index}`,
      summary: `Event ${index}`,
      dateIso: '2026-12-01',
    }));
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialEvents={manyEvents}
      />
    );
    expect(screen.getByRole('alert').textContent).toContain('over 1,000 events');
  });

  it('refuses a picked file over the byte limit, over the event cap, over the line cap, and empty', async () => {
    const { container } = render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
      />
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;

    const big = new File(['x'], 'big.ics', { type: 'text/calendar' });
    Object.defineProperty(big, 'size', { value: 2 * 1024 * 1024 + 1 });
    fireEvent.change(input, { target: { files: [big] } });
    expect(await screen.findByText(/is over the 2 MB calendar file limit/)).toBeTruthy();

    const manyEventsText = Array.from({ length: 1001 }, (_, i) => `BEGIN:VEVENT\nUID:${i}\nEND:VEVENT`).join('\n');
    fireEvent.change(input, {
      target: { files: [new File([manyEventsText], 'many.ics', { type: 'text/calendar' })] },
    });
    expect(await screen.findByText(/has over 1,000 events/)).toBeTruthy();

    const manyLines = ['BEGIN:VCALENDAR', ...Array.from({ length: 10_001 }, (_, i) => `X-${i}:y`), 'END:VCALENDAR'].join('\n');
    fireEvent.change(input, {
      target: { files: [new File([manyLines], 'lines.ics', { type: 'text/calendar' })] },
    });
    expect(await screen.findByText(/has over 10,000 lines/)).toBeTruthy();

    fireEvent.change(input, { target: { files: [new File([''], 'empty.ics', { type: 'text/calendar' })] } });
    expect(
      await screen.findByText('“empty.ics” is not a calendar export, so pick a .ics or .cal calendar file from your calendar app.')
    ).toBeTruthy();

    fireEvent.change(input, { target: { files: [] } });
    expect(screen.getByText(/Pick a .ics or .cal export/)).toBeTruthy();
  });

  it('opens a .cal file and a renamed file with VCALENDAR text, and refuses a non-calendar file (T2-04a)', async () => {
    const { container } = render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
      />
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input.accept).toContain('.cal');

    fireEvent.change(input, {
      target: { files: [new File([ICS], 'phone.cal', { type: '' })] },
    });
    await waitFor(() => expect(document.body.textContent).toContain('2 entries in phone.cal'));

    fireEvent.change(input, {
      target: { files: [new File([ICS], 'renamed-download.txt', { type: 'text/plain' })] },
    });
    await waitFor(() =>
      expect(document.body.textContent).toContain('2 entries in renamed-download.txt')
    );

    fireEvent.change(input, {
      target: { files: [new File(['plain notes'], 'notes.txt', { type: 'text/plain' })] },
    });
    expect(
      await screen.findByText('“notes.txt” is not a calendar export, so pick a .ics or .cal calendar file from your calendar app.')
    ).toBeTruthy();
  });

  it('offers a Settings link when no-code pairing titles cannot settle their species (T2-04a)', async () => {
    const onOpenCalendarSettings = vi.fn();
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialEvents={[{ id: 'u1', summary: 'Bred - New Buck x New Dam', dateIso: '2026-12-01' }]}
        onOpenCalendarSettings={onOpenCalendarSettings}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open Calendar import settings' }));
    expect(onOpenCalendarSettings).toHaveBeenCalledTimes(1);
  });

  it('reports a file read rejection and a read timeout, and ignores stale reads', async () => {
    const { container } = render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
      />
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;

    const rejects = new File(['x'], 'bad.ics', { type: 'text/calendar' });
    Object.defineProperty(rejects, 'text', { value: () => Promise.reject(new Error('read failed')) });
    fireEvent.change(input, { target: { files: [rejects] } });
    expect(
      await screen.findByText('Could not read “bad.ics”. Choose another calendar file, or check that this one is a .ics or .cal export.')
    ).toBeTruthy();

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const pending = new File(['x'], 'slow.ics', { type: 'text/calendar' });
    Object.defineProperty(pending, 'text', { value: () => new Promise<string>(() => undefined) });
    fireEvent.change(input, { target: { files: [pending] } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(screen.getByRole('alert').textContent).toContain('took too long to read');
    vi.useRealTimers();

    let resolveFirst: ((text: string) => void) | undefined;
    const staleSuccess = new File(['x'], 'first.ics', { type: 'text/calendar' });
    Object.defineProperty(staleSuccess, 'text', {
      value: () => new Promise<string>((resolve) => { resolveFirst = resolve; }),
    });
    fireEvent.change(input, { target: { files: [staleSuccess] } });
    fireEvent.change(input, {
      target: { files: [new File([ICS], 'second.ics', { type: 'text/calendar' })] },
    });
    await waitFor(() => expect(document.body.textContent).toContain('2 entries in second.ics'));
    await act(async () => {
      resolveFirst?.(ICS);
    });
    expect(document.body.textContent).toContain('second.ics');

    let rejectFirst: ((err: Error) => void) | undefined;
    const staleFailure = new File(['x'], 'stale-fail.ics', { type: 'text/calendar' });
    Object.defineProperty(staleFailure, 'text', {
      value: () => new Promise<string>((_resolve, reject) => { rejectFirst = reject; }),
    });
    fireEvent.change(input, { target: { files: [staleFailure] } });
    fireEvent.change(input, {
      target: { files: [new File([ICS], 'third.ics', { type: 'text/calendar' })] },
    });
    await waitFor(() => expect(document.body.textContent).toContain('third.ics'));
    await act(async () => {
      rejectFirst?.(new Error('late fail'));
    });
    expect(screen.queryByText(/Could not read “stale-fail.ics”/)).toBeNull();
  });

  it('opens the picker, changes both manual picks, and creates the pairing', async () => {
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => undefined);
    const onCreateBreedings = vi.fn(async (_rows: CalendarImportApplyRow[]) => 1);
    const manualIcs = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'UID:manual',
      'SUMMARY:RAB - bred Nobody x Other',
      'DTSTART;VALUE=DATE:20261210',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialIcsText={manualIcs}
        onCreateBreedings={onCreateBreedings}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Choose calendar file' }));
    expect(click).toHaveBeenCalled();

    const decision = screen.getByRole('group', { name: 'Decision for RAB - bred Nobody x Other' });
    const herd = Array.from(decision.querySelectorAll('label')).find(
      (label) => label.textContent?.trim() === 'Use an animal in the herd'
    )?.querySelector('input[type="radio"]') as HTMLInputElement;
    fireEvent.click(herd);
    const row = decision.closest('li') as HTMLElement;
    const selects = row.querySelectorAll('select');
    expect(selects).toHaveLength(2);
    fireEvent.change(selects[0]!, { target: { value: 'a-buck' } });
    fireEvent.change(selects[1]!, { target: { value: 'a-doe' } });
    const create = screen.getByRole('button', { name: 'Create 1 pairing' });
    fireEvent.click(create);
    await waitFor(() => expect(onCreateBreedings).toHaveBeenCalledTimes(1));
    const rows = onCreateBreedings.mock.calls[0]?.[0] ?? [];
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ eventId: 'manual', sire: expect.objectContaining({ id: 'a-buck' }), dam: expect.objectContaining({ id: 'a-doe' }) });
  });

  it('clears outdated tasks one by one, shows failure, guards busy and cancel', async () => {
    const onDeleteTask = vi.fn(async (_id: string) => undefined);
    const first = render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        tasks={[outdatedTask('t1'), outdatedTask('t2')]}
        onDeleteTask={onDeleteTask}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep tasks' }));
    expect(screen.queryByRole('group', { name: 'Confirm clear outdated and overdue tasks' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear 2 tasks' }));
    await waitFor(() => expect(onDeleteTask).toHaveBeenCalledTimes(2));
    expect(onDeleteTask).toHaveBeenNthCalledWith(1, 't1');
    expect(onDeleteTask).toHaveBeenNthCalledWith(2, 't2');
    expect(await screen.findByText('Cleared 2 outdated tasks.')).toBeTruthy();
    first.unmount();

    const failing = vi.fn(async () => {
      throw new Error('delete failed');
    });
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        tasks={[outdatedTask('t3')]}
        onDeleteTask={failing}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear 1 task' }));
    expect(await screen.findByText('Could not clear all outdated tasks. Try again.')).toBeTruthy();
  });

  it('shows no-pairing summaries for missing titles, unreadable dates, two species, user skip and other', () => {
    const twoSpeciesIcs = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'UID:m1',
      'DTSTART;VALUE=DATE:20261201',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:u1',
      'SUMMARY:RAB - bred Copper Creek Buck x Daisy',
      'DTSTART;VALUE=DATE:20261232',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:t1',
      'SUMMARY:Bred - Daisy x Clucky',
      'DTSTART;VALUE=DATE:20261202',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:code1',
      'SUMMARY:XYZ - bred Copper Creek Buck x Daisy',
      'DTSTART;VALUE=DATE:20261204',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const first = render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        todayIso="2026-12-16"
        initialIcsText={twoSpeciesIcs}
      />
    );
    const text = document.body.textContent ?? '';
    expect(text).toContain('1 calendar entry has no title and stays skipped.');
    expect(text).toContain('1 calendar entry has a date that could not be read and stays skipped.');
    expect(text).toContain('1 pairing title names animals from two species');
    expect(text).toContain('1 title uses a species code that is not assigned yet; it stays skipped.');
    first.unmount();

    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        todayIso="2026-12-16"
        initialIcsText={ICS}
      />
    );
    for (const decision of screen.getAllByRole('group', { name: /Decision for/ })) {
      const skip = Array.from(decision.querySelectorAll('label')).find(
        (label) => label.textContent?.trim() === 'Skip'
      )?.querySelector('input[type="radio"]') as HTMLInputElement;
      fireEvent.click(skip);
    }
    expect(document.body.textContent).toContain('1 entry you marked Skip.');
    expect(document.body.textContent).toContain('1 title names a species, but the herd does not match both animals');

    cleanup();
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        todayIso="2026-12-16"
        initialIcsText={[
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'BEGIN:VEVENT',
          'UID:far',
          'SUMMARY:RAB - bred Copper Creek Buck x Nobody At All',
          'DTSTART;VALUE=DATE:20261203',
          'END:VEVENT',
          'END:VCALENDAR',
        ].join('\r\n')}
      />
    );
    const decision = screen.getByRole('group', { name: 'Decision for RAB - bred Copper Creek Buck x Nobody At All' });
    const herd = Array.from(decision.querySelectorAll('label')).find(
      (label) => label.textContent?.trim() === 'Use an animal in the herd'
    )?.querySelector('input[type="radio"]') as HTMLInputElement;
    fireEvent.click(herd);
    expect(document.body.textContent).toContain('1 title names a species, but the herd does not match both animals');
  });

  it('reports apply failure and shows linked tasks instead of duplicating them', async () => {
    const failing = vi.fn(async () => {
      throw new Error('write failed');
    });
    const first = render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialIcsText={ICS}
        onCreateBreedings={failing}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Create 1 pairing' }));
    expect(
      await screen.findByText('Nothing was written because the pairings could not be created. Try again.')
    ).toBeTruthy();
    first.unmount();

    const profile = makeSpeciesProfile('Rabbit');
    const breeding: BreedingRecord = {
      id: '',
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
    const generated = generateCascadedTasksForBreeding(breeding, profile);
    const linked = generated[0] ?? {
      ...outdatedTask('task-base'),
      dueDateIso: '2026-12-17',
      linkedAnimalId: 'a-doe',
      linkedAnimalName: 'Daisy',
    };
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialIcsText={ICS}
        tasks={[{ ...linked, id: 'existing-linked' }]}
        onDeleteTask={vi.fn()}
      />
    );
    expect(screen.getByText(/is already on/)).toBeTruthy();
  });
});
