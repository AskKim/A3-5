/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Tasks screen header with its title and counts, the CSV import card and the sold-or-archived animal notice.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved out of `TasksScreen.tsx` unchanged; presentational, driven by the screen's state and handlers.
 */
import { ListChecks } from 'lucide-react';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { TasksScreenProps } from './shared';
import { BackControl } from '../BackControl';
import { TasksCsvImportCard } from '../tasks/TasksCsvImportCard';

interface TasksHeaderSectionProps {
  speciesProfile: ActiveSpeciesData['speciesProfile'];
  openCount: number;
  doneCount: number;
  onBackToHub: () => void;
  onSaveTask: TasksScreenProps['onSaveTask'];
  inactiveLinkedOpenCount: number;
}

export function TasksHeaderSection({
  speciesProfile,
  openCount,
  doneCount,
  onBackToHub,
  onSaveTask,
  inactiveLinkedOpenCount,
}: TasksHeaderSectionProps) {
  return (
    <>
      <header className="space-y-3">
      <BackControl place={`${speciesProfile.name} Hub`} onBack={onBackToHub} />
      <div className="min-w-0">
        <h1
          id="page-title"
          className="font-display text-2xl font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-2"
        >
          <ListChecks className="w-5 h-5 text-[var(--workspace-sage)]" aria-hidden="true" />
          Tasks — {speciesProfile.name}
        </h1>
        <p className="text-xs text-[var(--workspace-muted)]">
          {openCount} open · {doneCount} done. Overdue tasks first; tick one off or link it to an
          animal.
        </p>
      </div>
    </header>

    <TasksCsvImportCard
      speciesName={speciesProfile.name}
      onSave={(tasks) => onSaveTask(tasks)}
    />

    {inactiveLinkedOpenCount > 0 && (
      <p className="text-[11px] text-[var(--workspace-muted)]">
        {inactiveLinkedOpenCount === 1
          ? '1 open task belongs to a sold or archived animal. It stays listed; close or delete it here.'
          : `${inactiveLinkedOpenCount} open tasks belong to sold or archived animals. They stay listed; close or delete them here.`}
      </p>
    )}
    </>
  );
}
