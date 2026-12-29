/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared props, view types, constants and the scroll helper for the Calendar screen parts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defines `CalendarScreenProps`, `CalendarView`, `VIEWS` and `bringSelectedDayPanelIntoView`.
 */
import type { Animal, BreedingRecord, ShowEvent, SpeciesProfile, WorkspaceSettings, WorkspaceTask } from '../../domain/models';

export interface CalendarScreenProps {
  speciesProfile: SpeciesProfile;
  shows: ShowEvent[];
  tasks: WorkspaceTask[];
  breedings: BreedingRecord[];
  animals: Animal[];
  settings: WorkspaceSettings;
  today: string;
  onBackToHub: () => void;
  onOpenShow: () => void;
  onOpenTask?: ((taskId?: string) => void) | undefined;
  onOpenBreeding?: ((breedingId?: string) => void) | undefined;
  onAddTaskForDate?: ((dateIso: string) => void) | undefined;
  onOpenShowScreen?: () => void;
  onAddShow?: () => void;
  onOpenTasks?: () => void;
  onAddTask?: () => void;
  onOpenTasksScreen?: () => void;
  onAddBreeding?: () => void;
  onOpenBreedings?: () => void;
  onOpenBreedingScreen?: () => void;
  onGoToHerd?: () => void;
  onOpenHerd?: () => void;
}

export type CalendarView = 'month' | 'agenda';

/**
 * After a day tap, bring the chosen day's panel fully into view. On a phone the panel sits below
 * the month grid, so a tap near the fold would leave its bottom off-screen. Stay still when the
 * panel is already whole on screen, so desktop does not repositionCalendarPanel.
 */
export function bringSelectedDayPanelIntoView(panel: HTMLElement | null): void {
  if (typeof window === 'undefined' || !panel) return;
  const repositionCalendarPanel = () => {
    const rect = panel.getBoundingClientRect();
    const header = document.querySelector<HTMLElement>('header.sticky');
    const headerRect = header?.getBoundingClientRect();
    const topLimit = headerRect && headerRect.height > 0 ? headerRect.bottom : 0;
    const nav = document.querySelector<HTMLElement>('nav[aria-label="Mobile Bottom Navigation"]');
    const navRect = nav?.getBoundingClientRect();
    const bottomLimit =
      navRect && navRect.height > 0 ? navRect.top : window.innerHeight;
    const margin = 8;
    let delta = 0;
    if (rect.bottom > bottomLimit - margin) delta = rect.bottom - (bottomLimit - margin);
    if (rect.top - delta < topLimit + margin) delta = rect.top - (topLimit + margin);
    if (Math.abs(delta) < 0.5) return;
    window.scrollTo({ top: Math.max(0, window.scrollY + delta), left: 0, behavior: 'auto' });
  };
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => requestAnimationFrame(repositionCalendarPanel));
  } else {
    repositionCalendarPanel();
  }
}

export const VIEWS: ReadonlyArray<{ id: CalendarView; label: string }> = [
  { id: 'month', label: 'Month' },
  { id: 'agenda', label: 'Agenda' },
];
