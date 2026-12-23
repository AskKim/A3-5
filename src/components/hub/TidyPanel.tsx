/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Tidy step beside the Backup buttons. It says in plain words what it
 * removes and what it keeps, and it waits for the keeper to agree before any data goes. It also
 * puts the four-month Tidy app data chore in the task list so the tidy is a chore, not a silent job.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * DB-TIDY-1 panel mounted inside System Backup (`HubBackupPanel`). Deletion is only through the
 * store's `deleteTasks` for the ids `planWorkspaceTidy` returns; animals, breedings, care logs and
 * photos are never passed to any delete. The repeating reminder uses `saveTask`.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { WorkspaceSettings, WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';
import {
  TIDY_TASK_TITLE,
  buildTidyTaskDraft,
  nextTidyTaskDraftIfMissing,
  planWorkspaceTidy,
} from '../../domain/workspaceTidy';

export interface TidyPanelProps {
  snapshot: WorkspaceSnapshot;
  activeSpeciesName: string;
  todayIso: string;
  onDeleteTasks?: ((taskIds: string[]) => Promise<boolean | void> | void) | undefined;
  onSaveTask?:
    | ((
        draft: Omit<WorkspaceTask, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
      ) => Promise<boolean> | void)
    | undefined;
  onUpdateSettings?: ((patch: Partial<WorkspaceSettings>) => Promise<boolean> | void) | undefined;
}

function formatDay(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function TidyPanel({
  snapshot,
  activeSpeciesName,
  todayIso,
  onDeleteTasks,
  onSaveTask,
  onUpdateSettings,
}: TidyPanelProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reminderRequestedRef = useRef(false);

  const plan = useMemo(() => planWorkspaceTidy(snapshot, todayIso), [snapshot, todayIso]);
  const nextReminder = useMemo(
    () => nextTidyTaskDraftIfMissing(snapshot.tasks ?? [], activeSpeciesName, todayIso),
    [snapshot.tasks, activeSpeciesName, todayIso]
  );

  // The repeating reminder is an ordinary open chore. It is written once when the keeper opens
  // this screen, so the tidy is a chore in Tasks and never a silent background job.
  useEffect(() => {
    if (reminderRequestedRef.current || !onSaveTask || !nextReminder) return;
    reminderRequestedRef.current = true;
    void Promise.resolve(onSaveTask(nextReminder)).catch(() => {
      // best-effort: the task save reports its own failure; the panel still opens.
    });
  }, [onSaveTask, nextReminder]);

  const runTidy = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      if (plan.removeTaskIds.length > 0) {
        if (!onDeleteTasks) throw new Error('Tidy is not connected to the task list.');
        const deleted = await onDeleteTasks(plan.removeTaskIds);
        if (deleted === false) {
          throw new Error('Could not remove old finished chores. Free some space, then try again.');
        }
      }
      if (plan.ignoredTaskIdsChanged && onUpdateSettings) {
        const settingsSaved = await onUpdateSettings({ ignoredTaskIds: plan.nextIgnoredTaskIds });
        if (settingsSaved === false) {
          throw new Error('Could not save the Tidy settings change. Free some space, then try again.');
        }
      }
      let scheduledDue = '';
      const reminder =
        nextTidyTaskDraftIfMissing(snapshot.tasks ?? [], activeSpeciesName, todayIso) ??
        buildTidyTaskDraft(activeSpeciesName, todayIso);
      if (nextReminder) {
        if (!onSaveTask) throw new Error('Tidy is not connected to the task list.');
        const saved = await onSaveTask(reminder);
        if (saved === false) {
          throw new Error(
            'Could not add the Tidy app data reminder to Tasks. Free some space, then try again.'
          );
        }
        scheduledDue = reminder.dueDateIso;
      }
      const removedLine =
        plan.removedCount === 0
          ? 'Cleanup ran and found nothing to remove.'
          : `Removed ${plan.removedCount} old finished ${plan.removedCount === 1 ? 'chore' : 'chores'}.`;
      const reminderLine = scheduledDue
        ? ` ${TIDY_TASK_TITLE} is in Tasks, due ${formatDay(scheduledDue)}.`
        : ` ${TIDY_TASK_TITLE} is already in Tasks.`;
      setFeedback(`${removedLine}${reminderLine}`);
      setConfirmOpen(false);
    } catch (err: unknown) {
      // error is shown in the panel's own alert below; nothing is swallowed silently.
      setError(err instanceof Error ? err.message : 'Could not finish tidy. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3.5 space-y-2 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h3 className="font-semibold text-[var(--workspace-ink)]">Tidy app data</h3>
          <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
            Tidy removes finished chores older than 12 months and task reminder entries that point
            to no task. It keeps every animal, breeding, care log and photo, plus all open chores
            and anything from the last 12 months. Opening this screen adds the four-month Tidy
            app data chore to Tasks if it is missing. Nothing is removed until you agree.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setFeedback(null);
            setConfirmOpen((open) => !open);
          }}
          aria-expanded={confirmOpen}
          disabled={busy}
          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-60"
        >
          Tidy
        </button>
      </div>

      {confirmOpen && (
        <div
          role="group"
          aria-label="Confirm tidy"
          className="rounded-xl border border-[var(--workspace-terracotta)]/40 bg-[var(--workspace-surface)] p-3 space-y-2"
        >
          <p role="alert" className="text-xs font-semibold text-[var(--workspace-ink)]">
            {plan.removedCount === 0
              ? 'Nothing old to remove. Tidy sets the four-month reminder chore.'
              : `Tidy will remove ${plan.removedCount} old finished ${
                  plan.removedCount === 1 ? 'chore' : 'chores'
                }.`}
          </p>
          {plan.removedTasks.length > 0 && (
            <ul
              aria-label="Finished chores Tidy will remove"
              className="list-disc pl-5 text-[11px] text-[var(--workspace-ink)] space-y-0.5"
            >
              {plan.removedTasks.map((task) => (
                <li key={task.id}>
                  {task.title} — {formatDay(task.dueDateIso || (task.updatedAt || '').slice(0, 10))}
                </li>
              ))}
            </ul>
          )}
          <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
            It keeps every animal, breeding, care log and photo. It also keeps open chores, chores
            with no due date, chores finished in the last 12 months, and every backup file. Tidied
            chores cannot be brought back.
          </p>
          {plan.ignoredTaskIdsChanged && (
            <p className="text-[11px] text-[var(--workspace-muted)]">
              Old task reminder entries that point to no task are cleared too.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void runTidy()}
              disabled={busy}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--workspace-terracotta-button)] text-white text-xs font-semibold disabled:opacity-60"
            >
              {busy ? 'Tidying…' : 'Tidy now'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              disabled={busy}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {feedback && (
        <p role="status" className="text-[11px] font-semibold text-[var(--workspace-ink)]">
          {feedback}
        </p>
      )}
      {error && (
        <p role="alert" className="text-[11px] font-semibold text-[var(--workspace-danger)]">
          {error}
        </p>
      )}
    </div>
  );
}
