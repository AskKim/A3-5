/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared task helpers and types for the Tasks screen: filters, due labels and tones, status words, the Tidy reminder check, a four-month date shift and scrolling a saved-task banner into view.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `TasksScreenProps`, `TaskFilter`, `FILTERS`, `TIDY_REMINDER_TITLE`, `isTidyReminderTask`, `addFourCalendarMonths`, `dueTone`, `dueLabel`, `statusWordFor` and `bringSavedTaskBannerIntoView`; split out with the Tasks screen parts.
 */

import type { BackupStatusEvaluation } from '../../domain/backupStatus';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { WorkspaceSettings, WorkspaceSnapshot, WorkspaceTask, TaskCategory, TaskPriority } from '../../domain/models';
import { formatReadableDate } from '../../domain/models';
import type { ImportExportHubSection } from '../ImportExportHubScreen';

export type TaskFilter = 'open' | 'done' | 'all';

export interface TasksScreenProps {
  activeData: ActiveSpeciesData;
  /** The workspace settings: the print sheet header reads the keeper's workspace name. */
  settings: WorkspaceSettings;
  snapshot?: WorkspaceSnapshot;
  backupStatus?: BackupStatusEvaluation | null;
  hydrateSnapshotForExport?: (snapshot: WorkspaceSnapshot) => Promise<WorkspaceSnapshot>;
  recordBackupExport?: (
    format: 'zip' | 'sqlite' | 'json',
    fileName?: string
  ) => Promise<void> | void;
  onSnoozeBackupReminder?: (hours?: number) => Promise<unknown> | void;
  onOpenImportExportHub?: (section?: ImportExportHubSection) => void;
  onBackToHub: () => void;
  onOpenAnimal: (animalId: string) => void;
  onSaveTask: (
    draft:
      | (Omit<WorkspaceTask, 'id' | 'createdAt' | 'updatedAt'> & { id?: string })
      | WorkspaceTask[]
  ) => Promise<boolean>;
  onToggleTaskCompleted: (task: WorkspaceTask) => Promise<boolean> | boolean | void;
  onDeleteTask: (taskId: string) => Promise<void> | void;
  /** Deletes many chores in one store write; when absent the screen deletes them one by one. */
  onDeleteTasks?: (taskIds: string[]) => Promise<boolean | void> | void;
}

export const TIDY_REMINDER_TITLE = 'Tidy app data';

export function isTidyReminderTask(task: WorkspaceTask): boolean {
  return task.title.trim().toLowerCase() === TIDY_REMINDER_TITLE.toLowerCase();
}

export function addFourCalendarMonths(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const total = year * 12 + monthIndex + 4;
  const nextYear = Math.floor(total / 12);
  const nextMonth = ((total % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(nextYear, nextMonth + 1, 0)).getUTCDate();
  return `${String(nextYear).padStart(4, '0')}-${String(nextMonth + 1).padStart(2, '0')}-${String(
    Math.min(day, lastDay)
  ).padStart(2, '0')}`;
}

export const FILTERS: ReadonlyArray<{ id: TaskFilter; label: string }> = [
  { id: 'open', label: 'Open' },
  { id: 'done', label: 'Done' },
  { id: 'all', label: 'All' },
];

export function dueTone(task: WorkspaceTask, todayIso: string): string {
  if (task.completed) return 'text-[var(--workspace-muted)]';
  if (!task.dueDateIso) return 'text-[var(--workspace-muted)]';
  if (task.dueDateIso < todayIso) return 'text-[var(--workspace-danger)] font-semibold';
  if (task.dueDateIso === todayIso) return 'text-[var(--workspace-sage)] font-semibold';
  return 'text-[var(--workspace-muted)]';
}

export function dueLabel(task: WorkspaceTask, todayIso: string): string {
  if (!task.dueDateIso) return 'No due date';
  const date = formatReadableDate(task.dueDateIso);
  if (task.completed) return `Due ${date}`;
  if (task.dueDateIso < todayIso) return `Overdue: ${date}`;
  if (task.dueDateIso === todayIso) return `Today: ${date}`;
  return `Due ${date}`;
}

export function statusWordFor(task: WorkspaceTask, todayIso: string): string {
  if (task.completed) return 'Completed';
  if (!task.dueDateIso) return '';
  if (task.dueDateIso < todayIso) return 'Overdue';
  if (task.dueDateIso === todayIso) return 'Today';
  return '';
}

export function bringSavedTaskBannerIntoView(title: string): void {
  if (typeof window === 'undefined' || window.innerWidth >= 768) return;
  const scrollTaskBannerIntoView = () => {
    const banner = Array.from(document.querySelectorAll<HTMLElement>('[role="status"]')).find(
      (node) => node.textContent?.includes(`Task ${title} saved.`)
    );
    if (!banner) return;
    const header = document.querySelector<HTMLElement>('header.sticky');
    const offset = (header?.getBoundingClientRect().height ?? 0) + 8;
    const top = Math.max(0, banner.getBoundingClientRect().top + window.scrollY - offset);
    window.scrollTo({ top, left: 0, behavior: 'auto' });
  };
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => requestAnimationFrame(scrollTaskBannerIntoView));
  } else {
    scrollTaskBannerIntoView();
  }
}
