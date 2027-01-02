/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The species hub's block map, moved out of `SpeciesDashboardScreen` unchanged: one section per block id, in the order the screen hands over.
 * PART 2 — FOR AI / DEVELOPERS: The screen keeps the ordering and the handlers; this unit only renders. Every value the moved JSX reads arrives through `SpeciesHubBlockDeps`, destructured at the top of the callback, so the body below is the inline map verbatim. Changing order, keys or a prop here changes the dashboard.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpToLine } from 'lucide-react';
import type { SpeciesHubBlockDeps, HubDragProps } from './speciesHubBlocks/shared';
import type { SpeciesHubBlockId } from '../domain/models';
import type { BreedingTaskOutcomeUndo } from '../domain/models/breedingOutcomePatch';
import { selectOutdatedTasks } from '../domain/taskMaster';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { useActionNotice } from '@utils/useActionNotice';
import { renderTasksBlock } from './speciesHubBlocks/tasksBlock';
import { renderOtherBlock } from './speciesHubBlocks/otherBlocks';

const SHARED_CLASS_1 = 'h-6 min-h-6 w-6 min-w-6 p-0 text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-colors';

export type { SpeciesHubBlockDeps };

export function SpeciesHubBlockMap({ deps, blockIds }: { deps: SpeciesHubBlockDeps; blockIds: readonly SpeciesHubBlockId[] }) {
  // The task block is the `tasks` module's hub surface: hiding that module drops it here, while the
  // task records stay and nothing is deleted.
  const visibleBlockIds = blockIds.filter(
    (blockId) => blockId !== 'tasks' || isAppRouteEnabled('tasks')
  );
  const { taskFilter, taskViewMode, taskToggleLock, visibleTasks, tasks, today, store } = deps;
  const [heldDoneTasks, setHeldDoneTasks] = useState<Record<string, SpeciesHubBlockDeps['visibleTasks'][number]>>({});
  const heldUndoOutcomesRef = useRef<Record<string, BreedingTaskOutcomeUndo>>({});
  const [releasedDoneTaskIds, setReleasedDoneTaskIds] = useState<Set<string>>(new Set());
  const [taskNoticeTaskId, setTaskNoticeTaskId] = useState<string | null>(null);
  const dropHeldTask = (taskId: string) => {
    setHeldDoneTasks((prev) => {
      const next = { ...prev };
      delete next[taskId];
      return next;
    });
    delete heldUndoOutcomesRef.current[taskId];
  };
  const holdCompletedTask = (
    task: SpeciesHubBlockDeps['visibleTasks'][number],
    previousOutcome?: BreedingTaskOutcomeUndo
  ) => {
    setReleasedDoneTaskIds((prev) => {
      const next = new Set(prev);
      next.delete(task.id);
      return next;
    });
    setHeldDoneTasks((prev) => ({ ...prev, [task.id]: { ...task, completed: true } }));
    if (previousOutcome) heldUndoOutcomesRef.current[task.id] = previousOutcome;
  };
  const [palpationChoiceTaskId, setPalpationChoiceTaskId] = useState<string | null>(null);
  const heldDoneTasksRef = useRef(heldDoneTasks);
  heldDoneTasksRef.current = heldDoneTasks;
  const taskNotice = useActionNotice({
    paused: taskNoticeTaskId ? taskToggleLock.isKeyLocked(taskNoticeTaskId) : false,
  });
  const [clearOutdatedConfirmOpen, setClearOutdatedConfirmOpen] = useState(false);
  const [clearOutdatedBusy, setClearOutdatedBusy] = useState(false);
  const [clearOutdatedMessage, setClearOutdatedMessage] = useState('');
  const outdatedTasks = useMemo(() => selectOutdatedTasks(tasks, today), [tasks, today]);
  const outdatedLabel = `${outdatedTasks.length} outdated ${outdatedTasks.length === 1 ? 'task' : 'tasks'}`;
  const clearHubOutdatedTasks = async () => {
    if (outdatedTasks.length === 0 || clearOutdatedBusy) return;
    setClearOutdatedBusy(true);
    setClearOutdatedMessage('');
    try {
      for (const task of outdatedTasks) {
        await store.deleteTask(task.id);
      }
      setClearOutdatedMessage(`Cleared ${outdatedLabel}.`);
    } catch {
      // The clear button reports the failure in its own line; no store notice is duplicated here.
      setClearOutdatedMessage('Could not clear all outdated tasks. Try again.');
    } finally {
      setClearOutdatedBusy(false);
      setClearOutdatedConfirmOpen(false);
    }
  };
  const displayTasks = useMemo(() => {
    const held = Object.values(heldDoneTasks);
    if (taskFilter !== 'open') return visibleTasks;
    const openVisible = visibleTasks.filter((task) => !releasedDoneTaskIds.has(task.id));
    if (held.length === 0) return openVisible;
    const visibleIds = new Set(openVisible.map((task) => task.id));
    return [...openVisible, ...held.filter((task) => !visibleIds.has(task.id))];
  }, [visibleTasks, heldDoneTasks, releasedDoneTaskIds, taskFilter]);
  // A filter or view change re-sorts the list: the held row may leave now.
  useEffect(() => {
    const heldIds = Object.keys(heldDoneTasksRef.current);
    if (heldIds.length > 0) {
      setReleasedDoneTaskIds((prev) => {
        const next = new Set(prev);
        heldIds.forEach((id) => next.add(id));
        return next;
      });
    }
    setHeldDoneTasks({});
    heldUndoOutcomesRef.current = {};
    setTaskNoticeTaskId(null);
    setPalpationChoiceTaskId(null);
    taskNotice.dismiss();
  }, [taskFilter, taskViewMode, taskNotice.dismiss]);
  // The row stays until its confirmation has been seen (or dismissed).
  useEffect(() => {
    if (taskNotice.notice || !taskNoticeTaskId) return;
    setHeldDoneTasks((prev) => {
      if (!(taskNoticeTaskId in prev)) return prev;
      const next = { ...prev };
      delete next[taskNoticeTaskId];
      return next;
    });
    delete heldUndoOutcomesRef.current[taskNoticeTaskId];
    setReleasedDoneTaskIds((prev) => {
      if (prev.has(taskNoticeTaskId)) return prev;
      const next = new Set(prev);
      next.add(taskNoticeTaskId);
      return next;
    });
    setTaskNoticeTaskId(null);
  }, [taskNotice.notice, taskNoticeTaskId]);

  return visibleBlockIds.map((blockId, index) => {
    const {
      speciesProfile,
      dragOverBlockId,
      draggedBlockId,
      orderedBlockIds,
      onMoveHubBlock,
      setDraggedBlockId,
      setDragOverBlockId,
      handleDropOnBlock,
      onNavigate,
      animals,
      breedings,
      cages,
      onOpenAnimal,
      feedBatches,
    } = deps;

            const isFirst = index === 0;
            const isLast = index === orderedBlockIds.length - 1;
            const isDragTarget =
              dragOverBlockId === blockId &&
              draggedBlockId !== null &&
              draggedBlockId !== blockId;

            const blockLabelMap: Record<SpeciesHubBlockId, string> = {
              tasks: `Tasks — ${speciesProfile.name}`,
              breedings: `Upcoming ${speciesProfile.birthEventLabel}s & Breeding Record`,
              cages: `${speciesProfile.name} Cages & Pens`,
              feed: `${speciesProfile.name} Feed & Lot Ledger`,
              shows: 'Shows & Events',
            };

            const renderReorderControls = () => (
              <div
                role="group"
                aria-label={`Reorder ${blockLabelMap[blockId]} block`}
                className="hs-reorder inline-flex flex-col items-center self-center h-fit rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-0 shrink-0 overflow-hidden"
              >
                {index > 1 && (
                  <button
                    type="button"
                    onClick={() => onMoveHubBlock(blockId, 'top')}
                    title={`Move ${blockLabelMap[blockId]} to top (#1)`}
                    aria-label={`Move ${blockLabelMap[blockId]} to top`}
                    className={SHARED_CLASS_1}
                  >
                    <ArrowUpToLine className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  disabled={isFirst}
                  onClick={() => onMoveHubBlock(blockId, 'up')}
                  title={`Move ${blockLabelMap[blockId]} up`}
                  aria-label={`Move ${blockLabelMap[blockId]} up`}
                  className={SHARED_CLASS_1}
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={isLast}
                  onClick={() => onMoveHubBlock(blockId, 'down')}
                  title={`Move ${blockLabelMap[blockId]} down`}
                  aria-label={`Move ${blockLabelMap[blockId]} down`}
                  className={SHARED_CLASS_1}
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
              </div>
            );

            const dragProps: HubDragProps = {
              draggable: true,
              onDragStart: (e: React.DragEvent<HTMLElement>) => {
                setDraggedBlockId(blockId);
                e.dataTransfer.effectAllowed = 'move';
              },
              onDragOver: (e: React.DragEvent<HTMLElement>) => {
                e.preventDefault();
                if (dragOverBlockId !== blockId) {
                  setDragOverBlockId(blockId);
                }
              },
              onDragLeave: () => {
                if (dragOverBlockId === blockId) {
                  setDragOverBlockId(null);
                }
              },
              onDrop: (e: React.DragEvent<HTMLElement>) => {
                e.preventDefault();
                handleDropOnBlock(blockId);
              },
              onDragEnd: () => {
                setDraggedBlockId(null);
                setDragOverBlockId(null);
              },
            };

            const cardClass = `bg-[var(--workspace-surface)] border rounded-2xl p-3.5 sm:p-5 space-y-3 sm:space-y-4 transition-colors ${
              isDragTarget
                ? 'border-[var(--workspace-sage)] ring-2 ring-[var(--workspace-sage)]/40'
                : 'border-[var(--workspace-border)]'
            }`;
    if (blockId === 'tasks') {
      return renderTasksBlock(deps, speciesProfile, onNavigate, animals, breedings, onOpenAnimal, tasks, today, store, blockId, index, dragProps, cardClass, renderReorderControls, heldDoneTasks, heldUndoOutcomesRef, setReleasedDoneTaskIds, displayTasks, taskNotice, taskNoticeTaskId, setTaskNoticeTaskId, palpationChoiceTaskId, setPalpationChoiceTaskId, outdatedTasks, clearOutdatedConfirmOpen, setClearOutdatedConfirmOpen, clearOutdatedBusy, clearOutdatedMessage, clearHubOutdatedTasks, dropHeldTask, holdCompletedTask);
    }

    return renderOtherBlock(deps, speciesProfile, onNavigate, animals, breedings, store, cages, onOpenAnimal, feedBatches, blockId, index, dragProps, cardClass, renderReorderControls);
  });
}
