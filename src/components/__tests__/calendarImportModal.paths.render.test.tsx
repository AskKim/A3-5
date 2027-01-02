// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Calendar import modal limits and error paths: seed size/line/event caps, file picker size,
 * read failures, timeout, stale reads, clear-task failures, keep-tasks cancel and apply failures.
 */

import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalendarImportModal, type CalendarImportApplyRow } from '../CalendarImportModal';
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
const ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:e-1',
  'SUMMARY:RAB - bred Copper Creek Buck x Daisy',
  'DTSTART;VALUE=DATE:20261203',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

function Harness({ onCreateBreedings }: { onCreateBreedings?: (rows: CalendarImportApplyRow[]) => Promise<number> }) {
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
        Open calendar import
      </button>
      <button type="button" onClick={() => setSeed(ICS)}>
        Open sample calendar
      </button>
      <CalendarImportModal
        open={open}
        onClose={() => setOpen(false)}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialIcsText={seed}
        onCreateBreedings={onCreateBreedings}
      />
    </>
  );
}

function openDialog() {
  fireEvent.click(screen.getByRole('button', { name: 'Open calendar import' }));
  return screen.findByRole('dialog');
}

function pickFile(file: File) {
  const input = screen.getByLabelText(/Calendar file \(\.ics, \.cal\)/) as HTMLInputElement;
  fireEvent.change(input, { target: { files: [file] } });
  return input;
}

function task(id: string, dueDateIso: string): WorkspaceTask {
  return {
    id,
    species: 'Rabbit',
    title: 'Scrub water bottles',
    category: 'Care',
    priority: 'Normal',
    dueDateIso,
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
  vi.useRealTimers();
});

describe('CalendarImportModal seed limits', () => {
  it('refuses an oversized seed calendar and names the reason', () => {
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialIcsText={'x'.repeat(2 * 1024 * 1024 + 1)}
      />
    );
    expect(screen.getByRole('alert').textContent).toContain(
      '“Sample calendar” is over the 2 MB calendar file limit. Pick a smaller .ics or .cal file.'
    );
  });

  it('refuses a seed with too many lines or too many events', () => {
    const manyLines = Array.from({ length: 10001 }, (_, i) => `LINE${i}`).join('\n');
    const { rerender } = render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialIcsText={manyLines}
      />
    );
    expect(screen.getByRole('alert').textContent).toContain(
      'has over 10,000 lines, so it was not opened.'
    );

    const manyEvents = Array.from({ length: 1001 }, () => 'BEGIN:VEVENT').join('\r\n');
    rerender(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialIcsText={manyEvents}
      />
    );
    expect(screen.getByRole('alert').textContent).toContain(
      'has over 1,000 events, so it was not opened.'
    );
  });

  it('refuses a fetched account list over 1,000 events and defaults missing source ids', async () => {
    const many = Array.from({ length: 1001 }, (_, i) => ({
      id: `e-${i}`,
      summary: 'Vet visit',
      dateIso: '2026-12-03',
    }));
    const { unmount } = render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialEvents={many}
      />
    );
    expect(screen.getByRole('alert').textContent).toContain(
      '“Google Calendar” has over 1,000 events, so it was not opened.'
    );
    unmount();

    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialEvents={[
          { id: '', summary: 'RAB - bred Copper Creek Buck x Daisy', dateIso: '2026-12-03' },
        ]}
      />
    );
    expect(await screen.findByText('RAB - bred Copper Creek Buck x Daisy')).toBeTruthy();
    expect(screen.getByText(/entry in Google Calendar/)).toBeTruthy();
  });
});

describe('CalendarImportModal file reads', () => {
  it('refuses an oversized picked file and reports a failed read', async () => {
    render(<Harness />);
    await openDialog();

    const big = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'big.ics', {
      type: 'text/calendar',
    });
    pickFile(big);
    expect(
      await screen.findByText('“big.ics” is over the 2 MB calendar file limit. Pick a smaller .ics or .cal file.')
    ).toBeTruthy();

    const broken = new File([''], 'broken.ics', { type: 'text/calendar' });
    Object.defineProperty(broken, 'text', {
      value: () => Promise.reject(new Error('disk unreadable')),
    });
    pickFile(broken);
    expect(
      await screen.findByText(
        'Could not read “broken.ics”. Choose another calendar file, or check that this one is a .ics or .cal export.'
      )
    ).toBeTruthy();
  });

  it('times out a stuck file read after 30 seconds', async () => {
    vi.useFakeTimers();
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Open calendar import' }));
    const slow = new File([''], 'slow.ics', { type: 'text/calendar' });
    Object.defineProperty(slow, 'text', { value: () => new Promise<string>(() => {}) });
    pickFile(slow);
    expect(screen.getByText(/Reading slow\.ics/)).toBeTruthy();

    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    expect(screen.getByRole('alert').textContent).toBe(
      '“slow.ics” took too long to read. Choose the calendar file again.'
    );
    expect(screen.queryByText(/Reading slow\.ics/)).toBeNull();
  });

  it('refuses read text over the caps and ignores an older read when a newer file finishes first', async () => {
    render(<Harness />);
    await openDialog();

    const manyLines = new File(
      [Array.from({ length: 10001 }, (_, i) => `LINE${i}`).join('\n')],
      'lines.ics',
      { type: 'text/calendar' }
    );
    pickFile(manyLines);
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('has over 10,000 lines');

    const manyEvents = new File(
      [Array.from({ length: 1001 }, () => 'BEGIN:VEVENT').join('\r\n')],
      'events.ics',
      { type: 'text/calendar' }
    );
    pickFile(manyEvents);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('has over 1,000 events'));

    // Start a slow read, then replace it with a fast one; the slow result must be ignored.
    let resolveSlow: ((text: string) => void) | undefined;
    const slow = new File([''], 'first.ics', { type: 'text/calendar' });
    Object.defineProperty(slow, 'text', {
      value: () =>
        new Promise<string>((resolve) => {
          resolveSlow = resolve;
        }),
    });
    pickFile(slow);
    expect(screen.getByText(/Reading first\.ics/)).toBeTruthy();

    pickFile(new File([ICS], 'second.ics', { type: 'text/calendar' }));
    expect(await screen.findByText(/entry in second\.ics/)).toBeTruthy();

    await act(async () => {
      resolveSlow?.(
        ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'SUMMARY:Vet visit', 'DTSTART;VALUE=DATE:20261204', 'END:VEVENT', 'END:VCALENDAR'].join(
          '\r\n'
        )
      );
    });
    expect(screen.getByText(/entry in second\.ics/)).toBeTruthy();
    expect(screen.getByText('RAB - bred Copper Creek Buck x Daisy')).toBeTruthy();
  });

  it('does nothing when the picker change carries no file', async () => {
    render(<Harness />);
    await openDialog();
    const input = screen.getByLabelText(/Calendar file \(\.ics, \.cal\)/) as HTMLInputElement;
    fireEvent.change(input, { target: { files: [] } });
    expect(screen.queryByText(/Reading /)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('CalendarImportModal task clearing and apply', () => {
  it('deletes outdated tasks one at a time when no batch delete is given, and keeps them on cancel', async () => {
    const onDeleteTask = vi.fn(async () => undefined);
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        todayIso="2026-12-16"
        tasks={[task('old-1', '2026-12-01')]}
        onDeleteTask={onDeleteTask}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }));
    expect(screen.getByText('Clear 1 outdated (overdue) task? It will be deleted.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Keep tasks' }));
    expect(screen.queryByRole('group', { name: 'Confirm clear outdated and overdue tasks' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear 1 task' }));
    await waitFor(() => expect(onDeleteTask).toHaveBeenCalledWith('old-1'));
    expect(await screen.findByText('Cleared 1 outdated task.')).toBeTruthy();
  });

  it('reports a failed task clear', async () => {
    const onDeleteTasks = vi.fn(async () => {
      throw new Error('delete failed');
    });
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        todayIso="2026-12-16"
        tasks={[task('old-1', '2026-12-01')]}
        onDeleteTasks={onDeleteTasks}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear 1 task' }));
    expect(await screen.findByText('Could not clear all outdated tasks. Try again.')).toBeTruthy();
  });

  it('disables the clear button when no delete handler is supplied', () => {
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        todayIso="2026-12-16"
        tasks={[task('old-1', '2026-12-01')]}
      />
    );
    const button = screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it('reports a failed apply and a zero-created result', async () => {
    const onCreateBreedings = vi
      .fn<(rows: CalendarImportApplyRow[]) => Promise<number>>()
      .mockRejectedValueOnce(new Error('write failed'))
      .mockResolvedValueOnce(0);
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
    expect(
      await screen.findByText('Nothing was written because the pairings could not be created. Try again.')
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Create 1 pairing' }));
    expect(await screen.findByText('Created 0 of 1 breeding records.')).toBeTruthy();
  });
});
