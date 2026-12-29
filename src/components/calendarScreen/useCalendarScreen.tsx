/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Calendar screen's state hook: month navigation, selected day, category filters, moon and weather options, and derived weeks.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Builds the calendar month from shows, tasks and breedings and returns `CalendarScreenState`.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { filterCalendarEvents, loadDisabledCalendarCategories, saveCalendarFilterPrefs, type CalendarCategoryId } from '../../domain/calendarFilters';
import { type BreedingCalendarEvent, buildBreedingCalendarMonth, shiftMonthKey } from '../../domain/breedingCalendar';
import { bringSelectedDayPanelIntoView, type CalendarScreenProps, type CalendarView } from './shared';

export function useCalendarScreen({
  speciesProfile,
  shows,
  tasks,
  breedings,
  animals,
  settings,
  today,
  onBackToHub,
  onOpenShow,
  onOpenTask,
  onOpenBreeding,
  onAddTaskForDate,
  onOpenShowScreen,
  onAddShow,
  onOpenTasks,
  onAddTask,
  onOpenTasksScreen,
  onAddBreeding,
  onOpenBreedings,
  onOpenBreedingScreen,
  onGoToHerd,
  onOpenHerd,
}: CalendarScreenProps) {
  const openShow = onOpenShow ?? onOpenShowScreen ?? onAddShow;
  const openTask = onOpenTasks ?? onOpenTask ?? onAddTask ?? onOpenTasksScreen;
  const openBreeding = onOpenBreeding ?? onAddBreeding ?? onOpenBreedings ?? onOpenBreedingScreen;
  const openHerd = onGoToHerd ?? onOpenHerd;
  void openHerd;
  const todayMonthKey = today.slice(0, 7);
  const [monthKey, setMonthKey] = useState(todayMonthKey);
  const [selectedDateIso, setSelectedDateIso] = useState(today);
  const dayPanelRef = useRef<HTMLElement | null>(null);
  const selectDay = (dateIso: string) => {
    setSelectedDateIso(dateIso);
    bringSelectedDayPanelIntoView(dayPanelRef.current);
  };
  const moveMonth = (delta: number) => {
    const nextMonthKey = shiftMonthKey(monthKey, delta);
    setMonthKey(nextMonthKey);
    setSelectedDateIso(nextMonthKey === todayMonthKey ? today : `${nextMonthKey}-01`);
  };
  const [view, setView] = useState<CalendarView>('month');
  const [showMoonPhases, setShowMoonPhases] = useState(true);
  const [showHolidays, setShowHolidays] = useState(true);

  const model = useMemo(() => buildBreedingCalendarMonth({ monthKey, speciesProfile, breedings, tasks, shows, animals, showMoonPhases, showHolidays, todayIso: today }), [monthKey, speciesProfile, breedings, tasks, shows, animals, showMoonPhases, showHolidays, today]);

  const showsOpen = isAppRouteEnabled('shows');
  const tasksOpen = isAppRouteEnabled('tasks');
  const breedingOpen = isAppRouteEnabled('breeding');

  const enabledCategories = useMemo<Array<{ id: CalendarCategoryId; label: string }>>(() => [{ id: 'shows', label: 'Shows' }, { id: 'tasks', label: 'Tasks' }, { id: 'breedings', label: 'Breedings' }], []);

  const [disabledCategories, setDisabledCategories] = useState<Set<CalendarCategoryId>>(() =>
    loadDisabledCalendarCategories()
  );
  const didMountFiltersRef = useRef(false);

  useEffect(() => {
    if (!didMountFiltersRef.current) {
      didMountFiltersRef.current = true;
      return;
    }
    saveCalendarFilterPrefs(disabledCategories);
  }, [disabledCategories]);

  const activeCategories = useMemo(() => {
    const active = new Set<CalendarCategoryId>();
    for (const cat of enabledCategories) {
      if (!disabledCategories.has(cat.id)) {
        active.add(cat.id);
      }
    }
    return active;
  }, [enabledCategories, disabledCategories]);

  const allCategoriesOff = enabledCategories.length > 0 && activeCategories.size === 0;

  const toggleCategory = (categoryId: CalendarCategoryId) => {
    setDisabledCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  const showAllCategories = () => {
    setDisabledCategories((prev) => {
      const next = new Set(prev);
      for (const cat of enabledCategories) {
        next.delete(cat.id);
      }
      return next;
    });
  };

  const filteredWeeks = useMemo(() => model.weeks.map((week) => week.map((cell) => ({ ...cell, events: filterCalendarEvents(cell.events, activeCategories) }))), [model.weeks, activeCategories]);

  const selectedCell = useMemo(() => {
    const cells = filteredWeeks.flat();
    return cells.find((cell) => cell.dateIso === selectedDateIso) ?? cells.find((c) => c.inCurrentMonth) ?? null;
  }, [filteredWeeks, selectedDateIso]);

  const agendaEvents = useMemo(() => filteredWeeks.flat().filter((cell) => cell.inCurrentMonth).flatMap((cell) => cell.events).sort((a, b) => a.dateIso.localeCompare(b.dateIso) || a.title.localeCompare(b.title)), [filteredWeeks]);

  const visibleCounts = useMemo(() => {
    let showCount = 0;
    let taskCount = 0;
    let dueCount = 0;
    for (const event of agendaEvents) {
      if (event.kind === 'show' || event.kind === 'show_deadline') showCount += 1;
      else if (event.kind === 'task') taskCount += 1;
      else if (event.kind === 'breeding_due') dueCount += 1;
    }
    return {
      eventCount: agendaEvents.length,
      showCount,
      taskCount,
      dueCount,
    };
  }, [agendaEvents]);

  const renderEventName = (event: BreedingCalendarEvent) => {
    if (event.showId && showsOpen) {
      return (
        <button
          type="button"
          onClick={onOpenShow}
          className="underline-offset-2 hover:underline text-left font-semibold min-h-11 inline-flex items-center"
        >
          {event.title}
        </button>
      );
    }
    if (event.taskId && tasksOpen && onOpenTask) {
      return (
        <button
          type="button"
          onClick={() => onOpenTask(event.taskId!)}
          className="underline-offset-2 hover:underline text-left font-semibold min-h-11 inline-flex items-center"
        >
          {event.title}
        </button>
      );
    }
    if (event.breedingId && breedingOpen && onOpenBreeding) {
      return (
        <button
          type="button"
          onClick={() => onOpenBreeding(event.breedingId!)}
          className="underline-offset-2 hover:underline text-left font-semibold min-h-11 inline-flex items-center"
        >
          {event.title}
        </button>
      );
    }
    return <span className="font-semibold">{event.title}</span>;
  };

  return {
    speciesProfile, settings, today, onBackToHub,
    setMonthKey, setSelectedDateIso, dayPanelRef, selectDay, moveMonth,
    view, setView, showMoonPhases, setShowMoonPhases, showHolidays, setShowHolidays,
    model, enabledCategories, disabledCategories, activeCategories, allCategoriesOff,
    toggleCategory, showAllCategories, filteredWeeks, selectedDateIso, selectedCell,
    agendaEvents, visibleCounts, tasksOpen, onAddTaskForDate,
    openShow, openTask, openBreeding, renderEventName,
  };
}

export type CalendarScreenState = ReturnType<typeof useCalendarScreen>;
