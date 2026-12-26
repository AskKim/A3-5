/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One chore row's left column (checkoff, title, due date, the animal link and
 * the "opened from calendar" note) and its action buttons (calendar, copy link, delete).
 * PART 2 — FOR AI / DEVELOPERS: Presentational only (IMP-491). The screen keeps the derived flags
 * and every handler, including the highlight dismissal and the close-tray-before-delete, so render
 * order and state ownership are unchanged.
 */

import type { ReactNode } from 'react';
import { CalendarPlus, CheckSquare, Link2, Square, Trash2 } from 'lucide-react';
import { formatReadableDate, type WorkspaceTask } from '../../domain/models';

interface TaskRowHeaderProps {
  task: WorkspaceTask;
  displayTitle: string;
  isOverdue: boolean;
  isHighlighted: boolean;
  isRowBusy: boolean;
  /** `Sold` or `Archived` beside the linked animal's name, or empty while the animal is active. */
  linkedAnimalStatus?: string;
  onToggleComplete: () => void;
  onOpenAnimal: (animalId: string) => void;
  onDismissHighlight: () => void;
  checkoff?: ReactNode;
}

export function TaskRowHeader({
  task,
  displayTitle,
  isOverdue,
  isHighlighted,
  isRowBusy,
  linkedAnimalStatus = '',
  onToggleComplete,
  onOpenAnimal,
  onDismissHighlight,
  checkoff,
}: TaskRowHeaderProps) {
  return (
                                    <div className="flex items-start gap-2.5 min-w-0">
                                      <button
                                        type="button"
                                        disabled={isRowBusy}
      onClick={onToggleComplete}
                                        aria-label={
                                          task.completed
                                            ? `Mark ${displayTitle} open`
                                            : `Complete ${displayTitle}`
                                        }
                                        aria-pressed={task.completed}
                                        className="min-h-[44px] min-w-[44px] -ml-2 rounded-lg flex items-center justify-center text-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] shrink-0 disabled:opacity-60"
                                      >
                                        {task.completed ? (
                                          <CheckSquare className="w-5 h-5" />
                                        ) : (
                                          <Square className="w-5 h-5" />
                                        )}
                                      </button>
                                      <div className="min-w-0 pt-1">
                                        <div
                                          className={`text-sm font-medium break-words ${
                                            task.completed ? 'line-through text-[var(--workspace-muted)]' : ''
                                          }`}
                                        >
                                          {displayTitle}
                                        </div>
                                        <div className="text-xs text-[var(--workspace-muted)] mt-0.5 flex flex-wrap items-center gap-1.5">
                                          <span>{task.category}</span>
                                          <span aria-hidden="true">·</span>
                                          <span
                                            className={
                                              isOverdue
                                                ? 'text-[var(--workspace-danger)] font-medium font-mono tabular-nums'
                                                : 'font-mono tabular-nums'
                                            }
                                          >
                                            {task.dueDateIso
                                              ? `${isOverdue ? 'Overdue: ' : 'Due '}${formatReadableDate(
                                                  task.dueDateIso
                                                )}`
                                              : 'No due date'}
                                          </span>
                                          {task.priority === 'High' && (
                                            <>
                                              <span aria-hidden="true">·</span>
                                              <span className="text-[var(--workspace-terracotta)] font-medium">
                                                High priority
                                              </span>
                                            </>
                                          )}
                                          {task.linkedAnimalId ? (
                                            <>
                                              <span aria-hidden="true">·</span>
                                              <button
                                                type="button"
                                                onClick={() => onOpenAnimal(task.linkedAnimalId)}
                                                className="inline-block align-middle min-h-[44px] max-w-full text-left break-words underline hover:text-[var(--workspace-ink)]"
                                              >
                                                {task.linkedAnimalName || 'View animal'}
                                              </button>
                                            </>
                                          ) : (
                                            task.linkedAnimalName && (
                                              <>
                                                <span aria-hidden="true">·</span>
                                                <span className="text-[var(--workspace-muted)] break-words">
                                                  {task.linkedAnimalName}
                                                </span>
                                              </>
                                            )
                                          )}
                                          {linkedAnimalStatus && (
                                            <>
                                              <span aria-hidden="true">·</span>
                                              <span className="px-1.5 py-0.5 rounded border border-[var(--workspace-border)] bg-[var(--workspace-subtle)] font-semibold">
                                                {linkedAnimalStatus}
                                              </span>
                                            </>
                                          )}
                                          {task.completed && (
                                            <>
                                              <span aria-hidden="true">·</span>
                                              <span className="font-semibold text-[var(--workspace-sage)]">Done</span>
                                              <button
                                                type="button"
                                                onClick={onToggleComplete}
                                                aria-label={`Undo ${displayTitle}`}
                                                className="min-h-[32px] px-1.5 rounded border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold underline hover:bg-[var(--workspace-subtle)]"
                                              >
                                                Undo
                                              </button>
                                            </>
                                          )}
                                          {isHighlighted && (
                                            <>
                                              <span aria-hidden="true">·</span>
                                              <button
                                                type="button"
                                                onClick={onDismissHighlight}
                                                className="text-[var(--workspace-sage)] font-semibold underline"
                                              >
                                                Opened from calendar (dismiss)
                                              </button>
                                            </>
                                          )}
                                        </div>

      {checkoff}
                                      </div>
                                    </div>
  );
}

interface TaskRowActionsProps {
  task: WorkspaceTask;
  displayTitle: string;
  onExport?: () => void;
  onCopyAppLink: () => void;
  onDelete: () => void;
  deleteDisabled?: boolean;
}

export function TaskRowActions({
  task: _task,
  displayTitle,
  onExport,
  onCopyAppLink,
  onDelete,
  deleteDisabled = false,
}: TaskRowActionsProps) {
  return (
                                    <div className="hub-task-actions flex items-center gap-2 shrink-0">
                                      {onExport && (
                                        <button
                                          type="button"
                                          onClick={onExport}
                                          title="Add task to system calendar (.ICS)"
                                          aria-label={`Add ${displayTitle} to system calendar`}
                                          className="min-h-[44px] min-w-[44px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
                                        >
                                          <CalendarPlus className="w-4 h-4" />
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={onCopyAppLink}
                                        title="Copy direct app link for calendar event"
                                        aria-label={`Copy app link for ${displayTitle}`}
                                        className="min-h-[44px] min-w-[44px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
                                      >
                                        <Link2 className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={deleteDisabled}
                                        aria-busy={deleteDisabled}
                                        onClick={onDelete}
                                        aria-label={`Delete task ${displayTitle}`}
                                        className="min-h-[44px] min-w-[44px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center disabled:opacity-55"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
  );
}
