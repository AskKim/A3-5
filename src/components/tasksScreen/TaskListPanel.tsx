/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The task list panel: the empty sentence, the virtualised rows, each row's tick, badges, snooze buttons, inline delete confirmation and edit and delete controls.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved out of `TasksScreen.tsx` unchanged; presentational, driven by the screen's state and handlers.
 */
import { CheckCircle2, Circle, Edit3, Trash2 } from 'lucide-react';
import { lazy, Suspense, type Dispatch, type RefObject, type SetStateAction } from 'react';
import type { useActionNotice } from '@utils/useActionNotice';
import type { useVirtualWindow } from '@utils/useVirtualWindow';
import { ActionNotice } from '../ActionNotice';
import { canSnoozeTask } from '../../domain/taskSnooze';
import { normalizeTaskZone } from '../../domain/taskZoneFilter';
import type { BackupStatusEvaluation } from '../../domain/backupStatus';
import type { WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';
import type { ImportExportHubSection } from '../ImportExportHubScreen';
import { BackupReminderTaskRow } from '../tasks/BackupReminderTaskRow';
import { dueLabel, dueTone, statusWordFor, type TaskFilter } from './shared';

// WO-83: the repeat badge is lazy-loaded so its UI stays off the service-worker precache.
const RepeatBadge = lazy(() =>
  import('./RecurringChoreControls').then((module) => ({ default: module.RepeatBadge }))
);
interface TaskListPanelProps {
  taskListRef: RefObject<HTMLElement | null>;
  visible: WorkspaceTask[];
  filter: TaskFilter;
  snapshot?: WorkspaceSnapshot;
  backupStatus?: BackupStatusEvaluation | null;
  hydrateSnapshotForExport?: (snapshot: WorkspaceSnapshot) => Promise<WorkspaceSnapshot>;
  recordBackupExport?: (
    format: 'zip' | 'sqlite' | 'json',
    fileName?: string
  ) => Promise<void> | void;
  onSnoozeBackupReminder?: (hours?: number) => Promise<unknown> | void;
  onOpenImportExportHub?: (section?: ImportExportHubSection) => void;
  tasksVirtual: ReturnType<typeof useVirtualWindow>;
  windowedTasks: WorkspaceTask[];
  heldDoneTasks: Record<string, WorkspaceTask>;
  linkedStatusFor: (task: WorkspaceTask) => string;
  linkedBreedingLabelFor: (task: WorkspaceTask) => string;
  todayIso: string;
  recurrenceDaysFor: (task: WorkspaceTask) => number | null;
  toggleTask: (task: WorkspaceTask) => Promise<void>;
  onOpenAnimal: (animalId: string) => void;
  busyTaskId: string | null;
  pushOverdueBusy: boolean;
  snoozeTask: (task: WorkspaceTask, days: number) => Promise<void>;
  noticeTaskId: string | null;
  actionNotice: ReturnType<typeof useActionNotice>;
  pendingDeleteId: string | null;
  setPendingDeleteId: Dispatch<SetStateAction<string | null>>;
  returnFocusTaskIdRef: RefObject<string | null>;
  deletingTaskId: string | null;
  setDeletingTaskId: Dispatch<SetStateAction<string | null>>;
  onDeleteTask: (taskId: string) => Promise<void> | void;
  keepDeleteButtonRef: RefObject<HTMLButtonElement | null>;
  startEditTask: (task: WorkspaceTask) => void;
  editTriggerRefs: RefObject<Map<string, HTMLButtonElement>>;
  deleteTriggerRefs: RefObject<Map<string, HTMLButtonElement>>;
}

export function TaskListPanel({
  taskListRef,
  visible,
  filter,
  snapshot,
  backupStatus,
  hydrateSnapshotForExport,
  recordBackupExport,
  onSnoozeBackupReminder,
  onOpenImportExportHub,
  tasksVirtual,
  windowedTasks,
  heldDoneTasks,
  linkedStatusFor,
  linkedBreedingLabelFor,
  todayIso,
  recurrenceDaysFor,
  toggleTask,
  onOpenAnimal,
  busyTaskId,
  pushOverdueBusy,
  snoozeTask,
  noticeTaskId,
  actionNotice,
  pendingDeleteId,
  setPendingDeleteId,
  returnFocusTaskIdRef,
  deletingTaskId,
  setDeletingTaskId,
  onDeleteTask,
  keepDeleteButtonRef,
  startEditTask,
  editTriggerRefs,
  deleteTriggerRefs,
}: TaskListPanelProps) {
  return (
    <>
    <section
      ref={taskListRef}
      tabIndex={-1}
      aria-label="Task list"
      // Phone bottom space: the fixed bottom bar (3.5rem) plus a little, so the last row clears it
      // with room to tap; md and up hide the bar, so the space goes back to zero there.
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl divide-y divide-[var(--workspace-border)] pb-[calc(4rem+env(safe-area-inset-bottom,0px))] md:pb-0"
    >
      {filter !== 'done' && snapshot && (
        <BackupReminderTaskRow
          snapshot={snapshot}
          backupStatus={backupStatus}
          hydrateSnapshotForExport={hydrateSnapshotForExport}
          recordBackupExport={recordBackupExport}
          onSnoozeBackupReminder={onSnoozeBackupReminder}
          onOpenImportExportHub={onOpenImportExportHub}
        />
      )}
      {visible.length === 0 ? (
        <p className="p-5 text-sm text-[var(--workspace-muted)]">
          {filter === 'done'
            ? 'No tasks are ticked off yet. Add a task above, tick it off when it is done, and it will show here.'
            : snapshot
              ? 'No other tasks yet — press Add Task above to add one.'
              : 'No tasks yet — press Add Task above to add one.'}
        </p>
      ) : (
        <div
          ref={tasksVirtual.scrollContainerRef}
          role="region"
          aria-label="Task rows"
          tabIndex={0}
        >
        {tasksVirtual.windowRange.paddingTop > 0 && (
          <div aria-hidden="true" style={{ height: `${tasksVirtual.windowRange.paddingTop}px` }} />
        )}
        <div className="divide-y divide-[var(--workspace-border)]">
        {windowedTasks.map((baseTask) => {
          const task = heldDoneTasks[baseTask.id] ?? baseTask;
          const linkedStatus = linkedStatusFor(task);
          const linkedBreedingLabel = linkedBreedingLabelFor(task);
          const statusWord = statusWordFor(task, todayIso);
          const repeatDays = recurrenceDaysFor(task);
          return (
          <div key={task.id} className="p-3 sm:px-4 flex flex-wrap items-start gap-2.5">
            <button
              type="button"
              onClick={() => void toggleTask(task)}
              aria-label={`${task.completed ? 'Reopen' : 'Complete'} ${task.title}${
                statusWord ? ` (${statusWord})` : ''
              }`}
              aria-pressed={task.completed}
              className="min-h-11 min-w-11 inline-flex items-center justify-center text-[var(--workspace-sage)]"
            >
              {task.completed ? (
                <CheckCircle2 className="w-4.5 h-4.5" aria-hidden="true" />
              ) : (
                <Circle className="w-4.5 h-4.5" aria-hidden="true" />
              )}
            </button>
            <div className="min-w-0 flex-1 space-y-1">
              <div
                className={`min-w-0 break-words text-sm ${
                  task.completed
                    ? 'line-through text-[var(--workspace-muted)]'
                    : 'font-medium text-[var(--workspace-ink)]'
                }`}
              >
                {task.title}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {task.completed && (
                  <>
                    <span className="px-1.5 py-0.5 rounded border border-[var(--workspace-border)] bg-[var(--workspace-subtle)] font-semibold text-[var(--workspace-ink)]">
                      Completed
                    </span>
                    <button
                      type="button"
                      onClick={() => void toggleTask(task)}
                      aria-label={`Undo ${task.title}`}
                      className="min-h-11 min-w-11 px-1.5 py-0.5 rounded border border-[var(--workspace-border)] bg-[var(--workspace-surface)] font-semibold underline hover:bg-[var(--workspace-subtle)]"
                    >
                      Undo
                    </button>
                  </>
                )}
                <span className={`font-mono ${dueTone(task, todayIso)}`}>
                  {dueLabel(task, todayIso)}
                </span>
                {repeatDays ? (
                  <Suspense fallback={null}>
                    <RepeatBadge days={repeatDays} />
                  </Suspense>
                ) : null}
                <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-subtle)] border border-[var(--workspace-border)]">
                  {task.category}
                </span>
                {(() => {
                  const zoneLabel = normalizeTaskZone(task.assigneeZone);
                  return zoneLabel ? (
                    <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-muted)]">
                      {zoneLabel}
                    </span>
                  ) : null;
                })()}
                {task.priority !== 'Normal' && (
                  <span
                    className={`px-1.5 py-0.5 rounded border font-semibold ${
                      task.priority === 'High'
                        ? 'border-[var(--workspace-danger)] text-[var(--workspace-danger)]'
                        : 'border-[var(--workspace-border)] text-[var(--workspace-muted)]'
                    }`}
                  >
                    {task.priority}
                  </span>
                )}
                {task.linkedAnimalId ? (
                  <button
                    type="button"
                    onClick={() => onOpenAnimal(task.linkedAnimalId)}
                    className="min-h-11 max-w-full break-words text-left px-1.5 py-0.5 rounded border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]"
                  >
                    {task.linkedAnimalName || task.linkedAnimalId}
                  </button>
                ) : (
                  task.linkedAnimalName && (
                    <span className="max-w-full break-words px-1.5 py-0.5 rounded bg-[var(--workspace-subtle)] border border-[var(--workspace-border)] text-[var(--workspace-muted)]">
                      {task.linkedAnimalName}
                    </span>
                  )
                )}
                {linkedStatus && (
                  <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-subtle)] border border-[var(--workspace-border)] text-[var(--workspace-muted)] font-semibold">
                    {linkedStatus}
                  </span>
                )}
                {linkedBreedingLabel && (
                  <span
                    aria-label={`Linked breeding ${linkedBreedingLabel}`}
                    className="max-w-full break-words px-1.5 py-0.5 rounded bg-[var(--workspace-subtle)] border border-[var(--workspace-border)] text-[var(--workspace-muted)]"
                  >
                    {linkedBreedingLabel}
                  </span>
                )}
              </div>
              {canSnoozeTask(task, todayIso) && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {([
                    [1, 'Tomorrow', 'to tomorrow'],
                    [3, '+3d', '+3 days'],
                    [7, '+1 wk', '+1 week'],
                  ] as const).map(([days, label, spoken]) => (
                    <button
                      key={label}
                      type="button"
                      disabled={busyTaskId !== null || pushOverdueBusy}
                      onClick={() => void snoozeTask(task, days)}
                      aria-label={`Snooze ${task.title} ${spoken}`}
                      className="min-h-11 min-w-11 px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              <ActionNotice
                notice={noticeTaskId === task.id ? actionNotice.notice : null}
                onDismiss={actionNotice.dismiss}
              />
            </div>
            {pendingDeleteId === task.id ? (
              <div
                onKeyDown={(event) => {
                  if (event.key !== 'Escape') return;
                  event.stopPropagation();
                  returnFocusTaskIdRef.current = task.id;
                  setPendingDeleteId(null);
                }}
                className="basis-full flex flex-wrap items-center gap-2 rounded-lg border border-[var(--workspace-danger)]/60 bg-[var(--workspace-terracotta-tint)]/40 p-2"
              >
                <span
                  role="alert"
                  className="flex-1 min-w-[180px] text-[11px] font-medium text-[var(--workspace-danger)]"
                >
                  Delete “{task.title}”? This cannot be undone.
                </span>
                <button
                  type="button"
                  disabled={deletingTaskId !== null}
                  onClick={() => {
                    if (deletingTaskId !== null) return;
                    setPendingDeleteId(null);
                    setDeletingTaskId(task.id);
                    void Promise.resolve(onDeleteTask(task.id)).finally(() =>
                      setDeletingTaskId(null)
                    );
                    taskListRef.current?.focus();
                  }}
                  className="min-h-11 px-2.5 py-1 rounded-lg bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-[11px] font-semibold"
                >
                  Yes, delete
                </button>
                <button
                  ref={keepDeleteButtonRef}
                  type="button"
                  onClick={() => {
                    returnFocusTaskIdRef.current = task.id;
                    setPendingDeleteId(null);
                  }}
                  className="min-h-11 px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px]"
                >
                  Keep
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  ref={(element) => {
                    if (element) editTriggerRefs.current.set(task.id, element);
                    else editTriggerRefs.current.delete(task.id);
                  }}
                  type="button"
                  onClick={() => startEditTask(task)}
                  aria-label={`Edit ${task.title}`}
                  className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)]"
                >
                  <Edit3 className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  ref={(element) => {
                    if (element) deleteTriggerRefs.current.set(task.id, element);
                    else deleteTriggerRefs.current.delete(task.id);
                  }}
                  type="button"
                  onClick={() => setPendingDeleteId(task.id)}
                  aria-label={`Delete ${task.title}`}
                  className="min-h-11 min-w-11 inline-flex items-center justify-center text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)]"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
          );
        })}
        </div>
        {tasksVirtual.windowRange.paddingBottom > 0 && (
          <div aria-hidden="true" style={{ height: `${tasksVirtual.windowRange.paddingBottom}px` }} />
        )}
        </div>
      )}
    </section>
    </>
  );
}
