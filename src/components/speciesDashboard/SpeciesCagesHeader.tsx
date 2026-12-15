/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Cages & Pens" card's header row — the drag handle, the title and its
 * over-capacity / maintenance / low-feed flags, the Board/List switch, Expand, QR cards and Add
 * Location.
 * PART 2 — FOR AI / DEVELOPERS: Presentational only (IMP-493). The screen keeps the view mode, the
 * new-cage form flag and every handler (including the all-housed QR print), passed in as props, so
 * the header cannot reset state that lives in the screen.
 */

import type { ReactNode } from 'react';
import { GripVertical, LayoutGrid, List, Maximize2, Plus, QrCode } from 'lucide-react';
import type { SpeciesProfile } from '../../domain/models';
import { isAppRouteEnabled } from '../../app/ModuleHider';

export interface SpeciesCagesHeaderProps {
  speciesProfile: SpeciesProfile;
  cageCount: number;
  index: number;
  overCapacityCount: number;
  shouldShowOverCapacityAlert: boolean;
  maintenanceDueOrOverdue: number;
  lowFeedPens: number;
  totalOccupants: number;
  viewMode: 'board' | 'list';
  onChangeViewMode: (mode: 'board' | 'list') => void;
  onExpandBoard: () => void;
  onPrintQrCards: () => void;
  showNewCageForm: boolean;
  onToggleNewCageForm: () => void;
  reorderControls: ReactNode;
}

export function SpeciesCagesHeader({
  speciesProfile,
  cageCount,
  index,
  overCapacityCount,
  shouldShowOverCapacityAlert,
  maintenanceDueOrOverdue,
  lowFeedPens,
  totalOccupants,
  viewMode,
  onChangeViewMode,
  onExpandBoard,
  onPrintQrCards,
  showNewCageForm,
  onToggleNewCageForm,
  reorderControls,
}: SpeciesCagesHeaderProps) {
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
            <h2 className="font-display text-lg font-semibold truncate">
              {speciesProfile.name} Cages &amp; Pens ({cageCount})
            </h2>
            <span className="text-[11px] font-mono text-[var(--workspace-muted)] tabular-nums shrink-0">
              #{index + 1}
            </span>
          </div>
          <p className="text-xs text-[var(--workspace-muted)]">
            {`Visual hutch-row board${isAppRouteEnabled('feed') ? ', feedlot links' : ''}${isAppRouteEnabled('qr-codes') ? ' & QR cage cards' : ''}`}
            {shouldShowOverCapacityAlert && (
              <span className="ml-1.5 font-semibold text-[var(--workspace-danger)] font-mono tabular-nums">
                · {overCapacityCount} over capacity
              </span>
            )}
            {maintenanceDueOrOverdue > 0 && (
              <span className="ml-1.5 font-semibold text-[var(--workspace-terracotta)] font-mono tabular-nums">
                · {maintenanceDueOrOverdue} maint due
              </span>
            )}
            {isAppRouteEnabled('feed') && lowFeedPens > 0 && (
              <span className="ml-1.5 font-semibold text-[var(--workspace-terracotta)] font-mono tabular-nums">
                · {lowFeedPens} low feed
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 max-w-full">
        {reorderControls}
        <div
          role="group"
          aria-label="Housing view mode"
          className="inline-flex rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-0.5"
        >
          <button
            type="button"
            onClick={() => onChangeViewMode('board')}
            aria-pressed={viewMode === 'board'}
            title="Visual Hutch-Row & Pen Board"
            className={`min-h-[32px] px-2 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 ${
              viewMode === 'board'
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold'
                : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Board</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('list')}
            aria-pressed={viewMode === 'list'}
            title="Compact Cage List"
            className={`min-h-[32px] px-2 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 ${
              viewMode === 'list'
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold'
                : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
            }`}
          >
            <List className="w-3.5 h-3.5" aria-hidden="true" />
            <span>List</span>
          </button>
        </div>
        <button
          type="button"
          onClick={onExpandBoard}
          title="Expand full-screen Hutch-Row & Pasture Board"
          className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1"
        >
          <Maximize2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Expand</span>
        </button>
        {totalOccupants > 0 && isAppRouteEnabled('qr-codes') && (
          <button
            type="button"
            onClick={onPrintQrCards}
            title="Print QR-coded cage cards for all housed animals"
            className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1"
          >
            <QrCode className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">QR Cards</span>
          </button>
        )}
        <button
          type="button"
          aria-expanded={showNewCageForm}
          onClick={onToggleNewCageForm}
          className="min-h-[38px] max-w-full px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Add Location</span>
        </button>
      </div>
    </div>
  );
}
