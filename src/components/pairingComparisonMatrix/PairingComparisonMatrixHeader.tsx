/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pairing comparison matrix header: title, colour genetics notice, finder mode toggle and anchor direction switch.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Header part of `src/components/pairingComparisonMatrix/`.
 */

import { ArrowLeftRight } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { SpeciesProfile } from '../../domain/models';
import type { PairingAnchorRole } from '../../domain/pairingMatrix';
import { ColorGeneticsNotice } from '../ColorGeneticsNotice';

interface PairingComparisonMatrixHeaderProps {
  anchorRole: PairingAnchorRole;
  speciesProfile: SpeciesProfile;
  candidatePluralLabel: string;
  geneticsEnabled: boolean;
  finderMode: 'compare' | 'goal';
  setFinderMode: Dispatch<SetStateAction<'compare' | 'goal'>>;
  handleSwitchAnchorRole: (nextRole: PairingAnchorRole) => void;
}

export function PairingComparisonMatrixHeader({
  anchorRole,
  speciesProfile,
  candidatePluralLabel,
  geneticsEnabled,
  finderMode,
  setFinderMode,
  handleSwitchAnchorRole,
}: PairingComparisonMatrixHeaderProps) {
  return (
    <>
      {/* Header & Role Mode Toggle */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-semibold">
              Multi-Candidate Pairing Comparison Matrix
            </h2>
            <ColorGeneticsNotice compact />
          </div>
          <p className="text-xs text-[var(--workspace-muted)]">
            Compare one {anchorRole === 'dam' ? speciesProfile.femaleLabel : speciesProfile.maleLabel}{' '}
            against multiple candidate {candidatePluralLabel.toLowerCase()} side by side for COI %,
            shared bottleneck ancestors, carrier/health risk flags, and predicted coat varieties.
          </p>
        </div>
  
        <div className="flex flex-col sm:items-end gap-2 shrink-0">
          {geneticsEnabled && (
            <div
              role="group"
              aria-label="Pairing finder mode"
              className="inline-flex rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] p-1 shrink-0"
            >
              <button
                type="button"
                aria-pressed={finderMode === 'compare'}
                onClick={() => setFinderMode('compare')}
                className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)] ${
                  finderMode === 'compare'
                    ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                    : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                }`}
              >
                Compare one animal
              </button>
              <button
                type="button"
                aria-pressed={finderMode === 'goal'}
                onClick={() => setFinderMode('goal')}
                className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)] ${
                  finderMode === 'goal'
                    ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                    : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                }`}
              >
                Goal Finder
              </button>
            </div>
          )}
  
          {(!geneticsEnabled || finderMode === 'compare') && (
            <div
              role="group"
              aria-label="Comparison anchor direction"
              className="inline-flex rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] p-1 shrink-0 self-start sm:self-end"
            >
              <button
                type="button"
                onClick={() => handleSwitchAnchorRole('dam')}
                aria-pressed={anchorRole === 'dam'}
                className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                  anchorRole === 'dam'
                    ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                    : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                }`}
              >
                1 {speciesProfile.femaleLabel} vs. {speciesProfile.maleLabel}s
              </button>
              <button
                type="button"
                onClick={() => handleSwitchAnchorRole('sire')}
                aria-pressed={anchorRole === 'sire'}
                className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                  anchorRole === 'sire'
                    ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                    : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                1 {speciesProfile.maleLabel} vs. {speciesProfile.femaleLabel}s
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

