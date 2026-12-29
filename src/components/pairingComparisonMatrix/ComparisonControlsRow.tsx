/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Anchor selection, sort, max COI and high-risk filter controls for the pairing comparison matrix.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Controls row part of `src/components/pairingComparisonMatrix/`.
 */

import type { Dispatch, SetStateAction } from 'react';
import { isAnimalArchived, type Animal } from '../../domain/models';
import type { PairingAnchorRole, PairingMatrixSortBy } from '../../domain/pairingMatrix';

interface ComparisonControlsRowProps {
  baseId: string;
  anchorLabel: string;
  canSyncFromLogger: boolean;
  syncFromActiveLogger: () => void;
  anchorRole: PairingAnchorRole;
  anchorId: string;
  handleAnchorChange: (nextAnchorId: string) => void;
  anchorPool: Animal[];
  sortBy: PairingMatrixSortBy;
  setSortBy: Dispatch<SetStateAction<PairingMatrixSortBy>>;
  maxCoiFilter: string;
  setMaxCoiFilter: Dispatch<SetStateAction<string>>;
  hideDangerRisks: boolean;
  setHideDangerRisks: Dispatch<SetStateAction<boolean>>;
}

export function ComparisonControlsRow({
  baseId,
  anchorLabel,
  canSyncFromLogger,
  syncFromActiveLogger,
  anchorRole,
  anchorId,
  handleAnchorChange,
  anchorPool,
  sortBy,
  setSortBy,
  maxCoiFilter,
  setMaxCoiFilter,
  hideDangerRisks,
  setHideDangerRisks,
}: ComparisonControlsRowProps) {
  return (
    <>
        {/* Controls Row: Anchor Selection, Sort, Filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`${baseId}-anchor`}
                className="block text-xs font-medium text-[var(--workspace-muted)]"
              >
                Anchor {anchorLabel}
              </label>
              {canSyncFromLogger && (
                <button
                  type="button"
                  onClick={syncFromActiveLogger}
                  className="text-[11px] font-medium text-[var(--workspace-sage)] hover:underline"
                >
                  Use active logger {anchorRole === 'dam' ? 'dam' : 'sire'}
                </button>
              )}
            </div>
            <select
              id={`${baseId}-anchor`}
              value={anchorId}
              onChange={(e) => handleAnchorChange(e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium"
            >
              {anchorPool.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.tattoo || 'No ID'})
                  {a.breed ? ` · ${a.breed}` : ''}
                  {isAnimalArchived(a) ? ' [Archived]' : ''}
                </option>
              ))}
            </select>
          </div>
  
          <div className="md:col-span-3 space-y-1">
            <label
              htmlFor={`${baseId}-sort`}
              className="block text-xs font-medium text-[var(--workspace-muted)]"
            >
              Sort Candidates
            </label>
            <select
              id={`${baseId}-sort`}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as PairingMatrixSortBy)}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium"
            >
              <option value="best_match">Best Match (Lowest Risk + COI)</option>
              <option value="coi_asc">Lowest COI % First</option>
              <option value="coi_desc">Highest COI % First</option>
              <option value="risk_asc">Lowest Carrier / Health Risk</option>
              <option value="name_asc">Candidate Name (A–Z)</option>
            </select>
          </div>
  
          <div className="md:col-span-2 space-y-1">
            <label
              htmlFor={`${baseId}-max-coi`}
              className="block text-xs font-medium text-[var(--workspace-muted)]"
            >
              Max COI %
            </label>
            <select
              id={`${baseId}-max-coi`}
              value={maxCoiFilter}
              onChange={(e) => setMaxCoiFilter(e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium"
            >
              <option value="all">Any COI</option>
              <option value="0">0% (Outcross)</option>
              <option value="6.25">&le; 6.25% (Low)</option>
              <option value="12.5">&le; 12.5% (Mild)</option>
              <option value="25">&le; 25% (Linebred)</option>
            </select>
          </div>
  
          <div className="md:col-span-3 flex flex-wrap items-center justify-between md:justify-end gap-2 min-h-[40px]">
            <label className="inline-flex items-center gap-1.5 text-xs text-[var(--workspace-ink)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hideDangerRisks}
                onChange={(e) => setHideDangerRisks(e.target.checked)}
                className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
              />
              Hide High-Risk Alerts
            </label>
          </div>
        </div>
    </>
  );
}

