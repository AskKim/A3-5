/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Tasks screen toolbar: status filters, print buttons, clear overdue, the seasonal checklist menu button and Add Task, plus the zone filter buttons.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved out of `TasksScreen.tsx` unchanged; presentational, driven by the screen's state and handlers.
 */
import type { Dispatch, RefObject, SetStateAction } from 'react';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { WorkspaceSettings, WorkspaceTask } from '../../domain/models';
import type { SeasonalPackId } from '../../domain/seasonalTaskPacks';
import { BreedingTickSheetPrintButton } from '../breeding/BreedingTickSheetPrintButton';
import { TasksPrintButton } from '../tasks/TasksPrintButton';
import { FILTERS, type TaskFilter } from './shared';
interface TasksToolbarProps {
  filter: TaskFilter;
  setFilter: Dispatch<SetStateAction<TaskFilter>>;
  breedings: ActiveSpeciesData['breedings'];
  speciesProfile: ActiveSpeciesData['speciesProfile'];
  settings: WorkspaceSettings;
  herdById: ActiveSpeciesData['herdById'];
  printableTasks: WorkspaceTask[];
  filterLabel: string;
  outdatedTasks: WorkspaceTask[];
  clearOverdueBusy: boolean;
  setClearOverdueConfirmOpen: Dispatch<SetStateAction<boolean>>;
  seasonalTriggerRef: RefObject<HTMLButtonElement | null>;
  seasonalBusy: boolean;
  seasonalMenuOpen: boolean;
  setSeasonalMenuOpen: Dispatch<SetStateAction<boolean>>;
  setSelectedPackId: Dispatch<SetStateAction<SeasonalPackId | null>>;
  addTaskButtonRef: RefObject<HTMLButtonElement | null>;
  showForm: boolean;
  closeTaskForm: () => void;
  setEditingTaskId: Dispatch<SetStateAction<string | null>>;
  setTaskTitle: Dispatch<SetStateAction<string>>;
  setTaskAnimalId: Dispatch<SetStateAction<string>>;
  setTaskZone: Dispatch<SetStateAction<string>>;
  resetTaskDueIso: () => void;
  setShowForm: Dispatch<SetStateAction<boolean>>;
}

export function TasksToolbar({
  filter,
  setFilter,
  breedings,
  speciesProfile,
  settings,
  herdById,
  printableTasks,
  filterLabel,
  outdatedTasks,
  clearOverdueBusy,
  setClearOverdueConfirmOpen,
  seasonalTriggerRef,
  seasonalBusy,
  seasonalMenuOpen,
  setSeasonalMenuOpen,
  setSelectedPackId,
  addTaskButtonRef,
  showForm,
  closeTaskForm,
  setEditingTaskId,
  setTaskTitle,
  setTaskAnimalId,
  setTaskZone,
  resetTaskDueIso,
  setShowForm,
}: TasksToolbarProps) {
  return (
    <>
    <div className="flex flex-wrap items-center gap-2">
      {FILTERS.map((entry) => (
        <button
          key={entry.id}
          type="button"
          aria-pressed={filter === entry.id}
          onClick={() => setFilter(entry.id)}
          className={`min-h-11 min-w-11 px-3 py-1 rounded-xl border text-xs font-semibold inline-flex items-center ${
            filter === entry.id
              ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]'
              : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] hover:bg-[var(--workspace-subtle)]'
          }`}
        >
          {entry.label}
        </button>
      ))}
      <BreedingTickSheetPrintButton
        breedings={breedings}
        speciesName={speciesProfile.name}
        settings={settings}
        herdById={herdById}
      />
      <TasksPrintButton
        tasks={printableTasks}
        speciesName={speciesProfile.name}
        settings={settings}
        filterLabel={filterLabel}
        herdById={herdById}
      />
      <button
        type="button"
        onClick={() => setClearOverdueConfirmOpen(true)}
        disabled={outdatedTasks.length === 0 || clearOverdueBusy}
        className="min-h-11 px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold text-[var(--workspace-ink)] disabled:opacity-50"
      >
        Clear outdated and overdue tasks
      </button>
      <button
        ref={seasonalTriggerRef}
        type="button"
        disabled={seasonalBusy}
        aria-expanded={seasonalMenuOpen}
        onClick={() => {
          setSeasonalMenuOpen((prev) => {
            const next = !prev;
            if (!next) setSelectedPackId(null);
            return next;
          });
        }}
        className="min-h-11 px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
      >
        Seasonal Checklists
      </button>
      <button
        type="button"
        ref={addTaskButtonRef}
        onClick={() => {
          if (showForm) {
            closeTaskForm();
            return;
          }
          setEditingTaskId(null);
          setTaskTitle('');
          setTaskAnimalId('');
          setTaskZone('');
          resetTaskDueIso();
          setShowForm(true);
        }}
        className="min-h-11 px-3 py-1 rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5 sm:ml-auto"
      >
        {showForm ? 'Cancel' : 'Add Task'}
      </button>
    </div>

    </>
  );
}
