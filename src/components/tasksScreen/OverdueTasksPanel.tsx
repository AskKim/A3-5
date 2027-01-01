/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The overdue-task controls: push all overdue to Tomorrow and clear outdated and overdue tasks, with their confirmations and messages.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved out of `TasksScreen.tsx` unchanged; presentational, driven by the screen's state and handlers.
 */
import type { Dispatch, RefObject, SetStateAction } from 'react';
import { formatReadableDate, type WorkspaceTask } from '../../domain/models';
interface OverdueTasksPanelProps {
  snoozableOverdueTasks: WorkspaceTask[];
  tomorrowIso: string | null;
  tomorrowReadable: string;
  pushOverdueTriggerRef: RefObject<HTMLButtonElement | null>;
  pushOverdueConfirmOpen: boolean;
  setPushOverdueConfirmOpen: Dispatch<SetStateAction<boolean>>;
  pushOverdueBusy: boolean;
  pushAllOverdueToTomorrow: () => Promise<void>;
  pushOverdueCancelRef: RefObject<HTMLButtonElement | null>;
  returnFocusToPushTriggerRef: RefObject<boolean>;
  pushOverdueMessage: string;
  clearOverdueConfirmOpen: boolean;
  setClearOverdueConfirmOpen: Dispatch<SetStateAction<boolean>>;
  outdatedTasks: WorkspaceTask[];
  clearOverdueBusy: boolean;
  clearOverdueTasks: () => Promise<void>;
  clearOverdueMessage: string;
}

const CANCEL_BUTTON_CLASS = 'min-h-11 px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-semibold';
const INK_LABEL_CLASS = 'text-xs font-semibold text-[var(--workspace-ink)]';
const ROW_CLASS = 'flex flex-wrap gap-2';

export function OverdueTasksPanel({
  snoozableOverdueTasks,
  tomorrowIso,
  tomorrowReadable,
  pushOverdueTriggerRef,
  pushOverdueConfirmOpen,
  setPushOverdueConfirmOpen,
  pushOverdueBusy,
  pushAllOverdueToTomorrow,
  pushOverdueCancelRef,
  returnFocusToPushTriggerRef,
  pushOverdueMessage,
  clearOverdueConfirmOpen,
  setClearOverdueConfirmOpen,
  outdatedTasks,
  clearOverdueBusy,
  clearOverdueTasks,
  clearOverdueMessage,
}: OverdueTasksPanelProps) {
  return (
    <>
    {snoozableOverdueTasks.length >= 2 && tomorrowIso && (
      <div className="flex flex-wrap items-center gap-2">
        <button
          ref={pushOverdueTriggerRef}
          type="button"
          onClick={() => setPushOverdueConfirmOpen(true)}
          disabled={pushOverdueBusy}
          className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-surface)] text-xs font-semibold text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
        >
          Push all overdue to Tomorrow ({snoozableOverdueTasks.length})
        </button>
      </div>
    )}

    {pushOverdueConfirmOpen && snoozableOverdueTasks.length >= 2 && tomorrowIso && (
      <div
        role="region"
        aria-label="Confirm push overdue tasks to tomorrow"
        className="rounded-xl border border-[var(--workspace-sage)]/60 bg-[var(--workspace-canvas)] p-3 space-y-2"
      >
        <p className={INK_LABEL_CLASS}>
          {`Move ${snoozableOverdueTasks.length} overdue tasks to ${tomorrowReadable}?`}
        </p>
        <div className={ROW_CLASS}>
          <button
            type="button"
            onClick={() => void pushAllOverdueToTomorrow()}
            disabled={pushOverdueBusy}
            className="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60"
          >
            {pushOverdueBusy ? 'Moving…' : `Move ${snoozableOverdueTasks.length} tasks`}
          </button>
          <button
            ref={pushOverdueCancelRef}
            type="button"
            onClick={() => {
              returnFocusToPushTriggerRef.current = true;
              setPushOverdueConfirmOpen(false);
            }}
            className={CANCEL_BUTTON_CLASS}
          >
            Cancel
          </button>
        </div>
      </div>
    )}

    {pushOverdueMessage && (
      <p
        role="status"
        aria-live="polite"
        className="text-xs font-medium text-[var(--workspace-sage)]"
      >
        {pushOverdueMessage}
      </p>
    )}

    {clearOverdueConfirmOpen && (
      <div
        role="group"
        aria-label="Confirm clear outdated and overdue tasks"
        className="rounded-xl border border-[var(--workspace-terracotta)]/40 bg-[var(--workspace-canvas)] p-3 space-y-2"
      >
        <p role="alert" className={INK_LABEL_CLASS}>
          {`Clear ${outdatedTasks.length} overdue (outdated) ${outdatedTasks.length === 1 ? 'task' : 'tasks'}? ${outdatedTasks.length === 1 ? 'It' : 'They'} will be deleted.`}
        </p>
        <ul aria-label="Overdue tasks to clear" className="list-disc pl-5 text-[11px] text-[var(--workspace-ink)] space-y-0.5">
          {outdatedTasks.map((task) => (
            <li key={task.id}>
              {task.title} — {formatReadableDate(task.dueDateIso)}
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-[var(--workspace-muted)]">
          Only open tasks due before today are deleted. Completed tasks, tasks due today or later,
          tasks with no due date, and animals are not touched.
        </p>
        <div className={ROW_CLASS}>
          <button
            type="button"
            onClick={() => void clearOverdueTasks()}
            disabled={clearOverdueBusy}
            className="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--workspace-terracotta-button)] text-white text-xs font-semibold disabled:opacity-60"
          >
            {clearOverdueBusy
              ? 'Clearing…'
              : `Clear ${outdatedTasks.length} ${outdatedTasks.length === 1 ? 'task' : 'tasks'}`}
          </button>
          <button
            type="button"
            onClick={() => setClearOverdueConfirmOpen(false)}
            className={CANCEL_BUTTON_CLASS}
          >
            Cancel
          </button>
        </div>
      </div>
    )}

    {clearOverdueMessage && (
      <p role="status" className="text-[11px] font-semibold text-[var(--workspace-ink)]">
        {clearOverdueMessage}
      </p>
    )}

    </>
  );
}
