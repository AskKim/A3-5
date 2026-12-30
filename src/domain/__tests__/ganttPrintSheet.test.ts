/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the printable Gantt wall sheet clips events to the window edges,
 * drops events wholly outside it, honors 14-day and 30-day bounds, and stays correct across a
 * leap day.
 * PART 2 — FOR AI / DEVELOPERS: Focused unit tests for `buildGanttPrintWindow` and
 * `buildGanttPrintSheetHtml` in `src/domain/ganttPrintSheet.ts`.
 */

import { describe, expect, it } from 'vitest';
import {
  buildGanttPrintSheetHtml,
  buildGanttPrintWindow,
  type GanttPrintEvent,
} from '../ganttPrintSheet';

function event(
  id: string,
  startIso: string,
  endIso?: string,
  label = `Task ${id}`
): GanttPrintEvent {
  return { id, label, startIso, endIso };
}

describe('buildGanttPrintWindow', () => {
  it('clips bars across both window edges and drops events wholly outside', () => {
    const events = [
      event('before', '2026-12-20', '2026-12-28'),
      event('left-clip', '2026-12-26', '2026-12-31'),
      event('inside', '2027-01-02', '2027-01-04'),
      event('right-clip', '2027-01-09', '2027-01-20'),
      event('after', '2027-01-13', '2027-01-15'),
    ];

    const result = buildGanttPrintWindow({ events, startIso: '2026-12-29', days: 14 });

    expect(result.startIso).toBe('2026-12-29');
    expect(result.endIso).toBe('2027-01-11');
    expect(result.bars.map((bar) => bar.id)).toEqual(['left-clip', 'inside', 'right-clip']);

    const left = result.bars[0];
    expect(left.startOffsetDays).toBe(0);
    expect(left.spanDays).toBe(3);
    expect(left.startIso).toBe('2026-12-29');
    expect(left.endIso).toBe('2026-12-31');
    expect(left.clippedStart).toBe(true);
    expect(left.clippedEnd).toBe(false);

    const inside = result.bars[1];
    expect(inside.startOffsetDays).toBe(4);
    expect(inside.spanDays).toBe(3);
    expect(inside.clippedStart).toBe(false);
    expect(inside.clippedEnd).toBe(false);
    expect(inside.dateRangeText).toBe('Jan 2, 2027 – Jan 4, 2027');

    const right = result.bars[2];
    expect(right.startOffsetDays).toBe(11);
    expect(right.spanDays).toBe(3);
    expect(right.startIso).toBe('2027-01-09');
    expect(right.endIso).toBe('2027-01-11');
    expect(right.clippedStart).toBe(false);
    expect(right.clippedEnd).toBe(true);
  });

  it('does not let a 14-day window include day 15 and lets the 30-day window include day 30', () => {
    const events = [event('day14', '2027-01-11'), event('day15', '2027-01-12'), event('day30', '2027-01-27')];

    const twoWeeks = buildGanttPrintWindow({ events, startIso: '2026-12-29', days: 14 });
    expect(twoWeeks.endIso).toBe('2027-01-11');
    expect(twoWeeks.bars.map((bar) => bar.id)).toEqual(['day14']);

    const thirty = buildGanttPrintWindow({ events, startIso: '2026-12-29', days: 30 });
    expect(thirty.endIso).toBe('2027-01-27');
    expect(thirty.bars.map((bar) => bar.id)).toEqual(['day14', 'day15', 'day30']);
    const last = thirty.bars[2];
    expect(last.startOffsetDays).toBe(29);
    expect(last.spanDays).toBe(1);
  });

  it('handles a leap-year February without shifting day offsets', () => {
    const events = [
      event('leap-day', '2028-02-29', '2028-03-01'),
      event('march', '2028-03-01'),
    ];
    const result = buildGanttPrintWindow({ events, startIso: '2028-02-28', days: 14 });

    expect(result.endIso).toBe('2028-03-12');
    expect(result.bars[0].startOffsetDays).toBe(1);
    expect(result.bars[0].spanDays).toBe(2);
    expect(result.bars[0].startIso).toBe('2028-02-29');
    expect(result.bars[0].endIso).toBe('2028-03-01');
    expect(result.bars[1].startOffsetDays).toBe(2);
  });

  it('sorts chronologically, treats an omitted end as one day, and skips invalid dates', () => {
    const events = [
      event('late', '2027-01-05'),
      event('early', '2026-12-30'),
      event('bad', '2027-02-29'),
      event('same-day-late', '2026-12-30', '2027-01-02'),
    ];
    const result = buildGanttPrintWindow({ events, startIso: '2026-12-29', days: 14 });

    expect(result.bars.map((bar) => bar.id)).toEqual(['early', 'same-day-late', 'late']);
    expect(result.bars[0].spanDays).toBe(1);
    expect(result.bars[0].dateRangeText).toBe('Dec 30, 2026');
    expect(result.bars[1].spanDays).toBe(4);
  });
});

describe('buildGanttPrintSheetHtml', () => {
  it('builds a black-and-white sheet with every label and text date and no truncation classes', () => {
    const sheet = buildGanttPrintSheetHtml({
      events: [
        event('a', '2026-12-26', '2027-01-02', 'A very long task title that must never be cut off on paper'),
      ],
      startIso: '2026-12-29',
      days: 30,
      speciesName: 'Rabbit',
      workspaceName: 'Home Barn',
      printedOnIso: '2026-12-29',
    });

    expect(sheet.empty).toBe(false);
    expect(sheet.title).toBe('Gantt Wall Schedule — Rabbit (30-Day)');
    expect(sheet.html).toContain('A very long task title that must never be cut off on paper');
    expect(sheet.html).toContain('Dec 29, 2026 – Jan 2, 2027');
    expect(sheet.html).toContain('size: letter landscape');
    expect(sheet.html).toContain('repeating-linear-gradient');
    expect(sheet.html).not.toContain('text-overflow: ellipsis');
    expect(sheet.html).not.toContain('truncate');
  });

  it('prints a clean empty state when nothing is in the window', () => {
    const sheet = buildGanttPrintSheetHtml({
      events: [event('old', '2026-01-01')],
      startIso: '2026-12-29',
      days: 14,
      speciesName: 'Rabbit',
      printedOnIso: '2026-12-29',
    });

    expect(sheet.empty).toBe(true);
    expect(sheet.html).toContain('No scheduled tasks in this 2-week window');
  });
});
