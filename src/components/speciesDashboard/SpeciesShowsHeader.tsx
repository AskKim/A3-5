/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Shows & Events" heading row — drag handle, title with its block number,
 * the reorder controls and the Add Show button.
 * PART 2 — FOR AI / DEVELOPERS: IMP-500, carved from the shows block. Presentational: the editor's
 * open state, `openNewShowEditor` and `renderReorderControls()` stay in the screen.
 */

import type { ReactNode, RefObject } from 'react';
import { GripVertical, Plus } from 'lucide-react';

export interface SpeciesShowsHeaderProps {
  speciesName: string;
  index: number;
  showEditorOpen: boolean;
  onAddShow: () => void;
  reorderControls: ReactNode;
  addButtonRef?: RefObject<HTMLButtonElement | null>;
}

export function SpeciesShowsHeader({
  speciesName,
  index,
  showEditorOpen,
  onAddShow,
  reorderControls,
  addButtonRef,
}: SpeciesShowsHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex items-start gap-1.5 min-w-0">
        <span
          title="Drag block to reorder"
          className="text-[var(--workspace-muted)] cursor-grab active:cursor-grabbing hidden sm:inline-flex mt-1 shrink-0"
          aria-hidden="true"
        >
          <GripVertical className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h2 className="font-display text-lg font-semibold truncate">Shows &amp; Events</h2>
            <span className="text-base font-mono text-[var(--workspace-muted)] tabular-nums shrink-0">
              #{index + 1}
            </span>
          </div>
          <p className="text-base text-[var(--workspace-muted)]">
            Show strings &amp; entry deadlines for {speciesName}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 max-w-full">
        {reorderControls}
        <button
          ref={addButtonRef}
          type="button"
          aria-expanded={showEditorOpen}
          onClick={onAddShow}
          className="min-h-[38px] max-w-full px-2 py-1.5 rounded-lg border border-[var(--workspace-border)] text-base font-medium hover:bg-[var(--workspace-subtle)] inline-flex flex-wrap items-center justify-center gap-1"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Add Show</span>
        </button>
      </div>
    </div>
  );
}
