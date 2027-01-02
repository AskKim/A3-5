// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour coverage for the calendar import refusals behind COVERAGE-WEAK-COMPONENTS-3: empty
 * and unreadable files, files outside the date window, a timed-out read, a skipped row, a failed
 * or partial write, and a failed outdated-task clear.
 */

import type { ComponentProps } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CalendarImportModal,
  MAX_ICS_EVENTS,
  MAX_ICS_FILE_BYTES,
} from '../CalendarImportModal';
import { createEmptyAnimal, type SpeciesProfile, type WorkspaceTask } from '../../domain/models';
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
const TODAY = '2026-12-17';

const PAIRING_ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:e-1',
  'SUMMARY:RAB - bred Copper Creek Buck x Daisy',
  'DTSTART;VALUE=DATE:20261203',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

const EMPTY_ICS = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'END:VCALENDAR'].join('\r\n');

const OUTSIDE_ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:e-old',
  'SUMMARY:RAB - bred Copper Creek Buck x Daisy',
  'DTSTART;VALUE=DATE:20200101',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

type ModalProps = ComponentProps<typeof CalendarImportModal>;

function renderModal(options: {
  initialIcsText?: string;
  onCreateBreedings?: ModalProps['onCreateBreedings'];
  tasks?: WorkspaceTask[];
  onDeleteTask?: ModalProps['onDeleteTask'];
} = {}) {
  const onClose = vi.fn();
  const view = render(
    <CalendarImportModal
      open
      onClose={onClose}
      speciesProfiles={profiles}
      animals={animals}
      settings={settings}
      todayIso={TODAY}
      initialIcsText={options.initialIcsText}
      onCreateBreedings={options.onCreateBreedings}
      tasks={options.tasks}
      onDeleteTask={options.onDeleteTask}
    />
  );
  return { onClose, view };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('CalendarImportModal file refusals', () => {
  it('reports an empty calendar file and offers nothing to import', () => {
    renderModal({ initialIcsText: EMPTY_ICS, onCreateBreedings: vi.fn() });

    const status = screen.getByRole('status');
    expect(status.textContent).toBe(
      '“Sample calendar” is a calendar file with no events, so pick a calendar file that has events.'
    );
    expect(status.textContent).not.toContain('check that this one is a .ics export');
    expect(screen.queryByRole('button', { name: /Create \d+ pairing/ })).toBeNull();
  });

  it('names an old or foreign calendar export with no events at the calendar file picker', async () => {
    const { view } = renderModal({ onCreateBreedings: vi.fn() });
    const input = view.container.querySelector('#calendar-import-file') as HTMLInputElement;
    const oldExport = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Old Calendar//EN', 'END:VCALENDAR'].join('\r\n');
    const file = new File([oldExport], 'old-calendar-export.ics', { type: 'text/calendar' });

    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).not.toContain('Reading');
    });
    const status = screen.getByRole('status');
    expect(status.textContent).toBe(
      '“old-calendar-export.ics” is a calendar file with no events, so pick a calendar file that has events.'
    );
    expect(status.textContent).not.toContain('has no calendar entries that could be read');
    expect(status.textContent).not.toContain('check that this one is a .ics export');
    expect(screen.queryByRole('button', { name: /Create \d+ pairing/ })).toBeNull();
  });

  it('reports a file whose entries all fall outside the date window', () => {
    renderModal({ initialIcsText: OUTSIDE_ICS, onCreateBreedings: vi.fn() });

    expect(
      screen.getByText(
        'No entries in “Sample calendar” are inside the date window. Widen the dates to review them.'
      )
    ).toBeTruthy();
    expect(screen.getByText(/The date window left out 1 entry\./)).toBeTruthy();
  });

  it('shows the honest read refusal when the picked file cannot be read', async () => {
    const { view } = renderModal();
    const input = view.container.querySelector('#calendar-import-file') as HTMLInputElement;
    const file = new File(['not a calendar'], 'broken.ics', { type: 'text/calendar' });
    Object.defineProperty(file, 'text', {
      configurable: true,
      value: () => Promise.reject(new Error('disk read failed')),
    });

    fireEvent.change(input, { target: { files: [file] } });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe(
      'Could not read “broken.ics”. Choose another calendar file, or check that this one is a .ics or .cal export.'
    );
  });

  it('refuses an oversized calendar file before reading and a calendar with too many events', async () => {
    const { view } = renderModal();
    const input = view.container.querySelector('#calendar-import-file') as HTMLInputElement;
    const oversized = new File(['x'], 'huge.ics', { type: 'text/calendar' });
    Object.defineProperty(oversized, 'size', {
      configurable: true,
      value: MAX_ICS_FILE_BYTES + 1,
    });
    const oversizedText = vi.fn(() => Promise.resolve('BEGIN:VCALENDAR'));
    Object.defineProperty(oversized, 'text', {
      configurable: true,
      value: oversizedText,
    });

    fireEvent.change(input, { target: { files: [oversized] } });
    expect((await screen.findByRole('alert')).textContent).toBe(
      '“huge.ics” is over the 2 MB calendar file limit. Pick a smaller .ics or .cal file.'
    );
    expect(oversizedText).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /Create \d+ pairing/ })).toBeNull();

    const manyEvents = ['BEGIN:VCALENDAR', 'VERSION:2.0'];
    for (let i = 0; i <= MAX_ICS_EVENTS; i += 1) {
      manyEvents.push(
        'BEGIN:VEVENT',
        `UID:e-${i}`,
        'SUMMARY:RAB - bred Copper Creek Buck x Daisy',
        'DTSTART;VALUE=DATE:20261203',
        'END:VEVENT'
      );
    }
    manyEvents.push('END:VCALENDAR');
    const heavy = new File([manyEvents.join('\r\n')], 'heavy.ics', { type: 'text/calendar' });

    fireEvent.change(input, { target: { files: [heavy] } });
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        '“heavy.ics” has over 1,000 events, so it was not opened. Pick a smaller .ics or .cal file.'
      )
    );
    expect(screen.queryByRole('button', { name: /Create \d+ pairing/ })).toBeNull();
  });

  it('reports a slow calendar file instead of waiting forever', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { view } = renderModal();
    const input = view.container.querySelector('#calendar-import-file') as HTMLInputElement;
    const file = new File(['slow'], 'slow.ics', { type: 'text/calendar' });
    Object.defineProperty(file, 'text', {
      configurable: true,
      value: () => new Promise<string>(() => undefined),
    });

    fireEvent.change(input, { target: { files: [file] } });
    await act(async () => {
      vi.advanceTimersByTime(30_001);
    });

    expect(screen.getByRole('alert').textContent).toBe(
      '“slow.ics” took too long to read. Choose the calendar file again.'
    );
  });
});

describe('CalendarImportModal review refusals', () => {
  it('counts a row marked Skip and keeps it out of the confirmed pairings', async () => {
    const onCreateBreedings = vi.fn(async () => 1);
    renderModal({ initialIcsText: PAIRING_ICS, onCreateBreedings });

    const decision = screen.getByRole('group', { name: /Decision for/ });
    fireEvent.click(withinRadio(decision, 'Skip'));

    expect(screen.getByText('Skipped — counted at the end, never dropped.')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Create 0 pairings' }).hasAttribute('disabled')
    ).toBe(true);
    expect(onCreateBreedings).not.toHaveBeenCalled();
  });

  it('writes nothing and keeps the row when the host refuses the confirmed pairing', async () => {
    const onCreateBreedings = vi.fn(async () => {
      throw new Error('store refused');
    });
    renderModal({ initialIcsText: PAIRING_ICS, onCreateBreedings });

    fireEvent.click(screen.getByRole('button', { name: 'Create 1 pairing' }));

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain(
        'Nothing was written because the pairings could not be created. Try again.'
      )
    );
    expect(onCreateBreedings).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Copper Creek Buck x Daisy|bred Copper Creek Buck x Daisy/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Create 1 pairing' }).hasAttribute('disabled')).toBe(
      false
    );
  });

  it('reports when the host creates fewer records than confirmed and keeps the rest', async () => {
    const onCreateBreedings = vi.fn(async () => 0);
    renderModal({ initialIcsText: PAIRING_ICS, onCreateBreedings });

    fireEvent.click(screen.getByRole('button', { name: 'Create 1 pairing' }));

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain(
        'Created 0 of 1 breeding records.'
      )
    );
    expect(screen.getByRole('button', { name: 'Create 1 pairing' })).toBeTruthy();
  });

  it('reports a failed outdated-task clear and closes the ask', async () => {
    const task: WorkspaceTask = {
      id: 'task-old',
      title: 'Old chore',
      dueDateIso: '2020-01-01',
      completed: false,
      species: 'Rabbit',
      createdAt: '2020-01-01T00:00:00.000Z',
      updatedAt: '2020-01-01T00:00:00.000Z',
    } as WorkspaceTask;
    const onDeleteTask = vi.fn(async () => {
      throw new Error('delete failed');
    });
    renderModal({ tasks: [task], onDeleteTask });

    fireEvent.click(screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }));
    expect(screen.getByText(/Clear 1 outdated \(overdue\) task\? It will be deleted\./)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear 1 task' }));

    await waitFor(() =>
      expect(screen.getByText('Could not clear all outdated tasks. Try again.')).toBeTruthy()
    );
    expect(onDeleteTask).toHaveBeenCalledWith('task-old');
    expect(screen.queryByRole('group', { name: 'Confirm clear outdated tasks' })).toBeNull();
  });
});

function withinRadio(container: HTMLElement, labelText: string): HTMLInputElement {
  const label = Array.from(container.querySelectorAll('label')).find(
    (candidate) => candidate.textContent?.trim() === labelText
  );
  const input = label?.querySelector('input[type="radio"]');
  if (!(input instanceof HTMLInputElement)) {
    throw new Error(`radio ${labelText} was not found`);
  }
  return input;
}
