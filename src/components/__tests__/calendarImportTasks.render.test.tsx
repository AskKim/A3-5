// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A real phone calendar holds pairings and chores side by side. The review shows
 * both, writes nothing until the keeper presses Create, and then writes exactly the rows it listed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Render guards for the Dated tasks half of `CalendarImportModal` (T2-04d): the task list, the
 * per-row Create/Skip answers, the bulk answers, the duplicate that starts on Skip, and the safe
 * write path — no `onCreateTasks` call before Create.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalendarImportModal, type CalendarImportApplyRow } from '../CalendarImportModal';
import type { CalendarImportTaskApplyRow } from '../calendarImportWrite';
import {
  createEmptyAnimal,
  type SpeciesProfile,
  type WorkspaceTask,
} from '../../domain/models';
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

/** One pairing, one chore, one chore the herd already has, and one entry with no readable date. */
const MIXED_ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:e-1',
  'SUMMARY:RAB - bred Copper Creek Buck x Daisy',
  'DTSTART;VALUE=DATE:20261203',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:e-2',
  'SUMMARY:Palpation Check: Daisy',
  'DTSTART;VALUE=DATE:20261217',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:e-3',
  'SUMMARY:Wean Kits: Daisy',
  'DTSTART;VALUE=DATE:20270131',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:e-4',
  'SUMMARY:Not a date',
  'DTSTART:not-a-date',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\\r\\n');

const savedWeanTask: WorkspaceTask = {
  id: 'saved-wean',
  species: 'Rabbit',
  title: 'Wean Kits',
  category: 'Weaning',
  priority: 'Normal',
  startDateIso: '',
  dueDateIso: '2027-01-31',
  linkedAnimalId: 'a-doe',
  linkedAnimalName: 'Daisy',
  linkedBreedingId: '',
  completed: false,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

function renderMixed() {
  const onCreateBreedings = vi.fn(async (_rows: CalendarImportApplyRow[]) => 1);
  const onCreateTasks = vi.fn(async (rows: CalendarImportTaskApplyRow[]) => rows.length);
  render(
    <CalendarImportModal
      open
      onClose={vi.fn()}
      speciesProfiles={profiles}
      animals={animals}
      settings={settings}
      initialIcsText={MIXED_ICS}
      todayIso="2026-12-31"
      tasks={[savedWeanTask]}
      onCreateBreedings={onCreateBreedings}
      onCreateTasks={onCreateTasks}
    />
  );
  return { onCreateBreedings, onCreateTasks };
}

afterEach(cleanup);

describe('CalendarImportModal dated tasks', () => {
  it('lists the chore beside the pairing, keeps the saved chore on Skip, and writes nothing yet', () => {
    const { onCreateBreedings, onCreateTasks } = renderMixed();

    const text = document.body.textContent || '';
    expect(text).toContain('Dated tasks (1 ready of 2)');
    expect(text).toContain('Palpation Check');
    expect(text).toContain('Wean Kits');
    expect(text).toContain('A task with this title is already on this day.');
    expect(text).toContain('Create 1 pairing and 1 task');

    // The whole review is a decision, never a write: nothing has been handed to either writer.
    expect(onCreateBreedings).not.toHaveBeenCalled();
    expect(onCreateTasks).not.toHaveBeenCalled();
  });

  it('writes the confirmed pairing and the confirmed chore, and counts both', async () => {
    const { onCreateBreedings, onCreateTasks } = renderMixed();

    fireEvent.click(screen.getByRole('button', { name: 'Create 1 pairing and 1 task' }));

    await waitFor(() => expect(onCreateTasks).toHaveBeenCalledTimes(1));
    expect(onCreateBreedings).toHaveBeenCalledTimes(1);
    const taskRows = onCreateTasks.mock.calls[0][0];
    expect(taskRows).toHaveLength(1);
    expect(taskRows[0]).toMatchObject({
      title: 'Palpation Check',
      speciesName: 'Rabbit',
      dueDateIso: '2026-12-17',
      linkedAnimalId: 'a-doe',
      existingTaskId: '',
    });
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain(
        'Created 1 breeding record and created 1 task.'
      )
    );
  });

  it('Skip all leaves the tasks out of the write and says so', async () => {
    const { onCreateTasks } = renderMixed();

    fireEvent.click(screen.getByRole('button', { name: 'Skip all' }));
    expect(document.body.textContent).toContain('Create 1 pairing');

    fireEvent.click(screen.getByRole('button', { name: 'Create 1 pairing' }));
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain('Created 1 breeding record.')
    );
    expect(onCreateTasks).not.toHaveBeenCalled();
  });

  it('Select new picks the chore the herd does not have and leaves the saved one on Skip', () => {
    renderMixed();

    fireEvent.click(screen.getByRole('button', { name: 'Select new' }));
    expect(document.body.textContent).toContain('Dated tasks (1 ready of 2)');
    expect(document.body.textContent).toContain('Create 1 pairing and 1 task');
  });

  it('keeps the task list read-only when the host injects no task writer', () => {
    render(
      <CalendarImportModal
        open
        onClose={vi.fn()}
        speciesProfiles={profiles}
        animals={animals}
        settings={settings}
        initialIcsText={MIXED_ICS}
        todayIso="2026-12-31"
        tasks={[savedWeanTask]}
        onCreateBreedings={vi.fn(async () => 1)}
      />
    );

    // The list still shows what was read, but the button promises only the pairing it can write.
    expect(document.body.textContent).toContain('Palpation Check');
    expect(document.body.textContent).toContain('Create 1 pairing');
    expect(document.body.textContent).not.toContain('Create 1 pairing and');
  });
});
