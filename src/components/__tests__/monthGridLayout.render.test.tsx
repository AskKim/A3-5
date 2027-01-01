// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The month grid fits a phone, and each day's event pill names the event in one
 * word there instead of showing a title cut in half.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/components/__tests__/monthGridLayout.render.test.tsx` — the narrow-width contract of the
 * shared `MonthGrid`. jsdom has no layout, so the assertions are on the classes that decide layout:
 * the grid keeps a floor wide enough for 16 px chips at every width, and every chip wraps its full
 * words with no truncation, ellipsis or line clamp.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MonthGrid, monthGridDayLabel, shortEventLabel } from '../calendar/MonthGrid';
import type { BreedingCalendarDayCell, BreedingCalendarEvent } from '../../domain/breedingCalendar';

const moonPhase = {
  dateIso: '2026-12-10',
  phaseId: 'full_moon' as const,
  emoji: '🌕',
  label: 'Full Moon',
  illuminationPercent: 100,
  ageDays: 14,
  isPrimaryQuarterDay: true,
  primaryQuarterId: 'full_moon' as const,
};

function dayCell(dayOfMonth: number, events: BreedingCalendarEvent[]): BreedingCalendarDayCell {
  return {
    dateIso: `2026-12-${String(dayOfMonth).padStart(2, '0')}`,
    dayOfMonth,
    inCurrentMonth: true,
    isToday: false,
    moonPhase,
    holidays: [],
    weather: null,
    events,
  };
}

function event(overrides: Partial<BreedingCalendarEvent>): BreedingCalendarEvent {
  return {
    id: 'ev-1',
    dateIso: '2026-12-10',
    kind: 'breeding_due',
    title: 'Due (Kindling): Cinnamon Hollow Ember',
    subtitle: 'Copper Creek Blaze × Cinnamon Hollow Ember',
    tone: 'terracotta',
    ...overrides,
  };
}

function renderWeek(events: BreedingCalendarEvent[]): void {
  const week = [dayCell(10, events), ...Array.from({ length: 6 }, (_, index) => dayCell(11 + index, []))];
  render(
    <MonthGrid
      weeks={[week]}
      selectedDateIso="2026-12-10"
      onSelectDate={() => {}}
      showMoonPhases
      temperatureUnit="F"
    />
  );
}

afterEach(() => cleanup());

describe('shortEventLabel', () => {
  it('names a breeding event by its kind and a chore by the first word of its title', () => {
    expect(shortEventLabel(event({ kind: 'breeding_due' }))).toBe('Due');
    expect(shortEventLabel(event({ kind: 'breeding_birth' }))).toBe('Birth');
    expect(shortEventLabel(event({ kind: 'breeding_wean' }))).toBe('Wean');
    expect(shortEventLabel(event({ kind: 'breeding_bred' }))).toBe('Bred');
    expect(shortEventLabel(event({ kind: 'show' }))).toBe('Show');
    expect(shortEventLabel(event({ kind: 'show_deadline' }))).toBe('Entry');
    expect(shortEventLabel(event({ kind: 'task', title: 'Place Nestbox: Cinnamon Hollow Ember' }))).toBe(
      'Nestbox'
    );
    expect(
      shortEventLabel(event({ kind: 'task', title: 'Pre-Kindling Health & Bedding Check: Ember' }))
    ).toBe('Precheck');
    expect(shortEventLabel(event({ kind: 'task', title: 'Pre-Kindling Health & Behavior Check: Ember' }))).toBe(
      'Precheck'
    );
    expect(shortEventLabel(event({ kind: 'task', title: 'Kindling: Ember' }))).toBe('Kindling');
    expect(shortEventLabel(event({ kind: 'task', title: 'Wean Kits: Ember' }))).toBe('Wean');
  });

  it('falls back to the kind word for a chore whose title opens with a colon', () => {
    expect(shortEventLabel(event({ kind: 'task', title: ': orphan title' }))).toBe('Task');
  });

  it('renders a one-word title once, so no text appears twice on the page', () => {
    renderWeek([event({ kind: 'task', title: 'Due' })]);
    expect(screen.getAllByText('Due')).toHaveLength(1);
  });
});

describe('day cell names', () => {
  it('names each day with its full date and its event count, never a bare number', () => {
    expect(monthGridDayLabel(dayCell(10, [event({})]))).toBe('Thu, December 10, 2026, 1 event');
    expect(monthGridDayLabel(dayCell(11, []))).toBe('Fri, December 11, 2026, no events');
    expect(monthGridDayLabel(dayCell(11, [event({}), event({ id: 'ev-2' })]))).toContain('2 events');
  });

  it('keeps the full holiday name in the cell accessible name', () => {
    const christmas = dayCell(25, []);
    christmas.holidays = [
      { id: 'christmas-2026', dateIso: '2026-12-25', name: 'Christmas Day', shortLabel: 'Christmas', category: 'holiday' },
    ];
    expect(monthGridDayLabel(christmas)).toBe('Fri, December 25, 2026, Christmas Day, no events');
  });

  it('gives every rendered cell that full-date label', () => {
    renderWeek([event({})]);
    const cells = [...document.querySelectorAll('button[aria-description]')];
    expect(cells).toHaveLength(7);
    for (const cell of cells) {
      const label = cell.getAttribute('aria-label') ?? '';
      expect(label).toMatch(/^[A-Z][a-z]{2}, [A-Z][a-z]+ \d{1,2}, 20\d\d, /);
    }
    const dueCell = cells.find((cell) => cell.getAttribute('aria-description') === '2026-12-10');
    expect(dueCell?.getAttribute('aria-label')).toBe('Thu, December 10, 2026, 1 event');
  });
});

describe('phone month grid', () => {
  it('keeps a grid floor wide enough for 16 px chips at every width', () => {
    renderWeek([]);
    const grid = document.querySelector('div.min-w-\\[760px\\]');
    expect(grid).not.toBeNull();
    expect(grid?.className).toContain('min-w-[760px]');
    expect(grid?.className).not.toContain('min-w-[560px]');
  });

  it('shows the full title once, wrapping with no truncation or line clamp', () => {
    const due = event({});
    renderWeek([due]);

    const fullTitle = screen.getByText(due.title);
    expect(screen.getAllByText(due.title)).toHaveLength(1);
    expect(fullTitle.className).not.toContain('hidden');

    const pill = fullTitle;
    expect(pill.getAttribute('title')).toBe(`${due.title} — ${due.subtitle}`);
    expect(pill.className).toContain('break-words');
    expect(pill.className).not.toContain('truncate');
    expect(pill.className).not.toContain('line-clamp');
    expect(pill.className).not.toContain('whitespace-nowrap');
  });

  it('wraps one-word and multi-word holiday labels inside their chip instead of clipping them', () => {
    const christmas = dayCell(25, []);
    christmas.holidays = [
      { id: 'christmas-2026', dateIso: '2026-12-25', name: 'Christmas Day', shortLabel: 'Christmas', category: 'holiday' },
    ];
    const solstice = dayCell(21, []);
    solstice.holidays = [
      { id: 'winter-2026', dateIso: '2026-12-21', name: 'Winter Solstice', shortLabel: 'Winter Solstice', category: 'seasonal' },
    ];
    render(
      <MonthGrid
        weeks={[[christmas, solstice]]}
        selectedDateIso="2026-12-25"
        onSelectDate={() => {}}
        showMoonPhases
        temperatureUnit="F"
      />
    );
    for (const [label, title, aria] of [
      ['Christmas', 'Christmas Day', 'Fri, December 25, 2026, Christmas Day, no events'],
      ['Winter Solstice', 'Winter Solstice', null],
    ] as const) {
      const chip = screen.getByText(label);
      expect(chip.className).toContain('break-words');
      expect(chip.className).not.toContain('whitespace-nowrap');
      expect(chip.className).not.toContain('text-ellipsis');
      expect(chip.className).not.toContain('line-clamp');
      expect(chip.getAttribute('title')).toBe(title);
      if (aria) {
        const cell = chip.closest('button');
        expect(cell?.getAttribute('aria-label')).toBe(aria);
      }
    }
  });
});
