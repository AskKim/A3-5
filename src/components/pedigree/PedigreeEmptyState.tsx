/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The empty state before a subject exists — the prompt to add an animal in the Herd tab, plus the blank-template print entry, the one thing an empty pedigree can do.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Interactive 3- to 8-Generation Pedigree Tree Explorer (`Pedigree`).
 *
 * Strictly scoped to `activeData.speciesProfile.name`. Features:
 * - 3/4/5/6/7/8-gen depth selector
 * - Native two-finger pinch-to-zoom (`touch-action: none`) + pan & +/- zoom controls (25%–200%)
 * - Active-first parent linking with optional "Include Archived" toggle
 * - Optional primary animal photo embedding in exported formal `.HTM` / PDF pedigrees
 */

import {
  Printer,
} from 'lucide-react';


import type { PedigreeScreenModel } from './pedigreeTypes';

/**
 * PART 2 — FOR AI / DEVELOPERS: the empty state before a subject exists — the prompt to add an animal
 * in the Herd tab, plus the blank-template print entry, the one thing an empty pedigree can do.
 */
type PedigreeEmptyStateProps = Pick<
  PedigreeScreenModel,
  'speciesProfile' | 'handleOpenBlankTemplateModal'
> & {
  onGoToHerd?: () => void;
  onOpenHerd?: () => void;
};

export function PedigreeEmptyState({
  speciesProfile,
  handleOpenBlankTemplateModal,
  onGoToHerd,
  onOpenHerd,
}: PedigreeEmptyStateProps) {
  const openHerd = onGoToHerd ?? onOpenHerd;
  return (
    <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-8 text-center text-sm text-[var(--workspace-muted)] space-y-4">
      <p>
        Add a {speciesProfile.name.toLowerCase()} in the Herd tab to browse pedigrees.
      </p>
      <div className="flex justify-center gap-2 flex-wrap">
        {openHerd && (
          <button
            type="button"
            onClick={openHerd}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-2"
          >
            Open Herd
          </button>
        )}
        <button
          type="button"
          onClick={handleOpenBlankTemplateModal}
          className="min-h-[40px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-2"
        >
          <Printer className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
          Print / Export Blank Pedigree Template
        </button>
      </div>
    </div>
  );
}
