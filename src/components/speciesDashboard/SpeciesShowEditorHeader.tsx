/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The heading row of the "Log Show, Results & E-Legs" dialog — its title, the
 * one-line explanation and the close button.
 * PART 2 — FOR AI / DEVELOPERS: IMP-511, the first slice carved from the 654-line show editor panel.
 * Presentational: `editingShowId`, the submit lock and `closeShowEditor` stay in the screen.
 */

import { Award, X } from 'lucide-react';

export interface SpeciesShowEditorHeaderProps {
  editingShowId: string | null;
  speciesName: string;
  isSubmitting: boolean;
  onClose: () => void;
}

export function SpeciesShowEditorHeader({
  editingShowId,
  speciesName,
  isSubmitting,
  onClose,
}: SpeciesShowEditorHeaderProps) {
  return (
    <div className="aad-h px-5 py-4 border-b border-[var(--workspace-border)] flex items-center justify-between gap-3">
      <div className="aad-t">
        <h3 className="font-display text-lg font-semibold flex items-center gap-2">
          <Award className="w-5 h-5 text-[var(--workspace-sage)]" aria-hidden="true" />
          <span>
            {editingShowId
              ? `Edit Show & Results — ${speciesName}`
              : `Log ${speciesName} Show, Results & E-Legs`}
          </span>
        </h3>
        <p className="text-base text-[var(--workspace-muted)]">
          Record class placements, BOB/BOS/BIS/GCH awards, judge notes, earned legs/points, and
          compressed E-Leg certificates.
        </p>
      </div>
      <button
        type="button"
        disabled={isSubmitting}
        onClick={onClose}
        aria-label="Close show editor"
        className="min-h-[44px] min-w-[44px] rounded-lg text-[var(--workspace-muted)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
