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
import { createPortal } from 'react-dom';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { BreedingCalendarPanel, type BreedingCalendarPanelProps } from '../BreedingCalendarPanel';
import { DialogScrollBody, DialogShell } from '../DialogShell';

/**
 * The modal adds its open/close pair to exactly the props it hands the panel; the Pick keeps the
 * two lists one declaration, so a prop the panel gains is not silently added to the modal's surface.
 */
interface BreedingCalendarModalProps
  extends Pick<
    BreedingCalendarPanelProps,
    'speciesProfile' | 'breedings' | 'tasks' | 'shows' | 'animals' | 'settings' | 'onUpdateSettings'
  > {
  isOpen: boolean;
  onClose: () => void;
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

  const modal = (
    <DialogShell
      dialogRef={dialogRef}
      ariaLabelledBy={titleId}
      onBackdropDismiss={onClose}
      className="fixed inset-0 m-0 kb-overlay z-(--z-modal) flex items-center justify-center bg-black/50 backdrop-blur-sm"
    >
      <div className="w-full max-w-5xl kb-sheet-90vh flex flex-col rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] shadow-2xl overflow-hidden">
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-[var(--workspace-border)] bg-[var(--workspace-surface)]">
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
            className="min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-sm font-medium text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] transition-colors shrink-0"
          >
            <X className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>

        <DialogScrollBody className="max-sm:p-1 sm:p-5">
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
        </DialogScrollBody>
      </div>
    </DialogShell>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
