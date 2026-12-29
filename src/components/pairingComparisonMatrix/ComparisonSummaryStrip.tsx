/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Summary strip with matching pair counts, COI range, low-COI count and risk flags for the pairing comparison matrix.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Summary strip part of `src/components/pairingComparisonMatrix/`.
 */

import { MAX_MATRIX_CANDIDATES } from '../../domain/pairingMatrix';
import type { PairingMatrixBuildResult } from './shared';

interface ComparisonSummaryStripProps {
  matrixResult: PairingMatrixBuildResult | null;
}

export function ComparisonSummaryStrip({ matrixResult }: ComparisonSummaryStripProps) {
  return (
    <>
        {/* Summary Strip */}
        {matrixResult && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--workspace-muted)]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                Showing{' '}
                <strong className="text-[var(--workspace-ink)] font-mono tabular-nums">
                  {matrixResult.summary.totalMatchingFilters}
                </strong>{' '}
                of{' '}
                <span className="font-mono tabular-nums">
                  {matrixResult.summary.totalEvaluated}
                </span>{' '}
                compared pairings for{' '}
                <strong className="text-[var(--workspace-ink)]">{matrixResult.anchor.name}</strong>
              </span>
              {matrixResult.summary.lowestCoiPercent !== null &&
                matrixResult.summary.highestCoiPercent !== null && (
                  <span className="font-mono tabular-nums">
                    COI range: {matrixResult.summary.lowestCoiPercent.toFixed(2)}% –{' '}
                    {matrixResult.summary.highestCoiPercent.toFixed(2)}%
                  </span>
                )}
              <span className="text-[var(--workspace-sage)] font-medium">
                {matrixResult.summary.lowCoiCount} low-COI / no-danger
              </span>
              {matrixResult.summary.dangerRiskCount > 0 && (
                <span className="text-[var(--workspace-danger)] font-medium">
                  {matrixResult.summary.dangerRiskCount} high-risk flagged
                </span>
              )}
            </div>
            {matrixResult.summary.truncatedCount > 0 && (
              <span className="text-[11px] text-[var(--workspace-terracotta)]">
                Capped at {MAX_MATRIX_CANDIDATES} candidates for fast mobile calculation.
              </span>
            )}
          </div>
        )}
    </>
  );
}

