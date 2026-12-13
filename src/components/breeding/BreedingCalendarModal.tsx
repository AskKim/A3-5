/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Opens the monthly Breeding Calendar in a modal dialog so the breeding ledger stays close to the pairing form on small screens.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Accessible dialog wrapper around `BreedingCalendarPanel` (`src/components/breeding/BreedingCalendarModal.tsx`).
 */

import { CalendarDays, X } from 'lucide-react';
import { useId } from 'react';
import type {
  Animal,
  BreedingRecord,
  ShowEvent,
  SpeciesProfile,
  WorkspaceSettings,
  WorkspaceTask,
} from '../../domain/models';
import { useAccessibleDialog } from '../../utils/useAccessibleDialog';
import { BreedingCalendarPanel } from '../BreedingCalendarPanel';
import { DialogShell } from '../DialogShell';

export interface BreedingCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  speciesProfile: SpeciesProfile;
  breedings: BreedingRecord[];
  tasks: WorkspaceTask[];
  shows: ShowEvent[];
  animals: Animal[];
  settings?: WorkspaceSettings;
  onUpdateSettings?: (
    patch: Partial<WorkspaceSettings>,
    options?: { silent?: boolean }
  ) => Promise<void> | void;
}

export function BreedingCalendarModal({
  isOpen,
  onClose,
  speciesProfile,
  breedings,
  tasks,
  shows,
  animals,
  settings,
  onUpdateSettings,
}: BreedingCalendarModalProps) {
  const titleId = useId();
  const dialogRef = useAccessibleDialog({ isOpen, onClose });

  if (!isOpen) return null;

  return (
    <DialogShell
      dialogRef={dialogRef}
      ariaLabelledBy={titleId}
      onBackdropDismiss={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-5"
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[var(--workspace-border)] bg-[var(--workspace-surface)]">
          <div className="flex items-center gap-2 min-w-0">
            <CalendarDays
              className="w-5 h-5 text-[var(--workspace-terracotta)] shrink-0"
              aria-hidden="true"
            />
            <h2
              id={titleId}
              className="text-base sm:text-lg font-display font-bold text-[var(--workspace-ink)] truncate"
            >
              Breeding Calendar — {speciesProfile.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close breeding calendar"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] transition-colors shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-5 scrollbar-themed">
          <BreedingCalendarPanel
            speciesProfile={speciesProfile}
            breedings={breedings}
            tasks={tasks}
            shows={shows}
            animals={animals}
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            showHeading={false}
          />
        </div>
      </div>
    </DialogShell>
  );
}
