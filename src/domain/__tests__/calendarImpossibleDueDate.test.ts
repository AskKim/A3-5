/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Regression: the calendar exporters checked only the shape of a due date (`YYYY-MM-DD`), so a task
 * carrying an impossible date exported `DTSTART:20261301T080000` / `DTSTART:20260230T080000` — an
 * iCalendar value no client can parse, which silently drops the chore instead of reporting it.
 */

import { describe, expect, it } from 'vitest';
import {
  buildExternalCalendarWebUrls,
  buildGoogleCalendarEventPayload,
  buildIcsCalendarForTasks,
} from '../calendarExport';
import type { WorkspaceTask } from '../models';

const NOW = '2026-06-01T12:00:00.000Z';

function task(dueDateIso: string, overrides: Partial<WorkspaceTask> = {}): WorkspaceTask {
  return {
    id: 'task-1',
    species: 'Rabbit',
    title: 'Nestbox check',
    category: 'Care',
    priority: 'Normal',
    dueDateIso,
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  } as WorkspaceTask;
}

describe('calendar exporters: an impossible due date is not an event', () => {
  it('refuses a month 13 date instead of emitting DTSTART:20261301', () => {
    expect(buildIcsCalendarForTasks([task('2026-13-01')], undefined, 'WS')).toBeNull();
  });

  it('refuses February 30 instead of emitting DTSTART:20260230', () => {
    expect(buildIcsCalendarForTasks([task('2026-02-30')], undefined, 'WS')).toBeNull();
  });

  it('keeps the events around an impossible one', () => {
    const ics = buildIcsCalendarForTasks(
      [task('2026-13-01'), task('2026-06-02', { id: 'task-2', title: 'Real chore' })],
      undefined,
      'WS'
    );
    expect(ics).not.toBeNull();
    const content = ics!.icsContent;
    expect(content).toContain('DTSTART:20260602');
    expect(content).not.toContain('20261301');
    expect(frontEventCount(content)).toBe(1);
  });

  it('keeps the same guard on the online calendar paths', () => {
    expect(buildGoogleCalendarEventPayload(task('2026-13-01'))).toBeNull();
    expect(buildExternalCalendarWebUrls(task('2026-02-30'))).toBeNull();
  });

  it('still exports a real leap day and its neighbours', () => {
    for (const iso of ['2024-02-29', '2028-02-29', '2026-02-28', '2026-12-31', '2026-01-01']) {
      const ics = buildIcsCalendarForTasks([task(iso)], undefined, 'WS');
      expect(ics, iso).not.toBeNull();
      expect(ics!.icsContent).toContain(`DTSTART:${iso.replace(/-/g, '')}`);
    }
  });

  it('still rejects a date that is not zero-padded', () => {
    expect(buildIcsCalendarForTasks([task('2026-1-5')], undefined, 'WS')).toBeNull();
  });
});

function frontEventCount(content: string): number {
  return (content.match(/BEGIN:VEVENT/g) || []).length;
}
