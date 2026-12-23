// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Calendar shows a month of shows and entry deadlines, open chores and
 * breedings on the shared month grid; the agenda lists the same month in date order; and a show name
 * opens the Shows screen only while that module is on. It writes nothing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/components/__tests__/calendarScreen.render.test.tsx` — the `calendar` screen's own suite.
 * Fixtures come from the compact sample snapshot, so the events under test are what
 * `buildBreedingCalendarMonth` makes of real records.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalendarScreen } from '../CalendarScreen';
import { setSandboxModuleOverride } from '../../app/moduleHiderIds';
import type { BreedingRecord, ShowEvent, WorkspaceTask } from '../../domain/models';
import { formatReadableDate, todayDateIso } from '../../domain/models';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';

const snapshot = makeCompactSampleSnapshot();
const species = snapshot.speciesProfiles[0];
const baseData = activeDataFrom(snapshot, species.name);
const today = todayDateIso();
const monthKey = today.slice(0, 7);
const timestamps = { createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };

function dateInMonth(day: number): string {
  return `${monthKey}-${String(day).padStart(2, '0')}`;
}

/** The day cell's accessible name is its day number; the full date is its `aria-description`. */
function dayCell(day: number): HTMLElement {
  const cell = screen
    .getAllByRole('button')
    .find((button) => button.getAttribute('aria-description') === dateInMonth(day));
  if (!cell) throw new Error(`No day cell for ${dateInMonth(day)}`);
  return cell;
}

function showFixture(id: string, name: string, day: number): ShowEvent {
  return {
    id,
    species: species.name,
    name,
    location: 'Fairgrounds',
    sanctioningBody: 'ARBA',
    eventDateIso: dateInMonth(day),
    entryDeadlineIso: '',
    enteredAnimalIds: [],
    notes: '',
    ...timestamps,
  };
}

function taskFixture(id: string, title: string, day: number): WorkspaceTask {
  return {
    ...baseData.tasks[0],
    id,
    species: species.name,
    title,
    category: 'Care',
    priority: 'Normal',
    dueDateIso: dateInMonth(day),
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    ...timestamps,
  };
}

function renderCalendar(options?: {
  shows?: ShowEvent[];
  tasks?: WorkspaceTask[];
  breedings?: BreedingRecord[];
}) {
  const onOpenShow = vi.fn();
  render(
    <CalendarScreen
      speciesProfile={species}
      shows={options?.shows ?? []}
      tasks={options?.tasks ?? []}
      breedings={options?.breedings ?? []}
      animals={baseData.animals}
      settings={snapshot.settings}
      today={today}
      onBackToHub={vi.fn()}
      onOpenShow={onOpenShow}
    />
  );
  return { onOpenShow };
}

afterEach(() => {
  cleanup();
  setSandboxModuleOverride('shows', null);
  vi.clearAllMocks();
});

describe('CalendarScreen month view', () => {
  it('renders the month grid with shows, chores and their counts', () => {
    renderCalendar({
      shows: [showFixture('show-cal-one', 'Spring Classic', 12)],
      tasks: [taskFixture('task-cal-one', 'Nestbox check', 9)],
    });

    expect(screen.getByRole('heading', { name: `Calendar — ${species.name}` })).toBeTruthy();
    for (const day of ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']) {
      expect(screen.getByText(day)).toBeTruthy();
    }
    expect(screen.getByText(/^Shows:/).textContent).toContain('1');
    expect(screen.getByText(/^Tasks:/).textContent).toContain('1');
    // Scoped to the cells: the selected-day panel repeats today's events, so a bare query also
    // matches it on the day the fixture happens to land on today.
    expect(within(dayCell(12)).getByText('Show: Spring Classic')).toBeTruthy();
    expect(within(dayCell(9)).getByText('Nestbox check')).toBeTruthy();
  });

  it('shows the selected day in the day panel', () => {
    renderCalendar({ shows: [showFixture('show-cal-day', 'County Fair', 15)] });

    fireEvent.click(dayCell(15));
    const dayPanel = screen.getByRole('complementary', { name: 'Selected day' });
    expect(within(dayPanel).getByText('Show: County Fair')).toBeTruthy();
  });

  it('brings the selected day panel fully into view after a day tap, and leaves desktop scroll alone', () => {
    const rect = (top: number, bottom: number): DOMRect => ({
      top,
      bottom,
      height: bottom - top,
      width: 366,
      left: 12,
      right: 378,
      x: 12,
      y: top,
      toJSON: () => ({}),
    });
    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'Mobile Bottom Navigation');
    document.body.appendChild(nav);
    const header = document.createElement('header');
    header.className = 'sticky top-0';
    document.body.appendChild(header);
    const originalHeight = Object.getOwnPropertyDescriptor(window, 'innerHeight');
    const originalRaf = Object.getOwnPropertyDescriptor(window, 'requestAnimationFrame');
    const scrolled = { y: 0 };
    Object.defineProperty(window, 'scrollY', { configurable: true, get: () => scrolled.y });
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const frames: FrameRequestCallback[] = [];
    Object.defineProperty(window, 'requestAnimationFrame', {
      configurable: true,
      writable: true,
      value: (callback: FrameRequestCallback) => {
        frames.push(callback);
        return frames.length;
      },
    });

    try {
      renderCalendar({ shows: [showFixture('show-cal-scroll', 'County Fair', 15)] });
      const dayPanel = screen.getByRole('complementary', { name: 'Selected day' });
      vi.spyOn(dayPanel, 'getBoundingClientRect').mockReturnValue(rect(930, 1162));
      vi.spyOn(nav, 'getBoundingClientRect').mockReturnValue(rect(788, 844));
      vi.spyOn(header, 'getBoundingClientRect').mockReturnValue(rect(0, 56));
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });

      fireEvent.click(dayCell(15));
      while (frames.length) frames.shift()?.(0);
      // Phone: the panel bottom 1162 must sit 8 px above the bottom nav at 788, so scroll by 382.
      expect(scrollTo).toHaveBeenCalledWith({ top: 382, left: 0, behavior: 'auto' });

      // Desktop: the panel already fits between the header and the viewport bottom, so no scroll.
      scrollTo.mockClear();
      frames.length = 0;
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
      vi.spyOn(nav, 'getBoundingClientRect').mockReturnValue(rect(0, 0));
      vi.spyOn(dayPanel, 'getBoundingClientRect').mockReturnValue(rect(336, 568));
      fireEvent.click(dayCell(15));
      while (frames.length) frames.shift()?.(0);
      expect(scrollTo).not.toHaveBeenCalled();
    } finally {
      scrollTo.mockRestore();
      if (originalHeight) Object.defineProperty(window, 'innerHeight', originalHeight);
      if (originalRaf) {
        Object.defineProperty(window, 'requestAnimationFrame', originalRaf);
      } else {
        Reflect.deleteProperty(window, 'requestAnimationFrame');
      }
      nav.remove();
      header.remove();
    }
  });

  it('moves to the previous and next month', () => {
    renderCalendar();
    const label = () => screen.getByText(/^\w+ \d{4}$/).textContent;

    const first = label();
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(label()).not.toBe(first);
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(label()).toBe(first);
  });

  it('highlights the first day of the new month and shows it in the day panel', () => {
    renderCalendar();
    const nextMonth = new Date(
      Date.UTC(Number(monthKey.slice(0, 4)), Number(monthKey.slice(5, 7)), 1)
    );
    const nextFirst = `${nextMonth.getUTCFullYear()}-${String(nextMonth.getUTCMonth() + 1).padStart(2, '0')}-01`;

    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));

    const pressedDays = screen
      .getAllByRole('button')
      .filter(
        (button) =>
          button.hasAttribute('aria-description') && button.getAttribute('aria-pressed') === 'true'
      );
    expect(pressedDays.map((button) => button.getAttribute('aria-description'))).toEqual([
      nextFirst,
    ]);
    const dayPanel = screen.getByRole('complementary', { name: 'Selected day' });
    expect(within(dayPanel).getByRole('heading').textContent).toBe(formatReadableDate(nextFirst));
  });

  it('opens the Shows screen from a show name only while the shows module is on', () => {
    const show = showFixture('show-cal-open', 'State Show', 20);
    const { onOpenShow } = renderCalendar({ shows: [show] });

    // `shows` ships active, so hide it to prove the calendar reads the switch either way.
    setSandboxModuleOverride('shows', 'hidden');
    fireEvent.click(dayCell(20));
    const dayPanel = screen.getByRole('complementary', { name: 'Selected day' });
    expect(within(dayPanel).queryByRole('button', { name: 'Show: State Show' })).toBeNull();
    expect(within(dayPanel).getByText('Show: State Show')).toBeTruthy();

    setSandboxModuleOverride('shows', 'active');
    cleanup();
    const reopened = renderCalendar({ shows: [show] });
    fireEvent.click(dayCell(20));
    fireEvent.click(
      within(screen.getByRole('complementary', { name: 'Selected day' })).getByRole('button', {
        name: 'Show: State Show',
      })
    );
    expect(reopened.onOpenShow).toHaveBeenCalledTimes(1);
    expect(onOpenShow).not.toHaveBeenCalled();
  });
});

describe('CalendarScreen agenda view', () => {
  it('lists the month in date order with the entry deadline', () => {
    renderCalendar({
      shows: [
        showFixture('show-agenda-late', 'Autumn Show', 22),
        {
          ...showFixture('show-agenda-early', 'Spring Classic', 3),
          entryDeadlineIso: dateInMonth(1),
        },
      ],
      tasks: [taskFixture('task-agenda-one', 'Weigh kits', 10)],
    });

    fireEvent.click(screen.getByRole('button', { name: 'Agenda' }));
    const agenda = screen.getByRole('region', { name: 'Month agenda' });
    const rows = within(agenda).getAllByText(/^(Show:|Entry Deadline:|Weigh kits)/);
    expect(rows.map((row) => row.textContent)).toEqual([
      'Entry Deadline: Spring Classic',
      'Show: Spring Classic',
      'Weigh kits',
      'Show: Autumn Show',
    ]);
  });

  it('says plainly when the day or the month holds nothing, and what to add', () => {
    renderCalendar();
    expect(
      screen.getByText(
        `Nothing dated for ${species.name} on this day. Add a show, task, or breeding to put it on the calendar.`
      )
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Agenda' }));
    expect(
      screen.getByText(
        new RegExp(
          `Nothing dated in .* for ${species.name}\\. Add a show, task, or breeding to put it on the calendar\\.`
        )
      )
    ).toBeTruthy();
  });
});
