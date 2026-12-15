/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The cage or pen assignment field in the animal editor — its label, its
 * suggestion list, and the live capacity reading under it. It belongs to the Cages module, so it
 * leaves the editor while `cages` is hidden and returns when the module is on; the stored
 * `cageLocation` on the record stays untouched either way.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Mounted by `AnimalEditorSpeciesFields`, which gates it on `isAppRouteEnabled('cages')`.
 * `MODULE_MOUNTED_PANELS.cages` stubs this file out of the keeper build while hidden.
 */
import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type {
  CageAssignmentCapacityWarning,
  CageOccupancyEvaluation,
} from '../../domain/alerts';
import type { CageLocation } from '../../domain/models';

export interface AnimalEditorCageFieldProps {
  baseId: string;
  speciesCages: CageLocation[];
  cagesOccupancySummary: ReturnType<typeof import('../../domain/alerts').evaluateSpeciesCagesOccupancy>;
  matchedCageEval: CageOccupancyEvaluation | null;
  liveCageCapacityWarning: CageAssignmentCapacityWarning | null;
  cageLocation: string;
  setCageLocation: React.Dispatch<React.SetStateAction<string>>;
  setPendingCapacityWarning: React.Dispatch<
    React.SetStateAction<CageAssignmentCapacityWarning | null>
  >;
}

export function AnimalEditorCageField({
  baseId,
  speciesCages,
  cagesOccupancySummary,
  matchedCageEval,
  liveCageCapacityWarning,
  cageLocation,
  setCageLocation,
  setPendingCapacityWarning,
}: AnimalEditorCageFieldProps) {
  return (
    <div>
      <label
        htmlFor={`${baseId}-cage`}
        className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
      >
        Cage / Pen Location
      </label>
      <input
        id={`${baseId}-cage`}
        type="text"
        list="cage-suggestions"
        placeholder="e.g. Hutch R-07"
        value={cageLocation}
        onChange={(e) => {
          setCageLocation(e.target.value);
          setPendingCapacityWarning(null);
        }}
        className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono"
      />
      <datalist id="cage-suggestions">
        {speciesCages.map((c) => {
          const evalItem = cagesOccupancySummary.byCageId.get(c.id);
          return (
            <option key={c.id} value={c.label}>
              {evalItem ? `${c.label} (${evalItem.ratioLabel})` : c.label}
            </option>
          );
        })}
      </datalist>
      {matchedCageEval && (
        <div
          className={`mt-1 text-[11px] font-mono tabular-nums flex items-center gap-1 ${
            liveCageCapacityWarning?.wouldExceed || matchedCageEval.isOverCapacity
              ? 'text-[var(--workspace-danger)] font-semibold'
              : matchedCageEval.isAtCapacity
                ? 'text-[var(--workspace-terracotta)] font-medium'
                : 'text-[var(--workspace-muted)]'
          }`}
        >
          {(liveCageCapacityWarning?.wouldExceed || matchedCageEval.isOverCapacity) && (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>
            {liveCageCapacityWarning?.wouldExceed
              ? `${matchedCageEval.cage.label}: ${matchedCageEval.ratioLabel} — saving puts at ${liveCageCapacityWarning.projectedOccupantCount}/${liveCageCapacityWarning.capacity} (over capacity)`
              : `${matchedCageEval.cage.label}: ${matchedCageEval.ratioLabel}`}
          </span>
        </div>
      )}
    </div>
  );
}
