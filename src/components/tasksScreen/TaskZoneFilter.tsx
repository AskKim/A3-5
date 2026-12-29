/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The zone and person filter buttons above the task list.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved out of `TasksScreen.tsx` unchanged; presentational, driven by the screen's state and handlers.
 */
import type { Dispatch, SetStateAction } from 'react';
import { TASK_ZONE_ALL, TASK_ZONE_UNASSIGNED } from '../../domain/taskZoneFilter';
interface TaskZoneFilterProps {
  distinctZones: string[];
  zoneFilter: string;
  setZoneFilter: Dispatch<SetStateAction<string>>;
  hasUnassignedTasks: boolean;
}

export function TaskZoneFilter({
  distinctZones,
  zoneFilter,
  setZoneFilter,
  hasUnassignedTasks,
}: TaskZoneFilterProps) {
  return (
    <>
    {distinctZones.length > 0 && (
      <div
        role="group"
        aria-label="Filter tasks by zone or person"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          aria-pressed={zoneFilter === TASK_ZONE_ALL}
          onClick={() => setZoneFilter(TASK_ZONE_ALL)}
          className={`min-h-11 px-3 py-1 rounded-xl border text-xs font-semibold inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] ${
            zoneFilter === TASK_ZONE_ALL
              ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]'
              : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] hover:bg-[var(--workspace-subtle)]'
          }`}
        >
          All zones
        </button>
        {distinctZones.map((zone) => {
          const selected = zoneFilter.toLowerCase() === zone.toLowerCase();
          return (
            <button
              key={zone.toLowerCase()}
              type="button"
              aria-pressed={selected}
              onClick={() => setZoneFilter(selected ? TASK_ZONE_ALL : zone)}
              className={`min-h-11 px-3 py-1 rounded-xl border text-xs font-semibold inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] ${
                selected
                  ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]'
                  : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] hover:bg-[var(--workspace-subtle)]'
              }`}
            >
              {zone}
            </button>
          );
        })}
        {hasUnassignedTasks && (
          <button
            type="button"
            aria-pressed={zoneFilter === TASK_ZONE_UNASSIGNED}
            onClick={() =>
              setZoneFilter(zoneFilter === TASK_ZONE_UNASSIGNED ? TASK_ZONE_ALL : TASK_ZONE_UNASSIGNED)
            }
            className={`min-h-11 px-3 py-1 rounded-xl border text-xs font-semibold inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] ${
              zoneFilter === TASK_ZONE_UNASSIGNED
                ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]'
                : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] hover:bg-[var(--workspace-subtle)]'
            }`}
          >
            Unassigned
          </button>
        )}
      </div>
    )}

    </>
  );
}
